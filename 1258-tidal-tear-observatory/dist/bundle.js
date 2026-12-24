(() => {
  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio/soundEngine.ts
  var SoundEngine = class {
    audio;
    bgmLoaded = false;
    unlocked = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.72,
        muteStorageKey: "tidal_tear_observatory_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/observatory_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      this.unlocked = true;
      if (this.bgmLoaded) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && this.unlocked && this.bgmLoaded) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 300 });
      }
      return muted;
    }
    getCtxAndOut() {
      if (this.audio.isMuted()) return null;
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || ctx.state !== "running") return null;
      return { ctx, out };
    }
    playClick() {
      const io = this.getCtxAndOut();
      if (!io) return;
      const { ctx, out } = io;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.05);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.055);
    }
    playLaunch() {
      const io = this.getCtxAndOut();
      if (!io) return;
      const { ctx, out } = io;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.35);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.65);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.68);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.7);
    }
    playShred() {
      const io = this.getCtxAndOut();
      if (!io) return;
      const { ctx, out } = io;
      const now = ctx.currentTime;
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = "sawtooth";
      sub.frequency.setValueAtTime(92, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.9);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 0.9);
      subGain.gain.setValueAtTime(1e-3, now);
      subGain.gain.linearRampToValueAtTime(0.24, now + 0.14);
      subGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.95);
      sub.connect(filter);
      filter.connect(subGain);
      subGain.connect(out);
      sub.start(now);
      sub.stop(now + 0.98);
    }
    playFlare() {
      const io = this.getCtxAndOut();
      if (!io) return;
      const { ctx, out } = io;
      const now = ctx.currentTime;
      const freqs = [440, 659.25, 880, 1318.5];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f * 0.96, now + idx * 0.04);
        osc.frequency.exponentialRampToValueAtTime(f, now + idx * 0.04 + 0.3);
        gain.gain.setValueAtTime(1e-3, now + idx * 0.04);
        gain.gain.linearRampToValueAtTime(0.11 / (idx * 0.4 + 1), now + idx * 0.04 + 0.16);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + idx * 0.04 + 1.15);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 1.2);
      });
    }
    playSlingshot() {
      const io = this.getCtxAndOut();
      if (!io) return;
      const { ctx, out } = io;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.2);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.55);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.58);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.6);
    }
    playSwallow() {
      const io = this.getCtxAndOut();
      if (!io) return;
      const { ctx, out } = io;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.48);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.5);
    }
    playSuccess() {
      const io = this.getCtxAndOut();
      if (!io) return;
      const { ctx, out } = io;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t0 = now + i * 0.095;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(1e-3, t0);
        gain.gain.linearRampToValueAtTime(0.16, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.55);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.58);
      });
    }
    playError() {
      const io = this.getCtxAndOut();
      if (!io) return;
      const { ctx, out } = io;
      const now = ctx.currentTime;
      [260, 210].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t0 = now + i * 0.12;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.14, t0);
        gain.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.14);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.15);
      });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/cases.ts
  var STAR_TYPES = {
    red_dwarf: {
      id: "red_dwarf",
      name: "Red Dwarf",
      massSolar: 0.45,
      radiusSolar: 0.5,
      colorCore: "#ff9b7a",
      colorGlow: "#ff5c47",
      colorRibbon: "#ff8a4c",
      description: "Small, dense, cool star. Hard to tear apart unless it gets very close!"
    },
    sun_like: {
      id: "sun_like",
      name: "Sun-Like",
      massSolar: 1,
      radiusSolar: 1,
      colorCore: "#fff3c4",
      colorGlow: "#f6c15c",
      colorRibbon: "#f59e0b",
      description: "Balanced yellow star like our Sun. Produces a classic golden ribbon flare."
    },
    blue_giant: {
      id: "blue_giant",
      name: "Blue Giant",
      massSolar: 3,
      radiusSolar: 2.4,
      colorCore: "#e0faff",
      colorGlow: "#38f2ff",
      colorRibbon: "#ffd166",
      description: "Huge, puffy, luminous star. Tears apart farther out\u2014even around massive black holes!"
    }
  };
  var OBSERVATORY_CASES = [
    {
      id: "case_1_quiet_core",
      index: 0,
      title: "The Quiet Core",
      galaxyName: "NGC-412",
      trueMassMillionSolar: 4,
      defaultStar: "sun_like",
      defaultApproachRatio: 1.35,
      briefing: "A quiet galaxy hides a dormant supermassive black hole\u2014similar in size to the one at the center of our Milky Way.",
      solvedSummary: "You weighed the dormant black hole at 4.0 million Suns! Just like Sagittarius A* at the heart of the Milky Way, it stayed invisible until a passing star lit it up.",
      hint: "Dip the dotted orbit inside the dashed gold Tidal Radius, then fit the cyan flare curve."
    },
    {
      id: "case_2_grazing_encounter",
      index: 1,
      title: "Grazing Encounter",
      galaxyName: "M-894",
      trueMassMillionSolar: 9.5,
      defaultStar: "sun_like",
      defaultApproachRatio: 1.65,
      briefing: "This distant core is heavier than Case 1. Notice how its flare takes longer to peak and fades more slowly over many months!",
      solvedSummary: "Spot on! At 9.5 million Suns, this black hole stretches the t^(-5/3) fallback curve out over a longer timescale than a lighter black hole.",
      hint: "Heavier black holes have a slower rise time and a wider, longer-lasting flare."
    },
    {
      id: "case_3_dense_dwarf",
      index: 2,
      title: "The Dense Dwarf Puzzle",
      galaxyName: "UGC-771",
      trueMassMillionSolar: 16.5,
      defaultStar: "red_dwarf",
      defaultApproachRatio: 1.25,
      briefing: "Try watching how a tiny Red Dwarf behaves near this giant compared to a Sun-like star or Blue Giant.",
      solvedSummary: "Great deduction! At 16.5 million Suns, a dense Red Dwarf barely escapes being swallowed whole, while larger stars create a bright, easy-to-measure flare.",
      hint: "Compare the Event Horizon (red ring) with the Tidal Radius (gold ring). Switch Star Type if needed!"
    },
    {
      id: "case_4_heavyweight_giant",
      index: 3,
      title: "Heavyweight Giant",
      galaxyName: "Quasar Relic Q-90",
      trueMassMillionSolar: 26,
      defaultStar: "red_dwarf",
      defaultApproachRatio: 0.9,
      briefing: "Warning: This colossal black hole has a massive Event Horizon! A small star will be swallowed whole with NO flare.",
      solvedSummary: "Master Astronomer! At 26.0 million Suns, this giant swallows small stars whole (the Hills Limit). Only a large, puffy Blue Giant gets torn apart outside the Event Horizon!",
      hint: "Switch to a Blue Giant so the gold Tidal Radius expands outside the red Event Horizon!"
    }
  ];
  function computeSchwarzschildRadius(massMillionSolar) {
    return 0.036 * massMillionSolar;
  }
  function computeTidalRadius(massMillionSolar, star) {
    return 0.46 * star.radiusSolar * Math.cbrt(massMillionSolar / star.massSolar);
  }
  function computeFallbackMonths(massMillionSolar, star) {
    const starFactor = Math.pow(star.radiusSolar, 1.15) / Math.pow(star.massSolar, 0.75);
    return 0.68 * Math.sqrt(massMillionSolar) * starFactor;
  }
  function computePeakFlux(massMillionSolar, star, penetrationBeta) {
    const clampedBeta = Math.min(2.6, Math.max(1, penetrationBeta));
    const raw = 6.2 * Math.pow(star.massSolar, 0.55) * Math.pow(clampedBeta, 0.35) / Math.pow(massMillionSolar / 4, 0.22);
    return Math.min(9.6, Math.max(2.2, raw));
  }
  function evaluateTdeFlux(month, massMillionSolar, star, penetrationBeta) {
    if (month <= 0) return 0;
    const tPeak = computeFallbackMonths(massMillionSolar, star);
    const peakFlux = computePeakFlux(massMillionSolar, star, penetrationBeta);
    if (month < tPeak) {
      const u = month / tPeak;
      const rise = u * u * (3 - 2 * u);
      return peakFlux * rise;
    }
    const ratio = month / tPeak;
    return peakFlux * Math.pow(ratio, -5 / 3);
  }
  function computeModelFitPercent(observedPoints, candidateMass, star, penetrationBeta) {
    if (observedPoints.length < 4) return 0;
    let sumSqErr = 0;
    let sumSqRef = 0;
    for (const pt of observedPoints) {
      const modelVal = evaluateTdeFlux(pt.month, candidateMass, star, penetrationBeta);
      const diff = modelVal - pt.flux;
      sumSqErr += diff * diff;
      sumSqRef += pt.flux * pt.flux;
    }
    if (sumSqRef <= 1e-6) return 0;
    const nrmse = Math.sqrt(sumSqErr / sumSqRef);
    const score = Math.max(0, Math.min(100, Math.round((1 - nrmse * 1.45) * 100)));
    return score;
  }
  var CONCEPT_NOTES = {
    tidal_radius: {
      id: "tidal_radius",
      title: "Tidal Radius (The Shredding Zone)",
      body: "A black hole pulls harder on the near side of a star than on its far side. Inside the dashed gold Tidal Radius, that tug-of-war becomes stronger than the star\u2019s own gravity\u2014stretching the star apart like cosmic taffy!"
    },
    unbound_bound: {
      id: "unbound_bound",
      title: "Golden Debris Ribbon: Half Escapes, Half Returns",
      body: "When a star tears apart, it doesn\u2019t all fall straight in. About half of the glowing gas gets flung out into deep space forever (unbound), while the other half stays trapped by gravity and whips back toward the black hole (bound)."
    },
    self_intersection: {
      id: "self_intersection",
      title: "Self-Intersection Shock & UV/X-Ray Flare",
      body: "As the returning golden stream loops around the black hole, its front slams into its own tail! That cosmic collision heats the gas to millions of degrees, forming a swirling accretion disk that blazes in ultraviolet and X-ray light."
    },
    t53_decay: {
      id: "t53_decay",
      title: "The t^(-5/3) Decay Signature",
      body: "Astronomers recognize star-shredding flares by their signature fade-out: after peaking, the brightness drops like time to the power of -5/3. Heavier black holes stretch this curve out over more months\u2014letting us weigh an invisible black hole!"
    },
    hills_limit: {
      id: "hills_limit",
      title: "Swallowed Whole! (Event Horizon)",
      body: "Your star crossed inside the red Event Horizon before getting torn apart. Nothing\u2014not even light\u2014can escape from inside, so there is no flare! Try aiming wider or switching to a larger Blue Giant star."
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Dormant Supermassive Black Hole",
      definition: "A giant black hole (millions of times heavier than our Sun) sitting quietly at the center of a galaxy. Because it isn\u2019t actively eating gas, it gives off no light and stays invisible until a star wanders too close."
    },
    {
      term: "Tidal Disruption Event (TDE)",
      definition: "The dramatic cosmic event that happens when an unlucky star gets ripped apart by a black hole\u2019s extreme gravity, producing a months-long ultraviolet and X-ray flare."
    },
    {
      term: "Tidal Radius (Rt)",
      definition: "The distance from a black hole where its tidal stretching force overpowers a star\u2019s own gravity. Passing outside Rt is safe; crossing inside Rt shreds the star."
    },
    {
      term: "Event Horizon (Rs)",
      definition: "The point of no return around a black hole. If a star crosses inside the Event Horizon intact, it is swallowed whole with no visible flare."
    },
    {
      term: "Parabolic Orbit",
      definition: "A U-shaped slingshot path taken by a star approaching a black hole from deep space. Adjusting the Closest Approach (Rp) controls how tightly the star swings past."
    },
    {
      term: "Accretion Disk & UV/X-Ray Flare",
      definition: "A swirling pancake of superheated stellar gas spiraling around the black hole. Friction and stream collisions make it glow brightly in high-energy ultraviolet and X-ray light."
    },
    {
      term: "t^(-5/3) Brightness Decay Curve",
      definition: "The mathematical fingerprint of a Tidal Disruption Event. As returning debris rains back onto the black hole at a steadily slowing rate, the flare\u2019s brightness fades proportionally to time^(\u22125/3)."
    }
  ];
  var TUTORIAL_STEPS = [
    "Welcome, Astronomer! A hidden supermassive black hole lurks at the center. Drag the orbit or slide Closest Approach INSIDE the dashed gold Tidal Radius ring.",
    "Great aim! Now press LAUNCH STAR to send your star sweeping along its parabolic path into the shredding zone.",
    "Watch closely! Gravity tears the star into a golden ribbon\u2014half flung to space, half whipping back to ignite a bright cyan UV/X-ray flare. Use 5x or 20x Time Warp to watch the curve develop.",
    "Time to weigh the invisible! Slide the Black Hole Mass Estimate until the golden dashed t^(-5/3) model matches the cyan flare data, then press SUBMIT MASS ESTIMATE."
  ];

  // src/render/lightCurveChart.ts
  var MAX_MONTHS = 16;
  var MAX_FLUX = 10;
  var LightCurveChart = class {
    canvas;
    ctx;
    width = 310;
    height = 156;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize chart 2D context");
      }
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(200, rect.width || 300);
      this.height = Math.max(90, rect.height || 140);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    render(sim, candidateMassMillionSolar) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const padL = 36;
      const padR = 12;
      const padT = 14;
      const padB = 24;
      const plotW = Math.max(40, w - padL - padR);
      const plotH = Math.max(30, h - padT - padB);
      const toX = (month) => padL + Math.min(MAX_MONTHS, Math.max(0, month)) / MAX_MONTHS * plotW;
      const toY = (flux) => padT + plotH - Math.min(MAX_FLUX, Math.max(0, flux)) / MAX_FLUX * plotH;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(4, 7, 18, 0.9)";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(148, 175, 224, 0.12)";
      ctx.lineWidth = 1;
      for (let m = 0; m <= MAX_MONTHS; m += 4) {
        const x = toX(m);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();
      }
      for (let f = 0; f <= MAX_FLUX; f += 2.5) {
        const y = toY(f);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(148, 175, 224, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "center";
      for (let m = 0; m <= MAX_MONTHS; m += 4) {
        ctx.fillText(`${m}m`, toX(m), padT + plotH + 14);
      }
      ctx.save();
      ctx.translate(12, padT + plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.fillStyle = "#a6b4cf";
      ctx.fillText("UV/X-RAY", 0, 0);
      ctx.restore();
      const hasData = sim.lightCurve.length > 1;
      if (hasData) {
        ctx.save();
        ctx.strokeStyle = "rgba(246, 193, 92, 0.92)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        const samples = 80;
        for (let i = 0; i <= samples; i++) {
          const m = i / samples * MAX_MONTHS;
          const val = evaluateTdeFlux(m, candidateMassMillionSolar, sim.star, sim.activeBeta);
          const x = toX(m);
          const y = toY(val);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        const candPeakM = computeFallbackMonths(candidateMassMillionSolar, sim.star);
        if (candPeakM <= MAX_MONTHS) {
          const px = toX(candPeakM);
          ctx.strokeStyle = "rgba(246, 193, 92, 0.35)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, padT);
          ctx.lineTo(px, padT + plotH);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (hasData) {
        ctx.save();
        const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
        areaGrad.addColorStop(0, "rgba(56, 242, 255, 0.28)");
        areaGrad.addColorStop(1, "rgba(56, 242, 255, 0.0)");
        ctx.fillStyle = areaGrad;
        ctx.beginPath();
        ctx.moveTo(toX(sim.lightCurve[0].month), padT + plotH);
        for (const pt of sim.lightCurve) {
          ctx.lineTo(toX(pt.month), toY(pt.observedFlux));
        }
        const lastPt = sim.lightCurve[sim.lightCurve.length - 1];
        ctx.lineTo(toX(lastPt.month), padT + plotH);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#38f2ff";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        sim.lightCurve.forEach((pt, idx) => {
          const x = toX(pt.month);
          const y = toY(pt.observedFlux);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.fillStyle = "#d8fbff";
        for (let i = 0; i < sim.lightCurve.length; i += 3) {
          const pt = sim.lightCurve[i];
          ctx.beginPath();
          ctx.arc(toX(pt.month), toY(pt.observedFlux), 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.textAlign = "right";
        ctx.fillStyle = "#38f2ff";
        ctx.fillText("\u25CF DATA", padL + plotW - 2, padT + 10);
        ctx.fillStyle = "#f6c15c";
        ctx.fillText("-- MODEL", padL + plotW - 2, padT + 22);
        ctx.restore();
      } else {
        ctx.font = '400 11px "Space Mono", monospace';
        ctx.fillStyle = "rgba(166, 180, 207, 0.65)";
        ctx.textAlign = "center";
        ctx.fillText("AWAITING STELLAR FLARE...", padL + plotW * 0.5, padT + plotH * 0.52);
      }
    }
  };

  // src/render/observatoryRenderer.ts
  var ObservatoryRenderer = class {
    canvas;
    ctx;
    bgImage;
    bgReady = false;
    stars = [];
    width = 1280;
    height = 720;
    centerX = 640;
    centerY = 360;
    pixelsPerUnit = 110;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgReady = true;
      };
      this.bgImage.src = "assets/bg_deep_space.png";
      const tints = ["#ffffff", "#ffe7b3", "#b8f2ff", "#d8b4fe"];
      for (let i = 0; i < 110; i++) {
        const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
        const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
        const s3 = Math.sin(i * 419.2 + 71.1) * 43758.5453;
        this.stars.push({
          x: s1 - Math.floor(s1),
          y: s2 - Math.floor(s2),
          r: 0.6 + (s3 - Math.floor(s3)) * 1.4,
          phase: i * 0.73 % (Math.PI * 2),
          tint: tints[i % tints.length]
        });
      }
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, rect.width || window.innerWidth);
      this.height = Math.max(320, rect.height || window.innerHeight);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const isShortLandscape = this.height <= 480 && this.width >= 600;
      const isNarrow = this.width <= 880 && !isShortLandscape;
      if (isNarrow) {
        this.centerX = this.width * 0.5;
        this.centerY = (this.height - 290) * 0.52 + 36;
        this.pixelsPerUnit = Math.min(this.width * 0.17, (this.height - 300) * 0.24);
      } else if (isShortLandscape) {
        this.centerX = this.width * 0.5;
        this.centerY = this.height * 0.52;
        this.pixelsPerUnit = Math.min((this.width - 520) * 0.22, this.height * 0.21);
      } else {
        this.centerX = this.width * 0.455;
        this.centerY = this.height * 0.45;
        this.pixelsPerUnit = Math.min(this.width * 0.115, this.height * 0.185);
      }
      this.pixelsPerUnit = Math.max(48, Math.min(138, this.pixelsPerUnit));
    }
    worldToScreen(wx, wy) {
      return {
        x: this.centerX + wx * this.pixelsPerUnit,
        y: this.centerY + wy * this.pixelsPerUnit
      };
    }
    screenToWorldDist(sx, sy) {
      const dx = sx - this.centerX;
      const dy = sy - this.centerY;
      return Math.hypot(dx, dy) / this.pixelsPerUnit;
    }
    render(sim, isTitleScreen) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#050711";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady) {
        const imgAspect = this.bgImage.width / Math.max(1, this.bgImage.height);
        const viewAspect = w / Math.max(1, h);
        let drawW = w;
        let drawH = h;
        let dx = 0;
        let dy = 0;
        if (viewAspect > imgAspect) {
          drawH = w / imgAspect;
          dy = (h - drawH) * 0.5;
        } else {
          drawW = h * imgAspect;
          dx = (w - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
        ctx.restore();
      }
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(sim.visualTime * 1.4 + s.phase);
        ctx.globalAlpha = twinkle * 0.7;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      this.drawReticle(ctx, sim);
      if (sim.flareIntensity > 0.02) {
        this.drawXrayFlareHalo(ctx, sim);
      }
      this.drawBoundaryRings(ctx, sim, isTitleScreen);
      if (sim.phase === "ready" || sim.phase === "approaching" || sim.phase === "slingshot") {
        this.drawParabolicOrbitGuide(ctx, sim, isTitleScreen);
      }
      if (sim.debris.length > 0) {
        this.drawDebrisRibbonAndDisk(ctx, sim);
      }
      this.drawBlackHoleCore(ctx, sim);
      if (sim.starVisible) {
        this.drawApproachingStar(ctx, sim);
      }
    }
    drawReticle(ctx, sim) {
      ctx.save();
      ctx.strokeStyle = "rgba(148, 175, 224, 0.08)";
      ctx.lineWidth = 1;
      const maxR = Math.max(this.width, this.height) * 0.55;
      for (let ring = 1; ring <= 4; ring++) {
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, ring * this.pixelsPerUnit * 1, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(this.centerX - maxR, this.centerY);
      ctx.lineTo(this.centerX + maxR, this.centerY);
      ctx.moveTo(this.centerX, this.centerY - maxR);
      ctx.lineTo(this.centerX, this.centerY + maxR);
      ctx.stroke();
      const tickR = this.pixelsPerUnit * 2.25;
      ctx.strokeStyle = "rgba(56, 242, 255, 0.14)";
      for (let i = 0; i < 36; i++) {
        const a = i / 36 * Math.PI * 2 + sim.visualTime * 0.015;
        const len = i % 3 === 0 ? 8 : 4;
        ctx.beginPath();
        ctx.moveTo(this.centerX + Math.cos(a) * tickR, this.centerY + Math.sin(a) * tickR);
        ctx.lineTo(this.centerX + Math.cos(a) * (tickR + len), this.centerY + Math.sin(a) * (tickR + len));
        ctx.stroke();
      }
      ctx.restore();
    }
    drawXrayFlareHalo(ctx, sim) {
      const intensity = sim.flareIntensity;
      const pulse = 0.92 + 0.08 * Math.sin(sim.visualTime * 6.2);
      const rOuter = this.pixelsPerUnit * (2.6 + intensity * 1.9) * pulse;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const uvGrad = ctx.createRadialGradient(
        this.centerX,
        this.centerY,
        this.rsPx(sim) * 0.9,
        this.centerX,
        this.centerY,
        rOuter
      );
      uvGrad.addColorStop(0, `rgba(190, 250, 255, ${0.42 * intensity})`);
      uvGrad.addColorStop(0.22, `rgba(56, 242, 255, ${0.32 * intensity})`);
      uvGrad.addColorStop(0.52, `rgba(168, 85, 247, ${0.18 * intensity})`);
      uvGrad.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = uvGrad;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, rOuter, 0, Math.PI * 2);
      ctx.fill();
      const spikeLen = this.pixelsPerUnit * (1.8 + intensity * 2.4) * pulse;
      const angles = [0.22, Math.PI * 0.5 + 0.22];
      for (const a of angles) {
        const grad = ctx.createLinearGradient(
          this.centerX - Math.cos(a) * spikeLen,
          this.centerY - Math.sin(a) * spikeLen,
          this.centerX + Math.cos(a) * spikeLen,
          this.centerY + Math.sin(a) * spikeLen
        );
        grad.addColorStop(0, "rgba(56, 242, 255, 0)");
        grad.addColorStop(0.5, `rgba(140, 248, 255, ${0.55 * intensity})`);
        grad.addColorStop(1, "rgba(56, 242, 255, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2 + intensity * 2.2;
        ctx.beginPath();
        ctx.moveTo(this.centerX - Math.cos(a) * spikeLen, this.centerY - Math.sin(a) * spikeLen);
        ctx.lineTo(this.centerX + Math.cos(a) * spikeLen, this.centerY + Math.sin(a) * spikeLen);
        ctx.stroke();
      }
      if (sim.shockFlash > 0.02) {
        const flashR = this.pixelsPerUnit * (1.1 + (1 - sim.shockFlash) * 1.4);
        const flashGrad = ctx.createRadialGradient(
          this.centerX,
          this.centerY,
          0,
          this.centerX,
          this.centerY,
          flashR
        );
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${sim.shockFlash * 0.75})`);
        flashGrad.addColorStop(0.4, `rgba(56, 242, 255, ${sim.shockFlash * 0.45})`);
        flashGrad.addColorStop(1, "rgba(56, 242, 255, 0)");
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, flashR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    rsPx(sim) {
      return Math.max(10, sim.rs * this.pixelsPerUnit);
    }
    rtPx(sim) {
      return Math.max(20, sim.rt * this.pixelsPerUnit);
    }
    drawBoundaryRings(ctx, sim, isTitleScreen) {
      const rtRadius = this.rtPx(sim);
      const rsRadius = this.rsPx(sim);
      ctx.save();
      const zoneGrad = ctx.createRadialGradient(
        this.centerX,
        this.centerY,
        rsRadius,
        this.centerX,
        this.centerY,
        rtRadius
      );
      zoneGrad.addColorStop(0, "rgba(246, 193, 92, 0.03)");
      zoneGrad.addColorStop(1, "rgba(246, 193, 92, 0.08)");
      ctx.fillStyle = zoneGrad;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, rtRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(246, 193, 92, 0.85)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -sim.visualTime * 10;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, rtRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(251, 113, 133, 0.72)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, rsRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!isTitleScreen) {
        ctx.font = '700 12px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe194";
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 4;
        ctx.fillText("TIDAL RADIUS (Rt)", this.centerX, this.centerY - rtRadius - 8);
        if (rsRadius >= 22) {
          ctx.font = '400 11px "Space Mono", monospace';
          ctx.fillStyle = "#fda4af";
          ctx.fillText("EVENT HORIZON", this.centerX, this.centerY + rsRadius + 14);
        }
      }
      ctx.restore();
    }
    drawParabolicOrbitGuide(ctx, sim, isTitleScreen) {
      const outcome = sim.getPredictedOutcome();
      const orbitColor = outcome === "tear" ? "rgba(56, 242, 255, 0.78)" : outcome === "swallow" ? "rgba(251, 113, 133, 0.8)" : "rgba(246, 193, 92, 0.58)";
      ctx.save();
      ctx.strokeStyle = orbitColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      const steps = 80;
      for (let i = 0; i <= steps; i++) {
        const nu = -2.35 + i / steps * 4.7;
        const wp = sim.getParabolaPoint(nu);
        const sp = this.worldToScreen(wp.x, wp.y);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const periWorld = sim.getParabolaPoint(0);
      const periScreen = this.worldToScreen(periWorld.x, periWorld.y);
      ctx.strokeStyle = orbitColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(periScreen.x, periScreen.y, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = orbitColor;
      ctx.beginPath();
      ctx.arc(periScreen.x, periScreen.y, 3, 0, Math.PI * 2);
      ctx.fill();
      if (!isTitleScreen && sim.phase === "ready") {
        ctx.font = '700 11px "Space Mono", monospace';
        ctx.fillStyle = orbitColor;
        ctx.textAlign = "left";
        ctx.fillText("Rp", periScreen.x + 11, periScreen.y + 4);
      }
      ctx.restore();
    }
    drawDebrisRibbonAndDisk(ctx, sim) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const unboundPts = [];
      const returningPts = [];
      for (const p of sim.debris) {
        const sp = this.worldToScreen(p.x, p.y);
        if (!p.bound) {
          unboundPts.push(sp);
        } else if (!p.inDisk) {
          returningPts.push(sp);
        }
      }
      if (unboundPts.length > 2) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(245, 158, 11, 0.28)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        unboundPts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 224, 140, 0.72)";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        unboundPts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();
      }
      if (returningPts.length > 2) {
        ctx.strokeStyle = "rgba(246, 193, 92, 0.26)";
        ctx.lineWidth = 12;
        ctx.beginPath();
        returningPts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 232, 165, 0.78)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        returningPts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();
      }
      if (sim.flareIntensity > 0.03) {
        const rsR = this.rsPx(sim);
        const diskOuter = Math.max(rsR * 2.5, this.rtPx(sim) * 0.92);
        const spiralArms = 3;
        for (let arm = 0; arm < spiralArms; arm++) {
          const baseA = arm / spiralArms * Math.PI * 2 + sim.visualTime * 1.9;
          ctx.strokeStyle = arm === 0 ? `rgba(56, 242, 255, ${0.42 * sim.flareIntensity})` : `rgba(246, 193, 92, ${0.38 * sim.flareIntensity})`;
          ctx.lineWidth = 3 + sim.flareIntensity * 3;
          ctx.beginPath();
          for (let s = 0; s <= 28; s++) {
            const frac = s / 28;
            const r = rsR * 1.25 + frac * (diskOuter - rsR * 1.25);
            const a = baseA - frac * 2.8;
            const x = this.centerX + Math.cos(a) * r;
            const y = this.centerY + Math.sin(a) * r;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      for (const p of sim.debris) {
        const sp = this.worldToScreen(p.x, p.y);
        if (p.inDisk) {
          const isCyan = p.heat > 0.55 && p.id % 3 === 0;
          ctx.fillStyle = isCyan ? `rgba(110, 247, 255, ${p.alpha})` : `rgba(255, 214, 118, ${p.alpha})`;
        } else if (p.bound) {
          ctx.fillStyle = `rgba(255, 226, 148, ${p.alpha})`;
        } else {
          ctx.fillStyle = `rgba(245, 166, 62, ${p.alpha * 0.9})`;
        }
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawBlackHoleCore(ctx, sim) {
      const rsR = this.rsPx(sim);
      const revealed = sim.bhRevealed;
      ctx.save();
      const shimmer = 0.5 + 0.5 * Math.sin(sim.visualTime * 2.2);
      const lensR = rsR * 1.32;
      ctx.strokeStyle = revealed > 0.2 ? `rgba(130, 246, 255, ${0.45 + revealed * 0.5})` : `rgba(180, 210, 255, ${0.18 + shimmer * 0.14})`;
      ctx.lineWidth = revealed > 0.2 ? 2.5 : 1.4;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, lensR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#020308";
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, rsR, 0, Math.PI * 2);
      ctx.fill();
      if (revealed > 0.05) {
        ctx.strokeStyle = `rgba(255, 232, 165, ${revealed * 0.9})`;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = "#38f2ff";
        ctx.shadowBlur = 14 * revealed;
        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, rsR * 1.04, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        ctx.font = '700 13px "Space Mono", monospace';
        ctx.fillStyle = "rgba(180, 200, 235, 0.55)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", this.centerX, this.centerY);
      }
      ctx.restore();
    }
    drawApproachingStar(ctx, sim) {
      const sp = this.worldToScreen(sim.starX, sim.starY);
      const star = sim.star;
      ctx.save();
      if (sim.starTrail.length > 2) {
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = star.colorGlow;
        ctx.lineCap = "round";
        for (let i = 1; i < sim.starTrail.length; i++) {
          const p0 = this.worldToScreen(sim.starTrail[i - 1].x, sim.starTrail[i - 1].y);
          const p1 = this.worldToScreen(sim.starTrail[i].x, sim.starTrail[i].y);
          const frac = i / sim.starTrail.length;
          ctx.globalAlpha = frac * 0.55;
          ctx.lineWidth = frac * 6;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      const baseR = 7 + star.radiusSolar * 3.8;
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sim.starAngle);
      ctx.scale(sim.starStretch, 1 / Math.sqrt(sim.starStretch));
      ctx.globalCompositeOperation = "lighter";
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, baseR * 2.8);
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(0.32, star.colorCore);
      glow.addColorStop(0.65, star.colorGlow);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  // src/sim/tdeSimulation.ts
  var DEBRIS_COUNT = 220;
  var MAX_OBSERVE_MONTHS = 16;
  var TdeSimulation = class {
    currentCase = OBSERVATORY_CASES[0];
    starTypeId = "sun_like";
    /** Closest approach as a multiple of current star's Tidal Radius (Rp / Rt) */
    approachRatio = 1.35;
    timeWarp = 1;
    phase = "ready";
    /** Simulation clock in months after disruption (negative while approaching) */
    simMonths = 0;
    /** Ambient animation clock in real seconds */
    visualTime = 0;
    /** Star current state on parabolic approach / slingshot */
    starX = -3.4;
    starY = -1.6;
    starNu = -2.25;
    // true anomaly along parabola (radians, 0 = pericenter)
    starStretch = 1;
    starAngle = 0;
    starVisible = true;
    starTrail = [];
    /** Disruption debris & accretion state */
    debris = [];
    lightCurve = [];
    currentFlux = 0;
    peakFluxObserved = 0;
    peakMonthObserved = 0;
    flareIntensity = 0;
    // 0..1 visual glow intensity
    shockFlash = 0;
    // 0..1 self-intersection flash pulse
    bhRevealed = 0;
    // 0..1 fades in black hole shadow & photon ring when flare ignites
    /** True penetration factor beta = Rt / Rp for current launch */
    activeBeta = 1;
    lastSampledMonth = -1;
    triggeredBoundNote = false;
    triggeredShockNote = false;
    triggeredDecayNote = false;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.loadCase(0);
    }
    get star() {
      return STAR_TYPES[this.starTypeId];
    }
    get rs() {
      return computeSchwarzschildRadius(this.currentCase.trueMassMillionSolar);
    }
    get rt() {
      return computeTidalRadius(this.currentCase.trueMassMillionSolar, this.star);
    }
    /** Pericenter (closest approach) distance Rp in simulation units */
    get rp() {
      return Math.max(0.08, this.approachRatio * this.rt);
    }
    /** Whether the current aim will shred, swallow, or safely slingshot */
    getPredictedOutcome() {
      if (this.rp <= this.rs * 1.04) return "swallow";
      if (this.rp <= this.rt) return "tear";
      return "safe";
    }
    loadCase(caseIndex) {
      const idx = Math.max(0, Math.min(OBSERVATORY_CASES.length - 1, caseIndex));
      this.currentCase = OBSERVATORY_CASES[idx];
      this.starTypeId = this.currentCase.defaultStar;
      this.approachRatio = this.currentCase.defaultApproachRatio;
      this.resetRun();
    }
    setStarType(id) {
      if (this.phase !== "ready") {
        this.resetRun();
      }
      this.starTypeId = id;
      this.positionStarAtStart();
    }
    setApproachRatio(ratio) {
      this.approachRatio = Math.max(0.12, Math.min(2.4, ratio));
      if (this.phase === "ready") {
        this.positionStarAtStart();
      }
    }
    resetRun() {
      this.phase = "ready";
      this.simMonths = 0;
      this.starNu = -2.28;
      this.starStretch = 1;
      this.starVisible = true;
      this.starTrail = [];
      this.debris = [];
      this.lightCurve = [];
      this.currentFlux = 0;
      this.peakFluxObserved = 0;
      this.peakMonthObserved = 0;
      this.flareIntensity = 0;
      this.shockFlash = 0;
      this.bhRevealed = 0;
      this.lastSampledMonth = -1;
      this.triggeredBoundNote = false;
      this.triggeredShockNote = false;
      this.triggeredDecayNote = false;
      this.positionStarAtStart();
      this.callbacks.onPhaseChange?.("ready");
    }
    /** Sets up an eye-catching live background TDE demo for the Title Screen */
    startTitleDemo() {
      this.loadCase(0);
      this.starTypeId = "sun_like";
      this.approachRatio = 0.62;
      this.timeWarp = 1.6;
      this.launch();
      for (let i = 0; i < 145; i++) {
        this.step(1 / 60, true);
      }
      this.timeWarp = 0.25;
    }
    /**
     * Parabolic orbit equation rotated so the star enters from the upper-left,
     * swings counterclockwise around the black hole on the right (+X = pericenter),
     * and exits toward the lower-left.
     */
    getParabolaPoint(nu, rpVal = this.rp) {
      const denom = Math.max(0.12, 1 + Math.cos(nu));
      const r = 2 * rpVal / denom;
      const rot = -0.38;
      const theta = nu + rot;
      return {
        x: r * Math.cos(theta),
        y: r * Math.sin(theta)
      };
    }
    positionStarAtStart() {
      this.starNu = -2.25;
      const p = this.getParabolaPoint(this.starNu);
      this.starX = p.x;
      this.starY = p.y;
      this.starAngle = Math.atan2(-p.y, -p.x);
      this.starStretch = 1;
    }
    launch() {
      if (this.phase !== "ready") {
        this.resetRun();
      }
      this.phase = "approaching";
      this.simMonths = 0;
      this.starNu = -2.25;
      this.starTrail = [];
      this.activeBeta = Math.max(1, this.rt / Math.max(0.08, this.rp));
      this.callbacks.onPhaseChange?.("approaching");
    }
    step(realDt, silent = false) {
      const dt = Math.min(0.05, Math.max(0, realDt));
      this.visualTime += dt;
      if (this.phase === "ready") {
        this.positionStarAtStart();
        return;
      }
      if (this.timeWarp <= 0) return;
      const effDt = dt * this.timeWarp;
      if (this.phase === "approaching") {
        this.stepApproaching(effDt, silent);
      } else if (this.phase === "slingshot") {
        this.stepSlingshot(effDt);
      } else if (this.phase === "swallowed") {
        this.stepSwallowed(effDt);
      } else if (this.phase === "shredding" || this.phase === "flaring") {
        this.stepDisruption(effDt, silent);
      }
    }
    stepApproaching(effDt, silent) {
      const p0 = this.getParabolaPoint(this.starNu);
      const r = Math.hypot(p0.x, p0.y);
      const omega = Math.min(3.4, 1.05 / Math.max(0.32, r * r * 0.42));
      this.starNu += omega * effDt * 0.72;
      const p = this.getParabolaPoint(this.starNu);
      this.starX = p.x;
      this.starY = p.y;
      this.starAngle = Math.atan2(-p.y, -p.x);
      this.starTrail.push({ x: p.x, y: p.y });
      if (this.starTrail.length > 70) this.starTrail.shift();
      const dist = Math.hypot(p.x, p.y);
      const tidalRatio = this.rt / Math.max(0.15, dist);
      this.starStretch = 1 + Math.pow(Math.max(0, tidalRatio - 0.35), 2.1) * 1.45;
      const outcome = this.getPredictedOutcome();
      if (outcome === "swallow" && dist <= this.rs * 1.12) {
        this.phase = "swallowed";
        this.starVisible = false;
        this.bhRevealed = 0.75;
        if (!silent) {
          this.callbacks.onPhaseChange?.("swallowed");
          this.callbacks.onConceptTrigger?.("hills_limit");
          this.callbacks.onToast?.("Swallowed Whole! Crossed inside the Event Horizon \u2014 no flare escaped.");
        }
        return;
      }
      if (outcome === "tear" && this.starNu >= -0.22) {
        this.spawnDebrisRibbon();
        this.phase = "shredding";
        this.starVisible = false;
        this.simMonths = 0.02;
        if (!silent) {
          this.callbacks.onPhaseChange?.("shredding");
          this.callbacks.onToast?.("Tidal Disruption! Gravity is tearing the star into a golden ribbon.");
        }
        return;
      }
      if (outcome === "safe" && this.starNu >= 0.05) {
        this.phase = "slingshot";
        if (!silent) {
          this.callbacks.onPhaseChange?.("slingshot");
          this.callbacks.onToast?.("Safe Slingshot! Passed outside the Tidal Radius \u2014 aim closer to trigger a flare.");
        }
      }
    }
    stepSlingshot(effDt) {
      const p0 = this.getParabolaPoint(this.starNu);
      const r = Math.hypot(p0.x, p0.y);
      const omega = Math.min(3, 1.05 / Math.max(0.32, r * r * 0.42));
      this.starNu += omega * effDt * 0.72;
      if (this.starNu > 2.38) {
        this.starVisible = false;
        return;
      }
      const p = this.getParabolaPoint(this.starNu);
      this.starX = p.x;
      this.starY = p.y;
      this.starAngle = Math.atan2(-p.y, -p.x);
      const dist = Math.hypot(p.x, p.y);
      this.starStretch = 1 + Math.pow(Math.max(0, this.rt / Math.max(0.2, dist) - 0.4), 1.8) * 0.8;
      this.starTrail.push({ x: p.x, y: p.y });
      if (this.starTrail.length > 85) this.starTrail.shift();
    }
    stepSwallowed(effDt) {
      this.bhRevealed = Math.max(0.3, this.bhRevealed - effDt * 0.08);
    }
    spawnDebrisRibbon() {
      this.debris = [];
      const baseAngle = Math.atan2(this.starY, this.starX);
      const rpVal = this.rp;
      const tFb = computeFallbackMonths(this.currentCase.trueMassMillionSolar, this.star);
      for (let i = 0; i < DEBRIS_COUNT; i++) {
        const u = i / (DEBRIS_COUNT - 1);
        const streamFrac = u * 2 - 1;
        const bound = streamFrac < 0;
        const hash = Math.sin(i * 12.9898) * 43758.5453;
        const jitter = hash - Math.floor(hash) - 0.5;
        const spread = streamFrac * 0.14;
        const startR = Math.max(this.rs * 1.15, rpVal + spread);
        const startAng = baseAngle;
        const boundRank = bound ? Math.abs(streamFrac) : 0;
        const particleFallback = bound ? tFb * (0.42 + (1 - boundRank) * 2.4) : 999;
        const loopApocenter = bound ? Math.max(rpVal * 2.1, this.rt * (1.7 + (1 - boundRank) * 2.1)) : 10;
        const diskRadius = this.rs * 1.55 + (0.22 + (1 - boundRank) * 0.88 + jitter * 0.08) * Math.max(0.32, this.rt * 0.58);
        this.debris.push({
          id: i,
          streamFrac,
          bound,
          x: startR * Math.cos(startAng),
          y: startR * Math.sin(startAng),
          angle: startAng,
          radius: startR,
          angularSpeed: 1.55 + (1 - Math.abs(streamFrac)) * 0.7,
          eccentricity: 0.72 + (1 - boundRank) * 0.2,
          semiMajor: loopApocenter * 0.55,
          escapeAngle: baseAngle + 0.52 + streamFrac * 0.62,
          escapeSpeed: 0.24 + Math.max(0, streamFrac) * 0.52,
          fallbackMonths: particleFallback,
          inDisk: false,
          diskRadius,
          diskAngle: startAng + jitter * 0.4,
          diskSpeed: 2.3 / Math.pow(Math.max(0.28, diskRadius), 1.15),
          heat: 0,
          size: 1.6 + (1 - Math.abs(streamFrac)) * 2.2,
          alpha: 0.95
        });
      }
    }
    stepDisruption(effDt, silent) {
      const monthsDelta = effDt * 0.55;
      if (this.simMonths < MAX_OBSERVE_MONTHS) {
        this.simMonths = Math.min(MAX_OBSERVE_MONTHS, this.simMonths + monthsDelta);
      }
      const tFb = computeFallbackMonths(this.currentCase.trueMassMillionSolar, this.star);
      const flux = evaluateTdeFlux(
        this.simMonths,
        this.currentCase.trueMassMillionSolar,
        this.star,
        this.activeBeta
      );
      this.currentFlux = flux;
      if (flux > this.peakFluxObserved) {
        this.peakFluxObserved = flux;
        this.peakMonthObserved = this.simMonths;
      }
      const maxRef = computePeakFlux(this.currentCase.trueMassMillionSolar, this.star, this.activeBeta);
      const linearRatio = Math.min(1, flux / Math.max(1, maxRef));
      const targetIntensity = Math.min(1, Math.pow(linearRatio, 0.55));
      this.flareIntensity += (targetIntensity - this.flareIntensity) * Math.min(1, effDt * 4.5);
      if (this.simMonths > tFb * 0.3) {
        this.bhRevealed = Math.min(1, this.bhRevealed + effDt * 0.45);
      }
      if (!silent) {
        if (!this.triggeredBoundNote && this.simMonths >= tFb * 0.25) {
          this.triggeredBoundNote = true;
          this.callbacks.onConceptTrigger?.("unbound_bound");
        }
        if (this.phase === "shredding" && this.simMonths >= tFb * 0.52) {
          this.phase = "flaring";
          this.shockFlash = 1;
          this.callbacks.onPhaseChange?.("flaring");
          if (!this.triggeredShockNote) {
            this.triggeredShockNote = true;
            this.callbacks.onConceptTrigger?.("self_intersection");
          }
          this.callbacks.onToast?.("UV/X-Ray Flare Ignited! Bound debris collided to form a glowing accretion disk.");
        }
        if (!this.triggeredDecayNote && this.simMonths >= tFb * 1.85) {
          this.triggeredDecayNote = true;
          this.callbacks.onConceptTrigger?.("t53_decay");
        }
      } else if (this.phase === "shredding" && this.simMonths >= tFb * 0.52) {
        this.phase = "flaring";
        this.shockFlash = 1;
      }
      this.shockFlash = Math.max(0, this.shockFlash - effDt * 0.65);
      if (this.simMonths - this.lastSampledMonth >= 0.22 || this.lightCurve.length === 0) {
        this.lastSampledMonth = this.simMonths;
        const noiseWave = Math.sin(this.simMonths * 19.7 + this.currentCase.index * 3.1) * 0.025;
        const observedFlux = Math.max(0.05, flux * (1 + noiseWave));
        this.lightCurve.push({
          month: this.simMonths,
          flux,
          observedFlux
        });
      }
      for (let i = 0; i < this.debris.length; i++) {
        const p = this.debris[i];
        if (!p.bound) {
          const t = this.simMonths;
          const sweep = Math.min(2.2, t * 0.42);
          const ang = p.escapeAngle + sweep * (0.45 - p.streamFrac * 0.16);
          const rad = this.rp + t * p.escapeSpeed * (1.25 + p.streamFrac * 0.45);
          p.x = rad * Math.cos(ang);
          p.y = rad * Math.sin(ang);
          p.heat = Math.max(0, 0.25 - t * 0.04);
          p.alpha = Math.max(0.14, 0.96 - t * 0.055);
        } else if (!p.inDisk) {
          const frac = Math.min(1, this.simMonths / Math.max(0.25, p.fallbackMonths));
          const loopAngle = p.angle + frac * Math.PI * 2.15;
          const loopR = this.rp + Math.sin(frac * Math.PI) * p.semiMajor * 1.45;
          p.x = loopR * Math.cos(loopAngle);
          p.y = loopR * Math.sin(loopAngle);
          p.heat = frac > 0.78 ? (frac - 0.78) / 0.22 : 0.12;
          p.alpha = 0.95;
          if (frac >= 1) {
            p.inDisk = true;
            p.diskAngle = Math.atan2(p.y, p.x);
            p.heat = 1;
          }
        } else {
          p.diskAngle += p.diskSpeed * effDt * 0.85;
          const targetR = Math.max(this.rs * 1.4, p.diskRadius * (1 - 0.012 * Math.min(10, this.simMonths)));
          p.radius += (targetR - p.radius) * Math.min(1, effDt * 2.5);
          p.x = p.radius * Math.cos(p.diskAngle);
          p.y = p.radius * Math.sin(p.diskAngle);
          p.heat = Math.max(0.18, this.flareIntensity * 0.95);
          p.alpha = 0.55 + this.flareIntensity * 0.42;
        }
      }
    }
  };

  // src/ui/hudController.ts
  var HudController = class {
    sim;
    renderer;
    sound;
    saveData;
    hooks;
    screen = "title";
    estimatedMass = 6;
    currentFitPercent = 0;
    tutorialStep = 0;
    activeMobileTab = "controls";
    conceptQueue = [];
    activeConcept = null;
    toastTimer = 0;
    isDraggingOrbit = false;
    // Cached DOM references
    elTitleOverlay;
    elHud;
    elBtnStart;
    elBtnCaseCycle;
    elCaseNum;
    elCaseName;
    elSolvedCount;
    elCaseMenu;
    elBtnGlossary;
    elBtnMute;
    elMuteIcon;
    elMuteLabel;
    elTutorialBanner;
    elTutorialBadge;
    elTutorialText;
    elBtnTutorialSkip;
    elEventToast;
    elTabControls;
    elTabAnalysis;
    elTabAnalysisDot;
    elPanelControls;
    elPanelAnalysis;
    elSimTime;
    elStarReadout;
    elStarButtons;
    elSliderApproach;
    elApproachReadout;
    elApproachHint;
    elBtnLaunch;
    elBtnReset;
    elWarpButtons;
    elFlareBadge;
    elMetricPeak;
    elMetricFit;
    elSliderMass;
    elMassReadout;
    elEstimatorTip;
    elBtnSubmitMass;
    elConceptModal;
    elConceptTitle;
    elConceptBody;
    elBtnConceptOk;
    elVictoryModal;
    elVictoryTitle;
    elVictoryEst;
    elVictoryTrue;
    elVictoryAcc;
    elVictorySummary;
    elBtnVictoryStay;
    elBtnVictoryNext;
    elGlossaryModal;
    elGlossaryList;
    elBtnGlossaryClose;
    constructor(sim, renderer, sound, saveData, hooks) {
      this.sim = sim;
      this.renderer = renderer;
      this.sound = sound;
      this.saveData = saveData;
      this.hooks = hooks;
      this.elTitleOverlay = this.mustGet("title-overlay");
      this.elHud = this.mustGet("hud");
      this.elBtnStart = this.mustGet("btn-start");
      this.elBtnCaseCycle = this.mustGet("btn-case-cycle");
      this.elCaseNum = this.mustGet("hud-case-num");
      this.elCaseName = this.mustGet("hud-case-name");
      this.elSolvedCount = this.mustGet("hud-solved-count");
      this.elCaseMenu = this.mustGet("case-menu");
      this.elBtnGlossary = this.mustGet("btn-glossary");
      this.elBtnMute = this.mustGet("btn-mute");
      this.elMuteIcon = this.mustGet("mute-icon");
      this.elMuteLabel = this.mustGet("mute-label");
      this.elTutorialBanner = this.mustGet("tutorial-banner");
      this.elTutorialBadge = this.mustGet("tutorial-step-badge");
      this.elTutorialText = this.mustGet("tutorial-text");
      this.elBtnTutorialSkip = this.mustGet("btn-tutorial-skip");
      this.elEventToast = this.mustGet("event-toast");
      this.elTabControls = this.mustGet("tab-controls");
      this.elTabAnalysis = this.mustGet("tab-analysis");
      this.elTabAnalysisDot = this.mustGet("tab-analysis-dot");
      this.elPanelControls = this.mustGet("panel-controls");
      this.elPanelAnalysis = this.mustGet("panel-analysis");
      this.elSimTime = this.mustGet("hud-sim-time");
      this.elStarReadout = this.mustGet("star-stats-readout");
      this.elStarButtons = document.querySelectorAll("#star-type-group .star-btn");
      this.elSliderApproach = this.mustGet("slider-approach");
      this.elApproachReadout = this.mustGet("approach-readout");
      this.elApproachHint = this.mustGet("approach-zone-hint");
      this.elBtnLaunch = this.mustGet("btn-launch");
      this.elBtnReset = this.mustGet("btn-reset");
      this.elWarpButtons = document.querySelectorAll(".warp-btn");
      this.elFlareBadge = this.mustGet("flare-status-badge");
      this.elMetricPeak = this.mustGet("metric-peak");
      this.elMetricFit = this.mustGet("metric-fit");
      this.elSliderMass = this.mustGet("slider-mass");
      this.elMassReadout = this.mustGet("mass-estimate-readout");
      this.elEstimatorTip = this.mustGet("estimator-tip");
      this.elBtnSubmitMass = this.mustGet("btn-submit-mass");
      this.elConceptModal = this.mustGet("concept-modal");
      this.elConceptTitle = this.mustGet("concept-title");
      this.elConceptBody = this.mustGet("concept-body");
      this.elBtnConceptOk = this.mustGet("btn-concept-ok");
      this.elVictoryModal = this.mustGet("victory-modal");
      this.elVictoryTitle = this.mustGet("victory-title");
      this.elVictoryEst = this.mustGet("victory-est");
      this.elVictoryTrue = this.mustGet("victory-true");
      this.elVictoryAcc = this.mustGet("victory-acc");
      this.elVictorySummary = this.mustGet("victory-summary");
      this.elBtnVictoryStay = this.mustGet("btn-victory-stay");
      this.elBtnVictoryNext = this.mustGet("btn-victory-next");
      this.elGlossaryModal = this.mustGet("glossary-modal");
      this.elGlossaryList = this.mustGet("glossary-list");
      this.elBtnGlossaryClose = this.mustGet("btn-glossary-close");
      this.populateGlossary();
      this.bindEvents();
      this.updateMuteUi();
      this.updateMobileTabUi();
    }
    mustGet(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing HUD element #${id}`);
      return el;
    }
    populateGlossary() {
      this.elGlossaryList.innerHTML = "";
      for (const entry of GLOSSARY_ENTRIES) {
        const item = document.createElement("div");
        item.className = "glossary-item";
        const term = document.createElement("div");
        term.className = "glossary-term";
        term.textContent = entry.term;
        const def = document.createElement("div");
        def.className = "glossary-def";
        def.textContent = entry.definition;
        item.appendChild(term);
        item.appendChild(def);
        this.elGlossaryList.appendChild(item);
      }
    }
    bindEvents() {
      this.elBtnStart.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.enterObservatory();
      });
      this.elBtnCaseCycle.addEventListener("click", (e) => {
        e.stopPropagation();
        this.sound.playClick();
        this.rebuildCaseMenu();
        this.elCaseMenu.classList.toggle("hidden");
      });
      document.addEventListener("click", () => {
        this.elCaseMenu.classList.add("hidden");
      });
      this.elBtnGlossary.addEventListener("click", () => {
        this.sound.playClick();
        this.elGlossaryModal.classList.remove("hidden");
      });
      this.elBtnGlossaryClose.addEventListener("click", () => {
        this.sound.playClick();
        this.elGlossaryModal.classList.add("hidden");
      });
      this.elGlossaryModal.addEventListener("click", (e) => {
        if (e.target === this.elGlossaryModal) {
          this.elGlossaryModal.classList.add("hidden");
        }
      });
      this.elBtnMute.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.toggleMute();
        this.updateMuteUi();
      });
      this.elBtnTutorialSkip.addEventListener("click", () => {
        this.sound.playClick();
        this.saveData.tutorialDone = true;
        this.elTutorialBanner.classList.add("hidden");
        this.hooks.onSaveRequested();
      });
      this.elTabControls.addEventListener("click", () => {
        this.sound.playClick();
        this.activeMobileTab = "controls";
        this.updateMobileTabUi();
      });
      this.elTabAnalysis.addEventListener("click", () => {
        this.sound.playClick();
        this.activeMobileTab = "analysis";
        this.elTabAnalysisDot.classList.add("hidden");
        this.updateMobileTabUi();
      });
      this.elStarButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const starId = btn.dataset.star;
          if (!starId || !STAR_TYPES[starId]) return;
          this.sound.playClick();
          this.sim.setStarType(starId);
          this.syncControlsFromSim();
        });
      });
      this.elSliderApproach.addEventListener("input", () => {
        const val = parseFloat(this.elSliderApproach.value);
        this.sim.setApproachRatio(val);
        this.syncApproachReadout();
        this.checkTutorialProgress();
      });
      this.elBtnLaunch.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playLaunch();
        this.sim.launch();
        this.syncControlsFromSim();
        this.checkTutorialProgress();
      });
      this.elBtnReset.addEventListener("click", () => {
        this.sound.playClick();
        this.sim.resetRun();
        this.syncControlsFromSim();
      });
      this.elWarpButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const warp = parseFloat(btn.dataset.warp || "1");
          this.sound.playClick();
          this.sim.timeWarp = warp;
          this.syncWarpButtons();
        });
      });
      this.elSliderMass.addEventListener("input", () => {
        this.estimatedMass = parseFloat(this.elSliderMass.value);
        this.syncEstimatorReadout();
      });
      this.elBtnSubmitMass.addEventListener("click", () => {
        this.handleMassSubmission();
      });
      this.elBtnConceptOk.addEventListener("click", () => {
        this.sound.playClick();
        this.dismissConceptCard();
      });
      this.elBtnVictoryStay.addEventListener("click", () => {
        this.sound.playClick();
        this.elVictoryModal.classList.add("hidden");
      });
      this.elBtnVictoryNext.addEventListener("click", () => {
        this.sound.playClick();
        this.elVictoryModal.classList.add("hidden");
        const nextIdx = (this.sim.currentCase.index + 1) % OBSERVATORY_CASES.length;
        this.selectCase(nextIdx);
      });
      const canvas = document.getElementById("sim-canvas");
      const handlePointerAdjust = (clientX, clientY) => {
        if (this.screen !== "playing" || this.sim.phase !== "ready") return;
        const rect = canvas.getBoundingClientRect();
        const sx = clientX - rect.left;
        const sy = clientY - rect.top;
        const worldDist = this.renderer.screenToWorldDist(sx, sy);
        const ratio = worldDist / Math.max(0.1, this.sim.rt);
        this.sim.setApproachRatio(ratio);
        this.elSliderApproach.value = this.sim.approachRatio.toFixed(2);
        this.syncApproachReadout();
        this.checkTutorialProgress();
      };
      canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.sim.phase !== "ready") return;
        this.sound.unlockAndStartBgm();
        this.isDraggingOrbit = true;
        handlePointerAdjust(e.clientX, e.clientY);
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.isDraggingOrbit) return;
        handlePointerAdjust(e.clientX, e.clientY);
      });
      window.addEventListener("pointerup", () => {
        this.isDraggingOrbit = false;
      });
    }
    enterObservatory() {
      if (this.screen === "playing") return;
      this.screen = "playing";
      this.elTitleOverlay.classList.add("hidden");
      this.elHud.classList.remove("hidden");
      const startIdx = Math.max(0, Math.min(OBSERVATORY_CASES.length - 1, this.saveData.currentCaseIndex));
      this.selectCase(startIdx, true);
      this.hooks.onStartGame();
    }
    selectCase(index, silent = false) {
      this.sim.loadCase(index);
      this.sim.timeWarp = 1;
      this.saveData.currentCaseIndex = this.sim.currentCase.index;
      this.estimatedMass = 12;
      this.elSliderMass.value = this.estimatedMass.toFixed(1);
      this.elCaseMenu.classList.add("hidden");
      this.syncControlsFromSim();
      this.syncHeaderFromSim();
      this.syncEstimatorReadout();
      this.updateTutorialBanner();
      if (!silent) {
        this.showToast(`Case ${this.sim.currentCase.index + 1}: ${this.sim.currentCase.title} (${this.sim.currentCase.galaxyName})`);
        this.hooks.onSaveRequested();
      }
      if (this.saveData.tutorialDone && !this.saveData.seenConcepts.includes("tidal_radius")) {
        this.triggerConcept("tidal_radius");
      }
    }
    rebuildCaseMenu() {
      this.elCaseMenu.innerHTML = "";
      for (const c of OBSERVATORY_CASES) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `case-option${c.index === this.sim.currentCase.index ? " active" : ""}`;
        const left = document.createElement("div");
        const name = document.createElement("div");
        name.className = "case-opt-name";
        name.textContent = `${c.index + 1}. ${c.title}`;
        const sub = document.createElement("div");
        sub.className = "case-opt-sub";
        sub.textContent = c.galaxyName;
        left.appendChild(name);
        left.appendChild(sub);
        btn.appendChild(left);
        if (this.saveData.solvedCaseIds.includes(c.id)) {
          const badge = document.createElement("span");
          badge.className = "case-opt-badge";
          badge.textContent = `${c.trueMassMillionSolar.toFixed(1)}M M\u2609`;
          btn.appendChild(badge);
        }
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.sound.playClick();
          this.selectCase(c.index);
        });
        this.elCaseMenu.appendChild(btn);
      }
    }
    onPhaseChange(phase) {
      if (this.screen !== "playing") return;
      if (phase === "shredding") {
        this.sound.playShred();
      } else if (phase === "flaring") {
        this.sound.playFlare();
        if (this.activeMobileTab === "controls") {
          this.elTabAnalysisDot.classList.remove("hidden");
        }
      } else if (phase === "slingshot") {
        this.sound.playSlingshot();
      } else if (phase === "swallowed") {
        this.sound.playSwallow();
      }
      this.syncControlsFromSim();
      this.checkTutorialProgress();
    }
    triggerConcept(conceptId) {
      if (this.screen !== "playing") return;
      if (this.saveData.seenConcepts.includes(conceptId)) return;
      if (this.activeConcept === conceptId || this.conceptQueue.includes(conceptId)) return;
      this.saveData.seenConcepts.push(conceptId);
      this.hooks.onSaveRequested();
      if (!this.activeConcept) {
        this.showConceptCard(conceptId);
      } else {
        this.conceptQueue.push(conceptId);
      }
    }
    showConceptCard(conceptId) {
      const note = CONCEPT_NOTES[conceptId];
      if (!note) return;
      this.activeConcept = conceptId;
      this.elConceptTitle.textContent = note.title;
      this.elConceptBody.textContent = note.body;
      this.elConceptModal.classList.remove("hidden");
    }
    dismissConceptCard() {
      this.elConceptModal.classList.add("hidden");
      this.activeConcept = null;
      if (this.conceptQueue.length > 0) {
        const next = this.conceptQueue.shift();
        this.showConceptCard(next);
      }
    }
    showToast(message) {
      if (this.screen !== "playing") return;
      this.elEventToast.textContent = message;
      this.elEventToast.classList.remove("hidden");
      this.toastTimer = 4.6;
    }
    syncHeaderFromSim() {
      const c = this.sim.currentCase;
      this.elCaseNum.textContent = `CASE ${c.index + 1}/${OBSERVATORY_CASES.length}`;
      this.elCaseName.textContent = c.title;
      this.elSolvedCount.textContent = `${this.saveData.solvedCaseIds.length} / ${OBSERVATORY_CASES.length}`;
    }
    syncControlsFromSim() {
      const star = this.sim.star;
      this.elStarReadout.textContent = `${star.massSolar.toFixed(1)} M\u2609 \u2022 ${star.radiusSolar.toFixed(1)} R\u2609`;
      this.elStarButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.star === this.sim.starTypeId);
      });
      this.elSliderApproach.value = this.sim.approachRatio.toFixed(2);
      this.elSliderApproach.disabled = this.sim.phase !== "ready";
      this.elBtnLaunch.disabled = this.sim.phase !== "ready";
      this.elBtnLaunch.textContent = this.sim.phase === "ready" ? "LAUNCH STAR" : "IN PROGRESS";
      this.syncApproachReadout();
      this.syncWarpButtons();
      this.syncFlareBadge();
    }
    syncApproachReadout() {
      this.elApproachReadout.innerHTML = `${this.sim.approachRatio.toFixed(2)} R<sub>t</sub>`;
      const outcome = this.sim.getPredictedOutcome();
      this.elApproachHint.className = "approach-zone-hint";
      if (outcome === "swallow") {
        this.elApproachHint.classList.add("zone-swallow");
        this.elApproachHint.textContent = "Inside Event Horizon \u2014 Swallowed Whole (No Flare!)";
      } else if (outcome === "tear") {
        this.elApproachHint.classList.add("zone-tear");
        this.elApproachHint.textContent = "Inside Tidal Radius \u2014 Star Will Shred & Flare!";
      } else {
        this.elApproachHint.classList.add("zone-safe");
        this.elApproachHint.textContent = "Safe Slingshot \u2014 Outside Tidal Radius";
      }
    }
    syncWarpButtons() {
      this.elWarpButtons.forEach((btn) => {
        const w = parseFloat(btn.dataset.warp || "1");
        btn.classList.toggle("active", Math.abs(w - this.sim.timeWarp) < 0.01);
      });
    }
    syncFlareBadge() {
      const p = this.sim.phase;
      this.elFlareBadge.className = "panel-badge";
      if (p === "flaring") {
        this.elFlareBadge.classList.add("flaring");
        this.elFlareBadge.textContent = "FLARING";
      } else if (p === "shredding") {
        this.elFlareBadge.classList.add("flaring");
        this.elFlareBadge.textContent = "SHREDDING";
      } else if (p === "slingshot") {
        this.elFlareBadge.classList.add("safe");
        this.elFlareBadge.textContent = "SLINGSHOT";
      } else if (p === "swallowed") {
        this.elFlareBadge.classList.add("swallowed");
        this.elFlareBadge.textContent = "SWALLOWED";
      } else if (p === "approaching") {
        this.elFlareBadge.textContent = "APPROACHING";
      } else {
        this.elFlareBadge.textContent = "DORMANT";
      }
    }
    syncEstimatorReadout() {
      this.elMassReadout.textContent = `${this.estimatedMass.toFixed(1)}M M\u2609`;
      const hasEnoughData = this.sim.lightCurve.length >= 6;
      if (hasEnoughData) {
        this.currentFitPercent = computeModelFitPercent(
          this.sim.lightCurve,
          this.estimatedMass,
          this.sim.star,
          this.sim.activeBeta
        );
        this.elMetricFit.textContent = `${this.currentFitPercent}%`;
        this.elMetricPeak.textContent = `${this.sim.peakMonthObserved.toFixed(1)} mo`;
        this.elBtnSubmitMass.disabled = false;
        if (this.currentFitPercent >= 90) {
          this.elEstimatorTip.textContent = "Strong curve match! Press Submit Mass Estimate to weigh the black hole.";
        } else {
          this.elEstimatorTip.innerHTML = "Slide until the dashed gold <strong>t<sup>&minus;5/3</sup></strong> model lines up with the cyan flare data.";
        }
      } else {
        this.currentFitPercent = 0;
        this.elMetricFit.textContent = "--%";
        this.elMetricPeak.textContent = "-- mo";
        this.elBtnSubmitMass.disabled = true;
        this.elEstimatorTip.innerHTML = "Trigger a flare, then match the dashed gold t<sup>&minus;5/3</sup> curve to the cyan data.";
      }
    }
    handleMassSubmission() {
      if (this.sim.lightCurve.length < 6) return;
      const trueMass = this.sim.currentCase.trueMassMillionSolar;
      const relErr = Math.abs(this.estimatedMass - trueMass) / trueMass;
      const accuracy = Math.max(0, Math.min(100, Math.round((1 - relErr) * 100)));
      if (relErr <= 0.14 || this.currentFitPercent >= 88) {
        this.sound.playSuccess();
        const c = this.sim.currentCase;
        if (!this.saveData.solvedCaseIds.includes(c.id)) {
          this.saveData.solvedCaseIds.push(c.id);
        }
        if (!this.saveData.tutorialDone) {
          this.saveData.tutorialDone = true;
          this.elTutorialBanner.classList.add("hidden");
        }
        this.hooks.onSaveRequested();
        this.syncHeaderFromSim();
        this.elVictoryTitle.textContent = `${c.title} (${c.galaxyName})`;
        this.elVictoryEst.textContent = `${this.estimatedMass.toFixed(1)}M M\u2609`;
        this.elVictoryTrue.textContent = `${trueMass.toFixed(1)}M M\u2609`;
        this.elVictoryAcc.textContent = `${accuracy}%`;
        this.elVictorySummary.textContent = c.solvedSummary;
        const isLast = c.index === OBSERVATORY_CASES.length - 1;
        this.elBtnVictoryNext.textContent = isLast ? "Replay Case 1" : "Next Case";
        this.elVictoryModal.classList.remove("hidden");
      } else {
        this.sound.playError();
        const direction = this.estimatedMass < trueMass ? "heavier (wider curve)" : "lighter (narrower curve)";
        this.showToast(`Not quite! Fit is ${this.currentFitPercent}%. Try a ${direction} black hole mass.`);
      }
    }
    updateTutorialBanner() {
      if (this.saveData.tutorialDone || this.sim.currentCase.index !== 0 || this.screen !== "playing") {
        this.elTutorialBanner.classList.add("hidden");
        return;
      }
      this.elTutorialBanner.classList.remove("hidden");
      this.elTutorialBadge.textContent = `GUIDE ${this.tutorialStep + 1}/${TUTORIAL_STEPS.length}`;
      this.elTutorialText.textContent = TUTORIAL_STEPS[this.tutorialStep] || "";
    }
    checkTutorialProgress() {
      if (this.saveData.tutorialDone || this.sim.currentCase.index !== 0) return;
      if (this.tutorialStep === 0 && this.sim.getPredictedOutcome() === "tear") {
        this.tutorialStep = 1;
        this.updateTutorialBanner();
      } else if (this.tutorialStep <= 1 && (this.sim.phase === "approaching" || this.sim.phase === "shredding")) {
        this.tutorialStep = 2;
        this.updateTutorialBanner();
      } else if (this.tutorialStep <= 2 && this.sim.phase === "flaring" && this.sim.lightCurve.length >= 6) {
        this.tutorialStep = 3;
        this.updateTutorialBanner();
      }
    }
    updateMuteUi() {
      const muted = this.sound.isMuted();
      this.elMuteIcon.textContent = muted ? "\u2715" : "\u266B";
      this.elMuteLabel.textContent = muted ? "Muted" : "Sound On";
    }
    updateMobileTabUi() {
      const isControls = this.activeMobileTab === "controls";
      this.elTabControls.classList.toggle("active", isControls);
      this.elTabAnalysis.classList.toggle("active", !isControls);
      this.elPanelControls.classList.toggle("mobile-hidden", !isControls);
      this.elPanelAnalysis.classList.toggle("mobile-hidden", isControls);
    }
    tick(dt) {
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.elEventToast.classList.add("hidden");
        }
      }
      if (this.screen !== "playing") return;
      this.elSimTime.textContent = `T + ${this.sim.simMonths.toFixed(1)} mo`;
      this.syncEstimatorReadout();
      this.checkTutorialProgress();
    }
  };

  // src/main.ts
  var SAVE_KEY = "tidal_tear_observatory_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    solvedCaseIds: [],
    seenConcepts: [],
    tutorialDone: false,
    currentCaseIndex: 0
  };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, solvedCaseIds: [], seenConcepts: [] };
    }
    const obj = raw;
    return {
      schemaVersion: 1,
      solvedCaseIds: Array.isArray(obj.solvedCaseIds) ? obj.solvedCaseIds.filter((s) => typeof s === "string") : [],
      seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts.filter((s) => typeof s === "string") : [],
      tutorialDone: Boolean(obj.tutorialDone),
      currentCaseIndex: Number.isFinite(obj.currentCaseIndex) ? Number(obj.currentCaseIndex) : 0
    };
  }
  async function bootstrap() {
    const simCanvas = document.getElementById("sim-canvas");
    const chartCanvas = document.getElementById("chart-canvas");
    if (!simCanvas || !chartCanvas) {
      throw new Error("Missing required canvas elements");
    }
    if (document.fonts?.ready) {
      document.fonts.ready.catch(() => void 0);
    }
    const loadedRaw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    const saveData = hydrateSave(loadedRaw);
    const sound = new SoundEngine();
    sound.preload().catch(() => void 0);
    const renderer = new ObservatoryRenderer(simCanvas);
    const chart = new LightCurveChart(chartCanvas);
    let hud = null;
    const sim = new TdeSimulation({
      onPhaseChange: (phase) => hud?.onPhaseChange(phase),
      onConceptTrigger: (concept) => hud?.triggerConcept(concept),
      onToast: (msg) => hud?.showToast(msg)
    });
    const persist = () => {
      saveState(SAVE_KEY, saveData).catch(() => void 0);
    };
    hud = new HudController(sim, renderer, sound, saveData, {
      onStartGame: () => {
        renderer.resize();
        chart.resize();
      },
      onSaveRequested: persist
    });
    sim.startTitleDemo();
    registerAutoSave(() => ({ [SAVE_KEY]: saveData }), { intervalMs: 12e3, key: SAVE_KEY });
    const onResize = () => {
      renderer.resize();
      chart.resize();
    };
    window.addEventListener("resize", onResize);
    let paused = false;
    let lastTs = performance.now();
    let hudAccum = 0;
    const updateGameHandle = () => {
      if (!window.game || !hud) return;
      window.game.state = {
        screen: hud.screen,
        score: saveData.solvedCaseIds.length * 100,
        lives: 3,
        phase: sim.phase,
        caseIndex: sim.currentCase.index,
        solvedCount: saveData.solvedCaseIds.length,
        simMonths: Number(sim.simMonths.toFixed(2)),
        flareActive: sim.phase === "flaring",
        player: {
          starType: sim.starTypeId,
          approachRatio: Number(sim.approachRatio.toFixed(2)),
          estimatedMass: Number(hud.estimatedMass.toFixed(1)),
          matchPercent: hud.currentFitPercent
        }
      };
    };
    const stepFixed = (dt) => {
      sim.step(dt, hud?.screen === "title");
      hudAccum += dt;
      if (hudAccum >= 0.08) {
        hud?.tick(hudAccum);
        hudAccum = 0;
      }
      updateGameHandle();
    };
    const renderFrame = () => {
      renderer.render(sim, hud?.screen === "title");
      if (hud?.screen === "playing") {
        chart.render(sim, hud.estimatedMass);
      }
    };
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1e3));
      lastTs = now;
      if (!paused) {
        stepFixed(dt);
      }
      renderFrame();
      requestAnimationFrame(loop);
    };
    window.game = {
      state: {
        screen: "title",
        score: 0,
        lives: 3,
        phase: sim.phase,
        caseIndex: sim.currentCase.index,
        solvedCount: saveData.solvedCaseIds.length,
        simMonths: 0,
        flareActive: false,
        player: {
          starType: sim.starTypeId,
          approachRatio: sim.approachRatio,
          estimatedMass: hud.estimatedMass,
          matchPercent: 0
        }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          stepFixed(dt);
        }
        renderFrame();
      },
      pause() {
        paused = true;
      },
      resume() {
        paused = false;
        lastTs = performance.now();
      },
      startGame() {
        hud?.enterObservatory();
        updateGameHandle();
        renderFrame();
      },
      launchStar() {
        sim.launch();
        hud?.syncControlsFromSim();
        updateGameHandle();
        renderFrame();
      },
      selectCase(index) {
        hud?.selectCase(index);
        updateGameHandle();
        renderFrame();
      },
      setApproach(ratio) {
        sim.setApproachRatio(ratio);
        hud?.syncControlsFromSim();
        updateGameHandle();
        renderFrame();
      },
      setStarType(id) {
        sim.setStarType(id);
        hud?.syncControlsFromSim();
        updateGameHandle();
        renderFrame();
      },
      setMassEstimate(massMillionSolar) {
        if (hud) {
          hud.estimatedMass = Math.max(1, Math.min(32, massMillionSolar));
          const slider = document.getElementById("slider-mass");
          if (slider) slider.value = hud.estimatedMass.toFixed(1);
          hud.syncEstimatorReadout();
        }
        updateGameHandle();
        renderFrame();
      }
    };
    updateGameHandle();
    renderFrame();
    requestAnimationFrame(loop);
  }
  bootstrap().catch((err) => {
    console.error("Failed to bootstrap Tidal Tear Observatory:", err);
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9zb3VuZEVuZ2luZS50cyIsICIuLi9zcmMvZGF0YS9jYXNlcy50cyIsICIuLi9zcmMvcmVuZGVyL2xpZ2h0Q3VydmVDaGFydC50cyIsICIuLi9zcmMvcmVuZGVyL29ic2VydmF0b3J5UmVuZGVyZXIudHMiLCAiLi4vc3JjL3NpbS90ZGVTaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS9odWRDb250cm9sbGVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZEVuZ2luZSB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuNDIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RpZGFsX3RlYXJfb2JzZXJ2YXRvcnlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vb2JzZXJ2YXRvcnlfYmdtLm1wMycsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gcmVzLmxvYWRlZC5pbmNsdWRlcygnYmdtJyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgIGlmICh0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40MiwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMudW5sb2NrZWQgJiYgdGhpcy5iZ21Mb2FkZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuNDIsIGZhZGVNczogMzAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwcml2YXRlIGdldEN0eEFuZE91dCgpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBvdXQ6IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBvdXQgfTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgY29uc3QgaW8gPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDY4MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMzQwLCBub3cgKyAwLjA0NSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNSk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA1NSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUxhdW5jaCgpOiB2b2lkIHtcbiAgICBjb25zdCBpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFdhcm0gcGFyYWJvbGljIHN3ZWVwICsgZmlsdGVyZWQgYWlyIHdob29zaFxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDUyMCwgbm93ICsgMC4zNSk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDI0MCwgbm93ICsgMC42NSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjIsIG5vdyArIDAuMTIpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjY4KTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuNyk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNocmVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGlvID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIWlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gaW87XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gRGVlcCByZXNvbmFudCBncmF2aXR5IHN0cmV0Y2ggcnVtYmxlXG4gICAgY29uc3Qgc3ViID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBzdWJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBzdWIudHlwZSA9ICdzYXd0b290aCc7XG4gICAgc3ViLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg5Miwgbm93KTtcbiAgICBzdWIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDIsIG5vdyArIDAuOSk7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzMjAsIG5vdyk7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDkwLCBub3cgKyAwLjkpO1xuXG4gICAgc3ViR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIHN1YkdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjI0LCBub3cgKyAwLjE0KTtcbiAgICBzdWJHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC45NSk7XG5cbiAgICBzdWIuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KHN1YkdhaW4pO1xuICAgIHN1YkdhaW4uY29ubmVjdChvdXQpO1xuICAgIHN1Yi5zdGFydChub3cpO1xuICAgIHN1Yi5zdG9wKG5vdyArIDAuOTgpO1xuICB9XG5cbiAgcHVibGljIHBsYXlGbGFyZSgpOiB2b2lkIHtcbiAgICBjb25zdCBpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFNoaW1tZXJpbmcgVVYvWC1yYXkgaGFybW9uaWMgYmxvb20gY2hvcmRcbiAgICBjb25zdCBmcmVxcyA9IFs0NDAsIDY1OS4yNSwgODgwLCAxMzE4LjVdO1xuICAgIGZyZXFzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSBpZHggJSAyID09PSAwID8gJ3NpbmUnIDogJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiAqIDAuOTYsIG5vdyArIGlkeCAqIDAuMDQpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGYsIG5vdyArIGlkeCAqIDAuMDQgKyAwLjMpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIGlkeCAqIDAuMDQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTEgLyAoaWR4ICogMC40ICsgMSksIG5vdyArIGlkeCAqIDAuMDQgKyAwLjE2KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBpZHggKiAwLjA0ICsgMS4xNSk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQobm93ICsgaWR4ICogMC4wNCk7XG4gICAgICBvc2Muc3RvcChub3cgKyBpZHggKiAwLjA0ICsgMS4yKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2xpbmdzaG90KCk6IHZvaWQge1xuICAgIGNvbnN0IGlvID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIWlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gaW87XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDM0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDgwLCBub3cgKyAwLjIpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgyMTAsIG5vdyArIDAuNTUpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE2LCBub3cgKyAwLjE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC41OCk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTd2FsbG93KCk6IHZvaWQge1xuICAgIGNvbnN0IGlvID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIWlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gaW87XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMzQsIG5vdyArIDAuNDUpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjgsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuNDgpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC41KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3VjY2VzcygpOiB2b2lkIHtcbiAgICBjb25zdCBpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgY29uc3QgdDAgPSBub3cgKyBpICogMC4wOTU7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQwKTtcblxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0MCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiwgdDAgKyAwLjAzKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0MCArIDAuNTUpO1xuXG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQwKTtcbiAgICAgIG9zYy5zdG9wKHQwICsgMC41OCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUVycm9yKCk6IHZvaWQge1xuICAgIGNvbnN0IGlvID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIWlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gaW87XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgWzI2MCwgMjEwXS5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaSAqIDAuMTI7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQwKTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCB0MCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdDAgKyAwLjE0KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodDApO1xuICAgICAgb3NjLnN0b3AodDAgKyAwLjE1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdE5vdGUsIEdsb3NzYXJ5RW50cnksIE9ic2VydmF0b3J5Q2FzZSwgU3RhclR5cGVJZCwgU3RhclR5cGVTcGVjIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU1RBUl9UWVBFUzogUmVjb3JkPFN0YXJUeXBlSWQsIFN0YXJUeXBlU3BlYz4gPSB7XG4gIHJlZF9kd2FyZjoge1xuICAgIGlkOiAncmVkX2R3YXJmJyxcbiAgICBuYW1lOiAnUmVkIER3YXJmJyxcbiAgICBtYXNzU29sYXI6IDAuNDUsXG4gICAgcmFkaXVzU29sYXI6IDAuNSxcbiAgICBjb2xvckNvcmU6ICcjZmY5YjdhJyxcbiAgICBjb2xvckdsb3c6ICcjZmY1YzQ3JyxcbiAgICBjb2xvclJpYmJvbjogJyNmZjhhNGMnLFxuICAgIGRlc2NyaXB0aW9uOiAnU21hbGwsIGRlbnNlLCBjb29sIHN0YXIuIEhhcmQgdG8gdGVhciBhcGFydCB1bmxlc3MgaXQgZ2V0cyB2ZXJ5IGNsb3NlIScsXG4gIH0sXG4gIHN1bl9saWtlOiB7XG4gICAgaWQ6ICdzdW5fbGlrZScsXG4gICAgbmFtZTogJ1N1bi1MaWtlJyxcbiAgICBtYXNzU29sYXI6IDEuMCxcbiAgICByYWRpdXNTb2xhcjogMS4wLFxuICAgIGNvbG9yQ29yZTogJyNmZmYzYzQnLFxuICAgIGNvbG9yR2xvdzogJyNmNmMxNWMnLFxuICAgIGNvbG9yUmliYm9uOiAnI2Y1OWUwYicsXG4gICAgZGVzY3JpcHRpb246ICdCYWxhbmNlZCB5ZWxsb3cgc3RhciBsaWtlIG91ciBTdW4uIFByb2R1Y2VzIGEgY2xhc3NpYyBnb2xkZW4gcmliYm9uIGZsYXJlLicsXG4gIH0sXG4gIGJsdWVfZ2lhbnQ6IHtcbiAgICBpZDogJ2JsdWVfZ2lhbnQnLFxuICAgIG5hbWU6ICdCbHVlIEdpYW50JyxcbiAgICBtYXNzU29sYXI6IDMuMCxcbiAgICByYWRpdXNTb2xhcjogMi40LFxuICAgIGNvbG9yQ29yZTogJyNlMGZhZmYnLFxuICAgIGNvbG9yR2xvdzogJyMzOGYyZmYnLFxuICAgIGNvbG9yUmliYm9uOiAnI2ZmZDE2NicsXG4gICAgZGVzY3JpcHRpb246ICdIdWdlLCBwdWZmeSwgbHVtaW5vdXMgc3Rhci4gVGVhcnMgYXBhcnQgZmFydGhlciBvdXRcdTIwMTRldmVuIGFyb3VuZCBtYXNzaXZlIGJsYWNrIGhvbGVzIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgT0JTRVJWQVRPUllfQ0FTRVM6IE9ic2VydmF0b3J5Q2FzZVtdID0gW1xuICB7XG4gICAgaWQ6ICdjYXNlXzFfcXVpZXRfY29yZScsXG4gICAgaW5kZXg6IDAsXG4gICAgdGl0bGU6ICdUaGUgUXVpZXQgQ29yZScsXG4gICAgZ2FsYXh5TmFtZTogJ05HQy00MTInLFxuICAgIHRydWVNYXNzTWlsbGlvblNvbGFyOiA0LjAsXG4gICAgZGVmYXVsdFN0YXI6ICdzdW5fbGlrZScsXG4gICAgZGVmYXVsdEFwcHJvYWNoUmF0aW86IDEuMzUsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnQSBxdWlldCBnYWxheHkgaGlkZXMgYSBkb3JtYW50IHN1cGVybWFzc2l2ZSBibGFjayBob2xlXHUyMDE0c2ltaWxhciBpbiBzaXplIHRvIHRoZSBvbmUgYXQgdGhlIGNlbnRlciBvZiBvdXIgTWlsa3kgV2F5LicsXG4gICAgc29sdmVkU3VtbWFyeTpcbiAgICAgICdZb3Ugd2VpZ2hlZCB0aGUgZG9ybWFudCBibGFjayBob2xlIGF0IDQuMCBtaWxsaW9uIFN1bnMhIEp1c3QgbGlrZSBTYWdpdHRhcml1cyBBKiBhdCB0aGUgaGVhcnQgb2YgdGhlIE1pbGt5IFdheSwgaXQgc3RheWVkIGludmlzaWJsZSB1bnRpbCBhIHBhc3Npbmcgc3RhciBsaXQgaXQgdXAuJyxcbiAgICBoaW50OiAnRGlwIHRoZSBkb3R0ZWQgb3JiaXQgaW5zaWRlIHRoZSBkYXNoZWQgZ29sZCBUaWRhbCBSYWRpdXMsIHRoZW4gZml0IHRoZSBjeWFuIGZsYXJlIGN1cnZlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfMl9ncmF6aW5nX2VuY291bnRlcicsXG4gICAgaW5kZXg6IDEsXG4gICAgdGl0bGU6ICdHcmF6aW5nIEVuY291bnRlcicsXG4gICAgZ2FsYXh5TmFtZTogJ00tODk0JyxcbiAgICB0cnVlTWFzc01pbGxpb25Tb2xhcjogOS41LFxuICAgIGRlZmF1bHRTdGFyOiAnc3VuX2xpa2UnLFxuICAgIGRlZmF1bHRBcHByb2FjaFJhdGlvOiAxLjY1LFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ1RoaXMgZGlzdGFudCBjb3JlIGlzIGhlYXZpZXIgdGhhbiBDYXNlIDEuIE5vdGljZSBob3cgaXRzIGZsYXJlIHRha2VzIGxvbmdlciB0byBwZWFrIGFuZCBmYWRlcyBtb3JlIHNsb3dseSBvdmVyIG1hbnkgbW9udGhzIScsXG4gICAgc29sdmVkU3VtbWFyeTpcbiAgICAgICdTcG90IG9uISBBdCA5LjUgbWlsbGlvbiBTdW5zLCB0aGlzIGJsYWNrIGhvbGUgc3RyZXRjaGVzIHRoZSB0XigtNS8zKSBmYWxsYmFjayBjdXJ2ZSBvdXQgb3ZlciBhIGxvbmdlciB0aW1lc2NhbGUgdGhhbiBhIGxpZ2h0ZXIgYmxhY2sgaG9sZS4nLFxuICAgIGhpbnQ6ICdIZWF2aWVyIGJsYWNrIGhvbGVzIGhhdmUgYSBzbG93ZXIgcmlzZSB0aW1lIGFuZCBhIHdpZGVyLCBsb25nZXItbGFzdGluZyBmbGFyZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzNfZGVuc2VfZHdhcmYnLFxuICAgIGluZGV4OiAyLFxuICAgIHRpdGxlOiAnVGhlIERlbnNlIER3YXJmIFB1enpsZScsXG4gICAgZ2FsYXh5TmFtZTogJ1VHQy03NzEnLFxuICAgIHRydWVNYXNzTWlsbGlvblNvbGFyOiAxNi41LFxuICAgIGRlZmF1bHRTdGFyOiAncmVkX2R3YXJmJyxcbiAgICBkZWZhdWx0QXBwcm9hY2hSYXRpbzogMS4yNSxcbiAgICBicmllZmluZzpcbiAgICAgICdUcnkgd2F0Y2hpbmcgaG93IGEgdGlueSBSZWQgRHdhcmYgYmVoYXZlcyBuZWFyIHRoaXMgZ2lhbnQgY29tcGFyZWQgdG8gYSBTdW4tbGlrZSBzdGFyIG9yIEJsdWUgR2lhbnQuJyxcbiAgICBzb2x2ZWRTdW1tYXJ5OlxuICAgICAgJ0dyZWF0IGRlZHVjdGlvbiEgQXQgMTYuNSBtaWxsaW9uIFN1bnMsIGEgZGVuc2UgUmVkIER3YXJmIGJhcmVseSBlc2NhcGVzIGJlaW5nIHN3YWxsb3dlZCB3aG9sZSwgd2hpbGUgbGFyZ2VyIHN0YXJzIGNyZWF0ZSBhIGJyaWdodCwgZWFzeS10by1tZWFzdXJlIGZsYXJlLicsXG4gICAgaGludDogJ0NvbXBhcmUgdGhlIEV2ZW50IEhvcml6b24gKHJlZCByaW5nKSB3aXRoIHRoZSBUaWRhbCBSYWRpdXMgKGdvbGQgcmluZykuIFN3aXRjaCBTdGFyIFR5cGUgaWYgbmVlZGVkIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfNF9oZWF2eXdlaWdodF9naWFudCcsXG4gICAgaW5kZXg6IDMsXG4gICAgdGl0bGU6ICdIZWF2eXdlaWdodCBHaWFudCcsXG4gICAgZ2FsYXh5TmFtZTogJ1F1YXNhciBSZWxpYyBRLTkwJyxcbiAgICB0cnVlTWFzc01pbGxpb25Tb2xhcjogMjYuMCxcbiAgICBkZWZhdWx0U3RhcjogJ3JlZF9kd2FyZicsXG4gICAgZGVmYXVsdEFwcHJvYWNoUmF0aW86IDAuOSxcbiAgICBicmllZmluZzpcbiAgICAgICdXYXJuaW5nOiBUaGlzIGNvbG9zc2FsIGJsYWNrIGhvbGUgaGFzIGEgbWFzc2l2ZSBFdmVudCBIb3Jpem9uISBBIHNtYWxsIHN0YXIgd2lsbCBiZSBzd2FsbG93ZWQgd2hvbGUgd2l0aCBOTyBmbGFyZS4nLFxuICAgIHNvbHZlZFN1bW1hcnk6XG4gICAgICAnTWFzdGVyIEFzdHJvbm9tZXIhIEF0IDI2LjAgbWlsbGlvbiBTdW5zLCB0aGlzIGdpYW50IHN3YWxsb3dzIHNtYWxsIHN0YXJzIHdob2xlICh0aGUgSGlsbHMgTGltaXQpLiBPbmx5IGEgbGFyZ2UsIHB1ZmZ5IEJsdWUgR2lhbnQgZ2V0cyB0b3JuIGFwYXJ0IG91dHNpZGUgdGhlIEV2ZW50IEhvcml6b24hJyxcbiAgICBoaW50OiAnU3dpdGNoIHRvIGEgQmx1ZSBHaWFudCBzbyB0aGUgZ29sZCBUaWRhbCBSYWRpdXMgZXhwYW5kcyBvdXRzaWRlIHRoZSByZWQgRXZlbnQgSG9yaXpvbiEnLFxuICB9LFxuXTtcblxuLyoqXG4gKiBQaHlzaWNhbCBzY2FsaW5nIGxhd3MgKGluIG9ic2VydmF0b3J5IHNpbXVsYXRpb24gdW5pdHMgd2hlcmUgMSB1bml0ID0gMSBBVS1zY2FsZWQgdmlzdWFsIHJhZGl1cyk6XG4gKiAtIFNjaHdhcnpzY2hpbGQgUmFkaXVzIChFdmVudCBIb3Jpem9uKTogUnMgPSAwLjAyMiAqIE1fNiAgKGxpbmVhciBpbiBNX0JIKVxuICogLSBUaWRhbCBSYWRpdXM6IFJ0ID0gMC40NiAqIFJfKiAqIChNXzYgLyBNXyopXigxLzMpXG4gKlxuICogQ2hlY2sgSGlsbHMgTGltaXQgZm9yIFJlZCBEd2FyZiAoTT0wLjQ1LCBSPTAuNSkgYXQgTV82ID0gMjY6XG4gKiAgIFJzID0gMC4wMjIgKiAyNiA9IDAuNTcyXG4gKiAgIFJ0ID0gMC40NiAqIDAuNSAqICgyNiAvIDAuNDUpXigxLzMpID0gMC4yMyAqIDMuODY2ID0gMC44ODkgKHN0aWxsIHNsaWdodGx5ID4gUnMsIGxldCdzIG1ha2UgUnMgPSAwLjAzNiAqIE1fNiBzbyBIaWxscyBsaW1pdCBoaXRzIGNsZWFubHkhKVxuICogTGV0J3MgY2hlY2sgd2l0aCBScyA9IDAuMDM2ICogTV82OlxuICogLSBDYXNlIDEgKE1fNiA9IDQuMCk6XG4gKiAgICAgUnMgPSAwLjE0NFxuICogICAgIFN1bi1saWtlOiBSdCA9IDAuNDYgKiAxICogNF4oMS8zKSA9IDAuNzMwICAoUnMvUnQgPSAwLjIwIFx1MjAxNCBuaWNlIHNhZmUgbWFyZ2luISlcbiAqIC0gQ2FzZSAyIChNXzYgPSA5LjUpOlxuICogICAgIFJzID0gMC4zNDJcbiAqICAgICBTdW4tbGlrZTogUnQgPSAwLjQ2ICogOS41XigxLzMpID0gMC45NzQgKFJzL1J0ID0gMC4zNSlcbiAqIC0gQ2FzZSAzIChNXzYgPSAxNi41KTpcbiAqICAgICBScyA9IDAuNTk0XG4gKiAgICAgUmVkIER3YXJmOiBSdCA9IDAuNDYgKiAwLjUgKiAoMTYuNS8wLjQ1KV4oMS8zKSA9IDAuNzY0ICh2ZXJ5IHRpZ2h0ISlcbiAqICAgICBTdW4tbGlrZTogUnQgPSAwLjQ2ICogMTYuNV4oMS8zKSA9IDEuMTcxIChjb21mb3J0YWJsZSlcbiAqIC0gQ2FzZSA0IChNXzYgPSAyNi4wKTpcbiAqICAgICBScyA9IDAuOTM2XG4gKiAgICAgUmVkIER3YXJmOiBSdCA9IDAuNDYgKiAwLjUgKiAoMjYvMC40NSleKDEvMykgPSAwLjg4OSA8IFJzICgwLjkzNikgLT4gU1dBTExPV0VEIFdIT0xFIVxuICogICAgIFN1bi1saWtlOiBSdCA9IDAuNDYgKiAyNl4oMS8zKSA9IDEuMzYzICh0aWdodCEpXG4gKiAgICAgQmx1ZSBHaWFudDogUnQgPSAwLjQ2ICogMi40ICogKDI2LzMuMCleKDEvMykgPSAyLjI2NiA+PiBScyAtPiBIVUdFIFNQRUNUQUNVTEFSIEZMQVJFIVxuICogVGhhdCBtYXRjaGVzIHJlYWwgYXN0cm9waHlzaWNzIChIaWxscyBNYXNzIExpbWl0KSB3aGlsZSBiZWluZyBzdXBlciBjbGVhciB2aXN1YWxseSFcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVTY2h3YXJ6c2NoaWxkUmFkaXVzKG1hc3NNaWxsaW9uU29sYXI6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiAwLjAzNiAqIG1hc3NNaWxsaW9uU29sYXI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlVGlkYWxSYWRpdXMobWFzc01pbGxpb25Tb2xhcjogbnVtYmVyLCBzdGFyOiBTdGFyVHlwZVNwZWMpOiBudW1iZXIge1xuICByZXR1cm4gMC40NiAqIHN0YXIucmFkaXVzU29sYXIgKiBNYXRoLmNicnQobWFzc01pbGxpb25Tb2xhciAvIHN0YXIubWFzc1NvbGFyKTtcbn1cblxuLyoqXG4gKiBGYWxsYmFjayB0aW1lc2NhbGUgaW4gbW9udGhzOlxuICogdF9mYiBzY2FsZXMgd2l0aCBNX0JIXigxLzIpICogTV8qXigtMSkgKiBSXypeKDMvMilcbiAqIFR1bmVkIHNvIENhc2UgMSAoNE0sIFN1bikgcGVha3MgYXJvdW5kIH4xLjM1IG1vbnRocyBhbmQgQ2FzZSA0ICgyNk0sIEJsdWUgR2lhbnQpIHBlYWtzIGFyb3VuZCB+NC4zIG1vbnRoc1xuICogc28gYWxsIGN1cnZlcyBmaXQgYmVhdXRpZnVsbHkgaW5zaWRlIHRoZSAwXHUyMDEzMTYgbW9udGggY2hhcnQgd2luZG93LlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUZhbGxiYWNrTW9udGhzKG1hc3NNaWxsaW9uU29sYXI6IG51bWJlciwgc3RhcjogU3RhclR5cGVTcGVjKTogbnVtYmVyIHtcbiAgY29uc3Qgc3RhckZhY3RvciA9IE1hdGgucG93KHN0YXIucmFkaXVzU29sYXIsIDEuMTUpIC8gTWF0aC5wb3coc3Rhci5tYXNzU29sYXIsIDAuNzUpO1xuICByZXR1cm4gMC42OCAqIE1hdGguc3FydChtYXNzTWlsbGlvblNvbGFyKSAqIHN0YXJGYWN0b3I7XG59XG5cbi8qKlxuICogUGVhayBVVi9YLXJheSBmbHV4IGluIG5vcm1hbGl6ZWQgb2JzZXJ2YXRvcnkgdW5pdHMgKDEuLjEwIHNjYWxlKVxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVBlYWtGbHV4KFxuICBtYXNzTWlsbGlvblNvbGFyOiBudW1iZXIsXG4gIHN0YXI6IFN0YXJUeXBlU3BlYyxcbiAgcGVuZXRyYXRpb25CZXRhOiBudW1iZXJcbik6IG51bWJlciB7XG4gIGNvbnN0IGNsYW1wZWRCZXRhID0gTWF0aC5taW4oMi42LCBNYXRoLm1heCgxLjAsIHBlbmV0cmF0aW9uQmV0YSkpO1xuICAvLyBIaWdoZXIgc3RlbGxhciBtYXNzIGFuZCBkZWVwZXIgcGVuZXRyYXRpb24gYnJpZ2h0ZW4gdGhlIGZsYXJlOyBoZWF2aWVyIEJIIHNwcmVhZHMgZW5lcmd5IG92ZXIgbG9uZ2VyIHRpbWVcbiAgY29uc3QgcmF3ID0gNi4yICogTWF0aC5wb3coc3Rhci5tYXNzU29sYXIsIDAuNTUpICogTWF0aC5wb3coY2xhbXBlZEJldGEsIDAuMzUpIC8gTWF0aC5wb3cobWFzc01pbGxpb25Tb2xhciAvIDQuMCwgMC4yMik7XG4gIHJldHVybiBNYXRoLm1pbig5LjYsIE1hdGgubWF4KDIuMiwgcmF3KSk7XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIHRoZSBzbW9vdGggcGh5c2ljYWwgVERFIFVWL1gtcmF5IGxpZ2h0IGN1cnZlIGF0IHRpbWUgYG1vbnRoYCAoPj0gMCk6XG4gKiBTbW9vdGggcmlzZSB1cCB0byB0X3BlYWsgPSB0X2ZiLCBmb2xsb3dlZCBieSBjaGFyYWN0ZXJpc3RpYyB0XigtNS8zKSBwb3dlci1sYXcgZGVjYXkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZVRkZUZsdXgoXG4gIG1vbnRoOiBudW1iZXIsXG4gIG1hc3NNaWxsaW9uU29sYXI6IG51bWJlcixcbiAgc3RhcjogU3RhclR5cGVTcGVjLFxuICBwZW5ldHJhdGlvbkJldGE6IG51bWJlclxuKTogbnVtYmVyIHtcbiAgaWYgKG1vbnRoIDw9IDApIHJldHVybiAwO1xuICBjb25zdCB0UGVhayA9IGNvbXB1dGVGYWxsYmFja01vbnRocyhtYXNzTWlsbGlvblNvbGFyLCBzdGFyKTtcbiAgY29uc3QgcGVha0ZsdXggPSBjb21wdXRlUGVha0ZsdXgobWFzc01pbGxpb25Tb2xhciwgc3RhciwgcGVuZXRyYXRpb25CZXRhKTtcblxuICBpZiAobW9udGggPCB0UGVhaykge1xuICAgIC8vIFNtb290aCBTLWN1cnZlIHJpc2UgYXMgcmV0dXJuaW5nIHN0cmVhbSBzbGFtcyBpbnRvIGl0c2VsZiBhbmQgaWduaXRlcyBhY2NyZXRpb24gZGlza1xuICAgIGNvbnN0IHUgPSBtb250aCAvIHRQZWFrO1xuICAgIGNvbnN0IHJpc2UgPSB1ICogdSAqICgzIC0gMiAqIHUpO1xuICAgIHJldHVybiBwZWFrRmx1eCAqIHJpc2U7XG4gIH1cblxuICAvLyBDbGFzc2ljIFJlZXMgKDE5ODgpIHReKC01LzMpIGZhbGxiYWNrIGRlY2F5IGxhd1xuICBjb25zdCByYXRpbyA9IG1vbnRoIC8gdFBlYWs7XG4gIHJldHVybiBwZWFrRmx1eCAqIE1hdGgucG93KHJhdGlvLCAtNSAvIDMpO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIGhvdyB3ZWxsIGEgY2FuZGlkYXRlIGJsYWNrIGhvbGUgbWFzcyBmaXRzIHRoZSBvYnNlcnZlZCBmbGFyZSBsaWdodCBjdXJ2ZSAoMC4uMTAwJSkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlTW9kZWxGaXRQZXJjZW50KFxuICBvYnNlcnZlZFBvaW50czogeyBtb250aDogbnVtYmVyOyBmbHV4OiBudW1iZXIgfVtdLFxuICBjYW5kaWRhdGVNYXNzOiBudW1iZXIsXG4gIHN0YXI6IFN0YXJUeXBlU3BlYyxcbiAgcGVuZXRyYXRpb25CZXRhOiBudW1iZXJcbik6IG51bWJlciB7XG4gIGlmIChvYnNlcnZlZFBvaW50cy5sZW5ndGggPCA0KSByZXR1cm4gMDtcblxuICBsZXQgc3VtU3FFcnIgPSAwO1xuICBsZXQgc3VtU3FSZWYgPSAwO1xuXG4gIGZvciAoY29uc3QgcHQgb2Ygb2JzZXJ2ZWRQb2ludHMpIHtcbiAgICBjb25zdCBtb2RlbFZhbCA9IGV2YWx1YXRlVGRlRmx1eChwdC5tb250aCwgY2FuZGlkYXRlTWFzcywgc3RhciwgcGVuZXRyYXRpb25CZXRhKTtcbiAgICBjb25zdCBkaWZmID0gbW9kZWxWYWwgLSBwdC5mbHV4O1xuICAgIHN1bVNxRXJyICs9IGRpZmYgKiBkaWZmO1xuICAgIHN1bVNxUmVmICs9IHB0LmZsdXggKiBwdC5mbHV4O1xuICB9XG5cbiAgaWYgKHN1bVNxUmVmIDw9IDFlLTYpIHJldHVybiAwO1xuICBjb25zdCBucm1zZSA9IE1hdGguc3FydChzdW1TcUVyciAvIHN1bVNxUmVmKTtcbiAgLy8gTWFwIGVycm9yIHNtb290aGx5IHRvIDAuLjEwMCVcbiAgY29uc3Qgc2NvcmUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKDEgLSBucm1zZSAqIDEuNDUpICogMTAwKSkpO1xuICByZXR1cm4gc2NvcmU7XG59XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX05PVEVTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0Tm90ZT4gPSB7XG4gIHRpZGFsX3JhZGl1czoge1xuICAgIGlkOiAndGlkYWxfcmFkaXVzJyxcbiAgICB0aXRsZTogJ1RpZGFsIFJhZGl1cyAoVGhlIFNocmVkZGluZyBab25lKScsXG4gICAgYm9keTpcbiAgICAgICdBIGJsYWNrIGhvbGUgcHVsbHMgaGFyZGVyIG9uIHRoZSBuZWFyIHNpZGUgb2YgYSBzdGFyIHRoYW4gb24gaXRzIGZhciBzaWRlLiBJbnNpZGUgdGhlIGRhc2hlZCBnb2xkIFRpZGFsIFJhZGl1cywgdGhhdCB0dWctb2Ytd2FyIGJlY29tZXMgc3Ryb25nZXIgdGhhbiB0aGUgc3Rhclx1MjAxOXMgb3duIGdyYXZpdHlcdTIwMTRzdHJldGNoaW5nIHRoZSBzdGFyIGFwYXJ0IGxpa2UgY29zbWljIHRhZmZ5IScsXG4gIH0sXG4gIHVuYm91bmRfYm91bmQ6IHtcbiAgICBpZDogJ3VuYm91bmRfYm91bmQnLFxuICAgIHRpdGxlOiAnR29sZGVuIERlYnJpcyBSaWJib246IEhhbGYgRXNjYXBlcywgSGFsZiBSZXR1cm5zJyxcbiAgICBib2R5OlxuICAgICAgJ1doZW4gYSBzdGFyIHRlYXJzIGFwYXJ0LCBpdCBkb2Vzblx1MjAxOXQgYWxsIGZhbGwgc3RyYWlnaHQgaW4uIEFib3V0IGhhbGYgb2YgdGhlIGdsb3dpbmcgZ2FzIGdldHMgZmx1bmcgb3V0IGludG8gZGVlcCBzcGFjZSBmb3JldmVyICh1bmJvdW5kKSwgd2hpbGUgdGhlIG90aGVyIGhhbGYgc3RheXMgdHJhcHBlZCBieSBncmF2aXR5IGFuZCB3aGlwcyBiYWNrIHRvd2FyZCB0aGUgYmxhY2sgaG9sZSAoYm91bmQpLicsXG4gIH0sXG4gIHNlbGZfaW50ZXJzZWN0aW9uOiB7XG4gICAgaWQ6ICdzZWxmX2ludGVyc2VjdGlvbicsXG4gICAgdGl0bGU6ICdTZWxmLUludGVyc2VjdGlvbiBTaG9jayAmIFVWL1gtUmF5IEZsYXJlJyxcbiAgICBib2R5OlxuICAgICAgJ0FzIHRoZSByZXR1cm5pbmcgZ29sZGVuIHN0cmVhbSBsb29wcyBhcm91bmQgdGhlIGJsYWNrIGhvbGUsIGl0cyBmcm9udCBzbGFtcyBpbnRvIGl0cyBvd24gdGFpbCEgVGhhdCBjb3NtaWMgY29sbGlzaW9uIGhlYXRzIHRoZSBnYXMgdG8gbWlsbGlvbnMgb2YgZGVncmVlcywgZm9ybWluZyBhIHN3aXJsaW5nIGFjY3JldGlvbiBkaXNrIHRoYXQgYmxhemVzIGluIHVsdHJhdmlvbGV0IGFuZCBYLXJheSBsaWdodC4nLFxuICB9LFxuICB0NTNfZGVjYXk6IHtcbiAgICBpZDogJ3Q1M19kZWNheScsXG4gICAgdGl0bGU6ICdUaGUgdF4oLTUvMykgRGVjYXkgU2lnbmF0dXJlJyxcbiAgICBib2R5OlxuICAgICAgJ0FzdHJvbm9tZXJzIHJlY29nbml6ZSBzdGFyLXNocmVkZGluZyBmbGFyZXMgYnkgdGhlaXIgc2lnbmF0dXJlIGZhZGUtb3V0OiBhZnRlciBwZWFraW5nLCB0aGUgYnJpZ2h0bmVzcyBkcm9wcyBsaWtlIHRpbWUgdG8gdGhlIHBvd2VyIG9mIC01LzMuIEhlYXZpZXIgYmxhY2sgaG9sZXMgc3RyZXRjaCB0aGlzIGN1cnZlIG91dCBvdmVyIG1vcmUgbW9udGhzXHUyMDE0bGV0dGluZyB1cyB3ZWlnaCBhbiBpbnZpc2libGUgYmxhY2sgaG9sZSEnLFxuICB9LFxuICBoaWxsc19saW1pdDoge1xuICAgIGlkOiAnaGlsbHNfbGltaXQnLFxuICAgIHRpdGxlOiAnU3dhbGxvd2VkIFdob2xlISAoRXZlbnQgSG9yaXpvbiknLFxuICAgIGJvZHk6XG4gICAgICAnWW91ciBzdGFyIGNyb3NzZWQgaW5zaWRlIHRoZSByZWQgRXZlbnQgSG9yaXpvbiBiZWZvcmUgZ2V0dGluZyB0b3JuIGFwYXJ0LiBOb3RoaW5nXHUyMDE0bm90IGV2ZW4gbGlnaHRcdTIwMTRjYW4gZXNjYXBlIGZyb20gaW5zaWRlLCBzbyB0aGVyZSBpcyBubyBmbGFyZSEgVHJ5IGFpbWluZyB3aWRlciBvciBzd2l0Y2hpbmcgdG8gYSBsYXJnZXIgQmx1ZSBHaWFudCBzdGFyLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgdGVybTogJ0Rvcm1hbnQgU3VwZXJtYXNzaXZlIEJsYWNrIEhvbGUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBnaWFudCBibGFjayBob2xlIChtaWxsaW9ucyBvZiB0aW1lcyBoZWF2aWVyIHRoYW4gb3VyIFN1bikgc2l0dGluZyBxdWlldGx5IGF0IHRoZSBjZW50ZXIgb2YgYSBnYWxheHkuIEJlY2F1c2UgaXQgaXNuXHUyMDE5dCBhY3RpdmVseSBlYXRpbmcgZ2FzLCBpdCBnaXZlcyBvZmYgbm8gbGlnaHQgYW5kIHN0YXlzIGludmlzaWJsZSB1bnRpbCBhIHN0YXIgd2FuZGVycyB0b28gY2xvc2UuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdUaWRhbCBEaXNydXB0aW9uIEV2ZW50IChUREUpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBkcmFtYXRpYyBjb3NtaWMgZXZlbnQgdGhhdCBoYXBwZW5zIHdoZW4gYW4gdW5sdWNreSBzdGFyIGdldHMgcmlwcGVkIGFwYXJ0IGJ5IGEgYmxhY2sgaG9sZVx1MjAxOXMgZXh0cmVtZSBncmF2aXR5LCBwcm9kdWNpbmcgYSBtb250aHMtbG9uZyB1bHRyYXZpb2xldCBhbmQgWC1yYXkgZmxhcmUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdUaWRhbCBSYWRpdXMgKFJ0KScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgZGlzdGFuY2UgZnJvbSBhIGJsYWNrIGhvbGUgd2hlcmUgaXRzIHRpZGFsIHN0cmV0Y2hpbmcgZm9yY2Ugb3ZlcnBvd2VycyBhIHN0YXJcdTIwMTlzIG93biBncmF2aXR5LiBQYXNzaW5nIG91dHNpZGUgUnQgaXMgc2FmZTsgY3Jvc3NpbmcgaW5zaWRlIFJ0IHNocmVkcyB0aGUgc3Rhci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0V2ZW50IEhvcml6b24gKFJzKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgcG9pbnQgb2Ygbm8gcmV0dXJuIGFyb3VuZCBhIGJsYWNrIGhvbGUuIElmIGEgc3RhciBjcm9zc2VzIGluc2lkZSB0aGUgRXZlbnQgSG9yaXpvbiBpbnRhY3QsIGl0IGlzIHN3YWxsb3dlZCB3aG9sZSB3aXRoIG5vIHZpc2libGUgZmxhcmUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdQYXJhYm9saWMgT3JiaXQnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBVLXNoYXBlZCBzbGluZ3Nob3QgcGF0aCB0YWtlbiBieSBhIHN0YXIgYXBwcm9hY2hpbmcgYSBibGFjayBob2xlIGZyb20gZGVlcCBzcGFjZS4gQWRqdXN0aW5nIHRoZSBDbG9zZXN0IEFwcHJvYWNoIChScCkgY29udHJvbHMgaG93IHRpZ2h0bHkgdGhlIHN0YXIgc3dpbmdzIHBhc3QuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdBY2NyZXRpb24gRGlzayAmIFVWL1gtUmF5IEZsYXJlJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0Egc3dpcmxpbmcgcGFuY2FrZSBvZiBzdXBlcmhlYXRlZCBzdGVsbGFyIGdhcyBzcGlyYWxpbmcgYXJvdW5kIHRoZSBibGFjayBob2xlLiBGcmljdGlvbiBhbmQgc3RyZWFtIGNvbGxpc2lvbnMgbWFrZSBpdCBnbG93IGJyaWdodGx5IGluIGhpZ2gtZW5lcmd5IHVsdHJhdmlvbGV0IGFuZCBYLXJheSBsaWdodC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ3ReKC01LzMpIEJyaWdodG5lc3MgRGVjYXkgQ3VydmUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVGhlIG1hdGhlbWF0aWNhbCBmaW5nZXJwcmludCBvZiBhIFRpZGFsIERpc3J1cHRpb24gRXZlbnQuIEFzIHJldHVybmluZyBkZWJyaXMgcmFpbnMgYmFjayBvbnRvIHRoZSBibGFjayBob2xlIGF0IGEgc3RlYWRpbHkgc2xvd2luZyByYXRlLCB0aGUgZmxhcmVcdTIwMTlzIGJyaWdodG5lc3MgZmFkZXMgcHJvcG9ydGlvbmFsbHkgdG8gdGltZV4oXHUyMjEyNS8zKS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBzdHJpbmdbXSA9IFtcbiAgJ1dlbGNvbWUsIEFzdHJvbm9tZXIhIEEgaGlkZGVuIHN1cGVybWFzc2l2ZSBibGFjayBob2xlIGx1cmtzIGF0IHRoZSBjZW50ZXIuIERyYWcgdGhlIG9yYml0IG9yIHNsaWRlIENsb3Nlc3QgQXBwcm9hY2ggSU5TSURFIHRoZSBkYXNoZWQgZ29sZCBUaWRhbCBSYWRpdXMgcmluZy4nLFxuICAnR3JlYXQgYWltISBOb3cgcHJlc3MgTEFVTkNIIFNUQVIgdG8gc2VuZCB5b3VyIHN0YXIgc3dlZXBpbmcgYWxvbmcgaXRzIHBhcmFib2xpYyBwYXRoIGludG8gdGhlIHNocmVkZGluZyB6b25lLicsXG4gICdXYXRjaCBjbG9zZWx5ISBHcmF2aXR5IHRlYXJzIHRoZSBzdGFyIGludG8gYSBnb2xkZW4gcmliYm9uXHUyMDE0aGFsZiBmbHVuZyB0byBzcGFjZSwgaGFsZiB3aGlwcGluZyBiYWNrIHRvIGlnbml0ZSBhIGJyaWdodCBjeWFuIFVWL1gtcmF5IGZsYXJlLiBVc2UgNXggb3IgMjB4IFRpbWUgV2FycCB0byB3YXRjaCB0aGUgY3VydmUgZGV2ZWxvcC4nLFxuICAnVGltZSB0byB3ZWlnaCB0aGUgaW52aXNpYmxlISBTbGlkZSB0aGUgQmxhY2sgSG9sZSBNYXNzIEVzdGltYXRlIHVudGlsIHRoZSBnb2xkZW4gZGFzaGVkIHReKC01LzMpIG1vZGVsIG1hdGNoZXMgdGhlIGN5YW4gZmxhcmUgZGF0YSwgdGhlbiBwcmVzcyBTVUJNSVQgTUFTUyBFU1RJTUFURS4nLFxuXTtcbiIsICJpbXBvcnQgeyBjb21wdXRlRmFsbGJhY2tNb250aHMsIGV2YWx1YXRlVGRlRmx1eCB9IGZyb20gJy4uL2RhdGEvY2FzZXMnO1xuaW1wb3J0IHsgVGRlU2ltdWxhdGlvbiB9IGZyb20gJy4uL3NpbS90ZGVTaW11bGF0aW9uJztcblxuY29uc3QgTUFYX01PTlRIUyA9IDE2O1xuY29uc3QgTUFYX0ZMVVggPSAxMDtcblxuZXhwb3J0IGNsYXNzIExpZ2h0Q3VydmVDaGFydCB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDMxMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSAxNTY7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIGNoYXJ0IDJEIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgyMDAsIHJlY3Qud2lkdGggfHwgMzAwKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDkwLCByZWN0LmhlaWdodCB8fCAxNDApO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzaW06IFRkZVNpbXVsYXRpb24sIGNhbmRpZGF0ZU1hc3NNaWxsaW9uU29sYXI6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIGNvbnN0IHBhZEwgPSAzNjtcbiAgICBjb25zdCBwYWRSID0gMTI7XG4gICAgY29uc3QgcGFkVCA9IDE0O1xuICAgIGNvbnN0IHBhZEIgPSAyNDtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDQwLCB3IC0gcGFkTCAtIHBhZFIpO1xuICAgIGNvbnN0IHBsb3RIID0gTWF0aC5tYXgoMzAsIGggLSBwYWRUIC0gcGFkQik7XG5cbiAgICBjb25zdCB0b1ggPSAobW9udGg6IG51bWJlcikgPT4gcGFkTCArIChNYXRoLm1pbihNQVhfTU9OVEhTLCBNYXRoLm1heCgwLCBtb250aCkpIC8gTUFYX01PTlRIUykgKiBwbG90VztcbiAgICBjb25zdCB0b1kgPSAoZmx1eDogbnVtYmVyKSA9PiBwYWRUICsgcGxvdEggLSAoTWF0aC5taW4oTUFYX0ZMVVgsIE1hdGgubWF4KDAsIGZsdXgpKSAvIE1BWF9GTFVYKSAqIHBsb3RIO1xuXG4gICAgLy8gQ2xlYXIgYmFja2dyb3VuZFxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQsIDcsIDE4LCAwLjkpJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgZ3JpZGxpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNzUsIDIyNCwgMC4xMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAobGV0IG0gPSAwOyBtIDw9IE1BWF9NT05USFM7IG0gKz0gNCkge1xuICAgICAgY29uc3QgeCA9IHRvWChtKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgcGFkVCk7XG4gICAgICBjdHgubGluZVRvKHgsIHBhZFQgKyBwbG90SCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IGYgPSAwOyBmIDw9IE1BWF9GTFVYOyBmICs9IDIuNSkge1xuICAgICAgY29uc3QgeSA9IHRvWShmKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocGFkTCwgeSk7XG4gICAgICBjdHgubGluZVRvKHBhZEwgKyBwbG90VywgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQXhlc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTc1LCAyMjQsIDAuMzUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBhZEwsIHBhZFQpO1xuICAgIGN0eC5saW5lVG8ocGFkTCwgcGFkVCArIHBsb3RIKTtcbiAgICBjdHgubGluZVRvKHBhZEwgKyBwbG90VywgcGFkVCArIHBsb3RIKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBeGlzIExhYmVsc1xuICAgIGN0eC5mb250ID0gJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGZvciAobGV0IG0gPSAwOyBtIDw9IE1BWF9NT05USFM7IG0gKz0gNCkge1xuICAgICAgY3R4LmZpbGxUZXh0KGAke219bWAsIHRvWChtKSwgcGFkVCArIHBsb3RIICsgMTQpO1xuICAgIH1cblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSgxMiwgcGFkVCArIHBsb3RIICogMC41KTtcbiAgICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2E2YjRjZic7XG4gICAgY3R4LmZpbGxUZXh0KCdVVi9YLVJBWScsIDAsIDApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBjb25zdCBoYXNEYXRhID0gc2ltLmxpZ2h0Q3VydmUubGVuZ3RoID4gMTtcblxuICAgIC8vIDEuIE1vZGVsIHReKC01LzMpIGN1cnZlIChHb2xkIERhc2hlZCkgXHUyMDE0IGFsd2F5cyBwcmV2aWV3ZWQgb25jZSBmbGFyZSBzdGFydHMhXG4gICAgaWYgKGhhc0RhdGEpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDYsIDE5MywgOTIsIDAuOTIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzYW1wbGVzID0gODA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzYW1wbGVzOyBpKyspIHtcbiAgICAgICAgY29uc3QgbSA9IChpIC8gc2FtcGxlcykgKiBNQVhfTU9OVEhTO1xuICAgICAgICBjb25zdCB2YWwgPSBldmFsdWF0ZVRkZUZsdXgobSwgY2FuZGlkYXRlTWFzc01pbGxpb25Tb2xhciwgc2ltLnN0YXIsIHNpbS5hY3RpdmVCZXRhKTtcbiAgICAgICAgY29uc3QgeCA9IHRvWChtKTtcbiAgICAgICAgY29uc3QgeSA9IHRvWSh2YWwpO1xuICAgICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgLy8gTWFyayBjYW5kaWRhdGUgcGVhayB0aW1lXG4gICAgICBjb25zdCBjYW5kUGVha00gPSBjb21wdXRlRmFsbGJhY2tNb250aHMoY2FuZGlkYXRlTWFzc01pbGxpb25Tb2xhciwgc2ltLnN0YXIpO1xuICAgICAgaWYgKGNhbmRQZWFrTSA8PSBNQVhfTU9OVEhTKSB7XG4gICAgICAgIGNvbnN0IHB4ID0gdG9YKGNhbmRQZWFrTSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NiwgMTkzLCA5MiwgMC4zNSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHB4LCBwYWRUKTtcbiAgICAgICAgY3R4LmxpbmVUbyhweCwgcGFkVCArIHBsb3RIKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyAyLiBPYnNlcnZlZCBVVi9YLVJheSBEYXRhIEN1cnZlIChFbGVjdHJpYyBDeWFuKVxuICAgIGlmIChoYXNEYXRhKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgLy8gQXJlYSBnbG93IHVuZGVyIGN1cnZlXG4gICAgICBjb25zdCBhcmVhR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCBwYWRULCAwLCBwYWRUICsgcGxvdEgpO1xuICAgICAgYXJlYUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDU2LCAyNDIsIDI1NSwgMC4yOCknKTtcbiAgICAgIGFyZWFHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMjQyLCAyNTUsIDAuMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBhcmVhR3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odG9YKHNpbS5saWdodEN1cnZlWzBdLm1vbnRoKSwgcGFkVCArIHBsb3RIKTtcbiAgICAgIGZvciAoY29uc3QgcHQgb2Ygc2ltLmxpZ2h0Q3VydmUpIHtcbiAgICAgICAgY3R4LmxpbmVUbyh0b1gocHQubW9udGgpLCB0b1kocHQub2JzZXJ2ZWRGbHV4KSk7XG4gICAgICB9XG4gICAgICBjb25zdCBsYXN0UHQgPSBzaW0ubGlnaHRDdXJ2ZVtzaW0ubGlnaHRDdXJ2ZS5sZW5ndGggLSAxXTtcbiAgICAgIGN0eC5saW5lVG8odG9YKGxhc3RQdC5tb250aCksIHBhZFQgKyBwbG90SCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBHbG93aW5nIGN5YW4gY3VydmUgbGluZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzOGYyZmYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIHNpbS5saWdodEN1cnZlLmZvckVhY2goKHB0LCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgeCA9IHRvWChwdC5tb250aCk7XG4gICAgICAgIGNvbnN0IHkgPSB0b1kocHQub2JzZXJ2ZWRGbHV4KTtcbiAgICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgICAgfSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFNwYXJzZSB0ZWxlc2NvcGUgbWVhc3VyZW1lbnQgZG90c1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZDhmYmZmJztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2ltLmxpZ2h0Q3VydmUubGVuZ3RoOyBpICs9IDMpIHtcbiAgICAgICAgY29uc3QgcHQgPSBzaW0ubGlnaHRDdXJ2ZVtpXTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHRvWChwdC5tb250aCksIHRvWShwdC5vYnNlcnZlZEZsdXgpLCAyLjEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cblxuICAgICAgLy8gTGVnZW5kIGluIHRvcC1yaWdodCBvZiBjaGFydFxuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzM4ZjJmZic7XG4gICAgICBjdHguZmlsbFRleHQoJ1x1MjVDRiBEQVRBJywgcGFkTCArIHBsb3RXIC0gMiwgcGFkVCArIDEwKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y2YzE1Yyc7XG4gICAgICBjdHguZmlsbFRleHQoJy0tIE1PREVMJywgcGFkTCArIHBsb3RXIC0gMiwgcGFkVCArIDIyKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERvcm1hbnQgcHJvbXB0IGluc2lkZSBjaGFydFxuICAgICAgY3R4LmZvbnQgPSAnNDAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTY2LCAxODAsIDIwNywgMC42NSknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KCdBV0FJVElORyBTVEVMTEFSIEZMQVJFLi4uJywgcGFkTCArIHBsb3RXICogMC41LCBwYWRUICsgcGxvdEggKiAwLjUyKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBUZGVTaW11bGF0aW9uIH0gZnJvbSAnLi4vc2ltL3RkZVNpbXVsYXRpb24nO1xuXG5pbnRlcmZhY2UgQmdTdGFyIHtcbiAgeDogbnVtYmVyOyAvLyAwLi4xXG4gIHk6IG51bWJlcjsgLy8gMC4uMVxuICByOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIHRpbnQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5UmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWFnZTogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhcnM6IEJnU3RhcltdID0gW107XG5cbiAgcHVibGljIHdpZHRoID0gMTI4MDtcbiAgcHVibGljIGhlaWdodCA9IDcyMDtcbiAgcHVibGljIGNlbnRlclggPSA2NDA7XG4gIHB1YmxpYyBjZW50ZXJZID0gMzYwO1xuICBwdWJsaWMgcGl4ZWxzUGVyVW5pdCA9IDExMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1hZ2Uub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ1JlYWR5ID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWFnZS5zcmMgPSAnYXNzZXRzL2JnX2RlZXBfc3BhY2UucG5nJztcblxuICAgIC8vIEdlbmVyYXRlIGNyaXNwIGRldGVybWluaXN0aWMgYmFja2dyb3VuZCBzdGFyZmllbGRcbiAgICBjb25zdCB0aW50cyA9IFsnI2ZmZmZmZicsICcjZmZlN2IzJywgJyNiOGYyZmYnLCAnI2Q4YjRmZSddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTEwOyBpKyspIHtcbiAgICAgIGNvbnN0IHMxID0gTWF0aC5zaW4oaSAqIDEyNy4xICsgMzExLjcpICogNDM3NTguNTQ1MztcbiAgICAgIGNvbnN0IHMyID0gTWF0aC5zaW4oaSAqIDI2OS41ICsgMTgzLjMpICogNDM3NTguNTQ1MztcbiAgICAgIGNvbnN0IHMzID0gTWF0aC5zaW4oaSAqIDQxOS4yICsgNzEuMSkgKiA0Mzc1OC41NDUzO1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogczEgLSBNYXRoLmZsb29yKHMxKSxcbiAgICAgICAgeTogczIgLSBNYXRoLmZsb29yKHMyKSxcbiAgICAgICAgcjogMC42ICsgKHMzIC0gTWF0aC5mbG9vcihzMykpICogMS40LFxuICAgICAgICBwaGFzZTogKGkgKiAwLjczKSAlIChNYXRoLlBJICogMiksXG4gICAgICAgIHRpbnQ6IHRpbnRzW2kgJSB0aW50cy5sZW5ndGhdLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIHJlY3Qud2lkdGggfHwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCByZWN0LmhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuXG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiBkcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG5cbiAgICAvLyBQb3NpdGlvbiB0aGUgYmxhY2sgaG9sZSBjbGVhbmx5IGluIHRoZSB1bm9ic3RydWN0ZWQgb3JiaXRhbCB2aWV3cG9ydCB6b25lXG4gICAgY29uc3QgaXNTaG9ydExhbmRzY2FwZSA9IHRoaXMuaGVpZ2h0IDw9IDQ4MCAmJiB0aGlzLndpZHRoID49IDYwMDtcbiAgICBjb25zdCBpc05hcnJvdyA9IHRoaXMud2lkdGggPD0gODgwICYmICFpc1Nob3J0TGFuZHNjYXBlO1xuXG4gICAgaWYgKGlzTmFycm93KSB7XG4gICAgICAvLyBQb3J0cmFpdCAvIG5hcnJvdyBlZGl0b3I6IHRvcCBoYWxmIGFib3ZlIGJvdHRvbSBkcmF3ZXJcbiAgICAgIHRoaXMuY2VudGVyWCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgICB0aGlzLmNlbnRlclkgPSAodGhpcy5oZWlnaHQgLSAyOTApICogMC41MiArIDM2O1xuICAgICAgdGhpcy5waXhlbHNQZXJVbml0ID0gTWF0aC5taW4odGhpcy53aWR0aCAqIDAuMTcsICh0aGlzLmhlaWdodCAtIDMwMCkgKiAwLjI0KTtcbiAgICB9IGVsc2UgaWYgKGlzU2hvcnRMYW5kc2NhcGUpIHtcbiAgICAgIC8vIFBob25lIGxhbmRzY2FwZTogY2VudGVyZWQgYmV0d2VlbiBjb21wYWN0IGxlZnQgJiByaWdodCBwYW5lbHNcbiAgICAgIHRoaXMuY2VudGVyWCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgICB0aGlzLmNlbnRlclkgPSB0aGlzLmhlaWdodCAqIDAuNTI7XG4gICAgICB0aGlzLnBpeGVsc1BlclVuaXQgPSBNYXRoLm1pbigodGhpcy53aWR0aCAtIDUyMCkgKiAwLjIyLCB0aGlzLmhlaWdodCAqIDAuMjEpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBEZXNrdG9wOiBzaGlmdCBzbGlnaHRseSBsZWZ0ICYgc2xpZ2h0bHkgdXAgdG8gc3RheSBjbGVhciBvZiByaWdodCB0ZWxlbWV0cnkgcGFuZWwgJiBib3R0b20tbGVmdCBjb25zb2xlXG4gICAgICB0aGlzLmNlbnRlclggPSB0aGlzLndpZHRoICogMC40NTU7XG4gICAgICB0aGlzLmNlbnRlclkgPSB0aGlzLmhlaWdodCAqIDAuNDU7XG4gICAgICB0aGlzLnBpeGVsc1BlclVuaXQgPSBNYXRoLm1pbih0aGlzLndpZHRoICogMC4xMTUsIHRoaXMuaGVpZ2h0ICogMC4xODUpO1xuICAgIH1cbiAgICB0aGlzLnBpeGVsc1BlclVuaXQgPSBNYXRoLm1heCg0OCwgTWF0aC5taW4oMTM4LCB0aGlzLnBpeGVsc1BlclVuaXQpKTtcbiAgfVxuXG4gIHB1YmxpYyB3b3JsZFRvU2NyZWVuKHd4OiBudW1iZXIsIHd5OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLmNlbnRlclggKyB3eCAqIHRoaXMucGl4ZWxzUGVyVW5pdCxcbiAgICAgIHk6IHRoaXMuY2VudGVyWSArIHd5ICogdGhpcy5waXhlbHNQZXJVbml0LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc2NyZWVuVG9Xb3JsZERpc3Qoc3g6IG51bWJlciwgc3k6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgZHggPSBzeCAtIHRoaXMuY2VudGVyWDtcbiAgICBjb25zdCBkeSA9IHN5IC0gdGhpcy5jZW50ZXJZO1xuICAgIHJldHVybiBNYXRoLmh5cG90KGR4LCBkeSkgLyB0aGlzLnBpeGVsc1BlclVuaXQ7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHNpbTogVGRlU2ltdWxhdGlvbiwgaXNUaXRsZVNjcmVlbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIC8vIDEuIERlZXAtc3BhY2UgYmFja2Ryb3BcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwNTA3MTEnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICh0aGlzLmJnUmVhZHkpIHtcbiAgICAgIGNvbnN0IGltZ0FzcGVjdCA9IHRoaXMuYmdJbWFnZS53aWR0aCAvIE1hdGgubWF4KDEsIHRoaXMuYmdJbWFnZS5oZWlnaHQpO1xuICAgICAgY29uc3Qgdmlld0FzcGVjdCA9IHcgLyBNYXRoLm1heCgxLCBoKTtcbiAgICAgIGxldCBkcmF3VyA9IHc7XG4gICAgICBsZXQgZHJhd0ggPSBoO1xuICAgICAgbGV0IGR4ID0gMDtcbiAgICAgIGxldCBkeSA9IDA7XG4gICAgICBpZiAodmlld0FzcGVjdCA+IGltZ0FzcGVjdCkge1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdBc3BlY3Q7XG4gICAgICAgIGR5ID0gKGggLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3VyA9IGggKiBpbWdBc3BlY3Q7XG4gICAgICAgIGR4ID0gKHcgLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltYWdlLCBkeCwgZHksIGRyYXdXLCBkcmF3SCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDIuIFR3aW5rbGluZyBiYWNrZ3JvdW5kIHN0YXJmaWVsZFxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXJzKSB7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC40NSArIDAuNTUgKiBNYXRoLnNpbihzaW0udmlzdWFsVGltZSAqIDEuNCArIHMucGhhc2UpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gdHdpbmtsZSAqIDAuNztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzLnRpbnQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCAqIHcsIHMueSAqIGgsIHMuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIDMuIFN1YnRsZSBvYnNlcnZhdG9yeSBwb2xhciByZXRpY2xlXG4gICAgdGhpcy5kcmF3UmV0aWNsZShjdHgsIHNpbSk7XG5cbiAgICAvLyA0LiBSZWxhdGl2aXN0aWMgVVYvWC1yYXkgZmxhcmUgYmFja2Ryb3AgZ2xvdyAod2hlbiBmbGFyaW5nKVxuICAgIGlmIChzaW0uZmxhcmVJbnRlbnNpdHkgPiAwLjAyKSB7XG4gICAgICB0aGlzLmRyYXdYcmF5RmxhcmVIYWxvKGN0eCwgc2ltKTtcbiAgICB9XG5cbiAgICAvLyA1LiBUaWRhbCBSYWRpdXMgKFJ0KSAmIEV2ZW50IEhvcml6b24gKFJzKSBndWlkZSByaW5nc1xuICAgIHRoaXMuZHJhd0JvdW5kYXJ5UmluZ3MoY3R4LCBzaW0sIGlzVGl0bGVTY3JlZW4pO1xuXG4gICAgLy8gNi4gUGFyYWJvbGljIG9yYml0IGd1aWRlICYgZHJhZyBoYW5kbGUgKGJlZm9yZSBkaXNydXB0aW9uIG9yIGR1cmluZyBzbGluZ3Nob3QpXG4gICAgaWYgKHNpbS5waGFzZSA9PT0gJ3JlYWR5JyB8fCBzaW0ucGhhc2UgPT09ICdhcHByb2FjaGluZycgfHwgc2ltLnBoYXNlID09PSAnc2xpbmdzaG90Jykge1xuICAgICAgdGhpcy5kcmF3UGFyYWJvbGljT3JiaXRHdWlkZShjdHgsIHNpbSwgaXNUaXRsZVNjcmVlbik7XG4gICAgfVxuXG4gICAgLy8gNy4gR29sZGVuLXJpYmJvbi1zcGlyYWwgZGVicmlzIHN0cmVhbSAmIHN3aXJsaW5nIGFjY3JldGlvbiBkaXNrXG4gICAgaWYgKHNpbS5kZWJyaXMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5kcmF3RGVicmlzUmliYm9uQW5kRGlzayhjdHgsIHNpbSk7XG4gICAgfVxuXG4gICAgLy8gOC4gQmxhY2sgaG9sZSBjb3JlIChkb3JtYW50IGxlbnNpbmcgcmluZyAtPiByZXZlYWxlZCBzaGFkb3cgKyBnbG93aW5nIHBob3RvbiByaW5nKVxuICAgIHRoaXMuZHJhd0JsYWNrSG9sZUNvcmUoY3R4LCBzaW0pO1xuXG4gICAgLy8gOS4gSW50YWN0IGFwcHJvYWNoaW5nIC8gc2xpbmdzaG90dGluZyBzdGFyXG4gICAgaWYgKHNpbS5zdGFyVmlzaWJsZSkge1xuICAgICAgdGhpcy5kcmF3QXBwcm9hY2hpbmdTdGFyKGN0eCwgc2ltKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdSZXRpY2xlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IFRkZVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTc1LCAyMjQsIDAuMDgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcblxuICAgIGNvbnN0IG1heFIgPSBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjU1O1xuICAgIGZvciAobGV0IHJpbmcgPSAxOyByaW5nIDw9IDQ7IHJpbmcrKykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgcmluZyAqIHRoaXMucGl4ZWxzUGVyVW5pdCAqIDEuMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIENyb3NzaGFpcnNcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh0aGlzLmNlbnRlclggLSBtYXhSLCB0aGlzLmNlbnRlclkpO1xuICAgIGN0eC5saW5lVG8odGhpcy5jZW50ZXJYICsgbWF4UiwgdGhpcy5jZW50ZXJZKTtcbiAgICBjdHgubW92ZVRvKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZIC0gbWF4Uik7XG4gICAgY3R4LmxpbmVUbyh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSArIG1heFIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN1YnRsZSBzbG93LXJvdGF0aW5nIGRlZ3JlZSB0aWNrc1xuICAgIGNvbnN0IHRpY2tSID0gdGhpcy5waXhlbHNQZXJVbml0ICogMi4yNTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMjQyLCAyNTUsIDAuMTQpJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoaSAvIDM2KSAqIE1hdGguUEkgKiAyICsgc2ltLnZpc3VhbFRpbWUgKiAwLjAxNTtcbiAgICAgIGNvbnN0IGxlbiA9IGkgJSAzID09PSAwID8gOCA6IDQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHRoaXMuY2VudGVyWCArIE1hdGguY29zKGEpICogdGlja1IsIHRoaXMuY2VudGVyWSArIE1hdGguc2luKGEpICogdGlja1IpO1xuICAgICAgY3R4LmxpbmVUbyh0aGlzLmNlbnRlclggKyBNYXRoLmNvcyhhKSAqICh0aWNrUiArIGxlbiksIHRoaXMuY2VudGVyWSArIE1hdGguc2luKGEpICogKHRpY2tSICsgbGVuKSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdYcmF5RmxhcmVIYWxvKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IFRkZVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBpbnRlbnNpdHkgPSBzaW0uZmxhcmVJbnRlbnNpdHk7XG4gICAgY29uc3QgcHVsc2UgPSAwLjkyICsgMC4wOCAqIE1hdGguc2luKHNpbS52aXN1YWxUaW1lICogNi4yKTtcbiAgICBjb25zdCByT3V0ZXIgPSB0aGlzLnBpeGVsc1BlclVuaXQgKiAoMi42ICsgaW50ZW5zaXR5ICogMS45KSAqIHB1bHNlO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgLy8gVWx0cmF2aW9sZXQgdmlvbGV0IG91dGVyIGJsb29tXG4gICAgY29uc3QgdXZHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy5jZW50ZXJYLFxuICAgICAgdGhpcy5jZW50ZXJZLFxuICAgICAgdGhpcy5yc1B4KHNpbSkgKiAwLjksXG4gICAgICB0aGlzLmNlbnRlclgsXG4gICAgICB0aGlzLmNlbnRlclksXG4gICAgICByT3V0ZXJcbiAgICApO1xuICAgIHV2R3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMTkwLCAyNTAsIDI1NSwgJHswLjQyICogaW50ZW5zaXR5fSlgKTtcbiAgICB1dkdyYWQuYWRkQ29sb3JTdG9wKDAuMjIsIGByZ2JhKDU2LCAyNDIsIDI1NSwgJHswLjMyICogaW50ZW5zaXR5fSlgKTtcbiAgICB1dkdyYWQuYWRkQ29sb3JTdG9wKDAuNTIsIGByZ2JhKDE2OCwgODUsIDI0NywgJHswLjE4ICogaW50ZW5zaXR5fSlgKTtcbiAgICB1dkdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE2OCwgODUsIDI0NywgMCknKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSB1dkdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmModGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHJPdXRlciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDcmlzcCB2ZWN0b3IgWC1yYXkgZGlmZnJhY3Rpb24gc3Bpa2VzIChkcmFtYXRpYyBvYnNlcnZhdG9yeSB0ZWxlc2NvcGUgZmxhcmUhKVxuICAgIGNvbnN0IHNwaWtlTGVuID0gdGhpcy5waXhlbHNQZXJVbml0ICogKDEuOCArIGludGVuc2l0eSAqIDIuNCkgKiBwdWxzZTtcbiAgICBjb25zdCBhbmdsZXMgPSBbMC4yMiwgTWF0aC5QSSAqIDAuNSArIDAuMjJdO1xuICAgIGZvciAoY29uc3QgYSBvZiBhbmdsZXMpIHtcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoXG4gICAgICAgIHRoaXMuY2VudGVyWCAtIE1hdGguY29zKGEpICogc3Bpa2VMZW4sXG4gICAgICAgIHRoaXMuY2VudGVyWSAtIE1hdGguc2luKGEpICogc3Bpa2VMZW4sXG4gICAgICAgIHRoaXMuY2VudGVyWCArIE1hdGguY29zKGEpICogc3Bpa2VMZW4sXG4gICAgICAgIHRoaXMuY2VudGVyWSArIE1hdGguc2luKGEpICogc3Bpa2VMZW5cbiAgICAgICk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwgMjQyLCAyNTUsIDApJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjUsIGByZ2JhKDE0MCwgMjQ4LCAyNTUsICR7MC41NSAqIGludGVuc2l0eX0pYCk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMjQyLCAyNTUsIDApJyk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gMiArIGludGVuc2l0eSAqIDIuMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odGhpcy5jZW50ZXJYIC0gTWF0aC5jb3MoYSkgKiBzcGlrZUxlbiwgdGhpcy5jZW50ZXJZIC0gTWF0aC5zaW4oYSkgKiBzcGlrZUxlbik7XG4gICAgICBjdHgubGluZVRvKHRoaXMuY2VudGVyWCArIE1hdGguY29zKGEpICogc3Bpa2VMZW4sIHRoaXMuY2VudGVyWSArIE1hdGguc2luKGEpICogc3Bpa2VMZW4pO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFNlbGYtaW50ZXJzZWN0aW9uIHNob2NrIGZsYXNoIGJ1cnN0XG4gICAgaWYgKHNpbS5zaG9ja0ZsYXNoID4gMC4wMikge1xuICAgICAgY29uc3QgZmxhc2hSID0gdGhpcy5waXhlbHNQZXJVbml0ICogKDEuMSArICgxIC0gc2ltLnNob2NrRmxhc2gpICogMS40KTtcbiAgICAgIGNvbnN0IGZsYXNoR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgdGhpcy5jZW50ZXJYLFxuICAgICAgICB0aGlzLmNlbnRlclksXG4gICAgICAgIDAsXG4gICAgICAgIHRoaXMuY2VudGVyWCxcbiAgICAgICAgdGhpcy5jZW50ZXJZLFxuICAgICAgICBmbGFzaFJcbiAgICAgICk7XG4gICAgICBmbGFzaEdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI1NSwgMjU1LCAyNTUsICR7c2ltLnNob2NrRmxhc2ggKiAwLjc1fSlgKTtcbiAgICAgIGZsYXNoR3JhZC5hZGRDb2xvclN0b3AoMC40LCBgcmdiYSg1NiwgMjQyLCAyNTUsICR7c2ltLnNob2NrRmxhc2ggKiAwLjQ1fSlgKTtcbiAgICAgIGZsYXNoR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDI0MiwgMjU1LCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGZsYXNoR3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIGZsYXNoUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByc1B4KHNpbTogVGRlU2ltdWxhdGlvbik6IG51bWJlciB7XG4gICAgcmV0dXJuIE1hdGgubWF4KDEwLCBzaW0ucnMgKiB0aGlzLnBpeGVsc1BlclVuaXQpO1xuICB9XG5cbiAgcHJpdmF0ZSBydFB4KHNpbTogVGRlU2ltdWxhdGlvbik6IG51bWJlciB7XG4gICAgcmV0dXJuIE1hdGgubWF4KDIwLCBzaW0ucnQgKiB0aGlzLnBpeGVsc1BlclVuaXQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qm91bmRhcnlSaW5ncyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaW06IFRkZVNpbXVsYXRpb24sXG4gICAgaXNUaXRsZVNjcmVlbjogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBydFJhZGl1cyA9IHRoaXMucnRQeChzaW0pO1xuICAgIGNvbnN0IHJzUmFkaXVzID0gdGhpcy5yc1B4KHNpbSk7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gU3VidGxlIGdvbGRlbiBmaWxsIGluc2lkZSBUaWRhbCBSYWRpdXMgem9uZVxuICAgIGNvbnN0IHpvbmVHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy5jZW50ZXJYLFxuICAgICAgdGhpcy5jZW50ZXJZLFxuICAgICAgcnNSYWRpdXMsXG4gICAgICB0aGlzLmNlbnRlclgsXG4gICAgICB0aGlzLmNlbnRlclksXG4gICAgICBydFJhZGl1c1xuICAgICk7XG4gICAgem9uZUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0NiwgMTkzLCA5MiwgMC4wMyknKTtcbiAgICB6b25lR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjQ2LCAxOTMsIDkyLCAwLjA4KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB6b25lR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgcnRSYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRGFzaGVkIEdvbGQgVGlkYWwgUmFkaXVzIFJpbmcgKFJ0KVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NiwgMTkzLCA5MiwgMC44NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC1zaW0udmlzdWFsVGltZSAqIDEwO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCBydFJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gRXZlbnQgSG9yaXpvbiBXYXJuaW5nIFJpbmcgKFJzKVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MSwgMTEzLCAxMzMsIDAuNzIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCByc1JhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gQ2xlYW4gVmVjdG9yIExhYmVscyAoaGlkZGVuIG9uIHRpdGxlIHNjcmVlbiBzbyB0aXRsZSBjYXJkIHN0YXlzIHVuY2x1dHRlcmVkKVxuICAgIGlmICghaXNUaXRsZVNjcmVlbikge1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmUxOTQnO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwwLDAsMC45KSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDQ7XG4gICAgICBjdHguZmlsbFRleHQoJ1RJREFMIFJBRElVUyAoUnQpJywgdGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkgLSBydFJhZGl1cyAtIDgpO1xuXG4gICAgICBpZiAocnNSYWRpdXMgPj0gMjIpIHtcbiAgICAgICAgY3R4LmZvbnQgPSAnNDAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZkYTRhZic7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnRVZFTlQgSE9SSVpPTicsIHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZICsgcnNSYWRpdXMgKyAxNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcmFib2xpY09yYml0R3VpZGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc2ltOiBUZGVTaW11bGF0aW9uLFxuICAgIGlzVGl0bGVTY3JlZW46IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgb3V0Y29tZSA9IHNpbS5nZXRQcmVkaWN0ZWRPdXRjb21lKCk7XG4gICAgY29uc3Qgb3JiaXRDb2xvciA9XG4gICAgICBvdXRjb21lID09PSAndGVhcidcbiAgICAgICAgPyAncmdiYSg1NiwgMjQyLCAyNTUsIDAuNzgpJ1xuICAgICAgICA6IG91dGNvbWUgPT09ICdzd2FsbG93J1xuICAgICAgICAgID8gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC44KSdcbiAgICAgICAgICA6ICdyZ2JhKDI0NiwgMTkzLCA5MiwgMC41OCknO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBvcmJpdENvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNl0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcblxuICAgIGNvbnN0IHN0ZXBzID0gODA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgbnUgPSAtMi4zNSArIChpIC8gc3RlcHMpICogNC43O1xuICAgICAgY29uc3Qgd3AgPSBzaW0uZ2V0UGFyYWJvbGFQb2ludChudSk7XG4gICAgICBjb25zdCBzcCA9IHRoaXMud29ybGRUb1NjcmVlbih3cC54LCB3cC55KTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHNwLngsIHNwLnkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHNwLngsIHNwLnkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIFBlcmljZW50ZXIgbWFya2VyIChScCkgc28gcGxheWVyIHNlZXMgZXhhY3QgY2xvc2VzdCBhcHByb2FjaCBwb2ludFxuICAgIGNvbnN0IHBlcmlXb3JsZCA9IHNpbS5nZXRQYXJhYm9sYVBvaW50KDApO1xuICAgIGNvbnN0IHBlcmlTY3JlZW4gPSB0aGlzLndvcmxkVG9TY3JlZW4ocGVyaVdvcmxkLngsIHBlcmlXb3JsZC55KTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IG9yYml0Q29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwZXJpU2NyZWVuLngsIHBlcmlTY3JlZW4ueSwgNywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBvcmJpdENvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHBlcmlTY3JlZW4ueCwgcGVyaVNjcmVlbi55LCAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGlmICghaXNUaXRsZVNjcmVlbiAmJiBzaW0ucGhhc2UgPT09ICdyZWFkeScpIHtcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IG9yYml0Q29sb3I7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgY3R4LmZpbGxUZXh0KCdScCcsIHBlcmlTY3JlZW4ueCArIDExLCBwZXJpU2NyZWVuLnkgKyA0KTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGVicmlzUmliYm9uQW5kRGlzayhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBUZGVTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgLy8gMS4gRHJhdyBnbG93aW5nIGdvbGRlbiByaWJib24gc3BsaW5lIGNvbm5lY3RpbmcgdW5ib3VuZCBzdHJlYW0gcGFydGljbGVzXG4gICAgY29uc3QgdW5ib3VuZFB0czogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9W10gPSBbXTtcbiAgICBjb25zdCByZXR1cm5pbmdQdHM6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVtdID0gW107XG5cbiAgICBmb3IgKGNvbnN0IHAgb2Ygc2ltLmRlYnJpcykge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLndvcmxkVG9TY3JlZW4ocC54LCBwLnkpO1xuICAgICAgaWYgKCFwLmJvdW5kKSB7XG4gICAgICAgIHVuYm91bmRQdHMucHVzaChzcCk7XG4gICAgICB9IGVsc2UgaWYgKCFwLmluRGlzaykge1xuICAgICAgICByZXR1cm5pbmdQdHMucHVzaChzcCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHVuYm91bmRQdHMubGVuZ3RoID4gMikge1xuICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICAgIC8vIFdpZGUgb3V0ZXIgYW1iZXIgZ2xvd1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjI4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICB1bmJvdW5kUHRzLmZvckVhY2goKHB0LCBpZHgpID0+IChpZHggPT09IDAgPyBjdHgubW92ZVRvKHB0LngsIHB0LnkpIDogY3R4LmxpbmVUbyhwdC54LCBwdC55KSkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBDcmlzcCBsdW1pbm91cyBnb2xkZW4gcmliYm9uIGNvcmVcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjI0LCAxNDAsIDAuNzIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICB1bmJvdW5kUHRzLmZvckVhY2goKHB0LCBpZHgpID0+IChpZHggPT09IDAgPyBjdHgubW92ZVRvKHB0LngsIHB0LnkpIDogY3R4LmxpbmVUbyhwdC54LCBwdC55KSkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGlmIChyZXR1cm5pbmdQdHMubGVuZ3RoID4gMikge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ2LCAxOTMsIDkyLCAwLjI2KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICByZXR1cm5pbmdQdHMuZm9yRWFjaCgocHQsIGlkeCkgPT4gKGlkeCA9PT0gMCA/IGN0eC5tb3ZlVG8ocHQueCwgcHQueSkgOiBjdHgubGluZVRvKHB0LngsIHB0LnkpKSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjMyLCAxNjUsIDAuNzgpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgcmV0dXJuaW5nUHRzLmZvckVhY2goKHB0LCBpZHgpID0+IChpZHggPT09IDAgPyBjdHgubW92ZVRvKHB0LngsIHB0LnkpIDogY3R4LmxpbmVUbyhwdC54LCBwdC55KSkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIDIuIFN3aXJsaW5nIHNwaXJhbCBhY2NyZXRpb24gZGlzayByaW5ncyB3aGVuIGZsYXJpbmdcbiAgICBpZiAoc2ltLmZsYXJlSW50ZW5zaXR5ID4gMC4wMykge1xuICAgICAgY29uc3QgcnNSID0gdGhpcy5yc1B4KHNpbSk7XG4gICAgICBjb25zdCBkaXNrT3V0ZXIgPSBNYXRoLm1heChyc1IgKiAyLjUsIHRoaXMucnRQeChzaW0pICogMC45Mik7XG4gICAgICBjb25zdCBzcGlyYWxBcm1zID0gMztcbiAgICAgIGZvciAobGV0IGFybSA9IDA7IGFybSA8IHNwaXJhbEFybXM7IGFybSsrKSB7XG4gICAgICAgIGNvbnN0IGJhc2VBID0gKGFybSAvIHNwaXJhbEFybXMpICogTWF0aC5QSSAqIDIgKyBzaW0udmlzdWFsVGltZSAqIDEuOTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgICAgICBhcm0gPT09IDBcbiAgICAgICAgICAgID8gYHJnYmEoNTYsIDI0MiwgMjU1LCAkezAuNDIgKiBzaW0uZmxhcmVJbnRlbnNpdHl9KWBcbiAgICAgICAgICAgIDogYHJnYmEoMjQ2LCAxOTMsIDkyLCAkezAuMzggKiBzaW0uZmxhcmVJbnRlbnNpdHl9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzICsgc2ltLmZsYXJlSW50ZW5zaXR5ICogMztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBmb3IgKGxldCBzID0gMDsgcyA8PSAyODsgcysrKSB7XG4gICAgICAgICAgY29uc3QgZnJhYyA9IHMgLyAyODtcbiAgICAgICAgICBjb25zdCByID0gcnNSICogMS4yNSArIGZyYWMgKiAoZGlza091dGVyIC0gcnNSICogMS4yNSk7XG4gICAgICAgICAgY29uc3QgYSA9IGJhc2VBIC0gZnJhYyAqIDIuODtcbiAgICAgICAgICBjb25zdCB4ID0gdGhpcy5jZW50ZXJYICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgICAgIGNvbnN0IHkgPSB0aGlzLmNlbnRlclkgKyBNYXRoLnNpbihhKSAqIHI7XG4gICAgICAgICAgaWYgKHMgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBJbmRpdmlkdWFsIGdsb3dpbmcgZGVicmlzICYgYWNjcmV0aW9uIHNwYXJrc1xuICAgIGZvciAoY29uc3QgcCBvZiBzaW0uZGVicmlzKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMud29ybGRUb1NjcmVlbihwLngsIHAueSk7XG4gICAgICBpZiAocC5pbkRpc2spIHtcbiAgICAgICAgLy8gQmxlbmQgYmV0d2VlbiB3YXJtIGdvbGQgYW5kIGVsZWN0cmljIGN5YW4gYmFzZWQgb24gZmxhcmUgaGVhdFxuICAgICAgICBjb25zdCBpc0N5YW4gPSBwLmhlYXQgPiAwLjU1ICYmIHAuaWQgJSAzID09PSAwO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNDeWFuXG4gICAgICAgICAgPyBgcmdiYSgxMTAsIDI0NywgMjU1LCAke3AuYWxwaGF9KWBcbiAgICAgICAgICA6IGByZ2JhKDI1NSwgMjE0LCAxMTgsICR7cC5hbHBoYX0pYDtcbiAgICAgIH0gZWxzZSBpZiAocC5ib3VuZCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCAyMjYsIDE0OCwgJHtwLmFscGhhfSlgO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI0NSwgMTY2LCA2MiwgJHtwLmFscGhhICogMC45fSlgO1xuICAgICAgfVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzcC54LCBzcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JsYWNrSG9sZUNvcmUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogVGRlU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IHJzUiA9IHRoaXMucnNQeChzaW0pO1xuICAgIGNvbnN0IHJldmVhbGVkID0gc2ltLmJoUmV2ZWFsZWQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gU3VidGxlIGRvcm1hbnQgZ3Jhdml0YXRpb25hbCBsZW5zaW5nIHNoaW1tZXIgcmluZyAoYWx3YXlzIGhpbnRzIHNvbWV0aGluZyB1bnNlZW4gaXMgaGVyZSlcbiAgICBjb25zdCBzaGltbWVyID0gMC41ICsgMC41ICogTWF0aC5zaW4oc2ltLnZpc3VhbFRpbWUgKiAyLjIpO1xuICAgIGNvbnN0IGxlbnNSID0gcnNSICogMS4zMjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgcmV2ZWFsZWQgPiAwLjJcbiAgICAgICAgPyBgcmdiYSgxMzAsIDI0NiwgMjU1LCAkezAuNDUgKyByZXZlYWxlZCAqIDAuNX0pYFxuICAgICAgICA6IGByZ2JhKDE4MCwgMjEwLCAyNTUsICR7MC4xOCArIHNoaW1tZXIgKiAwLjE0fSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSByZXZlYWxlZCA+IDAuMiA/IDIuNSA6IDEuNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgbGVuc1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBEYXJrIGV2ZW50IGhvcml6b24gc2lsaG91ZXR0ZVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzAyMDMwOCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmModGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHJzUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBHbG93aW5nIGdvbGRlbi9jeWFuIHBob3RvbiByaW5nIG9uY2UgZmxhcmUgcmV2ZWFscyB0aGUgYmxhY2sgaG9sZVxuICAgIGlmIChyZXZlYWxlZCA+IDAuMDUpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMjMyLCAxNjUsICR7cmV2ZWFsZWQgKiAwLjl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMzOGYyZmYnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNCAqIHJldmVhbGVkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgcnNSICogMS4wNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBEb3JtYW50IFwiP1wiIG15c3RlcnkgaW5kaWNhdG9yIGluIHRoZSBkYXJrIGNlbnRlclxuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTgwLCAyMDAsIDIzNSwgMC41NSknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KCc/JywgdGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdBcHByb2FjaGluZ1N0YXIoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogVGRlU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IHNwID0gdGhpcy53b3JsZFRvU2NyZWVuKHNpbS5zdGFyWCwgc2ltLnN0YXJZKTtcbiAgICBjb25zdCBzdGFyID0gc2ltLnN0YXI7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gR2xvd2luZyBtb3Rpb24gdHJhaWxcbiAgICBpZiAoc2ltLnN0YXJUcmFpbC5sZW5ndGggPiAyKSB7XG4gICAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc3Rhci5jb2xvckdsb3c7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8IHNpbS5zdGFyVHJhaWwubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgcDAgPSB0aGlzLndvcmxkVG9TY3JlZW4oc2ltLnN0YXJUcmFpbFtpIC0gMV0ueCwgc2ltLnN0YXJUcmFpbFtpIC0gMV0ueSk7XG4gICAgICAgIGNvbnN0IHAxID0gdGhpcy53b3JsZFRvU2NyZWVuKHNpbS5zdGFyVHJhaWxbaV0ueCwgc2ltLnN0YXJUcmFpbFtpXS55KTtcbiAgICAgICAgY29uc3QgZnJhYyA9IGkgLyBzaW0uc3RhclRyYWlsLmxlbmd0aDtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gZnJhYyAqIDAuNTU7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBmcmFjICogNjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHAwLngsIHAwLnkpO1xuICAgICAgICBjdHgubGluZVRvKHAxLngsIHAxLnkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgIH1cblxuICAgIC8vIFN0YXIgYm9keSB3aXRoIHRpZGFsIHN0cmV0Y2hpbmcgYWxvbmcgcmFkaWFsIGF4aXMgdG93YXJkIGJsYWNrIGhvbGVcbiAgICBjb25zdCBiYXNlUiA9IDcgKyBzdGFyLnJhZGl1c1NvbGFyICogMy44O1xuICAgIGN0eC50cmFuc2xhdGUoc3AueCwgc3AueSk7XG4gICAgY3R4LnJvdGF0ZShzaW0uc3RhckFuZ2xlKTtcbiAgICBjdHguc2NhbGUoc2ltLnN0YXJTdHJldGNoLCAxIC8gTWF0aC5zcXJ0KHNpbS5zdGFyU3RyZXRjaCkpO1xuXG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICBjb25zdCBnbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIDAsIDAsIDAsIDAsIGJhc2VSICogMi44KTtcbiAgICBnbG93LmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAuMzIsIHN0YXIuY29sb3JDb3JlKTtcbiAgICBnbG93LmFkZENvbG9yU3RvcCgwLjY1LCBzdGFyLmNvbG9yR2xvdyk7XG4gICAgZ2xvdy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwwLDAsMCknKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIGJhc2VSICogMi44LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgYmFzZVIgKiAwLjY1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBjb21wdXRlRmFsbGJhY2tNb250aHMsXG4gIGNvbXB1dGVQZWFrRmx1eCxcbiAgY29tcHV0ZVNjaHdhcnpzY2hpbGRSYWRpdXMsXG4gIGNvbXB1dGVUaWRhbFJhZGl1cyxcbiAgZXZhbHVhdGVUZGVGbHV4LFxuICBPQlNFUlZBVE9SWV9DQVNFUyxcbiAgU1RBUl9UWVBFUyxcbn0gZnJvbSAnLi4vZGF0YS9jYXNlcyc7XG5pbXBvcnQge1xuICBDb25jZXB0SWQsXG4gIERlYnJpc1BhcnRpY2xlLFxuICBMaWdodEN1cnZlUG9pbnQsXG4gIE9ic2VydmF0b3J5Q2FzZSxcbiAgU2ltUGhhc2UsXG4gIFN0YXJUeXBlSWQsXG4gIFN0YXJUeXBlU3BlYyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUNhbGxiYWNrcyB7XG4gIG9uUGhhc2VDaGFuZ2U/OiAocGhhc2U6IFNpbVBoYXNlKSA9PiB2b2lkO1xuICBvbkNvbmNlcHRUcmlnZ2VyPzogKGNvbmNlcHQ6IENvbmNlcHRJZCkgPT4gdm9pZDtcbiAgb25Ub2FzdD86IChtZXNzYWdlOiBzdHJpbmcpID0+IHZvaWQ7XG59XG5cbmNvbnN0IERFQlJJU19DT1VOVCA9IDIyMDtcbmNvbnN0IE1BWF9PQlNFUlZFX01PTlRIUyA9IDE2O1xuXG5leHBvcnQgY2xhc3MgVGRlU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyBjdXJyZW50Q2FzZTogT2JzZXJ2YXRvcnlDYXNlID0gT0JTRVJWQVRPUllfQ0FTRVNbMF07XG4gIHB1YmxpYyBzdGFyVHlwZUlkOiBTdGFyVHlwZUlkID0gJ3N1bl9saWtlJztcbiAgLyoqIENsb3Nlc3QgYXBwcm9hY2ggYXMgYSBtdWx0aXBsZSBvZiBjdXJyZW50IHN0YXIncyBUaWRhbCBSYWRpdXMgKFJwIC8gUnQpICovXG4gIHB1YmxpYyBhcHByb2FjaFJhdGlvID0gMS4zNTtcbiAgcHVibGljIHRpbWVXYXJwID0gMTtcbiAgcHVibGljIHBoYXNlOiBTaW1QaGFzZSA9ICdyZWFkeSc7XG5cbiAgLyoqIFNpbXVsYXRpb24gY2xvY2sgaW4gbW9udGhzIGFmdGVyIGRpc3J1cHRpb24gKG5lZ2F0aXZlIHdoaWxlIGFwcHJvYWNoaW5nKSAqL1xuICBwdWJsaWMgc2ltTW9udGhzID0gMDtcbiAgLyoqIEFtYmllbnQgYW5pbWF0aW9uIGNsb2NrIGluIHJlYWwgc2Vjb25kcyAqL1xuICBwdWJsaWMgdmlzdWFsVGltZSA9IDA7XG5cbiAgLyoqIFN0YXIgY3VycmVudCBzdGF0ZSBvbiBwYXJhYm9saWMgYXBwcm9hY2ggLyBzbGluZ3Nob3QgKi9cbiAgcHVibGljIHN0YXJYID0gLTMuNDtcbiAgcHVibGljIHN0YXJZID0gLTEuNjtcbiAgcHVibGljIHN0YXJOdSA9IC0yLjI1OyAvLyB0cnVlIGFub21hbHkgYWxvbmcgcGFyYWJvbGEgKHJhZGlhbnMsIDAgPSBwZXJpY2VudGVyKVxuICBwdWJsaWMgc3RhclN0cmV0Y2ggPSAxO1xuICBwdWJsaWMgc3RhckFuZ2xlID0gMDtcbiAgcHVibGljIHN0YXJWaXNpYmxlID0gdHJ1ZTtcbiAgcHVibGljIHN0YXJUcmFpbDogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9W10gPSBbXTtcblxuICAvKiogRGlzcnVwdGlvbiBkZWJyaXMgJiBhY2NyZXRpb24gc3RhdGUgKi9cbiAgcHVibGljIGRlYnJpczogRGVicmlzUGFydGljbGVbXSA9IFtdO1xuICBwdWJsaWMgbGlnaHRDdXJ2ZTogTGlnaHRDdXJ2ZVBvaW50W10gPSBbXTtcbiAgcHVibGljIGN1cnJlbnRGbHV4ID0gMDtcbiAgcHVibGljIHBlYWtGbHV4T2JzZXJ2ZWQgPSAwO1xuICBwdWJsaWMgcGVha01vbnRoT2JzZXJ2ZWQgPSAwO1xuICBwdWJsaWMgZmxhcmVJbnRlbnNpdHkgPSAwOyAvLyAwLi4xIHZpc3VhbCBnbG93IGludGVuc2l0eVxuICBwdWJsaWMgc2hvY2tGbGFzaCA9IDA7IC8vIDAuLjEgc2VsZi1pbnRlcnNlY3Rpb24gZmxhc2ggcHVsc2VcbiAgcHVibGljIGJoUmV2ZWFsZWQgPSAwOyAvLyAwLi4xIGZhZGVzIGluIGJsYWNrIGhvbGUgc2hhZG93ICYgcGhvdG9uIHJpbmcgd2hlbiBmbGFyZSBpZ25pdGVzXG5cbiAgLyoqIFRydWUgcGVuZXRyYXRpb24gZmFjdG9yIGJldGEgPSBSdCAvIFJwIGZvciBjdXJyZW50IGxhdW5jaCAqL1xuICBwdWJsaWMgYWN0aXZlQmV0YSA9IDEuMDtcblxuICBwcml2YXRlIGxhc3RTYW1wbGVkTW9udGggPSAtMTtcbiAgcHJpdmF0ZSB0cmlnZ2VyZWRCb3VuZE5vdGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0cmlnZ2VyZWRTaG9ja05vdGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0cmlnZ2VyZWREZWNheU5vdGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFNpbUNhbGxiYWNrcztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFNpbUNhbGxiYWNrcyA9IHt9KSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5sb2FkQ2FzZSgwKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXQgc3RhcigpOiBTdGFyVHlwZVNwZWMge1xuICAgIHJldHVybiBTVEFSX1RZUEVTW3RoaXMuc3RhclR5cGVJZF07XG4gIH1cblxuICBwdWJsaWMgZ2V0IHJzKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIGNvbXB1dGVTY2h3YXJ6c2NoaWxkUmFkaXVzKHRoaXMuY3VycmVudENhc2UudHJ1ZU1hc3NNaWxsaW9uU29sYXIpO1xuICB9XG5cbiAgcHVibGljIGdldCBydCgpOiBudW1iZXIge1xuICAgIHJldHVybiBjb21wdXRlVGlkYWxSYWRpdXModGhpcy5jdXJyZW50Q2FzZS50cnVlTWFzc01pbGxpb25Tb2xhciwgdGhpcy5zdGFyKTtcbiAgfVxuXG4gIC8qKiBQZXJpY2VudGVyIChjbG9zZXN0IGFwcHJvYWNoKSBkaXN0YW5jZSBScCBpbiBzaW11bGF0aW9uIHVuaXRzICovXG4gIHB1YmxpYyBnZXQgcnAoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgoMC4wOCwgdGhpcy5hcHByb2FjaFJhdGlvICogdGhpcy5ydCk7XG4gIH1cblxuICAvKiogV2hldGhlciB0aGUgY3VycmVudCBhaW0gd2lsbCBzaHJlZCwgc3dhbGxvdywgb3Igc2FmZWx5IHNsaW5nc2hvdCAqL1xuICBwdWJsaWMgZ2V0UHJlZGljdGVkT3V0Y29tZSgpOiAnc3dhbGxvdycgfCAndGVhcicgfCAnc2FmZScge1xuICAgIGlmICh0aGlzLnJwIDw9IHRoaXMucnMgKiAxLjA0KSByZXR1cm4gJ3N3YWxsb3cnO1xuICAgIGlmICh0aGlzLnJwIDw9IHRoaXMucnQpIHJldHVybiAndGVhcic7XG4gICAgcmV0dXJuICdzYWZlJztcbiAgfVxuXG4gIHB1YmxpYyBsb2FkQ2FzZShjYXNlSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKE9CU0VSVkFUT1JZX0NBU0VTLmxlbmd0aCAtIDEsIGNhc2VJbmRleCkpO1xuICAgIHRoaXMuY3VycmVudENhc2UgPSBPQlNFUlZBVE9SWV9DQVNFU1tpZHhdO1xuICAgIHRoaXMuc3RhclR5cGVJZCA9IHRoaXMuY3VycmVudENhc2UuZGVmYXVsdFN0YXI7XG4gICAgdGhpcy5hcHByb2FjaFJhdGlvID0gdGhpcy5jdXJyZW50Q2FzZS5kZWZhdWx0QXBwcm9hY2hSYXRpbztcbiAgICB0aGlzLnJlc2V0UnVuKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U3RhclR5cGUoaWQ6IFN0YXJUeXBlSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3JlYWR5Jykge1xuICAgICAgdGhpcy5yZXNldFJ1bigpO1xuICAgIH1cbiAgICB0aGlzLnN0YXJUeXBlSWQgPSBpZDtcbiAgICB0aGlzLnBvc2l0aW9uU3RhckF0U3RhcnQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBcHByb2FjaFJhdGlvKHJhdGlvOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmFwcHJvYWNoUmF0aW8gPSBNYXRoLm1heCgwLjEyLCBNYXRoLm1pbigyLjQsIHJhdGlvKSk7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdyZWFkeScpIHtcbiAgICAgIHRoaXMucG9zaXRpb25TdGFyQXRTdGFydCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNldFJ1bigpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ3JlYWR5JztcbiAgICB0aGlzLnNpbU1vbnRocyA9IDA7XG4gICAgdGhpcy5zdGFyTnUgPSAtMi4yODtcbiAgICB0aGlzLnN0YXJTdHJldGNoID0gMTtcbiAgICB0aGlzLnN0YXJWaXNpYmxlID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXJUcmFpbCA9IFtdO1xuICAgIHRoaXMuZGVicmlzID0gW107XG4gICAgdGhpcy5saWdodEN1cnZlID0gW107XG4gICAgdGhpcy5jdXJyZW50Rmx1eCA9IDA7XG4gICAgdGhpcy5wZWFrRmx1eE9ic2VydmVkID0gMDtcbiAgICB0aGlzLnBlYWtNb250aE9ic2VydmVkID0gMDtcbiAgICB0aGlzLmZsYXJlSW50ZW5zaXR5ID0gMDtcbiAgICB0aGlzLnNob2NrRmxhc2ggPSAwO1xuICAgIHRoaXMuYmhSZXZlYWxlZCA9IDA7XG4gICAgdGhpcy5sYXN0U2FtcGxlZE1vbnRoID0gLTE7XG4gICAgdGhpcy50cmlnZ2VyZWRCb3VuZE5vdGUgPSBmYWxzZTtcbiAgICB0aGlzLnRyaWdnZXJlZFNob2NrTm90ZSA9IGZhbHNlO1xuICAgIHRoaXMudHJpZ2dlcmVkRGVjYXlOb3RlID0gZmFsc2U7XG4gICAgdGhpcy5wb3NpdGlvblN0YXJBdFN0YXJ0KCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25QaGFzZUNoYW5nZT8uKCdyZWFkeScpO1xuICB9XG5cbiAgLyoqIFNldHMgdXAgYW4gZXllLWNhdGNoaW5nIGxpdmUgYmFja2dyb3VuZCBUREUgZGVtbyBmb3IgdGhlIFRpdGxlIFNjcmVlbiAqL1xuICBwdWJsaWMgc3RhcnRUaXRsZURlbW8oKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkQ2FzZSgwKTtcbiAgICB0aGlzLnN0YXJUeXBlSWQgPSAnc3VuX2xpa2UnO1xuICAgIHRoaXMuYXBwcm9hY2hSYXRpbyA9IDAuNjI7XG4gICAgdGhpcy50aW1lV2FycCA9IDEuNjtcbiAgICB0aGlzLmxhdW5jaCgpO1xuICAgIC8vIEFkdmFuY2Ugc21vb3RobHkgdG8gcGVhayBmbGFyZSAofjEuNCBtb250aHMpIHNvIHRoZSBnb2xkZW4gcmliYm9uICYgY3lhbiBYLXJheSBmbGFyZSBzaGluZSB2aXZpZGx5XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDU7IGkrKykge1xuICAgICAgdGhpcy5zdGVwKDEgLyA2MCwgdHJ1ZSk7XG4gICAgfVxuICAgIC8vIFNsb3cgZ2VudGxlIG1vdGlvbiBvbiB0aGUgdGl0bGUgc2NyZWVuXG4gICAgdGhpcy50aW1lV2FycCA9IDAuMjU7XG4gIH1cblxuICAvKipcbiAgICogUGFyYWJvbGljIG9yYml0IGVxdWF0aW9uIHJvdGF0ZWQgc28gdGhlIHN0YXIgZW50ZXJzIGZyb20gdGhlIHVwcGVyLWxlZnQsXG4gICAqIHN3aW5ncyBjb3VudGVyY2xvY2t3aXNlIGFyb3VuZCB0aGUgYmxhY2sgaG9sZSBvbiB0aGUgcmlnaHQgKCtYID0gcGVyaWNlbnRlciksXG4gICAqIGFuZCBleGl0cyB0b3dhcmQgdGhlIGxvd2VyLWxlZnQuXG4gICAqL1xuICBwdWJsaWMgZ2V0UGFyYWJvbGFQb2ludChudTogbnVtYmVyLCBycFZhbDogbnVtYmVyID0gdGhpcy5ycCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgZGVub20gPSBNYXRoLm1heCgwLjEyLCAxICsgTWF0aC5jb3MobnUpKTtcbiAgICBjb25zdCByID0gKDIgKiBycFZhbCkgLyBkZW5vbTtcbiAgICAvLyBSb3RhdGUgYnkgLTIyIGRlZ3JlZXMgZm9yIGRyYW1hdGljIGNvbXBvc2l0aW9uXG4gICAgY29uc3Qgcm90ID0gLTAuMzg7XG4gICAgY29uc3QgdGhldGEgPSBudSArIHJvdDtcbiAgICByZXR1cm4ge1xuICAgICAgeDogciAqIE1hdGguY29zKHRoZXRhKSxcbiAgICAgIHk6IHIgKiBNYXRoLnNpbih0aGV0YSksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcG9zaXRpb25TdGFyQXRTdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJOdSA9IC0yLjI1O1xuICAgIGNvbnN0IHAgPSB0aGlzLmdldFBhcmFib2xhUG9pbnQodGhpcy5zdGFyTnUpO1xuICAgIHRoaXMuc3RhclggPSBwLng7XG4gICAgdGhpcy5zdGFyWSA9IHAueTtcbiAgICB0aGlzLnN0YXJBbmdsZSA9IE1hdGguYXRhbjIoLXAueSwgLXAueCk7XG4gICAgdGhpcy5zdGFyU3RyZXRjaCA9IDE7XG4gIH1cblxuICBwdWJsaWMgbGF1bmNoKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncmVhZHknKSB7XG4gICAgICB0aGlzLnJlc2V0UnVuKCk7XG4gICAgfVxuICAgIHRoaXMucGhhc2UgPSAnYXBwcm9hY2hpbmcnO1xuICAgIHRoaXMuc2ltTW9udGhzID0gMDtcbiAgICB0aGlzLnN0YXJOdSA9IC0yLjI1O1xuICAgIHRoaXMuc3RhclRyYWlsID0gW107XG4gICAgdGhpcy5hY3RpdmVCZXRhID0gTWF0aC5tYXgoMS4wLCB0aGlzLnJ0IC8gTWF0aC5tYXgoMC4wOCwgdGhpcy5ycCkpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uUGhhc2VDaGFuZ2U/LignYXBwcm9hY2hpbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKHJlYWxEdDogbnVtYmVyLCBzaWxlbnQgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgcmVhbER0KSk7XG4gICAgdGhpcy52aXN1YWxUaW1lICs9IGR0O1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdyZWFkeScpIHtcbiAgICAgIHRoaXMucG9zaXRpb25TdGFyQXRTdGFydCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRpbWVXYXJwIDw9IDApIHJldHVybjtcblxuICAgIGNvbnN0IGVmZkR0ID0gZHQgKiB0aGlzLnRpbWVXYXJwO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdhcHByb2FjaGluZycpIHtcbiAgICAgIHRoaXMuc3RlcEFwcHJvYWNoaW5nKGVmZkR0LCBzaWxlbnQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3NsaW5nc2hvdCcpIHtcbiAgICAgIHRoaXMuc3RlcFNsaW5nc2hvdChlZmZEdCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc3dhbGxvd2VkJykge1xuICAgICAgdGhpcy5zdGVwU3dhbGxvd2VkKGVmZkR0KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdzaHJlZGRpbmcnIHx8IHRoaXMucGhhc2UgPT09ICdmbGFyaW5nJykge1xuICAgICAgdGhpcy5zdGVwRGlzcnVwdGlvbihlZmZEdCwgc2lsZW50KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBBcHByb2FjaGluZyhlZmZEdDogbnVtYmVyLCBzaWxlbnQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICAvLyBBbmd1bGFyIHZlbG9jaXR5IGluY3JlYXNlcyBzdHJvbmdseSBuZWFyIHBlcmljZW50ZXIgKEtlcGxlcidzIDJuZCBMYXc6IGRudS9kdCB+IDEvcl4yKVxuICAgIGNvbnN0IHAwID0gdGhpcy5nZXRQYXJhYm9sYVBvaW50KHRoaXMuc3Rhck51KTtcbiAgICBjb25zdCByID0gTWF0aC5oeXBvdChwMC54LCBwMC55KTtcbiAgICBjb25zdCBvbWVnYSA9IE1hdGgubWluKDMuNCwgMS4wNSAvIE1hdGgubWF4KDAuMzIsIHIgKiByICogMC40MikpO1xuICAgIHRoaXMuc3Rhck51ICs9IG9tZWdhICogZWZmRHQgKiAwLjcyO1xuXG4gICAgY29uc3QgcCA9IHRoaXMuZ2V0UGFyYWJvbGFQb2ludCh0aGlzLnN0YXJOdSk7XG4gICAgdGhpcy5zdGFyWCA9IHAueDtcbiAgICB0aGlzLnN0YXJZID0gcC55O1xuICAgIHRoaXMuc3RhckFuZ2xlID0gTWF0aC5hdGFuMigtcC55LCAtcC54KTtcblxuICAgIHRoaXMuc3RhclRyYWlsLnB1c2goeyB4OiBwLngsIHk6IHAueSB9KTtcbiAgICBpZiAodGhpcy5zdGFyVHJhaWwubGVuZ3RoID4gNzApIHRoaXMuc3RhclRyYWlsLnNoaWZ0KCk7XG5cbiAgICAvLyBUaWRhbCBlbG9uZ2F0aW9uIGJ1aWxkcyBhcyBzdGFyIG5lYXJzIFRpZGFsIFJhZGl1c1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHAueCwgcC55KTtcbiAgICBjb25zdCB0aWRhbFJhdGlvID0gdGhpcy5ydCAvIE1hdGgubWF4KDAuMTUsIGRpc3QpO1xuICAgIHRoaXMuc3RhclN0cmV0Y2ggPSAxICsgTWF0aC5wb3coTWF0aC5tYXgoMCwgdGlkYWxSYXRpbyAtIDAuMzUpLCAyLjEpICogMS40NTtcblxuICAgIGNvbnN0IG91dGNvbWUgPSB0aGlzLmdldFByZWRpY3RlZE91dGNvbWUoKTtcblxuICAgIC8vIENoZWNrIEV2ZW50IEhvcml6b24gc3dhbGxvd1xuICAgIGlmIChvdXRjb21lID09PSAnc3dhbGxvdycgJiYgZGlzdCA8PSB0aGlzLnJzICogMS4xMikge1xuICAgICAgdGhpcy5waGFzZSA9ICdzd2FsbG93ZWQnO1xuICAgICAgdGhpcy5zdGFyVmlzaWJsZSA9IGZhbHNlO1xuICAgICAgdGhpcy5iaFJldmVhbGVkID0gMC43NTtcbiAgICAgIGlmICghc2lsZW50KSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGhhc2VDaGFuZ2U/Lignc3dhbGxvd2VkJyk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFRyaWdnZXI/LignaGlsbHNfbGltaXQnKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub2FzdD8uKCdTd2FsbG93ZWQgV2hvbGUhIENyb3NzZWQgaW5zaWRlIHRoZSBFdmVudCBIb3Jpem9uIFx1MjAxNCBubyBmbGFyZSBlc2NhcGVkLicpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFRyaWdnZXIgZGlzcnVwdGlvbiByaWdodCBhcyBzdGFyIGRpdmVzIGludG8gcGVyaWNlbnRlciBpbnNpZGUgUnRcbiAgICBpZiAob3V0Y29tZSA9PT0gJ3RlYXInICYmIHRoaXMuc3Rhck51ID49IC0wLjIyKSB7XG4gICAgICB0aGlzLnNwYXduRGVicmlzUmliYm9uKCk7XG4gICAgICB0aGlzLnBoYXNlID0gJ3NocmVkZGluZyc7XG4gICAgICB0aGlzLnN0YXJWaXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLnNpbU1vbnRocyA9IDAuMDI7XG4gICAgICBpZiAoIXNpbGVudCkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBoYXNlQ2hhbmdlPy4oJ3NocmVkZGluZycpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRvYXN0Py4oJ1RpZGFsIERpc3J1cHRpb24hIEdyYXZpdHkgaXMgdGVhcmluZyB0aGUgc3RhciBpbnRvIGEgZ29sZGVuIHJpYmJvbi4nKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTYWZlIHNsaW5nc2hvdCBwYXN0IHBlcmljZW50ZXJcbiAgICBpZiAob3V0Y29tZSA9PT0gJ3NhZmUnICYmIHRoaXMuc3Rhck51ID49IDAuMDUpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnc2xpbmdzaG90JztcbiAgICAgIGlmICghc2lsZW50KSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGhhc2VDaGFuZ2U/Lignc2xpbmdzaG90Jyk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9hc3Q/LignU2FmZSBTbGluZ3Nob3QhIFBhc3NlZCBvdXRzaWRlIHRoZSBUaWRhbCBSYWRpdXMgXHUyMDE0IGFpbSBjbG9zZXIgdG8gdHJpZ2dlciBhIGZsYXJlLicpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNsaW5nc2hvdChlZmZEdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcDAgPSB0aGlzLmdldFBhcmFib2xhUG9pbnQodGhpcy5zdGFyTnUpO1xuICAgIGNvbnN0IHIgPSBNYXRoLmh5cG90KHAwLngsIHAwLnkpO1xuICAgIGNvbnN0IG9tZWdhID0gTWF0aC5taW4oMy4wLCAxLjA1IC8gTWF0aC5tYXgoMC4zMiwgciAqIHIgKiAwLjQyKSk7XG4gICAgdGhpcy5zdGFyTnUgKz0gb21lZ2EgKiBlZmZEdCAqIDAuNzI7XG5cbiAgICBpZiAodGhpcy5zdGFyTnUgPiAyLjM4KSB7XG4gICAgICB0aGlzLnN0YXJWaXNpYmxlID0gZmFsc2U7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgcCA9IHRoaXMuZ2V0UGFyYWJvbGFQb2ludCh0aGlzLnN0YXJOdSk7XG4gICAgdGhpcy5zdGFyWCA9IHAueDtcbiAgICB0aGlzLnN0YXJZID0gcC55O1xuICAgIHRoaXMuc3RhckFuZ2xlID0gTWF0aC5hdGFuMigtcC55LCAtcC54KTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChwLngsIHAueSk7XG4gICAgdGhpcy5zdGFyU3RyZXRjaCA9IDEgKyBNYXRoLnBvdyhNYXRoLm1heCgwLCB0aGlzLnJ0IC8gTWF0aC5tYXgoMC4yLCBkaXN0KSAtIDAuNCksIDEuOCkgKiAwLjg7XG5cbiAgICB0aGlzLnN0YXJUcmFpbC5wdXNoKHsgeDogcC54LCB5OiBwLnkgfSk7XG4gICAgaWYgKHRoaXMuc3RhclRyYWlsLmxlbmd0aCA+IDg1KSB0aGlzLnN0YXJUcmFpbC5zaGlmdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU3dhbGxvd2VkKGVmZkR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJoUmV2ZWFsZWQgPSBNYXRoLm1heCgwLjMsIHRoaXMuYmhSZXZlYWxlZCAtIGVmZkR0ICogMC4wOCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRGVicmlzUmliYm9uKCk6IHZvaWQge1xuICAgIHRoaXMuZGVicmlzID0gW107XG4gICAgY29uc3QgYmFzZUFuZ2xlID0gTWF0aC5hdGFuMih0aGlzLnN0YXJZLCB0aGlzLnN0YXJYKTtcbiAgICBjb25zdCBycFZhbCA9IHRoaXMucnA7XG4gICAgY29uc3QgdEZiID0gY29tcHV0ZUZhbGxiYWNrTW9udGhzKHRoaXMuY3VycmVudENhc2UudHJ1ZU1hc3NNaWxsaW9uU29sYXIsIHRoaXMuc3Rhcik7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IERFQlJJU19DT1VOVDsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gaSAvIChERUJSSVNfQ09VTlQgLSAxKTsgLy8gMC4uMVxuICAgICAgY29uc3Qgc3RyZWFtRnJhYyA9IHUgKiAyIC0gMTsgLy8gLTEgKG1vc3QgYm91bmQpIHRvICsxIChtb3N0IHVuYm91bmQpXG4gICAgICBjb25zdCBib3VuZCA9IHN0cmVhbUZyYWMgPCAwO1xuXG4gICAgICAvLyBTbW9vdGggbW9ub3RvbmljIHBhcmFtZXRlcnMgYWxvbmcgc3RyZWFtRnJhYyBzbyB0aGUgZ29sZGVuIHJpYmJvbiBzcGxpbmUgaXMgc2lsa3ktc21vb3RoXG4gICAgICBjb25zdCBoYXNoID0gTWF0aC5zaW4oaSAqIDEyLjk4OTgpICogNDM3NTguNTQ1MztcbiAgICAgIGNvbnN0IGppdHRlciA9IChoYXNoIC0gTWF0aC5mbG9vcihoYXNoKSkgLSAwLjU7XG5cbiAgICAgIGNvbnN0IHNwcmVhZCA9IHN0cmVhbUZyYWMgKiAwLjE0O1xuICAgICAgY29uc3Qgc3RhcnRSID0gTWF0aC5tYXgodGhpcy5ycyAqIDEuMTUsIHJwVmFsICsgc3ByZWFkKTtcbiAgICAgIGNvbnN0IHN0YXJ0QW5nID0gYmFzZUFuZ2xlO1xuXG4gICAgICAvLyBCb3VuZCBwYXJ0aWNsZXMgcmV0dXJuIG9uIHN0YWdnZXJlZCBmYWxsYmFjayB0aW1lcyBzdGFydGluZyBhdCB0RmJcbiAgICAgIGNvbnN0IGJvdW5kUmFuayA9IGJvdW5kID8gTWF0aC5hYnMoc3RyZWFtRnJhYykgOiAwOyAvLyAxID0gbW9zdCB0aWdodGx5IGJvdW5kIChyZXR1cm5zIGZhc3Rlc3QhKVxuICAgICAgY29uc3QgcGFydGljbGVGYWxsYmFjayA9IGJvdW5kXG4gICAgICAgID8gdEZiICogKDAuNDIgKyAoMSAtIGJvdW5kUmFuaykgKiAyLjQpXG4gICAgICAgIDogOTk5O1xuXG4gICAgICAvLyBCb3VuZCBlbGxpcHRpY2FsIGxvb3AgYXBvY2VudGVyIHNjYWxlcyBzbW9vdGhseSB3aXRoIGhvdyBsb29zZWx5IGJvdW5kIGl0IGlzXG4gICAgICBjb25zdCBsb29wQXBvY2VudGVyID0gYm91bmRcbiAgICAgICAgPyBNYXRoLm1heChycFZhbCAqIDIuMSwgdGhpcy5ydCAqICgxLjcgKyAoMSAtIGJvdW5kUmFuaykgKiAyLjEpKVxuICAgICAgICA6IDEwO1xuXG4gICAgICBjb25zdCBkaXNrUmFkaXVzID1cbiAgICAgICAgdGhpcy5ycyAqIDEuNTUgK1xuICAgICAgICAoMC4yMiArICgxIC0gYm91bmRSYW5rKSAqIDAuODggKyBqaXR0ZXIgKiAwLjA4KSAqIE1hdGgubWF4KDAuMzIsIHRoaXMucnQgKiAwLjU4KTtcblxuICAgICAgdGhpcy5kZWJyaXMucHVzaCh7XG4gICAgICAgIGlkOiBpLFxuICAgICAgICBzdHJlYW1GcmFjLFxuICAgICAgICBib3VuZCxcbiAgICAgICAgeDogc3RhcnRSICogTWF0aC5jb3Moc3RhcnRBbmcpLFxuICAgICAgICB5OiBzdGFydFIgKiBNYXRoLnNpbihzdGFydEFuZyksXG4gICAgICAgIGFuZ2xlOiBzdGFydEFuZyxcbiAgICAgICAgcmFkaXVzOiBzdGFydFIsXG4gICAgICAgIGFuZ3VsYXJTcGVlZDogMS41NSArICgxIC0gTWF0aC5hYnMoc3RyZWFtRnJhYykpICogMC43LFxuICAgICAgICBlY2NlbnRyaWNpdHk6IDAuNzIgKyAoMSAtIGJvdW5kUmFuaykgKiAwLjIsXG4gICAgICAgIHNlbWlNYWpvcjogbG9vcEFwb2NlbnRlciAqIDAuNTUsXG4gICAgICAgIGVzY2FwZUFuZ2xlOiBiYXNlQW5nbGUgKyAwLjUyICsgc3RyZWFtRnJhYyAqIDAuNjIsXG4gICAgICAgIGVzY2FwZVNwZWVkOiAwLjI0ICsgTWF0aC5tYXgoMCwgc3RyZWFtRnJhYykgKiAwLjUyLFxuICAgICAgICBmYWxsYmFja01vbnRoczogcGFydGljbGVGYWxsYmFjayxcbiAgICAgICAgaW5EaXNrOiBmYWxzZSxcbiAgICAgICAgZGlza1JhZGl1cyxcbiAgICAgICAgZGlza0FuZ2xlOiBzdGFydEFuZyArIGppdHRlciAqIDAuNCxcbiAgICAgICAgZGlza1NwZWVkOiAyLjMgLyBNYXRoLnBvdyhNYXRoLm1heCgwLjI4LCBkaXNrUmFkaXVzKSwgMS4xNSksXG4gICAgICAgIGhlYXQ6IDAsXG4gICAgICAgIHNpemU6IDEuNiArICgxIC0gTWF0aC5hYnMoc3RyZWFtRnJhYykpICogMi4yLFxuICAgICAgICBhbHBoYTogMC45NSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcERpc3J1cHRpb24oZWZmRHQ6IG51bWJlciwgc2lsZW50OiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gQWR2YW5jZSBzaW11bGF0aW9uIG1vbnRocyBzbW9vdGhseSAoMSByZWFsIHNlY29uZCBhdCAxeCA9IDAuNTUgbW9udGhzKVxuICAgIGNvbnN0IG1vbnRoc0RlbHRhID0gZWZmRHQgKiAwLjU1O1xuICAgIGlmICh0aGlzLnNpbU1vbnRocyA8IE1BWF9PQlNFUlZFX01PTlRIUykge1xuICAgICAgdGhpcy5zaW1Nb250aHMgPSBNYXRoLm1pbihNQVhfT0JTRVJWRV9NT05USFMsIHRoaXMuc2ltTW9udGhzICsgbW9udGhzRGVsdGEpO1xuICAgIH1cblxuICAgIGNvbnN0IHRGYiA9IGNvbXB1dGVGYWxsYmFja01vbnRocyh0aGlzLmN1cnJlbnRDYXNlLnRydWVNYXNzTWlsbGlvblNvbGFyLCB0aGlzLnN0YXIpO1xuICAgIGNvbnN0IGZsdXggPSBldmFsdWF0ZVRkZUZsdXgoXG4gICAgICB0aGlzLnNpbU1vbnRocyxcbiAgICAgIHRoaXMuY3VycmVudENhc2UudHJ1ZU1hc3NNaWxsaW9uU29sYXIsXG4gICAgICB0aGlzLnN0YXIsXG4gICAgICB0aGlzLmFjdGl2ZUJldGFcbiAgICApO1xuICAgIHRoaXMuY3VycmVudEZsdXggPSBmbHV4O1xuXG4gICAgaWYgKGZsdXggPiB0aGlzLnBlYWtGbHV4T2JzZXJ2ZWQpIHtcbiAgICAgIHRoaXMucGVha0ZsdXhPYnNlcnZlZCA9IGZsdXg7XG4gICAgICB0aGlzLnBlYWtNb250aE9ic2VydmVkID0gdGhpcy5zaW1Nb250aHM7XG4gICAgfVxuXG4gICAgLy8gUGVyY2VwdHVhbCB2aXN1YWwgZmxhcmUgaW50ZW5zaXR5IChnYW1tYS1ib29zdGVkIHNvIGFjY3JldGlvbiBkaXNrICYgWC1yYXkgZ2xvdyBzdGF5IGRyYW1hdGljIGR1cmluZyBkZWNheSlcbiAgICBjb25zdCBtYXhSZWYgPSBjb21wdXRlUGVha0ZsdXgodGhpcy5jdXJyZW50Q2FzZS50cnVlTWFzc01pbGxpb25Tb2xhciwgdGhpcy5zdGFyLCB0aGlzLmFjdGl2ZUJldGEpO1xuICAgIGNvbnN0IGxpbmVhclJhdGlvID0gTWF0aC5taW4oMSwgZmx1eCAvIE1hdGgubWF4KDEsIG1heFJlZikpO1xuICAgIGNvbnN0IHRhcmdldEludGVuc2l0eSA9IE1hdGgubWluKDEsIE1hdGgucG93KGxpbmVhclJhdGlvLCAwLjU1KSk7XG4gICAgdGhpcy5mbGFyZUludGVuc2l0eSArPSAodGFyZ2V0SW50ZW5zaXR5IC0gdGhpcy5mbGFyZUludGVuc2l0eSkgKiBNYXRoLm1pbigxLCBlZmZEdCAqIDQuNSk7XG5cbiAgICAvLyBSZXZlYWwgdGhlIGJsYWNrIGhvbGUgc2lsaG91ZXR0ZSAmIHBob3RvbiByaW5nIGFzIGZsYXJlIGlnbml0ZXNcbiAgICBpZiAodGhpcy5zaW1Nb250aHMgPiB0RmIgKiAwLjMpIHtcbiAgICAgIHRoaXMuYmhSZXZlYWxlZCA9IE1hdGgubWluKDEsIHRoaXMuYmhSZXZlYWxlZCArIGVmZkR0ICogMC40NSk7XG4gICAgfVxuXG4gICAgLy8gVHJpZ2dlciBlZHVjYXRpb25hbCBjb25jZXB0cyBhdCB0aGUgZXhhY3QgcmlnaHQgbW9tZW50cyFcbiAgICBpZiAoIXNpbGVudCkge1xuICAgICAgaWYgKCF0aGlzLnRyaWdnZXJlZEJvdW5kTm90ZSAmJiB0aGlzLnNpbU1vbnRocyA+PSB0RmIgKiAwLjI1KSB7XG4gICAgICAgIHRoaXMudHJpZ2dlcmVkQm91bmROb3RlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Db25jZXB0VHJpZ2dlcj8uKCd1bmJvdW5kX2JvdW5kJyk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3NocmVkZGluZycgJiYgdGhpcy5zaW1Nb250aHMgPj0gdEZiICogMC41Mikge1xuICAgICAgICB0aGlzLnBoYXNlID0gJ2ZsYXJpbmcnO1xuICAgICAgICB0aGlzLnNob2NrRmxhc2ggPSAxLjA7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGhhc2VDaGFuZ2U/LignZmxhcmluZycpO1xuICAgICAgICBpZiAoIXRoaXMudHJpZ2dlcmVkU2hvY2tOb3RlKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyZWRTaG9ja05vdGUgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFRyaWdnZXI/Lignc2VsZl9pbnRlcnNlY3Rpb24nKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRvYXN0Py4oJ1VWL1gtUmF5IEZsYXJlIElnbml0ZWQhIEJvdW5kIGRlYnJpcyBjb2xsaWRlZCB0byBmb3JtIGEgZ2xvd2luZyBhY2NyZXRpb24gZGlzay4nKTtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy50cmlnZ2VyZWREZWNheU5vdGUgJiYgdGhpcy5zaW1Nb250aHMgPj0gdEZiICogMS44NSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJlZERlY2F5Tm90ZSA9IHRydWU7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFRyaWdnZXI/LigndDUzX2RlY2F5Jyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc2hyZWRkaW5nJyAmJiB0aGlzLnNpbU1vbnRocyA+PSB0RmIgKiAwLjUyKSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ2ZsYXJpbmcnO1xuICAgICAgdGhpcy5zaG9ja0ZsYXNoID0gMS4wO1xuICAgIH1cblxuICAgIHRoaXMuc2hvY2tGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMuc2hvY2tGbGFzaCAtIGVmZkR0ICogMC42NSk7XG5cbiAgICAvLyBTYW1wbGUgdGVsZXNjb3BlIGxpZ2h0IGN1cnZlIHBvaW50cyBldmVyeSB+MC4yMiBtb250aHNcbiAgICBpZiAodGhpcy5zaW1Nb250aHMgLSB0aGlzLmxhc3RTYW1wbGVkTW9udGggPj0gMC4yMiB8fCB0aGlzLmxpZ2h0Q3VydmUubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLmxhc3RTYW1wbGVkTW9udGggPSB0aGlzLnNpbU1vbnRocztcbiAgICAgIC8vIFN1YnRsZSBkZXRlcm1pbmlzdGljIHRlbGVzY29wZSBzY2F0dGVyICh+Mi41JSlcbiAgICAgIGNvbnN0IG5vaXNlV2F2ZSA9IE1hdGguc2luKHRoaXMuc2ltTW9udGhzICogMTkuNyArIHRoaXMuY3VycmVudENhc2UuaW5kZXggKiAzLjEpICogMC4wMjU7XG4gICAgICBjb25zdCBvYnNlcnZlZEZsdXggPSBNYXRoLm1heCgwLjA1LCBmbHV4ICogKDEgKyBub2lzZVdhdmUpKTtcbiAgICAgIHRoaXMubGlnaHRDdXJ2ZS5wdXNoKHtcbiAgICAgICAgbW9udGg6IHRoaXMuc2ltTW9udGhzLFxuICAgICAgICBmbHV4LFxuICAgICAgICBvYnNlcnZlZEZsdXgsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZ29sZGVuIGRlYnJpcyByaWJib24gJiBzcGlyYWwgYWNjcmV0aW9uIGRpc2sgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmRlYnJpcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuZGVicmlzW2ldO1xuICAgICAgaWYgKCFwLmJvdW5kKSB7XG4gICAgICAgIC8vIFVuYm91bmQgaGFsZiBzd2luZ3Mgb3V0d2FyZCBhbG9uZyBhIHN3ZWVwaW5nIGh5cGVyYm9saWMgZ29sZGVuIHRhaWxcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuc2ltTW9udGhzO1xuICAgICAgICBjb25zdCBzd2VlcCA9IE1hdGgubWluKDIuMiwgdCAqIDAuNDIpO1xuICAgICAgICBjb25zdCBhbmcgPSBwLmVzY2FwZUFuZ2xlICsgc3dlZXAgKiAoMC40NSAtIHAuc3RyZWFtRnJhYyAqIDAuMTYpO1xuICAgICAgICBjb25zdCByYWQgPSB0aGlzLnJwICsgdCAqIHAuZXNjYXBlU3BlZWQgKiAoMS4yNSArIHAuc3RyZWFtRnJhYyAqIDAuNDUpO1xuICAgICAgICBwLnggPSByYWQgKiBNYXRoLmNvcyhhbmcpO1xuICAgICAgICBwLnkgPSByYWQgKiBNYXRoLnNpbihhbmcpO1xuICAgICAgICBwLmhlYXQgPSBNYXRoLm1heCgwLCAwLjI1IC0gdCAqIDAuMDQpO1xuICAgICAgICBwLmFscGhhID0gTWF0aC5tYXgoMC4xNCwgMC45NiAtIHQgKiAwLjA1NSk7XG4gICAgICB9IGVsc2UgaWYgKCFwLmluRGlzaykge1xuICAgICAgICAvLyBCb3VuZCBoYWxmIHdoaXBzIG91dCBpbnRvIGFuIGVsbGlwdGljYWwgbG9vcCwgdGhlbiBmYWxscyBiYWNrIGFuZCBzbGFtcyBpbnRvIHRoZSBkaXNrIVxuICAgICAgICBjb25zdCBmcmFjID0gTWF0aC5taW4oMSwgdGhpcy5zaW1Nb250aHMgLyBNYXRoLm1heCgwLjI1LCBwLmZhbGxiYWNrTW9udGhzKSk7XG4gICAgICAgIC8vIEVsbGlwdGljYWwgYXJjIGZyb20gcGVyaWNlbnRlciAtPiBhcG9jZW50ZXIgLT4gYmFjayB0byBzZWxmLWludGVyc2VjdGlvbiBzaG9ja1xuICAgICAgICBjb25zdCBsb29wQW5nbGUgPSBwLmFuZ2xlICsgZnJhYyAqIE1hdGguUEkgKiAyLjE1O1xuICAgICAgICBjb25zdCBsb29wUiA9XG4gICAgICAgICAgdGhpcy5ycCArXG4gICAgICAgICAgTWF0aC5zaW4oZnJhYyAqIE1hdGguUEkpICogcC5zZW1pTWFqb3IgKiAxLjQ1O1xuICAgICAgICBwLnggPSBsb29wUiAqIE1hdGguY29zKGxvb3BBbmdsZSk7XG4gICAgICAgIHAueSA9IGxvb3BSICogTWF0aC5zaW4obG9vcEFuZ2xlKTtcbiAgICAgICAgcC5oZWF0ID0gZnJhYyA+IDAuNzggPyAoZnJhYyAtIDAuNzgpIC8gMC4yMiA6IDAuMTI7XG4gICAgICAgIHAuYWxwaGEgPSAwLjk1O1xuXG4gICAgICAgIGlmIChmcmFjID49IDEpIHtcbiAgICAgICAgICBwLmluRGlzayA9IHRydWU7XG4gICAgICAgICAgcC5kaXNrQW5nbGUgPSBNYXRoLmF0YW4yKHAueSwgcC54KTtcbiAgICAgICAgICBwLmhlYXQgPSAxLjA7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFN3aXJsaW5nIHJlbGF0aXZpc3RpYyBzcGlyYWwgYWNjcmV0aW9uIGRpc2tcbiAgICAgICAgcC5kaXNrQW5nbGUgKz0gcC5kaXNrU3BlZWQgKiBlZmZEdCAqIDAuODU7XG4gICAgICAgIC8vIFNsb3dseSBzcGlyYWwgaW53YXJkIGFzIGFjY3JldGlvbiBkcmFpbnMgb3ZlciBtb250aHNcbiAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWF4KHRoaXMucnMgKiAxLjQsIHAuZGlza1JhZGl1cyAqICgxIC0gMC4wMTIgKiBNYXRoLm1pbigxMCwgdGhpcy5zaW1Nb250aHMpKSk7XG4gICAgICAgIHAucmFkaXVzICs9ICh0YXJnZXRSIC0gcC5yYWRpdXMpICogTWF0aC5taW4oMSwgZWZmRHQgKiAyLjUpO1xuICAgICAgICBwLnggPSBwLnJhZGl1cyAqIE1hdGguY29zKHAuZGlza0FuZ2xlKTtcbiAgICAgICAgcC55ID0gcC5yYWRpdXMgKiBNYXRoLnNpbihwLmRpc2tBbmdsZSk7XG4gICAgICAgIC8vIEhlYXQgZ2xvd3MgZWxlY3RyaWMgY3lhbi93aGl0ZSBuZWFyIHBlYWsgZmxhcmUsIGNvb2xzIHRvIHdhcm0gZ29sZC9hbWJlciBkdXJpbmcgdF4tNS8zIGRlY2F5XG4gICAgICAgIHAuaGVhdCA9IE1hdGgubWF4KDAuMTgsIHRoaXMuZmxhcmVJbnRlbnNpdHkgKiAwLjk1KTtcbiAgICAgICAgcC5hbHBoYSA9IDAuNTUgKyB0aGlzLmZsYXJlSW50ZW5zaXR5ICogMC40MjtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBTb3VuZEVuZ2luZSB9IGZyb20gJy4uL2F1ZGlvL3NvdW5kRW5naW5lJztcbmltcG9ydCB7XG4gIGNvbXB1dGVNb2RlbEZpdFBlcmNlbnQsXG4gIENPTkNFUFRfTk9URVMsXG4gIEdMT1NTQVJZX0VOVFJJRVMsXG4gIE9CU0VSVkFUT1JZX0NBU0VTLFxuICBTVEFSX1RZUEVTLFxuICBUVVRPUklBTF9TVEVQUyxcbn0gZnJvbSAnLi4vZGF0YS9jYXNlcyc7XG5pbXBvcnQgeyBPYnNlcnZhdG9yeVJlbmRlcmVyIH0gZnJvbSAnLi4vcmVuZGVyL29ic2VydmF0b3J5UmVuZGVyZXInO1xuaW1wb3J0IHsgVGRlU2ltdWxhdGlvbiB9IGZyb20gJy4uL3NpbS90ZGVTaW11bGF0aW9uJztcbmltcG9ydCB7IENvbmNlcHRJZCwgU2F2ZURhdGEsIFNpbVBoYXNlLCBTdGFyVHlwZUlkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZEhvb2tzIHtcbiAgb25TdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gIG9uU2F2ZVJlcXVlc3RlZDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNpbTogVGRlU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSByZW5kZXJlcjogT2JzZXJ2YXRvcnlSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzb3VuZDogU291bmRFbmdpbmU7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhO1xuICBwcml2YXRlIGhvb2tzOiBIdWRIb29rcztcblxuICBwdWJsaWMgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHB1YmxpYyBlc3RpbWF0ZWRNYXNzID0gNi4wO1xuICBwdWJsaWMgY3VycmVudEZpdFBlcmNlbnQgPSAwO1xuICBwdWJsaWMgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHVibGljIGFjdGl2ZU1vYmlsZVRhYjogJ2NvbnRyb2xzJyB8ICdhbmFseXNpcycgPSAnY29udHJvbHMnO1xuXG4gIHByaXZhdGUgY29uY2VwdFF1ZXVlOiBDb25jZXB0SWRbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZUNvbmNlcHQ6IENvbmNlcHRJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRvYXN0VGltZXIgPSAwO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdPcmJpdCA9IGZhbHNlO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5DYXNlQ3ljbGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQ2FzZU51bTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDYXNlTmFtZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTb2x2ZWRDb3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDYXNlTWVudTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5HbG9zc2FyeTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE11dGVJY29uOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE11dGVMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdXRvcmlhbEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdXRvcmlhbEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR1dG9yaWFsVGV4dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5UdXRvcmlhbFNraXA6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsRXZlbnRUb2FzdDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFRhYkNvbnRyb2xzOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRhYkFuYWx5c2lzOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRhYkFuYWx5c2lzRG90OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFBhbmVsQ29udHJvbHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUGFuZWxBbmFseXNpczogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFNpbVRpbWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3RhclJlYWRvdXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3RhckJ1dHRvbnM6IE5vZGVMaXN0T2Y8SFRNTEJ1dHRvbkVsZW1lbnQ+O1xuICBwcml2YXRlIGVsU2xpZGVyQXBwcm9hY2g6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxBcHByb2FjaFJlYWRvdXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQXBwcm9hY2hIaW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkxhdW5jaDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5SZXNldDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxXYXJwQnV0dG9uczogTm9kZUxpc3RPZjxIVE1MQnV0dG9uRWxlbWVudD47XG5cbiAgcHJpdmF0ZSBlbEZsYXJlQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTWV0cmljUGVhazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNZXRyaWNGaXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2xpZGVyTWFzczogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbE1hc3NSZWFkb3V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEVzdGltYXRvclRpcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5TdWJtaXRNYXNzOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsQ29uY2VwdE1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0Qm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5Db25jZXB0T2s6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxWaWN0b3J5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVmljdG9yeVRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZpY3RvcnlFc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVmljdG9yeVRydWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVmljdG9yeUFjYzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxWaWN0b3J5U3VtbWFyeTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5WaWN0b3J5U3RheTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5WaWN0b3J5TmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbEdsb3NzYXJ5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsR2xvc3NhcnlMaXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkdsb3NzYXJ5Q2xvc2U6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHNpbTogVGRlU2ltdWxhdGlvbixcbiAgICByZW5kZXJlcjogT2JzZXJ2YXRvcnlSZW5kZXJlcixcbiAgICBzb3VuZDogU291bmRFbmdpbmUsXG4gICAgc2F2ZURhdGE6IFNhdmVEYXRhLFxuICAgIGhvb2tzOiBIdWRIb29rc1xuICApIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLnJlbmRlcmVyID0gcmVuZGVyZXI7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuICAgIHRoaXMuc2F2ZURhdGEgPSBzYXZlRGF0YTtcbiAgICB0aGlzLmhvb2tzID0gaG9va3M7XG5cbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5ID0gdGhpcy5tdXN0R2V0KCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5lbEh1ZCA9IHRoaXMubXVzdEdldCgnaHVkJyk7XG4gICAgdGhpcy5lbEJ0blN0YXJ0ID0gdGhpcy5tdXN0R2V0KCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmVsQnRuQ2FzZUN5Y2xlID0gdGhpcy5tdXN0R2V0KCdidG4tY2FzZS1jeWNsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxDYXNlTnVtID0gdGhpcy5tdXN0R2V0KCdodWQtY2FzZS1udW0nKTtcbiAgICB0aGlzLmVsQ2FzZU5hbWUgPSB0aGlzLm11c3RHZXQoJ2h1ZC1jYXNlLW5hbWUnKTtcbiAgICB0aGlzLmVsU29sdmVkQ291bnQgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zb2x2ZWQtY291bnQnKTtcbiAgICB0aGlzLmVsQ2FzZU1lbnUgPSB0aGlzLm11c3RHZXQoJ2Nhc2UtbWVudScpO1xuICAgIHRoaXMuZWxCdG5HbG9zc2FyeSA9IHRoaXMubXVzdEdldCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbEJ0bk11dGUgPSB0aGlzLm11c3RHZXQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbE11dGVJY29uID0gdGhpcy5tdXN0R2V0KCdtdXRlLWljb24nKTtcbiAgICB0aGlzLmVsTXV0ZUxhYmVsID0gdGhpcy5tdXN0R2V0KCdtdXRlLWxhYmVsJyk7XG4gICAgdGhpcy5lbFR1dG9yaWFsQmFubmVyID0gdGhpcy5tdXN0R2V0KCd0dXRvcmlhbC1iYW5uZXInKTtcbiAgICB0aGlzLmVsVHV0b3JpYWxCYWRnZSA9IHRoaXMubXVzdEdldCgndHV0b3JpYWwtc3RlcC1iYWRnZScpO1xuICAgIHRoaXMuZWxUdXRvcmlhbFRleHQgPSB0aGlzLm11c3RHZXQoJ3R1dG9yaWFsLXRleHQnKTtcbiAgICB0aGlzLmVsQnRuVHV0b3JpYWxTa2lwID0gdGhpcy5tdXN0R2V0KCdidG4tdHV0b3JpYWwtc2tpcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxFdmVudFRvYXN0ID0gdGhpcy5tdXN0R2V0KCdldmVudC10b2FzdCcpO1xuXG4gICAgdGhpcy5lbFRhYkNvbnRyb2xzID0gdGhpcy5tdXN0R2V0KCd0YWItY29udHJvbHMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmVsVGFiQW5hbHlzaXMgPSB0aGlzLm11c3RHZXQoJ3RhYi1hbmFseXNpcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxUYWJBbmFseXNpc0RvdCA9IHRoaXMubXVzdEdldCgndGFiLWFuYWx5c2lzLWRvdCcpO1xuICAgIHRoaXMuZWxQYW5lbENvbnRyb2xzID0gdGhpcy5tdXN0R2V0KCdwYW5lbC1jb250cm9scycpO1xuICAgIHRoaXMuZWxQYW5lbEFuYWx5c2lzID0gdGhpcy5tdXN0R2V0KCdwYW5lbC1hbmFseXNpcycpO1xuXG4gICAgdGhpcy5lbFNpbVRpbWUgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zaW0tdGltZScpO1xuICAgIHRoaXMuZWxTdGFyUmVhZG91dCA9IHRoaXMubXVzdEdldCgnc3Rhci1zdGF0cy1yZWFkb3V0Jyk7XG4gICAgdGhpcy5lbFN0YXJCdXR0b25zID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnI3N0YXItdHlwZS1ncm91cCAuc3Rhci1idG4nKTtcbiAgICB0aGlzLmVsU2xpZGVyQXBwcm9hY2ggPSB0aGlzLm11c3RHZXQoJ3NsaWRlci1hcHByb2FjaCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5lbEFwcHJvYWNoUmVhZG91dCA9IHRoaXMubXVzdEdldCgnYXBwcm9hY2gtcmVhZG91dCcpO1xuICAgIHRoaXMuZWxBcHByb2FjaEhpbnQgPSB0aGlzLm11c3RHZXQoJ2FwcHJvYWNoLXpvbmUtaGludCcpO1xuICAgIHRoaXMuZWxCdG5MYXVuY2ggPSB0aGlzLm11c3RHZXQoJ2J0bi1sYXVuY2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmVsQnRuUmVzZXQgPSB0aGlzLm11c3RHZXQoJ2J0bi1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxXYXJwQnV0dG9ucyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy53YXJwLWJ0bicpO1xuXG4gICAgdGhpcy5lbEZsYXJlQmFkZ2UgPSB0aGlzLm11c3RHZXQoJ2ZsYXJlLXN0YXR1cy1iYWRnZScpO1xuICAgIHRoaXMuZWxNZXRyaWNQZWFrID0gdGhpcy5tdXN0R2V0KCdtZXRyaWMtcGVhaycpO1xuICAgIHRoaXMuZWxNZXRyaWNGaXQgPSB0aGlzLm11c3RHZXQoJ21ldHJpYy1maXQnKTtcbiAgICB0aGlzLmVsU2xpZGVyTWFzcyA9IHRoaXMubXVzdEdldCgnc2xpZGVyLW1hc3MnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuZWxNYXNzUmVhZG91dCA9IHRoaXMubXVzdEdldCgnbWFzcy1lc3RpbWF0ZS1yZWFkb3V0Jyk7XG4gICAgdGhpcy5lbEVzdGltYXRvclRpcCA9IHRoaXMubXVzdEdldCgnZXN0aW1hdG9yLXRpcCcpO1xuICAgIHRoaXMuZWxCdG5TdWJtaXRNYXNzID0gdGhpcy5tdXN0R2V0KCdidG4tc3VibWl0LW1hc3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwgPSB0aGlzLm11c3RHZXQoJ2NvbmNlcHQtbW9kYWwnKTtcbiAgICB0aGlzLmVsQ29uY2VwdFRpdGxlID0gdGhpcy5tdXN0R2V0KCdjb25jZXB0LXRpdGxlJyk7XG4gICAgdGhpcy5lbENvbmNlcHRCb2R5ID0gdGhpcy5tdXN0R2V0KCdjb25jZXB0LWJvZHknKTtcbiAgICB0aGlzLmVsQnRuQ29uY2VwdE9rID0gdGhpcy5tdXN0R2V0KCdidG4tY29uY2VwdC1vaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5lbFZpY3RvcnlNb2RhbCA9IHRoaXMubXVzdEdldCgndmljdG9yeS1tb2RhbCcpO1xuICAgIHRoaXMuZWxWaWN0b3J5VGl0bGUgPSB0aGlzLm11c3RHZXQoJ3ZpY3RvcnktdGl0bGUnKTtcbiAgICB0aGlzLmVsVmljdG9yeUVzdCA9IHRoaXMubXVzdEdldCgndmljdG9yeS1lc3QnKTtcbiAgICB0aGlzLmVsVmljdG9yeVRydWUgPSB0aGlzLm11c3RHZXQoJ3ZpY3RvcnktdHJ1ZScpO1xuICAgIHRoaXMuZWxWaWN0b3J5QWNjID0gdGhpcy5tdXN0R2V0KCd2aWN0b3J5LWFjYycpO1xuICAgIHRoaXMuZWxWaWN0b3J5U3VtbWFyeSA9IHRoaXMubXVzdEdldCgndmljdG9yeS1zdW1tYXJ5Jyk7XG4gICAgdGhpcy5lbEJ0blZpY3RvcnlTdGF5ID0gdGhpcy5tdXN0R2V0KCdidG4tdmljdG9yeS1zdGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbEJ0blZpY3RvcnlOZXh0ID0gdGhpcy5tdXN0R2V0KCdidG4tdmljdG9yeS1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmVsR2xvc3NhcnlNb2RhbCA9IHRoaXMubXVzdEdldCgnZ2xvc3NhcnktbW9kYWwnKTtcbiAgICB0aGlzLmVsR2xvc3NhcnlMaXN0ID0gdGhpcy5tdXN0R2V0KCdnbG9zc2FyeS1saXN0Jyk7XG4gICAgdGhpcy5lbEJ0bkdsb3NzYXJ5Q2xvc2UgPSB0aGlzLm11c3RHZXQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5wb3B1bGF0ZUdsb3NzYXJ5KCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlVWkoKTtcbiAgICB0aGlzLnVwZGF0ZU1vYmlsZVRhYlVpKCk7XG4gIH1cblxuICBwcml2YXRlIG11c3RHZXQoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgSFVEIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIGVsO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZWxHbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBHTE9TU0FSWV9FTlRSSUVTKSB7XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcblxuICAgICAgY29uc3QgdGVybSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGVybS5jbGFzc05hbWUgPSAnZ2xvc3NhcnktdGVybSc7XG4gICAgICB0ZXJtLnRleHRDb250ZW50ID0gZW50cnkudGVybTtcblxuICAgICAgY29uc3QgZGVmID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBkZWYuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWRlZic7XG4gICAgICBkZWYudGV4dENvbnRlbnQgPSBlbnRyeS5kZWZpbml0aW9uO1xuXG4gICAgICBpdGVtLmFwcGVuZENoaWxkKHRlcm0pO1xuICAgICAgaXRlbS5hcHBlbmRDaGlsZChkZWYpO1xuICAgICAgdGhpcy5lbEdsb3NzYXJ5TGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gU3RhcnQgYnV0dG9uIChhbmQgdGFwcGluZyB0aXRsZSBiYWNrZHJvcClcbiAgICB0aGlzLmVsQnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5lbnRlck9ic2VydmF0b3J5KCk7XG4gICAgfSk7XG5cbiAgICAvLyBDYXNlIHNlbGVjdG9yIG1lbnVcbiAgICB0aGlzLmVsQnRuQ2FzZUN5Y2xlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5yZWJ1aWxkQ2FzZU1lbnUoKTtcbiAgICAgIHRoaXMuZWxDYXNlTWVudS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbENhc2VNZW51LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvc3NhcnlcbiAgICB0aGlzLmVsQnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5lbEdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgdGhpcy5lbEJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5lbEdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgdGhpcy5lbEdsb3NzYXJ5TW9kYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLmVsR2xvc3NhcnlNb2RhbCkge1xuICAgICAgICB0aGlzLmVsR2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIE11dGVcbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlVWkoKTtcbiAgICB9KTtcblxuICAgIC8vIFR1dG9yaWFsIFNraXBcbiAgICB0aGlzLmVsQnRuVHV0b3JpYWxTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2F2ZURhdGEudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICAgIHRoaXMuZWxUdXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaG9va3Mub25TYXZlUmVxdWVzdGVkKCk7XG4gICAgfSk7XG5cbiAgICAvLyBNb2JpbGUgVGFic1xuICAgIHRoaXMuZWxUYWJDb250cm9scy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmFjdGl2ZU1vYmlsZVRhYiA9ICdjb250cm9scyc7XG4gICAgICB0aGlzLnVwZGF0ZU1vYmlsZVRhYlVpKCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbFRhYkFuYWx5c2lzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYWN0aXZlTW9iaWxlVGFiID0gJ2FuYWx5c2lzJztcbiAgICAgIHRoaXMuZWxUYWJBbmFseXNpc0RvdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudXBkYXRlTW9iaWxlVGFiVWkoKTtcbiAgICB9KTtcblxuICAgIC8vIFN0YXIgVHlwZSBTZWxlY3RvclxuICAgIHRoaXMuZWxTdGFyQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgc3RhcklkID0gYnRuLmRhdGFzZXQuc3RhciBhcyBTdGFyVHlwZUlkO1xuICAgICAgICBpZiAoIXN0YXJJZCB8fCAhU1RBUl9UWVBFU1tzdGFySWRdKSByZXR1cm47XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuc2ltLnNldFN0YXJUeXBlKHN0YXJJZCk7XG4gICAgICAgIHRoaXMuc3luY0NvbnRyb2xzRnJvbVNpbSgpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBBcHByb2FjaCBTbGlkZXJcbiAgICB0aGlzLmVsU2xpZGVyQXBwcm9hY2guYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBwYXJzZUZsb2F0KHRoaXMuZWxTbGlkZXJBcHByb2FjaC52YWx1ZSk7XG4gICAgICB0aGlzLnNpbS5zZXRBcHByb2FjaFJhdGlvKHZhbCk7XG4gICAgICB0aGlzLnN5bmNBcHByb2FjaFJlYWRvdXQoKTtcbiAgICAgIHRoaXMuY2hlY2tUdXRvcmlhbFByb2dyZXNzKCk7XG4gICAgfSk7XG5cbiAgICAvLyBMYXVuY2ggJiBSZXNldFxuICAgIHRoaXMuZWxCdG5MYXVuY2guYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlMYXVuY2goKTtcbiAgICAgIHRoaXMuc2ltLmxhdW5jaCgpO1xuICAgICAgdGhpcy5zeW5jQ29udHJvbHNGcm9tU2ltKCk7XG4gICAgICB0aGlzLmNoZWNrVHV0b3JpYWxQcm9ncmVzcygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLnJlc2V0UnVuKCk7XG4gICAgICB0aGlzLnN5bmNDb250cm9sc0Zyb21TaW0oKTtcbiAgICB9KTtcblxuICAgIC8vIFRpbWUgV2FycCBidXR0b25zXG4gICAgdGhpcy5lbFdhcnBCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB3YXJwID0gcGFyc2VGbG9hdChidG4uZGF0YXNldC53YXJwIHx8ICcxJyk7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuc2ltLnRpbWVXYXJwID0gd2FycDtcbiAgICAgICAgdGhpcy5zeW5jV2FycEJ1dHRvbnMoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gTWFzcyBFc3RpbWF0b3IgU2xpZGVyXG4gICAgdGhpcy5lbFNsaWRlck1hc3MuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmVzdGltYXRlZE1hc3MgPSBwYXJzZUZsb2F0KHRoaXMuZWxTbGlkZXJNYXNzLnZhbHVlKTtcbiAgICAgIHRoaXMuc3luY0VzdGltYXRvclJlYWRvdXQoKTtcbiAgICB9KTtcblxuICAgIC8vIFN1Ym1pdCBNYXNzIEVzdGltYXRlXG4gICAgdGhpcy5lbEJ0blN1Ym1pdE1hc3MuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZU1hc3NTdWJtaXNzaW9uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBDb25jZXB0IE5vdGUgRGlzbWlzc1xuICAgIHRoaXMuZWxCdG5Db25jZXB0T2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5kaXNtaXNzQ29uY2VwdENhcmQoKTtcbiAgICB9KTtcblxuICAgIC8vIFZpY3RvcnkgTW9kYWwgYnV0dG9uc1xuICAgIHRoaXMuZWxCdG5WaWN0b3J5U3RheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmVsVmljdG9yeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuICAgIHRoaXMuZWxCdG5WaWN0b3J5TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmVsVmljdG9yeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLnNpbS5jdXJyZW50Q2FzZS5pbmRleCArIDEpICUgT0JTRVJWQVRPUllfQ0FTRVMubGVuZ3RoO1xuICAgICAgdGhpcy5zZWxlY3RDYXNlKG5leHRJZHgpO1xuICAgIH0pO1xuXG4gICAgLy8gRGlyZWN0IGNhbnZhcyBkcmFnIHRvIGFkanVzdCBDbG9zZXN0IEFwcHJvYWNoIFJwXG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCBoYW5kbGVQb2ludGVyQWRqdXN0ID0gKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNpbS5waGFzZSAhPT0gJ3JlYWR5JykgcmV0dXJuO1xuICAgICAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHN4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIGNvbnN0IHN5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgICAgY29uc3Qgd29ybGREaXN0ID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub1dvcmxkRGlzdChzeCwgc3kpO1xuICAgICAgY29uc3QgcmF0aW8gPSB3b3JsZERpc3QgLyBNYXRoLm1heCgwLjEsIHRoaXMuc2ltLnJ0KTtcbiAgICAgIHRoaXMuc2ltLnNldEFwcHJvYWNoUmF0aW8ocmF0aW8pO1xuICAgICAgdGhpcy5lbFNsaWRlckFwcHJvYWNoLnZhbHVlID0gdGhpcy5zaW0uYXBwcm9hY2hSYXRpby50b0ZpeGVkKDIpO1xuICAgICAgdGhpcy5zeW5jQXBwcm9hY2hSZWFkb3V0KCk7XG4gICAgICB0aGlzLmNoZWNrVHV0b3JpYWxQcm9ncmVzcygpO1xuICAgIH07XG5cbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW0ucGhhc2UgIT09ICdyZWFkeScpIHJldHVybjtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ09yYml0ID0gdHJ1ZTtcbiAgICAgIGhhbmRsZVBvaW50ZXJBZGp1c3QoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZ09yYml0KSByZXR1cm47XG4gICAgICBoYW5kbGVQb2ludGVyQWRqdXN0KGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0RyYWdnaW5nT3JiaXQgPSBmYWxzZTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBlbnRlck9ic2VydmF0b3J5KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsSHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgLy8gTG9hZCBzYXZlZCBjYXNlIGNsZWFubHlcbiAgICBjb25zdCBzdGFydElkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKE9CU0VSVkFUT1JZX0NBU0VTLmxlbmd0aCAtIDEsIHRoaXMuc2F2ZURhdGEuY3VycmVudENhc2VJbmRleCkpO1xuICAgIHRoaXMuc2VsZWN0Q2FzZShzdGFydElkeCwgdHJ1ZSk7XG4gICAgdGhpcy5ob29rcy5vblN0YXJ0R2FtZSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdENhc2UoaW5kZXg6IG51bWJlciwgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5sb2FkQ2FzZShpbmRleCk7XG4gICAgdGhpcy5zaW0udGltZVdhcnAgPSAxO1xuICAgIHRoaXMuc2F2ZURhdGEuY3VycmVudENhc2VJbmRleCA9IHRoaXMuc2ltLmN1cnJlbnRDYXNlLmluZGV4O1xuICAgIHRoaXMuZXN0aW1hdGVkTWFzcyA9IDEyLjA7IC8vIG5ldXRyYWwgc3RhcnRpbmcgZ3Vlc3NcbiAgICB0aGlzLmVsU2xpZGVyTWFzcy52YWx1ZSA9IHRoaXMuZXN0aW1hdGVkTWFzcy50b0ZpeGVkKDEpO1xuICAgIHRoaXMuZWxDYXNlTWVudS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmNDb250cm9sc0Zyb21TaW0oKTtcbiAgICB0aGlzLnN5bmNIZWFkZXJGcm9tU2ltKCk7XG4gICAgdGhpcy5zeW5jRXN0aW1hdG9yUmVhZG91dCgpO1xuICAgIHRoaXMudXBkYXRlVHV0b3JpYWxCYW5uZXIoKTtcblxuICAgIGlmICghc2lsZW50KSB7XG4gICAgICB0aGlzLnNob3dUb2FzdChgQ2FzZSAke3RoaXMuc2ltLmN1cnJlbnRDYXNlLmluZGV4ICsgMX06ICR7dGhpcy5zaW0uY3VycmVudENhc2UudGl0bGV9ICgke3RoaXMuc2ltLmN1cnJlbnRDYXNlLmdhbGF4eU5hbWV9KWApO1xuICAgICAgdGhpcy5ob29rcy5vblNhdmVSZXF1ZXN0ZWQoKTtcbiAgICB9XG5cbiAgICAvLyBUcmlnZ2VyIFRpZGFsIFJhZGl1cyBjb25jZXB0IG5vdGUgd2hlbiB0dXRvcmlhbCBpcyBub3QgYWxyZWFkeSBleHBsYWluaW5nIGl0XG4gICAgaWYgKHRoaXMuc2F2ZURhdGEudHV0b3JpYWxEb25lICYmICF0aGlzLnNhdmVEYXRhLnNlZW5Db25jZXB0cy5pbmNsdWRlcygndGlkYWxfcmFkaXVzJykpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ3RpZGFsX3JhZGl1cycpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZENhc2VNZW51KCk6IHZvaWQge1xuICAgIHRoaXMuZWxDYXNlTWVudS5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGMgb2YgT0JTRVJWQVRPUllfQ0FTRVMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgY2FzZS1vcHRpb24ke2MuaW5kZXggPT09IHRoaXMuc2ltLmN1cnJlbnRDYXNlLmluZGV4ID8gJyBhY3RpdmUnIDogJyd9YDtcblxuICAgICAgY29uc3QgbGVmdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY29uc3QgbmFtZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbmFtZS5jbGFzc05hbWUgPSAnY2FzZS1vcHQtbmFtZSc7XG4gICAgICBuYW1lLnRleHRDb250ZW50ID0gYCR7Yy5pbmRleCArIDF9LiAke2MudGl0bGV9YDtcbiAgICAgIGNvbnN0IHN1YiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgc3ViLmNsYXNzTmFtZSA9ICdjYXNlLW9wdC1zdWInO1xuICAgICAgc3ViLnRleHRDb250ZW50ID0gYy5nYWxheHlOYW1lO1xuICAgICAgbGVmdC5hcHBlbmRDaGlsZChuYW1lKTtcbiAgICAgIGxlZnQuYXBwZW5kQ2hpbGQoc3ViKTtcbiAgICAgIGJ0bi5hcHBlbmRDaGlsZChsZWZ0KTtcblxuICAgICAgaWYgKHRoaXMuc2F2ZURhdGEuc29sdmVkQ2FzZUlkcy5pbmNsdWRlcyhjLmlkKSkge1xuICAgICAgICBjb25zdCBiYWRnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgYmFkZ2UuY2xhc3NOYW1lID0gJ2Nhc2Utb3B0LWJhZGdlJztcbiAgICAgICAgYmFkZ2UudGV4dENvbnRlbnQgPSBgJHtjLnRydWVNYXNzTWlsbGlvblNvbGFyLnRvRml4ZWQoMSl9TSBNXHUyNjA5YDtcbiAgICAgICAgYnRuLmFwcGVuZENoaWxkKGJhZGdlKTtcbiAgICAgIH1cblxuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5zZWxlY3RDYXNlKGMuaW5kZXgpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZWxDYXNlTWVudS5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBvblBoYXNlQ2hhbmdlKHBoYXNlOiBTaW1QaGFzZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBpZiAocGhhc2UgPT09ICdzaHJlZGRpbmcnKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTaHJlZCgpO1xuICAgIH0gZWxzZSBpZiAocGhhc2UgPT09ICdmbGFyaW5nJykge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5RmxhcmUoKTtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZU1vYmlsZVRhYiA9PT0gJ2NvbnRyb2xzJykge1xuICAgICAgICB0aGlzLmVsVGFiQW5hbHlzaXNEb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChwaGFzZSA9PT0gJ3NsaW5nc2hvdCcpIHtcbiAgICAgIHRoaXMuc291bmQucGxheVNsaW5nc2hvdCgpO1xuICAgIH0gZWxzZSBpZiAocGhhc2UgPT09ICdzd2FsbG93ZWQnKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTd2FsbG93KCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jQ29udHJvbHNGcm9tU2ltKCk7XG4gICAgdGhpcy5jaGVja1R1dG9yaWFsUHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQ29uY2VwdChjb25jZXB0SWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc2F2ZURhdGEuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGNvbmNlcHRJZCkpIHJldHVybjtcbiAgICBpZiAodGhpcy5hY3RpdmVDb25jZXB0ID09PSBjb25jZXB0SWQgfHwgdGhpcy5jb25jZXB0UXVldWUuaW5jbHVkZXMoY29uY2VwdElkKSkgcmV0dXJuO1xuXG4gICAgdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMucHVzaChjb25jZXB0SWQpO1xuICAgIHRoaXMuaG9va3Mub25TYXZlUmVxdWVzdGVkKCk7XG5cbiAgICBpZiAoIXRoaXMuYWN0aXZlQ29uY2VwdCkge1xuICAgICAgdGhpcy5zaG93Q29uY2VwdENhcmQoY29uY2VwdElkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb25jZXB0UXVldWUucHVzaChjb25jZXB0SWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0NvbmNlcHRDYXJkKGNvbmNlcHRJZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3Qgbm90ZSA9IENPTkNFUFRfTk9URVNbY29uY2VwdElkXTtcbiAgICBpZiAoIW5vdGUpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHQgPSBjb25jZXB0SWQ7XG4gICAgdGhpcy5lbENvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IG5vdGUudGl0bGU7XG4gICAgdGhpcy5lbENvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gbm90ZS5ib2R5O1xuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGRpc21pc3NDb25jZXB0Q2FyZCgpOiB2b2lkIHtcbiAgICB0aGlzLmVsQ29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgaWYgKHRoaXMuY29uY2VwdFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpITtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHRDYXJkKG5leHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmVsRXZlbnRUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5lbEV2ZW50VG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gNC42O1xuICB9XG5cbiAgcHVibGljIHN5bmNIZWFkZXJGcm9tU2ltKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLnNpbS5jdXJyZW50Q2FzZTtcbiAgICB0aGlzLmVsQ2FzZU51bS50ZXh0Q29udGVudCA9IGBDQVNFICR7Yy5pbmRleCArIDF9LyR7T0JTRVJWQVRPUllfQ0FTRVMubGVuZ3RofWA7XG4gICAgdGhpcy5lbENhc2VOYW1lLnRleHRDb250ZW50ID0gYy50aXRsZTtcbiAgICB0aGlzLmVsU29sdmVkQ291bnQudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNhdmVEYXRhLnNvbHZlZENhc2VJZHMubGVuZ3RofSAvICR7T0JTRVJWQVRPUllfQ0FTRVMubGVuZ3RofWA7XG4gIH1cblxuICBwdWJsaWMgc3luY0NvbnRyb2xzRnJvbVNpbSgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFyID0gdGhpcy5zaW0uc3RhcjtcbiAgICB0aGlzLmVsU3RhclJlYWRvdXQudGV4dENvbnRlbnQgPSBgJHtzdGFyLm1hc3NTb2xhci50b0ZpeGVkKDEpfSBNXHUyNjA5IFx1MjAyMiAke3N0YXIucmFkaXVzU29sYXIudG9GaXhlZCgxKX0gUlx1MjYwOWA7XG5cbiAgICB0aGlzLmVsU3RhckJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQuc3RhciA9PT0gdGhpcy5zaW0uc3RhclR5cGVJZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsU2xpZGVyQXBwcm9hY2gudmFsdWUgPSB0aGlzLnNpbS5hcHByb2FjaFJhdGlvLnRvRml4ZWQoMik7XG4gICAgdGhpcy5lbFNsaWRlckFwcHJvYWNoLmRpc2FibGVkID0gdGhpcy5zaW0ucGhhc2UgIT09ICdyZWFkeSc7XG4gICAgdGhpcy5lbEJ0bkxhdW5jaC5kaXNhYmxlZCA9IHRoaXMuc2ltLnBoYXNlICE9PSAncmVhZHknO1xuICAgIHRoaXMuZWxCdG5MYXVuY2gudGV4dENvbnRlbnQgPSB0aGlzLnNpbS5waGFzZSA9PT0gJ3JlYWR5JyA/ICdMQVVOQ0ggU1RBUicgOiAnSU4gUFJPR1JFU1MnO1xuXG4gICAgdGhpcy5zeW5jQXBwcm9hY2hSZWFkb3V0KCk7XG4gICAgdGhpcy5zeW5jV2FycEJ1dHRvbnMoKTtcbiAgICB0aGlzLnN5bmNGbGFyZUJhZGdlKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNBcHByb2FjaFJlYWRvdXQoKTogdm9pZCB7XG4gICAgdGhpcy5lbEFwcHJvYWNoUmVhZG91dC5pbm5lckhUTUwgPSBgJHt0aGlzLnNpbS5hcHByb2FjaFJhdGlvLnRvRml4ZWQoMil9IFI8c3ViPnQ8L3N1Yj5gO1xuICAgIGNvbnN0IG91dGNvbWUgPSB0aGlzLnNpbS5nZXRQcmVkaWN0ZWRPdXRjb21lKCk7XG4gICAgdGhpcy5lbEFwcHJvYWNoSGludC5jbGFzc05hbWUgPSAnYXBwcm9hY2gtem9uZS1oaW50JztcbiAgICBpZiAob3V0Y29tZSA9PT0gJ3N3YWxsb3cnKSB7XG4gICAgICB0aGlzLmVsQXBwcm9hY2hIaW50LmNsYXNzTGlzdC5hZGQoJ3pvbmUtc3dhbGxvdycpO1xuICAgICAgdGhpcy5lbEFwcHJvYWNoSGludC50ZXh0Q29udGVudCA9ICdJbnNpZGUgRXZlbnQgSG9yaXpvbiBcdTIwMTQgU3dhbGxvd2VkIFdob2xlIChObyBGbGFyZSEpJztcbiAgICB9IGVsc2UgaWYgKG91dGNvbWUgPT09ICd0ZWFyJykge1xuICAgICAgdGhpcy5lbEFwcHJvYWNoSGludC5jbGFzc0xpc3QuYWRkKCd6b25lLXRlYXInKTtcbiAgICAgIHRoaXMuZWxBcHByb2FjaEhpbnQudGV4dENvbnRlbnQgPSAnSW5zaWRlIFRpZGFsIFJhZGl1cyBcdTIwMTQgU3RhciBXaWxsIFNocmVkICYgRmxhcmUhJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbEFwcHJvYWNoSGludC5jbGFzc0xpc3QuYWRkKCd6b25lLXNhZmUnKTtcbiAgICAgIHRoaXMuZWxBcHByb2FjaEhpbnQudGV4dENvbnRlbnQgPSAnU2FmZSBTbGluZ3Nob3QgXHUyMDE0IE91dHNpZGUgVGlkYWwgUmFkaXVzJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNXYXJwQnV0dG9ucygpOiB2b2lkIHtcbiAgICB0aGlzLmVsV2FycEJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCB3ID0gcGFyc2VGbG9hdChidG4uZGF0YXNldC53YXJwIHx8ICcxJyk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgTWF0aC5hYnModyAtIHRoaXMuc2ltLnRpbWVXYXJwKSA8IDAuMDEpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jRmxhcmVCYWRnZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwID0gdGhpcy5zaW0ucGhhc2U7XG4gICAgdGhpcy5lbEZsYXJlQmFkZ2UuY2xhc3NOYW1lID0gJ3BhbmVsLWJhZGdlJztcbiAgICBpZiAocCA9PT0gJ2ZsYXJpbmcnKSB7XG4gICAgICB0aGlzLmVsRmxhcmVCYWRnZS5jbGFzc0xpc3QuYWRkKCdmbGFyaW5nJyk7XG4gICAgICB0aGlzLmVsRmxhcmVCYWRnZS50ZXh0Q29udGVudCA9ICdGTEFSSU5HJztcbiAgICB9IGVsc2UgaWYgKHAgPT09ICdzaHJlZGRpbmcnKSB7XG4gICAgICB0aGlzLmVsRmxhcmVCYWRnZS5jbGFzc0xpc3QuYWRkKCdmbGFyaW5nJyk7XG4gICAgICB0aGlzLmVsRmxhcmVCYWRnZS50ZXh0Q29udGVudCA9ICdTSFJFRERJTkcnO1xuICAgIH0gZWxzZSBpZiAocCA9PT0gJ3NsaW5nc2hvdCcpIHtcbiAgICAgIHRoaXMuZWxGbGFyZUJhZGdlLmNsYXNzTGlzdC5hZGQoJ3NhZmUnKTtcbiAgICAgIHRoaXMuZWxGbGFyZUJhZGdlLnRleHRDb250ZW50ID0gJ1NMSU5HU0hPVCc7XG4gICAgfSBlbHNlIGlmIChwID09PSAnc3dhbGxvd2VkJykge1xuICAgICAgdGhpcy5lbEZsYXJlQmFkZ2UuY2xhc3NMaXN0LmFkZCgnc3dhbGxvd2VkJyk7XG4gICAgICB0aGlzLmVsRmxhcmVCYWRnZS50ZXh0Q29udGVudCA9ICdTV0FMTE9XRUQnO1xuICAgIH0gZWxzZSBpZiAocCA9PT0gJ2FwcHJvYWNoaW5nJykge1xuICAgICAgdGhpcy5lbEZsYXJlQmFkZ2UudGV4dENvbnRlbnQgPSAnQVBQUk9BQ0hJTkcnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsRmxhcmVCYWRnZS50ZXh0Q29udGVudCA9ICdET1JNQU5UJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3luY0VzdGltYXRvclJlYWRvdXQoKTogdm9pZCB7XG4gICAgdGhpcy5lbE1hc3NSZWFkb3V0LnRleHRDb250ZW50ID0gYCR7dGhpcy5lc3RpbWF0ZWRNYXNzLnRvRml4ZWQoMSl9TSBNXHUyNjA5YDtcbiAgICBjb25zdCBoYXNFbm91Z2hEYXRhID0gdGhpcy5zaW0ubGlnaHRDdXJ2ZS5sZW5ndGggPj0gNjtcblxuICAgIGlmIChoYXNFbm91Z2hEYXRhKSB7XG4gICAgICB0aGlzLmN1cnJlbnRGaXRQZXJjZW50ID0gY29tcHV0ZU1vZGVsRml0UGVyY2VudChcbiAgICAgICAgdGhpcy5zaW0ubGlnaHRDdXJ2ZSxcbiAgICAgICAgdGhpcy5lc3RpbWF0ZWRNYXNzLFxuICAgICAgICB0aGlzLnNpbS5zdGFyLFxuICAgICAgICB0aGlzLnNpbS5hY3RpdmVCZXRhXG4gICAgICApO1xuICAgICAgdGhpcy5lbE1ldHJpY0ZpdC50ZXh0Q29udGVudCA9IGAke3RoaXMuY3VycmVudEZpdFBlcmNlbnR9JWA7XG4gICAgICB0aGlzLmVsTWV0cmljUGVhay50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLnBlYWtNb250aE9ic2VydmVkLnRvRml4ZWQoMSl9IG1vYDtcbiAgICAgIHRoaXMuZWxCdG5TdWJtaXRNYXNzLmRpc2FibGVkID0gZmFsc2U7XG5cbiAgICAgIGlmICh0aGlzLmN1cnJlbnRGaXRQZXJjZW50ID49IDkwKSB7XG4gICAgICAgIHRoaXMuZWxFc3RpbWF0b3JUaXAudGV4dENvbnRlbnQgPSAnU3Ryb25nIGN1cnZlIG1hdGNoISBQcmVzcyBTdWJtaXQgTWFzcyBFc3RpbWF0ZSB0byB3ZWlnaCB0aGUgYmxhY2sgaG9sZS4nO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbEVzdGltYXRvclRpcC5pbm5lckhUTUwgPVxuICAgICAgICAgICdTbGlkZSB1bnRpbCB0aGUgZGFzaGVkIGdvbGQgPHN0cm9uZz50PHN1cD4mbWludXM7NS8zPC9zdXA+PC9zdHJvbmc+IG1vZGVsIGxpbmVzIHVwIHdpdGggdGhlIGN5YW4gZmxhcmUgZGF0YS4nO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmN1cnJlbnRGaXRQZXJjZW50ID0gMDtcbiAgICAgIHRoaXMuZWxNZXRyaWNGaXQudGV4dENvbnRlbnQgPSAnLS0lJztcbiAgICAgIHRoaXMuZWxNZXRyaWNQZWFrLnRleHRDb250ZW50ID0gJy0tIG1vJztcbiAgICAgIHRoaXMuZWxCdG5TdWJtaXRNYXNzLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZWxFc3RpbWF0b3JUaXAuaW5uZXJIVE1MID1cbiAgICAgICAgJ1RyaWdnZXIgYSBmbGFyZSwgdGhlbiBtYXRjaCB0aGUgZGFzaGVkIGdvbGQgdDxzdXA+Jm1pbnVzOzUvMzwvc3VwPiBjdXJ2ZSB0byB0aGUgY3lhbiBkYXRhLic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVNYXNzU3VibWlzc2lvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0ubGlnaHRDdXJ2ZS5sZW5ndGggPCA2KSByZXR1cm47XG5cbiAgICBjb25zdCB0cnVlTWFzcyA9IHRoaXMuc2ltLmN1cnJlbnRDYXNlLnRydWVNYXNzTWlsbGlvblNvbGFyO1xuICAgIGNvbnN0IHJlbEVyciA9IE1hdGguYWJzKHRoaXMuZXN0aW1hdGVkTWFzcyAtIHRydWVNYXNzKSAvIHRydWVNYXNzO1xuICAgIGNvbnN0IGFjY3VyYWN5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKCgxIC0gcmVsRXJyKSAqIDEwMCkpKTtcblxuICAgIGlmIChyZWxFcnIgPD0gMC4xNCB8fCB0aGlzLmN1cnJlbnRGaXRQZXJjZW50ID49IDg4KSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTdWNjZXNzKCk7XG4gICAgICBjb25zdCBjID0gdGhpcy5zaW0uY3VycmVudENhc2U7XG4gICAgICBpZiAoIXRoaXMuc2F2ZURhdGEuc29sdmVkQ2FzZUlkcy5pbmNsdWRlcyhjLmlkKSkge1xuICAgICAgICB0aGlzLnNhdmVEYXRhLnNvbHZlZENhc2VJZHMucHVzaChjLmlkKTtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy5zYXZlRGF0YS50dXRvcmlhbERvbmUpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YS50dXRvcmlhbERvbmUgPSB0cnVlO1xuICAgICAgICB0aGlzLmVsVHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgICB0aGlzLmhvb2tzLm9uU2F2ZVJlcXVlc3RlZCgpO1xuICAgICAgdGhpcy5zeW5jSGVhZGVyRnJvbVNpbSgpO1xuXG4gICAgICB0aGlzLmVsVmljdG9yeVRpdGxlLnRleHRDb250ZW50ID0gYCR7Yy50aXRsZX0gKCR7Yy5nYWxheHlOYW1lfSlgO1xuICAgICAgdGhpcy5lbFZpY3RvcnlFc3QudGV4dENvbnRlbnQgPSBgJHt0aGlzLmVzdGltYXRlZE1hc3MudG9GaXhlZCgxKX1NIE1cdTI2MDlgO1xuICAgICAgdGhpcy5lbFZpY3RvcnlUcnVlLnRleHRDb250ZW50ID0gYCR7dHJ1ZU1hc3MudG9GaXhlZCgxKX1NIE1cdTI2MDlgO1xuICAgICAgdGhpcy5lbFZpY3RvcnlBY2MudGV4dENvbnRlbnQgPSBgJHthY2N1cmFjeX0lYDtcbiAgICAgIHRoaXMuZWxWaWN0b3J5U3VtbWFyeS50ZXh0Q29udGVudCA9IGMuc29sdmVkU3VtbWFyeTtcblxuICAgICAgY29uc3QgaXNMYXN0ID0gYy5pbmRleCA9PT0gT0JTRVJWQVRPUllfQ0FTRVMubGVuZ3RoIC0gMTtcbiAgICAgIHRoaXMuZWxCdG5WaWN0b3J5TmV4dC50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdSZXBsYXkgQ2FzZSAxJyA6ICdOZXh0IENhc2UnO1xuICAgICAgdGhpcy5lbFZpY3RvcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5RXJyb3IoKTtcbiAgICAgIGNvbnN0IGRpcmVjdGlvbiA9IHRoaXMuZXN0aW1hdGVkTWFzcyA8IHRydWVNYXNzID8gJ2hlYXZpZXIgKHdpZGVyIGN1cnZlKScgOiAnbGlnaHRlciAobmFycm93ZXIgY3VydmUpJztcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBOb3QgcXVpdGUhIEZpdCBpcyAke3RoaXMuY3VycmVudEZpdFBlcmNlbnR9JS4gVHJ5IGEgJHtkaXJlY3Rpb259IGJsYWNrIGhvbGUgbWFzcy5gKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVR1dG9yaWFsQmFubmVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNhdmVEYXRhLnR1dG9yaWFsRG9uZSB8fCB0aGlzLnNpbS5jdXJyZW50Q2FzZS5pbmRleCAhPT0gMCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuZWxUdXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVHV0b3JpYWxCYWRnZS50ZXh0Q29udGVudCA9IGBHVUlERSAke3RoaXMudHV0b3JpYWxTdGVwICsgMX0vJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICB0aGlzLmVsVHV0b3JpYWxUZXh0LnRleHRDb250ZW50ID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdIHx8ICcnO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1R1dG9yaWFsUHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZURhdGEudHV0b3JpYWxEb25lIHx8IHRoaXMuc2ltLmN1cnJlbnRDYXNlLmluZGV4ICE9PSAwKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDAgJiYgdGhpcy5zaW0uZ2V0UHJlZGljdGVkT3V0Y29tZSgpID09PSAndGVhcicpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxCYW5uZXIoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDw9IDEgJiYgKHRoaXMuc2ltLnBoYXNlID09PSAnYXBwcm9hY2hpbmcnIHx8IHRoaXMuc2ltLnBoYXNlID09PSAnc2hyZWRkaW5nJykpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxCYW5uZXIoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDw9IDIgJiYgdGhpcy5zaW0ucGhhc2UgPT09ICdmbGFyaW5nJyAmJiB0aGlzLnNpbS5saWdodEN1cnZlLmxlbmd0aCA+PSA2KSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsQmFubmVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlVWkoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmVsTXV0ZUljb24udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdTI3MTUnIDogJ1x1MjY2Qic7XG4gICAgdGhpcy5lbE11dGVMYWJlbC50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU1vYmlsZVRhYlVpKCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29udHJvbHMgPSB0aGlzLmFjdGl2ZU1vYmlsZVRhYiA9PT0gJ2NvbnRyb2xzJztcbiAgICB0aGlzLmVsVGFiQ29udHJvbHMuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaXNDb250cm9scyk7XG4gICAgdGhpcy5lbFRhYkFuYWx5c2lzLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFpc0NvbnRyb2xzKTtcbiAgICB0aGlzLmVsUGFuZWxDb250cm9scy5jbGFzc0xpc3QudG9nZ2xlKCdtb2JpbGUtaGlkZGVuJywgIWlzQ29udHJvbHMpO1xuICAgIHRoaXMuZWxQYW5lbEFuYWx5c2lzLmNsYXNzTGlzdC50b2dnbGUoJ21vYmlsZS1oaWRkZW4nLCBpc0NvbnRyb2xzKTtcbiAgfVxuXG4gIHB1YmxpYyB0aWNrKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudG9hc3RUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuZWxFdmVudFRvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICB0aGlzLmVsU2ltVGltZS50ZXh0Q29udGVudCA9IGBUICsgJHt0aGlzLnNpbS5zaW1Nb250aHMudG9GaXhlZCgxKX0gbW9gO1xuICAgIHRoaXMuc3luY0VzdGltYXRvclJlYWRvdXQoKTtcbiAgICB0aGlzLmNoZWNrVHV0b3JpYWxQcm9ncmVzcygpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNvdW5kRW5naW5lIH0gZnJvbSAnLi9hdWRpby9zb3VuZEVuZ2luZSc7XG5pbXBvcnQgeyBMaWdodEN1cnZlQ2hhcnQgfSBmcm9tICcuL3JlbmRlci9saWdodEN1cnZlQ2hhcnQnO1xuaW1wb3J0IHsgT2JzZXJ2YXRvcnlSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyL29ic2VydmF0b3J5UmVuZGVyZXInO1xuaW1wb3J0IHsgVGRlU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltL3RkZVNpbXVsYXRpb24nO1xuaW1wb3J0IHsgQ29uY2VwdElkLCBTYXZlRGF0YSwgU3RhclR5cGVJZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvaHVkQ29udHJvbGxlcic7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3RpZGFsX3RlYXJfb2JzZXJ2YXRvcnlfc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHNvbHZlZENhc2VJZHM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB0dXRvcmlhbERvbmU6IGZhbHNlLFxuICBjdXJyZW50Q2FzZUluZGV4OiAwLFxufTtcblxuZnVuY3Rpb24gaHlkcmF0ZVNhdmUocmF3OiB1bmtub3duKTogU2F2ZURhdGEge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiB7IC4uLkRFRkFVTFRfU0FWRSwgc29sdmVkQ2FzZUlkczogW10sIHNlZW5Db25jZXB0czogW10gfTtcbiAgfVxuICBjb25zdCBvYmogPSByYXcgYXMgUGFydGlhbDxTYXZlRGF0YT47XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBzb2x2ZWRDYXNlSWRzOiBBcnJheS5pc0FycmF5KG9iai5zb2x2ZWRDYXNlSWRzKVxuICAgICAgPyBvYmouc29sdmVkQ2FzZUlkcy5maWx0ZXIoKHMpOiBzIGlzIHN0cmluZyA9PiB0eXBlb2YgcyA9PT0gJ3N0cmluZycpXG4gICAgICA6IFtdLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShvYmouc2VlbkNvbmNlcHRzKVxuICAgICAgPyBvYmouc2VlbkNvbmNlcHRzLmZpbHRlcigocyk6IHMgaXMgQ29uY2VwdElkID0+IHR5cGVvZiBzID09PSAnc3RyaW5nJylcbiAgICAgIDogW10sXG4gICAgdHV0b3JpYWxEb25lOiBCb29sZWFuKG9iai50dXRvcmlhbERvbmUpLFxuICAgIGN1cnJlbnRDYXNlSW5kZXg6IE51bWJlci5pc0Zpbml0ZShvYmouY3VycmVudENhc2VJbmRleCkgPyBOdW1iZXIob2JqLmN1cnJlbnRDYXNlSW5kZXgpIDogMCxcbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzaW1DYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBjb25zdCBjaGFydENhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFydC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgaWYgKCFzaW1DYW52YXMgfHwgIWNoYXJ0Q2FudmFzKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nIHJlcXVpcmVkIGNhbnZhcyBlbGVtZW50cycpO1xuICB9XG5cbiAgLy8gTG9hZCBmb250cyBpbiBiYWNrZ3JvdW5kIHdpdGhvdXQgc3RhbGxpbmcgYm9vdFxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgfVxuXG4gIGNvbnN0IGxvYWRlZFJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHNhdmVEYXRhID0gaHlkcmF0ZVNhdmUobG9hZGVkUmF3KTtcblxuICBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZEVuZ2luZSgpO1xuICBzb3VuZC5wcmVsb2FkKCkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcblxuICBjb25zdCByZW5kZXJlciA9IG5ldyBPYnNlcnZhdG9yeVJlbmRlcmVyKHNpbUNhbnZhcyk7XG4gIGNvbnN0IGNoYXJ0ID0gbmV3IExpZ2h0Q3VydmVDaGFydChjaGFydENhbnZhcyk7XG5cbiAgbGV0IGh1ZDogSHVkQ29udHJvbGxlciB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0IHNpbSA9IG5ldyBUZGVTaW11bGF0aW9uKHtcbiAgICBvblBoYXNlQ2hhbmdlOiAocGhhc2UpID0+IGh1ZD8ub25QaGFzZUNoYW5nZShwaGFzZSksXG4gICAgb25Db25jZXB0VHJpZ2dlcjogKGNvbmNlcHQpID0+IGh1ZD8udHJpZ2dlckNvbmNlcHQoY29uY2VwdCksXG4gICAgb25Ub2FzdDogKG1zZykgPT4gaHVkPy5zaG93VG9hc3QobXNnKSxcbiAgfSk7XG5cbiAgY29uc3QgcGVyc2lzdCA9ICgpID0+IHtcbiAgICBzYXZlU3RhdGUoU0FWRV9LRVksIHNhdmVEYXRhKS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICB9O1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSwgcmVuZGVyZXIsIHNvdW5kLCBzYXZlRGF0YSwge1xuICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB7XG4gICAgICByZW5kZXJlci5yZXNpemUoKTtcbiAgICAgIGNoYXJ0LnJlc2l6ZSgpO1xuICAgIH0sXG4gICAgb25TYXZlUmVxdWVzdGVkOiBwZXJzaXN0LFxuICB9KTtcblxuICAvLyBTdGFydCBsaXZlIGFuaW1hdGVkIFRERSBkZW1vIGJlaGluZCB0aGUgVGl0bGUgU2NyZWVuXG4gIHNpbS5zdGFydFRpdGxlRGVtbygpO1xuXG4gIC8vIFBlcmlvZGljICYgdGFiLWNsb3NlIGF1dG9zYXZlXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogc2F2ZURhdGEgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAsIGtleTogU0FWRV9LRVkgfSk7XG5cbiAgLy8gUmVzaXplIGhhbmRsaW5nXG4gIGNvbnN0IG9uUmVzaXplID0gKCkgPT4ge1xuICAgIHJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIGNoYXJ0LnJlc2l6ZSgpO1xuICB9O1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgb25SZXNpemUpO1xuXG4gIC8vIE1haW4gYW5pbWF0aW9uIGxvb3BcbiAgbGV0IHBhdXNlZCA9IGZhbHNlO1xuICBsZXQgbGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGxldCBodWRBY2N1bSA9IDA7XG5cbiAgY29uc3QgdXBkYXRlR2FtZUhhbmRsZSA9ICgpID0+IHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lIHx8ICFodWQpIHJldHVybjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogaHVkLnNjcmVlbixcbiAgICAgIHNjb3JlOiBzYXZlRGF0YS5zb2x2ZWRDYXNlSWRzLmxlbmd0aCAqIDEwMCxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcGhhc2U6IHNpbS5waGFzZSxcbiAgICAgIGNhc2VJbmRleDogc2ltLmN1cnJlbnRDYXNlLmluZGV4LFxuICAgICAgc29sdmVkQ291bnQ6IHNhdmVEYXRhLnNvbHZlZENhc2VJZHMubGVuZ3RoLFxuICAgICAgc2ltTW9udGhzOiBOdW1iZXIoc2ltLnNpbU1vbnRocy50b0ZpeGVkKDIpKSxcbiAgICAgIGZsYXJlQWN0aXZlOiBzaW0ucGhhc2UgPT09ICdmbGFyaW5nJyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBzdGFyVHlwZTogc2ltLnN0YXJUeXBlSWQsXG4gICAgICAgIGFwcHJvYWNoUmF0aW86IE51bWJlcihzaW0uYXBwcm9hY2hSYXRpby50b0ZpeGVkKDIpKSxcbiAgICAgICAgZXN0aW1hdGVkTWFzczogTnVtYmVyKGh1ZC5lc3RpbWF0ZWRNYXNzLnRvRml4ZWQoMSkpLFxuICAgICAgICBtYXRjaFBlcmNlbnQ6IGh1ZC5jdXJyZW50Rml0UGVyY2VudCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfTtcblxuICBjb25zdCBzdGVwRml4ZWQgPSAoZHQ6IG51bWJlcikgPT4ge1xuICAgIHNpbS5zdGVwKGR0LCBodWQ/LnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgaHVkQWNjdW0gKz0gZHQ7XG4gICAgaWYgKGh1ZEFjY3VtID49IDAuMDgpIHtcbiAgICAgIGh1ZD8udGljayhodWRBY2N1bSk7XG4gICAgICBodWRBY2N1bSA9IDA7XG4gICAgfVxuICAgIHVwZGF0ZUdhbWVIYW5kbGUoKTtcbiAgfTtcblxuICBjb25zdCByZW5kZXJGcmFtZSA9ICgpID0+IHtcbiAgICByZW5kZXJlci5yZW5kZXIoc2ltLCBodWQ/LnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgaWYgKGh1ZD8uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNoYXJ0LnJlbmRlcihzaW0sIGh1ZC5lc3RpbWF0ZWRNYXNzKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vdyAtIGxhc3RUcykgLyAxMDAwKSk7XG4gICAgbGFzdFRzID0gbm93O1xuICAgIGlmICghcGF1c2VkKSB7XG4gICAgICBzdGVwRml4ZWQoZHQpO1xuICAgIH1cbiAgICByZW5kZXJGcmFtZSgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcGhhc2U6IHNpbS5waGFzZSxcbiAgICAgIGNhc2VJbmRleDogc2ltLmN1cnJlbnRDYXNlLmluZGV4LFxuICAgICAgc29sdmVkQ291bnQ6IHNhdmVEYXRhLnNvbHZlZENhc2VJZHMubGVuZ3RoLFxuICAgICAgc2ltTW9udGhzOiAwLFxuICAgICAgZmxhcmVBY3RpdmU6IGZhbHNlLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHN0YXJUeXBlOiBzaW0uc3RhclR5cGVJZCxcbiAgICAgICAgYXBwcm9hY2hSYXRpbzogc2ltLmFwcHJvYWNoUmF0aW8sXG4gICAgICAgIGVzdGltYXRlZE1hc3M6IGh1ZC5lc3RpbWF0ZWRNYXNzLFxuICAgICAgICBtYXRjaFBlcmNlbnQ6IDAsXG4gICAgICB9LFxuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc3RlcEZpeGVkKGR0KTtcbiAgICAgIH1cbiAgICAgIHJlbmRlckZyYW1lKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICAgIGxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgaHVkPy5lbnRlck9ic2VydmF0b3J5KCk7XG4gICAgICB1cGRhdGVHYW1lSGFuZGxlKCk7XG4gICAgICByZW5kZXJGcmFtZSgpO1xuICAgIH0sXG4gICAgbGF1bmNoU3RhcigpIHtcbiAgICAgIHNpbS5sYXVuY2goKTtcbiAgICAgIGh1ZD8uc3luY0NvbnRyb2xzRnJvbVNpbSgpO1xuICAgICAgdXBkYXRlR2FtZUhhbmRsZSgpO1xuICAgICAgcmVuZGVyRnJhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdENhc2UoaW5kZXg6IG51bWJlcikge1xuICAgICAgaHVkPy5zZWxlY3RDYXNlKGluZGV4KTtcbiAgICAgIHVwZGF0ZUdhbWVIYW5kbGUoKTtcbiAgICAgIHJlbmRlckZyYW1lKCk7XG4gICAgfSxcbiAgICBzZXRBcHByb2FjaChyYXRpbzogbnVtYmVyKSB7XG4gICAgICBzaW0uc2V0QXBwcm9hY2hSYXRpbyhyYXRpbyk7XG4gICAgICBodWQ/LnN5bmNDb250cm9sc0Zyb21TaW0oKTtcbiAgICAgIHVwZGF0ZUdhbWVIYW5kbGUoKTtcbiAgICAgIHJlbmRlckZyYW1lKCk7XG4gICAgfSxcbiAgICBzZXRTdGFyVHlwZShpZDogU3RhclR5cGVJZCkge1xuICAgICAgc2ltLnNldFN0YXJUeXBlKGlkKTtcbiAgICAgIGh1ZD8uc3luY0NvbnRyb2xzRnJvbVNpbSgpO1xuICAgICAgdXBkYXRlR2FtZUhhbmRsZSgpO1xuICAgICAgcmVuZGVyRnJhbWUoKTtcbiAgICB9LFxuICAgIHNldE1hc3NFc3RpbWF0ZShtYXNzTWlsbGlvblNvbGFyOiBudW1iZXIpIHtcbiAgICAgIGlmIChodWQpIHtcbiAgICAgICAgaHVkLmVzdGltYXRlZE1hc3MgPSBNYXRoLm1heCgxLCBNYXRoLm1pbigzMiwgbWFzc01pbGxpb25Tb2xhcikpO1xuICAgICAgICBjb25zdCBzbGlkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLW1hc3MnKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICAgICAgaWYgKHNsaWRlcikgc2xpZGVyLnZhbHVlID0gaHVkLmVzdGltYXRlZE1hc3MudG9GaXhlZCgxKTtcbiAgICAgICAgaHVkLnN5bmNFc3RpbWF0b3JSZWFkb3V0KCk7XG4gICAgICB9XG4gICAgICB1cGRhdGVHYW1lSGFuZGxlKCk7XG4gICAgICByZW5kZXJGcmFtZSgpO1xuICAgIH0sXG4gIH07XG5cbiAgdXBkYXRlR2FtZUhhbmRsZSgpO1xuICByZW5kZXJGcmFtZSgpO1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG59XG5cbmJvb3RzdHJhcCgpLmNhdGNoKChlcnIpID0+IHtcbiAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGJvb3RzdHJhcCBUaWRhbCBUZWFyIE9ic2VydmF0b3J5OicsIGVycik7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUO0FBb0JBLFdBQVMsNkJBQ1AsTUFDQSxTQUNNO0FBQ04sUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2Ysd0JBQWtCLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDckMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsaUJBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBK0IsR0FBRztBQUNwRSxZQUFJLE1BQU0sT0FBVyxtQkFBa0IsR0FBRyxDQUFDO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLHNCQUNiLE1BQ0EsU0FDZTtBQUNmLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLFlBQU0sVUFBVSxRQUFRLEtBQUssSUFBSTtBQUFBLElBQ25DLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELFlBQU0sUUFBUTtBQUFBLFFBQ1osT0FBTyxRQUFRLElBQStCLEVBQzNDLE9BQU8sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUNqQyxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsTUFBTSxVQUFVLEdBQUcsQ0FBQyxDQUFDO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQU9PLFdBQVMsaUJBQ2QsVUFDQSxVQUEyQixDQUFDLEdBQ2hCO0FBQ1osVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsY0FBYyxDQUFDLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUN6RCxhQUFPLFFBQVEsV0FBVyxPQUFPLFdBQVc7QUFDMUMsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLFlBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGdCQUFNLHNCQUFzQixNQUFNLE9BQU87QUFDekMsaUJBQU87QUFBQSxRQUNUO0FBSUEscUNBQTZCLE1BQU0sT0FBTztBQUMxQyxlQUFPO0FBQUEsTUFDVCxHQUFHLE9BQU87QUFBQSxJQUNaO0FBRUEsUUFBSSxXQUFXO0FBQ2YsVUFBTSxNQUFNLE9BQU8sV0FBbUI7QUFDcEMsVUFBSSxTQUFVO0FBQ2QsVUFBSTtBQUNGLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxjQUFNLHNCQUFzQixNQUFNLE9BQU87QUFBQSxNQUMzQyxTQUFTLE9BQU87QUFDZCxnQkFBUSxNQUFNLHdCQUF3QixLQUFLO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sZUFBZSxFQUFDLFFBQVEsTUFBTSxPQUFNO0FBQzFDLFVBQU0sTUFBTyxXQUFxQztBQUNsRCxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsU0FBSztBQUFBLE1BQ0g7QUFBQSxNQUNBLE1BQU07QUFDSixZQUFJLEtBQUssb0JBQW9CLFNBQVUsTUFBSyxJQUFJLGtCQUFrQjtBQUFBLE1BQ3BFO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFDQSxTQUFLLGlCQUFpQixZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxZQUFZO0FBRTFFLFVBQU0sY0FBYyxRQUFRLGNBQWM7QUFDMUMsUUFBSSxRQUErQztBQUNuRCxRQUFJLE9BQU8sU0FBUyxXQUFXLEtBQUssY0FBYyxHQUFHO0FBQ25ELFlBQU0sWUFBWSxLQUFLLElBQUksS0FBTSxXQUFXO0FBQzVDLGNBQVEsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsU0FBUztBQUFBLElBQzNEO0FBRUEsV0FBTyxNQUFNO0FBQ1gsaUJBQVc7QUFDWCxZQUFNLE1BQU07QUFDWixVQUFJLFVBQVUsS0FBTSxlQUFjLEtBQUs7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7OztBQ3ZNQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYk8sTUFBTSxjQUFOLE1BQWtCO0FBQUEsSUFDZjtBQUFBLElBQ0EsWUFBWTtBQUFBLElBQ1osV0FBVztBQUFBLElBRW5CLGNBQWM7QUFDWixXQUFLLFFBQVEsWUFBWTtBQUFBLFFBQ3ZCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFhLFVBQXlCO0FBQ3BDLFVBQUk7QUFDRixjQUFNLE1BQU0sTUFBTSxLQUFLLE1BQU0sS0FBSztBQUFBLFVBQ2hDLEtBQUs7QUFBQSxRQUNQLENBQUM7QUFDRCxhQUFLLFlBQVksSUFBSSxPQUFPLFNBQVMsS0FBSztBQUFBLE1BQzVDLFFBQVE7QUFDTixhQUFLLFlBQVk7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFBQSxJQUVPLG9CQUEwQjtBQUMvQixXQUFLLE1BQU0sT0FBTztBQUNsQixXQUFLLFdBQVc7QUFDaEIsVUFBSSxLQUFLLFdBQVc7QUFDbEIsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNyRTtBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQW1CO0FBQ3hCLGFBQU8sS0FBSyxNQUFNLFFBQVE7QUFBQSxJQUM1QjtBQUFBLElBRU8sYUFBc0I7QUFDM0IsWUFBTSxRQUFRLEtBQUssTUFBTSxXQUFXO0FBQ3BDLFVBQUksQ0FBQyxTQUFTLEtBQUssWUFBWSxLQUFLLFdBQVc7QUFDN0MsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNyRTtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxlQUE0RDtBQUNsRSxVQUFJLEtBQUssTUFBTSxRQUFRLEVBQUcsUUFBTztBQUNqQyxZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsVUFBSSxDQUFDLE9BQU8sQ0FBQyxPQUFPLElBQUksVUFBVSxVQUFXLFFBQU87QUFDcEQsYUFBTyxFQUFFLEtBQUssSUFBSTtBQUFBLElBQ3BCO0FBQUEsSUFFTyxZQUFrQjtBQUN2QixZQUFNLEtBQUssS0FBSyxhQUFhO0FBQzdCLFVBQUksQ0FBQyxHQUFJO0FBQ1QsWUFBTSxFQUFFLEtBQUssSUFBSSxJQUFJO0FBQ3JCLFlBQU0sTUFBTSxJQUFJO0FBRWhCLFlBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFVBQUksT0FBTztBQUNYLFVBQUksVUFBVSxlQUFlLEtBQUssR0FBRztBQUNyQyxVQUFJLFVBQVUsNkJBQTZCLEtBQUssTUFBTSxLQUFLO0FBRTNELFdBQUssS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNsQyxXQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBRXhELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxHQUFHO0FBQ2hCLFVBQUksTUFBTSxHQUFHO0FBQ2IsVUFBSSxLQUFLLE1BQU0sS0FBSztBQUFBLElBQ3RCO0FBQUEsSUFFTyxhQUFtQjtBQUN4QixZQUFNLEtBQUssS0FBSyxhQUFhO0FBQzdCLFVBQUksQ0FBQyxHQUFJO0FBQ1QsWUFBTSxFQUFFLEtBQUssSUFBSSxJQUFJO0FBQ3JCLFlBQU0sTUFBTSxJQUFJO0FBR2hCLFlBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFVBQUksT0FBTztBQUNYLFVBQUksVUFBVSxlQUFlLEtBQUssR0FBRztBQUNyQyxVQUFJLFVBQVUsNkJBQTZCLEtBQUssTUFBTSxJQUFJO0FBQzFELFVBQUksVUFBVSw2QkFBNkIsS0FBSyxNQUFNLElBQUk7QUFFMUQsV0FBSyxLQUFLLGVBQWUsTUFBTyxHQUFHO0FBQ25DLFdBQUssS0FBSyx3QkFBd0IsTUFBTSxNQUFNLElBQUk7QUFDbEQsV0FBSyxLQUFLLDZCQUE2QixNQUFPLE1BQU0sSUFBSTtBQUV4RCxVQUFJLFFBQVEsSUFBSTtBQUNoQixXQUFLLFFBQVEsR0FBRztBQUNoQixVQUFJLE1BQU0sR0FBRztBQUNiLFVBQUksS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUNwQjtBQUFBLElBRU8sWUFBa0I7QUFDdkIsWUFBTSxLQUFLLEtBQUssYUFBYTtBQUM3QixVQUFJLENBQUMsR0FBSTtBQUNULFlBQU0sRUFBRSxLQUFLLElBQUksSUFBSTtBQUNyQixZQUFNLE1BQU0sSUFBSTtBQUdoQixZQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsWUFBTSxVQUFVLElBQUksV0FBVztBQUMvQixVQUFJLE9BQU87QUFDWCxVQUFJLFVBQVUsZUFBZSxJQUFJLEdBQUc7QUFDcEMsVUFBSSxVQUFVLDZCQUE2QixJQUFJLE1BQU0sR0FBRztBQUV4RCxZQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsYUFBTyxPQUFPO0FBQ2QsYUFBTyxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3hDLGFBQU8sVUFBVSw2QkFBNkIsSUFBSSxNQUFNLEdBQUc7QUFFM0QsY0FBUSxLQUFLLGVBQWUsTUFBTyxHQUFHO0FBQ3RDLGNBQVEsS0FBSyx3QkFBd0IsTUFBTSxNQUFNLElBQUk7QUFDckQsY0FBUSxLQUFLLDZCQUE2QixNQUFPLE1BQU0sSUFBSTtBQUUzRCxVQUFJLFFBQVEsTUFBTTtBQUNsQixhQUFPLFFBQVEsT0FBTztBQUN0QixjQUFRLFFBQVEsR0FBRztBQUNuQixVQUFJLE1BQU0sR0FBRztBQUNiLFVBQUksS0FBSyxNQUFNLElBQUk7QUFBQSxJQUNyQjtBQUFBLElBRU8sWUFBa0I7QUFDdkIsWUFBTSxLQUFLLEtBQUssYUFBYTtBQUM3QixVQUFJLENBQUMsR0FBSTtBQUNULFlBQU0sRUFBRSxLQUFLLElBQUksSUFBSTtBQUNyQixZQUFNLE1BQU0sSUFBSTtBQUdoQixZQUFNLFFBQVEsQ0FBQyxLQUFLLFFBQVEsS0FBSyxNQUFNO0FBQ3ZDLFlBQU0sUUFBUSxDQUFDLEdBQUcsUUFBUTtBQUN4QixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixZQUFJLE9BQU8sTUFBTSxNQUFNLElBQUksU0FBUztBQUNwQyxZQUFJLFVBQVUsZUFBZSxJQUFJLE1BQU0sTUFBTSxNQUFNLElBQUk7QUFDdkQsWUFBSSxVQUFVLDZCQUE2QixHQUFHLE1BQU0sTUFBTSxPQUFPLEdBQUc7QUFFcEUsYUFBSyxLQUFLLGVBQWUsTUFBTyxNQUFNLE1BQU0sSUFBSTtBQUNoRCxhQUFLLEtBQUssd0JBQXdCLFFBQVEsTUFBTSxNQUFNLElBQUksTUFBTSxNQUFNLE9BQU8sSUFBSTtBQUNqRixhQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxNQUFNLE9BQU8sSUFBSTtBQUVyRSxZQUFJLFFBQVEsSUFBSTtBQUNoQixhQUFLLFFBQVEsR0FBRztBQUNoQixZQUFJLE1BQU0sTUFBTSxNQUFNLElBQUk7QUFDMUIsWUFBSSxLQUFLLE1BQU0sTUFBTSxPQUFPLEdBQUc7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sZ0JBQXNCO0FBQzNCLFlBQU0sS0FBSyxLQUFLLGFBQWE7QUFDN0IsVUFBSSxDQUFDLEdBQUk7QUFDVCxZQUFNLEVBQUUsS0FBSyxJQUFJLElBQUk7QUFDckIsWUFBTSxNQUFNLElBQUk7QUFFaEIsWUFBTSxNQUFNLElBQUksaUJBQWlCO0FBQ2pDLFlBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxVQUFVLGVBQWUsS0FBSyxHQUFHO0FBQ3JDLFVBQUksVUFBVSw2QkFBNkIsS0FBSyxNQUFNLEdBQUc7QUFDekQsVUFBSSxVQUFVLDZCQUE2QixLQUFLLE1BQU0sSUFBSTtBQUUxRCxXQUFLLEtBQUssZUFBZSxNQUFPLEdBQUc7QUFDbkMsV0FBSyxLQUFLLHdCQUF3QixNQUFNLE1BQU0sSUFBSTtBQUNsRCxXQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBRXhELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxHQUFHO0FBQ2hCLFVBQUksTUFBTSxHQUFHO0FBQ2IsVUFBSSxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3BCO0FBQUEsSUFFTyxjQUFvQjtBQUN6QixZQUFNLEtBQUssS0FBSyxhQUFhO0FBQzdCLFVBQUksQ0FBQyxHQUFJO0FBQ1QsWUFBTSxFQUFFLEtBQUssSUFBSSxJQUFJO0FBQ3JCLFlBQU0sTUFBTSxJQUFJO0FBRWhCLFlBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFVBQUksT0FBTztBQUNYLFVBQUksVUFBVSxlQUFlLEtBQUssR0FBRztBQUNyQyxVQUFJLFVBQVUsNkJBQTZCLElBQUksTUFBTSxJQUFJO0FBRXpELFdBQUssS0FBSyxlQUFlLE1BQU0sR0FBRztBQUNsQyxXQUFLLEtBQUssNkJBQTZCLE1BQU8sTUFBTSxJQUFJO0FBRXhELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxHQUFHO0FBQ2hCLFVBQUksTUFBTSxHQUFHO0FBQ2IsVUFBSSxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3BCO0FBQUEsSUFFTyxjQUFvQjtBQUN6QixZQUFNLEtBQUssS0FBSyxhQUFhO0FBQzdCLFVBQUksQ0FBQyxHQUFJO0FBQ1QsWUFBTSxFQUFFLEtBQUssSUFBSSxJQUFJO0FBQ3JCLFlBQU0sTUFBTSxJQUFJO0FBRWhCLFlBQU0sUUFBUSxDQUFDLFFBQVEsUUFBUSxRQUFRLE1BQU07QUFDN0MsWUFBTSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQ3pCLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFlBQUksT0FBTztBQUNYLGNBQU0sS0FBSyxNQUFNLElBQUk7QUFDckIsWUFBSSxVQUFVLGVBQWUsTUFBTSxFQUFFO0FBRXJDLGFBQUssS0FBSyxlQUFlLE1BQU8sRUFBRTtBQUNsQyxhQUFLLEtBQUssd0JBQXdCLE1BQU0sS0FBSyxJQUFJO0FBQ2pELGFBQUssS0FBSyw2QkFBNkIsTUFBTyxLQUFLLElBQUk7QUFFdkQsWUFBSSxRQUFRLElBQUk7QUFDaEIsYUFBSyxRQUFRLEdBQUc7QUFDaEIsWUFBSSxNQUFNLEVBQUU7QUFDWixZQUFJLEtBQUssS0FBSyxJQUFJO0FBQUEsTUFDcEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFlBQU0sS0FBSyxLQUFLLGFBQWE7QUFDN0IsVUFBSSxDQUFDLEdBQUk7QUFDVCxZQUFNLEVBQUUsS0FBSyxJQUFJLElBQUk7QUFDckIsWUFBTSxNQUFNLElBQUk7QUFFaEIsT0FBQyxLQUFLLEdBQUcsRUFBRSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQzlCLGNBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFlBQUksT0FBTztBQUNYLGNBQU0sS0FBSyxNQUFNLElBQUk7QUFDckIsWUFBSSxVQUFVLGVBQWUsTUFBTSxFQUFFO0FBQ3JDLGFBQUssS0FBSyxlQUFlLE1BQU0sRUFBRTtBQUNqQyxhQUFLLEtBQUssNkJBQTZCLE1BQU8sS0FBSyxJQUFJO0FBQ3ZELFlBQUksUUFBUSxJQUFJO0FBQ2hCLGFBQUssUUFBUSxHQUFHO0FBQ2hCLFlBQUksTUFBTSxFQUFFO0FBQ1osWUFBSSxLQUFLLEtBQUssSUFBSTtBQUFBLE1BQ3BCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxVQUFnQjtBQUNyQixXQUFLLE1BQU0sUUFBUTtBQUFBLElBQ3JCO0FBQUEsRUFDRjs7O0FDdFBPLE1BQU0sYUFBK0M7QUFBQSxJQUMxRCxXQUFXO0FBQUEsTUFDVCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsVUFBVTtBQUFBLE1BQ1IsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBLFlBQVk7QUFBQSxNQUNWLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxNQUNiLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxJQUNmO0FBQUEsRUFDRjtBQUVPLE1BQU0sb0JBQXVDO0FBQUEsSUFDbEQ7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLHNCQUFzQjtBQUFBLE1BQ3RCLGFBQWE7QUFBQSxNQUNiLHNCQUFzQjtBQUFBLE1BQ3RCLFVBQ0U7QUFBQSxNQUNGLGVBQ0U7QUFBQSxNQUNGLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsWUFBWTtBQUFBLE1BQ1osc0JBQXNCO0FBQUEsTUFDdEIsYUFBYTtBQUFBLE1BQ2Isc0JBQXNCO0FBQUEsTUFDdEIsVUFDRTtBQUFBLE1BQ0YsZUFDRTtBQUFBLE1BQ0YsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixzQkFBc0I7QUFBQSxNQUN0QixhQUFhO0FBQUEsTUFDYixzQkFBc0I7QUFBQSxNQUN0QixVQUNFO0FBQUEsTUFDRixlQUNFO0FBQUEsTUFDRixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLHNCQUFzQjtBQUFBLE1BQ3RCLGFBQWE7QUFBQSxNQUNiLHNCQUFzQjtBQUFBLE1BQ3RCLFVBQ0U7QUFBQSxNQUNGLGVBQ0U7QUFBQSxNQUNGLE1BQU07QUFBQSxJQUNSO0FBQUEsRUFDRjtBQTRCTyxXQUFTLDJCQUEyQixrQkFBa0M7QUFDM0UsV0FBTyxRQUFRO0FBQUEsRUFDakI7QUFFTyxXQUFTLG1CQUFtQixrQkFBMEIsTUFBNEI7QUFDdkYsV0FBTyxPQUFPLEtBQUssY0FBYyxLQUFLLEtBQUssbUJBQW1CLEtBQUssU0FBUztBQUFBLEVBQzlFO0FBUU8sV0FBUyxzQkFBc0Isa0JBQTBCLE1BQTRCO0FBQzFGLFVBQU0sYUFBYSxLQUFLLElBQUksS0FBSyxhQUFhLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxXQUFXLElBQUk7QUFDbkYsV0FBTyxPQUFPLEtBQUssS0FBSyxnQkFBZ0IsSUFBSTtBQUFBLEVBQzlDO0FBS08sV0FBUyxnQkFDZCxrQkFDQSxNQUNBLGlCQUNRO0FBQ1IsVUFBTSxjQUFjLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxHQUFLLGVBQWUsQ0FBQztBQUVoRSxVQUFNLE1BQU0sTUFBTSxLQUFLLElBQUksS0FBSyxXQUFXLElBQUksSUFBSSxLQUFLLElBQUksYUFBYSxJQUFJLElBQUksS0FBSyxJQUFJLG1CQUFtQixHQUFLLElBQUk7QUFDdEgsV0FBTyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksS0FBSyxHQUFHLENBQUM7QUFBQSxFQUN6QztBQU1PLFdBQVMsZ0JBQ2QsT0FDQSxrQkFDQSxNQUNBLGlCQUNRO0FBQ1IsUUFBSSxTQUFTLEVBQUcsUUFBTztBQUN2QixVQUFNLFFBQVEsc0JBQXNCLGtCQUFrQixJQUFJO0FBQzFELFVBQU0sV0FBVyxnQkFBZ0Isa0JBQWtCLE1BQU0sZUFBZTtBQUV4RSxRQUFJLFFBQVEsT0FBTztBQUVqQixZQUFNLElBQUksUUFBUTtBQUNsQixZQUFNLE9BQU8sSUFBSSxLQUFLLElBQUksSUFBSTtBQUM5QixhQUFPLFdBQVc7QUFBQSxJQUNwQjtBQUdBLFVBQU0sUUFBUSxRQUFRO0FBQ3RCLFdBQU8sV0FBVyxLQUFLLElBQUksT0FBTyxLQUFLLENBQUM7QUFBQSxFQUMxQztBQUtPLFdBQVMsdUJBQ2QsZ0JBQ0EsZUFDQSxNQUNBLGlCQUNRO0FBQ1IsUUFBSSxlQUFlLFNBQVMsRUFBRyxRQUFPO0FBRXRDLFFBQUksV0FBVztBQUNmLFFBQUksV0FBVztBQUVmLGVBQVcsTUFBTSxnQkFBZ0I7QUFDL0IsWUFBTSxXQUFXLGdCQUFnQixHQUFHLE9BQU8sZUFBZSxNQUFNLGVBQWU7QUFDL0UsWUFBTSxPQUFPLFdBQVcsR0FBRztBQUMzQixrQkFBWSxPQUFPO0FBQ25CLGtCQUFZLEdBQUcsT0FBTyxHQUFHO0FBQUEsSUFDM0I7QUFFQSxRQUFJLFlBQVksS0FBTSxRQUFPO0FBQzdCLFVBQU0sUUFBUSxLQUFLLEtBQUssV0FBVyxRQUFRO0FBRTNDLFVBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxLQUFLLE9BQU8sSUFBSSxRQUFRLFFBQVEsR0FBRyxDQUFDLENBQUM7QUFDN0UsV0FBTztBQUFBLEVBQ1Q7QUFFTyxNQUFNLGdCQUE2QztBQUFBLElBQ3hELGNBQWM7QUFBQSxNQUNaLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQSxlQUFlO0FBQUEsTUFDYixJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0EsbUJBQW1CO0FBQUEsTUFDakIsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBLFdBQVc7QUFBQSxNQUNULElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQSxhQUFhO0FBQUEsTUFDWCxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUNFO0FBQUEsSUFDSjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLG1CQUFvQztBQUFBLElBQy9DO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUNFO0FBQUEsSUFDSjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGlCQUEyQjtBQUFBLElBQ3RDO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsRUFDRjs7O0FDeFJBLE1BQU0sYUFBYTtBQUNuQixNQUFNLFdBQVc7QUFFVixNQUFNLGtCQUFOLE1BQXNCO0FBQUEsSUFDbkI7QUFBQSxJQUNBO0FBQUEsSUFDQSxRQUFRO0FBQUEsSUFDUixTQUFTO0FBQUEsSUFFakIsWUFBWSxRQUEyQjtBQUNyQyxXQUFLLFNBQVM7QUFDZCxZQUFNLE1BQU0sT0FBTyxXQUFXLElBQUk7QUFDbEMsVUFBSSxDQUFDLEtBQUs7QUFDUixjQUFNLElBQUksTUFBTSx1Q0FBdUM7QUFBQSxNQUN6RDtBQUNBLFdBQUssTUFBTTtBQUNYLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVPLFNBQWU7QUFDcEIsWUFBTSxNQUFNLEtBQUssSUFBSSxPQUFPLG9CQUFvQixHQUFHLENBQUM7QUFDcEQsWUFBTSxPQUFPLEtBQUssT0FBTyxzQkFBc0I7QUFDL0MsV0FBSyxRQUFRLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUyxHQUFHO0FBQzVDLFdBQUssU0FBUyxLQUFLLElBQUksSUFBSSxLQUFLLFVBQVUsR0FBRztBQUM3QyxXQUFLLE9BQU8sUUFBUSxLQUFLLE1BQU0sS0FBSyxRQUFRLEdBQUc7QUFDL0MsV0FBSyxPQUFPLFNBQVMsS0FBSyxNQUFNLEtBQUssU0FBUyxHQUFHO0FBQ2pELFdBQUssSUFBSSxhQUFhLEtBQUssR0FBRyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBQUEsSUFDNUM7QUFBQSxJQUVPLE9BQU8sS0FBb0IsMkJBQXlDO0FBQ3pFLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxJQUFJLEtBQUs7QUFFZixZQUFNLE9BQU87QUFDYixZQUFNLE9BQU87QUFDYixZQUFNLE9BQU87QUFDYixZQUFNLE9BQU87QUFDYixZQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksSUFBSSxPQUFPLElBQUk7QUFDMUMsWUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLElBQUksT0FBTyxJQUFJO0FBRTFDLFlBQU0sTUFBTSxDQUFDLFVBQWtCLE9BQVEsS0FBSyxJQUFJLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDLElBQUksYUFBYztBQUNoRyxZQUFNLE1BQU0sQ0FBQyxTQUFpQixPQUFPLFFBQVMsS0FBSyxJQUFJLFVBQVUsS0FBSyxJQUFJLEdBQUcsSUFBSSxDQUFDLElBQUksV0FBWTtBQUdsRyxVQUFJLFVBQVUsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUN4QixVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFHdkIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxLQUFLLFlBQVksS0FBSyxHQUFHO0FBQ3ZDLGNBQU0sSUFBSSxJQUFJLENBQUM7QUFDZixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxJQUFJO0FBQ2xCLFlBQUksT0FBTyxHQUFHLE9BQU8sS0FBSztBQUMxQixZQUFJLE9BQU87QUFBQSxNQUNiO0FBQ0EsZUFBUyxJQUFJLEdBQUcsS0FBSyxVQUFVLEtBQUssS0FBSztBQUN2QyxjQUFNLElBQUksSUFBSSxDQUFDO0FBQ2YsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLE1BQU0sQ0FBQztBQUNsQixZQUFJLE9BQU8sT0FBTyxPQUFPLENBQUM7QUFDMUIsWUFBSSxPQUFPO0FBQUEsTUFDYjtBQUdBLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLE1BQU0sSUFBSTtBQUNyQixVQUFJLE9BQU8sTUFBTSxPQUFPLEtBQUs7QUFDN0IsVUFBSSxPQUFPLE9BQU8sT0FBTyxPQUFPLEtBQUs7QUFDckMsVUFBSSxPQUFPO0FBR1gsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZO0FBQ2hCLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxLQUFLLFlBQVksS0FBSyxHQUFHO0FBQ3ZDLFlBQUksU0FBUyxHQUFHLENBQUMsS0FBSyxJQUFJLENBQUMsR0FBRyxPQUFPLFFBQVEsRUFBRTtBQUFBLE1BQ2pEO0FBRUEsVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVLElBQUksT0FBTyxRQUFRLEdBQUc7QUFDcEMsVUFBSSxPQUFPLENBQUMsS0FBSyxLQUFLLENBQUM7QUFDdkIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsWUFBWSxHQUFHLENBQUM7QUFDN0IsVUFBSSxRQUFRO0FBRVosWUFBTSxVQUFVLElBQUksV0FBVyxTQUFTO0FBR3hDLFVBQUksU0FBUztBQUNYLFlBQUksS0FBSztBQUNULFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsWUFBSSxVQUFVO0FBQ2QsY0FBTSxVQUFVO0FBQ2hCLGlCQUFTLElBQUksR0FBRyxLQUFLLFNBQVMsS0FBSztBQUNqQyxnQkFBTSxJQUFLLElBQUksVUFBVztBQUMxQixnQkFBTSxNQUFNLGdCQUFnQixHQUFHLDJCQUEyQixJQUFJLE1BQU0sSUFBSSxVQUFVO0FBQ2xGLGdCQUFNLElBQUksSUFBSSxDQUFDO0FBQ2YsZ0JBQU0sSUFBSSxJQUFJLEdBQUc7QUFDakIsY0FBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLEdBQUcsQ0FBQztBQUFBLGNBQ3ZCLEtBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxRQUN0QjtBQUNBLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWSxDQUFDLENBQUM7QUFHbEIsY0FBTSxZQUFZLHNCQUFzQiwyQkFBMkIsSUFBSSxJQUFJO0FBQzNFLFlBQUksYUFBYSxZQUFZO0FBQzNCLGdCQUFNLEtBQUssSUFBSSxTQUFTO0FBQ3hCLGNBQUksY0FBYztBQUNsQixjQUFJLFlBQVk7QUFDaEIsY0FBSSxVQUFVO0FBQ2QsY0FBSSxPQUFPLElBQUksSUFBSTtBQUNuQixjQUFJLE9BQU8sSUFBSSxPQUFPLEtBQUs7QUFDM0IsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxVQUFJLFNBQVM7QUFDWCxZQUFJLEtBQUs7QUFFVCxjQUFNLFdBQVcsSUFBSSxxQkFBcUIsR0FBRyxNQUFNLEdBQUcsT0FBTyxLQUFLO0FBQ2xFLGlCQUFTLGFBQWEsR0FBRywwQkFBMEI7QUFDbkQsaUJBQVMsYUFBYSxHQUFHLHlCQUF5QjtBQUNsRCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksSUFBSSxXQUFXLENBQUMsRUFBRSxLQUFLLEdBQUcsT0FBTyxLQUFLO0FBQ3JELG1CQUFXLE1BQU0sSUFBSSxZQUFZO0FBQy9CLGNBQUksT0FBTyxJQUFJLEdBQUcsS0FBSyxHQUFHLElBQUksR0FBRyxZQUFZLENBQUM7QUFBQSxRQUNoRDtBQUNBLGNBQU0sU0FBUyxJQUFJLFdBQVcsSUFBSSxXQUFXLFNBQVMsQ0FBQztBQUN2RCxZQUFJLE9BQU8sSUFBSSxPQUFPLEtBQUssR0FBRyxPQUFPLEtBQUs7QUFDMUMsWUFBSSxVQUFVO0FBQ2QsWUFBSSxLQUFLO0FBR1QsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLFdBQVcsUUFBUSxDQUFDLElBQUksUUFBUTtBQUNsQyxnQkFBTSxJQUFJLElBQUksR0FBRyxLQUFLO0FBQ3RCLGdCQUFNLElBQUksSUFBSSxHQUFHLFlBQVk7QUFDN0IsY0FBSSxRQUFRLEVBQUcsS0FBSSxPQUFPLEdBQUcsQ0FBQztBQUFBLGNBQ3pCLEtBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxRQUN0QixDQUFDO0FBQ0QsWUFBSSxPQUFPO0FBR1gsWUFBSSxZQUFZO0FBQ2hCLGlCQUFTLElBQUksR0FBRyxJQUFJLElBQUksV0FBVyxRQUFRLEtBQUssR0FBRztBQUNqRCxnQkFBTSxLQUFLLElBQUksV0FBVyxDQUFDO0FBQzNCLGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxJQUFJLEdBQUcsS0FBSyxHQUFHLElBQUksR0FBRyxZQUFZLEdBQUcsS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2hFLGNBQUksS0FBSztBQUFBLFFBQ1g7QUFHQSxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksU0FBUyxlQUFVLE9BQU8sUUFBUSxHQUFHLE9BQU8sRUFBRTtBQUNsRCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxTQUFTLFlBQVksT0FBTyxRQUFRLEdBQUcsT0FBTyxFQUFFO0FBQ3BELFlBQUksUUFBUTtBQUFBLE1BQ2QsT0FBTztBQUVMLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxTQUFTLDZCQUE2QixPQUFPLFFBQVEsS0FBSyxPQUFPLFFBQVEsSUFBSTtBQUFBLE1BQ25GO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQy9LTyxNQUFNLHNCQUFOLE1BQTBCO0FBQUEsSUFDdkI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0EsVUFBVTtBQUFBLElBQ1YsUUFBa0IsQ0FBQztBQUFBLElBRXBCLFFBQVE7QUFBQSxJQUNSLFNBQVM7QUFBQSxJQUNULFVBQVU7QUFBQSxJQUNWLFVBQVU7QUFBQSxJQUNWLGdCQUFnQjtBQUFBLElBRXZCLFlBQVksUUFBMkI7QUFDckMsV0FBSyxTQUFTO0FBQ2QsWUFBTSxNQUFNLE9BQU8sV0FBVyxJQUFJO0FBQ2xDLFVBQUksQ0FBQyxLQUFLO0FBQ1IsY0FBTSxJQUFJLE1BQU0sd0NBQXdDO0FBQUEsTUFDMUQ7QUFDQSxXQUFLLE1BQU07QUFFWCxXQUFLLFVBQVUsSUFBSSxNQUFNO0FBQ3pCLFdBQUssUUFBUSxTQUFTLE1BQU07QUFDMUIsYUFBSyxVQUFVO0FBQUEsTUFDakI7QUFDQSxXQUFLLFFBQVEsTUFBTTtBQUduQixZQUFNLFFBQVEsQ0FBQyxXQUFXLFdBQVcsV0FBVyxTQUFTO0FBQ3pELGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxLQUFLO0FBQzVCLGNBQU0sS0FBSyxLQUFLLElBQUksSUFBSSxRQUFRLEtBQUssSUFBSTtBQUN6QyxjQUFNLEtBQUssS0FBSyxJQUFJLElBQUksUUFBUSxLQUFLLElBQUk7QUFDekMsY0FBTSxLQUFLLEtBQUssSUFBSSxJQUFJLFFBQVEsSUFBSSxJQUFJO0FBQ3hDLGFBQUssTUFBTSxLQUFLO0FBQUEsVUFDZCxHQUFHLEtBQUssS0FBSyxNQUFNLEVBQUU7QUFBQSxVQUNyQixHQUFHLEtBQUssS0FBSyxNQUFNLEVBQUU7QUFBQSxVQUNyQixHQUFHLE9BQU8sS0FBSyxLQUFLLE1BQU0sRUFBRSxLQUFLO0FBQUEsVUFDakMsT0FBUSxJQUFJLFFBQVMsS0FBSyxLQUFLO0FBQUEsVUFDL0IsTUFBTSxNQUFNLElBQUksTUFBTSxNQUFNO0FBQUEsUUFDOUIsQ0FBQztBQUFBLE1BQ0g7QUFFQSxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFTyxTQUFlO0FBQ3BCLFlBQU0sTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ3BELFlBQU0sT0FBTyxLQUFLLE9BQU8sc0JBQXNCO0FBQy9DLFdBQUssUUFBUSxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsT0FBTyxVQUFVO0FBQzFELFdBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLFVBQVUsT0FBTyxXQUFXO0FBRTdELFdBQUssT0FBTyxRQUFRLEtBQUssTUFBTSxLQUFLLFFBQVEsR0FBRztBQUMvQyxXQUFLLE9BQU8sU0FBUyxLQUFLLE1BQU0sS0FBSyxTQUFTLEdBQUc7QUFDakQsV0FBSyxJQUFJLGFBQWEsS0FBSyxHQUFHLEdBQUcsS0FBSyxHQUFHLENBQUM7QUFHMUMsWUFBTSxtQkFBbUIsS0FBSyxVQUFVLE9BQU8sS0FBSyxTQUFTO0FBQzdELFlBQU0sV0FBVyxLQUFLLFNBQVMsT0FBTyxDQUFDO0FBRXZDLFVBQUksVUFBVTtBQUVaLGFBQUssVUFBVSxLQUFLLFFBQVE7QUFDNUIsYUFBSyxXQUFXLEtBQUssU0FBUyxPQUFPLE9BQU87QUFDNUMsYUFBSyxnQkFBZ0IsS0FBSyxJQUFJLEtBQUssUUFBUSxPQUFPLEtBQUssU0FBUyxPQUFPLElBQUk7QUFBQSxNQUM3RSxXQUFXLGtCQUFrQjtBQUUzQixhQUFLLFVBQVUsS0FBSyxRQUFRO0FBQzVCLGFBQUssVUFBVSxLQUFLLFNBQVM7QUFDN0IsYUFBSyxnQkFBZ0IsS0FBSyxLQUFLLEtBQUssUUFBUSxPQUFPLE1BQU0sS0FBSyxTQUFTLElBQUk7QUFBQSxNQUM3RSxPQUFPO0FBRUwsYUFBSyxVQUFVLEtBQUssUUFBUTtBQUM1QixhQUFLLFVBQVUsS0FBSyxTQUFTO0FBQzdCLGFBQUssZ0JBQWdCLEtBQUssSUFBSSxLQUFLLFFBQVEsT0FBTyxLQUFLLFNBQVMsS0FBSztBQUFBLE1BQ3ZFO0FBQ0EsV0FBSyxnQkFBZ0IsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssS0FBSyxhQUFhLENBQUM7QUFBQSxJQUNyRTtBQUFBLElBRU8sY0FBYyxJQUFZLElBQXNDO0FBQ3JFLGFBQU87QUFBQSxRQUNMLEdBQUcsS0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLFFBQzVCLEdBQUcsS0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLE1BQzlCO0FBQUEsSUFDRjtBQUFBLElBRU8sa0JBQWtCLElBQVksSUFBb0I7QUFDdkQsWUFBTSxLQUFLLEtBQUssS0FBSztBQUNyQixZQUFNLEtBQUssS0FBSyxLQUFLO0FBQ3JCLGFBQU8sS0FBSyxNQUFNLElBQUksRUFBRSxJQUFJLEtBQUs7QUFBQSxJQUNuQztBQUFBLElBRU8sT0FBTyxLQUFvQixlQUE4QjtBQUM5RCxZQUFNLE1BQU0sS0FBSztBQUNqQixZQUFNLElBQUksS0FBSztBQUNmLFlBQU0sSUFBSSxLQUFLO0FBR2YsVUFBSSxZQUFZO0FBQ2hCLFVBQUksU0FBUyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBRXZCLFVBQUksS0FBSyxTQUFTO0FBQ2hCLGNBQU0sWUFBWSxLQUFLLFFBQVEsUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLFFBQVEsTUFBTTtBQUN0RSxjQUFNLGFBQWEsSUFBSSxLQUFLLElBQUksR0FBRyxDQUFDO0FBQ3BDLFlBQUksUUFBUTtBQUNaLFlBQUksUUFBUTtBQUNaLFlBQUksS0FBSztBQUNULFlBQUksS0FBSztBQUNULFlBQUksYUFBYSxXQUFXO0FBQzFCLGtCQUFRLElBQUk7QUFDWixnQkFBTSxJQUFJLFNBQVM7QUFBQSxRQUNyQixPQUFPO0FBQ0wsa0JBQVEsSUFBSTtBQUNaLGdCQUFNLElBQUksU0FBUztBQUFBLFFBQ3JCO0FBQ0EsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjO0FBQ2xCLFlBQUksVUFBVSxLQUFLLFNBQVMsSUFBSSxJQUFJLE9BQU8sS0FBSztBQUNoRCxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBR0EsaUJBQVcsS0FBSyxLQUFLLE9BQU87QUFDMUIsY0FBTSxVQUFVLE9BQU8sT0FBTyxLQUFLLElBQUksSUFBSSxhQUFhLE1BQU0sRUFBRSxLQUFLO0FBQ3JFLFlBQUksY0FBYyxVQUFVO0FBQzVCLFlBQUksWUFBWSxFQUFFO0FBQ2xCLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxFQUFFLElBQUksR0FBRyxFQUFFLElBQUksR0FBRyxFQUFFLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUM3QyxZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQ0EsVUFBSSxjQUFjO0FBR2xCLFdBQUssWUFBWSxLQUFLLEdBQUc7QUFHekIsVUFBSSxJQUFJLGlCQUFpQixNQUFNO0FBQzdCLGFBQUssa0JBQWtCLEtBQUssR0FBRztBQUFBLE1BQ2pDO0FBR0EsV0FBSyxrQkFBa0IsS0FBSyxLQUFLLGFBQWE7QUFHOUMsVUFBSSxJQUFJLFVBQVUsV0FBVyxJQUFJLFVBQVUsaUJBQWlCLElBQUksVUFBVSxhQUFhO0FBQ3JGLGFBQUssd0JBQXdCLEtBQUssS0FBSyxhQUFhO0FBQUEsTUFDdEQ7QUFHQSxVQUFJLElBQUksT0FBTyxTQUFTLEdBQUc7QUFDekIsYUFBSyx3QkFBd0IsS0FBSyxHQUFHO0FBQUEsTUFDdkM7QUFHQSxXQUFLLGtCQUFrQixLQUFLLEdBQUc7QUFHL0IsVUFBSSxJQUFJLGFBQWE7QUFDbkIsYUFBSyxvQkFBb0IsS0FBSyxHQUFHO0FBQUEsTUFDbkM7QUFBQSxJQUNGO0FBQUEsSUFFUSxZQUFZLEtBQStCLEtBQTBCO0FBQzNFLFVBQUksS0FBSztBQUNULFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFFaEIsWUFBTSxPQUFPLEtBQUssSUFBSSxLQUFLLE9BQU8sS0FBSyxNQUFNLElBQUk7QUFDakQsZUFBUyxPQUFPLEdBQUcsUUFBUSxHQUFHLFFBQVE7QUFDcEMsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLLFNBQVMsT0FBTyxLQUFLLGdCQUFnQixHQUFLLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbkYsWUFBSSxPQUFPO0FBQUEsTUFDYjtBQUdBLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxLQUFLLFVBQVUsTUFBTSxLQUFLLE9BQU87QUFDNUMsVUFBSSxPQUFPLEtBQUssVUFBVSxNQUFNLEtBQUssT0FBTztBQUM1QyxVQUFJLE9BQU8sS0FBSyxTQUFTLEtBQUssVUFBVSxJQUFJO0FBQzVDLFVBQUksT0FBTyxLQUFLLFNBQVMsS0FBSyxVQUFVLElBQUk7QUFDNUMsVUFBSSxPQUFPO0FBR1gsWUFBTSxRQUFRLEtBQUssZ0JBQWdCO0FBQ25DLFVBQUksY0FBYztBQUNsQixlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixjQUFNLElBQUssSUFBSSxLQUFNLEtBQUssS0FBSyxJQUFJLElBQUksYUFBYTtBQUNwRCxjQUFNLE1BQU0sSUFBSSxNQUFNLElBQUksSUFBSTtBQUM5QixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sS0FBSyxVQUFVLEtBQUssSUFBSSxDQUFDLElBQUksT0FBTyxLQUFLLFVBQVUsS0FBSyxJQUFJLENBQUMsSUFBSSxLQUFLO0FBQ2pGLFlBQUksT0FBTyxLQUFLLFVBQVUsS0FBSyxJQUFJLENBQUMsS0FBSyxRQUFRLE1BQU0sS0FBSyxVQUFVLEtBQUssSUFBSSxDQUFDLEtBQUssUUFBUSxJQUFJO0FBQ2pHLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFDQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxrQkFBa0IsS0FBK0IsS0FBMEI7QUFDakYsWUFBTSxZQUFZLElBQUk7QUFDdEIsWUFBTSxRQUFRLE9BQU8sT0FBTyxLQUFLLElBQUksSUFBSSxhQUFhLEdBQUc7QUFDekQsWUFBTSxTQUFTLEtBQUssaUJBQWlCLE1BQU0sWUFBWSxPQUFPO0FBRTlELFVBQUksS0FBSztBQUNULFVBQUksMkJBQTJCO0FBRy9CLFlBQU0sU0FBUyxJQUFJO0FBQUEsUUFDakIsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLFFBQ0wsS0FBSyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFBQSxRQUNMO0FBQUEsTUFDRjtBQUNBLGFBQU8sYUFBYSxHQUFHLHVCQUF1QixPQUFPLFNBQVMsR0FBRztBQUNqRSxhQUFPLGFBQWEsTUFBTSxzQkFBc0IsT0FBTyxTQUFTLEdBQUc7QUFDbkUsYUFBTyxhQUFhLE1BQU0sc0JBQXNCLE9BQU8sU0FBUyxHQUFHO0FBQ25FLGFBQU8sYUFBYSxHQUFHLHVCQUF1QjtBQUU5QyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLLFNBQVMsUUFBUSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzFELFVBQUksS0FBSztBQUdULFlBQU0sV0FBVyxLQUFLLGlCQUFpQixNQUFNLFlBQVksT0FBTztBQUNoRSxZQUFNLFNBQVMsQ0FBQyxNQUFNLEtBQUssS0FBSyxNQUFNLElBQUk7QUFDMUMsaUJBQVcsS0FBSyxRQUFRO0FBQ3RCLGNBQU0sT0FBTyxJQUFJO0FBQUEsVUFDZixLQUFLLFVBQVUsS0FBSyxJQUFJLENBQUMsSUFBSTtBQUFBLFVBQzdCLEtBQUssVUFBVSxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQUEsVUFDN0IsS0FBSyxVQUFVLEtBQUssSUFBSSxDQUFDLElBQUk7QUFBQSxVQUM3QixLQUFLLFVBQVUsS0FBSyxJQUFJLENBQUMsSUFBSTtBQUFBLFFBQy9CO0FBQ0EsYUFBSyxhQUFhLEdBQUcsdUJBQXVCO0FBQzVDLGFBQUssYUFBYSxLQUFLLHVCQUF1QixPQUFPLFNBQVMsR0FBRztBQUNqRSxhQUFLLGFBQWEsR0FBRyx1QkFBdUI7QUFFNUMsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWSxJQUFJLFlBQVk7QUFDaEMsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssVUFBVSxLQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsS0FBSyxVQUFVLEtBQUssSUFBSSxDQUFDLElBQUksUUFBUTtBQUN2RixZQUFJLE9BQU8sS0FBSyxVQUFVLEtBQUssSUFBSSxDQUFDLElBQUksVUFBVSxLQUFLLFVBQVUsS0FBSyxJQUFJLENBQUMsSUFBSSxRQUFRO0FBQ3ZGLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFHQSxVQUFJLElBQUksYUFBYSxNQUFNO0FBQ3pCLGNBQU0sU0FBUyxLQUFLLGlCQUFpQixPQUFPLElBQUksSUFBSSxjQUFjO0FBQ2xFLGNBQU0sWUFBWSxJQUFJO0FBQUEsVUFDcEIsS0FBSztBQUFBLFVBQ0wsS0FBSztBQUFBLFVBQ0w7QUFBQSxVQUNBLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMO0FBQUEsUUFDRjtBQUNBLGtCQUFVLGFBQWEsR0FBRyx1QkFBdUIsSUFBSSxhQUFhLElBQUksR0FBRztBQUN6RSxrQkFBVSxhQUFhLEtBQUssc0JBQXNCLElBQUksYUFBYSxJQUFJLEdBQUc7QUFDMUUsa0JBQVUsYUFBYSxHQUFHLHVCQUF1QjtBQUNqRCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLLFNBQVMsUUFBUSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzFELFlBQUksS0FBSztBQUFBLE1BQ1g7QUFFQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxLQUFLLEtBQTRCO0FBQ3ZDLGFBQU8sS0FBSyxJQUFJLElBQUksSUFBSSxLQUFLLEtBQUssYUFBYTtBQUFBLElBQ2pEO0FBQUEsSUFFUSxLQUFLLEtBQTRCO0FBQ3ZDLGFBQU8sS0FBSyxJQUFJLElBQUksSUFBSSxLQUFLLEtBQUssYUFBYTtBQUFBLElBQ2pEO0FBQUEsSUFFUSxrQkFDTixLQUNBLEtBQ0EsZUFDTTtBQUNOLFlBQU0sV0FBVyxLQUFLLEtBQUssR0FBRztBQUM5QixZQUFNLFdBQVcsS0FBSyxLQUFLLEdBQUc7QUFFOUIsVUFBSSxLQUFLO0FBR1QsWUFBTSxXQUFXLElBQUk7QUFBQSxRQUNuQixLQUFLO0FBQUEsUUFDTCxLQUFLO0FBQUEsUUFDTDtBQUFBLFFBQ0EsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLFFBQ0w7QUFBQSxNQUNGO0FBQ0EsZUFBUyxhQUFhLEdBQUcsMEJBQTBCO0FBQ25ELGVBQVMsYUFBYSxHQUFHLDBCQUEwQjtBQUNuRCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLLFNBQVMsVUFBVSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzVELFVBQUksS0FBSztBQUdULFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsVUFBSSxpQkFBaUIsQ0FBQyxJQUFJLGFBQWE7QUFDdkMsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLLFNBQVMsVUFBVSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzVELFVBQUksT0FBTztBQUNYLFVBQUksWUFBWSxDQUFDLENBQUM7QUFHbEIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksS0FBSyxTQUFTLEtBQUssU0FBUyxVQUFVLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDNUQsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZLENBQUMsQ0FBQztBQUdsQixVQUFJLENBQUMsZUFBZTtBQUNsQixZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYztBQUNsQixZQUFJLGFBQWE7QUFDakIsWUFBSSxTQUFTLHFCQUFxQixLQUFLLFNBQVMsS0FBSyxVQUFVLFdBQVcsQ0FBQztBQUUzRSxZQUFJLFlBQVksSUFBSTtBQUNsQixjQUFJLE9BQU87QUFDWCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxTQUFTLGlCQUFpQixLQUFLLFNBQVMsS0FBSyxVQUFVLFdBQVcsRUFBRTtBQUFBLFFBQzFFO0FBQUEsTUFDRjtBQUVBLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLHdCQUNOLEtBQ0EsS0FDQSxlQUNNO0FBQ04sWUFBTSxVQUFVLElBQUksb0JBQW9CO0FBQ3hDLFlBQU0sYUFDSixZQUFZLFNBQ1IsNkJBQ0EsWUFBWSxZQUNWLDZCQUNBO0FBRVIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixVQUFJLFVBQVU7QUFFZCxZQUFNLFFBQVE7QUFDZCxlQUFTLElBQUksR0FBRyxLQUFLLE9BQU8sS0FBSztBQUMvQixjQUFNLEtBQUssUUFBUyxJQUFJLFFBQVM7QUFDakMsY0FBTSxLQUFLLElBQUksaUJBQWlCLEVBQUU7QUFDbEMsY0FBTSxLQUFLLEtBQUssY0FBYyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQ3hDLFlBQUksTUFBTSxFQUFHLEtBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsWUFDN0IsS0FBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxNQUM1QjtBQUNBLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWSxDQUFDLENBQUM7QUFHbEIsWUFBTSxZQUFZLElBQUksaUJBQWlCLENBQUM7QUFDeEMsWUFBTSxhQUFhLEtBQUssY0FBYyxVQUFVLEdBQUcsVUFBVSxDQUFDO0FBRTlELFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLFdBQVcsR0FBRyxXQUFXLEdBQUcsR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3JELFVBQUksT0FBTztBQUVYLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksV0FBVyxHQUFHLFdBQVcsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDckQsVUFBSSxLQUFLO0FBRVQsVUFBSSxDQUFDLGlCQUFpQixJQUFJLFVBQVUsU0FBUztBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksU0FBUyxNQUFNLFdBQVcsSUFBSSxJQUFJLFdBQVcsSUFBSSxDQUFDO0FBQUEsTUFDeEQ7QUFFQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSx3QkFBd0IsS0FBK0IsS0FBMEI7QUFDdkYsVUFBSSxLQUFLO0FBQ1QsVUFBSSwyQkFBMkI7QUFHL0IsWUFBTSxhQUF5QyxDQUFDO0FBQ2hELFlBQU0sZUFBMkMsQ0FBQztBQUVsRCxpQkFBVyxLQUFLLElBQUksUUFBUTtBQUMxQixjQUFNLEtBQUssS0FBSyxjQUFjLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDdEMsWUFBSSxDQUFDLEVBQUUsT0FBTztBQUNaLHFCQUFXLEtBQUssRUFBRTtBQUFBLFFBQ3BCLFdBQVcsQ0FBQyxFQUFFLFFBQVE7QUFDcEIsdUJBQWEsS0FBSyxFQUFFO0FBQUEsUUFDdEI7QUFBQSxNQUNGO0FBRUEsVUFBSSxXQUFXLFNBQVMsR0FBRztBQUN6QixZQUFJLFVBQVU7QUFDZCxZQUFJLFdBQVc7QUFFZixZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLG1CQUFXLFFBQVEsQ0FBQyxJQUFJLFFBQVMsUUFBUSxJQUFJLElBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDLElBQUksSUFBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUMsQ0FBRTtBQUM3RixZQUFJLE9BQU87QUFHWCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLG1CQUFXLFFBQVEsQ0FBQyxJQUFJLFFBQVMsUUFBUSxJQUFJLElBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDLElBQUksSUFBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUMsQ0FBRTtBQUM3RixZQUFJLE9BQU87QUFBQSxNQUNiO0FBRUEsVUFBSSxhQUFhLFNBQVMsR0FBRztBQUMzQixZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLHFCQUFhLFFBQVEsQ0FBQyxJQUFJLFFBQVMsUUFBUSxJQUFJLElBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDLElBQUksSUFBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUMsQ0FBRTtBQUMvRixZQUFJLE9BQU87QUFFWCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLHFCQUFhLFFBQVEsQ0FBQyxJQUFJLFFBQVMsUUFBUSxJQUFJLElBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDLElBQUksSUFBSSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUMsQ0FBRTtBQUMvRixZQUFJLE9BQU87QUFBQSxNQUNiO0FBR0EsVUFBSSxJQUFJLGlCQUFpQixNQUFNO0FBQzdCLGNBQU0sTUFBTSxLQUFLLEtBQUssR0FBRztBQUN6QixjQUFNLFlBQVksS0FBSyxJQUFJLE1BQU0sS0FBSyxLQUFLLEtBQUssR0FBRyxJQUFJLElBQUk7QUFDM0QsY0FBTSxhQUFhO0FBQ25CLGlCQUFTLE1BQU0sR0FBRyxNQUFNLFlBQVksT0FBTztBQUN6QyxnQkFBTSxRQUFTLE1BQU0sYUFBYyxLQUFLLEtBQUssSUFBSSxJQUFJLGFBQWE7QUFDbEUsY0FBSSxjQUNGLFFBQVEsSUFDSixzQkFBc0IsT0FBTyxJQUFJLGNBQWMsTUFDL0Msc0JBQXNCLE9BQU8sSUFBSSxjQUFjO0FBQ3JELGNBQUksWUFBWSxJQUFJLElBQUksaUJBQWlCO0FBQ3pDLGNBQUksVUFBVTtBQUNkLG1CQUFTLElBQUksR0FBRyxLQUFLLElBQUksS0FBSztBQUM1QixrQkFBTSxPQUFPLElBQUk7QUFDakIsa0JBQU0sSUFBSSxNQUFNLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFDakQsa0JBQU0sSUFBSSxRQUFRLE9BQU87QUFDekIsa0JBQU0sSUFBSSxLQUFLLFVBQVUsS0FBSyxJQUFJLENBQUMsSUFBSTtBQUN2QyxrQkFBTSxJQUFJLEtBQUssVUFBVSxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQ3ZDLGdCQUFJLE1BQU0sRUFBRyxLQUFJLE9BQU8sR0FBRyxDQUFDO0FBQUEsZ0JBQ3ZCLEtBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxVQUN0QjtBQUNBLGNBQUksT0FBTztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBR0EsaUJBQVcsS0FBSyxJQUFJLFFBQVE7QUFDMUIsY0FBTSxLQUFLLEtBQUssY0FBYyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ3RDLFlBQUksRUFBRSxRQUFRO0FBRVosZ0JBQU0sU0FBUyxFQUFFLE9BQU8sUUFBUSxFQUFFLEtBQUssTUFBTTtBQUM3QyxjQUFJLFlBQVksU0FDWix1QkFBdUIsRUFBRSxLQUFLLE1BQzlCLHVCQUF1QixFQUFFLEtBQUs7QUFBQSxRQUNwQyxXQUFXLEVBQUUsT0FBTztBQUNsQixjQUFJLFlBQVksdUJBQXVCLEVBQUUsS0FBSztBQUFBLFFBQ2hELE9BQU87QUFDTCxjQUFJLFlBQVksc0JBQXNCLEVBQUUsUUFBUSxHQUFHO0FBQUEsUUFDckQ7QUFDQSxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksR0FBRyxHQUFHLEdBQUcsR0FBRyxFQUFFLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMxQyxZQUFJLEtBQUs7QUFBQSxNQUNYO0FBRUEsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsa0JBQWtCLEtBQStCLEtBQTBCO0FBQ2pGLFlBQU0sTUFBTSxLQUFLLEtBQUssR0FBRztBQUN6QixZQUFNLFdBQVcsSUFBSTtBQUVyQixVQUFJLEtBQUs7QUFHVCxZQUFNLFVBQVUsTUFBTSxNQUFNLEtBQUssSUFBSSxJQUFJLGFBQWEsR0FBRztBQUN6RCxZQUFNLFFBQVEsTUFBTTtBQUNwQixVQUFJLGNBQ0YsV0FBVyxNQUNQLHVCQUF1QixPQUFPLFdBQVcsR0FBRyxNQUM1Qyx1QkFBdUIsT0FBTyxVQUFVLElBQUk7QUFDbEQsVUFBSSxZQUFZLFdBQVcsTUFBTSxNQUFNO0FBQ3ZDLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxLQUFLLFNBQVMsS0FBSyxTQUFTLE9BQU8sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN6RCxVQUFJLE9BQU87QUFHWCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLLFNBQVMsS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3ZELFVBQUksS0FBSztBQUdULFVBQUksV0FBVyxNQUFNO0FBQ25CLFlBQUksY0FBYyx1QkFBdUIsV0FBVyxHQUFHO0FBQ3ZELFlBQUksWUFBWTtBQUNoQixZQUFJLGNBQWM7QUFDbEIsWUFBSSxhQUFhLEtBQUs7QUFDdEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLLFNBQVMsTUFBTSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDOUQsWUFBSSxPQUFPO0FBQ1gsWUFBSSxhQUFhO0FBQUEsTUFDbkIsT0FBTztBQUVMLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxlQUFlO0FBQ25CLFlBQUksU0FBUyxLQUFLLEtBQUssU0FBUyxLQUFLLE9BQU87QUFBQSxNQUM5QztBQUVBLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLG9CQUFvQixLQUErQixLQUEwQjtBQUNuRixZQUFNLEtBQUssS0FBSyxjQUFjLElBQUksT0FBTyxJQUFJLEtBQUs7QUFDbEQsWUFBTSxPQUFPLElBQUk7QUFFakIsVUFBSSxLQUFLO0FBR1QsVUFBSSxJQUFJLFVBQVUsU0FBUyxHQUFHO0FBQzVCLFlBQUksMkJBQTJCO0FBQy9CLFlBQUksY0FBYyxLQUFLO0FBQ3ZCLFlBQUksVUFBVTtBQUNkLGlCQUFTLElBQUksR0FBRyxJQUFJLElBQUksVUFBVSxRQUFRLEtBQUs7QUFDN0MsZ0JBQU0sS0FBSyxLQUFLLGNBQWMsSUFBSSxVQUFVLElBQUksQ0FBQyxFQUFFLEdBQUcsSUFBSSxVQUFVLElBQUksQ0FBQyxFQUFFLENBQUM7QUFDNUUsZ0JBQU0sS0FBSyxLQUFLLGNBQWMsSUFBSSxVQUFVLENBQUMsRUFBRSxHQUFHLElBQUksVUFBVSxDQUFDLEVBQUUsQ0FBQztBQUNwRSxnQkFBTSxPQUFPLElBQUksSUFBSSxVQUFVO0FBQy9CLGNBQUksY0FBYyxPQUFPO0FBQ3pCLGNBQUksWUFBWSxPQUFPO0FBQ3ZCLGNBQUksVUFBVTtBQUNkLGNBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQ3JCLGNBQUksT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQ3JCLGNBQUksT0FBTztBQUFBLFFBQ2I7QUFDQSxZQUFJLGNBQWM7QUFBQSxNQUNwQjtBQUdBLFlBQU0sUUFBUSxJQUFJLEtBQUssY0FBYztBQUNyQyxVQUFJLFVBQVUsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUN4QixVQUFJLE9BQU8sSUFBSSxTQUFTO0FBQ3hCLFVBQUksTUFBTSxJQUFJLGFBQWEsSUFBSSxLQUFLLEtBQUssSUFBSSxXQUFXLENBQUM7QUFFekQsVUFBSSwyQkFBMkI7QUFDL0IsWUFBTSxPQUFPLElBQUkscUJBQXFCLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxRQUFRLEdBQUc7QUFDaEUsV0FBSyxhQUFhLEdBQUcsU0FBUztBQUM5QixXQUFLLGFBQWEsTUFBTSxLQUFLLFNBQVM7QUFDdEMsV0FBSyxhQUFhLE1BQU0sS0FBSyxTQUFTO0FBQ3RDLFdBQUssYUFBYSxHQUFHLGVBQWU7QUFFcEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEdBQUcsUUFBUSxLQUFLLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDekMsVUFBSSxLQUFLO0FBRVQsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEdBQUcsUUFBUSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDMUMsVUFBSSxLQUFLO0FBRVQsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLEVBQ0Y7OztBQzVqQkEsTUFBTSxlQUFlO0FBQ3JCLE1BQU0scUJBQXFCO0FBRXBCLE1BQU0sZ0JBQU4sTUFBb0I7QUFBQSxJQUNsQixjQUErQixrQkFBa0IsQ0FBQztBQUFBLElBQ2xELGFBQXlCO0FBQUE7QUFBQSxJQUV6QixnQkFBZ0I7QUFBQSxJQUNoQixXQUFXO0FBQUEsSUFDWCxRQUFrQjtBQUFBO0FBQUEsSUFHbEIsWUFBWTtBQUFBO0FBQUEsSUFFWixhQUFhO0FBQUE7QUFBQSxJQUdiLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLFNBQVM7QUFBQTtBQUFBLElBQ1QsY0FBYztBQUFBLElBQ2QsWUFBWTtBQUFBLElBQ1osY0FBYztBQUFBLElBQ2QsWUFBd0MsQ0FBQztBQUFBO0FBQUEsSUFHekMsU0FBMkIsQ0FBQztBQUFBLElBQzVCLGFBQWdDLENBQUM7QUFBQSxJQUNqQyxjQUFjO0FBQUEsSUFDZCxtQkFBbUI7QUFBQSxJQUNuQixvQkFBb0I7QUFBQSxJQUNwQixpQkFBaUI7QUFBQTtBQUFBLElBQ2pCLGFBQWE7QUFBQTtBQUFBLElBQ2IsYUFBYTtBQUFBO0FBQUE7QUFBQSxJQUdiLGFBQWE7QUFBQSxJQUVaLG1CQUFtQjtBQUFBLElBQ25CLHFCQUFxQjtBQUFBLElBQ3JCLHFCQUFxQjtBQUFBLElBQ3JCLHFCQUFxQjtBQUFBLElBQ3JCO0FBQUEsSUFFUixZQUFZLFlBQTBCLENBQUMsR0FBRztBQUN4QyxXQUFLLFlBQVk7QUFDakIsV0FBSyxTQUFTLENBQUM7QUFBQSxJQUNqQjtBQUFBLElBRUEsSUFBVyxPQUFxQjtBQUM5QixhQUFPLFdBQVcsS0FBSyxVQUFVO0FBQUEsSUFDbkM7QUFBQSxJQUVBLElBQVcsS0FBYTtBQUN0QixhQUFPLDJCQUEyQixLQUFLLFlBQVksb0JBQW9CO0FBQUEsSUFDekU7QUFBQSxJQUVBLElBQVcsS0FBYTtBQUN0QixhQUFPLG1CQUFtQixLQUFLLFlBQVksc0JBQXNCLEtBQUssSUFBSTtBQUFBLElBQzVFO0FBQUE7QUFBQSxJQUdBLElBQVcsS0FBYTtBQUN0QixhQUFPLEtBQUssSUFBSSxNQUFNLEtBQUssZ0JBQWdCLEtBQUssRUFBRTtBQUFBLElBQ3BEO0FBQUE7QUFBQSxJQUdPLHNCQUFtRDtBQUN4RCxVQUFJLEtBQUssTUFBTSxLQUFLLEtBQUssS0FBTSxRQUFPO0FBQ3RDLFVBQUksS0FBSyxNQUFNLEtBQUssR0FBSSxRQUFPO0FBQy9CLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxTQUFTLFdBQXlCO0FBQ3ZDLFlBQU0sTUFBTSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksa0JBQWtCLFNBQVMsR0FBRyxTQUFTLENBQUM7QUFDekUsV0FBSyxjQUFjLGtCQUFrQixHQUFHO0FBQ3hDLFdBQUssYUFBYSxLQUFLLFlBQVk7QUFDbkMsV0FBSyxnQkFBZ0IsS0FBSyxZQUFZO0FBQ3RDLFdBQUssU0FBUztBQUFBLElBQ2hCO0FBQUEsSUFFTyxZQUFZLElBQXNCO0FBQ3ZDLFVBQUksS0FBSyxVQUFVLFNBQVM7QUFDMUIsYUFBSyxTQUFTO0FBQUEsTUFDaEI7QUFDQSxXQUFLLGFBQWE7QUFDbEIsV0FBSyxvQkFBb0I7QUFBQSxJQUMzQjtBQUFBLElBRU8saUJBQWlCLE9BQXFCO0FBQzNDLFdBQUssZ0JBQWdCLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxLQUFLLEtBQUssQ0FBQztBQUN4RCxVQUFJLEtBQUssVUFBVSxTQUFTO0FBQzFCLGFBQUssb0JBQW9CO0FBQUEsTUFDM0I7QUFBQSxJQUNGO0FBQUEsSUFFTyxXQUFpQjtBQUN0QixXQUFLLFFBQVE7QUFDYixXQUFLLFlBQVk7QUFDakIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxjQUFjO0FBQ25CLFdBQUssY0FBYztBQUNuQixXQUFLLFlBQVksQ0FBQztBQUNsQixXQUFLLFNBQVMsQ0FBQztBQUNmLFdBQUssYUFBYSxDQUFDO0FBQ25CLFdBQUssY0FBYztBQUNuQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGFBQWE7QUFDbEIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssVUFBVSxnQkFBZ0IsT0FBTztBQUFBLElBQ3hDO0FBQUE7QUFBQSxJQUdPLGlCQUF1QjtBQUM1QixXQUFLLFNBQVMsQ0FBQztBQUNmLFdBQUssYUFBYTtBQUNsQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLFdBQVc7QUFDaEIsV0FBSyxPQUFPO0FBRVosZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLEtBQUs7QUFDNUIsYUFBSyxLQUFLLElBQUksSUFBSSxJQUFJO0FBQUEsTUFDeEI7QUFFQSxXQUFLLFdBQVc7QUFBQSxJQUNsQjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQU9PLGlCQUFpQixJQUFZLFFBQWdCLEtBQUssSUFBOEI7QUFDckYsWUFBTSxRQUFRLEtBQUssSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLEVBQUUsQ0FBQztBQUM3QyxZQUFNLElBQUssSUFBSSxRQUFTO0FBRXhCLFlBQU0sTUFBTTtBQUNaLFlBQU0sUUFBUSxLQUFLO0FBQ25CLGFBQU87QUFBQSxRQUNMLEdBQUcsSUFBSSxLQUFLLElBQUksS0FBSztBQUFBLFFBQ3JCLEdBQUcsSUFBSSxLQUFLLElBQUksS0FBSztBQUFBLE1BQ3ZCO0FBQUEsSUFDRjtBQUFBLElBRVEsc0JBQTRCO0FBQ2xDLFdBQUssU0FBUztBQUNkLFlBQU0sSUFBSSxLQUFLLGlCQUFpQixLQUFLLE1BQU07QUFDM0MsV0FBSyxRQUFRLEVBQUU7QUFDZixXQUFLLFFBQVEsRUFBRTtBQUNmLFdBQUssWUFBWSxLQUFLLE1BQU0sQ0FBQyxFQUFFLEdBQUcsQ0FBQyxFQUFFLENBQUM7QUFDdEMsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUVPLFNBQWU7QUFDcEIsVUFBSSxLQUFLLFVBQVUsU0FBUztBQUMxQixhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUNBLFdBQUssUUFBUTtBQUNiLFdBQUssWUFBWTtBQUNqQixXQUFLLFNBQVM7QUFDZCxXQUFLLFlBQVksQ0FBQztBQUNsQixXQUFLLGFBQWEsS0FBSyxJQUFJLEdBQUssS0FBSyxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssRUFBRSxDQUFDO0FBQ2pFLFdBQUssVUFBVSxnQkFBZ0IsYUFBYTtBQUFBLElBQzlDO0FBQUEsSUFFTyxLQUFLLFFBQWdCLFNBQVMsT0FBYTtBQUNoRCxZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLEdBQUcsTUFBTSxDQUFDO0FBQzdDLFdBQUssY0FBYztBQUVuQixVQUFJLEtBQUssVUFBVSxTQUFTO0FBQzFCLGFBQUssb0JBQW9CO0FBQ3pCO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxZQUFZLEVBQUc7QUFFeEIsWUFBTSxRQUFRLEtBQUssS0FBSztBQUV4QixVQUFJLEtBQUssVUFBVSxlQUFlO0FBQ2hDLGFBQUssZ0JBQWdCLE9BQU8sTUFBTTtBQUFBLE1BQ3BDLFdBQVcsS0FBSyxVQUFVLGFBQWE7QUFDckMsYUFBSyxjQUFjLEtBQUs7QUFBQSxNQUMxQixXQUFXLEtBQUssVUFBVSxhQUFhO0FBQ3JDLGFBQUssY0FBYyxLQUFLO0FBQUEsTUFDMUIsV0FBVyxLQUFLLFVBQVUsZUFBZSxLQUFLLFVBQVUsV0FBVztBQUNqRSxhQUFLLGVBQWUsT0FBTyxNQUFNO0FBQUEsTUFDbkM7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBZ0IsT0FBZSxRQUF1QjtBQUU1RCxZQUFNLEtBQUssS0FBSyxpQkFBaUIsS0FBSyxNQUFNO0FBQzVDLFlBQU0sSUFBSSxLQUFLLE1BQU0sR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUMvQixZQUFNLFFBQVEsS0FBSyxJQUFJLEtBQUssT0FBTyxLQUFLLElBQUksTUFBTSxJQUFJLElBQUksSUFBSSxDQUFDO0FBQy9ELFdBQUssVUFBVSxRQUFRLFFBQVE7QUFFL0IsWUFBTSxJQUFJLEtBQUssaUJBQWlCLEtBQUssTUFBTTtBQUMzQyxXQUFLLFFBQVEsRUFBRTtBQUNmLFdBQUssUUFBUSxFQUFFO0FBQ2YsV0FBSyxZQUFZLEtBQUssTUFBTSxDQUFDLEVBQUUsR0FBRyxDQUFDLEVBQUUsQ0FBQztBQUV0QyxXQUFLLFVBQVUsS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLEdBQUcsRUFBRSxFQUFFLENBQUM7QUFDdEMsVUFBSSxLQUFLLFVBQVUsU0FBUyxHQUFJLE1BQUssVUFBVSxNQUFNO0FBR3JELFlBQU0sT0FBTyxLQUFLLE1BQU0sRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUNoQyxZQUFNLGFBQWEsS0FBSyxLQUFLLEtBQUssSUFBSSxNQUFNLElBQUk7QUFDaEQsV0FBSyxjQUFjLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxHQUFHLGFBQWEsSUFBSSxHQUFHLEdBQUcsSUFBSTtBQUV2RSxZQUFNLFVBQVUsS0FBSyxvQkFBb0I7QUFHekMsVUFBSSxZQUFZLGFBQWEsUUFBUSxLQUFLLEtBQUssTUFBTTtBQUNuRCxhQUFLLFFBQVE7QUFDYixhQUFLLGNBQWM7QUFDbkIsYUFBSyxhQUFhO0FBQ2xCLFlBQUksQ0FBQyxRQUFRO0FBQ1gsZUFBSyxVQUFVLGdCQUFnQixXQUFXO0FBQzFDLGVBQUssVUFBVSxtQkFBbUIsYUFBYTtBQUMvQyxlQUFLLFVBQVUsVUFBVSw0RUFBdUU7QUFBQSxRQUNsRztBQUNBO0FBQUEsTUFDRjtBQUdBLFVBQUksWUFBWSxVQUFVLEtBQUssVUFBVSxPQUFPO0FBQzlDLGFBQUssa0JBQWtCO0FBQ3ZCLGFBQUssUUFBUTtBQUNiLGFBQUssY0FBYztBQUNuQixhQUFLLFlBQVk7QUFDakIsWUFBSSxDQUFDLFFBQVE7QUFDWCxlQUFLLFVBQVUsZ0JBQWdCLFdBQVc7QUFDMUMsZUFBSyxVQUFVLFVBQVUscUVBQXFFO0FBQUEsUUFDaEc7QUFDQTtBQUFBLE1BQ0Y7QUFHQSxVQUFJLFlBQVksVUFBVSxLQUFLLFVBQVUsTUFBTTtBQUM3QyxhQUFLLFFBQVE7QUFDYixZQUFJLENBQUMsUUFBUTtBQUNYLGVBQUssVUFBVSxnQkFBZ0IsV0FBVztBQUMxQyxlQUFLLFVBQVUsVUFBVSx1RkFBa0Y7QUFBQSxRQUM3RztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxjQUFjLE9BQXFCO0FBQ3pDLFlBQU0sS0FBSyxLQUFLLGlCQUFpQixLQUFLLE1BQU07QUFDNUMsWUFBTSxJQUFJLEtBQUssTUFBTSxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQy9CLFlBQU0sUUFBUSxLQUFLLElBQUksR0FBSyxPQUFPLEtBQUssSUFBSSxNQUFNLElBQUksSUFBSSxJQUFJLENBQUM7QUFDL0QsV0FBSyxVQUFVLFFBQVEsUUFBUTtBQUUvQixVQUFJLEtBQUssU0FBUyxNQUFNO0FBQ3RCLGFBQUssY0FBYztBQUNuQjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLElBQUksS0FBSyxpQkFBaUIsS0FBSyxNQUFNO0FBQzNDLFdBQUssUUFBUSxFQUFFO0FBQ2YsV0FBSyxRQUFRLEVBQUU7QUFDZixXQUFLLFlBQVksS0FBSyxNQUFNLENBQUMsRUFBRSxHQUFHLENBQUMsRUFBRSxDQUFDO0FBQ3RDLFlBQU0sT0FBTyxLQUFLLE1BQU0sRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUNoQyxXQUFLLGNBQWMsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLEdBQUcsR0FBRyxJQUFJO0FBRXpGLFdBQUssVUFBVSxLQUFLLEVBQUUsR0FBRyxFQUFFLEdBQUcsR0FBRyxFQUFFLEVBQUUsQ0FBQztBQUN0QyxVQUFJLEtBQUssVUFBVSxTQUFTLEdBQUksTUFBSyxVQUFVLE1BQU07QUFBQSxJQUN2RDtBQUFBLElBRVEsY0FBYyxPQUFxQjtBQUN6QyxXQUFLLGFBQWEsS0FBSyxJQUFJLEtBQUssS0FBSyxhQUFhLFFBQVEsSUFBSTtBQUFBLElBQ2hFO0FBQUEsSUFFUSxvQkFBMEI7QUFDaEMsV0FBSyxTQUFTLENBQUM7QUFDZixZQUFNLFlBQVksS0FBSyxNQUFNLEtBQUssT0FBTyxLQUFLLEtBQUs7QUFDbkQsWUFBTSxRQUFRLEtBQUs7QUFDbkIsWUFBTSxNQUFNLHNCQUFzQixLQUFLLFlBQVksc0JBQXNCLEtBQUssSUFBSTtBQUVsRixlQUFTLElBQUksR0FBRyxJQUFJLGNBQWMsS0FBSztBQUNyQyxjQUFNLElBQUksS0FBSyxlQUFlO0FBQzlCLGNBQU0sYUFBYSxJQUFJLElBQUk7QUFDM0IsY0FBTSxRQUFRLGFBQWE7QUFHM0IsY0FBTSxPQUFPLEtBQUssSUFBSSxJQUFJLE9BQU8sSUFBSTtBQUNyQyxjQUFNLFNBQVUsT0FBTyxLQUFLLE1BQU0sSUFBSSxJQUFLO0FBRTNDLGNBQU0sU0FBUyxhQUFhO0FBQzVCLGNBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLE1BQU0sUUFBUSxNQUFNO0FBQ3RELGNBQU0sV0FBVztBQUdqQixjQUFNLFlBQVksUUFBUSxLQUFLLElBQUksVUFBVSxJQUFJO0FBQ2pELGNBQU0sbUJBQW1CLFFBQ3JCLE9BQU8sUUFBUSxJQUFJLGFBQWEsT0FDaEM7QUFHSixjQUFNLGdCQUFnQixRQUNsQixLQUFLLElBQUksUUFBUSxLQUFLLEtBQUssTUFBTSxPQUFPLElBQUksYUFBYSxJQUFJLElBQzdEO0FBRUosY0FBTSxhQUNKLEtBQUssS0FBSyxRQUNULFFBQVEsSUFBSSxhQUFhLE9BQU8sU0FBUyxRQUFRLEtBQUssSUFBSSxNQUFNLEtBQUssS0FBSyxJQUFJO0FBRWpGLGFBQUssT0FBTyxLQUFLO0FBQUEsVUFDZixJQUFJO0FBQUEsVUFDSjtBQUFBLFVBQ0E7QUFBQSxVQUNBLEdBQUcsU0FBUyxLQUFLLElBQUksUUFBUTtBQUFBLFVBQzdCLEdBQUcsU0FBUyxLQUFLLElBQUksUUFBUTtBQUFBLFVBQzdCLE9BQU87QUFBQSxVQUNQLFFBQVE7QUFBQSxVQUNSLGNBQWMsUUFBUSxJQUFJLEtBQUssSUFBSSxVQUFVLEtBQUs7QUFBQSxVQUNsRCxjQUFjLFFBQVEsSUFBSSxhQUFhO0FBQUEsVUFDdkMsV0FBVyxnQkFBZ0I7QUFBQSxVQUMzQixhQUFhLFlBQVksT0FBTyxhQUFhO0FBQUEsVUFDN0MsYUFBYSxPQUFPLEtBQUssSUFBSSxHQUFHLFVBQVUsSUFBSTtBQUFBLFVBQzlDLGdCQUFnQjtBQUFBLFVBQ2hCLFFBQVE7QUFBQSxVQUNSO0FBQUEsVUFDQSxXQUFXLFdBQVcsU0FBUztBQUFBLFVBQy9CLFdBQVcsTUFBTSxLQUFLLElBQUksS0FBSyxJQUFJLE1BQU0sVUFBVSxHQUFHLElBQUk7QUFBQSxVQUMxRCxNQUFNO0FBQUEsVUFDTixNQUFNLE9BQU8sSUFBSSxLQUFLLElBQUksVUFBVSxLQUFLO0FBQUEsVUFDekMsT0FBTztBQUFBLFFBQ1QsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFlLE9BQWUsUUFBdUI7QUFFM0QsWUFBTSxjQUFjLFFBQVE7QUFDNUIsVUFBSSxLQUFLLFlBQVksb0JBQW9CO0FBQ3ZDLGFBQUssWUFBWSxLQUFLLElBQUksb0JBQW9CLEtBQUssWUFBWSxXQUFXO0FBQUEsTUFDNUU7QUFFQSxZQUFNLE1BQU0sc0JBQXNCLEtBQUssWUFBWSxzQkFBc0IsS0FBSyxJQUFJO0FBQ2xGLFlBQU0sT0FBTztBQUFBLFFBQ1gsS0FBSztBQUFBLFFBQ0wsS0FBSyxZQUFZO0FBQUEsUUFDakIsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLE1BQ1A7QUFDQSxXQUFLLGNBQWM7QUFFbkIsVUFBSSxPQUFPLEtBQUssa0JBQWtCO0FBQ2hDLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssb0JBQW9CLEtBQUs7QUFBQSxNQUNoQztBQUdBLFlBQU0sU0FBUyxnQkFBZ0IsS0FBSyxZQUFZLHNCQUFzQixLQUFLLE1BQU0sS0FBSyxVQUFVO0FBQ2hHLFlBQU0sY0FBYyxLQUFLLElBQUksR0FBRyxPQUFPLEtBQUssSUFBSSxHQUFHLE1BQU0sQ0FBQztBQUMxRCxZQUFNLGtCQUFrQixLQUFLLElBQUksR0FBRyxLQUFLLElBQUksYUFBYSxJQUFJLENBQUM7QUFDL0QsV0FBSyxtQkFBbUIsa0JBQWtCLEtBQUssa0JBQWtCLEtBQUssSUFBSSxHQUFHLFFBQVEsR0FBRztBQUd4RixVQUFJLEtBQUssWUFBWSxNQUFNLEtBQUs7QUFDOUIsYUFBSyxhQUFhLEtBQUssSUFBSSxHQUFHLEtBQUssYUFBYSxRQUFRLElBQUk7QUFBQSxNQUM5RDtBQUdBLFVBQUksQ0FBQyxRQUFRO0FBQ1gsWUFBSSxDQUFDLEtBQUssc0JBQXNCLEtBQUssYUFBYSxNQUFNLE1BQU07QUFDNUQsZUFBSyxxQkFBcUI7QUFDMUIsZUFBSyxVQUFVLG1CQUFtQixlQUFlO0FBQUEsUUFDbkQ7QUFDQSxZQUFJLEtBQUssVUFBVSxlQUFlLEtBQUssYUFBYSxNQUFNLE1BQU07QUFDOUQsZUFBSyxRQUFRO0FBQ2IsZUFBSyxhQUFhO0FBQ2xCLGVBQUssVUFBVSxnQkFBZ0IsU0FBUztBQUN4QyxjQUFJLENBQUMsS0FBSyxvQkFBb0I7QUFDNUIsaUJBQUsscUJBQXFCO0FBQzFCLGlCQUFLLFVBQVUsbUJBQW1CLG1CQUFtQjtBQUFBLFVBQ3ZEO0FBQ0EsZUFBSyxVQUFVLFVBQVUsaUZBQWlGO0FBQUEsUUFDNUc7QUFDQSxZQUFJLENBQUMsS0FBSyxzQkFBc0IsS0FBSyxhQUFhLE1BQU0sTUFBTTtBQUM1RCxlQUFLLHFCQUFxQjtBQUMxQixlQUFLLFVBQVUsbUJBQW1CLFdBQVc7QUFBQSxRQUMvQztBQUFBLE1BQ0YsV0FBVyxLQUFLLFVBQVUsZUFBZSxLQUFLLGFBQWEsTUFBTSxNQUFNO0FBQ3JFLGFBQUssUUFBUTtBQUNiLGFBQUssYUFBYTtBQUFBLE1BQ3BCO0FBRUEsV0FBSyxhQUFhLEtBQUssSUFBSSxHQUFHLEtBQUssYUFBYSxRQUFRLElBQUk7QUFHNUQsVUFBSSxLQUFLLFlBQVksS0FBSyxvQkFBb0IsUUFBUSxLQUFLLFdBQVcsV0FBVyxHQUFHO0FBQ2xGLGFBQUssbUJBQW1CLEtBQUs7QUFFN0IsY0FBTSxZQUFZLEtBQUssSUFBSSxLQUFLLFlBQVksT0FBTyxLQUFLLFlBQVksUUFBUSxHQUFHLElBQUk7QUFDbkYsY0FBTSxlQUFlLEtBQUssSUFBSSxNQUFNLFFBQVEsSUFBSSxVQUFVO0FBQzFELGFBQUssV0FBVyxLQUFLO0FBQUEsVUFDbkIsT0FBTyxLQUFLO0FBQUEsVUFDWjtBQUFBLFVBQ0E7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNIO0FBR0EsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE9BQU8sUUFBUSxLQUFLO0FBQzNDLGNBQU0sSUFBSSxLQUFLLE9BQU8sQ0FBQztBQUN2QixZQUFJLENBQUMsRUFBRSxPQUFPO0FBRVosZ0JBQU0sSUFBSSxLQUFLO0FBQ2YsZ0JBQU0sUUFBUSxLQUFLLElBQUksS0FBSyxJQUFJLElBQUk7QUFDcEMsZ0JBQU0sTUFBTSxFQUFFLGNBQWMsU0FBUyxPQUFPLEVBQUUsYUFBYTtBQUMzRCxnQkFBTSxNQUFNLEtBQUssS0FBSyxJQUFJLEVBQUUsZUFBZSxPQUFPLEVBQUUsYUFBYTtBQUNqRSxZQUFFLElBQUksTUFBTSxLQUFLLElBQUksR0FBRztBQUN4QixZQUFFLElBQUksTUFBTSxLQUFLLElBQUksR0FBRztBQUN4QixZQUFFLE9BQU8sS0FBSyxJQUFJLEdBQUcsT0FBTyxJQUFJLElBQUk7QUFDcEMsWUFBRSxRQUFRLEtBQUssSUFBSSxNQUFNLE9BQU8sSUFBSSxLQUFLO0FBQUEsUUFDM0MsV0FBVyxDQUFDLEVBQUUsUUFBUTtBQUVwQixnQkFBTSxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssWUFBWSxLQUFLLElBQUksTUFBTSxFQUFFLGNBQWMsQ0FBQztBQUUxRSxnQkFBTSxZQUFZLEVBQUUsUUFBUSxPQUFPLEtBQUssS0FBSztBQUM3QyxnQkFBTSxRQUNKLEtBQUssS0FDTCxLQUFLLElBQUksT0FBTyxLQUFLLEVBQUUsSUFBSSxFQUFFLFlBQVk7QUFDM0MsWUFBRSxJQUFJLFFBQVEsS0FBSyxJQUFJLFNBQVM7QUFDaEMsWUFBRSxJQUFJLFFBQVEsS0FBSyxJQUFJLFNBQVM7QUFDaEMsWUFBRSxPQUFPLE9BQU8sUUFBUSxPQUFPLFFBQVEsT0FBTztBQUM5QyxZQUFFLFFBQVE7QUFFVixjQUFJLFFBQVEsR0FBRztBQUNiLGNBQUUsU0FBUztBQUNYLGNBQUUsWUFBWSxLQUFLLE1BQU0sRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUNqQyxjQUFFLE9BQU87QUFBQSxVQUNYO0FBQUEsUUFDRixPQUFPO0FBRUwsWUFBRSxhQUFhLEVBQUUsWUFBWSxRQUFRO0FBRXJDLGdCQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssS0FBSyxLQUFLLEVBQUUsY0FBYyxJQUFJLFFBQVEsS0FBSyxJQUFJLElBQUksS0FBSyxTQUFTLEVBQUU7QUFDakcsWUFBRSxXQUFXLFVBQVUsRUFBRSxVQUFVLEtBQUssSUFBSSxHQUFHLFFBQVEsR0FBRztBQUMxRCxZQUFFLElBQUksRUFBRSxTQUFTLEtBQUssSUFBSSxFQUFFLFNBQVM7QUFDckMsWUFBRSxJQUFJLEVBQUUsU0FBUyxLQUFLLElBQUksRUFBRSxTQUFTO0FBRXJDLFlBQUUsT0FBTyxLQUFLLElBQUksTUFBTSxLQUFLLGlCQUFpQixJQUFJO0FBQ2xELFlBQUUsUUFBUSxPQUFPLEtBQUssaUJBQWlCO0FBQUEsUUFDekM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQy9jTyxNQUFNLGdCQUFOLE1BQW9CO0FBQUEsSUFDakI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFRCxTQUEyQztBQUFBLElBQzNDLGdCQUFnQjtBQUFBLElBQ2hCLG9CQUFvQjtBQUFBLElBQ3BCLGVBQWU7QUFBQSxJQUNmLGtCQUEyQztBQUFBLElBRTFDLGVBQTRCLENBQUM7QUFBQSxJQUM3QixnQkFBa0M7QUFBQSxJQUNsQyxhQUFhO0FBQUEsSUFDYixrQkFBa0I7QUFBQTtBQUFBLElBR2xCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRVIsWUFDRSxLQUNBLFVBQ0EsT0FDQSxVQUNBLE9BQ0E7QUFDQSxXQUFLLE1BQU07QUFDWCxXQUFLLFdBQVc7QUFDaEIsV0FBSyxRQUFRO0FBQ2IsV0FBSyxXQUFXO0FBQ2hCLFdBQUssUUFBUTtBQUViLFdBQUssaUJBQWlCLEtBQUssUUFBUSxlQUFlO0FBQ2xELFdBQUssUUFBUSxLQUFLLFFBQVEsS0FBSztBQUMvQixXQUFLLGFBQWEsS0FBSyxRQUFRLFdBQVc7QUFDMUMsV0FBSyxpQkFBaUIsS0FBSyxRQUFRLGdCQUFnQjtBQUNuRCxXQUFLLFlBQVksS0FBSyxRQUFRLGNBQWM7QUFDNUMsV0FBSyxhQUFhLEtBQUssUUFBUSxlQUFlO0FBQzlDLFdBQUssZ0JBQWdCLEtBQUssUUFBUSxrQkFBa0I7QUFDcEQsV0FBSyxhQUFhLEtBQUssUUFBUSxXQUFXO0FBQzFDLFdBQUssZ0JBQWdCLEtBQUssUUFBUSxjQUFjO0FBQ2hELFdBQUssWUFBWSxLQUFLLFFBQVEsVUFBVTtBQUN4QyxXQUFLLGFBQWEsS0FBSyxRQUFRLFdBQVc7QUFDMUMsV0FBSyxjQUFjLEtBQUssUUFBUSxZQUFZO0FBQzVDLFdBQUssbUJBQW1CLEtBQUssUUFBUSxpQkFBaUI7QUFDdEQsV0FBSyxrQkFBa0IsS0FBSyxRQUFRLHFCQUFxQjtBQUN6RCxXQUFLLGlCQUFpQixLQUFLLFFBQVEsZUFBZTtBQUNsRCxXQUFLLG9CQUFvQixLQUFLLFFBQVEsbUJBQW1CO0FBQ3pELFdBQUssZUFBZSxLQUFLLFFBQVEsYUFBYTtBQUU5QyxXQUFLLGdCQUFnQixLQUFLLFFBQVEsY0FBYztBQUNoRCxXQUFLLGdCQUFnQixLQUFLLFFBQVEsY0FBYztBQUNoRCxXQUFLLG1CQUFtQixLQUFLLFFBQVEsa0JBQWtCO0FBQ3ZELFdBQUssa0JBQWtCLEtBQUssUUFBUSxnQkFBZ0I7QUFDcEQsV0FBSyxrQkFBa0IsS0FBSyxRQUFRLGdCQUFnQjtBQUVwRCxXQUFLLFlBQVksS0FBSyxRQUFRLGNBQWM7QUFDNUMsV0FBSyxnQkFBZ0IsS0FBSyxRQUFRLG9CQUFvQjtBQUN0RCxXQUFLLGdCQUFnQixTQUFTLGlCQUFpQiw0QkFBNEI7QUFDM0UsV0FBSyxtQkFBbUIsS0FBSyxRQUFRLGlCQUFpQjtBQUN0RCxXQUFLLG9CQUFvQixLQUFLLFFBQVEsa0JBQWtCO0FBQ3hELFdBQUssaUJBQWlCLEtBQUssUUFBUSxvQkFBb0I7QUFDdkQsV0FBSyxjQUFjLEtBQUssUUFBUSxZQUFZO0FBQzVDLFdBQUssYUFBYSxLQUFLLFFBQVEsV0FBVztBQUMxQyxXQUFLLGdCQUFnQixTQUFTLGlCQUFpQixXQUFXO0FBRTFELFdBQUssZUFBZSxLQUFLLFFBQVEsb0JBQW9CO0FBQ3JELFdBQUssZUFBZSxLQUFLLFFBQVEsYUFBYTtBQUM5QyxXQUFLLGNBQWMsS0FBSyxRQUFRLFlBQVk7QUFDNUMsV0FBSyxlQUFlLEtBQUssUUFBUSxhQUFhO0FBQzlDLFdBQUssZ0JBQWdCLEtBQUssUUFBUSx1QkFBdUI7QUFDekQsV0FBSyxpQkFBaUIsS0FBSyxRQUFRLGVBQWU7QUFDbEQsV0FBSyxrQkFBa0IsS0FBSyxRQUFRLGlCQUFpQjtBQUVyRCxXQUFLLGlCQUFpQixLQUFLLFFBQVEsZUFBZTtBQUNsRCxXQUFLLGlCQUFpQixLQUFLLFFBQVEsZUFBZTtBQUNsRCxXQUFLLGdCQUFnQixLQUFLLFFBQVEsY0FBYztBQUNoRCxXQUFLLGlCQUFpQixLQUFLLFFBQVEsZ0JBQWdCO0FBRW5ELFdBQUssaUJBQWlCLEtBQUssUUFBUSxlQUFlO0FBQ2xELFdBQUssaUJBQWlCLEtBQUssUUFBUSxlQUFlO0FBQ2xELFdBQUssZUFBZSxLQUFLLFFBQVEsYUFBYTtBQUM5QyxXQUFLLGdCQUFnQixLQUFLLFFBQVEsY0FBYztBQUNoRCxXQUFLLGVBQWUsS0FBSyxRQUFRLGFBQWE7QUFDOUMsV0FBSyxtQkFBbUIsS0FBSyxRQUFRLGlCQUFpQjtBQUN0RCxXQUFLLG1CQUFtQixLQUFLLFFBQVEsa0JBQWtCO0FBQ3ZELFdBQUssbUJBQW1CLEtBQUssUUFBUSxrQkFBa0I7QUFFdkQsV0FBSyxrQkFBa0IsS0FBSyxRQUFRLGdCQUFnQjtBQUNwRCxXQUFLLGlCQUFpQixLQUFLLFFBQVEsZUFBZTtBQUNsRCxXQUFLLHFCQUFxQixLQUFLLFFBQVEsb0JBQW9CO0FBRTNELFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssV0FBVztBQUNoQixXQUFLLGFBQWE7QUFDbEIsV0FBSyxrQkFBa0I7QUFBQSxJQUN6QjtBQUFBLElBRVEsUUFBUSxJQUF5QjtBQUN2QyxZQUFNLEtBQUssU0FBUyxlQUFlLEVBQUU7QUFDckMsVUFBSSxDQUFDLEdBQUksT0FBTSxJQUFJLE1BQU0sd0JBQXdCLEVBQUUsRUFBRTtBQUNyRCxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFdBQUssZUFBZSxZQUFZO0FBQ2hDLGlCQUFXLFNBQVMsa0JBQWtCO0FBQ3BDLGNBQU0sT0FBTyxTQUFTLGNBQWMsS0FBSztBQUN6QyxhQUFLLFlBQVk7QUFFakIsY0FBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLGFBQUssWUFBWTtBQUNqQixhQUFLLGNBQWMsTUFBTTtBQUV6QixjQUFNLE1BQU0sU0FBUyxjQUFjLEtBQUs7QUFDeEMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYyxNQUFNO0FBRXhCLGFBQUssWUFBWSxJQUFJO0FBQ3JCLGFBQUssWUFBWSxHQUFHO0FBQ3BCLGFBQUssZUFBZSxZQUFZLElBQUk7QUFBQSxNQUN0QztBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQW1CO0FBRXpCLFdBQUssV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlDLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxpQkFBaUI7QUFBQSxNQUN4QixDQUFDO0FBR0QsV0FBSyxlQUFlLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUNuRCxVQUFFLGdCQUFnQjtBQUNsQixhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLGdCQUFnQjtBQUNyQixhQUFLLFdBQVcsVUFBVSxPQUFPLFFBQVE7QUFBQSxNQUMzQyxDQUFDO0FBRUQsZUFBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3ZDLGFBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUFBLE1BQ3hDLENBQUM7QUFHRCxXQUFLLGNBQWMsaUJBQWlCLFNBQVMsTUFBTTtBQUNqRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLGdCQUFnQixVQUFVLE9BQU8sUUFBUTtBQUFBLE1BQ2hELENBQUM7QUFDRCxXQUFLLG1CQUFtQixpQkFBaUIsU0FBUyxNQUFNO0FBQ3RELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssZ0JBQWdCLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDN0MsQ0FBQztBQUNELFdBQUssZ0JBQWdCLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUNwRCxZQUFJLEVBQUUsV0FBVyxLQUFLLGlCQUFpQjtBQUNyQyxlQUFLLGdCQUFnQixVQUFVLElBQUksUUFBUTtBQUFBLFFBQzdDO0FBQUEsTUFDRixDQUFDO0FBR0QsV0FBSyxVQUFVLGlCQUFpQixTQUFTLE1BQU07QUFDN0MsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLE1BQU0sV0FBVztBQUN0QixhQUFLLGFBQWE7QUFBQSxNQUNwQixDQUFDO0FBR0QsV0FBSyxrQkFBa0IsaUJBQWlCLFNBQVMsTUFBTTtBQUNyRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLFNBQVMsZUFBZTtBQUM3QixhQUFLLGlCQUFpQixVQUFVLElBQUksUUFBUTtBQUM1QyxhQUFLLE1BQU0sZ0JBQWdCO0FBQUEsTUFDN0IsQ0FBQztBQUdELFdBQUssY0FBYyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssa0JBQWtCO0FBQ3ZCLGFBQUssa0JBQWtCO0FBQUEsTUFDekIsQ0FBQztBQUNELFdBQUssY0FBYyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssa0JBQWtCO0FBQ3ZCLGFBQUssaUJBQWlCLFVBQVUsSUFBSSxRQUFRO0FBQzVDLGFBQUssa0JBQWtCO0FBQUEsTUFDekIsQ0FBQztBQUdELFdBQUssY0FBYyxRQUFRLENBQUMsUUFBUTtBQUNsQyxZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQU0sU0FBUyxJQUFJLFFBQVE7QUFDM0IsY0FBSSxDQUFDLFVBQVUsQ0FBQyxXQUFXLE1BQU0sRUFBRztBQUNwQyxlQUFLLE1BQU0sVUFBVTtBQUNyQixlQUFLLElBQUksWUFBWSxNQUFNO0FBQzNCLGVBQUssb0JBQW9CO0FBQUEsUUFDM0IsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUdELFdBQUssaUJBQWlCLGlCQUFpQixTQUFTLE1BQU07QUFDcEQsY0FBTSxNQUFNLFdBQVcsS0FBSyxpQkFBaUIsS0FBSztBQUNsRCxhQUFLLElBQUksaUJBQWlCLEdBQUc7QUFDN0IsYUFBSyxvQkFBb0I7QUFDekIsYUFBSyxzQkFBc0I7QUFBQSxNQUM3QixDQUFDO0FBR0QsV0FBSyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDL0MsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLE1BQU0sV0FBVztBQUN0QixhQUFLLElBQUksT0FBTztBQUNoQixhQUFLLG9CQUFvQjtBQUN6QixhQUFLLHNCQUFzQjtBQUFBLE1BQzdCLENBQUM7QUFFRCxXQUFLLFdBQVcsaUJBQWlCLFNBQVMsTUFBTTtBQUM5QyxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLElBQUksU0FBUztBQUNsQixhQUFLLG9CQUFvQjtBQUFBLE1BQzNCLENBQUM7QUFHRCxXQUFLLGNBQWMsUUFBUSxDQUFDLFFBQVE7QUFDbEMsWUFBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGdCQUFNLE9BQU8sV0FBVyxJQUFJLFFBQVEsUUFBUSxHQUFHO0FBQy9DLGVBQUssTUFBTSxVQUFVO0FBQ3JCLGVBQUssSUFBSSxXQUFXO0FBQ3BCLGVBQUssZ0JBQWdCO0FBQUEsUUFDdkIsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUdELFdBQUssYUFBYSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2hELGFBQUssZ0JBQWdCLFdBQVcsS0FBSyxhQUFhLEtBQUs7QUFDdkQsYUFBSyxxQkFBcUI7QUFBQSxNQUM1QixDQUFDO0FBR0QsV0FBSyxnQkFBZ0IsaUJBQWlCLFNBQVMsTUFBTTtBQUNuRCxhQUFLLHFCQUFxQjtBQUFBLE1BQzVCLENBQUM7QUFHRCxXQUFLLGVBQWUsaUJBQWlCLFNBQVMsTUFBTTtBQUNsRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLG1CQUFtQjtBQUFBLE1BQzFCLENBQUM7QUFHRCxXQUFLLGlCQUFpQixpQkFBaUIsU0FBUyxNQUFNO0FBQ3BELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssZUFBZSxVQUFVLElBQUksUUFBUTtBQUFBLE1BQzVDLENBQUM7QUFDRCxXQUFLLGlCQUFpQixpQkFBaUIsU0FBUyxNQUFNO0FBQ3BELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssZUFBZSxVQUFVLElBQUksUUFBUTtBQUMxQyxjQUFNLFdBQVcsS0FBSyxJQUFJLFlBQVksUUFBUSxLQUFLLGtCQUFrQjtBQUNyRSxhQUFLLFdBQVcsT0FBTztBQUFBLE1BQ3pCLENBQUM7QUFHRCxZQUFNLFNBQVMsU0FBUyxlQUFlLFlBQVk7QUFDbkQsWUFBTSxzQkFBc0IsQ0FBQyxTQUFpQixZQUFvQjtBQUNoRSxZQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssSUFBSSxVQUFVLFFBQVM7QUFDN0QsY0FBTSxPQUFPLE9BQU8sc0JBQXNCO0FBQzFDLGNBQU0sS0FBSyxVQUFVLEtBQUs7QUFDMUIsY0FBTSxLQUFLLFVBQVUsS0FBSztBQUMxQixjQUFNLFlBQVksS0FBSyxTQUFTLGtCQUFrQixJQUFJLEVBQUU7QUFDeEQsY0FBTSxRQUFRLFlBQVksS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEVBQUU7QUFDbkQsYUFBSyxJQUFJLGlCQUFpQixLQUFLO0FBQy9CLGFBQUssaUJBQWlCLFFBQVEsS0FBSyxJQUFJLGNBQWMsUUFBUSxDQUFDO0FBQzlELGFBQUssb0JBQW9CO0FBQ3pCLGFBQUssc0JBQXNCO0FBQUEsTUFDN0I7QUFFQSxhQUFPLGlCQUFpQixlQUFlLENBQUMsTUFBTTtBQUM1QyxZQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssSUFBSSxVQUFVLFFBQVM7QUFDN0QsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLGtCQUFrQjtBQUN2Qiw0QkFBb0IsRUFBRSxTQUFTLEVBQUUsT0FBTztBQUFBLE1BQzFDLENBQUM7QUFDRCxhQUFPLGlCQUFpQixlQUFlLENBQUMsTUFBTTtBQUM1QyxZQUFJLENBQUMsS0FBSyxnQkFBaUI7QUFDM0IsNEJBQW9CLEVBQUUsU0FBUyxFQUFFLE9BQU87QUFBQSxNQUMxQyxDQUFDO0FBQ0QsYUFBTyxpQkFBaUIsYUFBYSxNQUFNO0FBQ3pDLGFBQUssa0JBQWtCO0FBQUEsTUFDekIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLG1CQUF5QjtBQUM5QixVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFdBQUssU0FBUztBQUNkLFdBQUssZUFBZSxVQUFVLElBQUksUUFBUTtBQUMxQyxXQUFLLE1BQU0sVUFBVSxPQUFPLFFBQVE7QUFHcEMsWUFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxrQkFBa0IsU0FBUyxHQUFHLEtBQUssU0FBUyxnQkFBZ0IsQ0FBQztBQUNuRyxXQUFLLFdBQVcsVUFBVSxJQUFJO0FBQzlCLFdBQUssTUFBTSxZQUFZO0FBQUEsSUFDekI7QUFBQSxJQUVPLFdBQVcsT0FBZSxTQUFTLE9BQWE7QUFDckQsV0FBSyxJQUFJLFNBQVMsS0FBSztBQUN2QixXQUFLLElBQUksV0FBVztBQUNwQixXQUFLLFNBQVMsbUJBQW1CLEtBQUssSUFBSSxZQUFZO0FBQ3RELFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssYUFBYSxRQUFRLEtBQUssY0FBYyxRQUFRLENBQUM7QUFDdEQsV0FBSyxXQUFXLFVBQVUsSUFBSSxRQUFRO0FBQ3RDLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUsscUJBQXFCO0FBRTFCLFVBQUksQ0FBQyxRQUFRO0FBQ1gsYUFBSyxVQUFVLFFBQVEsS0FBSyxJQUFJLFlBQVksUUFBUSxDQUFDLEtBQUssS0FBSyxJQUFJLFlBQVksS0FBSyxLQUFLLEtBQUssSUFBSSxZQUFZLFVBQVUsR0FBRztBQUMzSCxhQUFLLE1BQU0sZ0JBQWdCO0FBQUEsTUFDN0I7QUFHQSxVQUFJLEtBQUssU0FBUyxnQkFBZ0IsQ0FBQyxLQUFLLFNBQVMsYUFBYSxTQUFTLGNBQWMsR0FBRztBQUN0RixhQUFLLGVBQWUsY0FBYztBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFdBQUssV0FBVyxZQUFZO0FBQzVCLGlCQUFXLEtBQUssbUJBQW1CO0FBQ2pDLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVksY0FBYyxFQUFFLFVBQVUsS0FBSyxJQUFJLFlBQVksUUFBUSxZQUFZLEVBQUU7QUFFckYsY0FBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLGNBQU0sT0FBTyxTQUFTLGNBQWMsS0FBSztBQUN6QyxhQUFLLFlBQVk7QUFDakIsYUFBSyxjQUFjLEdBQUcsRUFBRSxRQUFRLENBQUMsS0FBSyxFQUFFLEtBQUs7QUFDN0MsY0FBTSxNQUFNLFNBQVMsY0FBYyxLQUFLO0FBQ3hDLFlBQUksWUFBWTtBQUNoQixZQUFJLGNBQWMsRUFBRTtBQUNwQixhQUFLLFlBQVksSUFBSTtBQUNyQixhQUFLLFlBQVksR0FBRztBQUNwQixZQUFJLFlBQVksSUFBSTtBQUVwQixZQUFJLEtBQUssU0FBUyxjQUFjLFNBQVMsRUFBRSxFQUFFLEdBQUc7QUFDOUMsZ0JBQU0sUUFBUSxTQUFTLGNBQWMsTUFBTTtBQUMzQyxnQkFBTSxZQUFZO0FBQ2xCLGdCQUFNLGNBQWMsR0FBRyxFQUFFLHFCQUFxQixRQUFRLENBQUMsQ0FBQztBQUN4RCxjQUFJLFlBQVksS0FBSztBQUFBLFFBQ3ZCO0FBRUEsWUFBSSxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDbkMsWUFBRSxnQkFBZ0I7QUFDbEIsZUFBSyxNQUFNLFVBQVU7QUFDckIsZUFBSyxXQUFXLEVBQUUsS0FBSztBQUFBLFFBQ3pCLENBQUM7QUFFRCxhQUFLLFdBQVcsWUFBWSxHQUFHO0FBQUEsTUFDakM7QUFBQSxJQUNGO0FBQUEsSUFFTyxjQUFjLE9BQXVCO0FBQzFDLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFFL0IsVUFBSSxVQUFVLGFBQWE7QUFDekIsYUFBSyxNQUFNLFVBQVU7QUFBQSxNQUN2QixXQUFXLFVBQVUsV0FBVztBQUM5QixhQUFLLE1BQU0sVUFBVTtBQUNyQixZQUFJLEtBQUssb0JBQW9CLFlBQVk7QUFDdkMsZUFBSyxpQkFBaUIsVUFBVSxPQUFPLFFBQVE7QUFBQSxRQUNqRDtBQUFBLE1BQ0YsV0FBVyxVQUFVLGFBQWE7QUFDaEMsYUFBSyxNQUFNLGNBQWM7QUFBQSxNQUMzQixXQUFXLFVBQVUsYUFBYTtBQUNoQyxhQUFLLE1BQU0sWUFBWTtBQUFBLE1BQ3pCO0FBRUEsV0FBSyxvQkFBb0I7QUFDekIsV0FBSyxzQkFBc0I7QUFBQSxJQUM3QjtBQUFBLElBRU8sZUFBZSxXQUE0QjtBQUNoRCxVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFVBQUksS0FBSyxTQUFTLGFBQWEsU0FBUyxTQUFTLEVBQUc7QUFDcEQsVUFBSSxLQUFLLGtCQUFrQixhQUFhLEtBQUssYUFBYSxTQUFTLFNBQVMsRUFBRztBQUUvRSxXQUFLLFNBQVMsYUFBYSxLQUFLLFNBQVM7QUFDekMsV0FBSyxNQUFNLGdCQUFnQjtBQUUzQixVQUFJLENBQUMsS0FBSyxlQUFlO0FBQ3ZCLGFBQUssZ0JBQWdCLFNBQVM7QUFBQSxNQUNoQyxPQUFPO0FBQ0wsYUFBSyxhQUFhLEtBQUssU0FBUztBQUFBLE1BQ2xDO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQWdCLFdBQTRCO0FBQ2xELFlBQU0sT0FBTyxjQUFjLFNBQVM7QUFDcEMsVUFBSSxDQUFDLEtBQU07QUFDWCxXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGVBQWUsY0FBYyxLQUFLO0FBQ3ZDLFdBQUssY0FBYyxjQUFjLEtBQUs7QUFDdEMsV0FBSyxlQUFlLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDL0M7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxXQUFLLGVBQWUsVUFBVSxJQUFJLFFBQVE7QUFDMUMsV0FBSyxnQkFBZ0I7QUFDckIsVUFBSSxLQUFLLGFBQWEsU0FBUyxHQUFHO0FBQ2hDLGNBQU0sT0FBTyxLQUFLLGFBQWEsTUFBTTtBQUNyQyxhQUFLLGdCQUFnQixJQUFJO0FBQUEsTUFDM0I7QUFBQSxJQUNGO0FBQUEsSUFFTyxVQUFVLFNBQXVCO0FBQ3RDLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxhQUFhLGNBQWM7QUFDaEMsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLFdBQUssYUFBYTtBQUFBLElBQ3BCO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsWUFBTSxJQUFJLEtBQUssSUFBSTtBQUNuQixXQUFLLFVBQVUsY0FBYyxRQUFRLEVBQUUsUUFBUSxDQUFDLElBQUksa0JBQWtCLE1BQU07QUFDNUUsV0FBSyxXQUFXLGNBQWMsRUFBRTtBQUNoQyxXQUFLLGNBQWMsY0FBYyxHQUFHLEtBQUssU0FBUyxjQUFjLE1BQU0sTUFBTSxrQkFBa0IsTUFBTTtBQUFBLElBQ3RHO0FBQUEsSUFFTyxzQkFBNEI7QUFDakMsWUFBTSxPQUFPLEtBQUssSUFBSTtBQUN0QixXQUFLLGNBQWMsY0FBYyxHQUFHLEtBQUssVUFBVSxRQUFRLENBQUMsQ0FBQyxtQkFBUyxLQUFLLFlBQVksUUFBUSxDQUFDLENBQUM7QUFFakcsV0FBSyxjQUFjLFFBQVEsQ0FBQyxRQUFRO0FBQ2xDLFlBQUksVUFBVSxPQUFPLFVBQVUsSUFBSSxRQUFRLFNBQVMsS0FBSyxJQUFJLFVBQVU7QUFBQSxNQUN6RSxDQUFDO0FBRUQsV0FBSyxpQkFBaUIsUUFBUSxLQUFLLElBQUksY0FBYyxRQUFRLENBQUM7QUFDOUQsV0FBSyxpQkFBaUIsV0FBVyxLQUFLLElBQUksVUFBVTtBQUNwRCxXQUFLLFlBQVksV0FBVyxLQUFLLElBQUksVUFBVTtBQUMvQyxXQUFLLFlBQVksY0FBYyxLQUFLLElBQUksVUFBVSxVQUFVLGdCQUFnQjtBQUU1RSxXQUFLLG9CQUFvQjtBQUN6QixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGVBQWU7QUFBQSxJQUN0QjtBQUFBLElBRVEsc0JBQTRCO0FBQ2xDLFdBQUssa0JBQWtCLFlBQVksR0FBRyxLQUFLLElBQUksY0FBYyxRQUFRLENBQUMsQ0FBQztBQUN2RSxZQUFNLFVBQVUsS0FBSyxJQUFJLG9CQUFvQjtBQUM3QyxXQUFLLGVBQWUsWUFBWTtBQUNoQyxVQUFJLFlBQVksV0FBVztBQUN6QixhQUFLLGVBQWUsVUFBVSxJQUFJLGNBQWM7QUFDaEQsYUFBSyxlQUFlLGNBQWM7QUFBQSxNQUNwQyxXQUFXLFlBQVksUUFBUTtBQUM3QixhQUFLLGVBQWUsVUFBVSxJQUFJLFdBQVc7QUFDN0MsYUFBSyxlQUFlLGNBQWM7QUFBQSxNQUNwQyxPQUFPO0FBQ0wsYUFBSyxlQUFlLFVBQVUsSUFBSSxXQUFXO0FBQzdDLGFBQUssZUFBZSxjQUFjO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsV0FBSyxjQUFjLFFBQVEsQ0FBQyxRQUFRO0FBQ2xDLGNBQU0sSUFBSSxXQUFXLElBQUksUUFBUSxRQUFRLEdBQUc7QUFDNUMsWUFBSSxVQUFVLE9BQU8sVUFBVSxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksUUFBUSxJQUFJLElBQUk7QUFBQSxNQUN2RSxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsaUJBQXVCO0FBQzdCLFlBQU0sSUFBSSxLQUFLLElBQUk7QUFDbkIsV0FBSyxhQUFhLFlBQVk7QUFDOUIsVUFBSSxNQUFNLFdBQVc7QUFDbkIsYUFBSyxhQUFhLFVBQVUsSUFBSSxTQUFTO0FBQ3pDLGFBQUssYUFBYSxjQUFjO0FBQUEsTUFDbEMsV0FBVyxNQUFNLGFBQWE7QUFDNUIsYUFBSyxhQUFhLFVBQVUsSUFBSSxTQUFTO0FBQ3pDLGFBQUssYUFBYSxjQUFjO0FBQUEsTUFDbEMsV0FBVyxNQUFNLGFBQWE7QUFDNUIsYUFBSyxhQUFhLFVBQVUsSUFBSSxNQUFNO0FBQ3RDLGFBQUssYUFBYSxjQUFjO0FBQUEsTUFDbEMsV0FBVyxNQUFNLGFBQWE7QUFDNUIsYUFBSyxhQUFhLFVBQVUsSUFBSSxXQUFXO0FBQzNDLGFBQUssYUFBYSxjQUFjO0FBQUEsTUFDbEMsV0FBVyxNQUFNLGVBQWU7QUFDOUIsYUFBSyxhQUFhLGNBQWM7QUFBQSxNQUNsQyxPQUFPO0FBQ0wsYUFBSyxhQUFhLGNBQWM7QUFBQSxNQUNsQztBQUFBLElBQ0Y7QUFBQSxJQUVPLHVCQUE2QjtBQUNsQyxXQUFLLGNBQWMsY0FBYyxHQUFHLEtBQUssY0FBYyxRQUFRLENBQUMsQ0FBQztBQUNqRSxZQUFNLGdCQUFnQixLQUFLLElBQUksV0FBVyxVQUFVO0FBRXBELFVBQUksZUFBZTtBQUNqQixhQUFLLG9CQUFvQjtBQUFBLFVBQ3ZCLEtBQUssSUFBSTtBQUFBLFVBQ1QsS0FBSztBQUFBLFVBQ0wsS0FBSyxJQUFJO0FBQUEsVUFDVCxLQUFLLElBQUk7QUFBQSxRQUNYO0FBQ0EsYUFBSyxZQUFZLGNBQWMsR0FBRyxLQUFLLGlCQUFpQjtBQUN4RCxhQUFLLGFBQWEsY0FBYyxHQUFHLEtBQUssSUFBSSxrQkFBa0IsUUFBUSxDQUFDLENBQUM7QUFDeEUsYUFBSyxnQkFBZ0IsV0FBVztBQUVoQyxZQUFJLEtBQUsscUJBQXFCLElBQUk7QUFDaEMsZUFBSyxlQUFlLGNBQWM7QUFBQSxRQUNwQyxPQUFPO0FBQ0wsZUFBSyxlQUFlLFlBQ2xCO0FBQUEsUUFDSjtBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssb0JBQW9CO0FBQ3pCLGFBQUssWUFBWSxjQUFjO0FBQy9CLGFBQUssYUFBYSxjQUFjO0FBQ2hDLGFBQUssZ0JBQWdCLFdBQVc7QUFDaEMsYUFBSyxlQUFlLFlBQ2xCO0FBQUEsTUFDSjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHVCQUE2QjtBQUNuQyxVQUFJLEtBQUssSUFBSSxXQUFXLFNBQVMsRUFBRztBQUVwQyxZQUFNLFdBQVcsS0FBSyxJQUFJLFlBQVk7QUFDdEMsWUFBTSxTQUFTLEtBQUssSUFBSSxLQUFLLGdCQUFnQixRQUFRLElBQUk7QUFDekQsWUFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssT0FBTyxJQUFJLFVBQVUsR0FBRyxDQUFDLENBQUM7QUFFMUUsVUFBSSxVQUFVLFFBQVEsS0FBSyxxQkFBcUIsSUFBSTtBQUNsRCxhQUFLLE1BQU0sWUFBWTtBQUN2QixjQUFNLElBQUksS0FBSyxJQUFJO0FBQ25CLFlBQUksQ0FBQyxLQUFLLFNBQVMsY0FBYyxTQUFTLEVBQUUsRUFBRSxHQUFHO0FBQy9DLGVBQUssU0FBUyxjQUFjLEtBQUssRUFBRSxFQUFFO0FBQUEsUUFDdkM7QUFDQSxZQUFJLENBQUMsS0FBSyxTQUFTLGNBQWM7QUFDL0IsZUFBSyxTQUFTLGVBQWU7QUFDN0IsZUFBSyxpQkFBaUIsVUFBVSxJQUFJLFFBQVE7QUFBQSxRQUM5QztBQUNBLGFBQUssTUFBTSxnQkFBZ0I7QUFDM0IsYUFBSyxrQkFBa0I7QUFFdkIsYUFBSyxlQUFlLGNBQWMsR0FBRyxFQUFFLEtBQUssS0FBSyxFQUFFLFVBQVU7QUFDN0QsYUFBSyxhQUFhLGNBQWMsR0FBRyxLQUFLLGNBQWMsUUFBUSxDQUFDLENBQUM7QUFDaEUsYUFBSyxjQUFjLGNBQWMsR0FBRyxTQUFTLFFBQVEsQ0FBQyxDQUFDO0FBQ3ZELGFBQUssYUFBYSxjQUFjLEdBQUcsUUFBUTtBQUMzQyxhQUFLLGlCQUFpQixjQUFjLEVBQUU7QUFFdEMsY0FBTSxTQUFTLEVBQUUsVUFBVSxrQkFBa0IsU0FBUztBQUN0RCxhQUFLLGlCQUFpQixjQUFjLFNBQVMsa0JBQWtCO0FBQy9ELGFBQUssZUFBZSxVQUFVLE9BQU8sUUFBUTtBQUFBLE1BQy9DLE9BQU87QUFDTCxhQUFLLE1BQU0sVUFBVTtBQUNyQixjQUFNLFlBQVksS0FBSyxnQkFBZ0IsV0FBVywwQkFBMEI7QUFDNUUsYUFBSyxVQUFVLHFCQUFxQixLQUFLLGlCQUFpQixZQUFZLFNBQVMsbUJBQW1CO0FBQUEsTUFDcEc7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsVUFBSSxLQUFLLFNBQVMsZ0JBQWdCLEtBQUssSUFBSSxZQUFZLFVBQVUsS0FBSyxLQUFLLFdBQVcsV0FBVztBQUMvRixhQUFLLGlCQUFpQixVQUFVLElBQUksUUFBUTtBQUM1QztBQUFBLE1BQ0Y7QUFDQSxXQUFLLGlCQUFpQixVQUFVLE9BQU8sUUFBUTtBQUMvQyxXQUFLLGdCQUFnQixjQUFjLFNBQVMsS0FBSyxlQUFlLENBQUMsSUFBSSxlQUFlLE1BQU07QUFDMUYsV0FBSyxlQUFlLGNBQWMsZUFBZSxLQUFLLFlBQVksS0FBSztBQUFBLElBQ3pFO0FBQUEsSUFFUSx3QkFBOEI7QUFDcEMsVUFBSSxLQUFLLFNBQVMsZ0JBQWdCLEtBQUssSUFBSSxZQUFZLFVBQVUsRUFBRztBQUVwRSxVQUFJLEtBQUssaUJBQWlCLEtBQUssS0FBSyxJQUFJLG9CQUFvQixNQUFNLFFBQVE7QUFDeEUsYUFBSyxlQUFlO0FBQ3BCLGFBQUsscUJBQXFCO0FBQUEsTUFDNUIsV0FBVyxLQUFLLGdCQUFnQixNQUFNLEtBQUssSUFBSSxVQUFVLGlCQUFpQixLQUFLLElBQUksVUFBVSxjQUFjO0FBQ3pHLGFBQUssZUFBZTtBQUNwQixhQUFLLHFCQUFxQjtBQUFBLE1BQzVCLFdBQVcsS0FBSyxnQkFBZ0IsS0FBSyxLQUFLLElBQUksVUFBVSxhQUFhLEtBQUssSUFBSSxXQUFXLFVBQVUsR0FBRztBQUNwRyxhQUFLLGVBQWU7QUFDcEIsYUFBSyxxQkFBcUI7QUFBQSxNQUM1QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGVBQXFCO0FBQzNCLFlBQU0sUUFBUSxLQUFLLE1BQU0sUUFBUTtBQUNqQyxXQUFLLFdBQVcsY0FBYyxRQUFRLFdBQU07QUFDNUMsV0FBSyxZQUFZLGNBQWMsUUFBUSxVQUFVO0FBQUEsSUFDbkQ7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxZQUFNLGFBQWEsS0FBSyxvQkFBb0I7QUFDNUMsV0FBSyxjQUFjLFVBQVUsT0FBTyxVQUFVLFVBQVU7QUFDeEQsV0FBSyxjQUFjLFVBQVUsT0FBTyxVQUFVLENBQUMsVUFBVTtBQUN6RCxXQUFLLGdCQUFnQixVQUFVLE9BQU8saUJBQWlCLENBQUMsVUFBVTtBQUNsRSxXQUFLLGdCQUFnQixVQUFVLE9BQU8saUJBQWlCLFVBQVU7QUFBQSxJQUNuRTtBQUFBLElBRU8sS0FBSyxJQUFrQjtBQUM1QixVQUFJLEtBQUssYUFBYSxHQUFHO0FBQ3ZCLGFBQUssY0FBYztBQUNuQixZQUFJLEtBQUssY0FBYyxHQUFHO0FBQ3hCLGVBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUFBLFFBQzFDO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFFL0IsV0FBSyxVQUFVLGNBQWMsT0FBTyxLQUFLLElBQUksVUFBVSxRQUFRLENBQUMsQ0FBQztBQUNqRSxXQUFLLHFCQUFxQjtBQUMxQixXQUFLLHNCQUFzQjtBQUFBLElBQzdCO0FBQUEsRUFDRjs7O0FDeHFCQSxNQUFNLFdBQVc7QUFFakIsTUFBTSxlQUF5QjtBQUFBLElBQzdCLGVBQWU7QUFBQSxJQUNmLGVBQWUsQ0FBQztBQUFBLElBQ2hCLGNBQWMsQ0FBQztBQUFBLElBQ2YsY0FBYztBQUFBLElBQ2Qsa0JBQWtCO0FBQUEsRUFDcEI7QUFFQSxXQUFTLFlBQVksS0FBd0I7QUFDM0MsUUFBSSxDQUFDLE9BQU8sT0FBTyxRQUFRLFVBQVU7QUFDbkMsYUFBTyxFQUFFLEdBQUcsY0FBYyxlQUFlLENBQUMsR0FBRyxjQUFjLENBQUMsRUFBRTtBQUFBLElBQ2hFO0FBQ0EsVUFBTSxNQUFNO0FBQ1osV0FBTztBQUFBLE1BQ0wsZUFBZTtBQUFBLE1BQ2YsZUFBZSxNQUFNLFFBQVEsSUFBSSxhQUFhLElBQzFDLElBQUksY0FBYyxPQUFPLENBQUMsTUFBbUIsT0FBTyxNQUFNLFFBQVEsSUFDbEUsQ0FBQztBQUFBLE1BQ0wsY0FBYyxNQUFNLFFBQVEsSUFBSSxZQUFZLElBQ3hDLElBQUksYUFBYSxPQUFPLENBQUMsTUFBc0IsT0FBTyxNQUFNLFFBQVEsSUFDcEUsQ0FBQztBQUFBLE1BQ0wsY0FBYyxRQUFRLElBQUksWUFBWTtBQUFBLE1BQ3RDLGtCQUFrQixPQUFPLFNBQVMsSUFBSSxnQkFBZ0IsSUFBSSxPQUFPLElBQUksZ0JBQWdCLElBQUk7QUFBQSxJQUMzRjtBQUFBLEVBQ0Y7QUFFQSxpQkFBZSxZQUEyQjtBQUN4QyxVQUFNLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFDdEQsVUFBTSxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQzFELFFBQUksQ0FBQyxhQUFhLENBQUMsYUFBYTtBQUM5QixZQUFNLElBQUksTUFBTSxrQ0FBa0M7QUFBQSxJQUNwRDtBQUdBLFFBQUksU0FBUyxPQUFPLE9BQU87QUFDekIsZUFBUyxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQVM7QUFBQSxJQUM1QztBQUVBLFVBQU0sWUFBWSxNQUFNLFVBQW9CLFVBQVUsWUFBWTtBQUNsRSxVQUFNLFdBQVcsWUFBWSxTQUFTO0FBRXRDLFVBQU0sUUFBUSxJQUFJLFlBQVk7QUFDOUIsVUFBTSxRQUFRLEVBQUUsTUFBTSxNQUFNLE1BQVM7QUFFckMsVUFBTSxXQUFXLElBQUksb0JBQW9CLFNBQVM7QUFDbEQsVUFBTSxRQUFRLElBQUksZ0JBQWdCLFdBQVc7QUFFN0MsUUFBSSxNQUE0QjtBQUVoQyxVQUFNLE1BQU0sSUFBSSxjQUFjO0FBQUEsTUFDNUIsZUFBZSxDQUFDLFVBQVUsS0FBSyxjQUFjLEtBQUs7QUFBQSxNQUNsRCxrQkFBa0IsQ0FBQyxZQUFZLEtBQUssZUFBZSxPQUFPO0FBQUEsTUFDMUQsU0FBUyxDQUFDLFFBQVEsS0FBSyxVQUFVLEdBQUc7QUFBQSxJQUN0QyxDQUFDO0FBRUQsVUFBTSxVQUFVLE1BQU07QUFDcEIsZ0JBQVUsVUFBVSxRQUFRLEVBQUUsTUFBTSxNQUFNLE1BQVM7QUFBQSxJQUNyRDtBQUVBLFVBQU0sSUFBSSxjQUFjLEtBQUssVUFBVSxPQUFPLFVBQVU7QUFBQSxNQUN0RCxhQUFhLE1BQU07QUFDakIsaUJBQVMsT0FBTztBQUNoQixjQUFNLE9BQU87QUFBQSxNQUNmO0FBQUEsTUFDQSxpQkFBaUI7QUFBQSxJQUNuQixDQUFDO0FBR0QsUUFBSSxlQUFlO0FBR25CLHFCQUFpQixPQUFPLEVBQUUsQ0FBQyxRQUFRLEdBQUcsU0FBUyxJQUFJLEVBQUUsWUFBWSxNQUFPLEtBQUssU0FBUyxDQUFDO0FBR3ZGLFVBQU0sV0FBVyxNQUFNO0FBQ3JCLGVBQVMsT0FBTztBQUNoQixZQUFNLE9BQU87QUFBQSxJQUNmO0FBQ0EsV0FBTyxpQkFBaUIsVUFBVSxRQUFRO0FBRzFDLFFBQUksU0FBUztBQUNiLFFBQUksU0FBUyxZQUFZLElBQUk7QUFDN0IsUUFBSSxXQUFXO0FBRWYsVUFBTSxtQkFBbUIsTUFBTTtBQUM3QixVQUFJLENBQUMsT0FBTyxRQUFRLENBQUMsSUFBSztBQUMxQixhQUFPLEtBQUssUUFBUTtBQUFBLFFBQ2xCLFFBQVEsSUFBSTtBQUFBLFFBQ1osT0FBTyxTQUFTLGNBQWMsU0FBUztBQUFBLFFBQ3ZDLE9BQU87QUFBQSxRQUNQLE9BQU8sSUFBSTtBQUFBLFFBQ1gsV0FBVyxJQUFJLFlBQVk7QUFBQSxRQUMzQixhQUFhLFNBQVMsY0FBYztBQUFBLFFBQ3BDLFdBQVcsT0FBTyxJQUFJLFVBQVUsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUMxQyxhQUFhLElBQUksVUFBVTtBQUFBLFFBQzNCLFFBQVE7QUFBQSxVQUNOLFVBQVUsSUFBSTtBQUFBLFVBQ2QsZUFBZSxPQUFPLElBQUksY0FBYyxRQUFRLENBQUMsQ0FBQztBQUFBLFVBQ2xELGVBQWUsT0FBTyxJQUFJLGNBQWMsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUNsRCxjQUFjLElBQUk7QUFBQSxRQUNwQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxZQUFZLENBQUMsT0FBZTtBQUNoQyxVQUFJLEtBQUssSUFBSSxLQUFLLFdBQVcsT0FBTztBQUNwQyxrQkFBWTtBQUNaLFVBQUksWUFBWSxNQUFNO0FBQ3BCLGFBQUssS0FBSyxRQUFRO0FBQ2xCLG1CQUFXO0FBQUEsTUFDYjtBQUNBLHVCQUFpQjtBQUFBLElBQ25CO0FBRUEsVUFBTSxjQUFjLE1BQU07QUFDeEIsZUFBUyxPQUFPLEtBQUssS0FBSyxXQUFXLE9BQU87QUFDNUMsVUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixjQUFNLE9BQU8sS0FBSyxJQUFJLGFBQWE7QUFBQSxNQUNyQztBQUFBLElBQ0Y7QUFFQSxVQUFNLE9BQU8sQ0FBQyxRQUFnQjtBQUM1QixZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLElBQUksTUFBTSxVQUFVLEdBQUksQ0FBQztBQUM1RCxlQUFTO0FBQ1QsVUFBSSxDQUFDLFFBQVE7QUFDWCxrQkFBVSxFQUFFO0FBQUEsTUFDZDtBQUNBLGtCQUFZO0FBQ1osNEJBQXNCLElBQUk7QUFBQSxJQUM1QjtBQUdBLFdBQU8sT0FBTztBQUFBLE1BQ1osT0FBTztBQUFBLFFBQ0wsUUFBUTtBQUFBLFFBQ1IsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsT0FBTyxJQUFJO0FBQUEsUUFDWCxXQUFXLElBQUksWUFBWTtBQUFBLFFBQzNCLGFBQWEsU0FBUyxjQUFjO0FBQUEsUUFDcEMsV0FBVztBQUFBLFFBQ1gsYUFBYTtBQUFBLFFBQ2IsUUFBUTtBQUFBLFVBQ04sVUFBVSxJQUFJO0FBQUEsVUFDZCxlQUFlLElBQUk7QUFBQSxVQUNuQixlQUFlLElBQUk7QUFBQSxVQUNuQixjQUFjO0FBQUEsUUFDaEI7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLG9CQUFVLEVBQUU7QUFBQSxRQUNkO0FBQ0Esb0JBQVk7QUFBQSxNQUNkO0FBQUEsTUFDQSxRQUFRO0FBQ04saUJBQVM7QUFBQSxNQUNYO0FBQUEsTUFDQSxTQUFTO0FBQ1AsaUJBQVM7QUFDVCxpQkFBUyxZQUFZLElBQUk7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGFBQUssaUJBQWlCO0FBQ3RCLHlCQUFpQjtBQUNqQixvQkFBWTtBQUFBLE1BQ2Q7QUFBQSxNQUNBLGFBQWE7QUFDWCxZQUFJLE9BQU87QUFDWCxhQUFLLG9CQUFvQjtBQUN6Qix5QkFBaUI7QUFDakIsb0JBQVk7QUFBQSxNQUNkO0FBQUEsTUFDQSxXQUFXLE9BQWU7QUFDeEIsYUFBSyxXQUFXLEtBQUs7QUFDckIseUJBQWlCO0FBQ2pCLG9CQUFZO0FBQUEsTUFDZDtBQUFBLE1BQ0EsWUFBWSxPQUFlO0FBQ3pCLFlBQUksaUJBQWlCLEtBQUs7QUFDMUIsYUFBSyxvQkFBb0I7QUFDekIseUJBQWlCO0FBQ2pCLG9CQUFZO0FBQUEsTUFDZDtBQUFBLE1BQ0EsWUFBWSxJQUFnQjtBQUMxQixZQUFJLFlBQVksRUFBRTtBQUNsQixhQUFLLG9CQUFvQjtBQUN6Qix5QkFBaUI7QUFDakIsb0JBQVk7QUFBQSxNQUNkO0FBQUEsTUFDQSxnQkFBZ0Isa0JBQTBCO0FBQ3hDLFlBQUksS0FBSztBQUNQLGNBQUksZ0JBQWdCLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxJQUFJLGdCQUFnQixDQUFDO0FBQzlELGdCQUFNLFNBQVMsU0FBUyxlQUFlLGFBQWE7QUFDcEQsY0FBSSxPQUFRLFFBQU8sUUFBUSxJQUFJLGNBQWMsUUFBUSxDQUFDO0FBQ3RELGNBQUkscUJBQXFCO0FBQUEsUUFDM0I7QUFDQSx5QkFBaUI7QUFDakIsb0JBQVk7QUFBQSxNQUNkO0FBQUEsSUFDRjtBQUVBLHFCQUFpQjtBQUNqQixnQkFBWTtBQUNaLDBCQUFzQixJQUFJO0FBQUEsRUFDNUI7QUFFQSxZQUFVLEVBQUUsTUFBTSxDQUFDLFFBQVE7QUFDekIsWUFBUSxNQUFNLCtDQUErQyxHQUFHO0FBQUEsRUFDbEUsQ0FBQzsiLAogICJuYW1lcyI6IFtdCn0K
