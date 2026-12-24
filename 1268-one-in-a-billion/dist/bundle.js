(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-fsNBLR/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-fsNBLR/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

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

  // src/content.ts
  var TUTORIAL_STEPS = [
    {
      id: "balance",
      label: "TUTORIAL 1 / 3 \xB7 BALANCE THE SCALE",
      desktopText: "Use A / D (or \u25C0 / \u25B6) to keep the balance beam level while Matter & Antimatter annihilate into golden light.",
      touchText: "Hold \u25C0 MATTER or ANTIMATTER \u25B6 to keep the balance beam level as pairs annihilate into light."
    },
    {
      id: "coolant",
      label: "TUTORIAL 2 / 3 \xB7 COOL THE CHAMBERS",
      desktopText: "Annihilation creates intense heat! Press C (or click a glowing chamber) to fire Cryo-Coolant and stay in the green Stable Zone.",
      touchText: "Annihilation creates intense heat! Tap \u2744 COOLANT (or tap either glowing chamber) to stay in the green Stable Zone."
    },
    {
      id: "observe",
      label: "TUTORIAL 3 / 3 \xB7 OBSERVE 1:1 ANNIHILATION",
      desktopText: "Keep the scale balanced until observation completes\u2014notice that at a perfect 1:1 ratio, ZERO matter survives!",
      touchText: "Keep the scale steady until observation completes\u2014notice that at a perfect 1:1 ratio, ZERO matter survives!"
    }
  ];
  var EXPLANATIONS = {
    annihilation: {
      id: "annihilation",
      tag: "EPOCH 1 \xB7 MATTER + ANTIMATTER = LIGHT",
      title: "The Great Annihilation",
      body: "One microsecond after the Big Bang, the universe was packed with equal amounts of Matter (Cyan) and Antimatter (Magenta). Whenever a particle meets its opposite twin, they annihilate\u2014turning 100% of their mass into pure light (golden photons).",
      callout: "Lab Mission: Keep the balance scale level and vent excess heat with Coolant. Watch how a perfectly equal 1:1 mix leaves behind an empty universe of pure light!"
    },
    cp_violation: {
      id: "cp_violation",
      tag: "EPOCH 2 \xB7 THE SAKHAROV SPARK",
      title: "CP-Violation: Breaking the Tie",
      body: "If Matter and Antimatter were exact mirror opposites, nothing would exist today! In 1967, physicist Andrei Sakharov explained that a tiny rule-break called CP-Violation lets heavy particles decay into Matter slightly more often than Antimatter: 1,000,000,001 to 1,000,000,000.",
      callout: "New Tool Unlocked \u2014 CP Injector! Press SPACE (or tap INJECT CP) when the scale is level and temperatures are green/stable to save surviving Matter Baryons!"
    },
    thermal_equilibrium: {
      id: "thermal_equilibrium",
      tag: "EPOCH 3 \xB7 THERMAL FREEZE-OUT",
      title: "Thermal Equilibrium & Cooling",
      body: 'In a super-hot plasma, particles constantly collide and erase asymmetries. Only as the early universe expands and cools out of thermal equilibrium can the tiny 1-in-a-billion matter excess "freeze out" and survive.',
      callout: "Watch the Thermal Spectrograph! Keep chambers out of the red Overheating zone (erratic jitter) using Coolant so your CP-Violation injections lock in cleanly."
    },
    cosmic_dawn: {
      id: "cosmic_dawn",
      tag: "EPOCH 4 \xB7 THE 10\u2079 : 1 COSMIC RATIO",
      title: "Why Anything Exists at All",
      body: "Today, astronomers measure roughly 1 billion Cosmic Microwave Background photons for every single proton or neutron (baryon) in space\u2014a 10\u2079 : 1 ratio! Those billion photons are the fossil flash of all the pairs that annihilated, while the 1 leftover particle built every star, planet, and person.",
      callout: "Final Lab Challenge: Sustain the 10\u2079 : 1 ratio through high-energy cosmic surges to ignite a brand-new starfield!"
    },
    sandbox: {
      id: "sandbox",
      tag: "FREE LAB \xB7 SANDBOX MODE",
      title: "Open Cosmology Sandbox",
      body: "Experiment freely with the Matter-Antimatter Fulcrum, Cryo-Coolant, and CP-Violation Injector! Watch how chamber temperature changes particle motion and how tiny asymmetries create stars in the observatory window.",
      callout: "Tip: You can tap or click directly on either containment chamber to vent localized heat!"
    }
  };
  var EPOCHS = [
    {
      index: 0,
      code: "EPOCH 1 / 4",
      name: "The Great Annihilation",
      timeStamp: "t = 10\u207B\u2076 s",
      cpUnlocked: false,
      targetProgress: 100,
      turbulenceStrength: 0.48,
      heatRate: 9.5,
      targetBaryons: 0,
      explanationId: "annihilation",
      victorySummary: "You witnessed 1:1 annihilation! Every pair turned into pure golden photons\u2014leaving zero matter for stars or planets. Ready to break the symmetry?"
    },
    {
      index: 1,
      code: "EPOCH 2 / 4",
      name: "The Sakharov Spark",
      timeStamp: "t = 10\u207B\u2075 s",
      cpUnlocked: true,
      targetProgress: 100,
      turbulenceStrength: 0.72,
      heatRate: 12,
      targetBaryons: 5,
      explanationId: "cp_violation",
      victorySummary: "Your CP-Violation pulses nudged the decay ratio to 1,000,000,001 : 1,000,000,000\u2014creating the first surviving Matter Baryons!"
    },
    {
      index: 2,
      code: "EPOCH 3 / 4",
      name: "Thermal Freeze-Out",
      timeStamp: "t = 10\u207B\u2074 s",
      cpUnlocked: true,
      targetProgress: 100,
      turbulenceStrength: 0.98,
      heatRate: 15.2,
      targetBaryons: 8,
      explanationId: "thermal_equilibrium",
      victorySummary: "By cooling the plasma chambers out of thermal equilibrium, you locked in the baryon excess before high-energy collisions could wash it away!"
    },
    {
      index: 3,
      code: "EPOCH 4 / 4",
      name: "Cosmic Dawn (10\u2079 : 1)",
      timeStamp: "t = 10\u207B\xB3 s",
      cpUnlocked: true,
      targetProgress: 100,
      turbulenceStrength: 1.22,
      heatRate: 17.8,
      targetBaryons: 10,
      explanationId: "cosmic_dawn",
      victorySummary: "Universe Forged! You locked in the real cosmic Photon-to-Baryon ratio of 10\u2079 : 1. Every star, planet, and atom in your observatory exists because of that one-in-a-billion leftover!"
    }
  ];
  var SANDBOX_EPOCH = {
    index: 4,
    code: "FREE LAB",
    name: "Cosmology Sandbox",
    timeStamp: "OPEN SIM",
    cpUnlocked: true,
    targetProgress: 999999,
    turbulenceStrength: 0.65,
    heatRate: 10.5,
    targetBaryons: 999,
    explanationId: "sandbox",
    victorySummary: "Open experimentation mode.",
    isSandbox: true
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Matter (Cyan)",
      badge: "q \xB7 p \xB7 e\u207B",
      definition: "Ordinary particles like quarks, protons, and electrons that build atoms, stars, planets, and living things."
    },
    {
      term: "Antimatter (Magenta)",
      badge: "q\u0304 \xB7 p\u0304 \xB7 e\u207A",
      definition: "The mirror-opposite twin of matter. An antiparticle has the exact same mass as its matter partner, but the opposite electrical charge."
    },
    {
      term: "Annihilation",
      badge: "E = mc\xB2",
      definition: "When a matter particle and its antimatter twin collide, both disappear completely and convert their mass into a bright burst of pure light energy."
    },
    {
      term: "Photon (Golden Light)",
      badge: "\u03B3",
      definition: "A tiny packet of light energy. Most of the light left over from the early universe\u2019s annihilations still fills space today as the Cosmic Microwave Background."
    },
    {
      term: "CP-Violation",
      badge: "Symmetry Break",
      definition: "A subtle rule-break in particle physics where nature treats matter and antimatter slightly differently during particle decay\u2014favoring matter by about 1 extra particle per billion pairs."
    },
    {
      term: "Baryon",
      badge: "Protons & Neutrons",
      definition: "Heavy matter particles made of three quarks (like protons and neutrons). Baryons form the atomic nuclei of everything we can see and touch."
    },
    {
      term: "Photon-to-Baryon Ratio (10\u2079 : 1)",
      badge: "\u03B7 \u2248 6 \xD7 10\u207B\xB9\u2070",
      definition: "For every 1 surviving matter baryon in the universe, there are roughly 1 billion photons of light\u2014direct fossil evidence of the 1,000,000,001 : 1,000,000,000 cosmic imbalance!"
    },
    {
      term: "Thermal Equilibrium",
      badge: "Cooling & Freeze-Out",
      definition: 'When a particle soup is too hot, reactions run forward and backward equally, erasing any asymmetry. Rapid cooling lets the tiny matter excess "freeze out" and survive.'
    }
  ];

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    sim;
    onReadyCallback;
    onChamberTapCallback;
    // Layout anchors
    cx = 640;
    cy = 360;
    apparatusScale = 1;
    beamHalfSpan = 210;
    pivotY = 420;
    // Sprites & graphics
    bg;
    skyContainer;
    fxGraphics;
    fulcrum;
    beam;
    matterChamber;
    antimatterChamber;
    matterHalo;
    antimatterHalo;
    cpInjector;
    coreGlow;
    // In-world labels with contrast backing
    matterLabel;
    antimatterLabel;
    coreLabel;
    // Dynamic particle pools
    streamParticles = [];
    chamberOrbiters = [];
    risingPhotons = [];
    skyStars = [];
    // Visual pulse timers
    coreFlashAlpha = 0;
    cpBeamAlpha = 0;
    coolantFlashMatter = 0;
    coolantFlashAnti = 0;
    constructor() {
      super({ key: "LabScene" });
    }
    bindExternal(sim, onReady, onChamberTap) {
      this.sim = sim;
      this.onReadyCallback = onReady;
      this.onChamberTapCallback = onChamberTap;
    }
    preload() {
      this.load.image("cosmic_lab_bg", "assets/backgrounds/cosmic_lab_bg.png");
      this.load.image("fulcrum_pedestal", "assets/sprites/fulcrum_pedestal.png");
      this.load.image("beam_arm", "assets/sprites/beam_arm.png");
      this.load.image("matter_chamber", "assets/sprites/matter_chamber.png");
      this.load.image("antimatter_chamber", "assets/sprites/antimatter_chamber.png");
      this.load.image("cp_injector", "assets/sprites/cp_injector.png");
    }
    ensureGlowTextures() {
      const makeRadial = (key, size, inner, mid, outer) => {
        if (this.textures.exists(key)) return;
        const tex = this.textures.createCanvas(key, size, size);
        if (!tex) return;
        const ctx = tex.getContext();
        const r = size / 2;
        const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
        grad.addColorStop(0, inner);
        grad.addColorStop(0.38, mid);
        grad.addColorStop(1, outer);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        tex.refresh();
      };
      makeRadial("glow_cyan", 64, "#ffffff", "rgba(0, 240, 255, 0.85)", "rgba(0, 240, 255, 0)");
      makeRadial("glow_magenta", 64, "#ffffff", "rgba(255, 42, 133, 0.85)", "rgba(255, 42, 133, 0)");
      makeRadial("glow_gold", 64, "#ffffff", "rgba(252, 211, 77, 0.9)", "rgba(252, 211, 77, 0)");
      makeRadial("glow_emerald", 128, "rgba(16, 185, 129, 0.65)", "rgba(16, 185, 129, 0.25)", "rgba(16, 185, 129, 0)");
      makeRadial("glow_halo", 128, "rgba(255, 255, 255, 0.85)", "rgba(255, 255, 255, 0.28)", "rgba(255, 255, 255, 0)");
    }
    create() {
      this.ensureGlowTextures();
      this.streamParticles = [];
      this.chamberOrbiters = [];
      this.risingPhotons = [];
      this.skyStars = [];
      this.coreFlashAlpha = 0;
      this.cpBeamAlpha = 0;
      this.bg = this.add.image(0, 0, "cosmic_lab_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.skyContainer = this.add.container(0, 0).setDepth(2);
      for (let i = 0; i < 28; i++) {
        const star = this.add.image(0, 0, i % 3 === 0 ? "glow_cyan" : "glow_gold").setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.35);
        this.skyContainer.add(star);
        this.skyStars.push({
          sprite: star,
          nx: 0.16 + i * 37 % 68 / 100,
          ny: 0.14 + i * 23 % 24 / 100,
          baseScale: 0.08 + i % 4 * 0.04,
          phase: i * 0.8,
          isBaryonStar: false
        });
      }
      this.fxGraphics = this.add.graphics().setDepth(4);
      this.matterHalo = this.add.image(0, 0, "glow_halo").setBlendMode(import_phaser.default.BlendModes.ADD).setTint(1096065).setAlpha(0.55).setDepth(5);
      this.antimatterHalo = this.add.image(0, 0, "glow_halo").setBlendMode(import_phaser.default.BlendModes.ADD).setTint(1096065).setAlpha(0.55).setDepth(5);
      this.fulcrum = this.add.image(0, 0, "fulcrum_pedestal").setOrigin(0.5, 0.25).setDepth(6);
      this.beam = this.add.image(0, 0, "beam_arm").setOrigin(0.5, 0.5).setDepth(7);
      this.matterChamber = this.add.image(0, 0, "matter_chamber").setOrigin(0.5, 0.5).setDepth(8).setInteractive({ useHandCursor: true });
      this.antimatterChamber = this.add.image(0, 0, "antimatter_chamber").setOrigin(0.5, 0.5).setDepth(8).setInteractive({ useHandCursor: true });
      this.matterChamber.on("pointerdown", () => {
        this.onChamberTapCallback?.("matter");
      });
      this.antimatterChamber.on("pointerdown", () => {
        this.onChamberTapCallback?.("antimatter");
      });
      this.cpInjector = this.add.image(0, 0, "cp_injector").setOrigin(0.5, 0.5).setDepth(9);
      this.coreGlow = this.add.image(0, 0, "glow_gold").setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(11).setAlpha(0.2);
      for (let i = 0; i < 16; i++) {
        const side = i % 2 === 0 ? "matter" : "antimatter";
        const spr = this.add.image(0, 0, side === "matter" ? "glow_cyan" : "glow_magenta").setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(10);
        this.streamParticles.push({
          sprite: spr,
          side,
          t: i / 16 % 1,
          speed: 0.42 + i % 3 * 0.08,
          phase: i * 0.9
        });
      }
      for (let i = 0; i < 14; i++) {
        const side = i < 7 ? "matter" : "antimatter";
        const spr = this.add.image(0, 0, side === "matter" ? "glow_cyan" : "glow_magenta").setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(9);
        this.chamberOrbiters.push({
          sprite: spr,
          side,
          angle: i % 7 * (Math.PI * 2 / 7),
          radius: 16 + i % 3 * 8,
          speed: 1.8 + i % 4 * 0.35
        });
      }
      const labelStyle = {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#e2e8f0",
        backgroundColor: "rgba(6, 10, 24, 0.78)",
        padding: { x: 7, y: 3 }
      };
      this.matterLabel = this.add.text(0, 0, "MATTER \xB7 CYAN", { ...labelStyle, color: "#67e8f9" }).setOrigin(0.5, 0).setDepth(12);
      this.antimatterLabel = this.add.text(0, 0, "ANTIMATTER \xB7 MAGENTA", { ...labelStyle, color: "#f472b6" }).setOrigin(0.5, 0).setDepth(12);
      this.coreLabel = this.add.text(0, 0, "ANNIHILATION CORE (E=mc\xB2)", { ...labelStyle, color: "#fde68a", fontSize: "12px" }).setOrigin(0.5, 0.5).setDepth(12);
      this.layoutScene(this.scale.width, this.scale.height);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.onReadyCallback?.();
    }
    handleResize(gameSize) {
      this.layoutScene(gameSize.width, gameSize.height);
    }
    layoutScene(w, h) {
      this.cx = w * 0.5;
      this.cy = h * 0.5;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(this.cx, this.cy).setScale(bgScale);
      const isPortrait = h > w;
      const baseFit = Math.min(w / (isPortrait ? 520 : 940), h / (isPortrait ? 860 : 620));
      this.apparatusScale = import_phaser.default.Math.Clamp(baseFit, 0.52, 1.18);
      this.pivotY = isPortrait ? h * 0.56 : h * 0.58;
      this.beamHalfSpan = 195 * this.apparatusScale;
      this.fulcrum.setPosition(this.cx, this.pivotY + 6 * this.apparatusScale).setScale(0.76 * this.apparatusScale);
      this.beam.setPosition(this.cx, this.pivotY).setScale(0.86 * this.apparatusScale);
      this.matterChamber.setScale(0.68 * this.apparatusScale);
      this.antimatterChamber.setScale(0.68 * this.apparatusScale);
      this.cpInjector.setPosition(this.cx, this.pivotY - 155 * this.apparatusScale).setScale(0.46 * this.apparatusScale);
      this.coreGlow.setPosition(this.cx, this.pivotY);
      this.coreLabel.setPosition(this.cx, this.pivotY + 128 * this.apparatusScale);
      for (const s of this.skyStars) {
        s.sprite.setPosition(w * s.nx, h * s.ny);
      }
    }
    triggerAnnihilationFlash(intensity) {
      this.coreFlashAlpha = Math.min(1, this.coreFlashAlpha + 0.55 * intensity);
      const count = intensity > 0.75 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        if (this.risingPhotons.length > 44) break;
        const p = this.add.image(
          this.cx + import_phaser.default.Math.Between(-18, 18) * this.apparatusScale,
          this.pivotY + import_phaser.default.Math.Between(-10, 10) * this.apparatusScale,
          "glow_gold"
        ).setBlendMode(import_phaser.default.BlendModes.ADD).setScale((0.28 + Math.random() * 0.25) * this.apparatusScale).setDepth(11);
        this.risingPhotons.push({
          sprite: p,
          vx: import_phaser.default.Math.FloatBetween(-65, 65) * this.apparatusScale,
          vy: import_phaser.default.Math.FloatBetween(-210, -120) * this.apparatusScale,
          life: 0,
          maxLife: import_phaser.default.Math.FloatBetween(0.75, 1.35)
        });
      }
    }
    triggerCpPulseVisual() {
      this.cpBeamAlpha = 1;
      this.coreFlashAlpha = 1;
      const w = this.scale.width;
      const h = this.scale.height;
      const nx = import_phaser.default.Math.FloatBetween(0.22, 0.78);
      const ny = import_phaser.default.Math.FloatBetween(0.15, 0.34);
      const star = this.add.image(w * nx, h * ny, "glow_cyan").setBlendMode(import_phaser.default.BlendModes.ADD).setScale(0.02).setAlpha(0.95);
      this.skyContainer.add(star);
      this.skyStars.push({
        sprite: star,
        nx,
        ny,
        baseScale: import_phaser.default.Math.FloatBetween(0.24, 0.38),
        phase: Math.random() * Math.PI * 2,
        isBaryonStar: true
      });
      this.tweens.add({
        targets: star,
        scale: 0.42,
        duration: 420,
        ease: "Back.easeOut"
      });
    }
    triggerCoolantVisual(side) {
      if (side === "both" || side === "matter") this.coolantFlashMatter = 1;
      if (side === "both" || side === "antimatter") this.coolantFlashAnti = 1;
    }
    getThermalColor(temp) {
      if (temp >= 85) return 15680580;
      if (temp >= 70) return 16096779;
      return 1096065;
    }
    update(_time, delta) {
      if (!this.sim) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.sim.step(dt);
      const t = this.sim.simTime;
      const tiltRad = this.sim.beamAngle * 0.28;
      this.beam.setRotation(tiltRad);
      const cos = Math.cos(tiltRad);
      const sin = Math.sin(tiltRad);
      const leftX = this.cx - cos * this.beamHalfSpan;
      const leftY = this.pivotY - sin * this.beamHalfSpan - 58 * this.apparatusScale;
      const rightX = this.cx + cos * this.beamHalfSpan;
      const rightY = this.pivotY + sin * this.beamHalfSpan - 58 * this.apparatusScale;
      const mJitter = this.sim.matterTemp >= 85 ? Math.sin(t * 58) * 3.5 * this.apparatusScale : 0;
      const aJitter = this.sim.antimatterTemp >= 85 ? Math.cos(t * 62) * 3.5 * this.apparatusScale : 0;
      this.matterChamber.setPosition(leftX + mJitter, leftY);
      this.antimatterChamber.setPosition(rightX + aJitter, rightY);
      this.matterLabel.setPosition(leftX, leftY + 86 * this.apparatusScale);
      this.antimatterLabel.setPosition(rightX, rightY + 86 * this.apparatusScale);
      const mColor = this.coolantFlashMatter > 0.1 ? 3718648 : this.getThermalColor(this.sim.matterTemp);
      const aColor = this.coolantFlashAnti > 0.1 ? 3718648 : this.getThermalColor(this.sim.antimatterTemp);
      this.matterHalo.setPosition(leftX, leftY).setTint(mColor).setScale((1.45 + this.sim.matterTemp / 100 * 0.45) * this.apparatusScale).setAlpha(0.32 + this.sim.matterTemp / 100 * 0.45);
      this.antimatterHalo.setPosition(rightX, rightY).setTint(aColor).setScale((1.45 + this.sim.antimatterTemp / 100 * 0.45) * this.apparatusScale).setAlpha(0.32 + this.sim.antimatterTemp / 100 * 0.45);
      this.coolantFlashMatter = Math.max(0, this.coolantFlashMatter - dt * 2.2);
      this.coolantFlashAnti = Math.max(0, this.coolantFlashAnti - dt * 2.2);
      this.fxGraphics.clear();
      this.fxGraphics.lineStyle(3 * this.apparatusScale, 61695, 0.25);
      this.fxGraphics.lineBetween(leftX - 18 * this.apparatusScale, 0, leftX, leftY - 64 * this.apparatusScale);
      this.fxGraphics.lineStyle(3 * this.apparatusScale, 16722565, 0.25);
      this.fxGraphics.lineBetween(rightX + 18 * this.apparatusScale, 0, rightX, rightY - 64 * this.apparatusScale);
      this.fxGraphics.lineStyle(4 * this.apparatusScale, 61695, 0.36);
      this.fxGraphics.lineBetween(leftX, leftY + 56 * this.apparatusScale, this.cx, this.pivotY);
      this.fxGraphics.lineStyle(4 * this.apparatusScale, 16722565, 0.36);
      this.fxGraphics.lineBetween(rightX, rightY + 56 * this.apparatusScale, this.cx, this.pivotY);
      if (this.cpBeamAlpha > 0.01) {
        this.fxGraphics.lineStyle(12 * this.apparatusScale, 16569165, this.cpBeamAlpha * 0.45);
        this.fxGraphics.lineBetween(
          this.cpInjector.x,
          this.cpInjector.y + 42 * this.apparatusScale,
          this.cx,
          this.pivotY
        );
        this.fxGraphics.lineStyle(4 * this.apparatusScale, 16777215, this.cpBeamAlpha * 0.9);
        this.fxGraphics.lineBetween(
          this.cpInjector.x,
          this.cpInjector.y + 42 * this.apparatusScale,
          this.cx,
          this.pivotY
        );
        this.cpBeamAlpha = Math.max(0, this.cpBeamAlpha - dt * 2.4);
      }
      if (this.coreFlashAlpha > 0.02) {
        const ringRadius = (1 - this.coreFlashAlpha) * 115 * this.apparatusScale + 18 * this.apparatusScale;
        this.fxGraphics.lineStyle(3.5 * this.apparatusScale, 16775116, this.coreFlashAlpha * 0.85);
        this.fxGraphics.strokeCircle(this.cx, this.pivotY, ringRadius);
        this.coreFlashAlpha = Math.max(0, this.coreFlashAlpha - dt * 2.5);
      }
      this.coreGlow.setPosition(this.cx, this.pivotY).setScale((0.75 + this.coreFlashAlpha * 1.45) * this.apparatusScale).setAlpha(0.28 + this.coreFlashAlpha * 0.72);
      for (const p of this.streamParticles) {
        p.t = (p.t + dt * p.speed) % 1;
        const sx = p.side === "matter" ? leftX : rightX;
        const sy = (p.side === "matter" ? leftY : rightY) + 46 * this.apparatusScale;
        const px = import_phaser.default.Math.Linear(sx, this.cx, p.t);
        const arcLift = Math.sin(p.t * Math.PI) * 26 * this.apparatusScale;
        const py = import_phaser.default.Math.Linear(sy, this.pivotY, p.t) - arcLift;
        p.sprite.setPosition(px, py).setScale((0.26 + Math.sin(p.t * Math.PI) * 0.14) * this.apparatusScale).setAlpha(0.55 + Math.sin(p.t * Math.PI) * 0.45);
      }
      for (const orb of this.chamberOrbiters) {
        const temp = orb.side === "matter" ? this.sim.matterTemp : this.sim.antimatterTemp;
        const hotFactor = Math.max(0, (temp - 65) / 35);
        orb.angle += dt * orb.speed * (1 + hotFactor * 3.2);
        const baseX = orb.side === "matter" ? leftX : rightX;
        const baseY = orb.side === "matter" ? leftY : rightY;
        const jitterX = hotFactor > 0.2 ? Math.sin(t * 48 + orb.angle * 3) * hotFactor * 12 * this.apparatusScale : 0;
        const jitterY = hotFactor > 0.2 ? Math.cos(t * 53 + orb.angle * 2) * hotFactor * 16 * this.apparatusScale : 0;
        const ox = baseX + Math.cos(orb.angle) * orb.radius * this.apparatusScale + jitterX;
        const oy = baseY + Math.sin(orb.angle * 1.5) * orb.radius * 1.4 * this.apparatusScale + jitterY;
        orb.sprite.setPosition(ox, oy).setScale((0.22 + hotFactor * 0.12) * this.apparatusScale).setTint(hotFactor > 0.55 ? 16557477 : 16777215);
      }
      for (let i = this.risingPhotons.length - 1; i >= 0; i--) {
        const rp = this.risingPhotons[i];
        rp.life += dt;
        rp.sprite.x += rp.vx * dt;
        rp.sprite.y += rp.vy * dt;
        const ratio = 1 - rp.life / rp.maxLife;
        rp.sprite.setAlpha(Math.max(0, ratio));
        if (rp.life >= rp.maxLife) {
          rp.sprite.destroy();
          this.risingPhotons.splice(i, 1);
        }
      }
      for (const s of this.skyStars) {
        const pulse = 0.72 + Math.sin(t * 2.2 + s.phase) * 0.28;
        s.sprite.setAlpha(s.isBaryonStar ? 0.85 * pulse : 0.42 * pulse);
        if (!s.isBaryonStar) {
          s.sprite.setScale(s.baseScale * (0.9 + pulse * 0.2));
        }
      }
    }
  };

  // src/simulation.ts
  var CosmologySim = class {
    screen = "title";
    paused = false;
    epochIndex = 0;
    epoch = EPOCHS[0];
    // Core physics & balance state
    beamAngle = 0;
    // -1 (tilted left/matter heavy) to +1 (tilted right/antimatter heavy)
    beamAngularVel = 0;
    matterTemp = 42;
    // 0..100 (<70 stable, 70..85 warm, >85 overheat)
    antimatterTemp = 40;
    stability = 100;
    // 0..100
    score = 0;
    combo = 0;
    // Cosmology readouts
    photonsCreated = 0;
    // displayed in millions/billions
    baryonsSaved = 0;
    totalBaryonsAllEpochs = 0;
    cpEta = 0;
    // target ~6.1 (x 10^-10, ~1 per billion)
    ratioProgress = 0;
    // 0..1 convergence toward 10^9 : 1
    epochProgress = 0;
    // 0..100
    // Controls & cooldowns
    trimLeft = false;
    trimRight = false;
    coolantCharge = 1;
    // 0..1
    cpCharge = 1;
    // 0..1
    // Tutorial tracking (Epoch 1)
    tutorialStep = 0;
    // 0: trim, 1: coolant, 2: observe, 3: done
    trimHeldTime = 0;
    coolantUsedCount = 0;
    // Timers & spectrograph history
    simTime = 0;
    annihilationAccum = 0;
    warningCooldown = 0;
    thermalHistory = [];
    historyAccum = 0;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.seedHistory();
    }
    seedHistory() {
      this.thermalHistory = [];
      for (let i = 0; i < 48; i++) {
        this.thermalHistory.push({ m: 42, a: 40 });
      }
    }
    startEpoch(index, keepScore = false) {
      const isSandbox = index >= EPOCHS.length;
      this.epochIndex = isSandbox ? EPOCHS.length : Math.max(0, index);
      this.epoch = isSandbox ? SANDBOX_EPOCH : EPOCHS[this.epochIndex];
      this.screen = "playing";
      this.paused = false;
      if (!keepScore) {
        this.score = 0;
        this.totalBaryonsAllEpochs = 0;
      }
      this.beamAngle = 0;
      this.beamAngularVel = 0;
      this.matterTemp = 44;
      this.antimatterTemp = 42;
      this.stability = 100;
      this.baryonsSaved = 0;
      this.epochProgress = 0;
      this.coolantCharge = 1;
      this.cpCharge = 1;
      this.combo = 0;
      this.annihilationAccum = 0;
      this.warningCooldown = 0;
      if (this.epochIndex === 0) {
        this.photonsCreated = 0;
        this.cpEta = 0;
        this.ratioProgress = 0;
        this.tutorialStep = 0;
        this.trimHeldTime = 0;
        this.coolantUsedCount = 0;
      } else {
        this.tutorialStep = TUTORIAL_STEPS.length;
        if (this.epochIndex === 1) {
          this.cpEta = 0.8;
          this.ratioProgress = 0.12;
        } else if (this.epochIndex === 2) {
          this.cpEta = 3.2;
          this.ratioProgress = 0.52;
        } else if (this.epochIndex === 3) {
          this.cpEta = 4.9;
          this.ratioProgress = 0.78;
        } else {
          this.cpEta = 6.1;
          this.ratioProgress = 1;
        }
      }
      this.seedHistory();
    }
    triggerCoolant(side = "both") {
      if (this.screen !== "playing" || this.paused) return false;
      if (this.coolantCharge < 0.45) return false;
      if (side === "both") {
        this.matterTemp = Math.max(24, this.matterTemp - 28);
        this.antimatterTemp = Math.max(24, this.antimatterTemp - 28);
        this.coolantCharge = Math.max(0, this.coolantCharge - 0.72);
      } else if (side === "matter") {
        this.matterTemp = Math.max(20, this.matterTemp - 36);
        this.coolantCharge = Math.max(0, this.coolantCharge - 0.48);
      } else {
        this.antimatterTemp = Math.max(20, this.antimatterTemp - 36);
        this.coolantCharge = Math.max(0, this.coolantCharge - 0.48);
      }
      this.stability = Math.min(100, this.stability + 4);
      this.coolantUsedCount += 1;
      this.callbacks.onCoolant(side);
      if (this.epochIndex === 0 && this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.callbacks.onTutorialAdvance(2);
      }
      return true;
    }
    triggerCpInject() {
      if (this.screen !== "playing" || this.paused) return false;
      if (!this.epoch.cpUnlocked) {
        this.callbacks.onCpInject(false, "Unlocks in Epoch 2 (Sakharov Spark)");
        return false;
      }
      if (this.cpCharge < 0.95) {
        return false;
      }
      const balanced = Math.abs(this.beamAngle) <= 0.42;
      const maxTemp = Math.max(this.matterTemp, this.antimatterTemp);
      const coolEnough = maxTemp < 85;
      if (!balanced) {
        this.cpCharge = 0.55;
        this.combo = 0;
        this.callbacks.onCpInject(false, "Level the Balance Scale before injecting CP!");
        return false;
      }
      if (!coolEnough) {
        this.cpCharge = 0.55;
        this.combo = 0;
        this.callbacks.onCpInject(false, "Chamber overheating! Fire Coolant first!");
        return false;
      }
      this.cpCharge = 0;
      const isPerfect = Math.abs(this.beamAngle) <= 0.22 && maxTemp < 70;
      const quality = isPerfect ? "perfect" : "good";
      this.baryonsSaved += 1;
      this.totalBaryonsAllEpochs += 1;
      this.combo += 1;
      const pts = (isPerfect ? 250 : 160) + Math.min(150, this.combo * 25);
      this.score += pts;
      this.matterTemp = Math.min(100, this.matterTemp + 8);
      this.antimatterTemp = Math.min(100, this.antimatterTemp + 6);
      this.beamAngularVel -= 0.14;
      const targetEta = 6.1;
      this.cpEta = Math.min(targetEta, this.cpEta + (isPerfect ? 0.65 : 0.45));
      this.ratioProgress = Math.min(1, this.cpEta / targetEta);
      if (!this.epoch.isSandbox) {
        const progressPerBaryon = 100 / Math.max(1, this.epoch.targetBaryons);
        this.epochProgress = Math.min(100, this.epochProgress + progressPerBaryon * (isPerfect ? 1.08 : 0.92));
      }
      this.callbacks.onCpInject(true);
      this.callbacks.onBaryonBorn(1, quality);
      if (!this.epoch.isSandbox && this.epochProgress >= 100) {
        this.completeEpoch();
      }
      return true;
    }
    completeEpoch() {
      this.epochProgress = 100;
      this.score += 500;
      this.paused = true;
      this.callbacks.onEpochComplete(this.epoch);
    }
    step(dt) {
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      this.simTime += clampedDt;
      if (this.screen === "title") {
        this.beamAngle = Math.sin(this.simTime * 0.9) * 0.14;
        this.matterTemp = 45 + Math.sin(this.simTime * 1.1) * 8;
        this.antimatterTemp = 45 + Math.cos(this.simTime * 1) * 8;
        this.annihilationAccum += clampedDt;
        if (this.annihilationAccum >= 0.42) {
          this.annihilationAccum = 0;
          this.callbacks.onAnnihilation(0.7);
        }
        return;
      }
      if (this.screen !== "playing" || this.paused) {
        return;
      }
      this.coolantCharge = Math.min(1, this.coolantCharge + clampedDt * 0.58);
      this.cpCharge = Math.min(1, this.cpCharge + clampedDt * 0.56);
      const turb = this.epoch.turbulenceStrength;
      const cosmicDrift = (Math.sin(this.simTime * 0.85) * 0.65 + Math.sin(this.simTime * 1.95 + 1.4) * 0.42 + Math.cos(this.simTime * 0.42) * 0.35) * turb;
      let playerTorque = 0;
      if (this.trimLeft) playerTorque -= 2.45;
      if (this.trimRight) playerTorque += 2.45;
      if (this.trimLeft || this.trimRight) {
        this.trimHeldTime += clampedDt;
        if (this.epochIndex === 0 && this.tutorialStep === 0 && this.trimHeldTime >= 0.35) {
          this.tutorialStep = 1;
          this.matterTemp = Math.max(this.matterTemp, 73);
          this.antimatterTemp = Math.max(this.antimatterTemp, 71);
          this.callbacks.onTutorialAdvance(1);
        }
      }
      const spring = -this.beamAngle * 0.9;
      const accel = cosmicDrift + playerTorque + spring;
      this.beamAngularVel += accel * clampedDt;
      this.beamAngularVel *= Math.exp(-3.1 * clampedDt);
      this.beamAngle = Math.max(-1, Math.min(1, this.beamAngle + this.beamAngularVel * clampedDt));
      const balanceQuality = Math.max(0, 1 - Math.abs(this.beamAngle) / 0.55);
      const annihInterval = 0.24 + (1 - balanceQuality) * 0.45;
      this.annihilationAccum += clampedDt;
      if (this.annihilationAccum >= annihInterval) {
        this.annihilationAccum = 0;
        const intensity = 0.45 + balanceQuality * 0.55;
        this.photonsCreated += Math.round(120 + balanceQuality * 240);
        this.score += Math.round(5 + balanceQuality * 10);
        this.callbacks.onAnnihilation(intensity);
      }
      const baseHeat = this.epoch.heatRate * (0.55 + balanceQuality * 0.55);
      const leftBias = this.beamAngle < 0 ? 1 + Math.abs(this.beamAngle) * 0.7 : 0.85;
      const rightBias = this.beamAngle > 0 ? 1 + Math.abs(this.beamAngle) * 0.7 : 0.85;
      const mCool = (this.matterTemp - 32) * 0.14;
      const aCool = (this.antimatterTemp - 32) * 0.14;
      this.matterTemp = Math.max(20, Math.min(100, this.matterTemp + (baseHeat * leftBias - mCool) * clampedDt));
      this.antimatterTemp = Math.max(20, Math.min(100, this.antimatterTemp + (baseHeat * rightBias - aCool) * clampedDt));
      this.warningCooldown = Math.max(0, this.warningCooldown - clampedDt);
      const mOverheat = this.matterTemp >= 85;
      const aOverheat = this.antimatterTemp >= 85;
      const extremeTilt = Math.abs(this.beamAngle) >= 0.78;
      let stabilityDelta = 0;
      if (mOverheat) stabilityDelta -= 8.5;
      if (aOverheat) stabilityDelta -= 8.5;
      if (extremeTilt) stabilityDelta -= 7.5;
      if (!mOverheat && !aOverheat && !extremeTilt && balanceQuality > 0.4) {
        stabilityDelta += 4.2;
      }
      this.stability = Math.max(0, Math.min(100, this.stability + stabilityDelta * clampedDt));
      if ((mOverheat || aOverheat) && this.warningCooldown <= 0) {
        this.warningCooldown = 2.6;
        this.callbacks.onThermalWarning(this.matterTemp >= this.antimatterTemp ? "matter" : "antimatter");
      }
      if (this.epochIndex === 0 && !this.epoch.isSandbox) {
        if (this.tutorialStep >= 2 && balanceQuality > 0.35 && !mOverheat && !aOverheat) {
          this.epochProgress = Math.min(100, this.epochProgress + clampedDt * 13.5);
          if (this.epochProgress >= 100) {
            this.tutorialStep = 3;
            this.completeEpoch();
          }
        }
      }
      this.historyAccum += clampedDt;
      if (this.historyAccum >= 0.085) {
        this.historyAccum = 0;
        this.thermalHistory.push({ m: this.matterTemp, a: this.antimatterTemp });
        if (this.thermalHistory.length > 48) {
          this.thermalHistory.shift();
        }
      }
      if (!this.epoch.isSandbox && this.stability <= 0) {
        this.screen = "gameover";
        this.paused = true;
        const reason = mOverheat || aOverheat ? "Containment lost due to chamber overheating! Use Cryo-Coolant when temperatures enter the amber/red zone." : "Balance fulcrum tipped past magnetic containment limits! Keep Matter and Antimatter streams trimmed.";
        this.callbacks.onGameOver(reason);
      }
    }
    getFormattedRatio() {
      if (this.baryonsSaved === 0 && this.epochIndex === 0) {
        return "\u221E : 1 (Pure Light)";
      }
      if (this.ratioProgress >= 0.96) {
        return "10\u2079 : 1 (LOCKED!)";
      }
      const approxBillions = Math.max(1, Math.round(1 / Math.max(0.08, this.ratioProgress)));
      return `${approxBillions}\xD710\u2079 : 1`;
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    sim;
    actions;
    skipBriefings = false;
    isTouch = false;
    toastTimer = null;
    modalOpen = false;
    currentExplanationId = null;
    resultMode = "epoch";
    // DOM references
    titleOverlay = document.getElementById("title-overlay");
    hudTop = document.getElementById("hud-top");
    hudMid = document.getElementById("hud-mid");
    hudBottom = document.getElementById("hud-bottom");
    tutorialBanner = document.getElementById("tutorial-banner");
    explanationModal = document.getElementById("explanation-modal");
    glossaryModal = document.getElementById("glossary-modal");
    resultModal = document.getElementById("result-modal");
    toastBanner = document.getElementById("toast-banner");
    spectroCanvas = document.getElementById("spectrograph-canvas");
    spectroCtx = this.spectroCanvas.getContext("2d");
    constructor(sim, actions, initialSkipBriefings = false) {
      this.sim = sim;
      this.actions = actions;
      this.skipBriefings = initialSkipBriefings;
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.populateGlossary();
      this.applyDeviceCopy();
      this.bindEvents();
    }
    applyDeviceCopy() {
      const subLeft = document.getElementById("sub-trim-left");
      const subRight = document.getElementById("sub-trim-right");
      const subCool = document.getElementById("sub-coolant");
      const subCp = document.getElementById("sub-cp");
      if (this.isTouch) {
        if (subLeft) subLeft.textContent = "Hold to Trim";
        if (subRight) subRight.textContent = "Hold to Trim";
        if (subCool) subCool.textContent = "Tap or Tap Chamber";
        if (subCp) subCp.textContent = "Tap \xB7 +10\u207B\u2079 Bias";
      }
    }
    populateGlossary() {
      const list = document.getElementById("glossary-list");
      if (!list) return;
      list.innerHTML = "";
      for (const entry of GLOSSARY_ENTRIES) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `
        <div class="glossary-term">
          <span>${entry.term}</span>
          <span class="glossary-badge">${entry.badge}</span>
        </div>
        <p class="glossary-def">${entry.definition}</p>
      `;
        list.appendChild(card);
      }
    }
    bindEvents() {
      const btnStart = document.getElementById("btn-start-game");
      btnStart?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.actions.onStartGame();
      });
      document.getElementById("btn-title-glossary")?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.openGlossary();
      });
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.openGlossary();
      });
      document.getElementById("btn-glossary-close")?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.closeGlossary();
      });
      document.getElementById("btn-guide")?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.showExplanation(this.sim.epoch.explanationId, true);
      });
      const btnMute = document.getElementById("btn-mute");
      btnMute?.addEventListener("click", () => {
        const muted = this.actions.onToggleMute();
        if (btnMute) btnMute.textContent = muted ? "MUTED" : "SFX ON";
      });
      document.getElementById("btn-exp-continue")?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.closeExplanation();
      });
      document.getElementById("btn-exp-skip")?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.skipBriefings = true;
        this.actions.onSkipBriefingsChange(true);
        this.closeExplanation();
      });
      document.getElementById("btn-res-primary")?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.resultModal.classList.add("hidden");
        this.modalOpen = false;
        if (this.resultMode === "gameover") {
          this.actions.onRetryEpoch();
        } else if (this.resultMode === "victory") {
          this.actions.onStartGame();
        } else {
          this.actions.onNextEpoch();
        }
      });
      document.getElementById("btn-res-secondary")?.addEventListener("click", () => {
        this.actions.onUiClick();
        this.resultModal.classList.add("hidden");
        this.modalOpen = false;
        this.actions.onStartSandbox();
      });
      const bindHold = (el, onDown, onUp) => {
        if (!el) return;
        el.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          el.classList.add("active");
          onDown();
        });
        const release = () => {
          el.classList.remove("active");
          onUp();
        };
        el.addEventListener("pointerup", release);
        el.addEventListener("pointerleave", release);
        el.addEventListener("pointercancel", release);
      };
      bindHold(
        document.getElementById("btn-trim-left"),
        () => {
          this.sim.trimLeft = true;
        },
        () => {
          this.sim.trimLeft = false;
        }
      );
      bindHold(
        document.getElementById("btn-trim-right"),
        () => {
          this.sim.trimRight = true;
        },
        () => {
          this.sim.trimRight = false;
        }
      );
      document.getElementById("btn-coolant")?.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.actions.onTriggerCoolant();
      });
      document.getElementById("btn-cp-inject")?.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.actions.onTriggerCp();
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (e.code === "Escape") {
          if (!this.glossaryModal.classList.contains("hidden")) {
            this.closeGlossary();
            return;
          }
          if (!this.explanationModal.classList.contains("hidden")) {
            this.closeExplanation();
            return;
          }
        }
        if (this.sim.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          this.actions.onStartGame();
          return;
        }
        if (!this.explanationModal.classList.contains("hidden") && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          this.closeExplanation();
          return;
        }
        if (this.sim.screen !== "playing" || this.modalOpen) return;
        if (e.code === "ArrowLeft" || e.code === "KeyA") {
          this.sim.trimLeft = true;
          document.getElementById("btn-trim-left")?.classList.add("active");
        } else if (e.code === "ArrowRight" || e.code === "KeyD") {
          this.sim.trimRight = true;
          document.getElementById("btn-trim-right")?.classList.add("active");
        } else if (e.code === "KeyC" || e.code === "KeyW" || e.code === "ArrowUp") {
          e.preventDefault();
          this.actions.onTriggerCoolant();
        } else if (e.code === "Space") {
          e.preventDefault();
          this.actions.onTriggerCp();
        }
      });
      window.addEventListener("keyup", (e) => {
        if (e.code === "ArrowLeft" || e.code === "KeyA") {
          this.sim.trimLeft = false;
          document.getElementById("btn-trim-left")?.classList.remove("active");
        } else if (e.code === "ArrowRight" || e.code === "KeyD") {
          this.sim.trimRight = false;
          document.getElementById("btn-trim-right")?.classList.remove("active");
        }
      });
    }
    syncScreenVisibility() {
      const isTitle = this.sim.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudTop.classList.toggle("hidden", isTitle);
      this.hudMid.classList.toggle("hidden", isTitle);
      this.hudBottom.classList.toggle("hidden", isTitle);
    }
    showExplanation(id, force = false) {
      if (!force && this.skipBriefings) return;
      const card = EXPLANATIONS[id];
      if (!card) return;
      this.currentExplanationId = id;
      this.sim.paused = true;
      this.modalOpen = true;
      const tag = document.getElementById("exp-tag");
      const title = document.getElementById("exp-title");
      const body = document.getElementById("exp-body");
      const callout = document.getElementById("exp-callout");
      if (tag) tag.textContent = card.tag;
      if (title) title.textContent = card.title;
      if (body) body.textContent = card.body;
      if (callout) callout.textContent = card.callout;
      this.explanationModal.classList.remove("hidden");
    }
    closeExplanation() {
      this.explanationModal.classList.add("hidden");
      this.modalOpen = false;
      this.currentExplanationId = null;
      if (this.sim.screen === "playing") {
        this.sim.paused = false;
      }
    }
    openGlossary() {
      this.modalOpen = true;
      if (this.sim.screen === "playing") {
        this.sim.paused = true;
      }
      this.glossaryModal.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
      if (!this.currentExplanationId && this.resultModal.classList.contains("hidden")) {
        this.modalOpen = false;
        if (this.sim.screen === "playing") {
          this.sim.paused = false;
        }
      }
    }
    showEpochResult(epoch) {
      const isFinal = epoch.index >= EPOCHS.length - 1;
      this.resultMode = isFinal ? "victory" : "epoch";
      this.modalOpen = true;
      const tag = document.getElementById("res-tag");
      const title = document.getElementById("res-title");
      const body = document.getElementById("res-body");
      const ratio = document.getElementById("res-ratio");
      const baryons = document.getElementById("res-baryons");
      const score = document.getElementById("res-score");
      const btnPrimary = document.getElementById("btn-res-primary");
      const btnSecondary = document.getElementById("btn-res-secondary");
      if (tag) tag.textContent = isFinal ? "COSMIC DAWN \xB7 UNIVERSE FORGED!" : `${epoch.code} COMPLETE`;
      if (title) title.textContent = isFinal ? "Matter Survived Annihilation!" : `${epoch.name} Complete`;
      if (body) body.textContent = epoch.victorySummary;
      if (ratio) ratio.textContent = this.sim.getFormattedRatio();
      if (baryons) baryons.textContent = `${this.sim.totalBaryonsAllEpochs}`;
      if (score) score.textContent = `${this.sim.score}`;
      if (btnPrimary) btnPrimary.textContent = isFinal ? "PLAY AGAIN" : "NEXT EPOCH";
      if (btnSecondary) btnSecondary.textContent = "SANDBOX LAB";
      this.resultModal.classList.remove("hidden");
    }
    showGameOver(reason) {
      this.resultMode = "gameover";
      this.modalOpen = true;
      const tag = document.getElementById("res-tag");
      const title = document.getElementById("res-title");
      const body = document.getElementById("res-body");
      const ratio = document.getElementById("res-ratio");
      const baryons = document.getElementById("res-baryons");
      const score = document.getElementById("res-score");
      const btnPrimary = document.getElementById("btn-res-primary");
      const btnSecondary = document.getElementById("btn-res-secondary");
      if (tag) tag.textContent = "CONTAINMENT QUENCH";
      if (title) title.textContent = "Chamber Stability Lost";
      if (body) body.textContent = reason;
      if (ratio) ratio.textContent = this.sim.getFormattedRatio();
      if (baryons) baryons.textContent = `${this.sim.totalBaryonsAllEpochs}`;
      if (score) score.textContent = `${this.sim.score}`;
      if (btnPrimary) btnPrimary.textContent = "RETRY EPOCH";
      if (btnSecondary) btnSecondary.textContent = "SANDBOX LAB";
      this.resultModal.classList.remove("hidden");
    }
    showToast(msg) {
      this.toastBanner.textContent = msg;
      this.toastBanner.classList.remove("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.add("hidden");
      }, 2400);
    }
    setMutedLabel(muted) {
      const btnMute = document.getElementById("btn-mute");
      if (btnMute) btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    updateHud() {
      this.syncScreenVisibility();
      if (this.sim.screen === "title") return;
      const epochTag = document.getElementById("hud-epoch-tag");
      const epochName = document.getElementById("hud-epoch-name");
      const scoreEl = document.getElementById("hud-score");
      const baryonsEl = document.getElementById("hud-baryons");
      const ratioText = document.getElementById("hud-ratio-text");
      const ratioFill = document.getElementById("meter-ratio-fill");
      const progPct = document.getElementById("hud-progress-pct");
      const stabPct = document.getElementById("hud-stability-pct");
      const stabFill = document.getElementById("meter-stability-fill");
      const etaVal = document.getElementById("hud-eta-val");
      const tempStatus = document.getElementById("hud-temp-status");
      const tempM = document.getElementById("hud-temp-matter");
      const tempA = document.getElementById("hud-temp-anti");
      const barCoolant = document.getElementById("bar-coolant");
      const barCp = document.getElementById("bar-cp");
      const btnCp = document.getElementById("btn-cp-inject");
      if (epochTag) epochTag.textContent = `${this.sim.epoch.code} \xB7 ${this.sim.epoch.timeStamp}`;
      if (epochName) epochName.textContent = this.sim.epoch.name;
      if (scoreEl) scoreEl.textContent = `${this.sim.score}`;
      if (baryonsEl) baryonsEl.textContent = `${this.sim.totalBaryonsAllEpochs}`;
      if (ratioText) ratioText.textContent = this.sim.getFormattedRatio();
      if (ratioFill) {
        const pct = this.sim.epoch.isSandbox ? Math.round(this.sim.ratioProgress * 100) : Math.round(this.sim.epochProgress);
        ratioFill.style.width = `${Math.max(4, pct)}%`;
      }
      if (progPct) {
        progPct.textContent = this.sim.epoch.isSandbox ? "OPEN" : `${Math.round(this.sim.epochProgress)}%`;
      }
      if (stabPct) stabPct.textContent = `${Math.round(this.sim.stability)}%`;
      if (stabFill) stabFill.style.width = `${Math.round(this.sim.stability)}%`;
      if (etaVal) etaVal.textContent = `${this.sim.cpEta.toFixed(1)} \xD7 10\u207B\xB9\u2070`;
      const mGeV = Math.round(200 + this.sim.matterTemp * 10);
      const aGeV = Math.round(200 + this.sim.antimatterTemp * 10);
      if (tempM) tempM.textContent = `${mGeV} GeV`;
      if (tempA) tempA.textContent = `${aGeV} GeV`;
      const maxT = Math.max(this.sim.matterTemp, this.sim.antimatterTemp);
      if (tempStatus) {
        if (maxT >= 85) {
          tempStatus.textContent = "OVERHEAT!";
          tempStatus.style.color = "#ef4444";
        } else if (maxT >= 70) {
          tempStatus.textContent = "WARM";
          tempStatus.style.color = "#f59e0b";
        } else {
          tempStatus.textContent = "STABLE";
          tempStatus.style.color = "#10b981";
        }
      }
      if (barCoolant) barCoolant.style.width = `${Math.round(this.sim.coolantCharge * 100)}%`;
      if (barCp) barCp.style.width = `${Math.round(this.sim.cpCharge * 100)}%`;
      if (btnCp) btnCp.classList.toggle("locked", !this.sim.epoch.cpUnlocked);
      if (this.sim.epochIndex === 0 && this.sim.tutorialStep < TUTORIAL_STEPS.length) {
        const step = TUTORIAL_STEPS[this.sim.tutorialStep];
        this.tutorialBanner.classList.remove("hidden");
        const lbl = document.getElementById("tut-step-label");
        const txt = document.getElementById("tut-step-text");
        if (lbl) lbl.textContent = step.label;
        if (txt) txt.textContent = this.isTouch ? step.touchText : step.desktopText;
      } else {
        this.tutorialBanner.classList.add("hidden");
      }
      this.drawSpectrograph();
    }
    drawSpectrograph() {
      const ctx = this.spectroCtx;
      if (!ctx) return;
      const w = this.spectroCanvas.width;
      const h = this.spectroCanvas.height;
      ctx.clearRect(0, 0, w, h);
      const hotY = h * (1 - 0.85);
      ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
      ctx.fillRect(0, 0, w, hotY);
      const stableTop = h * (1 - 0.7);
      ctx.fillStyle = "rgba(16, 185, 129, 0.12)";
      ctx.fillRect(0, stableTop, w, h - stableTop);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, hotY);
      ctx.lineTo(w, hotY);
      ctx.stroke();
      const hist = this.sim.thermalHistory;
      if (hist.length < 2) return;
      const plotLine = (selector, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < hist.length; i++) {
          const x = i / (hist.length - 1) * w;
          const y = h * (1 - selector(hist[i]) / 100);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      plotLine((p) => p.m, "#00f0ff");
      plotLine((p) => p.a, "#ff2a85");
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    highestEpoch: 0,
    skipBriefings: false
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const rawSave = await loadState("one_in_a_billion_save", DEFAULT_SAVE);
    const saveData = {
      schemaVersion: 1,
      bestScore: Number.isFinite(rawSave?.bestScore) ? Number(rawSave.bestScore) : 0,
      highestEpoch: Number.isFinite(rawSave?.highestEpoch) ? Number(rawSave.highestEpoch) : 0,
      skipBriefings: Boolean(rawSave?.skipBriefings)
    };
    const audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: "one_in_a_billion_muted",
      defaultSfxMinGapMs: 70
    });
    let audioLoaded = false;
    const audioLoadPromise = audio.load({
      bgm: "assets/audio/bgm_cosmic_lab.mp3",
      annihilate: "assets/audio/sfx_annihilate.wav",
      inject: "assets/audio/sfx_inject.wav",
      coolant: "assets/audio/sfx_coolant.wav",
      warning: "assets/audio/sfx_warning.wav",
      success: "assets/audio/sfx_success.wav",
      baryon: "assets/audio/sfx_baryon.wav",
      click: "assets/audio/sfx_ui_click.wav"
    }).then(() => {
      audioLoaded = true;
    }).catch(() => {
      audioLoaded = false;
    });
    let bgmStarted = false;
    const ensureAudioUnlocked = () => {
      audio.unlock();
      if (!bgmStarted) {
        bgmStarted = true;
        audioLoadPromise.then(() => {
          if (audioLoaded) {
            audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
      }
    };
    window.addEventListener("pointerdown", ensureAudioUnlocked, { once: true });
    window.addEventListener("keydown", ensureAudioUnlocked, { once: true });
    let labScene;
    let hud;
    const sim = new CosmologySim({
      onAnnihilation: (intensity) => {
        labScene?.triggerAnnihilationFlash(intensity);
        if (sim.screen === "playing" && !sim.paused) {
          audio.playSfx("annihilate", { volume: 0.24 * intensity, rate: 0.94 + Math.random() * 0.14, minGapMs: 260 });
        }
      },
      onBaryonBorn: (_count, quality) => {
        labScene?.triggerCpPulseVisual();
        audio.playSfx("baryon", { volume: 0.72, rate: quality === "perfect" ? 1.08 : 0.96 });
        hud?.showToast(
          quality === "perfect" ? "\u2726 PERFECT CP PULSE! +1 Surviving Matter Baryon!" : "\u2726 CP Pulse Locked! +1 Matter Baryon Saved!"
        );
      },
      onCpInject: (success, reason) => {
        if (success) {
          audio.playSfx("inject", { volume: 0.65 });
        } else {
          audio.playSfx("warning", { volume: 0.45 });
          if (reason) hud?.showToast(reason);
        }
      },
      onCoolant: (side) => {
        labScene?.triggerCoolantVisual(side);
        audio.playSfx("coolant", { volume: 0.58 });
      },
      onThermalWarning: (side) => {
        audio.playSfx("warning", { volume: 0.52, minGapMs: 1800 });
        hud?.showToast(
          side === "matter" ? "\u26A0 Matter Chamber overheating! Fire Coolant!" : "\u26A0 Antimatter Chamber overheating! Fire Coolant!"
        );
      },
      onTutorialAdvance: (stepIndex) => {
        audio.playSfx("click", { volume: 0.6, rate: 1.15 });
        if (stepIndex === 1) {
          hud?.showToast("Great balance! Now cool the warming chambers!");
        } else if (stepIndex === 2) {
          hud?.showToast("Nice cooling! Keep steady to complete observation!");
        }
      },
      onEpochComplete: (epoch) => {
        audio.playSfx("success", { volume: 0.8 });
        saveData.bestScore = Math.max(saveData.bestScore, sim.score);
        saveData.highestEpoch = Math.max(saveData.highestEpoch, epoch.index + 1);
        saveState("one_in_a_billion_save", saveData).catch(() => {
        });
        hud?.showEpochResult(epoch);
      },
      onGameOver: (reason) => {
        audio.playSfx("warning", { volume: 0.75 });
        saveData.bestScore = Math.max(saveData.bestScore, sim.score);
        saveState("one_in_a_billion_save", saveData).catch(() => {
        });
        hud?.showGameOver(reason);
      }
    });
    const startEpochFlow = (index, keepScore) => {
      ensureAudioUnlocked();
      sim.startEpoch(index, keepScore);
      hud.syncScreenVisibility();
      if (index > 0) {
        hud.showExplanation(sim.epoch.explanationId);
      } else {
        hud.showToast("Welcome to Epoch 1! Follow the Tutorial Banner above to begin.");
      }
    };
    hud = new HudController(
      sim,
      {
        onStartGame: () => startEpochFlow(0, false),
        onNextEpoch: () => startEpochFlow(Math.min(EPOCHS.length - 1, sim.epochIndex + 1), true),
        onRetryEpoch: () => startEpochFlow(sim.epochIndex, true),
        onStartSandbox: () => startEpochFlow(EPOCHS.length, true),
        onTriggerCp: () => {
          ensureAudioUnlocked();
          sim.triggerCpInject();
        },
        onTriggerCoolant: () => {
          ensureAudioUnlocked();
          sim.triggerCoolant("both");
        },
        onToggleMute: () => {
          ensureAudioUnlocked();
          return audio.toggleMute();
        },
        onUiClick: () => {
          ensureAudioUnlocked();
          audio.playSfx("click", { volume: 0.55 });
        },
        onSkipBriefingsChange: (skip) => {
          saveData.skipBriefings = skip;
          saveState("one_in_a_billion_save", saveData).catch(() => {
          });
        }
      },
      saveData.skipBriefings
    );
    hud.setMutedLabel(audio.isMuted());
    registerAutoSave(
      () => {
        saveData.bestScore = Math.max(saveData.bestScore, sim.score);
        return { one_in_a_billion_save: saveData };
      },
      { intervalMs: 12e3 }
    );
    labScene = new LabScene();
    labScene.bindExternal(
      sim,
      () => {
        hud.updateHud();
      },
      (side) => {
        ensureAudioUnlocked();
        sim.triggerCoolant(side);
      }
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#060914",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [labScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
          sim.paused = true;
        });
        canvas.addEventListener("webglcontextrestored", () => {
          if (sim.screen === "playing") sim.paused = false;
        });
      }
    });
    let prevA = false;
    let prevX = false;
    const pollLoop = () => {
      const pads = navigator.getGamepads?.();
      const gp = pads ? pads[0] : null;
      if (gp && sim.screen === "playing" && !sim.paused) {
        const axis = gp.axes[0] ?? 0;
        const dLeft = gp.buttons[14]?.pressed ?? false;
        const dRight = gp.buttons[15]?.pressed ?? false;
        if (axis < -0.3 || dLeft) {
          sim.trimLeft = true;
          sim.trimRight = false;
        } else if (axis > 0.3 || dRight) {
          sim.trimRight = true;
          sim.trimLeft = false;
        } else if (Math.abs(axis) <= 0.3 && !dLeft && !dRight) {
        }
        const btnA = gp.buttons[0]?.pressed ?? false;
        const btnX = gp.buttons[2]?.pressed ?? false;
        if (btnA && !prevA) sim.triggerCpInject();
        if (btnX && !prevX) sim.triggerCoolant("both");
        prevA = btnA;
        prevX = btnX;
      }
      hud.updateHud();
      requestAnimationFrame(pollLoop);
    };
    requestAnimationFrame(pollLoop);
    window.game = {
      get state() {
        return {
          screen: sim.screen,
          score: sim.score,
          lives: Math.ceil(sim.stability / 33.4),
          epoch: sim.epochIndex + 1,
          epochName: sim.epoch.name,
          baryonsSaved: sim.totalBaryonsAllEpochs,
          photonsCreated: sim.photonsCreated,
          stability: Math.round(sim.stability),
          beamAngle: Number(sim.beamAngle.toFixed(3)),
          matterTemp: Math.round(sim.matterTemp),
          antimatterTemp: Math.round(sim.antimatterTemp),
          ratioProgress: Number(sim.ratioProgress.toFixed(3)),
          tutorialStep: sim.tutorialStep,
          paused: sim.paused,
          player: {
            x: Number((sim.beamAngle * 200).toFixed(1)),
            y: 0
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.updateHud();
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      startEpoch(index) {
        startEpochFlow(index, false);
        hud.closeExplanation();
      },
      triggerCpInject() {
        sim.triggerCpInject();
        hud.updateHud();
      },
      triggerCoolant(side = "both") {
        sim.triggerCoolant(side);
        hud.updateHud();
      }
    };
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWZzTkJMUi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvY29udGVudC50cyIsICIuLi9zcmMvc2NlbmVzL0xhYlNjZW5lLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRVBPQ0hTIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHsgQ29zbW9sb2d5U2ltIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBoaWdoZXN0RXBvY2g6IDAsXG4gIHNraXBCcmllZmluZ3M6IGZhbHNlXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGN1cmF0ZWQgb2ZmbGluZSBmb250cyBzbyBjYW52YXMgdGV4dCB1c2VzIENoYWtyYSBQZXRjaCBjbGVhbmx5XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIC8vIFBlcnNpc3RlbnQgc2F2ZSBoeWRyYXRpb25cbiAgY29uc3QgcmF3U2F2ZSA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ29uZV9pbl9hX2JpbGxpb25fc2F2ZScsIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHNhdmVEYXRhOiBTYXZlRGF0YSA9IHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGJlc3RTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhd1NhdmU/LmJlc3RTY29yZSkgPyBOdW1iZXIocmF3U2F2ZS5iZXN0U2NvcmUpIDogMCxcbiAgICBoaWdoZXN0RXBvY2g6IE51bWJlci5pc0Zpbml0ZShyYXdTYXZlPy5oaWdoZXN0RXBvY2gpID8gTnVtYmVyKHJhd1NhdmUuaGlnaGVzdEVwb2NoKSA6IDAsXG4gICAgc2tpcEJyaWVmaW5nczogQm9vbGVhbihyYXdTYXZlPy5za2lwQnJpZWZpbmdzKVxuICB9O1xuXG4gIC8vIEF1ZGlvIHNldHVwIChAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvKVxuICBjb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgIG11dGVTdG9yYWdlS2V5OiAnb25lX2luX2FfYmlsbGlvbl9tdXRlZCcsXG4gICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA3MFxuICB9KTtcblxuICBsZXQgYXVkaW9Mb2FkZWQgPSBmYWxzZTtcbiAgY29uc3QgYXVkaW9Mb2FkUHJvbWlzZSA9IGF1ZGlvXG4gICAgLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jb3NtaWNfbGFiLm1wMycsXG4gICAgICBhbm5paGlsYXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9hbm5paGlsYXRlLndhdicsXG4gICAgICBpbmplY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2luamVjdC53YXYnLFxuICAgICAgY29vbGFudDogJ2Fzc2V0cy9hdWRpby9zZnhfY29vbGFudC53YXYnLFxuICAgICAgd2FybmluZzogJ2Fzc2V0cy9hdWRpby9zZnhfd2FybmluZy53YXYnLFxuICAgICAgc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zZnhfc3VjY2Vzcy53YXYnLFxuICAgICAgYmFyeW9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9iYXJ5b24ud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF91aV9jbGljay53YXYnXG4gICAgfSlcbiAgICAudGhlbigoKSA9PiB7XG4gICAgICBhdWRpb0xvYWRlZCA9IHRydWU7XG4gICAgfSlcbiAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgYXVkaW9Mb2FkZWQgPSBmYWxzZTtcbiAgICB9KTtcblxuICBsZXQgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBjb25zdCBlbnN1cmVBdWRpb1VubG9ja2VkID0gKCkgPT4ge1xuICAgIGF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghYmdtU3RhcnRlZCkge1xuICAgICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICBhdWRpb0xvYWRQcm9taXNlLnRoZW4oKCkgPT4ge1xuICAgICAgICBpZiAoYXVkaW9Mb2FkZWQpIHtcbiAgICAgICAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cbiAgfTtcblxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBlbnN1cmVBdWRpb1VubG9ja2VkLCB7IG9uY2U6IHRydWUgfSk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgZW5zdXJlQXVkaW9VbmxvY2tlZCwgeyBvbmNlOiB0cnVlIH0pO1xuXG4gIC8vIEJ1aWxkIFNpbXVsYXRpb24gKyBMYWJTY2VuZSArIEhVRFxuICBsZXQgbGFiU2NlbmUhOiBMYWJTY2VuZTtcbiAgbGV0IGh1ZCE6IEh1ZENvbnRyb2xsZXI7XG5cbiAgY29uc3Qgc2ltID0gbmV3IENvc21vbG9neVNpbSh7XG4gICAgb25Bbm5paGlsYXRpb246IChpbnRlbnNpdHkpID0+IHtcbiAgICAgIGxhYlNjZW5lPy50cmlnZ2VyQW5uaWhpbGF0aW9uRmxhc2goaW50ZW5zaXR5KTtcbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycgJiYgIXNpbS5wYXVzZWQpIHtcbiAgICAgICAgYXVkaW8ucGxheVNmeCgnYW5uaWhpbGF0ZScsIHsgdm9sdW1lOiAwLjI0ICogaW50ZW5zaXR5LCByYXRlOiAwLjk0ICsgTWF0aC5yYW5kb20oKSAqIDAuMTQsIG1pbkdhcE1zOiAyNjAgfSk7XG4gICAgICB9XG4gICAgfSxcbiAgICBvbkJhcnlvbkJvcm46IChfY291bnQsIHF1YWxpdHkpID0+IHtcbiAgICAgIGxhYlNjZW5lPy50cmlnZ2VyQ3BQdWxzZVZpc3VhbCgpO1xuICAgICAgYXVkaW8ucGxheVNmeCgnYmFyeW9uJywgeyB2b2x1bWU6IDAuNzIsIHJhdGU6IHF1YWxpdHkgPT09ICdwZXJmZWN0JyA/IDEuMDggOiAwLjk2IH0pO1xuICAgICAgaHVkPy5zaG93VG9hc3QoXG4gICAgICAgIHF1YWxpdHkgPT09ICdwZXJmZWN0J1xuICAgICAgICAgID8gJ1x1MjcyNiBQRVJGRUNUIENQIFBVTFNFISArMSBTdXJ2aXZpbmcgTWF0dGVyIEJhcnlvbiEnXG4gICAgICAgICAgOiAnXHUyNzI2IENQIFB1bHNlIExvY2tlZCEgKzEgTWF0dGVyIEJhcnlvbiBTYXZlZCEnXG4gICAgICApO1xuICAgIH0sXG4gICAgb25DcEluamVjdDogKHN1Y2Nlc3MsIHJlYXNvbikgPT4ge1xuICAgICAgaWYgKHN1Y2Nlc3MpIHtcbiAgICAgICAgYXVkaW8ucGxheVNmeCgnaW5qZWN0JywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhdWRpby5wbGF5U2Z4KCd3YXJuaW5nJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIGlmIChyZWFzb24pIGh1ZD8uc2hvd1RvYXN0KHJlYXNvbik7XG4gICAgICB9XG4gICAgfSxcbiAgICBvbkNvb2xhbnQ6IChzaWRlKSA9PiB7XG4gICAgICBsYWJTY2VuZT8udHJpZ2dlckNvb2xhbnRWaXN1YWwoc2lkZSk7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdjb29sYW50JywgeyB2b2x1bWU6IDAuNTggfSk7XG4gICAgfSxcbiAgICBvblRoZXJtYWxXYXJuaW5nOiAoc2lkZSkgPT4ge1xuICAgICAgYXVkaW8ucGxheVNmeCgnd2FybmluZycsIHsgdm9sdW1lOiAwLjUyLCBtaW5HYXBNczogMTgwMCB9KTtcbiAgICAgIGh1ZD8uc2hvd1RvYXN0KFxuICAgICAgICBzaWRlID09PSAnbWF0dGVyJ1xuICAgICAgICAgID8gJ1x1MjZBMCBNYXR0ZXIgQ2hhbWJlciBvdmVyaGVhdGluZyEgRmlyZSBDb29sYW50ISdcbiAgICAgICAgICA6ICdcdTI2QTAgQW50aW1hdHRlciBDaGFtYmVyIG92ZXJoZWF0aW5nISBGaXJlIENvb2xhbnQhJ1xuICAgICAgKTtcbiAgICB9LFxuICAgIG9uVHV0b3JpYWxBZHZhbmNlOiAoc3RlcEluZGV4KSA9PiB7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjYsIHJhdGU6IDEuMTUgfSk7XG4gICAgICBpZiAoc3RlcEluZGV4ID09PSAxKSB7XG4gICAgICAgIGh1ZD8uc2hvd1RvYXN0KCdHcmVhdCBiYWxhbmNlISBOb3cgY29vbCB0aGUgd2FybWluZyBjaGFtYmVycyEnKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RlcEluZGV4ID09PSAyKSB7XG4gICAgICAgIGh1ZD8uc2hvd1RvYXN0KCdOaWNlIGNvb2xpbmchIEtlZXAgc3RlYWR5IHRvIGNvbXBsZXRlIG9ic2VydmF0aW9uIScpO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25FcG9jaENvbXBsZXRlOiAoZXBvY2gpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ3N1Y2Nlc3MnLCB7IHZvbHVtZTogMC44IH0pO1xuICAgICAgc2F2ZURhdGEuYmVzdFNjb3JlID0gTWF0aC5tYXgoc2F2ZURhdGEuYmVzdFNjb3JlLCBzaW0uc2NvcmUpO1xuICAgICAgc2F2ZURhdGEuaGlnaGVzdEVwb2NoID0gTWF0aC5tYXgoc2F2ZURhdGEuaGlnaGVzdEVwb2NoLCBlcG9jaC5pbmRleCArIDEpO1xuICAgICAgc2F2ZVN0YXRlKCdvbmVfaW5fYV9iaWxsaW9uX3NhdmUnLCBzYXZlRGF0YSkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgaHVkPy5zaG93RXBvY2hSZXN1bHQoZXBvY2gpO1xuICAgIH0sXG4gICAgb25HYW1lT3ZlcjogKHJlYXNvbikgPT4ge1xuICAgICAgYXVkaW8ucGxheVNmeCgnd2FybmluZycsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgc2F2ZURhdGEuYmVzdFNjb3JlID0gTWF0aC5tYXgoc2F2ZURhdGEuYmVzdFNjb3JlLCBzaW0uc2NvcmUpO1xuICAgICAgc2F2ZVN0YXRlKCdvbmVfaW5fYV9iaWxsaW9uX3NhdmUnLCBzYXZlRGF0YSkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgaHVkPy5zaG93R2FtZU92ZXIocmVhc29uKTtcbiAgICB9XG4gIH0pO1xuXG4gIGNvbnN0IHN0YXJ0RXBvY2hGbG93ID0gKGluZGV4OiBudW1iZXIsIGtlZXBTY29yZTogYm9vbGVhbikgPT4ge1xuICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICBzaW0uc3RhcnRFcG9jaChpbmRleCwga2VlcFNjb3JlKTtcbiAgICBodWQuc3luY1NjcmVlblZpc2liaWxpdHkoKTtcbiAgICBpZiAoaW5kZXggPiAwKSB7XG4gICAgICBodWQuc2hvd0V4cGxhbmF0aW9uKHNpbS5lcG9jaC5leHBsYW5hdGlvbklkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaHVkLnNob3dUb2FzdCgnV2VsY29tZSB0byBFcG9jaCAxISBGb2xsb3cgdGhlIFR1dG9yaWFsIEJhbm5lciBhYm92ZSB0byBiZWdpbi4nKTtcbiAgICB9XG4gIH07XG5cbiAgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoXG4gICAgc2ltLFxuICAgIHtcbiAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiBzdGFydEVwb2NoRmxvdygwLCBmYWxzZSksXG4gICAgICBvbk5leHRFcG9jaDogKCkgPT4gc3RhcnRFcG9jaEZsb3coTWF0aC5taW4oRVBPQ0hTLmxlbmd0aCAtIDEsIHNpbS5lcG9jaEluZGV4ICsgMSksIHRydWUpLFxuICAgICAgb25SZXRyeUVwb2NoOiAoKSA9PiBzdGFydEVwb2NoRmxvdyhzaW0uZXBvY2hJbmRleCwgdHJ1ZSksXG4gICAgICBvblN0YXJ0U2FuZGJveDogKCkgPT4gc3RhcnRFcG9jaEZsb3coRVBPQ0hTLmxlbmd0aCwgdHJ1ZSksXG4gICAgICBvblRyaWdnZXJDcDogKCkgPT4ge1xuICAgICAgICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgICAgIHNpbS50cmlnZ2VyQ3BJbmplY3QoKTtcbiAgICAgIH0sXG4gICAgICBvblRyaWdnZXJDb29sYW50OiAoKSA9PiB7XG4gICAgICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgICAgc2ltLnRyaWdnZXJDb29sYW50KCdib3RoJyk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgICAgcmV0dXJuIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIH0sXG4gICAgICBvblVpQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgZW5zdXJlQXVkaW9VbmxvY2tlZCgpO1xuICAgICAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgICAgfSxcbiAgICAgIG9uU2tpcEJyaWVmaW5nc0NoYW5nZTogKHNraXApID0+IHtcbiAgICAgICAgc2F2ZURhdGEuc2tpcEJyaWVmaW5ncyA9IHNraXA7XG4gICAgICAgIHNhdmVTdGF0ZSgnb25lX2luX2FfYmlsbGlvbl9zYXZlJywgc2F2ZURhdGEpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHNhdmVEYXRhLnNraXBCcmllZmluZ3NcbiAgKTtcblxuICBodWQuc2V0TXV0ZWRMYWJlbChhdWRpby5pc011dGVkKCkpO1xuXG4gIC8vIFBlcmlvZGljICYgdGFiLWNsb3NlIGF1dG9zYXZlXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4ge1xuICAgICAgc2F2ZURhdGEuYmVzdFNjb3JlID0gTWF0aC5tYXgoc2F2ZURhdGEuYmVzdFNjb3JlLCBzaW0uc2NvcmUpO1xuICAgICAgcmV0dXJuIHsgb25lX2luX2FfYmlsbGlvbl9zYXZlOiBzYXZlRGF0YSB9O1xuICAgIH0sXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICk7XG5cbiAgLy8gUGhhc2VyIDQgR2FtZSBzZXR1cFxuICBsYWJTY2VuZSA9IG5ldyBMYWJTY2VuZSgpO1xuICBsYWJTY2VuZS5iaW5kRXh0ZXJuYWwoXG4gICAgc2ltLFxuICAgICgpID0+IHtcbiAgICAgIGh1ZC51cGRhdGVIdWQoKTtcbiAgICB9LFxuICAgIChzaWRlKSA9PiB7XG4gICAgICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgICBzaW0udHJpZ2dlckNvb2xhbnQoc2lkZSk7XG4gICAgfVxuICApO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA2MDkxNCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnXG4gICAgfSxcbiAgICBzY2VuZTogW2xhYlNjZW5lXVxuICB9KTtcblxuICAvLyBXZWJHTCBjb250ZXh0IGxvc3MgZ3VhcmRcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgICB9KTtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBIYXJkd2FyZSBnYW1lcGFkIHBvbGxpbmcgKyBIVUQgc3luYyBsb29wXG4gIGxldCBwcmV2QSA9IGZhbHNlO1xuICBsZXQgcHJldlggPSBmYWxzZTtcbiAgY29uc3QgcG9sbExvb3AgPSAoKSA9PiB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgY29uc3QgZ3AgPSBwYWRzID8gcGFkc1swXSA6IG51bGw7XG4gICAgaWYgKGdwICYmIHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc2ltLnBhdXNlZCkge1xuICAgICAgY29uc3QgYXhpcyA9IGdwLmF4ZXNbMF0gPz8gMDtcbiAgICAgIGNvbnN0IGRMZWZ0ID0gZ3AuYnV0dG9uc1sxNF0/LnByZXNzZWQgPz8gZmFsc2U7XG4gICAgICBjb25zdCBkUmlnaHQgPSBncC5idXR0b25zWzE1XT8ucHJlc3NlZCA/PyBmYWxzZTtcbiAgICAgIGlmIChheGlzIDwgLTAuMyB8fCBkTGVmdCkge1xuICAgICAgICBzaW0udHJpbUxlZnQgPSB0cnVlO1xuICAgICAgICBzaW0udHJpbVJpZ2h0ID0gZmFsc2U7XG4gICAgICB9IGVsc2UgaWYgKGF4aXMgPiAwLjMgfHwgZFJpZ2h0KSB7XG4gICAgICAgIHNpbS50cmltUmlnaHQgPSB0cnVlO1xuICAgICAgICBzaW0udHJpbUxlZnQgPSBmYWxzZTtcbiAgICAgIH0gZWxzZSBpZiAoTWF0aC5hYnMoYXhpcykgPD0gMC4zICYmICFkTGVmdCAmJiAhZFJpZ2h0KSB7XG4gICAgICAgIC8vIE9ubHkgY2xlYXIgaWYgZ2FtZXBhZCB3YXMgYWN0aXZlbHkgc3RlZXJpbmdcbiAgICAgIH1cbiAgICAgIGNvbnN0IGJ0bkEgPSBncC5idXR0b25zWzBdPy5wcmVzc2VkID8/IGZhbHNlO1xuICAgICAgY29uc3QgYnRuWCA9IGdwLmJ1dHRvbnNbMl0/LnByZXNzZWQgPz8gZmFsc2U7XG4gICAgICBpZiAoYnRuQSAmJiAhcHJldkEpIHNpbS50cmlnZ2VyQ3BJbmplY3QoKTtcbiAgICAgIGlmIChidG5YICYmICFwcmV2WCkgc2ltLnRyaWdnZXJDb29sYW50KCdib3RoJyk7XG4gICAgICBwcmV2QSA9IGJ0bkE7XG4gICAgICBwcmV2WCA9IGJ0blg7XG4gICAgfVxuXG4gICAgaHVkLnVwZGF0ZUh1ZCgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsTG9vcCk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsTG9vcCk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogc2ltLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHNpbS5zY29yZSxcbiAgICAgICAgbGl2ZXM6IE1hdGguY2VpbChzaW0uc3RhYmlsaXR5IC8gMzMuNCksXG4gICAgICAgIGVwb2NoOiBzaW0uZXBvY2hJbmRleCArIDEsXG4gICAgICAgIGVwb2NoTmFtZTogc2ltLmVwb2NoLm5hbWUsXG4gICAgICAgIGJhcnlvbnNTYXZlZDogc2ltLnRvdGFsQmFyeW9uc0FsbEVwb2NocyxcbiAgICAgICAgcGhvdG9uc0NyZWF0ZWQ6IHNpbS5waG90b25zQ3JlYXRlZCxcbiAgICAgICAgc3RhYmlsaXR5OiBNYXRoLnJvdW5kKHNpbS5zdGFiaWxpdHkpLFxuICAgICAgICBiZWFtQW5nbGU6IE51bWJlcihzaW0uYmVhbUFuZ2xlLnRvRml4ZWQoMykpLFxuICAgICAgICBtYXR0ZXJUZW1wOiBNYXRoLnJvdW5kKHNpbS5tYXR0ZXJUZW1wKSxcbiAgICAgICAgYW50aW1hdHRlclRlbXA6IE1hdGgucm91bmQoc2ltLmFudGltYXR0ZXJUZW1wKSxcbiAgICAgICAgcmF0aW9Qcm9ncmVzczogTnVtYmVyKHNpbS5yYXRpb1Byb2dyZXNzLnRvRml4ZWQoMykpLFxuICAgICAgICB0dXRvcmlhbFN0ZXA6IHNpbS50dXRvcmlhbFN0ZXAsXG4gICAgICAgIHBhdXNlZDogc2ltLnBhdXNlZCxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgeDogTnVtYmVyKChzaW0uYmVhbUFuZ2xlICogMjAwKS50b0ZpeGVkKDEpKSxcbiAgICAgICAgICB5OiAwXG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICB9XG4gICAgICBodWQudXBkYXRlSHVkKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc3RhcnRFcG9jaChpbmRleDogbnVtYmVyKSB7XG4gICAgICBzdGFydEVwb2NoRmxvdyhpbmRleCwgZmFsc2UpO1xuICAgICAgaHVkLmNsb3NlRXhwbGFuYXRpb24oKTtcbiAgICB9LFxuICAgIHRyaWdnZXJDcEluamVjdCgpIHtcbiAgICAgIHNpbS50cmlnZ2VyQ3BJbmplY3QoKTtcbiAgICAgIGh1ZC51cGRhdGVIdWQoKTtcbiAgICB9LFxuICAgIHRyaWdnZXJDb29sYW50KHNpZGU6ICdib3RoJyB8ICdtYXR0ZXInIHwgJ2FudGltYXR0ZXInID0gJ2JvdGgnKSB7XG4gICAgICBzaW0udHJpZ2dlckNvb2xhbnQoc2lkZSk7XG4gICAgICBodWQudXBkYXRlSHVkKCk7XG4gICAgfVxuICB9O1xufVxuXG5ib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgRXBvY2hDb25maWcsIEV4cGxhbmF0aW9uQ2FyZCwgR2xvc3NhcnlFbnRyeSwgVHV0b3JpYWxTdGVwIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogJ2JhbGFuY2UnLFxuICAgIGxhYmVsOiAnVFVUT1JJQUwgMSAvIDMgXHUwMEI3IEJBTEFOQ0UgVEhFIFNDQUxFJyxcbiAgICBkZXNrdG9wVGV4dDogJ1VzZSBBIC8gRCAob3IgXHUyNUMwIC8gXHUyNUI2KSB0byBrZWVwIHRoZSBiYWxhbmNlIGJlYW0gbGV2ZWwgd2hpbGUgTWF0dGVyICYgQW50aW1hdHRlciBhbm5paGlsYXRlIGludG8gZ29sZGVuIGxpZ2h0LicsXG4gICAgdG91Y2hUZXh0OiAnSG9sZCBcdTI1QzAgTUFUVEVSIG9yIEFOVElNQVRURVIgXHUyNUI2IHRvIGtlZXAgdGhlIGJhbGFuY2UgYmVhbSBsZXZlbCBhcyBwYWlycyBhbm5paGlsYXRlIGludG8gbGlnaHQuJ1xuICB9LFxuICB7XG4gICAgaWQ6ICdjb29sYW50JyxcbiAgICBsYWJlbDogJ1RVVE9SSUFMIDIgLyAzIFx1MDBCNyBDT09MIFRIRSBDSEFNQkVSUycsXG4gICAgZGVza3RvcFRleHQ6ICdBbm5paGlsYXRpb24gY3JlYXRlcyBpbnRlbnNlIGhlYXQhIFByZXNzIEMgKG9yIGNsaWNrIGEgZ2xvd2luZyBjaGFtYmVyKSB0byBmaXJlIENyeW8tQ29vbGFudCBhbmQgc3RheSBpbiB0aGUgZ3JlZW4gU3RhYmxlIFpvbmUuJyxcbiAgICB0b3VjaFRleHQ6ICdBbm5paGlsYXRpb24gY3JlYXRlcyBpbnRlbnNlIGhlYXQhIFRhcCBcdTI3NDQgQ09PTEFOVCAob3IgdGFwIGVpdGhlciBnbG93aW5nIGNoYW1iZXIpIHRvIHN0YXkgaW4gdGhlIGdyZWVuIFN0YWJsZSBab25lLidcbiAgfSxcbiAge1xuICAgIGlkOiAnb2JzZXJ2ZScsXG4gICAgbGFiZWw6ICdUVVRPUklBTCAzIC8gMyBcdTAwQjcgT0JTRVJWRSAxOjEgQU5OSUhJTEFUSU9OJyxcbiAgICBkZXNrdG9wVGV4dDogJ0tlZXAgdGhlIHNjYWxlIGJhbGFuY2VkIHVudGlsIG9ic2VydmF0aW9uIGNvbXBsZXRlc1x1MjAxNG5vdGljZSB0aGF0IGF0IGEgcGVyZmVjdCAxOjEgcmF0aW8sIFpFUk8gbWF0dGVyIHN1cnZpdmVzIScsXG4gICAgdG91Y2hUZXh0OiAnS2VlcCB0aGUgc2NhbGUgc3RlYWR5IHVudGlsIG9ic2VydmF0aW9uIGNvbXBsZXRlc1x1MjAxNG5vdGljZSB0aGF0IGF0IGEgcGVyZmVjdCAxOjEgcmF0aW8sIFpFUk8gbWF0dGVyIHN1cnZpdmVzISdcbiAgfVxuXTtcblxuZXhwb3J0IGNvbnN0IEVYUExBTkFUSU9OUzogUmVjb3JkPHN0cmluZywgRXhwbGFuYXRpb25DYXJkPiA9IHtcbiAgYW5uaWhpbGF0aW9uOiB7XG4gICAgaWQ6ICdhbm5paGlsYXRpb24nLFxuICAgIHRhZzogJ0VQT0NIIDEgXHUwMEI3IE1BVFRFUiArIEFOVElNQVRURVIgPSBMSUdIVCcsXG4gICAgdGl0bGU6ICdUaGUgR3JlYXQgQW5uaWhpbGF0aW9uJyxcbiAgICBib2R5OiAnT25lIG1pY3Jvc2Vjb25kIGFmdGVyIHRoZSBCaWcgQmFuZywgdGhlIHVuaXZlcnNlIHdhcyBwYWNrZWQgd2l0aCBlcXVhbCBhbW91bnRzIG9mIE1hdHRlciAoQ3lhbikgYW5kIEFudGltYXR0ZXIgKE1hZ2VudGEpLiBXaGVuZXZlciBhIHBhcnRpY2xlIG1lZXRzIGl0cyBvcHBvc2l0ZSB0d2luLCB0aGV5IGFubmloaWxhdGVcdTIwMTR0dXJuaW5nIDEwMCUgb2YgdGhlaXIgbWFzcyBpbnRvIHB1cmUgbGlnaHQgKGdvbGRlbiBwaG90b25zKS4nLFxuICAgIGNhbGxvdXQ6ICdMYWIgTWlzc2lvbjogS2VlcCB0aGUgYmFsYW5jZSBzY2FsZSBsZXZlbCBhbmQgdmVudCBleGNlc3MgaGVhdCB3aXRoIENvb2xhbnQuIFdhdGNoIGhvdyBhIHBlcmZlY3RseSBlcXVhbCAxOjEgbWl4IGxlYXZlcyBiZWhpbmQgYW4gZW1wdHkgdW5pdmVyc2Ugb2YgcHVyZSBsaWdodCEnXG4gIH0sXG4gIGNwX3Zpb2xhdGlvbjoge1xuICAgIGlkOiAnY3BfdmlvbGF0aW9uJyxcbiAgICB0YWc6ICdFUE9DSCAyIFx1MDBCNyBUSEUgU0FLSEFST1YgU1BBUksnLFxuICAgIHRpdGxlOiAnQ1AtVmlvbGF0aW9uOiBCcmVha2luZyB0aGUgVGllJyxcbiAgICBib2R5OiAnSWYgTWF0dGVyIGFuZCBBbnRpbWF0dGVyIHdlcmUgZXhhY3QgbWlycm9yIG9wcG9zaXRlcywgbm90aGluZyB3b3VsZCBleGlzdCB0b2RheSEgSW4gMTk2NywgcGh5c2ljaXN0IEFuZHJlaSBTYWtoYXJvdiBleHBsYWluZWQgdGhhdCBhIHRpbnkgcnVsZS1icmVhayBjYWxsZWQgQ1AtVmlvbGF0aW9uIGxldHMgaGVhdnkgcGFydGljbGVzIGRlY2F5IGludG8gTWF0dGVyIHNsaWdodGx5IG1vcmUgb2Z0ZW4gdGhhbiBBbnRpbWF0dGVyOiAxLDAwMCwwMDAsMDAxIHRvIDEsMDAwLDAwMCwwMDAuJyxcbiAgICBjYWxsb3V0OiAnTmV3IFRvb2wgVW5sb2NrZWQgXHUyMDE0IENQIEluamVjdG9yISBQcmVzcyBTUEFDRSAob3IgdGFwIElOSkVDVCBDUCkgd2hlbiB0aGUgc2NhbGUgaXMgbGV2ZWwgYW5kIHRlbXBlcmF0dXJlcyBhcmUgZ3JlZW4vc3RhYmxlIHRvIHNhdmUgc3Vydml2aW5nIE1hdHRlciBCYXJ5b25zISdcbiAgfSxcbiAgdGhlcm1hbF9lcXVpbGlicml1bToge1xuICAgIGlkOiAndGhlcm1hbF9lcXVpbGlicml1bScsXG4gICAgdGFnOiAnRVBPQ0ggMyBcdTAwQjcgVEhFUk1BTCBGUkVFWkUtT1VUJyxcbiAgICB0aXRsZTogJ1RoZXJtYWwgRXF1aWxpYnJpdW0gJiBDb29saW5nJyxcbiAgICBib2R5OiAnSW4gYSBzdXBlci1ob3QgcGxhc21hLCBwYXJ0aWNsZXMgY29uc3RhbnRseSBjb2xsaWRlIGFuZCBlcmFzZSBhc3ltbWV0cmllcy4gT25seSBhcyB0aGUgZWFybHkgdW5pdmVyc2UgZXhwYW5kcyBhbmQgY29vbHMgb3V0IG9mIHRoZXJtYWwgZXF1aWxpYnJpdW0gY2FuIHRoZSB0aW55IDEtaW4tYS1iaWxsaW9uIG1hdHRlciBleGNlc3MgXCJmcmVlemUgb3V0XCIgYW5kIHN1cnZpdmUuJyxcbiAgICBjYWxsb3V0OiAnV2F0Y2ggdGhlIFRoZXJtYWwgU3BlY3Ryb2dyYXBoISBLZWVwIGNoYW1iZXJzIG91dCBvZiB0aGUgcmVkIE92ZXJoZWF0aW5nIHpvbmUgKGVycmF0aWMgaml0dGVyKSB1c2luZyBDb29sYW50IHNvIHlvdXIgQ1AtVmlvbGF0aW9uIGluamVjdGlvbnMgbG9jayBpbiBjbGVhbmx5LidcbiAgfSxcbiAgY29zbWljX2Rhd246IHtcbiAgICBpZDogJ2Nvc21pY19kYXduJyxcbiAgICB0YWc6ICdFUE9DSCA0IFx1MDBCNyBUSEUgMTBcdTIwNzkgOiAxIENPU01JQyBSQVRJTycsXG4gICAgdGl0bGU6ICdXaHkgQW55dGhpbmcgRXhpc3RzIGF0IEFsbCcsXG4gICAgYm9keTogJ1RvZGF5LCBhc3Ryb25vbWVycyBtZWFzdXJlIHJvdWdobHkgMSBiaWxsaW9uIENvc21pYyBNaWNyb3dhdmUgQmFja2dyb3VuZCBwaG90b25zIGZvciBldmVyeSBzaW5nbGUgcHJvdG9uIG9yIG5ldXRyb24gKGJhcnlvbikgaW4gc3BhY2VcdTIwMTRhIDEwXHUyMDc5IDogMSByYXRpbyEgVGhvc2UgYmlsbGlvbiBwaG90b25zIGFyZSB0aGUgZm9zc2lsIGZsYXNoIG9mIGFsbCB0aGUgcGFpcnMgdGhhdCBhbm5paGlsYXRlZCwgd2hpbGUgdGhlIDEgbGVmdG92ZXIgcGFydGljbGUgYnVpbHQgZXZlcnkgc3RhciwgcGxhbmV0LCBhbmQgcGVyc29uLicsXG4gICAgY2FsbG91dDogJ0ZpbmFsIExhYiBDaGFsbGVuZ2U6IFN1c3RhaW4gdGhlIDEwXHUyMDc5IDogMSByYXRpbyB0aHJvdWdoIGhpZ2gtZW5lcmd5IGNvc21pYyBzdXJnZXMgdG8gaWduaXRlIGEgYnJhbmQtbmV3IHN0YXJmaWVsZCEnXG4gIH0sXG4gIHNhbmRib3g6IHtcbiAgICBpZDogJ3NhbmRib3gnLFxuICAgIHRhZzogJ0ZSRUUgTEFCIFx1MDBCNyBTQU5EQk9YIE1PREUnLFxuICAgIHRpdGxlOiAnT3BlbiBDb3Ntb2xvZ3kgU2FuZGJveCcsXG4gICAgYm9keTogJ0V4cGVyaW1lbnQgZnJlZWx5IHdpdGggdGhlIE1hdHRlci1BbnRpbWF0dGVyIEZ1bGNydW0sIENyeW8tQ29vbGFudCwgYW5kIENQLVZpb2xhdGlvbiBJbmplY3RvciEgV2F0Y2ggaG93IGNoYW1iZXIgdGVtcGVyYXR1cmUgY2hhbmdlcyBwYXJ0aWNsZSBtb3Rpb24gYW5kIGhvdyB0aW55IGFzeW1tZXRyaWVzIGNyZWF0ZSBzdGFycyBpbiB0aGUgb2JzZXJ2YXRvcnkgd2luZG93LicsXG4gICAgY2FsbG91dDogJ1RpcDogWW91IGNhbiB0YXAgb3IgY2xpY2sgZGlyZWN0bHkgb24gZWl0aGVyIGNvbnRhaW5tZW50IGNoYW1iZXIgdG8gdmVudCBsb2NhbGl6ZWQgaGVhdCEnXG4gIH1cbn07XG5cbmV4cG9ydCBjb25zdCBFUE9DSFM6IEVwb2NoQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpbmRleDogMCxcbiAgICBjb2RlOiAnRVBPQ0ggMSAvIDQnLFxuICAgIG5hbWU6ICdUaGUgR3JlYXQgQW5uaWhpbGF0aW9uJyxcbiAgICB0aW1lU3RhbXA6ICd0ID0gMTBcdTIwN0JcdTIwNzYgcycsXG4gICAgY3BVbmxvY2tlZDogZmFsc2UsXG4gICAgdGFyZ2V0UHJvZ3Jlc3M6IDEwMCxcbiAgICB0dXJidWxlbmNlU3RyZW5ndGg6IDAuNDgsXG4gICAgaGVhdFJhdGU6IDkuNSxcbiAgICB0YXJnZXRCYXJ5b25zOiAwLFxuICAgIGV4cGxhbmF0aW9uSWQ6ICdhbm5paGlsYXRpb24nLFxuICAgIHZpY3RvcnlTdW1tYXJ5OiAnWW91IHdpdG5lc3NlZCAxOjEgYW5uaWhpbGF0aW9uISBFdmVyeSBwYWlyIHR1cm5lZCBpbnRvIHB1cmUgZ29sZGVuIHBob3RvbnNcdTIwMTRsZWF2aW5nIHplcm8gbWF0dGVyIGZvciBzdGFycyBvciBwbGFuZXRzLiBSZWFkeSB0byBicmVhayB0aGUgc3ltbWV0cnk/J1xuICB9LFxuICB7XG4gICAgaW5kZXg6IDEsXG4gICAgY29kZTogJ0VQT0NIIDIgLyA0JyxcbiAgICBuYW1lOiAnVGhlIFNha2hhcm92IFNwYXJrJyxcbiAgICB0aW1lU3RhbXA6ICd0ID0gMTBcdTIwN0JcdTIwNzUgcycsXG4gICAgY3BVbmxvY2tlZDogdHJ1ZSxcbiAgICB0YXJnZXRQcm9ncmVzczogMTAwLFxuICAgIHR1cmJ1bGVuY2VTdHJlbmd0aDogMC43MixcbiAgICBoZWF0UmF0ZTogMTIuMCxcbiAgICB0YXJnZXRCYXJ5b25zOiA1LFxuICAgIGV4cGxhbmF0aW9uSWQ6ICdjcF92aW9sYXRpb24nLFxuICAgIHZpY3RvcnlTdW1tYXJ5OiAnWW91ciBDUC1WaW9sYXRpb24gcHVsc2VzIG51ZGdlZCB0aGUgZGVjYXkgcmF0aW8gdG8gMSwwMDAsMDAwLDAwMSA6IDEsMDAwLDAwMCwwMDBcdTIwMTRjcmVhdGluZyB0aGUgZmlyc3Qgc3Vydml2aW5nIE1hdHRlciBCYXJ5b25zISdcbiAgfSxcbiAge1xuICAgIGluZGV4OiAyLFxuICAgIGNvZGU6ICdFUE9DSCAzIC8gNCcsXG4gICAgbmFtZTogJ1RoZXJtYWwgRnJlZXplLU91dCcsXG4gICAgdGltZVN0YW1wOiAndCA9IDEwXHUyMDdCXHUyMDc0IHMnLFxuICAgIGNwVW5sb2NrZWQ6IHRydWUsXG4gICAgdGFyZ2V0UHJvZ3Jlc3M6IDEwMCxcbiAgICB0dXJidWxlbmNlU3RyZW5ndGg6IDAuOTgsXG4gICAgaGVhdFJhdGU6IDE1LjIsXG4gICAgdGFyZ2V0QmFyeW9uczogOCxcbiAgICBleHBsYW5hdGlvbklkOiAndGhlcm1hbF9lcXVpbGlicml1bScsXG4gICAgdmljdG9yeVN1bW1hcnk6ICdCeSBjb29saW5nIHRoZSBwbGFzbWEgY2hhbWJlcnMgb3V0IG9mIHRoZXJtYWwgZXF1aWxpYnJpdW0sIHlvdSBsb2NrZWQgaW4gdGhlIGJhcnlvbiBleGNlc3MgYmVmb3JlIGhpZ2gtZW5lcmd5IGNvbGxpc2lvbnMgY291bGQgd2FzaCBpdCBhd2F5ISdcbiAgfSxcbiAge1xuICAgIGluZGV4OiAzLFxuICAgIGNvZGU6ICdFUE9DSCA0IC8gNCcsXG4gICAgbmFtZTogJ0Nvc21pYyBEYXduICgxMFx1MjA3OSA6IDEpJyxcbiAgICB0aW1lU3RhbXA6ICd0ID0gMTBcdTIwN0JcdTAwQjMgcycsXG4gICAgY3BVbmxvY2tlZDogdHJ1ZSxcbiAgICB0YXJnZXRQcm9ncmVzczogMTAwLFxuICAgIHR1cmJ1bGVuY2VTdHJlbmd0aDogMS4yMixcbiAgICBoZWF0UmF0ZTogMTcuOCxcbiAgICB0YXJnZXRCYXJ5b25zOiAxMCxcbiAgICBleHBsYW5hdGlvbklkOiAnY29zbWljX2Rhd24nLFxuICAgIHZpY3RvcnlTdW1tYXJ5OiAnVW5pdmVyc2UgRm9yZ2VkISBZb3UgbG9ja2VkIGluIHRoZSByZWFsIGNvc21pYyBQaG90b24tdG8tQmFyeW9uIHJhdGlvIG9mIDEwXHUyMDc5IDogMS4gRXZlcnkgc3RhciwgcGxhbmV0LCBhbmQgYXRvbSBpbiB5b3VyIG9ic2VydmF0b3J5IGV4aXN0cyBiZWNhdXNlIG9mIHRoYXQgb25lLWluLWEtYmlsbGlvbiBsZWZ0b3ZlciEnXG4gIH1cbl07XG5cbmV4cG9ydCBjb25zdCBTQU5EQk9YX0VQT0NIOiBFcG9jaENvbmZpZyA9IHtcbiAgaW5kZXg6IDQsXG4gIGNvZGU6ICdGUkVFIExBQicsXG4gIG5hbWU6ICdDb3Ntb2xvZ3kgU2FuZGJveCcsXG4gIHRpbWVTdGFtcDogJ09QRU4gU0lNJyxcbiAgY3BVbmxvY2tlZDogdHJ1ZSxcbiAgdGFyZ2V0UHJvZ3Jlc3M6IDk5OTk5OSxcbiAgdHVyYnVsZW5jZVN0cmVuZ3RoOiAwLjY1LFxuICBoZWF0UmF0ZTogMTAuNSxcbiAgdGFyZ2V0QmFyeW9uczogOTk5LFxuICBleHBsYW5hdGlvbklkOiAnc2FuZGJveCcsXG4gIHZpY3RvcnlTdW1tYXJ5OiAnT3BlbiBleHBlcmltZW50YXRpb24gbW9kZS4nLFxuICBpc1NhbmRib3g6IHRydWVcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnTWF0dGVyIChDeWFuKScsXG4gICAgYmFkZ2U6ICdxIFx1MDBCNyBwIFx1MDBCNyBlXHUyMDdCJyxcbiAgICBkZWZpbml0aW9uOiAnT3JkaW5hcnkgcGFydGljbGVzIGxpa2UgcXVhcmtzLCBwcm90b25zLCBhbmQgZWxlY3Ryb25zIHRoYXQgYnVpbGQgYXRvbXMsIHN0YXJzLCBwbGFuZXRzLCBhbmQgbGl2aW5nIHRoaW5ncy4nXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQW50aW1hdHRlciAoTWFnZW50YSknLFxuICAgIGJhZGdlOiAncVx1MDMwNCBcdTAwQjcgcFx1MDMwNCBcdTAwQjcgZVx1MjA3QScsXG4gICAgZGVmaW5pdGlvbjogJ1RoZSBtaXJyb3Itb3Bwb3NpdGUgdHdpbiBvZiBtYXR0ZXIuIEFuIGFudGlwYXJ0aWNsZSBoYXMgdGhlIGV4YWN0IHNhbWUgbWFzcyBhcyBpdHMgbWF0dGVyIHBhcnRuZXIsIGJ1dCB0aGUgb3Bwb3NpdGUgZWxlY3RyaWNhbCBjaGFyZ2UuJ1xuICB9LFxuICB7XG4gICAgdGVybTogJ0FubmloaWxhdGlvbicsXG4gICAgYmFkZ2U6ICdFID0gbWNcdTAwQjInLFxuICAgIGRlZmluaXRpb246ICdXaGVuIGEgbWF0dGVyIHBhcnRpY2xlIGFuZCBpdHMgYW50aW1hdHRlciB0d2luIGNvbGxpZGUsIGJvdGggZGlzYXBwZWFyIGNvbXBsZXRlbHkgYW5kIGNvbnZlcnQgdGhlaXIgbWFzcyBpbnRvIGEgYnJpZ2h0IGJ1cnN0IG9mIHB1cmUgbGlnaHQgZW5lcmd5LidcbiAgfSxcbiAge1xuICAgIHRlcm06ICdQaG90b24gKEdvbGRlbiBMaWdodCknLFxuICAgIGJhZGdlOiAnXHUwM0IzJyxcbiAgICBkZWZpbml0aW9uOiAnQSB0aW55IHBhY2tldCBvZiBsaWdodCBlbmVyZ3kuIE1vc3Qgb2YgdGhlIGxpZ2h0IGxlZnQgb3ZlciBmcm9tIHRoZSBlYXJseSB1bml2ZXJzZVx1MjAxOXMgYW5uaWhpbGF0aW9ucyBzdGlsbCBmaWxscyBzcGFjZSB0b2RheSBhcyB0aGUgQ29zbWljIE1pY3Jvd2F2ZSBCYWNrZ3JvdW5kLidcbiAgfSxcbiAge1xuICAgIHRlcm06ICdDUC1WaW9sYXRpb24nLFxuICAgIGJhZGdlOiAnU3ltbWV0cnkgQnJlYWsnLFxuICAgIGRlZmluaXRpb246ICdBIHN1YnRsZSBydWxlLWJyZWFrIGluIHBhcnRpY2xlIHBoeXNpY3Mgd2hlcmUgbmF0dXJlIHRyZWF0cyBtYXR0ZXIgYW5kIGFudGltYXR0ZXIgc2xpZ2h0bHkgZGlmZmVyZW50bHkgZHVyaW5nIHBhcnRpY2xlIGRlY2F5XHUyMDE0ZmF2b3JpbmcgbWF0dGVyIGJ5IGFib3V0IDEgZXh0cmEgcGFydGljbGUgcGVyIGJpbGxpb24gcGFpcnMuJ1xuICB9LFxuICB7XG4gICAgdGVybTogJ0JhcnlvbicsXG4gICAgYmFkZ2U6ICdQcm90b25zICYgTmV1dHJvbnMnLFxuICAgIGRlZmluaXRpb246ICdIZWF2eSBtYXR0ZXIgcGFydGljbGVzIG1hZGUgb2YgdGhyZWUgcXVhcmtzIChsaWtlIHByb3RvbnMgYW5kIG5ldXRyb25zKS4gQmFyeW9ucyBmb3JtIHRoZSBhdG9taWMgbnVjbGVpIG9mIGV2ZXJ5dGhpbmcgd2UgY2FuIHNlZSBhbmQgdG91Y2guJ1xuICB9LFxuICB7XG4gICAgdGVybTogJ1Bob3Rvbi10by1CYXJ5b24gUmF0aW8gKDEwXHUyMDc5IDogMSknLFxuICAgIGJhZGdlOiAnXHUwM0I3IFx1MjI0OCA2IFx1MDBENyAxMFx1MjA3Qlx1MDBCOVx1MjA3MCcsXG4gICAgZGVmaW5pdGlvbjogJ0ZvciBldmVyeSAxIHN1cnZpdmluZyBtYXR0ZXIgYmFyeW9uIGluIHRoZSB1bml2ZXJzZSwgdGhlcmUgYXJlIHJvdWdobHkgMSBiaWxsaW9uIHBob3RvbnMgb2YgbGlnaHRcdTIwMTRkaXJlY3QgZm9zc2lsIGV2aWRlbmNlIG9mIHRoZSAxLDAwMCwwMDAsMDAxIDogMSwwMDAsMDAwLDAwMCBjb3NtaWMgaW1iYWxhbmNlISdcbiAgfSxcbiAge1xuICAgIHRlcm06ICdUaGVybWFsIEVxdWlsaWJyaXVtJyxcbiAgICBiYWRnZTogJ0Nvb2xpbmcgJiBGcmVlemUtT3V0JyxcbiAgICBkZWZpbml0aW9uOiAnV2hlbiBhIHBhcnRpY2xlIHNvdXAgaXMgdG9vIGhvdCwgcmVhY3Rpb25zIHJ1biBmb3J3YXJkIGFuZCBiYWNrd2FyZCBlcXVhbGx5LCBlcmFzaW5nIGFueSBhc3ltbWV0cnkuIFJhcGlkIGNvb2xpbmcgbGV0cyB0aGUgdGlueSBtYXR0ZXIgZXhjZXNzIFwiZnJlZXplIG91dFwiIGFuZCBzdXJ2aXZlLidcbiAgfVxuXTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDb3Ntb2xvZ3lTaW0gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcblxuaW50ZXJmYWNlIFN0cmVhbVBhcnRpY2xlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHNpZGU6ICdtYXR0ZXInIHwgJ2FudGltYXR0ZXInO1xuICB0OiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBDaGFtYmVyT3JiaXRlciB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBzaWRlOiAnbWF0dGVyJyB8ICdhbnRpbWF0dGVyJztcbiAgYW5nbGU6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBSaXNpbmdQaG90b24ge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTa3lTdGFyIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIG54OiBudW1iZXI7IC8vIG5vcm1hbGl6ZWQgMC4uMSBpbnNpZGUgb2JzZXJ2YXRvcnkgc2t5IHdpbmRvd1xuICBueTogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgaXNCYXJ5b25TdGFyOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNpbSE6IENvc21vbG9neVNpbTtcbiAgcHJpdmF0ZSBvblJlYWR5Q2FsbGJhY2s/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uQ2hhbWJlclRhcENhbGxiYWNrPzogKHNpZGU6ICdtYXR0ZXInIHwgJ2FudGltYXR0ZXInKSA9PiB2b2lkO1xuXG4gIC8vIExheW91dCBhbmNob3JzXG4gIHByaXZhdGUgY3ggPSA2NDA7XG4gIHByaXZhdGUgY3kgPSAzNjA7XG4gIHByaXZhdGUgYXBwYXJhdHVzU2NhbGUgPSAxO1xuICBwcml2YXRlIGJlYW1IYWxmU3BhbiA9IDIxMDtcbiAgcHJpdmF0ZSBwaXZvdFkgPSA0MjA7XG5cbiAgLy8gU3ByaXRlcyAmIGdyYXBoaWNzXG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2t5Q29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBmeEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ1bGNydW0hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmVhbSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBtYXR0ZXJDaGFtYmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGFudGltYXR0ZXJDaGFtYmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG1hdHRlckhhbG8hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYW50aW1hdHRlckhhbG8hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY3BJbmplY3RvciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb3JlR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICAvLyBJbi13b3JsZCBsYWJlbHMgd2l0aCBjb250cmFzdCBiYWNraW5nXG4gIHByaXZhdGUgbWF0dGVyTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBhbnRpbWF0dGVyTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjb3JlTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBEeW5hbWljIHBhcnRpY2xlIHBvb2xzXG4gIHByaXZhdGUgc3RyZWFtUGFydGljbGVzOiBTdHJlYW1QYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgY2hhbWJlck9yYml0ZXJzOiBDaGFtYmVyT3JiaXRlcltdID0gW107XG4gIHByaXZhdGUgcmlzaW5nUGhvdG9uczogUmlzaW5nUGhvdG9uW10gPSBbXTtcbiAgcHJpdmF0ZSBza3lTdGFyczogU2t5U3RhcltdID0gW107XG5cbiAgLy8gVmlzdWFsIHB1bHNlIHRpbWVyc1xuICBwcml2YXRlIGNvcmVGbGFzaEFscGhhID0gMDtcbiAgcHJpdmF0ZSBjcEJlYW1BbHBoYSA9IDA7XG4gIHByaXZhdGUgY29vbGFudEZsYXNoTWF0dGVyID0gMDtcbiAgcHJpdmF0ZSBjb29sYW50Rmxhc2hBbnRpID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0xhYlNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kRXh0ZXJuYWwoXG4gICAgc2ltOiBDb3Ntb2xvZ3lTaW0sXG4gICAgb25SZWFkeTogKCkgPT4gdm9pZCxcbiAgICBvbkNoYW1iZXJUYXA6IChzaWRlOiAnbWF0dGVyJyB8ICdhbnRpbWF0dGVyJykgPT4gdm9pZFxuICApOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9uUmVhZHk7XG4gICAgdGhpcy5vbkNoYW1iZXJUYXBDYWxsYmFjayA9IG9uQ2hhbWJlclRhcDtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29zbWljX2xhYl9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvY29zbWljX2xhYl9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Z1bGNydW1fcGVkZXN0YWwnLCAnYXNzZXRzL3Nwcml0ZXMvZnVsY3J1bV9wZWRlc3RhbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JlYW1fYXJtJywgJ2Fzc2V0cy9zcHJpdGVzL2JlYW1fYXJtLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWF0dGVyX2NoYW1iZXInLCAnYXNzZXRzL3Nwcml0ZXMvbWF0dGVyX2NoYW1iZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdhbnRpbWF0dGVyX2NoYW1iZXInLCAnYXNzZXRzL3Nwcml0ZXMvYW50aW1hdHRlcl9jaGFtYmVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3BfaW5qZWN0b3InLCAnYXNzZXRzL3Nwcml0ZXMvY3BfaW5qZWN0b3IucG5nJyk7XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZUdsb3dUZXh0dXJlcygpOiB2b2lkIHtcbiAgICBjb25zdCBtYWtlUmFkaWFsID0gKGtleTogc3RyaW5nLCBzaXplOiBudW1iZXIsIGlubmVyOiBzdHJpbmcsIG1pZDogc3RyaW5nLCBvdXRlcjogc3RyaW5nKSA9PiB7XG4gICAgICBpZiAodGhpcy50ZXh0dXJlcy5leGlzdHMoa2V5KSkgcmV0dXJuO1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoa2V5LCBzaXplLCBzaXplKTtcbiAgICAgIGlmICghdGV4KSByZXR1cm47XG4gICAgICBjb25zdCBjdHggPSB0ZXguZ2V0Q29udGV4dCgpO1xuICAgICAgY29uc3QgciA9IHNpemUgLyAyO1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChyLCByLCAwLCByLCByLCByKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGlubmVyKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuMzgsIG1pZCk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCBvdXRlcik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCBzaXplLCBzaXplKTtcbiAgICAgIHRleC5yZWZyZXNoKCk7XG4gICAgfTtcblxuICAgIG1ha2VSYWRpYWwoJ2dsb3dfY3lhbicsIDY0LCAnI2ZmZmZmZicsICdyZ2JhKDAsIDI0MCwgMjU1LCAwLjg1KScsICdyZ2JhKDAsIDI0MCwgMjU1LCAwKScpO1xuICAgIG1ha2VSYWRpYWwoJ2dsb3dfbWFnZW50YScsIDY0LCAnI2ZmZmZmZicsICdyZ2JhKDI1NSwgNDIsIDEzMywgMC44NSknLCAncmdiYSgyNTUsIDQyLCAxMzMsIDApJyk7XG4gICAgbWFrZVJhZGlhbCgnZ2xvd19nb2xkJywgNjQsICcjZmZmZmZmJywgJ3JnYmEoMjUyLCAyMTEsIDc3LCAwLjkpJywgJ3JnYmEoMjUyLCAyMTEsIDc3LCAwKScpO1xuICAgIG1ha2VSYWRpYWwoJ2dsb3dfZW1lcmFsZCcsIDEyOCwgJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjY1KScsICdyZ2JhKDE2LCAxODUsIDEyOSwgMC4yNSknLCAncmdiYSgxNiwgMTg1LCAxMjksIDApJyk7XG4gICAgbWFrZVJhZGlhbCgnZ2xvd19oYWxvJywgMTI4LCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjg1KScsICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMjgpJywgJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMCknKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbnN1cmVHbG93VGV4dHVyZXMoKTtcblxuICAgIC8vIFJlc2V0IHBlci1jcmVhdGUgYXJyYXlzIChzaW5nbGV0b24gc2NlbmUgcmVzdGFydCBzYWZlZ3VhcmQpXG4gICAgdGhpcy5zdHJlYW1QYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmNoYW1iZXJPcmJpdGVycyA9IFtdO1xuICAgIHRoaXMucmlzaW5nUGhvdG9ucyA9IFtdO1xuICAgIHRoaXMuc2t5U3RhcnMgPSBbXTtcbiAgICB0aGlzLmNvcmVGbGFzaEFscGhhID0gMDtcbiAgICB0aGlzLmNwQmVhbUFscGhhID0gMDtcblxuICAgIC8vIDEuIEJhY2tncm91bmRcbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Nvc21pY19sYWJfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gU2t5IHN0YXJmaWVsZCAvIHN1cnZpdmluZyBiYXJ5b24gbnVyc2VyeSBpbnNpZGUgdGhlIG9ic2VydmF0b3J5IHdpbmRvd1xuICAgIHRoaXMuc2t5Q29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDIpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjg7IGkrKykge1xuICAgICAgY29uc3Qgc3RhciA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCBpICUgMyA9PT0gMCA/ICdnbG93X2N5YW4nIDogJ2dsb3dfZ29sZCcpXG4gICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgICAuc2V0QWxwaGEoMC4zNSk7XG4gICAgICB0aGlzLnNreUNvbnRhaW5lci5hZGQoc3Rhcik7XG4gICAgICB0aGlzLnNreVN0YXJzLnB1c2goe1xuICAgICAgICBzcHJpdGU6IHN0YXIsXG4gICAgICAgIG54OiAwLjE2ICsgKChpICogMzcpICUgNjgpIC8gMTAwLFxuICAgICAgICBueTogMC4xNCArICgoaSAqIDIzKSAlIDI0KSAvIDEwMCxcbiAgICAgICAgYmFzZVNjYWxlOiAwLjA4ICsgKGkgJSA0KSAqIDAuMDQsXG4gICAgICAgIHBoYXNlOiBpICogMC44LFxuICAgICAgICBpc0JhcnlvblN0YXI6IGZhbHNlXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyAzLiBEeW5hbWljIHZlY3RvciBjb25kdWl0cywgYmVhbXMsICYgc2hvY2t3YXZlc1xuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyA0LiBUaGVybWFsIGF1cmEgaGFsb3MgYmVoaW5kIGNoYW1iZXJzXG4gICAgdGhpcy5tYXR0ZXJIYWxvID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnZ2xvd19oYWxvJylcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldFRpbnQoMHgxMGI5ODEpXG4gICAgICAuc2V0QWxwaGEoMC41NSlcbiAgICAgIC5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmFudGltYXR0ZXJIYWxvID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnZ2xvd19oYWxvJylcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldFRpbnQoMHgxMGI5ODEpXG4gICAgICAuc2V0QWxwaGEoMC41NSlcbiAgICAgIC5zZXREZXB0aCg1KTtcblxuICAgIC8vIDUuIENvcmUgQXBwYXJhdHVzIFNwcml0ZXNcbiAgICB0aGlzLmZ1bGNydW0gPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZnVsY3J1bV9wZWRlc3RhbCcpLnNldE9yaWdpbigwLjUsIDAuMjUpLnNldERlcHRoKDYpO1xuICAgIHRoaXMuYmVhbSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdiZWFtX2FybScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNyk7XG5cbiAgICB0aGlzLm1hdHRlckNoYW1iZXIgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdtYXR0ZXJfY2hhbWJlcicpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDgpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuYW50aW1hdHRlckNoYW1iZXIgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdhbnRpbWF0dGVyX2NoYW1iZXInKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg4KVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgIHRoaXMubWF0dGVyQ2hhbWJlci5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uQ2hhbWJlclRhcENhbGxiYWNrPy4oJ21hdHRlcicpO1xuICAgIH0pO1xuICAgIHRoaXMuYW50aW1hdHRlckNoYW1iZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5vbkNoYW1iZXJUYXBDYWxsYmFjaz8uKCdhbnRpbWF0dGVyJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNwSW5qZWN0b3IgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY3BfaW5qZWN0b3InKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy5jb3JlR2xvdyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2dsb3dfZ29sZCcpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXREZXB0aCgxMSlcbiAgICAgIC5zZXRBbHBoYSgwLjIpO1xuXG4gICAgLy8gNi4gU3RyZWFtIHBhcnRpY2xlcyAoQ3lhbiBNYXR0ZXIgKyBNYWdlbnRhIEFudGltYXR0ZXIpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBzaWRlOiAnbWF0dGVyJyB8ICdhbnRpbWF0dGVyJyA9IGkgJSAyID09PSAwID8gJ21hdHRlcicgOiAnYW50aW1hdHRlcic7XG4gICAgICBjb25zdCBzcHIgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgc2lkZSA9PT0gJ21hdHRlcicgPyAnZ2xvd19jeWFuJyA6ICdnbG93X21hZ2VudGEnKVxuICAgICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgICAgLnNldERlcHRoKDEwKTtcbiAgICAgIHRoaXMuc3RyZWFtUGFydGljbGVzLnB1c2goe1xuICAgICAgICBzcHJpdGU6IHNwcixcbiAgICAgICAgc2lkZSxcbiAgICAgICAgdDogKGkgLyAxNikgJSAxLFxuICAgICAgICBzcGVlZDogMC40MiArIChpICUgMykgKiAwLjA4LFxuICAgICAgICBwaGFzZTogaSAqIDAuOVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gNy4gSW50ZXJuYWwgQ2hhbWJlciBPcmJpdGVycyAoVmlzdWFsIFRoZXJtYWwgR3VpZGU6IHNtb290aCBvcmJpdCB2cyBlcnJhdGljIGppdHRlciEpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBzaWRlOiAnbWF0dGVyJyB8ICdhbnRpbWF0dGVyJyA9IGkgPCA3ID8gJ21hdHRlcicgOiAnYW50aW1hdHRlcic7XG4gICAgICBjb25zdCBzcHIgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgc2lkZSA9PT0gJ21hdHRlcicgPyAnZ2xvd19jeWFuJyA6ICdnbG93X21hZ2VudGEnKVxuICAgICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgICAgLnNldERlcHRoKDkpO1xuICAgICAgdGhpcy5jaGFtYmVyT3JiaXRlcnMucHVzaCh7XG4gICAgICAgIHNwcml0ZTogc3ByLFxuICAgICAgICBzaWRlLFxuICAgICAgICBhbmdsZTogKGkgJSA3KSAqICgoTWF0aC5QSSAqIDIpIC8gNyksXG4gICAgICAgIHJhZGl1czogMTYgKyAoaSAlIDMpICogOCxcbiAgICAgICAgc3BlZWQ6IDEuOCArIChpICUgNCkgKiAwLjM1XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyA4LiBDcmlzcCBpbi13b3JsZCBhcHBhcmF0dXMgbGFiZWxzXG4gICAgY29uc3QgbGFiZWxTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjZTJlOGYwJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNiwgMTAsIDI0LCAwLjc4KScsXG4gICAgICBwYWRkaW5nOiB7IHg6IDcsIHk6IDMgfVxuICAgIH07XG4gICAgdGhpcy5tYXR0ZXJMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnTUFUVEVSIFx1MDBCNyBDWUFOJywgeyAuLi5sYWJlbFN0eWxlLCBjb2xvcjogJyM2N2U4ZjknIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgIC5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5hbnRpbWF0dGVyTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0FOVElNQVRURVIgXHUwMEI3IE1BR0VOVEEnLCB7IC4uLmxhYmVsU3R5bGUsIGNvbG9yOiAnI2Y0NzJiNicgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgLnNldERlcHRoKDEyKTtcbiAgICB0aGlzLmNvcmVMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQU5OSUhJTEFUSU9OIENPUkUgKEU9bWNcdTAwQjIpJywgeyAuLi5sYWJlbFN0eWxlLCBjb2xvcjogJyNmZGU2OGEnLCBmb250U2l6ZTogJzEycHgnIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDEyKTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrPy4oKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKTogdm9pZCB7XG4gICAgdGhpcy5sYXlvdXRTY2VuZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmN4ID0gdyAqIDAuNTtcbiAgICB0aGlzLmN5ID0gaCAqIDAuNTtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgY2xlYW5seVxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odGhpcy5jeCwgdGhpcy5jeSkuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICAvLyBBcHBhcmF0dXMgc2NhbGUgYWRhcHRzIHNtb290aGx5IHRvIGRlc2t0b3AsIG5hcnJvdyBlZGl0b3IsIHBvcnRyYWl0ICYgbGFuZHNjYXBlIHBob25lc1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdztcbiAgICBjb25zdCBiYXNlRml0ID0gTWF0aC5taW4odyAvIChpc1BvcnRyYWl0ID8gNTIwIDogOTQwKSwgaCAvIChpc1BvcnRyYWl0ID8gODYwIDogNjIwKSk7XG4gICAgdGhpcy5hcHBhcmF0dXNTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKGJhc2VGaXQsIDAuNTIsIDEuMTgpO1xuXG4gICAgdGhpcy5waXZvdFkgPSBpc1BvcnRyYWl0ID8gaCAqIDAuNTYgOiBoICogMC41ODtcbiAgICB0aGlzLmJlYW1IYWxmU3BhbiA9IDE5NSAqIHRoaXMuYXBwYXJhdHVzU2NhbGU7XG5cbiAgICB0aGlzLmZ1bGNydW0uc2V0UG9zaXRpb24odGhpcy5jeCwgdGhpcy5waXZvdFkgKyA2ICogdGhpcy5hcHBhcmF0dXNTY2FsZSkuc2V0U2NhbGUoMC43NiAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpO1xuICAgIHRoaXMuYmVhbS5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLnBpdm90WSkuc2V0U2NhbGUoMC44NiAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpO1xuICAgIHRoaXMubWF0dGVyQ2hhbWJlci5zZXRTY2FsZSgwLjY4ICogdGhpcy5hcHBhcmF0dXNTY2FsZSk7XG4gICAgdGhpcy5hbnRpbWF0dGVyQ2hhbWJlci5zZXRTY2FsZSgwLjY4ICogdGhpcy5hcHBhcmF0dXNTY2FsZSk7XG4gICAgdGhpcy5jcEluamVjdG9yLnNldFBvc2l0aW9uKHRoaXMuY3gsIHRoaXMucGl2b3RZIC0gMTU1ICogdGhpcy5hcHBhcmF0dXNTY2FsZSkuc2V0U2NhbGUoMC40NiAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpO1xuICAgIHRoaXMuY29yZUdsb3cuc2V0UG9zaXRpb24odGhpcy5jeCwgdGhpcy5waXZvdFkpO1xuICAgIHRoaXMuY29yZUxhYmVsLnNldFBvc2l0aW9uKHRoaXMuY3gsIHRoaXMucGl2b3RZICsgMTI4ICogdGhpcy5hcHBhcmF0dXNTY2FsZSk7XG5cbiAgICAvLyBQb3NpdGlvbiBza3kgc3RhcnMgaW4gdGhlIG9ic2VydmF0b3J5IHZpZXdwb3J0IGJhbmRcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5za3lTdGFycykge1xuICAgICAgcy5zcHJpdGUuc2V0UG9zaXRpb24odyAqIHMubngsIGggKiBzLm55KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckFubmloaWxhdGlvbkZsYXNoKGludGVuc2l0eTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jb3JlRmxhc2hBbHBoYSA9IE1hdGgubWluKDEsIHRoaXMuY29yZUZsYXNoQWxwaGEgKyAwLjU1ICogaW50ZW5zaXR5KTtcblxuICAgIC8vIFNwYXduIDItNCBnb2xkZW4gcGhvdG9uIG9yYnMgc3RyZWFtaW5nIHVwd2FyZCBpbnRvIHNwYWNlXG4gICAgY29uc3QgY291bnQgPSBpbnRlbnNpdHkgPiAwLjc1ID8gMyA6IDI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBpZiAodGhpcy5yaXNpbmdQaG90b25zLmxlbmd0aCA+IDQ0KSBicmVhaztcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoXG4gICAgICAgICAgdGhpcy5jeCArIFBoYXNlci5NYXRoLkJldHdlZW4oLTE4LCAxOCkgKiB0aGlzLmFwcGFyYXR1c1NjYWxlLFxuICAgICAgICAgIHRoaXMucGl2b3RZICsgUGhhc2VyLk1hdGguQmV0d2VlbigtMTAsIDEwKSAqIHRoaXMuYXBwYXJhdHVzU2NhbGUsXG4gICAgICAgICAgJ2dsb3dfZ29sZCdcbiAgICAgICAgKVxuICAgICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgICAgLnNldFNjYWxlKCgwLjI4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUpICogdGhpcy5hcHBhcmF0dXNTY2FsZSlcbiAgICAgICAgLnNldERlcHRoKDExKTtcbiAgICAgIHRoaXMucmlzaW5nUGhvdG9ucy5wdXNoKHtcbiAgICAgICAgc3ByaXRlOiBwLFxuICAgICAgICB2eDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC02NSwgNjUpICogdGhpcy5hcHBhcmF0dXNTY2FsZSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMjEwLCAtMTIwKSAqIHRoaXMuYXBwYXJhdHVzU2NhbGUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjc1LCAxLjM1KVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDcFB1bHNlVmlzdWFsKCk6IHZvaWQge1xuICAgIHRoaXMuY3BCZWFtQWxwaGEgPSAxLjA7XG4gICAgdGhpcy5jb3JlRmxhc2hBbHBoYSA9IDEuMDtcblxuICAgIC8vIEFkZCBhIHBlcm1hbmVudCBsdW1pbm91cyBCYXJ5b24gU3RhciB0byB0aGUgY29zbWljIG9ic2VydmF0b3J5IHNreSFcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgbnggPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4yMiwgMC43OCk7XG4gICAgY29uc3QgbnkgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4xNSwgMC4zNCk7XG4gICAgY29uc3Qgc3RhciA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodyAqIG54LCBoICogbnksICdnbG93X2N5YW4nKVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0U2NhbGUoMC4wMilcbiAgICAgIC5zZXRBbHBoYSgwLjk1KTtcbiAgICB0aGlzLnNreUNvbnRhaW5lci5hZGQoc3Rhcik7XG4gICAgdGhpcy5za3lTdGFycy5wdXNoKHtcbiAgICAgIHNwcml0ZTogc3RhcixcbiAgICAgIG54LFxuICAgICAgbnksXG4gICAgICBiYXNlU2NhbGU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjI0LCAwLjM4KSxcbiAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBpc0JhcnlvblN0YXI6IHRydWVcbiAgICB9KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBzdGFyLFxuICAgICAgc2NhbGU6IDAuNDIsXG4gICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCdcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQ29vbGFudFZpc3VhbChzaWRlOiAnYm90aCcgfCAnbWF0dGVyJyB8ICdhbnRpbWF0dGVyJyk6IHZvaWQge1xuICAgIGlmIChzaWRlID09PSAnYm90aCcgfHwgc2lkZSA9PT0gJ21hdHRlcicpIHRoaXMuY29vbGFudEZsYXNoTWF0dGVyID0gMS4wO1xuICAgIGlmIChzaWRlID09PSAnYm90aCcgfHwgc2lkZSA9PT0gJ2FudGltYXR0ZXInKSB0aGlzLmNvb2xhbnRGbGFzaEFudGkgPSAxLjA7XG4gIH1cblxuICBwcml2YXRlIGdldFRoZXJtYWxDb2xvcih0ZW1wOiBudW1iZXIpOiBudW1iZXIge1xuICAgIGlmICh0ZW1wID49IDg1KSByZXR1cm4gMHhlZjQ0NDQ7IC8vIE92ZXJoZWF0aW5nIGNyaW1zb25cbiAgICBpZiAodGVtcCA+PSA3MCkgcmV0dXJuIDB4ZjU5ZTBiOyAvLyBXYXJuaW5nIGFtYmVyXG4gICAgcmV0dXJuIDB4MTBiOTgxOyAvLyBTdGFibGUgZW1lcmFsZFxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnNpbS5zdGVwKGR0KTtcblxuICAgIGNvbnN0IHQgPSB0aGlzLnNpbS5zaW1UaW1lO1xuICAgIGNvbnN0IHRpbHRSYWQgPSB0aGlzLnNpbS5iZWFtQW5nbGUgKiAwLjI4OyAvLyBtYXggfjE2IGRlZ3JlZXNcbiAgICB0aGlzLmJlYW0uc2V0Um90YXRpb24odGlsdFJhZCk7XG5cbiAgICAvLyBDb21wdXRlIGNoYW1iZXIgcG9zaXRpb25zIG9uIGxlZnQgJiByaWdodCBlbmRzIG9mIHRoZSBiZWFtXG4gICAgY29uc3QgY29zID0gTWF0aC5jb3ModGlsdFJhZCk7XG4gICAgY29uc3Qgc2luID0gTWF0aC5zaW4odGlsdFJhZCk7XG4gICAgY29uc3QgbGVmdFggPSB0aGlzLmN4IC0gY29zICogdGhpcy5iZWFtSGFsZlNwYW47XG4gICAgY29uc3QgbGVmdFkgPSB0aGlzLnBpdm90WSAtIHNpbiAqIHRoaXMuYmVhbUhhbGZTcGFuIC0gNTggKiB0aGlzLmFwcGFyYXR1c1NjYWxlO1xuICAgIGNvbnN0IHJpZ2h0WCA9IHRoaXMuY3ggKyBjb3MgKiB0aGlzLmJlYW1IYWxmU3BhbjtcbiAgICBjb25zdCByaWdodFkgPSB0aGlzLnBpdm90WSArIHNpbiAqIHRoaXMuYmVhbUhhbGZTcGFuIC0gNTggKiB0aGlzLmFwcGFyYXR1c1NjYWxlO1xuXG4gICAgLy8gQ2hhbWJlciB2aWJyYXRpb24gd2hlbiBvdmVyaGVhdGluZyAoVmlzdWFsIFRoZXJtYWwgR3VpZGUhKVxuICAgIGNvbnN0IG1KaXR0ZXIgPSB0aGlzLnNpbS5tYXR0ZXJUZW1wID49IDg1ID8gKE1hdGguc2luKHQgKiA1OCkgKiAzLjUgKiB0aGlzLmFwcGFyYXR1c1NjYWxlKSA6IDA7XG4gICAgY29uc3QgYUppdHRlciA9IHRoaXMuc2ltLmFudGltYXR0ZXJUZW1wID49IDg1ID8gKE1hdGguY29zKHQgKiA2MikgKiAzLjUgKiB0aGlzLmFwcGFyYXR1c1NjYWxlKSA6IDA7XG5cbiAgICB0aGlzLm1hdHRlckNoYW1iZXIuc2V0UG9zaXRpb24obGVmdFggKyBtSml0dGVyLCBsZWZ0WSk7XG4gICAgdGhpcy5hbnRpbWF0dGVyQ2hhbWJlci5zZXRQb3NpdGlvbihyaWdodFggKyBhSml0dGVyLCByaWdodFkpO1xuXG4gICAgLy8gTGFiZWxzIGJlbmVhdGggY2hhbWJlcnNcbiAgICB0aGlzLm1hdHRlckxhYmVsLnNldFBvc2l0aW9uKGxlZnRYLCBsZWZ0WSArIDg2ICogdGhpcy5hcHBhcmF0dXNTY2FsZSk7XG4gICAgdGhpcy5hbnRpbWF0dGVyTGFiZWwuc2V0UG9zaXRpb24ocmlnaHRYLCByaWdodFkgKyA4NiAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpO1xuXG4gICAgLy8gVGhlcm1hbCBoYWxvc1xuICAgIGNvbnN0IG1Db2xvciA9IHRoaXMuY29vbGFudEZsYXNoTWF0dGVyID4gMC4xID8gMHgzOGJkZjggOiB0aGlzLmdldFRoZXJtYWxDb2xvcih0aGlzLnNpbS5tYXR0ZXJUZW1wKTtcbiAgICBjb25zdCBhQ29sb3IgPSB0aGlzLmNvb2xhbnRGbGFzaEFudGkgPiAwLjEgPyAweDM4YmRmOCA6IHRoaXMuZ2V0VGhlcm1hbENvbG9yKHRoaXMuc2ltLmFudGltYXR0ZXJUZW1wKTtcbiAgICB0aGlzLm1hdHRlckhhbG9cbiAgICAgIC5zZXRQb3NpdGlvbihsZWZ0WCwgbGVmdFkpXG4gICAgICAuc2V0VGludChtQ29sb3IpXG4gICAgICAuc2V0U2NhbGUoKDEuNDUgKyAodGhpcy5zaW0ubWF0dGVyVGVtcCAvIDEwMCkgKiAwLjQ1KSAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpXG4gICAgICAuc2V0QWxwaGEoMC4zMiArICh0aGlzLnNpbS5tYXR0ZXJUZW1wIC8gMTAwKSAqIDAuNDUpO1xuICAgIHRoaXMuYW50aW1hdHRlckhhbG9cbiAgICAgIC5zZXRQb3NpdGlvbihyaWdodFgsIHJpZ2h0WSlcbiAgICAgIC5zZXRUaW50KGFDb2xvcilcbiAgICAgIC5zZXRTY2FsZSgoMS40NSArICh0aGlzLnNpbS5hbnRpbWF0dGVyVGVtcCAvIDEwMCkgKiAwLjQ1KSAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpXG4gICAgICAuc2V0QWxwaGEoMC4zMiArICh0aGlzLnNpbS5hbnRpbWF0dGVyVGVtcCAvIDEwMCkgKiAwLjQ1KTtcblxuICAgIHRoaXMuY29vbGFudEZsYXNoTWF0dGVyID0gTWF0aC5tYXgoMCwgdGhpcy5jb29sYW50Rmxhc2hNYXR0ZXIgLSBkdCAqIDIuMik7XG4gICAgdGhpcy5jb29sYW50Rmxhc2hBbnRpID0gTWF0aC5tYXgoMCwgdGhpcy5jb29sYW50Rmxhc2hBbnRpIC0gZHQgKiAyLjIpO1xuXG4gICAgLy8gRHJhdyBlbmVyZ3kgYXJjcywgQ1AgaW5qZWN0b3IgYmVhbSwgYW5kIHNob2Nrd2F2ZSByaW5nc1xuICAgIHRoaXMuZnhHcmFwaGljcy5jbGVhcigpO1xuXG4gICAgLy8gU3VidGxlIE1hdHRlciAmIEFudGltYXR0ZXIgaW50YWtlIHN0cmVhbXMgZnJvbSB0b3AgY29ybmVycyBpbnRvIGNoYW1iZXJzXG4gICAgdGhpcy5meEdyYXBoaWNzLmxpbmVTdHlsZSgzICogdGhpcy5hcHBhcmF0dXNTY2FsZSwgMHgwMGYwZmYsIDAuMjUpO1xuICAgIHRoaXMuZnhHcmFwaGljcy5saW5lQmV0d2VlbihsZWZ0WCAtIDE4ICogdGhpcy5hcHBhcmF0dXNTY2FsZSwgMCwgbGVmdFgsIGxlZnRZIC0gNjQgKiB0aGlzLmFwcGFyYXR1c1NjYWxlKTtcbiAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVN0eWxlKDMgKiB0aGlzLmFwcGFyYXR1c1NjYWxlLCAweGZmMmE4NSwgMC4yNSk7XG4gICAgdGhpcy5meEdyYXBoaWNzLmxpbmVCZXR3ZWVuKHJpZ2h0WCArIDE4ICogdGhpcy5hcHBhcmF0dXNTY2FsZSwgMCwgcmlnaHRYLCByaWdodFkgLSA2NCAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpO1xuXG4gICAgLy8gQXJjIGNvbmR1aXRzIGZyb20gY2hhbWJlcnMgaW50byB0aGUgY2VudHJhbCBhbm5paGlsYXRpb24gZnVsY3J1bVxuICAgIHRoaXMuZnhHcmFwaGljcy5saW5lU3R5bGUoNCAqIHRoaXMuYXBwYXJhdHVzU2NhbGUsIDB4MDBmMGZmLCAwLjM2KTtcbiAgICB0aGlzLmZ4R3JhcGhpY3MubGluZUJldHdlZW4obGVmdFgsIGxlZnRZICsgNTYgKiB0aGlzLmFwcGFyYXR1c1NjYWxlLCB0aGlzLmN4LCB0aGlzLnBpdm90WSk7XG4gICAgdGhpcy5meEdyYXBoaWNzLmxpbmVTdHlsZSg0ICogdGhpcy5hcHBhcmF0dXNTY2FsZSwgMHhmZjJhODUsIDAuMzYpO1xuICAgIHRoaXMuZnhHcmFwaGljcy5saW5lQmV0d2VlbihyaWdodFgsIHJpZ2h0WSArIDU2ICogdGhpcy5hcHBhcmF0dXNTY2FsZSwgdGhpcy5jeCwgdGhpcy5waXZvdFkpO1xuXG4gICAgLy8gQ1AtVmlvbGF0aW9uIGdvbGRlbi1jeWFuIGJlYW0gd2hlbiBmaXJpbmdcbiAgICBpZiAodGhpcy5jcEJlYW1BbHBoYSA+IDAuMDEpIHtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5saW5lU3R5bGUoMTIgKiB0aGlzLmFwcGFyYXR1c1NjYWxlLCAweGZjZDM0ZCwgdGhpcy5jcEJlYW1BbHBoYSAqIDAuNDUpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVCZXR3ZWVuKFxuICAgICAgICB0aGlzLmNwSW5qZWN0b3IueCxcbiAgICAgICAgdGhpcy5jcEluamVjdG9yLnkgKyA0MiAqIHRoaXMuYXBwYXJhdHVzU2NhbGUsXG4gICAgICAgIHRoaXMuY3gsXG4gICAgICAgIHRoaXMucGl2b3RZXG4gICAgICApO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVTdHlsZSg0ICogdGhpcy5hcHBhcmF0dXNTY2FsZSwgMHhmZmZmZmYsIHRoaXMuY3BCZWFtQWxwaGEgKiAwLjkpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVCZXR3ZWVuKFxuICAgICAgICB0aGlzLmNwSW5qZWN0b3IueCxcbiAgICAgICAgdGhpcy5jcEluamVjdG9yLnkgKyA0MiAqIHRoaXMuYXBwYXJhdHVzU2NhbGUsXG4gICAgICAgIHRoaXMuY3gsXG4gICAgICAgIHRoaXMucGl2b3RZXG4gICAgICApO1xuICAgICAgdGhpcy5jcEJlYW1BbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMuY3BCZWFtQWxwaGEgLSBkdCAqIDIuNCk7XG4gICAgfVxuXG4gICAgLy8gRXhwYW5kaW5nIGdvbGRlbi13aGl0ZSBhbm5paGlsYXRpb24gZmxhc2ggc2hvY2t3YXZlXG4gICAgaWYgKHRoaXMuY29yZUZsYXNoQWxwaGEgPiAwLjAyKSB7XG4gICAgICBjb25zdCByaW5nUmFkaXVzID0gKDEgLSB0aGlzLmNvcmVGbGFzaEFscGhhKSAqIDExNSAqIHRoaXMuYXBwYXJhdHVzU2NhbGUgKyAxOCAqIHRoaXMuYXBwYXJhdHVzU2NhbGU7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVN0eWxlKDMuNSAqIHRoaXMuYXBwYXJhdHVzU2NhbGUsIDB4ZmZmN2NjLCB0aGlzLmNvcmVGbGFzaEFscGhhICogMC44NSk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3Muc3Ryb2tlQ2lyY2xlKHRoaXMuY3gsIHRoaXMucGl2b3RZLCByaW5nUmFkaXVzKTtcbiAgICAgIHRoaXMuY29yZUZsYXNoQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLmNvcmVGbGFzaEFscGhhIC0gZHQgKiAyLjUpO1xuICAgIH1cblxuICAgIHRoaXMuY29yZUdsb3dcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLnBpdm90WSlcbiAgICAgIC5zZXRTY2FsZSgoMC43NSArIHRoaXMuY29yZUZsYXNoQWxwaGEgKiAxLjQ1KSAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpXG4gICAgICAuc2V0QWxwaGEoMC4yOCArIHRoaXMuY29yZUZsYXNoQWxwaGEgKiAwLjcyKTtcblxuICAgIC8vIFVwZGF0ZSBzdHJlYW1pbmcgcGFydGljbGVzIHRyYXZlbGluZyBmcm9tIGNoYW1iZXJzIGludG8gdGhlIGNlbnRyYWwgYW5uaWhpbGF0aW9uIGNvcmVcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zdHJlYW1QYXJ0aWNsZXMpIHtcbiAgICAgIHAudCA9IChwLnQgKyBkdCAqIHAuc3BlZWQpICUgMTtcbiAgICAgIGNvbnN0IHN4ID0gcC5zaWRlID09PSAnbWF0dGVyJyA/IGxlZnRYIDogcmlnaHRYO1xuICAgICAgY29uc3Qgc3kgPSAocC5zaWRlID09PSAnbWF0dGVyJyA/IGxlZnRZIDogcmlnaHRZKSArIDQ2ICogdGhpcy5hcHBhcmF0dXNTY2FsZTtcbiAgICAgIGNvbnN0IHB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHN4LCB0aGlzLmN4LCBwLnQpO1xuICAgICAgY29uc3QgYXJjTGlmdCA9IE1hdGguc2luKHAudCAqIE1hdGguUEkpICogMjYgKiB0aGlzLmFwcGFyYXR1c1NjYWxlO1xuICAgICAgY29uc3QgcHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3ksIHRoaXMucGl2b3RZLCBwLnQpIC0gYXJjTGlmdDtcbiAgICAgIHAuc3ByaXRlXG4gICAgICAgIC5zZXRQb3NpdGlvbihweCwgcHkpXG4gICAgICAgIC5zZXRTY2FsZSgoMC4yNiArIE1hdGguc2luKHAudCAqIE1hdGguUEkpICogMC4xNCkgKiB0aGlzLmFwcGFyYXR1c1NjYWxlKVxuICAgICAgICAuc2V0QWxwaGEoMC41NSArIE1hdGguc2luKHAudCAqIE1hdGguUEkpICogMC40NSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGludGVybmFsIENoYW1iZXIgT3JiaXRlcnMgKHNtb290aCBoYXJtb25pYyBvcmJpdCB3aGVuIHN0YWJsZSwgZXJyYXRpYyBqaXR0ZXIgd2hlbiBob3QhKVxuICAgIGZvciAoY29uc3Qgb3JiIG9mIHRoaXMuY2hhbWJlck9yYml0ZXJzKSB7XG4gICAgICBjb25zdCB0ZW1wID0gb3JiLnNpZGUgPT09ICdtYXR0ZXInID8gdGhpcy5zaW0ubWF0dGVyVGVtcCA6IHRoaXMuc2ltLmFudGltYXR0ZXJUZW1wO1xuICAgICAgY29uc3QgaG90RmFjdG9yID0gTWF0aC5tYXgoMCwgKHRlbXAgLSA2NSkgLyAzNSk7XG4gICAgICBvcmIuYW5nbGUgKz0gZHQgKiBvcmIuc3BlZWQgKiAoMSArIGhvdEZhY3RvciAqIDMuMik7XG4gICAgICBjb25zdCBiYXNlWCA9IG9yYi5zaWRlID09PSAnbWF0dGVyJyA/IGxlZnRYIDogcmlnaHRYO1xuICAgICAgY29uc3QgYmFzZVkgPSBvcmIuc2lkZSA9PT0gJ21hdHRlcicgPyBsZWZ0WSA6IHJpZ2h0WTtcbiAgICAgIGNvbnN0IGppdHRlclggPSBob3RGYWN0b3IgPiAwLjIgPyAoTWF0aC5zaW4odCAqIDQ4ICsgb3JiLmFuZ2xlICogMykgKiBob3RGYWN0b3IgKiAxMiAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpIDogMDtcbiAgICAgIGNvbnN0IGppdHRlclkgPSBob3RGYWN0b3IgPiAwLjIgPyAoTWF0aC5jb3ModCAqIDUzICsgb3JiLmFuZ2xlICogMikgKiBob3RGYWN0b3IgKiAxNiAqIHRoaXMuYXBwYXJhdHVzU2NhbGUpIDogMDtcbiAgICAgIGNvbnN0IG94ID0gYmFzZVggKyBNYXRoLmNvcyhvcmIuYW5nbGUpICogb3JiLnJhZGl1cyAqIHRoaXMuYXBwYXJhdHVzU2NhbGUgKyBqaXR0ZXJYO1xuICAgICAgY29uc3Qgb3kgPSBiYXNlWSArIE1hdGguc2luKG9yYi5hbmdsZSAqIDEuNSkgKiBvcmIucmFkaXVzICogMS40ICogdGhpcy5hcHBhcmF0dXNTY2FsZSArIGppdHRlclk7XG4gICAgICBvcmIuc3ByaXRlXG4gICAgICAgIC5zZXRQb3NpdGlvbihveCwgb3kpXG4gICAgICAgIC5zZXRTY2FsZSgoMC4yMiArIGhvdEZhY3RvciAqIDAuMTIpICogdGhpcy5hcHBhcmF0dXNTY2FsZSlcbiAgICAgICAgLnNldFRpbnQoaG90RmFjdG9yID4gMC41NSA/IDB4ZmNhNWE1IDogMHhmZmZmZmYpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSByaXNpbmcgZ29sZGVuIHBob3RvbnNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaXNpbmdQaG90b25zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBycCA9IHRoaXMucmlzaW5nUGhvdG9uc1tpXTtcbiAgICAgIHJwLmxpZmUgKz0gZHQ7XG4gICAgICBycC5zcHJpdGUueCArPSBycC52eCAqIGR0O1xuICAgICAgcnAuc3ByaXRlLnkgKz0gcnAudnkgKiBkdDtcbiAgICAgIGNvbnN0IHJhdGlvID0gMSAtIHJwLmxpZmUgLyBycC5tYXhMaWZlO1xuICAgICAgcnAuc3ByaXRlLnNldEFscGhhKE1hdGgubWF4KDAsIHJhdGlvKSk7XG4gICAgICBpZiAocnAubGlmZSA+PSBycC5tYXhMaWZlKSB7XG4gICAgICAgIHJwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucmlzaW5nUGhvdG9ucy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVHdpbmtsZSBvYnNlcnZhdG9yeSBza3kgc3RhcnNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5za3lTdGFycykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjcyICsgTWF0aC5zaW4odCAqIDIuMiArIHMucGhhc2UpICogMC4yODtcbiAgICAgIHMuc3ByaXRlLnNldEFscGhhKHMuaXNCYXJ5b25TdGFyID8gMC44NSAqIHB1bHNlIDogMC40MiAqIHB1bHNlKTtcbiAgICAgIGlmICghcy5pc0JhcnlvblN0YXIpIHtcbiAgICAgICAgcy5zcHJpdGUuc2V0U2NhbGUocy5iYXNlU2NhbGUgKiAoMC45ICsgcHVsc2UgKiAwLjIpKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBFUE9DSFMsIFNBTkRCT1hfRVBPQ0gsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB7IEVwb2NoQ29uZmlnLCBHYW1lU2NyZWVuLCBTaW1FdmVudENhbGxiYWNrcyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgQ29zbW9sb2d5U2ltIHtcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcbiAgcHVibGljIGVwb2NoSW5kZXggPSAwO1xuICBwdWJsaWMgZXBvY2g6IEVwb2NoQ29uZmlnID0gRVBPQ0hTWzBdO1xuXG4gIC8vIENvcmUgcGh5c2ljcyAmIGJhbGFuY2Ugc3RhdGVcbiAgcHVibGljIGJlYW1BbmdsZSA9IDA7IC8vIC0xICh0aWx0ZWQgbGVmdC9tYXR0ZXIgaGVhdnkpIHRvICsxICh0aWx0ZWQgcmlnaHQvYW50aW1hdHRlciBoZWF2eSlcbiAgcHVibGljIGJlYW1Bbmd1bGFyVmVsID0gMDtcbiAgcHVibGljIG1hdHRlclRlbXAgPSA0MjsgLy8gMC4uMTAwICg8NzAgc3RhYmxlLCA3MC4uODUgd2FybSwgPjg1IG92ZXJoZWF0KVxuICBwdWJsaWMgYW50aW1hdHRlclRlbXAgPSA0MDtcbiAgcHVibGljIHN0YWJpbGl0eSA9IDEwMDsgLy8gMC4uMTAwXG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBjb21ibyA9IDA7XG5cbiAgLy8gQ29zbW9sb2d5IHJlYWRvdXRzXG4gIHB1YmxpYyBwaG90b25zQ3JlYXRlZCA9IDA7IC8vIGRpc3BsYXllZCBpbiBtaWxsaW9ucy9iaWxsaW9uc1xuICBwdWJsaWMgYmFyeW9uc1NhdmVkID0gMDtcbiAgcHVibGljIHRvdGFsQmFyeW9uc0FsbEVwb2NocyA9IDA7XG4gIHB1YmxpYyBjcEV0YSA9IDA7IC8vIHRhcmdldCB+Ni4xICh4IDEwXi0xMCwgfjEgcGVyIGJpbGxpb24pXG4gIHB1YmxpYyByYXRpb1Byb2dyZXNzID0gMDsgLy8gMC4uMSBjb252ZXJnZW5jZSB0b3dhcmQgMTBeOSA6IDFcbiAgcHVibGljIGVwb2NoUHJvZ3Jlc3MgPSAwOyAvLyAwLi4xMDBcblxuICAvLyBDb250cm9scyAmIGNvb2xkb3duc1xuICBwdWJsaWMgdHJpbUxlZnQgPSBmYWxzZTtcbiAgcHVibGljIHRyaW1SaWdodCA9IGZhbHNlO1xuICBwdWJsaWMgY29vbGFudENoYXJnZSA9IDE7IC8vIDAuLjFcbiAgcHVibGljIGNwQ2hhcmdlID0gMTsgLy8gMC4uMVxuXG4gIC8vIFR1dG9yaWFsIHRyYWNraW5nIChFcG9jaCAxKVxuICBwdWJsaWMgdHV0b3JpYWxTdGVwID0gMDsgLy8gMDogdHJpbSwgMTogY29vbGFudCwgMjogb2JzZXJ2ZSwgMzogZG9uZVxuICBwcml2YXRlIHRyaW1IZWxkVGltZSA9IDA7XG4gIHByaXZhdGUgY29vbGFudFVzZWRDb3VudCA9IDA7XG5cbiAgLy8gVGltZXJzICYgc3BlY3Ryb2dyYXBoIGhpc3RvcnlcbiAgcHVibGljIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIGFubmloaWxhdGlvbkFjY3VtID0gMDtcbiAgcHJpdmF0ZSB3YXJuaW5nQ29vbGRvd24gPSAwO1xuICBwdWJsaWMgdGhlcm1hbEhpc3Rvcnk6IEFycmF5PHsgbTogbnVtYmVyOyBhOiBudW1iZXIgfT4gPSBbXTtcbiAgcHJpdmF0ZSBoaXN0b3J5QWNjdW0gPSAwO1xuXG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW1FdmVudENhbGxiYWNrcztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFNpbUV2ZW50Q2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5zZWVkSGlzdG9yeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWVkSGlzdG9yeSgpOiB2b2lkIHtcbiAgICB0aGlzLnRoZXJtYWxIaXN0b3J5ID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0ODsgaSsrKSB7XG4gICAgICB0aGlzLnRoZXJtYWxIaXN0b3J5LnB1c2goeyBtOiA0MiwgYTogNDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0RXBvY2goaW5kZXg6IG51bWJlciwga2VlcFNjb3JlID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBpc1NhbmRib3ggPSBpbmRleCA+PSBFUE9DSFMubGVuZ3RoO1xuICAgIHRoaXMuZXBvY2hJbmRleCA9IGlzU2FuZGJveCA/IEVQT0NIUy5sZW5ndGggOiBNYXRoLm1heCgwLCBpbmRleCk7XG4gICAgdGhpcy5lcG9jaCA9IGlzU2FuZGJveCA/IFNBTkRCT1hfRVBPQ0ggOiBFUE9DSFNbdGhpcy5lcG9jaEluZGV4XTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuXG4gICAgaWYgKCFrZWVwU2NvcmUpIHtcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgICAgdGhpcy50b3RhbEJhcnlvbnNBbGxFcG9jaHMgPSAwO1xuICAgIH1cblxuICAgIHRoaXMuYmVhbUFuZ2xlID0gMDtcbiAgICB0aGlzLmJlYW1Bbmd1bGFyVmVsID0gMDtcbiAgICB0aGlzLm1hdHRlclRlbXAgPSA0NDtcbiAgICB0aGlzLmFudGltYXR0ZXJUZW1wID0gNDI7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSAxMDA7XG4gICAgdGhpcy5iYXJ5b25zU2F2ZWQgPSAwO1xuICAgIHRoaXMuZXBvY2hQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5jb29sYW50Q2hhcmdlID0gMTtcbiAgICB0aGlzLmNwQ2hhcmdlID0gMTtcbiAgICB0aGlzLmNvbWJvID0gMDtcbiAgICB0aGlzLmFubmloaWxhdGlvbkFjY3VtID0gMDtcbiAgICB0aGlzLndhcm5pbmdDb29sZG93biA9IDA7XG5cbiAgICBpZiAodGhpcy5lcG9jaEluZGV4ID09PSAwKSB7XG4gICAgICB0aGlzLnBob3RvbnNDcmVhdGVkID0gMDtcbiAgICAgIHRoaXMuY3BFdGEgPSAwO1xuICAgICAgdGhpcy5yYXRpb1Byb2dyZXNzID0gMDtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMudHJpbUhlbGRUaW1lID0gMDtcbiAgICAgIHRoaXMuY29vbGFudFVzZWRDb3VudCA9IDA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoO1xuICAgICAgaWYgKHRoaXMuZXBvY2hJbmRleCA9PT0gMSkge1xuICAgICAgICB0aGlzLmNwRXRhID0gMC44O1xuICAgICAgICB0aGlzLnJhdGlvUHJvZ3Jlc3MgPSAwLjEyO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmVwb2NoSW5kZXggPT09IDIpIHtcbiAgICAgICAgdGhpcy5jcEV0YSA9IDMuMjtcbiAgICAgICAgdGhpcy5yYXRpb1Byb2dyZXNzID0gMC41MjtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5lcG9jaEluZGV4ID09PSAzKSB7XG4gICAgICAgIHRoaXMuY3BFdGEgPSA0Ljk7XG4gICAgICAgIHRoaXMucmF0aW9Qcm9ncmVzcyA9IDAuNzg7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNwRXRhID0gNi4xO1xuICAgICAgICB0aGlzLnJhdGlvUHJvZ3Jlc3MgPSAxLjA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zZWVkSGlzdG9yeSgpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDb29sYW50KHNpZGU6ICdib3RoJyB8ICdtYXR0ZXInIHwgJ2FudGltYXR0ZXInID0gJ2JvdGgnKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5jb29sYW50Q2hhcmdlIDwgMC40NSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgaWYgKHNpZGUgPT09ICdib3RoJykge1xuICAgICAgdGhpcy5tYXR0ZXJUZW1wID0gTWF0aC5tYXgoMjQsIHRoaXMubWF0dGVyVGVtcCAtIDI4KTtcbiAgICAgIHRoaXMuYW50aW1hdHRlclRlbXAgPSBNYXRoLm1heCgyNCwgdGhpcy5hbnRpbWF0dGVyVGVtcCAtIDI4KTtcbiAgICAgIHRoaXMuY29vbGFudENoYXJnZSA9IE1hdGgubWF4KDAsIHRoaXMuY29vbGFudENoYXJnZSAtIDAuNzIpO1xuICAgIH0gZWxzZSBpZiAoc2lkZSA9PT0gJ21hdHRlcicpIHtcbiAgICAgIHRoaXMubWF0dGVyVGVtcCA9IE1hdGgubWF4KDIwLCB0aGlzLm1hdHRlclRlbXAgLSAzNik7XG4gICAgICB0aGlzLmNvb2xhbnRDaGFyZ2UgPSBNYXRoLm1heCgwLCB0aGlzLmNvb2xhbnRDaGFyZ2UgLSAwLjQ4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hbnRpbWF0dGVyVGVtcCA9IE1hdGgubWF4KDIwLCB0aGlzLmFudGltYXR0ZXJUZW1wIC0gMzYpO1xuICAgICAgdGhpcy5jb29sYW50Q2hhcmdlID0gTWF0aC5tYXgoMCwgdGhpcy5jb29sYW50Q2hhcmdlIC0gMC40OCk7XG4gICAgfVxuXG4gICAgdGhpcy5zdGFiaWxpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhYmlsaXR5ICsgNCk7XG4gICAgdGhpcy5jb29sYW50VXNlZENvdW50ICs9IDE7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Db29sYW50KHNpZGUpO1xuXG4gICAgaWYgKHRoaXMuZXBvY2hJbmRleCA9PT0gMCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25UdXRvcmlhbEFkdmFuY2UoMik7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDcEluamVjdCgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghdGhpcy5lcG9jaC5jcFVubG9ja2VkKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNwSW5qZWN0KGZhbHNlLCAnVW5sb2NrcyBpbiBFcG9jaCAyIChTYWtoYXJvdiBTcGFyayknKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY3BDaGFyZ2UgPCAwLjk1KSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3QgYmFsYW5jZWQgPSBNYXRoLmFicyh0aGlzLmJlYW1BbmdsZSkgPD0gMC40MjtcbiAgICBjb25zdCBtYXhUZW1wID0gTWF0aC5tYXgodGhpcy5tYXR0ZXJUZW1wLCB0aGlzLmFudGltYXR0ZXJUZW1wKTtcbiAgICBjb25zdCBjb29sRW5vdWdoID0gbWF4VGVtcCA8IDg1O1xuXG4gICAgaWYgKCFiYWxhbmNlZCkge1xuICAgICAgdGhpcy5jcENoYXJnZSA9IDAuNTU7XG4gICAgICB0aGlzLmNvbWJvID0gMDtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ3BJbmplY3QoZmFsc2UsICdMZXZlbCB0aGUgQmFsYW5jZSBTY2FsZSBiZWZvcmUgaW5qZWN0aW5nIENQIScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGlmICghY29vbEVub3VnaCkge1xuICAgICAgdGhpcy5jcENoYXJnZSA9IDAuNTU7XG4gICAgICB0aGlzLmNvbWJvID0gMDtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ3BJbmplY3QoZmFsc2UsICdDaGFtYmVyIG92ZXJoZWF0aW5nISBGaXJlIENvb2xhbnQgZmlyc3QhJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gU3VjY2Vzc2Z1bCBTYWtoYXJvdiBDUC1WaW9sYXRpb24gcHVsc2UhXG4gICAgdGhpcy5jcENoYXJnZSA9IDA7XG4gICAgY29uc3QgaXNQZXJmZWN0ID0gTWF0aC5hYnModGhpcy5iZWFtQW5nbGUpIDw9IDAuMjIgJiYgbWF4VGVtcCA8IDcwO1xuICAgIGNvbnN0IHF1YWxpdHk6ICdwZXJmZWN0JyB8ICdnb29kJyA9IGlzUGVyZmVjdCA/ICdwZXJmZWN0JyA6ICdnb29kJztcblxuICAgIHRoaXMuYmFyeW9uc1NhdmVkICs9IDE7XG4gICAgdGhpcy50b3RhbEJhcnlvbnNBbGxFcG9jaHMgKz0gMTtcbiAgICB0aGlzLmNvbWJvICs9IDE7XG4gICAgY29uc3QgcHRzID0gKGlzUGVyZmVjdCA/IDI1MCA6IDE2MCkgKyBNYXRoLm1pbigxNTAsIHRoaXMuY29tYm8gKiAyNSk7XG4gICAgdGhpcy5zY29yZSArPSBwdHM7XG5cbiAgICAvLyBTbGlnaHQgaGVhdCBraWNrIGZyb20gaGlnaC1lbmVyZ3kgZGVjYXkgcHVsc2VcbiAgICB0aGlzLm1hdHRlclRlbXAgPSBNYXRoLm1pbigxMDAsIHRoaXMubWF0dGVyVGVtcCArIDgpO1xuICAgIHRoaXMuYW50aW1hdHRlclRlbXAgPSBNYXRoLm1pbigxMDAsIHRoaXMuYW50aW1hdHRlclRlbXAgKyA2KTtcbiAgICAvLyBUaW55IG1hdHRlci1mYXZvcmluZyBudWRnZSBvbiB0aGUgc2NhbGVcbiAgICB0aGlzLmJlYW1Bbmd1bGFyVmVsIC09IDAuMTQ7XG5cbiAgICAvLyBDb252ZXJnZSBldGEgdG93YXJkIDYuMSB4IDEwXi0xMCAoMTBeOSA6IDEgcGhvdG9uLXRvLWJhcnlvbiByYXRpbylcbiAgICBjb25zdCB0YXJnZXRFdGEgPSA2LjE7XG4gICAgdGhpcy5jcEV0YSA9IE1hdGgubWluKHRhcmdldEV0YSwgdGhpcy5jcEV0YSArIChpc1BlcmZlY3QgPyAwLjY1IDogMC40NSkpO1xuICAgIHRoaXMucmF0aW9Qcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMuY3BFdGEgLyB0YXJnZXRFdGEpO1xuXG4gICAgaWYgKCF0aGlzLmVwb2NoLmlzU2FuZGJveCkge1xuICAgICAgY29uc3QgcHJvZ3Jlc3NQZXJCYXJ5b24gPSAxMDAgLyBNYXRoLm1heCgxLCB0aGlzLmVwb2NoLnRhcmdldEJhcnlvbnMpO1xuICAgICAgdGhpcy5lcG9jaFByb2dyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLmVwb2NoUHJvZ3Jlc3MgKyBwcm9ncmVzc1BlckJhcnlvbiAqIChpc1BlcmZlY3QgPyAxLjA4IDogMC45MikpO1xuICAgIH1cblxuICAgIHRoaXMuY2FsbGJhY2tzLm9uQ3BJbmplY3QodHJ1ZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25CYXJ5b25Cb3JuKDEsIHF1YWxpdHkpO1xuXG4gICAgaWYgKCF0aGlzLmVwb2NoLmlzU2FuZGJveCAmJiB0aGlzLmVwb2NoUHJvZ3Jlc3MgPj0gMTAwKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlRXBvY2goKTtcbiAgICB9XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlRXBvY2goKTogdm9pZCB7XG4gICAgdGhpcy5lcG9jaFByb2dyZXNzID0gMTAwO1xuICAgIHRoaXMuc2NvcmUgKz0gNTAwO1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkVwb2NoQ29tcGxldGUodGhpcy5lcG9jaCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnNpbVRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gRGVtbyBhbmltYXRpb24gb24gdGl0bGUgc2NyZWVuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmJlYW1BbmdsZSA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDAuOSkgKiAwLjE0O1xuICAgICAgdGhpcy5tYXR0ZXJUZW1wID0gNDUgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxLjEpICogODtcbiAgICAgIHRoaXMuYW50aW1hdHRlclRlbXAgPSA0NSArIE1hdGguY29zKHRoaXMuc2ltVGltZSAqIDEuMCkgKiA4O1xuICAgICAgdGhpcy5hbm5paGlsYXRpb25BY2N1bSArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5hbm5paGlsYXRpb25BY2N1bSA+PSAwLjQyKSB7XG4gICAgICAgIHRoaXMuYW5uaWhpbGF0aW9uQWNjdW0gPSAwO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkFubmloaWxhdGlvbigwLjcpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMS4gUmVjaGFyZ2UgQ29vbGFudCAmIENQLVZpb2xhdGlvbiBJbmplY3RvclxuICAgIHRoaXMuY29vbGFudENoYXJnZSA9IE1hdGgubWluKDEsIHRoaXMuY29vbGFudENoYXJnZSArIGNsYW1wZWREdCAqIDAuNTgpO1xuICAgIHRoaXMuY3BDaGFyZ2UgPSBNYXRoLm1pbigxLCB0aGlzLmNwQ2hhcmdlICsgY2xhbXBlZER0ICogMC41Nik7XG5cbiAgICAvLyAyLiBDb3NtaWMgcGxhc21hIHR1cmJ1bGVuY2UgdG9ycXVlICsgcGxheWVyIHRyaW0gY29udHJvbFxuICAgIGNvbnN0IHR1cmIgPSB0aGlzLmVwb2NoLnR1cmJ1bGVuY2VTdHJlbmd0aDtcbiAgICBjb25zdCBjb3NtaWNEcmlmdCA9XG4gICAgICAoTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMC44NSkgKiAwLjY1ICtcbiAgICAgICAgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMS45NSArIDEuNCkgKiAwLjQyICtcbiAgICAgICAgTWF0aC5jb3ModGhpcy5zaW1UaW1lICogMC40MikgKiAwLjM1KSAqXG4gICAgICB0dXJiO1xuXG4gICAgbGV0IHBsYXllclRvcnF1ZSA9IDA7XG4gICAgaWYgKHRoaXMudHJpbUxlZnQpIHBsYXllclRvcnF1ZSAtPSAyLjQ1O1xuICAgIGlmICh0aGlzLnRyaW1SaWdodCkgcGxheWVyVG9ycXVlICs9IDIuNDU7XG5cbiAgICBpZiAodGhpcy50cmltTGVmdCB8fCB0aGlzLnRyaW1SaWdodCkge1xuICAgICAgdGhpcy50cmltSGVsZFRpbWUgKz0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMuZXBvY2hJbmRleCA9PT0gMCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiB0aGlzLnRyaW1IZWxkVGltZSA+PSAwLjM1KSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgICAgLy8gR2VudGx5IG51ZGdlIHRlbXBlcmF0dXJlIHVwd2FyZCBzbyBwbGF5ZXIgaW1tZWRpYXRlbHkgZ2V0cyB0byB0ZXN0IENvb2xhbnQhXG4gICAgICAgIHRoaXMubWF0dGVyVGVtcCA9IE1hdGgubWF4KHRoaXMubWF0dGVyVGVtcCwgNzMpO1xuICAgICAgICB0aGlzLmFudGltYXR0ZXJUZW1wID0gTWF0aC5tYXgodGhpcy5hbnRpbWF0dGVyVGVtcCwgNzEpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblR1dG9yaWFsQWR2YW5jZSgxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBNaWxkIHNlbGYtY2VudGVyaW5nIHNwcmluZyArIGRhbXBpbmcgc28gZnVsY3J1bSBmZWVscyBwaHlzaWNhbCBhbmQgdGFjdGlsZVxuICAgIGNvbnN0IHNwcmluZyA9IC10aGlzLmJlYW1BbmdsZSAqIDAuOTtcbiAgICBjb25zdCBhY2NlbCA9IGNvc21pY0RyaWZ0ICsgcGxheWVyVG9ycXVlICsgc3ByaW5nO1xuICAgIHRoaXMuYmVhbUFuZ3VsYXJWZWwgKz0gYWNjZWwgKiBjbGFtcGVkRHQ7XG4gICAgdGhpcy5iZWFtQW5ndWxhclZlbCAqPSBNYXRoLmV4cCgtMy4xICogY2xhbXBlZER0KTtcbiAgICB0aGlzLmJlYW1BbmdsZSA9IE1hdGgubWF4KC0xLCBNYXRoLm1pbigxLCB0aGlzLmJlYW1BbmdsZSArIHRoaXMuYmVhbUFuZ3VsYXJWZWwgKiBjbGFtcGVkRHQpKTtcblxuICAgIC8vIDMuIEFubmloaWxhdGlvbiByYXRlICYgcGhvdG9uIGJ1cnN0c1xuICAgIGNvbnN0IGJhbGFuY2VRdWFsaXR5ID0gTWF0aC5tYXgoMCwgMSAtIE1hdGguYWJzKHRoaXMuYmVhbUFuZ2xlKSAvIDAuNTUpO1xuICAgIGNvbnN0IGFubmloSW50ZXJ2YWwgPSAwLjI0ICsgKDEgLSBiYWxhbmNlUXVhbGl0eSkgKiAwLjQ1O1xuICAgIHRoaXMuYW5uaWhpbGF0aW9uQWNjdW0gKz0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLmFubmloaWxhdGlvbkFjY3VtID49IGFubmloSW50ZXJ2YWwpIHtcbiAgICAgIHRoaXMuYW5uaWhpbGF0aW9uQWNjdW0gPSAwO1xuICAgICAgY29uc3QgaW50ZW5zaXR5ID0gMC40NSArIGJhbGFuY2VRdWFsaXR5ICogMC41NTtcbiAgICAgIHRoaXMucGhvdG9uc0NyZWF0ZWQgKz0gTWF0aC5yb3VuZCgxMjAgKyBiYWxhbmNlUXVhbGl0eSAqIDI0MCk7XG4gICAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQoNSArIGJhbGFuY2VRdWFsaXR5ICogMTApO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Bbm5paGlsYXRpb24oaW50ZW5zaXR5KTtcbiAgICB9XG5cbiAgICAvLyA0LiBDaGFtYmVyIFRoZXJtYWwgRHluYW1pY3NcbiAgICBjb25zdCBiYXNlSGVhdCA9IHRoaXMuZXBvY2guaGVhdFJhdGUgKiAoMC41NSArIGJhbGFuY2VRdWFsaXR5ICogMC41NSk7XG4gICAgY29uc3QgbGVmdEJpYXMgPSB0aGlzLmJlYW1BbmdsZSA8IDAgPyAxICsgTWF0aC5hYnModGhpcy5iZWFtQW5nbGUpICogMC43IDogMC44NTtcbiAgICBjb25zdCByaWdodEJpYXMgPSB0aGlzLmJlYW1BbmdsZSA+IDAgPyAxICsgTWF0aC5hYnModGhpcy5iZWFtQW5nbGUpICogMC43IDogMC44NTtcblxuICAgIC8vIE5hdHVyYWwgZ2VudGxlIHJhZGlhdGl2ZSBjb29saW5nIHRvd2FyZCBhbWJpZW50IDMyXG4gICAgY29uc3QgbUNvb2wgPSAodGhpcy5tYXR0ZXJUZW1wIC0gMzIpICogMC4xNDtcbiAgICBjb25zdCBhQ29vbCA9ICh0aGlzLmFudGltYXR0ZXJUZW1wIC0gMzIpICogMC4xNDtcblxuICAgIHRoaXMubWF0dGVyVGVtcCA9IE1hdGgubWF4KDIwLCBNYXRoLm1pbigxMDAsIHRoaXMubWF0dGVyVGVtcCArIChiYXNlSGVhdCAqIGxlZnRCaWFzIC0gbUNvb2wpICogY2xhbXBlZER0KSk7XG4gICAgdGhpcy5hbnRpbWF0dGVyVGVtcCA9IE1hdGgubWF4KDIwLCBNYXRoLm1pbigxMDAsIHRoaXMuYW50aW1hdHRlclRlbXAgKyAoYmFzZUhlYXQgKiByaWdodEJpYXMgLSBhQ29vbCkgKiBjbGFtcGVkRHQpKTtcblxuICAgIC8vIDUuIFRoZXJtYWwgd2FybmluZ3MgJiBDb250YWlubWVudCBTdGFiaWxpdHlcbiAgICB0aGlzLndhcm5pbmdDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMud2FybmluZ0Nvb2xkb3duIC0gY2xhbXBlZER0KTtcbiAgICBjb25zdCBtT3ZlcmhlYXQgPSB0aGlzLm1hdHRlclRlbXAgPj0gODU7XG4gICAgY29uc3QgYU92ZXJoZWF0ID0gdGhpcy5hbnRpbWF0dGVyVGVtcCA+PSA4NTtcbiAgICBjb25zdCBleHRyZW1lVGlsdCA9IE1hdGguYWJzKHRoaXMuYmVhbUFuZ2xlKSA+PSAwLjc4O1xuXG4gICAgbGV0IHN0YWJpbGl0eURlbHRhID0gMDtcbiAgICBpZiAobU92ZXJoZWF0KSBzdGFiaWxpdHlEZWx0YSAtPSA4LjU7XG4gICAgaWYgKGFPdmVyaGVhdCkgc3RhYmlsaXR5RGVsdGEgLT0gOC41O1xuICAgIGlmIChleHRyZW1lVGlsdCkgc3RhYmlsaXR5RGVsdGEgLT0gNy41O1xuXG4gICAgaWYgKCFtT3ZlcmhlYXQgJiYgIWFPdmVyaGVhdCAmJiAhZXh0cmVtZVRpbHQgJiYgYmFsYW5jZVF1YWxpdHkgPiAwLjQpIHtcbiAgICAgIHN0YWJpbGl0eURlbHRhICs9IDQuMjsgLy8gU3RlYWR5IHJlY292ZXJ5IHdoZW4gd2VsbC1tYW5hZ2VkXG4gICAgfVxuXG4gICAgdGhpcy5zdGFiaWxpdHkgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMuc3RhYmlsaXR5ICsgc3RhYmlsaXR5RGVsdGEgKiBjbGFtcGVkRHQpKTtcblxuICAgIGlmICgobU92ZXJoZWF0IHx8IGFPdmVyaGVhdCkgJiYgdGhpcy53YXJuaW5nQ29vbGRvd24gPD0gMCkge1xuICAgICAgdGhpcy53YXJuaW5nQ29vbGRvd24gPSAyLjY7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRoZXJtYWxXYXJuaW5nKHRoaXMubWF0dGVyVGVtcCA+PSB0aGlzLmFudGltYXR0ZXJUZW1wID8gJ21hdHRlcicgOiAnYW50aW1hdHRlcicpO1xuICAgIH1cblxuICAgIC8vIEVwb2NoIDEgKFR1dG9yaWFsIC8gQW5uaWhpbGF0aW9uIE9ic2VydmF0aW9uKSBhZHZhbmNlcyBzbW9vdGhseSB3aGVuIGJhbGFuY2VkICYgc3RhYmxlXG4gICAgaWYgKHRoaXMuZXBvY2hJbmRleCA9PT0gMCAmJiAhdGhpcy5lcG9jaC5pc1NhbmRib3gpIHtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+PSAyICYmIGJhbGFuY2VRdWFsaXR5ID4gMC4zNSAmJiAhbU92ZXJoZWF0ICYmICFhT3ZlcmhlYXQpIHtcbiAgICAgICAgdGhpcy5lcG9jaFByb2dyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLmVwb2NoUHJvZ3Jlc3MgKyBjbGFtcGVkRHQgKiAxMy41KTtcbiAgICAgICAgaWYgKHRoaXMuZXBvY2hQcm9ncmVzcyA+PSAxMDApIHtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZUVwb2NoKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZWNvcmQgdGhlcm1hbCBzcGVjdHJvZ3JhcGggc2FtcGxlcyBhdCB+MTIgSHpcbiAgICB0aGlzLmhpc3RvcnlBY2N1bSArPSBjbGFtcGVkRHQ7XG4gICAgaWYgKHRoaXMuaGlzdG9yeUFjY3VtID49IDAuMDg1KSB7XG4gICAgICB0aGlzLmhpc3RvcnlBY2N1bSA9IDA7XG4gICAgICB0aGlzLnRoZXJtYWxIaXN0b3J5LnB1c2goeyBtOiB0aGlzLm1hdHRlclRlbXAsIGE6IHRoaXMuYW50aW1hdHRlclRlbXAgfSk7XG4gICAgICBpZiAodGhpcy50aGVybWFsSGlzdG9yeS5sZW5ndGggPiA0OCkge1xuICAgICAgICB0aGlzLnRoZXJtYWxIaXN0b3J5LnNoaWZ0KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRmFpbHVyZSBjb25kaXRpb246IFRoZXJtYWwgUXVlbmNoIChza2lwIGluIFNhbmRib3ggbW9kZSlcbiAgICBpZiAoIXRoaXMuZXBvY2guaXNTYW5kYm94ICYmIHRoaXMuc3RhYmlsaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIGNvbnN0IHJlYXNvbiA9XG4gICAgICAgIG1PdmVyaGVhdCB8fCBhT3ZlcmhlYXRcbiAgICAgICAgICA/ICdDb250YWlubWVudCBsb3N0IGR1ZSB0byBjaGFtYmVyIG92ZXJoZWF0aW5nISBVc2UgQ3J5by1Db29sYW50IHdoZW4gdGVtcGVyYXR1cmVzIGVudGVyIHRoZSBhbWJlci9yZWQgem9uZS4nXG4gICAgICAgICAgOiAnQmFsYW5jZSBmdWxjcnVtIHRpcHBlZCBwYXN0IG1hZ25ldGljIGNvbnRhaW5tZW50IGxpbWl0cyEgS2VlcCBNYXR0ZXIgYW5kIEFudGltYXR0ZXIgc3RyZWFtcyB0cmltbWVkLic7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkdhbWVPdmVyKHJlYXNvbik7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldEZvcm1hdHRlZFJhdGlvKCk6IHN0cmluZyB7XG4gICAgaWYgKHRoaXMuYmFyeW9uc1NhdmVkID09PSAwICYmIHRoaXMuZXBvY2hJbmRleCA9PT0gMCkge1xuICAgICAgcmV0dXJuICdcdTIyMUUgOiAxIChQdXJlIExpZ2h0KSc7XG4gICAgfVxuICAgIGlmICh0aGlzLnJhdGlvUHJvZ3Jlc3MgPj0gMC45Nikge1xuICAgICAgcmV0dXJuICcxMFx1MjA3OSA6IDEgKExPQ0tFRCEpJztcbiAgICB9XG4gICAgY29uc3QgYXBwcm94QmlsbGlvbnMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKDEgLyBNYXRoLm1heCgwLjA4LCB0aGlzLnJhdGlvUHJvZ3Jlc3MpKSk7XG4gICAgcmV0dXJuIGAke2FwcHJveEJpbGxpb25zfVx1MDBENzEwXHUyMDc5IDogMWA7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBFUE9DSFMsIEVYUExBTkFUSU9OUywgR0xPU1NBUllfRU5UUklFUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuLi9jb250ZW50JztcbmltcG9ydCB7IENvc21vbG9neVNpbSB9IGZyb20gJy4uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgRXBvY2hDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQWN0aW9ucyB7XG4gIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvbk5leHRFcG9jaDogKCkgPT4gdm9pZDtcbiAgb25SZXRyeUVwb2NoOiAoKSA9PiB2b2lkO1xuICBvblN0YXJ0U2FuZGJveDogKCkgPT4gdm9pZDtcbiAgb25UcmlnZ2VyQ3A6ICgpID0+IHZvaWQ7XG4gIG9uVHJpZ2dlckNvb2xhbnQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgb25VaUNsaWNrOiAoKSA9PiB2b2lkO1xuICBvblNraXBCcmllZmluZ3NDaGFuZ2U6IChza2lwOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2ltOiBDb3Ntb2xvZ3lTaW07XG4gIHByaXZhdGUgYWN0aW9uczogSHVkQWN0aW9ucztcbiAgcHJpdmF0ZSBza2lwQnJpZWZpbmdzID0gZmFsc2U7XG4gIHByaXZhdGUgaXNUb3VjaCA9IGZhbHNlO1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGN1cnJlbnRFeHBsYW5hdGlvbklkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZXN1bHRNb2RlOiAnZXBvY2gnIHwgJ3ZpY3RvcnknIHwgJ2dhbWVvdmVyJyA9ICdlcG9jaCc7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBodWRNaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1pZCcpITtcbiAgcHJpdmF0ZSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1iYW5uZXInKSE7XG4gIHByaXZhdGUgZXhwbGFuYXRpb25Nb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHBsYW5hdGlvbi1tb2RhbCcpITtcbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIHJlc3VsdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSB0b2FzdEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSBzcGVjdHJvQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWN0cm9ncmFwaC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBzcGVjdHJvQ3R4ID0gdGhpcy5zcGVjdHJvQ2FudmFzLmdldENvbnRleHQoJzJkJyk7XG5cbiAgY29uc3RydWN0b3Ioc2ltOiBDb3Ntb2xvZ3lTaW0sIGFjdGlvbnM6IEh1ZEFjdGlvbnMsIGluaXRpYWxTa2lwQnJpZWZpbmdzID0gZmFsc2UpIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmFjdGlvbnMgPSBhY3Rpb25zO1xuICAgIHRoaXMuc2tpcEJyaWVmaW5ncyA9IGluaXRpYWxTa2lwQnJpZWZpbmdzO1xuICAgIHRoaXMuaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYXBwbHlEZXZpY2VDb3B5KCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5RGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBzdWJMZWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1Yi10cmltLWxlZnQnKTtcbiAgICBjb25zdCBzdWJSaWdodCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWItdHJpbS1yaWdodCcpO1xuICAgIGNvbnN0IHN1YkNvb2wgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ViLWNvb2xhbnQnKTtcbiAgICBjb25zdCBzdWJDcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWItY3AnKTtcblxuICAgIGlmICh0aGlzLmlzVG91Y2gpIHtcbiAgICAgIGlmIChzdWJMZWZ0KSBzdWJMZWZ0LnRleHRDb250ZW50ID0gJ0hvbGQgdG8gVHJpbSc7XG4gICAgICBpZiAoc3ViUmlnaHQpIHN1YlJpZ2h0LnRleHRDb250ZW50ID0gJ0hvbGQgdG8gVHJpbSc7XG4gICAgICBpZiAoc3ViQ29vbCkgc3ViQ29vbC50ZXh0Q29udGVudCA9ICdUYXAgb3IgVGFwIENoYW1iZXInO1xuICAgICAgaWYgKHN1YkNwKSBzdWJDcC50ZXh0Q29udGVudCA9ICdUYXAgXHUwMEI3ICsxMFx1MjA3Qlx1MjA3OSBCaWFzJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0Jyk7XG4gICAgaWYgKCFsaXN0KSByZXR1cm47XG4gICAgbGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIEdMT1NTQVJZX0VOVFJJRVMpIHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+XG4gICAgICAgICAgPHNwYW4+JHtlbnRyeS50ZXJtfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LWJhZGdlXCI+JHtlbnRyeS5iYWRnZX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7ZW50cnkuZGVmaW5pdGlvbn08L3A+XG4gICAgICBgO1xuICAgICAgbGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKTtcbiAgICBidG5TdGFydD8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5zaG93RXhwbGFuYXRpb24odGhpcy5zaW0uZXBvY2guZXhwbGFuYXRpb25JZCwgdHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJyk7XG4gICAgYnRuTXV0ZT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYWN0aW9ucy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIGlmIChidG5NdXRlKSBidG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWV4cC1jb250aW51ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VFeHBsYW5hdGlvbigpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1leHAtc2tpcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2tpcEJyaWVmaW5ncyA9IHRydWU7XG4gICAgICB0aGlzLmFjdGlvbnMub25Ta2lwQnJpZWZpbmdzQ2hhbmdlKHRydWUpO1xuICAgICAgdGhpcy5jbG9zZUV4cGxhbmF0aW9uKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcy1wcmltYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgICBpZiAodGhpcy5yZXN1bHRNb2RlID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblJldHJ5RXBvY2goKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5yZXN1bHRNb2RlID09PSAndmljdG9yeScpIHtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhcnRHYW1lKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFjdGlvbnMub25OZXh0RXBvY2goKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzLXNlY29uZGFyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1vZGFsT3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhcnRTYW5kYm94KCk7XG4gICAgfSk7XG5cbiAgICAvLyBUYWN0aWxlIGNvbnNvbGUgYnV0dG9ucyAocG9pbnRlcmRvd24vdXAgZm9yIGhvbGRhYmxlIHRyaW1zKVxuICAgIGNvbnN0IGJpbmRIb2xkID0gKGVsOiBIVE1MRWxlbWVudCB8IG51bGwsIG9uRG93bjogKCkgPT4gdm9pZCwgb25VcDogKCkgPT4gdm9pZCkgPT4ge1xuICAgICAgaWYgKCFlbCkgcmV0dXJuO1xuICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGVsLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgICBvbkRvd24oKTtcbiAgICAgIH0pO1xuICAgICAgY29uc3QgcmVsZWFzZSA9ICgpID0+IHtcbiAgICAgICAgZWwuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgICAgIG9uVXAoKTtcbiAgICAgIH07XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCByZWxlYXNlKTtcbiAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsIHJlbGVhc2UpO1xuICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHJlbGVhc2UpO1xuICAgIH07XG5cbiAgICBiaW5kSG9sZChcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHJpbS1sZWZ0JyksXG4gICAgICAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltLnRyaW1MZWZ0ID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltLnRyaW1MZWZ0ID0gZmFsc2U7XG4gICAgICB9XG4gICAgKTtcblxuICAgIGJpbmRIb2xkKFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10cmltLXJpZ2h0JyksXG4gICAgICAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltLnRyaW1SaWdodCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgKCkgPT4ge1xuICAgICAgICB0aGlzLnNpbS50cmltUmlnaHQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICApO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb29sYW50Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblRyaWdnZXJDb29sYW50KCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNwLWluamVjdCcpPy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25UcmlnZ2VyQ3AoKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUucmVwZWF0KSByZXR1cm47XG4gICAgICBpZiAoZS5jb2RlID09PSAnRXNjYXBlJykge1xuICAgICAgICBpZiAoIXRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgdGhpcy5jbG9zZUdsb3NzYXJ5KCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmICghdGhpcy5leHBsYW5hdGlvbk1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICB0aGlzLmNsb3NlRXhwbGFuYXRpb24oKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFjdGlvbnMub25TdGFydEdhbWUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXRoaXMuZXhwbGFuYXRpb25Nb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY2xvc2VFeHBsYW5hdGlvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBlLmNvZGUgPT09ICdLZXlBJykge1xuICAgICAgICB0aGlzLnNpbS50cmltTGVmdCA9IHRydWU7XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHJpbS1sZWZ0Jyk/LmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICB0aGlzLnNpbS50cmltUmlnaHQgPSB0cnVlO1xuICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRyaW0tcmlnaHQnKT8uY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleUMnIHx8IGUuY29kZSA9PT0gJ0tleVcnIHx8IGUuY29kZSA9PT0gJ0Fycm93VXAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uVHJpZ2dlckNvb2xhbnQoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uVHJpZ2dlckNwKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCAoZSkgPT4ge1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5jb2RlID09PSAnS2V5QScpIHtcbiAgICAgICAgdGhpcy5zaW0udHJpbUxlZnQgPSBmYWxzZTtcbiAgICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10cmltLWxlZnQnKT8uY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUuY29kZSA9PT0gJ0tleUQnKSB7XG4gICAgICAgIHRoaXMuc2ltLnRyaW1SaWdodCA9IGZhbHNlO1xuICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRyaW0tcmlnaHQnKT8uY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3luY1NjcmVlblZpc2liaWxpdHkoKTogdm9pZCB7XG4gICAgY29uc3QgaXNUaXRsZSA9IHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG4gICAgdGhpcy5odWRNaWQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0V4cGxhbmF0aW9uKGlkOiBzdHJpbmcsIGZvcmNlID0gZmFsc2UpOiB2b2lkIHtcbiAgICBpZiAoIWZvcmNlICYmIHRoaXMuc2tpcEJyaWVmaW5ncykgcmV0dXJuO1xuICAgIGNvbnN0IGNhcmQgPSBFWFBMQU5BVElPTlNbaWRdO1xuICAgIGlmICghY2FyZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5jdXJyZW50RXhwbGFuYXRpb25JZCA9IGlkO1xuICAgIHRoaXMuc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuXG4gICAgY29uc3QgdGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V4cC10YWcnKTtcbiAgICBjb25zdCB0aXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHAtdGl0bGUnKTtcbiAgICBjb25zdCBib2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V4cC1ib2R5Jyk7XG4gICAgY29uc3QgY2FsbG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHAtY2FsbG91dCcpO1xuICAgIGlmICh0YWcpIHRhZy50ZXh0Q29udGVudCA9IGNhcmQudGFnO1xuICAgIGlmICh0aXRsZSkgdGl0bGUudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIGlmIChib2R5KSBib2R5LnRleHRDb250ZW50ID0gY2FyZC5ib2R5O1xuICAgIGlmIChjYWxsb3V0KSBjYWxsb3V0LnRleHRDb250ZW50ID0gY2FyZC5jYWxsb3V0O1xuXG4gICAgdGhpcy5leHBsYW5hdGlvbk1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlRXhwbGFuYXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5leHBsYW5hdGlvbk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5jdXJyZW50RXhwbGFuYXRpb25JZCA9IG51bGw7XG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgb3Blbkdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgfVxuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAoIXRoaXMuY3VycmVudEV4cGxhbmF0aW9uSWQgJiYgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICB0aGlzLm1vZGFsT3BlbiA9IGZhbHNlO1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93RXBvY2hSZXN1bHQoZXBvY2g6IEVwb2NoQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3QgaXNGaW5hbCA9IGVwb2NoLmluZGV4ID49IEVQT0NIUy5sZW5ndGggLSAxO1xuICAgIHRoaXMucmVzdWx0TW9kZSA9IGlzRmluYWwgPyAndmljdG9yeScgOiAnZXBvY2gnO1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcblxuICAgIGNvbnN0IHRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtdGFnJyk7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXRpdGxlJyk7XG4gICAgY29uc3QgYm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtYm9keScpO1xuICAgIGNvbnN0IHJhdGlvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1yYXRpbycpO1xuICAgIGNvbnN0IGJhcnlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWJhcnlvbnMnKTtcbiAgICBjb25zdCBzY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtc2NvcmUnKTtcbiAgICBjb25zdCBidG5QcmltYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXMtcHJpbWFyeScpO1xuICAgIGNvbnN0IGJ0blNlY29uZGFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzLXNlY29uZGFyeScpO1xuXG4gICAgaWYgKHRhZykgdGFnLnRleHRDb250ZW50ID0gaXNGaW5hbCA/ICdDT1NNSUMgREFXTiBcdTAwQjcgVU5JVkVSU0UgRk9SR0VEIScgOiBgJHtlcG9jaC5jb2RlfSBDT01QTEVURWA7XG4gICAgaWYgKHRpdGxlKSB0aXRsZS50ZXh0Q29udGVudCA9IGlzRmluYWwgPyAnTWF0dGVyIFN1cnZpdmVkIEFubmloaWxhdGlvbiEnIDogYCR7ZXBvY2gubmFtZX0gQ29tcGxldGVgO1xuICAgIGlmIChib2R5KSBib2R5LnRleHRDb250ZW50ID0gZXBvY2gudmljdG9yeVN1bW1hcnk7XG4gICAgaWYgKHJhdGlvKSByYXRpby50ZXh0Q29udGVudCA9IHRoaXMuc2ltLmdldEZvcm1hdHRlZFJhdGlvKCk7XG4gICAgaWYgKGJhcnlvbnMpIGJhcnlvbnMudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNpbS50b3RhbEJhcnlvbnNBbGxFcG9jaHN9YDtcbiAgICBpZiAoc2NvcmUpIHNjb3JlLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0uc2NvcmV9YDtcbiAgICBpZiAoYnRuUHJpbWFyeSkgYnRuUHJpbWFyeS50ZXh0Q29udGVudCA9IGlzRmluYWwgPyAnUExBWSBBR0FJTicgOiAnTkVYVCBFUE9DSCc7XG4gICAgaWYgKGJ0blNlY29uZGFyeSkgYnRuU2Vjb25kYXJ5LnRleHRDb250ZW50ID0gJ1NBTkRCT1ggTEFCJztcblxuICAgIHRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVPdmVyKHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5yZXN1bHRNb2RlID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG5cbiAgICBjb25zdCB0YWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXRhZycpO1xuICAgIGNvbnN0IHRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy10aXRsZScpO1xuICAgIGNvbnN0IGJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWJvZHknKTtcbiAgICBjb25zdCByYXRpbyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtcmF0aW8nKTtcbiAgICBjb25zdCBiYXJ5b25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1iYXJ5b25zJyk7XG4gICAgY29uc3Qgc2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXNjb3JlJyk7XG4gICAgY29uc3QgYnRuUHJpbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzLXByaW1hcnknKTtcbiAgICBjb25zdCBidG5TZWNvbmRhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcy1zZWNvbmRhcnknKTtcblxuICAgIGlmICh0YWcpIHRhZy50ZXh0Q29udGVudCA9ICdDT05UQUlOTUVOVCBRVUVOQ0gnO1xuICAgIGlmICh0aXRsZSkgdGl0bGUudGV4dENvbnRlbnQgPSAnQ2hhbWJlciBTdGFiaWxpdHkgTG9zdCc7XG4gICAgaWYgKGJvZHkpIGJvZHkudGV4dENvbnRlbnQgPSByZWFzb247XG4gICAgaWYgKHJhdGlvKSByYXRpby50ZXh0Q29udGVudCA9IHRoaXMuc2ltLmdldEZvcm1hdHRlZFJhdGlvKCk7XG4gICAgaWYgKGJhcnlvbnMpIGJhcnlvbnMudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNpbS50b3RhbEJhcnlvbnNBbGxFcG9jaHN9YDtcbiAgICBpZiAoc2NvcmUpIHNjb3JlLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0uc2NvcmV9YDtcbiAgICBpZiAoYnRuUHJpbWFyeSkgYnRuUHJpbWFyeS50ZXh0Q29udGVudCA9ICdSRVRSWSBFUE9DSCc7XG4gICAgaWYgKGJ0blNlY29uZGFyeSkgYnRuU2Vjb25kYXJ5LnRleHRDb250ZW50ID0gJ1NBTkRCT1ggTEFCJztcblxuICAgIHRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEJhbm5lci50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9LCAyNDAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZExhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpO1xuICAgIGlmIChidG5NdXRlKSBidG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuc3luY1NjcmVlblZpc2liaWxpdHkoKTtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnKSByZXR1cm47XG5cbiAgICBjb25zdCBlcG9jaFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXBvY2gtdGFnJyk7XG4gICAgY29uc3QgZXBvY2hOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lcG9jaC1uYW1lJyk7XG4gICAgY29uc3Qgc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKTtcbiAgICBjb25zdCBiYXJ5b25zRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcnlvbnMnKTtcbiAgICBjb25zdCByYXRpb1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJhdGlvLXRleHQnKTtcbiAgICBjb25zdCByYXRpb0ZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItcmF0aW8tZmlsbCcpO1xuICAgIGNvbnN0IHByb2dQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2dyZXNzLXBjdCcpO1xuICAgIGNvbnN0IHN0YWJQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWJpbGl0eS1wY3QnKTtcbiAgICBjb25zdCBzdGFiRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRlci1zdGFiaWxpdHktZmlsbCcpO1xuICAgIGNvbnN0IGV0YVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXRhLXZhbCcpO1xuICAgIGNvbnN0IHRlbXBTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRlbXAtc3RhdHVzJyk7XG4gICAgY29uc3QgdGVtcE0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRlbXAtbWF0dGVyJyk7XG4gICAgY29uc3QgdGVtcEEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRlbXAtYW50aScpO1xuICAgIGNvbnN0IGJhckNvb2xhbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWNvb2xhbnQnKTtcbiAgICBjb25zdCBiYXJDcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItY3AnKTtcbiAgICBjb25zdCBidG5DcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY3AtaW5qZWN0Jyk7XG5cbiAgICBpZiAoZXBvY2hUYWcpIGVwb2NoVGFnLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0uZXBvY2guY29kZX0gXHUwMEI3ICR7dGhpcy5zaW0uZXBvY2gudGltZVN0YW1wfWA7XG4gICAgaWYgKGVwb2NoTmFtZSkgZXBvY2hOYW1lLnRleHRDb250ZW50ID0gdGhpcy5zaW0uZXBvY2gubmFtZTtcbiAgICBpZiAoc2NvcmVFbCkgc2NvcmVFbC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLnNjb3JlfWA7XG4gICAgaWYgKGJhcnlvbnNFbCkgYmFyeW9uc0VsLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0udG90YWxCYXJ5b25zQWxsRXBvY2hzfWA7XG4gICAgaWYgKHJhdGlvVGV4dCkgcmF0aW9UZXh0LnRleHRDb250ZW50ID0gdGhpcy5zaW0uZ2V0Rm9ybWF0dGVkUmF0aW8oKTtcbiAgICBpZiAocmF0aW9GaWxsKSB7XG4gICAgICBjb25zdCBwY3QgPSB0aGlzLnNpbS5lcG9jaC5pc1NhbmRib3hcbiAgICAgICAgPyBNYXRoLnJvdW5kKHRoaXMuc2ltLnJhdGlvUHJvZ3Jlc3MgKiAxMDApXG4gICAgICAgIDogTWF0aC5yb3VuZCh0aGlzLnNpbS5lcG9jaFByb2dyZXNzKTtcbiAgICAgIHJhdGlvRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDQsIHBjdCl9JWA7XG4gICAgfVxuICAgIGlmIChwcm9nUGN0KSB7XG4gICAgICBwcm9nUGN0LnRleHRDb250ZW50ID0gdGhpcy5zaW0uZXBvY2guaXNTYW5kYm94XG4gICAgICAgID8gJ09QRU4nXG4gICAgICAgIDogYCR7TWF0aC5yb3VuZCh0aGlzLnNpbS5lcG9jaFByb2dyZXNzKX0lYDtcbiAgICB9XG4gICAgaWYgKHN0YWJQY3QpIHN0YWJQY3QudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnN0YWJpbGl0eSl9JWA7XG4gICAgaWYgKHN0YWJGaWxsKSBzdGFiRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQodGhpcy5zaW0uc3RhYmlsaXR5KX0lYDtcbiAgICBpZiAoZXRhVmFsKSBldGFWYWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNpbS5jcEV0YS50b0ZpeGVkKDEpfSBcdTAwRDcgMTBcdTIwN0JcdTAwQjlcdTIwNzBgO1xuXG4gICAgLy8gQ2hhbWJlciBHZVYgdGhlcm1hbCBkaXNwbGF5XG4gICAgY29uc3QgbUdlViA9IE1hdGgucm91bmQoMjAwICsgdGhpcy5zaW0ubWF0dGVyVGVtcCAqIDEwKTtcbiAgICBjb25zdCBhR2VWID0gTWF0aC5yb3VuZCgyMDAgKyB0aGlzLnNpbS5hbnRpbWF0dGVyVGVtcCAqIDEwKTtcbiAgICBpZiAodGVtcE0pIHRlbXBNLnRleHRDb250ZW50ID0gYCR7bUdlVn0gR2VWYDtcbiAgICBpZiAodGVtcEEpIHRlbXBBLnRleHRDb250ZW50ID0gYCR7YUdlVn0gR2VWYDtcblxuICAgIGNvbnN0IG1heFQgPSBNYXRoLm1heCh0aGlzLnNpbS5tYXR0ZXJUZW1wLCB0aGlzLnNpbS5hbnRpbWF0dGVyVGVtcCk7XG4gICAgaWYgKHRlbXBTdGF0dXMpIHtcbiAgICAgIGlmIChtYXhUID49IDg1KSB7XG4gICAgICAgIHRlbXBTdGF0dXMudGV4dENvbnRlbnQgPSAnT1ZFUkhFQVQhJztcbiAgICAgICAgdGVtcFN0YXR1cy5zdHlsZS5jb2xvciA9ICcjZWY0NDQ0JztcbiAgICAgIH0gZWxzZSBpZiAobWF4VCA+PSA3MCkge1xuICAgICAgICB0ZW1wU3RhdHVzLnRleHRDb250ZW50ID0gJ1dBUk0nO1xuICAgICAgICB0ZW1wU3RhdHVzLnN0eWxlLmNvbG9yID0gJyNmNTllMGInO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGVtcFN0YXR1cy50ZXh0Q29udGVudCA9ICdTVEFCTEUnO1xuICAgICAgICB0ZW1wU3RhdHVzLnN0eWxlLmNvbG9yID0gJyMxMGI5ODEnO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChiYXJDb29sYW50KSBiYXJDb29sYW50LnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZCh0aGlzLnNpbS5jb29sYW50Q2hhcmdlICogMTAwKX0lYDtcbiAgICBpZiAoYmFyQ3ApIGJhckNwLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZCh0aGlzLnNpbS5jcENoYXJnZSAqIDEwMCl9JWA7XG4gICAgaWYgKGJ0bkNwKSBidG5DcC5jbGFzc0xpc3QudG9nZ2xlKCdsb2NrZWQnLCAhdGhpcy5zaW0uZXBvY2guY3BVbmxvY2tlZCk7XG5cbiAgICAvLyBJbnRlcmFjdGl2ZSBUdXRvcmlhbCBCYW5uZXIgKEVwb2NoIDEpXG4gICAgaWYgKHRoaXMuc2ltLmVwb2NoSW5kZXggPT09IDAgJiYgdGhpcy5zaW0udHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy5zaW0udHV0b3JpYWxTdGVwXTtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBjb25zdCBsYmwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtbGFiZWwnKTtcbiAgICAgIGNvbnN0IHR4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC10ZXh0Jyk7XG4gICAgICBpZiAobGJsKSBsYmwudGV4dENvbnRlbnQgPSBzdGVwLmxhYmVsO1xuICAgICAgaWYgKHR4dCkgdHh0LnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoID8gc3RlcC50b3VjaFRleHQgOiBzdGVwLmRlc2t0b3BUZXh0O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd1NwZWN0cm9ncmFwaCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BlY3Ryb2dyYXBoKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuc3BlY3Ryb0N0eDtcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuICAgIGNvbnN0IHcgPSB0aGlzLnNwZWN0cm9DYW52YXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc3BlY3Ryb0NhbnZhcy5oZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIE92ZXJoZWF0IHJlZCB0aHJlc2hvbGQgYmFuZCAodG9wIDE1JSlcbiAgICBjb25zdCBob3RZID0gaCAqICgxIC0gMC44NSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIzOSwgNjgsIDY4LCAwLjIyKSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGhvdFkpO1xuXG4gICAgLy8gU3RhYmxlIGVtZXJhbGQgYmFuZCAoMzAlLi43MCUpXG4gICAgY29uc3Qgc3RhYmxlVG9wID0gaCAqICgxIC0gMC43KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjEyKSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIHN0YWJsZVRvcCwgdywgaCAtIHN0YWJsZVRvcCk7XG5cbiAgICAvLyBUaHJlc2hvbGQgZGFzaGVkIGxpbmUgYXQgODUlXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjM5LCA2OCwgNjgsIDAuNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIGhvdFkpO1xuICAgIGN0eC5saW5lVG8odywgaG90WSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgaGlzdCA9IHRoaXMuc2ltLnRoZXJtYWxIaXN0b3J5O1xuICAgIGlmIChoaXN0Lmxlbmd0aCA8IDIpIHJldHVybjtcblxuICAgIGNvbnN0IHBsb3RMaW5lID0gKHNlbGVjdG9yOiAocDogeyBtOiBudW1iZXI7IGE6IG51bWJlciB9KSA9PiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpID0+IHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGhpc3QubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgeCA9IChpIC8gKGhpc3QubGVuZ3RoIC0gMSkpICogdztcbiAgICAgICAgY29uc3QgeSA9IGggKiAoMSAtIHNlbGVjdG9yKGhpc3RbaV0pIC8gMTAwKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9O1xuXG4gICAgcGxvdExpbmUoKHApID0+IHAubSwgJyMwMGYwZmYnKTtcbiAgICBwbG90TGluZSgocCkgPT4gcC5hLCAnI2ZmMmE4NScpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FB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RyxRQUFRLENBQUMsR0FBRyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxDQUFDLE1BQU8sS0FBSSxnQkFBZ0I7QUFDeEMsWUFBSSxRQUFRLENBQUMsTUFBTyxLQUFJLGVBQWUsTUFBTTtBQUM3QyxnQkFBUTtBQUNSLGdCQUFRO0FBQUEsTUFDVjtBQUVBLFVBQUksVUFBVTtBQUNkLDRCQUFzQixRQUFRO0FBQUEsSUFDaEM7QUFDQSwwQkFBc0IsUUFBUTtBQUc5QixXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU87QUFBQSxVQUNMLFFBQVEsSUFBSTtBQUFBLFVBQ1osT0FBTyxJQUFJO0FBQUEsVUFDWCxPQUFPLEtBQUssS0FBSyxJQUFJLFlBQVksSUFBSTtBQUFBLFVBQ3JDLE9BQU8sSUFBSSxhQUFhO0FBQUEsVUFDeEIsV0FBVyxJQUFJLE1BQU07QUFBQSxVQUNyQixjQUFjLElBQUk7QUFBQSxVQUNsQixnQkFBZ0IsSUFBSTtBQUFBLFVBQ3BCLFdBQVcsS0FBSyxNQUFNLElBQUksU0FBUztBQUFBLFVBQ25DLFdBQVcsT0FBTyxJQUFJLFVBQVUsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUMxQyxZQUFZLEtBQUssTUFBTSxJQUFJLFVBQVU7QUFBQSxVQUNyQyxnQkFBZ0IsS0FBSyxNQUFNLElBQUksY0FBYztBQUFBLFVBQzdDLGVBQWUsT0FBTyxJQUFJLGNBQWMsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUNsRCxjQUFjLElBQUk7QUFBQSxVQUNsQixRQUFRLElBQUk7QUFBQSxVQUNaLFFBQVE7QUFBQSxZQUNOLEdBQUcsUUFBUSxJQUFJLFlBQVksS0FBSyxRQUFRLENBQUMsQ0FBQztBQUFBLFlBQzFDLEdBQUc7QUFBQSxVQUNMO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQ0EsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLFNBQVM7QUFBQSxNQUNmO0FBQUEsTUFDQSxTQUFTO0FBQ1AsWUFBSSxTQUFTO0FBQUEsTUFDZjtBQUFBLE1BQ0EsV0FBVyxPQUFlO0FBQ3hCLHVCQUFlLE9BQU8sS0FBSztBQUMzQixZQUFJLGlCQUFpQjtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxrQkFBa0I7QUFDaEIsWUFBSSxnQkFBZ0I7QUFDcEIsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxNQUNBLGVBQWUsT0FBeUMsUUFBUTtBQUM5RCxZQUFJLGVBQWUsSUFBSTtBQUN2QixZQUFJLFVBQVU7QUFBQSxNQUNoQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsWUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
