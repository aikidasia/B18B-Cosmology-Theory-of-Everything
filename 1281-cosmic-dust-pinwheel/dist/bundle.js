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
    manager;
    initialized = false;
    bgmLoaded = false;
    bgmStarted = false;
    // Continuous sub-bass periastron pulse nodes
    subOsc = null;
    subHarmonicOsc = null;
    subLfo = null;
    subLfoGain = null;
    subGain = null;
    // Continuous shock compression hum nodes
    chargeOsc = null;
    chargeGain = null;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.78,
        muteStorageKey: "cosmic_dust_pinwheel_muted"
      });
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted) {
        this.unlock();
      }
      return muted;
    }
    unlock() {
      void this.manager.unlock().then(() => {
        if (!this.initialized) {
          this.setupSynths();
          this.initialized = true;
        }
        if (!this.bgmLoaded) {
          this.bgmLoaded = true;
          void this.manager.load({ cosmic_ambience: "assets/audio/cosmic_ambience.mp3" }).then((res) => {
            if (res.loaded.includes("cosmic_ambience") && !this.bgmStarted) {
              this.bgmStarted = true;
              this.manager.playBgm("cosmic_ambience", { loop: true, volume: 0.48, fadeMs: 1200 });
            }
          });
        } else if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("cosmic_ambience", { loop: true, volume: 0.48, fadeMs: 900 });
        }
      });
    }
    setupSynths() {
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const subGain = ctx.createGain();
      subGain.gain.value = 1e-4;
      const subFilter = ctx.createBiquadFilter();
      subFilter.type = "lowpass";
      subFilter.frequency.value = 140;
      const subOsc = ctx.createOscillator();
      subOsc.type = "sine";
      subOsc.frequency.value = 42;
      const subHarmonic = ctx.createOscillator();
      subHarmonic.type = "triangle";
      subHarmonic.frequency.value = 84;
      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.22;
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 1.6;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0;
      subOsc.connect(subFilter);
      subHarmonic.connect(harmGain);
      harmGain.connect(subFilter);
      subFilter.connect(subGain);
      subGain.connect(sfxOut);
      lfo.connect(lfoGain);
      lfoGain.connect(subGain.gain);
      subOsc.start();
      subHarmonic.start();
      lfo.start();
      this.subOsc = subOsc;
      this.subHarmonicOsc = subHarmonic;
      this.subLfo = lfo;
      this.subLfoGain = lfoGain;
      this.subGain = subGain;
      const chargeOsc = ctx.createOscillator();
      chargeOsc.type = "sawtooth";
      chargeOsc.frequency.value = 146.83;
      const chargeFilter = ctx.createBiquadFilter();
      chargeFilter.type = "bandpass";
      chargeFilter.frequency.value = 420;
      chargeFilter.Q.value = 3.2;
      const chargeGain = ctx.createGain();
      chargeGain.gain.value = 1e-4;
      chargeOsc.connect(chargeFilter);
      chargeFilter.connect(chargeGain);
      chargeGain.connect(sfxOut);
      chargeOsc.start();
      this.chargeOsc = chargeOsc;
      this.chargeGain = chargeGain;
    }
    /**
     * Updates continuous sub-bass periastron pulse and shock compression hum.
     */
    updateContinuous(periastronProximity, shockCharge, isHolding, isPlaying) {
      const ctx = this.manager.context;
      if (!ctx || !this.subGain || !this.subOsc || !this.subHarmonicOsc || !this.subLfo || !this.subLfoGain) {
        return;
      }
      const now = ctx.currentTime;
      const p = isPlaying ? Math.max(0, Math.min(1, periastronProximity)) : 0;
      const targetSub = isPlaying ? 0.02 + Math.pow(p, 2.2) * 0.28 : 1e-4;
      const baseFreq = 36 + p * 22;
      const pulseRate = 1.1 + p * 3.8;
      this.subGain.gain.setTargetAtTime(targetSub, now, 0.08);
      this.subOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
      this.subHarmonicOsc.frequency.setTargetAtTime(baseFreq * 2, now, 0.08);
      this.subLfo.frequency.setTargetAtTime(pulseRate, now, 0.1);
      this.subLfoGain.gain.setTargetAtTime(isPlaying ? Math.pow(p, 2) * 0.08 : 0, now, 0.1);
      if (this.chargeOsc && this.chargeGain) {
        const activeCharge = isPlaying && isHolding && shockCharge > 0.01;
        const targetChargeGain = activeCharge ? 0.04 + shockCharge * 0.1 : 1e-4;
        const targetChargeFreq = 146.83 * (1 + shockCharge * 0.75);
        this.chargeGain.gain.setTargetAtTime(targetChargeGain, now, 0.04);
        this.chargeOsc.frequency.setTargetAtTime(targetChargeFreq, now, 0.04);
      }
    }
    /**
     * Shimmering cosmic chime + deep resonant boom when a carbon dust shell is forged.
     */
    playShellForged(shellNumber, quality) {
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = "sine";
      boom.frequency.setValueAtTime(92, now);
      boom.frequency.exponentialRampToValueAtTime(34, now + 0.65);
      boomGain.gain.setValueAtTime(0.32, now);
      boomGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.75);
      boom.connect(boomGain);
      boomGain.connect(sfxOut);
      boom.start(now);
      boom.stop(now + 0.78);
      const pentatonicHz = [293.66, 349.23, 440, 523.25, 659.25, 783.99, 880];
      const baseIdx = Math.min(pentatonicHz.length - 3, Math.floor((shellNumber - 1) / 3));
      const chord = [
        pentatonicHz[baseIdx],
        pentatonicHz[baseIdx + 1],
        pentatonicHz[baseIdx + 2],
        pentatonicHz[baseIdx] * 2
      ];
      if (quality >= 0.85) {
        chord.push(pentatonicHz[baseIdx + 2] * 2);
      }
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + i * 0.055;
        osc.type = i % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(1e-4, start);
        gain.gain.linearRampToValueAtTime(0.11 / (1 + i * 0.2), start + 0.025);
        gain.gain.exponentialRampToValueAtTime(1e-4, start + 1.35);
        osc.connect(gain);
        gain.connect(sfxOut);
        osc.start(start);
        osc.stop(start + 1.4);
      });
    }
    playToolUnlock() {
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.07;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.9);
        osc.connect(gain);
        gain.connect(sfxOut);
        osc.start(t);
        osc.stop(t + 0.95);
      });
    }
    playMilestoneFanfare() {
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const notes = [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.09;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 2.2);
        osc.connect(gain);
        gain.connect(sfxOut);
        osc.start(t);
        osc.stop(t + 2.3);
      });
    }
    playUiClick() {
      const ctx = this.manager.context;
      const sfxOut = this.manager.sfxGain;
      if (!ctx || !sfxOut) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.055);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.06);
      osc.connect(gain);
      gain.connect(sfxOut);
      osc.start(now);
      osc.stop(now + 0.065);
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/education.ts
  var TARGET_SHELLS = 17;
  var ORBITAL_PERIOD_YEARS = 7.93;
  var TUTORIAL_STEPS = [
    {
      id: "welcome",
      title: "Welcome to WR 140!",
      body: "At the center glows a massive Wolf-Rayet star blasting fierce 3,000 km/s carbon-rich winds. Its bright O-type companion loops around it on a stretched 8-year elliptical orbit.",
      hint: "Watch the companion star trace its elliptical orbit."
    },
    {
      id: "periastron",
      title: "The Golden Periastron Arc",
      body: "Once every 8 years, the companion swings close to the Wolf-Rayet star at Periastron (closest approach). Only inside the glowing golden arc are the two stellar winds dense enough to slam together and forge carbon dust!",
      hint: "Keep an eye on the Periastron Proximity bar at the top."
    },
    {
      id: "forge",
      title: "Hands-On: Forge Your First Shell!",
      body: "When the companion star enters the glowing golden Periastron Arc, PRESS & HOLD SPACE (or hold the golden button / screen) to focus the Colliding-Wind Shock Zone until it ignites your first carbon dust shell!",
      hint: "Try it now \u2014 forge 1 carbon dust shell to continue!",
      requiresForge: true
    },
    {
      id: "goal",
      title: "Forge All 17 Concentric Shells",
      body: "Awesome work! Each shell expands outward forever like a cosmic tree ring. Use the 1x / 2x / 4x speed buttons below to time-lapse orbits, unlock real astrophysics tools at 3, 8, and 13 shells, and reach 17 shells to compare with the real Webb Telescope image!",
      hint: "You can open the Glossary anytime for plain-English definitions."
    }
  ];
  var GLOSSARY_TERMS = [
    {
      id: "wolf-rayet",
      term: "Wolf-Rayet Star",
      shortDef: "A rare, super-hot massive star near the end of its life that has blown off its outer hydrogen layer, exposing a blistering core that blasts carbon-rich stellar winds at over 3,000 km/s.",
      funFact: "WR 140 is about 10 times heavier than our Sun and hundreds of thousands of times brighter!"
    },
    {
      id: "o-star",
      term: "O-Type Companion Star",
      shortDef: "A scorching blue-white giant star orbiting alongside the Wolf-Rayet star. Its own powerful 2,200 km/s stellar wind acts like a shield that slams into the Wolf-Rayet wind.",
      funFact: "Together, WR 140\u2019s two stars weigh roughly 40 times as much as our Sun."
    },
    {
      id: "periastron",
      term: "Periastron",
      shortDef: "The exact point in an elliptical (oval-shaped) orbit where two stars swing closest together\u2014just like perihelion is Earth\u2019s closest point to the Sun.",
      funFact: "At periastron, WR 140\u2019s two stars come nearly as close as Earth is to the Sun (~1.3 AU)!"
    },
    {
      id: "shock-zone",
      term: "Colliding-Wind Shock Zone",
      shortDef: "The glowing bow-shaped wall where two hurricane-force stellar winds smash head-on. The extreme compression cools and squeezes carbon gas into solid soot-like dust grains.",
      funFact: "Without the companion star\u2019s wind compressing the gas, carbon dust could never form!"
    },
    {
      id: "dust-shell",
      term: "Carbon Dust Shell",
      shortDef: "A vast, glowing geometric ripple of newly forged carbon dust pushed outward by intense starlight. Each 8-year pass adds a fresh nested ring inside the older ones.",
      funFact: "This carbon dust eventually drifts into space and helps build new stars and rocky planets."
    },
    {
      id: "mid-infrared",
      term: "Mid-Infrared (MIRI)",
      shortDef: "A type of heat light invisible to human eyes. Warm carbon dust shines brilliantly in mid-infrared, which is how the James Webb Space Telescope\u2019s MIRI camera spotted all 17 rings!",
      funFact: "In ordinary visible light, WR 140\u2019s dust rings are almost completely invisible."
    },
    {
      id: "diffraction-spikes",
      term: "Hexagonal Diffraction Spikes",
      shortDef: "The crisp 6-pointed starbeams radiating from bright stars in JWST images. They aren\u2019t physical beams\u2014they are created by light bending around Webb\u2019s hexagon-shaped mirror segments.",
      funFact: "Hubble\u2019s 4-strut mirror creates 4 spikes; JWST\u2019s hexagonal mirror creates 6 major spikes!"
    },
    {
      id: "radiation-pressure",
      term: "Radiation Pressure",
      shortDef: "Light itself carries a tiny physical push! Around ultra-bright Wolf-Rayet binaries, starlight is so intense that it accelerates the carbon dust shells to ~2,600 km/s (nearly 1% the speed of light).",
      funFact: "WR 140\u2019s 17 dust shells span over 70,000 times the distance from Earth to the Sun!"
    }
  ];
  var FILTER_LABELS = {
    miri: "Filter: MIRI Gold",
    nircam: "Filter: NIRCam",
    thermal: "Filter: Thermal",
    optical: "Filter: Optical"
  };
  var FILTER_ORDER = ["miri", "nircam", "thermal", "optical"];
  function getGlossaryTerm(id) {
    return GLOSSARY_TERMS.find((t) => t.id === id);
  }

  // src/sim.ts
  var MAX_PARTICLES = 280;
  var ORBIT_REAL_SECONDS_1X = 11;
  var ECCENTRICITY = 0.72;
  var SEMI_MAJOR_AXIS = 0.23;
  var ORBIT_TILT_RAD = -0.36;
  var PERIASTRON_WINDOW_RAD = 0.95;
  var BinarySimulation = class {
    screen = "title";
    shells = [];
    particles = [];
    // Orbital state
    meanAnomaly = -1.2;
    // radians, 0 = periastron
    trueAnomaly = -1.2;
    eccentricAnomaly = -1.2;
    orbitalYear = 0;
    orbitCount = 0;
    speedMultiplier = 1;
    paused = false;
    // Star positions in normalized world coordinates (origin = system barycenter / WR focus)
    wrX = 0;
    wrY = 0;
    oX = 0.2;
    oY = 0;
    shockX = 0.08;
    shockY = 0;
    starAngle = 0;
    // Periastron & shock-zone gameplay state
    periastronProximity = 0;
    inPeriastronWindow = false;
    wasInWindow = false;
    shockCharge = 0;
    holdingShock = false;
    forgedThisOrbit = false;
    periastronFlash = 0;
    // Progression & tools
    shellsForged = 0;
    score = 0;
    qualitySum = 0;
    filter = "miri";
    trackerEnabled = false;
    telemetryEnabled = false;
    sandboxMode = false;
    unlockedTools = {
      filter: false,
      telemetry: false,
      tracker: false
    };
    // Tutorial state
    tutorialActive = false;
    tutorialStep = 0;
    // Telemetry readouts
    separationAU = 14;
    shockTempMK = 35;
    wrWindKms = 3e3;
    oWindKms = 2200;
    dustSpeedKms = 2600;
    // Visual timers
    elapsedSec = 0;
    windEmitAccum = 0;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        this.particles.push({
          active: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 1,
          size: 2,
          hueShift: 0,
          kind: "dust"
        });
      }
      this.setupTitleAttractMode();
    }
    setupTitleAttractMode() {
      this.screen = "title";
      this.shells = [];
      this.shellsForged = 0;
      this.score = 0;
      this.qualitySum = 0;
      this.speedMultiplier = 1;
      this.paused = false;
      this.holdingShock = false;
      this.shockCharge = 0;
      this.forgedThisOrbit = false;
      this.meanAnomaly = -1.4;
      this.orbitalYear = 0;
      this.orbitCount = 0;
      for (let i = 1; i <= 7; i++) {
        this.shells.push({
          id: i,
          radius: 0.14 + i * 0.105,
          expansionRate: 0.011,
          quality: 0.94,
          ageYears: i * ORBITAL_PERIOD_YEARS,
          angleOffset: (i % 2 === 0 ? 1 : -1) * 0.012,
          flash: 0
        });
      }
      this.updateOrbitGeometry();
    }
    startNewGame(withTutorial) {
      this.screen = "playing";
      this.shells = [];
      this.shellsForged = 0;
      this.score = 0;
      this.qualitySum = 0;
      this.orbitalYear = 0;
      this.orbitCount = 0;
      this.speedMultiplier = 1;
      this.paused = false;
      this.holdingShock = false;
      this.shockCharge = 0;
      this.forgedThisOrbit = false;
      this.wasInWindow = false;
      this.periastronFlash = 0;
      this.sandboxMode = false;
      this.filter = "miri";
      this.trackerEnabled = false;
      this.telemetryEnabled = false;
      this.unlockedTools = { filter: false, telemetry: false, tracker: false };
      this.tutorialActive = withTutorial;
      this.tutorialStep = 0;
      this.meanAnomaly = -1.35;
      for (const p of this.particles) p.active = false;
      this.updateOrbitGeometry();
    }
    setHolding(holding) {
      const wasHolding = this.holdingShock;
      this.holdingShock = holding;
      if (wasHolding && !holding && this.screen === "playing" && this.inPeriastronWindow && !this.forgedThisOrbit) {
        if (this.shockCharge >= 0.48) {
          this.igniteCarbonDustShell();
        }
      }
    }
    setSpeed(mult) {
      if (mult <= 0) {
        this.paused = true;
        this.speedMultiplier = 0;
      } else {
        this.paused = false;
        this.speedMultiplier = mult;
      }
    }
    step(dt) {
      const clampedDt = Math.min(dt, 0.05);
      this.elapsedSec += clampedDt;
      if (this.periastronFlash > 0) {
        this.periastronFlash = Math.max(0, this.periastronFlash - clampedDt * 1.4);
      }
      const simDt = this.paused ? 0 : clampedDt;
      const effectiveSpeed = this.screen === "title" ? 0.55 : this.paused ? 0 : this.tutorialActive && this.tutorialStep < 2 ? 0.35 : this.speedMultiplier;
      if (effectiveSpeed > 0) {
        const orbitAdvance = simDt * effectiveSpeed * Math.PI * 2 / ORBIT_REAL_SECONDS_1X;
        const prevMean = this.meanAnomaly;
        this.meanAnomaly += orbitAdvance;
        if (this.meanAnomaly > Math.PI) {
          this.meanAnomaly -= Math.PI * 2;
          this.orbitCount += 1;
          this.forgedThisOrbit = false;
        }
        const yearsDelta = orbitAdvance / (Math.PI * 2) * ORBITAL_PERIOD_YEARS;
        this.orbitalYear += yearsDelta;
        if (this.screen === "title" && prevMean < 0 && this.meanAnomaly >= 0) {
          this.spawnTitleShell();
        }
      }
      this.updateOrbitGeometry();
      if (this.screen === "playing" && !this.paused) {
        if (this.inPeriastronWindow && !this.wasInWindow) {
          this.callbacks.onPeriastronEntered?.();
        }
        if (this.inPeriastronWindow && !this.forgedThisOrbit) {
          if (Math.random() < 0.55) {
            this.emitShockArcParticle(false);
          }
          if (this.holdingShock) {
            const chargeRate = 1.28 * Math.max(1, this.speedMultiplier * 0.65);
            this.shockCharge = Math.min(1, this.shockCharge + clampedDt * chargeRate);
            this.emitShockArcParticle(true);
            if (this.shockCharge >= 1) {
              this.igniteCarbonDustShell();
            }
          } else {
            this.shockCharge = Math.max(0, this.shockCharge - clampedDt * 0.9);
          }
        } else {
          if (this.wasInWindow && !this.inPeriastronWindow && !this.forgedThisOrbit) {
            if (this.shockCharge >= 0.45) {
              this.igniteCarbonDustShell();
            } else if (!(this.tutorialActive && this.tutorialStep < 2)) {
              this.callbacks.onMissedWindow?.();
            }
          }
          if (this.holdingShock && this.periastronProximity > 0.62 && !this.forgedThisOrbit) {
            this.shockCharge = Math.min(0.32, this.shockCharge + clampedDt * 0.55);
          } else {
            this.shockCharge = Math.max(0, this.shockCharge - clampedDt * 1.4);
          }
        }
        this.wasInWindow = this.inPeriastronWindow;
      }
      const shellDt = effectiveSpeed > 0 ? simDt * effectiveSpeed : 0;
      const yearsStep = shellDt / ORBIT_REAL_SECONDS_1X * ORBITAL_PERIOD_YEARS;
      for (let i = this.shells.length - 1; i >= 0; i--) {
        const sh = this.shells[i];
        if (sh.flash > 0) {
          sh.flash = Math.max(0, sh.flash - clampedDt * 1.15);
        }
        if (shellDt > 0) {
          sh.ageYears += yearsStep;
          const softFactor = 1 / (1 + sh.radius * 0.95);
          sh.radius += sh.expansionRate * shellDt * 4.1 * softFactor;
        }
        const maxRadius = this.screen === "title" ? 1.15 : 1.52;
        if (sh.radius > maxRadius && (this.screen === "title" || this.shells.length > 22)) {
          this.shells.splice(i, 1);
        }
      }
      if (!this.paused) {
        this.windEmitAccum += clampedDt;
        while (this.windEmitAccum >= 0.045) {
          this.windEmitAccum -= 0.045;
          this.emitWindParticle();
        }
      }
      for (const p of this.particles) {
        if (!p.active) continue;
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
      }
    }
    updateOrbitGeometry() {
      let E = this.meanAnomaly;
      for (let i = 0; i < 6; i++) {
        const f = E - ECCENTRICITY * Math.sin(E) - this.meanAnomaly;
        const fp = 1 - ECCENTRICITY * Math.cos(E);
        E -= f / fp;
      }
      this.eccentricAnomaly = E;
      const cosE = Math.cos(E);
      const sinE = Math.sin(E);
      const sqrtOneMinusESq = Math.sqrt(1 - ECCENTRICITY * ECCENTRICITY);
      this.trueAnomaly = Math.atan2(sqrtOneMinusESq * sinE, cosE - ECCENTRICITY);
      const rawX = SEMI_MAJOR_AXIS * (cosE - ECCENTRICITY);
      const rawY = SEMI_MAJOR_AXIS * sqrtOneMinusESq * sinE;
      const cosT = Math.cos(ORBIT_TILT_RAD);
      const sinT = Math.sin(ORBIT_TILT_RAD);
      const relX = rawX * cosT - rawY * sinT;
      const relY = rawX * sinT + rawY * cosT;
      this.wrX = -relX * 0.14;
      this.wrY = -relY * 0.14;
      this.oX = relX * 0.86;
      this.oY = relY * 0.86;
      const r = SEMI_MAJOR_AXIS * (1 - ECCENTRICITY * cosE);
      const rMin = SEMI_MAJOR_AXIS * (1 - ECCENTRICITY);
      const rMax = SEMI_MAJOR_AXIS * (1 + ECCENTRICITY);
      const normDist = (r - rMin) / (rMax - rMin);
      this.periastronProximity = Math.max(0, Math.min(1, 1 - normDist));
      this.inPeriastronWindow = Math.abs(this.trueAnomaly) <= PERIASTRON_WINDOW_RAD;
      const dx = this.oX - this.wrX;
      const dy = this.oY - this.wrY;
      this.starAngle = Math.atan2(dy, dx);
      this.shockX = this.wrX + dx * 0.62;
      this.shockY = this.wrY + dy * 0.62;
      this.separationAU = 1.3 + normDist * 27.2;
      this.shockTempMK = Math.round(28 + Math.pow(this.periastronProximity, 2.2) * 52 + this.shockCharge * 18);
      this.wrWindKms = 2960 + Math.round(Math.sin(this.elapsedSec * 1.7) * 45 + this.periastronProximity * 60);
      this.oWindKms = 2180 + Math.round(Math.cos(this.elapsedSec * 1.3) * 35);
      this.dustSpeedKms = 2580 + Math.round(this.periastronProximity * 90);
    }
    igniteCarbonDustShell() {
      if (this.forgedThisOrbit && this.screen === "playing") return;
      const angleAccuracy = Math.max(0, 1 - Math.abs(this.trueAnomaly) / (PERIASTRON_WINDOW_RAD * 1.15));
      const quality = Math.max(0.6, Math.min(1, 0.55 + angleAccuracy * 0.25 + this.shockCharge * 0.2));
      const isPerfect = quality >= 0.88;
      this.forgedThisOrbit = true;
      this.shockCharge = 0;
      this.periastronFlash = 1;
      this.shellsForged += 1;
      this.qualitySum += quality;
      this.score += Math.round(100 * quality);
      for (const s of this.shells) {
        s.radius = Math.max(s.radius, 0.125);
      }
      this.shells.push({
        id: this.shellsForged,
        radius: 0.082,
        expansionRate: 68e-4,
        quality,
        ageYears: 0,
        angleOffset: (Math.random() - 0.5) * 0.025,
        flash: 1
      });
      for (let i = 0; i < 42; i++) {
        this.emitForgeBurstParticle(i / 42);
      }
      this.callbacks.onShellForged?.(this.shellsForged, quality, isPerfect);
      if (this.shellsForged === 3 && !this.unlockedTools.filter) {
        this.unlockedTools.filter = true;
        this.callbacks.onToolUnlocked?.("filter");
      } else if (this.shellsForged === 8 && !this.unlockedTools.telemetry) {
        this.unlockedTools.telemetry = true;
        this.telemetryEnabled = true;
        this.callbacks.onToolUnlocked?.("telemetry");
      } else if (this.shellsForged === 13 && !this.unlockedTools.tracker) {
        this.unlockedTools.tracker = true;
        this.trackerEnabled = true;
        this.callbacks.onToolUnlocked?.("tracker");
      }
      if (this.shellsForged === TARGET_SHELLS && !this.sandboxMode) {
        this.screen = "milestone";
        this.paused = true;
        this.callbacks.onMilestoneReached?.();
      }
    }
    spawnTitleShell() {
      this.shells.push({
        id: Date.now(),
        radius: 0.09,
        expansionRate: 0.011,
        quality: 0.95,
        ageYears: 0,
        angleOffset: 0,
        flash: 0.7
      });
      for (let i = 0; i < 18; i++) {
        this.emitForgeBurstParticle(i / 18);
      }
    }
    allocParticle() {
      for (const p of this.particles) {
        if (!p.active) return p;
      }
      return null;
    }
    emitWindParticle() {
      const p = this.allocParticle();
      if (!p) return;
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.24 + Math.random() * 0.22;
      p.active = true;
      p.x = this.wrX + Math.cos(angle) * 0.015;
      p.y = this.wrY + Math.sin(angle) * 0.015;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.45;
      p.size = 1.4 + Math.random() * 1.4;
      p.hueShift = 0;
      p.kind = "wind";
    }
    emitShockArcParticle(intense) {
      const p = this.allocParticle();
      if (!p) return;
      const coneSpread = (Math.random() - 0.5) * 1.55;
      const angle = this.starAngle + coneSpread;
      const speed = (intense ? 0.22 : 0.12) + Math.random() * 0.16;
      p.active = true;
      p.x = this.shockX + (Math.random() - 0.5) * 0.018;
      p.y = this.shockY + (Math.random() - 0.5) * 0.018;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = 0;
      p.maxLife = intense ? 0.95 : 0.7;
      p.size = intense ? 2.4 + Math.random() * 2.4 : 1.8 + Math.random() * 1.5;
      p.hueShift = (Math.random() - 0.5) * 20;
      p.kind = intense ? "spark" : "dust";
    }
    emitForgeBurstParticle(t) {
      const p = this.allocParticle();
      if (!p) return;
      const angle = t * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const speed = 0.16 + Math.random() * 0.28;
      p.active = true;
      p.x = this.shockX * 0.4 + Math.cos(angle) * 0.04;
      p.y = this.shockY * 0.4 + Math.sin(angle) * 0.04;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = 0;
      p.maxLife = 1 + Math.random() * 0.85;
      p.size = 2.5 + Math.random() * 3;
      p.hueShift = (Math.random() - 0.5) * 26;
      p.kind = "spark";
    }
    getPhaseLabel() {
      if (this.inPeriastronWindow) {
        return this.forgedThisOrbit ? "Shell Ignited" : "PERIASTRON!";
      }
      if (this.meanAnomaly < 0) {
        return this.periastronProximity > 0.55 ? "Final Approach" : "Inbound";
      }
      return this.periastronProximity < 0.18 ? "Apastron (Far)" : "Outbound";
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        shellsForged: this.shellsForged,
        targetShells: TARGET_SHELLS,
        orbitalYear: Math.round(this.orbitalYear * 10) / 10,
        orbitCount: this.orbitCount,
        phaseLabel: this.getPhaseLabel(),
        periastronProximity: Math.round(this.periastronProximity * 100) / 100,
        inPeriastronWindow: this.inPeriastronWindow,
        shockCharge: Math.round(this.shockCharge * 100) / 100,
        forgedThisOrbit: this.forgedThisOrbit,
        speedMultiplier: this.paused ? 0 : this.speedMultiplier,
        filter: this.filter,
        trackerEnabled: this.trackerEnabled,
        telemetryEnabled: this.telemetryEnabled,
        sandboxMode: this.sandboxMode,
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        unlockedTools: { ...this.unlockedTools },
        avgQuality: this.shellsForged > 0 ? Math.round(this.qualitySum / this.shellsForged * 100) : 100,
        separationAU: Math.round(this.separationAU * 10) / 10,
        shockTempMK: this.shockTempMK,
        wrWindKms: this.wrWindKms,
        oWindKms: this.oWindKms,
        dustSpeedKms: this.dustSpeedKms,
        player: {
          x: Math.round(this.shockX * 1e3) / 1e3,
          y: Math.round(this.shockY * 1e3) / 1e3,
          holding: this.holdingShock
        }
      };
    }
    static getOrbitPoint(E) {
      const sqrtOneMinusESq = Math.sqrt(1 - ECCENTRICITY * ECCENTRICITY);
      const rawX = SEMI_MAJOR_AXIS * (Math.cos(E) - ECCENTRICITY);
      const rawY = SEMI_MAJOR_AXIS * sqrtOneMinusESq * Math.sin(E);
      const cosT = Math.cos(ORBIT_TILT_RAD);
      const sinT = Math.sin(ORBIT_TILT_RAD);
      return {
        x: (rawX * cosT - rawY * sinT) * 0.86,
        y: (rawX * sinT + rawY * cosT) * 0.86
      };
    }
  };

  // src/renderer.ts
  var PALETTES = {
    miri: {
      shellInner: [255, 224, 138],
      shellOuter: [224, 118, 32],
      shellAlphaMul: 1,
      spikeColor: "rgba(255, 232, 168, 0.85)",
      shockColor: "#ffcf6e",
      arcColor: "#f7b733",
      windColor: "rgba(130, 218, 255, 0.45)",
      bgTint: "rgba(18, 10, 4, 0.14)"
    },
    nircam: {
      shellInner: [148, 232, 255],
      shellOuter: [242, 168, 72],
      shellAlphaMul: 0.88,
      spikeColor: "rgba(186, 240, 255, 0.9)",
      shockColor: "#7ce8ff",
      arcColor: "#66d9ff",
      windColor: "rgba(120, 235, 255, 0.65)",
      bgTint: "rgba(4, 14, 24, 0.22)"
    },
    thermal: {
      shellInner: [255, 244, 140],
      shellOuter: [194, 48, 152],
      shellAlphaMul: 1.05,
      spikeColor: "rgba(255, 200, 120, 0.88)",
      shockColor: "#ff66a8",
      arcColor: "#ff7043",
      windColor: "rgba(255, 130, 210, 0.48)",
      bgTint: "rgba(20, 4, 22, 0.22)"
    },
    optical: {
      // In visible light, carbon dust shells are nearly invisible! Educational contrast.
      shellInner: [190, 175, 160],
      shellOuter: [110, 96, 88],
      shellAlphaMul: 0.16,
      spikeColor: "rgba(210, 238, 255, 0.92)",
      shockColor: "#a6d8ff",
      arcColor: "#ffd479",
      windColor: "rgba(148, 222, 255, 0.72)",
      bgTint: "rgba(4, 8, 18, 0.1)"
    }
  };
  var ObservatoryRenderer = class {
    canvas;
    ctx;
    bgImage;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    cx = 640;
    cy = 360;
    worldScale = 340;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgReady = true;
      };
      this.bgImage.src = "assets/bg_deep_space.png";
      this.resize();
    }
    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.cx = this.width * 0.5;
      this.cy = this.height * 0.5;
      this.worldScale = Math.min(this.width, this.height) * 0.48;
    }
    toScreenX(wx) {
      return this.cx + wx * this.worldScale;
    }
    toScreenY(wy) {
      return this.cy + wy * this.worldScale;
    }
    render(sim) {
      const ctx = this.ctx;
      const pal = PALETTES[sim.filter];
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackground(ctx, pal);
      if (sim.trackerEnabled && sim.screen !== "title") {
        this.drawExpansionTracker(ctx, sim);
      }
      this.drawDustShells(ctx, sim, pal);
      if (sim.screen !== "title") {
        this.drawOrbitPath(ctx, sim, pal);
      }
      this.drawCollidingWindShock(ctx, sim, pal);
      this.drawParticles(ctx, sim, pal);
      this.drawStars(ctx, sim, pal);
      if (sim.filter === "optical" && sim.screen === "playing") {
        ctx.save();
        ctx.font = '700 12px "Space Mono", monospace';
        ctx.fillStyle = "rgba(180, 220, 255, 0.72)";
        ctx.textAlign = "center";
        ctx.fillText(
          "OPTICAL VIEW: Carbon dust is nearly invisible in visible light \u2014 switch to MIRI Gold!",
          this.cx,
          Math.min(this.height - 96, this.cy + this.worldScale * 0.92)
        );
        ctx.restore();
      }
      ctx.restore();
    }
    drawBackground(ctx, pal) {
      ctx.fillStyle = "#040306";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgReady) {
        const imgAspect = this.bgImage.width / this.bgImage.height;
        const viewAspect = this.width / this.height;
        let drawW = this.width;
        let drawH = this.height;
        let drawX = 0;
        let drawY = 0;
        if (viewAspect > imgAspect) {
          drawH = this.width / imgAspect;
          drawY = (this.height - drawH) * 0.5;
        } else {
          drawW = this.height * imgAspect;
          drawX = (this.width - drawW) * 0.5;
        }
        ctx.globalAlpha = 0.82;
        ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = pal.bgTint;
      ctx.fillRect(0, 0, this.width, this.height);
      const vignette = ctx.createRadialGradient(
        this.cx,
        this.cy,
        this.worldScale * 0.15,
        this.cx,
        this.cy,
        Math.max(this.width, this.height) * 0.72
      );
      vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
      vignette.addColorStop(1, "rgba(2, 2, 5, 0.65)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawExpansionTracker(ctx, sim) {
      ctx.save();
      ctx.strokeStyle = "rgba(139, 228, 255, 0.18)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = "rgba(139, 228, 255, 0.62)";
      const rings = [
        { r: 0.35, label: "15,000 AU \u2022 ~25 yr" },
        { r: 0.65, label: "42,000 AU \u2022 ~75 yr" },
        { r: 0.95, label: "70,000 AU \u2022 ~130 yr" }
      ];
      for (const ring of rings) {
        const pxR = ring.r * this.worldScale;
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, pxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(ring.label, this.cx + 8, this.cy - pxR + 14);
      }
      ctx.beginPath();
      ctx.moveTo(this.cx - this.worldScale * 1.02, this.cy);
      ctx.lineTo(this.cx + this.worldScale * 1.02, this.cy);
      ctx.moveTo(this.cx, this.cy - this.worldScale * 1.02);
      ctx.lineTo(this.cx, this.cy + this.worldScale * 1.02);
      ctx.stroke();
      if (sim.shells.length > 0) {
        const oldest = sim.shells[0];
        const ox = this.cx + oldest.radius * this.worldScale * 0.72;
        const oy = this.cy + oldest.radius * this.worldScale * 0.72;
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(255, 217, 125, 0.85)";
        ctx.fillText(`Shell #${oldest.id} \u2022 ${Math.round(oldest.ageYears)} yrs`, ox + 6, oy);
      }
      ctx.restore();
    }
    drawDustShells(ctx, sim, pal) {
      if (sim.shells.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const shell of sim.shells) {
        this.drawSingleShell(ctx, shell, pal);
      }
      ctx.restore();
    }
    /**
     * Renders one iconic WR 140 rounded-square / bow-shock nested carbon dust shell.
     * Uses a superellipse (exponent ~2.85) with subtle asymmetric wind-carved arc thickening.
     */
    drawSingleShell(ctx, shell, pal) {
      const pxR = shell.radius * this.worldScale;
      if (pxR < 6) return;
      const t = Math.min(1, shell.radius / 1.15);
      const r = Math.round(pal.shellInner[0] * (1 - t) + pal.shellOuter[0] * t);
      const g = Math.round(pal.shellInner[1] * (1 - t) + pal.shellOuter[1] * t);
      const b = Math.round(pal.shellInner[2] * (1 - t) + pal.shellOuter[2] * t);
      const ageFade = Math.max(0.18, 1 - Math.pow(t, 1.35) * 0.78);
      const baseAlpha = ageFade * (0.55 + shell.quality * 0.45) * pal.shellAlphaMul;
      const flashBoost = shell.flash * 0.45;
      ctx.save();
      ctx.translate(this.cx, this.cy);
      ctx.rotate(shell.angleOffset - 0.14);
      const traceSuperellipse = (scaleX, scaleY) => {
        const steps = 72;
        const n = 2.85;
        const exp = 2 / n;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const theta = i / steps * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const asym = 1 + 0.055 * cosT;
          const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), exp) * pxR * scaleX * asym;
          const sy = Math.sign(sinT) * Math.pow(Math.abs(sinT), exp) * pxR * scaleY;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
      };
      traceSuperellipse(1.02, 0.98);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(baseAlpha * 0.24 + flashBoost * 0.2).toFixed(3)})`;
      ctx.lineWidth = Math.max(5, 11 * (1 - t * 0.4));
      ctx.stroke();
      traceSuperellipse(1, 0.965);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, baseAlpha * 0.72 + flashBoost).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, 3.6 * (1 - t * 0.35));
      ctx.stroke();
      traceSuperellipse(0.982, 0.948);
      ctx.strokeStyle = `rgba(255, 246, 214, ${Math.min(0.9, baseAlpha * 0.36 + flashBoost * 0.65).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.restore();
    }
    drawOrbitPath(ctx, sim, pal) {
      ctx.save();
      ctx.beginPath();
      const segs = 96;
      for (let i = 0; i <= segs; i++) {
        const E = -Math.PI + i / segs * Math.PI * 2;
        const pt = BinarySimulation.getOrbitPoint(E);
        const sx = this.toScreenX(pt.x);
        const sy = this.toScreenY(pt.y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(180, 215, 255, 0.22)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      const arcHalfE = 0.42;
      const arcPulse = 0.7 + 0.3 * Math.sin(sim.elapsedSec * 4.5);
      const activeGlow = sim.inPeriastronWindow ? 1 : 0.65;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      const arcSegs = 28;
      for (let i = 0; i <= arcSegs; i++) {
        const E = -arcHalfE + i / arcSegs * arcHalfE * 2;
        const pt = BinarySimulation.getOrbitPoint(E);
        const sx = this.toScreenX(pt.x);
        const sy = this.toScreenY(pt.y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = pal.arcColor;
      ctx.globalAlpha = 0.25 * activeGlow * arcPulse;
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.globalAlpha = 0.85 * activeGlow;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      const periPt = BinarySimulation.getOrbitPoint(0);
      const px = this.toScreenX(periPt.x);
      const py = this.toScreenY(periPt.y);
      ctx.fillStyle = sim.inPeriastronWindow ? "#fff3c4" : "rgba(255, 217, 125, 0.72)";
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText("PERIASTRON", px + 14, py + 4);
      ctx.restore();
    }
    drawCollidingWindShock(ctx, sim, pal) {
      const sx = this.toScreenX(sim.shockX);
      const sy = this.toScreenY(sim.shockY);
      const intensity = Math.max(0.18, sim.periastronProximity * 0.85 + sim.shockCharge * 0.55);
      const coneScale = (0.042 + sim.periastronProximity * 0.038 + sim.shockCharge * 0.025) * this.worldScale;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sim.starAngle);
      ctx.globalCompositeOperation = "lighter";
      const drawBow = (spread, width, alpha, color) => {
        ctx.beginPath();
        for (let t = -1; t <= 1.001; t += 0.1) {
          const x = (Math.sqrt(1 + t * t * 3.2) - 1) * coneScale * 0.65;
          const y = t * coneScale * spread;
          if (t === -1) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.stroke();
      };
      drawBow(1.15, 10 + sim.shockCharge * 8, intensity * 0.35, pal.shockColor);
      drawBow(1.05, 3.2 + sim.shockCharge * 2.5, intensity * 0.85, "#fff4cc");
      ctx.restore();
      if (sim.screen === "playing" && (sim.inPeriastronWindow || sim.shockCharge > 0.02)) {
        ctx.save();
        const ringR = 26 + sim.shockCharge * 6;
        ctx.beginPath();
        ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 217, 125, 0.25)";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        if (sim.shockCharge > 0.01) {
          ctx.beginPath();
          ctx.arc(sx, sy, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + sim.shockCharge * Math.PI * 2);
          ctx.strokeStyle = sim.shockCharge > 0.8 ? "#ffffff" : "#ffd262";
          ctx.lineWidth = 4.5;
          ctx.lineCap = "round";
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    drawParticles(ctx, sim, pal) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of sim.particles) {
        if (!p.active) continue;
        const t = p.life / p.maxLife;
        const alpha = Math.sin(t * Math.PI);
        const sx = this.toScreenX(p.x);
        const sy = this.toScreenY(p.y);
        if (p.kind === "wind") {
          ctx.strokeStyle = pal.windColor;
          ctx.globalAlpha = alpha * 0.45;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - p.vx * 14, sy - p.vy * 14);
          ctx.stroke();
        } else {
          const radius = p.size * (1 - t * 0.35);
          ctx.fillStyle = p.kind === "spark" ? "#ffe699" : pal.shockColor;
          ctx.globalAlpha = alpha * (p.kind === "spark" ? 0.92 : 0.65) * Math.max(0.3, pal.shellAlphaMul);
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    drawStars(ctx, sim, pal) {
      const wrX = this.toScreenX(sim.wrX);
      const wrY = this.toScreenY(sim.wrY);
      const oX = this.toScreenX(sim.oX);
      const oY = this.toScreenY(sim.oY);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const wrPulse = 1 + 0.08 * Math.sin(sim.elapsedSec * 5.2) + sim.periastronFlash * 0.35;
      const haloR = (42 + sim.periastronProximity * 22 + sim.periastronFlash * 28) * wrPulse;
      const wrHalo = ctx.createRadialGradient(wrX, wrY, 2, wrX, wrY, haloR);
      wrHalo.addColorStop(0, "rgba(255, 255, 255, 1)");
      wrHalo.addColorStop(0.18, "rgba(182, 240, 255, 0.95)");
      wrHalo.addColorStop(0.45, "rgba(255, 198, 92, 0.45)");
      wrHalo.addColorStop(1, "rgba(245, 140, 30, 0)");
      ctx.fillStyle = wrHalo;
      ctx.beginPath();
      ctx.arc(wrX, wrY, haloR, 0, Math.PI * 2);
      ctx.fill();
      const spikeLen = (115 + sim.periastronProximity * 55 + sim.periastronFlash * 90) * (this.worldScale / 340);
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3 + Math.PI / 6;
        const x2 = wrX + Math.cos(angle) * spikeLen;
        const y2 = wrY + Math.sin(angle) * spikeLen;
        const grad = ctx.createLinearGradient(wrX, wrY, x2, y2);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.25, pal.spikeColor);
        grad.addColorStop(1, "rgba(255, 210, 120, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = i % 2 === 0 ? 2.1 : 1.5;
        ctx.beginPath();
        ctx.moveTo(wrX, wrY);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(wrX, wrY, 7.5 * wrPulse, 0, Math.PI * 2);
      ctx.fill();
      const oHaloR = 26 + sim.periastronProximity * 12;
      const oHalo = ctx.createRadialGradient(oX, oY, 1, oX, oY, oHaloR);
      oHalo.addColorStop(0, "rgba(255, 255, 255, 1)");
      oHalo.addColorStop(0.28, "rgba(138, 218, 255, 0.92)");
      oHalo.addColorStop(0.65, "rgba(72, 152, 255, 0.28)");
      oHalo.addColorStop(1, "rgba(72, 152, 255, 0)");
      ctx.fillStyle = oHalo;
      ctx.beginPath();
      ctx.arc(oX, oY, oHaloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#eaf8ff";
      ctx.beginPath();
      ctx.arc(oX, oY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (sim.screen === "playing" && (sim.tutorialActive || sim.shellsForged < 2)) {
        ctx.save();
        ctx.font = '700 11px "Chakra Petch", sans-serif';
        ctx.fillStyle = "rgba(255, 245, 215, 0.85)";
        ctx.textAlign = "center";
        ctx.fillText("Wolf-Rayet Star", wrX, wrY - 22);
        ctx.fillStyle = "rgba(160, 228, 255, 0.9)";
        ctx.fillText("O-Star", oX, oY - 16);
        ctx.restore();
      }
    }
  };

  // src/ui.ts
  var ObservatoryUI = class {
    handlers;
    isCoarsePointer;
    // Cached DOM refs
    titleScreen = document.getElementById("title-screen");
    titleBestRecord = document.getElementById("title-best-record");
    uiRoot = document.getElementById("ui-root");
    hudShells = document.getElementById("hud-shells");
    hudYear = document.getElementById("hud-year");
    hudPhase = document.getElementById("hud-phase");
    hudProxFill = document.getElementById("hud-prox-fill");
    btnMute = document.getElementById("btn-mute");
    speedButtons = Array.from(document.querySelectorAll(".speed-btn"));
    forgeBtn = document.getElementById("forge-btn");
    forgeBtnLabel = document.getElementById("forge-btn-label");
    forgeBtnSub = document.getElementById("forge-btn-sub");
    telemetryPanel = document.getElementById("telemetry-panel");
    teleWrWind = document.getElementById("tele-wr-wind");
    teleOWind = document.getElementById("tele-o-wind");
    teleSep = document.getElementById("tele-sep");
    teleTemp = document.getElementById("tele-temp");
    teleDust = document.getElementById("tele-dust");
    btnFilter = document.getElementById("btn-filter");
    btnTelemetryToggle = document.getElementById("btn-telemetry-toggle");
    btnTracker = document.getElementById("btn-tracker");
    btnJwstReopen = document.getElementById("btn-jwst-reopen");
    toolsLockedHint = document.getElementById("tools-locked-hint");
    statusBanner = document.getElementById("status-banner");
    statusTimer = null;
    conceptPopup = document.getElementById("concept-popup");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    shownConcepts = /* @__PURE__ */ new Set();
    tutorialWizard = document.getElementById("tutorial-wizard");
    tutStepBadge = document.getElementById("tut-step-badge");
    tutTitle = document.getElementById("tut-title");
    tutBody = document.getElementById("tut-body");
    tutHint = document.getElementById("tut-hint");
    btnTutNext = document.getElementById("btn-tut-next");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    jwstModal = document.getElementById("jwst-modal");
    jwstScoreVal = document.getElementById("jwst-score-val");
    constructor(handlers) {
      this.handlers = handlers;
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.populateGlossary();
      this.bindEvents();
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const item of GLOSSARY_TERMS) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `
        <h3>${item.term}</h3>
        <p>${item.shortDef}</p>
        <div class="glossary-fact">${item.funFact}</div>
      `;
        this.glossaryList.appendChild(card);
      }
    }
    bindEvents() {
      document.getElementById("btn-start")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.handlers.onStart();
      });
      document.getElementById("btn-title-glossary")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.openGlossary();
      });
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.openGlossary();
      });
      document.getElementById("btn-glossary-close")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.closeGlossary();
      });
      this.glossaryModal.addEventListener("click", (e) => {
        if (e.target === this.glossaryModal) {
          this.closeGlossary();
        }
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.handlers.onToggleMute();
        this.updateMuteLabel(muted);
      });
      document.getElementById("btn-restart")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.shownConcepts.clear();
        this.hideConceptPopup();
        this.closeJwstModal();
        this.handlers.onRestart();
      });
      for (const btn of this.speedButtons) {
        btn.addEventListener("click", () => {
          this.handlers.onUiClick();
          const speed = Number(btn.dataset.speed ?? "1");
          this.handlers.onSetSpeed(speed);
        });
      }
      const startHold = (e) => {
        e.preventDefault();
        this.forgeBtn.classList.add("holding");
        this.handlers.onForgeHoldChange(true);
      };
      const endHold = () => {
        this.forgeBtn.classList.remove("holding");
        this.handlers.onForgeHoldChange(false);
      };
      this.forgeBtn.addEventListener("pointerdown", startHold);
      window.addEventListener("pointerup", endHold);
      window.addEventListener("pointercancel", endHold);
      this.btnFilter.addEventListener("click", () => {
        this.handlers.onUiClick();
        const next = this.handlers.onCycleFilter();
        this.btnFilter.textContent = FILTER_LABELS[next];
      });
      this.btnTelemetryToggle.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.handlers.onToggleTelemetry();
      });
      this.btnTracker.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.handlers.onToggleTracker();
      });
      this.btnJwstReopen.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.jwstModal.classList.remove("hidden");
      });
      document.getElementById("btn-concept-close")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.hideConceptPopup();
      });
      document.getElementById("btn-concept-more")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.hideConceptPopup();
        this.openGlossary();
      });
      this.btnTutNext.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.handlers.onTutorialNext();
      });
      document.getElementById("btn-tut-skip")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.handlers.onTutorialSkip();
      });
      document.getElementById("btn-jwst-close")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.closeJwstModal();
        this.handlers.onEnterSandbox();
      });
      document.getElementById("btn-jwst-sandbox")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.closeJwstModal();
        this.handlers.onEnterSandbox();
      });
      document.getElementById("btn-jwst-restart")?.addEventListener("click", () => {
        this.handlers.onUiClick();
        this.shownConcepts.clear();
        this.closeJwstModal();
        this.handlers.onRestart();
      });
    }
    setSavedRecord(saved) {
      if (saved.bestShells > 0) {
        this.titleBestRecord.innerHTML = `<strong>Best:</strong> ${saved.bestShells} / ${TARGET_SHELLS} Shells`;
      } else {
        this.titleBestRecord.innerHTML = "<strong>JWST MIRI</strong> Science Sim";
      }
    }
    updateMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
      this.btnMute.classList.toggle("active", !muted);
    }
    openGlossary() {
      this.glossaryModal.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
    }
    showJwstModal(avgQuality) {
      this.jwstScoreVal.textContent = `${avgQuality}%`;
      this.jwstModal.classList.remove("hidden");
    }
    closeJwstModal() {
      this.jwstModal.classList.add("hidden");
    }
    showBanner(message, durationMs = 2600) {
      this.statusBanner.textContent = message;
      this.statusBanner.classList.remove("hidden");
      if (this.statusTimer !== null) {
        window.clearTimeout(this.statusTimer);
      }
      this.statusTimer = window.setTimeout(() => {
        this.statusBanner.classList.add("hidden");
        this.statusTimer = null;
      }, durationMs);
    }
    triggerConceptPopup(termId, tutorialActive) {
      if (tutorialActive || this.shownConcepts.has(termId)) return;
      const term = getGlossaryTerm(termId);
      if (!term) return;
      this.shownConcepts.add(termId);
      this.conceptTitle.textContent = term.term;
      this.conceptBody.textContent = `${term.shortDef} ${term.funFact}`;
      this.conceptPopup.classList.remove("hidden");
    }
    hideConceptPopup() {
      this.conceptPopup.classList.add("hidden");
    }
    sync(sim, snap) {
      const isTitle = snap.screen === "title";
      this.titleScreen.classList.toggle("hidden", !isTitle);
      this.uiRoot.classList.toggle("hidden", isTitle);
      if (isTitle) {
        this.tutorialWizard.classList.add("hidden");
        return;
      }
      const shellText = snap.sandboxMode ? `${snap.shellsForged} (Sandbox)` : `${snap.shellsForged} / ${snap.targetShells}`;
      this.hudShells.textContent = shellText;
      this.hudYear.textContent = `Yr ${snap.orbitalYear.toFixed(1)}`;
      this.hudPhase.textContent = snap.phaseLabel;
      this.hudPhase.classList.toggle("highlight", snap.inPeriastronWindow);
      this.hudProxFill.style.width = `${Math.round(snap.periastronProximity * 100)}%`;
      for (const btn of this.speedButtons) {
        const spd = Number(btn.dataset.speed ?? "1");
        btn.classList.toggle("active", snap.speedMultiplier === spd);
      }
      const canForge = snap.inPeriastronWindow && !snap.forgedThisOrbit;
      this.forgeBtn.classList.toggle("in-window", canForge);
      if (canForge) {
        const pct = Math.round(snap.shockCharge * 100);
        this.forgeBtnLabel.textContent = pct > 0 ? `FOCUSING SHOCK ${pct}%` : "FORGE DUST SHELL!";
        this.forgeBtnSub.textContent = this.isCoarsePointer ? "Press & Hold Now!" : "Hold SPACE or Hold Button";
      } else if (snap.forgedThisOrbit && snap.inPeriastronWindow) {
        this.forgeBtnLabel.textContent = "SHELL IGNITED!";
        this.forgeBtnSub.textContent = "Carbon dust expanding outward";
      } else {
        this.forgeBtnLabel.textContent = "WAIT FOR PERIASTRON";
        this.forgeBtnSub.textContent = this.isCoarsePointer ? "Tap Speed 2x / 4x to Fast-Forward" : "Hold SPACE inside Golden Arc";
      }
      this.btnFilter.classList.toggle("hidden", !snap.unlockedTools.filter);
      this.btnFilter.textContent = FILTER_LABELS[snap.filter];
      this.btnTelemetryToggle.classList.toggle("hidden", !snap.unlockedTools.telemetry);
      this.btnTelemetryToggle.classList.toggle("active", snap.telemetryEnabled);
      this.telemetryPanel.classList.toggle("hidden", !snap.unlockedTools.telemetry || !snap.telemetryEnabled);
      this.telemetryPanel.classList.toggle("mobile-open", snap.unlockedTools.telemetry && snap.telemetryEnabled);
      this.btnTracker.classList.toggle("hidden", !snap.unlockedTools.tracker);
      this.btnTracker.textContent = snap.trackerEnabled ? "Tracker: ON" : "Tracker: OFF";
      this.btnTracker.classList.toggle("active", snap.trackerEnabled);
      this.btnJwstReopen.classList.toggle("hidden", !snap.sandboxMode);
      if (!snap.unlockedTools.filter) {
        this.toolsLockedHint.textContent = `Filter unlocks at 3 shells`;
        this.toolsLockedHint.classList.remove("hidden");
      } else if (!snap.unlockedTools.telemetry) {
        this.toolsLockedHint.textContent = `Telemetry at 8 shells`;
        this.toolsLockedHint.classList.remove("hidden");
      } else if (!snap.unlockedTools.tracker) {
        this.toolsLockedHint.textContent = `Tracker at 13 shells`;
        this.toolsLockedHint.classList.remove("hidden");
      } else {
        this.toolsLockedHint.classList.add("hidden");
      }
      if (snap.unlockedTools.telemetry && snap.telemetryEnabled) {
        this.teleWrWind.textContent = `${snap.wrWindKms.toLocaleString()} km/s`;
        this.teleOWind.textContent = `${snap.oWindKms.toLocaleString()} km/s`;
        this.teleSep.textContent = `${snap.separationAU.toFixed(1)} AU`;
        this.teleTemp.textContent = `${snap.shockTempMK} MK`;
        this.teleDust.textContent = `${snap.dustSpeedKms.toLocaleString()} km/s`;
      }
      if (sim.tutorialActive && sim.tutorialStep < TUTORIAL_STEPS.length) {
        const step = TUTORIAL_STEPS[sim.tutorialStep];
        this.tutorialWizard.classList.remove("hidden");
        this.tutStepBadge.textContent = `STEP ${sim.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
        this.tutTitle.textContent = step.title;
        this.tutBody.textContent = step.body;
        this.tutHint.textContent = step.hint;
        if (step.requiresForge) {
          this.btnTutNext.classList.add("hidden");
        } else {
          this.btnTutNext.classList.remove("hidden");
          this.btnTutNext.textContent = sim.tutorialStep === TUTORIAL_STEPS.length - 1 ? "Start Observing!" : "Next";
        }
      } else {
        this.tutorialWizard.classList.add("hidden");
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "cosmic_dust_pinwheel_progress";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestShells: 0,
    totalShellsEver: 0,
    completedJWST: false,
    tutorialDone: false
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {
      });
    }
    const canvas = document.getElementById("sim-canvas");
    if (!canvas) throw new Error("Missing #sim-canvas");
    const renderer = new ObservatoryRenderer(canvas);
    const audio = new ObservatoryAudio();
    let savedProgress = { ...DEFAULT_SAVE };
    let spaceHeld = false;
    let pointerCanvasHeld = false;
    let buttonHeld = false;
    let gamepadHeld = false;
    const updateHoldState = () => {
      sim.setHolding(spaceHeld || pointerCanvasHeld || buttonHeld || gamepadHeld);
    };
    const persistProgress = () => {
      savedProgress.bestShells = Math.max(savedProgress.bestShells, sim.shellsForged);
      void saveState(SAVE_KEY, savedProgress);
    };
    const sim = new BinarySimulation({
      onShellForged: (shellNumber, quality, isPerfect) => {
        audio.playShellForged(shellNumber, quality);
        if (navigator.vibrate) {
          navigator.vibrate(isPerfect ? [18, 25, 22] : 15);
        }
        savedProgress.totalShellsEver += 1;
        savedProgress.bestShells = Math.max(savedProgress.bestShells, shellNumber);
        if (sim.tutorialActive && sim.tutorialStep === 2) {
          sim.tutorialStep = 3;
          ui.showBanner("Carbon Dust Shell #1 Forged! Watch it expand!", 3e3);
        } else {
          const qualityTag = isPerfect ? "PERFECT ALIGNMENT!" : `${Math.round(quality * 100)}% Alignment`;
          ui.showBanner(`Shell #${shellNumber} Forged \u2014 ${qualityTag}`, 2300);
        }
        if (shellNumber === 2) {
          ui.triggerConceptPopup("dust-shell", sim.tutorialActive);
        } else if (shellNumber === 5) {
          ui.triggerConceptPopup("diffraction-spikes", sim.tutorialActive);
        } else if (shellNumber === 10) {
          ui.triggerConceptPopup("radiation-pressure", sim.tutorialActive);
        }
        persistProgress();
      },
      onToolUnlocked: (tool) => {
        audio.playToolUnlock();
        if (tool === "filter") {
          ui.showBanner("UNLOCKED: Infrared Wavelength Filter (Try MIRI vs Optical!)", 3600);
          ui.triggerConceptPopup("mid-infrared", sim.tutorialActive);
        } else if (tool === "telemetry") {
          ui.showBanner("UNLOCKED: Live Wind Telemetry & Shock Readout!", 3400);
          ui.triggerConceptPopup("shock-zone", sim.tutorialActive);
        } else if (tool === "tracker") {
          ui.showBanner("UNLOCKED: Dust Expansion Tracker (Cosmic Tree Rings!)", 3400);
        }
      },
      onMilestoneReached: () => {
        audio.playMilestoneFanfare();
        savedProgress.completedJWST = true;
        savedProgress.bestShells = Math.max(savedProgress.bestShells, TARGET_SHELLS);
        persistProgress();
        const snap = sim.getSnapshot();
        ui.showJwstModal(snap.avgQuality);
      },
      onPeriastronEntered: () => {
        if (sim.shellsForged === 0 && !sim.tutorialActive) {
          ui.triggerConceptPopup("periastron", false);
        }
      },
      onMissedWindow: () => {
        ui.showBanner("Periastron passed \u2014 hold inside the golden arc on the next orbit!", 2400);
      }
    });
    const ui = new ObservatoryUI({
      onStart: () => {
        audio.unlock();
        sim.startNewGame(!savedProgress.tutorialDone);
        ui.updateMuteLabel(audio.isMuted());
        ui.sync(sim, sim.getSnapshot());
      },
      onRestart: () => {
        audio.unlock();
        sim.startNewGame(false);
        ui.showBanner("New WR 140 Orbit Initialized", 1800);
        ui.sync(sim, sim.getSnapshot());
      },
      onToggleMute: () => {
        return audio.toggleMute();
      },
      onSetSpeed: (mult) => {
        audio.unlock();
        sim.setSpeed(mult);
      },
      onForgeHoldChange: (holding) => {
        audio.unlock();
        buttonHeld = holding;
        updateHoldState();
      },
      onCycleFilter: () => {
        const idx = FILTER_ORDER.indexOf(sim.filter);
        const next = FILTER_ORDER[(idx + 1) % FILTER_ORDER.length];
        sim.filter = next;
        return next;
      },
      onToggleTelemetry: () => {
        sim.telemetryEnabled = !sim.telemetryEnabled;
      },
      onToggleTracker: () => {
        sim.trackerEnabled = !sim.trackerEnabled;
      },
      onTutorialNext: () => {
        sim.tutorialStep += 1;
        if (sim.tutorialStep >= TUTORIAL_STEPS.length) {
          sim.tutorialActive = false;
          savedProgress.tutorialDone = true;
          persistProgress();
          ui.showBanner("Tutorial complete! Forge all 17 carbon dust shells!", 2800);
        }
      },
      onTutorialSkip: () => {
        sim.tutorialActive = false;
        savedProgress.tutorialDone = true;
        persistProgress();
      },
      onEnterSandbox: () => {
        sim.sandboxMode = true;
        sim.screen = "playing";
        sim.paused = false;
        if (sim.speedMultiplier === 0) sim.speedMultiplier = 1;
        ui.showBanner("Sandbox Mode Active \u2014 Keep forging & exploring JWST filters!", 3e3);
      },
      onUiClick: () => {
        audio.unlock();
        audio.playUiClick();
      }
    });
    void loadState(SAVE_KEY, DEFAULT_SAVE).then((loaded) => {
      if (loaded && typeof loaded === "object") {
        savedProgress = {
          ...DEFAULT_SAVE,
          ...loaded,
          bestShells: Number.isFinite(loaded.bestShells) ? loaded.bestShells : 0,
          totalShellsEver: Number.isFinite(loaded.totalShellsEver) ? loaded.totalShellsEver : 0
        };
        ui.setSavedRecord(savedProgress);
      }
    });
    registerAutoSave(() => ({ [SAVE_KEY]: savedProgress }), { intervalMs: 12e3 });
    canvas.addEventListener("pointerdown", (e) => {
      if (sim.screen !== "playing") return;
      e.preventDefault();
      audio.unlock();
      pointerCanvasHeld = true;
      updateHoldState();
    });
    window.addEventListener("pointerup", () => {
      if (pointerCanvasHeld) {
        pointerCanvasHeld = false;
        updateHoldState();
      }
    });
    window.addEventListener("pointercancel", () => {
      if (pointerCanvasHeld) {
        pointerCanvasHeld = false;
        updateHoldState();
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      if (e.code === "Space") {
        if (sim.screen === "playing") {
          e.preventDefault();
          audio.unlock();
          spaceHeld = true;
          updateHoldState();
        } else if (sim.screen === "title") {
          e.preventDefault();
          audio.unlock();
          sim.startNewGame(!savedProgress.tutorialDone);
          ui.updateMuteLabel(audio.isMuted());
        }
      } else if (sim.screen === "playing") {
        if (e.key === "1") sim.setSpeed(1);
        else if (e.key === "2") sim.setSpeed(2);
        else if (e.key === "3" || e.key === "4") sim.setSpeed(4);
        else if (e.key === "p" || e.key === "P") sim.setSpeed(sim.paused ? 1 : 0);
        else if (e.key === "g" || e.key === "G") ui.openGlossary();
        else if (e.key === "m" || e.key === "M") ui.updateMuteLabel(audio.toggleMute());
        else if (e.key === "Escape") ui.closeGlossary();
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        spaceHeld = false;
        updateHoldState();
      }
    });
    const onResize = () => renderer.resize();
    window.addEventListener("resize", onResize);
    const pollGamepad = () => {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      let anyPressed = false;
      for (const pad of pads) {
        if (!pad) continue;
        if (pad.buttons[0]?.pressed || pad.buttons[7]?.pressed) {
          anyPressed = true;
        }
      }
      if (anyPressed !== gamepadHeld) {
        gamepadHeld = anyPressed;
        updateHoldState();
      }
    };
    const gameHandle = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        renderer.render(sim);
        ui.sync(sim, sim.getSnapshot());
      },
      pause() {
        sim.setSpeed(0);
        ui.sync(sim, sim.getSnapshot());
      },
      resume() {
        sim.setSpeed(1);
        ui.sync(sim, sim.getSnapshot());
      },
      start() {
        sim.startNewGame(!savedProgress.tutorialDone);
        ui.sync(sim, sim.getSnapshot());
      },
      forgeNow() {
        sim.igniteCarbonDustShell();
        renderer.render(sim);
        ui.sync(sim, sim.getSnapshot());
      },
      setSpeed(mult) {
        sim.setSpeed(mult);
        ui.sync(sim, sim.getSnapshot());
      },
      setFilter(filter) {
        sim.filter = filter;
        renderer.render(sim);
        ui.sync(sim, sim.getSnapshot());
      },
      skipTutorial() {
        sim.tutorialActive = false;
        ui.sync(sim, sim.getSnapshot());
      },
      openGlossary() {
        ui.openGlossary();
      }
    };
    window.game = gameHandle;
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      pollGamepad();
      sim.step(dt);
      audio.updateContinuous(
        sim.periastronProximity,
        sim.shockCharge,
        sim.holdingShock,
        sim.screen === "playing" && !sim.paused
      );
      renderer.render(sim);
      ui.sync(sim, sim.getSnapshot());
      requestAnimationFrame(loop);
    };
    ui.updateMuteLabel(audio.isMuted());
    renderer.render(sim);
    ui.sync(sim, sim.getSnapshot());
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZWR1Y2F0aW9uLnRzIiwgIi4uL3NyYy9zaW0udHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgT2JzZXJ2YXRvcnlBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGluaXRpYWxpemVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIC8vIENvbnRpbnVvdXMgc3ViLWJhc3MgcGVyaWFzdHJvbiBwdWxzZSBub2Rlc1xuICBwcml2YXRlIHN1Yk9zYzogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdWJIYXJtb25pY09zYzogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdWJMZm86IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3ViTGZvR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdWJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENvbnRpbnVvdXMgc2hvY2sgY29tcHJlc3Npb24gaHVtIG5vZGVzXG4gIHByaXZhdGUgY2hhcmdlT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNoYXJnZUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjc4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb3NtaWNfZHVzdF9waW53aGVlbF9tdXRlZCcsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkKSB7XG4gICAgICB0aGlzLnVubG9jaygpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5tYW5hZ2VyLnVubG9jaygpLnRoZW4oKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmluaXRpYWxpemVkKSB7XG4gICAgICAgIHRoaXMuc2V0dXBTeW50aHMoKTtcbiAgICAgICAgdGhpcy5pbml0aWFsaXplZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICAgIHRoaXMuYmdtTG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgdm9pZCB0aGlzLm1hbmFnZXJcbiAgICAgICAgICAubG9hZCh7IGNvc21pY19hbWJpZW5jZTogJ2Fzc2V0cy9hdWRpby9jb3NtaWNfYW1iaWVuY2UubXAzJyB9KVxuICAgICAgICAgIC50aGVuKChyZXMpID0+IHtcbiAgICAgICAgICAgIGlmIChyZXMubG9hZGVkLmluY2x1ZGVzKCdjb3NtaWNfYW1iaWVuY2UnKSAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdjb3NtaWNfYW1iaWVuY2UnLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40OCwgZmFkZU1zOiAxMjAwIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgfSBlbHNlIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdjb3NtaWNfYW1iaWVuY2UnLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40OCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwU3ludGhzKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IHNmeE91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhPdXQpIHJldHVybjtcblxuICAgIC8vIERlZXAgc3ViLWJhc3MgcGVyaWFzdHJvbiBkcm9uZSArIHB1bHNlIExGT1xuICAgIGNvbnN0IHN1YkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHN1YkdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDAwMTtcblxuICAgIGNvbnN0IHN1YkZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBzdWJGaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBzdWJGaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMTQwO1xuXG4gICAgY29uc3Qgc3ViT3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBzdWJPc2MudHlwZSA9ICdzaW5lJztcbiAgICBzdWJPc2MuZnJlcXVlbmN5LnZhbHVlID0gNDI7XG5cbiAgICBjb25zdCBzdWJIYXJtb25pYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgc3ViSGFybW9uaWMudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgc3ViSGFybW9uaWMuZnJlcXVlbmN5LnZhbHVlID0gODQ7XG5cbiAgICBjb25zdCBoYXJtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgaGFybUdhaW4uZ2Fpbi52YWx1ZSA9IDAuMjI7XG5cbiAgICAvLyBMRk8gbW9kdWxhdGVzIHN1Yi1iYXNzIHB1bHNlIHRocm9iXG4gICAgY29uc3QgbGZvID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBsZm8udHlwZSA9ICdzaW5lJztcbiAgICBsZm8uZnJlcXVlbmN5LnZhbHVlID0gMS42O1xuICAgIGNvbnN0IGxmb0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGxmb0dhaW4uZ2Fpbi52YWx1ZSA9IDAuMDtcblxuICAgIHN1Yk9zYy5jb25uZWN0KHN1YkZpbHRlcik7XG4gICAgc3ViSGFybW9uaWMuY29ubmVjdChoYXJtR2Fpbik7XG4gICAgaGFybUdhaW4uY29ubmVjdChzdWJGaWx0ZXIpO1xuICAgIHN1YkZpbHRlci5jb25uZWN0KHN1YkdhaW4pO1xuICAgIHN1YkdhaW4uY29ubmVjdChzZnhPdXQpO1xuXG4gICAgbGZvLmNvbm5lY3QobGZvR2Fpbik7XG4gICAgbGZvR2Fpbi5jb25uZWN0KHN1YkdhaW4uZ2Fpbik7XG5cbiAgICBzdWJPc2Muc3RhcnQoKTtcbiAgICBzdWJIYXJtb25pYy5zdGFydCgpO1xuICAgIGxmby5zdGFydCgpO1xuXG4gICAgdGhpcy5zdWJPc2MgPSBzdWJPc2M7XG4gICAgdGhpcy5zdWJIYXJtb25pY09zYyA9IHN1Ykhhcm1vbmljO1xuICAgIHRoaXMuc3ViTGZvID0gbGZvO1xuICAgIHRoaXMuc3ViTGZvR2FpbiA9IGxmb0dhaW47XG4gICAgdGhpcy5zdWJHYWluID0gc3ViR2FpbjtcblxuICAgIC8vIFNob2NrIGNvbXByZXNzaW9uIGNoYXJnZSBodW1cbiAgICBjb25zdCBjaGFyZ2VPc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNoYXJnZU9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBjaGFyZ2VPc2MuZnJlcXVlbmN5LnZhbHVlID0gMTQ2LjgzOyAvLyBEM1xuICAgIGNvbnN0IGNoYXJnZUZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBjaGFyZ2VGaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgY2hhcmdlRmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDQyMDtcbiAgICBjaGFyZ2VGaWx0ZXIuUS52YWx1ZSA9IDMuMjtcbiAgICBjb25zdCBjaGFyZ2VHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBjaGFyZ2VHYWluLmdhaW4udmFsdWUgPSAwLjAwMDE7XG5cbiAgICBjaGFyZ2VPc2MuY29ubmVjdChjaGFyZ2VGaWx0ZXIpO1xuICAgIGNoYXJnZUZpbHRlci5jb25uZWN0KGNoYXJnZUdhaW4pO1xuICAgIGNoYXJnZUdhaW4uY29ubmVjdChzZnhPdXQpO1xuICAgIGNoYXJnZU9zYy5zdGFydCgpO1xuXG4gICAgdGhpcy5jaGFyZ2VPc2MgPSBjaGFyZ2VPc2M7XG4gICAgdGhpcy5jaGFyZ2VHYWluID0gY2hhcmdlR2FpbjtcbiAgfVxuXG4gIC8qKlxuICAgKiBVcGRhdGVzIGNvbnRpbnVvdXMgc3ViLWJhc3MgcGVyaWFzdHJvbiBwdWxzZSBhbmQgc2hvY2sgY29tcHJlc3Npb24gaHVtLlxuICAgKi9cbiAgcHVibGljIHVwZGF0ZUNvbnRpbnVvdXMoXG4gICAgcGVyaWFzdHJvblByb3hpbWl0eTogbnVtYmVyLFxuICAgIHNob2NrQ2hhcmdlOiBudW1iZXIsXG4gICAgaXNIb2xkaW5nOiBib29sZWFuLFxuICAgIGlzUGxheWluZzogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgaWYgKCFjdHggfHwgIXRoaXMuc3ViR2FpbiB8fCAhdGhpcy5zdWJPc2MgfHwgIXRoaXMuc3ViSGFybW9uaWNPc2MgfHwgIXRoaXMuc3ViTGZvIHx8ICF0aGlzLnN1Ykxmb0dhaW4pIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgcCA9IGlzUGxheWluZyA/IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHBlcmlhc3Ryb25Qcm94aW1pdHkpKSA6IDA7XG4gICAgLy8gRGVlcCBzdWItYmFzcyBzd2VsbHMgZHJhbWF0aWNhbGx5IGFzIHN0YXJzIGFwcHJvYWNoIHBlcmlhc3Ryb25cbiAgICBjb25zdCB0YXJnZXRTdWIgPSBpc1BsYXlpbmcgPyAwLjAyICsgTWF0aC5wb3cocCwgMi4yKSAqIDAuMjggOiAwLjAwMDE7XG4gICAgY29uc3QgYmFzZUZyZXEgPSAzNiArIHAgKiAyMjtcbiAgICBjb25zdCBwdWxzZVJhdGUgPSAxLjEgKyBwICogMy44O1xuXG4gICAgdGhpcy5zdWJHYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKHRhcmdldFN1Yiwgbm93LCAwLjA4KTtcbiAgICB0aGlzLnN1Yk9zYy5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGJhc2VGcmVxLCBub3csIDAuMDgpO1xuICAgIHRoaXMuc3ViSGFybW9uaWNPc2MuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShiYXNlRnJlcSAqIDIsIG5vdywgMC4wOCk7XG4gICAgdGhpcy5zdWJMZm8uZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShwdWxzZVJhdGUsIG5vdywgMC4xKTtcbiAgICB0aGlzLnN1Ykxmb0dhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoaXNQbGF5aW5nID8gTWF0aC5wb3cocCwgMikgKiAwLjA4IDogMCwgbm93LCAwLjEpO1xuXG4gICAgaWYgKHRoaXMuY2hhcmdlT3NjICYmIHRoaXMuY2hhcmdlR2Fpbikge1xuICAgICAgY29uc3QgYWN0aXZlQ2hhcmdlID0gaXNQbGF5aW5nICYmIGlzSG9sZGluZyAmJiBzaG9ja0NoYXJnZSA+IDAuMDE7XG4gICAgICBjb25zdCB0YXJnZXRDaGFyZ2VHYWluID0gYWN0aXZlQ2hhcmdlID8gMC4wNCArIHNob2NrQ2hhcmdlICogMC4xIDogMC4wMDAxO1xuICAgICAgY29uc3QgdGFyZ2V0Q2hhcmdlRnJlcSA9IDE0Ni44MyAqICgxICsgc2hvY2tDaGFyZ2UgKiAwLjc1KTtcbiAgICAgIHRoaXMuY2hhcmdlR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSh0YXJnZXRDaGFyZ2VHYWluLCBub3csIDAuMDQpO1xuICAgICAgdGhpcy5jaGFyZ2VPc2MuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSh0YXJnZXRDaGFyZ2VGcmVxLCBub3csIDAuMDQpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBTaGltbWVyaW5nIGNvc21pYyBjaGltZSArIGRlZXAgcmVzb25hbnQgYm9vbSB3aGVuIGEgY2FyYm9uIGR1c3Qgc2hlbGwgaXMgZm9yZ2VkLlxuICAgKi9cbiAgcHVibGljIHBsYXlTaGVsbEZvcmdlZChzaGVsbE51bWJlcjogbnVtYmVyLCBxdWFsaXR5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBjb25zdCBzZnhPdXQgPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4T3V0KSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyAxLiBEZWVwIHJlc29uYW50IHN1Yi1iYXNzIGltcGFjdFxuICAgIGNvbnN0IGJvb20gPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGJvb21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBib29tLnR5cGUgPSAnc2luZSc7XG4gICAgYm9vbS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTIsIG5vdyk7XG4gICAgYm9vbS5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgzNCwgbm93ICsgMC42NSk7XG4gICAgYm9vbUdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjMyLCBub3cpO1xuICAgIGJvb21HYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuNzUpO1xuICAgIGJvb20uY29ubmVjdChib29tR2Fpbik7XG4gICAgYm9vbUdhaW4uY29ubmVjdChzZnhPdXQpO1xuICAgIGJvb20uc3RhcnQobm93KTtcbiAgICBib29tLnN0b3Aobm93ICsgMC43OCk7XG5cbiAgICAvLyAyLiBTaGltbWVyaW5nIGhhcm1vbmljIEQtbWlub3I5IGNoaW1lIGFzY2VuZGluZyBnZW50bHkgd2l0aCBzaGVsbCBjb3VudFxuICAgIGNvbnN0IHBlbnRhdG9uaWNIeiA9IFsyOTMuNjYsIDM0OS4yMywgNDQwLjAsIDUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDg4MC4wXTtcbiAgICBjb25zdCBiYXNlSWR4ID0gTWF0aC5taW4ocGVudGF0b25pY0h6Lmxlbmd0aCAtIDMsIE1hdGguZmxvb3IoKHNoZWxsTnVtYmVyIC0gMSkgLyAzKSk7XG4gICAgY29uc3QgY2hvcmQgPSBbXG4gICAgICBwZW50YXRvbmljSHpbYmFzZUlkeF0sXG4gICAgICBwZW50YXRvbmljSHpbYmFzZUlkeCArIDFdLFxuICAgICAgcGVudGF0b25pY0h6W2Jhc2VJZHggKyAyXSxcbiAgICAgIHBlbnRhdG9uaWNIeltiYXNlSWR4XSAqIDIsXG4gICAgXTtcbiAgICBpZiAocXVhbGl0eSA+PSAwLjg1KSB7XG4gICAgICBjaG9yZC5wdXNoKHBlbnRhdG9uaWNIeltiYXNlSWR4ICsgMl0gKiAyKTtcbiAgICB9XG5cbiAgICBjaG9yZC5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCBzdGFydCA9IG5vdyArIGkgKiAwLjA1NTtcbiAgICAgIG9zYy50eXBlID0gaSAlIDIgPT09IDAgPyAnc2luZScgOiAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMSAvICgxICsgaSAqIDAuMiksIHN0YXJ0ICsgMC4wMjUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCArIDEuMzUpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qoc2Z4T3V0KTtcbiAgICAgIG9zYy5zdGFydChzdGFydCk7XG4gICAgICBvc2Muc3RvcChzdGFydCArIDEuNCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRvb2xVbmxvY2soKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4T3V0ID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeE91dCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNTU0LjM3LCA2NTkuMjUsIDg4MF07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA3O1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTEsIHQgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgdCArIDAuOSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChzZnhPdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuOTUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlNaWxlc3RvbmVGYW5mYXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IHNmeE91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhPdXQpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFsyOTMuNjYsIDM2OS45OSwgNDQwLjAsIDU4Ny4zMywgNzM5Ljk5LCA4ODAuMCwgMTE3NC42Nl07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA5O1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMiwgdCArIDAuMDQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCB0ICsgMi4yKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KHNmeE91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMi4zKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1hbmFnZXIuY29udGV4dDtcbiAgICBjb25zdCBzZnhPdXQgPSB0aGlzLm1hbmFnZXIuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4T3V0KSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDY0MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMzgwLCBub3cgKyAwLjA1NSk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDgsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjA2KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qoc2Z4T3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA2NSk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHbG9zc2FyeVRlcm0sIFR1dG9yaWFsU3RlcCwgV2F2ZWxlbmd0aEZpbHRlciB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVEFSR0VUX1NIRUxMUyA9IDE3O1xuZXhwb3J0IGNvbnN0IE9SQklUQUxfUEVSSU9EX1lFQVJTID0gNy45MztcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAnd2VsY29tZScsXG4gICAgdGl0bGU6ICdXZWxjb21lIHRvIFdSIDE0MCEnLFxuICAgIGJvZHk6XG4gICAgICAnQXQgdGhlIGNlbnRlciBnbG93cyBhIG1hc3NpdmUgV29sZi1SYXlldCBzdGFyIGJsYXN0aW5nIGZpZXJjZSAzLDAwMCBrbS9zIGNhcmJvbi1yaWNoIHdpbmRzLiBJdHMgYnJpZ2h0IE8tdHlwZSBjb21wYW5pb24gbG9vcHMgYXJvdW5kIGl0IG9uIGEgc3RyZXRjaGVkIDgteWVhciBlbGxpcHRpY2FsIG9yYml0LicsXG4gICAgaGludDogJ1dhdGNoIHRoZSBjb21wYW5pb24gc3RhciB0cmFjZSBpdHMgZWxsaXB0aWNhbCBvcmJpdC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwZXJpYXN0cm9uJyxcbiAgICB0aXRsZTogJ1RoZSBHb2xkZW4gUGVyaWFzdHJvbiBBcmMnLFxuICAgIGJvZHk6XG4gICAgICAnT25jZSBldmVyeSA4IHllYXJzLCB0aGUgY29tcGFuaW9uIHN3aW5ncyBjbG9zZSB0byB0aGUgV29sZi1SYXlldCBzdGFyIGF0IFBlcmlhc3Ryb24gKGNsb3Nlc3QgYXBwcm9hY2gpLiBPbmx5IGluc2lkZSB0aGUgZ2xvd2luZyBnb2xkZW4gYXJjIGFyZSB0aGUgdHdvIHN0ZWxsYXIgd2luZHMgZGVuc2UgZW5vdWdoIHRvIHNsYW0gdG9nZXRoZXIgYW5kIGZvcmdlIGNhcmJvbiBkdXN0IScsXG4gICAgaGludDogJ0tlZXAgYW4gZXllIG9uIHRoZSBQZXJpYXN0cm9uIFByb3hpbWl0eSBiYXIgYXQgdGhlIHRvcC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmb3JnZScsXG4gICAgdGl0bGU6ICdIYW5kcy1PbjogRm9yZ2UgWW91ciBGaXJzdCBTaGVsbCEnLFxuICAgIGJvZHk6XG4gICAgICAnV2hlbiB0aGUgY29tcGFuaW9uIHN0YXIgZW50ZXJzIHRoZSBnbG93aW5nIGdvbGRlbiBQZXJpYXN0cm9uIEFyYywgUFJFU1MgJiBIT0xEIFNQQUNFIChvciBob2xkIHRoZSBnb2xkZW4gYnV0dG9uIC8gc2NyZWVuKSB0byBmb2N1cyB0aGUgQ29sbGlkaW5nLVdpbmQgU2hvY2sgWm9uZSB1bnRpbCBpdCBpZ25pdGVzIHlvdXIgZmlyc3QgY2FyYm9uIGR1c3Qgc2hlbGwhJyxcbiAgICBoaW50OiAnVHJ5IGl0IG5vdyBcdTIwMTQgZm9yZ2UgMSBjYXJib24gZHVzdCBzaGVsbCB0byBjb250aW51ZSEnLFxuICAgIHJlcXVpcmVzRm9yZ2U6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dvYWwnLFxuICAgIHRpdGxlOiAnRm9yZ2UgQWxsIDE3IENvbmNlbnRyaWMgU2hlbGxzJyxcbiAgICBib2R5OlxuICAgICAgJ0F3ZXNvbWUgd29yayEgRWFjaCBzaGVsbCBleHBhbmRzIG91dHdhcmQgZm9yZXZlciBsaWtlIGEgY29zbWljIHRyZWUgcmluZy4gVXNlIHRoZSAxeCAvIDJ4IC8gNHggc3BlZWQgYnV0dG9ucyBiZWxvdyB0byB0aW1lLWxhcHNlIG9yYml0cywgdW5sb2NrIHJlYWwgYXN0cm9waHlzaWNzIHRvb2xzIGF0IDMsIDgsIGFuZCAxMyBzaGVsbHMsIGFuZCByZWFjaCAxNyBzaGVsbHMgdG8gY29tcGFyZSB3aXRoIHRoZSByZWFsIFdlYmIgVGVsZXNjb3BlIGltYWdlIScsXG4gICAgaGludDogJ1lvdSBjYW4gb3BlbiB0aGUgR2xvc3NhcnkgYW55dGltZSBmb3IgcGxhaW4tRW5nbGlzaCBkZWZpbml0aW9ucy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX1RFUk1TOiBHbG9zc2FyeVRlcm1bXSA9IFtcbiAge1xuICAgIGlkOiAnd29sZi1yYXlldCcsXG4gICAgdGVybTogJ1dvbGYtUmF5ZXQgU3RhcicsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQSByYXJlLCBzdXBlci1ob3QgbWFzc2l2ZSBzdGFyIG5lYXIgdGhlIGVuZCBvZiBpdHMgbGlmZSB0aGF0IGhhcyBibG93biBvZmYgaXRzIG91dGVyIGh5ZHJvZ2VuIGxheWVyLCBleHBvc2luZyBhIGJsaXN0ZXJpbmcgY29yZSB0aGF0IGJsYXN0cyBjYXJib24tcmljaCBzdGVsbGFyIHdpbmRzIGF0IG92ZXIgMywwMDAga20vcy4nLFxuICAgIGZ1bkZhY3Q6ICdXUiAxNDAgaXMgYWJvdXQgMTAgdGltZXMgaGVhdmllciB0aGFuIG91ciBTdW4gYW5kIGh1bmRyZWRzIG9mIHRob3VzYW5kcyBvZiB0aW1lcyBicmlnaHRlciEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdvLXN0YXInLFxuICAgIHRlcm06ICdPLVR5cGUgQ29tcGFuaW9uIFN0YXInLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0Egc2NvcmNoaW5nIGJsdWUtd2hpdGUgZ2lhbnQgc3RhciBvcmJpdGluZyBhbG9uZ3NpZGUgdGhlIFdvbGYtUmF5ZXQgc3Rhci4gSXRzIG93biBwb3dlcmZ1bCAyLDIwMCBrbS9zIHN0ZWxsYXIgd2luZCBhY3RzIGxpa2UgYSBzaGllbGQgdGhhdCBzbGFtcyBpbnRvIHRoZSBXb2xmLVJheWV0IHdpbmQuJyxcbiAgICBmdW5GYWN0OiAnVG9nZXRoZXIsIFdSIDE0MFx1MjAxOXMgdHdvIHN0YXJzIHdlaWdoIHJvdWdobHkgNDAgdGltZXMgYXMgbXVjaCBhcyBvdXIgU3VuLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Blcmlhc3Ryb24nLFxuICAgIHRlcm06ICdQZXJpYXN0cm9uJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdUaGUgZXhhY3QgcG9pbnQgaW4gYW4gZWxsaXB0aWNhbCAob3ZhbC1zaGFwZWQpIG9yYml0IHdoZXJlIHR3byBzdGFycyBzd2luZyBjbG9zZXN0IHRvZ2V0aGVyXHUyMDE0anVzdCBsaWtlIHBlcmloZWxpb24gaXMgRWFydGhcdTIwMTlzIGNsb3Nlc3QgcG9pbnQgdG8gdGhlIFN1bi4nLFxuICAgIGZ1bkZhY3Q6ICdBdCBwZXJpYXN0cm9uLCBXUiAxNDBcdTIwMTlzIHR3byBzdGFycyBjb21lIG5lYXJseSBhcyBjbG9zZSBhcyBFYXJ0aCBpcyB0byB0aGUgU3VuICh+MS4zIEFVKSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaG9jay16b25lJyxcbiAgICB0ZXJtOiAnQ29sbGlkaW5nLVdpbmQgU2hvY2sgWm9uZScsXG4gICAgc2hvcnREZWY6XG4gICAgICAnVGhlIGdsb3dpbmcgYm93LXNoYXBlZCB3YWxsIHdoZXJlIHR3byBodXJyaWNhbmUtZm9yY2Ugc3RlbGxhciB3aW5kcyBzbWFzaCBoZWFkLW9uLiBUaGUgZXh0cmVtZSBjb21wcmVzc2lvbiBjb29scyBhbmQgc3F1ZWV6ZXMgY2FyYm9uIGdhcyBpbnRvIHNvbGlkIHNvb3QtbGlrZSBkdXN0IGdyYWlucy4nLFxuICAgIGZ1bkZhY3Q6ICdXaXRob3V0IHRoZSBjb21wYW5pb24gc3Rhclx1MjAxOXMgd2luZCBjb21wcmVzc2luZyB0aGUgZ2FzLCBjYXJib24gZHVzdCBjb3VsZCBuZXZlciBmb3JtIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2R1c3Qtc2hlbGwnLFxuICAgIHRlcm06ICdDYXJib24gRHVzdCBTaGVsbCcsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQSB2YXN0LCBnbG93aW5nIGdlb21ldHJpYyByaXBwbGUgb2YgbmV3bHkgZm9yZ2VkIGNhcmJvbiBkdXN0IHB1c2hlZCBvdXR3YXJkIGJ5IGludGVuc2Ugc3RhcmxpZ2h0LiBFYWNoIDgteWVhciBwYXNzIGFkZHMgYSBmcmVzaCBuZXN0ZWQgcmluZyBpbnNpZGUgdGhlIG9sZGVyIG9uZXMuJyxcbiAgICBmdW5GYWN0OiAnVGhpcyBjYXJib24gZHVzdCBldmVudHVhbGx5IGRyaWZ0cyBpbnRvIHNwYWNlIGFuZCBoZWxwcyBidWlsZCBuZXcgc3RhcnMgYW5kIHJvY2t5IHBsYW5ldHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlkLWluZnJhcmVkJyxcbiAgICB0ZXJtOiAnTWlkLUluZnJhcmVkIChNSVJJKScsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQSB0eXBlIG9mIGhlYXQgbGlnaHQgaW52aXNpYmxlIHRvIGh1bWFuIGV5ZXMuIFdhcm0gY2FyYm9uIGR1c3Qgc2hpbmVzIGJyaWxsaWFudGx5IGluIG1pZC1pbmZyYXJlZCwgd2hpY2ggaXMgaG93IHRoZSBKYW1lcyBXZWJiIFNwYWNlIFRlbGVzY29wZVx1MjAxOXMgTUlSSSBjYW1lcmEgc3BvdHRlZCBhbGwgMTcgcmluZ3MhJyxcbiAgICBmdW5GYWN0OiAnSW4gb3JkaW5hcnkgdmlzaWJsZSBsaWdodCwgV1IgMTQwXHUyMDE5cyBkdXN0IHJpbmdzIGFyZSBhbG1vc3QgY29tcGxldGVseSBpbnZpc2libGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGlmZnJhY3Rpb24tc3Bpa2VzJyxcbiAgICB0ZXJtOiAnSGV4YWdvbmFsIERpZmZyYWN0aW9uIFNwaWtlcycsXG4gICAgc2hvcnREZWY6XG4gICAgICAnVGhlIGNyaXNwIDYtcG9pbnRlZCBzdGFyYmVhbXMgcmFkaWF0aW5nIGZyb20gYnJpZ2h0IHN0YXJzIGluIEpXU1QgaW1hZ2VzLiBUaGV5IGFyZW5cdTIwMTl0IHBoeXNpY2FsIGJlYW1zXHUyMDE0dGhleSBhcmUgY3JlYXRlZCBieSBsaWdodCBiZW5kaW5nIGFyb3VuZCBXZWJiXHUyMDE5cyBoZXhhZ29uLXNoYXBlZCBtaXJyb3Igc2VnbWVudHMuJyxcbiAgICBmdW5GYWN0OiAnSHViYmxlXHUyMDE5cyA0LXN0cnV0IG1pcnJvciBjcmVhdGVzIDQgc3Bpa2VzOyBKV1NUXHUyMDE5cyBoZXhhZ29uYWwgbWlycm9yIGNyZWF0ZXMgNiBtYWpvciBzcGlrZXMhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmFkaWF0aW9uLXByZXNzdXJlJyxcbiAgICB0ZXJtOiAnUmFkaWF0aW9uIFByZXNzdXJlJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdMaWdodCBpdHNlbGYgY2FycmllcyBhIHRpbnkgcGh5c2ljYWwgcHVzaCEgQXJvdW5kIHVsdHJhLWJyaWdodCBXb2xmLVJheWV0IGJpbmFyaWVzLCBzdGFybGlnaHQgaXMgc28gaW50ZW5zZSB0aGF0IGl0IGFjY2VsZXJhdGVzIHRoZSBjYXJib24gZHVzdCBzaGVsbHMgdG8gfjIsNjAwIGttL3MgKG5lYXJseSAxJSB0aGUgc3BlZWQgb2YgbGlnaHQpLicsXG4gICAgZnVuRmFjdDogJ1dSIDE0MFx1MjAxOXMgMTcgZHVzdCBzaGVsbHMgc3BhbiBvdmVyIDcwLDAwMCB0aW1lcyB0aGUgZGlzdGFuY2UgZnJvbSBFYXJ0aCB0byB0aGUgU3VuIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgRklMVEVSX0xBQkVMUzogUmVjb3JkPFdhdmVsZW5ndGhGaWx0ZXIsIHN0cmluZz4gPSB7XG4gIG1pcmk6ICdGaWx0ZXI6IE1JUkkgR29sZCcsXG4gIG5pcmNhbTogJ0ZpbHRlcjogTklSQ2FtJyxcbiAgdGhlcm1hbDogJ0ZpbHRlcjogVGhlcm1hbCcsXG4gIG9wdGljYWw6ICdGaWx0ZXI6IE9wdGljYWwnLFxufTtcblxuZXhwb3J0IGNvbnN0IEZJTFRFUl9PUkRFUjogV2F2ZWxlbmd0aEZpbHRlcltdID0gWydtaXJpJywgJ25pcmNhbScsICd0aGVybWFsJywgJ29wdGljYWwnXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldEdsb3NzYXJ5VGVybShpZDogc3RyaW5nKTogR2xvc3NhcnlUZXJtIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIEdMT1NTQVJZX1RFUk1TLmZpbmQoKHQpID0+IHQuaWQgPT09IGlkKTtcbn1cbiIsICJpbXBvcnQgeyBPUkJJVEFMX1BFUklPRF9ZRUFSUywgVEFSR0VUX1NIRUxMUyB9IGZyb20gJy4vZWR1Y2F0aW9uJztcbmltcG9ydCB0eXBlIHsgRHVzdFNoZWxsLCBHYW1lU2NyZWVuLCBQYXJ0aWNsZSwgU2ltU25hcHNob3QsIFVubG9ja2VkVG9vbHMsIFdhdmVsZW5ndGhGaWx0ZXIgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1DYWxsYmFja3Mge1xuICBvblNoZWxsRm9yZ2VkPzogKHNoZWxsTnVtYmVyOiBudW1iZXIsIHF1YWxpdHk6IG51bWJlciwgaXNQZXJmZWN0OiBib29sZWFuKSA9PiB2b2lkO1xuICBvblRvb2xVbmxvY2tlZD86ICh0b29sOiAnZmlsdGVyJyB8ICd0ZWxlbWV0cnknIHwgJ3RyYWNrZXInKSA9PiB2b2lkO1xuICBvbk1pbGVzdG9uZVJlYWNoZWQ/OiAoKSA9PiB2b2lkO1xuICBvblBlcmlhc3Ryb25FbnRlcmVkPzogKCkgPT4gdm9pZDtcbiAgb25NaXNzZWRXaW5kb3c/OiAoKSA9PiB2b2lkO1xufVxuXG5jb25zdCBNQVhfUEFSVElDTEVTID0gMjgwO1xuY29uc3QgT1JCSVRfUkVBTF9TRUNPTkRTXzFYID0gMTEuMDsgLy8gMSBmdWxsIDcuOTMteWVhciBvcmJpdCB0YWtlcyAxMXMgYXQgMXggc3BlZWRcbmNvbnN0IEVDQ0VOVFJJQ0lUWSA9IDAuNzI7XG5jb25zdCBTRU1JX01BSk9SX0FYSVMgPSAwLjIzOyAvLyBub3JtYWxpemVkIHdvcmxkIHVuaXRzICgxLjAgPSBoYWxmIG1pbiB2aWV3cG9ydCBkaW0pXG5jb25zdCBPUkJJVF9USUxUX1JBRCA9IC0wLjM2OyAvLyBzdWJ0bGUgYXN0cm9ub21pY2FsIHRpbHRcbmNvbnN0IFBFUklBU1RST05fV0lORE9XX1JBRCA9IDAuOTU7IC8vIGdlbmVyb3VzIGNsb3NlLXBhc3MgdHJ1ZSBhbm9tYWx5IHdpbmRvd1xuXG5leHBvcnQgY2xhc3MgQmluYXJ5U2ltdWxhdGlvbiB7XG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgc2hlbGxzOiBEdXN0U2hlbGxbXSA9IFtdO1xuICBwdWJsaWMgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG5cbiAgLy8gT3JiaXRhbCBzdGF0ZVxuICBwdWJsaWMgbWVhbkFub21hbHkgPSAtMS4yOyAvLyByYWRpYW5zLCAwID0gcGVyaWFzdHJvblxuICBwdWJsaWMgdHJ1ZUFub21hbHkgPSAtMS4yO1xuICBwdWJsaWMgZWNjZW50cmljQW5vbWFseSA9IC0xLjI7XG4gIHB1YmxpYyBvcmJpdGFsWWVhciA9IDA7XG4gIHB1YmxpYyBvcmJpdENvdW50ID0gMDtcbiAgcHVibGljIHNwZWVkTXVsdGlwbGllciA9IDE7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcblxuICAvLyBTdGFyIHBvc2l0aW9ucyBpbiBub3JtYWxpemVkIHdvcmxkIGNvb3JkaW5hdGVzIChvcmlnaW4gPSBzeXN0ZW0gYmFyeWNlbnRlciAvIFdSIGZvY3VzKVxuICBwdWJsaWMgd3JYID0gMDtcbiAgcHVibGljIHdyWSA9IDA7XG4gIHB1YmxpYyBvWCA9IDAuMjtcbiAgcHVibGljIG9ZID0gMDtcbiAgcHVibGljIHNob2NrWCA9IDAuMDg7XG4gIHB1YmxpYyBzaG9ja1kgPSAwO1xuICBwdWJsaWMgc3RhckFuZ2xlID0gMDtcblxuICAvLyBQZXJpYXN0cm9uICYgc2hvY2stem9uZSBnYW1lcGxheSBzdGF0ZVxuICBwdWJsaWMgcGVyaWFzdHJvblByb3hpbWl0eSA9IDA7XG4gIHB1YmxpYyBpblBlcmlhc3Ryb25XaW5kb3cgPSBmYWxzZTtcbiAgcHVibGljIHdhc0luV2luZG93ID0gZmFsc2U7XG4gIHB1YmxpYyBzaG9ja0NoYXJnZSA9IDA7XG4gIHB1YmxpYyBob2xkaW5nU2hvY2sgPSBmYWxzZTtcbiAgcHVibGljIGZvcmdlZFRoaXNPcmJpdCA9IGZhbHNlO1xuICBwdWJsaWMgcGVyaWFzdHJvbkZsYXNoID0gMDtcblxuICAvLyBQcm9ncmVzc2lvbiAmIHRvb2xzXG4gIHB1YmxpYyBzaGVsbHNGb3JnZWQgPSAwO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgcXVhbGl0eVN1bSA9IDA7XG4gIHB1YmxpYyBmaWx0ZXI6IFdhdmVsZW5ndGhGaWx0ZXIgPSAnbWlyaSc7XG4gIHB1YmxpYyB0cmFja2VyRW5hYmxlZCA9IGZhbHNlO1xuICBwdWJsaWMgdGVsZW1ldHJ5RW5hYmxlZCA9IGZhbHNlO1xuICBwdWJsaWMgc2FuZGJveE1vZGUgPSBmYWxzZTtcbiAgcHVibGljIHVubG9ja2VkVG9vbHM6IFVubG9ja2VkVG9vbHMgPSB7XG4gICAgZmlsdGVyOiBmYWxzZSxcbiAgICB0ZWxlbWV0cnk6IGZhbHNlLFxuICAgIHRyYWNrZXI6IGZhbHNlLFxuICB9O1xuXG4gIC8vIFR1dG9yaWFsIHN0YXRlXG4gIHB1YmxpYyB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwdWJsaWMgdHV0b3JpYWxTdGVwID0gMDtcblxuICAvLyBUZWxlbWV0cnkgcmVhZG91dHNcbiAgcHVibGljIHNlcGFyYXRpb25BVSA9IDE0LjA7XG4gIHB1YmxpYyBzaG9ja1RlbXBNSyA9IDM1O1xuICBwdWJsaWMgd3JXaW5kS21zID0gMzAwMDtcbiAgcHVibGljIG9XaW5kS21zID0gMjIwMDtcbiAgcHVibGljIGR1c3RTcGVlZEttcyA9IDI2MDA7XG5cbiAgLy8gVmlzdWFsIHRpbWVyc1xuICBwdWJsaWMgZWxhcHNlZFNlYyA9IDA7XG4gIHByaXZhdGUgd2luZEVtaXRBY2N1bSA9IDA7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW1DYWxsYmFja3M7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBTaW1DYWxsYmFja3MgPSB7fSkge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTUFYX1BBUlRJQ0xFUzsgaSsrKSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgICAgeDogMCxcbiAgICAgICAgeTogMCxcbiAgICAgICAgdng6IDAsXG4gICAgICAgIHZ5OiAwLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAxLFxuICAgICAgICBzaXplOiAyLFxuICAgICAgICBodWVTaGlmdDogMCxcbiAgICAgICAga2luZDogJ2R1c3QnLFxuICAgICAgfSk7XG4gICAgfVxuICAgIHRoaXMuc2V0dXBUaXRsZUF0dHJhY3RNb2RlKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0dXBUaXRsZUF0dHJhY3RNb2RlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnNoZWxscyA9IFtdO1xuICAgIHRoaXMuc2hlbGxzRm9yZ2VkID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnF1YWxpdHlTdW0gPSAwO1xuICAgIHRoaXMuc3BlZWRNdWx0aXBsaWVyID0gMTtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuaG9sZGluZ1Nob2NrID0gZmFsc2U7XG4gICAgdGhpcy5zaG9ja0NoYXJnZSA9IDA7XG4gICAgdGhpcy5mb3JnZWRUaGlzT3JiaXQgPSBmYWxzZTtcbiAgICB0aGlzLm1lYW5Bbm9tYWx5ID0gLTEuNDtcbiAgICB0aGlzLm9yYml0YWxZZWFyID0gMDtcbiAgICB0aGlzLm9yYml0Q291bnQgPSAwO1xuXG4gICAgLy8gU2VlZCA3IGdvcmdlb3VzIG5lc3RlZCBnb2xkZW4gc2hlbGxzIGZvciB0aGUgbGl2ZSB0aXRsZSBiYWNrZHJvcFxuICAgIGZvciAobGV0IGkgPSAxOyBpIDw9IDc7IGkrKykge1xuICAgICAgdGhpcy5zaGVsbHMucHVzaCh7XG4gICAgICAgIGlkOiBpLFxuICAgICAgICByYWRpdXM6IDAuMTQgKyBpICogMC4xMDUsXG4gICAgICAgIGV4cGFuc2lvblJhdGU6IDAuMDExLFxuICAgICAgICBxdWFsaXR5OiAwLjk0LFxuICAgICAgICBhZ2VZZWFyczogaSAqIE9SQklUQUxfUEVSSU9EX1lFQVJTLFxuICAgICAgICBhbmdsZU9mZnNldDogKGkgJSAyID09PSAwID8gMSA6IC0xKSAqIDAuMDEyLFxuICAgICAgICBmbGFzaDogMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZU9yYml0R2VvbWV0cnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUod2l0aFR1dG9yaWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zaGVsbHMgPSBbXTtcbiAgICB0aGlzLnNoZWxsc0ZvcmdlZCA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5xdWFsaXR5U3VtID0gMDtcbiAgICB0aGlzLm9yYml0YWxZZWFyID0gMDtcbiAgICB0aGlzLm9yYml0Q291bnQgPSAwO1xuICAgIHRoaXMuc3BlZWRNdWx0aXBsaWVyID0gMTtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuaG9sZGluZ1Nob2NrID0gZmFsc2U7XG4gICAgdGhpcy5zaG9ja0NoYXJnZSA9IDA7XG4gICAgdGhpcy5mb3JnZWRUaGlzT3JiaXQgPSBmYWxzZTtcbiAgICB0aGlzLndhc0luV2luZG93ID0gZmFsc2U7XG4gICAgdGhpcy5wZXJpYXN0cm9uRmxhc2ggPSAwO1xuICAgIHRoaXMuc2FuZGJveE1vZGUgPSBmYWxzZTtcbiAgICB0aGlzLmZpbHRlciA9ICdtaXJpJztcbiAgICB0aGlzLnRyYWNrZXJFbmFibGVkID0gZmFsc2U7XG4gICAgdGhpcy50ZWxlbWV0cnlFbmFibGVkID0gZmFsc2U7XG4gICAgdGhpcy51bmxvY2tlZFRvb2xzID0geyBmaWx0ZXI6IGZhbHNlLCB0ZWxlbWV0cnk6IGZhbHNlLCB0cmFja2VyOiBmYWxzZSB9O1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSB3aXRoVHV0b3JpYWw7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuXG4gICAgLy8gUG9zaXRpb24gY29tcGFuaW9uIGFwcHJvYWNoaW5nIHBlcmlhc3Ryb24gc28gdGhlIGZpcnN0IHBhc3MgYXJyaXZlcyBxdWlja2x5XG4gICAgdGhpcy5tZWFuQW5vbWFseSA9IC0xLjM1O1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykgcC5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnVwZGF0ZU9yYml0R2VvbWV0cnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRIb2xkaW5nKGhvbGRpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB3YXNIb2xkaW5nID0gdGhpcy5ob2xkaW5nU2hvY2s7XG4gICAgdGhpcy5ob2xkaW5nU2hvY2sgPSBob2xkaW5nO1xuXG4gICAgLy8gSWYgcGxheWVyIHJlbGVhc2VzIGluc2lkZSB0aGUgd2luZG93IHdpdGggc3VmZmljaWVudCBjaGFyZ2UsIGlnbml0ZSFcbiAgICBpZiAod2FzSG9sZGluZyAmJiAhaG9sZGluZyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuaW5QZXJpYXN0cm9uV2luZG93ICYmICF0aGlzLmZvcmdlZFRoaXNPcmJpdCkge1xuICAgICAgaWYgKHRoaXMuc2hvY2tDaGFyZ2UgPj0gMC40OCkge1xuICAgICAgICB0aGlzLmlnbml0ZUNhcmJvbkR1c3RTaGVsbCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRTcGVlZChtdWx0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAobXVsdCA8PSAwKSB7XG4gICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB0aGlzLnNwZWVkTXVsdGlwbGllciA9IDA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB0aGlzLnNwZWVkTXVsdGlwbGllciA9IG11bHQ7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0LCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWRTZWMgKz0gY2xhbXBlZER0O1xuXG4gICAgaWYgKHRoaXMucGVyaWFzdHJvbkZsYXNoID4gMCkge1xuICAgICAgdGhpcy5wZXJpYXN0cm9uRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLnBlcmlhc3Ryb25GbGFzaCAtIGNsYW1wZWREdCAqIDEuNCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHBhcnRpY2xlcyBldmVuIHdoZW4gcGF1c2VkPyBObywgb25seSB3aGVuIG5vdCBwYXVzZWQgKG9yIHN1YnRsZSBmYWRlKVxuICAgIGNvbnN0IHNpbUR0ID0gdGhpcy5wYXVzZWQgPyAwIDogY2xhbXBlZER0O1xuXG4gICAgLy8gRHVyaW5nIHR1dG9yaWFsIHN0ZXBzIDAgYW5kIDEsIGtlZXAgdGhlIG9yYml0IGdlbnRseSBtb3Zpbmcgc2xvd2x5IHNvIHRoZSBwbGF5ZXIgc2VlcyBtb3Rpb25cbiAgICAvLyBEdXJpbmcgc3RlcCAyIChyZXF1aXJlc0ZvcmdlKSwgYWxsb3cgZnVsbCBpbnRlcmFjdGlvbiFcbiAgICBjb25zdCBlZmZlY3RpdmVTcGVlZCA9XG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJ1xuICAgICAgICA/IDAuNTVcbiAgICAgICAgOiB0aGlzLnBhdXNlZFxuICAgICAgICAgID8gMFxuICAgICAgICAgIDogdGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA8IDJcbiAgICAgICAgICAgID8gMC4zNVxuICAgICAgICAgICAgOiB0aGlzLnNwZWVkTXVsdGlwbGllcjtcblxuICAgIGlmIChlZmZlY3RpdmVTcGVlZCA+IDApIHtcbiAgICAgIGNvbnN0IG9yYml0QWR2YW5jZSA9IChzaW1EdCAqIGVmZmVjdGl2ZVNwZWVkICogTWF0aC5QSSAqIDIpIC8gT1JCSVRfUkVBTF9TRUNPTkRTXzFYO1xuICAgICAgY29uc3QgcHJldk1lYW4gPSB0aGlzLm1lYW5Bbm9tYWx5O1xuICAgICAgdGhpcy5tZWFuQW5vbWFseSArPSBvcmJpdEFkdmFuY2U7XG5cbiAgICAgIGlmICh0aGlzLm1lYW5Bbm9tYWx5ID4gTWF0aC5QSSkge1xuICAgICAgICB0aGlzLm1lYW5Bbm9tYWx5IC09IE1hdGguUEkgKiAyO1xuICAgICAgICB0aGlzLm9yYml0Q291bnQgKz0gMTtcbiAgICAgICAgdGhpcy5mb3JnZWRUaGlzT3JiaXQgPSBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gVHJhY2sgY29udGludW91cyBvcmJpdGFsIHllYXJzXG4gICAgICBjb25zdCB5ZWFyc0RlbHRhID0gKG9yYml0QWR2YW5jZSAvIChNYXRoLlBJICogMikpICogT1JCSVRBTF9QRVJJT0RfWUVBUlM7XG4gICAgICB0aGlzLm9yYml0YWxZZWFyICs9IHllYXJzRGVsdGE7XG5cbiAgICAgIC8vIEluIHRpdGxlIGF0dHJhY3QgbW9kZSwgYXV0by1mb3JnZSBhIHN1YnRsZSBkZWNvcmF0aXZlIHNoZWxsIHdoZW4gY3Jvc3NpbmcgcGVyaWFzdHJvblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIHByZXZNZWFuIDwgMCAmJiB0aGlzLm1lYW5Bbm9tYWx5ID49IDApIHtcbiAgICAgICAgdGhpcy5zcGF3blRpdGxlU2hlbGwoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZU9yYml0R2VvbWV0cnkoKTtcblxuICAgIC8vIEdhbWVwbGF5IHNob2NrLXpvbmUgdGltaW5nIGxvZ2ljXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB7XG4gICAgICBpZiAodGhpcy5pblBlcmlhc3Ryb25XaW5kb3cgJiYgIXRoaXMud2FzSW5XaW5kb3cpIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QZXJpYXN0cm9uRW50ZXJlZD8uKCk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmluUGVyaWFzdHJvbldpbmRvdyAmJiAhdGhpcy5mb3JnZWRUaGlzT3JiaXQpIHtcbiAgICAgICAgLy8gRW1pdCBnb2xkZW4gaW5mcmFyZWQgcGFydGljbGVzIGFsb25nIHRoZSBvcmJpdGFsIGFyYyBkdXJpbmcgY2xvc2UgcGFzc1xuICAgICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNTUpIHtcbiAgICAgICAgICB0aGlzLmVtaXRTaG9ja0FyY1BhcnRpY2xlKGZhbHNlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aGlzLmhvbGRpbmdTaG9jaykge1xuICAgICAgICAgIC8vIENoYXJnZSBmYXN0ZXIgYXQgaGlnaGVyIHRpbWUtbGFwc2Ugc3BlZWRzIHNvIDJ4LzR4IGZlZWxzIGNyaXNwIGFuZCByZXNwb25zaXZlXG4gICAgICAgICAgY29uc3QgY2hhcmdlUmF0ZSA9IDEuMjggKiBNYXRoLm1heCgxLCB0aGlzLnNwZWVkTXVsdGlwbGllciAqIDAuNjUpO1xuICAgICAgICAgIHRoaXMuc2hvY2tDaGFyZ2UgPSBNYXRoLm1pbigxLCB0aGlzLnNob2NrQ2hhcmdlICsgY2xhbXBlZER0ICogY2hhcmdlUmF0ZSk7XG4gICAgICAgICAgLy8gSW50ZW5zZSBnb2xkZW4gc3BhcmtzIHdoaWxlIGZvY3VzaW5nIHNob2NrXG4gICAgICAgICAgdGhpcy5lbWl0U2hvY2tBcmNQYXJ0aWNsZSh0cnVlKTtcblxuICAgICAgICAgIGlmICh0aGlzLnNob2NrQ2hhcmdlID49IDEpIHtcbiAgICAgICAgICAgIHRoaXMuaWduaXRlQ2FyYm9uRHVzdFNoZWxsKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2hvY2tDaGFyZ2UgPSBNYXRoLm1heCgwLCB0aGlzLnNob2NrQ2hhcmdlIC0gY2xhbXBlZER0ICogMC45KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRXhpdGVkIHdpbmRvdyB3aXRob3V0IGZvcmdpbmdcbiAgICAgICAgaWYgKHRoaXMud2FzSW5XaW5kb3cgJiYgIXRoaXMuaW5QZXJpYXN0cm9uV2luZG93ICYmICF0aGlzLmZvcmdlZFRoaXNPcmJpdCkge1xuICAgICAgICAgIGlmICh0aGlzLnNob2NrQ2hhcmdlID49IDAuNDUpIHtcbiAgICAgICAgICAgIC8vIEZvcmdpdmluZyBhdXRvLWlnbml0ZSBpZiBwbGF5ZXIgY2hhcmdlZCBhdCBsZWFzdCA0NSUgcmlnaHQgYXMgdGhleSBleGl0ZWRcbiAgICAgICAgICAgIHRoaXMuaWduaXRlQ2FyYm9uRHVzdFNoZWxsKCk7XG4gICAgICAgICAgfSBlbHNlIGlmICghKHRoaXMudHV0b3JpYWxBY3RpdmUgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPCAyKSkge1xuICAgICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25NaXNzZWRXaW5kb3c/LigpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICAvLyBTbGlnaHQgcHJlLWNoYXJnZSB3aGVuIHBsYXllciBob2xkcyBqdXN0IGJlZm9yZSBlbnRlcmluZyB3aW5kb3dcbiAgICAgICAgaWYgKHRoaXMuaG9sZGluZ1Nob2NrICYmIHRoaXMucGVyaWFzdHJvblByb3hpbWl0eSA+IDAuNjIgJiYgIXRoaXMuZm9yZ2VkVGhpc09yYml0KSB7XG4gICAgICAgICAgdGhpcy5zaG9ja0NoYXJnZSA9IE1hdGgubWluKDAuMzIsIHRoaXMuc2hvY2tDaGFyZ2UgKyBjbGFtcGVkRHQgKiAwLjU1KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob2NrQ2hhcmdlID0gTWF0aC5tYXgoMCwgdGhpcy5zaG9ja0NoYXJnZSAtIGNsYW1wZWREdCAqIDEuNCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy53YXNJbldpbmRvdyA9IHRoaXMuaW5QZXJpYXN0cm9uV2luZG93O1xuICAgIH1cblxuICAgIC8vIEV4cGFuZCBleGlzdGluZyBkdXN0IHNoZWxscyBvdXR3YXJkIHNtb290aGx5XG4gICAgY29uc3Qgc2hlbGxEdCA9IGVmZmVjdGl2ZVNwZWVkID4gMCA/IHNpbUR0ICogZWZmZWN0aXZlU3BlZWQgOiAwO1xuICAgIGNvbnN0IHllYXJzU3RlcCA9IChzaGVsbER0IC8gT1JCSVRfUkVBTF9TRUNPTkRTXzFYKSAqIE9SQklUQUxfUEVSSU9EX1lFQVJTO1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNoZWxscy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc2ggPSB0aGlzLnNoZWxsc1tpXTtcbiAgICAgIGlmIChzaC5mbGFzaCA+IDApIHtcbiAgICAgICAgc2guZmxhc2ggPSBNYXRoLm1heCgwLCBzaC5mbGFzaCAtIGNsYW1wZWREdCAqIDEuMTUpO1xuICAgICAgfVxuICAgICAgaWYgKHNoZWxsRHQgPiAwKSB7XG4gICAgICAgIHNoLmFnZVllYXJzICs9IHllYXJzU3RlcDtcbiAgICAgICAgLy8gTG9nYXJpdGhtaWMtc29mdGVuZWQgZXhwYW5zaW9uIHNvIGFsbCAxNyBjb25jZW50cmljIHNoZWxscyBzdGF5IHJpY2hseSB2aXNpYmxlIG9uIHNjcmVlblxuICAgICAgICBjb25zdCBzb2Z0RmFjdG9yID0gMSAvICgxICsgc2gucmFkaXVzICogMC45NSk7XG4gICAgICAgIHNoLnJhZGl1cyArPSBzaC5leHBhbnNpb25SYXRlICogc2hlbGxEdCAqIDQuMSAqIHNvZnRGYWN0b3I7XG4gICAgICB9XG4gICAgICAvLyBLZWVwIHVwIHRvIDI0IHNoZWxscyBpbiBzYW5kYm94IC8gMTAgaW4gdGl0bGUgbW9kZVxuICAgICAgY29uc3QgbWF4UmFkaXVzID0gdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyAxLjE1IDogMS41MjtcbiAgICAgIGlmIChzaC5yYWRpdXMgPiBtYXhSYWRpdXMgJiYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2hlbGxzLmxlbmd0aCA+IDIyKSkge1xuICAgICAgICB0aGlzLnNoZWxscy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRW1pdCBhbWJpZW50IDMsMDAwIGttL3MgV29sZi1SYXlldCBzdGVsbGFyIHdpbmQgc3RyZWFrc1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMud2luZEVtaXRBY2N1bSArPSBjbGFtcGVkRHQ7XG4gICAgICB3aGlsZSAodGhpcy53aW5kRW1pdEFjY3VtID49IDAuMDQ1KSB7XG4gICAgICAgIHRoaXMud2luZEVtaXRBY2N1bSAtPSAwLjA0NTtcbiAgICAgICAgdGhpcy5lbWl0V2luZFBhcnRpY2xlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RlcCBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGlmICghcC5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgcC5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlT3JiaXRHZW9tZXRyeSgpOiB2b2lkIHtcbiAgICAvLyBTb2x2ZSBLZXBsZXIncyBlcXVhdGlvbiBNID0gRSAtIGUgKiBzaW4oRSkgdmlhIE5ld3Rvbi1SYXBoc29uXG4gICAgbGV0IEUgPSB0aGlzLm1lYW5Bbm9tYWx5O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBmID0gRSAtIEVDQ0VOVFJJQ0lUWSAqIE1hdGguc2luKEUpIC0gdGhpcy5tZWFuQW5vbWFseTtcbiAgICAgIGNvbnN0IGZwID0gMSAtIEVDQ0VOVFJJQ0lUWSAqIE1hdGguY29zKEUpO1xuICAgICAgRSAtPSBmIC8gZnA7XG4gICAgfVxuICAgIHRoaXMuZWNjZW50cmljQW5vbWFseSA9IEU7XG5cbiAgICBjb25zdCBjb3NFID0gTWF0aC5jb3MoRSk7XG4gICAgY29uc3Qgc2luRSA9IE1hdGguc2luKEUpO1xuICAgIGNvbnN0IHNxcnRPbmVNaW51c0VTcSA9IE1hdGguc3FydCgxIC0gRUNDRU5UUklDSVRZICogRUNDRU5UUklDSVRZKTtcblxuICAgIC8vIFRydWUgYW5vbWFseSBudVxuICAgIHRoaXMudHJ1ZUFub21hbHkgPSBNYXRoLmF0YW4yKHNxcnRPbmVNaW51c0VTcSAqIHNpbkUsIGNvc0UgLSBFQ0NFTlRSSUNJVFkpO1xuXG4gICAgLy8gUG9zaXRpb24gaW4gb3JiaXRhbCBwbGFuZSB3aXRoIGZvY3VzIGF0IG9yaWdpblxuICAgIGNvbnN0IHJhd1ggPSBTRU1JX01BSk9SX0FYSVMgKiAoY29zRSAtIEVDQ0VOVFJJQ0lUWSk7XG4gICAgY29uc3QgcmF3WSA9IFNFTUlfTUFKT1JfQVhJUyAqIHNxcnRPbmVNaW51c0VTcSAqIHNpbkU7XG5cbiAgICAvLyBSb3RhdGUgb3JiaXQgc2xpZ2h0bHkgZm9yIGRyYW1hdGljIGZyYW1pbmdcbiAgICBjb25zdCBjb3NUID0gTWF0aC5jb3MoT1JCSVRfVElMVF9SQUQpO1xuICAgIGNvbnN0IHNpblQgPSBNYXRoLnNpbihPUkJJVF9USUxUX1JBRCk7XG4gICAgY29uc3QgcmVsWCA9IHJhd1ggKiBjb3NUIC0gcmF3WSAqIHNpblQ7XG4gICAgY29uc3QgcmVsWSA9IHJhd1ggKiBzaW5UICsgcmF3WSAqIGNvc1Q7XG5cbiAgICAvLyBXb2xmLVJheWV0IHN0YXIgc2l0cyBuZWFyIGZvY3VzIHdpdGggc3VidGxlIGJhcnljZW50cmljIHdvYmJsZTsgTy1zdGFyIHN3ZWVwcyB0aGUgd2lkZSBlbGxpcHNlXG4gICAgdGhpcy53clggPSAtcmVsWCAqIDAuMTQ7XG4gICAgdGhpcy53clkgPSAtcmVsWSAqIDAuMTQ7XG4gICAgdGhpcy5vWCA9IHJlbFggKiAwLjg2O1xuICAgIHRoaXMub1kgPSByZWxZICogMC44NjtcblxuICAgIC8vIFNlcGFyYXRpb24gbm9ybWFsaXplZCBiZXR3ZWVuIHBlcmlhc3Ryb24gck1pbiBhbmQgYXBhc3Ryb24gck1heFxuICAgIGNvbnN0IHIgPSBTRU1JX01BSk9SX0FYSVMgKiAoMSAtIEVDQ0VOVFJJQ0lUWSAqIGNvc0UpO1xuICAgIGNvbnN0IHJNaW4gPSBTRU1JX01BSk9SX0FYSVMgKiAoMSAtIEVDQ0VOVFJJQ0lUWSk7XG4gICAgY29uc3Qgck1heCA9IFNFTUlfTUFKT1JfQVhJUyAqICgxICsgRUNDRU5UUklDSVRZKTtcbiAgICBjb25zdCBub3JtRGlzdCA9IChyIC0gck1pbikgLyAock1heCAtIHJNaW4pOyAvLyAwIGF0IHBlcmlhc3Ryb24sIDEgYXQgYXBhc3Ryb25cblxuICAgIHRoaXMucGVyaWFzdHJvblByb3hpbWl0eSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIDEgLSBub3JtRGlzdCkpO1xuICAgIHRoaXMuaW5QZXJpYXN0cm9uV2luZG93ID0gTWF0aC5hYnModGhpcy50cnVlQW5vbWFseSkgPD0gUEVSSUFTVFJPTl9XSU5ET1dfUkFEO1xuXG4gICAgLy8gQ29sbGlkaW5nLXdpbmQgc2hvY2sgc3RhZ25hdGlvbiBwb2ludCBzaXRzIGJldHdlZW4gV1IgKHN0cm9uZ2VyIHdpbmQpIGFuZCBPLXN0YXJcbiAgICBjb25zdCBkeCA9IHRoaXMub1ggLSB0aGlzLndyWDtcbiAgICBjb25zdCBkeSA9IHRoaXMub1kgLSB0aGlzLndyWTtcbiAgICB0aGlzLnN0YXJBbmdsZSA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICAvLyBXUiB3aW5kIG1vbWVudHVtIGlzIHN0cm9uZ2VyLCBwdXNoaW5nIHRoZSBzaG9jayBjb25lIGNsb3NlciB0byB0aGUgTy1zdGFyICh+NjIlIGFsb25nIGxpbmUpXG4gICAgdGhpcy5zaG9ja1ggPSB0aGlzLndyWCArIGR4ICogMC42MjtcbiAgICB0aGlzLnNob2NrWSA9IHRoaXMud3JZICsgZHkgKiAwLjYyO1xuXG4gICAgLy8gUmVhbGlzdGljIFdSIDE0MCB0ZWxlbWV0cnkgKDEuMyBBVSBhdCBwZXJpYXN0cm9uIHRvIH4yOC41IEFVIGF0IGFwYXN0cm9uKVxuICAgIHRoaXMuc2VwYXJhdGlvbkFVID0gMS4zICsgbm9ybURpc3QgKiAyNy4yO1xuICAgIHRoaXMuc2hvY2tUZW1wTUsgPSBNYXRoLnJvdW5kKDI4ICsgTWF0aC5wb3codGhpcy5wZXJpYXN0cm9uUHJveGltaXR5LCAyLjIpICogNTIgKyB0aGlzLnNob2NrQ2hhcmdlICogMTgpO1xuICAgIHRoaXMud3JXaW5kS21zID0gMjk2MCArIE1hdGgucm91bmQoTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMS43KSAqIDQ1ICsgdGhpcy5wZXJpYXN0cm9uUHJveGltaXR5ICogNjApO1xuICAgIHRoaXMub1dpbmRLbXMgPSAyMTgwICsgTWF0aC5yb3VuZChNYXRoLmNvcyh0aGlzLmVsYXBzZWRTZWMgKiAxLjMpICogMzUpO1xuICAgIHRoaXMuZHVzdFNwZWVkS21zID0gMjU4MCArIE1hdGgucm91bmQodGhpcy5wZXJpYXN0cm9uUHJveGltaXR5ICogOTApO1xuICB9XG5cbiAgcHVibGljIGlnbml0ZUNhcmJvbkR1c3RTaGVsbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5mb3JnZWRUaGlzT3JiaXQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgLy8gQ29tcHV0ZSBhbGlnbm1lbnQgcXVhbGl0eSAocGVha3MgbmVhciB0cnVlQW5vbWFseSA9PT0gMCBhbmQgZnVsbCBzaG9ja0NoYXJnZSlcbiAgICBjb25zdCBhbmdsZUFjY3VyYWN5ID0gTWF0aC5tYXgoMCwgMSAtIE1hdGguYWJzKHRoaXMudHJ1ZUFub21hbHkpIC8gKFBFUklBU1RST05fV0lORE9XX1JBRCAqIDEuMTUpKTtcbiAgICBjb25zdCBxdWFsaXR5ID0gTWF0aC5tYXgoMC42LCBNYXRoLm1pbigxLjAsIDAuNTUgKyBhbmdsZUFjY3VyYWN5ICogMC4yNSArIHRoaXMuc2hvY2tDaGFyZ2UgKiAwLjIpKTtcbiAgICBjb25zdCBpc1BlcmZlY3QgPSBxdWFsaXR5ID49IDAuODg7XG5cbiAgICB0aGlzLmZvcmdlZFRoaXNPcmJpdCA9IHRydWU7XG4gICAgdGhpcy5zaG9ja0NoYXJnZSA9IDA7XG4gICAgdGhpcy5wZXJpYXN0cm9uRmxhc2ggPSAxLjA7XG4gICAgdGhpcy5zaGVsbHNGb3JnZWQgKz0gMTtcbiAgICB0aGlzLnF1YWxpdHlTdW0gKz0gcXVhbGl0eTtcbiAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQoMTAwICogcXVhbGl0eSk7XG5cbiAgICAvLyBFbnN1cmUgY3Jpc3Agc3BhY2luZyBiZXR3ZWVuIG5ld2x5IGZvcmdlZCBzaGVsbCBhbmQgcHJldmlvdXMgc2hlbGxzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2hlbGxzKSB7XG4gICAgICBzLnJhZGl1cyA9IE1hdGgubWF4KHMucmFkaXVzLCAwLjEyNSk7XG4gICAgfVxuXG4gICAgdGhpcy5zaGVsbHMucHVzaCh7XG4gICAgICBpZDogdGhpcy5zaGVsbHNGb3JnZWQsXG4gICAgICByYWRpdXM6IDAuMDgyLFxuICAgICAgZXhwYW5zaW9uUmF0ZTogMC4wMDY4LFxuICAgICAgcXVhbGl0eSxcbiAgICAgIGFnZVllYXJzOiAwLFxuICAgICAgYW5nbGVPZmZzZXQ6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDI1LFxuICAgICAgZmxhc2g6IDEuMCxcbiAgICB9KTtcblxuICAgIC8vIERyYW1hdGljIGJ1cnN0IG9mIGJyaWdodCBnb2xkZW4gaW5mcmFyZWQgcGFydGljbGVzIGFsb25nIHRoZSBvcmJpdGFsIGFyY1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgdGhpcy5lbWl0Rm9yZ2VCdXJzdFBhcnRpY2xlKGkgLyA0Mik7XG4gICAgfVxuXG4gICAgdGhpcy5jYWxsYmFja3Mub25TaGVsbEZvcmdlZD8uKHRoaXMuc2hlbGxzRm9yZ2VkLCBxdWFsaXR5LCBpc1BlcmZlY3QpO1xuXG4gICAgLy8gUHJvZ3Jlc3NpdmUgUmVhbC1Xb3JsZCBBc3Ryb3BoeXNpY3MgVG9vbCBVbmxvY2tzXG4gICAgaWYgKHRoaXMuc2hlbGxzRm9yZ2VkID09PSAzICYmICF0aGlzLnVubG9ja2VkVG9vbHMuZmlsdGVyKSB7XG4gICAgICB0aGlzLnVubG9ja2VkVG9vbHMuZmlsdGVyID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9vbFVubG9ja2VkPy4oJ2ZpbHRlcicpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zaGVsbHNGb3JnZWQgPT09IDggJiYgIXRoaXMudW5sb2NrZWRUb29scy50ZWxlbWV0cnkpIHtcbiAgICAgIHRoaXMudW5sb2NrZWRUb29scy50ZWxlbWV0cnkgPSB0cnVlO1xuICAgICAgdGhpcy50ZWxlbWV0cnlFbmFibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9vbFVubG9ja2VkPy4oJ3RlbGVtZXRyeScpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zaGVsbHNGb3JnZWQgPT09IDEzICYmICF0aGlzLnVubG9ja2VkVG9vbHMudHJhY2tlcikge1xuICAgICAgdGhpcy51bmxvY2tlZFRvb2xzLnRyYWNrZXIgPSB0cnVlO1xuICAgICAgdGhpcy50cmFja2VyRW5hYmxlZCA9IHRydWU7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvb2xVbmxvY2tlZD8uKCd0cmFja2VyJyk7XG4gICAgfVxuXG4gICAgLy8gMTctU2hlbGwgSldTVCBSZWFsLVdvcmxkIENvbXBhcmlzb24gTWlsZXN0b25lIVxuICAgIGlmICh0aGlzLnNoZWxsc0ZvcmdlZCA9PT0gVEFSR0VUX1NIRUxMUyAmJiAhdGhpcy5zYW5kYm94TW9kZSkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnbWlsZXN0b25lJztcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTWlsZXN0b25lUmVhY2hlZD8uKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blRpdGxlU2hlbGwoKTogdm9pZCB7XG4gICAgdGhpcy5zaGVsbHMucHVzaCh7XG4gICAgICBpZDogRGF0ZS5ub3coKSxcbiAgICAgIHJhZGl1czogMC4wOSxcbiAgICAgIGV4cGFuc2lvblJhdGU6IDAuMDExLFxuICAgICAgcXVhbGl0eTogMC45NSxcbiAgICAgIGFnZVllYXJzOiAwLFxuICAgICAgYW5nbGVPZmZzZXQ6IDAsXG4gICAgICBmbGFzaDogMC43LFxuICAgIH0pO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTg7IGkrKykge1xuICAgICAgdGhpcy5lbWl0Rm9yZ2VCdXJzdFBhcnRpY2xlKGkgLyAxOCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhbGxvY1BhcnRpY2xlKCk6IFBhcnRpY2xlIHwgbnVsbCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBpZiAoIXAuYWN0aXZlKSByZXR1cm4gcDtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGVtaXRXaW5kUGFydGljbGUoKTogdm9pZCB7XG4gICAgY29uc3QgcCA9IHRoaXMuYWxsb2NQYXJ0aWNsZSgpO1xuICAgIGlmICghcCkgcmV0dXJuO1xuICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgIGNvbnN0IHNwZWVkID0gMC4yNCArIE1hdGgucmFuZG9tKCkgKiAwLjIyO1xuICAgIHAuYWN0aXZlID0gdHJ1ZTtcbiAgICBwLnggPSB0aGlzLndyWCArIE1hdGguY29zKGFuZ2xlKSAqIDAuMDE1O1xuICAgIHAueSA9IHRoaXMud3JZICsgTWF0aC5zaW4oYW5nbGUpICogMC4wMTU7XG4gICAgcC52eCA9IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkO1xuICAgIHAudnkgPSBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZDtcbiAgICBwLmxpZmUgPSAwO1xuICAgIHAubWF4TGlmZSA9IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC40NTtcbiAgICBwLnNpemUgPSAxLjQgKyBNYXRoLnJhbmRvbSgpICogMS40O1xuICAgIHAuaHVlU2hpZnQgPSAwO1xuICAgIHAua2luZCA9ICd3aW5kJztcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFNob2NrQXJjUGFydGljbGUoaW50ZW5zZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHAgPSB0aGlzLmFsbG9jUGFydGljbGUoKTtcbiAgICBpZiAoIXApIHJldHVybjtcbiAgICAvLyBSYWRpYXRlIG91dHdhcmQgYWxvbmcgdGhlIGNvbGxpZGluZy13aW5kIGJvdyBzaG9jayBjb25lXG4gICAgY29uc3QgY29uZVNwcmVhZCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuNTU7XG4gICAgY29uc3QgYW5nbGUgPSB0aGlzLnN0YXJBbmdsZSArIGNvbmVTcHJlYWQ7XG4gICAgY29uc3Qgc3BlZWQgPSAoaW50ZW5zZSA/IDAuMjIgOiAwLjEyKSArIE1hdGgucmFuZG9tKCkgKiAwLjE2O1xuICAgIHAuYWN0aXZlID0gdHJ1ZTtcbiAgICBwLnggPSB0aGlzLnNob2NrWCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDE4O1xuICAgIHAueSA9IHRoaXMuc2hvY2tZICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMTg7XG4gICAgcC52eCA9IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkO1xuICAgIHAudnkgPSBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZDtcbiAgICBwLmxpZmUgPSAwO1xuICAgIHAubWF4TGlmZSA9IGludGVuc2UgPyAwLjk1IDogMC43O1xuICAgIHAuc2l6ZSA9IGludGVuc2UgPyAyLjQgKyBNYXRoLnJhbmRvbSgpICogMi40IDogMS44ICsgTWF0aC5yYW5kb20oKSAqIDEuNTtcbiAgICBwLmh1ZVNoaWZ0ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjA7XG4gICAgcC5raW5kID0gaW50ZW5zZSA/ICdzcGFyaycgOiAnZHVzdCc7XG4gIH1cblxuICBwcml2YXRlIGVtaXRGb3JnZUJ1cnN0UGFydGljbGUodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcCA9IHRoaXMuYWxsb2NQYXJ0aWNsZSgpO1xuICAgIGlmICghcCkgcmV0dXJuO1xuICAgIGNvbnN0IGFuZ2xlID0gdCAqIE1hdGguUEkgKiAyICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4xNTtcbiAgICBjb25zdCBzcGVlZCA9IDAuMTYgKyBNYXRoLnJhbmRvbSgpICogMC4yODtcbiAgICBwLmFjdGl2ZSA9IHRydWU7XG4gICAgcC54ID0gdGhpcy5zaG9ja1ggKiAwLjQgKyBNYXRoLmNvcyhhbmdsZSkgKiAwLjA0O1xuICAgIHAueSA9IHRoaXMuc2hvY2tZICogMC40ICsgTWF0aC5zaW4oYW5nbGUpICogMC4wNDtcbiAgICBwLnZ4ID0gTWF0aC5jb3MoYW5nbGUpICogc3BlZWQ7XG4gICAgcC52eSA9IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkO1xuICAgIHAubGlmZSA9IDA7XG4gICAgcC5tYXhMaWZlID0gMS4wICsgTWF0aC5yYW5kb20oKSAqIDAuODU7XG4gICAgcC5zaXplID0gMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuMDtcbiAgICBwLmh1ZVNoaWZ0ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjY7XG4gICAgcC5raW5kID0gJ3NwYXJrJztcbiAgfVxuXG4gIHB1YmxpYyBnZXRQaGFzZUxhYmVsKCk6IHN0cmluZyB7XG4gICAgaWYgKHRoaXMuaW5QZXJpYXN0cm9uV2luZG93KSB7XG4gICAgICByZXR1cm4gdGhpcy5mb3JnZWRUaGlzT3JiaXQgPyAnU2hlbGwgSWduaXRlZCcgOiAnUEVSSUFTVFJPTiEnO1xuICAgIH1cbiAgICBpZiAodGhpcy5tZWFuQW5vbWFseSA8IDApIHtcbiAgICAgIHJldHVybiB0aGlzLnBlcmlhc3Ryb25Qcm94aW1pdHkgPiAwLjU1ID8gJ0ZpbmFsIEFwcHJvYWNoJyA6ICdJbmJvdW5kJztcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMucGVyaWFzdHJvblByb3hpbWl0eSA8IDAuMTggPyAnQXBhc3Ryb24gKEZhciknIDogJ091dGJvdW5kJztcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBTaW1TbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIHNoZWxsc0ZvcmdlZDogdGhpcy5zaGVsbHNGb3JnZWQsXG4gICAgICB0YXJnZXRTaGVsbHM6IFRBUkdFVF9TSEVMTFMsXG4gICAgICBvcmJpdGFsWWVhcjogTWF0aC5yb3VuZCh0aGlzLm9yYml0YWxZZWFyICogMTApIC8gMTAsXG4gICAgICBvcmJpdENvdW50OiB0aGlzLm9yYml0Q291bnQsXG4gICAgICBwaGFzZUxhYmVsOiB0aGlzLmdldFBoYXNlTGFiZWwoKSxcbiAgICAgIHBlcmlhc3Ryb25Qcm94aW1pdHk6IE1hdGgucm91bmQodGhpcy5wZXJpYXN0cm9uUHJveGltaXR5ICogMTAwKSAvIDEwMCxcbiAgICAgIGluUGVyaWFzdHJvbldpbmRvdzogdGhpcy5pblBlcmlhc3Ryb25XaW5kb3csXG4gICAgICBzaG9ja0NoYXJnZTogTWF0aC5yb3VuZCh0aGlzLnNob2NrQ2hhcmdlICogMTAwKSAvIDEwMCxcbiAgICAgIGZvcmdlZFRoaXNPcmJpdDogdGhpcy5mb3JnZWRUaGlzT3JiaXQsXG4gICAgICBzcGVlZE11bHRpcGxpZXI6IHRoaXMucGF1c2VkID8gMCA6IHRoaXMuc3BlZWRNdWx0aXBsaWVyLFxuICAgICAgZmlsdGVyOiB0aGlzLmZpbHRlcixcbiAgICAgIHRyYWNrZXJFbmFibGVkOiB0aGlzLnRyYWNrZXJFbmFibGVkLFxuICAgICAgdGVsZW1ldHJ5RW5hYmxlZDogdGhpcy50ZWxlbWV0cnlFbmFibGVkLFxuICAgICAgc2FuZGJveE1vZGU6IHRoaXMuc2FuZGJveE1vZGUsXG4gICAgICB0dXRvcmlhbEFjdGl2ZTogdGhpcy50dXRvcmlhbEFjdGl2ZSxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICB1bmxvY2tlZFRvb2xzOiB7IC4uLnRoaXMudW5sb2NrZWRUb29scyB9LFxuICAgICAgYXZnUXVhbGl0eTogdGhpcy5zaGVsbHNGb3JnZWQgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5xdWFsaXR5U3VtIC8gdGhpcy5zaGVsbHNGb3JnZWQpICogMTAwKSA6IDEwMCxcbiAgICAgIHNlcGFyYXRpb25BVTogTWF0aC5yb3VuZCh0aGlzLnNlcGFyYXRpb25BVSAqIDEwKSAvIDEwLFxuICAgICAgc2hvY2tUZW1wTUs6IHRoaXMuc2hvY2tUZW1wTUssXG4gICAgICB3cldpbmRLbXM6IHRoaXMud3JXaW5kS21zLFxuICAgICAgb1dpbmRLbXM6IHRoaXMub1dpbmRLbXMsXG4gICAgICBkdXN0U3BlZWRLbXM6IHRoaXMuZHVzdFNwZWVkS21zLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5zaG9ja1ggKiAxMDAwKSAvIDEwMDAsXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5zaG9ja1kgKiAxMDAwKSAvIDEwMDAsXG4gICAgICAgIGhvbGRpbmc6IHRoaXMuaG9sZGluZ1Nob2NrLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHN0YXRpYyBnZXRPcmJpdFBvaW50KEU6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3Qgc3FydE9uZU1pbnVzRVNxID0gTWF0aC5zcXJ0KDEgLSBFQ0NFTlRSSUNJVFkgKiBFQ0NFTlRSSUNJVFkpO1xuICAgIGNvbnN0IHJhd1ggPSBTRU1JX01BSk9SX0FYSVMgKiAoTWF0aC5jb3MoRSkgLSBFQ0NFTlRSSUNJVFkpO1xuICAgIGNvbnN0IHJhd1kgPSBTRU1JX01BSk9SX0FYSVMgKiBzcXJ0T25lTWludXNFU3EgKiBNYXRoLnNpbihFKTtcbiAgICBjb25zdCBjb3NUID0gTWF0aC5jb3MoT1JCSVRfVElMVF9SQUQpO1xuICAgIGNvbnN0IHNpblQgPSBNYXRoLnNpbihPUkJJVF9USUxUX1JBRCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IChyYXdYICogY29zVCAtIHJhd1kgKiBzaW5UKSAqIDAuODYsXG4gICAgICB5OiAocmF3WCAqIHNpblQgKyByYXdZICogY29zVCkgKiAwLjg2LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBCaW5hcnlTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW0nO1xuaW1wb3J0IHR5cGUgeyBEdXN0U2hlbGwsIFdhdmVsZW5ndGhGaWx0ZXIgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIEZpbHRlclBhbGV0dGUge1xuICBzaGVsbElubmVyOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl07XG4gIHNoZWxsT3V0ZXI6IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXTtcbiAgc2hlbGxBbHBoYU11bDogbnVtYmVyO1xuICBzcGlrZUNvbG9yOiBzdHJpbmc7XG4gIHNob2NrQ29sb3I6IHN0cmluZztcbiAgYXJjQ29sb3I6IHN0cmluZztcbiAgd2luZENvbG9yOiBzdHJpbmc7XG4gIGJnVGludDogc3RyaW5nO1xufVxuXG5jb25zdCBQQUxFVFRFUzogUmVjb3JkPFdhdmVsZW5ndGhGaWx0ZXIsIEZpbHRlclBhbGV0dGU+ID0ge1xuICBtaXJpOiB7XG4gICAgc2hlbGxJbm5lcjogWzI1NSwgMjI0LCAxMzhdLFxuICAgIHNoZWxsT3V0ZXI6IFsyMjQsIDExOCwgMzJdLFxuICAgIHNoZWxsQWxwaGFNdWw6IDEuMCxcbiAgICBzcGlrZUNvbG9yOiAncmdiYSgyNTUsIDIzMiwgMTY4LCAwLjg1KScsXG4gICAgc2hvY2tDb2xvcjogJyNmZmNmNmUnLFxuICAgIGFyY0NvbG9yOiAnI2Y3YjczMycsXG4gICAgd2luZENvbG9yOiAncmdiYSgxMzAsIDIxOCwgMjU1LCAwLjQ1KScsXG4gICAgYmdUaW50OiAncmdiYSgxOCwgMTAsIDQsIDAuMTQpJyxcbiAgfSxcbiAgbmlyY2FtOiB7XG4gICAgc2hlbGxJbm5lcjogWzE0OCwgMjMyLCAyNTVdLFxuICAgIHNoZWxsT3V0ZXI6IFsyNDIsIDE2OCwgNzJdLFxuICAgIHNoZWxsQWxwaGFNdWw6IDAuODgsXG4gICAgc3Bpa2VDb2xvcjogJ3JnYmEoMTg2LCAyNDAsIDI1NSwgMC45KScsXG4gICAgc2hvY2tDb2xvcjogJyM3Y2U4ZmYnLFxuICAgIGFyY0NvbG9yOiAnIzY2ZDlmZicsXG4gICAgd2luZENvbG9yOiAncmdiYSgxMjAsIDIzNSwgMjU1LCAwLjY1KScsXG4gICAgYmdUaW50OiAncmdiYSg0LCAxNCwgMjQsIDAuMjIpJyxcbiAgfSxcbiAgdGhlcm1hbDoge1xuICAgIHNoZWxsSW5uZXI6IFsyNTUsIDI0NCwgMTQwXSxcbiAgICBzaGVsbE91dGVyOiBbMTk0LCA0OCwgMTUyXSxcbiAgICBzaGVsbEFscGhhTXVsOiAxLjA1LFxuICAgIHNwaWtlQ29sb3I6ICdyZ2JhKDI1NSwgMjAwLCAxMjAsIDAuODgpJyxcbiAgICBzaG9ja0NvbG9yOiAnI2ZmNjZhOCcsXG4gICAgYXJjQ29sb3I6ICcjZmY3MDQzJyxcbiAgICB3aW5kQ29sb3I6ICdyZ2JhKDI1NSwgMTMwLCAyMTAsIDAuNDgpJyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDIwLCA0LCAyMiwgMC4yMiknLFxuICB9LFxuICBvcHRpY2FsOiB7XG4gICAgLy8gSW4gdmlzaWJsZSBsaWdodCwgY2FyYm9uIGR1c3Qgc2hlbGxzIGFyZSBuZWFybHkgaW52aXNpYmxlISBFZHVjYXRpb25hbCBjb250cmFzdC5cbiAgICBzaGVsbElubmVyOiBbMTkwLCAxNzUsIDE2MF0sXG4gICAgc2hlbGxPdXRlcjogWzExMCwgOTYsIDg4XSxcbiAgICBzaGVsbEFscGhhTXVsOiAwLjE2LFxuICAgIHNwaWtlQ29sb3I6ICdyZ2JhKDIxMCwgMjM4LCAyNTUsIDAuOTIpJyxcbiAgICBzaG9ja0NvbG9yOiAnI2E2ZDhmZicsXG4gICAgYXJjQ29sb3I6ICcjZmZkNDc5JyxcbiAgICB3aW5kQ29sb3I6ICdyZ2JhKDE0OCwgMjIyLCAyNTUsIDAuNzIpJyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDQsIDgsIDE4LCAwLjEpJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuXG4gIHB1YmxpYyB3aWR0aCA9IDEyODA7XG4gIHB1YmxpYyBoZWlnaHQgPSA3MjA7XG4gIHB1YmxpYyBkcHIgPSAxO1xuICBwcml2YXRlIGN4ID0gNjQwO1xuICBwcml2YXRlIGN5ID0gMzYwO1xuICBwcml2YXRlIHdvcmxkU2NhbGUgPSAzNDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGNvbnRleHQgPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnLCB7IGFscGhhOiBmYWxzZSB9KTtcbiAgICBpZiAoIWNvbnRleHQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjb250ZXh0O1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltYWdlLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1hZ2Uuc3JjID0gJ2Fzc2V0cy9iZ19kZWVwX3NwYWNlLnBuZyc7XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcblxuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG5cbiAgICB0aGlzLmN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICAvLyBTbGlnaHQgdmVydGljYWwgY2VudGVyIG9mZnNldCBzbyB0b3AgSFVEIGFuZCBib3R0b20gY29udHJvbHMgc3RheSBjbGVhciBvZiB0aGUgYmluYXJ5XG4gICAgdGhpcy5jeSA9IHRoaXMuaGVpZ2h0ICogMC41O1xuICAgIHRoaXMud29ybGRTY2FsZSA9IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNDg7XG4gIH1cblxuICBwcml2YXRlIHRvU2NyZWVuWCh3eDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5jeCArIHd4ICogdGhpcy53b3JsZFNjYWxlO1xuICB9XG5cbiAgcHJpdmF0ZSB0b1NjcmVlblkod3k6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuY3kgKyB3eSAqIHRoaXMud29ybGRTY2FsZTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc2ltOiBCaW5hcnlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgcGFsID0gUEFMRVRURVNbc2ltLmZpbHRlcl07XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gMS4gRGVlcCBzcGFjZSB2b2lkIGJhY2tkcm9wXG4gICAgdGhpcy5kcmF3QmFja2dyb3VuZChjdHgsIHBhbCk7XG5cbiAgICAvLyAyLiBPcHRpb25hbCBEdXN0IEV4cGFuc2lvbiBUcmFja2VyIChjYWxpYnJhdGVkIEFVIC8gbGlnaHQtbW9udGggZ3JpZCwgdW5sb2NrZWQgYXQgMTMgc2hlbGxzKVxuICAgIGlmIChzaW0udHJhY2tlckVuYWJsZWQgJiYgc2ltLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kcmF3RXhwYW5zaW9uVHJhY2tlcihjdHgsIHNpbSk7XG4gICAgfVxuXG4gICAgLy8gMy4gQ29uY2VudHJpYyBuZXN0ZWQgY2FyYm9uIGR1c3Qgc2hlbGxzIChKV1NUIHJvdW5kZWQtc3F1YXJlIC8gYm93LXNob2NrIGdlb21ldHJ5KVxuICAgIHRoaXMuZHJhd0R1c3RTaGVsbHMoY3R4LCBzaW0sIHBhbCk7XG5cbiAgICAvLyA0LiBFbGxpcHRpY2FsIDgteWVhciBvcmJpdCBwYXRoICsgZ2xvd2luZyBnb2xkZW4gUGVyaWFzdHJvbiBBcmNcbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kcmF3T3JiaXRQYXRoKGN0eCwgc2ltLCBwYWwpO1xuICAgIH1cblxuICAgIC8vIDUuIENvbGxpZGluZy1XaW5kIFNob2NrIFpvbmUgKGJvdyBzaG9jayBoeXBlcmJvbGEgKyBsaXZlIGNoYXJnZSBhcmMpXG4gICAgdGhpcy5kcmF3Q29sbGlkaW5nV2luZFNob2NrKGN0eCwgc2ltLCBwYWwpO1xuXG4gICAgLy8gNi4gR29sZGVuIGluZnJhcmVkIHBhcnRpY2xlIGJ1cnN0cyAmIDMsMDAwIGttL3Mgd2luZCBzdHJlYWtzXG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCwgc2ltLCBwYWwpO1xuXG4gICAgLy8gNy4gV29sZi1SYXlldCBTdGFyICh3aXRoIEpXU1QgNi1wb2ludCBoZXhhZ29uYWwgZGlmZnJhY3Rpb24gc3Bpa2VzKSAmIE8tVHlwZSBDb21wYW5pb25cbiAgICB0aGlzLmRyYXdTdGFycyhjdHgsIHNpbSwgcGFsKTtcblxuICAgIC8vIDguIE9wdGljYWwgZmlsdGVyIGVkdWNhdGlvbmFsIGhpbnQgd2F0ZXJtYXJrIG9uIGNhbnZhc1xuICAgIGlmIChzaW0uZmlsdGVyID09PSAnb3B0aWNhbCcgJiYgc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTgwLCAyMjAsIDI1NSwgMC43MiknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KFxuICAgICAgICAnT1BUSUNBTCBWSUVXOiBDYXJib24gZHVzdCBpcyBuZWFybHkgaW52aXNpYmxlIGluIHZpc2libGUgbGlnaHQgXHUyMDE0IHN3aXRjaCB0byBNSVJJIEdvbGQhJyxcbiAgICAgICAgdGhpcy5jeCxcbiAgICAgICAgTWF0aC5taW4odGhpcy5oZWlnaHQgLSA5NiwgdGhpcy5jeSArIHRoaXMud29ybGRTY2FsZSAqIDAuOTIpLFxuICAgICAgKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhY2tncm91bmQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHBhbDogRmlsdGVyUGFsZXR0ZSk6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA0MDMwNic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmJnUmVhZHkpIHtcbiAgICAgIGNvbnN0IGltZ0FzcGVjdCA9IHRoaXMuYmdJbWFnZS53aWR0aCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICBjb25zdCB2aWV3QXNwZWN0ID0gdGhpcy53aWR0aCAvIHRoaXMuaGVpZ2h0O1xuICAgICAgbGV0IGRyYXdXID0gdGhpcy53aWR0aDtcbiAgICAgIGxldCBkcmF3SCA9IHRoaXMuaGVpZ2h0O1xuICAgICAgbGV0IGRyYXdYID0gMDtcbiAgICAgIGxldCBkcmF3WSA9IDA7XG5cbiAgICAgIGlmICh2aWV3QXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRyYXdIID0gdGhpcy53aWR0aCAvIGltZ0FzcGVjdDtcbiAgICAgICAgZHJhd1kgPSAodGhpcy5oZWlnaHQgLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3VyA9IHRoaXMuaGVpZ2h0ICogaW1nQXNwZWN0O1xuICAgICAgICBkcmF3WCA9ICh0aGlzLndpZHRoIC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuXG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjgyO1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1hZ2UsIGRyYXdYLCBkcmF3WSwgZHJhd1csIGRyYXdIKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHdhdmVsZW5ndGggdGludCArIHJhZGlhbCB2b2lkIGZvY3VzXG4gICAgY3R4LmZpbGxTdHlsZSA9IHBhbC5iZ1RpbnQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGNvbnN0IHZpZ25ldHRlID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy5jeCxcbiAgICAgIHRoaXMuY3ksXG4gICAgICB0aGlzLndvcmxkU2NhbGUgKiAwLjE1LFxuICAgICAgdGhpcy5jeCxcbiAgICAgIHRoaXMuY3ksXG4gICAgICBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjcyLFxuICAgICk7XG4gICAgdmlnbmV0dGUuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDAsIDAsIDAsIDApJyk7XG4gICAgdmlnbmV0dGUuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDIsIDIsIDUsIDAuNjUpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHZpZ25ldHRlO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdFeHBhbnNpb25UcmFja2VyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IEJpbmFyeVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzOSwgMjI4LCAyNTUsIDAuMTgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTM5LCAyMjgsIDI1NSwgMC42MiknO1xuXG4gICAgY29uc3QgcmluZ3MgPSBbXG4gICAgICB7IHI6IDAuMzUsIGxhYmVsOiAnMTUsMDAwIEFVIFx1MjAyMiB+MjUgeXInIH0sXG4gICAgICB7IHI6IDAuNjUsIGxhYmVsOiAnNDIsMDAwIEFVIFx1MjAyMiB+NzUgeXInIH0sXG4gICAgICB7IHI6IDAuOTUsIGxhYmVsOiAnNzAsMDAwIEFVIFx1MjAyMiB+MTMwIHlyJyB9LFxuICAgIF07XG5cbiAgICBmb3IgKGNvbnN0IHJpbmcgb2YgcmluZ3MpIHtcbiAgICAgIGNvbnN0IHB4UiA9IHJpbmcuciAqIHRoaXMud29ybGRTY2FsZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModGhpcy5jeCwgdGhpcy5jeSwgcHhSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZmlsbFRleHQocmluZy5sYWJlbCwgdGhpcy5jeCArIDgsIHRoaXMuY3kgLSBweFIgKyAxNCk7XG4gICAgfVxuXG4gICAgLy8gQ3Jvc3NoYWlyIGF4ZXNcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh0aGlzLmN4IC0gdGhpcy53b3JsZFNjYWxlICogMS4wMiwgdGhpcy5jeSk7XG4gICAgY3R4LmxpbmVUbyh0aGlzLmN4ICsgdGhpcy53b3JsZFNjYWxlICogMS4wMiwgdGhpcy5jeSk7XG4gICAgY3R4Lm1vdmVUbyh0aGlzLmN4LCB0aGlzLmN5IC0gdGhpcy53b3JsZFNjYWxlICogMS4wMik7XG4gICAgY3R4LmxpbmVUbyh0aGlzLmN4LCB0aGlzLmN5ICsgdGhpcy53b3JsZFNjYWxlICogMS4wMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTGFiZWwgbmV3ZXN0IGFuZCBvbGRlc3Qgc2hlbGwgYWdlc1xuICAgIGlmIChzaW0uc2hlbGxzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG9sZGVzdCA9IHNpbS5zaGVsbHNbMF07XG4gICAgICBjb25zdCBveCA9IHRoaXMuY3ggKyBvbGRlc3QucmFkaXVzICogdGhpcy53b3JsZFNjYWxlICogMC43MjtcbiAgICAgIGNvbnN0IG95ID0gdGhpcy5jeSArIG9sZGVzdC5yYWRpdXMgKiB0aGlzLndvcmxkU2NhbGUgKiAwLjcyO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDIxNywgMTI1LCAwLjg1KSc7XG4gICAgICBjdHguZmlsbFRleHQoYFNoZWxsICMke29sZGVzdC5pZH0gXHUyMDIyICR7TWF0aC5yb3VuZChvbGRlc3QuYWdlWWVhcnMpfSB5cnNgLCBveCArIDYsIG95KTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHVzdFNoZWxscyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBCaW5hcnlTaW11bGF0aW9uLCBwYWw6IEZpbHRlclBhbGV0dGUpOiB2b2lkIHtcbiAgICBpZiAoc2ltLnNoZWxscy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcblxuICAgIGZvciAoY29uc3Qgc2hlbGwgb2Ygc2ltLnNoZWxscykge1xuICAgICAgdGhpcy5kcmF3U2luZ2xlU2hlbGwoY3R4LCBzaGVsbCwgcGFsKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgLyoqXG4gICAqIFJlbmRlcnMgb25lIGljb25pYyBXUiAxNDAgcm91bmRlZC1zcXVhcmUgLyBib3ctc2hvY2sgbmVzdGVkIGNhcmJvbiBkdXN0IHNoZWxsLlxuICAgKiBVc2VzIGEgc3VwZXJlbGxpcHNlIChleHBvbmVudCB+Mi44NSkgd2l0aCBzdWJ0bGUgYXN5bW1ldHJpYyB3aW5kLWNhcnZlZCBhcmMgdGhpY2tlbmluZy5cbiAgICovXG4gIHByaXZhdGUgZHJhd1NpbmdsZVNoZWxsKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaGVsbDogRHVzdFNoZWxsLCBwYWw6IEZpbHRlclBhbGV0dGUpOiB2b2lkIHtcbiAgICBjb25zdCBweFIgPSBzaGVsbC5yYWRpdXMgKiB0aGlzLndvcmxkU2NhbGU7XG4gICAgaWYgKHB4UiA8IDYpIHJldHVybjtcblxuICAgIC8vIFNtb290aCBjb2xvciBpbnRlcnBvbGF0aW9uIGZyb20gaW5uZXIgZ2xvd2luZyBnb2xkIHRvIG91dGVyIHdhcm0gY29wcGVyXG4gICAgY29uc3QgdCA9IE1hdGgubWluKDEsIHNoZWxsLnJhZGl1cyAvIDEuMTUpO1xuICAgIGNvbnN0IHIgPSBNYXRoLnJvdW5kKHBhbC5zaGVsbElubmVyWzBdICogKDEgLSB0KSArIHBhbC5zaGVsbE91dGVyWzBdICogdCk7XG4gICAgY29uc3QgZyA9IE1hdGgucm91bmQocGFsLnNoZWxsSW5uZXJbMV0gKiAoMSAtIHQpICsgcGFsLnNoZWxsT3V0ZXJbMV0gKiB0KTtcbiAgICBjb25zdCBiID0gTWF0aC5yb3VuZChwYWwuc2hlbGxJbm5lclsyXSAqICgxIC0gdCkgKyBwYWwuc2hlbGxPdXRlclsyXSAqIHQpO1xuXG4gICAgY29uc3QgYWdlRmFkZSA9IE1hdGgubWF4KDAuMTgsIDEgLSBNYXRoLnBvdyh0LCAxLjM1KSAqIDAuNzgpO1xuICAgIGNvbnN0IGJhc2VBbHBoYSA9IGFnZUZhZGUgKiAoMC41NSArIHNoZWxsLnF1YWxpdHkgKiAwLjQ1KSAqIHBhbC5zaGVsbEFscGhhTXVsO1xuICAgIGNvbnN0IGZsYXNoQm9vc3QgPSBzaGVsbC5mbGFzaCAqIDAuNDU7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUodGhpcy5jeCwgdGhpcy5jeSk7XG4gICAgY3R4LnJvdGF0ZShzaGVsbC5hbmdsZU9mZnNldCAtIDAuMTQpO1xuXG4gICAgLy8gQnVpbGQgcm91bmRlZC1zcXVhcmUgc3VwZXJlbGxpcHNlIHBhdGggKGljb25pYyBXUiAxNDAgSldTVCBnZW9tZXRyeSEpXG4gICAgY29uc3QgdHJhY2VTdXBlcmVsbGlwc2UgPSAoc2NhbGVYOiBudW1iZXIsIHNjYWxlWTogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBzdGVwcyA9IDcyO1xuICAgICAgY29uc3QgbiA9IDIuODU7IC8vIHJvdW5kZWQtc3F1YXJlIHN1cGVyZWxsaXBzZSBleHBvbmVudFxuICAgICAgY29uc3QgZXhwID0gMiAvIG47XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHRoZXRhID0gKGkgLyBzdGVwcykgKiBNYXRoLlBJICogMjtcbiAgICAgICAgY29uc3QgY29zVCA9IE1hdGguY29zKHRoZXRhKTtcbiAgICAgICAgY29uc3Qgc2luVCA9IE1hdGguc2luKHRoZXRhKTtcbiAgICAgICAgLy8gU3VidGxlIGFzeW1tZXRyaWMgd2luZC1jYXJ2ZWQgZmxhdHRlbmluZyBvbiBvbmUgZWRnZVxuICAgICAgICBjb25zdCBhc3ltID0gMSArIDAuMDU1ICogY29zVDtcbiAgICAgICAgY29uc3Qgc3ggPSBNYXRoLnNpZ24oY29zVCkgKiBNYXRoLnBvdyhNYXRoLmFicyhjb3NUKSwgZXhwKSAqIHB4UiAqIHNjYWxlWCAqIGFzeW07XG4gICAgICAgIGNvbnN0IHN5ID0gTWF0aC5zaWduKHNpblQpICogTWF0aC5wb3coTWF0aC5hYnMoc2luVCksIGV4cCkgKiBweFIgKiBzY2FsZVk7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHN4LCBzeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhzeCwgc3kpO1xuICAgICAgfVxuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIH07XG5cbiAgICAvLyBMYXllciAxOiBXaWRlIHdhcm0gaW5mcmFyZWQgb3V0ZXIgaGFsb1xuICAgIHRyYWNlU3VwZXJlbGxpcHNlKDEuMDIsIDAuOTgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKCR7cn0sICR7Z30sICR7Yn0sICR7KGJhc2VBbHBoYSAqIDAuMjQgKyBmbGFzaEJvb3N0ICogMC4yKS50b0ZpeGVkKDMpfSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLm1heCg1LCAxMSAqICgxIC0gdCAqIDAuNCkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIExheWVyIDI6IENyaXNwIGdsb3dpbmcgbWlkLWluZnJhcmVkIGR1c3QgcmlkZ2VcbiAgICB0cmFjZVN1cGVyZWxsaXBzZSgxLjAsIDAuOTY1KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgke3J9LCAke2d9LCAke2J9LCAke01hdGgubWluKDEsIGJhc2VBbHBoYSAqIDAuNzIgKyBmbGFzaEJvb3N0KS50b0ZpeGVkKDMpfSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLm1heCgxLjgsIDMuNiAqICgxIC0gdCAqIDAuMzUpKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBMYXllciAzOiBEZWxpY2F0ZSBpbm5lciBsdW1pbm91cyBmaWxhbWVudCBoaWdobGlnaHRcbiAgICB0cmFjZVN1cGVyZWxsaXBzZSgwLjk4MiwgMC45NDgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMjQ2LCAyMTQsICR7TWF0aC5taW4oMC45LCBiYXNlQWxwaGEgKiAwLjM2ICsgZmxhc2hCb29zdCAqIDAuNjUpLnRvRml4ZWQoMyl9KWA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMTU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd09yYml0UGF0aChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBCaW5hcnlTaW11bGF0aW9uLCBwYWw6IEZpbHRlclBhbGV0dGUpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gRnVsbCBlbGxpcHRpY2FsIG9yYml0IHRyYWNrXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGNvbnN0IHNlZ3MgPSA5NjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzZWdzOyBpKyspIHtcbiAgICAgIGNvbnN0IEUgPSAtTWF0aC5QSSArIChpIC8gc2VncykgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHB0ID0gQmluYXJ5U2ltdWxhdGlvbi5nZXRPcmJpdFBvaW50KEUpO1xuICAgICAgY29uc3Qgc3ggPSB0aGlzLnRvU2NyZWVuWChwdC54KTtcbiAgICAgIGNvbnN0IHN5ID0gdGhpcy50b1NjcmVlblkocHQueSk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhzeCwgc3kpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHN4LCBzeSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxODAsIDIxNSwgMjU1LCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguc2V0TGluZURhc2goWzUsIDZdKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIEhpZ2hsaWdodGVkIEdvbGRlbiBQZXJpYXN0cm9uIEFyYyAod2hlcmUgY29sbGlkaW5nIHdpbmRzIGZvcmdlIGNhcmJvbiBkdXN0ISlcbiAgICAvLyBFY2NlbnRyaWMgYW5vbWFseSByYW5nZSBjb3JyZXNwb25kaW5nIHRvIHx0cnVlQW5vbWFseXwgPD0gfjAuOTIgcmFkIGZvciBlPTAuNzIgaXMgfEV8IDw9IH4wLjQxXG4gICAgY29uc3QgYXJjSGFsZkUgPSAwLjQyO1xuICAgIGNvbnN0IGFyY1B1bHNlID0gMC43ICsgMC4zICogTWF0aC5zaW4oc2ltLmVsYXBzZWRTZWMgKiA0LjUpO1xuICAgIGNvbnN0IGFjdGl2ZUdsb3cgPSBzaW0uaW5QZXJpYXN0cm9uV2luZG93ID8gMS4wIDogMC42NTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3QgYXJjU2VncyA9IDI4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IGFyY1NlZ3M7IGkrKykge1xuICAgICAgY29uc3QgRSA9IC1hcmNIYWxmRSArIChpIC8gYXJjU2VncykgKiBhcmNIYWxmRSAqIDI7XG4gICAgICBjb25zdCBwdCA9IEJpbmFyeVNpbXVsYXRpb24uZ2V0T3JiaXRQb2ludChFKTtcbiAgICAgIGNvbnN0IHN4ID0gdGhpcy50b1NjcmVlblgocHQueCk7XG4gICAgICBjb25zdCBzeSA9IHRoaXMudG9TY3JlZW5ZKHB0LnkpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oc3gsIHN5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhzeCwgc3kpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBwYWwuYXJjQ29sb3I7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMC4yNSAqIGFjdGl2ZUdsb3cgKiBhcmNQdWxzZTtcbiAgICBjdHgubGluZVdpZHRoID0gMTI7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuODUgKiBhY3RpdmVHbG93O1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gUGVyaWFzdHJvbiBtYXJrZXIgbGFiZWxcbiAgICBjb25zdCBwZXJpUHQgPSBCaW5hcnlTaW11bGF0aW9uLmdldE9yYml0UG9pbnQoMCk7XG4gICAgY29uc3QgcHggPSB0aGlzLnRvU2NyZWVuWChwZXJpUHQueCk7XG4gICAgY29uc3QgcHkgPSB0aGlzLnRvU2NyZWVuWShwZXJpUHQueSk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gc2ltLmluUGVyaWFzdHJvbldpbmRvdyA/ICcjZmZmM2M0JyA6ICdyZ2JhKDI1NSwgMjE3LCAxMjUsIDAuNzIpJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dCgnUEVSSUFTVFJPTicsIHB4ICsgMTQsIHB5ICsgNCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29sbGlkaW5nV2luZFNob2NrKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IEJpbmFyeVNpbXVsYXRpb24sIHBhbDogRmlsdGVyUGFsZXR0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHN4ID0gdGhpcy50b1NjcmVlblgoc2ltLnNob2NrWCk7XG4gICAgY29uc3Qgc3kgPSB0aGlzLnRvU2NyZWVuWShzaW0uc2hvY2tZKTtcblxuICAgIGNvbnN0IGludGVuc2l0eSA9IE1hdGgubWF4KDAuMTgsIHNpbS5wZXJpYXN0cm9uUHJveGltaXR5ICogMC44NSArIHNpbS5zaG9ja0NoYXJnZSAqIDAuNTUpO1xuICAgIGNvbnN0IGNvbmVTY2FsZSA9ICgwLjA0MiArIHNpbS5wZXJpYXN0cm9uUHJveGltaXR5ICogMC4wMzggKyBzaW0uc2hvY2tDaGFyZ2UgKiAwLjAyNSkgKiB0aGlzLndvcmxkU2NhbGU7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoc3gsIHN5KTtcbiAgICBjdHgucm90YXRlKHNpbS5zdGFyQW5nbGUpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG5cbiAgICAvLyBIeXBlcmJvbGljIGJvdyBzaG9jayBjb25lIGN1cnZpbmcgYXJvdW5kIHRoZSBPLXN0YXJcbiAgICBjb25zdCBkcmF3Qm93ID0gKHNwcmVhZDogbnVtYmVyLCB3aWR0aDogbnVtYmVyLCBhbHBoYTogbnVtYmVyLCBjb2xvcjogc3RyaW5nKSA9PiB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCB0ID0gLTE7IHQgPD0gMS4wMDE7IHQgKz0gMC4xKSB7XG4gICAgICAgIC8vIEh5cGVyYm9sYSBvcGVuaW5nIHRvd2FyZCArWCAoYXJvdW5kIGNvbXBhbmlvbiBzdGFyKVxuICAgICAgICBjb25zdCB4ID0gKE1hdGguc3FydCgxICsgdCAqIHQgKiAzLjIpIC0gMSkgKiBjb25lU2NhbGUgKiAwLjY1O1xuICAgICAgICBjb25zdCB5ID0gdCAqIGNvbmVTY2FsZSAqIHNwcmVhZDtcbiAgICAgICAgaWYgKHQgPT09IC0xKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWluKDEsIGFscGhhKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSB3aWR0aDtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9O1xuXG4gICAgZHJhd0JvdygxLjE1LCAxMCArIHNpbS5zaG9ja0NoYXJnZSAqIDgsIGludGVuc2l0eSAqIDAuMzUsIHBhbC5zaG9ja0NvbG9yKTtcbiAgICBkcmF3Qm93KDEuMDUsIDMuMiArIHNpbS5zaG9ja0NoYXJnZSAqIDIuNSwgaW50ZW5zaXR5ICogMC44NSwgJyNmZmY0Y2MnKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBMaXZlIHJhZGlhbCBTaG9jayBDb21wcmVzc2lvbiBHYXVnZSByaWdodCBhcm91bmQgdGhlIHNob2NrIHpvbmUgd2hlbiBpbi9uZWFyIHBlcmlhc3Ryb24hXG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAoc2ltLmluUGVyaWFzdHJvbldpbmRvdyB8fCBzaW0uc2hvY2tDaGFyZ2UgPiAwLjAyKSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGNvbnN0IHJpbmdSID0gMjYgKyBzaW0uc2hvY2tDaGFyZ2UgKiA2O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIHJpbmdSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDIxNywgMTI1LCAwLjI1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAoc2ltLnNob2NrQ2hhcmdlID4gMC4wMSkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3gsIHN5LCByaW5nUiwgLU1hdGguUEkgKiAwLjUsIC1NYXRoLlBJICogMC41ICsgc2ltLnNob2NrQ2hhcmdlICogTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzaW0uc2hvY2tDaGFyZ2UgPiAwLjggPyAnI2ZmZmZmZicgOiAnI2ZmZDI2Mic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSA0LjU7XG4gICAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogQmluYXJ5U2ltdWxhdGlvbiwgcGFsOiBGaWx0ZXJQYWxldHRlKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHNpbS5wYXJ0aWNsZXMpIHtcbiAgICAgIGlmICghcC5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgdCA9IHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5zaW4odCAqIE1hdGguUEkpO1xuICAgICAgY29uc3Qgc3ggPSB0aGlzLnRvU2NyZWVuWChwLngpO1xuICAgICAgY29uc3Qgc3kgPSB0aGlzLnRvU2NyZWVuWShwLnkpO1xuXG4gICAgICBpZiAocC5raW5kID09PSAnd2luZCcpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcGFsLndpbmRDb2xvcjtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGEgKiAwLjQ1O1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oc3gsIHN5KTtcbiAgICAgICAgY3R4LmxpbmVUbyhzeCAtIHAudnggKiAxNCwgc3kgLSBwLnZ5ICogMTQpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCByYWRpdXMgPSBwLnNpemUgKiAoMSAtIHQgKiAwLjM1KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHAua2luZCA9PT0gJ3NwYXJrJyA/ICcjZmZlNjk5JyA6IHBhbC5zaG9ja0NvbG9yO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYSAqIChwLmtpbmQgPT09ICdzcGFyaycgPyAwLjkyIDogMC42NSkgKiBNYXRoLm1heCgwLjMsIHBhbC5zaGVsbEFscGhhTXVsKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHN4LCBzeSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0YXJzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IEJpbmFyeVNpbXVsYXRpb24sIHBhbDogRmlsdGVyUGFsZXR0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHdyWCA9IHRoaXMudG9TY3JlZW5YKHNpbS53clgpO1xuICAgIGNvbnN0IHdyWSA9IHRoaXMudG9TY3JlZW5ZKHNpbS53clkpO1xuICAgIGNvbnN0IG9YID0gdGhpcy50b1NjcmVlblgoc2ltLm9YKTtcbiAgICBjb25zdCBvWSA9IHRoaXMudG9TY3JlZW5ZKHNpbS5vWSk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG5cbiAgICAvLyAxLiBXb2xmLVJheWV0IFN0YXIgKEJsaXN0ZXJpbmcgYmx1ZS13aGl0ZSBjb3JlICsgd2FybSBtaWQtSVIgaGFsbyArIEpXU1QgNi1wb2ludCBkaWZmcmFjdGlvbiBzcGlrZXMpXG4gICAgY29uc3Qgd3JQdWxzZSA9IDEgKyAwLjA4ICogTWF0aC5zaW4oc2ltLmVsYXBzZWRTZWMgKiA1LjIpICsgc2ltLnBlcmlhc3Ryb25GbGFzaCAqIDAuMzU7XG4gICAgY29uc3QgaGFsb1IgPSAoNDIgKyBzaW0ucGVyaWFzdHJvblByb3hpbWl0eSAqIDIyICsgc2ltLnBlcmlhc3Ryb25GbGFzaCAqIDI4KSAqIHdyUHVsc2U7XG5cbiAgICBjb25zdCB3ckhhbG8gPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQod3JYLCB3clksIDIsIHdyWCwgd3JZLCBoYWxvUik7XG4gICAgd3JIYWxvLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAxKScpO1xuICAgIHdySGFsby5hZGRDb2xvclN0b3AoMC4xOCwgJ3JnYmEoMTgyLCAyNDAsIDI1NSwgMC45NSknKTtcbiAgICB3ckhhbG8uYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDI1NSwgMTk4LCA5MiwgMC40NSknKTtcbiAgICB3ckhhbG8uYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0NSwgMTQwLCAzMCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gd3JIYWxvO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHdyWCwgd3JZLCBoYWxvUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyA2LVBvaW50IEpXU1QgSGV4YWdvbmFsIERpZmZyYWN0aW9uIFNwaWtlcyBjZW50ZXJlZCBvbiB0aGUgYnJpZ2h0IGJpbmFyeSBjb3JlXG4gICAgY29uc3Qgc3Bpa2VMZW4gPSAoMTE1ICsgc2ltLnBlcmlhc3Ryb25Qcm94aW1pdHkgKiA1NSArIHNpbS5wZXJpYXN0cm9uRmxhc2ggKiA5MCkgKiAodGhpcy53b3JsZFNjYWxlIC8gMzQwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoaSAqIE1hdGguUEkpIC8gMyArIE1hdGguUEkgLyA2O1xuICAgICAgY29uc3QgeDIgPSB3clggKyBNYXRoLmNvcyhhbmdsZSkgKiBzcGlrZUxlbjtcbiAgICAgIGNvbnN0IHkyID0gd3JZICsgTWF0aC5zaW4oYW5nbGUpICogc3Bpa2VMZW47XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHdyWCwgd3JZLCB4MiwgeTIpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyNmZmZmZmYnKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuMjUsIHBhbC5zcGlrZUNvbG9yKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgMjEwLCAxMjAsIDApJyk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGkgJSAyID09PSAwID8gMi4xIDogMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh3clgsIHdyWSk7XG4gICAgICBjdHgubGluZVRvKHgyLCB5Mik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ29yZSBkaXNjIG9mIFdvbGYtUmF5ZXQgc3RhclxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMod3JYLCB3clksIDcuNSAqIHdyUHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gMi4gTy1UeXBlIENvbXBhbmlvbiBTdGFyXG4gICAgY29uc3Qgb0hhbG9SID0gMjYgKyBzaW0ucGVyaWFzdHJvblByb3hpbWl0eSAqIDEyO1xuICAgIGNvbnN0IG9IYWxvID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KG9YLCBvWSwgMSwgb1gsIG9ZLCBvSGFsb1IpO1xuICAgIG9IYWxvLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAxKScpO1xuICAgIG9IYWxvLmFkZENvbG9yU3RvcCgwLjI4LCAncmdiYSgxMzgsIDIxOCwgMjU1LCAwLjkyKScpO1xuICAgIG9IYWxvLmFkZENvbG9yU3RvcCgwLjY1LCAncmdiYSg3MiwgMTUyLCAyNTUsIDAuMjgpJyk7XG4gICAgb0hhbG8uYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDcyLCAxNTIsIDI1NSwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gb0hhbG87XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMob1gsIG9ZLCBvSGFsb1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZWFmOGZmJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhvWCwgb1ksIDUuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ29tcGFjdCBzdGFyIGxhYmVscyBkdXJpbmcgZWFybHkgZ2FtZXBsYXkvdHV0b3JpYWwgc28gc3R1ZGVudHMgY2xlYXJseSBzZWUgYm90aCBzdGFyc1xuICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycgJiYgKHNpbS50dXRvcmlhbEFjdGl2ZSB8fCBzaW0uc2hlbGxzRm9yZ2VkIDwgMikpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI0NSwgMjE1LCAwLjg1KSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoJ1dvbGYtUmF5ZXQgU3RhcicsIHdyWCwgd3JZIC0gMjIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE2MCwgMjI4LCAyNTUsIDAuOSknO1xuICAgICAgY3R4LmZpbGxUZXh0KCdPLVN0YXInLCBvWCwgb1kgLSAxNik7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEZJTFRFUl9MQUJFTFMsXG4gIEdMT1NTQVJZX1RFUk1TLFxuICBUQVJHRVRfU0hFTExTLFxuICBUVVRPUklBTF9TVEVQUyxcbiAgZ2V0R2xvc3NhcnlUZXJtLFxufSBmcm9tICcuL2VkdWNhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEJpbmFyeVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbSc7XG5pbXBvcnQgdHlwZSB7IFNhdmVkUHJvZ3Jlc3MsIFNpbVNuYXBzaG90LCBXYXZlbGVuZ3RoRmlsdGVyIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlIYW5kbGVycyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvblNldFNwZWVkOiAobXVsdDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkZvcmdlSG9sZENoYW5nZTogKGhvbGRpbmc6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uQ3ljbGVGaWx0ZXI6ICgpID0+IFdhdmVsZW5ndGhGaWx0ZXI7XG4gIG9uVG9nZ2xlVGVsZW1ldHJ5OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZVRyYWNrZXI6ICgpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxOZXh0OiAoKSA9PiB2b2lkO1xuICBvblR1dG9yaWFsU2tpcDogKCkgPT4gdm9pZDtcbiAgb25FbnRlclNhbmRib3g6ICgpID0+IHZvaWQ7XG4gIG9uVWlDbGljazogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5VUkge1xuICBwcml2YXRlIGhhbmRsZXJzOiBVSUhhbmRsZXJzO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlcjogYm9vbGVhbjtcblxuICAvLyBDYWNoZWQgRE9NIHJlZnNcbiAgcHJpdmF0ZSB0aXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSE7XG4gIHByaXZhdGUgdGl0bGVCZXN0UmVjb3JkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3QtcmVjb3JkJykhO1xuICBwcml2YXRlIHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290JykhO1xuXG4gIHByaXZhdGUgaHVkU2hlbGxzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zaGVsbHMnKSE7XG4gIHByaXZhdGUgaHVkWWVhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQteWVhcicpITtcbiAgcHJpdmF0ZSBodWRQaGFzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGhhc2UnKSE7XG4gIHByaXZhdGUgaHVkUHJveEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb3gtZmlsbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSBzcGVlZEJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuc3BlZWQtYnRuJykpO1xuXG4gIHByaXZhdGUgZm9yZ2VCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZm9yZ2UtYnRuJykhO1xuICBwcml2YXRlIGZvcmdlQnRuTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZm9yZ2UtYnRuLWxhYmVsJykhO1xuICBwcml2YXRlIGZvcmdlQnRuU3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZvcmdlLWJ0bi1zdWInKSE7XG5cbiAgcHJpdmF0ZSB0ZWxlbWV0cnlQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlbWV0cnktcGFuZWwnKSE7XG4gIHByaXZhdGUgdGVsZVdyV2luZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLXdyLXdpbmQnKSE7XG4gIHByaXZhdGUgdGVsZU9XaW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtby13aW5kJykhO1xuICBwcml2YXRlIHRlbGVTZXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVsZS1zZXAnKSE7XG4gIHByaXZhdGUgdGVsZVRlbXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVsZS10ZW1wJykhO1xuICBwcml2YXRlIHRlbGVEdXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtZHVzdCcpITtcblxuICBwcml2YXRlIGJ0bkZpbHRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmlsdGVyJykhO1xuICBwcml2YXRlIGJ0blRlbGVtZXRyeVRvZ2dsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGVsZW1ldHJ5LXRvZ2dsZScpITtcbiAgcHJpdmF0ZSBidG5UcmFja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10cmFja2VyJykhO1xuICBwcml2YXRlIGJ0bkp3c3RSZW9wZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWp3c3QtcmVvcGVuJykhO1xuICBwcml2YXRlIHRvb2xzTG9ja2VkSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29scy1sb2NrZWQtaGludCcpITtcblxuICBwcml2YXRlIHN0YXR1c0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYmFubmVyJykhO1xuICBwcml2YXRlIHN0YXR1c1RpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGNvbmNlcHRQb3B1cCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXBvcHVwJykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICBwcml2YXRlIGNvbmNlcHRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpITtcbiAgcHJpdmF0ZSBzaG93bkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbFdpemFyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC13aXphcmQnKSE7XG4gIHByaXZhdGUgdHV0U3RlcEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1zdGVwLWJhZGdlJykhO1xuICBwcml2YXRlIHR1dFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10aXRsZScpITtcbiAgcHJpdmF0ZSB0dXRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1ib2R5JykhO1xuICBwcml2YXRlIHR1dEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LWhpbnQnKSE7XG4gIHByaXZhdGUgYnRuVHV0TmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LW5leHQnKSE7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuXG4gIHByaXZhdGUgandzdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2p3c3QtbW9kYWwnKSE7XG4gIHByaXZhdGUgandzdFNjb3JlVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2p3c3Qtc2NvcmUtdmFsJykhO1xuXG4gIGNvbnN0cnVjdG9yKGhhbmRsZXJzOiBVSUhhbmRsZXJzKSB7XG4gICAgdGhpcy5oYW5kbGVycyA9IGhhbmRsZXJzO1xuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBHTE9TU0FSWV9URVJNUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGgzPiR7aXRlbS50ZXJtfTwvaDM+XG4gICAgICAgIDxwPiR7aXRlbS5zaG9ydERlZn08L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1mYWN0XCI+JHtpdGVtLmZ1bkZhY3R9PC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRpdGxlLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5nbG9zc2FyeU1vZGFsKSB7XG4gICAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2hvd25Db25jZXB0cy5jbGVhcigpO1xuICAgICAgdGhpcy5oaWRlQ29uY2VwdFBvcHVwKCk7XG4gICAgICB0aGlzLmNsb3NlSndzdE1vZGFsKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uUmVzdGFydCgpO1xuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy5zcGVlZEJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgICAgY29uc3Qgc3BlZWQgPSBOdW1iZXIoYnRuLmRhdGFzZXQuc3BlZWQgPz8gJzEnKTtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vblNldFNwZWVkKHNwZWVkKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFByaW1hcnkgRm9yZ2UgU2hvY2sgYnV0dG9uIChzdXBwb3J0cyB0b3VjaCBhbmQgbW91c2UgaG9sZClcbiAgICBjb25zdCBzdGFydEhvbGQgPSAoZTogRXZlbnQpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuZm9yZ2VCdG4uY2xhc3NMaXN0LmFkZCgnaG9sZGluZycpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vbkZvcmdlSG9sZENoYW5nZSh0cnVlKTtcbiAgICB9O1xuICAgIGNvbnN0IGVuZEhvbGQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmZvcmdlQnRuLmNsYXNzTGlzdC5yZW1vdmUoJ2hvbGRpbmcnKTtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25Gb3JnZUhvbGRDaGFuZ2UoZmFsc2UpO1xuICAgIH07XG5cbiAgICB0aGlzLmZvcmdlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgc3RhcnRIb2xkKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kSG9sZCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmRIb2xkKTtcblxuICAgIC8vIFVubG9ja2VkIGFzdHJvcGh5c2ljcyB0b29sc1xuICAgIHRoaXMuYnRuRmlsdGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLmhhbmRsZXJzLm9uQ3ljbGVGaWx0ZXIoKTtcbiAgICAgIHRoaXMuYnRuRmlsdGVyLnRleHRDb250ZW50ID0gRklMVEVSX0xBQkVMU1tuZXh0XTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVGVsZW1ldHJ5VG9nZ2xlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25Ub2dnbGVUZWxlbWV0cnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHJhY2tlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlVHJhY2tlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Kd3N0UmVvcGVuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuandzdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29uY2VwdCBwb3AtdXAgYWN0aW9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmhpZGVDb25jZXB0UG9wdXAoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtbW9yZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmhpZGVDb25jZXB0UG9wdXAoKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCB3aXphcmQgYWN0aW9uc1xuICAgIHRoaXMuYnRuVHV0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVHV0b3JpYWxOZXh0KCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVHV0b3JpYWxTa2lwKCk7XG4gICAgfSk7XG5cbiAgICAvLyBKV1NUIDE3LVNoZWxsIENvbXBhcmlzb24gTW9kYWxcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWp3c3QtY2xvc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUp3c3RNb2RhbCgpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vbkVudGVyU2FuZGJveCgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tandzdC1zYW5kYm94Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VKd3N0TW9kYWwoKTtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25FbnRlclNhbmRib3goKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWp3c3QtcmVzdGFydCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnNob3duQ29uY2VwdHMuY2xlYXIoKTtcbiAgICAgIHRoaXMuY2xvc2VKd3N0TW9kYWwoKTtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25SZXN0YXJ0KCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2F2ZWRSZWNvcmQoc2F2ZWQ6IFNhdmVkUHJvZ3Jlc3MpOiB2b2lkIHtcbiAgICBpZiAoc2F2ZWQuYmVzdFNoZWxscyA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0UmVjb3JkLmlubmVySFRNTCA9IGA8c3Ryb25nPkJlc3Q6PC9zdHJvbmc+ICR7c2F2ZWQuYmVzdFNoZWxsc30gLyAke1RBUkdFVF9TSEVMTFN9IFNoZWxsc2A7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0UmVjb3JkLmlubmVySFRNTCA9ICc8c3Ryb25nPkpXU1QgTUlSSTwvc3Ryb25nPiBTY2llbmNlIFNpbSc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZU11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPRkYnIDogJ1NvdW5kOiBPTic7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFtdXRlZCk7XG4gIH1cblxuICBwdWJsaWMgb3Blbkdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93SndzdE1vZGFsKGF2Z1F1YWxpdHk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuandzdFNjb3JlVmFsLnRleHRDb250ZW50ID0gYCR7YXZnUXVhbGl0eX0lYDtcbiAgICB0aGlzLmp3c3RNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUp3c3RNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmp3c3RNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93QmFubmVyKG1lc3NhZ2U6IHN0cmluZywgZHVyYXRpb25NcyA9IDI2MDApOiB2b2lkIHtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuc3RhdHVzVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5zdGF0dXNUaW1lcik7XG4gICAgfVxuICAgIHRoaXMuc3RhdHVzVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3RhdHVzVGltZXIgPSBudWxsO1xuICAgIH0sIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDb25jZXB0UG9wdXAodGVybUlkOiBzdHJpbmcsIHR1dG9yaWFsQWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHR1dG9yaWFsQWN0aXZlIHx8IHRoaXMuc2hvd25Db25jZXB0cy5oYXModGVybUlkKSkgcmV0dXJuO1xuICAgIGNvbnN0IHRlcm0gPSBnZXRHbG9zc2FyeVRlcm0odGVybUlkKTtcbiAgICBpZiAoIXRlcm0pIHJldHVybjtcbiAgICB0aGlzLnNob3duQ29uY2VwdHMuYWRkKHRlcm1JZCk7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSB0ZXJtLnRlcm07XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGAke3Rlcm0uc2hvcnREZWZ9ICR7dGVybS5mdW5GYWN0fWA7XG4gICAgdGhpcy5jb25jZXB0UG9wdXAuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUNvbmNlcHRQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRQb3B1cC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jKHNpbTogQmluYXJ5U2ltdWxhdGlvbiwgc25hcDogU2ltU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RpdGxlID0gc25hcC5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG4gICAgaWYgKGlzVGl0bGUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxXaXphcmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVG9wIEhVRCBjb3VudGVyc1xuICAgIGNvbnN0IHNoZWxsVGV4dCA9IHNuYXAuc2FuZGJveE1vZGVcbiAgICAgID8gYCR7c25hcC5zaGVsbHNGb3JnZWR9IChTYW5kYm94KWBcbiAgICAgIDogYCR7c25hcC5zaGVsbHNGb3JnZWR9IC8gJHtzbmFwLnRhcmdldFNoZWxsc31gO1xuICAgIHRoaXMuaHVkU2hlbGxzLnRleHRDb250ZW50ID0gc2hlbGxUZXh0O1xuICAgIHRoaXMuaHVkWWVhci50ZXh0Q29udGVudCA9IGBZciAke3NuYXAub3JiaXRhbFllYXIudG9GaXhlZCgxKX1gO1xuICAgIHRoaXMuaHVkUGhhc2UudGV4dENvbnRlbnQgPSBzbmFwLnBoYXNlTGFiZWw7XG4gICAgdGhpcy5odWRQaGFzZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHQnLCBzbmFwLmluUGVyaWFzdHJvbldpbmRvdyk7XG4gICAgdGhpcy5odWRQcm94RmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQoc25hcC5wZXJpYXN0cm9uUHJveGltaXR5ICogMTAwKX0lYDtcblxuICAgIC8vIFNwZWVkIGJ1dHRvbnMgYWN0aXZlIHN0YXRlXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy5zcGVlZEJ1dHRvbnMpIHtcbiAgICAgIGNvbnN0IHNwZCA9IE51bWJlcihidG4uZGF0YXNldC5zcGVlZCA/PyAnMScpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNuYXAuc3BlZWRNdWx0aXBsaWVyID09PSBzcGQpO1xuICAgIH1cblxuICAgIC8vIFByaW1hcnkgRm9yZ2UgU2hvY2sgYnV0dG9uIGR5bmFtaWMgc3RhdGVcbiAgICBjb25zdCBjYW5Gb3JnZSA9IHNuYXAuaW5QZXJpYXN0cm9uV2luZG93ICYmICFzbmFwLmZvcmdlZFRoaXNPcmJpdDtcbiAgICB0aGlzLmZvcmdlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2luLXdpbmRvdycsIGNhbkZvcmdlKTtcbiAgICBpZiAoY2FuRm9yZ2UpIHtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoc25hcC5zaG9ja0NoYXJnZSAqIDEwMCk7XG4gICAgICB0aGlzLmZvcmdlQnRuTGFiZWwudGV4dENvbnRlbnQgPSBwY3QgPiAwID8gYEZPQ1VTSU5HIFNIT0NLICR7cGN0fSVgIDogJ0ZPUkdFIERVU1QgU0hFTEwhJztcbiAgICAgIHRoaXMuZm9yZ2VCdG5TdWIudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlUG9pbnRlciA/ICdQcmVzcyAmIEhvbGQgTm93IScgOiAnSG9sZCBTUEFDRSBvciBIb2xkIEJ1dHRvbic7XG4gICAgfSBlbHNlIGlmIChzbmFwLmZvcmdlZFRoaXNPcmJpdCAmJiBzbmFwLmluUGVyaWFzdHJvbldpbmRvdykge1xuICAgICAgdGhpcy5mb3JnZUJ0bkxhYmVsLnRleHRDb250ZW50ID0gJ1NIRUxMIElHTklURUQhJztcbiAgICAgIHRoaXMuZm9yZ2VCdG5TdWIudGV4dENvbnRlbnQgPSAnQ2FyYm9uIGR1c3QgZXhwYW5kaW5nIG91dHdhcmQnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZvcmdlQnRuTGFiZWwudGV4dENvbnRlbnQgPSAnV0FJVCBGT1IgUEVSSUFTVFJPTic7XG4gICAgICB0aGlzLmZvcmdlQnRuU3ViLnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnVGFwIFNwZWVkIDJ4IC8gNHggdG8gRmFzdC1Gb3J3YXJkJyA6ICdIb2xkIFNQQUNFIGluc2lkZSBHb2xkZW4gQXJjJztcbiAgICB9XG5cbiAgICAvLyBVbmxvY2tlZCB0b29scyBiYXJcbiAgICB0aGlzLmJ0bkZpbHRlci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc25hcC51bmxvY2tlZFRvb2xzLmZpbHRlcik7XG4gICAgdGhpcy5idG5GaWx0ZXIudGV4dENvbnRlbnQgPSBGSUxURVJfTEFCRUxTW3NuYXAuZmlsdGVyXTtcblxuICAgIHRoaXMuYnRuVGVsZW1ldHJ5VG9nZ2xlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzbmFwLnVubG9ja2VkVG9vbHMudGVsZW1ldHJ5KTtcbiAgICB0aGlzLmJ0blRlbGVtZXRyeVRvZ2dsZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnRlbGVtZXRyeUVuYWJsZWQpO1xuICAgIHRoaXMudGVsZW1ldHJ5UGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNuYXAudW5sb2NrZWRUb29scy50ZWxlbWV0cnkgfHwgIXNuYXAudGVsZW1ldHJ5RW5hYmxlZCk7XG4gICAgdGhpcy50ZWxlbWV0cnlQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdtb2JpbGUtb3BlbicsIHNuYXAudW5sb2NrZWRUb29scy50ZWxlbWV0cnkgJiYgc25hcC50ZWxlbWV0cnlFbmFibGVkKTtcblxuICAgIHRoaXMuYnRuVHJhY2tlci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc25hcC51bmxvY2tlZFRvb2xzLnRyYWNrZXIpO1xuICAgIHRoaXMuYnRuVHJhY2tlci50ZXh0Q29udGVudCA9IHNuYXAudHJhY2tlckVuYWJsZWQgPyAnVHJhY2tlcjogT04nIDogJ1RyYWNrZXI6IE9GRic7XG4gICAgdGhpcy5idG5UcmFja2VyLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNuYXAudHJhY2tlckVuYWJsZWQpO1xuXG4gICAgdGhpcy5idG5Kd3N0UmVvcGVuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzbmFwLnNhbmRib3hNb2RlKTtcblxuICAgIGlmICghc25hcC51bmxvY2tlZFRvb2xzLmZpbHRlcikge1xuICAgICAgdGhpcy50b29sc0xvY2tlZEhpbnQudGV4dENvbnRlbnQgPSBgRmlsdGVyIHVubG9ja3MgYXQgMyBzaGVsbHNgO1xuICAgICAgdGhpcy50b29sc0xvY2tlZEhpbnQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIGlmICghc25hcC51bmxvY2tlZFRvb2xzLnRlbGVtZXRyeSkge1xuICAgICAgdGhpcy50b29sc0xvY2tlZEhpbnQudGV4dENvbnRlbnQgPSBgVGVsZW1ldHJ5IGF0IDggc2hlbGxzYDtcbiAgICAgIHRoaXMudG9vbHNMb2NrZWRIaW50LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSBpZiAoIXNuYXAudW5sb2NrZWRUb29scy50cmFja2VyKSB7XG4gICAgICB0aGlzLnRvb2xzTG9ja2VkSGludC50ZXh0Q29udGVudCA9IGBUcmFja2VyIGF0IDEzIHNoZWxsc2A7XG4gICAgICB0aGlzLnRvb2xzTG9ja2VkSGludC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50b29sc0xvY2tlZEhpbnQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gTGl2ZSBUZWxlbWV0cnkgbnVtYmVyc1xuICAgIGlmIChzbmFwLnVubG9ja2VkVG9vbHMudGVsZW1ldHJ5ICYmIHNuYXAudGVsZW1ldHJ5RW5hYmxlZCkge1xuICAgICAgdGhpcy50ZWxlV3JXaW5kLnRleHRDb250ZW50ID0gYCR7c25hcC53cldpbmRLbXMudG9Mb2NhbGVTdHJpbmcoKX0ga20vc2A7XG4gICAgICB0aGlzLnRlbGVPV2luZC50ZXh0Q29udGVudCA9IGAke3NuYXAub1dpbmRLbXMudG9Mb2NhbGVTdHJpbmcoKX0ga20vc2A7XG4gICAgICB0aGlzLnRlbGVTZXAudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNlcGFyYXRpb25BVS50b0ZpeGVkKDEpfSBBVWA7XG4gICAgICB0aGlzLnRlbGVUZW1wLnRleHRDb250ZW50ID0gYCR7c25hcC5zaG9ja1RlbXBNS30gTUtgO1xuICAgICAgdGhpcy50ZWxlRHVzdC50ZXh0Q29udGVudCA9IGAke3NuYXAuZHVzdFNwZWVkS21zLnRvTG9jYWxlU3RyaW5nKCl9IGttL3NgO1xuICAgIH1cblxuICAgIC8vIEludGVyYWN0aXZlIFR1dG9yaWFsIFdpemFyZFxuICAgIGlmIChzaW0udHV0b3JpYWxBY3RpdmUgJiYgc2ltLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3NpbS50dXRvcmlhbFN0ZXBdO1xuICAgICAgdGhpcy50dXRvcmlhbFdpemFyZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudHV0U3RlcEJhZGdlLnRleHRDb250ZW50ID0gYFNURVAgJHtzaW0udHV0b3JpYWxTdGVwICsgMX0gT0YgJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICAgIHRoaXMudHV0VGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgICAgdGhpcy50dXRCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgICAgdGhpcy50dXRIaW50LnRleHRDb250ZW50ID0gc3RlcC5oaW50O1xuICAgICAgaWYgKHN0ZXAucmVxdWlyZXNGb3JnZSkge1xuICAgICAgICB0aGlzLmJ0blR1dE5leHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmJ0blR1dE5leHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgc2ltLnR1dG9yaWFsU3RlcCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdTdGFydCBPYnNlcnZpbmchJyA6ICdOZXh0JztcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbFdpemFyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgT2JzZXJ2YXRvcnlBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgRklMVEVSX09SREVSLCBUQVJHRVRfU0hFTExTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vZWR1Y2F0aW9uJztcbmltcG9ydCB7IE9ic2VydmF0b3J5UmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IEJpbmFyeVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIFNhdmVkUHJvZ3Jlc3MsIFdhdmVsZW5ndGhGaWx0ZXIgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IE9ic2VydmF0b3J5VUkgfSBmcm9tICcuL3VpJztcblxuY29uc3QgU0FWRV9LRVkgPSAnY29zbWljX2R1c3RfcGlud2hlZWxfcHJvZ3Jlc3MnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVkUHJvZ3Jlc3MgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGJlc3RTaGVsbHM6IDAsXG4gIHRvdGFsU2hlbGxzRXZlcjogMCxcbiAgY29tcGxldGVkSldTVDogZmFsc2UsXG4gIHR1dG9yaWFsRG9uZTogZmFsc2UsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGN1cmF0ZWQgb2ZmbGluZSBPRkwgZm9udHMgc28gY2FudmFzIHR5cG9ncmFwaHkgcmVuZGVycyBjcmlzcGx5XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgaWYgKCFjYW52YXMpIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjc2ltLWNhbnZhcycpO1xuXG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IE9ic2VydmF0b3J5UmVuZGVyZXIoY2FudmFzKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgT2JzZXJ2YXRvcnlBdWRpbygpO1xuXG4gIGxldCBzYXZlZFByb2dyZXNzOiBTYXZlZFByb2dyZXNzID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgbGV0IHNwYWNlSGVsZCA9IGZhbHNlO1xuICBsZXQgcG9pbnRlckNhbnZhc0hlbGQgPSBmYWxzZTtcbiAgbGV0IGJ1dHRvbkhlbGQgPSBmYWxzZTtcbiAgbGV0IGdhbWVwYWRIZWxkID0gZmFsc2U7XG5cbiAgY29uc3QgdXBkYXRlSG9sZFN0YXRlID0gKCkgPT4ge1xuICAgIHNpbS5zZXRIb2xkaW5nKHNwYWNlSGVsZCB8fCBwb2ludGVyQ2FudmFzSGVsZCB8fCBidXR0b25IZWxkIHx8IGdhbWVwYWRIZWxkKTtcbiAgfTtcblxuICBjb25zdCBwZXJzaXN0UHJvZ3Jlc3MgPSAoKSA9PiB7XG4gICAgc2F2ZWRQcm9ncmVzcy5iZXN0U2hlbGxzID0gTWF0aC5tYXgoc2F2ZWRQcm9ncmVzcy5iZXN0U2hlbGxzLCBzaW0uc2hlbGxzRm9yZ2VkKTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgc2F2ZWRQcm9ncmVzcyk7XG4gIH07XG5cbiAgY29uc3Qgc2ltID0gbmV3IEJpbmFyeVNpbXVsYXRpb24oe1xuICAgIG9uU2hlbGxGb3JnZWQ6IChzaGVsbE51bWJlciwgcXVhbGl0eSwgaXNQZXJmZWN0KSA9PiB7XG4gICAgICBhdWRpby5wbGF5U2hlbGxGb3JnZWQoc2hlbGxOdW1iZXIsIHF1YWxpdHkpO1xuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlKGlzUGVyZmVjdCA/IFsxOCwgMjUsIDIyXSA6IDE1KTtcbiAgICAgIH1cblxuICAgICAgc2F2ZWRQcm9ncmVzcy50b3RhbFNoZWxsc0V2ZXIgKz0gMTtcbiAgICAgIHNhdmVkUHJvZ3Jlc3MuYmVzdFNoZWxscyA9IE1hdGgubWF4KHNhdmVkUHJvZ3Jlc3MuYmVzdFNoZWxscywgc2hlbGxOdW1iZXIpO1xuXG4gICAgICAvLyBBZHZhbmNlIGhhbmRzLW9uIHR1dG9yaWFsIHN0ZXAgYXV0b21hdGljYWxseSB3aGVuIGZpcnN0IHNoZWxsIGlzIGZvcmdlZCFcbiAgICAgIGlmIChzaW0udHV0b3JpYWxBY3RpdmUgJiYgc2ltLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgICBzaW0udHV0b3JpYWxTdGVwID0gMztcbiAgICAgICAgdWkuc2hvd0Jhbm5lcignQ2FyYm9uIER1c3QgU2hlbGwgIzEgRm9yZ2VkISBXYXRjaCBpdCBleHBhbmQhJywgMzAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBxdWFsaXR5VGFnID0gaXNQZXJmZWN0ID8gJ1BFUkZFQ1QgQUxJR05NRU5UIScgOiBgJHtNYXRoLnJvdW5kKHF1YWxpdHkgKiAxMDApfSUgQWxpZ25tZW50YDtcbiAgICAgICAgdWkuc2hvd0Jhbm5lcihgU2hlbGwgIyR7c2hlbGxOdW1iZXJ9IEZvcmdlZCBcdTIwMTQgJHtxdWFsaXR5VGFnfWAsIDIzMDApO1xuICAgICAgfVxuXG4gICAgICAvLyBUcmlnZ2VyIGFjY2Vzc2libGUgY29uY2VwdCBwb3AtdXBzIGF0IG5hdHVyYWwgZWR1Y2F0aW9uYWwgbW9tZW50c1xuICAgICAgaWYgKHNoZWxsTnVtYmVyID09PSAyKSB7XG4gICAgICAgIHVpLnRyaWdnZXJDb25jZXB0UG9wdXAoJ2R1c3Qtc2hlbGwnLCBzaW0udHV0b3JpYWxBY3RpdmUpO1xuICAgICAgfSBlbHNlIGlmIChzaGVsbE51bWJlciA9PT0gNSkge1xuICAgICAgICB1aS50cmlnZ2VyQ29uY2VwdFBvcHVwKCdkaWZmcmFjdGlvbi1zcGlrZXMnLCBzaW0udHV0b3JpYWxBY3RpdmUpO1xuICAgICAgfSBlbHNlIGlmIChzaGVsbE51bWJlciA9PT0gMTApIHtcbiAgICAgICAgdWkudHJpZ2dlckNvbmNlcHRQb3B1cCgncmFkaWF0aW9uLXByZXNzdXJlJywgc2ltLnR1dG9yaWFsQWN0aXZlKTtcbiAgICAgIH1cblxuICAgICAgcGVyc2lzdFByb2dyZXNzKCk7XG4gICAgfSxcbiAgICBvblRvb2xVbmxvY2tlZDogKHRvb2wpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXlUb29sVW5sb2NrKCk7XG4gICAgICBpZiAodG9vbCA9PT0gJ2ZpbHRlcicpIHtcbiAgICAgICAgdWkuc2hvd0Jhbm5lcignVU5MT0NLRUQ6IEluZnJhcmVkIFdhdmVsZW5ndGggRmlsdGVyIChUcnkgTUlSSSB2cyBPcHRpY2FsISknLCAzNjAwKTtcbiAgICAgICAgdWkudHJpZ2dlckNvbmNlcHRQb3B1cCgnbWlkLWluZnJhcmVkJywgc2ltLnR1dG9yaWFsQWN0aXZlKTtcbiAgICAgIH0gZWxzZSBpZiAodG9vbCA9PT0gJ3RlbGVtZXRyeScpIHtcbiAgICAgICAgdWkuc2hvd0Jhbm5lcignVU5MT0NLRUQ6IExpdmUgV2luZCBUZWxlbWV0cnkgJiBTaG9jayBSZWFkb3V0IScsIDM0MDApO1xuICAgICAgICB1aS50cmlnZ2VyQ29uY2VwdFBvcHVwKCdzaG9jay16b25lJywgc2ltLnR1dG9yaWFsQWN0aXZlKTtcbiAgICAgIH0gZWxzZSBpZiAodG9vbCA9PT0gJ3RyYWNrZXInKSB7XG4gICAgICAgIHVpLnNob3dCYW5uZXIoJ1VOTE9DS0VEOiBEdXN0IEV4cGFuc2lvbiBUcmFja2VyIChDb3NtaWMgVHJlZSBSaW5ncyEpJywgMzQwMCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBvbk1pbGVzdG9uZVJlYWNoZWQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXlNaWxlc3RvbmVGYW5mYXJlKCk7XG4gICAgICBzYXZlZFByb2dyZXNzLmNvbXBsZXRlZEpXU1QgPSB0cnVlO1xuICAgICAgc2F2ZWRQcm9ncmVzcy5iZXN0U2hlbGxzID0gTWF0aC5tYXgoc2F2ZWRQcm9ncmVzcy5iZXN0U2hlbGxzLCBUQVJHRVRfU0hFTExTKTtcbiAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgY29uc3Qgc25hcCA9IHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgICAgdWkuc2hvd0p3c3RNb2RhbChzbmFwLmF2Z1F1YWxpdHkpO1xuICAgIH0sXG4gICAgb25QZXJpYXN0cm9uRW50ZXJlZDogKCkgPT4ge1xuICAgICAgaWYgKHNpbS5zaGVsbHNGb3JnZWQgPT09IDAgJiYgIXNpbS50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgICB1aS50cmlnZ2VyQ29uY2VwdFBvcHVwKCdwZXJpYXN0cm9uJywgZmFsc2UpO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25NaXNzZWRXaW5kb3c6ICgpID0+IHtcbiAgICAgIHVpLnNob3dCYW5uZXIoJ1Blcmlhc3Ryb24gcGFzc2VkIFx1MjAxNCBob2xkIGluc2lkZSB0aGUgZ29sZGVuIGFyYyBvbiB0aGUgbmV4dCBvcmJpdCEnLCAyNDAwKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCB1aSA9IG5ldyBPYnNlcnZhdG9yeVVJKHtcbiAgICBvblN0YXJ0OiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2soKTtcbiAgICAgIHNpbS5zdGFydE5ld0dhbWUoIXNhdmVkUHJvZ3Jlc3MudHV0b3JpYWxEb25lKTtcbiAgICAgIHVpLnVwZGF0ZU11dGVMYWJlbChhdWRpby5pc011dGVkKCkpO1xuICAgICAgdWkuc3luYyhzaW0sIHNpbS5nZXRTbmFwc2hvdCgpKTtcbiAgICB9LFxuICAgIG9uUmVzdGFydDogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrKCk7XG4gICAgICBzaW0uc3RhcnROZXdHYW1lKGZhbHNlKTtcbiAgICAgIHVpLnNob3dCYW5uZXIoJ05ldyBXUiAxNDAgT3JiaXQgSW5pdGlhbGl6ZWQnLCAxODAwKTtcbiAgICAgIHVpLnN5bmMoc2ltLCBzaW0uZ2V0U25hcHNob3QoKSk7XG4gICAgfSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgIHJldHVybiBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgfSxcbiAgICBvblNldFNwZWVkOiAobXVsdCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrKCk7XG4gICAgICBzaW0uc2V0U3BlZWQobXVsdCk7XG4gICAgfSxcbiAgICBvbkZvcmdlSG9sZENoYW5nZTogKGhvbGRpbmcpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgYnV0dG9uSGVsZCA9IGhvbGRpbmc7XG4gICAgICB1cGRhdGVIb2xkU3RhdGUoKTtcbiAgICB9LFxuICAgIG9uQ3ljbGVGaWx0ZXI6ICgpID0+IHtcbiAgICAgIGNvbnN0IGlkeCA9IEZJTFRFUl9PUkRFUi5pbmRleE9mKHNpbS5maWx0ZXIpO1xuICAgICAgY29uc3QgbmV4dDogV2F2ZWxlbmd0aEZpbHRlciA9IEZJTFRFUl9PUkRFUlsoaWR4ICsgMSkgJSBGSUxURVJfT1JERVIubGVuZ3RoXTtcbiAgICAgIHNpbS5maWx0ZXIgPSBuZXh0O1xuICAgICAgcmV0dXJuIG5leHQ7XG4gICAgfSxcbiAgICBvblRvZ2dsZVRlbGVtZXRyeTogKCkgPT4ge1xuICAgICAgc2ltLnRlbGVtZXRyeUVuYWJsZWQgPSAhc2ltLnRlbGVtZXRyeUVuYWJsZWQ7XG4gICAgfSxcbiAgICBvblRvZ2dsZVRyYWNrZXI6ICgpID0+IHtcbiAgICAgIHNpbS50cmFja2VyRW5hYmxlZCA9ICFzaW0udHJhY2tlckVuYWJsZWQ7XG4gICAgfSxcbiAgICBvblR1dG9yaWFsTmV4dDogKCkgPT4ge1xuICAgICAgc2ltLnR1dG9yaWFsU3RlcCArPSAxO1xuICAgICAgaWYgKHNpbS50dXRvcmlhbFN0ZXAgPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICAgIHNpbS50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICBzYXZlZFByb2dyZXNzLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgICB1aS5zaG93QmFubmVyKCdUdXRvcmlhbCBjb21wbGV0ZSEgRm9yZ2UgYWxsIDE3IGNhcmJvbiBkdXN0IHNoZWxscyEnLCAyODAwKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uVHV0b3JpYWxTa2lwOiAoKSA9PiB7XG4gICAgICBzaW0udHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHNhdmVkUHJvZ3Jlc3MudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH0sXG4gICAgb25FbnRlclNhbmRib3g6ICgpID0+IHtcbiAgICAgIHNpbS5zYW5kYm94TW9kZSA9IHRydWU7XG4gICAgICBzaW0uc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgaWYgKHNpbS5zcGVlZE11bHRpcGxpZXIgPT09IDApIHNpbS5zcGVlZE11bHRpcGxpZXIgPSAxO1xuICAgICAgdWkuc2hvd0Jhbm5lcignU2FuZGJveCBNb2RlIEFjdGl2ZSBcdTIwMTQgS2VlcCBmb3JnaW5nICYgZXhwbG9yaW5nIEpXU1QgZmlsdGVycyEnLCAzMDAwKTtcbiAgICB9LFxuICAgIG9uVWlDbGljazogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrKCk7XG4gICAgICBhdWRpby5wbGF5VWlDbGljaygpO1xuICAgIH0sXG4gIH0pO1xuXG4gIC8vIExvYWQgc2F2ZWQgbGlmZXRpbWUgcHJvZ3Jlc3MgYXN5bmNocm9ub3VzbHlcbiAgdm9pZCBsb2FkU3RhdGU8U2F2ZWRQcm9ncmVzcz4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSkudGhlbigobG9hZGVkKSA9PiB7XG4gICAgaWYgKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkID09PSAnb2JqZWN0Jykge1xuICAgICAgc2F2ZWRQcm9ncmVzcyA9IHtcbiAgICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgICAuLi5sb2FkZWQsXG4gICAgICAgIGJlc3RTaGVsbHM6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdFNoZWxscykgPyBsb2FkZWQuYmVzdFNoZWxscyA6IDAsXG4gICAgICAgIHRvdGFsU2hlbGxzRXZlcjogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC50b3RhbFNoZWxsc0V2ZXIpID8gbG9hZGVkLnRvdGFsU2hlbGxzRXZlciA6IDAsXG4gICAgICB9O1xuICAgICAgdWkuc2V0U2F2ZWRSZWNvcmQoc2F2ZWRQcm9ncmVzcyk7XG4gICAgfVxuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHNhdmVkUHJvZ3Jlc3MgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG5cbiAgLy8gRGlyZWN0IGNhbnZhcyBwb2ludGVyIGludGVyYWN0aW9uOiBwcmVzcyAmIGhvbGQgYW55d2hlcmUgb24gdGhlIGNhbnZhcyB0byBmb2N1cyB0aGUgc2hvY2sgem9uZVxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChzaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgYXVkaW8udW5sb2NrKCk7XG4gICAgcG9pbnRlckNhbnZhc0hlbGQgPSB0cnVlO1xuICAgIHVwZGF0ZUhvbGRTdGF0ZSgpO1xuICB9KTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICBpZiAocG9pbnRlckNhbnZhc0hlbGQpIHtcbiAgICAgIHBvaW50ZXJDYW52YXNIZWxkID0gZmFsc2U7XG4gICAgICB1cGRhdGVIb2xkU3RhdGUoKTtcbiAgICB9XG4gIH0pO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsICgpID0+IHtcbiAgICBpZiAocG9pbnRlckNhbnZhc0hlbGQpIHtcbiAgICAgIHBvaW50ZXJDYW52YXNIZWxkID0gZmFsc2U7XG4gICAgICB1cGRhdGVIb2xkU3RhdGUoKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIGNvbnRyb2xzIChTcGFjZSB0byBob2xkL2ZvY3VzIHNob2NrLCAxLzIvMy9QIGZvciBzcGVlZCwgRyBmb3IgZ2xvc3NhcnksIE0gZm9yIG11dGUpXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgYXVkaW8udW5sb2NrKCk7XG4gICAgICAgIHNwYWNlSGVsZCA9IHRydWU7XG4gICAgICAgIHVwZGF0ZUhvbGRTdGF0ZSgpO1xuICAgICAgfSBlbHNlIGlmIChzaW0uc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgYXVkaW8udW5sb2NrKCk7XG4gICAgICAgIHNpbS5zdGFydE5ld0dhbWUoIXNhdmVkUHJvZ3Jlc3MudHV0b3JpYWxEb25lKTtcbiAgICAgICAgdWkudXBkYXRlTXV0ZUxhYmVsKGF1ZGlvLmlzTXV0ZWQoKSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJzEnKSBzaW0uc2V0U3BlZWQoMSk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzInKSBzaW0uc2V0U3BlZWQoMik7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnIHx8IGUua2V5ID09PSAnNCcpIHNpbS5zZXRTcGVlZCg0KTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAncCcgfHwgZS5rZXkgPT09ICdQJykgc2ltLnNldFNwZWVkKHNpbS5wYXVzZWQgPyAxIDogMCk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ2cnIHx8IGUua2V5ID09PSAnRycpIHVpLm9wZW5HbG9zc2FyeSgpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB1aS51cGRhdGVNdXRlTGFiZWwoYXVkaW8udG9nZ2xlTXV0ZSgpKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnRXNjYXBlJykgdWkuY2xvc2VHbG9zc2FyeSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXVwJywgKGUpID0+IHtcbiAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICBzcGFjZUhlbGQgPSBmYWxzZTtcbiAgICAgIHVwZGF0ZUhvbGRTdGF0ZSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gUmVzcG9uc2l2ZSB2aWV3cG9ydCByZXNpemVcbiAgY29uc3Qgb25SZXNpemUgPSAoKSA9PiByZW5kZXJlci5yZXNpemUoKTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcblxuICAvLyBIYXJkd2FyZSBHYW1lcGFkIHBvbGxpbmdcbiAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKSA9PiB7XG4gICAgaWYgKCFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgbGV0IGFueVByZXNzZWQgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IHBhZCBvZiBwYWRzKSB7XG4gICAgICBpZiAoIXBhZCkgY29udGludWU7XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbN10/LnByZXNzZWQpIHtcbiAgICAgICAgYW55UHJlc3NlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhbnlQcmVzc2VkICE9PSBnYW1lcGFkSGVsZCkge1xuICAgICAgZ2FtZXBhZEhlbGQgPSBhbnlQcmVzc2VkO1xuICAgICAgdXBkYXRlSG9sZFN0YXRlKCk7XG4gICAgfVxuICB9O1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgYW5kIGluc3BlY3Rpb25cbiAgY29uc3QgZ2FtZUhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2ltLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICB9XG4gICAgICByZW5kZXJlci5yZW5kZXIoc2ltKTtcbiAgICAgIHVpLnN5bmMoc2ltLCBzaW0uZ2V0U25hcHNob3QoKSk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5zZXRTcGVlZCgwKTtcbiAgICAgIHVpLnN5bmMoc2ltLCBzaW0uZ2V0U25hcHNob3QoKSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0uc2V0U3BlZWQoMSk7XG4gICAgICB1aS5zeW5jKHNpbSwgc2ltLmdldFNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICBzaW0uc3RhcnROZXdHYW1lKCFzYXZlZFByb2dyZXNzLnR1dG9yaWFsRG9uZSk7XG4gICAgICB1aS5zeW5jKHNpbSwgc2ltLmdldFNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgZm9yZ2VOb3coKSB7XG4gICAgICBzaW0uaWduaXRlQ2FyYm9uRHVzdFNoZWxsKCk7XG4gICAgICByZW5kZXJlci5yZW5kZXIoc2ltKTtcbiAgICAgIHVpLnN5bmMoc2ltLCBzaW0uZ2V0U25hcHNob3QoKSk7XG4gICAgfSxcbiAgICBzZXRTcGVlZChtdWx0OiBudW1iZXIpIHtcbiAgICAgIHNpbS5zZXRTcGVlZChtdWx0KTtcbiAgICAgIHVpLnN5bmMoc2ltLCBzaW0uZ2V0U25hcHNob3QoKSk7XG4gICAgfSxcbiAgICBzZXRGaWx0ZXIoZmlsdGVyOiBXYXZlbGVuZ3RoRmlsdGVyKSB7XG4gICAgICBzaW0uZmlsdGVyID0gZmlsdGVyO1xuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbSk7XG4gICAgICB1aS5zeW5jKHNpbSwgc2ltLmdldFNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgc2tpcFR1dG9yaWFsKCkge1xuICAgICAgc2ltLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB1aS5zeW5jKHNpbSwgc2ltLmdldFNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgb3Blbkdsb3NzYXJ5KCkge1xuICAgICAgdWkub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSxcbiAgfTtcbiAgd2luZG93LmdhbWUgPSBnYW1lSGFuZGxlO1xuXG4gIC8vIE1haW4gYW5pbWF0aW9uIGxvb3BcbiAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IGxvb3AgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIChub3cgLSBsYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgbGFzdFRpbWUgPSBub3c7XG5cbiAgICBwb2xsR2FtZXBhZCgpO1xuICAgIHNpbS5zdGVwKGR0KTtcbiAgICBhdWRpby51cGRhdGVDb250aW51b3VzKFxuICAgICAgc2ltLnBlcmlhc3Ryb25Qcm94aW1pdHksXG4gICAgICBzaW0uc2hvY2tDaGFyZ2UsXG4gICAgICBzaW0uaG9sZGluZ1Nob2NrLFxuICAgICAgc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFzaW0ucGF1c2VkLFxuICAgICk7XG4gICAgcmVuZGVyZXIucmVuZGVyKHNpbSk7XG4gICAgdWkuc3luYyhzaW0sIHNpbS5nZXRTbmFwc2hvdCgpKTtcblxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcblxuICB1aS51cGRhdGVNdXRlTGFiZWwoYXVkaW8uaXNNdXRlZCgpKTtcbiAgcmVuZGVyZXIucmVuZGVyKHNpbSk7XG4gIHVpLnN5bmMoc2ltLCBzaW0uZ2V0U25hcHNob3QoKSk7XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNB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QVMsQ0FBQztBQUNkLFdBQUcsS0FBSyxLQUFLLElBQUksWUFBWSxDQUFDO0FBQUEsTUFDaEM7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLGFBQWEsQ0FBQyxjQUFjLFlBQVk7QUFDNUMsV0FBRyxLQUFLLEtBQUssSUFBSSxZQUFZLENBQUM7QUFBQSxNQUNoQztBQUFBLE1BQ0EsV0FBVztBQUNULFlBQUksc0JBQXNCO0FBQzFCLGlCQUFTLE9BQU8sR0FBRztBQUNuQixXQUFHLEtBQUssS0FBSyxJQUFJLFlBQVksQ0FBQztBQUFBLE1BQ2hDO0FBQUEsTUFDQSxTQUFTLE1BQWM7QUFDckIsWUFBSSxTQUFTLElBQUk7QUFDakIsV0FBRyxLQUFLLEtBQUssSUFBSSxZQUFZLENBQUM7QUFBQSxNQUNoQztBQUFBLE1BQ0EsVUFBVSxRQUEwQjtBQUNsQyxZQUFJLFNBQVM7QUFDYixpQkFBUyxPQUFPLEdBQUc7QUFDbkIsV0FBRyxLQUFLLEtBQUssSUFBSSxZQUFZLENBQUM7QUFBQSxNQUNoQztBQUFBLE1BQ0EsZUFBZTtBQUNiLFlBQUksaUJBQWlCO0FBQ3JCLFdBQUcsS0FBSyxLQUFLLElBQUksWUFBWSxDQUFDO0FBQUEsTUFDaEM7QUFBQSxNQUNBLGVBQWU7QUFDYixXQUFHLGFBQWE7QUFBQSxNQUNsQjtBQUFBLElBQ0Y7QUFDQSxXQUFPLE9BQU87QUFHZCxRQUFJLFdBQVcsWUFBWSxJQUFJO0FBQy9CLFVBQU0sT0FBTyxDQUFDLFFBQWdCO0FBQzVCLFlBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxLQUFLLElBQUksSUFBSSxNQUFNLFlBQVksR0FBSSxDQUFDO0FBQzlELGlCQUFXO0FBRVgsa0JBQVk7QUFDWixVQUFJLEtBQUssRUFBRTtBQUNYLFlBQU07QUFBQSxRQUNKLElBQUk7QUFBQSxRQUNKLElBQUk7QUFBQSxRQUNKLElBQUk7QUFBQSxRQUNKLElBQUksV0FBVyxhQUFhLENBQUMsSUFBSTtBQUFBLE1BQ25DO0FBQ0EsZUFBUyxPQUFPLEdBQUc7QUFDbkIsU0FBRyxLQUFLLEtBQUssSUFBSSxZQUFZLENBQUM7QUFFOUIsNEJBQXNCLElBQUk7QUFBQSxJQUM1QjtBQUVBLE9BQUcsZ0JBQWdCLE1BQU0sUUFBUSxDQUFDO0FBQ2xDLGFBQVMsT0FBTyxHQUFHO0FBQ25CLE9BQUcsS0FBSyxLQUFLLElBQUksWUFBWSxDQUFDO0FBQzlCLDBCQUFzQixJQUFJO0FBQUEsRUFDNUI7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbXQp9Cg==
