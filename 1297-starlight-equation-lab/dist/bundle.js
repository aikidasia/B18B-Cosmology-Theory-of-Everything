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
  var LabAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "starlight_equation_lab_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load({
          bgm: "assets/audio/observatory_bgm.mp3",
          pickup: "assets/audio/sfx_pickup.wav",
          snap: "assets/audio/sfx_snap.wav",
          error: "assets/audio/sfx_error.wav",
          compute: "assets/audio/sfx_compute.wav",
          stamp: "assets/audio/sfx_stamp.wav",
          click: "assets/audio/sfx_click.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 900 });
      }
    }
    playSfx(key, rate = 1) {
      this.mgr.unlock();
      this.mgr.playSfx(key, { rate, jitter: 0.03 });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var labAudio = new LabAudio();

  // src/missions.ts
  var MISSIONS = [
    {
      id: "wien",
      index: 0,
      shortTitle: "1. Wien's Law",
      lawName: "Wien's Displacement Law",
      accentColor: "#38e0ff",
      targetName: "RIGEL (ORION)",
      plotTitle: "Blackbody Spectrum \u2014 Rigel",
      goalLabel: "Find: Surface Temp (T)",
      prompt: "Read the peak wavelength (highest point of the light curve) from Rigel's spectrum and drop the matching values into Wien's Law to find its surface temperature.",
      symbolicFormula: "T  =  b  /  \u03BB_max",
      formulaLayout: [
        { kind: "text", text: "T =" },
        {
          kind: "fraction",
          num: [{ kind: "slot", slotId: "slot_b" }],
          den: [{ kind: "slot", slotId: "slot_lambda_max" }]
        }
      ],
      slots: [
        {
          id: "slot_b",
          symbol: "b",
          placeholder: "Wien's Constant",
          expectedChipId: "wien_b",
          wrongTip: "Top slot (b) needs Wien's Constant (2.898 \xD7 10\u2076 nm\xB7K)\u2014the universal number that links wavelength to temperature!"
        },
        {
          id: "slot_lambda_max",
          symbol: "\u03BB_max",
          placeholder: "Peak Wavelength",
          expectedChipId: "wien_peak",
          wrongTip: "Bottom slot (\u03BB_max) needs the Peak Wavelength\u2014look at the tallest crest of the glowing curve on the plot (264 nm)!"
        }
      ],
      chips: [
        {
          id: "wien_peak",
          label: "Peak Crest (\u03BB_max)",
          valueText: "264 nm",
          numericValue: 264,
          unit: "nm",
          plotAnchor: { x: 0.27, y: 0.2 },
          plotHint: "Highest point on Rigel\u2019s spectrum curve (264 nm, ultraviolet-blue)"
        },
        {
          id: "wien_b",
          label: "Wien's Constant (b)",
          valueText: "2.898\xD710\u2076 nm\xB7K",
          numericValue: 2898e3,
          unit: "nm\xB7K",
          isConstant: true,
          plotHint: "Universal physics constant: 2,898,000 nm\xB7K"
        },
        {
          id: "wien_vis",
          label: "Green Midpoint",
          valueText: "550 nm",
          numericValue: 550,
          unit: "nm",
          plotAnchor: { x: 0.56, y: 0.52 },
          plotHint: "Middle of visible light (550 nm)\u2014not the peak of Rigel\u2019s curve"
        },
        {
          id: "wien_ir",
          label: "Infrared Tail",
          valueText: "920 nm",
          numericValue: 920,
          unit: "nm",
          plotAnchor: { x: 0.84, y: 0.78 },
          plotHint: "Faint infrared tail (920 nm)\u2014much dimmer than the peak"
        }
      ],
      resultValueText: "10,977 K  (\u2248 11,000 K)",
      resultMathSteps: "T = 2,898,000 nm\xB7K \xF7 264 nm = 10,977 K",
      resultInsight: "Hotter stars shine bluer! At ~11,000 Kelvin, blue-white supergiant Rigel is nearly twice as hot as our Sun (5,778 K).",
      stampName: "Thermal Prism Stamp",
      stampPath: "assets/badges/stamp_wien.png",
      conceptEyebrow: "MISSION 1 \u2022 STARLIGHT COLOR",
      conceptTitle: "Wien's Law: Measuring Temperature from Color",
      conceptBody: "You do not need a giant thermometer to measure a star! Every hot object glows brightest at a specific color (wavelength). Shorter, bluer wavelengths mean a hotter star; longer, redder wavelengths mean a cooler star.",
      glossary: [
        {
          term: "\u03BB_max (Peak Wavelength)",
          definition: "The exact wavelength (in nanometers) where a star shines brightest on its spectrum curve."
        },
        {
          term: "b (Wien's Constant)",
          definition: "A fixed law-of-nature number (2.898 \xD7 10\u2076 nm\xB7K) that turns peak wavelength into temperature."
        },
        {
          term: "T (Kelvin, K)",
          definition: "The scientific temperature scale starting at absolute zero. Our Sun\u2019s surface is 5,778 K."
        }
      ]
    },
    {
      id: "stefan",
      index: 1,
      shortTitle: "2. Stefan-Boltzmann",
      lawName: "Stefan-Boltzmann Law",
      accentColor: "#ffbe55",
      targetName: "SIRIUS A (CANIS MAJOR)",
      plotTitle: "Stellar Radius & Temperature Plot \u2014 Sirius A",
      goalLabel: "Find: Luminosity (L)",
      prompt: "Pull Sirius A's measured radius (R), surface temperature (T), and the Stefan-Boltzmann constant (\u03C3) into the equation frame to compute its total starlight power!",
      symbolicFormula: "L  =  4\u03C0 \xB7 R\xB2 \xB7 \u03C3 \xB7 T\u2074",
      formulaLayout: [
        { kind: "text", text: "L = 4\u03C0 \xB7" },
        { kind: "power", slotId: "slot_R", exponent: "2" },
        { kind: "text", text: "\xB7" },
        { kind: "slot", slotId: "slot_sigma" },
        { kind: "text", text: "\xB7" },
        { kind: "power", slotId: "slot_T", exponent: "4" }
      ],
      slots: [
        {
          id: "slot_R",
          symbol: "R",
          placeholder: "Star Radius",
          expectedChipId: "sb_radius",
          wrongTip: "Slot R needs the measured Radius of Sirius A (1.19 \xD7 10\u2079 m)\u2014check the glowing Sirius A marker on the plot!"
        },
        {
          id: "slot_sigma",
          symbol: "\u03C3",
          placeholder: "S-B Constant",
          expectedChipId: "sb_sigma",
          wrongTip: "Slot \u03C3 (sigma) needs the universal Stefan-Boltzmann constant (5.67 \xD7 10\u207B\u2078 W/m\xB2K\u2074)."
        },
        {
          id: "slot_T",
          symbol: "T",
          placeholder: "Surface Temp",
          expectedChipId: "sb_temp",
          wrongTip: "Slot T needs the Surface Temperature of Sirius A (9,940 K), not our Sun\u2019s temperature!"
        }
      ],
      chips: [
        {
          id: "sb_radius",
          label: "Sirius A Radius (R)",
          valueText: "1.19\xD710\u2079 m",
          numericValue: 119e7,
          unit: "m",
          plotAnchor: { x: 0.62, y: 0.32 },
          plotHint: "Sirius A is 1.71\xD7 wider than the Sun (1.19 \xD7 10\u2079 meters)"
        },
        {
          id: "sb_temp",
          label: "Sirius A Temp (T)",
          valueText: "9,940 K",
          numericValue: 9940,
          unit: "K",
          plotAnchor: { x: 0.62, y: 0.32 },
          plotHint: "Sirius A surface temperature measured from its spectrum: 9,940 K"
        },
        {
          id: "sb_sigma",
          label: "S-B Constant (\u03C3)",
          valueText: "5.67\xD710\u207B\u2078",
          numericValue: 567e-10,
          unit: "W/m\xB2K\u2074",
          isConstant: true,
          plotHint: "Stefan-Boltzmann universal constant (5.67 \xD7 10\u207B\u2078 W/m\xB2K\u2074)"
        },
        {
          id: "sb_sun_t",
          label: "Sun Temp (Ref)",
          valueText: "5,778 K",
          numericValue: 5778,
          unit: "K",
          plotAnchor: { x: 0.42, y: 0.56 },
          plotHint: "Reference value for our Sun (5,778 K)\u2014we are measuring Sirius A!"
        }
      ],
      resultValueText: "9.85 \xD7 10\xB2\u2077 W  (25.7 \xD7 Sun)",
      resultMathSteps: "L = 4\u03C0 \xD7 (1.19\xD710\u2079)\xB2 \xD7 (5.67\xD710\u207B\u2078) \xD7 (9,940)\u2074 = 9.85\xD710\xB2\u2077 W",
      resultInsight: "Because temperature is raised to the 4th power (T\u2074), a hotter star radiates vastly more energy! Sirius A outshines our Sun by more than 25 times.",
      stampName: "Radiant Flux Stamp",
      stampPath: "assets/badges/stamp_stefan.png",
      conceptEyebrow: "MISSION 2 \u2022 STELLAR POWER",
      conceptTitle: "Stefan-Boltzmann Law: Total Starlight Output",
      conceptBody: "A star\u2019s total brightness (Luminosity) depends on two things: how big its surface area is (4\u03C0R\xB2) and how fiercely hot each square meter glows (\u03C3T\u2074). Even a small boost in temperature multiplies energy output dramatically!",
      glossary: [
        {
          term: "L (Luminosity)",
          definition: "Total energy a star radiates into space every second, measured in Watts (W)."
        },
        {
          term: "R (Stellar Radius)",
          definition: "Distance from the star\u2019s center to its glowing surface, in meters."
        },
        {
          term: "\u03C3 (Sigma Constant)",
          definition: "Stefan-Boltzmann constant (5.67 \xD7 10\u207B\u2078 W/m\xB2K\u2074) linking temperature\u2074 to radiant flux."
        }
      ]
    },
    {
      id: "kepler",
      index: 2,
      shortTitle: "3. Kepler's 3rd Law",
      lawName: "Kepler's Third Law (Black Hole Mass)",
      accentColor: "#a78bfa",
      targetName: "SAGITTARIUS A* (MILKY WAY CORE)",
      plotTitle: "Star S2 Orbital Track \u2014 Sagittarius A*",
      goalLabel: "Find: Black Hole Mass (M)",
      prompt: "Track Star S2 whipping around the Milky Way's central black hole! Drag its semi-major axis (a) and orbital period (P) into Kepler's Third Law to weigh Sagittarius A*.",
      symbolicFormula: "M  =  a\xB3  /  P\xB2   (in Solar Masses)",
      formulaLayout: [
        { kind: "text", text: "M =" },
        {
          kind: "fraction",
          num: [{ kind: "power", slotId: "slot_a", exponent: "3" }],
          den: [{ kind: "power", slotId: "slot_P", exponent: "2" }]
        }
      ],
      slots: [
        {
          id: "slot_a",
          symbol: "a",
          placeholder: "Semi-Major Axis",
          expectedChipId: "kep_a",
          wrongTip: "Top slot (a) needs the Semi-Major Axis\u2014the average orbital radius of Star S2 (1,020 AU), not its closest approach!"
        },
        {
          id: "slot_P",
          symbol: "P",
          placeholder: "Orbital Period",
          expectedChipId: "kep_p",
          wrongTip: "Bottom slot (P) needs the Orbital Period\u2014how many years Star S2 takes to complete one full loop (16.05 yr)!"
        }
      ],
      chips: [
        {
          id: "kep_a",
          label: "Semi-Major Axis (a)",
          valueText: "1,020 AU",
          numericValue: 1020,
          unit: "AU",
          plotAnchor: { x: 0.55, y: 0.48 },
          plotHint: "Half the long diameter of Star S2\u2019s elliptical orbit: 1,020 AU"
        },
        {
          id: "kep_p",
          label: "Orbital Period (P)",
          valueText: "16.05 yr",
          numericValue: 16.05,
          unit: "yr",
          plotAnchor: { x: 0.25, y: 0.28 },
          plotHint: "Time for Star S2 to complete one full orbit around Sgr A*: 16.05 years"
        },
        {
          id: "kep_rmin",
          label: "Closest Pass (r_min)",
          valueText: "120 AU",
          numericValue: 120,
          unit: "AU",
          plotAnchor: { x: 0.72, y: 0.5 },
          plotHint: "Periapsis distance (120 AU)\u2014Kepler\u2019s law uses the average axis (a), not r_min"
        },
        {
          id: "kep_ecc",
          label: "Eccentricity (e)",
          valueText: "0.88",
          numericValue: 0.88,
          unit: "",
          plotHint: "Measures how stretched the oval is (0.88), not needed in M = a\xB3 / P\xB2"
        }
      ],
      resultValueText: "4.12 Million Solar Masses",
      resultMathSteps: "M = 1,020\xB3 \xF7 16.05\xB2 = 1,061,208,000 \xF7 257.6 = 4,119,556 M\u2609",
      resultInsight: "Astronomers won the 2020 Nobel Prize by tracking Star S2! Even though Sagittarius A* emits no starlight, its gravity reveals over 4 million Suns packed into a tiny region.",
      stampName: "Gravity Well Stamp",
      stampPath: "assets/badges/stamp_kepler.png",
      conceptEyebrow: "MISSION 3 \u2022 WEIGHING BLACK HOLES",
      conceptTitle: "Kepler's Third Law: Gravity Scales the Cosmos",
      conceptBody: "How do you weigh an invisible black hole? Watch a star orbiting it! The stronger the central gravity, the faster the star whips around. Measuring the orbit size (a in AU) and lap time (P in years) gives the mass directly in Solar Masses!",
      glossary: [
        {
          term: "a (Semi-Major Axis)",
          definition: "Average distance of an orbiting star from the center, measured in AU (Earth\u2013Sun distances)."
        },
        {
          term: "P (Orbital Period)",
          definition: "Total time (in Earth years) for one complete lap around the black hole or host star."
        },
        {
          term: "M\u2609 (Solar Mass)",
          definition: "One unit equals the entire mass of our Sun\u2014a handy cosmic weight scale!"
        }
      ]
    },
    {
      id: "doppler",
      index: 3,
      shortTitle: "4. Doppler Redshift",
      lawName: "Doppler Redshift & Recession Speed",
      accentColor: "#fb7185",
      targetName: "QUASAR 3C 273 (VIRGO)",
      plotTitle: "Spectral Line Shift \u2014 Quasar 3C 273",
      goalLabel: "Find: Speed (v)",
      prompt: "Compare the Lab Rest Hydrogen-\u03B1 line (\u03BB\u2080) with the redshifted line from Quasar 3C 273 (\u03BB_obs), then multiply by the speed of light (c) to clock how fast the quasar is receding!",
      symbolicFormula: "v  =  c  \xB7  (\u03BB_obs \u2212 \u03BB\u2080) / \u03BB\u2080",
      formulaLayout: [
        { kind: "text", text: "v =" },
        { kind: "slot", slotId: "slot_c" },
        { kind: "text", text: "\xB7" },
        {
          kind: "fraction",
          num: [
            { kind: "slot", slotId: "slot_lobs" },
            { kind: "text", text: "\u2212" },
            { kind: "slot", slotId: "slot_l0" }
          ],
          den: [{ kind: "text", text: "\u03BB\u2080 (656.3 nm)" }]
        }
      ],
      slots: [
        {
          id: "slot_c",
          symbol: "c",
          placeholder: "Speed of Light",
          expectedChipId: "dop_c",
          wrongTip: "Slot c needs the Speed of Light constant (300,000 km/s) to convert redshift z into kilometers per second!"
        },
        {
          id: "slot_lobs",
          symbol: "\u03BB_obs",
          placeholder: "Observed Line",
          expectedChipId: "dop_obs",
          wrongTip: "Slot \u03BB_obs needs the Observed Quasar H-\u03B1 line on the bottom spectrum bar (760.0 nm)\u2014shifted toward the red!"
        },
        {
          id: "slot_l0",
          symbol: "\u03BB\u2080",
          placeholder: "Lab Rest Line",
          expectedChipId: "dop_rest",
          wrongTip: "Slot \u03BB\u2080 needs the Lab Rest H-\u03B1 line on the top spectrum bar (656.3 nm)\u2014where hydrogen glows when standing still."
        }
      ],
      chips: [
        {
          id: "dop_obs",
          label: "Observed H-\u03B1 (\u03BB_obs)",
          valueText: "760.0 nm",
          numericValue: 760,
          unit: "nm",
          plotAnchor: { x: 0.78, y: 0.66 },
          plotHint: "Quasar 3C 273\u2019s stretched H-\u03B1 emission line: 760.0 nm"
        },
        {
          id: "dop_rest",
          label: "Lab Rest H-\u03B1 (\u03BB\u2080)",
          valueText: "656.3 nm",
          numericValue: 656.3,
          unit: "nm",
          plotAnchor: { x: 0.62, y: 0.34 },
          plotHint: "Hydrogen-alpha line measured in an Earth laboratory: 656.3 nm"
        },
        {
          id: "dop_c",
          label: "Speed of Light (c)",
          valueText: "300,000 km/s",
          numericValue: 3e5,
          unit: "km/s",
          isConstant: true,
          plotHint: "Universal speed limit of light: 300,000 km/s"
        },
        {
          id: "dop_hb",
          label: "Lab Rest H-\u03B2",
          valueText: "486.1 nm",
          numericValue: 486.1,
          unit: "nm",
          plotAnchor: { x: 0.33, y: 0.34 },
          plotHint: "Cyan Hydrogen-beta line (486.1 nm)\u2014match the red H-\u03B1 pair instead!"
        }
      ],
      resultValueText: "z = 0.158  \u2192  47,400 km/s",
      resultMathSteps: "z = (760.0 \u2212 656.3) \xF7 656.3 = 0.158  |  v = 300,000 \xD7 0.158 = 47,400 km/s",
      resultInsight: "Quasar 3C 273 is racing away at nearly 16% the speed of light\u2014over 2.4 billion light-years away, carried outward by the expanding universe!",
      stampName: "Redshift Horizon Stamp",
      stampPath: "assets/badges/stamp_doppler.png",
      conceptEyebrow: "MISSION 4 \u2022 EXPANDING UNIVERSE",
      conceptTitle: "Doppler Redshift: Clocking Distant Quasars",
      conceptBody: "Just like a passing siren lowers in pitch as it moves away, light from a receding galaxy stretches to longer, redder wavelengths! Comparing a known chemical fingerprint (\u03BB\u2080) to the shifted light (\u03BB_obs) tells us its redshift (z) and speed (v).",
      glossary: [
        {
          term: "\u03BB\u2080 (Rest Wavelength)",
          definition: "Where an element\u2019s spectral line appears in a still laboratory on Earth."
        },
        {
          term: "\u03BB_obs (Observed Wavelength)",
          definition: "Where our telescope actually detects that same line after space stretches the light."
        },
        {
          term: "z (Redshift) & c",
          definition: "z = (\u03BB_obs \u2212 \u03BB\u2080) / \u03BB\u2080 measures the stretch fraction; multiply by c (300,000 km/s) to get speed."
        }
      ]
    }
  ];
  function getAstronomerRank(stampsEarned) {
    if (stampsEarned >= 4) return "Chief Astrophysicist";
    if (stampsEarned === 3) return "Orbital Cartographer";
    if (stampsEarned === 2) return "Stellar Analyst";
    if (stampsEarned === 1) return "Spectral Apprentice";
    return "Observatory Intern";
  }

  // src/plotRenderer.ts
  var TelescopePlotRenderer = class {
    canvas;
    ctx;
    width = 300;
    height = 220;
    time = 0;
    mission = null;
    selectedChipId = null;
    hoveredChipId = null;
    onNodeSelect;
    onHoverChange;
    nodePositions = [];
    constructor(canvas, onNodeSelect, onHoverChange) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for telescope plot");
      }
      this.ctx = ctx;
      this.onNodeSelect = onNodeSelect;
      this.onHoverChange = onHoverChange;
      this.bindPointerEvents();
      this.resize();
    }
    setMission(mission) {
      this.mission = mission;
      this.hoveredChipId = null;
      this.onHoverChange(null);
    }
    setSelectedChip(chipId) {
      this.selectedChipId = chipId;
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    update(dt) {
      this.time += dt;
    }
    bindPointerEvents() {
      const findHit = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        let closest = null;
        for (const node of this.nodePositions) {
          const d = Math.hypot(x - node.x, y - node.y);
          if (d <= Math.max(26, node.r + 14) && (!closest || d < closest.dist)) {
            closest = { chip: node.chip, x: node.x, y: node.y, dist: d };
          }
        }
        return closest;
      };
      this.canvas.addEventListener("pointermove", (e) => {
        const hit = findHit(e.clientX, e.clientY);
        this.hoveredChipId = hit ? hit.chip.id : null;
        this.onHoverChange(hit ? { chip: hit.chip, px: hit.x, py: hit.y } : null);
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.hoveredChipId = null;
        this.onHoverChange(null);
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        const hit = findHit(e.clientX, e.clientY);
        if (hit) {
          this.onNodeSelect(hit.chip.id);
        }
      });
    }
    render() {
      if (!this.mission) return;
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      this.nodePositions = [];
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#080e1f";
      ctx.fillRect(0, 0, w, h);
      this.drawSubtleGrid(ctx, w, h);
      switch (this.mission.id) {
        case "wien":
          this.drawWienPlot(ctx, w, h, this.mission);
          break;
        case "stefan":
          this.drawStefanPlot(ctx, w, h, this.mission);
          break;
        case "kepler":
          this.drawKeplerPlot(ctx, w, h, this.mission);
          break;
        case "doppler":
          this.drawDopplerPlot(ctx, w, h, this.mission);
          break;
      }
    }
    drawSubtleGrid(ctx, w, h) {
      ctx.strokeStyle = "rgba(110, 165, 255, 0.09)";
      ctx.lineWidth = 1;
      const stepX = Math.max(36, w / 8);
      const stepY = Math.max(32, h / 5);
      for (let x = stepX; x < w; x += stepX) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = stepY; y < h; y += stepY) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }
    drawInteractiveMarker(ctx, chip, x, y, color, labelText, labelOffset = { dx: 12, dy: -10 }) {
      this.nodePositions.push({ chip, x, y, r: 10 });
      const isSelected = this.selectedChipId === chip.id;
      const isHovered = this.hoveredChipId === chip.id;
      const pulse = 1 + 0.14 * Math.sin(this.time * 4.2);
      ctx.save();
      ctx.strokeStyle = isSelected ? "#ffbe55" : color;
      ctx.lineWidth = isSelected || isHovered ? 2.5 : 1.6;
      ctx.globalAlpha = isSelected || isHovered ? 0.95 : 0.6;
      ctx.beginPath();
      ctx.arc(x, y, (isSelected ? 13 : 10) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = isSelected ? "#ffbe55" : color;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "700 11px SpaceMono, monospace";
      const textW = ctx.measureText(labelText).width;
      const padX = 6;
      const boxW = textW + padX * 2;
      const boxH = 20;
      let bx = x + labelOffset.dx;
      let by = y + labelOffset.dy - boxH / 2;
      bx = Math.max(6, Math.min(this.width - boxW - 6, bx));
      by = Math.max(6, Math.min(this.height - boxH - 6, by));
      ctx.fillStyle = "rgba(11, 16, 33, 0.9)";
      ctx.strokeStyle = isSelected ? "#ffbe55" : color;
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, bx, by, boxW, boxH, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textBaseline = "middle";
      ctx.fillText(labelText, bx + padX, by + boxH / 2 + 0.5);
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
    /* ==================== MISSION 1: WIEN'S LAW ==================== */
    drawWienPlot(ctx, w, h, mission) {
      const padL = 44;
      const padR = 20;
      const padT = 22;
      const padB = 34;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const nmToX = (nm) => padL + (nm - 100) / 1e3 * plotW;
      const visX1 = nmToX(380);
      const visX2 = nmToX(750);
      const grad = ctx.createLinearGradient(visX1, 0, visX2, 0);
      grad.addColorStop(0, "rgba(139, 92, 246, 0.25)");
      grad.addColorStop(0.25, "rgba(59, 130, 246, 0.25)");
      grad.addColorStop(0.5, "rgba(34, 197, 94, 0.22)");
      grad.addColorStop(0.75, "rgba(250, 204, 21, 0.24)");
      grad.addColorStop(1, "rgba(239, 68, 68, 0.26)");
      ctx.fillStyle = grad;
      ctx.fillRect(visX1, padT, visX2 - visX1, plotH);
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.textAlign = "center";
      ctx.fillText("VISIBLE LIGHT", (visX1 + visX2) * 0.5, padT + 13);
      ctx.textAlign = "left";
      ctx.strokeStyle = "rgba(148, 184, 255, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = "#9eb3d6";
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.textAlign = "center";
      for (const nm of [200, 400, 600, 800, 1e3]) {
        const tx = nmToX(nm);
        ctx.fillText(`${nm}`, tx, padT + plotH + 15);
      }
      ctx.fillText("Wavelength (nm)", padL + plotW * 0.5, h - 5);
      ctx.save();
      ctx.translate(14, padT + plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText("Brightness", 0, 0);
      ctx.restore();
      ctx.textAlign = "left";
      const intensityAt = (nm) => {
        const T = 10977;
        const c2 = 14388e3;
        const val = Math.pow(264 / nm, 5) * (Math.exp(c2 / (264 * T)) - 1) / (Math.exp(c2 / (nm * T)) - 1);
        return Math.max(0, Math.min(1, val));
      };
      ctx.save();
      ctx.beginPath();
      const samples = 90;
      for (let i = 0; i <= samples; i++) {
        const nm = 110 + 980 * i / samples;
        const x = nmToX(nm);
        const y = padT + plotH - intensityAt(nm) * (plotH * 0.86);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#38e0ff";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#38e0ff";
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();
      const peakX = nmToX(264);
      const peakY = padT + plotH - intensityAt(264) * (plotH * 0.86);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(56, 224, 255, 0.65)";
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(peakX, padT + plotH);
      ctx.stroke();
      ctx.restore();
      const starX = padL + plotW - 34;
      const starY = padT + 30;
      const glowR = 20 + 3 * Math.sin(this.time * 3);
      const sg = ctx.createRadialGradient(starX, starY, 2, starX, starY, glowR);
      sg.addColorStop(0, "#ffffff");
      sg.addColorStop(0.35, "#93e5ff");
      sg.addColorStop(1, "rgba(56, 224, 255, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(starX, starY, glowR, 0, Math.PI * 2);
      ctx.fill();
      const peakChip = mission.chips.find((c) => c.id === "wien_peak");
      const visChip = mission.chips.find((c) => c.id === "wien_vis");
      const irChip = mission.chips.find((c) => c.id === "wien_ir");
      if (peakChip) {
        this.drawInteractiveMarker(ctx, peakChip, peakX, peakY, "#38e0ff", "PEAK: 264 nm", { dx: 12, dy: -4 });
      }
      if (visChip) {
        const vx = nmToX(550);
        const vy = padT + plotH - intensityAt(550) * (plotH * 0.86);
        this.drawInteractiveMarker(ctx, visChip, vx, vy, "#34d399", "550 nm", { dx: 10, dy: -12 });
      }
      if (irChip) {
        const ix = nmToX(920);
        const iy = padT + plotH - intensityAt(920) * (plotH * 0.86);
        this.drawInteractiveMarker(ctx, irChip, ix, iy, "#fb7185", "920 nm", { dx: -72, dy: -14 });
      }
    }
    /* ==================== MISSION 2: STEFAN-BOLTZMANN ==================== */
    drawStefanPlot(ctx, w, h, mission) {
      const padL = 44;
      const padR = 22;
      const padT = 22;
      const padB = 32;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      ctx.strokeStyle = "rgba(255, 190, 85, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = "#9eb3d6";
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.textAlign = "center";
      ctx.fillText("Surface Temperature T (K) \u2192", padL + plotW * 0.5, h - 8);
      ctx.save();
      ctx.translate(14, padT + plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText("Radius R", 0, 0);
      ctx.restore();
      ctx.textAlign = "left";
      const drawStarOrb = (x, y, coreR, cInner, cOuter, title, highlight) => {
        const pulse = highlight ? 1 + 0.08 * Math.sin(this.time * 3.4) : 1;
        const g = ctx.createRadialGradient(x, y, coreR * 0.2, x, y, coreR * 2.4 * pulse);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.35, cInner);
        g.addColorStop(1, cOuter);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, coreR * 2.4 * pulse, 0, Math.PI * 2);
        ctx.fill();
        if (highlight) {
          ctx.strokeStyle = "rgba(255, 190, 85, 0.7)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(x, y, coreR * 1.65, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.font = "700 11px ChakraPetch, sans-serif";
        ctx.fillStyle = "#eef5ff";
        ctx.textAlign = "center";
        ctx.fillText(title, x, y + coreR * 1.9 + 12);
        ctx.textAlign = "left";
      };
      const proxX = padL + plotW * 0.16;
      const proxY = padT + plotH * 0.76;
      drawStarOrb(proxX, proxY, 8, "#fb7185", "rgba(251,113,133,0)", "Proxima (3,040 K)", false);
      const sunX = padL + plotW * 0.44;
      const sunY = padT + plotH * 0.54;
      drawStarOrb(sunX, sunY, 15, "#ffbe55", "rgba(255,190,85,0)", "Sun (Ref)", false);
      const siriusX = padL + plotW * 0.74;
      const siriusY = padT + plotH * 0.32;
      drawStarOrb(siriusX, siriusY, 22, "#93e5ff", "rgba(56,224,255,0)", "TARGET: SIRIUS A", true);
      const rChip = mission.chips.find((c) => c.id === "sb_radius");
      const tChip = mission.chips.find((c) => c.id === "sb_temp");
      const sunChip = mission.chips.find((c) => c.id === "sb_sun_t");
      if (rChip) {
        this.drawInteractiveMarker(ctx, rChip, siriusX - 24, siriusY - 12, "#38e0ff", "R = 1.19\xD710\u2079 m", {
          dx: -124,
          dy: -10
        });
      }
      if (tChip) {
        this.drawInteractiveMarker(ctx, tChip, siriusX + 22, siriusY + 8, "#ffbe55", "T = 9,940 K", {
          dx: -108,
          dy: 32
        });
      }
      if (sunChip) {
        this.drawInteractiveMarker(ctx, sunChip, sunX, sunY - 18, "#fde68a", "Sun: 5,778 K", {
          dx: -42,
          dy: -18
        });
      }
    }
    /* ==================== MISSION 3: KEPLER'S THIRD LAW ==================== */
    drawKeplerPlot(ctx, w, h, mission) {
      const cx = w * 0.48;
      const cy = h * 0.52;
      const rx = Math.min(w * 0.36, 175);
      const ry = Math.min(h * 0.34, 86);
      const focalShift = rx * 0.55;
      const bhX = cx + focalShift;
      const bhY = cy;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(167, 139, 250, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - rx, cy);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "rgba(56, 224, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      const accGrad = ctx.createRadialGradient(bhX, bhY, 6, bhX, bhY, 32);
      accGrad.addColorStop(0, "#000000");
      accGrad.addColorStop(0.32, "#04060d");
      accGrad.addColorStop(0.45, "#ff9d2e");
      accGrad.addColorStop(0.7, "rgba(255, 130, 40, 0.45)");
      accGrad.addColorStop(1, "rgba(255, 130, 40, 0)");
      ctx.fillStyle = accGrad;
      ctx.beginPath();
      ctx.arc(bhX, bhY, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#02040a";
      ctx.beginPath();
      ctx.arc(bhX, bhY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffbe55";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.fillStyle = "#ffbe55";
      ctx.textAlign = "center";
      ctx.fillText("Sgr A*", bhX, bhY + 26);
      ctx.textAlign = "left";
      const orbitAngle = this.time * 1.1;
      const starX = cx + Math.cos(orbitAngle) * rx;
      const starY = cy + Math.sin(orbitAngle) * ry;
      const s2Glow = ctx.createRadialGradient(starX, starY, 1, starX, starY, 14);
      s2Glow.addColorStop(0, "#ffffff");
      s2Glow.addColorStop(0.4, "#38e0ff");
      s2Glow.addColorStop(1, "rgba(56, 224, 255, 0)");
      ctx.fillStyle = s2Glow;
      ctx.beginPath();
      ctx.arc(starX, starY, 14, 0, Math.PI * 2);
      ctx.fill();
      const aChip = mission.chips.find((c) => c.id === "kep_a");
      const pChip = mission.chips.find((c) => c.id === "kep_p");
      const rminChip = mission.chips.find((c) => c.id === "kep_rmin");
      if (aChip) {
        this.drawInteractiveMarker(ctx, aChip, cx - rx * 0.48, cy, "#a78bfa", "a = 1,020 AU", {
          dx: -46,
          dy: -22
        });
      }
      if (pChip) {
        this.drawInteractiveMarker(ctx, pChip, cx - rx * 0.35, cy - ry * 0.9, "#38e0ff", "P = 16.05 yr", {
          dx: 12,
          dy: -4
        });
      }
      if (rminChip) {
        this.drawInteractiveMarker(ctx, rminChip, cx + rx, cy, "#fb7185", "r_min: 120 AU", {
          dx: -48,
          dy: 36
        });
      }
    }
    /* ==================== MISSION 4: DOPPLER REDSHIFT ==================== */
    drawDopplerPlot(ctx, w, h, mission) {
      const padL = 22;
      const padR = 22;
      const barW = w - padL - padR;
      const barH = Math.max(30, Math.min(44, h * 0.19));
      const topY = h * 0.24;
      const botY = h * 0.6;
      const nmToX = (nm) => padL + (nm - 400) / 420 * barW;
      const drawSpectrumBar = (y, title) => {
        ctx.font = "700 11px SpaceMono, monospace";
        ctx.fillStyle = "#cfe0ff";
        ctx.fillText(title, padL, y - 8);
        const g = ctx.createLinearGradient(padL, 0, padL + barW, 0);
        g.addColorStop(0, "#4c1d95");
        g.addColorStop(0.22, "#2563eb");
        g.addColorStop(0.42, "#059669");
        g.addColorStop(0.62, "#ca8a04");
        g.addColorStop(0.8, "#dc2626");
        g.addColorStop(1, "#450a0a");
        ctx.fillStyle = g;
        this.roundRect(ctx, padL, y, barW, barH, 6);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      };
      drawSpectrumBar(topY, "LAB REST SPECTRUM (Earth Reference)");
      drawSpectrumBar(botY, "QUASAR 3C 273 OBSERVED SPECTRUM (Redshifted!)");
      const xHb = nmToX(486.1);
      const xRest = nmToX(656.3);
      const xObs = nmToX(760);
      const drawSpectralLine = (x, y, color) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(x, y + 2);
        ctx.lineTo(x, y + barH - 2);
        ctx.stroke();
        ctx.restore();
      };
      drawSpectralLine(xHb, topY, "#38e0ff");
      drawSpectralLine(xRest, topY, "#ff6b6b");
      drawSpectralLine(xObs, botY, "#ff3b5c");
      const midY = (topY + barH + botY) * 0.5;
      ctx.save();
      ctx.strokeStyle = "#ffbe55";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(xRest, topY + barH + 2);
      ctx.lineTo(xRest, midY);
      ctx.lineTo(xObs, midY);
      ctx.lineTo(xObs, botY - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.fillStyle = "#ffbe55";
      ctx.textAlign = "center";
      ctx.fillText("REDSHIFT \u0394\u03BB \u2192", (xRest + xObs) * 0.5, midY - 6);
      ctx.textAlign = "left";
      ctx.restore();
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.fillStyle = "#9eb3d6";
      for (const nm of [450, 550, 650, 750]) {
        ctx.fillText(`${nm} nm`, nmToX(nm) - 18, botY + barH + 16);
      }
      const restChip = mission.chips.find((c) => c.id === "dop_rest");
      const obsChip = mission.chips.find((c) => c.id === "dop_obs");
      const hbChip = mission.chips.find((c) => c.id === "dop_hb");
      if (restChip) {
        this.drawInteractiveMarker(ctx, restChip, xRest, topY + barH * 0.5, "#ffbe55", "\u03BB\u2080: 656.3 nm", {
          dx: -102,
          dy: -2
        });
      }
      if (obsChip) {
        this.drawInteractiveMarker(ctx, obsChip, xObs, botY + barH * 0.5, "#fb7185", "\u03BB_obs: 760.0 nm", {
          dx: -124,
          dy: 0
        });
      }
      if (hbChip) {
        this.drawInteractiveMarker(ctx, hbChip, xHb, topY + barH * 0.5, "#38e0ff", "H-\u03B2: 486.1", {
          dx: 12,
          dy: 0
        });
      }
    }
  };

  // src/starfield.ts
  var ObservatoryStarfield = class {
    canvas;
    ctx;
    width = 1;
    height = 1;
    stars = [];
    bursts = [];
    bgImg;
    bgReady = false;
    time = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for starfield");
      }
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/bg_observatory.png";
      this.resize();
      this.seedStars();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, window.innerWidth);
      this.height = Math.max(1, window.innerHeight);
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    seedStars() {
      const tints = ["#ffffff", "#cce8ff", "#a5f3fc", "#fde68a", "#ddd6fe"];
      this.stars = [];
      for (let i = 0; i < 110; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.6 + Math.random() * 1.6,
          baseAlpha: 0.25 + Math.random() * 0.65,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.8,
          tint: tints[i % tints.length]
        });
      }
    }
    spawnCelebration(accentColor) {
      const cx = this.width * 0.55;
      const cy = this.height * 0.45;
      const palette = [accentColor, "#ffffff", "#ffbe55", "#34d399", "#38e0ff"];
      for (let i = 0; i < 42; i++) {
        const angle = Math.PI * 2 * i / 42 + (Math.random() - 0.5) * 0.25;
        const speed = 70 + Math.random() * 210;
        this.bursts.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.7,
          size: 2 + Math.random() * 3.5,
          color: palette[i % palette.length]
        });
      }
    }
    update(dt) {
      this.time += dt;
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const p = this.bursts[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
        p.vy *= 0.97;
        if (p.life >= p.maxLife) {
          this.bursts.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#0b1021";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady && this.bgImg.naturalWidth > 0) {
        const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewRatio = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (viewRatio > imgRatio) {
          dw = w;
          dh = w / imgRatio;
          dy = (h - dh) * 0.55;
        } else {
          dh = h;
          dw = h * imgRatio;
          dx = (w - dw) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.restore();
      }
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      vig.addColorStop(0, "rgba(11, 16, 33, 0.14)");
      vig.addColorStop(1, "rgba(7, 10, 22, 0.58)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      for (const s of this.stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.time * s.speed + s.phase);
        ctx.globalAlpha = s.baseAlpha * twinkle;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const p of this.bursts) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };

  // src/storage.ts
  var SAVE_KEY = "starlight_lab_save_v1";
  var VALID_MISSIONS = /* @__PURE__ */ new Set(["wien", "stefan", "kepler", "doppler"]);
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedMissions: [],
    seenConcepts: [],
    tutorialDone: false,
    currentMissionIndex: 0
  };
  function sanitizeMissionList(input) {
    if (!Array.isArray(input)) return [];
    const out = [];
    for (const item of input) {
      if (typeof item === "string" && VALID_MISSIONS.has(item) && !out.includes(item)) {
        out.push(item);
      }
    }
    return out;
  }
  async function loadLabSave() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const idx = Number.isFinite(raw.currentMissionIndex) ? Math.max(0, Math.min(3, Math.floor(raw.currentMissionIndex))) : 0;
    return {
      schemaVersion: 1,
      completedMissions: sanitizeMissionList(raw.completedMissions),
      seenConcepts: sanitizeMissionList(raw.seenConcepts),
      tutorialDone: Boolean(raw.tutorialDone),
      currentMissionIndex: idx
    };
  }
  async function persistLabSave(state) {
    await saveState(SAVE_KEY, state);
  }
  function bindLabAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
  }

  // src/main.ts
  function byId(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required DOM element #${id}`);
    return el;
  }
  var StarlightEquationLab = class {
    starfield;
    plotRenderer;
    screen = "title";
    save = structuredClone(DEFAULT_SAVE);
    currentMissionIndex = 0;
    filledSlots = {};
    slotStatus = {};
    selectedChipId = null;
    missionSolved = false;
    tutorialStep = 1;
    // 1: pick chip, 2: place in slot, 3: press compute, 0: done
    conceptModalOpen = false;
    passportModalOpen = false;
    paused = false;
    // Pointer drag state
    draggingChipId = null;
    dragStartX = 0;
    dragStartY = 0;
    dragMoved = false;
    // DOM refs
    titleScreen = byId("title-screen");
    labShell = byId("lab-shell");
    btnStart = byId("btn-start");
    missionTabsEl = byId("mission-tabs");
    headerStampsEl = byId("header-stamps");
    passportCountEl = byId("passport-count");
    btnPassport = byId("btn-passport");
    btnConcept = byId("btn-concept");
    btnMute = byId("btn-mute");
    tutorialBanner = byId("tutorial-banner");
    tutorialStepBadge = byId("tutorial-step-badge");
    tutorialText = byId("tutorial-text");
    btnTutorialSkip = byId("btn-tutorial-skip");
    plotTitleEl = byId("plot-title");
    targetReadoutEl = byId("target-readout");
    plotHoverBadge = byId("plot-hover-badge");
    chipsTrayEl = byId("chips-tray");
    chipsInstructionEl = byId("chips-instruction");
    eqTitleEl = byId("eq-title");
    missionGoalPill = byId("mission-goal-pill");
    missionPromptEl = byId("mission-prompt");
    eqSymbolicEl = byId("equation-symbolic");
    eqSlotsRowEl = byId("equation-slots-row");
    tipBoxEl = byId("tip-box");
    tipIconEl = byId("tip-icon");
    tipContentEl = byId("tip-content");
    btnClear = byId("btn-clear");
    btnCompute = byId("btn-compute");
    resultCard = byId("result-card");
    resultStampImg = byId("result-stamp-img");
    resultValueEl = byId("result-value");
    resultMathEl = byId("result-math");
    resultInsightEl = byId("result-insight");
    stampEarnedTag = byId("stamp-earned-tag");
    btnNextMission = byId("btn-next-mission");
    conceptModal = byId("concept-modal");
    conceptEyebrow = byId("concept-modal-eyebrow");
    conceptTitle = byId("concept-modal-title");
    conceptFormulaBanner = byId("concept-formula-banner");
    conceptBody = byId("concept-modal-body");
    conceptGlossary = byId("concept-glossary");
    btnConceptClose = byId("btn-concept-close");
    passportModal = byId("passport-modal");
    passportRankEl = byId("passport-rank");
    passportGridEl = byId("passport-grid");
    btnPassportClose = byId("btn-passport-close");
    btnResetProgress = byId("btn-reset-progress");
    dragGhost = byId("drag-ghost");
    lastFrameTs = 0;
    constructor() {
      this.starfield = new ObservatoryStarfield(byId("starfield-canvas"));
      this.plotRenderer = new TelescopePlotRenderer(
        byId("plot-canvas"),
        (chipId) => this.handlePlotNodeClick(chipId),
        (info) => {
          if (info) {
            this.plotHoverBadge.textContent = `${info.chip.label}: ${info.chip.valueText} \u2014 ${info.chip.plotHint}`;
            this.plotHoverBadge.classList.remove("hidden");
          } else {
            this.plotHoverBadge.classList.add("hidden");
          }
        }
      );
      this.adaptTouchCopy();
      this.bindEvents();
      this.exposeWindowHandle();
      void this.initAsync();
      this.lastFrameTs = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }
    async initAsync() {
      void labAudio.preload();
      try {
        await document.fonts.ready;
      } catch {
      }
      this.save = await loadLabSave();
      this.currentMissionIndex = this.save.currentMissionIndex;
      this.tutorialStep = this.save.tutorialDone ? 0 : 1;
      this.updateMuteIcon();
      this.renderHeaderStamps();
      bindLabAutoSave(() => ({ ...this.save, currentMissionIndex: this.currentMissionIndex }));
    }
    adaptTouchCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches;
      if (isCoarse) {
        this.chipsInstructionEl.textContent = "MEASURED DATA CHIPS \u2014 Tap or drag a chip into a slot";
        const hint = document.getElementById("title-control-hint");
        if (hint) {
          hint.textContent = "Tap or drag live data chips from telescope plots into glowing equation slots";
        }
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        labAudio.unlockAndStartBgm();
        labAudio.playSfx("click");
        this.enterObservatory();
      });
      this.btnMute.addEventListener("click", () => {
        labAudio.toggleMute();
        this.updateMuteIcon();
      });
      this.btnConcept.addEventListener("click", () => {
        labAudio.playSfx("click");
        this.openConceptModal(this.currentMission());
      });
      this.btnConceptClose.addEventListener("click", () => {
        labAudio.playSfx("click");
        this.closeConceptModal();
      });
      this.btnPassport.addEventListener("click", () => {
        labAudio.playSfx("click");
        this.openPassportModal();
      });
      this.btnPassportClose.addEventListener("click", () => {
        labAudio.playSfx("click");
        this.closePassportModal();
      });
      this.btnResetProgress.addEventListener("click", () => {
        labAudio.playSfx("click");
        this.save = structuredClone(DEFAULT_SAVE);
        void persistLabSave(this.save);
        this.tutorialStep = 1;
        this.closePassportModal();
        this.loadMission(0, false);
        this.renderHeaderStamps();
      });
      this.btnTutorialSkip.addEventListener("click", () => {
        labAudio.playSfx("click");
        this.completeTutorial();
      });
      this.btnClear.addEventListener("click", () => {
        labAudio.playSfx("click");
        this.clearSlots();
      });
      this.btnCompute.addEventListener("click", () => {
        this.evaluateEquation();
      });
      this.btnNextMission.addEventListener("click", () => {
        labAudio.playSfx("click");
        const next = (this.currentMissionIndex + 1) % MISSIONS.length;
        if (this.currentMissionIndex === MISSIONS.length - 1 && this.save.completedMissions.length >= MISSIONS.length) {
          this.openPassportModal();
        } else {
          this.loadMission(next, true);
        }
      });
      window.addEventListener("resize", () => {
        this.starfield.resize();
        this.plotRenderer.resize();
      });
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", (e) => this.onPointerUp(e));
      window.addEventListener("pointercancel", () => this.cancelDrag());
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.conceptModalOpen) this.closeConceptModal();
          if (this.passportModalOpen) this.closePassportModal();
          return;
        }
        if (this.screen !== "playing" || this.conceptModalOpen || this.passportModalOpen || this.missionSolved) {
          return;
        }
        const mission = this.currentMission();
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          const idx = mission.chips.findIndex((c) => c.id === this.selectedChipId);
          const nextChip = mission.chips[(idx + 1) % mission.chips.length];
          labAudio.playSfx("pickup");
          this.selectChip(nextChip.id);
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          const idx = mission.chips.findIndex((c) => c.id === this.selectedChipId);
          const prevIdx = idx <= 0 ? mission.chips.length - 1 : idx - 1;
          labAudio.playSfx("pickup");
          this.selectChip(mission.chips[prevIdx].id);
        } else if (e.key === "Enter" || e.key === " ") {
          if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
          e.preventDefault();
          if (this.selectedChipId) {
            const emptySlot = mission.slots.find((s) => !this.filledSlots[s.id]);
            if (emptySlot) {
              this.assignChipToSlot(emptySlot.id, this.selectedChipId);
              return;
            }
          }
          if (!this.btnCompute.disabled) {
            this.evaluateEquation();
          }
        }
      });
    }
    enterObservatory() {
      this.screen = "playing";
      this.titleScreen.classList.add("hidden");
      this.labShell.classList.remove("hidden");
      this.loadMission(this.currentMissionIndex, this.currentMissionIndex > 0);
      requestAnimationFrame(() => {
        this.starfield.resize();
        this.plotRenderer.resize();
      });
    }
    currentMission() {
      return MISSIONS[this.currentMissionIndex];
    }
    loadMission(index, autoShowConcept) {
      this.currentMissionIndex = Math.max(0, Math.min(MISSIONS.length - 1, index));
      this.save.currentMissionIndex = this.currentMissionIndex;
      const mission = this.currentMission();
      document.documentElement.style.setProperty("--accent", mission.accentColor);
      this.selectedChipId = null;
      this.missionSolved = false;
      this.filledSlots = {};
      this.slotStatus = {};
      for (const s of mission.slots) {
        this.filledSlots[s.id] = null;
        this.slotStatus[s.id] = "neutral";
      }
      this.plotTitleEl.textContent = mission.plotTitle;
      this.targetReadoutEl.textContent = `TARGET: ${mission.targetName}`;
      this.eqTitleEl.textContent = mission.lawName;
      this.missionGoalPill.textContent = mission.goalLabel;
      this.missionPromptEl.textContent = mission.prompt;
      this.eqSymbolicEl.textContent = mission.symbolicFormula;
      this.resultCard.classList.add("hidden");
      this.plotRenderer.setMission(mission);
      this.plotRenderer.setSelectedChip(null);
      this.renderMissionTabs();
      this.renderChipsTray();
      this.renderEquationFrame();
      this.setTip(
        "info",
        "\u2726",
        "Drag a glowing Data Chip from the telescope plot (or tap a chip, then tap a slot) to build the equation."
      );
      this.updateComputeButton();
      this.updateTutorialBanner();
      requestAnimationFrame(() => this.plotRenderer.resize());
      if (autoShowConcept && !this.save.seenConcepts.includes(mission.id)) {
        this.save.seenConcepts.push(mission.id);
        void persistLabSave(this.save);
        this.openConceptModal(mission);
      }
    }
    renderMissionTabs() {
      this.missionTabsEl.innerHTML = "";
      for (const m of MISSIONS) {
        const btn = document.createElement("button");
        btn.type = "button";
        const isDone = this.save.completedMissions.includes(m.id);
        btn.className = `mission-tab${m.index === this.currentMissionIndex ? " active" : ""}${isDone ? " completed" : ""}`;
        btn.innerHTML = `<span>${m.shortTitle}</span>${isDone ? '<span class="tab-check" aria-label="Completed">\u2713</span>' : ""}`;
        btn.addEventListener("click", () => {
          labAudio.playSfx("click");
          this.loadMission(m.index, true);
        });
        this.missionTabsEl.appendChild(btn);
      }
    }
    renderHeaderStamps() {
      this.headerStampsEl.innerHTML = "";
      for (const m of MISSIONS) {
        const earned = this.save.completedMissions.includes(m.id);
        const wrap = document.createElement("span");
        wrap.className = `mini-stamp-dot${earned ? "" : " locked"}`;
        wrap.title = `${m.stampName} (${earned ? "Earned" : "Locked"})`;
        const img = document.createElement("img");
        img.src = m.stampPath;
        img.alt = m.stampName;
        wrap.appendChild(img);
        this.headerStampsEl.appendChild(wrap);
      }
      this.passportCountEl.textContent = `${this.save.completedMissions.length}/${MISSIONS.length}`;
    }
    renderChipsTray() {
      const mission = this.currentMission();
      const usedIds = new Set(Object.values(this.filledSlots).filter(Boolean));
      this.chipsTrayEl.innerHTML = "";
      for (const chip of mission.chips) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = `data-chip${chip.isConstant ? " constant-chip" : ""}${this.selectedChipId === chip.id ? " selected" : ""}${usedIds.has(chip.id) ? " used" : ""}`;
        el.dataset.chipId = chip.id;
        const topRow = document.createElement("div");
        topRow.className = "chip-top-row";
        const label = document.createElement("span");
        label.className = "chip-label";
        label.textContent = chip.label;
        topRow.appendChild(label);
        if (chip.isConstant) {
          const badge = document.createElement("span");
          badge.className = "chip-badge";
          badge.textContent = "CONST";
          topRow.appendChild(badge);
        }
        const val = document.createElement("span");
        val.className = "chip-value";
        val.textContent = chip.valueText;
        el.appendChild(topRow);
        el.appendChild(val);
        el.addEventListener("pointerdown", (e) => {
          if (this.missionSolved) return;
          e.preventDefault();
          this.draggingChipId = chip.id;
          this.dragStartX = e.clientX;
          this.dragStartY = e.clientY;
          this.dragMoved = false;
          labAudio.playSfx("pickup");
        });
        this.chipsTrayEl.appendChild(el);
      }
    }
    renderEquationFrame() {
      const mission = this.currentMission();
      this.eqSlotsRowEl.innerHTML = "";
      for (const node of mission.formulaLayout) {
        this.eqSlotsRowEl.appendChild(this.buildFormulaNode(node, mission));
      }
    }
    buildFormulaNode(node, mission) {
      if (node.kind === "text") {
        const span = document.createElement("span");
        span.className = "eq-token";
        span.textContent = node.text;
        return span;
      }
      if (node.kind === "fraction") {
        const frac = document.createElement("div");
        frac.className = "eq-fraction";
        const num = document.createElement("div");
        num.className = "eq-frac-num";
        for (const child of node.num) num.appendChild(this.buildFormulaNode(child, mission));
        const bar = document.createElement("div");
        bar.className = "eq-frac-bar";
        const den = document.createElement("div");
        den.className = "eq-frac-den";
        for (const child of node.den) den.appendChild(this.buildFormulaNode(child, mission));
        frac.append(num, bar, den);
        return frac;
      }
      if (node.kind === "power") {
        const wrap = document.createElement("div");
        wrap.className = "eq-power-wrap";
        wrap.appendChild(this.buildSlotElement(node.slotId, mission));
        const sup = document.createElement("span");
        sup.className = "eq-sup";
        sup.textContent = node.exponent;
        wrap.appendChild(sup);
        return wrap;
      }
      return this.buildSlotElement(node.slotId, mission);
    }
    buildSlotElement(slotId, mission) {
      const slotDef = mission.slots.find((s) => s.id === slotId);
      if (!slotDef) throw new Error(`Unknown slot ${slotId}`);
      const chipId = this.filledSlots[slotId];
      const chip = chipId ? mission.chips.find((c) => c.id === chipId) : null;
      const status = this.slotStatus[slotId] || "neutral";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `eq-slot${chip ? " filled" : ""}${status === "correct" ? " correct" : ""}${status === "incorrect" ? " incorrect" : ""}`;
      btn.dataset.slotId = slotId;
      if (chip) {
        btn.innerHTML = `<span class="slot-filled-val">${chip.valueText}</span><span class="slot-filled-sub">${slotDef.symbol} \u2022 tap to swap</span>`;
      } else {
        btn.innerHTML = `<span class="slot-symbol">${slotDef.symbol}</span><span class="slot-placeholder">${slotDef.placeholder}</span>`;
      }
      btn.addEventListener("click", () => {
        if (this.missionSolved) return;
        if (this.selectedChipId) {
          this.assignChipToSlot(slotId, this.selectedChipId);
        } else if (this.filledSlots[slotId]) {
          this.filledSlots[slotId] = null;
          this.slotStatus[slotId] = "neutral";
          labAudio.playSfx("click", 0.9);
          this.renderChipsTray();
          this.renderEquationFrame();
          this.updateComputeButton();
        } else {
          this.setTip("info", "\u2726", `Tap or drag a Data Chip from the telescope plot to fill ${slotDef.symbol} (${slotDef.placeholder}).`);
        }
      });
      return btn;
    }
    handlePlotNodeClick(chipId) {
      if (this.missionSolved) return;
      const chip = this.currentMission().chips.find((c) => c.id === chipId);
      if (!chip) return;
      this.selectChip(chipId);
      this.setTip("info", "\u2726", `Selected ${chip.label} (${chip.valueText}): ${chip.plotHint}. Now tap an equation slot!`);
    }
    selectChip(chipId) {
      this.selectedChipId = this.selectedChipId === chipId ? null : chipId;
      this.plotRenderer.setSelectedChip(this.selectedChipId);
      if (this.selectedChipId && this.tutorialStep === 1 && this.currentMissionIndex === 0) {
        this.tutorialStep = 2;
        this.updateTutorialBanner();
      }
      this.renderChipsTray();
    }
    onPointerMove(e) {
      if (!this.draggingChipId) return;
      const dist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
      if (dist > 7) {
        this.dragMoved = true;
        const chip = this.currentMission().chips.find((c) => c.id === this.draggingChipId);
        if (chip) {
          this.dragGhost.textContent = `${chip.valueText}`;
          this.dragGhost.style.left = `${e.clientX}px`;
          this.dragGhost.style.top = `${e.clientY}px`;
          this.dragGhost.classList.remove("hidden");
        }
        this.highlightDropTarget(e.clientX, e.clientY);
      }
    }
    onPointerUp(e) {
      if (!this.draggingChipId) return;
      const chipId = this.draggingChipId;
      const wasDrag = this.dragMoved;
      this.cancelDrag();
      if (wasDrag) {
        const slotEl = this.findSlotAtPoint(e.clientX, e.clientY);
        if (slotEl?.dataset.slotId) {
          this.assignChipToSlot(slotEl.dataset.slotId, chipId);
        } else {
          this.selectedChipId = chipId;
          this.plotRenderer.setSelectedChip(chipId);
          this.renderChipsTray();
        }
      } else {
        this.selectChip(chipId);
      }
    }
    cancelDrag() {
      this.draggingChipId = null;
      this.dragMoved = false;
      this.dragGhost.classList.add("hidden");
      for (const el of this.eqSlotsRowEl.querySelectorAll(".eq-slot.drag-over")) {
        el.classList.remove("drag-over");
      }
    }
    findSlotAtPoint(x, y) {
      const el = document.elementFromPoint(x, y);
      if (!el) return null;
      return el.closest(".eq-slot");
    }
    highlightDropTarget(x, y) {
      const target = this.findSlotAtPoint(x, y);
      for (const el of this.eqSlotsRowEl.querySelectorAll(".eq-slot")) {
        el.classList.toggle("drag-over", el === target);
      }
    }
    assignChipToSlot(slotId, chipId) {
      const mission = this.currentMission();
      const slotDef = mission.slots.find((s) => s.id === slotId);
      if (!slotDef) return;
      for (const key of Object.keys(this.filledSlots)) {
        if (this.filledSlots[key] === chipId) {
          this.filledSlots[key] = null;
          this.slotStatus[key] = "neutral";
        }
      }
      this.filledSlots[slotId] = chipId;
      this.selectedChipId = null;
      this.plotRenderer.setSelectedChip(null);
      if (chipId === slotDef.expectedChipId) {
        this.slotStatus[slotId] = "correct";
        labAudio.playSfx("snap", 1.05);
        const chip = mission.chips.find((c) => c.id === chipId);
        this.setTip("success", "\u2713", `Nice lock-in! ${slotDef.symbol} = ${chip?.valueText ?? ""}.`);
      } else {
        this.slotStatus[slotId] = "incorrect";
        labAudio.playSfx("error");
        this.setTip("warning", "\u{1F4A1}", `Guided Tip: ${slotDef.wrongTip}`);
      }
      if (this.currentMissionIndex === 0 && this.tutorialStep > 0) {
        const allFilled = mission.slots.every((s) => Boolean(this.filledSlots[s.id]));
        this.tutorialStep = allFilled ? 3 : 2;
        this.updateTutorialBanner();
      }
      this.renderChipsTray();
      this.renderEquationFrame();
      this.updateComputeButton();
    }
    clearSlots() {
      const mission = this.currentMission();
      for (const s of mission.slots) {
        this.filledSlots[s.id] = null;
        this.slotStatus[s.id] = "neutral";
      }
      this.selectedChipId = null;
      this.missionSolved = false;
      this.plotRenderer.setSelectedChip(null);
      this.resultCard.classList.add("hidden");
      this.setTip("info", "\u2726", "Equation frame cleared. Ready for fresh telescope measurements!");
      this.renderChipsTray();
      this.renderEquationFrame();
      this.updateComputeButton();
    }
    updateComputeButton() {
      const mission = this.currentMission();
      const allFilled = mission.slots.every((s) => Boolean(this.filledSlots[s.id]));
      this.btnCompute.disabled = !allFilled || this.missionSolved;
    }
    evaluateEquation() {
      const mission = this.currentMission();
      let firstWrongSlot = null;
      for (const s of mission.slots) {
        const placed = this.filledSlots[s.id];
        if (placed === s.expectedChipId) {
          this.slotStatus[s.id] = "correct";
        } else {
          this.slotStatus[s.id] = "incorrect";
          if (!firstWrongSlot) firstWrongSlot = s;
        }
      }
      this.renderEquationFrame();
      if (firstWrongSlot) {
        labAudio.playSfx("error");
        this.setTip("warning", "\u{1F4A1}", `Almost there! ${firstWrongSlot.wrongTip}`);
        return;
      }
      this.missionSolved = true;
      this.updateComputeButton();
      labAudio.playSfx("compute");
      this.starfield.spawnCelebration(mission.accentColor);
      const isNewStamp = !this.save.completedMissions.includes(mission.id);
      if (isNewStamp) {
        this.save.completedMissions.push(mission.id);
        setTimeout(() => labAudio.playSfx("stamp"), 280);
      }
      if (this.currentMissionIndex === 0) {
        this.completeTutorial();
      }
      void persistLabSave(this.save);
      this.renderHeaderStamps();
      this.renderMissionTabs();
      this.setTip("success", "\u2605", `Calculation verified! ${mission.stampName} logged to your Spectral Passport.`);
      this.resultStampImg.src = mission.stampPath;
      this.resultValueEl.textContent = mission.resultValueText;
      this.resultMathEl.textContent = mission.resultMathSteps;
      this.resultInsightEl.textContent = mission.resultInsight;
      this.stampEarnedTag.textContent = isNewStamp ? `NEW STAMP: ${mission.stampName.toUpperCase()}` : `STAMP VERIFIED: ${mission.stampName.toUpperCase()}`;
      const allComplete = this.save.completedMissions.length >= MISSIONS.length;
      this.btnNextMission.textContent = this.currentMissionIndex === MISSIONS.length - 1 ? allComplete ? "VIEW FULL PASSPORT \u2192" : "BACK TO MISSION 1 \u2192" : `NEXT: ${MISSIONS[this.currentMissionIndex + 1].shortTitle} \u2192`;
      this.resultCard.classList.remove("hidden");
    }
    setTip(kind, icon, text) {
      this.tipBoxEl.className = `tip-box ${kind}`;
      this.tipIconEl.textContent = icon;
      this.tipContentEl.textContent = text;
    }
    updateTutorialBanner() {
      if (this.tutorialStep <= 0 || this.currentMissionIndex !== 0 || this.save.tutorialDone) {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      this.tutorialBanner.classList.remove("hidden");
      this.tutorialStepBadge.textContent = `STEP ${this.tutorialStep}/3`;
      if (this.tutorialStep === 1) {
        this.tutorialText.textContent = "Drag or tap a glowing Data Chip (like Peak Crest 264 nm or Wien\u2019s Constant) from the Telescope Plot.";
      } else if (this.tutorialStep === 2) {
        this.tutorialText.textContent = "Drop or tap that chip into its matching glowing variable slot inside Wien\u2019s Law.";
      } else {
        this.tutorialText.textContent = "All slots are filled! Press COMPUTE RESULT to calculate Rigel\u2019s surface temperature and earn your first stamp.";
      }
    }
    completeTutorial() {
      this.tutorialStep = 0;
      this.save.tutorialDone = true;
      this.tutorialBanner.classList.add("hidden");
      void persistLabSave(this.save);
    }
    openConceptModal(mission) {
      this.conceptModalOpen = true;
      this.conceptEyebrow.textContent = mission.conceptEyebrow;
      this.conceptTitle.textContent = mission.conceptTitle;
      this.conceptFormulaBanner.textContent = mission.symbolicFormula;
      this.conceptBody.textContent = mission.conceptBody;
      this.conceptGlossary.innerHTML = "";
      for (const item of mission.glossary) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `<div class="glossary-term">${item.term}</div><div class="glossary-def">${item.definition}</div>`;
        this.conceptGlossary.appendChild(card);
      }
      this.conceptModal.classList.remove("hidden");
    }
    closeConceptModal() {
      this.conceptModalOpen = false;
      this.conceptModal.classList.add("hidden");
    }
    openPassportModal() {
      this.passportModalOpen = true;
      const earnedCount = this.save.completedMissions.length;
      this.passportRankEl.textContent = `${getAstronomerRank(earnedCount)} (${earnedCount}/4)`;
      this.passportGridEl.innerHTML = "";
      for (const m of MISSIONS) {
        const earned = this.save.completedMissions.includes(m.id);
        const entry = document.createElement("div");
        entry.className = `passport-entry ${earned ? "earned" : "locked"}`;
        entry.innerHTML = `
        <img class="passport-entry-img" src="${m.stampPath}" alt="${m.stampName}" />
        <div>
          <div class="passport-entry-title">${m.stampName}</div>
          <div class="passport-entry-sub">${m.lawName} \u2022 ${m.targetName}</div>
          <div class="passport-entry-result">${earned ? m.resultValueText : "Not yet measured \u2014 complete mission to stamp!"}</div>
        </div>
      `;
        this.passportGridEl.appendChild(entry);
      }
      this.passportModal.classList.remove("hidden");
    }
    closePassportModal() {
      this.passportModalOpen = false;
      this.passportModal.classList.add("hidden");
    }
    updateMuteIcon() {
      this.btnMute.textContent = labAudio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
    }
    stepSimulation(dt) {
      this.starfield.update(dt);
      this.starfield.render();
      if (this.screen === "playing") {
        this.plotRenderer.update(dt);
        this.plotRenderer.render();
      }
    }
    loop(ts) {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastFrameTs) / 1e3));
      this.lastFrameTs = ts;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      requestAnimationFrame((nextTs) => this.loop(nextTs));
    }
    getSnapshot() {
      const earned = this.save.completedMissions.length;
      return {
        screen: this.screen,
        score: earned * 250,
        lives: 3,
        player: {
          rank: getAstronomerRank(earned),
          stampsEarned: earned,
          currentMission: this.currentMission().id
        },
        missionIndex: this.currentMissionIndex,
        completedMissions: [...this.save.completedMissions],
        filledSlots: { ...this.filledSlots },
        conceptModalOpen: this.conceptModalOpen,
        passportModalOpen: this.passportModalOpen,
        tutorialStep: this.tutorialStep
      };
    }
    exposeWindowHandle() {
      const handle = {
        get state() {
          return lab.getSnapshot();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        selectMission: (index) => {
          if (this.screen === "title") this.enterObservatory();
          this.closeConceptModal();
          this.closePassportModal();
          this.loadMission(index, false);
        },
        openPassport: () => {
          if (this.screen === "title") this.enterObservatory();
          this.closeConceptModal();
          this.openPassportModal();
        },
        autoSolveCurrent: () => {
          if (this.screen === "title") this.enterObservatory();
          this.closeConceptModal();
          const m = this.currentMission();
          for (const s of m.slots) {
            this.assignChipToSlot(s.id, s.expectedChipId);
          }
          this.evaluateEquation();
        }
      };
      const lab = this;
      window.game = handle;
    }
  };
  new StarlightEquationLab();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvbWlzc2lvbnMudHMiLCAiLi4vc3JjL3Bsb3RSZW5kZXJlci50cyIsICIuLi9zcmMvc3RhcmZpZWxkLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3N0YXJsaWdodF9lcXVhdGlvbl9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9vYnNlcnZhdG9yeV9iZ20ubXAzJyxcbiAgICAgICAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXAud2F2JyxcbiAgICAgICAgc25hcDogJ2Fzc2V0cy9hdWRpby9zZnhfc25hcC53YXYnLFxuICAgICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgICAgICAgY29tcHV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY29tcHV0ZS53YXYnLFxuICAgICAgICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXAud2F2JyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHMgd2l0aG91dCBhdWRpbyBjb2RlY3NcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTZngoXG4gICAga2V5OiAncGlja3VwJyB8ICdzbmFwJyB8ICdlcnJvcicgfCAnY29tcHV0ZScgfCAnc3RhbXAnIHwgJ2NsaWNrJyxcbiAgICByYXRlID0gMSxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGxhYkF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4iLCAiaW1wb3J0IHR5cGUgeyBNaXNzaW9uRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNSVNTSU9OUzogTWlzc2lvbkRlZltdID0gW1xuICB7XG4gICAgaWQ6ICd3aWVuJyxcbiAgICBpbmRleDogMCxcbiAgICBzaG9ydFRpdGxlOiBcIjEuIFdpZW4ncyBMYXdcIixcbiAgICBsYXdOYW1lOiBcIldpZW4ncyBEaXNwbGFjZW1lbnQgTGF3XCIsXG4gICAgYWNjZW50Q29sb3I6ICcjMzhlMGZmJyxcbiAgICB0YXJnZXROYW1lOiAnUklHRUwgKE9SSU9OKScsXG4gICAgcGxvdFRpdGxlOiAnQmxhY2tib2R5IFNwZWN0cnVtIFx1MjAxNCBSaWdlbCcsXG4gICAgZ29hbExhYmVsOiAnRmluZDogU3VyZmFjZSBUZW1wIChUKScsXG4gICAgcHJvbXB0OlxuICAgICAgXCJSZWFkIHRoZSBwZWFrIHdhdmVsZW5ndGggKGhpZ2hlc3QgcG9pbnQgb2YgdGhlIGxpZ2h0IGN1cnZlKSBmcm9tIFJpZ2VsJ3Mgc3BlY3RydW0gYW5kIGRyb3AgdGhlIG1hdGNoaW5nIHZhbHVlcyBpbnRvIFdpZW4ncyBMYXcgdG8gZmluZCBpdHMgc3VyZmFjZSB0ZW1wZXJhdHVyZS5cIixcbiAgICBzeW1ib2xpY0Zvcm11bGE6ICdUICA9ICBiICAvICBcdTAzQkJfbWF4JyxcbiAgICBmb3JtdWxhTGF5b3V0OiBbXG4gICAgICB7IGtpbmQ6ICd0ZXh0JywgdGV4dDogJ1QgPScgfSxcbiAgICAgIHtcbiAgICAgICAga2luZDogJ2ZyYWN0aW9uJyxcbiAgICAgICAgbnVtOiBbeyBraW5kOiAnc2xvdCcsIHNsb3RJZDogJ3Nsb3RfYicgfV0sXG4gICAgICAgIGRlbjogW3sga2luZDogJ3Nsb3QnLCBzbG90SWQ6ICdzbG90X2xhbWJkYV9tYXgnIH1dLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2xvdF9iJyxcbiAgICAgICAgc3ltYm9sOiAnYicsXG4gICAgICAgIHBsYWNlaG9sZGVyOiBcIldpZW4ncyBDb25zdGFudFwiLFxuICAgICAgICBleHBlY3RlZENoaXBJZDogJ3dpZW5fYicsXG4gICAgICAgIHdyb25nVGlwOlxuICAgICAgICAgIFwiVG9wIHNsb3QgKGIpIG5lZWRzIFdpZW4ncyBDb25zdGFudCAoMi44OTggXHUwMEQ3IDEwXHUyMDc2IG5tXHUwMEI3SylcdTIwMTR0aGUgdW5pdmVyc2FsIG51bWJlciB0aGF0IGxpbmtzIHdhdmVsZW5ndGggdG8gdGVtcGVyYXR1cmUhXCIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Nsb3RfbGFtYmRhX21heCcsXG4gICAgICAgIHN5bWJvbDogJ1x1MDNCQl9tYXgnLFxuICAgICAgICBwbGFjZWhvbGRlcjogJ1BlYWsgV2F2ZWxlbmd0aCcsXG4gICAgICAgIGV4cGVjdGVkQ2hpcElkOiAnd2llbl9wZWFrJyxcbiAgICAgICAgd3JvbmdUaXA6XG4gICAgICAgICAgJ0JvdHRvbSBzbG90IChcdTAzQkJfbWF4KSBuZWVkcyB0aGUgUGVhayBXYXZlbGVuZ3RoXHUyMDE0bG9vayBhdCB0aGUgdGFsbGVzdCBjcmVzdCBvZiB0aGUgZ2xvd2luZyBjdXJ2ZSBvbiB0aGUgcGxvdCAoMjY0IG5tKSEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoaXBzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnd2llbl9wZWFrJyxcbiAgICAgICAgbGFiZWw6ICdQZWFrIENyZXN0IChcdTAzQkJfbWF4KScsXG4gICAgICAgIHZhbHVlVGV4dDogJzI2NCBubScsXG4gICAgICAgIG51bWVyaWNWYWx1ZTogMjY0LFxuICAgICAgICB1bml0OiAnbm0nLFxuICAgICAgICBwbG90QW5jaG9yOiB7IHg6IDAuMjcsIHk6IDAuMiB9LFxuICAgICAgICBwbG90SGludDogJ0hpZ2hlc3QgcG9pbnQgb24gUmlnZWxcdTIwMTlzIHNwZWN0cnVtIGN1cnZlICgyNjQgbm0sIHVsdHJhdmlvbGV0LWJsdWUpJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnd2llbl9iJyxcbiAgICAgICAgbGFiZWw6IFwiV2llbidzIENvbnN0YW50IChiKVwiLFxuICAgICAgICB2YWx1ZVRleHQ6ICcyLjg5OFx1MDBENzEwXHUyMDc2IG5tXHUwMEI3SycsXG4gICAgICAgIG51bWVyaWNWYWx1ZTogMjg5ODAwMCxcbiAgICAgICAgdW5pdDogJ25tXHUwMEI3SycsXG4gICAgICAgIGlzQ29uc3RhbnQ6IHRydWUsXG4gICAgICAgIHBsb3RIaW50OiAnVW5pdmVyc2FsIHBoeXNpY3MgY29uc3RhbnQ6IDIsODk4LDAwMCBubVx1MDBCN0snLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3aWVuX3ZpcycsXG4gICAgICAgIGxhYmVsOiAnR3JlZW4gTWlkcG9pbnQnLFxuICAgICAgICB2YWx1ZVRleHQ6ICc1NTAgbm0nLFxuICAgICAgICBudW1lcmljVmFsdWU6IDU1MCxcbiAgICAgICAgdW5pdDogJ25tJyxcbiAgICAgICAgcGxvdEFuY2hvcjogeyB4OiAwLjU2LCB5OiAwLjUyIH0sXG4gICAgICAgIHBsb3RIaW50OiAnTWlkZGxlIG9mIHZpc2libGUgbGlnaHQgKDU1MCBubSlcdTIwMTRub3QgdGhlIHBlYWsgb2YgUmlnZWxcdTIwMTlzIGN1cnZlJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnd2llbl9pcicsXG4gICAgICAgIGxhYmVsOiAnSW5mcmFyZWQgVGFpbCcsXG4gICAgICAgIHZhbHVlVGV4dDogJzkyMCBubScsXG4gICAgICAgIG51bWVyaWNWYWx1ZTogOTIwLFxuICAgICAgICB1bml0OiAnbm0nLFxuICAgICAgICBwbG90QW5jaG9yOiB7IHg6IDAuODQsIHk6IDAuNzggfSxcbiAgICAgICAgcGxvdEhpbnQ6ICdGYWludCBpbmZyYXJlZCB0YWlsICg5MjAgbm0pXHUyMDE0bXVjaCBkaW1tZXIgdGhhbiB0aGUgcGVhaycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVzdWx0VmFsdWVUZXh0OiAnMTAsOTc3IEsgIChcdTIyNDggMTEsMDAwIEspJyxcbiAgICByZXN1bHRNYXRoU3RlcHM6ICdUID0gMiw4OTgsMDAwIG5tXHUwMEI3SyBcdTAwRjcgMjY0IG5tID0gMTAsOTc3IEsnLFxuICAgIHJlc3VsdEluc2lnaHQ6XG4gICAgICAnSG90dGVyIHN0YXJzIHNoaW5lIGJsdWVyISBBdCB+MTEsMDAwIEtlbHZpbiwgYmx1ZS13aGl0ZSBzdXBlcmdpYW50IFJpZ2VsIGlzIG5lYXJseSB0d2ljZSBhcyBob3QgYXMgb3VyIFN1biAoNSw3NzggSykuJyxcbiAgICBzdGFtcE5hbWU6ICdUaGVybWFsIFByaXNtIFN0YW1wJyxcbiAgICBzdGFtcFBhdGg6ICdhc3NldHMvYmFkZ2VzL3N0YW1wX3dpZW4ucG5nJyxcbiAgICBjb25jZXB0RXllYnJvdzogJ01JU1NJT04gMSBcdTIwMjIgU1RBUkxJR0hUIENPTE9SJyxcbiAgICBjb25jZXB0VGl0bGU6IFwiV2llbidzIExhdzogTWVhc3VyaW5nIFRlbXBlcmF0dXJlIGZyb20gQ29sb3JcIixcbiAgICBjb25jZXB0Qm9keTpcbiAgICAgICdZb3UgZG8gbm90IG5lZWQgYSBnaWFudCB0aGVybW9tZXRlciB0byBtZWFzdXJlIGEgc3RhciEgRXZlcnkgaG90IG9iamVjdCBnbG93cyBicmlnaHRlc3QgYXQgYSBzcGVjaWZpYyBjb2xvciAod2F2ZWxlbmd0aCkuIFNob3J0ZXIsIGJsdWVyIHdhdmVsZW5ndGhzIG1lYW4gYSBob3R0ZXIgc3RhcjsgbG9uZ2VyLCByZWRkZXIgd2F2ZWxlbmd0aHMgbWVhbiBhIGNvb2xlciBzdGFyLicsXG4gICAgZ2xvc3Nhcnk6IFtcbiAgICAgIHtcbiAgICAgICAgdGVybTogJ1x1MDNCQl9tYXggKFBlYWsgV2F2ZWxlbmd0aCknLFxuICAgICAgICBkZWZpbml0aW9uOiAnVGhlIGV4YWN0IHdhdmVsZW5ndGggKGluIG5hbm9tZXRlcnMpIHdoZXJlIGEgc3RhciBzaGluZXMgYnJpZ2h0ZXN0IG9uIGl0cyBzcGVjdHJ1bSBjdXJ2ZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGVybTogXCJiIChXaWVuJ3MgQ29uc3RhbnQpXCIsXG4gICAgICAgIGRlZmluaXRpb246ICdBIGZpeGVkIGxhdy1vZi1uYXR1cmUgbnVtYmVyICgyLjg5OCBcdTAwRDcgMTBcdTIwNzYgbm1cdTAwQjdLKSB0aGF0IHR1cm5zIHBlYWsgd2F2ZWxlbmd0aCBpbnRvIHRlbXBlcmF0dXJlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXJtOiAnVCAoS2VsdmluLCBLKScsXG4gICAgICAgIGRlZmluaXRpb246ICdUaGUgc2NpZW50aWZpYyB0ZW1wZXJhdHVyZSBzY2FsZSBzdGFydGluZyBhdCBhYnNvbHV0ZSB6ZXJvLiBPdXIgU3VuXHUyMDE5cyBzdXJmYWNlIGlzIDUsNzc4IEsuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICB7XG4gICAgaWQ6ICdzdGVmYW4nLFxuICAgIGluZGV4OiAxLFxuICAgIHNob3J0VGl0bGU6ICcyLiBTdGVmYW4tQm9sdHptYW5uJyxcbiAgICBsYXdOYW1lOiAnU3RlZmFuLUJvbHR6bWFubiBMYXcnLFxuICAgIGFjY2VudENvbG9yOiAnI2ZmYmU1NScsXG4gICAgdGFyZ2V0TmFtZTogJ1NJUklVUyBBIChDQU5JUyBNQUpPUiknLFxuICAgIHBsb3RUaXRsZTogJ1N0ZWxsYXIgUmFkaXVzICYgVGVtcGVyYXR1cmUgUGxvdCBcdTIwMTQgU2lyaXVzIEEnLFxuICAgIGdvYWxMYWJlbDogJ0ZpbmQ6IEx1bWlub3NpdHkgKEwpJyxcbiAgICBwcm9tcHQ6XG4gICAgICBcIlB1bGwgU2lyaXVzIEEncyBtZWFzdXJlZCByYWRpdXMgKFIpLCBzdXJmYWNlIHRlbXBlcmF0dXJlIChUKSwgYW5kIHRoZSBTdGVmYW4tQm9sdHptYW5uIGNvbnN0YW50IChcdTAzQzMpIGludG8gdGhlIGVxdWF0aW9uIGZyYW1lIHRvIGNvbXB1dGUgaXRzIHRvdGFsIHN0YXJsaWdodCBwb3dlciFcIixcbiAgICBzeW1ib2xpY0Zvcm11bGE6ICdMICA9ICA0XHUwM0MwIFx1MDBCNyBSXHUwMEIyIFx1MDBCNyBcdTAzQzMgXHUwMEI3IFRcdTIwNzQnLFxuICAgIGZvcm11bGFMYXlvdXQ6IFtcbiAgICAgIHsga2luZDogJ3RleHQnLCB0ZXh0OiAnTCA9IDRcdTAzQzAgXHUwMEI3JyB9LFxuICAgICAgeyBraW5kOiAncG93ZXInLCBzbG90SWQ6ICdzbG90X1InLCBleHBvbmVudDogJzInIH0sXG4gICAgICB7IGtpbmQ6ICd0ZXh0JywgdGV4dDogJ1x1MDBCNycgfSxcbiAgICAgIHsga2luZDogJ3Nsb3QnLCBzbG90SWQ6ICdzbG90X3NpZ21hJyB9LFxuICAgICAgeyBraW5kOiAndGV4dCcsIHRleHQ6ICdcdTAwQjcnIH0sXG4gICAgICB7IGtpbmQ6ICdwb3dlcicsIHNsb3RJZDogJ3Nsb3RfVCcsIGV4cG9uZW50OiAnNCcgfSxcbiAgICBdLFxuICAgIHNsb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2xvdF9SJyxcbiAgICAgICAgc3ltYm9sOiAnUicsXG4gICAgICAgIHBsYWNlaG9sZGVyOiAnU3RhciBSYWRpdXMnLFxuICAgICAgICBleHBlY3RlZENoaXBJZDogJ3NiX3JhZGl1cycsXG4gICAgICAgIHdyb25nVGlwOlxuICAgICAgICAgICdTbG90IFIgbmVlZHMgdGhlIG1lYXN1cmVkIFJhZGl1cyBvZiBTaXJpdXMgQSAoMS4xOSBcdTAwRDcgMTBcdTIwNzkgbSlcdTIwMTRjaGVjayB0aGUgZ2xvd2luZyBTaXJpdXMgQSBtYXJrZXIgb24gdGhlIHBsb3QhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2xvdF9zaWdtYScsXG4gICAgICAgIHN5bWJvbDogJ1x1MDNDMycsXG4gICAgICAgIHBsYWNlaG9sZGVyOiAnUy1CIENvbnN0YW50JyxcbiAgICAgICAgZXhwZWN0ZWRDaGlwSWQ6ICdzYl9zaWdtYScsXG4gICAgICAgIHdyb25nVGlwOlxuICAgICAgICAgICdTbG90IFx1MDNDMyAoc2lnbWEpIG5lZWRzIHRoZSB1bml2ZXJzYWwgU3RlZmFuLUJvbHR6bWFubiBjb25zdGFudCAoNS42NyBcdTAwRDcgMTBcdTIwN0JcdTIwNzggVy9tXHUwMEIyS1x1MjA3NCkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2xvdF9UJyxcbiAgICAgICAgc3ltYm9sOiAnVCcsXG4gICAgICAgIHBsYWNlaG9sZGVyOiAnU3VyZmFjZSBUZW1wJyxcbiAgICAgICAgZXhwZWN0ZWRDaGlwSWQ6ICdzYl90ZW1wJyxcbiAgICAgICAgd3JvbmdUaXA6XG4gICAgICAgICAgJ1Nsb3QgVCBuZWVkcyB0aGUgU3VyZmFjZSBUZW1wZXJhdHVyZSBvZiBTaXJpdXMgQSAoOSw5NDAgSyksIG5vdCBvdXIgU3VuXHUyMDE5cyB0ZW1wZXJhdHVyZSEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoaXBzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2JfcmFkaXVzJyxcbiAgICAgICAgbGFiZWw6ICdTaXJpdXMgQSBSYWRpdXMgKFIpJyxcbiAgICAgICAgdmFsdWVUZXh0OiAnMS4xOVx1MDBENzEwXHUyMDc5IG0nLFxuICAgICAgICBudW1lcmljVmFsdWU6IDEuMTllOSxcbiAgICAgICAgdW5pdDogJ20nLFxuICAgICAgICBwbG90QW5jaG9yOiB7IHg6IDAuNjIsIHk6IDAuMzIgfSxcbiAgICAgICAgcGxvdEhpbnQ6ICdTaXJpdXMgQSBpcyAxLjcxXHUwMEQ3IHdpZGVyIHRoYW4gdGhlIFN1biAoMS4xOSBcdTAwRDcgMTBcdTIwNzkgbWV0ZXJzKScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NiX3RlbXAnLFxuICAgICAgICBsYWJlbDogJ1Npcml1cyBBIFRlbXAgKFQpJyxcbiAgICAgICAgdmFsdWVUZXh0OiAnOSw5NDAgSycsXG4gICAgICAgIG51bWVyaWNWYWx1ZTogOTk0MCxcbiAgICAgICAgdW5pdDogJ0snLFxuICAgICAgICBwbG90QW5jaG9yOiB7IHg6IDAuNjIsIHk6IDAuMzIgfSxcbiAgICAgICAgcGxvdEhpbnQ6ICdTaXJpdXMgQSBzdXJmYWNlIHRlbXBlcmF0dXJlIG1lYXN1cmVkIGZyb20gaXRzIHNwZWN0cnVtOiA5LDk0MCBLJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2Jfc2lnbWEnLFxuICAgICAgICBsYWJlbDogJ1MtQiBDb25zdGFudCAoXHUwM0MzKScsXG4gICAgICAgIHZhbHVlVGV4dDogJzUuNjdcdTAwRDcxMFx1MjA3Qlx1MjA3OCcsXG4gICAgICAgIG51bWVyaWNWYWx1ZTogNS42N2UtOCxcbiAgICAgICAgdW5pdDogJ1cvbVx1MDBCMktcdTIwNzQnLFxuICAgICAgICBpc0NvbnN0YW50OiB0cnVlLFxuICAgICAgICBwbG90SGludDogJ1N0ZWZhbi1Cb2x0em1hbm4gdW5pdmVyc2FsIGNvbnN0YW50ICg1LjY3IFx1MDBENyAxMFx1MjA3Qlx1MjA3OCBXL21cdTAwQjJLXHUyMDc0KScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NiX3N1bl90JyxcbiAgICAgICAgbGFiZWw6ICdTdW4gVGVtcCAoUmVmKScsXG4gICAgICAgIHZhbHVlVGV4dDogJzUsNzc4IEsnLFxuICAgICAgICBudW1lcmljVmFsdWU6IDU3NzgsXG4gICAgICAgIHVuaXQ6ICdLJyxcbiAgICAgICAgcGxvdEFuY2hvcjogeyB4OiAwLjQyLCB5OiAwLjU2IH0sXG4gICAgICAgIHBsb3RIaW50OiAnUmVmZXJlbmNlIHZhbHVlIGZvciBvdXIgU3VuICg1LDc3OCBLKVx1MjAxNHdlIGFyZSBtZWFzdXJpbmcgU2lyaXVzIEEhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXN1bHRWYWx1ZVRleHQ6ICc5Ljg1IFx1MDBENyAxMFx1MDBCMlx1MjA3NyBXICAoMjUuNyBcdTAwRDcgU3VuKScsXG4gICAgcmVzdWx0TWF0aFN0ZXBzOiAnTCA9IDRcdTAzQzAgXHUwMEQ3ICgxLjE5XHUwMEQ3MTBcdTIwNzkpXHUwMEIyIFx1MDBENyAoNS42N1x1MDBENzEwXHUyMDdCXHUyMDc4KSBcdTAwRDcgKDksOTQwKVx1MjA3NCA9IDkuODVcdTAwRDcxMFx1MDBCMlx1MjA3NyBXJyxcbiAgICByZXN1bHRJbnNpZ2h0OlxuICAgICAgJ0JlY2F1c2UgdGVtcGVyYXR1cmUgaXMgcmFpc2VkIHRvIHRoZSA0dGggcG93ZXIgKFRcdTIwNzQpLCBhIGhvdHRlciBzdGFyIHJhZGlhdGVzIHZhc3RseSBtb3JlIGVuZXJneSEgU2lyaXVzIEEgb3V0c2hpbmVzIG91ciBTdW4gYnkgbW9yZSB0aGFuIDI1IHRpbWVzLicsXG4gICAgc3RhbXBOYW1lOiAnUmFkaWFudCBGbHV4IFN0YW1wJyxcbiAgICBzdGFtcFBhdGg6ICdhc3NldHMvYmFkZ2VzL3N0YW1wX3N0ZWZhbi5wbmcnLFxuICAgIGNvbmNlcHRFeWVicm93OiAnTUlTU0lPTiAyIFx1MjAyMiBTVEVMTEFSIFBPV0VSJyxcbiAgICBjb25jZXB0VGl0bGU6ICdTdGVmYW4tQm9sdHptYW5uIExhdzogVG90YWwgU3RhcmxpZ2h0IE91dHB1dCcsXG4gICAgY29uY2VwdEJvZHk6XG4gICAgICAnQSBzdGFyXHUyMDE5cyB0b3RhbCBicmlnaHRuZXNzIChMdW1pbm9zaXR5KSBkZXBlbmRzIG9uIHR3byB0aGluZ3M6IGhvdyBiaWcgaXRzIHN1cmZhY2UgYXJlYSBpcyAoNFx1MDNDMFJcdTAwQjIpIGFuZCBob3cgZmllcmNlbHkgaG90IGVhY2ggc3F1YXJlIG1ldGVyIGdsb3dzIChcdTAzQzNUXHUyMDc0KS4gRXZlbiBhIHNtYWxsIGJvb3N0IGluIHRlbXBlcmF0dXJlIG11bHRpcGxpZXMgZW5lcmd5IG91dHB1dCBkcmFtYXRpY2FsbHkhJyxcbiAgICBnbG9zc2FyeTogW1xuICAgICAge1xuICAgICAgICB0ZXJtOiAnTCAoTHVtaW5vc2l0eSknLFxuICAgICAgICBkZWZpbml0aW9uOiAnVG90YWwgZW5lcmd5IGEgc3RhciByYWRpYXRlcyBpbnRvIHNwYWNlIGV2ZXJ5IHNlY29uZCwgbWVhc3VyZWQgaW4gV2F0dHMgKFcpLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXJtOiAnUiAoU3RlbGxhciBSYWRpdXMpJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0Rpc3RhbmNlIGZyb20gdGhlIHN0YXJcdTIwMTlzIGNlbnRlciB0byBpdHMgZ2xvd2luZyBzdXJmYWNlLCBpbiBtZXRlcnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdcdTAzQzMgKFNpZ21hIENvbnN0YW50KScsXG4gICAgICAgIGRlZmluaXRpb246ICdTdGVmYW4tQm9sdHptYW5uIGNvbnN0YW50ICg1LjY3IFx1MDBENyAxMFx1MjA3Qlx1MjA3OCBXL21cdTAwQjJLXHUyMDc0KSBsaW5raW5nIHRlbXBlcmF0dXJlXHUyMDc0IHRvIHJhZGlhbnQgZmx1eC4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIHtcbiAgICBpZDogJ2tlcGxlcicsXG4gICAgaW5kZXg6IDIsXG4gICAgc2hvcnRUaXRsZTogXCIzLiBLZXBsZXIncyAzcmQgTGF3XCIsXG4gICAgbGF3TmFtZTogXCJLZXBsZXIncyBUaGlyZCBMYXcgKEJsYWNrIEhvbGUgTWFzcylcIixcbiAgICBhY2NlbnRDb2xvcjogJyNhNzhiZmEnLFxuICAgIHRhcmdldE5hbWU6ICdTQUdJVFRBUklVUyBBKiAoTUlMS1kgV0FZIENPUkUpJyxcbiAgICBwbG90VGl0bGU6ICdTdGFyIFMyIE9yYml0YWwgVHJhY2sgXHUyMDE0IFNhZ2l0dGFyaXVzIEEqJyxcbiAgICBnb2FsTGFiZWw6ICdGaW5kOiBCbGFjayBIb2xlIE1hc3MgKE0pJyxcbiAgICBwcm9tcHQ6XG4gICAgICBcIlRyYWNrIFN0YXIgUzIgd2hpcHBpbmcgYXJvdW5kIHRoZSBNaWxreSBXYXkncyBjZW50cmFsIGJsYWNrIGhvbGUhIERyYWcgaXRzIHNlbWktbWFqb3IgYXhpcyAoYSkgYW5kIG9yYml0YWwgcGVyaW9kIChQKSBpbnRvIEtlcGxlcidzIFRoaXJkIExhdyB0byB3ZWlnaCBTYWdpdHRhcml1cyBBKi5cIixcbiAgICBzeW1ib2xpY0Zvcm11bGE6ICdNICA9ICBhXHUwMEIzICAvICBQXHUwMEIyICAgKGluIFNvbGFyIE1hc3NlcyknLFxuICAgIGZvcm11bGFMYXlvdXQ6IFtcbiAgICAgIHsga2luZDogJ3RleHQnLCB0ZXh0OiAnTSA9JyB9LFxuICAgICAge1xuICAgICAgICBraW5kOiAnZnJhY3Rpb24nLFxuICAgICAgICBudW06IFt7IGtpbmQ6ICdwb3dlcicsIHNsb3RJZDogJ3Nsb3RfYScsIGV4cG9uZW50OiAnMycgfV0sXG4gICAgICAgIGRlbjogW3sga2luZDogJ3Bvd2VyJywgc2xvdElkOiAnc2xvdF9QJywgZXhwb25lbnQ6ICcyJyB9XSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3Nsb3RfYScsXG4gICAgICAgIHN5bWJvbDogJ2EnLFxuICAgICAgICBwbGFjZWhvbGRlcjogJ1NlbWktTWFqb3IgQXhpcycsXG4gICAgICAgIGV4cGVjdGVkQ2hpcElkOiAna2VwX2EnLFxuICAgICAgICB3cm9uZ1RpcDpcbiAgICAgICAgICAnVG9wIHNsb3QgKGEpIG5lZWRzIHRoZSBTZW1pLU1ham9yIEF4aXNcdTIwMTR0aGUgYXZlcmFnZSBvcmJpdGFsIHJhZGl1cyBvZiBTdGFyIFMyICgxLDAyMCBBVSksIG5vdCBpdHMgY2xvc2VzdCBhcHByb2FjaCEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzbG90X1AnLFxuICAgICAgICBzeW1ib2w6ICdQJyxcbiAgICAgICAgcGxhY2Vob2xkZXI6ICdPcmJpdGFsIFBlcmlvZCcsXG4gICAgICAgIGV4cGVjdGVkQ2hpcElkOiAna2VwX3AnLFxuICAgICAgICB3cm9uZ1RpcDpcbiAgICAgICAgICAnQm90dG9tIHNsb3QgKFApIG5lZWRzIHRoZSBPcmJpdGFsIFBlcmlvZFx1MjAxNGhvdyBtYW55IHllYXJzIFN0YXIgUzIgdGFrZXMgdG8gY29tcGxldGUgb25lIGZ1bGwgbG9vcCAoMTYuMDUgeXIpIScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2hpcHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdrZXBfYScsXG4gICAgICAgIGxhYmVsOiAnU2VtaS1NYWpvciBBeGlzIChhKScsXG4gICAgICAgIHZhbHVlVGV4dDogJzEsMDIwIEFVJyxcbiAgICAgICAgbnVtZXJpY1ZhbHVlOiAxMDIwLFxuICAgICAgICB1bml0OiAnQVUnLFxuICAgICAgICBwbG90QW5jaG9yOiB7IHg6IDAuNTUsIHk6IDAuNDggfSxcbiAgICAgICAgcGxvdEhpbnQ6ICdIYWxmIHRoZSBsb25nIGRpYW1ldGVyIG9mIFN0YXIgUzJcdTIwMTlzIGVsbGlwdGljYWwgb3JiaXQ6IDEsMDIwIEFVJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAna2VwX3AnLFxuICAgICAgICBsYWJlbDogJ09yYml0YWwgUGVyaW9kIChQKScsXG4gICAgICAgIHZhbHVlVGV4dDogJzE2LjA1IHlyJyxcbiAgICAgICAgbnVtZXJpY1ZhbHVlOiAxNi4wNSxcbiAgICAgICAgdW5pdDogJ3lyJyxcbiAgICAgICAgcGxvdEFuY2hvcjogeyB4OiAwLjI1LCB5OiAwLjI4IH0sXG4gICAgICAgIHBsb3RIaW50OiAnVGltZSBmb3IgU3RhciBTMiB0byBjb21wbGV0ZSBvbmUgZnVsbCBvcmJpdCBhcm91bmQgU2dyIEEqOiAxNi4wNSB5ZWFycycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2tlcF9ybWluJyxcbiAgICAgICAgbGFiZWw6ICdDbG9zZXN0IFBhc3MgKHJfbWluKScsXG4gICAgICAgIHZhbHVlVGV4dDogJzEyMCBBVScsXG4gICAgICAgIG51bWVyaWNWYWx1ZTogMTIwLFxuICAgICAgICB1bml0OiAnQVUnLFxuICAgICAgICBwbG90QW5jaG9yOiB7IHg6IDAuNzIsIHk6IDAuNSB9LFxuICAgICAgICBwbG90SGludDogJ1BlcmlhcHNpcyBkaXN0YW5jZSAoMTIwIEFVKVx1MjAxNEtlcGxlclx1MjAxOXMgbGF3IHVzZXMgdGhlIGF2ZXJhZ2UgYXhpcyAoYSksIG5vdCByX21pbicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2tlcF9lY2MnLFxuICAgICAgICBsYWJlbDogJ0VjY2VudHJpY2l0eSAoZSknLFxuICAgICAgICB2YWx1ZVRleHQ6ICcwLjg4JyxcbiAgICAgICAgbnVtZXJpY1ZhbHVlOiAwLjg4LFxuICAgICAgICB1bml0OiAnJyxcbiAgICAgICAgcGxvdEhpbnQ6ICdNZWFzdXJlcyBob3cgc3RyZXRjaGVkIHRoZSBvdmFsIGlzICgwLjg4KSwgbm90IG5lZWRlZCBpbiBNID0gYVx1MDBCMyAvIFBcdTAwQjInLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlc3VsdFZhbHVlVGV4dDogJzQuMTIgTWlsbGlvbiBTb2xhciBNYXNzZXMnLFxuICAgIHJlc3VsdE1hdGhTdGVwczogJ00gPSAxLDAyMFx1MDBCMyBcdTAwRjcgMTYuMDVcdTAwQjIgPSAxLDA2MSwyMDgsMDAwIFx1MDBGNyAyNTcuNiA9IDQsMTE5LDU1NiBNXHUyNjA5JyxcbiAgICByZXN1bHRJbnNpZ2h0OlxuICAgICAgJ0FzdHJvbm9tZXJzIHdvbiB0aGUgMjAyMCBOb2JlbCBQcml6ZSBieSB0cmFja2luZyBTdGFyIFMyISBFdmVuIHRob3VnaCBTYWdpdHRhcml1cyBBKiBlbWl0cyBubyBzdGFybGlnaHQsIGl0cyBncmF2aXR5IHJldmVhbHMgb3ZlciA0IG1pbGxpb24gU3VucyBwYWNrZWQgaW50byBhIHRpbnkgcmVnaW9uLicsXG4gICAgc3RhbXBOYW1lOiAnR3Jhdml0eSBXZWxsIFN0YW1wJyxcbiAgICBzdGFtcFBhdGg6ICdhc3NldHMvYmFkZ2VzL3N0YW1wX2tlcGxlci5wbmcnLFxuICAgIGNvbmNlcHRFeWVicm93OiAnTUlTU0lPTiAzIFx1MjAyMiBXRUlHSElORyBCTEFDSyBIT0xFUycsXG4gICAgY29uY2VwdFRpdGxlOiBcIktlcGxlcidzIFRoaXJkIExhdzogR3Jhdml0eSBTY2FsZXMgdGhlIENvc21vc1wiLFxuICAgIGNvbmNlcHRCb2R5OlxuICAgICAgJ0hvdyBkbyB5b3Ugd2VpZ2ggYW4gaW52aXNpYmxlIGJsYWNrIGhvbGU/IFdhdGNoIGEgc3RhciBvcmJpdGluZyBpdCEgVGhlIHN0cm9uZ2VyIHRoZSBjZW50cmFsIGdyYXZpdHksIHRoZSBmYXN0ZXIgdGhlIHN0YXIgd2hpcHMgYXJvdW5kLiBNZWFzdXJpbmcgdGhlIG9yYml0IHNpemUgKGEgaW4gQVUpIGFuZCBsYXAgdGltZSAoUCBpbiB5ZWFycykgZ2l2ZXMgdGhlIG1hc3MgZGlyZWN0bHkgaW4gU29sYXIgTWFzc2VzIScsXG4gICAgZ2xvc3Nhcnk6IFtcbiAgICAgIHtcbiAgICAgICAgdGVybTogJ2EgKFNlbWktTWFqb3IgQXhpcyknLFxuICAgICAgICBkZWZpbml0aW9uOiAnQXZlcmFnZSBkaXN0YW5jZSBvZiBhbiBvcmJpdGluZyBzdGFyIGZyb20gdGhlIGNlbnRlciwgbWVhc3VyZWQgaW4gQVUgKEVhcnRoXHUyMDEzU3VuIGRpc3RhbmNlcykuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdQIChPcmJpdGFsIFBlcmlvZCknLFxuICAgICAgICBkZWZpbml0aW9uOiAnVG90YWwgdGltZSAoaW4gRWFydGggeWVhcnMpIGZvciBvbmUgY29tcGxldGUgbGFwIGFyb3VuZCB0aGUgYmxhY2sgaG9sZSBvciBob3N0IHN0YXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdNXHUyNjA5IChTb2xhciBNYXNzKScsXG4gICAgICAgIGRlZmluaXRpb246ICdPbmUgdW5pdCBlcXVhbHMgdGhlIGVudGlyZSBtYXNzIG9mIG91ciBTdW5cdTIwMTRhIGhhbmR5IGNvc21pYyB3ZWlnaHQgc2NhbGUhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICB7XG4gICAgaWQ6ICdkb3BwbGVyJyxcbiAgICBpbmRleDogMyxcbiAgICBzaG9ydFRpdGxlOiAnNC4gRG9wcGxlciBSZWRzaGlmdCcsXG4gICAgbGF3TmFtZTogJ0RvcHBsZXIgUmVkc2hpZnQgJiBSZWNlc3Npb24gU3BlZWQnLFxuICAgIGFjY2VudENvbG9yOiAnI2ZiNzE4NScsXG4gICAgdGFyZ2V0TmFtZTogJ1FVQVNBUiAzQyAyNzMgKFZJUkdPKScsXG4gICAgcGxvdFRpdGxlOiAnU3BlY3RyYWwgTGluZSBTaGlmdCBcdTIwMTQgUXVhc2FyIDNDIDI3MycsXG4gICAgZ29hbExhYmVsOiAnRmluZDogU3BlZWQgKHYpJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQ29tcGFyZSB0aGUgTGFiIFJlc3QgSHlkcm9nZW4tXHUwM0IxIGxpbmUgKFx1MDNCQlx1MjA4MCkgd2l0aCB0aGUgcmVkc2hpZnRlZCBsaW5lIGZyb20gUXVhc2FyIDNDIDI3MyAoXHUwM0JCX29icyksIHRoZW4gbXVsdGlwbHkgYnkgdGhlIHNwZWVkIG9mIGxpZ2h0IChjKSB0byBjbG9jayBob3cgZmFzdCB0aGUgcXVhc2FyIGlzIHJlY2VkaW5nIScsXG4gICAgc3ltYm9saWNGb3JtdWxhOiAndiAgPSAgYyAgXHUwMEI3ICAoXHUwM0JCX29icyBcdTIyMTIgXHUwM0JCXHUyMDgwKSAvIFx1MDNCQlx1MjA4MCcsXG4gICAgZm9ybXVsYUxheW91dDogW1xuICAgICAgeyBraW5kOiAndGV4dCcsIHRleHQ6ICd2ID0nIH0sXG4gICAgICB7IGtpbmQ6ICdzbG90Jywgc2xvdElkOiAnc2xvdF9jJyB9LFxuICAgICAgeyBraW5kOiAndGV4dCcsIHRleHQ6ICdcdTAwQjcnIH0sXG4gICAgICB7XG4gICAgICAgIGtpbmQ6ICdmcmFjdGlvbicsXG4gICAgICAgIG51bTogW1xuICAgICAgICAgIHsga2luZDogJ3Nsb3QnLCBzbG90SWQ6ICdzbG90X2xvYnMnIH0sXG4gICAgICAgICAgeyBraW5kOiAndGV4dCcsIHRleHQ6ICdcdTIyMTInIH0sXG4gICAgICAgICAgeyBraW5kOiAnc2xvdCcsIHNsb3RJZDogJ3Nsb3RfbDAnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRlbjogW3sga2luZDogJ3RleHQnLCB0ZXh0OiAnXHUwM0JCXHUyMDgwICg2NTYuMyBubSknIH1dLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2xvdF9jJyxcbiAgICAgICAgc3ltYm9sOiAnYycsXG4gICAgICAgIHBsYWNlaG9sZGVyOiAnU3BlZWQgb2YgTGlnaHQnLFxuICAgICAgICBleHBlY3RlZENoaXBJZDogJ2RvcF9jJyxcbiAgICAgICAgd3JvbmdUaXA6XG4gICAgICAgICAgJ1Nsb3QgYyBuZWVkcyB0aGUgU3BlZWQgb2YgTGlnaHQgY29uc3RhbnQgKDMwMCwwMDAga20vcykgdG8gY29udmVydCByZWRzaGlmdCB6IGludG8ga2lsb21ldGVycyBwZXIgc2Vjb25kIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Nsb3RfbG9icycsXG4gICAgICAgIHN5bWJvbDogJ1x1MDNCQl9vYnMnLFxuICAgICAgICBwbGFjZWhvbGRlcjogJ09ic2VydmVkIExpbmUnLFxuICAgICAgICBleHBlY3RlZENoaXBJZDogJ2RvcF9vYnMnLFxuICAgICAgICB3cm9uZ1RpcDpcbiAgICAgICAgICAnU2xvdCBcdTAzQkJfb2JzIG5lZWRzIHRoZSBPYnNlcnZlZCBRdWFzYXIgSC1cdTAzQjEgbGluZSBvbiB0aGUgYm90dG9tIHNwZWN0cnVtIGJhciAoNzYwLjAgbm0pXHUyMDE0c2hpZnRlZCB0b3dhcmQgdGhlIHJlZCEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzbG90X2wwJyxcbiAgICAgICAgc3ltYm9sOiAnXHUwM0JCXHUyMDgwJyxcbiAgICAgICAgcGxhY2Vob2xkZXI6ICdMYWIgUmVzdCBMaW5lJyxcbiAgICAgICAgZXhwZWN0ZWRDaGlwSWQ6ICdkb3BfcmVzdCcsXG4gICAgICAgIHdyb25nVGlwOlxuICAgICAgICAgICdTbG90IFx1MDNCQlx1MjA4MCBuZWVkcyB0aGUgTGFiIFJlc3QgSC1cdTAzQjEgbGluZSBvbiB0aGUgdG9wIHNwZWN0cnVtIGJhciAoNjU2LjMgbm0pXHUyMDE0d2hlcmUgaHlkcm9nZW4gZ2xvd3Mgd2hlbiBzdGFuZGluZyBzdGlsbC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoaXBzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZG9wX29icycsXG4gICAgICAgIGxhYmVsOiAnT2JzZXJ2ZWQgSC1cdTAzQjEgKFx1MDNCQl9vYnMpJyxcbiAgICAgICAgdmFsdWVUZXh0OiAnNzYwLjAgbm0nLFxuICAgICAgICBudW1lcmljVmFsdWU6IDc2MC4wLFxuICAgICAgICB1bml0OiAnbm0nLFxuICAgICAgICBwbG90QW5jaG9yOiB7IHg6IDAuNzgsIHk6IDAuNjYgfSxcbiAgICAgICAgcGxvdEhpbnQ6ICdRdWFzYXIgM0MgMjczXHUyMDE5cyBzdHJldGNoZWQgSC1cdTAzQjEgZW1pc3Npb24gbGluZTogNzYwLjAgbm0nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkb3BfcmVzdCcsXG4gICAgICAgIGxhYmVsOiAnTGFiIFJlc3QgSC1cdTAzQjEgKFx1MDNCQlx1MjA4MCknLFxuICAgICAgICB2YWx1ZVRleHQ6ICc2NTYuMyBubScsXG4gICAgICAgIG51bWVyaWNWYWx1ZTogNjU2LjMsXG4gICAgICAgIHVuaXQ6ICdubScsXG4gICAgICAgIHBsb3RBbmNob3I6IHsgeDogMC42MiwgeTogMC4zNCB9LFxuICAgICAgICBwbG90SGludDogJ0h5ZHJvZ2VuLWFscGhhIGxpbmUgbWVhc3VyZWQgaW4gYW4gRWFydGggbGFib3JhdG9yeTogNjU2LjMgbm0nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkb3BfYycsXG4gICAgICAgIGxhYmVsOiAnU3BlZWQgb2YgTGlnaHQgKGMpJyxcbiAgICAgICAgdmFsdWVUZXh0OiAnMzAwLDAwMCBrbS9zJyxcbiAgICAgICAgbnVtZXJpY1ZhbHVlOiAzMDAwMDAsXG4gICAgICAgIHVuaXQ6ICdrbS9zJyxcbiAgICAgICAgaXNDb25zdGFudDogdHJ1ZSxcbiAgICAgICAgcGxvdEhpbnQ6ICdVbml2ZXJzYWwgc3BlZWQgbGltaXQgb2YgbGlnaHQ6IDMwMCwwMDAga20vcycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2RvcF9oYicsXG4gICAgICAgIGxhYmVsOiAnTGFiIFJlc3QgSC1cdTAzQjInLFxuICAgICAgICB2YWx1ZVRleHQ6ICc0ODYuMSBubScsXG4gICAgICAgIG51bWVyaWNWYWx1ZTogNDg2LjEsXG4gICAgICAgIHVuaXQ6ICdubScsXG4gICAgICAgIHBsb3RBbmNob3I6IHsgeDogMC4zMywgeTogMC4zNCB9LFxuICAgICAgICBwbG90SGludDogJ0N5YW4gSHlkcm9nZW4tYmV0YSBsaW5lICg0ODYuMSBubSlcdTIwMTRtYXRjaCB0aGUgcmVkIEgtXHUwM0IxIHBhaXIgaW5zdGVhZCEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlc3VsdFZhbHVlVGV4dDogJ3ogPSAwLjE1OCAgXHUyMTkyICA0Nyw0MDAga20vcycsXG4gICAgcmVzdWx0TWF0aFN0ZXBzOiAneiA9ICg3NjAuMCBcdTIyMTIgNjU2LjMpIFx1MDBGNyA2NTYuMyA9IDAuMTU4ICB8ICB2ID0gMzAwLDAwMCBcdTAwRDcgMC4xNTggPSA0Nyw0MDAga20vcycsXG4gICAgcmVzdWx0SW5zaWdodDpcbiAgICAgICdRdWFzYXIgM0MgMjczIGlzIHJhY2luZyBhd2F5IGF0IG5lYXJseSAxNiUgdGhlIHNwZWVkIG9mIGxpZ2h0XHUyMDE0b3ZlciAyLjQgYmlsbGlvbiBsaWdodC15ZWFycyBhd2F5LCBjYXJyaWVkIG91dHdhcmQgYnkgdGhlIGV4cGFuZGluZyB1bml2ZXJzZSEnLFxuICAgIHN0YW1wTmFtZTogJ1JlZHNoaWZ0IEhvcml6b24gU3RhbXAnLFxuICAgIHN0YW1wUGF0aDogJ2Fzc2V0cy9iYWRnZXMvc3RhbXBfZG9wcGxlci5wbmcnLFxuICAgIGNvbmNlcHRFeWVicm93OiAnTUlTU0lPTiA0IFx1MjAyMiBFWFBBTkRJTkcgVU5JVkVSU0UnLFxuICAgIGNvbmNlcHRUaXRsZTogJ0RvcHBsZXIgUmVkc2hpZnQ6IENsb2NraW5nIERpc3RhbnQgUXVhc2FycycsXG4gICAgY29uY2VwdEJvZHk6XG4gICAgICAnSnVzdCBsaWtlIGEgcGFzc2luZyBzaXJlbiBsb3dlcnMgaW4gcGl0Y2ggYXMgaXQgbW92ZXMgYXdheSwgbGlnaHQgZnJvbSBhIHJlY2VkaW5nIGdhbGF4eSBzdHJldGNoZXMgdG8gbG9uZ2VyLCByZWRkZXIgd2F2ZWxlbmd0aHMhIENvbXBhcmluZyBhIGtub3duIGNoZW1pY2FsIGZpbmdlcnByaW50IChcdTAzQkJcdTIwODApIHRvIHRoZSBzaGlmdGVkIGxpZ2h0IChcdTAzQkJfb2JzKSB0ZWxscyB1cyBpdHMgcmVkc2hpZnQgKHopIGFuZCBzcGVlZCAodikuJyxcbiAgICBnbG9zc2FyeTogW1xuICAgICAge1xuICAgICAgICB0ZXJtOiAnXHUwM0JCXHUyMDgwIChSZXN0IFdhdmVsZW5ndGgpJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ1doZXJlIGFuIGVsZW1lbnRcdTIwMTlzIHNwZWN0cmFsIGxpbmUgYXBwZWFycyBpbiBhIHN0aWxsIGxhYm9yYXRvcnkgb24gRWFydGguJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdcdTAzQkJfb2JzIChPYnNlcnZlZCBXYXZlbGVuZ3RoKScsXG4gICAgICAgIGRlZmluaXRpb246ICdXaGVyZSBvdXIgdGVsZXNjb3BlIGFjdHVhbGx5IGRldGVjdHMgdGhhdCBzYW1lIGxpbmUgYWZ0ZXIgc3BhY2Ugc3RyZXRjaGVzIHRoZSBsaWdodC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGVybTogJ3ogKFJlZHNoaWZ0KSAmIGMnLFxuICAgICAgICBkZWZpbml0aW9uOiAneiA9IChcdTAzQkJfb2JzIFx1MjIxMiBcdTAzQkJcdTIwODApIC8gXHUwM0JCXHUyMDgwIG1lYXN1cmVzIHRoZSBzdHJldGNoIGZyYWN0aW9uOyBtdWx0aXBseSBieSBjICgzMDAsMDAwIGttL3MpIHRvIGdldCBzcGVlZC4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldEFzdHJvbm9tZXJSYW5rKHN0YW1wc0Vhcm5lZDogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKHN0YW1wc0Vhcm5lZCA+PSA0KSByZXR1cm4gJ0NoaWVmIEFzdHJvcGh5c2ljaXN0JztcbiAgaWYgKHN0YW1wc0Vhcm5lZCA9PT0gMykgcmV0dXJuICdPcmJpdGFsIENhcnRvZ3JhcGhlcic7XG4gIGlmIChzdGFtcHNFYXJuZWQgPT09IDIpIHJldHVybiAnU3RlbGxhciBBbmFseXN0JztcbiAgaWYgKHN0YW1wc0Vhcm5lZCA9PT0gMSkgcmV0dXJuICdTcGVjdHJhbCBBcHByZW50aWNlJztcbiAgcmV0dXJuICdPYnNlcnZhdG9yeSBJbnRlcm4nO1xufVxuIiwgImltcG9ydCB0eXBlIHsgRGF0YUNoaXBEZWYsIE1pc3Npb25EZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBQbG90SG92ZXJJbmZvIHtcbiAgY2hpcDogRGF0YUNoaXBEZWY7XG4gIHB4OiBudW1iZXI7XG4gIHB5OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBUZWxlc2NvcGVQbG90UmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSAzMDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gMjIwO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIG1pc3Npb246IE1pc3Npb25EZWYgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZENoaXBJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZENoaXBJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgb25Ob2RlU2VsZWN0OiAoY2hpcElkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25Ib3ZlckNoYW5nZTogKGluZm86IFBsb3RIb3ZlckluZm8gfCBudWxsKSA9PiB2b2lkO1xuICBwcml2YXRlIG5vZGVQb3NpdGlvbnM6IEFycmF5PHsgY2hpcDogRGF0YUNoaXBEZWY7IHg6IG51bWJlcjsgeTogbnVtYmVyOyByOiBudW1iZXIgfT4gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LFxuICAgIG9uTm9kZVNlbGVjdDogKGNoaXBJZDogc3RyaW5nKSA9PiB2b2lkLFxuICAgIG9uSG92ZXJDaGFuZ2U6IChpbmZvOiBQbG90SG92ZXJJbmZvIHwgbnVsbCkgPT4gdm9pZCxcbiAgKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY29udGV4dCBmb3IgdGVsZXNjb3BlIHBsb3QnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5vbk5vZGVTZWxlY3QgPSBvbk5vZGVTZWxlY3Q7XG4gICAgdGhpcy5vbkhvdmVyQ2hhbmdlID0gb25Ib3ZlckNoYW5nZTtcblxuICAgIHRoaXMuYmluZFBvaW50ZXJFdmVudHMoKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldE1pc3Npb24obWlzc2lvbjogTWlzc2lvbkRlZik6IHZvaWQge1xuICAgIHRoaXMubWlzc2lvbiA9IG1pc3Npb247XG4gICAgdGhpcy5ob3ZlcmVkQ2hpcElkID0gbnVsbDtcbiAgICB0aGlzLm9uSG92ZXJDaGFuZ2UobnVsbCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2VsZWN0ZWRDaGlwKGNoaXBJZDogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRDaGlwSWQgPSBjaGlwSWQ7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAocmVjdC53aWR0aCA8IDEwIHx8IHJlY3QuaGVpZ2h0IDwgMTApIHJldHVybjtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gcmVjdC53aWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHJlY3QuaGVpZ2h0O1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kUG9pbnRlckV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBmaW5kSGl0ID0gKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIGNvbnN0IHkgPSBjbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICBsZXQgY2xvc2VzdDogeyBjaGlwOiBEYXRhQ2hpcERlZjsgeDogbnVtYmVyOyB5OiBudW1iZXI7IGRpc3Q6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gICAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5ub2RlUG9zaXRpb25zKSB7XG4gICAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHggLSBub2RlLngsIHkgLSBub2RlLnkpO1xuICAgICAgICBpZiAoZCA8PSBNYXRoLm1heCgyNiwgbm9kZS5yICsgMTQpICYmICghY2xvc2VzdCB8fCBkIDwgY2xvc2VzdC5kaXN0KSkge1xuICAgICAgICAgIGNsb3Nlc3QgPSB7IGNoaXA6IG5vZGUuY2hpcCwgeDogbm9kZS54LCB5OiBub2RlLnksIGRpc3Q6IGQgfTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuIGNsb3Nlc3Q7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IGhpdCA9IGZpbmRIaXQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgdGhpcy5ob3ZlcmVkQ2hpcElkID0gaGl0ID8gaGl0LmNoaXAuaWQgOiBudWxsO1xuICAgICAgdGhpcy5vbkhvdmVyQ2hhbmdlKGhpdCA/IHsgY2hpcDogaGl0LmNoaXAsIHB4OiBoaXQueCwgcHk6IGhpdC55IH0gOiBudWxsKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICAgIHRoaXMuaG92ZXJlZENoaXBJZCA9IG51bGw7XG4gICAgICB0aGlzLm9uSG92ZXJDaGFuZ2UobnVsbCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBjb25zdCBoaXQgPSBmaW5kSGl0KGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmIChoaXQpIHtcbiAgICAgICAgdGhpcy5vbk5vZGVTZWxlY3QoaGl0LmNoaXAuaWQpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubWlzc2lvbikgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcbiAgICB0aGlzLm5vZGVQb3NpdGlvbnMgPSBbXTtcblxuICAgIC8vIEJhY2tncm91bmQgZ3JpZFxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDgwZTFmJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICB0aGlzLmRyYXdTdWJ0bGVHcmlkKGN0eCwgdywgaCk7XG5cbiAgICBzd2l0Y2ggKHRoaXMubWlzc2lvbi5pZCkge1xuICAgICAgY2FzZSAnd2llbic6XG4gICAgICAgIHRoaXMuZHJhd1dpZW5QbG90KGN0eCwgdywgaCwgdGhpcy5taXNzaW9uKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzdGVmYW4nOlxuICAgICAgICB0aGlzLmRyYXdTdGVmYW5QbG90KGN0eCwgdywgaCwgdGhpcy5taXNzaW9uKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdrZXBsZXInOlxuICAgICAgICB0aGlzLmRyYXdLZXBsZXJQbG90KGN0eCwgdywgaCwgdGhpcy5taXNzaW9uKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdkb3BwbGVyJzpcbiAgICAgICAgdGhpcy5kcmF3RG9wcGxlclBsb3QoY3R4LCB3LCBoLCB0aGlzLm1pc3Npb24pO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdWJ0bGVHcmlkKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDExMCwgMTY1LCAyNTUsIDAuMDkpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBzdGVwWCA9IE1hdGgubWF4KDM2LCB3IC8gOCk7XG4gICAgY29uc3Qgc3RlcFkgPSBNYXRoLm1heCgzMiwgaCAvIDUpO1xuICAgIGZvciAobGV0IHggPSBzdGVwWDsgeCA8IHc7IHggKz0gc3RlcFgpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gc3RlcFk7IHkgPCBoOyB5ICs9IHN0ZXBZKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdJbnRlcmFjdGl2ZU1hcmtlcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjaGlwOiBEYXRhQ2hpcERlZixcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgbGFiZWxUZXh0OiBzdHJpbmcsXG4gICAgbGFiZWxPZmZzZXQ6IHsgZHg6IG51bWJlcjsgZHk6IG51bWJlciB9ID0geyBkeDogMTIsIGR5OiAtMTAgfSxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5ub2RlUG9zaXRpb25zLnB1c2goeyBjaGlwLCB4LCB5LCByOiAxMCB9KTtcbiAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zZWxlY3RlZENoaXBJZCA9PT0gY2hpcC5pZDtcbiAgICBjb25zdCBpc0hvdmVyZWQgPSB0aGlzLmhvdmVyZWRDaGlwSWQgPT09IGNoaXAuaWQ7XG4gICAgY29uc3QgcHVsc2UgPSAxICsgMC4xNCAqIE1hdGguc2luKHRoaXMudGltZSAqIDQuMik7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIE91dGVyIHB1bHNlIHJpbmdcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc1NlbGVjdGVkID8gJyNmZmJlNTUnIDogY29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGlzU2VsZWN0ZWQgfHwgaXNIb3ZlcmVkID8gMi41IDogMS42O1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IGlzU2VsZWN0ZWQgfHwgaXNIb3ZlcmVkID8gMC45NSA6IDAuNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCAoaXNTZWxlY3RlZCA/IDEzIDogMTApICogcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBDb3JlIGdsb3dpbmcgZG90XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICBjdHguZmlsbFN0eWxlID0gaXNTZWxlY3RlZCA/ICcjZmZiZTU1JyA6IGNvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHgsIHksIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDcmlzcCBsYWJlbCBwaWxsXG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGNvbnN0IHRleHRXID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsVGV4dCkud2lkdGg7XG4gICAgY29uc3QgcGFkWCA9IDY7XG4gICAgY29uc3QgYm94VyA9IHRleHRXICsgcGFkWCAqIDI7XG4gICAgY29uc3QgYm94SCA9IDIwO1xuICAgIGxldCBieCA9IHggKyBsYWJlbE9mZnNldC5keDtcbiAgICBsZXQgYnkgPSB5ICsgbGFiZWxPZmZzZXQuZHkgLSBib3hIIC8gMjtcbiAgICBieCA9IE1hdGgubWF4KDYsIE1hdGgubWluKHRoaXMud2lkdGggLSBib3hXIC0gNiwgYngpKTtcbiAgICBieSA9IE1hdGgubWF4KDYsIE1hdGgubWluKHRoaXMuaGVpZ2h0IC0gYm94SCAtIDYsIGJ5KSk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTEsIDE2LCAzMywgMC45KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZCA/ICcjZmZiZTU1JyA6IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBieCwgYnksIGJveFcsIGJveEgsIDUpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsVGV4dCwgYnggKyBwYWRYLCBieSArIGJveEggLyAyICsgMC41KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcgLSByLCB5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSwgeCArIHcsIHkgKyByKTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgciwgeSArIGgpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHkgKyBoLCB4LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHksIHggKyByLCB5KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cblxuICAvKiA9PT09PT09PT09PT09PT09PT09PSBNSVNTSU9OIDE6IFdJRU4nUyBMQVcgPT09PT09PT09PT09PT09PT09PT0gKi9cbiAgcHJpdmF0ZSBkcmF3V2llblBsb3QoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHc6IG51bWJlciwgaDogbnVtYmVyLCBtaXNzaW9uOiBNaXNzaW9uRGVmKTogdm9pZCB7XG4gICAgY29uc3QgcGFkTCA9IDQ0O1xuICAgIGNvbnN0IHBhZFIgPSAyMDtcbiAgICBjb25zdCBwYWRUID0gMjI7XG4gICAgY29uc3QgcGFkQiA9IDM0O1xuICAgIGNvbnN0IHBsb3RXID0gdyAtIHBhZEwgLSBwYWRSO1xuICAgIGNvbnN0IHBsb3RIID0gaCAtIHBhZFQgLSBwYWRCO1xuXG4gICAgLy8gVmlzaWJsZSBsaWdodCByYWluYm93IHZlcnRpY2FsIGJhbmQgKDM4MCBubSB0byA3NTAgbm0gb3V0IG9mIDEwMC4uMTEwMCBubSlcbiAgICBjb25zdCBubVRvWCA9IChubTogbnVtYmVyKSA9PiBwYWRMICsgKChubSAtIDEwMCkgLyAxMDAwKSAqIHBsb3RXO1xuICAgIGNvbnN0IHZpc1gxID0gbm1Ub1goMzgwKTtcbiAgICBjb25zdCB2aXNYMiA9IG5tVG9YKDc1MCk7XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCh2aXNYMSwgMCwgdmlzWDIsIDApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDEzOSwgOTIsIDI0NiwgMC4yNSknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjI1LCAncmdiYSg1OSwgMTMwLCAyNDYsIDAuMjUpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgzNCwgMTk3LCA5NCwgMC4yMiknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjc1LCAncmdiYSgyNTAsIDIwNCwgMjEsIDAuMjQpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjM5LCA2OCwgNjgsIDAuMjYpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KHZpc1gxLCBwYWRULCB2aXNYMiAtIHZpc1gxLCBwbG90SCk7XG5cbiAgICAvLyBWaXNpYmxlIGJhbmQgbGFiZWxcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwyNTUsMjU1LDAuNTUpJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdWSVNJQkxFIExJR0hUJywgKHZpc1gxICsgdmlzWDIpICogMC41LCBwYWRUICsgMTMpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG5cbiAgICAvLyBBeGVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxODQsIDI1NSwgMC41KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRMLCBwYWRUKTtcbiAgICBjdHgubGluZVRvKHBhZEwsIHBhZFQgKyBwbG90SCk7XG4gICAgY3R4LmxpbmVUbyhwYWRMICsgcGxvdFcsIHBhZFQgKyBwbG90SCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQXhpcyBjYXB0aW9uc1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzllYjNkNic7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBmb3IgKGNvbnN0IG5tIG9mIFsyMDAsIDQwMCwgNjAwLCA4MDAsIDEwMDBdKSB7XG4gICAgICBjb25zdCB0eCA9IG5tVG9YKG5tKTtcbiAgICAgIGN0eC5maWxsVGV4dChgJHtubX1gLCB0eCwgcGFkVCArIHBsb3RIICsgMTUpO1xuICAgIH1cbiAgICBjdHguZmlsbFRleHQoJ1dhdmVsZW5ndGggKG5tKScsIHBhZEwgKyBwbG90VyAqIDAuNSwgaCAtIDUpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSgxNCwgcGFkVCArIHBsb3RIICogMC41KTtcbiAgICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gICAgY3R4LmZpbGxUZXh0KCdCcmlnaHRuZXNzJywgMCwgMCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuXG4gICAgLy8gQmxhY2tib2R5IFBsYW5jay1saWtlIGN1cnZlIHBlYWtpbmcgY2xlYW5seSBhdCAyNjQgbm0gKFQgPSAxMCw5NzcgSylcbiAgICBjb25zdCBpbnRlbnNpdHlBdCA9IChubTogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBUID0gMTA5Nzc7XG4gICAgICBjb25zdCBjMiA9IDEuNDM4OGU3OyAvLyBubSAqIEtcbiAgICAgIGNvbnN0IHZhbCA9IE1hdGgucG93KDI2NCAvIG5tLCA1KSAqIChNYXRoLmV4cChjMiAvICgyNjQgKiBUKSkgLSAxKSAvIChNYXRoLmV4cChjMiAvIChubSAqIFQpKSAtIDEpO1xuICAgICAgcmV0dXJuIE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHZhbCkpO1xuICAgIH07XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBzYW1wbGVzID0gOTA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2FtcGxlczsgaSsrKSB7XG4gICAgICBjb25zdCBubSA9IDExMCArICg5ODAgKiBpKSAvIHNhbXBsZXM7XG4gICAgICBjb25zdCB4ID0gbm1Ub1gobm0pO1xuICAgICAgY29uc3QgeSA9IHBhZFQgKyBwbG90SCAtIGludGVuc2l0eUF0KG5tKSAqIChwbG90SCAqIDAuODYpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzhlMGZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguc2hhZG93Q29sb3IgPSAnIzM4ZTBmZic7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFZlcnRpY2FsIGRhc2hlZCBndWlkZSBhdCBwZWFrICgyNjQgbm0pXG4gICAgY29uc3QgcGVha1ggPSBubVRvWCgyNjQpO1xuICAgIGNvbnN0IHBlYWtZID0gcGFkVCArIHBsb3RIIC0gaW50ZW5zaXR5QXQoMjY0KSAqIChwbG90SCAqIDAuODYpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDIyNCwgMjU1LCAwLjY1KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocGVha1gsIHBlYWtZKTtcbiAgICBjdHgubGluZVRvKHBlYWtYLCBwYWRUICsgcGxvdEgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gUHVsc2luZyBibHVlLXdoaXRlIFJpZ2VsIHN0YXIgcHJldmlldyBpbiB1cHBlci1yaWdodCBjb3JuZXJcbiAgICBjb25zdCBzdGFyWCA9IHBhZEwgKyBwbG90VyAtIDM0O1xuICAgIGNvbnN0IHN0YXJZID0gcGFkVCArIDMwO1xuICAgIGNvbnN0IGdsb3dSID0gMjAgKyAzICogTWF0aC5zaW4odGhpcy50aW1lICogMyk7XG4gICAgY29uc3Qgc2cgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoc3RhclgsIHN0YXJZLCAyLCBzdGFyWCwgc3RhclksIGdsb3dSKTtcbiAgICBzZy5hZGRDb2xvclN0b3AoMCwgJyNmZmZmZmYnKTtcbiAgICBzZy5hZGRDb2xvclN0b3AoMC4zNSwgJyM5M2U1ZmYnKTtcbiAgICBzZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDIyNCwgMjU1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzZztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhzdGFyWCwgc3RhclksIGdsb3dSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEludGVyYWN0aXZlIHBsb3Qgbm9kZXMgZm9yIG1lYXN1cmFibGUgY2hpcHNcbiAgICBjb25zdCBwZWFrQ2hpcCA9IG1pc3Npb24uY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gJ3dpZW5fcGVhaycpO1xuICAgIGNvbnN0IHZpc0NoaXAgPSBtaXNzaW9uLmNoaXBzLmZpbmQoKGMpID0+IGMuaWQgPT09ICd3aWVuX3ZpcycpO1xuICAgIGNvbnN0IGlyQ2hpcCA9IG1pc3Npb24uY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gJ3dpZW5faXInKTtcblxuICAgIGlmIChwZWFrQ2hpcCkge1xuICAgICAgdGhpcy5kcmF3SW50ZXJhY3RpdmVNYXJrZXIoY3R4LCBwZWFrQ2hpcCwgcGVha1gsIHBlYWtZLCAnIzM4ZTBmZicsICdQRUFLOiAyNjQgbm0nLCB7IGR4OiAxMiwgZHk6IC00IH0pO1xuICAgIH1cbiAgICBpZiAodmlzQ2hpcCkge1xuICAgICAgY29uc3QgdnggPSBubVRvWCg1NTApO1xuICAgICAgY29uc3QgdnkgPSBwYWRUICsgcGxvdEggLSBpbnRlbnNpdHlBdCg1NTApICogKHBsb3RIICogMC44Nik7XG4gICAgICB0aGlzLmRyYXdJbnRlcmFjdGl2ZU1hcmtlcihjdHgsIHZpc0NoaXAsIHZ4LCB2eSwgJyMzNGQzOTknLCAnNTUwIG5tJywgeyBkeDogMTAsIGR5OiAtMTIgfSk7XG4gICAgfVxuICAgIGlmIChpckNoaXApIHtcbiAgICAgIGNvbnN0IGl4ID0gbm1Ub1goOTIwKTtcbiAgICAgIGNvbnN0IGl5ID0gcGFkVCArIHBsb3RIIC0gaW50ZW5zaXR5QXQoOTIwKSAqIChwbG90SCAqIDAuODYpO1xuICAgICAgdGhpcy5kcmF3SW50ZXJhY3RpdmVNYXJrZXIoY3R4LCBpckNoaXAsIGl4LCBpeSwgJyNmYjcxODUnLCAnOTIwIG5tJywgeyBkeDogLTcyLCBkeTogLTE0IH0pO1xuICAgIH1cbiAgfVxuXG4gIC8qID09PT09PT09PT09PT09PT09PT09IE1JU1NJT04gMjogU1RFRkFOLUJPTFRaTUFOTiA9PT09PT09PT09PT09PT09PT09PSAqL1xuICBwcml2YXRlIGRyYXdTdGVmYW5QbG90KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB3OiBudW1iZXIsIGg6IG51bWJlciwgbWlzc2lvbjogTWlzc2lvbkRlZik6IHZvaWQge1xuICAgIGNvbnN0IHBhZEwgPSA0NDtcbiAgICBjb25zdCBwYWRSID0gMjI7XG4gICAgY29uc3QgcGFkVCA9IDIyO1xuICAgIGNvbnN0IHBhZEIgPSAzMjtcbiAgICBjb25zdCBwbG90VyA9IHcgLSBwYWRMIC0gcGFkUjtcbiAgICBjb25zdCBwbG90SCA9IGggLSBwYWRUIC0gcGFkQjtcblxuICAgIC8vIEF4ZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDE5MCwgODUsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBhZEwsIHBhZFQpO1xuICAgIGN0eC5saW5lVG8ocGFkTCwgcGFkVCArIHBsb3RIKTtcbiAgICBjdHgubGluZVRvKHBhZEwgKyBwbG90VywgcGFkVCArIHBsb3RIKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyM5ZWIzZDYnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdTdXJmYWNlIFRlbXBlcmF0dXJlIFQgKEspIFx1MjE5MicsIHBhZEwgKyBwbG90VyAqIDAuNSwgaCAtIDgpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSgxNCwgcGFkVCArIHBsb3RIICogMC41KTtcbiAgICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gICAgY3R4LmZpbGxUZXh0KCdSYWRpdXMgUicsIDAsIDApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcblxuICAgIC8vIERyYXcgcmVmZXJlbmNlIHN0YXJzOiBQcm94aW1hIENlbnRhdXJpIChjb29sIHNtYWxsKSwgU3VuIChtZWRpdW0geWVsbG93KSwgU2lyaXVzIEEgKGhvdCBsYXJnZSBibHVlLXdoaXRlKVxuICAgIGNvbnN0IGRyYXdTdGFyT3JiID0gKFxuICAgICAgeDogbnVtYmVyLFxuICAgICAgeTogbnVtYmVyLFxuICAgICAgY29yZVI6IG51bWJlcixcbiAgICAgIGNJbm5lcjogc3RyaW5nLFxuICAgICAgY091dGVyOiBzdHJpbmcsXG4gICAgICB0aXRsZTogc3RyaW5nLFxuICAgICAgaGlnaGxpZ2h0OiBib29sZWFuLFxuICAgICkgPT4ge1xuICAgICAgY29uc3QgcHVsc2UgPSBoaWdobGlnaHQgPyAxICsgMC4wOCAqIE1hdGguc2luKHRoaXMudGltZSAqIDMuNCkgOiAxO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh4LCB5LCBjb3JlUiAqIDAuMiwgeCwgeSwgY29yZVIgKiAyLjQgKiBwdWxzZSk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMC4zNSwgY0lubmVyKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDEsIGNPdXRlcik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgY29yZVIgKiAyLjQgKiBwdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgaWYgKGhpZ2hsaWdodCkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDE5MCwgODUsIDAuNyknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHgsIHksIGNvcmVSICogMS42NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICB9XG5cbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2VlZjVmZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQodGl0bGUsIHgsIHkgKyBjb3JlUiAqIDEuOSArIDEyKTtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgfTtcblxuICAgIGNvbnN0IHByb3hYID0gcGFkTCArIHBsb3RXICogMC4xNjtcbiAgICBjb25zdCBwcm94WSA9IHBhZFQgKyBwbG90SCAqIDAuNzY7XG4gICAgZHJhd1N0YXJPcmIocHJveFgsIHByb3hZLCA4LCAnI2ZiNzE4NScsICdyZ2JhKDI1MSwxMTMsMTMzLDApJywgJ1Byb3hpbWEgKDMsMDQwIEspJywgZmFsc2UpO1xuXG4gICAgY29uc3Qgc3VuWCA9IHBhZEwgKyBwbG90VyAqIDAuNDQ7XG4gICAgY29uc3Qgc3VuWSA9IHBhZFQgKyBwbG90SCAqIDAuNTQ7XG4gICAgZHJhd1N0YXJPcmIoc3VuWCwgc3VuWSwgMTUsICcjZmZiZTU1JywgJ3JnYmEoMjU1LDE5MCw4NSwwKScsICdTdW4gKFJlZiknLCBmYWxzZSk7XG5cbiAgICBjb25zdCBzaXJpdXNYID0gcGFkTCArIHBsb3RXICogMC43NDtcbiAgICBjb25zdCBzaXJpdXNZID0gcGFkVCArIHBsb3RIICogMC4zMjtcbiAgICBkcmF3U3Rhck9yYihzaXJpdXNYLCBzaXJpdXNZLCAyMiwgJyM5M2U1ZmYnLCAncmdiYSg1NiwyMjQsMjU1LDApJywgJ1RBUkdFVDogU0lSSVVTIEEnLCB0cnVlKTtcblxuICAgIC8vIEludGVyYWN0aXZlIG1hcmtlcnNcbiAgICBjb25zdCByQ2hpcCA9IG1pc3Npb24uY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gJ3NiX3JhZGl1cycpO1xuICAgIGNvbnN0IHRDaGlwID0gbWlzc2lvbi5jaGlwcy5maW5kKChjKSA9PiBjLmlkID09PSAnc2JfdGVtcCcpO1xuICAgIGNvbnN0IHN1bkNoaXAgPSBtaXNzaW9uLmNoaXBzLmZpbmQoKGMpID0+IGMuaWQgPT09ICdzYl9zdW5fdCcpO1xuXG4gICAgaWYgKHJDaGlwKSB7XG4gICAgICB0aGlzLmRyYXdJbnRlcmFjdGl2ZU1hcmtlcihjdHgsIHJDaGlwLCBzaXJpdXNYIC0gMjQsIHNpcml1c1kgLSAxMiwgJyMzOGUwZmYnLCAnUiA9IDEuMTlcdTAwRDcxMFx1MjA3OSBtJywge1xuICAgICAgICBkeDogLTEyNCxcbiAgICAgICAgZHk6IC0xMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBpZiAodENoaXApIHtcbiAgICAgIHRoaXMuZHJhd0ludGVyYWN0aXZlTWFya2VyKGN0eCwgdENoaXAsIHNpcml1c1ggKyAyMiwgc2lyaXVzWSArIDgsICcjZmZiZTU1JywgJ1QgPSA5LDk0MCBLJywge1xuICAgICAgICBkeDogLTEwOCxcbiAgICAgICAgZHk6IDMyLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmIChzdW5DaGlwKSB7XG4gICAgICB0aGlzLmRyYXdJbnRlcmFjdGl2ZU1hcmtlcihjdHgsIHN1bkNoaXAsIHN1blgsIHN1blkgLSAxOCwgJyNmZGU2OGEnLCAnU3VuOiA1LDc3OCBLJywge1xuICAgICAgICBkeDogLTQyLFxuICAgICAgICBkeTogLTE4LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLyogPT09PT09PT09PT09PT09PT09PT0gTUlTU0lPTiAzOiBLRVBMRVInUyBUSElSRCBMQVcgPT09PT09PT09PT09PT09PT09PT0gKi9cbiAgcHJpdmF0ZSBkcmF3S2VwbGVyUGxvdChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIsIG1pc3Npb246IE1pc3Npb25EZWYpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHcgKiAwLjQ4O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNTI7XG4gICAgY29uc3QgcnggPSBNYXRoLm1pbih3ICogMC4zNiwgMTc1KTtcbiAgICBjb25zdCByeSA9IE1hdGgubWluKGggKiAwLjM0LCA4Nik7XG4gICAgY29uc3QgZm9jYWxTaGlmdCA9IHJ4ICogMC41NTtcbiAgICBjb25zdCBiaFggPSBjeCArIGZvY2FsU2hpZnQ7XG4gICAgY29uc3QgYmhZID0gY3k7XG5cbiAgICAvLyBTZW1pLW1ham9yIGF4aXMgZGFzaGVkIGNhbGlwZXIgYWNyb3NzIGNlbnRlclxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTY3LCAxMzksIDI1MCwgMC42NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3ggLSByeCwgY3kpO1xuICAgIGN0eC5saW5lVG8oY3gsIGN5KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEVsbGlwdGljYWwgb3JiaXQgcGF0aCBvZiBTdGFyIFMyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDIyNCwgMjU1LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKGN4LCBjeSwgcngsIHJ5LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gR2xvd2luZyBTYWdpdHRhcml1cyBBKiBCbGFjayBIb2xlICsgYWNjcmV0aW9uIGRpc2tcbiAgICBjb25zdCBhY2NHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGJoWCwgYmhZLCA2LCBiaFgsIGJoWSwgMzIpO1xuICAgIGFjY0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMDAwMDAwJyk7XG4gICAgYWNjR3JhZC5hZGRDb2xvclN0b3AoMC4zMiwgJyMwNDA2MGQnKTtcbiAgICBhY2NHcmFkLmFkZENvbG9yU3RvcCgwLjQ1LCAnI2ZmOWQyZScpO1xuICAgIGFjY0dyYWQuYWRkQ29sb3JTdG9wKDAuNywgJ3JnYmEoMjU1LCAxMzAsIDQwLCAwLjQ1KScpO1xuICAgIGFjY0dyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgMTMwLCA0MCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYWNjR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhiaFgsIGJoWSwgMzIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRXZlbnQgaG9yaXpvbiBibGFjayBjb3JlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDIwNDBhJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhiaFgsIGJoWSwgOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmJlNTUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmYmU1NSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnU2dyIEEqJywgYmhYLCBiaFkgKyAyNik7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcblxuICAgIC8vIEFuaW1hdGVkIG9yYml0aW5nIFN0YXIgUzIgKGFjY2VsZXJhdGVzIG5lYXIgcGVyaWFwc2lzISlcbiAgICBjb25zdCBvcmJpdEFuZ2xlID0gdGhpcy50aW1lICogMS4xO1xuICAgIGNvbnN0IHN0YXJYID0gY3ggKyBNYXRoLmNvcyhvcmJpdEFuZ2xlKSAqIHJ4O1xuICAgIGNvbnN0IHN0YXJZID0gY3kgKyBNYXRoLnNpbihvcmJpdEFuZ2xlKSAqIHJ5O1xuXG4gICAgY29uc3QgczJHbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHN0YXJYLCBzdGFyWSwgMSwgc3RhclgsIHN0YXJZLCAxNCk7XG4gICAgczJHbG93LmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgIHMyR2xvdy5hZGRDb2xvclN0b3AoMC40LCAnIzM4ZTBmZicpO1xuICAgIHMyR2xvdy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDIyNCwgMjU1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzMkdsb3c7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoc3RhclgsIHN0YXJZLCAxNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBJbnRlcmFjdGl2ZSBtZWFzdXJlbWVudCBtYXJrZXJzXG4gICAgY29uc3QgYUNoaXAgPSBtaXNzaW9uLmNoaXBzLmZpbmQoKGMpID0+IGMuaWQgPT09ICdrZXBfYScpO1xuICAgIGNvbnN0IHBDaGlwID0gbWlzc2lvbi5jaGlwcy5maW5kKChjKSA9PiBjLmlkID09PSAna2VwX3AnKTtcbiAgICBjb25zdCBybWluQ2hpcCA9IG1pc3Npb24uY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gJ2tlcF9ybWluJyk7XG5cbiAgICBpZiAoYUNoaXApIHtcbiAgICAgIHRoaXMuZHJhd0ludGVyYWN0aXZlTWFya2VyKGN0eCwgYUNoaXAsIGN4IC0gcnggKiAwLjQ4LCBjeSwgJyNhNzhiZmEnLCAnYSA9IDEsMDIwIEFVJywge1xuICAgICAgICBkeDogLTQ2LFxuICAgICAgICBkeTogLTIyLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmIChwQ2hpcCkge1xuICAgICAgdGhpcy5kcmF3SW50ZXJhY3RpdmVNYXJrZXIoY3R4LCBwQ2hpcCwgY3ggLSByeCAqIDAuMzUsIGN5IC0gcnkgKiAwLjksICcjMzhlMGZmJywgJ1AgPSAxNi4wNSB5cicsIHtcbiAgICAgICAgZHg6IDEyLFxuICAgICAgICBkeTogLTQsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKHJtaW5DaGlwKSB7XG4gICAgICB0aGlzLmRyYXdJbnRlcmFjdGl2ZU1hcmtlcihjdHgsIHJtaW5DaGlwLCBjeCArIHJ4LCBjeSwgJyNmYjcxODUnLCAncl9taW46IDEyMCBBVScsIHtcbiAgICAgICAgZHg6IC00OCxcbiAgICAgICAgZHk6IDM2LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLyogPT09PT09PT09PT09PT09PT09PT0gTUlTU0lPTiA0OiBET1BQTEVSIFJFRFNISUZUID09PT09PT09PT09PT09PT09PT09ICovXG4gIHByaXZhdGUgZHJhd0RvcHBsZXJQbG90KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB3OiBudW1iZXIsIGg6IG51bWJlciwgbWlzc2lvbjogTWlzc2lvbkRlZik6IHZvaWQge1xuICAgIGNvbnN0IHBhZEwgPSAyMjtcbiAgICBjb25zdCBwYWRSID0gMjI7XG4gICAgY29uc3QgYmFyVyA9IHcgLSBwYWRMIC0gcGFkUjtcbiAgICBjb25zdCBiYXJIID0gTWF0aC5tYXgoMzAsIE1hdGgubWluKDQ0LCBoICogMC4xOSkpO1xuICAgIGNvbnN0IHRvcFkgPSBoICogMC4yNDtcbiAgICBjb25zdCBib3RZID0gaCAqIDAuNjtcblxuICAgIGNvbnN0IG5tVG9YID0gKG5tOiBudW1iZXIpID0+IHBhZEwgKyAoKG5tIC0gNDAwKSAvIDQyMCkgKiBiYXJXO1xuXG4gICAgY29uc3QgZHJhd1NwZWN0cnVtQmFyID0gKHk6IG51bWJlciwgdGl0bGU6IHN0cmluZykgPT4ge1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjY2ZlMGZmJztcbiAgICAgIGN0eC5maWxsVGV4dCh0aXRsZSwgcGFkTCwgeSAtIDgpO1xuXG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHBhZEwsIDAsIHBhZEwgKyBiYXJXLCAwKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsICcjNGMxZDk1Jyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLjIyLCAnIzI1NjNlYicpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMC40MiwgJyMwNTk2NjknKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNjIsICcjY2E4YTA0Jyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLjgsICcjZGMyNjI2Jyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAnIzQ1MGEwYScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHBhZEwsIHksIGJhclcsIGJhckgsIDYpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwyNTUsMjU1LDAuMjgpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfTtcblxuICAgIGRyYXdTcGVjdHJ1bUJhcih0b3BZLCAnTEFCIFJFU1QgU1BFQ1RSVU0gKEVhcnRoIFJlZmVyZW5jZSknKTtcbiAgICBkcmF3U3BlY3RydW1CYXIoYm90WSwgJ1FVQVNBUiAzQyAyNzMgT0JTRVJWRUQgU1BFQ1RSVU0gKFJlZHNoaWZ0ZWQhKScpO1xuXG4gICAgLy8gU3BlY3RyYWwgbGluZXNcbiAgICBjb25zdCB4SGIgPSBubVRvWCg0ODYuMSk7XG4gICAgY29uc3QgeFJlc3QgPSBubVRvWCg2NTYuMyk7XG4gICAgY29uc3QgeE9icyA9IG5tVG9YKDc2MC4wKTtcblxuICAgIGNvbnN0IGRyYXdTcGVjdHJhbExpbmUgPSAoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpID0+IHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHkgKyAyKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgeSArIGJhckggLSAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfTtcblxuICAgIGRyYXdTcGVjdHJhbExpbmUoeEhiLCB0b3BZLCAnIzM4ZTBmZicpO1xuICAgIGRyYXdTcGVjdHJhbExpbmUoeFJlc3QsIHRvcFksICcjZmY2YjZiJyk7XG4gICAgZHJhd1NwZWN0cmFsTGluZSh4T2JzLCBib3RZLCAnI2ZmM2I1YycpO1xuXG4gICAgLy8gR2xvd2luZyByZWRzaGlmdCBzaGlmdCBhcnJvdyBjb25uZWN0aW5nIFx1MDNCQlx1MjA4MCB0byBcdTAzQkJfb2JzXG4gICAgY29uc3QgbWlkWSA9ICh0b3BZICsgYmFySCArIGJvdFkpICogMC41O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmJlNTUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgM10pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHhSZXN0LCB0b3BZICsgYmFySCArIDIpO1xuICAgIGN0eC5saW5lVG8oeFJlc3QsIG1pZFkpO1xuICAgIGN0eC5saW5lVG8oeE9icywgbWlkWSk7XG4gICAgY3R4LmxpbmVUbyh4T2JzLCBib3RZIC0gNCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZiZTU1JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdSRURTSElGVCBcdTAzOTRcdTAzQkIgXHUyMTkyJywgKHhSZXN0ICsgeE9icykgKiAwLjUsIG1pZFkgLSA2KTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBTY2FsZSBmb290ZXJcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOWViM2Q2JztcbiAgICBmb3IgKGNvbnN0IG5tIG9mIFs0NTAsIDU1MCwgNjUwLCA3NTBdKSB7XG4gICAgICBjdHguZmlsbFRleHQoYCR7bm19IG5tYCwgbm1Ub1gobm0pIC0gMTgsIGJvdFkgKyBiYXJIICsgMTYpO1xuICAgIH1cblxuICAgIC8vIEludGVyYWN0aXZlIG1hcmtlcnNcbiAgICBjb25zdCByZXN0Q2hpcCA9IG1pc3Npb24uY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gJ2RvcF9yZXN0Jyk7XG4gICAgY29uc3Qgb2JzQ2hpcCA9IG1pc3Npb24uY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gJ2RvcF9vYnMnKTtcbiAgICBjb25zdCBoYkNoaXAgPSBtaXNzaW9uLmNoaXBzLmZpbmQoKGMpID0+IGMuaWQgPT09ICdkb3BfaGInKTtcblxuICAgIGlmIChyZXN0Q2hpcCkge1xuICAgICAgdGhpcy5kcmF3SW50ZXJhY3RpdmVNYXJrZXIoY3R4LCByZXN0Q2hpcCwgeFJlc3QsIHRvcFkgKyBiYXJIICogMC41LCAnI2ZmYmU1NScsICdcdTAzQkJcdTIwODA6IDY1Ni4zIG5tJywge1xuICAgICAgICBkeDogLTEwMixcbiAgICAgICAgZHk6IC0yLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmIChvYnNDaGlwKSB7XG4gICAgICB0aGlzLmRyYXdJbnRlcmFjdGl2ZU1hcmtlcihjdHgsIG9ic0NoaXAsIHhPYnMsIGJvdFkgKyBiYXJIICogMC41LCAnI2ZiNzE4NScsICdcdTAzQkJfb2JzOiA3NjAuMCBubScsIHtcbiAgICAgICAgZHg6IC0xMjQsXG4gICAgICAgIGR5OiAwLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmIChoYkNoaXApIHtcbiAgICAgIHRoaXMuZHJhd0ludGVyYWN0aXZlTWFya2VyKGN0eCwgaGJDaGlwLCB4SGIsIHRvcFkgKyBiYXJIICogMC41LCAnIzM4ZTBmZicsICdILVx1MDNCMjogNDg2LjEnLCB7XG4gICAgICAgIGR4OiAxMixcbiAgICAgICAgZHk6IDAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbnRlcmZhY2UgU3RhciB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGJhc2VBbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICB0aW50OiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBCdXJzdFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeVN0YXJmaWVsZCB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDE7XG4gIHByaXZhdGUgaGVpZ2h0ID0gMTtcbiAgcHJpdmF0ZSBzdGFyczogU3RhcltdID0gW107XG4gIHByaXZhdGUgYnVyc3RzOiBCdXJzdFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBiZ0ltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZSA9IDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNvbnRleHQgZm9yIHN0YXJmaWVsZCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmdfb2JzZXJ2YXRvcnkucG5nJztcblxuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5zZWVkU3RhcnMoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiBkcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICBwcml2YXRlIHNlZWRTdGFycygpOiB2b2lkIHtcbiAgICBjb25zdCB0aW50cyA9IFsnI2ZmZmZmZicsICcjY2NlOGZmJywgJyNhNWYzZmMnLCAnI2ZkZTY4YScsICcjZGRkNmZlJ107XG4gICAgdGhpcy5zdGFycyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTEwOyBpKyspIHtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHI6IDAuNiArIE1hdGgucmFuZG9tKCkgKiAxLjYsXG4gICAgICAgIGJhc2VBbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjY1LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBzcGVlZDogMC42ICsgTWF0aC5yYW5kb20oKSAqIDEuOCxcbiAgICAgICAgdGludDogdGludHNbaSAlIHRpbnRzLmxlbmd0aF0sXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3Bhd25DZWxlYnJhdGlvbihhY2NlbnRDb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41NTtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC40NTtcbiAgICBjb25zdCBwYWxldHRlID0gW2FjY2VudENvbG9yLCAnI2ZmZmZmZicsICcjZmZiZTU1JywgJyMzNGQzOTknLCAnIzM4ZTBmZiddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDQyICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMjEwO1xuICAgICAgdGhpcy5idXJzdHMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuOSArIE1hdGgucmFuZG9tKCkgKiAwLjcsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBjb2xvcjogcGFsZXR0ZVtpICUgcGFsZXR0ZS5sZW5ndGhdLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmJ1cnN0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuYnVyc3RzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTc7XG4gICAgICBwLnZ5ICo9IDAuOTc7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLmJ1cnN0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyBEZWVwIHNwYWNlIG5hdnkgYmFzZSBmaWxsXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGIxMDIxJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBEcmF3IGlsbHVzdHJhdGVkIG9ic2VydmF0b3J5IGJhY2tkcm9wIGNvdmVyLWZpdHRlZFxuICAgIGlmICh0aGlzLmJnUmVhZHkgJiYgdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBpbWdSYXRpbyA9IHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoIC8gdGhpcy5iZ0ltZy5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld1JhdGlvID0gdyAvIGg7XG4gICAgICBsZXQgZHcgPSB3O1xuICAgICAgbGV0IGRoID0gaDtcbiAgICAgIGxldCBkeCA9IDA7XG4gICAgICBsZXQgZHkgPSAwO1xuICAgICAgaWYgKHZpZXdSYXRpbyA+IGltZ1JhdGlvKSB7XG4gICAgICAgIGR3ID0gdztcbiAgICAgICAgZGggPSB3IC8gaW1nUmF0aW87XG4gICAgICAgIGR5ID0gKGggLSBkaCkgKiAwLjU1O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZGggPSBoO1xuICAgICAgICBkdyA9IGggKiBpbWdSYXRpbztcbiAgICAgICAgZHggPSAodyAtIGR3KSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjcyO1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBkeCwgZHksIGR3LCBkaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBkYXJrIHZpZ25ldHRlIHNvIG9ic2VydmF0b3J5IGJlbmNoIHBhbmVscyBwb3AgY2xlYW5seVxuICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC40NSwgTWF0aC5taW4odywgaCkgKiAwLjIsIHcgKiAwLjUsIGggKiAwLjUsIE1hdGgubWF4KHcsIGgpICogMC43NSk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgxMSwgMTYsIDMzLCAwLjE0KScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNywgMTAsIDIyLCAwLjU4KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB2aWc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gVHdpbmtsaW5nIG11bHRpLWRlcHRoIHN0YXJmaWVsZFxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXJzKSB7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiBzLnNwZWVkICsgcy5waGFzZSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBzLmJhc2VBbHBoYSAqIHR3aW5rbGU7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcy50aW50O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzLnggKiB3LCBzLnkgKiBoLCBzLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICAvLyBDZWxlYnJhdG9yeSBkaXNjb3ZlcnkgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuYnVyc3RzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSAqICgwLjUgKyAwLjUgKiBhbHBoYSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBNaXNzaW9uSWQsIFNhdmVTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdzdGFybGlnaHRfbGFiX3NhdmVfdjEnO1xuY29uc3QgVkFMSURfTUlTU0lPTlMgPSBuZXcgU2V0PE1pc3Npb25JZD4oWyd3aWVuJywgJ3N0ZWZhbicsICdrZXBsZXInLCAnZG9wcGxlciddKTtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZVN0YXRlID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjb21wbGV0ZWRNaXNzaW9uczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHR1dG9yaWFsRG9uZTogZmFsc2UsXG4gIGN1cnJlbnRNaXNzaW9uSW5kZXg6IDAsXG59O1xuXG5mdW5jdGlvbiBzYW5pdGl6ZU1pc3Npb25MaXN0KGlucHV0OiB1bmtub3duKTogTWlzc2lvbklkW10ge1xuICBpZiAoIUFycmF5LmlzQXJyYXkoaW5wdXQpKSByZXR1cm4gW107XG4gIGNvbnN0IG91dDogTWlzc2lvbklkW10gPSBbXTtcbiAgZm9yIChjb25zdCBpdGVtIG9mIGlucHV0KSB7XG4gICAgaWYgKHR5cGVvZiBpdGVtID09PSAnc3RyaW5nJyAmJiBWQUxJRF9NSVNTSU9OUy5oYXMoaXRlbSBhcyBNaXNzaW9uSWQpICYmICFvdXQuaW5jbHVkZXMoaXRlbSBhcyBNaXNzaW9uSWQpKSB7XG4gICAgICBvdXQucHVzaChpdGVtIGFzIE1pc3Npb25JZCk7XG4gICAgfVxuICB9XG4gIHJldHVybiBvdXQ7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkTGFiU2F2ZSgpOiBQcm9taXNlPFNhdmVTdGF0ZT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlU3RhdGU+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cbiAgY29uc3QgaWR4ID0gTnVtYmVyLmlzRmluaXRlKHJhdy5jdXJyZW50TWlzc2lvbkluZGV4KVxuICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oMywgTWF0aC5mbG9vcihyYXcuY3VycmVudE1pc3Npb25JbmRleCBhcyBudW1iZXIpKSlcbiAgICA6IDA7XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBjb21wbGV0ZWRNaXNzaW9uczogc2FuaXRpemVNaXNzaW9uTGlzdChyYXcuY29tcGxldGVkTWlzc2lvbnMpLFxuICAgIHNlZW5Db25jZXB0czogc2FuaXRpemVNaXNzaW9uTGlzdChyYXcuc2VlbkNvbmNlcHRzKSxcbiAgICB0dXRvcmlhbERvbmU6IEJvb2xlYW4ocmF3LnR1dG9yaWFsRG9uZSksXG4gICAgY3VycmVudE1pc3Npb25JbmRleDogaWR4LFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcGVyc2lzdExhYlNhdmUoc3RhdGU6IFNhdmVTdGF0ZSk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIHN0YXRlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJpbmRMYWJBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZVN0YXRlKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+IGdldFNuYXBzaG90KCksIHtcbiAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICBrZXk6IFNBVkVfS0VZLFxuICB9KTtcbn1cbiIsICJpbXBvcnQgeyBsYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgZ2V0QXN0cm9ub21lclJhbmssIE1JU1NJT05TIH0gZnJvbSAnLi9taXNzaW9ucyc7XG5pbXBvcnQgeyBUZWxlc2NvcGVQbG90UmVuZGVyZXIgfSBmcm9tICcuL3Bsb3RSZW5kZXJlcic7XG5pbXBvcnQgeyBPYnNlcnZhdG9yeVN0YXJmaWVsZCB9IGZyb20gJy4vc3RhcmZpZWxkJztcbmltcG9ydCB7IGJpbmRMYWJBdXRvU2F2ZSwgREVGQVVMVF9TQVZFLCBsb2FkTGFiU2F2ZSwgcGVyc2lzdExhYlNhdmUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUgeyBGb3JtdWxhTm9kZSwgR2FtZUhhbmRsZSwgR2FtZVN0YXRlU25hcHNob3QsIE1pc3Npb25EZWYsIFNhdmVTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBieUlkPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oaWQ6IHN0cmluZyk6IFQge1xuICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIERPTSBlbGVtZW50ICMke2lkfWApO1xuICByZXR1cm4gZWwgYXMgVDtcbn1cblxuY2xhc3MgU3RhcmxpZ2h0RXF1YXRpb25MYWIge1xuICBwcml2YXRlIHN0YXJmaWVsZDogT2JzZXJ2YXRvcnlTdGFyZmllbGQ7XG4gIHByaXZhdGUgcGxvdFJlbmRlcmVyOiBUZWxlc2NvcGVQbG90UmVuZGVyZXI7XG5cbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlU3RhdGUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHJpdmF0ZSBjdXJyZW50TWlzc2lvbkluZGV4ID0gMDtcbiAgcHJpdmF0ZSBmaWxsZWRTbG90czogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgbnVsbD4gPSB7fTtcbiAgcHJpdmF0ZSBzbG90U3RhdHVzOiBSZWNvcmQ8c3RyaW5nLCAnbmV1dHJhbCcgfCAnY29ycmVjdCcgfCAnaW5jb3JyZWN0Jz4gPSB7fTtcbiAgcHJpdmF0ZSBzZWxlY3RlZENoaXBJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbWlzc2lvblNvbHZlZCA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDE7IC8vIDE6IHBpY2sgY2hpcCwgMjogcGxhY2UgaW4gc2xvdCwgMzogcHJlc3MgY29tcHV0ZSwgMDogZG9uZVxuICBwcml2YXRlIGNvbmNlcHRNb2RhbE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXNzcG9ydE1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIFBvaW50ZXIgZHJhZyBzdGF0ZVxuICBwcml2YXRlIGRyYWdnaW5nQ2hpcElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRZID0gMDtcbiAgcHJpdmF0ZSBkcmFnTW92ZWQgPSBmYWxzZTtcblxuICAvLyBET00gcmVmc1xuICBwcml2YXRlIHRpdGxlU2NyZWVuID0gYnlJZDxIVE1MRWxlbWVudD4oJ3RpdGxlLXNjcmVlbicpO1xuICBwcml2YXRlIGxhYlNoZWxsID0gYnlJZDxIVE1MRWxlbWVudD4oJ2xhYi1zaGVsbCcpO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydCcpO1xuICBwcml2YXRlIG1pc3Npb25UYWJzRWwgPSBieUlkPEhUTUxFbGVtZW50PignbWlzc2lvbi10YWJzJyk7XG4gIHByaXZhdGUgaGVhZGVyU3RhbXBzRWwgPSBieUlkPEhUTUxFbGVtZW50PignaGVhZGVyLXN0YW1wcycpO1xuICBwcml2YXRlIHBhc3Nwb3J0Q291bnRFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdwYXNzcG9ydC1jb3VudCcpO1xuICBwcml2YXRlIGJ0blBhc3Nwb3J0ID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1wYXNzcG9ydCcpO1xuICBwcml2YXRlIGJ0bkNvbmNlcHQgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNvbmNlcHQnKTtcbiAgcHJpdmF0ZSBidG5NdXRlID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1tdXRlJyk7XG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXIgPSBieUlkPEhUTUxFbGVtZW50PigndHV0b3JpYWwtYmFubmVyJyk7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwQmFkZ2UgPSBieUlkPEhUTUxFbGVtZW50PigndHV0b3JpYWwtc3RlcC1iYWRnZScpO1xuICBwcml2YXRlIHR1dG9yaWFsVGV4dCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCd0dXRvcmlhbC10ZXh0Jyk7XG4gIHByaXZhdGUgYnRuVHV0b3JpYWxTa2lwID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10dXRvcmlhbC1za2lwJyk7XG5cbiAgcHJpdmF0ZSBwbG90VGl0bGVFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdwbG90LXRpdGxlJyk7XG4gIHByaXZhdGUgdGFyZ2V0UmVhZG91dEVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3RhcmdldC1yZWFkb3V0Jyk7XG4gIHByaXZhdGUgcGxvdEhvdmVyQmFkZ2UgPSBieUlkPEhUTUxFbGVtZW50PigncGxvdC1ob3Zlci1iYWRnZScpO1xuICBwcml2YXRlIGNoaXBzVHJheUVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ2NoaXBzLXRyYXknKTtcbiAgcHJpdmF0ZSBjaGlwc0luc3RydWN0aW9uRWwgPSBieUlkPEhUTUxFbGVtZW50PignY2hpcHMtaW5zdHJ1Y3Rpb24nKTtcblxuICBwcml2YXRlIGVxVGl0bGVFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdlcS10aXRsZScpO1xuICBwcml2YXRlIG1pc3Npb25Hb2FsUGlsbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdtaXNzaW9uLWdvYWwtcGlsbCcpO1xuICBwcml2YXRlIG1pc3Npb25Qcm9tcHRFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdtaXNzaW9uLXByb21wdCcpO1xuICBwcml2YXRlIGVxU3ltYm9saWNFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdlcXVhdGlvbi1zeW1ib2xpYycpO1xuICBwcml2YXRlIGVxU2xvdHNSb3dFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdlcXVhdGlvbi1zbG90cy1yb3cnKTtcbiAgcHJpdmF0ZSB0aXBCb3hFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCd0aXAtYm94Jyk7XG4gIHByaXZhdGUgdGlwSWNvbkVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3RpcC1pY29uJyk7XG4gIHByaXZhdGUgdGlwQ29udGVudEVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3RpcC1jb250ZW50Jyk7XG4gIHByaXZhdGUgYnRuQ2xlYXIgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNsZWFyJyk7XG4gIHByaXZhdGUgYnRuQ29tcHV0ZSA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tY29tcHV0ZScpO1xuXG4gIHByaXZhdGUgcmVzdWx0Q2FyZCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdyZXN1bHQtY2FyZCcpO1xuICBwcml2YXRlIHJlc3VsdFN0YW1wSW1nID0gYnlJZDxIVE1MSW1hZ2VFbGVtZW50PigncmVzdWx0LXN0YW1wLWltZycpO1xuICBwcml2YXRlIHJlc3VsdFZhbHVlRWwgPSBieUlkPEhUTUxFbGVtZW50PigncmVzdWx0LXZhbHVlJyk7XG4gIHByaXZhdGUgcmVzdWx0TWF0aEVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3Jlc3VsdC1tYXRoJyk7XG4gIHByaXZhdGUgcmVzdWx0SW5zaWdodEVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3Jlc3VsdC1pbnNpZ2h0Jyk7XG4gIHByaXZhdGUgc3RhbXBFYXJuZWRUYWcgPSBieUlkPEhUTUxFbGVtZW50Pignc3RhbXAtZWFybmVkLXRhZycpO1xuICBwcml2YXRlIGJ0bk5leHRNaXNzaW9uID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1uZXh0LW1pc3Npb24nKTtcblxuICBwcml2YXRlIGNvbmNlcHRNb2RhbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjb25jZXB0LW1vZGFsJyk7XG4gIHByaXZhdGUgY29uY2VwdEV5ZWJyb3cgPSBieUlkPEhUTUxFbGVtZW50PignY29uY2VwdC1tb2RhbC1leWVicm93Jyk7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gYnlJZDxIVE1MRWxlbWVudD4oJ2NvbmNlcHQtbW9kYWwtdGl0bGUnKTtcbiAgcHJpdmF0ZSBjb25jZXB0Rm9ybXVsYUJhbm5lciA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjb25jZXB0LWZvcm11bGEtYmFubmVyJyk7XG4gIHByaXZhdGUgY29uY2VwdEJvZHkgPSBieUlkPEhUTUxFbGVtZW50PignY29uY2VwdC1tb2RhbC1ib2R5Jyk7XG4gIHByaXZhdGUgY29uY2VwdEdsb3NzYXJ5ID0gYnlJZDxIVE1MRWxlbWVudD4oJ2NvbmNlcHQtZ2xvc3NhcnknKTtcbiAgcHJpdmF0ZSBidG5Db25jZXB0Q2xvc2UgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNvbmNlcHQtY2xvc2UnKTtcblxuICBwcml2YXRlIHBhc3Nwb3J0TW9kYWwgPSBieUlkPEhUTUxFbGVtZW50PigncGFzc3BvcnQtbW9kYWwnKTtcbiAgcHJpdmF0ZSBwYXNzcG9ydFJhbmtFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdwYXNzcG9ydC1yYW5rJyk7XG4gIHByaXZhdGUgcGFzc3BvcnRHcmlkRWwgPSBieUlkPEhUTUxFbGVtZW50PigncGFzc3BvcnQtZ3JpZCcpO1xuICBwcml2YXRlIGJ0blBhc3Nwb3J0Q2xvc2UgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXBhc3Nwb3J0LWNsb3NlJyk7XG4gIHByaXZhdGUgYnRuUmVzZXRQcm9ncmVzcyA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcmVzZXQtcHJvZ3Jlc3MnKTtcbiAgcHJpdmF0ZSBkcmFnR2hvc3QgPSBieUlkPEhUTUxFbGVtZW50PignZHJhZy1naG9zdCcpO1xuXG4gIHByaXZhdGUgbGFzdEZyYW1lVHMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuc3RhcmZpZWxkID0gbmV3IE9ic2VydmF0b3J5U3RhcmZpZWxkKGJ5SWQ8SFRNTENhbnZhc0VsZW1lbnQ+KCdzdGFyZmllbGQtY2FudmFzJykpO1xuICAgIHRoaXMucGxvdFJlbmRlcmVyID0gbmV3IFRlbGVzY29wZVBsb3RSZW5kZXJlcihcbiAgICAgIGJ5SWQ8SFRNTENhbnZhc0VsZW1lbnQ+KCdwbG90LWNhbnZhcycpLFxuICAgICAgKGNoaXBJZCkgPT4gdGhpcy5oYW5kbGVQbG90Tm9kZUNsaWNrKGNoaXBJZCksXG4gICAgICAoaW5mbykgPT4ge1xuICAgICAgICBpZiAoaW5mbykge1xuICAgICAgICAgIHRoaXMucGxvdEhvdmVyQmFkZ2UudGV4dENvbnRlbnQgPSBgJHtpbmZvLmNoaXAubGFiZWx9OiAke2luZm8uY2hpcC52YWx1ZVRleHR9IFx1MjAxNCAke2luZm8uY2hpcC5wbG90SGludH1gO1xuICAgICAgICAgIHRoaXMucGxvdEhvdmVyQmFkZ2UuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5wbG90SG92ZXJCYWRnZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICApO1xuXG4gICAgdGhpcy5hZGFwdFRvdWNoQ29weSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG4gICAgdm9pZCB0aGlzLmluaXRBc3luYygpO1xuXG4gICAgdGhpcy5sYXN0RnJhbWVUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodHMpID0+IHRoaXMubG9vcCh0cykpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBpbml0QXN5bmMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdm9pZCBsYWJBdWRpby5wcmVsb2FkKCk7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnRzIEFQSSB1bmF2YWlsYWJsZVxuICAgIH1cbiAgICB0aGlzLnNhdmUgPSBhd2FpdCBsb2FkTGFiU2F2ZSgpO1xuICAgIHRoaXMuY3VycmVudE1pc3Npb25JbmRleCA9IHRoaXMuc2F2ZS5jdXJyZW50TWlzc2lvbkluZGV4O1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSA/IDAgOiAxO1xuICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcbiAgICB0aGlzLnJlbmRlckhlYWRlclN0YW1wcygpO1xuICAgIGJpbmRMYWJBdXRvU2F2ZSgoKSA9PiAoeyAuLi50aGlzLnNhdmUsIGN1cnJlbnRNaXNzaW9uSW5kZXg6IHRoaXMuY3VycmVudE1pc3Npb25JbmRleCB9KSk7XG4gIH1cblxuICBwcml2YXRlIGFkYXB0VG91Y2hDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMuY2hpcHNJbnN0cnVjdGlvbkVsLnRleHRDb250ZW50ID0gJ01FQVNVUkVEIERBVEEgQ0hJUFMgXHUyMDE0IFRhcCBvciBkcmFnIGEgY2hpcCBpbnRvIGEgc2xvdCc7XG4gICAgICBjb25zdCBoaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2wtaGludCcpO1xuICAgICAgaWYgKGhpbnQpIHtcbiAgICAgICAgaGludC50ZXh0Q29udGVudCA9ICdUYXAgb3IgZHJhZyBsaXZlIGRhdGEgY2hpcHMgZnJvbSB0ZWxlc2NvcGUgcGxvdHMgaW50byBnbG93aW5nIGVxdWF0aW9uIHNsb3RzJztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBsYWJBdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5lbnRlck9ic2VydmF0b3J5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBsYWJBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNvbmNlcHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBsYWJBdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKHRoaXMuY3VycmVudE1pc3Npb24oKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNvbmNlcHRDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlQ29uY2VwdE1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBhc3Nwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgbGFiQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMub3BlblBhc3Nwb3J0TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGFzc3BvcnRDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlUGFzc3BvcnRNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXNldFByb2dyZXNzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgbGFiQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgICAgdm9pZCBwZXJzaXN0TGFiU2F2ZSh0aGlzLnNhdmUpO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgdGhpcy5jbG9zZVBhc3Nwb3J0TW9kYWwoKTtcbiAgICAgIHRoaXMubG9hZE1pc3Npb24oMCwgZmFsc2UpO1xuICAgICAgdGhpcy5yZW5kZXJIZWFkZXJTdGFtcHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0b3JpYWxTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgbGFiQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuY29tcGxldGVUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbGVhci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsZWFyU2xvdHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29tcHV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZXZhbHVhdGVFcXVhdGlvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5OZXh0TWlzc2lvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICBjb25zdCBuZXh0ID0gKHRoaXMuY3VycmVudE1pc3Npb25JbmRleCArIDEpICUgTUlTU0lPTlMubGVuZ3RoO1xuICAgICAgaWYgKHRoaXMuY3VycmVudE1pc3Npb25JbmRleCA9PT0gTUlTU0lPTlMubGVuZ3RoIC0gMSAmJiB0aGlzLnNhdmUuY29tcGxldGVkTWlzc2lvbnMubGVuZ3RoID49IE1JU1NJT05TLmxlbmd0aCkge1xuICAgICAgICB0aGlzLm9wZW5QYXNzcG9ydE1vZGFsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxvYWRNaXNzaW9uKG5leHQsIHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcmZpZWxkLnJlc2l6ZSgpO1xuICAgICAgdGhpcy5wbG90UmVuZGVyZXIucmVzaXplKCk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9iYWwgcG9pbnRlciBkcmFnIG1vdmUgLyB1cFxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB0aGlzLm9uUG9pbnRlck1vdmUoZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZSkgPT4gdGhpcy5vblBvaW50ZXJVcChlKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCAoKSA9PiB0aGlzLmNhbmNlbERyYWcoKSk7XG5cbiAgICAvLyBLZXlib2FyZCBhY2Nlc3NpYmlsaXR5IChFc2NhcGUgY2xvc2VzIG1vZGFsczsgQXJyb3dzL0EvRCBjeWNsZSBjaGlwczsgRW50ZXIvU3BhY2Ugc2xvdHMgb3IgY29tcHV0ZXMpXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICBpZiAodGhpcy5jb25jZXB0TW9kYWxPcGVuKSB0aGlzLmNsb3NlQ29uY2VwdE1vZGFsKCk7XG4gICAgICAgIGlmICh0aGlzLnBhc3Nwb3J0TW9kYWxPcGVuKSB0aGlzLmNsb3NlUGFzc3BvcnRNb2RhbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNvbmNlcHRNb2RhbE9wZW4gfHwgdGhpcy5wYXNzcG9ydE1vZGFsT3BlbiB8fCB0aGlzLm1pc3Npb25Tb2x2ZWQpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuY3VycmVudE1pc3Npb24oKTtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IGlkeCA9IG1pc3Npb24uY2hpcHMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSB0aGlzLnNlbGVjdGVkQ2hpcElkKTtcbiAgICAgICAgY29uc3QgbmV4dENoaXAgPSBtaXNzaW9uLmNoaXBzWyhpZHggKyAxKSAlIG1pc3Npb24uY2hpcHMubGVuZ3RoXTtcbiAgICAgICAgbGFiQXVkaW8ucGxheVNmeCgncGlja3VwJyk7XG4gICAgICAgIHRoaXMuc2VsZWN0Q2hpcChuZXh0Q2hpcC5pZCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBpZHggPSBtaXNzaW9uLmNoaXBzLmZpbmRJbmRleCgoYykgPT4gYy5pZCA9PT0gdGhpcy5zZWxlY3RlZENoaXBJZCk7XG4gICAgICAgIGNvbnN0IHByZXZJZHggPSBpZHggPD0gMCA/IG1pc3Npb24uY2hpcHMubGVuZ3RoIC0gMSA6IGlkeCAtIDE7XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ3BpY2t1cCcpO1xuICAgICAgICB0aGlzLnNlbGVjdENoaXAobWlzc2lvbi5jaGlwc1twcmV2SWR4XS5pZCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgJiYgZG9jdW1lbnQuYWN0aXZlRWxlbWVudC50YWdOYW1lID09PSAnQlVUVE9OJykgcmV0dXJuO1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkQ2hpcElkKSB7XG4gICAgICAgICAgY29uc3QgZW1wdHlTbG90ID0gbWlzc2lvbi5zbG90cy5maW5kKChzKSA9PiAhdGhpcy5maWxsZWRTbG90c1tzLmlkXSk7XG4gICAgICAgICAgaWYgKGVtcHR5U2xvdCkge1xuICAgICAgICAgICAgdGhpcy5hc3NpZ25DaGlwVG9TbG90KGVtcHR5U2xvdC5pZCwgdGhpcy5zZWxlY3RlZENoaXBJZCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmICghdGhpcy5idG5Db21wdXRlLmRpc2FibGVkKSB7XG4gICAgICAgICAgdGhpcy5ldmFsdWF0ZUVxdWF0aW9uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZW50ZXJPYnNlcnZhdG9yeSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubGFiU2hlbGwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgLy8gTWlzc2lvbiAxIGJlZ2lucyBpbW1lZGlhdGVseSB3aXRoIHRoZSBsaXZlIGludGVyYWN0aXZlIDMtc3RlcCB0dXRvcmlhbCBiYW5uZXI7XG4gICAgLy8gQ29uY2VwdCBicmllZmluZyBtb2RhbHMgYXV0by10cmlnZ2VyIHdoZW4gaW50cm9kdWNpbmcgbmV3IGxhd3MgKE1pc3Npb25zIDItNCkuXG4gICAgdGhpcy5sb2FkTWlzc2lvbih0aGlzLmN1cnJlbnRNaXNzaW9uSW5kZXgsIHRoaXMuY3VycmVudE1pc3Npb25JbmRleCA+IDApO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJmaWVsZC5yZXNpemUoKTtcbiAgICAgIHRoaXMucGxvdFJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjdXJyZW50TWlzc2lvbigpOiBNaXNzaW9uRGVmIHtcbiAgICByZXR1cm4gTUlTU0lPTlNbdGhpcy5jdXJyZW50TWlzc2lvbkluZGV4XTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE1pc3Npb24oaW5kZXg6IG51bWJlciwgYXV0b1Nob3dDb25jZXB0OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50TWlzc2lvbkluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUlTU0lPTlMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLnNhdmUuY3VycmVudE1pc3Npb25JbmRleCA9IHRoaXMuY3VycmVudE1pc3Npb25JbmRleDtcbiAgICBjb25zdCBtaXNzaW9uID0gdGhpcy5jdXJyZW50TWlzc2lvbigpO1xuXG4gICAgZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LnN0eWxlLnNldFByb3BlcnR5KCctLWFjY2VudCcsIG1pc3Npb24uYWNjZW50Q29sb3IpO1xuICAgIHRoaXMuc2VsZWN0ZWRDaGlwSWQgPSBudWxsO1xuICAgIHRoaXMubWlzc2lvblNvbHZlZCA9IGZhbHNlO1xuICAgIHRoaXMuZmlsbGVkU2xvdHMgPSB7fTtcbiAgICB0aGlzLnNsb3RTdGF0dXMgPSB7fTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgbWlzc2lvbi5zbG90cykge1xuICAgICAgdGhpcy5maWxsZWRTbG90c1tzLmlkXSA9IG51bGw7XG4gICAgICB0aGlzLnNsb3RTdGF0dXNbcy5pZF0gPSAnbmV1dHJhbCc7XG4gICAgfVxuXG4gICAgdGhpcy5wbG90VGl0bGVFbC50ZXh0Q29udGVudCA9IG1pc3Npb24ucGxvdFRpdGxlO1xuICAgIHRoaXMudGFyZ2V0UmVhZG91dEVsLnRleHRDb250ZW50ID0gYFRBUkdFVDogJHttaXNzaW9uLnRhcmdldE5hbWV9YDtcbiAgICB0aGlzLmVxVGl0bGVFbC50ZXh0Q29udGVudCA9IG1pc3Npb24ubGF3TmFtZTtcbiAgICB0aGlzLm1pc3Npb25Hb2FsUGlsbC50ZXh0Q29udGVudCA9IG1pc3Npb24uZ29hbExhYmVsO1xuICAgIHRoaXMubWlzc2lvblByb21wdEVsLnRleHRDb250ZW50ID0gbWlzc2lvbi5wcm9tcHQ7XG4gICAgdGhpcy5lcVN5bWJvbGljRWwudGV4dENvbnRlbnQgPSBtaXNzaW9uLnN5bWJvbGljRm9ybXVsYTtcblxuICAgIHRoaXMucmVzdWx0Q2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnBsb3RSZW5kZXJlci5zZXRNaXNzaW9uKG1pc3Npb24pO1xuICAgIHRoaXMucGxvdFJlbmRlcmVyLnNldFNlbGVjdGVkQ2hpcChudWxsKTtcblxuICAgIHRoaXMucmVuZGVyTWlzc2lvblRhYnMoKTtcbiAgICB0aGlzLnJlbmRlckNoaXBzVHJheSgpO1xuICAgIHRoaXMucmVuZGVyRXF1YXRpb25GcmFtZSgpO1xuICAgIHRoaXMuc2V0VGlwKFxuICAgICAgJ2luZm8nLFxuICAgICAgJ1x1MjcyNicsXG4gICAgICAnRHJhZyBhIGdsb3dpbmcgRGF0YSBDaGlwIGZyb20gdGhlIHRlbGVzY29wZSBwbG90IChvciB0YXAgYSBjaGlwLCB0aGVuIHRhcCBhIHNsb3QpIHRvIGJ1aWxkIHRoZSBlcXVhdGlvbi4nLFxuICAgICk7XG4gICAgdGhpcy51cGRhdGVDb21wdXRlQnV0dG9uKCk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbEJhbm5lcigpO1xuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMucGxvdFJlbmRlcmVyLnJlc2l6ZSgpKTtcblxuICAgIC8vIEF1dG8tdHJpZ2dlciBjb25jZXB0IGJyaWVmaW5nIHdoZW4gZmlyc3QgZW5jb3VudGVyaW5nIGEgbWlzc2lvblxuICAgIGlmIChhdXRvU2hvd0NvbmNlcHQgJiYgIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMobWlzc2lvbi5pZCkpIHtcbiAgICAgIHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMucHVzaChtaXNzaW9uLmlkKTtcbiAgICAgIHZvaWQgcGVyc2lzdExhYlNhdmUodGhpcy5zYXZlKTtcbiAgICAgIHRoaXMub3BlbkNvbmNlcHRNb2RhbChtaXNzaW9uKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1pc3Npb25UYWJzKCk6IHZvaWQge1xuICAgIHRoaXMubWlzc2lvblRhYnNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IG0gb2YgTUlTU0lPTlMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNvbnN0IGlzRG9uZSA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5pbmNsdWRlcyhtLmlkKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgbWlzc2lvbi10YWIke20uaW5kZXggPT09IHRoaXMuY3VycmVudE1pc3Npb25JbmRleCA/ICcgYWN0aXZlJyA6ICcnfSR7aXNEb25lID8gJyBjb21wbGV0ZWQnIDogJyd9YDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4+JHttLnNob3J0VGl0bGV9PC9zcGFuPiR7aXNEb25lID8gJzxzcGFuIGNsYXNzPVwidGFiLWNoZWNrXCIgYXJpYS1sYWJlbD1cIkNvbXBsZXRlZFwiPlx1MjcxMzwvc3Bhbj4nIDogJyd9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgbGFiQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5sb2FkTWlzc2lvbihtLmluZGV4LCB0cnVlKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5taXNzaW9uVGFic0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIZWFkZXJTdGFtcHMoKTogdm9pZCB7XG4gICAgdGhpcy5oZWFkZXJTdGFtcHNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IG0gb2YgTUlTU0lPTlMpIHtcbiAgICAgIGNvbnN0IGVhcm5lZCA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5pbmNsdWRlcyhtLmlkKTtcbiAgICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB3cmFwLmNsYXNzTmFtZSA9IGBtaW5pLXN0YW1wLWRvdCR7ZWFybmVkID8gJycgOiAnIGxvY2tlZCd9YDtcbiAgICAgIHdyYXAudGl0bGUgPSBgJHttLnN0YW1wTmFtZX0gKCR7ZWFybmVkID8gJ0Vhcm5lZCcgOiAnTG9ja2VkJ30pYDtcbiAgICAgIGNvbnN0IGltZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2ltZycpO1xuICAgICAgaW1nLnNyYyA9IG0uc3RhbXBQYXRoO1xuICAgICAgaW1nLmFsdCA9IG0uc3RhbXBOYW1lO1xuICAgICAgd3JhcC5hcHBlbmRDaGlsZChpbWcpO1xuICAgICAgdGhpcy5oZWFkZXJTdGFtcHNFbC5hcHBlbmRDaGlsZCh3cmFwKTtcbiAgICB9XG4gICAgdGhpcy5wYXNzcG9ydENvdW50RWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNhdmUuY29tcGxldGVkTWlzc2lvbnMubGVuZ3RofS8ke01JU1NJT05TLmxlbmd0aH1gO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDaGlwc1RyYXkoKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuY3VycmVudE1pc3Npb24oKTtcbiAgICBjb25zdCB1c2VkSWRzID0gbmV3IFNldChPYmplY3QudmFsdWVzKHRoaXMuZmlsbGVkU2xvdHMpLmZpbHRlcihCb29sZWFuKSk7XG4gICAgdGhpcy5jaGlwc1RyYXlFbC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgY2hpcCBvZiBtaXNzaW9uLmNoaXBzKSB7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgZWwudHlwZSA9ICdidXR0b24nO1xuICAgICAgZWwuY2xhc3NOYW1lID0gYGRhdGEtY2hpcCR7Y2hpcC5pc0NvbnN0YW50ID8gJyBjb25zdGFudC1jaGlwJyA6ICcnfSR7dGhpcy5zZWxlY3RlZENoaXBJZCA9PT0gY2hpcC5pZCA/ICcgc2VsZWN0ZWQnIDogJyd9JHt1c2VkSWRzLmhhcyhjaGlwLmlkKSA/ICcgdXNlZCcgOiAnJ31gO1xuICAgICAgZWwuZGF0YXNldC5jaGlwSWQgPSBjaGlwLmlkO1xuXG4gICAgICBjb25zdCB0b3BSb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHRvcFJvdy5jbGFzc05hbWUgPSAnY2hpcC10b3Atcm93JztcbiAgICAgIGNvbnN0IGxhYmVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgbGFiZWwuY2xhc3NOYW1lID0gJ2NoaXAtbGFiZWwnO1xuICAgICAgbGFiZWwudGV4dENvbnRlbnQgPSBjaGlwLmxhYmVsO1xuICAgICAgdG9wUm93LmFwcGVuZENoaWxkKGxhYmVsKTtcbiAgICAgIGlmIChjaGlwLmlzQ29uc3RhbnQpIHtcbiAgICAgICAgY29uc3QgYmFkZ2UgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIGJhZGdlLmNsYXNzTmFtZSA9ICdjaGlwLWJhZGdlJztcbiAgICAgICAgYmFkZ2UudGV4dENvbnRlbnQgPSAnQ09OU1QnO1xuICAgICAgICB0b3BSb3cuYXBwZW5kQ2hpbGQoYmFkZ2UpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB2YWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB2YWwuY2xhc3NOYW1lID0gJ2NoaXAtdmFsdWUnO1xuICAgICAgdmFsLnRleHRDb250ZW50ID0gY2hpcC52YWx1ZVRleHQ7XG5cbiAgICAgIGVsLmFwcGVuZENoaWxkKHRvcFJvdyk7XG4gICAgICBlbC5hcHBlbmRDaGlsZCh2YWwpO1xuXG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLm1pc3Npb25Tb2x2ZWQpIHJldHVybjtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmRyYWdnaW5nQ2hpcElkID0gY2hpcC5pZDtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgICB0aGlzLmRyYWdTdGFydFkgPSBlLmNsaWVudFk7XG4gICAgICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ3BpY2t1cCcpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuY2hpcHNUcmF5RWwuYXBwZW5kQ2hpbGQoZWwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRXF1YXRpb25GcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtaXNzaW9uID0gdGhpcy5jdXJyZW50TWlzc2lvbigpO1xuICAgIHRoaXMuZXFTbG90c1Jvd0VsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiBtaXNzaW9uLmZvcm11bGFMYXlvdXQpIHtcbiAgICAgIHRoaXMuZXFTbG90c1Jvd0VsLmFwcGVuZENoaWxkKHRoaXMuYnVpbGRGb3JtdWxhTm9kZShub2RlLCBtaXNzaW9uKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEZvcm11bGFOb2RlKG5vZGU6IEZvcm11bGFOb2RlLCBtaXNzaW9uOiBNaXNzaW9uRGVmKTogSFRNTEVsZW1lbnQge1xuICAgIGlmIChub2RlLmtpbmQgPT09ICd0ZXh0Jykge1xuICAgICAgY29uc3Qgc3BhbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHNwYW4uY2xhc3NOYW1lID0gJ2VxLXRva2VuJztcbiAgICAgIHNwYW4udGV4dENvbnRlbnQgPSBub2RlLnRleHQ7XG4gICAgICByZXR1cm4gc3BhbjtcbiAgICB9XG5cbiAgICBpZiAobm9kZS5raW5kID09PSAnZnJhY3Rpb24nKSB7XG4gICAgICBjb25zdCBmcmFjID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBmcmFjLmNsYXNzTmFtZSA9ICdlcS1mcmFjdGlvbic7XG4gICAgICBjb25zdCBudW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIG51bS5jbGFzc05hbWUgPSAnZXEtZnJhYy1udW0nO1xuICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBub2RlLm51bSkgbnVtLmFwcGVuZENoaWxkKHRoaXMuYnVpbGRGb3JtdWxhTm9kZShjaGlsZCwgbWlzc2lvbikpO1xuICAgICAgY29uc3QgYmFyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBiYXIuY2xhc3NOYW1lID0gJ2VxLWZyYWMtYmFyJztcbiAgICAgIGNvbnN0IGRlbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGVuLmNsYXNzTmFtZSA9ICdlcS1mcmFjLWRlbic7XG4gICAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIG5vZGUuZGVuKSBkZW4uYXBwZW5kQ2hpbGQodGhpcy5idWlsZEZvcm11bGFOb2RlKGNoaWxkLCBtaXNzaW9uKSk7XG4gICAgICBmcmFjLmFwcGVuZChudW0sIGJhciwgZGVuKTtcbiAgICAgIHJldHVybiBmcmFjO1xuICAgIH1cblxuICAgIGlmIChub2RlLmtpbmQgPT09ICdwb3dlcicpIHtcbiAgICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHdyYXAuY2xhc3NOYW1lID0gJ2VxLXBvd2VyLXdyYXAnO1xuICAgICAgd3JhcC5hcHBlbmRDaGlsZCh0aGlzLmJ1aWxkU2xvdEVsZW1lbnQobm9kZS5zbG90SWQsIG1pc3Npb24pKTtcbiAgICAgIGNvbnN0IHN1cCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHN1cC5jbGFzc05hbWUgPSAnZXEtc3VwJztcbiAgICAgIHN1cC50ZXh0Q29udGVudCA9IG5vZGUuZXhwb25lbnQ7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKHN1cCk7XG4gICAgICByZXR1cm4gd3JhcDtcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5idWlsZFNsb3RFbGVtZW50KG5vZGUuc2xvdElkLCBtaXNzaW9uKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTbG90RWxlbWVudChzbG90SWQ6IHN0cmluZywgbWlzc2lvbjogTWlzc2lvbkRlZik6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBzbG90RGVmID0gbWlzc2lvbi5zbG90cy5maW5kKChzKSA9PiBzLmlkID09PSBzbG90SWQpO1xuICAgIGlmICghc2xvdERlZikgdGhyb3cgbmV3IEVycm9yKGBVbmtub3duIHNsb3QgJHtzbG90SWR9YCk7XG5cbiAgICBjb25zdCBjaGlwSWQgPSB0aGlzLmZpbGxlZFNsb3RzW3Nsb3RJZF07XG4gICAgY29uc3QgY2hpcCA9IGNoaXBJZCA/IG1pc3Npb24uY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2hpcElkKSA6IG51bGw7XG4gICAgY29uc3Qgc3RhdHVzID0gdGhpcy5zbG90U3RhdHVzW3Nsb3RJZF0gfHwgJ25ldXRyYWwnO1xuXG4gICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBidG4uY2xhc3NOYW1lID0gYGVxLXNsb3Qke2NoaXAgPyAnIGZpbGxlZCcgOiAnJ30ke3N0YXR1cyA9PT0gJ2NvcnJlY3QnID8gJyBjb3JyZWN0JyA6ICcnfSR7c3RhdHVzID09PSAnaW5jb3JyZWN0JyA/ICcgaW5jb3JyZWN0JyA6ICcnfWA7XG4gICAgYnRuLmRhdGFzZXQuc2xvdElkID0gc2xvdElkO1xuXG4gICAgaWYgKGNoaXApIHtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJzbG90LWZpbGxlZC12YWxcIj4ke2NoaXAudmFsdWVUZXh0fTwvc3Bhbj48c3BhbiBjbGFzcz1cInNsb3QtZmlsbGVkLXN1YlwiPiR7c2xvdERlZi5zeW1ib2x9IFx1MjAyMiB0YXAgdG8gc3dhcDwvc3Bhbj5gO1xuICAgIH0gZWxzZSB7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwic2xvdC1zeW1ib2xcIj4ke3Nsb3REZWYuc3ltYm9sfTwvc3Bhbj48c3BhbiBjbGFzcz1cInNsb3QtcGxhY2Vob2xkZXJcIj4ke3Nsb3REZWYucGxhY2Vob2xkZXJ9PC9zcGFuPmA7XG4gICAgfVxuXG4gICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMubWlzc2lvblNvbHZlZCkgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRDaGlwSWQpIHtcbiAgICAgICAgdGhpcy5hc3NpZ25DaGlwVG9TbG90KHNsb3RJZCwgdGhpcy5zZWxlY3RlZENoaXBJZCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZmlsbGVkU2xvdHNbc2xvdElkXSkge1xuICAgICAgICAvLyBSZW1vdmUgY2hpcCBmcm9tIHNsb3RcbiAgICAgICAgdGhpcy5maWxsZWRTbG90c1tzbG90SWRdID0gbnVsbDtcbiAgICAgICAgdGhpcy5zbG90U3RhdHVzW3Nsb3RJZF0gPSAnbmV1dHJhbCc7XG4gICAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgMC45KTtcbiAgICAgICAgdGhpcy5yZW5kZXJDaGlwc1RyYXkoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJFcXVhdGlvbkZyYW1lKCk7XG4gICAgICAgIHRoaXMudXBkYXRlQ29tcHV0ZUJ1dHRvbigpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZXRUaXAoJ2luZm8nLCAnXHUyNzI2JywgYFRhcCBvciBkcmFnIGEgRGF0YSBDaGlwIGZyb20gdGhlIHRlbGVzY29wZSBwbG90IHRvIGZpbGwgJHtzbG90RGVmLnN5bWJvbH0gKCR7c2xvdERlZi5wbGFjZWhvbGRlcn0pLmApO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgcmV0dXJuIGJ0bjtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUGxvdE5vZGVDbGljayhjaGlwSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1pc3Npb25Tb2x2ZWQpIHJldHVybjtcbiAgICBjb25zdCBjaGlwID0gdGhpcy5jdXJyZW50TWlzc2lvbigpLmNoaXBzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNoaXBJZCk7XG4gICAgaWYgKCFjaGlwKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RDaGlwKGNoaXBJZCk7XG4gICAgdGhpcy5zZXRUaXAoJ2luZm8nLCAnXHUyNzI2JywgYFNlbGVjdGVkICR7Y2hpcC5sYWJlbH0gKCR7Y2hpcC52YWx1ZVRleHR9KTogJHtjaGlwLnBsb3RIaW50fS4gTm93IHRhcCBhbiBlcXVhdGlvbiBzbG90IWApO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RDaGlwKGNoaXBJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZENoaXBJZCA9IHRoaXMuc2VsZWN0ZWRDaGlwSWQgPT09IGNoaXBJZCA/IG51bGwgOiBjaGlwSWQ7XG4gICAgdGhpcy5wbG90UmVuZGVyZXIuc2V0U2VsZWN0ZWRDaGlwKHRoaXMuc2VsZWN0ZWRDaGlwSWQpO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkQ2hpcElkICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIHRoaXMuY3VycmVudE1pc3Npb25JbmRleCA9PT0gMCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbEJhbm5lcigpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlckNoaXBzVHJheSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJNb3ZlKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0NoaXBJZCkgcmV0dXJuO1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGUuY2xpZW50WCAtIHRoaXMuZHJhZ1N0YXJ0WCwgZS5jbGllbnRZIC0gdGhpcy5kcmFnU3RhcnRZKTtcbiAgICBpZiAoZGlzdCA+IDcpIHtcbiAgICAgIHRoaXMuZHJhZ01vdmVkID0gdHJ1ZTtcbiAgICAgIGNvbnN0IGNoaXAgPSB0aGlzLmN1cnJlbnRNaXNzaW9uKCkuY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gdGhpcy5kcmFnZ2luZ0NoaXBJZCk7XG4gICAgICBpZiAoY2hpcCkge1xuICAgICAgICB0aGlzLmRyYWdHaG9zdC50ZXh0Q29udGVudCA9IGAke2NoaXAudmFsdWVUZXh0fWA7XG4gICAgICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFh9cHhgO1xuICAgICAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS50b3AgPSBgJHtlLmNsaWVudFl9cHhgO1xuICAgICAgICB0aGlzLmRyYWdHaG9zdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuaGlnaGxpZ2h0RHJvcFRhcmdldChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJVcChlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZHJhZ2dpbmdDaGlwSWQpIHJldHVybjtcbiAgICBjb25zdCBjaGlwSWQgPSB0aGlzLmRyYWdnaW5nQ2hpcElkO1xuICAgIGNvbnN0IHdhc0RyYWcgPSB0aGlzLmRyYWdNb3ZlZDtcbiAgICB0aGlzLmNhbmNlbERyYWcoKTtcblxuICAgIGlmICh3YXNEcmFnKSB7XG4gICAgICBjb25zdCBzbG90RWwgPSB0aGlzLmZpbmRTbG90QXRQb2ludChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAoc2xvdEVsPy5kYXRhc2V0LnNsb3RJZCkge1xuICAgICAgICB0aGlzLmFzc2lnbkNoaXBUb1Nsb3Qoc2xvdEVsLmRhdGFzZXQuc2xvdElkLCBjaGlwSWQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gU3RpbGwgbGVhdmUgY2hpcCBzZWxlY3RlZCBmb3IgZWZmb3J0bGVzcyBmb2xsb3ctdXAgdGFwXG4gICAgICAgIHRoaXMuc2VsZWN0ZWRDaGlwSWQgPSBjaGlwSWQ7XG4gICAgICAgIHRoaXMucGxvdFJlbmRlcmVyLnNldFNlbGVjdGVkQ2hpcChjaGlwSWQpO1xuICAgICAgICB0aGlzLnJlbmRlckNoaXBzVHJheSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBDbGVhbiBjbGljay90YXAgc2VsZWN0aW9uIGZhbGxiYWNrXG4gICAgICB0aGlzLnNlbGVjdENoaXAoY2hpcElkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNhbmNlbERyYWcoKTogdm9pZCB7XG4gICAgdGhpcy5kcmFnZ2luZ0NoaXBJZCA9IG51bGw7XG4gICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdHaG9zdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBmb3IgKGNvbnN0IGVsIG9mIHRoaXMuZXFTbG90c1Jvd0VsLnF1ZXJ5U2VsZWN0b3JBbGwoJy5lcS1zbG90LmRyYWctb3ZlcicpKSB7XG4gICAgICBlbC5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmRTbG90QXRQb2ludCh4OiBudW1iZXIsIHk6IG51bWJlcik6IEhUTUxFbGVtZW50IHwgbnVsbCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5lbGVtZW50RnJvbVBvaW50KHgsIHkpO1xuICAgIGlmICghZWwpIHJldHVybiBudWxsO1xuICAgIHJldHVybiBlbC5jbG9zZXN0KCcuZXEtc2xvdCcpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgaGlnaGxpZ2h0RHJvcFRhcmdldCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZmluZFNsb3RBdFBvaW50KHgsIHkpO1xuICAgIGZvciAoY29uc3QgZWwgb2YgdGhpcy5lcVNsb3RzUm93RWwucXVlcnlTZWxlY3RvckFsbCgnLmVxLXNsb3QnKSkge1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnZHJhZy1vdmVyJywgZWwgPT09IHRhcmdldCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhc3NpZ25DaGlwVG9TbG90KHNsb3RJZDogc3RyaW5nLCBjaGlwSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmN1cnJlbnRNaXNzaW9uKCk7XG4gICAgY29uc3Qgc2xvdERlZiA9IG1pc3Npb24uc2xvdHMuZmluZCgocykgPT4gcy5pZCA9PT0gc2xvdElkKTtcbiAgICBpZiAoIXNsb3REZWYpIHJldHVybjtcblxuICAgIC8vIFJlbW92ZSB0aGlzIGNoaXAgZnJvbSBhbnkgb3RoZXIgc2xvdCBmaXJzdFxuICAgIGZvciAoY29uc3Qga2V5IG9mIE9iamVjdC5rZXlzKHRoaXMuZmlsbGVkU2xvdHMpKSB7XG4gICAgICBpZiAodGhpcy5maWxsZWRTbG90c1trZXldID09PSBjaGlwSWQpIHtcbiAgICAgICAgdGhpcy5maWxsZWRTbG90c1trZXldID0gbnVsbDtcbiAgICAgICAgdGhpcy5zbG90U3RhdHVzW2tleV0gPSAnbmV1dHJhbCc7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5maWxsZWRTbG90c1tzbG90SWRdID0gY2hpcElkO1xuICAgIHRoaXMuc2VsZWN0ZWRDaGlwSWQgPSBudWxsO1xuICAgIHRoaXMucGxvdFJlbmRlcmVyLnNldFNlbGVjdGVkQ2hpcChudWxsKTtcblxuICAgIGlmIChjaGlwSWQgPT09IHNsb3REZWYuZXhwZWN0ZWRDaGlwSWQpIHtcbiAgICAgIHRoaXMuc2xvdFN0YXR1c1tzbG90SWRdID0gJ2NvcnJlY3QnO1xuICAgICAgbGFiQXVkaW8ucGxheVNmeCgnc25hcCcsIDEuMDUpO1xuICAgICAgY29uc3QgY2hpcCA9IG1pc3Npb24uY2hpcHMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2hpcElkKTtcbiAgICAgIHRoaXMuc2V0VGlwKCdzdWNjZXNzJywgJ1x1MjcxMycsIGBOaWNlIGxvY2staW4hICR7c2xvdERlZi5zeW1ib2x9ID0gJHtjaGlwPy52YWx1ZVRleHQgPz8gJyd9LmApO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBGcmllbmRseSwgbm9uLXB1bmlzaGluZyBHdWlkZWQgRm9ybXVsYSBUaXAhXG4gICAgICB0aGlzLnNsb3RTdGF0dXNbc2xvdElkXSA9ICdpbmNvcnJlY3QnO1xuICAgICAgbGFiQXVkaW8ucGxheVNmeCgnZXJyb3InKTtcbiAgICAgIHRoaXMuc2V0VGlwKCd3YXJuaW5nJywgJ1x1RDgzRFx1RENBMScsIGBHdWlkZWQgVGlwOiAke3Nsb3REZWYud3JvbmdUaXB9YCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY3VycmVudE1pc3Npb25JbmRleCA9PT0gMCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA+IDApIHtcbiAgICAgIGNvbnN0IGFsbEZpbGxlZCA9IG1pc3Npb24uc2xvdHMuZXZlcnkoKHMpID0+IEJvb2xlYW4odGhpcy5maWxsZWRTbG90c1tzLmlkXSkpO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSBhbGxGaWxsZWQgPyAzIDogMjtcbiAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxCYW5uZXIoKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckNoaXBzVHJheSgpO1xuICAgIHRoaXMucmVuZGVyRXF1YXRpb25GcmFtZSgpO1xuICAgIHRoaXMudXBkYXRlQ29tcHV0ZUJ1dHRvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclNsb3RzKCk6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmN1cnJlbnRNaXNzaW9uKCk7XG4gICAgZm9yIChjb25zdCBzIG9mIG1pc3Npb24uc2xvdHMpIHtcbiAgICAgIHRoaXMuZmlsbGVkU2xvdHNbcy5pZF0gPSBudWxsO1xuICAgICAgdGhpcy5zbG90U3RhdHVzW3MuaWRdID0gJ25ldXRyYWwnO1xuICAgIH1cbiAgICB0aGlzLnNlbGVjdGVkQ2hpcElkID0gbnVsbDtcbiAgICB0aGlzLm1pc3Npb25Tb2x2ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBsb3RSZW5kZXJlci5zZXRTZWxlY3RlZENoaXAobnVsbCk7XG4gICAgdGhpcy5yZXN1bHRDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2V0VGlwKCdpbmZvJywgJ1x1MjcyNicsICdFcXVhdGlvbiBmcmFtZSBjbGVhcmVkLiBSZWFkeSBmb3IgZnJlc2ggdGVsZXNjb3BlIG1lYXN1cmVtZW50cyEnKTtcbiAgICB0aGlzLnJlbmRlckNoaXBzVHJheSgpO1xuICAgIHRoaXMucmVuZGVyRXF1YXRpb25GcmFtZSgpO1xuICAgIHRoaXMudXBkYXRlQ29tcHV0ZUJ1dHRvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDb21wdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmN1cnJlbnRNaXNzaW9uKCk7XG4gICAgY29uc3QgYWxsRmlsbGVkID0gbWlzc2lvbi5zbG90cy5ldmVyeSgocykgPT4gQm9vbGVhbih0aGlzLmZpbGxlZFNsb3RzW3MuaWRdKSk7XG4gICAgdGhpcy5idG5Db21wdXRlLmRpc2FibGVkID0gIWFsbEZpbGxlZCB8fCB0aGlzLm1pc3Npb25Tb2x2ZWQ7XG4gIH1cblxuICBwcml2YXRlIGV2YWx1YXRlRXF1YXRpb24oKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuY3VycmVudE1pc3Npb24oKTtcbiAgICBsZXQgZmlyc3RXcm9uZ1Nsb3Q6ICh0eXBlb2YgbWlzc2lvbi5zbG90cylbbnVtYmVyXSB8IG51bGwgPSBudWxsO1xuXG4gICAgZm9yIChjb25zdCBzIG9mIG1pc3Npb24uc2xvdHMpIHtcbiAgICAgIGNvbnN0IHBsYWNlZCA9IHRoaXMuZmlsbGVkU2xvdHNbcy5pZF07XG4gICAgICBpZiAocGxhY2VkID09PSBzLmV4cGVjdGVkQ2hpcElkKSB7XG4gICAgICAgIHRoaXMuc2xvdFN0YXR1c1tzLmlkXSA9ICdjb3JyZWN0JztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2xvdFN0YXR1c1tzLmlkXSA9ICdpbmNvcnJlY3QnO1xuICAgICAgICBpZiAoIWZpcnN0V3JvbmdTbG90KSBmaXJzdFdyb25nU2xvdCA9IHM7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJFcXVhdGlvbkZyYW1lKCk7XG5cbiAgICBpZiAoZmlyc3RXcm9uZ1Nsb3QpIHtcbiAgICAgIGxhYkF1ZGlvLnBsYXlTZngoJ2Vycm9yJyk7XG4gICAgICB0aGlzLnNldFRpcCgnd2FybmluZycsICdcdUQ4M0RcdURDQTEnLCBgQWxtb3N0IHRoZXJlISAke2ZpcnN0V3JvbmdTbG90Lndyb25nVGlwfWApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFN1Y2Nlc3MhXG4gICAgdGhpcy5taXNzaW9uU29sdmVkID0gdHJ1ZTtcbiAgICB0aGlzLnVwZGF0ZUNvbXB1dGVCdXR0b24oKTtcbiAgICBsYWJBdWRpby5wbGF5U2Z4KCdjb21wdXRlJyk7XG4gICAgdGhpcy5zdGFyZmllbGQuc3Bhd25DZWxlYnJhdGlvbihtaXNzaW9uLmFjY2VudENvbG9yKTtcblxuICAgIGNvbnN0IGlzTmV3U3RhbXAgPSAhdGhpcy5zYXZlLmNvbXBsZXRlZE1pc3Npb25zLmluY2x1ZGVzKG1pc3Npb24uaWQpO1xuICAgIGlmIChpc05ld1N0YW1wKSB7XG4gICAgICB0aGlzLnNhdmUuY29tcGxldGVkTWlzc2lvbnMucHVzaChtaXNzaW9uLmlkKTtcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4gbGFiQXVkaW8ucGxheVNmeCgnc3RhbXAnKSwgMjgwKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY3VycmVudE1pc3Npb25JbmRleCA9PT0gMCkge1xuICAgICAgdGhpcy5jb21wbGV0ZVR1dG9yaWFsKCk7XG4gICAgfVxuICAgIHZvaWQgcGVyc2lzdExhYlNhdmUodGhpcy5zYXZlKTtcblxuICAgIHRoaXMucmVuZGVySGVhZGVyU3RhbXBzKCk7XG4gICAgdGhpcy5yZW5kZXJNaXNzaW9uVGFicygpO1xuXG4gICAgdGhpcy5zZXRUaXAoJ3N1Y2Nlc3MnLCAnXHUyNjA1JywgYENhbGN1bGF0aW9uIHZlcmlmaWVkISAke21pc3Npb24uc3RhbXBOYW1lfSBsb2dnZWQgdG8geW91ciBTcGVjdHJhbCBQYXNzcG9ydC5gKTtcbiAgICB0aGlzLnJlc3VsdFN0YW1wSW1nLnNyYyA9IG1pc3Npb24uc3RhbXBQYXRoO1xuICAgIHRoaXMucmVzdWx0VmFsdWVFbC50ZXh0Q29udGVudCA9IG1pc3Npb24ucmVzdWx0VmFsdWVUZXh0O1xuICAgIHRoaXMucmVzdWx0TWF0aEVsLnRleHRDb250ZW50ID0gbWlzc2lvbi5yZXN1bHRNYXRoU3RlcHM7XG4gICAgdGhpcy5yZXN1bHRJbnNpZ2h0RWwudGV4dENvbnRlbnQgPSBtaXNzaW9uLnJlc3VsdEluc2lnaHQ7XG4gICAgdGhpcy5zdGFtcEVhcm5lZFRhZy50ZXh0Q29udGVudCA9IGlzTmV3U3RhbXAgPyBgTkVXIFNUQU1QOiAke21pc3Npb24uc3RhbXBOYW1lLnRvVXBwZXJDYXNlKCl9YCA6IGBTVEFNUCBWRVJJRklFRDogJHttaXNzaW9uLnN0YW1wTmFtZS50b1VwcGVyQ2FzZSgpfWA7XG5cbiAgICBjb25zdCBhbGxDb21wbGV0ZSA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5sZW5ndGggPj0gTUlTU0lPTlMubGVuZ3RoO1xuICAgIHRoaXMuYnRuTmV4dE1pc3Npb24udGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5jdXJyZW50TWlzc2lvbkluZGV4ID09PSBNSVNTSU9OUy5sZW5ndGggLSAxXG4gICAgICAgID8gYWxsQ29tcGxldGVcbiAgICAgICAgICA/ICdWSUVXIEZVTEwgUEFTU1BPUlQgXHUyMTkyJ1xuICAgICAgICAgIDogJ0JBQ0sgVE8gTUlTU0lPTiAxIFx1MjE5MidcbiAgICAgICAgOiBgTkVYVDogJHtNSVNTSU9OU1t0aGlzLmN1cnJlbnRNaXNzaW9uSW5kZXggKyAxXS5zaG9ydFRpdGxlfSBcdTIxOTJgO1xuXG4gICAgdGhpcy5yZXN1bHRDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRUaXAoa2luZDogJ2luZm8nIHwgJ3dhcm5pbmcnIHwgJ3N1Y2Nlc3MnLCBpY29uOiBzdHJpbmcsIHRleHQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudGlwQm94RWwuY2xhc3NOYW1lID0gYHRpcC1ib3ggJHtraW5kfWA7XG4gICAgdGhpcy50aXBJY29uRWwudGV4dENvbnRlbnQgPSBpY29uO1xuICAgIHRoaXMudGlwQ29udGVudEVsLnRleHRDb250ZW50ID0gdGV4dDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHV0b3JpYWxCYW5uZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDw9IDAgfHwgdGhpcy5jdXJyZW50TWlzc2lvbkluZGV4ICE9PSAwIHx8IHRoaXMuc2F2ZS50dXRvcmlhbERvbmUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBCYWRnZS50ZXh0Q29udGVudCA9IGBTVEVQICR7dGhpcy50dXRvcmlhbFN0ZXB9LzNgO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnRHJhZyBvciB0YXAgYSBnbG93aW5nIERhdGEgQ2hpcCAobGlrZSBQZWFrIENyZXN0IDI2NCBubSBvciBXaWVuXHUyMDE5cyBDb25zdGFudCkgZnJvbSB0aGUgVGVsZXNjb3BlIFBsb3QuJztcbiAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsVGV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgICdEcm9wIG9yIHRhcCB0aGF0IGNoaXAgaW50byBpdHMgbWF0Y2hpbmcgZ2xvd2luZyB2YXJpYWJsZSBzbG90IGluc2lkZSBXaWVuXHUyMDE5cyBMYXcuJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbFRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnQWxsIHNsb3RzIGFyZSBmaWxsZWQhIFByZXNzIENPTVBVVEUgUkVTVUxUIHRvIGNhbGN1bGF0ZSBSaWdlbFx1MjAxOXMgc3VyZmFjZSB0ZW1wZXJhdHVyZSBhbmQgZWFybiB5b3VyIGZpcnN0IHN0YW1wLic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLnNhdmUudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHZvaWQgcGVyc2lzdExhYlNhdmUodGhpcy5zYXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkNvbmNlcHRNb2RhbChtaXNzaW9uOiBNaXNzaW9uRGVmKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmNvbmNlcHRFeWVicm93LnRleHRDb250ZW50ID0gbWlzc2lvbi5jb25jZXB0RXllYnJvdztcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IG1pc3Npb24uY29uY2VwdFRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEZvcm11bGFCYW5uZXIudGV4dENvbnRlbnQgPSBtaXNzaW9uLnN5bWJvbGljRm9ybXVsYTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gbWlzc2lvbi5jb25jZXB0Qm9keTtcblxuICAgIHRoaXMuY29uY2VwdEdsb3NzYXJ5LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBtaXNzaW9uLmdsb3NzYXJ5KSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtpdGVtLnRlcm19PC9kaXY+PGRpdiBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7aXRlbS5kZWZpbml0aW9ufTwvZGl2PmA7XG4gICAgICB0aGlzLmNvbmNlcHRHbG9zc2FyeS5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlQ29uY2VwdE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE1vZGFsT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuUGFzc3BvcnRNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnBhc3Nwb3J0TW9kYWxPcGVuID0gdHJ1ZTtcbiAgICBjb25zdCBlYXJuZWRDb3VudCA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5sZW5ndGg7XG4gICAgdGhpcy5wYXNzcG9ydFJhbmtFbC50ZXh0Q29udGVudCA9IGAke2dldEFzdHJvbm9tZXJSYW5rKGVhcm5lZENvdW50KX0gKCR7ZWFybmVkQ291bnR9LzQpYDtcblxuICAgIHRoaXMucGFzc3BvcnRHcmlkRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBtIG9mIE1JU1NJT05TKSB7XG4gICAgICBjb25zdCBlYXJuZWQgPSB0aGlzLnNhdmUuY29tcGxldGVkTWlzc2lvbnMuaW5jbHVkZXMobS5pZCk7XG4gICAgICBjb25zdCBlbnRyeSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZW50cnkuY2xhc3NOYW1lID0gYHBhc3Nwb3J0LWVudHJ5ICR7ZWFybmVkID8gJ2Vhcm5lZCcgOiAnbG9ja2VkJ31gO1xuICAgICAgZW50cnkuaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIGNsYXNzPVwicGFzc3BvcnQtZW50cnktaW1nXCIgc3JjPVwiJHttLnN0YW1wUGF0aH1cIiBhbHQ9XCIke20uc3RhbXBOYW1lfVwiIC8+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBhc3Nwb3J0LWVudHJ5LXRpdGxlXCI+JHttLnN0YW1wTmFtZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFzc3BvcnQtZW50cnktc3ViXCI+JHttLmxhd05hbWV9IFx1MjAyMiAke20udGFyZ2V0TmFtZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFzc3BvcnQtZW50cnktcmVzdWx0XCI+JHtlYXJuZWQgPyBtLnJlc3VsdFZhbHVlVGV4dCA6ICdOb3QgeWV0IG1lYXN1cmVkIFx1MjAxNCBjb21wbGV0ZSBtaXNzaW9uIHRvIHN0YW1wISd9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMucGFzc3BvcnRHcmlkRWwuYXBwZW5kQ2hpbGQoZW50cnkpO1xuICAgIH1cbiAgICB0aGlzLnBhc3Nwb3J0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlUGFzc3BvcnRNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnBhc3Nwb3J0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5wYXNzcG9ydE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlSWNvbigpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBsYWJBdWRpby5pc011dGVkKCkgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGFyZmllbGQudXBkYXRlKGR0KTtcbiAgICB0aGlzLnN0YXJmaWVsZC5yZW5kZXIoKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5wbG90UmVuZGVyZXIudXBkYXRlKGR0KTtcbiAgICAgIHRoaXMucGxvdFJlbmRlcmVyLnJlbmRlcigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9vcCh0czogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKHRzIC0gdGhpcy5sYXN0RnJhbWVUcykgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0RnJhbWVUcyA9IHRzO1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKG5leHRUcykgPT4gdGhpcy5sb29wKG5leHRUcykpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgZWFybmVkID0gdGhpcy5zYXZlLmNvbXBsZXRlZE1pc3Npb25zLmxlbmd0aDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiBlYXJuZWQgKiAyNTAsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICByYW5rOiBnZXRBc3Ryb25vbWVyUmFuayhlYXJuZWQpLFxuICAgICAgICBzdGFtcHNFYXJuZWQ6IGVhcm5lZCxcbiAgICAgICAgY3VycmVudE1pc3Npb246IHRoaXMuY3VycmVudE1pc3Npb24oKS5pZCxcbiAgICAgIH0sXG4gICAgICBtaXNzaW9uSW5kZXg6IHRoaXMuY3VycmVudE1pc3Npb25JbmRleCxcbiAgICAgIGNvbXBsZXRlZE1pc3Npb25zOiBbLi4udGhpcy5zYXZlLmNvbXBsZXRlZE1pc3Npb25zXSxcbiAgICAgIGZpbGxlZFNsb3RzOiB7IC4uLnRoaXMuZmlsbGVkU2xvdHMgfSxcbiAgICAgIGNvbmNlcHRNb2RhbE9wZW46IHRoaXMuY29uY2VwdE1vZGFsT3BlbixcbiAgICAgIHBhc3Nwb3J0TW9kYWxPcGVuOiB0aGlzLnBhc3Nwb3J0TW9kYWxPcGVuLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gbGFiLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdE1pc3Npb246IChpbmRleDogbnVtYmVyKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykgdGhpcy5lbnRlck9ic2VydmF0b3J5KCk7XG4gICAgICAgIHRoaXMuY2xvc2VDb25jZXB0TW9kYWwoKTtcbiAgICAgICAgdGhpcy5jbG9zZVBhc3Nwb3J0TW9kYWwoKTtcbiAgICAgICAgdGhpcy5sb2FkTWlzc2lvbihpbmRleCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIG9wZW5QYXNzcG9ydDogKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHRoaXMuZW50ZXJPYnNlcnZhdG9yeSgpO1xuICAgICAgICB0aGlzLmNsb3NlQ29uY2VwdE1vZGFsKCk7XG4gICAgICAgIHRoaXMub3BlblBhc3Nwb3J0TW9kYWwoKTtcbiAgICAgIH0sXG4gICAgICBhdXRvU29sdmVDdXJyZW50OiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykgdGhpcy5lbnRlck9ic2VydmF0b3J5KCk7XG4gICAgICAgIHRoaXMuY2xvc2VDb25jZXB0TW9kYWwoKTtcbiAgICAgICAgY29uc3QgbSA9IHRoaXMuY3VycmVudE1pc3Npb24oKTtcbiAgICAgICAgZm9yIChjb25zdCBzIG9mIG0uc2xvdHMpIHtcbiAgICAgICAgICB0aGlzLmFzc2lnbkNoaXBUb1Nsb3Qocy5pZCwgcy5leHBlY3RlZENoaXBJZCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5ldmFsdWF0ZUVxdWF0aW9uKCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgY29uc3QgbGFiID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG5uZXcgU3RhcmxpZ2h0RXF1YXRpb25MYWIoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFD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
