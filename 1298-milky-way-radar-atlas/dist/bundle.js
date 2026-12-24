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

  // src/audio/sound.ts
  var AtlasAudio = class {
    audio;
    startedBgm = false;
    bgmNodes = [];
    chimeTimer = null;
    // Radio tuner continuous synth nodes
    tunerActive = false;
    noiseSource = null;
    staticGain = null;
    staticFilter = null;
    crackleLfo = null;
    crackleGain = null;
    humOscs = [];
    humGain = null;
    humFilter = null;
    tunerMaster = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "milkyway_atlas_muted",
        defaultSfxMinGapMs: 45
      });
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      return next;
    }
    unlockAndStart() {
      this.audio.unlock();
      if (!this.startedBgm && this.audio.context && this.audio.bgmGain) {
        this.startAmbientSpaceBgm();
      }
    }
    startAmbientSpaceBgm() {
      const ctx = this.audio.context;
      const bgmGain = this.audio.bgmGain;
      if (!ctx || !bgmGain || this.startedBgm) return;
      this.startedBgm = true;
      const now = ctx.currentTime;
      const masterPad = ctx.createGain();
      masterPad.gain.setValueAtTime(1e-4, now);
      masterPad.gain.exponentialRampToValueAtTime(0.42, now + 2.5);
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(420, now);
      lowpass.Q.setValueAtTime(1.4, now);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.08, now);
      lfoGain.gain.setValueAtTime(160, now);
      lfo.connect(lfoGain);
      lfoGain.connect(lowpass.frequency);
      lfo.start(now);
      lowpass.connect(masterPad);
      masterPad.connect(bgmGain);
      const freqs = [73.42, 110, 164.81, 185];
      const types = ["sine", "triangle", "sine", "sine"];
      const gains = [0.35, 0.2, 0.16, 0.11];
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = types[i];
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((i - 1.5) * 4, now);
        g.gain.setValueAtTime(gains[i], now);
        osc.connect(g);
        g.connect(lowpass);
        osc.start(now);
        this.bgmNodes.push(osc, g);
      });
      this.bgmNodes.push(masterPad, lowpass, lfo, lfoGain);
      const chimeNotes = [587.33, 659.25, 739.99, 880, 1108.73];
      this.chimeTimer = window.setInterval(() => {
        if (!this.audio.context || !this.audio.bgmGain || this.audio.isMuted()) return;
        if (this.audio.context.state !== "running") return;
        const t = this.audio.context.currentTime;
        const note = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
        const osc = this.audio.context.createOscillator();
        const g = this.audio.context.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(note, t);
        g.gain.setValueAtTime(1e-4, t);
        g.gain.linearRampToValueAtTime(0.045, t + 0.18);
        g.gain.exponentialRampToValueAtTime(1e-4, t + 3.2);
        osc.connect(g);
        g.connect(this.audio.bgmGain);
        osc.start(t);
        osc.stop(t + 3.3);
      }, 4600);
    }
    setTunerAudio(active, lockQuality, freqRatio) {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain) return;
      if (active && !this.tunerActive) {
        this.startTunerNodes(ctx, sfxGain);
      } else if (!active && this.tunerActive) {
        this.stopTunerNodes(ctx);
        return;
      }
      if (!active || !this.tunerActive) return;
      const now = ctx.currentTime;
      const q = Math.max(0, Math.min(1, lockQuality));
      const staticVol = Math.pow(1 - q, 1.55) * 0.26;
      if (this.staticGain) {
        this.staticGain.gain.setTargetAtTime(staticVol, now, 0.05);
      }
      if (this.staticFilter) {
        const centerFreq = 600 + freqRatio * 2200;
        this.staticFilter.frequency.setTargetAtTime(centerFreq, now, 0.04);
        this.staticFilter.Q.setTargetAtTime(0.9 + q * 3.5, now, 0.05);
      }
      const humVol = Math.pow(q, 1.8) * 0.24;
      if (this.humGain) {
        this.humGain.gain.setTargetAtTime(humVol, now, 0.06);
      }
      if (this.humFilter) {
        this.humFilter.frequency.setTargetAtTime(320 + q * 1600, now, 0.06);
      }
      const detuneCents = (freqRatio - 0.5) * (1 - q) * 45;
      this.humOscs.forEach((osc) => {
        osc.detune.setTargetAtTime(detuneCents, now, 0.04);
      });
    }
    startTunerNodes(ctx, sfxGain) {
      this.tunerActive = true;
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(1e-3, now);
      master.gain.linearRampToValueAtTime(1, now + 0.15);
      master.connect(sfxGain);
      this.tunerMaster = master;
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 3;
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        const crackle = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 0.85 : 0;
        data[i] = Math.max(-1, Math.min(1, last * 2.6 + white * 0.22 + crackle));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(1.2, now);
      const staticG = ctx.createGain();
      staticG.gain.setValueAtTime(0.22, now);
      const crackleLfo = ctx.createOscillator();
      const crackleG = ctx.createGain();
      crackleLfo.type = "sawtooth";
      crackleLfo.frequency.setValueAtTime(11, now);
      crackleG.gain.setValueAtTime(0.04, now);
      crackleLfo.connect(crackleG);
      crackleG.connect(staticG.gain);
      noise.connect(filter);
      filter.connect(staticG);
      staticG.connect(master);
      noise.start(now);
      crackleLfo.start(now);
      this.noiseSource = noise;
      this.staticFilter = filter;
      this.staticGain = staticG;
      this.crackleLfo = crackleLfo;
      this.crackleGain = crackleG;
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = "lowpass";
      humFilter.frequency.setValueAtTime(600, now);
      const humG = ctx.createGain();
      humG.gain.setValueAtTime(1e-3, now);
      humFilter.connect(humG);
      humG.connect(master);
      const humFreqs = [220, 329.63, 440, 659.25];
      const humAmps = [0.45, 0.28, 0.22, 0.12];
      this.humOscs = humFreqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(humAmps[idx], now);
        osc.connect(g);
        g.connect(humFilter);
        osc.start(now);
        return osc;
      });
      this.humFilter = humFilter;
      this.humGain = humG;
    }
    stopTunerNodes(ctx) {
      this.tunerActive = false;
      const now = ctx.currentTime;
      if (this.tunerMaster) {
        this.tunerMaster.gain.setTargetAtTime(1e-4, now, 0.05);
      }
      const noise = this.noiseSource;
      const lfo = this.crackleLfo;
      const oscs = [...this.humOscs];
      const master = this.tunerMaster;
      this.noiseSource = null;
      this.staticGain = null;
      this.staticFilter = null;
      this.crackleLfo = null;
      this.crackleGain = null;
      this.humOscs = [];
      this.humGain = null;
      this.humFilter = null;
      this.tunerMaster = null;
      window.setTimeout(() => {
        try {
          noise?.stop();
          lfo?.stop();
          oscs.forEach((o) => o.stop());
          master?.disconnect();
        } catch {
        }
      }, 220);
    }
    playClick() {
      this.playTone(680, 920, 0.06, "sine", 0.14);
    }
    playRadarPing() {
      this.playTone(980, 1280, 0.18, "sine", 0.16);
    }
    playTargetLock() {
      const ctx = this.audio.context;
      const sfx = this.audio.sfxGain;
      if (!ctx || !sfx || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(1e-4, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-4, t + 0.38);
        osc.connect(g);
        g.connect(sfx);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }
    playDustCleared() {
      const ctx = this.audio.context;
      const sfx = this.audio.sfxGain;
      if (!ctx || !sfx || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        const t = now + i * 0.08;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(1e-4, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.03);
        g.gain.exponentialRampToValueAtTime(1e-4, t + 0.65);
        osc.connect(g);
        g.connect(sfx);
        osc.start(t);
        osc.stop(t + 0.7);
      });
    }
    playMissionComplete() {
      const ctx = this.audio.context;
      const sfx = this.audio.sfxGain;
      if (!ctx || !sfx || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 987.77, 1318.51];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.09;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(1e-4, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.04);
        g.gain.exponentialRampToValueAtTime(1e-4, t + 0.75);
        osc.connect(g);
        g.connect(sfx);
        osc.start(t);
        osc.stop(t + 0.8);
      });
    }
    playMiss() {
      this.playTone(260, 175, 0.14, "sawtooth", 0.11);
    }
    playTone(startFreq, endFreq, duration, type, volume) {
      const ctx = this.audio.context;
      const sfx = this.audio.sfxGain;
      if (!ctx || !sfx || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      g.gain.setValueAtTime(1e-4, now);
      g.gain.linearRampToValueAtTime(volume, now + 0.015);
      g.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(g);
      g.connect(sfx);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    dispose() {
      if (this.chimeTimer !== null) {
        window.clearInterval(this.chimeTimer);
        this.chimeTimer = null;
      }
      if (this.audio.context && this.tunerActive) {
        this.stopTunerNodes(this.audio.context);
      }
      this.audio.dispose();
    }
  };

  // src/data/astronomy.ts
  var GALAXY_RADIUS_LY = 52e3;
  var SUN_DISTANCE_LY = 26e3;
  var GALACTIC_YEAR_MYR = 230;
  var HYDROGEN_21CM_MHZ = 1420.4;
  var TARGET_FILTER_GAIN = 68;
  var TUTORIAL_STEPS = [
    {
      id: "tut-1",
      badge: "STEP 1 OF 3 \u2022 WELCOME CARTOGRAPHER",
      title: "Mapping a Forest From One Tree",
      body: "Earth sits deep inside the dusty disk of the Milky Way. We cannot fly outside our galaxy to take a photo, so astronomers use radio waves and star measurements to draw our galactic floorplan from the inside!",
      realWorldNote: "Real astronomers combine radio telescopes and the ESA Gaia space observatory to build 3D maps of the Milky Way.",
      glossaryIds: ["light-year", "cosmic-dust"],
      actionLabel: "Next: How Radar Works \u2192"
    },
    {
      id: "tut-2",
      badge: "STEP 2 OF 3 \u2022 DUAL-VIEW ATLAS",
      title: "Top-Down Radar & Edge-On Cutaway",
      body: "Your atlas has two synchronized views: the Top-Down Galactic Plane (showing spiral arms and distances in light-years) and the Edge-On Cross-Section (showing the thin disk and giant structures above and below the center).",
      realWorldNote: "Each circular radar ring equals 10,000 light-years from the Galactic Center.",
      glossaryIds: ["spiral-arms", "central-bar"],
      actionLabel: "Next: Plotting Coordinates \u2192"
    },
    {
      id: "tut-3",
      badge: "STEP 3 OF 3 \u2022 READY TO PLOT",
      title: "Tap or Click Glowing Targets",
      body: "Follow your active mission tracker at the top. Pulsing radar beacons show where new astronomical data is waiting. Tap or click inside a beacon ring to lock its coordinates and unlock real science discoveries!",
      realWorldNote: "Tap any underlined science word or open the Glossary anytime for plain-language definitions.",
      glossaryIds: ["gaia-parallax", "hydrogen-21cm"],
      actionLabel: "Begin Mission 1"
    }
  ];
  var TARGET_NODES = [
    // Mission 1: Galactic Center & Earth in Orion Spur
    {
      id: "sgr-a",
      name: "Sagittarius A* & Central Bar",
      shortName: "Sgr A* (0 ly)",
      view: "topdown",
      xLy: 0,
      yLy: 0,
      toleranceLy: 7500,
      missionIndex: 0,
      tool: "radar",
      color: "#fbbf24",
      hint: "Click the bright golden core at the very center of the Top-Down Radar (0 ly).",
      discoveredFact: "Sgr A* is a supermassive black hole (4 million times the Sun's mass) anchoring our 27,000-ly golden Central Bar of ancient stars.",
      glossaryIds: ["sgr-a", "central-bar"]
    },
    {
      id: "earth-orion",
      name: "Earth & Sun (Orion Spur)",
      shortName: "Sun / Orion Spur",
      view: "topdown",
      xLy: 0,
      yLy: 26e3,
      toleranceLy: 7500,
      missionIndex: 0,
      tool: "parallax",
      color: "#38bdf8",
      hint: "Use Gaia Parallax to place Earth on the 26,000 ly mark (straight down from Sgr A* in the Orion Spur).",
      discoveredFact: "Our Solar System lives ~26,000 light-years from Sgr A* inside the Orion Spur\u2014a cozy bridge of stars between two major spiral arms.",
      glossaryIds: ["orion-spur", "gaia-parallax"]
    },
    // Mission 2: Local Supernova Bubble & Nearby 21-cm Spiral Arms
    {
      id: "local-bubble",
      name: "Local Supernova Bubble",
      shortName: "Local Bubble",
      view: "topdown",
      xLy: 2400,
      yLy: 24600,
      toleranceLy: 7e3,
      missionIndex: 1,
      tool: "parallax",
      color: "#34d399",
      hint: "Scan the glowing mint cavity right around our Sun (near 26,000 ly) to map the Local Bubble.",
      discoveredFact: "We live inside a 1,000-light-year-wide cavity carved by ~15 ancient supernova explosions over the past 14 million years!",
      glossaryIds: ["local-bubble", "gaia-parallax"]
    },
    {
      id: "sagittarius-arm",
      name: "Sagittarius\u2013Carina Arm",
      shortName: "Sagittarius Arm",
      view: "topdown",
      xLy: -14500,
      yLy: 14500,
      toleranceLy: 8e3,
      missionIndex: 1,
      tool: "radio21cm",
      color: "#60a5fa",
      hint: "Plot the inner 21-cm hydrogen beacon on the Sagittarius\u2013Carina spiral arm (lower-left, ~20,500 ly from center).",
      discoveredFact: "21-cm radio waves from cool hydrogen gas trace the Sagittarius\u2013Carina Arm curving inward toward the Central Bar.",
      glossaryIds: ["hydrogen-21cm", "spiral-arms"]
    },
    {
      id: "perseus-arm",
      name: "Perseus Spiral Arm",
      shortName: "Perseus Arm",
      view: "topdown",
      xLy: 18500,
      yLy: 28e3,
      toleranceLy: 8e3,
      missionIndex: 1,
      tool: "radio21cm",
      color: "#818cf8",
      hint: "Plot the outer 21-cm hydrogen beacon along the Perseus Arm (lower-right, ~33,500 ly from center).",
      discoveredFact: "The Perseus Arm is one of the Milky Way's two primary major spiral arms, wrapping just outside our Orion Spur.",
      glossaryIds: ["spiral-arms", "hydrogen-21cm"]
    },
    // Mission 3: Cosmic Dust Storm -> Scutum-Centaurus & Outer Arm
    {
      id: "scutum-arm",
      name: "Scutum\u2013Centaurus Arm",
      shortName: "Scutum-Centaurus",
      view: "topdown",
      xLy: -18500,
      yLy: -15500,
      toleranceLy: 8500,
      missionIndex: 2,
      tool: "radio21cm",
      color: "#f472b6",
      requiresDustClear: true,
      hint: "First tune the 21-cm Radio Frequency Tuner to clear the dust storm, then plot the Scutum\u2013Centaurus Arm (upper-left).",
      discoveredFact: "Hidden behind dense Galactic dust in visible light, the massive Scutum\u2013Centaurus Arm shines brightly in 21-cm radio waves!",
      glossaryIds: ["cosmic-dust", "hydrogen-21cm", "radio-interferometry"]
    },
    {
      id: "outer-arm",
      name: "Outer (Norma\u2013Outer) Arm",
      shortName: "Outer Arm",
      view: "topdown",
      xLy: 27e3,
      yLy: -28500,
      toleranceLy: 8500,
      missionIndex: 2,
      tool: "radio21cm",
      color: "#22d3ee",
      requiresDustClear: true,
      hint: "Plot the distant Outer Arm beacon in the cleared upper-right sector (~39,000 ly from Sgr A*).",
      discoveredFact: "Radio mapping reveals the galaxy's outer spiral reaches nearly 40,000\u201350,000 light-years from the Galactic Center.",
      glossaryIds: ["spiral-arms", "radio-interferometry"]
    },
    // Mission 4: Edge-On Fermi Bubbles & 230 Myr Galactic Year
    {
      id: "fermi-north",
      name: "North Fermi Bubble",
      shortName: "North Fermi Bubble",
      view: "edgeon",
      xLy: 0,
      yLy: -16500,
      toleranceLy: 8500,
      missionIndex: 3,
      tool: "gamma",
      color: "#e879f9",
      hint: "In the Edge-On Cross-Section view, click the giant violet gamma-ray lobe rising ABOVE the Galactic Center.",
      discoveredFact: "Discovered by the Fermi Gamma-Ray Space Telescope, the North Fermi Bubble towers ~25,000 light-years above our galactic disk!",
      glossaryIds: ["fermi-bubbles", "sgr-a"]
    },
    {
      id: "fermi-south",
      name: "South Fermi Bubble",
      shortName: "South Fermi Bubble",
      view: "edgeon",
      xLy: 0,
      yLy: 16500,
      toleranceLy: 8500,
      missionIndex: 3,
      tool: "gamma",
      color: "#c084fc",
      hint: "In the Edge-On Cross-Section view, click the matching gamma-ray lobe extending BELOW the Galactic Center.",
      discoveredFact: "Together, the twin Fermi Bubbles span 50,000 light-years end-to-end\u2014likely blown out by an ancient outburst from Sgr A* millions of years ago.",
      glossaryIds: ["fermi-bubbles", "central-bar"]
    }
  ];
  var MISSIONS = [
    {
      index: 0,
      code: "MISSION 01",
      title: "Anchor the Core & Place Earth",
      subtitle: "Locate Sgr A* at 0 ly, then use Gaia Parallax to place Earth in the Orion Spur (~26,000 ly out).",
      recommendedView: "dual",
      targetIds: ["sgr-a", "earth-orion"],
      introWizard: {
        id: "wiz-m1",
        badge: "NEW TOOL \u2022 GAIA PARALLAX",
        title: "How Do We Measure Star Distances?",
        body: "Hold your thumb in front of your face and blink one eye, then the other\u2014your thumb seems to shift! Astronomers use the exact same trick called Parallax as Earth orbits the Sun, letting the Gaia spacecraft measure precise distances to over a billion stars.",
        realWorldNote: "First click Sgr A* at the center (0 ly), then plot Earth & Sun in the Orion Spur at 26,000 ly.",
        glossaryIds: ["gaia-parallax", "sgr-a", "orion-spur"],
        actionLabel: "Start Plotting"
      },
      completionNote: "Earth is locked safely in the Orion Spur at ~26,000 ly from Sgr A*!"
    },
    {
      index: 1,
      code: "MISSION 02",
      title: "Local Bubble & 21-cm Spiral Arms",
      subtitle: "Map our Local Supernova Bubble and plot the Sagittarius\u2013Carina & Perseus arms with 21-cm radio sweeps.",
      recommendedView: "dual",
      targetIds: ["local-bubble", "sagittarius-arm", "perseus-arm"],
      introWizard: {
        id: "wiz-m2",
        badge: "NEW CONCEPT \u2022 21-CM HYDROGEN LINE",
        title: "Seeing Spiral Arms With Radio Eyes",
        body: "Hydrogen gas fills the Milky Way's spiral arms. Every hydrogen atom occasionally flips its magnetic spin and emits a special radio wave exactly 21.1 centimeters long (1420.4 MHz). Radio telescopes listen for this hum to trace the spiral arms!",
        realWorldNote: "Plot the Local Bubble near Earth, then lock onto the Sagittarius\u2013Carina and Perseus arm beacons.",
        glossaryIds: ["local-bubble", "hydrogen-21cm", "spiral-arms"],
        actionLabel: "Sweep Radio Disk"
      },
      completionNote: "Local Bubble & nearby spiral arms mapped!"
    },
    {
      index: 2,
      code: "MISSION 03",
      title: "Punch Through the Cosmic Dust Storm",
      subtitle: "Tune the 21-cm Radio Frequency Dial (1420.4 MHz) to clear dust static and reveal the far spiral arms!",
      recommendedView: "topdown",
      targetIds: ["scutum-arm", "outer-arm"],
      requiresTuner: true,
      introWizard: {
        id: "wiz-m3",
        badge: "ALERT \u2022 COSMIC DUST INTERFERENCE",
        title: "Dust Blocks Visible Light\u2014Use Radio!",
        body: "Thick clouds of microscopic cosmic dust block ordinary optical telescopes from seeing across the galaxy. Because 21-cm radio waves are much longer than dust grains, they glide right through! Open the Frequency Tuner and dial in 1420.4 MHz until the static clears into a pure hum.",
        realWorldNote: "Listen closely: as your dial locks onto 1420.4 MHz and optimal Gain, crackling static fades cleanly into a resonant harmonic hum.",
        glossaryIds: ["cosmic-dust", "hydrogen-21cm", "radio-interferometry"],
        actionLabel: "Open Radio Tuner"
      },
      completionNote: "Dust storm pierced! Far-side spiral arms charted."
    },
    {
      index: 3,
      code: "MISSION 04",
      title: "Fermi Bubbles & Our 230-Myr Orbit",
      subtitle: "Map the twin gamma-ray Fermi Bubbles in Edge-On view, then trace Earth's 230-million-year Galactic Year.",
      recommendedView: "dual",
      targetIds: ["fermi-north", "fermi-south"],
      requiresOrbitTrace: true,
      introWizard: {
        id: "wiz-m4",
        badge: "NEW VIEW \u2022 EDGE-ON GAMMA-RAY ATLAS",
        title: "Giant Bubbles Above & Below the Disk",
        body: "Looking strictly Edge-On reveals something invisible from above: two colossal gamma-ray balloons called the Fermi Bubbles towering 25,000 light-years above and below Sgr A*! After mapping both bubbles, use the Galactic Year Scrubber to watch Earth complete one 230-million-year orbit.",
        realWorldNote: "Last time Earth was on the opposite side of the Milky Way, dinosaurs were still roaming the planet!",
        glossaryIds: ["fermi-bubbles", "galactic-year"],
        actionLabel: "Explore Edge-On View"
      },
      completionNote: "Milky Way Radar Atlas complete! Free Explore mode unlocked."
    }
  ];
  var GLOSSARY_TERMS = [
    {
      id: "sgr-a",
      term: "Sagittarius A* (Sgr A*)",
      category: "Structure",
      plainDefinition: "The supermassive black hole sitting at the exact center of the Milky Way, weighing about 4 million times as much as our Sun.",
      everydayAnalogy: "Think of it as the tiny, super-heavy hub at the very center of a giant spinning carousel.",
      realWorldTool: "Imaged directly by the Event Horizon Telescope (EHT) global radio array."
    },
    {
      id: "central-bar",
      term: "Central Bar",
      category: "Structure",
      plainDefinition: "A bright, football-shaped bar of billions of older golden stars stretching ~27,000 light-years across the Milky Way's core.",
      everydayAnalogy: "Instead of a round pinwheel hub, our galaxy's center looks like a glowing peanut-shaped bar that feeds the spiral arms.",
      realWorldTool: "Mapped using infrared telescopes like Spitzer and WISE that peer through central dust."
    },
    {
      id: "orion-spur",
      term: "Orion Spur",
      category: "Structure",
      plainDefinition: "A smaller, ~10,000-light-year-long stellar bridge where our Sun and Earth live, tucked between the Sagittarius and Perseus arms ~26,000 ly from Sgr A*.",
      everydayAnalogy: "If the major spiral arms are busy highways, the Orion Spur is our quiet scenic side-street.",
      realWorldTool: "Charted with extreme precision by the ESA Gaia star-mapping satellite."
    },
    {
      id: "local-bubble",
      term: "Local Supernova Bubble",
      category: "Structure",
      plainDefinition: "A huge, ~1,000-light-year-wide hollow cavity of hot, thin gas surrounding our Solar System, blown out by ~15 ancient exploding stars.",
      everydayAnalogy: "Like a giant soap bubble blown inside a foggy room\u2014new baby stars are still forming along its outer rim!",
      realWorldTool: "3D-mapped in 2022 using Gaia starlight reddening and dust maps."
    },
    {
      id: "fermi-bubbles",
      term: "Fermi Bubbles",
      category: "Structure",
      plainDefinition: "Two enormous hourglass-shaped lobes of high-energy gamma-ray gas extending 25,000 light-years above and below the Galactic Center.",
      everydayAnalogy: "Picture two giant glowing purple balloons blown straight out of the top and bottom of a flat pancake.",
      realWorldTool: "Discovered in 2010 by NASA's Fermi Gamma-ray Space Telescope."
    },
    {
      id: "spiral-arms",
      term: "Spiral Arms",
      category: "Structure",
      plainDefinition: "Sweeping cosmic traffic jams of gas, dust, and bright young blue stars wrapping around the galactic disk (Perseus, Scutum-Centaurus, Sagittarius-Carina, Outer).",
      everydayAnalogy: "Like slow-moving traffic waves on a highway\u2014stars enter, bunch up to spark new star birth, and eventually pass out the other side.",
      realWorldTool: "Traced using 21-cm radio hydrogen maps and maser radio interferometry."
    },
    {
      id: "hydrogen-21cm",
      term: "21-cm Hydrogen Line (1420.4 MHz)",
      category: "Physics",
      plainDefinition: "A natural radio signal emitted by cold neutral hydrogen atoms (HI) throughout space at a wavelength of 21.1 cm (1420.4 MHz).",
      everydayAnalogy: "It is the universe's favorite radio station\u2014passing straight through dark cosmic dust clouds that block ordinary cameras.",
      realWorldTool: "Measured by large dish radio telescopes and arrays worldwide."
    },
    {
      id: "gaia-parallax",
      term: "Gaia Parallax",
      category: "Tool",
      plainDefinition: "Measuring a star's exact distance by watching its tiny apparent shift against distant background stars as Earth orbits the Sun.",
      everydayAnalogy: "Just like blinking your left and right eyes makes a nearby pencil jump side-to-side more than a faraway tree.",
      realWorldTool: "The European Space Agency's Gaia spacecraft measures parallax for nearly 2 billion stars."
    },
    {
      id: "cosmic-dust",
      term: "Cosmic Dust",
      category: "Physics",
      plainDefinition: "Microscopic grains of carbon and silicate soot drifting between stars that absorb and scatter visible light.",
      everydayAnalogy: "Like trying to see through thick campfire smoke with your eyes\u2014you need longer radio wavelengths to see through it.",
      realWorldTool: "Astronomers switch from optical light to infrared and 21-cm radio waves to pierce dust lanes."
    },
    {
      id: "galactic-year",
      term: "Galactic Year (230 Myr)",
      category: "Motion",
      plainDefinition: "The ~230 million years it takes our Sun and Earth to complete one full lap around Sgr A* at ~828,000 km/h (230 km/s).",
      everydayAnalogy: "Earth has only completed about 20 Galactic Years since our planet first formed 4.5 billion years ago!",
      realWorldTool: "Calculated from Gaia proper motions and radio-measured galactic rotation curves."
    },
    {
      id: "light-year",
      term: "Light-Year (ly)",
      category: "Physics",
      plainDefinition: "A unit of distance equal to how far a beam of light travels in one Earth year\u2014about 9.46 trillion kilometers (5.88 trillion miles).",
      everydayAnalogy: "Light from Sgr A* takes ~26,000 years to reach Earth, so looking at the Galactic Center is like looking 26,000 years back in time.",
      realWorldTool: "Used across astronomy to keep enormous cosmic distances readable."
    },
    {
      id: "radio-interferometry",
      term: "Radio Interferometry",
      category: "Tool",
      plainDefinition: "Linking multiple radio dishes miles\u2014or continents\u2014apart so they act like one giant ultra-sharp telescope.",
      everydayAnalogy: "Like combining dozens of small ears across the planet to hear a faint whisper from the far side of the galaxy.",
      realWorldTool: "Used by the VLBA and ALMA to pinpoint spiral arm star-forming regions."
    }
  ];
  var ORBIT_MILESTONES = [
    { myr: 0, label: "Today (0 Myr)", detail: "Modern humans & space observatories map our Milky Way." },
    { myr: 66, label: "66 Myr Ago", detail: "End of the Cretaceous era\u2014dinosaurs vanished a quarter-orbit ago." },
    { myr: 145, label: "145 Myr Ago", detail: "Jurassic era\u2014Stegosaurus & early birds lived on the far side of the galaxy." },
    { myr: 230, label: "230 Myr Ago (1 Galactic Year)", detail: "Early Triassic\u2014first dinosaurs appeared one full Milky Way lap ago!" }
  ];
  function getGlossaryById(id) {
    return GLOSSARY_TERMS.find((g) => g.id === id);
  }
  function getTargetById(id) {
    return TARGET_NODES.find((t) => t.id === id);
  }

  // src/render/radarRenderer.ts
  var RadarRenderer = class {
    canvas;
    ctx;
    topDownImg;
    edgeOnImg;
    topDownReady = false;
    edgeOnReady = false;
    stars = [];
    dustPuffs = [];
    ripples = [];
    topDownRect = null;
    edgeOnRect = null;
    width = 1280;
    height = 720;
    dpr = 1;
    topSafePad = 68;
    bottomSafePad = 86;
    hoveredTargetId = null;
    cursorReadout = null;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.topDownImg = new Image();
      this.topDownImg.onload = () => {
        this.topDownReady = true;
      };
      this.topDownImg.src = "assets/milkyway_topdown.png";
      this.edgeOnImg = new Image();
      this.edgeOnImg.onload = () => {
        this.edgeOnReady = true;
      };
      this.edgeOnImg.src = "assets/milkyway_edgeon.png";
      this.initProceduralFields();
      this.resize();
    }
    initProceduralFields() {
      const hues = ["#e0f2fe", "#bae6fd", "#fef3c7", "#ddd6fe", "#ffffff"];
      for (let i = 0; i < 160; i++) {
        this.stars.push({
          nx: Math.random(),
          ny: Math.random(),
          size: 0.7 + Math.random() * 1.6,
          alpha: 0.25 + Math.random() * 0.65,
          twinkleSpeed: 0.8 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          hue: hues[i % hues.length]
        });
      }
      const dustTints = ["rgba(146, 64, 14, 0.42)", "rgba(120, 53, 15, 0.38)", "rgba(180, 83, 9, 0.30)"];
      for (let i = 0; i < 24; i++) {
        const angle = Math.PI + (Math.random() * 0.96 + 0.02) * Math.PI;
        const dist = 12e3 + Math.random() * 34e3;
        this.dustPuffs.push({
          xLy: Math.cos(angle) * dist,
          yLy: Math.sin(angle) * dist,
          rLy: 7500 + Math.random() * 8500,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 0.7,
          tint: dustTints[i % dustTints.length]
        });
      }
    }
    resize() {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      this.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
      this.height = Math.max(320, Math.floor(rect?.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      const isShortLandscape = this.height < 460;
      this.topSafePad = isShortLandscape ? 54 : 68;
      this.bottomSafePad = isShortLandscape ? 64 : 84;
    }
    addRipple(view, xLy, yLy, color) {
      this.ripples.push({ view, xLy, yLy, color, age: 0, maxAge: 1.1 });
    }
    update(dt) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        this.ripples[i].age += dt;
        if (this.ripples[i].age >= this.ripples[i].maxAge) {
          this.ripples.splice(i, 1);
        }
      }
    }
    computePanels(state) {
      const padX = this.width < 520 ? 10 : 18;
      const usableX = padX;
      const usableY = this.topSafePad;
      const usableW = Math.max(200, this.width - padX * 2);
      const usableH = Math.max(180, this.height - this.topSafePad - this.bottomSafePad);
      if (state.viewMode === "topdown") {
        const r = Math.min(usableW, usableH) * 0.45;
        this.topDownRect = {
          x: usableX,
          y: usableY,
          w: usableW,
          h: usableH,
          cx: usableX + usableW * 0.5,
          cy: usableY + usableH * 0.5,
          scalePxPerLy: r / GALAXY_RADIUS_LY
        };
        this.edgeOnRect = null;
        return;
      }
      if (state.viewMode === "edgeon") {
        const scaleX = usableW * 0.44 / GALAXY_RADIUS_LY;
        const scaleY = usableH * 0.4 / 34e3;
        this.edgeOnRect = {
          x: usableX,
          y: usableY,
          w: usableW,
          h: usableH,
          cx: usableX + usableW * 0.5,
          cy: usableY + usableH * 0.5,
          scalePxPerLy: Math.min(scaleX, scaleY)
        };
        this.topDownRect = null;
        return;
      }
      const gap = this.width < 520 ? 10 : 14;
      if (usableW >= usableH * 1.05) {
        const leftW = Math.floor((usableW - gap) * 0.58);
        const rightW = usableW - gap - leftW;
        const rTop = Math.min(leftW, usableH) * 0.44;
        this.topDownRect = {
          x: usableX,
          y: usableY,
          w: leftW,
          h: usableH,
          cx: usableX + leftW * 0.5,
          cy: usableY + usableH * 0.52,
          scalePxPerLy: rTop / GALAXY_RADIUS_LY
        };
        const scaleEdgeX = rightW * 0.45 / GALAXY_RADIUS_LY;
        const scaleEdgeY = usableH * 0.39 / 32e3;
        this.edgeOnRect = {
          x: usableX + leftW + gap,
          y: usableY,
          w: rightW,
          h: usableH,
          cx: usableX + leftW + gap + rightW * 0.5,
          cy: usableY + usableH * 0.52,
          scalePxPerLy: Math.min(scaleEdgeX, scaleEdgeY)
        };
      } else {
        const topH = Math.floor((usableH - gap) * 0.57);
        const botH = usableH - gap - topH;
        const rTop = Math.min(usableW, topH) * 0.43;
        this.topDownRect = {
          x: usableX,
          y: usableY,
          w: usableW,
          h: topH,
          cx: usableX + usableW * 0.5,
          cy: usableY + topH * 0.53,
          scalePxPerLy: rTop / GALAXY_RADIUS_LY
        };
        const scaleEdgeX = usableW * 0.44 / GALAXY_RADIUS_LY;
        const scaleEdgeY = botH * 0.38 / 3e4;
        this.edgeOnRect = {
          x: usableX,
          y: usableY + topH + gap,
          w: usableW,
          h: botH,
          cx: usableX + usableW * 0.5,
          cy: usableY + topH + gap + botH * 0.53,
          scalePxPerLy: Math.min(scaleEdgeX, scaleEdgeY)
        };
      }
    }
    getOrbitSunLy(myr) {
      const angle = Math.PI * 0.5 + myr / GALACTIC_YEAR_MYR * Math.PI * 2;
      const xLy = Math.cos(angle) * SUN_DISTANCE_LY;
      const yLy = Math.sin(angle) * SUN_DISTANCE_LY;
      const zLy = Math.sin(myr / GALACTIC_YEAR_MYR * Math.PI * 7) * 1800;
      return { xLy, yLy, zLy };
    }
    screenToGalactic(px, py) {
      if (this.topDownRect && px >= this.topDownRect.x && px <= this.topDownRect.x + this.topDownRect.w && py >= this.topDownRect.y && py <= this.topDownRect.y + this.topDownRect.h) {
        const xLy = (px - this.topDownRect.cx) / this.topDownRect.scalePxPerLy;
        const yLy = (py - this.topDownRect.cy) / this.topDownRect.scalePxPerLy;
        return { view: "topdown", xLy, yLy, distLy: Math.hypot(xLy, yLy) };
      }
      if (this.edgeOnRect && px >= this.edgeOnRect.x && px <= this.edgeOnRect.x + this.edgeOnRect.w && py >= this.edgeOnRect.y && py <= this.edgeOnRect.y + this.edgeOnRect.h) {
        const xLy = (px - this.edgeOnRect.cx) / this.edgeOnRect.scalePxPerLy;
        const yLy = (py - this.edgeOnRect.cy) / this.edgeOnRect.scalePxPerLy;
        return { view: "edgeon", xLy, yLy, distLy: Math.hypot(xLy, yLy) };
      }
      return null;
    }
    findTargetAtScreen(px, py, state, isTouch) {
      const pos = this.screenToGalactic(px, py);
      if (!pos) return null;
      const minPixelHit = isTouch ? 42 : 30;
      const rect = pos.view === "topdown" ? this.topDownRect : this.edgeOnRect;
      if (!rect) return null;
      let best = null;
      let bestDistPx = Infinity;
      for (const target of TARGET_NODES) {
        if (target.view !== pos.view) continue;
        if (target.missionIndex > state.missionIndex) continue;
        const tx = rect.cx + target.xLy * rect.scalePxPerLy;
        const ty = rect.cy + target.yLy * rect.scalePxPerLy;
        const distPx = Math.hypot(px - tx, py - ty);
        const tolPx = Math.max(minPixelHit, target.toleranceLy * rect.scalePxPerLy);
        if (distPx <= tolPx && distPx < bestDistPx) {
          best = target;
          bestDistPx = distPx;
        }
      }
      return best;
    }
    render(state) {
      this.computePanels(state);
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const bgGrad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        40,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.85
      );
      bgGrad.addColorStop(0, "#071127");
      bgGrad.addColorStop(0.6, "#040814");
      bgGrad.addColorStop(1, "#02040a");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);
      for (const s of this.stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(state.time * s.twinkleSpeed + s.phase);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.hue;
        ctx.beginPath();
        ctx.arc(s.nx * this.width, s.ny * this.height, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (this.topDownRect) {
        this.renderTopDownPanel(ctx, this.topDownRect, state);
      }
      if (this.edgeOnRect) {
        this.renderEdgeOnPanel(ctx, this.edgeOnRect, state);
      }
      ctx.restore();
    }
    drawPanelBackground(ctx, rect) {
      ctx.save();
      ctx.fillStyle = "rgba(4, 9, 22, 0.72)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawPanelHeader(ctx, rect, title, subtitle, accent) {
      ctx.save();
      ctx.fillStyle = "rgba(6, 14, 32, 0.9)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.32)";
      ctx.lineWidth = 1;
      const pillW = Math.min(rect.w - 20, 232);
      this.roundRect(ctx, rect.x + 10, rect.y + 8, pillW, 24, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(rect.x + 22, rect.y + 20, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#f1f5f9";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(title, rect.x + 32, rect.y + 20);
      if (rect.w > 340) {
        ctx.font = '400 10px "Space Mono", monospace';
        ctx.fillStyle = "#cbd5e1";
        ctx.textAlign = "right";
        ctx.fillText(subtitle, rect.x + rect.w - 14, rect.y + 20);
      }
      ctx.restore();
    }
    renderTopDownPanel(ctx, rect, state) {
      this.drawPanelBackground(ctx, rect);
      ctx.save();
      this.roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 13);
      ctx.clip();
      const maxR = GALAXY_RADIUS_LY * rect.scalePxPerLy;
      if (this.topDownReady) {
        ctx.save();
        ctx.globalAlpha = 0.86;
        const imgSize = maxR * 2.24;
        ctx.drawImage(
          this.topDownImg,
          rect.cx - imgSize * 0.5,
          rect.cy - imgSize * 0.5,
          imgSize,
          imgSize
        );
        ctx.restore();
      } else {
        const glow = ctx.createRadialGradient(rect.cx, rect.cy, 6, rect.cx, rect.cy, maxR);
        glow.addColorStop(0, "rgba(251, 191, 36, 0.55)");
        glow.addColorStop(0.35, "rgba(56, 189, 248, 0.25)");
        glow.addColorStop(1, "rgba(4, 9, 22, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(rect.cx, rect.cy, maxR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineWidth = 1;
      for (let ly = 1e4; ly <= 5e4; ly += 1e4) {
        const r = ly * rect.scalePxPerLy;
        ctx.strokeStyle = ly === 3e4 ? "rgba(56, 189, 248, 0.24)" : "rgba(56, 189, 248, 0.14)";
        ctx.beginPath();
        ctx.arc(rect.cx, rect.cy, r, 0, Math.PI * 2);
        ctx.stroke();
        if (rect.w > 280) {
          ctx.font = '400 10px "Space Mono", monospace';
          ctx.fillStyle = "rgba(148, 163, 184, 0.78)";
          ctx.textAlign = "left";
          ctx.textBaseline = "bottom";
          ctx.fillText(`${ly / 1e3}k ly`, rect.cx + 4, rect.cy - r + 12);
        }
      }
      ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(rect.cx - maxR, rect.cy);
      ctx.lineTo(rect.cx + maxR, rect.cy);
      ctx.moveTo(rect.cx, rect.cy - maxR);
      ctx.lineTo(rect.cx, rect.cy + maxR);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.translate(rect.cx, rect.cy);
      ctx.rotate(state.radarAngle);
      const sweepGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, maxR);
      sweepGrad.addColorStop(0, "rgba(56, 189, 248, 0.22)");
      sweepGrad.addColorStop(1, "rgba(56, 189, 248, 0.02)");
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, -0.34, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(maxR, 0);
      ctx.stroke();
      ctx.restore();
      if (state.plottedIds.includes("sgr-a")) {
        ctx.save();
        ctx.translate(rect.cx, rect.cy);
        ctx.rotate(-0.48);
        ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
        ctx.fillStyle = "rgba(251, 191, 36, 0.14)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          13500 * rect.scalePxPerLy,
          4800 * rect.scalePxPerLy,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      this.drawSpiralArmArc(
        ctx,
        rect,
        state.plottedIds.includes("sagittarius-arm"),
        -0.3,
        1.6,
        14e3,
        25e3,
        "#60a5fa"
      );
      this.drawSpiralArmArc(
        ctx,
        rect,
        state.plottedIds.includes("perseus-arm"),
        0.2,
        2.2,
        24e3,
        39e3,
        "#818cf8"
      );
      this.drawSpiralArmArc(
        ctx,
        rect,
        state.plottedIds.includes("scutum-arm"),
        2.6,
        4.5,
        15e3,
        28e3,
        "#f472b6"
      );
      this.drawSpiralArmArc(
        ctx,
        rect,
        state.plottedIds.includes("outer-arm"),
        3.9,
        5.8,
        3e4,
        45e3,
        "#22d3ee"
      );
      const earthPlotted = state.plottedIds.includes("earth-orion");
      if (earthPlotted) {
        const orbitR = SUN_DISTANCE_LY * rect.scalePxPerLy;
        ctx.save();
        ctx.strokeStyle = state.orbit.enabled ? "rgba(56, 189, 248, 0.68)" : "rgba(56, 189, 248, 0.28)";
        ctx.lineWidth = state.orbit.enabled ? 2 : 1.2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(rect.cx, rect.cy, orbitR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (state.orbit.enabled && state.orbit.myr > 0) {
          const startAngle = Math.PI * 0.5;
          const endAngle = startAngle + state.orbit.myr / GALACTIC_YEAR_MYR * Math.PI * 2;
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(rect.cx, rect.cy, orbitR, startAngle, endAngle);
          ctx.stroke();
        }
        if (state.orbit.enabled) {
          for (const m of ORBIT_MILESTONES) {
            if (m.myr === 230) continue;
            const pos = this.getOrbitSunLy(m.myr);
            const mx = rect.cx + pos.xLy * rect.scalePxPerLy;
            const my = rect.cy + pos.yLy * rect.scalePxPerLy;
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath();
            ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const sunPos = this.getOrbitSunLy(state.orbit.enabled ? state.orbit.myr : 0);
        const sx = rect.cx + sunPos.xLy * rect.scalePxPerLy;
        const sy = rect.cy + sunPos.yLy * rect.scalePxPerLy;
        if (state.plottedIds.includes("local-bubble")) {
          const bubbleR = Math.max(14, 4800 * rect.scalePxPerLy);
          const bGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, bubbleR);
          bGrad.addColorStop(0, "rgba(52, 211, 153, 0.08)");
          bGrad.addColorStop(0.75, "rgba(52, 211, 153, 0.25)");
          bGrad.addColorStop(1, "rgba(52, 211, 153, 0.0)");
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.arc(sx, sy, bubbleR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(52, 211, 153, 0.85)";
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(sx, sy, bubbleR * 0.88, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (state.missionIndex <= 1) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.32)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(rect.cx, rect.cy);
          ctx.stroke();
        }
        const sunGlow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 14);
        sunGlow.addColorStop(0, "#ffffff");
        sunGlow.addColorStop(0.35, "#38bdf8");
        sunGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sx, sy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (state.dustStorm.active && !state.dustStorm.cleared) {
        const opacityFactor = Math.max(0.08, 1 - state.dustStorm.lockQuality * 0.92);
        ctx.save();
        for (const puff of this.dustPuffs) {
          const driftX = Math.sin(state.time * puff.speed + puff.phase) * 1600;
          const driftY = Math.cos(state.time * puff.speed * 0.8 + puff.phase) * 1200;
          const px = rect.cx + (puff.xLy + driftX) * rect.scalePxPerLy;
          const py = rect.cy + (puff.yLy + driftY) * rect.scalePxPerLy;
          const pr = puff.rLy * rect.scalePxPerLy;
          const dGrad = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
          dGrad.addColorStop(0, puff.tint);
          dGrad.addColorStop(1, "rgba(69, 26, 3, 0)");
          ctx.globalAlpha = opacityFactor;
          ctx.fillStyle = dGrad;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = opacityFactor;
        ctx.font = '700 12px "Chakra Petch", sans-serif';
        ctx.fillStyle = "#fbbf24";
        ctx.textAlign = "center";
        ctx.fillText(
          "\u26A0 COSMIC DUST STORM \u2014 TUNE 21-CM RADIO TO PIERCE",
          rect.cx,
          rect.cy - maxR * 0.42
        );
        ctx.restore();
      }
      this.renderTargetsForView(ctx, rect, "topdown", state);
      this.renderRipples(ctx, rect, "topdown");
      if (this.cursorReadout && this.cursorReadout.view === "topdown") {
        this.drawCoordBadge(
          ctx,
          rect.x + 12,
          rect.y + rect.h - 14,
          `DIST FROM SGR A*: ${Math.round(this.cursorReadout.distLy).toLocaleString()} ly`
        );
      }
      ctx.restore();
      this.drawPanelHeader(
        ctx,
        rect,
        "TOP-DOWN GALACTIC PLANE",
        "SCALE: 10,000 ly / RING",
        "#38bdf8"
      );
    }
    renderEdgeOnPanel(ctx, rect, state) {
      this.drawPanelBackground(ctx, rect);
      ctx.save();
      this.roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 13);
      ctx.clip();
      const diskHalfW = GALAXY_RADIUS_LY * rect.scalePxPerLy;
      if (this.edgeOnReady) {
        ctx.save();
        ctx.globalAlpha = 0.92;
        const drawW = diskHalfW * 2.25;
        const drawH = drawW * (this.edgeOnImg.height / Math.max(1, this.edgeOnImg.width));
        ctx.drawImage(
          this.edgeOnImg,
          rect.cx - drawW * 0.5,
          rect.cy - drawH * 0.5,
          drawW,
          drawH
        );
        ctx.restore();
      }
      ctx.strokeStyle = "rgba(232, 121, 249, 0.18)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      for (const zLy of [-25e3, 0, 25e3]) {
        const y = rect.cy + zLy * rect.scalePxPerLy;
        ctx.beginPath();
        ctx.moveTo(rect.x + 12, y);
        ctx.lineTo(rect.x + rect.w - 12, y);
        ctx.stroke();
        ctx.font = '400 10px "Space Mono", monospace';
        ctx.fillStyle = "rgba(148, 163, 184, 0.8)";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        const label = zLy === 0 ? "0 ly (DISK)" : `${zLy < 0 ? "+" : "-"}${Math.abs(zLy) / 1e3}k ly`;
        ctx.fillText(label, rect.x + 14, y - 3);
      }
      ctx.setLineDash([]);
      const northPlotted = state.plottedIds.includes("fermi-north");
      const southPlotted = state.plottedIds.includes("fermi-south");
      const showHint = state.missionIndex >= 3;
      if (showHint || northPlotted) {
        this.drawFermiBubbleLobe(ctx, rect, -1, northPlotted ? 1 : 0.34, state.time);
      }
      if (showHint || southPlotted) {
        this.drawFermiBubbleLobe(ctx, rect, 1, southPlotted ? 1 : 0.34, state.time);
      }
      if (state.plottedIds.includes("earth-orion")) {
        const sunPos = this.getOrbitSunLy(state.orbit.enabled ? state.orbit.myr : 0);
        const edgeX = state.orbit.enabled ? Math.sin(state.orbit.myr / GALACTIC_YEAR_MYR * Math.PI * 2 + Math.PI * 0.5) * SUN_DISTANCE_LY : SUN_DISTANCE_LY;
        const sx = rect.cx + edgeX * rect.scalePxPerLy;
        const sy = rect.cy + sunPos.zLy * rect.scalePxPerLy;
        ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 16);
        ctx.lineTo(sx, sy + 16);
        ctx.stroke();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 10px "Chakra Petch", sans-serif';
        ctx.fillStyle = "#7dd3fc";
        ctx.textAlign = "center";
        ctx.fillText("SUN", sx, sy - 20);
      }
      if (state.plottedIds.includes("sgr-a")) {
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(rect.cx, rect.cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      this.renderTargetsForView(ctx, rect, "edgeon", state);
      this.renderRipples(ctx, rect, "edgeon");
      if (this.cursorReadout && this.cursorReadout.view === "edgeon") {
        const altLy = Math.round(-this.cursorReadout.yLy);
        this.drawCoordBadge(
          ctx,
          rect.x + 12,
          rect.y + rect.h - 14,
          `ALTITUDE: ${altLy >= 0 ? "+" : ""}${altLy.toLocaleString()} ly`
        );
      }
      ctx.restore();
      this.drawPanelHeader(
        ctx,
        rect,
        "EDGE-ON CROSS-SECTION",
        "DISK + FERMI BUBBLES (\xB125k ly)",
        "#e879f9"
      );
    }
    drawFermiBubbleLobe(ctx, rect, dir, intensity, time) {
      const lobeCenterY = rect.cy + dir * 14500 * rect.scalePxPerLy;
      const rx = 11500 * rect.scalePxPerLy;
      const ry = 13500 * rect.scalePxPerLy;
      const pulse = 1 + Math.sin(time * 2.2 + (dir === -1 ? 0 : Math.PI)) * 0.03;
      ctx.save();
      const grad = ctx.createRadialGradient(
        rect.cx,
        lobeCenterY,
        rx * 0.15,
        rect.cx,
        lobeCenterY,
        ry * 1.15
      );
      grad.addColorStop(0, `rgba(232, 121, 249, ${0.42 * intensity})`);
      grad.addColorStop(0.55, `rgba(168, 85, 247, ${0.26 * intensity})`);
      grad.addColorStop(1, "rgba(88, 28, 135, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(rect.cx, lobeCenterY, rx * pulse, ry * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(240, 171, 252, ${0.72 * intensity})`;
      ctx.lineWidth = intensity > 0.8 ? 1.8 : 1.2;
      ctx.setLineDash(intensity > 0.8 ? [] : [5, 5]);
      ctx.beginPath();
      ctx.ellipse(rect.cx, lobeCenterY, rx * 0.92 * pulse, ry * 0.92 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawSpiralArmArc(ctx, rect, revealed, startTheta, endTheta, rStartLy, rEndLy, color) {
      if (!revealed) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const theta = startTheta + (endTheta - startTheta) * t;
        const r = (rStartLy + (rEndLy - rStartLy) * t) * rect.scalePxPerLy;
        const x = rect.cx + Math.cos(theta) * r;
        const y = rect.cy + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    renderTargetsForView(ctx, rect, view, state) {
      if (state.screen === "title") return;
      for (const target of TARGET_NODES) {
        if (target.view !== view) continue;
        if (target.missionIndex > state.missionIndex) continue;
        const isPlotted = state.plottedIds.includes(target.id);
        const isDustBlocked = Boolean(
          target.requiresDustClear && state.dustStorm.active && !state.dustStorm.cleared
        );
        const x = rect.cx + target.xLy * rect.scalePxPerLy;
        const y = rect.cy + target.yLy * rect.scalePxPerLy;
        if (isPlotted) {
          ctx.save();
          ctx.fillStyle = target.color;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = target.color;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          const labelOffsetY = target.id === "local-bubble" ? 20 : -16;
          this.drawLabelPill(ctx, x, y + labelOffsetY, target.shortName, target.color, true);
          ctx.restore();
        } else if (!isDustBlocked) {
          const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.2);
          const hovered = this.hoveredTargetId === target.id;
          const rOuter = (hovered ? 22 : 16) + pulse * 7;
          ctx.save();
          ctx.strokeStyle = target.color;
          ctx.lineWidth = hovered ? 2.6 : 2;
          ctx.globalAlpha = 0.45 + pulse * 0.5;
          ctx.beginPath();
          ctx.arc(x, y, rOuter, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = target.color;
          ctx.beginPath();
          ctx.arc(x, y, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(x - 11, y);
          ctx.lineTo(x - 6, y);
          ctx.moveTo(x + 6, y);
          ctx.lineTo(x + 11, y);
          ctx.moveTo(x, y - 11);
          ctx.lineTo(x, y - 6);
          ctx.moveTo(x, y + 6);
          ctx.lineTo(x, y + 11);
          ctx.stroke();
          const tag = target.tool === "parallax" ? `PLOT: ${target.shortName}` : target.tool === "radio21cm" ? `21cm: ${target.shortName}` : target.tool === "gamma" ? `\u03B3-RAY: ${target.shortName}` : `LOCK: ${target.shortName}`;
          this.drawLabelPill(ctx, x, y + 24, tag, target.color, false);
          ctx.restore();
        }
      }
    }
    drawLabelPill(ctx, x, y, text, accent, subtle) {
      ctx.save();
      ctx.font = subtle ? '600 11px "Chakra Petch", sans-serif' : '700 11px "Chakra Petch", sans-serif';
      const w = ctx.measureText(text).width + 14;
      const h = 20;
      const left = x - w * 0.5;
      const top = y - h * 0.5;
      ctx.fillStyle = subtle ? "rgba(4, 10, 24, 0.78)" : "rgba(10, 22, 46, 0.92)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = subtle ? 0.9 : 1.4;
      this.roundRect(ctx, left, top, w, h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = subtle ? "#e2e8f0" : "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y + 0.5);
      ctx.restore();
    }
    drawCoordBadge(ctx, x, y, text) {
      ctx.save();
      ctx.font = '400 10px "Space Mono", monospace';
      const w = ctx.measureText(text).width + 14;
      ctx.fillStyle = "rgba(4, 10, 24, 0.84)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y - 18, w, 20, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#bae6fd";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x + 7, y - 8);
      ctx.restore();
    }
    renderRipples(ctx, rect, view) {
      for (const r of this.ripples) {
        if (r.view !== view) continue;
        const t = r.age / r.maxAge;
        const x = rect.cx + r.xLy * rect.scalePxPerLy;
        const y = rect.cy + r.yLy * rect.scalePxPerLy;
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.lineWidth = 2.4 * (1 - t) + 0.5;
        ctx.beginPath();
        ctx.arc(x, y, 8 + t * 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  };

  // src/main.ts
  var SAVE_KEY = "milkyway_radar_atlas_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestMission: 0,
    score: 0,
    plottedIds: [],
    dustCleared: false,
    orbitTraced: false
  };
  function createInitialState() {
    return {
      screen: "title",
      score: 0,
      lives: 3,
      missionIndex: 0,
      viewMode: "dual",
      plottedIds: [],
      tutorialStep: 0,
      tutorialActive: false,
      activeWizard: null,
      tunerOpen: false,
      glossaryOpen: false,
      highlightedTermId: null,
      dustStorm: {
        active: false,
        cleared: false,
        frequencyMHz: 1392,
        targetFreqMHz: HYDROGEN_21CM_MHZ,
        filterGain: 28,
        targetGain: TARGET_FILTER_GAIN,
        lockQuality: 0,
        lockHoldSec: 0
      },
      orbit: {
        enabled: false,
        playing: false,
        myr: 0,
        tracedFullOrbit: false,
        maxTracedMyr: 0
      },
      radarAngle: 0,
      time: 0,
      muted: false,
      feedbackText: "",
      feedbackKind: "info",
      feedbackTimer: 0,
      player: {
        x: 0,
        y: 26e3,
        missionsCompleted: 0,
        targetsPlotted: 0
      }
    };
  }
  var MilkyWayAtlasApp = class {
    state;
    renderer;
    audio;
    paused = false;
    rafId = null;
    lastTs = 0;
    savedProgress = null;
    unsubscribeAutoSave = null;
    // DOM references
    canvas;
    hudLayer;
    titleOverlay;
    btnStart;
    btnContinue;
    hudMissionCode;
    hudMissionTitle;
    hudProgress;
    hudObjLabel;
    hudObjText;
    btnOpenTuner;
    btnReplayGuide;
    btnGlossary;
    btnMute;
    viewButtons;
    orbitBar;
    btnOrbitPlay;
    orbitSlider;
    orbitMyrReadout;
    orbitEraLabel;
    feedbackToast;
    wizardModal;
    wizBadge;
    wizTitle;
    wizBody;
    wizRealworld;
    wizVocab;
    wizSkip;
    wizAction;
    tunerModal;
    tunerScope;
    tunerScopeCtx;
    tunerSignalLabel;
    tunerLockPct;
    tunerLockFill;
    tunerFreqVal;
    tunerGainVal;
    sliderFreq;
    sliderGain;
    btnTunerClose;
    glossaryDrawer;
    glossaryList;
    btnGlossaryClose;
    constructor() {
      this.state = createInitialState();
      this.canvas = document.getElementById("radar-canvas");
      this.renderer = new RadarRenderer(this.canvas);
      this.audio = new AtlasAudio();
      this.state.muted = this.audio.isMuted();
      this.hudLayer = document.getElementById("hud-layer");
      this.titleOverlay = document.getElementById("title-overlay");
      this.btnStart = document.getElementById("btn-start");
      this.btnContinue = document.getElementById("btn-continue");
      this.hudMissionCode = document.getElementById("hud-mission-code");
      this.hudMissionTitle = document.getElementById("hud-mission-title");
      this.hudProgress = document.getElementById("hud-progress");
      this.hudObjLabel = document.getElementById("hud-obj-label");
      this.hudObjText = document.getElementById("hud-obj-text");
      this.btnOpenTuner = document.getElementById("btn-open-tuner");
      this.btnReplayGuide = document.getElementById("btn-replay-guide");
      this.btnGlossary = document.getElementById("btn-glossary");
      this.btnMute = document.getElementById("btn-mute");
      this.viewButtons = document.querySelectorAll("[data-view]");
      this.orbitBar = document.getElementById("orbit-bar");
      this.btnOrbitPlay = document.getElementById("btn-orbit-play");
      this.orbitSlider = document.getElementById("orbit-slider");
      this.orbitMyrReadout = document.getElementById("orbit-myr-readout");
      this.orbitEraLabel = document.getElementById("orbit-era-label");
      this.feedbackToast = document.getElementById("feedback-toast");
      this.wizardModal = document.getElementById("wizard-modal");
      this.wizBadge = document.getElementById("wiz-badge");
      this.wizTitle = document.getElementById("wiz-title");
      this.wizBody = document.getElementById("wiz-body");
      this.wizRealworld = document.getElementById("wiz-realworld");
      this.wizVocab = document.getElementById("wiz-vocab");
      this.wizSkip = document.getElementById("wiz-skip");
      this.wizAction = document.getElementById("wiz-action");
      this.tunerModal = document.getElementById("tuner-modal");
      this.tunerScope = document.getElementById("tuner-scope");
      this.tunerScopeCtx = this.tunerScope.getContext("2d");
      this.tunerSignalLabel = document.getElementById("tuner-signal-label");
      this.tunerLockPct = document.getElementById("tuner-lock-pct");
      this.tunerLockFill = document.getElementById("tuner-lock-fill");
      this.tunerFreqVal = document.getElementById("tuner-freq-val");
      this.tunerGainVal = document.getElementById("tuner-gain-val");
      this.sliderFreq = document.getElementById("slider-freq");
      this.sliderGain = document.getElementById("slider-gain");
      this.btnTunerClose = document.getElementById("btn-tuner-close");
      this.glossaryDrawer = document.getElementById("glossary-drawer");
      this.glossaryList = document.getElementById("glossary-list");
      this.btnGlossaryClose = document.getElementById("btn-glossary-close");
      this.renderGlossaryList();
      this.bindEvents();
      this.exposeGameHandle();
      this.hydrateSave();
      void document.fonts?.ready.then(() => {
        this.renderer.resize();
      });
      this.lastTs = performance.now();
      this.loop(this.lastTs);
    }
    async hydrateSave() {
      try {
        const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (loaded && Array.isArray(loaded.plottedIds) && loaded.plottedIds.length > 0) {
          this.savedProgress = {
            ...DEFAULT_SAVE,
            ...loaded,
            highestMission: Number.isFinite(loaded.highestMission) ? loaded.highestMission : 0,
            score: Number.isFinite(loaded.score) ? loaded.score : 0
          };
          this.btnContinue.style.display = "inline-flex";
        }
      } catch {
      }
    }
    persistSave() {
      const payload = {
        schemaVersion: 1,
        highestMission: this.state.missionIndex,
        score: this.state.score,
        plottedIds: [...this.state.plottedIds],
        dustCleared: this.state.dustStorm.cleared,
        orbitTraced: this.state.orbit.tracedFullOrbit
      };
      void saveState(SAVE_KEY, payload);
    }
    bindEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
        void deleteState(SAVE_KEY);
        this.startFreshGame(true);
      });
      this.btnContinue.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
        this.resumeSavedGame();
      });
      this.viewButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const mode = btn.dataset.view;
          if (!mode) return;
          this.audio.unlockAndStart();
          this.audio.playClick();
          this.setViewMode(mode);
        });
      });
      this.btnGlossary.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
        this.toggleGlossary(true);
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.audio.playClick();
        this.toggleGlossary(false);
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStart();
        const muted = this.audio.toggleMute();
        this.state.muted = muted;
        this.btnMute.textContent = muted ? "Audio: Off" : "Audio: On";
      });
      this.btnOpenTuner.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
        this.openTuner(true);
      });
      this.btnTunerClose.addEventListener("click", () => {
        this.audio.playClick();
        this.openTuner(false);
      });
      this.btnReplayGuide.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
        const m = MISSIONS[Math.min(this.state.missionIndex, MISSIONS.length - 1)];
        this.showWizard(m.introWizard, false);
      });
      this.wizAction.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
        this.handleWizardAdvance();
      });
      this.wizSkip.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
        this.state.tutorialActive = false;
        this.closeWizard();
        this.showMissionIntro(0);
      });
      this.sliderFreq.addEventListener("input", () => {
        this.setTunerValues(parseFloat(this.sliderFreq.value), this.state.dustStorm.filterGain);
      });
      this.sliderGain.addEventListener("input", () => {
        this.setTunerValues(this.state.dustStorm.frequencyMHz, parseFloat(this.sliderGain.value));
      });
      document.getElementById("btn-freq-down").addEventListener("click", () => {
        this.setTunerValues(this.state.dustStorm.frequencyMHz - 1.2, this.state.dustStorm.filterGain);
      });
      document.getElementById("btn-freq-up").addEventListener("click", () => {
        this.setTunerValues(this.state.dustStorm.frequencyMHz + 1.2, this.state.dustStorm.filterGain);
      });
      document.getElementById("btn-gain-down").addEventListener("click", () => {
        this.setTunerValues(this.state.dustStorm.frequencyMHz, this.state.dustStorm.filterGain - 4);
      });
      document.getElementById("btn-gain-up").addEventListener("click", () => {
        this.setTunerValues(this.state.dustStorm.frequencyMHz, this.state.dustStorm.filterGain + 4);
      });
      this.btnOrbitPlay.addEventListener("click", () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
        this.state.orbit.playing = !this.state.orbit.playing;
        this.btnOrbitPlay.textContent = this.state.orbit.playing ? "Pause Orbit" : "Play Orbit";
      });
      this.orbitSlider.addEventListener("input", () => {
        this.setOrbitMyr(parseFloat(this.orbitSlider.value));
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.state.screen !== "playing") return;
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        this.renderer.cursorReadout = this.renderer.screenToGalactic(px, py);
        const hovered = this.renderer.findTargetAtScreen(px, py, this.state, e.pointerType === "touch");
        this.renderer.hoveredTargetId = hovered ? hovered.id : null;
        this.canvas.style.cursor = hovered ? "pointer" : "crosshair";
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.state.screen !== "playing") return;
        if (this.state.activeWizard || this.state.tunerOpen) return;
        this.audio.unlockAndStart();
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const hit = this.renderer.findTargetAtScreen(px, py, this.state, e.pointerType === "touch");
        if (hit) {
          this.handleTargetClick(hit);
          return;
        }
        const pos = this.renderer.screenToGalactic(px, py);
        if (pos) {
          this.renderer.addRipple(pos.view, pos.xLy, pos.yLy, "#38bdf8");
          this.audio.playRadarPing();
          if (pos.view === "topdown") {
            this.showFeedback(
              `Radar Ping: ${Math.round(pos.distLy).toLocaleString()} ly from Sgr A* \u2014 tap a pulsing beacon to lock!`,
              "info"
            );
          } else {
            const alt = Math.round(-pos.yLy);
            this.showFeedback(
              `Edge-On Ping: Altitude ${alt >= 0 ? "+" : ""}${alt.toLocaleString()} ly \u2014 tap a pulsing Fermi Bubble beacon!`,
              "info"
            );
          }
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.state.glossaryOpen) this.toggleGlossary(false);
          else if (this.state.tunerOpen) this.openTuner(false);
        } else if (this.state.tunerOpen) {
          if (e.key === "ArrowLeft") {
            this.setTunerValues(this.state.dustStorm.frequencyMHz - 0.8, this.state.dustStorm.filterGain);
          } else if (e.key === "ArrowRight") {
            this.setTunerValues(this.state.dustStorm.frequencyMHz + 0.8, this.state.dustStorm.filterGain);
          } else if (e.key === "ArrowUp") {
            this.setTunerValues(this.state.dustStorm.frequencyMHz, this.state.dustStorm.filterGain + 3);
          } else if (e.key === "ArrowDown") {
            this.setTunerValues(this.state.dustStorm.frequencyMHz, this.state.dustStorm.filterGain - 3);
          }
        }
      });
    }
    startFreshGame(showTutorial) {
      const prevTime = this.state.time;
      const prevMuted = this.state.muted;
      this.state = createInitialState();
      this.state.time = prevTime;
      this.state.muted = prevMuted;
      this.state.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.hudLayer.classList.remove("hidden");
      this.btnMute.textContent = this.state.muted ? "Audio: Off" : "Audio: On";
      this.setupAutoSave();
      this.updateHud();
      if (showTutorial) {
        this.state.tutorialActive = true;
        this.state.tutorialStep = 0;
        this.showWizard(TUTORIAL_STEPS[0], true);
      } else {
        this.showMissionIntro(0);
      }
    }
    resumeSavedGame() {
      if (!this.savedProgress) {
        this.startFreshGame(true);
        return;
      }
      this.startFreshGame(false);
      this.closeWizard();
      this.state.missionIndex = Math.min(this.savedProgress.highestMission, MISSIONS.length - 1);
      this.state.score = this.savedProgress.score;
      this.state.plottedIds = [...this.savedProgress.plottedIds];
      this.state.dustStorm.cleared = this.savedProgress.dustCleared;
      this.state.dustStorm.active = this.state.missionIndex >= 2 && !this.state.dustStorm.cleared;
      this.state.orbit.enabled = this.state.missionIndex >= 3;
      this.state.orbit.tracedFullOrbit = this.savedProgress.orbitTraced;
      this.state.player.targetsPlotted = this.state.plottedIds.length;
      this.state.player.missionsCompleted = this.state.missionIndex;
      this.updateHud();
      this.showFeedback("Welcome back, Cartographer! Your Milky Way Atlas has been restored.", "info");
    }
    setupAutoSave() {
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          [SAVE_KEY]: {
            schemaVersion: 1,
            highestMission: this.state.missionIndex,
            score: this.state.score,
            plottedIds: [...this.state.plottedIds],
            dustCleared: this.state.dustStorm.cleared,
            orbitTraced: this.state.orbit.tracedFullOrbit
          }
        }),
        { intervalMs: 1e4 }
      );
    }
    setViewMode(mode) {
      this.state.viewMode = mode;
      this.viewButtons.forEach((b) => {
        b.classList.toggle("active", b.dataset.view === mode);
      });
    }
    syncHudVisibility() {
      const showHud = this.state.screen !== "title" && !this.state.activeWizard && !this.state.tunerOpen;
      this.hudLayer.classList.toggle("hidden", !showHud);
    }
    showWizard(card, canSkip) {
      this.state.activeWizard = card;
      this.wizBadge.textContent = card.badge;
      this.wizTitle.textContent = card.title;
      this.wizBody.textContent = card.body;
      this.wizRealworld.textContent = `Real-World Astronomy: ${card.realWorldNote}`;
      this.wizAction.textContent = card.actionLabel;
      this.wizSkip.style.display = canSkip ? "inline-flex" : "none";
      this.wizVocab.innerHTML = "";
      for (const termId of card.glossaryIds) {
        const term = getGlossaryById(termId);
        if (!term) continue;
        const chip = document.createElement("button");
        chip.className = "vocab-chip";
        chip.textContent = `? ${term.term}`;
        chip.addEventListener("click", () => {
          this.audio.playClick();
          this.toggleGlossary(true, term.id);
        });
        this.wizVocab.appendChild(chip);
      }
      this.wizardModal.classList.remove("hidden");
      this.syncHudVisibility();
    }
    closeWizard() {
      this.state.activeWizard = null;
      this.wizardModal.classList.add("hidden");
      this.syncHudVisibility();
    }
    handleWizardAdvance() {
      if (this.state.tutorialActive) {
        this.state.tutorialStep += 1;
        if (this.state.tutorialStep < TUTORIAL_STEPS.length) {
          this.showWizard(TUTORIAL_STEPS[this.state.tutorialStep], true);
          return;
        }
        this.state.tutorialActive = false;
        this.closeWizard();
        this.showMissionIntro(0);
        return;
      }
      const currentCard = this.state.activeWizard;
      this.closeWizard();
      if (currentCard?.id === "wiz-m3" && !this.state.dustStorm.cleared) {
        this.openTuner(true);
      }
    }
    showMissionIntro(missionIdx) {
      const mission = MISSIONS[missionIdx];
      if (!mission) return;
      this.setViewMode(mission.recommendedView);
      if (mission.requiresTuner && !this.state.dustStorm.cleared) {
        this.state.dustStorm.active = true;
      }
      if (mission.requiresOrbitTrace) {
        this.state.orbit.enabled = true;
      }
      this.updateHud();
      this.showWizard(mission.introWizard, false);
    }
    handleTargetClick(target) {
      if (this.state.plottedIds.includes(target.id)) {
        this.audio.playRadarPing();
        this.showFeedback(`${target.name}: ${target.discoveredFact}`, "info");
        return;
      }
      if (target.requiresDustClear && this.state.dustStorm.active && !this.state.dustStorm.cleared) {
        this.audio.playMiss();
        this.showFeedback("Thick cosmic dust blocks this arm! Open the 21-cm Radio Tuner first.", "warn");
        this.openTuner(true);
        return;
      }
      this.plotTarget(target);
    }
    plotTarget(target) {
      if (this.state.plottedIds.includes(target.id)) return false;
      this.state.plottedIds.push(target.id);
      this.state.score += 150;
      this.state.player.targetsPlotted = this.state.plottedIds.length;
      this.renderer.addRipple(target.view, target.xLy, target.yLy, target.color);
      this.audio.playTargetLock();
      if (navigator.vibrate) {
        navigator.vibrate(15);
      }
      this.showFeedback(`\u2713 Locked: ${target.name} (+150 pts) \u2014 ${target.discoveredFact}`, "success");
      this.persistSave();
      this.checkMissionProgress();
      this.updateHud();
      return true;
    }
    checkMissionProgress() {
      const mission = MISSIONS[this.state.missionIndex];
      if (!mission) return;
      const allTargetsPlotted = mission.targetIds.every((id) => this.state.plottedIds.includes(id));
      const tunerDone = !mission.requiresTuner || this.state.dustStorm.cleared;
      const orbitDone = !mission.requiresOrbitTrace || this.state.orbit.tracedFullOrbit;
      if (allTargetsPlotted && tunerDone && orbitDone) {
        this.audio.playMissionComplete();
        this.state.score += 300;
        this.state.player.missionsCompleted = Math.max(
          this.state.player.missionsCompleted,
          this.state.missionIndex + 1
        );
        if (this.state.missionIndex < MISSIONS.length - 1) {
          this.state.missionIndex += 1;
          this.persistSave();
          this.showMissionIntro(this.state.missionIndex);
        } else {
          this.state.screen = "complete";
          this.persistSave();
          this.showWizard(
            {
              id: "wiz-complete",
              badge: "ATLAS COMPLETE \u2022 MASTER CARTOGRAPHER",
              title: "You Mapped the Milky Way!",
              body: `Incredible work! From inside the Orion Spur (~26,000 ly out), you anchored Sgr A* & the Central Bar, charted our Local Supernova Bubble, tuned 21-cm radio waves through a cosmic dust storm, revealed the twin gamma-ray Fermi Bubbles, and traced Earth's 230-million-year Galactic Year!`,
              realWorldNote: `Final Score: ${this.state.score.toLocaleString()} pts. You can keep exploring both views, the Orbit Scrubber, and the Glossary anytime.`,
              glossaryIds: ["sgr-a", "orion-spur", "fermi-bubbles", "galactic-year"],
              actionLabel: "Continue Free Explore"
            },
            false
          );
        }
      }
    }
    openTuner(open) {
      this.state.tunerOpen = open;
      this.tunerModal.classList.toggle("hidden", !open);
      this.syncHudVisibility();
      if (open) {
        this.sliderFreq.value = String(this.state.dustStorm.frequencyMHz);
        this.sliderGain.value = String(this.state.dustStorm.filterGain);
        this.updateTunerLock();
      } else {
        this.audio.setTunerAudio(false, 0, 0.5);
      }
    }
    setTunerValues(freqMHz, gain) {
      const f = Math.max(1380, Math.min(1460, Math.round(freqMHz * 10) / 10));
      const g = Math.max(0, Math.min(100, Math.round(gain)));
      this.state.dustStorm.frequencyMHz = f;
      this.state.dustStorm.filterGain = g;
      this.sliderFreq.value = String(f);
      this.sliderGain.value = String(g);
      this.updateTunerLock();
    }
    updateTunerLock() {
      const ds = this.state.dustStorm;
      const freqErr = Math.abs(ds.frequencyMHz - ds.targetFreqMHz);
      const gainErr = Math.abs(ds.filterGain - ds.targetGain);
      const freqScore = Math.max(0, 1 - freqErr / 14);
      const gainScore = Math.max(0, 1 - gainErr / 40);
      ds.lockQuality = Math.pow(freqScore, 1.3) * 0.72 + Math.pow(gainScore, 1.1) * 0.28;
      this.tunerFreqVal.textContent = `${ds.frequencyMHz.toFixed(1)} MHz`;
      this.tunerGainVal.textContent = `${Math.round(ds.filterGain)}%`;
      const pct = Math.round(ds.lockQuality * 100);
      this.tunerLockPct.textContent = `LOCK: ${pct}%`;
      this.tunerLockFill.style.width = `${pct}%`;
      if (ds.lockQuality >= 0.92) {
        this.tunerSignalLabel.textContent = "\u2713 21-CM HYDROGEN LOCKED \u2014 CLEAR HUM";
        this.tunerSignalLabel.style.color = "#34d399";
      } else if (ds.lockQuality >= 0.65) {
        this.tunerSignalLabel.textContent = "SIGNAL CLEARING \u2014 FINE-TUNE DIAL";
        this.tunerSignalLabel.style.color = "#38bdf8";
      } else {
        this.tunerSignalLabel.textContent = "STATIC INTERFERENCE \u2014 TUNE TO 1420.4 MHz";
        this.tunerSignalLabel.style.color = "#fbbf24";
      }
      const freqRatio = (ds.frequencyMHz - 1380) / 80;
      this.audio.setTunerAudio(this.state.tunerOpen && !ds.cleared, ds.lockQuality, freqRatio);
    }
    renderTunerScope() {
      if (!this.state.tunerOpen) return;
      const ctx = this.tunerScopeCtx;
      const w = this.tunerScope.width;
      const h = this.tunerScope.height;
      const q = this.state.dustStorm.lockQuality;
      ctx.fillStyle = "#020814";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      for (let x = 44; x < w; x += 44) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      ctx.stroke();
      ctx.strokeStyle = q >= 0.92 ? "#34d399" : q >= 0.65 ? "#38bdf8" : "#fbbf24";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const noiseAmp = (1 - q) * 34;
      const signalAmp = 10 + q * 24;
      for (let x = 0; x <= w; x += 3) {
        const t = x / w;
        const cleanWave = Math.sin(t * Math.PI * 10 + this.state.time * 7.5) * signalAmp;
        const jitter = (Math.sin(x * 1.9 + this.state.time * 43) * 0.6 + Math.cos(x * 3.7 - this.state.time * 61) * 0.4) * noiseAmp;
        const y = h * 0.5 + cleanWave + jitter;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    setOrbitMyr(myr) {
      const clamped = Math.max(0, Math.min(GALACTIC_YEAR_MYR, Math.round(myr)));
      this.state.orbit.myr = clamped;
      this.state.orbit.maxTracedMyr = Math.max(this.state.orbit.maxTracedMyr, clamped);
      this.orbitSlider.value = String(clamped);
      this.orbitMyrReadout.textContent = `${clamped} / ${GALACTIC_YEAR_MYR} Myr`;
      let nearest = ORBIT_MILESTONES[0];
      let bestDiff = Infinity;
      for (const m of ORBIT_MILESTONES) {
        const diff = Math.abs(m.myr - clamped);
        if (diff < bestDiff) {
          bestDiff = diff;
          nearest = m;
        }
      }
      this.orbitEraLabel.textContent = `${nearest.label} \u2014 ${nearest.detail}`;
      if (!this.state.orbit.tracedFullOrbit && this.state.orbit.maxTracedMyr >= 215) {
        this.state.orbit.tracedFullOrbit = true;
        this.showFeedback("\u2713 One full 230-Million-Year Galactic Year traced around Sgr A*!", "success");
        this.checkMissionProgress();
        this.updateHud();
      }
    }
    toggleGlossary(open, highlightId) {
      this.state.glossaryOpen = open;
      this.state.highlightedTermId = highlightId || null;
      this.glossaryDrawer.classList.toggle("open", open);
      const items = this.glossaryList.querySelectorAll(".glossary-item");
      items.forEach((el) => {
        const match = el.dataset.termId === highlightId;
        el.classList.toggle("highlighted", match);
        if (match) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }
    renderGlossaryList() {
      this.glossaryList.innerHTML = "";
      for (const item of GLOSSARY_TERMS) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.dataset.termId = item.id;
        card.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-term">${item.term}</span>
          <span class="glossary-cat">${item.category}</span>
        </div>
        <p class="glossary-def">${item.plainDefinition}</p>
        <p class="glossary-analogy"><strong>Everyday Analogy:</strong> ${item.everydayAnalogy}</p>
        <p class="glossary-tool"><strong>Real-World Tool:</strong> ${item.realWorldTool}</p>
      `;
        this.glossaryList.appendChild(card);
      }
    }
    showFeedback(text, kind) {
      this.state.feedbackText = text;
      this.state.feedbackKind = kind;
      this.state.feedbackTimer = 4.6;
      this.feedbackToast.textContent = text;
      this.feedbackToast.className = `visible ${kind}`;
    }
    updateHud() {
      const mission = MISSIONS[Math.min(this.state.missionIndex, MISSIONS.length - 1)];
      this.hudMissionCode.textContent = this.state.screen === "complete" ? "ATLAS COMPLETE" : mission.code;
      this.hudMissionTitle.textContent = this.state.screen === "complete" ? "Free Explore Mode" : mission.title;
      this.hudProgress.textContent = `${this.state.plottedIds.length}/${TARGET_NODES.length} Mapped`;
      const needsTuner = this.state.missionIndex === 2 && this.state.dustStorm.active && !this.state.dustStorm.cleared;
      this.btnOpenTuner.style.display = needsTuner ? "inline-flex" : "none";
      this.orbitBar.classList.toggle("hidden", !this.state.orbit.enabled);
      if (this.state.screen === "complete") {
        this.hudObjLabel.textContent = "FREE EXPLORE";
        this.hudObjText.textContent = "All 9 galactic structures charted! Scrub the 230-Myr orbit or tap any marker to revisit facts.";
        return;
      }
      if (needsTuner) {
        this.hudObjLabel.textContent = "COSMIC DUST STORM";
        this.hudObjText.textContent = "Open the 21-cm Radio Tuner and lock onto 1420.4 MHz to clear static interference.";
        return;
      }
      const nextTargetId = mission.targetIds.find((id) => !this.state.plottedIds.includes(id));
      if (nextTargetId) {
        const target = getTargetById(nextTargetId);
        if (target) {
          this.hudObjLabel.textContent = `NEXT TARGET (${target.view === "edgeon" ? "EDGE-ON VIEW" : "TOP-DOWN RADAR"})`;
          this.hudObjText.textContent = target.hint;
          return;
        }
      }
      if (mission.requiresOrbitTrace && !this.state.orbit.tracedFullOrbit) {
        this.hudObjLabel.textContent = "GALACTIC YEAR LAB";
        this.hudObjText.textContent = "Press Play Orbit or drag the 230-Myr slider to trace one full orbit of Earth around Sgr A*!";
      }
    }
    step(dt) {
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      this.state.time += safeDt;
      this.state.radarAngle = (this.state.radarAngle + safeDt * 0.52) % (Math.PI * 2);
      this.renderer.update(safeDt);
      if (this.state.feedbackTimer > 0) {
        this.state.feedbackTimer -= safeDt;
        if (this.state.feedbackTimer <= 0) {
          this.feedbackToast.classList.remove("visible");
        }
      }
      if (this.state.tunerOpen && this.state.dustStorm.active && !this.state.dustStorm.cleared) {
        if (this.state.dustStorm.lockQuality >= 0.92) {
          this.state.dustStorm.lockHoldSec += safeDt;
          if (this.state.dustStorm.lockHoldSec >= 0.65) {
            this.state.dustStorm.cleared = true;
            this.state.dustStorm.active = false;
            this.state.score += 250;
            this.audio.setTunerAudio(false, 1, 0.5);
            this.audio.playDustCleared();
            this.openTuner(false);
            this.persistSave();
            this.showFeedback(
              "\u2713 21-cm Signal Locked! Dust storm pierced\u2014Scutum-Centaurus & Outer Arm revealed!",
              "success"
            );
            this.updateHud();
          }
        } else {
          this.state.dustStorm.lockHoldSec = Math.max(0, this.state.dustStorm.lockHoldSec - safeDt);
        }
        this.renderTunerScope();
      }
      if (this.state.orbit.enabled && this.state.orbit.playing) {
        const nextMyr = (this.state.orbit.myr + safeDt * 32) % (GALACTIC_YEAR_MYR + 1);
        this.setOrbitMyr(nextMyr);
      }
      this.renderer.render(this.state);
    }
    loop = (ts) => {
      const dt = (ts - this.lastTs) / 1e3;
      this.lastTs = ts;
      if (!this.paused) {
        this.step(dt);
      }
      this.rafId = window.requestAnimationFrame(this.loop);
    };
    exposeGameHandle() {
      const app = this;
      const handle = {
        get state() {
          return app.state;
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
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
        },
        setViewMode: (mode) => {
          this.setViewMode(mode);
          this.renderer.render(this.state);
        },
        plotTargetById: (id) => {
          const target = getTargetById(id);
          if (!target) return false;
          return this.plotTarget(target);
        },
        tuneRadio: (freqMHz, gain) => {
          this.openTuner(true);
          this.setTunerValues(freqMHz, gain);
        },
        setOrbitMyr: (myr) => {
          this.state.orbit.enabled = true;
          this.setOrbitMyr(myr);
        },
        startMissionPlay: () => {
          this.startFreshGame(false);
          this.closeWizard();
        }
      };
      window.game = handle;
    }
  };
  new MilkyWayAtlasApp();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9zb3VuZC50cyIsICIuLi9zcmMvZGF0YS9hc3Ryb25vbXkudHMiLCAiLi4vc3JjL3JlbmRlci9yYWRhclJlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBBdGxhc0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIHN0YXJ0ZWRCZ20gPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21Ob2RlczogQXVkaW9Ob2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBjaGltZVRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICAvLyBSYWRpbyB0dW5lciBjb250aW51b3VzIHN5bnRoIG5vZGVzXG4gIHByaXZhdGUgdHVuZXJBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBub2lzZVNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3RhdGljR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdGF0aWNGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjcmFja2xlTGZvOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNyYWNrbGVHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgaHVtT3NjczogT3NjaWxsYXRvck5vZGVbXSA9IFtdO1xuICBwcml2YXRlIGh1bUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaHVtRmlsdGVyOiBCaXF1YWRGaWx0ZXJOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHVuZXJNYXN0ZXI6IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbWlsa3l3YXlfYXRsYXNfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5zdGFydGVkQmdtICYmIHRoaXMuYXVkaW8uY29udGV4dCAmJiB0aGlzLmF1ZGlvLmJnbUdhaW4pIHtcbiAgICAgIHRoaXMuc3RhcnRBbWJpZW50U3BhY2VCZ20oKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0QW1iaWVudFNwYWNlQmdtKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBiZ21HYWluID0gdGhpcy5hdWRpby5iZ21HYWluO1xuICAgIGlmICghY3R4IHx8ICFiZ21HYWluIHx8IHRoaXMuc3RhcnRlZEJnbSkgcmV0dXJuO1xuICAgIHRoaXMuc3RhcnRlZEJnbSA9IHRydWU7XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgbWFzdGVyUGFkID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBtYXN0ZXJQYWQuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgbWFzdGVyUGFkLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjQyLCBub3cgKyAyLjUpO1xuXG4gICAgY29uc3QgbG93cGFzcyA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBsb3dwYXNzLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgbG93cGFzcy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNDIwLCBub3cpO1xuICAgIGxvd3Bhc3MuUS5zZXRWYWx1ZUF0VGltZSgxLjQsIG5vdyk7XG5cbiAgICAvLyBTbG93IGJyZWF0aGluZyBmaWx0ZXIgTEZPXG4gICAgY29uc3QgbGZvID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBsZm9HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBsZm8udHlwZSA9ICdzaW5lJztcbiAgICBsZm8uZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDAuMDgsIG5vdyk7XG4gICAgbGZvR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDE2MCwgbm93KTtcbiAgICBsZm8uY29ubmVjdChsZm9HYWluKTtcbiAgICBsZm9HYWluLmNvbm5lY3QobG93cGFzcy5mcmVxdWVuY3kpO1xuICAgIGxmby5zdGFydChub3cpO1xuXG4gICAgbG93cGFzcy5jb25uZWN0KG1hc3RlclBhZCk7XG4gICAgbWFzdGVyUGFkLmNvbm5lY3QoYmdtR2Fpbik7XG5cbiAgICAvLyBMdXNoIHdhcm0gc3BhY2UgY2hvcmQgKEQyLCBBMiwgRTMsIEYjMylcbiAgICBjb25zdCBmcmVxcyA9IFs3My40MiwgMTEwLjAsIDE2NC44MSwgMTg1LjBdO1xuICAgIGNvbnN0IHR5cGVzOiBPc2NpbGxhdG9yVHlwZVtdID0gWydzaW5lJywgJ3RyaWFuZ2xlJywgJ3NpbmUnLCAnc2luZSddO1xuICAgIGNvbnN0IGdhaW5zID0gWzAuMzUsIDAuMiwgMC4xNiwgMC4xMV07XG5cbiAgICBmcmVxcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9IHR5cGVzW2ldO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgICAgb3NjLmRldHVuZS5zZXRWYWx1ZUF0VGltZSgoaSAtIDEuNSkgKiA0LCBub3cpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKGdhaW5zW2ldLCBub3cpO1xuICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3QobG93cGFzcyk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIHRoaXMuYmdtTm9kZXMucHVzaChvc2MsIGcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5iZ21Ob2Rlcy5wdXNoKG1hc3RlclBhZCwgbG93cGFzcywgbGZvLCBsZm9HYWluKTtcblxuICAgIC8vIE9jY2FzaW9uYWwgc29mdCBzdGVsbGFyIGNoaW1lIGhhcm1vbmljc1xuICAgIGNvbnN0IGNoaW1lTm90ZXMgPSBbNTg3LjMzLCA2NTkuMjUsIDczOS45OSwgODgwLjAsIDExMDguNzNdO1xuICAgIHRoaXMuY2hpbWVUaW1lciA9IHdpbmRvdy5zZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYXVkaW8uY29udGV4dCB8fCAhdGhpcy5hdWRpby5iZ21HYWluIHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5hdWRpby5jb250ZXh0LnN0YXRlICE9PSAncnVubmluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLmF1ZGlvLmNvbnRleHQuY3VycmVudFRpbWU7XG4gICAgICBjb25zdCBub3RlID0gY2hpbWVOb3Rlc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBjaGltZU5vdGVzLmxlbmd0aCldO1xuICAgICAgY29uc3Qgb3NjID0gdGhpcy5hdWRpby5jb250ZXh0LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmF1ZGlvLmNvbnRleHQuY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKG5vdGUsIHQpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgdCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4wNDUsIHQgKyAwLjE4KTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgdCArIDMuMik7XG4gICAgICBvc2MuY29ubmVjdChnKTtcbiAgICAgIGcuY29ubmVjdCh0aGlzLmF1ZGlvLmJnbUdhaW4pO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDMuMyk7XG4gICAgfSwgNDYwMCk7XG4gIH1cblxuICBwdWJsaWMgc2V0VHVuZXJBdWRpbyhhY3RpdmU6IGJvb2xlYW4sIGxvY2tRdWFsaXR5OiBudW1iZXIsIGZyZXFSYXRpbzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcblxuICAgIGlmIChhY3RpdmUgJiYgIXRoaXMudHVuZXJBY3RpdmUpIHtcbiAgICAgIHRoaXMuc3RhcnRUdW5lck5vZGVzKGN0eCwgc2Z4R2Fpbik7XG4gICAgfSBlbHNlIGlmICghYWN0aXZlICYmIHRoaXMudHVuZXJBY3RpdmUpIHtcbiAgICAgIHRoaXMuc3RvcFR1bmVyTm9kZXMoY3R4KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoIWFjdGl2ZSB8fCAhdGhpcy50dW5lckFjdGl2ZSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IHEgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBsb2NrUXVhbGl0eSkpO1xuXG4gICAgLy8gU3RhdGljIGZhZGVzIHNtb290aGx5IGZyb20gMC4yNCBkb3duIHRvIG5lYXItemVybyBhcyBsb2NrIGFwcHJvYWNoZXMgMS4wXG4gICAgY29uc3Qgc3RhdGljVm9sID0gTWF0aC5wb3coMSAtIHEsIDEuNTUpICogMC4yNjtcbiAgICBpZiAodGhpcy5zdGF0aWNHYWluKSB7XG4gICAgICB0aGlzLnN0YXRpY0dhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoc3RhdGljVm9sLCBub3csIDAuMDUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGF0aWNGaWx0ZXIpIHtcbiAgICAgIC8vIFN3ZWVwIGJhbmRwYXNzIGZpbHRlciB3aXRoIHJhZGlvIGRpYWwgZm9yIGF1dGhlbnRpYyBhbmFsb2cgdHVuZXIgZmVlbFxuICAgICAgY29uc3QgY2VudGVyRnJlcSA9IDYwMCArIGZyZXFSYXRpbyAqIDIyMDA7XG4gICAgICB0aGlzLnN0YXRpY0ZpbHRlci5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGNlbnRlckZyZXEsIG5vdywgMC4wNCk7XG4gICAgICB0aGlzLnN0YXRpY0ZpbHRlci5RLnNldFRhcmdldEF0VGltZSgwLjkgKyBxICogMy41LCBub3csIDAuMDUpO1xuICAgIH1cblxuICAgIC8vIENsZWFyIGhhcm1vbmljIGh1bSBzd2VsbHMgY2xlYW5seSBhcyBsb2NrUXVhbGl0eSByaXNlc1xuICAgIGNvbnN0IGh1bVZvbCA9IE1hdGgucG93KHEsIDEuOCkgKiAwLjI0O1xuICAgIGlmICh0aGlzLmh1bUdhaW4pIHtcbiAgICAgIHRoaXMuaHVtR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZShodW1Wb2wsIG5vdywgMC4wNik7XG4gICAgfVxuICAgIGlmICh0aGlzLmh1bUZpbHRlcikge1xuICAgICAgdGhpcy5odW1GaWx0ZXIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSgzMjAgKyBxICogMTYwMCwgbm93LCAwLjA2KTtcbiAgICB9XG4gICAgLy8gU2xpZ2h0IHBpdGNoIHB1bGwtaW4gYXMgeW91IGFwcHJvYWNoIGV4YWN0IDE0MjAuNCBNSHpcbiAgICBjb25zdCBkZXR1bmVDZW50cyA9IChmcmVxUmF0aW8gLSAwLjUpICogKDEgLSBxKSAqIDQ1O1xuICAgIHRoaXMuaHVtT3Njcy5mb3JFYWNoKChvc2MpID0+IHtcbiAgICAgIG9zYy5kZXR1bmUuc2V0VGFyZ2V0QXRUaW1lKGRldHVuZUNlbnRzLCBub3csIDAuMDQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFR1bmVyTm9kZXMoY3R4OiBBdWRpb0NvbnRleHQsIHNmeEdhaW46IEdhaW5Ob2RlKTogdm9pZCB7XG4gICAgdGhpcy50dW5lckFjdGl2ZSA9IHRydWU7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3QgbWFzdGVyID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBtYXN0ZXIuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBtYXN0ZXIuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgxLjAsIG5vdyArIDAuMTUpO1xuICAgIG1hc3Rlci5jb25uZWN0KHNmeEdhaW4pO1xuICAgIHRoaXMudHVuZXJNYXN0ZXIgPSBtYXN0ZXI7XG5cbiAgICAvLyAzLXNlY29uZCBub2lzZSBidWZmZXIgd2l0aCBzdWJ0bGUgY3JhY2tsZSBzcGlrZXNcbiAgICBjb25zdCBzYW1wbGVSYXRlID0gY3R4LnNhbXBsZVJhdGU7XG4gICAgY29uc3QgbGVuZ3RoID0gc2FtcGxlUmF0ZSAqIDM7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBsZW5ndGgsIHNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgbGV0IGxhc3QgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHdoaXRlID0gTWF0aC5yYW5kb20oKSAqIDIgLSAxO1xuICAgICAgbGFzdCA9IChsYXN0ICsgMC4wNCAqIHdoaXRlKSAvIDEuMDQ7XG4gICAgICBjb25zdCBjcmFja2xlID0gTWF0aC5yYW5kb20oKSA+IDAuOTk2ID8gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiAwLjg1IDogMDtcbiAgICAgIGRhdGFbaV0gPSBNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgbGFzdCAqIDIuNiArIHdoaXRlICogMC4yMiArIGNyYWNrbGUpKTtcbiAgICB9XG5cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBidWZmZXI7XG4gICAgbm9pc2UubG9vcCA9IHRydWU7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTQwMCwgbm93KTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgxLjIsIG5vdyk7XG5cbiAgICBjb25zdCBzdGF0aWNHID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBzdGF0aWNHLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcblxuICAgIC8vIFN1YnRsZSBhbXBsaXR1ZGUgZmx1dHRlciBvbiBzdGF0aWNcbiAgICBjb25zdCBjcmFja2xlTGZvID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBjcmFja2xlRyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgY3JhY2tsZUxmby50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBjcmFja2xlTGZvLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxMSwgbm93KTtcbiAgICBjcmFja2xlRy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDQsIG5vdyk7XG4gICAgY3JhY2tsZUxmby5jb25uZWN0KGNyYWNrbGVHKTtcbiAgICBjcmFja2xlRy5jb25uZWN0KHN0YXRpY0cuZ2Fpbik7XG5cbiAgICBub2lzZS5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3Qoc3RhdGljRyk7XG4gICAgc3RhdGljRy5jb25uZWN0KG1hc3Rlcik7XG5cbiAgICBub2lzZS5zdGFydChub3cpO1xuICAgIGNyYWNrbGVMZm8uc3RhcnQobm93KTtcblxuICAgIHRoaXMubm9pc2VTb3VyY2UgPSBub2lzZTtcbiAgICB0aGlzLnN0YXRpY0ZpbHRlciA9IGZpbHRlcjtcbiAgICB0aGlzLnN0YXRpY0dhaW4gPSBzdGF0aWNHO1xuICAgIHRoaXMuY3JhY2tsZUxmbyA9IGNyYWNrbGVMZm87XG4gICAgdGhpcy5jcmFja2xlR2FpbiA9IGNyYWNrbGVHO1xuXG4gICAgLy8gQ2xlYXIgcmVzb25hbnQgaGFybW9uaWMgaHVtIChBMywgRTQsIEE0LCBDIzUpXG4gICAgY29uc3QgaHVtRmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGh1bUZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIGh1bUZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjAwLCBub3cpO1xuXG4gICAgY29uc3QgaHVtRyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgaHVtRy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuXG4gICAgaHVtRmlsdGVyLmNvbm5lY3QoaHVtRyk7XG4gICAgaHVtRy5jb25uZWN0KG1hc3Rlcik7XG5cbiAgICBjb25zdCBodW1GcmVxcyA9IFsyMjAsIDMyOS42MywgNDQwLCA2NTkuMjVdO1xuICAgIGNvbnN0IGh1bUFtcHMgPSBbMC40NSwgMC4yOCwgMC4yMiwgMC4xMl07XG4gICAgdGhpcy5odW1Pc2NzID0gaHVtRnJlcXMubWFwKChmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gaWR4ID09PSAwID8gJ3RyaWFuZ2xlJyA6ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgbm93KTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZShodW1BbXBzW2lkeF0sIG5vdyk7XG4gICAgICBvc2MuY29ubmVjdChnKTtcbiAgICAgIGcuY29ubmVjdChodW1GaWx0ZXIpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICByZXR1cm4gb3NjO1xuICAgIH0pO1xuXG4gICAgdGhpcy5odW1GaWx0ZXIgPSBodW1GaWx0ZXI7XG4gICAgdGhpcy5odW1HYWluID0gaHVtRztcbiAgfVxuXG4gIHByaXZhdGUgc3RvcFR1bmVyTm9kZXMoY3R4OiBBdWRpb0NvbnRleHQpOiB2b2lkIHtcbiAgICB0aGlzLnR1bmVyQWN0aXZlID0gZmFsc2U7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGlmICh0aGlzLnR1bmVyTWFzdGVyKSB7XG4gICAgICB0aGlzLnR1bmVyTWFzdGVyLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKDAuMDAwMSwgbm93LCAwLjA1KTtcbiAgICB9XG4gICAgY29uc3Qgbm9pc2UgPSB0aGlzLm5vaXNlU291cmNlO1xuICAgIGNvbnN0IGxmbyA9IHRoaXMuY3JhY2tsZUxmbztcbiAgICBjb25zdCBvc2NzID0gWy4uLnRoaXMuaHVtT3Njc107XG4gICAgY29uc3QgbWFzdGVyID0gdGhpcy50dW5lck1hc3RlcjtcblxuICAgIHRoaXMubm9pc2VTb3VyY2UgPSBudWxsO1xuICAgIHRoaXMuc3RhdGljR2FpbiA9IG51bGw7XG4gICAgdGhpcy5zdGF0aWNGaWx0ZXIgPSBudWxsO1xuICAgIHRoaXMuY3JhY2tsZUxmbyA9IG51bGw7XG4gICAgdGhpcy5jcmFja2xlR2FpbiA9IG51bGw7XG4gICAgdGhpcy5odW1Pc2NzID0gW107XG4gICAgdGhpcy5odW1HYWluID0gbnVsbDtcbiAgICB0aGlzLmh1bUZpbHRlciA9IG51bGw7XG4gICAgdGhpcy50dW5lck1hc3RlciA9IG51bGw7XG5cbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBub2lzZT8uc3RvcCgpO1xuICAgICAgICBsZm8/LnN0b3AoKTtcbiAgICAgICAgb3Njcy5mb3JFYWNoKChvKSA9PiBvLnN0b3AoKSk7XG4gICAgICAgIG1hc3Rlcj8uZGlzY29ubmVjdCgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBhbHJlYWR5LXN0b3BwZWQgbm9kZXNcbiAgICAgIH1cbiAgICB9LCAyMjApO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDY4MCwgOTIwLCAwLjA2LCAnc2luZScsIDAuMTQpO1xuICB9XG5cbiAgcHVibGljIHBsYXlSYWRhclBpbmcoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg5ODAsIDEyODAsIDAuMTgsICdzaW5lJywgMC4xNik7XG4gIH1cblxuICBwdWJsaWMgcGxheVRhcmdldExvY2soKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA2NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCB0KTtcbiAgICAgIGcuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjIyLCB0ICsgMC4wMik7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIHQgKyAwLjM4KTtcbiAgICAgIG9zYy5jb25uZWN0KGcpO1xuICAgICAgZy5jb25uZWN0KHNmeCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC40KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RHVzdENsZWFyZWQoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNTU0LjM3LCA2NTkuMjUsIDg4MCwgMTEwOC43M107XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDg7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgdCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yNCwgdCArIDAuMDMpO1xuICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCB0ICsgMC42NSk7XG4gICAgICBvc2MuY29ubmVjdChnKTtcbiAgICAgIGcuY29ubmVjdChzZngpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNyk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU1pc3Npb25Db21wbGV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnggfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgY2hvcmQgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgOTg3Ljc3LCAxMzE4LjUxXTtcbiAgICBjaG9yZC5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDk7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgdCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCB0ICsgMC4wNCk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIHQgKyAwLjc1KTtcbiAgICAgIG9zYy5jb25uZWN0KGcpO1xuICAgICAgZy5jb25uZWN0KHNmeCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC44KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5TWlzcygpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDI2MCwgMTc1LCAwLjE0LCAnc2F3dG9vdGgnLCAwLjExKTtcbiAgfVxuXG4gIHByaXZhdGUgcGxheVRvbmUoXG4gICAgc3RhcnRGcmVxOiBudW1iZXIsXG4gICAgZW5kRnJlcTogbnVtYmVyLFxuICAgIGR1cmF0aW9uOiBudW1iZXIsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUsXG4gICAgdm9sdW1lOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBzZnggPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gdHlwZTtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKHN0YXJ0RnJlcSwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoZW5kRnJlcSwgbm93ICsgZHVyYXRpb24pO1xuICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgZy5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHZvbHVtZSwgbm93ICsgMC4wMTUpO1xuICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuICAgIG9zYy5jb25uZWN0KGcpO1xuICAgIGcuY29ubmVjdChzZngpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIGR1cmF0aW9uICsgMC4wMik7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jaGltZVRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJJbnRlcnZhbCh0aGlzLmNoaW1lVGltZXIpO1xuICAgICAgdGhpcy5jaGltZVRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgaWYgKHRoaXMuYXVkaW8uY29udGV4dCAmJiB0aGlzLnR1bmVyQWN0aXZlKSB7XG4gICAgICB0aGlzLnN0b3BUdW5lck5vZGVzKHRoaXMuYXVkaW8uY29udGV4dCk7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHbG9zc2FyeVRlcm0sIE1pc3Npb25EZWYsIFRhcmdldE5vZGUsIFdpemFyZENhcmQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHQUxBWFlfUkFESVVTX0xZID0gNTIwMDA7XG5leHBvcnQgY29uc3QgU1VOX0RJU1RBTkNFX0xZID0gMjYwMDA7XG5leHBvcnQgY29uc3QgR0FMQUNUSUNfWUVBUl9NWVIgPSAyMzA7XG5leHBvcnQgY29uc3QgSFlEUk9HRU5fMjFDTV9NSFogPSAxNDIwLjQ7XG5leHBvcnQgY29uc3QgVEFSR0VUX0ZJTFRFUl9HQUlOID0gNjg7XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogV2l6YXJkQ2FyZFtdID0gW1xuICB7XG4gICAgaWQ6ICd0dXQtMScsXG4gICAgYmFkZ2U6ICdTVEVQIDEgT0YgMyBcdTIwMjIgV0VMQ09NRSBDQVJUT0dSQVBIRVInLFxuICAgIHRpdGxlOiAnTWFwcGluZyBhIEZvcmVzdCBGcm9tIE9uZSBUcmVlJyxcbiAgICBib2R5OiAnRWFydGggc2l0cyBkZWVwIGluc2lkZSB0aGUgZHVzdHkgZGlzayBvZiB0aGUgTWlsa3kgV2F5LiBXZSBjYW5ub3QgZmx5IG91dHNpZGUgb3VyIGdhbGF4eSB0byB0YWtlIGEgcGhvdG8sIHNvIGFzdHJvbm9tZXJzIHVzZSByYWRpbyB3YXZlcyBhbmQgc3RhciBtZWFzdXJlbWVudHMgdG8gZHJhdyBvdXIgZ2FsYWN0aWMgZmxvb3JwbGFuIGZyb20gdGhlIGluc2lkZSEnLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdSZWFsIGFzdHJvbm9tZXJzIGNvbWJpbmUgcmFkaW8gdGVsZXNjb3BlcyBhbmQgdGhlIEVTQSBHYWlhIHNwYWNlIG9ic2VydmF0b3J5IHRvIGJ1aWxkIDNEIG1hcHMgb2YgdGhlIE1pbGt5IFdheS4nLFxuICAgIGdsb3NzYXJ5SWRzOiBbJ2xpZ2h0LXllYXInLCAnY29zbWljLWR1c3QnXSxcbiAgICBhY3Rpb25MYWJlbDogJ05leHQ6IEhvdyBSYWRhciBXb3JrcyBcdTIxOTInLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0dXQtMicsXG4gICAgYmFkZ2U6ICdTVEVQIDIgT0YgMyBcdTIwMjIgRFVBTC1WSUVXIEFUTEFTJyxcbiAgICB0aXRsZTogJ1RvcC1Eb3duIFJhZGFyICYgRWRnZS1PbiBDdXRhd2F5JyxcbiAgICBib2R5OiAnWW91ciBhdGxhcyBoYXMgdHdvIHN5bmNocm9uaXplZCB2aWV3czogdGhlIFRvcC1Eb3duIEdhbGFjdGljIFBsYW5lIChzaG93aW5nIHNwaXJhbCBhcm1zIGFuZCBkaXN0YW5jZXMgaW4gbGlnaHQteWVhcnMpIGFuZCB0aGUgRWRnZS1PbiBDcm9zcy1TZWN0aW9uIChzaG93aW5nIHRoZSB0aGluIGRpc2sgYW5kIGdpYW50IHN0cnVjdHVyZXMgYWJvdmUgYW5kIGJlbG93IHRoZSBjZW50ZXIpLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0VhY2ggY2lyY3VsYXIgcmFkYXIgcmluZyBlcXVhbHMgMTAsMDAwIGxpZ2h0LXllYXJzIGZyb20gdGhlIEdhbGFjdGljIENlbnRlci4nLFxuICAgIGdsb3NzYXJ5SWRzOiBbJ3NwaXJhbC1hcm1zJywgJ2NlbnRyYWwtYmFyJ10sXG4gICAgYWN0aW9uTGFiZWw6ICdOZXh0OiBQbG90dGluZyBDb29yZGluYXRlcyBcdTIxOTInLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0dXQtMycsXG4gICAgYmFkZ2U6ICdTVEVQIDMgT0YgMyBcdTIwMjIgUkVBRFkgVE8gUExPVCcsXG4gICAgdGl0bGU6ICdUYXAgb3IgQ2xpY2sgR2xvd2luZyBUYXJnZXRzJyxcbiAgICBib2R5OiAnRm9sbG93IHlvdXIgYWN0aXZlIG1pc3Npb24gdHJhY2tlciBhdCB0aGUgdG9wLiBQdWxzaW5nIHJhZGFyIGJlYWNvbnMgc2hvdyB3aGVyZSBuZXcgYXN0cm9ub21pY2FsIGRhdGEgaXMgd2FpdGluZy4gVGFwIG9yIGNsaWNrIGluc2lkZSBhIGJlYWNvbiByaW5nIHRvIGxvY2sgaXRzIGNvb3JkaW5hdGVzIGFuZCB1bmxvY2sgcmVhbCBzY2llbmNlIGRpc2NvdmVyaWVzIScsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1RhcCBhbnkgdW5kZXJsaW5lZCBzY2llbmNlIHdvcmQgb3Igb3BlbiB0aGUgR2xvc3NhcnkgYW55dGltZSBmb3IgcGxhaW4tbGFuZ3VhZ2UgZGVmaW5pdGlvbnMuJyxcbiAgICBnbG9zc2FyeUlkczogWydnYWlhLXBhcmFsbGF4JywgJ2h5ZHJvZ2VuLTIxY20nXSxcbiAgICBhY3Rpb25MYWJlbDogJ0JlZ2luIE1pc3Npb24gMScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVEFSR0VUX05PREVTOiBUYXJnZXROb2RlW10gPSBbXG4gIC8vIE1pc3Npb24gMTogR2FsYWN0aWMgQ2VudGVyICYgRWFydGggaW4gT3Jpb24gU3B1clxuICB7XG4gICAgaWQ6ICdzZ3ItYScsXG4gICAgbmFtZTogJ1NhZ2l0dGFyaXVzIEEqICYgQ2VudHJhbCBCYXInLFxuICAgIHNob3J0TmFtZTogJ1NnciBBKiAoMCBseSknLFxuICAgIHZpZXc6ICd0b3Bkb3duJyxcbiAgICB4THk6IDAsXG4gICAgeUx5OiAwLFxuICAgIHRvbGVyYW5jZUx5OiA3NTAwLFxuICAgIG1pc3Npb25JbmRleDogMCxcbiAgICB0b29sOiAncmFkYXInLFxuICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgaGludDogJ0NsaWNrIHRoZSBicmlnaHQgZ29sZGVuIGNvcmUgYXQgdGhlIHZlcnkgY2VudGVyIG9mIHRoZSBUb3AtRG93biBSYWRhciAoMCBseSkuJyxcbiAgICBkaXNjb3ZlcmVkRmFjdDogJ1NnciBBKiBpcyBhIHN1cGVybWFzc2l2ZSBibGFjayBob2xlICg0IG1pbGxpb24gdGltZXMgdGhlIFN1blxcJ3MgbWFzcykgYW5jaG9yaW5nIG91ciAyNywwMDAtbHkgZ29sZGVuIENlbnRyYWwgQmFyIG9mIGFuY2llbnQgc3RhcnMuJyxcbiAgICBnbG9zc2FyeUlkczogWydzZ3ItYScsICdjZW50cmFsLWJhciddLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlYXJ0aC1vcmlvbicsXG4gICAgbmFtZTogJ0VhcnRoICYgU3VuIChPcmlvbiBTcHVyKScsXG4gICAgc2hvcnROYW1lOiAnU3VuIC8gT3Jpb24gU3B1cicsXG4gICAgdmlldzogJ3RvcGRvd24nLFxuICAgIHhMeTogMCxcbiAgICB5THk6IDI2MDAwLFxuICAgIHRvbGVyYW5jZUx5OiA3NTAwLFxuICAgIG1pc3Npb25JbmRleDogMCxcbiAgICB0b29sOiAncGFyYWxsYXgnLFxuICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgaGludDogJ1VzZSBHYWlhIFBhcmFsbGF4IHRvIHBsYWNlIEVhcnRoIG9uIHRoZSAyNiwwMDAgbHkgbWFyayAoc3RyYWlnaHQgZG93biBmcm9tIFNnciBBKiBpbiB0aGUgT3Jpb24gU3B1cikuJyxcbiAgICBkaXNjb3ZlcmVkRmFjdDogJ091ciBTb2xhciBTeXN0ZW0gbGl2ZXMgfjI2LDAwMCBsaWdodC15ZWFycyBmcm9tIFNnciBBKiBpbnNpZGUgdGhlIE9yaW9uIFNwdXJcdTIwMTRhIGNvenkgYnJpZGdlIG9mIHN0YXJzIGJldHdlZW4gdHdvIG1ham9yIHNwaXJhbCBhcm1zLicsXG4gICAgZ2xvc3NhcnlJZHM6IFsnb3Jpb24tc3B1cicsICdnYWlhLXBhcmFsbGF4J10sXG4gIH0sXG5cbiAgLy8gTWlzc2lvbiAyOiBMb2NhbCBTdXBlcm5vdmEgQnViYmxlICYgTmVhcmJ5IDIxLWNtIFNwaXJhbCBBcm1zXG4gIHtcbiAgICBpZDogJ2xvY2FsLWJ1YmJsZScsXG4gICAgbmFtZTogJ0xvY2FsIFN1cGVybm92YSBCdWJibGUnLFxuICAgIHNob3J0TmFtZTogJ0xvY2FsIEJ1YmJsZScsXG4gICAgdmlldzogJ3RvcGRvd24nLFxuICAgIHhMeTogMjQwMCxcbiAgICB5THk6IDI0NjAwLFxuICAgIHRvbGVyYW5jZUx5OiA3MDAwLFxuICAgIG1pc3Npb25JbmRleDogMSxcbiAgICB0b29sOiAncGFyYWxsYXgnLFxuICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgaGludDogJ1NjYW4gdGhlIGdsb3dpbmcgbWludCBjYXZpdHkgcmlnaHQgYXJvdW5kIG91ciBTdW4gKG5lYXIgMjYsMDAwIGx5KSB0byBtYXAgdGhlIExvY2FsIEJ1YmJsZS4nLFxuICAgIGRpc2NvdmVyZWRGYWN0OiAnV2UgbGl2ZSBpbnNpZGUgYSAxLDAwMC1saWdodC15ZWFyLXdpZGUgY2F2aXR5IGNhcnZlZCBieSB+MTUgYW5jaWVudCBzdXBlcm5vdmEgZXhwbG9zaW9ucyBvdmVyIHRoZSBwYXN0IDE0IG1pbGxpb24geWVhcnMhJyxcbiAgICBnbG9zc2FyeUlkczogWydsb2NhbC1idWJibGUnLCAnZ2FpYS1wYXJhbGxheCddLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYWdpdHRhcml1cy1hcm0nLFxuICAgIG5hbWU6ICdTYWdpdHRhcml1c1x1MjAxM0NhcmluYSBBcm0nLFxuICAgIHNob3J0TmFtZTogJ1NhZ2l0dGFyaXVzIEFybScsXG4gICAgdmlldzogJ3RvcGRvd24nLFxuICAgIHhMeTogLTE0NTAwLFxuICAgIHlMeTogMTQ1MDAsXG4gICAgdG9sZXJhbmNlTHk6IDgwMDAsXG4gICAgbWlzc2lvbkluZGV4OiAxLFxuICAgIHRvb2w6ICdyYWRpbzIxY20nLFxuICAgIGNvbG9yOiAnIzYwYTVmYScsXG4gICAgaGludDogJ1Bsb3QgdGhlIGlubmVyIDIxLWNtIGh5ZHJvZ2VuIGJlYWNvbiBvbiB0aGUgU2FnaXR0YXJpdXNcdTIwMTNDYXJpbmEgc3BpcmFsIGFybSAobG93ZXItbGVmdCwgfjIwLDUwMCBseSBmcm9tIGNlbnRlcikuJyxcbiAgICBkaXNjb3ZlcmVkRmFjdDogJzIxLWNtIHJhZGlvIHdhdmVzIGZyb20gY29vbCBoeWRyb2dlbiBnYXMgdHJhY2UgdGhlIFNhZ2l0dGFyaXVzXHUyMDEzQ2FyaW5hIEFybSBjdXJ2aW5nIGlud2FyZCB0b3dhcmQgdGhlIENlbnRyYWwgQmFyLicsXG4gICAgZ2xvc3NhcnlJZHM6IFsnaHlkcm9nZW4tMjFjbScsICdzcGlyYWwtYXJtcyddLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwZXJzZXVzLWFybScsXG4gICAgbmFtZTogJ1BlcnNldXMgU3BpcmFsIEFybScsXG4gICAgc2hvcnROYW1lOiAnUGVyc2V1cyBBcm0nLFxuICAgIHZpZXc6ICd0b3Bkb3duJyxcbiAgICB4THk6IDE4NTAwLFxuICAgIHlMeTogMjgwMDAsXG4gICAgdG9sZXJhbmNlTHk6IDgwMDAsXG4gICAgbWlzc2lvbkluZGV4OiAxLFxuICAgIHRvb2w6ICdyYWRpbzIxY20nLFxuICAgIGNvbG9yOiAnIzgxOGNmOCcsXG4gICAgaGludDogJ1Bsb3QgdGhlIG91dGVyIDIxLWNtIGh5ZHJvZ2VuIGJlYWNvbiBhbG9uZyB0aGUgUGVyc2V1cyBBcm0gKGxvd2VyLXJpZ2h0LCB+MzMsNTAwIGx5IGZyb20gY2VudGVyKS4nLFxuICAgIGRpc2NvdmVyZWRGYWN0OiAnVGhlIFBlcnNldXMgQXJtIGlzIG9uZSBvZiB0aGUgTWlsa3kgV2F5XFwncyB0d28gcHJpbWFyeSBtYWpvciBzcGlyYWwgYXJtcywgd3JhcHBpbmcganVzdCBvdXRzaWRlIG91ciBPcmlvbiBTcHVyLicsXG4gICAgZ2xvc3NhcnlJZHM6IFsnc3BpcmFsLWFybXMnLCAnaHlkcm9nZW4tMjFjbSddLFxuICB9LFxuXG4gIC8vIE1pc3Npb24gMzogQ29zbWljIER1c3QgU3Rvcm0gLT4gU2N1dHVtLUNlbnRhdXJ1cyAmIE91dGVyIEFybVxuICB7XG4gICAgaWQ6ICdzY3V0dW0tYXJtJyxcbiAgICBuYW1lOiAnU2N1dHVtXHUyMDEzQ2VudGF1cnVzIEFybScsXG4gICAgc2hvcnROYW1lOiAnU2N1dHVtLUNlbnRhdXJ1cycsXG4gICAgdmlldzogJ3RvcGRvd24nLFxuICAgIHhMeTogLTE4NTAwLFxuICAgIHlMeTogLTE1NTAwLFxuICAgIHRvbGVyYW5jZUx5OiA4NTAwLFxuICAgIG1pc3Npb25JbmRleDogMixcbiAgICB0b29sOiAncmFkaW8yMWNtJyxcbiAgICBjb2xvcjogJyNmNDcyYjYnLFxuICAgIHJlcXVpcmVzRHVzdENsZWFyOiB0cnVlLFxuICAgIGhpbnQ6ICdGaXJzdCB0dW5lIHRoZSAyMS1jbSBSYWRpbyBGcmVxdWVuY3kgVHVuZXIgdG8gY2xlYXIgdGhlIGR1c3Qgc3Rvcm0sIHRoZW4gcGxvdCB0aGUgU2N1dHVtXHUyMDEzQ2VudGF1cnVzIEFybSAodXBwZXItbGVmdCkuJyxcbiAgICBkaXNjb3ZlcmVkRmFjdDogJ0hpZGRlbiBiZWhpbmQgZGVuc2UgR2FsYWN0aWMgZHVzdCBpbiB2aXNpYmxlIGxpZ2h0LCB0aGUgbWFzc2l2ZSBTY3V0dW1cdTIwMTNDZW50YXVydXMgQXJtIHNoaW5lcyBicmlnaHRseSBpbiAyMS1jbSByYWRpbyB3YXZlcyEnLFxuICAgIGdsb3NzYXJ5SWRzOiBbJ2Nvc21pYy1kdXN0JywgJ2h5ZHJvZ2VuLTIxY20nLCAncmFkaW8taW50ZXJmZXJvbWV0cnknXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnb3V0ZXItYXJtJyxcbiAgICBuYW1lOiAnT3V0ZXIgKE5vcm1hXHUyMDEzT3V0ZXIpIEFybScsXG4gICAgc2hvcnROYW1lOiAnT3V0ZXIgQXJtJyxcbiAgICB2aWV3OiAndG9wZG93bicsXG4gICAgeEx5OiAyNzAwMCxcbiAgICB5THk6IC0yODUwMCxcbiAgICB0b2xlcmFuY2VMeTogODUwMCxcbiAgICBtaXNzaW9uSW5kZXg6IDIsXG4gICAgdG9vbDogJ3JhZGlvMjFjbScsXG4gICAgY29sb3I6ICcjMjJkM2VlJyxcbiAgICByZXF1aXJlc0R1c3RDbGVhcjogdHJ1ZSxcbiAgICBoaW50OiAnUGxvdCB0aGUgZGlzdGFudCBPdXRlciBBcm0gYmVhY29uIGluIHRoZSBjbGVhcmVkIHVwcGVyLXJpZ2h0IHNlY3RvciAofjM5LDAwMCBseSBmcm9tIFNnciBBKikuJyxcbiAgICBkaXNjb3ZlcmVkRmFjdDogJ1JhZGlvIG1hcHBpbmcgcmV2ZWFscyB0aGUgZ2FsYXh5XFwncyBvdXRlciBzcGlyYWwgcmVhY2hlcyBuZWFybHkgNDAsMDAwXHUyMDEzNTAsMDAwIGxpZ2h0LXllYXJzIGZyb20gdGhlIEdhbGFjdGljIENlbnRlci4nLFxuICAgIGdsb3NzYXJ5SWRzOiBbJ3NwaXJhbC1hcm1zJywgJ3JhZGlvLWludGVyZmVyb21ldHJ5J10sXG4gIH0sXG5cbiAgLy8gTWlzc2lvbiA0OiBFZGdlLU9uIEZlcm1pIEJ1YmJsZXMgJiAyMzAgTXlyIEdhbGFjdGljIFllYXJcbiAge1xuICAgIGlkOiAnZmVybWktbm9ydGgnLFxuICAgIG5hbWU6ICdOb3J0aCBGZXJtaSBCdWJibGUnLFxuICAgIHNob3J0TmFtZTogJ05vcnRoIEZlcm1pIEJ1YmJsZScsXG4gICAgdmlldzogJ2VkZ2VvbicsXG4gICAgeEx5OiAwLFxuICAgIHlMeTogLTE2NTAwLFxuICAgIHRvbGVyYW5jZUx5OiA4NTAwLFxuICAgIG1pc3Npb25JbmRleDogMyxcbiAgICB0b29sOiAnZ2FtbWEnLFxuICAgIGNvbG9yOiAnI2U4NzlmOScsXG4gICAgaGludDogJ0luIHRoZSBFZGdlLU9uIENyb3NzLVNlY3Rpb24gdmlldywgY2xpY2sgdGhlIGdpYW50IHZpb2xldCBnYW1tYS1yYXkgbG9iZSByaXNpbmcgQUJPVkUgdGhlIEdhbGFjdGljIENlbnRlci4nLFxuICAgIGRpc2NvdmVyZWRGYWN0OiAnRGlzY292ZXJlZCBieSB0aGUgRmVybWkgR2FtbWEtUmF5IFNwYWNlIFRlbGVzY29wZSwgdGhlIE5vcnRoIEZlcm1pIEJ1YmJsZSB0b3dlcnMgfjI1LDAwMCBsaWdodC15ZWFycyBhYm92ZSBvdXIgZ2FsYWN0aWMgZGlzayEnLFxuICAgIGdsb3NzYXJ5SWRzOiBbJ2Zlcm1pLWJ1YmJsZXMnLCAnc2dyLWEnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZmVybWktc291dGgnLFxuICAgIG5hbWU6ICdTb3V0aCBGZXJtaSBCdWJibGUnLFxuICAgIHNob3J0TmFtZTogJ1NvdXRoIEZlcm1pIEJ1YmJsZScsXG4gICAgdmlldzogJ2VkZ2VvbicsXG4gICAgeEx5OiAwLFxuICAgIHlMeTogMTY1MDAsXG4gICAgdG9sZXJhbmNlTHk6IDg1MDAsXG4gICAgbWlzc2lvbkluZGV4OiAzLFxuICAgIHRvb2w6ICdnYW1tYScsXG4gICAgY29sb3I6ICcjYzA4NGZjJyxcbiAgICBoaW50OiAnSW4gdGhlIEVkZ2UtT24gQ3Jvc3MtU2VjdGlvbiB2aWV3LCBjbGljayB0aGUgbWF0Y2hpbmcgZ2FtbWEtcmF5IGxvYmUgZXh0ZW5kaW5nIEJFTE9XIHRoZSBHYWxhY3RpYyBDZW50ZXIuJyxcbiAgICBkaXNjb3ZlcmVkRmFjdDogJ1RvZ2V0aGVyLCB0aGUgdHdpbiBGZXJtaSBCdWJibGVzIHNwYW4gNTAsMDAwIGxpZ2h0LXllYXJzIGVuZC10by1lbmRcdTIwMTRsaWtlbHkgYmxvd24gb3V0IGJ5IGFuIGFuY2llbnQgb3V0YnVyc3QgZnJvbSBTZ3IgQSogbWlsbGlvbnMgb2YgeWVhcnMgYWdvLicsXG4gICAgZ2xvc3NhcnlJZHM6IFsnZmVybWktYnViYmxlcycsICdjZW50cmFsLWJhciddLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IE1JU1NJT05TOiBNaXNzaW9uRGVmW10gPSBbXG4gIHtcbiAgICBpbmRleDogMCxcbiAgICBjb2RlOiAnTUlTU0lPTiAwMScsXG4gICAgdGl0bGU6ICdBbmNob3IgdGhlIENvcmUgJiBQbGFjZSBFYXJ0aCcsXG4gICAgc3VidGl0bGU6ICdMb2NhdGUgU2dyIEEqIGF0IDAgbHksIHRoZW4gdXNlIEdhaWEgUGFyYWxsYXggdG8gcGxhY2UgRWFydGggaW4gdGhlIE9yaW9uIFNwdXIgKH4yNiwwMDAgbHkgb3V0KS4nLFxuICAgIHJlY29tbWVuZGVkVmlldzogJ2R1YWwnLFxuICAgIHRhcmdldElkczogWydzZ3ItYScsICdlYXJ0aC1vcmlvbiddLFxuICAgIGludHJvV2l6YXJkOiB7XG4gICAgICBpZDogJ3dpei1tMScsXG4gICAgICBiYWRnZTogJ05FVyBUT09MIFx1MjAyMiBHQUlBIFBBUkFMTEFYJyxcbiAgICAgIHRpdGxlOiAnSG93IERvIFdlIE1lYXN1cmUgU3RhciBEaXN0YW5jZXM/JyxcbiAgICAgIGJvZHk6ICdIb2xkIHlvdXIgdGh1bWIgaW4gZnJvbnQgb2YgeW91ciBmYWNlIGFuZCBibGluayBvbmUgZXllLCB0aGVuIHRoZSBvdGhlclx1MjAxNHlvdXIgdGh1bWIgc2VlbXMgdG8gc2hpZnQhIEFzdHJvbm9tZXJzIHVzZSB0aGUgZXhhY3Qgc2FtZSB0cmljayBjYWxsZWQgUGFyYWxsYXggYXMgRWFydGggb3JiaXRzIHRoZSBTdW4sIGxldHRpbmcgdGhlIEdhaWEgc3BhY2VjcmFmdCBtZWFzdXJlIHByZWNpc2UgZGlzdGFuY2VzIHRvIG92ZXIgYSBiaWxsaW9uIHN0YXJzLicsXG4gICAgICByZWFsV29ybGROb3RlOiAnRmlyc3QgY2xpY2sgU2dyIEEqIGF0IHRoZSBjZW50ZXIgKDAgbHkpLCB0aGVuIHBsb3QgRWFydGggJiBTdW4gaW4gdGhlIE9yaW9uIFNwdXIgYXQgMjYsMDAwIGx5LicsXG4gICAgICBnbG9zc2FyeUlkczogWydnYWlhLXBhcmFsbGF4JywgJ3Nnci1hJywgJ29yaW9uLXNwdXInXSxcbiAgICAgIGFjdGlvbkxhYmVsOiAnU3RhcnQgUGxvdHRpbmcnLFxuICAgIH0sXG4gICAgY29tcGxldGlvbk5vdGU6ICdFYXJ0aCBpcyBsb2NrZWQgc2FmZWx5IGluIHRoZSBPcmlvbiBTcHVyIGF0IH4yNiwwMDAgbHkgZnJvbSBTZ3IgQSohJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAxLFxuICAgIGNvZGU6ICdNSVNTSU9OIDAyJyxcbiAgICB0aXRsZTogJ0xvY2FsIEJ1YmJsZSAmIDIxLWNtIFNwaXJhbCBBcm1zJyxcbiAgICBzdWJ0aXRsZTogJ01hcCBvdXIgTG9jYWwgU3VwZXJub3ZhIEJ1YmJsZSBhbmQgcGxvdCB0aGUgU2FnaXR0YXJpdXNcdTIwMTNDYXJpbmEgJiBQZXJzZXVzIGFybXMgd2l0aCAyMS1jbSByYWRpbyBzd2VlcHMuJyxcbiAgICByZWNvbW1lbmRlZFZpZXc6ICdkdWFsJyxcbiAgICB0YXJnZXRJZHM6IFsnbG9jYWwtYnViYmxlJywgJ3NhZ2l0dGFyaXVzLWFybScsICdwZXJzZXVzLWFybSddLFxuICAgIGludHJvV2l6YXJkOiB7XG4gICAgICBpZDogJ3dpei1tMicsXG4gICAgICBiYWRnZTogJ05FVyBDT05DRVBUIFx1MjAyMiAyMS1DTSBIWURST0dFTiBMSU5FJyxcbiAgICAgIHRpdGxlOiAnU2VlaW5nIFNwaXJhbCBBcm1zIFdpdGggUmFkaW8gRXllcycsXG4gICAgICBib2R5OiAnSHlkcm9nZW4gZ2FzIGZpbGxzIHRoZSBNaWxreSBXYXlcXCdzIHNwaXJhbCBhcm1zLiBFdmVyeSBoeWRyb2dlbiBhdG9tIG9jY2FzaW9uYWxseSBmbGlwcyBpdHMgbWFnbmV0aWMgc3BpbiBhbmQgZW1pdHMgYSBzcGVjaWFsIHJhZGlvIHdhdmUgZXhhY3RseSAyMS4xIGNlbnRpbWV0ZXJzIGxvbmcgKDE0MjAuNCBNSHopLiBSYWRpbyB0ZWxlc2NvcGVzIGxpc3RlbiBmb3IgdGhpcyBodW0gdG8gdHJhY2UgdGhlIHNwaXJhbCBhcm1zIScsXG4gICAgICByZWFsV29ybGROb3RlOiAnUGxvdCB0aGUgTG9jYWwgQnViYmxlIG5lYXIgRWFydGgsIHRoZW4gbG9jayBvbnRvIHRoZSBTYWdpdHRhcml1c1x1MjAxM0NhcmluYSBhbmQgUGVyc2V1cyBhcm0gYmVhY29ucy4nLFxuICAgICAgZ2xvc3NhcnlJZHM6IFsnbG9jYWwtYnViYmxlJywgJ2h5ZHJvZ2VuLTIxY20nLCAnc3BpcmFsLWFybXMnXSxcbiAgICAgIGFjdGlvbkxhYmVsOiAnU3dlZXAgUmFkaW8gRGlzaycsXG4gICAgfSxcbiAgICBjb21wbGV0aW9uTm90ZTogJ0xvY2FsIEJ1YmJsZSAmIG5lYXJieSBzcGlyYWwgYXJtcyBtYXBwZWQhJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAyLFxuICAgIGNvZGU6ICdNSVNTSU9OIDAzJyxcbiAgICB0aXRsZTogJ1B1bmNoIFRocm91Z2ggdGhlIENvc21pYyBEdXN0IFN0b3JtJyxcbiAgICBzdWJ0aXRsZTogJ1R1bmUgdGhlIDIxLWNtIFJhZGlvIEZyZXF1ZW5jeSBEaWFsICgxNDIwLjQgTUh6KSB0byBjbGVhciBkdXN0IHN0YXRpYyBhbmQgcmV2ZWFsIHRoZSBmYXIgc3BpcmFsIGFybXMhJyxcbiAgICByZWNvbW1lbmRlZFZpZXc6ICd0b3Bkb3duJyxcbiAgICB0YXJnZXRJZHM6IFsnc2N1dHVtLWFybScsICdvdXRlci1hcm0nXSxcbiAgICByZXF1aXJlc1R1bmVyOiB0cnVlLFxuICAgIGludHJvV2l6YXJkOiB7XG4gICAgICBpZDogJ3dpei1tMycsXG4gICAgICBiYWRnZTogJ0FMRVJUIFx1MjAyMiBDT1NNSUMgRFVTVCBJTlRFUkZFUkVOQ0UnLFxuICAgICAgdGl0bGU6ICdEdXN0IEJsb2NrcyBWaXNpYmxlIExpZ2h0XHUyMDE0VXNlIFJhZGlvIScsXG4gICAgICBib2R5OiAnVGhpY2sgY2xvdWRzIG9mIG1pY3Jvc2NvcGljIGNvc21pYyBkdXN0IGJsb2NrIG9yZGluYXJ5IG9wdGljYWwgdGVsZXNjb3BlcyBmcm9tIHNlZWluZyBhY3Jvc3MgdGhlIGdhbGF4eS4gQmVjYXVzZSAyMS1jbSByYWRpbyB3YXZlcyBhcmUgbXVjaCBsb25nZXIgdGhhbiBkdXN0IGdyYWlucywgdGhleSBnbGlkZSByaWdodCB0aHJvdWdoISBPcGVuIHRoZSBGcmVxdWVuY3kgVHVuZXIgYW5kIGRpYWwgaW4gMTQyMC40IE1IeiB1bnRpbCB0aGUgc3RhdGljIGNsZWFycyBpbnRvIGEgcHVyZSBodW0uJyxcbiAgICAgIHJlYWxXb3JsZE5vdGU6ICdMaXN0ZW4gY2xvc2VseTogYXMgeW91ciBkaWFsIGxvY2tzIG9udG8gMTQyMC40IE1IeiBhbmQgb3B0aW1hbCBHYWluLCBjcmFja2xpbmcgc3RhdGljIGZhZGVzIGNsZWFubHkgaW50byBhIHJlc29uYW50IGhhcm1vbmljIGh1bS4nLFxuICAgICAgZ2xvc3NhcnlJZHM6IFsnY29zbWljLWR1c3QnLCAnaHlkcm9nZW4tMjFjbScsICdyYWRpby1pbnRlcmZlcm9tZXRyeSddLFxuICAgICAgYWN0aW9uTGFiZWw6ICdPcGVuIFJhZGlvIFR1bmVyJyxcbiAgICB9LFxuICAgIGNvbXBsZXRpb25Ob3RlOiAnRHVzdCBzdG9ybSBwaWVyY2VkISBGYXItc2lkZSBzcGlyYWwgYXJtcyBjaGFydGVkLicsXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMyxcbiAgICBjb2RlOiAnTUlTU0lPTiAwNCcsXG4gICAgdGl0bGU6ICdGZXJtaSBCdWJibGVzICYgT3VyIDIzMC1NeXIgT3JiaXQnLFxuICAgIHN1YnRpdGxlOiAnTWFwIHRoZSB0d2luIGdhbW1hLXJheSBGZXJtaSBCdWJibGVzIGluIEVkZ2UtT24gdmlldywgdGhlbiB0cmFjZSBFYXJ0aFxcJ3MgMjMwLW1pbGxpb24teWVhciBHYWxhY3RpYyBZZWFyLicsXG4gICAgcmVjb21tZW5kZWRWaWV3OiAnZHVhbCcsXG4gICAgdGFyZ2V0SWRzOiBbJ2Zlcm1pLW5vcnRoJywgJ2Zlcm1pLXNvdXRoJ10sXG4gICAgcmVxdWlyZXNPcmJpdFRyYWNlOiB0cnVlLFxuICAgIGludHJvV2l6YXJkOiB7XG4gICAgICBpZDogJ3dpei1tNCcsXG4gICAgICBiYWRnZTogJ05FVyBWSUVXIFx1MjAyMiBFREdFLU9OIEdBTU1BLVJBWSBBVExBUycsXG4gICAgICB0aXRsZTogJ0dpYW50IEJ1YmJsZXMgQWJvdmUgJiBCZWxvdyB0aGUgRGlzaycsXG4gICAgICBib2R5OiAnTG9va2luZyBzdHJpY3RseSBFZGdlLU9uIHJldmVhbHMgc29tZXRoaW5nIGludmlzaWJsZSBmcm9tIGFib3ZlOiB0d28gY29sb3NzYWwgZ2FtbWEtcmF5IGJhbGxvb25zIGNhbGxlZCB0aGUgRmVybWkgQnViYmxlcyB0b3dlcmluZyAyNSwwMDAgbGlnaHQteWVhcnMgYWJvdmUgYW5kIGJlbG93IFNnciBBKiEgQWZ0ZXIgbWFwcGluZyBib3RoIGJ1YmJsZXMsIHVzZSB0aGUgR2FsYWN0aWMgWWVhciBTY3J1YmJlciB0byB3YXRjaCBFYXJ0aCBjb21wbGV0ZSBvbmUgMjMwLW1pbGxpb24teWVhciBvcmJpdC4nLFxuICAgICAgcmVhbFdvcmxkTm90ZTogJ0xhc3QgdGltZSBFYXJ0aCB3YXMgb24gdGhlIG9wcG9zaXRlIHNpZGUgb2YgdGhlIE1pbGt5IFdheSwgZGlub3NhdXJzIHdlcmUgc3RpbGwgcm9hbWluZyB0aGUgcGxhbmV0IScsXG4gICAgICBnbG9zc2FyeUlkczogWydmZXJtaS1idWJibGVzJywgJ2dhbGFjdGljLXllYXInXSxcbiAgICAgIGFjdGlvbkxhYmVsOiAnRXhwbG9yZSBFZGdlLU9uIFZpZXcnLFxuICAgIH0sXG4gICAgY29tcGxldGlvbk5vdGU6ICdNaWxreSBXYXkgUmFkYXIgQXRsYXMgY29tcGxldGUhIEZyZWUgRXhwbG9yZSBtb2RlIHVubG9ja2VkLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfVEVSTVM6IEdsb3NzYXJ5VGVybVtdID0gW1xuICB7XG4gICAgaWQ6ICdzZ3ItYScsXG4gICAgdGVybTogJ1NhZ2l0dGFyaXVzIEEqIChTZ3IgQSopJyxcbiAgICBjYXRlZ29yeTogJ1N0cnVjdHVyZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnVGhlIHN1cGVybWFzc2l2ZSBibGFjayBob2xlIHNpdHRpbmcgYXQgdGhlIGV4YWN0IGNlbnRlciBvZiB0aGUgTWlsa3kgV2F5LCB3ZWlnaGluZyBhYm91dCA0IG1pbGxpb24gdGltZXMgYXMgbXVjaCBhcyBvdXIgU3VuLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OiAnVGhpbmsgb2YgaXQgYXMgdGhlIHRpbnksIHN1cGVyLWhlYXZ5IGh1YiBhdCB0aGUgdmVyeSBjZW50ZXIgb2YgYSBnaWFudCBzcGlubmluZyBjYXJvdXNlbC4nLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdJbWFnZWQgZGlyZWN0bHkgYnkgdGhlIEV2ZW50IEhvcml6b24gVGVsZXNjb3BlIChFSFQpIGdsb2JhbCByYWRpbyBhcnJheS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjZW50cmFsLWJhcicsXG4gICAgdGVybTogJ0NlbnRyYWwgQmFyJyxcbiAgICBjYXRlZ29yeTogJ1N0cnVjdHVyZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnQSBicmlnaHQsIGZvb3RiYWxsLXNoYXBlZCBiYXIgb2YgYmlsbGlvbnMgb2Ygb2xkZXIgZ29sZGVuIHN0YXJzIHN0cmV0Y2hpbmcgfjI3LDAwMCBsaWdodC15ZWFycyBhY3Jvc3MgdGhlIE1pbGt5IFdheVxcJ3MgY29yZS4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTogJ0luc3RlYWQgb2YgYSByb3VuZCBwaW53aGVlbCBodWIsIG91ciBnYWxheHlcXCdzIGNlbnRlciBsb29rcyBsaWtlIGEgZ2xvd2luZyBwZWFudXQtc2hhcGVkIGJhciB0aGF0IGZlZWRzIHRoZSBzcGlyYWwgYXJtcy4nLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdNYXBwZWQgdXNpbmcgaW5mcmFyZWQgdGVsZXNjb3BlcyBsaWtlIFNwaXR6ZXIgYW5kIFdJU0UgdGhhdCBwZWVyIHRocm91Z2ggY2VudHJhbCBkdXN0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ29yaW9uLXNwdXInLFxuICAgIHRlcm06ICdPcmlvbiBTcHVyJyxcbiAgICBjYXRlZ29yeTogJ1N0cnVjdHVyZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnQSBzbWFsbGVyLCB+MTAsMDAwLWxpZ2h0LXllYXItbG9uZyBzdGVsbGFyIGJyaWRnZSB3aGVyZSBvdXIgU3VuIGFuZCBFYXJ0aCBsaXZlLCB0dWNrZWQgYmV0d2VlbiB0aGUgU2FnaXR0YXJpdXMgYW5kIFBlcnNldXMgYXJtcyB+MjYsMDAwIGx5IGZyb20gU2dyIEEqLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OiAnSWYgdGhlIG1ham9yIHNwaXJhbCBhcm1zIGFyZSBidXN5IGhpZ2h3YXlzLCB0aGUgT3Jpb24gU3B1ciBpcyBvdXIgcXVpZXQgc2NlbmljIHNpZGUtc3RyZWV0LicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ0NoYXJ0ZWQgd2l0aCBleHRyZW1lIHByZWNpc2lvbiBieSB0aGUgRVNBIEdhaWEgc3Rhci1tYXBwaW5nIHNhdGVsbGl0ZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsb2NhbC1idWJibGUnLFxuICAgIHRlcm06ICdMb2NhbCBTdXBlcm5vdmEgQnViYmxlJyxcbiAgICBjYXRlZ29yeTogJ1N0cnVjdHVyZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnQSBodWdlLCB+MSwwMDAtbGlnaHQteWVhci13aWRlIGhvbGxvdyBjYXZpdHkgb2YgaG90LCB0aGluIGdhcyBzdXJyb3VuZGluZyBvdXIgU29sYXIgU3lzdGVtLCBibG93biBvdXQgYnkgfjE1IGFuY2llbnQgZXhwbG9kaW5nIHN0YXJzLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OiAnTGlrZSBhIGdpYW50IHNvYXAgYnViYmxlIGJsb3duIGluc2lkZSBhIGZvZ2d5IHJvb21cdTIwMTRuZXcgYmFieSBzdGFycyBhcmUgc3RpbGwgZm9ybWluZyBhbG9uZyBpdHMgb3V0ZXIgcmltIScsXG4gICAgcmVhbFdvcmxkVG9vbDogJzNELW1hcHBlZCBpbiAyMDIyIHVzaW5nIEdhaWEgc3RhcmxpZ2h0IHJlZGRlbmluZyBhbmQgZHVzdCBtYXBzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Zlcm1pLWJ1YmJsZXMnLFxuICAgIHRlcm06ICdGZXJtaSBCdWJibGVzJyxcbiAgICBjYXRlZ29yeTogJ1N0cnVjdHVyZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnVHdvIGVub3Jtb3VzIGhvdXJnbGFzcy1zaGFwZWQgbG9iZXMgb2YgaGlnaC1lbmVyZ3kgZ2FtbWEtcmF5IGdhcyBleHRlbmRpbmcgMjUsMDAwIGxpZ2h0LXllYXJzIGFib3ZlIGFuZCBiZWxvdyB0aGUgR2FsYWN0aWMgQ2VudGVyLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OiAnUGljdHVyZSB0d28gZ2lhbnQgZ2xvd2luZyBwdXJwbGUgYmFsbG9vbnMgYmxvd24gc3RyYWlnaHQgb3V0IG9mIHRoZSB0b3AgYW5kIGJvdHRvbSBvZiBhIGZsYXQgcGFuY2FrZS4nLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdEaXNjb3ZlcmVkIGluIDIwMTAgYnkgTkFTQVxcJ3MgRmVybWkgR2FtbWEtcmF5IFNwYWNlIFRlbGVzY29wZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzcGlyYWwtYXJtcycsXG4gICAgdGVybTogJ1NwaXJhbCBBcm1zJyxcbiAgICBjYXRlZ29yeTogJ1N0cnVjdHVyZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnU3dlZXBpbmcgY29zbWljIHRyYWZmaWMgamFtcyBvZiBnYXMsIGR1c3QsIGFuZCBicmlnaHQgeW91bmcgYmx1ZSBzdGFycyB3cmFwcGluZyBhcm91bmQgdGhlIGdhbGFjdGljIGRpc2sgKFBlcnNldXMsIFNjdXR1bS1DZW50YXVydXMsIFNhZ2l0dGFyaXVzLUNhcmluYSwgT3V0ZXIpLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OiAnTGlrZSBzbG93LW1vdmluZyB0cmFmZmljIHdhdmVzIG9uIGEgaGlnaHdheVx1MjAxNHN0YXJzIGVudGVyLCBidW5jaCB1cCB0byBzcGFyayBuZXcgc3RhciBiaXJ0aCwgYW5kIGV2ZW50dWFsbHkgcGFzcyBvdXQgdGhlIG90aGVyIHNpZGUuJyxcbiAgICByZWFsV29ybGRUb29sOiAnVHJhY2VkIHVzaW5nIDIxLWNtIHJhZGlvIGh5ZHJvZ2VuIG1hcHMgYW5kIG1hc2VyIHJhZGlvIGludGVyZmVyb21ldHJ5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2h5ZHJvZ2VuLTIxY20nLFxuICAgIHRlcm06ICcyMS1jbSBIeWRyb2dlbiBMaW5lICgxNDIwLjQgTUh6KScsXG4gICAgY2F0ZWdvcnk6ICdQaHlzaWNzJyxcbiAgICBwbGFpbkRlZmluaXRpb246ICdBIG5hdHVyYWwgcmFkaW8gc2lnbmFsIGVtaXR0ZWQgYnkgY29sZCBuZXV0cmFsIGh5ZHJvZ2VuIGF0b21zIChISSkgdGhyb3VnaG91dCBzcGFjZSBhdCBhIHdhdmVsZW5ndGggb2YgMjEuMSBjbSAoMTQyMC40IE1IeikuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6ICdJdCBpcyB0aGUgdW5pdmVyc2VcXCdzIGZhdm9yaXRlIHJhZGlvIHN0YXRpb25cdTIwMTRwYXNzaW5nIHN0cmFpZ2h0IHRocm91Z2ggZGFyayBjb3NtaWMgZHVzdCBjbG91ZHMgdGhhdCBibG9jayBvcmRpbmFyeSBjYW1lcmFzLicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ01lYXN1cmVkIGJ5IGxhcmdlIGRpc2ggcmFkaW8gdGVsZXNjb3BlcyBhbmQgYXJyYXlzIHdvcmxkd2lkZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnYWlhLXBhcmFsbGF4JyxcbiAgICB0ZXJtOiAnR2FpYSBQYXJhbGxheCcsXG4gICAgY2F0ZWdvcnk6ICdUb29sJyxcbiAgICBwbGFpbkRlZmluaXRpb246ICdNZWFzdXJpbmcgYSBzdGFyXFwncyBleGFjdCBkaXN0YW5jZSBieSB3YXRjaGluZyBpdHMgdGlueSBhcHBhcmVudCBzaGlmdCBhZ2FpbnN0IGRpc3RhbnQgYmFja2dyb3VuZCBzdGFycyBhcyBFYXJ0aCBvcmJpdHMgdGhlIFN1bi4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTogJ0p1c3QgbGlrZSBibGlua2luZyB5b3VyIGxlZnQgYW5kIHJpZ2h0IGV5ZXMgbWFrZXMgYSBuZWFyYnkgcGVuY2lsIGp1bXAgc2lkZS10by1zaWRlIG1vcmUgdGhhbiBhIGZhcmF3YXkgdHJlZS4nLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdUaGUgRXVyb3BlYW4gU3BhY2UgQWdlbmN5XFwncyBHYWlhIHNwYWNlY3JhZnQgbWVhc3VyZXMgcGFyYWxsYXggZm9yIG5lYXJseSAyIGJpbGxpb24gc3RhcnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29zbWljLWR1c3QnLFxuICAgIHRlcm06ICdDb3NtaWMgRHVzdCcsXG4gICAgY2F0ZWdvcnk6ICdQaHlzaWNzJyxcbiAgICBwbGFpbkRlZmluaXRpb246ICdNaWNyb3Njb3BpYyBncmFpbnMgb2YgY2FyYm9uIGFuZCBzaWxpY2F0ZSBzb290IGRyaWZ0aW5nIGJldHdlZW4gc3RhcnMgdGhhdCBhYnNvcmIgYW5kIHNjYXR0ZXIgdmlzaWJsZSBsaWdodC4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTogJ0xpa2UgdHJ5aW5nIHRvIHNlZSB0aHJvdWdoIHRoaWNrIGNhbXBmaXJlIHNtb2tlIHdpdGggeW91ciBleWVzXHUyMDE0eW91IG5lZWQgbG9uZ2VyIHJhZGlvIHdhdmVsZW5ndGhzIHRvIHNlZSB0aHJvdWdoIGl0LicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ0FzdHJvbm9tZXJzIHN3aXRjaCBmcm9tIG9wdGljYWwgbGlnaHQgdG8gaW5mcmFyZWQgYW5kIDIxLWNtIHJhZGlvIHdhdmVzIHRvIHBpZXJjZSBkdXN0IGxhbmVzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dhbGFjdGljLXllYXInLFxuICAgIHRlcm06ICdHYWxhY3RpYyBZZWFyICgyMzAgTXlyKScsXG4gICAgY2F0ZWdvcnk6ICdNb3Rpb24nLFxuICAgIHBsYWluRGVmaW5pdGlvbjogJ1RoZSB+MjMwIG1pbGxpb24geWVhcnMgaXQgdGFrZXMgb3VyIFN1biBhbmQgRWFydGggdG8gY29tcGxldGUgb25lIGZ1bGwgbGFwIGFyb3VuZCBTZ3IgQSogYXQgfjgyOCwwMDAga20vaCAoMjMwIGttL3MpLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OiAnRWFydGggaGFzIG9ubHkgY29tcGxldGVkIGFib3V0IDIwIEdhbGFjdGljIFllYXJzIHNpbmNlIG91ciBwbGFuZXQgZmlyc3QgZm9ybWVkIDQuNSBiaWxsaW9uIHllYXJzIGFnbyEnLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdDYWxjdWxhdGVkIGZyb20gR2FpYSBwcm9wZXIgbW90aW9ucyBhbmQgcmFkaW8tbWVhc3VyZWQgZ2FsYWN0aWMgcm90YXRpb24gY3VydmVzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xpZ2h0LXllYXInLFxuICAgIHRlcm06ICdMaWdodC1ZZWFyIChseSknLFxuICAgIGNhdGVnb3J5OiAnUGh5c2ljcycsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnQSB1bml0IG9mIGRpc3RhbmNlIGVxdWFsIHRvIGhvdyBmYXIgYSBiZWFtIG9mIGxpZ2h0IHRyYXZlbHMgaW4gb25lIEVhcnRoIHllYXJcdTIwMTRhYm91dCA5LjQ2IHRyaWxsaW9uIGtpbG9tZXRlcnMgKDUuODggdHJpbGxpb24gbWlsZXMpLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OiAnTGlnaHQgZnJvbSBTZ3IgQSogdGFrZXMgfjI2LDAwMCB5ZWFycyB0byByZWFjaCBFYXJ0aCwgc28gbG9va2luZyBhdCB0aGUgR2FsYWN0aWMgQ2VudGVyIGlzIGxpa2UgbG9va2luZyAyNiwwMDAgeWVhcnMgYmFjayBpbiB0aW1lLicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ1VzZWQgYWNyb3NzIGFzdHJvbm9teSB0byBrZWVwIGVub3Jtb3VzIGNvc21pYyBkaXN0YW5jZXMgcmVhZGFibGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmFkaW8taW50ZXJmZXJvbWV0cnknLFxuICAgIHRlcm06ICdSYWRpbyBJbnRlcmZlcm9tZXRyeScsXG4gICAgY2F0ZWdvcnk6ICdUb29sJyxcbiAgICBwbGFpbkRlZmluaXRpb246ICdMaW5raW5nIG11bHRpcGxlIHJhZGlvIGRpc2hlcyBtaWxlc1x1MjAxNG9yIGNvbnRpbmVudHNcdTIwMTRhcGFydCBzbyB0aGV5IGFjdCBsaWtlIG9uZSBnaWFudCB1bHRyYS1zaGFycCB0ZWxlc2NvcGUuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6ICdMaWtlIGNvbWJpbmluZyBkb3plbnMgb2Ygc21hbGwgZWFycyBhY3Jvc3MgdGhlIHBsYW5ldCB0byBoZWFyIGEgZmFpbnQgd2hpc3BlciBmcm9tIHRoZSBmYXIgc2lkZSBvZiB0aGUgZ2FsYXh5LicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ1VzZWQgYnkgdGhlIFZMQkEgYW5kIEFMTUEgdG8gcGlucG9pbnQgc3BpcmFsIGFybSBzdGFyLWZvcm1pbmcgcmVnaW9ucy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBPcmJpdE1pbGVzdG9uZSB7XG4gIG15cjogbnVtYmVyO1xuICBsYWJlbDogc3RyaW5nO1xuICBkZXRhaWw6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IE9SQklUX01JTEVTVE9ORVM6IE9yYml0TWlsZXN0b25lW10gPSBbXG4gIHsgbXlyOiAwLCBsYWJlbDogJ1RvZGF5ICgwIE15ciknLCBkZXRhaWw6ICdNb2Rlcm4gaHVtYW5zICYgc3BhY2Ugb2JzZXJ2YXRvcmllcyBtYXAgb3VyIE1pbGt5IFdheS4nIH0sXG4gIHsgbXlyOiA2NiwgbGFiZWw6ICc2NiBNeXIgQWdvJywgZGV0YWlsOiAnRW5kIG9mIHRoZSBDcmV0YWNlb3VzIGVyYVx1MjAxNGRpbm9zYXVycyB2YW5pc2hlZCBhIHF1YXJ0ZXItb3JiaXQgYWdvLicgfSxcbiAgeyBteXI6IDE0NSwgbGFiZWw6ICcxNDUgTXlyIEFnbycsIGRldGFpbDogJ0p1cmFzc2ljIGVyYVx1MjAxNFN0ZWdvc2F1cnVzICYgZWFybHkgYmlyZHMgbGl2ZWQgb24gdGhlIGZhciBzaWRlIG9mIHRoZSBnYWxheHkuJyB9LFxuICB7IG15cjogMjMwLCBsYWJlbDogJzIzMCBNeXIgQWdvICgxIEdhbGFjdGljIFllYXIpJywgZGV0YWlsOiAnRWFybHkgVHJpYXNzaWNcdTIwMTRmaXJzdCBkaW5vc2F1cnMgYXBwZWFyZWQgb25lIGZ1bGwgTWlsa3kgV2F5IGxhcCBhZ28hJyB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldEdsb3NzYXJ5QnlJZChpZDogc3RyaW5nKTogR2xvc3NhcnlUZXJtIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIEdMT1NTQVJZX1RFUk1TLmZpbmQoKGcpID0+IGcuaWQgPT09IGlkKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFRhcmdldEJ5SWQoaWQ6IHN0cmluZyk6IFRhcmdldE5vZGUgfCB1bmRlZmluZWQge1xuICByZXR1cm4gVEFSR0VUX05PREVTLmZpbmQoKHQpID0+IHQuaWQgPT09IGlkKTtcbn1cbiIsICJpbXBvcnQge1xuICBHQUxBQ1RJQ19ZRUFSX01ZUixcbiAgR0FMQVhZX1JBRElVU19MWSxcbiAgT1JCSVRfTUlMRVNUT05FUyxcbiAgU1VOX0RJU1RBTkNFX0xZLFxuICBUQVJHRVRfTk9ERVMsXG59IGZyb20gJy4uL2RhdGEvYXN0cm9ub215JztcbmltcG9ydCB0eXBlIHsgQXRsYXNTdGF0ZSwgVGFyZ2V0Tm9kZSwgVGFyZ2V0VmlldyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBQYW5lbFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIHNjYWxlUHhQZXJMeTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFJpcHBsZUVmZmVjdCB7XG4gIHZpZXc6IFRhcmdldFZpZXc7XG4gIHhMeTogbnVtYmVyO1xuICB5THk6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgYWdlOiBudW1iZXI7XG4gIG1heEFnZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQmFja2dyb3VuZFN0YXIge1xuICBueDogbnVtYmVyO1xuICBueTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIHR3aW5rbGVTcGVlZDogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBodWU6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIER1c3RQdWZmIHtcbiAgeEx5OiBudW1iZXI7XG4gIHlMeTogbnVtYmVyO1xuICByTHk6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgdGludDogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgUmFkYXJSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB0b3BEb3duSW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGVkZ2VPbkltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSB0b3BEb3duUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBlZGdlT25SZWFkeSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgc3RhcnM6IEJhY2tncm91bmRTdGFyW10gPSBbXTtcbiAgcHJpdmF0ZSBkdXN0UHVmZnM6IER1c3RQdWZmW10gPSBbXTtcbiAgcHJpdmF0ZSByaXBwbGVzOiBSaXBwbGVFZmZlY3RbXSA9IFtdO1xuXG4gIHB1YmxpYyB0b3BEb3duUmVjdDogUGFuZWxSZWN0IHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBlZGdlT25SZWN0OiBQYW5lbFJlY3QgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB0b3BTYWZlUGFkID0gNjg7XG4gIHByaXZhdGUgYm90dG9tU2FmZVBhZCA9IDg2O1xuXG4gIHB1YmxpYyBob3ZlcmVkVGFyZ2V0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgY3Vyc29yUmVhZG91dDogeyB2aWV3OiBUYXJnZXRWaWV3OyB4THk6IG51bWJlcjsgeUx5OiBudW1iZXI7IGRpc3RMeTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY29udGV4dCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY29udGV4dCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGNvbnRleHQ7XG5cbiAgICB0aGlzLnRvcERvd25JbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLnRvcERvd25JbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy50b3BEb3duUmVhZHkgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy50b3BEb3duSW1nLnNyYyA9ICdhc3NldHMvbWlsa3l3YXlfdG9wZG93bi5wbmcnO1xuXG4gICAgdGhpcy5lZGdlT25JbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmVkZ2VPbkltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmVkZ2VPblJlYWR5ID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuZWRnZU9uSW1nLnNyYyA9ICdhc3NldHMvbWlsa3l3YXlfZWRnZW9uLnBuZyc7XG5cbiAgICB0aGlzLmluaXRQcm9jZWR1cmFsRmllbGRzKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFByb2NlZHVyYWxGaWVsZHMoKTogdm9pZCB7XG4gICAgY29uc3QgaHVlcyA9IFsnI2UwZjJmZScsICcjYmFlNmZkJywgJyNmZWYzYzcnLCAnI2RkZDZmZScsICcjZmZmZmZmJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjA7IGkrKykge1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgbng6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIG55OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICBzaXplOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMS42LFxuICAgICAgICBhbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjY1LFxuICAgICAgICB0d2lua2xlU3BlZWQ6IDAuOCArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGh1ZTogaHVlc1tpICUgaHVlcy5sZW5ndGhdLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ29zbWljIGR1c3QgY2xvdWRzIG9ic2N1cmluZyB1cHBlci1oYWxmIFNjdXR1bS1DZW50YXVydXMgJiBPdXRlciBBcm1cbiAgICBjb25zdCBkdXN0VGludHMgPSBbJ3JnYmEoMTQ2LCA2NCwgMTQsIDAuNDIpJywgJ3JnYmEoMTIwLCA1MywgMTUsIDAuMzgpJywgJ3JnYmEoMTgwLCA4MywgOSwgMC4zMCknXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5QSSArIChNYXRoLnJhbmRvbSgpICogMC45NiArIDAuMDIpICogTWF0aC5QSTsgLy8gdXBwZXIgaGVtaXNwaGVyZVxuICAgICAgY29uc3QgZGlzdCA9IDEyMDAwICsgTWF0aC5yYW5kb20oKSAqIDM0MDAwO1xuICAgICAgdGhpcy5kdXN0UHVmZnMucHVzaCh7XG4gICAgICAgIHhMeTogTWF0aC5jb3MoYW5nbGUpICogZGlzdCxcbiAgICAgICAgeUx5OiBNYXRoLnNpbihhbmdsZSkgKiBkaXN0LFxuICAgICAgICByTHk6IDc1MDAgKyBNYXRoLnJhbmRvbSgpICogODUwMCxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3BlZWQ6IDAuNCArIE1hdGgucmFuZG9tKCkgKiAwLjcsXG4gICAgICAgIHRpbnQ6IGR1c3RUaW50c1tpICUgZHVzdFRpbnRzLmxlbmd0aF0sXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5wYXJlbnRFbGVtZW50Py5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCBNYXRoLmZsb29yKHJlY3Q/LndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgzMjAsIE1hdGguZmxvb3IocmVjdD8uaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7dGhpcy53aWR0aH1weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7dGhpcy5oZWlnaHR9cHhgO1xuXG4gICAgLy8gU2FmZSBIVUQgYmFuZHMgYWRhcHQgY2xlYW5seSB0byBwb3J0cmFpdC9sYW5kc2NhcGUgcGhvbmVzIGFuZCBkZXNrdG9wXG4gICAgY29uc3QgaXNTaG9ydExhbmRzY2FwZSA9IHRoaXMuaGVpZ2h0IDwgNDYwO1xuICAgIHRoaXMudG9wU2FmZVBhZCA9IGlzU2hvcnRMYW5kc2NhcGUgPyA1NCA6IDY4O1xuICAgIHRoaXMuYm90dG9tU2FmZVBhZCA9IGlzU2hvcnRMYW5kc2NhcGUgPyA2NCA6IDg0O1xuICB9XG5cbiAgcHVibGljIGFkZFJpcHBsZSh2aWV3OiBUYXJnZXRWaWV3LCB4THk6IG51bWJlciwgeUx5OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnJpcHBsZXMucHVzaCh7IHZpZXcsIHhMeSwgeUx5LCBjb2xvciwgYWdlOiAwLCBtYXhBZ2U6IDEuMSB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMucmlwcGxlc1tpXS5hZ2UgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5yaXBwbGVzW2ldLmFnZSA+PSB0aGlzLnJpcHBsZXNbaV0ubWF4QWdlKSB7XG4gICAgICAgIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlUGFuZWxzKHN0YXRlOiBBdGxhc1N0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgcGFkWCA9IHRoaXMud2lkdGggPCA1MjAgPyAxMCA6IDE4O1xuICAgIGNvbnN0IHVzYWJsZVggPSBwYWRYO1xuICAgIGNvbnN0IHVzYWJsZVkgPSB0aGlzLnRvcFNhZmVQYWQ7XG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDIwMCwgdGhpcy53aWR0aCAtIHBhZFggKiAyKTtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMTgwLCB0aGlzLmhlaWdodCAtIHRoaXMudG9wU2FmZVBhZCAtIHRoaXMuYm90dG9tU2FmZVBhZCk7XG5cbiAgICBpZiAoc3RhdGUudmlld01vZGUgPT09ICd0b3Bkb3duJykge1xuICAgICAgY29uc3QgciA9IE1hdGgubWluKHVzYWJsZVcsIHVzYWJsZUgpICogMC40NTtcbiAgICAgIHRoaXMudG9wRG93blJlY3QgPSB7XG4gICAgICAgIHg6IHVzYWJsZVgsXG4gICAgICAgIHk6IHVzYWJsZVksXG4gICAgICAgIHc6IHVzYWJsZVcsXG4gICAgICAgIGg6IHVzYWJsZUgsXG4gICAgICAgIGN4OiB1c2FibGVYICsgdXNhYmxlVyAqIDAuNSxcbiAgICAgICAgY3k6IHVzYWJsZVkgKyB1c2FibGVIICogMC41LFxuICAgICAgICBzY2FsZVB4UGVyTHk6IHIgLyBHQUxBWFlfUkFESVVTX0xZLFxuICAgICAgfTtcbiAgICAgIHRoaXMuZWRnZU9uUmVjdCA9IG51bGw7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHN0YXRlLnZpZXdNb2RlID09PSAnZWRnZW9uJykge1xuICAgICAgY29uc3Qgc2NhbGVYID0gKHVzYWJsZVcgKiAwLjQ0KSAvIEdBTEFYWV9SQURJVVNfTFk7XG4gICAgICBjb25zdCBzY2FsZVkgPSAodXNhYmxlSCAqIDAuNDApIC8gMzQwMDA7XG4gICAgICB0aGlzLmVkZ2VPblJlY3QgPSB7XG4gICAgICAgIHg6IHVzYWJsZVgsXG4gICAgICAgIHk6IHVzYWJsZVksXG4gICAgICAgIHc6IHVzYWJsZVcsXG4gICAgICAgIGg6IHVzYWJsZUgsXG4gICAgICAgIGN4OiB1c2FibGVYICsgdXNhYmxlVyAqIDAuNSxcbiAgICAgICAgY3k6IHVzYWJsZVkgKyB1c2FibGVIICogMC41LFxuICAgICAgICBzY2FsZVB4UGVyTHk6IE1hdGgubWluKHNjYWxlWCwgc2NhbGVZKSxcbiAgICAgIH07XG4gICAgICB0aGlzLnRvcERvd25SZWN0ID0gbnVsbDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBEdWFsIHN5bmNocm9uaXplZCB2aWV3OiBzaWRlLWJ5LXNpZGUgaW4gbGFuZHNjYXBlLCBzdGFja2VkIGluIHBvcnRyYWl0XG4gICAgY29uc3QgZ2FwID0gdGhpcy53aWR0aCA8IDUyMCA/IDEwIDogMTQ7XG4gICAgaWYgKHVzYWJsZVcgPj0gdXNhYmxlSCAqIDEuMDUpIHtcbiAgICAgIGNvbnN0IGxlZnRXID0gTWF0aC5mbG9vcigodXNhYmxlVyAtIGdhcCkgKiAwLjU4KTtcbiAgICAgIGNvbnN0IHJpZ2h0VyA9IHVzYWJsZVcgLSBnYXAgLSBsZWZ0VztcbiAgICAgIGNvbnN0IHJUb3AgPSBNYXRoLm1pbihsZWZ0VywgdXNhYmxlSCkgKiAwLjQ0O1xuICAgICAgdGhpcy50b3BEb3duUmVjdCA9IHtcbiAgICAgICAgeDogdXNhYmxlWCxcbiAgICAgICAgeTogdXNhYmxlWSxcbiAgICAgICAgdzogbGVmdFcsXG4gICAgICAgIGg6IHVzYWJsZUgsXG4gICAgICAgIGN4OiB1c2FibGVYICsgbGVmdFcgKiAwLjUsXG4gICAgICAgIGN5OiB1c2FibGVZICsgdXNhYmxlSCAqIDAuNTIsXG4gICAgICAgIHNjYWxlUHhQZXJMeTogclRvcCAvIEdBTEFYWV9SQURJVVNfTFksXG4gICAgICB9O1xuICAgICAgY29uc3Qgc2NhbGVFZGdlWCA9IChyaWdodFcgKiAwLjQ1KSAvIEdBTEFYWV9SQURJVVNfTFk7XG4gICAgICBjb25zdCBzY2FsZUVkZ2VZID0gKHVzYWJsZUggKiAwLjM5KSAvIDMyMDAwO1xuICAgICAgdGhpcy5lZGdlT25SZWN0ID0ge1xuICAgICAgICB4OiB1c2FibGVYICsgbGVmdFcgKyBnYXAsXG4gICAgICAgIHk6IHVzYWJsZVksXG4gICAgICAgIHc6IHJpZ2h0VyxcbiAgICAgICAgaDogdXNhYmxlSCxcbiAgICAgICAgY3g6IHVzYWJsZVggKyBsZWZ0VyArIGdhcCArIHJpZ2h0VyAqIDAuNSxcbiAgICAgICAgY3k6IHVzYWJsZVkgKyB1c2FibGVIICogMC41MixcbiAgICAgICAgc2NhbGVQeFBlckx5OiBNYXRoLm1pbihzY2FsZUVkZ2VYLCBzY2FsZUVkZ2VZKSxcbiAgICAgIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHRvcEggPSBNYXRoLmZsb29yKCh1c2FibGVIIC0gZ2FwKSAqIDAuNTcpO1xuICAgICAgY29uc3QgYm90SCA9IHVzYWJsZUggLSBnYXAgLSB0b3BIO1xuICAgICAgY29uc3QgclRvcCA9IE1hdGgubWluKHVzYWJsZVcsIHRvcEgpICogMC40MztcbiAgICAgIHRoaXMudG9wRG93blJlY3QgPSB7XG4gICAgICAgIHg6IHVzYWJsZVgsXG4gICAgICAgIHk6IHVzYWJsZVksXG4gICAgICAgIHc6IHVzYWJsZVcsXG4gICAgICAgIGg6IHRvcEgsXG4gICAgICAgIGN4OiB1c2FibGVYICsgdXNhYmxlVyAqIDAuNSxcbiAgICAgICAgY3k6IHVzYWJsZVkgKyB0b3BIICogMC41MyxcbiAgICAgICAgc2NhbGVQeFBlckx5OiByVG9wIC8gR0FMQVhZX1JBRElVU19MWSxcbiAgICAgIH07XG4gICAgICBjb25zdCBzY2FsZUVkZ2VYID0gKHVzYWJsZVcgKiAwLjQ0KSAvIEdBTEFYWV9SQURJVVNfTFk7XG4gICAgICBjb25zdCBzY2FsZUVkZ2VZID0gKGJvdEggKiAwLjM4KSAvIDMwMDAwO1xuICAgICAgdGhpcy5lZGdlT25SZWN0ID0ge1xuICAgICAgICB4OiB1c2FibGVYLFxuICAgICAgICB5OiB1c2FibGVZICsgdG9wSCArIGdhcCxcbiAgICAgICAgdzogdXNhYmxlVyxcbiAgICAgICAgaDogYm90SCxcbiAgICAgICAgY3g6IHVzYWJsZVggKyB1c2FibGVXICogMC41LFxuICAgICAgICBjeTogdXNhYmxlWSArIHRvcEggKyBnYXAgKyBib3RIICogMC41MyxcbiAgICAgICAgc2NhbGVQeFBlckx5OiBNYXRoLm1pbihzY2FsZUVkZ2VYLCBzY2FsZUVkZ2VZKSxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldE9yYml0U3VuTHkobXlyOiBudW1iZXIpOiB7IHhMeTogbnVtYmVyOyB5THk6IG51bWJlcjsgekx5OiBudW1iZXIgfSB7XG4gICAgLy8gMCBNeXIgPSBUb2RheSBhdCBib3R0b20gKDAsICsyNiwwMDAgbHkpOyBvcmJpdHMgY2xvY2t3aXNlIGFyb3VuZCBTZ3IgQSpcbiAgICBjb25zdCBhbmdsZSA9IE1hdGguUEkgKiAwLjUgKyAobXlyIC8gR0FMQUNUSUNfWUVBUl9NWVIpICogTWF0aC5QSSAqIDI7XG4gICAgY29uc3QgeEx5ID0gTWF0aC5jb3MoYW5nbGUpICogU1VOX0RJU1RBTkNFX0xZO1xuICAgIGNvbnN0IHlMeSA9IE1hdGguc2luKGFuZ2xlKSAqIFNVTl9ESVNUQU5DRV9MWTtcbiAgICAvLyBTdW4gYm9icyBnZW50bHkgYWJvdmUgJiBiZWxvdyB0aGUgZGlzayB+My41IHRpbWVzIHBlciBHYWxhY3RpYyBZZWFyICh+MjUwIGx5IGFtcGxpdHVkZSwgZXhhZ2dlcmF0ZWQgc2xpZ2h0bHkgZm9yIGVkZ2Utb24gdmlzaWJpbGl0eSlcbiAgICBjb25zdCB6THkgPSBNYXRoLnNpbigobXlyIC8gR0FMQUNUSUNfWUVBUl9NWVIpICogTWF0aC5QSSAqIDcpICogMTgwMDtcbiAgICByZXR1cm4geyB4THksIHlMeSwgekx5IH07XG4gIH1cblxuICBwdWJsaWMgc2NyZWVuVG9HYWxhY3RpYyhcbiAgICBweDogbnVtYmVyLFxuICAgIHB5OiBudW1iZXIsXG4gICk6IHsgdmlldzogVGFyZ2V0VmlldzsgeEx5OiBudW1iZXI7IHlMeTogbnVtYmVyOyBkaXN0THk6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgaWYgKFxuICAgICAgdGhpcy50b3BEb3duUmVjdCAmJlxuICAgICAgcHggPj0gdGhpcy50b3BEb3duUmVjdC54ICYmXG4gICAgICBweCA8PSB0aGlzLnRvcERvd25SZWN0LnggKyB0aGlzLnRvcERvd25SZWN0LncgJiZcbiAgICAgIHB5ID49IHRoaXMudG9wRG93blJlY3QueSAmJlxuICAgICAgcHkgPD0gdGhpcy50b3BEb3duUmVjdC55ICsgdGhpcy50b3BEb3duUmVjdC5oXG4gICAgKSB7XG4gICAgICBjb25zdCB4THkgPSAocHggLSB0aGlzLnRvcERvd25SZWN0LmN4KSAvIHRoaXMudG9wRG93blJlY3Quc2NhbGVQeFBlckx5O1xuICAgICAgY29uc3QgeUx5ID0gKHB5IC0gdGhpcy50b3BEb3duUmVjdC5jeSkgLyB0aGlzLnRvcERvd25SZWN0LnNjYWxlUHhQZXJMeTtcbiAgICAgIHJldHVybiB7IHZpZXc6ICd0b3Bkb3duJywgeEx5LCB5THksIGRpc3RMeTogTWF0aC5oeXBvdCh4THksIHlMeSkgfTtcbiAgICB9XG4gICAgaWYgKFxuICAgICAgdGhpcy5lZGdlT25SZWN0ICYmXG4gICAgICBweCA+PSB0aGlzLmVkZ2VPblJlY3QueCAmJlxuICAgICAgcHggPD0gdGhpcy5lZGdlT25SZWN0LnggKyB0aGlzLmVkZ2VPblJlY3QudyAmJlxuICAgICAgcHkgPj0gdGhpcy5lZGdlT25SZWN0LnkgJiZcbiAgICAgIHB5IDw9IHRoaXMuZWRnZU9uUmVjdC55ICsgdGhpcy5lZGdlT25SZWN0LmhcbiAgICApIHtcbiAgICAgIGNvbnN0IHhMeSA9IChweCAtIHRoaXMuZWRnZU9uUmVjdC5jeCkgLyB0aGlzLmVkZ2VPblJlY3Quc2NhbGVQeFBlckx5O1xuICAgICAgY29uc3QgeUx5ID0gKHB5IC0gdGhpcy5lZGdlT25SZWN0LmN5KSAvIHRoaXMuZWRnZU9uUmVjdC5zY2FsZVB4UGVyTHk7XG4gICAgICByZXR1cm4geyB2aWV3OiAnZWRnZW9uJywgeEx5LCB5THksIGRpc3RMeTogTWF0aC5oeXBvdCh4THksIHlMeSkgfTtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwdWJsaWMgZmluZFRhcmdldEF0U2NyZWVuKFxuICAgIHB4OiBudW1iZXIsXG4gICAgcHk6IG51bWJlcixcbiAgICBzdGF0ZTogQXRsYXNTdGF0ZSxcbiAgICBpc1RvdWNoOiBib29sZWFuLFxuICApOiBUYXJnZXROb2RlIHwgbnVsbCB7XG4gICAgY29uc3QgcG9zID0gdGhpcy5zY3JlZW5Ub0dhbGFjdGljKHB4LCBweSk7XG4gICAgaWYgKCFwb3MpIHJldHVybiBudWxsO1xuXG4gICAgY29uc3QgbWluUGl4ZWxIaXQgPSBpc1RvdWNoID8gNDIgOiAzMDtcbiAgICBjb25zdCByZWN0ID0gcG9zLnZpZXcgPT09ICd0b3Bkb3duJyA/IHRoaXMudG9wRG93blJlY3QgOiB0aGlzLmVkZ2VPblJlY3Q7XG4gICAgaWYgKCFyZWN0KSByZXR1cm4gbnVsbDtcblxuICAgIGxldCBiZXN0OiBUYXJnZXROb2RlIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0UHggPSBJbmZpbml0eTtcblxuICAgIGZvciAoY29uc3QgdGFyZ2V0IG9mIFRBUkdFVF9OT0RFUykge1xuICAgICAgaWYgKHRhcmdldC52aWV3ICE9PSBwb3MudmlldykgY29udGludWU7XG4gICAgICBpZiAodGFyZ2V0Lm1pc3Npb25JbmRleCA+IHN0YXRlLm1pc3Npb25JbmRleCkgY29udGludWU7XG4gICAgICBjb25zdCB0eCA9IHJlY3QuY3ggKyB0YXJnZXQueEx5ICogcmVjdC5zY2FsZVB4UGVyTHk7XG4gICAgICBjb25zdCB0eSA9IHJlY3QuY3kgKyB0YXJnZXQueUx5ICogcmVjdC5zY2FsZVB4UGVyTHk7XG4gICAgICBjb25zdCBkaXN0UHggPSBNYXRoLmh5cG90KHB4IC0gdHgsIHB5IC0gdHkpO1xuICAgICAgY29uc3QgdG9sUHggPSBNYXRoLm1heChtaW5QaXhlbEhpdCwgdGFyZ2V0LnRvbGVyYW5jZUx5ICogcmVjdC5zY2FsZVB4UGVyTHkpO1xuICAgICAgaWYgKGRpc3RQeCA8PSB0b2xQeCAmJiBkaXN0UHggPCBiZXN0RGlzdFB4KSB7XG4gICAgICAgIGJlc3QgPSB0YXJnZXQ7XG4gICAgICAgIGJlc3REaXN0UHggPSBkaXN0UHg7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogQXRsYXNTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMuY29tcHV0ZVBhbmVscyhzdGF0ZSk7XG5cbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gRGVlcCBjb3Ntb3MgYmFja2Ryb3BcbiAgICBjb25zdCBiZ0dyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjQ1LFxuICAgICAgNDAsXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjg1LFxuICAgICk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzA3MTEyNycpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMC42LCAnIzA0MDgxNCcpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwMjA0MGEnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgdHdpbmtsaW5nIGJhY2tncm91bmQgc3RhcnNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdGFycykge1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4oc3RhdGUudGltZSAqIHMudHdpbmtsZVNwZWVkICsgcy5waGFzZSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBzLmFscGhhICogdHdpbmtsZTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzLmh1ZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocy5ueCAqIHRoaXMud2lkdGgsIHMubnkgKiB0aGlzLmhlaWdodCwgcy5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgaWYgKHRoaXMudG9wRG93blJlY3QpIHtcbiAgICAgIHRoaXMucmVuZGVyVG9wRG93blBhbmVsKGN0eCwgdGhpcy50b3BEb3duUmVjdCwgc3RhdGUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5lZGdlT25SZWN0KSB7XG4gICAgICB0aGlzLnJlbmRlckVkZ2VPblBhbmVsKGN0eCwgdGhpcy5lZGdlT25SZWN0LCBzdGF0ZSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbmVsQmFja2dyb3VuZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmVjdDogUGFuZWxSZWN0KTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNCwgOSwgMjIsIDAuNzIpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcmVjdC54LCByZWN0LnksIHJlY3QudywgcmVjdC5oLCAxNCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbmVsSGVhZGVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJlY3Q6IFBhbmVsUmVjdCxcbiAgICB0aXRsZTogc3RyaW5nLFxuICAgIHN1YnRpdGxlOiBzdHJpbmcsXG4gICAgYWNjZW50OiBzdHJpbmcsXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gQ3Jpc3AgcGFuZWwgaGVhZGVyIHBpbGwgcmVuZGVyZWQgYWJvdmUgdGhlIGdhbGF4eSBhcnRcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNiwgMTQsIDMyLCAwLjkpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBwaWxsVyA9IE1hdGgubWluKHJlY3QudyAtIDIwLCAyMzIpO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcmVjdC54ICsgMTAsIHJlY3QueSArIDgsIHBpbGxXLCAyNCwgNyk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gYWNjZW50O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHJlY3QueCArIDIyLCByZWN0LnkgKyAyMCwgMy44LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2YxZjVmOSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHRpdGxlLCByZWN0LnggKyAzMiwgcmVjdC55ICsgMjApO1xuXG4gICAgaWYgKHJlY3QudyA+IDM0MCkge1xuICAgICAgY3R4LmZvbnQgPSAnNDAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNjYmQ1ZTEnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjdHguZmlsbFRleHQoc3VidGl0bGUsIHJlY3QueCArIHJlY3QudyAtIDE0LCByZWN0LnkgKyAyMCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvcERvd25QYW5lbChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByZWN0OiBQYW5lbFJlY3QsXG4gICAgc3RhdGU6IEF0bGFzU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIHRoaXMuZHJhd1BhbmVsQmFja2dyb3VuZChjdHgsIHJlY3QpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHJlY3QueCArIDEsIHJlY3QueSArIDEsIHJlY3QudyAtIDIsIHJlY3QuaCAtIDIsIDEzKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgbWF4UiA9IEdBTEFYWV9SQURJVVNfTFkgKiByZWN0LnNjYWxlUHhQZXJMeTtcblxuICAgIC8vIEx1bWlub3VzIE1pbGt5IFdheSByYXN0ZXIgYXJ0IGJsZW5kZWQgc2VhbWxlc3NseVxuICAgIGlmICh0aGlzLnRvcERvd25SZWFkeSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuODY7XG4gICAgICBjb25zdCBpbWdTaXplID0gbWF4UiAqIDIuMjQ7XG4gICAgICBjdHguZHJhd0ltYWdlKFxuICAgICAgICB0aGlzLnRvcERvd25JbWcsXG4gICAgICAgIHJlY3QuY3ggLSBpbWdTaXplICogMC41LFxuICAgICAgICByZWN0LmN5IC0gaW1nU2l6ZSAqIDAuNSxcbiAgICAgICAgaW1nU2l6ZSxcbiAgICAgICAgaW1nU2l6ZSxcbiAgICAgICk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTb2Z0IHByb2NlZHVyYWwgZmFsbGJhY2sgZ2xvd1xuICAgICAgY29uc3QgZ2xvdyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChyZWN0LmN4LCByZWN0LmN5LCA2LCByZWN0LmN4LCByZWN0LmN5LCBtYXhSKTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC41NSknKTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAuMzUsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yNSknKTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDQsIDksIDIyLCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdsb3c7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHJlY3QuY3gsIHJlY3QuY3ksIG1heFIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gUG9sYXIgcmFkYXIgZGlzdGFuY2UgcmluZ3MgKDEwayAtIDUwayBseSlcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCBseSA9IDEwMDAwOyBseSA8PSA1MDAwMDsgbHkgKz0gMTAwMDApIHtcbiAgICAgIGNvbnN0IHIgPSBseSAqIHJlY3Quc2NhbGVQeFBlckx5O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gbHkgPT09IDMwMDAwID8gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjI0KScgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTQpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocmVjdC5jeCwgcmVjdC5jeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAocmVjdC53ID4gMjgwKSB7XG4gICAgICAgIGN0eC5mb250ID0gJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC43OCknO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChgJHtseSAvIDEwMDB9ayBseWAsIHJlY3QuY3ggKyA0LCByZWN0LmN5IC0gciArIDEyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBHYWxhY3RpYyBjb29yZGluYXRlIGNyb3NzaGFpcnNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTIpJztcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhyZWN0LmN4IC0gbWF4UiwgcmVjdC5jeSk7XG4gICAgY3R4LmxpbmVUbyhyZWN0LmN4ICsgbWF4UiwgcmVjdC5jeSk7XG4gICAgY3R4Lm1vdmVUbyhyZWN0LmN4LCByZWN0LmN5IC0gbWF4Uik7XG4gICAgY3R4LmxpbmVUbyhyZWN0LmN4LCByZWN0LmN5ICsgbWF4Uik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBSb3RhdGluZyBsdW1pbm91cyByYWRhciBzd2VlcFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShyZWN0LmN4LCByZWN0LmN5KTtcbiAgICBjdHgucm90YXRlKHN0YXRlLnJhZGFyQW5nbGUpO1xuICAgIGNvbnN0IHN3ZWVwR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCA4LCAwLCAwLCBtYXhSKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yMiknKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wMiknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc3dlZXBHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgIGN0eC5hcmMoMCwgMCwgbWF4UiwgLTAuMzQsIDApO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICBjdHgubGluZVRvKG1heFIsIDApO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ2VudHJhbCBCYXIgb3ZlcmxheSBvbmNlIFNnciBBKiBpcyBwbG90dGVkXG4gICAgaWYgKHN0YXRlLnBsb3R0ZWRJZHMuaW5jbHVkZXMoJ3Nnci1hJykpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKHJlY3QuY3gsIHJlY3QuY3kpO1xuICAgICAgY3R4LnJvdGF0ZSgtMC40OCk7IC8vIH4yOCBkZWcgTWlsa3kgV2F5IGJhciB0aWx0XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNjUpJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuMTQpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZShcbiAgICAgICAgMCxcbiAgICAgICAgMCxcbiAgICAgICAgMTM1MDAgKiByZWN0LnNjYWxlUHhQZXJMeSxcbiAgICAgICAgNDgwMCAqIHJlY3Quc2NhbGVQeFBlckx5LFxuICAgICAgICAwLFxuICAgICAgICAwLFxuICAgICAgICBNYXRoLlBJICogMixcbiAgICAgICk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyAyMS1jbSBTcGlyYWwgQXJtIGd1aWRlIGN1cnZlcyBhcyBhcm1zIGFyZSBtYXBwZWRcbiAgICB0aGlzLmRyYXdTcGlyYWxBcm1BcmMoXG4gICAgICBjdHgsXG4gICAgICByZWN0LFxuICAgICAgc3RhdGUucGxvdHRlZElkcy5pbmNsdWRlcygnc2FnaXR0YXJpdXMtYXJtJyksXG4gICAgICAtMC4zLFxuICAgICAgMS42LFxuICAgICAgMTQwMDAsXG4gICAgICAyNTAwMCxcbiAgICAgICcjNjBhNWZhJyxcbiAgICApO1xuICAgIHRoaXMuZHJhd1NwaXJhbEFybUFyYyhcbiAgICAgIGN0eCxcbiAgICAgIHJlY3QsXG4gICAgICBzdGF0ZS5wbG90dGVkSWRzLmluY2x1ZGVzKCdwZXJzZXVzLWFybScpLFxuICAgICAgMC4yLFxuICAgICAgMi4yLFxuICAgICAgMjQwMDAsXG4gICAgICAzOTAwMCxcbiAgICAgICcjODE4Y2Y4JyxcbiAgICApO1xuICAgIHRoaXMuZHJhd1NwaXJhbEFybUFyYyhcbiAgICAgIGN0eCxcbiAgICAgIHJlY3QsXG4gICAgICBzdGF0ZS5wbG90dGVkSWRzLmluY2x1ZGVzKCdzY3V0dW0tYXJtJyksXG4gICAgICAyLjYsXG4gICAgICA0LjUsXG4gICAgICAxNTAwMCxcbiAgICAgIDI4MDAwLFxuICAgICAgJyNmNDcyYjYnLFxuICAgICk7XG4gICAgdGhpcy5kcmF3U3BpcmFsQXJtQXJjKFxuICAgICAgY3R4LFxuICAgICAgcmVjdCxcbiAgICAgIHN0YXRlLnBsb3R0ZWRJZHMuaW5jbHVkZXMoJ291dGVyLWFybScpLFxuICAgICAgMy45LFxuICAgICAgNS44LFxuICAgICAgMzAwMDAsXG4gICAgICA0NTAwMCxcbiAgICAgICcjMjJkM2VlJyxcbiAgICApO1xuXG4gICAgLy8gMjYsMDAwIGx5IEdhbGFjdGljIE9yYml0IGNpcmNsZSAmIGFuaW1hdGVkIEVhcnRoL1N1biBwb3NpdGlvblxuICAgIGNvbnN0IGVhcnRoUGxvdHRlZCA9IHN0YXRlLnBsb3R0ZWRJZHMuaW5jbHVkZXMoJ2VhcnRoLW9yaW9uJyk7XG4gICAgaWYgKGVhcnRoUGxvdHRlZCkge1xuICAgICAgY29uc3Qgb3JiaXRSID0gU1VOX0RJU1RBTkNFX0xZICogcmVjdC5zY2FsZVB4UGVyTHk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUub3JiaXQuZW5hYmxlZFxuICAgICAgICA/ICdyZ2JhKDU2LCAxODksIDI0OCwgMC42OCknXG4gICAgICAgIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjI4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gc3RhdGUub3JiaXQuZW5hYmxlZCA/IDIgOiAxLjI7XG4gICAgICBjdHguc2V0TGluZURhc2goWzYsIDVdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocmVjdC5jeCwgcmVjdC5jeSwgb3JiaXRSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICAvLyBEcmF3IHRyYWNlZCBwcm9ncmVzcyBhcmMgYWxvbmcgdGhlIDIzMCBNeXIgb3JiaXRcbiAgICAgIGlmIChzdGF0ZS5vcmJpdC5lbmFibGVkICYmIHN0YXRlLm9yYml0Lm15ciA+IDApIHtcbiAgICAgICAgY29uc3Qgc3RhcnRBbmdsZSA9IE1hdGguUEkgKiAwLjU7XG4gICAgICAgIGNvbnN0IGVuZEFuZ2xlID0gc3RhcnRBbmdsZSArIChzdGF0ZS5vcmJpdC5teXIgLyBHQUxBQ1RJQ19ZRUFSX01ZUikgKiBNYXRoLlBJICogMjtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzOGJkZjgnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHJlY3QuY3gsIHJlY3QuY3ksIG9yYml0Uiwgc3RhcnRBbmdsZSwgZW5kQW5nbGUpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIE9yYml0IG1pbGVzdG9uZSBwaXBzIHdoZW4gb3JiaXQgbW9kZSBpcyB1bmxvY2tlZFxuICAgICAgaWYgKHN0YXRlLm9yYml0LmVuYWJsZWQpIHtcbiAgICAgICAgZm9yIChjb25zdCBtIG9mIE9SQklUX01JTEVTVE9ORVMpIHtcbiAgICAgICAgICBpZiAobS5teXIgPT09IDIzMCkgY29udGludWU7IC8vIHNhbWUgcG9pbnQgYXMgMFxuICAgICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0T3JiaXRTdW5MeShtLm15cik7XG4gICAgICAgICAgY29uc3QgbXggPSByZWN0LmN4ICsgcG9zLnhMeSAqIHJlY3Quc2NhbGVQeFBlckx5O1xuICAgICAgICAgIGNvbnN0IG15ID0gcmVjdC5jeSArIHBvcy55THkgKiByZWN0LnNjYWxlUHhQZXJMeTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmYmJmMjQnO1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHguYXJjKG14LCBteSwgMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDdXJyZW50IFN1biBwb3NpdGlvbiBhbG9uZyBvcmJpdFxuICAgICAgY29uc3Qgc3VuUG9zID0gdGhpcy5nZXRPcmJpdFN1bkx5KHN0YXRlLm9yYml0LmVuYWJsZWQgPyBzdGF0ZS5vcmJpdC5teXIgOiAwKTtcbiAgICAgIGNvbnN0IHN4ID0gcmVjdC5jeCArIHN1blBvcy54THkgKiByZWN0LnNjYWxlUHhQZXJMeTtcbiAgICAgIGNvbnN0IHN5ID0gcmVjdC5jeSArIHN1blBvcy55THkgKiByZWN0LnNjYWxlUHhQZXJMeTtcblxuICAgICAgLy8gTG9jYWwgU3VwZXJub3ZhIEJ1YmJsZSBhcm91bmQgU3VuIChzbGlnaHRseSBtYWduaWZpZWQgZm9yIEstMTIgY2xhcml0eSlcbiAgICAgIGlmIChzdGF0ZS5wbG90dGVkSWRzLmluY2x1ZGVzKCdsb2NhbC1idWJibGUnKSkge1xuICAgICAgICBjb25zdCBidWJibGVSID0gTWF0aC5tYXgoMTQsIDQ4MDAgKiByZWN0LnNjYWxlUHhQZXJMeSk7XG4gICAgICAgIGNvbnN0IGJHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHN4LCBzeSwgMiwgc3gsIHN5LCBidWJibGVSKTtcbiAgICAgICAgYkdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4wOCknKTtcbiAgICAgICAgYkdyYWQuYWRkQ29sb3JTdG9wKDAuNzUsICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4yNSknKTtcbiAgICAgICAgYkdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4wKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYkdyYWQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhzeCwgc3ksIGJ1YmJsZVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1MiwgMjExLCAxNTMsIDAuODUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhzeCwgc3ksIGJ1YmJsZVIgKiAwLjg4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIH1cblxuICAgICAgLy8gR2FpYSBQYXJhbGxheCB0cmlhbmd1bGF0aW9uIHJheXMgZnJvbSBFYXJ0aCB0byBTZ3IgQSogJiBuZWFyYnkgc3RhcnNcbiAgICAgIGlmIChzdGF0ZS5taXNzaW9uSW5kZXggPD0gMSkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzIpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhzeCwgc3kpO1xuICAgICAgICBjdHgubGluZVRvKHJlY3QuY3gsIHJlY3QuY3kpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEdsb3dpbmcgU3VuIC8gRWFydGggZG90XG4gICAgICBjb25zdCBzdW5HbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHN4LCBzeSwgMSwgc3gsIHN5LCAxNCk7XG4gICAgICBzdW5HbG93LmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgICAgc3VuR2xvdy5hZGRDb2xvclN0b3AoMC4zNSwgJyMzOGJkZjgnKTtcbiAgICAgIHN1bkdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAxODksIDI0OCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzdW5HbG93O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIDE0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmOGZhZmMnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIDQuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gQ29zbWljIER1c3QgU3Rvcm0gaW50ZXJmZXJlbmNlIGNsb3VkcyAoTWlzc2lvbiAzIHVudGlsIGNsZWFyZWQpXG4gICAgaWYgKHN0YXRlLmR1c3RTdG9ybS5hY3RpdmUgJiYgIXN0YXRlLmR1c3RTdG9ybS5jbGVhcmVkKSB7XG4gICAgICBjb25zdCBvcGFjaXR5RmFjdG9yID0gTWF0aC5tYXgoMC4wOCwgMSAtIHN0YXRlLmR1c3RTdG9ybS5sb2NrUXVhbGl0eSAqIDAuOTIpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGZvciAoY29uc3QgcHVmZiBvZiB0aGlzLmR1c3RQdWZmcykge1xuICAgICAgICBjb25zdCBkcmlmdFggPSBNYXRoLnNpbihzdGF0ZS50aW1lICogcHVmZi5zcGVlZCArIHB1ZmYucGhhc2UpICogMTYwMDtcbiAgICAgICAgY29uc3QgZHJpZnRZID0gTWF0aC5jb3Moc3RhdGUudGltZSAqIHB1ZmYuc3BlZWQgKiAwLjggKyBwdWZmLnBoYXNlKSAqIDEyMDA7XG4gICAgICAgIGNvbnN0IHB4ID0gcmVjdC5jeCArIChwdWZmLnhMeSArIGRyaWZ0WCkgKiByZWN0LnNjYWxlUHhQZXJMeTtcbiAgICAgICAgY29uc3QgcHkgPSByZWN0LmN5ICsgKHB1ZmYueUx5ICsgZHJpZnRZKSAqIHJlY3Quc2NhbGVQeFBlckx5O1xuICAgICAgICBjb25zdCBwciA9IHB1ZmYuckx5ICogcmVjdC5zY2FsZVB4UGVyTHk7XG5cbiAgICAgICAgY29uc3QgZEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQocHgsIHB5LCBwciAqIDAuMSwgcHgsIHB5LCBwcik7XG4gICAgICAgIGRHcmFkLmFkZENvbG9yU3RvcCgwLCBwdWZmLnRpbnQpO1xuICAgICAgICBkR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNjksIDI2LCAzLCAwKScpO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSBvcGFjaXR5RmFjdG9yO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZEdyYWQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIHByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBvcGFjaXR5RmFjdG9yO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmYmJmMjQnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KFxuICAgICAgICAnXHUyNkEwIENPU01JQyBEVVNUIFNUT1JNIFx1MjAxNCBUVU5FIDIxLUNNIFJBRElPIFRPIFBJRVJDRScsXG4gICAgICAgIHJlY3QuY3gsXG4gICAgICAgIHJlY3QuY3kgLSBtYXhSICogMC40MixcbiAgICAgICk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgVG9wLURvd24gdGFyZ2V0cyAmIHBsb3R0ZWQgbGFiZWxzXG4gICAgdGhpcy5yZW5kZXJUYXJnZXRzRm9yVmlldyhjdHgsIHJlY3QsICd0b3Bkb3duJywgc3RhdGUpO1xuICAgIHRoaXMucmVuZGVyUmlwcGxlcyhjdHgsIHJlY3QsICd0b3Bkb3duJyk7XG5cbiAgICAvLyBCb3R0b20tbGVmdCBjb29yZGluYXRlIHJlYWRvdXRcbiAgICBpZiAodGhpcy5jdXJzb3JSZWFkb3V0ICYmIHRoaXMuY3Vyc29yUmVhZG91dC52aWV3ID09PSAndG9wZG93bicpIHtcbiAgICAgIHRoaXMuZHJhd0Nvb3JkQmFkZ2UoXG4gICAgICAgIGN0eCxcbiAgICAgICAgcmVjdC54ICsgMTIsXG4gICAgICAgIHJlY3QueSArIHJlY3QuaCAtIDE0LFxuICAgICAgICBgRElTVCBGUk9NIFNHUiBBKjogJHtNYXRoLnJvdW5kKHRoaXMuY3Vyc29yUmVhZG91dC5kaXN0THkpLnRvTG9jYWxlU3RyaW5nKCl9IGx5YCxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgICB0aGlzLmRyYXdQYW5lbEhlYWRlcihcbiAgICAgIGN0eCxcbiAgICAgIHJlY3QsXG4gICAgICAnVE9QLURPV04gR0FMQUNUSUMgUExBTkUnLFxuICAgICAgJ1NDQUxFOiAxMCwwMDAgbHkgLyBSSU5HJyxcbiAgICAgICcjMzhiZGY4JyxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJFZGdlT25QYW5lbChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByZWN0OiBQYW5lbFJlY3QsXG4gICAgc3RhdGU6IEF0bGFzU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIHRoaXMuZHJhd1BhbmVsQmFja2dyb3VuZChjdHgsIHJlY3QpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHJlY3QueCArIDEsIHJlY3QueSArIDEsIHJlY3QudyAtIDIsIHJlY3QuaCAtIDIsIDEzKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgZGlza0hhbGZXID0gR0FMQVhZX1JBRElVU19MWSAqIHJlY3Quc2NhbGVQeFBlckx5O1xuXG4gICAgLy8gRWRnZS1PbiBNaWxreSBXYXkgcmFzdGVyIGFydFxuICAgIGlmICh0aGlzLmVkZ2VPblJlYWR5KSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC45MjtcbiAgICAgIGNvbnN0IGRyYXdXID0gZGlza0hhbGZXICogMi4yNTtcbiAgICAgIGNvbnN0IGRyYXdIID0gZHJhd1cgKiAodGhpcy5lZGdlT25JbWcuaGVpZ2h0IC8gTWF0aC5tYXgoMSwgdGhpcy5lZGdlT25JbWcud2lkdGgpKTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoXG4gICAgICAgIHRoaXMuZWRnZU9uSW1nLFxuICAgICAgICByZWN0LmN4IC0gZHJhd1cgKiAwLjUsXG4gICAgICAgIHJlY3QuY3kgLSBkcmF3SCAqIDAuNSxcbiAgICAgICAgZHJhd1csXG4gICAgICAgIGRyYXdILFxuICAgICAgKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gSG9yaXpvbnRhbCBnYWxhY3RpYyBtaWRwbGFuZSAmIFx1MDBCMTI1ayBseSBhbHRpdHVkZSBsaW5lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIzMiwgMTIxLCAyNDksIDAuMTgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICBmb3IgKGNvbnN0IHpMeSBvZiBbLTI1MDAwLCAwLCAyNTAwMF0pIHtcbiAgICAgIGNvbnN0IHkgPSByZWN0LmN5ICsgekx5ICogcmVjdC5zY2FsZVB4UGVyTHk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHJlY3QueCArIDEyLCB5KTtcbiAgICAgIGN0eC5saW5lVG8ocmVjdC54ICsgcmVjdC53IC0gMTIsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZm9udCA9ICc0MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjgpJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICBjb25zdCBsYWJlbCA9IHpMeSA9PT0gMCA/ICcwIGx5IChESVNLKScgOiBgJHt6THkgPCAwID8gJysnIDogJy0nfSR7TWF0aC5hYnMoekx5KSAvIDEwMDB9ayBseWA7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWwsIHJlY3QueCArIDE0LCB5IC0gMyk7XG4gICAgfVxuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBHaWFudCBHYW1tYS1SYXkgRmVybWkgQnViYmxlcyAoYWJvdmUgJiBiZWxvdyBTZ3IgQSopXG4gICAgY29uc3Qgbm9ydGhQbG90dGVkID0gc3RhdGUucGxvdHRlZElkcy5pbmNsdWRlcygnZmVybWktbm9ydGgnKTtcbiAgICBjb25zdCBzb3V0aFBsb3R0ZWQgPSBzdGF0ZS5wbG90dGVkSWRzLmluY2x1ZGVzKCdmZXJtaS1zb3V0aCcpO1xuICAgIGNvbnN0IHNob3dIaW50ID0gc3RhdGUubWlzc2lvbkluZGV4ID49IDM7XG5cbiAgICBpZiAoc2hvd0hpbnQgfHwgbm9ydGhQbG90dGVkKSB7XG4gICAgICB0aGlzLmRyYXdGZXJtaUJ1YmJsZUxvYmUoY3R4LCByZWN0LCAtMSwgbm9ydGhQbG90dGVkID8gMSA6IDAuMzQsIHN0YXRlLnRpbWUpO1xuICAgIH1cbiAgICBpZiAoc2hvd0hpbnQgfHwgc291dGhQbG90dGVkKSB7XG4gICAgICB0aGlzLmRyYXdGZXJtaUJ1YmJsZUxvYmUoY3R4LCByZWN0LCAxLCBzb3V0aFBsb3R0ZWQgPyAxIDogMC4zNCwgc3RhdGUudGltZSk7XG4gICAgfVxuXG4gICAgLy8gU3luY2hyb25pemVkIFN1biBwb3NpdGlvbiBpbiBFZGdlLU9uIHZpZXchXG4gICAgaWYgKHN0YXRlLnBsb3R0ZWRJZHMuaW5jbHVkZXMoJ2VhcnRoLW9yaW9uJykpIHtcbiAgICAgIGNvbnN0IHN1blBvcyA9IHRoaXMuZ2V0T3JiaXRTdW5MeShzdGF0ZS5vcmJpdC5lbmFibGVkID8gc3RhdGUub3JiaXQubXlyIDogMCk7XG4gICAgICAvLyBNYXAgdG9wLWRvd24gcmFkaXVzL3ggb250byBlZGdlLW9uIGRpc2s6IGF0IDAgTXlyIHNob3cgU3VuIGF0ICsyNmsgbHkgcmlnaHQgb2YgY2VudGVyLCBtb3Zpbmcgc21vb3RobHkgZHVyaW5nIG9yYml0XG4gICAgICBjb25zdCBlZGdlWCA9IHN0YXRlLm9yYml0LmVuYWJsZWRcbiAgICAgICAgPyBNYXRoLnNpbigoc3RhdGUub3JiaXQubXlyIC8gR0FMQUNUSUNfWUVBUl9NWVIpICogTWF0aC5QSSAqIDIgKyBNYXRoLlBJICogMC41KSAqXG4gICAgICAgICAgU1VOX0RJU1RBTkNFX0xZXG4gICAgICAgIDogU1VOX0RJU1RBTkNFX0xZO1xuICAgICAgY29uc3Qgc3ggPSByZWN0LmN4ICsgZWRnZVggKiByZWN0LnNjYWxlUHhQZXJMeTtcbiAgICAgIGNvbnN0IHN5ID0gcmVjdC5jeSArIHN1blBvcy56THkgKiByZWN0LnNjYWxlUHhQZXJMeTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjQ1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oc3gsIHN5IC0gMTYpO1xuICAgICAgY3R4LmxpbmVUbyhzeCwgc3kgKyAxNik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzM4YmRmOCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHN4LCBzeSwgNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzdkZDNmYyc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoJ1NVTicsIHN4LCBzeSAtIDIwKTtcbiAgICB9XG5cbiAgICAvLyBTZ3IgQSogY29yZSBkb3QgaW4gRWRnZS1PbiB2aWV3XG4gICAgaWYgKHN0YXRlLnBsb3R0ZWRJZHMuaW5jbHVkZXMoJ3Nnci1hJykpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHJlY3QuY3gsIHJlY3QuY3ksIDQuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBFZGdlLU9uIHRhcmdldHNcbiAgICB0aGlzLnJlbmRlclRhcmdldHNGb3JWaWV3KGN0eCwgcmVjdCwgJ2VkZ2VvbicsIHN0YXRlKTtcbiAgICB0aGlzLnJlbmRlclJpcHBsZXMoY3R4LCByZWN0LCAnZWRnZW9uJyk7XG5cbiAgICBpZiAodGhpcy5jdXJzb3JSZWFkb3V0ICYmIHRoaXMuY3Vyc29yUmVhZG91dC52aWV3ID09PSAnZWRnZW9uJykge1xuICAgICAgY29uc3QgYWx0THkgPSBNYXRoLnJvdW5kKC10aGlzLmN1cnNvclJlYWRvdXQueUx5KTtcbiAgICAgIHRoaXMuZHJhd0Nvb3JkQmFkZ2UoXG4gICAgICAgIGN0eCxcbiAgICAgICAgcmVjdC54ICsgMTIsXG4gICAgICAgIHJlY3QueSArIHJlY3QuaCAtIDE0LFxuICAgICAgICBgQUxUSVRVREU6ICR7YWx0THkgPj0gMCA/ICcrJyA6ICcnfSR7YWx0THkudG9Mb2NhbGVTdHJpbmcoKX0gbHlgLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICAgIHRoaXMuZHJhd1BhbmVsSGVhZGVyKFxuICAgICAgY3R4LFxuICAgICAgcmVjdCxcbiAgICAgICdFREdFLU9OIENST1NTLVNFQ1RJT04nLFxuICAgICAgJ0RJU0sgKyBGRVJNSSBCVUJCTEVTIChcdTAwQjEyNWsgbHkpJyxcbiAgICAgICcjZTg3OWY5JyxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RmVybWlCdWJibGVMb2JlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJlY3Q6IFBhbmVsUmVjdCxcbiAgICBkaXI6IC0xIHwgMSxcbiAgICBpbnRlbnNpdHk6IG51bWJlcixcbiAgICB0aW1lOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGxvYmVDZW50ZXJZID0gcmVjdC5jeSArIGRpciAqIDE0NTAwICogcmVjdC5zY2FsZVB4UGVyTHk7XG4gICAgY29uc3QgcnggPSAxMTUwMCAqIHJlY3Quc2NhbGVQeFBlckx5O1xuICAgIGNvbnN0IHJ5ID0gMTM1MDAgKiByZWN0LnNjYWxlUHhQZXJMeTtcbiAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aW1lICogMi4yICsgKGRpciA9PT0gLTEgPyAwIDogTWF0aC5QSSkpICogMC4wMztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHJlY3QuY3gsXG4gICAgICBsb2JlQ2VudGVyWSxcbiAgICAgIHJ4ICogMC4xNSxcbiAgICAgIHJlY3QuY3gsXG4gICAgICBsb2JlQ2VudGVyWSxcbiAgICAgIHJ5ICogMS4xNSxcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDIzMiwgMTIxLCAyNDksICR7MC40MiAqIGludGVuc2l0eX0pYCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41NSwgYHJnYmEoMTY4LCA4NSwgMjQ3LCAkezAuMjYgKiBpbnRlbnNpdHl9KWApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDg4LCAyOCwgMTM1LCAwKScpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKHJlY3QuY3gsIGxvYmVDZW50ZXJZLCByeCAqIHB1bHNlLCByeSAqIHB1bHNlLCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI0MCwgMTcxLCAyNTIsICR7MC43MiAqIGludGVuc2l0eX0pYDtcbiAgICBjdHgubGluZVdpZHRoID0gaW50ZW5zaXR5ID4gMC44ID8gMS44IDogMS4yO1xuICAgIGN0eC5zZXRMaW5lRGFzaChpbnRlbnNpdHkgPiAwLjggPyBbXSA6IFs1LCA1XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKHJlY3QuY3gsIGxvYmVDZW50ZXJZLCByeCAqIDAuOTIgKiBwdWxzZSwgcnkgKiAwLjkyICogcHVsc2UsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BpcmFsQXJtQXJjKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJlY3Q6IFBhbmVsUmVjdCxcbiAgICByZXZlYWxlZDogYm9vbGVhbixcbiAgICBzdGFydFRoZXRhOiBudW1iZXIsXG4gICAgZW5kVGhldGE6IG51bWJlcixcbiAgICByU3RhcnRMeTogbnVtYmVyLFxuICAgIHJFbmRMeTogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICk6IHZvaWQge1xuICAgIGlmICghcmV2ZWFsZWQpIHJldHVybjtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNjI7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGNvbnN0IHN0ZXBzID0gMjg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHRoZXRhID0gc3RhcnRUaGV0YSArIChlbmRUaGV0YSAtIHN0YXJ0VGhldGEpICogdDtcbiAgICAgIGNvbnN0IHIgPSAoclN0YXJ0THkgKyAockVuZEx5IC0gclN0YXJ0THkpICogdCkgKiByZWN0LnNjYWxlUHhQZXJMeTtcbiAgICAgIGNvbnN0IHggPSByZWN0LmN4ICsgTWF0aC5jb3ModGhldGEpICogcjtcbiAgICAgIGNvbnN0IHkgPSByZWN0LmN5ICsgTWF0aC5zaW4odGhldGEpICogcjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGFyZ2V0c0ZvclZpZXcoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcmVjdDogUGFuZWxSZWN0LFxuICAgIHZpZXc6IFRhcmdldFZpZXcsXG4gICAgc3RhdGU6IEF0bGFzU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHJldHVybjtcbiAgICBmb3IgKGNvbnN0IHRhcmdldCBvZiBUQVJHRVRfTk9ERVMpIHtcbiAgICAgIGlmICh0YXJnZXQudmlldyAhPT0gdmlldykgY29udGludWU7XG4gICAgICBpZiAodGFyZ2V0Lm1pc3Npb25JbmRleCA+IHN0YXRlLm1pc3Npb25JbmRleCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGlzUGxvdHRlZCA9IHN0YXRlLnBsb3R0ZWRJZHMuaW5jbHVkZXModGFyZ2V0LmlkKTtcbiAgICAgIGNvbnN0IGlzRHVzdEJsb2NrZWQgPSBCb29sZWFuKFxuICAgICAgICB0YXJnZXQucmVxdWlyZXNEdXN0Q2xlYXIgJiYgc3RhdGUuZHVzdFN0b3JtLmFjdGl2ZSAmJiAhc3RhdGUuZHVzdFN0b3JtLmNsZWFyZWQsXG4gICAgICApO1xuICAgICAgY29uc3QgeCA9IHJlY3QuY3ggKyB0YXJnZXQueEx5ICogcmVjdC5zY2FsZVB4UGVyTHk7XG4gICAgICBjb25zdCB5ID0gcmVjdC5jeSArIHRhcmdldC55THkgKiByZWN0LnNjYWxlUHhQZXJMeTtcblxuICAgICAgaWYgKGlzUGxvdHRlZCkge1xuICAgICAgICAvLyBDbGVhbiBwaW5uZWQgYXN0cm9ub21pY2FsIGF0bGFzIG1hcmtlclxuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gdGFyZ2V0LmNvbG9yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoeCwgeSwgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHRhcmdldC5jb2xvcjtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC41NTtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHgsIHksIDEwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgICAgICBjb25zdCBsYWJlbE9mZnNldFkgPSB0YXJnZXQuaWQgPT09ICdsb2NhbC1idWJibGUnID8gMjAgOiAtMTY7XG4gICAgICAgIHRoaXMuZHJhd0xhYmVsUGlsbChjdHgsIHgsIHkgKyBsYWJlbE9mZnNldFksIHRhcmdldC5zaG9ydE5hbWUsIHRhcmdldC5jb2xvciwgdHJ1ZSk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9IGVsc2UgaWYgKCFpc0R1c3RCbG9ja2VkKSB7XG4gICAgICAgIC8vIFB1bHNpbmcgYWN0aXZlIHRhcmdldCBiZWFjb25cbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbihzdGF0ZS50aW1lICogNC4yKTtcbiAgICAgICAgY29uc3QgaG92ZXJlZCA9IHRoaXMuaG92ZXJlZFRhcmdldElkID09PSB0YXJnZXQuaWQ7XG4gICAgICAgIGNvbnN0IHJPdXRlciA9IChob3ZlcmVkID8gMjIgOiAxNikgKyBwdWxzZSAqIDc7XG5cbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGFyZ2V0LmNvbG9yO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gaG92ZXJlZCA/IDIuNiA6IDI7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNDUgKyBwdWxzZSAqIDAuNTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHgsIHksIHJPdXRlciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC45NTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHRhcmdldC5jb2xvcjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHgsIHksIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgIC8vIENyb3NzaGFpciB0aWNrc1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjM7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4IC0gMTEsIHkpO1xuICAgICAgICBjdHgubGluZVRvKHggLSA2LCB5KTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4ICsgNiwgeSk7XG4gICAgICAgIGN0eC5saW5lVG8oeCArIDExLCB5KTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4LCB5IC0gMTEpO1xuICAgICAgICBjdHgubGluZVRvKHgsIHkgLSA2KTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4LCB5ICsgNik7XG4gICAgICAgIGN0eC5saW5lVG8oeCwgeSArIDExKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIGNvbnN0IHRhZyA9XG4gICAgICAgICAgdGFyZ2V0LnRvb2wgPT09ICdwYXJhbGxheCdcbiAgICAgICAgICAgID8gYFBMT1Q6ICR7dGFyZ2V0LnNob3J0TmFtZX1gXG4gICAgICAgICAgICA6IHRhcmdldC50b29sID09PSAncmFkaW8yMWNtJ1xuICAgICAgICAgICAgICA/IGAyMWNtOiAke3RhcmdldC5zaG9ydE5hbWV9YFxuICAgICAgICAgICAgICA6IHRhcmdldC50b29sID09PSAnZ2FtbWEnXG4gICAgICAgICAgICAgICAgPyBgXHUwM0IzLVJBWTogJHt0YXJnZXQuc2hvcnROYW1lfWBcbiAgICAgICAgICAgICAgICA6IGBMT0NLOiAke3RhcmdldC5zaG9ydE5hbWV9YDtcbiAgICAgICAgdGhpcy5kcmF3TGFiZWxQaWxsKGN0eCwgeCwgeSArIDI0LCB0YWcsIHRhcmdldC5jb2xvciwgZmFsc2UpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhYmVsUGlsbChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBhY2NlbnQ6IHN0cmluZyxcbiAgICBzdWJ0bGU6IGJvb2xlYW4sXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZvbnQgPSBzdWJ0bGVcbiAgICAgID8gJzYwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnXG4gICAgICA6ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjb25zdCB3ID0gY3R4Lm1lYXN1cmVUZXh0KHRleHQpLndpZHRoICsgMTQ7XG4gICAgY29uc3QgaCA9IDIwO1xuICAgIGNvbnN0IGxlZnQgPSB4IC0gdyAqIDAuNTtcbiAgICBjb25zdCB0b3AgPSB5IC0gaCAqIDAuNTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBzdWJ0bGUgPyAncmdiYSg0LCAxMCwgMjQsIDAuNzgpJyA6ICdyZ2JhKDEwLCAyMiwgNDYsIDAuOTIpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBhY2NlbnQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHN1YnRsZSA/IDAuOSA6IDEuNDtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGxlZnQsIHRvcCwgdywgaCwgNik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gc3VidGxlID8gJyNlMmU4ZjAnIDogJyNmZmZmZmYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHRleHQsIHgsIHkgKyAwLjUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb29yZEJhZGdlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9ICc0MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCB3ID0gY3R4Lm1lYXN1cmVUZXh0KHRleHQpLndpZHRoICsgMTQ7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQsIDEwLCAyNCwgMC44NCknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCwgeSAtIDE4LCB3LCAyMCwgNSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjYmFlNmZkJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQodGV4dCwgeCArIDcsIHkgLSA4KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJSaXBwbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByZWN0OiBQYW5lbFJlY3QsIHZpZXc6IFRhcmdldFZpZXcpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yaXBwbGVzKSB7XG4gICAgICBpZiAoci52aWV3ICE9PSB2aWV3KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSByLmFnZSAvIHIubWF4QWdlO1xuICAgICAgY29uc3QgeCA9IHJlY3QuY3ggKyByLnhMeSAqIHJlY3Quc2NhbGVQeFBlckx5O1xuICAgICAgY29uc3QgeSA9IHJlY3QuY3kgKyByLnlMeSAqIHJlY3Quc2NhbGVQeFBlckx5O1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHIuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAoMSAtIHQpICogMC44NTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQgKiAoMSAtIHQpICsgMC41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCA4ICsgdCAqIDUyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJhZCA9IE1hdGgubWluKHIsIHcgKiAwLjUsIGggKiAwLjUpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByYWQsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByYWQpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCByYWQpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHJhZCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgZGVsZXRlU3RhdGUsXG4gIGxvYWRTdGF0ZSxcbiAgcmVnaXN0ZXJBdXRvU2F2ZSxcbiAgc2F2ZVN0YXRlLFxufSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEF0bGFzQXVkaW8gfSBmcm9tICcuL2F1ZGlvL3NvdW5kJztcbmltcG9ydCB7XG4gIEdBTEFDVElDX1lFQVJfTVlSLFxuICBHTE9TU0FSWV9URVJNUyxcbiAgSFlEUk9HRU5fMjFDTV9NSFosXG4gIE1JU1NJT05TLFxuICBPUkJJVF9NSUxFU1RPTkVTLFxuICBUQVJHRVRfRklMVEVSX0dBSU4sXG4gIFRBUkdFVF9OT0RFUyxcbiAgVFVUT1JJQUxfU1RFUFMsXG4gIGdldEdsb3NzYXJ5QnlJZCxcbiAgZ2V0VGFyZ2V0QnlJZCxcbn0gZnJvbSAnLi9kYXRhL2FzdHJvbm9teSc7XG5pbXBvcnQgeyBSYWRhclJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXIvcmFkYXJSZW5kZXJlcic7XG5pbXBvcnQgdHlwZSB7XG4gIEF0bGFzU3RhdGUsXG4gIEdhbWVIYW5kbGUsXG4gIFNhdmVkQXRsYXNQcm9ncmVzcyxcbiAgVGFyZ2V0Tm9kZSxcbiAgVmlld01vZGUsXG4gIFdpemFyZENhcmQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdtaWxreXdheV9yYWRhcl9hdGxhc192MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZWRBdGxhc1Byb2dyZXNzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoZXN0TWlzc2lvbjogMCxcbiAgc2NvcmU6IDAsXG4gIHBsb3R0ZWRJZHM6IFtdLFxuICBkdXN0Q2xlYXJlZDogZmFsc2UsXG4gIG9yYml0VHJhY2VkOiBmYWxzZSxcbn07XG5cbmZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxTdGF0ZSgpOiBBdGxhc1N0YXRlIHtcbiAgcmV0dXJuIHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgc2NvcmU6IDAsXG4gICAgbGl2ZXM6IDMsXG4gICAgbWlzc2lvbkluZGV4OiAwLFxuICAgIHZpZXdNb2RlOiAnZHVhbCcsXG4gICAgcGxvdHRlZElkczogW10sXG4gICAgdHV0b3JpYWxTdGVwOiAwLFxuICAgIHR1dG9yaWFsQWN0aXZlOiBmYWxzZSxcbiAgICBhY3RpdmVXaXphcmQ6IG51bGwsXG4gICAgdHVuZXJPcGVuOiBmYWxzZSxcbiAgICBnbG9zc2FyeU9wZW46IGZhbHNlLFxuICAgIGhpZ2hsaWdodGVkVGVybUlkOiBudWxsLFxuICAgIGR1c3RTdG9ybToge1xuICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgIGNsZWFyZWQ6IGZhbHNlLFxuICAgICAgZnJlcXVlbmN5TUh6OiAxMzkyLjAsXG4gICAgICB0YXJnZXRGcmVxTUh6OiBIWURST0dFTl8yMUNNX01IWixcbiAgICAgIGZpbHRlckdhaW46IDI4LFxuICAgICAgdGFyZ2V0R2FpbjogVEFSR0VUX0ZJTFRFUl9HQUlOLFxuICAgICAgbG9ja1F1YWxpdHk6IDAsXG4gICAgICBsb2NrSG9sZFNlYzogMCxcbiAgICB9LFxuICAgIG9yYml0OiB7XG4gICAgICBlbmFibGVkOiBmYWxzZSxcbiAgICAgIHBsYXlpbmc6IGZhbHNlLFxuICAgICAgbXlyOiAwLFxuICAgICAgdHJhY2VkRnVsbE9yYml0OiBmYWxzZSxcbiAgICAgIG1heFRyYWNlZE15cjogMCxcbiAgICB9LFxuICAgIHJhZGFyQW5nbGU6IDAsXG4gICAgdGltZTogMCxcbiAgICBtdXRlZDogZmFsc2UsXG4gICAgZmVlZGJhY2tUZXh0OiAnJyxcbiAgICBmZWVkYmFja0tpbmQ6ICdpbmZvJyxcbiAgICBmZWVkYmFja1RpbWVyOiAwLFxuICAgIHBsYXllcjoge1xuICAgICAgeDogMCxcbiAgICAgIHk6IDI2MDAwLFxuICAgICAgbWlzc2lvbnNDb21wbGV0ZWQ6IDAsXG4gICAgICB0YXJnZXRzUGxvdHRlZDogMCxcbiAgICB9LFxuICB9O1xufVxuXG5jbGFzcyBNaWxreVdheUF0bGFzQXBwIHtcbiAgcHVibGljIHN0YXRlOiBBdGxhc1N0YXRlO1xuICBwcml2YXRlIHJlbmRlcmVyOiBSYWRhclJlbmRlcmVyO1xuICBwcml2YXRlIGF1ZGlvOiBBdGxhc0F1ZGlvO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJhZklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0VHMgPSAwO1xuICBwcml2YXRlIHNhdmVkUHJvZ3Jlc3M6IFNhdmVkQXRsYXNQcm9ncmVzcyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMYXllcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29udGludWU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGh1ZE1pc3Npb25Db2RlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRNaXNzaW9uVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFByb2dyZXNzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRPYmpMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkT2JqVGV4dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuT3BlblR1bmVyOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXBsYXlHdWlkZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3Nhcnk6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHZpZXdCdXR0b25zOiBOb2RlTGlzdE9mPEhUTUxCdXR0b25FbGVtZW50PjtcblxuICBwcml2YXRlIG9yYml0QmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5PcmJpdFBsYXk6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG9yYml0U2xpZGVyOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIG9yYml0TXlyUmVhZG91dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3JiaXRFcmFMYWJlbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHdpemFyZE1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXpCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpekJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpelJlYWx3b3JsZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6Vm9jYWI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpelNraXA6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHdpekFjdGlvbjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0dW5lck1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dW5lclNjb3BlOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSB0dW5lclNjb3BlQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgdHVuZXJTaWduYWxMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHVuZXJMb2NrUGN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dW5lckxvY2tGaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dW5lckZyZXFWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1bmVyR2FpblZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyRnJlcTogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJHYWluOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGJ0blR1bmVyQ2xvc2U6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlEcmF3ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnlDbG9zZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5zdGF0ZSA9IGNyZWF0ZUluaXRpYWxTdGF0ZSgpO1xuICAgIHRoaXMuY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JhZGFyLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgUmFkYXJSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBBdGxhc0F1ZGlvKCk7XG4gICAgdGhpcy5zdGF0ZS5tdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuXG4gICAgdGhpcy5odWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKSE7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuQ29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5odWRNaXNzaW9uQ29kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbWlzc2lvbi1jb2RlJykhO1xuICAgIHRoaXMuaHVkTWlzc2lvblRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1taXNzaW9uLXRpdGxlJykhO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2dyZXNzJykhO1xuICAgIHRoaXMuaHVkT2JqTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW9iai1sYWJlbCcpITtcbiAgICB0aGlzLmh1ZE9ialRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW9iai10ZXh0JykhO1xuICAgIHRoaXMuYnRuT3BlblR1bmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1vcGVuLXR1bmVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5SZXBsYXlHdWlkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5LWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5HbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnZpZXdCdXR0b25zID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXZpZXddJyk7XG5cbiAgICB0aGlzLm9yYml0QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29yYml0LWJhcicpITtcbiAgICB0aGlzLmJ0bk9yYml0UGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tb3JiaXQtcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMub3JiaXRTbGlkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JiaXQtc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLm9yYml0TXlyUmVhZG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmJpdC1teXItcmVhZG91dCcpITtcbiAgICB0aGlzLm9yYml0RXJhTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JiaXQtZXJhLWxhYmVsJykhO1xuXG4gICAgdGhpcy5mZWVkYmFja1RvYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRvYXN0JykhO1xuXG4gICAgdGhpcy53aXphcmRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtbW9kYWwnKSE7XG4gICAgdGhpcy53aXpCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXotYmFkZ2UnKSE7XG4gICAgdGhpcy53aXpUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXotdGl0bGUnKSE7XG4gICAgdGhpcy53aXpCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpei1ib2R5JykhO1xuICAgIHRoaXMud2l6UmVhbHdvcmxkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpei1yZWFsd29ybGQnKSE7XG4gICAgdGhpcy53aXpWb2NhYiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXotdm9jYWInKSE7XG4gICAgdGhpcy53aXpTa2lwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpei1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy53aXpBY3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6LWFjdGlvbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy50dW5lck1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1bmVyLW1vZGFsJykhO1xuICAgIHRoaXMudHVuZXJTY29wZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dW5lci1zY29wZScpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMudHVuZXJTY29wZUN0eCA9IHRoaXMudHVuZXJTY29wZS5nZXRDb250ZXh0KCcyZCcpITtcbiAgICB0aGlzLnR1bmVyU2lnbmFsTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHVuZXItc2lnbmFsLWxhYmVsJykhO1xuICAgIHRoaXMudHVuZXJMb2NrUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1bmVyLWxvY2stcGN0JykhO1xuICAgIHRoaXMudHVuZXJMb2NrRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dW5lci1sb2NrLWZpbGwnKSE7XG4gICAgdGhpcy50dW5lckZyZXFWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHVuZXItZnJlcS12YWwnKSE7XG4gICAgdGhpcy50dW5lckdhaW5WYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHVuZXItZ2Fpbi12YWwnKSE7XG4gICAgdGhpcy5zbGlkZXJGcmVxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1mcmVxJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsaWRlckdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWdhaW4nKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuYnRuVHVuZXJDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHVuZXItY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZ2xvc3NhcnlEcmF3ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktZHJhd2VyJykhO1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKSE7XG4gICAgdGhpcy5idG5HbG9zc2FyeUNsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5yZW5kZXJHbG9zc2FyeUxpc3QoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLmV4cG9zZUdhbWVIYW5kbGUoKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlKCk7XG5cbiAgICAvLyBFbnN1cmUgZm9udHMgYXJlIGxvYWRlZCBiZWZvcmUgbWFpbiBsb29wIHRleHQgcmVuZGVycyBjbGVhbmx5XG4gICAgdm9pZCBkb2N1bWVudC5mb250cz8ucmVhZHkudGhlbigoKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLmxvb3AodGhpcy5sYXN0VHMpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkQXRsYXNQcm9ncmVzcz4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAobG9hZGVkICYmIEFycmF5LmlzQXJyYXkobG9hZGVkLnBsb3R0ZWRJZHMpICYmIGxvYWRlZC5wbG90dGVkSWRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5zYXZlZFByb2dyZXNzID0ge1xuICAgICAgICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAgICAgICAuLi5sb2FkZWQsXG4gICAgICAgICAgaGlnaGVzdE1pc3Npb246IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuaGlnaGVzdE1pc3Npb24pID8gbG9hZGVkLmhpZ2hlc3RNaXNzaW9uIDogMCxcbiAgICAgICAgICBzY29yZTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5zY29yZSkgPyBsb2FkZWQuc2NvcmUgOiAwLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmJ0bkNvbnRpbnVlLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWZsZXgnO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHN0b3JhZ2UgZXJyb3JzIGFuZCBydW4gY2xlYW5seSBmcm9tIGZyZXNoIHN0YXRlXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0U2F2ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwYXlsb2FkOiBTYXZlZEF0bGFzUHJvZ3Jlc3MgPSB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaGVzdE1pc3Npb246IHRoaXMuc3RhdGUubWlzc2lvbkluZGV4LFxuICAgICAgc2NvcmU6IHRoaXMuc3RhdGUuc2NvcmUsXG4gICAgICBwbG90dGVkSWRzOiBbLi4udGhpcy5zdGF0ZS5wbG90dGVkSWRzXSxcbiAgICAgIGR1c3RDbGVhcmVkOiB0aGlzLnN0YXRlLmR1c3RTdG9ybS5jbGVhcmVkLFxuICAgICAgb3JiaXRUcmFjZWQ6IHRoaXMuc3RhdGUub3JiaXQudHJhY2VkRnVsbE9yYml0LFxuICAgIH07XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHBheWxvYWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IGUucHJldmVudERlZmF1bHQoKSk7XG5cbiAgICAvLyBTdGFydCBmcmVzaCBzZXNzaW9uXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB2b2lkIGRlbGV0ZVN0YXRlKFNBVkVfS0VZKTtcbiAgICAgIHRoaXMuc3RhcnRGcmVzaEdhbWUodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBDb250aW51ZSBzYXZlZCBzZXNzaW9uXG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnJlc3VtZVNhdmVkR2FtZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gVmlldyBtb2RlIHN3aXRjaGluZ1xuICAgIHRoaXMudmlld0J1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG1vZGUgPSBidG4uZGF0YXNldC52aWV3IGFzIFZpZXdNb2RlO1xuICAgICAgICBpZiAoIW1vZGUpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnNldFZpZXdNb2RlKG1vZGUpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9zc2FyeSB0b2dnbGVcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudG9nZ2xlR2xvc3NhcnkodHJ1ZSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5HbG9zc2FyeUNsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudG9nZ2xlR2xvc3NhcnkoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgLy8gQXVkaW8gbXV0ZSB0b2dnbGVcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zdGF0ZS5tdXRlZCA9IG11dGVkO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQXVkaW86IE9mZicgOiAnQXVkaW86IE9uJztcbiAgICB9KTtcblxuICAgIC8vIE9wZW4gUmFkaW8gRnJlcXVlbmN5IFR1bmVyXG4gICAgdGhpcy5idG5PcGVuVHVuZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuVHVuZXIodHJ1ZSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5UdW5lckNsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlblR1bmVyKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIFJlcGxheSBjdXJyZW50IG1pc3Npb24gZ3VpZGVcbiAgICB0aGlzLmJ0blJlcGxheUd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGNvbnN0IG0gPSBNSVNTSU9OU1tNYXRoLm1pbih0aGlzLnN0YXRlLm1pc3Npb25JbmRleCwgTUlTU0lPTlMubGVuZ3RoIC0gMSldO1xuICAgICAgdGhpcy5zaG93V2l6YXJkKG0uaW50cm9XaXphcmQsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIFdpemFyZCBhY3Rpb25zXG4gICAgdGhpcy53aXpBY3Rpb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5oYW5kbGVXaXphcmRBZHZhbmNlKCk7XG4gICAgfSk7XG4gICAgdGhpcy53aXpTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xvc2VXaXphcmQoKTtcbiAgICAgIHRoaXMuc2hvd01pc3Npb25JbnRybygwKTtcbiAgICB9KTtcblxuICAgIC8vIFR1bmVyIGRpYWxzXG4gICAgdGhpcy5zbGlkZXJGcmVxLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5zZXRUdW5lclZhbHVlcyhwYXJzZUZsb2F0KHRoaXMuc2xpZGVyRnJlcS52YWx1ZSksIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmZpbHRlckdhaW4pO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyR2Fpbi5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2V0VHVuZXJWYWx1ZXModGhpcy5zdGF0ZS5kdXN0U3Rvcm0uZnJlcXVlbmN5TUh6LCBwYXJzZUZsb2F0KHRoaXMuc2xpZGVyR2Fpbi52YWx1ZSkpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZnJlcS1kb3duJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zZXRUdW5lclZhbHVlcyh0aGlzLnN0YXRlLmR1c3RTdG9ybS5mcmVxdWVuY3lNSHogLSAxLjIsIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmZpbHRlckdhaW4pO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZnJlcS11cCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2V0VHVuZXJWYWx1ZXModGhpcy5zdGF0ZS5kdXN0U3Rvcm0uZnJlcXVlbmN5TUh6ICsgMS4yLCB0aGlzLnN0YXRlLmR1c3RTdG9ybS5maWx0ZXJHYWluKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdhaW4tZG93bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2V0VHVuZXJWYWx1ZXModGhpcy5zdGF0ZS5kdXN0U3Rvcm0uZnJlcXVlbmN5TUh6LCB0aGlzLnN0YXRlLmR1c3RTdG9ybS5maWx0ZXJHYWluIC0gNCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYWluLXVwJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zZXRUdW5lclZhbHVlcyh0aGlzLnN0YXRlLmR1c3RTdG9ybS5mcmVxdWVuY3lNSHosIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmZpbHRlckdhaW4gKyA0KTtcbiAgICB9KTtcblxuICAgIC8vIEdhbGFjdGljIE9yYml0IHNjcnViYmVyXG4gICAgdGhpcy5idG5PcmJpdFBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zdGF0ZS5vcmJpdC5wbGF5aW5nID0gIXRoaXMuc3RhdGUub3JiaXQucGxheWluZztcbiAgICAgIHRoaXMuYnRuT3JiaXRQbGF5LnRleHRDb250ZW50ID0gdGhpcy5zdGF0ZS5vcmJpdC5wbGF5aW5nID8gJ1BhdXNlIE9yYml0JyA6ICdQbGF5IE9yYml0JztcbiAgICB9KTtcbiAgICB0aGlzLm9yYml0U2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5zZXRPcmJpdE15cihwYXJzZUZsb2F0KHRoaXMub3JiaXRTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIC8vIENhbnZhcyBwb2ludGVyIGludGVyYWN0aW9ucyAobW91c2UgKyB0b3VjaClcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgcHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgICBjb25zdCBweSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgICAgdGhpcy5yZW5kZXJlci5jdXJzb3JSZWFkb3V0ID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub0dhbGFjdGljKHB4LCBweSk7XG4gICAgICBjb25zdCBob3ZlcmVkID0gdGhpcy5yZW5kZXJlci5maW5kVGFyZ2V0QXRTY3JlZW4ocHgsIHB5LCB0aGlzLnN0YXRlLCBlLnBvaW50ZXJUeXBlID09PSAndG91Y2gnKTtcbiAgICAgIHRoaXMucmVuZGVyZXIuaG92ZXJlZFRhcmdldElkID0gaG92ZXJlZCA/IGhvdmVyZWQuaWQgOiBudWxsO1xuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gaG92ZXJlZCA/ICdwb2ludGVyJyA6ICdjcm9zc2hhaXInO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLnN0YXRlLmFjdGl2ZVdpemFyZCB8fCB0aGlzLnN0YXRlLnR1bmVyT3BlbikgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuXG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBweCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIGNvbnN0IHB5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmZpbmRUYXJnZXRBdFNjcmVlbihweCwgcHksIHRoaXMuc3RhdGUsIGUucG9pbnRlclR5cGUgPT09ICd0b3VjaCcpO1xuXG4gICAgICBpZiAoaGl0KSB7XG4gICAgICAgIHRoaXMuaGFuZGxlVGFyZ2V0Q2xpY2soaGl0KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBHaXZlIGhlbHBmdWwgZGlzdGFuY2UgZmVlZGJhY2sgd2hlbiB0YXBwaW5nIGVtcHR5IHNwYWNlXG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnJlbmRlcmVyLnNjcmVlblRvR2FsYWN0aWMocHgsIHB5KTtcbiAgICAgIGlmIChwb3MpIHtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5hZGRSaXBwbGUocG9zLnZpZXcsIHBvcy54THksIHBvcy55THksICcjMzhiZGY4Jyk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVJhZGFyUGluZygpO1xuICAgICAgICBpZiAocG9zLnZpZXcgPT09ICd0b3Bkb3duJykge1xuICAgICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKFxuICAgICAgICAgICAgYFJhZGFyIFBpbmc6ICR7TWF0aC5yb3VuZChwb3MuZGlzdEx5KS50b0xvY2FsZVN0cmluZygpfSBseSBmcm9tIFNnciBBKiBcdTIwMTQgdGFwIGEgcHVsc2luZyBiZWFjb24gdG8gbG9jayFgLFxuICAgICAgICAgICAgJ2luZm8nLFxuICAgICAgICAgICk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgYWx0ID0gTWF0aC5yb3VuZCgtcG9zLnlMeSk7XG4gICAgICAgICAgdGhpcy5zaG93RmVlZGJhY2soXG4gICAgICAgICAgICBgRWRnZS1PbiBQaW5nOiBBbHRpdHVkZSAke2FsdCA+PSAwID8gJysnIDogJyd9JHthbHQudG9Mb2NhbGVTdHJpbmcoKX0gbHkgXHUyMDE0IHRhcCBhIHB1bHNpbmcgRmVybWkgQnViYmxlIGJlYWNvbiFgLFxuICAgICAgICAgICAgJ2luZm8nLFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoRXNjYXBlIGNsb3NlcyBkcmF3ZXJzLCBTcGFjZSB0b2dnbGVzIG9yYml0LCBBcnJvd3MgdHVuZSByYWRpbylcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLmdsb3NzYXJ5T3BlbikgdGhpcy50b2dnbGVHbG9zc2FyeShmYWxzZSk7XG4gICAgICAgIGVsc2UgaWYgKHRoaXMuc3RhdGUudHVuZXJPcGVuKSB0aGlzLm9wZW5UdW5lcihmYWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUudHVuZXJPcGVuKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgICB0aGlzLnNldFR1bmVyVmFsdWVzKHRoaXMuc3RhdGUuZHVzdFN0b3JtLmZyZXF1ZW5jeU1IeiAtIDAuOCwgdGhpcy5zdGF0ZS5kdXN0U3Rvcm0uZmlsdGVyR2Fpbik7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICAgIHRoaXMuc2V0VHVuZXJWYWx1ZXModGhpcy5zdGF0ZS5kdXN0U3Rvcm0uZnJlcXVlbmN5TUh6ICsgMC44LCB0aGlzLnN0YXRlLmR1c3RTdG9ybS5maWx0ZXJHYWluKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnKSB7XG4gICAgICAgICAgdGhpcy5zZXRUdW5lclZhbHVlcyh0aGlzLnN0YXRlLmR1c3RTdG9ybS5mcmVxdWVuY3lNSHosIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmZpbHRlckdhaW4gKyAzKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicpIHtcbiAgICAgICAgICB0aGlzLnNldFR1bmVyVmFsdWVzKHRoaXMuc3RhdGUuZHVzdFN0b3JtLmZyZXF1ZW5jeU1IeiwgdGhpcy5zdGF0ZS5kdXN0U3Rvcm0uZmlsdGVyR2FpbiAtIDMpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRGcmVzaEdhbWUoc2hvd1R1dG9yaWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgcHJldlRpbWUgPSB0aGlzLnN0YXRlLnRpbWU7XG4gICAgY29uc3QgcHJldk11dGVkID0gdGhpcy5zdGF0ZS5tdXRlZDtcbiAgICB0aGlzLnN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gICAgdGhpcy5zdGF0ZS50aW1lID0gcHJldlRpbWU7XG4gICAgdGhpcy5zdGF0ZS5tdXRlZCA9IHByZXZNdXRlZDtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gdGhpcy5zdGF0ZS5tdXRlZCA/ICdBdWRpbzogT2ZmJyA6ICdBdWRpbzogT24nO1xuXG4gICAgdGhpcy5zZXR1cEF1dG9TYXZlKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgIGlmIChzaG93VHV0b3JpYWwpIHtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgdGhpcy5zaG93V2l6YXJkKFRVVE9SSUFMX1NURVBTWzBdLCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaG93TWlzc2lvbkludHJvKDApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVzdW1lU2F2ZWRHYW1lKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zYXZlZFByb2dyZXNzKSB7XG4gICAgICB0aGlzLnN0YXJ0RnJlc2hHYW1lKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnN0YXJ0RnJlc2hHYW1lKGZhbHNlKTtcbiAgICB0aGlzLmNsb3NlV2l6YXJkKCk7XG5cbiAgICB0aGlzLnN0YXRlLm1pc3Npb25JbmRleCA9IE1hdGgubWluKHRoaXMuc2F2ZWRQcm9ncmVzcy5oaWdoZXN0TWlzc2lvbiwgTUlTU0lPTlMubGVuZ3RoIC0gMSk7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IHRoaXMuc2F2ZWRQcm9ncmVzcy5zY29yZTtcbiAgICB0aGlzLnN0YXRlLnBsb3R0ZWRJZHMgPSBbLi4udGhpcy5zYXZlZFByb2dyZXNzLnBsb3R0ZWRJZHNdO1xuICAgIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmNsZWFyZWQgPSB0aGlzLnNhdmVkUHJvZ3Jlc3MuZHVzdENsZWFyZWQ7XG4gICAgdGhpcy5zdGF0ZS5kdXN0U3Rvcm0uYWN0aXZlID0gdGhpcy5zdGF0ZS5taXNzaW9uSW5kZXggPj0gMiAmJiAhdGhpcy5zdGF0ZS5kdXN0U3Rvcm0uY2xlYXJlZDtcbiAgICB0aGlzLnN0YXRlLm9yYml0LmVuYWJsZWQgPSB0aGlzLnN0YXRlLm1pc3Npb25JbmRleCA+PSAzO1xuICAgIHRoaXMuc3RhdGUub3JiaXQudHJhY2VkRnVsbE9yYml0ID0gdGhpcy5zYXZlZFByb2dyZXNzLm9yYml0VHJhY2VkO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnRhcmdldHNQbG90dGVkID0gdGhpcy5zdGF0ZS5wbG90dGVkSWRzLmxlbmd0aDtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5taXNzaW9uc0NvbXBsZXRlZCA9IHRoaXMuc3RhdGUubWlzc2lvbkluZGV4O1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zaG93RmVlZGJhY2soJ1dlbGNvbWUgYmFjaywgQ2FydG9ncmFwaGVyISBZb3VyIE1pbGt5IFdheSBBdGxhcyBoYXMgYmVlbiByZXN0b3JlZC4nLCAnaW5mbycpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cEF1dG9TYXZlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUpIHtcbiAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSgpO1xuICAgIH1cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgW1NBVkVfS0VZXToge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgaGlnaGVzdE1pc3Npb246IHRoaXMuc3RhdGUubWlzc2lvbkluZGV4LFxuICAgICAgICAgIHNjb3JlOiB0aGlzLnN0YXRlLnNjb3JlLFxuICAgICAgICAgIHBsb3R0ZWRJZHM6IFsuLi50aGlzLnN0YXRlLnBsb3R0ZWRJZHNdLFxuICAgICAgICAgIGR1c3RDbGVhcmVkOiB0aGlzLnN0YXRlLmR1c3RTdG9ybS5jbGVhcmVkLFxuICAgICAgICAgIG9yYml0VHJhY2VkOiB0aGlzLnN0YXRlLm9yYml0LnRyYWNlZEZ1bGxPcmJpdCxcbiAgICAgICAgfSBzYXRpc2ZpZXMgU2F2ZWRBdGxhc1Byb2dyZXNzLFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEwMDAwIH0sXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRWaWV3TW9kZShtb2RlOiBWaWV3TW9kZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUudmlld01vZGUgPSBtb2RlO1xuICAgIHRoaXMudmlld0J1dHRvbnMuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgYi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBiLmRhdGFzZXQudmlldyA9PT0gbW9kZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWRWaXNpYmlsaXR5KCk6IHZvaWQge1xuICAgIGNvbnN0IHNob3dIdWQgPVxuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gIT09ICd0aXRsZScgJiZcbiAgICAgICF0aGlzLnN0YXRlLmFjdGl2ZVdpemFyZCAmJlxuICAgICAgIXRoaXMuc3RhdGUudHVuZXJPcGVuO1xuICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dIdWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93V2l6YXJkKGNhcmQ6IFdpemFyZENhcmQsIGNhblNraXA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZVdpemFyZCA9IGNhcmQ7XG4gICAgdGhpcy53aXpCYWRnZS50ZXh0Q29udGVudCA9IGNhcmQuYmFkZ2U7XG4gICAgdGhpcy53aXpUaXRsZS50ZXh0Q29udGVudCA9IGNhcmQudGl0bGU7XG4gICAgdGhpcy53aXpCb2R5LnRleHRDb250ZW50ID0gY2FyZC5ib2R5O1xuICAgIHRoaXMud2l6UmVhbHdvcmxkLnRleHRDb250ZW50ID0gYFJlYWwtV29ybGQgQXN0cm9ub215OiAke2NhcmQucmVhbFdvcmxkTm90ZX1gO1xuICAgIHRoaXMud2l6QWN0aW9uLnRleHRDb250ZW50ID0gY2FyZC5hY3Rpb25MYWJlbDtcbiAgICB0aGlzLndpelNraXAuc3R5bGUuZGlzcGxheSA9IGNhblNraXAgPyAnaW5saW5lLWZsZXgnIDogJ25vbmUnO1xuXG4gICAgdGhpcy53aXpWb2NhYi5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHRlcm1JZCBvZiBjYXJkLmdsb3NzYXJ5SWRzKSB7XG4gICAgICBjb25zdCB0ZXJtID0gZ2V0R2xvc3NhcnlCeUlkKHRlcm1JZCk7XG4gICAgICBpZiAoIXRlcm0pIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY2hpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgY2hpcC5jbGFzc05hbWUgPSAndm9jYWItY2hpcCc7XG4gICAgICBjaGlwLnRleHRDb250ZW50ID0gYD8gJHt0ZXJtLnRlcm19YDtcbiAgICAgIGNoaXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMudG9nZ2xlR2xvc3NhcnkodHJ1ZSwgdGVybS5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMud2l6Vm9jYWIuYXBwZW5kQ2hpbGQoY2hpcCk7XG4gICAgfVxuXG4gICAgdGhpcy53aXphcmRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmNIdWRWaXNpYmlsaXR5KCk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlV2l6YXJkKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlV2l6YXJkID0gbnVsbDtcbiAgICB0aGlzLndpemFyZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3luY0h1ZFZpc2liaWxpdHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlV2l6YXJkQWR2YW5jZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgKz0gMTtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgICB0aGlzLnNob3dXaXphcmQoVFVUT1JJQUxfU1RFUFNbdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXBdLCB0cnVlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5jbG9zZVdpemFyZCgpO1xuICAgICAgdGhpcy5zaG93TWlzc2lvbkludHJvKDApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGN1cnJlbnRDYXJkID0gdGhpcy5zdGF0ZS5hY3RpdmVXaXphcmQ7XG4gICAgdGhpcy5jbG9zZVdpemFyZCgpO1xuXG4gICAgLy8gSWYgTWlzc2lvbiAzIGludHJvIGp1c3QgY2xvc2VkIGFuZCBkdXN0IGlzbid0IGNsZWFyZWQsIG9wZW4gUmFkaW8gVHVuZXIgZGlyZWN0bHlcbiAgICBpZiAoY3VycmVudENhcmQ/LmlkID09PSAnd2l6LW0zJyAmJiAhdGhpcy5zdGF0ZS5kdXN0U3Rvcm0uY2xlYXJlZCkge1xuICAgICAgdGhpcy5vcGVuVHVuZXIodHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93TWlzc2lvbkludHJvKG1pc3Npb25JZHg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSBNSVNTSU9OU1ttaXNzaW9uSWR4XTtcbiAgICBpZiAoIW1pc3Npb24pIHJldHVybjtcbiAgICB0aGlzLnNldFZpZXdNb2RlKG1pc3Npb24ucmVjb21tZW5kZWRWaWV3KTtcbiAgICBpZiAobWlzc2lvbi5yZXF1aXJlc1R1bmVyICYmICF0aGlzLnN0YXRlLmR1c3RTdG9ybS5jbGVhcmVkKSB7XG4gICAgICB0aGlzLnN0YXRlLmR1c3RTdG9ybS5hY3RpdmUgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAobWlzc2lvbi5yZXF1aXJlc09yYml0VHJhY2UpIHtcbiAgICAgIHRoaXMuc3RhdGUub3JiaXQuZW5hYmxlZCA9IHRydWU7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zaG93V2l6YXJkKG1pc3Npb24uaW50cm9XaXphcmQsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVGFyZ2V0Q2xpY2sodGFyZ2V0OiBUYXJnZXROb2RlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUucGxvdHRlZElkcy5pbmNsdWRlcyh0YXJnZXQuaWQpKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlSYWRhclBpbmcoKTtcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKGAke3RhcmdldC5uYW1lfTogJHt0YXJnZXQuZGlzY292ZXJlZEZhY3R9YCwgJ2luZm8nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGFyZ2V0LnJlcXVpcmVzRHVzdENsZWFyICYmIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmFjdGl2ZSAmJiAhdGhpcy5zdGF0ZS5kdXN0U3Rvcm0uY2xlYXJlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5TWlzcygpO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2soJ1RoaWNrIGNvc21pYyBkdXN0IGJsb2NrcyB0aGlzIGFybSEgT3BlbiB0aGUgMjEtY20gUmFkaW8gVHVuZXIgZmlyc3QuJywgJ3dhcm4nKTtcbiAgICAgIHRoaXMub3BlblR1bmVyKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucGxvdFRhcmdldCh0YXJnZXQpO1xuICB9XG5cbiAgcHVibGljIHBsb3RUYXJnZXQodGFyZ2V0OiBUYXJnZXROb2RlKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc3RhdGUucGxvdHRlZElkcy5pbmNsdWRlcyh0YXJnZXQuaWQpKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLnN0YXRlLnBsb3R0ZWRJZHMucHVzaCh0YXJnZXQuaWQpO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gMTUwO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnRhcmdldHNQbG90dGVkID0gdGhpcy5zdGF0ZS5wbG90dGVkSWRzLmxlbmd0aDtcbiAgICB0aGlzLnJlbmRlcmVyLmFkZFJpcHBsZSh0YXJnZXQudmlldywgdGFyZ2V0LnhMeSwgdGFyZ2V0LnlMeSwgdGFyZ2V0LmNvbG9yKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlUYXJnZXRMb2NrKCk7XG5cbiAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlKDE1KTtcbiAgICB9XG5cbiAgICB0aGlzLnNob3dGZWVkYmFjayhgXHUyNzEzIExvY2tlZDogJHt0YXJnZXQubmFtZX0gKCsxNTAgcHRzKSBcdTIwMTQgJHt0YXJnZXQuZGlzY292ZXJlZEZhY3R9YCwgJ3N1Y2Nlc3MnKTtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgdGhpcy5jaGVja01pc3Npb25Qcm9ncmVzcygpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrTWlzc2lvblByb2dyZXNzKCk6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSBNSVNTSU9OU1t0aGlzLnN0YXRlLm1pc3Npb25JbmRleF07XG4gICAgaWYgKCFtaXNzaW9uKSByZXR1cm47XG5cbiAgICBjb25zdCBhbGxUYXJnZXRzUGxvdHRlZCA9IG1pc3Npb24udGFyZ2V0SWRzLmV2ZXJ5KChpZCkgPT4gdGhpcy5zdGF0ZS5wbG90dGVkSWRzLmluY2x1ZGVzKGlkKSk7XG4gICAgY29uc3QgdHVuZXJEb25lID0gIW1pc3Npb24ucmVxdWlyZXNUdW5lciB8fCB0aGlzLnN0YXRlLmR1c3RTdG9ybS5jbGVhcmVkO1xuICAgIGNvbnN0IG9yYml0RG9uZSA9ICFtaXNzaW9uLnJlcXVpcmVzT3JiaXRUcmFjZSB8fCB0aGlzLnN0YXRlLm9yYml0LnRyYWNlZEZ1bGxPcmJpdDtcblxuICAgIGlmIChhbGxUYXJnZXRzUGxvdHRlZCAmJiB0dW5lckRvbmUgJiYgb3JiaXREb25lKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlNaXNzaW9uQ29tcGxldGUoKTtcbiAgICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gMzAwO1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIubWlzc2lvbnNDb21wbGV0ZWQgPSBNYXRoLm1heChcbiAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIubWlzc2lvbnNDb21wbGV0ZWQsXG4gICAgICAgIHRoaXMuc3RhdGUubWlzc2lvbkluZGV4ICsgMSxcbiAgICAgICk7XG5cbiAgICAgIGlmICh0aGlzLnN0YXRlLm1pc3Npb25JbmRleCA8IE1JU1NJT05TLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5taXNzaW9uSW5kZXggKz0gMTtcbiAgICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgICB0aGlzLnNob3dNaXNzaW9uSW50cm8odGhpcy5zdGF0ZS5taXNzaW9uSW5kZXgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnY29tcGxldGUnO1xuICAgICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICAgIHRoaXMuc2hvd1dpemFyZChcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3dpei1jb21wbGV0ZScsXG4gICAgICAgICAgICBiYWRnZTogJ0FUTEFTIENPTVBMRVRFIFx1MjAyMiBNQVNURVIgQ0FSVE9HUkFQSEVSJyxcbiAgICAgICAgICAgIHRpdGxlOiAnWW91IE1hcHBlZCB0aGUgTWlsa3kgV2F5IScsXG4gICAgICAgICAgICBib2R5OiBgSW5jcmVkaWJsZSB3b3JrISBGcm9tIGluc2lkZSB0aGUgT3Jpb24gU3B1ciAofjI2LDAwMCBseSBvdXQpLCB5b3UgYW5jaG9yZWQgU2dyIEEqICYgdGhlIENlbnRyYWwgQmFyLCBjaGFydGVkIG91ciBMb2NhbCBTdXBlcm5vdmEgQnViYmxlLCB0dW5lZCAyMS1jbSByYWRpbyB3YXZlcyB0aHJvdWdoIGEgY29zbWljIGR1c3Qgc3Rvcm0sIHJldmVhbGVkIHRoZSB0d2luIGdhbW1hLXJheSBGZXJtaSBCdWJibGVzLCBhbmQgdHJhY2VkIEVhcnRoJ3MgMjMwLW1pbGxpb24teWVhciBHYWxhY3RpYyBZZWFyIWAsXG4gICAgICAgICAgICByZWFsV29ybGROb3RlOiBgRmluYWwgU2NvcmU6ICR7dGhpcy5zdGF0ZS5zY29yZS50b0xvY2FsZVN0cmluZygpfSBwdHMuIFlvdSBjYW4ga2VlcCBleHBsb3JpbmcgYm90aCB2aWV3cywgdGhlIE9yYml0IFNjcnViYmVyLCBhbmQgdGhlIEdsb3NzYXJ5IGFueXRpbWUuYCxcbiAgICAgICAgICAgIGdsb3NzYXJ5SWRzOiBbJ3Nnci1hJywgJ29yaW9uLXNwdXInLCAnZmVybWktYnViYmxlcycsICdnYWxhY3RpYy15ZWFyJ10sXG4gICAgICAgICAgICBhY3Rpb25MYWJlbDogJ0NvbnRpbnVlIEZyZWUgRXhwbG9yZScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBmYWxzZSxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgb3BlblR1bmVyKG9wZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnR1bmVyT3BlbiA9IG9wZW47XG4gICAgdGhpcy50dW5lck1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFvcGVuKTtcbiAgICB0aGlzLnN5bmNIdWRWaXNpYmlsaXR5KCk7XG4gICAgaWYgKG9wZW4pIHtcbiAgICAgIHRoaXMuc2xpZGVyRnJlcS52YWx1ZSA9IFN0cmluZyh0aGlzLnN0YXRlLmR1c3RTdG9ybS5mcmVxdWVuY3lNSHopO1xuICAgICAgdGhpcy5zbGlkZXJHYWluLnZhbHVlID0gU3RyaW5nKHRoaXMuc3RhdGUuZHVzdFN0b3JtLmZpbHRlckdhaW4pO1xuICAgICAgdGhpcy51cGRhdGVUdW5lckxvY2soKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5zZXRUdW5lckF1ZGlvKGZhbHNlLCAwLCAwLjUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRUdW5lclZhbHVlcyhmcmVxTUh6OiBudW1iZXIsIGdhaW46IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGYgPSBNYXRoLm1heCgxMzgwLCBNYXRoLm1pbigxNDYwLCBNYXRoLnJvdW5kKGZyZXFNSHogKiAxMCkgLyAxMCkpO1xuICAgIGNvbnN0IGcgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoZ2FpbikpKTtcbiAgICB0aGlzLnN0YXRlLmR1c3RTdG9ybS5mcmVxdWVuY3lNSHogPSBmO1xuICAgIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmZpbHRlckdhaW4gPSBnO1xuICAgIHRoaXMuc2xpZGVyRnJlcS52YWx1ZSA9IFN0cmluZyhmKTtcbiAgICB0aGlzLnNsaWRlckdhaW4udmFsdWUgPSBTdHJpbmcoZyk7XG4gICAgdGhpcy51cGRhdGVUdW5lckxvY2soKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHVuZXJMb2NrKCk6IHZvaWQge1xuICAgIGNvbnN0IGRzID0gdGhpcy5zdGF0ZS5kdXN0U3Rvcm07XG4gICAgY29uc3QgZnJlcUVyciA9IE1hdGguYWJzKGRzLmZyZXF1ZW5jeU1IeiAtIGRzLnRhcmdldEZyZXFNSHopO1xuICAgIGNvbnN0IGdhaW5FcnIgPSBNYXRoLmFicyhkcy5maWx0ZXJHYWluIC0gZHMudGFyZ2V0R2Fpbik7XG5cbiAgICBjb25zdCBmcmVxU2NvcmUgPSBNYXRoLm1heCgwLCAxIC0gZnJlcUVyciAvIDE0KTtcbiAgICBjb25zdCBnYWluU2NvcmUgPSBNYXRoLm1heCgwLCAxIC0gZ2FpbkVyciAvIDQwKTtcbiAgICBkcy5sb2NrUXVhbGl0eSA9IE1hdGgucG93KGZyZXFTY29yZSwgMS4zKSAqIDAuNzIgKyBNYXRoLnBvdyhnYWluU2NvcmUsIDEuMSkgKiAwLjI4O1xuXG4gICAgdGhpcy50dW5lckZyZXFWYWwudGV4dENvbnRlbnQgPSBgJHtkcy5mcmVxdWVuY3lNSHoudG9GaXhlZCgxKX0gTUh6YDtcbiAgICB0aGlzLnR1bmVyR2FpblZhbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoZHMuZmlsdGVyR2Fpbil9JWA7XG4gICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChkcy5sb2NrUXVhbGl0eSAqIDEwMCk7XG4gICAgdGhpcy50dW5lckxvY2tQY3QudGV4dENvbnRlbnQgPSBgTE9DSzogJHtwY3R9JWA7XG4gICAgdGhpcy50dW5lckxvY2tGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuXG4gICAgaWYgKGRzLmxvY2tRdWFsaXR5ID49IDAuOTIpIHtcbiAgICAgIHRoaXMudHVuZXJTaWduYWxMYWJlbC50ZXh0Q29udGVudCA9ICdcdTI3MTMgMjEtQ00gSFlEUk9HRU4gTE9DS0VEIFx1MjAxNCBDTEVBUiBIVU0nO1xuICAgICAgdGhpcy50dW5lclNpZ25hbExhYmVsLnN0eWxlLmNvbG9yID0gJyMzNGQzOTknO1xuICAgIH0gZWxzZSBpZiAoZHMubG9ja1F1YWxpdHkgPj0gMC42NSkge1xuICAgICAgdGhpcy50dW5lclNpZ25hbExhYmVsLnRleHRDb250ZW50ID0gJ1NJR05BTCBDTEVBUklORyBcdTIwMTQgRklORS1UVU5FIERJQUwnO1xuICAgICAgdGhpcy50dW5lclNpZ25hbExhYmVsLnN0eWxlLmNvbG9yID0gJyMzOGJkZjgnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1bmVyU2lnbmFsTGFiZWwudGV4dENvbnRlbnQgPSAnU1RBVElDIElOVEVSRkVSRU5DRSBcdTIwMTQgVFVORSBUTyAxNDIwLjQgTUh6JztcbiAgICAgIHRoaXMudHVuZXJTaWduYWxMYWJlbC5zdHlsZS5jb2xvciA9ICcjZmJiZjI0JztcbiAgICB9XG5cbiAgICBjb25zdCBmcmVxUmF0aW8gPSAoZHMuZnJlcXVlbmN5TUh6IC0gMTM4MCkgLyA4MDtcbiAgICB0aGlzLmF1ZGlvLnNldFR1bmVyQXVkaW8odGhpcy5zdGF0ZS50dW5lck9wZW4gJiYgIWRzLmNsZWFyZWQsIGRzLmxvY2tRdWFsaXR5LCBmcmVxUmF0aW8pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdW5lclNjb3BlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGF0ZS50dW5lck9wZW4pIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLnR1bmVyU2NvcGVDdHg7XG4gICAgY29uc3QgdyA9IHRoaXMudHVuZXJTY29wZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy50dW5lclNjb3BlLmhlaWdodDtcbiAgICBjb25zdCBxID0gdGhpcy5zdGF0ZS5kdXN0U3Rvcm0ubG9ja1F1YWxpdHk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyMwMjA4MTQnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBvc2NpbGxvc2NvcGUgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIGggKiAwLjUpO1xuICAgIGN0eC5saW5lVG8odywgaCAqIDAuNSk7XG4gICAgZm9yIChsZXQgeCA9IDQ0OyB4IDwgdzsgeCArPSA0NCkge1xuICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgaCk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFdhdmVmb3JtIG1vcnBocyBmcm9tIGphZ2dlZCBub2lzeSBzdGF0aWMgdG8gcHVyZSBnbG93aW5nIGN5YW4tbWludCBzaW5lIHdhdmVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBxID49IDAuOTIgPyAnIzM0ZDM5OScgOiBxID49IDAuNjUgPyAnIzM4YmRmOCcgOiAnI2ZiYmYyNCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3Qgbm9pc2VBbXAgPSAoMSAtIHEpICogMzQ7XG4gICAgY29uc3Qgc2lnbmFsQW1wID0gMTAgKyBxICogMjQ7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdzsgeCArPSAzKSB7XG4gICAgICBjb25zdCB0ID0geCAvIHc7XG4gICAgICBjb25zdCBjbGVhbldhdmUgPSBNYXRoLnNpbih0ICogTWF0aC5QSSAqIDEwICsgdGhpcy5zdGF0ZS50aW1lICogNy41KSAqIHNpZ25hbEFtcDtcbiAgICAgIGNvbnN0IGppdHRlciA9XG4gICAgICAgIChNYXRoLnNpbih4ICogMS45ICsgdGhpcy5zdGF0ZS50aW1lICogNDMpICogMC42ICtcbiAgICAgICAgICBNYXRoLmNvcyh4ICogMy43IC0gdGhpcy5zdGF0ZS50aW1lICogNjEpICogMC40KSAqXG4gICAgICAgIG5vaXNlQW1wO1xuICAgICAgY29uc3QgeSA9IGggKiAwLjUgKyBjbGVhbldhdmUgKyBqaXR0ZXI7XG4gICAgICBpZiAoeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgcHVibGljIHNldE9yYml0TXlyKG15cjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEdBTEFDVElDX1lFQVJfTVlSLCBNYXRoLnJvdW5kKG15cikpKTtcbiAgICB0aGlzLnN0YXRlLm9yYml0Lm15ciA9IGNsYW1wZWQ7XG4gICAgdGhpcy5zdGF0ZS5vcmJpdC5tYXhUcmFjZWRNeXIgPSBNYXRoLm1heCh0aGlzLnN0YXRlLm9yYml0Lm1heFRyYWNlZE15ciwgY2xhbXBlZCk7XG4gICAgdGhpcy5vcmJpdFNsaWRlci52YWx1ZSA9IFN0cmluZyhjbGFtcGVkKTtcbiAgICB0aGlzLm9yYml0TXlyUmVhZG91dC50ZXh0Q29udGVudCA9IGAke2NsYW1wZWR9IC8gJHtHQUxBQ1RJQ19ZRUFSX01ZUn0gTXlyYDtcblxuICAgIGxldCBuZWFyZXN0ID0gT1JCSVRfTUlMRVNUT05FU1swXTtcbiAgICBsZXQgYmVzdERpZmYgPSBJbmZpbml0eTtcbiAgICBmb3IgKGNvbnN0IG0gb2YgT1JCSVRfTUlMRVNUT05FUykge1xuICAgICAgY29uc3QgZGlmZiA9IE1hdGguYWJzKG0ubXlyIC0gY2xhbXBlZCk7XG4gICAgICBpZiAoZGlmZiA8IGJlc3REaWZmKSB7XG4gICAgICAgIGJlc3REaWZmID0gZGlmZjtcbiAgICAgICAgbmVhcmVzdCA9IG07XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMub3JiaXRFcmFMYWJlbC50ZXh0Q29udGVudCA9IGAke25lYXJlc3QubGFiZWx9IFx1MjAxNCAke25lYXJlc3QuZGV0YWlsfWA7XG5cbiAgICBpZiAoIXRoaXMuc3RhdGUub3JiaXQudHJhY2VkRnVsbE9yYml0ICYmIHRoaXMuc3RhdGUub3JiaXQubWF4VHJhY2VkTXlyID49IDIxNSkge1xuICAgICAgdGhpcy5zdGF0ZS5vcmJpdC50cmFjZWRGdWxsT3JiaXQgPSB0cnVlO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2soJ1x1MjcxMyBPbmUgZnVsbCAyMzAtTWlsbGlvbi1ZZWFyIEdhbGFjdGljIFllYXIgdHJhY2VkIGFyb3VuZCBTZ3IgQSohJywgJ3N1Y2Nlc3MnKTtcbiAgICAgIHRoaXMuY2hlY2tNaXNzaW9uUHJvZ3Jlc3MoKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVHbG9zc2FyeShvcGVuOiBib29sZWFuLCBoaWdobGlnaHRJZD86IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuZ2xvc3NhcnlPcGVuID0gb3BlbjtcbiAgICB0aGlzLnN0YXRlLmhpZ2hsaWdodGVkVGVybUlkID0gaGlnaGxpZ2h0SWQgfHwgbnVsbDtcbiAgICB0aGlzLmdsb3NzYXJ5RHJhd2VyLmNsYXNzTGlzdC50b2dnbGUoJ29wZW4nLCBvcGVuKTtcblxuICAgIGNvbnN0IGl0ZW1zID0gdGhpcy5nbG9zc2FyeUxpc3QucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5nbG9zc2FyeS1pdGVtJyk7XG4gICAgaXRlbXMuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IG1hdGNoID0gZWwuZGF0YXNldC50ZXJtSWQgPT09IGhpZ2hsaWdodElkO1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlnaGxpZ2h0ZWQnLCBtYXRjaCk7XG4gICAgICBpZiAobWF0Y2gpIHtcbiAgICAgICAgZWwuc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290aCcsIGJsb2NrOiAnY2VudGVyJyB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyR2xvc3NhcnlMaXN0KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBHTE9TU0FSWV9URVJNUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBjYXJkLmRhdGFzZXQudGVybUlkID0gaXRlbS5pZDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbS1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtpdGVtLnRlcm19PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktY2F0XCI+JHtpdGVtLmNhdGVnb3J5fTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtpdGVtLnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktYW5hbG9neVwiPjxzdHJvbmc+RXZlcnlkYXkgQW5hbG9neTo8L3N0cm9uZz4gJHtpdGVtLmV2ZXJ5ZGF5QW5hbG9neX08L3A+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktdG9vbFwiPjxzdHJvbmc+UmVhbC1Xb3JsZCBUb29sOjwvc3Ryb25nPiAke2l0ZW0ucmVhbFdvcmxkVG9vbH08L3A+XG4gICAgICBgO1xuICAgICAgdGhpcy5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93RmVlZGJhY2sodGV4dDogc3RyaW5nLCBraW5kOiAnaW5mbycgfCAnc3VjY2VzcycgfCAnd2FybicpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmZlZWRiYWNrVGV4dCA9IHRleHQ7XG4gICAgdGhpcy5zdGF0ZS5mZWVkYmFja0tpbmQgPSBraW5kO1xuICAgIHRoaXMuc3RhdGUuZmVlZGJhY2tUaW1lciA9IDQuNjtcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc05hbWUgPSBgdmlzaWJsZSAke2tpbmR9YDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSBNSVNTSU9OU1tNYXRoLm1pbih0aGlzLnN0YXRlLm1pc3Npb25JbmRleCwgTUlTU0lPTlMubGVuZ3RoIC0gMSldO1xuICAgIHRoaXMuaHVkTWlzc2lvbkNvZGUudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdjb21wbGV0ZScgPyAnQVRMQVMgQ09NUExFVEUnIDogbWlzc2lvbi5jb2RlO1xuICAgIHRoaXMuaHVkTWlzc2lvblRpdGxlLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID09PSAnY29tcGxldGUnID8gJ0ZyZWUgRXhwbG9yZSBNb2RlJyA6IG1pc3Npb24udGl0bGU7XG4gICAgdGhpcy5odWRQcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke3RoaXMuc3RhdGUucGxvdHRlZElkcy5sZW5ndGh9LyR7VEFSR0VUX05PREVTLmxlbmd0aH0gTWFwcGVkYDtcblxuICAgIC8vIFNob3cgUmFkaW8gVHVuZXIgYnV0dG9uIGR1cmluZyBNaXNzaW9uIDMgdW50aWwgY2xlYXJlZFxuICAgIGNvbnN0IG5lZWRzVHVuZXIgPVxuICAgICAgdGhpcy5zdGF0ZS5taXNzaW9uSW5kZXggPT09IDIgJiYgdGhpcy5zdGF0ZS5kdXN0U3Rvcm0uYWN0aXZlICYmICF0aGlzLnN0YXRlLmR1c3RTdG9ybS5jbGVhcmVkO1xuICAgIHRoaXMuYnRuT3BlblR1bmVyLnN0eWxlLmRpc3BsYXkgPSBuZWVkc1R1bmVyID8gJ2lubGluZS1mbGV4JyA6ICdub25lJztcblxuICAgIC8vIFNob3cgT3JiaXQgU2NydWJiZXIgb25jZSB1bmxvY2tlZCBpbiBNaXNzaW9uIDRcbiAgICB0aGlzLm9yYml0QmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF0aGlzLnN0YXRlLm9yYml0LmVuYWJsZWQpO1xuXG4gICAgLy8gTmV4dCBvYmplY3RpdmUgZ3VpZGFuY2VcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdjb21wbGV0ZScpIHtcbiAgICAgIHRoaXMuaHVkT2JqTGFiZWwudGV4dENvbnRlbnQgPSAnRlJFRSBFWFBMT1JFJztcbiAgICAgIHRoaXMuaHVkT2JqVGV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgICdBbGwgOSBnYWxhY3RpYyBzdHJ1Y3R1cmVzIGNoYXJ0ZWQhIFNjcnViIHRoZSAyMzAtTXlyIG9yYml0IG9yIHRhcCBhbnkgbWFya2VyIHRvIHJldmlzaXQgZmFjdHMuJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAobmVlZHNUdW5lcikge1xuICAgICAgdGhpcy5odWRPYmpMYWJlbC50ZXh0Q29udGVudCA9ICdDT1NNSUMgRFVTVCBTVE9STSc7XG4gICAgICB0aGlzLmh1ZE9ialRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnT3BlbiB0aGUgMjEtY20gUmFkaW8gVHVuZXIgYW5kIGxvY2sgb250byAxNDIwLjQgTUh6IHRvIGNsZWFyIHN0YXRpYyBpbnRlcmZlcmVuY2UuJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBuZXh0VGFyZ2V0SWQgPSBtaXNzaW9uLnRhcmdldElkcy5maW5kKChpZCkgPT4gIXRoaXMuc3RhdGUucGxvdHRlZElkcy5pbmNsdWRlcyhpZCkpO1xuICAgIGlmIChuZXh0VGFyZ2V0SWQpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IGdldFRhcmdldEJ5SWQobmV4dFRhcmdldElkKTtcbiAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgdGhpcy5odWRPYmpMYWJlbC50ZXh0Q29udGVudCA9IGBORVhUIFRBUkdFVCAoJHt0YXJnZXQudmlldyA9PT0gJ2VkZ2VvbicgPyAnRURHRS1PTiBWSUVXJyA6ICdUT1AtRE9XTiBSQURBUid9KWA7XG4gICAgICAgIHRoaXMuaHVkT2JqVGV4dC50ZXh0Q29udGVudCA9IHRhcmdldC5oaW50O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKG1pc3Npb24ucmVxdWlyZXNPcmJpdFRyYWNlICYmICF0aGlzLnN0YXRlLm9yYml0LnRyYWNlZEZ1bGxPcmJpdCkge1xuICAgICAgdGhpcy5odWRPYmpMYWJlbC50ZXh0Q29udGVudCA9ICdHQUxBQ1RJQyBZRUFSIExBQic7XG4gICAgICB0aGlzLmh1ZE9ialRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnUHJlc3MgUGxheSBPcmJpdCBvciBkcmFnIHRoZSAyMzAtTXlyIHNsaWRlciB0byB0cmFjZSBvbmUgZnVsbCBvcmJpdCBvZiBFYXJ0aCBhcm91bmQgU2dyIEEqISc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4xKTtcbiAgICB0aGlzLnN0YXRlLnRpbWUgKz0gc2FmZUR0O1xuICAgIHRoaXMuc3RhdGUucmFkYXJBbmdsZSA9ICh0aGlzLnN0YXRlLnJhZGFyQW5nbGUgKyBzYWZlRHQgKiAwLjUyKSAlIChNYXRoLlBJICogMik7XG5cbiAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZShzYWZlRHQpO1xuXG4gICAgLy8gRmVlZGJhY2sgdG9hc3QgdGltZXJcbiAgICBpZiAodGhpcy5zdGF0ZS5mZWVkYmFja1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5zdGF0ZS5mZWVkYmFja1RpbWVyIC09IHNhZmVEdDtcbiAgICAgIGlmICh0aGlzLnN0YXRlLmZlZWRiYWNrVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJhZGlvIHR1bmVyIGxvY2staG9sZCBwcm9ncmVzc2lvblxuICAgIGlmICh0aGlzLnN0YXRlLnR1bmVyT3BlbiAmJiB0aGlzLnN0YXRlLmR1c3RTdG9ybS5hY3RpdmUgJiYgIXRoaXMuc3RhdGUuZHVzdFN0b3JtLmNsZWFyZWQpIHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLmR1c3RTdG9ybS5sb2NrUXVhbGl0eSA+PSAwLjkyKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmxvY2tIb2xkU2VjICs9IHNhZmVEdDtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuZHVzdFN0b3JtLmxvY2tIb2xkU2VjID49IDAuNjUpIHtcbiAgICAgICAgICB0aGlzLnN0YXRlLmR1c3RTdG9ybS5jbGVhcmVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnN0YXRlLmR1c3RTdG9ybS5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnN0YXRlLnNjb3JlICs9IDI1MDtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnNldFR1bmVyQXVkaW8oZmFsc2UsIDEsIDAuNSk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5RHVzdENsZWFyZWQoKTtcbiAgICAgICAgICB0aGlzLm9wZW5UdW5lcihmYWxzZSk7XG4gICAgICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKFxuICAgICAgICAgICAgJ1x1MjcxMyAyMS1jbSBTaWduYWwgTG9ja2VkISBEdXN0IHN0b3JtIHBpZXJjZWRcdTIwMTRTY3V0dW0tQ2VudGF1cnVzICYgT3V0ZXIgQXJtIHJldmVhbGVkIScsXG4gICAgICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgICAgKTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXRlLmR1c3RTdG9ybS5sb2NrSG9sZFNlYyA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZHVzdFN0b3JtLmxvY2tIb2xkU2VjIC0gc2FmZUR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyVHVuZXJTY29wZSgpO1xuICAgIH1cblxuICAgIC8vIE9yYml0IHBsYXliYWNrIGFuaW1hdGlvblxuICAgIGlmICh0aGlzLnN0YXRlLm9yYml0LmVuYWJsZWQgJiYgdGhpcy5zdGF0ZS5vcmJpdC5wbGF5aW5nKSB7XG4gICAgICBjb25zdCBuZXh0TXlyID0gKHRoaXMuc3RhdGUub3JiaXQubXlyICsgc2FmZUR0ICogMzIpICUgKEdBTEFDVElDX1lFQVJfTVlSICsgMSk7XG4gICAgICB0aGlzLnNldE9yYml0TXlyKG5leHRNeXIpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKHRzOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9ICh0cyAtIHRoaXMubGFzdFRzKSAvIDEwMDA7XG4gICAgdGhpcy5sYXN0VHMgPSB0cztcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgIH1cbiAgICB0aGlzLnJhZklkID0gd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgZXhwb3NlR2FtZUhhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBhcHAgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIGFwcC5zdGF0ZTtcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNldFZpZXdNb2RlOiAobW9kZTogVmlld01vZGUpID0+IHtcbiAgICAgICAgdGhpcy5zZXRWaWV3TW9kZShtb2RlKTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gICAgICB9LFxuICAgICAgcGxvdFRhcmdldEJ5SWQ6IChpZDogc3RyaW5nKSA9PiB7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IGdldFRhcmdldEJ5SWQoaWQpO1xuICAgICAgICBpZiAoIXRhcmdldCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICByZXR1cm4gdGhpcy5wbG90VGFyZ2V0KHRhcmdldCk7XG4gICAgICB9LFxuICAgICAgdHVuZVJhZGlvOiAoZnJlcU1IejogbnVtYmVyLCBnYWluOiBudW1iZXIpID0+IHtcbiAgICAgICAgdGhpcy5vcGVuVHVuZXIodHJ1ZSk7XG4gICAgICAgIHRoaXMuc2V0VHVuZXJWYWx1ZXMoZnJlcU1IeiwgZ2Fpbik7XG4gICAgICB9LFxuICAgICAgc2V0T3JiaXRNeXI6IChteXI6IG51bWJlcikgPT4ge1xuICAgICAgICB0aGlzLnN0YXRlLm9yYml0LmVuYWJsZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNldE9yYml0TXlyKG15cik7XG4gICAgICB9LFxuICAgICAgc3RhcnRNaXNzaW9uUGxheTogKCkgPT4ge1xuICAgICAgICB0aGlzLnN0YXJ0RnJlc2hHYW1lKGZhbHNlKTtcbiAgICAgICAgdGhpcy5jbG9zZVdpemFyZCgpO1xuICAgICAgfSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB9XG59XG5cbm5ldyBNaWxreVdheUF0bGFzQXBwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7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QSxRQUNQLE1BQU07QUFBQSxRQUNOLGVBQWU7QUFBQSxRQUNmLGFBQWEsQ0FBQyxpQkFBaUIsZUFBZTtBQUFBLFFBQzlDLGFBQWE7QUFBQSxNQUNmO0FBQUEsTUFDQSxnQkFBZ0I7QUFBQSxJQUNsQjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGlCQUFpQztBQUFBLElBQzVDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixpQkFBaUI7QUFBQSxNQUNqQixpQkFBaUI7QUFBQSxNQUNqQixlQUFlO0FBQUEsSUFDakI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixpQkFBaUI7QUFBQSxNQUNqQixpQkFBaUI7QUFBQSxNQUNqQixlQUFlO0FBQUEsSUFDakI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixpQkFBaUI7QUFBQSxNQUNqQixpQkFBaUI7QUFBQSxNQUNqQixlQUFlO0FBQUEsSUFDakI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixpQkFBaUI7QUFBQSxNQUNqQixpQkFBaUI7QUFBQSxNQUNqQixlQUFlO0FBQUEsSUFDakI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixpQkFBaUI7QUFBQSxNQUNqQixpQkFBaUI7QUFBQSxNQUNqQixlQUFlO0FBQUEsSUFDakI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixpQkFBaUI7QUFBQSxNQUNqQixpQkFBaUI7QUFBQSxNQUNqQixlQUFlO0FBQUEsSUFDakI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FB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
