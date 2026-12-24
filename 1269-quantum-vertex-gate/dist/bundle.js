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

  // src/audio/sound.ts
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    humOsc = null;
    humGain = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "qvg_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_quantum.mp3",
        chime: "assets/audio/sfx_chime.wav",
        place: "assets/audio/sfx_place.wav",
        switch: "assets/audio/sfx_switch.wav",
        pauseAlert: "assets/audio/sfx_pause_alert.wav",
        stageClear: "assets/audio/sfx_stage_clear.wav",
        click: "assets/audio/sfx_click.wav",
        eject: "assets/audio/sfx_eject.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.35, fadeMs: 900 });
      }
      this.ensureConveyorHum();
    }
    ensureConveyorHum() {
      const ctx = this.audio.context;
      const sfxBus = this.audio.sfxGain;
      if (!ctx || !sfxBus || this.humOsc) return;
      try {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = 68;
        filter.type = "lowpass";
        filter.frequency.value = 140;
        gain.gain.value = 0;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxBus);
        osc.start();
        this.humOsc = osc;
        this.humGain = gain;
      } catch {
      }
    }
    setConveyorHum(active) {
      if (!this.humGain || !this.audio.context) return;
      const target = active && !this.audio.isMuted() ? 0.022 : 0;
      this.humGain.gain.setTargetAtTime(target, this.audio.context.currentTime, 0.12);
    }
    playChime() {
      this.audio.playSfx("chime", { volume: 0.85, rate: 1, jitter: 0.03 });
    }
    playPlace() {
      this.audio.playSfx("place", { volume: 0.7, rate: 1, jitter: 0.06 });
    }
    playSwitch() {
      this.audio.playSfx("switch", { volume: 0.6, rate: 1, jitter: 0.04 });
    }
    playPauseAlert() {
      this.audio.playSfx("pauseAlert", { volume: 0.78, rate: 1 });
    }
    playStageClear() {
      this.audio.playSfx("stageClear", { volume: 0.85 });
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.5 });
    }
    playEject() {
      this.audio.playSfx("eject", { volume: 0.6 });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (muted) this.setConveyorHum(false);
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/data/particles.ts
  var PARTICLES = {
    // === QUARKS (6 Fundamental Fields — Warm Amber / Coral) ===
    u: {
      id: "u",
      symbol: "u",
      name: "Up Quark",
      family: "quark",
      chargeThirds: 2,
      chargeLabel: "+2/3",
      leptonNumber: 0,
      hasColor: true,
      massLabel: "2.2 MeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 0, col: 0 },
      summary: "Lightest positively charged quark. Two Up quarks and one Down quark build every Proton.",
      realWorld: "Makes up the majority of the positive charge in every atom of your body and the Sun.",
      unlockStage: 1
    },
    d: {
      id: "d",
      symbol: "d",
      name: "Down Quark",
      family: "quark",
      chargeThirds: -1,
      chargeLabel: "-1/3",
      leptonNumber: 0,
      hasColor: true,
      massLabel: "4.7 MeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 1, col: 0 },
      summary: "Light negatively charged quark. Two Down quarks and one Up quark form a neutral Neutron.",
      realWorld: "Inside radioactive nuclei, a Down quark can flip into an Up quark during beta decay!",
      unlockStage: 1
    },
    c: {
      id: "c",
      symbol: "c",
      name: "Charm Quark",
      family: "quark",
      chargeThirds: 2,
      chargeLabel: "+2/3",
      leptonNumber: 0,
      hasColor: true,
      massLabel: "1.28 GeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 0, col: 1 },
      summary: "A heavier 2nd-generation cousin of the Up quark with the same +2/3 electric charge.",
      realWorld: "Created in high-energy particle colliders and cosmic-ray showers in Earth\u2019s upper atmosphere.",
      unlockStage: 5
    },
    s: {
      id: "s",
      symbol: "s",
      name: "Strange Quark",
      family: "quark",
      chargeThirds: -1,
      chargeLabel: "-1/3",
      leptonNumber: 0,
      hasColor: true,
      massLabel: "96 MeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 1, col: 1 },
      summary: "A heavier 2nd-generation cousin of the Down quark with -1/3 electric charge.",
      realWorld: "Physicists study strange quarks inside ultra-dense neutron star cores and collider detectors.",
      unlockStage: 5
    },
    t: {
      id: "t",
      symbol: "t",
      name: "Top Quark",
      family: "quark",
      chargeThirds: 2,
      chargeLabel: "+2/3",
      leptonNumber: 0,
      hasColor: true,
      massLabel: "173 GeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 0, col: 2 },
      summary: "The heaviest known elementary particle\u2014almost as heavy as an entire Gold atom!",
      realWorld: "Couples most strongly to the Higgs field, making it the key probe for understanding inertia.",
      unlockStage: 6
    },
    b: {
      id: "b",
      symbol: "b",
      name: "Bottom Quark",
      family: "quark",
      chargeThirds: -1,
      chargeLabel: "-1/3",
      leptonNumber: 0,
      hasColor: true,
      massLabel: "4.18 GeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 1, col: 2 },
      summary: "Heavy 3rd-generation quark with -1/3 charge that helps scientists study matter vs. antimatter.",
      realWorld: "Used at particle labs to understand why the early universe kept matter instead of vanishing.",
      unlockStage: 6
    },
    // === LEPTONS (6 Fundamental Fields — Cool Cyan / Teal) ===
    "e-": {
      id: "e-",
      symbol: "e\u207B",
      name: "Electron",
      family: "lepton",
      chargeThirds: -3,
      chargeLabel: "-1",
      leptonNumber: 1,
      hasColor: false,
      massLabel: "0.511 MeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 2, col: 0 },
      summary: "Light, negatively charged lepton that orbits atomic nuclei and carries electric currents.",
      realWorld: "Powers all chemistry, smartphones, computers, and the chemical bonds holding molecules together.",
      unlockStage: 3
    },
    ve: {
      id: "ve",
      symbol: "\u03BD\u2091",
      name: "Electron Neutrino",
      family: "lepton",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: 1,
      hasColor: false,
      massLabel: "< 1 eV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 3, col: 0 },
      summary: 'A tiny, neutral "ghost particle" that rarely bumps into matter and carries Lepton Number +1.',
      realWorld: "Trillions of solar neutrinos pass cleanly through your hand every single second!",
      unlockStage: 4
    },
    "mu-": {
      id: "mu-",
      symbol: "\u03BC\u207B",
      name: "Muon",
      family: "lepton",
      chargeThirds: -3,
      chargeLabel: "-1",
      leptonNumber: 1,
      hasColor: false,
      massLabel: "105.7 MeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 2, col: 1 },
      summary: "A heavy cousin of the electron (~200x heavier) that decays in two millionths of a second.",
      realWorld: "Cosmic-ray muons are used to X-ray volcanoes and discover hidden chambers inside pyramids!",
      unlockStage: 5
    },
    vmu: {
      id: "vmu",
      symbol: "\u03BD_\u03BC",
      name: "Muon Neutrino",
      family: "lepton",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: 1,
      hasColor: false,
      massLabel: "< 0.17 MeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 3, col: 1 },
      summary: "Neutral partner to the Muon, balancing lepton number in weak-force interactions.",
      realWorld: "Studied in deep underground neutrino telescopes to track distant supernovae.",
      unlockStage: 5
    },
    "tau-": {
      id: "tau-",
      symbol: "\u03C4\u207B",
      name: "Tau",
      family: "lepton",
      chargeThirds: -3,
      chargeLabel: "-1",
      leptonNumber: 1,
      hasColor: false,
      massLabel: "1.78 GeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 2, col: 2 },
      summary: "The heaviest lepton\u2014almost twice as heavy as a Proton\u2014with electric charge -1.",
      realWorld: "Helps physicists test whether all three lepton generations behave identically under forces.",
      unlockStage: 6
    },
    vtau: {
      id: "vtau",
      symbol: "\u03BD_\u03C4",
      name: "Tau Neutrino",
      family: "lepton",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: 1,
      hasColor: false,
      massLabel: "< 18 MeV/c\xB2",
      spinLabel: "1/2",
      tablePos: { row: 3, col: 2 },
      summary: "Neutral partner to the Tau lepton, completing the 3rd generation of matter.",
      realWorld: "Detected by observing ultra-high-energy cosmic neutrinos hitting Antarctic ice.",
      unlockStage: 6
    },
    // === FORCE-CARRYING BOSONS (4 Fundamental Fields — Violet / Gold) ===
    g: {
      id: "g",
      symbol: "g",
      name: "Gluon",
      family: "boson",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: 0,
      hasColor: false,
      massLabel: "0 (Massless)",
      spinLabel: "1",
      tablePos: { row: 0, col: 3 },
      summary: 'Carrier of the Strong Nuclear Force. It "glues" Red, Green, and Blue quarks inside protons and neutrons.',
      realWorld: "Over 98% of the mass of ordinary matter actually comes from gluon binding energy!",
      unlockStage: 1
    },
    gamma: {
      id: "gamma",
      symbol: "\u03B3",
      name: "Photon",
      family: "boson",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: 0,
      hasColor: false,
      massLabel: "0 (Massless)",
      spinLabel: "1",
      tablePos: { row: 1, col: 3 },
      summary: "Carrier of the Electromagnetic Force. Binds electrons to nuclei and travels as light.",
      realWorld: "Everything you see\u2014sunlight, Wi-Fi signals, rainbows, and X-rays\u2014is made of photons.",
      unlockStage: 3
    },
    "Z0": {
      id: "Z0",
      symbol: "Z\u2070",
      name: "Z Boson",
      family: "boson",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: 0,
      hasColor: false,
      massLabel: "91.2 GeV/c\xB2",
      spinLabel: "1",
      tablePos: { row: 2, col: 3 },
      summary: "Neutral carrier of the Weak Nuclear Force. Lets particles scatter without swapping charge.",
      realWorld: "Allows neutrinos from the Sun to gently nudge electrons inside underground detectors.",
      unlockStage: 5
    },
    "W-": {
      id: "W-",
      symbol: "W\u207B",
      name: "W Boson",
      family: "boson",
      chargeThirds: -3,
      chargeLabel: "-1",
      leptonNumber: 0,
      hasColor: false,
      massLabel: "80.4 GeV/c\xB2",
      spinLabel: "1",
      tablePos: { row: 3, col: 3 },
      summary: "Charged carrier of the Weak Nuclear Force. Changes quark flavors during radioactive beta decay.",
      realWorld: "Drives nuclear fusion in the Sun and powers Carbon-14 dating and medical PET scanners.",
      unlockStage: 4
    },
    // === HIGGS FIELD (17th Fundamental Field — Luminous White / Gold) ===
    "H0": {
      id: "H0",
      symbol: "H\u2070",
      name: "Higgs Boson",
      family: "higgs",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: 0,
      hasColor: false,
      massLabel: "125 GeV/c\xB2",
      spinLabel: "0",
      tablePos: { row: 0, col: 4 },
      summary: "Ripple in the invisible Higgs Field filling all of space, giving elementary particles their mass (inertia).",
      realWorld: "Without the Higgs field, electrons would zip away at light speed and no atoms could ever form!",
      unlockStage: 6
    },
    // === ANTIPARTICLES & COMPOSITES FOR VERTEX PUZZLES ===
    ve_bar: {
      id: "ve_bar",
      symbol: "\u03BD\u0304\u2091",
      name: "Antineutrino",
      family: "lepton",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: -1,
      hasColor: false,
      massLabel: "< 1 eV/c\xB2",
      spinLabel: "1/2",
      summary: "Antimatter twin of the electron neutrino. Carries Lepton Number -1 to balance an electron (+1).",
      realWorld: "Emitted during beta decay in bananas, nuclear reactors, and Carbon-14 dating samples.",
      unlockStage: 4
    },
    t_bar: {
      id: "t_bar",
      symbol: "t\u0304",
      name: "Antitop Quark",
      family: "quark",
      chargeThirds: -2,
      chargeLabel: "-2/3",
      leptonNumber: 0,
      hasColor: true,
      massLabel: "173 GeV/c\xB2",
      spinLabel: "1/2",
      summary: "Antimatter twin of the Top quark with opposite electric charge (-2/3) and anti-color charge.",
      realWorld: "Pairs with a Top quark in Higgs coupling vertices at the Large Hadron Collider.",
      unlockStage: 6
    },
    "W+": {
      id: "W+",
      symbol: "W\u207A",
      name: "W+ Boson",
      family: "boson",
      chargeThirds: 3,
      chargeLabel: "+1",
      leptonNumber: 0,
      hasColor: false,
      massLabel: "80.4 GeV/c\xB2",
      spinLabel: "1",
      summary: "Positively charged twin of the W\u207B boson. Pairs with W\u207B to conserve zero net charge.",
      realWorld: "Interacts strongly with the Higgs field, explaining why the weak force is so short-ranged.",
      unlockStage: 6
    },
    "p+": {
      id: "p+",
      symbol: "p\u207A",
      name: "Proton",
      family: "composite",
      chargeThirds: 3,
      chargeLabel: "+1",
      leptonNumber: 0,
      hasColor: false,
      massLabel: "938 MeV/c\xB2",
      spinLabel: "1/2",
      summary: "Stable composite particle built from 2 Up quarks and 1 Down quark (uud). Total charge: +1.",
      realWorld: "The number of protons in a nucleus defines which chemical element an atom is!",
      unlockStage: 1
    },
    "n0": {
      id: "n0",
      symbol: "n\u2070",
      name: "Neutron",
      family: "composite",
      chargeThirds: 0,
      chargeLabel: "0",
      leptonNumber: 0,
      hasColor: false,
      massLabel: "939.6 MeV/c\xB2",
      spinLabel: "1/2",
      summary: "Neutral composite particle built from 1 Up quark and 2 Down quarks (udd). Total charge: 0.",
      realWorld: "Stabilizes atomic nuclei; outside a nucleus, a free neutron undergoes beta decay in ~15 minutes.",
      unlockStage: 2
    }
  };
  var FUNDAMENTAL_17 = [
    "u",
    "c",
    "t",
    "g",
    "H0",
    "d",
    "s",
    "b",
    "gamma",
    "e-",
    "mu-",
    "tau-",
    "Z0",
    "ve",
    "vmu",
    "vtau",
    "W-"
  ];
  var FAMILY_COLORS = {
    quark: {
      fill: "#2b1812",
      border: "#f97316",
      glow: "rgba(249, 115, 22, 0.45)",
      text: "#fed7aa",
      badge: "#fb7185"
    },
    lepton: {
      fill: "#0d2229",
      border: "#06b6d4",
      glow: "rgba(6, 182, 212, 0.45)",
      text: "#cffafe",
      badge: "#2dd4bf"
    },
    boson: {
      fill: "#201533",
      border: "#a855f7",
      glow: "rgba(168, 85, 247, 0.48)",
      text: "#f3e8ff",
      badge: "#facc15"
    },
    higgs: {
      fill: "#2d2614",
      border: "#facc15",
      glow: "rgba(254, 249, 195, 0.6)",
      text: "#fefce8",
      badge: "#f59e0b"
    },
    composite: {
      fill: "#132620",
      border: "#34d399",
      glow: "rgba(52, 211, 153, 0.45)",
      text: "#d1fae5",
      badge: "#6ee7b7"
    }
  };
  var COLOR_CHARGE_HEX = {
    red: "#ef4444",
    green: "#22c55e",
    blue: "#3b82f6",
    antired: "#22d3ee",
    none: "transparent"
  };
  function formatChargeThirds(thirds) {
    if (thirds === 0) return "0";
    const sign = thirds > 0 ? "+" : "-";
    const abs = Math.abs(thirds);
    if (abs % 3 === 0) return `${sign}${abs / 3}`;
    return `${sign}${abs}/3`;
  }

  // src/data/stages.ts
  var RECIPE_PROTON = {
    id: "proton",
    title: "Assemble a Proton (p\u207A)",
    subtitle: "2 Up + 1 Down quark (Red + Green + Blue) bound by a Gluon",
    diagramKind: "baryon_3q",
    slots: [
      { id: "q1", label: "Quark 1", role: "quark", rx: -0.58, ry: -0.48, hintSymbol: "u" },
      { id: "q2", label: "Quark 2", role: "quark", rx: -0.58, ry: 0, hintSymbol: "u" },
      { id: "q3", label: "Quark 3", role: "quark", rx: -0.58, ry: 0.48, hintSymbol: "d" },
      { id: "boson", label: "Force Carrier", role: "boson", rx: 0.25, ry: 0, hintSymbol: "g" }
    ],
    targetChargeThirds: 3,
    // +1
    targetChargeLabel: "+1",
    targetLeptonNumber: 0,
    requireColorNeutral: "rgb",
    requiredBoson: "g",
    requiredMatterIds: ["u", "u", "d"],
    resultSymbol: "p\u207A",
    resultName: "Proton (uud)",
    massGainU: 1,
    scoreReward: 150,
    detectorNote: "Track Chamber: Proton (uud) | Charge +1 | Color: R+G+B White | 938 MeV/c\xB2"
  };
  var RECIPE_NEUTRON = {
    id: "neutron",
    title: "Assemble a Neutron (n\u2070)",
    subtitle: "1 Up + 2 Down quarks (Red + Green + Blue) bound by a Gluon",
    diagramKind: "baryon_3q",
    slots: [
      { id: "q1", label: "Quark 1", role: "quark", rx: -0.58, ry: -0.48, hintSymbol: "u" },
      { id: "q2", label: "Quark 2", role: "quark", rx: -0.58, ry: 0, hintSymbol: "d" },
      { id: "q3", label: "Quark 3", role: "quark", rx: -0.58, ry: 0.48, hintSymbol: "d" },
      { id: "boson", label: "Force Carrier", role: "boson", rx: 0.25, ry: 0, hintSymbol: "g" }
    ],
    targetChargeThirds: 0,
    // 0
    targetChargeLabel: "0",
    targetLeptonNumber: 0,
    requireColorNeutral: "rgb",
    requiredBoson: "g",
    requiredMatterIds: ["u", "d", "d"],
    resultSymbol: "n\u2070",
    resultName: "Neutron (udd)",
    massGainU: 1,
    scoreReward: 175,
    detectorNote: "Track Chamber: Neutron (udd) | Charge 0 | Color: R+G+B White | 940 MeV/c\xB2"
  };
  var RECIPE_HYDROGEN = {
    id: "hydrogen",
    title: "Bind a Hydrogen Atom (\xB9H)",
    subtitle: "Pair Proton (+1) with Electron (-1) via Photon (\u03B3)",
    diagramKind: "atom_em",
    slots: [
      { id: "nuc", label: "Nucleus", role: "nucleon", rx: -0.55, ry: -0.36, hintSymbol: "p\u207A" },
      { id: "lep", label: "Orbiting Lepton", role: "lepton", rx: -0.55, ry: 0.36, hintSymbol: "e\u207B" },
      { id: "boson", label: "EM Carrier", role: "boson", rx: 0.25, ry: 0, hintSymbol: "\u03B3" }
    ],
    targetChargeThirds: 0,
    targetChargeLabel: "0",
    targetLeptonNumber: 1,
    requireColorNeutral: "none",
    requiredBoson: "gamma",
    requiredMatterIds: ["p+", "e-"],
    resultSymbol: "\xB9H",
    resultName: "Hydrogen Atom",
    massGainU: 1,
    scoreReward: 200,
    detectorNote: "Spectrometer: Neutral \xB9H Atom | Net Charge 0 | Bound by EM Photon \u03B3"
  };
  var RECIPE_BETA_DECAY = {
    id: "beta_decay",
    title: "Beta-Decay Chain (n\u2070 \u2192 p\u207A + e\u207B + \u03BD\u0304\u2091)",
    subtitle: "Neutron decays via W\u207B Boson conserving Charge (0) & Lepton Number (0)",
    diagramKind: "beta_decay",
    incomingFixed: { particleId: "n0", label: "Incoming n\u2070 (Q:0, L:0)" },
    slots: [
      { id: "boson", label: "Weak Mediator", role: "boson", rx: -0.15, ry: 0, hintSymbol: "W\u207B" },
      { id: "out1", label: "Nucleon Out", role: "decay_out", rx: 0.45, ry: -0.52, hintSymbol: "p\u207A" },
      { id: "out2", label: "Lepton Out", role: "decay_out", rx: 0.45, ry: 0, hintSymbol: "e\u207B" },
      { id: "out3", label: "Antilepton Out", role: "decay_out", rx: 0.45, ry: 0.52, hintSymbol: "\u03BD\u0304\u2091" }
    ],
    targetChargeThirds: 0,
    // +1 + (-1) + 0 = 0
    targetChargeLabel: "0",
    targetLeptonNumber: 0,
    // 0 + (+1) + (-1) = 0
    requireColorNeutral: "none",
    requiredBoson: "W-",
    requiredMatterIds: ["p+", "e-", "ve_bar"],
    resultSymbol: "\u03B2\u207B",
    resultName: "Beta-Decay Event",
    massGainU: 3,
    scoreReward: 260,
    detectorNote: "Weak Vertex: n\u2070 \u2192 p\u207A + e\u207B + \u03BD\u0304\u2091 via W\u207B | \u0394Q = 0, \u0394L = 0 Conserved!"
  };
  var RECIPE_Z_SCATTER = {
    id: "z_scatter",
    title: "Neutral Weak Scattering (\u03BD\u2091 + e\u207B via Z\u2070)",
    subtitle: "Neutrino gently nudges an Electron via a neutral Z\u2070 Boson",
    diagramKind: "weak_neutral",
    slots: [
      { id: "l1", label: "Neutrino", role: "lepton", rx: -0.55, ry: -0.36, hintSymbol: "\u03BD\u2091" },
      { id: "l2", label: "Electron", role: "lepton", rx: -0.55, ry: 0.36, hintSymbol: "e\u207B" },
      { id: "boson", label: "Neutral Weak", role: "boson", rx: 0.25, ry: 0, hintSymbol: "Z\u2070" }
    ],
    targetChargeThirds: -3,
    // 0 + (-1) = -1
    targetChargeLabel: "-1",
    targetLeptonNumber: 2,
    // +1 + +1 = +2
    requireColorNeutral: "none",
    requiredBoson: "Z0",
    requiredMatterIds: ["ve", "e-"],
    resultSymbol: "Z\u2070\u2713",
    resultName: "Neutral Current Event",
    massGainU: 2,
    scoreReward: 280,
    detectorNote: "Neutrino Tank: \u03BD\u2091 + e\u207B Z\u2070 elastic scatter | Charge -1, L:+2 conserved"
  };
  var RECIPE_HEAVY_BARYON = {
    id: "charm_baryon",
    title: "Heavy Charmed Baryon (c + s + d)",
    subtitle: "2nd-Gen Quarks (Charm + Strange + Down) with R+G+B via Gluon",
    diagramKind: "baryon_3q",
    slots: [
      { id: "q1", label: "Heavy Quark 1", role: "quark", rx: -0.58, ry: -0.48, hintSymbol: "c" },
      { id: "q2", label: "Heavy Quark 2", role: "quark", rx: -0.58, ry: 0, hintSymbol: "s" },
      { id: "q3", label: "Quark 3", role: "quark", rx: -0.58, ry: 0.48, hintSymbol: "d" },
      { id: "boson", label: "Strong Carrier", role: "boson", rx: 0.25, ry: 0, hintSymbol: "g" }
    ],
    targetChargeThirds: 0,
    // +2/3 - 1/3 - 1/3 = 0
    targetChargeLabel: "0",
    targetLeptonNumber: 0,
    requireColorNeutral: "rgb",
    requiredBoson: "g",
    requiredMatterIds: ["c", "s", "d"],
    resultSymbol: "\u039E\u2070c",
    resultName: "Charmed Baryon (csd)",
    massGainU: 3,
    scoreReward: 300,
    detectorNote: "Collider Calorimeter: Heavy \u039E\u2070c (csd) | Q:0 | R+G+B Neutral | 2.47 GeV/c\xB2"
  };
  var RECIPE_HIGGS_TOP = {
    id: "higgs_top",
    title: "Higgs Inertia Vertex (t + t\u0304 + H\u2070)",
    subtitle: "Top & Antitop Quarks couple to the Higgs Boson (H\u2070) gaining mass",
    diagramKind: "higgs_coupling",
    slots: [
      { id: "q1", label: "Top Quark", role: "quark", rx: -0.55, ry: -0.38, hintSymbol: "t" },
      { id: "q2", label: "Antitop Quark", role: "quark", rx: -0.55, ry: 0.38, hintSymbol: "t\u0304" },
      { id: "boson", label: "Higgs Field", role: "boson", rx: 0.25, ry: 0, hintSymbol: "H\u2070" }
    ],
    targetChargeThirds: 0,
    // +2/3 - 2/3 = 0
    targetChargeLabel: "0",
    targetLeptonNumber: 0,
    requireColorNeutral: "pair",
    requiredBoson: "H0",
    requiredMatterIds: ["t", "t_bar"],
    resultSymbol: "H\u2070\u2605",
    resultName: "Higgs Mass Coupling",
    massGainU: 4,
    scoreReward: 350,
    detectorNote: "CMS/ATLAS Readout: t-t\u0304-H\u2070 Vertex | Mass-Inertia Coupling Verified | 125 GeV/c\xB2"
  };
  var RECIPE_HIGGS_WW = {
    id: "higgs_ww",
    title: "Electroweak Mass Vertex (W\u207A + W\u207B + H\u2070)",
    subtitle: "W\u207A (+1) and W\u207B (-1) Bosons couple to the Higgs Field (H\u2070)",
    diagramKind: "higgs_coupling",
    slots: [
      { id: "w1", label: "W+ Boson", role: "any", rx: -0.55, ry: -0.38, hintSymbol: "W\u207A" },
      { id: "w2", label: "W- Boson", role: "any", rx: -0.55, ry: 0.38, hintSymbol: "W\u207B" },
      { id: "boson", label: "Higgs Field", role: "boson", rx: 0.25, ry: 0, hintSymbol: "H\u2070" }
    ],
    targetChargeThirds: 0,
    // +1 + (-1) = 0
    targetChargeLabel: "0",
    targetLeptonNumber: 0,
    requireColorNeutral: "none",
    requiredBoson: "H0",
    requiredMatterIds: ["W+", "W-"],
    resultSymbol: "H\u2070\u26A1",
    resultName: "Weak Boson Inertia",
    massGainU: 4,
    scoreReward: 350,
    detectorNote: "Electroweak Symmetry Break: W\u207A + W\u207B + H\u2070 | Q:0 Conserved | Weak Boson Mass Active"
  };
  var STAGES = [
    {
      id: 1,
      name: "Stage 1: Building a Proton",
      shortTitle: "Protons & Strong Force",
      milestoneLabel: "Hydrogen-1 Nucleus (2 u)",
      milestoneMassU: 2,
      unlocks: ["u", "d", "g", "p+"],
      recipes: [RECIPE_PROTON],
      targetCompletions: 2,
      conveyorSpeed: 0.068,
      spawnInterval: 2.1,
      spawnPool: [
        { particleId: "u", weight: 42 },
        { particleId: "d", weight: 28 },
        { particleId: "g", weight: 30 }
      ],
      isTutorial: true,
      introWizard: [
        {
          badge: "TUTORIAL \u2022 1 OF 2",
          title: "Welcome, Particle Curator!",
          body: "Strip away every atom and star, and the universe runs on 17 fundamental quantum fields. Your job is to route incoming particle tiles from the conveyor into the central Feynman Vertex Gate to assemble stable matter!",
          formula: "Tap / Click a conveyor tile (or drag it) to route it into a slot. Press SPACE to pause."
        },
        {
          badge: "TUTORIAL \u2022 2 OF 2",
          title: "Two Golden Rules for a Proton (p\u207A)",
          body: '1. Electric Charge: A Proton needs +1 total charge \u2192 combine 2 Up quarks (+2/3 each) + 1 Down quark (-1/3).\n2. Color Charge: Quarks carry Red, Green, or Blue "color charge". To stick together with a Gluon (g), you MUST mix one Red + one Green + one Blue to make neutral white!',
          formula: "Q: (+2/3) + (+2/3) + (-1/3) = +1   |   Color: R + G + B = Neutral",
          realWorld: "Real World: Protons fuel nuclear fusion inside the Sun, creating the sunlight that warms Earth!"
        }
      ],
      clearWizard: {
        badge: "MILESTONE CLEARED \u2022 2 u",
        title: "Protons Stabilized!",
        body: "You mastered electric charge addition and Red-Green-Blue color neutrality! Next, let\u2019s build the Proton\u2019s neutral partner: the Neutron.",
        realWorld: "Unlocked in Curator Log: Neutron (n\u2070) assembly blueprints."
      }
    },
    {
      id: 2,
      name: "Stage 2: Neutral Partner",
      shortTitle: "Neutrons & Nuclei",
      milestoneLabel: "Helium-3 Core (5 u)",
      milestoneMassU: 5,
      unlocks: ["n0"],
      recipes: [RECIPE_NEUTRON, RECIPE_PROTON, RECIPE_NEUTRON],
      targetCompletions: 3,
      conveyorSpeed: 0.075,
      spawnInterval: 1.9,
      spawnPool: [
        { particleId: "u", weight: 34 },
        { particleId: "d", weight: 40 },
        { particleId: "g", weight: 26 }
      ],
      introWizard: [
        {
          badge: "NEW PARTICLE \u2022 NEUTRON (n\u2070)",
          title: "Zero Electric Charge, Still Color Neutral",
          body: "Swap one Up quark for a second Down quark (u + d + d) and the electric charges cancel out to exactly 0! Just like a Proton, you still need Red + Green + Blue quarks plus a Gluon (g).",
          formula: "Neutron (udd): (+2/3) + (-1/3) + (-1/3) = 0",
          realWorld: "Real World: Without neutrons acting as nuclear buffers, positively charged protons would repel each other and rip atoms apart!"
        }
      ],
      clearWizard: {
        badge: "MILESTONE CLEARED \u2022 5 u",
        title: "Atomic Nuclei Ready!",
        body: "With Protons and Neutrons online, you have unlocked Leptons (Electron e\u207B) and the Electromagnetic Force Carrier (Photon \u03B3)!",
        realWorld: "Next up: Binding orbiting electrons to nuclei to build complete neutral atoms."
      }
    },
    {
      id: 3,
      name: "Stage 3: Electromagnetic Glue",
      shortTitle: "Atoms & Photons",
      milestoneLabel: "Neutral Atoms (8 u)",
      milestoneMassU: 8,
      unlocks: ["e-", "gamma"],
      recipes: [RECIPE_HYDROGEN],
      targetCompletions: 3,
      conveyorSpeed: 0.082,
      spawnInterval: 1.8,
      spawnPool: [
        { particleId: "p+", weight: 30 },
        { particleId: "e-", weight: 30 },
        { particleId: "gamma", weight: 26 },
        { particleId: "g", weight: 14 }
      ],
      introWizard: [
        {
          badge: "NEW FAMILY \u2022 LEPTONS & PHOTONS",
          title: "Building Neutral Atoms",
          body: "Meet the Electron (e\u207B), a cool cyan Lepton with electric charge -1. Electrons do NOT feel the Strong Force (Gluons)\u2014instead, they bind to Protons (+1) by exchanging Photons (\u03B3), carriers of the Electromagnetic Force!",
          formula: "Hydrogen (\xB9H): p\u207A (+1) + e\u207B (-1) via \u03B3  \u2192  Net Charge = 0",
          realWorld: "Real World: Photon exchange between electrons and nuclei creates all chemistry, water, air, and light!"
        }
      ],
      clearWizard: {
        badge: "MILESTONE CLEARED \u2022 8 u",
        title: "Electromagnetism Mastered!",
        body: "You\u2019ve assembled neutral atoms! Now we dive into the Weak Nuclear Force\u2014unlocking the W\u207B Boson and the ghostly Antineutrino (\u03BD\u0304\u2091).",
        realWorld: "Unlocked: Weak Force (W\u207B) & Lepton Number Conservation."
      }
    },
    {
      id: 4,
      name: "Stage 4: Radioactive Beta Decay",
      shortTitle: "Weak Force & Lepton Law",
      milestoneLabel: "Carbon-14 Milestone (14 u)",
      milestoneMassU: 14,
      unlocks: ["W-", "ve", "ve_bar"],
      recipes: [RECIPE_BETA_DECAY],
      targetCompletions: 2,
      conveyorSpeed: 0.082,
      spawnInterval: 1.75,
      spawnPool: [
        { particleId: "W-", weight: 24 },
        { particleId: "p+", weight: 24 },
        { particleId: "e-", weight: 24 },
        { particleId: "ve_bar", weight: 20 },
        { particleId: "ve", weight: 8 }
      ],
      introWizard: [
        {
          badge: "NEW LAW \u2022 LEPTON NUMBER CONSERVATION",
          title: "How Radioactive Beta Decay Works",
          body: "A lone Neutron (n\u2070, charge 0, Lepton Number 0) transforms via a W\u207B Boson into a Proton (p\u207A) + Electron (e\u207B). Because an Electron creates Lepton Number +1, the universe MUST also emit an Antineutrino (\u03BD\u0304\u2091, Lepton Number -1) so total Lepton Number stays 0!",
          formula: "n\u2070 \u2192 p\u207A + e\u207B + \u03BD\u0304\u2091   |   Q: +1 - 1 + 0 = 0   |   L: 0 + (+1) + (-1) = 0",
          realWorld: "Real World: Beta decay powers Carbon-14 dating of dinosaur-era fossils & ancient artifacts, plus life-saving PET medical imaging!"
        }
      ],
      clearWizard: {
        badge: "MILESTONE CLEARED \u2022 14 u (CARBON-14)",
        title: "Heavy Quarks & Z\u2070 Boson Unlocked!",
        body: "Clearing the Carbon-14 milestone upgraded your collider energy! You have unlocked 2nd-generation quarks (Charm & Strange), Muons, and the neutral Z\u2070 Boson.",
        realWorld: "Check the Standard Model Table [T] to inspect your newly unlocked particles!"
      }
    },
    {
      id: 5,
      name: "Stage 5: Heavy Flavor & Z\u2070 Currents",
      shortTitle: "2nd Gen & Z\u2070 Boson",
      milestoneLabel: "Collider Frontier (22 u)",
      milestoneMassU: 22,
      unlocks: ["c", "s", "mu-", "vmu", "Z0"],
      recipes: [RECIPE_Z_SCATTER, RECIPE_HEAVY_BARYON, RECIPE_Z_SCATTER],
      targetCompletions: 3,
      conveyorSpeed: 0.088,
      spawnInterval: 1.65,
      spawnPool: [
        { particleId: "ve", weight: 18 },
        { particleId: "e-", weight: 18 },
        { particleId: "Z0", weight: 18 },
        { particleId: "c", weight: 16 },
        { particleId: "s", weight: 14 },
        { particleId: "d", weight: 10 },
        { particleId: "g", weight: 14 }
      ],
      introWizard: [
        {
          badge: "COLLIDER UPGRADE \u2022 2ND GENERATION",
          title: "Neutral Weak Currents & Heavy Quarks",
          body: "You\u2019ll handle two collider detectors in this stage:\n\u2022 Z\u2070 Neutral Scattering: A Neutrino (\u03BD\u2091) nudges an Electron (e\u207B) via a Z\u2070 Boson without swapping charge.\n\u2022 Heavy Charmed Baryon: Combine Charm (+2/3) + Strange (-1/3) + Down (-1/3) quarks with R+G+B color neutrality via a Gluon!",
          formula: "Z\u2070: \u03BD\u2091 + e\u207B (Q:-1, L:+2)   |   \u039E\u2070c: c + s + d (Q:0, R+G+B)",
          realWorld: "Real World: Massive underground neutrino detectors and CERN\u2019s Large Hadron Collider record these exact Feynman vertices!"
        }
      ],
      clearWizard: {
        badge: "MILESTONE CLEARED \u2022 22 u",
        title: "The Higgs Field Awakens!",
        body: "You have reached maximum collider energy, unlocking the 3rd generation (Top, Bottom, Tau) and the 17th fundamental field: the Higgs Boson (H\u2070)!",
        realWorld: "Final Stage: Witness how the Higgs field gives elementary particles their inertia (mass)."
      }
    },
    {
      id: 6,
      name: "Stage 6: The Higgs Field & Inertia",
      shortTitle: "Higgs Boson (17th Field)",
      milestoneLabel: "Standard Model Complete (30 u)",
      milestoneMassU: 30,
      unlocks: ["t", "b", "tau-", "vtau", "H0", "t_bar", "W+"],
      recipes: [RECIPE_HIGGS_TOP, RECIPE_HIGGS_WW],
      targetCompletions: 2,
      conveyorSpeed: 0.088,
      spawnInterval: 1.65,
      spawnPool: [
        { particleId: "t", weight: 22 },
        { particleId: "t_bar", weight: 22 },
        { particleId: "H0", weight: 24 },
        { particleId: "W+", weight: 16 },
        { particleId: "W-", weight: 16 }
      ],
      introWizard: [
        {
          badge: "FINAL FRONTIER \u2022 THE 17TH FIELD",
          title: "How the Higgs Field Gives Particles Inertia",
          body: "Imagine space filled with invisible cosmic molasses\u2014that is the Higgs Field! Particles that interact strongly with the Higgs Boson (H\u2070), like the Top Quark (t) and W Bosons (W\u207A/W\u207B), feel more resistance to speeding up\u2014which we measure as MASS (inertia)!",
          formula: "t (+2/3) + t\u0304 (-2/3) + H\u2070 (0)   |   W\u207A (+1) + W\u207B (-1) + H\u2070 (0)",
          realWorld: "Real World: Discovered at CERN in 2012, the Higgs boson completed the 17-field Standard Model periodic table!"
        }
      ],
      clearWizard: {
        badge: "STANDARD MODEL MASTERED!",
        title: "Master Particle Curator Certified",
        body: "All 17 fundamental quantum fields are now unlocked in your Standard Model Periodic Table! You conserved Electric Charge, Color Charge, and Lepton Number from Protons all the way to the Higgs Field.",
        realWorld: "You can replay any stage from the Curator Log or explore every particle in the Standard Model Table [T]!"
      }
    }
  ];
  function getStageById(id) {
    return STAGES.find((s) => s.id === id) ?? STAGES[0];
  }

  // src/engine/renderer.ts
  var QuantumRenderer = class {
    canvas;
    ctx;
    layout;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D context unavailable");
      this.ctx = ctx;
      this.layout = this.computeLayout(window.innerWidth, window.innerHeight, 4);
    }
    resize(width, height, slotCount) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(width * dpr));
      this.canvas.height = Math.max(1, Math.floor(height * dpr));
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.layout = this.computeLayout(width, height, slotCount);
    }
    computeLayout(width, height, slotCount) {
      const isPortrait = height > width * 1.08;
      const isCompact = width < 680 || height < 460;
      const topSafe = isPortrait ? 132 : isCompact ? 64 : 74;
      const bottomSafe = isCompact ? 62 : 64;
      const sideSafe = isCompact ? 14 : 36;
      const usableH = Math.max(240, height - topSafe - bottomSafe);
      const tileSize = Math.round(
        Math.max(46, Math.min(isPortrait ? 56 : 64, Math.min(width * 0.105, usableH * 0.135)))
      );
      const conveyorY = Math.round(topSafe + tileSize * 0.8 + (isPortrait ? 16 : 12));
      const conveyorLeft = sideSafe + 10;
      const conveyorRight = width - sideSafe - 10;
      const gateX = Math.round(conveyorLeft + (conveyorRight - conveyorLeft) * 0.74);
      const gateY = conveyorY;
      const gateRadius = Math.max(22, Math.round(tileSize * 0.43));
      const chamberTop = conveyorY + tileSize * 0.8 + (isCompact ? 18 : 26);
      const chamberBottom = height - bottomSafe - (isCompact ? 6 : 10);
      const chamberH = Math.max(220, Math.min(isPortrait ? 420 : 395, chamberBottom - chamberTop));
      const chamberW = Math.max(
        280,
        Math.min(isPortrait ? width - sideSafe * 2 : 760, width - sideSafe * 2)
      );
      const chamberX = Math.round((width - chamberW) * 0.5);
      const chamberY = Math.round(chamberTop + Math.max(0, (chamberBottom - chamberTop - chamberH) * 0.4));
      const slotPositions = [];
      for (let i = 0; i < slotCount; i++) {
        slotPositions.push({ x: chamberX + chamberW * 0.5, y: chamberY + chamberH * 0.5, size: tileSize });
      }
      return {
        width,
        height,
        isPortrait,
        isCompact,
        tileSize,
        conveyorY,
        conveyorLeft,
        conveyorRight,
        gateX,
        gateY,
        gateRadius,
        chamberX,
        chamberY,
        chamberW,
        chamberH,
        slotPositions
      };
    }
    updateSlotPositions(recipe) {
      const { chamberX, chamberY, chamberW, chamberH, tileSize, isPortrait } = this.layout;
      const innerTop = chamberY + (isPortrait ? 52 : 54);
      const innerBottom = chamberY + chamberH - (isPortrait ? 44 : 46);
      const innerH = Math.max(130, innerBottom - innerTop);
      const cx = chamberX + chamberW * 0.5;
      const cy = innerTop + innerH * 0.5;
      const hasThreeStacked = recipe.slots.length >= 4;
      const maxSlotByHeight = hasThreeStacked ? Math.floor((innerH - 46) / 3.15) : Math.floor((innerH - 36) / 2.25);
      const slotSize = Math.round(Math.min(tileSize + 2, maxSlotByHeight, chamberW * 0.16));
      const clampedSlot = Math.max(40, slotSize);
      this.layout.slotPositions = recipe.slots.map((s) => {
        const spanX = chamberW * (isPortrait ? 0.37 : 0.36);
        const spanY = hasThreeStacked ? innerH * 0.72 : innerH * 0.62;
        return {
          x: Math.round(cx + s.rx * spanX),
          y: Math.round(cy + s.ry * spanY),
          size: clampedSlot
        };
      });
    }
    render(state) {
      this.updateSlotPositions(state.recipe);
      const ctx = this.ctx;
      const { width, height } = this.layout;
      ctx.fillStyle = "#0b0f17";
      ctx.fillRect(0, 0, width, height);
      this.drawBlueprintGrid(ctx, state);
      this.drawConveyorTrack(ctx, state);
      this.drawVertexChamber(ctx, state);
      this.drawConveyorTiles(ctx, state);
      if (state.dragTile) {
        const { tile, x, y } = state.dragTile;
        ctx.save();
        ctx.globalAlpha = 0.94;
        this.drawParticleTile(
          ctx,
          x,
          y,
          this.layout.tileSize * 1.1,
          tile.particleId,
          tile.colorCharge,
          true,
          false
        );
        ctx.restore();
      }
      this.drawEffects(ctx, state);
    }
    drawBlueprintGrid(ctx, state) {
      const { width, height } = this.layout;
      const step = 36;
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.52,
        40,
        width * 0.5,
        height * 0.52,
        Math.max(width, height) * 0.72
      );
      grad.addColorStop(0, "rgba(22, 34, 56, 0.38)");
      grad.addColorStop(1, "rgba(8, 11, 18, 0.1)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.lineWidth = 1;
      const flashBoost = state.gridFlash * 0.35;
      ctx.strokeStyle = state.gridFlash > 0.01 ? `rgba(56, 189, 248, ${0.12 + flashBoost})` : "rgba(148, 163, 184, 0.075)";
      ctx.beginPath();
      for (let x = width % step * 0.5; x < width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = height % step * 0.5; y < height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      if (state.gridFlash > 0.01) {
        ctx.save();
        const fg = ctx.createRadialGradient(
          this.layout.chamberX + this.layout.chamberW * 0.5,
          this.layout.chamberY + this.layout.chamberH * 0.5,
          20,
          this.layout.chamberX + this.layout.chamberW * 0.5,
          this.layout.chamberY + this.layout.chamberH * 0.5,
          Math.max(width, height) * 0.6
        );
        fg.addColorStop(0, `rgba(56, 189, 248, ${state.gridFlash * 0.28})`);
        fg.addColorStop(0.55, `rgba(250, 204, 21, ${state.gridFlash * 0.14})`);
        fg.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }
    drawConveyorTrack(ctx, state) {
      const { conveyorLeft, conveyorRight, conveyorY, tileSize, gateX, gateY, gateRadius } = this.layout;
      const trackH = tileSize + 20;
      const trackY = conveyorY - trackH * 0.5;
      const trackW = conveyorRight - conveyorLeft;
      ctx.save();
      this.roundRect(ctx, conveyorLeft, trackY, trackW, trackH, 14);
      ctx.fillStyle = "rgba(15, 23, 38, 0.92)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = state.conservationPause ? "rgba(251, 146, 60, 0.7)" : state.paused ? "rgba(148, 163, 184, 0.35)" : "rgba(56, 189, 248, 0.38)";
      ctx.stroke();
      ctx.strokeStyle = state.paused ? "rgba(148, 163, 184, 0.14)" : "rgba(56, 189, 248, 0.18)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(conveyorLeft + 20, conveyorY);
      ctx.lineTo(conveyorRight - 20, conveyorY);
      ctx.stroke();
      ctx.save();
      this.roundRect(ctx, conveyorLeft + 4, trackY + 4, trackW - 8, trackH - 8, 10);
      ctx.clip();
      const chevSpacing = 38;
      const shift = state.conveyorOffset * 180 % chevSpacing;
      ctx.strokeStyle = state.conservationPause ? "rgba(251, 146, 60, 0.22)" : "rgba(56, 189, 248, 0.2)";
      ctx.lineWidth = 2;
      for (let x = conveyorLeft - chevSpacing + shift; x < conveyorRight + chevSpacing; x += chevSpacing) {
        ctx.beginPath();
        ctx.moveTo(x - 7, conveyorY - 11);
        ctx.lineTo(x + 4, conveyorY);
        ctx.lineTo(x - 7, conveyorY + 11);
        ctx.stroke();
      }
      ctx.restore();
      ctx.font = '700 10px "ChakraPetch", sans-serif';
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(148, 163, 184, 0.8)";
      ctx.fillText("QUANTUM BEAM EMITTER", conveyorLeft + 10, trackY - 6);
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
      ctx.fillText("RECYCLE VENT \u2192", conveyorRight - 10, trackY - 6);
      const conduitColor = state.gateDivert ? "rgba(52, 211, 153, 0.65)" : "rgba(148, 163, 184, 0.25)";
      ctx.strokeStyle = conduitColor;
      ctx.lineWidth = state.gateDivert ? 3 : 2;
      ctx.setLineDash(state.gateDivert ? [6, 5] : [4, 6]);
      ctx.lineDashOffset = -state.time * 36;
      ctx.beginPath();
      ctx.moveTo(gateX, gateY + gateRadius);
      ctx.lineTo(gateX, this.layout.chamberY);
      ctx.stroke();
      ctx.setLineDash([]);
      const gateGlow = state.gateDivert ? "#34d399" : "#94a3b8";
      ctx.beginPath();
      ctx.arc(gateX, gateY, gateRadius, 0, Math.PI * 2);
      ctx.fillStyle = state.gateDivert ? "rgba(16, 185, 129, 0.22)" : "rgba(30, 41, 59, 0.9)";
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = gateGlow;
      ctx.stroke();
      ctx.strokeStyle = state.gateDivert ? "#6ee7b7" : "#cbd5e1";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      if (state.gateDivert) {
        ctx.moveTo(gateX, gateY - 8);
        ctx.lineTo(gateX, gateY + 8);
        ctx.moveTo(gateX - 6, gateY + 2);
        ctx.lineTo(gateX, gateY + 8);
        ctx.lineTo(gateX + 6, gateY + 2);
      } else {
        ctx.moveTo(gateX - 8, gateY);
        ctx.lineTo(gateX + 8, gateY);
        ctx.moveTo(gateX + 2, gateY - 6);
        ctx.lineTo(gateX + 8, gateY);
        ctx.lineTo(gateX + 2, gateY + 6);
      }
      ctx.stroke();
      ctx.font = '700 10px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = state.gateDivert ? "#6ee7b7" : "#94a3b8";
      ctx.fillText(
        state.gateDivert ? "GATE: AUTO-IN [G]" : "GATE: MANUAL [G]",
        gateX,
        trackY - 6
      );
      ctx.restore();
    }
    drawVertexChamber(ctx, state) {
      const { chamberX, chamberY, chamberW, chamberH, slotPositions, isCompact } = this.layout;
      const { recipe, slots, check, time } = state;
      ctx.save();
      this.roundRect(ctx, chamberX, chamberY, chamberW, chamberH, 16);
      ctx.fillStyle = "rgba(13, 19, 32, 0.94)";
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = state.gridFlash > 0.05 ? `rgba(56, 189, 248, ${0.5 + state.gridFlash * 0.5})` : state.conservationPause ? "rgba(251, 146, 60, 0.85)" : "rgba(99, 102, 241, 0.32)";
      ctx.stroke();
      ctx.fillStyle = "rgba(22, 31, 50, 0.9)";
      this.roundRectTop(ctx, chamberX, chamberY, chamberW, isCompact ? 42 : 46, 16);
      ctx.fill();
      ctx.font = `700 ${isCompact ? 13 : 15}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(recipe.title, chamberX + 14, chamberY + (isCompact ? 18 : 21));
      ctx.font = `400 ${isCompact ? 10 : 12}px "ChakraPetch", sans-serif`;
      ctx.fillStyle = "#94a3b8";
      const maxSubW = chamberW - 28;
      let subText = recipe.subtitle;
      while (subText.length > 16 && ctx.measureText(subText).width > maxSubW) {
        subText = subText.slice(0, -2) + "\u2026";
      }
      ctx.fillText(subText, chamberX + 14, chamberY + (isCompact ? 34 : 37));
      ctx.font = `700 ${isCompact ? 12 : 13}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "right";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`TARGET: ${recipe.resultSymbol}`, chamberX + chamberW - 14, chamberY + (isCompact ? 18 : 21));
      this.drawFeynmanLines(ctx, state);
      if (recipe.incomingFixed) {
        const fx = Math.round(chamberX + chamberW * 0.14);
        const fy = Math.round(chamberY + chamberH * 0.5);
        const sz = Math.max(44, Math.round(slotPositions[0].size * 0.96));
        this.drawParticleTile(ctx, fx, fy, sz, recipe.incomingFixed.particleId, "none", false, false);
        ctx.font = '700 10px "ChakraPetch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(recipe.incomingFixed.label, fx, fy + sz * 0.5 + 14);
      }
      slots.forEach((slot, idx) => {
        const pos = slotPositions[idx];
        if (!pos) return;
        const isHover = state.dragTile?.hoverSlotIdx === idx;
        const half = pos.size * 0.5;
        this.roundRect(ctx, pos.x - half - 4, pos.y - half - 4, pos.size + 8, pos.size + 8, 12);
        ctx.fillStyle = isHover ? "rgba(56, 189, 248, 0.18)" : slot.errorFlash > 0.05 ? `rgba(251, 146, 60, ${0.22 * slot.errorFlash})` : "rgba(15, 23, 42, 0.85)";
        ctx.fill();
        ctx.lineWidth = isHover ? 2.4 : 1.6;
        ctx.strokeStyle = isHover ? "#38bdf8" : slot.errorFlash > 0.05 ? "#fb923c" : slot.def.role === "boson" ? "rgba(168, 85, 247, 0.65)" : "rgba(148, 163, 184, 0.4)";
        if (!slot.tile) ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (!state.isCoarsePointer) {
          ctx.font = '700 10px "ChakraPetch", sans-serif';
          ctx.textAlign = "left";
          ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
          ctx.fillText(`${idx + 1}`, pos.x - half - 1, pos.y - half - 8);
        }
        if (slot.tile) {
          this.drawParticleTile(
            ctx,
            pos.x,
            pos.y,
            pos.size,
            slot.tile.particleId,
            slot.tile.colorCharge,
            false,
            slot.errorFlash > 0.05
          );
        } else {
          const hint = state.showHints && slot.def.hintSymbol ? slot.def.hintSymbol : "?";
          ctx.font = `700 ${Math.round(pos.size * 0.38)}px "ChakraPetch", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = slot.def.role === "boson" ? "rgba(192, 132, 252, 0.45)" : "rgba(148, 163, 184, 0.36)";
          ctx.fillText(hint, pos.x, pos.y);
          ctx.textBaseline = "alphabetic";
        }
        ctx.font = '700 10px "ChakraPetch", sans-serif';
        ctx.fillStyle = slot.errorFlash > 0.05 ? "#fdba74" : "#94a3b8";
        if (slot.def.rx < -0.3) {
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(slot.def.label.toUpperCase(), pos.x - half - 10, pos.y);
          ctx.textBaseline = "alphabetic";
        } else if (slot.def.rx > 0.35 && recipe.slots.length >= 4) {
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(slot.def.label.toUpperCase(), pos.x + half + 10, pos.y);
          ctx.textBaseline = "alphabetic";
        } else {
          ctx.textAlign = "center";
          ctx.fillText(slot.def.label.toUpperCase(), pos.x, pos.y + half + 16);
        }
      });
      this.drawConservationBar(ctx, check, recipe, time);
      ctx.restore();
    }
    drawFeynmanLines(ctx, state) {
      const { chamberX, chamberY, chamberW, chamberH, slotPositions } = this.layout;
      const { recipe, time } = state;
      const vertexX = Math.round(chamberX + chamberW * 0.5);
      const vertexY = Math.round(chamberY + chamberH * 0.5);
      ctx.save();
      const pulse = 0.7 + 0.3 * Math.sin(time * 4.2);
      if (recipe.diagramKind === "beta_decay" && slotPositions.length >= 4) {
        const fx = Math.round(chamberX + chamberW * 0.14);
        const fy = vertexY;
        const bosonPos = slotPositions[0];
        const outHubX = Math.round((bosonPos.x + slotPositions[1].x) * 0.5);
        this.drawFermionLine(ctx, fx + 24, fy, bosonPos.x - 24, bosonPos.y, "#34d399");
        this.drawWavyLine(ctx, bosonPos.x + 24, bosonPos.y, outHubX, bosonPos.y, "#c084fc", time);
        for (let i = 1; i < slotPositions.length; i++) {
          this.drawFermionLine(
            ctx,
            outHubX,
            bosonPos.y,
            slotPositions[i].x - 24,
            slotPositions[i].y,
            i === 1 ? "#34d399" : "#22d3ee"
          );
        }
        this.drawVertexNode(ctx, outHubX, bosonPos.y, "#c084fc", pulse);
      } else {
        const bosonIdx = recipe.slots.findIndex((s) => s.role === "boson");
        const bosonPos = bosonIdx >= 0 ? slotPositions[bosonIdx] : { x: vertexX + 80, y: vertexY };
        const hubX = Math.round(chamberX + chamberW * 0.44);
        const hubY = bosonPos.y;
        slotPositions.forEach((pos, idx) => {
          if (idx === bosonIdx) return;
          const lineColor = recipe.diagramKind === "baryon_3q" ? "#fb923c" : recipe.diagramKind === "higgs_coupling" ? "#facc15" : "#38bdf8";
          this.drawFermionLine(ctx, pos.x + 24, pos.y, hubX, hubY, lineColor);
        });
        if (recipe.requiredBoson === "g") {
          this.drawGluonSpring(ctx, hubX, hubY, bosonPos.x - 24, bosonPos.y, "#c084fc", time);
        } else if (recipe.requiredBoson === "H0") {
          this.drawDashedHiggsLine(ctx, hubX, hubY, bosonPos.x - 24, bosonPos.y, "#fde047", time);
        } else {
          this.drawWavyLine(ctx, hubX, hubY, bosonPos.x - 24, bosonPos.y, "#a855f7", time);
        }
        const outX = Math.min(chamberX + chamberW - 28, bosonPos.x + 74);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bosonPos.x + 26, bosonPos.y);
        ctx.lineTo(outX, bosonPos.y);
        ctx.stroke();
        this.drawVertexNode(ctx, hubX, hubY, "#38bdf8", pulse);
      }
      ctx.restore();
    }
    drawVertexNode(ctx, x, y, color, pulse) {
      ctx.beginPath();
      ctx.arc(x, y, 7 + pulse * 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    drawFermionLine(ctx, x1, y1, x2, y2, color) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(angle) * 6, my + Math.sin(angle) * 6);
      ctx.lineTo(mx + Math.cos(angle + 2.5) * 6, my + Math.sin(angle + 2.5) * 6);
      ctx.lineTo(mx + Math.cos(angle - 2.5) * 6, my + Math.sin(angle - 2.5) * 6);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    drawWavyLine(ctx, x1, y1, x2, y2, color, time) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) return;
      const ux = dx / dist;
      const uy = dy / dist;
      const nx = -uy;
      const ny = ux;
      const steps = Math.max(12, Math.floor(dist / 3));
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const amp = Math.sin(t * Math.PI * 6 - time * 6) * 5.5;
        const px = x1 + dx * t + nx * amp;
        const py = y1 + dy * t + ny * amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    drawGluonSpring(ctx, x1, y1, x2, y2, color, time) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) return;
      const ux = dx / dist;
      const uy = dy / dist;
      const nx = -uy;
      const ny = ux;
      const steps = Math.max(24, Math.floor(dist / 2));
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const theta = t * Math.PI * 10 - time * 5;
        const loopX = Math.cos(theta) * 4.5;
        const loopY = Math.sin(theta) * 6.5;
        const px = x1 + dx * t + ux * loopX + nx * loopY;
        const py = y1 + dy * t + uy * loopX + ny * loopY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    drawDashedHiggsLine(ctx, x1, y1, x2, y2, color, time) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -time * 28;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }
    drawConservationBar(ctx, check, recipe, _time) {
      const { chamberX, chamberY, chamberW, chamberH, isCompact } = this.layout;
      const barH = isCompact ? 34 : 38;
      const barY = chamberY + chamberH - barH;
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      this.roundRectBottom(ctx, chamberX, barY, chamberW, barH, 16);
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(chamberX + 12, barY);
      ctx.lineTo(chamberX + chamberW - 12, barY);
      ctx.stroke();
      const pills = [
        {
          label: `CHARGE Q: ${formatChargeThirds(check.chargeThirds)} / ${recipe.targetChargeLabel}`,
          ok: check.chargeOk
        },
        {
          label: recipe.requireColorNeutral === "rgb" ? "COLOR: R+G+B" : recipe.requireColorNeutral === "pair" ? "COLOR: PAIR" : "COLOR: N/A",
          ok: recipe.requireColorNeutral === "none" ? true : check.colorOk
        },
        {
          label: `LEPTON L: ${check.leptonNumber >= 0 ? "+" + check.leptonNumber : check.leptonNumber} / ${recipe.targetLeptonNumber >= 0 ? "+" + recipe.targetLeptonNumber : recipe.targetLeptonNumber}`,
          ok: check.leptonOk
        }
      ];
      const colW = chamberW / pills.length;
      ctx.font = `700 ${isCompact ? 10 : 12}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      pills.forEach((p, idx) => {
        const cx = chamberX + colW * (idx + 0.5);
        const cy = barY + barH * 0.5;
        ctx.fillStyle = p.ok ? "#34d399" : "#fbbf24";
        ctx.fillText(`${p.ok ? "\u2713 " : "\u2022 "}${p.label}`, cx, cy);
      });
      ctx.textBaseline = "alphabetic";
    }
    drawConveyorTiles(ctx, state) {
      const { conveyorLeft, conveyorRight, conveyorY, tileSize } = this.layout;
      const span = conveyorRight - conveyorLeft - tileSize;
      for (const tile of state.tiles) {
        if (tile.dragging) continue;
        tile.x = conveyorLeft + tileSize * 0.5 + tile.progress * span;
        tile.y = conveyorY;
        this.drawParticleTile(
          ctx,
          tile.x,
          tile.y,
          tileSize * tile.scale,
          tile.particleId,
          tile.colorCharge,
          false,
          false
        );
      }
    }
    drawParticleTile(ctx, cx, cy, size, particleId, colorCharge, elevated, errorHighlight) {
      const def = PARTICLES[particleId];
      const pal = FAMILY_COLORS[def.family];
      const half = size * 0.5;
      ctx.save();
      if (elevated) {
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 18;
      }
      this.roundRect(ctx, cx - half, cy - half, size, size, 10);
      ctx.fillStyle = pal.fill;
      ctx.fill();
      if (def.family === "higgs") {
        const hg = ctx.createRadialGradient(cx, cy, 4, cx, cy, half);
        hg.addColorStop(0, "rgba(254, 249, 195, 0.35)");
        hg.addColorStop(1, "rgba(245, 158, 11, 0.05)");
        ctx.fillStyle = hg;
        ctx.fill();
      }
      ctx.lineWidth = errorHighlight ? 2.8 : 2;
      ctx.strokeStyle = errorHighlight ? "#fb923c" : pal.border;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = `700 ${Math.max(9, Math.round(size * 0.19))}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "right";
      ctx.fillStyle = pal.badge;
      ctx.fillText(def.chargeLabel, cx + half - 5, cy - half + Math.max(11, size * 0.23));
      if (def.hasColor && colorCharge !== "none") {
        const dotR = Math.max(4.5, size * 0.095);
        const dx = cx - half + dotR + 5;
        const dy = cy - half + dotR + 5;
        ctx.beginPath();
        ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
        ctx.fillStyle = COLOR_CHARGE_HEX[colorCharge] || "#ffffff";
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      } else if (def.leptonNumber !== 0) {
        ctx.font = `700 ${Math.max(8, Math.round(size * 0.16))}px "ChakraPetch", sans-serif`;
        ctx.textAlign = "left";
        ctx.fillStyle = "#67e8f9";
        ctx.fillText(
          `L${def.leptonNumber > 0 ? "+1" : "-1"}`,
          cx - half + 5,
          cy - half + Math.max(11, size * 0.22)
        );
      }
      ctx.font = `700 ${Math.round(size * 0.4)}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = pal.text;
      ctx.fillText(def.symbol, cx, cy + 2);
      ctx.textBaseline = "alphabetic";
      ctx.font = `400 ${Math.max(8, Math.round(size * 0.155))}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(226, 232, 240, 0.78)";
      const shortName = def.name.length > 10 ? def.name.split(" ")[0] : def.name;
      ctx.fillText(shortName, cx, cy + half - 5);
      ctx.restore();
    }
    drawEffects(ctx, state) {
      for (const s of state.sparks) {
        const alpha = Math.max(0, 1 - s.age / s.maxAge);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const b of state.bursts) {
        const p = b.age / b.maxAge;
        const alpha = p < 0.2 ? p / 0.2 : Math.max(0, 1 - (p - 0.2) / 0.8);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 18px "ChakraPetch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#0b0f17";
        ctx.fillText(b.text, b.x + 1, b.y - p * 44 + 1);
        ctx.fillStyle = b.color;
        ctx.fillText(b.text, b.x, b.y - p * 44);
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    roundRectTop(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath();
    }
    roundRectBottom(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h - r);
      ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
      ctx.lineTo(x + r, y + h);
      ctx.arcTo(x, y + h, x, y + h - r, r);
      ctx.closePath();
    }
  };

  // src/physics/conservation.ts
  function evaluateVertex(recipe, slots) {
    const filledIndices = [];
    let chargeThirds = 0;
    let leptonNumber = 0;
    let bosonSlotIdx = -1;
    let bosonParticleId = null;
    const matterItems = [];
    for (let idx = 0; idx < slots.length; idx++) {
      const slot = slots[idx];
      if (slot.def.role === "boson") {
        bosonSlotIdx = idx;
        if (slot.tile) {
          bosonParticleId = slot.tile.particleId;
        }
      }
      if (!slot.tile) continue;
      filledIndices.push(idx);
      const def = PARTICLES[slot.tile.particleId];
      if (slot.def.role !== "boson") {
        chargeThirds += def.chargeThirds;
        leptonNumber += def.leptonNumber;
        matterItems.push({ idx, id: slot.tile.particleId, color: slot.tile.colorCharge });
      }
    }
    const allFilled = filledIndices.length === slots.length;
    const bosonOk = bosonParticleId === recipe.requiredBoson;
    const chargeOk = chargeThirds === recipe.targetChargeThirds;
    const leptonOk = leptonNumber === recipe.targetLeptonNumber;
    let colorOk = true;
    if (recipe.requireColorNeutral === "rgb") {
      const colors = matterItems.map((m) => m.color);
      const hasR = colors.includes("red");
      const hasG = colors.includes("green");
      const hasB = colors.includes("blue");
      colorOk = matterItems.length === 3 && hasR && hasG && hasB;
    } else if (recipe.requireColorNeutral === "pair") {
      const hasQuark = matterItems.some((m) => m.id === "t");
      const hasAnti = matterItems.some((m) => m.id === "t_bar");
      colorOk = hasQuark && hasAnti;
    }
    const sortedActual = matterItems.map((m) => m.id).sort();
    const sortedExpected = [...recipe.requiredMatterIds].sort();
    const compositionOk = sortedActual.length === sortedExpected.length && sortedActual.every((id, i) => id === sortedExpected[i]);
    if (!allFilled) {
      return {
        valid: false,
        chargeThirds,
        chargeOk,
        colorOk,
        leptonNumber,
        leptonOk,
        bosonOk,
        violation: null
      };
    }
    if (bosonOk && chargeOk && colorOk && leptonOk && compositionOk) {
      return {
        valid: true,
        chargeThirds,
        chargeOk: true,
        colorOk: true,
        leptonNumber,
        leptonOk: true,
        bosonOk: true,
        violation: null
      };
    }
    let violation;
    if (!bosonOk) {
      const expectedBoson = PARTICLES[recipe.requiredBoson];
      const gotBoson = bosonParticleId ? PARTICLES[bosonParticleId] : null;
      violation = {
        law: "boson",
        headline: "Wrong Force-Carrier Boson!",
        explanation: gotBoson ? `You placed a ${gotBoson.name} (${gotBoson.symbol}) in the Force Carrier slot, but this vertex needs a ${expectedBoson.name} (${expectedBoson.symbol}).` : `This Feynman vertex needs a ${expectedBoson.name} (${expectedBoson.symbol}) to mediate the interaction.`,
        fixHint: `Tap the Force Carrier slot to clear it, then route a ${expectedBoson.symbol} tile.`,
        badSlotIndices: bosonSlotIdx >= 0 ? [bosonSlotIdx] : []
      };
    } else if (!leptonOk) {
      violation = {
        law: "lepton",
        headline: "Lepton Number Not Conserved!",
        explanation: `Your particles add up to Lepton Number ${leptonNumber > 0 ? "+" + leptonNumber : leptonNumber}, but this vertex must equal ${recipe.targetLeptonNumber > 0 ? "+" + recipe.targetLeptonNumber : recipe.targetLeptonNumber}. Every Electron (L:+1) created in beta decay needs an Antineutrino (\u03BD\u0304\u2091, L:-1) to balance it!`,
        fixHint: "Check the cyan Lepton tiles: pair e\u207B (L:+1) with \u03BD\u0304\u2091 (L:-1) so L sums to 0.",
        badSlotIndices: matterItems.filter((m) => PARTICLES[m.id].family === "lepton").map((m) => m.idx)
      };
    } else if (!chargeOk) {
      const gotLabel = formatChargeThirds(chargeThirds);
      violation = {
        law: "charge",
        headline: "Electric Charge Mismatch!",
        explanation: `Your particles add up to electric charge ${gotLabel}, but "${recipe.resultName}" requires exactly ${recipe.targetChargeLabel}. Electric charge is always strictly conserved!`,
        fixHint: `Tap a mismatched slot to eject it and adjust your tiles so the charges sum to ${recipe.targetChargeLabel}.`,
        badSlotIndices: matterItems.map((m) => m.idx)
      };
    } else if (!colorOk) {
      const colorCounts = {};
      for (const m of matterItems) {
        colorCounts[m.color] = colorCounts[m.color] ?? [];
        colorCounts[m.color].push(m.idx);
      }
      const dupSlots = Object.values(colorCounts).filter((arr) => arr.length > 1).flat();
      violation = {
        law: "color",
        headline: "Color Charge Not Neutral!",
        explanation: 'Quarks carry Red, Green, or Blue color charge. Nature only allows "colorless" (white) combinations: you need one Red, one Green, and one Blue quark!',
        fixHint: "You have duplicate color dots! Tap one duplicate quark slot to clear it and pick the missing color.",
        badSlotIndices: dupSlots.length > 0 ? dupSlots : matterItems.map((m) => m.idx)
      };
    } else {
      violation = {
        law: "composition",
        headline: "Particle Combination Mismatch!",
        explanation: `The conservation totals are close, but "${recipe.resultName}" specifically requires: ${recipe.requiredMatterIds.map((id) => PARTICLES[id].symbol).join(" + ")}.`,
        fixHint: "Tap a slot that does not match the blueprint to swap it out safely.",
        badSlotIndices: matterItems.map((m) => m.idx)
      };
    }
    return {
      valid: false,
      chargeThirds,
      chargeOk,
      colorOk,
      leptonNumber,
      leptonOk,
      bosonOk,
      violation
    };
  }

  // src/ui/overlays.ts
  var OverlayController = class {
    cb;
    // Root screens / panels
    titleOverlay;
    hudBar;
    hudStageName;
    hudProgress;
    hudMass;
    hudScore;
    btnPause;
    btnMute;
    btnClearSlots;
    tutorialStrip;
    conservationBanner;
    consHeadline;
    consBody;
    consHint;
    wizardModal;
    wizardBadge;
    wizardTitle;
    wizardBody;
    wizardFormula;
    wizardRealWorld;
    wizardBtn;
    wizardSlides = [];
    wizardIdx = 0;
    wizardIsStageClear = false;
    glossaryModal;
    glossaryGrid;
    glossaryDetail;
    logModal;
    logList;
    stageGrid;
    selectedGlossaryId = "u";
    constructor(cb) {
      this.cb = cb;
      this.titleOverlay = this.el("title-overlay");
      this.hudBar = this.el("hud-bar");
      this.hudStageName = this.el("hud-stage");
      this.hudProgress = this.el("hud-progress");
      this.hudMass = this.el("hud-mass");
      this.hudScore = this.el("hud-score");
      this.btnPause = this.el("btn-pause");
      this.btnMute = this.el("btn-mute");
      this.btnClearSlots = this.el("btn-clear-slots");
      this.tutorialStrip = this.el("tutorial-strip");
      this.conservationBanner = this.el("conservation-banner");
      this.consHeadline = this.el("cons-headline");
      this.consBody = this.el("cons-body");
      this.consHint = this.el("cons-hint");
      this.wizardModal = this.el("wizard-modal");
      this.wizardBadge = this.el("wizard-badge");
      this.wizardTitle = this.el("wizard-title");
      this.wizardBody = this.el("wizard-body");
      this.wizardFormula = this.el("wizard-formula");
      this.wizardRealWorld = this.el("wizard-realworld");
      this.wizardBtn = this.el("wizard-next-btn");
      this.glossaryModal = this.el("glossary-modal");
      this.glossaryGrid = this.el("glossary-grid");
      this.glossaryDetail = this.el("glossary-detail");
      this.logModal = this.el("log-modal");
      this.logList = this.el("log-list");
      this.stageGrid = this.el("stage-grid");
      this.bindEvents();
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing DOM element #${id}`);
      return node;
    }
    bindEvents() {
      this.el("btn-start").addEventListener("click", () => this.cb.onStart());
      this.btnPause.addEventListener("click", () => this.cb.onTogglePause());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.btnClearSlots.addEventListener("click", () => this.cb.onClearAllSlots());
      this.el("btn-glossary").addEventListener("click", () => this.cb.onOpenGlossary());
      this.el("btn-log").addEventListener("click", () => this.cb.onOpenLog());
      this.el("btn-fix-mismatch").addEventListener("click", () => this.cb.onClearMismatch());
      this.wizardBtn.addEventListener("click", () => {
        if (this.wizardIdx < this.wizardSlides.length - 1) {
          this.wizardIdx++;
          this.renderWizardSlide();
        } else {
          this.hideWizard();
          if (this.wizardIsStageClear) {
            this.cb.onNextStage();
          } else {
            this.cb.onWizardDone();
          }
        }
      });
      this.el("btn-close-glossary").addEventListener("click", () => this.cb.onCloseGlossary());
      this.el("btn-close-log").addEventListener("click", () => this.cb.onCloseLog());
    }
    setTitleVisible(visible) {
      this.titleOverlay.classList.toggle("hidden", !visible);
      this.hudBar.classList.toggle("hidden", visible);
    }
    updateHud(params) {
      this.hudStageName.textContent = `S${params.stage.id}: ${params.stage.shortTitle}`;
      this.hudProgress.textContent = `${params.progress}/${params.stage.targetCompletions}`;
      this.hudMass.textContent = `${params.massU} u`;
      this.hudScore.textContent = `${params.score}`;
      this.btnPause.textContent = params.paused ? "Play" : "Pause";
      this.btnMute.textContent = params.muted ? "Audio: Off" : "Audio: On";
      this.btnClearSlots.disabled = !params.hasFilledSlots;
    }
    setTutorialTip(text) {
      if (!text) {
        this.tutorialStrip.classList.add("hidden");
        return;
      }
      this.tutorialStrip.textContent = text;
      this.tutorialStrip.classList.remove("hidden");
    }
    showConservationPause(violation) {
      if (!violation) {
        this.conservationBanner.classList.add("hidden");
        return;
      }
      this.consHeadline.textContent = violation.headline;
      this.consBody.textContent = violation.explanation;
      this.consHint.textContent = violation.fixHint;
      this.conservationBanner.classList.remove("hidden");
    }
    showWizard(slides, isStageClear = false) {
      this.wizardSlides = slides;
      this.wizardIdx = 0;
      this.wizardIsStageClear = isStageClear;
      this.renderWizardSlide();
      this.hudBar.classList.add("hidden");
      this.tutorialStrip.classList.add("hidden");
      this.wizardModal.classList.remove("hidden");
    }
    hideWizard() {
      this.wizardModal.classList.add("hidden");
      if (this.titleOverlay.classList.contains("hidden")) {
        this.hudBar.classList.remove("hidden");
      }
    }
    isWizardOpen() {
      return !this.wizardModal.classList.contains("hidden");
    }
    renderWizardSlide() {
      const slide = this.wizardSlides[this.wizardIdx];
      if (!slide) return;
      this.wizardBadge.textContent = slide.badge;
      this.wizardTitle.textContent = slide.title;
      this.wizardBody.textContent = slide.body;
      if (slide.formula) {
        this.wizardFormula.textContent = slide.formula;
        this.wizardFormula.classList.remove("hidden");
      } else {
        this.wizardFormula.classList.add("hidden");
      }
      if (slide.realWorld) {
        this.wizardRealWorld.textContent = slide.realWorld;
        this.wizardRealWorld.classList.remove("hidden");
      } else {
        this.wizardRealWorld.classList.add("hidden");
      }
      const isLast = this.wizardIdx >= this.wizardSlides.length - 1;
      if (!isLast) {
        this.wizardBtn.textContent = "Next \u2192";
      } else if (this.wizardIsStageClear) {
        this.wizardBtn.textContent = "Continue to Next Stage \u2192";
      } else {
        this.wizardBtn.textContent = "Start Curating";
      }
    }
    openGlossary(unlocked) {
      this.renderGlossary(unlocked);
      this.glossaryModal.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
    }
    isGlossaryOpen() {
      return !this.glossaryModal.classList.contains("hidden");
    }
    renderGlossary(unlocked) {
      this.glossaryGrid.innerHTML = "";
      const gridCells = Array.from(
        { length: 4 },
        () => Array.from({ length: 5 }, () => null)
      );
      for (const id of FUNDAMENTAL_17) {
        const pos = PARTICLES[id].tablePos;
        if (pos) gridCells[pos.row][pos.col] = id;
      }
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 5; c++) {
          const id = gridCells[r][c];
          const cell = document.createElement("button");
          cell.type = "button";
          if (!id) {
            cell.className = "sm-tile sm-empty";
            cell.disabled = true;
            this.glossaryGrid.appendChild(cell);
            continue;
          }
          const def = PARTICLES[id];
          const isUnlocked = unlocked.has(id);
          const pal2 = FAMILY_COLORS[def.family];
          cell.className = `sm-tile ${isUnlocked ? "unlocked" : "locked"} ${this.selectedGlossaryId === id ? "selected" : ""}`;
          cell.style.borderColor = isUnlocked ? pal2.border : "rgba(148,163,184,0.22)";
          cell.style.background = isUnlocked ? pal2.fill : "rgba(15,23,42,0.55)";
          cell.innerHTML = `
          <span class="sm-charge" style="color:${isUnlocked ? pal2.badge : "#64748b"}">${def.chargeLabel}</span>
          <span class="sm-sym" style="color:${isUnlocked ? pal2.text : "#64748b"}">${isUnlocked ? def.symbol : "?"}</span>
          <span class="sm-name">${isUnlocked ? def.name.split(" ")[0] : `Stage ${def.unlockStage}`}</span>
        `;
          cell.addEventListener("click", () => {
            this.selectedGlossaryId = id;
            this.renderGlossary(unlocked);
          });
          this.glossaryGrid.appendChild(cell);
        }
      }
      const sel = PARTICLES[this.selectedGlossaryId];
      const isSelUnlocked = unlocked.has(this.selectedGlossaryId);
      const pal = FAMILY_COLORS[sel.family];
      if (isSelUnlocked) {
        this.glossaryDetail.innerHTML = `
        <div class="detail-head">
          <span class="detail-pill" style="border-color:${pal.border};color:${pal.text};background:${pal.fill}">${sel.symbol}</span>
          <div>
            <h4>${sel.name} <span class="detail-fam">(${sel.family.toUpperCase()})</span></h4>
            <p class="detail-stats">Charge: <strong>${sel.chargeLabel}</strong> \u2022 Mass: <strong>${sel.massLabel}</strong> \u2022 Spin: <strong>${sel.spinLabel}</strong> \u2022 Lepton #: <strong>${sel.leptonNumber}</strong></p>
          </div>
        </div>
        <p class="detail-summary">${sel.summary}</p>
        <p class="detail-real"><strong>Real World:</strong> ${sel.realWorld}</p>
      `;
      } else {
        this.glossaryDetail.innerHTML = `
        <h4>Locked Fundamental Field</h4>
        <p class="detail-summary">Reach <strong>Stage ${sel.unlockStage}</strong> by clearing atomic mass milestones to unlock this particle in your Standard Model Periodic Table!</p>
      `;
      }
    }
    openLog(entries, currentStage, highestStage) {
      this.logList.innerHTML = "";
      if (entries.length === 0) {
        this.logList.innerHTML = '<div class="log-empty">No detector events recorded yet. Assemble your first valid Feynman vertex!</div>';
      } else {
        for (const e of entries.slice(0, 14)) {
          const row = document.createElement("div");
          row.className = "log-row";
          row.innerHTML = `
          <span class="log-sym">${e.resultSymbol}</span>
          <div class="log-info">
            <div class="log-title">${e.resultName} <span class="log-mass">+${e.massGainU} u</span></div>
            <div class="log-note">${e.detectorNote}</div>
          </div>
        `;
          this.logList.appendChild(row);
        }
      }
      this.stageGrid.innerHTML = "";
      for (const s of STAGES) {
        const btn = document.createElement("button");
        btn.type = "button";
        const unlocked = s.id <= highestStage;
        btn.className = `stage-chip ${s.id === currentStage ? "active" : ""} ${unlocked ? "" : "locked"}`;
        btn.disabled = !unlocked;
        btn.innerHTML = `<strong>S${s.id}</strong><span>${s.shortTitle}</span>`;
        btn.addEventListener("click", () => {
          this.closeLog();
          this.cb.onSelectStage(s.id);
        });
        this.stageGrid.appendChild(btn);
      }
      this.logModal.classList.remove("hidden");
    }
    closeLog() {
      this.logModal.classList.add("hidden");
    }
    isLogOpen() {
      return !this.logModal.classList.contains("hidden");
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestStage: 1,
    totalScore: 0,
    totalMassU: 0,
    unlockedParticles: ["u", "d", "g", "p+"],
    completedVertices: 0
  };
  var QuantumVertexGame = class {
    renderer;
    sound;
    overlays;
    screen = "title";
    saveData = structuredClone(DEFAULT_SAVE);
    unlockedSet = new Set(DEFAULT_SAVE.unlockedParticles);
    currentStage = STAGES[0];
    stageProgress = 0;
    recipeIndex = 0;
    score = 0;
    massU = 0;
    paused = false;
    conservationPause = false;
    gateDivert = false;
    // Manual by default so learners choose tiles intentionally; toggleable with [G] or click
    time = 0;
    conveyorOffset = 0;
    spawnTimer = 0;
    nextTileUid = 1;
    nextLogId = 1;
    tiles = [];
    slots = [];
    lastCheck = {
      valid: false,
      chargeThirds: 0,
      chargeOk: false,
      colorOk: false,
      leptonNumber: 0,
      leptonOk: true,
      bosonOk: false,
      violation: null
    };
    gridFlash = 0;
    gridFlashColor = "#38bdf8";
    bursts = [];
    sparks = [];
    curatorLog = [];
    // Pointer & Drag state
    dragState = null;
    isCoarsePointer = false;
    lastRafTime = 0;
    gamepadPrevButtons = [];
    constructor() {
      const canvas = document.getElementById("game-canvas");
      this.renderer = new QuantumRenderer(canvas);
      this.sound = new SoundController();
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      this.overlays = new OverlayController({
        onStart: () => this.startGame(),
        onTogglePause: () => {
          this.sound.playClick();
          if (this.conservationPause) {
            this.clearMismatchedSlots();
          } else {
            this.paused = !this.paused;
            this.syncHud();
          }
        },
        onToggleMute: () => {
          this.sound.toggleMute();
          this.syncHud();
        },
        onClearMismatch: () => this.clearMismatchedSlots(),
        onClearAllSlots: () => {
          this.sound.playEject();
          this.clearSlots();
        },
        onWizardDone: () => {
          this.sound.playClick();
          this.paused = false;
          this.updateTutorialStrip();
          this.syncHud();
        },
        onNextStage: () => {
          this.sound.playClick();
          const nextId = Math.min(STAGES.length, this.currentStage.id + 1);
          if (this.currentStage.id < STAGES.length) {
            this.loadStage(nextId, true);
          } else {
            this.loadStage(1, false);
          }
        },
        onReplayStage: () => {
          this.sound.playClick();
          this.loadStage(this.currentStage.id, false);
        },
        onSelectStage: (stageId) => {
          this.sound.playClick();
          this.loadStage(stageId, true);
        },
        onOpenGlossary: () => {
          this.sound.playClick();
          this.overlays.openGlossary(this.unlockedSet);
        },
        onCloseGlossary: () => {
          this.sound.playClick();
          this.overlays.closeGlossary();
        },
        onOpenLog: () => {
          this.sound.playClick();
          this.overlays.openLog(this.curatorLog, this.currentStage.id, this.saveData.highestStage);
        },
        onCloseLog: () => {
          this.sound.playClick();
          this.overlays.closeLog();
        }
      });
      this.setupRecipe(this.currentStage.recipes[0]);
      this.seedInitialConveyor();
      this.bindInputs(canvas);
      this.exposeWindowHandle();
      window.addEventListener("resize", () => this.handleResize());
      this.handleResize();
    }
    async init() {
      await document.fonts?.ready;
      void this.sound.init();
      await this.hydrateSave();
      registerAutoSave(
        () => ({
          qvg_save_v1: this.buildSaveSnapshot()
        }),
        { intervalMs: 12e3 }
      );
      this.syncHud();
      this.lastRafTime = performance.now();
      requestAnimationFrame((now) => this.loop(now));
    }
    async hydrateSave() {
      try {
        const raw = await loadState("qvg_save_v1", null);
        if (raw && typeof raw === "object") {
          this.saveData = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            highestStage: Number.isFinite(raw.highestStage) ? Math.max(1, Math.min(STAGES.length, Number(raw.highestStage))) : 1,
            totalScore: Number.isFinite(raw.totalScore) ? Math.max(0, Number(raw.totalScore)) : 0,
            totalMassU: Number.isFinite(raw.totalMassU) ? Math.max(0, Number(raw.totalMassU)) : 0,
            completedVertices: Number.isFinite(raw.completedVertices) ? Math.max(0, Number(raw.completedVertices)) : 0,
            unlockedParticles: Array.isArray(raw.unlockedParticles) ? raw.unlockedParticles : [...DEFAULT_SAVE.unlockedParticles]
          };
          this.unlockedSet = new Set(this.saveData.unlockedParticles);
        }
      } catch {
        this.saveData = structuredClone(DEFAULT_SAVE);
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        highestStage: this.saveData.highestStage,
        totalScore: Math.max(this.saveData.totalScore, this.score),
        totalMassU: Math.max(this.saveData.totalMassU, this.massU),
        unlockedParticles: Array.from(this.unlockedSet),
        completedVertices: this.saveData.completedVertices
      };
    }
    persistCheckpoint() {
      void saveState("qvg_save_v1", this.buildSaveSnapshot());
    }
    startGame() {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.screen = "playing";
      this.overlays.setTitleVisible(false);
      this.loadStage(1, true);
    }
    loadStage(stageId, showIntroWizard) {
      const stage = getStageById(stageId);
      this.currentStage = stage;
      this.stageProgress = 0;
      this.recipeIndex = 0;
      this.conservationPause = false;
      this.overlays.showConservationPause(null);
      this.screen = "playing";
      for (const pid of stage.unlocks) {
        this.unlockedSet.add(pid);
      }
      this.setupRecipe(stage.recipes[0]);
      this.tiles = [];
      this.seedInitialConveyor();
      this.handleResize();
      if (showIntroWizard && stage.introWizard.length > 0) {
        this.paused = true;
        this.overlays.showWizard(stage.introWizard, false);
      } else {
        this.paused = false;
      }
      this.updateTutorialStrip();
      this.syncHud();
    }
    get activeRecipe() {
      return this.currentStage.recipes[this.recipeIndex % this.currentStage.recipes.length];
    }
    setupRecipe(recipe) {
      this.slots = recipe.slots.map((def) => ({
        def,
        tile: null,
        highlight: 0,
        errorFlash: 0
      }));
      this.lastCheck = evaluateVertex(recipe, this.slots);
    }
    seedInitialConveyor() {
      const initialProgress = [0.12, 0.36, 0.6];
      for (const p of initialProgress) {
        this.spawnConveyorTile(p);
      }
      this.spawnTimer = 0.6;
    }
    spawnConveyorTile(startProgress = 0.02) {
      const recipe = this.activeRecipe;
      const pool = this.currentStage.spawnPool;
      let chosenId = null;
      const missingIds = this.computeMissingNeededParticles(recipe);
      if (missingIds.length > 0 && Math.random() < 0.68) {
        chosenId = missingIds[Math.floor(Math.random() * missingIds.length)];
      }
      if (!chosenId) {
        const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
        let roll = Math.random() * totalWeight;
        chosenId = pool[0].particleId;
        for (const item of pool) {
          roll -= item.weight;
          if (roll <= 0) {
            chosenId = item.particleId;
            break;
          }
        }
      }
      const def = PARTICLES[chosenId];
      let colorCharge = "none";
      if (def.hasColor) {
        if (chosenId === "t_bar") {
          colorCharge = "antired";
        } else if (recipe.requireColorNeutral === "rgb") {
          const usedColors = new Set(
            this.slots.filter((s) => s.tile && PARTICLES[s.tile.particleId].hasColor).map((s) => s.tile.colorCharge)
          );
          const rgb = ["red", "green", "blue"];
          const missingColors = rgb.filter((c) => !usedColors.has(c));
          if (missingColors.length > 0 && Math.random() < 0.78) {
            colorCharge = missingColors[Math.floor(Math.random() * missingColors.length)];
          } else {
            colorCharge = rgb[Math.floor(Math.random() * rgb.length)];
          }
        } else {
          colorCharge = "red";
        }
      }
      this.tiles.push({
        uid: this.nextTileUid++,
        particleId: chosenId,
        colorCharge,
        progress: startProgress,
        x: 0,
        y: 0,
        scale: 1,
        pulse: 0,
        dragging: false
      });
    }
    computeMissingNeededParticles(recipe) {
      const needed = [...recipe.requiredMatterIds, recipe.requiredBoson];
      const placed = this.slots.filter((s) => s.tile !== null).map((s) => s.tile.particleId);
      const remaining = [];
      const placedCopy = [...placed];
      for (const id of needed) {
        const idx = placedCopy.indexOf(id);
        if (idx >= 0) {
          placedCopy.splice(idx, 1);
        } else {
          remaining.push(id);
        }
      }
      return remaining;
    }
    handleResize() {
      this.renderer.resize(window.innerWidth, window.innerHeight, this.slots.length);
    }
    loop(now) {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      this.pollGamepad();
      this.sim(dt);
      this.renderFrame();
      requestAnimationFrame((t) => this.loop(t));
    }
    sim(dt) {
      if (dt <= 0) return;
      this.time += dt;
      this.gridFlash = Math.max(0, this.gridFlash - dt * 1.85);
      for (const slot of this.slots) {
        slot.highlight = Math.max(0, slot.highlight - dt * 2.5);
        if (!this.conservationPause) {
          slot.errorFlash = Math.max(0, slot.errorFlash - dt * 3);
        }
      }
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        this.bursts[i].age += dt;
        if (this.bursts[i].age >= this.bursts[i].maxAge) this.bursts.splice(i, 1);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.96;
        s.vy *= 0.96;
        if (s.age >= s.maxAge) this.sparks.splice(i, 1);
      }
      const modalOpen = this.overlays.isWizardOpen() || this.overlays.isGlossaryOpen() || this.overlays.isLogOpen();
      const conveyorRunning = this.screen === "title" || this.screen === "playing" && !this.paused && !this.conservationPause && !modalOpen;
      this.sound.setConveyorHum(conveyorRunning && this.screen === "playing");
      if (!conveyorRunning) return;
      const speed = this.screen === "title" ? 0.055 : this.currentStage.conveyorSpeed;
      this.conveyorOffset += dt * speed * 4.5;
      for (let i = this.tiles.length - 1; i >= 0; i--) {
        const tile = this.tiles[i];
        if (tile.dragging) continue;
        const prevP = tile.progress;
        tile.progress += speed * dt;
        if (this.screen === "playing" && this.gateDivert && prevP < 0.76 && tile.progress >= 0.76) {
          if (this.routeTileToSlot(tile.uid)) {
            continue;
          }
        }
        if (tile.progress >= 1.03) {
          this.tiles.splice(i, 1);
        }
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.tiles.length < 7) {
        const leftmost = this.tiles.reduce((min, t) => Math.min(min, t.progress), 1);
        if (leftmost > 0.14) {
          this.spawnConveyorTile(0.01);
          this.spawnTimer = this.currentStage.spawnInterval;
        }
      }
    }
    renderFrame() {
      this.renderer.render({
        time: this.time,
        conveyorOffset: this.conveyorOffset,
        paused: this.paused,
        conservationPause: this.conservationPause,
        gateDivert: this.gateDivert,
        recipe: this.activeRecipe,
        tiles: this.tiles,
        slots: this.slots,
        check: this.lastCheck,
        gridFlash: this.gridFlash,
        gridFlashColor: this.gridFlashColor,
        dragTile: this.dragState ? {
          tile: this.dragState.tile,
          x: this.dragState.x,
          y: this.dragState.y,
          hoverSlotIdx: this.dragState.hoverSlotIdx
        } : null,
        bursts: this.bursts,
        sparks: this.sparks,
        showHints: this.currentStage.id <= 2 || this.stageProgress === 0,
        isCoarsePointer: this.isCoarsePointer
      });
    }
    routeTileToSlot(tileUid, preferredSlotIdx) {
      if (this.screen !== "playing" || this.conservationPause) return false;
      const tileIdx = this.tiles.findIndex((t) => t.uid === tileUid);
      if (tileIdx < 0) return false;
      const tile = this.tiles[tileIdx];
      const def = PARTICLES[tile.particleId];
      let targetIdx = -1;
      if (preferredSlotIdx !== void 0 && preferredSlotIdx >= 0 && preferredSlotIdx < this.slots.length) {
        targetIdx = preferredSlotIdx;
      } else {
        if (def.family === "boson" || def.family === "higgs") {
          targetIdx = this.slots.findIndex((s) => s.def.role === "boson" && !s.tile);
        }
        if (targetIdx < 0) {
          targetIdx = this.slots.findIndex((s) => s.def.role !== "boson" && !s.tile);
        }
        if (targetIdx < 0) {
          targetIdx = this.slots.findIndex((s) => !s.tile);
        }
      }
      if (targetIdx < 0) return false;
      this.slots[targetIdx].tile = {
        particleId: tile.particleId,
        colorCharge: tile.colorCharge
      };
      this.slots[targetIdx].highlight = 1;
      this.slots[targetIdx].errorFlash = 0;
      this.tiles.splice(tileIdx, 1);
      this.sound.playPlace();
      if (navigator.vibrate) {
        try {
          navigator.vibrate(10);
        } catch {
        }
      }
      this.evaluateCurrentVertex();
      this.updateTutorialStrip();
      this.syncHud();
      return true;
    }
    evaluateCurrentVertex() {
      const recipe = this.activeRecipe;
      const check = evaluateVertex(recipe, this.slots);
      this.lastCheck = check;
      const allFilled = this.slots.every((s) => s.tile !== null);
      if (!allFilled) {
        this.conservationPause = false;
        this.overlays.showConservationPause(null);
        return;
      }
      if (check.valid) {
        this.onVertexSuccess(recipe);
      } else if (check.violation) {
        this.conservationPause = true;
        this.sound.playPauseAlert();
        for (const badIdx of check.violation.badSlotIndices) {
          if (this.slots[badIdx]) this.slots[badIdx].errorFlash = 1;
        }
        this.overlays.showConservationPause(check.violation);
        this.syncHud();
      }
    }
    onVertexSuccess(recipe) {
      this.sound.playChime();
      this.gridFlash = 1;
      this.gridFlashColor = "#38bdf8";
      this.score += recipe.scoreReward;
      this.massU += recipe.massGainU;
      this.stageProgress += 1;
      this.saveData.completedVertices += 1;
      this.curatorLog.unshift({
        id: this.nextLogId++,
        stageId: this.currentStage.id,
        resultSymbol: recipe.resultSymbol,
        resultName: recipe.resultName,
        detectorNote: recipe.detectorNote,
        massGainU: recipe.massGainU
      });
      const cx = this.renderer.layout.chamberX + this.renderer.layout.chamberW * 0.5;
      const cy = this.renderer.layout.chamberY + this.renderer.layout.chamberH * 0.45;
      this.bursts.push({
        x: cx,
        y: cy,
        text: `${recipe.resultSymbol} ${recipe.resultName}  +${recipe.scoreReward}`,
        color: "#34d399",
        age: 0,
        maxAge: 1.5
      });
      const sparkColors = ["#38bdf8", "#facc15", "#34d399", "#fb7185", "#c084fc"];
      for (let i = 0; i < 24; i++) {
        const ang = Math.PI * 2 * i / 24 + Math.random() * 0.2;
        const spd = 70 + Math.random() * 140;
        this.sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 2.5 + Math.random() * 2.5,
          color: sparkColors[i % sparkColors.length],
          age: 0,
          maxAge: 0.65 + Math.random() * 0.35
        });
      }
      if (navigator.vibrate) {
        try {
          navigator.vibrate([15, 30, 15]);
        } catch {
        }
      }
      if (this.stageProgress >= this.currentStage.targetCompletions) {
        this.sound.playStageClear();
        this.screen = "stage_clear";
        if (this.currentStage.id < STAGES.length) {
          this.saveData.highestStage = Math.max(this.saveData.highestStage, this.currentStage.id + 1);
          const nextStage = getStageById(this.currentStage.id + 1);
          for (const pid of nextStage.unlocks) this.unlockedSet.add(pid);
        }
        this.persistCheckpoint();
        this.clearSlots();
        this.overlays.showWizard([this.currentStage.clearWizard], true);
      } else {
        this.recipeIndex += 1;
        this.setupRecipe(this.activeRecipe);
        this.handleResize();
        this.persistCheckpoint();
      }
      this.updateTutorialStrip();
      this.syncHud();
    }
    clearMismatchedSlots() {
      const bad = this.lastCheck.violation?.badSlotIndices ?? [];
      if (bad.length > 0) {
        for (const idx of bad) {
          if (this.slots[idx]) {
            this.slots[idx].tile = null;
            this.slots[idx].errorFlash = 0;
          }
        }
      } else {
        this.clearSlots();
      }
      this.conservationPause = false;
      this.overlays.showConservationPause(null);
      this.lastCheck = evaluateVertex(this.activeRecipe, this.slots);
      this.sound.playEject();
      this.syncHud();
    }
    clearSlots() {
      for (const s of this.slots) {
        s.tile = null;
        s.errorFlash = 0;
      }
      this.conservationPause = false;
      this.overlays.showConservationPause(null);
      this.lastCheck = evaluateVertex(this.activeRecipe, this.slots);
      this.syncHud();
    }
    updateTutorialStrip() {
      if (this.screen !== "playing" || this.overlays.isWizardOpen()) {
        this.overlays.setTutorialTip(null);
        return;
      }
      const verb = this.isCoarsePointer ? "Tap or drag" : "Click, drag, or press 1\u20134";
      if (this.currentStage.isTutorial && this.stageProgress === 0) {
        const filledQuarks = this.slots.filter((s) => s.def.role === "quark" && s.tile).length;
        const hasBoson = this.slots.some((s) => s.def.role === "boson" && s.tile);
        if (filledQuarks < 3) {
          this.overlays.setTutorialTip(
            `Tutorial: ${verb} 2 Up (u) + 1 Down (d) quarks with Red, Green & Blue dots into the Proton slots.`
          );
        } else if (!hasBoson) {
          this.overlays.setTutorialTip(
            "Great! Now route a violet Gluon (g) into the Force Carrier slot to bind your Proton!"
          );
        } else {
          this.overlays.setTutorialTip(null);
        }
      } else if (this.currentStage.id === 4) {
        this.overlays.setTutorialTip(
          "Beta Decay Tip: Route W\u207B into Weak Mediator, then p\u207A, e\u207B (L:+1), and \u03BD\u0304\u2091 (L:-1) so Charge=0 and Lepton#=0!"
        );
      } else {
        this.overlays.setTutorialTip(
          `${verb} particles from the conveyor into the Feynman Vertex slots. Tap a filled slot to remove it.`
        );
      }
    }
    syncHud() {
      this.overlays.updateHud({
        stage: this.currentStage,
        progress: this.stageProgress,
        massU: this.massU,
        score: this.score,
        paused: this.paused || this.conservationPause,
        muted: this.sound.isMuted(),
        hasFilledSlots: this.slots.some((s) => s.tile !== null)
      });
    }
    bindInputs(canvas) {
      canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        if (this.overlays.isWizardOpen() || this.overlays.isGlossaryOpen() || this.overlays.isLogOpen()) {
          return;
        }
        this.sound.unlockAndStartBgm();
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const { gateX, gateY, gateRadius } = this.renderer.layout;
        if (Math.hypot(px - gateX, py - gateY) <= gateRadius + 10) {
          this.gateDivert = !this.gateDivert;
          this.sound.playSwitch();
          return;
        }
        const slotPositions = this.renderer.layout.slotPositions;
        for (let i = 0; i < this.slots.length; i++) {
          const sp = slotPositions[i];
          if (!sp) continue;
          if (Math.abs(px - sp.x) <= sp.size * 0.56 && Math.abs(py - sp.y) <= sp.size * 0.56) {
            if (this.slots[i].tile) {
              this.slots[i].tile = null;
              this.slots[i].errorFlash = 0;
              this.conservationPause = false;
              this.overlays.showConservationPause(null);
              this.lastCheck = evaluateVertex(this.activeRecipe, this.slots);
              this.sound.playEject();
              this.updateTutorialStrip();
              this.syncHud();
              return;
            }
          }
        }
        if (this.conservationPause) return;
        const hitHalf = this.renderer.layout.tileSize * 0.58;
        for (let i = this.tiles.length - 1; i >= 0; i--) {
          const t = this.tiles[i];
          if (Math.abs(px - t.x) <= hitHalf && Math.abs(py - t.y) <= hitHalf) {
            t.dragging = true;
            this.dragState = {
              tile: t,
              startX: px,
              startY: py,
              x: px,
              y: py,
              moved: false,
              hoverSlotIdx: -1
            };
            canvas.setPointerCapture?.(e.pointerId);
            return;
          }
        }
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!this.dragState) return;
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        this.dragState.x = px;
        this.dragState.y = py;
        if (Math.hypot(px - this.dragState.startX, py - this.dragState.startY) > 10) {
          this.dragState.moved = true;
        }
        this.dragState.hoverSlotIdx = this.findNearestSlot(px, py);
      });
      const endDrag = () => {
        if (!this.dragState) return;
        const { tile, moved, hoverSlotIdx } = this.dragState;
        tile.dragging = false;
        this.dragState = null;
        if (!moved) {
          this.routeTileToSlot(tile.uid);
        } else if (hoverSlotIdx >= 0) {
          this.routeTileToSlot(tile.uid, hoverSlotIdx);
        }
      };
      canvas.addEventListener("pointerup", endDrag);
      canvas.addEventListener("pointercancel", endDrag);
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.code === "Space") {
          e.preventDefault();
          if (this.overlays.isWizardOpen()) {
            document.getElementById("wizard-next-btn")?.click();
            return;
          }
          if (this.conservationPause) {
            this.clearMismatchedSlots();
          } else {
            this.paused = !this.paused;
            this.sound.playClick();
            this.syncHud();
          }
        } else if (e.key === "g" || e.key === "G") {
          this.gateDivert = !this.gateDivert;
          this.sound.playSwitch();
        } else if (e.key === "t" || e.key === "T") {
          if (this.overlays.isGlossaryOpen()) this.overlays.closeGlossary();
          else this.overlays.openGlossary(this.unlockedSet);
        } else if (e.key === "l" || e.key === "L") {
          if (this.overlays.isLogOpen()) this.overlays.closeLog();
          else this.overlays.openLog(this.curatorLog, this.currentStage.id, this.saveData.highestStage);
        } else if (e.key === "m" || e.key === "M") {
          this.sound.toggleMute();
          this.syncHud();
        } else if (e.key >= "1" && e.key <= "4") {
          const slotIdx = Number(e.key) - 1;
          if (slotIdx < this.slots.length && this.tiles.length > 0 && !this.conservationPause) {
            const lead = [...this.tiles].sort((a, b) => b.progress - a.progress)[0];
            if (lead) this.routeTileToSlot(lead.uid, slotIdx);
          }
        }
      });
    }
    findNearestSlot(px, py) {
      const slotPositions = this.renderer.layout.slotPositions;
      let best = -1;
      let bestDist = Infinity;
      for (let i = 0; i < slotPositions.length; i++) {
        const sp = slotPositions[i];
        const d = Math.hypot(px - sp.x, py - sp.y);
        if (d < sp.size * 0.95 && d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => pressed[idx] && !this.gamepadPrevButtons[idx];
      if (this.screen === "title" && (justPressed(0) || justPressed(9))) {
        this.startGame();
      } else if (this.screen === "playing") {
        if (justPressed(0) && this.tiles.length > 0) {
          const lead = [...this.tiles].sort((a, b) => b.progress - a.progress)[0];
          if (lead) this.routeTileToSlot(lead.uid);
        }
        if (justPressed(1)) {
          this.clearMismatchedSlots();
        }
        if (justPressed(2)) {
          this.gateDivert = !this.gateDivert;
          this.sound.playSwitch();
        }
        if (justPressed(9)) {
          this.paused = !this.paused;
          this.syncHud();
        }
      }
      this.gamepadPrevButtons = pressed;
    }
    exposeWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            score: self.score,
            lives: 3,
            stage: self.currentStage.id,
            stageProgress: self.stageProgress,
            stageTarget: self.currentStage.targetCompletions,
            massU: self.massU,
            paused: self.paused,
            conservationPause: self.conservationPause,
            gateDivert: self.gateDivert,
            wizardOpen: self.overlays.isWizardOpen(),
            glossaryOpen: self.overlays.isGlossaryOpen(),
            logOpen: self.overlays.isLogOpen(),
            activeRecipe: self.activeRecipe.id,
            conveyorCount: self.tiles.length,
            filledSlots: self.slots.filter((s) => s.tile !== null).length,
            player: {
              x: self.renderer.layout.gateX,
              y: self.renderer.layout.gateY
            }
          };
        },
        sim(seconds) {
          const step = 1 / 60;
          let rem = Math.max(0, seconds);
          while (rem > 0) {
            const dt = Math.min(step, rem);
            self.sim(dt);
            rem -= dt;
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
          self.syncHud();
        },
        resume() {
          self.paused = false;
          self.syncHud();
        },
        startGame() {
          self.startGame();
        },
        selectStage(stageId) {
          self.loadStage(stageId, false);
        },
        routeTileToSlot(tileUid, slotIndex) {
          return self.routeTileToSlot(tileUid, slotIndex);
        },
        clearSlots() {
          self.clearSlots();
        }
      };
    }
  };
  var game = new QuantumVertexGame();
  void game.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9zb3VuZC50cyIsICIuLi9zcmMvZGF0YS9wYXJ0aWNsZXMudHMiLCAiLi4vc3JjL2RhdGEvc3RhZ2VzLnRzIiwgIi4uL3NyYy9lbmdpbmUvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3BoeXNpY3MvY29uc2VydmF0aW9uLnRzIiwgIi4uL3NyYy91aS9vdmVybGF5cy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBodW1Pc2M6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaHVtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdxdmdfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3F1YW50dW0ubXAzJyxcbiAgICAgIGNoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGltZS53YXYnLFxuICAgICAgcGxhY2U6ICdhc3NldHMvYXVkaW8vc2Z4X3BsYWNlLndhdicsXG4gICAgICBzd2l0Y2g6ICdhc3NldHMvYXVkaW8vc2Z4X3N3aXRjaC53YXYnLFxuICAgICAgcGF1c2VBbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfcGF1c2VfYWxlcnQud2F2JyxcbiAgICAgIHN0YWdlQ2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YWdlX2NsZWFyLndhdicsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIGVqZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9lamVjdC53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzUsIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgICB0aGlzLmVuc3VyZUNvbnZleW9ySHVtKCk7XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZUNvbnZleW9ySHVtKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBzZnhCdXMgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEJ1cyB8fCB0aGlzLmh1bU9zYykgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnZhbHVlID0gNjg7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAxNDA7XG4gICAgICBnYWluLmdhaW4udmFsdWUgPSAwLjA7XG4gICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qoc2Z4QnVzKTtcbiAgICAgIG9zYy5zdGFydCgpO1xuICAgICAgdGhpcy5odW1Pc2MgPSBvc2M7XG4gICAgICB0aGlzLmh1bUdhaW4gPSBnYWluO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGlmIEF1ZGlvQ29udGV4dCBub3QgcmVhZHkgeWV0XG4gICAgfVxuICB9XG5cbiAgc2V0Q29udmV5b3JIdW0oYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmh1bUdhaW4gfHwgIXRoaXMuYXVkaW8uY29udGV4dCkgcmV0dXJuO1xuICAgIGNvbnN0IHRhcmdldCA9IGFjdGl2ZSAmJiAhdGhpcy5hdWRpby5pc011dGVkKCkgPyAwLjAyMiA6IDAuMDtcbiAgICB0aGlzLmh1bUdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0LCB0aGlzLmF1ZGlvLmNvbnRleHQuY3VycmVudFRpbWUsIDAuMTIpO1xuICB9XG5cbiAgcGxheUNoaW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2hpbWUnLCB7IHZvbHVtZTogMC44NSwgcmF0ZTogMS4wLCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5UGxhY2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwbGFjZScsIHsgdm9sdW1lOiAwLjcsIHJhdGU6IDEuMCwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcGxheVN3aXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3N3aXRjaCcsIHsgdm9sdW1lOiAwLjYsIHJhdGU6IDEuMCwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheVBhdXNlQWxlcnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXVzZUFsZXJ0JywgeyB2b2x1bWU6IDAuNzgsIHJhdGU6IDEuMCB9KTtcbiAgfVxuXG4gIHBsYXlTdGFnZUNsZWFyKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3RhZ2VDbGVhcicsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41IH0pO1xuICB9XG5cbiAgcGxheUVqZWN0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZWplY3QnLCB7IHZvbHVtZTogMC42IH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmIChtdXRlZCkgdGhpcy5zZXRDb252ZXlvckh1bShmYWxzZSk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBQYXJ0aWNsZURlZiwgUGFydGljbGVJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBBUlRJQ0xFUzogUmVjb3JkPFBhcnRpY2xlSWQsIFBhcnRpY2xlRGVmPiA9IHtcbiAgLy8gPT09IFFVQVJLUyAoNiBGdW5kYW1lbnRhbCBGaWVsZHMgXHUyMDE0IFdhcm0gQW1iZXIgLyBDb3JhbCkgPT09XG4gIHU6IHtcbiAgICBpZDogJ3UnLFxuICAgIHN5bWJvbDogJ3UnLFxuICAgIG5hbWU6ICdVcCBRdWFyaycsXG4gICAgZmFtaWx5OiAncXVhcmsnLFxuICAgIGNoYXJnZVRoaXJkczogMixcbiAgICBjaGFyZ2VMYWJlbDogJysyLzMnLFxuICAgIGxlcHRvbk51bWJlcjogMCxcbiAgICBoYXNDb2xvcjogdHJ1ZSxcbiAgICBtYXNzTGFiZWw6ICcyLjIgTWVWL2NcdTAwQjInLFxuICAgIHNwaW5MYWJlbDogJzEvMicsXG4gICAgdGFibGVQb3M6IHsgcm93OiAwLCBjb2w6IDAgfSxcbiAgICBzdW1tYXJ5OiAnTGlnaHRlc3QgcG9zaXRpdmVseSBjaGFyZ2VkIHF1YXJrLiBUd28gVXAgcXVhcmtzIGFuZCBvbmUgRG93biBxdWFyayBidWlsZCBldmVyeSBQcm90b24uJyxcbiAgICByZWFsV29ybGQ6ICdNYWtlcyB1cCB0aGUgbWFqb3JpdHkgb2YgdGhlIHBvc2l0aXZlIGNoYXJnZSBpbiBldmVyeSBhdG9tIG9mIHlvdXIgYm9keSBhbmQgdGhlIFN1bi4nLFxuICAgIHVubG9ja1N0YWdlOiAxLFxuICB9LFxuICBkOiB7XG4gICAgaWQ6ICdkJyxcbiAgICBzeW1ib2w6ICdkJyxcbiAgICBuYW1lOiAnRG93biBRdWFyaycsXG4gICAgZmFtaWx5OiAncXVhcmsnLFxuICAgIGNoYXJnZVRoaXJkczogLTEsXG4gICAgY2hhcmdlTGFiZWw6ICctMS8zJyxcbiAgICBsZXB0b25OdW1iZXI6IDAsXG4gICAgaGFzQ29sb3I6IHRydWUsXG4gICAgbWFzc0xhYmVsOiAnNC43IE1lVi9jXHUwMEIyJyxcbiAgICBzcGluTGFiZWw6ICcxLzInLFxuICAgIHRhYmxlUG9zOiB7IHJvdzogMSwgY29sOiAwIH0sXG4gICAgc3VtbWFyeTogJ0xpZ2h0IG5lZ2F0aXZlbHkgY2hhcmdlZCBxdWFyay4gVHdvIERvd24gcXVhcmtzIGFuZCBvbmUgVXAgcXVhcmsgZm9ybSBhIG5ldXRyYWwgTmV1dHJvbi4nLFxuICAgIHJlYWxXb3JsZDogJ0luc2lkZSByYWRpb2FjdGl2ZSBudWNsZWksIGEgRG93biBxdWFyayBjYW4gZmxpcCBpbnRvIGFuIFVwIHF1YXJrIGR1cmluZyBiZXRhIGRlY2F5IScsXG4gICAgdW5sb2NrU3RhZ2U6IDEsXG4gIH0sXG4gIGM6IHtcbiAgICBpZDogJ2MnLFxuICAgIHN5bWJvbDogJ2MnLFxuICAgIG5hbWU6ICdDaGFybSBRdWFyaycsXG4gICAgZmFtaWx5OiAncXVhcmsnLFxuICAgIGNoYXJnZVRoaXJkczogMixcbiAgICBjaGFyZ2VMYWJlbDogJysyLzMnLFxuICAgIGxlcHRvbk51bWJlcjogMCxcbiAgICBoYXNDb2xvcjogdHJ1ZSxcbiAgICBtYXNzTGFiZWw6ICcxLjI4IEdlVi9jXHUwMEIyJyxcbiAgICBzcGluTGFiZWw6ICcxLzInLFxuICAgIHRhYmxlUG9zOiB7IHJvdzogMCwgY29sOiAxIH0sXG4gICAgc3VtbWFyeTogJ0EgaGVhdmllciAybmQtZ2VuZXJhdGlvbiBjb3VzaW4gb2YgdGhlIFVwIHF1YXJrIHdpdGggdGhlIHNhbWUgKzIvMyBlbGVjdHJpYyBjaGFyZ2UuJyxcbiAgICByZWFsV29ybGQ6ICdDcmVhdGVkIGluIGhpZ2gtZW5lcmd5IHBhcnRpY2xlIGNvbGxpZGVycyBhbmQgY29zbWljLXJheSBzaG93ZXJzIGluIEVhcnRoXHUyMDE5cyB1cHBlciBhdG1vc3BoZXJlLicsXG4gICAgdW5sb2NrU3RhZ2U6IDUsXG4gIH0sXG4gIHM6IHtcbiAgICBpZDogJ3MnLFxuICAgIHN5bWJvbDogJ3MnLFxuICAgIG5hbWU6ICdTdHJhbmdlIFF1YXJrJyxcbiAgICBmYW1pbHk6ICdxdWFyaycsXG4gICAgY2hhcmdlVGhpcmRzOiAtMSxcbiAgICBjaGFyZ2VMYWJlbDogJy0xLzMnLFxuICAgIGxlcHRvbk51bWJlcjogMCxcbiAgICBoYXNDb2xvcjogdHJ1ZSxcbiAgICBtYXNzTGFiZWw6ICc5NiBNZVYvY1x1MDBCMicsXG4gICAgc3BpbkxhYmVsOiAnMS8yJyxcbiAgICB0YWJsZVBvczogeyByb3c6IDEsIGNvbDogMSB9LFxuICAgIHN1bW1hcnk6ICdBIGhlYXZpZXIgMm5kLWdlbmVyYXRpb24gY291c2luIG9mIHRoZSBEb3duIHF1YXJrIHdpdGggLTEvMyBlbGVjdHJpYyBjaGFyZ2UuJyxcbiAgICByZWFsV29ybGQ6ICdQaHlzaWNpc3RzIHN0dWR5IHN0cmFuZ2UgcXVhcmtzIGluc2lkZSB1bHRyYS1kZW5zZSBuZXV0cm9uIHN0YXIgY29yZXMgYW5kIGNvbGxpZGVyIGRldGVjdG9ycy4nLFxuICAgIHVubG9ja1N0YWdlOiA1LFxuICB9LFxuICB0OiB7XG4gICAgaWQ6ICd0JyxcbiAgICBzeW1ib2w6ICd0JyxcbiAgICBuYW1lOiAnVG9wIFF1YXJrJyxcbiAgICBmYW1pbHk6ICdxdWFyaycsXG4gICAgY2hhcmdlVGhpcmRzOiAyLFxuICAgIGNoYXJnZUxhYmVsOiAnKzIvMycsXG4gICAgbGVwdG9uTnVtYmVyOiAwLFxuICAgIGhhc0NvbG9yOiB0cnVlLFxuICAgIG1hc3NMYWJlbDogJzE3MyBHZVYvY1x1MDBCMicsXG4gICAgc3BpbkxhYmVsOiAnMS8yJyxcbiAgICB0YWJsZVBvczogeyByb3c6IDAsIGNvbDogMiB9LFxuICAgIHN1bW1hcnk6ICdUaGUgaGVhdmllc3Qga25vd24gZWxlbWVudGFyeSBwYXJ0aWNsZVx1MjAxNGFsbW9zdCBhcyBoZWF2eSBhcyBhbiBlbnRpcmUgR29sZCBhdG9tIScsXG4gICAgcmVhbFdvcmxkOiAnQ291cGxlcyBtb3N0IHN0cm9uZ2x5IHRvIHRoZSBIaWdncyBmaWVsZCwgbWFraW5nIGl0IHRoZSBrZXkgcHJvYmUgZm9yIHVuZGVyc3RhbmRpbmcgaW5lcnRpYS4nLFxuICAgIHVubG9ja1N0YWdlOiA2LFxuICB9LFxuICBiOiB7XG4gICAgaWQ6ICdiJyxcbiAgICBzeW1ib2w6ICdiJyxcbiAgICBuYW1lOiAnQm90dG9tIFF1YXJrJyxcbiAgICBmYW1pbHk6ICdxdWFyaycsXG4gICAgY2hhcmdlVGhpcmRzOiAtMSxcbiAgICBjaGFyZ2VMYWJlbDogJy0xLzMnLFxuICAgIGxlcHRvbk51bWJlcjogMCxcbiAgICBoYXNDb2xvcjogdHJ1ZSxcbiAgICBtYXNzTGFiZWw6ICc0LjE4IEdlVi9jXHUwMEIyJyxcbiAgICBzcGluTGFiZWw6ICcxLzInLFxuICAgIHRhYmxlUG9zOiB7IHJvdzogMSwgY29sOiAyIH0sXG4gICAgc3VtbWFyeTogJ0hlYXZ5IDNyZC1nZW5lcmF0aW9uIHF1YXJrIHdpdGggLTEvMyBjaGFyZ2UgdGhhdCBoZWxwcyBzY2llbnRpc3RzIHN0dWR5IG1hdHRlciB2cy4gYW50aW1hdHRlci4nLFxuICAgIHJlYWxXb3JsZDogJ1VzZWQgYXQgcGFydGljbGUgbGFicyB0byB1bmRlcnN0YW5kIHdoeSB0aGUgZWFybHkgdW5pdmVyc2Uga2VwdCBtYXR0ZXIgaW5zdGVhZCBvZiB2YW5pc2hpbmcuJyxcbiAgICB1bmxvY2tTdGFnZTogNixcbiAgfSxcblxuICAvLyA9PT0gTEVQVE9OUyAoNiBGdW5kYW1lbnRhbCBGaWVsZHMgXHUyMDE0IENvb2wgQ3lhbiAvIFRlYWwpID09PVxuICAnZS0nOiB7XG4gICAgaWQ6ICdlLScsXG4gICAgc3ltYm9sOiAnZVx1MjA3QicsXG4gICAgbmFtZTogJ0VsZWN0cm9uJyxcbiAgICBmYW1pbHk6ICdsZXB0b24nLFxuICAgIGNoYXJnZVRoaXJkczogLTMsXG4gICAgY2hhcmdlTGFiZWw6ICctMScsXG4gICAgbGVwdG9uTnVtYmVyOiAxLFxuICAgIGhhc0NvbG9yOiBmYWxzZSxcbiAgICBtYXNzTGFiZWw6ICcwLjUxMSBNZVYvY1x1MDBCMicsXG4gICAgc3BpbkxhYmVsOiAnMS8yJyxcbiAgICB0YWJsZVBvczogeyByb3c6IDIsIGNvbDogMCB9LFxuICAgIHN1bW1hcnk6ICdMaWdodCwgbmVnYXRpdmVseSBjaGFyZ2VkIGxlcHRvbiB0aGF0IG9yYml0cyBhdG9taWMgbnVjbGVpIGFuZCBjYXJyaWVzIGVsZWN0cmljIGN1cnJlbnRzLicsXG4gICAgcmVhbFdvcmxkOiAnUG93ZXJzIGFsbCBjaGVtaXN0cnksIHNtYXJ0cGhvbmVzLCBjb21wdXRlcnMsIGFuZCB0aGUgY2hlbWljYWwgYm9uZHMgaG9sZGluZyBtb2xlY3VsZXMgdG9nZXRoZXIuJyxcbiAgICB1bmxvY2tTdGFnZTogMyxcbiAgfSxcbiAgdmU6IHtcbiAgICBpZDogJ3ZlJyxcbiAgICBzeW1ib2w6ICdcdTAzQkRcdTIwOTEnLFxuICAgIG5hbWU6ICdFbGVjdHJvbiBOZXV0cmlubycsXG4gICAgZmFtaWx5OiAnbGVwdG9uJyxcbiAgICBjaGFyZ2VUaGlyZHM6IDAsXG4gICAgY2hhcmdlTGFiZWw6ICcwJyxcbiAgICBsZXB0b25OdW1iZXI6IDEsXG4gICAgaGFzQ29sb3I6IGZhbHNlLFxuICAgIG1hc3NMYWJlbDogJzwgMSBlVi9jXHUwMEIyJyxcbiAgICBzcGluTGFiZWw6ICcxLzInLFxuICAgIHRhYmxlUG9zOiB7IHJvdzogMywgY29sOiAwIH0sXG4gICAgc3VtbWFyeTogJ0EgdGlueSwgbmV1dHJhbCBcImdob3N0IHBhcnRpY2xlXCIgdGhhdCByYXJlbHkgYnVtcHMgaW50byBtYXR0ZXIgYW5kIGNhcnJpZXMgTGVwdG9uIE51bWJlciArMS4nLFxuICAgIHJlYWxXb3JsZDogJ1RyaWxsaW9ucyBvZiBzb2xhciBuZXV0cmlub3MgcGFzcyBjbGVhbmx5IHRocm91Z2ggeW91ciBoYW5kIGV2ZXJ5IHNpbmdsZSBzZWNvbmQhJyxcbiAgICB1bmxvY2tTdGFnZTogNCxcbiAgfSxcbiAgJ211LSc6IHtcbiAgICBpZDogJ211LScsXG4gICAgc3ltYm9sOiAnXHUwM0JDXHUyMDdCJyxcbiAgICBuYW1lOiAnTXVvbicsXG4gICAgZmFtaWx5OiAnbGVwdG9uJyxcbiAgICBjaGFyZ2VUaGlyZHM6IC0zLFxuICAgIGNoYXJnZUxhYmVsOiAnLTEnLFxuICAgIGxlcHRvbk51bWJlcjogMSxcbiAgICBoYXNDb2xvcjogZmFsc2UsXG4gICAgbWFzc0xhYmVsOiAnMTA1LjcgTWVWL2NcdTAwQjInLFxuICAgIHNwaW5MYWJlbDogJzEvMicsXG4gICAgdGFibGVQb3M6IHsgcm93OiAyLCBjb2w6IDEgfSxcbiAgICBzdW1tYXJ5OiAnQSBoZWF2eSBjb3VzaW4gb2YgdGhlIGVsZWN0cm9uICh+MjAweCBoZWF2aWVyKSB0aGF0IGRlY2F5cyBpbiB0d28gbWlsbGlvbnRocyBvZiBhIHNlY29uZC4nLFxuICAgIHJlYWxXb3JsZDogJ0Nvc21pYy1yYXkgbXVvbnMgYXJlIHVzZWQgdG8gWC1yYXkgdm9sY2Fub2VzIGFuZCBkaXNjb3ZlciBoaWRkZW4gY2hhbWJlcnMgaW5zaWRlIHB5cmFtaWRzIScsXG4gICAgdW5sb2NrU3RhZ2U6IDUsXG4gIH0sXG4gIHZtdToge1xuICAgIGlkOiAndm11JyxcbiAgICBzeW1ib2w6ICdcdTAzQkRfXHUwM0JDJyxcbiAgICBuYW1lOiAnTXVvbiBOZXV0cmlubycsXG4gICAgZmFtaWx5OiAnbGVwdG9uJyxcbiAgICBjaGFyZ2VUaGlyZHM6IDAsXG4gICAgY2hhcmdlTGFiZWw6ICcwJyxcbiAgICBsZXB0b25OdW1iZXI6IDEsXG4gICAgaGFzQ29sb3I6IGZhbHNlLFxuICAgIG1hc3NMYWJlbDogJzwgMC4xNyBNZVYvY1x1MDBCMicsXG4gICAgc3BpbkxhYmVsOiAnMS8yJyxcbiAgICB0YWJsZVBvczogeyByb3c6IDMsIGNvbDogMSB9LFxuICAgIHN1bW1hcnk6ICdOZXV0cmFsIHBhcnRuZXIgdG8gdGhlIE11b24sIGJhbGFuY2luZyBsZXB0b24gbnVtYmVyIGluIHdlYWstZm9yY2UgaW50ZXJhY3Rpb25zLicsXG4gICAgcmVhbFdvcmxkOiAnU3R1ZGllZCBpbiBkZWVwIHVuZGVyZ3JvdW5kIG5ldXRyaW5vIHRlbGVzY29wZXMgdG8gdHJhY2sgZGlzdGFudCBzdXBlcm5vdmFlLicsXG4gICAgdW5sb2NrU3RhZ2U6IDUsXG4gIH0sXG4gICd0YXUtJzoge1xuICAgIGlkOiAndGF1LScsXG4gICAgc3ltYm9sOiAnXHUwM0M0XHUyMDdCJyxcbiAgICBuYW1lOiAnVGF1JyxcbiAgICBmYW1pbHk6ICdsZXB0b24nLFxuICAgIGNoYXJnZVRoaXJkczogLTMsXG4gICAgY2hhcmdlTGFiZWw6ICctMScsXG4gICAgbGVwdG9uTnVtYmVyOiAxLFxuICAgIGhhc0NvbG9yOiBmYWxzZSxcbiAgICBtYXNzTGFiZWw6ICcxLjc4IEdlVi9jXHUwMEIyJyxcbiAgICBzcGluTGFiZWw6ICcxLzInLFxuICAgIHRhYmxlUG9zOiB7IHJvdzogMiwgY29sOiAyIH0sXG4gICAgc3VtbWFyeTogJ1RoZSBoZWF2aWVzdCBsZXB0b25cdTIwMTRhbG1vc3QgdHdpY2UgYXMgaGVhdnkgYXMgYSBQcm90b25cdTIwMTR3aXRoIGVsZWN0cmljIGNoYXJnZSAtMS4nLFxuICAgIHJlYWxXb3JsZDogJ0hlbHBzIHBoeXNpY2lzdHMgdGVzdCB3aGV0aGVyIGFsbCB0aHJlZSBsZXB0b24gZ2VuZXJhdGlvbnMgYmVoYXZlIGlkZW50aWNhbGx5IHVuZGVyIGZvcmNlcy4nLFxuICAgIHVubG9ja1N0YWdlOiA2LFxuICB9LFxuICB2dGF1OiB7XG4gICAgaWQ6ICd2dGF1JyxcbiAgICBzeW1ib2w6ICdcdTAzQkRfXHUwM0M0JyxcbiAgICBuYW1lOiAnVGF1IE5ldXRyaW5vJyxcbiAgICBmYW1pbHk6ICdsZXB0b24nLFxuICAgIGNoYXJnZVRoaXJkczogMCxcbiAgICBjaGFyZ2VMYWJlbDogJzAnLFxuICAgIGxlcHRvbk51bWJlcjogMSxcbiAgICBoYXNDb2xvcjogZmFsc2UsXG4gICAgbWFzc0xhYmVsOiAnPCAxOCBNZVYvY1x1MDBCMicsXG4gICAgc3BpbkxhYmVsOiAnMS8yJyxcbiAgICB0YWJsZVBvczogeyByb3c6IDMsIGNvbDogMiB9LFxuICAgIHN1bW1hcnk6ICdOZXV0cmFsIHBhcnRuZXIgdG8gdGhlIFRhdSBsZXB0b24sIGNvbXBsZXRpbmcgdGhlIDNyZCBnZW5lcmF0aW9uIG9mIG1hdHRlci4nLFxuICAgIHJlYWxXb3JsZDogJ0RldGVjdGVkIGJ5IG9ic2VydmluZyB1bHRyYS1oaWdoLWVuZXJneSBjb3NtaWMgbmV1dHJpbm9zIGhpdHRpbmcgQW50YXJjdGljIGljZS4nLFxuICAgIHVubG9ja1N0YWdlOiA2LFxuICB9LFxuXG4gIC8vID09PSBGT1JDRS1DQVJSWUlORyBCT1NPTlMgKDQgRnVuZGFtZW50YWwgRmllbGRzIFx1MjAxNCBWaW9sZXQgLyBHb2xkKSA9PT1cbiAgZzoge1xuICAgIGlkOiAnZycsXG4gICAgc3ltYm9sOiAnZycsXG4gICAgbmFtZTogJ0dsdW9uJyxcbiAgICBmYW1pbHk6ICdib3NvbicsXG4gICAgY2hhcmdlVGhpcmRzOiAwLFxuICAgIGNoYXJnZUxhYmVsOiAnMCcsXG4gICAgbGVwdG9uTnVtYmVyOiAwLFxuICAgIGhhc0NvbG9yOiBmYWxzZSxcbiAgICBtYXNzTGFiZWw6ICcwIChNYXNzbGVzcyknLFxuICAgIHNwaW5MYWJlbDogJzEnLFxuICAgIHRhYmxlUG9zOiB7IHJvdzogMCwgY29sOiAzIH0sXG4gICAgc3VtbWFyeTogJ0NhcnJpZXIgb2YgdGhlIFN0cm9uZyBOdWNsZWFyIEZvcmNlLiBJdCBcImdsdWVzXCIgUmVkLCBHcmVlbiwgYW5kIEJsdWUgcXVhcmtzIGluc2lkZSBwcm90b25zIGFuZCBuZXV0cm9ucy4nLFxuICAgIHJlYWxXb3JsZDogJ092ZXIgOTglIG9mIHRoZSBtYXNzIG9mIG9yZGluYXJ5IG1hdHRlciBhY3R1YWxseSBjb21lcyBmcm9tIGdsdW9uIGJpbmRpbmcgZW5lcmd5IScsXG4gICAgdW5sb2NrU3RhZ2U6IDEsXG4gIH0sXG4gIGdhbW1hOiB7XG4gICAgaWQ6ICdnYW1tYScsXG4gICAgc3ltYm9sOiAnXHUwM0IzJyxcbiAgICBuYW1lOiAnUGhvdG9uJyxcbiAgICBmYW1pbHk6ICdib3NvbicsXG4gICAgY2hhcmdlVGhpcmRzOiAwLFxuICAgIGNoYXJnZUxhYmVsOiAnMCcsXG4gICAgbGVwdG9uTnVtYmVyOiAwLFxuICAgIGhhc0NvbG9yOiBmYWxzZSxcbiAgICBtYXNzTGFiZWw6ICcwIChNYXNzbGVzcyknLFxuICAgIHNwaW5MYWJlbDogJzEnLFxuICAgIHRhYmxlUG9zOiB7IHJvdzogMSwgY29sOiAzIH0sXG4gICAgc3VtbWFyeTogJ0NhcnJpZXIgb2YgdGhlIEVsZWN0cm9tYWduZXRpYyBGb3JjZS4gQmluZHMgZWxlY3Ryb25zIHRvIG51Y2xlaSBhbmQgdHJhdmVscyBhcyBsaWdodC4nLFxuICAgIHJlYWxXb3JsZDogJ0V2ZXJ5dGhpbmcgeW91IHNlZVx1MjAxNHN1bmxpZ2h0LCBXaS1GaSBzaWduYWxzLCByYWluYm93cywgYW5kIFgtcmF5c1x1MjAxNGlzIG1hZGUgb2YgcGhvdG9ucy4nLFxuICAgIHVubG9ja1N0YWdlOiAzLFxuICB9LFxuICAnWjAnOiB7XG4gICAgaWQ6ICdaMCcsXG4gICAgc3ltYm9sOiAnWlx1MjA3MCcsXG4gICAgbmFtZTogJ1ogQm9zb24nLFxuICAgIGZhbWlseTogJ2Jvc29uJyxcbiAgICBjaGFyZ2VUaGlyZHM6IDAsXG4gICAgY2hhcmdlTGFiZWw6ICcwJyxcbiAgICBsZXB0b25OdW1iZXI6IDAsXG4gICAgaGFzQ29sb3I6IGZhbHNlLFxuICAgIG1hc3NMYWJlbDogJzkxLjIgR2VWL2NcdTAwQjInLFxuICAgIHNwaW5MYWJlbDogJzEnLFxuICAgIHRhYmxlUG9zOiB7IHJvdzogMiwgY29sOiAzIH0sXG4gICAgc3VtbWFyeTogJ05ldXRyYWwgY2FycmllciBvZiB0aGUgV2VhayBOdWNsZWFyIEZvcmNlLiBMZXRzIHBhcnRpY2xlcyBzY2F0dGVyIHdpdGhvdXQgc3dhcHBpbmcgY2hhcmdlLicsXG4gICAgcmVhbFdvcmxkOiAnQWxsb3dzIG5ldXRyaW5vcyBmcm9tIHRoZSBTdW4gdG8gZ2VudGx5IG51ZGdlIGVsZWN0cm9ucyBpbnNpZGUgdW5kZXJncm91bmQgZGV0ZWN0b3JzLicsXG4gICAgdW5sb2NrU3RhZ2U6IDUsXG4gIH0sXG4gICdXLSc6IHtcbiAgICBpZDogJ1ctJyxcbiAgICBzeW1ib2w6ICdXXHUyMDdCJyxcbiAgICBuYW1lOiAnVyBCb3NvbicsXG4gICAgZmFtaWx5OiAnYm9zb24nLFxuICAgIGNoYXJnZVRoaXJkczogLTMsXG4gICAgY2hhcmdlTGFiZWw6ICctMScsXG4gICAgbGVwdG9uTnVtYmVyOiAwLFxuICAgIGhhc0NvbG9yOiBmYWxzZSxcbiAgICBtYXNzTGFiZWw6ICc4MC40IEdlVi9jXHUwMEIyJyxcbiAgICBzcGluTGFiZWw6ICcxJyxcbiAgICB0YWJsZVBvczogeyByb3c6IDMsIGNvbDogMyB9LFxuICAgIHN1bW1hcnk6ICdDaGFyZ2VkIGNhcnJpZXIgb2YgdGhlIFdlYWsgTnVjbGVhciBGb3JjZS4gQ2hhbmdlcyBxdWFyayBmbGF2b3JzIGR1cmluZyByYWRpb2FjdGl2ZSBiZXRhIGRlY2F5LicsXG4gICAgcmVhbFdvcmxkOiAnRHJpdmVzIG51Y2xlYXIgZnVzaW9uIGluIHRoZSBTdW4gYW5kIHBvd2VycyBDYXJib24tMTQgZGF0aW5nIGFuZCBtZWRpY2FsIFBFVCBzY2FubmVycy4nLFxuICAgIHVubG9ja1N0YWdlOiA0LFxuICB9LFxuXG4gIC8vID09PSBISUdHUyBGSUVMRCAoMTd0aCBGdW5kYW1lbnRhbCBGaWVsZCBcdTIwMTQgTHVtaW5vdXMgV2hpdGUgLyBHb2xkKSA9PT1cbiAgJ0gwJzoge1xuICAgIGlkOiAnSDAnLFxuICAgIHN5bWJvbDogJ0hcdTIwNzAnLFxuICAgIG5hbWU6ICdIaWdncyBCb3NvbicsXG4gICAgZmFtaWx5OiAnaGlnZ3MnLFxuICAgIGNoYXJnZVRoaXJkczogMCxcbiAgICBjaGFyZ2VMYWJlbDogJzAnLFxuICAgIGxlcHRvbk51bWJlcjogMCxcbiAgICBoYXNDb2xvcjogZmFsc2UsXG4gICAgbWFzc0xhYmVsOiAnMTI1IEdlVi9jXHUwMEIyJyxcbiAgICBzcGluTGFiZWw6ICcwJyxcbiAgICB0YWJsZVBvczogeyByb3c6IDAsIGNvbDogNCB9LFxuICAgIHN1bW1hcnk6ICdSaXBwbGUgaW4gdGhlIGludmlzaWJsZSBIaWdncyBGaWVsZCBmaWxsaW5nIGFsbCBvZiBzcGFjZSwgZ2l2aW5nIGVsZW1lbnRhcnkgcGFydGljbGVzIHRoZWlyIG1hc3MgKGluZXJ0aWEpLicsXG4gICAgcmVhbFdvcmxkOiAnV2l0aG91dCB0aGUgSGlnZ3MgZmllbGQsIGVsZWN0cm9ucyB3b3VsZCB6aXAgYXdheSBhdCBsaWdodCBzcGVlZCBhbmQgbm8gYXRvbXMgY291bGQgZXZlciBmb3JtIScsXG4gICAgdW5sb2NrU3RhZ2U6IDYsXG4gIH0sXG5cbiAgLy8gPT09IEFOVElQQVJUSUNMRVMgJiBDT01QT1NJVEVTIEZPUiBWRVJURVggUFVaWkxFUyA9PT1cbiAgdmVfYmFyOiB7XG4gICAgaWQ6ICd2ZV9iYXInLFxuICAgIHN5bWJvbDogJ1x1MDNCRFx1MDMwNFx1MjA5MScsXG4gICAgbmFtZTogJ0FudGluZXV0cmlubycsXG4gICAgZmFtaWx5OiAnbGVwdG9uJyxcbiAgICBjaGFyZ2VUaGlyZHM6IDAsXG4gICAgY2hhcmdlTGFiZWw6ICcwJyxcbiAgICBsZXB0b25OdW1iZXI6IC0xLFxuICAgIGhhc0NvbG9yOiBmYWxzZSxcbiAgICBtYXNzTGFiZWw6ICc8IDEgZVYvY1x1MDBCMicsXG4gICAgc3BpbkxhYmVsOiAnMS8yJyxcbiAgICBzdW1tYXJ5OiAnQW50aW1hdHRlciB0d2luIG9mIHRoZSBlbGVjdHJvbiBuZXV0cmluby4gQ2FycmllcyBMZXB0b24gTnVtYmVyIC0xIHRvIGJhbGFuY2UgYW4gZWxlY3Ryb24gKCsxKS4nLFxuICAgIHJlYWxXb3JsZDogJ0VtaXR0ZWQgZHVyaW5nIGJldGEgZGVjYXkgaW4gYmFuYW5hcywgbnVjbGVhciByZWFjdG9ycywgYW5kIENhcmJvbi0xNCBkYXRpbmcgc2FtcGxlcy4nLFxuICAgIHVubG9ja1N0YWdlOiA0LFxuICB9LFxuICB0X2Jhcjoge1xuICAgIGlkOiAndF9iYXInLFxuICAgIHN5bWJvbDogJ3RcdTAzMDQnLFxuICAgIG5hbWU6ICdBbnRpdG9wIFF1YXJrJyxcbiAgICBmYW1pbHk6ICdxdWFyaycsXG4gICAgY2hhcmdlVGhpcmRzOiAtMixcbiAgICBjaGFyZ2VMYWJlbDogJy0yLzMnLFxuICAgIGxlcHRvbk51bWJlcjogMCxcbiAgICBoYXNDb2xvcjogdHJ1ZSxcbiAgICBtYXNzTGFiZWw6ICcxNzMgR2VWL2NcdTAwQjInLFxuICAgIHNwaW5MYWJlbDogJzEvMicsXG4gICAgc3VtbWFyeTogJ0FudGltYXR0ZXIgdHdpbiBvZiB0aGUgVG9wIHF1YXJrIHdpdGggb3Bwb3NpdGUgZWxlY3RyaWMgY2hhcmdlICgtMi8zKSBhbmQgYW50aS1jb2xvciBjaGFyZ2UuJyxcbiAgICByZWFsV29ybGQ6ICdQYWlycyB3aXRoIGEgVG9wIHF1YXJrIGluIEhpZ2dzIGNvdXBsaW5nIHZlcnRpY2VzIGF0IHRoZSBMYXJnZSBIYWRyb24gQ29sbGlkZXIuJyxcbiAgICB1bmxvY2tTdGFnZTogNixcbiAgfSxcbiAgJ1crJzoge1xuICAgIGlkOiAnVysnLFxuICAgIHN5bWJvbDogJ1dcdTIwN0EnLFxuICAgIG5hbWU6ICdXKyBCb3NvbicsXG4gICAgZmFtaWx5OiAnYm9zb24nLFxuICAgIGNoYXJnZVRoaXJkczogMyxcbiAgICBjaGFyZ2VMYWJlbDogJysxJyxcbiAgICBsZXB0b25OdW1iZXI6IDAsXG4gICAgaGFzQ29sb3I6IGZhbHNlLFxuICAgIG1hc3NMYWJlbDogJzgwLjQgR2VWL2NcdTAwQjInLFxuICAgIHNwaW5MYWJlbDogJzEnLFxuICAgIHN1bW1hcnk6ICdQb3NpdGl2ZWx5IGNoYXJnZWQgdHdpbiBvZiB0aGUgV1x1MjA3QiBib3Nvbi4gUGFpcnMgd2l0aCBXXHUyMDdCIHRvIGNvbnNlcnZlIHplcm8gbmV0IGNoYXJnZS4nLFxuICAgIHJlYWxXb3JsZDogJ0ludGVyYWN0cyBzdHJvbmdseSB3aXRoIHRoZSBIaWdncyBmaWVsZCwgZXhwbGFpbmluZyB3aHkgdGhlIHdlYWsgZm9yY2UgaXMgc28gc2hvcnQtcmFuZ2VkLicsXG4gICAgdW5sb2NrU3RhZ2U6IDYsXG4gIH0sXG4gICdwKyc6IHtcbiAgICBpZDogJ3ArJyxcbiAgICBzeW1ib2w6ICdwXHUyMDdBJyxcbiAgICBuYW1lOiAnUHJvdG9uJyxcbiAgICBmYW1pbHk6ICdjb21wb3NpdGUnLFxuICAgIGNoYXJnZVRoaXJkczogMyxcbiAgICBjaGFyZ2VMYWJlbDogJysxJyxcbiAgICBsZXB0b25OdW1iZXI6IDAsXG4gICAgaGFzQ29sb3I6IGZhbHNlLFxuICAgIG1hc3NMYWJlbDogJzkzOCBNZVYvY1x1MDBCMicsXG4gICAgc3BpbkxhYmVsOiAnMS8yJyxcbiAgICBzdW1tYXJ5OiAnU3RhYmxlIGNvbXBvc2l0ZSBwYXJ0aWNsZSBidWlsdCBmcm9tIDIgVXAgcXVhcmtzIGFuZCAxIERvd24gcXVhcmsgKHV1ZCkuIFRvdGFsIGNoYXJnZTogKzEuJyxcbiAgICByZWFsV29ybGQ6ICdUaGUgbnVtYmVyIG9mIHByb3RvbnMgaW4gYSBudWNsZXVzIGRlZmluZXMgd2hpY2ggY2hlbWljYWwgZWxlbWVudCBhbiBhdG9tIGlzIScsXG4gICAgdW5sb2NrU3RhZ2U6IDEsXG4gIH0sXG4gICduMCc6IHtcbiAgICBpZDogJ24wJyxcbiAgICBzeW1ib2w6ICduXHUyMDcwJyxcbiAgICBuYW1lOiAnTmV1dHJvbicsXG4gICAgZmFtaWx5OiAnY29tcG9zaXRlJyxcbiAgICBjaGFyZ2VUaGlyZHM6IDAsXG4gICAgY2hhcmdlTGFiZWw6ICcwJyxcbiAgICBsZXB0b25OdW1iZXI6IDAsXG4gICAgaGFzQ29sb3I6IGZhbHNlLFxuICAgIG1hc3NMYWJlbDogJzkzOS42IE1lVi9jXHUwMEIyJyxcbiAgICBzcGluTGFiZWw6ICcxLzInLFxuICAgIHN1bW1hcnk6ICdOZXV0cmFsIGNvbXBvc2l0ZSBwYXJ0aWNsZSBidWlsdCBmcm9tIDEgVXAgcXVhcmsgYW5kIDIgRG93biBxdWFya3MgKHVkZCkuIFRvdGFsIGNoYXJnZTogMC4nLFxuICAgIHJlYWxXb3JsZDogJ1N0YWJpbGl6ZXMgYXRvbWljIG51Y2xlaTsgb3V0c2lkZSBhIG51Y2xldXMsIGEgZnJlZSBuZXV0cm9uIHVuZGVyZ29lcyBiZXRhIGRlY2F5IGluIH4xNSBtaW51dGVzLicsXG4gICAgdW5sb2NrU3RhZ2U6IDIsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgRlVOREFNRU5UQUxfMTc6IFBhcnRpY2xlSWRbXSA9IFtcbiAgJ3UnLCAnYycsICd0JywgJ2cnLCAnSDAnLFxuICAnZCcsICdzJywgJ2InLCAnZ2FtbWEnLFxuICAnZS0nLCAnbXUtJywgJ3RhdS0nLCAnWjAnLFxuICAndmUnLCAndm11JywgJ3Z0YXUnLCAnVy0nLFxuXTtcblxuZXhwb3J0IGNvbnN0IEZBTUlMWV9DT0xPUlM6IFJlY29yZDxcbiAgUGFydGljbGVEZWZbJ2ZhbWlseSddLFxuICB7IGZpbGw6IHN0cmluZzsgYm9yZGVyOiBzdHJpbmc7IGdsb3c6IHN0cmluZzsgdGV4dDogc3RyaW5nOyBiYWRnZTogc3RyaW5nIH1cbj4gPSB7XG4gIHF1YXJrOiB7XG4gICAgZmlsbDogJyMyYjE4MTInLFxuICAgIGJvcmRlcjogJyNmOTczMTYnLFxuICAgIGdsb3c6ICdyZ2JhKDI0OSwgMTE1LCAyMiwgMC40NSknLFxuICAgIHRleHQ6ICcjZmVkN2FhJyxcbiAgICBiYWRnZTogJyNmYjcxODUnLFxuICB9LFxuICBsZXB0b246IHtcbiAgICBmaWxsOiAnIzBkMjIyOScsXG4gICAgYm9yZGVyOiAnIzA2YjZkNCcsXG4gICAgZ2xvdzogJ3JnYmEoNiwgMTgyLCAyMTIsIDAuNDUpJyxcbiAgICB0ZXh0OiAnI2NmZmFmZScsXG4gICAgYmFkZ2U6ICcjMmRkNGJmJyxcbiAgfSxcbiAgYm9zb246IHtcbiAgICBmaWxsOiAnIzIwMTUzMycsXG4gICAgYm9yZGVyOiAnI2E4NTVmNycsXG4gICAgZ2xvdzogJ3JnYmEoMTY4LCA4NSwgMjQ3LCAwLjQ4KScsXG4gICAgdGV4dDogJyNmM2U4ZmYnLFxuICAgIGJhZGdlOiAnI2ZhY2MxNScsXG4gIH0sXG4gIGhpZ2dzOiB7XG4gICAgZmlsbDogJyMyZDI2MTQnLFxuICAgIGJvcmRlcjogJyNmYWNjMTUnLFxuICAgIGdsb3c6ICdyZ2JhKDI1NCwgMjQ5LCAxOTUsIDAuNiknLFxuICAgIHRleHQ6ICcjZmVmY2U4JyxcbiAgICBiYWRnZTogJyNmNTllMGInLFxuICB9LFxuICBjb21wb3NpdGU6IHtcbiAgICBmaWxsOiAnIzEzMjYyMCcsXG4gICAgYm9yZGVyOiAnIzM0ZDM5OScsXG4gICAgZ2xvdzogJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjQ1KScsXG4gICAgdGV4dDogJyNkMWZhZTUnLFxuICAgIGJhZGdlOiAnIzZlZTdiNycsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ09MT1JfQ0hBUkdFX0hFWDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgcmVkOiAnI2VmNDQ0NCcsXG4gIGdyZWVuOiAnIzIyYzU1ZScsXG4gIGJsdWU6ICcjM2I4MmY2JyxcbiAgYW50aXJlZDogJyMyMmQzZWUnLFxuICBub25lOiAndHJhbnNwYXJlbnQnLFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdENoYXJnZVRoaXJkcyh0aGlyZHM6IG51bWJlcik6IHN0cmluZyB7XG4gIGlmICh0aGlyZHMgPT09IDApIHJldHVybiAnMCc7XG4gIGNvbnN0IHNpZ24gPSB0aGlyZHMgPiAwID8gJysnIDogJy0nO1xuICBjb25zdCBhYnMgPSBNYXRoLmFicyh0aGlyZHMpO1xuICBpZiAoYWJzICUgMyA9PT0gMCkgcmV0dXJuIGAke3NpZ259JHthYnMgLyAzfWA7XG4gIHJldHVybiBgJHtzaWdufSR7YWJzfS8zYDtcbn1cbiIsICJpbXBvcnQgeyBTdGFnZURlZiwgVmVydGV4UmVjaXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBSRUNJUEVfUFJPVE9OOiBWZXJ0ZXhSZWNpcGUgPSB7XG4gIGlkOiAncHJvdG9uJyxcbiAgdGl0bGU6ICdBc3NlbWJsZSBhIFByb3RvbiAocFx1MjA3QSknLFxuICBzdWJ0aXRsZTogJzIgVXAgKyAxIERvd24gcXVhcmsgKFJlZCArIEdyZWVuICsgQmx1ZSkgYm91bmQgYnkgYSBHbHVvbicsXG4gIGRpYWdyYW1LaW5kOiAnYmFyeW9uXzNxJyxcbiAgc2xvdHM6IFtcbiAgICB7IGlkOiAncTEnLCBsYWJlbDogJ1F1YXJrIDEnLCByb2xlOiAncXVhcmsnLCByeDogLTAuNTgsIHJ5OiAtMC40OCwgaGludFN5bWJvbDogJ3UnIH0sXG4gICAgeyBpZDogJ3EyJywgbGFiZWw6ICdRdWFyayAyJywgcm9sZTogJ3F1YXJrJywgcng6IC0wLjU4LCByeTogMC4wLCBoaW50U3ltYm9sOiAndScgfSxcbiAgICB7IGlkOiAncTMnLCBsYWJlbDogJ1F1YXJrIDMnLCByb2xlOiAncXVhcmsnLCByeDogLTAuNTgsIHJ5OiAwLjQ4LCBoaW50U3ltYm9sOiAnZCcgfSxcbiAgICB7IGlkOiAnYm9zb24nLCBsYWJlbDogJ0ZvcmNlIENhcnJpZXInLCByb2xlOiAnYm9zb24nLCByeDogMC4yNSwgcnk6IDAuMCwgaGludFN5bWJvbDogJ2cnIH0sXG4gIF0sXG4gIHRhcmdldENoYXJnZVRoaXJkczogMywgLy8gKzFcbiAgdGFyZ2V0Q2hhcmdlTGFiZWw6ICcrMScsXG4gIHRhcmdldExlcHRvbk51bWJlcjogMCxcbiAgcmVxdWlyZUNvbG9yTmV1dHJhbDogJ3JnYicsXG4gIHJlcXVpcmVkQm9zb246ICdnJyxcbiAgcmVxdWlyZWRNYXR0ZXJJZHM6IFsndScsICd1JywgJ2QnXSxcbiAgcmVzdWx0U3ltYm9sOiAncFx1MjA3QScsXG4gIHJlc3VsdE5hbWU6ICdQcm90b24gKHV1ZCknLFxuICBtYXNzR2FpblU6IDEsXG4gIHNjb3JlUmV3YXJkOiAxNTAsXG4gIGRldGVjdG9yTm90ZTogJ1RyYWNrIENoYW1iZXI6IFByb3RvbiAodXVkKSB8IENoYXJnZSArMSB8IENvbG9yOiBSK0crQiBXaGl0ZSB8IDkzOCBNZVYvY1x1MDBCMicsXG59O1xuXG5jb25zdCBSRUNJUEVfTkVVVFJPTjogVmVydGV4UmVjaXBlID0ge1xuICBpZDogJ25ldXRyb24nLFxuICB0aXRsZTogJ0Fzc2VtYmxlIGEgTmV1dHJvbiAoblx1MjA3MCknLFxuICBzdWJ0aXRsZTogJzEgVXAgKyAyIERvd24gcXVhcmtzIChSZWQgKyBHcmVlbiArIEJsdWUpIGJvdW5kIGJ5IGEgR2x1b24nLFxuICBkaWFncmFtS2luZDogJ2Jhcnlvbl8zcScsXG4gIHNsb3RzOiBbXG4gICAgeyBpZDogJ3ExJywgbGFiZWw6ICdRdWFyayAxJywgcm9sZTogJ3F1YXJrJywgcng6IC0wLjU4LCByeTogLTAuNDgsIGhpbnRTeW1ib2w6ICd1JyB9LFxuICAgIHsgaWQ6ICdxMicsIGxhYmVsOiAnUXVhcmsgMicsIHJvbGU6ICdxdWFyaycsIHJ4OiAtMC41OCwgcnk6IDAuMCwgaGludFN5bWJvbDogJ2QnIH0sXG4gICAgeyBpZDogJ3EzJywgbGFiZWw6ICdRdWFyayAzJywgcm9sZTogJ3F1YXJrJywgcng6IC0wLjU4LCByeTogMC40OCwgaGludFN5bWJvbDogJ2QnIH0sXG4gICAgeyBpZDogJ2Jvc29uJywgbGFiZWw6ICdGb3JjZSBDYXJyaWVyJywgcm9sZTogJ2Jvc29uJywgcng6IDAuMjUsIHJ5OiAwLjAsIGhpbnRTeW1ib2w6ICdnJyB9LFxuICBdLFxuICB0YXJnZXRDaGFyZ2VUaGlyZHM6IDAsIC8vIDBcbiAgdGFyZ2V0Q2hhcmdlTGFiZWw6ICcwJyxcbiAgdGFyZ2V0TGVwdG9uTnVtYmVyOiAwLFxuICByZXF1aXJlQ29sb3JOZXV0cmFsOiAncmdiJyxcbiAgcmVxdWlyZWRCb3NvbjogJ2cnLFxuICByZXF1aXJlZE1hdHRlcklkczogWyd1JywgJ2QnLCAnZCddLFxuICByZXN1bHRTeW1ib2w6ICduXHUyMDcwJyxcbiAgcmVzdWx0TmFtZTogJ05ldXRyb24gKHVkZCknLFxuICBtYXNzR2FpblU6IDEsXG4gIHNjb3JlUmV3YXJkOiAxNzUsXG4gIGRldGVjdG9yTm90ZTogJ1RyYWNrIENoYW1iZXI6IE5ldXRyb24gKHVkZCkgfCBDaGFyZ2UgMCB8IENvbG9yOiBSK0crQiBXaGl0ZSB8IDk0MCBNZVYvY1x1MDBCMicsXG59O1xuXG5jb25zdCBSRUNJUEVfSFlEUk9HRU46IFZlcnRleFJlY2lwZSA9IHtcbiAgaWQ6ICdoeWRyb2dlbicsXG4gIHRpdGxlOiAnQmluZCBhIEh5ZHJvZ2VuIEF0b20gKFx1MDBCOUgpJyxcbiAgc3VidGl0bGU6ICdQYWlyIFByb3RvbiAoKzEpIHdpdGggRWxlY3Ryb24gKC0xKSB2aWEgUGhvdG9uIChcdTAzQjMpJyxcbiAgZGlhZ3JhbUtpbmQ6ICdhdG9tX2VtJyxcbiAgc2xvdHM6IFtcbiAgICB7IGlkOiAnbnVjJywgbGFiZWw6ICdOdWNsZXVzJywgcm9sZTogJ251Y2xlb24nLCByeDogLTAuNTUsIHJ5OiAtMC4zNiwgaGludFN5bWJvbDogJ3BcdTIwN0EnIH0sXG4gICAgeyBpZDogJ2xlcCcsIGxhYmVsOiAnT3JiaXRpbmcgTGVwdG9uJywgcm9sZTogJ2xlcHRvbicsIHJ4OiAtMC41NSwgcnk6IDAuMzYsIGhpbnRTeW1ib2w6ICdlXHUyMDdCJyB9LFxuICAgIHsgaWQ6ICdib3NvbicsIGxhYmVsOiAnRU0gQ2FycmllcicsIHJvbGU6ICdib3NvbicsIHJ4OiAwLjI1LCByeTogMC4wLCBoaW50U3ltYm9sOiAnXHUwM0IzJyB9LFxuICBdLFxuICB0YXJnZXRDaGFyZ2VUaGlyZHM6IDAsXG4gIHRhcmdldENoYXJnZUxhYmVsOiAnMCcsXG4gIHRhcmdldExlcHRvbk51bWJlcjogMSxcbiAgcmVxdWlyZUNvbG9yTmV1dHJhbDogJ25vbmUnLFxuICByZXF1aXJlZEJvc29uOiAnZ2FtbWEnLFxuICByZXF1aXJlZE1hdHRlcklkczogWydwKycsICdlLSddLFxuICByZXN1bHRTeW1ib2w6ICdcdTAwQjlIJyxcbiAgcmVzdWx0TmFtZTogJ0h5ZHJvZ2VuIEF0b20nLFxuICBtYXNzR2FpblU6IDEsXG4gIHNjb3JlUmV3YXJkOiAyMDAsXG4gIGRldGVjdG9yTm90ZTogJ1NwZWN0cm9tZXRlcjogTmV1dHJhbCBcdTAwQjlIIEF0b20gfCBOZXQgQ2hhcmdlIDAgfCBCb3VuZCBieSBFTSBQaG90b24gXHUwM0IzJyxcbn07XG5cbmNvbnN0IFJFQ0lQRV9CRVRBX0RFQ0FZOiBWZXJ0ZXhSZWNpcGUgPSB7XG4gIGlkOiAnYmV0YV9kZWNheScsXG4gIHRpdGxlOiAnQmV0YS1EZWNheSBDaGFpbiAoblx1MjA3MCBcdTIxOTIgcFx1MjA3QSArIGVcdTIwN0IgKyBcdTAzQkRcdTAzMDRcdTIwOTEpJyxcbiAgc3VidGl0bGU6ICdOZXV0cm9uIGRlY2F5cyB2aWEgV1x1MjA3QiBCb3NvbiBjb25zZXJ2aW5nIENoYXJnZSAoMCkgJiBMZXB0b24gTnVtYmVyICgwKScsXG4gIGRpYWdyYW1LaW5kOiAnYmV0YV9kZWNheScsXG4gIGluY29taW5nRml4ZWQ6IHsgcGFydGljbGVJZDogJ24wJywgbGFiZWw6ICdJbmNvbWluZyBuXHUyMDcwIChROjAsIEw6MCknIH0sXG4gIHNsb3RzOiBbXG4gICAgeyBpZDogJ2Jvc29uJywgbGFiZWw6ICdXZWFrIE1lZGlhdG9yJywgcm9sZTogJ2Jvc29uJywgcng6IC0wLjE1LCByeTogMC4wLCBoaW50U3ltYm9sOiAnV1x1MjA3QicgfSxcbiAgICB7IGlkOiAnb3V0MScsIGxhYmVsOiAnTnVjbGVvbiBPdXQnLCByb2xlOiAnZGVjYXlfb3V0Jywgcng6IDAuNDUsIHJ5OiAtMC41MiwgaGludFN5bWJvbDogJ3BcdTIwN0EnIH0sXG4gICAgeyBpZDogJ291dDInLCBsYWJlbDogJ0xlcHRvbiBPdXQnLCByb2xlOiAnZGVjYXlfb3V0Jywgcng6IDAuNDUsIHJ5OiAwLjAsIGhpbnRTeW1ib2w6ICdlXHUyMDdCJyB9LFxuICAgIHsgaWQ6ICdvdXQzJywgbGFiZWw6ICdBbnRpbGVwdG9uIE91dCcsIHJvbGU6ICdkZWNheV9vdXQnLCByeDogMC40NSwgcnk6IDAuNTIsIGhpbnRTeW1ib2w6ICdcdTAzQkRcdTAzMDRcdTIwOTEnIH0sXG4gIF0sXG4gIHRhcmdldENoYXJnZVRoaXJkczogMCwgLy8gKzEgKyAoLTEpICsgMCA9IDBcbiAgdGFyZ2V0Q2hhcmdlTGFiZWw6ICcwJyxcbiAgdGFyZ2V0TGVwdG9uTnVtYmVyOiAwLCAvLyAwICsgKCsxKSArICgtMSkgPSAwXG4gIHJlcXVpcmVDb2xvck5ldXRyYWw6ICdub25lJyxcbiAgcmVxdWlyZWRCb3NvbjogJ1ctJyxcbiAgcmVxdWlyZWRNYXR0ZXJJZHM6IFsncCsnLCAnZS0nLCAndmVfYmFyJ10sXG4gIHJlc3VsdFN5bWJvbDogJ1x1MDNCMlx1MjA3QicsXG4gIHJlc3VsdE5hbWU6ICdCZXRhLURlY2F5IEV2ZW50JyxcbiAgbWFzc0dhaW5VOiAzLFxuICBzY29yZVJld2FyZDogMjYwLFxuICBkZXRlY3Rvck5vdGU6ICdXZWFrIFZlcnRleDogblx1MjA3MCBcdTIxOTIgcFx1MjA3QSArIGVcdTIwN0IgKyBcdTAzQkRcdTAzMDRcdTIwOTEgdmlhIFdcdTIwN0IgfCBcdTAzOTRRID0gMCwgXHUwMzk0TCA9IDAgQ29uc2VydmVkIScsXG59O1xuXG5jb25zdCBSRUNJUEVfWl9TQ0FUVEVSOiBWZXJ0ZXhSZWNpcGUgPSB7XG4gIGlkOiAnel9zY2F0dGVyJyxcbiAgdGl0bGU6ICdOZXV0cmFsIFdlYWsgU2NhdHRlcmluZyAoXHUwM0JEXHUyMDkxICsgZVx1MjA3QiB2aWEgWlx1MjA3MCknLFxuICBzdWJ0aXRsZTogJ05ldXRyaW5vIGdlbnRseSBudWRnZXMgYW4gRWxlY3Ryb24gdmlhIGEgbmV1dHJhbCBaXHUyMDcwIEJvc29uJyxcbiAgZGlhZ3JhbUtpbmQ6ICd3ZWFrX25ldXRyYWwnLFxuICBzbG90czogW1xuICAgIHsgaWQ6ICdsMScsIGxhYmVsOiAnTmV1dHJpbm8nLCByb2xlOiAnbGVwdG9uJywgcng6IC0wLjU1LCByeTogLTAuMzYsIGhpbnRTeW1ib2w6ICdcdTAzQkRcdTIwOTEnIH0sXG4gICAgeyBpZDogJ2wyJywgbGFiZWw6ICdFbGVjdHJvbicsIHJvbGU6ICdsZXB0b24nLCByeDogLTAuNTUsIHJ5OiAwLjM2LCBoaW50U3ltYm9sOiAnZVx1MjA3QicgfSxcbiAgICB7IGlkOiAnYm9zb24nLCBsYWJlbDogJ05ldXRyYWwgV2VhaycsIHJvbGU6ICdib3NvbicsIHJ4OiAwLjI1LCByeTogMC4wLCBoaW50U3ltYm9sOiAnWlx1MjA3MCcgfSxcbiAgXSxcbiAgdGFyZ2V0Q2hhcmdlVGhpcmRzOiAtMywgLy8gMCArICgtMSkgPSAtMVxuICB0YXJnZXRDaGFyZ2VMYWJlbDogJy0xJyxcbiAgdGFyZ2V0TGVwdG9uTnVtYmVyOiAyLCAvLyArMSArICsxID0gKzJcbiAgcmVxdWlyZUNvbG9yTmV1dHJhbDogJ25vbmUnLFxuICByZXF1aXJlZEJvc29uOiAnWjAnLFxuICByZXF1aXJlZE1hdHRlcklkczogWyd2ZScsICdlLSddLFxuICByZXN1bHRTeW1ib2w6ICdaXHUyMDcwXHUyNzEzJyxcbiAgcmVzdWx0TmFtZTogJ05ldXRyYWwgQ3VycmVudCBFdmVudCcsXG4gIG1hc3NHYWluVTogMixcbiAgc2NvcmVSZXdhcmQ6IDI4MCxcbiAgZGV0ZWN0b3JOb3RlOiAnTmV1dHJpbm8gVGFuazogXHUwM0JEXHUyMDkxICsgZVx1MjA3QiBaXHUyMDcwIGVsYXN0aWMgc2NhdHRlciB8IENoYXJnZSAtMSwgTDorMiBjb25zZXJ2ZWQnLFxufTtcblxuY29uc3QgUkVDSVBFX0hFQVZZX0JBUllPTjogVmVydGV4UmVjaXBlID0ge1xuICBpZDogJ2NoYXJtX2JhcnlvbicsXG4gIHRpdGxlOiAnSGVhdnkgQ2hhcm1lZCBCYXJ5b24gKGMgKyBzICsgZCknLFxuICBzdWJ0aXRsZTogJzJuZC1HZW4gUXVhcmtzIChDaGFybSArIFN0cmFuZ2UgKyBEb3duKSB3aXRoIFIrRytCIHZpYSBHbHVvbicsXG4gIGRpYWdyYW1LaW5kOiAnYmFyeW9uXzNxJyxcbiAgc2xvdHM6IFtcbiAgICB7IGlkOiAncTEnLCBsYWJlbDogJ0hlYXZ5IFF1YXJrIDEnLCByb2xlOiAncXVhcmsnLCByeDogLTAuNTgsIHJ5OiAtMC40OCwgaGludFN5bWJvbDogJ2MnIH0sXG4gICAgeyBpZDogJ3EyJywgbGFiZWw6ICdIZWF2eSBRdWFyayAyJywgcm9sZTogJ3F1YXJrJywgcng6IC0wLjU4LCByeTogMC4wLCBoaW50U3ltYm9sOiAncycgfSxcbiAgICB7IGlkOiAncTMnLCBsYWJlbDogJ1F1YXJrIDMnLCByb2xlOiAncXVhcmsnLCByeDogLTAuNTgsIHJ5OiAwLjQ4LCBoaW50U3ltYm9sOiAnZCcgfSxcbiAgICB7IGlkOiAnYm9zb24nLCBsYWJlbDogJ1N0cm9uZyBDYXJyaWVyJywgcm9sZTogJ2Jvc29uJywgcng6IDAuMjUsIHJ5OiAwLjAsIGhpbnRTeW1ib2w6ICdnJyB9LFxuICBdLFxuICB0YXJnZXRDaGFyZ2VUaGlyZHM6IDAsIC8vICsyLzMgLSAxLzMgLSAxLzMgPSAwXG4gIHRhcmdldENoYXJnZUxhYmVsOiAnMCcsXG4gIHRhcmdldExlcHRvbk51bWJlcjogMCxcbiAgcmVxdWlyZUNvbG9yTmV1dHJhbDogJ3JnYicsXG4gIHJlcXVpcmVkQm9zb246ICdnJyxcbiAgcmVxdWlyZWRNYXR0ZXJJZHM6IFsnYycsICdzJywgJ2QnXSxcbiAgcmVzdWx0U3ltYm9sOiAnXHUwMzlFXHUyMDcwYycsXG4gIHJlc3VsdE5hbWU6ICdDaGFybWVkIEJhcnlvbiAoY3NkKScsXG4gIG1hc3NHYWluVTogMyxcbiAgc2NvcmVSZXdhcmQ6IDMwMCxcbiAgZGV0ZWN0b3JOb3RlOiAnQ29sbGlkZXIgQ2Fsb3JpbWV0ZXI6IEhlYXZ5IFx1MDM5RVx1MjA3MGMgKGNzZCkgfCBROjAgfCBSK0crQiBOZXV0cmFsIHwgMi40NyBHZVYvY1x1MDBCMicsXG59O1xuXG5jb25zdCBSRUNJUEVfSElHR1NfVE9QOiBWZXJ0ZXhSZWNpcGUgPSB7XG4gIGlkOiAnaGlnZ3NfdG9wJyxcbiAgdGl0bGU6ICdIaWdncyBJbmVydGlhIFZlcnRleCAodCArIHRcdTAzMDQgKyBIXHUyMDcwKScsXG4gIHN1YnRpdGxlOiAnVG9wICYgQW50aXRvcCBRdWFya3MgY291cGxlIHRvIHRoZSBIaWdncyBCb3NvbiAoSFx1MjA3MCkgZ2FpbmluZyBtYXNzJyxcbiAgZGlhZ3JhbUtpbmQ6ICdoaWdnc19jb3VwbGluZycsXG4gIHNsb3RzOiBbXG4gICAgeyBpZDogJ3ExJywgbGFiZWw6ICdUb3AgUXVhcmsnLCByb2xlOiAncXVhcmsnLCByeDogLTAuNTUsIHJ5OiAtMC4zOCwgaGludFN5bWJvbDogJ3QnIH0sXG4gICAgeyBpZDogJ3EyJywgbGFiZWw6ICdBbnRpdG9wIFF1YXJrJywgcm9sZTogJ3F1YXJrJywgcng6IC0wLjU1LCByeTogMC4zOCwgaGludFN5bWJvbDogJ3RcdTAzMDQnIH0sXG4gICAgeyBpZDogJ2Jvc29uJywgbGFiZWw6ICdIaWdncyBGaWVsZCcsIHJvbGU6ICdib3NvbicsIHJ4OiAwLjI1LCByeTogMC4wLCBoaW50U3ltYm9sOiAnSFx1MjA3MCcgfSxcbiAgXSxcbiAgdGFyZ2V0Q2hhcmdlVGhpcmRzOiAwLCAvLyArMi8zIC0gMi8zID0gMFxuICB0YXJnZXRDaGFyZ2VMYWJlbDogJzAnLFxuICB0YXJnZXRMZXB0b25OdW1iZXI6IDAsXG4gIHJlcXVpcmVDb2xvck5ldXRyYWw6ICdwYWlyJyxcbiAgcmVxdWlyZWRCb3NvbjogJ0gwJyxcbiAgcmVxdWlyZWRNYXR0ZXJJZHM6IFsndCcsICd0X2JhciddLFxuICByZXN1bHRTeW1ib2w6ICdIXHUyMDcwXHUyNjA1JyxcbiAgcmVzdWx0TmFtZTogJ0hpZ2dzIE1hc3MgQ291cGxpbmcnLFxuICBtYXNzR2FpblU6IDQsXG4gIHNjb3JlUmV3YXJkOiAzNTAsXG4gIGRldGVjdG9yTm90ZTogJ0NNUy9BVExBUyBSZWFkb3V0OiB0LXRcdTAzMDQtSFx1MjA3MCBWZXJ0ZXggfCBNYXNzLUluZXJ0aWEgQ291cGxpbmcgVmVyaWZpZWQgfCAxMjUgR2VWL2NcdTAwQjInLFxufTtcblxuY29uc3QgUkVDSVBFX0hJR0dTX1dXOiBWZXJ0ZXhSZWNpcGUgPSB7XG4gIGlkOiAnaGlnZ3Nfd3cnLFxuICB0aXRsZTogJ0VsZWN0cm93ZWFrIE1hc3MgVmVydGV4IChXXHUyMDdBICsgV1x1MjA3QiArIEhcdTIwNzApJyxcbiAgc3VidGl0bGU6ICdXXHUyMDdBICgrMSkgYW5kIFdcdTIwN0IgKC0xKSBCb3NvbnMgY291cGxlIHRvIHRoZSBIaWdncyBGaWVsZCAoSFx1MjA3MCknLFxuICBkaWFncmFtS2luZDogJ2hpZ2dzX2NvdXBsaW5nJyxcbiAgc2xvdHM6IFtcbiAgICB7IGlkOiAndzEnLCBsYWJlbDogJ1crIEJvc29uJywgcm9sZTogJ2FueScsIHJ4OiAtMC41NSwgcnk6IC0wLjM4LCBoaW50U3ltYm9sOiAnV1x1MjA3QScgfSxcbiAgICB7IGlkOiAndzInLCBsYWJlbDogJ1ctIEJvc29uJywgcm9sZTogJ2FueScsIHJ4OiAtMC41NSwgcnk6IDAuMzgsIGhpbnRTeW1ib2w6ICdXXHUyMDdCJyB9LFxuICAgIHsgaWQ6ICdib3NvbicsIGxhYmVsOiAnSGlnZ3MgRmllbGQnLCByb2xlOiAnYm9zb24nLCByeDogMC4yNSwgcnk6IDAuMCwgaGludFN5bWJvbDogJ0hcdTIwNzAnIH0sXG4gIF0sXG4gIHRhcmdldENoYXJnZVRoaXJkczogMCwgLy8gKzEgKyAoLTEpID0gMFxuICB0YXJnZXRDaGFyZ2VMYWJlbDogJzAnLFxuICB0YXJnZXRMZXB0b25OdW1iZXI6IDAsXG4gIHJlcXVpcmVDb2xvck5ldXRyYWw6ICdub25lJyxcbiAgcmVxdWlyZWRCb3NvbjogJ0gwJyxcbiAgcmVxdWlyZWRNYXR0ZXJJZHM6IFsnVysnLCAnVy0nXSxcbiAgcmVzdWx0U3ltYm9sOiAnSFx1MjA3MFx1MjZBMScsXG4gIHJlc3VsdE5hbWU6ICdXZWFrIEJvc29uIEluZXJ0aWEnLFxuICBtYXNzR2FpblU6IDQsXG4gIHNjb3JlUmV3YXJkOiAzNTAsXG4gIGRldGVjdG9yTm90ZTogJ0VsZWN0cm93ZWFrIFN5bW1ldHJ5IEJyZWFrOiBXXHUyMDdBICsgV1x1MjA3QiArIEhcdTIwNzAgfCBROjAgQ29uc2VydmVkIHwgV2VhayBCb3NvbiBNYXNzIEFjdGl2ZScsXG59O1xuXG5leHBvcnQgY29uc3QgU1RBR0VTOiBTdGFnZURlZltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgbmFtZTogJ1N0YWdlIDE6IEJ1aWxkaW5nIGEgUHJvdG9uJyxcbiAgICBzaG9ydFRpdGxlOiAnUHJvdG9ucyAmIFN0cm9uZyBGb3JjZScsXG4gICAgbWlsZXN0b25lTGFiZWw6ICdIeWRyb2dlbi0xIE51Y2xldXMgKDIgdSknLFxuICAgIG1pbGVzdG9uZU1hc3NVOiAyLFxuICAgIHVubG9ja3M6IFsndScsICdkJywgJ2cnLCAncCsnXSxcbiAgICByZWNpcGVzOiBbUkVDSVBFX1BST1RPTl0sXG4gICAgdGFyZ2V0Q29tcGxldGlvbnM6IDIsXG4gICAgY29udmV5b3JTcGVlZDogMC4wNjgsXG4gICAgc3Bhd25JbnRlcnZhbDogMi4xLFxuICAgIHNwYXduUG9vbDogW1xuICAgICAgeyBwYXJ0aWNsZUlkOiAndScsIHdlaWdodDogNDIgfSxcbiAgICAgIHsgcGFydGljbGVJZDogJ2QnLCB3ZWlnaHQ6IDI4IH0sXG4gICAgICB7IHBhcnRpY2xlSWQ6ICdnJywgd2VpZ2h0OiAzMCB9LFxuICAgIF0sXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICBpbnRyb1dpemFyZDogW1xuICAgICAge1xuICAgICAgICBiYWRnZTogJ1RVVE9SSUFMIFx1MjAyMiAxIE9GIDInLFxuICAgICAgICB0aXRsZTogJ1dlbGNvbWUsIFBhcnRpY2xlIEN1cmF0b3IhJyxcbiAgICAgICAgYm9keTogJ1N0cmlwIGF3YXkgZXZlcnkgYXRvbSBhbmQgc3RhciwgYW5kIHRoZSB1bml2ZXJzZSBydW5zIG9uIDE3IGZ1bmRhbWVudGFsIHF1YW50dW0gZmllbGRzLiBZb3VyIGpvYiBpcyB0byByb3V0ZSBpbmNvbWluZyBwYXJ0aWNsZSB0aWxlcyBmcm9tIHRoZSBjb252ZXlvciBpbnRvIHRoZSBjZW50cmFsIEZleW5tYW4gVmVydGV4IEdhdGUgdG8gYXNzZW1ibGUgc3RhYmxlIG1hdHRlciEnLFxuICAgICAgICBmb3JtdWxhOiAnVGFwIC8gQ2xpY2sgYSBjb252ZXlvciB0aWxlIChvciBkcmFnIGl0KSB0byByb3V0ZSBpdCBpbnRvIGEgc2xvdC4gUHJlc3MgU1BBQ0UgdG8gcGF1c2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGJhZGdlOiAnVFVUT1JJQUwgXHUyMDIyIDIgT0YgMicsXG4gICAgICAgIHRpdGxlOiAnVHdvIEdvbGRlbiBSdWxlcyBmb3IgYSBQcm90b24gKHBcdTIwN0EpJyxcbiAgICAgICAgYm9keTogJzEuIEVsZWN0cmljIENoYXJnZTogQSBQcm90b24gbmVlZHMgKzEgdG90YWwgY2hhcmdlIFx1MjE5MiBjb21iaW5lIDIgVXAgcXVhcmtzICgrMi8zIGVhY2gpICsgMSBEb3duIHF1YXJrICgtMS8zKS5cXG4yLiBDb2xvciBDaGFyZ2U6IFF1YXJrcyBjYXJyeSBSZWQsIEdyZWVuLCBvciBCbHVlIFwiY29sb3IgY2hhcmdlXCIuIFRvIHN0aWNrIHRvZ2V0aGVyIHdpdGggYSBHbHVvbiAoZyksIHlvdSBNVVNUIG1peCBvbmUgUmVkICsgb25lIEdyZWVuICsgb25lIEJsdWUgdG8gbWFrZSBuZXV0cmFsIHdoaXRlIScsXG4gICAgICAgIGZvcm11bGE6ICdROiAoKzIvMykgKyAoKzIvMykgKyAoLTEvMykgPSArMSAgIHwgICBDb2xvcjogUiArIEcgKyBCID0gTmV1dHJhbCcsXG4gICAgICAgIHJlYWxXb3JsZDogJ1JlYWwgV29ybGQ6IFByb3RvbnMgZnVlbCBudWNsZWFyIGZ1c2lvbiBpbnNpZGUgdGhlIFN1biwgY3JlYXRpbmcgdGhlIHN1bmxpZ2h0IHRoYXQgd2FybXMgRWFydGghJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjbGVhcldpemFyZDoge1xuICAgICAgYmFkZ2U6ICdNSUxFU1RPTkUgQ0xFQVJFRCBcdTIwMjIgMiB1JyxcbiAgICAgIHRpdGxlOiAnUHJvdG9ucyBTdGFiaWxpemVkIScsXG4gICAgICBib2R5OiAnWW91IG1hc3RlcmVkIGVsZWN0cmljIGNoYXJnZSBhZGRpdGlvbiBhbmQgUmVkLUdyZWVuLUJsdWUgY29sb3IgbmV1dHJhbGl0eSEgTmV4dCwgbGV0XHUyMDE5cyBidWlsZCB0aGUgUHJvdG9uXHUyMDE5cyBuZXV0cmFsIHBhcnRuZXI6IHRoZSBOZXV0cm9uLicsXG4gICAgICByZWFsV29ybGQ6ICdVbmxvY2tlZCBpbiBDdXJhdG9yIExvZzogTmV1dHJvbiAoblx1MjA3MCkgYXNzZW1ibHkgYmx1ZXByaW50cy4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBuYW1lOiAnU3RhZ2UgMjogTmV1dHJhbCBQYXJ0bmVyJyxcbiAgICBzaG9ydFRpdGxlOiAnTmV1dHJvbnMgJiBOdWNsZWknLFxuICAgIG1pbGVzdG9uZUxhYmVsOiAnSGVsaXVtLTMgQ29yZSAoNSB1KScsXG4gICAgbWlsZXN0b25lTWFzc1U6IDUsXG4gICAgdW5sb2NrczogWyduMCddLFxuICAgIHJlY2lwZXM6IFtSRUNJUEVfTkVVVFJPTiwgUkVDSVBFX1BST1RPTiwgUkVDSVBFX05FVVRST05dLFxuICAgIHRhcmdldENvbXBsZXRpb25zOiAzLFxuICAgIGNvbnZleW9yU3BlZWQ6IDAuMDc1LFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuOSxcbiAgICBzcGF3blBvb2w6IFtcbiAgICAgIHsgcGFydGljbGVJZDogJ3UnLCB3ZWlnaHQ6IDM0IH0sXG4gICAgICB7IHBhcnRpY2xlSWQ6ICdkJywgd2VpZ2h0OiA0MCB9LFxuICAgICAgeyBwYXJ0aWNsZUlkOiAnZycsIHdlaWdodDogMjYgfSxcbiAgICBdLFxuICAgIGludHJvV2l6YXJkOiBbXG4gICAgICB7XG4gICAgICAgIGJhZGdlOiAnTkVXIFBBUlRJQ0xFIFx1MjAyMiBORVVUUk9OIChuXHUyMDcwKScsXG4gICAgICAgIHRpdGxlOiAnWmVybyBFbGVjdHJpYyBDaGFyZ2UsIFN0aWxsIENvbG9yIE5ldXRyYWwnLFxuICAgICAgICBib2R5OiAnU3dhcCBvbmUgVXAgcXVhcmsgZm9yIGEgc2Vjb25kIERvd24gcXVhcmsgKHUgKyBkICsgZCkgYW5kIHRoZSBlbGVjdHJpYyBjaGFyZ2VzIGNhbmNlbCBvdXQgdG8gZXhhY3RseSAwISBKdXN0IGxpa2UgYSBQcm90b24sIHlvdSBzdGlsbCBuZWVkIFJlZCArIEdyZWVuICsgQmx1ZSBxdWFya3MgcGx1cyBhIEdsdW9uIChnKS4nLFxuICAgICAgICBmb3JtdWxhOiAnTmV1dHJvbiAodWRkKTogKCsyLzMpICsgKC0xLzMpICsgKC0xLzMpID0gMCcsXG4gICAgICAgIHJlYWxXb3JsZDogJ1JlYWwgV29ybGQ6IFdpdGhvdXQgbmV1dHJvbnMgYWN0aW5nIGFzIG51Y2xlYXIgYnVmZmVycywgcG9zaXRpdmVseSBjaGFyZ2VkIHByb3RvbnMgd291bGQgcmVwZWwgZWFjaCBvdGhlciBhbmQgcmlwIGF0b21zIGFwYXJ0IScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2xlYXJXaXphcmQ6IHtcbiAgICAgIGJhZGdlOiAnTUlMRVNUT05FIENMRUFSRUQgXHUyMDIyIDUgdScsXG4gICAgICB0aXRsZTogJ0F0b21pYyBOdWNsZWkgUmVhZHkhJyxcbiAgICAgIGJvZHk6ICdXaXRoIFByb3RvbnMgYW5kIE5ldXRyb25zIG9ubGluZSwgeW91IGhhdmUgdW5sb2NrZWQgTGVwdG9ucyAoRWxlY3Ryb24gZVx1MjA3QikgYW5kIHRoZSBFbGVjdHJvbWFnbmV0aWMgRm9yY2UgQ2FycmllciAoUGhvdG9uIFx1MDNCMykhJyxcbiAgICAgIHJlYWxXb3JsZDogJ05leHQgdXA6IEJpbmRpbmcgb3JiaXRpbmcgZWxlY3Ryb25zIHRvIG51Y2xlaSB0byBidWlsZCBjb21wbGV0ZSBuZXV0cmFsIGF0b21zLicsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdTdGFnZSAzOiBFbGVjdHJvbWFnbmV0aWMgR2x1ZScsXG4gICAgc2hvcnRUaXRsZTogJ0F0b21zICYgUGhvdG9ucycsXG4gICAgbWlsZXN0b25lTGFiZWw6ICdOZXV0cmFsIEF0b21zICg4IHUpJyxcbiAgICBtaWxlc3RvbmVNYXNzVTogOCxcbiAgICB1bmxvY2tzOiBbJ2UtJywgJ2dhbW1hJ10sXG4gICAgcmVjaXBlczogW1JFQ0lQRV9IWURST0dFTl0sXG4gICAgdGFyZ2V0Q29tcGxldGlvbnM6IDMsXG4gICAgY29udmV5b3JTcGVlZDogMC4wODIsXG4gICAgc3Bhd25JbnRlcnZhbDogMS44LFxuICAgIHNwYXduUG9vbDogW1xuICAgICAgeyBwYXJ0aWNsZUlkOiAncCsnLCB3ZWlnaHQ6IDMwIH0sXG4gICAgICB7IHBhcnRpY2xlSWQ6ICdlLScsIHdlaWdodDogMzAgfSxcbiAgICAgIHsgcGFydGljbGVJZDogJ2dhbW1hJywgd2VpZ2h0OiAyNiB9LFxuICAgICAgeyBwYXJ0aWNsZUlkOiAnZycsIHdlaWdodDogMTQgfSxcbiAgICBdLFxuICAgIGludHJvV2l6YXJkOiBbXG4gICAgICB7XG4gICAgICAgIGJhZGdlOiAnTkVXIEZBTUlMWSBcdTIwMjIgTEVQVE9OUyAmIFBIT1RPTlMnLFxuICAgICAgICB0aXRsZTogJ0J1aWxkaW5nIE5ldXRyYWwgQXRvbXMnLFxuICAgICAgICBib2R5OiAnTWVldCB0aGUgRWxlY3Ryb24gKGVcdTIwN0IpLCBhIGNvb2wgY3lhbiBMZXB0b24gd2l0aCBlbGVjdHJpYyBjaGFyZ2UgLTEuIEVsZWN0cm9ucyBkbyBOT1QgZmVlbCB0aGUgU3Ryb25nIEZvcmNlIChHbHVvbnMpXHUyMDE0aW5zdGVhZCwgdGhleSBiaW5kIHRvIFByb3RvbnMgKCsxKSBieSBleGNoYW5naW5nIFBob3RvbnMgKFx1MDNCMyksIGNhcnJpZXJzIG9mIHRoZSBFbGVjdHJvbWFnbmV0aWMgRm9yY2UhJyxcbiAgICAgICAgZm9ybXVsYTogJ0h5ZHJvZ2VuIChcdTAwQjlIKTogcFx1MjA3QSAoKzEpICsgZVx1MjA3QiAoLTEpIHZpYSBcdTAzQjMgIFx1MjE5MiAgTmV0IENoYXJnZSA9IDAnLFxuICAgICAgICByZWFsV29ybGQ6ICdSZWFsIFdvcmxkOiBQaG90b24gZXhjaGFuZ2UgYmV0d2VlbiBlbGVjdHJvbnMgYW5kIG51Y2xlaSBjcmVhdGVzIGFsbCBjaGVtaXN0cnksIHdhdGVyLCBhaXIsIGFuZCBsaWdodCEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNsZWFyV2l6YXJkOiB7XG4gICAgICBiYWRnZTogJ01JTEVTVE9ORSBDTEVBUkVEIFx1MjAyMiA4IHUnLFxuICAgICAgdGl0bGU6ICdFbGVjdHJvbWFnbmV0aXNtIE1hc3RlcmVkIScsXG4gICAgICBib2R5OiAnWW91XHUyMDE5dmUgYXNzZW1ibGVkIG5ldXRyYWwgYXRvbXMhIE5vdyB3ZSBkaXZlIGludG8gdGhlIFdlYWsgTnVjbGVhciBGb3JjZVx1MjAxNHVubG9ja2luZyB0aGUgV1x1MjA3QiBCb3NvbiBhbmQgdGhlIGdob3N0bHkgQW50aW5ldXRyaW5vIChcdTAzQkRcdTAzMDRcdTIwOTEpLicsXG4gICAgICByZWFsV29ybGQ6ICdVbmxvY2tlZDogV2VhayBGb3JjZSAoV1x1MjA3QikgJiBMZXB0b24gTnVtYmVyIENvbnNlcnZhdGlvbi4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBuYW1lOiAnU3RhZ2UgNDogUmFkaW9hY3RpdmUgQmV0YSBEZWNheScsXG4gICAgc2hvcnRUaXRsZTogJ1dlYWsgRm9yY2UgJiBMZXB0b24gTGF3JyxcbiAgICBtaWxlc3RvbmVMYWJlbDogJ0NhcmJvbi0xNCBNaWxlc3RvbmUgKDE0IHUpJyxcbiAgICBtaWxlc3RvbmVNYXNzVTogMTQsXG4gICAgdW5sb2NrczogWydXLScsICd2ZScsICd2ZV9iYXInXSxcbiAgICByZWNpcGVzOiBbUkVDSVBFX0JFVEFfREVDQVldLFxuICAgIHRhcmdldENvbXBsZXRpb25zOiAyLFxuICAgIGNvbnZleW9yU3BlZWQ6IDAuMDgyLFxuICAgIHNwYXduSW50ZXJ2YWw6IDEuNzUsXG4gICAgc3Bhd25Qb29sOiBbXG4gICAgICB7IHBhcnRpY2xlSWQ6ICdXLScsIHdlaWdodDogMjQgfSxcbiAgICAgIHsgcGFydGljbGVJZDogJ3ArJywgd2VpZ2h0OiAyNCB9LFxuICAgICAgeyBwYXJ0aWNsZUlkOiAnZS0nLCB3ZWlnaHQ6IDI0IH0sXG4gICAgICB7IHBhcnRpY2xlSWQ6ICd2ZV9iYXInLCB3ZWlnaHQ6IDIwIH0sXG4gICAgICB7IHBhcnRpY2xlSWQ6ICd2ZScsIHdlaWdodDogOCB9LFxuICAgIF0sXG4gICAgaW50cm9XaXphcmQ6IFtcbiAgICAgIHtcbiAgICAgICAgYmFkZ2U6ICdORVcgTEFXIFx1MjAyMiBMRVBUT04gTlVNQkVSIENPTlNFUlZBVElPTicsXG4gICAgICAgIHRpdGxlOiAnSG93IFJhZGlvYWN0aXZlIEJldGEgRGVjYXkgV29ya3MnLFxuICAgICAgICBib2R5OiAnQSBsb25lIE5ldXRyb24gKG5cdTIwNzAsIGNoYXJnZSAwLCBMZXB0b24gTnVtYmVyIDApIHRyYW5zZm9ybXMgdmlhIGEgV1x1MjA3QiBCb3NvbiBpbnRvIGEgUHJvdG9uIChwXHUyMDdBKSArIEVsZWN0cm9uIChlXHUyMDdCKS4gQmVjYXVzZSBhbiBFbGVjdHJvbiBjcmVhdGVzIExlcHRvbiBOdW1iZXIgKzEsIHRoZSB1bml2ZXJzZSBNVVNUIGFsc28gZW1pdCBhbiBBbnRpbmV1dHJpbm8gKFx1MDNCRFx1MDMwNFx1MjA5MSwgTGVwdG9uIE51bWJlciAtMSkgc28gdG90YWwgTGVwdG9uIE51bWJlciBzdGF5cyAwIScsXG4gICAgICAgIGZvcm11bGE6ICduXHUyMDcwIFx1MjE5MiBwXHUyMDdBICsgZVx1MjA3QiArIFx1MDNCRFx1MDMwNFx1MjA5MSAgIHwgICBROiArMSAtIDEgKyAwID0gMCAgIHwgICBMOiAwICsgKCsxKSArICgtMSkgPSAwJyxcbiAgICAgICAgcmVhbFdvcmxkOiAnUmVhbCBXb3JsZDogQmV0YSBkZWNheSBwb3dlcnMgQ2FyYm9uLTE0IGRhdGluZyBvZiBkaW5vc2F1ci1lcmEgZm9zc2lscyAmIGFuY2llbnQgYXJ0aWZhY3RzLCBwbHVzIGxpZmUtc2F2aW5nIFBFVCBtZWRpY2FsIGltYWdpbmchJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjbGVhcldpemFyZDoge1xuICAgICAgYmFkZ2U6ICdNSUxFU1RPTkUgQ0xFQVJFRCBcdTIwMjIgMTQgdSAoQ0FSQk9OLTE0KScsXG4gICAgICB0aXRsZTogJ0hlYXZ5IFF1YXJrcyAmIFpcdTIwNzAgQm9zb24gVW5sb2NrZWQhJyxcbiAgICAgIGJvZHk6ICdDbGVhcmluZyB0aGUgQ2FyYm9uLTE0IG1pbGVzdG9uZSB1cGdyYWRlZCB5b3VyIGNvbGxpZGVyIGVuZXJneSEgWW91IGhhdmUgdW5sb2NrZWQgMm5kLWdlbmVyYXRpb24gcXVhcmtzIChDaGFybSAmIFN0cmFuZ2UpLCBNdW9ucywgYW5kIHRoZSBuZXV0cmFsIFpcdTIwNzAgQm9zb24uJyxcbiAgICAgIHJlYWxXb3JsZDogJ0NoZWNrIHRoZSBTdGFuZGFyZCBNb2RlbCBUYWJsZSBbVF0gdG8gaW5zcGVjdCB5b3VyIG5ld2x5IHVubG9ja2VkIHBhcnRpY2xlcyEnLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBuYW1lOiAnU3RhZ2UgNTogSGVhdnkgRmxhdm9yICYgWlx1MjA3MCBDdXJyZW50cycsXG4gICAgc2hvcnRUaXRsZTogJzJuZCBHZW4gJiBaXHUyMDcwIEJvc29uJyxcbiAgICBtaWxlc3RvbmVMYWJlbDogJ0NvbGxpZGVyIEZyb250aWVyICgyMiB1KScsXG4gICAgbWlsZXN0b25lTWFzc1U6IDIyLFxuICAgIHVubG9ja3M6IFsnYycsICdzJywgJ211LScsICd2bXUnLCAnWjAnXSxcbiAgICByZWNpcGVzOiBbUkVDSVBFX1pfU0NBVFRFUiwgUkVDSVBFX0hFQVZZX0JBUllPTiwgUkVDSVBFX1pfU0NBVFRFUl0sXG4gICAgdGFyZ2V0Q29tcGxldGlvbnM6IDMsXG4gICAgY29udmV5b3JTcGVlZDogMC4wODgsXG4gICAgc3Bhd25JbnRlcnZhbDogMS42NSxcbiAgICBzcGF3blBvb2w6IFtcbiAgICAgIHsgcGFydGljbGVJZDogJ3ZlJywgd2VpZ2h0OiAxOCB9LFxuICAgICAgeyBwYXJ0aWNsZUlkOiAnZS0nLCB3ZWlnaHQ6IDE4IH0sXG4gICAgICB7IHBhcnRpY2xlSWQ6ICdaMCcsIHdlaWdodDogMTggfSxcbiAgICAgIHsgcGFydGljbGVJZDogJ2MnLCB3ZWlnaHQ6IDE2IH0sXG4gICAgICB7IHBhcnRpY2xlSWQ6ICdzJywgd2VpZ2h0OiAxNCB9LFxuICAgICAgeyBwYXJ0aWNsZUlkOiAnZCcsIHdlaWdodDogMTAgfSxcbiAgICAgIHsgcGFydGljbGVJZDogJ2cnLCB3ZWlnaHQ6IDE0IH0sXG4gICAgXSxcbiAgICBpbnRyb1dpemFyZDogW1xuICAgICAge1xuICAgICAgICBiYWRnZTogJ0NPTExJREVSIFVQR1JBREUgXHUyMDIyIDJORCBHRU5FUkFUSU9OJyxcbiAgICAgICAgdGl0bGU6ICdOZXV0cmFsIFdlYWsgQ3VycmVudHMgJiBIZWF2eSBRdWFya3MnLFxuICAgICAgICBib2R5OiAnWW91XHUyMDE5bGwgaGFuZGxlIHR3byBjb2xsaWRlciBkZXRlY3RvcnMgaW4gdGhpcyBzdGFnZTpcXG5cdTIwMjIgWlx1MjA3MCBOZXV0cmFsIFNjYXR0ZXJpbmc6IEEgTmV1dHJpbm8gKFx1MDNCRFx1MjA5MSkgbnVkZ2VzIGFuIEVsZWN0cm9uIChlXHUyMDdCKSB2aWEgYSBaXHUyMDcwIEJvc29uIHdpdGhvdXQgc3dhcHBpbmcgY2hhcmdlLlxcblx1MjAyMiBIZWF2eSBDaGFybWVkIEJhcnlvbjogQ29tYmluZSBDaGFybSAoKzIvMykgKyBTdHJhbmdlICgtMS8zKSArIERvd24gKC0xLzMpIHF1YXJrcyB3aXRoIFIrRytCIGNvbG9yIG5ldXRyYWxpdHkgdmlhIGEgR2x1b24hJyxcbiAgICAgICAgZm9ybXVsYTogJ1pcdTIwNzA6IFx1MDNCRFx1MjA5MSArIGVcdTIwN0IgKFE6LTEsIEw6KzIpICAgfCAgIFx1MDM5RVx1MjA3MGM6IGMgKyBzICsgZCAoUTowLCBSK0crQiknLFxuICAgICAgICByZWFsV29ybGQ6ICdSZWFsIFdvcmxkOiBNYXNzaXZlIHVuZGVyZ3JvdW5kIG5ldXRyaW5vIGRldGVjdG9ycyBhbmQgQ0VSTlx1MjAxOXMgTGFyZ2UgSGFkcm9uIENvbGxpZGVyIHJlY29yZCB0aGVzZSBleGFjdCBGZXlubWFuIHZlcnRpY2VzIScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2xlYXJXaXphcmQ6IHtcbiAgICAgIGJhZGdlOiAnTUlMRVNUT05FIENMRUFSRUQgXHUyMDIyIDIyIHUnLFxuICAgICAgdGl0bGU6ICdUaGUgSGlnZ3MgRmllbGQgQXdha2VucyEnLFxuICAgICAgYm9keTogJ1lvdSBoYXZlIHJlYWNoZWQgbWF4aW11bSBjb2xsaWRlciBlbmVyZ3ksIHVubG9ja2luZyB0aGUgM3JkIGdlbmVyYXRpb24gKFRvcCwgQm90dG9tLCBUYXUpIGFuZCB0aGUgMTd0aCBmdW5kYW1lbnRhbCBmaWVsZDogdGhlIEhpZ2dzIEJvc29uIChIXHUyMDcwKSEnLFxuICAgICAgcmVhbFdvcmxkOiAnRmluYWwgU3RhZ2U6IFdpdG5lc3MgaG93IHRoZSBIaWdncyBmaWVsZCBnaXZlcyBlbGVtZW50YXJ5IHBhcnRpY2xlcyB0aGVpciBpbmVydGlhIChtYXNzKS4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBuYW1lOiAnU3RhZ2UgNjogVGhlIEhpZ2dzIEZpZWxkICYgSW5lcnRpYScsXG4gICAgc2hvcnRUaXRsZTogJ0hpZ2dzIEJvc29uICgxN3RoIEZpZWxkKScsXG4gICAgbWlsZXN0b25lTGFiZWw6ICdTdGFuZGFyZCBNb2RlbCBDb21wbGV0ZSAoMzAgdSknLFxuICAgIG1pbGVzdG9uZU1hc3NVOiAzMCxcbiAgICB1bmxvY2tzOiBbJ3QnLCAnYicsICd0YXUtJywgJ3Z0YXUnLCAnSDAnLCAndF9iYXInLCAnVysnXSxcbiAgICByZWNpcGVzOiBbUkVDSVBFX0hJR0dTX1RPUCwgUkVDSVBFX0hJR0dTX1dXXSxcbiAgICB0YXJnZXRDb21wbGV0aW9uczogMixcbiAgICBjb252ZXlvclNwZWVkOiAwLjA4OCxcbiAgICBzcGF3bkludGVydmFsOiAxLjY1LFxuICAgIHNwYXduUG9vbDogW1xuICAgICAgeyBwYXJ0aWNsZUlkOiAndCcsIHdlaWdodDogMjIgfSxcbiAgICAgIHsgcGFydGljbGVJZDogJ3RfYmFyJywgd2VpZ2h0OiAyMiB9LFxuICAgICAgeyBwYXJ0aWNsZUlkOiAnSDAnLCB3ZWlnaHQ6IDI0IH0sXG4gICAgICB7IHBhcnRpY2xlSWQ6ICdXKycsIHdlaWdodDogMTYgfSxcbiAgICAgIHsgcGFydGljbGVJZDogJ1ctJywgd2VpZ2h0OiAxNiB9LFxuICAgIF0sXG4gICAgaW50cm9XaXphcmQ6IFtcbiAgICAgIHtcbiAgICAgICAgYmFkZ2U6ICdGSU5BTCBGUk9OVElFUiBcdTIwMjIgVEhFIDE3VEggRklFTEQnLFxuICAgICAgICB0aXRsZTogJ0hvdyB0aGUgSGlnZ3MgRmllbGQgR2l2ZXMgUGFydGljbGVzIEluZXJ0aWEnLFxuICAgICAgICBib2R5OiAnSW1hZ2luZSBzcGFjZSBmaWxsZWQgd2l0aCBpbnZpc2libGUgY29zbWljIG1vbGFzc2VzXHUyMDE0dGhhdCBpcyB0aGUgSGlnZ3MgRmllbGQhIFBhcnRpY2xlcyB0aGF0IGludGVyYWN0IHN0cm9uZ2x5IHdpdGggdGhlIEhpZ2dzIEJvc29uIChIXHUyMDcwKSwgbGlrZSB0aGUgVG9wIFF1YXJrICh0KSBhbmQgVyBCb3NvbnMgKFdcdTIwN0EvV1x1MjA3QiksIGZlZWwgbW9yZSByZXNpc3RhbmNlIHRvIHNwZWVkaW5nIHVwXHUyMDE0d2hpY2ggd2UgbWVhc3VyZSBhcyBNQVNTIChpbmVydGlhKSEnLFxuICAgICAgICBmb3JtdWxhOiAndCAoKzIvMykgKyB0XHUwMzA0ICgtMi8zKSArIEhcdTIwNzAgKDApICAgfCAgIFdcdTIwN0EgKCsxKSArIFdcdTIwN0IgKC0xKSArIEhcdTIwNzAgKDApJyxcbiAgICAgICAgcmVhbFdvcmxkOiAnUmVhbCBXb3JsZDogRGlzY292ZXJlZCBhdCBDRVJOIGluIDIwMTIsIHRoZSBIaWdncyBib3NvbiBjb21wbGV0ZWQgdGhlIDE3LWZpZWxkIFN0YW5kYXJkIE1vZGVsIHBlcmlvZGljIHRhYmxlIScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2xlYXJXaXphcmQ6IHtcbiAgICAgIGJhZGdlOiAnU1RBTkRBUkQgTU9ERUwgTUFTVEVSRUQhJyxcbiAgICAgIHRpdGxlOiAnTWFzdGVyIFBhcnRpY2xlIEN1cmF0b3IgQ2VydGlmaWVkJyxcbiAgICAgIGJvZHk6ICdBbGwgMTcgZnVuZGFtZW50YWwgcXVhbnR1bSBmaWVsZHMgYXJlIG5vdyB1bmxvY2tlZCBpbiB5b3VyIFN0YW5kYXJkIE1vZGVsIFBlcmlvZGljIFRhYmxlISBZb3UgY29uc2VydmVkIEVsZWN0cmljIENoYXJnZSwgQ29sb3IgQ2hhcmdlLCBhbmQgTGVwdG9uIE51bWJlciBmcm9tIFByb3RvbnMgYWxsIHRoZSB3YXkgdG8gdGhlIEhpZ2dzIEZpZWxkLicsXG4gICAgICByZWFsV29ybGQ6ICdZb3UgY2FuIHJlcGxheSBhbnkgc3RhZ2UgZnJvbSB0aGUgQ3VyYXRvciBMb2cgb3IgZXhwbG9yZSBldmVyeSBwYXJ0aWNsZSBpbiB0aGUgU3RhbmRhcmQgTW9kZWwgVGFibGUgW1RdIScsXG4gICAgfSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTdGFnZUJ5SWQoaWQ6IG51bWJlcik6IFN0YWdlRGVmIHtcbiAgcmV0dXJuIFNUQUdFUy5maW5kKChzKSA9PiBzLmlkID09PSBpZCkgPz8gU1RBR0VTWzBdO1xufVxuIiwgImltcG9ydCB7IENPTE9SX0NIQVJHRV9IRVgsIEZBTUlMWV9DT0xPUlMsIFBBUlRJQ0xFUywgZm9ybWF0Q2hhcmdlVGhpcmRzIH0gZnJvbSAnLi4vZGF0YS9wYXJ0aWNsZXMnO1xuaW1wb3J0IHtcbiAgQ29sb3JDaGFyZ2UsXG4gIENvbnNlcnZhdGlvbkNoZWNrLFxuICBDb252ZXlvclRpbGUsXG4gIFBhcnRpY2xlSWQsXG4gIFZlcnRleFJlY2lwZSxcbiAgVmVydGV4U2xvdFN0YXRlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRmxvYXRpbmdCdXJzdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB0ZXh0OiBzdHJpbmc7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGFnZTogbnVtYmVyO1xuICBtYXhBZ2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBhZ2U6IG51bWJlcjtcbiAgbWF4QWdlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGF5b3V0TWV0cmljcyB7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICBpc1BvcnRyYWl0OiBib29sZWFuO1xuICBpc0NvbXBhY3Q6IGJvb2xlYW47XG4gIHRpbGVTaXplOiBudW1iZXI7XG4gIGNvbnZleW9yWTogbnVtYmVyO1xuICBjb252ZXlvckxlZnQ6IG51bWJlcjtcbiAgY29udmV5b3JSaWdodDogbnVtYmVyO1xuICBnYXRlWDogbnVtYmVyO1xuICBnYXRlWTogbnVtYmVyO1xuICBnYXRlUmFkaXVzOiBudW1iZXI7XG4gIGNoYW1iZXJYOiBudW1iZXI7XG4gIGNoYW1iZXJZOiBudW1iZXI7XG4gIGNoYW1iZXJXOiBudW1iZXI7XG4gIGNoYW1iZXJIOiBudW1iZXI7XG4gIHNsb3RQb3NpdGlvbnM6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHNpemU6IG51bWJlciB9W107XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmVuZGVyU3RhdGUge1xuICB0aW1lOiBudW1iZXI7XG4gIGNvbnZleW9yT2Zmc2V0OiBudW1iZXI7XG4gIHBhdXNlZDogYm9vbGVhbjtcbiAgY29uc2VydmF0aW9uUGF1c2U6IGJvb2xlYW47XG4gIGdhdGVEaXZlcnQ6IGJvb2xlYW47XG4gIHJlY2lwZTogVmVydGV4UmVjaXBlO1xuICB0aWxlczogQ29udmV5b3JUaWxlW107XG4gIHNsb3RzOiBWZXJ0ZXhTbG90U3RhdGVbXTtcbiAgY2hlY2s6IENvbnNlcnZhdGlvbkNoZWNrO1xuICBncmlkRmxhc2g6IG51bWJlcjsgLy8gMC4uMSBjeWFuL2dvbGQgZ2xvdyBvbiBzdWNjZXNzZnVsIG1hdGNoXG4gIGdyaWRGbGFzaENvbG9yOiBzdHJpbmc7XG4gIGRyYWdUaWxlOiB7XG4gICAgdGlsZTogQ29udmV5b3JUaWxlO1xuICAgIHg6IG51bWJlcjtcbiAgICB5OiBudW1iZXI7XG4gICAgaG92ZXJTbG90SWR4OiBudW1iZXI7XG4gIH0gfCBudWxsO1xuICBidXJzdHM6IEZsb2F0aW5nQnVyc3RbXTtcbiAgc3BhcmtzOiBTcGFya1BhcnRpY2xlW107XG4gIHNob3dIaW50czogYm9vbGVhbjtcbiAgaXNDb2Fyc2VQb2ludGVyOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgUXVhbnR1bVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwdWJsaWMgbGF5b3V0OiBMYXlvdXRNZXRyaWNzO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDYW52YXMgMkQgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KHdpbmRvdy5pbm5lcldpZHRoLCB3aW5kb3cuaW5uZXJIZWlnaHQsIDQpO1xuICB9XG5cbiAgcmVzaXplKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBzbG90Q291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih3aWR0aCAqIGRwcikpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IoaGVpZ2h0ICogZHByKSk7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt3aWR0aH1weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7aGVpZ2h0fXB4YDtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KHdpZHRoLCBoZWlnaHQsIHNsb3RDb3VudCk7XG4gIH1cblxuICBjb21wdXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBzbG90Q291bnQ6IG51bWJlcik6IExheW91dE1ldHJpY3Mge1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoZWlnaHQgPiB3aWR0aCAqIDEuMDg7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gd2lkdGggPCA2ODAgfHwgaGVpZ2h0IDwgNDYwO1xuXG4gICAgLy8gVG9wIEhVRCB0YWtlcyB+NzRweCBvbiBkZXNrdG9wLCB+MTI2cHggb24gMi1yb3cgcG9ydHJhaXQgcGhvbmVzOyBib3R0b20gdHV0b3JpYWwgc3RyaXAgdGFrZXMgfjYwcHhcbiAgICBjb25zdCB0b3BTYWZlID0gaXNQb3J0cmFpdCA/IDEzMiA6IGlzQ29tcGFjdCA/IDY0IDogNzQ7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzQ29tcGFjdCA/IDYyIDogNjQ7XG4gICAgY29uc3Qgc2lkZVNhZmUgPSBpc0NvbXBhY3QgPyAxNCA6IDM2O1xuXG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDI0MCwgaGVpZ2h0IC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuICAgIGNvbnN0IHRpbGVTaXplID0gTWF0aC5yb3VuZChcbiAgICAgIE1hdGgubWF4KDQ2LCBNYXRoLm1pbihpc1BvcnRyYWl0ID8gNTYgOiA2NCwgTWF0aC5taW4od2lkdGggKiAwLjEwNSwgdXNhYmxlSCAqIDAuMTM1KSkpLFxuICAgICk7XG5cbiAgICBjb25zdCBjb252ZXlvclkgPSBNYXRoLnJvdW5kKHRvcFNhZmUgKyB0aWxlU2l6ZSAqIDAuOCArIChpc1BvcnRyYWl0ID8gMTYgOiAxMikpO1xuICAgIGNvbnN0IGNvbnZleW9yTGVmdCA9IHNpZGVTYWZlICsgMTA7XG4gICAgY29uc3QgY29udmV5b3JSaWdodCA9IHdpZHRoIC0gc2lkZVNhZmUgLSAxMDtcblxuICAgIC8vIERpdmVydGVyIGdhdGUgc2l0cyBhdCA3NCUgYWxvbmcgdGhlIGNvbnZleW9yIHRyYWNrXG4gICAgY29uc3QgZ2F0ZVggPSBNYXRoLnJvdW5kKGNvbnZleW9yTGVmdCArIChjb252ZXlvclJpZ2h0IC0gY29udmV5b3JMZWZ0KSAqIDAuNzQpO1xuICAgIGNvbnN0IGdhdGVZID0gY29udmV5b3JZO1xuICAgIGNvbnN0IGdhdGVSYWRpdXMgPSBNYXRoLm1heCgyMiwgTWF0aC5yb3VuZCh0aWxlU2l6ZSAqIDAuNDMpKTtcblxuICAgIC8vIENlbnRyYWwgRmV5bm1hbiBWZXJ0ZXggR2F0ZSBDaGFtYmVyIGJlbG93IGNvbnZleW9yXG4gICAgY29uc3QgY2hhbWJlclRvcCA9IGNvbnZleW9yWSArIHRpbGVTaXplICogMC44ICsgKGlzQ29tcGFjdCA/IDE4IDogMjYpO1xuICAgIGNvbnN0IGNoYW1iZXJCb3R0b20gPSBoZWlnaHQgLSBib3R0b21TYWZlIC0gKGlzQ29tcGFjdCA/IDYgOiAxMCk7XG4gICAgY29uc3QgY2hhbWJlckggPSBNYXRoLm1heCgyMjAsIE1hdGgubWluKGlzUG9ydHJhaXQgPyA0MjAgOiAzOTUsIGNoYW1iZXJCb3R0b20gLSBjaGFtYmVyVG9wKSk7XG4gICAgY29uc3QgY2hhbWJlclcgPSBNYXRoLm1heChcbiAgICAgIDI4MCxcbiAgICAgIE1hdGgubWluKGlzUG9ydHJhaXQgPyB3aWR0aCAtIHNpZGVTYWZlICogMiA6IDc2MCwgd2lkdGggLSBzaWRlU2FmZSAqIDIpLFxuICAgICk7XG4gICAgY29uc3QgY2hhbWJlclggPSBNYXRoLnJvdW5kKCh3aWR0aCAtIGNoYW1iZXJXKSAqIDAuNSk7XG4gICAgY29uc3QgY2hhbWJlclkgPSBNYXRoLnJvdW5kKGNoYW1iZXJUb3AgKyBNYXRoLm1heCgwLCAoY2hhbWJlckJvdHRvbSAtIGNoYW1iZXJUb3AgLSBjaGFtYmVySCkgKiAwLjQpKTtcblxuICAgIGNvbnN0IHNsb3RQb3NpdGlvbnM6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHNpemU6IG51bWJlciB9W10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNsb3RDb3VudDsgaSsrKSB7XG4gICAgICBzbG90UG9zaXRpb25zLnB1c2goeyB4OiBjaGFtYmVyWCArIGNoYW1iZXJXICogMC41LCB5OiBjaGFtYmVyWSArIGNoYW1iZXJIICogMC41LCBzaXplOiB0aWxlU2l6ZSB9KTtcbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgd2lkdGgsXG4gICAgICBoZWlnaHQsXG4gICAgICBpc1BvcnRyYWl0LFxuICAgICAgaXNDb21wYWN0LFxuICAgICAgdGlsZVNpemUsXG4gICAgICBjb252ZXlvclksXG4gICAgICBjb252ZXlvckxlZnQsXG4gICAgICBjb252ZXlvclJpZ2h0LFxuICAgICAgZ2F0ZVgsXG4gICAgICBnYXRlWSxcbiAgICAgIGdhdGVSYWRpdXMsXG4gICAgICBjaGFtYmVyWCxcbiAgICAgIGNoYW1iZXJZLFxuICAgICAgY2hhbWJlclcsXG4gICAgICBjaGFtYmVySCxcbiAgICAgIHNsb3RQb3NpdGlvbnMsXG4gICAgfTtcbiAgfVxuXG4gIHVwZGF0ZVNsb3RQb3NpdGlvbnMocmVjaXBlOiBWZXJ0ZXhSZWNpcGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IGNoYW1iZXJYLCBjaGFtYmVyWSwgY2hhbWJlclcsIGNoYW1iZXJILCB0aWxlU2l6ZSwgaXNQb3J0cmFpdCB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgLy8gTGVhdmUgcm9vbSBhdCB0b3Agb2YgY2hhbWJlciBmb3IgcmVjaXBlIHRpdGxlIGJhciAofjQ2cHgpIGFuZCBib3R0b20gZm9yIGNvbnNlcnZhdGlvbiBiYXIgKH40MHB4KVxuICAgIGNvbnN0IGlubmVyVG9wID0gY2hhbWJlclkgKyAoaXNQb3J0cmFpdCA/IDUyIDogNTQpO1xuICAgIGNvbnN0IGlubmVyQm90dG9tID0gY2hhbWJlclkgKyBjaGFtYmVySCAtIChpc1BvcnRyYWl0ID8gNDQgOiA0Nik7XG4gICAgY29uc3QgaW5uZXJIID0gTWF0aC5tYXgoMTMwLCBpbm5lckJvdHRvbSAtIGlubmVyVG9wKTtcbiAgICBjb25zdCBjeCA9IGNoYW1iZXJYICsgY2hhbWJlclcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSBpbm5lclRvcCArIGlubmVySCAqIDAuNTtcblxuICAgIC8vIENvdW50IG1heCBzdGFja2VkIHNsb3RzIG9uIG9uZSBzaWRlICgzIGZvciBiYXJ5b25zICYgYmV0YSBkZWNheSwgMiBmb3IgYXRvbXMvSGlnZ3MpXG4gICAgY29uc3QgaGFzVGhyZWVTdGFja2VkID0gcmVjaXBlLnNsb3RzLmxlbmd0aCA+PSA0O1xuICAgIGNvbnN0IG1heFNsb3RCeUhlaWdodCA9IGhhc1RocmVlU3RhY2tlZCA/IE1hdGguZmxvb3IoKGlubmVySCAtIDQ2KSAvIDMuMTUpIDogTWF0aC5mbG9vcigoaW5uZXJIIC0gMzYpIC8gMi4yNSk7XG4gICAgY29uc3Qgc2xvdFNpemUgPSBNYXRoLnJvdW5kKE1hdGgubWluKHRpbGVTaXplICsgMiwgbWF4U2xvdEJ5SGVpZ2h0LCBjaGFtYmVyVyAqIDAuMTYpKTtcbiAgICBjb25zdCBjbGFtcGVkU2xvdCA9IE1hdGgubWF4KDQwLCBzbG90U2l6ZSk7XG5cbiAgICB0aGlzLmxheW91dC5zbG90UG9zaXRpb25zID0gcmVjaXBlLnNsb3RzLm1hcCgocykgPT4ge1xuICAgICAgY29uc3Qgc3BhblggPSBjaGFtYmVyVyAqIChpc1BvcnRyYWl0ID8gMC4zNyA6IDAuMzYpO1xuICAgICAgY29uc3Qgc3BhblkgPSBoYXNUaHJlZVN0YWNrZWQgPyBpbm5lckggKiAwLjcyIDogaW5uZXJIICogMC42MjtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoY3ggKyBzLnJ4ICogc3BhblgpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKGN5ICsgcy5yeSAqIHNwYW5ZKSxcbiAgICAgICAgc2l6ZTogY2xhbXBlZFNsb3QsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgcmVuZGVyKHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMudXBkYXRlU2xvdFBvc2l0aW9ucyhzdGF0ZS5yZWNpcGUpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCB9ID0gdGhpcy5sYXlvdXQ7XG5cbiAgICAvLyAxLiBEYXJrIHNsYXRlL2NoYXJjb2FsIGdyaWQgYmFja2dyb3VuZFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBiMGYxNyc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgdGhpcy5kcmF3Qmx1ZXByaW50R3JpZChjdHgsIHN0YXRlKTtcbiAgICB0aGlzLmRyYXdDb252ZXlvclRyYWNrKGN0eCwgc3RhdGUpO1xuICAgIHRoaXMuZHJhd1ZlcnRleENoYW1iZXIoY3R4LCBzdGF0ZSk7XG4gICAgdGhpcy5kcmF3Q29udmV5b3JUaWxlcyhjdHgsIHN0YXRlKTtcblxuICAgIC8vIERyYWdnaW5nIGdob3N0IHRpbGUgb24gdG9wIG9mIGV2ZXJ5dGhpbmdcbiAgICBpZiAoc3RhdGUuZHJhZ1RpbGUpIHtcbiAgICAgIGNvbnN0IHsgdGlsZSwgeCwgeSB9ID0gc3RhdGUuZHJhZ1RpbGU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC45NDtcbiAgICAgIHRoaXMuZHJhd1BhcnRpY2xlVGlsZShcbiAgICAgICAgY3R4LFxuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB0aGlzLmxheW91dC50aWxlU2l6ZSAqIDEuMSxcbiAgICAgICAgdGlsZS5wYXJ0aWNsZUlkLFxuICAgICAgICB0aWxlLmNvbG9yQ2hhcmdlLFxuICAgICAgICB0cnVlLFxuICAgICAgICBmYWxzZSxcbiAgICAgICk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFNwYXJrcyAmIGZsb2F0aW5nIGJ1cnN0c1xuICAgIHRoaXMuZHJhd0VmZmVjdHMoY3R4LCBzdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCbHVlcHJpbnRHcmlkKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHN0ZXAgPSAzNjtcblxuICAgIC8vIFN1YnRsZSByYWRpYWwgYW1iaWVudCB2aWduZXR0ZVxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB3aWR0aCAqIDAuNSxcbiAgICAgIGhlaWdodCAqIDAuNTIsXG4gICAgICA0MCxcbiAgICAgIHdpZHRoICogMC41LFxuICAgICAgaGVpZ2h0ICogMC41MixcbiAgICAgIE1hdGgubWF4KHdpZHRoLCBoZWlnaHQpICogMC43MixcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDIyLCAzNCwgNTYsIDAuMzgpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoOCwgMTEsIDE4LCAwLjEpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gR3JpZCBsaW5lc1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IGZsYXNoQm9vc3QgPSBzdGF0ZS5ncmlkRmxhc2ggKiAwLjM1O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICBzdGF0ZS5ncmlkRmxhc2ggPiAwLjAxXG4gICAgICAgID8gYHJnYmEoNTYsIDE4OSwgMjQ4LCAkezAuMTIgKyBmbGFzaEJvb3N0fSlgXG4gICAgICAgIDogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4wNzUpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9ICh3aWR0aCAlIHN0ZXApICogMC41OyB4IDwgd2lkdGg7IHggKz0gc3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IChoZWlnaHQgJSBzdGVwKSAqIDAuNTsgeSA8IGhlaWdodDsgeSArPSBzdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh3aWR0aCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEdsb3dpbmcgZ3JpZCBmbGFzaCBvdmVybGF5IG9uIHN1Y2Nlc3NmdWwgcGFydGljbGUgbWF0Y2hcbiAgICBpZiAoc3RhdGUuZ3JpZEZsYXNoID4gMC4wMSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGNvbnN0IGZnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgICB0aGlzLmxheW91dC5jaGFtYmVyWCArIHRoaXMubGF5b3V0LmNoYW1iZXJXICogMC41LFxuICAgICAgICB0aGlzLmxheW91dC5jaGFtYmVyWSArIHRoaXMubGF5b3V0LmNoYW1iZXJIICogMC41LFxuICAgICAgICAyMCxcbiAgICAgICAgdGhpcy5sYXlvdXQuY2hhbWJlclggKyB0aGlzLmxheW91dC5jaGFtYmVyVyAqIDAuNSxcbiAgICAgICAgdGhpcy5sYXlvdXQuY2hhbWJlclkgKyB0aGlzLmxheW91dC5jaGFtYmVySCAqIDAuNSxcbiAgICAgICAgTWF0aC5tYXgod2lkdGgsIGhlaWdodCkgKiAwLjYsXG4gICAgICApO1xuICAgICAgZmcuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDU2LCAxODksIDI0OCwgJHtzdGF0ZS5ncmlkRmxhc2ggKiAwLjI4fSlgKTtcbiAgICAgIGZnLmFkZENvbG9yU3RvcCgwLjU1LCBgcmdiYSgyNTAsIDIwNCwgMjEsICR7c3RhdGUuZ3JpZEZsYXNoICogMC4xNH0pYCk7XG4gICAgICBmZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGZnO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb252ZXlvclRyYWNrKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IGNvbnZleW9yTGVmdCwgY29udmV5b3JSaWdodCwgY29udmV5b3JZLCB0aWxlU2l6ZSwgZ2F0ZVgsIGdhdGVZLCBnYXRlUmFkaXVzIH0gPVxuICAgICAgdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgdHJhY2tIID0gdGlsZVNpemUgKyAyMDtcbiAgICBjb25zdCB0cmFja1kgPSBjb252ZXlvclkgLSB0cmFja0ggKiAwLjU7XG4gICAgY29uc3QgdHJhY2tXID0gY29udmV5b3JSaWdodCAtIGNvbnZleW9yTGVmdDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gT3V0ZXIgdHJhY2sgaG91c2luZ1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgY29udmV5b3JMZWZ0LCB0cmFja1ksIHRyYWNrVywgdHJhY2tILCAxNCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgMzgsIDAuOTIpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuY29uc2VydmF0aW9uUGF1c2VcbiAgICAgID8gJ3JnYmEoMjUxLCAxNDYsIDYwLCAwLjcpJ1xuICAgICAgOiBzdGF0ZS5wYXVzZWRcbiAgICAgICAgPyAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjM1KSdcbiAgICAgICAgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzgpJztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBHbG93aW5nIGlubmVyIGd1aWRlIHJhaWxcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5wYXVzZWRcbiAgICAgID8gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4xNCknXG4gICAgICA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGNvbnZleW9yTGVmdCArIDIwLCBjb252ZXlvclkpO1xuICAgIGN0eC5saW5lVG8oY29udmV5b3JSaWdodCAtIDIwLCBjb252ZXlvclkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEFuaW1hdGVkIGNoZXZyb24gYmVsdCBtYXJrZXJzXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGNvbnZleW9yTGVmdCArIDQsIHRyYWNrWSArIDQsIHRyYWNrVyAtIDgsIHRyYWNrSCAtIDgsIDEwKTtcbiAgICBjdHguY2xpcCgpO1xuICAgIGNvbnN0IGNoZXZTcGFjaW5nID0gMzg7XG4gICAgY29uc3Qgc2hpZnQgPSAoc3RhdGUuY29udmV5b3JPZmZzZXQgKiAxODApICUgY2hldlNwYWNpbmc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuY29uc2VydmF0aW9uUGF1c2VcbiAgICAgID8gJ3JnYmEoMjUxLCAxNDYsIDYwLCAwLjIyKSdcbiAgICAgIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBmb3IgKGxldCB4ID0gY29udmV5b3JMZWZ0IC0gY2hldlNwYWNpbmcgKyBzaGlmdDsgeCA8IGNvbnZleW9yUmlnaHQgKyBjaGV2U3BhY2luZzsgeCArPSBjaGV2U3BhY2luZykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4IC0gNywgY29udmV5b3JZIC0gMTEpO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgNCwgY29udmV5b3JZKTtcbiAgICAgIGN0eC5saW5lVG8oeCAtIDcsIGNvbnZleW9yWSArIDExKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIExlZnQgRW1pdHRlciBMYWJlbCAmIFJpZ2h0IFJlY3ljbGUgVmVudCBMYWJlbFxuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC44KSc7XG4gICAgY3R4LmZpbGxUZXh0KCdRVUFOVFVNIEJFQU0gRU1JVFRFUicsIGNvbnZleW9yTGVmdCArIDEwLCB0cmFja1kgLSA2KTtcblxuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjcyKSc7XG4gICAgY3R4LmZpbGxUZXh0KCdSRUNZQ0xFIFZFTlQgXHUyMTkyJywgY29udmV5b3JSaWdodCAtIDEwLCB0cmFja1kgLSA2KTtcblxuICAgIC8vIERpdmVydGVyIEdhdGUgY29ubmVjdGlvbiBjb25kdWl0IGRvd24gdG8gVmVydGV4IENoYW1iZXJcbiAgICBjb25zdCBjb25kdWl0Q29sb3IgPSBzdGF0ZS5nYXRlRGl2ZXJ0XG4gICAgICA/ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC42NSknXG4gICAgICA6ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMjUpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb25kdWl0Q29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHN0YXRlLmdhdGVEaXZlcnQgPyAzIDogMjtcbiAgICBjdHguc2V0TGluZURhc2goc3RhdGUuZ2F0ZURpdmVydCA/IFs2LCA1XSA6IFs0LCA2XSk7XG4gICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXN0YXRlLnRpbWUgKiAzNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhnYXRlWCwgZ2F0ZVkgKyBnYXRlUmFkaXVzKTtcbiAgICBjdHgubGluZVRvKGdhdGVYLCB0aGlzLmxheW91dC5jaGFtYmVyWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBJbnRlcmFjdGl2ZSBEaXZlcnRlciBHYXRlIFN3aXRjaCBOb2RlIG9uIENvbnZleW9yXG4gICAgY29uc3QgZ2F0ZUdsb3cgPSBzdGF0ZS5nYXRlRGl2ZXJ0ID8gJyMzNGQzOTknIDogJyM5NGEzYjgnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGdhdGVYLCBnYXRlWSwgZ2F0ZVJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5nYXRlRGl2ZXJ0ID8gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjIyKScgOiAncmdiYSgzMCwgNDEsIDU5LCAwLjkpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gZ2F0ZUdsb3c7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gR2F0ZSBhcnJvdyBpY29uIChkb3duIGZvciBEaXZlcnQsIHJpZ2h0IGZvciBCeXBhc3MpXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuZ2F0ZURpdmVydCA/ICcjNmVlN2I3JyA6ICcjY2JkNWUxJztcbiAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBpZiAoc3RhdGUuZ2F0ZURpdmVydCkge1xuICAgICAgY3R4Lm1vdmVUbyhnYXRlWCwgZ2F0ZVkgLSA4KTtcbiAgICAgIGN0eC5saW5lVG8oZ2F0ZVgsIGdhdGVZICsgOCk7XG4gICAgICBjdHgubW92ZVRvKGdhdGVYIC0gNiwgZ2F0ZVkgKyAyKTtcbiAgICAgIGN0eC5saW5lVG8oZ2F0ZVgsIGdhdGVZICsgOCk7XG4gICAgICBjdHgubGluZVRvKGdhdGVYICsgNiwgZ2F0ZVkgKyAyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4Lm1vdmVUbyhnYXRlWCAtIDgsIGdhdGVZKTtcbiAgICAgIGN0eC5saW5lVG8oZ2F0ZVggKyA4LCBnYXRlWSk7XG4gICAgICBjdHgubW92ZVRvKGdhdGVYICsgMiwgZ2F0ZVkgLSA2KTtcbiAgICAgIGN0eC5saW5lVG8oZ2F0ZVggKyA4LCBnYXRlWSk7XG4gICAgICBjdHgubGluZVRvKGdhdGVYICsgMiwgZ2F0ZVkgKyA2KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU21hbGwgbGFiZWwgYmVsb3cvYmVzaWRlIEdhdGUgU3dpdGNoXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0YXRlLmdhdGVEaXZlcnQgPyAnIzZlZTdiNycgOiAnIzk0YTNiOCc7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgc3RhdGUuZ2F0ZURpdmVydCA/ICdHQVRFOiBBVVRPLUlOIFtHXScgOiAnR0FURTogTUFOVUFMIFtHXScsXG4gICAgICBnYXRlWCxcbiAgICAgIHRyYWNrWSAtIDYsXG4gICAgKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdWZXJ0ZXhDaGFtYmVyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IGNoYW1iZXJYLCBjaGFtYmVyWSwgY2hhbWJlclcsIGNoYW1iZXJILCBzbG90UG9zaXRpb25zLCBpc0NvbXBhY3QgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHsgcmVjaXBlLCBzbG90cywgY2hlY2ssIHRpbWUgfSA9IHN0YXRlO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBDaGFtYmVyIGNvbnRhaW5lciBjYXJkXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBjaGFtYmVyWCwgY2hhbWJlclksIGNoYW1iZXJXLCBjaGFtYmVySCwgMTYpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMywgMTksIDMyLCAwLjk0KSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmdyaWRGbGFzaCA+IDAuMDVcbiAgICAgID8gYHJnYmEoNTYsIDE4OSwgMjQ4LCAkezAuNSArIHN0YXRlLmdyaWRGbGFzaCAqIDAuNX0pYFxuICAgICAgOiBzdGF0ZS5jb25zZXJ2YXRpb25QYXVzZVxuICAgICAgICA/ICdyZ2JhKDI1MSwgMTQ2LCA2MCwgMC44NSknXG4gICAgICAgIDogJ3JnYmEoOTksIDEwMiwgMjQxLCAwLjMyKSc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ2hhbWJlciBIZWFkZXIgQmFyIChSZWNpcGUgVGl0bGUgJiBTdWJ0aXRsZSlcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjIsIDMxLCA1MCwgMC45KSc7XG4gICAgdGhpcy5yb3VuZFJlY3RUb3AoY3R4LCBjaGFtYmVyWCwgY2hhbWJlclksIGNoYW1iZXJXLCBpc0NvbXBhY3QgPyA0MiA6IDQ2LCAxNik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5mb250ID0gYDcwMCAke2lzQ29tcGFjdCA/IDEzIDogMTV9cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgY3R4LmZpbGxUZXh0KHJlY2lwZS50aXRsZSwgY2hhbWJlclggKyAxNCwgY2hhbWJlclkgKyAoaXNDb21wYWN0ID8gMTggOiAyMSkpO1xuXG4gICAgY3R4LmZvbnQgPSBgNDAwICR7aXNDb21wYWN0ID8gMTAgOiAxMn1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY29uc3QgbWF4U3ViVyA9IGNoYW1iZXJXIC0gMjg7XG4gICAgbGV0IHN1YlRleHQgPSByZWNpcGUuc3VidGl0bGU7XG4gICAgd2hpbGUgKHN1YlRleHQubGVuZ3RoID4gMTYgJiYgY3R4Lm1lYXN1cmVUZXh0KHN1YlRleHQpLndpZHRoID4gbWF4U3ViVykge1xuICAgICAgc3ViVGV4dCA9IHN1YlRleHQuc2xpY2UoMCwgLTIpICsgJ1x1MjAyNic7XG4gICAgfVxuICAgIGN0eC5maWxsVGV4dChzdWJUZXh0LCBjaGFtYmVyWCArIDE0LCBjaGFtYmVyWSArIChpc0NvbXBhY3QgPyAzNCA6IDM3KSk7XG5cbiAgICAvLyBSZXN1bHQgYmFkZ2UgcHJldmlldyBvbiByaWdodCBvZiB0aXRsZSBsaW5lXG4gICAgY3R4LmZvbnQgPSBgNzAwICR7aXNDb21wYWN0ID8gMTIgOiAxM31weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzM4YmRmOCc7XG4gICAgY3R4LmZpbGxUZXh0KGBUQVJHRVQ6ICR7cmVjaXBlLnJlc3VsdFN5bWJvbH1gLCBjaGFtYmVyWCArIGNoYW1iZXJXIC0gMTQsIGNoYW1iZXJZICsgKGlzQ29tcGFjdCA/IDE4IDogMjEpKTtcblxuICAgIC8vIERyYXcgYXV0aGVudGljIEZleW5tYW4gZGlhZ3JhbSBjb25uZWN0aW5nIGxpbmVzIGJlaGluZCBzbG90cyFcbiAgICB0aGlzLmRyYXdGZXlubWFuTGluZXMoY3R4LCBzdGF0ZSk7XG5cbiAgICAvLyBPcHRpb25hbCBpbmNvbWluZyBmaXhlZCBwYXJ0aWNsZSAoZm9yIEJldGEtRGVjYXkgbjAgLT4gcCsgKyBlLSArIHZlX2JhcilcbiAgICBpZiAocmVjaXBlLmluY29taW5nRml4ZWQpIHtcbiAgICAgIGNvbnN0IGZ4ID0gTWF0aC5yb3VuZChjaGFtYmVyWCArIGNoYW1iZXJXICogMC4xNCk7XG4gICAgICBjb25zdCBmeSA9IE1hdGgucm91bmQoY2hhbWJlclkgKyBjaGFtYmVySCAqIDAuNSk7XG4gICAgICBjb25zdCBzeiA9IE1hdGgubWF4KDQ0LCBNYXRoLnJvdW5kKHNsb3RQb3NpdGlvbnNbMF0uc2l6ZSAqIDAuOTYpKTtcbiAgICAgIHRoaXMuZHJhd1BhcnRpY2xlVGlsZShjdHgsIGZ4LCBmeSwgc3osIHJlY2lwZS5pbmNvbWluZ0ZpeGVkLnBhcnRpY2xlSWQsICdub25lJywgZmFsc2UsIGZhbHNlKTtcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgICAgY3R4LmZpbGxUZXh0KHJlY2lwZS5pbmNvbWluZ0ZpeGVkLmxhYmVsLCBmeCwgZnkgKyBzeiAqIDAuNSArIDE0KTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IEludGVyYWN0aXZlIFZlcnRleCBTbG90c1xuICAgIHNsb3RzLmZvckVhY2goKHNsb3QsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgcG9zID0gc2xvdFBvc2l0aW9uc1tpZHhdO1xuICAgICAgaWYgKCFwb3MpIHJldHVybjtcbiAgICAgIGNvbnN0IGlzSG92ZXIgPSBzdGF0ZS5kcmFnVGlsZT8uaG92ZXJTbG90SWR4ID09PSBpZHg7XG4gICAgICBjb25zdCBoYWxmID0gcG9zLnNpemUgKiAwLjU7XG5cbiAgICAgIC8vIFNsb3QgZnJhbWVcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcG9zLnggLSBoYWxmIC0gNCwgcG9zLnkgLSBoYWxmIC0gNCwgcG9zLnNpemUgKyA4LCBwb3Muc2l6ZSArIDgsIDEyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0hvdmVyXG4gICAgICAgID8gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjE4KSdcbiAgICAgICAgOiBzbG90LmVycm9yRmxhc2ggPiAwLjA1XG4gICAgICAgICAgPyBgcmdiYSgyNTEsIDE0NiwgNjAsICR7MC4yMiAqIHNsb3QuZXJyb3JGbGFzaH0pYFxuICAgICAgICAgIDogJ3JnYmEoMTUsIDIzLCA0MiwgMC44NSknO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzSG92ZXIgPyAyLjQgOiAxLjY7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hvdmVyXG4gICAgICAgID8gJyMzOGJkZjgnXG4gICAgICAgIDogc2xvdC5lcnJvckZsYXNoID4gMC4wNVxuICAgICAgICAgID8gJyNmYjkyM2MnXG4gICAgICAgICAgOiBzbG90LmRlZi5yb2xlID09PSAnYm9zb24nXG4gICAgICAgICAgICA/ICdyZ2JhKDE2OCwgODUsIDI0NywgMC42NSknXG4gICAgICAgICAgICA6ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuNCknO1xuICAgICAgaWYgKCFzbG90LnRpbGUpIGN0eC5zZXRMaW5lRGFzaChbNSwgNF0pO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgLy8gS2V5IHNob3J0Y3V0IG51bWJlciBiYWRnZSAodG9wLWxlZnQgb2YgZW1wdHkgc2xvdClcbiAgICAgIGlmICghc3RhdGUuaXNDb2Fyc2VQb2ludGVyKSB7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjcpJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGAke2lkeCArIDF9YCwgcG9zLnggLSBoYWxmIC0gMSwgcG9zLnkgLSBoYWxmIC0gOCk7XG4gICAgICB9XG5cbiAgICAgIGlmIChzbG90LnRpbGUpIHtcbiAgICAgICAgdGhpcy5kcmF3UGFydGljbGVUaWxlKFxuICAgICAgICAgIGN0eCxcbiAgICAgICAgICBwb3MueCxcbiAgICAgICAgICBwb3MueSxcbiAgICAgICAgICBwb3Muc2l6ZSxcbiAgICAgICAgICBzbG90LnRpbGUucGFydGljbGVJZCxcbiAgICAgICAgICBzbG90LnRpbGUuY29sb3JDaGFyZ2UsXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgc2xvdC5lcnJvckZsYXNoID4gMC4wNSxcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEhpbnQgc3ltYm9sIGZvciBlbXB0eSBzbG90XG4gICAgICAgIGNvbnN0IGhpbnQgPSBzdGF0ZS5zaG93SGludHMgJiYgc2xvdC5kZWYuaGludFN5bWJvbCA/IHNsb3QuZGVmLmhpbnRTeW1ib2wgOiAnPyc7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQocG9zLnNpemUgKiAwLjM4KX1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgICAgc2xvdC5kZWYucm9sZSA9PT0gJ2Jvc29uJ1xuICAgICAgICAgICAgPyAncmdiYSgxOTIsIDEzMiwgMjUyLCAwLjQ1KSdcbiAgICAgICAgICAgIDogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4zNiknO1xuICAgICAgICBjdHguZmlsbFRleHQoaGludCwgcG9zLngsIHBvcy55KTtcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdhbHBoYWJldGljJztcbiAgICAgIH1cblxuICAgICAgLy8gU2xvdCByb2xlIGxhYmVsOiBwbGFjZSB0byB0aGUgbGVmdCBvZiBzdGFja2VkIGxlZnQtY29sdW1uIHNsb3RzLCByaWdodCBvZiBzdGFja2VkIHJpZ2h0LWNvbHVtbiBzbG90cywgb3IgYmVsb3cgYm9zb25cbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc2xvdC5lcnJvckZsYXNoID4gMC4wNSA/ICcjZmRiYTc0JyA6ICcjOTRhM2I4JztcbiAgICAgIGlmIChzbG90LmRlZi5yeCA8IC0wLjMpIHtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KHNsb3QuZGVmLmxhYmVsLnRvVXBwZXJDYXNlKCksIHBvcy54IC0gaGFsZiAtIDEwLCBwb3MueSk7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYWxwaGFiZXRpYyc7XG4gICAgICB9IGVsc2UgaWYgKHNsb3QuZGVmLnJ4ID4gMC4zNSAmJiByZWNpcGUuc2xvdHMubGVuZ3RoID49IDQpIHtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQoc2xvdC5kZWYubGFiZWwudG9VcHBlckNhc2UoKSwgcG9zLnggKyBoYWxmICsgMTAsIHBvcy55KTtcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdhbHBoYWJldGljJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KHNsb3QuZGVmLmxhYmVsLnRvVXBwZXJDYXNlKCksIHBvcy54LCBwb3MueSArIGhhbGYgKyAxNik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBEcmF3IExpdmUgQ29uc2VydmF0aW9uIFJlYWRvdXQgQmFyIGF0IGJvdHRvbSBvZiBjaGFtYmVyXG4gICAgdGhpcy5kcmF3Q29uc2VydmF0aW9uQmFyKGN0eCwgY2hlY2ssIHJlY2lwZSwgdGltZSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RmV5bm1hbkxpbmVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IGNoYW1iZXJYLCBjaGFtYmVyWSwgY2hhbWJlclcsIGNoYW1iZXJILCBzbG90UG9zaXRpb25zIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCB7IHJlY2lwZSwgdGltZSB9ID0gc3RhdGU7XG4gICAgY29uc3QgdmVydGV4WCA9IE1hdGgucm91bmQoY2hhbWJlclggKyBjaGFtYmVyVyAqIDAuNSk7XG4gICAgY29uc3QgdmVydGV4WSA9IE1hdGgucm91bmQoY2hhbWJlclkgKyBjaGFtYmVySCAqIDAuNSk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIENlbnRyYWwgZ2xvd2luZyB2ZXJ0ZXgganVuY3Rpb24gZG90XG4gICAgY29uc3QgcHVsc2UgPSAwLjcgKyAwLjMgKiBNYXRoLnNpbih0aW1lICogNC4yKTtcblxuICAgIGlmIChyZWNpcGUuZGlhZ3JhbUtpbmQgPT09ICdiZXRhX2RlY2F5JyAmJiBzbG90UG9zaXRpb25zLmxlbmd0aCA+PSA0KSB7XG4gICAgICAvLyBJbmNvbWluZyBuMCAtPiBXLSBib3NvbiBzbG90IC0+IDMgb3V0Z29pbmcgZGVjYXkgc2xvdHNcbiAgICAgIGNvbnN0IGZ4ID0gTWF0aC5yb3VuZChjaGFtYmVyWCArIGNoYW1iZXJXICogMC4xNCk7XG4gICAgICBjb25zdCBmeSA9IHZlcnRleFk7XG4gICAgICBjb25zdCBib3NvblBvcyA9IHNsb3RQb3NpdGlvbnNbMF07XG4gICAgICBjb25zdCBvdXRIdWJYID0gTWF0aC5yb3VuZCgoYm9zb25Qb3MueCArIHNsb3RQb3NpdGlvbnNbMV0ueCkgKiAwLjUpO1xuXG4gICAgICAvLyBGZXJtaW9uIGxpbmUgbjAgLT4gYm9zb25cbiAgICAgIHRoaXMuZHJhd0Zlcm1pb25MaW5lKGN0eCwgZnggKyAyNCwgZnksIGJvc29uUG9zLnggLSAyNCwgYm9zb25Qb3MueSwgJyMzNGQzOTknKTtcbiAgICAgIC8vIFdhdnkgd2VhayBXLSBsaW5lIGZyb20gYm9zb24gdG8gZGVjYXkgaHViXG4gICAgICB0aGlzLmRyYXdXYXZ5TGluZShjdHgsIGJvc29uUG9zLnggKyAyNCwgYm9zb25Qb3MueSwgb3V0SHViWCwgYm9zb25Qb3MueSwgJyNjMDg0ZmMnLCB0aW1lKTtcbiAgICAgIC8vIE91dGdvaW5nIGZlcm1pb24gbGluZXMgdG8gcCssIGUtLCB2ZV9iYXJcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgc2xvdFBvc2l0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICB0aGlzLmRyYXdGZXJtaW9uTGluZShcbiAgICAgICAgICBjdHgsXG4gICAgICAgICAgb3V0SHViWCxcbiAgICAgICAgICBib3NvblBvcy55LFxuICAgICAgICAgIHNsb3RQb3NpdGlvbnNbaV0ueCAtIDI0LFxuICAgICAgICAgIHNsb3RQb3NpdGlvbnNbaV0ueSxcbiAgICAgICAgICBpID09PSAxID8gJyMzNGQzOTknIDogJyMyMmQzZWUnLFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5kcmF3VmVydGV4Tm9kZShjdHgsIG91dEh1YlgsIGJvc29uUG9zLnksICcjYzA4NGZjJywgcHVsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTdGFuZGFyZCBpbnRlcmFjdGlvbjogbWF0dGVyIHNsb3RzIG9uIGxlZnQgLT4gY2VudHJhbCBodWIgLT4gYm9zb24gc2xvdCBvbiByaWdodFxuICAgICAgY29uc3QgYm9zb25JZHggPSByZWNpcGUuc2xvdHMuZmluZEluZGV4KChzKSA9PiBzLnJvbGUgPT09ICdib3NvbicpO1xuICAgICAgY29uc3QgYm9zb25Qb3MgPSBib3NvbklkeCA+PSAwID8gc2xvdFBvc2l0aW9uc1tib3NvbklkeF0gOiB7IHg6IHZlcnRleFggKyA4MCwgeTogdmVydGV4WSB9O1xuICAgICAgY29uc3QgaHViWCA9IE1hdGgucm91bmQoY2hhbWJlclggKyBjaGFtYmVyVyAqIDAuNDQpO1xuICAgICAgY29uc3QgaHViWSA9IGJvc29uUG9zLnk7XG5cbiAgICAgIHNsb3RQb3NpdGlvbnMuZm9yRWFjaCgocG9zLCBpZHgpID0+IHtcbiAgICAgICAgaWYgKGlkeCA9PT0gYm9zb25JZHgpIHJldHVybjtcbiAgICAgICAgY29uc3QgbGluZUNvbG9yID1cbiAgICAgICAgICByZWNpcGUuZGlhZ3JhbUtpbmQgPT09ICdiYXJ5b25fM3EnXG4gICAgICAgICAgICA/ICcjZmI5MjNjJ1xuICAgICAgICAgICAgOiByZWNpcGUuZGlhZ3JhbUtpbmQgPT09ICdoaWdnc19jb3VwbGluZydcbiAgICAgICAgICAgICAgPyAnI2ZhY2MxNSdcbiAgICAgICAgICAgICAgOiAnIzM4YmRmOCc7XG4gICAgICAgIHRoaXMuZHJhd0Zlcm1pb25MaW5lKGN0eCwgcG9zLnggKyAyNCwgcG9zLnksIGh1YlgsIGh1YlksIGxpbmVDb2xvcik7XG4gICAgICB9KTtcblxuICAgICAgLy8gTWVkaWF0b3IgbGluZSBmcm9tIGh1YiB0byBib3NvbiBzbG90XG4gICAgICBpZiAocmVjaXBlLnJlcXVpcmVkQm9zb24gPT09ICdnJykge1xuICAgICAgICB0aGlzLmRyYXdHbHVvblNwcmluZyhjdHgsIGh1YlgsIGh1YlksIGJvc29uUG9zLnggLSAyNCwgYm9zb25Qb3MueSwgJyNjMDg0ZmMnLCB0aW1lKTtcbiAgICAgIH0gZWxzZSBpZiAocmVjaXBlLnJlcXVpcmVkQm9zb24gPT09ICdIMCcpIHtcbiAgICAgICAgdGhpcy5kcmF3RGFzaGVkSGlnZ3NMaW5lKGN0eCwgaHViWCwgaHViWSwgYm9zb25Qb3MueCAtIDI0LCBib3NvblBvcy55LCAnI2ZkZTA0NycsIHRpbWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5kcmF3V2F2eUxpbmUoY3R4LCBodWJYLCBodWJZLCBib3NvblBvcy54IC0gMjQsIGJvc29uUG9zLnksICcjYTg1NWY3JywgdGltZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIE91dHB1dCBhcnJvdyByaWdodCBvZiBib3NvbiB0byByZXN1bHQgaW5kaWNhdG9yXG4gICAgICBjb25zdCBvdXRYID0gTWF0aC5taW4oY2hhbWJlclggKyBjaGFtYmVyVyAtIDI4LCBib3NvblBvcy54ICsgNzQpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4zNSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGJvc29uUG9zLnggKyAyNiwgYm9zb25Qb3MueSk7XG4gICAgICBjdHgubGluZVRvKG91dFgsIGJvc29uUG9zLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICB0aGlzLmRyYXdWZXJ0ZXhOb2RlKGN0eCwgaHViWCwgaHViWSwgJyMzOGJkZjgnLCBwdWxzZSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdWZXJ0ZXhOb2RlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBwdWxzZTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCA3ICsgcHVsc2UgKiAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xNiknO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoeCwgeSwgNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5maWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGZXJtaW9uTGluZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICk6IHZvaWQge1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNjU7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MSwgeTEpO1xuICAgIGN0eC5saW5lVG8oeDIsIHkyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBNaWRwb2ludCBGZXlubWFuIGFycm93XG4gICAgY29uc3QgbXggPSAoeDEgKyB4MikgKiAwLjU7XG4gICAgY29uc3QgbXkgPSAoeTEgKyB5MikgKiAwLjU7XG4gICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKHkyIC0geTEsIHgyIC0geDEpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhteCArIE1hdGguY29zKGFuZ2xlKSAqIDYsIG15ICsgTWF0aC5zaW4oYW5nbGUpICogNik7XG4gICAgY3R4LmxpbmVUbyhteCArIE1hdGguY29zKGFuZ2xlICsgMi41KSAqIDYsIG15ICsgTWF0aC5zaW4oYW5nbGUgKyAyLjUpICogNik7XG4gICAgY3R4LmxpbmVUbyhteCArIE1hdGguY29zKGFuZ2xlIC0gMi41KSAqIDYsIG15ICsgTWF0aC5zaW4oYW5nbGUgLSAyLjUpICogNik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dhdnlMaW5lKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHkyOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICB0aW1lOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGR4ID0geDIgLSB4MTtcbiAgICBjb25zdCBkeSA9IHkyIC0geTE7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICBpZiAoZGlzdCA8IDQpIHJldHVybjtcbiAgICBjb25zdCB1eCA9IGR4IC8gZGlzdDtcbiAgICBjb25zdCB1eSA9IGR5IC8gZGlzdDtcbiAgICBjb25zdCBueCA9IC11eTtcbiAgICBjb25zdCBueSA9IHV4O1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMTIsIE1hdGguZmxvb3IoZGlzdCAvIDMpKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCBhbXAgPSBNYXRoLnNpbih0ICogTWF0aC5QSSAqIDYgLSB0aW1lICogNikgKiA1LjU7XG4gICAgICBjb25zdCBweCA9IHgxICsgZHggKiB0ICsgbnggKiBhbXA7XG4gICAgICBjb25zdCBweSA9IHkxICsgZHkgKiB0ICsgbnkgKiBhbXA7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dsdW9uU3ByaW5nKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHkyOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICB0aW1lOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGR4ID0geDIgLSB4MTtcbiAgICBjb25zdCBkeSA9IHkyIC0geTE7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICBpZiAoZGlzdCA8IDQpIHJldHVybjtcbiAgICBjb25zdCB1eCA9IGR4IC8gZGlzdDtcbiAgICBjb25zdCB1eSA9IGR5IC8gZGlzdDtcbiAgICBjb25zdCBueCA9IC11eTtcbiAgICBjb25zdCBueSA9IHV4O1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMjQsIE1hdGguZmxvb3IoZGlzdCAvIDIpKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCB0aGV0YSA9IHQgKiBNYXRoLlBJICogMTAgLSB0aW1lICogNTtcbiAgICAgIGNvbnN0IGxvb3BYID0gTWF0aC5jb3ModGhldGEpICogNC41O1xuICAgICAgY29uc3QgbG9vcFkgPSBNYXRoLnNpbih0aGV0YSkgKiA2LjU7XG4gICAgICBjb25zdCBweCA9IHgxICsgZHggKiB0ICsgdXggKiBsb29wWCArIG54ICogbG9vcFk7XG4gICAgICBjb25zdCBweSA9IHkxICsgZHkgKiB0ICsgdXkgKiBsb29wWCArIG55ICogbG9vcFk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Rhc2hlZEhpZ2dzTGluZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgdGltZTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgY3R4LnNldExpbmVEYXNoKFs3LCA1XSk7XG4gICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXRpbWUgKiAyODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4MSwgeTEpO1xuICAgIGN0eC5saW5lVG8oeDIsIHkyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbnNlcnZhdGlvbkJhcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjaGVjazogQ29uc2VydmF0aW9uQ2hlY2ssXG4gICAgcmVjaXBlOiBWZXJ0ZXhSZWNpcGUsXG4gICAgX3RpbWU6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBjaGFtYmVyWCwgY2hhbWJlclksIGNoYW1iZXJXLCBjaGFtYmVySCwgaXNDb21wYWN0IH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBiYXJIID0gaXNDb21wYWN0ID8gMzQgOiAzODtcbiAgICBjb25zdCBiYXJZID0gY2hhbWJlclkgKyBjaGFtYmVySCAtIGJhckg7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC45MiknO1xuICAgIHRoaXMucm91bmRSZWN0Qm90dG9tKGN0eCwgY2hhbWJlclgsIGJhclksIGNoYW1iZXJXLCBiYXJILCAxNik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFN1YnRsZSB0b3AgZGl2aWRlclxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjaGFtYmVyWCArIDEyLCBiYXJZKTtcbiAgICBjdHgubGluZVRvKGNoYW1iZXJYICsgY2hhbWJlclcgLSAxMiwgYmFyWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgcGlsbHMgPSBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiBgQ0hBUkdFIFE6ICR7Zm9ybWF0Q2hhcmdlVGhpcmRzKGNoZWNrLmNoYXJnZVRoaXJkcyl9IC8gJHtyZWNpcGUudGFyZ2V0Q2hhcmdlTGFiZWx9YCxcbiAgICAgICAgb2s6IGNoZWNrLmNoYXJnZU9rLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6XG4gICAgICAgICAgcmVjaXBlLnJlcXVpcmVDb2xvck5ldXRyYWwgPT09ICdyZ2InXG4gICAgICAgICAgICA/ICdDT0xPUjogUitHK0InXG4gICAgICAgICAgICA6IHJlY2lwZS5yZXF1aXJlQ29sb3JOZXV0cmFsID09PSAncGFpcidcbiAgICAgICAgICAgICAgPyAnQ09MT1I6IFBBSVInXG4gICAgICAgICAgICAgIDogJ0NPTE9SOiBOL0EnLFxuICAgICAgICBvazogcmVjaXBlLnJlcXVpcmVDb2xvck5ldXRyYWwgPT09ICdub25lJyA/IHRydWUgOiBjaGVjay5jb2xvck9rLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6IGBMRVBUT04gTDogJHtjaGVjay5sZXB0b25OdW1iZXIgPj0gMCA/ICcrJyArIGNoZWNrLmxlcHRvbk51bWJlciA6IGNoZWNrLmxlcHRvbk51bWJlcn0gLyAke3JlY2lwZS50YXJnZXRMZXB0b25OdW1iZXIgPj0gMCA/ICcrJyArIHJlY2lwZS50YXJnZXRMZXB0b25OdW1iZXIgOiByZWNpcGUudGFyZ2V0TGVwdG9uTnVtYmVyfWAsXG4gICAgICAgIG9rOiBjaGVjay5sZXB0b25PayxcbiAgICAgIH0sXG4gICAgXTtcblxuICAgIGNvbnN0IGNvbFcgPSBjaGFtYmVyVyAvIHBpbGxzLmxlbmd0aDtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtpc0NvbXBhY3QgPyAxMCA6IDEyfXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgIHBpbGxzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgY3ggPSBjaGFtYmVyWCArIGNvbFcgKiAoaWR4ICsgMC41KTtcbiAgICAgIGNvbnN0IGN5ID0gYmFyWSArIGJhckggKiAwLjU7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5vayA/ICcjMzRkMzk5JyA6ICcjZmJiZjI0JztcbiAgICAgIGN0eC5maWxsVGV4dChgJHtwLm9rID8gJ1x1MjcxMyAnIDogJ1x1MjAyMiAnfSR7cC5sYWJlbH1gLCBjeCwgY3kpO1xuICAgIH0pO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYWxwaGFiZXRpYyc7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb252ZXlvclRpbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IGNvbnZleW9yTGVmdCwgY29udmV5b3JSaWdodCwgY29udmV5b3JZLCB0aWxlU2l6ZSB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3Qgc3BhbiA9IGNvbnZleW9yUmlnaHQgLSBjb252ZXlvckxlZnQgLSB0aWxlU2l6ZTtcblxuICAgIGZvciAoY29uc3QgdGlsZSBvZiBzdGF0ZS50aWxlcykge1xuICAgICAgaWYgKHRpbGUuZHJhZ2dpbmcpIGNvbnRpbnVlO1xuICAgICAgdGlsZS54ID0gY29udmV5b3JMZWZ0ICsgdGlsZVNpemUgKiAwLjUgKyB0aWxlLnByb2dyZXNzICogc3BhbjtcbiAgICAgIHRpbGUueSA9IGNvbnZleW9yWTtcbiAgICAgIHRoaXMuZHJhd1BhcnRpY2xlVGlsZShcbiAgICAgICAgY3R4LFxuICAgICAgICB0aWxlLngsXG4gICAgICAgIHRpbGUueSxcbiAgICAgICAgdGlsZVNpemUgKiB0aWxlLnNjYWxlLFxuICAgICAgICB0aWxlLnBhcnRpY2xlSWQsXG4gICAgICAgIHRpbGUuY29sb3JDaGFyZ2UsXG4gICAgICAgIGZhbHNlLFxuICAgICAgICBmYWxzZSxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgZHJhd1BhcnRpY2xlVGlsZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgc2l6ZTogbnVtYmVyLFxuICAgIHBhcnRpY2xlSWQ6IFBhcnRpY2xlSWQsXG4gICAgY29sb3JDaGFyZ2U6IENvbG9yQ2hhcmdlLFxuICAgIGVsZXZhdGVkOiBib29sZWFuLFxuICAgIGVycm9ySGlnaGxpZ2h0OiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBkZWYgPSBQQVJUSUNMRVNbcGFydGljbGVJZF07XG4gICAgY29uc3QgcGFsID0gRkFNSUxZX0NPTE9SU1tkZWYuZmFtaWx5XTtcbiAgICBjb25zdCBoYWxmID0gc2l6ZSAqIDAuNTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKGVsZXZhdGVkKSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBwYWwuZ2xvdztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTg7XG4gICAgfVxuXG4gICAgLy8gUGVyaW9kaWMtdGFibGUgY3Jpc3AgZ2VvbWV0cmljIHRpbGUgYmFja2dyb3VuZFxuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgY3ggLSBoYWxmLCBjeSAtIGhhbGYsIHNpemUsIHNpemUsIDEwKTtcbiAgICBjdHguZmlsbFN0eWxlID0gcGFsLmZpbGw7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEhpZ2dzIGx1bWlub3VzIGlubmVyIHNoaW1tZXJcbiAgICBpZiAoZGVmLmZhbWlseSA9PT0gJ2hpZ2dzJykge1xuICAgICAgY29uc3QgaGcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCA0LCBjeCwgY3ksIGhhbGYpO1xuICAgICAgaGcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NCwgMjQ5LCAxOTUsIDAuMzUpJyk7XG4gICAgICBoZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjA1KScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGhnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgubGluZVdpZHRoID0gZXJyb3JIaWdobGlnaHQgPyAyLjggOiAyO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGVycm9ySGlnaGxpZ2h0ID8gJyNmYjkyM2MnIDogcGFsLmJvcmRlcjtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gVG9wLXJpZ2h0IEVsZWN0cmljIENoYXJnZSBiYWRnZVxuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDksIE1hdGgucm91bmQoc2l6ZSAqIDAuMTkpKX1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBwYWwuYmFkZ2U7XG4gICAgY3R4LmZpbGxUZXh0KGRlZi5jaGFyZ2VMYWJlbCwgY3ggKyBoYWxmIC0gNSwgY3kgLSBoYWxmICsgTWF0aC5tYXgoMTEsIHNpemUgKiAwLjIzKSk7XG5cbiAgICAvLyBUb3AtbGVmdCBDb2xvciBDaGFyZ2UgZG90IChRdWFya3MpIG9yIExlcHRvbiBOdW1iZXIgYmFkZ2UgKExlcHRvbnMpXG4gICAgaWYgKGRlZi5oYXNDb2xvciAmJiBjb2xvckNoYXJnZSAhPT0gJ25vbmUnKSB7XG4gICAgICBjb25zdCBkb3RSID0gTWF0aC5tYXgoNC41LCBzaXplICogMC4wOTUpO1xuICAgICAgY29uc3QgZHggPSBjeCAtIGhhbGYgKyBkb3RSICsgNTtcbiAgICAgIGNvbnN0IGR5ID0gY3kgLSBoYWxmICsgZG90UiArIDU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGR4LCBkeSwgZG90UiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IENPTE9SX0NIQVJHRV9IRVhbY29sb3JDaGFyZ2VdIHx8ICcjZmZmZmZmJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH0gZWxzZSBpZiAoZGVmLmxlcHRvbk51bWJlciAhPT0gMCkge1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoOCwgTWF0aC5yb3VuZChzaXplICogMC4xNikpfXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNjdlOGY5JztcbiAgICAgIGN0eC5maWxsVGV4dChcbiAgICAgICAgYEwke2RlZi5sZXB0b25OdW1iZXIgPiAwID8gJysxJyA6ICctMSd9YCxcbiAgICAgICAgY3ggLSBoYWxmICsgNSxcbiAgICAgICAgY3kgLSBoYWxmICsgTWF0aC5tYXgoMTEsIHNpemUgKiAwLjIyKSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIGJvbGQgZ2VvbWV0cmljIHBhcnRpY2xlIHN5bWJvbFxuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQoc2l6ZSAqIDAuNCl9cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBwYWwudGV4dDtcbiAgICBjdHguZmlsbFRleHQoZGVmLnN5bWJvbCwgY3gsIGN5ICsgMik7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdhbHBoYWJldGljJztcblxuICAgIC8vIEJvdHRvbSBtaW5pYXR1cmUgbmFtZVxuICAgIGN0eC5mb250ID0gYDQwMCAke01hdGgubWF4KDgsIE1hdGgucm91bmQoc2l6ZSAqIDAuMTU1KSl9cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuNzgpJztcbiAgICBjb25zdCBzaG9ydE5hbWUgPSBkZWYubmFtZS5sZW5ndGggPiAxMCA/IGRlZi5uYW1lLnNwbGl0KCcgJylbMF0gOiBkZWYubmFtZTtcbiAgICBjdHguZmlsbFRleHQoc2hvcnROYW1lLCBjeCwgY3kgKyBoYWxmIC0gNSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RWZmZWN0cyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHN0YXRlLnNwYXJrcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcy5hZ2UgLyBzLm1heEFnZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcy5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocy54LCBzLnksIHMucmFkaXVzICogKDAuNCArIGFscGhhICogMC42KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBiIG9mIHN0YXRlLmJ1cnN0cykge1xuICAgICAgY29uc3QgcCA9IGIuYWdlIC8gYi5tYXhBZ2U7XG4gICAgICBjb25zdCBhbHBoYSA9IHAgPCAwLjIgPyBwIC8gMC4yIDogTWF0aC5tYXgoMCwgMSAtIChwIC0gMC4yKSAvIDAuOCk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMThweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMGIwZjE3JztcbiAgICAgIGN0eC5maWxsVGV4dChiLnRleHQsIGIueCArIDEsIGIueSAtIHAgKiA0NCArIDEpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGIuY29sb3I7XG4gICAgICBjdHguZmlsbFRleHQoYi50ZXh0LCBiLngsIGIueSAtIHAgKiA0NCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdFRvcChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5LCB4ICsgdywgeSArIGgsIHIpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoKTtcbiAgICBjdHgubGluZVRvKHgsIHkgKyBoKTtcbiAgICBjdHgubGluZVRvKHgsIHkgKyByKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHIsIHksIHIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0Qm90dG9tKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCwgcik7XG4gICAgY3R4LmxpbmVUbyh4ICsgciwgeSArIGgpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSArIGggLSByLCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBQQVJUSUNMRVMsIGZvcm1hdENoYXJnZVRoaXJkcyB9IGZyb20gJy4uL2RhdGEvcGFydGljbGVzJztcbmltcG9ydCB7XG4gIENvbG9yQ2hhcmdlLFxuICBDb25zZXJ2YXRpb25DaGVjayxcbiAgQ29uc2VydmF0aW9uVmlvbGF0aW9uLFxuICBQYXJ0aWNsZUlkLFxuICBWZXJ0ZXhSZWNpcGUsXG4gIFZlcnRleFNsb3RTdGF0ZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG4vKipcbiAqIEV2YWx1YXRlcyBhIEZleW5tYW4gdmVydGV4J3MgY3VycmVudCBzbG90cyBhZ2FpbnN0IEVsZWN0cmljIENoYXJnZSxcbiAqIENvbG9yIENoYXJnZSBOZXV0cmFsaXR5LCBMZXB0b24gTnVtYmVyLCBhbmQgRm9yY2UtQ2FycmllciBCb3NvbiBydWxlcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlVmVydGV4KFxuICByZWNpcGU6IFZlcnRleFJlY2lwZSxcbiAgc2xvdHM6IFZlcnRleFNsb3RTdGF0ZVtdLFxuKTogQ29uc2VydmF0aW9uQ2hlY2sge1xuICBjb25zdCBmaWxsZWRJbmRpY2VzOiBudW1iZXJbXSA9IFtdO1xuICBsZXQgY2hhcmdlVGhpcmRzID0gMDtcbiAgbGV0IGxlcHRvbk51bWJlciA9IDA7XG5cbiAgbGV0IGJvc29uU2xvdElkeCA9IC0xO1xuICBsZXQgYm9zb25QYXJ0aWNsZUlkOiBQYXJ0aWNsZUlkIHwgbnVsbCA9IG51bGw7XG4gIGNvbnN0IG1hdHRlckl0ZW1zOiB7IGlkeDogbnVtYmVyOyBpZDogUGFydGljbGVJZDsgY29sb3I6IENvbG9yQ2hhcmdlIH1bXSA9IFtdO1xuXG4gIGZvciAobGV0IGlkeCA9IDA7IGlkeCA8IHNsb3RzLmxlbmd0aDsgaWR4KyspIHtcbiAgICBjb25zdCBzbG90ID0gc2xvdHNbaWR4XTtcbiAgICBpZiAoc2xvdC5kZWYucm9sZSA9PT0gJ2Jvc29uJykge1xuICAgICAgYm9zb25TbG90SWR4ID0gaWR4O1xuICAgICAgaWYgKHNsb3QudGlsZSkge1xuICAgICAgICBib3NvblBhcnRpY2xlSWQgPSBzbG90LnRpbGUucGFydGljbGVJZDtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKCFzbG90LnRpbGUpIGNvbnRpbnVlO1xuICAgIGZpbGxlZEluZGljZXMucHVzaChpZHgpO1xuICAgIGNvbnN0IGRlZiA9IFBBUlRJQ0xFU1tzbG90LnRpbGUucGFydGljbGVJZF07XG4gICAgaWYgKHNsb3QuZGVmLnJvbGUgIT09ICdib3NvbicpIHtcbiAgICAgIGNoYXJnZVRoaXJkcyArPSBkZWYuY2hhcmdlVGhpcmRzO1xuICAgICAgbGVwdG9uTnVtYmVyICs9IGRlZi5sZXB0b25OdW1iZXI7XG4gICAgICBtYXR0ZXJJdGVtcy5wdXNoKHsgaWR4LCBpZDogc2xvdC50aWxlLnBhcnRpY2xlSWQsIGNvbG9yOiBzbG90LnRpbGUuY29sb3JDaGFyZ2UgfSk7XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWxsRmlsbGVkID0gZmlsbGVkSW5kaWNlcy5sZW5ndGggPT09IHNsb3RzLmxlbmd0aDtcblxuICAvLyAxLiBCb3NvbiBjaGVja1xuICBjb25zdCBib3Nvbk9rID0gYm9zb25QYXJ0aWNsZUlkID09PSByZWNpcGUucmVxdWlyZWRCb3NvbjtcblxuICAvLyAyLiBFbGVjdHJpYyBjaGFyZ2UgY2hlY2tcbiAgY29uc3QgY2hhcmdlT2sgPSBjaGFyZ2VUaGlyZHMgPT09IHJlY2lwZS50YXJnZXRDaGFyZ2VUaGlyZHM7XG5cbiAgLy8gMy4gTGVwdG9uIG51bWJlciBjaGVja1xuICBjb25zdCBsZXB0b25PayA9IGxlcHRvbk51bWJlciA9PT0gcmVjaXBlLnRhcmdldExlcHRvbk51bWJlcjtcblxuICAvLyA0LiBDb2xvciBuZXV0cmFsaXR5IGNoZWNrXG4gIGxldCBjb2xvck9rID0gdHJ1ZTtcbiAgaWYgKHJlY2lwZS5yZXF1aXJlQ29sb3JOZXV0cmFsID09PSAncmdiJykge1xuICAgIGNvbnN0IGNvbG9ycyA9IG1hdHRlckl0ZW1zLm1hcCgobSkgPT4gbS5jb2xvcik7XG4gICAgY29uc3QgaGFzUiA9IGNvbG9ycy5pbmNsdWRlcygncmVkJyk7XG4gICAgY29uc3QgaGFzRyA9IGNvbG9ycy5pbmNsdWRlcygnZ3JlZW4nKTtcbiAgICBjb25zdCBoYXNCID0gY29sb3JzLmluY2x1ZGVzKCdibHVlJyk7XG4gICAgY29sb3JPayA9IG1hdHRlckl0ZW1zLmxlbmd0aCA9PT0gMyAmJiBoYXNSICYmIGhhc0cgJiYgaGFzQjtcbiAgfSBlbHNlIGlmIChyZWNpcGUucmVxdWlyZUNvbG9yTmV1dHJhbCA9PT0gJ3BhaXInKSB7XG4gICAgLy8gVG9wICsgQW50aXRvcCBwYWlyOiByZWQgKyBhbnRpcmVkIChvciBib3RoIHByZXNlbnQgd2l0aCBvcHBvc2l0ZSBjb2xvcilcbiAgICBjb25zdCBoYXNRdWFyayA9IG1hdHRlckl0ZW1zLnNvbWUoKG0pID0+IG0uaWQgPT09ICd0Jyk7XG4gICAgY29uc3QgaGFzQW50aSA9IG1hdHRlckl0ZW1zLnNvbWUoKG0pID0+IG0uaWQgPT09ICd0X2JhcicpO1xuICAgIGNvbG9yT2sgPSBoYXNRdWFyayAmJiBoYXNBbnRpO1xuICB9XG5cbiAgLy8gNS4gRXhhY3QgbWF0dGVyIGNvbXBvc2l0aW9uIGNoZWNrIChzb3J0ZWQgbXVsdGlzZXQgY29tcGFyaXNvbilcbiAgY29uc3Qgc29ydGVkQWN0dWFsID0gbWF0dGVySXRlbXMubWFwKChtKSA9PiBtLmlkKS5zb3J0KCk7XG4gIGNvbnN0IHNvcnRlZEV4cGVjdGVkID0gWy4uLnJlY2lwZS5yZXF1aXJlZE1hdHRlcklkc10uc29ydCgpO1xuICBjb25zdCBjb21wb3NpdGlvbk9rID1cbiAgICBzb3J0ZWRBY3R1YWwubGVuZ3RoID09PSBzb3J0ZWRFeHBlY3RlZC5sZW5ndGggJiZcbiAgICBzb3J0ZWRBY3R1YWwuZXZlcnkoKGlkLCBpKSA9PiBpZCA9PT0gc29ydGVkRXhwZWN0ZWRbaV0pO1xuXG4gIGlmICghYWxsRmlsbGVkKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHZhbGlkOiBmYWxzZSxcbiAgICAgIGNoYXJnZVRoaXJkcyxcbiAgICAgIGNoYXJnZU9rLFxuICAgICAgY29sb3JPayxcbiAgICAgIGxlcHRvbk51bWJlcixcbiAgICAgIGxlcHRvbk9rLFxuICAgICAgYm9zb25PayxcbiAgICAgIHZpb2xhdGlvbjogbnVsbCxcbiAgICB9O1xuICB9XG5cbiAgaWYgKGJvc29uT2sgJiYgY2hhcmdlT2sgJiYgY29sb3JPayAmJiBsZXB0b25PayAmJiBjb21wb3NpdGlvbk9rKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHZhbGlkOiB0cnVlLFxuICAgICAgY2hhcmdlVGhpcmRzLFxuICAgICAgY2hhcmdlT2s6IHRydWUsXG4gICAgICBjb2xvck9rOiB0cnVlLFxuICAgICAgbGVwdG9uTnVtYmVyLFxuICAgICAgbGVwdG9uT2s6IHRydWUsXG4gICAgICBib3Nvbk9rOiB0cnVlLFxuICAgICAgdmlvbGF0aW9uOiBudWxsLFxuICAgIH07XG4gIH1cblxuICAvLyBCdWlsZCBnZW50bGUsIHNwZWNpZmljLCBLLTEyIHBsYWluLWxhbmd1YWdlIHZpb2xhdGlvbiBtZXNzYWdlIVxuICBsZXQgdmlvbGF0aW9uOiBDb25zZXJ2YXRpb25WaW9sYXRpb247XG5cbiAgaWYgKCFib3Nvbk9rKSB7XG4gICAgY29uc3QgZXhwZWN0ZWRCb3NvbiA9IFBBUlRJQ0xFU1tyZWNpcGUucmVxdWlyZWRCb3Nvbl07XG4gICAgY29uc3QgZ290Qm9zb24gPSBib3NvblBhcnRpY2xlSWQgPyBQQVJUSUNMRVNbYm9zb25QYXJ0aWNsZUlkXSA6IG51bGw7XG4gICAgdmlvbGF0aW9uID0ge1xuICAgICAgbGF3OiAnYm9zb24nLFxuICAgICAgaGVhZGxpbmU6ICdXcm9uZyBGb3JjZS1DYXJyaWVyIEJvc29uIScsXG4gICAgICBleHBsYW5hdGlvbjogZ290Qm9zb25cbiAgICAgICAgPyBgWW91IHBsYWNlZCBhICR7Z290Qm9zb24ubmFtZX0gKCR7Z290Qm9zb24uc3ltYm9sfSkgaW4gdGhlIEZvcmNlIENhcnJpZXIgc2xvdCwgYnV0IHRoaXMgdmVydGV4IG5lZWRzIGEgJHtleHBlY3RlZEJvc29uLm5hbWV9ICgke2V4cGVjdGVkQm9zb24uc3ltYm9sfSkuYFxuICAgICAgICA6IGBUaGlzIEZleW5tYW4gdmVydGV4IG5lZWRzIGEgJHtleHBlY3RlZEJvc29uLm5hbWV9ICgke2V4cGVjdGVkQm9zb24uc3ltYm9sfSkgdG8gbWVkaWF0ZSB0aGUgaW50ZXJhY3Rpb24uYCxcbiAgICAgIGZpeEhpbnQ6IGBUYXAgdGhlIEZvcmNlIENhcnJpZXIgc2xvdCB0byBjbGVhciBpdCwgdGhlbiByb3V0ZSBhICR7ZXhwZWN0ZWRCb3Nvbi5zeW1ib2x9IHRpbGUuYCxcbiAgICAgIGJhZFNsb3RJbmRpY2VzOiBib3NvblNsb3RJZHggPj0gMCA/IFtib3NvblNsb3RJZHhdIDogW10sXG4gICAgfTtcbiAgfSBlbHNlIGlmICghbGVwdG9uT2spIHtcbiAgICB2aW9sYXRpb24gPSB7XG4gICAgICBsYXc6ICdsZXB0b24nLFxuICAgICAgaGVhZGxpbmU6ICdMZXB0b24gTnVtYmVyIE5vdCBDb25zZXJ2ZWQhJyxcbiAgICAgIGV4cGxhbmF0aW9uOiBgWW91ciBwYXJ0aWNsZXMgYWRkIHVwIHRvIExlcHRvbiBOdW1iZXIgJHtsZXB0b25OdW1iZXIgPiAwID8gJysnICsgbGVwdG9uTnVtYmVyIDogbGVwdG9uTnVtYmVyfSwgYnV0IHRoaXMgdmVydGV4IG11c3QgZXF1YWwgJHtyZWNpcGUudGFyZ2V0TGVwdG9uTnVtYmVyID4gMCA/ICcrJyArIHJlY2lwZS50YXJnZXRMZXB0b25OdW1iZXIgOiByZWNpcGUudGFyZ2V0TGVwdG9uTnVtYmVyfS4gRXZlcnkgRWxlY3Ryb24gKEw6KzEpIGNyZWF0ZWQgaW4gYmV0YSBkZWNheSBuZWVkcyBhbiBBbnRpbmV1dHJpbm8gKFx1MDNCRFx1MDMwNFx1MjA5MSwgTDotMSkgdG8gYmFsYW5jZSBpdCFgLFxuICAgICAgZml4SGludDogJ0NoZWNrIHRoZSBjeWFuIExlcHRvbiB0aWxlczogcGFpciBlXHUyMDdCIChMOisxKSB3aXRoIFx1MDNCRFx1MDMwNFx1MjA5MSAoTDotMSkgc28gTCBzdW1zIHRvIDAuJyxcbiAgICAgIGJhZFNsb3RJbmRpY2VzOiBtYXR0ZXJJdGVtc1xuICAgICAgICAuZmlsdGVyKChtKSA9PiBQQVJUSUNMRVNbbS5pZF0uZmFtaWx5ID09PSAnbGVwdG9uJylcbiAgICAgICAgLm1hcCgobSkgPT4gbS5pZHgpLFxuICAgIH07XG4gIH0gZWxzZSBpZiAoIWNoYXJnZU9rKSB7XG4gICAgY29uc3QgZ290TGFiZWwgPSBmb3JtYXRDaGFyZ2VUaGlyZHMoY2hhcmdlVGhpcmRzKTtcbiAgICB2aW9sYXRpb24gPSB7XG4gICAgICBsYXc6ICdjaGFyZ2UnLFxuICAgICAgaGVhZGxpbmU6ICdFbGVjdHJpYyBDaGFyZ2UgTWlzbWF0Y2ghJyxcbiAgICAgIGV4cGxhbmF0aW9uOiBgWW91ciBwYXJ0aWNsZXMgYWRkIHVwIHRvIGVsZWN0cmljIGNoYXJnZSAke2dvdExhYmVsfSwgYnV0IFwiJHtyZWNpcGUucmVzdWx0TmFtZX1cIiByZXF1aXJlcyBleGFjdGx5ICR7cmVjaXBlLnRhcmdldENoYXJnZUxhYmVsfS4gRWxlY3RyaWMgY2hhcmdlIGlzIGFsd2F5cyBzdHJpY3RseSBjb25zZXJ2ZWQhYCxcbiAgICAgIGZpeEhpbnQ6IGBUYXAgYSBtaXNtYXRjaGVkIHNsb3QgdG8gZWplY3QgaXQgYW5kIGFkanVzdCB5b3VyIHRpbGVzIHNvIHRoZSBjaGFyZ2VzIHN1bSB0byAke3JlY2lwZS50YXJnZXRDaGFyZ2VMYWJlbH0uYCxcbiAgICAgIGJhZFNsb3RJbmRpY2VzOiBtYXR0ZXJJdGVtcy5tYXAoKG0pID0+IG0uaWR4KSxcbiAgICB9O1xuICB9IGVsc2UgaWYgKCFjb2xvck9rKSB7XG4gICAgY29uc3QgY29sb3JDb3VudHM6IFJlY29yZDxzdHJpbmcsIG51bWJlcltdPiA9IHt9O1xuICAgIGZvciAoY29uc3QgbSBvZiBtYXR0ZXJJdGVtcykge1xuICAgICAgY29sb3JDb3VudHNbbS5jb2xvcl0gPSBjb2xvckNvdW50c1ttLmNvbG9yXSA/PyBbXTtcbiAgICAgIGNvbG9yQ291bnRzW20uY29sb3JdLnB1c2gobS5pZHgpO1xuICAgIH1cbiAgICBjb25zdCBkdXBTbG90cyA9IE9iamVjdC52YWx1ZXMoY29sb3JDb3VudHMpXG4gICAgICAuZmlsdGVyKChhcnIpID0+IGFyci5sZW5ndGggPiAxKVxuICAgICAgLmZsYXQoKTtcbiAgICB2aW9sYXRpb24gPSB7XG4gICAgICBsYXc6ICdjb2xvcicsXG4gICAgICBoZWFkbGluZTogJ0NvbG9yIENoYXJnZSBOb3QgTmV1dHJhbCEnLFxuICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICdRdWFya3MgY2FycnkgUmVkLCBHcmVlbiwgb3IgQmx1ZSBjb2xvciBjaGFyZ2UuIE5hdHVyZSBvbmx5IGFsbG93cyBcImNvbG9ybGVzc1wiICh3aGl0ZSkgY29tYmluYXRpb25zOiB5b3UgbmVlZCBvbmUgUmVkLCBvbmUgR3JlZW4sIGFuZCBvbmUgQmx1ZSBxdWFyayEnLFxuICAgICAgZml4SGludDpcbiAgICAgICAgJ1lvdSBoYXZlIGR1cGxpY2F0ZSBjb2xvciBkb3RzISBUYXAgb25lIGR1cGxpY2F0ZSBxdWFyayBzbG90IHRvIGNsZWFyIGl0IGFuZCBwaWNrIHRoZSBtaXNzaW5nIGNvbG9yLicsXG4gICAgICBiYWRTbG90SW5kaWNlczogZHVwU2xvdHMubGVuZ3RoID4gMCA/IGR1cFNsb3RzIDogbWF0dGVySXRlbXMubWFwKChtKSA9PiBtLmlkeCksXG4gICAgfTtcbiAgfSBlbHNlIHtcbiAgICB2aW9sYXRpb24gPSB7XG4gICAgICBsYXc6ICdjb21wb3NpdGlvbicsXG4gICAgICBoZWFkbGluZTogJ1BhcnRpY2xlIENvbWJpbmF0aW9uIE1pc21hdGNoIScsXG4gICAgICBleHBsYW5hdGlvbjogYFRoZSBjb25zZXJ2YXRpb24gdG90YWxzIGFyZSBjbG9zZSwgYnV0IFwiJHtyZWNpcGUucmVzdWx0TmFtZX1cIiBzcGVjaWZpY2FsbHkgcmVxdWlyZXM6ICR7cmVjaXBlLnJlcXVpcmVkTWF0dGVySWRzLm1hcCgoaWQpID0+IFBBUlRJQ0xFU1tpZF0uc3ltYm9sKS5qb2luKCcgKyAnKX0uYCxcbiAgICAgIGZpeEhpbnQ6ICdUYXAgYSBzbG90IHRoYXQgZG9lcyBub3QgbWF0Y2ggdGhlIGJsdWVwcmludCB0byBzd2FwIGl0IG91dCBzYWZlbHkuJyxcbiAgICAgIGJhZFNsb3RJbmRpY2VzOiBtYXR0ZXJJdGVtcy5tYXAoKG0pID0+IG0uaWR4KSxcbiAgICB9O1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICB2YWxpZDogZmFsc2UsXG4gICAgY2hhcmdlVGhpcmRzLFxuICAgIGNoYXJnZU9rLFxuICAgIGNvbG9yT2ssXG4gICAgbGVwdG9uTnVtYmVyLFxuICAgIGxlcHRvbk9rLFxuICAgIGJvc29uT2ssXG4gICAgdmlvbGF0aW9uLFxuICB9O1xufVxuIiwgImltcG9ydCB7IEZBTUlMWV9DT0xPUlMsIEZVTkRBTUVOVEFMXzE3LCBQQVJUSUNMRVMgfSBmcm9tICcuLi9kYXRhL3BhcnRpY2xlcyc7XG5pbXBvcnQgeyBTVEFHRVMgfSBmcm9tICcuLi9kYXRhL3N0YWdlcyc7XG5pbXBvcnQge1xuICBDb25zZXJ2YXRpb25WaW9sYXRpb24sXG4gIEN1cmF0b3JMb2dFbnRyeSxcbiAgUGFydGljbGVJZCxcbiAgU3RhZ2VEZWYsXG4gIFdpemFyZFNsaWRlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3ZlcmxheUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25DbGVhck1pc21hdGNoOiAoKSA9PiB2b2lkO1xuICBvbkNsZWFyQWxsU2xvdHM6ICgpID0+IHZvaWQ7XG4gIG9uV2l6YXJkRG9uZTogKCkgPT4gdm9pZDtcbiAgb25OZXh0U3RhZ2U6ICgpID0+IHZvaWQ7XG4gIG9uUmVwbGF5U3RhZ2U6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0U3RhZ2U6IChzdGFnZUlkOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uT3Blbkdsb3NzYXJ5OiAoKSA9PiB2b2lkO1xuICBvbkNsb3NlR2xvc3Nhcnk6ICgpID0+IHZvaWQ7XG4gIG9uT3BlbkxvZzogKCkgPT4gdm9pZDtcbiAgb25DbG9zZUxvZzogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIE92ZXJsYXlDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBjYjogT3ZlcmxheUNhbGxiYWNrcztcblxuICAvLyBSb290IHNjcmVlbnMgLyBwYW5lbHNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RhZ2VOYW1lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRQcm9ncmVzczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTWFzczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbGVhclNsb3RzOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHR1dG9yaWFsU3RyaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbnNlcnZhdGlvbkJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uc0hlYWRsaW5lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25zQm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uc0hpbnQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgd2l6YXJkTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpemFyZEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXphcmRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkQm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkRm9ybXVsYTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkUmVhbFdvcmxkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXphcmRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHdpemFyZFNsaWRlczogV2l6YXJkU2xpZGVbXSA9IFtdO1xuICBwcml2YXRlIHdpemFyZElkeCA9IDA7XG4gIHByaXZhdGUgd2l6YXJkSXNTdGFnZUNsZWFyID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeUdyaWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5RGV0YWlsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGxvZ01vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsb2dMaXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFnZUdyaWQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc2VsZWN0ZWRHbG9zc2FyeUlkOiBQYXJ0aWNsZUlkID0gJ3UnO1xuXG4gIGNvbnN0cnVjdG9yKGNiOiBPdmVybGF5Q2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYiA9IGNiO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLmVsKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5odWRCYXIgPSB0aGlzLmVsKCdodWQtYmFyJyk7XG4gICAgdGhpcy5odWRTdGFnZU5hbWUgPSB0aGlzLmVsKCdodWQtc3RhZ2UnKTtcbiAgICB0aGlzLmh1ZFByb2dyZXNzID0gdGhpcy5lbCgnaHVkLXByb2dyZXNzJyk7XG4gICAgdGhpcy5odWRNYXNzID0gdGhpcy5lbCgnaHVkLW1hc3MnKTtcbiAgICB0aGlzLmh1ZFNjb3JlID0gdGhpcy5lbCgnaHVkLXNjb3JlJyk7XG4gICAgdGhpcy5idG5QYXVzZSA9IHRoaXMuZWwoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IHRoaXMuZWwoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5DbGVhclNsb3RzID0gdGhpcy5lbCgnYnRuLWNsZWFyLXNsb3RzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnR1dG9yaWFsU3RyaXAgPSB0aGlzLmVsKCd0dXRvcmlhbC1zdHJpcCcpO1xuICAgIHRoaXMuY29uc2VydmF0aW9uQmFubmVyID0gdGhpcy5lbCgnY29uc2VydmF0aW9uLWJhbm5lcicpO1xuICAgIHRoaXMuY29uc0hlYWRsaW5lID0gdGhpcy5lbCgnY29ucy1oZWFkbGluZScpO1xuICAgIHRoaXMuY29uc0JvZHkgPSB0aGlzLmVsKCdjb25zLWJvZHknKTtcbiAgICB0aGlzLmNvbnNIaW50ID0gdGhpcy5lbCgnY29ucy1oaW50Jyk7XG5cbiAgICB0aGlzLndpemFyZE1vZGFsID0gdGhpcy5lbCgnd2l6YXJkLW1vZGFsJyk7XG4gICAgdGhpcy53aXphcmRCYWRnZSA9IHRoaXMuZWwoJ3dpemFyZC1iYWRnZScpO1xuICAgIHRoaXMud2l6YXJkVGl0bGUgPSB0aGlzLmVsKCd3aXphcmQtdGl0bGUnKTtcbiAgICB0aGlzLndpemFyZEJvZHkgPSB0aGlzLmVsKCd3aXphcmQtYm9keScpO1xuICAgIHRoaXMud2l6YXJkRm9ybXVsYSA9IHRoaXMuZWwoJ3dpemFyZC1mb3JtdWxhJyk7XG4gICAgdGhpcy53aXphcmRSZWFsV29ybGQgPSB0aGlzLmVsKCd3aXphcmQtcmVhbHdvcmxkJyk7XG4gICAgdGhpcy53aXphcmRCdG4gPSB0aGlzLmVsKCd3aXphcmQtbmV4dC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbCA9IHRoaXMuZWwoJ2dsb3NzYXJ5LW1vZGFsJyk7XG4gICAgdGhpcy5nbG9zc2FyeUdyaWQgPSB0aGlzLmVsKCdnbG9zc2FyeS1ncmlkJyk7XG4gICAgdGhpcy5nbG9zc2FyeURldGFpbCA9IHRoaXMuZWwoJ2dsb3NzYXJ5LWRldGFpbCcpO1xuXG4gICAgdGhpcy5sb2dNb2RhbCA9IHRoaXMuZWwoJ2xvZy1tb2RhbCcpO1xuICAgIHRoaXMubG9nTGlzdCA9IHRoaXMuZWwoJ2xvZy1saXN0Jyk7XG4gICAgdGhpcy5zdGFnZUdyaWQgPSB0aGlzLmVsKCdzdGFnZS1ncmlkJyk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZWwoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBub2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghbm9kZSkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBub2RlO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuZWwoJ2J0bi1zdGFydCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlUGF1c2UoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG4gICAgdGhpcy5idG5DbGVhclNsb3RzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNsZWFyQWxsU2xvdHMoKSk7XG4gICAgdGhpcy5lbCgnYnRuLWdsb3NzYXJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3Blbkdsb3NzYXJ5KCkpO1xuICAgIHRoaXMuZWwoJ2J0bi1sb2cnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuTG9nKCkpO1xuXG4gICAgdGhpcy5lbCgnYnRuLWZpeC1taXNtYXRjaCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNsZWFyTWlzbWF0Y2goKSk7XG5cbiAgICB0aGlzLndpemFyZEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLndpemFyZElkeCA8IHRoaXMud2l6YXJkU2xpZGVzLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy53aXphcmRJZHgrKztcbiAgICAgICAgdGhpcy5yZW5kZXJXaXphcmRTbGlkZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5oaWRlV2l6YXJkKCk7XG4gICAgICAgIGlmICh0aGlzLndpemFyZElzU3RhZ2VDbGVhcikge1xuICAgICAgICAgIHRoaXMuY2Iub25OZXh0U3RhZ2UoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmNiLm9uV2l6YXJkRG9uZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsKCdidG4tY2xvc2UtZ2xvc3NhcnknKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZUdsb3NzYXJ5KCkpO1xuICAgIHRoaXMuZWwoJ2J0bi1jbG9zZS1sb2cnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZUxvZygpKTtcbiAgfVxuXG4gIHNldFRpdGxlVmlzaWJsZSh2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXZpc2libGUpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHZpc2libGUpO1xuICB9XG5cbiAgdXBkYXRlSHVkKHBhcmFtczoge1xuICAgIHN0YWdlOiBTdGFnZURlZjtcbiAgICBwcm9ncmVzczogbnVtYmVyO1xuICAgIG1hc3NVOiBudW1iZXI7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBwYXVzZWQ6IGJvb2xlYW47XG4gICAgbXV0ZWQ6IGJvb2xlYW47XG4gICAgaGFzRmlsbGVkU2xvdHM6IGJvb2xlYW47XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFN0YWdlTmFtZS50ZXh0Q29udGVudCA9IGBTJHtwYXJhbXMuc3RhZ2UuaWR9OiAke3BhcmFtcy5zdGFnZS5zaG9ydFRpdGxlfWA7XG4gICAgdGhpcy5odWRQcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke3BhcmFtcy5wcm9ncmVzc30vJHtwYXJhbXMuc3RhZ2UudGFyZ2V0Q29tcGxldGlvbnN9YDtcbiAgICB0aGlzLmh1ZE1hc3MudGV4dENvbnRlbnQgPSBgJHtwYXJhbXMubWFzc1V9IHVgO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgJHtwYXJhbXMuc2NvcmV9YDtcbiAgICB0aGlzLmJ0blBhdXNlLnRleHRDb250ZW50ID0gcGFyYW1zLnBhdXNlZCA/ICdQbGF5JyA6ICdQYXVzZSc7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gcGFyYW1zLm11dGVkID8gJ0F1ZGlvOiBPZmYnIDogJ0F1ZGlvOiBPbic7XG4gICAgdGhpcy5idG5DbGVhclNsb3RzLmRpc2FibGVkID0gIXBhcmFtcy5oYXNGaWxsZWRTbG90cztcbiAgfVxuXG4gIHNldFR1dG9yaWFsVGlwKHRleHQ6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIXRleHQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdHJpcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50dXRvcmlhbFN0cmlwLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLnR1dG9yaWFsU3RyaXAuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93Q29uc2VydmF0aW9uUGF1c2UodmlvbGF0aW9uOiBDb25zZXJ2YXRpb25WaW9sYXRpb24gfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKCF2aW9sYXRpb24pIHtcbiAgICAgIHRoaXMuY29uc2VydmF0aW9uQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNvbnNIZWFkbGluZS50ZXh0Q29udGVudCA9IHZpb2xhdGlvbi5oZWFkbGluZTtcbiAgICB0aGlzLmNvbnNCb2R5LnRleHRDb250ZW50ID0gdmlvbGF0aW9uLmV4cGxhbmF0aW9uO1xuICAgIHRoaXMuY29uc0hpbnQudGV4dENvbnRlbnQgPSB2aW9sYXRpb24uZml4SGludDtcbiAgICB0aGlzLmNvbnNlcnZhdGlvbkJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dXaXphcmQoc2xpZGVzOiBXaXphcmRTbGlkZVtdLCBpc1N0YWdlQ2xlYXIgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMud2l6YXJkU2xpZGVzID0gc2xpZGVzO1xuICAgIHRoaXMud2l6YXJkSWR4ID0gMDtcbiAgICB0aGlzLndpemFyZElzU3RhZ2VDbGVhciA9IGlzU3RhZ2VDbGVhcjtcbiAgICB0aGlzLnJlbmRlcldpemFyZFNsaWRlKCk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50dXRvcmlhbFN0cmlwLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMud2l6YXJkTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlV2l6YXJkKCk6IHZvaWQge1xuICAgIHRoaXMud2l6YXJkTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIGlzV2l6YXJkT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gIXRoaXMud2l6YXJkTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV2l6YXJkU2xpZGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2xpZGUgPSB0aGlzLndpemFyZFNsaWRlc1t0aGlzLndpemFyZElkeF07XG4gICAgaWYgKCFzbGlkZSkgcmV0dXJuO1xuICAgIHRoaXMud2l6YXJkQmFkZ2UudGV4dENvbnRlbnQgPSBzbGlkZS5iYWRnZTtcbiAgICB0aGlzLndpemFyZFRpdGxlLnRleHRDb250ZW50ID0gc2xpZGUudGl0bGU7XG4gICAgdGhpcy53aXphcmRCb2R5LnRleHRDb250ZW50ID0gc2xpZGUuYm9keTtcblxuICAgIGlmIChzbGlkZS5mb3JtdWxhKSB7XG4gICAgICB0aGlzLndpemFyZEZvcm11bGEudGV4dENvbnRlbnQgPSBzbGlkZS5mb3JtdWxhO1xuICAgICAgdGhpcy53aXphcmRGb3JtdWxhLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLndpemFyZEZvcm11bGEuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgaWYgKHNsaWRlLnJlYWxXb3JsZCkge1xuICAgICAgdGhpcy53aXphcmRSZWFsV29ybGQudGV4dENvbnRlbnQgPSBzbGlkZS5yZWFsV29ybGQ7XG4gICAgICB0aGlzLndpemFyZFJlYWxXb3JsZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53aXphcmRSZWFsV29ybGQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgY29uc3QgaXNMYXN0ID0gdGhpcy53aXphcmRJZHggPj0gdGhpcy53aXphcmRTbGlkZXMubGVuZ3RoIC0gMTtcbiAgICBpZiAoIWlzTGFzdCkge1xuICAgICAgdGhpcy53aXphcmRCdG4udGV4dENvbnRlbnQgPSAnTmV4dCBcdTIxOTInO1xuICAgIH0gZWxzZSBpZiAodGhpcy53aXphcmRJc1N0YWdlQ2xlYXIpIHtcbiAgICAgIHRoaXMud2l6YXJkQnRuLnRleHRDb250ZW50ID0gJ0NvbnRpbnVlIHRvIE5leHQgU3RhZ2UgXHUyMTkyJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53aXphcmRCdG4udGV4dENvbnRlbnQgPSAnU3RhcnQgQ3VyYXRpbmcnO1xuICAgIH1cbiAgfVxuXG4gIG9wZW5HbG9zc2FyeSh1bmxvY2tlZDogU2V0PFBhcnRpY2xlSWQ+KTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJHbG9zc2FyeSh1bmxvY2tlZCk7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgY2xvc2VHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBpc0dsb3NzYXJ5T3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gIXRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHbG9zc2FyeSh1bmxvY2tlZDogU2V0PFBhcnRpY2xlSWQ+KTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUdyaWQuaW5uZXJIVE1MID0gJyc7XG5cbiAgICAvLyBCdWlsZCA0eDUgU3RhbmRhcmQgTW9kZWwgcGVyaW9kaWMgdGFibGUgZ3JpZFxuICAgIGNvbnN0IGdyaWRDZWxsczogKFBhcnRpY2xlSWQgfCBudWxsKVtdW10gPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiA0IH0sICgpID0+XG4gICAgICBBcnJheS5mcm9tKHsgbGVuZ3RoOiA1IH0sICgpID0+IG51bGwpLFxuICAgICk7XG4gICAgZm9yIChjb25zdCBpZCBvZiBGVU5EQU1FTlRBTF8xNykge1xuICAgICAgY29uc3QgcG9zID0gUEFSVElDTEVTW2lkXS50YWJsZVBvcztcbiAgICAgIGlmIChwb3MpIGdyaWRDZWxsc1twb3Mucm93XVtwb3MuY29sXSA9IGlkO1xuICAgIH1cblxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgNDsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDU7IGMrKykge1xuICAgICAgICBjb25zdCBpZCA9IGdyaWRDZWxsc1tyXVtjXTtcbiAgICAgICAgY29uc3QgY2VsbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBjZWxsLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgaWYgKCFpZCkge1xuICAgICAgICAgIGNlbGwuY2xhc3NOYW1lID0gJ3NtLXRpbGUgc20tZW1wdHknO1xuICAgICAgICAgIGNlbGwuZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuZ2xvc3NhcnlHcmlkLmFwcGVuZENoaWxkKGNlbGwpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGRlZiA9IFBBUlRJQ0xFU1tpZF07XG4gICAgICAgIGNvbnN0IGlzVW5sb2NrZWQgPSB1bmxvY2tlZC5oYXMoaWQpO1xuICAgICAgICBjb25zdCBwYWwgPSBGQU1JTFlfQ09MT1JTW2RlZi5mYW1pbHldO1xuICAgICAgICBjZWxsLmNsYXNzTmFtZSA9IGBzbS10aWxlICR7aXNVbmxvY2tlZCA/ICd1bmxvY2tlZCcgOiAnbG9ja2VkJ30gJHt0aGlzLnNlbGVjdGVkR2xvc3NhcnlJZCA9PT0gaWQgPyAnc2VsZWN0ZWQnIDogJyd9YDtcbiAgICAgICAgY2VsbC5zdHlsZS5ib3JkZXJDb2xvciA9IGlzVW5sb2NrZWQgPyBwYWwuYm9yZGVyIDogJ3JnYmEoMTQ4LDE2MywxODQsMC4yMiknO1xuICAgICAgICBjZWxsLnN0eWxlLmJhY2tncm91bmQgPSBpc1VubG9ja2VkID8gcGFsLmZpbGwgOiAncmdiYSgxNSwyMyw0MiwwLjU1KSc7XG4gICAgICAgIGNlbGwuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic20tY2hhcmdlXCIgc3R5bGU9XCJjb2xvcjoke2lzVW5sb2NrZWQgPyBwYWwuYmFkZ2UgOiAnIzY0NzQ4Yid9XCI+JHtkZWYuY2hhcmdlTGFiZWx9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic20tc3ltXCIgc3R5bGU9XCJjb2xvcjoke2lzVW5sb2NrZWQgPyBwYWwudGV4dCA6ICcjNjQ3NDhiJ31cIj4ke2lzVW5sb2NrZWQgPyBkZWYuc3ltYm9sIDogJz8nfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNtLW5hbWVcIj4ke2lzVW5sb2NrZWQgPyBkZWYubmFtZS5zcGxpdCgnICcpWzBdIDogYFN0YWdlICR7ZGVmLnVubG9ja1N0YWdlfWB9PC9zcGFuPlxuICAgICAgICBgO1xuICAgICAgICBjZWxsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRHbG9zc2FyeUlkID0gaWQ7XG4gICAgICAgICAgdGhpcy5yZW5kZXJHbG9zc2FyeSh1bmxvY2tlZCk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmdsb3NzYXJ5R3JpZC5hcHBlbmRDaGlsZChjZWxsKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEZXRhaWwgY2FyZCBmb3Igc2VsZWN0ZWQgcGFydGljbGVcbiAgICBjb25zdCBzZWwgPSBQQVJUSUNMRVNbdGhpcy5zZWxlY3RlZEdsb3NzYXJ5SWRdO1xuICAgIGNvbnN0IGlzU2VsVW5sb2NrZWQgPSB1bmxvY2tlZC5oYXModGhpcy5zZWxlY3RlZEdsb3NzYXJ5SWQpO1xuICAgIGNvbnN0IHBhbCA9IEZBTUlMWV9DT0xPUlNbc2VsLmZhbWlseV07XG4gICAgaWYgKGlzU2VsVW5sb2NrZWQpIHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlEZXRhaWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImRldGFpbC1waWxsXCIgc3R5bGU9XCJib3JkZXItY29sb3I6JHtwYWwuYm9yZGVyfTtjb2xvcjoke3BhbC50ZXh0fTtiYWNrZ3JvdW5kOiR7cGFsLmZpbGx9XCI+JHtzZWwuc3ltYm9sfTwvc3Bhbj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGg0PiR7c2VsLm5hbWV9IDxzcGFuIGNsYXNzPVwiZGV0YWlsLWZhbVwiPigke3NlbC5mYW1pbHkudG9VcHBlckNhc2UoKX0pPC9zcGFuPjwvaDQ+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImRldGFpbC1zdGF0c1wiPkNoYXJnZTogPHN0cm9uZz4ke3NlbC5jaGFyZ2VMYWJlbH08L3N0cm9uZz4gXHUyMDIyIE1hc3M6IDxzdHJvbmc+JHtzZWwubWFzc0xhYmVsfTwvc3Ryb25nPiBcdTIwMjIgU3BpbjogPHN0cm9uZz4ke3NlbC5zcGluTGFiZWx9PC9zdHJvbmc+IFx1MjAyMiBMZXB0b24gIzogPHN0cm9uZz4ke3NlbC5sZXB0b25OdW1iZXJ9PC9zdHJvbmc+PC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJkZXRhaWwtc3VtbWFyeVwiPiR7c2VsLnN1bW1hcnl9PC9wPlxuICAgICAgICA8cCBjbGFzcz1cImRldGFpbC1yZWFsXCI+PHN0cm9uZz5SZWFsIFdvcmxkOjwvc3Ryb25nPiAke3NlbC5yZWFsV29ybGR9PC9wPlxuICAgICAgYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5nbG9zc2FyeURldGFpbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxoND5Mb2NrZWQgRnVuZGFtZW50YWwgRmllbGQ8L2g0PlxuICAgICAgICA8cCBjbGFzcz1cImRldGFpbC1zdW1tYXJ5XCI+UmVhY2ggPHN0cm9uZz5TdGFnZSAke3NlbC51bmxvY2tTdGFnZX08L3N0cm9uZz4gYnkgY2xlYXJpbmcgYXRvbWljIG1hc3MgbWlsZXN0b25lcyB0byB1bmxvY2sgdGhpcyBwYXJ0aWNsZSBpbiB5b3VyIFN0YW5kYXJkIE1vZGVsIFBlcmlvZGljIFRhYmxlITwvcD5cbiAgICAgIGA7XG4gICAgfVxuICB9XG5cbiAgb3BlbkxvZyhlbnRyaWVzOiBDdXJhdG9yTG9nRW50cnlbXSwgY3VycmVudFN0YWdlOiBudW1iZXIsIGhpZ2hlc3RTdGFnZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5sb2dMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGlmIChlbnRyaWVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5sb2dMaXN0LmlubmVySFRNTCA9XG4gICAgICAgICc8ZGl2IGNsYXNzPVwibG9nLWVtcHR5XCI+Tm8gZGV0ZWN0b3IgZXZlbnRzIHJlY29yZGVkIHlldC4gQXNzZW1ibGUgeW91ciBmaXJzdCB2YWxpZCBGZXlubWFuIHZlcnRleCE8L2Rpdj4nO1xuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGNvbnN0IGUgb2YgZW50cmllcy5zbGljZSgwLCAxNCkpIHtcbiAgICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIHJvdy5jbGFzc05hbWUgPSAnbG9nLXJvdyc7XG4gICAgICAgIHJvdy5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2ctc3ltXCI+JHtlLnJlc3VsdFN5bWJvbH08L3NwYW4+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1pbmZvXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibG9nLXRpdGxlXCI+JHtlLnJlc3VsdE5hbWV9IDxzcGFuIGNsYXNzPVwibG9nLW1hc3NcIj4rJHtlLm1hc3NHYWluVX0gdTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctbm90ZVwiPiR7ZS5kZXRlY3Rvck5vdGV9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIHRoaXMubG9nTGlzdC5hcHBlbmRDaGlsZChyb3cpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3RhZ2VHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgcyBvZiBTVEFHRVMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gcy5pZCA8PSBoaWdoZXN0U3RhZ2U7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYHN0YWdlLWNoaXAgJHtzLmlkID09PSBjdXJyZW50U3RhZ2UgPyAnYWN0aXZlJyA6ICcnfSAke3VubG9ja2VkID8gJycgOiAnbG9ja2VkJ31gO1xuICAgICAgYnRuLmRpc2FibGVkID0gIXVubG9ja2VkO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3Ryb25nPlMke3MuaWR9PC9zdHJvbmc+PHNwYW4+JHtzLnNob3J0VGl0bGV9PC9zcGFuPmA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2xvc2VMb2coKTtcbiAgICAgICAgdGhpcy5jYi5vblNlbGVjdFN0YWdlKHMuaWQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnN0YWdlR3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIHRoaXMubG9nTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBjbG9zZUxvZygpOiB2b2lkIHtcbiAgICB0aGlzLmxvZ01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgaXNMb2dPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAhdGhpcy5sb2dNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8vc291bmQnO1xuaW1wb3J0IHsgUEFSVElDTEVTIH0gZnJvbSAnLi9kYXRhL3BhcnRpY2xlcyc7XG5pbXBvcnQgeyBTVEFHRVMsIGdldFN0YWdlQnlJZCB9IGZyb20gJy4vZGF0YS9zdGFnZXMnO1xuaW1wb3J0IHsgRmxvYXRpbmdCdXJzdCwgUXVhbnR1bVJlbmRlcmVyLCBTcGFya1BhcnRpY2xlIH0gZnJvbSAnLi9lbmdpbmUvcmVuZGVyZXInO1xuaW1wb3J0IHsgZXZhbHVhdGVWZXJ0ZXggfSBmcm9tICcuL3BoeXNpY3MvY29uc2VydmF0aW9uJztcbmltcG9ydCB7XG4gIENvbG9yQ2hhcmdlLFxuICBDb25zZXJ2YXRpb25DaGVjayxcbiAgQ29udmV5b3JUaWxlLFxuICBDdXJhdG9yTG9nRW50cnksXG4gIFBhcnRpY2xlSWQsXG4gIFNhdmVEYXRhLFxuICBTdGFnZURlZixcbiAgVmVydGV4UmVjaXBlLFxuICBWZXJ0ZXhTbG90U3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgT3ZlcmxheUNvbnRyb2xsZXIgfSBmcm9tICcuL3VpL292ZXJsYXlzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaGVzdFN0YWdlOiAxLFxuICB0b3RhbFNjb3JlOiAwLFxuICB0b3RhbE1hc3NVOiAwLFxuICB1bmxvY2tlZFBhcnRpY2xlczogWyd1JywgJ2QnLCAnZycsICdwKyddLFxuICBjb21wbGV0ZWRWZXJ0aWNlczogMCxcbn07XG5cbmNsYXNzIFF1YW50dW1WZXJ0ZXhHYW1lIHtcbiAgcHJpdmF0ZSByZW5kZXJlcjogUXVhbnR1bVJlbmRlcmVyO1xuICBwcml2YXRlIHNvdW5kOiBTb3VuZENvbnRyb2xsZXI7XG4gIHByaXZhdGUgb3ZlcmxheXM6IE92ZXJsYXlDb250cm9sbGVyO1xuXG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ3N0YWdlX2NsZWFyJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHVubG9ja2VkU2V0OiBTZXQ8UGFydGljbGVJZD4gPSBuZXcgU2V0KERFRkFVTFRfU0FWRS51bmxvY2tlZFBhcnRpY2xlcyk7XG5cbiAgcHJpdmF0ZSBjdXJyZW50U3RhZ2U6IFN0YWdlRGVmID0gU1RBR0VTWzBdO1xuICBwcml2YXRlIHN0YWdlUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIHJlY2lwZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbWFzc1UgPSAwO1xuXG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgY29uc2VydmF0aW9uUGF1c2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBnYXRlRGl2ZXJ0ID0gZmFsc2U7IC8vIE1hbnVhbCBieSBkZWZhdWx0IHNvIGxlYXJuZXJzIGNob29zZSB0aWxlcyBpbnRlbnRpb25hbGx5OyB0b2dnbGVhYmxlIHdpdGggW0ddIG9yIGNsaWNrXG5cbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBjb252ZXlvck9mZnNldCA9IDA7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgbmV4dFRpbGVVaWQgPSAxO1xuICBwcml2YXRlIG5leHRMb2dJZCA9IDE7XG5cbiAgcHJpdmF0ZSB0aWxlczogQ29udmV5b3JUaWxlW10gPSBbXTtcbiAgcHJpdmF0ZSBzbG90czogVmVydGV4U2xvdFN0YXRlW10gPSBbXTtcbiAgcHJpdmF0ZSBsYXN0Q2hlY2s6IENvbnNlcnZhdGlvbkNoZWNrID0ge1xuICAgIHZhbGlkOiBmYWxzZSxcbiAgICBjaGFyZ2VUaGlyZHM6IDAsXG4gICAgY2hhcmdlT2s6IGZhbHNlLFxuICAgIGNvbG9yT2s6IGZhbHNlLFxuICAgIGxlcHRvbk51bWJlcjogMCxcbiAgICBsZXB0b25PazogdHJ1ZSxcbiAgICBib3Nvbk9rOiBmYWxzZSxcbiAgICB2aW9sYXRpb246IG51bGwsXG4gIH07XG5cbiAgcHJpdmF0ZSBncmlkRmxhc2ggPSAwO1xuICBwcml2YXRlIGdyaWRGbGFzaENvbG9yID0gJyMzOGJkZjgnO1xuICBwcml2YXRlIGJ1cnN0czogRmxvYXRpbmdCdXJzdFtdID0gW107XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBjdXJhdG9yTG9nOiBDdXJhdG9yTG9nRW50cnlbXSA9IFtdO1xuXG4gIC8vIFBvaW50ZXIgJiBEcmFnIHN0YXRlXG4gIHByaXZhdGUgZHJhZ1N0YXRlOiB7XG4gICAgdGlsZTogQ29udmV5b3JUaWxlO1xuICAgIHN0YXJ0WDogbnVtYmVyO1xuICAgIHN0YXJ0WTogbnVtYmVyO1xuICAgIHg6IG51bWJlcjtcbiAgICB5OiBudW1iZXI7XG4gICAgbW92ZWQ6IGJvb2xlYW47XG4gICAgaG92ZXJTbG90SWR4OiBudW1iZXI7XG4gIH0gfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RSYWZUaW1lID0gMDtcbiAgcHJpdmF0ZSBnYW1lcGFkUHJldkJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgUXVhbnR1bVJlbmRlcmVyKGNhbnZhcyk7XG4gICAgdGhpcy5zb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJyk/Lm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICB0aGlzLm92ZXJsYXlzID0gbmV3IE92ZXJsYXlDb250cm9sbGVyKHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIGlmICh0aGlzLmNvbnNlcnZhdGlvblBhdXNlKSB7XG4gICAgICAgICAgdGhpcy5jbGVhck1pc21hdGNoZWRTbG90cygpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMucGF1c2VkID0gIXRoaXMucGF1c2VkO1xuICAgICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIH0sXG4gICAgICBvbkNsZWFyTWlzbWF0Y2g6ICgpID0+IHRoaXMuY2xlYXJNaXNtYXRjaGVkU2xvdHMoKSxcbiAgICAgIG9uQ2xlYXJBbGxTbG90czogKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlFamVjdCgpO1xuICAgICAgICB0aGlzLmNsZWFyU2xvdHMoKTtcbiAgICAgIH0sXG4gICAgICBvbldpemFyZERvbmU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbFN0cmlwKCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgfSxcbiAgICAgIG9uTmV4dFN0YWdlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIGNvbnN0IG5leHRJZCA9IE1hdGgubWluKFNUQUdFUy5sZW5ndGgsIHRoaXMuY3VycmVudFN0YWdlLmlkICsgMSk7XG4gICAgICAgIGlmICh0aGlzLmN1cnJlbnRTdGFnZS5pZCA8IFNUQUdFUy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLmxvYWRTdGFnZShuZXh0SWQsIHRydWUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIE1hc3RlcmVkIGFsbCA2IHN0YWdlcyBcdTIwMTQgcmVzdGFydCBTdGFnZSAxIG9yIGtlZXAgcGxheWluZyBTdGFnZSA2IGZyZWVseVxuICAgICAgICAgIHRoaXMubG9hZFN0YWdlKDEsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIG9uUmVwbGF5U3RhZ2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5sb2FkU3RhZ2UodGhpcy5jdXJyZW50U3RhZ2UuaWQsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICBvblNlbGVjdFN0YWdlOiAoc3RhZ2VJZDogbnVtYmVyKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMubG9hZFN0YWdlKHN0YWdlSWQsIHRydWUpO1xuICAgICAgfSxcbiAgICAgIG9uT3Blbkdsb3NzYXJ5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMub3ZlcmxheXMub3Blbkdsb3NzYXJ5KHRoaXMudW5sb2NrZWRTZXQpO1xuICAgICAgfSxcbiAgICAgIG9uQ2xvc2VHbG9zc2FyeTogKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLm92ZXJsYXlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgIH0sXG4gICAgICBvbk9wZW5Mb2c6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5vdmVybGF5cy5vcGVuTG9nKHRoaXMuY3VyYXRvckxvZywgdGhpcy5jdXJyZW50U3RhZ2UuaWQsIHRoaXMuc2F2ZURhdGEuaGlnaGVzdFN0YWdlKTtcbiAgICAgIH0sXG4gICAgICBvbkNsb3NlTG9nOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMub3ZlcmxheXMuY2xvc2VMb2coKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnNldHVwUmVjaXBlKHRoaXMuY3VycmVudFN0YWdlLnJlY2lwZXNbMF0pO1xuICAgIHRoaXMuc2VlZEluaXRpYWxDb252ZXlvcigpO1xuICAgIHRoaXMuYmluZElucHV0cyhjYW52YXMpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHM/LnJlYWR5O1xuICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0KCk7XG4gICAgYXdhaXQgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIHF2Z19zYXZlX3YxOiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCksXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgICApO1xuXG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgobm93KSA9PiB0aGlzLmxvb3Aobm93KSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPigncXZnX3NhdmVfdjEnLCBudWxsKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YSA9IHtcbiAgICAgICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgICAgICAuLi5yYXcsXG4gICAgICAgICAgaGlnaGVzdFN0YWdlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hlc3RTdGFnZSlcbiAgICAgICAgICAgID8gTWF0aC5tYXgoMSwgTWF0aC5taW4oU1RBR0VTLmxlbmd0aCwgTnVtYmVyKHJhdy5oaWdoZXN0U3RhZ2UpKSlcbiAgICAgICAgICAgIDogMSxcbiAgICAgICAgICB0b3RhbFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LnRvdGFsU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy50b3RhbFNjb3JlKSkgOiAwLFxuICAgICAgICAgIHRvdGFsTWFzc1U6IE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxNYXNzVSkgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LnRvdGFsTWFzc1UpKSA6IDAsXG4gICAgICAgICAgY29tcGxldGVkVmVydGljZXM6IE51bWJlci5pc0Zpbml0ZShyYXcuY29tcGxldGVkVmVydGljZXMpXG4gICAgICAgICAgICA/IE1hdGgubWF4KDAsIE51bWJlcihyYXcuY29tcGxldGVkVmVydGljZXMpKVxuICAgICAgICAgICAgOiAwLFxuICAgICAgICAgIHVubG9ja2VkUGFydGljbGVzOiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZFBhcnRpY2xlcylcbiAgICAgICAgICAgID8gKHJhdy51bmxvY2tlZFBhcnRpY2xlcyBhcyBQYXJ0aWNsZUlkW10pXG4gICAgICAgICAgICA6IFsuLi5ERUZBVUxUX1NBVkUudW5sb2NrZWRQYXJ0aWNsZXNdLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnVubG9ja2VkU2V0ID0gbmV3IFNldCh0aGlzLnNhdmVEYXRhLnVubG9ja2VkUGFydGljbGVzKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZVNuYXBzaG90KCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hlc3RTdGFnZTogdGhpcy5zYXZlRGF0YS5oaWdoZXN0U3RhZ2UsXG4gICAgICB0b3RhbFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLnRvdGFsU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgdG90YWxNYXNzVTogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS50b3RhbE1hc3NVLCB0aGlzLm1hc3NVKSxcbiAgICAgIHVubG9ja2VkUGFydGljbGVzOiBBcnJheS5mcm9tKHRoaXMudW5sb2NrZWRTZXQpLFxuICAgICAgY29tcGxldGVkVmVydGljZXM6IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkVmVydGljZXMsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdENoZWNrcG9pbnQoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ3F2Z19zYXZlX3YxJywgdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5vdmVybGF5cy5zZXRUaXRsZVZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMubG9hZFN0YWdlKDEsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIGxvYWRTdGFnZShzdGFnZUlkOiBudW1iZXIsIHNob3dJbnRyb1dpemFyZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHN0YWdlID0gZ2V0U3RhZ2VCeUlkKHN0YWdlSWQpO1xuICAgIHRoaXMuY3VycmVudFN0YWdlID0gc3RhZ2U7XG4gICAgdGhpcy5zdGFnZVByb2dyZXNzID0gMDtcbiAgICB0aGlzLnJlY2lwZUluZGV4ID0gMDtcbiAgICB0aGlzLmNvbnNlcnZhdGlvblBhdXNlID0gZmFsc2U7XG4gICAgdGhpcy5vdmVybGF5cy5zaG93Q29uc2VydmF0aW9uUGF1c2UobnVsbCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICBmb3IgKGNvbnN0IHBpZCBvZiBzdGFnZS51bmxvY2tzKSB7XG4gICAgICB0aGlzLnVubG9ja2VkU2V0LmFkZChwaWQpO1xuICAgIH1cblxuICAgIHRoaXMuc2V0dXBSZWNpcGUoc3RhZ2UucmVjaXBlc1swXSk7XG4gICAgdGhpcy50aWxlcyA9IFtdO1xuICAgIHRoaXMuc2VlZEluaXRpYWxDb252ZXlvcigpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG5cbiAgICBpZiAoc2hvd0ludHJvV2l6YXJkICYmIHN0YWdlLmludHJvV2l6YXJkLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMub3ZlcmxheXMuc2hvd1dpemFyZChzdGFnZS5pbnRyb1dpemFyZCwgZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlVHV0b3JpYWxTdHJpcCgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgYWN0aXZlUmVjaXBlKCk6IFZlcnRleFJlY2lwZSB7XG4gICAgcmV0dXJuIHRoaXMuY3VycmVudFN0YWdlLnJlY2lwZXNbdGhpcy5yZWNpcGVJbmRleCAlIHRoaXMuY3VycmVudFN0YWdlLnJlY2lwZXMubGVuZ3RoXTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBSZWNpcGUocmVjaXBlOiBWZXJ0ZXhSZWNpcGUpOiB2b2lkIHtcbiAgICB0aGlzLnNsb3RzID0gcmVjaXBlLnNsb3RzLm1hcCgoZGVmKSA9PiAoe1xuICAgICAgZGVmLFxuICAgICAgdGlsZTogbnVsbCxcbiAgICAgIGhpZ2hsaWdodDogMCxcbiAgICAgIGVycm9yRmxhc2g6IDAsXG4gICAgfSkpO1xuICAgIHRoaXMubGFzdENoZWNrID0gZXZhbHVhdGVWZXJ0ZXgocmVjaXBlLCB0aGlzLnNsb3RzKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VlZEluaXRpYWxDb252ZXlvcigpOiB2b2lkIHtcbiAgICAvLyBQcmUtcG9wdWxhdGUgMyBldmVubHkgc3BhY2VkIHBhcnRpY2xlcyBzbyB0aGUgY29udmV5b3IgaW1tZWRpYXRlbHkgbG9va3MgYWxpdmVcbiAgICBjb25zdCBpbml0aWFsUHJvZ3Jlc3MgPSBbMC4xMiwgMC4zNiwgMC42XTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgaW5pdGlhbFByb2dyZXNzKSB7XG4gICAgICB0aGlzLnNwYXduQ29udmV5b3JUaWxlKHApO1xuICAgIH1cbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjY7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ29udmV5b3JUaWxlKHN0YXJ0UHJvZ3Jlc3MgPSAwLjAyKTogdm9pZCB7XG4gICAgY29uc3QgcmVjaXBlID0gdGhpcy5hY3RpdmVSZWNpcGU7XG4gICAgY29uc3QgcG9vbCA9IHRoaXMuY3VycmVudFN0YWdlLnNwYXduUG9vbDtcblxuICAgIC8vIFNtYXJ0IGZhaXJuZXNzOiBlbnN1cmUgcGFydGljbGVzIGN1cnJlbnRseSBuZWVkZWQgYnkgZW1wdHkgc2xvdHMgYXBwZWFyIHJlbGlhYmx5XG4gICAgbGV0IGNob3NlbklkOiBQYXJ0aWNsZUlkIHwgbnVsbCA9IG51bGw7XG4gICAgY29uc3QgbWlzc2luZ0lkcyA9IHRoaXMuY29tcHV0ZU1pc3NpbmdOZWVkZWRQYXJ0aWNsZXMocmVjaXBlKTtcbiAgICBpZiAobWlzc2luZ0lkcy5sZW5ndGggPiAwICYmIE1hdGgucmFuZG9tKCkgPCAwLjY4KSB7XG4gICAgICBjaG9zZW5JZCA9IG1pc3NpbmdJZHNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogbWlzc2luZ0lkcy5sZW5ndGgpXTtcbiAgICB9XG5cbiAgICBpZiAoIWNob3NlbklkKSB7XG4gICAgICBjb25zdCB0b3RhbFdlaWdodCA9IHBvb2wucmVkdWNlKChzdW0sIGl0ZW0pID0+IHN1bSArIGl0ZW0ud2VpZ2h0LCAwKTtcbiAgICAgIGxldCByb2xsID0gTWF0aC5yYW5kb20oKSAqIHRvdGFsV2VpZ2h0O1xuICAgICAgY2hvc2VuSWQgPSBwb29sWzBdLnBhcnRpY2xlSWQ7XG4gICAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgcG9vbCkge1xuICAgICAgICByb2xsIC09IGl0ZW0ud2VpZ2h0O1xuICAgICAgICBpZiAocm9sbCA8PSAwKSB7XG4gICAgICAgICAgY2hvc2VuSWQgPSBpdGVtLnBhcnRpY2xlSWQ7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBkZWYgPSBQQVJUSUNMRVNbY2hvc2VuSWRdO1xuICAgIGxldCBjb2xvckNoYXJnZTogQ29sb3JDaGFyZ2UgPSAnbm9uZSc7XG4gICAgaWYgKGRlZi5oYXNDb2xvcikge1xuICAgICAgaWYgKGNob3NlbklkID09PSAndF9iYXInKSB7XG4gICAgICAgIGNvbG9yQ2hhcmdlID0gJ2FudGlyZWQnO1xuICAgICAgfSBlbHNlIGlmIChyZWNpcGUucmVxdWlyZUNvbG9yTmV1dHJhbCA9PT0gJ3JnYicpIHtcbiAgICAgICAgLy8gRmF2b3IgY29sb3JzIG5vdCB5ZXQgcGxhY2VkIGluIHF1YXJrIHNsb3RzIHNvIHBsYXllcnMgYXJlbid0IHN0YXJ2ZWQgZm9yIGEgY29sb3JcbiAgICAgICAgY29uc3QgdXNlZENvbG9ycyA9IG5ldyBTZXQoXG4gICAgICAgICAgdGhpcy5zbG90c1xuICAgICAgICAgICAgLmZpbHRlcigocykgPT4gcy50aWxlICYmIFBBUlRJQ0xFU1tzLnRpbGUucGFydGljbGVJZF0uaGFzQ29sb3IpXG4gICAgICAgICAgICAubWFwKChzKSA9PiBzLnRpbGUhLmNvbG9yQ2hhcmdlKSxcbiAgICAgICAgKTtcbiAgICAgICAgY29uc3QgcmdiOiBDb2xvckNoYXJnZVtdID0gWydyZWQnLCAnZ3JlZW4nLCAnYmx1ZSddO1xuICAgICAgICBjb25zdCBtaXNzaW5nQ29sb3JzID0gcmdiLmZpbHRlcigoYykgPT4gIXVzZWRDb2xvcnMuaGFzKGMpKTtcbiAgICAgICAgaWYgKG1pc3NpbmdDb2xvcnMubGVuZ3RoID4gMCAmJiBNYXRoLnJhbmRvbSgpIDwgMC43OCkge1xuICAgICAgICAgIGNvbG9yQ2hhcmdlID0gbWlzc2luZ0NvbG9yc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBtaXNzaW5nQ29sb3JzLmxlbmd0aCldO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbG9yQ2hhcmdlID0gcmdiW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHJnYi5sZW5ndGgpXTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29sb3JDaGFyZ2UgPSAncmVkJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnRpbGVzLnB1c2goe1xuICAgICAgdWlkOiB0aGlzLm5leHRUaWxlVWlkKyssXG4gICAgICBwYXJ0aWNsZUlkOiBjaG9zZW5JZCxcbiAgICAgIGNvbG9yQ2hhcmdlLFxuICAgICAgcHJvZ3Jlc3M6IHN0YXJ0UHJvZ3Jlc3MsXG4gICAgICB4OiAwLFxuICAgICAgeTogMCxcbiAgICAgIHNjYWxlOiAxLFxuICAgICAgcHVsc2U6IDAsXG4gICAgICBkcmFnZ2luZzogZmFsc2UsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVNaXNzaW5nTmVlZGVkUGFydGljbGVzKHJlY2lwZTogVmVydGV4UmVjaXBlKTogUGFydGljbGVJZFtdIHtcbiAgICBjb25zdCBuZWVkZWQ6IFBhcnRpY2xlSWRbXSA9IFsuLi5yZWNpcGUucmVxdWlyZWRNYXR0ZXJJZHMsIHJlY2lwZS5yZXF1aXJlZEJvc29uXTtcbiAgICBjb25zdCBwbGFjZWQ6IFBhcnRpY2xlSWRbXSA9IHRoaXMuc2xvdHNcbiAgICAgIC5maWx0ZXIoKHMpID0+IHMudGlsZSAhPT0gbnVsbClcbiAgICAgIC5tYXAoKHMpID0+IHMudGlsZSEucGFydGljbGVJZCk7XG5cbiAgICBjb25zdCByZW1haW5pbmc6IFBhcnRpY2xlSWRbXSA9IFtdO1xuICAgIGNvbnN0IHBsYWNlZENvcHkgPSBbLi4ucGxhY2VkXTtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIG5lZWRlZCkge1xuICAgICAgY29uc3QgaWR4ID0gcGxhY2VkQ29weS5pbmRleE9mKGlkKTtcbiAgICAgIGlmIChpZHggPj0gMCkge1xuICAgICAgICBwbGFjZWRDb3B5LnNwbGljZShpZHgsIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmVtYWluaW5nLnB1c2goaWQpO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gcmVtYWluaW5nO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUod2luZG93LmlubmVyV2lkdGgsIHdpbmRvdy5pbm5lckhlaWdodCwgdGhpcy5zbG90cy5sZW5ndGgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IG5vdztcblxuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcbiAgICB0aGlzLnNpbShkdCk7XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHVibGljIHNpbShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGR0IDw9IDApIHJldHVybjtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG5cbiAgICAvLyBEZWNheSB2aXN1YWwgZWZmZWN0cyBldmVuIHdoaWxlIHBhdXNlZFxuICAgIHRoaXMuZ3JpZEZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5ncmlkRmxhc2ggLSBkdCAqIDEuODUpO1xuICAgIGZvciAoY29uc3Qgc2xvdCBvZiB0aGlzLnNsb3RzKSB7XG4gICAgICBzbG90LmhpZ2hsaWdodCA9IE1hdGgubWF4KDAsIHNsb3QuaGlnaGxpZ2h0IC0gZHQgKiAyLjUpO1xuICAgICAgaWYgKCF0aGlzLmNvbnNlcnZhdGlvblBhdXNlKSB7XG4gICAgICAgIHNsb3QuZXJyb3JGbGFzaCA9IE1hdGgubWF4KDAsIHNsb3QuZXJyb3JGbGFzaCAtIGR0ICogMyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYnVyc3RzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLmJ1cnN0c1tpXS5hZ2UgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5idXJzdHNbaV0uYWdlID49IHRoaXMuYnVyc3RzW2ldLm1heEFnZSkgdGhpcy5idXJzdHMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcy5hZ2UgKz0gZHQ7XG4gICAgICBzLnggKz0gcy52eCAqIGR0O1xuICAgICAgcy55ICs9IHMudnkgKiBkdDtcbiAgICAgIHMudnggKj0gMC45NjtcbiAgICAgIHMudnkgKj0gMC45NjtcbiAgICAgIGlmIChzLmFnZSA+PSBzLm1heEFnZSkgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGNvbnN0IG1vZGFsT3BlbiA9XG4gICAgICB0aGlzLm92ZXJsYXlzLmlzV2l6YXJkT3BlbigpIHx8XG4gICAgICB0aGlzLm92ZXJsYXlzLmlzR2xvc3NhcnlPcGVuKCkgfHxcbiAgICAgIHRoaXMub3ZlcmxheXMuaXNMb2dPcGVuKCk7XG5cbiAgICBjb25zdCBjb252ZXlvclJ1bm5pbmcgPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgfHxcbiAgICAgICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCAmJiAhdGhpcy5jb25zZXJ2YXRpb25QYXVzZSAmJiAhbW9kYWxPcGVuKTtcblxuICAgIHRoaXMuc291bmQuc2V0Q29udmV5b3JIdW0oY29udmV5b3JSdW5uaW5nICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpO1xuXG4gICAgaWYgKCFjb252ZXlvclJ1bm5pbmcpIHJldHVybjtcblxuICAgIGNvbnN0IHNwZWVkID0gdGhpcy5zY3JlZW4gPT09ICd0aXRsZScgPyAwLjA1NSA6IHRoaXMuY3VycmVudFN0YWdlLmNvbnZleW9yU3BlZWQ7XG4gICAgdGhpcy5jb252ZXlvck9mZnNldCArPSBkdCAqIHNwZWVkICogNC41O1xuXG4gICAgLy8gTW92ZSB0aWxlcyBhbG9uZyBjb252ZXlvclxuICAgIGZvciAobGV0IGkgPSB0aGlzLnRpbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB0aWxlID0gdGhpcy50aWxlc1tpXTtcbiAgICAgIGlmICh0aWxlLmRyYWdnaW5nKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHByZXZQID0gdGlsZS5wcm9ncmVzcztcbiAgICAgIHRpbGUucHJvZ3Jlc3MgKz0gc3BlZWQgKiBkdDtcblxuICAgICAgLy8gQXV0by1kaXZlcnRlciBnYXRlIGNoZWNrIGF0IDAuNzZcbiAgICAgIGlmIChcbiAgICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgICB0aGlzLmdhdGVEaXZlcnQgJiZcbiAgICAgICAgcHJldlAgPCAwLjc2ICYmXG4gICAgICAgIHRpbGUucHJvZ3Jlc3MgPj0gMC43NlxuICAgICAgKSB7XG4gICAgICAgIGlmICh0aGlzLnJvdXRlVGlsZVRvU2xvdCh0aWxlLnVpZCkpIHtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGlsZS5wcm9ncmVzcyA+PSAxLjAzKSB7XG4gICAgICAgIHRoaXMudGlsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduIG5ldyB0aWxlc1xuICAgIHRoaXMuc3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDAgJiYgdGhpcy50aWxlcy5sZW5ndGggPCA3KSB7XG4gICAgICBjb25zdCBsZWZ0bW9zdCA9IHRoaXMudGlsZXMucmVkdWNlKChtaW4sIHQpID0+IE1hdGgubWluKG1pbiwgdC5wcm9ncmVzcyksIDEpO1xuICAgICAgaWYgKGxlZnRtb3N0ID4gMC4xNCkge1xuICAgICAgICB0aGlzLnNwYXduQ29udmV5b3JUaWxlKDAuMDEpO1xuICAgICAgICB0aGlzLnNwYXduVGltZXIgPSB0aGlzLmN1cnJlbnRTdGFnZS5zcGF3bkludGVydmFsO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoe1xuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgY29udmV5b3JPZmZzZXQ6IHRoaXMuY29udmV5b3JPZmZzZXQsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgY29uc2VydmF0aW9uUGF1c2U6IHRoaXMuY29uc2VydmF0aW9uUGF1c2UsXG4gICAgICBnYXRlRGl2ZXJ0OiB0aGlzLmdhdGVEaXZlcnQsXG4gICAgICByZWNpcGU6IHRoaXMuYWN0aXZlUmVjaXBlLFxuICAgICAgdGlsZXM6IHRoaXMudGlsZXMsXG4gICAgICBzbG90czogdGhpcy5zbG90cyxcbiAgICAgIGNoZWNrOiB0aGlzLmxhc3RDaGVjayxcbiAgICAgIGdyaWRGbGFzaDogdGhpcy5ncmlkRmxhc2gsXG4gICAgICBncmlkRmxhc2hDb2xvcjogdGhpcy5ncmlkRmxhc2hDb2xvcixcbiAgICAgIGRyYWdUaWxlOiB0aGlzLmRyYWdTdGF0ZVxuICAgICAgICA/IHtcbiAgICAgICAgICAgIHRpbGU6IHRoaXMuZHJhZ1N0YXRlLnRpbGUsXG4gICAgICAgICAgICB4OiB0aGlzLmRyYWdTdGF0ZS54LFxuICAgICAgICAgICAgeTogdGhpcy5kcmFnU3RhdGUueSxcbiAgICAgICAgICAgIGhvdmVyU2xvdElkeDogdGhpcy5kcmFnU3RhdGUuaG92ZXJTbG90SWR4LFxuICAgICAgICAgIH1cbiAgICAgICAgOiBudWxsLFxuICAgICAgYnVyc3RzOiB0aGlzLmJ1cnN0cyxcbiAgICAgIHNwYXJrczogdGhpcy5zcGFya3MsXG4gICAgICBzaG93SGludHM6IHRoaXMuY3VycmVudFN0YWdlLmlkIDw9IDIgfHwgdGhpcy5zdGFnZVByb2dyZXNzID09PSAwLFxuICAgICAgaXNDb2Fyc2VQb2ludGVyOiB0aGlzLmlzQ29hcnNlUG9pbnRlcixcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByb3V0ZVRpbGVUb1Nsb3QodGlsZVVpZDogbnVtYmVyLCBwcmVmZXJyZWRTbG90SWR4PzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5jb25zZXJ2YXRpb25QYXVzZSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHRpbGVJZHggPSB0aGlzLnRpbGVzLmZpbmRJbmRleCgodCkgPT4gdC51aWQgPT09IHRpbGVVaWQpO1xuICAgIGlmICh0aWxlSWR4IDwgMCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHRpbGUgPSB0aGlzLnRpbGVzW3RpbGVJZHhdO1xuICAgIGNvbnN0IGRlZiA9IFBBUlRJQ0xFU1t0aWxlLnBhcnRpY2xlSWRdO1xuXG4gICAgbGV0IHRhcmdldElkeCA9IC0xO1xuICAgIGlmIChwcmVmZXJyZWRTbG90SWR4ICE9PSB1bmRlZmluZWQgJiYgcHJlZmVycmVkU2xvdElkeCA+PSAwICYmIHByZWZlcnJlZFNsb3RJZHggPCB0aGlzLnNsb3RzLmxlbmd0aCkge1xuICAgICAgdGFyZ2V0SWR4ID0gcHJlZmVycmVkU2xvdElkeDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU21hcnQgYXV0by1zbG90IHJvdXRpbmc6IG1hdGNoIGJvc29uIHNsb3QgZm9yIGJvc29ucywgbWF0dGVyIHNsb3RzIGZvciBtYXR0ZXJcbiAgICAgIGlmIChkZWYuZmFtaWx5ID09PSAnYm9zb24nIHx8IGRlZi5mYW1pbHkgPT09ICdoaWdncycpIHtcbiAgICAgICAgdGFyZ2V0SWR4ID0gdGhpcy5zbG90cy5maW5kSW5kZXgoKHMpID0+IHMuZGVmLnJvbGUgPT09ICdib3NvbicgJiYgIXMudGlsZSk7XG4gICAgICB9XG4gICAgICBpZiAodGFyZ2V0SWR4IDwgMCkge1xuICAgICAgICB0YXJnZXRJZHggPSB0aGlzLnNsb3RzLmZpbmRJbmRleCgocykgPT4gcy5kZWYucm9sZSAhPT0gJ2Jvc29uJyAmJiAhcy50aWxlKTtcbiAgICAgIH1cbiAgICAgIGlmICh0YXJnZXRJZHggPCAwKSB7XG4gICAgICAgIHRhcmdldElkeCA9IHRoaXMuc2xvdHMuZmluZEluZGV4KChzKSA9PiAhcy50aWxlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGFyZ2V0SWR4IDwgMCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5zbG90c1t0YXJnZXRJZHhdLnRpbGUgPSB7XG4gICAgICBwYXJ0aWNsZUlkOiB0aWxlLnBhcnRpY2xlSWQsXG4gICAgICBjb2xvckNoYXJnZTogdGlsZS5jb2xvckNoYXJnZSxcbiAgICB9O1xuICAgIHRoaXMuc2xvdHNbdGFyZ2V0SWR4XS5oaWdobGlnaHQgPSAxO1xuICAgIHRoaXMuc2xvdHNbdGFyZ2V0SWR4XS5lcnJvckZsYXNoID0gMDtcblxuICAgIC8vIFJlbW92ZSBmcm9tIGNvbnZleW9yXG4gICAgdGhpcy50aWxlcy5zcGxpY2UodGlsZUlkeCwgMSk7XG4gICAgdGhpcy5zb3VuZC5wbGF5UGxhY2UoKTtcblxuICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTApO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZXZhbHVhdGVDdXJyZW50VmVydGV4KCk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbFN0cmlwKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGV2YWx1YXRlQ3VycmVudFZlcnRleCgpOiB2b2lkIHtcbiAgICBjb25zdCByZWNpcGUgPSB0aGlzLmFjdGl2ZVJlY2lwZTtcbiAgICBjb25zdCBjaGVjayA9IGV2YWx1YXRlVmVydGV4KHJlY2lwZSwgdGhpcy5zbG90cyk7XG4gICAgdGhpcy5sYXN0Q2hlY2sgPSBjaGVjaztcblxuICAgIGNvbnN0IGFsbEZpbGxlZCA9IHRoaXMuc2xvdHMuZXZlcnkoKHMpID0+IHMudGlsZSAhPT0gbnVsbCk7XG4gICAgaWYgKCFhbGxGaWxsZWQpIHtcbiAgICAgIHRoaXMuY29uc2VydmF0aW9uUGF1c2UgPSBmYWxzZTtcbiAgICAgIHRoaXMub3ZlcmxheXMuc2hvd0NvbnNlcnZhdGlvblBhdXNlKG51bGwpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChjaGVjay52YWxpZCkge1xuICAgICAgdGhpcy5vblZlcnRleFN1Y2Nlc3MocmVjaXBlKTtcbiAgICB9IGVsc2UgaWYgKGNoZWNrLnZpb2xhdGlvbikge1xuICAgICAgLy8gU2FmZSBMZWFybmluZyBQYXVzZSBcdTIwMTQgbm8gc2NvcmUgbG9zdCFcbiAgICAgIHRoaXMuY29uc2VydmF0aW9uUGF1c2UgPSB0cnVlO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5UGF1c2VBbGVydCgpO1xuICAgICAgZm9yIChjb25zdCBiYWRJZHggb2YgY2hlY2sudmlvbGF0aW9uLmJhZFNsb3RJbmRpY2VzKSB7XG4gICAgICAgIGlmICh0aGlzLnNsb3RzW2JhZElkeF0pIHRoaXMuc2xvdHNbYmFkSWR4XS5lcnJvckZsYXNoID0gMTtcbiAgICAgIH1cbiAgICAgIHRoaXMub3ZlcmxheXMuc2hvd0NvbnNlcnZhdGlvblBhdXNlKGNoZWNrLnZpb2xhdGlvbik7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uVmVydGV4U3VjY2VzcyhyZWNpcGU6IFZlcnRleFJlY2lwZSk6IHZvaWQge1xuICAgIHRoaXMuc291bmQucGxheUNoaW1lKCk7XG4gICAgdGhpcy5ncmlkRmxhc2ggPSAxLjA7XG4gICAgdGhpcy5ncmlkRmxhc2hDb2xvciA9ICcjMzhiZGY4JztcblxuICAgIHRoaXMuc2NvcmUgKz0gcmVjaXBlLnNjb3JlUmV3YXJkO1xuICAgIHRoaXMubWFzc1UgKz0gcmVjaXBlLm1hc3NHYWluVTtcbiAgICB0aGlzLnN0YWdlUHJvZ3Jlc3MgKz0gMTtcbiAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZFZlcnRpY2VzICs9IDE7XG5cbiAgICAvLyBSZWNvcmQgaW4gcmVhbC13b3JsZCBDdXJhdG9yIExvZ1xuICAgIHRoaXMuY3VyYXRvckxvZy51bnNoaWZ0KHtcbiAgICAgIGlkOiB0aGlzLm5leHRMb2dJZCsrLFxuICAgICAgc3RhZ2VJZDogdGhpcy5jdXJyZW50U3RhZ2UuaWQsXG4gICAgICByZXN1bHRTeW1ib2w6IHJlY2lwZS5yZXN1bHRTeW1ib2wsXG4gICAgICByZXN1bHROYW1lOiByZWNpcGUucmVzdWx0TmFtZSxcbiAgICAgIGRldGVjdG9yTm90ZTogcmVjaXBlLmRldGVjdG9yTm90ZSxcbiAgICAgIG1hc3NHYWluVTogcmVjaXBlLm1hc3NHYWluVSxcbiAgICB9KTtcblxuICAgIC8vIFNwYXduIGNlbGVicmF0b3J5IHNwYXJrcyAmIGZsb2F0aW5nIHNjb3JlL3Jlc3VsdCBidXJzdFxuICAgIGNvbnN0IGN4ID0gdGhpcy5yZW5kZXJlci5sYXlvdXQuY2hhbWJlclggKyB0aGlzLnJlbmRlcmVyLmxheW91dC5jaGFtYmVyVyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMucmVuZGVyZXIubGF5b3V0LmNoYW1iZXJZICsgdGhpcy5yZW5kZXJlci5sYXlvdXQuY2hhbWJlckggKiAwLjQ1O1xuICAgIHRoaXMuYnVyc3RzLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIHRleHQ6IGAke3JlY2lwZS5yZXN1bHRTeW1ib2x9ICR7cmVjaXBlLnJlc3VsdE5hbWV9ICArJHtyZWNpcGUuc2NvcmVSZXdhcmR9YCxcbiAgICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgICBhZ2U6IDAsXG4gICAgICBtYXhBZ2U6IDEuNSxcbiAgICB9KTtcbiAgICBjb25zdCBzcGFya0NvbG9ycyA9IFsnIzM4YmRmOCcsICcjZmFjYzE1JywgJyMzNGQzOTknLCAnI2ZiNzE4NScsICcjYzA4NGZjJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDI0ICsgTWF0aC5yYW5kb20oKSAqIDAuMjtcbiAgICAgIGNvbnN0IHNwZCA9IDcwICsgTWF0aC5yYW5kb20oKSAqIDE0MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBjeCxcbiAgICAgICAgeTogY3ksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgcmFkaXVzOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBjb2xvcjogc3BhcmtDb2xvcnNbaSAlIHNwYXJrQ29sb3JzLmxlbmd0aF0sXG4gICAgICAgIGFnZTogMCxcbiAgICAgICAgbWF4QWdlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlKFsxNSwgMzAsIDE1XSk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gaWdub3JlXG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgc3RhZ2UgY29tcGxldGlvblxuICAgIGlmICh0aGlzLnN0YWdlUHJvZ3Jlc3MgPj0gdGhpcy5jdXJyZW50U3RhZ2UudGFyZ2V0Q29tcGxldGlvbnMpIHtcbiAgICAgIHRoaXMuc291bmQucGxheVN0YWdlQ2xlYXIoKTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3N0YWdlX2NsZWFyJztcbiAgICAgIGlmICh0aGlzLmN1cnJlbnRTdGFnZS5pZCA8IFNUQUdFUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YS5oaWdoZXN0U3RhZ2UgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hlc3RTdGFnZSwgdGhpcy5jdXJyZW50U3RhZ2UuaWQgKyAxKTtcbiAgICAgICAgLy8gVW5sb2NrIG5leHQgc3RhZ2UncyBwYXJ0aWNsZXMgaW1tZWRpYXRlbHkgZm9yIHByZXZpZXdcbiAgICAgICAgY29uc3QgbmV4dFN0YWdlID0gZ2V0U3RhZ2VCeUlkKHRoaXMuY3VycmVudFN0YWdlLmlkICsgMSk7XG4gICAgICAgIGZvciAoY29uc3QgcGlkIG9mIG5leHRTdGFnZS51bmxvY2tzKSB0aGlzLnVubG9ja2VkU2V0LmFkZChwaWQpO1xuICAgICAgfVxuICAgICAgdGhpcy5wZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgICAgdGhpcy5jbGVhclNsb3RzKCk7XG4gICAgICB0aGlzLm92ZXJsYXlzLnNob3dXaXphcmQoW3RoaXMuY3VycmVudFN0YWdlLmNsZWFyV2l6YXJkXSwgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVjaXBlSW5kZXggKz0gMTtcbiAgICAgIHRoaXMuc2V0dXBSZWNpcGUodGhpcy5hY3RpdmVSZWNpcGUpO1xuICAgICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICAgIHRoaXMucGVyc2lzdENoZWNrcG9pbnQoKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsU3RyaXAoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhck1pc21hdGNoZWRTbG90cygpOiB2b2lkIHtcbiAgICBjb25zdCBiYWQgPSB0aGlzLmxhc3RDaGVjay52aW9sYXRpb24/LmJhZFNsb3RJbmRpY2VzID8/IFtdO1xuICAgIGlmIChiYWQubGVuZ3RoID4gMCkge1xuICAgICAgLy8gQ2xlYXIgb25seSB0aGUgZmlyc3QgbWlzbWF0Y2hlZCBzbG90IG9yIGFsbCBiYWQgc2xvdHMgaWYgY2hhcmdlL2NvbXBvc2l0aW9uXG4gICAgICBmb3IgKGNvbnN0IGlkeCBvZiBiYWQpIHtcbiAgICAgICAgaWYgKHRoaXMuc2xvdHNbaWR4XSkge1xuICAgICAgICAgIHRoaXMuc2xvdHNbaWR4XS50aWxlID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnNsb3RzW2lkeF0uZXJyb3JGbGFzaCA9IDA7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jbGVhclNsb3RzKCk7XG4gICAgfVxuICAgIHRoaXMuY29uc2VydmF0aW9uUGF1c2UgPSBmYWxzZTtcbiAgICB0aGlzLm92ZXJsYXlzLnNob3dDb25zZXJ2YXRpb25QYXVzZShudWxsKTtcbiAgICB0aGlzLmxhc3RDaGVjayA9IGV2YWx1YXRlVmVydGV4KHRoaXMuYWN0aXZlUmVjaXBlLCB0aGlzLnNsb3RzKTtcbiAgICB0aGlzLnNvdW5kLnBsYXlFamVjdCgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHVibGljIGNsZWFyU2xvdHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2xvdHMpIHtcbiAgICAgIHMudGlsZSA9IG51bGw7XG4gICAgICBzLmVycm9yRmxhc2ggPSAwO1xuICAgIH1cbiAgICB0aGlzLmNvbnNlcnZhdGlvblBhdXNlID0gZmFsc2U7XG4gICAgdGhpcy5vdmVybGF5cy5zaG93Q29uc2VydmF0aW9uUGF1c2UobnVsbCk7XG4gICAgdGhpcy5sYXN0Q2hlY2sgPSBldmFsdWF0ZVZlcnRleCh0aGlzLmFjdGl2ZVJlY2lwZSwgdGhpcy5zbG90cyk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVR1dG9yaWFsU3RyaXAoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5vdmVybGF5cy5pc1dpemFyZE9wZW4oKSkge1xuICAgICAgdGhpcy5vdmVybGF5cy5zZXRUdXRvcmlhbFRpcChudWxsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgdmVyYiA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RhcCBvciBkcmFnJyA6ICdDbGljaywgZHJhZywgb3IgcHJlc3MgMVx1MjAxMzQnO1xuICAgIGlmICh0aGlzLmN1cnJlbnRTdGFnZS5pc1R1dG9yaWFsICYmIHRoaXMuc3RhZ2VQcm9ncmVzcyA9PT0gMCkge1xuICAgICAgY29uc3QgZmlsbGVkUXVhcmtzID0gdGhpcy5zbG90cy5maWx0ZXIoKHMpID0+IHMuZGVmLnJvbGUgPT09ICdxdWFyaycgJiYgcy50aWxlKS5sZW5ndGg7XG4gICAgICBjb25zdCBoYXNCb3NvbiA9IHRoaXMuc2xvdHMuc29tZSgocykgPT4gcy5kZWYucm9sZSA9PT0gJ2Jvc29uJyAmJiBzLnRpbGUpO1xuICAgICAgaWYgKGZpbGxlZFF1YXJrcyA8IDMpIHtcbiAgICAgICAgdGhpcy5vdmVybGF5cy5zZXRUdXRvcmlhbFRpcChcbiAgICAgICAgICBgVHV0b3JpYWw6ICR7dmVyYn0gMiBVcCAodSkgKyAxIERvd24gKGQpIHF1YXJrcyB3aXRoIFJlZCwgR3JlZW4gJiBCbHVlIGRvdHMgaW50byB0aGUgUHJvdG9uIHNsb3RzLmAsXG4gICAgICAgICk7XG4gICAgICB9IGVsc2UgaWYgKCFoYXNCb3Nvbikge1xuICAgICAgICB0aGlzLm92ZXJsYXlzLnNldFR1dG9yaWFsVGlwKFxuICAgICAgICAgICdHcmVhdCEgTm93IHJvdXRlIGEgdmlvbGV0IEdsdW9uIChnKSBpbnRvIHRoZSBGb3JjZSBDYXJyaWVyIHNsb3QgdG8gYmluZCB5b3VyIFByb3RvbiEnLFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5vdmVybGF5cy5zZXRUdXRvcmlhbFRpcChudWxsKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuY3VycmVudFN0YWdlLmlkID09PSA0KSB7XG4gICAgICB0aGlzLm92ZXJsYXlzLnNldFR1dG9yaWFsVGlwKFxuICAgICAgICAnQmV0YSBEZWNheSBUaXA6IFJvdXRlIFdcdTIwN0IgaW50byBXZWFrIE1lZGlhdG9yLCB0aGVuIHBcdTIwN0EsIGVcdTIwN0IgKEw6KzEpLCBhbmQgXHUwM0JEXHUwMzA0XHUyMDkxIChMOi0xKSBzbyBDaGFyZ2U9MCBhbmQgTGVwdG9uIz0wIScsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm92ZXJsYXlzLnNldFR1dG9yaWFsVGlwKFxuICAgICAgICBgJHt2ZXJifSBwYXJ0aWNsZXMgZnJvbSB0aGUgY29udmV5b3IgaW50byB0aGUgRmV5bm1hbiBWZXJ0ZXggc2xvdHMuIFRhcCBhIGZpbGxlZCBzbG90IHRvIHJlbW92ZSBpdC5gLFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5vdmVybGF5cy51cGRhdGVIdWQoe1xuICAgICAgc3RhZ2U6IHRoaXMuY3VycmVudFN0YWdlLFxuICAgICAgcHJvZ3Jlc3M6IHRoaXMuc3RhZ2VQcm9ncmVzcyxcbiAgICAgIG1hc3NVOiB0aGlzLm1hc3NVLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkIHx8IHRoaXMuY29uc2VydmF0aW9uUGF1c2UsXG4gICAgICBtdXRlZDogdGhpcy5zb3VuZC5pc011dGVkKCksXG4gICAgICBoYXNGaWxsZWRTbG90czogdGhpcy5zbG90cy5zb21lKChzKSA9PiBzLnRpbGUgIT09IG51bGwpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRzKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpOiB2b2lkIHtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLm92ZXJsYXlzLmlzV2l6YXJkT3BlbigpIHx8IHRoaXMub3ZlcmxheXMuaXNHbG9zc2FyeU9wZW4oKSB8fCB0aGlzLm92ZXJsYXlzLmlzTG9nT3BlbigpKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IHJlY3QgPSBjYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBweCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIGNvbnN0IHB5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG5cbiAgICAgIC8vIDEuIENoZWNrIERpdmVydGVyIEdhdGUgU3dpdGNoIGNsaWNrL3RhcFxuICAgICAgY29uc3QgeyBnYXRlWCwgZ2F0ZVksIGdhdGVSYWRpdXMgfSA9IHRoaXMucmVuZGVyZXIubGF5b3V0O1xuICAgICAgaWYgKE1hdGguaHlwb3QocHggLSBnYXRlWCwgcHkgLSBnYXRlWSkgPD0gZ2F0ZVJhZGl1cyArIDEwKSB7XG4gICAgICAgIHRoaXMuZ2F0ZURpdmVydCA9ICF0aGlzLmdhdGVEaXZlcnQ7XG4gICAgICAgIHRoaXMuc291bmQucGxheVN3aXRjaCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIDIuIENoZWNrIGNsaWNraW5nIGEgZmlsbGVkIFZlcnRleCBTbG90IHRvIGVqZWN0IGl0ICh3b3JrcyBldmVuIGR1cmluZyBjb25zZXJ2YXRpb25QYXVzZSEpXG4gICAgICBjb25zdCBzbG90UG9zaXRpb25zID0gdGhpcy5yZW5kZXJlci5sYXlvdXQuc2xvdFBvc2l0aW9ucztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zbG90cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBzcCA9IHNsb3RQb3NpdGlvbnNbaV07XG4gICAgICAgIGlmICghc3ApIGNvbnRpbnVlO1xuICAgICAgICBpZiAoTWF0aC5hYnMocHggLSBzcC54KSA8PSBzcC5zaXplICogMC41NiAmJiBNYXRoLmFicyhweSAtIHNwLnkpIDw9IHNwLnNpemUgKiAwLjU2KSB7XG4gICAgICAgICAgaWYgKHRoaXMuc2xvdHNbaV0udGlsZSkge1xuICAgICAgICAgICAgdGhpcy5zbG90c1tpXS50aWxlID0gbnVsbDtcbiAgICAgICAgICAgIHRoaXMuc2xvdHNbaV0uZXJyb3JGbGFzaCA9IDA7XG4gICAgICAgICAgICB0aGlzLmNvbnNlcnZhdGlvblBhdXNlID0gZmFsc2U7XG4gICAgICAgICAgICB0aGlzLm92ZXJsYXlzLnNob3dDb25zZXJ2YXRpb25QYXVzZShudWxsKTtcbiAgICAgICAgICAgIHRoaXMubGFzdENoZWNrID0gZXZhbHVhdGVWZXJ0ZXgodGhpcy5hY3RpdmVSZWNpcGUsIHRoaXMuc2xvdHMpO1xuICAgICAgICAgICAgdGhpcy5zb3VuZC5wbGF5RWplY3QoKTtcbiAgICAgICAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxTdHJpcCgpO1xuICAgICAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmNvbnNlcnZhdGlvblBhdXNlKSByZXR1cm47XG5cbiAgICAgIC8vIDMuIENoZWNrIHBpY2tpbmcgdXAgLyBjbGlja2luZyBhIENvbnZleW9yIFRpbGVcbiAgICAgIGNvbnN0IGhpdEhhbGYgPSB0aGlzLnJlbmRlcmVyLmxheW91dC50aWxlU2l6ZSAqIDAuNTg7XG4gICAgICBmb3IgKGxldCBpID0gdGhpcy50aWxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy50aWxlc1tpXTtcbiAgICAgICAgaWYgKE1hdGguYWJzKHB4IC0gdC54KSA8PSBoaXRIYWxmICYmIE1hdGguYWJzKHB5IC0gdC55KSA8PSBoaXRIYWxmKSB7XG4gICAgICAgICAgdC5kcmFnZ2luZyA9IHRydWU7XG4gICAgICAgICAgdGhpcy5kcmFnU3RhdGUgPSB7XG4gICAgICAgICAgICB0aWxlOiB0LFxuICAgICAgICAgICAgc3RhcnRYOiBweCxcbiAgICAgICAgICAgIHN0YXJ0WTogcHksXG4gICAgICAgICAgICB4OiBweCxcbiAgICAgICAgICAgIHk6IHB5LFxuICAgICAgICAgICAgbW92ZWQ6IGZhbHNlLFxuICAgICAgICAgICAgaG92ZXJTbG90SWR4OiAtMSxcbiAgICAgICAgICB9O1xuICAgICAgICAgIGNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZT8uKGUucG9pbnRlcklkKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuZHJhZ1N0YXRlKSByZXR1cm47XG4gICAgICBjb25zdCByZWN0ID0gY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgcHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgICBjb25zdCBweSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgICAgdGhpcy5kcmFnU3RhdGUueCA9IHB4O1xuICAgICAgdGhpcy5kcmFnU3RhdGUueSA9IHB5O1xuICAgICAgaWYgKE1hdGguaHlwb3QocHggLSB0aGlzLmRyYWdTdGF0ZS5zdGFydFgsIHB5IC0gdGhpcy5kcmFnU3RhdGUuc3RhcnRZKSA+IDEwKSB7XG4gICAgICAgIHRoaXMuZHJhZ1N0YXRlLm1vdmVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZHJhZ1N0YXRlLmhvdmVyU2xvdElkeCA9IHRoaXMuZmluZE5lYXJlc3RTbG90KHB4LCBweSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmREcmFnID0gKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdTdGF0ZSkgcmV0dXJuO1xuICAgICAgY29uc3QgeyB0aWxlLCBtb3ZlZCwgaG92ZXJTbG90SWR4IH0gPSB0aGlzLmRyYWdTdGF0ZTtcbiAgICAgIHRpbGUuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJhZ1N0YXRlID0gbnVsbDtcblxuICAgICAgaWYgKCFtb3ZlZCkge1xuICAgICAgICAvLyBDcmlzcCBzaW5nbGUgY2xpY2svdGFwIHJvdXRlcyB0aWxlIHN0cmFpZ2h0IGludG8gdGhlIGJlc3Qgb3BlbiB2ZXJ0ZXggc2xvdCFcbiAgICAgICAgdGhpcy5yb3V0ZVRpbGVUb1Nsb3QodGlsZS51aWQpO1xuICAgICAgfSBlbHNlIGlmIChob3ZlclNsb3RJZHggPj0gMCkge1xuICAgICAgICB0aGlzLnJvdXRlVGlsZVRvU2xvdCh0aWxlLnVpZCwgaG92ZXJTbG90SWR4KTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZERyYWcpO1xuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kRHJhZyk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHM6IDEtNCByb3V0ZSBuZWFyZXN0IHRpbGUgdG8gc2xvdCwgU3BhY2UgcGF1c2VzL3Jlc3VtZXMsIEcgdG9nZ2xlcyBnYXRlLCBUIGdsb3NzYXJ5LCBMIGxvZywgTSBtdXRlXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5vdmVybGF5cy5pc1dpemFyZE9wZW4oKSkge1xuICAgICAgICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLW5leHQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpPy5jbGljaygpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5jb25zZXJ2YXRpb25QYXVzZSkge1xuICAgICAgICAgIHRoaXMuY2xlYXJNaXNtYXRjaGVkU2xvdHMoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnBhdXNlZCA9ICF0aGlzLnBhdXNlZDtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnZycgfHwgZS5rZXkgPT09ICdHJykge1xuICAgICAgICB0aGlzLmdhdGVEaXZlcnQgPSAhdGhpcy5nYXRlRGl2ZXJ0O1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlTd2l0Y2goKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICd0JyB8fCBlLmtleSA9PT0gJ1QnKSB7XG4gICAgICAgIGlmICh0aGlzLm92ZXJsYXlzLmlzR2xvc3NhcnlPcGVuKCkpIHRoaXMub3ZlcmxheXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgICBlbHNlIHRoaXMub3ZlcmxheXMub3Blbkdsb3NzYXJ5KHRoaXMudW5sb2NrZWRTZXQpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2wnIHx8IGUua2V5ID09PSAnTCcpIHtcbiAgICAgICAgaWYgKHRoaXMub3ZlcmxheXMuaXNMb2dPcGVuKCkpIHRoaXMub3ZlcmxheXMuY2xvc2VMb2coKTtcbiAgICAgICAgZWxzZSB0aGlzLm92ZXJsYXlzLm9wZW5Mb2codGhpcy5jdXJhdG9yTG9nLCB0aGlzLmN1cnJlbnRTdGFnZS5pZCwgdGhpcy5zYXZlRGF0YS5oaWdoZXN0U3RhZ2UpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA+PSAnMScgJiYgZS5rZXkgPD0gJzQnKSB7XG4gICAgICAgIGNvbnN0IHNsb3RJZHggPSBOdW1iZXIoZS5rZXkpIC0gMTtcbiAgICAgICAgaWYgKHNsb3RJZHggPCB0aGlzLnNsb3RzLmxlbmd0aCAmJiB0aGlzLnRpbGVzLmxlbmd0aCA+IDAgJiYgIXRoaXMuY29uc2VydmF0aW9uUGF1c2UpIHtcbiAgICAgICAgICAvLyBQaWNrIHRoZSByaWdodG1vc3QgKGxlYWRpbmcpIHRpbGUgb24gdGhlIGNvbnZleW9yXG4gICAgICAgICAgY29uc3QgbGVhZCA9IFsuLi50aGlzLnRpbGVzXS5zb3J0KChhLCBiKSA9PiBiLnByb2dyZXNzIC0gYS5wcm9ncmVzcylbMF07XG4gICAgICAgICAgaWYgKGxlYWQpIHRoaXMucm91dGVUaWxlVG9TbG90KGxlYWQudWlkLCBzbG90SWR4KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kTmVhcmVzdFNsb3QocHg6IG51bWJlciwgcHk6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3Qgc2xvdFBvc2l0aW9ucyA9IHRoaXMucmVuZGVyZXIubGF5b3V0LnNsb3RQb3NpdGlvbnM7XG4gICAgbGV0IGJlc3QgPSAtMTtcbiAgICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNsb3RQb3NpdGlvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNwID0gc2xvdFBvc2l0aW9uc1tpXTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHB4IC0gc3AueCwgcHkgLSBzcC55KTtcbiAgICAgIGlmIChkIDwgc3Auc2l6ZSAqIDAuOTUgJiYgZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgYmVzdCA9IGk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG4gICAgY29uc3QgcHJlc3NlZCA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gYi5wcmVzc2VkKTtcbiAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcikgPT4gcHJlc3NlZFtpZHhdICYmICF0aGlzLmdhbWVwYWRQcmV2QnV0dG9uc1tpZHhdO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChqdXN0UHJlc3NlZCgwKSB8fCBqdXN0UHJlc3NlZCg5KSkpIHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoanVzdFByZXNzZWQoMCkgJiYgdGhpcy50aWxlcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IGxlYWQgPSBbLi4udGhpcy50aWxlc10uc29ydCgoYSwgYikgPT4gYi5wcm9ncmVzcyAtIGEucHJvZ3Jlc3MpWzBdO1xuICAgICAgICBpZiAobGVhZCkgdGhpcy5yb3V0ZVRpbGVUb1Nsb3QobGVhZC51aWQpO1xuICAgICAgfVxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDEpKSB7XG4gICAgICAgIHRoaXMuY2xlYXJNaXNtYXRjaGVkU2xvdHMoKTtcbiAgICAgIH1cbiAgICAgIGlmIChqdXN0UHJlc3NlZCgyKSkge1xuICAgICAgICB0aGlzLmdhdGVEaXZlcnQgPSAhdGhpcy5nYXRlRGl2ZXJ0O1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlTd2l0Y2goKTtcbiAgICAgIH1cbiAgICAgIGlmIChqdXN0UHJlc3NlZCg5KSkge1xuICAgICAgICB0aGlzLnBhdXNlZCA9ICF0aGlzLnBhdXNlZDtcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuZ2FtZXBhZFByZXZCdXR0b25zID0gcHJlc3NlZDtcbiAgfVxuXG4gIHByaXZhdGUgZXhwb3NlV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgICAgc3RhZ2U6IHNlbGYuY3VycmVudFN0YWdlLmlkLFxuICAgICAgICAgIHN0YWdlUHJvZ3Jlc3M6IHNlbGYuc3RhZ2VQcm9ncmVzcyxcbiAgICAgICAgICBzdGFnZVRhcmdldDogc2VsZi5jdXJyZW50U3RhZ2UudGFyZ2V0Q29tcGxldGlvbnMsXG4gICAgICAgICAgbWFzc1U6IHNlbGYubWFzc1UsXG4gICAgICAgICAgcGF1c2VkOiBzZWxmLnBhdXNlZCxcbiAgICAgICAgICBjb25zZXJ2YXRpb25QYXVzZTogc2VsZi5jb25zZXJ2YXRpb25QYXVzZSxcbiAgICAgICAgICBnYXRlRGl2ZXJ0OiBzZWxmLmdhdGVEaXZlcnQsXG4gICAgICAgICAgd2l6YXJkT3Blbjogc2VsZi5vdmVybGF5cy5pc1dpemFyZE9wZW4oKSxcbiAgICAgICAgICBnbG9zc2FyeU9wZW46IHNlbGYub3ZlcmxheXMuaXNHbG9zc2FyeU9wZW4oKSxcbiAgICAgICAgICBsb2dPcGVuOiBzZWxmLm92ZXJsYXlzLmlzTG9nT3BlbigpLFxuICAgICAgICAgIGFjdGl2ZVJlY2lwZTogc2VsZi5hY3RpdmVSZWNpcGUuaWQsXG4gICAgICAgICAgY29udmV5b3JDb3VudDogc2VsZi50aWxlcy5sZW5ndGgsXG4gICAgICAgICAgZmlsbGVkU2xvdHM6IHNlbGYuc2xvdHMuZmlsdGVyKChzKSA9PiBzLnRpbGUgIT09IG51bGwpLmxlbmd0aCxcbiAgICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICAgIHg6IHNlbGYucmVuZGVyZXIubGF5b3V0LmdhdGVYLFxuICAgICAgICAgICAgeTogc2VsZi5yZW5kZXJlci5sYXlvdXQuZ2F0ZVksXG4gICAgICAgICAgfSxcbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICAgIGxldCByZW0gPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICAgICAgd2hpbGUgKHJlbSA+IDApIHtcbiAgICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbSk7XG4gICAgICAgICAgc2VsZi5zaW0oZHQpO1xuICAgICAgICAgIHJlbSAtPSBkdDtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5zeW5jSHVkKCk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzZWxmLnN5bmNIdWQoKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKSB7XG4gICAgICAgIHNlbGYuc3RhcnRHYW1lKCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0U3RhZ2Uoc3RhZ2VJZDogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYubG9hZFN0YWdlKHN0YWdlSWQsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICByb3V0ZVRpbGVUb1Nsb3QodGlsZVVpZDogbnVtYmVyLCBzbG90SW5kZXg/OiBudW1iZXIpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYucm91dGVUaWxlVG9TbG90KHRpbGVVaWQsIHNsb3RJbmRleCk7XG4gICAgICB9LFxuICAgICAgY2xlYXJTbG90cygpIHtcbiAgICAgICAgc2VsZi5jbGVhclNsb3RzKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuY29uc3QgZ2FtZSA9IG5ldyBRdWFudHVtVmVydGV4R2FtZSgpO1xudm9pZCBnYW1lLmluaXQoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVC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YTtBQUFBLE1BQ2IsY0FBYztBQUFBLE1BQ2QsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsVUFBVSxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUMzQixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsY0FBYztBQUFBLE1BQ2QsYUFBYTtBQUFBLE1BQ2IsY0FBYztBQUFBLE1BQ2QsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsVUFBVSxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUMzQixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsY0FBYztBQUFBLE1BQ2QsYUFBYTtBQUFBLE1BQ2IsY0FBYztBQUFBLE1BQ2QsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsVUFBVSxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUMzQixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsY0FBYztBQUFBLE1BQ2QsYUFBYTtBQUFBLE1BQ2IsY0FBYztBQUFBLE1BQ2QsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsVUFBVSxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUMzQixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsSUFDZjtBQUFBO0FBQUEsSUFHQSxNQUFNO0FBQUEsTUFDSixJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsTUFDYixjQUFjO0FBQUEsTUFDZCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQzNCLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxJQUFJO0FBQUEsTUFDRixJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsTUFDYixjQUFjO0FBQUEsTUFDZCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQzNCLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTCxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsTUFDYixjQUFjO0FBQUEsTUFDZCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQzNCLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxLQUFLO0FBQUEsTUFDSCxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsTUFDYixjQUFjO0FBQUEsTUFDZCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQzNCLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxRQUFRO0FBQUEsTUFDTixJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsTUFDYixjQUFjO0FBQUEsTUFDZCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQzNCLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQSxNQUFNO0FBQUEsTUFDSixJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsTUFDYixjQUFjO0FBQUEsTUFDZCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQzNCLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxJQUNmO0FBQUE7QUFBQSxJQUdBLEdBQUc7QUFBQSxNQUNELElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLGNBQWM7QUFBQSxNQUNkLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxNQUNkLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDM0IsU0FBUztBQUFBLE1BQ1QsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBLE9BQU87QUFBQSxNQUNMLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLGNBQWM7QUFBQSxNQUNkLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxNQUNkLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDM0IsU0FBUztBQUFBLE1BQ1QsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBLE1BQU07QUFBQSxNQUNKLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLGNBQWM7QUFBQSxNQUNkLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxNQUNkLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDM0IsU0FBUztBQUFBLE1BQ1QsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBLE1BQU07QUFBQSxNQUNKLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLGNBQWM7QUFBQSxNQUNkLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxNQUNkLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDM0IsU0FBUztBQUFBLE1BQ1QsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLElBQ2Y7QUFBQTtBQUFBLElBR0EsTUFBTTtBQUFBLE1BQ0osSUFBSTtBQUFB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
