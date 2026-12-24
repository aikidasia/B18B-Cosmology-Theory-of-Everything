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
  var SoundController = class {
    audio;
    initialized = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "dark_energy_forecaster_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.initialized) {
        this.initialized = true;
        await this.audio.load({
          bgm: "assets/audio/ambient_cosmos.mp3",
          click: "assets/audio/click.wav",
          ping: "assets/audio/plot_ping.wav",
          tick: "assets/audio/slider_tick.wav",
          calibrate: "assets/audio/calibrate.wav",
          discovery: "assets/audio/discovery.wav",
          alert: "assets/audio/alert.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55, jitter: 0.04 });
    }
    playPing(pitchRate = 1) {
      this.audio.playSfx("ping", { volume: 0.6, rate: pitchRate, jitter: 0.03 });
    }
    playSliderTick() {
      this.audio.playSfx("tick", { volume: 0.35, minGapMs: 75, jitter: 0.05 });
    }
    playCalibrate() {
      this.audio.playSfx("calibrate", { volume: 0.72 });
    }
    playDiscovery() {
      this.audio.playSfx("discovery", { volume: 0.8 });
    }
    playAlert() {
      this.audio.playSfx("alert", { volume: 0.6 });
    }
    toggleMute() {
      this.audio.unlock();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    redshift: {
      id: "redshift",
      term: "Redshift (z)",
      subtitle: "How stretched the starlight is",
      plainEnglish: "As space expands, light traveling from distant galaxies gets stretched into longer, redder wavelengths\u2014like how a siren sounds lower as an ambulance drives away. Higher z means farther away and further back in time!",
      realWorld: "Astronomers measure z by splitting starlight into a rainbow spectrum and checking how far known chemical lines have shifted toward red.",
      accent: "emerald"
    },
    standard_candle: {
      id: "standard_candle",
      term: "Type Ia Supernova (\u201CStandard Candle\u201D)",
      subtitle: "A cosmic lightbulb with known brightness",
      plainEnglish: "When a white dwarf star hits an exact mass limit and explodes, it always shines with nearly the same true brightness. If one looks dimmer (higher \u03BC), we know it MUST be farther away!",
      realWorld: "In 1998, two competing teams used these exploding stars as cosmic yardsticks\u2014and were shocked to find distant ones 20\u201325% dimmer than gravity predicted.",
      accent: "emerald"
    },
    haze_errors: {
      id: "haze_errors",
      term: "Atmospheric Haze & Error Bars (\xB1\u03C3)",
      subtitle: "Measuring how certain each data point is",
      plainEnglish: "Vertical error bars show the \u201Cuncertainty range\u201D of a measurement. Earth\u2019s atmosphere and cosmic dust blur faint starlight, making bars tall. Calibration corrects for haze; extreme dust outliers should be excluded!",
      realWorld: "Real observatories shoot laser guide stars and compare multiple color filters to subtract atmospheric haze and interstellar dust.",
      accent: "crimson"
    },
    dark_energy: {
      id: "dark_energy",
      term: "Dark Energy (\u03A9\u039B \u2248 68\u201370%)",
      subtitle: "The mysterious push accelerating space",
      plainEnglish: "Gravity acts like a brake, pulling galaxies together. Yet distant supernovae are farther away than a braking universe allows! Something unseen\u2014Dark Energy\u2014makes up ~68% of the universe and speeds expansion up.",
      realWorld: "Raising \u03A9\u039B bends the Hubble curve upward at high redshift, matching the faint distant supernovae that earned the 2011 Nobel Prize in Physics.",
      accent: "emerald"
    },
    equation_of_state: {
      id: "equation_of_state",
      term: "Equation of State (w) & DESI Hints",
      subtitle: "Is Dark Energy constant or changing?",
      plainEnglish: "The number w describes how Dark Energy behaves as space grows. If w = -1.00, it is a rock-solid constant. Recent DESI sky-survey hints suggest w might be slightly above -1 (around -0.82), meaning Dark Energy could slowly weaken!",
      realWorld: "DESI maps millions of galaxies in 3D to test whether Dark Energy is Einstein\u2019s cosmological constant or a brand-new evolving force.",
      accent: "amber"
    },
    residuals: {
      id: "residuals",
      term: "Residual Plot (\u0394\u03BC)",
      subtitle: "Zooming in on model errors",
      plainEnglish: "The bottom strip subtracts your curve from each supernova. When your model is right, all 40 stars scatter evenly around the flat 0.0 line. If stars float above zero, they are dimmer than your model predicts!",
      realWorld: "Data scientists and cosmologists rely on residual plots because tiny curvature differences jump out clearly once the main slope is removed.",
      accent: "emerald"
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: "axes",
      targetSelector: "#diagram-stage",
      title: "1. Welcome to the Hubble Diagram",
      body: "Every emerald dot is a real-style exploding star (Type Ia Supernova). Left-to-right shows Redshift z (distance & time). Bottom-to-top shows Apparent Dimness \u03BC (higher = dimmer & farther away).",
      tip: "Notice the bottom Residual Strip: a great model flattens all stars near the 0.0 line!"
    },
    {
      id: "points",
      targetSelector: "#diagram-stage",
      title: "2. Inspect 40 Standard Candles",
      body: "Click or tap any supernova dot on the chart to inspect its redshift, brightness, and telescope notes. Red/amber vertical bars mark noisy data blurred by atmospheric haze or dust.",
      tip: "You can also scroll/pinch to zoom and drag to pan the chart."
    },
    {
      id: "haze",
      targetSelector: "#btn-calibrate-haze",
      title: "3. Haze Calibration & Error Checks",
      body: "Use the Haze Calibration tool to clean atmospheric blur from noisy supernovae, tightening their error bars. Watch out for 3 crimson Dust Outliers\u2014inspect and exclude them for a razor-sharp fit!",
      tip: "Clean data lets you tell subtle cosmic models apart."
    },
    {
      id: "controls",
      targetSelector: "#model-controls",
      title: "4. Fit the Cosmos (\u03A9m, \u03A9\u039B, w)",
      body: 'Try the "Gravity Only" preset first\u2014notice how distant supernovae sit ABOVE the curve (dimmer than expected!). Then raise Dark Energy (\u03A9\u039B) and tune Matter (\u03A9m) to thread your curve right through the data.',
      tip: "In Mission 3, you will unlock the w slider to test modern DESI hints!"
    },
    {
      id: "meter",
      targetSelector: "#fit-meter-card",
      title: "5. Track Fit Accuracy (\u03C7\xB2)",
      body: "Your Fit Accuracy meter updates live using reduced chi-squared (\u03C7\xB2/dof). Reach 90%+ accuracy to complete each Cosmologist Mission and rediscover our accelerating universe!",
      tip: "Tap Glossary anytime for plain-English definitions."
    }
  ];
  var MISSIONS = [
    {
      stage: 1,
      title: "Stage 1: Test 1998 Gravity",
      shortGoal: 'Test "Gravity Only" & inspect a distant supernova (z > 0.5)',
      description: 'In 1998, astronomers expected gravity to slow expansion. Select the "Gravity Only" preset and tap any distant supernova (z > 0.5) to see why it looks mysteriously dimmer than predicted!',
      rewardTitle: "Anomaly Spotted!",
      rewardSummary: "Every distant supernova floats above the Gravity-Only curve\u2014they are ~25% dimmer and farther away than a decelerating universe allows!"
    },
    {
      stage: 2,
      title: "Stage 2: Discover Dark Energy",
      shortGoal: "Calibrate haze, exclude outliers, & reach \u2265 90% Fit Accuracy",
      description: "Run Haze Calibration to tighten error bars, filter out the crimson Dust Outliers, and tune Matter (\u03A9m) + Dark Energy (\u03A9\u039B) until your curve achieves \u2265 90% Fit Accuracy!",
      rewardTitle: "Cosmic Acceleration Confirmed!",
      rewardSummary: "With ~30% Matter and ~70% Dark Energy (w = -1), your curve threads all supernovae! You just rediscovered the accelerating universe."
    },
    {
      stage: 3,
      title: "Stage 3: DESI Frontier (Evolving w?)",
      shortGoal: "Switch to DESI Dataset & tune w to reach \u2265 92% Fit Accuracy",
      description: "Modern DESI observations hint Dark Energy might slowly weaken over time (w \u2260 -1). Load the DESI Dataset and tune the Equation of State (w) slider alongside \u03A9m and \u03A9\u039B to reach \u2265 92% Fit Accuracy!",
      rewardTitle: "Frontier Cosmologist!",
      rewardSummary: "By allowing w \u2248 -0.82, your model captures the subtle high-redshift shift\u2014connecting the 1998 breakthrough to today\u2019s cutting-edge Dark Energy mystery!"
    }
  ];

  // src/cosmology.ts
  var DH_MPC = 299792.458 / 70;
  var PRESET_MODELS = {
    gravity: {
      name: "Gravity Only",
      label: "Decelerating Universe (1998 Expectation)",
      params: { omegaM: 1, omegaL: 0, w: -1 }
    },
    open: {
      name: "Low-Matter Coasting",
      label: "Empty / Coasting Universe (No Dark Energy)",
      params: { omegaM: 0.3, omegaL: 0, w: -1 }
    },
    lambdaCDM: {
      name: "Dark Energy (\u039BCDM)",
      label: "Accelerating Universe (Constant w = -1)",
      params: { omegaM: 0.3, omegaL: 0.7, w: -1 }
    },
    desi: {
      name: "DESI Evolving Hint",
      label: "Slowly Weakening Dark Energy (w = -0.82)",
      params: { omegaM: 0.31, omegaL: 0.69, w: -0.82 }
    }
  };
  function evalE(z, omegaM, omegaL, w) {
    const zp1 = 1 + z;
    const omegaK = 1 - omegaM - omegaL;
    const matterTerm = omegaM * zp1 * zp1 * zp1;
    const deTerm = omegaL * Math.pow(zp1, 3 * (1 + w));
    const curvTerm = omegaK * zp1 * zp1;
    const e2 = matterTerm + deTerm + curvTerm;
    return Math.sqrt(Math.max(0.02, e2));
  }
  function distanceModulus(z, params) {
    const zSafe = Math.max(2e-3, z);
    const { omegaM, omegaL, w } = params;
    const N = 24;
    const h = zSafe / N;
    let sum = 1 / evalE(0, omegaM, omegaL, w) + 1 / evalE(zSafe, omegaM, omegaL, w);
    for (let i = 1; i < N; i++) {
      const zi = i * h;
      sum += (i % 2 === 0 ? 2 : 4) / evalE(zi, omegaM, omegaL, w);
    }
    const chi = h / 3 * sum;
    const omegaK = 1 - omegaM - omegaL;
    let dm;
    if (Math.abs(omegaK) < 1e-4) {
      dm = DH_MPC * chi;
    } else if (omegaK > 0) {
      const sq = Math.sqrt(omegaK);
      dm = DH_MPC / sq * Math.sinh(sq * chi);
    } else {
      const sq = Math.sqrt(-omegaK);
      const arg = Math.min(Math.PI * 0.92, sq * chi);
      dm = DH_MPC / sq * Math.sin(arg);
    }
    const dL = Math.max(1, (1 + zSafe) * dm);
    return 5 * Math.log10(dL) + 25;
  }
  function getSupernovaObs(sn, mode) {
    const rawMu = mode === "1998" ? sn.muRaw : sn.muDesiRaw;
    const cleanMu = mode === "1998" ? sn.muClean : sn.muDesiClean;
    const t = sn.calibAnim;
    return {
      mu: rawMu + (cleanMu - rawMu) * t,
      sigma: sn.sigmaRaw + (sn.sigmaClean - sn.sigmaRaw) * t
    };
  }
  function evaluateFit(supernovae, params, mode) {
    let chi2 = 0;
    let activeCount = 0;
    let calibratedCount = 0;
    let hazeRemaining = 0;
    let outliersExcluded = 0;
    let highZSum = 0;
    let highZCount = 0;
    for (const sn of supernovae) {
      if (sn.calibrated) calibratedCount++;
      if (sn.hazeLevel !== "clear" && !sn.calibrated && !sn.excluded) {
        hazeRemaining++;
      }
      if (sn.isOutlier && sn.excluded) {
        outliersExcluded++;
      }
      if (sn.excluded) continue;
      const { mu, sigma } = getSupernovaObs(sn, mode);
      const modelMu = distanceModulus(sn.z, params);
      const diff = mu - modelMu;
      const pull = diff / sigma;
      chi2 += pull * pull;
      activeCount++;
      if (sn.z >= 0.5) {
        highZSum += diff;
        highZCount++;
      }
    }
    const dof = Math.max(1, activeCount - 2);
    const chi2Reduced = chi2 / dof;
    const meanHighZResidual = highZCount > 0 ? highZSum / highZCount : 0;
    let fitScore = Math.round(100 * Math.exp(-0.42 * Math.max(0, chi2Reduced - 0.88)));
    if (hazeRemaining > 0 && fitScore > 88) {
      fitScore = Math.max(82, fitScore - Math.min(8, Math.ceil(hazeRemaining * 0.7)));
    }
    fitScore = Math.max(0, Math.min(100, fitScore));
    let verdict = "poor";
    let verdictLabel = "POOR FIT";
    if (fitScore >= 90) {
      verdict = "excellent";
      verdictLabel = "EXCELLENT FIT";
    } else if (fitScore >= 68) {
      verdict = "close";
      verdictLabel = "CLOSE FIT";
    }
    return {
      chi2,
      chi2Reduced,
      fitScore,
      activeCount,
      calibratedCount,
      hazeRemaining,
      outliersExcluded,
      meanHighZResidual,
      verdict,
      verdictLabel
    };
  }
  function describeUniverseState(params) {
    const { omegaM, omegaL, w } = params;
    const q0 = omegaM * 0.5 + omegaL * (1 + 3 * w) * 0.5;
    if (omegaL < 0.08) {
      return {
        title: "Gravity-Dominated (Decelerating)",
        detail: "Gravity pulls galaxies inward, slowing cosmic expansion over time.",
        tone: "crimson"
      };
    }
    if (q0 > 0.05) {
      return {
        title: "Still Slowing Down",
        detail: "Matter gravity outweighs Dark Energy\u2014expansion is still decelerating.",
        tone: "amber"
      };
    }
    if (Math.abs(w + 1) > 0.08) {
      return {
        title: w > -1 ? "Accelerating (Weakening Dark Energy)" : "Accelerating (Phantom Dark Energy)",
        detail: w > -1 ? `w = ${w.toFixed(2)} tests DESI-style hints that Dark Energy may slowly fade over cosmic time.` : `w = ${w.toFixed(2)} models Dark Energy growing even stronger as space expands.`,
        tone: "amber"
      };
    }
    return {
      title: "Accelerating Cosmos (\u039BCDM)",
      detail: `Dark Energy (${Math.round(omegaL * 100)}%) pushes space apart faster and faster!`,
      tone: "emerald"
    };
  }

  // src/data/supernovae.ts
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
  function randNormal(rng) {
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
  var HOST_GALAXIES = [
    "NGC 4526",
    "ESO 325-G4",
    "UGC 9391",
    "MCG +01-32",
    "PGC 51204",
    "IC 2163",
    "SDSS J1412",
    "GOODS-N 88",
    "COSMOS-412",
    "UDF-1904",
    "AEGIS-77",
    "EGS-219",
    "SXDS-503",
    "DESI-G104",
    "CANDELS-19",
    "MACS-J07",
    "Abell 1689-B",
    "CL 0024-9",
    "HDF-N 44",
    "HUDF-309"
  ];
  var TELESCOPES = [
    "Cerro Tololo 4m",
    "Keck Deep Imager",
    "Space Telescope WFPC",
    "Very Large Array Opt.",
    "DESI Spectrograph",
    "Subaru Prime Focus"
  ];
  var REDSHIFTS = [
    0.014,
    0.021,
    0.029,
    0.038,
    0.049,
    0.062,
    0.078,
    0.095,
    0.118,
    0.145,
    0.176,
    0.21,
    0.248,
    0.285,
    0.322,
    0.36,
    0.398,
    0.435,
    0.47,
    0.505,
    0.54,
    0.578,
    0.615,
    0.652,
    0.69,
    0.728,
    0.765,
    0.802,
    0.84,
    0.878,
    0.915,
    0.952,
    0.988,
    1.022,
    1.055,
    1.088,
    1.118,
    1.142,
    1.165,
    1.185
  ];
  var SN_CODES = [
    "SN 1995ac",
    "SN 1996bo",
    "SN 1997bq",
    "SN 1998aq",
    "SN 1998bu",
    "SN 1999ee",
    "SN 1999aw",
    "SN 1997ap",
    "SN 1997ce",
    "SN 1998ba",
    "SN 1998bi",
    "SN 1997ck",
    "SN 1997ez",
    "SN 1998ay",
    "SN 1998be",
    "SN 1997eq",
    "SN 1997ff",
    "SN 1998ax",
    "SN 1998aw",
    "SN 1998I",
    "SN 1998M",
    "SN 1999ff",
    "SN 1999fj",
    "SN 1999fn",
    "SN 1999fw",
    "SN 2000fr",
    "SN 2001fo",
    "SN 2002dd",
    "SN 2002fw",
    "SN 2002hp",
    "SN 2003eq",
    "SN 2003ak",
    "SN 2003dy",
    "SN 2004ey",
    "SN 2005ir",
    "SN 2006oa",
    "SN 2023ds",
    "SN 2024de",
    "SN 2024si",
    "SN 2024uv"
  ];
  var MODERATE_HAZE_INDICES = /* @__PURE__ */ new Set([9, 14, 18, 22, 26, 30, 34, 37]);
  var HEAVY_HAZE_INDICES = /* @__PURE__ */ new Set([16, 24, 32, 38]);
  var OUTLIER_INDICES = /* @__PURE__ */ new Set([19, 28, 36]);
  var TRUE_1998 = { omegaM: 0.3, omegaL: 0.7, w: -1 };
  var TRUE_DESI = { omegaM: 0.31, omegaL: 0.69, w: -0.82 };
  function createSupernovaDataset() {
    const rng = mulberry32(19980924);
    const list = [];
    for (let i = 0; i < 40; i++) {
      const z = REDSHIFTS[i];
      const name = SN_CODES[i];
      const hostGalaxy = HOST_GALAXIES[i % HOST_GALAXIES.length];
      const telescope = TELESCOPES[i % TELESCOPES.length];
      const isOutlier = OUTLIER_INDICES.has(i);
      let hazeLevel = "clear";
      if (HEAVY_HAZE_INDICES.has(i) || isOutlier) {
        hazeLevel = "heavy";
      } else if (MODERATE_HAZE_INDICES.has(i)) {
        hazeLevel = "moderate";
      }
      const true1998 = distanceModulus(z, TRUE_1998);
      const trueDesi = distanceModulus(z, TRUE_DESI);
      const sigmaClean = Number((0.11 + z * 0.07 + rng() * 0.03).toFixed(3));
      const intrinsicNoise = randNormal(rng) * sigmaClean * 0.62;
      let hazeBias = 0;
      let sigmaRaw = sigmaClean;
      if (isOutlier) {
        hazeBias = (i % 2 === 0 ? 1 : -1) * (0.72 + rng() * 0.25);
        sigmaRaw = Number((sigmaClean + 0.32).toFixed(3));
      } else if (hazeLevel === "heavy") {
        hazeBias = (rng() > 0.35 ? 1 : -1) * (0.36 + rng() * 0.16);
        sigmaRaw = Number((sigmaClean + 0.24).toFixed(3));
      } else if (hazeLevel === "moderate") {
        hazeBias = (rng() > 0.4 ? 1 : -1) * (0.2 + rng() * 0.12);
        sigmaRaw = Number((sigmaClean + 0.15).toFixed(3));
      }
      const outlierResidual = isOutlier ? hazeBias * 0.78 : 0;
      const muClean = Number((true1998 + intrinsicNoise + outlierResidual).toFixed(3));
      const muRaw = Number((true1998 + intrinsicNoise + hazeBias).toFixed(3));
      const muDesiClean = Number((trueDesi + intrinsicNoise * 0.72 + outlierResidual).toFixed(3));
      const muDesiRaw = Number((trueDesi + intrinsicNoise * 0.72 + hazeBias).toFixed(3));
      let note = "";
      if (isOutlier) {
        note = "Dust Outlier Alert: Thick galaxy dust clouds severely warped this star\u2019s brightness. Exclude it from the fit so it doesn\u2019t skew your curve!";
      } else if (hazeLevel === "heavy") {
        note = "Heavy Atmospheric Haze: Earth\u2019s upper atmosphere blurred this faint light. Run Haze Calibration to shrink its error bar and recover true brightness.";
      } else if (hazeLevel === "moderate") {
        note = "Moderate Sky Haze: Slight atmospheric scattering widened the error margin. Calibrating haze will tighten this measurement.";
      } else if (z < 0.1) {
        note = "Nearby Anchor: Close enough that gravity and Dark Energy barely differ here\u2014anchors the starting slope of the Hubble curve.";
      } else if (z > 0.85) {
        note = "Deep-Space Standard Candle: Exploded over 7 billion years ago! Its extra dimness is key evidence that cosmic expansion sped up.";
      } else {
        note = "Clean Spectrum: Crisp Type Ia light curve with low uncertainty\u2014ideal for distinguishing decelerating vs. accelerating expansion.";
      }
      list.push({
        id: i + 1,
        name,
        z,
        muRaw,
        muClean,
        muDesiRaw,
        muDesiClean,
        sigmaRaw,
        sigmaClean,
        hazeLevel,
        isOutlier,
        hostGalaxy,
        telescope,
        note,
        calibrated: hazeLevel === "clear",
        excluded: false,
        inspected: false,
        calibAnim: hazeLevel === "clear" ? 1 : 0
      });
    }
    return list;
  }

  // src/diagram.ts
  var DEFAULT_VIEW = {
    zMin: 0,
    zMax: 1.25,
    muMin: 33.4,
    muMax: 45.4
  };
  var HubbleDiagram = class {
    canvas;
    ctx;
    bgImage = null;
    bgLoaded = false;
    view = { ...DEFAULT_VIEW };
    stars = [];
    time = 0;
    // Calibration scanline animation (0 = inactive, >0..1 = sweeping left to right)
    scanProgress = -1;
    // Pointer interaction state
    isDragging = false;
    dragMoved = false;
    dragStartX = 0;
    dragStartY = 0;
    dragStartView = { ...DEFAULT_VIEW };
    hoveredId = null;
    // Cached layout rects in CSS pixels
    width = 800;
    height = 520;
    mainRect = { x: 64, y: 24, w: 710, h: 330 };
    resRect = { x: 64, y: 384, w: 710, h: 96 };
    // Callbacks
    onSelectSupernova;
    getSupernovae;
    getParams;
    getDatasetMode;
    getSelectedId;
    getShowPresets;
    constructor(canvas, opts) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
      this.onSelectSupernova = opts.onSelectSupernova;
      this.getSupernovae = opts.getSupernovae;
      this.getParams = opts.getParams;
      this.getDatasetMode = opts.getDatasetMode;
      this.getSelectedId = opts.getSelectedId;
      this.getShowPresets = opts.getShowPresets;
      for (let i = 0; i < 48; i++) {
        this.stars.push({
          x: i * 73.13 % 100 / 100,
          y: i * 41.77 % 100 / 100,
          r: 0.7 + i % 3 * 0.45,
          alpha: 0.15 + i * 19 % 45 / 100,
          speed: 2e-3 + i % 5 * 8e-4
        });
      }
      const img = new Image();
      img.onload = () => {
        this.bgImage = img;
        this.bgLoaded = true;
      };
      img.src = "assets/bg_observatory.png";
      this.bindEvents();
      this.resize();
    }
    triggerScanSweep() {
      this.scanProgress = 0;
    }
    resetView() {
      this.view = { ...DEFAULT_VIEW };
    }
    zoomBy(factor) {
      const zCenter = (this.view.zMin + this.view.zMax) * 0.5;
      const muCenter = (this.view.muMin + this.view.muMax) * 0.5;
      const zSpan = Math.max(0.22, Math.min(1.3, (this.view.zMax - this.view.zMin) * factor));
      const muSpan = Math.max(2.4, Math.min(13, (this.view.muMax - this.view.muMin) * factor));
      this.view.zMin = Math.max(-0.02, zCenter - zSpan * 0.5);
      this.view.zMax = Math.min(1.3, this.view.zMin + zSpan);
      this.view.muMin = Math.max(32.5, muCenter - muSpan * 0.5);
      this.view.muMax = Math.min(46.5, this.view.muMin + muSpan);
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const compact = this.width < 520 || this.height < 340;
      const padLeft = compact ? 48 : 66;
      const padRight = compact ? 14 : 24;
      const padTop = compact ? 18 : 26;
      const padBottom = compact ? 30 : 38;
      const gap = compact ? 22 : 30;
      const availH = Math.max(120, this.height - padTop - padBottom - gap);
      const mainH = Math.round(availH * 0.72);
      const resH = Math.max(44, availH - mainH);
      const plotW = Math.max(120, this.width - padLeft - padRight);
      this.mainRect = { x: padLeft, y: padTop, w: plotW, h: mainH };
      this.resRect = { x: padLeft, y: padTop + mainH + gap, w: plotW, h: resH };
    }
    update(dt) {
      this.time += dt;
      if (this.scanProgress >= 0) {
        this.scanProgress += dt * 1.45;
        if (this.scanProgress > 1.15) {
          this.scanProgress = -1;
        }
      }
      const sns = this.getSupernovae();
      for (const sn of sns) {
        const target = sn.calibrated ? 1 : 0;
        if (sn.calibAnim !== target) {
          const diff = target - sn.calibAnim;
          sn.calibAnim += diff * Math.min(1, dt * 7.5);
          if (Math.abs(target - sn.calibAnim) < 5e-3) {
            sn.calibAnim = target;
          }
        }
      }
    }
    zToX(z) {
      const t = (z - this.view.zMin) / (this.view.zMax - this.view.zMin);
      return this.mainRect.x + t * this.mainRect.w;
    }
    muToY(mu) {
      const t = (mu - this.view.muMin) / (this.view.muMax - this.view.muMin);
      return this.mainRect.y + this.mainRect.h - t * this.mainRect.h;
    }
    resToY(deltaMu) {
      const maxRes = 1.15;
      const clamped = Math.max(-maxRes, Math.min(maxRes, deltaMu));
      const t = (clamped + maxRes) / (2 * maxRes);
      return this.resRect.y + this.resRect.h - t * this.resRect.h;
    }
    render() {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      ctx.fillStyle = "#090D12";
      ctx.fillRect(0, 0, W, H);
      if (this.bgLoaded && this.bgImage) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        const imgRatio = this.bgImage.width / this.bgImage.height;
        const canvasRatio = W / H;
        let dw = W;
        let dh = H;
        let dx = 0;
        let dy = 0;
        if (canvasRatio > imgRatio) {
          dh = W / imgRatio;
          dy = (H - dh) * 0.5;
        } else {
          dw = H * imgRatio;
          dx = (W - dw) * 0.5;
        }
        ctx.drawImage(this.bgImage, dx, dy, dw, dh);
        ctx.restore();
      }
      ctx.save();
      for (const s of this.stars) {
        const sx = (s.x + this.time * s.speed * 0.12) % 1 * W;
        const sy = s.y * H;
        const twinkle = 0.7 + 0.3 * Math.sin(this.time * 1.8 + s.x * 20);
        ctx.fillStyle = `rgba(167, 243, 208, ${s.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const m = this.mainRect;
      const r = this.resRect;
      this.drawPanelPlate(m.x, m.y, m.w, m.h);
      this.drawPanelPlate(r.x, r.y, r.w, r.h);
      this.drawMainGrid();
      this.drawResidualGrid();
      ctx.save();
      ctx.beginPath();
      ctx.rect(m.x + 1, m.y + 1, m.w - 2, m.h - 2);
      ctx.clip();
      const presets = this.getShowPresets();
      if (presets.gravity) {
        this.drawCosmologyCurve(PRESET_MODELS.gravity.params, "rgba(239, 68, 68, 0.72)", 2, [6, 5], "Gravity Only");
      }
      if (presets.lambda) {
        this.drawCosmologyCurve(PRESET_MODELS.lambdaCDM.params, "rgba(52, 211, 153, 0.5)", 1.8, [4, 4], "\u039BCDM (w=-1)");
      }
      const activeParams = this.getParams();
      this.drawCosmologyCurve(activeParams, "#10B981", 3, [], "Your Model", true);
      this.drawSupernovaeMain();
      if (this.scanProgress >= 0 && this.scanProgress <= 1.05) {
        const sx = m.x + this.scanProgress * m.w;
        const grad = ctx.createLinearGradient(sx - 60, 0, sx + 12, 0);
        grad.addColorStop(0, "rgba(16, 185, 129, 0)");
        grad.addColorStop(0.8, "rgba(16, 185, 129, 0.22)");
        grad.addColorStop(1, "rgba(52, 211, 153, 0.85)");
        ctx.fillStyle = grad;
        ctx.fillRect(sx - 60, m.y, 72, m.h);
      }
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      ctx.clip();
      this.drawSupernovaeResiduals();
      ctx.restore();
      this.drawAxisLabels();
      if (this.hoveredId !== null) {
        this.drawHoverTooltip(this.hoveredId);
      }
    }
    drawPanelPlate(x, y, w, h) {
      const ctx = this.ctx;
      ctx.fillStyle = "rgba(11, 17, 24, 0.84)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.26)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
    drawMainGrid() {
      const ctx = this.ctx;
      const m = this.mainRect;
      const compact = this.width < 520;
      ctx.save();
      ctx.font = compact ? '10px "SpaceMono", monospace' : '11px "SpaceMono", monospace';
      ctx.fillStyle = "#8FA6B8";
      const zStep = this.view.zMax - this.view.zMin < 0.55 ? 0.1 : 0.2;
      const zStart = Math.ceil(this.view.zMin / zStep) * zStep;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let z = zStart; z <= this.view.zMax + 1e-3; z += zStep) {
        const x = this.zToX(z);
        if (x < m.x + 4 || x > m.x + m.w - 4) continue;
        ctx.strokeStyle = "rgba(30, 45, 61, 0.85)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, m.y);
        ctx.lineTo(x, m.y + m.h);
        ctx.stroke();
        ctx.fillText(z.toFixed(1), x, m.y + m.h + 5);
      }
      const muStep = this.view.muMax - this.view.muMin < 5 ? 1 : 2;
      const muStart = Math.ceil(this.view.muMin / muStep) * muStep;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let mu = muStart; mu <= this.view.muMax + 1e-3; mu += muStep) {
        const y = this.muToY(mu);
        if (y < m.y + 4 || y > m.y + m.h - 4) continue;
        ctx.strokeStyle = "rgba(30, 45, 61, 0.85)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(m.x, y);
        ctx.lineTo(m.x + m.w, y);
        ctx.stroke();
        ctx.fillText(mu.toFixed(0), m.x - 8, y);
      }
      ctx.restore();
    }
    drawResidualGrid() {
      const ctx = this.ctx;
      const r = this.resRect;
      const compact = this.width < 520;
      ctx.save();
      ctx.font = compact ? '9px "SpaceMono", monospace' : '10px "SpaceMono", monospace';
      const y0 = this.resToY(0);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.55)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(r.x, y0);
      ctx.lineTo(r.x + r.w, y0);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const val of [-0.5, 0.5]) {
        const y = this.resToY(val);
        ctx.strokeStyle = "rgba(30, 45, 61, 0.7)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(r.x, y);
        ctx.lineTo(r.x + r.w, y);
        ctx.stroke();
      }
      ctx.fillStyle = "#8FA6B8";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText("+0.5", r.x - 8, this.resToY(0.5));
      ctx.fillText("0.0", r.x - 8, y0);
      ctx.fillText("-0.5", r.x - 8, this.resToY(-0.5));
      ctx.fillStyle = "rgba(143, 166, 184, 0.85)";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("RESIDUALS \u0394\u03BC (obs \u2212 model)  \u2022  Above 0 = Dimmer than predicted", r.x + 8, r.y + 5);
      ctx.restore();
    }
    drawCosmologyCurve(params, color, lineWidth, dash, label, glow = false) {
      const ctx = this.ctx;
      const steps = 110;
      const zMin = Math.max(8e-3, this.view.zMin);
      const zMax = Math.max(zMin + 0.05, this.view.zMax);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.setLineDash(dash);
      if (glow) {
        ctx.shadowColor = "rgba(16, 185, 129, 0.65)";
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      let lastX = 0;
      let lastY = 0;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const z = zMin + t * (zMax - zMin);
        const mu = distanceModulus(z, params);
        const x = this.zToX(z);
        const y = this.muToY(mu);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        if (i === Math.floor(steps * 0.86)) {
          lastX = x;
          lastY = y;
        }
      }
      ctx.stroke();
      if (label && this.width >= 420) {
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);
        ctx.font = 'bold 11px "ChakraPetch", sans-serif';
        ctx.fillStyle = color;
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        const yOff = label === "Gravity Only" ? 16 : -7;
        ctx.fillText(label, Math.min(this.mainRect.x + this.mainRect.w - 8, lastX + 40), lastY + yOff);
      }
      ctx.restore();
    }
    drawSupernovaeMain() {
      const ctx = this.ctx;
      const sns = this.getSupernovae();
      const mode = this.getDatasetMode();
      const selectedId = this.getSelectedId();
      for (const sn of sns) {
        const { mu, sigma } = getSupernovaObs(sn, mode);
        const x = this.zToX(sn.z);
        const y = this.muToY(mu);
        const yTop = this.muToY(mu + sigma);
        const yBot = this.muToY(mu - sigma);
        const isSelected = sn.id === selectedId;
        const isHovered = sn.id === this.hoveredId;
        let dotColor = "#34D399";
        let barColor = "rgba(52, 211, 153, 0.55)";
        if (sn.excluded) {
          dotColor = "#64748B";
          barColor = "rgba(100, 116, 139, 0.25)";
        } else if (sn.isOutlier) {
          dotColor = "#EF4444";
          barColor = "rgba(239, 68, 68, 0.78)";
        } else if (!sn.calibrated && sn.hazeLevel === "heavy") {
          dotColor = "#EF4444";
          barColor = "rgba(239, 68, 68, 0.72)";
        } else if (!sn.calibrated && sn.hazeLevel === "moderate") {
          dotColor = "#F59E0B";
          barColor = "rgba(245, 158, 11, 0.72)";
        }
        ctx.save();
        ctx.strokeStyle = barColor;
        ctx.lineWidth = isSelected || isHovered ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(x, yTop);
        ctx.lineTo(x, yBot);
        ctx.moveTo(x - 3.5, yTop);
        ctx.lineTo(x + 3.5, yTop);
        ctx.moveTo(x - 3.5, yBot);
        ctx.lineTo(x + 3.5, yBot);
        ctx.stroke();
        if (isSelected) {
          const pulse = 9 + Math.sin(this.time * 5.2) * 2.5;
          ctx.strokeStyle = "#34D399";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(x, y, pulse, 0, Math.PI * 2);
          ctx.stroke();
        }
        const r = isSelected ? 5.6 : isHovered ? 5.2 : 4.2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        if (sn.excluded) {
          ctx.fillStyle = "#090D12";
          ctx.fill();
          ctx.strokeStyle = "#64748B";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else {
          ctx.fillStyle = dotColor;
          ctx.shadowColor = dotColor;
          ctx.shadowBlur = isSelected ? 12 : 5;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#090D12";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    drawSupernovaeResiduals() {
      const ctx = this.ctx;
      const sns = this.getSupernovae();
      const params = this.getParams();
      const mode = this.getDatasetMode();
      const selectedId = this.getSelectedId();
      for (const sn of sns) {
        const { mu, sigma } = getSupernovaObs(sn, mode);
        const modelMu = distanceModulus(sn.z, params);
        const diff = mu - modelMu;
        const x = this.zToX(sn.z);
        const y = this.resToY(diff);
        const yTop = this.resToY(diff + sigma);
        const yBot = this.resToY(diff - sigma);
        const isSelected = sn.id === selectedId;
        let color = "#34D399";
        if (sn.excluded) color = "rgba(100, 116, 139, 0.35)";
        else if (sn.isOutlier || !sn.calibrated && sn.hazeLevel === "heavy") color = "#EF4444";
        else if (!sn.calibrated && sn.hazeLevel === "moderate") color = "#F59E0B";
        ctx.save();
        ctx.strokeStyle = sn.excluded ? "rgba(100,116,139,0.22)" : color;
        ctx.globalAlpha = sn.excluded ? 0.45 : 0.65;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, yTop);
        ctx.lineTo(x, yBot);
        ctx.stroke();
        ctx.globalAlpha = sn.excluded ? 0.45 : 1;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, isSelected ? 4.4 : 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    drawAxisLabels() {
      const ctx = this.ctx;
      const m = this.mainRect;
      const r = this.resRect;
      const compact = this.width < 520;
      ctx.save();
      ctx.fillStyle = "#B8D0DF";
      ctx.font = compact ? 'bold 11px "ChakraPetch", sans-serif' : 'bold 12px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        "REDSHIFT z  (Cosmic Stretch & Distance Back in Time \u2192)",
        r.x + r.w * 0.5,
        this.height - 6
      );
      ctx.save();
      ctx.translate(compact ? 14 : 18, m.y + m.h * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("DIMNESS  (Distance Modulus \u03BC \u2191)", 0, 0);
      ctx.restore();
      ctx.restore();
    }
    drawHoverTooltip(id) {
      const sn = this.getSupernovae().find((s) => s.id === id);
      if (!sn) return;
      const mode = this.getDatasetMode();
      const { mu, sigma } = getSupernovaObs(sn, mode);
      const x = this.zToX(sn.z);
      const y = this.muToY(mu);
      const ctx = this.ctx;
      const label = `${sn.name}  z=${sn.z.toFixed(2)}  \u03BC=${mu.toFixed(2)}\xB1${sigma.toFixed(2)}`;
      ctx.save();
      ctx.font = '11px "SpaceMono", monospace';
      const tw = ctx.measureText(label).width + 18;
      const th = 26;
      const tx = Math.min(this.mainRect.x + this.mainRect.w - tw - 6, Math.max(this.mainRect.x + 6, x - tw * 0.5));
      const ty = Math.max(this.mainRect.y + 6, y - 38);
      ctx.fillStyle = "rgba(9, 13, 18, 0.94)";
      ctx.strokeStyle = sn.isOutlier ? "#EF4444" : "#10B981";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#E8F1F5";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, tx + 9, ty + th * 0.5);
      ctx.restore();
    }
    findClosestSupernova(px, py, maxDist) {
      const sns = this.getSupernovae();
      const mode = this.getDatasetMode();
      let best = null;
      let bestD2 = maxDist * maxDist;
      for (const sn of sns) {
        const { mu } = getSupernovaObs(sn, mode);
        const sx = this.zToX(sn.z);
        const sy = this.muToY(mu);
        const dx = px - sx;
        const dy = py - sy;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = sn;
        }
      }
      return best;
    }
    getCanvasPoint(ev) {
      const rect = this.canvas.getBoundingClientRect();
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    }
    bindEvents() {
      this.canvas.addEventListener("pointerdown", (ev) => {
        const p = this.getCanvasPoint(ev);
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = p.x;
        this.dragStartY = p.y;
        this.dragStartView = { ...this.view };
        this.canvas.setPointerCapture(ev.pointerId);
      });
      this.canvas.addEventListener("pointermove", (ev) => {
        const p = this.getCanvasPoint(ev);
        if (this.isDragging) {
          const dx = p.x - this.dragStartX;
          const dy = p.y - this.dragStartY;
          if (Math.hypot(dx, dy) > 6) {
            this.dragMoved = true;
          }
          if (this.dragMoved) {
            const zSpan = this.dragStartView.zMax - this.dragStartView.zMin;
            const muSpan = this.dragStartView.muMax - this.dragStartView.muMin;
            const dz = -(dx / this.mainRect.w) * zSpan;
            const dmu = dy / this.mainRect.h * muSpan;
            const nextZMin = Math.max(-0.02, Math.min(1.25 - zSpan, this.dragStartView.zMin + dz));
            const nextMuMin = Math.max(32.5, Math.min(46.5 - muSpan, this.dragStartView.muMin + dmu));
            this.view.zMin = nextZMin;
            this.view.zMax = nextZMin + zSpan;
            this.view.muMin = nextMuMin;
            this.view.muMax = nextMuMin + muSpan;
          }
          return;
        }
        const hit = this.findClosestSupernova(p.x, p.y, 18);
        this.hoveredId = hit ? hit.id : null;
        this.canvas.style.cursor = hit ? "pointer" : "grab";
      });
      this.canvas.addEventListener("pointerup", (ev) => {
        const p = this.getCanvasPoint(ev);
        if (this.isDragging && !this.dragMoved) {
          const hitRadius = ev.pointerType === "touch" ? 28 : 20;
          const hit = this.findClosestSupernova(p.x, p.y, hitRadius);
          this.onSelectSupernova(hit ? hit.id : null);
        }
        this.isDragging = false;
        this.dragMoved = false;
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.hoveredId = null;
        this.isDragging = false;
      });
      this.canvas.addEventListener(
        "wheel",
        (ev) => {
          ev.preventDefault();
          const factor = ev.deltaY > 0 ? 1.12 : 0.89;
          this.zoomBy(factor);
        },
        { passive: false }
      );
    }
  };

  // src/main.ts
  var DarkEnergyForecasterApp = class {
    supernovae = createSupernovaDataset();
    params = { ...PRESET_MODELS.gravity.params };
    datasetMode = "1998";
    screen = "title";
    paused = false;
    missionStage = 1;
    // 1, 2, 3
    missionCompleted = 0;
    // 0..3
    testedGravity = false;
    inspectedHighZ = false;
    score = 0;
    selectedId = null;
    showGhostGravity = true;
    showGhostLambda = false;
    tutorialActive = false;
    tutorialStep = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    diagram;
    sound;
    lastMetrics;
    rafId = 0;
    lastTime = 0;
    // Cached DOM references
    el = {
      canvas: document.getElementById("hubble-canvas"),
      titleOverlay: document.getElementById("title-overlay"),
      btnStart: document.getElementById("btn-start-mission"),
      btnGlossary: document.getElementById("btn-glossary"),
      btnTutorial: document.getElementById("btn-tutorial"),
      btnMute: document.getElementById("btn-mute"),
      stageBadge: document.getElementById("mission-stage-badge"),
      goalText: document.getElementById("mission-goal-text"),
      btnDs1998: document.getElementById("btn-ds-1998"),
      btnDsDesi: document.getElementById("btn-ds-desi"),
      btnZoomIn: document.getElementById("btn-zoom-in"),
      btnZoomOut: document.getElementById("btn-zoom-out"),
      btnZoomReset: document.getElementById("btn-zoom-reset"),
      fitScoreVal: document.getElementById("fit-score-val"),
      chi2Val: document.getElementById("chi2-val"),
      highzResVal: document.getElementById("highz-res-val"),
      verdictPill: document.getElementById("verdict-pill"),
      fitMeterFill: document.getElementById("fit-meter-fill"),
      universeVerdict: document.getElementById("universe-verdict"),
      verdictTitle: document.getElementById("verdict-title"),
      verdictDetail: document.getElementById("verdict-detail"),
      hazeStatusTag: document.getElementById("haze-status-tag"),
      btnCalibrateHaze: document.getElementById("btn-calibrate-haze"),
      btnFilterOutliers: document.getElementById("btn-filter-outliers"),
      presetGravity: document.getElementById("preset-gravity"),
      presetLambda: document.getElementById("preset-lambda"),
      presetDesi: document.getElementById("preset-desi"),
      sliderOm: document.getElementById("slider-om"),
      sliderOl: document.getElementById("slider-ol"),
      sliderW: document.getElementById("slider-w"),
      valOm: document.getElementById("val-om"),
      valOl: document.getElementById("val-ol"),
      valW: document.getElementById("val-w"),
      chkGhostGravity: document.getElementById("chk-ghost-gravity"),
      chkGhostLambda: document.getElementById("chk-ghost-lambda"),
      inspCountTag: document.getElementById("insp-count-tag"),
      inspEmpty: document.getElementById("inspector-empty"),
      inspContent: document.getElementById("inspector-content"),
      inspName: document.getElementById("insp-name"),
      inspMeta: document.getElementById("insp-meta"),
      inspStatus: document.getElementById("insp-status"),
      inspZ: document.getElementById("insp-z"),
      inspMu: document.getElementById("insp-mu"),
      inspSigma: document.getElementById("insp-sigma"),
      inspNote: document.getElementById("insp-note"),
      btnInspCalibrate: document.getElementById("btn-insp-calibrate"),
      btnInspExclude: document.getElementById("btn-insp-exclude"),
      conceptToast: document.getElementById("concept-toast"),
      conceptBadge: document.getElementById("concept-badge"),
      conceptTitle: document.getElementById("concept-title"),
      conceptBody: document.getElementById("concept-body"),
      conceptReal: document.getElementById("concept-real"),
      btnConceptClose: document.getElementById("btn-concept-close"),
      btnConceptOk: document.getElementById("btn-concept-ok"),
      btnConceptGlossary: document.getElementById("btn-concept-glossary"),
      tutorialLayer: document.getElementById("tutorial-layer"),
      spotlightBox: document.getElementById("spotlight-box"),
      tutorialCard: document.getElementById("tutorial-card"),
      tutStepTag: document.getElementById("tut-step-tag"),
      tutTitle: document.getElementById("tut-title"),
      tutBody: document.getElementById("tut-body"),
      tutTip: document.getElementById("tut-tip"),
      btnTutPrev: document.getElementById("btn-tut-prev"),
      btnTutNext: document.getElementById("btn-tut-next"),
      btnTutSkip: document.getElementById("btn-tut-skip"),
      milestoneOverlay: document.getElementById("milestone-overlay"),
      milestoneEyebrow: document.getElementById("milestone-eyebrow"),
      milestoneTitle: document.getElementById("milestone-title"),
      milestoneBody: document.getElementById("milestone-body"),
      milestoneStats: document.getElementById("milestone-stats"),
      btnMilestonePrimary: document.getElementById("btn-milestone-primary"),
      btnMilestoneSecondary: document.getElementById("btn-milestone-secondary"),
      glossaryOverlay: document.getElementById("glossary-overlay"),
      glossaryList: document.getElementById("glossary-list"),
      btnGlossaryClose: document.getElementById("btn-glossary-close")
    };
    constructor() {
      this.sound = new SoundController();
      this.lastMetrics = evaluateFit(this.supernovae, this.params, this.datasetMode);
      this.diagram = new HubbleDiagram(this.el.canvas, {
        onSelectSupernova: (id) => this.selectSupernova(id),
        getSupernovae: () => this.supernovae,
        getParams: () => this.params,
        getDatasetMode: () => this.datasetMode,
        getSelectedId: () => this.selectedId,
        getShowPresets: () => ({
          gravity: this.showGhostGravity,
          lambda: this.showGhostLambda
        })
      });
      this.populateGlossary();
      this.bindUI();
      this.syncUI();
      this.registerWindowHandle();
      window.addEventListener("resize", () => {
        this.diagram.resize();
        if (this.tutorialActive) this.positionSpotlight();
      });
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    loop(now) {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTime) / 1e3));
      this.lastTime = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.diagram.render();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    step(dt) {
      this.diagram.update(dt);
      const animating = this.supernovae.some(
        (s) => Math.abs((s.calibrated ? 1 : 0) - s.calibAnim) > 5e-3
      );
      if (animating) {
        this.recomputeFitAndProgress(false);
        this.syncUI();
      }
    }
    bindUI() {
      this.el.btnStart.addEventListener("click", () => {
        this.startMission();
      });
      this.el.btnGlossary.addEventListener("click", () => {
        this.sound.playClick();
        this.el.glossaryOverlay.classList.remove("hidden");
      });
      this.el.btnGlossaryClose.addEventListener("click", () => {
        this.sound.playClick();
        this.el.glossaryOverlay.classList.add("hidden");
      });
      this.el.btnTutorial.addEventListener("click", () => {
        this.sound.playClick();
        this.startTutorial(0);
      });
      this.el.btnMute.addEventListener("click", () => {
        const muted = this.sound.toggleMute();
        this.el.btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
      });
      this.el.btnDs1998.addEventListener("click", () => {
        this.sound.playClick();
        this.switchDataset("1998");
      });
      this.el.btnDsDesi.addEventListener("click", () => {
        this.sound.playClick();
        this.switchDataset("desi");
      });
      this.el.btnZoomIn.addEventListener("click", () => {
        this.sound.playClick();
        this.diagram.zoomBy(0.8);
      });
      this.el.btnZoomOut.addEventListener("click", () => {
        this.sound.playClick();
        this.diagram.zoomBy(1.25);
      });
      this.el.btnZoomReset.addEventListener("click", () => {
        this.sound.playClick();
        this.diagram.resetView();
      });
      this.el.btnCalibrateHaze.addEventListener("click", () => {
        this.calibrateAllHaze();
      });
      this.el.btnFilterOutliers.addEventListener("click", () => {
        this.toggleOutliersFilter();
      });
      this.el.presetGravity.addEventListener("click", () => {
        this.sound.playClick();
        this.testedGravity = true;
        this.setParams(
          PRESET_MODELS.gravity.params.omegaM,
          PRESET_MODELS.gravity.params.omegaL,
          PRESET_MODELS.gravity.params.w
        );
        this.maybeShowConcept("residuals");
      });
      this.el.presetLambda.addEventListener("click", () => {
        this.sound.playClick();
        this.setParams(
          PRESET_MODELS.lambdaCDM.params.omegaM,
          PRESET_MODELS.lambdaCDM.params.omegaL,
          PRESET_MODELS.lambdaCDM.params.w
        );
        this.maybeShowConcept("dark_energy");
      });
      this.el.presetDesi.addEventListener("click", () => {
        this.sound.playClick();
        this.setParams(
          PRESET_MODELS.desi.params.omegaM,
          PRESET_MODELS.desi.params.omegaL,
          PRESET_MODELS.desi.params.w
        );
        this.maybeShowConcept("equation_of_state");
      });
      const onSliderInput = (source) => {
        this.sound.playSliderTick();
        this.params.omegaM = parseFloat(this.el.sliderOm.value);
        this.params.omegaL = parseFloat(this.el.sliderOl.value);
        this.params.w = parseFloat(this.el.sliderW.value);
        if (source === "ol" && this.params.omegaL >= 0.4) {
          this.maybeShowConcept("dark_energy");
        }
        if (source === "w" && Math.abs(this.params.w + 1) >= 0.08) {
          this.maybeShowConcept("equation_of_state");
        }
        if (this.params.omegaL <= 0.05 && this.params.omegaM >= 0.9) {
          this.testedGravity = true;
        }
        this.recomputeFitAndProgress(true);
        this.syncUI();
      };
      this.el.sliderOm.addEventListener("input", () => onSliderInput("om"));
      this.el.sliderOl.addEventListener("input", () => onSliderInput("ol"));
      this.el.sliderW.addEventListener("input", () => onSliderInput("w"));
      this.el.chkGhostGravity.addEventListener("change", () => {
        this.sound.playClick();
        this.showGhostGravity = this.el.chkGhostGravity.checked;
      });
      this.el.chkGhostLambda.addEventListener("change", () => {
        this.sound.playClick();
        this.showGhostLambda = this.el.chkGhostLambda.checked;
      });
      this.el.btnInspCalibrate.addEventListener("click", () => {
        if (this.selectedId === null) return;
        const sn = this.supernovae.find((s) => s.id === this.selectedId);
        if (!sn || sn.calibrated) return;
        sn.calibrated = true;
        this.sound.playCalibrate();
        this.maybeShowConcept("haze_errors");
        this.recomputeFitAndProgress(true);
        this.syncUI();
      });
      this.el.btnInspExclude.addEventListener("click", () => {
        if (this.selectedId === null) return;
        const sn = this.supernovae.find((s) => s.id === this.selectedId);
        if (!sn) return;
        sn.excluded = !sn.excluded;
        this.sound.playClick();
        this.maybeShowConcept("haze_errors");
        this.recomputeFitAndProgress(true);
        this.syncUI();
      });
      const hideToast = () => this.el.conceptToast.classList.add("hidden");
      this.el.btnConceptClose.addEventListener("click", () => {
        this.sound.playClick();
        hideToast();
      });
      this.el.btnConceptOk.addEventListener("click", () => {
        this.sound.playClick();
        hideToast();
      });
      this.el.btnConceptGlossary.addEventListener("click", () => {
        this.sound.playClick();
        hideToast();
        this.el.glossaryOverlay.classList.remove("hidden");
      });
      this.el.btnTutPrev.addEventListener("click", () => {
        this.sound.playClick();
        if (this.tutorialStep > 0) {
          this.tutorialStep--;
          this.renderTutorialStep();
        }
      });
      this.el.btnTutNext.addEventListener("click", () => {
        this.sound.playClick();
        if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
          this.tutorialStep++;
          this.renderTutorialStep();
        } else {
          this.endTutorial();
        }
      });
      this.el.btnTutSkip.addEventListener("click", () => {
        this.sound.playClick();
        this.endTutorial();
      });
      window.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          if (!this.el.glossaryOverlay.classList.contains("hidden")) {
            this.el.glossaryOverlay.classList.add("hidden");
          } else if (this.tutorialActive) {
            this.endTutorial();
          }
          return;
        }
        if (this.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
          ev.preventDefault();
          this.startMission();
          return;
        }
        if (this.screen !== "playing") return;
        if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
          ev.preventDefault();
          this.sound.playSliderTick();
          this.setParams(this.params.omegaM, this.params.omegaL + 0.05);
        } else if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
          ev.preventDefault();
          this.sound.playSliderTick();
          this.setParams(this.params.omegaM, this.params.omegaL - 0.05);
        } else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") {
          ev.preventDefault();
          this.sound.playSliderTick();
          this.setParams(this.params.omegaM + 0.05, this.params.omegaL);
        } else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") {
          ev.preventDefault();
          this.sound.playSliderTick();
          this.setParams(this.params.omegaM - 0.05, this.params.omegaL);
        } else if (ev.key === " " || ev.key === "Enter") {
          if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
          ev.preventDefault();
          const nextId = this.selectedId === null ? 25 : this.selectedId % 40 + 1;
          this.selectSupernova(nextId);
        }
      });
    }
    startMission() {
      this.screen = "playing";
      document.getElementById("app")?.classList.remove("on-title");
      this.el.titleOverlay.classList.add("hidden");
      void this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.diagram.resize();
      this.startTutorial(0);
      this.syncUI();
    }
    startTutorial(stepIndex) {
      this.tutorialActive = true;
      this.tutorialStep = stepIndex;
      this.el.tutorialLayer.classList.remove("hidden");
      this.renderTutorialStep();
    }
    endTutorial() {
      this.tutorialActive = false;
      this.el.tutorialLayer.classList.add("hidden");
      this.maybeShowConcept("redshift");
    }
    renderTutorialStep() {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      this.el.tutStepTag.textContent = `STEP ${this.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
      this.el.tutTitle.textContent = step.title;
      this.el.tutBody.textContent = step.body;
      this.el.tutTip.textContent = step.tip;
      this.el.btnTutPrev.disabled = this.tutorialStep === 0;
      this.el.btnTutNext.textContent = this.tutorialStep === TUTORIAL_STEPS.length - 1 ? "Start Exploring!" : "Next \u2192";
      this.positionSpotlight();
    }
    positionSpotlight() {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      const target = document.querySelector(step.targetSelector);
      const stage = document.getElementById("diagram-stage");
      if (!target || !stage) return;
      target.scrollIntoView({ behavior: "auto", block: "nearest" });
      const r = target.getBoundingClientRect();
      const pad = 4;
      const bx = Math.max(4, r.left - pad);
      const by = Math.max(4, r.top - pad);
      const bw = Math.min(window.innerWidth - bx - 4, r.width + pad * 2);
      const bh = Math.min(window.innerHeight - by - 4, r.height + pad * 2);
      this.el.spotlightBox.style.left = `${bx}px`;
      this.el.spotlightBox.style.top = `${by}px`;
      this.el.spotlightBox.style.width = `${bw}px`;
      this.el.spotlightBox.style.height = `${bh}px`;
      const card = this.el.tutorialCard;
      const sr = stage.getBoundingClientRect();
      const cw = Math.min(355, sr.width - 24);
      const ch = card.offsetHeight || 190;
      const minTop = sr.top + 54;
      const maxTop = Math.max(minTop, sr.bottom - ch - 14);
      const cx = Math.max(sr.left + 14, Math.min(sr.right - cw - 14, sr.left + 72));
      const cy = Math.min(maxTop, Math.max(minTop, sr.bottom - ch - 36));
      card.style.left = `${cx}px`;
      card.style.top = `${cy}px`;
    }
    selectSupernova(id) {
      this.selectedId = id;
      if (id !== null) {
        const sn = this.supernovae.find((s) => s.id === id);
        if (sn) {
          sn.inspected = true;
          const pitch = 0.85 + sn.z * 0.45;
          this.sound.playPing(pitch);
          if (sn.z > 0.5) {
            this.inspectedHighZ = true;
          }
          if (sn.isOutlier || !sn.calibrated && sn.hazeLevel !== "clear") {
            this.maybeShowConcept("haze_errors");
          } else {
            this.maybeShowConcept("standard_candle");
          }
        }
      }
      this.recomputeFitAndProgress(true);
      this.syncUI();
      if (id !== null) {
        document.getElementById("inspector-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
    setParams(omegaM, omegaL, w) {
      this.params.omegaM = Math.max(0, Math.min(1.2, Number(omegaM.toFixed(2))));
      this.params.omegaL = Math.max(0, Math.min(1.2, Number(omegaL.toFixed(2))));
      if (typeof w === "number") {
        this.params.w = Math.max(-1.5, Math.min(-0.4, Number(w.toFixed(2))));
      }
      if (this.params.omegaM >= 0.9 && this.params.omegaL <= 0.05) {
        this.testedGravity = true;
      }
      this.recomputeFitAndProgress(true);
      this.syncUI();
    }
    calibrateAllHaze() {
      let changed = 0;
      for (const sn of this.supernovae) {
        if (!sn.calibrated) {
          sn.calibrated = true;
          changed++;
        }
      }
      if (changed > 0) {
        this.sound.playCalibrate();
        this.diagram.triggerScanSweep();
        this.maybeShowConcept("haze_errors");
      } else {
        this.sound.playClick();
      }
      this.recomputeFitAndProgress(true);
      this.syncUI();
    }
    toggleOutliersFilter() {
      const outliers = this.supernovae.filter((s) => s.isOutlier);
      const allExcluded = outliers.every((s) => s.excluded);
      for (const sn of outliers) {
        sn.excluded = !allExcluded;
      }
      this.sound.playClick();
      this.maybeShowConcept("haze_errors");
      this.recomputeFitAndProgress(true);
      this.syncUI();
    }
    switchDataset(mode) {
      this.datasetMode = mode;
      if (mode === "desi") {
        this.maybeShowConcept("equation_of_state");
      }
      this.recomputeFitAndProgress(true);
      this.syncUI();
    }
    maybeShowConcept(id) {
      if (this.screen !== "playing" || this.tutorialActive) return;
      if (this.seenConcepts.has(id)) return;
      this.seenConcepts.add(id);
      const c = CONCEPTS[id];
      this.el.conceptToast.className = `concept-toast ${c.accent}`;
      this.el.conceptBadge.textContent = `CONCEPT \u2022 ${c.subtitle.toUpperCase()}`;
      this.el.conceptTitle.textContent = c.term;
      this.el.conceptBody.textContent = c.plainEnglish;
      this.el.conceptReal.textContent = `In Real Life: ${c.realWorld}`;
      this.sound.playAlert();
    }
    recomputeFitAndProgress(checkMilestones) {
      const m = evaluateFit(this.supernovae, this.params, this.datasetMode);
      this.lastMetrics = m;
      const inspectedCount = this.supernovae.filter((s) => s.inspected).length;
      this.score = this.missionCompleted * 300 + m.fitScore * 5 + m.calibratedCount * 2 + inspectedCount * 5;
      if (!checkMilestones || this.screen !== "playing") return;
      if (this.missionStage === 1 && this.testedGravity && this.inspectedHighZ) {
        this.completeStage(1);
        return;
      }
      if (this.missionStage === 2 && this.datasetMode === "1998" && m.hazeRemaining === 0 && m.fitScore >= 90 && this.params.omegaL >= 0.45) {
        this.completeStage(2);
        return;
      }
      if (this.missionStage === 3 && this.datasetMode === "desi" && m.fitScore >= 92 && this.params.w > -0.94) {
        this.completeStage(3);
      }
    }
    completeStage(stage) {
      this.missionCompleted = Math.max(this.missionCompleted, stage);
      this.sound.playDiscovery();
      const def = MISSIONS[stage - 1];
      this.el.milestoneEyebrow.textContent = stage === 3 ? "FINAL OBSERVATORY REPORT" : `STAGE ${stage} COMPLETE`;
      this.el.milestoneTitle.textContent = def.rewardTitle;
      this.el.milestoneBody.textContent = def.rewardSummary;
      this.el.milestoneStats.innerHTML = `
      <div class="ms-item"><span class="ms-lbl">Fit Accuracy</span><strong>${this.lastMetrics.fitScore}%</strong></div>
      <div class="ms-item"><span class="ms-lbl">&chi;&sup2; / dof</span><strong>${this.lastMetrics.chi2Reduced.toFixed(2)}</strong></div>
      <div class="ms-item"><span class="ms-lbl">Model (&Omega;m / &Omega;&Lambda; / w)</span><strong>${this.params.omegaM.toFixed(2)} / ${this.params.omegaL.toFixed(2)} / ${this.params.w.toFixed(2)}</strong></div>
    `;
      if (stage < 3) {
        this.el.btnMilestoneSecondary.classList.add("hidden");
        this.el.btnMilestonePrimary.textContent = stage === 1 ? "Start Stage 2: Discover Dark Energy \u2192" : "Start Stage 3: DESI Frontier \u2192";
        this.el.btnMilestonePrimary.onclick = () => {
          this.sound.playClick();
          this.el.milestoneOverlay.classList.add("hidden");
          document.getElementById("app")?.classList.remove("modal-open");
          this.missionStage = stage + 1;
          if (this.missionStage === 3) {
            this.switchDataset("desi");
            this.showGhostLambda = true;
            this.el.chkGhostLambda.checked = true;
          }
          this.diagram.resize();
          this.syncUI();
        };
      } else {
        this.screen = "gameover";
        this.el.btnMilestoneSecondary.classList.remove("hidden");
        this.el.btnMilestoneSecondary.textContent = "Free Explore";
        this.el.btnMilestoneSecondary.onclick = () => {
          this.sound.playClick();
          this.screen = "playing";
          this.el.milestoneOverlay.classList.add("hidden");
          document.getElementById("app")?.classList.remove("modal-open");
          this.diagram.resize();
          this.syncUI();
        };
        this.el.btnMilestonePrimary.textContent = "Play New Mission";
        this.el.btnMilestonePrimary.onclick = () => {
          this.sound.playClick();
          this.resetFullRun();
        };
      }
      document.getElementById("app")?.classList.add("modal-open");
      this.el.milestoneOverlay.classList.remove("hidden");
      this.syncUI();
    }
    resetFullRun() {
      this.supernovae = createSupernovaDataset();
      this.params = { ...PRESET_MODELS.gravity.params };
      this.datasetMode = "1998";
      this.missionStage = 1;
      this.missionCompleted = 0;
      this.testedGravity = false;
      this.inspectedHighZ = false;
      this.selectedId = null;
      this.screen = "playing";
      this.el.milestoneOverlay.classList.add("hidden");
      document.getElementById("app")?.classList.remove("modal-open");
      this.diagram.resize();
      this.diagram.resetView();
      this.recomputeFitAndProgress(false);
      this.syncUI();
    }
    populateGlossary() {
      this.el.glossaryList.innerHTML = "";
      for (const entry of Object.values(CONCEPTS)) {
        const div = document.createElement("div");
        div.className = `glossary-item ${entry.accent}`;
        div.innerHTML = `
        <h4>${entry.term}</h4>
        <div class="g-sub">${entry.subtitle}</div>
        <p>${entry.plainEnglish}</p>
        <div class="g-real"><strong>Real Observatory Connection:</strong> ${entry.realWorld}</div>
      `;
        this.el.glossaryList.appendChild(div);
      }
    }
    syncUI() {
      const m = this.lastMetrics;
      const missionDef = MISSIONS[Math.min(2, this.missionStage - 1)];
      this.el.stageBadge.textContent = `STAGE ${this.missionStage}/3`;
      this.el.goalText.textContent = missionDef.shortGoal;
      this.el.btnDs1998.className = `ds-btn ${this.datasetMode === "1998" ? "active" : ""}`;
      this.el.btnDsDesi.className = `ds-btn ${this.datasetMode === "desi" ? "desi-active" : ""}`;
      this.el.fitScoreVal.textContent = String(m.fitScore);
      this.el.chi2Val.textContent = m.chi2Reduced.toFixed(2);
      const sign = m.meanHighZResidual >= 0 ? "+" : "";
      this.el.highzResVal.textContent = `${sign}${m.meanHighZResidual.toFixed(2)} mag`;
      this.el.verdictPill.textContent = m.verdictLabel;
      this.el.verdictPill.className = `verdict-pill ${m.verdict}`;
      this.el.fitMeterFill.style.width = `${m.fitScore}%`;
      const desc = describeUniverseState(this.params);
      this.el.universeVerdict.className = `universe-verdict ${desc.tone}`;
      this.el.verdictTitle.textContent = desc.title;
      this.el.verdictDetail.textContent = desc.detail;
      const uncal = this.supernovae.filter((s) => !s.calibrated).length;
      if (uncal > 0) {
        this.el.hazeStatusTag.textContent = `${uncal} Hazy`;
        this.el.hazeStatusTag.className = "mono-tag warn";
        this.el.btnCalibrateHaze.textContent = `Calibrate Haze (${uncal})`;
        this.el.btnCalibrateHaze.disabled = false;
      } else {
        this.el.hazeStatusTag.textContent = "Haze Calibrated";
        this.el.hazeStatusTag.className = "mono-tag ok";
        this.el.btnCalibrateHaze.textContent = "Haze Calibrated \u2713";
        this.el.btnCalibrateHaze.disabled = true;
      }
      const outliers = this.supernovae.filter((s) => s.isOutlier);
      const excCount = outliers.filter((s) => s.excluded).length;
      this.el.btnFilterOutliers.textContent = excCount === outliers.length ? "Restore Outliers" : `Flag Outliers (${outliers.length - excCount})`;
      this.el.sliderOm.value = this.params.omegaM.toFixed(2);
      this.el.sliderOl.value = this.params.omegaL.toFixed(2);
      this.el.sliderW.value = this.params.w.toFixed(2);
      this.el.valOm.textContent = this.params.omegaM.toFixed(2);
      this.el.valOl.textContent = this.params.omegaL.toFixed(2);
      this.el.valW.textContent = this.params.w.toFixed(2);
      const inspectedCount = this.supernovae.filter((s) => s.inspected).length;
      this.el.inspCountTag.textContent = `${inspectedCount}/40 Inspected`;
      const sel = this.selectedId !== null ? this.supernovae.find((s) => s.id === this.selectedId) || null : null;
      if (!sel) {
        this.el.inspEmpty.classList.remove("hidden");
        this.el.inspContent.classList.add("hidden");
      } else {
        this.el.inspEmpty.classList.add("hidden");
        this.el.inspContent.classList.remove("hidden");
        const { mu, sigma } = getSupernovaObs(sel, this.datasetMode);
        this.el.inspName.textContent = sel.name;
        this.el.inspMeta.textContent = `${sel.hostGalaxy} \u2022 ${sel.telescope}`;
        this.el.inspZ.textContent = sel.z.toFixed(3);
        this.el.inspMu.textContent = mu.toFixed(2);
        this.el.inspSigma.textContent = `\xB1${sigma.toFixed(2)}`;
        this.el.inspNote.textContent = sel.note;
        if (sel.excluded) {
          this.el.inspStatus.textContent = "EXCLUDED";
          this.el.inspStatus.className = "status-pill outlier";
        } else if (sel.isOutlier) {
          this.el.inspStatus.textContent = "DUST OUTLIER";
          this.el.inspStatus.className = "status-pill outlier";
        } else if (!sel.calibrated) {
          this.el.inspStatus.textContent = sel.hazeLevel === "heavy" ? "HEAVY HAZE" : "MOD. HAZE";
          this.el.inspStatus.className = "status-pill haze";
        } else {
          this.el.inspStatus.textContent = "CALIBRATED";
          this.el.inspStatus.className = "status-pill clean";
        }
        this.el.btnInspCalibrate.disabled = sel.calibrated;
        this.el.btnInspCalibrate.textContent = sel.calibrated ? "Calibrated \u2713" : "Calibrate Star";
        this.el.btnInspExclude.textContent = sel.excluded ? "Include in Fit" : "Exclude Outlier";
      }
    }
    getSnapshot() {
      const inspectedCount = this.supernovae.filter((s) => s.inspected).length;
      const calibratedCount = this.supernovae.filter((s) => s.calibrated).length;
      const ranks = ["Junior Observer", "Hubble Analyst", "Dark Energy Pioneer", "Frontier Cosmologist"];
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        player: {
          rank: ranks[Math.min(3, this.missionCompleted)],
          inspectedCount,
          calibratedCount
        },
        missionStage: this.missionStage,
        missionCompleted: this.missionCompleted,
        datasetMode: this.datasetMode,
        params: { ...this.params },
        fitScore: this.lastMetrics.fitScore,
        chi2Reduced: Number(this.lastMetrics.chi2Reduced.toFixed(3)),
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        selectedId: this.selectedId
      };
    }
    registerWindowHandle() {
      const app = this;
      const handle = {
        get state() {
          return app.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app.step(dt);
          }
          app.diagram.render();
        },
        pause() {
          app.paused = true;
        },
        resume() {
          app.paused = false;
        },
        startMission() {
          app.startMission();
        },
        setParams(om, ol, w) {
          app.setParams(om, ol, w);
        },
        calibrateAllHaze() {
          app.calibrateAllHaze();
        },
        selectSupernova(id) {
          app.selectSupernova(id);
        },
        switchDataset(mode) {
          app.switchDataset(mode);
        },
        skipTutorial() {
          app.endTutorial();
        },
        completeReport() {
          app.completeStage(3);
        }
      };
      window.game = handle;
    }
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new DarkEnergyForecasterApp();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void boot());
  } else {
    void boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vc3JjL2Nvc21vbG9neS50cyIsICIuLi9zcmMvZGF0YS9zdXBlcm5vdmFlLnRzIiwgIi4uL3NyYy9kaWFncmFtLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgaW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZGFya19lbmVyZ3lfZm9yZWNhc3Rlcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0QmdtKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmluaXRpYWxpemVkKSB7XG4gICAgICB0aGlzLmluaXRpYWxpemVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9hbWJpZW50X2Nvc21vcy5tcDMnLFxuICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9jbGljay53YXYnLFxuICAgICAgICBwaW5nOiAnYXNzZXRzL2F1ZGlvL3Bsb3RfcGluZy53YXYnLFxuICAgICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NsaWRlcl90aWNrLndhdicsXG4gICAgICAgIGNhbGlicmF0ZTogJ2Fzc2V0cy9hdWRpby9jYWxpYnJhdGUud2F2JyxcbiAgICAgICAgZGlzY292ZXJ5OiAnYXNzZXRzL2F1ZGlvL2Rpc2NvdmVyeS53YXYnLFxuICAgICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9hbGVydC53YXYnLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UGluZyhwaXRjaFJhdGUgPSAxLjApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpbmcnLCB7IHZvbHVtZTogMC42LCByYXRlOiBwaXRjaFJhdGUsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2xpZGVyVGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogMC4zNSwgbWluR2FwTXM6IDc1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNhbGlicmF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NhbGlicmF0ZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlEaXNjb3ZlcnkoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaXNjb3ZlcnknLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlBbGVydCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2FsZXJ0JywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdEVudHJ5LCBDb25jZXB0SWQsIE1pc3Npb25EZWYsIFR1dG9yaWFsU3RlcCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRFbnRyeT4gPSB7XG4gIHJlZHNoaWZ0OiB7XG4gICAgaWQ6ICdyZWRzaGlmdCcsXG4gICAgdGVybTogJ1JlZHNoaWZ0ICh6KScsXG4gICAgc3VidGl0bGU6ICdIb3cgc3RyZXRjaGVkIHRoZSBzdGFybGlnaHQgaXMnLFxuICAgIHBsYWluRW5nbGlzaDpcbiAgICAgICdBcyBzcGFjZSBleHBhbmRzLCBsaWdodCB0cmF2ZWxpbmcgZnJvbSBkaXN0YW50IGdhbGF4aWVzIGdldHMgc3RyZXRjaGVkIGludG8gbG9uZ2VyLCByZWRkZXIgd2F2ZWxlbmd0aHNcdTIwMTRsaWtlIGhvdyBhIHNpcmVuIHNvdW5kcyBsb3dlciBhcyBhbiBhbWJ1bGFuY2UgZHJpdmVzIGF3YXkuIEhpZ2hlciB6IG1lYW5zIGZhcnRoZXIgYXdheSBhbmQgZnVydGhlciBiYWNrIGluIHRpbWUhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQXN0cm9ub21lcnMgbWVhc3VyZSB6IGJ5IHNwbGl0dGluZyBzdGFybGlnaHQgaW50byBhIHJhaW5ib3cgc3BlY3RydW0gYW5kIGNoZWNraW5nIGhvdyBmYXIga25vd24gY2hlbWljYWwgbGluZXMgaGF2ZSBzaGlmdGVkIHRvd2FyZCByZWQuJyxcbiAgICBhY2NlbnQ6ICdlbWVyYWxkJyxcbiAgfSxcbiAgc3RhbmRhcmRfY2FuZGxlOiB7XG4gICAgaWQ6ICdzdGFuZGFyZF9jYW5kbGUnLFxuICAgIHRlcm06ICdUeXBlIElhIFN1cGVybm92YSAoXHUyMDFDU3RhbmRhcmQgQ2FuZGxlXHUyMDFEKScsXG4gICAgc3VidGl0bGU6ICdBIGNvc21pYyBsaWdodGJ1bGIgd2l0aCBrbm93biBicmlnaHRuZXNzJyxcbiAgICBwbGFpbkVuZ2xpc2g6XG4gICAgICAnV2hlbiBhIHdoaXRlIGR3YXJmIHN0YXIgaGl0cyBhbiBleGFjdCBtYXNzIGxpbWl0IGFuZCBleHBsb2RlcywgaXQgYWx3YXlzIHNoaW5lcyB3aXRoIG5lYXJseSB0aGUgc2FtZSB0cnVlIGJyaWdodG5lc3MuIElmIG9uZSBsb29rcyBkaW1tZXIgKGhpZ2hlciBcdTAzQkMpLCB3ZSBrbm93IGl0IE1VU1QgYmUgZmFydGhlciBhd2F5IScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0luIDE5OTgsIHR3byBjb21wZXRpbmcgdGVhbXMgdXNlZCB0aGVzZSBleHBsb2Rpbmcgc3RhcnMgYXMgY29zbWljIHlhcmRzdGlja3NcdTIwMTRhbmQgd2VyZSBzaG9ja2VkIHRvIGZpbmQgZGlzdGFudCBvbmVzIDIwXHUyMDEzMjUlIGRpbW1lciB0aGFuIGdyYXZpdHkgcHJlZGljdGVkLicsXG4gICAgYWNjZW50OiAnZW1lcmFsZCcsXG4gIH0sXG4gIGhhemVfZXJyb3JzOiB7XG4gICAgaWQ6ICdoYXplX2Vycm9ycycsXG4gICAgdGVybTogJ0F0bW9zcGhlcmljIEhhemUgJiBFcnJvciBCYXJzIChcdTAwQjFcdTAzQzMpJyxcbiAgICBzdWJ0aXRsZTogJ01lYXN1cmluZyBob3cgY2VydGFpbiBlYWNoIGRhdGEgcG9pbnQgaXMnLFxuICAgIHBsYWluRW5nbGlzaDpcbiAgICAgICdWZXJ0aWNhbCBlcnJvciBiYXJzIHNob3cgdGhlIFx1MjAxQ3VuY2VydGFpbnR5IHJhbmdlXHUyMDFEIG9mIGEgbWVhc3VyZW1lbnQuIEVhcnRoXHUyMDE5cyBhdG1vc3BoZXJlIGFuZCBjb3NtaWMgZHVzdCBibHVyIGZhaW50IHN0YXJsaWdodCwgbWFraW5nIGJhcnMgdGFsbC4gQ2FsaWJyYXRpb24gY29ycmVjdHMgZm9yIGhhemU7IGV4dHJlbWUgZHVzdCBvdXRsaWVycyBzaG91bGQgYmUgZXhjbHVkZWQhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbCBvYnNlcnZhdG9yaWVzIHNob290IGxhc2VyIGd1aWRlIHN0YXJzIGFuZCBjb21wYXJlIG11bHRpcGxlIGNvbG9yIGZpbHRlcnMgdG8gc3VidHJhY3QgYXRtb3NwaGVyaWMgaGF6ZSBhbmQgaW50ZXJzdGVsbGFyIGR1c3QuJyxcbiAgICBhY2NlbnQ6ICdjcmltc29uJyxcbiAgfSxcbiAgZGFya19lbmVyZ3k6IHtcbiAgICBpZDogJ2RhcmtfZW5lcmd5JyxcbiAgICB0ZXJtOiAnRGFyayBFbmVyZ3kgKFx1MDNBOVx1MDM5QiBcdTIyNDggNjhcdTIwMTM3MCUpJyxcbiAgICBzdWJ0aXRsZTogJ1RoZSBteXN0ZXJpb3VzIHB1c2ggYWNjZWxlcmF0aW5nIHNwYWNlJyxcbiAgICBwbGFpbkVuZ2xpc2g6XG4gICAgICAnR3Jhdml0eSBhY3RzIGxpa2UgYSBicmFrZSwgcHVsbGluZyBnYWxheGllcyB0b2dldGhlci4gWWV0IGRpc3RhbnQgc3VwZXJub3ZhZSBhcmUgZmFydGhlciBhd2F5IHRoYW4gYSBicmFraW5nIHVuaXZlcnNlIGFsbG93cyEgU29tZXRoaW5nIHVuc2Vlblx1MjAxNERhcmsgRW5lcmd5XHUyMDE0bWFrZXMgdXAgfjY4JSBvZiB0aGUgdW5pdmVyc2UgYW5kIHNwZWVkcyBleHBhbnNpb24gdXAuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmFpc2luZyBcdTAzQTlcdTAzOUIgYmVuZHMgdGhlIEh1YmJsZSBjdXJ2ZSB1cHdhcmQgYXQgaGlnaCByZWRzaGlmdCwgbWF0Y2hpbmcgdGhlIGZhaW50IGRpc3RhbnQgc3VwZXJub3ZhZSB0aGF0IGVhcm5lZCB0aGUgMjAxMSBOb2JlbCBQcml6ZSBpbiBQaHlzaWNzLicsXG4gICAgYWNjZW50OiAnZW1lcmFsZCcsXG4gIH0sXG4gIGVxdWF0aW9uX29mX3N0YXRlOiB7XG4gICAgaWQ6ICdlcXVhdGlvbl9vZl9zdGF0ZScsXG4gICAgdGVybTogJ0VxdWF0aW9uIG9mIFN0YXRlICh3KSAmIERFU0kgSGludHMnLFxuICAgIHN1YnRpdGxlOiAnSXMgRGFyayBFbmVyZ3kgY29uc3RhbnQgb3IgY2hhbmdpbmc/JyxcbiAgICBwbGFpbkVuZ2xpc2g6XG4gICAgICAnVGhlIG51bWJlciB3IGRlc2NyaWJlcyBob3cgRGFyayBFbmVyZ3kgYmVoYXZlcyBhcyBzcGFjZSBncm93cy4gSWYgdyA9IC0xLjAwLCBpdCBpcyBhIHJvY2stc29saWQgY29uc3RhbnQuIFJlY2VudCBERVNJIHNreS1zdXJ2ZXkgaGludHMgc3VnZ2VzdCB3IG1pZ2h0IGJlIHNsaWdodGx5IGFib3ZlIC0xIChhcm91bmQgLTAuODIpLCBtZWFuaW5nIERhcmsgRW5lcmd5IGNvdWxkIHNsb3dseSB3ZWFrZW4hJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnREVTSSBtYXBzIG1pbGxpb25zIG9mIGdhbGF4aWVzIGluIDNEIHRvIHRlc3Qgd2hldGhlciBEYXJrIEVuZXJneSBpcyBFaW5zdGVpblx1MjAxOXMgY29zbW9sb2dpY2FsIGNvbnN0YW50IG9yIGEgYnJhbmQtbmV3IGV2b2x2aW5nIGZvcmNlLicsXG4gICAgYWNjZW50OiAnYW1iZXInLFxuICB9LFxuICByZXNpZHVhbHM6IHtcbiAgICBpZDogJ3Jlc2lkdWFscycsXG4gICAgdGVybTogJ1Jlc2lkdWFsIFBsb3QgKFx1MDM5NFx1MDNCQyknLFxuICAgIHN1YnRpdGxlOiAnWm9vbWluZyBpbiBvbiBtb2RlbCBlcnJvcnMnLFxuICAgIHBsYWluRW5nbGlzaDpcbiAgICAgICdUaGUgYm90dG9tIHN0cmlwIHN1YnRyYWN0cyB5b3VyIGN1cnZlIGZyb20gZWFjaCBzdXBlcm5vdmEuIFdoZW4geW91ciBtb2RlbCBpcyByaWdodCwgYWxsIDQwIHN0YXJzIHNjYXR0ZXIgZXZlbmx5IGFyb3VuZCB0aGUgZmxhdCAwLjAgbGluZS4gSWYgc3RhcnMgZmxvYXQgYWJvdmUgemVybywgdGhleSBhcmUgZGltbWVyIHRoYW4geW91ciBtb2RlbCBwcmVkaWN0cyEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdEYXRhIHNjaWVudGlzdHMgYW5kIGNvc21vbG9naXN0cyByZWx5IG9uIHJlc2lkdWFsIHBsb3RzIGJlY2F1c2UgdGlueSBjdXJ2YXR1cmUgZGlmZmVyZW5jZXMganVtcCBvdXQgY2xlYXJseSBvbmNlIHRoZSBtYWluIHNsb3BlIGlzIHJlbW92ZWQuJyxcbiAgICBhY2NlbnQ6ICdlbWVyYWxkJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogJ2F4ZXMnLFxuICAgIHRhcmdldFNlbGVjdG9yOiAnI2RpYWdyYW0tc3RhZ2UnLFxuICAgIHRpdGxlOiAnMS4gV2VsY29tZSB0byB0aGUgSHViYmxlIERpYWdyYW0nLFxuICAgIGJvZHk6ICdFdmVyeSBlbWVyYWxkIGRvdCBpcyBhIHJlYWwtc3R5bGUgZXhwbG9kaW5nIHN0YXIgKFR5cGUgSWEgU3VwZXJub3ZhKS4gTGVmdC10by1yaWdodCBzaG93cyBSZWRzaGlmdCB6IChkaXN0YW5jZSAmIHRpbWUpLiBCb3R0b20tdG8tdG9wIHNob3dzIEFwcGFyZW50IERpbW5lc3MgXHUwM0JDIChoaWdoZXIgPSBkaW1tZXIgJiBmYXJ0aGVyIGF3YXkpLicsXG4gICAgdGlwOiAnTm90aWNlIHRoZSBib3R0b20gUmVzaWR1YWwgU3RyaXA6IGEgZ3JlYXQgbW9kZWwgZmxhdHRlbnMgYWxsIHN0YXJzIG5lYXIgdGhlIDAuMCBsaW5lIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BvaW50cycsXG4gICAgdGFyZ2V0U2VsZWN0b3I6ICcjZGlhZ3JhbS1zdGFnZScsXG4gICAgdGl0bGU6ICcyLiBJbnNwZWN0IDQwIFN0YW5kYXJkIENhbmRsZXMnLFxuICAgIGJvZHk6ICdDbGljayBvciB0YXAgYW55IHN1cGVybm92YSBkb3Qgb24gdGhlIGNoYXJ0IHRvIGluc3BlY3QgaXRzIHJlZHNoaWZ0LCBicmlnaHRuZXNzLCBhbmQgdGVsZXNjb3BlIG5vdGVzLiBSZWQvYW1iZXIgdmVydGljYWwgYmFycyBtYXJrIG5vaXN5IGRhdGEgYmx1cnJlZCBieSBhdG1vc3BoZXJpYyBoYXplIG9yIGR1c3QuJyxcbiAgICB0aXA6ICdZb3UgY2FuIGFsc28gc2Nyb2xsL3BpbmNoIHRvIHpvb20gYW5kIGRyYWcgdG8gcGFuIHRoZSBjaGFydC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoYXplJyxcbiAgICB0YXJnZXRTZWxlY3RvcjogJyNidG4tY2FsaWJyYXRlLWhhemUnLFxuICAgIHRpdGxlOiAnMy4gSGF6ZSBDYWxpYnJhdGlvbiAmIEVycm9yIENoZWNrcycsXG4gICAgYm9keTogJ1VzZSB0aGUgSGF6ZSBDYWxpYnJhdGlvbiB0b29sIHRvIGNsZWFuIGF0bW9zcGhlcmljIGJsdXIgZnJvbSBub2lzeSBzdXBlcm5vdmFlLCB0aWdodGVuaW5nIHRoZWlyIGVycm9yIGJhcnMuIFdhdGNoIG91dCBmb3IgMyBjcmltc29uIER1c3QgT3V0bGllcnNcdTIwMTRpbnNwZWN0IGFuZCBleGNsdWRlIHRoZW0gZm9yIGEgcmF6b3Itc2hhcnAgZml0IScsXG4gICAgdGlwOiAnQ2xlYW4gZGF0YSBsZXRzIHlvdSB0ZWxsIHN1YnRsZSBjb3NtaWMgbW9kZWxzIGFwYXJ0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbnRyb2xzJyxcbiAgICB0YXJnZXRTZWxlY3RvcjogJyNtb2RlbC1jb250cm9scycsXG4gICAgdGl0bGU6ICc0LiBGaXQgdGhlIENvc21vcyAoXHUwM0E5bSwgXHUwM0E5XHUwMzlCLCB3KScsXG4gICAgYm9keTogJ1RyeSB0aGUgXCJHcmF2aXR5IE9ubHlcIiBwcmVzZXQgZmlyc3RcdTIwMTRub3RpY2UgaG93IGRpc3RhbnQgc3VwZXJub3ZhZSBzaXQgQUJPVkUgdGhlIGN1cnZlIChkaW1tZXIgdGhhbiBleHBlY3RlZCEpLiBUaGVuIHJhaXNlIERhcmsgRW5lcmd5IChcdTAzQTlcdTAzOUIpIGFuZCB0dW5lIE1hdHRlciAoXHUwM0E5bSkgdG8gdGhyZWFkIHlvdXIgY3VydmUgcmlnaHQgdGhyb3VnaCB0aGUgZGF0YS4nLFxuICAgIHRpcDogJ0luIE1pc3Npb24gMywgeW91IHdpbGwgdW5sb2NrIHRoZSB3IHNsaWRlciB0byB0ZXN0IG1vZGVybiBERVNJIGhpbnRzIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21ldGVyJyxcbiAgICB0YXJnZXRTZWxlY3RvcjogJyNmaXQtbWV0ZXItY2FyZCcsXG4gICAgdGl0bGU6ICc1LiBUcmFjayBGaXQgQWNjdXJhY3kgKFx1MDNDN1x1MDBCMiknLFxuICAgIGJvZHk6ICdZb3VyIEZpdCBBY2N1cmFjeSBtZXRlciB1cGRhdGVzIGxpdmUgdXNpbmcgcmVkdWNlZCBjaGktc3F1YXJlZCAoXHUwM0M3XHUwMEIyL2RvZikuIFJlYWNoIDkwJSsgYWNjdXJhY3kgdG8gY29tcGxldGUgZWFjaCBDb3Ntb2xvZ2lzdCBNaXNzaW9uIGFuZCByZWRpc2NvdmVyIG91ciBhY2NlbGVyYXRpbmcgdW5pdmVyc2UhJyxcbiAgICB0aXA6ICdUYXAgR2xvc3NhcnkgYW55dGltZSBmb3IgcGxhaW4tRW5nbGlzaCBkZWZpbml0aW9ucy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IE1JU1NJT05TOiBNaXNzaW9uRGVmW10gPSBbXG4gIHtcbiAgICBzdGFnZTogMSxcbiAgICB0aXRsZTogJ1N0YWdlIDE6IFRlc3QgMTk5OCBHcmF2aXR5JyxcbiAgICBzaG9ydEdvYWw6ICdUZXN0IFwiR3Jhdml0eSBPbmx5XCIgJiBpbnNwZWN0IGEgZGlzdGFudCBzdXBlcm5vdmEgKHogPiAwLjUpJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdJbiAxOTk4LCBhc3Ryb25vbWVycyBleHBlY3RlZCBncmF2aXR5IHRvIHNsb3cgZXhwYW5zaW9uLiBTZWxlY3QgdGhlIFwiR3Jhdml0eSBPbmx5XCIgcHJlc2V0IGFuZCB0YXAgYW55IGRpc3RhbnQgc3VwZXJub3ZhICh6ID4gMC41KSB0byBzZWUgd2h5IGl0IGxvb2tzIG15c3RlcmlvdXNseSBkaW1tZXIgdGhhbiBwcmVkaWN0ZWQhJyxcbiAgICByZXdhcmRUaXRsZTogJ0Fub21hbHkgU3BvdHRlZCEnLFxuICAgIHJld2FyZFN1bW1hcnk6XG4gICAgICAnRXZlcnkgZGlzdGFudCBzdXBlcm5vdmEgZmxvYXRzIGFib3ZlIHRoZSBHcmF2aXR5LU9ubHkgY3VydmVcdTIwMTR0aGV5IGFyZSB+MjUlIGRpbW1lciBhbmQgZmFydGhlciBhd2F5IHRoYW4gYSBkZWNlbGVyYXRpbmcgdW5pdmVyc2UgYWxsb3dzIScsXG4gIH0sXG4gIHtcbiAgICBzdGFnZTogMixcbiAgICB0aXRsZTogJ1N0YWdlIDI6IERpc2NvdmVyIERhcmsgRW5lcmd5JyxcbiAgICBzaG9ydEdvYWw6ICdDYWxpYnJhdGUgaGF6ZSwgZXhjbHVkZSBvdXRsaWVycywgJiByZWFjaCBcdTIyNjUgOTAlIEZpdCBBY2N1cmFjeScsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnUnVuIEhhemUgQ2FsaWJyYXRpb24gdG8gdGlnaHRlbiBlcnJvciBiYXJzLCBmaWx0ZXIgb3V0IHRoZSBjcmltc29uIER1c3QgT3V0bGllcnMsIGFuZCB0dW5lIE1hdHRlciAoXHUwM0E5bSkgKyBEYXJrIEVuZXJneSAoXHUwM0E5XHUwMzlCKSB1bnRpbCB5b3VyIGN1cnZlIGFjaGlldmVzIFx1MjI2NSA5MCUgRml0IEFjY3VyYWN5IScsXG4gICAgcmV3YXJkVGl0bGU6ICdDb3NtaWMgQWNjZWxlcmF0aW9uIENvbmZpcm1lZCEnLFxuICAgIHJld2FyZFN1bW1hcnk6XG4gICAgICAnV2l0aCB+MzAlIE1hdHRlciBhbmQgfjcwJSBEYXJrIEVuZXJneSAodyA9IC0xKSwgeW91ciBjdXJ2ZSB0aHJlYWRzIGFsbCBzdXBlcm5vdmFlISBZb3UganVzdCByZWRpc2NvdmVyZWQgdGhlIGFjY2VsZXJhdGluZyB1bml2ZXJzZS4nLFxuICB9LFxuICB7XG4gICAgc3RhZ2U6IDMsXG4gICAgdGl0bGU6ICdTdGFnZSAzOiBERVNJIEZyb250aWVyIChFdm9sdmluZyB3PyknLFxuICAgIHNob3J0R29hbDogJ1N3aXRjaCB0byBERVNJIERhdGFzZXQgJiB0dW5lIHcgdG8gcmVhY2ggXHUyMjY1IDkyJSBGaXQgQWNjdXJhY3knLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ01vZGVybiBERVNJIG9ic2VydmF0aW9ucyBoaW50IERhcmsgRW5lcmd5IG1pZ2h0IHNsb3dseSB3ZWFrZW4gb3ZlciB0aW1lICh3IFx1MjI2MCAtMSkuIExvYWQgdGhlIERFU0kgRGF0YXNldCBhbmQgdHVuZSB0aGUgRXF1YXRpb24gb2YgU3RhdGUgKHcpIHNsaWRlciBhbG9uZ3NpZGUgXHUwM0E5bSBhbmQgXHUwM0E5XHUwMzlCIHRvIHJlYWNoIFx1MjI2NSA5MiUgRml0IEFjY3VyYWN5IScsXG4gICAgcmV3YXJkVGl0bGU6ICdGcm9udGllciBDb3Ntb2xvZ2lzdCEnLFxuICAgIHJld2FyZFN1bW1hcnk6XG4gICAgICAnQnkgYWxsb3dpbmcgdyBcdTIyNDggLTAuODIsIHlvdXIgbW9kZWwgY2FwdHVyZXMgdGhlIHN1YnRsZSBoaWdoLXJlZHNoaWZ0IHNoaWZ0XHUyMDE0Y29ubmVjdGluZyB0aGUgMTk5OCBicmVha3Rocm91Z2ggdG8gdG9kYXlcdTIwMTlzIGN1dHRpbmctZWRnZSBEYXJrIEVuZXJneSBteXN0ZXJ5IScsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IENvc21vbG9neVBhcmFtcywgRGF0YXNldE1vZGUsIEZpdE1ldHJpY3MsIFN1cGVybm92YSB9IGZyb20gJy4vdHlwZXMnO1xuXG4vLyBTcGVlZCBvZiBsaWdodCAvIEgwIGluIE1wYyAodXNpbmcgSDAgPSA3MCBrbS9zL01wYylcbmNvbnN0IERIX01QQyA9IDI5OTc5Mi40NTggLyA3MC4wOyAvLyB+NDI4Mi43NSBNcGNcblxuZXhwb3J0IGNvbnN0IFBSRVNFVF9NT0RFTFM6IFJlY29yZDxcbiAgJ2dyYXZpdHknIHwgJ2xhbWJkYUNETScgfCAnZGVzaScgfCAnb3BlbicsXG4gIHsgbmFtZTogc3RyaW5nOyBsYWJlbDogc3RyaW5nOyBwYXJhbXM6IENvc21vbG9neVBhcmFtcyB9XG4+ID0ge1xuICBncmF2aXR5OiB7XG4gICAgbmFtZTogJ0dyYXZpdHkgT25seScsXG4gICAgbGFiZWw6ICdEZWNlbGVyYXRpbmcgVW5pdmVyc2UgKDE5OTggRXhwZWN0YXRpb24pJyxcbiAgICBwYXJhbXM6IHsgb21lZ2FNOiAxLjAsIG9tZWdhTDogMC4wLCB3OiAtMS4wIH0sXG4gIH0sXG4gIG9wZW46IHtcbiAgICBuYW1lOiAnTG93LU1hdHRlciBDb2FzdGluZycsXG4gICAgbGFiZWw6ICdFbXB0eSAvIENvYXN0aW5nIFVuaXZlcnNlIChObyBEYXJrIEVuZXJneSknLFxuICAgIHBhcmFtczogeyBvbWVnYU06IDAuMywgb21lZ2FMOiAwLjAsIHc6IC0xLjAgfSxcbiAgfSxcbiAgbGFtYmRhQ0RNOiB7XG4gICAgbmFtZTogJ0RhcmsgRW5lcmd5IChcdTAzOUJDRE0pJyxcbiAgICBsYWJlbDogJ0FjY2VsZXJhdGluZyBVbml2ZXJzZSAoQ29uc3RhbnQgdyA9IC0xKScsXG4gICAgcGFyYW1zOiB7IG9tZWdhTTogMC4zMCwgb21lZ2FMOiAwLjcwLCB3OiAtMS4wIH0sXG4gIH0sXG4gIGRlc2k6IHtcbiAgICBuYW1lOiAnREVTSSBFdm9sdmluZyBIaW50JyxcbiAgICBsYWJlbDogJ1Nsb3dseSBXZWFrZW5pbmcgRGFyayBFbmVyZ3kgKHcgPSAtMC44MiknLFxuICAgIHBhcmFtczogeyBvbWVnYU06IDAuMzEsIG9tZWdhTDogMC42OSwgdzogLTAuODIgfSxcbiAgfSxcbn07XG5cbi8qKlxuICogRXZhbHVhdGVzIGRpbWVuc2lvbmxlc3MgSHViYmxlIHBhcmFtZXRlciBFKHopIGZvciBhIGdlbmVyYWwgd0NETSB1bml2ZXJzZS5cbiAqIENsYW1wZWQgc2FmZWx5IHNvIGV2ZW4gZXh0cmVtZSBzbGlkZXIgY29tYmluYXRpb25zIG5ldmVyIHByb2R1Y2UgTmFOLlxuICovXG5mdW5jdGlvbiBldmFsRSh6OiBudW1iZXIsIG9tZWdhTTogbnVtYmVyLCBvbWVnYUw6IG51bWJlciwgdzogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgenAxID0gMS4wICsgejtcbiAgY29uc3Qgb21lZ2FLID0gMS4wIC0gb21lZ2FNIC0gb21lZ2FMO1xuICBjb25zdCBtYXR0ZXJUZXJtID0gb21lZ2FNICogenAxICogenAxICogenAxO1xuICBjb25zdCBkZVRlcm0gPSBvbWVnYUwgKiBNYXRoLnBvdyh6cDEsIDMuMCAqICgxLjAgKyB3KSk7XG4gIGNvbnN0IGN1cnZUZXJtID0gb21lZ2FLICogenAxICogenAxO1xuICBjb25zdCBlMiA9IG1hdHRlclRlcm0gKyBkZVRlcm0gKyBjdXJ2VGVybTtcbiAgcmV0dXJuIE1hdGguc3FydChNYXRoLm1heCgwLjAyLCBlMikpO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIGNvc21vbG9naWNhbCBkaXN0YW5jZSBtb2R1bHVzIFx1MDNCQyh6KSA9IDUgbG9nMTAoZF9MIC8gTXBjKSArIDI1XG4gKiB1c2luZyBTaW1wc29uJ3MgcnVsZSBpbnRlZ3JhdGlvbiAoMjQgc3ViaW50ZXJ2YWxzLCBhY2N1cmFjeSA8IDFlLTUgbWFnKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRpc3RhbmNlTW9kdWx1cyh6OiBudW1iZXIsIHBhcmFtczogQ29zbW9sb2d5UGFyYW1zKTogbnVtYmVyIHtcbiAgY29uc3QgelNhZmUgPSBNYXRoLm1heCgwLjAwMiwgeik7XG4gIGNvbnN0IHsgb21lZ2FNLCBvbWVnYUwsIHcgfSA9IHBhcmFtcztcbiAgY29uc3QgTiA9IDI0O1xuICBjb25zdCBoID0gelNhZmUgLyBOO1xuXG4gIGxldCBzdW0gPSAxLjAgLyBldmFsRSgwLCBvbWVnYU0sIG9tZWdhTCwgdykgKyAxLjAgLyBldmFsRSh6U2FmZSwgb21lZ2FNLCBvbWVnYUwsIHcpO1xuICBmb3IgKGxldCBpID0gMTsgaSA8IE47IGkrKykge1xuICAgIGNvbnN0IHppID0gaSAqIGg7XG4gICAgc3VtICs9IChpICUgMiA9PT0gMCA/IDIuMCA6IDQuMCkgLyBldmFsRSh6aSwgb21lZ2FNLCBvbWVnYUwsIHcpO1xuICB9XG4gIGNvbnN0IGNoaSA9IChoIC8gMy4wKSAqIHN1bTsgLy8gZGltZW5zaW9ubGVzcyBjb21vdmluZyBpbnRlZ3JhbFxuXG4gIGNvbnN0IG9tZWdhSyA9IDEuMCAtIG9tZWdhTSAtIG9tZWdhTDtcbiAgbGV0IGRtOiBudW1iZXI7XG4gIGlmIChNYXRoLmFicyhvbWVnYUspIDwgMWUtNCkge1xuICAgIGRtID0gREhfTVBDICogY2hpO1xuICB9IGVsc2UgaWYgKG9tZWdhSyA+IDApIHtcbiAgICBjb25zdCBzcSA9IE1hdGguc3FydChvbWVnYUspO1xuICAgIGRtID0gKERIX01QQyAvIHNxKSAqIE1hdGguc2luaChzcSAqIGNoaSk7XG4gIH0gZWxzZSB7XG4gICAgY29uc3Qgc3EgPSBNYXRoLnNxcnQoLW9tZWdhSyk7XG4gICAgY29uc3QgYXJnID0gTWF0aC5taW4oTWF0aC5QSSAqIDAuOTIsIHNxICogY2hpKTtcbiAgICBkbSA9IChESF9NUEMgLyBzcSkgKiBNYXRoLnNpbihhcmcpO1xuICB9XG5cbiAgY29uc3QgZEwgPSBNYXRoLm1heCgxLjAsICgxLjAgKyB6U2FmZSkgKiBkbSk7XG4gIHJldHVybiA1LjAgKiBNYXRoLmxvZzEwKGRMKSArIDI1LjA7XG59XG5cbi8qKlxuICogUmV0dXJucyB0aGUgY3VycmVudGx5IGRpc3BsYXllZCAoaW50ZXJwb2xhdGVkIGR1cmluZyBjYWxpYnJhdGlvbikgYXBwYXJlbnQgYnJpZ2h0bmVzcyBcdTAzQkNcbiAqIGFuZCB1bmNlcnRhaW50eSBcdTAzQzMgZm9yIGEgc3VwZXJub3ZhIGluIHRoZSBhY3RpdmUgZGF0YXNldC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldFN1cGVybm92YU9icyhcbiAgc246IFN1cGVybm92YSxcbiAgbW9kZTogRGF0YXNldE1vZGVcbik6IHsgbXU6IG51bWJlcjsgc2lnbWE6IG51bWJlciB9IHtcbiAgY29uc3QgcmF3TXUgPSBtb2RlID09PSAnMTk5OCcgPyBzbi5tdVJhdyA6IHNuLm11RGVzaVJhdztcbiAgY29uc3QgY2xlYW5NdSA9IG1vZGUgPT09ICcxOTk4JyA/IHNuLm11Q2xlYW4gOiBzbi5tdURlc2lDbGVhbjtcbiAgY29uc3QgdCA9IHNuLmNhbGliQW5pbTtcbiAgcmV0dXJuIHtcbiAgICBtdTogcmF3TXUgKyAoY2xlYW5NdSAtIHJhd011KSAqIHQsXG4gICAgc2lnbWE6IHNuLnNpZ21hUmF3ICsgKHNuLnNpZ21hQ2xlYW4gLSBzbi5zaWdtYVJhdykgKiB0LFxuICB9O1xufVxuXG4vKipcbiAqIENvbXB1dGVzIGNoaS1zcXVhcmVkLCByZWR1Y2VkIGNoaS1zcXVhcmVkLCBmaXQgYWNjdXJhY3kgKDAtMTAwKSwgYW5kIGhpZ2gteiByZXNpZHVhbHMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUZpdChcbiAgc3VwZXJub3ZhZTogU3VwZXJub3ZhW10sXG4gIHBhcmFtczogQ29zbW9sb2d5UGFyYW1zLFxuICBtb2RlOiBEYXRhc2V0TW9kZVxuKTogRml0TWV0cmljcyB7XG4gIGxldCBjaGkyID0gMDtcbiAgbGV0IGFjdGl2ZUNvdW50ID0gMDtcbiAgbGV0IGNhbGlicmF0ZWRDb3VudCA9IDA7XG4gIGxldCBoYXplUmVtYWluaW5nID0gMDtcbiAgbGV0IG91dGxpZXJzRXhjbHVkZWQgPSAwO1xuICBsZXQgaGlnaFpTdW0gPSAwO1xuICBsZXQgaGlnaFpDb3VudCA9IDA7XG5cbiAgZm9yIChjb25zdCBzbiBvZiBzdXBlcm5vdmFlKSB7XG4gICAgaWYgKHNuLmNhbGlicmF0ZWQpIGNhbGlicmF0ZWRDb3VudCsrO1xuICAgIGlmIChzbi5oYXplTGV2ZWwgIT09ICdjbGVhcicgJiYgIXNuLmNhbGlicmF0ZWQgJiYgIXNuLmV4Y2x1ZGVkKSB7XG4gICAgICBoYXplUmVtYWluaW5nKys7XG4gICAgfVxuICAgIGlmIChzbi5pc091dGxpZXIgJiYgc24uZXhjbHVkZWQpIHtcbiAgICAgIG91dGxpZXJzRXhjbHVkZWQrKztcbiAgICB9XG4gICAgaWYgKHNuLmV4Y2x1ZGVkKSBjb250aW51ZTtcblxuICAgIGNvbnN0IHsgbXUsIHNpZ21hIH0gPSBnZXRTdXBlcm5vdmFPYnMoc24sIG1vZGUpO1xuICAgIGNvbnN0IG1vZGVsTXUgPSBkaXN0YW5jZU1vZHVsdXMoc24ueiwgcGFyYW1zKTtcbiAgICBjb25zdCBkaWZmID0gbXUgLSBtb2RlbE11O1xuICAgIGNvbnN0IHB1bGwgPSBkaWZmIC8gc2lnbWE7XG4gICAgY2hpMiArPSBwdWxsICogcHVsbDtcbiAgICBhY3RpdmVDb3VudCsrO1xuXG4gICAgaWYgKHNuLnogPj0gMC41KSB7XG4gICAgICBoaWdoWlN1bSArPSBkaWZmO1xuICAgICAgaGlnaFpDb3VudCsrO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGRvZiA9IE1hdGgubWF4KDEsIGFjdGl2ZUNvdW50IC0gMik7XG4gIGNvbnN0IGNoaTJSZWR1Y2VkID0gY2hpMiAvIGRvZjtcbiAgY29uc3QgbWVhbkhpZ2haUmVzaWR1YWwgPSBoaWdoWkNvdW50ID4gMCA/IGhpZ2haU3VtIC8gaGlnaFpDb3VudCA6IDA7XG5cbiAgLy8gTWFwIHJlZHVjZWQgY2hpLXNxdWFyZWQgaW50byBhIGNsZWFyIDAtMTAwJSBGaXQgQWNjdXJhY3kgc2NvcmUuXG4gIC8vIFJlZHVjZWQgY2hpMiA8PSAxLjA1IGdpdmVzIH45Ni0xMDAlOyBjaGkyIH4gMi4wIGdpdmVzIH42NSU7IGNoaTIgPiA1IGRyb3BzIGJlbG93IDIwJS5cbiAgbGV0IGZpdFNjb3JlID0gTWF0aC5yb3VuZCgxMDAgKiBNYXRoLmV4cCgtMC40MiAqIE1hdGgubWF4KDAsIGNoaTJSZWR1Y2VkIC0gMC44OCkpKTtcbiAgLy8gU2xpZ2h0IGJvbnVzIHBlbmFsdHkgaWYgcmF3IHVuY2FsaWJyYXRlZCBoYXplIGlzIHN0aWxsIGJsdXJyaW5nIHRoZSBkYXRhc2V0XG4gIGlmIChoYXplUmVtYWluaW5nID4gMCAmJiBmaXRTY29yZSA+IDg4KSB7XG4gICAgZml0U2NvcmUgPSBNYXRoLm1heCg4MiwgZml0U2NvcmUgLSBNYXRoLm1pbig4LCBNYXRoLmNlaWwoaGF6ZVJlbWFpbmluZyAqIDAuNykpKTtcbiAgfVxuICBmaXRTY29yZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgZml0U2NvcmUpKTtcblxuICBsZXQgdmVyZGljdDogJ3Bvb3InIHwgJ2Nsb3NlJyB8ICdleGNlbGxlbnQnID0gJ3Bvb3InO1xuICBsZXQgdmVyZGljdExhYmVsID0gJ1BPT1IgRklUJztcbiAgaWYgKGZpdFNjb3JlID49IDkwKSB7XG4gICAgdmVyZGljdCA9ICdleGNlbGxlbnQnO1xuICAgIHZlcmRpY3RMYWJlbCA9ICdFWENFTExFTlQgRklUJztcbiAgfSBlbHNlIGlmIChmaXRTY29yZSA+PSA2OCkge1xuICAgIHZlcmRpY3QgPSAnY2xvc2UnO1xuICAgIHZlcmRpY3RMYWJlbCA9ICdDTE9TRSBGSVQnO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBjaGkyLFxuICAgIGNoaTJSZWR1Y2VkLFxuICAgIGZpdFNjb3JlLFxuICAgIGFjdGl2ZUNvdW50LFxuICAgIGNhbGlicmF0ZWRDb3VudCxcbiAgICBoYXplUmVtYWluaW5nLFxuICAgIG91dGxpZXJzRXhjbHVkZWQsXG4gICAgbWVhbkhpZ2haUmVzaWR1YWwsXG4gICAgdmVyZGljdCxcbiAgICB2ZXJkaWN0TGFiZWwsXG4gIH07XG59XG5cbi8qKlxuICogUGxhaW4tRW5nbGlzaCBkZXNjcmlwdGlvbiBvZiB0aGUgY3VycmVudCB1bml2ZXJzZSBwaHlzaWNzIGJhc2VkIG9uIHNsaWRlcnMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkZXNjcmliZVVuaXZlcnNlU3RhdGUocGFyYW1zOiBDb3Ntb2xvZ3lQYXJhbXMpOiB7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGRldGFpbDogc3RyaW5nO1xuICB0b25lOiAnZW1lcmFsZCcgfCAnYW1iZXInIHwgJ2NyaW1zb24nO1xufSB7XG4gIGNvbnN0IHsgb21lZ2FNLCBvbWVnYUwsIHcgfSA9IHBhcmFtcztcbiAgLy8gRGVjZWxlcmF0aW9uIHBhcmFtZXRlciBxMCA9IE9tZWdhX20gLyAyICsgT21lZ2FfTCAqICgxICsgM3cpIC8gMlxuICBjb25zdCBxMCA9IG9tZWdhTSAqIDAuNSArIG9tZWdhTCAqICgxICsgMyAqIHcpICogMC41O1xuXG4gIGlmIChvbWVnYUwgPCAwLjA4KSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRpdGxlOiAnR3Jhdml0eS1Eb21pbmF0ZWQgKERlY2VsZXJhdGluZyknLFxuICAgICAgZGV0YWlsOiAnR3Jhdml0eSBwdWxscyBnYWxheGllcyBpbndhcmQsIHNsb3dpbmcgY29zbWljIGV4cGFuc2lvbiBvdmVyIHRpbWUuJyxcbiAgICAgIHRvbmU6ICdjcmltc29uJyxcbiAgICB9O1xuICB9XG4gIGlmIChxMCA+IDAuMDUpIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGl0bGU6ICdTdGlsbCBTbG93aW5nIERvd24nLFxuICAgICAgZGV0YWlsOiAnTWF0dGVyIGdyYXZpdHkgb3V0d2VpZ2hzIERhcmsgRW5lcmd5XHUyMDE0ZXhwYW5zaW9uIGlzIHN0aWxsIGRlY2VsZXJhdGluZy4nLFxuICAgICAgdG9uZTogJ2FtYmVyJyxcbiAgICB9O1xuICB9XG4gIGlmIChNYXRoLmFicyh3ICsgMS4wKSA+IDAuMDgpIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGl0bGU6IHcgPiAtMSA/ICdBY2NlbGVyYXRpbmcgKFdlYWtlbmluZyBEYXJrIEVuZXJneSknIDogJ0FjY2VsZXJhdGluZyAoUGhhbnRvbSBEYXJrIEVuZXJneSknLFxuICAgICAgZGV0YWlsOlxuICAgICAgICB3ID4gLTFcbiAgICAgICAgICA/IGB3ID0gJHt3LnRvRml4ZWQoMil9IHRlc3RzIERFU0ktc3R5bGUgaGludHMgdGhhdCBEYXJrIEVuZXJneSBtYXkgc2xvd2x5IGZhZGUgb3ZlciBjb3NtaWMgdGltZS5gXG4gICAgICAgICAgOiBgdyA9ICR7dy50b0ZpeGVkKDIpfSBtb2RlbHMgRGFyayBFbmVyZ3kgZ3Jvd2luZyBldmVuIHN0cm9uZ2VyIGFzIHNwYWNlIGV4cGFuZHMuYCxcbiAgICAgIHRvbmU6ICdhbWJlcicsXG4gICAgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHRpdGxlOiAnQWNjZWxlcmF0aW5nIENvc21vcyAoXHUwMzlCQ0RNKScsXG4gICAgZGV0YWlsOiBgRGFyayBFbmVyZ3kgKCR7TWF0aC5yb3VuZChvbWVnYUwgKiAxMDApfSUpIHB1c2hlcyBzcGFjZSBhcGFydCBmYXN0ZXIgYW5kIGZhc3RlciFgLFxuICAgIHRvbmU6ICdlbWVyYWxkJyxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBkaXN0YW5jZU1vZHVsdXMgfSBmcm9tICcuLi9jb3Ntb2xvZ3knO1xuaW1wb3J0IHsgSGF6ZUxldmVsLCBTdXBlcm5vdmEgfSBmcm9tICcuLi90eXBlcyc7XG5cbi8vIERldGVybWluaXN0aWMgUFJORyAoTXVsYmVycnkzMikgc28gdGhlIDQwIHN1cGVybm92YWUgYXJlIGNvbnNpc3RlbnQgZXZlcnkgc2Vzc2lvblxuZnVuY3Rpb24gbXVsYmVycnkzMihzZWVkOiBudW1iZXIpOiAoKSA9PiBudW1iZXIge1xuICBsZXQgYSA9IHNlZWQgPj4+IDA7XG4gIHJldHVybiAoKSA9PiB7XG4gICAgYSB8PSAwO1xuICAgIGEgPSAoYSArIDB4NmQyYjc5ZjUpIHwgMDtcbiAgICBsZXQgdCA9IE1hdGguaW11bChhIF4gKGEgPj4+IDE1KSwgMSB8IGEpO1xuICAgIHQgPSAodCArIE1hdGguaW11bCh0IF4gKHQgPj4+IDcpLCA2MSB8IHQpKSBeIHQ7XG4gICAgcmV0dXJuICgodCBeICh0ID4+PiAxNCkpID4+PiAwKSAvIDQyOTQ5NjcyOTY7XG4gIH07XG59XG5cbmZ1bmN0aW9uIHJhbmROb3JtYWwocm5nOiAoKSA9PiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCB1MSA9IE1hdGgubWF4KDFlLTYsIHJuZygpKTtcbiAgY29uc3QgdTIgPSBybmcoKTtcbiAgcmV0dXJuIE1hdGguc3FydCgtMi4wICogTWF0aC5sb2codTEpKSAqIE1hdGguY29zKDIuMCAqIE1hdGguUEkgKiB1Mik7XG59XG5cbmNvbnN0IEhPU1RfR0FMQVhJRVMgPSBbXG4gICdOR0MgNDUyNicsICdFU08gMzI1LUc0JywgJ1VHQyA5MzkxJywgJ01DRyArMDEtMzInLCAnUEdDIDUxMjA0JyxcbiAgJ0lDIDIxNjMnLCAnU0RTUyBKMTQxMicsICdHT09EUy1OIDg4JywgJ0NPU01PUy00MTInLCAnVURGLTE5MDQnLFxuICAnQUVHSVMtNzcnLCAnRUdTLTIxOScsICdTWERTLTUwMycsICdERVNJLUcxMDQnLCAnQ0FOREVMUy0xOScsXG4gICdNQUNTLUowNycsICdBYmVsbCAxNjg5LUInLCAnQ0wgMDAyNC05JywgJ0hERi1OIDQ0JywgJ0hVREYtMzA5Jyxcbl07XG5cbmNvbnN0IFRFTEVTQ09QRVMgPSBbXG4gICdDZXJybyBUb2xvbG8gNG0nLFxuICAnS2VjayBEZWVwIEltYWdlcicsXG4gICdTcGFjZSBUZWxlc2NvcGUgV0ZQQycsXG4gICdWZXJ5IExhcmdlIEFycmF5IE9wdC4nLFxuICAnREVTSSBTcGVjdHJvZ3JhcGgnLFxuICAnU3ViYXJ1IFByaW1lIEZvY3VzJyxcbl07XG5cbi8vIDQwIHJlZHNoaWZ0cyBzcGFubmluZyBsb2NhbCB1bml2ZXJzZSAoej0wLjAxNCkgdG8gZGVlcCBzcGFjZSAoej0xLjE4KVxuY29uc3QgUkVEU0hJRlRTOiBudW1iZXJbXSA9IFtcbiAgMC4wMTQsIDAuMDIxLCAwLjAyOSwgMC4wMzgsIDAuMDQ5LCAwLjA2MiwgMC4wNzgsIDAuMDk1LFxuICAwLjExOCwgMC4xNDUsIDAuMTc2LCAwLjIxMCwgMC4yNDgsIDAuMjg1LCAwLjMyMiwgMC4zNjAsXG4gIDAuMzk4LCAwLjQzNSwgMC40NzAsIDAuNTA1LCAwLjU0MCwgMC41NzgsIDAuNjE1LCAwLjY1MixcbiAgMC42OTAsIDAuNzI4LCAwLjc2NSwgMC44MDIsIDAuODQwLCAwLjg3OCwgMC45MTUsIDAuOTUyLFxuICAwLjk4OCwgMS4wMjIsIDEuMDU1LCAxLjA4OCwgMS4xMTgsIDEuMTQyLCAxLjE2NSwgMS4xODUsXG5dO1xuXG5jb25zdCBTTl9DT0RFUzogc3RyaW5nW10gPSBbXG4gICdTTiAxOTk1YWMnLCAnU04gMTk5NmJvJywgJ1NOIDE5OTdicScsICdTTiAxOTk4YXEnLCAnU04gMTk5OGJ1JyxcbiAgJ1NOIDE5OTllZScsICdTTiAxOTk5YXcnLCAnU04gMTk5N2FwJywgJ1NOIDE5OTdjZScsICdTTiAxOTk4YmEnLFxuICAnU04gMTk5OGJpJywgJ1NOIDE5OTdjaycsICdTTiAxOTk3ZXonLCAnU04gMTk5OGF5JywgJ1NOIDE5OThiZScsXG4gICdTTiAxOTk3ZXEnLCAnU04gMTk5N2ZmJywgJ1NOIDE5OThheCcsICdTTiAxOTk4YXcnLCAnU04gMTk5OEknLFxuICAnU04gMTk5OE0nLCAnU04gMTk5OWZmJywgJ1NOIDE5OTlmaicsICdTTiAxOTk5Zm4nLCAnU04gMTk5OWZ3JyxcbiAgJ1NOIDIwMDBmcicsICdTTiAyMDAxZm8nLCAnU04gMjAwMmRkJywgJ1NOIDIwMDJmdycsICdTTiAyMDAyaHAnLFxuICAnU04gMjAwM2VxJywgJ1NOIDIwMDNhaycsICdTTiAyMDAzZHknLCAnU04gMjAwNGV5JywgJ1NOIDIwMDVpcicsXG4gICdTTiAyMDA2b2EnLCAnU04gMjAyM2RzJywgJ1NOIDIwMjRkZScsICdTTiAyMDI0c2knLCAnU04gMjAyNHV2Jyxcbl07XG5cbi8vIEluZGljZXMgb2Ygc3VwZXJub3ZhZSBhZmZlY3RlZCBieSBhdG1vc3BoZXJpYyBoYXplIC8gZHVzdCwgYW5kIDMgc2V2ZXJlIGR1c3Qgb3V0bGllcnNcbmNvbnN0IE1PREVSQVRFX0hBWkVfSU5ESUNFUyA9IG5ldyBTZXQoWzksIDE0LCAxOCwgMjIsIDI2LCAzMCwgMzQsIDM3XSk7XG5jb25zdCBIRUFWWV9IQVpFX0lORElDRVMgPSBuZXcgU2V0KFsxNiwgMjQsIDMyLCAzOF0pO1xuY29uc3QgT1VUTElFUl9JTkRJQ0VTID0gbmV3IFNldChbMTksIDI4LCAzNl0pO1xuXG5jb25zdCBUUlVFXzE5OTggPSB7IG9tZWdhTTogMC4zMCwgb21lZ2FMOiAwLjcwLCB3OiAtMS4wIH07XG5jb25zdCBUUlVFX0RFU0kgPSB7IG9tZWdhTTogMC4zMSwgb21lZ2FMOiAwLjY5LCB3OiAtMC44MiB9O1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlU3VwZXJub3ZhRGF0YXNldCgpOiBTdXBlcm5vdmFbXSB7XG4gIGNvbnN0IHJuZyA9IG11bGJlcnJ5MzIoMTk5ODA5MjQpO1xuICBjb25zdCBsaXN0OiBTdXBlcm5vdmFbXSA9IFtdO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgNDA7IGkrKykge1xuICAgIGNvbnN0IHogPSBSRURTSElGVFNbaV07XG4gICAgY29uc3QgbmFtZSA9IFNOX0NPREVTW2ldO1xuICAgIGNvbnN0IGhvc3RHYWxheHkgPSBIT1NUX0dBTEFYSUVTW2kgJSBIT1NUX0dBTEFYSUVTLmxlbmd0aF07XG4gICAgY29uc3QgdGVsZXNjb3BlID0gVEVMRVNDT1BFU1tpICUgVEVMRVNDT1BFUy5sZW5ndGhdO1xuXG4gICAgY29uc3QgaXNPdXRsaWVyID0gT1VUTElFUl9JTkRJQ0VTLmhhcyhpKTtcbiAgICBsZXQgaGF6ZUxldmVsOiBIYXplTGV2ZWwgPSAnY2xlYXInO1xuICAgIGlmIChIRUFWWV9IQVpFX0lORElDRVMuaGFzKGkpIHx8IGlzT3V0bGllcikge1xuICAgICAgaGF6ZUxldmVsID0gJ2hlYXZ5JztcbiAgICB9IGVsc2UgaWYgKE1PREVSQVRFX0hBWkVfSU5ESUNFUy5oYXMoaSkpIHtcbiAgICAgIGhhemVMZXZlbCA9ICdtb2RlcmF0ZSc7XG4gICAgfVxuXG4gICAgLy8gVHJ1ZSB1bmRlcmx5aW5nIGRpc3RhbmNlIG1vZHVsdXMgZm9yIGJvdGggZGF0YXNldHNcbiAgICBjb25zdCB0cnVlMTk5OCA9IGRpc3RhbmNlTW9kdWx1cyh6LCBUUlVFXzE5OTgpO1xuICAgIGNvbnN0IHRydWVEZXNpID0gZGlzdGFuY2VNb2R1bHVzKHosIFRSVUVfREVTSSk7XG5cbiAgICAvLyBJbnRyaW5zaWMgVHlwZSBJYSBzY2F0dGVyICh+MC4xMCAtIDAuMTQgbWFnKVxuICAgIGNvbnN0IHNpZ21hQ2xlYW4gPSBOdW1iZXIoKDAuMTEgKyB6ICogMC4wNyArIHJuZygpICogMC4wMykudG9GaXhlZCgzKSk7XG4gICAgY29uc3QgaW50cmluc2ljTm9pc2UgPSByYW5kTm9ybWFsKHJuZykgKiBzaWdtYUNsZWFuICogMC42MjtcblxuICAgIC8vIEF0bW9zcGhlcmljIGhhemUgLyBjb3NtaWMgZHVzdCB3aWRlbnMgZXJyb3IgYmFyIGFuZCBiaWFzZXMgYXBwYXJlbnQgZGltbmVzc1xuICAgIGxldCBoYXplQmlhcyA9IDA7XG4gICAgbGV0IHNpZ21hUmF3ID0gc2lnbWFDbGVhbjtcbiAgICBpZiAoaXNPdXRsaWVyKSB7XG4gICAgICAvLyBIZWF2eSBpbnRlcnN0ZWxsYXIgZHVzdCBtYWtlcyBpdCBsb29rIGZhciBkaW1tZXIgdGhhbiBjb3NtaWMgZGlzdGFuY2UgYWxvbmVcbiAgICAgIGhhemVCaWFzID0gKGkgJSAyID09PSAwID8gMSA6IC0xKSAqICgwLjcyICsgcm5nKCkgKiAwLjI1KTtcbiAgICAgIHNpZ21hUmF3ID0gTnVtYmVyKChzaWdtYUNsZWFuICsgMC4zMikudG9GaXhlZCgzKSk7XG4gICAgfSBlbHNlIGlmIChoYXplTGV2ZWwgPT09ICdoZWF2eScpIHtcbiAgICAgIGhhemVCaWFzID0gKHJuZygpID4gMC4zNSA/IDEgOiAtMSkgKiAoMC4zNiArIHJuZygpICogMC4xNik7XG4gICAgICBzaWdtYVJhdyA9IE51bWJlcigoc2lnbWFDbGVhbiArIDAuMjQpLnRvRml4ZWQoMykpO1xuICAgIH0gZWxzZSBpZiAoaGF6ZUxldmVsID09PSAnbW9kZXJhdGUnKSB7XG4gICAgICBoYXplQmlhcyA9IChybmcoKSA+IDAuNCA/IDEgOiAtMSkgKiAoMC4yMCArIHJuZygpICogMC4xMik7XG4gICAgICBzaWdtYVJhdyA9IE51bWJlcigoc2lnbWFDbGVhbiArIDAuMTUpLnRvRml4ZWQoMykpO1xuICAgIH1cblxuICAgIC8vIE91dGxpZXJzIHJlbWFpbiBiaWFzZWQgZXZlbiBhZnRlciBzdGFuZGFyZCBhdG1vc3BoZXJpYyBoYXplIGNhbGlicmF0aW9uXG4gICAgLy8gc28gZmxhZ2dpbmcvZXhjbHVkaW5nIHRoZW0gaXMgYSBtZWFuaW5nZnVsIGRhdGEtaHlnaWVuZSBza2lsbCFcbiAgICBjb25zdCBvdXRsaWVyUmVzaWR1YWwgPSBpc091dGxpZXIgPyBoYXplQmlhcyAqIDAuNzggOiAwO1xuXG4gICAgY29uc3QgbXVDbGVhbiA9IE51bWJlcigodHJ1ZTE5OTggKyBpbnRyaW5zaWNOb2lzZSArIG91dGxpZXJSZXNpZHVhbCkudG9GaXhlZCgzKSk7XG4gICAgY29uc3QgbXVSYXcgPSBOdW1iZXIoKHRydWUxOTk4ICsgaW50cmluc2ljTm9pc2UgKyBoYXplQmlhcykudG9GaXhlZCgzKSk7XG5cbiAgICBjb25zdCBtdURlc2lDbGVhbiA9IE51bWJlcigodHJ1ZURlc2kgKyBpbnRyaW5zaWNOb2lzZSAqIDAuNzIgKyBvdXRsaWVyUmVzaWR1YWwpLnRvRml4ZWQoMykpO1xuICAgIGNvbnN0IG11RGVzaVJhdyA9IE51bWJlcigodHJ1ZURlc2kgKyBpbnRyaW5zaWNOb2lzZSAqIDAuNzIgKyBoYXplQmlhcykudG9GaXhlZCgzKSk7XG5cbiAgICBsZXQgbm90ZSA9ICcnO1xuICAgIGlmIChpc091dGxpZXIpIHtcbiAgICAgIG5vdGUgPVxuICAgICAgICAnRHVzdCBPdXRsaWVyIEFsZXJ0OiBUaGljayBnYWxheHkgZHVzdCBjbG91ZHMgc2V2ZXJlbHkgd2FycGVkIHRoaXMgc3Rhclx1MjAxOXMgYnJpZ2h0bmVzcy4gRXhjbHVkZSBpdCBmcm9tIHRoZSBmaXQgc28gaXQgZG9lc25cdTIwMTl0IHNrZXcgeW91ciBjdXJ2ZSEnO1xuICAgIH0gZWxzZSBpZiAoaGF6ZUxldmVsID09PSAnaGVhdnknKSB7XG4gICAgICBub3RlID1cbiAgICAgICAgJ0hlYXZ5IEF0bW9zcGhlcmljIEhhemU6IEVhcnRoXHUyMDE5cyB1cHBlciBhdG1vc3BoZXJlIGJsdXJyZWQgdGhpcyBmYWludCBsaWdodC4gUnVuIEhhemUgQ2FsaWJyYXRpb24gdG8gc2hyaW5rIGl0cyBlcnJvciBiYXIgYW5kIHJlY292ZXIgdHJ1ZSBicmlnaHRuZXNzLic7XG4gICAgfSBlbHNlIGlmIChoYXplTGV2ZWwgPT09ICdtb2RlcmF0ZScpIHtcbiAgICAgIG5vdGUgPVxuICAgICAgICAnTW9kZXJhdGUgU2t5IEhhemU6IFNsaWdodCBhdG1vc3BoZXJpYyBzY2F0dGVyaW5nIHdpZGVuZWQgdGhlIGVycm9yIG1hcmdpbi4gQ2FsaWJyYXRpbmcgaGF6ZSB3aWxsIHRpZ2h0ZW4gdGhpcyBtZWFzdXJlbWVudC4nO1xuICAgIH0gZWxzZSBpZiAoeiA8IDAuMSkge1xuICAgICAgbm90ZSA9XG4gICAgICAgICdOZWFyYnkgQW5jaG9yOiBDbG9zZSBlbm91Z2ggdGhhdCBncmF2aXR5IGFuZCBEYXJrIEVuZXJneSBiYXJlbHkgZGlmZmVyIGhlcmVcdTIwMTRhbmNob3JzIHRoZSBzdGFydGluZyBzbG9wZSBvZiB0aGUgSHViYmxlIGN1cnZlLic7XG4gICAgfSBlbHNlIGlmICh6ID4gMC44NSkge1xuICAgICAgbm90ZSA9XG4gICAgICAgICdEZWVwLVNwYWNlIFN0YW5kYXJkIENhbmRsZTogRXhwbG9kZWQgb3ZlciA3IGJpbGxpb24geWVhcnMgYWdvISBJdHMgZXh0cmEgZGltbmVzcyBpcyBrZXkgZXZpZGVuY2UgdGhhdCBjb3NtaWMgZXhwYW5zaW9uIHNwZWQgdXAuJztcbiAgICB9IGVsc2Uge1xuICAgICAgbm90ZSA9XG4gICAgICAgICdDbGVhbiBTcGVjdHJ1bTogQ3Jpc3AgVHlwZSBJYSBsaWdodCBjdXJ2ZSB3aXRoIGxvdyB1bmNlcnRhaW50eVx1MjAxNGlkZWFsIGZvciBkaXN0aW5ndWlzaGluZyBkZWNlbGVyYXRpbmcgdnMuIGFjY2VsZXJhdGluZyBleHBhbnNpb24uJztcbiAgICB9XG5cbiAgICBsaXN0LnB1c2goe1xuICAgICAgaWQ6IGkgKyAxLFxuICAgICAgbmFtZSxcbiAgICAgIHosXG4gICAgICBtdVJhdyxcbiAgICAgIG11Q2xlYW4sXG4gICAgICBtdURlc2lSYXcsXG4gICAgICBtdURlc2lDbGVhbixcbiAgICAgIHNpZ21hUmF3LFxuICAgICAgc2lnbWFDbGVhbixcbiAgICAgIGhhemVMZXZlbCxcbiAgICAgIGlzT3V0bGllcixcbiAgICAgIGhvc3RHYWxheHksXG4gICAgICB0ZWxlc2NvcGUsXG4gICAgICBub3RlLFxuICAgICAgY2FsaWJyYXRlZDogaGF6ZUxldmVsID09PSAnY2xlYXInLFxuICAgICAgZXhjbHVkZWQ6IGZhbHNlLFxuICAgICAgaW5zcGVjdGVkOiBmYWxzZSxcbiAgICAgIGNhbGliQW5pbTogaGF6ZUxldmVsID09PSAnY2xlYXInID8gMSA6IDAsXG4gICAgfSk7XG4gIH1cblxuICByZXR1cm4gbGlzdDtcbn1cbiIsICJpbXBvcnQgeyBkaXN0YW5jZU1vZHVsdXMsIGdldFN1cGVybm92YU9icywgUFJFU0VUX01PREVMUyB9IGZyb20gJy4vY29zbW9sb2d5JztcbmltcG9ydCB7IENvc21vbG9neVBhcmFtcywgRGF0YXNldE1vZGUsIFN1cGVybm92YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIERpYWdyYW1WaWV3U3RhdGUge1xuICB6TWluOiBudW1iZXI7XG4gIHpNYXg6IG51bWJlcjtcbiAgbXVNaW46IG51bWJlcjtcbiAgbXVNYXg6IG51bWJlcjtcbn1cblxuY29uc3QgREVGQVVMVF9WSUVXOiBEaWFncmFtVmlld1N0YXRlID0ge1xuICB6TWluOiAwLjAsXG4gIHpNYXg6IDEuMjUsXG4gIG11TWluOiAzMy40LFxuICBtdU1heDogNDUuNCxcbn07XG5cbmludGVyZmFjZSBTdGFyUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgSHViYmxlRGlhZ3JhbSB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltYWdlOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHZpZXc6IERpYWdyYW1WaWV3U3RhdGUgPSB7IC4uLkRFRkFVTFRfVklFVyB9O1xuICBwcml2YXRlIHN0YXJzOiBTdGFyUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIC8vIENhbGlicmF0aW9uIHNjYW5saW5lIGFuaW1hdGlvbiAoMCA9IGluYWN0aXZlLCA+MC4uMSA9IHN3ZWVwaW5nIGxlZnQgdG8gcmlnaHQpXG4gIHByaXZhdGUgc2NhblByb2dyZXNzID0gLTE7XG5cbiAgLy8gUG9pbnRlciBpbnRlcmFjdGlvbiBzdGF0ZVxuICBwcml2YXRlIGlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnTW92ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRZID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRWaWV3OiBEaWFncmFtVmlld1N0YXRlID0geyAuLi5ERUZBVUxUX1ZJRVcgfTtcbiAgcHJpdmF0ZSBob3ZlcmVkSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENhY2hlZCBsYXlvdXQgcmVjdHMgaW4gQ1NTIHBpeGVsc1xuICBwcml2YXRlIHdpZHRoID0gODAwO1xuICBwcml2YXRlIGhlaWdodCA9IDUyMDtcbiAgcHJpdmF0ZSBtYWluUmVjdCA9IHsgeDogNjQsIHk6IDI0LCB3OiA3MTAsIGg6IDMzMCB9O1xuICBwcml2YXRlIHJlc1JlY3QgPSB7IHg6IDY0LCB5OiAzODQsIHc6IDcxMCwgaDogOTYgfTtcblxuICAvLyBDYWxsYmFja3NcbiAgcHJpdmF0ZSBvblNlbGVjdFN1cGVybm92YTogKGlkOiBudW1iZXIgfCBudWxsKSA9PiB2b2lkO1xuICBwcml2YXRlIGdldFN1cGVybm92YWU6ICgpID0+IFN1cGVybm92YVtdO1xuICBwcml2YXRlIGdldFBhcmFtczogKCkgPT4gQ29zbW9sb2d5UGFyYW1zO1xuICBwcml2YXRlIGdldERhdGFzZXRNb2RlOiAoKSA9PiBEYXRhc2V0TW9kZTtcbiAgcHJpdmF0ZSBnZXRTZWxlY3RlZElkOiAoKSA9PiBudW1iZXIgfCBudWxsO1xuICBwcml2YXRlIGdldFNob3dQcmVzZXRzOiAoKSA9PiB7IGdyYXZpdHk6IGJvb2xlYW47IGxhbWJkYTogYm9vbGVhbiB9O1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsXG4gICAgb3B0czoge1xuICAgICAgb25TZWxlY3RTdXBlcm5vdmE6IChpZDogbnVtYmVyIHwgbnVsbCkgPT4gdm9pZDtcbiAgICAgIGdldFN1cGVybm92YWU6ICgpID0+IFN1cGVybm92YVtdO1xuICAgICAgZ2V0UGFyYW1zOiAoKSA9PiBDb3Ntb2xvZ3lQYXJhbXM7XG4gICAgICBnZXREYXRhc2V0TW9kZTogKCkgPT4gRGF0YXNldE1vZGU7XG4gICAgICBnZXRTZWxlY3RlZElkOiAoKSA9PiBudW1iZXIgfCBudWxsO1xuICAgICAgZ2V0U2hvd1ByZXNldHM6ICgpID0+IHsgZ3Jhdml0eTogYm9vbGVhbjsgbGFtYmRhOiBib29sZWFuIH07XG4gICAgfVxuICApIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5vblNlbGVjdFN1cGVybm92YSA9IG9wdHMub25TZWxlY3RTdXBlcm5vdmE7XG4gICAgdGhpcy5nZXRTdXBlcm5vdmFlID0gb3B0cy5nZXRTdXBlcm5vdmFlO1xuICAgIHRoaXMuZ2V0UGFyYW1zID0gb3B0cy5nZXRQYXJhbXM7XG4gICAgdGhpcy5nZXREYXRhc2V0TW9kZSA9IG9wdHMuZ2V0RGF0YXNldE1vZGU7XG4gICAgdGhpcy5nZXRTZWxlY3RlZElkID0gb3B0cy5nZXRTZWxlY3RlZElkO1xuICAgIHRoaXMuZ2V0U2hvd1ByZXNldHMgPSBvcHRzLmdldFNob3dQcmVzZXRzO1xuXG4gICAgLy8gU2VlZCBhbWJpZW50IGJhY2tncm91bmQgc3RhcnNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ4OyBpKyspIHtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIHg6ICgoaSAqIDczLjEzKSAlIDEwMCkgLyAxMDAsXG4gICAgICAgIHk6ICgoaSAqIDQxLjc3KSAlIDEwMCkgLyAxMDAsXG4gICAgICAgIHI6IDAuNyArIChpICUgMykgKiAwLjQ1LFxuICAgICAgICBhbHBoYTogMC4xNSArICgoaSAqIDE5KSAlIDQ1KSAvIDEwMCxcbiAgICAgICAgc3BlZWQ6IDAuMDAyICsgKGkgJSA1KSAqIDAuMDAwOCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIExvYWQgc3VidGxlIG9ic2VydmF0b3J5IGJhY2tkcm9wIGltYWdlXG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdJbWFnZSA9IGltZztcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgaW1nLnNyYyA9ICdhc3NldHMvYmdfb2JzZXJ2YXRvcnkucG5nJztcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclNjYW5Td2VlcCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjYW5Qcm9ncmVzcyA9IDA7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRWaWV3KCk6IHZvaWQge1xuICAgIHRoaXMudmlldyA9IHsgLi4uREVGQVVMVF9WSUVXIH07XG4gIH1cblxuICBwdWJsaWMgem9vbUJ5KGZhY3RvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgekNlbnRlciA9ICh0aGlzLnZpZXcuek1pbiArIHRoaXMudmlldy56TWF4KSAqIDAuNTtcbiAgICBjb25zdCBtdUNlbnRlciA9ICh0aGlzLnZpZXcubXVNaW4gKyB0aGlzLnZpZXcubXVNYXgpICogMC41O1xuICAgIGNvbnN0IHpTcGFuID0gTWF0aC5tYXgoMC4yMiwgTWF0aC5taW4oMS4zLCAodGhpcy52aWV3LnpNYXggLSB0aGlzLnZpZXcuek1pbikgKiBmYWN0b3IpKTtcbiAgICBjb25zdCBtdVNwYW4gPSBNYXRoLm1heCgyLjQsIE1hdGgubWluKDEzLjAsICh0aGlzLnZpZXcubXVNYXggLSB0aGlzLnZpZXcubXVNaW4pICogZmFjdG9yKSk7XG4gICAgdGhpcy52aWV3LnpNaW4gPSBNYXRoLm1heCgtMC4wMiwgekNlbnRlciAtIHpTcGFuICogMC41KTtcbiAgICB0aGlzLnZpZXcuek1heCA9IE1hdGgubWluKDEuMywgdGhpcy52aWV3LnpNaW4gKyB6U3Bhbik7XG4gICAgdGhpcy52aWV3Lm11TWluID0gTWF0aC5tYXgoMzIuNSwgbXVDZW50ZXIgLSBtdVNwYW4gKiAwLjUpO1xuICAgIHRoaXMudmlldy5tdU1heCA9IE1hdGgubWluKDQ2LjUsIHRoaXMudmlldy5tdU1pbiArIG11U3Bhbik7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAocmVjdC53aWR0aCA8IDEwIHx8IHJlY3QuaGVpZ2h0IDwgMTApIHJldHVybjtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gcmVjdC53aWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHJlY3QuaGVpZ2h0O1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZChyZWN0LndpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHJlY3QuaGVpZ2h0ICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMud2lkdGggPCA1MjAgfHwgdGhpcy5oZWlnaHQgPCAzNDA7XG4gICAgY29uc3QgcGFkTGVmdCA9IGNvbXBhY3QgPyA0OCA6IDY2O1xuICAgIGNvbnN0IHBhZFJpZ2h0ID0gY29tcGFjdCA/IDE0IDogMjQ7XG4gICAgY29uc3QgcGFkVG9wID0gY29tcGFjdCA/IDE4IDogMjY7XG4gICAgY29uc3QgcGFkQm90dG9tID0gY29tcGFjdCA/IDMwIDogMzg7XG4gICAgY29uc3QgZ2FwID0gY29tcGFjdCA/IDIyIDogMzA7XG5cbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxMjAsIHRoaXMuaGVpZ2h0IC0gcGFkVG9wIC0gcGFkQm90dG9tIC0gZ2FwKTtcbiAgICBjb25zdCBtYWluSCA9IE1hdGgucm91bmQoYXZhaWxIICogMC43Mik7XG4gICAgY29uc3QgcmVzSCA9IE1hdGgubWF4KDQ0LCBhdmFpbEggLSBtYWluSCk7XG4gICAgY29uc3QgcGxvdFcgPSBNYXRoLm1heCgxMjAsIHRoaXMud2lkdGggLSBwYWRMZWZ0IC0gcGFkUmlnaHQpO1xuXG4gICAgdGhpcy5tYWluUmVjdCA9IHsgeDogcGFkTGVmdCwgeTogcGFkVG9wLCB3OiBwbG90VywgaDogbWFpbkggfTtcbiAgICB0aGlzLnJlc1JlY3QgPSB7IHg6IHBhZExlZnQsIHk6IHBhZFRvcCArIG1haW5IICsgZ2FwLCB3OiBwbG90VywgaDogcmVzSCB9O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIGlmICh0aGlzLnNjYW5Qcm9ncmVzcyA+PSAwKSB7XG4gICAgICB0aGlzLnNjYW5Qcm9ncmVzcyArPSBkdCAqIDEuNDU7XG4gICAgICBpZiAodGhpcy5zY2FuUHJvZ3Jlc3MgPiAxLjE1KSB7XG4gICAgICAgIHRoaXMuc2NhblByb2dyZXNzID0gLTE7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IHNucyA9IHRoaXMuZ2V0U3VwZXJub3ZhZSgpO1xuICAgIGZvciAoY29uc3Qgc24gb2Ygc25zKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSBzbi5jYWxpYnJhdGVkID8gMSA6IDA7XG4gICAgICBpZiAoc24uY2FsaWJBbmltICE9PSB0YXJnZXQpIHtcbiAgICAgICAgY29uc3QgZGlmZiA9IHRhcmdldCAtIHNuLmNhbGliQW5pbTtcbiAgICAgICAgc24uY2FsaWJBbmltICs9IGRpZmYgKiBNYXRoLm1pbigxLCBkdCAqIDcuNSk7XG4gICAgICAgIGlmIChNYXRoLmFicyh0YXJnZXQgLSBzbi5jYWxpYkFuaW0pIDwgMC4wMDUpIHtcbiAgICAgICAgICBzbi5jYWxpYkFuaW0gPSB0YXJnZXQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHpUb1goejogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCB0ID0gKHogLSB0aGlzLnZpZXcuek1pbikgLyAodGhpcy52aWV3LnpNYXggLSB0aGlzLnZpZXcuek1pbik7XG4gICAgcmV0dXJuIHRoaXMubWFpblJlY3QueCArIHQgKiB0aGlzLm1haW5SZWN0Lnc7XG4gIH1cblxuICBwcml2YXRlIG11VG9ZKG11OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IHQgPSAobXUgLSB0aGlzLnZpZXcubXVNaW4pIC8gKHRoaXMudmlldy5tdU1heCAtIHRoaXMudmlldy5tdU1pbik7XG4gICAgcmV0dXJuIHRoaXMubWFpblJlY3QueSArIHRoaXMubWFpblJlY3QuaCAtIHQgKiB0aGlzLm1haW5SZWN0Lmg7XG4gIH1cblxuICBwcml2YXRlIHJlc1RvWShkZWx0YU11OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IG1heFJlcyA9IDEuMTU7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KC1tYXhSZXMsIE1hdGgubWluKG1heFJlcywgZGVsdGFNdSkpO1xuICAgIGNvbnN0IHQgPSAoY2xhbXBlZCArIG1heFJlcykgLyAoMiAqIG1heFJlcyk7XG4gICAgcmV0dXJuIHRoaXMucmVzUmVjdC55ICsgdGhpcy5yZXNSZWN0LmggLSB0ICogdGhpcy5yZXNSZWN0Lmg7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IFcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IEggPSB0aGlzLmhlaWdodDtcblxuICAgIC8vIDEuIE9ic2lkaWFuIGJhc2UgZmlsbFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA5MEQxMic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIFcsIEgpO1xuXG4gICAgLy8gMi4gU3VidGxlIG9ic2VydmF0b3J5IGJhY2tkcm9wIGltYWdlXG4gICAgaWYgKHRoaXMuYmdMb2FkZWQgJiYgdGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC4yNDtcbiAgICAgIGNvbnN0IGltZ1JhdGlvID0gdGhpcy5iZ0ltYWdlLndpZHRoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodDtcbiAgICAgIGNvbnN0IGNhbnZhc1JhdGlvID0gVyAvIEg7XG4gICAgICBsZXQgZHcgPSBXO1xuICAgICAgbGV0IGRoID0gSDtcbiAgICAgIGxldCBkeCA9IDA7XG4gICAgICBsZXQgZHkgPSAwO1xuICAgICAgaWYgKGNhbnZhc1JhdGlvID4gaW1nUmF0aW8pIHtcbiAgICAgICAgZGggPSBXIC8gaW1nUmF0aW87XG4gICAgICAgIGR5ID0gKEggLSBkaCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkdyA9IEggKiBpbWdSYXRpbztcbiAgICAgICAgZHggPSAoVyAtIGR3KSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltYWdlLCBkeCwgZHksIGR3LCBkaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDMuIFNvZnQgZHJpZnRpbmcgYmFja2dyb3VuZCBzdGFyZmllbGRcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXJzKSB7XG4gICAgICBjb25zdCBzeCA9ICgocy54ICsgdGhpcy50aW1lICogcy5zcGVlZCAqIDAuMTIpICUgMSkgKiBXO1xuICAgICAgY29uc3Qgc3kgPSBzLnkgKiBIO1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNyArIDAuMyAqIE1hdGguc2luKHRoaXMudGltZSAqIDEuOCArIHMueCAqIDIwKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxNjcsIDI0MywgMjA4LCAke3MuYWxwaGEgKiB0d2lua2xlfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIHMuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIGNvbnN0IG0gPSB0aGlzLm1haW5SZWN0O1xuICAgIGNvbnN0IHIgPSB0aGlzLnJlc1JlY3Q7XG5cbiAgICAvLyA0LiBQbG90IHBhbmVsIGRhcmsgZ2xhc3MgcGxhdGVzXG4gICAgdGhpcy5kcmF3UGFuZWxQbGF0ZShtLngsIG0ueSwgbS53LCBtLmgpO1xuICAgIHRoaXMuZHJhd1BhbmVsUGxhdGUoci54LCByLnksIHIudywgci5oKTtcblxuICAgIC8vIDUuIEdyaWRsaW5lcyAmIHRpY2tzXG4gICAgdGhpcy5kcmF3TWFpbkdyaWQoKTtcbiAgICB0aGlzLmRyYXdSZXNpZHVhbEdyaWQoKTtcblxuICAgIC8vIDYuIENsaXBwZWQgbWFpbiBkaWFncmFtIGNvbnRlbnQgKGN1cnZlcyArIHN1cGVybm92YWUgKyBzY2FubGluZSlcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucmVjdChtLnggKyAxLCBtLnkgKyAxLCBtLncgLSAyLCBtLmggLSAyKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgcHJlc2V0cyA9IHRoaXMuZ2V0U2hvd1ByZXNldHMoKTtcbiAgICBpZiAocHJlc2V0cy5ncmF2aXR5KSB7XG4gICAgICB0aGlzLmRyYXdDb3Ntb2xvZ3lDdXJ2ZShQUkVTRVRfTU9ERUxTLmdyYXZpdHkucGFyYW1zLCAncmdiYSgyMzksIDY4LCA2OCwgMC43MiknLCAyLCBbNiwgNV0sICdHcmF2aXR5IE9ubHknKTtcbiAgICB9XG4gICAgaWYgKHByZXNldHMubGFtYmRhKSB7XG4gICAgICB0aGlzLmRyYXdDb3Ntb2xvZ3lDdXJ2ZShQUkVTRVRfTU9ERUxTLmxhbWJkYUNETS5wYXJhbXMsICdyZ2JhKDUyLCAyMTEsIDE1MywgMC41KScsIDEuOCwgWzQsIDRdLCAnXHUwMzlCQ0RNICh3PS0xKScpO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2ZVBhcmFtcyA9IHRoaXMuZ2V0UGFyYW1zKCk7XG4gICAgdGhpcy5kcmF3Q29zbW9sb2d5Q3VydmUoYWN0aXZlUGFyYW1zLCAnIzEwQjk4MScsIDMuMCwgW10sICdZb3VyIE1vZGVsJywgdHJ1ZSk7XG5cbiAgICB0aGlzLmRyYXdTdXBlcm5vdmFlTWFpbigpO1xuXG4gICAgLy8gQ2FsaWJyYXRpb24gZW1lcmFsZCBzY2FubGluZSBzd2VlcFxuICAgIGlmICh0aGlzLnNjYW5Qcm9ncmVzcyA+PSAwICYmIHRoaXMuc2NhblByb2dyZXNzIDw9IDEuMDUpIHtcbiAgICAgIGNvbnN0IHN4ID0gbS54ICsgdGhpcy5zY2FuUHJvZ3Jlc3MgKiBtLnc7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHN4IC0gNjAsIDAsIHN4ICsgMTIsIDApO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTYsIDE4NSwgMTI5LCAwKScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC44LCAncmdiYSgxNiwgMTg1LCAxMjksIDAuMjIpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1MiwgMjExLCAxNTMsIDAuODUpJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdChzeCAtIDYwLCBtLnksIDcyLCBtLmgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyA3LiBDbGlwcGVkIHJlc2lkdWFsIHBsb3QgY29udGVudFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yZWN0KHIueCArIDEsIHIueSArIDEsIHIudyAtIDIsIHIuaCAtIDIpO1xuICAgIGN0eC5jbGlwKCk7XG4gICAgdGhpcy5kcmF3U3VwZXJub3ZhZVJlc2lkdWFscygpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyA4LiBBeGlzIGxhYmVsc1xuICAgIHRoaXMuZHJhd0F4aXNMYWJlbHMoKTtcblxuICAgIC8vIDkuIEhvdmVyIHRvb2x0aXAgKGRlc2t0b3ApXG4gICAgaWYgKHRoaXMuaG92ZXJlZElkICE9PSBudWxsKSB7XG4gICAgICB0aGlzLmRyYXdIb3ZlclRvb2x0aXAodGhpcy5ob3ZlcmVkSWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbmVsUGxhdGUoeDogbnVtYmVyLCB5OiBudW1iZXIsIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDExLCAxNywgMjQsIDAuODQpJztcbiAgICBjdHguZmlsbFJlY3QoeCwgeSwgdywgaCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjI2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnN0cm9rZVJlY3QoeCArIDAuNSwgeSArIDAuNSwgdyAtIDEsIGggLSAxKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd01haW5HcmlkKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IG0gPSB0aGlzLm1haW5SZWN0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNTIwO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9IGNvbXBhY3QgPyAnMTBweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnIDogJzExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM4RkE2QjgnO1xuXG4gICAgLy8gVmVydGljYWwgcmVkc2hpZnQgbGluZXNcbiAgICBjb25zdCB6U3RlcCA9IHRoaXMudmlldy56TWF4IC0gdGhpcy52aWV3LnpNaW4gPCAwLjU1ID8gMC4xIDogMC4yO1xuICAgIGNvbnN0IHpTdGFydCA9IE1hdGguY2VpbCh0aGlzLnZpZXcuek1pbiAvIHpTdGVwKSAqIHpTdGVwO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG5cbiAgICBmb3IgKGxldCB6ID0gelN0YXJ0OyB6IDw9IHRoaXMudmlldy56TWF4ICsgMC4wMDE7IHogKz0gelN0ZXApIHtcbiAgICAgIGNvbnN0IHggPSB0aGlzLnpUb1goeik7XG4gICAgICBpZiAoeCA8IG0ueCArIDQgfHwgeCA+IG0ueCArIG0udyAtIDQpIGNvbnRpbnVlO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzAsIDQ1LCA2MSwgMC44NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIG0ueSk7XG4gICAgICBjdHgubGluZVRvKHgsIG0ueSArIG0uaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsVGV4dCh6LnRvRml4ZWQoMSksIHgsIG0ueSArIG0uaCArIDUpO1xuICAgIH1cblxuICAgIC8vIEhvcml6b250YWwgZGlzdGFuY2UgbW9kdWx1cyBsaW5lc1xuICAgIGNvbnN0IG11U3RlcCA9IHRoaXMudmlldy5tdU1heCAtIHRoaXMudmlldy5tdU1pbiA8IDUgPyAxLjAgOiAyLjA7XG4gICAgY29uc3QgbXVTdGFydCA9IE1hdGguY2VpbCh0aGlzLnZpZXcubXVNaW4gLyBtdVN0ZXApICogbXVTdGVwO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgIGZvciAobGV0IG11ID0gbXVTdGFydDsgbXUgPD0gdGhpcy52aWV3Lm11TWF4ICsgMC4wMDE7IG11ICs9IG11U3RlcCkge1xuICAgICAgY29uc3QgeSA9IHRoaXMubXVUb1kobXUpO1xuICAgICAgaWYgKHkgPCBtLnkgKyA0IHx8IHkgPiBtLnkgKyBtLmggLSA0KSBjb250aW51ZTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDMwLCA0NSwgNjEsIDAuODUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhtLngsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhtLnggKyBtLncsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFRleHQobXUudG9GaXhlZCgwKSwgbS54IC0gOCwgeSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Jlc2lkdWFsR3JpZCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCByID0gdGhpcy5yZXNSZWN0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNTIwO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9IGNvbXBhY3QgPyAnOXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZScgOiAnMTBweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuXG4gICAgLy8gWmVybyBsaW5lXG4gICAgY29uc3QgeTAgPSB0aGlzLnJlc1RvWSgwKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNiwgMTg1LCAxMjksIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhyLngsIHkwKTtcbiAgICBjdHgubGluZVRvKHIueCArIHIudywgeTApO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gKy8tIDAuNSBndWlkZSBsaW5lc1xuICAgIGZvciAoY29uc3QgdmFsIG9mIFstMC41LCAwLjVdKSB7XG4gICAgICBjb25zdCB5ID0gdGhpcy5yZXNUb1kodmFsKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDMwLCA0NSwgNjEsIDAuNyknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHIueCwgeSk7XG4gICAgICBjdHgubGluZVRvKHIueCArIHIudywgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOEZBNkI4JztcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KCcrMC41Jywgci54IC0gOCwgdGhpcy5yZXNUb1koMC41KSk7XG4gICAgY3R4LmZpbGxUZXh0KCcwLjAnLCByLnggLSA4LCB5MCk7XG4gICAgY3R4LmZpbGxUZXh0KCctMC41Jywgci54IC0gOCwgdGhpcy5yZXNUb1koLTAuNSkpO1xuXG4gICAgLy8gU3RyaXAgdGl0bGUgYmFkZ2VcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTQzLCAxNjYsIDE4NCwgMC44NSknO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dCgnUkVTSURVQUxTIFx1MDM5NFx1MDNCQyAob2JzIFx1MjIxMiBtb2RlbCkgIFx1MjAyMiAgQWJvdmUgMCA9IERpbW1lciB0aGFuIHByZWRpY3RlZCcsIHIueCArIDgsIHIueSArIDUpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Nvc21vbG9neUN1cnZlKFxuICAgIHBhcmFtczogQ29zbW9sb2d5UGFyYW1zLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgbGluZVdpZHRoOiBudW1iZXIsXG4gICAgZGFzaDogbnVtYmVyW10sXG4gICAgbGFiZWw6IHN0cmluZyxcbiAgICBnbG93ID0gZmFsc2VcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3Qgc3RlcHMgPSAxMTA7XG4gICAgY29uc3Qgek1pbiA9IE1hdGgubWF4KDAuMDA4LCB0aGlzLnZpZXcuek1pbik7XG4gICAgY29uc3Qgek1heCA9IE1hdGgubWF4KHpNaW4gKyAwLjA1LCB0aGlzLnZpZXcuek1heCk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBsaW5lV2lkdGg7XG4gICAgY3R4LnNldExpbmVEYXNoKGRhc2gpO1xuICAgIGlmIChnbG93KSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgxNiwgMTg1LCAxMjksIDAuNjUpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgfVxuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGxldCBsYXN0WCA9IDA7XG4gICAgbGV0IGxhc3RZID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgeiA9IHpNaW4gKyB0ICogKHpNYXggLSB6TWluKTtcbiAgICAgIGNvbnN0IG11ID0gZGlzdGFuY2VNb2R1bHVzKHosIHBhcmFtcyk7XG4gICAgICBjb25zdCB4ID0gdGhpcy56VG9YKHopO1xuICAgICAgY29uc3QgeSA9IHRoaXMubXVUb1kobXUpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICBpZiAoaSA9PT0gTWF0aC5mbG9vcihzdGVwcyAqIDAuODYpKSB7XG4gICAgICAgIGxhc3RYID0geDtcbiAgICAgICAgbGFzdFkgPSB5O1xuICAgICAgfVxuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJbmxpbmUgY3VydmUgbGFiZWwgbmVhciByaWdodCBzaWRlXG4gICAgaWYgKGxhYmVsICYmIHRoaXMud2lkdGggPj0gNDIwKSB7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxMXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gY29sb3I7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICAgIGNvbnN0IHlPZmYgPSBsYWJlbCA9PT0gJ0dyYXZpdHkgT25seScgPyAxNiA6IC03O1xuICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBNYXRoLm1pbih0aGlzLm1haW5SZWN0LnggKyB0aGlzLm1haW5SZWN0LncgLSA4LCBsYXN0WCArIDQwKSwgbGFzdFkgKyB5T2ZmKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3VwZXJub3ZhZU1haW4oKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3Qgc25zID0gdGhpcy5nZXRTdXBlcm5vdmFlKCk7XG4gICAgY29uc3QgbW9kZSA9IHRoaXMuZ2V0RGF0YXNldE1vZGUoKTtcbiAgICBjb25zdCBzZWxlY3RlZElkID0gdGhpcy5nZXRTZWxlY3RlZElkKCk7XG5cbiAgICBmb3IgKGNvbnN0IHNuIG9mIHNucykge1xuICAgICAgY29uc3QgeyBtdSwgc2lnbWEgfSA9IGdldFN1cGVybm92YU9icyhzbiwgbW9kZSk7XG4gICAgICBjb25zdCB4ID0gdGhpcy56VG9YKHNuLnopO1xuICAgICAgY29uc3QgeSA9IHRoaXMubXVUb1kobXUpO1xuICAgICAgY29uc3QgeVRvcCA9IHRoaXMubXVUb1kobXUgKyBzaWdtYSk7XG4gICAgICBjb25zdCB5Qm90ID0gdGhpcy5tdVRvWShtdSAtIHNpZ21hKTtcblxuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHNuLmlkID09PSBzZWxlY3RlZElkO1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gc24uaWQgPT09IHRoaXMuaG92ZXJlZElkO1xuXG4gICAgICBsZXQgZG90Q29sb3IgPSAnIzM0RDM5OSc7XG4gICAgICBsZXQgYmFyQ29sb3IgPSAncmdiYSg1MiwgMjExLCAxNTMsIDAuNTUpJztcbiAgICAgIGlmIChzbi5leGNsdWRlZCkge1xuICAgICAgICBkb3RDb2xvciA9ICcjNjQ3NDhCJztcbiAgICAgICAgYmFyQ29sb3IgPSAncmdiYSgxMDAsIDExNiwgMTM5LCAwLjI1KSc7XG4gICAgICB9IGVsc2UgaWYgKHNuLmlzT3V0bGllcikge1xuICAgICAgICBkb3RDb2xvciA9ICcjRUY0NDQ0JztcbiAgICAgICAgYmFyQ29sb3IgPSAncmdiYSgyMzksIDY4LCA2OCwgMC43OCknO1xuICAgICAgfSBlbHNlIGlmICghc24uY2FsaWJyYXRlZCAmJiBzbi5oYXplTGV2ZWwgPT09ICdoZWF2eScpIHtcbiAgICAgICAgZG90Q29sb3IgPSAnI0VGNDQ0NCc7XG4gICAgICAgIGJhckNvbG9yID0gJ3JnYmEoMjM5LCA2OCwgNjgsIDAuNzIpJztcbiAgICAgIH0gZWxzZSBpZiAoIXNuLmNhbGlicmF0ZWQgJiYgc24uaGF6ZUxldmVsID09PSAnbW9kZXJhdGUnKSB7XG4gICAgICAgIGRvdENvbG9yID0gJyNGNTlFMEInO1xuICAgICAgICBiYXJDb2xvciA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC43MiknO1xuICAgICAgfVxuXG4gICAgICAvLyBFcnJvciBiYXJcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBiYXJDb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc1NlbGVjdGVkIHx8IGlzSG92ZXJlZCA/IDIuMiA6IDEuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgeVRvcCk7XG4gICAgICBjdHgubGluZVRvKHgsIHlCb3QpO1xuICAgICAgY3R4Lm1vdmVUbyh4IC0gMy41LCB5VG9wKTtcbiAgICAgIGN0eC5saW5lVG8oeCArIDMuNSwgeVRvcCk7XG4gICAgICBjdHgubW92ZVRvKHggLSAzLjUsIHlCb3QpO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMy41LCB5Qm90KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gU2VsZWN0ZWQgcHVsc2luZyByZXRpY2xlXG4gICAgICBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDkgKyBNYXRoLnNpbih0aGlzLnRpbWUgKiA1LjIpICogMi41O1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM0RDM5OSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyh4LCB5LCBwdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIERhdGEgcG9pbnQgZG90XG4gICAgICBjb25zdCByID0gaXNTZWxlY3RlZCA/IDUuNiA6IGlzSG92ZXJlZCA/IDUuMiA6IDQuMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgaWYgKHNuLmV4Y2x1ZGVkKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzA5MEQxMic7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNjQ3NDhCJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGRvdENvbG9yO1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBkb3RDb2xvcjtcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSBpc1NlbGVjdGVkID8gMTIgOiA1O1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMDkwRDEyJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3VwZXJub3ZhZVJlc2lkdWFscygpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBzbnMgPSB0aGlzLmdldFN1cGVybm92YWUoKTtcbiAgICBjb25zdCBwYXJhbXMgPSB0aGlzLmdldFBhcmFtcygpO1xuICAgIGNvbnN0IG1vZGUgPSB0aGlzLmdldERhdGFzZXRNb2RlKCk7XG4gICAgY29uc3Qgc2VsZWN0ZWRJZCA9IHRoaXMuZ2V0U2VsZWN0ZWRJZCgpO1xuXG4gICAgZm9yIChjb25zdCBzbiBvZiBzbnMpIHtcbiAgICAgIGNvbnN0IHsgbXUsIHNpZ21hIH0gPSBnZXRTdXBlcm5vdmFPYnMoc24sIG1vZGUpO1xuICAgICAgY29uc3QgbW9kZWxNdSA9IGRpc3RhbmNlTW9kdWx1cyhzbi56LCBwYXJhbXMpO1xuICAgICAgY29uc3QgZGlmZiA9IG11IC0gbW9kZWxNdTtcblxuICAgICAgY29uc3QgeCA9IHRoaXMuelRvWChzbi56KTtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLnJlc1RvWShkaWZmKTtcbiAgICAgIGNvbnN0IHlUb3AgPSB0aGlzLnJlc1RvWShkaWZmICsgc2lnbWEpO1xuICAgICAgY29uc3QgeUJvdCA9IHRoaXMucmVzVG9ZKGRpZmYgLSBzaWdtYSk7XG5cbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzbi5pZCA9PT0gc2VsZWN0ZWRJZDtcbiAgICAgIGxldCBjb2xvciA9ICcjMzREMzk5JztcbiAgICAgIGlmIChzbi5leGNsdWRlZCkgY29sb3IgPSAncmdiYSgxMDAsIDExNiwgMTM5LCAwLjM1KSc7XG4gICAgICBlbHNlIGlmIChzbi5pc091dGxpZXIgfHwgKCFzbi5jYWxpYnJhdGVkICYmIHNuLmhhemVMZXZlbCA9PT0gJ2hlYXZ5JykpIGNvbG9yID0gJyNFRjQ0NDQnO1xuICAgICAgZWxzZSBpZiAoIXNuLmNhbGlicmF0ZWQgJiYgc24uaGF6ZUxldmVsID09PSAnbW9kZXJhdGUnKSBjb2xvciA9ICcjRjU5RTBCJztcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHNuLmV4Y2x1ZGVkID8gJ3JnYmEoMTAwLDExNiwxMzksMC4yMiknIDogY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBzbi5leGNsdWRlZCA/IDAuNDUgOiAwLjY1O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgeVRvcCk7XG4gICAgICBjdHgubGluZVRvKHgsIHlCb3QpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBzbi5leGNsdWRlZCA/IDAuNDUgOiAxO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCBpc1NlbGVjdGVkID8gNC40IDogMy4wLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdBeGlzTGFiZWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IG0gPSB0aGlzLm1haW5SZWN0O1xuICAgIGNvbnN0IHIgPSB0aGlzLnJlc1JlY3Q7XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMud2lkdGggPCA1MjA7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0I4RDBERic7XG4gICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJ2JvbGQgMTFweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnIDogJ2JvbGQgMTJweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuXG4gICAgLy8gWC1heGlzIGxhYmVsIHVuZGVyIHJlc2lkdWFsIHN0cmlwXG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICAnUkVEU0hJRlQgeiAgKENvc21pYyBTdHJldGNoICYgRGlzdGFuY2UgQmFjayBpbiBUaW1lIFx1MjE5MiknLFxuICAgICAgci54ICsgci53ICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgLSA2XG4gICAgKTtcblxuICAgIC8vIFktYXhpcyBsYWJlbCByb3RhdGVkXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGNvbXBhY3QgPyAxNCA6IDE4LCBtLnkgKyBtLmggKiAwLjUpO1xuICAgIGN0eC5yb3RhdGUoLU1hdGguUEkgLyAyKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dCgnRElNTkVTUyAgKERpc3RhbmNlIE1vZHVsdXMgXHUwM0JDIFx1MjE5MSknLCAwLCAwKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hvdmVyVG9vbHRpcChpZDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc24gPSB0aGlzLmdldFN1cGVybm92YWUoKS5maW5kKChzKSA9PiBzLmlkID09PSBpZCk7XG4gICAgaWYgKCFzbikgcmV0dXJuO1xuICAgIGNvbnN0IG1vZGUgPSB0aGlzLmdldERhdGFzZXRNb2RlKCk7XG4gICAgY29uc3QgeyBtdSwgc2lnbWEgfSA9IGdldFN1cGVybm92YU9icyhzbiwgbW9kZSk7XG4gICAgY29uc3QgeCA9IHRoaXMuelRvWChzbi56KTtcbiAgICBjb25zdCB5ID0gdGhpcy5tdVRvWShtdSk7XG5cbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBsYWJlbCA9IGAke3NuLm5hbWV9ICB6PSR7c24uei50b0ZpeGVkKDIpfSAgXHUwM0JDPSR7bXUudG9GaXhlZCgyKX1cdTAwQjEke3NpZ21hLnRvRml4ZWQoMil9YDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGggKyAxODtcbiAgICBjb25zdCB0aCA9IDI2O1xuICAgIGNvbnN0IHR4ID0gTWF0aC5taW4odGhpcy5tYWluUmVjdC54ICsgdGhpcy5tYWluUmVjdC53IC0gdHcgLSA2LCBNYXRoLm1heCh0aGlzLm1haW5SZWN0LnggKyA2LCB4IC0gdHcgKiAwLjUpKTtcbiAgICBjb25zdCB0eSA9IE1hdGgubWF4KHRoaXMubWFpblJlY3QueSArIDYsIHkgLSAzOCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoOSwgMTMsIDE4LCAwLjk0KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc24uaXNPdXRsaWVyID8gJyNFRjQ0NDQnIDogJyMxMEI5ODEnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QodHgsIHR5LCB0dywgdGgsIDUpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRThGMUY1JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQobGFiZWwsIHR4ICsgOSwgdHkgKyB0aCAqIDAuNSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZENsb3Nlc3RTdXBlcm5vdmEocHg6IG51bWJlciwgcHk6IG51bWJlciwgbWF4RGlzdDogbnVtYmVyKTogU3VwZXJub3ZhIHwgbnVsbCB7XG4gICAgY29uc3Qgc25zID0gdGhpcy5nZXRTdXBlcm5vdmFlKCk7XG4gICAgY29uc3QgbW9kZSA9IHRoaXMuZ2V0RGF0YXNldE1vZGUoKTtcbiAgICBsZXQgYmVzdDogU3VwZXJub3ZhIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REMiA9IG1heERpc3QgKiBtYXhEaXN0O1xuXG4gICAgZm9yIChjb25zdCBzbiBvZiBzbnMpIHtcbiAgICAgIGNvbnN0IHsgbXUgfSA9IGdldFN1cGVybm92YU9icyhzbiwgbW9kZSk7XG4gICAgICBjb25zdCBzeCA9IHRoaXMuelRvWChzbi56KTtcbiAgICAgIGNvbnN0IHN5ID0gdGhpcy5tdVRvWShtdSk7XG4gICAgICBjb25zdCBkeCA9IHB4IC0gc3g7XG4gICAgICBjb25zdCBkeSA9IHB5IC0gc3k7XG4gICAgICBjb25zdCBkMiA9IGR4ICogZHggKyBkeSAqIGR5O1xuICAgICAgaWYgKGQyIDwgYmVzdEQyKSB7XG4gICAgICAgIGJlc3REMiA9IGQyO1xuICAgICAgICBiZXN0ID0gc247XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDYW52YXNQb2ludChldjogUG9pbnRlckV2ZW50IHwgV2hlZWxFdmVudCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHJldHVybiB7IHg6IGV2LmNsaWVudFggLSByZWN0LmxlZnQsIHk6IGV2LmNsaWVudFkgLSByZWN0LnRvcCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2KSA9PiB7XG4gICAgICBjb25zdCBwID0gdGhpcy5nZXRDYW52YXNQb2ludChldik7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0WCA9IHAueDtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IHAueTtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0VmlldyA9IHsgLi4udGhpcy52aWV3IH07XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShldi5wb2ludGVySWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZXYpID0+IHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmdldENhbnZhc1BvaW50KGV2KTtcbiAgICAgIGlmICh0aGlzLmlzRHJhZ2dpbmcpIHtcbiAgICAgICAgY29uc3QgZHggPSBwLnggLSB0aGlzLmRyYWdTdGFydFg7XG4gICAgICAgIGNvbnN0IGR5ID0gcC55IC0gdGhpcy5kcmFnU3RhcnRZO1xuICAgICAgICBpZiAoTWF0aC5oeXBvdChkeCwgZHkpID4gNikge1xuICAgICAgICAgIHRoaXMuZHJhZ01vdmVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5kcmFnTW92ZWQpIHtcbiAgICAgICAgICBjb25zdCB6U3BhbiA9IHRoaXMuZHJhZ1N0YXJ0Vmlldy56TWF4IC0gdGhpcy5kcmFnU3RhcnRWaWV3LnpNaW47XG4gICAgICAgICAgY29uc3QgbXVTcGFuID0gdGhpcy5kcmFnU3RhcnRWaWV3Lm11TWF4IC0gdGhpcy5kcmFnU3RhcnRWaWV3Lm11TWluO1xuICAgICAgICAgIGNvbnN0IGR6ID0gLShkeCAvIHRoaXMubWFpblJlY3QudykgKiB6U3BhbjtcbiAgICAgICAgICBjb25zdCBkbXUgPSAoZHkgLyB0aGlzLm1haW5SZWN0LmgpICogbXVTcGFuO1xuXG4gICAgICAgICAgY29uc3QgbmV4dFpNaW4gPSBNYXRoLm1heCgtMC4wMiwgTWF0aC5taW4oMS4yNSAtIHpTcGFuLCB0aGlzLmRyYWdTdGFydFZpZXcuek1pbiArIGR6KSk7XG4gICAgICAgICAgY29uc3QgbmV4dE11TWluID0gTWF0aC5tYXgoMzIuNSwgTWF0aC5taW4oNDYuNSAtIG11U3BhbiwgdGhpcy5kcmFnU3RhcnRWaWV3Lm11TWluICsgZG11KSk7XG4gICAgICAgICAgdGhpcy52aWV3LnpNaW4gPSBuZXh0Wk1pbjtcbiAgICAgICAgICB0aGlzLnZpZXcuek1heCA9IG5leHRaTWluICsgelNwYW47XG4gICAgICAgICAgdGhpcy52aWV3Lm11TWluID0gbmV4dE11TWluO1xuICAgICAgICAgIHRoaXMudmlldy5tdU1heCA9IG5leHRNdU1pbiArIG11U3BhbjtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIEhvdmVyIGRldGVjdGlvblxuICAgICAgY29uc3QgaGl0ID0gdGhpcy5maW5kQ2xvc2VzdFN1cGVybm92YShwLngsIHAueSwgMTgpO1xuICAgICAgdGhpcy5ob3ZlcmVkSWQgPSBoaXQgPyBoaXQuaWQgOiBudWxsO1xuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gaGl0ID8gJ3BvaW50ZXInIDogJ2dyYWInO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGV2KSA9PiB7XG4gICAgICBjb25zdCBwID0gdGhpcy5nZXRDYW52YXNQb2ludChldik7XG4gICAgICBpZiAodGhpcy5pc0RyYWdnaW5nICYmICF0aGlzLmRyYWdNb3ZlZCkge1xuICAgICAgICBjb25zdCBoaXRSYWRpdXMgPSBldi5wb2ludGVyVHlwZSA9PT0gJ3RvdWNoJyA/IDI4IDogMjA7XG4gICAgICAgIGNvbnN0IGhpdCA9IHRoaXMuZmluZENsb3Nlc3RTdXBlcm5vdmEocC54LCBwLnksIGhpdFJhZGl1cyk7XG4gICAgICAgIHRoaXMub25TZWxlY3RTdXBlcm5vdmEoaGl0ID8gaGl0LmlkIDogbnVsbCk7XG4gICAgICB9XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmhvdmVyZWRJZCA9IG51bGw7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAnd2hlZWwnLFxuICAgICAgKGV2KSA9PiB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IGZhY3RvciA9IGV2LmRlbHRhWSA+IDAgPyAxLjEyIDogMC44OTtcbiAgICAgICAgdGhpcy56b29tQnkoZmFjdG9yKTtcbiAgICAgIH0sXG4gICAgICB7IHBhc3NpdmU6IGZhbHNlIH1cbiAgICApO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDT05DRVBUUywgTUlTU0lPTlMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9jb25jZXB0cyc7XG5pbXBvcnQgeyBkZXNjcmliZVVuaXZlcnNlU3RhdGUsIGV2YWx1YXRlRml0LCBnZXRTdXBlcm5vdmFPYnMsIFBSRVNFVF9NT0RFTFMgfSBmcm9tICcuL2Nvc21vbG9neSc7XG5pbXBvcnQgeyBjcmVhdGVTdXBlcm5vdmFEYXRhc2V0IH0gZnJvbSAnLi9kYXRhL3N1cGVybm92YWUnO1xuaW1wb3J0IHsgSHViYmxlRGlhZ3JhbSB9IGZyb20gJy4vZGlhZ3JhbSc7XG5pbXBvcnQge1xuICBDb25jZXB0SWQsXG4gIENvc21vbG9neVBhcmFtcyxcbiAgRGF0YXNldE1vZGUsXG4gIEZpdE1ldHJpY3MsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTY3JlZW5TdGF0ZSxcbiAgU3VwZXJub3ZhLFxufSBmcm9tICcuL3R5cGVzJztcblxuY2xhc3MgRGFya0VuZXJneUZvcmVjYXN0ZXJBcHAge1xuICBwcml2YXRlIHN1cGVybm92YWU6IFN1cGVybm92YVtdID0gY3JlYXRlU3VwZXJub3ZhRGF0YXNldCgpO1xuICBwcml2YXRlIHBhcmFtczogQ29zbW9sb2d5UGFyYW1zID0geyAuLi5QUkVTRVRfTU9ERUxTLmdyYXZpdHkucGFyYW1zIH07XG4gIHByaXZhdGUgZGF0YXNldE1vZGU6IERhdGFzZXRNb2RlID0gJzE5OTgnO1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgbWlzc2lvblN0YWdlID0gMTsgLy8gMSwgMiwgM1xuICBwcml2YXRlIG1pc3Npb25Db21wbGV0ZWQgPSAwOyAvLyAwLi4zXG4gIHByaXZhdGUgdGVzdGVkR3Jhdml0eSA9IGZhbHNlO1xuICBwcml2YXRlIGluc3BlY3RlZEhpZ2haID0gZmFsc2U7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuXG4gIHByaXZhdGUgc2VsZWN0ZWRJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2hvd0dob3N0R3Jhdml0eSA9IHRydWU7XG4gIHByaXZhdGUgc2hvd0dob3N0TGFtYmRhID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxDb25jZXB0SWQ+KCk7XG5cbiAgcHJpdmF0ZSBkaWFncmFtOiBIdWJibGVEaWFncmFtO1xuICBwcml2YXRlIHNvdW5kOiBTb3VuZENvbnRyb2xsZXI7XG4gIHByaXZhdGUgbGFzdE1ldHJpY3M6IEZpdE1ldHJpY3M7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RUaW1lID0gMDtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBlbCA9IHtcbiAgICBjYW52YXM6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWJibGUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQsXG4gICAgdGl0bGVPdmVybGF5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50LFxuICAgIGJ0blN0YXJ0OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LW1pc3Npb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5HbG9zc2FyeTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGJ0blR1dG9yaWFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgYnRuTXV0ZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgc3RhZ2VCYWRnZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tc3RhZ2UtYmFkZ2UnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBnb2FsVGV4dDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tZ29hbC10ZXh0JykgYXMgSFRNTEVsZW1lbnQsXG4gICAgYnRuRHMxOTk4OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRzLTE5OTgnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5Ec0Rlc2k6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZHMtZGVzaScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGJ0blpvb21JbjogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi16b29tLWluJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgYnRuWm9vbU91dDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi16b29tLW91dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGJ0blpvb21SZXNldDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi16b29tLXJlc2V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgZml0U2NvcmVWYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaXQtc2NvcmUtdmFsJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgY2hpMlZhbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoaTItdmFsJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgaGlnaHpSZXNWYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaWdoei1yZXMtdmFsJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgdmVyZGljdFBpbGw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LXBpbGwnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBmaXRNZXRlckZpbGw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaXQtbWV0ZXItZmlsbCcpIGFzIEhUTUxFbGVtZW50LFxuICAgIHVuaXZlcnNlVmVyZGljdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VuaXZlcnNlLXZlcmRpY3QnKSBhcyBIVE1MRWxlbWVudCxcbiAgICB2ZXJkaWN0VGl0bGU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LXRpdGxlJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgdmVyZGljdERldGFpbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZlcmRpY3QtZGV0YWlsJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgaGF6ZVN0YXR1c1RhZzogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hhemUtc3RhdHVzLXRhZycpIGFzIEhUTUxFbGVtZW50LFxuICAgIGJ0bkNhbGlicmF0ZUhhemU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2FsaWJyYXRlLWhhemUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBidG5GaWx0ZXJPdXRsaWVyczogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1maWx0ZXItb3V0bGllcnMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBwcmVzZXRHcmF2aXR5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJlc2V0LWdyYXZpdHknKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBwcmVzZXRMYW1iZGE6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcmVzZXQtbGFtYmRhJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgcHJlc2V0RGVzaTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ByZXNldC1kZXNpJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgc2xpZGVyT206IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItb20nKSBhcyBIVE1MSW5wdXRFbGVtZW50LFxuICAgIHNsaWRlck9sOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLW9sJykgYXMgSFRNTElucHV0RWxlbWVudCxcbiAgICBzbGlkZXJXOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXcnKSBhcyBIVE1MSW5wdXRFbGVtZW50LFxuICAgIHZhbE9tOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW9tJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgdmFsT2w6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtb2wnKSBhcyBIVE1MRWxlbWVudCxcbiAgICB2YWxXOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXcnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBjaGtHaG9zdEdyYXZpdHk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGstZ2hvc3QtZ3Jhdml0eScpIGFzIEhUTUxJbnB1dEVsZW1lbnQsXG4gICAgY2hrR2hvc3RMYW1iZGE6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGstZ2hvc3QtbGFtYmRhJykgYXMgSFRNTElucHV0RWxlbWVudCxcbiAgICBpbnNwQ291bnRUYWc6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLWNvdW50LXRhZycpIGFzIEhUTUxFbGVtZW50LFxuICAgIGluc3BFbXB0eTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3BlY3Rvci1lbXB0eScpIGFzIEhUTUxFbGVtZW50LFxuICAgIGluc3BDb250ZW50OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcGVjdG9yLWNvbnRlbnQnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBpbnNwTmFtZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3AtbmFtZScpIGFzIEhUTUxFbGVtZW50LFxuICAgIGluc3BNZXRhOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcC1tZXRhJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgaW5zcFN0YXR1czogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3Atc3RhdHVzJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgaW5zcFo6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLXonKSBhcyBIVE1MRWxlbWVudCxcbiAgICBpbnNwTXU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLW11JykgYXMgSFRNTEVsZW1lbnQsXG4gICAgaW5zcFNpZ21hOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcC1zaWdtYScpIGFzIEhUTUxFbGVtZW50LFxuICAgIGluc3BOb3RlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcC1ub3RlJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgYnRuSW5zcENhbGlicmF0ZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1pbnNwLWNhbGlicmF0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGJ0bkluc3BFeGNsdWRlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWluc3AtZXhjbHVkZScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGNvbmNlcHRUb2FzdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdG9hc3QnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBjb25jZXB0QmFkZ2U6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJhZGdlJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgY29uY2VwdFRpdGxlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpIGFzIEhUTUxFbGVtZW50LFxuICAgIGNvbmNlcHRCb2R5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1ib2R5JykgYXMgSFRNTEVsZW1lbnQsXG4gICAgY29uY2VwdFJlYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXJlYWwnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBidG5Db25jZXB0Q2xvc2U6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGJ0bkNvbmNlcHRPazogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgYnRuQ29uY2VwdEdsb3NzYXJ5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICB0dXRvcmlhbExheWVyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtbGF5ZXInKSBhcyBIVE1MRWxlbWVudCxcbiAgICBzcG90bGlnaHRCb3g6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcG90bGlnaHQtYm94JykgYXMgSFRNTEVsZW1lbnQsXG4gICAgdHV0b3JpYWxDYXJkOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtY2FyZCcpIGFzIEhUTUxFbGVtZW50LFxuICAgIHR1dFN0ZXBUYWc6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC10YWcnKSBhcyBIVE1MRWxlbWVudCxcbiAgICB0dXRUaXRsZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10aXRsZScpIGFzIEhUTUxFbGVtZW50LFxuICAgIHR1dEJvZHk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtYm9keScpIGFzIEhUTUxFbGVtZW50LFxuICAgIHR1dFRpcDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10aXAnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBidG5UdXRQcmV2OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1wcmV2JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgYnRuVHV0TmV4dDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGJ0blR1dFNraXA6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LXNraXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBtaWxlc3RvbmVPdmVybGF5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlsZXN0b25lLW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudCxcbiAgICBtaWxlc3RvbmVFeWVicm93OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlsZXN0b25lLWV5ZWJyb3cnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBtaWxlc3RvbmVUaXRsZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pbGVzdG9uZS10aXRsZScpIGFzIEhUTUxFbGVtZW50LFxuICAgIG1pbGVzdG9uZUJvZHk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaWxlc3RvbmUtYm9keScpIGFzIEhUTUxFbGVtZW50LFxuICAgIG1pbGVzdG9uZVN0YXRzOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlsZXN0b25lLXN0YXRzJykgYXMgSFRNTEVsZW1lbnQsXG4gICAgYnRuTWlsZXN0b25lUHJpbWFyeTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1taWxlc3RvbmUtcHJpbWFyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGJ0bk1pbGVzdG9uZVNlY29uZGFyeTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1taWxlc3RvbmUtc2Vjb25kYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgZ2xvc3NhcnlPdmVybGF5OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3Nhcnktb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50LFxuICAgIGdsb3NzYXJ5TGlzdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKSBhcyBIVE1MRWxlbWVudCxcbiAgICBidG5HbG9zc2FyeUNsb3NlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5zb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgICB0aGlzLmxhc3RNZXRyaWNzID0gZXZhbHVhdGVGaXQodGhpcy5zdXBlcm5vdmFlLCB0aGlzLnBhcmFtcywgdGhpcy5kYXRhc2V0TW9kZSk7XG5cbiAgICB0aGlzLmRpYWdyYW0gPSBuZXcgSHViYmxlRGlhZ3JhbSh0aGlzLmVsLmNhbnZhcywge1xuICAgICAgb25TZWxlY3RTdXBlcm5vdmE6IChpZCkgPT4gdGhpcy5zZWxlY3RTdXBlcm5vdmEoaWQpLFxuICAgICAgZ2V0U3VwZXJub3ZhZTogKCkgPT4gdGhpcy5zdXBlcm5vdmFlLFxuICAgICAgZ2V0UGFyYW1zOiAoKSA9PiB0aGlzLnBhcmFtcyxcbiAgICAgIGdldERhdGFzZXRNb2RlOiAoKSA9PiB0aGlzLmRhdGFzZXRNb2RlLFxuICAgICAgZ2V0U2VsZWN0ZWRJZDogKCkgPT4gdGhpcy5zZWxlY3RlZElkLFxuICAgICAgZ2V0U2hvd1ByZXNldHM6ICgpID0+ICh7XG4gICAgICAgIGdyYXZpdHk6IHRoaXMuc2hvd0dob3N0R3Jhdml0eSxcbiAgICAgICAgbGFtYmRhOiB0aGlzLnNob3dHaG9zdExhbWJkYSxcbiAgICAgIH0pLFxuICAgIH0pO1xuXG4gICAgdGhpcy5wb3B1bGF0ZUdsb3NzYXJ5KCk7XG4gICAgdGhpcy5iaW5kVUkoKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRpYWdyYW0ucmVzaXplKCk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSkgdGhpcy5wb3NpdGlvblNwb3RsaWdodCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXN0VGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0VGltZSA9IG5vdztcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgIH1cbiAgICB0aGlzLmRpYWdyYW0ucmVuZGVyKCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5kaWFncmFtLnVwZGF0ZShkdCk7XG4gICAgLy8gS2VlcCBmaXQgbWV0ZXIgc21vb3RobHkgc3luY2VkIHdoaWxlIGNhbGlicmF0aW9uIGJhcnMgYW5pbWF0ZVxuICAgIGNvbnN0IGFuaW1hdGluZyA9IHRoaXMuc3VwZXJub3ZhZS5zb21lKFxuICAgICAgKHMpID0+IE1hdGguYWJzKChzLmNhbGlicmF0ZWQgPyAxIDogMCkgLSBzLmNhbGliQW5pbSkgPiAwLjAwNVxuICAgICk7XG4gICAgaWYgKGFuaW1hdGluZykge1xuICAgICAgdGhpcy5yZWNvbXB1dGVGaXRBbmRQcm9ncmVzcyhmYWxzZSk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIC8vIFRpdGxlIHNjcmVlbiBzdGFydFxuICAgIHRoaXMuZWwuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TWlzc2lvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIEhVRCBidXR0b25zXG4gICAgdGhpcy5lbC5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmVsLmdsb3NzYXJ5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsLmJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5lbC5nbG9zc2FyeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgdGhpcy5lbC5idG5UdXRvcmlhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnN0YXJ0VHV0b3JpYWwoMCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbC5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuZWwuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPRkYnIDogJ1NvdW5kOiBPTic7XG4gICAgfSk7XG5cbiAgICAvLyBEYXRhc2V0IHN3aXRjaGVyXG4gICAgdGhpcy5lbC5idG5EczE5OTguYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zd2l0Y2hEYXRhc2V0KCcxOTk4Jyk7XG4gICAgfSk7XG4gICAgdGhpcy5lbC5idG5Ec0Rlc2kuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zd2l0Y2hEYXRhc2V0KCdkZXNpJyk7XG4gICAgfSk7XG5cbiAgICAvLyBab29tIGNvbnRyb2xzXG4gICAgdGhpcy5lbC5idG5ab29tSW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5kaWFncmFtLnpvb21CeSgwLjgpO1xuICAgIH0pO1xuICAgIHRoaXMuZWwuYnRuWm9vbU91dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmRpYWdyYW0uem9vbUJ5KDEuMjUpO1xuICAgIH0pO1xuICAgIHRoaXMuZWwuYnRuWm9vbVJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZGlhZ3JhbS5yZXNldFZpZXcoKTtcbiAgICB9KTtcblxuICAgIC8vIEVycm9yIG1hcmdpbiAvIEhhemUgdG9vbHNcbiAgICB0aGlzLmVsLmJ0bkNhbGlicmF0ZUhhemUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGlicmF0ZUFsbEhhemUoKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsLmJ0bkZpbHRlck91dGxpZXJzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy50b2dnbGVPdXRsaWVyc0ZpbHRlcigpO1xuICAgIH0pO1xuXG4gICAgLy8gUHJlc2V0c1xuICAgIHRoaXMuZWwucHJlc2V0R3Jhdml0eS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnRlc3RlZEdyYXZpdHkgPSB0cnVlO1xuICAgICAgdGhpcy5zZXRQYXJhbXMoXG4gICAgICAgIFBSRVNFVF9NT0RFTFMuZ3Jhdml0eS5wYXJhbXMub21lZ2FNLFxuICAgICAgICBQUkVTRVRfTU9ERUxTLmdyYXZpdHkucGFyYW1zLm9tZWdhTCxcbiAgICAgICAgUFJFU0VUX01PREVMUy5ncmF2aXR5LnBhcmFtcy53XG4gICAgICApO1xuICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCdyZXNpZHVhbHMnKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsLnByZXNldExhbWJkYS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNldFBhcmFtcyhcbiAgICAgICAgUFJFU0VUX01PREVMUy5sYW1iZGFDRE0ucGFyYW1zLm9tZWdhTSxcbiAgICAgICAgUFJFU0VUX01PREVMUy5sYW1iZGFDRE0ucGFyYW1zLm9tZWdhTCxcbiAgICAgICAgUFJFU0VUX01PREVMUy5sYW1iZGFDRE0ucGFyYW1zLndcbiAgICAgICk7XG4gICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2RhcmtfZW5lcmd5Jyk7XG4gICAgfSk7XG4gICAgdGhpcy5lbC5wcmVzZXREZXNpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2V0UGFyYW1zKFxuICAgICAgICBQUkVTRVRfTU9ERUxTLmRlc2kucGFyYW1zLm9tZWdhTSxcbiAgICAgICAgUFJFU0VUX01PREVMUy5kZXNpLnBhcmFtcy5vbWVnYUwsXG4gICAgICAgIFBSRVNFVF9NT0RFTFMuZGVzaS5wYXJhbXMud1xuICAgICAgKTtcbiAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnZXF1YXRpb25fb2Zfc3RhdGUnKTtcbiAgICB9KTtcblxuICAgIC8vIENvc21vbG9neSBzbGlkZXJzXG4gICAgY29uc3Qgb25TbGlkZXJJbnB1dCA9IChzb3VyY2U6ICdvbScgfCAnb2wnIHwgJ3cnKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTbGlkZXJUaWNrKCk7XG4gICAgICB0aGlzLnBhcmFtcy5vbWVnYU0gPSBwYXJzZUZsb2F0KHRoaXMuZWwuc2xpZGVyT20udmFsdWUpO1xuICAgICAgdGhpcy5wYXJhbXMub21lZ2FMID0gcGFyc2VGbG9hdCh0aGlzLmVsLnNsaWRlck9sLnZhbHVlKTtcbiAgICAgIHRoaXMucGFyYW1zLncgPSBwYXJzZUZsb2F0KHRoaXMuZWwuc2xpZGVyVy52YWx1ZSk7XG5cbiAgICAgIGlmIChzb3VyY2UgPT09ICdvbCcgJiYgdGhpcy5wYXJhbXMub21lZ2FMID49IDAuNCkge1xuICAgICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2RhcmtfZW5lcmd5Jyk7XG4gICAgICB9XG4gICAgICBpZiAoc291cmNlID09PSAndycgJiYgTWF0aC5hYnModGhpcy5wYXJhbXMudyArIDEuMCkgPj0gMC4wOCkge1xuICAgICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2VxdWF0aW9uX29mX3N0YXRlJyk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5wYXJhbXMub21lZ2FMIDw9IDAuMDUgJiYgdGhpcy5wYXJhbXMub21lZ2FNID49IDAuOSkge1xuICAgICAgICB0aGlzLnRlc3RlZEdyYXZpdHkgPSB0cnVlO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnJlY29tcHV0ZUZpdEFuZFByb2dyZXNzKHRydWUpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9O1xuXG4gICAgdGhpcy5lbC5zbGlkZXJPbS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IG9uU2xpZGVySW5wdXQoJ29tJykpO1xuICAgIHRoaXMuZWwuc2xpZGVyT2wuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiBvblNsaWRlcklucHV0KCdvbCcpKTtcbiAgICB0aGlzLmVsLnNsaWRlclcuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiBvblNsaWRlcklucHV0KCd3JykpO1xuXG4gICAgLy8gR2hvc3QgY3VydmUgdG9nZ2xlc1xuICAgIHRoaXMuZWwuY2hrR2hvc3RHcmF2aXR5LmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNob3dHaG9zdEdyYXZpdHkgPSB0aGlzLmVsLmNoa0dob3N0R3Jhdml0eS5jaGVja2VkO1xuICAgIH0pO1xuICAgIHRoaXMuZWwuY2hrR2hvc3RMYW1iZGEuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2hvd0dob3N0TGFtYmRhID0gdGhpcy5lbC5jaGtHaG9zdExhbWJkYS5jaGVja2VkO1xuICAgIH0pO1xuXG4gICAgLy8gSW5zcGVjdG9yIGFjdGlvbnNcbiAgICB0aGlzLmVsLmJ0bkluc3BDYWxpYnJhdGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zZWxlY3RlZElkID09PSBudWxsKSByZXR1cm47XG4gICAgICBjb25zdCBzbiA9IHRoaXMuc3VwZXJub3ZhZS5maW5kKChzKSA9PiBzLmlkID09PSB0aGlzLnNlbGVjdGVkSWQpO1xuICAgICAgaWYgKCFzbiB8fCBzbi5jYWxpYnJhdGVkKSByZXR1cm47XG4gICAgICBzbi5jYWxpYnJhdGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc291bmQucGxheUNhbGlicmF0ZSgpO1xuICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCdoYXplX2Vycm9ycycpO1xuICAgICAgdGhpcy5yZWNvbXB1dGVGaXRBbmRQcm9ncmVzcyh0cnVlKTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmJ0bkluc3BFeGNsdWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRJZCA9PT0gbnVsbCkgcmV0dXJuO1xuICAgICAgY29uc3Qgc24gPSB0aGlzLnN1cGVybm92YWUuZmluZCgocykgPT4gcy5pZCA9PT0gdGhpcy5zZWxlY3RlZElkKTtcbiAgICAgIGlmICghc24pIHJldHVybjtcbiAgICAgIHNuLmV4Y2x1ZGVkID0gIXNuLmV4Y2x1ZGVkO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnaGF6ZV9lcnJvcnMnKTtcbiAgICAgIHRoaXMucmVjb21wdXRlRml0QW5kUHJvZ3Jlc3ModHJ1ZSk7XG4gICAgICB0aGlzLnN5bmNVSSgpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29uY2VwdCB0b2FzdCBidXR0b25zXG4gICAgY29uc3QgaGlkZVRvYXN0ID0gKCkgPT4gdGhpcy5lbC5jb25jZXB0VG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbC5idG5Db25jZXB0Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgaGlkZVRvYXN0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbC5idG5Db25jZXB0T2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgaGlkZVRvYXN0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbC5idG5Db25jZXB0R2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgaGlkZVRvYXN0KCk7XG4gICAgICB0aGlzLmVsLmdsb3NzYXJ5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIFR1dG9yaWFsIGJ1dHRvbnNcbiAgICB0aGlzLmVsLmJ0blR1dFByZXYuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID4gMCkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcC0tO1xuICAgICAgICB0aGlzLnJlbmRlclR1dG9yaWFsU3RlcCgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuZWwuYnRuVHV0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwKys7XG4gICAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTdGVwKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVuZFR1dG9yaWFsKCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5lbC5idG5UdXRTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZW5kVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoRXNjYXBlLCBBcnJvdy9XQVNEIG1vZGVsIHR1bmluZywgU3BhY2UvRW50ZXIgYWN0aW9ucylcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgICAgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKCF0aGlzLmVsLmdsb3NzYXJ5T3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgdGhpcy5lbC5nbG9zc2FyeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgICAgIHRoaXMuZW5kVHV0b3JpYWwoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSkge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0TWlzc2lvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChldi5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBldi5rZXkgPT09ICdkJyB8fCBldi5rZXkgPT09ICdEJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlTbGlkZXJUaWNrKCk7XG4gICAgICAgIHRoaXMuc2V0UGFyYW1zKHRoaXMucGFyYW1zLm9tZWdhTSwgdGhpcy5wYXJhbXMub21lZ2FMICsgMC4wNSk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZXYua2V5ID09PSAnYScgfHwgZXYua2V5ID09PSAnQScpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5U2xpZGVyVGljaygpO1xuICAgICAgICB0aGlzLnNldFBhcmFtcyh0aGlzLnBhcmFtcy5vbWVnYU0sIHRoaXMucGFyYW1zLm9tZWdhTCAtIDAuMDUpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdBcnJvd1VwJyB8fCBldi5rZXkgPT09ICd3JyB8fCBldi5rZXkgPT09ICdXJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlTbGlkZXJUaWNrKCk7XG4gICAgICAgIHRoaXMuc2V0UGFyYW1zKHRoaXMucGFyYW1zLm9tZWdhTSArIDAuMDUsIHRoaXMucGFyYW1zLm9tZWdhTCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0Fycm93RG93bicgfHwgZXYua2V5ID09PSAncycgfHwgZXYua2V5ID09PSAnUycpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5U2xpZGVyVGljaygpO1xuICAgICAgICB0aGlzLnNldFBhcmFtcyh0aGlzLnBhcmFtcy5vbWVnYU0gLSAwLjA1LCB0aGlzLnBhcmFtcy5vbWVnYUwpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICcgJyB8fCBldi5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgJiYgZG9jdW1lbnQuYWN0aXZlRWxlbWVudC50YWdOYW1lID09PSAnQlVUVE9OJykgcmV0dXJuO1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBuZXh0SWQgPSB0aGlzLnNlbGVjdGVkSWQgPT09IG51bGwgPyAyNSA6ICh0aGlzLnNlbGVjdGVkSWQgJSA0MCkgKyAxO1xuICAgICAgICB0aGlzLnNlbGVjdFN1cGVybm92YShuZXh0SWQpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TWlzc2lvbigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJyk/LmNsYXNzTGlzdC5yZW1vdmUoJ29uLXRpdGxlJyk7XG4gICAgdGhpcy5lbC50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdm9pZCB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLmRpYWdyYW0ucmVzaXplKCk7XG4gICAgLy8gU3RhcnQgdGhlIGludGVyYWN0aXZlIHNwb3RsaWdodCB0dXRvcmlhbCBvbiBmaXJzdCBsYXVuY2hcbiAgICB0aGlzLnN0YXJ0VHV0b3JpYWwoMCk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFR1dG9yaWFsKHN0ZXBJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSBzdGVwSW5kZXg7XG4gICAgdGhpcy5lbC50dXRvcmlhbExheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTdGVwKCk7XG4gIH1cblxuICBwdWJsaWMgZW5kVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZWwudHV0b3JpYWxMYXllci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ3JlZHNoaWZ0Jyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsU3RlcCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdO1xuICAgIHRoaXMuZWwudHV0U3RlcFRhZy50ZXh0Q29udGVudCA9IGBTVEVQICR7dGhpcy50dXRvcmlhbFN0ZXAgKyAxfSBPRiAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgIHRoaXMuZWwudHV0VGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMuZWwudHV0Qm9keS50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcbiAgICB0aGlzLmVsLnR1dFRpcC50ZXh0Q29udGVudCA9IHN0ZXAudGlwO1xuICAgIHRoaXMuZWwuYnRuVHV0UHJldi5kaXNhYmxlZCA9IHRoaXMudHV0b3JpYWxTdGVwID09PSAwO1xuICAgIHRoaXMuZWwuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdTdGFydCBFeHBsb3JpbmchJyA6ICdOZXh0IFx1MjE5Mic7XG5cbiAgICB0aGlzLnBvc2l0aW9uU3BvdGxpZ2h0KCk7XG4gIH1cblxuICBwcml2YXRlIHBvc2l0aW9uU3BvdGxpZ2h0KCk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcF07XG4gICAgY29uc3QgdGFyZ2V0ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcihzdGVwLnRhcmdldFNlbGVjdG9yKSBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgY29uc3Qgc3RhZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlhZ3JhbS1zdGFnZScpO1xuICAgIGlmICghdGFyZ2V0IHx8ICFzdGFnZSkgcmV0dXJuO1xuXG4gICAgLy8gRW5zdXJlIHRhcmdldCBpcyBzY3JvbGxlZCBpbnRvIHZpZXcgaW5zaWRlIGRvY2sgaWYgbmVlZGVkXG4gICAgdGFyZ2V0LnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdhdXRvJywgYmxvY2s6ICduZWFyZXN0JyB9KTtcblxuICAgIGNvbnN0IHIgPSB0YXJnZXQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcGFkID0gNDtcbiAgICBjb25zdCBieCA9IE1hdGgubWF4KDQsIHIubGVmdCAtIHBhZCk7XG4gICAgY29uc3QgYnkgPSBNYXRoLm1heCg0LCByLnRvcCAtIHBhZCk7XG4gICAgY29uc3QgYncgPSBNYXRoLm1pbih3aW5kb3cuaW5uZXJXaWR0aCAtIGJ4IC0gNCwgci53aWR0aCArIHBhZCAqIDIpO1xuICAgIGNvbnN0IGJoID0gTWF0aC5taW4od2luZG93LmlubmVySGVpZ2h0IC0gYnkgLSA0LCByLmhlaWdodCArIHBhZCAqIDIpO1xuXG4gICAgdGhpcy5lbC5zcG90bGlnaHRCb3guc3R5bGUubGVmdCA9IGAke2J4fXB4YDtcbiAgICB0aGlzLmVsLnNwb3RsaWdodEJveC5zdHlsZS50b3AgPSBgJHtieX1weGA7XG4gICAgdGhpcy5lbC5zcG90bGlnaHRCb3guc3R5bGUud2lkdGggPSBgJHtid31weGA7XG4gICAgdGhpcy5lbC5zcG90bGlnaHRCb3guc3R5bGUuaGVpZ2h0ID0gYCR7Ymh9cHhgO1xuXG4gICAgLy8gQWx3YXlzIHBsYWNlIHR1dG9yaWFsIGNhcmQgY2xlYW5seSBpbnNpZGUgdGhlIG9wZW4gbG93ZXItbGVmdCB6b25lIG9mICNkaWFncmFtLXN0YWdlXG4gICAgLy8gc28gaXQgTkVWRVIgb3ZlcmxhcHMgdGhlIHRvcCBIVUQsIHRvcCBjaGFydCBjb250cm9scyAoZGF0YXNldC9sZWdlbmQvem9vbSksIG9yIHJpZ2h0IGNvbnRyb2wgZG9jayFcbiAgICBjb25zdCBjYXJkID0gdGhpcy5lbC50dXRvcmlhbENhcmQ7XG4gICAgY29uc3Qgc3IgPSBzdGFnZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBjdyA9IE1hdGgubWluKDM1NSwgc3Iud2lkdGggLSAyNCk7XG4gICAgY29uc3QgY2ggPSBjYXJkLm9mZnNldEhlaWdodCB8fCAxOTA7XG5cbiAgICBjb25zdCBtaW5Ub3AgPSBzci50b3AgKyA1NDsgLy8gQWx3YXlzIHN0cmljdGx5IGJlbG93IC5jaGFydC10b3AtbGVmdCBhbmQgLmNoYXJ0LXRvcC1yaWdodFxuICAgIGNvbnN0IG1heFRvcCA9IE1hdGgubWF4KG1pblRvcCwgc3IuYm90dG9tIC0gY2ggLSAxNCk7XG4gICAgY29uc3QgY3ggPSBNYXRoLm1heChzci5sZWZ0ICsgMTQsIE1hdGgubWluKHNyLnJpZ2h0IC0gY3cgLSAxNCwgc3IubGVmdCArIDcyKSk7XG4gICAgY29uc3QgY3kgPSBNYXRoLm1pbihtYXhUb3AsIE1hdGgubWF4KG1pblRvcCwgc3IuYm90dG9tIC0gY2ggLSAzNikpO1xuXG4gICAgY2FyZC5zdHlsZS5sZWZ0ID0gYCR7Y3h9cHhgO1xuICAgIGNhcmQuc3R5bGUudG9wID0gYCR7Y3l9cHhgO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFN1cGVybm92YShpZDogbnVtYmVyIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRJZCA9IGlkO1xuICAgIGlmIChpZCAhPT0gbnVsbCkge1xuICAgICAgY29uc3Qgc24gPSB0aGlzLnN1cGVybm92YWUuZmluZCgocykgPT4gcy5pZCA9PT0gaWQpO1xuICAgICAgaWYgKHNuKSB7XG4gICAgICAgIHNuLmluc3BlY3RlZCA9IHRydWU7XG4gICAgICAgIGNvbnN0IHBpdGNoID0gMC44NSArIHNuLnogKiAwLjQ1O1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlQaW5nKHBpdGNoKTtcbiAgICAgICAgaWYgKHNuLnogPiAwLjUpIHtcbiAgICAgICAgICB0aGlzLmluc3BlY3RlZEhpZ2haID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoc24uaXNPdXRsaWVyIHx8ICghc24uY2FsaWJyYXRlZCAmJiBzbi5oYXplTGV2ZWwgIT09ICdjbGVhcicpKSB7XG4gICAgICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCdoYXplX2Vycm9ycycpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnc3RhbmRhcmRfY2FuZGxlJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5yZWNvbXB1dGVGaXRBbmRQcm9ncmVzcyh0cnVlKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICAgIGlmIChpZCAhPT0gbnVsbCkge1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3BlY3Rvci1jYXJkJyk/LnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ25lYXJlc3QnIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXJhbXMob21lZ2FNOiBudW1iZXIsIG9tZWdhTDogbnVtYmVyLCB3PzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wYXJhbXMub21lZ2FNID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMS4yLCBOdW1iZXIob21lZ2FNLnRvRml4ZWQoMikpKSk7XG4gICAgdGhpcy5wYXJhbXMub21lZ2FMID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMS4yLCBOdW1iZXIob21lZ2FMLnRvRml4ZWQoMikpKSk7XG4gICAgaWYgKHR5cGVvZiB3ID09PSAnbnVtYmVyJykge1xuICAgICAgdGhpcy5wYXJhbXMudyA9IE1hdGgubWF4KC0xLjUsIE1hdGgubWluKC0wLjQsIE51bWJlcih3LnRvRml4ZWQoMikpKSk7XG4gICAgfVxuICAgIGlmICh0aGlzLnBhcmFtcy5vbWVnYU0gPj0gMC45ICYmIHRoaXMucGFyYW1zLm9tZWdhTCA8PSAwLjA1KSB7XG4gICAgICB0aGlzLnRlc3RlZEdyYXZpdHkgPSB0cnVlO1xuICAgIH1cbiAgICB0aGlzLnJlY29tcHV0ZUZpdEFuZFByb2dyZXNzKHRydWUpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwdWJsaWMgY2FsaWJyYXRlQWxsSGF6ZSgpOiB2b2lkIHtcbiAgICBsZXQgY2hhbmdlZCA9IDA7XG4gICAgZm9yIChjb25zdCBzbiBvZiB0aGlzLnN1cGVybm92YWUpIHtcbiAgICAgIGlmICghc24uY2FsaWJyYXRlZCkge1xuICAgICAgICBzbi5jYWxpYnJhdGVkID0gdHJ1ZTtcbiAgICAgICAgY2hhbmdlZCsrO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoY2hhbmdlZCA+IDApIHtcbiAgICAgIHRoaXMuc291bmQucGxheUNhbGlicmF0ZSgpO1xuICAgICAgdGhpcy5kaWFncmFtLnRyaWdnZXJTY2FuU3dlZXAoKTtcbiAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCgnaGF6ZV9lcnJvcnMnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB9XG4gICAgdGhpcy5yZWNvbXB1dGVGaXRBbmRQcm9ncmVzcyh0cnVlKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVPdXRsaWVyc0ZpbHRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBvdXRsaWVycyA9IHRoaXMuc3VwZXJub3ZhZS5maWx0ZXIoKHMpID0+IHMuaXNPdXRsaWVyKTtcbiAgICBjb25zdCBhbGxFeGNsdWRlZCA9IG91dGxpZXJzLmV2ZXJ5KChzKSA9PiBzLmV4Y2x1ZGVkKTtcbiAgICBmb3IgKGNvbnN0IHNuIG9mIG91dGxpZXJzKSB7XG4gICAgICBzbi5leGNsdWRlZCA9ICFhbGxFeGNsdWRlZDtcbiAgICB9XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2hhemVfZXJyb3JzJyk7XG4gICAgdGhpcy5yZWNvbXB1dGVGaXRBbmRQcm9ncmVzcyh0cnVlKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHVibGljIHN3aXRjaERhdGFzZXQobW9kZTogRGF0YXNldE1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLmRhdGFzZXRNb2RlID0gbW9kZTtcbiAgICBpZiAobW9kZSA9PT0gJ2Rlc2knKSB7XG4gICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2VxdWF0aW9uX29mX3N0YXRlJyk7XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlRml0QW5kUHJvZ3Jlc3ModHJ1ZSk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVTaG93Q29uY2VwdChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNlZW5Db25jZXB0cy5oYXMoaWQpKSByZXR1cm47XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGlkKTtcblxuICAgIGNvbnN0IGMgPSBDT05DRVBUU1tpZF07XG4gICAgdGhpcy5lbC5jb25jZXB0VG9hc3QuY2xhc3NOYW1lID0gYGNvbmNlcHQtdG9hc3QgJHtjLmFjY2VudH1gO1xuICAgIHRoaXMuZWwuY29uY2VwdEJhZGdlLnRleHRDb250ZW50ID0gYENPTkNFUFQgXHUyMDIyICR7Yy5zdWJ0aXRsZS50b1VwcGVyQ2FzZSgpfWA7XG4gICAgdGhpcy5lbC5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBjLnRlcm07XG4gICAgdGhpcy5lbC5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGMucGxhaW5FbmdsaXNoO1xuICAgIHRoaXMuZWwuY29uY2VwdFJlYWwudGV4dENvbnRlbnQgPSBgSW4gUmVhbCBMaWZlOiAke2MucmVhbFdvcmxkfWA7XG4gICAgdGhpcy5zb3VuZC5wbGF5QWxlcnQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlRml0QW5kUHJvZ3Jlc3MoY2hlY2tNaWxlc3RvbmVzOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IGV2YWx1YXRlRml0KHRoaXMuc3VwZXJub3ZhZSwgdGhpcy5wYXJhbXMsIHRoaXMuZGF0YXNldE1vZGUpO1xuICAgIHRoaXMubGFzdE1ldHJpY3MgPSBtO1xuXG4gICAgLy8gU2NvcmUgY29tYmluZXMgZml0IGFjY3VyYWN5ICsgZGlzY292ZXJ5IHByb2dyZXNzICsgZGF0YSBoeWdpZW5lXG4gICAgY29uc3QgaW5zcGVjdGVkQ291bnQgPSB0aGlzLnN1cGVybm92YWUuZmlsdGVyKChzKSA9PiBzLmluc3BlY3RlZCkubGVuZ3RoO1xuICAgIHRoaXMuc2NvcmUgPVxuICAgICAgdGhpcy5taXNzaW9uQ29tcGxldGVkICogMzAwICtcbiAgICAgIG0uZml0U2NvcmUgKiA1ICtcbiAgICAgIG0uY2FsaWJyYXRlZENvdW50ICogMiArXG4gICAgICBpbnNwZWN0ZWRDb3VudCAqIDU7XG5cbiAgICBpZiAoIWNoZWNrTWlsZXN0b25lcyB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBTdGFnZSAxOiBUZXN0IEdyYXZpdHkgT25seSAmIGluc3BlY3QgYSBkaXN0YW50IHN1cGVybm92YSAoeiA+IDAuNSlcbiAgICBpZiAodGhpcy5taXNzaW9uU3RhZ2UgPT09IDEgJiYgdGhpcy50ZXN0ZWRHcmF2aXR5ICYmIHRoaXMuaW5zcGVjdGVkSGlnaFopIHtcbiAgICAgIHRoaXMuY29tcGxldGVTdGFnZSgxKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTdGFnZSAyOiBDYWxpYnJhdGUgaGF6ZSwgZXhjbHVkZSBvdXRsaWVycywgJiByZWFjaCA+PSA5MCUgZml0IGluIDE5OTggZGF0YXNldCB3aXRoIGFjY2VsZXJhdGluZyBEYXJrIEVuZXJneVxuICAgIGlmIChcbiAgICAgIHRoaXMubWlzc2lvblN0YWdlID09PSAyICYmXG4gICAgICB0aGlzLmRhdGFzZXRNb2RlID09PSAnMTk5OCcgJiZcbiAgICAgIG0uaGF6ZVJlbWFpbmluZyA9PT0gMCAmJlxuICAgICAgbS5maXRTY29yZSA+PSA5MCAmJlxuICAgICAgdGhpcy5wYXJhbXMub21lZ2FMID49IDAuNDVcbiAgICApIHtcbiAgICAgIHRoaXMuY29tcGxldGVTdGFnZSgyKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTdGFnZSAzOiBTd2l0Y2ggdG8gREVTSSBkYXRhc2V0ICYgcmVhY2ggPj0gOTIlIGZpdCB3aXRoIGV2b2x2aW5nIHcgPiAtMC45NFxuICAgIGlmIChcbiAgICAgIHRoaXMubWlzc2lvblN0YWdlID09PSAzICYmXG4gICAgICB0aGlzLmRhdGFzZXRNb2RlID09PSAnZGVzaScgJiZcbiAgICAgIG0uZml0U2NvcmUgPj0gOTIgJiZcbiAgICAgIHRoaXMucGFyYW1zLncgPiAtMC45NFxuICAgICkge1xuICAgICAgdGhpcy5jb21wbGV0ZVN0YWdlKDMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVTdGFnZShzdGFnZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uQ29tcGxldGVkID0gTWF0aC5tYXgodGhpcy5taXNzaW9uQ29tcGxldGVkLCBzdGFnZSk7XG4gICAgdGhpcy5zb3VuZC5wbGF5RGlzY292ZXJ5KCk7XG4gICAgY29uc3QgZGVmID0gTUlTU0lPTlNbc3RhZ2UgLSAxXTtcblxuICAgIHRoaXMuZWwubWlsZXN0b25lRXllYnJvdy50ZXh0Q29udGVudCA9XG4gICAgICBzdGFnZSA9PT0gMyA/ICdGSU5BTCBPQlNFUlZBVE9SWSBSRVBPUlQnIDogYFNUQUdFICR7c3RhZ2V9IENPTVBMRVRFYDtcbiAgICB0aGlzLmVsLm1pbGVzdG9uZVRpdGxlLnRleHRDb250ZW50ID0gZGVmLnJld2FyZFRpdGxlO1xuICAgIHRoaXMuZWwubWlsZXN0b25lQm9keS50ZXh0Q29udGVudCA9IGRlZi5yZXdhcmRTdW1tYXJ5O1xuXG4gICAgdGhpcy5lbC5taWxlc3RvbmVTdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibXMtaXRlbVwiPjxzcGFuIGNsYXNzPVwibXMtbGJsXCI+Rml0IEFjY3VyYWN5PC9zcGFuPjxzdHJvbmc+JHt0aGlzLmxhc3RNZXRyaWNzLmZpdFNjb3JlfSU8L3N0cm9uZz48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtcy1pdGVtXCI+PHNwYW4gY2xhc3M9XCJtcy1sYmxcIj4mY2hpOyZzdXAyOyAvIGRvZjwvc3Bhbj48c3Ryb25nPiR7dGhpcy5sYXN0TWV0cmljcy5jaGkyUmVkdWNlZC50b0ZpeGVkKDIpfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1zLWl0ZW1cIj48c3BhbiBjbGFzcz1cIm1zLWxibFwiPk1vZGVsICgmT21lZ2E7bSAvICZPbWVnYTsmTGFtYmRhOyAvIHcpPC9zcGFuPjxzdHJvbmc+JHt0aGlzLnBhcmFtcy5vbWVnYU0udG9GaXhlZCgyKX0gLyAke3RoaXMucGFyYW1zLm9tZWdhTC50b0ZpeGVkKDIpfSAvICR7dGhpcy5wYXJhbXMudy50b0ZpeGVkKDIpfTwvc3Ryb25nPjwvZGl2PlxuICAgIGA7XG5cbiAgICBpZiAoc3RhZ2UgPCAzKSB7XG4gICAgICB0aGlzLmVsLmJ0bk1pbGVzdG9uZVNlY29uZGFyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWwuYnRuTWlsZXN0b25lUHJpbWFyeS50ZXh0Q29udGVudCA9XG4gICAgICAgIHN0YWdlID09PSAxID8gJ1N0YXJ0IFN0YWdlIDI6IERpc2NvdmVyIERhcmsgRW5lcmd5IFx1MjE5MicgOiAnU3RhcnQgU3RhZ2UgMzogREVTSSBGcm9udGllciBcdTIxOTInO1xuICAgICAgdGhpcy5lbC5idG5NaWxlc3RvbmVQcmltYXJ5Lm9uY2xpY2sgPSAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuZWwubWlsZXN0b25lT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FwcCcpPy5jbGFzc0xpc3QucmVtb3ZlKCdtb2RhbC1vcGVuJyk7XG4gICAgICAgIHRoaXMubWlzc2lvblN0YWdlID0gc3RhZ2UgKyAxO1xuICAgICAgICBpZiAodGhpcy5taXNzaW9uU3RhZ2UgPT09IDMpIHtcbiAgICAgICAgICB0aGlzLnN3aXRjaERhdGFzZXQoJ2Rlc2knKTtcbiAgICAgICAgICB0aGlzLnNob3dHaG9zdExhbWJkYSA9IHRydWU7XG4gICAgICAgICAgdGhpcy5lbC5jaGtHaG9zdExhbWJkYS5jaGVja2VkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmRpYWdyYW0ucmVzaXplKCk7XG4gICAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmVsLmJ0bk1pbGVzdG9uZVNlY29uZGFyeS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWwuYnRuTWlsZXN0b25lU2Vjb25kYXJ5LnRleHRDb250ZW50ID0gJ0ZyZWUgRXhwbG9yZSc7XG4gICAgICB0aGlzLmVsLmJ0bk1pbGVzdG9uZVNlY29uZGFyeS5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgdGhpcy5lbC5taWxlc3RvbmVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJyk/LmNsYXNzTGlzdC5yZW1vdmUoJ21vZGFsLW9wZW4nKTtcbiAgICAgICAgdGhpcy5kaWFncmFtLnJlc2l6ZSgpO1xuICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgfTtcbiAgICAgIHRoaXMuZWwuYnRuTWlsZXN0b25lUHJpbWFyeS50ZXh0Q29udGVudCA9ICdQbGF5IE5ldyBNaXNzaW9uJztcbiAgICAgIHRoaXMuZWwuYnRuTWlsZXN0b25lUHJpbWFyeS5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnJlc2V0RnVsbFJ1bigpO1xuICAgICAgfTtcbiAgICB9XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJyk/LmNsYXNzTGlzdC5hZGQoJ21vZGFsLW9wZW4nKTtcbiAgICB0aGlzLmVsLm1pbGVzdG9uZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRGdWxsUnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc3VwZXJub3ZhZSA9IGNyZWF0ZVN1cGVybm92YURhdGFzZXQoKTtcbiAgICB0aGlzLnBhcmFtcyA9IHsgLi4uUFJFU0VUX01PREVMUy5ncmF2aXR5LnBhcmFtcyB9O1xuICAgIHRoaXMuZGF0YXNldE1vZGUgPSAnMTk5OCc7XG4gICAgdGhpcy5taXNzaW9uU3RhZ2UgPSAxO1xuICAgIHRoaXMubWlzc2lvbkNvbXBsZXRlZCA9IDA7XG4gICAgdGhpcy50ZXN0ZWRHcmF2aXR5ID0gZmFsc2U7XG4gICAgdGhpcy5pbnNwZWN0ZWRIaWdoWiA9IGZhbHNlO1xuICAgIHRoaXMuc2VsZWN0ZWRJZCA9IG51bGw7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5lbC5taWxlc3RvbmVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAnKT8uY2xhc3NMaXN0LnJlbW92ZSgnbW9kYWwtb3BlbicpO1xuICAgIHRoaXMuZGlhZ3JhbS5yZXNpemUoKTtcbiAgICB0aGlzLmRpYWdyYW0ucmVzZXRWaWV3KCk7XG4gICAgdGhpcy5yZWNvbXB1dGVGaXRBbmRQcm9ncmVzcyhmYWxzZSk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsLmdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIE9iamVjdC52YWx1ZXMoQ09OQ0VQVFMpKSB7XG4gICAgICBjb25zdCBkaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRpdi5jbGFzc05hbWUgPSBgZ2xvc3NhcnktaXRlbSAke2VudHJ5LmFjY2VudH1gO1xuICAgICAgZGl2LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGg0PiR7ZW50cnkudGVybX08L2g0PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZy1zdWJcIj4ke2VudHJ5LnN1YnRpdGxlfTwvZGl2PlxuICAgICAgICA8cD4ke2VudHJ5LnBsYWluRW5nbGlzaH08L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnLXJlYWxcIj48c3Ryb25nPlJlYWwgT2JzZXJ2YXRvcnkgQ29ubmVjdGlvbjo8L3N0cm9uZz4gJHtlbnRyeS5yZWFsV29ybGR9PC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5lbC5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoZGl2KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNVSSgpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gdGhpcy5sYXN0TWV0cmljcztcbiAgICBjb25zdCBtaXNzaW9uRGVmID0gTUlTU0lPTlNbTWF0aC5taW4oMiwgdGhpcy5taXNzaW9uU3RhZ2UgLSAxKV07XG5cbiAgICAvLyBNaXNzaW9uIEhVRFxuICAgIHRoaXMuZWwuc3RhZ2VCYWRnZS50ZXh0Q29udGVudCA9IGBTVEFHRSAke3RoaXMubWlzc2lvblN0YWdlfS8zYDtcbiAgICB0aGlzLmVsLmdvYWxUZXh0LnRleHRDb250ZW50ID0gbWlzc2lvbkRlZi5zaG9ydEdvYWw7XG5cbiAgICAvLyBEYXRhc2V0IGJ1dHRvbnNcbiAgICB0aGlzLmVsLmJ0bkRzMTk5OC5jbGFzc05hbWUgPSBgZHMtYnRuICR7dGhpcy5kYXRhc2V0TW9kZSA9PT0gJzE5OTgnID8gJ2FjdGl2ZScgOiAnJ31gO1xuICAgIHRoaXMuZWwuYnRuRHNEZXNpLmNsYXNzTmFtZSA9IGBkcy1idG4gJHt0aGlzLmRhdGFzZXRNb2RlID09PSAnZGVzaScgPyAnZGVzaS1hY3RpdmUnIDogJyd9YDtcblxuICAgIC8vIEZpdCBtZXRlclxuICAgIHRoaXMuZWwuZml0U2NvcmVWYWwudGV4dENvbnRlbnQgPSBTdHJpbmcobS5maXRTY29yZSk7XG4gICAgdGhpcy5lbC5jaGkyVmFsLnRleHRDb250ZW50ID0gbS5jaGkyUmVkdWNlZC50b0ZpeGVkKDIpO1xuICAgIGNvbnN0IHNpZ24gPSBtLm1lYW5IaWdoWlJlc2lkdWFsID49IDAgPyAnKycgOiAnJztcbiAgICB0aGlzLmVsLmhpZ2h6UmVzVmFsLnRleHRDb250ZW50ID0gYCR7c2lnbn0ke20ubWVhbkhpZ2haUmVzaWR1YWwudG9GaXhlZCgyKX0gbWFnYDtcbiAgICB0aGlzLmVsLnZlcmRpY3RQaWxsLnRleHRDb250ZW50ID0gbS52ZXJkaWN0TGFiZWw7XG4gICAgdGhpcy5lbC52ZXJkaWN0UGlsbC5jbGFzc05hbWUgPSBgdmVyZGljdC1waWxsICR7bS52ZXJkaWN0fWA7XG4gICAgdGhpcy5lbC5maXRNZXRlckZpbGwuc3R5bGUud2lkdGggPSBgJHttLmZpdFNjb3JlfSVgO1xuXG4gICAgY29uc3QgZGVzYyA9IGRlc2NyaWJlVW5pdmVyc2VTdGF0ZSh0aGlzLnBhcmFtcyk7XG4gICAgdGhpcy5lbC51bml2ZXJzZVZlcmRpY3QuY2xhc3NOYW1lID0gYHVuaXZlcnNlLXZlcmRpY3QgJHtkZXNjLnRvbmV9YDtcbiAgICB0aGlzLmVsLnZlcmRpY3RUaXRsZS50ZXh0Q29udGVudCA9IGRlc2MudGl0bGU7XG4gICAgdGhpcy5lbC52ZXJkaWN0RGV0YWlsLnRleHRDb250ZW50ID0gZGVzYy5kZXRhaWw7XG5cbiAgICAvLyBIYXplIC8gT3V0bGllcnMgY29udHJvbHNcbiAgICBjb25zdCB1bmNhbCA9IHRoaXMuc3VwZXJub3ZhZS5maWx0ZXIoKHMpID0+ICFzLmNhbGlicmF0ZWQpLmxlbmd0aDtcbiAgICBpZiAodW5jYWwgPiAwKSB7XG4gICAgICB0aGlzLmVsLmhhemVTdGF0dXNUYWcudGV4dENvbnRlbnQgPSBgJHt1bmNhbH0gSGF6eWA7XG4gICAgICB0aGlzLmVsLmhhemVTdGF0dXNUYWcuY2xhc3NOYW1lID0gJ21vbm8tdGFnIHdhcm4nO1xuICAgICAgdGhpcy5lbC5idG5DYWxpYnJhdGVIYXplLnRleHRDb250ZW50ID0gYENhbGlicmF0ZSBIYXplICgke3VuY2FsfSlgO1xuICAgICAgdGhpcy5lbC5idG5DYWxpYnJhdGVIYXplLmRpc2FibGVkID0gZmFsc2U7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWwuaGF6ZVN0YXR1c1RhZy50ZXh0Q29udGVudCA9ICdIYXplIENhbGlicmF0ZWQnO1xuICAgICAgdGhpcy5lbC5oYXplU3RhdHVzVGFnLmNsYXNzTmFtZSA9ICdtb25vLXRhZyBvayc7XG4gICAgICB0aGlzLmVsLmJ0bkNhbGlicmF0ZUhhemUudGV4dENvbnRlbnQgPSAnSGF6ZSBDYWxpYnJhdGVkIFx1MjcxMyc7XG4gICAgICB0aGlzLmVsLmJ0bkNhbGlicmF0ZUhhemUuZGlzYWJsZWQgPSB0cnVlO1xuICAgIH1cblxuICAgIGNvbnN0IG91dGxpZXJzID0gdGhpcy5zdXBlcm5vdmFlLmZpbHRlcigocykgPT4gcy5pc091dGxpZXIpO1xuICAgIGNvbnN0IGV4Y0NvdW50ID0gb3V0bGllcnMuZmlsdGVyKChzKSA9PiBzLmV4Y2x1ZGVkKS5sZW5ndGg7XG4gICAgdGhpcy5lbC5idG5GaWx0ZXJPdXRsaWVycy50ZXh0Q29udGVudCA9XG4gICAgICBleGNDb3VudCA9PT0gb3V0bGllcnMubGVuZ3RoXG4gICAgICAgID8gJ1Jlc3RvcmUgT3V0bGllcnMnXG4gICAgICAgIDogYEZsYWcgT3V0bGllcnMgKCR7b3V0bGllcnMubGVuZ3RoIC0gZXhjQ291bnR9KWA7XG5cbiAgICAvLyBTbGlkZXJzXG4gICAgdGhpcy5lbC5zbGlkZXJPbS52YWx1ZSA9IHRoaXMucGFyYW1zLm9tZWdhTS50b0ZpeGVkKDIpO1xuICAgIHRoaXMuZWwuc2xpZGVyT2wudmFsdWUgPSB0aGlzLnBhcmFtcy5vbWVnYUwudG9GaXhlZCgyKTtcbiAgICB0aGlzLmVsLnNsaWRlclcudmFsdWUgPSB0aGlzLnBhcmFtcy53LnRvRml4ZWQoMik7XG4gICAgdGhpcy5lbC52YWxPbS50ZXh0Q29udGVudCA9IHRoaXMucGFyYW1zLm9tZWdhTS50b0ZpeGVkKDIpO1xuICAgIHRoaXMuZWwudmFsT2wudGV4dENvbnRlbnQgPSB0aGlzLnBhcmFtcy5vbWVnYUwudG9GaXhlZCgyKTtcbiAgICB0aGlzLmVsLnZhbFcudGV4dENvbnRlbnQgPSB0aGlzLnBhcmFtcy53LnRvRml4ZWQoMik7XG5cbiAgICAvLyBJbnNwZWN0b3JcbiAgICBjb25zdCBpbnNwZWN0ZWRDb3VudCA9IHRoaXMuc3VwZXJub3ZhZS5maWx0ZXIoKHMpID0+IHMuaW5zcGVjdGVkKS5sZW5ndGg7XG4gICAgdGhpcy5lbC5pbnNwQ291bnRUYWcudGV4dENvbnRlbnQgPSBgJHtpbnNwZWN0ZWRDb3VudH0vNDAgSW5zcGVjdGVkYDtcblxuICAgIGNvbnN0IHNlbCA9IHRoaXMuc2VsZWN0ZWRJZCAhPT0gbnVsbFxuICAgICAgPyB0aGlzLnN1cGVybm92YWUuZmluZCgocykgPT4gcy5pZCA9PT0gdGhpcy5zZWxlY3RlZElkKSB8fCBudWxsXG4gICAgICA6IG51bGw7XG5cbiAgICBpZiAoIXNlbCkge1xuICAgICAgdGhpcy5lbC5pbnNwRW1wdHkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVsLmluc3BDb250ZW50LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsLmluc3BFbXB0eS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWwuaW5zcENvbnRlbnQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBjb25zdCB7IG11LCBzaWdtYSB9ID0gZ2V0U3VwZXJub3ZhT2JzKHNlbCwgdGhpcy5kYXRhc2V0TW9kZSk7XG4gICAgICB0aGlzLmVsLmluc3BOYW1lLnRleHRDb250ZW50ID0gc2VsLm5hbWU7XG4gICAgICB0aGlzLmVsLmluc3BNZXRhLnRleHRDb250ZW50ID0gYCR7c2VsLmhvc3RHYWxheHl9IFx1MjAyMiAke3NlbC50ZWxlc2NvcGV9YDtcbiAgICAgIHRoaXMuZWwuaW5zcFoudGV4dENvbnRlbnQgPSBzZWwuei50b0ZpeGVkKDMpO1xuICAgICAgdGhpcy5lbC5pbnNwTXUudGV4dENvbnRlbnQgPSBtdS50b0ZpeGVkKDIpO1xuICAgICAgdGhpcy5lbC5pbnNwU2lnbWEudGV4dENvbnRlbnQgPSBgXHUwMEIxJHtzaWdtYS50b0ZpeGVkKDIpfWA7XG4gICAgICB0aGlzLmVsLmluc3BOb3RlLnRleHRDb250ZW50ID0gc2VsLm5vdGU7XG5cbiAgICAgIGlmIChzZWwuZXhjbHVkZWQpIHtcbiAgICAgICAgdGhpcy5lbC5pbnNwU3RhdHVzLnRleHRDb250ZW50ID0gJ0VYQ0xVREVEJztcbiAgICAgICAgdGhpcy5lbC5pbnNwU3RhdHVzLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBvdXRsaWVyJztcbiAgICAgIH0gZWxzZSBpZiAoc2VsLmlzT3V0bGllcikge1xuICAgICAgICB0aGlzLmVsLmluc3BTdGF0dXMudGV4dENvbnRlbnQgPSAnRFVTVCBPVVRMSUVSJztcbiAgICAgICAgdGhpcy5lbC5pbnNwU3RhdHVzLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBvdXRsaWVyJztcbiAgICAgIH0gZWxzZSBpZiAoIXNlbC5jYWxpYnJhdGVkKSB7XG4gICAgICAgIHRoaXMuZWwuaW5zcFN0YXR1cy50ZXh0Q29udGVudCA9IHNlbC5oYXplTGV2ZWwgPT09ICdoZWF2eScgPyAnSEVBVlkgSEFaRScgOiAnTU9ELiBIQVpFJztcbiAgICAgICAgdGhpcy5lbC5pbnNwU3RhdHVzLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBoYXplJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZWwuaW5zcFN0YXR1cy50ZXh0Q29udGVudCA9ICdDQUxJQlJBVEVEJztcbiAgICAgICAgdGhpcy5lbC5pbnNwU3RhdHVzLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBjbGVhbic7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZWwuYnRuSW5zcENhbGlicmF0ZS5kaXNhYmxlZCA9IHNlbC5jYWxpYnJhdGVkO1xuICAgICAgdGhpcy5lbC5idG5JbnNwQ2FsaWJyYXRlLnRleHRDb250ZW50ID0gc2VsLmNhbGlicmF0ZWQgPyAnQ2FsaWJyYXRlZCBcdTI3MTMnIDogJ0NhbGlicmF0ZSBTdGFyJztcbiAgICAgIHRoaXMuZWwuYnRuSW5zcEV4Y2x1ZGUudGV4dENvbnRlbnQgPSBzZWwuZXhjbHVkZWQgPyAnSW5jbHVkZSBpbiBGaXQnIDogJ0V4Y2x1ZGUgT3V0bGllcic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgaW5zcGVjdGVkQ291bnQgPSB0aGlzLnN1cGVybm92YWUuZmlsdGVyKChzKSA9PiBzLmluc3BlY3RlZCkubGVuZ3RoO1xuICAgIGNvbnN0IGNhbGlicmF0ZWRDb3VudCA9IHRoaXMuc3VwZXJub3ZhZS5maWx0ZXIoKHMpID0+IHMuY2FsaWJyYXRlZCkubGVuZ3RoO1xuICAgIGNvbnN0IHJhbmtzID0gWydKdW5pb3IgT2JzZXJ2ZXInLCAnSHViYmxlIEFuYWx5c3QnLCAnRGFyayBFbmVyZ3kgUGlvbmVlcicsICdGcm9udGllciBDb3Ntb2xvZ2lzdCddO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICByYW5rOiByYW5rc1tNYXRoLm1pbigzLCB0aGlzLm1pc3Npb25Db21wbGV0ZWQpXSxcbiAgICAgICAgaW5zcGVjdGVkQ291bnQsXG4gICAgICAgIGNhbGlicmF0ZWRDb3VudCxcbiAgICAgIH0sXG4gICAgICBtaXNzaW9uU3RhZ2U6IHRoaXMubWlzc2lvblN0YWdlLFxuICAgICAgbWlzc2lvbkNvbXBsZXRlZDogdGhpcy5taXNzaW9uQ29tcGxldGVkLFxuICAgICAgZGF0YXNldE1vZGU6IHRoaXMuZGF0YXNldE1vZGUsXG4gICAgICBwYXJhbXM6IHsgLi4udGhpcy5wYXJhbXMgfSxcbiAgICAgIGZpdFNjb3JlOiB0aGlzLmxhc3RNZXRyaWNzLmZpdFNjb3JlLFxuICAgICAgY2hpMlJlZHVjZWQ6IE51bWJlcih0aGlzLmxhc3RNZXRyaWNzLmNoaTJSZWR1Y2VkLnRvRml4ZWQoMykpLFxuICAgICAgdHV0b3JpYWxBY3RpdmU6IHRoaXMudHV0b3JpYWxBY3RpdmUsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgc2VsZWN0ZWRJZDogdGhpcy5zZWxlY3RlZElkLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFwcCA9IHRoaXM7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gYXBwLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBhcHAuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgYXBwLmRpYWdyYW0ucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIGFwcC5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgYXBwLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TWlzc2lvbigpIHtcbiAgICAgICAgYXBwLnN0YXJ0TWlzc2lvbigpO1xuICAgICAgfSxcbiAgICAgIHNldFBhcmFtcyhvbTogbnVtYmVyLCBvbDogbnVtYmVyLCB3PzogbnVtYmVyKSB7XG4gICAgICAgIGFwcC5zZXRQYXJhbXMob20sIG9sLCB3KTtcbiAgICAgIH0sXG4gICAgICBjYWxpYnJhdGVBbGxIYXplKCkge1xuICAgICAgICBhcHAuY2FsaWJyYXRlQWxsSGF6ZSgpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdFN1cGVybm92YShpZDogbnVtYmVyIHwgbnVsbCkge1xuICAgICAgICBhcHAuc2VsZWN0U3VwZXJub3ZhKGlkKTtcbiAgICAgIH0sXG4gICAgICBzd2l0Y2hEYXRhc2V0KG1vZGU6IERhdGFzZXRNb2RlKSB7XG4gICAgICAgIGFwcC5zd2l0Y2hEYXRhc2V0KG1vZGUpO1xuICAgICAgfSxcbiAgICAgIHNraXBUdXRvcmlhbCgpIHtcbiAgICAgICAgYXBwLmVuZFR1dG9yaWFsKCk7XG4gICAgICB9LFxuICAgICAgY29tcGxldGVSZXBvcnQoKSB7XG4gICAgICAgIGFwcC5jb21wbGV0ZVN0YWdlKDMpO1xuICAgICAgfSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG4gIG5ldyBEYXJrRW5lcmd5Rm9yZWNhc3RlckFwcCgpO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB2b2lkIGJvb3QoKSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3QoKTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUOzs7QUN4RkEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxRQUFRO0FBQUEsVUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLDJCQUFlLElBQUksR0FBRztBQUN0QixrQkFBTSxRQUFRLFlBQVk7QUFDeEIsb0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxrQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0Qix1QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGNBQ0Y7QUFDQSxrQkFBSSxLQUFLO0FBQ1Asb0JBQUk7QUFDRix3QkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxzQkFBSSxVQUFVO0FBQ1osMkJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxrQkFDRjtBQUNBLDBCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0YsUUFBUTtBQUNOLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQ0EsdUJBQVMsSUFBSSxLQUFLLEtBQUs7QUFDdkIscUJBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDMWJPLE1BQU0sa0JBQU4sTUFBc0I7QUFBQSxJQUNuQjtBQUFBLElBQ0EsY0FBYztBQUFBLElBQ2QsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLFFBQVEsWUFBWTtBQUFBLFFBQ3ZCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFhLG9CQUFtQztBQUM5QyxXQUFLLE1BQU0sT0FBTztBQUNsQixVQUFJLENBQUMsS0FBSyxhQUFhO0FBQ3JCLGFBQUssY0FBYztBQUNuQixjQUFNLEtBQUssTUFBTSxLQUFLO0FBQUEsVUFDcEIsS0FBSztBQUFBLFVBQ0wsT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sV0FBVztBQUFBLFVBQ1gsV0FBVztBQUFBLFVBQ1gsT0FBTztBQUFBLFFBQ1QsQ0FBQztBQUFBLE1BQ0g7QUFDQSxVQUFJLENBQUMsS0FBSyxZQUFZO0FBQ3BCLGFBQUssYUFBYTtBQUNsQixhQUFLLE1BQU0sUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ3JFO0FBQUEsSUFDRjtBQUFBLElBRU8sWUFBa0I7QUFDdkIsV0FBSyxNQUFNLFFBQVEsU0FBUyxFQUFFLFFBQVEsTUFBTSxRQUFRLEtBQUssQ0FBQztBQUFBLElBQzVEO0FBQUEsSUFFTyxTQUFTLFlBQVksR0FBVztBQUNyQyxXQUFLLE1BQU0sUUFBUSxRQUFRLEVBQUUsUUFBUSxLQUFLLE1BQU0sV0FBVyxRQUFRLEtBQUssQ0FBQztBQUFBLElBQzNFO0FBQUEsSUFFTyxpQkFBdUI7QUFDNUIsV0FBSyxNQUFNLFFBQVEsUUFBUSxFQUFFLFFBQVEsTUFBTSxVQUFVLElBQUksUUFBUSxLQUFLLENBQUM7QUFBQSxJQUN6RTtBQUFBLElBRU8sZ0JBQXNCO0FBQzNCLFdBQUssTUFBTSxRQUFRLGFBQWEsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUFBLElBQ2xEO0FBQUEsSUFFTyxnQkFBc0I7QUFDM0IsV0FBSyxNQUFNLFFBQVEsYUFBYSxFQUFFLFFBQVEsSUFBSSxDQUFDO0FBQUEsSUFDakQ7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFdBQUssTUFBTSxRQUFRLFNBQVMsRUFBRSxRQUFRLElBQUksQ0FBQztBQUFBLElBQzdDO0FBQUEsSUFFTyxhQUFzQjtBQUMzQixXQUFLLE1BQU0sT0FBTztBQUNsQixXQUFLLE1BQU0sV0FBVztBQUN0QixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQSxJQUVPLFVBQW1CO0FBQ3hCLGFBQU8sS0FBSyxNQUFNLFFBQVE7QUFBQSxJQUM1QjtBQUFBLEVBQ0Y7OztBQ25FTyxNQUFNLFdBQTRDO0FBQUEsSUFDdkQsVUFBVTtBQUFBLE1BQ1IsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsY0FDRTtBQUFBLE1BQ0YsV0FDRTtBQUFBLE1BQ0YsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBLGlCQUFpQjtBQUFBLE1BQ2YsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsY0FDRTtBQUFBLE1BQ0YsV0FDRTtBQUFBLE1BQ0YsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBLGFBQWE7QUFBQSxNQUNYLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQSxhQUFhO0FBQUEsTUFDWCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixjQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0EsbUJBQW1CO0FBQUEsTUFDakIsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsY0FDRTtBQUFBLE1BQ0YsV0FDRTtBQUFBLE1BQ0YsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBLFdBQVc7QUFBQSxNQUNULElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFFBQVE7QUFBQSxJQUNWO0FBQUEsRUFDRjtBQUVPLE1BQU0saUJBQWlDO0FBQUEsSUFDNUM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLGdCQUFnQjtBQUFBLE1BQ2hCLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLEtBQUs7QUFBQSxJQUNQO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osZ0JBQWdCO0FBQUEsTUFDaEIsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLElBQ1A7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixnQkFBZ0I7QUFBQSxNQUNoQixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixLQUFLO0FBQUEsSUFDUDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLGdCQUFnQjtBQUFBLE1BQ2hCLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLEtBQUs7QUFBQSxJQUNQO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osZ0JBQWdCO0FBQUEsTUFDaEIsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLElBQ1A7QUFBQSxFQUNGO0FBRU8sTUFBTSxXQUF5QjtBQUFBLElBQ3BDO0FBQUEsTUFDRSxPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxXQUFXO0FBQUEsTUFDWCxhQUNFO0FBQUEsTUFDRixhQUFhO0FBQUEsTUFDYixlQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFdBQVc7QUFBQSxNQUNYLGFBQ0U7QUFBQSxNQUNGLGFBQWE7QUFBQSxNQUNiLGVBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsV0FBVztBQUFBLE1BQ1gsYUFDRTtBQUFBLE1BQ0YsYUFBYTtBQUFBLE1BQ2IsZUFDRTtBQUFBLElBQ0o7QUFBQSxFQUNGOzs7QUNuSUEsTUFBTSxTQUFTLGFBQWE7QUFFckIsTUFBTSxnQkFHVDtBQUFBLElBQ0YsU0FBUztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUSxFQUFFLFFBQVEsR0FBSyxRQUFRLEdBQUssR0FBRyxHQUFLO0FBQUEsSUFDOUM7QUFBQSxJQUNBLE1BQU07QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFFBQVEsRUFBRSxRQUFRLEtBQUssUUFBUSxHQUFLLEdBQUcsR0FBSztBQUFBLElBQzlDO0FBQUEsSUFDQSxXQUFXO0FBQUEsTUFDVCxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxRQUFRLEVBQUUsUUFBUSxLQUFNLFFBQVEsS0FBTSxHQUFHLEdBQUs7QUFBQSxJQUNoRDtBQUFBLElBQ0EsTUFBTTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUSxFQUFFLFFBQVEsTUFBTSxRQUFRLE1BQU0sR0FBRyxNQUFNO0FBQUEsSUFDakQ7QUFBQSxFQUNGO0FBTUEsV0FBUyxNQUFNLEdBQVcsUUFBZ0IsUUFBZ0IsR0FBbUI7QUFDM0UsVUFBTSxNQUFNLElBQU07QUFDbEIsVUFBTSxTQUFTLElBQU0sU0FBUztBQUM5QixVQUFNLGFBQWEsU0FBUyxNQUFNLE1BQU07QUFDeEMsVUFBTSxTQUFTLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBTyxJQUFNLEVBQUU7QUFDckQsVUFBTSxXQUFXLFNBQVMsTUFBTTtBQUNoQyxVQUFNLEtBQUssYUFBYSxTQUFTO0FBQ2pDLFdBQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxNQUFNLEVBQUUsQ0FBQztBQUFBLEVBQ3JDO0FBTU8sV0FBUyxnQkFBZ0IsR0FBVyxRQUFpQztBQUMxRSxVQUFNLFFBQVEsS0FBSyxJQUFJLE1BQU8sQ0FBQztBQUMvQixVQUFNLEVBQUUsUUFBUSxRQUFRLEVBQUUsSUFBSTtBQUM5QixVQUFNLElBQUk7QUFDVixVQUFNLElBQUksUUFBUTtBQUVsQixRQUFJLE1BQU0sSUFBTSxNQUFNLEdBQUcsUUFBUSxRQUFRLENBQUMsSUFBSSxJQUFNLE1BQU0sT0FBTyxRQUFRLFFBQVEsQ0FBQztBQUNsRixhQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixZQUFNLEtBQUssSUFBSTtBQUNmLGNBQVEsSUFBSSxNQUFNLElBQUksSUFBTSxLQUFPLE1BQU0sSUFBSSxRQUFRLFFBQVEsQ0FBQztBQUFBLElBQ2hFO0FBQ0EsVUFBTSxNQUFPLElBQUksSUFBTztBQUV4QixVQUFNLFNBQVMsSUFBTSxTQUFTO0FBQzlCLFFBQUk7QUFDSixRQUFJLEtBQUssSUFBSSxNQUFNLElBQUksTUFBTTtBQUMzQixXQUFLLFNBQVM7QUFBQSxJQUNoQixXQUFXLFNBQVMsR0FBRztBQUNyQixZQUFNLEtBQUssS0FBSyxLQUFLLE1BQU07QUFDM0IsV0FBTSxTQUFTLEtBQU0sS0FBSyxLQUFLLEtBQUssR0FBRztBQUFBLElBQ3pDLE9BQU87QUFDTCxZQUFNLEtBQUssS0FBSyxLQUFLLENBQUMsTUFBTTtBQUM1QixZQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFNLEtBQUssR0FBRztBQUM3QyxXQUFNLFNBQVMsS0FBTSxLQUFLLElBQUksR0FBRztBQUFBLElBQ25DO0FBRUEsVUFBTSxLQUFLLEtBQUssSUFBSSxJQUFNLElBQU0sU0FBUyxFQUFFO0FBQzNDLFdBQU8sSUFBTSxLQUFLLE1BQU0sRUFBRSxJQUFJO0FBQUEsRUFDaEM7QUFNTyxXQUFTLGdCQUNkLElBQ0EsTUFDK0I7QUFDL0IsVUFBTSxRQUFRLFNBQVMsU0FBUyxHQUFHLFFBQVEsR0FBRztBQUM5QyxVQUFNLFVBQVUsU0FBUyxTQUFTLEdBQUcsVUFBVSxHQUFHO0FBQ2xELFVBQU0sSUFBSSxHQUFHO0FBQ2IsV0FBTztBQUFBLE1BQ0wsSUFBSSxTQUFTLFVBQVUsU0FBUztBQUFBLE1BQ2hDLE9BQU8sR0FBRyxZQUFZLEdBQUcsYUFBYSxHQUFHLFlBQVk7QUFBQSxJQUN2RDtBQUFBLEVBQ0Y7QUFLTyxXQUFTLFlBQ2QsWUFDQSxRQUNBLE1BQ1k7QUFDWixRQUFJLE9BQU87QUFDWCxRQUFJLGNBQWM7QUFDbEIsUUFBSSxrQkFBa0I7QUFDdEIsUUFBSSxnQkFBZ0I7QUFDcEIsUUFBSSxtQkFBbUI7QUFDdkIsUUFBSSxXQUFXO0FBQ2YsUUFBSSxhQUFhO0FBRWpCLGVBQVcsTUFBTSxZQUFZO0FBQzNCLFVBQUksR0FBRyxXQUFZO0FBQ25CLFVBQUksR0FBRyxjQUFjLFdBQVcsQ0FBQyxHQUFHLGNBQWMsQ0FBQyxHQUFHLFVBQVU7QUFDOUQ7QUFBQSxNQUNGO0FBQ0EsVUFBSSxHQUFHLGFBQWEsR0FBRyxVQUFVO0FBQy9CO0FBQUEsTUFDRjtBQUNBLFVBQUksR0FBRyxTQUFVO0FBRWpCLFlBQU0sRUFBRSxJQUFJLE1BQU0sSUFBSSxnQkFBZ0IsSUFBSSxJQUFJO0FBQzlDLFlBQU0sVUFBVSxnQkFBZ0IsR0FBRyxHQUFHLE1BQU07QUFDNUMsWUFBTSxPQUFPLEtBQUs7QUFDbEIsWUFBTSxPQUFPLE9BQU87QUFDcEIsY0FBUSxPQUFPO0FBQ2Y7QUFFQSxVQUFJLEdBQUcsS0FBSyxLQUFLO0FBQ2Ysb0JBQVk7QUFDWjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxNQUFNLEtBQUssSUFBSSxHQUFHLGNBQWMsQ0FBQztBQUN2QyxVQUFNLGNBQWMsT0FBTztBQUMzQixVQUFNLG9CQUFvQixhQUFhLElBQUksV0FBVyxhQUFhO0FBSW5FLFFBQUksV0FBVyxLQUFLLE1BQU0sTUFBTSxLQUFLLElBQUksUUFBUSxLQUFLLElBQUksR0FBRyxjQUFjLElBQUksQ0FBQyxDQUFDO0FBRWpGLFFBQUksZ0JBQWdCLEtBQUssV0FBVyxJQUFJO0FBQ3RDLGlCQUFXLEtBQUssSUFBSSxJQUFJLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLGdCQUFnQixHQUFHLENBQUMsQ0FBQztBQUFBLElBQ2hGO0FBQ0EsZUFBVyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxRQUFRLENBQUM7QUFFOUMsUUFBSSxVQUEwQztBQUM5QyxRQUFJLGVBQWU7QUFDbkIsUUFBSSxZQUFZLElBQUk7QUFDbEIsZ0JBQVU7QUFDVixxQkFBZTtBQUFBLElBQ2pCLFdBQVcsWUFBWSxJQUFJO0FBQ3pCLGdCQUFVO0FBQ1YscUJBQWU7QUFBQSxJQUNqQjtBQUVBLFdBQU87QUFBQSxNQUNMO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFLTyxXQUFTLHNCQUFzQixRQUlwQztBQUNBLFVBQU0sRUFBRSxRQUFRLFFBQVEsRUFBRSxJQUFJO0FBRTlCLFVBQU0sS0FBSyxTQUFTLE1BQU0sVUFBVSxJQUFJLElBQUksS0FBSztBQUVqRCxRQUFJLFNBQVMsTUFBTTtBQUNqQixhQUFPO0FBQUEsUUFDTCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixNQUFNO0FBQUEsTUFDUjtBQUFBLElBQ0Y7QUFDQSxRQUFJLEtBQUssTUFBTTtBQUNiLGFBQU87QUFBQSxRQUNMLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLE1BQU07QUFBQSxNQUNSO0FBQUEsSUFDRjtBQUNBLFFBQUksS0FBSyxJQUFJLElBQUksQ0FBRyxJQUFJLE1BQU07QUFDNUIsYUFBTztBQUFBLFFBQ0wsT0FBTyxJQUFJLEtBQUsseUNBQXlDO0FBQUEsUUFDekQsUUFDRSxJQUFJLEtBQ0EsT0FBTyxFQUFFLFFBQVEsQ0FBQyxDQUFDLCtFQUNuQixPQUFPLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUN6QixNQUFNO0FBQUEsTUFDUjtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsTUFDTCxPQUFPO0FBQUEsTUFDUCxRQUFRLGdCQUFnQixLQUFLLE1BQU0sU0FBUyxHQUFHLENBQUM7QUFBQSxNQUNoRCxNQUFNO0FBQUEsSUFDUjtBQUFBLEVBQ0Y7OztBQ2pOQSxXQUFTLFdBQVcsTUFBNEI7QUFDOUMsUUFBSSxJQUFJLFNBQVM7QUFDakIsV0FBTyxNQUFNO0FBQ1gsV0FBSztBQUNMLFVBQUssSUFBSSxhQUFjO0FBQ3ZCLFVBQUksSUFBSSxLQUFLLEtBQUssSUFBSyxNQUFNLElBQUssSUFBSSxDQUFDO0FBQ3ZDLFVBQUssSUFBSSxLQUFLLEtBQUssSUFBSyxNQUFNLEdBQUksS0FBSyxDQUFDLElBQUs7QUFDN0MsZUFBUyxJQUFLLE1BQU0sUUFBUyxLQUFLO0FBQUEsSUFDcEM7QUFBQSxFQUNGO0FBRUEsV0FBUyxXQUFXLEtBQTJCO0FBQzdDLFVBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxJQUFJLENBQUM7QUFDL0IsVUFBTSxLQUFLLElBQUk7QUFDZixXQUFPLEtBQUssS0FBSyxLQUFPLEtBQUssSUFBSSxFQUFFLENBQUMsSUFBSSxLQUFLLElBQUksSUFBTSxLQUFLLEtBQUssRUFBRTtBQUFBLEVBQ3JFO0FBRUEsTUFBTSxnQkFBZ0I7QUFBQSxJQUNwQjtBQUFBLElBQVk7QUFBQSxJQUFjO0FBQUEsSUFBWTtBQUFBLElBQWM7QUFBQSxJQUNwRDtBQUFBLElBQVc7QUFBQSxJQUFjO0FBQUEsSUFBYztBQUFBLElBQWM7QUFBQSxJQUNyRDtBQUFBLElBQVk7QUFBQSxJQUFXO0FBQUEsSUFBWTtBQUFBLElBQWE7QUFBQSxJQUNoRDtBQUFBLElBQVk7QUFBQSxJQUFnQjtBQUFBLElBQWE7QUFBQSxJQUFZO0FBQUEsRUFDdkQ7QUFFQSxNQUFNLGFBQWE7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsRUFDRjtBQUdBLE1BQU0sWUFBc0I7QUFBQSxJQUMxQjtBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUNqRDtBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUNqRDtBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUNqRDtBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUNqRDtBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxJQUFPO0FBQUEsSUFBTztBQUFBLElBQU87QUFBQSxFQUNuRDtBQUVBLE1BQU0sV0FBcUI7QUFBQSxJQUN6QjtBQUFBLElBQWE7QUFBQSxJQUFhO0FBQUEsSUFBYTtBQUFBLElBQWE7QUFBQSxJQUNwRDtBQUFBLElBQWE7QUFBQSxJQUFhO0FBQUEsSUFBYTtBQUFBLElBQWE7QUFBQSxJQUNwRDtBQUFBLElBQWE7QUFBQSxJQUFhO0FBQUEsSUFBYTtBQUFBLElBQWE7QUFBQSxJQUNwRDtBQUFBLElBQWE7QUFBQSxJQUFhO0FBQUEsSUFBYTtBQUFBLElBQWE7QUFBQSxJQUNwRDtBQUFBLElBQVk7QUFBQSxJQUFhO0FBQUEsSUFBYTtBQUFBLElBQWE7QUFBQSxJQUNuRDtBQUFBLElBQWE7QUFBQSxJQUFhO0FBQUEsSUFBYTtBQUFBLElBQWE7QUFBQSxJQUNwRDtBQUFBLElBQWE7QUFBQSxJQUFhO0FBQUEsSUFBYTtBQUFBLElBQWE7QUFBQSxJQUNwRDtBQUFBLElBQWE7QUFBQSxJQUFhO0FBQUEsSUFBYTtBQUFBLElBQWE7QUFBQSxFQUN0RDtBQUdBLE1BQU0sd0JBQXdCLG9CQUFJLElBQUksQ0FBQyxHQUFHLElBQUksSUFBSSxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUNyRSxNQUFNLHFCQUFxQixvQkFBSSxJQUFJLENBQUMsSUFBSSxJQUFJLElBQUksRUFBRSxDQUFDO0FBQ25ELE1BQU0sa0JBQWtCLG9CQUFJLElBQUksQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBRTVDLE1BQU0sWUFBWSxFQUFFLFFBQVEsS0FBTSxRQUFRLEtBQU0sR0FBRyxHQUFLO0FBQ3hELE1BQU0sWUFBWSxFQUFFLFFBQVEsTUFBTSxRQUFRLE1BQU0sR0FBRyxNQUFNO0FBRWxELFdBQVMseUJBQXNDO0FBQ3BELFVBQU0sTUFBTSxXQUFXLFFBQVE7QUFDL0IsVUFBTSxPQUFvQixDQUFDO0FBRTNCLGFBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLFlBQU0sSUFBSSxVQUFVLENBQUM7QUFDckIsWUFBTSxPQUFPLFNBQVMsQ0FBQztBQUN2QixZQUFNLGFBQWEsY0FBYyxJQUFJLGNBQWMsTUFBTTtBQUN6RCxZQUFNLFlBQVksV0FBVyxJQUFJLFdBQVcsTUFBTTtBQUVsRCxZQUFNLFlBQVksZ0JBQWdCLElBQUksQ0FBQztBQUN2QyxVQUFJLFlBQXVCO0FBQzNCLFVBQUksbUJBQW1CLElBQUksQ0FBQyxLQUFLLFdBQVc7QUFDMUMsb0JBQVk7QUFBQSxNQUNkLFdBQVcsc0JBQXNCLElBQUksQ0FBQyxHQUFHO0FBQ3ZDLG9CQUFZO0FBQUEsTUFDZDtBQUdBLFlBQU0sV0FBVyxnQkFBZ0IsR0FBRyxTQUFTO0FBQzdDLFlBQU0sV0FBVyxnQkFBZ0IsR0FBRyxTQUFTO0FBRzdDLFlBQU0sYUFBYSxRQUFRLE9BQU8sSUFBSSxPQUFPLElBQUksSUFBSSxNQUFNLFFBQVEsQ0FBQyxDQUFDO0FBQ3JFLFlBQU0saUJBQWlCLFdBQVcsR0FBRyxJQUFJLGFBQWE7QUFHdEQsVUFBSSxXQUFXO0FBQ2YsVUFBSSxXQUFXO0FBQ2YsVUFBSSxXQUFXO0FBRWIsb0JBQVksSUFBSSxNQUFNLElBQUksSUFBSSxPQUFPLE9BQU8sSUFBSSxJQUFJO0FBQ3BELG1CQUFXLFFBQVEsYUFBYSxNQUFNLFFBQVEsQ0FBQyxDQUFDO0FBQUEsTUFDbEQsV0FBVyxjQUFjLFNBQVM7QUFDaEMsb0JBQVksSUFBSSxJQUFJLE9BQU8sSUFBSSxPQUFPLE9BQU8sSUFBSSxJQUFJO0FBQ3JELG1CQUFXLFFBQVEsYUFBYSxNQUFNLFFBQVEsQ0FBQyxDQUFDO0FBQUEsTUFDbEQsV0FBVyxjQUFjLFlBQVk7QUFDbkMsb0JBQVksSUFBSSxJQUFJLE1BQU0sSUFBSSxPQUFPLE1BQU8sSUFBSSxJQUFJO0FBQ3BELG1CQUFXLFFBQVEsYUFBYSxNQUFNLFFBQVEsQ0FBQyxDQUFDO0FBQUEsTUFDbEQ7QUFJQSxZQUFNLGtCQUFrQixZQUFZLFdBQVcsT0FBTztBQUV0RCxZQUFNLFVBQVUsUUFBUSxXQUFXLGlCQUFpQixpQkFBaUIsUUFBUSxDQUFDLENBQUM7QUFDL0UsWUFBTSxRQUFRLFFBQVEsV0FBVyxpQkFBaUIsVUFBVSxRQUFRLENBQUMsQ0FBQztBQUV0RSxZQUFNLGNBQWMsUUFBUSxXQUFXLGlCQUFpQixPQUFPLGlCQUFpQixRQUFRLENBQUMsQ0FBQztBQUMxRixZQUFNLFlBQVksUUFBUSxXQUFXLGlCQUFpQixPQUFPLFVBQVUsUUFBUSxDQUFDLENBQUM7QUFFakYsVUFBSSxPQUFPO0FBQ1gsVUFBSSxXQUFXO0FBQ2IsZUFDRTtBQUFBLE1BQ0osV0FBVyxjQUFjLFNBQVM7QUFDaEMsZUFDRTtBQUFBLE1BQ0osV0FBVyxjQUFjLFlBQVk7QUFDbkMsZUFDRTtBQUFBLE1BQ0osV0FBVyxJQUFJLEtBQUs7QUFDbEIsZUFDRTtBQUFBLE1BQ0osV0FBVyxJQUFJLE1BQU07QUFDbkIsZUFDRTtBQUFBLE1BQ0osT0FBTztBQUNMLGVBQ0U7QUFBQSxNQUNKO0FBRUEsV0FBSyxLQUFLO0FBQUEsUUFDUixJQUFJLElBQUk7QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQSxZQUFZLGNBQWM7QUFBQSxRQUMxQixVQUFVO0FBQUEsUUFDVixXQUFXO0FBQUEsUUFDWCxXQUFXLGNBQWMsVUFBVSxJQUFJO0FBQUEsTUFDekMsQ0FBQztBQUFBLElBQ0g7QUFFQSxXQUFPO0FBQUEsRUFDVDs7O0FDdEpBLE1BQU0sZUFBaUM7QUFBQSxJQUNyQyxNQUFNO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsRUFDVDtBQVVPLE1BQU0sZ0JBQU4sTUFBb0I7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxJQUNBLFVBQW1DO0FBQUEsSUFDbkMsV0FBVztBQUFBLElBRVgsT0FBeUIsRUFBRSxHQUFHLGFBQWE7QUFBQSxJQUMzQyxRQUF3QixDQUFDO0FBQUEsSUFDekIsT0FBTztBQUFBO0FBQUEsSUFHUCxlQUFlO0FBQUE7QUFBQSxJQUdmLGFBQWE7QUFBQSxJQUNiLFlBQVk7QUFBQSxJQUNaLGFBQWE7QUFBQSxJQUNiLGFBQWE7QUFBQSxJQUNiLGdCQUFrQyxFQUFFLEdBQUcsYUFBYTtBQUFBLElBQ3BELFlBQTJCO0FBQUE7QUFBQSxJQUczQixRQUFRO0FBQUEsSUFDUixTQUFTO0FBQUEsSUFDVCxXQUFXLEVBQUUsR0FBRyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsSUFDMUMsVUFBVSxFQUFFLEdBQUcsSUFBSSxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsR0FBRztBQUFBO0FBQUEsSUFHekM7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRVIsWUFDRSxRQUNBLE1BUUE7QUFDQSxXQUFLLFNBQVM7QUFDZCxZQUFNLE1BQU0sT0FBTyxXQUFXLElBQUk7QUFDbEMsVUFBSSxDQUFDLElBQUssT0FBTSxJQUFJLE1BQU0scUNBQXFDO0FBQy9ELFdBQUssTUFBTTtBQUVYLFdBQUssb0JBQW9CLEtBQUs7QUFDOUIsV0FBSyxnQkFBZ0IsS0FBSztBQUMxQixXQUFLLFlBQVksS0FBSztBQUN0QixXQUFLLGlCQUFpQixLQUFLO0FBQzNCLFdBQUssZ0JBQWdCLEtBQUs7QUFDMUIsV0FBSyxpQkFBaUIsS0FBSztBQUczQixlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixhQUFLLE1BQU0sS0FBSztBQUFBLFVBQ2QsR0FBSyxJQUFJLFFBQVMsTUFBTztBQUFBLFVBQ3pCLEdBQUssSUFBSSxRQUFTLE1BQU87QUFBQSxVQUN6QixHQUFHLE1BQU8sSUFBSSxJQUFLO0FBQUEsVUFDbkIsT0FBTyxPQUFTLElBQUksS0FBTSxLQUFNO0FBQUEsVUFDaEMsT0FBTyxPQUFTLElBQUksSUFBSztBQUFBLFFBQzNCLENBQUM7QUFBQSxNQUNIO0FBR0EsWUFBTSxNQUFNLElBQUksTUFBTTtBQUN0QixVQUFJLFNBQVMsTUFBTTtBQUNqQixhQUFLLFVBQVU7QUFDZixhQUFLLFdBQVc7QUFBQSxNQUNsQjtBQUNBLFVBQUksTUFBTTtBQUVWLFdBQUssV0FBVztBQUNoQixXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFTyxtQkFBeUI7QUFDOUIsV0FBSyxlQUFlO0FBQUEsSUFDdEI7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFdBQUssT0FBTyxFQUFFLEdBQUcsYUFBYTtBQUFBLElBQ2hDO0FBQUEsSUFFTyxPQUFPLFFBQXNCO0FBQ2xDLFlBQU0sV0FBVyxLQUFLLEtBQUssT0FBTyxLQUFLLEtBQUssUUFBUTtBQUNwRCxZQUFNLFlBQVksS0FBSyxLQUFLLFFBQVEsS0FBSyxLQUFLLFNBQVM7QUFDdkQsWUFBTSxRQUFRLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLEtBQUssS0FBSyxPQUFPLEtBQUssS0FBSyxRQUFRLE1BQU0sQ0FBQztBQUN0RixZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQU8sS0FBSyxLQUFLLFFBQVEsS0FBSyxLQUFLLFNBQVMsTUFBTSxDQUFDO0FBQ3pGLFdBQUssS0FBSyxPQUFPLEtBQUssSUFBSSxPQUFPLFVBQVUsUUFBUSxHQUFHO0FBQ3RELFdBQUssS0FBSyxPQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssS0FBSyxPQUFPLEtBQUs7QUFDckQsV0FBSyxLQUFLLFFBQVEsS0FBSyxJQUFJLE1BQU0sV0FBVyxTQUFTLEdBQUc7QUFDeEQsV0FBSyxLQUFLLFFBQVEsS0FBSyxJQUFJLE1BQU0sS0FBSyxLQUFLLFFBQVEsTUFBTTtBQUFBLElBQzNEO0FBQUEsSUFFTyxTQUFlO0FBQ3BCLFlBQU0sT0FBTyxLQUFLLE9BQU8sc0JBQXNCO0FBQy9DLFVBQUksS0FBSyxRQUFRLE1BQU0sS0FBSyxTQUFTLEdBQUk7QUFDekMsWUFBTSxNQUFNLEtBQUssSUFBSSxPQUFPLG9CQUFvQixHQUFHLENBQUM7QUFDcEQsV0FBSyxRQUFRLEtBQUs7QUFDbEIsV0FBSyxTQUFTLEtBQUs7QUFDbkIsV0FBSyxPQUFPLFFBQVEsS0FBSyxNQUFNLEtBQUssUUFBUSxHQUFHO0FBQy9DLFdBQUssT0FBTyxTQUFTLEtBQUssTUFBTSxLQUFLLFNBQVMsR0FBRztBQUNqRCxXQUFLLElBQUksYUFBYSxLQUFLLEdBQUcsR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUUxQyxZQUFNLFVBQVUsS0FBSyxRQUFRLE9BQU8sS0FBSyxTQUFTO0FBQ2xELFlBQU0sVUFBVSxVQUFVLEtBQUs7QUFDL0IsWUFBTSxXQUFXLFVBQVUsS0FBSztBQUNoQyxZQUFNLFNBQVMsVUFBVSxLQUFLO0FBQzlCLFlBQU0sWUFBWSxVQUFVLEtBQUs7QUFDakMsWUFBTSxNQUFNLFVBQVUsS0FBSztBQUUzQixZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxTQUFTLFNBQVMsWUFBWSxHQUFHO0FBQ25FLFlBQU0sUUFBUSxLQUFLLE1BQU0sU0FBUyxJQUFJO0FBQ3RDLFlBQU0sT0FBTyxLQUFLLElBQUksSUFBSSxTQUFTLEtBQUs7QUFDeEMsWUFBTSxRQUFRLEtBQUssSUFBSSxLQUFLLEtBQUssUUFBUSxVQUFVLFFBQVE7QUFFM0QsV0FBSyxXQUFXLEVBQUUsR0FBRyxTQUFTLEdBQUcsUUFBUSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQzVELFdBQUssVUFBVSxFQUFFLEdBQUcsU0FBUyxHQUFHLFNBQVMsUUFBUSxLQUFLLEdBQUcsT0FBTyxHQUFHLEtBQUs7QUFBQSxJQUMxRTtBQUFBLElBRU8sT0FBTyxJQUFrQjtBQUM5QixXQUFLLFFBQVE7QUFDYixVQUFJLEtBQUssZ0JBQWdCLEdBQUc7QUFDMUIsYUFBSyxnQkFBZ0IsS0FBSztBQUMxQixZQUFJLEtBQUssZUFBZSxNQUFNO0FBQzVCLGVBQUssZUFBZTtBQUFBLFFBQ3RCO0FBQUEsTUFDRjtBQUNBLFlBQU0sTUFBTSxLQUFLLGNBQWM7QUFDL0IsaUJBQVcsTUFBTSxLQUFLO0FBQ3BCLGNBQU0sU0FBUyxHQUFHLGFBQWEsSUFBSTtBQUNuQyxZQUFJLEdBQUcsY0FBYyxRQUFRO0FBQzNCLGdCQUFNLE9BQU8sU0FBUyxHQUFHO0FBQ3pCLGFBQUcsYUFBYSxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRztBQUMzQyxjQUFJLEtBQUssSUFBSSxTQUFTLEdBQUcsU0FBUyxJQUFJLE1BQU87QUFDM0MsZUFBRyxZQUFZO0FBQUEsVUFDakI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLEtBQUssR0FBbUI7QUFDOUIsWUFBTSxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsS0FBSyxLQUFLLE9BQU8sS0FBSyxLQUFLO0FBQzdELGFBQU8sS0FBSyxTQUFTLElBQUksSUFBSSxLQUFLLFNBQVM7QUFBQSxJQUM3QztBQUFBLElBRVEsTUFBTSxJQUFvQjtBQUNoQyxZQUFNLEtBQUssS0FBSyxLQUFLLEtBQUssVUFBVSxLQUFLLEtBQUssUUFBUSxLQUFLLEtBQUs7QUFDaEUsYUFBTyxLQUFLLFNBQVMsSUFBSSxLQUFLLFNBQVMsSUFBSSxJQUFJLEtBQUssU0FBUztBQUFBLElBQy9EO0FBQUEsSUFFUSxPQUFPLFNBQXlCO0FBQ3RDLFlBQU0sU0FBUztBQUNmLFlBQU0sVUFBVSxLQUFLLElBQUksQ0FBQyxRQUFRLEtBQUssSUFBSSxRQUFRLE9BQU8sQ0FBQztBQUMzRCxZQUFNLEtBQUssVUFBVSxXQUFXLElBQUk7QUFDcEMsYUFBTyxLQUFLLFFBQVEsSUFBSSxLQUFLLFFBQVEsSUFBSSxJQUFJLEtBQUssUUFBUTtBQUFBLElBQzVEO0FBQUEsSUFFTyxTQUFlO0FBQ3BCLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxJQUFJLEtBQUs7QUFHZixVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFHdkIsVUFBSSxLQUFLLFlBQVksS0FBSyxTQUFTO0FBQ2pDLFlBQUksS0FBSztBQUNULFlBQUksY0FBYztBQUNsQixjQUFNLFdBQVcsS0FBSyxRQUFRLFFBQVEsS0FBSyxRQUFRO0FBQ25ELGNBQU0sY0FBYyxJQUFJO0FBQ3hCLFlBQUksS0FBSztBQUNULFlBQUksS0FBSztBQUNULFlBQUksS0FBSztBQUNULFlBQUksS0FBSztBQUNULFlBQUksY0FBYyxVQUFVO0FBQzFCLGVBQUssSUFBSTtBQUNULGdCQUFNLElBQUksTUFBTTtBQUFBLFFBQ2xCLE9BQU87QUFDTCxlQUFLLElBQUk7QUFDVCxnQkFBTSxJQUFJLE1BQU07QUFBQSxRQUNsQjtBQUNBLFlBQUksVUFBVSxLQUFLLFNBQVMsSUFBSSxJQUFJLElBQUksRUFBRTtBQUMxQyxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBR0EsVUFBSSxLQUFLO0FBQ1QsaUJBQVcsS0FBSyxLQUFLLE9BQU87QUFDMUIsY0FBTSxNQUFPLEVBQUUsSUFBSSxLQUFLLE9BQU8sRUFBRSxRQUFRLFFBQVEsSUFBSztBQUN0RCxjQUFNLEtBQUssRUFBRSxJQUFJO0FBQ2pCLGNBQU0sVUFBVSxNQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssT0FBTyxNQUFNLEVBQUUsSUFBSSxFQUFFO0FBQy9ELFlBQUksWUFBWSx1QkFBdUIsRUFBRSxRQUFRLE9BQU87QUFDeEQsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNuQyxZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQ0EsVUFBSSxRQUFRO0FBRVosWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLElBQUksS0FBSztBQUdmLFdBQUssZUFBZSxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDdEMsV0FBSyxlQUFlLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUd0QyxXQUFLLGFBQWE7QUFDbEIsV0FBSyxpQkFBaUI7QUFHdEIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVO0FBQ2QsVUFBSSxLQUFLLEVBQUUsSUFBSSxHQUFHLEVBQUUsSUFBSSxHQUFHLEVBQUUsSUFBSSxHQUFHLEVBQUUsSUFBSSxDQUFDO0FBQzNDLFVBQUksS0FBSztBQUVULFlBQU0sVUFBVSxLQUFLLGVBQWU7QUFDcEMsVUFBSSxRQUFRLFNBQVM7QUFDbkIsYUFBSyxtQkFBbUIsY0FBYyxRQUFRLFFBQVEsMkJBQTJCLEdBQUcsQ0FBQyxHQUFHLENBQUMsR0FBRyxjQUFjO0FBQUEsTUFDNUc7QUFDQSxVQUFJLFFBQVEsUUFBUTtBQUNsQixhQUFLLG1CQUFtQixjQUFjLFVBQVUsUUFBUSwyQkFBMkIsS0FBSyxDQUFDLEdBQUcsQ0FBQyxHQUFHLGtCQUFhO0FBQUEsTUFDL0c7QUFFQSxZQUFNLGVBQWUsS0FBSyxVQUFVO0FBQ3BDLFdBQUssbUJBQW1CLGNBQWMsV0FBVyxHQUFLLENBQUMsR0FBRyxjQUFjLElBQUk7QUFFNUUsV0FBSyxtQkFBbUI7QUFHeEIsVUFBSSxLQUFLLGdCQUFnQixLQUFLLEtBQUssZ0JBQWdCLE1BQU07QUFDdkQsY0FBTSxLQUFLLEVBQUUsSUFBSSxLQUFLLGVBQWUsRUFBRTtBQUN2QyxjQUFNLE9BQU8sSUFBSSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLENBQUM7QUFDNUQsYUFBSyxhQUFhLEdBQUcsdUJBQXVCO0FBQzVDLGFBQUssYUFBYSxLQUFLLDBCQUEwQjtBQUNqRCxhQUFLLGFBQWEsR0FBRywwQkFBMEI7QUFDL0MsWUFBSSxZQUFZO0FBQ2hCLFlBQUksU0FBUyxLQUFLLElBQUksRUFBRSxHQUFHLElBQUksRUFBRSxDQUFDO0FBQUEsTUFDcEM7QUFFQSxVQUFJLFFBQVE7QUFHWixVQUFJLEtBQUs7QUFDVCxVQUFJLFVBQVU7QUFDZCxVQUFJLEtBQUssRUFBRSxJQUFJLEdBQUcsRUFBRSxJQUFJLEdBQUcsRUFBRSxJQUFJLEdBQUcsRUFBRSxJQUFJLENBQUM7QUFDM0MsVUFBSSxLQUFLO0FBQ1QsV0FBSyx3QkFBd0I7QUFDN0IsVUFBSSxRQUFRO0FBR1osV0FBSyxlQUFlO0FBR3BCLFVBQUksS0FBSyxjQUFjLE1BQU07QUFDM0IsYUFBSyxpQkFBaUIsS0FBSyxTQUFTO0FBQUEsTUFDdEM7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFlLEdBQVcsR0FBVyxHQUFXLEdBQWlCO0FBQ3ZFLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUN2QixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksV0FBVyxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLENBQUM7QUFBQSxJQUMvQztBQUFBLElBRVEsZUFBcUI7QUFDM0IsWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLFVBQVUsS0FBSyxRQUFRO0FBRTdCLFVBQUksS0FBSztBQUNULFVBQUksT0FBTyxVQUFVLGdDQUFnQztBQUNyRCxVQUFJLFlBQVk7QUFHaEIsWUFBTSxRQUFRLEtBQUssS0FBSyxPQUFPLEtBQUssS0FBSyxPQUFPLE9BQU8sTUFBTTtBQUM3RCxZQUFNLFNBQVMsS0FBSyxLQUFLLEtBQUssS0FBSyxPQUFPLEtBQUssSUFBSTtBQUNuRCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBRW5CLGVBQVMsSUFBSSxRQUFRLEtBQUssS0FBSyxLQUFLLE9BQU8sTUFBTyxLQUFLLE9BQU87QUFDNUQsY0FBTSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQ3JCLFlBQUksSUFBSSxFQUFFLElBQUksS0FBSyxJQUFJLEVBQUUsSUFBSSxFQUFFLElBQUksRUFBRztBQUN0QyxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxHQUFHLEVBQUUsQ0FBQztBQUNqQixZQUFJLE9BQU8sR0FBRyxFQUFFLElBQUksRUFBRSxDQUFDO0FBQ3ZCLFlBQUksT0FBTztBQUVYLFlBQUksU0FBUyxFQUFFLFFBQVEsQ0FBQyxHQUFHLEdBQUcsRUFBRSxJQUFJLEVBQUUsSUFBSSxDQUFDO0FBQUEsTUFDN0M7QUFHQSxZQUFNLFNBQVMsS0FBSyxLQUFLLFFBQVEsS0FBSyxLQUFLLFFBQVEsSUFBSSxJQUFNO0FBQzdELFlBQU0sVUFBVSxLQUFLLEtBQUssS0FBSyxLQUFLLFFBQVEsTUFBTSxJQUFJO0FBQ3RELFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFFbkIsZUFBUyxLQUFLLFNBQVMsTUFBTSxLQUFLLEtBQUssUUFBUSxNQUFPLE1BQU0sUUFBUTtBQUNsRSxjQUFNLElBQUksS0FBSyxNQUFNLEVBQUU7QUFDdkIsWUFBSSxJQUFJLEVBQUUsSUFBSSxLQUFLLElBQUksRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFHO0FBQ3RDLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEVBQUUsR0FBRyxDQUFDO0FBQ2pCLFlBQUksT0FBTyxFQUFFLElBQUksRUFBRSxHQUFHLENBQUM7QUFDdkIsWUFBSSxPQUFPO0FBRVgsWUFBSSxTQUFTLEdBQUcsUUFBUSxDQUFDLEdBQUcsRUFBRSxJQUFJLEdBQUcsQ0FBQztBQUFBLE1BQ3hDO0FBRUEsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxVQUFVLEtBQUssUUFBUTtBQUU3QixVQUFJLEtBQUs7QUFDVCxVQUFJLE9BQU8sVUFBVSwrQkFBK0I7QUFHcEQsWUFBTSxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQ3hCLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLEVBQUUsR0FBRyxFQUFFO0FBQ2xCLFVBQUksT0FBTyxFQUFFLElBQUksRUFBRSxHQUFHLEVBQUU7QUFDeEIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZLENBQUMsQ0FBQztBQUdsQixpQkFBVyxPQUFPLENBQUMsTUFBTSxHQUFHLEdBQUc7QUFDN0IsY0FBTSxJQUFJLEtBQUssT0FBTyxHQUFHO0FBQ3pCLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEVBQUUsR0FBRyxDQUFDO0FBQ2pCLFlBQUksT0FBTyxFQUFFLElBQUksRUFBRSxHQUFHLENBQUM7QUFDdkIsWUFBSSxPQUFPO0FBQUEsTUFDYjtBQUVBLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBQ25CLFVBQUksU0FBUyxRQUFRLEVBQUUsSUFBSSxHQUFHLEtBQUssT0FBTyxHQUFHLENBQUM7QUFDOUMsVUFBSSxTQUFTLE9BQU8sRUFBRSxJQUFJLEdBQUcsRUFBRTtBQUMvQixVQUFJLFNBQVMsUUFBUSxFQUFFLElBQUksR0FBRyxLQUFLLE9BQU8sSUFBSSxDQUFDO0FBRy9DLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBQ25CLFVBQUksU0FBUyxzRkFBa0UsRUFBRSxJQUFJLEdBQUcsRUFBRSxJQUFJLENBQUM7QUFFL0YsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsbUJBQ04sUUFDQSxPQUNBLFdBQ0EsTUFDQSxPQUNBLE9BQU8sT0FDRDtBQUNOLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sUUFBUTtBQUNkLFlBQU0sT0FBTyxLQUFLLElBQUksTUFBTyxLQUFLLEtBQUssSUFBSTtBQUMzQyxZQUFNLE9BQU8sS0FBSyxJQUFJLE9BQU8sTUFBTSxLQUFLLEtBQUssSUFBSTtBQUVqRCxVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksWUFBWSxJQUFJO0FBQ3BCLFVBQUksTUFBTTtBQUNSLFlBQUksY0FBYztBQUNsQixZQUFJLGFBQWE7QUFBQSxNQUNuQjtBQUVBLFVBQUksVUFBVTtBQUNkLFVBQUksUUFBUTtBQUNaLFVBQUksUUFBUTtBQUNaLGVBQVMsSUFBSSxHQUFHLEtBQUssT0FBTyxLQUFLO0FBQy9CLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxJQUFJLE9BQU8sS0FBSyxPQUFPO0FBQzdCLGNBQU0sS0FBSyxnQkFBZ0IsR0FBRyxNQUFNO0FBQ3BDLGNBQU0sSUFBSSxLQUFLLEtBQUssQ0FBQztBQUNyQixjQUFNLElBQUksS0FBSyxNQUFNLEVBQUU7QUFDdkIsWUFBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLEdBQUcsQ0FBQztBQUFBLFlBQ3ZCLEtBQUksT0FBTyxHQUFHLENBQUM7QUFDcEIsWUFBSSxNQUFNLEtBQUssTUFBTSxRQUFRLElBQUksR0FBRztBQUNsQyxrQkFBUTtBQUNSLGtCQUFRO0FBQUEsUUFDVjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLE9BQU87QUFHWCxVQUFJLFNBQVMsS0FBSyxTQUFTLEtBQUs7QUFDOUIsWUFBSSxhQUFhO0FBQ2pCLFlBQUksWUFBWSxDQUFDLENBQUM7QUFDbEIsWUFBSSxPQUFPO0FBQ1gsWUFBSSxZQUFZO0FBQ2hCLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsY0FBTSxPQUFPLFVBQVUsaUJBQWlCLEtBQUs7QUFDN0MsWUFBSSxTQUFTLE9BQU8sS0FBSyxJQUFJLEtBQUssU0FBUyxJQUFJLEtBQUssU0FBUyxJQUFJLEdBQUcsUUFBUSxFQUFFLEdBQUcsUUFBUSxJQUFJO0FBQUEsTUFDL0Y7QUFFQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxNQUFNLEtBQUssY0FBYztBQUMvQixZQUFNLE9BQU8sS0FBSyxlQUFlO0FBQ2pDLFlBQU0sYUFBYSxLQUFLLGNBQWM7QUFFdEMsaUJBQVcsTUFBTSxLQUFLO0FBQ3BCLGNBQU0sRUFBRSxJQUFJLE1BQU0sSUFBSSxnQkFBZ0IsSUFBSSxJQUFJO0FBQzlDLGNBQU0sSUFBSSxLQUFLLEtBQUssR0FBRyxDQUFDO0FBQ3hCLGNBQU0sSUFBSSxLQUFLLE1BQU0sRUFBRTtBQUN2QixjQUFNLE9BQU8sS0FBSyxNQUFNLEtBQUssS0FBSztBQUNsQyxjQUFNLE9BQU8sS0FBSyxNQUFNLEtBQUssS0FBSztBQUVsQyxjQUFNLGFBQWEsR0FBRyxPQUFPO0FBQzdCLGNBQU0sWUFBWSxHQUFHLE9BQU8sS0FBSztBQUVqQyxZQUFJLFdBQVc7QUFDZixZQUFJLFdBQVc7QUFDZixZQUFJLEdBQUcsVUFBVTtBQUNmLHFCQUFXO0FBQ1gscUJBQVc7QUFBQSxRQUNiLFdBQVcsR0FBRyxXQUFXO0FBQ3ZCLHFCQUFXO0FBQ1gscUJBQVc7QUFBQSxRQUNiLFdBQVcsQ0FBQyxHQUFHLGNBQWMsR0FBRyxjQUFjLFNBQVM7QUFDckQscUJBQVc7QUFDWCxxQkFBVztBQUFBLFFBQ2IsV0FBVyxDQUFDLEdBQUcsY0FBYyxHQUFHLGNBQWMsWUFBWTtBQUN4RCxxQkFBVztBQUNYLHFCQUFXO0FBQUEsUUFDYjtBQUdBLFlBQUksS0FBSztBQUNULFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVksY0FBYyxZQUFZLE1BQU07QUFDaEQsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEdBQUcsSUFBSTtBQUNsQixZQUFJLE9BQU8sR0FBRyxJQUFJO0FBQ2xCLFlBQUksT0FBTyxJQUFJLEtBQUssSUFBSTtBQUN4QixZQUFJLE9BQU8sSUFBSSxLQUFLLElBQUk7QUFDeEIsWUFBSSxPQUFPLElBQUksS0FBSyxJQUFJO0FBQ3hCLFlBQUksT0FBTyxJQUFJLEtBQUssSUFBSTtBQUN4QixZQUFJLE9BQU87QUFHWCxZQUFJLFlBQVk7QUFDZCxnQkFBTSxRQUFRLElBQUksS0FBSyxJQUFJLEtBQUssT0FBTyxHQUFHLElBQUk7QUFDOUMsY0FBSSxjQUFjO0FBQ2xCLGNBQUksWUFBWTtBQUNoQixjQUFJLFVBQVU7QUFDZCxjQUFJLElBQUksR0FBRyxHQUFHLE9BQU8sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNuQyxjQUFJLE9BQU87QUFBQSxRQUNiO0FBR0EsY0FBTSxJQUFJLGFBQWEsTUFBTSxZQUFZLE1BQU07QUFDL0MsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDL0IsWUFBSSxHQUFHLFVBQVU7QUFDZixjQUFJLFlBQVk7QUFDaEIsY0FBSSxLQUFLO0FBQ1QsY0FBSSxjQUFjO0FBQ2xCLGNBQUksWUFBWTtBQUNoQixjQUFJLE9BQU87QUFBQSxRQUNiLE9BQU87QUFDTCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxjQUFjO0FBQ2xCLGNBQUksYUFBYSxhQUFhLEtBQUs7QUFDbkMsY0FBSSxLQUFLO0FBQ1QsY0FBSSxhQUFhO0FBQ2pCLGNBQUksY0FBYztBQUNsQixjQUFJLFlBQVk7QUFDaEIsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFBQSxJQUNGO0FBQUEsSUFFUSwwQkFBZ0M7QUFDdEMsWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxNQUFNLEtBQUssY0FBYztBQUMvQixZQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLFlBQU0sT0FBTyxLQUFLLGVBQWU7QUFDakMsWUFBTSxhQUFhLEtBQUssY0FBYztBQUV0QyxpQkFBVyxNQUFNLEtBQUs7QUFDcEIsY0FBTSxFQUFFLElBQUksTUFBTSxJQUFJLGdCQUFnQixJQUFJLElBQUk7QUFDOUMsY0FBTSxVQUFVLGdCQUFnQixHQUFHLEdBQUcsTUFBTTtBQUM1QyxjQUFNLE9BQU8sS0FBSztBQUVsQixjQUFNLElBQUksS0FBSyxLQUFLLEdBQUcsQ0FBQztBQUN4QixjQUFNLElBQUksS0FBSyxPQUFPLElBQUk7QUFDMUIsY0FBTSxPQUFPLEtBQUssT0FBTyxPQUFPLEtBQUs7QUFDckMsY0FBTSxPQUFPLEtBQUssT0FBTyxPQUFPLEtBQUs7QUFFckMsY0FBTSxhQUFhLEdBQUcsT0FBTztBQUM3QixZQUFJLFFBQVE7QUFDWixZQUFJLEdBQUcsU0FBVSxTQUFRO0FBQUEsaUJBQ2hCLEdBQUcsYUFBYyxDQUFDLEdBQUcsY0FBYyxHQUFHLGNBQWMsUUFBVSxTQUFRO0FBQUEsaUJBQ3RFLENBQUMsR0FBRyxjQUFjLEdBQUcsY0FBYyxXQUFZLFNBQVE7QUFFaEUsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjLEdBQUcsV0FBVywyQkFBMkI7QUFDM0QsWUFBSSxjQUFjLEdBQUcsV0FBVyxPQUFPO0FBQ3ZDLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxJQUFJO0FBQ2xCLFlBQUksT0FBTyxHQUFHLElBQUk7QUFDbEIsWUFBSSxPQUFPO0FBRVgsWUFBSSxjQUFjLEdBQUcsV0FBVyxPQUFPO0FBQ3ZDLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksR0FBRyxHQUFHLGFBQWEsTUFBTSxHQUFLLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDcEQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGlCQUF1QjtBQUM3QixZQUFNLE1BQU0sS0FBSztBQUNqQixZQUFNLElBQUksS0FBSztBQUNmLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxVQUFVLEtBQUssUUFBUTtBQUU3QixVQUFJLEtBQUs7QUFDVCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxPQUFPLFVBQVUsd0NBQXdDO0FBRzdELFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsVUFBSTtBQUFBLFFBQ0Y7QUFBQSxRQUNBLEVBQUUsSUFBSSxFQUFFLElBQUk7QUFBQSxRQUNaLEtBQUssU0FBUztBQUFBLE1BQ2hCO0FBR0EsVUFBSSxLQUFLO0FBQ1QsVUFBSSxVQUFVLFVBQVUsS0FBSyxJQUFJLEVBQUUsSUFBSSxFQUFFLElBQUksR0FBRztBQUNoRCxVQUFJLE9BQU8sQ0FBQyxLQUFLLEtBQUssQ0FBQztBQUN2QixVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBQ25CLFVBQUksU0FBUyw2Q0FBbUMsR0FBRyxDQUFDO0FBQ3BELFVBQUksUUFBUTtBQUVaLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLGlCQUFpQixJQUFrQjtBQUN6QyxZQUFNLEtBQUssS0FBSyxjQUFjLEVBQUUsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEVBQUU7QUFDdkQsVUFBSSxDQUFDLEdBQUk7QUFDVCxZQUFNLE9BQU8sS0FBSyxlQUFlO0FBQ2pDLFlBQU0sRUFBRSxJQUFJLE1BQU0sSUFBSSxnQkFBZ0IsSUFBSSxJQUFJO0FBQzlDLFlBQU0sSUFBSSxLQUFLLEtBQUssR0FBRyxDQUFDO0FBQ3hCLFlBQU0sSUFBSSxLQUFLLE1BQU0sRUFBRTtBQUV2QixZQUFNLE1BQU0sS0FBSztBQUNqQixZQUFNLFFBQVEsR0FBRyxHQUFHLElBQUksT0FBTyxHQUFHLEVBQUUsUUFBUSxDQUFDLENBQUMsWUFBTyxHQUFHLFFBQVEsQ0FBQyxDQUFDLE9BQUksTUFBTSxRQUFRLENBQUMsQ0FBQztBQUN0RixVQUFJLEtBQUs7QUFDVCxVQUFJLE9BQU87QUFDWCxZQUFNLEtBQUssSUFBSSxZQUFZLEtBQUssRUFBRSxRQUFRO0FBQzFDLFlBQU0sS0FBSztBQUNYLFlBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxTQUFTLElBQUksS0FBSyxTQUFTLElBQUksS0FBSyxHQUFHLEtBQUssSUFBSSxLQUFLLFNBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxHQUFHLENBQUM7QUFDM0csWUFBTSxLQUFLLEtBQUssSUFBSSxLQUFLLFNBQVMsSUFBSSxHQUFHLElBQUksRUFBRTtBQUUvQyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxjQUFjLEdBQUcsWUFBWSxZQUFZO0FBQzdDLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLFVBQVUsSUFBSSxJQUFJLElBQUksSUFBSSxDQUFDO0FBQy9CLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUVYLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBQ25CLFVBQUksU0FBUyxPQUFPLEtBQUssR0FBRyxLQUFLLEtBQUssR0FBRztBQUN6QyxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxxQkFBcUIsSUFBWSxJQUFZLFNBQW1DO0FBQ3RGLFlBQU0sTUFBTSxLQUFLLGNBQWM7QUFDL0IsWUFBTSxPQUFPLEtBQUssZUFBZTtBQUNqQyxVQUFJLE9BQXlCO0FBQzdCLFVBQUksU0FBUyxVQUFVO0FBRXZCLGlCQUFXLE1BQU0sS0FBSztBQUNwQixjQUFNLEVBQUUsR0FBRyxJQUFJLGdCQUFnQixJQUFJLElBQUk7QUFDdkMsY0FBTSxLQUFLLEtBQUssS0FBSyxHQUFHLENBQUM7QUFDekIsY0FBTSxLQUFLLEtBQUssTUFBTSxFQUFFO0FBQ3hCLGNBQU0sS0FBSyxLQUFLO0FBQ2hCLGNBQU0sS0FBSyxLQUFLO0FBQ2hCLGNBQU0sS0FBSyxLQUFLLEtBQUssS0FBSztBQUMxQixZQUFJLEtBQUssUUFBUTtBQUNmLG1CQUFTO0FBQ1QsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRjtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxlQUFlLElBQXlEO0FBQzlFLFlBQU0sT0FBTyxLQUFLLE9BQU8sc0JBQXNCO0FBQy9DLGFBQU8sRUFBRSxHQUFHLEdBQUcsVUFBVSxLQUFLLE1BQU0sR0FBRyxHQUFHLFVBQVUsS0FBSyxJQUFJO0FBQUEsSUFDL0Q7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFdBQUssT0FBTyxpQkFBaUIsZUFBZSxDQUFDLE9BQU87QUFDbEQsY0FBTSxJQUFJLEtBQUssZUFBZSxFQUFFO0FBQ2hDLGFBQUssYUFBYTtBQUNsQixhQUFLLFlBQVk7QUFDakIsYUFBSyxhQUFhLEVBQUU7QUFDcEIsYUFBSyxhQUFhLEVBQUU7QUFDcEIsYUFBSyxnQkFBZ0IsRUFBRSxHQUFHLEtBQUssS0FBSztBQUNwQyxhQUFLLE9BQU8sa0JBQWtCLEdBQUcsU0FBUztBQUFBLE1BQzVDLENBQUM7QUFFRCxXQUFLLE9BQU8saUJBQWlCLGVBQWUsQ0FBQyxPQUFPO0FBQ2xELGNBQU0sSUFBSSxLQUFLLGVBQWUsRUFBRTtBQUNoQyxZQUFJLEtBQUssWUFBWTtBQUNuQixnQkFBTSxLQUFLLEVBQUUsSUFBSSxLQUFLO0FBQ3RCLGdCQUFNLEtBQUssRUFBRSxJQUFJLEtBQUs7QUFDdEIsY0FBSSxLQUFLLE1BQU0sSUFBSSxFQUFFLElBQUksR0FBRztBQUMxQixpQkFBSyxZQUFZO0FBQUEsVUFDbkI7QUFDQSxjQUFJLEtBQUssV0FBVztBQUNsQixrQkFBTSxRQUFRLEtBQUssY0FBYyxPQUFPLEtBQUssY0FBYztBQUMzRCxrQkFBTSxTQUFTLEtBQUssY0FBYyxRQUFRLEtBQUssY0FBYztBQUM3RCxrQkFBTSxLQUFLLEVBQUUsS0FBSyxLQUFLLFNBQVMsS0FBSztBQUNyQyxrQkFBTSxNQUFPLEtBQUssS0FBSyxTQUFTLElBQUs7QUFFckMsa0JBQU0sV0FBVyxLQUFLLElBQUksT0FBTyxLQUFLLElBQUksT0FBTyxPQUFPLEtBQUssY0FBYyxPQUFPLEVBQUUsQ0FBQztBQUNyRixrQkFBTSxZQUFZLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxPQUFPLFFBQVEsS0FBSyxjQUFjLFFBQVEsR0FBRyxDQUFDO0FBQ3hGLGlCQUFLLEtBQUssT0FBTztBQUNqQixpQkFBSyxLQUFLLE9BQU8sV0FBVztBQUM1QixpQkFBSyxLQUFLLFFBQVE7QUFDbEIsaUJBQUssS0FBSyxRQUFRLFlBQVk7QUFBQSxVQUNoQztBQUNBO0FBQUEsUUFDRjtBQUdBLGNBQU0sTUFBTSxLQUFLLHFCQUFxQixFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUU7QUFDbEQsYUFBSyxZQUFZLE1BQU0sSUFBSSxLQUFLO0FBQ2hDLGFBQUssT0FBTyxNQUFNLFNBQVMsTUFBTSxZQUFZO0FBQUEsTUFDL0MsQ0FBQztBQUVELFdBQUssT0FBTyxpQkFBaUIsYUFBYSxDQUFDLE9BQU87QUFDaEQsY0FBTSxJQUFJLEtBQUssZUFBZSxFQUFFO0FBQ2hDLFlBQUksS0FBSyxjQUFjLENBQUMsS0FBSyxXQUFXO0FBQ3RDLGdCQUFNLFlBQVksR0FBRyxnQkFBZ0IsVUFBVSxLQUFLO0FBQ3BELGdCQUFNLE1BQU0sS0FBSyxxQkFBcUIsRUFBRSxHQUFHLEVBQUUsR0FBRyxTQUFTO0FBQ3pELGVBQUssa0JBQWtCLE1BQU0sSUFBSSxLQUFLLElBQUk7QUFBQSxRQUM1QztBQUNBLGFBQUssYUFBYTtBQUNsQixhQUFLLFlBQVk7QUFBQSxNQUNuQixDQUFDO0FBRUQsV0FBSyxPQUFPLGlCQUFpQixnQkFBZ0IsTUFBTTtBQUNqRCxhQUFLLFlBQVk7QUFDakIsYUFBSyxhQUFhO0FBQUEsTUFDcEIsQ0FBQztBQUVELFdBQUssT0FBTztBQUFBLFFBQ1Y7QUFBQSxRQUNBLENBQUMsT0FBTztBQUNOLGFBQUcsZUFBZTtBQUNsQixnQkFBTSxTQUFTLEdBQUcsU0FBUyxJQUFJLE9BQU87QUFDdEMsZUFBSyxPQUFPLE1BQU07QUFBQSxRQUNwQjtBQUFBLFFBQ0EsRUFBRSxTQUFTLE1BQU07QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUN4c0JBLE1BQU0sMEJBQU4sTUFBOEI7QUFBQSxJQUNwQixhQUEwQix1QkFBdUI7QUFBQSxJQUNqRCxTQUEwQixFQUFFLEdBQUcsY0FBYyxRQUFRLE9BQU87QUFBQSxJQUM1RCxjQUEyQjtBQUFBLElBQzNCLFNBQXNCO0FBQUEsSUFDdEIsU0FBUztBQUFBLElBRVQsZUFBZTtBQUFBO0FBQUEsSUFDZixtQkFBbUI7QUFBQTtBQUFBLElBQ25CLGdCQUFnQjtBQUFBLElBQ2hCLGlCQUFpQjtBQUFBLElBQ2pCLFFBQVE7QUFBQSxJQUVSLGFBQTRCO0FBQUEsSUFDNUIsbUJBQW1CO0FBQUEsSUFDbkIsa0JBQWtCO0FBQUEsSUFFbEIsaUJBQWlCO0FBQUEsSUFDakIsZUFBZTtBQUFBLElBQ2YsZUFBZSxvQkFBSSxJQUFlO0FBQUEsSUFFbEM7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0EsUUFBUTtBQUFBLElBQ1IsV0FBVztBQUFBO0FBQUEsSUFHWCxLQUFLO0FBQUEsTUFDWCxRQUFRLFNBQVMsZUFBZSxlQUFlO0FBQUEsTUFDL0MsY0FBYyxTQUFTLGVBQWUsZUFBZTtBQUFBLE1BQ3JELFVBQVUsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLE1BQ3JELGFBQWEsU0FBUyxlQUFlLGNBQWM7QUFBQSxNQUNuRCxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQUEsTUFDbkQsU0FBUyxTQUFTLGVBQWUsVUFBVTtBQUFBLE1BQzNDLFlBQVksU0FBUyxlQUFlLHFCQUFxQjtBQUFBLE1BQ3pELFVBQVUsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLE1BQ3JELFdBQVcsU0FBUyxlQUFlLGFBQWE7QUFBQSxNQUNoRCxXQUFXLFNBQVMsZUFBZSxhQUFhO0FBQUEsTUFDaEQsV0FBVyxTQUFTLGVBQWUsYUFBYTtBQUFBLE1BQ2hELFlBQVksU0FBUyxlQUFlLGNBQWM7QUFBQSxNQUNsRCxjQUFjLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxNQUN0RCxhQUFhLFNBQVMsZUFBZSxlQUFlO0FBQUEsTUFDcEQsU0FBUyxTQUFTLGVBQWUsVUFBVTtBQUFBLE1BQzNDLGFBQWEsU0FBUyxlQUFlLGVBQWU7QUFBQSxNQUNwRCxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQUEsTUFDbkQsY0FBYyxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsTUFDdEQsaUJBQWlCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxNQUMzRCxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQUEsTUFDckQsZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsTUFDdkQsZUFBZSxTQUFTLGVBQWUsaUJBQWlCO0FBQUEsTUFDeEQsa0JBQWtCLFNBQVMsZUFBZSxvQkFBb0I7QUFBQSxNQUM5RCxtQkFBbUIsU0FBUyxlQUFlLHFCQUFxQjtBQUFBLE1BQ2hFLGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLE1BQ3ZELGNBQWMsU0FBUyxlQUFlLGVBQWU7QUFBQSxNQUNyRCxZQUFZLFNBQVMsZUFBZSxhQUFhO0FBQUEsTUFDakQsVUFBVSxTQUFTLGVBQWUsV0FBVztBQUFBLE1BQzdDLFVBQVUsU0FBUyxlQUFlLFdBQVc7QUFBQSxNQUM3QyxTQUFTLFNBQVMsZUFBZSxVQUFVO0FBQUEsTUFDM0MsT0FBTyxTQUFTLGVBQWUsUUFBUTtBQUFBLE1BQ3ZDLE9BQU8sU0FBUyxlQUFlLFFBQVE7QUFBQSxNQUN2QyxNQUFNLFNBQVMsZUFBZSxPQUFPO0FBQUEsTUFDckMsaUJBQWlCLFNBQVMsZUFBZSxtQkFBbUI7QUFBQSxNQUM1RCxnQkFBZ0IsU0FBUyxlQUFlLGtCQUFrQjtBQUFBLE1BQzFELGNBQWMsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLE1BQ3RELFdBQVcsU0FBUyxlQUFlLGlCQUFpQjtBQUFBLE1BQ3BELGFBQWEsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLE1BQ3hELFVBQVUsU0FBUyxlQUFlLFdBQVc7QUFBQSxNQUM3QyxVQUFVLFNBQVMsZUFBZSxXQUFXO0FBQUEsTUFDN0MsWUFBWSxTQUFTLGVBQWUsYUFBYTtBQUFBLE1BQ2pELE9BQU8sU0FBUyxlQUFlLFFBQVE7QUFBQSxNQUN2QyxRQUFRLFNBQVMsZUFBZSxTQUFTO0FBQUEsTUFDekMsV0FBVyxTQUFTLGVBQWUsWUFBWTtBQUFBLE1BQy9DLFVBQVUsU0FBUyxlQUFlLFdBQVc7QUFBQSxNQUM3QyxrQkFBa0IsU0FBUyxlQUFlLG9CQUFvQjtBQUFBLE1BQzlELGdCQUFnQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsTUFDMUQsY0FBYyxTQUFTLGVBQWUsZUFBZTtBQUFBLE1BQ3JELGNBQWMsU0FBUyxlQUFlLGVBQWU7QUFBQSxNQUNyRCxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQUEsTUFDckQsYUFBYSxTQUFTLGVBQWUsY0FBYztBQUFBLE1BQ25ELGFBQWEsU0FBUyxlQUFlLGNBQWM7QUFBQSxNQUNuRCxpQkFBaUIsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLE1BQzVELGNBQWMsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLE1BQ3RELG9CQUFvQixTQUFTLGVBQWUsc0JBQXNCO0FBQUEsTUFDbEUsZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsTUFDdkQsY0FBYyxTQUFTLGVBQWUsZUFBZTtBQUFBLE1BQ3JELGNBQWMsU0FBUyxlQUFlLGVBQWU7QUFBQSxNQUNyRCxZQUFZLFNBQVMsZUFBZSxjQUFjO0FBQUEsTUFDbEQsVUFBVSxTQUFTLGVBQWUsV0FBVztBQUFBLE1BQzdDLFNBQVMsU0FBUyxlQUFlLFVBQVU7QUFBQSxNQUMzQyxRQUFRLFNBQVMsZUFBZSxTQUFTO0FBQUEsTUFDekMsWUFBWSxTQUFTLGVBQWUsY0FBYztBQUFBLE1BQ2xELFlBQVksU0FBUyxlQUFlLGNBQWM7QUFBQSxNQUNsRCxZQUFZLFNBQVMsZUFBZSxjQUFjO0FBQUEsTUFDbEQsa0JBQWtCLFNBQVMsZUFBZSxtQkFBbUI7QUFBQSxNQUM3RCxrQkFBa0IsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLE1BQzdELGdCQUFnQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsTUFDekQsZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsTUFDdkQsZ0JBQWdCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxNQUN6RCxxQkFBcUIsU0FBUyxlQUFlLHVCQUF1QjtBQUFBLE1BQ3BFLHVCQUF1QixTQUFTLGVBQWUseUJBQXlCO0FBQUEsTUFDeEUsaUJBQWlCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxNQUMzRCxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQUEsTUFDckQsa0JBQWtCLFNBQVMsZUFBZSxvQkFBb0I7QUFBQSxJQUNoRTtBQUFBLElBRUEsY0FBYztBQUNaLFdBQUssUUFBUSxJQUFJLGdCQUFnQjtBQUNqQyxXQUFLLGNBQWMsWUFBWSxLQUFLLFlBQVksS0FBSyxRQUFRLEtBQUssV0FBVztBQUU3RSxXQUFLLFVBQVUsSUFBSSxjQUFjLEtBQUssR0FBRyxRQUFRO0FBQUEsUUFDL0MsbUJBQW1CLENBQUMsT0FBTyxLQUFLLGdCQUFnQixFQUFFO0FBQUEsUUFDbEQsZUFBZSxNQUFNLEtBQUs7QUFBQSxRQUMxQixXQUFXLE1BQU0sS0FBSztBQUFBLFFBQ3RCLGdCQUFnQixNQUFNLEtBQUs7QUFBQSxRQUMzQixlQUFlLE1BQU0sS0FBSztBQUFBLFFBQzFCLGdCQUFnQixPQUFPO0FBQUEsVUFDckIsU0FBUyxLQUFLO0FBQUEsVUFDZCxRQUFRLEtBQUs7QUFBQSxRQUNmO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxPQUFPO0FBQ1osV0FBSyxPQUFPO0FBQ1osV0FBSyxxQkFBcUI7QUFFMUIsYUFBTyxpQkFBaUIsVUFBVSxNQUFNO0FBQ3RDLGFBQUssUUFBUSxPQUFPO0FBQ3BCLFlBQUksS0FBSyxlQUFnQixNQUFLLGtCQUFrQjtBQUFBLE1BQ2xELENBQUM7QUFFRCxXQUFLLFdBQVcsWUFBWSxJQUFJO0FBQ2hDLFdBQUssUUFBUSxzQkFBc0IsQ0FBQyxNQUFNLEtBQUssS0FBSyxDQUFDLENBQUM7QUFBQSxJQUN4RDtBQUFBLElBRVEsS0FBSyxLQUFtQjtBQUM5QixZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE9BQVEsTUFBTSxLQUFLLFlBQVksR0FBSSxDQUFDO0FBQ3ZFLFdBQUssV0FBVztBQUNoQixVQUFJLENBQUMsS0FBSyxRQUFRO0FBQ2hCLGFBQUssS0FBSyxFQUFFO0FBQUEsTUFDZDtBQUNBLFdBQUssUUFBUSxPQUFPO0FBQ3BCLFdBQUssUUFBUSxzQkFBc0IsQ0FBQyxNQUFNLEtBQUssS0FBSyxDQUFDLENBQUM7QUFBQSxJQUN4RDtBQUFBLElBRVEsS0FBSyxJQUFrQjtBQUM3QixXQUFLLFFBQVEsT0FBTyxFQUFFO0FBRXRCLFlBQU0sWUFBWSxLQUFLLFdBQVc7QUFBQSxRQUNoQyxDQUFDLE1BQU0sS0FBSyxLQUFLLEVBQUUsYUFBYSxJQUFJLEtBQUssRUFBRSxTQUFTLElBQUk7QUFBQSxNQUMxRDtBQUNBLFVBQUksV0FBVztBQUNiLGFBQUssd0JBQXdCLEtBQUs7QUFDbEMsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFNBQWU7QUFFckIsV0FBSyxHQUFHLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUMvQyxhQUFLLGFBQWE7QUFBQSxNQUNwQixDQUFDO0FBR0QsV0FBSyxHQUFHLFlBQVksaUJBQWlCLFNBQVMsTUFBTTtBQUNsRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLEdBQUcsZ0JBQWdCLFVBQVUsT0FBTyxRQUFRO0FBQUEsTUFDbkQsQ0FBQztBQUNELFdBQUssR0FBRyxpQkFBaUIsaUJBQWlCLFNBQVMsTUFBTTtBQUN2RCxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLEdBQUcsZ0JBQWdCLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDaEQsQ0FBQztBQUNELFdBQUssR0FBRyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDbEQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxjQUFjLENBQUM7QUFBQSxNQUN0QixDQUFDO0FBQ0QsV0FBSyxHQUFHLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUM5QyxjQUFNLFFBQVEsS0FBSyxNQUFNLFdBQVc7QUFDcEMsYUFBSyxHQUFHLFFBQVEsY0FBYyxRQUFRLGVBQWU7QUFBQSxNQUN2RCxDQUFDO0FBR0QsV0FBSyxHQUFHLFVBQVUsaUJBQWlCLFNBQVMsTUFBTTtBQUNoRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLGNBQWMsTUFBTTtBQUFBLE1BQzNCLENBQUM7QUFDRCxXQUFLLEdBQUcsVUFBVSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2hELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssY0FBYyxNQUFNO0FBQUEsTUFDM0IsQ0FBQztBQUdELFdBQUssR0FBRyxVQUFVLGlCQUFpQixTQUFTLE1BQU07QUFDaEQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxRQUFRLE9BQU8sR0FBRztBQUFBLE1BQ3pCLENBQUM7QUFDRCxXQUFLLEdBQUcsV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssUUFBUSxPQUFPLElBQUk7QUFBQSxNQUMxQixDQUFDO0FBQ0QsV0FBSyxHQUFHLGFBQWEsaUJBQWlCLFNBQVMsTUFBTTtBQUNuRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLFFBQVEsVUFBVTtBQUFBLE1BQ3pCLENBQUM7QUFHRCxXQUFLLEdBQUcsaUJBQWlCLGlCQUFpQixTQUFTLE1BQU07QUFDdkQsYUFBSyxpQkFBaUI7QUFBQSxNQUN4QixDQUFDO0FBQ0QsV0FBSyxHQUFHLGtCQUFrQixpQkFBaUIsU0FBUyxNQUFNO0FBQ3hELGFBQUsscUJBQXFCO0FBQUEsTUFDNUIsQ0FBQztBQUdELFdBQUssR0FBRyxjQUFjLGlCQUFpQixTQUFTLE1BQU07QUFDcEQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSztBQUFBLFVBQ0gsY0FBYyxRQUFRLE9BQU87QUFBQSxVQUM3QixjQUFjLFFBQVEsT0FBTztBQUFBLFVBQzdCLGNBQWMsUUFBUSxPQUFPO0FBQUEsUUFDL0I7QUFDQSxhQUFLLGlCQUFpQixXQUFXO0FBQUEsTUFDbkMsQ0FBQztBQUNELFdBQUssR0FBRyxhQUFhLGlCQUFpQixTQUFTLE1BQU07QUFDbkQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSztBQUFBLFVBQ0gsY0FBYyxVQUFVLE9BQU87QUFBQSxVQUMvQixjQUFjLFVBQVUsT0FBTztBQUFBLFVBQy9CLGNBQWMsVUFBVSxPQUFPO0FBQUEsUUFDakM7QUFDQSxhQUFLLGlCQUFpQixhQUFhO0FBQUEsTUFDckMsQ0FBQztBQUNELFdBQUssR0FBRyxXQUFXLGlCQUFpQixTQUFTLE1BQU07QUFDakQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSztBQUFBLFVBQ0gsY0FBYyxLQUFLLE9BQU87QUFBQSxVQUMxQixjQUFjLEtBQUssT0FBTztBQUFBLFVBQzFCLGNBQWMsS0FBSyxPQUFPO0FBQUEsUUFDNUI7QUFDQSxhQUFLLGlCQUFpQixtQkFBbUI7QUFBQSxNQUMzQyxDQUFDO0FBR0QsWUFBTSxnQkFBZ0IsQ0FBQyxXQUE4QjtBQUNuRCxhQUFLLE1BQU0sZUFBZTtBQUMxQixhQUFLLE9BQU8sU0FBUyxXQUFXLEtBQUssR0FBRyxTQUFTLEtBQUs7QUFDdEQsYUFBSyxPQUFPLFNBQVMsV0FBVyxLQUFLLEdBQUcsU0FBUyxLQUFLO0FBQ3RELGFBQUssT0FBTyxJQUFJLFdBQVcsS0FBSyxHQUFHLFFBQVEsS0FBSztBQUVoRCxZQUFJLFdBQVcsUUFBUSxLQUFLLE9BQU8sVUFBVSxLQUFLO0FBQ2hELGVBQUssaUJBQWlCLGFBQWE7QUFBQSxRQUNyQztBQUNBLFlBQUksV0FBVyxPQUFPLEtBQUssSUFBSSxLQUFLLE9BQU8sSUFBSSxDQUFHLEtBQUssTUFBTTtBQUMzRCxlQUFLLGlCQUFpQixtQkFBbUI7QUFBQSxRQUMzQztBQUNBLFlBQUksS0FBSyxPQUFPLFVBQVUsUUFBUSxLQUFLLE9BQU8sVUFBVSxLQUFLO0FBQzNELGVBQUssZ0JBQWdCO0FBQUEsUUFDdkI7QUFFQSxhQUFLLHdCQUF3QixJQUFJO0FBQ2pDLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFFQSxXQUFLLEdBQUcsU0FBUyxpQkFBaUIsU0FBUyxNQUFNLGNBQWMsSUFBSSxDQUFDO0FBQ3BFLFdBQUssR0FBRyxTQUFTLGlCQUFpQixTQUFTLE1BQU0sY0FBYyxJQUFJLENBQUM7QUFDcEUsV0FBSyxHQUFHLFFBQVEsaUJBQWlCLFNBQVMsTUFBTSxjQUFjLEdBQUcsQ0FBQztBQUdsRSxXQUFLLEdBQUcsZ0JBQWdCLGlCQUFpQixVQUFVLE1BQU07QUFDdkQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxtQkFBbUIsS0FBSyxHQUFHLGdCQUFnQjtBQUFBLE1BQ2xELENBQUM7QUFDRCxXQUFLLEdBQUcsZUFBZSxpQkFBaUIsVUFBVSxNQUFNO0FBQ3RELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssa0JBQWtCLEtBQUssR0FBRyxlQUFlO0FBQUEsTUFDaEQsQ0FBQztBQUdELFdBQUssR0FBRyxpQkFBaUIsaUJBQWlCLFNBQVMsTUFBTTtBQUN2RCxZQUFJLEtBQUssZUFBZSxLQUFNO0FBQzlCLGNBQU0sS0FBSyxLQUFLLFdBQVcsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEtBQUssVUFBVTtBQUMvRCxZQUFJLENBQUMsTUFBTSxHQUFHLFdBQVk7QUFDMUIsV0FBRyxhQUFhO0FBQ2hCLGFBQUssTUFBTSxjQUFjO0FBQ3pCLGFBQUssaUJBQWlCLGFBQWE7QUFDbkMsYUFBSyx3QkFBd0IsSUFBSTtBQUNqQyxhQUFLLE9BQU87QUFBQSxNQUNkLENBQUM7QUFFRCxXQUFLLEdBQUcsZUFBZSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3JELFlBQUksS0FBSyxlQUFlLEtBQU07QUFDOUIsY0FBTSxLQUFLLEtBQUssV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxVQUFVO0FBQy9ELFlBQUksQ0FBQyxHQUFJO0FBQ1QsV0FBRyxXQUFXLENBQUMsR0FBRztBQUNsQixhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLGlCQUFpQixhQUFhO0FBQ25DLGFBQUssd0JBQXdCLElBQUk7QUFDakMsYUFBSyxPQUFPO0FBQUEsTUFDZCxDQUFDO0FBR0QsWUFBTSxZQUFZLE1BQU0sS0FBSyxHQUFHLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDbkUsV0FBSyxHQUFHLGdCQUFnQixpQkFBaUIsU0FBUyxNQUFNO0FBQ3RELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGtCQUFVO0FBQUEsTUFDWixDQUFDO0FBQ0QsV0FBSyxHQUFHLGFBQWEsaUJBQWlCLFNBQVMsTUFBTTtBQUNuRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixrQkFBVTtBQUFBLE1BQ1osQ0FBQztBQUNELFdBQUssR0FBRyxtQkFBbUIsaUJBQWlCLFNBQVMsTUFBTTtBQUN6RCxhQUFLLE1BQU0sVUFBVTtBQUNyQixrQkFBVTtBQUNWLGFBQUssR0FBRyxnQkFBZ0IsVUFBVSxPQUFPLFFBQVE7QUFBQSxNQUNuRCxDQUFDO0FBR0QsV0FBSyxHQUFHLFdBQVcsaUJBQWlCLFNBQVMsTUFBTTtBQUNqRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixZQUFJLEtBQUssZUFBZSxHQUFHO0FBQ3pCLGVBQUs7QUFDTCxlQUFLLG1CQUFtQjtBQUFBLFFBQzFCO0FBQUEsTUFDRixDQUFDO0FBQ0QsV0FBSyxHQUFHLFdBQVcsaUJBQWlCLFNBQVMsTUFBTTtBQUNqRCxhQUFLLE1BQU0sVUFBVTtBQUNyQixZQUFJLEtBQUssZUFBZSxlQUFlLFNBQVMsR0FBRztBQUNqRCxlQUFLO0FBQ0wsZUFBSyxtQkFBbUI7QUFBQSxRQUMxQixPQUFPO0FBQ0wsZUFBSyxZQUFZO0FBQUEsUUFDbkI7QUFBQSxNQUNGLENBQUM7QUFDRCxXQUFLLEdBQUcsV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssWUFBWTtBQUFBLE1BQ25CLENBQUM7QUFHRCxhQUFPLGlCQUFpQixXQUFXLENBQUMsT0FBTztBQUN6QyxZQUFJLEdBQUcsUUFBUSxVQUFVO0FBQ3ZCLGNBQUksQ0FBQyxLQUFLLEdBQUcsZ0JBQWdCLFVBQVUsU0FBUyxRQUFRLEdBQUc7QUFDekQsaUJBQUssR0FBRyxnQkFBZ0IsVUFBVSxJQUFJLFFBQVE7QUFBQSxVQUNoRCxXQUFXLEtBQUssZ0JBQWdCO0FBQzlCLGlCQUFLLFlBQVk7QUFBQSxVQUNuQjtBQUNBO0FBQUEsUUFDRjtBQUVBLFlBQUksS0FBSyxXQUFXLFlBQVksR0FBRyxRQUFRLFdBQVcsR0FBRyxRQUFRLE1BQU07QUFDckUsYUFBRyxlQUFlO0FBQ2xCLGVBQUssYUFBYTtBQUNsQjtBQUFBLFFBQ0Y7QUFFQSxZQUFJLEtBQUssV0FBVyxVQUFXO0FBRS9CLFlBQUksR0FBRyxRQUFRLGdCQUFnQixHQUFHLFFBQVEsT0FBTyxHQUFHLFFBQVEsS0FBSztBQUMvRCxhQUFHLGVBQWU7QUFDbEIsZUFBSyxNQUFNLGVBQWU7QUFDMUIsZUFBSyxVQUFVLEtBQUssT0FBTyxRQUFRLEtBQUssT0FBTyxTQUFTLElBQUk7QUFBQSxRQUM5RCxXQUFXLEdBQUcsUUFBUSxlQUFlLEdBQUcsUUFBUSxPQUFPLEdBQUcsUUFBUSxLQUFLO0FBQ3JFLGFBQUcsZUFBZTtBQUNsQixlQUFLLE1BQU0sZUFBZTtBQUMxQixlQUFLLFVBQVUsS0FBSyxPQUFPLFFBQVEsS0FBSyxPQUFPLFNBQVMsSUFBSTtBQUFBLFFBQzlELFdBQVcsR0FBRyxRQUFRLGFBQWEsR0FBRyxRQUFRLE9BQU8sR0FBRyxRQUFRLEtBQUs7QUFDbkUsYUFBRyxlQUFlO0FBQ2xCLGVBQUssTUFBTSxlQUFlO0FBQzFCLGVBQUssVUFBVSxLQUFLLE9BQU8sU0FBUyxNQUFNLEtBQUssT0FBTyxNQUFNO0FBQUEsUUFDOUQsV0FBVyxHQUFHLFFBQVEsZUFBZSxHQUFHLFFBQVEsT0FBTyxHQUFHLFFBQVEsS0FBSztBQUNyRSxhQUFHLGVBQWU7QUFDbEIsZUFBSyxNQUFNLGVBQWU7QUFDMUIsZUFBSyxVQUFVLEtBQUssT0FBTyxTQUFTLE1BQU0sS0FBSyxPQUFPLE1BQU07QUFBQSxRQUM5RCxXQUFXLEdBQUcsUUFBUSxPQUFPLEdBQUcsUUFBUSxTQUFTO0FBQy9DLGNBQUksU0FBUyxpQkFBaUIsU0FBUyxjQUFjLFlBQVksU0FBVTtBQUMzRSxhQUFHLGVBQWU7QUFDbEIsZ0JBQU0sU0FBUyxLQUFLLGVBQWUsT0FBTyxLQUFNLEtBQUssYUFBYSxLQUFNO0FBQ3hFLGVBQUssZ0JBQWdCLE1BQU07QUFBQSxRQUM3QjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGVBQXFCO0FBQzFCLFdBQUssU0FBUztBQUNkLGVBQVMsZUFBZSxLQUFLLEdBQUcsVUFBVSxPQUFPLFVBQVU7QUFDM0QsV0FBSyxHQUFHLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDM0MsV0FBSyxLQUFLLE1BQU0sa0JBQWtCO0FBQ2xDLFdBQUssTUFBTSxVQUFVO0FBQ3JCLFdBQUssUUFBUSxPQUFPO0FBRXBCLFdBQUssY0FBYyxDQUFDO0FBQ3BCLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVPLGNBQWMsV0FBeUI7QUFDNUMsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssR0FBRyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQy9DLFdBQUssbUJBQW1CO0FBQUEsSUFDMUI7QUFBQSxJQUVPLGNBQW9CO0FBQ3pCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssR0FBRyxjQUFjLFVBQVUsSUFBSSxRQUFRO0FBQzVDLFdBQUssaUJBQWlCLFVBQVU7QUFBQSxJQUNsQztBQUFBLElBRVEscUJBQTJCO0FBQ2pDLFlBQU0sT0FBTyxlQUFlLEtBQUssWUFBWTtBQUM3QyxXQUFLLEdBQUcsV0FBVyxjQUFjLFFBQVEsS0FBSyxlQUFlLENBQUMsT0FBTyxlQUFlLE1BQU07QUFDMUYsV0FBSyxHQUFHLFNBQVMsY0FBYyxLQUFLO0FBQ3BDLFdBQUssR0FBRyxRQUFRLGNBQWMsS0FBSztBQUNuQyxXQUFLLEdBQUcsT0FBTyxjQUFjLEtBQUs7QUFDbEMsV0FBSyxHQUFHLFdBQVcsV0FBVyxLQUFLLGlCQUFpQjtBQUNwRCxXQUFLLEdBQUcsV0FBVyxjQUNqQixLQUFLLGlCQUFpQixlQUFlLFNBQVMsSUFBSSxxQkFBcUI7QUFFekUsV0FBSyxrQkFBa0I7QUFBQSxJQUN6QjtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFlBQU0sT0FBTyxlQUFlLEtBQUssWUFBWTtBQUM3QyxZQUFNLFNBQVMsU0FBUyxjQUFjLEtBQUssY0FBYztBQUN6RCxZQUFNLFFBQVEsU0FBUyxlQUFlLGVBQWU7QUFDckQsVUFBSSxDQUFDLFVBQVUsQ0FBQyxNQUFPO0FBR3ZCLGFBQU8sZUFBZSxFQUFFLFVBQVUsUUFBUSxPQUFPLFVBQVUsQ0FBQztBQUU1RCxZQUFNLElBQUksT0FBTyxzQkFBc0I7QUFDdkMsWUFBTSxNQUFNO0FBQ1osWUFBTSxLQUFLLEtBQUssSUFBSSxHQUFHLEVBQUUsT0FBTyxHQUFHO0FBQ25DLFlBQU0sS0FBSyxLQUFLLElBQUksR0FBRyxFQUFFLE1BQU0sR0FBRztBQUNsQyxZQUFNLEtBQUssS0FBSyxJQUFJLE9BQU8sYUFBYSxLQUFLLEdBQUcsRUFBRSxRQUFRLE1BQU0sQ0FBQztBQUNqRSxZQUFNLEtBQUssS0FBSyxJQUFJLE9BQU8sY0FBYyxLQUFLLEdBQUcsRUFBRSxTQUFTLE1BQU0sQ0FBQztBQUVuRSxXQUFLLEdBQUcsYUFBYSxNQUFNLE9BQU8sR0FBRyxFQUFFO0FBQ3ZDLFdBQUssR0FBRyxhQUFhLE1BQU0sTUFBTSxHQUFHLEVBQUU7QUFDdEMsV0FBSyxHQUFHLGFBQWEsTUFBTSxRQUFRLEdBQUcsRUFBRTtBQUN4QyxXQUFLLEdBQUcsYUFBYSxNQUFNLFNBQVMsR0FBRyxFQUFFO0FBSXpDLFlBQU0sT0FBTyxLQUFLLEdBQUc7QUFDckIsWUFBTSxLQUFLLE1BQU0sc0JBQXNCO0FBQ3ZDLFlBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxHQUFHLFFBQVEsRUFBRTtBQUN0QyxZQUFNLEtBQUssS0FBSyxnQkFBZ0I7QUFFaEMsWUFBTSxTQUFTLEdBQUcsTUFBTTtBQUN4QixZQUFNLFNBQVMsS0FBSyxJQUFJLFFBQVEsR0FBRyxTQUFTLEtBQUssRUFBRTtBQUNuRCxZQUFNLEtBQUssS0FBSyxJQUFJLEdBQUcsT0FBTyxJQUFJLEtBQUssSUFBSSxHQUFHLFFBQVEsS0FBSyxJQUFJLEdBQUcsT0FBTyxFQUFFLENBQUM7QUFDNUUsWUFBTSxLQUFLLEtBQUssSUFBSSxRQUFRLEtBQUssSUFBSSxRQUFRLEdBQUcsU0FBUyxLQUFLLEVBQUUsQ0FBQztBQUVqRSxXQUFLLE1BQU0sT0FBTyxHQUFHLEVBQUU7QUFDdkIsV0FBSyxNQUFNLE1BQU0sR0FBRyxFQUFFO0FBQUEsSUFDeEI7QUFBQSxJQUVPLGdCQUFnQixJQUF5QjtBQUM5QyxXQUFLLGFBQWE7QUFDbEIsVUFBSSxPQUFPLE1BQU07QUFDZixjQUFNLEtBQUssS0FBSyxXQUFXLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxFQUFFO0FBQ2xELFlBQUksSUFBSTtBQUNOLGFBQUcsWUFBWTtBQUNmLGdCQUFNLFFBQVEsT0FBTyxHQUFHLElBQUk7QUFDNUIsZUFBSyxNQUFNLFNBQVMsS0FBSztBQUN6QixjQUFJLEdBQUcsSUFBSSxLQUFLO0FBQ2QsaUJBQUssaUJBQWlCO0FBQUEsVUFDeEI7QUFDQSxjQUFJLEdBQUcsYUFBYyxDQUFDLEdBQUcsY0FBYyxHQUFHLGNBQWMsU0FBVTtBQUNoRSxpQkFBSyxpQkFBaUIsYUFBYTtBQUFBLFVBQ3JDLE9BQU87QUFDTCxpQkFBSyxpQkFBaUIsaUJBQWlCO0FBQUEsVUFDekM7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFdBQUssd0JBQXdCLElBQUk7QUFDakMsV0FBSyxPQUFPO0FBQ1osVUFBSSxPQUFPLE1BQU07QUFDZixpQkFBUyxlQUFlLGdCQUFnQixHQUFHLGVBQWUsRUFBRSxVQUFVLFVBQVUsT0FBTyxVQUFVLENBQUM7QUFBQSxNQUNwRztBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQVUsUUFBZ0IsUUFBZ0IsR0FBa0I7QUFDakUsV0FBSyxPQUFPLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssT0FBTyxPQUFPLFFBQVEsQ0FBQyxDQUFDLENBQUMsQ0FBQztBQUN6RSxXQUFLLE9BQU8sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxPQUFPLE9BQU8sUUFBUSxDQUFDLENBQUMsQ0FBQyxDQUFDO0FBQ3pFLFVBQUksT0FBTyxNQUFNLFVBQVU7QUFDekIsYUFBSyxPQUFPLElBQUksS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE1BQU0sT0FBTyxFQUFFLFFBQVEsQ0FBQyxDQUFDLENBQUMsQ0FBQztBQUFBLE1BQ3JFO0FBQ0EsVUFBSSxLQUFLLE9BQU8sVUFBVSxPQUFPLEtBQUssT0FBTyxVQUFVLE1BQU07QUFDM0QsYUFBSyxnQkFBZ0I7QUFBQSxNQUN2QjtBQUNBLFdBQUssd0JBQXdCLElBQUk7QUFDakMsV0FBSyxPQUFPO0FBQUEsSUFDZDtBQUFBLElBRU8sbUJBQXlCO0FBQzlCLFVBQUksVUFBVTtBQUNkLGlCQUFXLE1BQU0sS0FBSyxZQUFZO0FBQ2hDLFlBQUksQ0FBQyxHQUFHLFlBQVk7QUFDbEIsYUFBRyxhQUFhO0FBQ2hCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFVBQVUsR0FBRztBQUNmLGFBQUssTUFBTSxjQUFjO0FBQ3pCLGFBQUssUUFBUSxpQkFBaUI7QUFDOUIsYUFBSyxpQkFBaUIsYUFBYTtBQUFBLE1BQ3JDLE9BQU87QUFDTCxhQUFLLE1BQU0sVUFBVTtBQUFBLE1BQ3ZCO0FBQ0EsV0FBSyx3QkFBd0IsSUFBSTtBQUNqQyxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxXQUFXLEtBQUssV0FBVyxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVM7QUFDMUQsWUFBTSxjQUFjLFNBQVMsTUFBTSxDQUFDLE1BQU0sRUFBRSxRQUFRO0FBQ3BELGlCQUFXLE1BQU0sVUFBVTtBQUN6QixXQUFHLFdBQVcsQ0FBQztBQUFBLE1BQ2pCO0FBQ0EsV0FBSyxNQUFNLFVBQVU7QUFDckIsV0FBSyxpQkFBaUIsYUFBYTtBQUNuQyxXQUFLLHdCQUF3QixJQUFJO0FBQ2pDLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVPLGNBQWMsTUFBeUI7QUFDNUMsV0FBSyxjQUFjO0FBQ25CLFVBQUksU0FBUyxRQUFRO0FBQ25CLGFBQUssaUJBQWlCLG1CQUFtQjtBQUFBLE1BQzNDO0FBQ0EsV0FBSyx3QkFBd0IsSUFBSTtBQUNqQyxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFUSxpQkFBaUIsSUFBcUI7QUFDNUMsVUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLGVBQWdCO0FBQ3RELFVBQUksS0FBSyxhQUFhLElBQUksRUFBRSxFQUFHO0FBQy9CLFdBQUssYUFBYSxJQUFJLEVBQUU7QUFFeEIsWUFBTSxJQUFJLFNBQVMsRUFBRTtBQUNyQixXQUFLLEdBQUcsYUFBYSxZQUFZLGlCQUFpQixFQUFFLE1BQU07QUFDMUQsV0FBSyxHQUFHLGFBQWEsY0FBYyxrQkFBYSxFQUFFLFNBQVMsWUFBWSxDQUFDO0FBQ3hFLFdBQUssR0FBRyxhQUFhLGNBQWMsRUFBRTtBQUNyQyxXQUFLLEdBQUcsWUFBWSxjQUFjLEVBQUU7QUFDcEMsV0FBSyxHQUFHLFlBQVksY0FBYyxpQkFBaUIsRUFBRSxTQUFTO0FBQzlELFdBQUssTUFBTSxVQUFVO0FBQUEsSUFDdkI7QUFBQSxJQUVRLHdCQUF3QixpQkFBZ0M7QUFDOUQsWUFBTSxJQUFJLFlBQVksS0FBSyxZQUFZLEtBQUssUUFBUSxLQUFLLFdBQVc7QUFDcEUsV0FBSyxjQUFjO0FBR25CLFlBQU0saUJBQWlCLEtBQUssV0FBVyxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsRUFBRTtBQUNsRSxXQUFLLFFBQ0gsS0FBSyxtQkFBbUIsTUFDeEIsRUFBRSxXQUFXLElBQ2IsRUFBRSxrQkFBa0IsSUFDcEIsaUJBQWlCO0FBRW5CLFVBQUksQ0FBQyxtQkFBbUIsS0FBSyxXQUFXLFVBQVc7QUFHbkQsVUFBSSxLQUFLLGlCQUFpQixLQUFLLEtBQUssaUJBQWlCLEtBQUssZ0JBQWdCO0FBQ3hFLGFBQUssY0FBYyxDQUFDO0FBQ3BCO0FBQUEsTUFDRjtBQUdBLFVBQ0UsS0FBSyxpQkFBaUIsS0FDdEIsS0FBSyxnQkFBZ0IsVUFDckIsRUFBRSxrQkFBa0IsS0FDcEIsRUFBRSxZQUFZLE1BQ2QsS0FBSyxPQUFPLFVBQVUsTUFDdEI7QUFDQSxhQUFLLGNBQWMsQ0FBQztBQUNwQjtBQUFBLE1BQ0Y7QUFHQSxVQUNFLEtBQUssaUJBQWlCLEtBQ3RCLEtBQUssZ0JBQWdCLFVBQ3JCLEVBQUUsWUFBWSxNQUNkLEtBQUssT0FBTyxJQUFJLE9BQ2hCO0FBQ0EsYUFBSyxjQUFjLENBQUM7QUFBQSxNQUN0QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQWMsT0FBcUI7QUFDekMsV0FBSyxtQkFBbUIsS0FBSyxJQUFJLEtBQUssa0JBQWtCLEtBQUs7QUFDN0QsV0FBSyxNQUFNLGNBQWM7QUFDekIsWUFBTSxNQUFNLFNBQVMsUUFBUSxDQUFDO0FBRTlCLFdBQUssR0FBRyxpQkFBaUIsY0FDdkIsVUFBVSxJQUFJLDZCQUE2QixTQUFTLEtBQUs7QUFDM0QsV0FBSyxHQUFHLGVBQWUsY0FBYyxJQUFJO0FBQ3pDLFdBQUssR0FBRyxjQUFjLGNBQWMsSUFBSTtBQUV4QyxXQUFLLEdBQUcsZUFBZSxZQUFZO0FBQUEsNkVBQ3NDLEtBQUssWUFBWSxRQUFRO0FBQUEsa0ZBQ3BCLEtBQUssWUFBWSxZQUFZLFFBQVEsQ0FBQyxDQUFDO0FBQUEsdUdBQ2xCLEtBQUssT0FBTyxPQUFPLFFBQVEsQ0FBQyxDQUFDLE1BQU0sS0FBSyxPQUFPLE9BQU8sUUFBUSxDQUFDLENBQUMsTUFBTSxLQUFLLE9BQU8sRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBO0FBR2pNLFVBQUksUUFBUSxHQUFHO0FBQ2IsYUFBSyxHQUFHLHNCQUFzQixVQUFVLElBQUksUUFBUTtBQUNwRCxhQUFLLEdBQUcsb0JBQW9CLGNBQzFCLFVBQVUsSUFBSSwrQ0FBMEM7QUFDMUQsYUFBSyxHQUFHLG9CQUFvQixVQUFVLE1BQU07QUFDMUMsZUFBSyxNQUFNLFVBQVU7QUFDckIsZUFBSyxHQUFHLGlCQUFpQixVQUFVLElBQUksUUFBUTtBQUMvQyxtQkFBUyxlQUFlLEtBQUssR0FBRyxVQUFVLE9BQU8sWUFBWTtBQUM3RCxlQUFLLGVBQWUsUUFBUTtBQUM1QixjQUFJLEtBQUssaUJBQWlCLEdBQUc7QUFDM0IsaUJBQUssY0FBYyxNQUFNO0FBQ3pCLGlCQUFLLGtCQUFrQjtBQUN2QixpQkFBSyxHQUFHLGVBQWUsVUFBVTtBQUFBLFVBQ25DO0FBQ0EsZUFBSyxRQUFRLE9BQU87QUFDcEIsZUFBSyxPQUFPO0FBQUEsUUFDZDtBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssU0FBUztBQUNkLGFBQUssR0FBRyxzQkFBc0IsVUFBVSxPQUFPLFFBQVE7QUFDdkQsYUFBSyxHQUFHLHNCQUFzQixjQUFjO0FBQzVDLGFBQUssR0FBRyxzQkFBc0IsVUFBVSxNQUFNO0FBQzVDLGVBQUssTUFBTSxVQUFVO0FBQ3JCLGVBQUssU0FBUztBQUNkLGVBQUssR0FBRyxpQkFBaUIsVUFBVSxJQUFJLFFBQVE7QUFDL0MsbUJBQVMsZUFBZSxLQUFLLEdBQUcsVUFBVSxPQUFPLFlBQVk7QUFDN0QsZUFBSyxRQUFRLE9BQU87QUFDcEIsZUFBSyxPQUFPO0FBQUEsUUFDZDtBQUNBLGFBQUssR0FBRyxvQkFBb0IsY0FBYztBQUMxQyxhQUFLLEdBQUcsb0JBQW9CLFVBQVUsTUFBTTtBQUMxQyxlQUFLLE1BQU0sVUFBVTtBQUNyQixlQUFLLGFBQWE7QUFBQSxRQUNwQjtBQUFBLE1BQ0Y7QUFFQSxlQUFTLGVBQWUsS0FBSyxHQUFHLFVBQVUsSUFBSSxZQUFZO0FBQzFELFdBQUssR0FBRyxpQkFBaUIsVUFBVSxPQUFPLFFBQVE7QUFDbEQsV0FBSyxPQUFPO0FBQUEsSUFDZDtBQUFBLElBRVEsZUFBcUI7QUFDM0IsV0FBSyxhQUFhLHVCQUF1QjtBQUN6QyxXQUFLLFNBQVMsRUFBRSxHQUFHLGNBQWMsUUFBUSxPQUFPO0FBQ2hELFdBQUssY0FBYztBQUNuQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssU0FBUztBQUNkLFdBQUssR0FBRyxpQkFBaUIsVUFBVSxJQUFJLFFBQVE7QUFDL0MsZUFBUyxlQUFlLEtBQUssR0FBRyxVQUFVLE9BQU8sWUFBWTtBQUM3RCxXQUFLLFFBQVEsT0FBTztBQUNwQixXQUFLLFFBQVEsVUFBVTtBQUN2QixXQUFLLHdCQUF3QixLQUFLO0FBQ2xDLFdBQUssT0FBTztBQUFBLElBQ2Q7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixXQUFLLEdBQUcsYUFBYSxZQUFZO0FBQ2pDLGlCQUFXLFNBQVMsT0FBTyxPQUFPLFFBQVEsR0FBRztBQUMzQyxjQUFNLE1BQU0sU0FBUyxjQUFjLEtBQUs7QUFDeEMsWUFBSSxZQUFZLGlCQUFpQixNQUFNLE1BQU07QUFDN0MsWUFBSSxZQUFZO0FBQUEsY0FDUixNQUFNLElBQUk7QUFBQSw2QkFDSyxNQUFNLFFBQVE7QUFBQSxhQUM5QixNQUFNLFlBQVk7QUFBQSw0RUFDNkMsTUFBTSxTQUFTO0FBQUE7QUFFckYsYUFBSyxHQUFHLGFBQWEsWUFBWSxHQUFHO0FBQUEsTUFDdEM7QUFBQSxJQUNGO0FBQUEsSUFFUSxTQUFlO0FBQ3JCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxhQUFhLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxlQUFlLENBQUMsQ0FBQztBQUc5RCxXQUFLLEdBQUcsV0FBVyxjQUFjLFNBQVMsS0FBSyxZQUFZO0FBQzNELFdBQUssR0FBRyxTQUFTLGNBQWMsV0FBVztBQUcxQyxXQUFLLEdBQUcsVUFBVSxZQUFZLFVBQVUsS0FBSyxnQkFBZ0IsU0FBUyxXQUFXLEVBQUU7QUFDbkYsV0FBSyxHQUFHLFVBQVUsWUFBWSxVQUFVLEtBQUssZ0JBQWdCLFNBQVMsZ0JBQWdCLEVBQUU7QUFHeEYsV0FBSyxHQUFHLFlBQVksY0FBYyxPQUFPLEVBQUUsUUFBUTtBQUNuRCxXQUFLLEdBQUcsUUFBUSxjQUFjLEVBQUUsWUFBWSxRQUFRLENBQUM7QUFDckQsWUFBTSxPQUFPLEVBQUUscUJBQXFCLElBQUksTUFBTTtBQUM5QyxXQUFLLEdBQUcsWUFBWSxjQUFjLEdBQUcsSUFBSSxHQUFHLEVBQUUsa0JBQWtCLFFBQVEsQ0FBQyxDQUFDO0FBQzFFLFdBQUssR0FBRyxZQUFZLGNBQWMsRUFBRTtBQUNwQyxXQUFLLEdBQUcsWUFBWSxZQUFZLGdCQUFnQixFQUFFLE9BQU87QUFDekQsV0FBSyxHQUFHLGFBQWEsTUFBTSxRQUFRLEdBQUcsRUFBRSxRQUFRO0FBRWhELFlBQU0sT0FBTyxzQkFBc0IsS0FBSyxNQUFNO0FBQzlDLFdBQUssR0FBRyxnQkFBZ0IsWUFBWSxvQkFBb0IsS0FBSyxJQUFJO0FBQ2pFLFdBQUssR0FBRyxhQUFhLGNBQWMsS0FBSztBQUN4QyxXQUFLLEdBQUcsY0FBYyxjQUFjLEtBQUs7QUFHekMsWUFBTSxRQUFRLEtBQUssV0FBVyxPQUFPLENBQUMsTUFBTSxDQUFDLEVBQUUsVUFBVSxFQUFFO0FBQzNELFVBQUksUUFBUSxHQUFHO0FBQ2IsYUFBSyxHQUFHLGNBQWMsY0FBYyxHQUFHLEtBQUs7QUFDNUMsYUFBSyxHQUFHLGNBQWMsWUFBWTtBQUNsQyxhQUFLLEdBQUcsaUJBQWlCLGNBQWMsbUJBQW1CLEtBQUs7QUFDL0QsYUFBSyxHQUFHLGlCQUFpQixXQUFXO0FBQUEsTUFDdEMsT0FBTztBQUNMLGFBQUssR0FBRyxjQUFjLGNBQWM7QUFDcEMsYUFBSyxHQUFHLGNBQWMsWUFBWTtBQUNsQyxhQUFLLEdBQUcsaUJBQWlCLGNBQWM7QUFDdkMsYUFBSyxHQUFHLGlCQUFpQixXQUFXO0FBQUEsTUFDdEM7QUFFQSxZQUFNLFdBQVcsS0FBSyxXQUFXLE9BQU8sQ0FBQyxNQUFNLEVBQUUsU0FBUztBQUMxRCxZQUFNLFdBQVcsU0FBUyxPQUFPLENBQUMsTUFBTSxFQUFFLFFBQVEsRUFBRTtBQUNwRCxXQUFLLEdBQUcsa0JBQWtCLGNBQ3hCLGFBQWEsU0FBUyxTQUNsQixxQkFDQSxrQkFBa0IsU0FBUyxTQUFTLFFBQVE7QUFHbEQsV0FBSyxHQUFHLFNBQVMsUUFBUSxLQUFLLE9BQU8sT0FBTyxRQUFRLENBQUM7QUFDckQsV0FBSyxHQUFHLFNBQVMsUUFBUSxLQUFLLE9BQU8sT0FBTyxRQUFRLENBQUM7QUFDckQsV0FBSyxHQUFHLFFBQVEsUUFBUSxLQUFLLE9BQU8sRUFBRSxRQUFRLENBQUM7QUFDL0MsV0FBSyxHQUFHLE1BQU0sY0FBYyxLQUFLLE9BQU8sT0FBTyxRQUFRLENBQUM7QUFDeEQsV0FBSyxHQUFHLE1BQU0sY0FBYyxLQUFLLE9BQU8sT0FBTyxRQUFRLENBQUM7QUFDeEQsV0FBSyxHQUFHLEtBQUssY0FBYyxLQUFLLE9BQU8sRUFBRSxRQUFRLENBQUM7QUFHbEQsWUFBTSxpQkFBaUIsS0FBSyxXQUFXLE9BQU8sQ0FBQyxNQUFNLEVBQUUsU0FBUyxFQUFFO0FBQ2xFLFdBQUssR0FBRyxhQUFhLGNBQWMsR0FBRyxjQUFjO0FBRXBELFlBQU0sTUFBTSxLQUFLLGVBQWUsT0FDNUIsS0FBSyxXQUFXLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxLQUFLLFVBQVUsS0FBSyxPQUN6RDtBQUVKLFVBQUksQ0FBQyxLQUFLO0FBQ1IsYUFBSyxHQUFHLFVBQVUsVUFBVSxPQUFPLFFBQVE7QUFDM0MsYUFBSyxHQUFHLFlBQVksVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUM1QyxPQUFPO0FBQ0wsYUFBSyxHQUFHLFVBQVUsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxHQUFHLFlBQVksVUFBVSxPQUFPLFFBQVE7QUFDN0MsY0FBTSxFQUFFLElBQUksTUFBTSxJQUFJLGdCQUFnQixLQUFLLEtBQUssV0FBVztBQUMzRCxhQUFLLEdBQUcsU0FBUyxjQUFjLElBQUk7QUFDbkMsYUFBSyxHQUFHLFNBQVMsY0FBYyxHQUFHLElBQUksVUFBVSxXQUFNLElBQUksU0FBUztBQUNuRSxhQUFLLEdBQUcsTUFBTSxjQUFjLElBQUksRUFBRSxRQUFRLENBQUM7QUFDM0MsYUFBSyxHQUFHLE9BQU8sY0FBYyxHQUFHLFFBQVEsQ0FBQztBQUN6QyxhQUFLLEdBQUcsVUFBVSxjQUFjLE9BQUksTUFBTSxRQUFRLENBQUMsQ0FBQztBQUNwRCxhQUFLLEdBQUcsU0FBUyxjQUFjLElBQUk7QUFFbkMsWUFBSSxJQUFJLFVBQVU7QUFDaEIsZUFBSyxHQUFHLFdBQVcsY0FBYztBQUNqQyxlQUFLLEdBQUcsV0FBVyxZQUFZO0FBQUEsUUFDakMsV0FBVyxJQUFJLFdBQVc7QUFDeEIsZUFBSyxHQUFHLFdBQVcsY0FBYztBQUNqQyxlQUFLLEdBQUcsV0FBVyxZQUFZO0FBQUEsUUFDakMsV0FBVyxDQUFDLElBQUksWUFBWTtBQUMxQixlQUFLLEdBQUcsV0FBVyxjQUFjLElBQUksY0FBYyxVQUFVLGVBQWU7QUFDNUUsZUFBSyxHQUFHLFdBQVcsWUFBWTtBQUFBLFFBQ2pDLE9BQU87QUFDTCxlQUFLLEdBQUcsV0FBVyxjQUFjO0FBQ2pDLGVBQUssR0FBRyxXQUFXLFlBQVk7QUFBQSxRQUNqQztBQUVBLGFBQUssR0FBRyxpQkFBaUIsV0FBVyxJQUFJO0FBQ3hDLGFBQUssR0FBRyxpQkFBaUIsY0FBYyxJQUFJLGFBQWEsc0JBQWlCO0FBQ3pFLGFBQUssR0FBRyxlQUFlLGNBQWMsSUFBSSxXQUFXLG1CQUFtQjtBQUFBLE1BQ3pFO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBaUM7QUFDdkMsWUFBTSxpQkFBaUIsS0FBSyxXQUFXLE9BQU8sQ0FBQyxNQUFNLEVBQUUsU0FBUyxFQUFFO0FBQ2xFLFlBQU0sa0JBQWtCLEtBQUssV0FBVyxPQUFPLENBQUMsTUFBTSxFQUFFLFVBQVUsRUFBRTtBQUNwRSxZQUFNLFFBQVEsQ0FBQyxtQkFBbUIsa0JBQWtCLHVCQUF1QixzQkFBc0I7QUFDakcsYUFBTztBQUFBLFFBQ0wsUUFBUSxLQUFLO0FBQUEsUUFDYixPQUFPLEtBQUs7QUFBQSxRQUNaLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxVQUNOLE1BQU0sTUFBTSxLQUFLLElBQUksR0FBRyxLQUFLLGdCQUFnQixDQUFDO0FBQUEsVUFDOUM7QUFBQSxVQUNBO0FBQUEsUUFDRjtBQUFBLFFBQ0EsY0FBYyxLQUFLO0FBQUEsUUFDbkIsa0JBQWtCLEtBQUs7QUFBQSxRQUN2QixhQUFhLEtBQUs7QUFBQSxRQUNsQixRQUFRLEVBQUUsR0FBRyxLQUFLLE9BQU87QUFBQSxRQUN6QixVQUFVLEtBQUssWUFBWTtBQUFBLFFBQzNCLGFBQWEsT0FBTyxLQUFLLFlBQVksWUFBWSxRQUFRLENBQUMsQ0FBQztBQUFBLFFBQzNELGdCQUFnQixLQUFLO0FBQUEsUUFDckIsY0FBYyxLQUFLO0FBQUEsUUFDbkIsWUFBWSxLQUFLO0FBQUEsTUFDbkI7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxNQUFNO0FBQ1osWUFBTSxTQUFxQjtBQUFBLFFBQ3pCLElBQUksUUFBUTtBQUNWLGlCQUFPLElBQUksWUFBWTtBQUFBLFFBQ3pCO0FBQUEsUUFDQSxJQUFJLFNBQWlCO0FBQ25CLGdCQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGdCQUFNLEtBQUssVUFBVTtBQUNyQixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZ0JBQUksS0FBSyxFQUFFO0FBQUEsVUFDYjtBQUNBLGNBQUksUUFBUSxPQUFPO0FBQUEsUUFDckI7QUFBQSxRQUNBLFFBQVE7QUFDTixjQUFJLFNBQVM7QUFBQSxRQUNmO0FBQUEsUUFDQSxTQUFTO0FBQ1AsY0FBSSxTQUFTO0FBQUEsUUFDZjtBQUFBLFFBQ0EsZUFBZTtBQUNiLGNBQUksYUFBYTtBQUFBLFFBQ25CO0FBQUEsUUFDQSxVQUFVLElBQVksSUFBWSxHQUFZO0FBQzVDLGNBQUksVUFBVSxJQUFJLElBQUksQ0FBQztBQUFBLFFBQ3pCO0FBQUEsUUFDQSxtQkFBbUI7QUFDakIsY0FBSSxpQkFBaUI7QUFBQSxRQUN2QjtBQUFBLFFBQ0EsZ0JBQWdCLElBQW1CO0FBQ2pDLGNBQUksZ0JBQWdCLEVBQUU7QUFBQSxRQUN4QjtBQUFBLFFBQ0EsY0FBYyxNQUFtQjtBQUMvQixjQUFJLGNBQWMsSUFBSTtBQUFBLFFBQ3hCO0FBQUEsUUFDQSxlQUFlO0FBQ2IsY0FBSSxZQUFZO0FBQUEsUUFDbEI7QUFBQSxRQUNBLGlCQUFpQjtBQUNmLGNBQUksY0FBYyxDQUFDO0FBQUEsUUFDckI7QUFBQSxNQUNGO0FBQ0EsYUFBTyxPQUFPO0FBQUEsSUFDaEI7QUFBQSxFQUNGO0FBRUEsaUJBQWUsT0FBc0I7QUFDbkMsUUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsUUFBSSx3QkFBd0I7QUFBQSxFQUM5QjtBQUVBLE1BQUksU0FBUyxlQUFlLFdBQVc7QUFDckMsYUFBUyxpQkFBaUIsb0JBQW9CLE1BQU0sS0FBSyxLQUFLLENBQUM7QUFBQSxFQUNqRSxPQUFPO0FBQ0wsU0FBSyxLQUFLO0FBQUEsRUFDWjsiLAogICJuYW1lcyI6IFtdCn0K
