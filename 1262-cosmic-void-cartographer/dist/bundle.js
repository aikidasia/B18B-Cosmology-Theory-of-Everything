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

  // src/audio.ts
  var ObservatoryAudio = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    lastScrubTime = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.65,
        muteStorageKey: "cosmic_void_cartographer_mute"
      });
      this.audio.load({ cosmos: "assets/audio/ambient_cosmos.mp3" }).then((res) => {
        this.bgmLoaded = res.loaded.includes("cosmos");
        if (this.bgmLoaded && this.bgmStarted && !this.audio.isMuted()) {
          this.audio.playBgm("cosmos", { loop: true, volume: 0.42, fadeMs: 900 });
        }
      }).catch(() => {
        this.bgmLoaded = false;
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      this.bgmStarted = true;
      if (this.bgmLoaded) {
        this.audio.playBgm("cosmos", { loop: true, volume: 0.42, fadeMs: 1200 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmLoaded && this.bgmStarted) {
        this.audio.playBgm("cosmos", { loop: true, volume: 0.42, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    getBus() {
      if (this.audio.isMuted()) return null;
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || ctx.state === "suspended") return null;
      return { ctx, out };
    }
    playPing(freq = 660) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.14);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.25);
    }
    playSpectroScan() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + idx * 0.045;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.18);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.19);
      });
    }
    playFilamentLock() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        const t = now + idx * 0.05;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.36);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }
    playVoidScanTick(radiusMly) {
      const bus = this.getBus();
      if (!bus) return;
      const nowMs = performance.now();
      if (nowMs - this.lastScrubTime < 90) return;
      this.lastScrubTime = nowMs;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const baseFreq = Math.max(130, 310 - radiusMly * 0.75);
      osc.frequency.setValueAtTime(baseFreq, now);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.12);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.13);
    }
    playVoidDiscovered() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [220, 329.63, 440, 659.25, 880];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx < 2 ? "sine" : "triangle";
        const t = now + idx * 0.06;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.13, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.75);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.78);
      });
    }
    playSliceScrub() {
      const bus = this.getBus();
      if (!bus) return;
      const nowMs = performance.now();
      if (nowMs - this.lastScrubTime < 55) return;
      this.lastScrubTime = nowMs;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.04);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.045);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.05);
    }
    playError() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      [180, 145].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        const t = now + idx * 0.09;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.07, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.11);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    }
    playSectorComplete() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [293.66, 440, 587.33, 739.99, 880, 1174.66];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + idx * 0.075;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.85);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.88);
      });
    }
  };

  // src/data/education.ts
  var GLOSSARY_TERMS = [
    {
      term: "Cosmic Web",
      definition: "The gigantic 3D sponge-like pattern of matter across the universe, made of bright galaxy threads (filaments) wrapped around vast dark empty bubbles (voids).",
      analogy: "Think of soap foam in a sink: galaxies sit along the glowing soap walls, while the air inside each bubble is a Cosmic Void."
    },
    {
      term: "Cosmic Void",
      definition: "An enormous region of space\u2014often 100 to 350+ million light-years wide\u2014that contains very few galaxies compared to the rest of the universe.",
      analogy: "Imagine an ocean where almost all the cities sit on thin rings of islands, leaving gigantic empty stretches of dark water in between."
    },
    {
      term: "Bo\xF6tes Void",
      definition: "One of the largest known Cosmic Voids, roughly 330 million light-years across and 700 million light-years away. Only about 60 galaxies have been found inside it where ~2,000 would normally exist.",
      analogy: "If our Milky Way were in the center of the Bo\xF6tes Void, humans would not have known other galaxies existed until the 1960s!"
    },
    {
      term: "Galaxy Filament",
      definition: "A long, luminous bridge of galaxies and dark matter pulled together by gravity, connecting giant galaxy clusters across hundreds of millions of light-years.",
      analogy: "Like cosmic highways of starlight linking huge metropolitan galaxy clusters together."
    },
    {
      term: "Redshift (z)",
      definition: "The stretching of light waves toward the red end of the rainbow as space expands. Farther galaxies are moving away faster and have a higher redshift (z).",
      analogy: "Like an ambulance siren sounding lower in pitch as it drives away from you\u2014except with light waves instead of sound!"
    },
    {
      term: "Light-Year (Mly)",
      definition: "The distance light travels in one Earth year (~9.5 trillion km). Astronomers use Mly (Million Light-Years) to measure the Cosmic Web.",
      analogy: "Light circles Earth 7.5 times in one second\u2014yet it takes 330 MILLION years just to cross the Bo\xF6tes Void!"
    },
    {
      term: "Sloan Great Wall",
      definition: "A colossal sheet-like wall of galaxy superclusters stretching ~1.38 billion light-years across\u2014one of the largest structures ever mapped in the universe.",
      analogy: "A skyscraper-sized mountain ridge of galaxies standing right next to deep, empty cosmic valleys."
    },
    {
      term: "Dark Energy",
      definition: "A mysterious energy woven into empty space that makes the universe expand faster and faster over time, stretching Cosmic Voids even wider and emptier.",
      analogy: "Gravity tries to pull galaxies together like magnets, while Dark Energy gently inflates the empty space inside voids like a rising loaf of bread."
    },
    {
      term: "Spectrograph",
      definition: "A scientific instrument attached to a telescope that splits galaxy light into a rainbow spectrum so astronomers can measure Redshift and calculate 3D distance.",
      analogy: "A high-precision cosmic prism that acts like a space radar gun for galaxies."
    },
    {
      term: "Underdensity",
      definition: "How empty a region of space is compared to the cosmic average. A void with 90% underdensity has only one-tenth the normal number of galaxies.",
      analogy: "A nearly empty theater with 9 out of 10 seats vacant."
    }
  ];
  var CONCEPT_WIZARDS = {
    wizard_welcome: {
      id: "wizard_welcome",
      badge: "Mission Briefing \xB7 Sector 1",
      pages: [
        {
          heading: "Welcome to the Cosmic Sponge",
          body: "When astronomers zoom out hundreds of millions of light-years, galaxies are not scattered evenly. Gravity pulls them into glowing violet threads called Filaments, wrapped around giant pitch-black bubbles called Cosmic Voids.",
          analogy: "Imagine looking at a glowing kitchen sponge in the dark: galaxies live on the sponge walls, and the hollow holes inside are Cosmic Voids.",
          diagram: "radar"
        },
        {
          heading: "Your 3D Redshift Radar",
          body: "Real sky surveys map space in 3D depth slices using Redshift (z). As you scrub the Redshift Slider at the bottom, you slice deeper into the universe in Million Light-Years (Mly)\u2014revealing different filaments and hidden voids at each depth!",
          analogy: "Just like scrolling through MRI scan layers to see inside a 3D object, scrubbing Redshift lets you explore the 3D universe layer by layer.",
          diagram: "redshift"
        }
      ]
    },
    wizard_filament: {
      id: "wizard_filament",
      badge: "Cartography Tool \xB7 Filaments",
      pages: [
        {
          heading: "Tracing Cosmic Filaments",
          body: "Galaxies gather in dense hubs called Clusters (marked with pulsing cyan-violet rings). Between clusters, gravity draws long bridges of galaxies called Filaments. Drag from one anchor cluster to another\u2014or tap two anchors\u2014to trace each bridge.",
          analogy: "Think of glowing spiderweb strands connecting bright dewdrops in the night.",
          diagram: "filament"
        }
      ]
    },
    wizard_bootes: {
      id: "wizard_bootes",
      badge: "Deep Space Discovery \xB7 Bo\xF6tes Void",
      pages: [
        {
          heading: "Scanning the Emptiest Places in Existence",
          body: "With the Void Scanner tool, press and drag outward inside a pitch-black empty pocket of space. Your probe measures the bubble diameter in Mly and its Underdensity (% emptiness). If too many galaxies sit inside, the region is too dense to be a void!",
          analogy: "Bo\xF6tes Void is ~330 million light-years wide. If Earth lived in its center, we wouldn\u2019t have discovered other galaxies existed until the 1960s!",
          diagram: "void"
        }
      ]
    },
    wizard_sloan: {
      id: "wizard_sloan",
      badge: "Mission Briefing \xB7 Sector 2",
      pages: [
        {
          heading: "The Sloan Great Wall",
          body: "Welcome to Sector 2! At ~1,000 Mly depth lies one of the largest structures ever mapped: a massive arc of galaxy superclusters inspired by the Sloan Great Wall, stretching over a billion light-years across.",
          analogy: "Where gravity wins the cosmic tug-of-war, galaxies pile up into gigantic glowing mountain walls\u2014leaving deep dark voids right beside them.",
          diagram: "wall"
        }
      ]
    },
    wizard_dark_energy: {
      id: "wizard_dark_energy",
      badge: "Mission Briefing \xB7 Sector 3",
      pages: [
        {
          heading: "Gravity vs. Dark Energy",
          body: 'In this deep-redshift survey, you can toggle "+5 Gyr Expansion" to see the universe\u2019s future. Gravity pulls galaxies tighter onto filaments, while Dark Energy stretches empty space\u2014making Cosmic Voids grow even wider and lonelier over billions of years.',
          analogy: "Picture raisins in rising bread dough: as the dough (space) expands, the empty bubbles grow bigger and push galaxy walls farther apart.",
          diagram: "dark_energy"
        }
      ]
    }
  };
  var TUTORIAL_STEPS = [
    {
      step: 1,
      text: "<strong>Spectrograph:</strong> Tap any glowing galaxy on the radar to measure its Redshift (z) and 3D distance."
    },
    {
      step: 2,
      text: "<strong>3D Depth Slice:</strong> Drag the Redshift Slider toward <strong>~700 Mly</strong> to slice right through the center of the Bo\xF6tes Void."
    },
    {
      step: 3,
      text: "<strong>Trace a Filament:</strong> Select <strong>Filament</strong> (2), then drag between two pulsing anchor clusters (or tap both) to map a bridge."
    },
    {
      step: 4,
      text: "<strong>Scan the Bo\xF6tes Void:</strong> Select <strong>Void Scan</strong> (3), then press &amp; drag outward inside the giant dark center to measure the void!"
    }
  ];
  function renderWizardDiagramSvg(kind) {
    switch (kind) {
      case "radar":
        return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <circle cx="180" cy="50" r="42" fill="none" stroke="#6d48b8" stroke-opacity="0.45" stroke-dasharray="3 3"/>
        <circle cx="180" cy="50" r="24" fill="#06050B" stroke="#57E8FF" stroke-opacity="0.6" stroke-dasharray="4 3"/>
        <path d="M90 68 Q135 20 180 18 Q230 18 272 64 Q225 88 180 86 Q130 85 90 68 Z" fill="none" stroke="#C586FF" stroke-width="2.5"/>
        <circle cx="105" cy="52" r="4" fill="#57E8FF"/><circle cx="180" cy="18" r="4.5" fill="#F0B5FF"/>
        <circle cx="255" cy="50" r="4" fill="#57E8FF"/><circle cx="180" cy="86" r="4" fill="#C586FF"/>
        <text x="180" y="54" fill="#57E8FF" font-size="10" font-family="Space Mono, monospace" text-anchor="middle">COSMIC VOID</text>
        <text x="295" y="34" fill="#D9B8FF" font-size="9" font-family="Space Mono, monospace">FILAMENTS</text>
      </svg>`;
      case "redshift":
        return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="rsGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#57E8FF"/>
            <stop offset="50%" stop-color="#C586FF"/>
            <stop offset="100%" stop-color="#FF5E7E"/>
          </linearGradient>
        </defs>
        <path d="M24 50 Q32 25 40 50 T56 50 T72 50 T92 50 T118 50 T152 50 T196 50 T254 50 T330 50" fill="none" stroke="url(#rsGrad)" stroke-width="3"/>
        <text x="24" y="84" fill="#57E8FF" font-size="9.5" font-family="Space Mono, monospace">NEAR (Low z)</text>
        <text x="240" y="84" fill="#FF6B8A" font-size="9.5" font-family="Space Mono, monospace">FAR (High Redshift z)</text>
      </svg>`;
      case "filament":
        return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <line x1="80" y1="52" x2="280" y2="48" stroke="#C586FF" stroke-width="5" stroke-opacity="0.35"/>
        <line x1="80" y1="52" x2="280" y2="48" stroke="#57E8FF" stroke-width="2" stroke-dasharray="6 4"/>
        <circle cx="80" cy="52" r="14" fill="none" stroke="#57E8FF" stroke-width="1.5"/>
        <circle cx="80" cy="52" r="6" fill="#FFFFFF"/>
        <circle cx="280" cy="48" r="14" fill="none" stroke="#57E8FF" stroke-width="1.5"/>
        <circle cx="280" cy="48" r="6" fill="#FFFFFF"/>
        <circle cx="135" cy="51" r="2.5" fill="#E3B8FF"/><circle cx="180" cy="49" r="3" fill="#FFFFFF"/>
        <circle cx="225" cy="50" r="2.5" fill="#E3B8FF"/>
        <text x="180" y="86" fill="#D9B8FF" font-size="10" font-family="Space Mono, monospace" text-anchor="middle">DRAG CLUSTER TO CLUSTER</text>
      </svg>`;
      case "void":
        return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <circle cx="180" cy="50" r="38" fill="#040308" stroke="#57E8FF" stroke-width="2" stroke-dasharray="5 4"/>
        <line x1="142" y1="50" x2="218" y2="50" stroke="#57E8FF" stroke-width="1.2"/>
        <circle cx="105" cy="24" r="3" fill="#C586FF"/><circle cx="255" cy="28" r="3.5" fill="#C586FF"/>
        <circle cx="118" cy="76" r="3" fill="#EA6BFF"/><circle cx="250" cy="76" r="3" fill="#C586FF"/>
        <text x="180" y="46" fill="#FFFFFF" font-size="10.5" font-family="Space Mono, monospace" text-anchor="middle">330 Mly</text>
        <text x="180" y="62" fill="#6BFFB8" font-size="9" font-family="Space Mono, monospace" text-anchor="middle">92% EMPTY</text>
      </svg>`;
      case "wall":
        return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <path d="M40 72 Q180 12 320 68" fill="none" stroke="#EA6BFF" stroke-width="10" stroke-opacity="0.25"/>
        <path d="M40 72 Q180 12 320 68" fill="none" stroke="#E5C4FF" stroke-width="2.5"/>
        <circle cx="95" cy="48" r="4" fill="#57E8FF"/><circle cx="180" cy="28" r="5" fill="#FFFFFF"/>
        <circle cx="265" cy="46" r="4" fill="#57E8FF"/>
        <text x="180" y="18" fill="#F0B5FF" font-size="9.5" font-family="Space Mono, monospace" text-anchor="middle">SLOAN GREAT WALL</text>
        <text x="180" y="84" fill="#57E8FF" font-size="9" font-family="Space Mono, monospace" text-anchor="middle">FLANKING COSMIC VOIDS</text>
      </svg>`;
      case "dark_energy":
        return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <circle cx="180" cy="50" r="24" fill="none" stroke="#57E8FF" stroke-opacity="0.45" stroke-dasharray="3 3"/>
        <circle cx="180" cy="50" r="40" fill="none" stroke="#EA6BFF" stroke-width="2"/>
        <path d="M180 22 L180 12 M180 78 L180 88 M150 50 L136 50 M210 50 L224 50" stroke="#EA6BFF" stroke-width="2" stroke-linecap="round"/>
        <text x="180" y="54" fill="#EA6BFF" font-size="9.5" font-family="Space Mono, monospace" text-anchor="middle">VOID EXPANDING</text>
      </svg>`;
    }
  }
  function getCartographerRank(points) {
    if (points >= 1800) return "Master Cartographer";
    if (points >= 1200) return "Senior Astrophysicist";
    if (points >= 700) return "Deep-Sky Surveyor";
    if (points >= 250) return "Filament Mapper";
    return "Observatory Cadet";
  }

  // src/data/sectors.ts
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function makeGalaxy(id, name, x, y, zMly, massClass, isAnchor, rng) {
    const redshift = Number((zMly / 13950).toFixed(4));
    const velocityKms = Math.round(redshift * 299792);
    const specRoll = rng();
    const spectrumType = massClass === "cluster" ? "elliptical" : specRoll > 0.88 ? "quasar" : specRoll > 0.35 ? "spiral" : "elliptical";
    return {
      id,
      name,
      x,
      y,
      zMly,
      redshift,
      velocityKms,
      massClass,
      isAnchor,
      spectrumType,
      scanned: false,
      brightness: isAnchor ? 1.15 : massClass === "galaxy" ? 0.65 + rng() * 0.35 : 0.4 + rng() * 0.25,
      hueShift: (rng() - 0.5) * 32
    };
  }
  function populateFilamentBridge(galaxies, a, b, count, spreadXY, spreadZ, prefix, rng, voidsToAvoid) {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count + (rng() - 0.5) * 0.08;
      const clampedT = Math.max(0.06, Math.min(0.94, t));
      const bx = a.x + (b.x - a.x) * clampedT + (rng() - 0.5) * spreadXY;
      const by = a.y + (b.y - a.y) * clampedT + (rng() - 0.5) * spreadXY;
      const bz = a.zMly + (b.zMly - a.zMly) * clampedT + (rng() - 0.5) * spreadZ;
      const inVoid = voidsToAvoid.some((v) => {
        const dx = bx - v.x;
        const dy = by - v.y;
        const dz = bz - v.zMly;
        return Math.hypot(dx, dy, dz) < v.radiusMly * 0.94;
      });
      if (inVoid) continue;
      galaxies.push(
        makeGalaxy(
          `${prefix}_${i}`,
          `SDSS-${prefix.toUpperCase()}-${100 + i}`,
          bx,
          by,
          Math.round(bz),
          rng() > 0.45 ? "galaxy" : "dwarf",
          false,
          rng
        )
      );
    }
  }
  function populateFieldHalo(galaxies, count, minMly, maxMly, voidsToAvoid, prefix, rng) {
    let added = 0;
    let attempts = 0;
    while (added < count && attempts < count * 8) {
      attempts++;
      const angle = rng() * Math.PI * 2;
      const radius = 50 + Math.sqrt(rng()) * 340;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      const zMly = Math.round(minMly + rng() * (maxMly - minMly));
      const inVoid = voidsToAvoid.some((v) => {
        const dist = Math.hypot(x - v.x, y - v.y, zMly - v.zMly);
        return dist < v.radiusMly * 0.96 && rng() > 0.025;
      });
      if (inVoid) continue;
      galaxies.push(
        makeGalaxy(
          `${prefix}_bg_${added}`,
          `CAT-${prefix.toUpperCase()}-${200 + added}`,
          x,
          y,
          zMly,
          rng() > 0.72 ? "galaxy" : "dwarf",
          false,
          rng
        )
      );
      added++;
    }
  }
  function buildSector1() {
    const rng = mulberry32(126201);
    const targetVoids = [
      {
        id: "void_bootes",
        name: "Bo\xF6tes Void",
        x: 15,
        y: 5,
        zMly: 700,
        radiusMly: 165,
        // 330 Mly diameter!
        targetUnderdensity: 84,
        mapped: false,
        points: 350,
        funFact: "At ~330 million light-years wide, the Bo\xF6tes Void could fit over 3,000 Milky Way galaxies lined up side by side\u2014yet only ~60 galaxies have ever been spotted inside it!"
      },
      {
        id: "void_hercules_pocket",
        name: "Northern Local Void",
        x: -145,
        y: -115,
        zMly: 540,
        radiusMly: 95,
        targetUnderdensity: 80,
        mapped: false,
        points: 220,
        funFact: "Smaller cosmic voids stack in 3D like bubbles in foam\u2014scrubbing Redshift slices reveals pockets hidden in front of or behind the Bo\xF6tes Void."
      }
    ];
    const anchors = [
      makeGalaxy("s1_a1", "Corona Borealis Cluster", -195, -95, 700, "cluster", true, rng),
      makeGalaxy("s1_a2", "Bo\xF6tes North Rim", 20, -210, 705, "cluster", true, rng),
      makeGalaxy("s1_a3", "Hercules-East Supercluster", 225, -45, 695, "cluster", true, rng),
      makeGalaxy("s1_a4", "Virgo-Deep Rim Cluster", 165, 190, 700, "cluster", true, rng),
      makeGalaxy("s1_a5", "Serpens South Wall Node", -160, 175, 705, "cluster", true, rng),
      // Secondary slice cluster pair at 540 Mly
      makeGalaxy("s1_a6", "Local Ridge Alpha", 70, -165, 540, "cluster", true, rng),
      makeGalaxy("s1_a7", "Local Ridge Beta", 210, 40, 545, "cluster", true, rng)
    ];
    const galaxies = [...anchors];
    galaxies.push(
      makeGalaxy("s1_lonely1", "CG 637 (Void Galaxy)", -35, 30, 705, "dwarf", false, rng),
      makeGalaxy("s1_lonely2", "MRK 845 (Isolated)", 52, -28, 692, "dwarf", false, rng)
    );
    const targetFilaments = [
      { id: "s1_f1", name: "Corona\u2013Bo\xF6tes Bridge", nodeA: "s1_a1", nodeB: "s1_a2", sliceCenterMly: 700, traced: false, points: 140 },
      { id: "s1_f2", name: "Bo\xF6tes\u2013Hercules Arc", nodeA: "s1_a2", nodeB: "s1_a3", sliceCenterMly: 700, traced: false, points: 140 },
      { id: "s1_f3", name: "Eastern Rim Filament", nodeA: "s1_a3", nodeB: "s1_a4", sliceCenterMly: 700, traced: false, points: 140 },
      { id: "s1_f4", name: "Southern Boundary Thread", nodeA: "s1_a4", nodeB: "s1_a5", sliceCenterMly: 700, traced: false, points: 140 },
      { id: "s1_f5", name: "Foreground Ridge Filament", nodeA: "s1_a6", nodeB: "s1_a7", sliceCenterMly: 540, traced: false, points: 150 }
    ];
    const byId = new Map(anchors.map((g) => [g.id, g]));
    for (const f of targetFilaments) {
      populateFilamentBridge(galaxies, byId.get(f.nodeA), byId.get(f.nodeB), 22, 34, 38, f.id, rng, targetVoids);
    }
    populateFilamentBridge(galaxies, byId.get("s1_a5"), byId.get("s1_a1"), 20, 36, 40, "s1_west", rng, targetVoids);
    populateFieldHalo(galaxies, 170, 420, 980, targetVoids, "s1", rng);
    return {
      id: "sector_bootes",
      index: 0,
      shortTitle: "Sector 1: Bo\xF6tes Void",
      title: "Local Filament & Bo\xF6tes Void",
      subtitle: "Map the 330 Mly Bo\xF6tes Void and the luminous galaxy filaments framing it.",
      minMly: 420,
      maxMly: 980,
      defaultSliceMly: 620,
      sliceThicknessMly: 110,
      introWizardId: "wizard_welcome",
      completionTakeaway: "You mapped the Bo\xF6tes Void and its surrounding galaxy filaments\u2014revealing why astronomers compare the universe to a glowing cosmic sponge!",
      completionFact: "Fun Fact: Even though Bo\xF6tes Void is 330 million light-years wide, light from its far edge has been traveling toward Earth since before the first dinosaurs appeared!",
      spectrographGoal: 2,
      galaxies,
      targetFilaments,
      targetVoids
    };
  }
  function buildSector2() {
    const rng = mulberry32(126202);
    const targetVoids = [
      {
        id: "void_sloan_north",
        name: "Northern Wall Void",
        x: -40,
        y: -155,
        zMly: 1e3,
        radiusMly: 115,
        targetUnderdensity: 82,
        mapped: false,
        points: 260,
        funFact: "Giant galaxy walls and giant voids are cosmic partners: gravity drained galaxies out of this void to build the Sloan Great Wall right beside it."
      },
      {
        id: "void_sloan_south",
        name: "Sculptor-Side Void",
        x: 85,
        y: 165,
        zMly: 920,
        radiusMly: 110,
        targetUnderdensity: 82,
        mapped: false,
        points: 260,
        funFact: "Mapping flanking voids at different Redshift slices helps astronomers measure how much invisible dark matter pulls on giant walls."
      }
    ];
    const anchors = [
      makeGalaxy("s2_a1", "Sloan West Anchor", -280, 75, 1e3, "cluster", true, rng),
      makeGalaxy("s2_a2", "Abell 1809 Supercluster", -145, 5, 1005, "cluster", true, rng),
      makeGalaxy("s2_a3", "Sloan Core Nexus (SCL 126)", 5, -18, 1e3, "cluster", true, rng),
      makeGalaxy("s2_a4", "Virgo-Sloan Bridge", 155, 10, 995, "cluster", true, rng),
      makeGalaxy("s2_a5", "Sloan East Spur", 275, 85, 1005, "cluster", true, rng),
      makeGalaxy("s2_a6", "Deep Spur Node", -180, 175, 920, "cluster", true, rng)
    ];
    const galaxies = [...anchors];
    const targetFilaments = [
      { id: "s2_f1", name: "Sloan West Spine", nodeA: "s2_a1", nodeB: "s2_a2", sliceCenterMly: 1e3, traced: false, points: 150 },
      { id: "s2_f2", name: "Central Great Wall", nodeA: "s2_a2", nodeB: "s2_a3", sliceCenterMly: 1e3, traced: false, points: 160 },
      { id: "s2_f3", name: "Eastern Great Wall", nodeA: "s2_a3", nodeB: "s2_a4", sliceCenterMly: 1e3, traced: false, points: 160 },
      { id: "s2_f4", name: "Sloan East Tail", nodeA: "s2_a4", nodeB: "s2_a5", sliceCenterMly: 1e3, traced: false, points: 150 },
      { id: "s2_f5", name: "Southern Feeder Filament", nodeA: "s2_a1", nodeB: "s2_a6", sliceCenterMly: 950, traced: false, points: 150 }
    ];
    const byId = new Map(anchors.map((g) => [g.id, g]));
    for (const f of targetFilaments) {
      populateFilamentBridge(galaxies, byId.get(f.nodeA), byId.get(f.nodeB), 28, 32, 36, f.id, rng, targetVoids);
    }
    populateFieldHalo(galaxies, 185, 720, 1280, targetVoids, "s2", rng);
    return {
      id: "sector_sloan",
      index: 1,
      shortTitle: "Sector 2: Sloan Great Wall",
      title: "The Sloan Great Wall",
      subtitle: "Trace the colossal galaxy supercluster wall and the deep voids flanking it.",
      minMly: 720,
      maxMly: 1280,
      defaultSliceMly: 1e3,
      sliceThicknessMly: 115,
      introWizardId: "wizard_sloan",
      completionTakeaway: "You charted the Sloan Great Wall\u2014one of the densest cosmic ribbons in the observable universe\u2014along with the voids gravity emptied to form it!",
      completionFact: "Fun Fact: The real Sloan Great Wall is about 1.38 billion light-years long\u2014nearly 1/60th the diameter of the entire observable universe!",
      spectrographGoal: 3,
      galaxies,
      targetFilaments,
      targetVoids
    };
  }
  function buildSector3() {
    const rng = mulberry32(126203);
    const targetVoids = [
      {
        id: "void_eridanus",
        name: "Eridanus-Class Supervoid",
        x: -95,
        y: -25,
        zMly: 1240,
        radiusMly: 145,
        targetUnderdensity: 85,
        mapped: false,
        points: 340,
        funFact: "As Dark Energy accelerates cosmic expansion, giant supervoids actually cool light passing through them slightly\u2014leaving a faint Cold Spot in the Cosmic Microwave Background!"
      },
      {
        id: "void_dark_bubble",
        name: "Deep Horizon Void",
        x: 150,
        y: 75,
        zMly: 1120,
        radiusMly: 110,
        targetUnderdensity: 83,
        mapped: false,
        points: 280,
        funFact: "Over the next 5 billion years, Dark Energy will push voids like this wider while thinning out the faint bridges between clusters."
      }
    ];
    const anchors = [
      makeGalaxy("s3_a1", "Deep Rim North", -120, -215, 1240, "cluster", true, rng),
      makeGalaxy("s3_a2", "Central Divider Node", 85, -135, 1240, "cluster", true, rng),
      makeGalaxy("s3_a3", "Quasar Beacon QSO-9", 245, -105, 1120, "cluster", true, rng),
      makeGalaxy("s3_a4", "Deep Rim South", -70, 185, 1240, "cluster", true, rng),
      makeGalaxy("s3_a5", "Far Horizon Cluster", -265, 55, 1240, "cluster", true, rng),
      makeGalaxy("s3_a6", "Southern Arch Node", 105, 225, 1120, "cluster", true, rng)
    ];
    const galaxies = [...anchors];
    const targetFilaments = [
      { id: "s3_f1", name: "Northern Expansion Arc", nodeA: "s3_a1", nodeB: "s3_a2", sliceCenterMly: 1240, traced: false, points: 170 },
      { id: "s3_f2", name: "Quasar Spire Bridge", nodeA: "s3_a2", nodeB: "s3_a3", sliceCenterMly: 1180, traced: false, points: 170 },
      { id: "s3_f3", name: "Western Supervoid Wall", nodeA: "s3_a1", nodeB: "s3_a5", sliceCenterMly: 1240, traced: false, points: 170 },
      { id: "s3_f4", name: "Southern Void Rim", nodeA: "s3_a5", nodeB: "s3_a4", sliceCenterMly: 1240, traced: false, points: 170 },
      { id: "s3_f5", name: "Horizon Tether", nodeA: "s3_a4", nodeB: "s3_a6", sliceCenterMly: 1180, traced: false, points: 170 }
    ];
    const byId = new Map(anchors.map((g) => [g.id, g]));
    for (const f of targetFilaments) {
      populateFilamentBridge(galaxies, byId.get(f.nodeA), byId.get(f.nodeB), 24, 32, 38, f.id, rng, targetVoids);
    }
    populateFieldHalo(galaxies, 180, 920, 1480, targetVoids, "s3", rng);
    return {
      id: "sector_dark_energy",
      index: 2,
      shortTitle: "Sector 3: Deep Survey",
      title: "Deep Survey & Dark Energy",
      subtitle: "Explore high-redshift supervoids and toggle +5 Gyr Dark Energy expansion.",
      minMly: 920,
      maxMly: 1480,
      defaultSliceMly: 1240,
      sliceThicknessMly: 120,
      introWizardId: "wizard_dark_energy",
      completionTakeaway: "Congratulations, Master Cartographer! You mapped all three sectors of the Cosmic Web\u2014connecting gravity\u2019s filaments with Dark Energy\u2019s expanding voids.",
      completionFact: "Real-World Connection: Modern telescopes like DESI, Euclid, and the Vera C. Rubin Observatory map millions of galaxies using this exact 3D redshift-slice technique!",
      spectrographGoal: 3,
      hasDarkEnergyToggle: true,
      galaxies,
      targetFilaments,
      targetVoids
    };
  }
  function createAllSectors() {
    return [buildSector1(), buildSector2(), buildSector3()];
  }

  // src/radarRenderer.ts
  var RadarRenderer = class {
    canvas;
    ctx;
    bgImg;
    bgReady = false;
    width = 1280;
    height = 720;
    baseScale = 1;
    // pixels per Mly at zoom=1
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D rendering context");
      }
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/bg_deep_cosmos.png";
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const minDim = Math.min(this.width, this.height);
      this.baseScale = minDim * 0.42 / 360;
    }
    worldToScreen(wx, wy, camX, camY, zoom) {
      const scale = this.baseScale * zoom;
      return {
        x: this.width * 0.5 + (wx - camX) * scale,
        y: this.height * 0.5 + (wy - camY) * scale
      };
    }
    screenToWorld(sx, sy, camX, camY, zoom) {
      const scale = this.baseScale * zoom;
      return {
        x: (sx - this.width * 0.5) / scale + camX,
        y: (sy - this.height * 0.5) / scale + camY
      };
    }
    /** Apply Dark Energy expansion displacement to a point when +5 Gyr simulation is active */
    applyExpansion(wx, wy, sector, blend) {
      if (blend <= 1e-3) return { x: wx, y: wy };
      let dx = 0;
      let dy = 0;
      for (const v of sector.targetVoids) {
        const vx = wx - v.x;
        const vy = wy - v.y;
        const dist = Math.hypot(vx, vy) || 1;
        const influence = Math.exp(-Math.pow(dist / (v.radiusMly * 1.9), 2));
        const push = 38 * blend * influence;
        dx += vx / dist * push;
        dy += vy / dist * push;
      }
      return { x: wx + dx, y: wy + dy };
    }
    render(p) {
      const ctx = this.ctx;
      const { width, height } = this;
      const scale = this.baseScale * p.zoom;
      ctx.fillStyle = "#06050B";
      ctx.fillRect(0, 0, width, height);
      if (this.bgReady) {
        const imgAspect = this.bgImg.width / this.bgImg.height;
        const viewAspect = width / height;
        let drawW = width;
        let drawH = height;
        if (viewAspect > imgAspect) {
          drawH = width / imgAspect;
        } else {
          drawW = height * imgAspect;
        }
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImg, (width - drawW) * 0.5, (height - drawH) * 0.5, drawW, drawH);
        ctx.restore();
      }
      const vig = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.12,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.75
      );
      vig.addColorStop(0, "rgba(65, 28, 128, 0.09)");
      vig.addColorStop(0.65, "rgba(18, 10, 36, 0.16)");
      vig.addColorStop(1, "rgba(4, 3, 8, 0.65)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
      const center = this.worldToScreen(0, 0, p.camX, p.camY, p.zoom);
      this.drawRadarGrid(ctx, center.x, center.y, scale, p.time);
      for (const v of p.sector.targetVoids) {
        const dz = Math.abs(v.zMly - p.sliceMly);
        if (dz < v.radiusMly * 1.15) {
          const sliceRatio = Math.sqrt(Math.max(0, 1 - Math.pow(dz / (v.radiusMly * 1.15), 2)));
          const expRadius = v.radiusMly * (1 + 0.18 * p.darkEnergyBlend) * sliceRatio;
          const pos = this.worldToScreen(v.x, v.y, p.camX, p.camY, p.zoom);
          const rPx = expRadius * scale;
          if (rPx > 8) {
            const grad = ctx.createRadialGradient(pos.x, pos.y, rPx * 0.1, pos.x, pos.y, rPx);
            grad.addColorStop(0, "rgba(2, 1, 6, 0.72)");
            grad.addColorStop(0.75, "rgba(4, 3, 10, 0.42)");
            grad.addColorStop(1, "rgba(6, 5, 11, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, rPx, 0, Math.PI * 2);
            ctx.fill();
            if (p.darkEnergyBlend > 0.05) {
              ctx.save();
              ctx.strokeStyle = `rgba(234, 107, 255, ${0.42 * p.darkEnergyBlend})`;
              ctx.lineWidth = 1.6;
              for (let k = 0; k < 8; k++) {
                const ang = k / 8 * Math.PI * 2 + p.time * 0.12;
                const r0 = rPx * 0.55;
                const r1 = rPx * 0.92;
                const x0 = pos.x + Math.cos(ang) * r0;
                const y0 = pos.y + Math.sin(ang) * r0;
                const x1 = pos.x + Math.cos(ang) * r1;
                const y1 = pos.y + Math.sin(ang) * r1;
                ctx.beginPath();
                ctx.moveTo(x0, y0);
                ctx.lineTo(x1, y1);
                ctx.stroke();
              }
              ctx.restore();
            }
          }
        }
      }
      const galaxyById = /* @__PURE__ */ new Map();
      for (const g of p.sector.galaxies) galaxyById.set(g.id, g);
      for (const f of p.sector.targetFilaments) {
        const a = galaxyById.get(f.nodeA);
        const b = galaxyById.get(f.nodeB);
        if (!a || !b) continue;
        const dz = Math.abs(f.sliceCenterMly - p.sliceMly);
        const depthVis = Math.max(0.12, 1 - dz / (p.sector.sliceThicknessMly * 1.45));
        const ea = this.applyExpansion(a.x, a.y, p.sector, p.darkEnergyBlend);
        const eb = this.applyExpansion(b.x, b.y, p.sector, p.darkEnergyBlend);
        const pa = this.worldToScreen(ea.x, ea.y, p.camX, p.camY, p.zoom);
        const pb = this.worldToScreen(eb.x, eb.y, p.camX, p.camY, p.zoom);
        if (f.traced) {
          ctx.save();
          ctx.lineCap = "round";
          ctx.strokeStyle = `rgba(182, 110, 255, ${0.26 * depthVis})`;
          ctx.lineWidth = Math.max(6, 12 * p.zoom);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
          ctx.strokeStyle = `rgba(220, 155, 255, ${0.72 * depthVis})`;
          ctx.lineWidth = Math.max(2, 3.4 * p.zoom);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
          const pulseT = (p.time * 0.35 + f.sliceCenterMly * 0.01) % 1;
          const px = pa.x + (pb.x - pa.x) * pulseT;
          const py = pa.y + (pb.y - pa.y) * pulseT;
          ctx.fillStyle = `rgba(115, 245, 255, ${0.9 * depthVis})`;
          ctx.beginPath();
          ctx.arc(px, py, 3.2 * p.zoom, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (dz < p.sector.sliceThicknessMly * 0.72) {
          ctx.save();
          ctx.strokeStyle = `rgba(165, 112, 255, ${p.tool === "filament" ? 0.36 : 0.16})`;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 7]);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
          ctx.restore();
        }
      }
      const halfSlice = p.sector.sliceThicknessMly * 0.5;
      for (const g of p.sector.galaxies) {
        const dz = g.zMly - p.sliceMly;
        const absDz = Math.abs(dz);
        if (absDz > p.sector.sliceThicknessMly * 1.85) continue;
        const inSlice = absDz <= halfSlice;
        const depthAlpha = inSlice ? 1 - absDz / halfSlice * 0.28 : Math.max(0.06, 0.36 * (1 - (absDz - halfSlice) / (p.sector.sliceThicknessMly * 1.35)));
        const exp = this.applyExpansion(g.x, g.y, p.sector, p.darkEnergyBlend);
        const parallax = dz * 0.055;
        const pos = this.worldToScreen(exp.x + parallax * 0.35, exp.y - parallax * 0.2, p.camX, p.camY, p.zoom);
        if (pos.x < -40 || pos.x > width + 40 || pos.y < -40 || pos.y > height + 40) continue;
        const baseR = g.isAnchor ? 5.6 : g.massClass === "galaxy" ? 2.7 : 1.7;
        const r = baseR * Math.sqrt(p.zoom) * (inSlice ? 1 : 0.78);
        const haloR = r * (g.isAnchor ? 4.4 : 3.1);
        const haloGrad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, haloR);
        if (g.isAnchor) {
          haloGrad.addColorStop(0, `rgba(240, 232, 255, ${0.95 * depthAlpha})`);
          haloGrad.addColorStop(0.35, `rgba(182, 124, 255, ${0.58 * depthAlpha})`);
          haloGrad.addColorStop(1, "rgba(130, 70, 255, 0)");
        } else if (g.scanned) {
          haloGrad.addColorStop(0, `rgba(140, 252, 255, ${0.95 * depthAlpha})`);
          haloGrad.addColorStop(0.45, `rgba(87, 232, 255, ${0.42 * depthAlpha})`);
          haloGrad.addColorStop(1, "rgba(87, 232, 255, 0)");
        } else {
          const hue = 272 + g.hueShift;
          haloGrad.addColorStop(0, `hsla(${hue}, 92%, 88%, ${0.88 * depthAlpha * g.brightness})`);
          haloGrad.addColorStop(0.45, `hsla(${hue}, 82%, 65%, ${0.34 * depthAlpha * g.brightness})`);
          haloGrad.addColorStop(1, `hsla(${hue}, 80%, 50%, 0)`);
        }
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 250, 255, ${depthAlpha})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, Math.max(1.1, r * 0.58), 0, Math.PI * 2);
        ctx.fill();
        if (g.isAnchor && inSlice && !p.titleShowcase) {
          const pulse = 1 + Math.sin(p.time * 3.2 + g.x * 0.05) * 0.14;
          ctx.save();
          ctx.strokeStyle = p.tool === "filament" ? `rgba(87, 232, 255, ${0.85 * depthAlpha})` : `rgba(195, 138, 255, ${0.52 * depthAlpha})`;
          ctx.lineWidth = p.tool === "filament" ? 1.8 : 1.2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, (13 + (p.tool === "filament" ? 3 : 0)) * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = '600 10.5px "Space Mono", monospace';
          ctx.fillStyle = `rgba(226, 212, 255, ${0.8 * depthAlpha})`;
          ctx.textAlign = "center";
          ctx.fillText(g.name, pos.x, pos.y - 19);
          ctx.restore();
        }
      }
      for (const probe of p.placedProbes) {
        const dz = Math.abs(probe.zMly - p.sliceMly);
        if (dz > p.sector.sliceThicknessMly * 1.35) continue;
        const vis = Math.max(0.2, 1 - dz / (p.sector.sliceThicknessMly * 1.35));
        const pos = this.worldToScreen(probe.x, probe.y, p.camX, p.camY, p.zoom);
        const rPx = probe.radiusMly * (1 + 0.18 * p.darkEnergyBlend) * scale;
        ctx.save();
        ctx.fillStyle = `rgba(3, 2, 9, ${0.42 * vis})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, rPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(87, 232, 255, ${0.82 * vis})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = `rgba(87, 232, 255, ${0.35 * vis})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pos.x - rPx, pos.y);
        ctx.lineTo(pos.x + rPx, pos.y);
        ctx.stroke();
        ctx.font = '700 12px "Chakra Petch", sans-serif';
        ctx.fillStyle = `rgba(110, 245, 255, ${0.95 * vis})`;
        ctx.textAlign = "center";
        ctx.fillText(probe.name.toUpperCase(), pos.x, pos.y - 8);
        ctx.font = '400 11px "Space Mono", monospace';
        ctx.fillStyle = `rgba(107, 255, 184, ${0.92 * vis})`;
        const diam = Math.round(probe.radiusMly * 2 * (1 + 0.18 * p.darkEnergyBlend));
        ctx.fillText(`${diam} Mly \xB7 ${probe.underdensityPct}% EMPTY`, pos.x, pos.y + 12);
        ctx.restore();
      }
      if (p.filamentDrag) {
        const fromExp = this.applyExpansion(p.filamentDrag.fromNode.x, p.filamentDrag.fromNode.y, p.sector, p.darkEnergyBlend);
        const p0 = this.worldToScreen(fromExp.x, fromExp.y, p.camX, p.camY, p.zoom);
        let p1 = this.worldToScreen(p.filamentDrag.currentWorldX, p.filamentDrag.currentWorldY, p.camX, p.camY, p.zoom);
        if (p.filamentDrag.hoverTarget) {
          const toExp = this.applyExpansion(p.filamentDrag.hoverTarget.x, p.filamentDrag.hoverTarget.y, p.sector, p.darkEnergyBlend);
          p1 = this.worldToScreen(toExp.x, toExp.y, p.camX, p.camY, p.zoom);
        }
        ctx.save();
        ctx.strokeStyle = p.filamentDrag.hoverTarget ? "#6BFFB8" : "#57E8FF";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.restore();
      }
      if (p.voidDrag) {
        const pos = this.worldToScreen(p.voidDrag.worldX, p.voidDrag.worldY, p.camX, p.camY, p.zoom);
        const rPx = p.voidDrag.radiusMly * scale;
        const col = p.voidDrag.isTooDense ? "#FF6B8A" : "#57E8FF";
        ctx.save();
        ctx.fillStyle = p.voidDrag.isTooDense ? "rgba(255, 85, 120, 0.14)" : "rgba(87, 232, 255, 0.11)";
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, Math.max(8, rPx), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, Math.max(8, rPx), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 12px "Space Mono", monospace';
        ctx.fillStyle = col;
        ctx.textAlign = "center";
        const diam = Math.round(p.voidDrag.radiusMly * 2);
        ctx.fillText(`\xD8 ${diam} Mly`, pos.x, pos.y - 6);
        ctx.fillText(
          p.voidDrag.isTooDense ? `TOO DENSE (${p.voidDrag.underdensityPct}% EMPTY)` : `${p.voidDrag.underdensityPct}% UNDERDENSE`,
          pos.x,
          pos.y + 12
        );
        ctx.restore();
      }
      const focusGalaxy = p.selectedGalaxy || p.hoveredGalaxy;
      if (focusGalaxy && !p.titleShowcase) {
        const exp = this.applyExpansion(focusGalaxy.x, focusGalaxy.y, p.sector, p.darkEnergyBlend);
        const pos = this.worldToScreen(exp.x, exp.y, p.camX, p.camY, p.zoom);
        ctx.save();
        ctx.strokeStyle = focusGalaxy === p.selectedGalaxy ? "#57E8FF" : "rgba(182, 124, 255, 0.75)";
        ctx.lineWidth = 1.6;
        const r = 16;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pos.x - r - 6, pos.y);
        ctx.lineTo(pos.x - r + 2, pos.y);
        ctx.moveTo(pos.x + r - 2, pos.y);
        ctx.lineTo(pos.x + r + 6, pos.y);
        ctx.moveTo(pos.x, pos.y - r - 6);
        ctx.lineTo(pos.x, pos.y - r + 2);
        ctx.moveTo(pos.x, pos.y + r - 2);
        ctx.lineTo(pos.x, pos.y + r + 6);
        ctx.stroke();
        ctx.restore();
      }
      for (const ring of p.pulseRings) {
        const t = ring.age / ring.maxAge;
        const pos = this.worldToScreen(ring.x, ring.y, p.camX, p.camY, p.zoom);
        ctx.save();
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.lineWidth = 2.5 * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, (12 + ring.maxRadiusMly * t) * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    drawRadarGrid(ctx, cx, cy, scale, time) {
      ctx.save();
      const rings = [100, 200, 300, 400];
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.textAlign = "left";
      for (const rMly of rings) {
        const rPx = rMly * scale;
        ctx.strokeStyle = "rgba(155, 112, 235, 0.16)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(175, 163, 206, 0.42)";
        ctx.fillText(`${rMly} Mly`, cx + 6, cy - rPx + 12);
      }
      const maxR = 420 * scale;
      for (let i = 0; i < 8; i++) {
        const ang = i / 8 * Math.PI * 2;
        ctx.strokeStyle = "rgba(155, 112, 235, 0.11)";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
        ctx.stroke();
        const lx = cx + Math.cos(ang) * (maxR + 14);
        const ly = cy + Math.sin(ang) * (maxR + 14);
        ctx.fillStyle = "rgba(160, 146, 198, 0.36)";
        ctx.textAlign = "center";
        ctx.fillText(`RA ${i * 3}h`, lx, ly + 3);
      }
      const sweepAngle = time * 0.28 % (Math.PI * 2);
      const sweepGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      sweepGrad.addColorStop(0, "rgba(87, 232, 255, 0.06)");
      sweepGrad.addColorStop(1, "rgba(182, 124, 255, 0.0)");
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, sweepAngle - 0.35, sweepAngle);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(87, 232, 255, 0.18)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * maxR, cy + Math.sin(sweepAngle) * maxR);
      ctx.stroke();
      ctx.restore();
    }
  };

  // src/ui.ts
  var ObservatoryUI = class {
    cb;
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    sectorSelect = document.getElementById("sector-select");
    progressPctEl = document.getElementById("hud-progress-pct");
    progressFillEl = document.getElementById("hud-progress-fill");
    rankEl = document.getElementById("hud-rank");
    pointsEl = document.getElementById("hud-points");
    btnMute = document.getElementById("btn-mute");
    btnGuide = document.getElementById("btn-guide");
    btnGlossary = document.getElementById("btn-glossary");
    btnEpoch = document.getElementById("btn-epoch");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutStepPill = document.getElementById("tut-step-pill");
    tutText = document.getElementById("tut-text");
    btnSkipTut = document.getElementById("btn-skip-tut");
    objList = document.getElementById("obj-list");
    spectroCard = document.getElementById("spectro-card");
    spectroName = document.getElementById("spectro-name");
    spectroZ = document.getElementById("spectro-z");
    spectroMly = document.getElementById("spectro-mly");
    spectroVel = document.getElementById("spectro-vel");
    spectroClass = document.getElementById("spectro-class");
    spectrumBar = document.getElementById("spectrum-bar");
    btnCloseSpectro = document.getElementById("btn-close-spectro");
    sliceReadout = document.getElementById("slice-readout");
    sliceSlider = document.getElementById("slice-slider");
    sliceMarkers = document.getElementById("slice-markers");
    btnSliceDown = document.getElementById("btn-slice-down");
    btnSliceUp = document.getElementById("btn-slice-up");
    btnZoomOut = document.getElementById("btn-zoom-out");
    btnZoomReset = document.getElementById("btn-zoom-reset");
    btnZoomIn = document.getElementById("btn-zoom-in");
    toastBar = document.getElementById("toast-bar");
    toastTimer = null;
    wizardModal = document.getElementById("wizard-modal");
    wizardBadge = document.getElementById("wizard-badge");
    wizardTitle = document.getElementById("wizard-title");
    wizardDiagram = document.getElementById("wizard-diagram");
    wizardBody = document.getElementById("wizard-body");
    wizardAnalogy = document.getElementById("wizard-analogy");
    wizardPages = document.getElementById("wizard-pages");
    btnWizardPrev = document.getElementById("btn-wizard-prev");
    btnWizardNext = document.getElementById("btn-wizard-next");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnCloseGlossary = document.getElementById("btn-close-glossary");
    completeModal = document.getElementById("complete-modal");
    completeTitle = document.getElementById("complete-title");
    completeBody = document.getElementById("complete-body");
    completeAnalogy = document.getElementById("complete-analogy");
    btnStaySector = document.getElementById("btn-stay-sector");
    btnNextSector = document.getElementById("btn-next-sector");
    activeWizard = null;
    wizardPageIndex = 0;
    constructor(cb) {
      this.cb = cb;
      this.populateGlossary();
      this.bindEvents();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.cb.onStart());
      this.sectorSelect.addEventListener("change", () => {
        this.cb.onSelectSector(Number(this.sectorSelect.value));
      });
      document.querySelectorAll(".tool-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tool = btn.dataset.tool;
          if (tool) this.cb.onSelectTool(tool);
        });
      });
      this.sliceSlider.addEventListener("input", () => {
        this.cb.onSliceChange(Number(this.sliceSlider.value));
      });
      this.btnSliceDown.addEventListener("click", () => {
        this.cb.onSliceChange(Number(this.sliceSlider.value) - 20);
      });
      this.btnSliceUp.addEventListener("click", () => {
        this.cb.onSliceChange(Number(this.sliceSlider.value) + 20);
      });
      this.btnZoomOut.addEventListener("click", () => this.cb.onZoomDelta(0.84));
      this.btnZoomIn.addEventListener("click", () => this.cb.onZoomDelta(1.2));
      this.btnZoomReset.addEventListener("click", () => this.cb.onZoomReset());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.btnGuide.addEventListener("click", () => this.cb.onOpenGuide());
      this.btnGlossary.addEventListener("click", () => this.openGlossary());
      this.btnCloseGlossary.addEventListener("click", () => this.closeGlossary());
      this.btnEpoch.addEventListener("click", () => this.cb.onToggleEpoch());
      this.btnSkipTut.addEventListener("click", () => this.cb.onSkipTutorial());
      this.btnCloseSpectro.addEventListener("click", () => this.cb.onCloseSpectro());
      this.btnWizardPrev.addEventListener("click", () => {
        if (this.wizardPageIndex > 0) {
          this.wizardPageIndex--;
          this.renderWizardPage();
        }
      });
      this.btnWizardNext.addEventListener("click", () => {
        if (!this.activeWizard) return;
        if (this.wizardPageIndex < this.activeWizard.pages.length - 1) {
          this.wizardPageIndex++;
          this.renderWizardPage();
        } else {
          this.closeWizard();
        }
      });
      this.btnStaySector.addEventListener("click", () => {
        this.completeModal.classList.add("hidden");
        this.setHudHidden(false);
      });
      this.btnNextSector.addEventListener("click", () => {
        this.completeModal.classList.add("hidden");
        this.setHudHidden(false);
        this.cb.onNextSector();
      });
    }
    populateGlossary() {
      this.glossaryList.innerHTML = GLOSSARY_TERMS.map(
        (item) => `
        <div class="glossary-item">
          <div class="glossary-term">${item.term}</div>
          <div class="glossary-def">${item.definition}</div>
          <div class="glossary-analogy">Analogy: ${item.analogy}</div>
        </div>`
      ).join("");
    }
    hideTitle() {
      this.titleOverlay.classList.add("hidden");
      document.getElementById("ui-root")?.classList.remove("hud-hidden");
    }
    updateSectorsDropdown(sectors, currentIndex, unlockedIndex) {
      this.sectorSelect.innerHTML = sectors.map((s, idx) => {
        const locked = idx > unlockedIndex;
        return `<option value="${idx}" ${idx === currentIndex ? "selected" : ""} ${locked ? "disabled" : ""}>
          ${locked ? "\u{1F512} " : ""}${s.shortTitle}
        </option>`;
      }).join("");
      this.sectorSelect.value = String(currentIndex);
    }
    configureSliceRange(sector, sliceMly) {
      this.sliceSlider.min = String(sector.minMly);
      this.sliceSlider.max = String(sector.maxMly);
      this.sliceSlider.value = String(Math.round(sliceMly));
      this.updateSliceReadout(sliceMly);
      this.updateSliceMarkers(sector);
      if (sector.hasDarkEnergyToggle) {
        this.btnEpoch.classList.remove("hidden");
      } else {
        this.btnEpoch.classList.add("hidden");
        this.btnEpoch.classList.remove("active");
      }
    }
    updateSliceReadout(sliceMly) {
      const z = (sliceMly / 13950).toFixed(3);
      this.sliceReadout.textContent = `${Math.round(sliceMly)} Mly (z = ${z})`;
      this.sliceSlider.value = String(Math.round(sliceMly));
    }
    updateSliceMarkers(sector) {
      const span = Math.max(1, sector.maxMly - sector.minMly);
      const markers = [];
      for (const f of sector.targetFilaments) {
        const pct = (f.sliceCenterMly - sector.minMly) / span * 100;
        markers.push(
          `<span class="slice-marker ${f.traced ? "done-m" : ""}" style="left:${pct.toFixed(1)}%" title="${f.name} (${f.sliceCenterMly} Mly)"></span>`
        );
      }
      for (const v of sector.targetVoids) {
        const pct = (v.zMly - sector.minMly) / span * 100;
        markers.push(
          `<span class="slice-marker void-m ${v.mapped ? "done-m" : ""}" style="left:${pct.toFixed(1)}%" title="${v.name} (${v.zMly} Mly)"></span>`
        );
      }
      this.sliceMarkers.innerHTML = markers.join("");
    }
    updateToolButtons(activeTool) {
      document.querySelectorAll(".tool-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tool === activeTool);
      });
    }
    updateEpochButton(expanded) {
      this.btnEpoch.classList.toggle("active", expanded);
      this.btnEpoch.textContent = expanded ? "Epoch: +5 Gyr" : "+5 Gyr Expansion";
    }
    updateMuteButton(muted) {
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
    }
    updateHudProgress(sector, points, scannedCount) {
      const traced = sector.targetFilaments.filter((f) => f.traced).length;
      const totalF = sector.targetFilaments.length;
      const mapped = sector.targetVoids.filter((v) => v.mapped).length;
      const totalV = sector.targetVoids.length;
      const cappedSpec = Math.min(scannedCount, sector.spectrographGoal);
      const totalTasks = totalF + totalV + sector.spectrographGoal;
      const doneTasks = traced + mapped + cappedSpec;
      const pct = Math.round(doneTasks / Math.max(1, totalTasks) * 100);
      this.progressPctEl.textContent = `${pct}%`;
      this.progressFillEl.style.width = `${pct}%`;
      this.rankEl.textContent = getCartographerRank(points);
      this.pointsEl.textContent = `${points} PTS`;
      this.objList.innerHTML = `
      <div class="obj-row ${cappedSpec >= sector.spectrographGoal ? "done" : ""}">
        <span>Spectrograph Scans</span>
        <span class="obj-count">${cappedSpec}/${sector.spectrographGoal}</span>
      </div>
      <div class="obj-row ${traced >= totalF ? "done" : ""}">
        <span>Filaments Traced</span>
        <span class="obj-count">${traced}/${totalF}</span>
      </div>
      <div class="obj-row ${mapped >= totalV ? "done" : ""}">
        <span>Cosmic Voids Mapped</span>
        <span class="obj-count">${mapped}/${totalV}</span>
      </div>
    `;
      this.updateSliceMarkers(sector);
      return pct;
    }
    updateTutorialStep(step, completed) {
      if (completed || step < 1 || step > TUTORIAL_STEPS.length) {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      const info = TUTORIAL_STEPS[step - 1];
      this.tutStepPill.textContent = `STEP ${step}/${TUTORIAL_STEPS.length}`;
      this.tutText.innerHTML = info.text;
      this.tutorialBanner.classList.remove("hidden");
    }
    showSpectrograph(galaxy) {
      if (!galaxy) {
        this.spectroCard.classList.add("hidden");
        return;
      }
      this.spectroCard.classList.remove("hidden");
      this.spectroName.textContent = galaxy.name;
      this.spectroZ.textContent = galaxy.redshift.toFixed(4);
      this.spectroMly.textContent = `${Math.round(galaxy.zMly)} Mly`;
      this.spectroVel.textContent = `${galaxy.velocityKms.toLocaleString()} km/s`;
      this.spectroClass.textContent = galaxy.massClass === "cluster" ? "Galaxy Cluster" : galaxy.spectrumType === "quasar" ? "Quasar Beacon" : galaxy.spectrumType === "spiral" ? "Spiral Galaxy" : "Elliptical Galaxy";
      const restPcts = [18, 44, 72];
      const shiftPct = Math.min(24, galaxy.redshift * 210);
      this.spectrumBar.innerHTML = restPcts.map(
        (p) => `<div class="spectrum-line rest" style="left:${p}%"></div>
           <div class="spectrum-line" style="left:${Math.min(97, p + shiftPct).toFixed(1)}%"></div>`
      ).join("");
    }
    showToast(message, tone = "info") {
      this.toastBar.textContent = message;
      this.toastBar.className = `visible ${tone === "warn" ? "warn" : tone === "good" ? "good" : ""}`;
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toastBar.classList.remove("visible");
      }, 3100);
    }
    setHudHidden(hidden) {
      document.getElementById("ui-root")?.classList.toggle("hud-hidden", hidden);
    }
    openWizard(wizardId) {
      const wiz = CONCEPT_WIZARDS[wizardId];
      if (!wiz) return false;
      this.activeWizard = wiz;
      this.wizardPageIndex = 0;
      this.renderWizardPage();
      this.wizardModal.classList.remove("hidden");
      this.setHudHidden(true);
      return true;
    }
    renderWizardPage() {
      if (!this.activeWizard) return;
      const page = this.activeWizard.pages[this.wizardPageIndex];
      const total = this.activeWizard.pages.length;
      this.wizardBadge.textContent = this.activeWizard.badge;
      this.wizardTitle.textContent = page.heading;
      this.wizardDiagram.innerHTML = renderWizardDiagramSvg(page.diagram);
      this.wizardBody.textContent = page.body;
      this.wizardAnalogy.innerHTML = `<strong>Think of it like...</strong>${page.analogy}`;
      this.wizardPages.textContent = total > 1 ? `Page ${this.wizardPageIndex + 1} of ${total}` : "Field Briefing";
      this.btnWizardPrev.style.display = this.wizardPageIndex > 0 ? "inline-flex" : "none";
      this.btnWizardNext.textContent = this.wizardPageIndex < total - 1 ? "Next" : "Got It!";
    }
    closeWizard() {
      this.activeWizard = null;
      this.wizardModal.classList.add("hidden");
      this.setHudHidden(false);
    }
    isWizardOpen() {
      return !this.wizardModal.classList.contains("hidden");
    }
    openGlossary() {
      this.glossaryModal.classList.remove("hidden");
      this.setHudHidden(true);
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
      this.setHudHidden(false);
    }
    showSectorComplete(sector, hasNext) {
      this.completeTitle.textContent = `${sector.title} Complete!`;
      this.completeBody.textContent = sector.completionTakeaway;
      this.completeAnalogy.innerHTML = `<strong>Astrophysics Takeaway</strong>${sector.completionFact}`;
      this.btnNextSector.textContent = hasNext ? "Launch Next Sector" : "Replay Survey";
      this.completeModal.classList.remove("hidden");
      this.setHudHidden(true);
    }
  };

  // src/main.ts
  var SAVE_KEY = "cosmic_void_cartographer_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    points: 0,
    unlockedSectorIndex: 0,
    seenWizards: [],
    tutorialComplete: false,
    completedSectors: []
  };
  var CosmicVoidCartographerGame = class {
    canvas;
    renderer;
    audio;
    ui;
    sectors;
    sectorIndex = 0;
    screen = "title";
    paused = false;
    sliceMly = 620;
    camX = 0;
    camY = 0;
    zoom = 1;
    time = 0;
    tool = "spectrograph";
    darkEnergyExpanded = false;
    darkEnergyBlend = 0;
    points = 0;
    unlockedSectorIndex = 0;
    seenWizards = /* @__PURE__ */ new Set();
    completedSectors = /* @__PURE__ */ new Set();
    tutorialStep = 1;
    tutorialComplete = false;
    progressPct = 0;
    selectedGalaxy = null;
    hoveredGalaxy = null;
    pendingTapAnchor = null;
    filamentDrag = null;
    voidDrag = null;
    panDrag = null;
    placedProbesBySector = /* @__PURE__ */ new Map();
    scannedCountBySector = /* @__PURE__ */ new Map();
    pulseRings = [];
    keys = /* @__PURE__ */ new Set();
    activePointers = /* @__PURE__ */ new Map();
    lastPinchDist = 0;
    lastFrameMs = performance.now();
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.renderer = new RadarRenderer(this.canvas);
      this.audio = new ObservatoryAudio();
      this.sectors = createAllSectors();
      this.ui = new ObservatoryUI({
        onStart: () => this.startSurvey(),
        onSelectSector: (idx) => this.selectSector(idx),
        onSelectTool: (t) => this.selectTool(t),
        onSliceChange: (mly) => this.setSliceMly(mly),
        onZoomDelta: (factor) => this.zoomBy(factor),
        onZoomReset: () => this.resetView(),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.updateMuteButton(muted);
        },
        onToggleEpoch: () => this.toggleDarkEnergyEpoch(),
        onSkipTutorial: () => {
          this.tutorialComplete = true;
          this.ui.updateTutorialStep(0, true);
          this.persistSave();
        },
        onCloseSpectro: () => {
          this.selectedGalaxy = null;
          this.ui.showSpectrograph(null);
        },
        onOpenGuide: () => {
          this.audio.playPing(560);
          this.ui.openWizard(this.currentSector.introWizardId);
        },
        onNextSector: () => {
          if (this.sectorIndex < this.sectors.length - 1) {
            this.selectSector(this.sectorIndex + 1);
          } else {
            this.selectSector(0);
          }
        }
      });
      this.renderer.resize();
      this.bindInputEvents();
      this.hydrateSave();
      this.loadSector(0, false);
      this.registerGameHandle();
      this.ui.updateMuteButton(this.audio.isMuted());
      registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), { intervalMs: 12e3 });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => this.renderer.resize());
      }
      requestAnimationFrame((t) => this.loop(t));
    }
    get currentSector() {
      return this.sectors[this.sectorIndex];
    }
    get currentProbes() {
      const id = this.currentSector.id;
      let list = this.placedProbesBySector.get(id);
      if (!list) {
        list = [];
        this.placedProbesBySector.set(id, list);
      }
      return list;
    }
    async hydrateSave() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (!raw || typeof raw !== "object") return;
        this.points = Number.isFinite(raw.points) ? Math.max(0, Number(raw.points)) : 0;
        this.unlockedSectorIndex = Number.isFinite(raw.unlockedSectorIndex) ? Math.max(0, Math.min(this.sectors.length - 1, Number(raw.unlockedSectorIndex))) : 0;
        if (Array.isArray(raw.seenWizards)) {
          raw.seenWizards.forEach((id) => this.seenWizards.add(String(id)));
        }
        if (Array.isArray(raw.completedSectors)) {
          raw.completedSectors.forEach((id) => this.completedSectors.add(String(id)));
        }
        this.tutorialComplete = Boolean(raw.tutorialComplete);
        this.ui.updateSectorsDropdown(this.sectors, this.sectorIndex, this.unlockedSectorIndex);
        this.refreshHud();
      } catch {
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        points: this.points,
        unlockedSectorIndex: this.unlockedSectorIndex,
        seenWizards: Array.from(this.seenWizards),
        tutorialComplete: this.tutorialComplete,
        completedSectors: Array.from(this.completedSectors)
      };
    }
    persistSave() {
      saveState(SAVE_KEY, this.buildSaveSnapshot()).catch(() => {
      });
    }
    startSurvey() {
      if (this.screen === "playing") return;
      this.audio.unlockAndStartBgm();
      this.audio.playPing(740);
      this.screen = "playing";
      this.ui.hideTitle();
      this.resetView();
      this.setSliceMly(this.currentSector.defaultSliceMly);
      this.ui.updateTutorialStep(this.tutorialStep, this.tutorialComplete);
      this.refreshHud();
    }
    selectSector(index) {
      if (index < 0 || index >= this.sectors.length) return;
      if (index > this.unlockedSectorIndex) {
        this.ui.showToast("Complete the current sector to unlock the next deep-space survey!", "warn");
        this.audio.playError();
        return;
      }
      this.loadSector(index, true);
    }
    loadSector(index, triggerWizard) {
      this.sectorIndex = index;
      const sec = this.currentSector;
      this.sliceMly = sec.defaultSliceMly;
      this.darkEnergyExpanded = false;
      this.darkEnergyBlend = 0;
      this.selectedGalaxy = null;
      this.pendingTapAnchor = null;
      this.filamentDrag = null;
      this.voidDrag = null;
      this.resetView();
      this.ui.updateSectorsDropdown(this.sectors, this.sectorIndex, this.unlockedSectorIndex);
      this.ui.configureSliceRange(sec, this.sliceMly);
      this.ui.showSpectrograph(null);
      this.refreshHud();
      if (triggerWizard && !this.seenWizards.has(sec.introWizardId)) {
        this.seenWizards.add(sec.introWizardId);
        this.ui.openWizard(sec.introWizardId);
        this.persistSave();
      }
    }
    selectTool(tool) {
      this.audio.unlockAndStartBgm();
      this.tool = tool;
      this.pendingTapAnchor = null;
      this.filamentDrag = null;
      this.voidDrag = null;
      this.ui.updateToolButtons(tool);
      this.audio.playPing(tool === "spectrograph" ? 680 : tool === "filament" ? 560 : tool === "void" ? 420 : 500);
      this.canvas.style.cursor = tool === "pan" ? "grab" : "crosshair";
      if (this.screen === "playing") {
        if (tool === "filament" && !this.seenWizards.has("wizard_filament")) {
          this.seenWizards.add("wizard_filament");
          this.ui.openWizard("wizard_filament");
          this.persistSave();
        } else if (tool === "void" && !this.seenWizards.has("wizard_bootes")) {
          this.seenWizards.add("wizard_bootes");
          this.ui.openWizard("wizard_bootes");
          this.persistSave();
        }
      }
    }
    setSliceMly(mly) {
      const sec = this.currentSector;
      const clamped = Math.max(sec.minMly, Math.min(sec.maxMly, Math.round(mly)));
      if (clamped !== this.sliceMly) {
        this.sliceMly = clamped;
        this.ui.updateSliceReadout(this.sliceMly);
        this.audio.playSliceScrub();
        if (!this.tutorialComplete && this.tutorialStep === 2 && Math.abs(this.sliceMly - 700) <= 35) {
          this.tutorialStep = 3;
          this.ui.updateTutorialStep(this.tutorialStep, false);
          this.ui.showToast("Slice aligned at ~700 Mly! The Bo\xF6tes Void is now wide open.", "good");
        }
      }
    }
    toggleDarkEnergyEpoch() {
      this.audio.unlockAndStartBgm();
      this.darkEnergyExpanded = !this.darkEnergyExpanded;
      this.ui.updateEpochButton(this.darkEnergyExpanded);
      this.audio.playPing(this.darkEnergyExpanded ? 340 : 520);
      this.ui.showToast(
        this.darkEnergyExpanded ? "+5 Billion Years: Dark Energy stretches Cosmic Voids wider!" : "Present Cosmic Epoch restored.",
        "info"
      );
    }
    zoomBy(factor) {
      this.zoom = Math.max(0.65, Math.min(2.4, this.zoom * factor));
    }
    resetView() {
      this.camX = 0;
      this.camY = 0;
      this.zoom = 1;
    }
    refreshHud() {
      const scannedCount = this.scannedCountBySector.get(this.currentSector.id) || 0;
      this.progressPct = this.ui.updateHudProgress(this.currentSector, this.points, scannedCount);
      if (this.progressPct >= 100 && !this.completedSectors.has(this.currentSector.id)) {
        this.completedSectors.add(this.currentSector.id);
        if (this.sectorIndex < this.sectors.length - 1) {
          this.unlockedSectorIndex = Math.max(this.unlockedSectorIndex, this.sectorIndex + 1);
        }
        this.ui.updateSectorsDropdown(this.sectors, this.sectorIndex, this.unlockedSectorIndex);
        this.audio.playSectorComplete();
        this.ui.showSectorComplete(this.currentSector, this.sectorIndex < this.sectors.length - 1);
        this.persistSave();
      }
    }
    findNearestGalaxy(worldX, worldY, maxScreenDistPx, anchorsOnly = false) {
      const sec = this.currentSector;
      const halfSlice = sec.sliceThicknessMly * 0.65;
      let best = null;
      let bestDist = maxScreenDistPx;
      const targetScreen = this.renderer.worldToScreen(worldX, worldY, this.camX, this.camY, this.zoom);
      for (const g of sec.galaxies) {
        if (anchorsOnly && !g.isAnchor) continue;
        if (Math.abs(g.zMly - this.sliceMly) > halfSlice) continue;
        const exp = this.renderer.applyExpansion(g.x, g.y, sec, this.darkEnergyBlend);
        const sp = this.renderer.worldToScreen(exp.x, exp.y, this.camX, this.camY, this.zoom);
        const d = Math.hypot(sp.x - targetScreen.x, sp.y - targetScreen.y);
        if (d < bestDist) {
          bestDist = d;
          best = g;
        }
      }
      return best;
    }
    computeVoidUnderdensity(wx, wy, radiusMly) {
      const sec = this.currentSector;
      const sliceHalf = sec.sliceThicknessMly * 0.55;
      let countInside = 0;
      for (const g of sec.galaxies) {
        if (Math.abs(g.zMly - this.sliceMly) > sliceHalf) continue;
        const exp = this.renderer.applyExpansion(g.x, g.y, sec, this.darkEnergyBlend);
        if (Math.hypot(exp.x - wx, exp.y - wy) <= radiusMly) {
          countInside += g.isAnchor ? 3 : 1;
        }
      }
      const area = Math.PI * radiusMly * radiusMly;
      const expected = Math.max(4, area * 62e-5);
      const ratio = countInside / expected;
      return Math.max(0, Math.min(99, Math.round((1 - ratio) * 100)));
    }
    attemptTraceFilament(a, b) {
      if (a.id === b.id) return;
      const sec = this.currentSector;
      const match = sec.targetFilaments.find(
        (f) => f.nodeA === a.id && f.nodeB === b.id || f.nodeA === b.id && f.nodeB === a.id
      );
      if (!match) {
        this.audio.playError();
        this.ui.showToast("No direct filament bridge between those clusters\u2014try adjacent rim nodes!", "warn");
        return;
      }
      if (match.traced) {
        this.ui.showToast(`${match.name} is already mapped!`, "info");
        return;
      }
      match.traced = true;
      this.points += match.points;
      this.audio.playFilamentLock();
      this.pulseRings.push({
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
        color: "#C68BFF",
        age: 0,
        maxAge: 0.9,
        maxRadiusMly: 75
      });
      this.ui.showToast(`Filament Mapped: ${match.name} (+${match.points} PTS)`, "good");
      if (!this.tutorialComplete && this.tutorialStep === 3) {
        this.tutorialStep = 4;
        this.ui.updateTutorialStep(this.tutorialStep, false);
      }
      this.refreshHud();
      this.persistSave();
    }
    finalizeVoidProbe(drag) {
      if (drag.radiusMly < 45) {
        this.ui.showToast("Drag outward farther to measure a Cosmic Void (at least 90 Mly wide).", "info");
        return;
      }
      if (drag.isTooDense) {
        this.audio.playError();
        this.ui.showToast("Too many galaxies inside! Cosmic Voids must be at least 75% underdense.", "warn");
        return;
      }
      const sec = this.currentSector;
      const matchedVoid = sec.targetVoids.find((v) => {
        const centerDist = Math.hypot(drag.worldX - v.x, drag.worldY - v.y);
        const dz = Math.abs(this.sliceMly - v.zMly);
        return centerDist < v.radiusMly * 0.65 && dz < sec.sliceThicknessMly * 0.72 && drag.radiusMly >= v.radiusMly * 0.55 && drag.radiusMly <= v.radiusMly * 1.45;
      });
      if (matchedVoid) {
        if (matchedVoid.mapped) {
          this.ui.showToast(`${matchedVoid.name} is already charted!`, "info");
          return;
        }
        matchedVoid.mapped = true;
        matchedVoid.mappedRadiusMly = Math.round(drag.radiusMly);
        this.points += matchedVoid.points;
        this.currentProbes.push({
          id: `probe_${matchedVoid.id}`,
          x: matchedVoid.x,
          y: matchedVoid.y,
          zMly: matchedVoid.zMly,
          radiusMly: matchedVoid.radiusMly,
          underdensityPct: Math.max(drag.underdensityPct, matchedVoid.targetUnderdensity),
          matchedVoidId: matchedVoid.id,
          name: matchedVoid.name
        });
        this.pulseRings.push({
          x: matchedVoid.x,
          y: matchedVoid.y,
          color: "#57E8FF",
          age: 0,
          maxAge: 1.25,
          maxRadiusMly: matchedVoid.radiusMly * 1.3
        });
        this.audio.playVoidDiscovered();
        this.ui.showToast(
          `${matchedVoid.name} Mapped! \xD8 ~${matchedVoid.radiusMly * 2} Mly (+${matchedVoid.points} PTS)`,
          "good"
        );
        if (!this.tutorialComplete && this.tutorialStep === 4) {
          this.tutorialComplete = true;
          this.ui.updateTutorialStep(0, true);
        }
        this.refreshHud();
        this.persistSave();
      } else {
        this.audio.playError();
        this.ui.showToast("Empty pocket detected\u2014check the Redshift slice markers (cyan dots) for major voids!", "warn");
      }
    }
    inspectGalaxy(g) {
      this.selectedGalaxy = g;
      this.ui.showSpectrograph(g);
      this.audio.playSpectroScan();
      if (!g.scanned) {
        g.scanned = true;
        const cur = this.scannedCountBySector.get(this.currentSector.id) || 0;
        this.scannedCountBySector.set(this.currentSector.id, cur + 1);
        this.points += 45;
        this.pulseRings.push({
          x: g.x,
          y: g.y,
          color: "#57E8FF",
          age: 0,
          maxAge: 0.65,
          maxRadiusMly: 38
        });
        if (!this.tutorialComplete && this.tutorialStep === 1) {
          this.tutorialStep = 2;
          this.ui.updateTutorialStep(this.tutorialStep, false);
        }
        this.refreshHud();
        this.persistSave();
      }
    }
    bindInputEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.ui.isWizardOpen()) return;
        this.audio.unlockAndStartBgm();
        this.canvas.setPointerCapture(e.pointerId);
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activePointers.size === 2) {
          this.filamentDrag = null;
          this.voidDrag = null;
          this.panDrag = null;
          const pts = Array.from(this.activePointers.values());
          this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          return;
        }
        const world = this.renderer.screenToWorld(e.clientX, e.clientY, this.camX, this.camY, this.zoom);
        if (this.tool === "pan" || e.button === 1 || e.button === 2) {
          this.panDrag = { startX: e.clientX, startY: e.clientY, camStartX: this.camX, camStartY: this.camY };
          return;
        }
        if (this.tool === "spectrograph") {
          const hit = this.findNearestGalaxy(world.x, world.y, 28, false);
          if (hit) {
            this.inspectGalaxy(hit);
          } else {
            this.panDrag = { startX: e.clientX, startY: e.clientY, camStartX: this.camX, camStartY: this.camY };
          }
          return;
        }
        if (this.tool === "filament") {
          const anchor = this.findNearestGalaxy(world.x, world.y, 34, true);
          if (anchor) {
            if (this.pendingTapAnchor && this.pendingTapAnchor.id !== anchor.id) {
              this.attemptTraceFilament(this.pendingTapAnchor, anchor);
              this.pendingTapAnchor = null;
              return;
            }
            this.filamentDrag = {
              fromNode: anchor,
              currentWorldX: world.x,
              currentWorldY: world.y,
              hoverTarget: null
            };
            this.audio.playPing(620);
          } else {
            this.pendingTapAnchor = null;
            this.panDrag = { startX: e.clientX, startY: e.clientY, camStartX: this.camX, camStartY: this.camY };
          }
          return;
        }
        if (this.tool === "void") {
          const under = this.computeVoidUnderdensity(world.x, world.y, 25);
          this.voidDrag = {
            worldX: world.x,
            worldY: world.y,
            radiusMly: 25,
            underdensityPct: under,
            isTooDense: under < 75
          };
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.activePointers.has(e.pointerId)) {
          this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (this.activePointers.size === 2) {
          const pts = Array.from(this.activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.lastPinchDist > 0) {
            this.zoomBy(dist / this.lastPinchDist);
          }
          this.lastPinchDist = dist;
          return;
        }
        const world = this.renderer.screenToWorld(e.clientX, e.clientY, this.camX, this.camY, this.zoom);
        if (this.panDrag) {
          const scale = this.renderer.baseScale * this.zoom;
          this.camX = Math.max(-360, Math.min(360, this.panDrag.camStartX - (e.clientX - this.panDrag.startX) / scale));
          this.camY = Math.max(-360, Math.min(360, this.panDrag.camStartY - (e.clientY - this.panDrag.startY) / scale));
          return;
        }
        if (this.filamentDrag) {
          this.filamentDrag.currentWorldX = world.x;
          this.filamentDrag.currentWorldY = world.y;
          const target = this.findNearestGalaxy(world.x, world.y, 34, true);
          this.filamentDrag.hoverTarget = target && target.id !== this.filamentDrag.fromNode.id ? target : null;
          return;
        }
        if (this.voidDrag) {
          const r = Math.max(25, Math.min(240, Math.hypot(world.x - this.voidDrag.worldX, world.y - this.voidDrag.worldY)));
          this.voidDrag.radiusMly = r;
          const under = this.computeVoidUnderdensity(this.voidDrag.worldX, this.voidDrag.worldY, r);
          this.voidDrag.underdensityPct = under;
          this.voidDrag.isTooDense = under < 75;
          this.audio.playVoidScanTick(r);
          return;
        }
        if (this.screen === "playing") {
          this.hoveredGalaxy = this.findNearestGalaxy(world.x, world.y, 24, this.tool === "filament");
        }
      });
      const endPointer = (e) => {
        this.activePointers.delete(e.pointerId);
        if (this.activePointers.size < 2) this.lastPinchDist = 0;
        if (this.panDrag) {
          this.panDrag = null;
        }
        if (this.filamentDrag) {
          if (this.filamentDrag.hoverTarget) {
            this.attemptTraceFilament(this.filamentDrag.fromNode, this.filamentDrag.hoverTarget);
            this.pendingTapAnchor = null;
          } else {
            this.pendingTapAnchor = this.filamentDrag.fromNode;
          }
          this.filamentDrag = null;
        }
        if (this.voidDrag) {
          this.finalizeVoidProbe(this.voidDrag);
          this.voidDrag = null;
        }
      };
      this.canvas.addEventListener("pointerup", endPointer);
      this.canvas.addEventListener("pointercancel", endPointer);
      this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
      this.canvas.addEventListener(
        "wheel",
        (e) => {
          if (this.screen !== "playing") return;
          e.preventDefault();
          if (e.shiftKey) {
            this.setSliceMly(this.sliceMly + (e.deltaY > 0 ? 15 : -15));
          } else {
            this.zoomBy(e.deltaY < 0 ? 1.1 : 0.91);
          }
        },
        { passive: false }
      );
      window.addEventListener("keydown", (e) => {
        this.keys.add(e.code);
        if (this.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
          e.preventDefault();
          this.startSurvey();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.code === "Digit1") this.selectTool("spectrograph");
        else if (e.code === "Digit2") this.selectTool("filament");
        else if (e.code === "Digit3") this.selectTool("void");
        else if (e.code === "Digit4") this.selectTool("pan");
        else if (e.code === "KeyG") this.ui.openGlossary();
        else if (e.code === "KeyM") {
          const muted = this.audio.toggleMute();
          this.ui.updateMuteButton(muted);
        } else if (e.code === "Escape") {
          this.ui.closeWizard();
          this.ui.closeGlossary();
        }
      });
      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.code);
      });
    }
    pollGamepad(dt) {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads && pads[0];
      if (!gp || this.screen !== "playing") return;
      const ax0 = Math.abs(gp.axes[0] || 0) > 0.2 ? gp.axes[0] : 0;
      const ax1 = Math.abs(gp.axes[1] || 0) > 0.2 ? gp.axes[1] : 0;
      const ax3 = Math.abs(gp.axes[3] || 0) > 0.25 ? gp.axes[3] : 0;
      if (ax0 !== 0 || ax1 !== 0) {
        this.camX = Math.max(-360, Math.min(360, this.camX + ax0 * 240 * dt));
        this.camY = Math.max(-360, Math.min(360, this.camY + ax1 * 240 * dt));
      }
      if (ax3 !== 0) {
        this.setSliceMly(this.sliceMly - ax3 * 120 * dt);
      }
    }
    step(dt) {
      const safeDt = Math.min(0.05, Math.max(0, dt));
      this.time += safeDt;
      const targetBlend = this.darkEnergyExpanded ? 1 : 0;
      this.darkEnergyBlend += (targetBlend - this.darkEnergyBlend) * Math.min(1, safeDt * 4.5);
      if (this.screen === "title") {
        this.sliceMly = 700 + Math.sin(this.time * 0.45) * 65;
      } else {
        if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) {
          this.setSliceMly(this.sliceMly + 110 * safeDt);
        }
        if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) {
          this.setSliceMly(this.sliceMly - 110 * safeDt);
        }
        if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) {
          this.camX = Math.max(-360, this.camX - 210 * safeDt);
        }
        if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) {
          this.camX = Math.min(360, this.camX + 210 * safeDt);
        }
        this.pollGamepad(safeDt);
      }
      for (let i = this.pulseRings.length - 1; i >= 0; i--) {
        this.pulseRings[i].age += safeDt;
        if (this.pulseRings[i].age >= this.pulseRings[i].maxAge) {
          this.pulseRings.splice(i, 1);
        }
      }
      this.renderer.render({
        sector: this.currentSector,
        sliceMly: this.sliceMly,
        camX: this.camX,
        camY: this.camY,
        zoom: this.zoom,
        time: this.time,
        tool: this.tool,
        darkEnergyExpanded: this.darkEnergyExpanded,
        darkEnergyBlend: this.darkEnergyBlend,
        selectedGalaxy: this.selectedGalaxy,
        hoveredGalaxy: this.hoveredGalaxy,
        filamentDrag: this.filamentDrag,
        voidDrag: this.voidDrag,
        placedProbes: this.currentProbes,
        pulseRings: this.pulseRings,
        titleShowcase: this.screen === "title"
      });
      this.syncHandleState();
    }
    loop(nowMs) {
      const dt = (nowMs - this.lastFrameMs) / 1e3;
      this.lastFrameMs = nowMs;
      if (!this.paused) {
        this.step(dt);
      }
      requestAnimationFrame((t) => this.loop(t));
    }
    syncHandleState() {
      if (!window.game) return;
      window.game.state.screen = this.screen;
      window.game.state.score = this.points;
      window.game.state.sectorIndex = this.sectorIndex;
      window.game.state.sectorId = this.currentSector.id;
      window.game.state.sliceMly = Math.round(this.sliceMly);
      window.game.state.tool = this.tool;
      window.game.state.progressPct = this.progressPct;
      window.game.state.rank = getCartographerRank(this.points);
      window.game.state.tutorialStep = this.tutorialComplete ? 0 : this.tutorialStep;
      window.game.state.wizardOpen = this.ui.isWizardOpen();
      window.game.state.player = { x: Math.round(this.camX), y: Math.round(this.camY), zMly: Math.round(this.sliceMly) };
    }
    registerGameHandle() {
      window.game = {
        state: {
          screen: this.screen,
          score: this.points,
          lives: 3,
          sectorIndex: this.sectorIndex,
          sectorId: this.currentSector.id,
          sliceMly: Math.round(this.sliceMly),
          tool: this.tool,
          progressPct: this.progressPct,
          rank: getCartographerRank(this.points),
          tutorialStep: this.tutorialStep,
          wizardOpen: false,
          player: { x: 0, y: 0, zMly: Math.round(this.sliceMly) }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) this.step(1 / 60);
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastFrameMs = performance.now();
        },
        startSurvey: () => {
          this.startSurvey();
          this.syncHandleState();
        },
        selectTool: (tool) => {
          this.selectTool(tool);
          this.syncHandleState();
        },
        setSliceMly: (mly) => {
          this.setSliceMly(mly);
          this.syncHandleState();
        },
        selectSector: (index) => {
          this.selectSector(index);
          this.syncHandleState();
        },
        dismissWizard: () => {
          this.ui.closeWizard();
          this.syncHandleState();
        }
      };
    }
  };
  new CosmicVoidCartographerGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9lZHVjYXRpb24udHMiLCAiLi4vc3JjL2RhdGEvc2VjdG9ycy50cyIsICIuLi9zcmMvcmFkYXJSZW5kZXJlci50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeUF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0U2NydWJUaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb3NtaWNfdm9pZF9jYXJ0b2dyYXBoZXJfbXV0ZScsXG4gICAgfSk7XG4gICAgdGhpcy5hdWRpb1xuICAgICAgLmxvYWQoeyBjb3Ntb3M6ICdhc3NldHMvYXVkaW8vYW1iaWVudF9jb3Ntb3MubXAzJyB9KVxuICAgICAgLnRoZW4oKHJlcykgPT4ge1xuICAgICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2Nvc21vcycpO1xuICAgICAgICBpZiAodGhpcy5iZ21Mb2FkZWQgJiYgdGhpcy5iZ21TdGFydGVkICYmICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnY29zbW9zJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuNDIsIGZhZGVNczogOTAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KVxuICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgdGhpcy5iZ21Mb2FkZWQgPSBmYWxzZTtcbiAgICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIGlmICh0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdjb3Ntb3MnLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40MiwgZmFkZU1zOiAxMjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21Mb2FkZWQgJiYgdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2Nvc21vcycsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjQyLCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEJ1cygpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBvdXQ6IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCBjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyBjdHgsIG91dCB9O1xuICB9XG5cbiAgcGxheVBpbmcoZnJlcSA9IDY2MCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShmcmVxICogMS4xOCwgbm93ICsgMC4xNCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE2LCBub3cgKyAwLjAxNSk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjQpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMjUpO1xuICB9XG5cbiAgcGxheVNwZWN0cm9TY2FuKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGZyZXFzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTldO1xuICAgIGZyZXFzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDQ1O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMiwgdCArIDAuMDE1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4xOCk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMTkpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheUZpbGFtZW50TG9jaygpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFs0NDAsIDU1NC4zNywgNjU5LjI1LCA4ODBdO1xuICAgIG5vdGVzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSBpZHggJSAyID09PSAwID8gJ3NpbmUnIDogJ3RyaWFuZ2xlJztcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA1O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgdCArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjM2KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4zOCk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5Vm9pZFNjYW5UaWNrKHJhZGl1c01seTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IG5vd01zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgaWYgKG5vd01zIC0gdGhpcy5sYXN0U2NydWJUaW1lIDwgOTApIHJldHVybjtcbiAgICB0aGlzLmxhc3RTY3J1YlRpbWUgPSBub3dNcztcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgY29uc3QgYmFzZUZyZXEgPSBNYXRoLm1heCgxMzAsIDMxMCAtIHJhZGl1c01seSAqIDAuNzUpO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoYmFzZUZyZXEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjA5LCBub3cgKyAwLjAxNSk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTIpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTMpO1xuICB9XG5cbiAgcGxheVZvaWREaXNjb3ZlcmVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIC8vIFJlc29uYW50IGRlZXAtc3BhY2UgZGlzY292ZXJ5IGNob3JkXG4gICAgY29uc3Qgbm90ZXMgPSBbMjIwLCAzMjkuNjMsIDQ0MCwgNjU5LjI1LCA4ODBdO1xuICAgIG5vdGVzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSBpZHggPCAyID8gJ3NpbmUnIDogJ3RyaWFuZ2xlJztcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA2O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMywgdCArIDAuMDQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjc1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC43OCk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5U2xpY2VTY3J1YigpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3Qgbm93TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RTY3J1YlRpbWUgPCA1NSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFNjcnViVGltZSA9IG5vd01zO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjgwLCBub3cgKyAwLjA0KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wNSwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNDUpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDUpO1xuICB9XG5cbiAgcGxheUVycm9yKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIFsxODAsIDE0NV0uZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wOTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMDcsIHQgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMTEpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjEyKTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlTZWN0b3JDb21wbGV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFsyOTMuNjYsIDQ0MCwgNTg3LjMzLCA3MzkuOTksIDg4MCwgMTE3NC42Nl07XG4gICAgbm90ZXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA3NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIHQgKyAwLjAzKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC44NSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuODgpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdFdpemFyZCwgRGlhZ3JhbUtpbmQsIEdsb3NzYXJ5VGVybSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX1RFUk1TOiBHbG9zc2FyeVRlcm1bXSA9IFtcbiAge1xuICAgIHRlcm06ICdDb3NtaWMgV2ViJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBnaWdhbnRpYyAzRCBzcG9uZ2UtbGlrZSBwYXR0ZXJuIG9mIG1hdHRlciBhY3Jvc3MgdGhlIHVuaXZlcnNlLCBtYWRlIG9mIGJyaWdodCBnYWxheHkgdGhyZWFkcyAoZmlsYW1lbnRzKSB3cmFwcGVkIGFyb3VuZCB2YXN0IGRhcmsgZW1wdHkgYnViYmxlcyAodm9pZHMpLicsXG4gICAgYW5hbG9neTogJ1RoaW5rIG9mIHNvYXAgZm9hbSBpbiBhIHNpbms6IGdhbGF4aWVzIHNpdCBhbG9uZyB0aGUgZ2xvd2luZyBzb2FwIHdhbGxzLCB3aGlsZSB0aGUgYWlyIGluc2lkZSBlYWNoIGJ1YmJsZSBpcyBhIENvc21pYyBWb2lkLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQ29zbWljIFZvaWQnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQW4gZW5vcm1vdXMgcmVnaW9uIG9mIHNwYWNlXHUyMDE0b2Z0ZW4gMTAwIHRvIDM1MCsgbWlsbGlvbiBsaWdodC15ZWFycyB3aWRlXHUyMDE0dGhhdCBjb250YWlucyB2ZXJ5IGZldyBnYWxheGllcyBjb21wYXJlZCB0byB0aGUgcmVzdCBvZiB0aGUgdW5pdmVyc2UuJyxcbiAgICBhbmFsb2d5OiAnSW1hZ2luZSBhbiBvY2VhbiB3aGVyZSBhbG1vc3QgYWxsIHRoZSBjaXRpZXMgc2l0IG9uIHRoaW4gcmluZ3Mgb2YgaXNsYW5kcywgbGVhdmluZyBnaWdhbnRpYyBlbXB0eSBzdHJldGNoZXMgb2YgZGFyayB3YXRlciBpbiBiZXR3ZWVuLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQm9cdTAwRjZ0ZXMgVm9pZCcsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdPbmUgb2YgdGhlIGxhcmdlc3Qga25vd24gQ29zbWljIFZvaWRzLCByb3VnaGx5IDMzMCBtaWxsaW9uIGxpZ2h0LXllYXJzIGFjcm9zcyBhbmQgNzAwIG1pbGxpb24gbGlnaHQteWVhcnMgYXdheS4gT25seSBhYm91dCA2MCBnYWxheGllcyBoYXZlIGJlZW4gZm91bmQgaW5zaWRlIGl0IHdoZXJlIH4yLDAwMCB3b3VsZCBub3JtYWxseSBleGlzdC4nLFxuICAgIGFuYWxvZ3k6ICdJZiBvdXIgTWlsa3kgV2F5IHdlcmUgaW4gdGhlIGNlbnRlciBvZiB0aGUgQm9cdTAwRjZ0ZXMgVm9pZCwgaHVtYW5zIHdvdWxkIG5vdCBoYXZlIGtub3duIG90aGVyIGdhbGF4aWVzIGV4aXN0ZWQgdW50aWwgdGhlIDE5NjBzIScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnR2FsYXh5IEZpbGFtZW50JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgbG9uZywgbHVtaW5vdXMgYnJpZGdlIG9mIGdhbGF4aWVzIGFuZCBkYXJrIG1hdHRlciBwdWxsZWQgdG9nZXRoZXIgYnkgZ3Jhdml0eSwgY29ubmVjdGluZyBnaWFudCBnYWxheHkgY2x1c3RlcnMgYWNyb3NzIGh1bmRyZWRzIG9mIG1pbGxpb25zIG9mIGxpZ2h0LXllYXJzLicsXG4gICAgYW5hbG9neTogJ0xpa2UgY29zbWljIGhpZ2h3YXlzIG9mIHN0YXJsaWdodCBsaW5raW5nIGh1Z2UgbWV0cm9wb2xpdGFuIGdhbGF4eSBjbHVzdGVycyB0b2dldGhlci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1JlZHNoaWZ0ICh6KScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgc3RyZXRjaGluZyBvZiBsaWdodCB3YXZlcyB0b3dhcmQgdGhlIHJlZCBlbmQgb2YgdGhlIHJhaW5ib3cgYXMgc3BhY2UgZXhwYW5kcy4gRmFydGhlciBnYWxheGllcyBhcmUgbW92aW5nIGF3YXkgZmFzdGVyIGFuZCBoYXZlIGEgaGlnaGVyIHJlZHNoaWZ0ICh6KS4nLFxuICAgIGFuYWxvZ3k6ICdMaWtlIGFuIGFtYnVsYW5jZSBzaXJlbiBzb3VuZGluZyBsb3dlciBpbiBwaXRjaCBhcyBpdCBkcml2ZXMgYXdheSBmcm9tIHlvdVx1MjAxNGV4Y2VwdCB3aXRoIGxpZ2h0IHdhdmVzIGluc3RlYWQgb2Ygc291bmQhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdMaWdodC1ZZWFyIChNbHkpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBkaXN0YW5jZSBsaWdodCB0cmF2ZWxzIGluIG9uZSBFYXJ0aCB5ZWFyICh+OS41IHRyaWxsaW9uIGttKS4gQXN0cm9ub21lcnMgdXNlIE1seSAoTWlsbGlvbiBMaWdodC1ZZWFycykgdG8gbWVhc3VyZSB0aGUgQ29zbWljIFdlYi4nLFxuICAgIGFuYWxvZ3k6ICdMaWdodCBjaXJjbGVzIEVhcnRoIDcuNSB0aW1lcyBpbiBvbmUgc2Vjb25kXHUyMDE0eWV0IGl0IHRha2VzIDMzMCBNSUxMSU9OIHllYXJzIGp1c3QgdG8gY3Jvc3MgdGhlIEJvXHUwMEY2dGVzIFZvaWQhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdTbG9hbiBHcmVhdCBXYWxsJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgY29sb3NzYWwgc2hlZXQtbGlrZSB3YWxsIG9mIGdhbGF4eSBzdXBlcmNsdXN0ZXJzIHN0cmV0Y2hpbmcgfjEuMzggYmlsbGlvbiBsaWdodC15ZWFycyBhY3Jvc3NcdTIwMTRvbmUgb2YgdGhlIGxhcmdlc3Qgc3RydWN0dXJlcyBldmVyIG1hcHBlZCBpbiB0aGUgdW5pdmVyc2UuJyxcbiAgICBhbmFsb2d5OiAnQSBza3lzY3JhcGVyLXNpemVkIG1vdW50YWluIHJpZGdlIG9mIGdhbGF4aWVzIHN0YW5kaW5nIHJpZ2h0IG5leHQgdG8gZGVlcCwgZW1wdHkgY29zbWljIHZhbGxleXMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdEYXJrIEVuZXJneScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIG15c3RlcmlvdXMgZW5lcmd5IHdvdmVuIGludG8gZW1wdHkgc3BhY2UgdGhhdCBtYWtlcyB0aGUgdW5pdmVyc2UgZXhwYW5kIGZhc3RlciBhbmQgZmFzdGVyIG92ZXIgdGltZSwgc3RyZXRjaGluZyBDb3NtaWMgVm9pZHMgZXZlbiB3aWRlciBhbmQgZW1wdGllci4nLFxuICAgIGFuYWxvZ3k6ICdHcmF2aXR5IHRyaWVzIHRvIHB1bGwgZ2FsYXhpZXMgdG9nZXRoZXIgbGlrZSBtYWduZXRzLCB3aGlsZSBEYXJrIEVuZXJneSBnZW50bHkgaW5mbGF0ZXMgdGhlIGVtcHR5IHNwYWNlIGluc2lkZSB2b2lkcyBsaWtlIGEgcmlzaW5nIGxvYWYgb2YgYnJlYWQuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdTcGVjdHJvZ3JhcGgnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBzY2llbnRpZmljIGluc3RydW1lbnQgYXR0YWNoZWQgdG8gYSB0ZWxlc2NvcGUgdGhhdCBzcGxpdHMgZ2FsYXh5IGxpZ2h0IGludG8gYSByYWluYm93IHNwZWN0cnVtIHNvIGFzdHJvbm9tZXJzIGNhbiBtZWFzdXJlIFJlZHNoaWZ0IGFuZCBjYWxjdWxhdGUgM0QgZGlzdGFuY2UuJyxcbiAgICBhbmFsb2d5OiAnQSBoaWdoLXByZWNpc2lvbiBjb3NtaWMgcHJpc20gdGhhdCBhY3RzIGxpa2UgYSBzcGFjZSByYWRhciBndW4gZm9yIGdhbGF4aWVzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnVW5kZXJkZW5zaXR5JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0hvdyBlbXB0eSBhIHJlZ2lvbiBvZiBzcGFjZSBpcyBjb21wYXJlZCB0byB0aGUgY29zbWljIGF2ZXJhZ2UuIEEgdm9pZCB3aXRoIDkwJSB1bmRlcmRlbnNpdHkgaGFzIG9ubHkgb25lLXRlbnRoIHRoZSBub3JtYWwgbnVtYmVyIG9mIGdhbGF4aWVzLicsXG4gICAgYW5hbG9neTogJ0EgbmVhcmx5IGVtcHR5IHRoZWF0ZXIgd2l0aCA5IG91dCBvZiAxMCBzZWF0cyB2YWNhbnQuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX1dJWkFSRFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRXaXphcmQ+ID0ge1xuICB3aXphcmRfd2VsY29tZToge1xuICAgIGlkOiAnd2l6YXJkX3dlbGNvbWUnLFxuICAgIGJhZGdlOiAnTWlzc2lvbiBCcmllZmluZyBcdTAwQjcgU2VjdG9yIDEnLFxuICAgIHBhZ2VzOiBbXG4gICAgICB7XG4gICAgICAgIGhlYWRpbmc6ICdXZWxjb21lIHRvIHRoZSBDb3NtaWMgU3BvbmdlJyxcbiAgICAgICAgYm9keTogJ1doZW4gYXN0cm9ub21lcnMgem9vbSBvdXQgaHVuZHJlZHMgb2YgbWlsbGlvbnMgb2YgbGlnaHQteWVhcnMsIGdhbGF4aWVzIGFyZSBub3Qgc2NhdHRlcmVkIGV2ZW5seS4gR3Jhdml0eSBwdWxscyB0aGVtIGludG8gZ2xvd2luZyB2aW9sZXQgdGhyZWFkcyBjYWxsZWQgRmlsYW1lbnRzLCB3cmFwcGVkIGFyb3VuZCBnaWFudCBwaXRjaC1ibGFjayBidWJibGVzIGNhbGxlZCBDb3NtaWMgVm9pZHMuJyxcbiAgICAgICAgYW5hbG9neTogJ0ltYWdpbmUgbG9va2luZyBhdCBhIGdsb3dpbmcga2l0Y2hlbiBzcG9uZ2UgaW4gdGhlIGRhcms6IGdhbGF4aWVzIGxpdmUgb24gdGhlIHNwb25nZSB3YWxscywgYW5kIHRoZSBob2xsb3cgaG9sZXMgaW5zaWRlIGFyZSBDb3NtaWMgVm9pZHMuJyxcbiAgICAgICAgZGlhZ3JhbTogJ3JhZGFyJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGhlYWRpbmc6ICdZb3VyIDNEIFJlZHNoaWZ0IFJhZGFyJyxcbiAgICAgICAgYm9keTogJ1JlYWwgc2t5IHN1cnZleXMgbWFwIHNwYWNlIGluIDNEIGRlcHRoIHNsaWNlcyB1c2luZyBSZWRzaGlmdCAoeikuIEFzIHlvdSBzY3J1YiB0aGUgUmVkc2hpZnQgU2xpZGVyIGF0IHRoZSBib3R0b20sIHlvdSBzbGljZSBkZWVwZXIgaW50byB0aGUgdW5pdmVyc2UgaW4gTWlsbGlvbiBMaWdodC1ZZWFycyAoTWx5KVx1MjAxNHJldmVhbGluZyBkaWZmZXJlbnQgZmlsYW1lbnRzIGFuZCBoaWRkZW4gdm9pZHMgYXQgZWFjaCBkZXB0aCEnLFxuICAgICAgICBhbmFsb2d5OiAnSnVzdCBsaWtlIHNjcm9sbGluZyB0aHJvdWdoIE1SSSBzY2FuIGxheWVycyB0byBzZWUgaW5zaWRlIGEgM0Qgb2JqZWN0LCBzY3J1YmJpbmcgUmVkc2hpZnQgbGV0cyB5b3UgZXhwbG9yZSB0aGUgM0QgdW5pdmVyc2UgbGF5ZXIgYnkgbGF5ZXIuJyxcbiAgICAgICAgZGlhZ3JhbTogJ3JlZHNoaWZ0JyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAgd2l6YXJkX2ZpbGFtZW50OiB7XG4gICAgaWQ6ICd3aXphcmRfZmlsYW1lbnQnLFxuICAgIGJhZGdlOiAnQ2FydG9ncmFwaHkgVG9vbCBcdTAwQjcgRmlsYW1lbnRzJyxcbiAgICBwYWdlczogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnVHJhY2luZyBDb3NtaWMgRmlsYW1lbnRzJyxcbiAgICAgICAgYm9keTogJ0dhbGF4aWVzIGdhdGhlciBpbiBkZW5zZSBodWJzIGNhbGxlZCBDbHVzdGVycyAobWFya2VkIHdpdGggcHVsc2luZyBjeWFuLXZpb2xldCByaW5ncykuIEJldHdlZW4gY2x1c3RlcnMsIGdyYXZpdHkgZHJhd3MgbG9uZyBicmlkZ2VzIG9mIGdhbGF4aWVzIGNhbGxlZCBGaWxhbWVudHMuIERyYWcgZnJvbSBvbmUgYW5jaG9yIGNsdXN0ZXIgdG8gYW5vdGhlclx1MjAxNG9yIHRhcCB0d28gYW5jaG9yc1x1MjAxNHRvIHRyYWNlIGVhY2ggYnJpZGdlLicsXG4gICAgICAgIGFuYWxvZ3k6ICdUaGluayBvZiBnbG93aW5nIHNwaWRlcndlYiBzdHJhbmRzIGNvbm5lY3RpbmcgYnJpZ2h0IGRld2Ryb3BzIGluIHRoZSBuaWdodC4nLFxuICAgICAgICBkaWFncmFtOiAnZmlsYW1lbnQnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB3aXphcmRfYm9vdGVzOiB7XG4gICAgaWQ6ICd3aXphcmRfYm9vdGVzJyxcbiAgICBiYWRnZTogJ0RlZXAgU3BhY2UgRGlzY292ZXJ5IFx1MDBCNyBCb1x1MDBGNnRlcyBWb2lkJyxcbiAgICBwYWdlczogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnU2Nhbm5pbmcgdGhlIEVtcHRpZXN0IFBsYWNlcyBpbiBFeGlzdGVuY2UnLFxuICAgICAgICBib2R5OiAnV2l0aCB0aGUgVm9pZCBTY2FubmVyIHRvb2wsIHByZXNzIGFuZCBkcmFnIG91dHdhcmQgaW5zaWRlIGEgcGl0Y2gtYmxhY2sgZW1wdHkgcG9ja2V0IG9mIHNwYWNlLiBZb3VyIHByb2JlIG1lYXN1cmVzIHRoZSBidWJibGUgZGlhbWV0ZXIgaW4gTWx5IGFuZCBpdHMgVW5kZXJkZW5zaXR5ICglIGVtcHRpbmVzcykuIElmIHRvbyBtYW55IGdhbGF4aWVzIHNpdCBpbnNpZGUsIHRoZSByZWdpb24gaXMgdG9vIGRlbnNlIHRvIGJlIGEgdm9pZCEnLFxuICAgICAgICBhbmFsb2d5OiAnQm9cdTAwRjZ0ZXMgVm9pZCBpcyB+MzMwIG1pbGxpb24gbGlnaHQteWVhcnMgd2lkZS4gSWYgRWFydGggbGl2ZWQgaW4gaXRzIGNlbnRlciwgd2Ugd291bGRuXHUyMDE5dCBoYXZlIGRpc2NvdmVyZWQgb3RoZXIgZ2FsYXhpZXMgZXhpc3RlZCB1bnRpbCB0aGUgMTk2MHMhJyxcbiAgICAgICAgZGlhZ3JhbTogJ3ZvaWQnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB3aXphcmRfc2xvYW46IHtcbiAgICBpZDogJ3dpemFyZF9zbG9hbicsXG4gICAgYmFkZ2U6ICdNaXNzaW9uIEJyaWVmaW5nIFx1MDBCNyBTZWN0b3IgMicsXG4gICAgcGFnZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ1RoZSBTbG9hbiBHcmVhdCBXYWxsJyxcbiAgICAgICAgYm9keTogJ1dlbGNvbWUgdG8gU2VjdG9yIDIhIEF0IH4xLDAwMCBNbHkgZGVwdGggbGllcyBvbmUgb2YgdGhlIGxhcmdlc3Qgc3RydWN0dXJlcyBldmVyIG1hcHBlZDogYSBtYXNzaXZlIGFyYyBvZiBnYWxheHkgc3VwZXJjbHVzdGVycyBpbnNwaXJlZCBieSB0aGUgU2xvYW4gR3JlYXQgV2FsbCwgc3RyZXRjaGluZyBvdmVyIGEgYmlsbGlvbiBsaWdodC15ZWFycyBhY3Jvc3MuJyxcbiAgICAgICAgYW5hbG9neTogJ1doZXJlIGdyYXZpdHkgd2lucyB0aGUgY29zbWljIHR1Zy1vZi13YXIsIGdhbGF4aWVzIHBpbGUgdXAgaW50byBnaWdhbnRpYyBnbG93aW5nIG1vdW50YWluIHdhbGxzXHUyMDE0bGVhdmluZyBkZWVwIGRhcmsgdm9pZHMgcmlnaHQgYmVzaWRlIHRoZW0uJyxcbiAgICAgICAgZGlhZ3JhbTogJ3dhbGwnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB3aXphcmRfZGFya19lbmVyZ3k6IHtcbiAgICBpZDogJ3dpemFyZF9kYXJrX2VuZXJneScsXG4gICAgYmFkZ2U6ICdNaXNzaW9uIEJyaWVmaW5nIFx1MDBCNyBTZWN0b3IgMycsXG4gICAgcGFnZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0dyYXZpdHkgdnMuIERhcmsgRW5lcmd5JyxcbiAgICAgICAgYm9keTogJ0luIHRoaXMgZGVlcC1yZWRzaGlmdCBzdXJ2ZXksIHlvdSBjYW4gdG9nZ2xlIFwiKzUgR3lyIEV4cGFuc2lvblwiIHRvIHNlZSB0aGUgdW5pdmVyc2VcdTIwMTlzIGZ1dHVyZS4gR3Jhdml0eSBwdWxscyBnYWxheGllcyB0aWdodGVyIG9udG8gZmlsYW1lbnRzLCB3aGlsZSBEYXJrIEVuZXJneSBzdHJldGNoZXMgZW1wdHkgc3BhY2VcdTIwMTRtYWtpbmcgQ29zbWljIFZvaWRzIGdyb3cgZXZlbiB3aWRlciBhbmQgbG9uZWxpZXIgb3ZlciBiaWxsaW9ucyBvZiB5ZWFycy4nLFxuICAgICAgICBhbmFsb2d5OiAnUGljdHVyZSByYWlzaW5zIGluIHJpc2luZyBicmVhZCBkb3VnaDogYXMgdGhlIGRvdWdoIChzcGFjZSkgZXhwYW5kcywgdGhlIGVtcHR5IGJ1YmJsZXMgZ3JvdyBiaWdnZXIgYW5kIHB1c2ggZ2FsYXh5IHdhbGxzIGZhcnRoZXIgYXBhcnQuJyxcbiAgICAgICAgZGlhZ3JhbTogJ2RhcmtfZW5lcmd5JyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHV0b3JpYWxTdGVwSW5mbyB7XG4gIHN0ZXA6IG51bWJlcjtcbiAgdGV4dDogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcEluZm9bXSA9IFtcbiAge1xuICAgIHN0ZXA6IDEsXG4gICAgdGV4dDogJzxzdHJvbmc+U3BlY3Ryb2dyYXBoOjwvc3Ryb25nPiBUYXAgYW55IGdsb3dpbmcgZ2FsYXh5IG9uIHRoZSByYWRhciB0byBtZWFzdXJlIGl0cyBSZWRzaGlmdCAoeikgYW5kIDNEIGRpc3RhbmNlLicsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAyLFxuICAgIHRleHQ6ICc8c3Ryb25nPjNEIERlcHRoIFNsaWNlOjwvc3Ryb25nPiBEcmFnIHRoZSBSZWRzaGlmdCBTbGlkZXIgdG93YXJkIDxzdHJvbmc+fjcwMCBNbHk8L3N0cm9uZz4gdG8gc2xpY2UgcmlnaHQgdGhyb3VnaCB0aGUgY2VudGVyIG9mIHRoZSBCb1x1MDBGNnRlcyBWb2lkLicsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAzLFxuICAgIHRleHQ6ICc8c3Ryb25nPlRyYWNlIGEgRmlsYW1lbnQ6PC9zdHJvbmc+IFNlbGVjdCA8c3Ryb25nPkZpbGFtZW50PC9zdHJvbmc+ICgyKSwgdGhlbiBkcmFnIGJldHdlZW4gdHdvIHB1bHNpbmcgYW5jaG9yIGNsdXN0ZXJzIChvciB0YXAgYm90aCkgdG8gbWFwIGEgYnJpZGdlLicsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiA0LFxuICAgIHRleHQ6ICc8c3Ryb25nPlNjYW4gdGhlIEJvXHUwMEY2dGVzIFZvaWQ6PC9zdHJvbmc+IFNlbGVjdCA8c3Ryb25nPlZvaWQgU2Nhbjwvc3Ryb25nPiAoMyksIHRoZW4gcHJlc3MgJmFtcDsgZHJhZyBvdXR3YXJkIGluc2lkZSB0aGUgZ2lhbnQgZGFyayBjZW50ZXIgdG8gbWVhc3VyZSB0aGUgdm9pZCEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlcldpemFyZERpYWdyYW1Tdmcoa2luZDogRGlhZ3JhbUtpbmQpOiBzdHJpbmcge1xuICBzd2l0Y2ggKGtpbmQpIHtcbiAgICBjYXNlICdyYWRhcic6XG4gICAgICByZXR1cm4gYDxzdmcgdmlld0JveD1cIjAgMCAzNjAgMTAwXCIgd2lkdGg9XCIxMDAlXCIgaGVpZ2h0PVwiMTAwJVwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMTgwXCIgY3k9XCI1MFwiIHI9XCI0MlwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiIzZkNDhiOFwiIHN0cm9rZS1vcGFjaXR5PVwiMC40NVwiIHN0cm9rZS1kYXNoYXJyYXk9XCIzIDNcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIxODBcIiBjeT1cIjUwXCIgcj1cIjI0XCIgZmlsbD1cIiMwNjA1MEJcIiBzdHJva2U9XCIjNTdFOEZGXCIgc3Ryb2tlLW9wYWNpdHk9XCIwLjZcIiBzdHJva2UtZGFzaGFycmF5PVwiNCAzXCIvPlxuICAgICAgICA8cGF0aCBkPVwiTTkwIDY4IFExMzUgMjAgMTgwIDE4IFEyMzAgMTggMjcyIDY0IFEyMjUgODggMTgwIDg2IFExMzAgODUgOTAgNjggWlwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI0M1ODZGRlwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjEwNVwiIGN5PVwiNTJcIiByPVwiNFwiIGZpbGw9XCIjNTdFOEZGXCIvPjxjaXJjbGUgY3g9XCIxODBcIiBjeT1cIjE4XCIgcj1cIjQuNVwiIGZpbGw9XCIjRjBCNUZGXCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMjU1XCIgY3k9XCI1MFwiIHI9XCI0XCIgZmlsbD1cIiM1N0U4RkZcIi8+PGNpcmNsZSBjeD1cIjE4MFwiIGN5PVwiODZcIiByPVwiNFwiIGZpbGw9XCIjQzU4NkZGXCIvPlxuICAgICAgICA8dGV4dCB4PVwiMTgwXCIgeT1cIjU0XCIgZmlsbD1cIiM1N0U4RkZcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj5DT1NNSUMgVk9JRDwvdGV4dD5cbiAgICAgICAgPHRleHQgeD1cIjI5NVwiIHk9XCIzNFwiIGZpbGw9XCIjRDlCOEZGXCIgZm9udC1zaXplPVwiOVwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCI+RklMQU1FTlRTPC90ZXh0PlxuICAgICAgPC9zdmc+YDtcbiAgICBjYXNlICdyZWRzaGlmdCc6XG4gICAgICByZXR1cm4gYDxzdmcgdmlld0JveD1cIjAgMCAzNjAgMTAwXCIgd2lkdGg9XCIxMDAlXCIgaGVpZ2h0PVwiMTAwJVwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPlxuICAgICAgICA8ZGVmcz5cbiAgICAgICAgICA8bGluZWFyR3JhZGllbnQgaWQ9XCJyc0dyYWRcIiB4MT1cIjBcIiB5MT1cIjBcIiB4Mj1cIjFcIiB5Mj1cIjBcIj5cbiAgICAgICAgICAgIDxzdG9wIG9mZnNldD1cIjAlXCIgc3RvcC1jb2xvcj1cIiM1N0U4RkZcIi8+XG4gICAgICAgICAgICA8c3RvcCBvZmZzZXQ9XCI1MCVcIiBzdG9wLWNvbG9yPVwiI0M1ODZGRlwiLz5cbiAgICAgICAgICAgIDxzdG9wIG9mZnNldD1cIjEwMCVcIiBzdG9wLWNvbG9yPVwiI0ZGNUU3RVwiLz5cbiAgICAgICAgICA8L2xpbmVhckdyYWRpZW50PlxuICAgICAgICA8L2RlZnM+XG4gICAgICAgIDxwYXRoIGQ9XCJNMjQgNTAgUTMyIDI1IDQwIDUwIFQ1NiA1MCBUNzIgNTAgVDkyIDUwIFQxMTggNTAgVDE1MiA1MCBUMTk2IDUwIFQyNTQgNTAgVDMzMCA1MFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwidXJsKCNyc0dyYWQpXCIgc3Ryb2tlLXdpZHRoPVwiM1wiLz5cbiAgICAgICAgPHRleHQgeD1cIjI0XCIgeT1cIjg0XCIgZmlsbD1cIiM1N0U4RkZcIiBmb250LXNpemU9XCI5LjVcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiPk5FQVIgKExvdyB6KTwvdGV4dD5cbiAgICAgICAgPHRleHQgeD1cIjI0MFwiIHk9XCI4NFwiIGZpbGw9XCIjRkY2QjhBXCIgZm9udC1zaXplPVwiOS41XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIj5GQVIgKEhpZ2ggUmVkc2hpZnQgeik8L3RleHQ+XG4gICAgICA8L3N2Zz5gO1xuICAgIGNhc2UgJ2ZpbGFtZW50JzpcbiAgICAgIHJldHVybiBgPHN2ZyB2aWV3Qm94PVwiMCAwIDM2MCAxMDBcIiB3aWR0aD1cIjEwMCVcIiBoZWlnaHQ9XCIxMDAlXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+XG4gICAgICAgIDxsaW5lIHgxPVwiODBcIiB5MT1cIjUyXCIgeDI9XCIyODBcIiB5Mj1cIjQ4XCIgc3Ryb2tlPVwiI0M1ODZGRlwiIHN0cm9rZS13aWR0aD1cIjVcIiBzdHJva2Utb3BhY2l0eT1cIjAuMzVcIi8+XG4gICAgICAgIDxsaW5lIHgxPVwiODBcIiB5MT1cIjUyXCIgeDI9XCIyODBcIiB5Mj1cIjQ4XCIgc3Ryb2tlPVwiIzU3RThGRlwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtZGFzaGFycmF5PVwiNiA0XCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiODBcIiBjeT1cIjUyXCIgcj1cIjE0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjNTdFOEZGXCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiODBcIiBjeT1cIjUyXCIgcj1cIjZcIiBmaWxsPVwiI0ZGRkZGRlwiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjI4MFwiIGN5PVwiNDhcIiByPVwiMTRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiM1N0U4RkZcIiBzdHJva2Utd2lkdGg9XCIxLjVcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIyODBcIiBjeT1cIjQ4XCIgcj1cIjZcIiBmaWxsPVwiI0ZGRkZGRlwiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjEzNVwiIGN5PVwiNTFcIiByPVwiMi41XCIgZmlsbD1cIiNFM0I4RkZcIi8+PGNpcmNsZSBjeD1cIjE4MFwiIGN5PVwiNDlcIiByPVwiM1wiIGZpbGw9XCIjRkZGRkZGXCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMjI1XCIgY3k9XCI1MFwiIHI9XCIyLjVcIiBmaWxsPVwiI0UzQjhGRlwiLz5cbiAgICAgICAgPHRleHQgeD1cIjE4MFwiIHk9XCI4NlwiIGZpbGw9XCIjRDlCOEZGXCIgZm9udC1zaXplPVwiMTBcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+RFJBRyBDTFVTVEVSIFRPIENMVVNURVI8L3RleHQ+XG4gICAgICA8L3N2Zz5gO1xuICAgIGNhc2UgJ3ZvaWQnOlxuICAgICAgcmV0dXJuIGA8c3ZnIHZpZXdCb3g9XCIwIDAgMzYwIDEwMFwiIHdpZHRoPVwiMTAwJVwiIGhlaWdodD1cIjEwMCVcIiBhcmlhLWhpZGRlbj1cInRydWVcIj5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjE4MFwiIGN5PVwiNTBcIiByPVwiMzhcIiBmaWxsPVwiIzA0MDMwOFwiIHN0cm9rZT1cIiM1N0U4RkZcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWRhc2hhcnJheT1cIjUgNFwiLz5cbiAgICAgICAgPGxpbmUgeDE9XCIxNDJcIiB5MT1cIjUwXCIgeDI9XCIyMThcIiB5Mj1cIjUwXCIgc3Ryb2tlPVwiIzU3RThGRlwiIHN0cm9rZS13aWR0aD1cIjEuMlwiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjEwNVwiIGN5PVwiMjRcIiByPVwiM1wiIGZpbGw9XCIjQzU4NkZGXCIvPjxjaXJjbGUgY3g9XCIyNTVcIiBjeT1cIjI4XCIgcj1cIjMuNVwiIGZpbGw9XCIjQzU4NkZGXCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMTE4XCIgY3k9XCI3NlwiIHI9XCIzXCIgZmlsbD1cIiNFQTZCRkZcIi8+PGNpcmNsZSBjeD1cIjI1MFwiIGN5PVwiNzZcIiByPVwiM1wiIGZpbGw9XCIjQzU4NkZGXCIvPlxuICAgICAgICA8dGV4dCB4PVwiMTgwXCIgeT1cIjQ2XCIgZmlsbD1cIiNGRkZGRkZcIiBmb250LXNpemU9XCIxMC41XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiPjMzMCBNbHk8L3RleHQ+XG4gICAgICAgIDx0ZXh0IHg9XCIxODBcIiB5PVwiNjJcIiBmaWxsPVwiIzZCRkZCOFwiIGZvbnQtc2l6ZT1cIjlcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCI+OTIlIEVNUFRZPC90ZXh0PlxuICAgICAgPC9zdmc+YDtcbiAgICBjYXNlICd3YWxsJzpcbiAgICAgIHJldHVybiBgPHN2ZyB2aWV3Qm94PVwiMCAwIDM2MCAxMDBcIiB3aWR0aD1cIjEwMCVcIiBoZWlnaHQ9XCIxMDAlXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+XG4gICAgICAgIDxwYXRoIGQ9XCJNNDAgNzIgUTE4MCAxMiAzMjAgNjhcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiNFQTZCRkZcIiBzdHJva2Utd2lkdGg9XCIxMFwiIHN0cm9rZS1vcGFjaXR5PVwiMC4yNVwiLz5cbiAgICAgICAgPHBhdGggZD1cIk00MCA3MiBRMTgwIDEyIDMyMCA2OFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI0U1QzRGRlwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjk1XCIgY3k9XCI0OFwiIHI9XCI0XCIgZmlsbD1cIiM1N0U4RkZcIi8+PGNpcmNsZSBjeD1cIjE4MFwiIGN5PVwiMjhcIiByPVwiNVwiIGZpbGw9XCIjRkZGRkZGXCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMjY1XCIgY3k9XCI0NlwiIHI9XCI0XCIgZmlsbD1cIiM1N0U4RkZcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCIxODBcIiB5PVwiMThcIiBmaWxsPVwiI0YwQjVGRlwiIGZvbnQtc2l6ZT1cIjkuNVwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj5TTE9BTiBHUkVBVCBXQUxMPC90ZXh0PlxuICAgICAgICA8dGV4dCB4PVwiMTgwXCIgeT1cIjg0XCIgZmlsbD1cIiM1N0U4RkZcIiBmb250LXNpemU9XCI5XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiPkZMQU5LSU5HIENPU01JQyBWT0lEUzwvdGV4dD5cbiAgICAgIDwvc3ZnPmA7XG4gICAgY2FzZSAnZGFya19lbmVyZ3knOlxuICAgICAgcmV0dXJuIGA8c3ZnIHZpZXdCb3g9XCIwIDAgMzYwIDEwMFwiIHdpZHRoPVwiMTAwJVwiIGhlaWdodD1cIjEwMCVcIiBhcmlhLWhpZGRlbj1cInRydWVcIj5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjE4MFwiIGN5PVwiNTBcIiByPVwiMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiM1N0U4RkZcIiBzdHJva2Utb3BhY2l0eT1cIjAuNDVcIiBzdHJva2UtZGFzaGFycmF5PVwiMyAzXCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMTgwXCIgY3k9XCI1MFwiIHI9XCI0MFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI0VBNkJGRlwiIHN0cm9rZS13aWR0aD1cIjJcIi8+XG4gICAgICAgIDxwYXRoIGQ9XCJNMTgwIDIyIEwxODAgMTIgTTE4MCA3OCBMMTgwIDg4IE0xNTAgNTAgTDEzNiA1MCBNMjEwIDUwIEwyMjQgNTBcIiBzdHJva2U9XCIjRUE2QkZGXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCIxODBcIiB5PVwiNTRcIiBmaWxsPVwiI0VBNkJGRlwiIGZvbnQtc2l6ZT1cIjkuNVwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIj5WT0lEIEVYUEFORElORzwvdGV4dD5cbiAgICAgIDwvc3ZnPmA7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldENhcnRvZ3JhcGhlclJhbmsocG9pbnRzOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAocG9pbnRzID49IDE4MDApIHJldHVybiAnTWFzdGVyIENhcnRvZ3JhcGhlcic7XG4gIGlmIChwb2ludHMgPj0gMTIwMCkgcmV0dXJuICdTZW5pb3IgQXN0cm9waHlzaWNpc3QnO1xuICBpZiAocG9pbnRzID49IDcwMCkgcmV0dXJuICdEZWVwLVNreSBTdXJ2ZXlvcic7XG4gIGlmIChwb2ludHMgPj0gMjUwKSByZXR1cm4gJ0ZpbGFtZW50IE1hcHBlcic7XG4gIHJldHVybiAnT2JzZXJ2YXRvcnkgQ2FkZXQnO1xufVxuIiwgImltcG9ydCB7IEdhbGF4eU5vZGUsIFNlY3RvckRlZmluaXRpb24sIFRhcmdldEZpbGFtZW50LCBUYXJnZXRWb2lkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5mdW5jdGlvbiBtdWxiZXJyeTMyKHNlZWQ6IG51bWJlcik6ICgpID0+IG51bWJlciB7XG4gIGxldCBhID0gc2VlZCA+Pj4gMDtcbiAgcmV0dXJuICgpID0+IHtcbiAgICBhIHw9IDA7XG4gICAgYSA9IChhICsgMHg2ZDJiNzlmNSkgfCAwO1xuICAgIGxldCB0ID0gTWF0aC5pbXVsKGEgXiAoYSA+Pj4gMTUpLCAxIHwgYSk7XG4gICAgdCA9ICh0ICsgTWF0aC5pbXVsKHQgXiAodCA+Pj4gNyksIDYxIHwgdCkpIF4gdDtcbiAgICByZXR1cm4gKCh0IF4gKHQgPj4+IDE0KSkgPj4+IDApIC8gNDI5NDk2NzI5NjtcbiAgfTtcbn1cblxuZnVuY3Rpb24gbWFrZUdhbGF4eShcbiAgaWQ6IHN0cmluZyxcbiAgbmFtZTogc3RyaW5nLFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgek1seTogbnVtYmVyLFxuICBtYXNzQ2xhc3M6ICdjbHVzdGVyJyB8ICdnYWxheHknIHwgJ2R3YXJmJyxcbiAgaXNBbmNob3I6IGJvb2xlYW4sXG4gIHJuZzogKCkgPT4gbnVtYmVyXG4pOiBHYWxheHlOb2RlIHtcbiAgLy8gSHViYmxlLUxlbWFcdTAwRUV0cmUgYXBwcm94aW1hdGlvbjogSDAgXHUyMjQ4IDcwIGttL3MvTXBjIFx1MjI0OCAyMS41IGttL3MvTWx5LCBjIFx1MjI0OCAyOTksNzkyIGttL3NcbiAgY29uc3QgcmVkc2hpZnQgPSBOdW1iZXIoKHpNbHkgLyAxMzk1MCkudG9GaXhlZCg0KSk7XG4gIGNvbnN0IHZlbG9jaXR5S21zID0gTWF0aC5yb3VuZChyZWRzaGlmdCAqIDI5OTc5Mik7XG4gIGNvbnN0IHNwZWNSb2xsID0gcm5nKCk7XG4gIGNvbnN0IHNwZWN0cnVtVHlwZTogJ3NwaXJhbCcgfCAnZWxsaXB0aWNhbCcgfCAncXVhc2FyJyA9XG4gICAgbWFzc0NsYXNzID09PSAnY2x1c3RlcidcbiAgICAgID8gJ2VsbGlwdGljYWwnXG4gICAgICA6IHNwZWNSb2xsID4gMC44OFxuICAgICAgICA/ICdxdWFzYXInXG4gICAgICAgIDogc3BlY1JvbGwgPiAwLjM1XG4gICAgICAgICAgPyAnc3BpcmFsJ1xuICAgICAgICAgIDogJ2VsbGlwdGljYWwnO1xuXG4gIHJldHVybiB7XG4gICAgaWQsXG4gICAgbmFtZSxcbiAgICB4LFxuICAgIHksXG4gICAgek1seSxcbiAgICByZWRzaGlmdCxcbiAgICB2ZWxvY2l0eUttcyxcbiAgICBtYXNzQ2xhc3MsXG4gICAgaXNBbmNob3IsXG4gICAgc3BlY3RydW1UeXBlLFxuICAgIHNjYW5uZWQ6IGZhbHNlLFxuICAgIGJyaWdodG5lc3M6IGlzQW5jaG9yID8gMS4xNSA6IG1hc3NDbGFzcyA9PT0gJ2dhbGF4eScgPyAwLjY1ICsgcm5nKCkgKiAwLjM1IDogMC40ICsgcm5nKCkgKiAwLjI1LFxuICAgIGh1ZVNoaWZ0OiAocm5nKCkgLSAwLjUpICogMzIsXG4gIH07XG59XG5cbmZ1bmN0aW9uIHBvcHVsYXRlRmlsYW1lbnRCcmlkZ2UoXG4gIGdhbGF4aWVzOiBHYWxheHlOb2RlW10sXG4gIGE6IEdhbGF4eU5vZGUsXG4gIGI6IEdhbGF4eU5vZGUsXG4gIGNvdW50OiBudW1iZXIsXG4gIHNwcmVhZFhZOiBudW1iZXIsXG4gIHNwcmVhZFo6IG51bWJlcixcbiAgcHJlZml4OiBzdHJpbmcsXG4gIHJuZzogKCkgPT4gbnVtYmVyLFxuICB2b2lkc1RvQXZvaWQ6IFRhcmdldFZvaWRbXVxuKSB7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgIGNvbnN0IHQgPSAoaSArIDAuNSkgLyBjb3VudCArIChybmcoKSAtIDAuNSkgKiAwLjA4O1xuICAgIGNvbnN0IGNsYW1wZWRUID0gTWF0aC5tYXgoMC4wNiwgTWF0aC5taW4oMC45NCwgdCkpO1xuICAgIGNvbnN0IGJ4ID0gYS54ICsgKGIueCAtIGEueCkgKiBjbGFtcGVkVCArIChybmcoKSAtIDAuNSkgKiBzcHJlYWRYWTtcbiAgICBjb25zdCBieSA9IGEueSArIChiLnkgLSBhLnkpICogY2xhbXBlZFQgKyAocm5nKCkgLSAwLjUpICogc3ByZWFkWFk7XG4gICAgY29uc3QgYnogPSBhLnpNbHkgKyAoYi56TWx5IC0gYS56TWx5KSAqIGNsYW1wZWRUICsgKHJuZygpIC0gMC41KSAqIHNwcmVhZFo7XG5cbiAgICAvLyBLZWVwIHZvaWRzIGF1dGhlbnRpY2FsbHkgdW5kZXJkZW5zZVxuICAgIGNvbnN0IGluVm9pZCA9IHZvaWRzVG9Bdm9pZC5zb21lKCh2KSA9PiB7XG4gICAgICBjb25zdCBkeCA9IGJ4IC0gdi54O1xuICAgICAgY29uc3QgZHkgPSBieSAtIHYueTtcbiAgICAgIGNvbnN0IGR6ID0gYnogLSB2LnpNbHk7XG4gICAgICByZXR1cm4gTWF0aC5oeXBvdChkeCwgZHksIGR6KSA8IHYucmFkaXVzTWx5ICogMC45NDtcbiAgICB9KTtcbiAgICBpZiAoaW5Wb2lkKSBjb250aW51ZTtcblxuICAgIGdhbGF4aWVzLnB1c2goXG4gICAgICBtYWtlR2FsYXh5KFxuICAgICAgICBgJHtwcmVmaXh9XyR7aX1gLFxuICAgICAgICBgU0RTUy0ke3ByZWZpeC50b1VwcGVyQ2FzZSgpfS0kezEwMCArIGl9YCxcbiAgICAgICAgYngsXG4gICAgICAgIGJ5LFxuICAgICAgICBNYXRoLnJvdW5kKGJ6KSxcbiAgICAgICAgcm5nKCkgPiAwLjQ1ID8gJ2dhbGF4eScgOiAnZHdhcmYnLFxuICAgICAgICBmYWxzZSxcbiAgICAgICAgcm5nXG4gICAgICApXG4gICAgKTtcbiAgfVxufVxuXG5mdW5jdGlvbiBwb3B1bGF0ZUZpZWxkSGFsbyhcbiAgZ2FsYXhpZXM6IEdhbGF4eU5vZGVbXSxcbiAgY291bnQ6IG51bWJlcixcbiAgbWluTWx5OiBudW1iZXIsXG4gIG1heE1seTogbnVtYmVyLFxuICB2b2lkc1RvQXZvaWQ6IFRhcmdldFZvaWRbXSxcbiAgcHJlZml4OiBzdHJpbmcsXG4gIHJuZzogKCkgPT4gbnVtYmVyXG4pIHtcbiAgbGV0IGFkZGVkID0gMDtcbiAgbGV0IGF0dGVtcHRzID0gMDtcbiAgd2hpbGUgKGFkZGVkIDwgY291bnQgJiYgYXR0ZW1wdHMgPCBjb3VudCAqIDgpIHtcbiAgICBhdHRlbXB0cysrO1xuICAgIGNvbnN0IGFuZ2xlID0gcm5nKCkgKiBNYXRoLlBJICogMjtcbiAgICBjb25zdCByYWRpdXMgPSA1MCArIE1hdGguc3FydChybmcoKSkgKiAzNDA7XG4gICAgY29uc3QgeCA9IE1hdGguY29zKGFuZ2xlKSAqIHJhZGl1cztcbiAgICBjb25zdCB5ID0gTWF0aC5zaW4oYW5nbGUpICogcmFkaXVzO1xuICAgIGNvbnN0IHpNbHkgPSBNYXRoLnJvdW5kKG1pbk1seSArIHJuZygpICogKG1heE1seSAtIG1pbk1seSkpO1xuXG4gICAgY29uc3QgaW5Wb2lkID0gdm9pZHNUb0F2b2lkLnNvbWUoKHYpID0+IHtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHggLSB2LngsIHkgLSB2LnksIHpNbHkgLSB2LnpNbHkpO1xuICAgICAgLy8gQWxsb3cgfjMlIHJhcmUgbG9uZWx5IHZvaWQgZ2FsYXhpZXMgKGp1c3QgbGlrZSB0aGUgcmVhbCB+NjAgaW4gQm9cdTAwRjZ0ZXMhKVxuICAgICAgcmV0dXJuIGRpc3QgPCB2LnJhZGl1c01seSAqIDAuOTYgJiYgcm5nKCkgPiAwLjAyNTtcbiAgICB9KTtcbiAgICBpZiAoaW5Wb2lkKSBjb250aW51ZTtcblxuICAgIGdhbGF4aWVzLnB1c2goXG4gICAgICBtYWtlR2FsYXh5KFxuICAgICAgICBgJHtwcmVmaXh9X2JnXyR7YWRkZWR9YCxcbiAgICAgICAgYENBVC0ke3ByZWZpeC50b1VwcGVyQ2FzZSgpfS0kezIwMCArIGFkZGVkfWAsXG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHpNbHksXG4gICAgICAgIHJuZygpID4gMC43MiA/ICdnYWxheHknIDogJ2R3YXJmJyxcbiAgICAgICAgZmFsc2UsXG4gICAgICAgIHJuZ1xuICAgICAgKVxuICAgICk7XG4gICAgYWRkZWQrKztcbiAgfVxufVxuXG5mdW5jdGlvbiBidWlsZFNlY3RvcjEoKTogU2VjdG9yRGVmaW5pdGlvbiB7XG4gIGNvbnN0IHJuZyA9IG11bGJlcnJ5MzIoMTI2MjAxKTtcbiAgY29uc3QgdGFyZ2V0Vm9pZHM6IFRhcmdldFZvaWRbXSA9IFtcbiAgICB7XG4gICAgICBpZDogJ3ZvaWRfYm9vdGVzJyxcbiAgICAgIG5hbWU6ICdCb1x1MDBGNnRlcyBWb2lkJyxcbiAgICAgIHg6IDE1LFxuICAgICAgeTogNSxcbiAgICAgIHpNbHk6IDcwMCxcbiAgICAgIHJhZGl1c01seTogMTY1LCAvLyAzMzAgTWx5IGRpYW1ldGVyIVxuICAgICAgdGFyZ2V0VW5kZXJkZW5zaXR5OiA4NCxcbiAgICAgIG1hcHBlZDogZmFsc2UsXG4gICAgICBwb2ludHM6IDM1MCxcbiAgICAgIGZ1bkZhY3Q6XG4gICAgICAgICdBdCB+MzMwIG1pbGxpb24gbGlnaHQteWVhcnMgd2lkZSwgdGhlIEJvXHUwMEY2dGVzIFZvaWQgY291bGQgZml0IG92ZXIgMywwMDAgTWlsa3kgV2F5IGdhbGF4aWVzIGxpbmVkIHVwIHNpZGUgYnkgc2lkZVx1MjAxNHlldCBvbmx5IH42MCBnYWxheGllcyBoYXZlIGV2ZXIgYmVlbiBzcG90dGVkIGluc2lkZSBpdCEnLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICd2b2lkX2hlcmN1bGVzX3BvY2tldCcsXG4gICAgICBuYW1lOiAnTm9ydGhlcm4gTG9jYWwgVm9pZCcsXG4gICAgICB4OiAtMTQ1LFxuICAgICAgeTogLTExNSxcbiAgICAgIHpNbHk6IDU0MCxcbiAgICAgIHJhZGl1c01seTogOTUsXG4gICAgICB0YXJnZXRVbmRlcmRlbnNpdHk6IDgwLFxuICAgICAgbWFwcGVkOiBmYWxzZSxcbiAgICAgIHBvaW50czogMjIwLFxuICAgICAgZnVuRmFjdDpcbiAgICAgICAgJ1NtYWxsZXIgY29zbWljIHZvaWRzIHN0YWNrIGluIDNEIGxpa2UgYnViYmxlcyBpbiBmb2FtXHUyMDE0c2NydWJiaW5nIFJlZHNoaWZ0IHNsaWNlcyByZXZlYWxzIHBvY2tldHMgaGlkZGVuIGluIGZyb250IG9mIG9yIGJlaGluZCB0aGUgQm9cdTAwRjZ0ZXMgVm9pZC4nLFxuICAgIH0sXG4gIF07XG5cbiAgY29uc3QgYW5jaG9yczogR2FsYXh5Tm9kZVtdID0gW1xuICAgIG1ha2VHYWxheHkoJ3MxX2ExJywgJ0Nvcm9uYSBCb3JlYWxpcyBDbHVzdGVyJywgLTE5NSwgLTk1LCA3MDAsICdjbHVzdGVyJywgdHJ1ZSwgcm5nKSxcbiAgICBtYWtlR2FsYXh5KCdzMV9hMicsICdCb1x1MDBGNnRlcyBOb3J0aCBSaW0nLCAyMCwgLTIxMCwgNzA1LCAnY2x1c3RlcicsIHRydWUsIHJuZyksXG4gICAgbWFrZUdhbGF4eSgnczFfYTMnLCAnSGVyY3VsZXMtRWFzdCBTdXBlcmNsdXN0ZXInLCAyMjUsIC00NSwgNjk1LCAnY2x1c3RlcicsIHRydWUsIHJuZyksXG4gICAgbWFrZUdhbGF4eSgnczFfYTQnLCAnVmlyZ28tRGVlcCBSaW0gQ2x1c3RlcicsIDE2NSwgMTkwLCA3MDAsICdjbHVzdGVyJywgdHJ1ZSwgcm5nKSxcbiAgICBtYWtlR2FsYXh5KCdzMV9hNScsICdTZXJwZW5zIFNvdXRoIFdhbGwgTm9kZScsIC0xNjAsIDE3NSwgNzA1LCAnY2x1c3RlcicsIHRydWUsIHJuZyksXG4gICAgLy8gU2Vjb25kYXJ5IHNsaWNlIGNsdXN0ZXIgcGFpciBhdCA1NDAgTWx5XG4gICAgbWFrZUdhbGF4eSgnczFfYTYnLCAnTG9jYWwgUmlkZ2UgQWxwaGEnLCA3MCwgLTE2NSwgNTQwLCAnY2x1c3RlcicsIHRydWUsIHJuZyksXG4gICAgbWFrZUdhbGF4eSgnczFfYTcnLCAnTG9jYWwgUmlkZ2UgQmV0YScsIDIxMCwgNDAsIDU0NSwgJ2NsdXN0ZXInLCB0cnVlLCBybmcpLFxuICBdO1xuXG4gIGNvbnN0IGdhbGF4aWVzOiBHYWxheHlOb2RlW10gPSBbLi4uYW5jaG9yc107XG5cbiAgLy8gQWRkIDMgYXV0aGVudGljIGxvbmVseSBnYWxheGllcyBpbnNpZGUgdGhlIEJvXHUwMEY2dGVzIFZvaWQgc28gc3R1ZGVudHMgc2VlIGl0J3MgKm5lYXJseSogZW1wdHksIG5vdCBsaXRlcmFsbHkgMFxuICBnYWxheGllcy5wdXNoKFxuICAgIG1ha2VHYWxheHkoJ3MxX2xvbmVseTEnLCAnQ0cgNjM3IChWb2lkIEdhbGF4eSknLCAtMzUsIDMwLCA3MDUsICdkd2FyZicsIGZhbHNlLCBybmcpLFxuICAgIG1ha2VHYWxheHkoJ3MxX2xvbmVseTInLCAnTVJLIDg0NSAoSXNvbGF0ZWQpJywgNTIsIC0yOCwgNjkyLCAnZHdhcmYnLCBmYWxzZSwgcm5nKVxuICApO1xuXG4gIGNvbnN0IHRhcmdldEZpbGFtZW50czogVGFyZ2V0RmlsYW1lbnRbXSA9IFtcbiAgICB7IGlkOiAnczFfZjEnLCBuYW1lOiAnQ29yb25hXHUyMDEzQm9cdTAwRjZ0ZXMgQnJpZGdlJywgbm9kZUE6ICdzMV9hMScsIG5vZGVCOiAnczFfYTInLCBzbGljZUNlbnRlck1seTogNzAwLCB0cmFjZWQ6IGZhbHNlLCBwb2ludHM6IDE0MCB9LFxuICAgIHsgaWQ6ICdzMV9mMicsIG5hbWU6ICdCb1x1MDBGNnRlc1x1MjAxM0hlcmN1bGVzIEFyYycsIG5vZGVBOiAnczFfYTInLCBub2RlQjogJ3MxX2EzJywgc2xpY2VDZW50ZXJNbHk6IDcwMCwgdHJhY2VkOiBmYWxzZSwgcG9pbnRzOiAxNDAgfSxcbiAgICB7IGlkOiAnczFfZjMnLCBuYW1lOiAnRWFzdGVybiBSaW0gRmlsYW1lbnQnLCBub2RlQTogJ3MxX2EzJywgbm9kZUI6ICdzMV9hNCcsIHNsaWNlQ2VudGVyTWx5OiA3MDAsIHRyYWNlZDogZmFsc2UsIHBvaW50czogMTQwIH0sXG4gICAgeyBpZDogJ3MxX2Y0JywgbmFtZTogJ1NvdXRoZXJuIEJvdW5kYXJ5IFRocmVhZCcsIG5vZGVBOiAnczFfYTQnLCBub2RlQjogJ3MxX2E1Jywgc2xpY2VDZW50ZXJNbHk6IDcwMCwgdHJhY2VkOiBmYWxzZSwgcG9pbnRzOiAxNDAgfSxcbiAgICB7IGlkOiAnczFfZjUnLCBuYW1lOiAnRm9yZWdyb3VuZCBSaWRnZSBGaWxhbWVudCcsIG5vZGVBOiAnczFfYTYnLCBub2RlQjogJ3MxX2E3Jywgc2xpY2VDZW50ZXJNbHk6IDU0MCwgdHJhY2VkOiBmYWxzZSwgcG9pbnRzOiAxNTAgfSxcbiAgXTtcblxuICBjb25zdCBieUlkID0gbmV3IE1hcChhbmNob3JzLm1hcCgoZykgPT4gW2cuaWQsIGddKSk7XG4gIGZvciAoY29uc3QgZiBvZiB0YXJnZXRGaWxhbWVudHMpIHtcbiAgICBwb3B1bGF0ZUZpbGFtZW50QnJpZGdlKGdhbGF4aWVzLCBieUlkLmdldChmLm5vZGVBKSEsIGJ5SWQuZ2V0KGYubm9kZUIpISwgMjIsIDM0LCAzOCwgZi5pZCwgcm5nLCB0YXJnZXRWb2lkcyk7XG4gIH1cbiAgLy8gRXh0cmEgZGVjb3JhdGl2ZSByaW5nIGZpbGFtZW50IGNsb3NpbmcgdGhlIHdlc3QgcmltXG4gIHBvcHVsYXRlRmlsYW1lbnRCcmlkZ2UoZ2FsYXhpZXMsIGJ5SWQuZ2V0KCdzMV9hNScpISwgYnlJZC5nZXQoJ3MxX2ExJykhLCAyMCwgMzYsIDQwLCAnczFfd2VzdCcsIHJuZywgdGFyZ2V0Vm9pZHMpO1xuICBwb3B1bGF0ZUZpZWxkSGFsbyhnYWxheGllcywgMTcwLCA0MjAsIDk4MCwgdGFyZ2V0Vm9pZHMsICdzMScsIHJuZyk7XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogJ3NlY3Rvcl9ib290ZXMnLFxuICAgIGluZGV4OiAwLFxuICAgIHNob3J0VGl0bGU6ICdTZWN0b3IgMTogQm9cdTAwRjZ0ZXMgVm9pZCcsXG4gICAgdGl0bGU6ICdMb2NhbCBGaWxhbWVudCAmIEJvXHUwMEY2dGVzIFZvaWQnLFxuICAgIHN1YnRpdGxlOiAnTWFwIHRoZSAzMzAgTWx5IEJvXHUwMEY2dGVzIFZvaWQgYW5kIHRoZSBsdW1pbm91cyBnYWxheHkgZmlsYW1lbnRzIGZyYW1pbmcgaXQuJyxcbiAgICBtaW5NbHk6IDQyMCxcbiAgICBtYXhNbHk6IDk4MCxcbiAgICBkZWZhdWx0U2xpY2VNbHk6IDYyMCxcbiAgICBzbGljZVRoaWNrbmVzc01seTogMTEwLFxuICAgIGludHJvV2l6YXJkSWQ6ICd3aXphcmRfd2VsY29tZScsXG4gICAgY29tcGxldGlvblRha2Vhd2F5OlxuICAgICAgJ1lvdSBtYXBwZWQgdGhlIEJvXHUwMEY2dGVzIFZvaWQgYW5kIGl0cyBzdXJyb3VuZGluZyBnYWxheHkgZmlsYW1lbnRzXHUyMDE0cmV2ZWFsaW5nIHdoeSBhc3Ryb25vbWVycyBjb21wYXJlIHRoZSB1bml2ZXJzZSB0byBhIGdsb3dpbmcgY29zbWljIHNwb25nZSEnLFxuICAgIGNvbXBsZXRpb25GYWN0OlxuICAgICAgJ0Z1biBGYWN0OiBFdmVuIHRob3VnaCBCb1x1MDBGNnRlcyBWb2lkIGlzIDMzMCBtaWxsaW9uIGxpZ2h0LXllYXJzIHdpZGUsIGxpZ2h0IGZyb20gaXRzIGZhciBlZGdlIGhhcyBiZWVuIHRyYXZlbGluZyB0b3dhcmQgRWFydGggc2luY2UgYmVmb3JlIHRoZSBmaXJzdCBkaW5vc2F1cnMgYXBwZWFyZWQhJyxcbiAgICBzcGVjdHJvZ3JhcGhHb2FsOiAyLFxuICAgIGdhbGF4aWVzLFxuICAgIHRhcmdldEZpbGFtZW50cyxcbiAgICB0YXJnZXRWb2lkcyxcbiAgfTtcbn1cblxuZnVuY3Rpb24gYnVpbGRTZWN0b3IyKCk6IFNlY3RvckRlZmluaXRpb24ge1xuICBjb25zdCBybmcgPSBtdWxiZXJyeTMyKDEyNjIwMik7XG4gIGNvbnN0IHRhcmdldFZvaWRzOiBUYXJnZXRWb2lkW10gPSBbXG4gICAge1xuICAgICAgaWQ6ICd2b2lkX3Nsb2FuX25vcnRoJyxcbiAgICAgIG5hbWU6ICdOb3J0aGVybiBXYWxsIFZvaWQnLFxuICAgICAgeDogLTQwLFxuICAgICAgeTogLTE1NSxcbiAgICAgIHpNbHk6IDEwMDAsXG4gICAgICByYWRpdXNNbHk6IDExNSxcbiAgICAgIHRhcmdldFVuZGVyZGVuc2l0eTogODIsXG4gICAgICBtYXBwZWQ6IGZhbHNlLFxuICAgICAgcG9pbnRzOiAyNjAsXG4gICAgICBmdW5GYWN0OlxuICAgICAgICAnR2lhbnQgZ2FsYXh5IHdhbGxzIGFuZCBnaWFudCB2b2lkcyBhcmUgY29zbWljIHBhcnRuZXJzOiBncmF2aXR5IGRyYWluZWQgZ2FsYXhpZXMgb3V0IG9mIHRoaXMgdm9pZCB0byBidWlsZCB0aGUgU2xvYW4gR3JlYXQgV2FsbCByaWdodCBiZXNpZGUgaXQuJyxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAndm9pZF9zbG9hbl9zb3V0aCcsXG4gICAgICBuYW1lOiAnU2N1bHB0b3ItU2lkZSBWb2lkJyxcbiAgICAgIHg6IDg1LFxuICAgICAgeTogMTY1LFxuICAgICAgek1seTogOTIwLFxuICAgICAgcmFkaXVzTWx5OiAxMTAsXG4gICAgICB0YXJnZXRVbmRlcmRlbnNpdHk6IDgyLFxuICAgICAgbWFwcGVkOiBmYWxzZSxcbiAgICAgIHBvaW50czogMjYwLFxuICAgICAgZnVuRmFjdDpcbiAgICAgICAgJ01hcHBpbmcgZmxhbmtpbmcgdm9pZHMgYXQgZGlmZmVyZW50IFJlZHNoaWZ0IHNsaWNlcyBoZWxwcyBhc3Ryb25vbWVycyBtZWFzdXJlIGhvdyBtdWNoIGludmlzaWJsZSBkYXJrIG1hdHRlciBwdWxscyBvbiBnaWFudCB3YWxscy4nLFxuICAgIH0sXG4gIF07XG5cbiAgY29uc3QgYW5jaG9yczogR2FsYXh5Tm9kZVtdID0gW1xuICAgIG1ha2VHYWxheHkoJ3MyX2ExJywgJ1Nsb2FuIFdlc3QgQW5jaG9yJywgLTI4MCwgNzUsIDEwMDAsICdjbHVzdGVyJywgdHJ1ZSwgcm5nKSxcbiAgICBtYWtlR2FsYXh5KCdzMl9hMicsICdBYmVsbCAxODA5IFN1cGVyY2x1c3RlcicsIC0xNDUsIDUsIDEwMDUsICdjbHVzdGVyJywgdHJ1ZSwgcm5nKSxcbiAgICBtYWtlR2FsYXh5KCdzMl9hMycsICdTbG9hbiBDb3JlIE5leHVzIChTQ0wgMTI2KScsIDUsIC0xOCwgMTAwMCwgJ2NsdXN0ZXInLCB0cnVlLCBybmcpLFxuICAgIG1ha2VHYWxheHkoJ3MyX2E0JywgJ1ZpcmdvLVNsb2FuIEJyaWRnZScsIDE1NSwgMTAsIDk5NSwgJ2NsdXN0ZXInLCB0cnVlLCBybmcpLFxuICAgIG1ha2VHYWxheHkoJ3MyX2E1JywgJ1Nsb2FuIEVhc3QgU3B1cicsIDI3NSwgODUsIDEwMDUsICdjbHVzdGVyJywgdHJ1ZSwgcm5nKSxcbiAgICBtYWtlR2FsYXh5KCdzMl9hNicsICdEZWVwIFNwdXIgTm9kZScsIC0xODAsIDE3NSwgOTIwLCAnY2x1c3RlcicsIHRydWUsIHJuZyksXG4gIF07XG5cbiAgY29uc3QgZ2FsYXhpZXM6IEdhbGF4eU5vZGVbXSA9IFsuLi5hbmNob3JzXTtcblxuICBjb25zdCB0YXJnZXRGaWxhbWVudHM6IFRhcmdldEZpbGFtZW50W10gPSBbXG4gICAgeyBpZDogJ3MyX2YxJywgbmFtZTogJ1Nsb2FuIFdlc3QgU3BpbmUnLCBub2RlQTogJ3MyX2ExJywgbm9kZUI6ICdzMl9hMicsIHNsaWNlQ2VudGVyTWx5OiAxMDAwLCB0cmFjZWQ6IGZhbHNlLCBwb2ludHM6IDE1MCB9LFxuICAgIHsgaWQ6ICdzMl9mMicsIG5hbWU6ICdDZW50cmFsIEdyZWF0IFdhbGwnLCBub2RlQTogJ3MyX2EyJywgbm9kZUI6ICdzMl9hMycsIHNsaWNlQ2VudGVyTWx5OiAxMDAwLCB0cmFjZWQ6IGZhbHNlLCBwb2ludHM6IDE2MCB9LFxuICAgIHsgaWQ6ICdzMl9mMycsIG5hbWU6ICdFYXN0ZXJuIEdyZWF0IFdhbGwnLCBub2RlQTogJ3MyX2EzJywgbm9kZUI6ICdzMl9hNCcsIHNsaWNlQ2VudGVyTWx5OiAxMDAwLCB0cmFjZWQ6IGZhbHNlLCBwb2ludHM6IDE2MCB9LFxuICAgIHsgaWQ6ICdzMl9mNCcsIG5hbWU6ICdTbG9hbiBFYXN0IFRhaWwnLCBub2RlQTogJ3MyX2E0Jywgbm9kZUI6ICdzMl9hNScsIHNsaWNlQ2VudGVyTWx5OiAxMDAwLCB0cmFjZWQ6IGZhbHNlLCBwb2ludHM6IDE1MCB9LFxuICAgIHsgaWQ6ICdzMl9mNScsIG5hbWU6ICdTb3V0aGVybiBGZWVkZXIgRmlsYW1lbnQnLCBub2RlQTogJ3MyX2ExJywgbm9kZUI6ICdzMl9hNicsIHNsaWNlQ2VudGVyTWx5OiA5NTAsIHRyYWNlZDogZmFsc2UsIHBvaW50czogMTUwIH0sXG4gIF07XG5cbiAgY29uc3QgYnlJZCA9IG5ldyBNYXAoYW5jaG9ycy5tYXAoKGcpID0+IFtnLmlkLCBnXSkpO1xuICBmb3IgKGNvbnN0IGYgb2YgdGFyZ2V0RmlsYW1lbnRzKSB7XG4gICAgcG9wdWxhdGVGaWxhbWVudEJyaWRnZShnYWxheGllcywgYnlJZC5nZXQoZi5ub2RlQSkhLCBieUlkLmdldChmLm5vZGVCKSEsIDI4LCAzMiwgMzYsIGYuaWQsIHJuZywgdGFyZ2V0Vm9pZHMpO1xuICB9XG4gIHBvcHVsYXRlRmllbGRIYWxvKGdhbGF4aWVzLCAxODUsIDcyMCwgMTI4MCwgdGFyZ2V0Vm9pZHMsICdzMicsIHJuZyk7XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogJ3NlY3Rvcl9zbG9hbicsXG4gICAgaW5kZXg6IDEsXG4gICAgc2hvcnRUaXRsZTogJ1NlY3RvciAyOiBTbG9hbiBHcmVhdCBXYWxsJyxcbiAgICB0aXRsZTogJ1RoZSBTbG9hbiBHcmVhdCBXYWxsJyxcbiAgICBzdWJ0aXRsZTogJ1RyYWNlIHRoZSBjb2xvc3NhbCBnYWxheHkgc3VwZXJjbHVzdGVyIHdhbGwgYW5kIHRoZSBkZWVwIHZvaWRzIGZsYW5raW5nIGl0LicsXG4gICAgbWluTWx5OiA3MjAsXG4gICAgbWF4TWx5OiAxMjgwLFxuICAgIGRlZmF1bHRTbGljZU1seTogMTAwMCxcbiAgICBzbGljZVRoaWNrbmVzc01seTogMTE1LFxuICAgIGludHJvV2l6YXJkSWQ6ICd3aXphcmRfc2xvYW4nLFxuICAgIGNvbXBsZXRpb25UYWtlYXdheTpcbiAgICAgICdZb3UgY2hhcnRlZCB0aGUgU2xvYW4gR3JlYXQgV2FsbFx1MjAxNG9uZSBvZiB0aGUgZGVuc2VzdCBjb3NtaWMgcmliYm9ucyBpbiB0aGUgb2JzZXJ2YWJsZSB1bml2ZXJzZVx1MjAxNGFsb25nIHdpdGggdGhlIHZvaWRzIGdyYXZpdHkgZW1wdGllZCB0byBmb3JtIGl0IScsXG4gICAgY29tcGxldGlvbkZhY3Q6XG4gICAgICAnRnVuIEZhY3Q6IFRoZSByZWFsIFNsb2FuIEdyZWF0IFdhbGwgaXMgYWJvdXQgMS4zOCBiaWxsaW9uIGxpZ2h0LXllYXJzIGxvbmdcdTIwMTRuZWFybHkgMS82MHRoIHRoZSBkaWFtZXRlciBvZiB0aGUgZW50aXJlIG9ic2VydmFibGUgdW5pdmVyc2UhJyxcbiAgICBzcGVjdHJvZ3JhcGhHb2FsOiAzLFxuICAgIGdhbGF4aWVzLFxuICAgIHRhcmdldEZpbGFtZW50cyxcbiAgICB0YXJnZXRWb2lkcyxcbiAgfTtcbn1cblxuZnVuY3Rpb24gYnVpbGRTZWN0b3IzKCk6IFNlY3RvckRlZmluaXRpb24ge1xuICBjb25zdCBybmcgPSBtdWxiZXJyeTMyKDEyNjIwMyk7XG4gIGNvbnN0IHRhcmdldFZvaWRzOiBUYXJnZXRWb2lkW10gPSBbXG4gICAge1xuICAgICAgaWQ6ICd2b2lkX2VyaWRhbnVzJyxcbiAgICAgIG5hbWU6ICdFcmlkYW51cy1DbGFzcyBTdXBlcnZvaWQnLFxuICAgICAgeDogLTk1LFxuICAgICAgeTogLTI1LFxuICAgICAgek1seTogMTI0MCxcbiAgICAgIHJhZGl1c01seTogMTQ1LFxuICAgICAgdGFyZ2V0VW5kZXJkZW5zaXR5OiA4NSxcbiAgICAgIG1hcHBlZDogZmFsc2UsXG4gICAgICBwb2ludHM6IDM0MCxcbiAgICAgIGZ1bkZhY3Q6XG4gICAgICAgICdBcyBEYXJrIEVuZXJneSBhY2NlbGVyYXRlcyBjb3NtaWMgZXhwYW5zaW9uLCBnaWFudCBzdXBlcnZvaWRzIGFjdHVhbGx5IGNvb2wgbGlnaHQgcGFzc2luZyB0aHJvdWdoIHRoZW0gc2xpZ2h0bHlcdTIwMTRsZWF2aW5nIGEgZmFpbnQgQ29sZCBTcG90IGluIHRoZSBDb3NtaWMgTWljcm93YXZlIEJhY2tncm91bmQhJyxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAndm9pZF9kYXJrX2J1YmJsZScsXG4gICAgICBuYW1lOiAnRGVlcCBIb3Jpem9uIFZvaWQnLFxuICAgICAgeDogMTUwLFxuICAgICAgeTogNzUsXG4gICAgICB6TWx5OiAxMTIwLFxuICAgICAgcmFkaXVzTWx5OiAxMTAsXG4gICAgICB0YXJnZXRVbmRlcmRlbnNpdHk6IDgzLFxuICAgICAgbWFwcGVkOiBmYWxzZSxcbiAgICAgIHBvaW50czogMjgwLFxuICAgICAgZnVuRmFjdDpcbiAgICAgICAgJ092ZXIgdGhlIG5leHQgNSBiaWxsaW9uIHllYXJzLCBEYXJrIEVuZXJneSB3aWxsIHB1c2ggdm9pZHMgbGlrZSB0aGlzIHdpZGVyIHdoaWxlIHRoaW5uaW5nIG91dCB0aGUgZmFpbnQgYnJpZGdlcyBiZXR3ZWVuIGNsdXN0ZXJzLicsXG4gICAgfSxcbiAgXTtcblxuICBjb25zdCBhbmNob3JzOiBHYWxheHlOb2RlW10gPSBbXG4gICAgbWFrZUdhbGF4eSgnczNfYTEnLCAnRGVlcCBSaW0gTm9ydGgnLCAtMTIwLCAtMjE1LCAxMjQwLCAnY2x1c3RlcicsIHRydWUsIHJuZyksXG4gICAgbWFrZUdhbGF4eSgnczNfYTInLCAnQ2VudHJhbCBEaXZpZGVyIE5vZGUnLCA4NSwgLTEzNSwgMTI0MCwgJ2NsdXN0ZXInLCB0cnVlLCBybmcpLFxuICAgIG1ha2VHYWxheHkoJ3MzX2EzJywgJ1F1YXNhciBCZWFjb24gUVNPLTknLCAyNDUsIC0xMDUsIDExMjAsICdjbHVzdGVyJywgdHJ1ZSwgcm5nKSxcbiAgICBtYWtlR2FsYXh5KCdzM19hNCcsICdEZWVwIFJpbSBTb3V0aCcsIC03MCwgMTg1LCAxMjQwLCAnY2x1c3RlcicsIHRydWUsIHJuZyksXG4gICAgbWFrZUdhbGF4eSgnczNfYTUnLCAnRmFyIEhvcml6b24gQ2x1c3RlcicsIC0yNjUsIDU1LCAxMjQwLCAnY2x1c3RlcicsIHRydWUsIHJuZyksXG4gICAgbWFrZUdhbGF4eSgnczNfYTYnLCAnU291dGhlcm4gQXJjaCBOb2RlJywgMTA1LCAyMjUsIDExMjAsICdjbHVzdGVyJywgdHJ1ZSwgcm5nKSxcbiAgXTtcblxuICBjb25zdCBnYWxheGllczogR2FsYXh5Tm9kZVtdID0gWy4uLmFuY2hvcnNdO1xuXG4gIGNvbnN0IHRhcmdldEZpbGFtZW50czogVGFyZ2V0RmlsYW1lbnRbXSA9IFtcbiAgICB7IGlkOiAnczNfZjEnLCBuYW1lOiAnTm9ydGhlcm4gRXhwYW5zaW9uIEFyYycsIG5vZGVBOiAnczNfYTEnLCBub2RlQjogJ3MzX2EyJywgc2xpY2VDZW50ZXJNbHk6IDEyNDAsIHRyYWNlZDogZmFsc2UsIHBvaW50czogMTcwIH0sXG4gICAgeyBpZDogJ3MzX2YyJywgbmFtZTogJ1F1YXNhciBTcGlyZSBCcmlkZ2UnLCBub2RlQTogJ3MzX2EyJywgbm9kZUI6ICdzM19hMycsIHNsaWNlQ2VudGVyTWx5OiAxMTgwLCB0cmFjZWQ6IGZhbHNlLCBwb2ludHM6IDE3MCB9LFxuICAgIHsgaWQ6ICdzM19mMycsIG5hbWU6ICdXZXN0ZXJuIFN1cGVydm9pZCBXYWxsJywgbm9kZUE6ICdzM19hMScsIG5vZGVCOiAnczNfYTUnLCBzbGljZUNlbnRlck1seTogMTI0MCwgdHJhY2VkOiBmYWxzZSwgcG9pbnRzOiAxNzAgfSxcbiAgICB7IGlkOiAnczNfZjQnLCBuYW1lOiAnU291dGhlcm4gVm9pZCBSaW0nLCBub2RlQTogJ3MzX2E1Jywgbm9kZUI6ICdzM19hNCcsIHNsaWNlQ2VudGVyTWx5OiAxMjQwLCB0cmFjZWQ6IGZhbHNlLCBwb2ludHM6IDE3MCB9LFxuICAgIHsgaWQ6ICdzM19mNScsIG5hbWU6ICdIb3Jpem9uIFRldGhlcicsIG5vZGVBOiAnczNfYTQnLCBub2RlQjogJ3MzX2E2Jywgc2xpY2VDZW50ZXJNbHk6IDExODAsIHRyYWNlZDogZmFsc2UsIHBvaW50czogMTcwIH0sXG4gIF07XG5cbiAgY29uc3QgYnlJZCA9IG5ldyBNYXAoYW5jaG9ycy5tYXAoKGcpID0+IFtnLmlkLCBnXSkpO1xuICBmb3IgKGNvbnN0IGYgb2YgdGFyZ2V0RmlsYW1lbnRzKSB7XG4gICAgcG9wdWxhdGVGaWxhbWVudEJyaWRnZShnYWxheGllcywgYnlJZC5nZXQoZi5ub2RlQSkhLCBieUlkLmdldChmLm5vZGVCKSEsIDI0LCAzMiwgMzgsIGYuaWQsIHJuZywgdGFyZ2V0Vm9pZHMpO1xuICB9XG4gIHBvcHVsYXRlRmllbGRIYWxvKGdhbGF4aWVzLCAxODAsIDkyMCwgMTQ4MCwgdGFyZ2V0Vm9pZHMsICdzMycsIHJuZyk7XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogJ3NlY3Rvcl9kYXJrX2VuZXJneScsXG4gICAgaW5kZXg6IDIsXG4gICAgc2hvcnRUaXRsZTogJ1NlY3RvciAzOiBEZWVwIFN1cnZleScsXG4gICAgdGl0bGU6ICdEZWVwIFN1cnZleSAmIERhcmsgRW5lcmd5JyxcbiAgICBzdWJ0aXRsZTogJ0V4cGxvcmUgaGlnaC1yZWRzaGlmdCBzdXBlcnZvaWRzIGFuZCB0b2dnbGUgKzUgR3lyIERhcmsgRW5lcmd5IGV4cGFuc2lvbi4nLFxuICAgIG1pbk1seTogOTIwLFxuICAgIG1heE1seTogMTQ4MCxcbiAgICBkZWZhdWx0U2xpY2VNbHk6IDEyNDAsXG4gICAgc2xpY2VUaGlja25lc3NNbHk6IDEyMCxcbiAgICBpbnRyb1dpemFyZElkOiAnd2l6YXJkX2RhcmtfZW5lcmd5JyxcbiAgICBjb21wbGV0aW9uVGFrZWF3YXk6XG4gICAgICAnQ29uZ3JhdHVsYXRpb25zLCBNYXN0ZXIgQ2FydG9ncmFwaGVyISBZb3UgbWFwcGVkIGFsbCB0aHJlZSBzZWN0b3JzIG9mIHRoZSBDb3NtaWMgV2ViXHUyMDE0Y29ubmVjdGluZyBncmF2aXR5XHUyMDE5cyBmaWxhbWVudHMgd2l0aCBEYXJrIEVuZXJneVx1MjAxOXMgZXhwYW5kaW5nIHZvaWRzLicsXG4gICAgY29tcGxldGlvbkZhY3Q6XG4gICAgICAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBNb2Rlcm4gdGVsZXNjb3BlcyBsaWtlIERFU0ksIEV1Y2xpZCwgYW5kIHRoZSBWZXJhIEMuIFJ1YmluIE9ic2VydmF0b3J5IG1hcCBtaWxsaW9ucyBvZiBnYWxheGllcyB1c2luZyB0aGlzIGV4YWN0IDNEIHJlZHNoaWZ0LXNsaWNlIHRlY2huaXF1ZSEnLFxuICAgIHNwZWN0cm9ncmFwaEdvYWw6IDMsXG4gICAgaGFzRGFya0VuZXJneVRvZ2dsZTogdHJ1ZSxcbiAgICBnYWxheGllcyxcbiAgICB0YXJnZXRGaWxhbWVudHMsXG4gICAgdGFyZ2V0Vm9pZHMsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBbGxTZWN0b3JzKCk6IFNlY3RvckRlZmluaXRpb25bXSB7XG4gIHJldHVybiBbYnVpbGRTZWN0b3IxKCksIGJ1aWxkU2VjdG9yMigpLCBidWlsZFNlY3RvcjMoKV07XG59XG4iLCAiaW1wb3J0IHsgR2FsYXh5Tm9kZSwgUGxhY2VkVm9pZFByb2JlLCBTZWN0b3JEZWZpbml0aW9uLCBUb29sTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEFjdGl2ZUZpbGFtZW50RHJhZyB7XG4gIGZyb21Ob2RlOiBHYWxheHlOb2RlO1xuICBjdXJyZW50V29ybGRYOiBudW1iZXI7XG4gIGN1cnJlbnRXb3JsZFk6IG51bWJlcjtcbiAgaG92ZXJUYXJnZXQ6IEdhbGF4eU5vZGUgfCBudWxsO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEFjdGl2ZVZvaWREcmFnIHtcbiAgd29ybGRYOiBudW1iZXI7XG4gIHdvcmxkWTogbnVtYmVyO1xuICByYWRpdXNNbHk6IG51bWJlcjtcbiAgdW5kZXJkZW5zaXR5UGN0OiBudW1iZXI7XG4gIGlzVG9vRGVuc2U6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUHVsc2VSaW5nIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGFnZTogbnVtYmVyO1xuICBtYXhBZ2U6IG51bWJlcjtcbiAgbWF4UmFkaXVzTWx5OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmVuZGVyUGFyYW1zIHtcbiAgc2VjdG9yOiBTZWN0b3JEZWZpbml0aW9uO1xuICBzbGljZU1seTogbnVtYmVyO1xuICBjYW1YOiBudW1iZXI7IC8vIHdvcmxkIE1seSBvZmZzZXRcbiAgY2FtWTogbnVtYmVyO1xuICB6b29tOiBudW1iZXI7IC8vIDAuNjUgLSAyLjRcbiAgdGltZTogbnVtYmVyO1xuICB0b29sOiBUb29sTW9kZTtcbiAgZGFya0VuZXJneUV4cGFuZGVkOiBib29sZWFuO1xuICBkYXJrRW5lcmd5QmxlbmQ6IG51bWJlcjsgLy8gMC4uMSBzbW9vdGggYW5pbWF0aW9uXG4gIHNlbGVjdGVkR2FsYXh5OiBHYWxheHlOb2RlIHwgbnVsbDtcbiAgaG92ZXJlZEdhbGF4eTogR2FsYXh5Tm9kZSB8IG51bGw7XG4gIGZpbGFtZW50RHJhZzogQWN0aXZlRmlsYW1lbnREcmFnIHwgbnVsbDtcbiAgdm9pZERyYWc6IEFjdGl2ZVZvaWREcmFnIHwgbnVsbDtcbiAgcGxhY2VkUHJvYmVzOiBQbGFjZWRWb2lkUHJvYmVbXTtcbiAgcHVsc2VSaW5nczogUHVsc2VSaW5nW107XG4gIHRpdGxlU2hvd2Nhc2U6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBSYWRhclJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJnUmVhZHkgPSBmYWxzZTtcbiAgcHVibGljIHdpZHRoID0gMTI4MDtcbiAgcHVibGljIGhlaWdodCA9IDcyMDtcbiAgcHVibGljIGJhc2VTY2FsZSA9IDE7IC8vIHBpeGVscyBwZXIgTWx5IGF0IHpvb209MVxuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCByZW5kZXJpbmcgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmdfZGVlcF9jb3Ntb3MucG5nJztcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMud2lkdGggKiBkcHIpKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogZHByKSk7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgICAvLyBGaXQgfjc2MCBNbHkgZGlhbWV0ZXIgY29tZm9ydGFibHkgaW5zaWRlIHRoZSBzbWFsbGVyIHZpZXdwb3J0IGRpbWVuc2lvblxuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICB0aGlzLmJhc2VTY2FsZSA9IChtaW5EaW0gKiAwLjQyKSAvIDM2MDtcbiAgfVxuXG4gIHdvcmxkVG9TY3JlZW4od3g6IG51bWJlciwgd3k6IG51bWJlciwgY2FtWDogbnVtYmVyLCBjYW1ZOiBudW1iZXIsIHpvb206IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3Qgc2NhbGUgPSB0aGlzLmJhc2VTY2FsZSAqIHpvb207XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMud2lkdGggKiAwLjUgKyAod3ggLSBjYW1YKSAqIHNjYWxlLFxuICAgICAgeTogdGhpcy5oZWlnaHQgKiAwLjUgKyAod3kgLSBjYW1ZKSAqIHNjYWxlLFxuICAgIH07XG4gIH1cblxuICBzY3JlZW5Ub1dvcmxkKHN4OiBudW1iZXIsIHN5OiBudW1iZXIsIGNhbVg6IG51bWJlciwgY2FtWTogbnVtYmVyLCB6b29tOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHNjYWxlID0gdGhpcy5iYXNlU2NhbGUgKiB6b29tO1xuICAgIHJldHVybiB7XG4gICAgICB4OiAoc3ggLSB0aGlzLndpZHRoICogMC41KSAvIHNjYWxlICsgY2FtWCxcbiAgICAgIHk6IChzeSAtIHRoaXMuaGVpZ2h0ICogMC41KSAvIHNjYWxlICsgY2FtWSxcbiAgICB9O1xuICB9XG5cbiAgLyoqIEFwcGx5IERhcmsgRW5lcmd5IGV4cGFuc2lvbiBkaXNwbGFjZW1lbnQgdG8gYSBwb2ludCB3aGVuICs1IEd5ciBzaW11bGF0aW9uIGlzIGFjdGl2ZSAqL1xuICBhcHBseUV4cGFuc2lvbih3eDogbnVtYmVyLCB3eTogbnVtYmVyLCBzZWN0b3I6IFNlY3RvckRlZmluaXRpb24sIGJsZW5kOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGlmIChibGVuZCA8PSAwLjAwMSkgcmV0dXJuIHsgeDogd3gsIHk6IHd5IH07XG4gICAgbGV0IGR4ID0gMDtcbiAgICBsZXQgZHkgPSAwO1xuICAgIGZvciAoY29uc3QgdiBvZiBzZWN0b3IudGFyZ2V0Vm9pZHMpIHtcbiAgICAgIGNvbnN0IHZ4ID0gd3ggLSB2Lng7XG4gICAgICBjb25zdCB2eSA9IHd5IC0gdi55O1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QodngsIHZ5KSB8fCAxO1xuICAgICAgY29uc3QgaW5mbHVlbmNlID0gTWF0aC5leHAoLU1hdGgucG93KGRpc3QgLyAodi5yYWRpdXNNbHkgKiAxLjkpLCAyKSk7XG4gICAgICBjb25zdCBwdXNoID0gMzggKiBibGVuZCAqIGluZmx1ZW5jZTtcbiAgICAgIGR4ICs9ICh2eCAvIGRpc3QpICogcHVzaDtcbiAgICAgIGR5ICs9ICh2eSAvIGRpc3QpICogcHVzaDtcbiAgICB9XG4gICAgcmV0dXJuIHsgeDogd3ggKyBkeCwgeTogd3kgKyBkeSB9O1xuICB9XG5cbiAgcmVuZGVyKHA6IFJlbmRlclBhcmFtcyk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCB9ID0gdGhpcztcbiAgICBjb25zdCBzY2FsZSA9IHRoaXMuYmFzZVNjYWxlICogcC56b29tO1xuXG4gICAgLy8gMS4gRGVlcCBPYnNpZGlhbiBCYXNlICsgRXRoZXJlYWwgQmFja2dyb3VuZCBQbGF0ZVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA2MDUwQic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgaWYgKHRoaXMuYmdSZWFkeSkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltZy53aWR0aCAvIHRoaXMuYmdJbWcuaGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld0FzcGVjdCA9IHdpZHRoIC8gaGVpZ2h0O1xuICAgICAgbGV0IGRyYXdXID0gd2lkdGg7XG4gICAgICBsZXQgZHJhd0ggPSBoZWlnaHQ7XG4gICAgICBpZiAodmlld0FzcGVjdCA+IGltZ0FzcGVjdCkge1xuICAgICAgICBkcmF3SCA9IHdpZHRoIC8gaW1nQXNwZWN0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHJhd1cgPSBoZWlnaHQgKiBpbWdBc3BlY3Q7XG4gICAgICB9XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgKHdpZHRoIC0gZHJhd1cpICogMC41LCAoaGVpZ2h0IC0gZHJhd0gpICogMC41LCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgcmFkaWFsIHZpb2xldCB2aWduZXR0ZVxuICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHdpZHRoICogMC41LFxuICAgICAgaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5taW4od2lkdGgsIGhlaWdodCkgKiAwLjEyLFxuICAgICAgd2lkdGggKiAwLjUsXG4gICAgICBoZWlnaHQgKiAwLjUsXG4gICAgICBNYXRoLm1heCh3aWR0aCwgaGVpZ2h0KSAqIDAuNzVcbiAgICApO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNjUsIDI4LCAxMjgsIDAuMDkpJyk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLjY1LCAncmdiYSgxOCwgMTAsIDM2LCAwLjE2KScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNCwgMywgOCwgMC42NSknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gdmlnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIGNvbnN0IGNlbnRlciA9IHRoaXMud29ybGRUb1NjcmVlbigwLCAwLCBwLmNhbVgsIHAuY2FtWSwgcC56b29tKTtcblxuICAgIC8vIDIuIENvb3JkaW5hdGUgUmFkYXIgR3JpZCAmIFJvdGF0aW5nIFN3ZWVwIEJlYW1cbiAgICB0aGlzLmRyYXdSYWRhckdyaWQoY3R4LCBjZW50ZXIueCwgY2VudGVyLnksIHNjYWxlLCBwLnRpbWUpO1xuXG4gICAgLy8gMy4gU3VidGxlIERhcmstVm9pZCBPYnNpZGlhbiBQb2NrZXRzIChhbWJpZW50IHZpc3VhbCBjdWUgZm9yIGVtcHR5IGJ1YmJsZXMgaW4gc2xpY2UpXG4gICAgZm9yIChjb25zdCB2IG9mIHAuc2VjdG9yLnRhcmdldFZvaWRzKSB7XG4gICAgICBjb25zdCBkeiA9IE1hdGguYWJzKHYuek1seSAtIHAuc2xpY2VNbHkpO1xuICAgICAgaWYgKGR6IDwgdi5yYWRpdXNNbHkgKiAxLjE1KSB7XG4gICAgICAgIGNvbnN0IHNsaWNlUmF0aW8gPSBNYXRoLnNxcnQoTWF0aC5tYXgoMCwgMSAtIE1hdGgucG93KGR6IC8gKHYucmFkaXVzTWx5ICogMS4xNSksIDIpKSk7XG4gICAgICAgIGNvbnN0IGV4cFJhZGl1cyA9IHYucmFkaXVzTWx5ICogKDEgKyAwLjE4ICogcC5kYXJrRW5lcmd5QmxlbmQpICogc2xpY2VSYXRpbztcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy53b3JsZFRvU2NyZWVuKHYueCwgdi55LCBwLmNhbVgsIHAuY2FtWSwgcC56b29tKTtcbiAgICAgICAgY29uc3QgclB4ID0gZXhwUmFkaXVzICogc2NhbGU7XG5cbiAgICAgICAgaWYgKHJQeCA+IDgpIHtcbiAgICAgICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHBvcy54LCBwb3MueSwgclB4ICogMC4xLCBwb3MueCwgcG9zLnksIHJQeCk7XG4gICAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMiwgMSwgNiwgMC43MiknKTtcbiAgICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjc1LCAncmdiYSg0LCAzLCAxMCwgMC40MiknKTtcbiAgICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg2LCA1LCAxMSwgMCknKTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIHJQeCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgICAvLyBEYXJrIEVuZXJneSBvdXR3YXJkIGV4cGFuc2lvbiBhcnJvd3Mgd2hlbiBlbmFibGVkIGluIFNlY3RvciAzXG4gICAgICAgICAgaWYgKHAuZGFya0VuZXJneUJsZW5kID4gMC4wNSkge1xuICAgICAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDIzNCwgMTA3LCAyNTUsICR7MC40MiAqIHAuZGFya0VuZXJneUJsZW5kfSlgO1xuICAgICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgICAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgODsgaysrKSB7XG4gICAgICAgICAgICAgIGNvbnN0IGFuZyA9IChrIC8gOCkgKiBNYXRoLlBJICogMiArIHAudGltZSAqIDAuMTI7XG4gICAgICAgICAgICAgIGNvbnN0IHIwID0gclB4ICogMC41NTtcbiAgICAgICAgICAgICAgY29uc3QgcjEgPSByUHggKiAwLjkyO1xuICAgICAgICAgICAgICBjb25zdCB4MCA9IHBvcy54ICsgTWF0aC5jb3MoYW5nKSAqIHIwO1xuICAgICAgICAgICAgICBjb25zdCB5MCA9IHBvcy55ICsgTWF0aC5zaW4oYW5nKSAqIHIwO1xuICAgICAgICAgICAgICBjb25zdCB4MSA9IHBvcy54ICsgTWF0aC5jb3MoYW5nKSAqIHIxO1xuICAgICAgICAgICAgICBjb25zdCB5MSA9IHBvcy55ICsgTWF0aC5zaW4oYW5nKSAqIHIxO1xuICAgICAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgICAgIGN0eC5tb3ZlVG8oeDAsIHkwKTtcbiAgICAgICAgICAgICAgY3R4LmxpbmVUbyh4MSwgeTEpO1xuICAgICAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEJ1aWxkIHF1aWNrIGxvb2t1cCBtYXAgZm9yIGFuY2hvciBwb3NpdGlvbnMgKHdpdGggZXhwYW5zaW9uKVxuICAgIGNvbnN0IGdhbGF4eUJ5SWQgPSBuZXcgTWFwPHN0cmluZywgR2FsYXh5Tm9kZT4oKTtcbiAgICBmb3IgKGNvbnN0IGcgb2YgcC5zZWN0b3IuZ2FsYXhpZXMpIGdhbGF4eUJ5SWQuc2V0KGcuaWQsIGcpO1xuXG4gICAgLy8gNC4gRmFpbnQgQ29zbWljIFdlYiBEdXN0IEhpbnRzICYgVHJhY2VkIEx1bWlub3VzIEZpbGFtZW50c1xuICAgIGZvciAoY29uc3QgZiBvZiBwLnNlY3Rvci50YXJnZXRGaWxhbWVudHMpIHtcbiAgICAgIGNvbnN0IGEgPSBnYWxheHlCeUlkLmdldChmLm5vZGVBKTtcbiAgICAgIGNvbnN0IGIgPSBnYWxheHlCeUlkLmdldChmLm5vZGVCKTtcbiAgICAgIGlmICghYSB8fCAhYikgY29udGludWU7XG4gICAgICBjb25zdCBkeiA9IE1hdGguYWJzKGYuc2xpY2VDZW50ZXJNbHkgLSBwLnNsaWNlTWx5KTtcbiAgICAgIGNvbnN0IGRlcHRoVmlzID0gTWF0aC5tYXgoMC4xMiwgMSAtIGR6IC8gKHAuc2VjdG9yLnNsaWNlVGhpY2tuZXNzTWx5ICogMS40NSkpO1xuXG4gICAgICBjb25zdCBlYSA9IHRoaXMuYXBwbHlFeHBhbnNpb24oYS54LCBhLnksIHAuc2VjdG9yLCBwLmRhcmtFbmVyZ3lCbGVuZCk7XG4gICAgICBjb25zdCBlYiA9IHRoaXMuYXBwbHlFeHBhbnNpb24oYi54LCBiLnksIHAuc2VjdG9yLCBwLmRhcmtFbmVyZ3lCbGVuZCk7XG4gICAgICBjb25zdCBwYSA9IHRoaXMud29ybGRUb1NjcmVlbihlYS54LCBlYS55LCBwLmNhbVgsIHAuY2FtWSwgcC56b29tKTtcbiAgICAgIGNvbnN0IHBiID0gdGhpcy53b3JsZFRvU2NyZWVuKGViLngsIGViLnksIHAuY2FtWCwgcC5jYW1ZLCBwLnpvb20pO1xuXG4gICAgICBpZiAoZi50cmFjZWQpIHtcbiAgICAgICAgLy8gT3V0ZXIgbHVtaW5vdXMgdmlvbGV0IGdsb3dcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgxODIsIDExMCwgMjU1LCAkezAuMjYgKiBkZXB0aFZpc30pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDYsIDEyICogcC56b29tKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHBhLngsIHBhLnkpO1xuICAgICAgICBjdHgubGluZVRvKHBiLngsIHBiLnkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgLy8gTWlkIG1hZ2VudGEtdmlvbGV0IGNvcmVcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjIwLCAxNTUsIDI1NSwgJHswLjcyICogZGVwdGhWaXN9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLm1heCgyLCAzLjQgKiBwLnpvb20pO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocGEueCwgcGEueSk7XG4gICAgICAgIGN0eC5saW5lVG8ocGIueCwgcGIueSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBGbG93aW5nIGN5YW4gZW5lcmd5IHB1bHNlIGFsb25nIHRyYWNlZCBmaWxhbWVudFxuICAgICAgICBjb25zdCBwdWxzZVQgPSAocC50aW1lICogMC4zNSArIGYuc2xpY2VDZW50ZXJNbHkgKiAwLjAxKSAlIDE7XG4gICAgICAgIGNvbnN0IHB4ID0gcGEueCArIChwYi54IC0gcGEueCkgKiBwdWxzZVQ7XG4gICAgICAgIGNvbnN0IHB5ID0gcGEueSArIChwYi55IC0gcGEueSkgKiBwdWxzZVQ7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxMTUsIDI0NSwgMjU1LCAkezAuOSAqIGRlcHRoVmlzfSlgO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHgsIHB5LCAzLjIgKiBwLnpvb20sIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZHogPCBwLnNlY3Rvci5zbGljZVRoaWNrbmVzc01seSAqIDAuNzIpIHtcbiAgICAgICAgLy8gU3VidGxlIGRvdHRlZCBhc3Ryb25vbWljYWwgZ3VpZGUgd2hlbiBpbnNpZGUgdGhlIHNsaWNlIHNvIHN0dWRlbnRzIHNlZSB0aGUgZmFpbnQgZmlsYW1lbnQgYnJpZGdlXG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDE2NSwgMTEyLCAyNTUsICR7cC50b29sID09PSAnZmlsYW1lbnQnID8gMC4zNiA6IDAuMTZ9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgN10pO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocGEueCwgcGEueSk7XG4gICAgICAgIGN0eC5saW5lVG8ocGIueCwgcGIueSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBHYWxheGllcyB3aXRoIDNELVNsaWNlIERlcHRoIFByb2plY3Rpb25cbiAgICBjb25zdCBoYWxmU2xpY2UgPSBwLnNlY3Rvci5zbGljZVRoaWNrbmVzc01seSAqIDAuNTtcbiAgICBmb3IgKGNvbnN0IGcgb2YgcC5zZWN0b3IuZ2FsYXhpZXMpIHtcbiAgICAgIGNvbnN0IGR6ID0gZy56TWx5IC0gcC5zbGljZU1seTtcbiAgICAgIGNvbnN0IGFic0R6ID0gTWF0aC5hYnMoZHopO1xuICAgICAgaWYgKGFic0R6ID4gcC5zZWN0b3Iuc2xpY2VUaGlja25lc3NNbHkgKiAxLjg1KSBjb250aW51ZTtcblxuICAgICAgY29uc3QgaW5TbGljZSA9IGFic0R6IDw9IGhhbGZTbGljZTtcbiAgICAgIGNvbnN0IGRlcHRoQWxwaGEgPSBpblNsaWNlXG4gICAgICAgID8gMSAtIChhYnNEeiAvIGhhbGZTbGljZSkgKiAwLjI4XG4gICAgICAgIDogTWF0aC5tYXgoMC4wNiwgMC4zNiAqICgxIC0gKGFic0R6IC0gaGFsZlNsaWNlKSAvIChwLnNlY3Rvci5zbGljZVRoaWNrbmVzc01seSAqIDEuMzUpKSk7XG5cbiAgICAgIGNvbnN0IGV4cCA9IHRoaXMuYXBwbHlFeHBhbnNpb24oZy54LCBnLnksIHAuc2VjdG9yLCBwLmRhcmtFbmVyZ3lCbGVuZCk7XG4gICAgICAvLyBTdWJ0bGUgM0QgcGFyYWxsYXggc2hpZnQgZnJvbSBkeiBzbyBzY3J1YmJpbmcgZmVlbHMgdm9sdW1ldHJpY1xuICAgICAgY29uc3QgcGFyYWxsYXggPSBkeiAqIDAuMDU1O1xuICAgICAgY29uc3QgcG9zID0gdGhpcy53b3JsZFRvU2NyZWVuKGV4cC54ICsgcGFyYWxsYXggKiAwLjM1LCBleHAueSAtIHBhcmFsbGF4ICogMC4yLCBwLmNhbVgsIHAuY2FtWSwgcC56b29tKTtcblxuICAgICAgaWYgKHBvcy54IDwgLTQwIHx8IHBvcy54ID4gd2lkdGggKyA0MCB8fCBwb3MueSA8IC00MCB8fCBwb3MueSA+IGhlaWdodCArIDQwKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgYmFzZVIgPSBnLmlzQW5jaG9yID8gNS42IDogZy5tYXNzQ2xhc3MgPT09ICdnYWxheHknID8gMi43IDogMS43O1xuICAgICAgY29uc3QgciA9IGJhc2VSICogTWF0aC5zcXJ0KHAuem9vbSkgKiAoaW5TbGljZSA/IDEgOiAwLjc4KTtcblxuICAgICAgLy8gU29mdCBibG9vbSBoYWxvXG4gICAgICBjb25zdCBoYWxvUiA9IHIgKiAoZy5pc0FuY2hvciA/IDQuNCA6IDMuMSk7XG4gICAgICBjb25zdCBoYWxvR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChwb3MueCwgcG9zLnksIDAsIHBvcy54LCBwb3MueSwgaGFsb1IpO1xuICAgICAgaWYgKGcuaXNBbmNob3IpIHtcbiAgICAgICAgaGFsb0dyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI0MCwgMjMyLCAyNTUsICR7MC45NSAqIGRlcHRoQWxwaGF9KWApO1xuICAgICAgICBoYWxvR3JhZC5hZGRDb2xvclN0b3AoMC4zNSwgYHJnYmEoMTgyLCAxMjQsIDI1NSwgJHswLjU4ICogZGVwdGhBbHBoYX0pYCk7XG4gICAgICAgIGhhbG9HcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMzAsIDcwLCAyNTUsIDApJyk7XG4gICAgICB9IGVsc2UgaWYgKGcuc2Nhbm5lZCkge1xuICAgICAgICBoYWxvR3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMTQwLCAyNTIsIDI1NSwgJHswLjk1ICogZGVwdGhBbHBoYX0pYCk7XG4gICAgICAgIGhhbG9HcmFkLmFkZENvbG9yU3RvcCgwLjQ1LCBgcmdiYSg4NywgMjMyLCAyNTUsICR7MC40MiAqIGRlcHRoQWxwaGF9KWApO1xuICAgICAgICBoYWxvR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoODcsIDIzMiwgMjU1LCAwKScpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgaHVlID0gMjcyICsgZy5odWVTaGlmdDtcbiAgICAgICAgaGFsb0dyYWQuYWRkQ29sb3JTdG9wKDAsIGBoc2xhKCR7aHVlfSwgOTIlLCA4OCUsICR7MC44OCAqIGRlcHRoQWxwaGEgKiBnLmJyaWdodG5lc3N9KWApO1xuICAgICAgICBoYWxvR3JhZC5hZGRDb2xvclN0b3AoMC40NSwgYGhzbGEoJHtodWV9LCA4MiUsIDY1JSwgJHswLjM0ICogZGVwdGhBbHBoYSAqIGcuYnJpZ2h0bmVzc30pYCk7XG4gICAgICAgIGhhbG9HcmFkLmFkZENvbG9yU3RvcCgxLCBgaHNsYSgke2h1ZX0sIDgwJSwgNTAlLCAwKWApO1xuICAgICAgfVxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGhhbG9HcmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIGhhbG9SLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBCcmlnaHQgY29yZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgMjUwLCAyNTUsICR7ZGVwdGhBbHBoYX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCBNYXRoLm1heCgxLjEsIHIgKiAwLjU4KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gQW5jaG9yIGNsdXN0ZXIgcHVsc2luZyB0YXJnZXQgcmluZyB3aGVuIGluc2lkZSBhY3RpdmUgc2xpY2VcbiAgICAgIGlmIChnLmlzQW5jaG9yICYmIGluU2xpY2UgJiYgIXAudGl0bGVTaG93Y2FzZSkge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbihwLnRpbWUgKiAzLjIgKyBnLnggKiAwLjA1KSAqIDAuMTQ7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICAgICAgcC50b29sID09PSAnZmlsYW1lbnQnXG4gICAgICAgICAgICA/IGByZ2JhKDg3LCAyMzIsIDI1NSwgJHswLjg1ICogZGVwdGhBbHBoYX0pYFxuICAgICAgICAgICAgOiBgcmdiYSgxOTUsIDEzOCwgMjU1LCAkezAuNTIgKiBkZXB0aEFscGhhfSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gcC50b29sID09PSAnZmlsYW1lbnQnID8gMS44IDogMS4yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCAoMTMgKyAocC50b29sID09PSAnZmlsYW1lbnQnID8gMyA6IDApKSAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBDb21wYWN0IGNsdXN0ZXIgbGFiZWxcbiAgICAgICAgY3R4LmZvbnQgPSAnNjAwIDEwLjVweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIyNiwgMjEyLCAyNTUsICR7MC44ICogZGVwdGhBbHBoYX0pYDtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHguZmlsbFRleHQoZy5uYW1lLCBwb3MueCwgcG9zLnkgLSAxOSk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNi4gUGxhY2VkIE1hcHBlZCBWb2lkIFByb2Jlc1xuICAgIGZvciAoY29uc3QgcHJvYmUgb2YgcC5wbGFjZWRQcm9iZXMpIHtcbiAgICAgIGNvbnN0IGR6ID0gTWF0aC5hYnMocHJvYmUuek1seSAtIHAuc2xpY2VNbHkpO1xuICAgICAgaWYgKGR6ID4gcC5zZWN0b3Iuc2xpY2VUaGlja25lc3NNbHkgKiAxLjM1KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHZpcyA9IE1hdGgubWF4KDAuMiwgMSAtIGR6IC8gKHAuc2VjdG9yLnNsaWNlVGhpY2tuZXNzTWx5ICogMS4zNSkpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy53b3JsZFRvU2NyZWVuKHByb2JlLngsIHByb2JlLnksIHAuY2FtWCwgcC5jYW1ZLCBwLnpvb20pO1xuICAgICAgY29uc3QgclB4ID0gcHJvYmUucmFkaXVzTWx5ICogKDEgKyAwLjE4ICogcC5kYXJrRW5lcmd5QmxlbmQpICogc2NhbGU7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMywgMiwgOSwgJHswLjQyICogdmlzfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIHJQeCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoODcsIDIzMiwgMjU1LCAkezAuODIgKiB2aXN9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNV0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIHJQeCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgLy8gRGlhbWV0ZXIgcnVsZXIgbGluZSAmIGxhYmVsXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg4NywgMjMyLCAyNTUsICR7MC4zNSAqIHZpc30pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwb3MueCAtIHJQeCwgcG9zLnkpO1xuICAgICAgY3R4LmxpbmVUbyhwb3MueCArIHJQeCwgcG9zLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxMTAsIDI0NSwgMjU1LCAkezAuOTUgKiB2aXN9KWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQocHJvYmUubmFtZS50b1VwcGVyQ2FzZSgpLCBwb3MueCwgcG9zLnkgLSA4KTtcbiAgICAgIGN0eC5mb250ID0gJzQwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDEwNywgMjU1LCAxODQsICR7MC45MiAqIHZpc30pYDtcbiAgICAgIGNvbnN0IGRpYW0gPSBNYXRoLnJvdW5kKHByb2JlLnJhZGl1c01seSAqIDIgKiAoMSArIDAuMTggKiBwLmRhcmtFbmVyZ3lCbGVuZCkpO1xuICAgICAgY3R4LmZpbGxUZXh0KGAke2RpYW19IE1seSBcdTAwQjcgJHtwcm9iZS51bmRlcmRlbnNpdHlQY3R9JSBFTVBUWWAsIHBvcy54LCBwb3MueSArIDEyKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNy4gQWN0aXZlIEZpbGFtZW50IERyYWcgVGV0aGVyXG4gICAgaWYgKHAuZmlsYW1lbnREcmFnKSB7XG4gICAgICBjb25zdCBmcm9tRXhwID0gdGhpcy5hcHBseUV4cGFuc2lvbihwLmZpbGFtZW50RHJhZy5mcm9tTm9kZS54LCBwLmZpbGFtZW50RHJhZy5mcm9tTm9kZS55LCBwLnNlY3RvciwgcC5kYXJrRW5lcmd5QmxlbmQpO1xuICAgICAgY29uc3QgcDAgPSB0aGlzLndvcmxkVG9TY3JlZW4oZnJvbUV4cC54LCBmcm9tRXhwLnksIHAuY2FtWCwgcC5jYW1ZLCBwLnpvb20pO1xuICAgICAgbGV0IHAxID0gdGhpcy53b3JsZFRvU2NyZWVuKHAuZmlsYW1lbnREcmFnLmN1cnJlbnRXb3JsZFgsIHAuZmlsYW1lbnREcmFnLmN1cnJlbnRXb3JsZFksIHAuY2FtWCwgcC5jYW1ZLCBwLnpvb20pO1xuICAgICAgaWYgKHAuZmlsYW1lbnREcmFnLmhvdmVyVGFyZ2V0KSB7XG4gICAgICAgIGNvbnN0IHRvRXhwID0gdGhpcy5hcHBseUV4cGFuc2lvbihwLmZpbGFtZW50RHJhZy5ob3ZlclRhcmdldC54LCBwLmZpbGFtZW50RHJhZy5ob3ZlclRhcmdldC55LCBwLnNlY3RvciwgcC5kYXJrRW5lcmd5QmxlbmQpO1xuICAgICAgICBwMSA9IHRoaXMud29ybGRUb1NjcmVlbih0b0V4cC54LCB0b0V4cC55LCBwLmNhbVgsIHAuY2FtWSwgcC56b29tKTtcbiAgICAgIH1cblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHAuZmlsYW1lbnREcmFnLmhvdmVyVGFyZ2V0ID8gJyM2QkZGQjgnIDogJyM1N0U4RkYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICBjdHguc2V0TGluZURhc2goWzgsIDZdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocDAueCwgcDAueSk7XG4gICAgICBjdHgubGluZVRvKHAxLngsIHAxLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA4LiBBY3RpdmUgVm9pZCBTY2FubmVyIERyYWcgQnViYmxlXG4gICAgaWYgKHAudm9pZERyYWcpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMud29ybGRUb1NjcmVlbihwLnZvaWREcmFnLndvcmxkWCwgcC52b2lkRHJhZy53b3JsZFksIHAuY2FtWCwgcC5jYW1ZLCBwLnpvb20pO1xuICAgICAgY29uc3QgclB4ID0gcC52b2lkRHJhZy5yYWRpdXNNbHkgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGNvbCA9IHAudm9pZERyYWcuaXNUb29EZW5zZSA/ICcjRkY2QjhBJyA6ICcjNTdFOEZGJztcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLnZvaWREcmFnLmlzVG9vRGVuc2UgPyAncmdiYSgyNTUsIDg1LCAxMjAsIDAuMTQpJyA6ICdyZ2JhKDg3LCAyMzIsIDI1NSwgMC4xMSknO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIE1hdGgubWF4KDgsIHJQeCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICBjdHguc2V0TGluZURhc2goWzYsIDRdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCBNYXRoLm1heCg4LCByUHgpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjb2w7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjb25zdCBkaWFtID0gTWF0aC5yb3VuZChwLnZvaWREcmFnLnJhZGl1c01seSAqIDIpO1xuICAgICAgY3R4LmZpbGxUZXh0KGBcdTAwRDggJHtkaWFtfSBNbHlgLCBwb3MueCwgcG9zLnkgLSA2KTtcbiAgICAgIGN0eC5maWxsVGV4dChcbiAgICAgICAgcC52b2lkRHJhZy5pc1Rvb0RlbnNlID8gYFRPTyBERU5TRSAoJHtwLnZvaWREcmFnLnVuZGVyZGVuc2l0eVBjdH0lIEVNUFRZKWAgOiBgJHtwLnZvaWREcmFnLnVuZGVyZGVuc2l0eVBjdH0lIFVOREVSREVOU0VgLFxuICAgICAgICBwb3MueCxcbiAgICAgICAgcG9zLnkgKyAxMlxuICAgICAgKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gOS4gU2VsZWN0ZWQgLyBIb3ZlcmVkIEdhbGF4eSBTcGVjdHJvZ3JhcGggUmV0aWNsZVxuICAgIGNvbnN0IGZvY3VzR2FsYXh5ID0gcC5zZWxlY3RlZEdhbGF4eSB8fCBwLmhvdmVyZWRHYWxheHk7XG4gICAgaWYgKGZvY3VzR2FsYXh5ICYmICFwLnRpdGxlU2hvd2Nhc2UpIHtcbiAgICAgIGNvbnN0IGV4cCA9IHRoaXMuYXBwbHlFeHBhbnNpb24oZm9jdXNHYWxheHkueCwgZm9jdXNHYWxheHkueSwgcC5zZWN0b3IsIHAuZGFya0VuZXJneUJsZW5kKTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMud29ybGRUb1NjcmVlbihleHAueCwgZXhwLnksIHAuY2FtWCwgcC5jYW1ZLCBwLnpvb20pO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGZvY3VzR2FsYXh5ID09PSBwLnNlbGVjdGVkR2FsYXh5ID8gJyM1N0U4RkYnIDogJ3JnYmEoMTgyLCAxMjQsIDI1NSwgMC43NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgIGNvbnN0IHIgPSAxNjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAvLyBDcm9zc2hhaXIgdGlja3NcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocG9zLnggLSByIC0gNiwgcG9zLnkpO1xuICAgICAgY3R4LmxpbmVUbyhwb3MueCAtIHIgKyAyLCBwb3MueSk7XG4gICAgICBjdHgubW92ZVRvKHBvcy54ICsgciAtIDIsIHBvcy55KTtcbiAgICAgIGN0eC5saW5lVG8ocG9zLnggKyByICsgNiwgcG9zLnkpO1xuICAgICAgY3R4Lm1vdmVUbyhwb3MueCwgcG9zLnkgLSByIC0gNik7XG4gICAgICBjdHgubGluZVRvKHBvcy54LCBwb3MueSAtIHIgKyAyKTtcbiAgICAgIGN0eC5tb3ZlVG8ocG9zLngsIHBvcy55ICsgciAtIDIpO1xuICAgICAgY3R4LmxpbmVUbyhwb3MueCwgcG9zLnkgKyByICsgNik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDEwLiBEaXNjb3ZlcnkgUHVsc2UgUmluZ3NcbiAgICBmb3IgKGNvbnN0IHJpbmcgb2YgcC5wdWxzZVJpbmdzKSB7XG4gICAgICBjb25zdCB0ID0gcmluZy5hZ2UgLyByaW5nLm1heEFnZTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMud29ybGRUb1NjcmVlbihyaW5nLngsIHJpbmcueSwgcC5jYW1YLCBwLmNhbVksIHAuem9vbSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcmluZy5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIDEgLSB0KTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjUgKiAoMSAtIHQgKiAwLjUpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksICgxMiArIHJpbmcubWF4UmFkaXVzTWx5ICogdCkgKiBzY2FsZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdSYWRhckdyaWQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGN4OiBudW1iZXIsIGN5OiBudW1iZXIsIHNjYWxlOiBudW1iZXIsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBDb25jZW50cmljIE1seSBkaXN0YW5jZSByaW5nc1xuICAgIGNvbnN0IHJpbmdzID0gWzEwMCwgMjAwLCAzMDAsIDQwMF07XG4gICAgY3R4LmZvbnQgPSAnNDAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcblxuICAgIGZvciAoY29uc3Qgck1seSBvZiByaW5ncykge1xuICAgICAgY29uc3QgclB4ID0gck1seSAqIHNjYWxlO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTU1LCAxMTIsIDIzNSwgMC4xNiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgclB4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNzUsIDE2MywgMjA2LCAwLjQyKSc7XG4gICAgICBjdHguZmlsbFRleHQoYCR7ck1seX0gTWx5YCwgY3ggKyA2LCBjeSAtIHJQeCArIDEyKTtcbiAgICB9XG5cbiAgICAvLyBSYWRpYWwgUmlnaHQgQXNjZW5zaW9uIChSQSkgc3Bva2VzXG4gICAgY29uc3QgbWF4UiA9IDQyMCAqIHNjYWxlO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoaSAvIDgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNTUsIDExMiwgMjM1LCAwLjExKSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGN4LCBjeSk7XG4gICAgICBjdHgubGluZVRvKGN4ICsgTWF0aC5jb3MoYW5nKSAqIG1heFIsIGN5ICsgTWF0aC5zaW4oYW5nKSAqIG1heFIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjb25zdCBseCA9IGN4ICsgTWF0aC5jb3MoYW5nKSAqIChtYXhSICsgMTQpO1xuICAgICAgY29uc3QgbHkgPSBjeSArIE1hdGguc2luKGFuZykgKiAobWF4UiArIDE0KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNjAsIDE0NiwgMTk4LCAwLjM2KSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoYFJBICR7aSAqIDN9aGAsIGx4LCBseSArIDMpO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSByb3RhdGluZyBvYnNlcnZhdG9yeSByYWRhciBzd2VlcFxuICAgIGNvbnN0IHN3ZWVwQW5nbGUgPSAodGltZSAqIDAuMjgpICUgKE1hdGguUEkgKiAyKTtcbiAgICBjb25zdCBzd2VlcEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCAwLCBjeCwgY3ksIG1heFIpO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoODcsIDIzMiwgMjU1LCAwLjA2KScpO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTgyLCAxMjQsIDI1NSwgMC4wKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzd2VlcEdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIGN5KTtcbiAgICBjdHguYXJjKGN4LCBjeSwgbWF4Uiwgc3dlZXBBbmdsZSAtIDAuMzUsIHN3ZWVwQW5nbGUpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoODcsIDIzMiwgMjU1LCAwLjE4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCwgY3kpO1xuICAgIGN0eC5saW5lVG8oY3ggKyBNYXRoLmNvcyhzd2VlcEFuZ2xlKSAqIG1heFIsIGN5ICsgTWF0aC5zaW4oc3dlZXBBbmdsZSkgKiBtYXhSKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQ09OQ0VQVF9XSVpBUkRTLFxuICBHTE9TU0FSWV9URVJNUyxcbiAgVFVUT1JJQUxfU1RFUFMsXG4gIGdldENhcnRvZ3JhcGhlclJhbmssXG4gIHJlbmRlcldpemFyZERpYWdyYW1TdmcsXG59IGZyb20gJy4vZGF0YS9lZHVjYXRpb24nO1xuaW1wb3J0IHsgQ29uY2VwdFdpemFyZCwgR2FsYXh5Tm9kZSwgU2VjdG9yRGVmaW5pdGlvbiwgVG9vbE1vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0U2VjdG9yOiAoaW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbE1vZGUpID0+IHZvaWQ7XG4gIG9uU2xpY2VDaGFuZ2U6IChtbHk6IG51bWJlcikgPT4gdm9pZDtcbiAgb25ab29tRGVsdGE6IChmYWN0b3I6IG51bWJlcikgPT4gdm9pZDtcbiAgb25ab29tUmVzZXQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVFcG9jaDogKCkgPT4gdm9pZDtcbiAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uQ2xvc2VTcGVjdHJvOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5HdWlkZTogKCkgPT4gdm9pZDtcbiAgb25OZXh0U2VjdG9yOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgT2JzZXJ2YXRvcnlVSSB7XG4gIHByaXZhdGUgY2I6IFVJQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICBwcml2YXRlIHNlY3RvclNlbGVjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWN0b3Itc2VsZWN0JykgYXMgSFRNTFNlbGVjdEVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvZ3Jlc3NQY3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZ3Jlc3MtcGN0JykhO1xuICBwcml2YXRlIHByb2dyZXNzRmlsbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wcm9ncmVzcy1maWxsJykhO1xuICBwcml2YXRlIHJhbmtFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmFuaycpITtcbiAgcHJpdmF0ZSBwb2ludHNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcG9pbnRzJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSE7XG4gIHByaXZhdGUgYnRuR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykhO1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpITtcbiAgcHJpdmF0ZSBidG5FcG9jaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZXBvY2gnKSE7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1iYW5uZXInKSE7XG4gIHByaXZhdGUgdHV0U3RlcFBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtcGlsbCcpITtcbiAgcHJpdmF0ZSB0dXRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10ZXh0JykhO1xuICBwcml2YXRlIGJ0blNraXBUdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNraXAtdHV0JykhO1xuXG4gIHByaXZhdGUgb2JqTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvYmotbGlzdCcpITtcbiAgcHJpdmF0ZSBzcGVjdHJvQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcGVjdHJvLWNhcmQnKSE7XG4gIHByaXZhdGUgc3BlY3Ryb05hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BlY3Ryby1uYW1lJykhO1xuICBwcml2YXRlIHNwZWN0cm9aID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWN0cm8teicpITtcbiAgcHJpdmF0ZSBzcGVjdHJvTWx5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWN0cm8tbWx5JykhO1xuICBwcml2YXRlIHNwZWN0cm9WZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BlY3Ryby12ZWwnKSE7XG4gIHByaXZhdGUgc3BlY3Ryb0NsYXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWN0cm8tY2xhc3MnKSE7XG4gIHByaXZhdGUgc3BlY3RydW1CYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BlY3RydW0tYmFyJykhO1xuICBwcml2YXRlIGJ0bkNsb3NlU3BlY3RybyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2Utc3BlY3RybycpITtcblxuICBwcml2YXRlIHNsaWNlUmVhZG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGljZS1yZWFkb3V0JykhO1xuICBwcml2YXRlIHNsaWNlU2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWNlLXNsaWRlcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpY2VNYXJrZXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWNlLW1hcmtlcnMnKSE7XG4gIHByaXZhdGUgYnRuU2xpY2VEb3duID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zbGljZS1kb3duJykhO1xuICBwcml2YXRlIGJ0blNsaWNlVXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNsaWNlLXVwJykhO1xuXG4gIHByaXZhdGUgYnRuWm9vbU91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tem9vbS1vdXQnKSE7XG4gIHByaXZhdGUgYnRuWm9vbVJlc2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi16b29tLXJlc2V0JykhO1xuICBwcml2YXRlIGJ0blpvb21JbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tem9vbS1pbicpITtcblxuICBwcml2YXRlIHRvYXN0QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJhcicpITtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHdpemFyZE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC1tb2RhbCcpITtcbiAgcHJpdmF0ZSB3aXphcmRCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtYmFkZ2UnKSE7XG4gIHByaXZhdGUgd2l6YXJkVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLXRpdGxlJykhO1xuICBwcml2YXRlIHdpemFyZERpYWdyYW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLWRpYWdyYW0nKSE7XG4gIHByaXZhdGUgd2l6YXJkQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtYm9keScpITtcbiAgcHJpdmF0ZSB3aXphcmRBbmFsb2d5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC1hbmFsb2d5JykhO1xuICBwcml2YXRlIHdpemFyZFBhZ2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC1wYWdlcycpITtcbiAgcHJpdmF0ZSBidG5XaXphcmRQcmV2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi13aXphcmQtcHJldicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bldpemFyZE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdpemFyZC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICBwcml2YXRlIGJ0bkNsb3NlR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWdsb3NzYXJ5JykhO1xuXG4gIHByaXZhdGUgY29tcGxldGVNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb21wbGV0ZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLXRpdGxlJykhO1xuICBwcml2YXRlIGNvbXBsZXRlQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1ib2R5JykhO1xuICBwcml2YXRlIGNvbXBsZXRlQW5hbG9neSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1hbmFsb2d5JykhO1xuICBwcml2YXRlIGJ0blN0YXlTZWN0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXktc2VjdG9yJykhO1xuICBwcml2YXRlIGJ0bk5leHRTZWN0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtc2VjdG9yJykhO1xuXG4gIHByaXZhdGUgYWN0aXZlV2l6YXJkOiBDb25jZXB0V2l6YXJkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd2l6YXJkUGFnZUluZGV4ID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYjogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2I7XG4gICAgdGhpcy5wb3B1bGF0ZUdsb3NzYXJ5KCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydCgpKTtcbiAgICAvLyBBbGxvdyB0YXBwaW5nIGFueXdoZXJlIG9uIHRpdGxlIGNhcmQgYmFja2Ryb3AgdG8gYWxzbyBzdGFydCBpZiBjbGlja2luZyB0aGUgY2FyZCBDVEFcbiAgICB0aGlzLnNlY3RvclNlbGVjdC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uU2VsZWN0U2VjdG9yKE51bWJlcih0aGlzLnNlY3RvclNlbGVjdC52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50b29sLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0b29sID0gYnRuLmRhdGFzZXQudG9vbCBhcyBUb29sTW9kZTtcbiAgICAgICAgaWYgKHRvb2wpIHRoaXMuY2Iub25TZWxlY3RUb29sKHRvb2wpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsaWNlU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblNsaWNlQ2hhbmdlKE51bWJlcih0aGlzLnNsaWNlU2xpZGVyLnZhbHVlKSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5TbGljZURvd24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uU2xpY2VDaGFuZ2UoTnVtYmVyKHRoaXMuc2xpY2VTbGlkZXIudmFsdWUpIC0gMjApO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuU2xpY2VVcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25TbGljZUNoYW5nZShOdW1iZXIodGhpcy5zbGljZVNsaWRlci52YWx1ZSkgKyAyMCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blpvb21PdXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uWm9vbURlbHRhKDAuODQpKTtcbiAgICB0aGlzLmJ0blpvb21Jbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25ab29tRGVsdGEoMS4yKSk7XG4gICAgdGhpcy5idG5ab29tUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uWm9vbVJlc2V0KCkpO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG4gICAgdGhpcy5idG5HdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuR3VpZGUoKSk7XG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMub3Blbkdsb3NzYXJ5KCkpO1xuICAgIHRoaXMuYnRuQ2xvc2VHbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VHbG9zc2FyeSgpKTtcbiAgICB0aGlzLmJ0bkVwb2NoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZUVwb2NoKCkpO1xuICAgIHRoaXMuYnRuU2tpcFR1dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ta2lwVHV0b3JpYWwoKSk7XG4gICAgdGhpcy5idG5DbG9zZVNwZWN0cm8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQ2xvc2VTcGVjdHJvKCkpO1xuXG4gICAgdGhpcy5idG5XaXphcmRQcmV2LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMud2l6YXJkUGFnZUluZGV4ID4gMCkge1xuICAgICAgICB0aGlzLndpemFyZFBhZ2VJbmRleC0tO1xuICAgICAgICB0aGlzLnJlbmRlcldpemFyZFBhZ2UoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLmJ0bldpemFyZE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYWN0aXZlV2l6YXJkKSByZXR1cm47XG4gICAgICBpZiAodGhpcy53aXphcmRQYWdlSW5kZXggPCB0aGlzLmFjdGl2ZVdpemFyZC5wYWdlcy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMud2l6YXJkUGFnZUluZGV4Kys7XG4gICAgICAgIHRoaXMucmVuZGVyV2l6YXJkUGFnZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jbG9zZVdpemFyZCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdGF5U2VjdG9yLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb21wbGV0ZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zZXRIdWRIaWRkZW4oZmFsc2UpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuTmV4dFNlY3Rvci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2V0SHVkSGlkZGVuKGZhbHNlKTtcbiAgICAgIHRoaXMuY2Iub25OZXh0U2VjdG9yKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gR0xPU1NBUllfVEVSTVMubWFwKFxuICAgICAgKGl0ZW0pID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7aXRlbS50ZXJtfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2l0ZW0uZGVmaW5pdGlvbn08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktYW5hbG9neVwiPkFuYWxvZ3k6ICR7aXRlbS5hbmFsb2d5fTwvZGl2PlxuICAgICAgICA8L2Rpdj5gXG4gICAgKS5qb2luKCcnKTtcbiAgfVxuXG4gIGhpZGVUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpPy5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gIH1cblxuICB1cGRhdGVTZWN0b3JzRHJvcGRvd24oc2VjdG9yczogU2VjdG9yRGVmaW5pdGlvbltdLCBjdXJyZW50SW5kZXg6IG51bWJlciwgdW5sb2NrZWRJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zZWN0b3JTZWxlY3QuaW5uZXJIVE1MID0gc2VjdG9yc1xuICAgICAgLm1hcCgocywgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGxvY2tlZCA9IGlkeCA+IHVubG9ja2VkSW5kZXg7XG4gICAgICAgIHJldHVybiBgPG9wdGlvbiB2YWx1ZT1cIiR7aWR4fVwiICR7aWR4ID09PSBjdXJyZW50SW5kZXggPyAnc2VsZWN0ZWQnIDogJyd9ICR7bG9ja2VkID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAke2xvY2tlZCA/ICdcdUQ4M0RcdUREMTIgJyA6ICcnfSR7cy5zaG9ydFRpdGxlfVxuICAgICAgICA8L29wdGlvbj5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcbiAgICB0aGlzLnNlY3RvclNlbGVjdC52YWx1ZSA9IFN0cmluZyhjdXJyZW50SW5kZXgpO1xuICB9XG5cbiAgY29uZmlndXJlU2xpY2VSYW5nZShzZWN0b3I6IFNlY3RvckRlZmluaXRpb24sIHNsaWNlTWx5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNsaWNlU2xpZGVyLm1pbiA9IFN0cmluZyhzZWN0b3IubWluTWx5KTtcbiAgICB0aGlzLnNsaWNlU2xpZGVyLm1heCA9IFN0cmluZyhzZWN0b3IubWF4TWx5KTtcbiAgICB0aGlzLnNsaWNlU2xpZGVyLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoc2xpY2VNbHkpKTtcbiAgICB0aGlzLnVwZGF0ZVNsaWNlUmVhZG91dChzbGljZU1seSk7XG4gICAgdGhpcy51cGRhdGVTbGljZU1hcmtlcnMoc2VjdG9yKTtcblxuICAgIGlmIChzZWN0b3IuaGFzRGFya0VuZXJneVRvZ2dsZSkge1xuICAgICAgdGhpcy5idG5FcG9jaC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5FcG9jaC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuRXBvY2guY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlU2xpY2VSZWFkb3V0KHNsaWNlTWx5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB6ID0gKHNsaWNlTWx5IC8gMTM5NTApLnRvRml4ZWQoMyk7XG4gICAgdGhpcy5zbGljZVJlYWRvdXQudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHNsaWNlTWx5KX0gTWx5ICh6ID0gJHt6fSlgO1xuICAgIHRoaXMuc2xpY2VTbGlkZXIudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChzbGljZU1seSkpO1xuICB9XG5cbiAgdXBkYXRlU2xpY2VNYXJrZXJzKHNlY3RvcjogU2VjdG9yRGVmaW5pdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IHNwYW4gPSBNYXRoLm1heCgxLCBzZWN0b3IubWF4TWx5IC0gc2VjdG9yLm1pbk1seSk7XG4gICAgY29uc3QgbWFya2Vyczogc3RyaW5nW10gPSBbXTtcblxuICAgIGZvciAoY29uc3QgZiBvZiBzZWN0b3IudGFyZ2V0RmlsYW1lbnRzKSB7XG4gICAgICBjb25zdCBwY3QgPSAoKGYuc2xpY2VDZW50ZXJNbHkgLSBzZWN0b3IubWluTWx5KSAvIHNwYW4pICogMTAwO1xuICAgICAgbWFya2Vycy5wdXNoKFxuICAgICAgICBgPHNwYW4gY2xhc3M9XCJzbGljZS1tYXJrZXIgJHtmLnRyYWNlZCA/ICdkb25lLW0nIDogJyd9XCIgc3R5bGU9XCJsZWZ0OiR7cGN0LnRvRml4ZWQoMSl9JVwiIHRpdGxlPVwiJHtmLm5hbWV9ICgke2Yuc2xpY2VDZW50ZXJNbHl9IE1seSlcIj48L3NwYW4+YFxuICAgICAgKTtcbiAgICB9XG4gICAgZm9yIChjb25zdCB2IG9mIHNlY3Rvci50YXJnZXRWb2lkcykge1xuICAgICAgY29uc3QgcGN0ID0gKCh2LnpNbHkgLSBzZWN0b3IubWluTWx5KSAvIHNwYW4pICogMTAwO1xuICAgICAgbWFya2Vycy5wdXNoKFxuICAgICAgICBgPHNwYW4gY2xhc3M9XCJzbGljZS1tYXJrZXIgdm9pZC1tICR7di5tYXBwZWQgPyAnZG9uZS1tJyA6ICcnfVwiIHN0eWxlPVwibGVmdDoke3BjdC50b0ZpeGVkKDEpfSVcIiB0aXRsZT1cIiR7di5uYW1lfSAoJHt2LnpNbHl9IE1seSlcIj48L3NwYW4+YFxuICAgICAgKTtcbiAgICB9XG4gICAgdGhpcy5zbGljZU1hcmtlcnMuaW5uZXJIVE1MID0gbWFya2Vycy5qb2luKCcnKTtcbiAgfVxuXG4gIHVwZGF0ZVRvb2xCdXR0b25zKGFjdGl2ZVRvb2w6IFRvb2xNb2RlKTogdm9pZCB7XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50b29sLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGJ0bi5kYXRhc2V0LnRvb2wgPT09IGFjdGl2ZVRvb2wpO1xuICAgIH0pO1xuICB9XG5cbiAgdXBkYXRlRXBvY2hCdXR0b24oZXhwYW5kZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bkVwb2NoLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGV4cGFuZGVkKTtcbiAgICB0aGlzLmJ0bkVwb2NoLnRleHRDb250ZW50ID0gZXhwYW5kZWQgPyAnRXBvY2g6ICs1IEd5cicgOiAnKzUgR3lyIEV4cGFuc2lvbic7XG4gIH1cblxuICB1cGRhdGVNdXRlQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NGWCBPbic7XG4gIH1cblxuICB1cGRhdGVIdWRQcm9ncmVzcyhzZWN0b3I6IFNlY3RvckRlZmluaXRpb24sIHBvaW50czogbnVtYmVyLCBzY2FubmVkQ291bnQ6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgdHJhY2VkID0gc2VjdG9yLnRhcmdldEZpbGFtZW50cy5maWx0ZXIoKGYpID0+IGYudHJhY2VkKS5sZW5ndGg7XG4gICAgY29uc3QgdG90YWxGID0gc2VjdG9yLnRhcmdldEZpbGFtZW50cy5sZW5ndGg7XG4gICAgY29uc3QgbWFwcGVkID0gc2VjdG9yLnRhcmdldFZvaWRzLmZpbHRlcigodikgPT4gdi5tYXBwZWQpLmxlbmd0aDtcbiAgICBjb25zdCB0b3RhbFYgPSBzZWN0b3IudGFyZ2V0Vm9pZHMubGVuZ3RoO1xuICAgIGNvbnN0IGNhcHBlZFNwZWMgPSBNYXRoLm1pbihzY2FubmVkQ291bnQsIHNlY3Rvci5zcGVjdHJvZ3JhcGhHb2FsKTtcblxuICAgIGNvbnN0IHRvdGFsVGFza3MgPSB0b3RhbEYgKyB0b3RhbFYgKyBzZWN0b3Iuc3BlY3Ryb2dyYXBoR29hbDtcbiAgICBjb25zdCBkb25lVGFza3MgPSB0cmFjZWQgKyBtYXBwZWQgKyBjYXBwZWRTcGVjO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoKGRvbmVUYXNrcyAvIE1hdGgubWF4KDEsIHRvdGFsVGFza3MpKSAqIDEwMCk7XG5cbiAgICB0aGlzLnByb2dyZXNzUGN0RWwudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG4gICAgdGhpcy5wcm9ncmVzc0ZpbGxFbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICB0aGlzLnJhbmtFbC50ZXh0Q29udGVudCA9IGdldENhcnRvZ3JhcGhlclJhbmsocG9pbnRzKTtcbiAgICB0aGlzLnBvaW50c0VsLnRleHRDb250ZW50ID0gYCR7cG9pbnRzfSBQVFNgO1xuXG4gICAgdGhpcy5vYmpMaXN0LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJvYmotcm93ICR7Y2FwcGVkU3BlYyA+PSBzZWN0b3Iuc3BlY3Ryb2dyYXBoR29hbCA/ICdkb25lJyA6ICcnfVwiPlxuICAgICAgICA8c3Bhbj5TcGVjdHJvZ3JhcGggU2NhbnM8L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwib2JqLWNvdW50XCI+JHtjYXBwZWRTcGVjfS8ke3NlY3Rvci5zcGVjdHJvZ3JhcGhHb2FsfTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm9iai1yb3cgJHt0cmFjZWQgPj0gdG90YWxGID8gJ2RvbmUnIDogJyd9XCI+XG4gICAgICAgIDxzcGFuPkZpbGFtZW50cyBUcmFjZWQ8L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwib2JqLWNvdW50XCI+JHt0cmFjZWR9LyR7dG90YWxGfTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm9iai1yb3cgJHttYXBwZWQgPj0gdG90YWxWID8gJ2RvbmUnIDogJyd9XCI+XG4gICAgICAgIDxzcGFuPkNvc21pYyBWb2lkcyBNYXBwZWQ8L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwib2JqLWNvdW50XCI+JHttYXBwZWR9LyR7dG90YWxWfTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnVwZGF0ZVNsaWNlTWFya2VycyhzZWN0b3IpO1xuICAgIHJldHVybiBwY3Q7XG4gIH1cblxuICB1cGRhdGVUdXRvcmlhbFN0ZXAoc3RlcDogbnVtYmVyLCBjb21wbGV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoY29tcGxldGVkIHx8IHN0ZXAgPCAxIHx8IHN0ZXAgPiBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGluZm8gPSBUVVRPUklBTF9TVEVQU1tzdGVwIC0gMV07XG4gICAgdGhpcy50dXRTdGVwUGlsbC50ZXh0Q29udGVudCA9IGBTVEVQICR7c3RlcH0vJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICB0aGlzLnR1dFRleHQuaW5uZXJIVE1MID0gaW5mby50ZXh0O1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93U3BlY3Ryb2dyYXBoKGdhbGF4eTogR2FsYXh5Tm9kZSB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIWdhbGF4eSkge1xuICAgICAgdGhpcy5zcGVjdHJvQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5zcGVjdHJvQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNwZWN0cm9OYW1lLnRleHRDb250ZW50ID0gZ2FsYXh5Lm5hbWU7XG4gICAgdGhpcy5zcGVjdHJvWi50ZXh0Q29udGVudCA9IGdhbGF4eS5yZWRzaGlmdC50b0ZpeGVkKDQpO1xuICAgIHRoaXMuc3BlY3Ryb01seS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoZ2FsYXh5LnpNbHkpfSBNbHlgO1xuICAgIHRoaXMuc3BlY3Ryb1ZlbC50ZXh0Q29udGVudCA9IGAke2dhbGF4eS52ZWxvY2l0eUttcy50b0xvY2FsZVN0cmluZygpfSBrbS9zYDtcbiAgICB0aGlzLnNwZWN0cm9DbGFzcy50ZXh0Q29udGVudCA9XG4gICAgICBnYWxheHkubWFzc0NsYXNzID09PSAnY2x1c3RlcidcbiAgICAgICAgPyAnR2FsYXh5IENsdXN0ZXInXG4gICAgICAgIDogZ2FsYXh5LnNwZWN0cnVtVHlwZSA9PT0gJ3F1YXNhcidcbiAgICAgICAgICA/ICdRdWFzYXIgQmVhY29uJ1xuICAgICAgICAgIDogZ2FsYXh5LnNwZWN0cnVtVHlwZSA9PT0gJ3NwaXJhbCdcbiAgICAgICAgICAgID8gJ1NwaXJhbCBHYWxheHknXG4gICAgICAgICAgICA6ICdFbGxpcHRpY2FsIEdhbGF4eSc7XG5cbiAgICAvLyBEcmF3IHJlc3QtZnJhbWUgdnMgcmVkc2hpZnRlZCBzcGVjdHJhbCBhYnNvcnB0aW9uIGxpbmVzIChDYSBIL0ssIEgtYmV0YSwgSC1hbHBoYSlcbiAgICBjb25zdCByZXN0UGN0cyA9IFsxOCwgNDQsIDcyXTtcbiAgICAvLyBWaXN1YWxseSBleGFnZ2VyYXRlIHJlZHNoaWZ0IHNoaWZ0IHNsaWdodGx5IHNvIEstMTIgbGVhcm5lcnMgaW1tZWRpYXRlbHkgc2VlIGxpbmVzIG1vdmluZyByaWdodCAocmVkZGVyKVxuICAgIGNvbnN0IHNoaWZ0UGN0ID0gTWF0aC5taW4oMjQsIGdhbGF4eS5yZWRzaGlmdCAqIDIxMCk7XG4gICAgdGhpcy5zcGVjdHJ1bUJhci5pbm5lckhUTUwgPSByZXN0UGN0c1xuICAgICAgLm1hcChcbiAgICAgICAgKHApID0+XG4gICAgICAgICAgYDxkaXYgY2xhc3M9XCJzcGVjdHJ1bS1saW5lIHJlc3RcIiBzdHlsZT1cImxlZnQ6JHtwfSVcIj48L2Rpdj5cbiAgICAgICAgICAgPGRpdiBjbGFzcz1cInNwZWN0cnVtLWxpbmVcIiBzdHlsZT1cImxlZnQ6JHtNYXRoLm1pbig5NywgcCArIHNoaWZ0UGN0KS50b0ZpeGVkKDEpfSVcIj48L2Rpdj5gXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnZ29vZCcgfCAnd2FybicgPSAnaW5mbycpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0QmFyLnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLnRvYXN0QmFyLmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7dG9uZSA9PT0gJ3dhcm4nID8gJ3dhcm4nIDogdG9uZSA9PT0gJ2dvb2QnID8gJ2dvb2QnIDogJyd9YDtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdEJhci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfSwgMzEwMCk7XG4gIH1cblxuICBwcml2YXRlIHNldEh1ZEhpZGRlbihoaWRkZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpPy5jbGFzc0xpc3QudG9nZ2xlKCdodWQtaGlkZGVuJywgaGlkZGVuKTtcbiAgfVxuXG4gIG9wZW5XaXphcmQod2l6YXJkSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHdpeiA9IENPTkNFUFRfV0laQVJEU1t3aXphcmRJZF07XG4gICAgaWYgKCF3aXopIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZVdpemFyZCA9IHdpejtcbiAgICB0aGlzLndpemFyZFBhZ2VJbmRleCA9IDA7XG4gICAgdGhpcy5yZW5kZXJXaXphcmRQYWdlKCk7XG4gICAgdGhpcy53aXphcmRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNldEh1ZEhpZGRlbih0cnVlKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV2l6YXJkUGFnZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlV2l6YXJkKSByZXR1cm47XG4gICAgY29uc3QgcGFnZSA9IHRoaXMuYWN0aXZlV2l6YXJkLnBhZ2VzW3RoaXMud2l6YXJkUGFnZUluZGV4XTtcbiAgICBjb25zdCB0b3RhbCA9IHRoaXMuYWN0aXZlV2l6YXJkLnBhZ2VzLmxlbmd0aDtcbiAgICB0aGlzLndpemFyZEJhZGdlLnRleHRDb250ZW50ID0gdGhpcy5hY3RpdmVXaXphcmQuYmFkZ2U7XG4gICAgdGhpcy53aXphcmRUaXRsZS50ZXh0Q29udGVudCA9IHBhZ2UuaGVhZGluZztcbiAgICB0aGlzLndpemFyZERpYWdyYW0uaW5uZXJIVE1MID0gcmVuZGVyV2l6YXJkRGlhZ3JhbVN2ZyhwYWdlLmRpYWdyYW0pO1xuICAgIHRoaXMud2l6YXJkQm9keS50ZXh0Q29udGVudCA9IHBhZ2UuYm9keTtcbiAgICB0aGlzLndpemFyZEFuYWxvZ3kuaW5uZXJIVE1MID0gYDxzdHJvbmc+VGhpbmsgb2YgaXQgbGlrZS4uLjwvc3Ryb25nPiR7cGFnZS5hbmFsb2d5fWA7XG4gICAgdGhpcy53aXphcmRQYWdlcy50ZXh0Q29udGVudCA9IHRvdGFsID4gMSA/IGBQYWdlICR7dGhpcy53aXphcmRQYWdlSW5kZXggKyAxfSBvZiAke3RvdGFsfWAgOiAnRmllbGQgQnJpZWZpbmcnO1xuICAgIHRoaXMuYnRuV2l6YXJkUHJldi5zdHlsZS5kaXNwbGF5ID0gdGhpcy53aXphcmRQYWdlSW5kZXggPiAwID8gJ2lubGluZS1mbGV4JyA6ICdub25lJztcbiAgICB0aGlzLmJ0bldpemFyZE5leHQudGV4dENvbnRlbnQgPSB0aGlzLndpemFyZFBhZ2VJbmRleCA8IHRvdGFsIC0gMSA/ICdOZXh0JyA6ICdHb3QgSXQhJztcbiAgfVxuXG4gIGNsb3NlV2l6YXJkKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlV2l6YXJkID0gbnVsbDtcbiAgICB0aGlzLndpemFyZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2V0SHVkSGlkZGVuKGZhbHNlKTtcbiAgfVxuXG4gIGlzV2l6YXJkT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gIXRoaXMud2l6YXJkTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgfVxuXG4gIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zZXRIdWRIaWRkZW4odHJ1ZSk7XG4gIH1cblxuICBjbG9zZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNldEh1ZEhpZGRlbihmYWxzZSk7XG4gIH1cblxuICBzaG93U2VjdG9yQ29tcGxldGUoc2VjdG9yOiBTZWN0b3JEZWZpbml0aW9uLCBoYXNOZXh0OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jb21wbGV0ZVRpdGxlLnRleHRDb250ZW50ID0gYCR7c2VjdG9yLnRpdGxlfSBDb21wbGV0ZSFgO1xuICAgIHRoaXMuY29tcGxldGVCb2R5LnRleHRDb250ZW50ID0gc2VjdG9yLmNvbXBsZXRpb25UYWtlYXdheTtcbiAgICB0aGlzLmNvbXBsZXRlQW5hbG9neS5pbm5lckhUTUwgPSBgPHN0cm9uZz5Bc3Ryb3BoeXNpY3MgVGFrZWF3YXk8L3N0cm9uZz4ke3NlY3Rvci5jb21wbGV0aW9uRmFjdH1gO1xuICAgIHRoaXMuYnRuTmV4dFNlY3Rvci50ZXh0Q29udGVudCA9IGhhc05leHQgPyAnTGF1bmNoIE5leHQgU2VjdG9yJyA6ICdSZXBsYXkgU3VydmV5JztcbiAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zZXRIdWRIaWRkZW4odHJ1ZSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgT2JzZXJ2YXRvcnlBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgZ2V0Q2FydG9ncmFwaGVyUmFuayB9IGZyb20gJy4vZGF0YS9lZHVjYXRpb24nO1xuaW1wb3J0IHsgY3JlYXRlQWxsU2VjdG9ycyB9IGZyb20gJy4vZGF0YS9zZWN0b3JzJztcbmltcG9ydCB7IEFjdGl2ZUZpbGFtZW50RHJhZywgQWN0aXZlVm9pZERyYWcsIFB1bHNlUmluZywgUmFkYXJSZW5kZXJlciB9IGZyb20gJy4vcmFkYXJSZW5kZXJlcic7XG5pbXBvcnQgeyBHYWxheHlOb2RlLCBQbGFjZWRWb2lkUHJvYmUsIFNhdmVkUHJvZ3Jlc3MsIFNjcmVlbk1vZGUsIFNlY3RvckRlZmluaXRpb24sIFRvb2xNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBPYnNlcnZhdG9yeVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2Nvc21pY192b2lkX2NhcnRvZ3JhcGhlcl9zYXZlX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlZFByb2dyZXNzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBwb2ludHM6IDAsXG4gIHVubG9ja2VkU2VjdG9ySW5kZXg6IDAsXG4gIHNlZW5XaXphcmRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZTogZmFsc2UsXG4gIGNvbXBsZXRlZFNlY3RvcnM6IFtdLFxufTtcblxuY2xhc3MgQ29zbWljVm9pZENhcnRvZ3JhcGhlckdhbWUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVuZGVyZXI6IFJhZGFyUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IE9ic2VydmF0b3J5QXVkaW87XG4gIHByaXZhdGUgdWk6IE9ic2VydmF0b3J5VUk7XG5cbiAgcHJpdmF0ZSBzZWN0b3JzOiBTZWN0b3JEZWZpbml0aW9uW107XG4gIHByaXZhdGUgc2VjdG9ySW5kZXggPSAwO1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBzbGljZU1seSA9IDYyMDtcbiAgcHJpdmF0ZSBjYW1YID0gMDtcbiAgcHJpdmF0ZSBjYW1ZID0gMDtcbiAgcHJpdmF0ZSB6b29tID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBwcml2YXRlIHRvb2w6IFRvb2xNb2RlID0gJ3NwZWN0cm9ncmFwaCc7XG4gIHByaXZhdGUgZGFya0VuZXJneUV4cGFuZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgZGFya0VuZXJneUJsZW5kID0gMDtcblxuICBwcml2YXRlIHBvaW50cyA9IDA7XG4gIHByaXZhdGUgdW5sb2NrZWRTZWN0b3JJbmRleCA9IDA7XG4gIHByaXZhdGUgc2VlbldpemFyZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBjb21wbGV0ZWRTZWN0b3JzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMTtcbiAgcHJpdmF0ZSB0dXRvcmlhbENvbXBsZXRlID0gZmFsc2U7XG4gIHByaXZhdGUgcHJvZ3Jlc3NQY3QgPSAwO1xuXG4gIHByaXZhdGUgc2VsZWN0ZWRHYWxheHk6IEdhbGF4eU5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkR2FsYXh5OiBHYWxheHlOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGVuZGluZ1RhcEFuY2hvcjogR2FsYXh5Tm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgZmlsYW1lbnREcmFnOiBBY3RpdmVGaWxhbWVudERyYWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB2b2lkRHJhZzogQWN0aXZlVm9pZERyYWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwYW5EcmFnOiB7IHN0YXJ0WDogbnVtYmVyOyBzdGFydFk6IG51bWJlcjsgY2FtU3RhcnRYOiBudW1iZXI7IGNhbVN0YXJ0WTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHBsYWNlZFByb2Jlc0J5U2VjdG9yID0gbmV3IE1hcDxzdHJpbmcsIFBsYWNlZFZvaWRQcm9iZVtdPigpO1xuICBwcml2YXRlIHNjYW5uZWRDb3VudEJ5U2VjdG9yID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcbiAgcHJpdmF0ZSBwdWxzZVJpbmdzOiBQdWxzZVJpbmdbXSA9IFtdO1xuXG4gIHByaXZhdGUga2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGFjdGl2ZVBvaW50ZXJzID0gbmV3IE1hcDxudW1iZXIsIHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4oKTtcbiAgcHJpdmF0ZSBsYXN0UGluY2hEaXN0ID0gMDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBSYWRhclJlbmRlcmVyKHRoaXMuY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IE9ic2VydmF0b3J5QXVkaW8oKTtcbiAgICB0aGlzLnNlY3RvcnMgPSBjcmVhdGVBbGxTZWN0b3JzKCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IE9ic2VydmF0b3J5VUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydFN1cnZleSgpLFxuICAgICAgb25TZWxlY3RTZWN0b3I6IChpZHgpID0+IHRoaXMuc2VsZWN0U2VjdG9yKGlkeCksXG4gICAgICBvblNlbGVjdFRvb2w6ICh0KSA9PiB0aGlzLnNlbGVjdFRvb2wodCksXG4gICAgICBvblNsaWNlQ2hhbmdlOiAobWx5KSA9PiB0aGlzLnNldFNsaWNlTWx5KG1seSksXG4gICAgICBvblpvb21EZWx0YTogKGZhY3RvcikgPT4gdGhpcy56b29tQnkoZmFjdG9yKSxcbiAgICAgIG9uWm9vbVJlc2V0OiAoKSA9PiB0aGlzLnJlc2V0VmlldygpLFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudWkudXBkYXRlTXV0ZUJ1dHRvbihtdXRlZCk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVFcG9jaDogKCkgPT4gdGhpcy50b2dnbGVEYXJrRW5lcmd5RXBvY2goKSxcbiAgICAgIG9uU2tpcFR1dG9yaWFsOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZSA9IHRydWU7XG4gICAgICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWxTdGVwKDAsIHRydWUpO1xuICAgICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB9LFxuICAgICAgb25DbG9zZVNwZWN0cm86ICgpID0+IHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZEdhbGF4eSA9IG51bGw7XG4gICAgICAgIHRoaXMudWkuc2hvd1NwZWN0cm9ncmFwaChudWxsKTtcbiAgICAgIH0sXG4gICAgICBvbk9wZW5HdWlkZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQaW5nKDU2MCk7XG4gICAgICAgIHRoaXMudWkub3BlbldpemFyZCh0aGlzLmN1cnJlbnRTZWN0b3IuaW50cm9XaXphcmRJZCk7XG4gICAgICB9LFxuICAgICAgb25OZXh0U2VjdG9yOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNlY3RvckluZGV4IDwgdGhpcy5zZWN0b3JzLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdFNlY3Rvcih0aGlzLnNlY3RvckluZGV4ICsgMSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RTZWN0b3IoMCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIHRoaXMuYmluZElucHV0RXZlbnRzKCk7XG4gICAgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuICAgIHRoaXMubG9hZFNlY3RvcigwLCBmYWxzZSk7XG4gICAgdGhpcy5yZWdpc3RlckdhbWVIYW5kbGUoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG5cbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LnRoZW4oKCkgPT4gdGhpcy5yZW5kZXJlci5yZXNpemUoKSk7XG4gICAgfVxuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgY3VycmVudFNlY3RvcigpOiBTZWN0b3JEZWZpbml0aW9uIHtcbiAgICByZXR1cm4gdGhpcy5zZWN0b3JzW3RoaXMuc2VjdG9ySW5kZXhdO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgY3VycmVudFByb2JlcygpOiBQbGFjZWRWb2lkUHJvYmVbXSB7XG4gICAgY29uc3QgaWQgPSB0aGlzLmN1cnJlbnRTZWN0b3IuaWQ7XG4gICAgbGV0IGxpc3QgPSB0aGlzLnBsYWNlZFByb2Jlc0J5U2VjdG9yLmdldChpZCk7XG4gICAgaWYgKCFsaXN0KSB7XG4gICAgICBsaXN0ID0gW107XG4gICAgICB0aGlzLnBsYWNlZFByb2Jlc0J5U2VjdG9yLnNldChpZCwgbGlzdCk7XG4gICAgfVxuICAgIHJldHVybiBsaXN0O1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZWRQcm9ncmVzcz4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybjtcbiAgICAgIHRoaXMucG9pbnRzID0gTnVtYmVyLmlzRmluaXRlKHJhdy5wb2ludHMpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5wb2ludHMpKSA6IDA7XG4gICAgICB0aGlzLnVubG9ja2VkU2VjdG9ySW5kZXggPSBOdW1iZXIuaXNGaW5pdGUocmF3LnVubG9ja2VkU2VjdG9ySW5kZXgpXG4gICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4odGhpcy5zZWN0b3JzLmxlbmd0aCAtIDEsIE51bWJlcihyYXcudW5sb2NrZWRTZWN0b3JJbmRleCkpKVxuICAgICAgICA6IDA7XG4gICAgICBpZiAoQXJyYXkuaXNBcnJheShyYXcuc2VlbldpemFyZHMpKSB7XG4gICAgICAgIHJhdy5zZWVuV2l6YXJkcy5mb3JFYWNoKChpZCkgPT4gdGhpcy5zZWVuV2l6YXJkcy5hZGQoU3RyaW5nKGlkKSkpO1xuICAgICAgfVxuICAgICAgaWYgKEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZFNlY3RvcnMpKSB7XG4gICAgICAgIHJhdy5jb21wbGV0ZWRTZWN0b3JzLmZvckVhY2goKGlkKSA9PiB0aGlzLmNvbXBsZXRlZFNlY3RvcnMuYWRkKFN0cmluZyhpZCkpKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZSA9IEJvb2xlYW4ocmF3LnR1dG9yaWFsQ29tcGxldGUpO1xuICAgICAgdGhpcy51aS51cGRhdGVTZWN0b3JzRHJvcGRvd24odGhpcy5zZWN0b3JzLCB0aGlzLnNlY3RvckluZGV4LCB0aGlzLnVubG9ja2VkU2VjdG9ySW5kZXgpO1xuICAgICAgdGhpcy5yZWZyZXNoSHVkKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTYWZlIGZhbGxiYWNrIHRvIGRlZmF1bHRzXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlZFByb2dyZXNzIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIHBvaW50czogdGhpcy5wb2ludHMsXG4gICAgICB1bmxvY2tlZFNlY3RvckluZGV4OiB0aGlzLnVubG9ja2VkU2VjdG9ySW5kZXgsXG4gICAgICBzZWVuV2l6YXJkczogQXJyYXkuZnJvbSh0aGlzLnNlZW5XaXphcmRzKSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGU6IHRoaXMudHV0b3JpYWxDb21wbGV0ZSxcbiAgICAgIGNvbXBsZXRlZFNlY3RvcnM6IEFycmF5LmZyb20odGhpcy5jb21wbGV0ZWRTZWN0b3JzKSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0U2F2ZSgpOiB2b2lkIHtcbiAgICBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSkuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0U3VydmV5KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBpbmcoNzQwKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLmhpZGVUaXRsZSgpO1xuICAgIHRoaXMucmVzZXRWaWV3KCk7XG4gICAgdGhpcy5zZXRTbGljZU1seSh0aGlzLmN1cnJlbnRTZWN0b3IuZGVmYXVsdFNsaWNlTWx5KTtcbiAgICB0aGlzLnVpLnVwZGF0ZVR1dG9yaWFsU3RlcCh0aGlzLnR1dG9yaWFsU3RlcCwgdGhpcy50dXRvcmlhbENvbXBsZXRlKTtcbiAgICB0aGlzLnJlZnJlc2hIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RTZWN0b3IoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gdGhpcy5zZWN0b3JzLmxlbmd0aCkgcmV0dXJuO1xuICAgIGlmIChpbmRleCA+IHRoaXMudW5sb2NrZWRTZWN0b3JJbmRleCkge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ0NvbXBsZXRlIHRoZSBjdXJyZW50IHNlY3RvciB0byB1bmxvY2sgdGhlIG5leHQgZGVlcC1zcGFjZSBzdXJ2ZXkhJywgJ3dhcm4nKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMubG9hZFNlY3RvcihpbmRleCwgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRTZWN0b3IoaW5kZXg6IG51bWJlciwgdHJpZ2dlcldpemFyZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2VjdG9ySW5kZXggPSBpbmRleDtcbiAgICBjb25zdCBzZWMgPSB0aGlzLmN1cnJlbnRTZWN0b3I7XG4gICAgdGhpcy5zbGljZU1seSA9IHNlYy5kZWZhdWx0U2xpY2VNbHk7XG4gICAgdGhpcy5kYXJrRW5lcmd5RXhwYW5kZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRhcmtFbmVyZ3lCbGVuZCA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZEdhbGF4eSA9IG51bGw7XG4gICAgdGhpcy5wZW5kaW5nVGFwQW5jaG9yID0gbnVsbDtcbiAgICB0aGlzLmZpbGFtZW50RHJhZyA9IG51bGw7XG4gICAgdGhpcy52b2lkRHJhZyA9IG51bGw7XG4gICAgdGhpcy5yZXNldFZpZXcoKTtcblxuICAgIHRoaXMudWkudXBkYXRlU2VjdG9yc0Ryb3Bkb3duKHRoaXMuc2VjdG9ycywgdGhpcy5zZWN0b3JJbmRleCwgdGhpcy51bmxvY2tlZFNlY3RvckluZGV4KTtcbiAgICB0aGlzLnVpLmNvbmZpZ3VyZVNsaWNlUmFuZ2Uoc2VjLCB0aGlzLnNsaWNlTWx5KTtcbiAgICB0aGlzLnVpLnNob3dTcGVjdHJvZ3JhcGgobnVsbCk7XG4gICAgdGhpcy5yZWZyZXNoSHVkKCk7XG5cbiAgICBpZiAodHJpZ2dlcldpemFyZCAmJiAhdGhpcy5zZWVuV2l6YXJkcy5oYXMoc2VjLmludHJvV2l6YXJkSWQpKSB7XG4gICAgICB0aGlzLnNlZW5XaXphcmRzLmFkZChzZWMuaW50cm9XaXphcmRJZCk7XG4gICAgICB0aGlzLnVpLm9wZW5XaXphcmQoc2VjLmludHJvV2l6YXJkSWQpO1xuICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RUb29sKHRvb2w6IFRvb2xNb2RlKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMudG9vbCA9IHRvb2w7XG4gICAgdGhpcy5wZW5kaW5nVGFwQW5jaG9yID0gbnVsbDtcbiAgICB0aGlzLmZpbGFtZW50RHJhZyA9IG51bGw7XG4gICAgdGhpcy52b2lkRHJhZyA9IG51bGw7XG4gICAgdGhpcy51aS51cGRhdGVUb29sQnV0dG9ucyh0b29sKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQaW5nKHRvb2wgPT09ICdzcGVjdHJvZ3JhcGgnID8gNjgwIDogdG9vbCA9PT0gJ2ZpbGFtZW50JyA/IDU2MCA6IHRvb2wgPT09ICd2b2lkJyA/IDQyMCA6IDUwMCk7XG5cbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSB0b29sID09PSAncGFuJyA/ICdncmFiJyA6ICdjcm9zc2hhaXInO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmICh0b29sID09PSAnZmlsYW1lbnQnICYmICF0aGlzLnNlZW5XaXphcmRzLmhhcygnd2l6YXJkX2ZpbGFtZW50JykpIHtcbiAgICAgICAgdGhpcy5zZWVuV2l6YXJkcy5hZGQoJ3dpemFyZF9maWxhbWVudCcpO1xuICAgICAgICB0aGlzLnVpLm9wZW5XaXphcmQoJ3dpemFyZF9maWxhbWVudCcpO1xuICAgICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICd2b2lkJyAmJiAhdGhpcy5zZWVuV2l6YXJkcy5oYXMoJ3dpemFyZF9ib290ZXMnKSkge1xuICAgICAgICB0aGlzLnNlZW5XaXphcmRzLmFkZCgnd2l6YXJkX2Jvb3RlcycpO1xuICAgICAgICB0aGlzLnVpLm9wZW5XaXphcmQoJ3dpemFyZF9ib290ZXMnKTtcbiAgICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRTbGljZU1seShtbHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNlYyA9IHRoaXMuY3VycmVudFNlY3RvcjtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoc2VjLm1pbk1seSwgTWF0aC5taW4oc2VjLm1heE1seSwgTWF0aC5yb3VuZChtbHkpKSk7XG4gICAgaWYgKGNsYW1wZWQgIT09IHRoaXMuc2xpY2VNbHkpIHtcbiAgICAgIHRoaXMuc2xpY2VNbHkgPSBjbGFtcGVkO1xuICAgICAgdGhpcy51aS51cGRhdGVTbGljZVJlYWRvdXQodGhpcy5zbGljZU1seSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTbGljZVNjcnViKCk7XG5cbiAgICAgIGlmICghdGhpcy50dXRvcmlhbENvbXBsZXRlICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAyICYmIE1hdGguYWJzKHRoaXMuc2xpY2VNbHkgLSA3MDApIDw9IDM1KSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMztcbiAgICAgICAgdGhpcy51aS51cGRhdGVUdXRvcmlhbFN0ZXAodGhpcy50dXRvcmlhbFN0ZXAsIGZhbHNlKTtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1NsaWNlIGFsaWduZWQgYXQgfjcwMCBNbHkhIFRoZSBCb1x1MDBGNnRlcyBWb2lkIGlzIG5vdyB3aWRlIG9wZW4uJywgJ2dvb2QnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZURhcmtFbmVyZ3lFcG9jaCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5kYXJrRW5lcmd5RXhwYW5kZWQgPSAhdGhpcy5kYXJrRW5lcmd5RXhwYW5kZWQ7XG4gICAgdGhpcy51aS51cGRhdGVFcG9jaEJ1dHRvbih0aGlzLmRhcmtFbmVyZ3lFeHBhbmRlZCk7XG4gICAgdGhpcy5hdWRpby5wbGF5UGluZyh0aGlzLmRhcmtFbmVyZ3lFeHBhbmRlZCA/IDM0MCA6IDUyMCk7XG4gICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICB0aGlzLmRhcmtFbmVyZ3lFeHBhbmRlZFxuICAgICAgICA/ICcrNSBCaWxsaW9uIFllYXJzOiBEYXJrIEVuZXJneSBzdHJldGNoZXMgQ29zbWljIFZvaWRzIHdpZGVyISdcbiAgICAgICAgOiAnUHJlc2VudCBDb3NtaWMgRXBvY2ggcmVzdG9yZWQuJyxcbiAgICAgICdpbmZvJ1xuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHpvb21CeShmYWN0b3I6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuem9vbSA9IE1hdGgubWF4KDAuNjUsIE1hdGgubWluKDIuNCwgdGhpcy56b29tICogZmFjdG9yKSk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0VmlldygpOiB2b2lkIHtcbiAgICB0aGlzLmNhbVggPSAwO1xuICAgIHRoaXMuY2FtWSA9IDA7XG4gICAgdGhpcy56b29tID0gMTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaEh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBzY2FubmVkQ291bnQgPSB0aGlzLnNjYW5uZWRDb3VudEJ5U2VjdG9yLmdldCh0aGlzLmN1cnJlbnRTZWN0b3IuaWQpIHx8IDA7XG4gICAgdGhpcy5wcm9ncmVzc1BjdCA9IHRoaXMudWkudXBkYXRlSHVkUHJvZ3Jlc3ModGhpcy5jdXJyZW50U2VjdG9yLCB0aGlzLnBvaW50cywgc2Nhbm5lZENvdW50KTtcblxuICAgIGlmICh0aGlzLnByb2dyZXNzUGN0ID49IDEwMCAmJiAhdGhpcy5jb21wbGV0ZWRTZWN0b3JzLmhhcyh0aGlzLmN1cnJlbnRTZWN0b3IuaWQpKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlZFNlY3RvcnMuYWRkKHRoaXMuY3VycmVudFNlY3Rvci5pZCk7XG4gICAgICBpZiAodGhpcy5zZWN0b3JJbmRleCA8IHRoaXMuc2VjdG9ycy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMudW5sb2NrZWRTZWN0b3JJbmRleCA9IE1hdGgubWF4KHRoaXMudW5sb2NrZWRTZWN0b3JJbmRleCwgdGhpcy5zZWN0b3JJbmRleCArIDEpO1xuICAgICAgfVxuICAgICAgdGhpcy51aS51cGRhdGVTZWN0b3JzRHJvcGRvd24odGhpcy5zZWN0b3JzLCB0aGlzLnNlY3RvckluZGV4LCB0aGlzLnVubG9ja2VkU2VjdG9ySW5kZXgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2VjdG9yQ29tcGxldGUoKTtcbiAgICAgIHRoaXMudWkuc2hvd1NlY3RvckNvbXBsZXRlKHRoaXMuY3VycmVudFNlY3RvciwgdGhpcy5zZWN0b3JJbmRleCA8IHRoaXMuc2VjdG9ycy5sZW5ndGggLSAxKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmROZWFyZXN0R2FsYXh5KHdvcmxkWDogbnVtYmVyLCB3b3JsZFk6IG51bWJlciwgbWF4U2NyZWVuRGlzdFB4OiBudW1iZXIsIGFuY2hvcnNPbmx5ID0gZmFsc2UpOiBHYWxheHlOb2RlIHwgbnVsbCB7XG4gICAgY29uc3Qgc2VjID0gdGhpcy5jdXJyZW50U2VjdG9yO1xuICAgIGNvbnN0IGhhbGZTbGljZSA9IHNlYy5zbGljZVRoaWNrbmVzc01seSAqIDAuNjU7XG4gICAgbGV0IGJlc3Q6IEdhbGF4eU5vZGUgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3QgPSBtYXhTY3JlZW5EaXN0UHg7XG4gICAgY29uc3QgdGFyZ2V0U2NyZWVuID0gdGhpcy5yZW5kZXJlci53b3JsZFRvU2NyZWVuKHdvcmxkWCwgd29ybGRZLCB0aGlzLmNhbVgsIHRoaXMuY2FtWSwgdGhpcy56b29tKTtcblxuICAgIGZvciAoY29uc3QgZyBvZiBzZWMuZ2FsYXhpZXMpIHtcbiAgICAgIGlmIChhbmNob3JzT25seSAmJiAhZy5pc0FuY2hvcikgY29udGludWU7XG4gICAgICBpZiAoTWF0aC5hYnMoZy56TWx5IC0gdGhpcy5zbGljZU1seSkgPiBoYWxmU2xpY2UpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgZXhwID0gdGhpcy5yZW5kZXJlci5hcHBseUV4cGFuc2lvbihnLngsIGcueSwgc2VjLCB0aGlzLmRhcmtFbmVyZ3lCbGVuZCk7XG4gICAgICBjb25zdCBzcCA9IHRoaXMucmVuZGVyZXIud29ybGRUb1NjcmVlbihleHAueCwgZXhwLnksIHRoaXMuY2FtWCwgdGhpcy5jYW1ZLCB0aGlzLnpvb20pO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3Qoc3AueCAtIHRhcmdldFNjcmVlbi54LCBzcC55IC0gdGFyZ2V0U2NyZWVuLnkpO1xuICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGJlc3QgPSBnO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVZvaWRVbmRlcmRlbnNpdHkod3g6IG51bWJlciwgd3k6IG51bWJlciwgcmFkaXVzTWx5OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IHNlYyA9IHRoaXMuY3VycmVudFNlY3RvcjtcbiAgICBjb25zdCBzbGljZUhhbGYgPSBzZWMuc2xpY2VUaGlja25lc3NNbHkgKiAwLjU1O1xuICAgIGxldCBjb3VudEluc2lkZSA9IDA7XG4gICAgZm9yIChjb25zdCBnIG9mIHNlYy5nYWxheGllcykge1xuICAgICAgaWYgKE1hdGguYWJzKGcuek1seSAtIHRoaXMuc2xpY2VNbHkpID4gc2xpY2VIYWxmKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGV4cCA9IHRoaXMucmVuZGVyZXIuYXBwbHlFeHBhbnNpb24oZy54LCBnLnksIHNlYywgdGhpcy5kYXJrRW5lcmd5QmxlbmQpO1xuICAgICAgaWYgKE1hdGguaHlwb3QoZXhwLnggLSB3eCwgZXhwLnkgLSB3eSkgPD0gcmFkaXVzTWx5KSB7XG4gICAgICAgIGNvdW50SW5zaWRlICs9IGcuaXNBbmNob3IgPyAzIDogMTtcbiAgICAgIH1cbiAgICB9XG4gICAgLy8gRXhwZWN0ZWQgYXZlcmFnZSBnYWxheHkgY291bnQgc2NhbGVzIHdpdGggYXJlYSAoZGVuc2l0eSB+IDAuMDAwNTUgZ2FsYXhpZXMgcGVyIE1seV4yIGluIHNsaWNlKVxuICAgIGNvbnN0IGFyZWEgPSBNYXRoLlBJICogcmFkaXVzTWx5ICogcmFkaXVzTWx5O1xuICAgIGNvbnN0IGV4cGVjdGVkID0gTWF0aC5tYXgoNCwgYXJlYSAqIDAuMDAwNjIpO1xuICAgIGNvbnN0IHJhdGlvID0gY291bnRJbnNpZGUgLyBleHBlY3RlZDtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgTWF0aC5taW4oOTksIE1hdGgucm91bmQoKDEgLSByYXRpbykgKiAxMDApKSk7XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRUcmFjZUZpbGFtZW50KGE6IEdhbGF4eU5vZGUsIGI6IEdhbGF4eU5vZGUpOiB2b2lkIHtcbiAgICBpZiAoYS5pZCA9PT0gYi5pZCkgcmV0dXJuO1xuICAgIGNvbnN0IHNlYyA9IHRoaXMuY3VycmVudFNlY3RvcjtcbiAgICBjb25zdCBtYXRjaCA9IHNlYy50YXJnZXRGaWxhbWVudHMuZmluZChcbiAgICAgIChmKSA9PiAoZi5ub2RlQSA9PT0gYS5pZCAmJiBmLm5vZGVCID09PSBiLmlkKSB8fCAoZi5ub2RlQSA9PT0gYi5pZCAmJiBmLm5vZGVCID09PSBhLmlkKVxuICAgICk7XG5cbiAgICBpZiAoIW1hdGNoKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvcigpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ05vIGRpcmVjdCBmaWxhbWVudCBicmlkZ2UgYmV0d2VlbiB0aG9zZSBjbHVzdGVyc1x1MjAxNHRyeSBhZGphY2VudCByaW0gbm9kZXMhJywgJ3dhcm4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAobWF0Y2gudHJhY2VkKSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChgJHttYXRjaC5uYW1lfSBpcyBhbHJlYWR5IG1hcHBlZCFgLCAnaW5mbycpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIG1hdGNoLnRyYWNlZCA9IHRydWU7XG4gICAgdGhpcy5wb2ludHMgKz0gbWF0Y2gucG9pbnRzO1xuICAgIHRoaXMuYXVkaW8ucGxheUZpbGFtZW50TG9jaygpO1xuICAgIHRoaXMucHVsc2VSaW5ncy5wdXNoKHtcbiAgICAgIHg6IChhLnggKyBiLngpICogMC41LFxuICAgICAgeTogKGEueSArIGIueSkgKiAwLjUsXG4gICAgICBjb2xvcjogJyNDNjhCRkYnLFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiAwLjksXG4gICAgICBtYXhSYWRpdXNNbHk6IDc1LFxuICAgIH0pO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KGBGaWxhbWVudCBNYXBwZWQ6ICR7bWF0Y2gubmFtZX0gKCske21hdGNoLnBvaW50c30gUFRTKWAsICdnb29kJyk7XG5cbiAgICBpZiAoIXRoaXMudHV0b3JpYWxDb21wbGV0ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMykge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSA0O1xuICAgICAgdGhpcy51aS51cGRhdGVUdXRvcmlhbFN0ZXAodGhpcy50dXRvcmlhbFN0ZXAsIGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlZnJlc2hIdWQoKTtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmFsaXplVm9pZFByb2JlKGRyYWc6IEFjdGl2ZVZvaWREcmFnKTogdm9pZCB7XG4gICAgaWYgKGRyYWcucmFkaXVzTWx5IDwgNDUpIHtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdEcmFnIG91dHdhcmQgZmFydGhlciB0byBtZWFzdXJlIGEgQ29zbWljIFZvaWQgKGF0IGxlYXN0IDkwIE1seSB3aWRlKS4nLCAnaW5mbycpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZHJhZy5pc1Rvb0RlbnNlKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvcigpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1RvbyBtYW55IGdhbGF4aWVzIGluc2lkZSEgQ29zbWljIFZvaWRzIG11c3QgYmUgYXQgbGVhc3QgNzUlIHVuZGVyZGVuc2UuJywgJ3dhcm4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzZWMgPSB0aGlzLmN1cnJlbnRTZWN0b3I7XG4gICAgY29uc3QgbWF0Y2hlZFZvaWQgPSBzZWMudGFyZ2V0Vm9pZHMuZmluZCgodikgPT4ge1xuICAgICAgY29uc3QgY2VudGVyRGlzdCA9IE1hdGguaHlwb3QoZHJhZy53b3JsZFggLSB2LngsIGRyYWcud29ybGRZIC0gdi55KTtcbiAgICAgIGNvbnN0IGR6ID0gTWF0aC5hYnModGhpcy5zbGljZU1seSAtIHYuek1seSk7XG4gICAgICByZXR1cm4gKFxuICAgICAgICBjZW50ZXJEaXN0IDwgdi5yYWRpdXNNbHkgKiAwLjY1ICYmXG4gICAgICAgIGR6IDwgc2VjLnNsaWNlVGhpY2tuZXNzTWx5ICogMC43MiAmJlxuICAgICAgICBkcmFnLnJhZGl1c01seSA+PSB2LnJhZGl1c01seSAqIDAuNTUgJiZcbiAgICAgICAgZHJhZy5yYWRpdXNNbHkgPD0gdi5yYWRpdXNNbHkgKiAxLjQ1XG4gICAgICApO1xuICAgIH0pO1xuXG4gICAgaWYgKG1hdGNoZWRWb2lkKSB7XG4gICAgICBpZiAobWF0Y2hlZFZvaWQubWFwcGVkKSB7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGAke21hdGNoZWRWb2lkLm5hbWV9IGlzIGFscmVhZHkgY2hhcnRlZCFgLCAnaW5mbycpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBtYXRjaGVkVm9pZC5tYXBwZWQgPSB0cnVlO1xuICAgICAgbWF0Y2hlZFZvaWQubWFwcGVkUmFkaXVzTWx5ID0gTWF0aC5yb3VuZChkcmFnLnJhZGl1c01seSk7XG4gICAgICB0aGlzLnBvaW50cyArPSBtYXRjaGVkVm9pZC5wb2ludHM7XG4gICAgICB0aGlzLmN1cnJlbnRQcm9iZXMucHVzaCh7XG4gICAgICAgIGlkOiBgcHJvYmVfJHttYXRjaGVkVm9pZC5pZH1gLFxuICAgICAgICB4OiBtYXRjaGVkVm9pZC54LFxuICAgICAgICB5OiBtYXRjaGVkVm9pZC55LFxuICAgICAgICB6TWx5OiBtYXRjaGVkVm9pZC56TWx5LFxuICAgICAgICByYWRpdXNNbHk6IG1hdGNoZWRWb2lkLnJhZGl1c01seSxcbiAgICAgICAgdW5kZXJkZW5zaXR5UGN0OiBNYXRoLm1heChkcmFnLnVuZGVyZGVuc2l0eVBjdCwgbWF0Y2hlZFZvaWQudGFyZ2V0VW5kZXJkZW5zaXR5KSxcbiAgICAgICAgbWF0Y2hlZFZvaWRJZDogbWF0Y2hlZFZvaWQuaWQsXG4gICAgICAgIG5hbWU6IG1hdGNoZWRWb2lkLm5hbWUsXG4gICAgICB9KTtcbiAgICAgIHRoaXMucHVsc2VSaW5ncy5wdXNoKHtcbiAgICAgICAgeDogbWF0Y2hlZFZvaWQueCxcbiAgICAgICAgeTogbWF0Y2hlZFZvaWQueSxcbiAgICAgICAgY29sb3I6ICcjNTdFOEZGJyxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBtYXhBZ2U6IDEuMjUsXG4gICAgICAgIG1heFJhZGl1c01seTogbWF0Y2hlZFZvaWQucmFkaXVzTWx5ICogMS4zLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlWb2lkRGlzY292ZXJlZCgpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgIGAke21hdGNoZWRWb2lkLm5hbWV9IE1hcHBlZCEgXHUwMEQ4IH4ke21hdGNoZWRWb2lkLnJhZGl1c01seSAqIDJ9IE1seSAoKyR7bWF0Y2hlZFZvaWQucG9pbnRzfSBQVFMpYCxcbiAgICAgICAgJ2dvb2QnXG4gICAgICApO1xuXG4gICAgICBpZiAoIXRoaXMudHV0b3JpYWxDb21wbGV0ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gNCkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGUgPSB0cnVlO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZVR1dG9yaWFsU3RlcCgwLCB0cnVlKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5yZWZyZXNoSHVkKCk7XG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdCgnRW1wdHkgcG9ja2V0IGRldGVjdGVkXHUyMDE0Y2hlY2sgdGhlIFJlZHNoaWZ0IHNsaWNlIG1hcmtlcnMgKGN5YW4gZG90cykgZm9yIG1ham9yIHZvaWRzIScsICd3YXJuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbnNwZWN0R2FsYXh5KGc6IEdhbGF4eU5vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkR2FsYXh5ID0gZztcbiAgICB0aGlzLnVpLnNob3dTcGVjdHJvZ3JhcGgoZyk7XG4gICAgdGhpcy5hdWRpby5wbGF5U3BlY3Ryb1NjYW4oKTtcblxuICAgIGlmICghZy5zY2FubmVkKSB7XG4gICAgICBnLnNjYW5uZWQgPSB0cnVlO1xuICAgICAgY29uc3QgY3VyID0gdGhpcy5zY2FubmVkQ291bnRCeVNlY3Rvci5nZXQodGhpcy5jdXJyZW50U2VjdG9yLmlkKSB8fCAwO1xuICAgICAgdGhpcy5zY2FubmVkQ291bnRCeVNlY3Rvci5zZXQodGhpcy5jdXJyZW50U2VjdG9yLmlkLCBjdXIgKyAxKTtcbiAgICAgIHRoaXMucG9pbnRzICs9IDQ1O1xuICAgICAgdGhpcy5wdWxzZVJpbmdzLnB1c2goe1xuICAgICAgICB4OiBnLngsXG4gICAgICAgIHk6IGcueSxcbiAgICAgICAgY29sb3I6ICcjNTdFOEZGJyxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBtYXhBZ2U6IDAuNjUsXG4gICAgICAgIG1heFJhZGl1c01seTogMzgsXG4gICAgICB9KTtcblxuICAgICAgaWYgKCF0aGlzLnR1dG9yaWFsQ29tcGxldGUgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDEpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZVR1dG9yaWFsU3RlcCh0aGlzLnR1dG9yaWFsU3RlcCwgZmFsc2UpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnJlZnJlc2hIdWQoKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRJbnB1dEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5yZW5kZXJlci5yZXNpemUoKSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnVpLmlzV2l6YXJkT3BlbigpKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJzLnNldChlLnBvaW50ZXJJZCwgeyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9KTtcblxuICAgICAgaWYgKHRoaXMuYWN0aXZlUG9pbnRlcnMuc2l6ZSA9PT0gMikge1xuICAgICAgICAvLyBCZWdpbiBwaW5jaCB6b29tXG4gICAgICAgIHRoaXMuZmlsYW1lbnREcmFnID0gbnVsbDtcbiAgICAgICAgdGhpcy52b2lkRHJhZyA9IG51bGw7XG4gICAgICAgIHRoaXMucGFuRHJhZyA9IG51bGw7XG4gICAgICAgIGNvbnN0IHB0cyA9IEFycmF5LmZyb20odGhpcy5hY3RpdmVQb2ludGVycy52YWx1ZXMoKSk7XG4gICAgICAgIHRoaXMubGFzdFBpbmNoRGlzdCA9IE1hdGguaHlwb3QocHRzWzBdLnggLSBwdHNbMV0ueCwgcHRzWzBdLnkgLSBwdHNbMV0ueSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgd29ybGQgPSB0aGlzLnJlbmRlcmVyLnNjcmVlblRvV29ybGQoZS5jbGllbnRYLCBlLmNsaWVudFksIHRoaXMuY2FtWCwgdGhpcy5jYW1ZLCB0aGlzLnpvb20pO1xuXG4gICAgICBpZiAodGhpcy50b29sID09PSAncGFuJyB8fCBlLmJ1dHRvbiA9PT0gMSB8fCBlLmJ1dHRvbiA9PT0gMikge1xuICAgICAgICB0aGlzLnBhbkRyYWcgPSB7IHN0YXJ0WDogZS5jbGllbnRYLCBzdGFydFk6IGUuY2xpZW50WSwgY2FtU3RhcnRYOiB0aGlzLmNhbVgsIGNhbVN0YXJ0WTogdGhpcy5jYW1ZIH07XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMudG9vbCA9PT0gJ3NwZWN0cm9ncmFwaCcpIHtcbiAgICAgICAgY29uc3QgaGl0ID0gdGhpcy5maW5kTmVhcmVzdEdhbGF4eSh3b3JsZC54LCB3b3JsZC55LCAyOCwgZmFsc2UpO1xuICAgICAgICBpZiAoaGl0KSB7XG4gICAgICAgICAgdGhpcy5pbnNwZWN0R2FsYXh5KGhpdCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gR2VudGxlIHBhbiBmYWxsYmFjayB3aGVuIGRyYWdnaW5nIGVtcHR5IHNwYWNlIGluIHNwZWN0cm9ncmFwaCBtb2RlXG4gICAgICAgICAgdGhpcy5wYW5EcmFnID0geyBzdGFydFg6IGUuY2xpZW50WCwgc3RhcnRZOiBlLmNsaWVudFksIGNhbVN0YXJ0WDogdGhpcy5jYW1YLCBjYW1TdGFydFk6IHRoaXMuY2FtWSB9O1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMudG9vbCA9PT0gJ2ZpbGFtZW50Jykge1xuICAgICAgICBjb25zdCBhbmNob3IgPSB0aGlzLmZpbmROZWFyZXN0R2FsYXh5KHdvcmxkLngsIHdvcmxkLnksIDM0LCB0cnVlKTtcbiAgICAgICAgaWYgKGFuY2hvcikge1xuICAgICAgICAgIGlmICh0aGlzLnBlbmRpbmdUYXBBbmNob3IgJiYgdGhpcy5wZW5kaW5nVGFwQW5jaG9yLmlkICE9PSBhbmNob3IuaWQpIHtcbiAgICAgICAgICAgIHRoaXMuYXR0ZW1wdFRyYWNlRmlsYW1lbnQodGhpcy5wZW5kaW5nVGFwQW5jaG9yLCBhbmNob3IpO1xuICAgICAgICAgICAgdGhpcy5wZW5kaW5nVGFwQW5jaG9yID0gbnVsbDtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5maWxhbWVudERyYWcgPSB7XG4gICAgICAgICAgICBmcm9tTm9kZTogYW5jaG9yLFxuICAgICAgICAgICAgY3VycmVudFdvcmxkWDogd29ybGQueCxcbiAgICAgICAgICAgIGN1cnJlbnRXb3JsZFk6IHdvcmxkLnksXG4gICAgICAgICAgICBob3ZlclRhcmdldDogbnVsbCxcbiAgICAgICAgICB9O1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVBpbmcoNjIwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnBlbmRpbmdUYXBBbmNob3IgPSBudWxsO1xuICAgICAgICAgIHRoaXMucGFuRHJhZyA9IHsgc3RhcnRYOiBlLmNsaWVudFgsIHN0YXJ0WTogZS5jbGllbnRZLCBjYW1TdGFydFg6IHRoaXMuY2FtWCwgY2FtU3RhcnRZOiB0aGlzLmNhbVkgfTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnRvb2wgPT09ICd2b2lkJykge1xuICAgICAgICBjb25zdCB1bmRlciA9IHRoaXMuY29tcHV0ZVZvaWRVbmRlcmRlbnNpdHkod29ybGQueCwgd29ybGQueSwgMjUpO1xuICAgICAgICB0aGlzLnZvaWREcmFnID0ge1xuICAgICAgICAgIHdvcmxkWDogd29ybGQueCxcbiAgICAgICAgICB3b3JsZFk6IHdvcmxkLnksXG4gICAgICAgICAgcmFkaXVzTWx5OiAyNSxcbiAgICAgICAgICB1bmRlcmRlbnNpdHlQY3Q6IHVuZGVyLFxuICAgICAgICAgIGlzVG9vRGVuc2U6IHVuZGVyIDwgNzUsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5hY3RpdmVQb2ludGVycy5oYXMoZS5wb2ludGVySWQpKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlUG9pbnRlcnMuc2V0KGUucG9pbnRlcklkLCB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZIH0pO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5hY3RpdmVQb2ludGVycy5zaXplID09PSAyKSB7XG4gICAgICAgIGNvbnN0IHB0cyA9IEFycmF5LmZyb20odGhpcy5hY3RpdmVQb2ludGVycy52YWx1ZXMoKSk7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHB0c1swXS54IC0gcHRzWzFdLngsIHB0c1swXS55IC0gcHRzWzFdLnkpO1xuICAgICAgICBpZiAodGhpcy5sYXN0UGluY2hEaXN0ID4gMCkge1xuICAgICAgICAgIHRoaXMuem9vbUJ5KGRpc3QgLyB0aGlzLmxhc3RQaW5jaERpc3QpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubGFzdFBpbmNoRGlzdCA9IGRpc3Q7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgd29ybGQgPSB0aGlzLnJlbmRlcmVyLnNjcmVlblRvV29ybGQoZS5jbGllbnRYLCBlLmNsaWVudFksIHRoaXMuY2FtWCwgdGhpcy5jYW1ZLCB0aGlzLnpvb20pO1xuXG4gICAgICBpZiAodGhpcy5wYW5EcmFnKSB7XG4gICAgICAgIGNvbnN0IHNjYWxlID0gdGhpcy5yZW5kZXJlci5iYXNlU2NhbGUgKiB0aGlzLnpvb207XG4gICAgICAgIHRoaXMuY2FtWCA9IE1hdGgubWF4KC0zNjAsIE1hdGgubWluKDM2MCwgdGhpcy5wYW5EcmFnLmNhbVN0YXJ0WCAtIChlLmNsaWVudFggLSB0aGlzLnBhbkRyYWcuc3RhcnRYKSAvIHNjYWxlKSk7XG4gICAgICAgIHRoaXMuY2FtWSA9IE1hdGgubWF4KC0zNjAsIE1hdGgubWluKDM2MCwgdGhpcy5wYW5EcmFnLmNhbVN0YXJ0WSAtIChlLmNsaWVudFkgLSB0aGlzLnBhbkRyYWcuc3RhcnRZKSAvIHNjYWxlKSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuZmlsYW1lbnREcmFnKSB7XG4gICAgICAgIHRoaXMuZmlsYW1lbnREcmFnLmN1cnJlbnRXb3JsZFggPSB3b3JsZC54O1xuICAgICAgICB0aGlzLmZpbGFtZW50RHJhZy5jdXJyZW50V29ybGRZID0gd29ybGQueTtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5maW5kTmVhcmVzdEdhbGF4eSh3b3JsZC54LCB3b3JsZC55LCAzNCwgdHJ1ZSk7XG4gICAgICAgIHRoaXMuZmlsYW1lbnREcmFnLmhvdmVyVGFyZ2V0ID0gdGFyZ2V0ICYmIHRhcmdldC5pZCAhPT0gdGhpcy5maWxhbWVudERyYWcuZnJvbU5vZGUuaWQgPyB0YXJnZXQgOiBudWxsO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnZvaWREcmFnKSB7XG4gICAgICAgIGNvbnN0IHIgPSBNYXRoLm1heCgyNSwgTWF0aC5taW4oMjQwLCBNYXRoLmh5cG90KHdvcmxkLnggLSB0aGlzLnZvaWREcmFnLndvcmxkWCwgd29ybGQueSAtIHRoaXMudm9pZERyYWcud29ybGRZKSkpO1xuICAgICAgICB0aGlzLnZvaWREcmFnLnJhZGl1c01seSA9IHI7XG4gICAgICAgIGNvbnN0IHVuZGVyID0gdGhpcy5jb21wdXRlVm9pZFVuZGVyZGVuc2l0eSh0aGlzLnZvaWREcmFnLndvcmxkWCwgdGhpcy52b2lkRHJhZy53b3JsZFksIHIpO1xuICAgICAgICB0aGlzLnZvaWREcmFnLnVuZGVyZGVuc2l0eVBjdCA9IHVuZGVyO1xuICAgICAgICB0aGlzLnZvaWREcmFnLmlzVG9vRGVuc2UgPSB1bmRlciA8IDc1O1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlWb2lkU2NhblRpY2socik7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5ob3ZlcmVkR2FsYXh5ID0gdGhpcy5maW5kTmVhcmVzdEdhbGF4eSh3b3JsZC54LCB3b3JsZC55LCAyNCwgdGhpcy50b29sID09PSAnZmlsYW1lbnQnKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZFBvaW50ZXIgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJzLmRlbGV0ZShlLnBvaW50ZXJJZCk7XG4gICAgICBpZiAodGhpcy5hY3RpdmVQb2ludGVycy5zaXplIDwgMikgdGhpcy5sYXN0UGluY2hEaXN0ID0gMDtcblxuICAgICAgaWYgKHRoaXMucGFuRHJhZykge1xuICAgICAgICB0aGlzLnBhbkRyYWcgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZmlsYW1lbnREcmFnKSB7XG4gICAgICAgIGlmICh0aGlzLmZpbGFtZW50RHJhZy5ob3ZlclRhcmdldCkge1xuICAgICAgICAgIHRoaXMuYXR0ZW1wdFRyYWNlRmlsYW1lbnQodGhpcy5maWxhbWVudERyYWcuZnJvbU5vZGUsIHRoaXMuZmlsYW1lbnREcmFnLmhvdmVyVGFyZ2V0KTtcbiAgICAgICAgICB0aGlzLnBlbmRpbmdUYXBBbmNob3IgPSBudWxsO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFN1cHBvcnQgdGFwLXRoZW4tdGFwIHdvcmtmbG93IG9uIG1vYmlsZS90b3VjaHNjcmVlbnNcbiAgICAgICAgICB0aGlzLnBlbmRpbmdUYXBBbmNob3IgPSB0aGlzLmZpbGFtZW50RHJhZy5mcm9tTm9kZTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmZpbGFtZW50RHJhZyA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy52b2lkRHJhZykge1xuICAgICAgICB0aGlzLmZpbmFsaXplVm9pZFByb2JlKHRoaXMudm9pZERyYWcpO1xuICAgICAgICB0aGlzLnZvaWREcmFnID0gbnVsbDtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kUG9pbnRlcik7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZFBvaW50ZXIpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ2NvbnRleHRtZW51JywgKGUpID0+IGUucHJldmVudERlZmF1bHQoKSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKFxuICAgICAgJ3doZWVsJyxcbiAgICAgIChlKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKGUuc2hpZnRLZXkpIHtcbiAgICAgICAgICB0aGlzLnNldFNsaWNlTWx5KHRoaXMuc2xpY2VNbHkgKyAoZS5kZWx0YVkgPiAwID8gMTUgOiAtMTUpKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnpvb21CeShlLmRlbHRhWSA8IDAgPyAxLjEgOiAwLjkxKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHsgcGFzc2l2ZTogZmFsc2UgfVxuICAgICk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXMuYWRkKGUuY29kZSk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydFN1cnZleSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ0RpZ2l0MScpIHRoaXMuc2VsZWN0VG9vbCgnc3BlY3Ryb2dyYXBoJyk7XG4gICAgICBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDInKSB0aGlzLnNlbGVjdFRvb2woJ2ZpbGFtZW50Jyk7XG4gICAgICBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDMnKSB0aGlzLnNlbGVjdFRvb2woJ3ZvaWQnKTtcbiAgICAgIGVsc2UgaWYgKGUuY29kZSA9PT0gJ0RpZ2l0NCcpIHRoaXMuc2VsZWN0VG9vbCgncGFuJyk7XG4gICAgICBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlHJykgdGhpcy51aS5vcGVuR2xvc3NhcnkoKTtcbiAgICAgIGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudWkudXBkYXRlTXV0ZUJ1dHRvbihtdXRlZCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy51aS5jbG9zZVdpemFyZCgpO1xuICAgICAgICB0aGlzLnVpLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXMuZGVsZXRlKGUuY29kZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBncCA9IHBhZHMgJiYgcGFkc1swXTtcbiAgICBpZiAoIWdwIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBheDAgPSBNYXRoLmFicyhncC5heGVzWzBdIHx8IDApID4gMC4yID8gZ3AuYXhlc1swXSA6IDA7XG4gICAgY29uc3QgYXgxID0gTWF0aC5hYnMoZ3AuYXhlc1sxXSB8fCAwKSA+IDAuMiA/IGdwLmF4ZXNbMV0gOiAwO1xuICAgIGNvbnN0IGF4MyA9IE1hdGguYWJzKGdwLmF4ZXNbM10gfHwgMCkgPiAwLjI1ID8gZ3AuYXhlc1szXSA6IDA7XG4gICAgaWYgKGF4MCAhPT0gMCB8fCBheDEgIT09IDApIHtcbiAgICAgIHRoaXMuY2FtWCA9IE1hdGgubWF4KC0zNjAsIE1hdGgubWluKDM2MCwgdGhpcy5jYW1YICsgYXgwICogMjQwICogZHQpKTtcbiAgICAgIHRoaXMuY2FtWSA9IE1hdGgubWF4KC0zNjAsIE1hdGgubWluKDM2MCwgdGhpcy5jYW1ZICsgYXgxICogMjQwICogZHQpKTtcbiAgICB9XG4gICAgaWYgKGF4MyAhPT0gMCkge1xuICAgICAgdGhpcy5zZXRTbGljZU1seSh0aGlzLnNsaWNlTWx5IC0gYXgzICogMTIwICogZHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlRHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCBkdCkpO1xuICAgIHRoaXMudGltZSArPSBzYWZlRHQ7XG5cbiAgICAvLyBTbW9vdGggRGFyayBFbmVyZ3kgZXhwYW5zaW9uIGludGVycG9sYXRpb25cbiAgICBjb25zdCB0YXJnZXRCbGVuZCA9IHRoaXMuZGFya0VuZXJneUV4cGFuZGVkID8gMSA6IDA7XG4gICAgdGhpcy5kYXJrRW5lcmd5QmxlbmQgKz0gKHRhcmdldEJsZW5kIC0gdGhpcy5kYXJrRW5lcmd5QmxlbmQpICogTWF0aC5taW4oMSwgc2FmZUR0ICogNC41KTtcblxuICAgIC8vIEdlbnRsZSBsaXZlIGFuaW1hdGlvbiBvbiBUaXRsZSBTY3JlZW5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc2xpY2VNbHkgPSA3MDAgKyBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjQ1KSAqIDY1O1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBLZXlib2FyZCBzbGljZSBzY3J1YmJpbmcgJiBwYW5uaW5nXG4gICAgICBpZiAodGhpcy5rZXlzLmhhcygnS2V5VycpIHx8IHRoaXMua2V5cy5oYXMoJ0Fycm93VXAnKSkge1xuICAgICAgICB0aGlzLnNldFNsaWNlTWx5KHRoaXMuc2xpY2VNbHkgKyAxMTAgKiBzYWZlRHQpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleVMnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd0Rvd24nKSkge1xuICAgICAgICB0aGlzLnNldFNsaWNlTWx5KHRoaXMuc2xpY2VNbHkgLSAxMTAgKiBzYWZlRHQpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleUEnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd0xlZnQnKSkge1xuICAgICAgICB0aGlzLmNhbVggPSBNYXRoLm1heCgtMzYwLCB0aGlzLmNhbVggLSAyMTAgKiBzYWZlRHQpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleUQnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd1JpZ2h0JykpIHtcbiAgICAgICAgdGhpcy5jYW1YID0gTWF0aC5taW4oMzYwLCB0aGlzLmNhbVggKyAyMTAgKiBzYWZlRHQpO1xuICAgICAgfVxuICAgICAgdGhpcy5wb2xsR2FtZXBhZChzYWZlRHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBkaXNjb3ZlcnkgcHVsc2UgcmluZ3NcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wdWxzZVJpbmdzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLnB1bHNlUmluZ3NbaV0uYWdlICs9IHNhZmVEdDtcbiAgICAgIGlmICh0aGlzLnB1bHNlUmluZ3NbaV0uYWdlID49IHRoaXMucHVsc2VSaW5nc1tpXS5tYXhBZ2UpIHtcbiAgICAgICAgdGhpcy5wdWxzZVJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih7XG4gICAgICBzZWN0b3I6IHRoaXMuY3VycmVudFNlY3RvcixcbiAgICAgIHNsaWNlTWx5OiB0aGlzLnNsaWNlTWx5LFxuICAgICAgY2FtWDogdGhpcy5jYW1YLFxuICAgICAgY2FtWTogdGhpcy5jYW1ZLFxuICAgICAgem9vbTogdGhpcy56b29tLFxuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgdG9vbDogdGhpcy50b29sLFxuICAgICAgZGFya0VuZXJneUV4cGFuZGVkOiB0aGlzLmRhcmtFbmVyZ3lFeHBhbmRlZCxcbiAgICAgIGRhcmtFbmVyZ3lCbGVuZDogdGhpcy5kYXJrRW5lcmd5QmxlbmQsXG4gICAgICBzZWxlY3RlZEdhbGF4eTogdGhpcy5zZWxlY3RlZEdhbGF4eSxcbiAgICAgIGhvdmVyZWRHYWxheHk6IHRoaXMuaG92ZXJlZEdhbGF4eSxcbiAgICAgIGZpbGFtZW50RHJhZzogdGhpcy5maWxhbWVudERyYWcsXG4gICAgICB2b2lkRHJhZzogdGhpcy52b2lkRHJhZyxcbiAgICAgIHBsYWNlZFByb2JlczogdGhpcy5jdXJyZW50UHJvYmVzLFxuICAgICAgcHVsc2VSaW5nczogdGhpcy5wdWxzZVJpbmdzLFxuICAgICAgdGl0bGVTaG93Y2FzZTogdGhpcy5zY3JlZW4gPT09ICd0aXRsZScsXG4gICAgfSk7XG5cbiAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wKG5vd01zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IChub3dNcyAtIHRoaXMubGFzdEZyYW1lTXMpIC8gMTAwMDtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gbm93TXM7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSGFuZGxlU3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IHRoaXMuc2NyZWVuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjb3JlID0gdGhpcy5wb2ludHM7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2VjdG9ySW5kZXggPSB0aGlzLnNlY3RvckluZGV4O1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNlY3RvcklkID0gdGhpcy5jdXJyZW50U2VjdG9yLmlkO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNsaWNlTWx5ID0gTWF0aC5yb3VuZCh0aGlzLnNsaWNlTWx5KTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS50b29sID0gdGhpcy50b29sO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnByb2dyZXNzUGN0ID0gdGhpcy5wcm9ncmVzc1BjdDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5yYW5rID0gZ2V0Q2FydG9ncmFwaGVyUmFuayh0aGlzLnBvaW50cyk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUudHV0b3JpYWxTdGVwID0gdGhpcy50dXRvcmlhbENvbXBsZXRlID8gMCA6IHRoaXMudHV0b3JpYWxTdGVwO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLndpemFyZE9wZW4gPSB0aGlzLnVpLmlzV2l6YXJkT3BlbigpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnBsYXllciA9IHsgeDogTWF0aC5yb3VuZCh0aGlzLmNhbVgpLCB5OiBNYXRoLnJvdW5kKHRoaXMuY2FtWSksIHpNbHk6IE1hdGgucm91bmQodGhpcy5zbGljZU1seSkgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJHYW1lSGFuZGxlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHRoaXMucG9pbnRzLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgc2VjdG9ySW5kZXg6IHRoaXMuc2VjdG9ySW5kZXgsXG4gICAgICAgIHNlY3RvcklkOiB0aGlzLmN1cnJlbnRTZWN0b3IuaWQsXG4gICAgICAgIHNsaWNlTWx5OiBNYXRoLnJvdW5kKHRoaXMuc2xpY2VNbHkpLFxuICAgICAgICB0b29sOiB0aGlzLnRvb2wsXG4gICAgICAgIHByb2dyZXNzUGN0OiB0aGlzLnByb2dyZXNzUGN0LFxuICAgICAgICByYW5rOiBnZXRDYXJ0b2dyYXBoZXJSYW5rKHRoaXMucG9pbnRzKSxcbiAgICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgICAgd2l6YXJkT3BlbjogZmFsc2UsXG4gICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwLCB6TWx5OiBNYXRoLnJvdW5kKHRoaXMuc2xpY2VNbHkpIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB0aGlzLnN0ZXAoMSAvIDYwKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzdGFydFN1cnZleTogKCkgPT4ge1xuICAgICAgICB0aGlzLnN0YXJ0U3VydmV5KCk7XG4gICAgICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0VG9vbDogKHRvb2w6IFRvb2xNb2RlKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0VG9vbCh0b29sKTtcbiAgICAgICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBzZXRTbGljZU1seTogKG1seTogbnVtYmVyKSA9PiB7XG4gICAgICAgIHRoaXMuc2V0U2xpY2VNbHkobWx5KTtcbiAgICAgICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RTZWN0b3I6IChpbmRleDogbnVtYmVyKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0U2VjdG9yKGluZGV4KTtcbiAgICAgICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBkaXNtaXNzV2l6YXJkOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudWkuY2xvc2VXaXphcmQoKTtcbiAgICAgICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5uZXcgQ29zbWljVm9pZENhcnRvZ3JhcGhlckdhbWUoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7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
