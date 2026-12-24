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
  async function deleteState(key) {
    const storage = getPillowfort()?.storage;
    if (storage?.delete) {
      try {
        await callHostStorage(storage, () => storage.delete(key));
        return;
      } catch {
      }
    }
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
    }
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

  // src/audio.ts
  var ERA_DRONE_CONFIG = {
    stelliferous: { freq: 130.81, harmonic: 196, cutoff: 620 },
    // Warm C3 + G3
    degenerate: { freq: 110, harmonic: 164.81, cutoff: 440 },
    // Amber A2 + E3
    blackhole: { freq: 82.41, harmonic: 123.47, cutoff: 300 },
    // Deep E2 + B2
    dark: { freq: 65.41, harmonic: 98, cutoff: 210 }
    // Hushed C2 + G2
  };
  var CosmicAudio = class {
    audio;
    loaded = false;
    started = false;
    droneOsc1 = null;
    droneOsc2 = null;
    droneFilter = null;
    droneGain = null;
    currentEra = "stelliferous";
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.72,
        muteStorageKey: "deep_time_archivist_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async unlockAndStart() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load({
          cosmic_theme: "assets/audio/cosmic_theme.mp3"
        });
      }
      if (!this.started) {
        this.started = true;
        this.audio.playBgm("cosmic_theme", { loop: true, volume: 0.65, fadeMs: 900 });
        this.startEraPad();
      }
    }
    startEraPad() {
      const ctx = this.audio.context;
      const bgmGain = this.audio.bgmGain;
      if (!ctx || !bgmGain || this.droneOsc1) return;
      const cfg = ERA_DRONE_CONFIG[this.currentEra];
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(cfg.freq, ctx.currentTime);
      osc2.frequency.setValueAtTime(cfg.harmonic, ctx.currentTime);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cfg.cutoff, ctx.currentTime);
      filter.Q.setValueAtTime(1.2, ctx.currentTime);
      gain.gain.setValueAtTime(1e-3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.085, ctx.currentTime + 1.5);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(bgmGain);
      osc1.start();
      osc2.start();
      this.droneOsc1 = osc1;
      this.droneOsc2 = osc2;
      this.droneFilter = filter;
      this.droneGain = gain;
    }
    setEraMood(era) {
      if (era === this.currentEra) return;
      this.currentEra = era;
      const ctx = this.audio.context;
      if (!ctx || !this.droneOsc1 || !this.droneOsc2 || !this.droneFilter) return;
      const cfg = ERA_DRONE_CONFIG[era];
      const now = ctx.currentTime;
      this.droneOsc1.frequency.exponentialRampToValueAtTime(cfg.freq, now + 1.2);
      this.droneOsc2.frequency.exponentialRampToValueAtTime(cfg.harmonic, now + 1.2);
      this.droneFilter.frequency.exponentialRampToValueAtTime(cfg.cutoff, now + 1.2);
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playClick() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.06);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.065);
    }
    playWhoosh(rising = true) {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const duration = 0.28;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(2.5, now);
      filter.frequency.setValueAtTime(rising ? 260 : 920, now);
      filter.frequency.exponentialRampToValueAtTime(rising ? 960 : 240, now + duration);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(now);
      src.stop(now + duration + 0.02);
    }
    playChime(eraIndex = 0) {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const baseNotes = [523.25, 587.33, 659.25, 783.99];
      const root = baseNotes[eraIndex % baseNotes.length];
      const chord = [root, root * 1.25, root * 1.5];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t0 = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(1e-3, t0);
        gain.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(8e-4, t0 + 0.85);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.9);
      });
    }
    playNudge() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.18);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.24);
    }
    playFanfare() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [392, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t0 = now + idx * 0.09;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(1e-3, t0);
        gain.gain.linearRampToValueAtTime(0.14, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(8e-4, t0 + 1.2);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 1.25);
      });
    }
  };

  // src/data.ts
  var TOTAL_SENSORS = 12;
  var MIN_TIMELINE_EXP = 8.2;
  var MAX_TIMELINE_EXP = 108;
  var DEFAULT_BUDGET = {
    stelliferous: 4,
    degenerate: 3,
    blackhole: 3,
    dark: 2
  };
  var ERAS = [
    {
      id: "stelliferous",
      index: 0,
      name: "Stelliferous Era",
      shortName: "I. Stelliferous",
      startExp: 6,
      endExp: 14,
      minSensors: 2,
      sensorName: "Optical & Solar Telescopes",
      accentColor: "#f5ce78",
      bgTop: "#0d1538",
      bgBottom: "#1c2454",
      nebulaTint: "rgba(245, 206, 120, 0.16)",
      tagline: "10^6 to 10^14 years \u2014 The Bright Age of Stars",
      description: "Our current era! Galaxies blaze with active starlight, planets orbit warm suns, and thrifty Red Dwarfs shine for trillions of years.",
      conceptId: "stelliferous_era"
    },
    {
      id: "degenerate",
      index: 1,
      name: "Degenerate Era",
      shortName: "II. Degenerate",
      startExp: 14,
      endExp: 40,
      minSensors: 3,
      sensorName: "Infrared & Gravity Arrays",
      accentColor: "#f2a65a",
      bgTop: "#10102c",
      bgBottom: "#23173d",
      nebulaTint: "rgba(242, 166, 90, 0.14)",
      tagline: "10^14 to 10^40 years \u2014 The Cooling Age of Embers",
      description: "No new stars are born. The cosmos is ruled by dense stellar remnants\u2014white dwarfs, neutron stars, and brown dwarfs\u2014slowly cooling in amber twilight.",
      conceptId: "degenerate_matter"
    },
    {
      id: "blackhole",
      index: 2,
      name: "Black Hole Era",
      shortName: "III. Black Hole",
      startExp: 40,
      endExp: 100,
      minSensors: 4,
      sensorName: "Hawking Radiation Detectors",
      accentColor: "#b694ff",
      bgTop: "#0b0820",
      bgBottom: "#1b0f3a",
      nebulaTint: "rgba(182, 148, 255, 0.16)",
      tagline: "10^40 to 10^100 years \u2014 The Slow Glow of Giants",
      description: "Ordinary matter has faded away. Black holes are the final grand landmarks of space, slowly shining and shrinking through quantum Hawking radiation.",
      conceptId: "hawking_radiation"
    },
    {
      id: "dark",
      index: 3,
      name: "Dark Era",
      shortName: "IV. Dark Era",
      startExp: 100,
      endExp: 112,
      minSensors: 3,
      sensorName: "Quantum Field Listeners",
      accentColor: "#7be3f6",
      bgTop: "#050612",
      bgBottom: "#100c24",
      nebulaTint: "rgba(123, 227, 246, 0.1)",
      tagline: "10^100+ years \u2014 Hushed Deep Time",
      description: "Even the largest black holes have evaporated. Vast, calm silence settles over deep time, inhabited only by stretched photons and lonely particles.",
      conceptId: "dark_era"
    }
  ];
  var ERA_BY_ID = {
    stelliferous: ERAS[0],
    degenerate: ERAS[1],
    blackhole: ERAS[2],
    dark: ERAS[3]
  };
  var MILESTONES = [
    // --- ERA I: STELLIFEROUS (10^6 - 10^14) ---
    {
      id: "earth_oceans_boil",
      title: "Earth's Oceans Boil",
      eraId: "stelliferous",
      targetExp: 9,
      tolerance: 1.15,
      sprite: "earth_sun",
      clue: "About 1 billion (10^9) years from now, our aging Sun grows 10% brighter.",
      poeticSummary: "Long before the Sun becomes a giant, its steady golden warmth lifts Earth\u2019s blue seas into a silver veil of steam.",
      plainExplanation: "As our Sun fuses hydrogen into helium, its core grows denser and hotter. In roughly 1 billion (10^9) years, extra sunlight will heat Earth enough to evaporate its oceans.",
      realWorldLink: "Climate scientists use the same energy-balance math to study how small changes in sunlight or greenhouse gases shift planetary temperatures.",
      hintTooEarly: "Move slightly right\u2014this happens around 1 billion (10^9) years from now!",
      hintTooLate: "Too far ahead! Earth\u2019s oceans boil long before the Sun dies\u2014look near 1 billion (10^9) years.",
      conceptTrigger: "logarithmic_scale"
    },
    {
      id: "milkomeda_merger",
      title: "Milkomeda Merger",
      eraId: "stelliferous",
      targetExp: 9.65,
      tolerance: 1.15,
      sprite: "milkomeda",
      clue: "Around 4.5 billion years (~10^9.6), the Milky Way and Andromeda unite.",
      poeticSummary: "Two spiral cities of starlight waltz across the dark, weaving their arms into one radiant elliptical galaxy.",
      plainExplanation: "Gravity is pulling our Milky Way and the neighboring Andromeda galaxy together. In about 4.5 billion years (between 10^9 and 10^10), they will merge into \u201CMilkomeda\u201D\u2014yet stars are so far apart that almost none will collide!",
      realWorldLink: "Astronomers measure galactic motion with Doppler shifts\u2014the same wave effect that changes a passing siren\u2019s pitch.",
      hintTooEarly: "Scroll a bit farther right\u2014this galactic dance happens around 4.5 billion years (~10^9.7).",
      hintTooLate: "Earlier than that! Milkomeda forms before our Sun finishes its life\u2014look between 10^9 and 10^10."
    },
    {
      id: "sun_white_dwarf",
      title: "Sun Becomes a White Dwarf",
      eraId: "stelliferous",
      targetExp: 10,
      tolerance: 1.15,
      sprite: "white_dwarf",
      clue: "Our Sun\u2019s total lifespan is about 10 billion (10^10) years.",
      poeticSummary: "After blossoming into a red giant, our Sun exhales a glowing nebula and settles into a diamond-bright ember.",
      plainExplanation: "Medium-sized stars like our Sun burn through their core hydrogen in about 10 billion (10^10) years. Without nuclear fusion, the Sun shrinks into an Earth-sized, super-dense White Dwarf.",
      realWorldLink: "Use the Cosmic Calculator to compare our 1.0 M\u2609 Sun with smaller and larger stars!",
      hintTooEarly: "Try further right\u2014a Sun-like star shines for about 10 billion (10^10) years.",
      hintTooLate: "Closer to the start! Our Sun lives about 10^10 years\u2014much shorter than tiny Red Dwarfs.",
      conceptTrigger: "cosmic_calculator"
    },
    {
      id: "red_dwarf_longevity",
      title: "Red Dwarfs Outlast Sun 1,000\xD7",
      eraId: "stelliferous",
      targetExp: 13,
      tolerance: 1.4,
      sprite: "red_dwarf",
      clue: "1,000\xD7 longer than our Sun (10^10) adds +3 to the exponent!",
      poeticSummary: "While giant suns spend their youth in a flash, humble Red Dwarfs guard their crimson hearth for ten trillion years.",
      plainExplanation: "Red Dwarfs are small, cool stars that sip hydrogen fuel slowly and stir all of it through their core. Because 1,000 = 10^3, multiplying our Sun\u2019s 10^10-year life by 1,000 reaches 10^13 (10 trillion) years!",
      realWorldLink: "This is a real exponent law from math class: 10^10 \xD7 10^3 = 10^(10+3) = 10^13!",
      hintTooEarly: "Red Dwarfs burn fuel much slower than our Sun! Try multiplying 10^10 by 1,000 (add +3 to the exponent \u2192 10^13).",
      hintTooLate: "A bit too far! 1,000\xD7 our Sun\u2019s 10^10 lifespan is 10^13 years\u2014still inside the Stelliferous Era.",
      conceptTrigger: "red_dwarf"
    },
    // --- ERA II: DEGENERATE (10^14 - 10^40) ---
    {
      id: "last_red_dwarf_fades",
      title: "Last Red Dwarf Embers Fade",
      eraId: "degenerate",
      targetExp: 14.2,
      tolerance: 1.8,
      sprite: "red_dwarf",
      clue: "Near 10^14 years (100 trillion), the final starlight dims and the Degenerate Era begins.",
      poeticSummary: "One by one the last ruby lanterns flicker out, leaving the universe in the quiet glow of cooling embers.",
      plainExplanation: "By around 10^14 (100 trillion) years, galaxies run out of fresh hydrogen gas to make new stars, and the final Red Dwarfs cool into quiet remnants. This marks the gate into the Degenerate Era.",
      realWorldLink: "Just like a fireplace after the logs finish burning, heat doesn\u2019t vanish instantly\u2014the coals glow for a long time.",
      hintTooEarly: "Look right at the border between the Stelliferous and Degenerate Eras (around 10^14).",
      hintTooLate: "Much earlier in the Degenerate Era! The last Red Dwarfs fade right around 10^14 years.",
      conceptTrigger: "degenerate_matter"
    },
    {
      id: "galaxies_evaporate",
      title: "Galaxies Evaporate",
      eraId: "degenerate",
      targetExp: 19,
      tolerance: 3,
      sprite: "milkomeda",
      clue: "Around 10^19 years, gravity slingshots most dead stars out of their galaxies.",
      poeticSummary: "Like dandelion seeds on a slow cosmic breeze, ancient stellar remnants drift away from their home galaxies.",
      plainExplanation: "Over 10^19 (ten quintillion) years, close gravitational passes act like cosmic slingshots. About 90% of stellar remnants are flung into empty space, while the remaining 10% spiral into central black holes.",
      realWorldLink: "Space probes like Voyager used the same gravity-assist slingshot trick around Jupiter and Saturn to speed up!",
      hintTooEarly: "Scroll deeper into the Degenerate Era\u2014galaxies take roughly 10^19 years to evaporate.",
      hintTooLate: "Earlier in the Degenerate Era! Look around 10^19 years, well before white dwarfs go dark."
    },
    {
      id: "white_dwarfs_cool",
      title: "White Dwarfs Cool Dark",
      eraId: "degenerate",
      targetExp: 25,
      tolerance: 4,
      sprite: "white_dwarf",
      clue: "Around 10^25 years, white dwarfs radiate their last warmth and become cold Black Dwarfs.",
      poeticSummary: "The crystal hearts of dead suns finally cool to the temperature of deep space, turning invisible in the indigo dark.",
      plainExplanation: "Because white dwarfs are tiny and trapped in the vacuum of space, they lose heat extraordinarily slowly. By ~10^25 years, they finish cooling into cold, dark \u201CBlack Dwarfs.\u201D",
      realWorldLink: "A thermos bottle keeps soup warm using a vacuum layer\u2014space is the ultimate vacuum thermos!",
      hintTooEarly: "White dwarfs hold heat for a staggering time\u2014scroll further into the Degenerate Era (near 10^25).",
      hintTooLate: "Before the proton-decay horizon! Look near the middle of the Degenerate Era (~10^25)."
    },
    {
      id: "proton_decay_horizon",
      title: "Proton Decay Horizon",
      eraId: "degenerate",
      targetExp: 36,
      tolerance: 4.5,
      sprite: "white_dwarf",
      clue: "Near 10^36\u201310^40 years, physicists predict protons themselves may slowly dissolve.",
      poeticSummary: "At the far shore of the Degenerate Era, even the building blocks of atoms gently unwind into faint rays of light.",
      plainExplanation: "Some grand physics theories predict that protons\u2014the core particles of atoms\u2014aren\u2019t immortal and may decay after ~10^36 to 10^40 years, gently dissolving cold planets and black dwarfs into radiation.",
      realWorldLink: "Underground water tanks on Earth right now watch trillions of trillions of protons to test if even one decays!",
      hintTooEarly: "Scroll near the end of the Degenerate Era (around 10^36), right before the Black Hole Era.",
      hintTooLate: "Just before the Black Hole Era begins at 10^40! Look around 10^36."
    },
    // --- ERA III: BLACK HOLE (10^40 - 10^100) ---
    {
      id: "black_holes_reign",
      title: "Black Holes Reign Alone",
      eraId: "blackhole",
      targetExp: 45,
      tolerance: 5.5,
      sprite: "black_hole",
      clue: "After 10^40 years, black holes are the only grand cosmic structures left.",
      poeticSummary: "With every star cooled and every atom unwound, solemn black holes inherit the vast violet cathedral of space.",
      plainExplanation: "Once ordinary matter has faded past 10^40 years, black holes become the sole heavy landmarks in the universe. Yet even they are not truly eternal.",
      realWorldLink: "Astronomers photographed real black hole shadows using an Earth-sized network of radio telescopes!",
      hintTooEarly: "Cross the 10^40 gate into the Black Hole Era (look around 10^45).",
      hintTooLate: "Near the beginning of the Black Hole Era! Look around 10^45 years.",
      conceptTrigger: "hawking_radiation"
    },
    {
      id: "stellar_bh_evaporate",
      title: "Stellar Black Holes Evaporate",
      eraId: "blackhole",
      targetExp: 67,
      tolerance: 6,
      sprite: "black_hole",
      clue: "Around 10^67 years, star-sized black holes finish shining away via Hawking radiation.",
      poeticSummary: "Particle by quantum particle, a black hole the mass of a sun whispers away its mass and ends in a bright final sigh.",
      plainExplanation: "Quantum physics allows black holes to slowly leak tiny particles called Hawking radiation. A stellar-mass black hole takes about 10^67 years to evaporate completely!",
      realWorldLink: "Smaller black holes actually evaporate faster than giant ones\u2014the exact opposite of how stars behave!",
      hintTooEarly: "Scroll toward the middle of the Black Hole Era\u2014stellar black holes last about 10^67 years.",
      hintTooLate: "Earlier than supermassive black holes! Stellar-sized black holes vanish around 10^67 years."
    },
    {
      id: "supermassive_bh_vanish",
      title: "Supermassive Black Holes Vanish",
      eraId: "blackhole",
      targetExp: 98,
      tolerance: 5.5,
      sprite: "black_hole",
      clue: "Near 10^99\u201310^100 (a Googol!) years, the largest galactic black holes finally evaporate.",
      poeticSummary: "At the threshold of a Googol years, the last titans of gravity dissolve into a soft bloom of ancient light.",
      plainExplanation: "Giant black holes at the centers of galaxies hold billions of suns of mass. Through Hawking radiation, they take nearly 10^100 (a Googol!) years to completely evaporate.",
      realWorldLink: "A Googol (1 followed by 100 zeros) is vastly larger than the total number of atoms in the entire observable universe (~10^80)!",
      hintTooEarly: "Keep scrolling all the way near 10^100 (a Googol years) at the end of the Black Hole Era!",
      hintTooLate: "Right before the 10^100 gate into the Dark Era! Look around 10^98\u201310^100."
    },
    // --- ERA IV: DARK ERA (10^100+) ---
    {
      id: "dark_era_silence",
      title: "Silence of the Dark Era",
      eraId: "dark",
      targetExp: 103.5,
      tolerance: 4.5,
      sprite: "dark_photons",
      clue: "Beyond 10^100 years, only stray stretched photons and lonely particles drift across deep time.",
      poeticSummary: "No suns, no worlds, no black holes\u2014only hushed waves of ancient light gliding serenely through endless violet space.",
      plainExplanation: "After 10^100 years, the cosmos enters the Dark Era. With all black holes evaporated, the universe is an unimaginably vast, peaceful ocean of faint photons and tiny leptons like electrons.",
      realWorldLink: "Charting deep time reminds us how precious and bright our young Stelliferous Era truly is!",
      hintTooEarly: "Cross past 10^100 (a Googol years) into the final Dark Era!",
      hintTooLate: "Place it right inside the Dark Era band past 10^100 years.",
      conceptTrigger: "dark_era"
    }
  ];
  var CONCEPTS = [
    {
      id: "logarithmic_scale",
      term: "Logarithmic Scale (10^n)",
      plainLanguage: "Instead of counting 1, 2, 3, a logarithmic scale multiplies by 10 at every step! Moving from 10^9 to 10^10 multiplies time by 10\xD7. Moving by +3 steps multiplies time by 1,000\xD7.",
      everydayAnalogy: "Think of it like zooming out on a map: each click zooms 10 times wider\u2014from your street, to your city, to the whole planet!",
      eraTag: "Core Tool"
    },
    {
      id: "stelliferous_era",
      term: "Stelliferous Era",
      plainLanguage: "\u201CStelliferous\u201D simply means \u201Cfilled with stars.\u201D This is the bright chapter we live in right now, lasting from 1 million (10^6) to 100 trillion (10^14) years.",
      everydayAnalogy: "If the universe\u2019s story were a bonfire, the Stelliferous Era is the lively evening when the flames are dancing high.",
      eraTag: "Era I"
    },
    {
      id: "red_dwarf",
      term: "Red Dwarf Star",
      plainLanguage: "The smallest, coolest, and most common stars in the universe. Because they burn their hydrogen fuel slowly and gently, they outlast our Sun by up to 1,000 times!",
      everydayAnalogy: "A giant blue star is like a race car burning all its fuel in minutes; a Red Dwarf is a tiny bicycle gliding for thousands of miles.",
      eraTag: "Era I"
    },
    {
      id: "cosmic_calculator",
      term: "Cosmic Calculator",
      plainLanguage: "Real astrophysicists use scaling laws to predict a star\u2019s lifespan from its mass. Open the Calculator anytime to test how mass changes a star\u2019s lifetime or to translate huge 10^n numbers!",
      everydayAnalogy: "It\u2019s your archivist\u2019s slide rule\u2014turning mysterious powers of ten into clear, everyday comparisons.",
      eraTag: "Archivist Tool"
    },
    {
      id: "observatory_budget",
      term: "Observatory Sensor Budget",
      plainLanguage: "Real space agencies have limited funding and instruments, so scientists must balance sensors across different cosmic wavelengths. Allocate your 12 sensors in the Budget tool to unlock deeper eras and boost Scan Clarity!",
      everydayAnalogy: "Just like planning a family trip budget, assigning extra sensors to an era gives clearer hints, while spreading them lets you explore further.",
      eraTag: "Archivist Tool"
    },
    {
      id: "degenerate_matter",
      term: "Degenerate Matter",
      plainLanguage: "When medium stars die, gravity squishes their leftover cores into White Dwarfs so tightly packed that a single teaspoon would weigh as much as an elephant!",
      everydayAnalogy: "Imagine squeezing a whole fluffy pillow down to the size of a marble\u2014that super-packed state is degenerate matter.",
      eraTag: "Era II"
    },
    {
      id: "hawking_radiation",
      term: "Hawking Radiation",
      plainLanguage: "Physicist Stephen Hawking discovered that quantum fluctuations near a black hole\u2019s edge let tiny particles escape. Over mind-boggling eras, this slow glow causes black holes to shrink and evaporate.",
      everydayAnalogy: "Like a giant iceberg slowly misting away molecule by molecule in cool air, even black holes eventually vanish.",
      eraTag: "Era III"
    },
    {
      id: "dark_era",
      term: "The Dark Era (10^100+)",
      plainLanguage: "Beyond a Googol (10^100) years, after every star has cooled and every black hole has evaporated, space holds only faint stretched waves of light (photons) and lonely particles.",
      everydayAnalogy: "Like the quiet hush of a concert hall long after the final violin note fades into the rafters.",
      eraTag: "Era IV"
    }
  ];
  var CONCEPT_BY_ID = Object.fromEntries(
    CONCEPTS.map((c) => [c.id, c])
  );
  var TUTORIAL_STEPS = [
    {
      stepNumber: 1,
      tag: "Solar System Zoom \u2022 Step 1 of 4",
      title: "Welcome, Deep-Time Archivist",
      body: "Right now, our brilliant star-filled cosmos is only 13.8 billion years old\u2014just a newborn! Here at home, Earth orbits our warm golden Sun in the early Stelliferous Era.",
      cameraExp: 9,
      zoomScale: 2.2,
      focusSprite: "earth_sun",
      ctaLabel: "Zoom Out to Galaxies \u2192"
    },
    {
      stepNumber: 2,
      tag: "Solar System Zoom \u2022 Step 2 of 4",
      title: "From Suns to Colliding Galaxies",
      body: "As we pull back to galactic scale, ordinary calendars break down. Billions become trillions, and trillions stretch toward a Googol (10^100) years\u2014so archivists use a logarithmic 10^n timeline.",
      cameraExp: 10.2,
      zoomScale: 1.5,
      focusSprite: "milkomeda",
      ctaLabel: "Learn the 10^n Ruler \u2192"
    },
    {
      stepNumber: 3,
      tag: "Solar System Zoom \u2022 Step 3 of 4",
      title: "How to Read 10^n Exponents",
      body: "Every +1 step along this timeline multiplies time by 10! That means 10^10 is 10\xD7 longer than 10^9, and 10^13 (a Red Dwarf\u2019s life) is 1,000\xD7 longer than our Sun\u2019s 10^10-year life.",
      cameraExp: 13,
      zoomScale: 1.15,
      focusSprite: "red_dwarf",
      ctaLabel: "Meet Your Archivist Tools \u2192"
    },
    {
      stepNumber: 4,
      tag: "Solar System Zoom \u2022 Step 4 of 4",
      title: "Chart the Four Grand Eras",
      body: "Drag any milestone card from the tray (or tap a card, then tap the glowing timeline) to place it at the right 10^n exponent. Use the Cosmic Calculator and Observatory Budget anytime to unlock deeper eras!",
      cameraExp: 11.5,
      zoomScale: 1,
      focusSprite: "black_hole",
      ctaLabel: "Start Archiving \u2192"
    }
  ];
  function getEraForExponent(exp) {
    for (let i = ERAS.length - 1; i >= 0; i--) {
      if (exp >= ERAS[i].startExp) {
        return ERAS[i];
      }
    }
    return ERAS[0];
  }
  function formatExponentHuman(exp) {
    const rounded = Math.round(exp * 10) / 10;
    const n = Math.floor(exp);
    const notation = `10^${rounded.toFixed(1)}`;
    if (n < 6) {
      return {
        notation,
        name: `${Math.round(Math.pow(10, exp)).toLocaleString()} years`,
        comparison: "Human history & geological eras on Earth."
      };
    }
    if (n < 9) {
      return {
        notation,
        name: "Millions of years",
        comparison: "Massive blue supergiant stars live and explode in supernova flashes."
      };
    }
    if (n < 12) {
      return {
        notation,
        name: "Billions of years",
        comparison: "Our universe is ~13.8 billion (10^10.1) years old; our Sun lives ~10^10 years."
      };
    }
    if (n < 15) {
      return {
        notation,
        name: "Trillions of years",
        comparison: "Thrifty Red Dwarfs outlast our Sun by up to 1,000\xD7 (10^13 years)!"
      };
    }
    if (n < 21) {
      return {
        notation,
        name: "Quadrillions to Quintillions of years",
        comparison: "New star birth has ceased; galaxies slowly scatter their remnant stars."
      };
    }
    if (n < 36) {
      return {
        notation,
        name: "Sextillions to Decillions of years",
        comparison: "White dwarfs cool into cold Black Dwarfs across quiet amber space."
      };
    }
    if (n < 40) {
      return {
        notation,
        name: "Undecillions of years",
        comparison: "The Proton Decay horizon\u2014ordinary atomic matter may slowly unwind."
      };
    }
    if (n < 70) {
      return {
        notation,
        name: "Quindecillions to Vigintillions of years",
        comparison: "Black holes reign alone; star-sized black holes evaporate near 10^67."
      };
    }
    if (n < 100) {
      return {
        notation,
        name: "Approaching a Googol years",
        comparison: "10^80 is the number of atoms in the observable universe; giant black holes outlast that!"
      };
    }
    return {
      notation,
      name: "A Googol (10^100) years & beyond",
      comparison: "The quiet Dark Era\u2014even supermassive black holes have vanished into gentle light."
    };
  }

  // src/renderer.ts
  var CosmicRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    stars = [];
    particles = [];
    backdropImg = null;
    sprites = {};
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.initStars();
      this.loadAssets();
      this.resize();
    }
    initStars() {
      const hues = ["#fff6db", "#cfe8ff", "#e4d4ff", "#ffd5a8", "#a6f0ff"];
      this.stars = [];
      for (let i = 0; i < 190; i++) {
        const layer = i < 95 ? 0 : i < 155 ? 1 : 2;
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: layer === 0 ? 0.8 + Math.random() * 0.9 : layer === 1 ? 1.2 + Math.random() * 1.1 : 1.7 + Math.random() * 1.4,
          layer,
          phase: Math.random() * Math.PI * 2,
          hue: hues[i % hues.length]
        });
      }
    }
    loadAssets() {
      const bg = new Image();
      bg.src = "assets/backgrounds/cosmic_backdrop.png";
      bg.onload = () => {
        this.backdropImg = bg;
      };
      const keys = [
        "earth_sun",
        "milkomeda",
        "red_dwarf",
        "white_dwarf",
        "black_hole",
        "dark_photons"
      ];
      for (const key of keys) {
        const img = new Image();
        img.src = `assets/sprites/${key}.png`;
        img.onload = () => {
          this.sprites[key] = img;
        };
      }
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    getSize() {
      return { width: this.width, height: this.height };
    }
    getTimelineY() {
      if (this.height < 460) {
        return this.height * 0.45;
      }
      return this.height * 0.48;
    }
    getPixelsPerExponent(zoom) {
      const base = Math.max(22, this.width / 26);
      return base * zoom;
    }
    expToScreenX(exp, cameraExp, zoom) {
      const pxPerExp = this.getPixelsPerExponent(zoom);
      return this.width * 0.5 + (exp - cameraExp) * pxPerExp;
    }
    screenXToExp(screenX, cameraExp, zoom) {
      const pxPerExp = this.getPixelsPerExponent(zoom);
      return cameraExp + (screenX - this.width * 0.5) / pxPerExp;
    }
    spawnCelebration(exp, cameraExp, zoom, color) {
      const cx = this.expToScreenX(exp, cameraExp, zoom);
      const cy = this.getTimelineY();
      for (let i = 0; i < 32; i++) {
        const angle = Math.PI * 2 * i / 32 + Math.random() * 0.25;
        const speed = 55 + Math.random() * 145;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.55,
          color,
          size: 2 + Math.random() * 3.5
        });
      }
    }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
    }
    hitTestPlacedMilestone(x, y, state) {
      const ty = this.getTimelineY();
      for (let i = 0; i < MILESTONES.length; i++) {
        const m = MILESTONES[i];
        if (!state.placedIds.has(m.id)) continue;
        const mx = this.expToScreenX(m.targetExp, state.cameraExp, state.zoom);
        const above = i % 2 === 0;
        const my = ty + (above ? -86 : 86);
        const dx = x - mx;
        const dy = y - my;
        if (dx * dx + dy * dy <= 38 * 38) {
          return m;
        }
      }
      return null;
    }
    render(state) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const era = getEraForExponent(state.cameraExp);
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, era.bgTop);
      skyGrad.addColorStop(0.55, era.bgBottom);
      skyGrad.addColorStop(1, "#070816");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);
      if (this.backdropImg) {
        const aspect = this.backdropImg.width / this.backdropImg.height;
        const drawH = h;
        const drawW = drawH * aspect;
        const parallaxOffset = (state.cameraExp * 28 % drawW + drawW) % drawW;
        ctx.save();
        const backdropAlpha = era.id === "stelliferous" ? 0.48 : era.id === "degenerate" ? 0.36 : era.id === "blackhole" ? 0.24 : 0.14;
        ctx.globalAlpha = backdropAlpha;
        for (let x = -parallaxOffset; x < w; x += drawW) {
          ctx.drawImage(this.backdropImg, x, 0, drawW, drawH);
        }
        ctx.restore();
      }
      const nebGrad = ctx.createRadialGradient(
        w * 0.5,
        this.getTimelineY(),
        40,
        w * 0.5,
        this.getTimelineY(),
        Math.max(w, h) * 0.65
      );
      nebGrad.addColorStop(0, era.nebulaTint);
      nebGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = nebGrad;
      ctx.fillRect(0, 0, w, h);
      const starDensityFactor = era.id === "stelliferous" ? 1 : era.id === "degenerate" ? 0.68 : era.id === "blackhole" ? 0.4 : 0.22;
      for (let i = 0; i < this.stars.length; i++) {
        if (i / this.stars.length > starDensityFactor) continue;
        const s = this.stars[i];
        const speed = (s.layer + 1) * 14;
        const sx = ((s.x * w - state.cameraExp * speed) % w + w) % w;
        const sy = s.y * h;
        const twinkle = 0.55 + 0.45 * Math.sin(state.time * (1.2 + s.layer * 0.5) + s.phase);
        ctx.globalAlpha = twinkle * (era.id === "dark" ? 0.55 : 0.9);
        ctx.fillStyle = era.id === "degenerate" ? "#ffd9a8" : era.id === "dark" ? "#b8d8ff" : s.hue;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (state.screen === "title") {
        this.renderTitleBackdropShowcase(state);
      } else if (state.screen === "tutorial") {
        this.renderTimeline(state, 0.22);
        this.renderTutorialShowcase(state);
      } else {
        this.renderTimeline(state, 1);
        this.renderPlacedMilestones(state);
        this.renderDropPreview(state);
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    renderTitleBackdropShowcase(state) {
      const ctx = this.ctx;
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const orbitR = Math.min(this.width, this.height) * 0.36;
      ctx.save();
      ctx.strokeStyle = "rgba(245, 206, 120, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(182, 148, 255, 0.14)";
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR * 1.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const orbitSprites = ["earth_sun", "milkomeda", "red_dwarf", "black_hole"];
      orbitSprites.forEach((key, idx) => {
        const img = this.sprites[key];
        if (!img) return;
        const angle = state.time * 0.14 + idx * Math.PI / 2;
        const sx = cx + Math.cos(angle) * orbitR * 1.28;
        const sy = cy + Math.sin(angle) * orbitR * 0.72;
        const sz = 78;
        ctx.globalAlpha = 0.72;
        ctx.drawImage(img, sx - sz / 2, sy - sz / 2, sz, sz);
      });
      ctx.restore();
    }
    renderTutorialShowcase(state) {
      const ctx = this.ctx;
      const step = TUTORIAL_STEPS[Math.min(state.tutorialStep, TUTORIAL_STEPS.length - 1)];
      const cx = this.width * 0.5;
      const cy = Math.min(this.height * 0.29, this.height - 280);
      const radius = Math.min(this.width, this.height) * 0.17;
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const pulse = (state.time * 0.35 + i * 0.25) % 1;
        const r = radius * (0.65 + pulse * 1.6);
        ctx.strokeStyle = `rgba(245, 206, 120, ${(1 - pulse) * 0.28})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      const img = this.sprites[step.focusSprite];
      if (img) {
        const bob = Math.sin(state.time * 1.8) * 6;
        const size = Math.min(186, Math.max(110, radius * 1.55));
        ctx.save();
        ctx.translate(cx, cy + bob);
        ctx.rotate(Math.sin(state.time * 0.5) * 0.05);
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      ctx.font = "700 14px SpaceMono, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f5ce78";
      ctx.fillText(`SCALE: 10^${step.cameraExp.toFixed(1)} YEARS`, cx, cy + radius * 0.98 + 20);
      ctx.restore();
    }
    renderTimeline(state, alphaMultiplier) {
      const ctx = this.ctx;
      const w = this.width;
      const ty = this.getTimelineY();
      const pxPerExp = this.getPixelsPerExponent(state.zoom);
      ctx.save();
      ctx.globalAlpha = alphaMultiplier;
      for (const era of ERAS) {
        const x1 = Math.max(-40, this.expToScreenX(era.startExp, state.cameraExp, state.zoom));
        const x2 = Math.min(w + 40, this.expToScreenX(era.endExp, state.cameraExp, state.zoom));
        if (x2 < 0 || x1 > w) continue;
        const unlocked = state.budget[era.id] >= era.minSensors;
        ctx.fillStyle = unlocked ? era.nebulaTint : "rgba(18, 16, 36, 0.42)";
        ctx.fillRect(x1, ty - 28, Math.max(0, x2 - x1), 56);
        const labelX = Math.max(100, Math.min(w - 100, (x1 + x2) * 0.5));
        if (x2 - x1 > 90) {
          ctx.font = "700 13px SpaceMono, monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = unlocked ? era.accentColor : "rgba(185, 181, 214, 0.55)";
          const statusTag = unlocked ? era.shortName.toUpperCase() : `${era.shortName.toUpperCase()} (LOCKED)`;
          ctx.fillText(statusTag, labelX, ty - 38);
        }
        if (era.startExp > 8) {
          const gx = this.expToScreenX(era.startExp, state.cameraExp, state.zoom);
          if (gx >= -10 && gx <= w + 10) {
            const gateGrad = ctx.createLinearGradient(gx, ty - 140, gx, ty + 140);
            gateGrad.addColorStop(0, "rgba(255,255,255,0)");
            gateGrad.addColorStop(0.5, era.accentColor);
            gateGrad.addColorStop(1, "rgba(255,255,255,0)");
            ctx.strokeStyle = gateGrad;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(gx, ty - 140);
            ctx.lineTo(gx, ty + 140);
            ctx.stroke();
          }
        }
      }
      if (state.selectedMilestoneId) {
        const m = MILESTONES.find((item) => item.id === state.selectedMilestoneId);
        if (m) {
          const era = ERAS.find((e) => e.id === m.eraId);
          if (state.budget[m.eraId] > era.minSensors) {
            const rx = this.expToScreenX(m.targetExp, state.cameraExp, state.zoom);
            const rw = Math.max(38, m.tolerance * 2.2 * pxPerExp);
            const pulse = 0.22 + 0.14 * Math.sin(state.time * 3.2);
            ctx.fillStyle = `rgba(123, 227, 246, ${pulse})`;
            ctx.fillRect(rx - rw * 0.5, ty - 24, rw, 48);
            ctx.strokeStyle = "rgba(123, 227, 246, 0.7)";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(rx - rw * 0.5, ty - 24, rw, 48);
          }
        }
      }
      const axisGrad = ctx.createLinearGradient(0, ty, w, ty);
      axisGrad.addColorStop(0, "rgba(245, 206, 120, 0.25)");
      axisGrad.addColorStop(0.5, "rgba(245, 206, 120, 0.92)");
      axisGrad.addColorStop(1, "rgba(182, 148, 255, 0.35)");
      ctx.strokeStyle = axisGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, ty);
      ctx.lineTo(w, ty);
      ctx.stroke();
      const step = pxPerExp >= 52 ? 1 : pxPerExp >= 22 ? 2 : pxPerExp >= 12 ? 5 : 10;
      const minVisible = Math.max(
        Math.floor(MIN_TIMELINE_EXP),
        Math.floor(this.screenXToExp(-40, state.cameraExp, state.zoom))
      );
      const maxVisible = Math.min(
        Math.ceil(MAX_TIMELINE_EXP),
        Math.ceil(this.screenXToExp(w + 40, state.cameraExp, state.zoom))
      );
      ctx.textAlign = "center";
      for (let n = minVisible; n <= maxVisible; n++) {
        const tx = this.expToScreenX(n, state.cameraExp, state.zoom);
        const isMajor = n % step === 0 || n === 9 || n === 10 || n === 13 || n === 14 || n === 40 || n === 100;
        const tickH = isMajor ? 14 : 6;
        ctx.strokeStyle = isMajor ? "rgba(245, 206, 120, 0.85)" : "rgba(255, 255, 255, 0.28)";
        ctx.lineWidth = isMajor ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(tx, ty - tickH);
        ctx.lineTo(tx, ty + tickH);
        ctx.stroke();
        if (isMajor) {
          ctx.font = "700 12px SpaceMono, monospace";
          ctx.fillStyle = "#f4f1ff";
          ctx.fillText(`10^${n}`, tx, ty + 30);
        }
      }
      ctx.strokeStyle = "rgba(245, 206, 120, 0.35)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, ty - 115);
      ctx.lineTo(w * 0.5, ty + 115);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    renderPlacedMilestones(state) {
      const ctx = this.ctx;
      const ty = this.getTimelineY();
      for (let i = 0; i < MILESTONES.length; i++) {
        const m = MILESTONES[i];
        if (!state.placedIds.has(m.id)) continue;
        const mx = this.expToScreenX(m.targetExp, state.cameraExp, state.zoom);
        if (mx < -120 || mx > this.width + 120) continue;
        const above = i % 2 === 0;
        const offsetY = this.height < 460 ? above ? -62 : 62 : above ? -86 : 86;
        const my = ty + offsetY;
        const era = ERAS.find((e) => e.id === m.eraId);
        ctx.strokeStyle = era.accentColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, ty);
        ctx.lineTo(mx, my + (above ? 28 : -28));
        ctx.stroke();
        ctx.fillStyle = era.accentColor;
        ctx.beginPath();
        ctx.arc(mx, ty, 5.5, 0, Math.PI * 2);
        ctx.fill();
        const spriteSize = this.height < 460 ? 48 : 60;
        ctx.save();
        ctx.fillStyle = "rgba(12, 15, 36, 0.85)";
        ctx.strokeStyle = era.accentColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mx, my, spriteSize * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const img = this.sprites[m.sprite];
        if (img) {
          ctx.drawImage(img, mx - spriteSize / 2, my - spriteSize / 2, spriteSize, spriteSize);
        }
        ctx.font = "700 12px Spectral, Georgia, serif";
        const labelText = m.title;
        const textW = Math.min(180, ctx.measureText(labelText).width + 18);
        const pillY = above ? my - spriteSize * 0.54 - 24 : my + spriteSize * 0.54 + 6;
        ctx.fillStyle = "rgba(11, 14, 34, 0.9)";
        ctx.strokeStyle = "rgba(245, 206, 120, 0.42)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(mx - textW / 2, pillY, textW, 20, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fffaf0";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(labelText, mx, pillY + 10.5, textW - 10);
        ctx.restore();
      }
    }
    renderDropPreview(state) {
      if (!state.selectedMilestoneId) return;
      const m = MILESTONES.find((item) => item.id === state.selectedMilestoneId);
      if (!m) return;
      const ctx = this.ctx;
      const ty = this.getTimelineY();
      const targetExp = state.hoverExp ?? state.cameraExp;
      const px = state.dragPointer.active ? state.dragPointer.x : this.expToScreenX(targetExp, state.cameraExp, state.zoom);
      const py = state.dragPointer.active ? state.dragPointer.y : ty;
      const snappedExp = this.screenXToExp(px, state.cameraExp, state.zoom);
      ctx.save();
      ctx.strokeStyle = "rgba(245, 206, 120, 0.78)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      const pulse = 10 + Math.sin(state.time * 6) * 3;
      ctx.strokeStyle = "#f5ce78";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(px, ty, pulse, 0, Math.PI * 2);
      ctx.stroke();
      const img = this.sprites[m.sprite];
      if (img && state.dragPointer.active) {
        ctx.globalAlpha = 0.92;
        ctx.drawImage(img, px - 34, py - 34, 68, 68);
        ctx.globalAlpha = 1;
      }
      const badgeText = `Drop at 10^${snappedExp.toFixed(1)} yrs`;
      ctx.font = "700 12px SpaceMono, monospace";
      const bw = ctx.measureText(badgeText).width + 20;
      const bx = Math.max(12, Math.min(this.width - bw - 12, px - bw / 2));
      const by = ty - 66;
      ctx.fillStyle = "rgba(18, 22, 52, 0.95)";
      ctx.strokeStyle = "#f5ce78";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f5ce78";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, bx + bw / 2, by + 13);
      ctx.restore();
    }
  };

  // src/ui.ts
  var CosmicUI = class {
    cb;
    titleScreen = document.getElementById("title-screen");
    btnStart = document.getElementById("btn-start");
    btnContinue = document.getElementById("btn-continue");
    topHud = document.getElementById("top-hud");
    hudExponent = document.getElementById("hud-exponent");
    hudEraDot = document.getElementById("hud-era-dot");
    hudEraName = document.getElementById("hud-era-name");
    hudProgress = document.getElementById("hud-progress");
    hudScore = document.getElementById("hud-score");
    btnCalc = document.getElementById("btn-calculator");
    btnBudget = document.getElementById("btn-budget");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    feedbackBanner = document.getElementById("feedback-banner");
    feedbackText = document.getElementById("feedback-text");
    feedbackClose = document.getElementById("feedback-close");
    bottomDock = document.getElementById("bottom-dock");
    eraJumpBar = document.getElementById("era-jump-bar");
    btnZoomOut = document.getElementById("btn-zoom-out");
    btnZoomIn = document.getElementById("btn-zoom-in");
    trayTitle = document.getElementById("tray-title");
    trayHint = document.getElementById("tray-hint");
    milestoneCardsEl = document.getElementById("milestone-cards");
    tutorialOverlay = document.getElementById("tutorial-overlay");
    tutorialStepTag = document.getElementById("tutorial-step-tag");
    tutorialTitle = document.getElementById("tutorial-title");
    tutorialBody = document.getElementById("tutorial-body");
    btnTutorialSkip = document.getElementById("btn-tutorial-skip");
    btnTutorialNext = document.getElementById("btn-tutorial-next");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalDialog = document.getElementById("modal-dialog");
    feedbackTimer = null;
    calcTab = "stars";
    calcStarMass = 0.2;
    calcExp = 13;
    constructor(callbacks) {
      this.cb = callbacks;
      this.bindStaticEvents();
      this.updateControlCopy();
    }
    bindStaticEvents() {
      this.btnStart.addEventListener("click", () => this.cb.onStartNew());
      this.btnContinue.addEventListener("click", () => this.cb.onContinue());
      this.btnTutorialNext.addEventListener("click", () => this.cb.onTutorialNext());
      this.btnTutorialSkip.addEventListener("click", () => this.cb.onTutorialSkip());
      this.btnCalc.addEventListener("click", () => this.cb.onOpenModal("calculator"));
      this.btnBudget.addEventListener("click", () => this.cb.onOpenModal("budget"));
      this.btnGlossary.addEventListener("click", () => this.cb.onOpenModal("glossary"));
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.btnZoomIn.addEventListener("click", () => this.cb.onZoom(1.32));
      this.btnZoomOut.addEventListener("click", () => this.cb.onZoom(1 / 1.32));
      this.feedbackClose.addEventListener("click", () => this.hideFeedback());
      this.modalBackdrop.addEventListener("click", (e) => {
        if (e.target === this.modalBackdrop) {
          this.cb.onCloseModal();
        }
      });
    }
    updateControlCopy() {
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
      this.trayHint.textContent = isTouch ? "Tap a card, then tap the timeline to place it \u2022 Swipe to scroll" : "Drag a card onto the 10^n timeline \u2014 or click a card, then click the timeline";
    }
    setHasSave(hasSave) {
      this.btnContinue.classList.toggle("hidden", !hasSave);
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
    }
    setScreen(screen, tutorialStep) {
      this.titleScreen.classList.toggle("hidden", screen !== "title");
      this.tutorialOverlay.classList.toggle("hidden", screen !== "tutorial");
      const showHud = screen === "playing" || screen === "gameover";
      this.topHud.classList.toggle("hidden", !showHud);
      this.bottomDock.classList.toggle("hidden", !showHud);
      if (screen === "tutorial") {
        const step = TUTORIAL_STEPS[Math.min(tutorialStep, TUTORIAL_STEPS.length - 1)];
        this.tutorialStepTag.textContent = step.tag;
        this.tutorialTitle.textContent = step.title;
        this.tutorialBody.textContent = step.body;
        this.btnTutorialNext.textContent = step.ctaLabel;
      }
    }
    updateHud(cameraExp, placedCount, score, budget, needsBudgetHint) {
      const era = getEraForExponent(cameraExp);
      this.hudExponent.textContent = `10^${cameraExp.toFixed(1)} yrs`;
      this.hudEraName.textContent = era.name;
      this.hudEraDot.style.background = era.accentColor;
      this.hudProgress.textContent = `${placedCount} / ${MILESTONES.length}`;
      this.hudScore.textContent = `${score}`;
      this.btnBudget.classList.toggle("highlight", needsBudgetHint);
      this.eraJumpBar.innerHTML = "";
      for (const e of ERAS) {
        const unlocked = budget[e.id] >= e.minSensors;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `era-jump-btn${era.id === e.id ? " active" : ""}${unlocked ? "" : " locked"}`;
        btn.textContent = unlocked ? `${e.shortName} (10^${e.startExp})` : `\u{1F512} ${e.shortName}`;
        btn.addEventListener("click", () => this.cb.onJumpToEra(e.id));
        this.eraJumpBar.appendChild(btn);
      }
    }
    renderMilestoneTray(placedIds, selectedId, budget) {
      const remaining = MILESTONES.filter((m) => !placedIds.has(m.id));
      this.trayTitle.textContent = remaining.length > 0 ? `Uncharted Milestones (${remaining.length} left)` : "All 12 Deep-Time Milestones Archived!";
      this.milestoneCardsEl.innerHTML = "";
      if (remaining.length === 0) {
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "btn-primary";
        doneBtn.style.fontSize = "15px";
        doneBtn.style.padding = "8px 18px";
        doneBtn.textContent = "View Completed Cosmic Archive";
        doneBtn.addEventListener("click", () => this.cb.onOpenModal("complete"));
        this.milestoneCardsEl.appendChild(doneBtn);
        return;
      }
      for (const m of remaining) {
        const era = ERAS.find((e) => e.id === m.eraId);
        const unlocked = budget[m.eraId] >= era.minSensors;
        const card = document.createElement("div");
        card.className = `milestone-card${selectedId === m.id ? " selected" : ""}${unlocked ? "" : " locked"}`;
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        const img = document.createElement("img");
        img.src = `assets/sprites/${m.sprite}.png`;
        img.alt = m.title;
        const info = document.createElement("div");
        info.className = "milestone-card-info";
        const title = document.createElement("div");
        title.className = "milestone-card-title";
        title.textContent = m.title;
        const eraLabel = document.createElement("div");
        eraLabel.className = "milestone-card-era";
        eraLabel.style.color = unlocked ? era.accentColor : "#b9b5d6";
        eraLabel.textContent = unlocked ? era.shortName : `Assign ${era.minSensors} Budget Sensors`;
        info.appendChild(title);
        info.appendChild(eraLabel);
        card.appendChild(img);
        card.appendChild(info);
        if (!unlocked) {
          card.addEventListener("click", () => {
            this.cb.onClickSound();
            this.cb.onOpenModal("budget");
          });
        } else {
          card.addEventListener("pointerdown", (e) => {
            if (e.button !== 0 && e.pointerType === "mouse") return;
            this.cb.onSelectMilestone(selectedId === m.id ? null : m.id);
            this.cb.onStartCardDrag(m.id, e.clientX, e.clientY);
          });
        }
        this.milestoneCardsEl.appendChild(card);
      }
    }
    showFeedback(message, kind = "hint", durationMs = 6500) {
      this.feedbackText.textContent = message;
      this.feedbackBanner.classList.remove("hidden", "hint", "success");
      this.feedbackBanner.classList.add(kind);
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
      }
      this.feedbackTimer = window.setTimeout(() => this.hideFeedback(), durationMs);
    }
    hideFeedback() {
      this.feedbackBanner.classList.add("hidden");
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
        this.feedbackTimer = null;
      }
    }
    closeModal() {
      this.modalBackdrop.classList.add("hidden");
      this.modalDialog.innerHTML = "";
    }
    openConceptModal(conceptId) {
      const note = CONCEPT_BY_ID[conceptId];
      if (!note) return;
      this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <div class="tutorial-step-tag" style="margin-bottom:4px;">Archivist's Field Note &bull; ${note.eraTag}</div>
          <h2 class="modal-title">${note.term}</h2>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <p class="story-science">${note.plainLanguage}</p>
      <div class="calc-box">
        <div class="calc-stat-label" style="color:#7be3f6;margin-bottom:4px;">Everyday Comparison</div>
        <div style="font-size:15px;line-height:1.45;">${note.everydayAnalogy}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button id="concept-ok" class="btn-primary" type="button" style="font-size:15px;padding:10px 22px;">Got It!</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      this.modalDialog.querySelector(".modal-close")?.addEventListener("click", () => this.cb.onCloseModal());
      this.modalDialog.querySelector("#concept-ok")?.addEventListener("click", () => this.cb.onCloseModal());
    }
    openStoryModal(milestone, isNewPlacement) {
      const era = ERAS.find((e) => e.id === milestone.eraId);
      this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <div class="tutorial-step-tag" style="color:${era.accentColor};">
            ${isNewPlacement ? "Milestone Archived! +100 pts" : "Archived Entry"} &bull; 10^${milestone.targetExp.toFixed(1)} Years
          </div>
          <h2 class="modal-title">${milestone.title}</h2>
          <p class="modal-subtitle">${era.name} (${era.tagline})</p>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="story-hero">
        <img src="assets/sprites/${milestone.sprite}.png" alt="${milestone.title}" />
        <p class="story-poetic" style="margin:0;">\u201C${milestone.poeticSummary}\u201D</p>
      </div>
      <p class="story-science">${milestone.plainExplanation}</p>
      <div class="calc-box">
        <div class="calc-stat-label" style="color:#7be3f6;margin-bottom:4px;">Real-World Science Connection</div>
        <div style="font-size:14px;line-height:1.45;">${milestone.realWorldLink}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button id="story-ok" class="btn-primary" type="button" style="font-size:15px;padding:10px 22px;">Continue Charting</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      this.modalDialog.querySelector(".modal-close")?.addEventListener("click", () => this.cb.onCloseModal());
      this.modalDialog.querySelector("#story-ok")?.addEventListener("click", () => this.cb.onCloseModal());
    }
    openCalculatorModal() {
      this.renderCalculatorContent();
      this.modalBackdrop.classList.remove("hidden");
    }
    renderCalculatorContent() {
      const mass = this.calcStarMass;
      const sunMultiple = Math.pow(mass, -2.5);
      const lifeExp = 10 + Math.log10(sunMultiple);
      const starClass = mass < 0.45 ? "Red Dwarf (Thrifty & Ancient)" : mass < 0.85 ? "Orange Dwarf (Steady)" : mass < 1.35 ? "Yellow Sun-like Star" : mass < 5 ? "Bright White-Blue Star" : "Blue Supergiant (Lives Fast!)";
      const starColor = mass < 0.45 ? "#ff6b4a" : mass < 0.85 ? "#ffb35c" : mass < 1.35 ? "#ffe285" : mass < 5 ? "#c2e4ff" : "#7ec8ff";
      const scaleInfo = formatExponentHuman(this.calcExp);
      const scaleEra = getEraForExponent(this.calcExp);
      this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Bespoke Cosmic Calculator</h2>
          <p class="modal-subtitle">Compare star longevity &amp; translate huge 10^n powers of ten</p>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="tab-row">
        <button id="tab-stars" class="tab-btn${this.calcTab === "stars" ? " active" : ""}" type="button">Star Mass vs. Lifespan</button>
        <button id="tab-scale" class="tab-btn${this.calcTab === "scale" ? " active" : ""}" type="button">10^n Scale Converter</button>
      </div>
      ${this.calcTab === "stars" ? `
        <div class="calc-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <div class="calc-stat-label">Star Mass (compared to our Sun = 1.0 M\u2609)</div>
              <div style="font-size:20px;font-weight:700;color:${starColor};margin-top:2px;">${mass.toFixed(2)} M\u2609 &mdash; ${starClass}</div>
            </div>
            <div style="width:44px;height:44px;border-radius:50%;background:${starColor};box-shadow:0 0 22px ${starColor};flex-shrink:0;"></div>
          </div>
          <input id="slider-mass" class="calc-slider" type="range" min="0.08" max="15" step="0.02" value="${mass}" />
          <div class="calc-readout-grid">
            <div class="calc-stat">
              <div class="calc-stat-label">Estimated Lifespan</div>
              <div class="calc-stat-val">10^${lifeExp.toFixed(1)} yrs</div>
            </div>
            <div class="calc-stat">
              <div class="calc-stat-label">Compared to Our Sun</div>
              <div class="calc-stat-val">${sunMultiple >= 1 ? `${Math.round(sunMultiple).toLocaleString()}\xD7 longer` : `${(sunMultiple * 100).toFixed(2)}% of Sun`}</div>
            </div>
          </div>
          <p style="margin:12px 0 0;font-size:14px;color:#b9b5d6;line-height:1.45;">
            Rule of thumb: Heavier stars have crushing gravity that burns fuel recklessly fast. Tiny Red Dwarfs (~0.1 M\u2609) sip fuel slowly and outlast our Sun by 1,000\xD7!
          </p>
        </div>
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <button id="btn-preset-rd" class="btn-secondary" type="button">Try Red Dwarf (0.1 M\u2609)</button>
          <button id="btn-jump-calc" class="btn-primary" type="button" style="font-size:15px;padding:9px 18px;">Jump Timeline to 10^${lifeExp.toFixed(1)}</button>
        </div>
      ` : `
        <div class="calc-box">
          <div class="calc-stat-label">Choose Exponent n in 10^n Years</div>
          <div style="font-size:24px;font-weight:700;color:#f5ce78;margin-top:2px;" class="mono">10^${this.calcExp.toFixed(1)} years</div>
          <input id="slider-exp" class="calc-slider" type="range" min="6" max="105" step="0.5" value="${this.calcExp}" />
          <div class="calc-readout-grid">
            <div class="calc-stat">
              <div class="calc-stat-label">Number Scale</div>
              <div class="calc-stat-val" style="font-size:14px;">${scaleInfo.name}</div>
            </div>
            <div class="calc-stat">
              <div class="calc-stat-label">Cosmic Era</div>
              <div class="calc-stat-val" style="font-size:14px;color:${scaleEra.accentColor};">${scaleEra.name}</div>
            </div>
          </div>
          <p style="margin:12px 0 0;font-size:15px;line-height:1.45;">${scaleInfo.comparison}</p>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="btn-jump-scale" class="btn-primary" type="button" style="font-size:15px;padding:9px 18px;">Jump Timeline to 10^${this.calcExp.toFixed(1)}</button>
        </div>
      `}
    `;
      this.modalDialog.querySelector(".modal-close")?.addEventListener("click", () => this.cb.onCloseModal());
      this.modalDialog.querySelector("#tab-stars")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.calcTab = "stars";
        this.renderCalculatorContent();
      });
      this.modalDialog.querySelector("#tab-scale")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.calcTab = "scale";
        this.renderCalculatorContent();
      });
      const massSlider = this.modalDialog.querySelector("#slider-mass");
      massSlider?.addEventListener("input", () => {
        this.calcStarMass = parseFloat(massSlider.value);
        this.renderCalculatorContent();
      });
      this.modalDialog.querySelector("#btn-preset-rd")?.addEventListener("click", () => {
        this.cb.onClickSound();
        this.calcStarMass = 0.1;
        this.renderCalculatorContent();
      });
      this.modalDialog.querySelector("#btn-jump-calc")?.addEventListener("click", () => {
        this.cb.onCloseModal();
        this.cb.onJumpToExp(Math.max(8.5, Math.min(106, lifeExp)));
      });
      const expSlider = this.modalDialog.querySelector("#slider-exp");
      expSlider?.addEventListener("input", () => {
        this.calcExp = parseFloat(expSlider.value);
        this.renderCalculatorContent();
      });
      this.modalDialog.querySelector("#btn-jump-scale")?.addEventListener("click", () => {
        this.cb.onCloseModal();
        this.cb.onJumpToExp(Math.max(8.5, Math.min(106, this.calcExp)));
      });
    }
    openBudgetModal(budget) {
      const used = budget.stelliferous + budget.degenerate + budget.blackhole + budget.dark;
      const free = TOTAL_SENSORS - used;
      const rowsHtml = ERAS.map((era) => {
        const val = budget[era.id];
        const unlocked = val >= era.minSensors;
        const boosted = val > era.minSensors;
        const statusText = boosted ? "Unlocked + Deep-Scan Hint Aura!" : unlocked ? "Unlocked for Archiving" : `Needs ${era.minSensors} sensors to unlock`;
        return `
        <div class="budget-row">
          <div style="flex:1;min-width:190px;">
            <div style="font-weight:700;font-size:16px;color:${era.accentColor};">${era.name}</div>
            <div style="font-size:13px;color:#b9b5d6;">${era.sensorName} &bull; <span style="color:${unlocked ? "#6ee7b7" : "#f2a65a"}">${statusText}</span></div>
          </div>
          <div class="budget-controls">
            <button class="budget-step-btn" data-era="${era.id}" data-delta="-1" type="button" ${val <= 0 ? "disabled" : ""}>\u2212</button>
            <span class="mono" style="min-width:48px;text-align:center;font-weight:700;font-size:16px;">${val} / ${era.minSensors}</span>
            <button class="budget-step-btn" data-era="${era.id}" data-delta="1" type="button" ${free <= 0 ? "disabled" : ""}>+</button>
          </div>
        </div>
      `;
      }).join("");
      this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Era Observatory Budget</h2>
          <p class="modal-subtitle">Balance your ${TOTAL_SENSORS} cosmic sensors across the four eras</p>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="calc-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <div class="calc-stat-label">Unassigned Sensors Available</div>
          <div class="calc-stat-val" style="color:${free > 0 ? "#6ee7b7" : "#f5ce78"};">${free} of ${TOTAL_SENSORS} Sensors Free</div>
        </div>
        <div style="font-size:13px;color:#b9b5d6;max-width:340px;">
          Meet an era's minimum to unlock its milestone cards. Assign extra sensors above the minimum to reveal glowing <strong>Deep-Scan Hint Auras</strong> on the timeline!
        </div>
      </div>
      ${rowsHtml}
      <div style="display:flex;justify-content:flex-end;margin-top:12px;">
        <button id="budget-done" class="btn-primary" type="button" style="font-size:15px;padding:10px 22px;">Apply Allocation</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      this.modalDialog.querySelector(".modal-close")?.addEventListener("click", () => this.cb.onCloseModal());
      this.modalDialog.querySelector("#budget-done")?.addEventListener("click", () => this.cb.onCloseModal());
      this.modalDialog.querySelectorAll(".budget-step-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const eraId = btn.dataset.era;
          const delta = parseInt(btn.dataset.delta || "0", 10);
          this.cb.onAdjustBudget(eraId, delta);
        });
      });
    }
    openGlossaryModal() {
      const itemsHtml = CONCEPTS.map(
        (c) => `
      <div class="glossary-item">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div class="glossary-term">${c.term}</div>
          <span class="mono" style="font-size:11px;color:#b9b5d6;">${c.eraTag}</span>
        </div>
        <p class="glossary-plain">${c.plainLanguage}</p>
        <p class="glossary-analogy">Analogy: ${c.everydayAnalogy}</p>
      </div>
    `
      ).join("");
      this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Archivist's Plain-Language Guide</h2>
          <p class="modal-subtitle">Approachable explanations of deep-time cosmology for K\u201312 explorers &amp; families</p>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="glossary-grid">${itemsHtml}</div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      this.modalDialog.querySelector(".modal-close")?.addEventListener("click", () => this.cb.onCloseModal());
    }
    openCompleteModal(score) {
      this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <div class="tutorial-step-tag" style="color:#6ee7b7;">Cosmic Atlas Complete</div>
          <h2 class="modal-title">Master of Deep Time</h2>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <p class="story-poetic">
        \u201CFrom our warm golden Sun to the hushed violet hush past 10^100 years, you have charted all four grand eras of the universe\u2019s future.\u201D
      </p>
      <div class="calc-readout-grid" style="margin-bottom:16px;">
        <div class="calc-stat">
          <div class="calc-stat-label">Milestones Charted</div>
          <div class="calc-stat-val">${MILESTONES.length} / ${MILESTONES.length}</div>
        </div>
        <div class="calc-stat">
          <div class="calc-stat-label">Archive Score</div>
          <div class="calc-stat-val">${score}</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <button id="complete-replay" class="btn-secondary" type="button">Start Fresh Archive</button>
        <button id="complete-explore" class="btn-primary" type="button" style="font-size:15px;padding:10px 22px;">Keep Exploring Timeline</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      this.modalDialog.querySelector(".modal-close")?.addEventListener("click", () => this.cb.onCloseModal());
      this.modalDialog.querySelector("#complete-explore")?.addEventListener("click", () => this.cb.onCloseModal());
      this.modalDialog.querySelector("#complete-replay")?.addEventListener("click", () => this.cb.onResetRun());
    }
  };

  // src/main.ts
  var SAVE_KEY = "deep_time_archivist_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    placedIds: [],
    seenConcepts: [],
    budget: { ...DEFAULT_BUDGET },
    score: 0,
    tutorialDone: false,
    cameraExp: 10.2
  };
  var DeepTimeGame = class {
    canvas;
    renderer;
    audio;
    ui;
    screen = "title";
    tutorialStep = 0;
    tutorialTransition = 0;
    cameraExp = 10.2;
    targetCameraExp = 10.2;
    zoom = 1.45;
    targetZoom = 1.45;
    time = 0;
    paused = false;
    placedIds = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    budget = { ...DEFAULT_BUDGET };
    score = 0;
    tutorialDone = false;
    selectedMilestoneId = null;
    activeModal = null;
    pendingConceptId = null;
    // Pointer & drag state
    isPanning = false;
    panStartX = 0;
    panStartExp = 10.2;
    panMoved = false;
    dragPointer = { x: 0, y: 0, active: false };
    hoverExp = null;
    lastFrameMs = 0;
    rafId = 0;
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.renderer = new CosmicRenderer(this.canvas);
      this.audio = new CosmicAudio();
      this.ui = new CosmicUI({
        onStartNew: () => this.startGame(false),
        onContinue: () => this.startGame(true),
        onTutorialNext: () => this.advanceTutorial(),
        onTutorialSkip: () => this.finishTutorial(),
        onSelectMilestone: (id) => this.selectMilestone(id),
        onStartCardDrag: (id, x, y) => this.beginCardDrag(id, x, y),
        onJumpToEra: (eraId) => this.jumpToEra(eraId),
        onJumpToExp: (exp) => this.jumpToExponent(exp),
        onZoom: (factor) => this.zoomBy(factor),
        onOpenModal: (modal) => this.openModal(modal),
        onCloseModal: () => this.closeModal(),
        onToggleMute: () => this.toggleMute(),
        onAdjustBudget: (eraId, delta) => this.adjustBudget(eraId, delta),
        onResetRun: () => this.resetRun(),
        onClickSound: () => this.audio.playClick()
      });
      this.bindInputs();
      this.registerWindowHandle();
      this.hydrateSave();
      this.startLoop();
    }
    async hydrateSave() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          const placed = Array.isArray(raw.placedIds) ? raw.placedIds.filter((id) => MILESTONES.some((m) => m.id === id)) : [];
          const seen = Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [];
          const b = raw.budget && typeof raw.budget === "object" ? raw.budget : DEFAULT_BUDGET;
          const total = (Number(b.stelliferous) || 0) + (Number(b.degenerate) || 0) + (Number(b.blackhole) || 0) + (Number(b.dark) || 0);
          this.placedIds = new Set(placed);
          this.seenConcepts = new Set(seen);
          this.budget = total === TOTAL_SENSORS ? {
            stelliferous: Number(b.stelliferous) || 0,
            degenerate: Number(b.degenerate) || 0,
            blackhole: Number(b.blackhole) || 0,
            dark: Number(b.dark) || 0
          } : { ...DEFAULT_BUDGET };
          this.score = Number.isFinite(raw.score) ? raw.score : 0;
          this.tutorialDone = Boolean(raw.tutorialDone);
          this.cameraExp = Number.isFinite(raw.cameraExp) ? Math.max(MIN_TIMELINE_EXP, Math.min(MAX_TIMELINE_EXP, raw.cameraExp)) : 10.2;
          this.targetCameraExp = this.cameraExp;
          if (this.placedIds.size > 0 || this.tutorialDone) {
            this.ui.setHasSave(true);
          }
        }
      } catch {
      }
      registerAutoSave(() => this.buildSaveSnapshot(), {
        intervalMs: 12e3,
        key: SAVE_KEY
      });
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        placedIds: Array.from(this.placedIds),
        seenConcepts: Array.from(this.seenConcepts),
        budget: { ...this.budget },
        score: this.score,
        tutorialDone: this.tutorialDone,
        cameraExp: Math.round(this.cameraExp * 100) / 100
      };
    }
    persistNow() {
      void saveState(SAVE_KEY, this.buildSaveSnapshot());
    }
    bindInputs() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("pointerdown", (e) => {
        void this.audio.unlockAndStart();
        if (this.screen !== "playing" || this.activeModal) return;
        const hit = this.renderer.hitTestPlacedMilestone(e.clientX, e.clientY, this.getRenderState());
        if (hit && !this.selectedMilestoneId) {
          this.audio.playClick();
          this.activeModal = "story";
          this.ui.openStoryModal(hit, false);
          return;
        }
        if (this.selectedMilestoneId && !this.dragPointer.active) {
          const ty = this.renderer.getTimelineY();
          if (Math.abs(e.clientY - ty) < 135) {
            const dropExp = this.renderer.screenXToExp(e.clientX, this.cameraExp, this.zoom);
            this.attemptPlacement(this.selectedMilestoneId, dropExp);
            return;
          }
        }
        this.isPanning = true;
        this.panStartX = e.clientX;
        this.panStartExp = this.targetCameraExp;
        this.panMoved = false;
        this.canvas.classList.add("dragging");
        this.canvas.setPointerCapture?.(e.pointerId);
      });
      window.addEventListener("pointermove", (e) => {
        if (this.screen !== "playing") return;
        if (this.dragPointer.active && this.selectedMilestoneId) {
          this.dragPointer.x = e.clientX;
          this.dragPointer.y = e.clientY;
          this.hoverExp = this.renderer.screenXToExp(e.clientX, this.cameraExp, this.zoom);
          return;
        }
        if (this.isPanning) {
          const dx = e.clientX - this.panStartX;
          if (Math.abs(dx) > 4) this.panMoved = true;
          const pxPerExp = this.renderer.getPixelsPerExponent(this.zoom);
          this.targetCameraExp = this.clampExp(this.panStartExp - dx / pxPerExp);
          this.cameraExp = this.targetCameraExp;
          this.syncHud();
          return;
        }
        if (this.selectedMilestoneId && !this.activeModal) {
          this.hoverExp = this.renderer.screenXToExp(e.clientX, this.cameraExp, this.zoom);
        } else {
          this.hoverExp = null;
        }
      });
      window.addEventListener("pointerup", (e) => {
        if (this.dragPointer.active && this.selectedMilestoneId) {
          const ty = this.renderer.getTimelineY();
          const droppedOnCanvas = e.clientY < window.innerHeight - 135 && Math.abs(e.clientY - ty) < 180;
          const id = this.selectedMilestoneId;
          this.dragPointer.active = false;
          if (droppedOnCanvas) {
            const dropExp = this.renderer.screenXToExp(e.clientX, this.cameraExp, this.zoom);
            this.attemptPlacement(id, dropExp);
          }
          return;
        }
        if (this.isPanning) {
          this.isPanning = false;
          this.canvas.classList.remove("dragging");
        }
      });
      this.canvas.addEventListener(
        "wheel",
        (e) => {
          if (this.screen !== "playing" || this.activeModal) return;
          e.preventDefault();
          if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 1.4) {
            const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
            this.zoomBy(factor, false);
          } else {
            const pxPerExp = this.renderer.getPixelsPerExponent(this.zoom);
            this.targetCameraExp = this.clampExp(this.targetCameraExp + e.deltaX / pxPerExp);
          }
        },
        { passive: false }
      );
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startGame(false);
          return;
        }
        if (this.screen === "tutorial" && (e.key === "Enter" || e.key === " " || e.key === "ArrowRight")) {
          e.preventDefault();
          this.advanceTutorial();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "Escape") {
          if (this.activeModal) this.closeModal();
          else this.selectMilestone(null);
          return;
        }
        if (this.activeModal) return;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          this.targetCameraExp = this.clampExp(this.targetCameraExp + 2.5 / this.zoom);
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          this.targetCameraExp = this.clampExp(this.targetCameraExp - 2.5 / this.zoom);
        } else if (e.key === "+" || e.key === "=") {
          this.zoomBy(1.25);
        } else if (e.key === "-" || e.key === "_") {
          this.zoomBy(1 / 1.25);
        } else if (e.key === "c" || e.key === "C") {
          this.openModal("calculator");
        } else if (e.key === "b" || e.key === "B") {
          this.openModal("budget");
        } else if (e.key === "g" || e.key === "G") {
          this.openModal("glossary");
        } else if (e.key === "m" || e.key === "M") {
          this.toggleMute();
        }
      });
    }
    clampExp(exp) {
      return Math.max(MIN_TIMELINE_EXP, Math.min(MAX_TIMELINE_EXP, exp));
    }
    startGame(skipTutorial = false) {
      void this.audio.unlockAndStart();
      this.audio.playWhoosh(true);
      this.ui.setMuteLabel(this.audio.isMuted());
      if (skipTutorial || this.tutorialDone) {
        this.finishTutorial();
      } else {
        this.screen = "tutorial";
        this.tutorialStep = 0;
        const step = TUTORIAL_STEPS[0];
        this.targetCameraExp = step.cameraExp;
        this.targetZoom = step.zoomScale;
        this.ui.setScreen("tutorial", 0);
      }
    }
    advanceTutorial() {
      this.audio.playWhoosh(true);
      this.tutorialStep++;
      if (this.tutorialStep >= TUTORIAL_STEPS.length) {
        this.finishTutorial();
        return;
      }
      const step = TUTORIAL_STEPS[this.tutorialStep];
      this.targetCameraExp = step.cameraExp;
      this.targetZoom = step.zoomScale;
      this.ui.setScreen("tutorial", this.tutorialStep);
    }
    finishTutorial() {
      this.tutorialDone = true;
      this.screen = "playing";
      this.targetCameraExp = 10.2;
      this.targetZoom = 1.45;
      this.ui.setScreen("playing", this.tutorialStep);
      this.syncHud();
      this.ui.renderMilestoneTray(this.placedIds, this.selectedMilestoneId, this.budget);
      this.persistNow();
      if (!this.seenConcepts.has("logarithmic_scale")) {
        this.triggerConceptPopup("logarithmic_scale");
      }
    }
    selectMilestone(id) {
      this.selectedMilestoneId = id;
      this.canvas.classList.toggle("placing", Boolean(id));
      this.audio.playClick();
      this.ui.renderMilestoneTray(this.placedIds, this.selectedMilestoneId, this.budget);
      if (id) {
        const m = MILESTONES.find((item) => item.id === id);
        if (m) {
          this.ui.showFeedback(`Clue: ${m.clue}`, "hint", 8e3);
        }
      }
    }
    beginCardDrag(id, x, y) {
      this.selectedMilestoneId = id;
      this.dragPointer = { x, y, active: true };
      this.hoverExp = this.renderer.screenXToExp(x, this.cameraExp, this.zoom);
    }
    attemptPlacement(id, dropExp) {
      const m = MILESTONES.find((item) => item.id === id);
      if (!m || this.placedIds.has(m.id)) return false;
      const era = ERA_BY_ID[m.eraId];
      const diff = dropExp - m.targetExp;
      if (Math.abs(diff) <= m.tolerance) {
        this.placedIds.add(m.id);
        this.selectedMilestoneId = null;
        this.canvas.classList.remove("placing");
        this.score += 100;
        this.audio.playChime(era.index);
        this.renderer.spawnCelebration(m.targetExp, this.cameraExp, this.zoom, era.accentColor);
        this.targetCameraExp = m.targetExp;
        this.syncHud();
        this.ui.renderMilestoneTray(this.placedIds, null, this.budget);
        this.persistNow();
        if (m.conceptTrigger && !this.seenConcepts.has(m.conceptTrigger)) {
          this.pendingConceptId = m.conceptTrigger;
        }
        const stelliferousDone = MILESTONES.filter((x) => x.eraId === "stelliferous").every(
          (x) => this.placedIds.has(x.id)
        );
        if (stelliferousDone && !this.seenConcepts.has("observatory_budget")) {
          this.pendingConceptId = "observatory_budget";
        }
        if (this.placedIds.size === MILESTONES.length) {
          this.audio.playFanfare();
          this.activeModal = "complete";
          this.ui.openCompleteModal(this.score);
        } else {
          this.activeModal = "story";
          this.ui.openStoryModal(m, true);
        }
        return true;
      }
      this.audio.playNudge();
      const hint = diff < 0 ? m.hintTooEarly : m.hintTooLate;
      this.ui.showFeedback(`Placed at 10^${dropExp.toFixed(1)} \u2014 ${hint}`, "hint", 7500);
      return false;
    }
    triggerConceptPopup(conceptId) {
      if (this.seenConcepts.has(conceptId)) return;
      this.seenConcepts.add(conceptId);
      this.activeModal = "concept";
      this.ui.openConceptModal(conceptId);
      this.persistNow();
    }
    jumpToEra(eraId) {
      const era = ERA_BY_ID[eraId];
      if (!era) return;
      this.audio.playWhoosh(era.startExp >= this.cameraExp);
      const mid = eraId === "stelliferous" ? 10.5 : eraId === "degenerate" ? 24 : eraId === "blackhole" ? 68 : 103.5;
      this.targetCameraExp = mid;
      this.targetZoom = eraId === "stelliferous" ? 1.5 : eraId === "dark" ? 1.3 : 0.72;
      if (this.budget[eraId] < era.minSensors) {
        this.ui.showFeedback(
          `${era.name} needs ${era.minSensors} Observatory Sensors in your Budget to unlock its milestones!`,
          "hint",
          6e3
        );
      } else if (!this.seenConcepts.has(era.conceptId)) {
        this.triggerConceptPopup(era.conceptId);
      }
    }
    jumpToExponent(exp) {
      this.audio.playWhoosh(exp >= this.cameraExp);
      this.targetCameraExp = this.clampExp(exp);
      this.targetZoom = exp < 15 ? 1.55 : 0.95;
    }
    zoomBy(factor, playSound = true) {
      this.targetZoom = Math.max(0.32, Math.min(3.4, this.targetZoom * factor));
      if (playSound) this.audio.playWhoosh(factor > 1);
    }
    openModal(modal) {
      this.audio.playClick();
      this.activeModal = modal;
      if (modal === "calculator") {
        this.seenConcepts.add("cosmic_calculator");
        this.ui.openCalculatorModal();
      } else if (modal === "budget") {
        this.seenConcepts.add("observatory_budget");
        this.ui.openBudgetModal(this.budget);
      } else if (modal === "glossary") {
        this.ui.openGlossaryModal();
      } else if (modal === "complete") {
        this.ui.openCompleteModal(this.score);
      }
    }
    closeModal() {
      this.audio.playClick();
      this.activeModal = null;
      this.ui.closeModal();
      if (this.pendingConceptId && !this.seenConcepts.has(this.pendingConceptId)) {
        const nextConcept = this.pendingConceptId;
        this.pendingConceptId = null;
        this.triggerConceptPopup(nextConcept);
      }
    }
    adjustBudget(eraId, delta) {
      const used = this.budget.stelliferous + this.budget.degenerate + this.budget.blackhole + this.budget.dark;
      const nextVal = this.budget[eraId] + delta;
      if (nextVal < 0) return;
      if (delta > 0 && used >= TOTAL_SENSORS) return;
      this.budget[eraId] = nextVal;
      this.audio.playClick();
      this.ui.openBudgetModal(this.budget);
      this.syncHud();
      this.ui.renderMilestoneTray(this.placedIds, this.selectedMilestoneId, this.budget);
      this.persistNow();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      this.ui.setMuteLabel(muted);
    }
    async resetRun() {
      this.placedIds.clear();
      this.seenConcepts.clear();
      this.budget = { ...DEFAULT_BUDGET };
      this.score = 0;
      this.selectedMilestoneId = null;
      this.cameraExp = 10.2;
      this.targetCameraExp = 10.2;
      this.zoom = 1.45;
      this.targetZoom = 1.45;
      this.closeModal();
      await deleteState(SAVE_KEY);
      this.syncHud();
      this.ui.renderMilestoneTray(this.placedIds, null, this.budget);
      this.ui.showFeedback("Fresh Cosmic Archive started! Ready to chart deep time.", "success", 4500);
    }
    syncHud() {
      const era = getEraForExponent(this.cameraExp);
      this.audio.setEraMood(era.id);
      const hasLockedRemaining = MILESTONES.some(
        (m) => !this.placedIds.has(m.id) && this.budget[m.eraId] < ERA_BY_ID[m.eraId].minSensors
      );
      const hasUnlockedRemaining = MILESTONES.some(
        (m) => !this.placedIds.has(m.id) && this.budget[m.eraId] >= ERA_BY_ID[m.eraId].minSensors
      );
      this.ui.updateHud(
        this.cameraExp,
        this.placedIds.size,
        this.score,
        this.budget,
        hasLockedRemaining && !hasUnlockedRemaining
      );
    }
    getRenderState() {
      return {
        screen: this.screen,
        cameraExp: this.cameraExp,
        zoom: this.zoom,
        time: this.time,
        placedIds: this.placedIds,
        selectedMilestoneId: this.selectedMilestoneId,
        dragPointer: this.dragPointer,
        hoverExp: this.hoverExp,
        tutorialStep: this.tutorialStep,
        tutorialTransition: this.tutorialTransition,
        budget: this.budget
      };
    }
    step(dt) {
      const clampedDt = Math.min(0.08, Math.max(0, dt));
      this.time += clampedDt;
      const prevExp = this.cameraExp;
      const lerpRate = Math.min(1, clampedDt * 8.5);
      this.cameraExp += (this.targetCameraExp - this.cameraExp) * lerpRate;
      this.zoom += (this.targetZoom - this.zoom) * lerpRate;
      this.renderer.updateParticles(clampedDt);
      if (this.screen === "playing" && Math.abs(this.cameraExp - prevExp) > 0.01) {
        this.syncHud();
      }
      this.renderer.render(this.getRenderState());
    }
    startLoop() {
      this.lastFrameMs = performance.now();
      const tick = (now) => {
        const dt = (now - this.lastFrameMs) / 1e3;
        this.lastFrameMs = now;
        if (!this.paused) {
          this.step(dt);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    getSnapshot() {
      const era = getEraForExponent(this.cameraExp);
      return {
        screen: this.screen,
        score: this.score,
        placedCount: this.placedIds.size,
        totalMilestones: MILESTONES.length,
        currentExponent: Math.round(this.cameraExp * 100) / 100,
        currentEra: era.id,
        zoom: Math.round(this.zoom * 100) / 100,
        activeModal: this.activeModal,
        tutorialStep: this.tutorialStep,
        selectedMilestoneId: this.selectedMilestoneId,
        budget: { ...this.budget },
        lives: 3,
        player: {
          x: Math.round(this.cameraExp * 100) / 100,
          y: 0,
          exponent: Math.round(this.cameraExp * 100) / 100
        }
      };
    }
    registerWindowHandle() {
      const handle = {
        get state() {
          return gameInstance.getSnapshot();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(dt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastFrameMs = performance.now();
        },
        startGame: (skipTutorial = false) => this.startGame(skipTutorial),
        jumpToExponent: (exp) => {
          this.cameraExp = this.clampExp(exp);
          this.targetCameraExp = this.cameraExp;
          this.syncHud();
          this.renderer.render(this.getRenderState());
        },
        openModal: (modal) => this.openModal(modal),
        placeMilestoneForTest: (id, exp) => this.attemptPlacement(id, exp)
      };
      const gameInstance = this;
      window.game = handle;
    }
  };
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new DeepTimeGame();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEVyYUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IEVSQV9EUk9ORV9DT05GSUc6IFJlY29yZDxFcmFJZCwgeyBmcmVxOiBudW1iZXI7IGhhcm1vbmljOiBudW1iZXI7IGN1dG9mZjogbnVtYmVyIH0+ID0ge1xuICBzdGVsbGlmZXJvdXM6IHsgZnJlcTogMTMwLjgxLCBoYXJtb25pYzogMTk2LjAsIGN1dG9mZjogNjIwIH0sIC8vIFdhcm0gQzMgKyBHM1xuICBkZWdlbmVyYXRlOiB7IGZyZXE6IDExMC4wLCBoYXJtb25pYzogMTY0LjgxLCBjdXRvZmY6IDQ0MCB9LCAvLyBBbWJlciBBMiArIEUzXG4gIGJsYWNraG9sZTogeyBmcmVxOiA4Mi40MSwgaGFybW9uaWM6IDEyMy40NywgY3V0b2ZmOiAzMDAgfSwgLy8gRGVlcCBFMiArIEIyXG4gIGRhcms6IHsgZnJlcTogNjUuNDEsIGhhcm1vbmljOiA5OC4wLCBjdXRvZmY6IDIxMCB9LCAvLyBIdXNoZWQgQzIgKyBHMlxufTtcblxuZXhwb3J0IGNsYXNzIENvc21pY0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcm9uZU9zYzE6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJvbmVPc2MyOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyb25lRmlsdGVyOiBCaXF1YWRGaWx0ZXJOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJvbmVHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGN1cnJlbnRFcmE6IEVyYUlkID0gJ3N0ZWxsaWZlcm91cyc7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC40MixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZGVlcF90aW1lX2FyY2hpdmlzdF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgdW5sb2NrQW5kU3RhcnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBjb3NtaWNfdGhlbWU6ICdhc3NldHMvYXVkaW8vY29zbWljX3RoZW1lLm1wMycsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuc3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2Nvc21pY190aGVtZScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjY1LCBmYWRlTXM6IDkwMCB9KTtcbiAgICAgIHRoaXMuc3RhcnRFcmFQYWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0RXJhUGFkKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBiZ21HYWluID0gdGhpcy5hdWRpby5iZ21HYWluO1xuICAgIGlmICghY3R4IHx8ICFiZ21HYWluIHx8IHRoaXMuZHJvbmVPc2MxKSByZXR1cm47XG5cbiAgICBjb25zdCBjZmcgPSBFUkFfRFJPTkVfQ09ORklHW3RoaXMuY3VycmVudEVyYV07XG4gICAgY29uc3Qgb3NjMSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3Qgb3NjMiA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgb3NjMS50eXBlID0gJ3NpbmUnO1xuICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjMS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoY2ZnLmZyZXEsIGN0eC5jdXJyZW50VGltZSk7XG4gICAgb3NjMi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoY2ZnLmhhcm1vbmljLCBjdHguY3VycmVudFRpbWUpO1xuXG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShjZmcuY3V0b2ZmLCBjdHguY3VycmVudFRpbWUpO1xuICAgIGZpbHRlci5RLnNldFZhbHVlQXRUaW1lKDEuMiwgY3R4LmN1cnJlbnRUaW1lKTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgY3R4LmN1cnJlbnRUaW1lKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjA4NSwgY3R4LmN1cnJlbnRUaW1lICsgMS41KTtcblxuICAgIG9zYzEuY29ubmVjdChmaWx0ZXIpO1xuICAgIG9zYzIuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcblxuICAgIG9zYzEuc3RhcnQoKTtcbiAgICBvc2MyLnN0YXJ0KCk7XG5cbiAgICB0aGlzLmRyb25lT3NjMSA9IG9zYzE7XG4gICAgdGhpcy5kcm9uZU9zYzIgPSBvc2MyO1xuICAgIHRoaXMuZHJvbmVGaWx0ZXIgPSBmaWx0ZXI7XG4gICAgdGhpcy5kcm9uZUdhaW4gPSBnYWluO1xuICB9XG5cbiAgc2V0RXJhTW9vZChlcmE6IEVyYUlkKTogdm9pZCB7XG4gICAgaWYgKGVyYSA9PT0gdGhpcy5jdXJyZW50RXJhKSByZXR1cm47XG4gICAgdGhpcy5jdXJyZW50RXJhID0gZXJhO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBpZiAoIWN0eCB8fCAhdGhpcy5kcm9uZU9zYzEgfHwgIXRoaXMuZHJvbmVPc2MyIHx8ICF0aGlzLmRyb25lRmlsdGVyKSByZXR1cm47XG4gICAgY29uc3QgY2ZnID0gRVJBX0RST05FX0NPTkZJR1tlcmFdO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICB0aGlzLmRyb25lT3NjMS5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShjZmcuZnJlcSwgbm93ICsgMS4yKTtcbiAgICB0aGlzLmRyb25lT3NjMi5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShjZmcuaGFybW9uaWMsIG5vdyArIDEuMik7XG4gICAgdGhpcy5kcm9uZUZpbHRlci5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShjZmcuY3V0b2ZmLCBub3cgKyAxLjIpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBkZXN0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFkZXN0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNzQwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxMTgwLCBub3cgKyAwLjA0NSk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDYpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA2NSk7XG4gIH1cblxuICBwbGF5V2hvb3NoKHJpc2luZyA9IHRydWUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBkdXJhdGlvbiA9IDAuMjg7XG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiBkdXJhdGlvbik7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZmZlclNpemU7IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogMC41O1xuICAgIH1cblxuICAgIGNvbnN0IHNyYyA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBzcmMuYnVmZmVyID0gYnVmZmVyO1xuXG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgyLjUsIG5vdyk7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShyaXNpbmcgPyAyNjAgOiA5MjAsIG5vdyk7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKHJpc2luZyA/IDk2MCA6IDI0MCwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE0LCBub3cgKyAwLjA3KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgc3JjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgc3JjLnN0YXJ0KG5vdyk7XG4gICAgc3JjLnN0b3Aobm93ICsgZHVyYXRpb24gKyAwLjAyKTtcbiAgfVxuXG4gIHBsYXlDaGltZShlcmFJbmRleCA9IDApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBiYXNlTm90ZXMgPSBbNTIzLjI1LCA1ODcuMzMsIDY1OS4yNSwgNzgzLjk5XTsgLy8gQzUsIEQ1LCBFNSwgRzVcbiAgICBjb25zdCByb290ID0gYmFzZU5vdGVzW2VyYUluZGV4ICUgYmFzZU5vdGVzLmxlbmd0aF07XG4gICAgY29uc3QgY2hvcmQgPSBbcm9vdCwgcm9vdCAqIDEuMjUsIHJvb3QgKiAxLjVdO1xuXG4gICAgY2hvcmQuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaWR4ICogMC4wNTU7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQwKTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdDApO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIHQwICsgMC4wMik7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDgsIHQwICsgMC44NSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydCh0MCk7XG4gICAgICBvc2Muc3RvcCh0MCArIDAuOSk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5TnVkZ2UoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWRlc3QgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTc1LCBub3cgKyAwLjE4KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMywgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yMik7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMjQpO1xuICB9XG5cbiAgcGxheUZhbmZhcmUoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWRlc3QgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgbm90ZXMgPSBbMzkyLjAsIDQ5My44OCwgNTg3LjMzLCA3ODMuOTksIDk4Ny43N107XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaWR4ICogMC4wOTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdDApO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0MCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgdDAgKyAwLjAzKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwOCwgdDAgKyAxLjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQodDApO1xuICAgICAgb3NjLnN0b3AodDAgKyAxLjI1KTtcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgQnVkZ2V0QWxsb2NhdGlvbixcbiAgQ29uY2VwdE5vdGUsXG4gIEVyYUlkLFxuICBFcmFTcGVjLFxuICBNaWxlc3RvbmVTcGVjLFxuICBUdXRvcmlhbFN0ZXAsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVE9UQUxfU0VOU09SUyA9IDEyO1xuZXhwb3J0IGNvbnN0IE1JTl9USU1FTElORV9FWFAgPSA4LjI7XG5leHBvcnQgY29uc3QgTUFYX1RJTUVMSU5FX0VYUCA9IDEwODtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfQlVER0VUOiBCdWRnZXRBbGxvY2F0aW9uID0ge1xuICBzdGVsbGlmZXJvdXM6IDQsXG4gIGRlZ2VuZXJhdGU6IDMsXG4gIGJsYWNraG9sZTogMyxcbiAgZGFyazogMixcbn07XG5cbmV4cG9ydCBjb25zdCBFUkFTOiBFcmFTcGVjW10gPSBbXG4gIHtcbiAgICBpZDogJ3N0ZWxsaWZlcm91cycsXG4gICAgaW5kZXg6IDAsXG4gICAgbmFtZTogJ1N0ZWxsaWZlcm91cyBFcmEnLFxuICAgIHNob3J0TmFtZTogJ0kuIFN0ZWxsaWZlcm91cycsXG4gICAgc3RhcnRFeHA6IDYsXG4gICAgZW5kRXhwOiAxNCxcbiAgICBtaW5TZW5zb3JzOiAyLFxuICAgIHNlbnNvck5hbWU6ICdPcHRpY2FsICYgU29sYXIgVGVsZXNjb3BlcycsXG4gICAgYWNjZW50Q29sb3I6ICcjZjVjZTc4JyxcbiAgICBiZ1RvcDogJyMwZDE1MzgnLFxuICAgIGJnQm90dG9tOiAnIzFjMjQ1NCcsXG4gICAgbmVidWxhVGludDogJ3JnYmEoMjQ1LCAyMDYsIDEyMCwgMC4xNiknLFxuICAgIHRhZ2xpbmU6ICcxMF42IHRvIDEwXjE0IHllYXJzIFx1MjAxNCBUaGUgQnJpZ2h0IEFnZSBvZiBTdGFycycsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnT3VyIGN1cnJlbnQgZXJhISBHYWxheGllcyBibGF6ZSB3aXRoIGFjdGl2ZSBzdGFybGlnaHQsIHBsYW5ldHMgb3JiaXQgd2FybSBzdW5zLCBhbmQgdGhyaWZ0eSBSZWQgRHdhcmZzIHNoaW5lIGZvciB0cmlsbGlvbnMgb2YgeWVhcnMuJyxcbiAgICBjb25jZXB0SWQ6ICdzdGVsbGlmZXJvdXNfZXJhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGVnZW5lcmF0ZScsXG4gICAgaW5kZXg6IDEsXG4gICAgbmFtZTogJ0RlZ2VuZXJhdGUgRXJhJyxcbiAgICBzaG9ydE5hbWU6ICdJSS4gRGVnZW5lcmF0ZScsXG4gICAgc3RhcnRFeHA6IDE0LFxuICAgIGVuZEV4cDogNDAsXG4gICAgbWluU2Vuc29yczogMyxcbiAgICBzZW5zb3JOYW1lOiAnSW5mcmFyZWQgJiBHcmF2aXR5IEFycmF5cycsXG4gICAgYWNjZW50Q29sb3I6ICcjZjJhNjVhJyxcbiAgICBiZ1RvcDogJyMxMDEwMmMnLFxuICAgIGJnQm90dG9tOiAnIzIzMTczZCcsXG4gICAgbmVidWxhVGludDogJ3JnYmEoMjQyLCAxNjYsIDkwLCAwLjE0KScsXG4gICAgdGFnbGluZTogJzEwXjE0IHRvIDEwXjQwIHllYXJzIFx1MjAxNCBUaGUgQ29vbGluZyBBZ2Ugb2YgRW1iZXJzJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdObyBuZXcgc3RhcnMgYXJlIGJvcm4uIFRoZSBjb3Ntb3MgaXMgcnVsZWQgYnkgZGVuc2Ugc3RlbGxhciByZW1uYW50c1x1MjAxNHdoaXRlIGR3YXJmcywgbmV1dHJvbiBzdGFycywgYW5kIGJyb3duIGR3YXJmc1x1MjAxNHNsb3dseSBjb29saW5nIGluIGFtYmVyIHR3aWxpZ2h0LicsXG4gICAgY29uY2VwdElkOiAnZGVnZW5lcmF0ZV9tYXR0ZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdibGFja2hvbGUnLFxuICAgIGluZGV4OiAyLFxuICAgIG5hbWU6ICdCbGFjayBIb2xlIEVyYScsXG4gICAgc2hvcnROYW1lOiAnSUlJLiBCbGFjayBIb2xlJyxcbiAgICBzdGFydEV4cDogNDAsXG4gICAgZW5kRXhwOiAxMDAsXG4gICAgbWluU2Vuc29yczogNCxcbiAgICBzZW5zb3JOYW1lOiAnSGF3a2luZyBSYWRpYXRpb24gRGV0ZWN0b3JzJyxcbiAgICBhY2NlbnRDb2xvcjogJyNiNjk0ZmYnLFxuICAgIGJnVG9wOiAnIzBiMDgyMCcsXG4gICAgYmdCb3R0b206ICcjMWIwZjNhJyxcbiAgICBuZWJ1bGFUaW50OiAncmdiYSgxODIsIDE0OCwgMjU1LCAwLjE2KScsXG4gICAgdGFnbGluZTogJzEwXjQwIHRvIDEwXjEwMCB5ZWFycyBcdTIwMTQgVGhlIFNsb3cgR2xvdyBvZiBHaWFudHMnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ09yZGluYXJ5IG1hdHRlciBoYXMgZmFkZWQgYXdheS4gQmxhY2sgaG9sZXMgYXJlIHRoZSBmaW5hbCBncmFuZCBsYW5kbWFya3Mgb2Ygc3BhY2UsIHNsb3dseSBzaGluaW5nIGFuZCBzaHJpbmtpbmcgdGhyb3VnaCBxdWFudHVtIEhhd2tpbmcgcmFkaWF0aW9uLicsXG4gICAgY29uY2VwdElkOiAnaGF3a2luZ19yYWRpYXRpb24nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkYXJrJyxcbiAgICBpbmRleDogMyxcbiAgICBuYW1lOiAnRGFyayBFcmEnLFxuICAgIHNob3J0TmFtZTogJ0lWLiBEYXJrIEVyYScsXG4gICAgc3RhcnRFeHA6IDEwMCxcbiAgICBlbmRFeHA6IDExMixcbiAgICBtaW5TZW5zb3JzOiAzLFxuICAgIHNlbnNvck5hbWU6ICdRdWFudHVtIEZpZWxkIExpc3RlbmVycycsXG4gICAgYWNjZW50Q29sb3I6ICcjN2JlM2Y2JyxcbiAgICBiZ1RvcDogJyMwNTA2MTInLFxuICAgIGJnQm90dG9tOiAnIzEwMGMyNCcsXG4gICAgbmVidWxhVGludDogJ3JnYmEoMTIzLCAyMjcsIDI0NiwgMC4xKScsXG4gICAgdGFnbGluZTogJzEwXjEwMCsgeWVhcnMgXHUyMDE0IEh1c2hlZCBEZWVwIFRpbWUnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0V2ZW4gdGhlIGxhcmdlc3QgYmxhY2sgaG9sZXMgaGF2ZSBldmFwb3JhdGVkLiBWYXN0LCBjYWxtIHNpbGVuY2Ugc2V0dGxlcyBvdmVyIGRlZXAgdGltZSwgaW5oYWJpdGVkIG9ubHkgYnkgc3RyZXRjaGVkIHBob3RvbnMgYW5kIGxvbmVseSBwYXJ0aWNsZXMuJyxcbiAgICBjb25jZXB0SWQ6ICdkYXJrX2VyYScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgRVJBX0JZX0lEOiBSZWNvcmQ8RXJhSWQsIEVyYVNwZWM+ID0ge1xuICBzdGVsbGlmZXJvdXM6IEVSQVNbMF0sXG4gIGRlZ2VuZXJhdGU6IEVSQVNbMV0sXG4gIGJsYWNraG9sZTogRVJBU1syXSxcbiAgZGFyazogRVJBU1szXSxcbn07XG5cbmV4cG9ydCBjb25zdCBNSUxFU1RPTkVTOiBNaWxlc3RvbmVTcGVjW10gPSBbXG4gIC8vIC0tLSBFUkEgSTogU1RFTExJRkVST1VTICgxMF42IC0gMTBeMTQpIC0tLVxuICB7XG4gICAgaWQ6ICdlYXJ0aF9vY2VhbnNfYm9pbCcsXG4gICAgdGl0bGU6IFwiRWFydGgncyBPY2VhbnMgQm9pbFwiLFxuICAgIGVyYUlkOiAnc3RlbGxpZmVyb3VzJyxcbiAgICB0YXJnZXRFeHA6IDkuMCxcbiAgICB0b2xlcmFuY2U6IDEuMTUsXG4gICAgc3ByaXRlOiAnZWFydGhfc3VuJyxcbiAgICBjbHVlOiAnQWJvdXQgMSBiaWxsaW9uICgxMF45KSB5ZWFycyBmcm9tIG5vdywgb3VyIGFnaW5nIFN1biBncm93cyAxMCUgYnJpZ2h0ZXIuJyxcbiAgICBwb2V0aWNTdW1tYXJ5OlxuICAgICAgJ0xvbmcgYmVmb3JlIHRoZSBTdW4gYmVjb21lcyBhIGdpYW50LCBpdHMgc3RlYWR5IGdvbGRlbiB3YXJtdGggbGlmdHMgRWFydGhcdTIwMTlzIGJsdWUgc2VhcyBpbnRvIGEgc2lsdmVyIHZlaWwgb2Ygc3RlYW0uJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0FzIG91ciBTdW4gZnVzZXMgaHlkcm9nZW4gaW50byBoZWxpdW0sIGl0cyBjb3JlIGdyb3dzIGRlbnNlciBhbmQgaG90dGVyLiBJbiByb3VnaGx5IDEgYmlsbGlvbiAoMTBeOSkgeWVhcnMsIGV4dHJhIHN1bmxpZ2h0IHdpbGwgaGVhdCBFYXJ0aCBlbm91Z2ggdG8gZXZhcG9yYXRlIGl0cyBvY2VhbnMuJyxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ0NsaW1hdGUgc2NpZW50aXN0cyB1c2UgdGhlIHNhbWUgZW5lcmd5LWJhbGFuY2UgbWF0aCB0byBzdHVkeSBob3cgc21hbGwgY2hhbmdlcyBpbiBzdW5saWdodCBvciBncmVlbmhvdXNlIGdhc2VzIHNoaWZ0IHBsYW5ldGFyeSB0ZW1wZXJhdHVyZXMuJyxcbiAgICBoaW50VG9vRWFybHk6ICdNb3ZlIHNsaWdodGx5IHJpZ2h0XHUyMDE0dGhpcyBoYXBwZW5zIGFyb3VuZCAxIGJpbGxpb24gKDEwXjkpIHllYXJzIGZyb20gbm93IScsXG4gICAgaGludFRvb0xhdGU6XG4gICAgICAnVG9vIGZhciBhaGVhZCEgRWFydGhcdTIwMTlzIG9jZWFucyBib2lsIGxvbmcgYmVmb3JlIHRoZSBTdW4gZGllc1x1MjAxNGxvb2sgbmVhciAxIGJpbGxpb24gKDEwXjkpIHllYXJzLicsXG4gICAgY29uY2VwdFRyaWdnZXI6ICdsb2dhcml0aG1pY19zY2FsZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21pbGtvbWVkYV9tZXJnZXInLFxuICAgIHRpdGxlOiAnTWlsa29tZWRhIE1lcmdlcicsXG4gICAgZXJhSWQ6ICdzdGVsbGlmZXJvdXMnLFxuICAgIHRhcmdldEV4cDogOS42NSxcbiAgICB0b2xlcmFuY2U6IDEuMTUsXG4gICAgc3ByaXRlOiAnbWlsa29tZWRhJyxcbiAgICBjbHVlOiAnQXJvdW5kIDQuNSBiaWxsaW9uIHllYXJzICh+MTBeOS42KSwgdGhlIE1pbGt5IFdheSBhbmQgQW5kcm9tZWRhIHVuaXRlLicsXG4gICAgcG9ldGljU3VtbWFyeTpcbiAgICAgICdUd28gc3BpcmFsIGNpdGllcyBvZiBzdGFybGlnaHQgd2FsdHogYWNyb3NzIHRoZSBkYXJrLCB3ZWF2aW5nIHRoZWlyIGFybXMgaW50byBvbmUgcmFkaWFudCBlbGxpcHRpY2FsIGdhbGF4eS4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnR3Jhdml0eSBpcyBwdWxsaW5nIG91ciBNaWxreSBXYXkgYW5kIHRoZSBuZWlnaGJvcmluZyBBbmRyb21lZGEgZ2FsYXh5IHRvZ2V0aGVyLiBJbiBhYm91dCA0LjUgYmlsbGlvbiB5ZWFycyAoYmV0d2VlbiAxMF45IGFuZCAxMF4xMCksIHRoZXkgd2lsbCBtZXJnZSBpbnRvIFx1MjAxQ01pbGtvbWVkYVx1MjAxRFx1MjAxNHlldCBzdGFycyBhcmUgc28gZmFyIGFwYXJ0IHRoYXQgYWxtb3N0IG5vbmUgd2lsbCBjb2xsaWRlIScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBc3Ryb25vbWVycyBtZWFzdXJlIGdhbGFjdGljIG1vdGlvbiB3aXRoIERvcHBsZXIgc2hpZnRzXHUyMDE0dGhlIHNhbWUgd2F2ZSBlZmZlY3QgdGhhdCBjaGFuZ2VzIGEgcGFzc2luZyBzaXJlblx1MjAxOXMgcGl0Y2guJyxcbiAgICBoaW50VG9vRWFybHk6ICdTY3JvbGwgYSBiaXQgZmFydGhlciByaWdodFx1MjAxNHRoaXMgZ2FsYWN0aWMgZGFuY2UgaGFwcGVucyBhcm91bmQgNC41IGJpbGxpb24geWVhcnMgKH4xMF45LjcpLicsXG4gICAgaGludFRvb0xhdGU6XG4gICAgICAnRWFybGllciB0aGFuIHRoYXQhIE1pbGtvbWVkYSBmb3JtcyBiZWZvcmUgb3VyIFN1biBmaW5pc2hlcyBpdHMgbGlmZVx1MjAxNGxvb2sgYmV0d2VlbiAxMF45IGFuZCAxMF4xMC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdW5fd2hpdGVfZHdhcmYnLFxuICAgIHRpdGxlOiAnU3VuIEJlY29tZXMgYSBXaGl0ZSBEd2FyZicsXG4gICAgZXJhSWQ6ICdzdGVsbGlmZXJvdXMnLFxuICAgIHRhcmdldEV4cDogMTAuMCxcbiAgICB0b2xlcmFuY2U6IDEuMTUsXG4gICAgc3ByaXRlOiAnd2hpdGVfZHdhcmYnLFxuICAgIGNsdWU6ICdPdXIgU3VuXHUyMDE5cyB0b3RhbCBsaWZlc3BhbiBpcyBhYm91dCAxMCBiaWxsaW9uICgxMF4xMCkgeWVhcnMuJyxcbiAgICBwb2V0aWNTdW1tYXJ5OlxuICAgICAgJ0FmdGVyIGJsb3Nzb21pbmcgaW50byBhIHJlZCBnaWFudCwgb3VyIFN1biBleGhhbGVzIGEgZ2xvd2luZyBuZWJ1bGEgYW5kIHNldHRsZXMgaW50byBhIGRpYW1vbmQtYnJpZ2h0IGVtYmVyLicsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdNZWRpdW0tc2l6ZWQgc3RhcnMgbGlrZSBvdXIgU3VuIGJ1cm4gdGhyb3VnaCB0aGVpciBjb3JlIGh5ZHJvZ2VuIGluIGFib3V0IDEwIGJpbGxpb24gKDEwXjEwKSB5ZWFycy4gV2l0aG91dCBudWNsZWFyIGZ1c2lvbiwgdGhlIFN1biBzaHJpbmtzIGludG8gYW4gRWFydGgtc2l6ZWQsIHN1cGVyLWRlbnNlIFdoaXRlIER3YXJmLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdVc2UgdGhlIENvc21pYyBDYWxjdWxhdG9yIHRvIGNvbXBhcmUgb3VyIDEuMCBNXHUyNjA5IFN1biB3aXRoIHNtYWxsZXIgYW5kIGxhcmdlciBzdGFycyEnLFxuICAgIGhpbnRUb29FYXJseTogJ1RyeSBmdXJ0aGVyIHJpZ2h0XHUyMDE0YSBTdW4tbGlrZSBzdGFyIHNoaW5lcyBmb3IgYWJvdXQgMTAgYmlsbGlvbiAoMTBeMTApIHllYXJzLicsXG4gICAgaGludFRvb0xhdGU6XG4gICAgICAnQ2xvc2VyIHRvIHRoZSBzdGFydCEgT3VyIFN1biBsaXZlcyBhYm91dCAxMF4xMCB5ZWFyc1x1MjAxNG11Y2ggc2hvcnRlciB0aGFuIHRpbnkgUmVkIER3YXJmcy4nLFxuICAgIGNvbmNlcHRUcmlnZ2VyOiAnY29zbWljX2NhbGN1bGF0b3InLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZWRfZHdhcmZfbG9uZ2V2aXR5JyxcbiAgICB0aXRsZTogJ1JlZCBEd2FyZnMgT3V0bGFzdCBTdW4gMSwwMDBcdTAwRDcnLFxuICAgIGVyYUlkOiAnc3RlbGxpZmVyb3VzJyxcbiAgICB0YXJnZXRFeHA6IDEzLjAsXG4gICAgdG9sZXJhbmNlOiAxLjQsXG4gICAgc3ByaXRlOiAncmVkX2R3YXJmJyxcbiAgICBjbHVlOiAnMSwwMDBcdTAwRDcgbG9uZ2VyIHRoYW4gb3VyIFN1biAoMTBeMTApIGFkZHMgKzMgdG8gdGhlIGV4cG9uZW50IScsXG4gICAgcG9ldGljU3VtbWFyeTpcbiAgICAgICdXaGlsZSBnaWFudCBzdW5zIHNwZW5kIHRoZWlyIHlvdXRoIGluIGEgZmxhc2gsIGh1bWJsZSBSZWQgRHdhcmZzIGd1YXJkIHRoZWlyIGNyaW1zb24gaGVhcnRoIGZvciB0ZW4gdHJpbGxpb24geWVhcnMuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ1JlZCBEd2FyZnMgYXJlIHNtYWxsLCBjb29sIHN0YXJzIHRoYXQgc2lwIGh5ZHJvZ2VuIGZ1ZWwgc2xvd2x5IGFuZCBzdGlyIGFsbCBvZiBpdCB0aHJvdWdoIHRoZWlyIGNvcmUuIEJlY2F1c2UgMSwwMDAgPSAxMF4zLCBtdWx0aXBseWluZyBvdXIgU3VuXHUyMDE5cyAxMF4xMC15ZWFyIGxpZmUgYnkgMSwwMDAgcmVhY2hlcyAxMF4xMyAoMTAgdHJpbGxpb24pIHllYXJzIScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdUaGlzIGlzIGEgcmVhbCBleHBvbmVudCBsYXcgZnJvbSBtYXRoIGNsYXNzOiAxMF4xMCBcdTAwRDcgMTBeMyA9IDEwXigxMCszKSA9IDEwXjEzIScsXG4gICAgaGludFRvb0Vhcmx5OlxuICAgICAgJ1JlZCBEd2FyZnMgYnVybiBmdWVsIG11Y2ggc2xvd2VyIHRoYW4gb3VyIFN1biEgVHJ5IG11bHRpcGx5aW5nIDEwXjEwIGJ5IDEsMDAwIChhZGQgKzMgdG8gdGhlIGV4cG9uZW50IFx1MjE5MiAxMF4xMykuJyxcbiAgICBoaW50VG9vTGF0ZTpcbiAgICAgICdBIGJpdCB0b28gZmFyISAxLDAwMFx1MDBENyBvdXIgU3VuXHUyMDE5cyAxMF4xMCBsaWZlc3BhbiBpcyAxMF4xMyB5ZWFyc1x1MjAxNHN0aWxsIGluc2lkZSB0aGUgU3RlbGxpZmVyb3VzIEVyYS4nLFxuICAgIGNvbmNlcHRUcmlnZ2VyOiAncmVkX2R3YXJmJyxcbiAgfSxcblxuICAvLyAtLS0gRVJBIElJOiBERUdFTkVSQVRFICgxMF4xNCAtIDEwXjQwKSAtLS1cbiAge1xuICAgIGlkOiAnbGFzdF9yZWRfZHdhcmZfZmFkZXMnLFxuICAgIHRpdGxlOiAnTGFzdCBSZWQgRHdhcmYgRW1iZXJzIEZhZGUnLFxuICAgIGVyYUlkOiAnZGVnZW5lcmF0ZScsXG4gICAgdGFyZ2V0RXhwOiAxNC4yLFxuICAgIHRvbGVyYW5jZTogMS44LFxuICAgIHNwcml0ZTogJ3JlZF9kd2FyZicsXG4gICAgY2x1ZTogJ05lYXIgMTBeMTQgeWVhcnMgKDEwMCB0cmlsbGlvbiksIHRoZSBmaW5hbCBzdGFybGlnaHQgZGltcyBhbmQgdGhlIERlZ2VuZXJhdGUgRXJhIGJlZ2lucy4nLFxuICAgIHBvZXRpY1N1bW1hcnk6XG4gICAgICAnT25lIGJ5IG9uZSB0aGUgbGFzdCBydWJ5IGxhbnRlcm5zIGZsaWNrZXIgb3V0LCBsZWF2aW5nIHRoZSB1bml2ZXJzZSBpbiB0aGUgcXVpZXQgZ2xvdyBvZiBjb29saW5nIGVtYmVycy4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnQnkgYXJvdW5kIDEwXjE0ICgxMDAgdHJpbGxpb24pIHllYXJzLCBnYWxheGllcyBydW4gb3V0IG9mIGZyZXNoIGh5ZHJvZ2VuIGdhcyB0byBtYWtlIG5ldyBzdGFycywgYW5kIHRoZSBmaW5hbCBSZWQgRHdhcmZzIGNvb2wgaW50byBxdWlldCByZW1uYW50cy4gVGhpcyBtYXJrcyB0aGUgZ2F0ZSBpbnRvIHRoZSBEZWdlbmVyYXRlIEVyYS4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnSnVzdCBsaWtlIGEgZmlyZXBsYWNlIGFmdGVyIHRoZSBsb2dzIGZpbmlzaCBidXJuaW5nLCBoZWF0IGRvZXNuXHUyMDE5dCB2YW5pc2ggaW5zdGFudGx5XHUyMDE0dGhlIGNvYWxzIGdsb3cgZm9yIGEgbG9uZyB0aW1lLicsXG4gICAgaGludFRvb0Vhcmx5OiAnTG9vayByaWdodCBhdCB0aGUgYm9yZGVyIGJldHdlZW4gdGhlIFN0ZWxsaWZlcm91cyBhbmQgRGVnZW5lcmF0ZSBFcmFzIChhcm91bmQgMTBeMTQpLicsXG4gICAgaGludFRvb0xhdGU6ICdNdWNoIGVhcmxpZXIgaW4gdGhlIERlZ2VuZXJhdGUgRXJhISBUaGUgbGFzdCBSZWQgRHdhcmZzIGZhZGUgcmlnaHQgYXJvdW5kIDEwXjE0IHllYXJzLicsXG4gICAgY29uY2VwdFRyaWdnZXI6ICdkZWdlbmVyYXRlX21hdHRlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dhbGF4aWVzX2V2YXBvcmF0ZScsXG4gICAgdGl0bGU6ICdHYWxheGllcyBFdmFwb3JhdGUnLFxuICAgIGVyYUlkOiAnZGVnZW5lcmF0ZScsXG4gICAgdGFyZ2V0RXhwOiAxOS4wLFxuICAgIHRvbGVyYW5jZTogMy4wLFxuICAgIHNwcml0ZTogJ21pbGtvbWVkYScsXG4gICAgY2x1ZTogJ0Fyb3VuZCAxMF4xOSB5ZWFycywgZ3Jhdml0eSBzbGluZ3Nob3RzIG1vc3QgZGVhZCBzdGFycyBvdXQgb2YgdGhlaXIgZ2FsYXhpZXMuJyxcbiAgICBwb2V0aWNTdW1tYXJ5OlxuICAgICAgJ0xpa2UgZGFuZGVsaW9uIHNlZWRzIG9uIGEgc2xvdyBjb3NtaWMgYnJlZXplLCBhbmNpZW50IHN0ZWxsYXIgcmVtbmFudHMgZHJpZnQgYXdheSBmcm9tIHRoZWlyIGhvbWUgZ2FsYXhpZXMuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ092ZXIgMTBeMTkgKHRlbiBxdWludGlsbGlvbikgeWVhcnMsIGNsb3NlIGdyYXZpdGF0aW9uYWwgcGFzc2VzIGFjdCBsaWtlIGNvc21pYyBzbGluZ3Nob3RzLiBBYm91dCA5MCUgb2Ygc3RlbGxhciByZW1uYW50cyBhcmUgZmx1bmcgaW50byBlbXB0eSBzcGFjZSwgd2hpbGUgdGhlIHJlbWFpbmluZyAxMCUgc3BpcmFsIGludG8gY2VudHJhbCBibGFjayBob2xlcy4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnU3BhY2UgcHJvYmVzIGxpa2UgVm95YWdlciB1c2VkIHRoZSBzYW1lIGdyYXZpdHktYXNzaXN0IHNsaW5nc2hvdCB0cmljayBhcm91bmQgSnVwaXRlciBhbmQgU2F0dXJuIHRvIHNwZWVkIHVwIScsXG4gICAgaGludFRvb0Vhcmx5OiAnU2Nyb2xsIGRlZXBlciBpbnRvIHRoZSBEZWdlbmVyYXRlIEVyYVx1MjAxNGdhbGF4aWVzIHRha2Ugcm91Z2hseSAxMF4xOSB5ZWFycyB0byBldmFwb3JhdGUuJyxcbiAgICBoaW50VG9vTGF0ZTogJ0VhcmxpZXIgaW4gdGhlIERlZ2VuZXJhdGUgRXJhISBMb29rIGFyb3VuZCAxMF4xOSB5ZWFycywgd2VsbCBiZWZvcmUgd2hpdGUgZHdhcmZzIGdvIGRhcmsuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnd2hpdGVfZHdhcmZzX2Nvb2wnLFxuICAgIHRpdGxlOiAnV2hpdGUgRHdhcmZzIENvb2wgRGFyaycsXG4gICAgZXJhSWQ6ICdkZWdlbmVyYXRlJyxcbiAgICB0YXJnZXRFeHA6IDI1LjAsXG4gICAgdG9sZXJhbmNlOiA0LjAsXG4gICAgc3ByaXRlOiAnd2hpdGVfZHdhcmYnLFxuICAgIGNsdWU6ICdBcm91bmQgMTBeMjUgeWVhcnMsIHdoaXRlIGR3YXJmcyByYWRpYXRlIHRoZWlyIGxhc3Qgd2FybXRoIGFuZCBiZWNvbWUgY29sZCBCbGFjayBEd2FyZnMuJyxcbiAgICBwb2V0aWNTdW1tYXJ5OlxuICAgICAgJ1RoZSBjcnlzdGFsIGhlYXJ0cyBvZiBkZWFkIHN1bnMgZmluYWxseSBjb29sIHRvIHRoZSB0ZW1wZXJhdHVyZSBvZiBkZWVwIHNwYWNlLCB0dXJuaW5nIGludmlzaWJsZSBpbiB0aGUgaW5kaWdvIGRhcmsuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0JlY2F1c2Ugd2hpdGUgZHdhcmZzIGFyZSB0aW55IGFuZCB0cmFwcGVkIGluIHRoZSB2YWN1dW0gb2Ygc3BhY2UsIHRoZXkgbG9zZSBoZWF0IGV4dHJhb3JkaW5hcmlseSBzbG93bHkuIEJ5IH4xMF4yNSB5ZWFycywgdGhleSBmaW5pc2ggY29vbGluZyBpbnRvIGNvbGQsIGRhcmsgXHUyMDFDQmxhY2sgRHdhcmZzLlx1MjAxRCcsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBIHRoZXJtb3MgYm90dGxlIGtlZXBzIHNvdXAgd2FybSB1c2luZyBhIHZhY3V1bSBsYXllclx1MjAxNHNwYWNlIGlzIHRoZSB1bHRpbWF0ZSB2YWN1dW0gdGhlcm1vcyEnLFxuICAgIGhpbnRUb29FYXJseTogJ1doaXRlIGR3YXJmcyBob2xkIGhlYXQgZm9yIGEgc3RhZ2dlcmluZyB0aW1lXHUyMDE0c2Nyb2xsIGZ1cnRoZXIgaW50byB0aGUgRGVnZW5lcmF0ZSBFcmEgKG5lYXIgMTBeMjUpLicsXG4gICAgaGludFRvb0xhdGU6ICdCZWZvcmUgdGhlIHByb3Rvbi1kZWNheSBob3Jpem9uISBMb29rIG5lYXIgdGhlIG1pZGRsZSBvZiB0aGUgRGVnZW5lcmF0ZSBFcmEgKH4xMF4yNSkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncHJvdG9uX2RlY2F5X2hvcml6b24nLFxuICAgIHRpdGxlOiAnUHJvdG9uIERlY2F5IEhvcml6b24nLFxuICAgIGVyYUlkOiAnZGVnZW5lcmF0ZScsXG4gICAgdGFyZ2V0RXhwOiAzNi4wLFxuICAgIHRvbGVyYW5jZTogNC41LFxuICAgIHNwcml0ZTogJ3doaXRlX2R3YXJmJyxcbiAgICBjbHVlOiAnTmVhciAxMF4zNlx1MjAxMzEwXjQwIHllYXJzLCBwaHlzaWNpc3RzIHByZWRpY3QgcHJvdG9ucyB0aGVtc2VsdmVzIG1heSBzbG93bHkgZGlzc29sdmUuJyxcbiAgICBwb2V0aWNTdW1tYXJ5OlxuICAgICAgJ0F0IHRoZSBmYXIgc2hvcmUgb2YgdGhlIERlZ2VuZXJhdGUgRXJhLCBldmVuIHRoZSBidWlsZGluZyBibG9ja3Mgb2YgYXRvbXMgZ2VudGx5IHVud2luZCBpbnRvIGZhaW50IHJheXMgb2YgbGlnaHQuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ1NvbWUgZ3JhbmQgcGh5c2ljcyB0aGVvcmllcyBwcmVkaWN0IHRoYXQgcHJvdG9uc1x1MjAxNHRoZSBjb3JlIHBhcnRpY2xlcyBvZiBhdG9tc1x1MjAxNGFyZW5cdTIwMTl0IGltbW9ydGFsIGFuZCBtYXkgZGVjYXkgYWZ0ZXIgfjEwXjM2IHRvIDEwXjQwIHllYXJzLCBnZW50bHkgZGlzc29sdmluZyBjb2xkIHBsYW5ldHMgYW5kIGJsYWNrIGR3YXJmcyBpbnRvIHJhZGlhdGlvbi4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnVW5kZXJncm91bmQgd2F0ZXIgdGFua3Mgb24gRWFydGggcmlnaHQgbm93IHdhdGNoIHRyaWxsaW9ucyBvZiB0cmlsbGlvbnMgb2YgcHJvdG9ucyB0byB0ZXN0IGlmIGV2ZW4gb25lIGRlY2F5cyEnLFxuICAgIGhpbnRUb29FYXJseTogJ1Njcm9sbCBuZWFyIHRoZSBlbmQgb2YgdGhlIERlZ2VuZXJhdGUgRXJhIChhcm91bmQgMTBeMzYpLCByaWdodCBiZWZvcmUgdGhlIEJsYWNrIEhvbGUgRXJhLicsXG4gICAgaGludFRvb0xhdGU6ICdKdXN0IGJlZm9yZSB0aGUgQmxhY2sgSG9sZSBFcmEgYmVnaW5zIGF0IDEwXjQwISBMb29rIGFyb3VuZCAxMF4zNi4nLFxuICB9LFxuXG4gIC8vIC0tLSBFUkEgSUlJOiBCTEFDSyBIT0xFICgxMF40MCAtIDEwXjEwMCkgLS0tXG4gIHtcbiAgICBpZDogJ2JsYWNrX2hvbGVzX3JlaWduJyxcbiAgICB0aXRsZTogJ0JsYWNrIEhvbGVzIFJlaWduIEFsb25lJyxcbiAgICBlcmFJZDogJ2JsYWNraG9sZScsXG4gICAgdGFyZ2V0RXhwOiA0NS4wLFxuICAgIHRvbGVyYW5jZTogNS41LFxuICAgIHNwcml0ZTogJ2JsYWNrX2hvbGUnLFxuICAgIGNsdWU6ICdBZnRlciAxMF40MCB5ZWFycywgYmxhY2sgaG9sZXMgYXJlIHRoZSBvbmx5IGdyYW5kIGNvc21pYyBzdHJ1Y3R1cmVzIGxlZnQuJyxcbiAgICBwb2V0aWNTdW1tYXJ5OlxuICAgICAgJ1dpdGggZXZlcnkgc3RhciBjb29sZWQgYW5kIGV2ZXJ5IGF0b20gdW53b3VuZCwgc29sZW1uIGJsYWNrIGhvbGVzIGluaGVyaXQgdGhlIHZhc3QgdmlvbGV0IGNhdGhlZHJhbCBvZiBzcGFjZS4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnT25jZSBvcmRpbmFyeSBtYXR0ZXIgaGFzIGZhZGVkIHBhc3QgMTBeNDAgeWVhcnMsIGJsYWNrIGhvbGVzIGJlY29tZSB0aGUgc29sZSBoZWF2eSBsYW5kbWFya3MgaW4gdGhlIHVuaXZlcnNlLiBZZXQgZXZlbiB0aGV5IGFyZSBub3QgdHJ1bHkgZXRlcm5hbC4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnQXN0cm9ub21lcnMgcGhvdG9ncmFwaGVkIHJlYWwgYmxhY2sgaG9sZSBzaGFkb3dzIHVzaW5nIGFuIEVhcnRoLXNpemVkIG5ldHdvcmsgb2YgcmFkaW8gdGVsZXNjb3BlcyEnLFxuICAgIGhpbnRUb29FYXJseTogJ0Nyb3NzIHRoZSAxMF40MCBnYXRlIGludG8gdGhlIEJsYWNrIEhvbGUgRXJhIChsb29rIGFyb3VuZCAxMF40NSkuJyxcbiAgICBoaW50VG9vTGF0ZTogJ05lYXIgdGhlIGJlZ2lubmluZyBvZiB0aGUgQmxhY2sgSG9sZSBFcmEhIExvb2sgYXJvdW5kIDEwXjQ1IHllYXJzLicsXG4gICAgY29uY2VwdFRyaWdnZXI6ICdoYXdraW5nX3JhZGlhdGlvbicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZWxsYXJfYmhfZXZhcG9yYXRlJyxcbiAgICB0aXRsZTogJ1N0ZWxsYXIgQmxhY2sgSG9sZXMgRXZhcG9yYXRlJyxcbiAgICBlcmFJZDogJ2JsYWNraG9sZScsXG4gICAgdGFyZ2V0RXhwOiA2Ny4wLFxuICAgIHRvbGVyYW5jZTogNi4wLFxuICAgIHNwcml0ZTogJ2JsYWNrX2hvbGUnLFxuICAgIGNsdWU6ICdBcm91bmQgMTBeNjcgeWVhcnMsIHN0YXItc2l6ZWQgYmxhY2sgaG9sZXMgZmluaXNoIHNoaW5pbmcgYXdheSB2aWEgSGF3a2luZyByYWRpYXRpb24uJyxcbiAgICBwb2V0aWNTdW1tYXJ5OlxuICAgICAgJ1BhcnRpY2xlIGJ5IHF1YW50dW0gcGFydGljbGUsIGEgYmxhY2sgaG9sZSB0aGUgbWFzcyBvZiBhIHN1biB3aGlzcGVycyBhd2F5IGl0cyBtYXNzIGFuZCBlbmRzIGluIGEgYnJpZ2h0IGZpbmFsIHNpZ2guJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ1F1YW50dW0gcGh5c2ljcyBhbGxvd3MgYmxhY2sgaG9sZXMgdG8gc2xvd2x5IGxlYWsgdGlueSBwYXJ0aWNsZXMgY2FsbGVkIEhhd2tpbmcgcmFkaWF0aW9uLiBBIHN0ZWxsYXItbWFzcyBibGFjayBob2xlIHRha2VzIGFib3V0IDEwXjY3IHllYXJzIHRvIGV2YXBvcmF0ZSBjb21wbGV0ZWx5IScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdTbWFsbGVyIGJsYWNrIGhvbGVzIGFjdHVhbGx5IGV2YXBvcmF0ZSBmYXN0ZXIgdGhhbiBnaWFudCBvbmVzXHUyMDE0dGhlIGV4YWN0IG9wcG9zaXRlIG9mIGhvdyBzdGFycyBiZWhhdmUhJyxcbiAgICBoaW50VG9vRWFybHk6ICdTY3JvbGwgdG93YXJkIHRoZSBtaWRkbGUgb2YgdGhlIEJsYWNrIEhvbGUgRXJhXHUyMDE0c3RlbGxhciBibGFjayBob2xlcyBsYXN0IGFib3V0IDEwXjY3IHllYXJzLicsXG4gICAgaGludFRvb0xhdGU6ICdFYXJsaWVyIHRoYW4gc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGVzISBTdGVsbGFyLXNpemVkIGJsYWNrIGhvbGVzIHZhbmlzaCBhcm91bmQgMTBeNjcgeWVhcnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3VwZXJtYXNzaXZlX2JoX3ZhbmlzaCcsXG4gICAgdGl0bGU6ICdTdXBlcm1hc3NpdmUgQmxhY2sgSG9sZXMgVmFuaXNoJyxcbiAgICBlcmFJZDogJ2JsYWNraG9sZScsXG4gICAgdGFyZ2V0RXhwOiA5OC4wLFxuICAgIHRvbGVyYW5jZTogNS41LFxuICAgIHNwcml0ZTogJ2JsYWNrX2hvbGUnLFxuICAgIGNsdWU6ICdOZWFyIDEwXjk5XHUyMDEzMTBeMTAwIChhIEdvb2dvbCEpIHllYXJzLCB0aGUgbGFyZ2VzdCBnYWxhY3RpYyBibGFjayBob2xlcyBmaW5hbGx5IGV2YXBvcmF0ZS4nLFxuICAgIHBvZXRpY1N1bW1hcnk6XG4gICAgICAnQXQgdGhlIHRocmVzaG9sZCBvZiBhIEdvb2dvbCB5ZWFycywgdGhlIGxhc3QgdGl0YW5zIG9mIGdyYXZpdHkgZGlzc29sdmUgaW50byBhIHNvZnQgYmxvb20gb2YgYW5jaWVudCBsaWdodC4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnR2lhbnQgYmxhY2sgaG9sZXMgYXQgdGhlIGNlbnRlcnMgb2YgZ2FsYXhpZXMgaG9sZCBiaWxsaW9ucyBvZiBzdW5zIG9mIG1hc3MuIFRocm91Z2ggSGF3a2luZyByYWRpYXRpb24sIHRoZXkgdGFrZSBuZWFybHkgMTBeMTAwIChhIEdvb2dvbCEpIHllYXJzIHRvIGNvbXBsZXRlbHkgZXZhcG9yYXRlLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBIEdvb2dvbCAoMSBmb2xsb3dlZCBieSAxMDAgemVyb3MpIGlzIHZhc3RseSBsYXJnZXIgdGhhbiB0aGUgdG90YWwgbnVtYmVyIG9mIGF0b21zIGluIHRoZSBlbnRpcmUgb2JzZXJ2YWJsZSB1bml2ZXJzZSAofjEwXjgwKSEnLFxuICAgIGhpbnRUb29FYXJseTogJ0tlZXAgc2Nyb2xsaW5nIGFsbCB0aGUgd2F5IG5lYXIgMTBeMTAwIChhIEdvb2dvbCB5ZWFycykgYXQgdGhlIGVuZCBvZiB0aGUgQmxhY2sgSG9sZSBFcmEhJyxcbiAgICBoaW50VG9vTGF0ZTogJ1JpZ2h0IGJlZm9yZSB0aGUgMTBeMTAwIGdhdGUgaW50byB0aGUgRGFyayBFcmEhIExvb2sgYXJvdW5kIDEwXjk4XHUyMDEzMTBeMTAwLicsXG4gIH0sXG5cbiAgLy8gLS0tIEVSQSBJVjogREFSSyBFUkEgKDEwXjEwMCspIC0tLVxuICB7XG4gICAgaWQ6ICdkYXJrX2VyYV9zaWxlbmNlJyxcbiAgICB0aXRsZTogJ1NpbGVuY2Ugb2YgdGhlIERhcmsgRXJhJyxcbiAgICBlcmFJZDogJ2RhcmsnLFxuICAgIHRhcmdldEV4cDogMTAzLjUsXG4gICAgdG9sZXJhbmNlOiA0LjUsXG4gICAgc3ByaXRlOiAnZGFya19waG90b25zJyxcbiAgICBjbHVlOiAnQmV5b25kIDEwXjEwMCB5ZWFycywgb25seSBzdHJheSBzdHJldGNoZWQgcGhvdG9ucyBhbmQgbG9uZWx5IHBhcnRpY2xlcyBkcmlmdCBhY3Jvc3MgZGVlcCB0aW1lLicsXG4gICAgcG9ldGljU3VtbWFyeTpcbiAgICAgICdObyBzdW5zLCBubyB3b3JsZHMsIG5vIGJsYWNrIGhvbGVzXHUyMDE0b25seSBodXNoZWQgd2F2ZXMgb2YgYW5jaWVudCBsaWdodCBnbGlkaW5nIHNlcmVuZWx5IHRocm91Z2ggZW5kbGVzcyB2aW9sZXQgc3BhY2UuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0FmdGVyIDEwXjEwMCB5ZWFycywgdGhlIGNvc21vcyBlbnRlcnMgdGhlIERhcmsgRXJhLiBXaXRoIGFsbCBibGFjayBob2xlcyBldmFwb3JhdGVkLCB0aGUgdW5pdmVyc2UgaXMgYW4gdW5pbWFnaW5hYmx5IHZhc3QsIHBlYWNlZnVsIG9jZWFuIG9mIGZhaW50IHBob3RvbnMgYW5kIHRpbnkgbGVwdG9ucyBsaWtlIGVsZWN0cm9ucy4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnQ2hhcnRpbmcgZGVlcCB0aW1lIHJlbWluZHMgdXMgaG93IHByZWNpb3VzIGFuZCBicmlnaHQgb3VyIHlvdW5nIFN0ZWxsaWZlcm91cyBFcmEgdHJ1bHkgaXMhJyxcbiAgICBoaW50VG9vRWFybHk6ICdDcm9zcyBwYXN0IDEwXjEwMCAoYSBHb29nb2wgeWVhcnMpIGludG8gdGhlIGZpbmFsIERhcmsgRXJhIScsXG4gICAgaGludFRvb0xhdGU6ICdQbGFjZSBpdCByaWdodCBpbnNpZGUgdGhlIERhcmsgRXJhIGJhbmQgcGFzdCAxMF4xMDAgeWVhcnMuJyxcbiAgICBjb25jZXB0VHJpZ2dlcjogJ2RhcmtfZXJhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogQ29uY2VwdE5vdGVbXSA9IFtcbiAge1xuICAgIGlkOiAnbG9nYXJpdGhtaWNfc2NhbGUnLFxuICAgIHRlcm06ICdMb2dhcml0aG1pYyBTY2FsZSAoMTBebiknLFxuICAgIHBsYWluTGFuZ3VhZ2U6XG4gICAgICAnSW5zdGVhZCBvZiBjb3VudGluZyAxLCAyLCAzLCBhIGxvZ2FyaXRobWljIHNjYWxlIG11bHRpcGxpZXMgYnkgMTAgYXQgZXZlcnkgc3RlcCEgTW92aW5nIGZyb20gMTBeOSB0byAxMF4xMCBtdWx0aXBsaWVzIHRpbWUgYnkgMTBcdTAwRDcuIE1vdmluZyBieSArMyBzdGVwcyBtdWx0aXBsaWVzIHRpbWUgYnkgMSwwMDBcdTAwRDcuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnVGhpbmsgb2YgaXQgbGlrZSB6b29taW5nIG91dCBvbiBhIG1hcDogZWFjaCBjbGljayB6b29tcyAxMCB0aW1lcyB3aWRlclx1MjAxNGZyb20geW91ciBzdHJlZXQsIHRvIHlvdXIgY2l0eSwgdG8gdGhlIHdob2xlIHBsYW5ldCEnLFxuICAgIGVyYVRhZzogJ0NvcmUgVG9vbCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZWxsaWZlcm91c19lcmEnLFxuICAgIHRlcm06ICdTdGVsbGlmZXJvdXMgRXJhJyxcbiAgICBwbGFpbkxhbmd1YWdlOlxuICAgICAgJ1x1MjAxQ1N0ZWxsaWZlcm91c1x1MjAxRCBzaW1wbHkgbWVhbnMgXHUyMDFDZmlsbGVkIHdpdGggc3RhcnMuXHUyMDFEIFRoaXMgaXMgdGhlIGJyaWdodCBjaGFwdGVyIHdlIGxpdmUgaW4gcmlnaHQgbm93LCBsYXN0aW5nIGZyb20gMSBtaWxsaW9uICgxMF42KSB0byAxMDAgdHJpbGxpb24gKDEwXjE0KSB5ZWFycy4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdJZiB0aGUgdW5pdmVyc2VcdTIwMTlzIHN0b3J5IHdlcmUgYSBib25maXJlLCB0aGUgU3RlbGxpZmVyb3VzIEVyYSBpcyB0aGUgbGl2ZWx5IGV2ZW5pbmcgd2hlbiB0aGUgZmxhbWVzIGFyZSBkYW5jaW5nIGhpZ2guJyxcbiAgICBlcmFUYWc6ICdFcmEgSScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JlZF9kd2FyZicsXG4gICAgdGVybTogJ1JlZCBEd2FyZiBTdGFyJyxcbiAgICBwbGFpbkxhbmd1YWdlOlxuICAgICAgJ1RoZSBzbWFsbGVzdCwgY29vbGVzdCwgYW5kIG1vc3QgY29tbW9uIHN0YXJzIGluIHRoZSB1bml2ZXJzZS4gQmVjYXVzZSB0aGV5IGJ1cm4gdGhlaXIgaHlkcm9nZW4gZnVlbCBzbG93bHkgYW5kIGdlbnRseSwgdGhleSBvdXRsYXN0IG91ciBTdW4gYnkgdXAgdG8gMSwwMDAgdGltZXMhJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnQSBnaWFudCBibHVlIHN0YXIgaXMgbGlrZSBhIHJhY2UgY2FyIGJ1cm5pbmcgYWxsIGl0cyBmdWVsIGluIG1pbnV0ZXM7IGEgUmVkIER3YXJmIGlzIGEgdGlueSBiaWN5Y2xlIGdsaWRpbmcgZm9yIHRob3VzYW5kcyBvZiBtaWxlcy4nLFxuICAgIGVyYVRhZzogJ0VyYSBJJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29zbWljX2NhbGN1bGF0b3InLFxuICAgIHRlcm06ICdDb3NtaWMgQ2FsY3VsYXRvcicsXG4gICAgcGxhaW5MYW5ndWFnZTpcbiAgICAgICdSZWFsIGFzdHJvcGh5c2ljaXN0cyB1c2Ugc2NhbGluZyBsYXdzIHRvIHByZWRpY3QgYSBzdGFyXHUyMDE5cyBsaWZlc3BhbiBmcm9tIGl0cyBtYXNzLiBPcGVuIHRoZSBDYWxjdWxhdG9yIGFueXRpbWUgdG8gdGVzdCBob3cgbWFzcyBjaGFuZ2VzIGEgc3Rhclx1MjAxOXMgbGlmZXRpbWUgb3IgdG8gdHJhbnNsYXRlIGh1Z2UgMTBebiBudW1iZXJzIScsXG4gICAgZXZlcnlkYXlBbmFsb2d5OlxuICAgICAgJ0l0XHUyMDE5cyB5b3VyIGFyY2hpdmlzdFx1MjAxOXMgc2xpZGUgcnVsZVx1MjAxNHR1cm5pbmcgbXlzdGVyaW91cyBwb3dlcnMgb2YgdGVuIGludG8gY2xlYXIsIGV2ZXJ5ZGF5IGNvbXBhcmlzb25zLicsXG4gICAgZXJhVGFnOiAnQXJjaGl2aXN0IFRvb2wnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdvYnNlcnZhdG9yeV9idWRnZXQnLFxuICAgIHRlcm06ICdPYnNlcnZhdG9yeSBTZW5zb3IgQnVkZ2V0JyxcbiAgICBwbGFpbkxhbmd1YWdlOlxuICAgICAgJ1JlYWwgc3BhY2UgYWdlbmNpZXMgaGF2ZSBsaW1pdGVkIGZ1bmRpbmcgYW5kIGluc3RydW1lbnRzLCBzbyBzY2llbnRpc3RzIG11c3QgYmFsYW5jZSBzZW5zb3JzIGFjcm9zcyBkaWZmZXJlbnQgY29zbWljIHdhdmVsZW5ndGhzLiBBbGxvY2F0ZSB5b3VyIDEyIHNlbnNvcnMgaW4gdGhlIEJ1ZGdldCB0b29sIHRvIHVubG9jayBkZWVwZXIgZXJhcyBhbmQgYm9vc3QgU2NhbiBDbGFyaXR5IScsXG4gICAgZXZlcnlkYXlBbmFsb2d5OlxuICAgICAgJ0p1c3QgbGlrZSBwbGFubmluZyBhIGZhbWlseSB0cmlwIGJ1ZGdldCwgYXNzaWduaW5nIGV4dHJhIHNlbnNvcnMgdG8gYW4gZXJhIGdpdmVzIGNsZWFyZXIgaGludHMsIHdoaWxlIHNwcmVhZGluZyB0aGVtIGxldHMgeW91IGV4cGxvcmUgZnVydGhlci4nLFxuICAgIGVyYVRhZzogJ0FyY2hpdmlzdCBUb29sJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGVnZW5lcmF0ZV9tYXR0ZXInLFxuICAgIHRlcm06ICdEZWdlbmVyYXRlIE1hdHRlcicsXG4gICAgcGxhaW5MYW5ndWFnZTpcbiAgICAgICdXaGVuIG1lZGl1bSBzdGFycyBkaWUsIGdyYXZpdHkgc3F1aXNoZXMgdGhlaXIgbGVmdG92ZXIgY29yZXMgaW50byBXaGl0ZSBEd2FyZnMgc28gdGlnaHRseSBwYWNrZWQgdGhhdCBhIHNpbmdsZSB0ZWFzcG9vbiB3b3VsZCB3ZWlnaCBhcyBtdWNoIGFzIGFuIGVsZXBoYW50IScsXG4gICAgZXZlcnlkYXlBbmFsb2d5OlxuICAgICAgJ0ltYWdpbmUgc3F1ZWV6aW5nIGEgd2hvbGUgZmx1ZmZ5IHBpbGxvdyBkb3duIHRvIHRoZSBzaXplIG9mIGEgbWFyYmxlXHUyMDE0dGhhdCBzdXBlci1wYWNrZWQgc3RhdGUgaXMgZGVnZW5lcmF0ZSBtYXR0ZXIuJyxcbiAgICBlcmFUYWc6ICdFcmEgSUknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoYXdraW5nX3JhZGlhdGlvbicsXG4gICAgdGVybTogJ0hhd2tpbmcgUmFkaWF0aW9uJyxcbiAgICBwbGFpbkxhbmd1YWdlOlxuICAgICAgJ1BoeXNpY2lzdCBTdGVwaGVuIEhhd2tpbmcgZGlzY292ZXJlZCB0aGF0IHF1YW50dW0gZmx1Y3R1YXRpb25zIG5lYXIgYSBibGFjayBob2xlXHUyMDE5cyBlZGdlIGxldCB0aW55IHBhcnRpY2xlcyBlc2NhcGUuIE92ZXIgbWluZC1ib2dnbGluZyBlcmFzLCB0aGlzIHNsb3cgZ2xvdyBjYXVzZXMgYmxhY2sgaG9sZXMgdG8gc2hyaW5rIGFuZCBldmFwb3JhdGUuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnTGlrZSBhIGdpYW50IGljZWJlcmcgc2xvd2x5IG1pc3RpbmcgYXdheSBtb2xlY3VsZSBieSBtb2xlY3VsZSBpbiBjb29sIGFpciwgZXZlbiBibGFjayBob2xlcyBldmVudHVhbGx5IHZhbmlzaC4nLFxuICAgIGVyYVRhZzogJ0VyYSBJSUknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkYXJrX2VyYScsXG4gICAgdGVybTogJ1RoZSBEYXJrIEVyYSAoMTBeMTAwKyknLFxuICAgIHBsYWluTGFuZ3VhZ2U6XG4gICAgICAnQmV5b25kIGEgR29vZ29sICgxMF4xMDApIHllYXJzLCBhZnRlciBldmVyeSBzdGFyIGhhcyBjb29sZWQgYW5kIGV2ZXJ5IGJsYWNrIGhvbGUgaGFzIGV2YXBvcmF0ZWQsIHNwYWNlIGhvbGRzIG9ubHkgZmFpbnQgc3RyZXRjaGVkIHdhdmVzIG9mIGxpZ2h0IChwaG90b25zKSBhbmQgbG9uZWx5IHBhcnRpY2xlcy4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdMaWtlIHRoZSBxdWlldCBodXNoIG9mIGEgY29uY2VydCBoYWxsIGxvbmcgYWZ0ZXIgdGhlIGZpbmFsIHZpb2xpbiBub3RlIGZhZGVzIGludG8gdGhlIHJhZnRlcnMuJyxcbiAgICBlcmFUYWc6ICdFcmEgSVYnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQllfSUQ6IFJlY29yZDxzdHJpbmcsIENvbmNlcHROb3RlPiA9IE9iamVjdC5mcm9tRW50cmllcyhcbiAgQ09OQ0VQVFMubWFwKChjKSA9PiBbYy5pZCwgY10pLFxuKTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHN0ZXBOdW1iZXI6IDEsXG4gICAgdGFnOiAnU29sYXIgU3lzdGVtIFpvb20gXHUyMDIyIFN0ZXAgMSBvZiA0JyxcbiAgICB0aXRsZTogJ1dlbGNvbWUsIERlZXAtVGltZSBBcmNoaXZpc3QnLFxuICAgIGJvZHk6ICdSaWdodCBub3csIG91ciBicmlsbGlhbnQgc3Rhci1maWxsZWQgY29zbW9zIGlzIG9ubHkgMTMuOCBiaWxsaW9uIHllYXJzIG9sZFx1MjAxNGp1c3QgYSBuZXdib3JuISBIZXJlIGF0IGhvbWUsIEVhcnRoIG9yYml0cyBvdXIgd2FybSBnb2xkZW4gU3VuIGluIHRoZSBlYXJseSBTdGVsbGlmZXJvdXMgRXJhLicsXG4gICAgY2FtZXJhRXhwOiA5LjAsXG4gICAgem9vbVNjYWxlOiAyLjIsXG4gICAgZm9jdXNTcHJpdGU6ICdlYXJ0aF9zdW4nLFxuICAgIGN0YUxhYmVsOiAnWm9vbSBPdXQgdG8gR2FsYXhpZXMgXHUyMTkyJyxcbiAgfSxcbiAge1xuICAgIHN0ZXBOdW1iZXI6IDIsXG4gICAgdGFnOiAnU29sYXIgU3lzdGVtIFpvb20gXHUyMDIyIFN0ZXAgMiBvZiA0JyxcbiAgICB0aXRsZTogJ0Zyb20gU3VucyB0byBDb2xsaWRpbmcgR2FsYXhpZXMnLFxuICAgIGJvZHk6ICdBcyB3ZSBwdWxsIGJhY2sgdG8gZ2FsYWN0aWMgc2NhbGUsIG9yZGluYXJ5IGNhbGVuZGFycyBicmVhayBkb3duLiBCaWxsaW9ucyBiZWNvbWUgdHJpbGxpb25zLCBhbmQgdHJpbGxpb25zIHN0cmV0Y2ggdG93YXJkIGEgR29vZ29sICgxMF4xMDApIHllYXJzXHUyMDE0c28gYXJjaGl2aXN0cyB1c2UgYSBsb2dhcml0aG1pYyAxMF5uIHRpbWVsaW5lLicsXG4gICAgY2FtZXJhRXhwOiAxMC4yLFxuICAgIHpvb21TY2FsZTogMS41LFxuICAgIGZvY3VzU3ByaXRlOiAnbWlsa29tZWRhJyxcbiAgICBjdGFMYWJlbDogJ0xlYXJuIHRoZSAxMF5uIFJ1bGVyIFx1MjE5MicsXG4gIH0sXG4gIHtcbiAgICBzdGVwTnVtYmVyOiAzLFxuICAgIHRhZzogJ1NvbGFyIFN5c3RlbSBab29tIFx1MjAyMiBTdGVwIDMgb2YgNCcsXG4gICAgdGl0bGU6ICdIb3cgdG8gUmVhZCAxMF5uIEV4cG9uZW50cycsXG4gICAgYm9keTogJ0V2ZXJ5ICsxIHN0ZXAgYWxvbmcgdGhpcyB0aW1lbGluZSBtdWx0aXBsaWVzIHRpbWUgYnkgMTAhIFRoYXQgbWVhbnMgMTBeMTAgaXMgMTBcdTAwRDcgbG9uZ2VyIHRoYW4gMTBeOSwgYW5kIDEwXjEzIChhIFJlZCBEd2FyZlx1MjAxOXMgbGlmZSkgaXMgMSwwMDBcdTAwRDcgbG9uZ2VyIHRoYW4gb3VyIFN1blx1MjAxOXMgMTBeMTAteWVhciBsaWZlLicsXG4gICAgY2FtZXJhRXhwOiAxMy4wLFxuICAgIHpvb21TY2FsZTogMS4xNSxcbiAgICBmb2N1c1Nwcml0ZTogJ3JlZF9kd2FyZicsXG4gICAgY3RhTGFiZWw6ICdNZWV0IFlvdXIgQXJjaGl2aXN0IFRvb2xzIFx1MjE5MicsXG4gIH0sXG4gIHtcbiAgICBzdGVwTnVtYmVyOiA0LFxuICAgIHRhZzogJ1NvbGFyIFN5c3RlbSBab29tIFx1MjAyMiBTdGVwIDQgb2YgNCcsXG4gICAgdGl0bGU6ICdDaGFydCB0aGUgRm91ciBHcmFuZCBFcmFzJyxcbiAgICBib2R5OiAnRHJhZyBhbnkgbWlsZXN0b25lIGNhcmQgZnJvbSB0aGUgdHJheSAob3IgdGFwIGEgY2FyZCwgdGhlbiB0YXAgdGhlIGdsb3dpbmcgdGltZWxpbmUpIHRvIHBsYWNlIGl0IGF0IHRoZSByaWdodCAxMF5uIGV4cG9uZW50LiBVc2UgdGhlIENvc21pYyBDYWxjdWxhdG9yIGFuZCBPYnNlcnZhdG9yeSBCdWRnZXQgYW55dGltZSB0byB1bmxvY2sgZGVlcGVyIGVyYXMhJyxcbiAgICBjYW1lcmFFeHA6IDExLjUsXG4gICAgem9vbVNjYWxlOiAxLjAsXG4gICAgZm9jdXNTcHJpdGU6ICdibGFja19ob2xlJyxcbiAgICBjdGFMYWJlbDogJ1N0YXJ0IEFyY2hpdmluZyBcdTIxOTInLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldEVyYUZvckV4cG9uZW50KGV4cDogbnVtYmVyKTogRXJhU3BlYyB7XG4gIGZvciAobGV0IGkgPSBFUkFTLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgaWYgKGV4cCA+PSBFUkFTW2ldLnN0YXJ0RXhwKSB7XG4gICAgICByZXR1cm4gRVJBU1tpXTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIEVSQVNbMF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRFeHBvbmVudEh1bWFuKGV4cDogbnVtYmVyKToge1xuICBub3RhdGlvbjogc3RyaW5nO1xuICBuYW1lOiBzdHJpbmc7XG4gIGNvbXBhcmlzb246IHN0cmluZztcbn0ge1xuICBjb25zdCByb3VuZGVkID0gTWF0aC5yb3VuZChleHAgKiAxMCkgLyAxMDtcbiAgY29uc3QgbiA9IE1hdGguZmxvb3IoZXhwKTtcbiAgY29uc3Qgbm90YXRpb24gPSBgMTBeJHtyb3VuZGVkLnRvRml4ZWQoMSl9YDtcbiAgaWYgKG4gPCA2KSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG5vdGF0aW9uLFxuICAgICAgbmFtZTogYCR7TWF0aC5yb3VuZChNYXRoLnBvdygxMCwgZXhwKSkudG9Mb2NhbGVTdHJpbmcoKX0geWVhcnNgLFxuICAgICAgY29tcGFyaXNvbjogJ0h1bWFuIGhpc3RvcnkgJiBnZW9sb2dpY2FsIGVyYXMgb24gRWFydGguJyxcbiAgICB9O1xuICB9XG4gIGlmIChuIDwgOSkge1xuICAgIHJldHVybiB7XG4gICAgICBub3RhdGlvbixcbiAgICAgIG5hbWU6ICdNaWxsaW9ucyBvZiB5ZWFycycsXG4gICAgICBjb21wYXJpc29uOiAnTWFzc2l2ZSBibHVlIHN1cGVyZ2lhbnQgc3RhcnMgbGl2ZSBhbmQgZXhwbG9kZSBpbiBzdXBlcm5vdmEgZmxhc2hlcy4nLFxuICAgIH07XG4gIH1cbiAgaWYgKG4gPCAxMikge1xuICAgIHJldHVybiB7XG4gICAgICBub3RhdGlvbixcbiAgICAgIG5hbWU6ICdCaWxsaW9ucyBvZiB5ZWFycycsXG4gICAgICBjb21wYXJpc29uOiAnT3VyIHVuaXZlcnNlIGlzIH4xMy44IGJpbGxpb24gKDEwXjEwLjEpIHllYXJzIG9sZDsgb3VyIFN1biBsaXZlcyB+MTBeMTAgeWVhcnMuJyxcbiAgICB9O1xuICB9XG4gIGlmIChuIDwgMTUpIHtcbiAgICByZXR1cm4ge1xuICAgICAgbm90YXRpb24sXG4gICAgICBuYW1lOiAnVHJpbGxpb25zIG9mIHllYXJzJyxcbiAgICAgIGNvbXBhcmlzb246ICdUaHJpZnR5IFJlZCBEd2FyZnMgb3V0bGFzdCBvdXIgU3VuIGJ5IHVwIHRvIDEsMDAwXHUwMEQ3ICgxMF4xMyB5ZWFycykhJyxcbiAgICB9O1xuICB9XG4gIGlmIChuIDwgMjEpIHtcbiAgICByZXR1cm4ge1xuICAgICAgbm90YXRpb24sXG4gICAgICBuYW1lOiAnUXVhZHJpbGxpb25zIHRvIFF1aW50aWxsaW9ucyBvZiB5ZWFycycsXG4gICAgICBjb21wYXJpc29uOiAnTmV3IHN0YXIgYmlydGggaGFzIGNlYXNlZDsgZ2FsYXhpZXMgc2xvd2x5IHNjYXR0ZXIgdGhlaXIgcmVtbmFudCBzdGFycy4nLFxuICAgIH07XG4gIH1cbiAgaWYgKG4gPCAzNikge1xuICAgIHJldHVybiB7XG4gICAgICBub3RhdGlvbixcbiAgICAgIG5hbWU6ICdTZXh0aWxsaW9ucyB0byBEZWNpbGxpb25zIG9mIHllYXJzJyxcbiAgICAgIGNvbXBhcmlzb246ICdXaGl0ZSBkd2FyZnMgY29vbCBpbnRvIGNvbGQgQmxhY2sgRHdhcmZzIGFjcm9zcyBxdWlldCBhbWJlciBzcGFjZS4nLFxuICAgIH07XG4gIH1cbiAgaWYgKG4gPCA0MCkge1xuICAgIHJldHVybiB7XG4gICAgICBub3RhdGlvbixcbiAgICAgIG5hbWU6ICdVbmRlY2lsbGlvbnMgb2YgeWVhcnMnLFxuICAgICAgY29tcGFyaXNvbjogJ1RoZSBQcm90b24gRGVjYXkgaG9yaXpvblx1MjAxNG9yZGluYXJ5IGF0b21pYyBtYXR0ZXIgbWF5IHNsb3dseSB1bndpbmQuJyxcbiAgICB9O1xuICB9XG4gIGlmIChuIDwgNzApIHtcbiAgICByZXR1cm4ge1xuICAgICAgbm90YXRpb24sXG4gICAgICBuYW1lOiAnUXVpbmRlY2lsbGlvbnMgdG8gVmlnaW50aWxsaW9ucyBvZiB5ZWFycycsXG4gICAgICBjb21wYXJpc29uOiAnQmxhY2sgaG9sZXMgcmVpZ24gYWxvbmU7IHN0YXItc2l6ZWQgYmxhY2sgaG9sZXMgZXZhcG9yYXRlIG5lYXIgMTBeNjcuJyxcbiAgICB9O1xuICB9XG4gIGlmIChuIDwgMTAwKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG5vdGF0aW9uLFxuICAgICAgbmFtZTogJ0FwcHJvYWNoaW5nIGEgR29vZ29sIHllYXJzJyxcbiAgICAgIGNvbXBhcmlzb246ICcxMF44MCBpcyB0aGUgbnVtYmVyIG9mIGF0b21zIGluIHRoZSBvYnNlcnZhYmxlIHVuaXZlcnNlOyBnaWFudCBibGFjayBob2xlcyBvdXRsYXN0IHRoYXQhJyxcbiAgICB9O1xuICB9XG4gIHJldHVybiB7XG4gICAgbm90YXRpb24sXG4gICAgbmFtZTogJ0EgR29vZ29sICgxMF4xMDApIHllYXJzICYgYmV5b25kJyxcbiAgICBjb21wYXJpc29uOiAnVGhlIHF1aWV0IERhcmsgRXJhXHUyMDE0ZXZlbiBzdXBlcm1hc3NpdmUgYmxhY2sgaG9sZXMgaGF2ZSB2YW5pc2hlZCBpbnRvIGdlbnRsZSBsaWdodC4nLFxuICB9O1xufVxuIiwgImltcG9ydCB7XG4gIEVSQVMsXG4gIE1JTEVTVE9ORVMsXG4gIE1JTl9USU1FTElORV9FWFAsXG4gIE1BWF9USU1FTElORV9FWFAsXG4gIFRVVE9SSUFMX1NURVBTLFxuICBnZXRFcmFGb3JFeHBvbmVudCxcbn0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB0eXBlIHtcbiAgQnVkZ2V0QWxsb2NhdGlvbixcbiAgR2FtZVNjcmVlbixcbiAgTWlsZXN0b25lU3BlYyxcbiAgU3ByaXRlS2V5LFxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFN0YXIge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBsYXllcjogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBodWU6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIEJ1cnN0UGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJDb250ZXh0U3RhdGUge1xuICBzY3JlZW46IEdhbWVTY3JlZW47XG4gIGNhbWVyYUV4cDogbnVtYmVyO1xuICB6b29tOiBudW1iZXI7XG4gIHRpbWU6IG51bWJlcjtcbiAgcGxhY2VkSWRzOiBTZXQ8c3RyaW5nPjtcbiAgc2VsZWN0ZWRNaWxlc3RvbmVJZDogc3RyaW5nIHwgbnVsbDtcbiAgZHJhZ1BvaW50ZXI6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IGFjdGl2ZTogYm9vbGVhbiB9O1xuICBob3ZlckV4cDogbnVtYmVyIHwgbnVsbDtcbiAgdHV0b3JpYWxTdGVwOiBudW1iZXI7XG4gIHR1dG9yaWFsVHJhbnNpdGlvbjogbnVtYmVyO1xuICBidWRnZXQ6IEJ1ZGdldEFsbG9jYXRpb247XG59XG5cbmV4cG9ydCBjbGFzcyBDb3NtaWNSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgc3RhcnM6IFN0YXJbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogQnVyc3RQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgYmFja2Ryb3BJbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzcHJpdGVzOiBQYXJ0aWFsPFJlY29yZDxTcHJpdGVLZXksIEhUTUxJbWFnZUVsZW1lbnQ+PiA9IHt9O1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLmluaXRTdGFycygpO1xuICAgIHRoaXMubG9hZEFzc2V0cygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRTdGFycygpOiB2b2lkIHtcbiAgICBjb25zdCBodWVzID0gWycjZmZmNmRiJywgJyNjZmU4ZmYnLCAnI2U0ZDRmZicsICcjZmZkNWE4JywgJyNhNmYwZmYnXTtcbiAgICB0aGlzLnN0YXJzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxOTA7IGkrKykge1xuICAgICAgY29uc3QgbGF5ZXIgPSBpIDwgOTUgPyAwIDogaSA8IDE1NSA/IDEgOiAyO1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgcjogbGF5ZXIgPT09IDAgPyAwLjggKyBNYXRoLnJhbmRvbSgpICogMC45IDogbGF5ZXIgPT09IDEgPyAxLjIgKyBNYXRoLnJhbmRvbSgpICogMS4xIDogMS43ICsgTWF0aC5yYW5kb20oKSAqIDEuNCxcbiAgICAgICAgbGF5ZXIsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGh1ZTogaHVlc1tpICUgaHVlcy5sZW5ndGhdLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQXNzZXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGJnID0gbmV3IEltYWdlKCk7XG4gICAgYmcuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb3NtaWNfYmFja2Ryb3AucG5nJztcbiAgICBiZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJhY2tkcm9wSW1nID0gYmc7XG4gICAgfTtcblxuICAgIGNvbnN0IGtleXM6IFNwcml0ZUtleVtdID0gW1xuICAgICAgJ2VhcnRoX3N1bicsXG4gICAgICAnbWlsa29tZWRhJyxcbiAgICAgICdyZWRfZHdhcmYnLFxuICAgICAgJ3doaXRlX2R3YXJmJyxcbiAgICAgICdibGFja19ob2xlJyxcbiAgICAgICdkYXJrX3Bob3RvbnMnLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBrZXkgb2Yga2V5cykge1xuICAgICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgICBpbWcuc3JjID0gYGFzc2V0cy9zcHJpdGVzLyR7a2V5fS5wbmdgO1xuICAgICAgaW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgICAgdGhpcy5zcHJpdGVzW2tleV0gPSBpbWc7XG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICB9XG5cbiAgZ2V0U2l6ZSgpOiB7IHdpZHRoOiBudW1iZXI7IGhlaWdodDogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7IHdpZHRoOiB0aGlzLndpZHRoLCBoZWlnaHQ6IHRoaXMuaGVpZ2h0IH07XG4gIH1cblxuICBnZXRUaW1lbGluZVkoKTogbnVtYmVyIHtcbiAgICAvLyBLZWVwIHRpbWVsaW5lIGNlbnRlcmVkIGNsZWFubHkgYmV0d2VlbiB0b3AgSFVEIGFuZCBib3R0b20gZG9ja1xuICAgIGlmICh0aGlzLmhlaWdodCA8IDQ2MCkge1xuICAgICAgcmV0dXJuIHRoaXMuaGVpZ2h0ICogMC40NTtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMuaGVpZ2h0ICogMC40ODtcbiAgfVxuXG4gIGdldFBpeGVsc1BlckV4cG9uZW50KHpvb206IG51bWJlcik6IG51bWJlciB7XG4gICAgLy8gQXQgem9vbSAxLjAsIH4yNCBleHBvbmVudHMgdmlzaWJsZSBhY3Jvc3MgZGVza3RvcCB3aWR0aCAob3IgfjE0IG9uIHBvcnRyYWl0IHBob25lKVxuICAgIGNvbnN0IGJhc2UgPSBNYXRoLm1heCgyMiwgdGhpcy53aWR0aCAvIDI2KTtcbiAgICByZXR1cm4gYmFzZSAqIHpvb207XG4gIH1cblxuICBleHBUb1NjcmVlblgoZXhwOiBudW1iZXIsIGNhbWVyYUV4cDogbnVtYmVyLCB6b29tOiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IHB4UGVyRXhwID0gdGhpcy5nZXRQaXhlbHNQZXJFeHBvbmVudCh6b29tKTtcbiAgICByZXR1cm4gdGhpcy53aWR0aCAqIDAuNSArIChleHAgLSBjYW1lcmFFeHApICogcHhQZXJFeHA7XG4gIH1cblxuICBzY3JlZW5YVG9FeHAoc2NyZWVuWDogbnVtYmVyLCBjYW1lcmFFeHA6IG51bWJlciwgem9vbTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBweFBlckV4cCA9IHRoaXMuZ2V0UGl4ZWxzUGVyRXhwb25lbnQoem9vbSk7XG4gICAgcmV0dXJuIGNhbWVyYUV4cCArIChzY3JlZW5YIC0gdGhpcy53aWR0aCAqIDAuNSkgLyBweFBlckV4cDtcbiAgfVxuXG4gIHNwYXduQ2VsZWJyYXRpb24oZXhwOiBudW1iZXIsIGNhbWVyYUV4cDogbnVtYmVyLCB6b29tOiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuZXhwVG9TY3JlZW5YKGV4cCwgY2FtZXJhRXhwLCB6b29tKTtcbiAgICBjb25zdCBjeSA9IHRoaXMuZ2V0VGltZWxpbmVZKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzMjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMzIgKyBNYXRoLnJhbmRvbSgpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNTUgKyBNYXRoLnJhbmRvbSgpICogMTQ1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNyArIE1hdGgucmFuZG9tKCkgKiAwLjU1LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGVQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSAwLjk2O1xuICAgICAgcC52eSAqPSAwLjk2O1xuICAgIH1cbiAgfVxuXG4gIGhpdFRlc3RQbGFjZWRNaWxlc3RvbmUoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlLFxuICApOiBNaWxlc3RvbmVTcGVjIHwgbnVsbCB7XG4gICAgY29uc3QgdHkgPSB0aGlzLmdldFRpbWVsaW5lWSgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTUlMRVNUT05FUy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgbSA9IE1JTEVTVE9ORVNbaV07XG4gICAgICBpZiAoIXN0YXRlLnBsYWNlZElkcy5oYXMobS5pZCkpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgbXggPSB0aGlzLmV4cFRvU2NyZWVuWChtLnRhcmdldEV4cCwgc3RhdGUuY2FtZXJhRXhwLCBzdGF0ZS56b29tKTtcbiAgICAgIGNvbnN0IGFib3ZlID0gaSAlIDIgPT09IDA7XG4gICAgICBjb25zdCBteSA9IHR5ICsgKGFib3ZlID8gLTg2IDogODYpO1xuICAgICAgY29uc3QgZHggPSB4IC0gbXg7XG4gICAgICBjb25zdCBkeSA9IHkgLSBteTtcbiAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8PSAzOCAqIDM4KSB7XG4gICAgICAgIHJldHVybiBtO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuICAgIGNvbnN0IGVyYSA9IGdldEVyYUZvckV4cG9uZW50KHN0YXRlLmNhbWVyYUV4cCk7XG5cbiAgICAvLyAxLiBFcmEtZ3JhZGVkIGRlZXAgY29zbWljIHNreSBncmFkaWVudFxuICAgIGNvbnN0IHNreUdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgaCk7XG4gICAgc2t5R3JhZC5hZGRDb2xvclN0b3AoMCwgZXJhLmJnVG9wKTtcbiAgICBza3lHcmFkLmFkZENvbG9yU3RvcCgwLjU1LCBlcmEuYmdCb3R0b20pO1xuICAgIHNreUdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDcwODE2Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNreUdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gMi4gU2VhbWxlc3MgdGlsZWQgcmFzdGVyIGNvc21pYyBiYWNrZHJvcCB3aXRoIGdlbnRsZSBwYXJhbGxheFxuICAgIGlmICh0aGlzLmJhY2tkcm9wSW1nKSB7XG4gICAgICBjb25zdCBhc3BlY3QgPSB0aGlzLmJhY2tkcm9wSW1nLndpZHRoIC8gdGhpcy5iYWNrZHJvcEltZy5oZWlnaHQ7XG4gICAgICBjb25zdCBkcmF3SCA9IGg7XG4gICAgICBjb25zdCBkcmF3VyA9IGRyYXdIICogYXNwZWN0O1xuICAgICAgY29uc3QgcGFyYWxsYXhPZmZzZXQgPSAoKHN0YXRlLmNhbWVyYUV4cCAqIDI4KSAlIGRyYXdXICsgZHJhd1cpICUgZHJhd1c7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgLy8gRGltIGJhY2tkcm9wIHByb2dyZXNzaXZlbHkgaW4gQmxhY2sgSG9sZSAmIERhcmsgRXJhcyBmb3IgcG9ldGljIG1vb2RcbiAgICAgIGNvbnN0IGJhY2tkcm9wQWxwaGEgPVxuICAgICAgICBlcmEuaWQgPT09ICdzdGVsbGlmZXJvdXMnXG4gICAgICAgICAgPyAwLjQ4XG4gICAgICAgICAgOiBlcmEuaWQgPT09ICdkZWdlbmVyYXRlJ1xuICAgICAgICAgICAgPyAwLjM2XG4gICAgICAgICAgICA6IGVyYS5pZCA9PT0gJ2JsYWNraG9sZSdcbiAgICAgICAgICAgICAgPyAwLjI0XG4gICAgICAgICAgICAgIDogMC4xNDtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGJhY2tkcm9wQWxwaGE7XG4gICAgICBmb3IgKGxldCB4ID0gLXBhcmFsbGF4T2Zmc2V0OyB4IDwgdzsgeCArPSBkcmF3Vykge1xuICAgICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmFja2Ryb3BJbWcsIHgsIDAsIGRyYXdXLCBkcmF3SCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDMuIFN1YnRsZSBFcmEgTmVidWxhIEF0bW9zcGhlcmljIFdhc2hcbiAgICBjb25zdCBuZWJHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdyAqIDAuNSxcbiAgICAgIHRoaXMuZ2V0VGltZWxpbmVZKCksXG4gICAgICA0MCxcbiAgICAgIHcgKiAwLjUsXG4gICAgICB0aGlzLmdldFRpbWVsaW5lWSgpLFxuICAgICAgTWF0aC5tYXgodywgaCkgKiAwLjY1LFxuICAgICk7XG4gICAgbmViR3JhZC5hZGRDb2xvclN0b3AoMCwgZXJhLm5lYnVsYVRpbnQpO1xuICAgIG5lYkdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDAsIDAsIDAsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IG5lYkdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gNC4gTXVsdGktbGF5ZXIgcGFyYWxsYXggc3RhcmZpZWxkIChkZW5zaXR5L2JyaWdodG5lc3Mgc3VidGx5IHNoaWZ0cyB3aXRoIGVyYSlcbiAgICBjb25zdCBzdGFyRGVuc2l0eUZhY3RvciA9XG4gICAgICBlcmEuaWQgPT09ICdzdGVsbGlmZXJvdXMnXG4gICAgICAgID8gMS4wXG4gICAgICAgIDogZXJhLmlkID09PSAnZGVnZW5lcmF0ZSdcbiAgICAgICAgICA/IDAuNjhcbiAgICAgICAgICA6IGVyYS5pZCA9PT0gJ2JsYWNraG9sZSdcbiAgICAgICAgICAgID8gMC40XG4gICAgICAgICAgICA6IDAuMjI7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3RhcnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChpIC8gdGhpcy5zdGFycy5sZW5ndGggPiBzdGFyRGVuc2l0eUZhY3RvcikgY29udGludWU7XG4gICAgICBjb25zdCBzID0gdGhpcy5zdGFyc1tpXTtcbiAgICAgIGNvbnN0IHNwZWVkID0gKHMubGF5ZXIgKyAxKSAqIDE0O1xuICAgICAgY29uc3Qgc3ggPSAoKChzLnggKiB3IC0gc3RhdGUuY2FtZXJhRXhwICogc3BlZWQpICUgdykgKyB3KSAlIHc7XG4gICAgICBjb25zdCBzeSA9IHMueSAqIGg7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbihzdGF0ZS50aW1lICogKDEuMiArIHMubGF5ZXIgKiAwLjUpICsgcy5waGFzZSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSB0d2lua2xlICogKGVyYS5pZCA9PT0gJ2RhcmsnID8gMC41NSA6IDAuOSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZXJhLmlkID09PSAnZGVnZW5lcmF0ZScgPyAnI2ZmZDlhOCcgOiBlcmEuaWQgPT09ICdkYXJrJyA/ICcjYjhkOGZmJyA6IHMuaHVlO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIHMuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIDUuIFJlbmRlciBzY2VuZSBtb2RlXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZW5kZXJUaXRsZUJhY2tkcm9wU2hvd2Nhc2Uoc3RhdGUpO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc2NyZWVuID09PSAndHV0b3JpYWwnKSB7XG4gICAgICB0aGlzLnJlbmRlclRpbWVsaW5lKHN0YXRlLCAwLjIyKTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTaG93Y2FzZShzdGF0ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVuZGVyVGltZWxpbmUoc3RhdGUsIDEuMCk7XG4gICAgICB0aGlzLnJlbmRlclBsYWNlZE1pbGVzdG9uZXMoc3RhdGUpO1xuICAgICAgdGhpcy5yZW5kZXJEcm9wUHJldmlldyhzdGF0ZSk7XG4gICAgfVxuXG4gICAgLy8gNi4gQ2VsZWJyYXRpb24gcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSAqICgwLjUgKyBhbHBoYSAqIDAuNSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlQmFja2Ryb3BTaG93Y2FzZShzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5oZWlnaHQgKiAwLjU7XG4gICAgY29uc3Qgb3JiaXRSID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4zNjtcblxuICAgIC8vIERlbGljYXRlIGdvbGRlbiBhc3Ryb2xhYmUgcmluZ3MgYmVoaW5kIHRpdGxlIGNhcmRcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMjA2LCAxMjAsIDAuMTYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgb3JiaXRSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTgyLCAxNDgsIDI1NSwgMC4xNCknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgOF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgb3JiaXRSICogMS4yOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgY29uc3Qgb3JiaXRTcHJpdGVzOiBTcHJpdGVLZXlbXSA9IFsnZWFydGhfc3VuJywgJ21pbGtvbWVkYScsICdyZWRfZHdhcmYnLCAnYmxhY2tfaG9sZSddO1xuICAgIG9yYml0U3ByaXRlcy5mb3JFYWNoKChrZXksIGlkeCkgPT4ge1xuICAgICAgY29uc3QgaW1nID0gdGhpcy5zcHJpdGVzW2tleV07XG4gICAgICBpZiAoIWltZykgcmV0dXJuO1xuICAgICAgY29uc3QgYW5nbGUgPSBzdGF0ZS50aW1lICogMC4xNCArIChpZHggKiBNYXRoLlBJKSAvIDI7XG4gICAgICBjb25zdCBzeCA9IGN4ICsgTWF0aC5jb3MoYW5nbGUpICogb3JiaXRSICogMS4yODtcbiAgICAgIGNvbnN0IHN5ID0gY3kgKyBNYXRoLnNpbihhbmdsZSkgKiBvcmJpdFIgKiAwLjcyO1xuICAgICAgY29uc3Qgc3ogPSA3ODtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNzI7XG4gICAgICBjdHguZHJhd0ltYWdlKGltZywgc3ggLSBzeiAvIDIsIHN5IC0gc3ogLyAyLCBzeiwgc3opO1xuICAgIH0pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsU2hvd2Nhc2Uoc3RhdGU6IFJlbmRlckNvbnRleHRTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tNYXRoLm1pbihzdGF0ZS50dXRvcmlhbFN0ZXAsIFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpXTtcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSBNYXRoLm1pbih0aGlzLmhlaWdodCAqIDAuMjksIHRoaXMuaGVpZ2h0IC0gMjgwKTtcbiAgICBjb25zdCByYWRpdXMgPSBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjE3O1xuXG4gICAgLy8gQ29uY2VudHJpYyB6b29tIHR1bm5lbCByaW5nc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gKChzdGF0ZS50aW1lICogMC4zNSArIGkgKiAwLjI1KSAlIDEpO1xuICAgICAgY29uc3QgciA9IHJhZGl1cyAqICgwLjY1ICsgcHVsc2UgKiAxLjYpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjQ1LCAyMDYsIDEyMCwgJHsoMSAtIHB1bHNlKSAqIDAuMjh9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBGZWF0dXJlZCBjZWxlc3RpYWwgc3ByaXRlIGdlbnRseSBmbG9hdGluZ1xuICAgIGNvbnN0IGltZyA9IHRoaXMuc3ByaXRlc1tzdGVwLmZvY3VzU3ByaXRlXTtcbiAgICBpZiAoaW1nKSB7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLnNpbihzdGF0ZS50aW1lICogMS44KSAqIDY7XG4gICAgICBjb25zdCBzaXplID0gTWF0aC5taW4oMTg2LCBNYXRoLm1heCgxMTAsIHJhZGl1cyAqIDEuNTUpKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSArIGJvYik7XG4gICAgICBjdHgucm90YXRlKE1hdGguc2luKHN0YXRlLnRpbWUgKiAwLjUpICogMC4wNSk7XG4gICAgICBjdHguZHJhd0ltYWdlKGltZywgLXNpemUgLyAyLCAtc2l6ZSAvIDIsIHNpemUsIHNpemUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBFeHBvbmVudCBjYWxsb3V0IGJhZGdlXG4gICAgY3R4LmZvbnQgPSAnNzAwIDE0cHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmNWNlNzgnO1xuICAgIGN0eC5maWxsVGV4dChgU0NBTEU6IDEwXiR7c3RlcC5jYW1lcmFFeHAudG9GaXhlZCgxKX0gWUVBUlNgLCBjeCwgY3kgKyByYWRpdXMgKiAwLjk4ICsgMjApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpbWVsaW5lKHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUsIGFscGhhTXVsdGlwbGllcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgdHkgPSB0aGlzLmdldFRpbWVsaW5lWSgpO1xuICAgIGNvbnN0IHB4UGVyRXhwID0gdGhpcy5nZXRQaXhlbHNQZXJFeHBvbmVudChzdGF0ZS56b29tKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGFNdWx0aXBsaWVyO1xuXG4gICAgLy8gMS4gRXJhIGJhY2tncm91bmQgYmFuZHMgYWxvbmcgdGhlIHRpbWVsaW5lIGF4aXNcbiAgICBmb3IgKGNvbnN0IGVyYSBvZiBFUkFTKSB7XG4gICAgICBjb25zdCB4MSA9IE1hdGgubWF4KC00MCwgdGhpcy5leHBUb1NjcmVlblgoZXJhLnN0YXJ0RXhwLCBzdGF0ZS5jYW1lcmFFeHAsIHN0YXRlLnpvb20pKTtcbiAgICAgIGNvbnN0IHgyID0gTWF0aC5taW4odyArIDQwLCB0aGlzLmV4cFRvU2NyZWVuWChlcmEuZW5kRXhwLCBzdGF0ZS5jYW1lcmFFeHAsIHN0YXRlLnpvb20pKTtcbiAgICAgIGlmICh4MiA8IDAgfHwgeDEgPiB3KSBjb250aW51ZTtcblxuICAgICAgY29uc3QgdW5sb2NrZWQgPSBzdGF0ZS5idWRnZXRbZXJhLmlkXSA+PSBlcmEubWluU2Vuc29ycztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB1bmxvY2tlZCA/IGVyYS5uZWJ1bGFUaW50IDogJ3JnYmEoMTgsIDE2LCAzNiwgMC40MiknO1xuICAgICAgY3R4LmZpbGxSZWN0KHgxLCB0eSAtIDI4LCBNYXRoLm1heCgwLCB4MiAtIHgxKSwgNTYpO1xuXG4gICAgICAvLyBFcmEgbmFtZSBiYW5uZXIgYWJvdmUgdGhlIHJpYmJvblxuICAgICAgY29uc3QgbGFiZWxYID0gTWF0aC5tYXgoMTAwLCBNYXRoLm1pbih3IC0gMTAwLCAoeDEgKyB4MikgKiAwLjUpKTtcbiAgICAgIGlmICh4MiAtIHgxID4gOTApIHtcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSB1bmxvY2tlZCA/IGVyYS5hY2NlbnRDb2xvciA6ICdyZ2JhKDE4NSwgMTgxLCAyMTQsIDAuNTUpJztcbiAgICAgICAgY29uc3Qgc3RhdHVzVGFnID0gdW5sb2NrZWQgPyBlcmEuc2hvcnROYW1lLnRvVXBwZXJDYXNlKCkgOiBgJHtlcmEuc2hvcnROYW1lLnRvVXBwZXJDYXNlKCl9IChMT0NLRUQpYDtcbiAgICAgICAgY3R4LmZpbGxUZXh0KHN0YXR1c1RhZywgbGFiZWxYLCB0eSAtIDM4KTtcbiAgICAgIH1cblxuICAgICAgLy8gRXJhIEJvdW5kYXJ5IEdhdGUgdmVydGljYWwgYmVhbVxuICAgICAgaWYgKGVyYS5zdGFydEV4cCA+IDgpIHtcbiAgICAgICAgY29uc3QgZ3ggPSB0aGlzLmV4cFRvU2NyZWVuWChlcmEuc3RhcnRFeHAsIHN0YXRlLmNhbWVyYUV4cCwgc3RhdGUuem9vbSk7XG4gICAgICAgIGlmIChneCA+PSAtMTAgJiYgZ3ggPD0gdyArIDEwKSB7XG4gICAgICAgICAgY29uc3QgZ2F0ZUdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoZ3gsIHR5IC0gMTQwLCBneCwgdHkgKyAxNDApO1xuICAgICAgICAgIGdhdGVHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsMjU1LDI1NSwwKScpO1xuICAgICAgICAgIGdhdGVHcmFkLmFkZENvbG9yU3RvcCgwLjUsIGVyYS5hY2NlbnRDb2xvcik7XG4gICAgICAgICAgZ2F0ZUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwyNTUsMjU1LDApJyk7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gZ2F0ZUdyYWQ7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5tb3ZlVG8oZ3gsIHR5IC0gMTQwKTtcbiAgICAgICAgICBjdHgubGluZVRvKGd4LCB0eSArIDE0MCk7XG4gICAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gRGVlcC1TY2FuIFJlc29uYW5jZSBIaW50IEF1cmEgKGlmIHNlbGVjdGVkIG1pbGVzdG9uZSdzIGVyYSBoYXMgYm9udXMgc2Vuc29ycyA+IG1pblNlbnNvcnMpXG4gICAgaWYgKHN0YXRlLnNlbGVjdGVkTWlsZXN0b25lSWQpIHtcbiAgICAgIGNvbnN0IG0gPSBNSUxFU1RPTkVTLmZpbmQoKGl0ZW0pID0+IGl0ZW0uaWQgPT09IHN0YXRlLnNlbGVjdGVkTWlsZXN0b25lSWQpO1xuICAgICAgaWYgKG0pIHtcbiAgICAgICAgY29uc3QgZXJhID0gRVJBUy5maW5kKChlKSA9PiBlLmlkID09PSBtLmVyYUlkKSE7XG4gICAgICAgIGlmIChzdGF0ZS5idWRnZXRbbS5lcmFJZF0gPiBlcmEubWluU2Vuc29ycykge1xuICAgICAgICAgIGNvbnN0IHJ4ID0gdGhpcy5leHBUb1NjcmVlblgobS50YXJnZXRFeHAsIHN0YXRlLmNhbWVyYUV4cCwgc3RhdGUuem9vbSk7XG4gICAgICAgICAgY29uc3QgcncgPSBNYXRoLm1heCgzOCwgbS50b2xlcmFuY2UgKiAyLjIgKiBweFBlckV4cCk7XG4gICAgICAgICAgY29uc3QgcHVsc2UgPSAwLjIyICsgMC4xNCAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiAzLjIpO1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxMjMsIDIyNywgMjQ2LCAke3B1bHNlfSlgO1xuICAgICAgICAgIGN0eC5maWxsUmVjdChyeCAtIHJ3ICogMC41LCB0eSAtIDI0LCBydywgNDgpO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEyMywgMjI3LCAyNDYsIDAuNyknO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICAgICAgY3R4LnN0cm9rZVJlY3QocnggLSBydyAqIDAuNSwgdHkgLSAyNCwgcncsIDQ4KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIE1haW4gR2xvd2luZyBIb3Jpem9udGFsIFRpbWVsaW5lIEF4aXNcbiAgICBjb25zdCBheGlzR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCB0eSwgdywgdHkpO1xuICAgIGF4aXNHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDUsIDIwNiwgMTIwLCAwLjI1KScpO1xuICAgIGF4aXNHcmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDI0NSwgMjA2LCAxMjAsIDAuOTIpJyk7XG4gICAgYXhpc0dyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE4MiwgMTQ4LCAyNTUsIDAuMzUpJyk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYXhpc0dyYWQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgdHkpO1xuICAgIGN0eC5saW5lVG8odywgdHkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIDQuIExvZ2FyaXRobWljIDEwXm4gVGljayBNYXJrc1xuICAgIGNvbnN0IHN0ZXAgPSBweFBlckV4cCA+PSA1MiA/IDEgOiBweFBlckV4cCA+PSAyMiA/IDIgOiBweFBlckV4cCA+PSAxMiA/IDUgOiAxMDtcbiAgICBjb25zdCBtaW5WaXNpYmxlID0gTWF0aC5tYXgoXG4gICAgICBNYXRoLmZsb29yKE1JTl9USU1FTElORV9FWFApLFxuICAgICAgTWF0aC5mbG9vcih0aGlzLnNjcmVlblhUb0V4cCgtNDAsIHN0YXRlLmNhbWVyYUV4cCwgc3RhdGUuem9vbSkpLFxuICAgICk7XG4gICAgY29uc3QgbWF4VmlzaWJsZSA9IE1hdGgubWluKFxuICAgICAgTWF0aC5jZWlsKE1BWF9USU1FTElORV9FWFApLFxuICAgICAgTWF0aC5jZWlsKHRoaXMuc2NyZWVuWFRvRXhwKHcgKyA0MCwgc3RhdGUuY2FtZXJhRXhwLCBzdGF0ZS56b29tKSksXG4gICAgKTtcblxuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBmb3IgKGxldCBuID0gbWluVmlzaWJsZTsgbiA8PSBtYXhWaXNpYmxlOyBuKyspIHtcbiAgICAgIGNvbnN0IHR4ID0gdGhpcy5leHBUb1NjcmVlblgobiwgc3RhdGUuY2FtZXJhRXhwLCBzdGF0ZS56b29tKTtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBuICUgc3RlcCA9PT0gMCB8fCBuID09PSA5IHx8IG4gPT09IDEwIHx8IG4gPT09IDEzIHx8IG4gPT09IDE0IHx8IG4gPT09IDQwIHx8IG4gPT09IDEwMDtcbiAgICAgIGNvbnN0IHRpY2tIID0gaXNNYWpvciA/IDE0IDogNjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzTWFqb3IgPyAncmdiYSgyNDUsIDIwNiwgMTIwLCAwLjg1KScgOiAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjI4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNNYWpvciA/IDEuOCA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHR4LCB0eSAtIHRpY2tIKTtcbiAgICAgIGN0eC5saW5lVG8odHgsIHR5ICsgdGlja0gpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAoaXNNYWpvcikge1xuICAgICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y0ZjFmZic7XG4gICAgICAgIGN0eC5maWxsVGV4dChgMTBeJHtufWAsIHR4LCB0eSArIDMwKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBDZW50ZXIgQXJjaGl2aXN0IEhhaXJsaW5lIEluZGljYXRvclxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMjA2LCAxMjAsIDAuMzUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh3ICogMC41LCB0eSAtIDExNSk7XG4gICAgY3R4LmxpbmVUbyh3ICogMC41LCB0eSArIDExNSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQbGFjZWRNaWxlc3RvbmVzKHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB0eSA9IHRoaXMuZ2V0VGltZWxpbmVZKCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IE1JTEVTVE9ORVMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IG0gPSBNSUxFU1RPTkVTW2ldO1xuICAgICAgaWYgKCFzdGF0ZS5wbGFjZWRJZHMuaGFzKG0uaWQpKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgbXggPSB0aGlzLmV4cFRvU2NyZWVuWChtLnRhcmdldEV4cCwgc3RhdGUuY2FtZXJhRXhwLCBzdGF0ZS56b29tKTtcbiAgICAgIGlmIChteCA8IC0xMjAgfHwgbXggPiB0aGlzLndpZHRoICsgMTIwKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgYWJvdmUgPSBpICUgMiA9PT0gMDtcbiAgICAgIGNvbnN0IG9mZnNldFkgPSB0aGlzLmhlaWdodCA8IDQ2MCA/IChhYm92ZSA/IC02MiA6IDYyKSA6IGFib3ZlID8gLTg2IDogODY7XG4gICAgICBjb25zdCBteSA9IHR5ICsgb2Zmc2V0WTtcbiAgICAgIGNvbnN0IGVyYSA9IEVSQVMuZmluZCgoZSkgPT4gZS5pZCA9PT0gbS5lcmFJZCkhO1xuXG4gICAgICAvLyBDb25uZWN0aW5nIHN0ZW1cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGVyYS5hY2NlbnRDb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhteCwgdHkpO1xuICAgICAgY3R4LmxpbmVUbyhteCwgbXkgKyAoYWJvdmUgPyAyOCA6IC0yOCkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBHbG93aW5nIG5vZGUgZG90IG9uIHRpbWVsaW5lXG4gICAgICBjdHguZmlsbFN0eWxlID0gZXJhLmFjY2VudENvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhteCwgdHksIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gQ2VsZXN0aWFsIEVtYmxlbSBIYWxvXG4gICAgICBjb25zdCBzcHJpdGVTaXplID0gdGhpcy5oZWlnaHQgPCA0NjAgPyA0OCA6IDYwO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMiwgMTUsIDM2LCAwLjg1KSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBlcmEuYWNjZW50Q29sb3I7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhteCwgbXksIHNwcml0ZVNpemUgKiAwLjU0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjb25zdCBpbWcgPSB0aGlzLnNwcml0ZXNbbS5zcHJpdGVdO1xuICAgICAgaWYgKGltZykge1xuICAgICAgICBjdHguZHJhd0ltYWdlKGltZywgbXggLSBzcHJpdGVTaXplIC8gMiwgbXkgLSBzcHJpdGVTaXplIC8gMiwgc3ByaXRlU2l6ZSwgc3ByaXRlU2l6ZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIExhYmVsIHBpbGxcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFNwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZic7XG4gICAgICBjb25zdCBsYWJlbFRleHQgPSBtLnRpdGxlO1xuICAgICAgY29uc3QgdGV4dFcgPSBNYXRoLm1pbigxODAsIGN0eC5tZWFzdXJlVGV4dChsYWJlbFRleHQpLndpZHRoICsgMTgpO1xuICAgICAgY29uc3QgcGlsbFkgPSBhYm92ZSA/IG15IC0gc3ByaXRlU2l6ZSAqIDAuNTQgLSAyNCA6IG15ICsgc3ByaXRlU2l6ZSAqIDAuNTQgKyA2O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDExLCAxNCwgMzQsIDAuOSknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ1LCAyMDYsIDEyMCwgMC40MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KG14IC0gdGV4dFcgLyAyLCBwaWxsWSwgdGV4dFcsIDIwLCA4KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmFmMCc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWxUZXh0LCBteCwgcGlsbFkgKyAxMC41LCB0ZXh0VyAtIDEwKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEcm9wUHJldmlldyhzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgaWYgKCFzdGF0ZS5zZWxlY3RlZE1pbGVzdG9uZUlkKSByZXR1cm47XG4gICAgY29uc3QgbSA9IE1JTEVTVE9ORVMuZmluZCgoaXRlbSkgPT4gaXRlbS5pZCA9PT0gc3RhdGUuc2VsZWN0ZWRNaWxlc3RvbmVJZCk7XG4gICAgaWYgKCFtKSByZXR1cm47XG5cbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB0eSA9IHRoaXMuZ2V0VGltZWxpbmVZKCk7XG4gICAgY29uc3QgdGFyZ2V0RXhwID0gc3RhdGUuaG92ZXJFeHAgPz8gc3RhdGUuY2FtZXJhRXhwO1xuICAgIGNvbnN0IHB4ID0gc3RhdGUuZHJhZ1BvaW50ZXIuYWN0aXZlXG4gICAgICA/IHN0YXRlLmRyYWdQb2ludGVyLnhcbiAgICAgIDogdGhpcy5leHBUb1NjcmVlblgodGFyZ2V0RXhwLCBzdGF0ZS5jYW1lcmFFeHAsIHN0YXRlLnpvb20pO1xuICAgIGNvbnN0IHB5ID0gc3RhdGUuZHJhZ1BvaW50ZXIuYWN0aXZlID8gc3RhdGUuZHJhZ1BvaW50ZXIueSA6IHR5O1xuICAgIGNvbnN0IHNuYXBwZWRFeHAgPSB0aGlzLnNjcmVlblhUb0V4cChweCwgc3RhdGUuY2FtZXJhRXhwLCBzdGF0ZS56b29tKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gVmVydGljYWwgZ3VpZGUgYmVhbSBvbnRvIHRoZSB0aW1lbGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMjA2LCAxMjAsIDAuNzgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc2V0TGluZURhc2goWzUsIDVdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgIGN0eC5saW5lVG8ocHgsIHR5KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIFJldGljbGUgcmluZyBvbiB0aW1lbGluZVxuICAgIGNvbnN0IHB1bHNlID0gMTAgKyBNYXRoLnNpbihzdGF0ZS50aW1lICogNikgKiAzO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZjVjZTc4JztcbiAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHB4LCB0eSwgcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBGbG9hdGluZyBwcmV2aWV3IHNwcml0ZVxuICAgIGNvbnN0IGltZyA9IHRoaXMuc3ByaXRlc1ttLnNwcml0ZV07XG4gICAgaWYgKGltZyAmJiBzdGF0ZS5kcmFnUG9pbnRlci5hY3RpdmUpIHtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuOTI7XG4gICAgICBjdHguZHJhd0ltYWdlKGltZywgcHggLSAzNCwgcHkgLSAzNCwgNjgsIDY4KTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgfVxuXG4gICAgLy8gTGl2ZSAxMF5uIGV4cG9uZW50IHJlYWRvdXQgYmFkZ2VcbiAgICBjb25zdCBiYWRnZVRleHQgPSBgRHJvcCBhdCAxMF4ke3NuYXBwZWRFeHAudG9GaXhlZCgxKX0geXJzYDtcbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY29uc3QgYncgPSBjdHgubWVhc3VyZVRleHQoYmFkZ2VUZXh0KS53aWR0aCArIDIwO1xuICAgIGNvbnN0IGJ4ID0gTWF0aC5tYXgoMTIsIE1hdGgubWluKHRoaXMud2lkdGggLSBidyAtIDEyLCBweCAtIGJ3IC8gMikpO1xuICAgIGNvbnN0IGJ5ID0gdHkgLSA2NjtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTgsIDIyLCA1MiwgMC45NSknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZjVjZTc4JztcbiAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KGJ4LCBieSwgYncsIDI2LCA4KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y1Y2U3OCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoYmFkZ2VUZXh0LCBieCArIGJ3IC8gMiwgYnkgKyAxMyk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIENPTkNFUFRTLFxuICBDT05DRVBUX0JZX0lELFxuICBFUkFTLFxuICBNSUxFU1RPTkVTLFxuICBUT1RBTF9TRU5TT1JTLFxuICBUVVRPUklBTF9TVEVQUyxcbiAgZm9ybWF0RXhwb25lbnRIdW1hbixcbiAgZ2V0RXJhRm9yRXhwb25lbnQsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgdHlwZSB7XG4gIEJ1ZGdldEFsbG9jYXRpb24sXG4gIEVyYUlkLFxuICBHYW1lU2NyZWVuLFxuICBNaWxlc3RvbmVTcGVjLFxuICBNb2RhbFR5cGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQ2FsbGJhY2tzIHtcbiAgb25TdGFydE5ldzogKCkgPT4gdm9pZDtcbiAgb25Db250aW51ZTogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbE5leHQ6ICgpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxTa2lwOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdE1pbGVzdG9uZTogKGlkOiBzdHJpbmcgfCBudWxsKSA9PiB2b2lkO1xuICBvblN0YXJ0Q2FyZERyYWc6IChpZDogc3RyaW5nLCBjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcikgPT4gdm9pZDtcbiAgb25KdW1wVG9FcmE6IChlcmFJZDogRXJhSWQpID0+IHZvaWQ7XG4gIG9uSnVtcFRvRXhwOiAoZXhwOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uWm9vbTogKGRlbHRhOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uT3Blbk1vZGFsOiAobW9kYWw6IE1vZGFsVHlwZSkgPT4gdm9pZDtcbiAgb25DbG9zZU1vZGFsOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uQWRqdXN0QnVkZ2V0OiAoZXJhSWQ6IEVyYUlkLCBkZWx0YTogbnVtYmVyKSA9PiB2b2lkO1xuICBvblJlc2V0UnVuOiAoKSA9PiB2b2lkO1xuICBvbkNsaWNrU291bmQ6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBDb3NtaWNVSSB7XG4gIHByaXZhdGUgY2I6IFVJQ2FsbGJhY2tzO1xuICBwcml2YXRlIHRpdGxlU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db250aW51ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29udGludWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvcEh1ZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtaHVkJykhO1xuICBwcml2YXRlIGh1ZEV4cG9uZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1leHBvbmVudCcpITtcbiAgcHJpdmF0ZSBodWRFcmFEb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWVyYS1kb3QnKSE7XG4gIHByaXZhdGUgaHVkRXJhTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXJhLW5hbWUnKSE7XG4gIHByaXZhdGUgaHVkUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2dyZXNzJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcblxuICBwcml2YXRlIGJ0bkNhbGMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNhbGN1bGF0b3InKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5CdWRnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJ1ZGdldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGZlZWRiYWNrQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBmZWVkYmFja1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stdGV4dCcpITtcbiAgcHJpdmF0ZSBmZWVkYmFja0Nsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBib3R0b21Eb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1kb2NrJykhO1xuICBwcml2YXRlIGVyYUp1bXBCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXJhLWp1bXAtYmFyJykhO1xuICBwcml2YXRlIGJ0blpvb21PdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXpvb20tb3V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuWm9vbUluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi16b29tLWluJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdHJheVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyYXktdGl0bGUnKSE7XG4gIHByaXZhdGUgdHJheUhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJheS1oaW50JykhO1xuICBwcml2YXRlIG1pbGVzdG9uZUNhcmRzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlsZXN0b25lLWNhcmRzJykhO1xuXG4gIHByaXZhdGUgdHV0b3JpYWxPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLXN0ZXAtdGFnJykhO1xuICBwcml2YXRlIHR1dG9yaWFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgdHV0b3JpYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJvZHknKSE7XG4gIHByaXZhdGUgYnRuVHV0b3JpYWxTa2lwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXRvcmlhbC1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0b3JpYWxOZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXRvcmlhbC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykhO1xuICBwcml2YXRlIG1vZGFsRGlhbG9nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWRpYWxvZycpITtcblxuICBwcml2YXRlIGZlZWRiYWNrVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhbGNUYWI6ICdzdGFycycgfCAnc2NhbGUnID0gJ3N0YXJzJztcbiAgcHJpdmF0ZSBjYWxjU3Rhck1hc3MgPSAwLjI7XG4gIHByaXZhdGUgY2FsY0V4cCA9IDEzLjA7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5iaW5kU3RhdGljRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVDb250cm9sQ29weSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU3RhdGljRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnROZXcoKSk7XG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Db250aW51ZSgpKTtcbiAgICB0aGlzLmJ0blR1dG9yaWFsTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25UdXRvcmlhbE5leHQoKSk7XG4gICAgdGhpcy5idG5UdXRvcmlhbFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVHV0b3JpYWxTa2lwKCkpO1xuXG4gICAgdGhpcy5idG5DYWxjLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk9wZW5Nb2RhbCgnY2FsY3VsYXRvcicpKTtcbiAgICB0aGlzLmJ0bkJ1ZGdldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuTW9kYWwoJ2J1ZGdldCcpKTtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk9wZW5Nb2RhbCgnZ2xvc3NhcnknKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG5cbiAgICB0aGlzLmJ0blpvb21Jbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25ab29tKDEuMzIpKTtcbiAgICB0aGlzLmJ0blpvb21PdXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uWm9vbSgxIC8gMS4zMikpO1xuICAgIHRoaXMuZmVlZGJhY2tDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGlkZUZlZWRiYWNrKCkpO1xuXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5tb2RhbEJhY2tkcm9wKSB7XG4gICAgICAgIHRoaXMuY2Iub25DbG9zZU1vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNvbnRyb2xDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy50cmF5SGludC50ZXh0Q29udGVudCA9IGlzVG91Y2hcbiAgICAgID8gJ1RhcCBhIGNhcmQsIHRoZW4gdGFwIHRoZSB0aW1lbGluZSB0byBwbGFjZSBpdCBcdTIwMjIgU3dpcGUgdG8gc2Nyb2xsJ1xuICAgICAgOiAnRHJhZyBhIGNhcmQgb250byB0aGUgMTBebiB0aW1lbGluZSBcdTIwMTQgb3IgY2xpY2sgYSBjYXJkLCB0aGVuIGNsaWNrIHRoZSB0aW1lbGluZSc7XG4gIH1cblxuICBzZXRIYXNTYXZlKGhhc1NhdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bkNvbnRpbnVlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFoYXNTYXZlKTtcbiAgfVxuXG4gIHNldE11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbic7XG4gIH1cblxuICBzZXRTY3JlZW4oc2NyZWVuOiBHYW1lU2NyZWVuLCB0dXRvcmlhbFN0ZXA6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLnR1dG9yaWFsT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICd0dXRvcmlhbCcpO1xuICAgIGNvbnN0IHNob3dIdWQgPSBzY3JlZW4gPT09ICdwbGF5aW5nJyB8fCBzY3JlZW4gPT09ICdnYW1lb3Zlcic7XG4gICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dIdWQpO1xuICAgIHRoaXMuYm90dG9tRG9jay5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd0h1ZCk7XG5cbiAgICBpZiAoc2NyZWVuID09PSAndHV0b3JpYWwnKSB7XG4gICAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbTWF0aC5taW4odHV0b3JpYWxTdGVwLCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKV07XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcFRhZy50ZXh0Q29udGVudCA9IHN0ZXAudGFnO1xuICAgICAgdGhpcy50dXRvcmlhbFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICAgIHRoaXMudHV0b3JpYWxCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgICAgdGhpcy5idG5UdXRvcmlhbE5leHQudGV4dENvbnRlbnQgPSBzdGVwLmN0YUxhYmVsO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZUh1ZChcbiAgICBjYW1lcmFFeHA6IG51bWJlcixcbiAgICBwbGFjZWRDb3VudDogbnVtYmVyLFxuICAgIHNjb3JlOiBudW1iZXIsXG4gICAgYnVkZ2V0OiBCdWRnZXRBbGxvY2F0aW9uLFxuICAgIG5lZWRzQnVkZ2V0SGludDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZXJhID0gZ2V0RXJhRm9yRXhwb25lbnQoY2FtZXJhRXhwKTtcbiAgICB0aGlzLmh1ZEV4cG9uZW50LnRleHRDb250ZW50ID0gYDEwXiR7Y2FtZXJhRXhwLnRvRml4ZWQoMSl9IHlyc2A7XG4gICAgdGhpcy5odWRFcmFOYW1lLnRleHRDb250ZW50ID0gZXJhLm5hbWU7XG4gICAgdGhpcy5odWRFcmFEb3Quc3R5bGUuYmFja2dyb3VuZCA9IGVyYS5hY2NlbnRDb2xvcjtcbiAgICB0aGlzLmh1ZFByb2dyZXNzLnRleHRDb250ZW50ID0gYCR7cGxhY2VkQ291bnR9IC8gJHtNSUxFU1RPTkVTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgJHtzY29yZX1gO1xuICAgIHRoaXMuYnRuQnVkZ2V0LmNsYXNzTGlzdC50b2dnbGUoJ2hpZ2hsaWdodCcsIG5lZWRzQnVkZ2V0SGludCk7XG5cbiAgICAvLyBVcGRhdGUgRXJhIEp1bXAgQnV0dG9uc1xuICAgIHRoaXMuZXJhSnVtcEJhci5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGUgb2YgRVJBUykge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSBidWRnZXRbZS5pZF0gPj0gZS5taW5TZW5zb3JzO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBlcmEtanVtcC1idG4ke2VyYS5pZCA9PT0gZS5pZCA/ICcgYWN0aXZlJyA6ICcnfSR7dW5sb2NrZWQgPyAnJyA6ICcgbG9ja2VkJ31gO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gdW5sb2NrZWQgPyBgJHtlLnNob3J0TmFtZX0gKDEwXiR7ZS5zdGFydEV4cH0pYCA6IGBcdUQ4M0RcdUREMTIgJHtlLnNob3J0TmFtZX1gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkp1bXBUb0VyYShlLmlkKSk7XG4gICAgICB0aGlzLmVyYUp1bXBCYXIuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICByZW5kZXJNaWxlc3RvbmVUcmF5KFxuICAgIHBsYWNlZElkczogU2V0PHN0cmluZz4sXG4gICAgc2VsZWN0ZWRJZDogc3RyaW5nIHwgbnVsbCxcbiAgICBidWRnZXQ6IEJ1ZGdldEFsbG9jYXRpb24sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJlbWFpbmluZyA9IE1JTEVTVE9ORVMuZmlsdGVyKChtKSA9PiAhcGxhY2VkSWRzLmhhcyhtLmlkKSk7XG4gICAgdGhpcy50cmF5VGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgcmVtYWluaW5nLmxlbmd0aCA+IDBcbiAgICAgICAgPyBgVW5jaGFydGVkIE1pbGVzdG9uZXMgKCR7cmVtYWluaW5nLmxlbmd0aH0gbGVmdClgXG4gICAgICAgIDogJ0FsbCAxMiBEZWVwLVRpbWUgTWlsZXN0b25lcyBBcmNoaXZlZCEnO1xuXG4gICAgdGhpcy5taWxlc3RvbmVDYXJkc0VsLmlubmVySFRNTCA9ICcnO1xuICAgIGlmIChyZW1haW5pbmcubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zdCBkb25lQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBkb25lQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGRvbmVCdG4uY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICAgIGRvbmVCdG4uc3R5bGUuZm9udFNpemUgPSAnMTVweCc7XG4gICAgICBkb25lQnRuLnN0eWxlLnBhZGRpbmcgPSAnOHB4IDE4cHgnO1xuICAgICAgZG9uZUJ0bi50ZXh0Q29udGVudCA9ICdWaWV3IENvbXBsZXRlZCBDb3NtaWMgQXJjaGl2ZSc7XG4gICAgICBkb25lQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk9wZW5Nb2RhbCgnY29tcGxldGUnKSk7XG4gICAgICB0aGlzLm1pbGVzdG9uZUNhcmRzRWwuYXBwZW5kQ2hpbGQoZG9uZUJ0bik7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBtIG9mIHJlbWFpbmluZykge1xuICAgICAgY29uc3QgZXJhID0gRVJBUy5maW5kKChlKSA9PiBlLmlkID09PSBtLmVyYUlkKSE7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IGJ1ZGdldFttLmVyYUlkXSA+PSBlcmEubWluU2Vuc29ycztcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYG1pbGVzdG9uZS1jYXJkJHtzZWxlY3RlZElkID09PSBtLmlkID8gJyBzZWxlY3RlZCcgOiAnJ30ke3VubG9ja2VkID8gJycgOiAnIGxvY2tlZCd9YDtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCdyb2xlJywgJ2J1dHRvbicpO1xuICAgICAgY2FyZC5zZXRBdHRyaWJ1dGUoJ3RhYmluZGV4JywgJzAnKTtcblxuICAgICAgY29uc3QgaW1nID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaW1nJyk7XG4gICAgICBpbWcuc3JjID0gYGFzc2V0cy9zcHJpdGVzLyR7bS5zcHJpdGV9LnBuZ2A7XG4gICAgICBpbWcuYWx0ID0gbS50aXRsZTtcblxuICAgICAgY29uc3QgaW5mbyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaW5mby5jbGFzc05hbWUgPSAnbWlsZXN0b25lLWNhcmQtaW5mbyc7XG5cbiAgICAgIGNvbnN0IHRpdGxlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICB0aXRsZS5jbGFzc05hbWUgPSAnbWlsZXN0b25lLWNhcmQtdGl0bGUnO1xuICAgICAgdGl0bGUudGV4dENvbnRlbnQgPSBtLnRpdGxlO1xuXG4gICAgICBjb25zdCBlcmFMYWJlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZXJhTGFiZWwuY2xhc3NOYW1lID0gJ21pbGVzdG9uZS1jYXJkLWVyYSc7XG4gICAgICBlcmFMYWJlbC5zdHlsZS5jb2xvciA9IHVubG9ja2VkID8gZXJhLmFjY2VudENvbG9yIDogJyNiOWI1ZDYnO1xuICAgICAgZXJhTGFiZWwudGV4dENvbnRlbnQgPSB1bmxvY2tlZFxuICAgICAgICA/IGVyYS5zaG9ydE5hbWVcbiAgICAgICAgOiBgQXNzaWduICR7ZXJhLm1pblNlbnNvcnN9IEJ1ZGdldCBTZW5zb3JzYDtcblxuICAgICAgaW5mby5hcHBlbmRDaGlsZCh0aXRsZSk7XG4gICAgICBpbmZvLmFwcGVuZENoaWxkKGVyYUxhYmVsKTtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoaW1nKTtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoaW5mbyk7XG5cbiAgICAgIGlmICghdW5sb2NrZWQpIHtcbiAgICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgICAgIHRoaXMuY2Iub25PcGVuTW9kYWwoJ2J1ZGdldCcpO1xuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICAgIGlmIChlLmJ1dHRvbiAhPT0gMCAmJiBlLnBvaW50ZXJUeXBlID09PSAnbW91c2UnKSByZXR1cm47XG4gICAgICAgICAgdGhpcy5jYi5vblNlbGVjdE1pbGVzdG9uZShzZWxlY3RlZElkID09PSBtLmlkID8gbnVsbCA6IG0uaWQpO1xuICAgICAgICAgIHRoaXMuY2Iub25TdGFydENhcmREcmFnKG0uaWQsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMubWlsZXN0b25lQ2FyZHNFbC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBzaG93RmVlZGJhY2sobWVzc2FnZTogc3RyaW5nLCBraW5kOiAnaGludCcgfCAnc3VjY2VzcycgPSAnaGludCcsIGR1cmF0aW9uTXMgPSA2NTAwKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja1RleHQudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ2hpbnQnLCAnc3VjY2VzcycpO1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZChraW5kKTtcbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuZmVlZGJhY2tUaW1lcik7XG4gICAgfVxuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRoaXMuaGlkZUZlZWRiYWNrKCksIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgaGlkZUZlZWRiYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmZlZWRiYWNrVGltZXIpO1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsRGlhbG9nLmlubmVySFRNTCA9ICcnO1xuICB9XG5cbiAgb3BlbkNvbmNlcHRNb2RhbChjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IG5vdGUgPSBDT05DRVBUX0JZX0lEW2NvbmNlcHRJZF07XG4gICAgaWYgKCFub3RlKSByZXR1cm47XG4gICAgdGhpcy5tb2RhbERpYWxvZy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInR1dG9yaWFsLXN0ZXAtdGFnXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjRweDtcIj5BcmNoaXZpc3QncyBGaWVsZCBOb3RlICZidWxsOyAke25vdGUuZXJhVGFnfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtub3RlLnRlcm19PC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJtb2RhbC1jbG9zZVwiIHR5cGU9XCJidXR0b25cIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj4mdGltZXM7PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxwIGNsYXNzPVwic3Rvcnktc2NpZW5jZVwiPiR7bm90ZS5wbGFpbkxhbmd1YWdlfTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdGF0LWxhYmVsXCIgc3R5bGU9XCJjb2xvcjojN2JlM2Y2O21hcmdpbi1ib3R0b206NHB4O1wiPkV2ZXJ5ZGF5IENvbXBhcmlzb248L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxNXB4O2xpbmUtaGVpZ2h0OjEuNDU7XCI+JHtub3RlLmV2ZXJ5ZGF5QW5hbG9neX08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7XCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJjb25jZXB0LW9rXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIiBzdHlsZT1cImZvbnQtc2l6ZToxNXB4O3BhZGRpbmc6MTBweCAyMnB4O1wiPkdvdCBJdCE8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxEaWFsb2cucXVlcnlTZWxlY3RvcignLm1vZGFsLWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNsb3NlTW9kYWwoKSk7XG4gICAgdGhpcy5tb2RhbERpYWxvZy5xdWVyeVNlbGVjdG9yKCcjY29uY2VwdC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1vZGFsKCkpO1xuICB9XG5cbiAgb3BlblN0b3J5TW9kYWwobWlsZXN0b25lOiBNaWxlc3RvbmVTcGVjLCBpc05ld1BsYWNlbWVudDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGVyYSA9IEVSQVMuZmluZCgoZSkgPT4gZS5pZCA9PT0gbWlsZXN0b25lLmVyYUlkKSE7XG4gICAgdGhpcy5tb2RhbERpYWxvZy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInR1dG9yaWFsLXN0ZXAtdGFnXCIgc3R5bGU9XCJjb2xvcjoke2VyYS5hY2NlbnRDb2xvcn07XCI+XG4gICAgICAgICAgICAke2lzTmV3UGxhY2VtZW50ID8gJ01pbGVzdG9uZSBBcmNoaXZlZCEgKzEwMCBwdHMnIDogJ0FyY2hpdmVkIEVudHJ5J30gJmJ1bGw7IDEwXiR7bWlsZXN0b25lLnRhcmdldEV4cC50b0ZpeGVkKDEpfSBZZWFyc1xuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHttaWxlc3RvbmUudGl0bGV9PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLXN1YnRpdGxlXCI+JHtlcmEubmFtZX0gKCR7ZXJhLnRhZ2xpbmV9KTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJtb2RhbC1jbG9zZVwiIHR5cGU9XCJidXR0b25cIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj4mdGltZXM7PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdG9yeS1oZXJvXCI+XG4gICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvJHttaWxlc3RvbmUuc3ByaXRlfS5wbmdcIiBhbHQ9XCIke21pbGVzdG9uZS50aXRsZX1cIiAvPlxuICAgICAgICA8cCBjbGFzcz1cInN0b3J5LXBvZXRpY1wiIHN0eWxlPVwibWFyZ2luOjA7XCI+XHUyMDFDJHttaWxlc3RvbmUucG9ldGljU3VtbWFyeX1cdTIwMUQ8L3A+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxwIGNsYXNzPVwic3Rvcnktc2NpZW5jZVwiPiR7bWlsZXN0b25lLnBsYWluRXhwbGFuYXRpb259PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cImNhbGMtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXN0YXQtbGFiZWxcIiBzdHlsZT1cImNvbG9yOiM3YmUzZjY7bWFyZ2luLWJvdHRvbTo0cHg7XCI+UmVhbC1Xb3JsZCBTY2llbmNlIENvbm5lY3Rpb248L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O2xpbmUtaGVpZ2h0OjEuNDU7XCI+JHttaWxlc3RvbmUucmVhbFdvcmxkTGlua308L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7XCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJzdG9yeS1va1wiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiB0eXBlPVwiYnV0dG9uXCIgc3R5bGU9XCJmb250LXNpemU6MTVweDtwYWRkaW5nOjEwcHggMjJweDtcIj5Db250aW51ZSBDaGFydGluZzwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbERpYWxvZy5xdWVyeVNlbGVjdG9yKCcubW9kYWwtY2xvc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQ2xvc2VNb2RhbCgpKTtcbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJyNzdG9yeS1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1vZGFsKCkpO1xuICB9XG5cbiAgb3BlbkNhbGN1bGF0b3JNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlckNhbGN1bGF0b3JDb250ZW50KCk7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDYWxjdWxhdG9yQ29udGVudCgpOiB2b2lkIHtcbiAgICAvLyBMaWZlc3BhbiBzY2FsaW5nOiB0ID0gMTBeMTAgKiBNXigtMi41KSB5ZWFyc1xuICAgIGNvbnN0IG1hc3MgPSB0aGlzLmNhbGNTdGFyTWFzcztcbiAgICBjb25zdCBzdW5NdWx0aXBsZSA9IE1hdGgucG93KG1hc3MsIC0yLjUpO1xuICAgIGNvbnN0IGxpZmVFeHAgPSAxMCArIE1hdGgubG9nMTAoc3VuTXVsdGlwbGUpO1xuICAgIGNvbnN0IHN0YXJDbGFzcyA9XG4gICAgICBtYXNzIDwgMC40NVxuICAgICAgICA/ICdSZWQgRHdhcmYgKFRocmlmdHkgJiBBbmNpZW50KSdcbiAgICAgICAgOiBtYXNzIDwgMC44NVxuICAgICAgICAgID8gJ09yYW5nZSBEd2FyZiAoU3RlYWR5KSdcbiAgICAgICAgICA6IG1hc3MgPCAxLjM1XG4gICAgICAgICAgICA/ICdZZWxsb3cgU3VuLWxpa2UgU3RhcidcbiAgICAgICAgICAgIDogbWFzcyA8IDVcbiAgICAgICAgICAgICAgPyAnQnJpZ2h0IFdoaXRlLUJsdWUgU3RhcidcbiAgICAgICAgICAgICAgOiAnQmx1ZSBTdXBlcmdpYW50IChMaXZlcyBGYXN0ISknO1xuICAgIGNvbnN0IHN0YXJDb2xvciA9XG4gICAgICBtYXNzIDwgMC40NVxuICAgICAgICA/ICcjZmY2YjRhJ1xuICAgICAgICA6IG1hc3MgPCAwLjg1XG4gICAgICAgICAgPyAnI2ZmYjM1YydcbiAgICAgICAgICA6IG1hc3MgPCAxLjM1XG4gICAgICAgICAgICA/ICcjZmZlMjg1J1xuICAgICAgICAgICAgOiBtYXNzIDwgNVxuICAgICAgICAgICAgICA/ICcjYzJlNGZmJ1xuICAgICAgICAgICAgICA6ICcjN2VjOGZmJztcblxuICAgIGNvbnN0IHNjYWxlSW5mbyA9IGZvcm1hdEV4cG9uZW50SHVtYW4odGhpcy5jYWxjRXhwKTtcbiAgICBjb25zdCBzY2FsZUVyYSA9IGdldEVyYUZvckV4cG9uZW50KHRoaXMuY2FsY0V4cCk7XG5cbiAgICB0aGlzLm1vZGFsRGlhbG9nLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkJlc3Bva2UgQ29zbWljIENhbGN1bGF0b3I8L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtc3VidGl0bGVcIj5Db21wYXJlIHN0YXIgbG9uZ2V2aXR5ICZhbXA7IHRyYW5zbGF0ZSBodWdlIDEwXm4gcG93ZXJzIG9mIHRlbjwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJtb2RhbC1jbG9zZVwiIHR5cGU9XCJidXR0b25cIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj4mdGltZXM7PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0YWItcm93XCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJ0YWItc3RhcnNcIiBjbGFzcz1cInRhYi1idG4ke3RoaXMuY2FsY1RhYiA9PT0gJ3N0YXJzJyA/ICcgYWN0aXZlJyA6ICcnfVwiIHR5cGU9XCJidXR0b25cIj5TdGFyIE1hc3MgdnMuIExpZmVzcGFuPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gaWQ9XCJ0YWItc2NhbGVcIiBjbGFzcz1cInRhYi1idG4ke3RoaXMuY2FsY1RhYiA9PT0gJ3NjYWxlJyA/ICcgYWN0aXZlJyA6ICcnfVwiIHR5cGU9XCJidXR0b25cIj4xMF5uIFNjYWxlIENvbnZlcnRlcjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICAke1xuICAgICAgICB0aGlzLmNhbGNUYWIgPT09ICdzdGFycydcbiAgICAgICAgICA/IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtYm94XCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47Z2FwOjEycHg7XCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdGF0LWxhYmVsXCI+U3RhciBNYXNzIChjb21wYXJlZCB0byBvdXIgU3VuID0gMS4wIE1cdTI2MDkpPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MjBweDtmb250LXdlaWdodDo3MDA7Y29sb3I6JHtzdGFyQ29sb3J9O21hcmdpbi10b3A6MnB4O1wiPiR7bWFzcy50b0ZpeGVkKDIpfSBNXHUyNjA5ICZtZGFzaDsgJHtzdGFyQ2xhc3N9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJ3aWR0aDo0NHB4O2hlaWdodDo0NHB4O2JvcmRlci1yYWRpdXM6NTAlO2JhY2tncm91bmQ6JHtzdGFyQ29sb3J9O2JveC1zaGFkb3c6MCAwIDIycHggJHtzdGFyQ29sb3J9O2ZsZXgtc2hyaW5rOjA7XCI+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGlucHV0IGlkPVwic2xpZGVyLW1hc3NcIiBjbGFzcz1cImNhbGMtc2xpZGVyXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMC4wOFwiIG1heD1cIjE1XCIgc3RlcD1cIjAuMDJcIiB2YWx1ZT1cIiR7bWFzc31cIiAvPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXJlYWRvdXQtZ3JpZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtc3RhdFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdGF0LWxhYmVsXCI+RXN0aW1hdGVkIExpZmVzcGFuPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXN0YXQtdmFsXCI+MTBeJHtsaWZlRXhwLnRvRml4ZWQoMSl9IHlyczwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdGF0XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXN0YXQtbGFiZWxcIj5Db21wYXJlZCB0byBPdXIgU3VuPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXN0YXQtdmFsXCI+JHtzdW5NdWx0aXBsZSA+PSAxID8gYCR7TWF0aC5yb3VuZChzdW5NdWx0aXBsZSkudG9Mb2NhbGVTdHJpbmcoKX1cdTAwRDcgbG9uZ2VyYCA6IGAkeyhzdW5NdWx0aXBsZSAqIDEwMCkudG9GaXhlZCgyKX0lIG9mIFN1bmB9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8cCBzdHlsZT1cIm1hcmdpbjoxMnB4IDAgMDtmb250LXNpemU6MTRweDtjb2xvcjojYjliNWQ2O2xpbmUtaGVpZ2h0OjEuNDU7XCI+XG4gICAgICAgICAgICBSdWxlIG9mIHRodW1iOiBIZWF2aWVyIHN0YXJzIGhhdmUgY3J1c2hpbmcgZ3Jhdml0eSB0aGF0IGJ1cm5zIGZ1ZWwgcmVja2xlc3NseSBmYXN0LiBUaW55IFJlZCBEd2FyZnMgKH4wLjEgTVx1MjYwOSkgc2lwIGZ1ZWwgc2xvd2x5IGFuZCBvdXRsYXN0IG91ciBTdW4gYnkgMSwwMDBcdTAwRDchXG4gICAgICAgICAgPC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjtnYXA6MTBweDtmbGV4LXdyYXA6d3JhcDtcIj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXByZXNldC1yZFwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIHR5cGU9XCJidXR0b25cIj5UcnkgUmVkIER3YXJmICgwLjEgTVx1MjYwOSk8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWp1bXAtY2FsY1wiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiB0eXBlPVwiYnV0dG9uXCIgc3R5bGU9XCJmb250LXNpemU6MTVweDtwYWRkaW5nOjlweCAxOHB4O1wiPkp1bXAgVGltZWxpbmUgdG8gMTBeJHtsaWZlRXhwLnRvRml4ZWQoMSl9PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICAgICAgIDogYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1ib3hcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdGF0LWxhYmVsXCI+Q2hvb3NlIEV4cG9uZW50IG4gaW4gMTBebiBZZWFyczwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MjRweDtmb250LXdlaWdodDo3MDA7Y29sb3I6I2Y1Y2U3ODttYXJnaW4tdG9wOjJweDtcIiBjbGFzcz1cIm1vbm9cIj4xMF4ke3RoaXMuY2FsY0V4cC50b0ZpeGVkKDEpfSB5ZWFyczwvZGl2PlxuICAgICAgICAgIDxpbnB1dCBpZD1cInNsaWRlci1leHBcIiBjbGFzcz1cImNhbGMtc2xpZGVyXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiNlwiIG1heD1cIjEwNVwiIHN0ZXA9XCIwLjVcIiB2YWx1ZT1cIiR7dGhpcy5jYWxjRXhwfVwiIC8+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtcmVhZG91dC1ncmlkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdGF0XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXN0YXQtbGFiZWxcIj5OdW1iZXIgU2NhbGU8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtc3RhdC12YWxcIiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O1wiPiR7c2NhbGVJbmZvLm5hbWV9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXN0YXRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtc3RhdC1sYWJlbFwiPkNvc21pYyBFcmE8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtc3RhdC12YWxcIiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O2NvbG9yOiR7c2NhbGVFcmEuYWNjZW50Q29sb3J9O1wiPiR7c2NhbGVFcmEubmFtZX08L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjEycHggMCAwO2ZvbnQtc2l6ZToxNXB4O2xpbmUtaGVpZ2h0OjEuNDU7XCI+JHtzY2FsZUluZm8uY29tcGFyaXNvbn08L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpmbGV4LWVuZDtcIj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWp1bXAtc2NhbGVcIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgdHlwZT1cImJ1dHRvblwiIHN0eWxlPVwiZm9udC1zaXplOjE1cHg7cGFkZGluZzo5cHggMThweDtcIj5KdW1wIFRpbWVsaW5lIHRvIDEwXiR7dGhpcy5jYWxjRXhwLnRvRml4ZWQoMSl9PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICAgfVxuICAgIGA7XG5cbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJy5tb2RhbC1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1vZGFsKCkpO1xuICAgIHRoaXMubW9kYWxEaWFsb2cucXVlcnlTZWxlY3RvcignI3RhYi1zdGFycycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICB0aGlzLmNhbGNUYWIgPSAnc3RhcnMnO1xuICAgICAgdGhpcy5yZW5kZXJDYWxjdWxhdG9yQ29udGVudCgpO1xuICAgIH0pO1xuICAgIHRoaXMubW9kYWxEaWFsb2cucXVlcnlTZWxlY3RvcignI3RhYi1zY2FsZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICB0aGlzLmNhbGNUYWIgPSAnc2NhbGUnO1xuICAgICAgdGhpcy5yZW5kZXJDYWxjdWxhdG9yQ29udGVudCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgbWFzc1NsaWRlciA9IHRoaXMubW9kYWxEaWFsb2cucXVlcnlTZWxlY3RvcignI3NsaWRlci1tYXNzJykgYXMgSFRNTElucHV0RWxlbWVudCB8IG51bGw7XG4gICAgbWFzc1NsaWRlcj8uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGNTdGFyTWFzcyA9IHBhcnNlRmxvYXQobWFzc1NsaWRlci52YWx1ZSk7XG4gICAgICB0aGlzLnJlbmRlckNhbGN1bGF0b3JDb250ZW50KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJyNidG4tcHJlc2V0LXJkJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbkNsaWNrU291bmQoKTtcbiAgICAgIHRoaXMuY2FsY1N0YXJNYXNzID0gMC4xO1xuICAgICAgdGhpcy5yZW5kZXJDYWxjdWxhdG9yQ29udGVudCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbERpYWxvZy5xdWVyeVNlbGVjdG9yKCcjYnRuLWp1bXAtY2FsYycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmNiLm9uSnVtcFRvRXhwKE1hdGgubWF4KDguNSwgTWF0aC5taW4oMTA2LCBsaWZlRXhwKSkpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgZXhwU2xpZGVyID0gdGhpcy5tb2RhbERpYWxvZy5xdWVyeVNlbGVjdG9yKCcjc2xpZGVyLWV4cCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQgfCBudWxsO1xuICAgIGV4cFNsaWRlcj8uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGNFeHAgPSBwYXJzZUZsb2F0KGV4cFNsaWRlci52YWx1ZSk7XG4gICAgICB0aGlzLnJlbmRlckNhbGN1bGF0b3JDb250ZW50KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJyNidG4tanVtcC1zY2FsZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmNiLm9uSnVtcFRvRXhwKE1hdGgubWF4KDguNSwgTWF0aC5taW4oMTA2LCB0aGlzLmNhbGNFeHApKSk7XG4gICAgfSk7XG4gIH1cblxuICBvcGVuQnVkZ2V0TW9kYWwoYnVkZ2V0OiBCdWRnZXRBbGxvY2F0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgdXNlZCA9IGJ1ZGdldC5zdGVsbGlmZXJvdXMgKyBidWRnZXQuZGVnZW5lcmF0ZSArIGJ1ZGdldC5ibGFja2hvbGUgKyBidWRnZXQuZGFyaztcbiAgICBjb25zdCBmcmVlID0gVE9UQUxfU0VOU09SUyAtIHVzZWQ7XG5cbiAgICBjb25zdCByb3dzSHRtbCA9IEVSQVMubWFwKChlcmEpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IGJ1ZGdldFtlcmEuaWRdO1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB2YWwgPj0gZXJhLm1pblNlbnNvcnM7XG4gICAgICBjb25zdCBib29zdGVkID0gdmFsID4gZXJhLm1pblNlbnNvcnM7XG4gICAgICBjb25zdCBzdGF0dXNUZXh0ID0gYm9vc3RlZFxuICAgICAgICA/ICdVbmxvY2tlZCArIERlZXAtU2NhbiBIaW50IEF1cmEhJ1xuICAgICAgICA6IHVubG9ja2VkXG4gICAgICAgICAgPyAnVW5sb2NrZWQgZm9yIEFyY2hpdmluZydcbiAgICAgICAgICA6IGBOZWVkcyAke2VyYS5taW5TZW5zb3JzfSBzZW5zb3JzIHRvIHVubG9ja2A7XG5cbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJidWRnZXQtcm93XCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZsZXg6MTttaW4td2lkdGg6MTkwcHg7XCI+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC13ZWlnaHQ6NzAwO2ZvbnQtc2l6ZToxNnB4O2NvbG9yOiR7ZXJhLmFjY2VudENvbG9yfTtcIj4ke2VyYS5uYW1lfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOiNiOWI1ZDY7XCI+JHtlcmEuc2Vuc29yTmFtZX0gJmJ1bGw7IDxzcGFuIHN0eWxlPVwiY29sb3I6JHt1bmxvY2tlZCA/ICcjNmVlN2I3JyA6ICcjZjJhNjVhJ31cIj4ke3N0YXR1c1RleHR9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJidWRnZXQtY29udHJvbHNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidWRnZXQtc3RlcC1idG5cIiBkYXRhLWVyYT1cIiR7ZXJhLmlkfVwiIGRhdGEtZGVsdGE9XCItMVwiIHR5cGU9XCJidXR0b25cIiAke3ZhbCA8PSAwID8gJ2Rpc2FibGVkJyA6ICcnfT5cdTIyMTI8L2J1dHRvbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW9ub1wiIHN0eWxlPVwibWluLXdpZHRoOjQ4cHg7dGV4dC1hbGlnbjpjZW50ZXI7Zm9udC13ZWlnaHQ6NzAwO2ZvbnQtc2l6ZToxNnB4O1wiPiR7dmFsfSAvICR7ZXJhLm1pblNlbnNvcnN9PC9zcGFuPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ1ZGdldC1zdGVwLWJ0blwiIGRhdGEtZXJhPVwiJHtlcmEuaWR9XCIgZGF0YS1kZWx0YT1cIjFcIiB0eXBlPVwiYnV0dG9uXCIgJHtmcmVlIDw9IDAgPyAnZGlzYWJsZWQnIDogJyd9Pis8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbERpYWxvZy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5FcmEgT2JzZXJ2YXRvcnkgQnVkZ2V0PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLXN1YnRpdGxlXCI+QmFsYW5jZSB5b3VyICR7VE9UQUxfU0VOU09SU30gY29zbWljIHNlbnNvcnMgYWNyb3NzIHRoZSBmb3VyIGVyYXM8L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwibW9kYWwtY2xvc2VcIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIkNsb3NlXCI+JnRpbWVzOzwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1ib3hcIiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7ZmxleC13cmFwOndyYXA7Z2FwOjEwcHg7XCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtc3RhdC1sYWJlbFwiPlVuYXNzaWduZWQgU2Vuc29ycyBBdmFpbGFibGU8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdGF0LXZhbFwiIHN0eWxlPVwiY29sb3I6JHtmcmVlID4gMCA/ICcjNmVlN2I3JyA6ICcjZjVjZTc4J307XCI+JHtmcmVlfSBvZiAke1RPVEFMX1NFTlNPUlN9IFNlbnNvcnMgRnJlZTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOiNiOWI1ZDY7bWF4LXdpZHRoOjM0MHB4O1wiPlxuICAgICAgICAgIE1lZXQgYW4gZXJhJ3MgbWluaW11bSB0byB1bmxvY2sgaXRzIG1pbGVzdG9uZSBjYXJkcy4gQXNzaWduIGV4dHJhIHNlbnNvcnMgYWJvdmUgdGhlIG1pbmltdW0gdG8gcmV2ZWFsIGdsb3dpbmcgPHN0cm9uZz5EZWVwLVNjYW4gSGludCBBdXJhczwvc3Ryb25nPiBvbiB0aGUgdGltZWxpbmUhXG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICAke3Jvd3NIdG1sfVxuICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7bWFyZ2luLXRvcDoxMnB4O1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwiYnVkZ2V0LWRvbmVcIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgdHlwZT1cImJ1dHRvblwiIHN0eWxlPVwiZm9udC1zaXplOjE1cHg7cGFkZGluZzoxMHB4IDIycHg7XCI+QXBwbHkgQWxsb2NhdGlvbjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJy5tb2RhbC1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1vZGFsKCkpO1xuICAgIHRoaXMubW9kYWxEaWFsb2cucXVlcnlTZWxlY3RvcignI2J1ZGdldC1kb25lJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNsb3NlTW9kYWwoKSk7XG5cbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuYnVkZ2V0LXN0ZXAtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGVyYUlkID0gYnRuLmRhdGFzZXQuZXJhIGFzIEVyYUlkO1xuICAgICAgICBjb25zdCBkZWx0YSA9IHBhcnNlSW50KGJ0bi5kYXRhc2V0LmRlbHRhIHx8ICcwJywgMTApO1xuICAgICAgICB0aGlzLmNiLm9uQWRqdXN0QnVkZ2V0KGVyYUlkLCBkZWx0YSk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIG9wZW5HbG9zc2FyeU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGl0ZW1zSHRtbCA9IENPTkNFUFRTLm1hcChcbiAgICAgIChjKSA9PiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2FsaWduLWl0ZW1zOmNlbnRlcjtnYXA6OHB4O1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtjLnRlcm19PC9kaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb25vXCIgc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojYjliNWQ2O1wiPiR7Yy5lcmFUYWd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1wbGFpblwiPiR7Yy5wbGFpbkxhbmd1YWdlfTwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1hbmFsb2d5XCI+QW5hbG9neTogJHtjLmV2ZXJ5ZGF5QW5hbG9neX08L3A+XG4gICAgICA8L2Rpdj5cbiAgICBgLFxuICAgICkuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsRGlhbG9nLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkFyY2hpdmlzdCdzIFBsYWluLUxhbmd1YWdlIEd1aWRlPC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLXN1YnRpdGxlXCI+QXBwcm9hY2hhYmxlIGV4cGxhbmF0aW9ucyBvZiBkZWVwLXRpbWUgY29zbW9sb2d5IGZvciBLXHUyMDEzMTIgZXhwbG9yZXJzICZhbXA7IGZhbWlsaWVzPC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1vZGFsLWNsb3NlXCIgdHlwZT1cImJ1dHRvblwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPiZ0aW1lczs8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWdyaWRcIj4ke2l0ZW1zSHRtbH08L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJy5tb2RhbC1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1vZGFsKCkpO1xuICB9XG5cbiAgb3BlbkNvbXBsZXRlTW9kYWwoc2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubW9kYWxEaWFsb2cuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1zdGVwLXRhZ1wiIHN0eWxlPVwiY29sb3I6IzZlZTdiNztcIj5Db3NtaWMgQXRsYXMgQ29tcGxldGU8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPk1hc3RlciBvZiBEZWVwIFRpbWU8L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1vZGFsLWNsb3NlXCIgdHlwZT1cImJ1dHRvblwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPiZ0aW1lczs8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJzdG9yeS1wb2V0aWNcIj5cbiAgICAgICAgXHUyMDFDRnJvbSBvdXIgd2FybSBnb2xkZW4gU3VuIHRvIHRoZSBodXNoZWQgdmlvbGV0IGh1c2ggcGFzdCAxMF4xMDAgeWVhcnMsIHlvdSBoYXZlIGNoYXJ0ZWQgYWxsIGZvdXIgZ3JhbmQgZXJhcyBvZiB0aGUgdW5pdmVyc2VcdTIwMTlzIGZ1dHVyZS5cdTIwMURcbiAgICAgIDwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXJlYWRvdXQtZ3JpZFwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToxNnB4O1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdGF0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtc3RhdC1sYWJlbFwiPk1pbGVzdG9uZXMgQ2hhcnRlZDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXN0YXQtdmFsXCI+JHtNSUxFU1RPTkVTLmxlbmd0aH0gLyAke01JTEVTVE9ORVMubGVuZ3RofTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYWxjLXN0YXQtbGFiZWxcIj5BcmNoaXZlIFNjb3JlPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtc3RhdC12YWxcIj4ke3Njb3JlfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjtnYXA6MTJweDtmbGV4LXdyYXA6d3JhcDtcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cImNvbXBsZXRlLXJlcGxheVwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIHR5cGU9XCJidXR0b25cIj5TdGFydCBGcmVzaCBBcmNoaXZlPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gaWQ9XCJjb21wbGV0ZS1leHBsb3JlXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIiBzdHlsZT1cImZvbnQtc2l6ZToxNXB4O3BhZGRpbmc6MTBweCAyMnB4O1wiPktlZXAgRXhwbG9yaW5nIFRpbWVsaW5lPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJy5tb2RhbC1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1vZGFsKCkpO1xuICAgIHRoaXMubW9kYWxEaWFsb2cucXVlcnlTZWxlY3RvcignI2NvbXBsZXRlLWV4cGxvcmUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQ2xvc2VNb2RhbCgpKTtcbiAgICB0aGlzLm1vZGFsRGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJyNjb21wbGV0ZS1yZXBsYXknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uUmVzZXRSdW4oKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBkZWxldGVTdGF0ZSxcbiAgbG9hZFN0YXRlLFxuICByZWdpc3RlckF1dG9TYXZlLFxuICBzYXZlU3RhdGUsXG59IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ29zbWljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIERFRkFVTFRfQlVER0VULFxuICBFUkFTLFxuICBFUkFfQllfSUQsXG4gIE1BWF9USU1FTElORV9FWFAsXG4gIE1JTEVTVE9ORVMsXG4gIE1JTl9USU1FTElORV9FWFAsXG4gIFRPVEFMX1NFTlNPUlMsXG4gIFRVVE9SSUFMX1NURVBTLFxuICBnZXRFcmFGb3JFeHBvbmVudCxcbn0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IENvc21pY1JlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgdHlwZSB7XG4gIEJ1ZGdldEFsbG9jYXRpb24sXG4gIEVyYUlkLFxuICBHYW1lSGFuZGxlLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTW9kYWxUeXBlLFxuICBTYXZlU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgQ29zbWljVUkgfSBmcm9tICcuL3VpJztcblxuY29uc3QgU0FWRV9LRVkgPSAnZGVlcF90aW1lX2FyY2hpdmlzdF9zYXZlX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlU3RhdGUgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHBsYWNlZElkczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIGJ1ZGdldDogeyAuLi5ERUZBVUxUX0JVREdFVCB9LFxuICBzY29yZTogMCxcbiAgdHV0b3JpYWxEb25lOiBmYWxzZSxcbiAgY2FtZXJhRXhwOiAxMC4yLFxufTtcblxuY2xhc3MgRGVlcFRpbWVHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBDb3NtaWNSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogQ29zbWljQXVkaW87XG4gIHByaXZhdGUgdWk6IENvc21pY1VJO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIHR1dG9yaWFsVHJhbnNpdGlvbiA9IDA7XG4gIHByaXZhdGUgY2FtZXJhRXhwID0gMTAuMjtcbiAgcHJpdmF0ZSB0YXJnZXRDYW1lcmFFeHAgPSAxMC4yO1xuICBwcml2YXRlIHpvb20gPSAxLjQ1O1xuICBwcml2YXRlIHRhcmdldFpvb20gPSAxLjQ1O1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcGxhY2VkSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgYnVkZ2V0OiBCdWRnZXRBbGxvY2F0aW9uID0geyAuLi5ERUZBVUxUX0JVREdFVCB9O1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSB0dXRvcmlhbERvbmUgPSBmYWxzZTtcblxuICBwcml2YXRlIHNlbGVjdGVkTWlsZXN0b25lSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFjdGl2ZU1vZGFsOiBNb2RhbFR5cGUgPSBudWxsO1xuICBwcml2YXRlIHBlbmRpbmdDb25jZXB0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFBvaW50ZXIgJiBkcmFnIHN0YXRlXG4gIHByaXZhdGUgaXNQYW5uaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgcGFuU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBwYW5TdGFydEV4cCA9IDEwLjI7XG4gIHByaXZhdGUgcGFuTW92ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnUG9pbnRlciA9IHsgeDogMCwgeTogMCwgYWN0aXZlOiBmYWxzZSB9O1xuICBwcml2YXRlIGhvdmVyRXhwOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGxhc3RGcmFtZU1zID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IENvc21pY1JlbmRlcmVyKHRoaXMuY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IENvc21pY0F1ZGlvKCk7XG4gICAgdGhpcy51aSA9IG5ldyBDb3NtaWNVSSh7XG4gICAgICBvblN0YXJ0TmV3OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZShmYWxzZSksXG4gICAgICBvbkNvbnRpbnVlOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSh0cnVlKSxcbiAgICAgIG9uVHV0b3JpYWxOZXh0OiAoKSA9PiB0aGlzLmFkdmFuY2VUdXRvcmlhbCgpLFxuICAgICAgb25UdXRvcmlhbFNraXA6ICgpID0+IHRoaXMuZmluaXNoVHV0b3JpYWwoKSxcbiAgICAgIG9uU2VsZWN0TWlsZXN0b25lOiAoaWQpID0+IHRoaXMuc2VsZWN0TWlsZXN0b25lKGlkKSxcbiAgICAgIG9uU3RhcnRDYXJkRHJhZzogKGlkLCB4LCB5KSA9PiB0aGlzLmJlZ2luQ2FyZERyYWcoaWQsIHgsIHkpLFxuICAgICAgb25KdW1wVG9FcmE6IChlcmFJZCkgPT4gdGhpcy5qdW1wVG9FcmEoZXJhSWQpLFxuICAgICAgb25KdW1wVG9FeHA6IChleHApID0+IHRoaXMuanVtcFRvRXhwb25lbnQoZXhwKSxcbiAgICAgIG9uWm9vbTogKGZhY3RvcikgPT4gdGhpcy56b29tQnkoZmFjdG9yKSxcbiAgICAgIG9uT3Blbk1vZGFsOiAobW9kYWwpID0+IHRoaXMub3Blbk1vZGFsKG1vZGFsKSxcbiAgICAgIG9uQ2xvc2VNb2RhbDogKCkgPT4gdGhpcy5jbG9zZU1vZGFsKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpLFxuICAgICAgb25BZGp1c3RCdWRnZXQ6IChlcmFJZCwgZGVsdGEpID0+IHRoaXMuYWRqdXN0QnVkZ2V0KGVyYUlkLCBkZWx0YSksXG4gICAgICBvblJlc2V0UnVuOiAoKSA9PiB0aGlzLnJlc2V0UnVuKCksXG4gICAgICBvbkNsaWNrU291bmQ6ICgpID0+IHRoaXMuYXVkaW8ucGxheUNsaWNrKCksXG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRJbnB1dHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZVN0YXRlPihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgY29uc3QgcGxhY2VkID0gQXJyYXkuaXNBcnJheShyYXcucGxhY2VkSWRzKVxuICAgICAgICAgID8gcmF3LnBsYWNlZElkcy5maWx0ZXIoKGlkKSA9PiBNSUxFU1RPTkVTLnNvbWUoKG0pID0+IG0uaWQgPT09IGlkKSlcbiAgICAgICAgICA6IFtdO1xuICAgICAgICBjb25zdCBzZWVuID0gQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKSA/IHJhdy5zZWVuQ29uY2VwdHMgOiBbXTtcbiAgICAgICAgY29uc3QgYiA9IHJhdy5idWRnZXQgJiYgdHlwZW9mIHJhdy5idWRnZXQgPT09ICdvYmplY3QnID8gcmF3LmJ1ZGdldCA6IERFRkFVTFRfQlVER0VUO1xuICAgICAgICBjb25zdCB0b3RhbCA9XG4gICAgICAgICAgKE51bWJlcihiLnN0ZWxsaWZlcm91cykgfHwgMCkgK1xuICAgICAgICAgIChOdW1iZXIoYi5kZWdlbmVyYXRlKSB8fCAwKSArXG4gICAgICAgICAgKE51bWJlcihiLmJsYWNraG9sZSkgfHwgMCkgK1xuICAgICAgICAgIChOdW1iZXIoYi5kYXJrKSB8fCAwKTtcblxuICAgICAgICB0aGlzLnBsYWNlZElkcyA9IG5ldyBTZXQocGxhY2VkKTtcbiAgICAgICAgdGhpcy5zZWVuQ29uY2VwdHMgPSBuZXcgU2V0KHNlZW4pO1xuICAgICAgICB0aGlzLmJ1ZGdldCA9XG4gICAgICAgICAgdG90YWwgPT09IFRPVEFMX1NFTlNPUlNcbiAgICAgICAgICAgID8ge1xuICAgICAgICAgICAgICAgIHN0ZWxsaWZlcm91czogTnVtYmVyKGIuc3RlbGxpZmVyb3VzKSB8fCAwLFxuICAgICAgICAgICAgICAgIGRlZ2VuZXJhdGU6IE51bWJlcihiLmRlZ2VuZXJhdGUpIHx8IDAsXG4gICAgICAgICAgICAgICAgYmxhY2tob2xlOiBOdW1iZXIoYi5ibGFja2hvbGUpIHx8IDAsXG4gICAgICAgICAgICAgICAgZGFyazogTnVtYmVyKGIuZGFyaykgfHwgMCxcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgOiB7IC4uLkRFRkFVTFRfQlVER0VUIH07XG4gICAgICAgIHRoaXMuc2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUocmF3LnNjb3JlKSA/IHJhdy5zY29yZSA6IDA7XG4gICAgICAgIHRoaXMudHV0b3JpYWxEb25lID0gQm9vbGVhbihyYXcudHV0b3JpYWxEb25lKTtcbiAgICAgICAgdGhpcy5jYW1lcmFFeHAgPSBOdW1iZXIuaXNGaW5pdGUocmF3LmNhbWVyYUV4cClcbiAgICAgICAgICA/IE1hdGgubWF4KE1JTl9USU1FTElORV9FWFAsIE1hdGgubWluKE1BWF9USU1FTElORV9FWFAsIHJhdy5jYW1lcmFFeHApKVxuICAgICAgICAgIDogMTAuMjtcbiAgICAgICAgdGhpcy50YXJnZXRDYW1lcmFFeHAgPSB0aGlzLmNhbWVyYUV4cDtcblxuICAgICAgICBpZiAodGhpcy5wbGFjZWRJZHMuc2l6ZSA+IDAgfHwgdGhpcy50dXRvcmlhbERvbmUpIHtcbiAgICAgICAgICB0aGlzLnVpLnNldEhhc1NhdmUodHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBzdG9yYWdlIGVycm9ycyBhbmQga2VlcCBkZWZhdWx0c1xuICAgIH1cblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpLCB7XG4gICAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICAgIGtleTogU0FWRV9LRVksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZVNuYXBzaG90KCk6IFNhdmVTdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBwbGFjZWRJZHM6IEFycmF5LmZyb20odGhpcy5wbGFjZWRJZHMpLFxuICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5mcm9tKHRoaXMuc2VlbkNvbmNlcHRzKSxcbiAgICAgIGJ1ZGdldDogeyAuLi50aGlzLmJ1ZGdldCB9LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICB0dXRvcmlhbERvbmU6IHRoaXMudHV0b3JpYWxEb25lLFxuICAgICAgY2FtZXJhRXhwOiBNYXRoLnJvdW5kKHRoaXMuY2FtZXJhRXhwICogMTAwKSAvIDEwMCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0Tm93KCk6IHZvaWQge1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpKTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVNb2RhbCkgcmV0dXJuO1xuXG4gICAgICAvLyBDaGVjayBpZiBjbGlja2luZyBhbiBhbHJlYWR5LXBsYWNlZCBtaWxlc3RvbmUgdG8gaW5zcGVjdCBpdHMgc3RvcnlcbiAgICAgIGNvbnN0IGhpdCA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdFBsYWNlZE1pbGVzdG9uZShlLmNsaWVudFgsIGUuY2xpZW50WSwgdGhpcy5nZXRSZW5kZXJTdGF0ZSgpKTtcbiAgICAgIGlmIChoaXQgJiYgIXRoaXMuc2VsZWN0ZWRNaWxlc3RvbmVJZCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ3N0b3J5JztcbiAgICAgICAgdGhpcy51aS5vcGVuU3RvcnlNb2RhbChoaXQsIGZhbHNlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBhIG1pbGVzdG9uZSBjYXJkIGlzIHNlbGVjdGVkICh0YXAtdG8tcGxhY2UgbW9kZSksIHRhcHBpbmcgbmVhciB0aW1lbGluZSBwbGFjZXMgaXQhXG4gICAgICBpZiAodGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkICYmICF0aGlzLmRyYWdQb2ludGVyLmFjdGl2ZSkge1xuICAgICAgICBjb25zdCB0eSA9IHRoaXMucmVuZGVyZXIuZ2V0VGltZWxpbmVZKCk7XG4gICAgICAgIGlmIChNYXRoLmFicyhlLmNsaWVudFkgLSB0eSkgPCAxMzUpIHtcbiAgICAgICAgICBjb25zdCBkcm9wRXhwID0gdGhpcy5yZW5kZXJlci5zY3JlZW5YVG9FeHAoZS5jbGllbnRYLCB0aGlzLmNhbWVyYUV4cCwgdGhpcy56b29tKTtcbiAgICAgICAgICB0aGlzLmF0dGVtcHRQbGFjZW1lbnQodGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkLCBkcm9wRXhwKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5pc1Bhbm5pbmcgPSB0cnVlO1xuICAgICAgdGhpcy5wYW5TdGFydFggPSBlLmNsaWVudFg7XG4gICAgICB0aGlzLnBhblN0YXJ0RXhwID0gdGhpcy50YXJnZXRDYW1lcmFFeHA7XG4gICAgICB0aGlzLnBhbk1vdmVkID0gZmFsc2U7XG4gICAgICB0aGlzLmNhbnZhcy5jbGFzc0xpc3QuYWRkKCdkcmFnZ2luZycpO1xuICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmU/LihlLnBvaW50ZXJJZCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgaWYgKHRoaXMuZHJhZ1BvaW50ZXIuYWN0aXZlICYmIHRoaXMuc2VsZWN0ZWRNaWxlc3RvbmVJZCkge1xuICAgICAgICB0aGlzLmRyYWdQb2ludGVyLnggPSBlLmNsaWVudFg7XG4gICAgICAgIHRoaXMuZHJhZ1BvaW50ZXIueSA9IGUuY2xpZW50WTtcbiAgICAgICAgdGhpcy5ob3ZlckV4cCA9IHRoaXMucmVuZGVyZXIuc2NyZWVuWFRvRXhwKGUuY2xpZW50WCwgdGhpcy5jYW1lcmFFeHAsIHRoaXMuem9vbSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuaXNQYW5uaW5nKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gZS5jbGllbnRYIC0gdGhpcy5wYW5TdGFydFg7XG4gICAgICAgIGlmIChNYXRoLmFicyhkeCkgPiA0KSB0aGlzLnBhbk1vdmVkID0gdHJ1ZTtcbiAgICAgICAgY29uc3QgcHhQZXJFeHAgPSB0aGlzLnJlbmRlcmVyLmdldFBpeGVsc1BlckV4cG9uZW50KHRoaXMuem9vbSk7XG4gICAgICAgIHRoaXMudGFyZ2V0Q2FtZXJhRXhwID0gdGhpcy5jbGFtcEV4cCh0aGlzLnBhblN0YXJ0RXhwIC0gZHggLyBweFBlckV4cCk7XG4gICAgICAgIHRoaXMuY2FtZXJhRXhwID0gdGhpcy50YXJnZXRDYW1lcmFFeHA7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkTWlsZXN0b25lSWQgJiYgIXRoaXMuYWN0aXZlTW9kYWwpIHtcbiAgICAgICAgdGhpcy5ob3ZlckV4cCA9IHRoaXMucmVuZGVyZXIuc2NyZWVuWFRvRXhwKGUuY2xpZW50WCwgdGhpcy5jYW1lcmFFeHAsIHRoaXMuem9vbSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmhvdmVyRXhwID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuZHJhZ1BvaW50ZXIuYWN0aXZlICYmIHRoaXMuc2VsZWN0ZWRNaWxlc3RvbmVJZCkge1xuICAgICAgICBjb25zdCB0eSA9IHRoaXMucmVuZGVyZXIuZ2V0VGltZWxpbmVZKCk7XG4gICAgICAgIGNvbnN0IGRyb3BwZWRPbkNhbnZhcyA9IGUuY2xpZW50WSA8IHdpbmRvdy5pbm5lckhlaWdodCAtIDEzNSAmJiBNYXRoLmFicyhlLmNsaWVudFkgLSB0eSkgPCAxODA7XG4gICAgICAgIGNvbnN0IGlkID0gdGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkO1xuICAgICAgICB0aGlzLmRyYWdQb2ludGVyLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICBpZiAoZHJvcHBlZE9uQ2FudmFzKSB7XG4gICAgICAgICAgY29uc3QgZHJvcEV4cCA9IHRoaXMucmVuZGVyZXIuc2NyZWVuWFRvRXhwKGUuY2xpZW50WCwgdGhpcy5jYW1lcmFFeHAsIHRoaXMuem9vbSk7XG4gICAgICAgICAgdGhpcy5hdHRlbXB0UGxhY2VtZW50KGlkLCBkcm9wRXhwKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmlzUGFubmluZykge1xuICAgICAgICB0aGlzLmlzUGFubmluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLmNhbnZhcy5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnZ2luZycpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAgICd3aGVlbCcsXG4gICAgICAoZSkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZU1vZGFsKSByZXR1cm47XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKGUuY3RybEtleSB8fCBNYXRoLmFicyhlLmRlbHRhWSkgPiBNYXRoLmFicyhlLmRlbHRhWCkgKiAxLjQpIHtcbiAgICAgICAgICBjb25zdCBmYWN0b3IgPSBlLmRlbHRhWSA8IDAgPyAxLjE0IDogMSAvIDEuMTQ7XG4gICAgICAgICAgdGhpcy56b29tQnkoZmFjdG9yLCBmYWxzZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgcHhQZXJFeHAgPSB0aGlzLnJlbmRlcmVyLmdldFBpeGVsc1BlckV4cG9uZW50KHRoaXMuem9vbSk7XG4gICAgICAgICAgdGhpcy50YXJnZXRDYW1lcmFFeHAgPSB0aGlzLmNsYW1wRXhwKHRoaXMudGFyZ2V0Q2FtZXJhRXhwICsgZS5kZWx0YVggLyBweFBlckV4cCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICB7IHBhc3NpdmU6IGZhbHNlIH0sXG4gICAgKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZShmYWxzZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ0Fycm93UmlnaHQnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwpIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICBlbHNlIHRoaXMuc2VsZWN0TWlsZXN0b25lKG51bGwpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCkgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAnRCcpIHtcbiAgICAgICAgdGhpcy50YXJnZXRDYW1lcmFFeHAgPSB0aGlzLmNsYW1wRXhwKHRoaXMudGFyZ2V0Q2FtZXJhRXhwICsgMi41IC8gdGhpcy56b29tKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICB0aGlzLnRhcmdldENhbWVyYUV4cCA9IHRoaXMuY2xhbXBFeHAodGhpcy50YXJnZXRDYW1lcmFFeHAgLSAyLjUgLyB0aGlzLnpvb20pO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJysnIHx8IGUua2V5ID09PSAnPScpIHtcbiAgICAgICAgdGhpcy56b29tQnkoMS4yNSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnLScgfHwgZS5rZXkgPT09ICdfJykge1xuICAgICAgICB0aGlzLnpvb21CeSgxIC8gMS4yNSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnYycgfHwgZS5rZXkgPT09ICdDJykge1xuICAgICAgICB0aGlzLm9wZW5Nb2RhbCgnY2FsY3VsYXRvcicpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2InIHx8IGUua2V5ID09PSAnQicpIHtcbiAgICAgICAgdGhpcy5vcGVuTW9kYWwoJ2J1ZGdldCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2cnIHx8IGUua2V5ID09PSAnRycpIHtcbiAgICAgICAgdGhpcy5vcGVuTW9kYWwoJ2dsb3NzYXJ5Jyk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICB0aGlzLnRvZ2dsZU11dGUoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY2xhbXBFeHAoZXhwOiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiBNYXRoLm1heChNSU5fVElNRUxJTkVfRVhQLCBNYXRoLm1pbihNQVhfVElNRUxJTkVfRVhQLCBleHApKTtcbiAgfVxuXG4gIHN0YXJ0R2FtZShza2lwVHV0b3JpYWwgPSBmYWxzZSk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVdob29zaCh0cnVlKTtcbiAgICB0aGlzLnVpLnNldE11dGVMYWJlbCh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgICBpZiAoc2tpcFR1dG9yaWFsIHx8IHRoaXMudHV0b3JpYWxEb25lKSB7XG4gICAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3R1dG9yaWFsJztcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1swXTtcbiAgICAgIHRoaXMudGFyZ2V0Q2FtZXJhRXhwID0gc3RlcC5jYW1lcmFFeHA7XG4gICAgICB0aGlzLnRhcmdldFpvb20gPSBzdGVwLnpvb21TY2FsZTtcbiAgICAgIHRoaXMudWkuc2V0U2NyZWVuKCd0dXRvcmlhbCcsIDApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVdob29zaCh0cnVlKTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCsrO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXTtcbiAgICB0aGlzLnRhcmdldENhbWVyYUV4cCA9IHN0ZXAuY2FtZXJhRXhwO1xuICAgIHRoaXMudGFyZ2V0Wm9vbSA9IHN0ZXAuem9vbVNjYWxlO1xuICAgIHRoaXMudWkuc2V0U2NyZWVuKCd0dXRvcmlhbCcsIHRoaXMudHV0b3JpYWxTdGVwKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbERvbmUgPSB0cnVlO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGFyZ2V0Q2FtZXJhRXhwID0gMTAuMjtcbiAgICB0aGlzLnRhcmdldFpvb20gPSAxLjQ1O1xuICAgIHRoaXMudWkuc2V0U2NyZWVuKCdwbGF5aW5nJywgdGhpcy50dXRvcmlhbFN0ZXApO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMudWkucmVuZGVyTWlsZXN0b25lVHJheSh0aGlzLnBsYWNlZElkcywgdGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkLCB0aGlzLmJ1ZGdldCk7XG4gICAgdGhpcy5wZXJzaXN0Tm93KCk7XG5cbiAgICBpZiAoIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygnbG9nYXJpdGhtaWNfc2NhbGUnKSkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdFBvcHVwKCdsb2dhcml0aG1pY19zY2FsZScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0TWlsZXN0b25lKGlkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkID0gaWQ7XG4gICAgdGhpcy5jYW52YXMuY2xhc3NMaXN0LnRvZ2dsZSgncGxhY2luZycsIEJvb2xlYW4oaWQpKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMudWkucmVuZGVyTWlsZXN0b25lVHJheSh0aGlzLnBsYWNlZElkcywgdGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkLCB0aGlzLmJ1ZGdldCk7XG4gICAgaWYgKGlkKSB7XG4gICAgICBjb25zdCBtID0gTUlMRVNUT05FUy5maW5kKChpdGVtKSA9PiBpdGVtLmlkID09PSBpZCk7XG4gICAgICBpZiAobSkge1xuICAgICAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhgQ2x1ZTogJHttLmNsdWV9YCwgJ2hpbnQnLCA4MDAwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJlZ2luQ2FyZERyYWcoaWQ6IHN0cmluZywgeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkTWlsZXN0b25lSWQgPSBpZDtcbiAgICB0aGlzLmRyYWdQb2ludGVyID0geyB4LCB5LCBhY3RpdmU6IHRydWUgfTtcbiAgICB0aGlzLmhvdmVyRXhwID0gdGhpcy5yZW5kZXJlci5zY3JlZW5YVG9FeHAoeCwgdGhpcy5jYW1lcmFFeHAsIHRoaXMuem9vbSk7XG4gIH1cblxuICBhdHRlbXB0UGxhY2VtZW50KGlkOiBzdHJpbmcsIGRyb3BFeHA6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG0gPSBNSUxFU1RPTkVTLmZpbmQoKGl0ZW0pID0+IGl0ZW0uaWQgPT09IGlkKTtcbiAgICBpZiAoIW0gfHwgdGhpcy5wbGFjZWRJZHMuaGFzKG0uaWQpKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBlcmEgPSBFUkFfQllfSURbbS5lcmFJZF07XG4gICAgY29uc3QgZGlmZiA9IGRyb3BFeHAgLSBtLnRhcmdldEV4cDtcblxuICAgIGlmIChNYXRoLmFicyhkaWZmKSA8PSBtLnRvbGVyYW5jZSkge1xuICAgICAgLy8gQWNjdXJhdGUgcGxhY2VtZW50IVxuICAgICAgdGhpcy5wbGFjZWRJZHMuYWRkKG0uaWQpO1xuICAgICAgdGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkID0gbnVsbDtcbiAgICAgIHRoaXMuY2FudmFzLmNsYXNzTGlzdC5yZW1vdmUoJ3BsYWNpbmcnKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2hpbWUoZXJhLmluZGV4KTtcbiAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25DZWxlYnJhdGlvbihtLnRhcmdldEV4cCwgdGhpcy5jYW1lcmFFeHAsIHRoaXMuem9vbSwgZXJhLmFjY2VudENvbG9yKTtcbiAgICAgIHRoaXMudGFyZ2V0Q2FtZXJhRXhwID0gbS50YXJnZXRFeHA7XG5cbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgdGhpcy51aS5yZW5kZXJNaWxlc3RvbmVUcmF5KHRoaXMucGxhY2VkSWRzLCBudWxsLCB0aGlzLmJ1ZGdldCk7XG4gICAgICB0aGlzLnBlcnNpc3ROb3coKTtcblxuICAgICAgLy8gUXVldWUgY29uY2VwdCBwb3B1cCBpZiB0aGlzIG1pbGVzdG9uZSBpbnRyb2R1Y2VzIGEgYnJhbmQtbmV3IGNvbmNlcHRcbiAgICAgIGlmIChtLmNvbmNlcHRUcmlnZ2VyICYmICF0aGlzLnNlZW5Db25jZXB0cy5oYXMobS5jb25jZXB0VHJpZ2dlcikpIHtcbiAgICAgICAgdGhpcy5wZW5kaW5nQ29uY2VwdElkID0gbS5jb25jZXB0VHJpZ2dlcjtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgaWYgU3RlbGxpZmVyb3VzIGVyYSBqdXN0IGZpbmlzaGVkIC0+IGludHJvZHVjZSBPYnNlcnZhdG9yeSBCdWRnZXQgaWYgdW5zZWVuXG4gICAgICBjb25zdCBzdGVsbGlmZXJvdXNEb25lID0gTUlMRVNUT05FUy5maWx0ZXIoKHgpID0+IHguZXJhSWQgPT09ICdzdGVsbGlmZXJvdXMnKS5ldmVyeSgoeCkgPT5cbiAgICAgICAgdGhpcy5wbGFjZWRJZHMuaGFzKHguaWQpLFxuICAgICAgKTtcbiAgICAgIGlmIChzdGVsbGlmZXJvdXNEb25lICYmICF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ29ic2VydmF0b3J5X2J1ZGdldCcpKSB7XG4gICAgICAgIHRoaXMucGVuZGluZ0NvbmNlcHRJZCA9ICdvYnNlcnZhdG9yeV9idWRnZXQnO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5wbGFjZWRJZHMuc2l6ZSA9PT0gTUlMRVNUT05FUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RmFuZmFyZSgpO1xuICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2NvbXBsZXRlJztcbiAgICAgICAgdGhpcy51aS5vcGVuQ29tcGxldGVNb2RhbCh0aGlzLnNjb3JlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnc3RvcnknO1xuICAgICAgICB0aGlzLnVpLm9wZW5TdG9yeU1vZGFsKG0sIHRydWUpO1xuICAgICAgfVxuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLy8gT2ZmLXNjYWxlIHBsYWNlbWVudDogZ2VudGxlIGVuY291cmFnaW5nIG51ZGdlICsgZGlyZWN0aW9uYWwgaGludFxuICAgIHRoaXMuYXVkaW8ucGxheU51ZGdlKCk7XG4gICAgY29uc3QgaGludCA9IGRpZmYgPCAwID8gbS5oaW50VG9vRWFybHkgOiBtLmhpbnRUb29MYXRlO1xuICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrKGBQbGFjZWQgYXQgMTBeJHtkcm9wRXhwLnRvRml4ZWQoMSl9IFx1MjAxNCAke2hpbnR9YCwgJ2hpbnQnLCA3NTAwKTtcbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJDb25jZXB0UG9wdXAoY29uY2VwdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNvbmNlcHRJZCkpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoY29uY2VwdElkKTtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2NvbmNlcHQnO1xuICAgIHRoaXMudWkub3BlbkNvbmNlcHRNb2RhbChjb25jZXB0SWQpO1xuICAgIHRoaXMucGVyc2lzdE5vdygpO1xuICB9XG5cbiAganVtcFRvRXJhKGVyYUlkOiBFcmFJZCk6IHZvaWQge1xuICAgIGNvbnN0IGVyYSA9IEVSQV9CWV9JRFtlcmFJZF07XG4gICAgaWYgKCFlcmEpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlXaG9vc2goZXJhLnN0YXJ0RXhwID49IHRoaXMuY2FtZXJhRXhwKTtcbiAgICBjb25zdCBtaWQgPVxuICAgICAgZXJhSWQgPT09ICdzdGVsbGlmZXJvdXMnXG4gICAgICAgID8gMTAuNVxuICAgICAgICA6IGVyYUlkID09PSAnZGVnZW5lcmF0ZSdcbiAgICAgICAgICA/IDI0LjBcbiAgICAgICAgICA6IGVyYUlkID09PSAnYmxhY2tob2xlJ1xuICAgICAgICAgICAgPyA2OC4wXG4gICAgICAgICAgICA6IDEwMy41O1xuICAgIHRoaXMudGFyZ2V0Q2FtZXJhRXhwID0gbWlkO1xuICAgIHRoaXMudGFyZ2V0Wm9vbSA9IGVyYUlkID09PSAnc3RlbGxpZmVyb3VzJyA/IDEuNSA6IGVyYUlkID09PSAnZGFyaycgPyAxLjMgOiAwLjcyO1xuXG4gICAgaWYgKHRoaXMuYnVkZ2V0W2VyYUlkXSA8IGVyYS5taW5TZW5zb3JzKSB7XG4gICAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhcbiAgICAgICAgYCR7ZXJhLm5hbWV9IG5lZWRzICR7ZXJhLm1pblNlbnNvcnN9IE9ic2VydmF0b3J5IFNlbnNvcnMgaW4geW91ciBCdWRnZXQgdG8gdW5sb2NrIGl0cyBtaWxlc3RvbmVzIWAsXG4gICAgICAgICdoaW50JyxcbiAgICAgICAgNjAwMCxcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmICghdGhpcy5zZWVuQ29uY2VwdHMuaGFzKGVyYS5jb25jZXB0SWQpKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0UG9wdXAoZXJhLmNvbmNlcHRJZCk7XG4gICAgfVxuICB9XG5cbiAganVtcFRvRXhwb25lbnQoZXhwOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlXaG9vc2goZXhwID49IHRoaXMuY2FtZXJhRXhwKTtcbiAgICB0aGlzLnRhcmdldENhbWVyYUV4cCA9IHRoaXMuY2xhbXBFeHAoZXhwKTtcbiAgICB0aGlzLnRhcmdldFpvb20gPSBleHAgPCAxNSA/IDEuNTUgOiAwLjk1O1xuICB9XG5cbiAgem9vbUJ5KGZhY3RvcjogbnVtYmVyLCBwbGF5U291bmQgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRab29tID0gTWF0aC5tYXgoMC4zMiwgTWF0aC5taW4oMy40LCB0aGlzLnRhcmdldFpvb20gKiBmYWN0b3IpKTtcbiAgICBpZiAocGxheVNvdW5kKSB0aGlzLmF1ZGlvLnBsYXlXaG9vc2goZmFjdG9yID4gMSk7XG4gIH1cblxuICBvcGVuTW9kYWwobW9kYWw6IE1vZGFsVHlwZSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9IG1vZGFsO1xuICAgIGlmIChtb2RhbCA9PT0gJ2NhbGN1bGF0b3InKSB7XG4gICAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoJ2Nvc21pY19jYWxjdWxhdG9yJyk7XG4gICAgICB0aGlzLnVpLm9wZW5DYWxjdWxhdG9yTW9kYWwoKTtcbiAgICB9IGVsc2UgaWYgKG1vZGFsID09PSAnYnVkZ2V0Jykge1xuICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKCdvYnNlcnZhdG9yeV9idWRnZXQnKTtcbiAgICAgIHRoaXMudWkub3BlbkJ1ZGdldE1vZGFsKHRoaXMuYnVkZ2V0KTtcbiAgICB9IGVsc2UgaWYgKG1vZGFsID09PSAnZ2xvc3NhcnknKSB7XG4gICAgICB0aGlzLnVpLm9wZW5HbG9zc2FyeU1vZGFsKCk7XG4gICAgfSBlbHNlIGlmIChtb2RhbCA9PT0gJ2NvbXBsZXRlJykge1xuICAgICAgdGhpcy51aS5vcGVuQ29tcGxldGVNb2RhbCh0aGlzLnNjb3JlKTtcbiAgICB9XG4gIH1cblxuICBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgdGhpcy51aS5jbG9zZU1vZGFsKCk7XG5cbiAgICBpZiAodGhpcy5wZW5kaW5nQ29uY2VwdElkICYmICF0aGlzLnNlZW5Db25jZXB0cy5oYXModGhpcy5wZW5kaW5nQ29uY2VwdElkKSkge1xuICAgICAgY29uc3QgbmV4dENvbmNlcHQgPSB0aGlzLnBlbmRpbmdDb25jZXB0SWQ7XG4gICAgICB0aGlzLnBlbmRpbmdDb25jZXB0SWQgPSBudWxsO1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdFBvcHVwKG5leHRDb25jZXB0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkanVzdEJ1ZGdldChlcmFJZDogRXJhSWQsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB1c2VkID1cbiAgICAgIHRoaXMuYnVkZ2V0LnN0ZWxsaWZlcm91cyArXG4gICAgICB0aGlzLmJ1ZGdldC5kZWdlbmVyYXRlICtcbiAgICAgIHRoaXMuYnVkZ2V0LmJsYWNraG9sZSArXG4gICAgICB0aGlzLmJ1ZGdldC5kYXJrO1xuICAgIGNvbnN0IG5leHRWYWwgPSB0aGlzLmJ1ZGdldFtlcmFJZF0gKyBkZWx0YTtcbiAgICBpZiAobmV4dFZhbCA8IDApIHJldHVybjtcbiAgICBpZiAoZGVsdGEgPiAwICYmIHVzZWQgPj0gVE9UQUxfU0VOU09SUykgcmV0dXJuO1xuXG4gICAgdGhpcy5idWRnZXRbZXJhSWRdID0gbmV4dFZhbDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMudWkub3BlbkJ1ZGdldE1vZGFsKHRoaXMuYnVkZ2V0KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB0aGlzLnVpLnJlbmRlck1pbGVzdG9uZVRyYXkodGhpcy5wbGFjZWRJZHMsIHRoaXMuc2VsZWN0ZWRNaWxlc3RvbmVJZCwgdGhpcy5idWRnZXQpO1xuICAgIHRoaXMucGVyc2lzdE5vdygpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy51aS5zZXRNdXRlTGFiZWwobXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyByZXNldFJ1bigpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLnBsYWNlZElkcy5jbGVhcigpO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmNsZWFyKCk7XG4gICAgdGhpcy5idWRnZXQgPSB7IC4uLkRFRkFVTFRfQlVER0VUIH07XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkID0gbnVsbDtcbiAgICB0aGlzLmNhbWVyYUV4cCA9IDEwLjI7XG4gICAgdGhpcy50YXJnZXRDYW1lcmFFeHAgPSAxMC4yO1xuICAgIHRoaXMuem9vbSA9IDEuNDU7XG4gICAgdGhpcy50YXJnZXRab29tID0gMS40NTtcbiAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICBhd2FpdCBkZWxldGVTdGF0ZShTQVZFX0tFWSk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy51aS5yZW5kZXJNaWxlc3RvbmVUcmF5KHRoaXMucGxhY2VkSWRzLCBudWxsLCB0aGlzLmJ1ZGdldCk7XG4gICAgdGhpcy51aS5zaG93RmVlZGJhY2soJ0ZyZXNoIENvc21pYyBBcmNoaXZlIHN0YXJ0ZWQhIFJlYWR5IHRvIGNoYXJ0IGRlZXAgdGltZS4nLCAnc3VjY2VzcycsIDQ1MDApO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGVyYSA9IGdldEVyYUZvckV4cG9uZW50KHRoaXMuY2FtZXJhRXhwKTtcbiAgICB0aGlzLmF1ZGlvLnNldEVyYU1vb2QoZXJhLmlkKTtcblxuICAgIC8vIEhpZ2hsaWdodCBidWRnZXQgYnV0dG9uIGlmIGFueSByZW1haW5pbmcgdW5wbGFjZWQgbWlsZXN0b25lcyBhcmUgbG9ja2VkXG4gICAgY29uc3QgaGFzTG9ja2VkUmVtYWluaW5nID0gTUlMRVNUT05FUy5zb21lKFxuICAgICAgKG0pID0+ICF0aGlzLnBsYWNlZElkcy5oYXMobS5pZCkgJiYgdGhpcy5idWRnZXRbbS5lcmFJZF0gPCBFUkFfQllfSURbbS5lcmFJZF0ubWluU2Vuc29ycyxcbiAgICApO1xuICAgIGNvbnN0IGhhc1VubG9ja2VkUmVtYWluaW5nID0gTUlMRVNUT05FUy5zb21lKFxuICAgICAgKG0pID0+ICF0aGlzLnBsYWNlZElkcy5oYXMobS5pZCkgJiYgdGhpcy5idWRnZXRbbS5lcmFJZF0gPj0gRVJBX0JZX0lEW20uZXJhSWRdLm1pblNlbnNvcnMsXG4gICAgKTtcblxuICAgIHRoaXMudWkudXBkYXRlSHVkKFxuICAgICAgdGhpcy5jYW1lcmFFeHAsXG4gICAgICB0aGlzLnBsYWNlZElkcy5zaXplLFxuICAgICAgdGhpcy5zY29yZSxcbiAgICAgIHRoaXMuYnVkZ2V0LFxuICAgICAgaGFzTG9ja2VkUmVtYWluaW5nICYmICFoYXNVbmxvY2tlZFJlbWFpbmluZyxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRSZW5kZXJTdGF0ZSgpIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIGNhbWVyYUV4cDogdGhpcy5jYW1lcmFFeHAsXG4gICAgICB6b29tOiB0aGlzLnpvb20sXG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgICBwbGFjZWRJZHM6IHRoaXMucGxhY2VkSWRzLFxuICAgICAgc2VsZWN0ZWRNaWxlc3RvbmVJZDogdGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkLFxuICAgICAgZHJhZ1BvaW50ZXI6IHRoaXMuZHJhZ1BvaW50ZXIsXG4gICAgICBob3ZlckV4cDogdGhpcy5ob3ZlckV4cCxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICB0dXRvcmlhbFRyYW5zaXRpb246IHRoaXMudHV0b3JpYWxUcmFuc2l0aW9uLFxuICAgICAgYnVkZ2V0OiB0aGlzLmJ1ZGdldCxcbiAgICB9O1xuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4wOCwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gU21vb3RoIGNhbWVyYSAmIHpvb20gaW50ZXJwb2xhdGlvblxuICAgIGNvbnN0IHByZXZFeHAgPSB0aGlzLmNhbWVyYUV4cDtcbiAgICBjb25zdCBsZXJwUmF0ZSA9IE1hdGgubWluKDEsIGNsYW1wZWREdCAqIDguNSk7XG4gICAgdGhpcy5jYW1lcmFFeHAgKz0gKHRoaXMudGFyZ2V0Q2FtZXJhRXhwIC0gdGhpcy5jYW1lcmFFeHApICogbGVycFJhdGU7XG4gICAgdGhpcy56b29tICs9ICh0aGlzLnRhcmdldFpvb20gLSB0aGlzLnpvb20pICogbGVycFJhdGU7XG5cbiAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZVBhcnRpY2xlcyhjbGFtcGVkRHQpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgTWF0aC5hYnModGhpcy5jYW1lcmFFeHAgLSBwcmV2RXhwKSA+IDAuMDEpIHtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuZ2V0UmVuZGVyU3RhdGUoKSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSAobm93IC0gdGhpcy5sYXN0RnJhbWVNcykgLyAxMDAwO1xuICAgICAgdGhpcy5sYXN0RnJhbWVNcyA9IG5vdztcbiAgICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgZXJhID0gZ2V0RXJhRm9yRXhwb25lbnQodGhpcy5jYW1lcmFFeHApO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBwbGFjZWRDb3VudDogdGhpcy5wbGFjZWRJZHMuc2l6ZSxcbiAgICAgIHRvdGFsTWlsZXN0b25lczogTUlMRVNUT05FUy5sZW5ndGgsXG4gICAgICBjdXJyZW50RXhwb25lbnQ6IE1hdGgucm91bmQodGhpcy5jYW1lcmFFeHAgKiAxMDApIC8gMTAwLFxuICAgICAgY3VycmVudEVyYTogZXJhLmlkLFxuICAgICAgem9vbTogTWF0aC5yb3VuZCh0aGlzLnpvb20gKiAxMDApIC8gMTAwLFxuICAgICAgYWN0aXZlTW9kYWw6IHRoaXMuYWN0aXZlTW9kYWwsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgc2VsZWN0ZWRNaWxlc3RvbmVJZDogdGhpcy5zZWxlY3RlZE1pbGVzdG9uZUlkLFxuICAgICAgYnVkZ2V0OiB7IC4uLnRoaXMuYnVkZ2V0IH0sXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuY2FtZXJhRXhwICogMTAwKSAvIDEwMCxcbiAgICAgICAgeTogMCxcbiAgICAgICAgZXhwb25lbnQ6IE1hdGgucm91bmQodGhpcy5jYW1lcmFFeHAgKiAxMDApIC8gMTAwLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBnYW1lSW5zdGFuY2UuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lOiAoc2tpcFR1dG9yaWFsID0gZmFsc2UpID0+IHRoaXMuc3RhcnRHYW1lKHNraXBUdXRvcmlhbCksXG4gICAgICBqdW1wVG9FeHBvbmVudDogKGV4cDogbnVtYmVyKSA9PiB7XG4gICAgICAgIHRoaXMuY2FtZXJhRXhwID0gdGhpcy5jbGFtcEV4cChleHApO1xuICAgICAgICB0aGlzLnRhcmdldENhbWVyYUV4cCA9IHRoaXMuY2FtZXJhRXhwO1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5nZXRSZW5kZXJTdGF0ZSgpKTtcbiAgICAgIH0sXG4gICAgICBvcGVuTW9kYWw6IChtb2RhbDogTW9kYWxUeXBlKSA9PiB0aGlzLm9wZW5Nb2RhbChtb2RhbCksXG4gICAgICBwbGFjZU1pbGVzdG9uZUZvclRlc3Q6IChpZDogc3RyaW5nLCBleHA6IG51bWJlcikgPT4gdGhpcy5hdHRlbXB0UGxhY2VtZW50KGlkLCBleHApLFxuICAgIH07XG4gICAgY29uc3QgZ2FtZUluc3RhbmNlID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcHJvbWlzZSByZWplY3RzXG4gICAgfVxuICB9XG4gIG5ldyBEZWVwVGltZUdhbWUoKTtcbn1cblxudm9pZCBib290KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtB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
