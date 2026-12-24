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
  var TRACKS = {
    bgm: "assets/audio/ambient_observatory.mp3",
    click: "assets/audio/sfx_ui_click.wav",
    toggleOn: "assets/audio/sfx_toggle_on.wav",
    toggleOff: "assets/audio/sfx_toggle_off.wav",
    stepComplete: "assets/audio/sfx_step_complete.wav",
    probeValid: "assets/audio/sfx_probe_valid.wav",
    probeRuledOut: "assets/audio/sfx_probe_ruled_out.wav",
    reportWin: "assets/audio/sfx_report_win.wav"
  };
  var ObservatoryAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "dmb_audio_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async unlockAndStart() {
      try {
        await this.mgr.unlock();
        if (!this.loaded) {
          this.loaded = true;
          await this.mgr.load(TRACKS);
        }
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 900 });
        }
      } catch {
      }
    }
    play(key, volume = 0.7) {
      if (!this.loaded) return;
      this.mgr.playSfx(key, { volume, jitter: 0.03 });
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
  };

  // src/data/constraints.ts
  var LOG_M_MIN = 14;
  var LOG_M_MAX = 36;
  var LOG_F_MIN = -4;
  var LOG_F_MAX = 0;
  var VIABLE_WINDOW = {
    logMMin: 17,
    logMMax: 22.8,
    logFMinForFullDM: -0.45
    // ~35% to 100% DM corridor near the top f_PBH = 1 line
  };
  var MASS_ANCHORS = [
    {
      logM: 15,
      label: "Mt. Everest",
      shortLabel: "Everest",
      detail: "About 10\xB9\u2075 g \u2014 the mass of Mount Everest squeezed smaller than a proton!"
    },
    {
      logM: 20,
      label: "Asteroid",
      shortLabel: "Asteroid",
      detail: "About 10\xB2\u2070 g \u2014 a large rocky asteroid (like 16 Psyche), compressed smaller than an atom."
    },
    {
      logM: 25.86,
      label: "Moon",
      shortLabel: "Moon",
      detail: "About 7.3 \xD7 10\xB2\u2075 g \u2014 Earth\u2019s Moon compressed to the size of a grain of sand."
    },
    {
      logM: 27.78,
      label: "Earth",
      shortLabel: "Earth",
      detail: "About 6.0 \xD7 10\xB2\u2077 g \u2014 our entire planet squeezed to the size of a marble!"
    },
    {
      logM: 33.3,
      label: "Sun",
      shortLabel: "Sun",
      detail: "About 2.0 \xD7 10\xB3\xB3 g \u2014 the mass of our Sun compressed to ~3 km across."
    }
  ];
  var CONSTRAINTS = [
    {
      id: "hawking",
      name: "Hawking Radiation",
      shortName: "Hawking Gamma-Rays",
      surveyLabel: "Fermi / INTEGRAL Gamma-Ray Limits",
      color: "#ff5c8a",
      fillRgba: "rgba(255, 92, 138, 0.24)",
      hatchRgba: "rgba(255, 92, 138, 0.42)",
      massRangeLabel: "< 10\xB9\u2077 g",
      summary: "Tiny black holes glow with gamma rays and evaporate too fast.",
      popupTitle: "Hawking Radiation Limit Activated!",
      popupBody: "Tiny black holes aren\u2019t completely black\u2014they slowly leak energy called Hawking radiation. Black holes lighter than 10\xB9\u2077 grams would shine with bright gamma rays or evaporate away completely. Space telescopes like Fermi and INTEGRAL don\u2019t see that extra glow, so this whole low-mass region is ruled out!",
      realWorldNote: "Real-World Tool: NASA\u2019s Fermi Gamma-ray Space Telescope & ESA\u2019s INTEGRAL observatory scan the Milky Way for excess gamma-ray photons.",
      points: [
        { logM: 14, logF: -4 },
        { logM: 15.1, logF: -4 },
        { logM: 15.5, logF: -3.7 },
        { logM: 16, logF: -2.95 },
        { logM: 16.4, logF: -2.05 },
        { logM: 16.75, logF: -1 },
        { logM: 17, logF: 0 }
      ]
    },
    {
      id: "microlensing",
      name: "Microlensing Surveys",
      shortName: "Microlensing (HSC/OGLE)",
      surveyLabel: "Subaru HSC & OGLE Star Surveys",
      color: "#22d3ee",
      fillRgba: "rgba(34, 211, 238, 0.22)",
      hatchRgba: "rgba(34, 211, 238, 0.38)",
      massRangeLabel: "10\xB2\xB3 \u2013 10\xB3\u2074 g",
      summary: "Passing black holes would make distant stars briefly blink brighter.",
      popupTitle: "Microlensing Surveys Activated!",
      popupBody: "When a heavy black hole drifts in front of a distant star, its gravity bends the starlight like a magnifying glass\u2014making the star briefly flash brighter. Giant telescopes (Subaru HSC watching Andromeda, OGLE watching nearby galaxies) watched millions of stars and saw way too few flashes, ruling out Moon-to-Sun mass PBHs!",
      realWorldNote: "Real-World Tool: The Subaru Hyper Suprime-Cam (Hawaii) and OGLE survey (Chile) monitor millions of stars night after night.",
      points: [
        { logM: 22.8, logF: 0 },
        { logM: 23.25, logF: -1.15 },
        { logM: 24, logF: -2.1 },
        { logM: 25, logF: -2.85 },
        { logM: 26.2, logF: -3.15 },
        { logM: 27.6, logF: -2.55 },
        { logM: 29.2, logF: -1.95 },
        { logM: 31, logF: -1.6 },
        { logM: 32.8, logF: -1.35 },
        { logM: 33.8, logF: -0.75 },
        { logM: 34.3, logF: 0 }
      ]
    },
    {
      id: "cmb",
      name: "CMB Distortions",
      shortName: "CMB (Planck)",
      surveyLabel: "Planck Cosmic Microwave Background",
      color: "#f59e0b",
      fillRgba: "rgba(245, 158, 11, 0.23)",
      hatchRgba: "rgba(245, 158, 11, 0.40)",
      massRangeLabel: "> 10\xB3\u2074 g",
      summary: "Giant black holes would heat early gas and distort the oldest light.",
      popupTitle: "CMB Distortion Limit Activated!",
      popupBody: "Super-heavy primordial black holes (heavier than the Sun) would pull in surrounding gas in the early universe, heating it up and emitting X-rays. That extra energy would leave measurable ripples and distortions in the Cosmic Microwave Background (CMB)\u2014the Big Bang\u2019s afterglow. The Planck satellite saw no such distortion, ruling out giant PBHs!",
      realWorldNote: "Real-World Tool: ESA\u2019s Planck Space Observatory mapped the Cosmic Microwave Background across the entire sky with ultra-high precision.",
      points: [
        { logM: 33.6, logF: 0 },
        { logM: 33.95, logF: -1.05 },
        { logM: 34.4, logF: -2.2 },
        { logM: 35, logF: -3.1 },
        { logM: 35.6, logF: -3.65 },
        { logM: 36, logF: -3.9 }
      ]
    }
  ];
  var CONSTRAINT_BY_ID = {
    hawking: CONSTRAINTS[0],
    microlensing: CONSTRAINTS[1],
    cmb: CONSTRAINTS[2]
  };
  function evaluateConstraintLogF(constraint, logM) {
    const pts = constraint.points;
    if (pts.length === 0) return null;
    if (logM < pts[0].logM || logM > pts[pts.length - 1].logM) return null;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (logM >= a.logM && logM <= b.logM) {
        const span = b.logM - a.logM;
        const t = span > 0 ? (logM - a.logM) / span : 0;
        return a.logF + t * (b.logF - a.logF);
      }
    }
    return pts[pts.length - 1].logF;
  }
  function getRulingConstraints(logM, logF, activeIds) {
    const ruled = [];
    for (const c of CONSTRAINTS) {
      if (!activeIds.has(c.id)) continue;
      const bound = evaluateConstraintLogF(c, logM);
      if (bound !== null && logF >= bound) {
        ruled.push(c.id);
      }
    }
    return ruled;
  }
  function isInViableAsteroidWindow(logM, logF) {
    return logM >= VIABLE_WINDOW.logMMin && logM <= VIABLE_WINDOW.logMMax && logF >= VIABLE_WINDOW.logFMinForFullDM && logF <= LOG_F_MAX;
  }
  function formatPowerOfTen(exp) {
    const rounded = Math.round(exp * 10) / 10;
    const supMap = {
      "-": "\u207B",
      "0": "\u2070",
      "1": "\xB9",
      "2": "\xB2",
      "3": "\xB3",
      "4": "\u2074",
      "5": "\u2075",
      "6": "\u2076",
      "7": "\u2077",
      "8": "\u2078",
      "9": "\u2079",
      ".": "\xB7"
    };
    const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    const sup = str.split("").map((ch) => supMap[ch] ?? ch).join("");
    return `10${sup}`;
  }
  function formatDarkMatterPercent(logF) {
    const pct = Math.pow(10, logF) * 100;
    if (pct >= 99.5) return "100%";
    if (pct >= 10) return `${pct.toFixed(0)}%`;
    if (pct >= 1) return `${pct.toFixed(1)}%`;
    if (pct >= 0.1) return `${pct.toFixed(2)}%`;
    return `${pct.toFixed(3)}%`;
  }
  function describeMassComparison(logM) {
    if (logM < 15.4) return "Mountain mass (like Mt. Everest)";
    if (logM < 17) return "Small rocky comet / city mountain";
    if (logM < 19.5) return "Mid-sized Asteroid (like Bennu\u2013Eros)";
    if (logM < 21.8) return "Large Asteroid (like Vesta / Ceres)";
    if (logM < 23.5) return "Dwarf-planet core (Ceres\u2013Pluto range)";
    if (logM < 26.4) return "Moon-sized mass";
    if (logM < 28.6) return "Planet-sized mass (Earth\u2013Super-Earth)";
    if (logM < 30.8) return "Gas Giant mass (Jupiter range)";
    if (logM < 32.5) return "Brown Dwarf mass";
    if (logM < 34) return "Stellar mass (like our Sun)";
    return "Heavy Stellar Black Hole (10\u2013100 Suns)";
  }
  function describeBlackHoleSize(logM) {
    const logRcm = logM - 27.828;
    const rCm = Math.pow(10, logRcm);
    if (logRcm < -12) return "Smaller than a proton";
    if (logRcm < -8) return "Size of an atomic nucleus";
    if (logRcm < -5) return "Size of a single atom";
    if (logRcm < -3) return "Width of a virus / dust speck";
    if (logRcm < -1) return `${(rCm * 10).toFixed(2)} mm (sand grain)`;
    if (logRcm < 2) return `${rCm.toFixed(1)} cm (marble to beach ball)`;
    if (logRcm < 5) return `${(rCm / 100).toFixed(1)} m (house to stadium)`;
    return `${(rCm / 1e5).toFixed(1)} km (city-sized)`;
  }

  // src/data/glossary.ts
  var TUTORIAL_STEPS = [
    {
      badge: "STEP 1 OF 3 \u2022 BRIEFING",
      title: "Welcome, Dark-Matter Theorist!",
      body: "Most black holes form when giant stars die. But Primordial Black Holes (PBHs) could have formed in the very first second after the Big Bang\u2014from ultra-dense ripples in early cosmic plasma! They could be as light as an asteroid or as heavy as a star.",
      highlightTarget: "none"
    },
    {
      badge: "STEP 2 OF 3 \u2022 THE PLOT",
      title: "How to Read the Exclusion Plot",
      body: "The horizontal axis shows Black Hole Mass on a powers-of-ten scale (each step is 10\xD7 heavier, from Mount Everest to the Sun). The vertical axis shows f_PBH\u2014what percent of all Dark Matter those black holes could make up. The top line (10\u2070 = 100%) means they explain ALL Dark Matter!",
      highlightTarget: "plot"
    },
    {
      badge: "STEP 3 OF 3 \u2022 YOUR AUDIT",
      title: "Overlay Real Data to Find What\u2019s Left",
      body: "Toggle real telescope limits on the right panel to shade out impossible black hole masses. Anything shaded is RULED OUT by real observations. Your goal: isolate the narrow unshaded asteroid-mass window and place a probe inside it!",
      highlightTarget: "constraints"
    }
  ];
  var MISSION_STEPS = [
    {
      step: 1,
      title: "Rule Out Evaporating Black Holes",
      instruction: "Enable the Hawking Radiation overlay to shade out tiny black holes (< 10\xB9\u2077 g).",
      touchInstruction: "Tap Hawking Radiation below to rule out tiny black holes (< 10\xB9\u2077 g).",
      targetConstraint: "hawking",
      hint: 'Click the coral "Hawking Radiation" card to apply Fermi/INTEGRAL gamma-ray limits.'
    },
    {
      step: 2,
      title: "Rule Out Star-Blinking Giants",
      instruction: "Enable Microlensing Surveys to shade out Moon-to-Sun mass black holes (10\xB2\xB3\u201310\xB3\u2074 g).",
      touchInstruction: "Tap Microlensing Surveys to rule out Moon-to-Sun masses (10\xB2\xB3\u201310\xB3\u2074 g).",
      targetConstraint: "microlensing",
      hint: 'Click the cyan "Microlensing Surveys" card to overlay Subaru HSC & OGLE star-blink limits.'
    },
    {
      step: 3,
      title: "Rule Out Early-Universe Distortions",
      instruction: "Enable CMB Distortions to shade out super-heavy black holes (> 10\xB3\u2074 g).",
      touchInstruction: "Tap CMB Distortions to rule out giant black holes (> 10\xB3\u2074 g).",
      targetConstraint: "cmb",
      hint: 'Click the amber "CMB Distortions" card to apply Planck satellite limits.'
    },
    {
      step: 4,
      title: "Pinpoint the Viable Window",
      instruction: "Click inside the unshaded emerald Asteroid-Mass Window near 100% Dark Matter, then submit your audit.",
      touchInstruction: "Tap inside the glowing emerald Asteroid-Mass Window near 100% DM, then tap Submit.",
      hint: "Look between 10\xB9\u2077 g and 10\xB2\xB3 g near the top line (f_PBH = 100%)\u2014that\u2019s the open asteroid-mass window!"
    }
  ];
  var GLOSSARY_ENTRIES = [
    {
      term: "Primordial Black Hole (PBH)",
      category: "Core Concept",
      plainDefinition: "A hypothetical black hole formed in the first fraction of a second after the Big Bang\u2014before any stars existed\u2014when extra-dense pockets of hot plasma collapsed under their own gravity.",
      funFact: "Unlike star-born black holes, PBHs can be as light as a mountain or an asteroid!"
    },
    {
      term: "Dark Matter",
      category: "Core Concept",
      plainDefinition: "Invisible matter that makes up about 85% of all matter in the universe. We can\u2019t see it with light, but we know it\u2019s there because its gravity holds galaxies together.",
      funFact: "Scientists still don\u2019t know if Dark Matter is made of tiny new particles, PBHs, or something else."
    },
    {
      term: "Dark Matter Fraction (f_PBH)",
      category: "Plot Reading",
      plainDefinition: "The fraction of the universe\u2019s total Dark Matter that could be made of Primordial Black Holes. f_PBH = 1 means 100% of Dark Matter; 0.01 means just 1%.",
      funFact: "To solve the Dark Matter mystery completely, a mass window needs to stay open all the way up to f_PBH = 1!"
    },
    {
      term: "Exclusion Plot",
      category: "Plot Reading",
      plainDefinition: "A scientific map where shaded regions show hypotheses that real telescope measurements have already proven impossible, leaving white/unshaded regions still worth investigating.",
      funFact: "Physicists use exclusion plots every day to narrow down where new discoveries could be hiding."
    },
    {
      term: "Logarithmic Scale (10\xB9\u2074 to 10\xB3\u2076)",
      category: "Plot Reading",
      plainDefinition: "A compressed number line where every step multiplies by 10 instead of adding 1. That lets us compare a mountain (10\xB9\u2075 g) and the Sun (10\xB3\xB3 g) on the exact same chart!",
      funFact: "Moving just 3 ticks right means 1,000 times more mass!"
    },
    {
      term: "Hawking Radiation",
      category: "Telescope Survey",
      plainDefinition: "Quantum energy that slowly leaks out of black holes. Smaller black holes leak faster and hotter\u2014emitting gamma rays until they completely evaporate.",
      funFact: "A 10\xB9\u2075 g black hole would finish evaporating right around the current age of the universe."
    },
    {
      term: "Gravitational Microlensing",
      category: "Telescope Survey",
      plainDefinition: "A magnifying-glass effect caused by gravity: if an invisible black hole passes in front of a distant star, it bends the starlight and makes the star briefly look brighter.",
      funFact: "Telescopes like Subaru HSC take rapid-fire photos of millions of stars in Andromeda looking for these brief blinks."
    },
    {
      term: "Cosmic Microwave Background (CMB)",
      category: "Telescope Survey",
      plainDefinition: "The oldest light in the universe\u2014a faint, ultra-uniform microwave glow left over from when the universe was just 380,000 years old.",
      funFact: "Heavy PBHs pulling in early gas would leave telltale heat scars in the CMB that the Planck satellite didn\u2019t find."
    },
    {
      term: "Schwarzschild Radius",
      category: "Core Concept",
      plainDefinition: "The physical size (radius) of a black hole\u2019s event horizon\u2014the boundary beyond which even light cannot escape.",
      funFact: "An asteroid-mass PBH (10\xB2\u2070 g) has a Schwarzschild radius smaller than a single hydrogen atom!"
    }
  ];

  // src/plotRenderer.ts
  var ExclusionPlotRenderer = class {
    canvas;
    ctx;
    bgImage = null;
    bgLoaded = false;
    width = 800;
    height = 500;
    dpr = 1;
    plotRect = { left: 72, top: 44, width: 680, height: 380, right: 752, bottom: 424 };
    stars = [];
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = context;
      for (let i = 0; i < 42; i++) {
        this.stars.push({
          x: i * 73.13 % 100 / 100,
          y: (i * 41.77 + 17) % 100 / 100,
          r: 0.7 + i % 3 * 0.45,
          phase: i * 1.17,
          speed: 0.6 + i % 4 * 0.25
        });
      }
      const img = new Image();
      img.src = "assets/bg_observatory.png";
      img.onload = () => {
        this.bgImage = img;
        this.bgLoaded = true;
      };
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      const compact = w < 520 || h < 340;
      const padLeft = compact ? 54 : 74;
      const padRight = compact ? 16 : 26;
      const padTop = compact ? 44 : 56;
      const padBottom = compact ? 50 : 62;
      const plotW = Math.max(120, w - padLeft - padRight);
      const plotH = Math.max(100, h - padTop - padBottom);
      this.plotRect = {
        left: padLeft,
        top: padTop,
        width: plotW,
        height: plotH,
        right: padLeft + plotW,
        bottom: padTop + plotH
      };
    }
    getPlotRect() {
      return this.plotRect;
    }
    logToScreen(logM, logF) {
      const { left, top, width, height } = this.plotRect;
      const nx = (logM - LOG_M_MIN) / (LOG_M_MAX - LOG_M_MIN);
      const ny = (LOG_F_MAX - logF) / (LOG_F_MAX - LOG_F_MIN);
      return {
        x: left + nx * width,
        y: top + ny * height
      };
    }
    screenToLog(px, py) {
      const { left, top, width, height, right, bottom } = this.plotRect;
      if (px < left || px > right || py < top || py > bottom) return null;
      const nx = (px - left) / width;
      const ny = (py - top) / height;
      const logM = LOG_M_MIN + nx * (LOG_M_MAX - LOG_M_MIN);
      const logF = LOG_F_MAX - ny * (LOG_F_MAX - LOG_F_MIN);
      return {
        logM: Math.max(LOG_M_MIN, Math.min(LOG_M_MAX, logM)),
        logF: Math.max(LOG_F_MIN, Math.min(LOG_F_MAX, logF))
      };
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackdrop(ctx, state.time);
      this.drawPlotFrameAndGrid(ctx, state);
      this.drawExclusionCurves(ctx, state);
      if (state.highlightWindow || state.isTitleScreen) {
        this.drawViableWindowHighlight(ctx, state.time, state.isTitleScreen);
      }
      this.drawScaleAnchors(ctx);
      if (!state.isTitleScreen && state.probe) {
        this.drawProbeMarker(ctx, state.probe, state.time);
      }
      if (!state.isTitleScreen && state.hoverLog) {
        this.drawCrosshair(ctx, state.hoverLog.logM, state.hoverLog.logF, state.activeConstraints);
      }
      ctx.restore();
    }
    drawBackdrop(ctx, time) {
      const w = this.width;
      const h = this.height;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#070b1c");
      grad.addColorStop(0.55, "#0b122b");
      grad.addColorStop(1, "#080d22");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImage) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        const imgAspect = this.bgImage.width / this.bgImage.height;
        const viewAspect = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = 0;
        let drawY = 0;
        if (viewAspect > imgAspect) {
          drawH = w / imgAspect;
          drawY = (h - drawH) * 0.5;
        } else {
          drawW = h * imgAspect;
          drawX = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
        ctx.restore();
      }
      for (const s of this.stars) {
        const alpha = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
        ctx.fillStyle = `rgba(186, 224, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawPlotFrameAndGrid(ctx, _state) {
      const { left, top, width, height, right, bottom } = this.plotRect;
      const compact = this.width < 520 || this.height < 340;
      ctx.fillStyle = "rgba(8, 14, 34, 0.84)";
      ctx.fillRect(left, top, width, height);
      const xStep = this.width < 460 ? 4 : 2;
      ctx.font = `${compact ? 10 : 12}px "SpaceMono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let m = LOG_M_MIN; m <= LOG_M_MAX; m += 1) {
        const { x } = this.logToScreen(m, LOG_F_MIN);
        const isMajor = (m - LOG_M_MIN) % xStep === 0;
        ctx.strokeStyle = isMajor ? "rgba(99, 132, 220, 0.22)" : "rgba(99, 132, 220, 0.08)";
        ctx.lineWidth = isMajor ? 1 : 0.75;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.stroke();
        if (isMajor) {
          ctx.fillStyle = "#9db4e6";
          this.drawPowerOfTen(ctx, m, x, bottom + 7, compact ? 10 : 12);
        }
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const yLabels = {
        0: "100%",
        [-1]: "10%",
        [-2]: "1%",
        [-3]: "0.1%",
        [-4]: "0.01%"
      };
      for (let f = LOG_F_MIN; f <= LOG_F_MAX; f += 1) {
        const { y } = this.logToScreen(LOG_M_MIN, f);
        const isTop = f === 0;
        ctx.strokeStyle = isTop ? "rgba(16, 185, 129, 0.55)" : "rgba(99, 132, 220, 0.22)";
        ctx.lineWidth = isTop ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        ctx.fillStyle = isTop ? "#6ee7b7" : "#9db4e6";
        ctx.fillText(yLabels[f] ?? `10^${f}`, left - 8, y);
      }
      ctx.strokeStyle = "rgba(130, 165, 255, 0.48)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, top, width, height);
      ctx.fillStyle = "#cfe0ff";
      ctx.font = `700 ${compact ? 11 : 13}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("Primordial Black Hole Mass (grams)", left + width * 0.5, this.height - (compact ? 6 : 10));
      ctx.save();
      ctx.translate(compact ? 13 : 18, top + height * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#cfe0ff";
      ctx.fillText(compact ? "Dark Matter f_PBH" : "Dark Matter Fraction (f_PBH)", 0, 0);
      ctx.restore();
      ctx.font = `700 ${compact ? 10 : 11}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("Top Line: f_PBH = 1 (100% of Dark Matter)", right, top - (compact ? 22 : 27));
    }
    drawExclusionCurves(ctx, state) {
      const { left, top, width, height } = this.plotRect;
      const compact = this.width < 520 || this.height < 340;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, width, height);
      ctx.clip();
      for (const c of CONSTRAINTS) {
        const progress = state.isTitleScreen ? 0.85 : state.revealProgress[c.id];
        if (progress <= 0.01) continue;
        const pts = c.points.map((p) => {
          const sp = this.logToScreen(p.logM, p.logF);
          const animatedY = top + (sp.y - top) * progress;
          return { x: sp.x, y: animatedY };
        });
        if (pts.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, top);
        for (const pt of pts) {
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.lineTo(pts[pts.length - 1].x, top);
        ctx.closePath();
        ctx.save();
        ctx.globalAlpha = state.isTitleScreen ? 0.55 : progress;
        ctx.fillStyle = c.fillRgba;
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = c.hatchRgba;
        ctx.lineWidth = 1;
        const minX = pts[0].x;
        const maxX = pts[pts.length - 1].x;
        const spacing = compact ? 12 : 14;
        ctx.beginPath();
        for (let x = minX - height; x < maxX + height; x += spacing) {
          ctx.moveTo(x, top);
          ctx.lineTo(x + height, top + height);
        }
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = state.isTitleScreen ? 0.72 : progress;
        ctx.strokeStyle = c.color;
        ctx.lineWidth = compact ? 2 : 2.6;
        ctx.shadowColor = c.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
        ctx.restore();
        if (progress > 0.65 && !state.isTitleScreen) {
          const midPt = pts[Math.floor(pts.length * 0.45)];
          const rawLabelX = c.id === "hawking" ? (pts[0].x + pts[pts.length - 1].x) * 0.48 : c.id === "cmb" ? (pts[0].x + pts[pts.length - 1].x) * 0.52 : midPt.x;
          const labelY = top + Math.min(height * 0.34, Math.max(26, (midPt.y - top) * 0.45));
          ctx.save();
          ctx.globalAlpha = Math.min(1, (progress - 0.5) * 2);
          ctx.font = `700 ${compact ? 10 : 11.5}px "ChakraPetch", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const badgeLabels = {
            hawking: "HAWKING",
            microlensing: "MICROLENSING",
            cmb: "CMB (PLANCK)"
          };
          const text = badgeLabels[c.id];
          const metrics = ctx.measureText(text);
          const padX = 7;
          const boxW = metrics.width + padX * 2;
          const boxH = compact ? 18 : 22;
          const labelX = Math.max(left + boxW / 2 + 6, Math.min(left + width - boxW / 2 - 6, rawLabelX));
          ctx.fillStyle = "rgba(7, 11, 28, 0.86)";
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1;
          this.roundRect(ctx, labelX - boxW / 2, labelY - boxH / 2, boxW, boxH, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#f8fafc";
          ctx.fillText(text, labelX, labelY + 0.5);
          ctx.restore();
        }
      }
      ctx.restore();
    }
    drawViableWindowHighlight(ctx, time, subtle) {
      const { top, height } = this.plotRect;
      const compact = this.width < 520 || this.height < 340;
      const pLeft = this.logToScreen(VIABLE_WINDOW.logMMin, LOG_F_MAX);
      const pRight = this.logToScreen(VIABLE_WINDOW.logMMax, VIABLE_WINDOW.logFMinForFullDM);
      const w = pRight.x - pLeft.x;
      const h = Math.max(36, pRight.y - top);
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
      ctx.save();
      const colGrad = ctx.createLinearGradient(0, top, 0, top + height);
      colGrad.addColorStop(0, `rgba(16, 185, 129, ${(subtle ? 0.14 : 0.24 + pulse * 0.12).toFixed(3)})`);
      colGrad.addColorStop(0.45, `rgba(16, 185, 129, ${(subtle ? 0.04 : 0.09).toFixed(3)})`);
      colGrad.addColorStop(1, "rgba(16, 185, 129, 0.01)");
      ctx.fillStyle = colGrad;
      ctx.fillRect(pLeft.x, top, w, height);
      ctx.strokeStyle = `rgba(52, 211, 153, ${(subtle ? 0.5 : 0.72 + pulse * 0.28).toFixed(3)})`;
      ctx.lineWidth = subtle ? 1.5 : 2.2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(pLeft.x + 1, top + 2, w - 2, h);
      ctx.setLineDash([]);
      if (!subtle) {
        const cx = pLeft.x + w * 0.5;
        const badgeY = top + h + (compact ? 18 : 24);
        const label = compact ? "VIABLE WINDOW" : "VIABLE ASTEROID WINDOW";
        ctx.font = `700 ${compact ? 10 : 12}px "ChakraPetch", sans-serif`;
        const tw = ctx.measureText(label).width;
        const bw = tw + 16;
        const bh = compact ? 20 : 24;
        ctx.fillStyle = "rgba(6, 40, 32, 0.92)";
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 1.25;
        this.roundRect(ctx, cx - bw / 2, badgeY - bh / 2, bw, bh, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#a7f3d0";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, cx, badgeY + 0.5);
      }
      ctx.restore();
    }
    drawScaleAnchors(ctx) {
      const { top, bottom } = this.plotRect;
      const compact = this.width < 520 || this.height < 340;
      ctx.save();
      ctx.font = `700 ${compact ? 9 : 11}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      for (const anchor of MASS_ANCHORS) {
        const { x } = this.logToScreen(anchor.logM, LOG_F_MAX);
        ctx.strokeStyle = "rgba(186, 214, 255, 0.16)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = anchor.logM === 20 ? "#34d399" : "#93c5fd";
        ctx.beginPath();
        ctx.moveTo(x, top - 4);
        ctx.lineTo(x + 3.5, top);
        ctx.lineTo(x, top + 4);
        ctx.lineTo(x - 3.5, top);
        ctx.closePath();
        ctx.fill();
        const label = compact ? anchor.shortLabel : anchor.label;
        ctx.fillStyle = anchor.logM === 20 ? "#6ee7b7" : "#cbd5e1";
        ctx.fillText(label, x, top - 8);
      }
      ctx.restore();
    }
    drawProbeMarker(ctx, probe, time) {
      const { x, y } = this.logToScreen(probe.logM, probe.logF);
      const pulse = time * 1.6 % 1;
      const color = probe.viable ? "#10b981" : "#f43f5e";
      ctx.save();
      ctx.strokeStyle = probe.viable ? `rgba(52, 211, 153, ${(1 - pulse) * 0.85})` : `rgba(251, 113, 133, ${(1 - pulse) * 0.85})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 8 + pulse * 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawCrosshair(ctx, logM, logF, activeConstraints) {
      const { left, top, right, bottom } = this.plotRect;
      const { x, y } = this.logToScreen(logM, logF);
      const ruledBy = getRulingConstraints(logM, logF, activeConstraints);
      const viableWindow = ruledBy.length === 0 && isInViableAsteroidWindow(logM, logF);
      const accent = ruledBy.length > 0 ? "#fb7185" : viableWindow ? "#34d399" : "#38bdf8";
      ctx.save();
      ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (this.width >= 480) {
        const statusText = ruledBy.length > 0 ? "RULED OUT" : viableWindow && activeConstraints.size === 3 ? "VIABLE 100% DM WINDOW" : "OPEN REGION";
        const expStr = (Math.round(logM * 10) / 10).toFixed(1).replace(/\.0$/, "");
        const line1 = `M = 10^${expStr} g  \u2022  f_PBH = ${formatDarkMatterPercent(logF)}`;
        const line2 = describeMassComparison(logM);
        ctx.font = '700 11px "SpaceMono", monospace';
        const w1 = ctx.measureText(line1).width;
        ctx.font = '400 11px "ChakraPetch", sans-serif';
        const w2 = ctx.measureText(line2).width;
        const boxW = Math.max(w1, w2, 130) + 20;
        const boxH = 56;
        let tx = x + 14;
        let ty = y - boxH - 12;
        if (tx + boxW > right - 6) tx = x - boxW - 14;
        if (ty < top + 6) ty = y + 14;
        if (ty + boxH > bottom - 6) ty = bottom - boxH - 6;
        ctx.fillStyle = "rgba(7, 12, 30, 0.94)";
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.25;
        this.roundRect(ctx, tx, ty, boxW, boxH, 7);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = accent;
        ctx.font = '700 10px "ChakraPetch", sans-serif';
        ctx.fillText(statusText, tx + 10, ty + 7);
        ctx.fillStyle = "#f1f5f9";
        ctx.font = '700 11px "SpaceMono", monospace';
        ctx.fillText(line1, tx + 10, ty + 21);
        ctx.fillStyle = "#94a3b8";
        ctx.font = '400 11px "ChakraPetch", sans-serif';
        ctx.fillText(line2, tx + 10, ty + 37);
      }
      ctx.restore();
    }
    drawPowerOfTen(ctx, exp, cx, topY, baseSize) {
      const expStr = String(exp);
      ctx.save();
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.font = `400 ${baseSize}px "SpaceMono", monospace`;
      const baseW = ctx.measureText("10").width;
      const expSize = Math.max(8, Math.round(baseSize * 0.72));
      ctx.font = `400 ${expSize}px "SpaceMono", monospace`;
      const expW = ctx.measureText(expStr).width;
      const startX = cx - (baseW + expW) * 0.5;
      ctx.font = `400 ${baseSize}px "SpaceMono", monospace`;
      ctx.fillText("10", startX, topY + 2);
      ctx.font = `400 ${expSize}px "SpaceMono", monospace`;
      ctx.fillText(expStr, startX + baseW + 0.5, topY - 1);
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  };

  // src/main.ts
  var DarkMatterBoundsApp = class {
    renderer;
    audio;
    screen = "title";
    paused = false;
    time = 0;
    lastRafMs = 0;
    rafId = 0;
    // Game & audit state
    score = 0;
    missionStep = 1;
    // 1..4
    activeConstraints = /* @__PURE__ */ new Set();
    explainedConstraints = /* @__PURE__ */ new Set();
    revealProgress = {
      hawking: 0,
      microlensing: 0,
      cmb: 0
    };
    hoverLog = { logM: 20, logF: -0.15 };
    probe = null;
    probesAttempted = 0;
    freeExplore = false;
    // Modals
    tutorialActive = false;
    tutorialIndex = 0;
    glossaryOpen = false;
    conceptPopupOpen = false;
    isCoarsePointer;
    // DOM references
    canvas;
    titleOverlay;
    hudRoot;
    controlRail;
    heldKeys = /* @__PURE__ */ new Set();
    stepPill;
    missionTitle;
    missionInstruction;
    missionHint;
    constraintButtons;
    inspectMass;
    inspectFraction;
    inspectCompare;
    inspectSize;
    inspectStatus;
    feedbackBanner;
    submitBtn;
    muteBtn;
    titleMuteBtn;
    // Modal DOM
    tutorialModal;
    tutorialBadge;
    tutorialTitle;
    tutorialBody;
    tutorialNextBtn;
    conceptModal;
    conceptTag;
    conceptTitle;
    conceptBody;
    conceptRealWorld;
    glossaryModal;
    glossaryList;
    reportModal;
    reportMass;
    reportCompare;
    reportAccuracy;
    reportRank;
    constructor() {
      this.canvas = this.mustEl("plot-canvas");
      this.renderer = new ExclusionPlotRenderer(this.canvas);
      this.audio = new ObservatoryAudio();
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.titleOverlay = this.mustEl("title-overlay");
      this.hudRoot = this.mustEl("hud-root");
      this.controlRail = this.mustEl("control-rail");
      this.stepPill = this.mustEl("step-pill");
      this.missionTitle = this.mustEl("mission-title");
      this.missionInstruction = this.mustEl("mission-instruction");
      this.missionHint = this.mustEl("mission-hint");
      this.constraintButtons = {
        hawking: this.mustEl("btn-constraint-hawking"),
        microlensing: this.mustEl("btn-constraint-microlensing"),
        cmb: this.mustEl("btn-constraint-cmb")
      };
      this.inspectMass = this.mustEl("inspect-mass");
      this.inspectFraction = this.mustEl("inspect-fraction");
      this.inspectCompare = this.mustEl("inspect-compare");
      this.inspectSize = this.mustEl("inspect-size");
      this.inspectStatus = this.mustEl("inspect-status");
      this.feedbackBanner = this.mustEl("feedback-banner");
      this.submitBtn = this.mustEl("btn-submit-audit");
      this.muteBtn = this.mustEl("btn-mute");
      this.titleMuteBtn = this.mustEl("btn-title-mute");
      this.tutorialModal = this.mustEl("tutorial-modal");
      this.tutorialBadge = this.mustEl("tutorial-badge");
      this.tutorialTitle = this.mustEl("tutorial-title");
      this.tutorialBody = this.mustEl("tutorial-body");
      this.tutorialNextBtn = this.mustEl("btn-tutorial-next");
      this.conceptModal = this.mustEl("concept-modal");
      this.conceptTag = this.mustEl("concept-tag");
      this.conceptTitle = this.mustEl("concept-title");
      this.conceptBody = this.mustEl("concept-body");
      this.conceptRealWorld = this.mustEl("concept-realworld");
      this.glossaryModal = this.mustEl("glossary-modal");
      this.glossaryList = this.mustEl("glossary-list");
      this.reportModal = this.mustEl("report-modal");
      this.reportMass = this.mustEl("report-mass");
      this.reportCompare = this.mustEl("report-compare");
      this.reportAccuracy = this.mustEl("report-accuracy");
      this.reportRank = this.mustEl("report-rank");
      this.populateGlossary();
      this.bindEvents();
      this.registerWindowHandle();
      this.handleResize();
      this.syncUI();
      document.fonts?.ready?.then(() => {
        this.handleResize();
        this.renderer.render(this.buildRenderState());
      });
      this.lastRafMs = performance.now();
      this.rafId = requestAnimationFrame((now) => this.tick(now));
    }
    mustEl(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required DOM element #${id}`);
      return el;
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const entry of GLOSSARY_ENTRIES) {
        const card = document.createElement("div");
        card.className = "glossary-card";
        card.innerHTML = `
        <div class="glossary-head">
          <span class="glossary-term">${entry.term}</span>
          <span class="glossary-cat">${entry.category}</span>
        </div>
        <p class="glossary-def">${entry.plainDefinition}</p>
        <p class="glossary-fact"><strong>Observatory Note:</strong> ${entry.funFact}</p>
      `;
        this.glossaryList.appendChild(card);
      }
    }
    bindEvents() {
      window.addEventListener("resize", () => this.handleResize());
      const startBtn = this.mustEl("btn-start-audit");
      startBtn.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.play("click");
        this.startAudit(true);
      });
      const onMuteToggle = () => {
        void this.audio.unlockAndStart();
        this.audio.toggleMute();
        this.syncMuteLabels();
      };
      this.muteBtn.addEventListener("click", onMuteToggle);
      this.titleMuteBtn.addEventListener("click", onMuteToggle);
      this.mustEl("btn-glossary").addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.play("click");
        this.glossaryOpen = !this.glossaryOpen;
        this.syncUI();
      });
      this.mustEl("btn-close-glossary").addEventListener("click", () => {
        this.audio.play("click");
        this.glossaryOpen = false;
        this.syncUI();
      });
      this.mustEl("btn-tutorial").addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.play("click");
        this.tutorialIndex = 0;
        this.tutorialActive = true;
        this.syncUI();
      });
      this.tutorialNextBtn.addEventListener("click", () => {
        this.audio.play("click");
        if (this.tutorialIndex < TUTORIAL_STEPS.length - 1) {
          this.tutorialIndex += 1;
        } else {
          this.tutorialActive = false;
        }
        this.syncUI();
      });
      this.mustEl("btn-tutorial-skip").addEventListener("click", () => {
        this.audio.play("click");
        this.tutorialActive = false;
        this.syncUI();
      });
      this.mustEl("btn-concept-close").addEventListener("click", () => {
        this.audio.play("click");
        this.conceptPopupOpen = false;
        this.syncUI();
      });
      for (const c of CONSTRAINTS) {
        this.constraintButtons[c.id].addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.toggleConstraint(c.id);
        });
      }
      this.submitBtn.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.submitAudit();
      });
      this.mustEl("btn-report-explore").addEventListener("click", () => {
        this.audio.play("click");
        this.freeExplore = true;
        this.screen = "playing";
        this.syncUI();
      });
      this.mustEl("btn-report-restart").addEventListener("click", () => {
        this.audio.play("click");
        this.resetAudit();
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.screen !== "playing") return;
        const pt = this.pointerToPlot(e);
        if (pt) {
          this.hoverLog = pt;
          this.syncInspector(pt.logM, pt.logF);
        }
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        if (this.conceptPopupOpen || this.glossaryOpen) return;
        void this.audio.unlockAndStart();
        const pt = this.pointerToPlot(e);
        if (pt) {
          this.hoverLog = pt;
          this.probeAt(pt.logM, pt.logF);
        }
      });
      window.addEventListener("keydown", (e) => {
        this.heldKeys.add(e.key.toLowerCase());
        if (e.key === "Escape") {
          if (this.glossaryOpen || this.conceptPopupOpen || this.tutorialActive) {
            this.glossaryOpen = false;
            this.conceptPopupOpen = false;
            this.tutorialActive = false;
            this.syncUI();
          }
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          void this.audio.unlockAndStart();
          this.startAudit(true);
          return;
        }
        if (this.screen !== "playing" || this.glossaryOpen || this.conceptPopupOpen) return;
        if (e.key === "1") this.toggleConstraint("hawking");
        if (e.key === "2") this.toggleConstraint("microlensing");
        if (e.key === "3") this.toggleConstraint("cmb");
        if (e.key === " ") {
          e.preventDefault();
          const cur = this.hoverLog ?? { logM: 20, logF: -0.15 };
          this.probeAt(cur.logM, cur.logF);
        }
        if (e.key === "Enter" && this.probe?.viable && this.activeConstraints.size === 3) {
          this.submitAudit();
        }
      });
      window.addEventListener("keyup", (e) => {
        this.heldKeys.delete(e.key.toLowerCase());
      });
    }
    pointerToPlot(e) {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      return this.renderer.screenToLog(px, py);
    }
    handleResize() {
      this.renderer.resize();
    }
    startAudit(showTutorial = true) {
      this.screen = "playing";
      this.missionStep = 1;
      this.score = 0;
      this.activeConstraints.clear();
      this.explainedConstraints.clear();
      this.revealProgress = { hawking: 0, microlensing: 0, cmb: 0 };
      this.probe = null;
      this.probesAttempted = 0;
      this.freeExplore = false;
      this.tutorialIndex = 0;
      this.tutorialActive = showTutorial;
      this.conceptPopupOpen = false;
      this.glossaryOpen = false;
      this.setFeedback("Overlay telescope limits to audit viable PBH masses.", "neutral");
      this.syncUI();
      this.handleResize();
    }
    resetAudit() {
      this.startAudit(false);
    }
    toggleConstraint(id) {
      if (this.screen !== "playing") return;
      const enabling = !this.activeConstraints.has(id);
      if (enabling) {
        this.activeConstraints.add(id);
        this.audio.play("toggleOn");
        if (!this.explainedConstraints.has(id)) {
          this.explainedConstraints.add(id);
          const def = CONSTRAINT_BY_ID[id];
          this.showConceptPopup(def.surveyLabel, def.popupTitle, def.popupBody, def.realWorldNote, def.color);
        }
      } else {
        this.activeConstraints.delete(id);
        this.audio.play("toggleOff");
      }
      if (this.probe) {
        const ruled = getRulingConstraints(this.probe.logM, this.probe.logF, this.activeConstraints);
        this.probe = {
          ...this.probe,
          ruledOutBy: ruled,
          viable: ruled.length === 0 && isInViableAsteroidWindow(this.probe.logM, this.probe.logF)
        };
      }
      this.advanceMissionIfReady();
      if (this.hoverLog) {
        this.syncInspector(this.hoverLog.logM, this.hoverLog.logF);
      }
      this.syncUI();
    }
    probeAt(logM, logF) {
      if (this.screen !== "playing") return;
      this.probesAttempted += 1;
      const ruledBy = getRulingConstraints(logM, logF, this.activeConstraints);
      const inViable = ruledBy.length === 0 && isInViableAsteroidWindow(logM, logF);
      this.probe = {
        logM,
        logF,
        viable: inViable,
        ruledOutBy: ruledBy
      };
      if (ruledBy.length > 0) {
        this.audio.play("probeRuledOut");
        const names = ruledBy.map((id) => CONSTRAINT_BY_ID[id].name).join(" & ");
        this.setFeedback(
          `Ruled out by ${names}! Try probing an unshaded region near f_PBH = 100%.`,
          "warn"
        );
      } else if (inViable && this.activeConstraints.size === 3) {
        this.audio.play("probeValid");
        this.score = Math.max(this.score, 750);
        this.setFeedback(
          `Viable candidate locked at ${formatPowerOfTen(logM)} g! Click "Submit Audit" to file your report.`,
          "success"
        );
      } else if (this.activeConstraints.size < 3) {
        this.audio.play("click");
        this.setFeedback(
          `Inspected ${formatPowerOfTen(logM)} g (${describeMassComparison(logM)}). Activate all 3 constraints first!`,
          "neutral"
        );
      } else {
        this.audio.play("probeRuledOut");
        this.setFeedback(
          `Open region, but f_PBH = ${formatDarkMatterPercent(logF)} is below 100% DM. Probe higher in the emerald corridor!`,
          "warn"
        );
      }
      this.syncInspector(logM, logF);
      this.syncUI();
    }
    submitAudit() {
      if (this.screen !== "playing") return;
      if (this.activeConstraints.size < 3 || !this.probe || !this.probe.viable) {
        this.audio.play("probeRuledOut");
        this.setFeedback(
          "Enable all 3 telescope limits and place your probe inside the glowing emerald Asteroid-Mass Window first.",
          "warn"
        );
        return;
      }
      this.audio.play("reportWin", 0.8);
      const extraTries = Math.max(0, this.probesAttempted - 1);
      const accuracy = Math.max(60, 100 - extraTries * 10);
      this.score = 1e3 + accuracy * 5;
      this.screen = "gameover";
      this.reportMass.innerHTML = `${this.formatPowerHtml(this.probe.logM)} g (${formatDarkMatterPercent(this.probe.logF)} DM)`;
      this.reportCompare.textContent = `${describeMassComparison(this.probe.logM)} \u2014 Horizon: ${describeBlackHoleSize(this.probe.logM)}`;
      this.reportAccuracy.textContent = `${accuracy}% (${this.probesAttempted} probe${this.probesAttempted === 1 ? "" : "s"})`;
      this.reportRank.textContent = accuracy >= 90 ? "Lead Dark-Matter Theorist" : accuracy >= 75 ? "Senior Cosmology Auditor" : "Observatory Fellow";
      this.syncUI();
    }
    formatPowerHtml(exp) {
      const rounded = Math.round(exp * 10) / 10;
      const expStr = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
      return `10<sup>${expStr}</sup>`;
    }
    advanceMissionIfReady() {
      const prevStep = this.missionStep;
      if (this.activeConstraints.has("hawking") && this.missionStep === 1) {
        this.missionStep = 2;
        this.score = Math.max(this.score, 200);
      }
      if (this.activeConstraints.has("hawking") && this.activeConstraints.has("microlensing") && this.missionStep <= 2) {
        this.missionStep = 3;
        this.score = Math.max(this.score, 400);
      }
      if (this.activeConstraints.size === 3 && this.missionStep <= 3) {
        this.missionStep = 4;
        this.score = Math.max(this.score, 600);
        this.setFeedback(
          "All 3 exclusion curves overlaid! The emerald Asteroid-Mass Window (10\xB9\u2077\u201310\xB2\xB3 g) is isolated.",
          "success"
        );
      }
      if (this.missionStep > prevStep) {
        this.audio.play("stepComplete", 0.65);
      }
    }
    showConceptPopup(tag, title, body, realWorld, accentColor) {
      this.conceptTag.textContent = tag;
      this.conceptTag.style.color = accentColor;
      this.conceptTitle.textContent = title;
      this.conceptBody.textContent = body;
      this.conceptRealWorld.textContent = realWorld;
      this.conceptPopupOpen = true;
    }
    setFeedback(text, tone) {
      this.feedbackBanner.textContent = text;
      this.feedbackBanner.dataset.tone = tone;
    }
    syncInspector(logM, logF) {
      const ruledBy = getRulingConstraints(logM, logF, this.activeConstraints);
      const inViable = ruledBy.length === 0 && isInViableAsteroidWindow(logM, logF);
      this.inspectMass.innerHTML = `${this.formatPowerHtml(logM)} g`;
      this.inspectFraction.textContent = formatDarkMatterPercent(logF);
      this.inspectCompare.textContent = describeMassComparison(logM);
      this.inspectSize.textContent = describeBlackHoleSize(logM);
      if (ruledBy.length > 0) {
        const first = CONSTRAINT_BY_ID[ruledBy[0]].shortName;
        this.inspectStatus.textContent = `RULED OUT (${first})`;
        this.inspectStatus.dataset.status = "ruled";
      } else if (inViable && this.activeConstraints.size === 3) {
        this.inspectStatus.textContent = "VIABLE 100% DM WINDOW";
        this.inspectStatus.dataset.status = "viable";
      } else {
        this.inspectStatus.textContent = "UNSHADED / OPEN";
        this.inspectStatus.dataset.status = "open";
      }
    }
    syncMuteLabels() {
      const muted = this.audio.isMuted();
      this.muteBtn.textContent = muted ? "Audio: Off" : "Audio: On";
      this.titleMuteBtn.textContent = muted ? "Audio: Off" : "Audio: On";
    }
    syncUI() {
      this.titleOverlay.classList.toggle("hidden", this.screen !== "title");
      this.hudRoot.classList.toggle("hidden", this.screen === "title");
      this.controlRail.classList.toggle("hidden", this.screen === "title");
      const currentDef = MISSION_STEPS[Math.min(this.missionStep - 1, MISSION_STEPS.length - 1)];
      this.stepPill.textContent = this.freeExplore ? "Free Explore Mode" : `Audit Step ${this.missionStep} / 4`;
      this.missionTitle.textContent = this.freeExplore ? "Free Observatory Exploration" : currentDef.title;
      this.missionInstruction.textContent = this.freeExplore ? "Toggle any constraint curves and tap/hover anywhere on the plot to explore PBH physics." : this.isCoarsePointer ? currentDef.touchInstruction : currentDef.instruction;
      this.missionHint.textContent = this.freeExplore ? "Open Glossary anytime for K\u201312 definitions." : currentDef.hint;
      for (const c of CONSTRAINTS) {
        const btn = this.constraintButtons[c.id];
        const active = this.activeConstraints.has(c.id);
        const isRecommended = !this.freeExplore && currentDef.targetConstraint === c.id && !active;
        btn.classList.toggle("active", active);
        btn.classList.toggle("recommended", isRecommended);
        btn.setAttribute("aria-pressed", String(active));
        const stateBadge = btn.querySelector(".constraint-state");
        if (stateBadge) {
          stateBadge.textContent = active ? "ACTIVE" : "OFF";
        }
      }
      const canSubmit = this.activeConstraints.size === 3 && Boolean(this.probe?.viable);
      this.submitBtn.disabled = !canSubmit;
      this.submitBtn.classList.toggle("ready", canSubmit);
      this.tutorialModal.classList.toggle("hidden", !(this.screen === "playing" && this.tutorialActive));
      if (this.tutorialActive) {
        const tStep = TUTORIAL_STEPS[this.tutorialIndex];
        this.tutorialBadge.textContent = tStep.badge;
        this.tutorialTitle.textContent = tStep.title;
        this.tutorialBody.textContent = tStep.body;
        this.tutorialNextBtn.textContent = this.tutorialIndex < TUTORIAL_STEPS.length - 1 ? "Next" : "Begin Audit";
      }
      this.conceptModal.classList.toggle(
        "hidden",
        !(this.screen === "playing" && this.conceptPopupOpen && !this.tutorialActive)
      );
      this.glossaryModal.classList.toggle("hidden", !this.glossaryOpen);
      this.reportModal.classList.toggle("hidden", this.screen !== "gameover");
      this.syncMuteLabels();
    }
    buildRenderState() {
      return {
        time: this.time,
        activeConstraints: this.activeConstraints,
        revealProgress: this.revealProgress,
        hoverLog: this.hoverLog,
        probe: this.probe,
        highlightWindow: this.activeConstraints.size === 3,
        isTitleScreen: this.screen === "title",
        isCoarsePointer: this.isCoarsePointer
      };
    }
    stepSimulation(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.time += clampedDt;
      const speed = 4.2;
      for (const c of CONSTRAINTS) {
        const target = this.activeConstraints.has(c.id) ? 1 : 0;
        const cur = this.revealProgress[c.id];
        if (cur < target) {
          this.revealProgress[c.id] = Math.min(target, cur + clampedDt * speed);
        } else if (cur > target) {
          this.revealProgress[c.id] = Math.max(target, cur - clampedDt * speed);
        }
      }
    }
    tick(nowMs) {
      const dt = (nowMs - this.lastRafMs) / 1e3;
      this.lastRafMs = nowMs;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderer.render(this.buildRenderState());
      this.rafId = requestAnimationFrame((t) => this.tick(t));
    }
    getSnapshot() {
      const curLog = this.probe ?? this.hoverLog ?? { logM: 20, logF: -0.15 };
      const screenPos = this.renderer.logToScreen(curLog.logM, curLog.logF);
      return {
        screen: this.screen,
        score: this.score,
        lives: 1,
        player: {
          x: Math.round(screenPos.x),
          y: Math.round(screenPos.y),
          logM: Number(curLog.logM.toFixed(2)),
          logF: Number(curLog.logF.toFixed(2))
        },
        missionStep: this.missionStep,
        activeConstraints: Array.from(this.activeConstraints),
        probePlaced: Boolean(this.probe),
        probeViable: Boolean(this.probe?.viable),
        tutorialActive: this.tutorialActive,
        freeExplore: this.freeExplore,
        probesAttempted: this.probesAttempted
      };
    }
    registerWindowHandle() {
      const app = this;
      const handle = {
        get state() {
          return app.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app.stepSimulation(dt);
          }
          app.renderer.render(app.buildRenderState());
        },
        pause() {
          app.paused = true;
        },
        resume() {
          app.paused = false;
        },
        startAudit() {
          app.startAudit(false);
        },
        toggleConstraint(id) {
          app.toggleConstraint(id);
        },
        probeAt(logM, logF) {
          app.probeAt(logM, logF);
        },
        submitAudit() {
          app.submitAudit();
        },
        resetAudit() {
          app.resetAudit();
        }
      };
      window.game = handle;
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new DarkMatterBoundsApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9jb25zdHJhaW50cy50cyIsICIuLi9zcmMvZGF0YS9nbG9zc2FyeS50cyIsICIuLi9zcmMvcGxvdFJlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2NsaWNrJ1xuICB8ICd0b2dnbGVPbidcbiAgfCAndG9nZ2xlT2ZmJ1xuICB8ICdzdGVwQ29tcGxldGUnXG4gIHwgJ3Byb2JlVmFsaWQnXG4gIHwgJ3Byb2JlUnVsZWRPdXQnXG4gIHwgJ3JlcG9ydFdpbic7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2FtYmllbnRfb2JzZXJ2YXRvcnkubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG4gIHRvZ2dsZU9uOiAnYXNzZXRzL2F1ZGlvL3NmeF90b2dnbGVfb24ud2F2JyxcbiAgdG9nZ2xlT2ZmOiAnYXNzZXRzL2F1ZGlvL3NmeF90b2dnbGVfb2ZmLndhdicsXG4gIHN0ZXBDb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfc3RlcF9jb21wbGV0ZS53YXYnLFxuICBwcm9iZVZhbGlkOiAnYXNzZXRzL2F1ZGlvL3NmeF9wcm9iZV92YWxpZC53YXYnLFxuICBwcm9iZVJ1bGVkT3V0OiAnYXNzZXRzL2F1ZGlvL3NmeF9wcm9iZV9ydWxlZF9vdXQud2F2JyxcbiAgcmVwb3J0V2luOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZXBvcnRfd2luLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgT2JzZXJ2YXRvcnlBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdkbWJfYXVkaW9fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyB1bmxvY2tBbmRTdGFydCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZChUUkFDS1MpO1xuICAgICAgfVxuICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogOTAwIH0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1ZGlvIGF1dG9wbGF5IGVycm9ycyBncmFjZWZ1bGx5XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBTZnhLZXksIHZvbHVtZSA9IDAuNyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwgeyB2b2x1bWUsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uc3RyYWludERlZiwgQ29uc3RyYWludElkLCBMb2dQb2ludCwgTWFzc0FuY2hvciB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExPR19NX01JTiA9IDE0O1xuZXhwb3J0IGNvbnN0IExPR19NX01BWCA9IDM2O1xuZXhwb3J0IGNvbnN0IExPR19GX01JTiA9IC00O1xuZXhwb3J0IGNvbnN0IExPR19GX01BWCA9IDA7XG5cbi8vIFRoZSB2aWFibGUgYXN0ZXJvaWQtbWFzcyB3aW5kb3cgYXQgMTAwJSBkYXJrIG1hdHRlciAoZl9QQkggPSAxKVxuZXhwb3J0IGNvbnN0IFZJQUJMRV9XSU5ET1cgPSB7XG4gIGxvZ01NaW46IDE3LjAsXG4gIGxvZ01NYXg6IDIyLjgsXG4gIGxvZ0ZNaW5Gb3JGdWxsRE06IC0wLjQ1LCAvLyB+MzUlIHRvIDEwMCUgRE0gY29ycmlkb3IgbmVhciB0aGUgdG9wIGZfUEJIID0gMSBsaW5lXG59O1xuXG5leHBvcnQgY29uc3QgTUFTU19BTkNIT1JTOiBNYXNzQW5jaG9yW10gPSBbXG4gIHtcbiAgICBsb2dNOiAxNS4wLFxuICAgIGxhYmVsOiAnTXQuIEV2ZXJlc3QnLFxuICAgIHNob3J0TGFiZWw6ICdFdmVyZXN0JyxcbiAgICBkZXRhaWw6ICdBYm91dCAxMFx1MDBCOVx1MjA3NSBnIFx1MjAxNCB0aGUgbWFzcyBvZiBNb3VudCBFdmVyZXN0IHNxdWVlemVkIHNtYWxsZXIgdGhhbiBhIHByb3RvbiEnLFxuICB9LFxuICB7XG4gICAgbG9nTTogMjAuMCxcbiAgICBsYWJlbDogJ0FzdGVyb2lkJyxcbiAgICBzaG9ydExhYmVsOiAnQXN0ZXJvaWQnLFxuICAgIGRldGFpbDogJ0Fib3V0IDEwXHUwMEIyXHUyMDcwIGcgXHUyMDE0IGEgbGFyZ2Ugcm9ja3kgYXN0ZXJvaWQgKGxpa2UgMTYgUHN5Y2hlKSwgY29tcHJlc3NlZCBzbWFsbGVyIHRoYW4gYW4gYXRvbS4nLFxuICB9LFxuICB7XG4gICAgbG9nTTogMjUuODYsXG4gICAgbGFiZWw6ICdNb29uJyxcbiAgICBzaG9ydExhYmVsOiAnTW9vbicsXG4gICAgZGV0YWlsOiAnQWJvdXQgNy4zIFx1MDBENyAxMFx1MDBCMlx1MjA3NSBnIFx1MjAxNCBFYXJ0aFx1MjAxOXMgTW9vbiBjb21wcmVzc2VkIHRvIHRoZSBzaXplIG9mIGEgZ3JhaW4gb2Ygc2FuZC4nLFxuICB9LFxuICB7XG4gICAgbG9nTTogMjcuNzgsXG4gICAgbGFiZWw6ICdFYXJ0aCcsXG4gICAgc2hvcnRMYWJlbDogJ0VhcnRoJyxcbiAgICBkZXRhaWw6ICdBYm91dCA2LjAgXHUwMEQ3IDEwXHUwMEIyXHUyMDc3IGcgXHUyMDE0IG91ciBlbnRpcmUgcGxhbmV0IHNxdWVlemVkIHRvIHRoZSBzaXplIG9mIGEgbWFyYmxlIScsXG4gIH0sXG4gIHtcbiAgICBsb2dNOiAzMy4zLFxuICAgIGxhYmVsOiAnU3VuJyxcbiAgICBzaG9ydExhYmVsOiAnU3VuJyxcbiAgICBkZXRhaWw6ICdBYm91dCAyLjAgXHUwMEQ3IDEwXHUwMEIzXHUwMEIzIGcgXHUyMDE0IHRoZSBtYXNzIG9mIG91ciBTdW4gY29tcHJlc3NlZCB0byB+MyBrbSBhY3Jvc3MuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05TVFJBSU5UUzogQ29uc3RyYWludERlZltdID0gW1xuICB7XG4gICAgaWQ6ICdoYXdraW5nJyxcbiAgICBuYW1lOiAnSGF3a2luZyBSYWRpYXRpb24nLFxuICAgIHNob3J0TmFtZTogJ0hhd2tpbmcgR2FtbWEtUmF5cycsXG4gICAgc3VydmV5TGFiZWw6ICdGZXJtaSAvIElOVEVHUkFMIEdhbW1hLVJheSBMaW1pdHMnLFxuICAgIGNvbG9yOiAnI2ZmNWM4YScsXG4gICAgZmlsbFJnYmE6ICdyZ2JhKDI1NSwgOTIsIDEzOCwgMC4yNCknLFxuICAgIGhhdGNoUmdiYTogJ3JnYmEoMjU1LCA5MiwgMTM4LCAwLjQyKScsXG4gICAgbWFzc1JhbmdlTGFiZWw6ICc8IDEwXHUwMEI5XHUyMDc3IGcnLFxuICAgIHN1bW1hcnk6ICdUaW55IGJsYWNrIGhvbGVzIGdsb3cgd2l0aCBnYW1tYSByYXlzIGFuZCBldmFwb3JhdGUgdG9vIGZhc3QuJyxcbiAgICBwb3B1cFRpdGxlOiAnSGF3a2luZyBSYWRpYXRpb24gTGltaXQgQWN0aXZhdGVkIScsXG4gICAgcG9wdXBCb2R5OlxuICAgICAgJ1RpbnkgYmxhY2sgaG9sZXMgYXJlblx1MjAxOXQgY29tcGxldGVseSBibGFja1x1MjAxNHRoZXkgc2xvd2x5IGxlYWsgZW5lcmd5IGNhbGxlZCBIYXdraW5nIHJhZGlhdGlvbi4gQmxhY2sgaG9sZXMgbGlnaHRlciB0aGFuIDEwXHUwMEI5XHUyMDc3IGdyYW1zIHdvdWxkIHNoaW5lIHdpdGggYnJpZ2h0IGdhbW1hIHJheXMgb3IgZXZhcG9yYXRlIGF3YXkgY29tcGxldGVseS4gU3BhY2UgdGVsZXNjb3BlcyBsaWtlIEZlcm1pIGFuZCBJTlRFR1JBTCBkb25cdTIwMTl0IHNlZSB0aGF0IGV4dHJhIGdsb3csIHNvIHRoaXMgd2hvbGUgbG93LW1hc3MgcmVnaW9uIGlzIHJ1bGVkIG91dCEnLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnUmVhbC1Xb3JsZCBUb29sOiBOQVNBXHUyMDE5cyBGZXJtaSBHYW1tYS1yYXkgU3BhY2UgVGVsZXNjb3BlICYgRVNBXHUyMDE5cyBJTlRFR1JBTCBvYnNlcnZhdG9yeSBzY2FuIHRoZSBNaWxreSBXYXkgZm9yIGV4Y2VzcyBnYW1tYS1yYXkgcGhvdG9ucy4nLFxuICAgIHBvaW50czogW1xuICAgICAgeyBsb2dNOiAxNC4wLCBsb2dGOiAtNC4wIH0sXG4gICAgICB7IGxvZ006IDE1LjEsIGxvZ0Y6IC00LjAgfSxcbiAgICAgIHsgbG9nTTogMTUuNSwgbG9nRjogLTMuNyB9LFxuICAgICAgeyBsb2dNOiAxNi4wLCBsb2dGOiAtMi45NSB9LFxuICAgICAgeyBsb2dNOiAxNi40LCBsb2dGOiAtMi4wNSB9LFxuICAgICAgeyBsb2dNOiAxNi43NSwgbG9nRjogLTEuMCB9LFxuICAgICAgeyBsb2dNOiAxNy4wLCBsb2dGOiAwLjAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtaWNyb2xlbnNpbmcnLFxuICAgIG5hbWU6ICdNaWNyb2xlbnNpbmcgU3VydmV5cycsXG4gICAgc2hvcnROYW1lOiAnTWljcm9sZW5zaW5nIChIU0MvT0dMRSknLFxuICAgIHN1cnZleUxhYmVsOiAnU3ViYXJ1IEhTQyAmIE9HTEUgU3RhciBTdXJ2ZXlzJyxcbiAgICBjb2xvcjogJyMyMmQzZWUnLFxuICAgIGZpbGxSZ2JhOiAncmdiYSgzNCwgMjExLCAyMzgsIDAuMjIpJyxcbiAgICBoYXRjaFJnYmE6ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4zOCknLFxuICAgIG1hc3NSYW5nZUxhYmVsOiAnMTBcdTAwQjJcdTAwQjMgXHUyMDEzIDEwXHUwMEIzXHUyMDc0IGcnLFxuICAgIHN1bW1hcnk6ICdQYXNzaW5nIGJsYWNrIGhvbGVzIHdvdWxkIG1ha2UgZGlzdGFudCBzdGFycyBicmllZmx5IGJsaW5rIGJyaWdodGVyLicsXG4gICAgcG9wdXBUaXRsZTogJ01pY3JvbGVuc2luZyBTdXJ2ZXlzIEFjdGl2YXRlZCEnLFxuICAgIHBvcHVwQm9keTpcbiAgICAgICdXaGVuIGEgaGVhdnkgYmxhY2sgaG9sZSBkcmlmdHMgaW4gZnJvbnQgb2YgYSBkaXN0YW50IHN0YXIsIGl0cyBncmF2aXR5IGJlbmRzIHRoZSBzdGFybGlnaHQgbGlrZSBhIG1hZ25pZnlpbmcgZ2xhc3NcdTIwMTRtYWtpbmcgdGhlIHN0YXIgYnJpZWZseSBmbGFzaCBicmlnaHRlci4gR2lhbnQgdGVsZXNjb3BlcyAoU3ViYXJ1IEhTQyB3YXRjaGluZyBBbmRyb21lZGEsIE9HTEUgd2F0Y2hpbmcgbmVhcmJ5IGdhbGF4aWVzKSB3YXRjaGVkIG1pbGxpb25zIG9mIHN0YXJzIGFuZCBzYXcgd2F5IHRvbyBmZXcgZmxhc2hlcywgcnVsaW5nIG91dCBNb29uLXRvLVN1biBtYXNzIFBCSHMhJyxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ1JlYWwtV29ybGQgVG9vbDogVGhlIFN1YmFydSBIeXBlciBTdXByaW1lLUNhbSAoSGF3YWlpKSBhbmQgT0dMRSBzdXJ2ZXkgKENoaWxlKSBtb25pdG9yIG1pbGxpb25zIG9mIHN0YXJzIG5pZ2h0IGFmdGVyIG5pZ2h0LicsXG4gICAgcG9pbnRzOiBbXG4gICAgICB7IGxvZ006IDIyLjgsIGxvZ0Y6IDAuMCB9LFxuICAgICAgeyBsb2dNOiAyMy4yNSwgbG9nRjogLTEuMTUgfSxcbiAgICAgIHsgbG9nTTogMjQuMCwgbG9nRjogLTIuMSB9LFxuICAgICAgeyBsb2dNOiAyNS4wLCBsb2dGOiAtMi44NSB9LFxuICAgICAgeyBsb2dNOiAyNi4yLCBsb2dGOiAtMy4xNSB9LFxuICAgICAgeyBsb2dNOiAyNy42LCBsb2dGOiAtMi41NSB9LFxuICAgICAgeyBsb2dNOiAyOS4yLCBsb2dGOiAtMS45NSB9LFxuICAgICAgeyBsb2dNOiAzMS4wLCBsb2dGOiAtMS42IH0sXG4gICAgICB7IGxvZ006IDMyLjgsIGxvZ0Y6IC0xLjM1IH0sXG4gICAgICB7IGxvZ006IDMzLjgsIGxvZ0Y6IC0wLjc1IH0sXG4gICAgICB7IGxvZ006IDM0LjMsIGxvZ0Y6IDAuMCB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NtYicsXG4gICAgbmFtZTogJ0NNQiBEaXN0b3J0aW9ucycsXG4gICAgc2hvcnROYW1lOiAnQ01CIChQbGFuY2spJyxcbiAgICBzdXJ2ZXlMYWJlbDogJ1BsYW5jayBDb3NtaWMgTWljcm93YXZlIEJhY2tncm91bmQnLFxuICAgIGNvbG9yOiAnI2Y1OWUwYicsXG4gICAgZmlsbFJnYmE6ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4yMyknLFxuICAgIGhhdGNoUmdiYTogJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjQwKScsXG4gICAgbWFzc1JhbmdlTGFiZWw6ICc+IDEwXHUwMEIzXHUyMDc0IGcnLFxuICAgIHN1bW1hcnk6ICdHaWFudCBibGFjayBob2xlcyB3b3VsZCBoZWF0IGVhcmx5IGdhcyBhbmQgZGlzdG9ydCB0aGUgb2xkZXN0IGxpZ2h0LicsXG4gICAgcG9wdXBUaXRsZTogJ0NNQiBEaXN0b3J0aW9uIExpbWl0IEFjdGl2YXRlZCEnLFxuICAgIHBvcHVwQm9keTpcbiAgICAgICdTdXBlci1oZWF2eSBwcmltb3JkaWFsIGJsYWNrIGhvbGVzIChoZWF2aWVyIHRoYW4gdGhlIFN1bikgd291bGQgcHVsbCBpbiBzdXJyb3VuZGluZyBnYXMgaW4gdGhlIGVhcmx5IHVuaXZlcnNlLCBoZWF0aW5nIGl0IHVwIGFuZCBlbWl0dGluZyBYLXJheXMuIFRoYXQgZXh0cmEgZW5lcmd5IHdvdWxkIGxlYXZlIG1lYXN1cmFibGUgcmlwcGxlcyBhbmQgZGlzdG9ydGlvbnMgaW4gdGhlIENvc21pYyBNaWNyb3dhdmUgQmFja2dyb3VuZCAoQ01CKVx1MjAxNHRoZSBCaWcgQmFuZ1x1MjAxOXMgYWZ0ZXJnbG93LiBUaGUgUGxhbmNrIHNhdGVsbGl0ZSBzYXcgbm8gc3VjaCBkaXN0b3J0aW9uLCBydWxpbmcgb3V0IGdpYW50IFBCSHMhJyxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ1JlYWwtV29ybGQgVG9vbDogRVNBXHUyMDE5cyBQbGFuY2sgU3BhY2UgT2JzZXJ2YXRvcnkgbWFwcGVkIHRoZSBDb3NtaWMgTWljcm93YXZlIEJhY2tncm91bmQgYWNyb3NzIHRoZSBlbnRpcmUgc2t5IHdpdGggdWx0cmEtaGlnaCBwcmVjaXNpb24uJyxcbiAgICBwb2ludHM6IFtcbiAgICAgIHsgbG9nTTogMzMuNiwgbG9nRjogMC4wIH0sXG4gICAgICB7IGxvZ006IDMzLjk1LCBsb2dGOiAtMS4wNSB9LFxuICAgICAgeyBsb2dNOiAzNC40LCBsb2dGOiAtMi4yIH0sXG4gICAgICB7IGxvZ006IDM1LjAsIGxvZ0Y6IC0zLjEgfSxcbiAgICAgIHsgbG9nTTogMzUuNiwgbG9nRjogLTMuNjUgfSxcbiAgICAgIHsgbG9nTTogMzYuMCwgbG9nRjogLTMuOSB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OU1RSQUlOVF9CWV9JRDogUmVjb3JkPENvbnN0cmFpbnRJZCwgQ29uc3RyYWludERlZj4gPSB7XG4gIGhhd2tpbmc6IENPTlNUUkFJTlRTWzBdLFxuICBtaWNyb2xlbnNpbmc6IENPTlNUUkFJTlRTWzFdLFxuICBjbWI6IENPTlNUUkFJTlRTWzJdLFxufTtcblxuLyoqXG4gKiBFdmFsdWF0ZSB0aGUgZXhjbHVzaW9uIGN1cnZlJ3MgbG93ZXIgbG9nRiBib3VuZCBhdCBhIGdpdmVuIGxvZ00uXG4gKiBSZXR1cm5zIG51bGwgaWYgbG9nTSBpcyBvdXRzaWRlIHRoZSBjb25zdHJhaW50J3MgbWFzcyBkb21haW4uXG4gKiBQb2ludHMgd2l0aCBsb2dGID49IHJldHVybmVkIGJvdW5kIGFyZSBydWxlZCBvdXQgYnkgdGhpcyBjb25zdHJhaW50LlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVDb25zdHJhaW50TG9nRihjb25zdHJhaW50OiBDb25zdHJhaW50RGVmLCBsb2dNOiBudW1iZXIpOiBudW1iZXIgfCBudWxsIHtcbiAgY29uc3QgcHRzOiBMb2dQb2ludFtdID0gY29uc3RyYWludC5wb2ludHM7XG4gIGlmIChwdHMubGVuZ3RoID09PSAwKSByZXR1cm4gbnVsbDtcbiAgaWYgKGxvZ00gPCBwdHNbMF0ubG9nTSB8fCBsb2dNID4gcHRzW3B0cy5sZW5ndGggLSAxXS5sb2dNKSByZXR1cm4gbnVsbDtcblxuICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICBjb25zdCBhID0gcHRzW2ldO1xuICAgIGNvbnN0IGIgPSBwdHNbaSArIDFdO1xuICAgIGlmIChsb2dNID49IGEubG9nTSAmJiBsb2dNIDw9IGIubG9nTSkge1xuICAgICAgY29uc3Qgc3BhbiA9IGIubG9nTSAtIGEubG9nTTtcbiAgICAgIGNvbnN0IHQgPSBzcGFuID4gMCA/IChsb2dNIC0gYS5sb2dNKSAvIHNwYW4gOiAwO1xuICAgICAgcmV0dXJuIGEubG9nRiArIHQgKiAoYi5sb2dGIC0gYS5sb2dGKTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHB0c1twdHMubGVuZ3RoIC0gMV0ubG9nRjtcbn1cblxuLyoqXG4gKiBSZXR1cm4gd2hpY2ggYWN0aXZlIGNvbnN0cmFpbnRzIHJ1bGUgb3V0IGEgY2FuZGlkYXRlIHBvaW50IChsb2dNLCBsb2dGKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldFJ1bGluZ0NvbnN0cmFpbnRzKFxuICBsb2dNOiBudW1iZXIsXG4gIGxvZ0Y6IG51bWJlcixcbiAgYWN0aXZlSWRzOiBTZXQ8Q29uc3RyYWludElkPixcbik6IENvbnN0cmFpbnRJZFtdIHtcbiAgY29uc3QgcnVsZWQ6IENvbnN0cmFpbnRJZFtdID0gW107XG4gIGZvciAoY29uc3QgYyBvZiBDT05TVFJBSU5UUykge1xuICAgIGlmICghYWN0aXZlSWRzLmhhcyhjLmlkKSkgY29udGludWU7XG4gICAgY29uc3QgYm91bmQgPSBldmFsdWF0ZUNvbnN0cmFpbnRMb2dGKGMsIGxvZ00pO1xuICAgIGlmIChib3VuZCAhPT0gbnVsbCAmJiBsb2dGID49IGJvdW5kKSB7XG4gICAgICBydWxlZC5wdXNoKGMuaWQpO1xuICAgIH1cbiAgfVxuICByZXR1cm4gcnVsZWQ7XG59XG5cbi8qKlxuICogQ2hlY2sgaWYgYSBwb2ludCBsaWVzIGluc2lkZSB0aGUgdGFyZ2V0IHZpYWJsZSBhc3Rlcm9pZC1tYXNzIHdpbmRvdyBmb3IgMTAwJSBEYXJrIE1hdHRlci5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGlzSW5WaWFibGVBc3Rlcm9pZFdpbmRvdyhsb2dNOiBudW1iZXIsIGxvZ0Y6IG51bWJlcik6IGJvb2xlYW4ge1xuICByZXR1cm4gKFxuICAgIGxvZ00gPj0gVklBQkxFX1dJTkRPVy5sb2dNTWluICYmXG4gICAgbG9nTSA8PSBWSUFCTEVfV0lORE9XLmxvZ01NYXggJiZcbiAgICBsb2dGID49IFZJQUJMRV9XSU5ET1cubG9nRk1pbkZvckZ1bGxETSAmJlxuICAgIGxvZ0YgPD0gTE9HX0ZfTUFYXG4gICk7XG59XG5cbi8qKlxuICogRm9ybWF0IDEwXnggY2xlYW5seSB3aXRoIHN1cGVyc2NyaXB0cyBmb3IgSy0xMiByZWFkYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFBvd2VyT2ZUZW4oZXhwOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCByb3VuZGVkID0gTWF0aC5yb3VuZChleHAgKiAxMCkgLyAxMDtcbiAgY29uc3Qgc3VwTWFwOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICAgICctJzogJ1x1MjA3QicsXG4gICAgJzAnOiAnXHUyMDcwJyxcbiAgICAnMSc6ICdcdTAwQjknLFxuICAgICcyJzogJ1x1MDBCMicsXG4gICAgJzMnOiAnXHUwMEIzJyxcbiAgICAnNCc6ICdcdTIwNzQnLFxuICAgICc1JzogJ1x1MjA3NScsXG4gICAgJzYnOiAnXHUyMDc2JyxcbiAgICAnNyc6ICdcdTIwNzcnLFxuICAgICc4JzogJ1x1MjA3OCcsXG4gICAgJzknOiAnXHUyMDc5JyxcbiAgICAnLic6ICdcdTAwQjcnLFxuICB9O1xuICBjb25zdCBzdHIgPSBOdW1iZXIuaXNJbnRlZ2VyKHJvdW5kZWQpID8gU3RyaW5nKHJvdW5kZWQpIDogcm91bmRlZC50b0ZpeGVkKDEpO1xuICBjb25zdCBzdXAgPSBzdHJcbiAgICAuc3BsaXQoJycpXG4gICAgLm1hcCgoY2gpID0+IHN1cE1hcFtjaF0gPz8gY2gpXG4gICAgLmpvaW4oJycpO1xuICByZXR1cm4gYDEwJHtzdXB9YDtcbn1cblxuLyoqXG4gKiBGb3JtYXQgZGFyayBtYXR0ZXIgZnJhY3Rpb24gZl9QQkggYXMgYSByZWFkYWJsZSBwZXJjZW50YWdlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0RGFya01hdHRlclBlcmNlbnQobG9nRjogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgcGN0ID0gTWF0aC5wb3coMTAsIGxvZ0YpICogMTAwO1xuICBpZiAocGN0ID49IDk5LjUpIHJldHVybiAnMTAwJSc7XG4gIGlmIChwY3QgPj0gMTApIHJldHVybiBgJHtwY3QudG9GaXhlZCgwKX0lYDtcbiAgaWYgKHBjdCA+PSAxKSByZXR1cm4gYCR7cGN0LnRvRml4ZWQoMSl9JWA7XG4gIGlmIChwY3QgPj0gMC4xKSByZXR1cm4gYCR7cGN0LnRvRml4ZWQoMil9JWA7XG4gIHJldHVybiBgJHtwY3QudG9GaXhlZCgzKX0lYDtcbn1cblxuLyoqXG4gKiBSZWxhdGFibGUgSy0xMiBtYXNzIGNvbXBhcmlzb24gZm9yIGFueSBsb2dNIGluIFsxNCwgMzZdLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZGVzY3JpYmVNYXNzQ29tcGFyaXNvbihsb2dNOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAobG9nTSA8IDE1LjQpIHJldHVybiAnTW91bnRhaW4gbWFzcyAobGlrZSBNdC4gRXZlcmVzdCknO1xuICBpZiAobG9nTSA8IDE3LjApIHJldHVybiAnU21hbGwgcm9ja3kgY29tZXQgLyBjaXR5IG1vdW50YWluJztcbiAgaWYgKGxvZ00gPCAxOS41KSByZXR1cm4gJ01pZC1zaXplZCBBc3Rlcm9pZCAobGlrZSBCZW5udVx1MjAxM0Vyb3MpJztcbiAgaWYgKGxvZ00gPCAyMS44KSByZXR1cm4gJ0xhcmdlIEFzdGVyb2lkIChsaWtlIFZlc3RhIC8gQ2VyZXMpJztcbiAgaWYgKGxvZ00gPCAyMy41KSByZXR1cm4gJ0R3YXJmLXBsYW5ldCBjb3JlIChDZXJlc1x1MjAxM1BsdXRvIHJhbmdlKSc7XG4gIGlmIChsb2dNIDwgMjYuNCkgcmV0dXJuICdNb29uLXNpemVkIG1hc3MnO1xuICBpZiAobG9nTSA8IDI4LjYpIHJldHVybiAnUGxhbmV0LXNpemVkIG1hc3MgKEVhcnRoXHUyMDEzU3VwZXItRWFydGgpJztcbiAgaWYgKGxvZ00gPCAzMC44KSByZXR1cm4gJ0dhcyBHaWFudCBtYXNzIChKdXBpdGVyIHJhbmdlKSc7XG4gIGlmIChsb2dNIDwgMzIuNSkgcmV0dXJuICdCcm93biBEd2FyZiBtYXNzJztcbiAgaWYgKGxvZ00gPCAzNC4wKSByZXR1cm4gJ1N0ZWxsYXIgbWFzcyAobGlrZSBvdXIgU3VuKSc7XG4gIHJldHVybiAnSGVhdnkgU3RlbGxhciBCbGFjayBIb2xlICgxMFx1MjAxMzEwMCBTdW5zKSc7XG59XG5cbi8qKlxuICogU2Nod2FyenNjaGlsZCByYWRpdXMgUl9zID0gMkdNL2NeMiBcdTIyNDggMS40ODVlLTI4ICogTSAoaW4gY20pLCBjb252ZXJ0ZWQgdG8gSy0xMiBmcmllbmRseSB1bml0cy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRlc2NyaWJlQmxhY2tIb2xlU2l6ZShsb2dNOiBudW1iZXIpOiBzdHJpbmcge1xuICAvLyBsb2cxMChSX3MgaW4gY20pID0gbG9nTSAtIDI3LjgyOFxuICBjb25zdCBsb2dSY20gPSBsb2dNIC0gMjcuODI4O1xuICBjb25zdCByQ20gPSBNYXRoLnBvdygxMCwgbG9nUmNtKTtcbiAgaWYgKGxvZ1JjbSA8IC0xMikgcmV0dXJuICdTbWFsbGVyIHRoYW4gYSBwcm90b24nO1xuICBpZiAobG9nUmNtIDwgLTgpIHJldHVybiAnU2l6ZSBvZiBhbiBhdG9taWMgbnVjbGV1cyc7XG4gIGlmIChsb2dSY20gPCAtNSkgcmV0dXJuICdTaXplIG9mIGEgc2luZ2xlIGF0b20nO1xuICBpZiAobG9nUmNtIDwgLTMpIHJldHVybiAnV2lkdGggb2YgYSB2aXJ1cyAvIGR1c3Qgc3BlY2snO1xuICBpZiAobG9nUmNtIDwgLTEpIHJldHVybiBgJHsockNtICogMTApLnRvRml4ZWQoMil9IG1tIChzYW5kIGdyYWluKWA7XG4gIGlmIChsb2dSY20gPCAyKSByZXR1cm4gYCR7ckNtLnRvRml4ZWQoMSl9IGNtIChtYXJibGUgdG8gYmVhY2ggYmFsbClgO1xuICBpZiAobG9nUmNtIDwgNSkgcmV0dXJuIGAkeyhyQ20gLyAxMDApLnRvRml4ZWQoMSl9IG0gKGhvdXNlIHRvIHN0YWRpdW0pYDtcbiAgcmV0dXJuIGAkeyhyQ20gLyAxMDAwMDApLnRvRml4ZWQoMSl9IGttIChjaXR5LXNpemVkKWA7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHbG9zc2FyeUVudHJ5LCBNaXNzaW9uU3RlcERlZiwgVHV0b3JpYWxTdGVwIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgYmFkZ2U6ICdTVEVQIDEgT0YgMyBcdTIwMjIgQlJJRUZJTkcnLFxuICAgIHRpdGxlOiAnV2VsY29tZSwgRGFyay1NYXR0ZXIgVGhlb3Jpc3QhJyxcbiAgICBib2R5OiAnTW9zdCBibGFjayBob2xlcyBmb3JtIHdoZW4gZ2lhbnQgc3RhcnMgZGllLiBCdXQgUHJpbW9yZGlhbCBCbGFjayBIb2xlcyAoUEJIcykgY291bGQgaGF2ZSBmb3JtZWQgaW4gdGhlIHZlcnkgZmlyc3Qgc2Vjb25kIGFmdGVyIHRoZSBCaWcgQmFuZ1x1MjAxNGZyb20gdWx0cmEtZGVuc2UgcmlwcGxlcyBpbiBlYXJseSBjb3NtaWMgcGxhc21hISBUaGV5IGNvdWxkIGJlIGFzIGxpZ2h0IGFzIGFuIGFzdGVyb2lkIG9yIGFzIGhlYXZ5IGFzIGEgc3Rhci4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ25vbmUnLFxuICB9LFxuICB7XG4gICAgYmFkZ2U6ICdTVEVQIDIgT0YgMyBcdTIwMjIgVEhFIFBMT1QnLFxuICAgIHRpdGxlOiAnSG93IHRvIFJlYWQgdGhlIEV4Y2x1c2lvbiBQbG90JyxcbiAgICBib2R5OiAnVGhlIGhvcml6b250YWwgYXhpcyBzaG93cyBCbGFjayBIb2xlIE1hc3Mgb24gYSBwb3dlcnMtb2YtdGVuIHNjYWxlIChlYWNoIHN0ZXAgaXMgMTBcdTAwRDcgaGVhdmllciwgZnJvbSBNb3VudCBFdmVyZXN0IHRvIHRoZSBTdW4pLiBUaGUgdmVydGljYWwgYXhpcyBzaG93cyBmX1BCSFx1MjAxNHdoYXQgcGVyY2VudCBvZiBhbGwgRGFyayBNYXR0ZXIgdGhvc2UgYmxhY2sgaG9sZXMgY291bGQgbWFrZSB1cC4gVGhlIHRvcCBsaW5lICgxMFx1MjA3MCA9IDEwMCUpIG1lYW5zIHRoZXkgZXhwbGFpbiBBTEwgRGFyayBNYXR0ZXIhJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdwbG90JyxcbiAgfSxcbiAge1xuICAgIGJhZGdlOiAnU1RFUCAzIE9GIDMgXHUyMDIyIFlPVVIgQVVESVQnLFxuICAgIHRpdGxlOiAnT3ZlcmxheSBSZWFsIERhdGEgdG8gRmluZCBXaGF0XHUyMDE5cyBMZWZ0JyxcbiAgICBib2R5OiAnVG9nZ2xlIHJlYWwgdGVsZXNjb3BlIGxpbWl0cyBvbiB0aGUgcmlnaHQgcGFuZWwgdG8gc2hhZGUgb3V0IGltcG9zc2libGUgYmxhY2sgaG9sZSBtYXNzZXMuIEFueXRoaW5nIHNoYWRlZCBpcyBSVUxFRCBPVVQgYnkgcmVhbCBvYnNlcnZhdGlvbnMuIFlvdXIgZ29hbDogaXNvbGF0ZSB0aGUgbmFycm93IHVuc2hhZGVkIGFzdGVyb2lkLW1hc3Mgd2luZG93IGFuZCBwbGFjZSBhIHByb2JlIGluc2lkZSBpdCEnLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ2NvbnN0cmFpbnRzJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBNSVNTSU9OX1NURVBTOiBNaXNzaW9uU3RlcERlZltdID0gW1xuICB7XG4gICAgc3RlcDogMSxcbiAgICB0aXRsZTogJ1J1bGUgT3V0IEV2YXBvcmF0aW5nIEJsYWNrIEhvbGVzJyxcbiAgICBpbnN0cnVjdGlvbjogJ0VuYWJsZSB0aGUgSGF3a2luZyBSYWRpYXRpb24gb3ZlcmxheSB0byBzaGFkZSBvdXQgdGlueSBibGFjayBob2xlcyAoPCAxMFx1MDBCOVx1MjA3NyBnKS4nLFxuICAgIHRvdWNoSW5zdHJ1Y3Rpb246ICdUYXAgSGF3a2luZyBSYWRpYXRpb24gYmVsb3cgdG8gcnVsZSBvdXQgdGlueSBibGFjayBob2xlcyAoPCAxMFx1MDBCOVx1MjA3NyBnKS4nLFxuICAgIHRhcmdldENvbnN0cmFpbnQ6ICdoYXdraW5nJyxcbiAgICBoaW50OiAnQ2xpY2sgdGhlIGNvcmFsIFwiSGF3a2luZyBSYWRpYXRpb25cIiBjYXJkIHRvIGFwcGx5IEZlcm1pL0lOVEVHUkFMIGdhbW1hLXJheSBsaW1pdHMuJyxcbiAgfSxcbiAge1xuICAgIHN0ZXA6IDIsXG4gICAgdGl0bGU6ICdSdWxlIE91dCBTdGFyLUJsaW5raW5nIEdpYW50cycsXG4gICAgaW5zdHJ1Y3Rpb246ICdFbmFibGUgTWljcm9sZW5zaW5nIFN1cnZleXMgdG8gc2hhZGUgb3V0IE1vb24tdG8tU3VuIG1hc3MgYmxhY2sgaG9sZXMgKDEwXHUwMEIyXHUwMEIzXHUyMDEzMTBcdTAwQjNcdTIwNzQgZykuJyxcbiAgICB0b3VjaEluc3RydWN0aW9uOiAnVGFwIE1pY3JvbGVuc2luZyBTdXJ2ZXlzIHRvIHJ1bGUgb3V0IE1vb24tdG8tU3VuIG1hc3NlcyAoMTBcdTAwQjJcdTAwQjNcdTIwMTMxMFx1MDBCM1x1MjA3NCBnKS4nLFxuICAgIHRhcmdldENvbnN0cmFpbnQ6ICdtaWNyb2xlbnNpbmcnLFxuICAgIGhpbnQ6ICdDbGljayB0aGUgY3lhbiBcIk1pY3JvbGVuc2luZyBTdXJ2ZXlzXCIgY2FyZCB0byBvdmVybGF5IFN1YmFydSBIU0MgJiBPR0xFIHN0YXItYmxpbmsgbGltaXRzLicsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAzLFxuICAgIHRpdGxlOiAnUnVsZSBPdXQgRWFybHktVW5pdmVyc2UgRGlzdG9ydGlvbnMnLFxuICAgIGluc3RydWN0aW9uOiAnRW5hYmxlIENNQiBEaXN0b3J0aW9ucyB0byBzaGFkZSBvdXQgc3VwZXItaGVhdnkgYmxhY2sgaG9sZXMgKD4gMTBcdTAwQjNcdTIwNzQgZykuJyxcbiAgICB0b3VjaEluc3RydWN0aW9uOiAnVGFwIENNQiBEaXN0b3J0aW9ucyB0byBydWxlIG91dCBnaWFudCBibGFjayBob2xlcyAoPiAxMFx1MDBCM1x1MjA3NCBnKS4nLFxuICAgIHRhcmdldENvbnN0cmFpbnQ6ICdjbWInLFxuICAgIGhpbnQ6ICdDbGljayB0aGUgYW1iZXIgXCJDTUIgRGlzdG9ydGlvbnNcIiBjYXJkIHRvIGFwcGx5IFBsYW5jayBzYXRlbGxpdGUgbGltaXRzLicsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiA0LFxuICAgIHRpdGxlOiAnUGlucG9pbnQgdGhlIFZpYWJsZSBXaW5kb3cnLFxuICAgIGluc3RydWN0aW9uOiAnQ2xpY2sgaW5zaWRlIHRoZSB1bnNoYWRlZCBlbWVyYWxkIEFzdGVyb2lkLU1hc3MgV2luZG93IG5lYXIgMTAwJSBEYXJrIE1hdHRlciwgdGhlbiBzdWJtaXQgeW91ciBhdWRpdC4nLFxuICAgIHRvdWNoSW5zdHJ1Y3Rpb246ICdUYXAgaW5zaWRlIHRoZSBnbG93aW5nIGVtZXJhbGQgQXN0ZXJvaWQtTWFzcyBXaW5kb3cgbmVhciAxMDAlIERNLCB0aGVuIHRhcCBTdWJtaXQuJyxcbiAgICBoaW50OiAnTG9vayBiZXR3ZWVuIDEwXHUwMEI5XHUyMDc3IGcgYW5kIDEwXHUwMEIyXHUwMEIzIGcgbmVhciB0aGUgdG9wIGxpbmUgKGZfUEJIID0gMTAwJSlcdTIwMTR0aGF0XHUyMDE5cyB0aGUgb3BlbiBhc3Rlcm9pZC1tYXNzIHdpbmRvdyEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEdsb3NzYXJ5RW50cnlbXSA9IFtcbiAge1xuICAgIHRlcm06ICdQcmltb3JkaWFsIEJsYWNrIEhvbGUgKFBCSCknLFxuICAgIGNhdGVnb3J5OiAnQ29yZSBDb25jZXB0JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBoeXBvdGhldGljYWwgYmxhY2sgaG9sZSBmb3JtZWQgaW4gdGhlIGZpcnN0IGZyYWN0aW9uIG9mIGEgc2Vjb25kIGFmdGVyIHRoZSBCaWcgQmFuZ1x1MjAxNGJlZm9yZSBhbnkgc3RhcnMgZXhpc3RlZFx1MjAxNHdoZW4gZXh0cmEtZGVuc2UgcG9ja2V0cyBvZiBob3QgcGxhc21hIGNvbGxhcHNlZCB1bmRlciB0aGVpciBvd24gZ3Jhdml0eS4nLFxuICAgIGZ1bkZhY3Q6ICdVbmxpa2Ugc3Rhci1ib3JuIGJsYWNrIGhvbGVzLCBQQkhzIGNhbiBiZSBhcyBsaWdodCBhcyBhIG1vdW50YWluIG9yIGFuIGFzdGVyb2lkIScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRGFyayBNYXR0ZXInLFxuICAgIGNhdGVnb3J5OiAnQ29yZSBDb25jZXB0JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnSW52aXNpYmxlIG1hdHRlciB0aGF0IG1ha2VzIHVwIGFib3V0IDg1JSBvZiBhbGwgbWF0dGVyIGluIHRoZSB1bml2ZXJzZS4gV2UgY2FuXHUyMDE5dCBzZWUgaXQgd2l0aCBsaWdodCwgYnV0IHdlIGtub3cgaXRcdTIwMTlzIHRoZXJlIGJlY2F1c2UgaXRzIGdyYXZpdHkgaG9sZHMgZ2FsYXhpZXMgdG9nZXRoZXIuJyxcbiAgICBmdW5GYWN0OiAnU2NpZW50aXN0cyBzdGlsbCBkb25cdTIwMTl0IGtub3cgaWYgRGFyayBNYXR0ZXIgaXMgbWFkZSBvZiB0aW55IG5ldyBwYXJ0aWNsZXMsIFBCSHMsIG9yIHNvbWV0aGluZyBlbHNlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRGFyayBNYXR0ZXIgRnJhY3Rpb24gKGZfUEJIKScsXG4gICAgY2F0ZWdvcnk6ICdQbG90IFJlYWRpbmcnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgZnJhY3Rpb24gb2YgdGhlIHVuaXZlcnNlXHUyMDE5cyB0b3RhbCBEYXJrIE1hdHRlciB0aGF0IGNvdWxkIGJlIG1hZGUgb2YgUHJpbW9yZGlhbCBCbGFjayBIb2xlcy4gZl9QQkggPSAxIG1lYW5zIDEwMCUgb2YgRGFyayBNYXR0ZXI7IDAuMDEgbWVhbnMganVzdCAxJS4nLFxuICAgIGZ1bkZhY3Q6ICdUbyBzb2x2ZSB0aGUgRGFyayBNYXR0ZXIgbXlzdGVyeSBjb21wbGV0ZWx5LCBhIG1hc3Mgd2luZG93IG5lZWRzIHRvIHN0YXkgb3BlbiBhbGwgdGhlIHdheSB1cCB0byBmX1BCSCA9IDEhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdFeGNsdXNpb24gUGxvdCcsXG4gICAgY2F0ZWdvcnk6ICdQbG90IFJlYWRpbmcnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHNjaWVudGlmaWMgbWFwIHdoZXJlIHNoYWRlZCByZWdpb25zIHNob3cgaHlwb3RoZXNlcyB0aGF0IHJlYWwgdGVsZXNjb3BlIG1lYXN1cmVtZW50cyBoYXZlIGFscmVhZHkgcHJvdmVuIGltcG9zc2libGUsIGxlYXZpbmcgd2hpdGUvdW5zaGFkZWQgcmVnaW9ucyBzdGlsbCB3b3J0aCBpbnZlc3RpZ2F0aW5nLicsXG4gICAgZnVuRmFjdDogJ1BoeXNpY2lzdHMgdXNlIGV4Y2x1c2lvbiBwbG90cyBldmVyeSBkYXkgdG8gbmFycm93IGRvd24gd2hlcmUgbmV3IGRpc2NvdmVyaWVzIGNvdWxkIGJlIGhpZGluZy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0xvZ2FyaXRobWljIFNjYWxlICgxMFx1MDBCOVx1MjA3NCB0byAxMFx1MDBCM1x1MjA3NiknLFxuICAgIGNhdGVnb3J5OiAnUGxvdCBSZWFkaW5nJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBjb21wcmVzc2VkIG51bWJlciBsaW5lIHdoZXJlIGV2ZXJ5IHN0ZXAgbXVsdGlwbGllcyBieSAxMCBpbnN0ZWFkIG9mIGFkZGluZyAxLiBUaGF0IGxldHMgdXMgY29tcGFyZSBhIG1vdW50YWluICgxMFx1MDBCOVx1MjA3NSBnKSBhbmQgdGhlIFN1biAoMTBcdTAwQjNcdTAwQjMgZykgb24gdGhlIGV4YWN0IHNhbWUgY2hhcnQhJyxcbiAgICBmdW5GYWN0OiAnTW92aW5nIGp1c3QgMyB0aWNrcyByaWdodCBtZWFucyAxLDAwMCB0aW1lcyBtb3JlIG1hc3MhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdIYXdraW5nIFJhZGlhdGlvbicsXG4gICAgY2F0ZWdvcnk6ICdUZWxlc2NvcGUgU3VydmV5JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnUXVhbnR1bSBlbmVyZ3kgdGhhdCBzbG93bHkgbGVha3Mgb3V0IG9mIGJsYWNrIGhvbGVzLiBTbWFsbGVyIGJsYWNrIGhvbGVzIGxlYWsgZmFzdGVyIGFuZCBob3R0ZXJcdTIwMTRlbWl0dGluZyBnYW1tYSByYXlzIHVudGlsIHRoZXkgY29tcGxldGVseSBldmFwb3JhdGUuJyxcbiAgICBmdW5GYWN0OiAnQSAxMFx1MDBCOVx1MjA3NSBnIGJsYWNrIGhvbGUgd291bGQgZmluaXNoIGV2YXBvcmF0aW5nIHJpZ2h0IGFyb3VuZCB0aGUgY3VycmVudCBhZ2Ugb2YgdGhlIHVuaXZlcnNlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnR3Jhdml0YXRpb25hbCBNaWNyb2xlbnNpbmcnLFxuICAgIGNhdGVnb3J5OiAnVGVsZXNjb3BlIFN1cnZleScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgbWFnbmlmeWluZy1nbGFzcyBlZmZlY3QgY2F1c2VkIGJ5IGdyYXZpdHk6IGlmIGFuIGludmlzaWJsZSBibGFjayBob2xlIHBhc3NlcyBpbiBmcm9udCBvZiBhIGRpc3RhbnQgc3RhciwgaXQgYmVuZHMgdGhlIHN0YXJsaWdodCBhbmQgbWFrZXMgdGhlIHN0YXIgYnJpZWZseSBsb29rIGJyaWdodGVyLicsXG4gICAgZnVuRmFjdDogJ1RlbGVzY29wZXMgbGlrZSBTdWJhcnUgSFNDIHRha2UgcmFwaWQtZmlyZSBwaG90b3Mgb2YgbWlsbGlvbnMgb2Ygc3RhcnMgaW4gQW5kcm9tZWRhIGxvb2tpbmcgZm9yIHRoZXNlIGJyaWVmIGJsaW5rcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0Nvc21pYyBNaWNyb3dhdmUgQmFja2dyb3VuZCAoQ01CKScsXG4gICAgY2F0ZWdvcnk6ICdUZWxlc2NvcGUgU3VydmV5JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIG9sZGVzdCBsaWdodCBpbiB0aGUgdW5pdmVyc2VcdTIwMTRhIGZhaW50LCB1bHRyYS11bmlmb3JtIG1pY3Jvd2F2ZSBnbG93IGxlZnQgb3ZlciBmcm9tIHdoZW4gdGhlIHVuaXZlcnNlIHdhcyBqdXN0IDM4MCwwMDAgeWVhcnMgb2xkLicsXG4gICAgZnVuRmFjdDogJ0hlYXZ5IFBCSHMgcHVsbGluZyBpbiBlYXJseSBnYXMgd291bGQgbGVhdmUgdGVsbHRhbGUgaGVhdCBzY2FycyBpbiB0aGUgQ01CIHRoYXQgdGhlIFBsYW5jayBzYXRlbGxpdGUgZGlkblx1MjAxOXQgZmluZC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1NjaHdhcnpzY2hpbGQgUmFkaXVzJyxcbiAgICBjYXRlZ29yeTogJ0NvcmUgQ29uY2VwdCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1RoZSBwaHlzaWNhbCBzaXplIChyYWRpdXMpIG9mIGEgYmxhY2sgaG9sZVx1MjAxOXMgZXZlbnQgaG9yaXpvblx1MjAxNHRoZSBib3VuZGFyeSBiZXlvbmQgd2hpY2ggZXZlbiBsaWdodCBjYW5ub3QgZXNjYXBlLicsXG4gICAgZnVuRmFjdDogJ0FuIGFzdGVyb2lkLW1hc3MgUEJIICgxMFx1MDBCMlx1MjA3MCBnKSBoYXMgYSBTY2h3YXJ6c2NoaWxkIHJhZGl1cyBzbWFsbGVyIHRoYW4gYSBzaW5nbGUgaHlkcm9nZW4gYXRvbSEnLFxuICB9LFxuXTtcbiIsICJpbXBvcnQge1xuICBDT05TVFJBSU5UUyxcbiAgTE9HX0ZfTUFYLFxuICBMT0dfRl9NSU4sXG4gIExPR19NX01BWCxcbiAgTE9HX01fTUlOLFxuICBNQVNTX0FOQ0hPUlMsXG4gIFZJQUJMRV9XSU5ET1csXG4gIGRlc2NyaWJlTWFzc0NvbXBhcmlzb24sXG4gIGZvcm1hdERhcmtNYXR0ZXJQZXJjZW50LFxuICBmb3JtYXRQb3dlck9mVGVuLFxuICBnZXRSdWxpbmdDb25zdHJhaW50cyxcbiAgaXNJblZpYWJsZUFzdGVyb2lkV2luZG93LFxufSBmcm9tICcuL2RhdGEvY29uc3RyYWludHMnO1xuaW1wb3J0IHR5cGUgeyBDb25zdHJhaW50SWQsIFByb2JlUG9pbnQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBQbG90UmVjdCB7XG4gIGxlZnQ6IG51bWJlcjtcbiAgdG9wOiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICByaWdodDogbnVtYmVyO1xuICBib3R0b206IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJTdGF0ZSB7XG4gIHRpbWU6IG51bWJlcjtcbiAgYWN0aXZlQ29uc3RyYWludHM6IFNldDxDb25zdHJhaW50SWQ+O1xuICByZXZlYWxQcm9ncmVzczogUmVjb3JkPENvbnN0cmFpbnRJZCwgbnVtYmVyPjtcbiAgaG92ZXJMb2c6IHsgbG9nTTogbnVtYmVyOyBsb2dGOiBudW1iZXIgfSB8IG51bGw7XG4gIHByb2JlOiBQcm9iZVBvaW50IHwgbnVsbDtcbiAgaGlnaGxpZ2h0V2luZG93OiBib29sZWFuO1xuICBpc1RpdGxlU2NyZWVuOiBib29sZWFuO1xuICBpc0NvYXJzZVBvaW50ZXI6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBTdGFyUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgRXhjbHVzaW9uUGxvdFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSByZWFkb25seSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gODAwO1xuICBwcml2YXRlIGhlaWdodCA9IDUwMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHBsb3RSZWN0OiBQbG90UmVjdCA9IHsgbGVmdDogNzIsIHRvcDogNDQsIHdpZHRoOiA2ODAsIGhlaWdodDogMzgwLCByaWdodDogNzUyLCBib3R0b206IDQyNCB9O1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXJzOiBTdGFyUGFydGljbGVbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY29udGV4dDtcblxuICAgIC8vIFN1YnRsZSBhbWJpZW50IHN0YXIgcGFydGljbGVzIGZvciBjb3NtaWMgb2JzZXJ2YXRvcnkgZmVlbFxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogKChpICogNzMuMTMpICUgMTAwKSAvIDEwMCxcbiAgICAgICAgeTogKChpICogNDEuNzcgKyAxNykgJSAxMDApIC8gMTAwLFxuICAgICAgICByOiAwLjcgKyAoaSAlIDMpICogMC40NSxcbiAgICAgICAgcGhhc2U6IGkgKiAxLjE3LFxuICAgICAgICBzcGVlZDogMC42ICsgKGkgJSA0KSAqIDAuMjUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBpbWcuc3JjID0gJ2Fzc2V0cy9iZ19vYnNlcnZhdG9yeS5wbmcnO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnSW1hZ2UgPSBpbWc7XG4gICAgICB0aGlzLmJnTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDI2MCwgTWF0aC5mbG9vcihyZWN0LndpZHRoKSk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDIwMCwgTWF0aC5mbG9vcihyZWN0LmhlaWdodCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IHc7XG4gICAgdGhpcy5oZWlnaHQgPSBoO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih3ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IoaCAqIHRoaXMuZHByKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgNTIwIHx8IGggPCAzNDA7XG4gICAgY29uc3QgcGFkTGVmdCA9IGNvbXBhY3QgPyA1NCA6IDc0O1xuICAgIGNvbnN0IHBhZFJpZ2h0ID0gY29tcGFjdCA/IDE2IDogMjY7XG4gICAgY29uc3QgcGFkVG9wID0gY29tcGFjdCA/IDQ0IDogNTY7XG4gICAgY29uc3QgcGFkQm90dG9tID0gY29tcGFjdCA/IDUwIDogNjI7XG5cbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDEyMCwgdyAtIHBhZExlZnQgLSBwYWRSaWdodCk7XG4gICAgY29uc3QgcGxvdEggPSBNYXRoLm1heCgxMDAsIGggLSBwYWRUb3AgLSBwYWRCb3R0b20pO1xuICAgIHRoaXMucGxvdFJlY3QgPSB7XG4gICAgICBsZWZ0OiBwYWRMZWZ0LFxuICAgICAgdG9wOiBwYWRUb3AsXG4gICAgICB3aWR0aDogcGxvdFcsXG4gICAgICBoZWlnaHQ6IHBsb3RILFxuICAgICAgcmlnaHQ6IHBhZExlZnQgKyBwbG90VyxcbiAgICAgIGJvdHRvbTogcGFkVG9wICsgcGxvdEgsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQbG90UmVjdCgpOiBQbG90UmVjdCB7XG4gICAgcmV0dXJuIHRoaXMucGxvdFJlY3Q7XG4gIH1cblxuICBwdWJsaWMgbG9nVG9TY3JlZW4obG9nTTogbnVtYmVyLCBsb2dGOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHsgbGVmdCwgdG9wLCB3aWR0aCwgaGVpZ2h0IH0gPSB0aGlzLnBsb3RSZWN0O1xuICAgIGNvbnN0IG54ID0gKGxvZ00gLSBMT0dfTV9NSU4pIC8gKExPR19NX01BWCAtIExPR19NX01JTik7XG4gICAgY29uc3QgbnkgPSAoTE9HX0ZfTUFYIC0gbG9nRikgLyAoTE9HX0ZfTUFYIC0gTE9HX0ZfTUlOKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogbGVmdCArIG54ICogd2lkdGgsXG4gICAgICB5OiB0b3AgKyBueSAqIGhlaWdodCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHNjcmVlblRvTG9nKHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiB7IGxvZ006IG51bWJlcjsgbG9nRjogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBjb25zdCB7IGxlZnQsIHRvcCwgd2lkdGgsIGhlaWdodCwgcmlnaHQsIGJvdHRvbSB9ID0gdGhpcy5wbG90UmVjdDtcbiAgICBpZiAocHggPCBsZWZ0IHx8IHB4ID4gcmlnaHQgfHwgcHkgPCB0b3AgfHwgcHkgPiBib3R0b20pIHJldHVybiBudWxsO1xuICAgIGNvbnN0IG54ID0gKHB4IC0gbGVmdCkgLyB3aWR0aDtcbiAgICBjb25zdCBueSA9IChweSAtIHRvcCkgLyBoZWlnaHQ7XG4gICAgY29uc3QgbG9nTSA9IExPR19NX01JTiArIG54ICogKExPR19NX01BWCAtIExPR19NX01JTik7XG4gICAgY29uc3QgbG9nRiA9IExPR19GX01BWCAtIG55ICogKExPR19GX01BWCAtIExPR19GX01JTik7XG4gICAgcmV0dXJuIHtcbiAgICAgIGxvZ006IE1hdGgubWF4KExPR19NX01JTiwgTWF0aC5taW4oTE9HX01fTUFYLCBsb2dNKSksXG4gICAgICBsb2dGOiBNYXRoLm1heChMT0dfRl9NSU4sIE1hdGgubWluKExPR19GX01BWCwgbG9nRikpLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG5cbiAgICB0aGlzLmRyYXdCYWNrZHJvcChjdHgsIHN0YXRlLnRpbWUpO1xuICAgIHRoaXMuZHJhd1Bsb3RGcmFtZUFuZEdyaWQoY3R4LCBzdGF0ZSk7XG4gICAgdGhpcy5kcmF3RXhjbHVzaW9uQ3VydmVzKGN0eCwgc3RhdGUpO1xuXG4gICAgaWYgKHN0YXRlLmhpZ2hsaWdodFdpbmRvdyB8fCBzdGF0ZS5pc1RpdGxlU2NyZWVuKSB7XG4gICAgICB0aGlzLmRyYXdWaWFibGVXaW5kb3dIaWdobGlnaHQoY3R4LCBzdGF0ZS50aW1lLCBzdGF0ZS5pc1RpdGxlU2NyZWVuKTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdTY2FsZUFuY2hvcnMoY3R4KTtcblxuICAgIGlmICghc3RhdGUuaXNUaXRsZVNjcmVlbiAmJiBzdGF0ZS5wcm9iZSkge1xuICAgICAgdGhpcy5kcmF3UHJvYmVNYXJrZXIoY3R4LCBzdGF0ZS5wcm9iZSwgc3RhdGUudGltZSk7XG4gICAgfVxuXG4gICAgaWYgKCFzdGF0ZS5pc1RpdGxlU2NyZWVuICYmIHN0YXRlLmhvdmVyTG9nKSB7XG4gICAgICB0aGlzLmRyYXdDcm9zc2hhaXIoY3R4LCBzdGF0ZS5ob3ZlckxvZy5sb2dNLCBzdGF0ZS5ob3ZlckxvZy5sb2dGLCBzdGF0ZS5hY3RpdmVDb25zdHJhaW50cyk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhY2tkcm9wKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyBEZWVwIGRhcmstaW5kaWdvIGJhc2VcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMDcwYjFjJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJyMwYjEyMmInKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzA4MGQyMicpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBvYnNlcnZhdG9yeSBjb3NtaWMgYmFja2Ryb3AgaW1hZ2UgYmxlbmRlZCBzb2Z0bHlcbiAgICBpZiAodGhpcy5iZ0xvYWRlZCAmJiB0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI4O1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltYWdlLndpZHRoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdBc3BlY3QgPSB3IC8gaDtcbiAgICAgIGxldCBkcmF3VyA9IHc7XG4gICAgICBsZXQgZHJhd0ggPSBoO1xuICAgICAgbGV0IGRyYXdYID0gMDtcbiAgICAgIGxldCBkcmF3WSA9IDA7XG4gICAgICBpZiAodmlld0FzcGVjdCA+IGltZ0FzcGVjdCkge1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdBc3BlY3Q7XG4gICAgICAgIGRyYXdZID0gKGggLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3VyA9IGggKiBpbWdBc3BlY3Q7XG4gICAgICAgIGRyYXdYID0gKHcgLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWFnZSwgZHJhd1gsIGRyYXdZLCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgdHdpbmtsaW5nIHN0YXJzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RhcnMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMC4xNiArIDAuMjIgKiAoMC41ICsgMC41ICogTWF0aC5zaW4odGltZSAqIHMuc3BlZWQgKyBzLnBoYXNlKSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMTg2LCAyMjQsIDI1NSwgJHthbHBoYS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzLnggKiB3LCBzLnkgKiBoLCBzLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGxvdEZyYW1lQW5kR3JpZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgX3N0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHsgbGVmdCwgdG9wLCB3aWR0aCwgaGVpZ2h0LCByaWdodCwgYm90dG9tIH0gPSB0aGlzLnBsb3RSZWN0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNTIwIHx8IHRoaXMuaGVpZ2h0IDwgMzQwO1xuXG4gICAgLy8gUGxvdCBpbnRlcmlvciBkYXJrIHBsYXRlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDgsIDE0LCAzNCwgMC44NCknO1xuICAgIGN0eC5maWxsUmVjdChsZWZ0LCB0b3AsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gVmVydGljYWwgZ3JpZGxpbmVzIChldmVyeSAyIGRlY2FkZXMsIG9yIGV2ZXJ5IDQgb24gdmVyeSBuYXJyb3cgc2NyZWVucylcbiAgICBjb25zdCB4U3RlcCA9IHRoaXMud2lkdGggPCA0NjAgPyA0IDogMjtcbiAgICBjdHguZm9udCA9IGAke2NvbXBhY3QgPyAxMCA6IDEyfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcblxuICAgIGZvciAobGV0IG0gPSBMT0dfTV9NSU47IG0gPD0gTE9HX01fTUFYOyBtICs9IDEpIHtcbiAgICAgIGNvbnN0IHsgeCB9ID0gdGhpcy5sb2dUb1NjcmVlbihtLCBMT0dfRl9NSU4pO1xuICAgICAgY29uc3QgaXNNYWpvciA9IChtIC0gTE9HX01fTUlOKSAlIHhTdGVwID09PSAwO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNNYWpvciA/ICdyZ2JhKDk5LCAxMzIsIDIyMCwgMC4yMiknIDogJ3JnYmEoOTksIDEzMiwgMjIwLCAwLjA4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNNYWpvciA/IDEgOiAwLjc1O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCB0b3ApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBib3R0b20pO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAoaXNNYWpvcikge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM5ZGI0ZTYnO1xuICAgICAgICB0aGlzLmRyYXdQb3dlck9mVGVuKGN0eCwgbSwgeCwgYm90dG9tICsgNywgY29tcGFjdCA/IDEwIDogMTIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEhvcml6b250YWwgZ3JpZGxpbmVzIChldmVyeSBkZWNhZGUgb2YgZl9QQkg6IDEwXi00IC4uIDEwXjApXG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGNvbnN0IHlMYWJlbHM6IFJlY29yZDxudW1iZXIsIHN0cmluZz4gPSB7XG4gICAgICAwOiAnMTAwJScsXG4gICAgICBbLTFdOiAnMTAlJyxcbiAgICAgIFstMl06ICcxJScsXG4gICAgICBbLTNdOiAnMC4xJScsXG4gICAgICBbLTRdOiAnMC4wMSUnLFxuICAgIH07XG5cbiAgICBmb3IgKGxldCBmID0gTE9HX0ZfTUlOOyBmIDw9IExPR19GX01BWDsgZiArPSAxKSB7XG4gICAgICBjb25zdCB7IHkgfSA9IHRoaXMubG9nVG9TY3JlZW4oTE9HX01fTUlOLCBmKTtcbiAgICAgIGNvbnN0IGlzVG9wID0gZiA9PT0gMDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzVG9wID8gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjU1KScgOiAncmdiYSg5OSwgMTMyLCAyMjAsIDAuMjIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc1RvcCA/IDEuNSA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGxlZnQsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhyaWdodCwgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc1RvcCA/ICcjNmVlN2I3JyA6ICcjOWRiNGU2JztcbiAgICAgIGN0eC5maWxsVGV4dCh5TGFiZWxzW2ZdID8/IGAxMF4ke2Z9YCwgbGVmdCAtIDgsIHkpO1xuICAgIH1cblxuICAgIC8vIFBsb3Qgb3V0ZXIgYm9yZGVyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTMwLCAxNjUsIDI1NSwgMC40OCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZVJlY3QobGVmdCwgdG9wLCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIFgtYXhpcyB0aXRsZVxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2NmZTBmZic7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDExIDogMTN9cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdib3R0b20nO1xuICAgIGN0eC5maWxsVGV4dCgnUHJpbW9yZGlhbCBCbGFjayBIb2xlIE1hc3MgKGdyYW1zKScsIGxlZnQgKyB3aWR0aCAqIDAuNSwgdGhpcy5oZWlnaHQgLSAoY29tcGFjdCA/IDYgOiAxMCkpO1xuXG4gICAgLy8gWS1heGlzIHRpdGxlIChyb3RhdGVkKVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjb21wYWN0ID8gMTMgOiAxOCwgdG9wICsgaGVpZ2h0ICogMC41KTtcbiAgICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyNjZmUwZmYnO1xuICAgIGN0eC5maWxsVGV4dChjb21wYWN0ID8gJ0RhcmsgTWF0dGVyIGZfUEJIJyA6ICdEYXJrIE1hdHRlciBGcmFjdGlvbiAoZl9QQkgpJywgMCwgMCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFRvcCAxMDAlIERNIHJlZmVyZW5jZSBjYXB0aW9uIHBvc2l0aW9uZWQgY2xlYW5seSBhYm92ZSB0aGUgc2NhbGUgYW5jaG9ycyByb3dcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAgOiAxMX1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM2ZWU3YjcnO1xuICAgIGN0eC5maWxsVGV4dCgnVG9wIExpbmU6IGZfUEJIID0gMSAoMTAwJSBvZiBEYXJrIE1hdHRlciknLCByaWdodCwgdG9wIC0gKGNvbXBhY3QgPyAyMiA6IDI3KSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdFeGNsdXNpb25DdXJ2ZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHsgbGVmdCwgdG9wLCB3aWR0aCwgaGVpZ2h0IH0gPSB0aGlzLnBsb3RSZWN0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNTIwIHx8IHRoaXMuaGVpZ2h0IDwgMzQwO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJlY3QobGVmdCwgdG9wLCB3aWR0aCwgaGVpZ2h0KTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIENPTlNUUkFJTlRTKSB7XG4gICAgICBjb25zdCBwcm9ncmVzcyA9IHN0YXRlLmlzVGl0bGVTY3JlZW4gPyAwLjg1IDogc3RhdGUucmV2ZWFsUHJvZ3Jlc3NbYy5pZF07XG4gICAgICBpZiAocHJvZ3Jlc3MgPD0gMC4wMSkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHB0cyA9IGMucG9pbnRzLm1hcCgocCkgPT4ge1xuICAgICAgICBjb25zdCBzcCA9IHRoaXMubG9nVG9TY3JlZW4ocC5sb2dNLCBwLmxvZ0YpO1xuICAgICAgICAvLyBBbmltYXRlIGRyb3BwaW5nIGRvd24gZnJvbSB0b3AgZWRnZSAobG9nRiA9IDApXG4gICAgICAgIGNvbnN0IGFuaW1hdGVkWSA9IHRvcCArIChzcC55IC0gdG9wKSAqIHByb2dyZXNzO1xuICAgICAgICByZXR1cm4geyB4OiBzcC54LCB5OiBhbmltYXRlZFkgfTtcbiAgICAgIH0pO1xuXG4gICAgICBpZiAocHRzLmxlbmd0aCA8IDIpIGNvbnRpbnVlO1xuXG4gICAgICAvLyBCdWlsZCBjbG9zZWQgcG9seWdvbiB1cCB0byB0b3AgZWRnZSAoZl9QQkggPSAxKVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwdHNbMF0ueCwgdG9wKTtcbiAgICAgIGZvciAoY29uc3QgcHQgb2YgcHRzKSB7XG4gICAgICAgIGN0eC5saW5lVG8ocHQueCwgcHQueSk7XG4gICAgICB9XG4gICAgICBjdHgubGluZVRvKHB0c1twdHMubGVuZ3RoIC0gMV0ueCwgdG9wKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgICAgLy8gVHJhbnNsdWNlbnQgZmlsbFxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHN0YXRlLmlzVGl0bGVTY3JlZW4gPyAwLjU1IDogcHJvZ3Jlc3M7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYy5maWxsUmdiYTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIENyaXNwIGRpYWdvbmFsIGhhdGNoaW5nIGluc2lkZSB0aGUgZXhjbHVkZWQgcG9seWdvblxuICAgICAgY3R4LmNsaXAoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGMuaGF0Y2hSZ2JhO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjb25zdCBtaW5YID0gcHRzWzBdLng7XG4gICAgICBjb25zdCBtYXhYID0gcHRzW3B0cy5sZW5ndGggLSAxXS54O1xuICAgICAgY29uc3Qgc3BhY2luZyA9IGNvbXBhY3QgPyAxMiA6IDE0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgeCA9IG1pblggLSBoZWlnaHQ7IHggPCBtYXhYICsgaGVpZ2h0OyB4ICs9IHNwYWNpbmcpIHtcbiAgICAgICAgY3R4Lm1vdmVUbyh4LCB0b3ApO1xuICAgICAgICBjdHgubGluZVRvKHggKyBoZWlnaHQsIHRvcCArIGhlaWdodCk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBHbG93aW5nIGJvdW5kYXJ5IGN1cnZlIHN0cm9rZVxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHN0YXRlLmlzVGl0bGVTY3JlZW4gPyAwLjcyIDogcHJvZ3Jlc3M7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjLmNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGNvbXBhY3QgPyAyIDogMi42O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gYy5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHB0c1swXS54LCBwdHNbMF0ueSk7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8IHB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjdHgubGluZVRvKHB0c1tpXS54LCBwdHNbaV0ueSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBDbGVhbiBsYWJlbCBpbnNpZGUgdGhlIHNoYWRlZCByZWdpb24gd2hlbiBmdWxseSByZXZlYWxlZCAoY2xhbXBlZCBzbyBpdCBuZXZlciBjbGlwcylcbiAgICAgIGlmIChwcm9ncmVzcyA+IDAuNjUgJiYgIXN0YXRlLmlzVGl0bGVTY3JlZW4pIHtcbiAgICAgICAgY29uc3QgbWlkUHQgPSBwdHNbTWF0aC5mbG9vcihwdHMubGVuZ3RoICogMC40NSldO1xuICAgICAgICBjb25zdCByYXdMYWJlbFggPVxuICAgICAgICAgIGMuaWQgPT09ICdoYXdraW5nJ1xuICAgICAgICAgICAgPyAocHRzWzBdLnggKyBwdHNbcHRzLmxlbmd0aCAtIDFdLngpICogMC40OFxuICAgICAgICAgICAgOiBjLmlkID09PSAnY21iJ1xuICAgICAgICAgICAgICA/IChwdHNbMF0ueCArIHB0c1twdHMubGVuZ3RoIC0gMV0ueCkgKiAwLjUyXG4gICAgICAgICAgICAgIDogbWlkUHQueDtcbiAgICAgICAgY29uc3QgbGFiZWxZID0gdG9wICsgTWF0aC5taW4oaGVpZ2h0ICogMC4zNCwgTWF0aC5tYXgoMjYsIChtaWRQdC55IC0gdG9wKSAqIDAuNDUpKTtcblxuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1pbigxLCAocHJvZ3Jlc3MgLSAwLjUpICogMik7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDExLjV9cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG5cbiAgICAgICAgY29uc3QgYmFkZ2VMYWJlbHM6IFJlY29yZDxDb25zdHJhaW50SWQsIHN0cmluZz4gPSB7XG4gICAgICAgICAgaGF3a2luZzogJ0hBV0tJTkcnLFxuICAgICAgICAgIG1pY3JvbGVuc2luZzogJ01JQ1JPTEVOU0lORycsXG4gICAgICAgICAgY21iOiAnQ01CIChQTEFOQ0spJyxcbiAgICAgICAgfTtcbiAgICAgICAgY29uc3QgdGV4dCA9IGJhZGdlTGFiZWxzW2MuaWRdO1xuICAgICAgICBjb25zdCBtZXRyaWNzID0gY3R4Lm1lYXN1cmVUZXh0KHRleHQpO1xuICAgICAgICBjb25zdCBwYWRYID0gNztcbiAgICAgICAgY29uc3QgYm94VyA9IG1ldHJpY3Mud2lkdGggKyBwYWRYICogMjtcbiAgICAgICAgY29uc3QgYm94SCA9IGNvbXBhY3QgPyAxOCA6IDIyO1xuICAgICAgICBjb25zdCBsYWJlbFggPSBNYXRoLm1heChsZWZ0ICsgYm94VyAvIDIgKyA2LCBNYXRoLm1pbihsZWZ0ICsgd2lkdGggLSBib3hXIC8gMiAtIDYsIHJhd0xhYmVsWCkpO1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3LCAxMSwgMjgsIDAuODYpJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYy5jb2xvcjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgbGFiZWxYIC0gYm94VyAvIDIsIGxhYmVsWSAtIGJveEggLyAyLCBib3hXLCBib3hILCA1KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgICAgIGN0eC5maWxsVGV4dCh0ZXh0LCBsYWJlbFgsIGxhYmVsWSArIDAuNSk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1ZpYWJsZVdpbmRvd0hpZ2hsaWdodChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGltZTogbnVtYmVyLCBzdWJ0bGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB7IHRvcCwgaGVpZ2h0IH0gPSB0aGlzLnBsb3RSZWN0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNTIwIHx8IHRoaXMuaGVpZ2h0IDwgMzQwO1xuICAgIGNvbnN0IHBMZWZ0ID0gdGhpcy5sb2dUb1NjcmVlbihWSUFCTEVfV0lORE9XLmxvZ01NaW4sIExPR19GX01BWCk7XG4gICAgY29uc3QgcFJpZ2h0ID0gdGhpcy5sb2dUb1NjcmVlbihWSUFCTEVfV0lORE9XLmxvZ01NYXgsIFZJQUJMRV9XSU5ET1cubG9nRk1pbkZvckZ1bGxETSk7XG4gICAgY29uc3QgdyA9IHBSaWdodC54IC0gcExlZnQueDtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMzYsIHBSaWdodC55IC0gdG9wKTtcbiAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRpbWUgKiAzLjIpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBTdWJ0bGUgZnVsbC1jb2x1bW4gZW1lcmFsZCBndWlkZVxuICAgIGNvbnN0IGNvbEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgdG9wLCAwLCB0b3AgKyBoZWlnaHQpO1xuICAgIGNvbEdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDE2LCAxODUsIDEyOSwgJHsoc3VidGxlID8gMC4xNCA6IDAuMjQgKyBwdWxzZSAqIDAuMTIpLnRvRml4ZWQoMyl9KWApO1xuICAgIGNvbEdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsIGByZ2JhKDE2LCAxODUsIDEyOSwgJHsoc3VidGxlID8gMC4wNCA6IDAuMDkpLnRvRml4ZWQoMyl9KWApO1xuICAgIGNvbEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE2LCAxODUsIDEyOSwgMC4wMSknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gY29sR3JhZDtcbiAgICBjdHguZmlsbFJlY3QocExlZnQueCwgdG9wLCB3LCBoZWlnaHQpO1xuXG4gICAgLy8gVGFyZ2V0IDEwMCUgRE0gY29ycmlkb3IgYm94XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoNTIsIDIxMSwgMTUzLCAkeyhzdWJ0bGUgPyAwLjUgOiAwLjcyICsgcHVsc2UgKiAwLjI4KS50b0ZpeGVkKDMpfSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSBzdWJ0bGUgPyAxLjUgOiAyLjI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2LCA0XSk7XG4gICAgY3R4LnN0cm9rZVJlY3QocExlZnQueCArIDEsIHRvcCArIDIsIHcgLSAyLCBoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgaWYgKCFzdWJ0bGUpIHtcbiAgICAgIGNvbnN0IGN4ID0gcExlZnQueCArIHcgKiAwLjU7XG4gICAgICBjb25zdCBiYWRnZVkgPSB0b3AgKyBoICsgKGNvbXBhY3QgPyAxOCA6IDI0KTtcbiAgICAgIGNvbnN0IGxhYmVsID0gY29tcGFjdCA/ICdWSUFCTEUgV0lORE9XJyA6ICdWSUFCTEUgQVNURVJPSUQgV0lORE9XJztcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDEyfXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGg7XG4gICAgICBjb25zdCBidyA9IHR3ICsgMTY7XG4gICAgICBjb25zdCBiaCA9IGNvbXBhY3QgPyAyMCA6IDI0O1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNiwgNDAsIDMyLCAwLjkyKSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM0ZDM5OSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgY3ggLSBidyAvIDIsIGJhZGdlWSAtIGJoIC8gMiwgYncsIGJoLCA2KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2E3ZjNkMCc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWwsIGN4LCBiYWRnZVkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2NhbGVBbmNob3JzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgeyB0b3AsIGJvdHRvbSB9ID0gdGhpcy5wbG90UmVjdDtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy53aWR0aCA8IDUyMCB8fCB0aGlzLmhlaWdodCA8IDM0MDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkgOiAxMX1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG5cbiAgICBmb3IgKGNvbnN0IGFuY2hvciBvZiBNQVNTX0FOQ0hPUlMpIHtcbiAgICAgIGNvbnN0IHsgeCB9ID0gdGhpcy5sb2dUb1NjcmVlbihhbmNob3IubG9nTSwgTE9HX0ZfTUFYKTtcblxuICAgICAgLy8gU3VidGxlIGRhc2hlZCBhbmNob3IgbGluZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTg2LCAyMTQsIDI1NSwgMC4xNiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguc2V0TGluZURhc2goWzMsIDVdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgdG9wKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgYm90dG9tKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgIC8vIFNtYWxsIGRpYW1vbmQgdGljayBhdCB0b3AgYm9yZGVyXG4gICAgICBjdHguZmlsbFN0eWxlID0gYW5jaG9yLmxvZ00gPT09IDIwLjAgPyAnIzM0ZDM5OScgOiAnIzkzYzVmZCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHRvcCAtIDQpO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMy41LCB0b3ApO1xuICAgICAgY3R4LmxpbmVUbyh4LCB0b3AgKyA0KTtcbiAgICAgIGN0eC5saW5lVG8oeCAtIDMuNSwgdG9wKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIExhYmVsIGFib3ZlIHRvcCBib3JkZXJcbiAgICAgIGNvbnN0IGxhYmVsID0gY29tcGFjdCA/IGFuY2hvci5zaG9ydExhYmVsIDogYW5jaG9yLmxhYmVsO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGFuY2hvci5sb2dNID09PSAyMC4wID8gJyM2ZWU3YjcnIDogJyNjYmQ1ZTEnO1xuICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsLCB4LCB0b3AgLSA4KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Byb2JlTWFya2VyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBwcm9iZTogUHJvYmVQb2ludCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgeyB4LCB5IH0gPSB0aGlzLmxvZ1RvU2NyZWVuKHByb2JlLmxvZ00sIHByb2JlLmxvZ0YpO1xuICAgIGNvbnN0IHB1bHNlID0gKHRpbWUgKiAxLjYpICUgMTtcbiAgICBjb25zdCBjb2xvciA9IHByb2JlLnZpYWJsZSA/ICcjMTBiOTgxJyA6ICcjZjQzZjVlJztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gRXhwYW5kaW5nIHJhZGFyIHJpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBwcm9iZS52aWFibGVcbiAgICAgID8gYHJnYmEoNTIsIDIxMSwgMTUzLCAkeygxIC0gcHVsc2UpICogMC44NX0pYFxuICAgICAgOiBgcmdiYSgyNTEsIDExMywgMTMzLCAkeygxIC0gcHVsc2UpICogMC44NX0pYDtcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCA4ICsgcHVsc2UgKiAyMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIElubmVyIGdsb3dpbmcgcGluXG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoeCwgeSwgNi41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCA2LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Nyb3NzaGFpcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBsb2dNOiBudW1iZXIsXG4gICAgbG9nRjogbnVtYmVyLFxuICAgIGFjdGl2ZUNvbnN0cmFpbnRzOiBTZXQ8Q29uc3RyYWludElkPixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBsZWZ0LCB0b3AsIHJpZ2h0LCBib3R0b20gfSA9IHRoaXMucGxvdFJlY3Q7XG4gICAgY29uc3QgeyB4LCB5IH0gPSB0aGlzLmxvZ1RvU2NyZWVuKGxvZ00sIGxvZ0YpO1xuICAgIGNvbnN0IHJ1bGVkQnkgPSBnZXRSdWxpbmdDb25zdHJhaW50cyhsb2dNLCBsb2dGLCBhY3RpdmVDb25zdHJhaW50cyk7XG4gICAgY29uc3QgdmlhYmxlV2luZG93ID0gcnVsZWRCeS5sZW5ndGggPT09IDAgJiYgaXNJblZpYWJsZUFzdGVyb2lkV2luZG93KGxvZ00sIGxvZ0YpO1xuICAgIGNvbnN0IGFjY2VudCA9IHJ1bGVkQnkubGVuZ3RoID4gMCA/ICcjZmI3MTg1JyA6IHZpYWJsZVdpbmRvdyA/ICcjMzRkMzk5JyA6ICcjMzhiZGY4JztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjI2LCAyMzIsIDI0MCwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgsIHRvcCk7XG4gICAgY3R4LmxpbmVUbyh4LCBib3R0b20pO1xuICAgIGN0eC5tb3ZlVG8obGVmdCwgeSk7XG4gICAgY3R4LmxpbmVUbyhyaWdodCwgeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBSZXRpY2xlIGRvdFxuICAgIGN0eC5maWxsU3R5bGUgPSBhY2NlbnQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoeCwgeSwgNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBGbG9hdGluZyBjb21wYWN0IHRvb2x0aXAgaW5zaWRlIHBsb3QgKGRlc2t0b3AgLyBsYXJnZSBlbm91Z2ggcGxvdClcbiAgICBpZiAodGhpcy53aWR0aCA+PSA0ODApIHtcbiAgICAgIGNvbnN0IHN0YXR1c1RleHQgPVxuICAgICAgICBydWxlZEJ5Lmxlbmd0aCA+IDBcbiAgICAgICAgICA/ICdSVUxFRCBPVVQnXG4gICAgICAgICAgOiB2aWFibGVXaW5kb3cgJiYgYWN0aXZlQ29uc3RyYWludHMuc2l6ZSA9PT0gM1xuICAgICAgICAgICAgPyAnVklBQkxFIDEwMCUgRE0gV0lORE9XJ1xuICAgICAgICAgICAgOiAnT1BFTiBSRUdJT04nO1xuICAgICAgY29uc3QgZXhwU3RyID0gKE1hdGgucm91bmQobG9nTSAqIDEwKSAvIDEwKS50b0ZpeGVkKDEpLnJlcGxhY2UoL1xcLjAkLywgJycpO1xuICAgICAgY29uc3QgbGluZTEgPSBgTSA9IDEwXiR7ZXhwU3RyfSBnICBcdTIwMjIgIGZfUEJIID0gJHtmb3JtYXREYXJrTWF0dGVyUGVyY2VudChsb2dGKX1gO1xuICAgICAgY29uc3QgbGluZTIgPSBkZXNjcmliZU1hc3NDb21wYXJpc29uKGxvZ00pO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY29uc3QgdzEgPSBjdHgubWVhc3VyZVRleHQobGluZTEpLndpZHRoO1xuICAgICAgY3R4LmZvbnQgPSAnNDAwIDExcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGNvbnN0IHcyID0gY3R4Lm1lYXN1cmVUZXh0KGxpbmUyKS53aWR0aDtcbiAgICAgIGNvbnN0IGJveFcgPSBNYXRoLm1heCh3MSwgdzIsIDEzMCkgKyAyMDtcbiAgICAgIGNvbnN0IGJveEggPSA1NjtcblxuICAgICAgbGV0IHR4ID0geCArIDE0O1xuICAgICAgbGV0IHR5ID0geSAtIGJveEggLSAxMjtcbiAgICAgIGlmICh0eCArIGJveFcgPiByaWdodCAtIDYpIHR4ID0geCAtIGJveFcgLSAxNDtcbiAgICAgIGlmICh0eSA8IHRvcCArIDYpIHR5ID0geSArIDE0O1xuICAgICAgaWYgKHR5ICsgYm94SCA+IGJvdHRvbSAtIDYpIHR5ID0gYm90dG9tIC0gYm94SCAtIDY7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3LCAxMiwgMzAsIDAuOTQpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGFjY2VudDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB0eCwgdHksIGJveFcsIGJveEgsIDcpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBhY2NlbnQ7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxUZXh0KHN0YXR1c1RleHQsIHR4ICsgMTAsIHR5ICsgNyk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2YxZjVmOSc7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxUZXh0KGxpbmUxLCB0eCArIDEwLCB0eSArIDIxKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICAgIGN0eC5mb250ID0gJzQwMCAxMXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFRleHQobGluZTIsIHR4ICsgMTAsIHR5ICsgMzcpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQb3dlck9mVGVuKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGV4cDogbnVtYmVyLFxuICAgIGN4OiBudW1iZXIsXG4gICAgdG9wWTogbnVtYmVyLFxuICAgIGJhc2VTaXplOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGV4cFN0ciA9IFN0cmluZyhleHApO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG5cbiAgICBjdHguZm9udCA9IGA0MDAgJHtiYXNlU2l6ZX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGNvbnN0IGJhc2VXID0gY3R4Lm1lYXN1cmVUZXh0KCcxMCcpLndpZHRoO1xuICAgIGNvbnN0IGV4cFNpemUgPSBNYXRoLm1heCg4LCBNYXRoLnJvdW5kKGJhc2VTaXplICogMC43MikpO1xuICAgIGN0eC5mb250ID0gYDQwMCAke2V4cFNpemV9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjb25zdCBleHBXID0gY3R4Lm1lYXN1cmVUZXh0KGV4cFN0cikud2lkdGg7XG5cbiAgICBjb25zdCBzdGFydFggPSBjeCAtIChiYXNlVyArIGV4cFcpICogMC41O1xuICAgIGN0eC5mb250ID0gYDQwMCAke2Jhc2VTaXplfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KCcxMCcsIHN0YXJ0WCwgdG9wWSArIDIpO1xuXG4gICAgY3R4LmZvbnQgPSBgNDAwICR7ZXhwU2l6ZX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsVGV4dChleHBTdHIsIHN0YXJ0WCArIGJhc2VXICsgMC41LCB0b3BZIC0gMSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHgubGluZVRvKHggKyB3IC0gciwgeSk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHksIHggKyB3LCB5ICsgcik7XG4gICAgY3R4LmxpbmVUbyh4ICsgdywgeSArIGggLSByKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSArIGgsIHggKyB3IC0gciwgeSArIGgpO1xuICAgIGN0eC5saW5lVG8oeCArIHIsIHkgKyBoKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4LCB5ICsgaCwgeCwgeSArIGggLSByKTtcbiAgICBjdHgubGluZVRvKHgsIHkgKyByKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4LCB5LCB4ICsgciwgeSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgT2JzZXJ2YXRvcnlBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgQ09OU1RSQUlOVFMsXG4gIENPTlNUUkFJTlRfQllfSUQsXG4gIGRlc2NyaWJlQmxhY2tIb2xlU2l6ZSxcbiAgZGVzY3JpYmVNYXNzQ29tcGFyaXNvbixcbiAgZm9ybWF0RGFya01hdHRlclBlcmNlbnQsXG4gIGZvcm1hdFBvd2VyT2ZUZW4sXG4gIGdldFJ1bGluZ0NvbnN0cmFpbnRzLFxuICBpc0luVmlhYmxlQXN0ZXJvaWRXaW5kb3csXG59IGZyb20gJy4vZGF0YS9jb25zdHJhaW50cyc7XG5pbXBvcnQgeyBHTE9TU0FSWV9FTlRSSUVTLCBNSVNTSU9OX1NURVBTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vZGF0YS9nbG9zc2FyeSc7XG5pbXBvcnQgeyBFeGNsdXNpb25QbG90UmVuZGVyZXIgfSBmcm9tICcuL3Bsb3RSZW5kZXJlcic7XG5pbXBvcnQgdHlwZSB7IENvbnN0cmFpbnRJZCwgR2FtZUhhbmRsZSwgR2FtZVN0YXRlU25hcHNob3QsIFByb2JlUG9pbnQsIFNjcmVlbk1vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuY2xhc3MgRGFya01hdHRlckJvdW5kc0FwcCB7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVuZGVyZXI6IEV4Y2x1c2lvblBsb3RSZW5kZXJlcjtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbzogT2JzZXJ2YXRvcnlBdWRpbztcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZk1zID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgLy8gR2FtZSAmIGF1ZGl0IHN0YXRlXG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIG1pc3Npb25TdGVwID0gMTsgLy8gMS4uNFxuICBwcml2YXRlIGFjdGl2ZUNvbnN0cmFpbnRzID0gbmV3IFNldDxDb25zdHJhaW50SWQ+KCk7XG4gIHByaXZhdGUgZXhwbGFpbmVkQ29uc3RyYWludHMgPSBuZXcgU2V0PENvbnN0cmFpbnRJZD4oKTtcbiAgcHJpdmF0ZSByZXZlYWxQcm9ncmVzczogUmVjb3JkPENvbnN0cmFpbnRJZCwgbnVtYmVyPiA9IHtcbiAgICBoYXdraW5nOiAwLFxuICAgIG1pY3JvbGVuc2luZzogMCxcbiAgICBjbWI6IDAsXG4gIH07XG4gIHByaXZhdGUgaG92ZXJMb2c6IHsgbG9nTTogbnVtYmVyOyBsb2dGOiBudW1iZXIgfSB8IG51bGwgPSB7IGxvZ006IDIwLjAsIGxvZ0Y6IC0wLjE1IH07XG4gIHByaXZhdGUgcHJvYmU6IFByb2JlUG9pbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwcm9iZXNBdHRlbXB0ZWQgPSAwO1xuICBwcml2YXRlIGZyZWVFeHBsb3JlID0gZmFsc2U7XG5cbiAgLy8gTW9kYWxzXG4gIHByaXZhdGUgdHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBnbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBjb25jZXB0UG9wdXBPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgcmVhZG9ubHkgaXNDb2Fyc2VQb2ludGVyOiBib29sZWFuO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgcmVhZG9ubHkgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbnRyb2xSYWlsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBoZWxkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0ZXBQaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBtaXNzaW9uVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG1pc3Npb25JbnN0cnVjdGlvbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWlzc2lvbkhpbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbnN0cmFpbnRCdXR0b25zOiBSZWNvcmQ8Q29uc3RyYWludElkLCBIVE1MQnV0dG9uRWxlbWVudD47XG4gIHByaXZhdGUgcmVhZG9ubHkgaW5zcGVjdE1hc3M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGluc3BlY3RGcmFjdGlvbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgaW5zcGVjdENvbXBhcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGluc3BlY3RTaXplOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBpbnNwZWN0U3RhdHVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBmZWVkYmFja0Jhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3VibWl0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZU11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIE1vZGFsIERPTVxuICBwcml2YXRlIHJlYWRvbmx5IHR1dG9yaWFsTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHR1dG9yaWFsQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHR1dG9yaWFsVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHR1dG9yaWFsQm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdHV0b3JpYWxOZXh0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjb25jZXB0TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbmNlcHRUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbmNlcHRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY29uY2VwdEJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbmNlcHRSZWFsV29ybGQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGdsb3NzYXJ5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGdsb3NzYXJ5TGlzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVwb3J0TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlcG9ydE1hc3M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlcG9ydENvbXBhcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlcG9ydEFjY3VyYWN5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSByZXBvcnRSYW5rOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IHRoaXMubXVzdEVsPEhUTUxDYW52YXNFbGVtZW50PigncGxvdC1jYW52YXMnKTtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IEV4Y2x1c2lvblBsb3RSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBPYnNlcnZhdG9yeUF1ZGlvKCk7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMubXVzdEVsKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5odWRSb290ID0gdGhpcy5tdXN0RWwoJ2h1ZC1yb290Jyk7XG4gICAgdGhpcy5jb250cm9sUmFpbCA9IHRoaXMubXVzdEVsKCdjb250cm9sLXJhaWwnKTtcbiAgICB0aGlzLnN0ZXBQaWxsID0gdGhpcy5tdXN0RWwoJ3N0ZXAtcGlsbCcpO1xuICAgIHRoaXMubWlzc2lvblRpdGxlID0gdGhpcy5tdXN0RWwoJ21pc3Npb24tdGl0bGUnKTtcbiAgICB0aGlzLm1pc3Npb25JbnN0cnVjdGlvbiA9IHRoaXMubXVzdEVsKCdtaXNzaW9uLWluc3RydWN0aW9uJyk7XG4gICAgdGhpcy5taXNzaW9uSGludCA9IHRoaXMubXVzdEVsKCdtaXNzaW9uLWhpbnQnKTtcbiAgICB0aGlzLmNvbnN0cmFpbnRCdXR0b25zID0ge1xuICAgICAgaGF3a2luZzogdGhpcy5tdXN0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tY29uc3RyYWludC1oYXdraW5nJyksXG4gICAgICBtaWNyb2xlbnNpbmc6IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNvbnN0cmFpbnQtbWljcm9sZW5zaW5nJyksXG4gICAgICBjbWI6IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNvbnN0cmFpbnQtY21iJyksXG4gICAgfTtcbiAgICB0aGlzLmluc3BlY3RNYXNzID0gdGhpcy5tdXN0RWwoJ2luc3BlY3QtbWFzcycpO1xuICAgIHRoaXMuaW5zcGVjdEZyYWN0aW9uID0gdGhpcy5tdXN0RWwoJ2luc3BlY3QtZnJhY3Rpb24nKTtcbiAgICB0aGlzLmluc3BlY3RDb21wYXJlID0gdGhpcy5tdXN0RWwoJ2luc3BlY3QtY29tcGFyZScpO1xuICAgIHRoaXMuaW5zcGVjdFNpemUgPSB0aGlzLm11c3RFbCgnaW5zcGVjdC1zaXplJyk7XG4gICAgdGhpcy5pbnNwZWN0U3RhdHVzID0gdGhpcy5tdXN0RWwoJ2luc3BlY3Qtc3RhdHVzJyk7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lciA9IHRoaXMubXVzdEVsKCdmZWVkYmFjay1iYW5uZXInKTtcbiAgICB0aGlzLnN1Ym1pdEJ0biA9IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXN1Ym1pdC1hdWRpdCcpO1xuICAgIHRoaXMubXV0ZUJ0biA9IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW11dGUnKTtcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0biA9IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXRpdGxlLW11dGUnKTtcblxuICAgIHRoaXMudHV0b3JpYWxNb2RhbCA9IHRoaXMubXVzdEVsKCd0dXRvcmlhbC1tb2RhbCcpO1xuICAgIHRoaXMudHV0b3JpYWxCYWRnZSA9IHRoaXMubXVzdEVsKCd0dXRvcmlhbC1iYWRnZScpO1xuICAgIHRoaXMudHV0b3JpYWxUaXRsZSA9IHRoaXMubXVzdEVsKCd0dXRvcmlhbC10aXRsZScpO1xuICAgIHRoaXMudHV0b3JpYWxCb2R5ID0gdGhpcy5tdXN0RWwoJ3R1dG9yaWFsLWJvZHknKTtcbiAgICB0aGlzLnR1dG9yaWFsTmV4dEJ0biA9IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXR1dG9yaWFsLW5leHQnKTtcblxuICAgIHRoaXMuY29uY2VwdE1vZGFsID0gdGhpcy5tdXN0RWwoJ2NvbmNlcHQtbW9kYWwnKTtcbiAgICB0aGlzLmNvbmNlcHRUYWcgPSB0aGlzLm11c3RFbCgnY29uY2VwdC10YWcnKTtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZSA9IHRoaXMubXVzdEVsKCdjb25jZXB0LXRpdGxlJyk7XG4gICAgdGhpcy5jb25jZXB0Qm9keSA9IHRoaXMubXVzdEVsKCdjb25jZXB0LWJvZHknKTtcbiAgICB0aGlzLmNvbmNlcHRSZWFsV29ybGQgPSB0aGlzLm11c3RFbCgnY29uY2VwdC1yZWFsd29ybGQnKTtcblxuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbCA9IHRoaXMubXVzdEVsKCdnbG9zc2FyeS1tb2RhbCcpO1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0ID0gdGhpcy5tdXN0RWwoJ2dsb3NzYXJ5LWxpc3QnKTtcblxuICAgIHRoaXMucmVwb3J0TW9kYWwgPSB0aGlzLm11c3RFbCgncmVwb3J0LW1vZGFsJyk7XG4gICAgdGhpcy5yZXBvcnRNYXNzID0gdGhpcy5tdXN0RWwoJ3JlcG9ydC1tYXNzJyk7XG4gICAgdGhpcy5yZXBvcnRDb21wYXJlID0gdGhpcy5tdXN0RWwoJ3JlcG9ydC1jb21wYXJlJyk7XG4gICAgdGhpcy5yZXBvcnRBY2N1cmFjeSA9IHRoaXMubXVzdEVsKCdyZXBvcnQtYWNjdXJhY3knKTtcbiAgICB0aGlzLnJlcG9ydFJhbmsgPSB0aGlzLm11c3RFbCgncmVwb3J0LXJhbmsnKTtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHRoaXMuc3luY1VJKCk7XG5cbiAgICAvLyBXYWl0IGZvciBvZmZsaW5lIGZvbnRzIGJlZm9yZSBjcmlzcCB0ZXh0IHJlbmRlcnMsIHRoZW4gc3RhcnQgbG9vcFxuICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeT8udGhlbigoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5idWlsZFJlbmRlclN0YXRlKCkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXN0UmFmTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKChub3cpID0+IHRoaXMudGljayhub3cpKTtcbiAgfVxuXG4gIHByaXZhdGUgbXVzdEVsPFQgZXh0ZW5kcyBIVE1MRWxlbWVudCA9IEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBlbCBhcyBUO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZW50cnkgb2YgR0xPU1NBUllfRU5UUklFUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktY2FyZCc7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2VudHJ5LnRlcm19PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktY2F0XCI+JHtlbnRyeS5jYXRlZ29yeX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7ZW50cnkucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1mYWN0XCI+PHN0cm9uZz5PYnNlcnZhdG9yeSBOb3RlOjwvc3Ryb25nPiAke2VudHJ5LmZ1bkZhY3R9PC9wPlxuICAgICAgYDtcbiAgICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG5cbiAgICAvLyBUaXRsZSBzY3JlZW4gU3RhcnQgQ1RBXG4gICAgY29uc3Qgc3RhcnRCdG4gPSB0aGlzLm11c3RFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydC1hdWRpdCcpO1xuICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0QXVkaXQodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBBdWRpbyBtdXRlIGJ1dHRvbnNcbiAgICBjb25zdCBvbk11dGVUb2dnbGUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUxhYmVscygpO1xuICAgIH07XG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb25NdXRlVG9nZ2xlKTtcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9uTXV0ZVRvZ2dsZSk7XG5cbiAgICAvLyBUb3AgYmFyIEdsb3NzYXJ5ICYgVHV0b3JpYWwgdHJpZ2dlcnNcbiAgICB0aGlzLm11c3RFbCgnYnRuLWdsb3NzYXJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlPcGVuID0gIXRoaXMuZ2xvc3NhcnlPcGVuO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9KTtcbiAgICB0aGlzLm11c3RFbCgnYnRuLWNsb3NlLWdsb3NzYXJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9KTtcbiAgICB0aGlzLm11c3RFbCgnYnRuLXR1dG9yaWFsJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMudHV0b3JpYWxJbmRleCA9IDA7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCBtb2RhbCBidXR0b25zXG4gICAgdGhpcy50dXRvcmlhbE5leHRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbEluZGV4IDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsSW5kZXggKz0gMTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG4gICAgdGhpcy5tdXN0RWwoJ2J0bi10dXRvcmlhbC1za2lwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29uY2VwdCBleHBsYW5hdGlvbiBwb3B1cCBkaXNtaXNzXG4gICAgdGhpcy5tdXN0RWwoJ2J0bi1jb25jZXB0LWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNvbmNlcHRQb3B1cE9wZW4gPSBmYWxzZTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG5cbiAgICAvLyBDb25zdHJhaW50IHRvZ2dsZSBidXR0b25zXG4gICAgZm9yIChjb25zdCBjIG9mIENPTlNUUkFJTlRTKSB7XG4gICAgICB0aGlzLmNvbnN0cmFpbnRCdXR0b25zW2MuaWRdLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy50b2dnbGVDb25zdHJhaW50KGMuaWQpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gU3VibWl0IEF1ZGl0IGJ1dHRvblxuICAgIHRoaXMuc3VibWl0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLnN1Ym1pdEF1ZGl0KCk7XG4gICAgfSk7XG5cbiAgICAvLyBBdWRpdCBSZXBvcnQgYnV0dG9uc1xuICAgIHRoaXMubXVzdEVsKCdidG4tcmVwb3J0LWV4cGxvcmUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZnJlZUV4cGxvcmUgPSB0cnVlO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH0pO1xuICAgIHRoaXMubXVzdEVsKCdidG4tcmVwb3J0LXJlc3RhcnQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMucmVzZXRBdWRpdCgpO1xuICAgIH0pO1xuXG4gICAgLy8gQ2FudmFzIGhvdmVyICYgY2xpY2svdGFwIGluc3BlY3Rpb24gKyBwcm9iZSBwbGFjZW1lbnRcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgcHQgPSB0aGlzLnBvaW50ZXJUb1Bsb3QoZSk7XG4gICAgICBpZiAocHQpIHtcbiAgICAgICAgdGhpcy5ob3ZlckxvZyA9IHB0O1xuICAgICAgICB0aGlzLnN5bmNJbnNwZWN0b3IocHQubG9nTSwgcHQubG9nRik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMuY29uY2VwdFBvcHVwT3BlbiB8fCB0aGlzLmdsb3NzYXJ5T3BlbikgcmV0dXJuO1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBjb25zdCBwdCA9IHRoaXMucG9pbnRlclRvUGxvdChlKTtcbiAgICAgIGlmIChwdCkge1xuICAgICAgICB0aGlzLmhvdmVyTG9nID0gcHQ7XG4gICAgICAgIHRoaXMucHJvYmVBdChwdC5sb2dNLCBwdC5sb2dGKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoV0FTRC9BcnJvd3MgbW92ZSBpbnNwZWN0aW9uIGNyb3NzaGFpcjsgU3BhY2UgcHJvYmVzOyAxLzIvMyB0b2dnbGVzIGN1cnZlczsgRXNjYXBlIGNsb3NlcyBtb2RhbHMpXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgdGhpcy5oZWxkS2V5cy5hZGQoZS5rZXkudG9Mb3dlckNhc2UoKSk7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLmdsb3NzYXJ5T3BlbiB8fCB0aGlzLmNvbmNlcHRQb3B1cE9wZW4gfHwgdGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgICAgIHRoaXMuZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5jb25jZXB0UG9wdXBPcGVuID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLnN0YXJ0QXVkaXQodHJ1ZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuZ2xvc3NhcnlPcGVuIHx8IHRoaXMuY29uY2VwdFBvcHVwT3BlbikgcmV0dXJuO1xuICAgICAgaWYgKGUua2V5ID09PSAnMScpIHRoaXMudG9nZ2xlQ29uc3RyYWludCgnaGF3a2luZycpO1xuICAgICAgaWYgKGUua2V5ID09PSAnMicpIHRoaXMudG9nZ2xlQ29uc3RyYWludCgnbWljcm9sZW5zaW5nJyk7XG4gICAgICBpZiAoZS5rZXkgPT09ICczJykgdGhpcy50b2dnbGVDb25zdHJhaW50KCdjbWInKTtcbiAgICAgIGlmIChlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgY29uc3QgY3VyID0gdGhpcy5ob3ZlckxvZyA/PyB7IGxvZ006IDIwLjAsIGxvZ0Y6IC0wLjE1IH07XG4gICAgICAgIHRoaXMucHJvYmVBdChjdXIubG9nTSwgY3VyLmxvZ0YpO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInICYmIHRoaXMucHJvYmU/LnZpYWJsZSAmJiB0aGlzLmFjdGl2ZUNvbnN0cmFpbnRzLnNpemUgPT09IDMpIHtcbiAgICAgICAgdGhpcy5zdWJtaXRBdWRpdCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXVwJywgKGUpID0+IHtcbiAgICAgIHRoaXMuaGVsZEtleXMuZGVsZXRlKGUua2V5LnRvTG93ZXJDYXNlKCkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2ludGVyVG9QbG90KGU6IFBvaW50ZXJFdmVudCk6IHsgbG9nTTogbnVtYmVyOyBsb2dGOiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBweCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBweSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIHJldHVybiB0aGlzLnJlbmRlcmVyLnNjcmVlblRvTG9nKHB4LCBweSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0QXVkaXQoc2hvd1R1dG9yaWFsID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubWlzc2lvblN0ZXAgPSAxO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuYWN0aXZlQ29uc3RyYWludHMuY2xlYXIoKTtcbiAgICB0aGlzLmV4cGxhaW5lZENvbnN0cmFpbnRzLmNsZWFyKCk7XG4gICAgdGhpcy5yZXZlYWxQcm9ncmVzcyA9IHsgaGF3a2luZzogMCwgbWljcm9sZW5zaW5nOiAwLCBjbWI6IDAgfTtcbiAgICB0aGlzLnByb2JlID0gbnVsbDtcbiAgICB0aGlzLnByb2Jlc0F0dGVtcHRlZCA9IDA7XG4gICAgdGhpcy5mcmVlRXhwbG9yZSA9IGZhbHNlO1xuICAgIHRoaXMudHV0b3JpYWxJbmRleCA9IDA7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IHNob3dUdXRvcmlhbDtcbiAgICB0aGlzLmNvbmNlcHRQb3B1cE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuc2V0RmVlZGJhY2soJ092ZXJsYXkgdGVsZXNjb3BlIGxpbWl0cyB0byBhdWRpdCB2aWFibGUgUEJIIG1hc3Nlcy4nLCAnbmV1dHJhbCcpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldEF1ZGl0KCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRBdWRpdChmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlQ29uc3RyYWludChpZDogQ29uc3RyYWludElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IGVuYWJsaW5nID0gIXRoaXMuYWN0aXZlQ29uc3RyYWludHMuaGFzKGlkKTtcbiAgICBpZiAoZW5hYmxpbmcpIHtcbiAgICAgIHRoaXMuYWN0aXZlQ29uc3RyYWludHMuYWRkKGlkKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndG9nZ2xlT24nKTtcblxuICAgICAgLy8gU2hvdyBwbGFpbi1sYW5ndWFnZSBjb25jZXB0IGV4cGxhbmF0aW9uIHBvcHVwIHRoZSBmaXJzdCB0aW1lIGVhY2ggY29uc3RyYWludCBpcyBhY3RpdmF0ZWRcbiAgICAgIGlmICghdGhpcy5leHBsYWluZWRDb25zdHJhaW50cy5oYXMoaWQpKSB7XG4gICAgICAgIHRoaXMuZXhwbGFpbmVkQ29uc3RyYWludHMuYWRkKGlkKTtcbiAgICAgICAgY29uc3QgZGVmID0gQ09OU1RSQUlOVF9CWV9JRFtpZF07XG4gICAgICAgIHRoaXMuc2hvd0NvbmNlcHRQb3B1cChkZWYuc3VydmV5TGFiZWwsIGRlZi5wb3B1cFRpdGxlLCBkZWYucG9wdXBCb2R5LCBkZWYucmVhbFdvcmxkTm90ZSwgZGVmLmNvbG9yKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hY3RpdmVDb25zdHJhaW50cy5kZWxldGUoaWQpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0b2dnbGVPZmYnKTtcbiAgICB9XG5cbiAgICAvLyBSZS1ldmFsdWF0ZSBleGlzdGluZyBwcm9iZSBpZiBvbmUgaXMgcGxhY2VkXG4gICAgaWYgKHRoaXMucHJvYmUpIHtcbiAgICAgIGNvbnN0IHJ1bGVkID0gZ2V0UnVsaW5nQ29uc3RyYWludHModGhpcy5wcm9iZS5sb2dNLCB0aGlzLnByb2JlLmxvZ0YsIHRoaXMuYWN0aXZlQ29uc3RyYWludHMpO1xuICAgICAgdGhpcy5wcm9iZSA9IHtcbiAgICAgICAgLi4udGhpcy5wcm9iZSxcbiAgICAgICAgcnVsZWRPdXRCeTogcnVsZWQsXG4gICAgICAgIHZpYWJsZTogcnVsZWQubGVuZ3RoID09PSAwICYmIGlzSW5WaWFibGVBc3Rlcm9pZFdpbmRvdyh0aGlzLnByb2JlLmxvZ00sIHRoaXMucHJvYmUubG9nRiksXG4gICAgICB9O1xuICAgIH1cblxuICAgIHRoaXMuYWR2YW5jZU1pc3Npb25JZlJlYWR5KCk7XG4gICAgaWYgKHRoaXMuaG92ZXJMb2cpIHtcbiAgICAgIHRoaXMuc3luY0luc3BlY3Rvcih0aGlzLmhvdmVyTG9nLmxvZ00sIHRoaXMuaG92ZXJMb2cubG9nRik7XG4gICAgfVxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgcHJvYmVBdChsb2dNOiBudW1iZXIsIGxvZ0Y6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5wcm9iZXNBdHRlbXB0ZWQgKz0gMTtcbiAgICBjb25zdCBydWxlZEJ5ID0gZ2V0UnVsaW5nQ29uc3RyYWludHMobG9nTSwgbG9nRiwgdGhpcy5hY3RpdmVDb25zdHJhaW50cyk7XG4gICAgY29uc3QgaW5WaWFibGUgPSBydWxlZEJ5Lmxlbmd0aCA9PT0gMCAmJiBpc0luVmlhYmxlQXN0ZXJvaWRXaW5kb3cobG9nTSwgbG9nRik7XG5cbiAgICB0aGlzLnByb2JlID0ge1xuICAgICAgbG9nTSxcbiAgICAgIGxvZ0YsXG4gICAgICB2aWFibGU6IGluVmlhYmxlLFxuICAgICAgcnVsZWRPdXRCeTogcnVsZWRCeSxcbiAgICB9O1xuXG4gICAgaWYgKHJ1bGVkQnkubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdwcm9iZVJ1bGVkT3V0Jyk7XG4gICAgICBjb25zdCBuYW1lcyA9IHJ1bGVkQnkubWFwKChpZCkgPT4gQ09OU1RSQUlOVF9CWV9JRFtpZF0ubmFtZSkuam9pbignICYgJyk7XG4gICAgICB0aGlzLnNldEZlZWRiYWNrKFxuICAgICAgICBgUnVsZWQgb3V0IGJ5ICR7bmFtZXN9ISBUcnkgcHJvYmluZyBhbiB1bnNoYWRlZCByZWdpb24gbmVhciBmX1BCSCA9IDEwMCUuYCxcbiAgICAgICAgJ3dhcm4nLFxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKGluVmlhYmxlICYmIHRoaXMuYWN0aXZlQ29uc3RyYWludHMuc2l6ZSA9PT0gMykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdwcm9iZVZhbGlkJyk7XG4gICAgICB0aGlzLnNjb3JlID0gTWF0aC5tYXgodGhpcy5zY29yZSwgNzUwKTtcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soXG4gICAgICAgIGBWaWFibGUgY2FuZGlkYXRlIGxvY2tlZCBhdCAke2Zvcm1hdFBvd2VyT2ZUZW4obG9nTSl9IGchIENsaWNrIFwiU3VibWl0IEF1ZGl0XCIgdG8gZmlsZSB5b3VyIHJlcG9ydC5gLFxuICAgICAgICAnc3VjY2VzcycsXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVDb25zdHJhaW50cy5zaXplIDwgMykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zZXRGZWVkYmFjayhcbiAgICAgICAgYEluc3BlY3RlZCAke2Zvcm1hdFBvd2VyT2ZUZW4obG9nTSl9IGcgKCR7ZGVzY3JpYmVNYXNzQ29tcGFyaXNvbihsb2dNKX0pLiBBY3RpdmF0ZSBhbGwgMyBjb25zdHJhaW50cyBmaXJzdCFgLFxuICAgICAgICAnbmV1dHJhbCcsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3Byb2JlUnVsZWRPdXQnKTtcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soXG4gICAgICAgIGBPcGVuIHJlZ2lvbiwgYnV0IGZfUEJIID0gJHtmb3JtYXREYXJrTWF0dGVyUGVyY2VudChsb2dGKX0gaXMgYmVsb3cgMTAwJSBETS4gUHJvYmUgaGlnaGVyIGluIHRoZSBlbWVyYWxkIGNvcnJpZG9yIWAsXG4gICAgICAgICd3YXJuJyxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jSW5zcGVjdG9yKGxvZ00sIGxvZ0YpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0QXVkaXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAodGhpcy5hY3RpdmVDb25zdHJhaW50cy5zaXplIDwgMyB8fCAhdGhpcy5wcm9iZSB8fCAhdGhpcy5wcm9iZS52aWFibGUpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncHJvYmVSdWxlZE91dCcpO1xuICAgICAgdGhpcy5zZXRGZWVkYmFjayhcbiAgICAgICAgJ0VuYWJsZSBhbGwgMyB0ZWxlc2NvcGUgbGltaXRzIGFuZCBwbGFjZSB5b3VyIHByb2JlIGluc2lkZSB0aGUgZ2xvd2luZyBlbWVyYWxkIEFzdGVyb2lkLU1hc3MgV2luZG93IGZpcnN0LicsXG4gICAgICAgICd3YXJuJyxcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby5wbGF5KCdyZXBvcnRXaW4nLCAwLjgpO1xuICAgIGNvbnN0IGV4dHJhVHJpZXMgPSBNYXRoLm1heCgwLCB0aGlzLnByb2Jlc0F0dGVtcHRlZCAtIDEpO1xuICAgIGNvbnN0IGFjY3VyYWN5ID0gTWF0aC5tYXgoNjAsIDEwMCAtIGV4dHJhVHJpZXMgKiAxMCk7XG4gICAgdGhpcy5zY29yZSA9IDEwMDAgKyBhY2N1cmFjeSAqIDU7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuXG4gICAgdGhpcy5yZXBvcnRNYXNzLmlubmVySFRNTCA9IGAke3RoaXMuZm9ybWF0UG93ZXJIdG1sKHRoaXMucHJvYmUubG9nTSl9IGcgKCR7Zm9ybWF0RGFya01hdHRlclBlcmNlbnQodGhpcy5wcm9iZS5sb2dGKX0gRE0pYDtcbiAgICB0aGlzLnJlcG9ydENvbXBhcmUudGV4dENvbnRlbnQgPSBgJHtkZXNjcmliZU1hc3NDb21wYXJpc29uKHRoaXMucHJvYmUubG9nTSl9IFx1MjAxNCBIb3Jpem9uOiAke2Rlc2NyaWJlQmxhY2tIb2xlU2l6ZSh0aGlzLnByb2JlLmxvZ00pfWA7XG4gICAgdGhpcy5yZXBvcnRBY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5fSUgKCR7dGhpcy5wcm9iZXNBdHRlbXB0ZWR9IHByb2JlJHt0aGlzLnByb2Jlc0F0dGVtcHRlZCA9PT0gMSA/ICcnIDogJ3MnfSlgO1xuICAgIHRoaXMucmVwb3J0UmFuay50ZXh0Q29udGVudCA9XG4gICAgICBhY2N1cmFjeSA+PSA5MCA/ICdMZWFkIERhcmstTWF0dGVyIFRoZW9yaXN0JyA6IGFjY3VyYWN5ID49IDc1ID8gJ1NlbmlvciBDb3Ntb2xvZ3kgQXVkaXRvcicgOiAnT2JzZXJ2YXRvcnkgRmVsbG93JztcblxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIGZvcm1hdFBvd2VySHRtbChleHA6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3Qgcm91bmRlZCA9IE1hdGgucm91bmQoZXhwICogMTApIC8gMTA7XG4gICAgY29uc3QgZXhwU3RyID0gTnVtYmVyLmlzSW50ZWdlcihyb3VuZGVkKSA/IFN0cmluZyhyb3VuZGVkKSA6IHJvdW5kZWQudG9GaXhlZCgxKTtcbiAgICByZXR1cm4gYDEwPHN1cD4ke2V4cFN0cn08L3N1cD5gO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlTWlzc2lvbklmUmVhZHkoKTogdm9pZCB7XG4gICAgY29uc3QgcHJldlN0ZXAgPSB0aGlzLm1pc3Npb25TdGVwO1xuICAgIGlmICh0aGlzLmFjdGl2ZUNvbnN0cmFpbnRzLmhhcygnaGF3a2luZycpICYmIHRoaXMubWlzc2lvblN0ZXAgPT09IDEpIHtcbiAgICAgIHRoaXMubWlzc2lvblN0ZXAgPSAyO1xuICAgICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KHRoaXMuc2NvcmUsIDIwMCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmFjdGl2ZUNvbnN0cmFpbnRzLmhhcygnaGF3a2luZycpICYmIHRoaXMuYWN0aXZlQ29uc3RyYWludHMuaGFzKCdtaWNyb2xlbnNpbmcnKSAmJiB0aGlzLm1pc3Npb25TdGVwIDw9IDIpIHtcbiAgICAgIHRoaXMubWlzc2lvblN0ZXAgPSAzO1xuICAgICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KHRoaXMuc2NvcmUsIDQwMCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmFjdGl2ZUNvbnN0cmFpbnRzLnNpemUgPT09IDMgJiYgdGhpcy5taXNzaW9uU3RlcCA8PSAzKSB7XG4gICAgICB0aGlzLm1pc3Npb25TdGVwID0gNDtcbiAgICAgIHRoaXMuc2NvcmUgPSBNYXRoLm1heCh0aGlzLnNjb3JlLCA2MDApO1xuICAgICAgdGhpcy5zZXRGZWVkYmFjayhcbiAgICAgICAgJ0FsbCAzIGV4Y2x1c2lvbiBjdXJ2ZXMgb3ZlcmxhaWQhIFRoZSBlbWVyYWxkIEFzdGVyb2lkLU1hc3MgV2luZG93ICgxMFx1MDBCOVx1MjA3N1x1MjAxMzEwXHUwMEIyXHUwMEIzIGcpIGlzIGlzb2xhdGVkLicsXG4gICAgICAgICdzdWNjZXNzJyxcbiAgICAgICk7XG4gICAgfVxuICAgIGlmICh0aGlzLm1pc3Npb25TdGVwID4gcHJldlN0ZXApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3RlcENvbXBsZXRlJywgMC42NSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93Q29uY2VwdFBvcHVwKHRhZzogc3RyaW5nLCB0aXRsZTogc3RyaW5nLCBib2R5OiBzdHJpbmcsIHJlYWxXb3JsZDogc3RyaW5nLCBhY2NlbnRDb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0VGFnLnRleHRDb250ZW50ID0gdGFnO1xuICAgIHRoaXMuY29uY2VwdFRhZy5zdHlsZS5jb2xvciA9IGFjY2VudENvbG9yO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gdGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGJvZHk7XG4gICAgdGhpcy5jb25jZXB0UmVhbFdvcmxkLnRleHRDb250ZW50ID0gcmVhbFdvcmxkO1xuICAgIHRoaXMuY29uY2VwdFBvcHVwT3BlbiA9IHRydWU7XG4gIH1cblxuICBwcml2YXRlIHNldEZlZWRiYWNrKHRleHQ6IHN0cmluZywgdG9uZTogJ25ldXRyYWwnIHwgJ3N1Y2Nlc3MnIHwgJ3dhcm4nKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5kYXRhc2V0LnRvbmUgPSB0b25lO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSW5zcGVjdG9yKGxvZ006IG51bWJlciwgbG9nRjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcnVsZWRCeSA9IGdldFJ1bGluZ0NvbnN0cmFpbnRzKGxvZ00sIGxvZ0YsIHRoaXMuYWN0aXZlQ29uc3RyYWludHMpO1xuICAgIGNvbnN0IGluVmlhYmxlID0gcnVsZWRCeS5sZW5ndGggPT09IDAgJiYgaXNJblZpYWJsZUFzdGVyb2lkV2luZG93KGxvZ00sIGxvZ0YpO1xuXG4gICAgdGhpcy5pbnNwZWN0TWFzcy5pbm5lckhUTUwgPSBgJHt0aGlzLmZvcm1hdFBvd2VySHRtbChsb2dNKX0gZ2A7XG4gICAgdGhpcy5pbnNwZWN0RnJhY3Rpb24udGV4dENvbnRlbnQgPSBmb3JtYXREYXJrTWF0dGVyUGVyY2VudChsb2dGKTtcbiAgICB0aGlzLmluc3BlY3RDb21wYXJlLnRleHRDb250ZW50ID0gZGVzY3JpYmVNYXNzQ29tcGFyaXNvbihsb2dNKTtcbiAgICB0aGlzLmluc3BlY3RTaXplLnRleHRDb250ZW50ID0gZGVzY3JpYmVCbGFja0hvbGVTaXplKGxvZ00pO1xuXG4gICAgaWYgKHJ1bGVkQnkubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgZmlyc3QgPSBDT05TVFJBSU5UX0JZX0lEW3J1bGVkQnlbMF1dLnNob3J0TmFtZTtcbiAgICAgIHRoaXMuaW5zcGVjdFN0YXR1cy50ZXh0Q29udGVudCA9IGBSVUxFRCBPVVQgKCR7Zmlyc3R9KWA7XG4gICAgICB0aGlzLmluc3BlY3RTdGF0dXMuZGF0YXNldC5zdGF0dXMgPSAncnVsZWQnO1xuICAgIH0gZWxzZSBpZiAoaW5WaWFibGUgJiYgdGhpcy5hY3RpdmVDb25zdHJhaW50cy5zaXplID09PSAzKSB7XG4gICAgICB0aGlzLmluc3BlY3RTdGF0dXMudGV4dENvbnRlbnQgPSAnVklBQkxFIDEwMCUgRE0gV0lORE9XJztcbiAgICAgIHRoaXMuaW5zcGVjdFN0YXR1cy5kYXRhc2V0LnN0YXR1cyA9ICd2aWFibGUnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmluc3BlY3RTdGF0dXMudGV4dENvbnRlbnQgPSAnVU5TSEFERUQgLyBPUEVOJztcbiAgICAgIHRoaXMuaW5zcGVjdFN0YXR1cy5kYXRhc2V0LnN0YXR1cyA9ICdvcGVuJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNNdXRlTGFiZWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQXVkaW86IE9mZicgOiAnQXVkaW86IE9uJztcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ0F1ZGlvOiBPZmYnIDogJ0F1ZGlvOiBPbic7XG4gIH1cblxuICBwcml2YXRlIHN5bmNVSSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICB0aGlzLmNvbnRyb2xSYWlsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuc2NyZWVuID09PSAndGl0bGUnKTtcblxuICAgIC8vIFN0ZXAgcGlsbCAmIG1pc3Npb24gY2FyZFxuICAgIGNvbnN0IGN1cnJlbnREZWYgPSBNSVNTSU9OX1NURVBTW01hdGgubWluKHRoaXMubWlzc2lvblN0ZXAgLSAxLCBNSVNTSU9OX1NURVBTLmxlbmd0aCAtIDEpXTtcbiAgICB0aGlzLnN0ZXBQaWxsLnRleHRDb250ZW50ID0gdGhpcy5mcmVlRXhwbG9yZVxuICAgICAgPyAnRnJlZSBFeHBsb3JlIE1vZGUnXG4gICAgICA6IGBBdWRpdCBTdGVwICR7dGhpcy5taXNzaW9uU3RlcH0gLyA0YDtcbiAgICB0aGlzLm1pc3Npb25UaXRsZS50ZXh0Q29udGVudCA9IHRoaXMuZnJlZUV4cGxvcmUgPyAnRnJlZSBPYnNlcnZhdG9yeSBFeHBsb3JhdGlvbicgOiBjdXJyZW50RGVmLnRpdGxlO1xuICAgIHRoaXMubWlzc2lvbkluc3RydWN0aW9uLnRleHRDb250ZW50ID0gdGhpcy5mcmVlRXhwbG9yZVxuICAgICAgPyAnVG9nZ2xlIGFueSBjb25zdHJhaW50IGN1cnZlcyBhbmQgdGFwL2hvdmVyIGFueXdoZXJlIG9uIHRoZSBwbG90IHRvIGV4cGxvcmUgUEJIIHBoeXNpY3MuJ1xuICAgICAgOiB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICA/IGN1cnJlbnREZWYudG91Y2hJbnN0cnVjdGlvblxuICAgICAgICA6IGN1cnJlbnREZWYuaW5zdHJ1Y3Rpb247XG4gICAgdGhpcy5taXNzaW9uSGludC50ZXh0Q29udGVudCA9IHRoaXMuZnJlZUV4cGxvcmUgPyAnT3BlbiBHbG9zc2FyeSBhbnl0aW1lIGZvciBLXHUyMDEzMTIgZGVmaW5pdGlvbnMuJyA6IGN1cnJlbnREZWYuaGludDtcblxuICAgIC8vIENvbnN0cmFpbnQgY2FyZHNcbiAgICBmb3IgKGNvbnN0IGMgb2YgQ09OU1RSQUlOVFMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IHRoaXMuY29uc3RyYWludEJ1dHRvbnNbYy5pZF07XG4gICAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmFjdGl2ZUNvbnN0cmFpbnRzLmhhcyhjLmlkKTtcbiAgICAgIGNvbnN0IGlzUmVjb21tZW5kZWQgPSAhdGhpcy5mcmVlRXhwbG9yZSAmJiBjdXJyZW50RGVmLnRhcmdldENvbnN0cmFpbnQgPT09IGMuaWQgJiYgIWFjdGl2ZTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBhY3RpdmUpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3JlY29tbWVuZGVkJywgaXNSZWNvbW1lbmRlZCk7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoYWN0aXZlKSk7XG4gICAgICBjb25zdCBzdGF0ZUJhZGdlID0gYnRuLnF1ZXJ5U2VsZWN0b3IoJy5jb25zdHJhaW50LXN0YXRlJyk7XG4gICAgICBpZiAoc3RhdGVCYWRnZSkge1xuICAgICAgICBzdGF0ZUJhZGdlLnRleHRDb250ZW50ID0gYWN0aXZlID8gJ0FDVElWRScgOiAnT0ZGJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdWJtaXQgQXVkaXQgYnV0dG9uXG4gICAgY29uc3QgY2FuU3VibWl0ID0gdGhpcy5hY3RpdmVDb25zdHJhaW50cy5zaXplID09PSAzICYmIEJvb2xlYW4odGhpcy5wcm9iZT8udmlhYmxlKTtcbiAgICB0aGlzLnN1Ym1pdEJ0bi5kaXNhYmxlZCA9ICFjYW5TdWJtaXQ7XG4gICAgdGhpcy5zdWJtaXRCdG4uY2xhc3NMaXN0LnRvZ2dsZSgncmVhZHknLCBjYW5TdWJtaXQpO1xuXG4gICAgLy8gVHV0b3JpYWwgbW9kYWxcbiAgICB0aGlzLnR1dG9yaWFsTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgISh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMudHV0b3JpYWxBY3RpdmUpKTtcbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgY29uc3QgdFN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsSW5kZXhdO1xuICAgICAgdGhpcy50dXRvcmlhbEJhZGdlLnRleHRDb250ZW50ID0gdFN0ZXAuYmFkZ2U7XG4gICAgICB0aGlzLnR1dG9yaWFsVGl0bGUudGV4dENvbnRlbnQgPSB0U3RlcC50aXRsZTtcbiAgICAgIHRoaXMudHV0b3JpYWxCb2R5LnRleHRDb250ZW50ID0gdFN0ZXAuYm9keTtcbiAgICAgIHRoaXMudHV0b3JpYWxOZXh0QnRuLnRleHRDb250ZW50ID1cbiAgICAgICAgdGhpcy50dXRvcmlhbEluZGV4IDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdOZXh0JyA6ICdCZWdpbiBBdWRpdCc7XG4gICAgfVxuXG4gICAgLy8gQ29uY2VwdCBwb3B1cCAmIEdsb3NzYXJ5ICYgUmVwb3J0IG1vZGFsc1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAnaGlkZGVuJyxcbiAgICAgICEodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmNvbmNlcHRQb3B1cE9wZW4gJiYgIXRoaXMudHV0b3JpYWxBY3RpdmUpLFxuICAgICk7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF0aGlzLmdsb3NzYXJ5T3Blbik7XG4gICAgdGhpcy5yZXBvcnRNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG5cbiAgICB0aGlzLnN5bmNNdXRlTGFiZWxzKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUmVuZGVyU3RhdGUoKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRpbWU6IHRoaXMudGltZSxcbiAgICAgIGFjdGl2ZUNvbnN0cmFpbnRzOiB0aGlzLmFjdGl2ZUNvbnN0cmFpbnRzLFxuICAgICAgcmV2ZWFsUHJvZ3Jlc3M6IHRoaXMucmV2ZWFsUHJvZ3Jlc3MsXG4gICAgICBob3ZlckxvZzogdGhpcy5ob3ZlckxvZyxcbiAgICAgIHByb2JlOiB0aGlzLnByb2JlLFxuICAgICAgaGlnaGxpZ2h0V2luZG93OiB0aGlzLmFjdGl2ZUNvbnN0cmFpbnRzLnNpemUgPT09IDMsXG4gICAgICBpc1RpdGxlU2NyZWVuOiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICAgIGlzQ29hcnNlUG9pbnRlcjogdGhpcy5pc0NvYXJzZVBvaW50ZXIsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gU21vb3RobHkgYW5pbWF0ZSBjb25zdHJhaW50IGN1cnZlIHJldmVhbC9oaWRlIHRyYW5zaXRpb25zXG4gICAgY29uc3Qgc3BlZWQgPSA0LjI7XG4gICAgZm9yIChjb25zdCBjIG9mIENPTlNUUkFJTlRTKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmFjdGl2ZUNvbnN0cmFpbnRzLmhhcyhjLmlkKSA/IDEgOiAwO1xuICAgICAgY29uc3QgY3VyID0gdGhpcy5yZXZlYWxQcm9ncmVzc1tjLmlkXTtcbiAgICAgIGlmIChjdXIgPCB0YXJnZXQpIHtcbiAgICAgICAgdGhpcy5yZXZlYWxQcm9ncmVzc1tjLmlkXSA9IE1hdGgubWluKHRhcmdldCwgY3VyICsgY2xhbXBlZER0ICogc3BlZWQpO1xuICAgICAgfSBlbHNlIGlmIChjdXIgPiB0YXJnZXQpIHtcbiAgICAgICAgdGhpcy5yZXZlYWxQcm9ncmVzc1tjLmlkXSA9IE1hdGgubWF4KHRhcmdldCwgY3VyIC0gY2xhbXBlZER0ICogc3BlZWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdGljayhub3dNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSAobm93TXMgLSB0aGlzLmxhc3RSYWZNcykgLyAxMDAwO1xuICAgIHRoaXMubGFzdFJhZk1zID0gbm93TXM7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuYnVpbGRSZW5kZXJTdGF0ZSgpKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLnRpY2sodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgY3VyTG9nID0gdGhpcy5wcm9iZSA/PyB0aGlzLmhvdmVyTG9nID8/IHsgbG9nTTogMjAsIGxvZ0Y6IC0wLjE1IH07XG4gICAgY29uc3Qgc2NyZWVuUG9zID0gdGhpcy5yZW5kZXJlci5sb2dUb1NjcmVlbihjdXJMb2cubG9nTSwgY3VyTG9nLmxvZ0YpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHNjcmVlblBvcy54KSxcbiAgICAgICAgeTogTWF0aC5yb3VuZChzY3JlZW5Qb3MueSksXG4gICAgICAgIGxvZ006IE51bWJlcihjdXJMb2cubG9nTS50b0ZpeGVkKDIpKSxcbiAgICAgICAgbG9nRjogTnVtYmVyKGN1ckxvZy5sb2dGLnRvRml4ZWQoMikpLFxuICAgICAgfSxcbiAgICAgIG1pc3Npb25TdGVwOiB0aGlzLm1pc3Npb25TdGVwLFxuICAgICAgYWN0aXZlQ29uc3RyYWludHM6IEFycmF5LmZyb20odGhpcy5hY3RpdmVDb25zdHJhaW50cyksXG4gICAgICBwcm9iZVBsYWNlZDogQm9vbGVhbih0aGlzLnByb2JlKSxcbiAgICAgIHByb2JlVmlhYmxlOiBCb29sZWFuKHRoaXMucHJvYmU/LnZpYWJsZSksXG4gICAgICB0dXRvcmlhbEFjdGl2ZTogdGhpcy50dXRvcmlhbEFjdGl2ZSxcbiAgICAgIGZyZWVFeHBsb3JlOiB0aGlzLmZyZWVFeHBsb3JlLFxuICAgICAgcHJvYmVzQXR0ZW1wdGVkOiB0aGlzLnByb2Jlc0F0dGVtcHRlZCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBhcHAgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBhcHAuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgYXBwLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBhcHAucmVuZGVyZXIucmVuZGVyKGFwcC5idWlsZFJlbmRlclN0YXRlKCkpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCk6IHZvaWQge1xuICAgICAgICBhcHAucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIGFwcC5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEF1ZGl0KCk6IHZvaWQge1xuICAgICAgICBhcHAuc3RhcnRBdWRpdChmYWxzZSk7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlQ29uc3RyYWludChpZDogQ29uc3RyYWludElkKTogdm9pZCB7XG4gICAgICAgIGFwcC50b2dnbGVDb25zdHJhaW50KGlkKTtcbiAgICAgIH0sXG4gICAgICBwcm9iZUF0KGxvZ006IG51bWJlciwgbG9nRjogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGFwcC5wcm9iZUF0KGxvZ00sIGxvZ0YpO1xuICAgICAgfSxcbiAgICAgIHN1Ym1pdEF1ZGl0KCk6IHZvaWQge1xuICAgICAgICBhcHAuc3VibWl0QXVkaXQoKTtcbiAgICAgIH0sXG4gICAgICByZXNldEF1ZGl0KCk6IHZvaWQge1xuICAgICAgICBhcHAucmVzZXRBdWRpdCgpO1xuICAgICAgfSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBEYXJrTWF0dGVyQm91bmRzQXBwKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FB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
