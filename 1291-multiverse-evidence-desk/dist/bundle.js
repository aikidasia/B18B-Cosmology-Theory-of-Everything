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

  // ../tmp/pf-build-phaser-shim-wJdLbA/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-wJdLbA/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var DeskAudio = class {
    mgr;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor(initialMuted = false) {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.58,
        muted: initialMuted,
        muteStorageKey: "multiverse_desk_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      if (this.loadingPromise) return this.loadingPromise;
      this.loadingPromise = this.mgr.load({
        bgm: "assets/audio/cosmos_bgm.mp3",
        slider: "assets/audio/sfx_slider.wav",
        stamp: "assets/audio/sfx_stamp.wav",
        grant: "assets/audio/sfx_grant.wav",
        drift: "assets/audio/sfx_drift_warn.wav",
        anomaly: "assets/audio/sfx_anomaly_tag.wav",
        click: "assets/audio/sfx_click.wav",
        error: "assets/audio/sfx_error.wav"
      }).then(() => {
        this.loaded = true;
      }).catch(() => {
      });
      return this.loadingPromise;
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        void this.preload().then(() => {
          this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
        });
      }
    }
    playSliderTick() {
      this.mgr.playSfx("slider", { volume: 0.28, rate: 1, jitter: 0.08, minGapMs: 75 });
    }
    playStamp() {
      this.mgr.playSfx("stamp", { volume: 0.72, rate: 1, minGapMs: 120 });
    }
    playGrant() {
      this.mgr.playSfx("grant", { volume: 0.78, rate: 1, minGapMs: 250 });
    }
    playDriftWarn() {
      this.mgr.playSfx("drift", { volume: 0.34, rate: 1, minGapMs: 2200 });
    }
    playAnomalyTag() {
      this.mgr.playSfx("anomaly", { volume: 0.65, rate: 1, minGapMs: 120 });
    }
    playClick() {
      this.mgr.playSfx("click", { volume: 0.42, rate: 1, jitter: 0.05, minGapMs: 50 });
    }
    playError() {
      this.mgr.playSfx("error", { volume: 0.58, rate: 1, minGapMs: 200 });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/data/cosmologyData.ts
  var GRANT_TIERS = [
    {
      tier: 1,
      name: "Graduate Fellowship",
      minFundingK: 0,
      nextFundingK: 250,
      badge: "TIER I",
      perk: "2 Active Instruments \xB7 Core Classification"
    },
    {
      tier: 2,
      name: "Observatory Peer-Review Grant",
      minFundingK: 250,
      nextFundingK: 600,
      badge: "TIER II",
      perk: "3rd Instrument + Peer Review Checklist"
    },
    {
      tier: 3,
      name: "Frontier Cosmology Chair",
      minFundingK: 600,
      nextFundingK: 1e3,
      badge: "TIER III",
      perk: "Full Instrument Suite + Grant Proposal Decisions"
    }
  ];
  var TENURE_GOAL_K = 1e3;
  var MODEL_LIST = [
    {
      id: "horizon",
      name: "Cosmic Horizon Pockets",
      shortName: "Cosmic Horizon",
      badgeUrl: "assets/sprites/badge_horizon.png",
      badgeFrame: 0,
      tagline: "Same physics, beyond light-travel range",
      mechanism: "Space may extend far beyond the 46-billion-light-year Cosmic Horizon we can see. Distant regions obey the same laws of physics but light from them has not had time to reach us.",
      typicalTestability: "Horizon limit is Proven Physics; distant pockets beyond it are unobservable directly.",
      accentColor: "#38bdf8"
    },
    {
      id: "inflation",
      name: "Eternal Inflation Bubbles",
      shortName: "Eternal Inflation",
      badgeUrl: "assets/sprites/badge_inflation.png",
      badgeFrame: 1,
      tagline: "False vacuum spawning pocket bubbles",
      mechanism: 'In Eternal Inflation, rapidly expanding "false vacuum" space stops inflating in local patches, forming bubble universes. Rare collisions between bubbles could leave circular bruises in the CMB.',
      typicalTestability: "Testable Hypothesis when searching for circular CMB collision signatures.",
      accentColor: "#a855f7"
    },
    {
      id: "manyworlds",
      name: "Quantum Many-Worlds",
      shortName: "Many-Worlds",
      badgeUrl: "assets/sprites/badge_manyworlds.png",
      badgeFrame: 2,
      tagline: "Quantum wave-function branching",
      mechanism: "Instead of collapsing during a measurement, the quantum wave function branches into non-interacting outcomes via decoherence. Strongly rooted in quantum math, yet other branches cannot send us signals.",
      typicalTestability: "Frontier Speculation \u2014 mathematically motivated, no direct cross-branch test.",
      accentColor: "#2dd4bf"
    },
    {
      id: "landscape",
      name: "Speculative Landscapes",
      shortName: "Speculative Landscape",
      badgeUrl: "assets/sprites/badge_landscape.png",
      badgeFrame: 3,
      tagline: "Theoretical possibilities & philosophy",
      mechanism: 'Ideas like vast string-theory parameter landscapes or "all mathematical structures exist" explore why physical constants have their values, but currently offer very low observational testability.',
      typicalTestability: "Frontier Speculation \u2014 intriguing philosophy, not yet empirically falsifiable.",
      accentColor: "#f59e0b"
    }
  ];
  var GLOSSARY = {
    "Cosmic Horizon": {
      term: "Cosmic Horizon",
      shortDef: "The farthest distance light has been able to travel to reach Earth since the Big Bang (~46 billion light-years away).",
      analogy: "Like standing in the middle of the ocean: you can only see out to the horizon, even though more ocean exists beyond it.",
      category: "physics"
    },
    CMB: {
      term: "CMB (Cosmic Microwave Background)",
      shortDef: 'Faint microwave glow left over from 380,000 years after the Big Bang\u2014the oldest "baby picture" of our universe.',
      analogy: "Like the warm glow left in an oven after you turn it off, spread across the entire sky.",
      category: "physics"
    },
    "Eternal Inflation": {
      term: "Eternal Inflation",
      shortDef: 'A theory where ultra-fast cosmic expansion never completely stops everywhere, continually budding off new "bubble" universes.',
      analogy: "Like boiling water where pockets of steam keep forming inside an endlessly expanding pot.",
      category: "multiverse"
    },
    "False Vacuum": {
      term: "False Vacuum",
      shortDef: 'A temporary high-energy state of empty space that expands rapidly until it decays into a calmer "true vacuum" bubble.',
      analogy: "Like a ball resting in a small dip on a hillside\u2014stable for a while, until it rolls down to the valley below.",
      category: "physics"
    },
    "Bubble-Collision Bruise": {
      term: "Bubble-Collision Bruise",
      shortDef: "A hypothetical circular hot or cold ring pattern in the CMB caused by another bubble universe bumping into ours early on.",
      analogy: "Like the faint circular ripple left when two soap bubbles gently touch each other.",
      category: "multiverse"
    },
    "Quantum Many-Worlds": {
      term: "Quantum Many-Worlds",
      shortDef: "An interpretation of quantum mechanics where every quantum outcome actually happens in its own separate branch of reality.",
      analogy: "Like a river splitting into separate streams that flow side by side without ever mixing again.",
      category: "multiverse"
    },
    Decoherence: {
      term: "Decoherence",
      shortDef: "The rapid process by which a quantum system interacts with its surroundings, making different quantum branches stop interfering with each other.",
      analogy: "Like ripples from two pebbles getting scrambled by wind so their clean overlapping pattern fades away.",
      category: "physics"
    },
    "Wave Function": {
      term: "Wave Function",
      shortDef: "The mathematical equation in quantum physics that describes all possible states a tiny particle can be in before measurement.",
      analogy: "Like a weather forecast map showing probabilities before the rain actually falls.",
      category: "physics"
    },
    Testability: {
      term: "Testability",
      shortDef: "How well a scientific idea can be checked against real experiments or telescope observations that could prove it right or wrong.",
      analogy: "If you claim a closed box has a bell inside, shaking it to listen is a test; if nothing can ever be heard, it is not testable.",
      category: "method"
    },
    Falsifiable: {
      term: "Falsifiable",
      shortDef: "A hallmark of science: an idea makes a clear prediction that could be proven false if observations disagree.",
      analogy: '"All swans are white" is falsifiable because finding a single black swan disproves it.',
      category: "method"
    },
    Redshift: {
      term: "Redshift",
      shortDef: "The stretching of light waves toward redder colors as distant galaxies move away with expanding space.",
      analogy: "Like an ambulance siren sounding lower-pitched as it drives away from you.",
      category: "physics"
    },
    "Peer Review": {
      term: "Peer Review",
      shortDef: "The real-world process where independent scientists inspect a study's data, math, and alternative explanations before publishing or funding it.",
      analogy: "Like having other chefs taste-test and double-check a recipe before printing it in a cookbook.",
      category: "method"
    },
    "String Landscape": {
      term: "String Landscape",
      shortDef: "A theoretical collection of an enormous number (up to 10^500) of possible ways extra dimensions could fold, each giving different laws of physics.",
      analogy: "Like a vast mountain range with trillions of valleys, where each valley represents a different set of cosmic rules.",
      category: "multiverse"
    },
    "Observable Universe": {
      term: "Observable Universe",
      shortDef: "The spherical region of space centered on us from which light has had enough time to arrive since the Big Bang.",
      analogy: "Like the circle of light from a lantern in a giant dark field\u2014you know the field is bigger, even if you only see the lit circle.",
      category: "physics"
    }
  };
  var WIZARDS = {
    model_inflation: {
      id: "model_inflation",
      badge: "NEW MODEL BRIEFING",
      title: "Eternal Inflation & CMB Bruise Hunting",
      body: 'In Eternal Inflation, expanding false-vacuum space spawns pocket "bubble universes." If another bubble brushed against ours just after the Big Bang, it could leave a faint circular temperature ring\u2014a "bubble-collision bruise"\u2014in the Cosmic Microwave Background (CMB). Balance your sliders to clear scanner static, then tap any circular ring on the sky-map to tag it!',
      keyTakeaway: "Because astronomers can actively search real satellite CMB maps for circular bruises, this specific signature is a Testable Hypothesis!"
    },
    model_horizon: {
      id: "model_horizon",
      badge: "NEW MODEL BRIEFING",
      title: "Cosmic Horizon Pockets",
      body: "Light travels at a finite speed, so we can only see galaxies inside our Observable Universe (out to the Cosmic Horizon). Space almost certainly continues beyond that edge with the same physics\u2014but claims about what sits beyond our horizon cannot be observed directly today.",
      keyTakeaway: "Separate what is directly measured (the Cosmic Horizon limit itself = Proven Physics) from unobservable pockets beyond it (Frontier Speculation)."
    },
    model_manyworlds: {
      id: "model_manyworlds",
      badge: "NEW MODEL BRIEFING",
      title: "Quantum Many-Worlds",
      body: "Quantum mechanics is one of the most accurately tested theories in physics. The Many-Worlds interpretation takes its wave-function math literally, suggesting every quantum event branches reality. However, decoherence isolates branches so completely that no experiment can currently detect another branch.",
      keyTakeaway: "Strong mathematical motivation does NOT automatically mean an idea is directly testable\u2014classify cross-branch claims honestly as Frontier Speculation!"
    },
    model_landscape: {
      id: "model_landscape",
      badge: "NEW MODEL BRIEFING",
      title: "Speculative & Philosophical Landscapes",
      body: 'Some frontier proposals\u2014such as an enormous String Landscape or a "Mathematical Universe"\u2014try to explain why physical constants appear finely tuned. While fascinating to explore, they rarely make unique, falsifiable predictions that telescopes can test right now.',
      keyTakeaway: "Honest referees never stamp untestable philosophy as Proven Physics. Label it clearly as Frontier Speculation to protect scientific rigor."
    },
    tier2_peer_review: {
      id: "tier2_peer_review",
      badge: "TIER II UNLOCKED \xB7 REAL-WORLD WORKFLOW",
      title: "Peer Review Checklist & Decoherence Dampener",
      body: "Congratulations! Your rigor earned an Observatory Peer-Review Grant. Two upgrades are now live on your desk: (1) A 3rd instrument slider\u2014the Decoherence Dampener\u2014which also drifts and must be kept in the green zone. (2) A real-world Peer Review Checklist where you verify whether each paper's data is reproducible and whether ordinary explanations were ruled out!",
      keyTakeaway: "Real peer reviewers check BOTH the headline claim AND the quality of the evidence before signing off."
    },
    tier3_grant_eval: {
      id: "tier3_grant_eval",
      badge: "TIER III UNLOCKED \xB7 GRANT CHAIR",
      title: "Grant Proposal Evaluation",
      body: 'Welcome to the Frontier Cosmology Chair! Real research budgets are limited. In addition to classifying models and completing peer review, you now decide how to allocate funding: "Fund Observation" for testable empirical hunts, "Request Revision" when data is noisy or incomplete, or "Archive as Philosophy" for untestable speculation.',
      keyTakeaway: "Smart grant stewardship funds falsifiable experiments while honestly labeling speculative theory as theoretical work."
    }
  };
  var CASES = [
    // CASE 1 (Tutorial case): Eternal Inflation CMB Bruise
    {
      id: "case_01_cmb_bruise",
      caseNumber: "FILE #01-CMB",
      title: "Circular Cold-Ring Candidate in Sky-Map Sector 4",
      tierRequired: 1,
      sourceLab: "South Pole Microwave Array",
      summaryMarkup: "Astronomers scanning the [[CMB]] spotted a faint circular temperature ring. Theorists propose it could be a [[Bubble-Collision Bruise]] left when another pocket universe grazed ours during [[Eternal Inflation]].",
      evidenceBullets: [
        "Signal: Distinct circular ring candidate visible once scanner static clears.",
        "Prediction: Makes a specific, [[Falsifiable]] geometric pattern astronomers can re-measure.",
        "Status: Not yet proven, but directly searchable in sky-map data."
      ],
      visualizerMode: "cmb_map",
      anomalies: [
        {
          id: "bruise_alpha",
          nx: 0.24,
          ny: -0.14,
          radius: 0.22,
          label: "Circular CMB Bruise Ring",
          isTrueSignature: true,
          clueText: "Circular 2.4\xB0 cold ring detected \u2014 matches bubble-collision geometry!"
        }
      ],
      requiresScanTag: true,
      correctModel: "inflation",
      correctTestability: "testable",
      grantRewardK: 130,
      explanationCorrect: "Spot on! Circular CMB rings are a classic Testable Hypothesis for Eternal Inflation\u2014not yet proven, but scientifically falsifiable with sharper sky maps.",
      explanationWrong: "Look closely at the clues: a circular CMB bruise is tied to Eternal Inflation Bubbles and is a Testable Hypothesis because satellites can search for and falsify it."
    },
    // CASE 2: Cosmic Horizon Pockets (Speculative beyond horizon)
    {
      id: "case_02_horizon_pockets",
      caseNumber: "FILE #02-HRZ",
      title: "Distant Galaxy Patch 120 Billion Light-Years Away",
      tierRequired: 1,
      sourceLab: "Deep-Field Extrapolation Group",
      summaryMarkup: "Using flat-space measurements of our [[Observable Universe]], a paper argues that identical galaxy pockets exist far beyond our [[Cosmic Horizon]], obeying the exact same laws of physics.",
      evidenceBullets: [
        "Mechanism: Simply more of the same space beyond the light-travel limit.",
        "Observation: No light or signal from beyond the horizon can reach our telescopes.",
        "Verdict Clue: Reasonable extrapolation, yet strictly unobservable directly."
      ],
      visualizerMode: "horizon_cone",
      anomalies: [
        {
          id: "horizon_ring",
          nx: 0,
          ny: 0,
          radius: 0.32,
          label: "46 Gly Light-Travel Boundary",
          isTrueSignature: true,
          clueText: "Light-cone boundary confirmed: regions outside cannot send signals to Earth."
        }
      ],
      requiresScanTag: true,
      correctModel: "horizon",
      correctTestability: "speculative",
      grantRewardK: 130,
      wizardTrigger: "model_horizon",
      explanationCorrect: "Honest ruling! Cosmic Horizon Pockets are a natural extrapolation of flat space, but specific pockets beyond the light-travel limit cannot be directly observed\u2014making them Frontier Speculation.",
      explanationWrong: "This dossier describes distant regions beyond our Cosmic Horizon with the same physics. Because light from there cannot reach us, direct claims about those pockets remain Frontier Speculation."
    },
    // CASE 3: Quantum Many-Worlds (Tier 2 triggers after 250k!)
    {
      id: "case_03_many_worlds",
      caseNumber: "FILE #03-QMW",
      title: "Double-Slit Branching & Unobserved Outcomes",
      tierRequired: 1,
      sourceLab: "Foundations of Quantum Theory Institute",
      summaryMarkup: "A theorist argues that every photon measurement splits the [[Wave Function]] into parallel branches via [[Decoherence]]. Both branches exist in [[Quantum Many-Worlds]], though neither can communicate.",
      evidenceBullets: [
        "Math: Directly follows the standard Schr\xF6dinger equation without extra collapse rules.",
        "Observation: Predicts the exact same lab readings as standard quantum mechanics.",
        "Verdict Clue: High mathematical elegance, zero cross-branch experimental signal."
      ],
      visualizerMode: "quantum_branch",
      anomalies: [
        {
          id: "branch_node",
          nx: -0.08,
          ny: 0.04,
          radius: 0.24,
          label: "Decoherence Split Node",
          isTrueSignature: true,
          clueText: "Branches separate cleanly\u2014interference vanishes, preventing cross-branch tests."
        }
      ],
      requiresScanTag: true,
      correctModel: "manyworlds",
      correctTestability: "speculative",
      peerReviewChecklist: [
        {
          id: "pr_math",
          label: "Math matches standard quantum equations",
          detail: "Dossier confirms it follows the Schr\xF6dinger wave equation.",
          shouldCheck: true
        },
        {
          id: "pr_direct_signal",
          label: "Direct signal detected from another branch",
          detail: "No experiment can detect signals from another branch.",
          shouldCheck: false
        }
      ],
      grantRewardK: 140,
      wizardTrigger: "model_manyworlds",
      explanationCorrect: "Rigorous call! Quantum Many-Worlds has strong mathematical motivation, but because decoherence prevents cross-branch signals, it must be classified honestly as Frontier Speculation.",
      explanationWrong: "Wave-function branching via decoherence belongs to Quantum Many-Worlds. Without a unique experiment that distinguishes it from other interpretations, its testability is Frontier Speculation."
    },
    // CASE 4: Proven Physics Control! (Cosmic Horizon Redshift Measurement)
    {
      id: "case_04_horizon_proven",
      caseNumber: "FILE #04-CAL",
      title: "Calibration Check: Finite Light-Travel Horizon & Redshift",
      tierRequired: 1,
      sourceLab: "Orbital Infrared Telescope Team",
      summaryMarkup: "Independent telescopes measured extreme [[Redshift]] in ancient galaxies near the edge of our [[Observable Universe]], confirming that light travel creates a real [[Cosmic Horizon]] boundary.",
      evidenceBullets: [
        "Observation: Thousands of repeatable telescope spectra match the same expansion curve.",
        "Scope: Claims ONLY that our observable horizon exists\u2014not unverified pockets beyond it.",
        "Verdict Clue: Directly measured, repeatable, and verified by multiple observatories."
      ],
      visualizerMode: "horizon_cone",
      anomalies: [
        {
          id: "redshift_marker",
          nx: -0.28,
          ny: -0.18,
          radius: 0.2,
          label: "High-Redshift Galaxy Arc",
          isTrueSignature: true,
          clueText: "Spectra verified across 3 independent telescopes: established observational physics!"
        }
      ],
      requiresScanTag: true,
      correctModel: "horizon",
      correctTestability: "proven",
      peerReviewChecklist: [
        {
          id: "pr_repeat",
          label: "Data replicated by independent observatories",
          detail: "Multiple telescopes confirmed the same redshift curve.",
          shouldCheck: true
        },
        {
          id: "pr_extrap",
          label: "Claims direct photos beyond the horizon",
          detail: "The paper carefully limits its claim to the observable horizon itself.",
          shouldCheck: false
        }
      ],
      grantRewardK: 140,
      explanationCorrect: "Excellent discrimination! Knowing when something IS Proven Physics is just as important as spotting speculation. The existence of our Cosmic Horizon is directly confirmed by redshift measurements.",
      explanationWrong: "Notice the careful wording: this paper only claims the measurable Cosmic Horizon boundary backed by repeatable redshift spectra\u2014that is Proven Physics under the Cosmic Horizon model!"
    },
    // CASE 5: Speculative Landscape
    {
      id: "case_05_string_landscape",
      caseNumber: "FILE #05-LND",
      title: "10^500 Extra-Dimensional Vacua Proposal",
      tierRequired: 2,
      sourceLab: "High-Energy Theory Colloquium",
      summaryMarkup: "Researchers map a vast [[String Landscape]] of mathematical solutions, proposing that every possible set of physical constants exists somewhere to explain why our universe supports stars and life.",
      evidenceBullets: [
        "Mechanism: Vast landscape of theoretical extra-dimensional geometries.",
        "Observation: No current telescope or particle collider can reach the required energy scale.",
        "Verdict Clue: No [[Falsifiable]] experimental prediction is proposed."
      ],
      visualizerMode: "landscape_manifold",
      anomalies: [
        {
          id: "valley_peak",
          nx: 0.16,
          ny: 0.08,
          radius: 0.24,
          label: "Theoretical Energy Minimum",
          isTrueSignature: true,
          clueText: "Purely mathematical minimum\u2014zero empirical telescope signal attached."
        }
      ],
      requiresScanTag: true,
      correctModel: "landscape",
      correctTestability: "speculative",
      peerReviewChecklist: [
        {
          id: "pr_falsifiable",
          label: "Includes a falsifiable telescope test",
          detail: "No experiment or telescope test is currently possible.",
          shouldCheck: false
        },
        {
          id: "pr_honest_limits",
          label: "Clearly states observational limits",
          detail: "The dossier openly notes colliders cannot reach these energies.",
          shouldCheck: true
        }
      ],
      grantRewardK: 150,
      wizardTrigger: "model_landscape",
      explanationCorrect: "Well judged! The String Landscape is an intriguing mathematical idea, but without a falsifiable test it belongs under Speculative Landscapes and Frontier Speculation.",
      explanationWrong: "A vast 10^500 vacuum landscape with no collider or telescope test is a classic Speculative Landscape\u2014and must be rated honestly as Frontier Speculation."
    },
    // CASE 6: Eternal Inflation CMB Polarization Test (Tier 2)
    {
      id: "case_06_cmb_polarization",
      caseNumber: "FILE #06-POL",
      title: "Cross-Checking a Double-Ring CMB Polarization Signature",
      tierRequired: 2,
      sourceLab: "Polarimetry Satellite Consortium",
      summaryMarkup: "A follow-up study checks whether a suspected [[Bubble-Collision Bruise]] in the [[CMB]] also shows matching radial polarization\u2014a stricter [[Testability]] check for [[Eternal Inflation]].",
      evidenceBullets: [
        "Mechanism: Two expanding [[False Vacuum]] bubbles colliding in the early universe.",
        "Alternative Check: Team subtracted foreground Milky Way dust noise first.",
        "Verdict Clue: If polarization is absent, the collision hypothesis is ruled out!"
      ],
      visualizerMode: "cmb_map",
      anomalies: [
        {
          id: "bruise_beta",
          nx: -0.26,
          ny: 0.14,
          radius: 0.21,
          label: "Polarized CMB Ring Candidate",
          isTrueSignature: true,
          clueText: "Radial polarization test region isolated after Milky Way dust removal!"
        }
      ],
      requiresScanTag: true,
      correctModel: "inflation",
      correctTestability: "testable",
      peerReviewChecklist: [
        {
          id: "pr_dust",
          label: "Foreground dust noise subtracted",
          detail: "Team checked and removed Milky Way dust contamination.",
          shouldCheck: true
        },
        {
          id: "pr_falsify",
          label: "Clear criterion to rule out hypothesis",
          detail: "Absence of radial polarization cleanly falsifies the bruise claim.",
          shouldCheck: true
        }
      ],
      correctGrantAction: "fund_observation",
      grantRewardK: 160,
      explanationCorrect: "Outstanding peer review! Subtracting Milky Way dust and defining a clear falsification test makes this Eternal Inflation CMB check a model Testable Hypothesis.",
      explanationWrong: "Look at the mechanism and method: checking CMB polarization for bubble collisions after subtracting dust is Eternal Inflation Bubbles rated as a Testable Hypothesis."
    },
    // CASE 7: Tier 3 Grant Evaluation — Speculative Mathematical Universe
    {
      id: "case_07_math_universe",
      caseNumber: "FILE #07-PHI",
      title: 'Grant Pitch: "Every Mathematical Equation Is a Physical Universe"',
      tierRequired: 3,
      sourceLab: "Metaphysics & Cosmology Symposium",
      summaryMarkup: "A bold essay proposes that all consistent mathematical structures literally exist as separate universes. It requests $400k for an observatory, though it admits no [[Testability]] protocol exists.",
      evidenceBullets: [
        "Mechanism: Purely philosophical/mathematical multiverse landscape.",
        "Data: Zero observational signatures or laboratory experiments described.",
        "Grant Note: Requesting telescope funding without any telescope target!"
      ],
      visualizerMode: "landscape_manifold",
      anomalies: [
        {
          id: "no_signal",
          nx: -0.1,
          ny: -0.05,
          radius: 0.24,
          label: "Abstract Polytope Concept",
          isTrueSignature: true,
          clueText: "Philosophical structure only\u2014no physical measurement target found."
        }
      ],
      requiresScanTag: true,
      correctModel: "landscape",
      correctTestability: "speculative",
      peerReviewChecklist: [
        {
          id: "pr_target",
          label: "Identifies a measurable telescope target",
          detail: "No physical observable is proposed for the requested observatory.",
          shouldCheck: false
        },
        {
          id: "pr_transparent",
          label: "Openly admits lack of empirical test",
          detail: "The authors candidly note no test protocol exists yet.",
          shouldCheck: true
        }
      ],
      correctGrantAction: "archive_philosophy",
      grantRewardK: 170,
      explanationCorrect: "Wise grant stewardship! Philosophy has value, but telescope funding should go to testable observations. Archiving untestable ideas as philosophy keeps cosmology honest.",
      explanationWrong: "This is a Speculative Landscape (Frontier Speculation). Because it offers no measurable telescope target, the right grant action is Archive as Philosophy."
    },
    // CASE 8: Tier 3 Grant Evaluation — Noisy CMB Bruise Needing Revision
    {
      id: "case_08_noisy_bruise",
      caseNumber: "FILE #08-REV",
      title: 'Unfiltered Sky-Map Claim: "Certain Bubble Collision Found!"',
      tierRequired: 3,
      sourceLab: "Rapid Preprint Server",
      summaryMarkup: "An excited preprint claims a guaranteed [[Bubble-Collision Bruise]] from [[Eternal Inflation]], but skipped [[Peer Review]] and forgot to filter out instrumental camera streaks in the [[CMB]] map.",
      evidenceBullets: [
        "Mechanism: Eternal Inflation bubble collision hypothesis.",
        "Flaw: Raw scan still contains uncalibrated satellite streak artifacts.",
        "Grant Note: Testable idea, but methodology needs cleanup before funding."
      ],
      visualizerMode: "cmb_map",
      anomalies: [
        {
          id: "bruise_noisy",
          nx: 0.18,
          ny: 0.18,
          radius: 0.22,
          label: "Uncalibrated Ring / Streak",
          isTrueSignature: true,
          clueText: "Possible ring overlaps camera scan-streak artifact\u2014needs recalibration!"
        }
      ],
      requiresScanTag: true,
      correctModel: "inflation",
      correctTestability: "testable",
      peerReviewChecklist: [
        {
          id: "pr_streak",
          label: "Instrumental camera streaks removed",
          detail: "The preprint skipped artifact filtering!",
          shouldCheck: false
        },
        {
          id: "pr_testable_idea",
          label: "Underlying hypothesis is testable in principle",
          detail: "Once cleaned, CMB ring searches are genuinely testable.",
          shouldCheck: true
        }
      ],
      correctGrantAction: "request_revision",
      grantRewardK: 180,
      explanationCorrect: "Textbook referee work! The Eternal Inflation bruise search is a Testable Hypothesis, but sloppy data filtering means you should Request Revision before awarding full observation funds.",
      explanationWrong: "This is an Eternal Inflation Testable Hypothesis, but because the team skipped artifact filtering, the rigorous decision is Request Revision."
    },
    // CASE 9: Tier 3 — Proven Quantum Decoherence Lab Test (Distinguishing lab physics from Many-Worlds)
    {
      id: "case_09_decoherence_lab",
      caseNumber: "FILE #09-DEC",
      title: "Superconducting Qubit Decoherence Benchmark",
      tierRequired: 3,
      sourceLab: "Cryogenic Quantum Optics Lab",
      summaryMarkup: "Engineers precisely measured how fast thermal noise triggers [[Decoherence]] in a quantum chip, verifying the [[Wave Function]] dynamics that [[Quantum Many-Worlds]] models rely on\u2014without claiming to detect parallel branches.",
      evidenceBullets: [
        "Observation: Repeated 10,000 times in independent cryogenic labs.",
        "Scope: Tests real laboratory decoherence physics, not unobservable branches.",
        "Grant Note: High-value empirical benchmark worthy of observation funding."
      ],
      visualizerMode: "quantum_branch",
      anomalies: [
        {
          id: "qubit_coherence",
          nx: 0.14,
          ny: -0.1,
          radius: 0.22,
          label: "Measured Decoherence Curve",
          isTrueSignature: true,
          clueText: "Clean reproducible interference decay curve\u2014verified laboratory physics!"
        }
      ],
      requiresScanTag: true,
      correctModel: "manyworlds",
      correctTestability: "proven",
      peerReviewChecklist: [
        {
          id: "pr_lab_rep",
          label: "Reproduced across independent labs",
          detail: "10,000 trials verified in multiple cryogenic facilities.",
          shouldCheck: true
        },
        {
          id: "pr_no_overclaim",
          label: "Avoids overclaiming unobservable branches",
          detail: "Paper sticks strictly to measured decoherence rates.",
          shouldCheck: true
        }
      ],
      correctGrantAction: "fund_observation",
      grantRewardK: 190,
      explanationCorrect: "Masterful distinction! Measuring laboratory decoherence itself is Proven Physics (and worthy of Fund Observation), even while the broader Many-Worlds parallel-branch interpretation remains speculative.",
      explanationWrong: "Notice the paper tests reproducible lab decoherence under the Quantum Many-Worlds framework without overclaiming parallel branches\u2014making it Proven Physics deserving Fund Observation."
    },
    // CASE 10: Final Capstone — Deep CMB Full-Sky Bubble Survey
    {
      id: "case_10_capstone_cmb",
      caseNumber: "FILE #10-CAP",
      title: "Next-Gen Full-Sky CMB Bruise & Polarization Survey",
      tierRequired: 3,
      sourceLab: "International Cosmology Observatory",
      summaryMarkup: "A rigorous multi-nation team proposes a clean, dust-filtered [[CMB]] sky survey to place tight upper limits on [[Bubble-Collision Bruise]] counts predicted by [[Eternal Inflation]].",
      evidenceBullets: [
        "Mechanism: Tests whether [[False Vacuum]] bubble collisions left subtle rings.",
        'Rigor: Pre-registered statistical rules so even a "zero bruises found" result advances science!',
        "Grant Note: Gold-standard falsifiable cosmology experiment."
      ],
      visualizerMode: "cmb_map",
      anomalies: [
        {
          id: "bruise_capstone",
          nx: -0.12,
          ny: -0.16,
          radius: 0.22,
          label: "Pre-Registered CMB Target Patch",
          isTrueSignature: true,
          clueText: "High-sensitivity target patch locked\u2014clean falsifiable survey!"
        }
      ],
      requiresScanTag: true,
      correctModel: "inflation",
      correctTestability: "testable",
      peerReviewChecklist: [
        {
          id: "pr_prereg",
          label: "Pre-registered analysis prevents cherry-picking",
          detail: "Rules are locked before unblinding the full sky map.",
          shouldCheck: true
        },
        {
          id: "pr_null_val",
          label: "Null result still rules out specific models",
          detail: "Finding zero bruises meaningfully constrains Eternal Inflation.",
          shouldCheck: true
        }
      ],
      correctGrantAction: "fund_observation",
      grantRewardK: 200,
      explanationCorrect: "Brilliant capstone ruling! Pre-registered, falsifiable CMB surveys are the gold standard of frontier cosmology\u2014even a null result teaches us something real about the universe.",
      explanationWrong: "This capstone proposal is an Eternal Inflation Testable Hypothesis with gold-standard pre-registered peer review\u2014it earns Fund Observation!"
    }
  ];

  // src/scenes/CosmosScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var CosmosScene = class extends import_phaser.default.Scene {
    bg;
    bubbles = [];
    stars = [];
    starGfx;
    scannerGfx;
    effectGfx;
    stampSprite;
    scannerRect = null;
    visualizerMode = "cmb_map";
    anomalies = [];
    taggedIds = /* @__PURE__ */ new Set();
    signalClarity = 0.65;
    isPlaying = false;
    simTime = 0;
    pulseRings = [];
    onAnomalyTagged;
    onReadyCallback;
    resizeHandler;
    constructor() {
      super("CosmosScene");
    }
    setCallbacks(opts) {
      this.onAnomalyTagged = opts.onAnomalyTagged;
      this.onReadyCallback = opts.onReady;
    }
    preload() {
      this.load.image("cosmos_bg", "assets/backgrounds/cosmos_bg.png");
      this.load.image("bubble_orb", "assets/sprites/bubble_orb.png");
      this.load.image("stamp_seal", "assets/sprites/stamp_seal.png");
      this.load.spritesheet("model_badges", "assets/sprites/model_badges_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
    }
    create() {
      this.bubbles = [];
      this.stars = [];
      this.pulseRings = [];
      this.simTime = 0;
      this.bg = this.add.image(0, 0, "cosmos_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.starGfx = this.add.graphics().setDepth(1);
      for (let i = 0; i < 64; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.8 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 1.6
        });
      }
      const bubbleSeeds = [
        { bx: 0.12, by: 0.24, sc: 0.34, a: 0.42, sx: 8e-3, sy: -5e-3 },
        { bx: 0.86, by: 0.22, sc: 0.42, a: 0.38, sx: -6e-3, sy: 4e-3 },
        { bx: 0.26, by: 0.78, sc: 0.26, a: 0.32, sx: 5e-3, sy: 6e-3 },
        { bx: 0.78, by: 0.74, sc: 0.3, a: 0.35, sx: -7e-3, sy: -4e-3 },
        { bx: 0.52, by: 0.14, sc: 0.22, a: 0.28, sx: 4e-3, sy: 3e-3 },
        { bx: 0.07, by: 0.62, sc: 0.18, a: 0.26, sx: 9e-3, sy: -6e-3 },
        { bx: 0.93, by: 0.52, sc: 0.2, a: 0.28, sx: -8e-3, sy: 5e-3 }
      ];
      for (let i = 0; i < bubbleSeeds.length; i++) {
        const s = bubbleSeeds[i];
        const sprite = this.add.image(0, 0, "bubble_orb").setDepth(2).setAlpha(s.a).setBlendMode(import_phaser.default.BlendModes.SCREEN);
        this.bubbles.push({
          sprite,
          baseX: s.bx,
          baseY: s.by,
          speedX: s.sx,
          speedY: s.sy,
          phase: i * 1.15,
          baseScale: s.sc,
          baseAlpha: s.a
        });
      }
      this.scannerGfx = this.add.graphics().setDepth(5);
      this.effectGfx = this.add.graphics().setDepth(8);
      this.stampSprite = this.add.image(0, 0, "stamp_seal").setDepth(10).setAlpha(0).setScale(0.5);
      this.input.on("pointerdown", (pointer) => {
        if (!this.isPlaying || !this.scannerRect) return;
        this.handleScannerClick(pointer.x, pointer.y);
      });
      this.layoutScene(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.onReadyCallback?.();
    }
    layoutScene(w, h) {
      if (!this.bg) return;
      this.bg.setPosition(w * 0.5, h * 0.5);
      const scaleX = w / 2048;
      const scaleY = h / 1024;
      const cover = Math.max(scaleX, scaleY) * 1.04;
      this.bg.setScale(cover);
    }
    setPlaying(playing) {
      this.isPlaying = playing;
    }
    setScannerRect(rect) {
      this.scannerRect = rect;
    }
    setCaseVisuals(mode, anomalies, tagged) {
      this.visualizerMode = mode;
      this.anomalies = anomalies;
      this.taggedIds = tagged;
    }
    setSignalClarity(clarity01) {
      this.signalClarity = import_phaser.default.Math.Clamp(clarity01, 0, 1);
    }
    triggerStampEffect(success) {
      const cx = this.scannerRect ? this.scannerRect.x + this.scannerRect.width * 0.5 : this.scale.width * 0.5;
      const cy = this.scannerRect ? this.scannerRect.y + this.scannerRect.height * 0.5 : this.scale.height * 0.5;
      this.pulseRings.push({
        x: cx,
        y: cy,
        r: 18,
        maxR: 150,
        alpha: 0.95,
        color: success ? 3003583 : 16007006
      });
      if (this.stampSprite) {
        this.tweens.killTweensOf(this.stampSprite);
        this.stampSprite.setPosition(cx, cy).setScale(0.75).setAlpha(0.95).setAngle(-12);
        if (!success) {
          this.stampSprite.setTint(16007006);
        } else {
          this.stampSprite.clearTint();
        }
        this.tweens.add({
          targets: this.stampSprite,
          scale: 0.44,
          angle: 0,
          duration: 180,
          ease: "Back.easeOut",
          onComplete: () => {
            this.tweens.add({
              targets: this.stampSprite,
              alpha: 0,
              duration: 520,
              delay: 260,
              ease: "Quad.easeOut"
            });
          }
        });
      }
    }
    triggerGrantCelebration() {
      const w = this.scale.width;
      const h = this.scale.height;
      for (let i = 0; i < 3; i++) {
        this.pulseRings.push({
          x: w * 0.5,
          y: h * 0.45,
          r: 20 + i * 24,
          maxR: Math.max(w, h) * 0.55,
          alpha: 0.8 - i * 0.18,
          color: i % 2 === 0 ? 16096779 : 3718648
        });
      }
    }
    handleScannerClick(px, py) {
      if (!this.scannerRect) return false;
      const r = this.scannerRect;
      if (px < r.x || px > r.x + r.width || py < r.y || py > r.y + r.height) {
        return false;
      }
      const cx = r.x + r.width * 0.5;
      const cy = r.y + r.height * 0.5;
      const rx = r.width * 0.44;
      const ry = r.height * 0.42;
      for (const a of this.anomalies) {
        const ax = cx + a.nx * rx;
        const ay = cy + a.ny * ry;
        const hitRadius = Math.max(36, Math.min(rx, ry) * a.radius * 1.45);
        const dist = import_phaser.default.Math.Distance.Between(px, py, ax, ay);
        if (dist <= hitRadius) {
          if (!this.taggedIds.has(a.id)) {
            this.taggedIds.add(a.id);
            this.pulseRings.push({
              x: ax,
              y: ay,
              r: 10,
              maxR: hitRadius * 1.6,
              alpha: 0.95,
              color: 3718648
            });
            this.onAnomalyTagged?.(a);
          }
          return true;
        }
      }
      return false;
    }
    stepSimulation(dtSec) {
      this.simTime += dtSec;
      this.renderFrame(dtSec);
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.05);
      this.simTime += dtSec;
      this.renderFrame(dtSec);
    }
    renderFrame(dtSec) {
      const w = this.scale.width;
      const h = this.scale.height;
      const t = this.simTime;
      if (this.bg) {
        this.bg.x = w * 0.5 + Math.sin(t * 0.14) * 10;
        this.bg.y = h * 0.5 + Math.cos(t * 0.11) * 7;
      }
      this.starGfx.clear();
      for (const s of this.stars) {
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        this.starGfx.fillStyle(13363455, alpha);
        this.starGfx.fillCircle(s.x * w, s.y * h, s.r);
      }
      const minDim = Math.min(w, h);
      const scaleUnit = minDim / 720;
      for (const b of this.bubbles) {
        const ox = Math.sin(t * 0.28 + b.phase) * 28;
        const oy = Math.cos(t * 0.22 + b.phase * 1.3) * 22;
        b.sprite.setPosition(b.baseX * w + ox, b.baseY * h + oy);
        const breath = 1 + 0.04 * Math.sin(t * 0.7 + b.phase);
        b.sprite.setScale(b.baseScale * scaleUnit * breath);
        b.sprite.setAlpha(b.baseAlpha * (this.isPlaying ? 0.58 : 0.95));
        b.sprite.setAngle(Math.sin(t * 0.16 + b.phase) * 6);
      }
      this.scannerGfx.clear();
      if (this.isPlaying && this.scannerRect && this.scannerRect.width > 40 && this.scannerRect.height > 40) {
        this.drawScanner(this.scannerRect, t);
      }
      this.effectGfx.clear();
      for (let i = this.pulseRings.length - 1; i >= 0; i--) {
        const p = this.pulseRings[i];
        p.r += (p.maxR - p.r) * Math.min(1, dtSec * 6.5) + 40 * dtSec;
        p.alpha -= dtSec * 1.45;
        if (p.alpha <= 0.02) {
          this.pulseRings.splice(i, 1);
          continue;
        }
        this.effectGfx.lineStyle(3, p.color, p.alpha);
        this.effectGfx.strokeCircle(p.x, p.y, p.r);
      }
    }
    drawScanner(rect, t) {
      const g = this.scannerGfx;
      const cx = rect.x + rect.width * 0.5;
      const cy = rect.y + rect.height * 0.5;
      const rx = rect.width * 0.44;
      const ry = rect.height * 0.42;
      const clarity = this.signalClarity;
      const noise = 1 - clarity;
      g.fillStyle(396319, 0.78);
      g.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 14);
      g.lineStyle(1.5, clarity > 0.65 ? 3003583 : 16096779, 0.55);
      g.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 14);
      g.lineStyle(1, 3718648, 0.12);
      for (let i = -2; i <= 2; i++) {
        g.lineBetween(rect.x + 12, cy + i * ry * 0.42, rect.x + rect.width - 12, cy + i * ry * 0.42);
        g.lineBetween(cx + i * rx * 0.45, rect.y + 12, cx + i * rx * 0.45, rect.y + rect.height - 12);
      }
      if (this.visualizerMode === "cmb_map") {
        this.drawCmbMap(g, cx, cy, rx, ry, t, clarity);
      } else if (this.visualizerMode === "horizon_cone") {
        this.drawHorizonCone(g, cx, cy, rx, ry, t, clarity);
      } else if (this.visualizerMode === "quantum_branch") {
        this.drawQuantumBranches(g, cx, cy, rx, ry, t, clarity);
      } else {
        this.drawLandscapeManifold(g, cx, cy, rx, ry, t, clarity);
      }
      for (const a of this.anomalies) {
        const ax = cx + a.nx * rx;
        const ay = cy + a.ny * ry;
        const rad = Math.min(rx, ry) * a.radius;
        const tagged = this.taggedIds.has(a.id);
        const visAlpha = tagged ? 0.95 : import_phaser.default.Math.Clamp(0.22 + clarity * 0.78, 0.22, 1);
        const pulse = 1 + 0.08 * Math.sin(t * 4.2);
        if (this.visualizerMode === "cmb_map") {
          g.fillStyle(1920728, visAlpha * 0.26);
          g.fillCircle(ax, ay, rad * 0.92);
          g.lineStyle(2.5, tagged ? 3003583 : 6809849, visAlpha * 0.95);
          g.strokeCircle(ax, ay, rad * pulse);
          g.lineStyle(1.5, tagged ? 10090212 : 16638023, visAlpha * 0.7);
          g.strokeCircle(ax, ay, rad * 0.65);
        } else {
          g.lineStyle(2.5, tagged ? 3003583 : 3718648, visAlpha);
          g.strokeCircle(ax, ay, rad * 0.72 * pulse);
          g.fillStyle(tagged ? 3003583 : 3718648, visAlpha * 0.18);
          g.fillCircle(ax, ay, rad * 0.55);
        }
        const b = rad * 0.88;
        g.lineStyle(2, tagged ? 3003583 : 16498468, visAlpha);
        g.lineBetween(ax - b, ay, ax - b * 0.65, ay);
        g.lineBetween(ax + b * 0.65, ay, ax + b, ay);
        g.lineBetween(ax, ay - b, ax, ay - b * 0.65);
        g.lineBetween(ax, ay + b * 0.65, ax, ay + b);
      }
      if (noise > 0.12) {
        const lines = Math.floor(noise * 24);
        for (let i = 0; i < lines; i++) {
          const sy = rect.y + 8 + (Math.sin(t * 23 + i * 7.3) * 0.5 + 0.5) * (rect.height - 16);
          const sx = rect.x + 8 + (Math.cos(t * 17 + i * 5.1) * 0.5 + 0.5) * (rect.width * 0.55);
          const sw = 24 + i * 37 % Math.max(40, Math.floor(rect.width * 0.35));
          g.lineStyle(1.5, i % 2 === 0 ? 16096779 : 16007006, noise * 0.55);
          g.lineBetween(sx, sy, Math.min(rect.x + rect.width - 8, sx + sw), sy);
        }
      }
      const sweepX = rect.x + t * 0.22 % 1 * rect.width;
      g.lineStyle(1.5, 3718648, 0.22 * clarity);
      g.lineBetween(sweepX, rect.y + 6, sweepX, rect.y + rect.height - 6);
    }
    drawCmbMap(g, cx, cy, rx, ry, t, clarity) {
      g.fillStyle(727613, 0.9);
      g.fillEllipse(cx, cy, rx * 2, ry * 1.9);
      const patches = 26;
      for (let i = 0; i < patches; i++) {
        const ang = i * 2.39996;
        const dist = Math.sqrt((i + 0.5) / patches) * 0.82;
        const px = cx + Math.cos(ang + t * 0.02) * rx * dist;
        const py = cy + Math.sin(ang + t * 0.02) * ry * 0.86 * dist;
        const pr = 10 + i % 5 * 6;
        const isWarm = i % 3 === 0;
        const col = isWarm ? 16096779 : i % 3 === 1 ? 3718648 : 6514417;
        g.fillStyle(col, (0.14 + clarity * 0.22) * (0.7 + 0.3 * Math.sin(t + i)));
        g.fillCircle(px, py, pr);
      }
      g.lineStyle(2, 3718648, 0.45);
      g.strokeEllipse(cx, cy, rx * 2, ry * 1.9);
    }
    drawHorizonCone(g, cx, cy, rx, ry, t, clarity) {
      const maxR = Math.min(rx, ry) * 0.92;
      g.lineStyle(1.5, 6583435, 0.32);
      g.strokeCircle(cx, cy, maxR * 1.05);
      g.fillStyle(959977, 0.1 + clarity * 0.08);
      g.fillCircle(cx, cy, maxR * 0.64);
      g.lineStyle(2.5, 3718648, 0.5 + clarity * 0.45);
      g.strokeCircle(cx, cy, maxR * 0.64);
      const waveR = t * 28 % (maxR * 0.64);
      g.lineStyle(1.2, 8246268, (1 - waveR / (maxR * 0.64)) * 0.5);
      g.strokeCircle(cx, cy, waveR);
      g.fillStyle(3003583, 0.95);
      g.fillCircle(cx, cy, 4);
      for (let i = 0; i < 16; i++) {
        const ang = i / 16 * Math.PI * 2 + t * 0.05;
        const inside = i < 10;
        const d = inside ? maxR * (0.22 + i % 4 * 0.1) : maxR * (0.8 + i % 3 * 0.1);
        g.fillStyle(inside ? 16498468 : 9741240, inside ? 0.55 + clarity * 0.4 : 0.25);
        g.fillCircle(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, inside ? 2.8 : 2.2);
      }
    }
    drawQuantumBranches(g, cx, cy, rx, ry, t, clarity) {
      const startX = cx - rx * 0.8;
      const endX = cx + rx * 0.82;
      const midX = cx - rx * 0.15;
      g.lineStyle(2.5, 3003583, 0.55 + clarity * 0.4);
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        const x = import_phaser.default.Math.Linear(startX, midX, u);
        const y = cy + Math.sin(u * Math.PI * 6 - t * 5) * (10 * clarity + 4);
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
      const branches = [-0.72, -0.28, 0.28, 0.72];
      const colors = [3718648, 3003583, 11032055, 16096779];
      branches.forEach((b, idx) => {
        g.lineStyle(2, colors[idx], 0.35 + clarity * 0.55);
        g.beginPath();
        for (let i = 0; i <= 28; i++) {
          const u = i / 28;
          const x = import_phaser.default.Math.Linear(midX, endX, u);
          const spread = Math.pow(u, 0.85) * ry * b;
          const ripple = Math.sin(u * Math.PI * 5 - t * 4 + idx) * (4 + (1 - u) * 5);
          const y = cy + spread + ripple;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokePath();
      });
    }
    drawLandscapeManifold(g, cx, cy, rx, ry, t, clarity) {
      const rows = 5;
      const cols = 16;
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1);
        const baseY = cy + (v - 0.5) * ry * 1.25;
        g.lineStyle(1.8, r % 2 === 0 ? 16096779 : 11032055, 0.35 + clarity * 0.45);
        g.beginPath();
        for (let c = 0; c <= cols; c++) {
          const u = c / cols;
          const x = cx + (u - 0.5) * rx * 1.75;
          const wave = Math.sin(u * Math.PI * 4 + t * 0.8 + r) * 14 + Math.cos(u * Math.PI * 7 - t * 0.5 + r * 1.7) * 8;
          const y = baseY + wave;
          if (c === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokePath();
      }
    }
  };

  // src/ui/DeskUI.ts
  var DeskUI = class {
    cb;
    modalCallback = null;
    sliderInputs = /* @__PURE__ */ new Map();
    sliderRows = /* @__PURE__ */ new Map();
    sliderStatuses = /* @__PURE__ */ new Map();
    // Cached DOM refs
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start-game");
    btnStartSkip = document.getElementById("btn-start-skip");
    hudBar = document.getElementById("hud-bar");
    deskGrid = document.getElementById("desk-grid");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutStepPill = document.getElementById("tut-step-pill");
    tutMsg = document.getElementById("tut-msg");
    btnTutNext = document.getElementById("btn-tut-next");
    btnTutSkip = document.getElementById("btn-tut-skip");
    hudTier = document.getElementById("hud-tier");
    hudRigorVal = document.getElementById("hud-rigor-val");
    hudRigorFill = document.getElementById("hud-rigor-fill");
    hudFunding = document.getElementById("hud-funding");
    hudCaseCount = document.getElementById("hud-case-count");
    btnMute = document.getElementById("btn-mute");
    btnGlossary = document.getElementById("btn-glossary");
    scannerPanel = document.getElementById("scanner-panel");
    scannerSlot = document.getElementById("scanner-slot");
    scannerModeLabel = document.getElementById("scanner-mode-label");
    clarityPill = document.getElementById("clarity-pill");
    scannerHint = document.getElementById("scanner-hint");
    anomalyLog = document.getElementById("anomaly-log");
    instrumentsPanel = document.getElementById("instruments-panel");
    slidersContainer = document.getElementById("sliders-container");
    driftStatusTag = document.getElementById("drift-status-tag");
    caseCode = document.getElementById("case-code");
    caseSource = document.getElementById("case-source");
    caseTitle = document.getElementById("case-title");
    caseSummary = document.getElementById("case-summary");
    caseBullets = document.getElementById("case-bullets");
    rulingPanel = document.getElementById("ruling-panel");
    modelGrid = document.getElementById("model-grid");
    scaleRow = document.getElementById("scale-row");
    peerReviewBox = document.getElementById("peer-review-box");
    peerReviewList = document.getElementById("peer-review-list");
    grantEvalBox = document.getElementById("grant-eval-box");
    submitHint = document.getElementById("submit-hint");
    btnSubmitRuling = document.getElementById("btn-submit-ruling");
    infoModal = document.getElementById("info-modal");
    modalBadge = document.getElementById("modal-badge");
    modalTitle = document.getElementById("modal-title");
    modalDeltas = document.getElementById("modal-deltas");
    modalBody = document.getElementById("modal-body");
    modalTakeaway = document.getElementById("modal-takeaway");
    btnModalOk = document.getElementById("btn-modal-ok");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    endModal = document.getElementById("end-modal");
    endBadge = document.getElementById("end-badge");
    endTitle = document.getElementById("end-title");
    endBody = document.getElementById("end-body");
    endStats = document.getElementById("end-stats");
    btnRestart = document.getElementById("btn-restart");
    vocabTooltip = document.getElementById("vocab-tooltip");
    ttTerm = document.getElementById("tt-term");
    ttDef = document.getElementById("tt-def");
    ttAnalogy = document.getElementById("tt-analogy");
    ttClose = document.getElementById("tt-close");
    constructor(callbacks) {
      this.cb = callbacks;
      this.buildModelCards();
      this.buildGlossaryModal();
      this.bindEvents();
    }
    setSceneReady(tutorialDoneBefore) {
      this.btnStart.disabled = false;
      this.btnStart.textContent = tutorialDoneBefore ? "Start" : "Start Tutorial";
      this.btnStartSkip.classList.remove("hidden");
      this.btnStartSkip.textContent = tutorialDoneBefore ? "Replay Tutorial" : "Skip Tutorial";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onStartGame(false);
      });
      this.btnStartSkip.addEventListener("click", () => {
        this.cb.onUiClick();
        const isReplay = this.btnStartSkip.textContent?.includes("Replay") ?? false;
        this.cb.onStartGame(!isReplay);
      });
      this.btnTutNext.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onTutorialAdvance();
      });
      this.btnTutSkip.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onTutorialSkip();
      });
      this.btnMute.addEventListener("click", () => {
        this.cb.onToggleMute();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.cb.onUiClick();
        this.openGlossary();
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.cb.onUiClick();
        this.glossaryModal.classList.add("hidden");
      });
      this.btnModalOk.addEventListener("click", () => {
        this.cb.onUiClick();
        this.infoModal.classList.add("hidden");
        const fn = this.modalCallback;
        this.modalCallback = null;
        fn?.();
      });
      this.btnRestart.addEventListener("click", () => {
        this.cb.onUiClick();
        this.endModal.classList.add("hidden");
        this.cb.onRestart();
      });
      this.btnSubmitRuling.addEventListener("click", () => {
        this.cb.onSubmitRuling();
      });
      this.scannerSlot.addEventListener("pointerdown", (e) => {
        this.cb.onScannerClick(e.clientX, e.clientY);
      });
      this.scaleRow.querySelectorAll(".scale-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.cb.onUiClick();
          const rating = btn.dataset.rating;
          this.scaleRow.querySelectorAll(".scale-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          this.cb.onSelectTestability(rating);
        });
      });
      this.grantEvalBox.querySelectorAll(".grant-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.cb.onUiClick();
          const action = btn.dataset.grant;
          this.grantEvalBox.querySelectorAll(".grant-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          this.cb.onSelectGrantAction(action);
        });
      });
      document.addEventListener("click", (e) => {
        const target = e.target;
        if (!target) return;
        const chip = target.closest(".vocab-chip");
        if (chip && chip.dataset.term) {
          e.stopPropagation();
          this.cb.onUiClick();
          this.showVocabTooltip(chip.dataset.term, chip);
          return;
        }
        if (!target.closest("#vocab-tooltip")) {
          this.hideVocabTooltip();
        }
      });
      this.ttClose.addEventListener("click", () => this.hideVocabTooltip());
    }
    buildModelCards() {
      this.modelGrid.innerHTML = "";
      for (const m of MODEL_LIST) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "model-card";
        btn.dataset.model = m.id;
        btn.innerHTML = `
        <img src="${m.badgeUrl}" alt="${m.shortName}">
        <div>
          <div class="model-card-name">${m.name}</div>
          <div class="model-card-tag">${m.tagline}</div>
        </div>
      `;
        btn.addEventListener("click", () => {
          this.cb.onUiClick();
          this.modelGrid.querySelectorAll(".model-card").forEach((c) => c.classList.remove("selected"));
          btn.classList.add("selected");
          this.cb.onSelectModel(m.id);
        });
        this.modelGrid.appendChild(btn);
      }
    }
    buildGlossaryModal() {
      this.glossaryList.innerHTML = "";
      for (const entry of Object.values(GLOSSARY)) {
        const div = document.createElement("div");
        div.className = "glossary-entry";
        div.innerHTML = `
        <h4>${entry.term}</h4>
        <p>${entry.shortDef}</p>
        <div class="glossary-analogy">Everyday analogy: ${entry.analogy}</div>
      `;
        this.glossaryList.appendChild(div);
      }
    }
    showPlayingUI() {
      this.titleOverlay.classList.add("hidden");
      this.endModal.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.deskGrid.classList.remove("hidden");
    }
    getScannerViewportRect() {
      if (this.deskGrid.classList.contains("hidden")) return null;
      const r = this.scannerSlot.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return null;
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    }
    updateHud(opts) {
      const tierInfo = GRANT_TIERS.find((t) => t.tier === opts.tier) ?? GRANT_TIERS[0];
      this.hudTier.textContent = `${tierInfo.badge} \xB7 ${tierInfo.name}`;
      const rigorClamped = Math.max(0, Math.min(100, Math.round(opts.rigor)));
      this.hudRigorVal.textContent = `${rigorClamped}%`;
      this.hudRigorFill.style.width = `${rigorClamped}%`;
      this.hudRigorFill.classList.toggle("low", rigorClamped < 35);
      this.hudFunding.textContent = `$${opts.fundingK}k / $${TENURE_GOAL_K}k`;
      this.hudCaseCount.textContent = `${Math.min(opts.caseIndex + 1, opts.totalCases)} / ${opts.totalCases}`;
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
    }
    renderSliders(sliders, currentTier) {
      this.slidersContainer.innerHTML = "";
      this.sliderInputs.clear();
      this.sliderRows.clear();
      this.sliderStatuses.clear();
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      this.driftStatusTag.textContent = isCoarse ? "Drag or tap \u2212/+ to hold green" : "Drag or Q/A, W/S, E/D";
      for (const s of sliders) {
        if (s.unlockedAtTier > currentTier) continue;
        const row = document.createElement("div");
        row.className = "slider-row in-zone";
        const leftPct = s.targetMin;
        const widthPct = s.targetMax - s.targetMin;
        row.innerHTML = `
        <div class="slider-head">
          <span>
            <button type="button" class="vocab-chip" data-term="${s.tooltipTerm}">${s.name}</button>
          </span>
          <span class="slider-status">LOCKED</span>
        </div>
        <div class="slider-controls">
          <button type="button" class="nudge-btn" data-dir="-1" aria-label="Decrease ${s.name}">\u2212</button>
          <div class="slider-track-wrap">
            <div class="slider-green-zone" style="left:${leftPct}%; width:${widthPct}%;"></div>
            <input type="range" class="inst-slider" min="0" max="100" step="0.5" value="${s.value}" aria-label="${s.name}">
          </div>
          <button type="button" class="nudge-btn" data-dir="1" aria-label="Increase ${s.name}">+</button>
        </div>
      `;
        const input = row.querySelector("input");
        const status = row.querySelector(".slider-status");
        input.addEventListener("input", () => {
          this.cb.onSliderInput(s.id, Number(input.value));
        });
        row.querySelectorAll(".nudge-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const dir = Number(btn.dataset.dir);
            const next = Math.max(0, Math.min(100, Number(input.value) + dir * 8));
            input.value = String(next);
            this.cb.onSliderInput(s.id, next);
          });
        });
        this.slidersContainer.appendChild(row);
        this.sliderInputs.set(s.id, input);
        this.sliderRows.set(s.id, row);
        this.sliderStatuses.set(s.id, status);
      }
    }
    syncSliders(sliders, clarityPct) {
      for (const s of sliders) {
        const input = this.sliderInputs.get(s.id);
        const row = this.sliderRows.get(s.id);
        const status = this.sliderStatuses.get(s.id);
        if (!input || !row || !status) continue;
        input.value = String(Math.round(s.value * 2) / 2);
        row.classList.toggle("in-zone", s.inZone);
        row.classList.toggle("drifting", !s.inZone);
        status.textContent = s.inZone ? `OPTIMAL (${Math.round(s.value)})` : s.value < s.targetMin ? `DRIFT LOW (${Math.round(s.value)})` : `DRIFT HIGH (${Math.round(s.value)})`;
      }
      const rounded = Math.round(clarityPct);
      this.clarityPill.textContent = `CLARITY ${rounded}%`;
      this.clarityPill.classList.toggle("warn", rounded < 60);
    }
    renderCase(dossier, tier) {
      this.caseCode.textContent = dossier.caseNumber;
      this.caseSource.textContent = dossier.sourceLab;
      this.caseTitle.textContent = dossier.title;
      this.caseSummary.innerHTML = this.formatVocabMarkup(dossier.summaryMarkup);
      this.caseBullets.innerHTML = dossier.evidenceBullets.map((b) => `<li>${this.formatVocabMarkup(b)}</li>`).join("");
      const modeLabels = {
        cmb_map: "LIVE CMB SKY-MAP SCANNER",
        horizon_cone: "COSMIC HORIZON LIGHT-CONE",
        quantum_branch: "QUANTUM DECOHERENCE INTERFEROMETER",
        landscape_manifold: "THEORETICAL LANDSCAPE MANIFOLD"
      };
      this.scannerModeLabel.textContent = modeLabels[dossier.visualizerMode];
      this.scannerHint.textContent = dossier.visualizerMode === "cmb_map" ? "Balance sliders in green zone, then tap the circular CMB bruise ring!" : "Balance sliders for clarity, then tap the glowing anomaly marker to inspect.";
      this.anomalyLog.classList.add("hidden");
      this.anomalyLog.textContent = "";
      this.modelGrid.querySelectorAll(".model-card").forEach((c) => c.classList.remove("selected"));
      this.scaleRow.querySelectorAll(".scale-btn").forEach((b) => b.classList.remove("selected"));
      this.grantEvalBox.querySelectorAll(".grant-btn").forEach((b) => b.classList.remove("selected"));
      if (tier >= 2 && dossier.peerReviewChecklist && dossier.peerReviewChecklist.length > 0) {
        this.peerReviewBox.classList.remove("hidden");
        this.peerReviewList.innerHTML = "";
        for (const item of dossier.peerReviewChecklist) {
          const label = document.createElement("label");
          label.className = "pr-item";
          label.innerHTML = `
          <input type="checkbox" data-pr="${item.id}">
          <span><strong>${item.label}</strong> \u2014 <span style="color:var(--text-dim); font-size:12px;">${item.detail}</span></span>
        `;
          const cb = label.querySelector("input");
          cb.addEventListener("change", () => {
            this.cb.onUiClick();
            this.cb.onTogglePeerReview(item.id, cb.checked);
          });
          this.peerReviewList.appendChild(label);
        }
      } else {
        this.peerReviewBox.classList.add("hidden");
      }
      if (tier >= 3 && dossier.correctGrantAction) {
        this.grantEvalBox.classList.remove("hidden");
      } else {
        this.grantEvalBox.classList.add("hidden");
      }
      this.setSubmitEnabled(false, "Select a model and testability rating to stamp your ruling.");
    }
    showAnomalyTagged(label, clueText) {
      this.anomalyLog.classList.remove("hidden");
      this.anomalyLog.innerHTML = `<strong>TAGGED: ${label}</strong> \u2014 ${clueText}`;
    }
    setSubmitEnabled(enabled, hint) {
      this.btnSubmitRuling.disabled = !enabled;
      this.submitHint.textContent = hint;
    }
    updateTutorial(active, step) {
      this.scannerPanel.classList.remove("spotlight-pulse");
      this.instrumentsPanel.classList.remove("spotlight-pulse");
      this.rulingPanel.classList.remove("spotlight-pulse");
      if (!active) {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      this.tutorialBanner.classList.remove("hidden");
      this.tutStepPill.textContent = `TUTORIAL ${step}/4`;
      if (step === 1) {
        this.tutMsg.textContent = 'Welcome, Referee! Read the dossier (tap dotted blue terms anytime for plain-language definitions), then click "Next".';
        this.btnTutNext.classList.remove("hidden");
        this.btnTutNext.textContent = "Next";
      } else if (step === 2) {
        this.tutMsg.textContent = "Your instruments actively drift! Move BOTH sliders into their green optimal zones to clear scanner static.";
        this.btnTutNext.classList.add("hidden");
        this.instrumentsPanel.classList.add("spotlight-pulse");
      } else if (step === 3) {
        this.tutMsg.textContent = "Nice calibration! Now tap/click the glowing circular CMB bruise ring inside the Live Scanner to tag the evidence.";
        this.btnTutNext.classList.add("hidden");
        this.scannerPanel.classList.add("spotlight-pulse");
      } else if (step === 4) {
        this.tutMsg.textContent = 'Great scan! Now pick "Eternal Inflation Bubbles" + "Testable Hypothesis" on the right, then click "Stamp Ruling".';
        this.btnTutNext.classList.add("hidden");
        this.rulingPanel.classList.add("spotlight-pulse");
      }
    }
    showWizard(topic, onClose) {
      this.modalBadge.textContent = topic.badge;
      this.modalTitle.textContent = topic.title;
      this.modalDeltas.classList.add("hidden");
      this.modalBody.textContent = topic.body;
      this.modalTakeaway.classList.remove("hidden");
      this.modalTakeaway.textContent = `Key Rule: ${topic.keyTakeaway}`;
      this.btnModalOk.textContent = "Understood";
      this.modalCallback = onClose ?? null;
      this.infoModal.classList.remove("hidden");
    }
    showRulingFeedback(opts) {
      this.modalBadge.textContent = opts.perfect ? "PEER REVIEW ACCEPTED" : "REFEREE CORRECTION";
      this.modalTitle.textContent = opts.title;
      this.modalDeltas.classList.remove("hidden");
      const rigorSign = opts.rigorDelta >= 0 ? `+${opts.rigorDelta}` : `${opts.rigorDelta}`;
      const fundSign = opts.fundingDeltaK >= 0 ? `+$${opts.fundingDeltaK}k` : `$0k`;
      this.modalDeltas.innerHTML = `
      <span class="delta-chip ${opts.rigorDelta < 0 ? "neg" : ""}">Rigor ${rigorSign}%</span>
      <span class="delta-chip ${opts.fundingDeltaK <= 0 ? "neg" : ""}">Grant ${fundSign}</span>
    `;
      this.modalBody.textContent = opts.body;
      this.modalTakeaway.classList.remove("hidden");
      this.modalTakeaway.textContent = opts.takeaway;
      this.btnModalOk.textContent = "Next Dossier";
      this.modalCallback = opts.onClose;
      this.infoModal.classList.remove("hidden");
    }
    showEndScreen(opts) {
      this.endBadge.textContent = opts.victory ? "TENURE AWARDED" : "FUNDING SUSPENDED";
      this.endTitle.textContent = opts.victory ? "Frontier Cosmology Chair Achieved!" : "Rigor Gauge Depleted";
      this.endBody.textContent = opts.victory ? "Your honest separation of proven physics, testable hypotheses, and frontier speculation earned full peer-reviewed observatory funding!" : "Too many unverified claims slipped past review. Re-calibrate your instruments, check the glossary clues, and try a fresh review cycle!";
      this.endStats.innerHTML = `
      <span class="delta-chip">Funding: $${opts.fundingK}k</span>
      <span class="delta-chip">Best: $${opts.bestFundingK}k</span>
      <span class="delta-chip">Cases Reviewed: ${opts.casesSolved}</span>
    `;
      this.endModal.classList.remove("hidden");
    }
    openGlossary() {
      this.glossaryModal.classList.remove("hidden");
    }
    formatVocabMarkup(text) {
      return text.replace(/\[\[([^\]]+)\]\]/g, (_m, term) => {
        if (GLOSSARY[term]) {
          return `<button type="button" class="vocab-chip" data-term="${term}">${term}</button>`;
        }
        return term;
      });
    }
    showVocabTooltip(term, anchor) {
      const entry = GLOSSARY[term];
      if (!entry) return;
      this.ttTerm.textContent = entry.term;
      this.ttDef.textContent = entry.shortDef;
      this.ttAnalogy.textContent = `Analogy: ${entry.analogy}`;
      this.vocabTooltip.classList.remove("hidden");
      const rect = anchor.getBoundingClientRect();
      const ttRect = this.vocabTooltip.getBoundingClientRect();
      let left = rect.left;
      let top = rect.bottom + 8;
      if (left + ttRect.width > window.innerWidth - 12) {
        left = window.innerWidth - ttRect.width - 12;
      }
      if (left < 12) left = 12;
      if (top + ttRect.height > window.innerHeight - 12) {
        top = Math.max(12, rect.top - ttRect.height - 8);
      }
      this.vocabTooltip.style.left = `${left}px`;
      this.vocabTooltip.style.top = `${top}px`;
    }
    hideVocabTooltip() {
      this.vocabTooltip.classList.add("hidden");
    }
  };

  // src/main.ts
  var SAVE_KEY = "multiverse_desk_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestFundingK: 0,
    casesCompletedTotal: 0,
    highestTierUnlocked: 1,
    tutorialDone: false,
    muted: false
  };
  function createInitialSliders() {
    return [
      {
        id: "cmb",
        name: "CMB Polarization Filter",
        shortLabel: "CMB Filter",
        tooltipTerm: "CMB",
        value: 30,
        targetMin: 38,
        targetMax: 62,
        driftPhase: 0.4,
        driftSpeed: 0.72,
        driftAmplitude: 5.5,
        unlockedAtTier: 1,
        inZone: false
      },
      {
        id: "vacuum",
        name: "Vacuum Decay Calibrator",
        shortLabel: "Vacuum Cal",
        tooltipTerm: "False Vacuum",
        value: 72,
        targetMin: 38,
        targetMax: 62,
        driftPhase: 2.1,
        driftSpeed: 0.58,
        driftAmplitude: 5,
        unlockedAtTier: 1,
        inZone: false
      },
      {
        id: "decoherence",
        name: "Decoherence Dampener",
        shortLabel: "Decoherence",
        tooltipTerm: "Decoherence",
        value: 50,
        targetMin: 38,
        targetMax: 62,
        driftPhase: 4,
        driftSpeed: 0.86,
        driftAmplitude: 6.2,
        unlockedAtTier: 2,
        inZone: true
      }
    ];
  }
  var MultiverseDeskApp = class {
    scene;
    phaserGame;
    ui;
    audio;
    saveData = { ...DEFAULT_SAVE };
    screen = "title";
    paused = false;
    rigor = 75;
    fundingK = 0;
    tier = 1;
    caseIndex = 0;
    casesSolved = 0;
    signalClarity = 0.55;
    tutorialActive = false;
    tutorialStep = 0;
    shownWizards = /* @__PURE__ */ new Set();
    sliders = createInitialSliders();
    taggedAnomalies = /* @__PURE__ */ new Set();
    selectedModel = null;
    selectedTestability = null;
    peerReviewChecks = /* @__PURE__ */ new Map();
    selectedGrantAction = null;
    simClock = 0;
    lastRafMs = 0;
    driftWarnCooldown = 0;
    keysHeld = /* @__PURE__ */ new Set();
    constructor() {
      this.audio = new DeskAudio(false);
      this.scene = new CosmosScene();
      this.ui = new DeskUI({
        onStartGame: (skipTut) => this.startGame(skipTut),
        onSliderInput: (id, val) => this.setSliderValue(id, val, true),
        onSelectModel: (m) => {
          this.selectedModel = m;
          this.refreshSubmitState();
        },
        onSelectTestability: (r) => {
          this.selectedTestability = r;
          this.refreshSubmitState();
        },
        onTogglePeerReview: (itemId, checked) => {
          this.peerReviewChecks.set(itemId, checked);
        },
        onSelectGrantAction: (action) => {
          this.selectedGrantAction = action;
          this.refreshSubmitState();
        },
        onSubmitRuling: () => this.submitRuling(),
        onScannerClick: (cx, cy) => {
          this.audio.unlockAndStartBgm();
          this.scene.handleScannerClick(cx, cy);
        },
        onTutorialAdvance: () => {
          if (this.tutorialActive && this.tutorialStep === 1) {
            this.tutorialStep = 2;
            this.ui.updateTutorial(true, 2);
          }
        },
        onTutorialSkip: () => {
          this.tutorialActive = false;
          this.tutorialStep = 0;
          this.saveData.tutorialDone = true;
          void saveState(SAVE_KEY, this.saveData);
          this.ui.updateTutorial(false, 0);
        },
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.saveData.muted = muted;
          this.ui.setMuteLabel(muted);
          void saveState(SAVE_KEY, this.saveData);
        },
        onRestart: () => this.startGame(true),
        onUiClick: () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
        }
      });
      this.scene.setCallbacks({
        onAnomalyTagged: (anomaly) => this.handleAnomalyTagged(anomaly),
        onReady: () => {
          this.ui.setSceneReady(this.saveData.tutorialDone);
          this.syncScannerRect();
        }
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#050a18",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      this.bindKeyboardAndResize();
      this.registerWindowHandle();
      void this.hydrateSave();
      this.lastRafMs = performance.now();
      requestAnimationFrame((now) => this.tickRaf(now));
    }
    async hydrateSave() {
      try {
        const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.saveData = {
            ...DEFAULT_SAVE,
            ...loaded,
            bestFundingK: Number.isFinite(loaded.bestFundingK) ? loaded.bestFundingK : 0,
            casesCompletedTotal: Number.isFinite(loaded.casesCompletedTotal) ? loaded.casesCompletedTotal : 0,
            highestTierUnlocked: loaded.highestTierUnlocked === 2 || loaded.highestTierUnlocked === 3 ? loaded.highestTierUnlocked : 1,
            tutorialDone: Boolean(loaded.tutorialDone),
            muted: Boolean(loaded.muted)
          };
        }
      } catch {
        this.saveData = { ...DEFAULT_SAVE };
      }
      if (this.saveData.muted) {
        this.audio.toggleMute();
      }
      this.ui.setMuteLabel(this.audio.isMuted());
      registerAutoSave(() => this.saveData, { intervalMs: 12e3, key: SAVE_KEY });
    }
    bindKeyboardAndResize() {
      window.addEventListener("resize", () => this.syncScannerRect());
      window.addEventListener("scroll", () => this.syncScannerRect(), true);
      window.addEventListener("keydown", (e) => {
        const k = e.key.toLowerCase();
        if (this.screen === "title" && (k === "enter" || k === " ")) {
          e.preventDefault();
          this.startGame(false);
          return;
        }
        this.keysHeld.add(k);
      });
      window.addEventListener("keyup", (e) => {
        this.keysHeld.delete(e.key.toLowerCase());
      });
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
    syncScannerRect() {
      const rect = this.ui.getScannerViewportRect();
      this.scene.setScannerRect(rect);
    }
    startGame(skipTutorial = false) {
      this.audio.unlockAndStartBgm();
      this.screen = "playing";
      this.paused = false;
      this.rigor = 75;
      this.fundingK = 0;
      this.tier = 1;
      this.caseIndex = 0;
      this.casesSolved = 0;
      this.shownWizards.clear();
      this.sliders = createInitialSliders();
      this.tutorialActive = !skipTutorial;
      this.tutorialStep = this.tutorialActive ? 1 : 0;
      this.ui.showPlayingUI();
      this.scene.setPlaying(true);
      this.ui.renderSliders(this.sliders, this.tier);
      this.loadCurrentCase();
      this.ui.updateTutorial(this.tutorialActive, this.tutorialStep);
      this.syncHud();
      requestAnimationFrame(() => this.syncScannerRect());
    }
    loadCurrentCase() {
      const dossier = CASES[this.caseIndex];
      if (!dossier) return;
      this.taggedAnomalies = /* @__PURE__ */ new Set();
      this.selectedModel = null;
      this.selectedTestability = null;
      this.peerReviewChecks.clear();
      this.selectedGrantAction = null;
      this.ui.renderCase(dossier, this.tier);
      this.scene.setCaseVisuals(dossier.visualizerMode, dossier.anomalies, this.taggedAnomalies);
      this.syncHud();
      requestAnimationFrame(() => this.syncScannerRect());
      if (dossier.wizardTrigger && !this.shownWizards.has(dossier.wizardTrigger)) {
        const topic = WIZARDS[dossier.wizardTrigger];
        if (topic) {
          this.shownWizards.add(dossier.wizardTrigger);
          this.paused = true;
          this.ui.showWizard(topic, () => {
            this.paused = false;
          });
        }
      }
    }
    setSliderValue(id, value, fromUser = false) {
      const s = this.sliders.find((item) => item.id === id);
      if (!s) return;
      s.value = Math.max(0, Math.min(100, value));
      s.inZone = s.value >= s.targetMin && s.value <= s.targetMax;
      if (fromUser) {
        this.audio.unlockAndStartBgm();
        this.audio.playSliderTick();
      }
      this.recomputeSignalClarity();
      this.ui.syncSliders(this.sliders, this.signalClarity * 100);
      if (this.tutorialActive && this.tutorialStep === 2) {
        const activeSliders = this.sliders.filter((item) => item.unlockedAtTier <= this.tier);
        if (activeSliders.every((item) => item.inZone)) {
          this.tutorialStep = 3;
          this.audio.playAnomalyTag();
          this.ui.updateTutorial(true, 3);
        }
      }
    }
    handleAnomalyTagged(anomaly) {
      this.audio.playAnomalyTag();
      this.ui.showAnomalyTagged(anomaly.label, anomaly.clueText);
      if (this.tutorialActive && this.tutorialStep === 3) {
        this.tutorialStep = 4;
        this.ui.updateTutorial(true, 4);
      }
      this.refreshSubmitState();
    }
    refreshSubmitState() {
      const dossier = CASES[this.caseIndex];
      if (!dossier) return;
      const needsGrant = this.tier >= 3 && Boolean(dossier.correctGrantAction);
      const ready = this.selectedModel !== null && this.selectedTestability !== null && (!needsGrant || this.selectedGrantAction !== null);
      if (!this.selectedModel) {
        this.ui.setSubmitEnabled(false, "Step 1: Select the matching Multiverse Model.");
      } else if (!this.selectedTestability) {
        this.ui.setSubmitEnabled(false, "Step 2: Rate its Scientific Testability honestly.");
      } else if (needsGrant && !this.selectedGrantAction) {
        this.ui.setSubmitEnabled(false, "Step 4: Choose a Grant Chair Funding Decision.");
      } else {
        const scanBonus = this.taggedAnomalies.size > 0 ? "Anomaly tagged (+bonus rigor) \u2014 ready to stamp!" : "Ready to stamp! (Tip: tap the glowing scanner anomaly for bonus rigor)";
        this.ui.setSubmitEnabled(ready, scanBonus);
      }
    }
    submitRuling() {
      const dossier = CASES[this.caseIndex];
      if (!dossier || !this.selectedModel || !this.selectedTestability) return;
      this.audio.unlockAndStartBgm();
      const modelCorrect = this.selectedModel === dossier.correctModel;
      const testabilityCorrect = this.selectedTestability === dossier.correctTestability;
      let peerReviewScore = 1;
      if (this.tier >= 2 && dossier.peerReviewChecklist && dossier.peerReviewChecklist.length > 0) {
        let matches = 0;
        for (const item of dossier.peerReviewChecklist) {
          const checked = this.peerReviewChecks.get(item.id) ?? false;
          if (checked === item.shouldCheck) matches++;
        }
        peerReviewScore = matches / dossier.peerReviewChecklist.length;
      }
      let grantCorrect = true;
      if (this.tier >= 3 && dossier.correctGrantAction) {
        grantCorrect = this.selectedGrantAction === dossier.correctGrantAction;
      }
      const coreCorrect = modelCorrect && testabilityCorrect;
      const perfect = coreCorrect && peerReviewScore >= 1 && grantCorrect;
      const scanBonus = this.taggedAnomalies.size > 0 ? 5 : 0;
      const clarityBonus = this.signalClarity >= 0.7 ? 5 : 0;
      let rigorDelta = 0;
      let fundingDeltaK = 0;
      if (perfect) {
        rigorDelta = 12 + scanBonus;
        fundingDeltaK = dossier.grantRewardK + clarityBonus * 4;
        this.audio.playStamp();
      } else if (coreCorrect) {
        rigorDelta = 6 + scanBonus;
        fundingDeltaK = Math.round(dossier.grantRewardK * 0.72);
        this.audio.playStamp();
      } else if (modelCorrect || testabilityCorrect) {
        rigorDelta = -12;
        fundingDeltaK = Math.round(dossier.grantRewardK * 0.25);
        this.audio.playError();
      } else {
        rigorDelta = -24;
        fundingDeltaK = 0;
        this.audio.playError();
      }
      this.rigor = Math.max(0, Math.min(100, this.rigor + rigorDelta));
      this.fundingK += fundingDeltaK;
      this.casesSolved += 1;
      if (this.tutorialActive) {
        this.tutorialActive = false;
        this.tutorialStep = 0;
        this.saveData.tutorialDone = true;
        this.ui.updateTutorial(false, 0);
      }
      this.scene.triggerStampEffect(coreCorrect);
      this.syncHud();
      this.saveData.bestFundingK = Math.max(this.saveData.bestFundingK, this.fundingK);
      this.saveData.casesCompletedTotal += 1;
      const prevTier = this.tier;
      if (this.fundingK >= 600) this.tier = 3;
      else if (this.fundingK >= 250) this.tier = 2;
      if (this.tier > this.saveData.highestTierUnlocked) {
        this.saveData.highestTierUnlocked = this.tier;
      }
      void saveState(SAVE_KEY, this.saveData);
      const feedbackTitle = perfect ? "Rigorous Peer-Reviewed Ruling!" : coreCorrect ? "Core Ruling Accepted (Minor Workflow Note)" : "Ruling Needs Scientific Revision";
      const takeaway = coreCorrect ? `Signal Clarity: ${Math.round(this.signalClarity * 100)}% \xB7 Anomalies Tagged: ${this.taggedAnomalies.size}` : "Tip: Check the evidence bullets and tap dotted blue glossary terms to separate proven measurements from speculation.";
      this.paused = true;
      this.ui.showRulingFeedback({
        perfect: coreCorrect,
        title: feedbackTitle,
        body: coreCorrect ? dossier.explanationCorrect : dossier.explanationWrong,
        rigorDelta,
        fundingDeltaK,
        takeaway,
        onClose: () => {
          this.paused = false;
          this.advanceAfterRuling(prevTier);
        }
      });
    }
    advanceAfterRuling(prevTier) {
      if (this.rigor <= 0) {
        this.screen = "gameover";
        this.scene.setPlaying(false);
        this.ui.showEndScreen({
          victory: false,
          fundingK: this.fundingK,
          bestFundingK: this.saveData.bestFundingK,
          casesSolved: this.casesSolved,
          rigor: this.rigor
        });
        return;
      }
      if (this.fundingK >= TENURE_GOAL_K || this.caseIndex + 1 >= CASES.length) {
        this.screen = "victory";
        this.audio.playGrant();
        this.scene.triggerGrantCelebration();
        this.scene.setPlaying(false);
        this.ui.showEndScreen({
          victory: true,
          fundingK: this.fundingK,
          bestFundingK: this.saveData.bestFundingK,
          casesSolved: this.casesSolved,
          rigor: this.rigor
        });
        return;
      }
      this.caseIndex += 1;
      if (this.tier > prevTier) {
        this.audio.playGrant();
        this.scene.triggerGrantCelebration();
        this.ui.renderSliders(this.sliders, this.tier);
        const wizardId = this.tier === 2 ? "tier2_peer_review" : "tier3_grant_eval";
        const topic = WIZARDS[wizardId];
        if (topic && !this.shownWizards.has(wizardId)) {
          this.shownWizards.add(wizardId);
          this.paused = true;
          this.ui.showWizard(topic, () => {
            this.paused = false;
            this.loadCurrentCase();
          });
          return;
        }
      }
      this.loadCurrentCase();
    }
    recomputeSignalClarity() {
      const active = this.sliders.filter((s) => s.unlockedAtTier <= this.tier);
      if (active.length === 0) {
        this.signalClarity = 1;
        return;
      }
      let total = 0;
      for (const s of active) {
        const center = (s.targetMin + s.targetMax) * 0.5;
        const halfSpan = (s.targetMax - s.targetMin) * 0.5;
        const dist = Math.abs(s.value - center);
        if (dist <= halfSpan) {
          total += 1;
        } else {
          total += Math.max(0, 1 - (dist - halfSpan) / 36);
        }
      }
      this.signalClarity = total / active.length;
      this.scene.setSignalClarity(this.signalClarity);
    }
    syncHud() {
      this.ui.updateHud({
        rigor: this.rigor,
        fundingK: this.fundingK,
        tier: this.tier,
        caseIndex: this.caseIndex,
        totalCases: CASES.length
      });
    }
    stepSimulation(dtSec) {
      if (this.screen !== "playing" || this.paused) return;
      this.simClock += dtSec;
      this.driftWarnCooldown = Math.max(0, this.driftWarnCooldown - dtSec);
      const keySpeed = 42 * dtSec;
      if (this.keysHeld.has("q") || this.keysHeld.has("arrowright")) {
        this.sliders[0].value = Math.min(100, this.sliders[0].value + keySpeed);
      }
      if (this.keysHeld.has("a") || this.keysHeld.has("arrowleft")) {
        this.sliders[0].value = Math.max(0, this.sliders[0].value - keySpeed);
      }
      if (this.keysHeld.has("w") || this.keysHeld.has("arrowup")) {
        this.sliders[1].value = Math.min(100, this.sliders[1].value + keySpeed);
      }
      if (this.keysHeld.has("s") || this.keysHeld.has("arrowdown")) {
        this.sliders[1].value = Math.max(0, this.sliders[1].value - keySpeed);
      }
      if (this.tier >= 2) {
        if (this.keysHeld.has("e")) {
          this.sliders[2].value = Math.min(100, this.sliders[2].value + keySpeed);
        }
        if (this.keysHeld.has("d")) {
          this.sliders[2].value = Math.max(0, this.sliders[2].value - keySpeed);
        }
      }
      const driftScale = this.tutorialActive ? 0.35 : 0.72 + (this.tier - 1) * 0.22;
      let anyOut = false;
      for (const s of this.sliders) {
        if (s.unlockedAtTier > this.tier) continue;
        const wave = Math.sin(this.simClock * s.driftSpeed + s.driftPhase) * s.driftAmplitude + Math.cos(this.simClock * (s.driftSpeed * 1.63) + s.driftPhase * 0.7) * (s.driftAmplitude * 0.45);
        s.value = Math.max(0, Math.min(100, s.value + wave * driftScale * dtSec));
        s.inZone = s.value >= s.targetMin && s.value <= s.targetMax;
        if (!s.inZone) anyOut = true;
      }
      this.recomputeSignalClarity();
      this.ui.syncSliders(this.sliders, this.signalClarity * 100);
      if (anyOut && this.signalClarity < 0.42 && this.driftWarnCooldown <= 0 && !this.tutorialActive) {
        this.audio.playDriftWarn();
        this.driftWarnCooldown = 4.5;
      }
    }
    tickRaf(nowMs) {
      const dtSec = Math.min((nowMs - this.lastRafMs) / 1e3, 0.05);
      this.lastRafMs = nowMs;
      this.stepSimulation(dtSec);
      requestAnimationFrame((next) => this.tickRaf(next));
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          const tierInfo = GRANT_TIERS.find((t) => t.tier === self.tier) ?? GRANT_TIERS[0];
          return {
            screen: self.screen,
            score: self.fundingK,
            fundingK: self.fundingK,
            rigor: Math.round(self.rigor),
            tier: self.tier,
            caseIndex: self.caseIndex,
            casesSolved: self.casesSolved,
            signalClarity: Math.round(self.signalClarity * 100),
            tutorialStep: self.tutorialStep,
            tutorialActive: self.tutorialActive,
            taggedAnomalies: self.taggedAnomalies.size,
            lives: Math.max(0, Math.ceil(self.rigor / 25)),
            player: {
              role: "Frontier-Cosmology Referee",
              tierName: tierInfo.name
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
            self.scene.stepSimulation(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startGame(skipTutorial = false) {
          self.startGame(skipTutorial);
        },
        setSliderValue(id, value) {
          self.setSliderValue(id, value, false);
        },
        openGlossary() {
          self.ui.openGlossary();
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    void document.fonts.ready.then(() => {
      new MultiverseDeskApp();
    });
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXdKZExiQS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvY29zbW9sb2d5RGF0YS50cyIsICIuLi9zcmMvc2NlbmVzL0Nvc21vc1NjZW5lLnRzIiwgIi4uL3NyYy91aS9EZXNrVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IERlc2tBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ0FTRVMsIEdSQU5UX1RJRVJTLCBURU5VUkVfR09BTF9LLCBXSVpBUkRTIH0gZnJvbSAnLi9kYXRhL2Nvc21vbG9neURhdGEnO1xuaW1wb3J0IHsgQ29zbW9zU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Db3Ntb3NTY2VuZSc7XG5pbXBvcnQgdHlwZSB7XG4gIEFub21hbHlUYXJnZXQsXG4gIEdhbWVTY3JlZW4sXG4gIEdyYW50QWN0aW9uLFxuICBJbnN0cnVtZW50U2xpZGVyU3RhdGUsXG4gIE11bHRpdmVyc2VNb2RlbElkLFxuICBTYXZlRGF0YSxcbiAgVGVzdGFiaWxpdHlSYXRpbmcsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgRGVza1VJIH0gZnJvbSAnLi91aS9EZXNrVUknO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdtdWx0aXZlcnNlX2Rlc2tfc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGJlc3RGdW5kaW5nSzogMCxcbiAgY2FzZXNDb21wbGV0ZWRUb3RhbDogMCxcbiAgaGlnaGVzdFRpZXJVbmxvY2tlZDogMSxcbiAgdHV0b3JpYWxEb25lOiBmYWxzZSxcbiAgbXV0ZWQ6IGZhbHNlLFxufTtcblxuZnVuY3Rpb24gY3JlYXRlSW5pdGlhbFNsaWRlcnMoKTogSW5zdHJ1bWVudFNsaWRlclN0YXRlW10ge1xuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIGlkOiAnY21iJyxcbiAgICAgIG5hbWU6ICdDTUIgUG9sYXJpemF0aW9uIEZpbHRlcicsXG4gICAgICBzaG9ydExhYmVsOiAnQ01CIEZpbHRlcicsXG4gICAgICB0b29sdGlwVGVybTogJ0NNQicsXG4gICAgICB2YWx1ZTogMzAsXG4gICAgICB0YXJnZXRNaW46IDM4LFxuICAgICAgdGFyZ2V0TWF4OiA2MixcbiAgICAgIGRyaWZ0UGhhc2U6IDAuNCxcbiAgICAgIGRyaWZ0U3BlZWQ6IDAuNzIsXG4gICAgICBkcmlmdEFtcGxpdHVkZTogNS41LFxuICAgICAgdW5sb2NrZWRBdFRpZXI6IDEsXG4gICAgICBpblpvbmU6IGZhbHNlLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICd2YWN1dW0nLFxuICAgICAgbmFtZTogJ1ZhY3V1bSBEZWNheSBDYWxpYnJhdG9yJyxcbiAgICAgIHNob3J0TGFiZWw6ICdWYWN1dW0gQ2FsJyxcbiAgICAgIHRvb2x0aXBUZXJtOiAnRmFsc2UgVmFjdXVtJyxcbiAgICAgIHZhbHVlOiA3MixcbiAgICAgIHRhcmdldE1pbjogMzgsXG4gICAgICB0YXJnZXRNYXg6IDYyLFxuICAgICAgZHJpZnRQaGFzZTogMi4xLFxuICAgICAgZHJpZnRTcGVlZDogMC41OCxcbiAgICAgIGRyaWZ0QW1wbGl0dWRlOiA1LjAsXG4gICAgICB1bmxvY2tlZEF0VGllcjogMSxcbiAgICAgIGluWm9uZTogZmFsc2UsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2RlY29oZXJlbmNlJyxcbiAgICAgIG5hbWU6ICdEZWNvaGVyZW5jZSBEYW1wZW5lcicsXG4gICAgICBzaG9ydExhYmVsOiAnRGVjb2hlcmVuY2UnLFxuICAgICAgdG9vbHRpcFRlcm06ICdEZWNvaGVyZW5jZScsXG4gICAgICB2YWx1ZTogNTAsXG4gICAgICB0YXJnZXRNaW46IDM4LFxuICAgICAgdGFyZ2V0TWF4OiA2MixcbiAgICAgIGRyaWZ0UGhhc2U6IDQuMCxcbiAgICAgIGRyaWZ0U3BlZWQ6IDAuODYsXG4gICAgICBkcmlmdEFtcGxpdHVkZTogNi4yLFxuICAgICAgdW5sb2NrZWRBdFRpZXI6IDIsXG4gICAgICBpblpvbmU6IHRydWUsXG4gICAgfSxcbiAgXTtcbn1cblxuY2xhc3MgTXVsdGl2ZXJzZURlc2tBcHAge1xuICBwcml2YXRlIHNjZW5lOiBDb3Ntb3NTY2VuZTtcbiAgcHJpdmF0ZSBwaGFzZXJHYW1lOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSB1aTogRGVza1VJO1xuICBwcml2YXRlIGF1ZGlvOiBEZXNrQXVkaW87XG5cbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSByaWdvciA9IDc1O1xuICBwcml2YXRlIGZ1bmRpbmdLID0gMDtcbiAgcHJpdmF0ZSB0aWVyOiAxIHwgMiB8IDMgPSAxO1xuICBwcml2YXRlIGNhc2VJbmRleCA9IDA7XG4gIHByaXZhdGUgY2FzZXNTb2x2ZWQgPSAwO1xuICBwcml2YXRlIHNpZ25hbENsYXJpdHkgPSAwLjU1O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIHNob3duV2l6YXJkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIHByaXZhdGUgc2xpZGVyczogSW5zdHJ1bWVudFNsaWRlclN0YXRlW10gPSBjcmVhdGVJbml0aWFsU2xpZGVycygpO1xuICBwcml2YXRlIHRhZ2dlZEFub21hbGllcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHNlbGVjdGVkTW9kZWw6IE11bHRpdmVyc2VNb2RlbElkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VsZWN0ZWRUZXN0YWJpbGl0eTogVGVzdGFiaWxpdHlSYXRpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwZWVyUmV2aWV3Q2hlY2tzID0gbmV3IE1hcDxzdHJpbmcsIGJvb2xlYW4+KCk7XG4gIHByaXZhdGUgc2VsZWN0ZWRHcmFudEFjdGlvbjogR3JhbnRBY3Rpb24gfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHNpbUNsb2NrID0gMDtcbiAgcHJpdmF0ZSBsYXN0UmFmTXMgPSAwO1xuICBwcml2YXRlIGRyaWZ0V2FybkNvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBrZXlzSGVsZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgRGVza0F1ZGlvKGZhbHNlKTtcbiAgICB0aGlzLnNjZW5lID0gbmV3IENvc21vc1NjZW5lKCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IERlc2tVSSh7XG4gICAgICBvblN0YXJ0R2FtZTogKHNraXBUdXQpID0+IHRoaXMuc3RhcnRHYW1lKHNraXBUdXQpLFxuICAgICAgb25TbGlkZXJJbnB1dDogKGlkLCB2YWwpID0+IHRoaXMuc2V0U2xpZGVyVmFsdWUoaWQsIHZhbCwgdHJ1ZSksXG4gICAgICBvblNlbGVjdE1vZGVsOiAobSkgPT4ge1xuICAgICAgICB0aGlzLnNlbGVjdGVkTW9kZWwgPSBtO1xuICAgICAgICB0aGlzLnJlZnJlc2hTdWJtaXRTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIG9uU2VsZWN0VGVzdGFiaWxpdHk6IChyKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRUZXN0YWJpbGl0eSA9IHI7XG4gICAgICAgIHRoaXMucmVmcmVzaFN1Ym1pdFN0YXRlKCk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVQZWVyUmV2aWV3OiAoaXRlbUlkLCBjaGVja2VkKSA9PiB7XG4gICAgICAgIHRoaXMucGVlclJldmlld0NoZWNrcy5zZXQoaXRlbUlkLCBjaGVja2VkKTtcbiAgICAgIH0sXG4gICAgICBvblNlbGVjdEdyYW50QWN0aW9uOiAoYWN0aW9uKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRHcmFudEFjdGlvbiA9IGFjdGlvbjtcbiAgICAgICAgdGhpcy5yZWZyZXNoU3VibWl0U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBvblN1Ym1pdFJ1bGluZzogKCkgPT4gdGhpcy5zdWJtaXRSdWxpbmcoKSxcbiAgICAgIG9uU2Nhbm5lckNsaWNrOiAoY3gsIGN5KSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zY2VuZS5oYW5kbGVTY2FubmVyQ2xpY2soY3gsIGN5KTtcbiAgICAgIH0sXG4gICAgICBvblR1dG9yaWFsQWR2YW5jZTogKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgICAgICB0aGlzLnVpLnVwZGF0ZVR1dG9yaWFsKHRydWUsIDIpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25UdXRvcmlhbFNraXA6ICgpID0+IHtcbiAgICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZURhdGEpO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZVR1dG9yaWFsKGZhbHNlLCAwKTtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zYXZlRGF0YS5tdXRlZCA9IG11dGVkO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVMYWJlbChtdXRlZCk7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmVEYXRhKTtcbiAgICAgIH0sXG4gICAgICBvblJlc3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKHRydWUpLFxuICAgICAgb25VaUNsaWNrOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lLnNldENhbGxiYWNrcyh7XG4gICAgICBvbkFub21hbHlUYWdnZWQ6IChhbm9tYWx5KSA9PiB0aGlzLmhhbmRsZUFub21hbHlUYWdnZWQoYW5vbWFseSksXG4gICAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMudWkuc2V0U2NlbmVSZWFkeSh0aGlzLnNhdmVEYXRhLnR1dG9yaWFsRG9uZSk7XG4gICAgICAgIHRoaXMuc3luY1NjYW5uZXJSZWN0KCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5waGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDUwYTE4JyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRLZXlib2FyZEFuZFJlc2l6ZSgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVNhdmUoKTtcblxuICAgIHRoaXMubGFzdFJhZk1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKChub3cpID0+IHRoaXMudGlja1JhZihub3cpKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAobG9hZGVkICYmIHR5cGVvZiBsb2FkZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEgPSB7XG4gICAgICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgICAgIC4uLmxvYWRlZCxcbiAgICAgICAgICBiZXN0RnVuZGluZ0s6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdEZ1bmRpbmdLKSA/IGxvYWRlZC5iZXN0RnVuZGluZ0shIDogMCxcbiAgICAgICAgICBjYXNlc0NvbXBsZXRlZFRvdGFsOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLmNhc2VzQ29tcGxldGVkVG90YWwpXG4gICAgICAgICAgICA/IGxvYWRlZC5jYXNlc0NvbXBsZXRlZFRvdGFsIVxuICAgICAgICAgICAgOiAwLFxuICAgICAgICAgIGhpZ2hlc3RUaWVyVW5sb2NrZWQ6XG4gICAgICAgICAgICBsb2FkZWQuaGlnaGVzdFRpZXJVbmxvY2tlZCA9PT0gMiB8fCBsb2FkZWQuaGlnaGVzdFRpZXJVbmxvY2tlZCA9PT0gM1xuICAgICAgICAgICAgICA/IGxvYWRlZC5oaWdoZXN0VGllclVubG9ja2VkXG4gICAgICAgICAgICAgIDogMSxcbiAgICAgICAgICB0dXRvcmlhbERvbmU6IEJvb2xlYW4obG9hZGVkLnR1dG9yaWFsRG9uZSksXG4gICAgICAgICAgbXV0ZWQ6IEJvb2xlYW4obG9hZGVkLm11dGVkKSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNhdmVEYXRhLm11dGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB9XG4gICAgdGhpcy51aS5zZXRNdXRlTGFiZWwodGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiB0aGlzLnNhdmVEYXRhLCB7IGludGVydmFsTXM6IDEyMDAwLCBrZXk6IFNBVkVfS0VZIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmRBbmRSZXNpemUoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuc3luY1NjYW5uZXJSZWN0KCkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdzY3JvbGwnLCAoKSA9PiB0aGlzLnN5bmNTY2FubmVyUmVjdCgpLCB0cnVlKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IGsgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChrID09PSAnZW50ZXInIHx8IGsgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZShmYWxzZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMua2V5c0hlbGQuYWRkKGspO1xuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXNIZWxkLmRlbGV0ZShlLmtleS50b0xvd2VyQ2FzZSgpKTtcbiAgICB9KTtcblxuICAgIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3Mgc2FmZWx5XG4gICAgdGhpcy5waGFzZXJHYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTY2FubmVyUmVjdCgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy51aS5nZXRTY2FubmVyVmlld3BvcnRSZWN0KCk7XG4gICAgdGhpcy5zY2VuZS5zZXRTY2FubmVyUmVjdChyZWN0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoc2tpcFR1dG9yaWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnJpZ29yID0gNzU7XG4gICAgdGhpcy5mdW5kaW5nSyA9IDA7XG4gICAgdGhpcy50aWVyID0gMTtcbiAgICB0aGlzLmNhc2VJbmRleCA9IDA7XG4gICAgdGhpcy5jYXNlc1NvbHZlZCA9IDA7XG4gICAgdGhpcy5zaG93bldpemFyZHMuY2xlYXIoKTtcbiAgICB0aGlzLnNsaWRlcnMgPSBjcmVhdGVJbml0aWFsU2xpZGVycygpO1xuXG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9ICFza2lwVHV0b3JpYWw7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSB0aGlzLnR1dG9yaWFsQWN0aXZlID8gMSA6IDA7XG5cbiAgICB0aGlzLnVpLnNob3dQbGF5aW5nVUkoKTtcbiAgICB0aGlzLnNjZW5lLnNldFBsYXlpbmcodHJ1ZSk7XG4gICAgdGhpcy51aS5yZW5kZXJTbGlkZXJzKHRoaXMuc2xpZGVycywgdGhpcy50aWVyKTtcbiAgICB0aGlzLmxvYWRDdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwodGhpcy50dXRvcmlhbEFjdGl2ZSwgdGhpcy50dXRvcmlhbFN0ZXApO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuXG4gICAgLy8gU3luYyBzY2FubmVyIHJlY3QgYWZ0ZXIgRE9NIGxheW91dCBzZXR0bGVzXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuc3luY1NjYW5uZXJSZWN0KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQ3VycmVudENhc2UoKTogdm9pZCB7XG4gICAgY29uc3QgZG9zc2llciA9IENBU0VTW3RoaXMuY2FzZUluZGV4XTtcbiAgICBpZiAoIWRvc3NpZXIpIHJldHVybjtcblxuICAgIHRoaXMudGFnZ2VkQW5vbWFsaWVzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgdGhpcy5zZWxlY3RlZE1vZGVsID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkVGVzdGFiaWxpdHkgPSBudWxsO1xuICAgIHRoaXMucGVlclJldmlld0NoZWNrcy5jbGVhcigpO1xuICAgIHRoaXMuc2VsZWN0ZWRHcmFudEFjdGlvbiA9IG51bGw7XG5cbiAgICB0aGlzLnVpLnJlbmRlckNhc2UoZG9zc2llciwgdGhpcy50aWVyKTtcbiAgICB0aGlzLnNjZW5lLnNldENhc2VWaXN1YWxzKGRvc3NpZXIudmlzdWFsaXplck1vZGUsIGRvc3NpZXIuYW5vbWFsaWVzLCB0aGlzLnRhZ2dlZEFub21hbGllcyk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuc3luY1NjYW5uZXJSZWN0KCkpO1xuXG4gICAgLy8gQXV0b21hdGljIHBvcC11cCBleHBsYW5hdGlvbiB3aXphcmQgZm9yIG5ld2x5IGludHJvZHVjZWQgbW9kZWxzXG4gICAgaWYgKGRvc3NpZXIud2l6YXJkVHJpZ2dlciAmJiAhdGhpcy5zaG93bldpemFyZHMuaGFzKGRvc3NpZXIud2l6YXJkVHJpZ2dlcikpIHtcbiAgICAgIGNvbnN0IHRvcGljID0gV0laQVJEU1tkb3NzaWVyLndpemFyZFRyaWdnZXJdO1xuICAgICAgaWYgKHRvcGljKSB7XG4gICAgICAgIHRoaXMuc2hvd25XaXphcmRzLmFkZChkb3NzaWVyLndpemFyZFRyaWdnZXIpO1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICAgIHRoaXMudWkuc2hvd1dpemFyZCh0b3BpYywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRTbGlkZXJWYWx1ZShpZDogSW5zdHJ1bWVudFNsaWRlclN0YXRlWydpZCddLCB2YWx1ZTogbnVtYmVyLCBmcm9tVXNlciA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2xpZGVycy5maW5kKChpdGVtKSA9PiBpdGVtLmlkID09PSBpZCk7XG4gICAgaWYgKCFzKSByZXR1cm47XG4gICAgcy52YWx1ZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdmFsdWUpKTtcbiAgICBzLmluWm9uZSA9IHMudmFsdWUgPj0gcy50YXJnZXRNaW4gJiYgcy52YWx1ZSA8PSBzLnRhcmdldE1heDtcbiAgICBpZiAoZnJvbVVzZXIpIHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNsaWRlclRpY2soKTtcbiAgICB9XG4gICAgdGhpcy5yZWNvbXB1dGVTaWduYWxDbGFyaXR5KCk7XG4gICAgdGhpcy51aS5zeW5jU2xpZGVycyh0aGlzLnNsaWRlcnMsIHRoaXMuc2lnbmFsQ2xhcml0eSAqIDEwMCk7XG5cbiAgICAvLyBUdXRvcmlhbCBzdGVwIDIgY2hlY2s6IGJvdGggVGllci0xIHNsaWRlcnMgaW4gZ3JlZW4gem9uZVxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICBjb25zdCBhY3RpdmVTbGlkZXJzID0gdGhpcy5zbGlkZXJzLmZpbHRlcigoaXRlbSkgPT4gaXRlbS51bmxvY2tlZEF0VGllciA8PSB0aGlzLnRpZXIpO1xuICAgICAgaWYgKGFjdGl2ZVNsaWRlcnMuZXZlcnkoKGl0ZW0pID0+IGl0ZW0uaW5ab25lKSkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUFub21hbHlUYWcoKTtcbiAgICAgICAgdGhpcy51aS51cGRhdGVUdXRvcmlhbCh0cnVlLCAzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUFub21hbHlUYWdnZWQoYW5vbWFseTogQW5vbWFseVRhcmdldCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUFub21hbHlUYWcoKTtcbiAgICB0aGlzLnVpLnNob3dBbm9tYWx5VGFnZ2VkKGFub21hbHkubGFiZWwsIGFub21hbHkuY2x1ZVRleHQpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDMpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gNDtcbiAgICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwodHJ1ZSwgNCk7XG4gICAgfVxuICAgIHRoaXMucmVmcmVzaFN1Ym1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hTdWJtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkb3NzaWVyID0gQ0FTRVNbdGhpcy5jYXNlSW5kZXhdO1xuICAgIGlmICghZG9zc2llcikgcmV0dXJuO1xuXG4gICAgY29uc3QgbmVlZHNHcmFudCA9IHRoaXMudGllciA+PSAzICYmIEJvb2xlYW4oZG9zc2llci5jb3JyZWN0R3JhbnRBY3Rpb24pO1xuICAgIGNvbnN0IHJlYWR5ID1cbiAgICAgIHRoaXMuc2VsZWN0ZWRNb2RlbCAhPT0gbnVsbCAmJlxuICAgICAgdGhpcy5zZWxlY3RlZFRlc3RhYmlsaXR5ICE9PSBudWxsICYmXG4gICAgICAoIW5lZWRzR3JhbnQgfHwgdGhpcy5zZWxlY3RlZEdyYW50QWN0aW9uICE9PSBudWxsKTtcblxuICAgIGlmICghdGhpcy5zZWxlY3RlZE1vZGVsKSB7XG4gICAgICB0aGlzLnVpLnNldFN1Ym1pdEVuYWJsZWQoZmFsc2UsICdTdGVwIDE6IFNlbGVjdCB0aGUgbWF0Y2hpbmcgTXVsdGl2ZXJzZSBNb2RlbC4nKTtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLnNlbGVjdGVkVGVzdGFiaWxpdHkpIHtcbiAgICAgIHRoaXMudWkuc2V0U3VibWl0RW5hYmxlZChmYWxzZSwgJ1N0ZXAgMjogUmF0ZSBpdHMgU2NpZW50aWZpYyBUZXN0YWJpbGl0eSBob25lc3RseS4nKTtcbiAgICB9IGVsc2UgaWYgKG5lZWRzR3JhbnQgJiYgIXRoaXMuc2VsZWN0ZWRHcmFudEFjdGlvbikge1xuICAgICAgdGhpcy51aS5zZXRTdWJtaXRFbmFibGVkKGZhbHNlLCAnU3RlcCA0OiBDaG9vc2UgYSBHcmFudCBDaGFpciBGdW5kaW5nIERlY2lzaW9uLicpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBzY2FuQm9udXMgPVxuICAgICAgICB0aGlzLnRhZ2dlZEFub21hbGllcy5zaXplID4gMFxuICAgICAgICAgID8gJ0Fub21hbHkgdGFnZ2VkICgrYm9udXMgcmlnb3IpIFx1MjAxNCByZWFkeSB0byBzdGFtcCEnXG4gICAgICAgICAgOiAnUmVhZHkgdG8gc3RhbXAhIChUaXA6IHRhcCB0aGUgZ2xvd2luZyBzY2FubmVyIGFub21hbHkgZm9yIGJvbnVzIHJpZ29yKSc7XG4gICAgICB0aGlzLnVpLnNldFN1Ym1pdEVuYWJsZWQocmVhZHksIHNjYW5Cb251cyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdWJtaXRSdWxpbmcoKTogdm9pZCB7XG4gICAgY29uc3QgZG9zc2llciA9IENBU0VTW3RoaXMuY2FzZUluZGV4XTtcbiAgICBpZiAoIWRvc3NpZXIgfHwgIXRoaXMuc2VsZWN0ZWRNb2RlbCB8fCAhdGhpcy5zZWxlY3RlZFRlc3RhYmlsaXR5KSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBjb25zdCBtb2RlbENvcnJlY3QgPSB0aGlzLnNlbGVjdGVkTW9kZWwgPT09IGRvc3NpZXIuY29ycmVjdE1vZGVsO1xuICAgIGNvbnN0IHRlc3RhYmlsaXR5Q29ycmVjdCA9IHRoaXMuc2VsZWN0ZWRUZXN0YWJpbGl0eSA9PT0gZG9zc2llci5jb3JyZWN0VGVzdGFiaWxpdHk7XG5cbiAgICAvLyBQZWVyIHJldmlldyBjaGVjayAoVGllciAyKylcbiAgICBsZXQgcGVlclJldmlld1Njb3JlID0gMTtcbiAgICBpZiAodGhpcy50aWVyID49IDIgJiYgZG9zc2llci5wZWVyUmV2aWV3Q2hlY2tsaXN0ICYmIGRvc3NpZXIucGVlclJldmlld0NoZWNrbGlzdC5sZW5ndGggPiAwKSB7XG4gICAgICBsZXQgbWF0Y2hlcyA9IDA7XG4gICAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgZG9zc2llci5wZWVyUmV2aWV3Q2hlY2tsaXN0KSB7XG4gICAgICAgIGNvbnN0IGNoZWNrZWQgPSB0aGlzLnBlZXJSZXZpZXdDaGVja3MuZ2V0KGl0ZW0uaWQpID8/IGZhbHNlO1xuICAgICAgICBpZiAoY2hlY2tlZCA9PT0gaXRlbS5zaG91bGRDaGVjaykgbWF0Y2hlcysrO1xuICAgICAgfVxuICAgICAgcGVlclJldmlld1Njb3JlID0gbWF0Y2hlcyAvIGRvc3NpZXIucGVlclJldmlld0NoZWNrbGlzdC5sZW5ndGg7XG4gICAgfVxuXG4gICAgLy8gR3JhbnQgZXZhbHVhdGlvbiBjaGVjayAoVGllciAzKylcbiAgICBsZXQgZ3JhbnRDb3JyZWN0ID0gdHJ1ZTtcbiAgICBpZiAodGhpcy50aWVyID49IDMgJiYgZG9zc2llci5jb3JyZWN0R3JhbnRBY3Rpb24pIHtcbiAgICAgIGdyYW50Q29ycmVjdCA9IHRoaXMuc2VsZWN0ZWRHcmFudEFjdGlvbiA9PT0gZG9zc2llci5jb3JyZWN0R3JhbnRBY3Rpb247XG4gICAgfVxuXG4gICAgY29uc3QgY29yZUNvcnJlY3QgPSBtb2RlbENvcnJlY3QgJiYgdGVzdGFiaWxpdHlDb3JyZWN0O1xuICAgIGNvbnN0IHBlcmZlY3QgPSBjb3JlQ29ycmVjdCAmJiBwZWVyUmV2aWV3U2NvcmUgPj0gMSAmJiBncmFudENvcnJlY3Q7XG4gICAgY29uc3Qgc2NhbkJvbnVzID0gdGhpcy50YWdnZWRBbm9tYWxpZXMuc2l6ZSA+IDAgPyA1IDogMDtcbiAgICBjb25zdCBjbGFyaXR5Qm9udXMgPSB0aGlzLnNpZ25hbENsYXJpdHkgPj0gMC43ID8gNSA6IDA7XG5cbiAgICBsZXQgcmlnb3JEZWx0YSA9IDA7XG4gICAgbGV0IGZ1bmRpbmdEZWx0YUsgPSAwO1xuXG4gICAgaWYgKHBlcmZlY3QpIHtcbiAgICAgIHJpZ29yRGVsdGEgPSAxMiArIHNjYW5Cb251cztcbiAgICAgIGZ1bmRpbmdEZWx0YUsgPSBkb3NzaWVyLmdyYW50UmV3YXJkSyArIGNsYXJpdHlCb251cyAqIDQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTdGFtcCgpO1xuICAgIH0gZWxzZSBpZiAoY29yZUNvcnJlY3QpIHtcbiAgICAgIHJpZ29yRGVsdGEgPSA2ICsgc2NhbkJvbnVzO1xuICAgICAgZnVuZGluZ0RlbHRhSyA9IE1hdGgucm91bmQoZG9zc2llci5ncmFudFJld2FyZEsgKiAwLjcyKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN0YW1wKCk7XG4gICAgfSBlbHNlIGlmIChtb2RlbENvcnJlY3QgfHwgdGVzdGFiaWxpdHlDb3JyZWN0KSB7XG4gICAgICByaWdvckRlbHRhID0gLTEyO1xuICAgICAgZnVuZGluZ0RlbHRhSyA9IE1hdGgucm91bmQoZG9zc2llci5ncmFudFJld2FyZEsgKiAwLjI1KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHJpZ29yRGVsdGEgPSAtMjQ7XG4gICAgICBmdW5kaW5nRGVsdGFLID0gMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yKCk7XG4gICAgfVxuXG4gICAgdGhpcy5yaWdvciA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5yaWdvciArIHJpZ29yRGVsdGEpKTtcbiAgICB0aGlzLmZ1bmRpbmdLICs9IGZ1bmRpbmdEZWx0YUs7XG4gICAgdGhpcy5jYXNlc1NvbHZlZCArPSAxO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMuc2F2ZURhdGEudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwoZmFsc2UsIDApO1xuICAgIH1cblxuICAgIHRoaXMuc2NlbmUudHJpZ2dlclN0YW1wRWZmZWN0KGNvcmVDb3JyZWN0KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcblxuICAgIC8vIFVwZGF0ZSBwZXJzaXN0ZW50IGJlc3Qgc3RhdHNcbiAgICB0aGlzLnNhdmVEYXRhLmJlc3RGdW5kaW5nSyA9IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuYmVzdEZ1bmRpbmdLLCB0aGlzLmZ1bmRpbmdLKTtcbiAgICB0aGlzLnNhdmVEYXRhLmNhc2VzQ29tcGxldGVkVG90YWwgKz0gMTtcblxuICAgIGNvbnN0IHByZXZUaWVyID0gdGhpcy50aWVyO1xuICAgIGlmICh0aGlzLmZ1bmRpbmdLID49IDYwMCkgdGhpcy50aWVyID0gMztcbiAgICBlbHNlIGlmICh0aGlzLmZ1bmRpbmdLID49IDI1MCkgdGhpcy50aWVyID0gMjtcblxuICAgIGlmICh0aGlzLnRpZXIgPiB0aGlzLnNhdmVEYXRhLmhpZ2hlc3RUaWVyVW5sb2NrZWQpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEuaGlnaGVzdFRpZXJVbmxvY2tlZCA9IHRoaXMudGllcjtcbiAgICB9XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZURhdGEpO1xuXG4gICAgY29uc3QgZmVlZGJhY2tUaXRsZSA9IHBlcmZlY3RcbiAgICAgID8gJ1JpZ29yb3VzIFBlZXItUmV2aWV3ZWQgUnVsaW5nISdcbiAgICAgIDogY29yZUNvcnJlY3RcbiAgICAgICAgPyAnQ29yZSBSdWxpbmcgQWNjZXB0ZWQgKE1pbm9yIFdvcmtmbG93IE5vdGUpJ1xuICAgICAgICA6ICdSdWxpbmcgTmVlZHMgU2NpZW50aWZpYyBSZXZpc2lvbic7XG5cbiAgICBjb25zdCB0YWtlYXdheSA9IGNvcmVDb3JyZWN0XG4gICAgICA/IGBTaWduYWwgQ2xhcml0eTogJHtNYXRoLnJvdW5kKHRoaXMuc2lnbmFsQ2xhcml0eSAqIDEwMCl9JSBcdTAwQjcgQW5vbWFsaWVzIFRhZ2dlZDogJHt0aGlzLnRhZ2dlZEFub21hbGllcy5zaXplfWBcbiAgICAgIDogJ1RpcDogQ2hlY2sgdGhlIGV2aWRlbmNlIGJ1bGxldHMgYW5kIHRhcCBkb3R0ZWQgYmx1ZSBnbG9zc2FyeSB0ZXJtcyB0byBzZXBhcmF0ZSBwcm92ZW4gbWVhc3VyZW1lbnRzIGZyb20gc3BlY3VsYXRpb24uJztcblxuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICB0aGlzLnVpLnNob3dSdWxpbmdGZWVkYmFjayh7XG4gICAgICBwZXJmZWN0OiBjb3JlQ29ycmVjdCxcbiAgICAgIHRpdGxlOiBmZWVkYmFja1RpdGxlLFxuICAgICAgYm9keTogY29yZUNvcnJlY3QgPyBkb3NzaWVyLmV4cGxhbmF0aW9uQ29ycmVjdCA6IGRvc3NpZXIuZXhwbGFuYXRpb25Xcm9uZyxcbiAgICAgIHJpZ29yRGVsdGEsXG4gICAgICBmdW5kaW5nRGVsdGFLLFxuICAgICAgdGFrZWF3YXksXG4gICAgICBvbkNsb3NlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuYWR2YW5jZUFmdGVyUnVsaW5nKHByZXZUaWVyKTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VBZnRlclJ1bGluZyhwcmV2VGllcjogMSB8IDIgfCAzKTogdm9pZCB7XG4gICAgLy8gQ2hlY2sgR2FtZSBPdmVyXG4gICAgaWYgKHRoaXMucmlnb3IgPD0gMCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5zY2VuZS5zZXRQbGF5aW5nKGZhbHNlKTtcbiAgICAgIHRoaXMudWkuc2hvd0VuZFNjcmVlbih7XG4gICAgICAgIHZpY3Rvcnk6IGZhbHNlLFxuICAgICAgICBmdW5kaW5nSzogdGhpcy5mdW5kaW5nSyxcbiAgICAgICAgYmVzdEZ1bmRpbmdLOiB0aGlzLnNhdmVEYXRhLmJlc3RGdW5kaW5nSyxcbiAgICAgICAgY2FzZXNTb2x2ZWQ6IHRoaXMuY2FzZXNTb2x2ZWQsXG4gICAgICAgIHJpZ29yOiB0aGlzLnJpZ29yLFxuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgVmljdG9yeSAocmVhY2hlZCBUZW51cmUgR29hbCBvciBjb21wbGV0ZWQgYWxsIDEwIGNhc2VzKVxuICAgIGlmICh0aGlzLmZ1bmRpbmdLID49IFRFTlVSRV9HT0FMX0sgfHwgdGhpcy5jYXNlSW5kZXggKyAxID49IENBU0VTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHcmFudCgpO1xuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyR3JhbnRDZWxlYnJhdGlvbigpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRQbGF5aW5nKGZhbHNlKTtcbiAgICAgIHRoaXMudWkuc2hvd0VuZFNjcmVlbih7XG4gICAgICAgIHZpY3Rvcnk6IHRydWUsXG4gICAgICAgIGZ1bmRpbmdLOiB0aGlzLmZ1bmRpbmdLLFxuICAgICAgICBiZXN0RnVuZGluZ0s6IHRoaXMuc2F2ZURhdGEuYmVzdEZ1bmRpbmdLLFxuICAgICAgICBjYXNlc1NvbHZlZDogdGhpcy5jYXNlc1NvbHZlZCxcbiAgICAgICAgcmlnb3I6IHRoaXMucmlnb3IsXG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIHRvIG5leHQgY2FzZVxuICAgIHRoaXMuY2FzZUluZGV4ICs9IDE7XG5cbiAgICAvLyBDaGVjayBHcmFudCBUaWVyIHVubG9jayB3aXphcmQhXG4gICAgaWYgKHRoaXMudGllciA+IHByZXZUaWVyKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHcmFudCgpO1xuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyR3JhbnRDZWxlYnJhdGlvbigpO1xuICAgICAgdGhpcy51aS5yZW5kZXJTbGlkZXJzKHRoaXMuc2xpZGVycywgdGhpcy50aWVyKTtcbiAgICAgIGNvbnN0IHdpemFyZElkID0gdGhpcy50aWVyID09PSAyID8gJ3RpZXIyX3BlZXJfcmV2aWV3JyA6ICd0aWVyM19ncmFudF9ldmFsJztcbiAgICAgIGNvbnN0IHRvcGljID0gV0laQVJEU1t3aXphcmRJZF07XG4gICAgICBpZiAodG9waWMgJiYgIXRoaXMuc2hvd25XaXphcmRzLmhhcyh3aXphcmRJZCkpIHtcbiAgICAgICAgdGhpcy5zaG93bldpemFyZHMuYWRkKHdpemFyZElkKTtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnVpLnNob3dXaXphcmQodG9waWMsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMubG9hZEN1cnJlbnRDYXNlKCk7XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkQ3VycmVudENhc2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlU2lnbmFsQ2xhcml0eSgpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLnNsaWRlcnMuZmlsdGVyKChzKSA9PiBzLnVubG9ja2VkQXRUaWVyIDw9IHRoaXMudGllcik7XG4gICAgaWYgKGFjdGl2ZS5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuc2lnbmFsQ2xhcml0eSA9IDE7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGxldCB0b3RhbCA9IDA7XG4gICAgZm9yIChjb25zdCBzIG9mIGFjdGl2ZSkge1xuICAgICAgY29uc3QgY2VudGVyID0gKHMudGFyZ2V0TWluICsgcy50YXJnZXRNYXgpICogMC41O1xuICAgICAgY29uc3QgaGFsZlNwYW4gPSAocy50YXJnZXRNYXggLSBzLnRhcmdldE1pbikgKiAwLjU7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnMocy52YWx1ZSAtIGNlbnRlcik7XG4gICAgICBpZiAoZGlzdCA8PSBoYWxmU3Bhbikge1xuICAgICAgICB0b3RhbCArPSAxO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdG90YWwgKz0gTWF0aC5tYXgoMCwgMSAtIChkaXN0IC0gaGFsZlNwYW4pIC8gMzYpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnNpZ25hbENsYXJpdHkgPSB0b3RhbCAvIGFjdGl2ZS5sZW5ndGg7XG4gICAgdGhpcy5zY2VuZS5zZXRTaWduYWxDbGFyaXR5KHRoaXMuc2lnbmFsQ2xhcml0eSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgdGhpcy51aS51cGRhdGVIdWQoe1xuICAgICAgcmlnb3I6IHRoaXMucmlnb3IsXG4gICAgICBmdW5kaW5nSzogdGhpcy5mdW5kaW5nSyxcbiAgICAgIHRpZXI6IHRoaXMudGllcixcbiAgICAgIGNhc2VJbmRleDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICB0b3RhbENhc2VzOiBDQVNFUy5sZW5ndGgsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5zaW1DbG9jayArPSBkdFNlYztcbiAgICB0aGlzLmRyaWZ0V2FybkNvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5kcmlmdFdhcm5Db29sZG93biAtIGR0U2VjKTtcblxuICAgIC8vIEtleWJvYXJkIHNsaWRlciBudWRnZXMgKFEvQSwgVy9TLCBFL0QpXG4gICAgY29uc3Qga2V5U3BlZWQgPSA0MiAqIGR0U2VjO1xuICAgIGlmICh0aGlzLmtleXNIZWxkLmhhcygncScpIHx8IHRoaXMua2V5c0hlbGQuaGFzKCdhcnJvd3JpZ2h0JykpIHtcbiAgICAgIHRoaXMuc2xpZGVyc1swXS52YWx1ZSA9IE1hdGgubWluKDEwMCwgdGhpcy5zbGlkZXJzWzBdLnZhbHVlICsga2V5U3BlZWQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5rZXlzSGVsZC5oYXMoJ2EnKSB8fCB0aGlzLmtleXNIZWxkLmhhcygnYXJyb3dsZWZ0JykpIHtcbiAgICAgIHRoaXMuc2xpZGVyc1swXS52YWx1ZSA9IE1hdGgubWF4KDAsIHRoaXMuc2xpZGVyc1swXS52YWx1ZSAtIGtleVNwZWVkKTtcbiAgICB9XG4gICAgaWYgKHRoaXMua2V5c0hlbGQuaGFzKCd3JykgfHwgdGhpcy5rZXlzSGVsZC5oYXMoJ2Fycm93dXAnKSkge1xuICAgICAgdGhpcy5zbGlkZXJzWzFdLnZhbHVlID0gTWF0aC5taW4oMTAwLCB0aGlzLnNsaWRlcnNbMV0udmFsdWUgKyBrZXlTcGVlZCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmtleXNIZWxkLmhhcygncycpIHx8IHRoaXMua2V5c0hlbGQuaGFzKCdhcnJvd2Rvd24nKSkge1xuICAgICAgdGhpcy5zbGlkZXJzWzFdLnZhbHVlID0gTWF0aC5tYXgoMCwgdGhpcy5zbGlkZXJzWzFdLnZhbHVlIC0ga2V5U3BlZWQpO1xuICAgIH1cbiAgICBpZiAodGhpcy50aWVyID49IDIpIHtcbiAgICAgIGlmICh0aGlzLmtleXNIZWxkLmhhcygnZScpKSB7XG4gICAgICAgIHRoaXMuc2xpZGVyc1syXS52YWx1ZSA9IE1hdGgubWluKDEwMCwgdGhpcy5zbGlkZXJzWzJdLnZhbHVlICsga2V5U3BlZWQpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMua2V5c0hlbGQuaGFzKCdkJykpIHtcbiAgICAgICAgdGhpcy5zbGlkZXJzWzJdLnZhbHVlID0gTWF0aC5tYXgoMCwgdGhpcy5zbGlkZXJzWzJdLnZhbHVlIC0ga2V5U3BlZWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBjb250aW51b3VzIGluc3RydW1lbnQgZHJpZnQgKGdlbnRsZSBkdXJpbmcgdHV0b3JpYWwsIGxpdmVsaWVyIGluIFRpZXIgMi0zKVxuICAgIGNvbnN0IGRyaWZ0U2NhbGUgPSB0aGlzLnR1dG9yaWFsQWN0aXZlID8gMC4zNSA6IDAuNzIgKyAodGhpcy50aWVyIC0gMSkgKiAwLjIyO1xuICAgIGxldCBhbnlPdXQgPSBmYWxzZTtcblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNsaWRlcnMpIHtcbiAgICAgIGlmIChzLnVubG9ja2VkQXRUaWVyID4gdGhpcy50aWVyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHdhdmUgPVxuICAgICAgICBNYXRoLnNpbih0aGlzLnNpbUNsb2NrICogcy5kcmlmdFNwZWVkICsgcy5kcmlmdFBoYXNlKSAqIHMuZHJpZnRBbXBsaXR1ZGUgK1xuICAgICAgICBNYXRoLmNvcyh0aGlzLnNpbUNsb2NrICogKHMuZHJpZnRTcGVlZCAqIDEuNjMpICsgcy5kcmlmdFBoYXNlICogMC43KSAqIChzLmRyaWZ0QW1wbGl0dWRlICogMC40NSk7XG4gICAgICBzLnZhbHVlID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzLnZhbHVlICsgd2F2ZSAqIGRyaWZ0U2NhbGUgKiBkdFNlYykpO1xuICAgICAgcy5pblpvbmUgPSBzLnZhbHVlID49IHMudGFyZ2V0TWluICYmIHMudmFsdWUgPD0gcy50YXJnZXRNYXg7XG4gICAgICBpZiAoIXMuaW5ab25lKSBhbnlPdXQgPSB0cnVlO1xuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlU2lnbmFsQ2xhcml0eSgpO1xuICAgIHRoaXMudWkuc3luY1NsaWRlcnModGhpcy5zbGlkZXJzLCB0aGlzLnNpZ25hbENsYXJpdHkgKiAxMDApO1xuXG4gICAgLy8gU29mdCBkcmlmdCB3YXJuaW5nIHNvdW5kIGlmIGNsYXJpdHkgZHJvcHMgbG93XG4gICAgaWYgKGFueU91dCAmJiB0aGlzLnNpZ25hbENsYXJpdHkgPCAwLjQyICYmIHRoaXMuZHJpZnRXYXJuQ29vbGRvd24gPD0gMCAmJiAhdGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5RHJpZnRXYXJuKCk7XG4gICAgICB0aGlzLmRyaWZ0V2FybkNvb2xkb3duID0gNC41O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdGlja1JhZihub3dNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHRTZWMgPSBNYXRoLm1pbigobm93TXMgLSB0aGlzLmxhc3RSYWZNcykgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmxhc3RSYWZNcyA9IG5vd01zO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHRTZWMpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgobmV4dCkgPT4gdGhpcy50aWNrUmFmKG5leHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIGNvbnN0IHRpZXJJbmZvID0gR1JBTlRfVElFUlMuZmluZCgodCkgPT4gdC50aWVyID09PSBzZWxmLnRpZXIpID8/IEdSQU5UX1RJRVJTWzBdO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHNlbGYuZnVuZGluZ0ssXG4gICAgICAgICAgZnVuZGluZ0s6IHNlbGYuZnVuZGluZ0ssXG4gICAgICAgICAgcmlnb3I6IE1hdGgucm91bmQoc2VsZi5yaWdvciksXG4gICAgICAgICAgdGllcjogc2VsZi50aWVyLFxuICAgICAgICAgIGNhc2VJbmRleDogc2VsZi5jYXNlSW5kZXgsXG4gICAgICAgICAgY2FzZXNTb2x2ZWQ6IHNlbGYuY2FzZXNTb2x2ZWQsXG4gICAgICAgICAgc2lnbmFsQ2xhcml0eTogTWF0aC5yb3VuZChzZWxmLnNpZ25hbENsYXJpdHkgKiAxMDApLFxuICAgICAgICAgIHR1dG9yaWFsU3RlcDogc2VsZi50dXRvcmlhbFN0ZXAsXG4gICAgICAgICAgdHV0b3JpYWxBY3RpdmU6IHNlbGYudHV0b3JpYWxBY3RpdmUsXG4gICAgICAgICAgdGFnZ2VkQW5vbWFsaWVzOiBzZWxmLnRhZ2dlZEFub21hbGllcy5zaXplLFxuICAgICAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc2VsZi5yaWdvciAvIDI1KSksXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICByb2xlOiAnRnJvbnRpZXItQ29zbW9sb2d5IFJlZmVyZWUnLFxuICAgICAgICAgICAgdGllck5hbWU6IHRpZXJJbmZvLm5hbWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICAgIHNlbGYuc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKHNraXBUdXRvcmlhbCA9IGZhbHNlKSB7XG4gICAgICAgIHNlbGYuc3RhcnRHYW1lKHNraXBUdXRvcmlhbCk7XG4gICAgICB9LFxuICAgICAgc2V0U2xpZGVyVmFsdWUoaWQsIHZhbHVlKSB7XG4gICAgICAgIHNlbGYuc2V0U2xpZGVyVmFsdWUoaWQsIHZhbHVlLCBmYWxzZSk7XG4gICAgICB9LFxuICAgICAgb3Blbkdsb3NzYXJ5KCkge1xuICAgICAgICBzZWxmLnVpLm9wZW5HbG9zc2FyeSgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICB2b2lkIGRvY3VtZW50LmZvbnRzLnJlYWR5LnRoZW4oKCkgPT4ge1xuICAgIG5ldyBNdWx0aXZlcnNlRGVza0FwcCgpO1xuICB9KTtcbn0pO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIERlc2tBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoaW5pdGlhbE11dGVkID0gZmFsc2UpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC41OCxcbiAgICAgIG11dGVkOiBpbml0aWFsTXV0ZWQsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ211bHRpdmVyc2VfZGVza19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgaWYgKHRoaXMubG9hZGluZ1Byb21pc2UpIHJldHVybiB0aGlzLmxvYWRpbmdQcm9taXNlO1xuICAgIHRoaXMubG9hZGluZ1Byb21pc2UgPSB0aGlzLm1nclxuICAgICAgLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vY29zbW9zX2JnbS5tcDMnLFxuICAgICAgICBzbGlkZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3NsaWRlci53YXYnLFxuICAgICAgICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXAud2F2JyxcbiAgICAgICAgZ3JhbnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2dyYW50LndhdicsXG4gICAgICAgIGRyaWZ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9kcmlmdF93YXJuLndhdicsXG4gICAgICAgIGFub21hbHk6ICdhc3NldHMvYXVkaW8vc2Z4X2Fub21hbHlfdGFnLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgICAgIH0pXG4gICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIH0pXG4gICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAvLyBJZ25vcmUgbG9hZCBlcnJvcnMgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgICB9KTtcbiAgICByZXR1cm4gdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDkwMCB9KTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2xpZGVyVGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdzbGlkZXInLCB7IHZvbHVtZTogMC4yOCwgcmF0ZTogMS4wLCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiA3NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RhbXAoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc3RhbXAnLCB7IHZvbHVtZTogMC43MiwgcmF0ZTogMS4wLCBtaW5HYXBNczogMTIwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlHcmFudCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdncmFudCcsIHsgdm9sdW1lOiAwLjc4LCByYXRlOiAxLjAsIG1pbkdhcE1zOiAyNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURyaWZ0V2FybigpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdkcmlmdCcsIHsgdm9sdW1lOiAwLjM0LCByYXRlOiAxLjAsIG1pbkdhcE1zOiAyMjAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlBbm9tYWx5VGFnKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2Fub21hbHknLCB7IHZvbHVtZTogMC42NSwgcmF0ZTogMS4wLCBtaW5HYXBNczogMTIwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjQyLCByYXRlOiAxLjAsIGppdHRlcjogMC4wNSwgbWluR2FwTXM6IDUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlFcnJvcigpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdlcnJvcicsIHsgdm9sdW1lOiAwLjU4LCByYXRlOiAxLjAsIG1pbkdhcE1zOiAyMDAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIENhc2VEb3NzaWVyLFxuICBHbG9zc2FyeUVudHJ5LFxuICBNb2RlbEluZm8sXG4gIFdpemFyZFRvcGljLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUkFOVF9USUVSUyA9IFtcbiAge1xuICAgIHRpZXI6IDEgYXMgY29uc3QsXG4gICAgbmFtZTogJ0dyYWR1YXRlIEZlbGxvd3NoaXAnLFxuICAgIG1pbkZ1bmRpbmdLOiAwLFxuICAgIG5leHRGdW5kaW5nSzogMjUwLFxuICAgIGJhZGdlOiAnVElFUiBJJyxcbiAgICBwZXJrOiAnMiBBY3RpdmUgSW5zdHJ1bWVudHMgXHUwMEI3IENvcmUgQ2xhc3NpZmljYXRpb24nLFxuICB9LFxuICB7XG4gICAgdGllcjogMiBhcyBjb25zdCxcbiAgICBuYW1lOiAnT2JzZXJ2YXRvcnkgUGVlci1SZXZpZXcgR3JhbnQnLFxuICAgIG1pbkZ1bmRpbmdLOiAyNTAsXG4gICAgbmV4dEZ1bmRpbmdLOiA2MDAsXG4gICAgYmFkZ2U6ICdUSUVSIElJJyxcbiAgICBwZXJrOiAnM3JkIEluc3RydW1lbnQgKyBQZWVyIFJldmlldyBDaGVja2xpc3QnLFxuICB9LFxuICB7XG4gICAgdGllcjogMyBhcyBjb25zdCxcbiAgICBuYW1lOiAnRnJvbnRpZXIgQ29zbW9sb2d5IENoYWlyJyxcbiAgICBtaW5GdW5kaW5nSzogNjAwLFxuICAgIG5leHRGdW5kaW5nSzogMTAwMCxcbiAgICBiYWRnZTogJ1RJRVIgSUlJJyxcbiAgICBwZXJrOiAnRnVsbCBJbnN0cnVtZW50IFN1aXRlICsgR3JhbnQgUHJvcG9zYWwgRGVjaXNpb25zJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBURU5VUkVfR09BTF9LID0gMTAwMDtcblxuZXhwb3J0IGNvbnN0IE1PREVMX0xJU1Q6IE1vZGVsSW5mb1tdID0gW1xuICB7XG4gICAgaWQ6ICdob3Jpem9uJyxcbiAgICBuYW1lOiAnQ29zbWljIEhvcml6b24gUG9ja2V0cycsXG4gICAgc2hvcnROYW1lOiAnQ29zbWljIEhvcml6b24nLFxuICAgIGJhZGdlVXJsOiAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfaG9yaXpvbi5wbmcnLFxuICAgIGJhZGdlRnJhbWU6IDAsXG4gICAgdGFnbGluZTogJ1NhbWUgcGh5c2ljcywgYmV5b25kIGxpZ2h0LXRyYXZlbCByYW5nZScsXG4gICAgbWVjaGFuaXNtOlxuICAgICAgJ1NwYWNlIG1heSBleHRlbmQgZmFyIGJleW9uZCB0aGUgNDYtYmlsbGlvbi1saWdodC15ZWFyIENvc21pYyBIb3Jpem9uIHdlIGNhbiBzZWUuIERpc3RhbnQgcmVnaW9ucyBvYmV5IHRoZSBzYW1lIGxhd3Mgb2YgcGh5c2ljcyBidXQgbGlnaHQgZnJvbSB0aGVtIGhhcyBub3QgaGFkIHRpbWUgdG8gcmVhY2ggdXMuJyxcbiAgICB0eXBpY2FsVGVzdGFiaWxpdHk6ICdIb3Jpem9uIGxpbWl0IGlzIFByb3ZlbiBQaHlzaWNzOyBkaXN0YW50IHBvY2tldHMgYmV5b25kIGl0IGFyZSB1bm9ic2VydmFibGUgZGlyZWN0bHkuJyxcbiAgICBhY2NlbnRDb2xvcjogJyMzOGJkZjgnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpbmZsYXRpb24nLFxuICAgIG5hbWU6ICdFdGVybmFsIEluZmxhdGlvbiBCdWJibGVzJyxcbiAgICBzaG9ydE5hbWU6ICdFdGVybmFsIEluZmxhdGlvbicsXG4gICAgYmFkZ2VVcmw6ICdhc3NldHMvc3ByaXRlcy9iYWRnZV9pbmZsYXRpb24ucG5nJyxcbiAgICBiYWRnZUZyYW1lOiAxLFxuICAgIHRhZ2xpbmU6ICdGYWxzZSB2YWN1dW0gc3Bhd25pbmcgcG9ja2V0IGJ1YmJsZXMnLFxuICAgIG1lY2hhbmlzbTpcbiAgICAgICdJbiBFdGVybmFsIEluZmxhdGlvbiwgcmFwaWRseSBleHBhbmRpbmcgXCJmYWxzZSB2YWN1dW1cIiBzcGFjZSBzdG9wcyBpbmZsYXRpbmcgaW4gbG9jYWwgcGF0Y2hlcywgZm9ybWluZyBidWJibGUgdW5pdmVyc2VzLiBSYXJlIGNvbGxpc2lvbnMgYmV0d2VlbiBidWJibGVzIGNvdWxkIGxlYXZlIGNpcmN1bGFyIGJydWlzZXMgaW4gdGhlIENNQi4nLFxuICAgIHR5cGljYWxUZXN0YWJpbGl0eTogJ1Rlc3RhYmxlIEh5cG90aGVzaXMgd2hlbiBzZWFyY2hpbmcgZm9yIGNpcmN1bGFyIENNQiBjb2xsaXNpb24gc2lnbmF0dXJlcy4nLFxuICAgIGFjY2VudENvbG9yOiAnI2E4NTVmNycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21hbnl3b3JsZHMnLFxuICAgIG5hbWU6ICdRdWFudHVtIE1hbnktV29ybGRzJyxcbiAgICBzaG9ydE5hbWU6ICdNYW55LVdvcmxkcycsXG4gICAgYmFkZ2VVcmw6ICdhc3NldHMvc3ByaXRlcy9iYWRnZV9tYW55d29ybGRzLnBuZycsXG4gICAgYmFkZ2VGcmFtZTogMixcbiAgICB0YWdsaW5lOiAnUXVhbnR1bSB3YXZlLWZ1bmN0aW9uIGJyYW5jaGluZycsXG4gICAgbWVjaGFuaXNtOlxuICAgICAgJ0luc3RlYWQgb2YgY29sbGFwc2luZyBkdXJpbmcgYSBtZWFzdXJlbWVudCwgdGhlIHF1YW50dW0gd2F2ZSBmdW5jdGlvbiBicmFuY2hlcyBpbnRvIG5vbi1pbnRlcmFjdGluZyBvdXRjb21lcyB2aWEgZGVjb2hlcmVuY2UuIFN0cm9uZ2x5IHJvb3RlZCBpbiBxdWFudHVtIG1hdGgsIHlldCBvdGhlciBicmFuY2hlcyBjYW5ub3Qgc2VuZCB1cyBzaWduYWxzLicsXG4gICAgdHlwaWNhbFRlc3RhYmlsaXR5OiAnRnJvbnRpZXIgU3BlY3VsYXRpb24gXHUyMDE0IG1hdGhlbWF0aWNhbGx5IG1vdGl2YXRlZCwgbm8gZGlyZWN0IGNyb3NzLWJyYW5jaCB0ZXN0LicsXG4gICAgYWNjZW50Q29sb3I6ICcjMmRkNGJmJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGFuZHNjYXBlJyxcbiAgICBuYW1lOiAnU3BlY3VsYXRpdmUgTGFuZHNjYXBlcycsXG4gICAgc2hvcnROYW1lOiAnU3BlY3VsYXRpdmUgTGFuZHNjYXBlJyxcbiAgICBiYWRnZVVybDogJ2Fzc2V0cy9zcHJpdGVzL2JhZGdlX2xhbmRzY2FwZS5wbmcnLFxuICAgIGJhZGdlRnJhbWU6IDMsXG4gICAgdGFnbGluZTogJ1RoZW9yZXRpY2FsIHBvc3NpYmlsaXRpZXMgJiBwaGlsb3NvcGh5JyxcbiAgICBtZWNoYW5pc206XG4gICAgICAnSWRlYXMgbGlrZSB2YXN0IHN0cmluZy10aGVvcnkgcGFyYW1ldGVyIGxhbmRzY2FwZXMgb3IgXCJhbGwgbWF0aGVtYXRpY2FsIHN0cnVjdHVyZXMgZXhpc3RcIiBleHBsb3JlIHdoeSBwaHlzaWNhbCBjb25zdGFudHMgaGF2ZSB0aGVpciB2YWx1ZXMsIGJ1dCBjdXJyZW50bHkgb2ZmZXIgdmVyeSBsb3cgb2JzZXJ2YXRpb25hbCB0ZXN0YWJpbGl0eS4nLFxuICAgIHR5cGljYWxUZXN0YWJpbGl0eTogJ0Zyb250aWVyIFNwZWN1bGF0aW9uIFx1MjAxNCBpbnRyaWd1aW5nIHBoaWxvc29waHksIG5vdCB5ZXQgZW1waXJpY2FsbHkgZmFsc2lmaWFibGUuJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmNTllMGInLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZOiBSZWNvcmQ8c3RyaW5nLCBHbG9zc2FyeUVudHJ5PiA9IHtcbiAgJ0Nvc21pYyBIb3Jpem9uJzoge1xuICAgIHRlcm06ICdDb3NtaWMgSG9yaXpvbicsXG4gICAgc2hvcnREZWY6ICdUaGUgZmFydGhlc3QgZGlzdGFuY2UgbGlnaHQgaGFzIGJlZW4gYWJsZSB0byB0cmF2ZWwgdG8gcmVhY2ggRWFydGggc2luY2UgdGhlIEJpZyBCYW5nICh+NDYgYmlsbGlvbiBsaWdodC15ZWFycyBhd2F5KS4nLFxuICAgIGFuYWxvZ3k6ICdMaWtlIHN0YW5kaW5nIGluIHRoZSBtaWRkbGUgb2YgdGhlIG9jZWFuOiB5b3UgY2FuIG9ubHkgc2VlIG91dCB0byB0aGUgaG9yaXpvbiwgZXZlbiB0aG91Z2ggbW9yZSBvY2VhbiBleGlzdHMgYmV5b25kIGl0LicsXG4gICAgY2F0ZWdvcnk6ICdwaHlzaWNzJyxcbiAgfSxcbiAgQ01COiB7XG4gICAgdGVybTogJ0NNQiAoQ29zbWljIE1pY3Jvd2F2ZSBCYWNrZ3JvdW5kKScsXG4gICAgc2hvcnREZWY6ICdGYWludCBtaWNyb3dhdmUgZ2xvdyBsZWZ0IG92ZXIgZnJvbSAzODAsMDAwIHllYXJzIGFmdGVyIHRoZSBCaWcgQmFuZ1x1MjAxNHRoZSBvbGRlc3QgXCJiYWJ5IHBpY3R1cmVcIiBvZiBvdXIgdW5pdmVyc2UuJyxcbiAgICBhbmFsb2d5OiAnTGlrZSB0aGUgd2FybSBnbG93IGxlZnQgaW4gYW4gb3ZlbiBhZnRlciB5b3UgdHVybiBpdCBvZmYsIHNwcmVhZCBhY3Jvc3MgdGhlIGVudGlyZSBza3kuJyxcbiAgICBjYXRlZ29yeTogJ3BoeXNpY3MnLFxuICB9LFxuICAnRXRlcm5hbCBJbmZsYXRpb24nOiB7XG4gICAgdGVybTogJ0V0ZXJuYWwgSW5mbGF0aW9uJyxcbiAgICBzaG9ydERlZjogJ0EgdGhlb3J5IHdoZXJlIHVsdHJhLWZhc3QgY29zbWljIGV4cGFuc2lvbiBuZXZlciBjb21wbGV0ZWx5IHN0b3BzIGV2ZXJ5d2hlcmUsIGNvbnRpbnVhbGx5IGJ1ZGRpbmcgb2ZmIG5ldyBcImJ1YmJsZVwiIHVuaXZlcnNlcy4nLFxuICAgIGFuYWxvZ3k6ICdMaWtlIGJvaWxpbmcgd2F0ZXIgd2hlcmUgcG9ja2V0cyBvZiBzdGVhbSBrZWVwIGZvcm1pbmcgaW5zaWRlIGFuIGVuZGxlc3NseSBleHBhbmRpbmcgcG90LicsXG4gICAgY2F0ZWdvcnk6ICdtdWx0aXZlcnNlJyxcbiAgfSxcbiAgJ0ZhbHNlIFZhY3V1bSc6IHtcbiAgICB0ZXJtOiAnRmFsc2UgVmFjdXVtJyxcbiAgICBzaG9ydERlZjogJ0EgdGVtcG9yYXJ5IGhpZ2gtZW5lcmd5IHN0YXRlIG9mIGVtcHR5IHNwYWNlIHRoYXQgZXhwYW5kcyByYXBpZGx5IHVudGlsIGl0IGRlY2F5cyBpbnRvIGEgY2FsbWVyIFwidHJ1ZSB2YWN1dW1cIiBidWJibGUuJyxcbiAgICBhbmFsb2d5OiAnTGlrZSBhIGJhbGwgcmVzdGluZyBpbiBhIHNtYWxsIGRpcCBvbiBhIGhpbGxzaWRlXHUyMDE0c3RhYmxlIGZvciBhIHdoaWxlLCB1bnRpbCBpdCByb2xscyBkb3duIHRvIHRoZSB2YWxsZXkgYmVsb3cuJyxcbiAgICBjYXRlZ29yeTogJ3BoeXNpY3MnLFxuICB9LFxuICAnQnViYmxlLUNvbGxpc2lvbiBCcnVpc2UnOiB7XG4gICAgdGVybTogJ0J1YmJsZS1Db2xsaXNpb24gQnJ1aXNlJyxcbiAgICBzaG9ydERlZjogJ0EgaHlwb3RoZXRpY2FsIGNpcmN1bGFyIGhvdCBvciBjb2xkIHJpbmcgcGF0dGVybiBpbiB0aGUgQ01CIGNhdXNlZCBieSBhbm90aGVyIGJ1YmJsZSB1bml2ZXJzZSBidW1waW5nIGludG8gb3VycyBlYXJseSBvbi4nLFxuICAgIGFuYWxvZ3k6ICdMaWtlIHRoZSBmYWludCBjaXJjdWxhciByaXBwbGUgbGVmdCB3aGVuIHR3byBzb2FwIGJ1YmJsZXMgZ2VudGx5IHRvdWNoIGVhY2ggb3RoZXIuJyxcbiAgICBjYXRlZ29yeTogJ211bHRpdmVyc2UnLFxuICB9LFxuICAnUXVhbnR1bSBNYW55LVdvcmxkcyc6IHtcbiAgICB0ZXJtOiAnUXVhbnR1bSBNYW55LVdvcmxkcycsXG4gICAgc2hvcnREZWY6ICdBbiBpbnRlcnByZXRhdGlvbiBvZiBxdWFudHVtIG1lY2hhbmljcyB3aGVyZSBldmVyeSBxdWFudHVtIG91dGNvbWUgYWN0dWFsbHkgaGFwcGVucyBpbiBpdHMgb3duIHNlcGFyYXRlIGJyYW5jaCBvZiByZWFsaXR5LicsXG4gICAgYW5hbG9neTogJ0xpa2UgYSByaXZlciBzcGxpdHRpbmcgaW50byBzZXBhcmF0ZSBzdHJlYW1zIHRoYXQgZmxvdyBzaWRlIGJ5IHNpZGUgd2l0aG91dCBldmVyIG1peGluZyBhZ2Fpbi4nLFxuICAgIGNhdGVnb3J5OiAnbXVsdGl2ZXJzZScsXG4gIH0sXG4gIERlY29oZXJlbmNlOiB7XG4gICAgdGVybTogJ0RlY29oZXJlbmNlJyxcbiAgICBzaG9ydERlZjogJ1RoZSByYXBpZCBwcm9jZXNzIGJ5IHdoaWNoIGEgcXVhbnR1bSBzeXN0ZW0gaW50ZXJhY3RzIHdpdGggaXRzIHN1cnJvdW5kaW5ncywgbWFraW5nIGRpZmZlcmVudCBxdWFudHVtIGJyYW5jaGVzIHN0b3AgaW50ZXJmZXJpbmcgd2l0aCBlYWNoIG90aGVyLicsXG4gICAgYW5hbG9neTogJ0xpa2UgcmlwcGxlcyBmcm9tIHR3byBwZWJibGVzIGdldHRpbmcgc2NyYW1ibGVkIGJ5IHdpbmQgc28gdGhlaXIgY2xlYW4gb3ZlcmxhcHBpbmcgcGF0dGVybiBmYWRlcyBhd2F5LicsXG4gICAgY2F0ZWdvcnk6ICdwaHlzaWNzJyxcbiAgfSxcbiAgJ1dhdmUgRnVuY3Rpb24nOiB7XG4gICAgdGVybTogJ1dhdmUgRnVuY3Rpb24nLFxuICAgIHNob3J0RGVmOiAnVGhlIG1hdGhlbWF0aWNhbCBlcXVhdGlvbiBpbiBxdWFudHVtIHBoeXNpY3MgdGhhdCBkZXNjcmliZXMgYWxsIHBvc3NpYmxlIHN0YXRlcyBhIHRpbnkgcGFydGljbGUgY2FuIGJlIGluIGJlZm9yZSBtZWFzdXJlbWVudC4nLFxuICAgIGFuYWxvZ3k6ICdMaWtlIGEgd2VhdGhlciBmb3JlY2FzdCBtYXAgc2hvd2luZyBwcm9iYWJpbGl0aWVzIGJlZm9yZSB0aGUgcmFpbiBhY3R1YWxseSBmYWxscy4nLFxuICAgIGNhdGVnb3J5OiAncGh5c2ljcycsXG4gIH0sXG4gIFRlc3RhYmlsaXR5OiB7XG4gICAgdGVybTogJ1Rlc3RhYmlsaXR5JyxcbiAgICBzaG9ydERlZjogJ0hvdyB3ZWxsIGEgc2NpZW50aWZpYyBpZGVhIGNhbiBiZSBjaGVja2VkIGFnYWluc3QgcmVhbCBleHBlcmltZW50cyBvciB0ZWxlc2NvcGUgb2JzZXJ2YXRpb25zIHRoYXQgY291bGQgcHJvdmUgaXQgcmlnaHQgb3Igd3JvbmcuJyxcbiAgICBhbmFsb2d5OiAnSWYgeW91IGNsYWltIGEgY2xvc2VkIGJveCBoYXMgYSBiZWxsIGluc2lkZSwgc2hha2luZyBpdCB0byBsaXN0ZW4gaXMgYSB0ZXN0OyBpZiBub3RoaW5nIGNhbiBldmVyIGJlIGhlYXJkLCBpdCBpcyBub3QgdGVzdGFibGUuJyxcbiAgICBjYXRlZ29yeTogJ21ldGhvZCcsXG4gIH0sXG4gIEZhbHNpZmlhYmxlOiB7XG4gICAgdGVybTogJ0ZhbHNpZmlhYmxlJyxcbiAgICBzaG9ydERlZjogJ0EgaGFsbG1hcmsgb2Ygc2NpZW5jZTogYW4gaWRlYSBtYWtlcyBhIGNsZWFyIHByZWRpY3Rpb24gdGhhdCBjb3VsZCBiZSBwcm92ZW4gZmFsc2UgaWYgb2JzZXJ2YXRpb25zIGRpc2FncmVlLicsXG4gICAgYW5hbG9neTogJ1wiQWxsIHN3YW5zIGFyZSB3aGl0ZVwiIGlzIGZhbHNpZmlhYmxlIGJlY2F1c2UgZmluZGluZyBhIHNpbmdsZSBibGFjayBzd2FuIGRpc3Byb3ZlcyBpdC4nLFxuICAgIGNhdGVnb3J5OiAnbWV0aG9kJyxcbiAgfSxcbiAgUmVkc2hpZnQ6IHtcbiAgICB0ZXJtOiAnUmVkc2hpZnQnLFxuICAgIHNob3J0RGVmOiAnVGhlIHN0cmV0Y2hpbmcgb2YgbGlnaHQgd2F2ZXMgdG93YXJkIHJlZGRlciBjb2xvcnMgYXMgZGlzdGFudCBnYWxheGllcyBtb3ZlIGF3YXkgd2l0aCBleHBhbmRpbmcgc3BhY2UuJyxcbiAgICBhbmFsb2d5OiAnTGlrZSBhbiBhbWJ1bGFuY2Ugc2lyZW4gc291bmRpbmcgbG93ZXItcGl0Y2hlZCBhcyBpdCBkcml2ZXMgYXdheSBmcm9tIHlvdS4nLFxuICAgIGNhdGVnb3J5OiAncGh5c2ljcycsXG4gIH0sXG4gICdQZWVyIFJldmlldyc6IHtcbiAgICB0ZXJtOiAnUGVlciBSZXZpZXcnLFxuICAgIHNob3J0RGVmOiAnVGhlIHJlYWwtd29ybGQgcHJvY2VzcyB3aGVyZSBpbmRlcGVuZGVudCBzY2llbnRpc3RzIGluc3BlY3QgYSBzdHVkeVxcJ3MgZGF0YSwgbWF0aCwgYW5kIGFsdGVybmF0aXZlIGV4cGxhbmF0aW9ucyBiZWZvcmUgcHVibGlzaGluZyBvciBmdW5kaW5nIGl0LicsXG4gICAgYW5hbG9neTogJ0xpa2UgaGF2aW5nIG90aGVyIGNoZWZzIHRhc3RlLXRlc3QgYW5kIGRvdWJsZS1jaGVjayBhIHJlY2lwZSBiZWZvcmUgcHJpbnRpbmcgaXQgaW4gYSBjb29rYm9vay4nLFxuICAgIGNhdGVnb3J5OiAnbWV0aG9kJyxcbiAgfSxcbiAgJ1N0cmluZyBMYW5kc2NhcGUnOiB7XG4gICAgdGVybTogJ1N0cmluZyBMYW5kc2NhcGUnLFxuICAgIHNob3J0RGVmOiAnQSB0aGVvcmV0aWNhbCBjb2xsZWN0aW9uIG9mIGFuIGVub3Jtb3VzIG51bWJlciAodXAgdG8gMTBeNTAwKSBvZiBwb3NzaWJsZSB3YXlzIGV4dHJhIGRpbWVuc2lvbnMgY291bGQgZm9sZCwgZWFjaCBnaXZpbmcgZGlmZmVyZW50IGxhd3Mgb2YgcGh5c2ljcy4nLFxuICAgIGFuYWxvZ3k6ICdMaWtlIGEgdmFzdCBtb3VudGFpbiByYW5nZSB3aXRoIHRyaWxsaW9ucyBvZiB2YWxsZXlzLCB3aGVyZSBlYWNoIHZhbGxleSByZXByZXNlbnRzIGEgZGlmZmVyZW50IHNldCBvZiBjb3NtaWMgcnVsZXMuJyxcbiAgICBjYXRlZ29yeTogJ211bHRpdmVyc2UnLFxuICB9LFxuICAnT2JzZXJ2YWJsZSBVbml2ZXJzZSc6IHtcbiAgICB0ZXJtOiAnT2JzZXJ2YWJsZSBVbml2ZXJzZScsXG4gICAgc2hvcnREZWY6ICdUaGUgc3BoZXJpY2FsIHJlZ2lvbiBvZiBzcGFjZSBjZW50ZXJlZCBvbiB1cyBmcm9tIHdoaWNoIGxpZ2h0IGhhcyBoYWQgZW5vdWdoIHRpbWUgdG8gYXJyaXZlIHNpbmNlIHRoZSBCaWcgQmFuZy4nLFxuICAgIGFuYWxvZ3k6ICdMaWtlIHRoZSBjaXJjbGUgb2YgbGlnaHQgZnJvbSBhIGxhbnRlcm4gaW4gYSBnaWFudCBkYXJrIGZpZWxkXHUyMDE0eW91IGtub3cgdGhlIGZpZWxkIGlzIGJpZ2dlciwgZXZlbiBpZiB5b3Ugb25seSBzZWUgdGhlIGxpdCBjaXJjbGUuJyxcbiAgICBjYXRlZ29yeTogJ3BoeXNpY3MnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFdJWkFSRFM6IFJlY29yZDxzdHJpbmcsIFdpemFyZFRvcGljPiA9IHtcbiAgbW9kZWxfaW5mbGF0aW9uOiB7XG4gICAgaWQ6ICdtb2RlbF9pbmZsYXRpb24nLFxuICAgIGJhZGdlOiAnTkVXIE1PREVMIEJSSUVGSU5HJyxcbiAgICB0aXRsZTogJ0V0ZXJuYWwgSW5mbGF0aW9uICYgQ01CIEJydWlzZSBIdW50aW5nJyxcbiAgICBib2R5OiAnSW4gRXRlcm5hbCBJbmZsYXRpb24sIGV4cGFuZGluZyBmYWxzZS12YWN1dW0gc3BhY2Ugc3Bhd25zIHBvY2tldCBcImJ1YmJsZSB1bml2ZXJzZXMuXCIgSWYgYW5vdGhlciBidWJibGUgYnJ1c2hlZCBhZ2FpbnN0IG91cnMganVzdCBhZnRlciB0aGUgQmlnIEJhbmcsIGl0IGNvdWxkIGxlYXZlIGEgZmFpbnQgY2lyY3VsYXIgdGVtcGVyYXR1cmUgcmluZ1x1MjAxNGEgXCJidWJibGUtY29sbGlzaW9uIGJydWlzZVwiXHUyMDE0aW4gdGhlIENvc21pYyBNaWNyb3dhdmUgQmFja2dyb3VuZCAoQ01CKS4gQmFsYW5jZSB5b3VyIHNsaWRlcnMgdG8gY2xlYXIgc2Nhbm5lciBzdGF0aWMsIHRoZW4gdGFwIGFueSBjaXJjdWxhciByaW5nIG9uIHRoZSBza3ktbWFwIHRvIHRhZyBpdCEnLFxuICAgIGtleVRha2Vhd2F5OiAnQmVjYXVzZSBhc3Ryb25vbWVycyBjYW4gYWN0aXZlbHkgc2VhcmNoIHJlYWwgc2F0ZWxsaXRlIENNQiBtYXBzIGZvciBjaXJjdWxhciBicnVpc2VzLCB0aGlzIHNwZWNpZmljIHNpZ25hdHVyZSBpcyBhIFRlc3RhYmxlIEh5cG90aGVzaXMhJyxcbiAgfSxcbiAgbW9kZWxfaG9yaXpvbjoge1xuICAgIGlkOiAnbW9kZWxfaG9yaXpvbicsXG4gICAgYmFkZ2U6ICdORVcgTU9ERUwgQlJJRUZJTkcnLFxuICAgIHRpdGxlOiAnQ29zbWljIEhvcml6b24gUG9ja2V0cycsXG4gICAgYm9keTogJ0xpZ2h0IHRyYXZlbHMgYXQgYSBmaW5pdGUgc3BlZWQsIHNvIHdlIGNhbiBvbmx5IHNlZSBnYWxheGllcyBpbnNpZGUgb3VyIE9ic2VydmFibGUgVW5pdmVyc2UgKG91dCB0byB0aGUgQ29zbWljIEhvcml6b24pLiBTcGFjZSBhbG1vc3QgY2VydGFpbmx5IGNvbnRpbnVlcyBiZXlvbmQgdGhhdCBlZGdlIHdpdGggdGhlIHNhbWUgcGh5c2ljc1x1MjAxNGJ1dCBjbGFpbXMgYWJvdXQgd2hhdCBzaXRzIGJleW9uZCBvdXIgaG9yaXpvbiBjYW5ub3QgYmUgb2JzZXJ2ZWQgZGlyZWN0bHkgdG9kYXkuJyxcbiAgICBrZXlUYWtlYXdheTogJ1NlcGFyYXRlIHdoYXQgaXMgZGlyZWN0bHkgbWVhc3VyZWQgKHRoZSBDb3NtaWMgSG9yaXpvbiBsaW1pdCBpdHNlbGYgPSBQcm92ZW4gUGh5c2ljcykgZnJvbSB1bm9ic2VydmFibGUgcG9ja2V0cyBiZXlvbmQgaXQgKEZyb250aWVyIFNwZWN1bGF0aW9uKS4nLFxuICB9LFxuICBtb2RlbF9tYW55d29ybGRzOiB7XG4gICAgaWQ6ICdtb2RlbF9tYW55d29ybGRzJyxcbiAgICBiYWRnZTogJ05FVyBNT0RFTCBCUklFRklORycsXG4gICAgdGl0bGU6ICdRdWFudHVtIE1hbnktV29ybGRzJyxcbiAgICBib2R5OiAnUXVhbnR1bSBtZWNoYW5pY3MgaXMgb25lIG9mIHRoZSBtb3N0IGFjY3VyYXRlbHkgdGVzdGVkIHRoZW9yaWVzIGluIHBoeXNpY3MuIFRoZSBNYW55LVdvcmxkcyBpbnRlcnByZXRhdGlvbiB0YWtlcyBpdHMgd2F2ZS1mdW5jdGlvbiBtYXRoIGxpdGVyYWxseSwgc3VnZ2VzdGluZyBldmVyeSBxdWFudHVtIGV2ZW50IGJyYW5jaGVzIHJlYWxpdHkuIEhvd2V2ZXIsIGRlY29oZXJlbmNlIGlzb2xhdGVzIGJyYW5jaGVzIHNvIGNvbXBsZXRlbHkgdGhhdCBubyBleHBlcmltZW50IGNhbiBjdXJyZW50bHkgZGV0ZWN0IGFub3RoZXIgYnJhbmNoLicsXG4gICAga2V5VGFrZWF3YXk6ICdTdHJvbmcgbWF0aGVtYXRpY2FsIG1vdGl2YXRpb24gZG9lcyBOT1QgYXV0b21hdGljYWxseSBtZWFuIGFuIGlkZWEgaXMgZGlyZWN0bHkgdGVzdGFibGVcdTIwMTRjbGFzc2lmeSBjcm9zcy1icmFuY2ggY2xhaW1zIGhvbmVzdGx5IGFzIEZyb250aWVyIFNwZWN1bGF0aW9uIScsXG4gIH0sXG4gIG1vZGVsX2xhbmRzY2FwZToge1xuICAgIGlkOiAnbW9kZWxfbGFuZHNjYXBlJyxcbiAgICBiYWRnZTogJ05FVyBNT0RFTCBCUklFRklORycsXG4gICAgdGl0bGU6ICdTcGVjdWxhdGl2ZSAmIFBoaWxvc29waGljYWwgTGFuZHNjYXBlcycsXG4gICAgYm9keTogJ1NvbWUgZnJvbnRpZXIgcHJvcG9zYWxzXHUyMDE0c3VjaCBhcyBhbiBlbm9ybW91cyBTdHJpbmcgTGFuZHNjYXBlIG9yIGEgXCJNYXRoZW1hdGljYWwgVW5pdmVyc2VcIlx1MjAxNHRyeSB0byBleHBsYWluIHdoeSBwaHlzaWNhbCBjb25zdGFudHMgYXBwZWFyIGZpbmVseSB0dW5lZC4gV2hpbGUgZmFzY2luYXRpbmcgdG8gZXhwbG9yZSwgdGhleSByYXJlbHkgbWFrZSB1bmlxdWUsIGZhbHNpZmlhYmxlIHByZWRpY3Rpb25zIHRoYXQgdGVsZXNjb3BlcyBjYW4gdGVzdCByaWdodCBub3cuJyxcbiAgICBrZXlUYWtlYXdheTogJ0hvbmVzdCByZWZlcmVlcyBuZXZlciBzdGFtcCB1bnRlc3RhYmxlIHBoaWxvc29waHkgYXMgUHJvdmVuIFBoeXNpY3MuIExhYmVsIGl0IGNsZWFybHkgYXMgRnJvbnRpZXIgU3BlY3VsYXRpb24gdG8gcHJvdGVjdCBzY2llbnRpZmljIHJpZ29yLicsXG4gIH0sXG4gIHRpZXIyX3BlZXJfcmV2aWV3OiB7XG4gICAgaWQ6ICd0aWVyMl9wZWVyX3JldmlldycsXG4gICAgYmFkZ2U6ICdUSUVSIElJIFVOTE9DS0VEIFx1MDBCNyBSRUFMLVdPUkxEIFdPUktGTE9XJyxcbiAgICB0aXRsZTogJ1BlZXIgUmV2aWV3IENoZWNrbGlzdCAmIERlY29oZXJlbmNlIERhbXBlbmVyJyxcbiAgICBib2R5OiAnQ29uZ3JhdHVsYXRpb25zISBZb3VyIHJpZ29yIGVhcm5lZCBhbiBPYnNlcnZhdG9yeSBQZWVyLVJldmlldyBHcmFudC4gVHdvIHVwZ3JhZGVzIGFyZSBub3cgbGl2ZSBvbiB5b3VyIGRlc2s6ICgxKSBBIDNyZCBpbnN0cnVtZW50IHNsaWRlclx1MjAxNHRoZSBEZWNvaGVyZW5jZSBEYW1wZW5lclx1MjAxNHdoaWNoIGFsc28gZHJpZnRzIGFuZCBtdXN0IGJlIGtlcHQgaW4gdGhlIGdyZWVuIHpvbmUuICgyKSBBIHJlYWwtd29ybGQgUGVlciBSZXZpZXcgQ2hlY2tsaXN0IHdoZXJlIHlvdSB2ZXJpZnkgd2hldGhlciBlYWNoIHBhcGVyXFwncyBkYXRhIGlzIHJlcHJvZHVjaWJsZSBhbmQgd2hldGhlciBvcmRpbmFyeSBleHBsYW5hdGlvbnMgd2VyZSBydWxlZCBvdXQhJyxcbiAgICBrZXlUYWtlYXdheTogJ1JlYWwgcGVlciByZXZpZXdlcnMgY2hlY2sgQk9USCB0aGUgaGVhZGxpbmUgY2xhaW0gQU5EIHRoZSBxdWFsaXR5IG9mIHRoZSBldmlkZW5jZSBiZWZvcmUgc2lnbmluZyBvZmYuJyxcbiAgfSxcbiAgdGllcjNfZ3JhbnRfZXZhbDoge1xuICAgIGlkOiAndGllcjNfZ3JhbnRfZXZhbCcsXG4gICAgYmFkZ2U6ICdUSUVSIElJSSBVTkxPQ0tFRCBcdTAwQjcgR1JBTlQgQ0hBSVInLFxuICAgIHRpdGxlOiAnR3JhbnQgUHJvcG9zYWwgRXZhbHVhdGlvbicsXG4gICAgYm9keTogJ1dlbGNvbWUgdG8gdGhlIEZyb250aWVyIENvc21vbG9neSBDaGFpciEgUmVhbCByZXNlYXJjaCBidWRnZXRzIGFyZSBsaW1pdGVkLiBJbiBhZGRpdGlvbiB0byBjbGFzc2lmeWluZyBtb2RlbHMgYW5kIGNvbXBsZXRpbmcgcGVlciByZXZpZXcsIHlvdSBub3cgZGVjaWRlIGhvdyB0byBhbGxvY2F0ZSBmdW5kaW5nOiBcIkZ1bmQgT2JzZXJ2YXRpb25cIiBmb3IgdGVzdGFibGUgZW1waXJpY2FsIGh1bnRzLCBcIlJlcXVlc3QgUmV2aXNpb25cIiB3aGVuIGRhdGEgaXMgbm9pc3kgb3IgaW5jb21wbGV0ZSwgb3IgXCJBcmNoaXZlIGFzIFBoaWxvc29waHlcIiBmb3IgdW50ZXN0YWJsZSBzcGVjdWxhdGlvbi4nLFxuICAgIGtleVRha2Vhd2F5OiAnU21hcnQgZ3JhbnQgc3Rld2FyZHNoaXAgZnVuZHMgZmFsc2lmaWFibGUgZXhwZXJpbWVudHMgd2hpbGUgaG9uZXN0bHkgbGFiZWxpbmcgc3BlY3VsYXRpdmUgdGhlb3J5IGFzIHRoZW9yZXRpY2FsIHdvcmsuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDQVNFUzogQ2FzZURvc3NpZXJbXSA9IFtcbiAgLy8gQ0FTRSAxIChUdXRvcmlhbCBjYXNlKTogRXRlcm5hbCBJbmZsYXRpb24gQ01CIEJydWlzZVxuICB7XG4gICAgaWQ6ICdjYXNlXzAxX2NtYl9icnVpc2UnLFxuICAgIGNhc2VOdW1iZXI6ICdGSUxFICMwMS1DTUInLFxuICAgIHRpdGxlOiAnQ2lyY3VsYXIgQ29sZC1SaW5nIENhbmRpZGF0ZSBpbiBTa3ktTWFwIFNlY3RvciA0JyxcbiAgICB0aWVyUmVxdWlyZWQ6IDEsXG4gICAgc291cmNlTGFiOiAnU291dGggUG9sZSBNaWNyb3dhdmUgQXJyYXknLFxuICAgIHN1bW1hcnlNYXJrdXA6XG4gICAgICAnQXN0cm9ub21lcnMgc2Nhbm5pbmcgdGhlIFtbQ01CXV0gc3BvdHRlZCBhIGZhaW50IGNpcmN1bGFyIHRlbXBlcmF0dXJlIHJpbmcuIFRoZW9yaXN0cyBwcm9wb3NlIGl0IGNvdWxkIGJlIGEgW1tCdWJibGUtQ29sbGlzaW9uIEJydWlzZV1dIGxlZnQgd2hlbiBhbm90aGVyIHBvY2tldCB1bml2ZXJzZSBncmF6ZWQgb3VycyBkdXJpbmcgW1tFdGVybmFsIEluZmxhdGlvbl1dLicsXG4gICAgZXZpZGVuY2VCdWxsZXRzOiBbXG4gICAgICAnU2lnbmFsOiBEaXN0aW5jdCBjaXJjdWxhciByaW5nIGNhbmRpZGF0ZSB2aXNpYmxlIG9uY2Ugc2Nhbm5lciBzdGF0aWMgY2xlYXJzLicsXG4gICAgICAnUHJlZGljdGlvbjogTWFrZXMgYSBzcGVjaWZpYywgW1tGYWxzaWZpYWJsZV1dIGdlb21ldHJpYyBwYXR0ZXJuIGFzdHJvbm9tZXJzIGNhbiByZS1tZWFzdXJlLicsXG4gICAgICAnU3RhdHVzOiBOb3QgeWV0IHByb3ZlbiwgYnV0IGRpcmVjdGx5IHNlYXJjaGFibGUgaW4gc2t5LW1hcCBkYXRhLicsXG4gICAgXSxcbiAgICB2aXN1YWxpemVyTW9kZTogJ2NtYl9tYXAnLFxuICAgIGFub21hbGllczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2JydWlzZV9hbHBoYScsXG4gICAgICAgIG54OiAwLjI0LFxuICAgICAgICBueTogLTAuMTQsXG4gICAgICAgIHJhZGl1czogMC4yMixcbiAgICAgICAgbGFiZWw6ICdDaXJjdWxhciBDTUIgQnJ1aXNlIFJpbmcnLFxuICAgICAgICBpc1RydWVTaWduYXR1cmU6IHRydWUsXG4gICAgICAgIGNsdWVUZXh0OiAnQ2lyY3VsYXIgMi40XHUwMEIwIGNvbGQgcmluZyBkZXRlY3RlZCBcdTIwMTQgbWF0Y2hlcyBidWJibGUtY29sbGlzaW9uIGdlb21ldHJ5IScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVxdWlyZXNTY2FuVGFnOiB0cnVlLFxuICAgIGNvcnJlY3RNb2RlbDogJ2luZmxhdGlvbicsXG4gICAgY29ycmVjdFRlc3RhYmlsaXR5OiAndGVzdGFibGUnLFxuICAgIGdyYW50UmV3YXJkSzogMTMwLFxuICAgIGV4cGxhbmF0aW9uQ29ycmVjdDpcbiAgICAgICdTcG90IG9uISBDaXJjdWxhciBDTUIgcmluZ3MgYXJlIGEgY2xhc3NpYyBUZXN0YWJsZSBIeXBvdGhlc2lzIGZvciBFdGVybmFsIEluZmxhdGlvblx1MjAxNG5vdCB5ZXQgcHJvdmVuLCBidXQgc2NpZW50aWZpY2FsbHkgZmFsc2lmaWFibGUgd2l0aCBzaGFycGVyIHNreSBtYXBzLicsXG4gICAgZXhwbGFuYXRpb25Xcm9uZzpcbiAgICAgICdMb29rIGNsb3NlbHkgYXQgdGhlIGNsdWVzOiBhIGNpcmN1bGFyIENNQiBicnVpc2UgaXMgdGllZCB0byBFdGVybmFsIEluZmxhdGlvbiBCdWJibGVzIGFuZCBpcyBhIFRlc3RhYmxlIEh5cG90aGVzaXMgYmVjYXVzZSBzYXRlbGxpdGVzIGNhbiBzZWFyY2ggZm9yIGFuZCBmYWxzaWZ5IGl0LicsXG4gIH0sXG4gIC8vIENBU0UgMjogQ29zbWljIEhvcml6b24gUG9ja2V0cyAoU3BlY3VsYXRpdmUgYmV5b25kIGhvcml6b24pXG4gIHtcbiAgICBpZDogJ2Nhc2VfMDJfaG9yaXpvbl9wb2NrZXRzJyxcbiAgICBjYXNlTnVtYmVyOiAnRklMRSAjMDItSFJaJyxcbiAgICB0aXRsZTogJ0Rpc3RhbnQgR2FsYXh5IFBhdGNoIDEyMCBCaWxsaW9uIExpZ2h0LVllYXJzIEF3YXknLFxuICAgIHRpZXJSZXF1aXJlZDogMSxcbiAgICBzb3VyY2VMYWI6ICdEZWVwLUZpZWxkIEV4dHJhcG9sYXRpb24gR3JvdXAnLFxuICAgIHN1bW1hcnlNYXJrdXA6XG4gICAgICAnVXNpbmcgZmxhdC1zcGFjZSBtZWFzdXJlbWVudHMgb2Ygb3VyIFtbT2JzZXJ2YWJsZSBVbml2ZXJzZV1dLCBhIHBhcGVyIGFyZ3VlcyB0aGF0IGlkZW50aWNhbCBnYWxheHkgcG9ja2V0cyBleGlzdCBmYXIgYmV5b25kIG91ciBbW0Nvc21pYyBIb3Jpem9uXV0sIG9iZXlpbmcgdGhlIGV4YWN0IHNhbWUgbGF3cyBvZiBwaHlzaWNzLicsXG4gICAgZXZpZGVuY2VCdWxsZXRzOiBbXG4gICAgICAnTWVjaGFuaXNtOiBTaW1wbHkgbW9yZSBvZiB0aGUgc2FtZSBzcGFjZSBiZXlvbmQgdGhlIGxpZ2h0LXRyYXZlbCBsaW1pdC4nLFxuICAgICAgJ09ic2VydmF0aW9uOiBObyBsaWdodCBvciBzaWduYWwgZnJvbSBiZXlvbmQgdGhlIGhvcml6b24gY2FuIHJlYWNoIG91ciB0ZWxlc2NvcGVzLicsXG4gICAgICAnVmVyZGljdCBDbHVlOiBSZWFzb25hYmxlIGV4dHJhcG9sYXRpb24sIHlldCBzdHJpY3RseSB1bm9ic2VydmFibGUgZGlyZWN0bHkuJyxcbiAgICBdLFxuICAgIHZpc3VhbGl6ZXJNb2RlOiAnaG9yaXpvbl9jb25lJyxcbiAgICBhbm9tYWxpZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdob3Jpem9uX3JpbmcnLFxuICAgICAgICBueDogMC4wLFxuICAgICAgICBueTogMC4wLFxuICAgICAgICByYWRpdXM6IDAuMzIsXG4gICAgICAgIGxhYmVsOiAnNDYgR2x5IExpZ2h0LVRyYXZlbCBCb3VuZGFyeScsXG4gICAgICAgIGlzVHJ1ZVNpZ25hdHVyZTogdHJ1ZSxcbiAgICAgICAgY2x1ZVRleHQ6ICdMaWdodC1jb25lIGJvdW5kYXJ5IGNvbmZpcm1lZDogcmVnaW9ucyBvdXRzaWRlIGNhbm5vdCBzZW5kIHNpZ25hbHMgdG8gRWFydGguJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXF1aXJlc1NjYW5UYWc6IHRydWUsXG4gICAgY29ycmVjdE1vZGVsOiAnaG9yaXpvbicsXG4gICAgY29ycmVjdFRlc3RhYmlsaXR5OiAnc3BlY3VsYXRpdmUnLFxuICAgIGdyYW50UmV3YXJkSzogMTMwLFxuICAgIHdpemFyZFRyaWdnZXI6ICdtb2RlbF9ob3Jpem9uJyxcbiAgICBleHBsYW5hdGlvbkNvcnJlY3Q6XG4gICAgICAnSG9uZXN0IHJ1bGluZyEgQ29zbWljIEhvcml6b24gUG9ja2V0cyBhcmUgYSBuYXR1cmFsIGV4dHJhcG9sYXRpb24gb2YgZmxhdCBzcGFjZSwgYnV0IHNwZWNpZmljIHBvY2tldHMgYmV5b25kIHRoZSBsaWdodC10cmF2ZWwgbGltaXQgY2Fubm90IGJlIGRpcmVjdGx5IG9ic2VydmVkXHUyMDE0bWFraW5nIHRoZW0gRnJvbnRpZXIgU3BlY3VsYXRpb24uJyxcbiAgICBleHBsYW5hdGlvbldyb25nOlxuICAgICAgJ1RoaXMgZG9zc2llciBkZXNjcmliZXMgZGlzdGFudCByZWdpb25zIGJleW9uZCBvdXIgQ29zbWljIEhvcml6b24gd2l0aCB0aGUgc2FtZSBwaHlzaWNzLiBCZWNhdXNlIGxpZ2h0IGZyb20gdGhlcmUgY2Fubm90IHJlYWNoIHVzLCBkaXJlY3QgY2xhaW1zIGFib3V0IHRob3NlIHBvY2tldHMgcmVtYWluIEZyb250aWVyIFNwZWN1bGF0aW9uLicsXG4gIH0sXG4gIC8vIENBU0UgMzogUXVhbnR1bSBNYW55LVdvcmxkcyAoVGllciAyIHRyaWdnZXJzIGFmdGVyIDI1MGshKVxuICB7XG4gICAgaWQ6ICdjYXNlXzAzX21hbnlfd29ybGRzJyxcbiAgICBjYXNlTnVtYmVyOiAnRklMRSAjMDMtUU1XJyxcbiAgICB0aXRsZTogJ0RvdWJsZS1TbGl0IEJyYW5jaGluZyAmIFVub2JzZXJ2ZWQgT3V0Y29tZXMnLFxuICAgIHRpZXJSZXF1aXJlZDogMSxcbiAgICBzb3VyY2VMYWI6ICdGb3VuZGF0aW9ucyBvZiBRdWFudHVtIFRoZW9yeSBJbnN0aXR1dGUnLFxuICAgIHN1bW1hcnlNYXJrdXA6XG4gICAgICAnQSB0aGVvcmlzdCBhcmd1ZXMgdGhhdCBldmVyeSBwaG90b24gbWVhc3VyZW1lbnQgc3BsaXRzIHRoZSBbW1dhdmUgRnVuY3Rpb25dXSBpbnRvIHBhcmFsbGVsIGJyYW5jaGVzIHZpYSBbW0RlY29oZXJlbmNlXV0uIEJvdGggYnJhbmNoZXMgZXhpc3QgaW4gW1tRdWFudHVtIE1hbnktV29ybGRzXV0sIHRob3VnaCBuZWl0aGVyIGNhbiBjb21tdW5pY2F0ZS4nLFxuICAgIGV2aWRlbmNlQnVsbGV0czogW1xuICAgICAgJ01hdGg6IERpcmVjdGx5IGZvbGxvd3MgdGhlIHN0YW5kYXJkIFNjaHJcdTAwRjZkaW5nZXIgZXF1YXRpb24gd2l0aG91dCBleHRyYSBjb2xsYXBzZSBydWxlcy4nLFxuICAgICAgJ09ic2VydmF0aW9uOiBQcmVkaWN0cyB0aGUgZXhhY3Qgc2FtZSBsYWIgcmVhZGluZ3MgYXMgc3RhbmRhcmQgcXVhbnR1bSBtZWNoYW5pY3MuJyxcbiAgICAgICdWZXJkaWN0IENsdWU6IEhpZ2ggbWF0aGVtYXRpY2FsIGVsZWdhbmNlLCB6ZXJvIGNyb3NzLWJyYW5jaCBleHBlcmltZW50YWwgc2lnbmFsLicsXG4gICAgXSxcbiAgICB2aXN1YWxpemVyTW9kZTogJ3F1YW50dW1fYnJhbmNoJyxcbiAgICBhbm9tYWxpZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdicmFuY2hfbm9kZScsXG4gICAgICAgIG54OiAtMC4wOCxcbiAgICAgICAgbnk6IDAuMDQsXG4gICAgICAgIHJhZGl1czogMC4yNCxcbiAgICAgICAgbGFiZWw6ICdEZWNvaGVyZW5jZSBTcGxpdCBOb2RlJyxcbiAgICAgICAgaXNUcnVlU2lnbmF0dXJlOiB0cnVlLFxuICAgICAgICBjbHVlVGV4dDogJ0JyYW5jaGVzIHNlcGFyYXRlIGNsZWFubHlcdTIwMTRpbnRlcmZlcmVuY2UgdmFuaXNoZXMsIHByZXZlbnRpbmcgY3Jvc3MtYnJhbmNoIHRlc3RzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVxdWlyZXNTY2FuVGFnOiB0cnVlLFxuICAgIGNvcnJlY3RNb2RlbDogJ21hbnl3b3JsZHMnLFxuICAgIGNvcnJlY3RUZXN0YWJpbGl0eTogJ3NwZWN1bGF0aXZlJyxcbiAgICBwZWVyUmV2aWV3Q2hlY2tsaXN0OiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJfbWF0aCcsXG4gICAgICAgIGxhYmVsOiAnTWF0aCBtYXRjaGVzIHN0YW5kYXJkIHF1YW50dW0gZXF1YXRpb25zJyxcbiAgICAgICAgZGV0YWlsOiAnRG9zc2llciBjb25maXJtcyBpdCBmb2xsb3dzIHRoZSBTY2hyXHUwMEY2ZGluZ2VyIHdhdmUgZXF1YXRpb24uJyxcbiAgICAgICAgc2hvdWxkQ2hlY2s6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ByX2RpcmVjdF9zaWduYWwnLFxuICAgICAgICBsYWJlbDogJ0RpcmVjdCBzaWduYWwgZGV0ZWN0ZWQgZnJvbSBhbm90aGVyIGJyYW5jaCcsXG4gICAgICAgIGRldGFpbDogJ05vIGV4cGVyaW1lbnQgY2FuIGRldGVjdCBzaWduYWxzIGZyb20gYW5vdGhlciBicmFuY2guJyxcbiAgICAgICAgc2hvdWxkQ2hlY2s6IGZhbHNlLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGdyYW50UmV3YXJkSzogMTQwLFxuICAgIHdpemFyZFRyaWdnZXI6ICdtb2RlbF9tYW55d29ybGRzJyxcbiAgICBleHBsYW5hdGlvbkNvcnJlY3Q6XG4gICAgICAnUmlnb3JvdXMgY2FsbCEgUXVhbnR1bSBNYW55LVdvcmxkcyBoYXMgc3Ryb25nIG1hdGhlbWF0aWNhbCBtb3RpdmF0aW9uLCBidXQgYmVjYXVzZSBkZWNvaGVyZW5jZSBwcmV2ZW50cyBjcm9zcy1icmFuY2ggc2lnbmFscywgaXQgbXVzdCBiZSBjbGFzc2lmaWVkIGhvbmVzdGx5IGFzIEZyb250aWVyIFNwZWN1bGF0aW9uLicsXG4gICAgZXhwbGFuYXRpb25Xcm9uZzpcbiAgICAgICdXYXZlLWZ1bmN0aW9uIGJyYW5jaGluZyB2aWEgZGVjb2hlcmVuY2UgYmVsb25ncyB0byBRdWFudHVtIE1hbnktV29ybGRzLiBXaXRob3V0IGEgdW5pcXVlIGV4cGVyaW1lbnQgdGhhdCBkaXN0aW5ndWlzaGVzIGl0IGZyb20gb3RoZXIgaW50ZXJwcmV0YXRpb25zLCBpdHMgdGVzdGFiaWxpdHkgaXMgRnJvbnRpZXIgU3BlY3VsYXRpb24uJyxcbiAgfSxcbiAgLy8gQ0FTRSA0OiBQcm92ZW4gUGh5c2ljcyBDb250cm9sISAoQ29zbWljIEhvcml6b24gUmVkc2hpZnQgTWVhc3VyZW1lbnQpXG4gIHtcbiAgICBpZDogJ2Nhc2VfMDRfaG9yaXpvbl9wcm92ZW4nLFxuICAgIGNhc2VOdW1iZXI6ICdGSUxFICMwNC1DQUwnLFxuICAgIHRpdGxlOiAnQ2FsaWJyYXRpb24gQ2hlY2s6IEZpbml0ZSBMaWdodC1UcmF2ZWwgSG9yaXpvbiAmIFJlZHNoaWZ0JyxcbiAgICB0aWVyUmVxdWlyZWQ6IDEsXG4gICAgc291cmNlTGFiOiAnT3JiaXRhbCBJbmZyYXJlZCBUZWxlc2NvcGUgVGVhbScsXG4gICAgc3VtbWFyeU1hcmt1cDpcbiAgICAgICdJbmRlcGVuZGVudCB0ZWxlc2NvcGVzIG1lYXN1cmVkIGV4dHJlbWUgW1tSZWRzaGlmdF1dIGluIGFuY2llbnQgZ2FsYXhpZXMgbmVhciB0aGUgZWRnZSBvZiBvdXIgW1tPYnNlcnZhYmxlIFVuaXZlcnNlXV0sIGNvbmZpcm1pbmcgdGhhdCBsaWdodCB0cmF2ZWwgY3JlYXRlcyBhIHJlYWwgW1tDb3NtaWMgSG9yaXpvbl1dIGJvdW5kYXJ5LicsXG4gICAgZXZpZGVuY2VCdWxsZXRzOiBbXG4gICAgICAnT2JzZXJ2YXRpb246IFRob3VzYW5kcyBvZiByZXBlYXRhYmxlIHRlbGVzY29wZSBzcGVjdHJhIG1hdGNoIHRoZSBzYW1lIGV4cGFuc2lvbiBjdXJ2ZS4nLFxuICAgICAgJ1Njb3BlOiBDbGFpbXMgT05MWSB0aGF0IG91ciBvYnNlcnZhYmxlIGhvcml6b24gZXhpc3RzXHUyMDE0bm90IHVudmVyaWZpZWQgcG9ja2V0cyBiZXlvbmQgaXQuJyxcbiAgICAgICdWZXJkaWN0IENsdWU6IERpcmVjdGx5IG1lYXN1cmVkLCByZXBlYXRhYmxlLCBhbmQgdmVyaWZpZWQgYnkgbXVsdGlwbGUgb2JzZXJ2YXRvcmllcy4nLFxuICAgIF0sXG4gICAgdmlzdWFsaXplck1vZGU6ICdob3Jpem9uX2NvbmUnLFxuICAgIGFub21hbGllczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3JlZHNoaWZ0X21hcmtlcicsXG4gICAgICAgIG54OiAtMC4yOCxcbiAgICAgICAgbnk6IC0wLjE4LFxuICAgICAgICByYWRpdXM6IDAuMixcbiAgICAgICAgbGFiZWw6ICdIaWdoLVJlZHNoaWZ0IEdhbGF4eSBBcmMnLFxuICAgICAgICBpc1RydWVTaWduYXR1cmU6IHRydWUsXG4gICAgICAgIGNsdWVUZXh0OiAnU3BlY3RyYSB2ZXJpZmllZCBhY3Jvc3MgMyBpbmRlcGVuZGVudCB0ZWxlc2NvcGVzOiBlc3RhYmxpc2hlZCBvYnNlcnZhdGlvbmFsIHBoeXNpY3MhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXF1aXJlc1NjYW5UYWc6IHRydWUsXG4gICAgY29ycmVjdE1vZGVsOiAnaG9yaXpvbicsXG4gICAgY29ycmVjdFRlc3RhYmlsaXR5OiAncHJvdmVuJyxcbiAgICBwZWVyUmV2aWV3Q2hlY2tsaXN0OiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJfcmVwZWF0JyxcbiAgICAgICAgbGFiZWw6ICdEYXRhIHJlcGxpY2F0ZWQgYnkgaW5kZXBlbmRlbnQgb2JzZXJ2YXRvcmllcycsXG4gICAgICAgIGRldGFpbDogJ011bHRpcGxlIHRlbGVzY29wZXMgY29uZmlybWVkIHRoZSBzYW1lIHJlZHNoaWZ0IGN1cnZlLicsXG4gICAgICAgIHNob3VsZENoZWNrOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwcl9leHRyYXAnLFxuICAgICAgICBsYWJlbDogJ0NsYWltcyBkaXJlY3QgcGhvdG9zIGJleW9uZCB0aGUgaG9yaXpvbicsXG4gICAgICAgIGRldGFpbDogJ1RoZSBwYXBlciBjYXJlZnVsbHkgbGltaXRzIGl0cyBjbGFpbSB0byB0aGUgb2JzZXJ2YWJsZSBob3Jpem9uIGl0c2VsZi4nLFxuICAgICAgICBzaG91bGRDaGVjazogZmFsc2UsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZ3JhbnRSZXdhcmRLOiAxNDAsXG4gICAgZXhwbGFuYXRpb25Db3JyZWN0OlxuICAgICAgJ0V4Y2VsbGVudCBkaXNjcmltaW5hdGlvbiEgS25vd2luZyB3aGVuIHNvbWV0aGluZyBJUyBQcm92ZW4gUGh5c2ljcyBpcyBqdXN0IGFzIGltcG9ydGFudCBhcyBzcG90dGluZyBzcGVjdWxhdGlvbi4gVGhlIGV4aXN0ZW5jZSBvZiBvdXIgQ29zbWljIEhvcml6b24gaXMgZGlyZWN0bHkgY29uZmlybWVkIGJ5IHJlZHNoaWZ0IG1lYXN1cmVtZW50cy4nLFxuICAgIGV4cGxhbmF0aW9uV3Jvbmc6XG4gICAgICAnTm90aWNlIHRoZSBjYXJlZnVsIHdvcmRpbmc6IHRoaXMgcGFwZXIgb25seSBjbGFpbXMgdGhlIG1lYXN1cmFibGUgQ29zbWljIEhvcml6b24gYm91bmRhcnkgYmFja2VkIGJ5IHJlcGVhdGFibGUgcmVkc2hpZnQgc3BlY3RyYVx1MjAxNHRoYXQgaXMgUHJvdmVuIFBoeXNpY3MgdW5kZXIgdGhlIENvc21pYyBIb3Jpem9uIG1vZGVsIScsXG4gIH0sXG4gIC8vIENBU0UgNTogU3BlY3VsYXRpdmUgTGFuZHNjYXBlXG4gIHtcbiAgICBpZDogJ2Nhc2VfMDVfc3RyaW5nX2xhbmRzY2FwZScsXG4gICAgY2FzZU51bWJlcjogJ0ZJTEUgIzA1LUxORCcsXG4gICAgdGl0bGU6ICcxMF41MDAgRXh0cmEtRGltZW5zaW9uYWwgVmFjdWEgUHJvcG9zYWwnLFxuICAgIHRpZXJSZXF1aXJlZDogMixcbiAgICBzb3VyY2VMYWI6ICdIaWdoLUVuZXJneSBUaGVvcnkgQ29sbG9xdWl1bScsXG4gICAgc3VtbWFyeU1hcmt1cDpcbiAgICAgICdSZXNlYXJjaGVycyBtYXAgYSB2YXN0IFtbU3RyaW5nIExhbmRzY2FwZV1dIG9mIG1hdGhlbWF0aWNhbCBzb2x1dGlvbnMsIHByb3Bvc2luZyB0aGF0IGV2ZXJ5IHBvc3NpYmxlIHNldCBvZiBwaHlzaWNhbCBjb25zdGFudHMgZXhpc3RzIHNvbWV3aGVyZSB0byBleHBsYWluIHdoeSBvdXIgdW5pdmVyc2Ugc3VwcG9ydHMgc3RhcnMgYW5kIGxpZmUuJyxcbiAgICBldmlkZW5jZUJ1bGxldHM6IFtcbiAgICAgICdNZWNoYW5pc206IFZhc3QgbGFuZHNjYXBlIG9mIHRoZW9yZXRpY2FsIGV4dHJhLWRpbWVuc2lvbmFsIGdlb21ldHJpZXMuJyxcbiAgICAgICdPYnNlcnZhdGlvbjogTm8gY3VycmVudCB0ZWxlc2NvcGUgb3IgcGFydGljbGUgY29sbGlkZXIgY2FuIHJlYWNoIHRoZSByZXF1aXJlZCBlbmVyZ3kgc2NhbGUuJyxcbiAgICAgICdWZXJkaWN0IENsdWU6IE5vIFtbRmFsc2lmaWFibGVdXSBleHBlcmltZW50YWwgcHJlZGljdGlvbiBpcyBwcm9wb3NlZC4nLFxuICAgIF0sXG4gICAgdmlzdWFsaXplck1vZGU6ICdsYW5kc2NhcGVfbWFuaWZvbGQnLFxuICAgIGFub21hbGllczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3ZhbGxleV9wZWFrJyxcbiAgICAgICAgbng6IDAuMTYsXG4gICAgICAgIG55OiAwLjA4LFxuICAgICAgICByYWRpdXM6IDAuMjQsXG4gICAgICAgIGxhYmVsOiAnVGhlb3JldGljYWwgRW5lcmd5IE1pbmltdW0nLFxuICAgICAgICBpc1RydWVTaWduYXR1cmU6IHRydWUsXG4gICAgICAgIGNsdWVUZXh0OiAnUHVyZWx5IG1hdGhlbWF0aWNhbCBtaW5pbXVtXHUyMDE0emVybyBlbXBpcmljYWwgdGVsZXNjb3BlIHNpZ25hbCBhdHRhY2hlZC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlcXVpcmVzU2NhblRhZzogdHJ1ZSxcbiAgICBjb3JyZWN0TW9kZWw6ICdsYW5kc2NhcGUnLFxuICAgIGNvcnJlY3RUZXN0YWJpbGl0eTogJ3NwZWN1bGF0aXZlJyxcbiAgICBwZWVyUmV2aWV3Q2hlY2tsaXN0OiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJfZmFsc2lmaWFibGUnLFxuICAgICAgICBsYWJlbDogJ0luY2x1ZGVzIGEgZmFsc2lmaWFibGUgdGVsZXNjb3BlIHRlc3QnLFxuICAgICAgICBkZXRhaWw6ICdObyBleHBlcmltZW50IG9yIHRlbGVzY29wZSB0ZXN0IGlzIGN1cnJlbnRseSBwb3NzaWJsZS4nLFxuICAgICAgICBzaG91bGRDaGVjazogZmFsc2UsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ByX2hvbmVzdF9saW1pdHMnLFxuICAgICAgICBsYWJlbDogJ0NsZWFybHkgc3RhdGVzIG9ic2VydmF0aW9uYWwgbGltaXRzJyxcbiAgICAgICAgZGV0YWlsOiAnVGhlIGRvc3NpZXIgb3Blbmx5IG5vdGVzIGNvbGxpZGVycyBjYW5ub3QgcmVhY2ggdGhlc2UgZW5lcmdpZXMuJyxcbiAgICAgICAgc2hvdWxkQ2hlY2s6IHRydWUsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZ3JhbnRSZXdhcmRLOiAxNTAsXG4gICAgd2l6YXJkVHJpZ2dlcjogJ21vZGVsX2xhbmRzY2FwZScsXG4gICAgZXhwbGFuYXRpb25Db3JyZWN0OlxuICAgICAgJ1dlbGwganVkZ2VkISBUaGUgU3RyaW5nIExhbmRzY2FwZSBpcyBhbiBpbnRyaWd1aW5nIG1hdGhlbWF0aWNhbCBpZGVhLCBidXQgd2l0aG91dCBhIGZhbHNpZmlhYmxlIHRlc3QgaXQgYmVsb25ncyB1bmRlciBTcGVjdWxhdGl2ZSBMYW5kc2NhcGVzIGFuZCBGcm9udGllciBTcGVjdWxhdGlvbi4nLFxuICAgIGV4cGxhbmF0aW9uV3Jvbmc6XG4gICAgICAnQSB2YXN0IDEwXjUwMCB2YWN1dW0gbGFuZHNjYXBlIHdpdGggbm8gY29sbGlkZXIgb3IgdGVsZXNjb3BlIHRlc3QgaXMgYSBjbGFzc2ljIFNwZWN1bGF0aXZlIExhbmRzY2FwZVx1MjAxNGFuZCBtdXN0IGJlIHJhdGVkIGhvbmVzdGx5IGFzIEZyb250aWVyIFNwZWN1bGF0aW9uLicsXG4gIH0sXG4gIC8vIENBU0UgNjogRXRlcm5hbCBJbmZsYXRpb24gQ01CIFBvbGFyaXphdGlvbiBUZXN0IChUaWVyIDIpXG4gIHtcbiAgICBpZDogJ2Nhc2VfMDZfY21iX3BvbGFyaXphdGlvbicsXG4gICAgY2FzZU51bWJlcjogJ0ZJTEUgIzA2LVBPTCcsXG4gICAgdGl0bGU6ICdDcm9zcy1DaGVja2luZyBhIERvdWJsZS1SaW5nIENNQiBQb2xhcml6YXRpb24gU2lnbmF0dXJlJyxcbiAgICB0aWVyUmVxdWlyZWQ6IDIsXG4gICAgc291cmNlTGFiOiAnUG9sYXJpbWV0cnkgU2F0ZWxsaXRlIENvbnNvcnRpdW0nLFxuICAgIHN1bW1hcnlNYXJrdXA6XG4gICAgICAnQSBmb2xsb3ctdXAgc3R1ZHkgY2hlY2tzIHdoZXRoZXIgYSBzdXNwZWN0ZWQgW1tCdWJibGUtQ29sbGlzaW9uIEJydWlzZV1dIGluIHRoZSBbW0NNQl1dIGFsc28gc2hvd3MgbWF0Y2hpbmcgcmFkaWFsIHBvbGFyaXphdGlvblx1MjAxNGEgc3RyaWN0ZXIgW1tUZXN0YWJpbGl0eV1dIGNoZWNrIGZvciBbW0V0ZXJuYWwgSW5mbGF0aW9uXV0uJyxcbiAgICBldmlkZW5jZUJ1bGxldHM6IFtcbiAgICAgICdNZWNoYW5pc206IFR3byBleHBhbmRpbmcgW1tGYWxzZSBWYWN1dW1dXSBidWJibGVzIGNvbGxpZGluZyBpbiB0aGUgZWFybHkgdW5pdmVyc2UuJyxcbiAgICAgICdBbHRlcm5hdGl2ZSBDaGVjazogVGVhbSBzdWJ0cmFjdGVkIGZvcmVncm91bmQgTWlsa3kgV2F5IGR1c3Qgbm9pc2UgZmlyc3QuJyxcbiAgICAgICdWZXJkaWN0IENsdWU6IElmIHBvbGFyaXphdGlvbiBpcyBhYnNlbnQsIHRoZSBjb2xsaXNpb24gaHlwb3RoZXNpcyBpcyBydWxlZCBvdXQhJyxcbiAgICBdLFxuICAgIHZpc3VhbGl6ZXJNb2RlOiAnY21iX21hcCcsXG4gICAgYW5vbWFsaWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnJ1aXNlX2JldGEnLFxuICAgICAgICBueDogLTAuMjYsXG4gICAgICAgIG55OiAwLjE0LFxuICAgICAgICByYWRpdXM6IDAuMjEsXG4gICAgICAgIGxhYmVsOiAnUG9sYXJpemVkIENNQiBSaW5nIENhbmRpZGF0ZScsXG4gICAgICAgIGlzVHJ1ZVNpZ25hdHVyZTogdHJ1ZSxcbiAgICAgICAgY2x1ZVRleHQ6ICdSYWRpYWwgcG9sYXJpemF0aW9uIHRlc3QgcmVnaW9uIGlzb2xhdGVkIGFmdGVyIE1pbGt5IFdheSBkdXN0IHJlbW92YWwhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXF1aXJlc1NjYW5UYWc6IHRydWUsXG4gICAgY29ycmVjdE1vZGVsOiAnaW5mbGF0aW9uJyxcbiAgICBjb3JyZWN0VGVzdGFiaWxpdHk6ICd0ZXN0YWJsZScsXG4gICAgcGVlclJldmlld0NoZWNrbGlzdDogW1xuICAgICAge1xuICAgICAgICBpZDogJ3ByX2R1c3QnLFxuICAgICAgICBsYWJlbDogJ0ZvcmVncm91bmQgZHVzdCBub2lzZSBzdWJ0cmFjdGVkJyxcbiAgICAgICAgZGV0YWlsOiAnVGVhbSBjaGVja2VkIGFuZCByZW1vdmVkIE1pbGt5IFdheSBkdXN0IGNvbnRhbWluYXRpb24uJyxcbiAgICAgICAgc2hvdWxkQ2hlY2s6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ByX2ZhbHNpZnknLFxuICAgICAgICBsYWJlbDogJ0NsZWFyIGNyaXRlcmlvbiB0byBydWxlIG91dCBoeXBvdGhlc2lzJyxcbiAgICAgICAgZGV0YWlsOiAnQWJzZW5jZSBvZiByYWRpYWwgcG9sYXJpemF0aW9uIGNsZWFubHkgZmFsc2lmaWVzIHRoZSBicnVpc2UgY2xhaW0uJyxcbiAgICAgICAgc2hvdWxkQ2hlY2s6IHRydWUsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdEdyYW50QWN0aW9uOiAnZnVuZF9vYnNlcnZhdGlvbicsXG4gICAgZ3JhbnRSZXdhcmRLOiAxNjAsXG4gICAgZXhwbGFuYXRpb25Db3JyZWN0OlxuICAgICAgJ091dHN0YW5kaW5nIHBlZXIgcmV2aWV3ISBTdWJ0cmFjdGluZyBNaWxreSBXYXkgZHVzdCBhbmQgZGVmaW5pbmcgYSBjbGVhciBmYWxzaWZpY2F0aW9uIHRlc3QgbWFrZXMgdGhpcyBFdGVybmFsIEluZmxhdGlvbiBDTUIgY2hlY2sgYSBtb2RlbCBUZXN0YWJsZSBIeXBvdGhlc2lzLicsXG4gICAgZXhwbGFuYXRpb25Xcm9uZzpcbiAgICAgICdMb29rIGF0IHRoZSBtZWNoYW5pc20gYW5kIG1ldGhvZDogY2hlY2tpbmcgQ01CIHBvbGFyaXphdGlvbiBmb3IgYnViYmxlIGNvbGxpc2lvbnMgYWZ0ZXIgc3VidHJhY3RpbmcgZHVzdCBpcyBFdGVybmFsIEluZmxhdGlvbiBCdWJibGVzIHJhdGVkIGFzIGEgVGVzdGFibGUgSHlwb3RoZXNpcy4nLFxuICB9LFxuICAvLyBDQVNFIDc6IFRpZXIgMyBHcmFudCBFdmFsdWF0aW9uIFx1MjAxNCBTcGVjdWxhdGl2ZSBNYXRoZW1hdGljYWwgVW5pdmVyc2VcbiAge1xuICAgIGlkOiAnY2FzZV8wN19tYXRoX3VuaXZlcnNlJyxcbiAgICBjYXNlTnVtYmVyOiAnRklMRSAjMDctUEhJJyxcbiAgICB0aXRsZTogJ0dyYW50IFBpdGNoOiBcIkV2ZXJ5IE1hdGhlbWF0aWNhbCBFcXVhdGlvbiBJcyBhIFBoeXNpY2FsIFVuaXZlcnNlXCInLFxuICAgIHRpZXJSZXF1aXJlZDogMyxcbiAgICBzb3VyY2VMYWI6ICdNZXRhcGh5c2ljcyAmIENvc21vbG9neSBTeW1wb3NpdW0nLFxuICAgIHN1bW1hcnlNYXJrdXA6XG4gICAgICAnQSBib2xkIGVzc2F5IHByb3Bvc2VzIHRoYXQgYWxsIGNvbnNpc3RlbnQgbWF0aGVtYXRpY2FsIHN0cnVjdHVyZXMgbGl0ZXJhbGx5IGV4aXN0IGFzIHNlcGFyYXRlIHVuaXZlcnNlcy4gSXQgcmVxdWVzdHMgJDQwMGsgZm9yIGFuIG9ic2VydmF0b3J5LCB0aG91Z2ggaXQgYWRtaXRzIG5vIFtbVGVzdGFiaWxpdHldXSBwcm90b2NvbCBleGlzdHMuJyxcbiAgICBldmlkZW5jZUJ1bGxldHM6IFtcbiAgICAgICdNZWNoYW5pc206IFB1cmVseSBwaGlsb3NvcGhpY2FsL21hdGhlbWF0aWNhbCBtdWx0aXZlcnNlIGxhbmRzY2FwZS4nLFxuICAgICAgJ0RhdGE6IFplcm8gb2JzZXJ2YXRpb25hbCBzaWduYXR1cmVzIG9yIGxhYm9yYXRvcnkgZXhwZXJpbWVudHMgZGVzY3JpYmVkLicsXG4gICAgICAnR3JhbnQgTm90ZTogUmVxdWVzdGluZyB0ZWxlc2NvcGUgZnVuZGluZyB3aXRob3V0IGFueSB0ZWxlc2NvcGUgdGFyZ2V0IScsXG4gICAgXSxcbiAgICB2aXN1YWxpemVyTW9kZTogJ2xhbmRzY2FwZV9tYW5pZm9sZCcsXG4gICAgYW5vbWFsaWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbm9fc2lnbmFsJyxcbiAgICAgICAgbng6IC0wLjEsXG4gICAgICAgIG55OiAtMC4wNSxcbiAgICAgICAgcmFkaXVzOiAwLjI0LFxuICAgICAgICBsYWJlbDogJ0Fic3RyYWN0IFBvbHl0b3BlIENvbmNlcHQnLFxuICAgICAgICBpc1RydWVTaWduYXR1cmU6IHRydWUsXG4gICAgICAgIGNsdWVUZXh0OiAnUGhpbG9zb3BoaWNhbCBzdHJ1Y3R1cmUgb25seVx1MjAxNG5vIHBoeXNpY2FsIG1lYXN1cmVtZW50IHRhcmdldCBmb3VuZC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlcXVpcmVzU2NhblRhZzogdHJ1ZSxcbiAgICBjb3JyZWN0TW9kZWw6ICdsYW5kc2NhcGUnLFxuICAgIGNvcnJlY3RUZXN0YWJpbGl0eTogJ3NwZWN1bGF0aXZlJyxcbiAgICBwZWVyUmV2aWV3Q2hlY2tsaXN0OiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJfdGFyZ2V0JyxcbiAgICAgICAgbGFiZWw6ICdJZGVudGlmaWVzIGEgbWVhc3VyYWJsZSB0ZWxlc2NvcGUgdGFyZ2V0JyxcbiAgICAgICAgZGV0YWlsOiAnTm8gcGh5c2ljYWwgb2JzZXJ2YWJsZSBpcyBwcm9wb3NlZCBmb3IgdGhlIHJlcXVlc3RlZCBvYnNlcnZhdG9yeS4nLFxuICAgICAgICBzaG91bGRDaGVjazogZmFsc2UsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ByX3RyYW5zcGFyZW50JyxcbiAgICAgICAgbGFiZWw6ICdPcGVubHkgYWRtaXRzIGxhY2sgb2YgZW1waXJpY2FsIHRlc3QnLFxuICAgICAgICBkZXRhaWw6ICdUaGUgYXV0aG9ycyBjYW5kaWRseSBub3RlIG5vIHRlc3QgcHJvdG9jb2wgZXhpc3RzIHlldC4nLFxuICAgICAgICBzaG91bGRDaGVjazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0R3JhbnRBY3Rpb246ICdhcmNoaXZlX3BoaWxvc29waHknLFxuICAgIGdyYW50UmV3YXJkSzogMTcwLFxuICAgIGV4cGxhbmF0aW9uQ29ycmVjdDpcbiAgICAgICdXaXNlIGdyYW50IHN0ZXdhcmRzaGlwISBQaGlsb3NvcGh5IGhhcyB2YWx1ZSwgYnV0IHRlbGVzY29wZSBmdW5kaW5nIHNob3VsZCBnbyB0byB0ZXN0YWJsZSBvYnNlcnZhdGlvbnMuIEFyY2hpdmluZyB1bnRlc3RhYmxlIGlkZWFzIGFzIHBoaWxvc29waHkga2VlcHMgY29zbW9sb2d5IGhvbmVzdC4nLFxuICAgIGV4cGxhbmF0aW9uV3Jvbmc6XG4gICAgICAnVGhpcyBpcyBhIFNwZWN1bGF0aXZlIExhbmRzY2FwZSAoRnJvbnRpZXIgU3BlY3VsYXRpb24pLiBCZWNhdXNlIGl0IG9mZmVycyBubyBtZWFzdXJhYmxlIHRlbGVzY29wZSB0YXJnZXQsIHRoZSByaWdodCBncmFudCBhY3Rpb24gaXMgQXJjaGl2ZSBhcyBQaGlsb3NvcGh5LicsXG4gIH0sXG4gIC8vIENBU0UgODogVGllciAzIEdyYW50IEV2YWx1YXRpb24gXHUyMDE0IE5vaXN5IENNQiBCcnVpc2UgTmVlZGluZyBSZXZpc2lvblxuICB7XG4gICAgaWQ6ICdjYXNlXzA4X25vaXN5X2JydWlzZScsXG4gICAgY2FzZU51bWJlcjogJ0ZJTEUgIzA4LVJFVicsXG4gICAgdGl0bGU6ICdVbmZpbHRlcmVkIFNreS1NYXAgQ2xhaW06IFwiQ2VydGFpbiBCdWJibGUgQ29sbGlzaW9uIEZvdW5kIVwiJyxcbiAgICB0aWVyUmVxdWlyZWQ6IDMsXG4gICAgc291cmNlTGFiOiAnUmFwaWQgUHJlcHJpbnQgU2VydmVyJyxcbiAgICBzdW1tYXJ5TWFya3VwOlxuICAgICAgJ0FuIGV4Y2l0ZWQgcHJlcHJpbnQgY2xhaW1zIGEgZ3VhcmFudGVlZCBbW0J1YmJsZS1Db2xsaXNpb24gQnJ1aXNlXV0gZnJvbSBbW0V0ZXJuYWwgSW5mbGF0aW9uXV0sIGJ1dCBza2lwcGVkIFtbUGVlciBSZXZpZXddXSBhbmQgZm9yZ290IHRvIGZpbHRlciBvdXQgaW5zdHJ1bWVudGFsIGNhbWVyYSBzdHJlYWtzIGluIHRoZSBbW0NNQl1dIG1hcC4nLFxuICAgIGV2aWRlbmNlQnVsbGV0czogW1xuICAgICAgJ01lY2hhbmlzbTogRXRlcm5hbCBJbmZsYXRpb24gYnViYmxlIGNvbGxpc2lvbiBoeXBvdGhlc2lzLicsXG4gICAgICAnRmxhdzogUmF3IHNjYW4gc3RpbGwgY29udGFpbnMgdW5jYWxpYnJhdGVkIHNhdGVsbGl0ZSBzdHJlYWsgYXJ0aWZhY3RzLicsXG4gICAgICAnR3JhbnQgTm90ZTogVGVzdGFibGUgaWRlYSwgYnV0IG1ldGhvZG9sb2d5IG5lZWRzIGNsZWFudXAgYmVmb3JlIGZ1bmRpbmcuJyxcbiAgICBdLFxuICAgIHZpc3VhbGl6ZXJNb2RlOiAnY21iX21hcCcsXG4gICAgYW5vbWFsaWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnJ1aXNlX25vaXN5JyxcbiAgICAgICAgbng6IDAuMTgsXG4gICAgICAgIG55OiAwLjE4LFxuICAgICAgICByYWRpdXM6IDAuMjIsXG4gICAgICAgIGxhYmVsOiAnVW5jYWxpYnJhdGVkIFJpbmcgLyBTdHJlYWsnLFxuICAgICAgICBpc1RydWVTaWduYXR1cmU6IHRydWUsXG4gICAgICAgIGNsdWVUZXh0OiAnUG9zc2libGUgcmluZyBvdmVybGFwcyBjYW1lcmEgc2Nhbi1zdHJlYWsgYXJ0aWZhY3RcdTIwMTRuZWVkcyByZWNhbGlicmF0aW9uIScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVxdWlyZXNTY2FuVGFnOiB0cnVlLFxuICAgIGNvcnJlY3RNb2RlbDogJ2luZmxhdGlvbicsXG4gICAgY29ycmVjdFRlc3RhYmlsaXR5OiAndGVzdGFibGUnLFxuICAgIHBlZXJSZXZpZXdDaGVja2xpc3Q6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwcl9zdHJlYWsnLFxuICAgICAgICBsYWJlbDogJ0luc3RydW1lbnRhbCBjYW1lcmEgc3RyZWFrcyByZW1vdmVkJyxcbiAgICAgICAgZGV0YWlsOiAnVGhlIHByZXByaW50IHNraXBwZWQgYXJ0aWZhY3QgZmlsdGVyaW5nIScsXG4gICAgICAgIHNob3VsZENoZWNrOiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJfdGVzdGFibGVfaWRlYScsXG4gICAgICAgIGxhYmVsOiAnVW5kZXJseWluZyBoeXBvdGhlc2lzIGlzIHRlc3RhYmxlIGluIHByaW5jaXBsZScsXG4gICAgICAgIGRldGFpbDogJ09uY2UgY2xlYW5lZCwgQ01CIHJpbmcgc2VhcmNoZXMgYXJlIGdlbnVpbmVseSB0ZXN0YWJsZS4nLFxuICAgICAgICBzaG91bGRDaGVjazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0R3JhbnRBY3Rpb246ICdyZXF1ZXN0X3JldmlzaW9uJyxcbiAgICBncmFudFJld2FyZEs6IDE4MCxcbiAgICBleHBsYW5hdGlvbkNvcnJlY3Q6XG4gICAgICAnVGV4dGJvb2sgcmVmZXJlZSB3b3JrISBUaGUgRXRlcm5hbCBJbmZsYXRpb24gYnJ1aXNlIHNlYXJjaCBpcyBhIFRlc3RhYmxlIEh5cG90aGVzaXMsIGJ1dCBzbG9wcHkgZGF0YSBmaWx0ZXJpbmcgbWVhbnMgeW91IHNob3VsZCBSZXF1ZXN0IFJldmlzaW9uIGJlZm9yZSBhd2FyZGluZyBmdWxsIG9ic2VydmF0aW9uIGZ1bmRzLicsXG4gICAgZXhwbGFuYXRpb25Xcm9uZzpcbiAgICAgICdUaGlzIGlzIGFuIEV0ZXJuYWwgSW5mbGF0aW9uIFRlc3RhYmxlIEh5cG90aGVzaXMsIGJ1dCBiZWNhdXNlIHRoZSB0ZWFtIHNraXBwZWQgYXJ0aWZhY3QgZmlsdGVyaW5nLCB0aGUgcmlnb3JvdXMgZGVjaXNpb24gaXMgUmVxdWVzdCBSZXZpc2lvbi4nLFxuICB9LFxuICAvLyBDQVNFIDk6IFRpZXIgMyBcdTIwMTQgUHJvdmVuIFF1YW50dW0gRGVjb2hlcmVuY2UgTGFiIFRlc3QgKERpc3Rpbmd1aXNoaW5nIGxhYiBwaHlzaWNzIGZyb20gTWFueS1Xb3JsZHMpXG4gIHtcbiAgICBpZDogJ2Nhc2VfMDlfZGVjb2hlcmVuY2VfbGFiJyxcbiAgICBjYXNlTnVtYmVyOiAnRklMRSAjMDktREVDJyxcbiAgICB0aXRsZTogJ1N1cGVyY29uZHVjdGluZyBRdWJpdCBEZWNvaGVyZW5jZSBCZW5jaG1hcmsnLFxuICAgIHRpZXJSZXF1aXJlZDogMyxcbiAgICBzb3VyY2VMYWI6ICdDcnlvZ2VuaWMgUXVhbnR1bSBPcHRpY3MgTGFiJyxcbiAgICBzdW1tYXJ5TWFya3VwOlxuICAgICAgJ0VuZ2luZWVycyBwcmVjaXNlbHkgbWVhc3VyZWQgaG93IGZhc3QgdGhlcm1hbCBub2lzZSB0cmlnZ2VycyBbW0RlY29oZXJlbmNlXV0gaW4gYSBxdWFudHVtIGNoaXAsIHZlcmlmeWluZyB0aGUgW1tXYXZlIEZ1bmN0aW9uXV0gZHluYW1pY3MgdGhhdCBbW1F1YW50dW0gTWFueS1Xb3JsZHNdXSBtb2RlbHMgcmVseSBvblx1MjAxNHdpdGhvdXQgY2xhaW1pbmcgdG8gZGV0ZWN0IHBhcmFsbGVsIGJyYW5jaGVzLicsXG4gICAgZXZpZGVuY2VCdWxsZXRzOiBbXG4gICAgICAnT2JzZXJ2YXRpb246IFJlcGVhdGVkIDEwLDAwMCB0aW1lcyBpbiBpbmRlcGVuZGVudCBjcnlvZ2VuaWMgbGFicy4nLFxuICAgICAgJ1Njb3BlOiBUZXN0cyByZWFsIGxhYm9yYXRvcnkgZGVjb2hlcmVuY2UgcGh5c2ljcywgbm90IHVub2JzZXJ2YWJsZSBicmFuY2hlcy4nLFxuICAgICAgJ0dyYW50IE5vdGU6IEhpZ2gtdmFsdWUgZW1waXJpY2FsIGJlbmNobWFyayB3b3J0aHkgb2Ygb2JzZXJ2YXRpb24gZnVuZGluZy4nLFxuICAgIF0sXG4gICAgdmlzdWFsaXplck1vZGU6ICdxdWFudHVtX2JyYW5jaCcsXG4gICAgYW5vbWFsaWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncXViaXRfY29oZXJlbmNlJyxcbiAgICAgICAgbng6IDAuMTQsXG4gICAgICAgIG55OiAtMC4xLFxuICAgICAgICByYWRpdXM6IDAuMjIsXG4gICAgICAgIGxhYmVsOiAnTWVhc3VyZWQgRGVjb2hlcmVuY2UgQ3VydmUnLFxuICAgICAgICBpc1RydWVTaWduYXR1cmU6IHRydWUsXG4gICAgICAgIGNsdWVUZXh0OiAnQ2xlYW4gcmVwcm9kdWNpYmxlIGludGVyZmVyZW5jZSBkZWNheSBjdXJ2ZVx1MjAxNHZlcmlmaWVkIGxhYm9yYXRvcnkgcGh5c2ljcyEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlcXVpcmVzU2NhblRhZzogdHJ1ZSxcbiAgICBjb3JyZWN0TW9kZWw6ICdtYW55d29ybGRzJyxcbiAgICBjb3JyZWN0VGVzdGFiaWxpdHk6ICdwcm92ZW4nLFxuICAgIHBlZXJSZXZpZXdDaGVja2xpc3Q6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwcl9sYWJfcmVwJyxcbiAgICAgICAgbGFiZWw6ICdSZXByb2R1Y2VkIGFjcm9zcyBpbmRlcGVuZGVudCBsYWJzJyxcbiAgICAgICAgZGV0YWlsOiAnMTAsMDAwIHRyaWFscyB2ZXJpZmllZCBpbiBtdWx0aXBsZSBjcnlvZ2VuaWMgZmFjaWxpdGllcy4nLFxuICAgICAgICBzaG91bGRDaGVjazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJfbm9fb3ZlcmNsYWltJyxcbiAgICAgICAgbGFiZWw6ICdBdm9pZHMgb3ZlcmNsYWltaW5nIHVub2JzZXJ2YWJsZSBicmFuY2hlcycsXG4gICAgICAgIGRldGFpbDogJ1BhcGVyIHN0aWNrcyBzdHJpY3RseSB0byBtZWFzdXJlZCBkZWNvaGVyZW5jZSByYXRlcy4nLFxuICAgICAgICBzaG91bGRDaGVjazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0R3JhbnRBY3Rpb246ICdmdW5kX29ic2VydmF0aW9uJyxcbiAgICBncmFudFJld2FyZEs6IDE5MCxcbiAgICBleHBsYW5hdGlvbkNvcnJlY3Q6XG4gICAgICAnTWFzdGVyZnVsIGRpc3RpbmN0aW9uISBNZWFzdXJpbmcgbGFib3JhdG9yeSBkZWNvaGVyZW5jZSBpdHNlbGYgaXMgUHJvdmVuIFBoeXNpY3MgKGFuZCB3b3J0aHkgb2YgRnVuZCBPYnNlcnZhdGlvbiksIGV2ZW4gd2hpbGUgdGhlIGJyb2FkZXIgTWFueS1Xb3JsZHMgcGFyYWxsZWwtYnJhbmNoIGludGVycHJldGF0aW9uIHJlbWFpbnMgc3BlY3VsYXRpdmUuJyxcbiAgICBleHBsYW5hdGlvbldyb25nOlxuICAgICAgJ05vdGljZSB0aGUgcGFwZXIgdGVzdHMgcmVwcm9kdWNpYmxlIGxhYiBkZWNvaGVyZW5jZSB1bmRlciB0aGUgUXVhbnR1bSBNYW55LVdvcmxkcyBmcmFtZXdvcmsgd2l0aG91dCBvdmVyY2xhaW1pbmcgcGFyYWxsZWwgYnJhbmNoZXNcdTIwMTRtYWtpbmcgaXQgUHJvdmVuIFBoeXNpY3MgZGVzZXJ2aW5nIEZ1bmQgT2JzZXJ2YXRpb24uJyxcbiAgfSxcbiAgLy8gQ0FTRSAxMDogRmluYWwgQ2Fwc3RvbmUgXHUyMDE0IERlZXAgQ01CIEZ1bGwtU2t5IEJ1YmJsZSBTdXJ2ZXlcbiAge1xuICAgIGlkOiAnY2FzZV8xMF9jYXBzdG9uZV9jbWInLFxuICAgIGNhc2VOdW1iZXI6ICdGSUxFICMxMC1DQVAnLFxuICAgIHRpdGxlOiAnTmV4dC1HZW4gRnVsbC1Ta3kgQ01CIEJydWlzZSAmIFBvbGFyaXphdGlvbiBTdXJ2ZXknLFxuICAgIHRpZXJSZXF1aXJlZDogMyxcbiAgICBzb3VyY2VMYWI6ICdJbnRlcm5hdGlvbmFsIENvc21vbG9neSBPYnNlcnZhdG9yeScsXG4gICAgc3VtbWFyeU1hcmt1cDpcbiAgICAgICdBIHJpZ29yb3VzIG11bHRpLW5hdGlvbiB0ZWFtIHByb3Bvc2VzIGEgY2xlYW4sIGR1c3QtZmlsdGVyZWQgW1tDTUJdXSBza3kgc3VydmV5IHRvIHBsYWNlIHRpZ2h0IHVwcGVyIGxpbWl0cyBvbiBbW0J1YmJsZS1Db2xsaXNpb24gQnJ1aXNlXV0gY291bnRzIHByZWRpY3RlZCBieSBbW0V0ZXJuYWwgSW5mbGF0aW9uXV0uJyxcbiAgICBldmlkZW5jZUJ1bGxldHM6IFtcbiAgICAgICdNZWNoYW5pc206IFRlc3RzIHdoZXRoZXIgW1tGYWxzZSBWYWN1dW1dXSBidWJibGUgY29sbGlzaW9ucyBsZWZ0IHN1YnRsZSByaW5ncy4nLFxuICAgICAgJ1JpZ29yOiBQcmUtcmVnaXN0ZXJlZCBzdGF0aXN0aWNhbCBydWxlcyBzbyBldmVuIGEgXCJ6ZXJvIGJydWlzZXMgZm91bmRcIiByZXN1bHQgYWR2YW5jZXMgc2NpZW5jZSEnLFxuICAgICAgJ0dyYW50IE5vdGU6IEdvbGQtc3RhbmRhcmQgZmFsc2lmaWFibGUgY29zbW9sb2d5IGV4cGVyaW1lbnQuJyxcbiAgICBdLFxuICAgIHZpc3VhbGl6ZXJNb2RlOiAnY21iX21hcCcsXG4gICAgYW5vbWFsaWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnJ1aXNlX2NhcHN0b25lJyxcbiAgICAgICAgbng6IC0wLjEyLFxuICAgICAgICBueTogLTAuMTYsXG4gICAgICAgIHJhZGl1czogMC4yMixcbiAgICAgICAgbGFiZWw6ICdQcmUtUmVnaXN0ZXJlZCBDTUIgVGFyZ2V0IFBhdGNoJyxcbiAgICAgICAgaXNUcnVlU2lnbmF0dXJlOiB0cnVlLFxuICAgICAgICBjbHVlVGV4dDogJ0hpZ2gtc2Vuc2l0aXZpdHkgdGFyZ2V0IHBhdGNoIGxvY2tlZFx1MjAxNGNsZWFuIGZhbHNpZmlhYmxlIHN1cnZleSEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlcXVpcmVzU2NhblRhZzogdHJ1ZSxcbiAgICBjb3JyZWN0TW9kZWw6ICdpbmZsYXRpb24nLFxuICAgIGNvcnJlY3RUZXN0YWJpbGl0eTogJ3Rlc3RhYmxlJyxcbiAgICBwZWVyUmV2aWV3Q2hlY2tsaXN0OiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJfcHJlcmVnJyxcbiAgICAgICAgbGFiZWw6ICdQcmUtcmVnaXN0ZXJlZCBhbmFseXNpcyBwcmV2ZW50cyBjaGVycnktcGlja2luZycsXG4gICAgICAgIGRldGFpbDogJ1J1bGVzIGFyZSBsb2NrZWQgYmVmb3JlIHVuYmxpbmRpbmcgdGhlIGZ1bGwgc2t5IG1hcC4nLFxuICAgICAgICBzaG91bGRDaGVjazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJfbnVsbF92YWwnLFxuICAgICAgICBsYWJlbDogJ051bGwgcmVzdWx0IHN0aWxsIHJ1bGVzIG91dCBzcGVjaWZpYyBtb2RlbHMnLFxuICAgICAgICBkZXRhaWw6ICdGaW5kaW5nIHplcm8gYnJ1aXNlcyBtZWFuaW5nZnVsbHkgY29uc3RyYWlucyBFdGVybmFsIEluZmxhdGlvbi4nLFxuICAgICAgICBzaG91bGRDaGVjazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0R3JhbnRBY3Rpb246ICdmdW5kX29ic2VydmF0aW9uJyxcbiAgICBncmFudFJld2FyZEs6IDIwMCxcbiAgICBleHBsYW5hdGlvbkNvcnJlY3Q6XG4gICAgICAnQnJpbGxpYW50IGNhcHN0b25lIHJ1bGluZyEgUHJlLXJlZ2lzdGVyZWQsIGZhbHNpZmlhYmxlIENNQiBzdXJ2ZXlzIGFyZSB0aGUgZ29sZCBzdGFuZGFyZCBvZiBmcm9udGllciBjb3Ntb2xvZ3lcdTIwMTRldmVuIGEgbnVsbCByZXN1bHQgdGVhY2hlcyB1cyBzb21ldGhpbmcgcmVhbCBhYm91dCB0aGUgdW5pdmVyc2UuJyxcbiAgICBleHBsYW5hdGlvbldyb25nOlxuICAgICAgJ1RoaXMgY2Fwc3RvbmUgcHJvcG9zYWwgaXMgYW4gRXRlcm5hbCBJbmZsYXRpb24gVGVzdGFibGUgSHlwb3RoZXNpcyB3aXRoIGdvbGQtc3RhbmRhcmQgcHJlLXJlZ2lzdGVyZWQgcGVlciByZXZpZXdcdTIwMTRpdCBlYXJucyBGdW5kIE9ic2VydmF0aW9uIScsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgQW5vbWFseVRhcmdldCwgVmlld3BvcnRSZWN0LCBWaXN1YWxpemVyTW9kZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEZsb2F0aW5nQnViYmxlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIHNwZWVkWDogbnVtYmVyO1xuICBzcGVlZFk6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgYmFzZVNjYWxlOiBudW1iZXI7XG4gIGJhc2VBbHBoYTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3Rhck1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ29zbW9zU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJ1YmJsZXM6IEZsb2F0aW5nQnViYmxlW10gPSBbXTtcbiAgcHJpdmF0ZSBzdGFyczogU3Rhck1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHN0YXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc2Nhbm5lckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBlZmZlY3RHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RhbXBTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBzY2FubmVyUmVjdDogVmlld3BvcnRSZWN0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdmlzdWFsaXplck1vZGU6IFZpc3VhbGl6ZXJNb2RlID0gJ2NtYl9tYXAnO1xuICBwcml2YXRlIGFub21hbGllczogQW5vbWFseVRhcmdldFtdID0gW107XG4gIHByaXZhdGUgdGFnZ2VkSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgc2lnbmFsQ2xhcml0eSA9IDAuNjU7XG4gIHByaXZhdGUgaXNQbGF5aW5nID0gZmFsc2U7XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG5cbiAgcHJpdmF0ZSBwdWxzZVJpbmdzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyOyByOiBudW1iZXI7IG1heFI6IG51bWJlcjsgYWxwaGE6IG51bWJlcjsgY29sb3I6IG51bWJlciB9PiA9IFtdO1xuICBwcml2YXRlIG9uQW5vbWFseVRhZ2dlZD86IChhbm9tYWx5OiBBbm9tYWx5VGFyZ2V0KSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignQ29zbW9zU2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDYWxsYmFja3Mob3B0czoge1xuICAgIG9uQW5vbWFseVRhZ2dlZD86IChhbm9tYWx5OiBBbm9tYWx5VGFyZ2V0KSA9PiB2b2lkO1xuICAgIG9uUmVhZHk/OiAoKSA9PiB2b2lkO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy5vbkFub21hbHlUYWdnZWQgPSBvcHRzLm9uQW5vbWFseVRhZ2dlZDtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9wdHMub25SZWFkeTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29zbW9zX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb3Ntb3NfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdidWJibGVfb3JiJywgJ2Fzc2V0cy9zcHJpdGVzL2J1YmJsZV9vcmIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGFtcF9zZWFsJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YW1wX3NlYWwucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdtb2RlbF9iYWRnZXMnLCAnYXNzZXRzL3Nwcml0ZXMvbW9kZWxfYmFkZ2VzXzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiAyNTYsXG4gICAgICBmcmFtZUhlaWdodDogMjU2LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ1YmJsZXMgPSBbXTtcbiAgICB0aGlzLnN0YXJzID0gW107XG4gICAgdGhpcy5wdWxzZVJpbmdzID0gW107XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcblxuICAgIC8vIDEuIEJhY2tncm91bmQgaW1hZ2VcbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Nvc21vc19iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyAyLiBBbWJpZW50IHR3aW5rbGluZyBzdGFyIG1vdGVzXG4gICAgdGhpcy5zdGFyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY0OyBpKyspIHtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHI6IDAuOCArIE1hdGgucmFuZG9tKCkgKiAxLjYsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHNwZWVkOiAwLjggKyBNYXRoLnJhbmRvbSgpICogMS42LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gMy4gVHJhbnNsdWNlbnQgZmxvYXRpbmcgbXVsdGl2ZXJzZSBidWJibGVzXG4gICAgY29uc3QgYnViYmxlU2VlZHMgPSBbXG4gICAgICB7IGJ4OiAwLjEyLCBieTogMC4yNCwgc2M6IDAuMzQsIGE6IDAuNDIsIHN4OiAwLjAwOCwgc3k6IC0wLjAwNSB9LFxuICAgICAgeyBieDogMC44NiwgYnk6IDAuMjIsIHNjOiAwLjQyLCBhOiAwLjM4LCBzeDogLTAuMDA2LCBzeTogMC4wMDQgfSxcbiAgICAgIHsgYng6IDAuMjYsIGJ5OiAwLjc4LCBzYzogMC4yNiwgYTogMC4zMiwgc3g6IDAuMDA1LCBzeTogMC4wMDYgfSxcbiAgICAgIHsgYng6IDAuNzgsIGJ5OiAwLjc0LCBzYzogMC4zLCBhOiAwLjM1LCBzeDogLTAuMDA3LCBzeTogLTAuMDA0IH0sXG4gICAgICB7IGJ4OiAwLjUyLCBieTogMC4xNCwgc2M6IDAuMjIsIGE6IDAuMjgsIHN4OiAwLjAwNCwgc3k6IDAuMDAzIH0sXG4gICAgICB7IGJ4OiAwLjA3LCBieTogMC42Miwgc2M6IDAuMTgsIGE6IDAuMjYsIHN4OiAwLjAwOSwgc3k6IC0wLjAwNiB9LFxuICAgICAgeyBieDogMC45MywgYnk6IDAuNTIsIHNjOiAwLjIsIGE6IDAuMjgsIHN4OiAtMC4wMDgsIHN5OiAwLjAwNSB9LFxuICAgIF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWJibGVTZWVkcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcyA9IGJ1YmJsZVNlZWRzW2ldO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdidWJibGVfb3JiJylcbiAgICAgICAgLnNldERlcHRoKDIpXG4gICAgICAgIC5zZXRBbHBoYShzLmEpXG4gICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuU0NSRUVOKTtcbiAgICAgIHRoaXMuYnViYmxlcy5wdXNoKHtcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICBiYXNlWDogcy5ieCxcbiAgICAgICAgYmFzZVk6IHMuYnksXG4gICAgICAgIHNwZWVkWDogcy5zeCxcbiAgICAgICAgc3BlZWRZOiBzLnN5LFxuICAgICAgICBwaGFzZTogaSAqIDEuMTUsXG4gICAgICAgIGJhc2VTY2FsZTogcy5zYyxcbiAgICAgICAgYmFzZUFscGhhOiBzLmEsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyA0LiBTY2FubmVyIGdyYXBoaWNzIGxheWVyIChzeW5jZWQgd2l0aCBET00gRXZpZGVuY2UgVmlld3BvcnQpXG4gICAgdGhpcy5zY2FubmVyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmVmZmVjdEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG5cbiAgICAvLyA1LiBTdGFtcCBzZWFsIGFuaW1hdGlvbiBzcHJpdGUgKGhpZGRlbiB1bnRpbCBydWxpbmcgc3RhbXBlZClcbiAgICB0aGlzLnN0YW1wU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnc3RhbXBfc2VhbCcpXG4gICAgICAuc2V0RGVwdGgoMTApXG4gICAgICAuc2V0QWxwaGEoMClcbiAgICAgIC5zZXRTY2FsZSgwLjUpO1xuXG4gICAgLy8gSGFuZGxlIHBvaW50ZXIgY2xpY2tzL3RhcHMgb24gdGhlIHNjYW5uZXIgdmlld3BvcnRcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzUGxheWluZyB8fCAhdGhpcy5zY2FubmVyUmVjdCkgcmV0dXJuO1xuICAgICAgdGhpcy5oYW5kbGVTY2FubmVyQ2xpY2socG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZykgcmV0dXJuO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgY29uc3Qgc2NhbGVYID0gdyAvIDIwNDg7XG4gICAgY29uc3Qgc2NhbGVZID0gaCAvIDEwMjQ7XG4gICAgY29uc3QgY292ZXIgPSBNYXRoLm1heChzY2FsZVgsIHNjYWxlWSkgKiAxLjA0O1xuICAgIHRoaXMuYmcuc2V0U2NhbGUoY292ZXIpO1xuICB9XG5cbiAgcHVibGljIHNldFBsYXlpbmcocGxheWluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNQbGF5aW5nID0gcGxheWluZztcbiAgfVxuXG4gIHB1YmxpYyBzZXRTY2FubmVyUmVjdChyZWN0OiBWaWV3cG9ydFJlY3QgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5zY2FubmVyUmVjdCA9IHJlY3Q7XG4gIH1cblxuICBwdWJsaWMgc2V0Q2FzZVZpc3VhbHMobW9kZTogVmlzdWFsaXplck1vZGUsIGFub21hbGllczogQW5vbWFseVRhcmdldFtdLCB0YWdnZWQ6IFNldDxzdHJpbmc+KTogdm9pZCB7XG4gICAgdGhpcy52aXN1YWxpemVyTW9kZSA9IG1vZGU7XG4gICAgdGhpcy5hbm9tYWxpZXMgPSBhbm9tYWxpZXM7XG4gICAgdGhpcy50YWdnZWRJZHMgPSB0YWdnZWQ7XG4gIH1cblxuICBwdWJsaWMgc2V0U2lnbmFsQ2xhcml0eShjbGFyaXR5MDE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2lnbmFsQ2xhcml0eSA9IFBoYXNlci5NYXRoLkNsYW1wKGNsYXJpdHkwMSwgMCwgMSk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclN0YW1wRWZmZWN0KHN1Y2Nlc3M6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuc2Nhbm5lclJlY3RcbiAgICAgID8gdGhpcy5zY2FubmVyUmVjdC54ICsgdGhpcy5zY2FubmVyUmVjdC53aWR0aCAqIDAuNVxuICAgICAgOiB0aGlzLnNjYWxlLndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5zY2FubmVyUmVjdFxuICAgICAgPyB0aGlzLnNjYW5uZXJSZWN0LnkgKyB0aGlzLnNjYW5uZXJSZWN0LmhlaWdodCAqIDAuNVxuICAgICAgOiB0aGlzLnNjYWxlLmhlaWdodCAqIDAuNTtcblxuICAgIHRoaXMucHVsc2VSaW5ncy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByOiAxOCxcbiAgICAgIG1heFI6IDE1MCxcbiAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgY29sb3I6IHN1Y2Nlc3MgPyAweDJkZDRiZiA6IDB4ZjQzZjVlLFxuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMuc3RhbXBTcHJpdGUpIHtcbiAgICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLnN0YW1wU3ByaXRlKTtcbiAgICAgIHRoaXMuc3RhbXBTcHJpdGVcbiAgICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeSlcbiAgICAgICAgLnNldFNjYWxlKDAuNzUpXG4gICAgICAgIC5zZXRBbHBoYSgwLjk1KVxuICAgICAgICAuc2V0QW5nbGUoLTEyKTtcbiAgICAgIGlmICghc3VjY2Vzcykge1xuICAgICAgICB0aGlzLnN0YW1wU3ByaXRlLnNldFRpbnQoMHhmNDNmNWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGFtcFNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMuc3RhbXBTcHJpdGUsXG4gICAgICAgIHNjYWxlOiAwLjQ0LFxuICAgICAgICBhbmdsZTogMCxcbiAgICAgICAgZHVyYXRpb246IDE4MCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgICAgdGFyZ2V0czogdGhpcy5zdGFtcFNwcml0ZSxcbiAgICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgICAgZHVyYXRpb246IDUyMCxcbiAgICAgICAgICAgIGRlbGF5OiAyNjAsXG4gICAgICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyR3JhbnRDZWxlYnJhdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIHRoaXMucHVsc2VSaW5ncy5wdXNoKHtcbiAgICAgICAgeDogdyAqIDAuNSxcbiAgICAgICAgeTogaCAqIDAuNDUsXG4gICAgICAgIHI6IDIwICsgaSAqIDI0LFxuICAgICAgICBtYXhSOiBNYXRoLm1heCh3LCBoKSAqIDAuNTUsXG4gICAgICAgIGFscGhhOiAwLjggLSBpICogMC4xOCxcbiAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gMHhmNTllMGIgOiAweDM4YmRmOCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVTY2FubmVyQ2xpY2socHg6IG51bWJlciwgcHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5zY2FubmVyUmVjdCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHIgPSB0aGlzLnNjYW5uZXJSZWN0O1xuICAgIGlmIChweCA8IHIueCB8fCBweCA+IHIueCArIHIud2lkdGggfHwgcHkgPCByLnkgfHwgcHkgPiByLnkgKyByLmhlaWdodCkge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGN4ID0gci54ICsgci53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHIueSArIHIuaGVpZ2h0ICogMC41O1xuICAgIGNvbnN0IHJ4ID0gci53aWR0aCAqIDAuNDQ7XG4gICAgY29uc3QgcnkgPSByLmhlaWdodCAqIDAuNDI7XG5cbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy5hbm9tYWxpZXMpIHtcbiAgICAgIGNvbnN0IGF4ID0gY3ggKyBhLm54ICogcng7XG4gICAgICBjb25zdCBheSA9IGN5ICsgYS5ueSAqIHJ5O1xuICAgICAgY29uc3QgaGl0UmFkaXVzID0gTWF0aC5tYXgoMzYsIE1hdGgubWluKHJ4LCByeSkgKiBhLnJhZGl1cyAqIDEuNDUpO1xuICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocHgsIHB5LCBheCwgYXkpO1xuICAgICAgaWYgKGRpc3QgPD0gaGl0UmFkaXVzKSB7XG4gICAgICAgIGlmICghdGhpcy50YWdnZWRJZHMuaGFzKGEuaWQpKSB7XG4gICAgICAgICAgdGhpcy50YWdnZWRJZHMuYWRkKGEuaWQpO1xuICAgICAgICAgIHRoaXMucHVsc2VSaW5ncy5wdXNoKHtcbiAgICAgICAgICAgIHg6IGF4LFxuICAgICAgICAgICAgeTogYXksXG4gICAgICAgICAgICByOiAxMCxcbiAgICAgICAgICAgIG1heFI6IGhpdFJhZGl1cyAqIDEuNixcbiAgICAgICAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgICAgICAgY29sb3I6IDB4MzhiZGY4LFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHRoaXMub25Bbm9tYWx5VGFnZ2VkPy4oYSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0U2VjO1xuICAgIHRoaXMucmVuZGVyRnJhbWUoZHRTZWMpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHRTZWMgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc2ltVGltZSArPSBkdFNlYztcbiAgICB0aGlzLnJlbmRlckZyYW1lKGR0U2VjKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCB0ID0gdGhpcy5zaW1UaW1lO1xuXG4gICAgLy8gR2VudGxlIGJhY2tncm91bmQgZHJpZnRcbiAgICBpZiAodGhpcy5iZykge1xuICAgICAgdGhpcy5iZy54ID0gdyAqIDAuNSArIE1hdGguc2luKHQgKiAwLjE0KSAqIDEwO1xuICAgICAgdGhpcy5iZy55ID0gaCAqIDAuNSArIE1hdGguY29zKHQgKiAwLjExKSAqIDc7XG4gICAgfVxuXG4gICAgLy8gVHdpbmtsaW5nIHN0YXJzXG4gICAgdGhpcy5zdGFyR2Z4LmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RhcnMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMC4yNSArIDAuNTUgKiAoMC41ICsgMC41ICogTWF0aC5zaW4odCAqIHMuc3BlZWQgKyBzLnBoYXNlKSk7XG4gICAgICB0aGlzLnN0YXJHZnguZmlsbFN0eWxlKDB4Y2JlOGZmLCBhbHBoYSk7XG4gICAgICB0aGlzLnN0YXJHZnguZmlsbENpcmNsZShzLnggKiB3LCBzLnkgKiBoLCBzLnIpO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIGlyaWRlc2NlbnQgbXVsdGl2ZXJzZSBidWJibGVzXG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odywgaCk7XG4gICAgY29uc3Qgc2NhbGVVbml0ID0gbWluRGltIC8gNzIwO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ1YmJsZXMpIHtcbiAgICAgIGNvbnN0IG94ID0gTWF0aC5zaW4odCAqIDAuMjggKyBiLnBoYXNlKSAqIDI4O1xuICAgICAgY29uc3Qgb3kgPSBNYXRoLmNvcyh0ICogMC4yMiArIGIucGhhc2UgKiAxLjMpICogMjI7XG4gICAgICBiLnNwcml0ZS5zZXRQb3NpdGlvbihiLmJhc2VYICogdyArIG94LCBiLmJhc2VZICogaCArIG95KTtcbiAgICAgIGNvbnN0IGJyZWF0aCA9IDEgKyAwLjA0ICogTWF0aC5zaW4odCAqIDAuNyArIGIucGhhc2UpO1xuICAgICAgYi5zcHJpdGUuc2V0U2NhbGUoYi5iYXNlU2NhbGUgKiBzY2FsZVVuaXQgKiBicmVhdGgpO1xuICAgICAgYi5zcHJpdGUuc2V0QWxwaGEoYi5iYXNlQWxwaGEgKiAodGhpcy5pc1BsYXlpbmcgPyAwLjU4IDogMC45NSkpO1xuICAgICAgYi5zcHJpdGUuc2V0QW5nbGUoTWF0aC5zaW4odCAqIDAuMTYgKyBiLnBoYXNlKSAqIDYpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBDb3NtaWMgRXZpZGVuY2UgU2Nhbm5lclxuICAgIHRoaXMuc2Nhbm5lckdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLmlzUGxheWluZyAmJiB0aGlzLnNjYW5uZXJSZWN0ICYmIHRoaXMuc2Nhbm5lclJlY3Qud2lkdGggPiA0MCAmJiB0aGlzLnNjYW5uZXJSZWN0LmhlaWdodCA+IDQwKSB7XG4gICAgICB0aGlzLmRyYXdTY2FubmVyKHRoaXMuc2Nhbm5lclJlY3QsIHQpO1xuICAgIH1cblxuICAgIC8vIEV4cGFuZGluZyBwdWxzZSByaW5nc1xuICAgIHRoaXMuZWZmZWN0R2Z4LmNsZWFyKCk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucHVsc2VSaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucHVsc2VSaW5nc1tpXTtcbiAgICAgIHAuciArPSAocC5tYXhSIC0gcC5yKSAqIE1hdGgubWluKDEsIGR0U2VjICogNi41KSArIDQwICogZHRTZWM7XG4gICAgICBwLmFscGhhIC09IGR0U2VjICogMS40NTtcbiAgICAgIGlmIChwLmFscGhhIDw9IDAuMDIpIHtcbiAgICAgICAgdGhpcy5wdWxzZVJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICB0aGlzLmVmZmVjdEdmeC5saW5lU3R5bGUoMywgcC5jb2xvciwgcC5hbHBoYSk7XG4gICAgICB0aGlzLmVmZmVjdEdmeC5zdHJva2VDaXJjbGUocC54LCBwLnksIHAucik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2Nhbm5lcihyZWN0OiBWaWV3cG9ydFJlY3QsIHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnNjYW5uZXJHZng7XG4gICAgY29uc3QgY3ggPSByZWN0LnggKyByZWN0LndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gcmVjdC55ICsgcmVjdC5oZWlnaHQgKiAwLjU7XG4gICAgY29uc3QgcnggPSByZWN0LndpZHRoICogMC40NDtcbiAgICBjb25zdCByeSA9IHJlY3QuaGVpZ2h0ICogMC40MjtcbiAgICBjb25zdCBjbGFyaXR5ID0gdGhpcy5zaWduYWxDbGFyaXR5O1xuICAgIGNvbnN0IG5vaXNlID0gMSAtIGNsYXJpdHk7XG5cbiAgICAvLyBTdWJ0bGUgc2Nhbm5lciBiYWNraW5nIHBsYXRlXG4gICAgZy5maWxsU3R5bGUoMHgwNjBjMWYsIDAuNzgpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHJlY3QueCwgcmVjdC55LCByZWN0LndpZHRoLCByZWN0LmhlaWdodCwgMTQpO1xuICAgIGcubGluZVN0eWxlKDEuNSwgY2xhcml0eSA+IDAuNjUgPyAweDJkZDRiZiA6IDB4ZjU5ZTBiLCAwLjU1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHJlY3QueCwgcmVjdC55LCByZWN0LndpZHRoLCByZWN0LmhlaWdodCwgMTQpO1xuXG4gICAgLy8gQ29vcmRpbmF0ZSBncmlkIGxpbmVzXG4gICAgZy5saW5lU3R5bGUoMSwgMHgzOGJkZjgsIDAuMTIpO1xuICAgIGZvciAobGV0IGkgPSAtMjsgaSA8PSAyOyBpKyspIHtcbiAgICAgIGcubGluZUJldHdlZW4ocmVjdC54ICsgMTIsIGN5ICsgKGkgKiByeSkgKiAwLjQyLCByZWN0LnggKyByZWN0LndpZHRoIC0gMTIsIGN5ICsgKGkgKiByeSkgKiAwLjQyKTtcbiAgICAgIGcubGluZUJldHdlZW4oY3ggKyAoaSAqIHJ4KSAqIDAuNDUsIHJlY3QueSArIDEyLCBjeCArIChpICogcngpICogMC40NSwgcmVjdC55ICsgcmVjdC5oZWlnaHQgLSAxMik7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudmlzdWFsaXplck1vZGUgPT09ICdjbWJfbWFwJykge1xuICAgICAgdGhpcy5kcmF3Q21iTWFwKGcsIGN4LCBjeSwgcngsIHJ5LCB0LCBjbGFyaXR5KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMudmlzdWFsaXplck1vZGUgPT09ICdob3Jpem9uX2NvbmUnKSB7XG4gICAgICB0aGlzLmRyYXdIb3Jpem9uQ29uZShnLCBjeCwgY3ksIHJ4LCByeSwgdCwgY2xhcml0eSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnZpc3VhbGl6ZXJNb2RlID09PSAncXVhbnR1bV9icmFuY2gnKSB7XG4gICAgICB0aGlzLmRyYXdRdWFudHVtQnJhbmNoZXMoZywgY3gsIGN5LCByeCwgcnksIHQsIGNsYXJpdHkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRyYXdMYW5kc2NhcGVNYW5pZm9sZChnLCBjeCwgY3ksIHJ4LCByeSwgdCwgY2xhcml0eSk7XG4gICAgfVxuXG4gICAgLy8gQW5vbWFseSB0YXJnZXRzICh2aXNpYmxlIGNsZWFybHkgd2hlbiBzaWduYWwgY2xhcml0eSBpcyBoaWdoLCBmYWludCB3aGVuIGRyaWZ0ZWQpXG4gICAgZm9yIChjb25zdCBhIG9mIHRoaXMuYW5vbWFsaWVzKSB7XG4gICAgICBjb25zdCBheCA9IGN4ICsgYS5ueCAqIHJ4O1xuICAgICAgY29uc3QgYXkgPSBjeSArIGEubnkgKiByeTtcbiAgICAgIGNvbnN0IHJhZCA9IE1hdGgubWluKHJ4LCByeSkgKiBhLnJhZGl1cztcbiAgICAgIGNvbnN0IHRhZ2dlZCA9IHRoaXMudGFnZ2VkSWRzLmhhcyhhLmlkKTtcblxuICAgICAgY29uc3QgdmlzQWxwaGEgPSB0YWdnZWQgPyAwLjk1IDogUGhhc2VyLk1hdGguQ2xhbXAoMC4yMiArIGNsYXJpdHkgKiAwLjc4LCAwLjIyLCAxKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMDggKiBNYXRoLnNpbih0ICogNC4yKTtcblxuICAgICAgaWYgKHRoaXMudmlzdWFsaXplck1vZGUgPT09ICdjbWJfbWFwJykge1xuICAgICAgICAvLyBDaXJjdWxhciBDTUIgYnViYmxlLWNvbGxpc2lvbiBicnVpc2UgcmluZyFcbiAgICAgICAgZy5maWxsU3R5bGUoMHgxZDRlZDgsIHZpc0FscGhhICogMC4yNik7XG4gICAgICAgIGcuZmlsbENpcmNsZShheCwgYXksIHJhZCAqIDAuOTIpO1xuICAgICAgICBnLmxpbmVTdHlsZSgyLjUsIHRhZ2dlZCA/IDB4MmRkNGJmIDogMHg2N2U4ZjksIHZpc0FscGhhICogMC45NSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGF4LCBheSwgcmFkICogcHVsc2UpO1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIHRhZ2dlZCA/IDB4OTlmNmU0IDogMHhmZGUwNDcsIHZpc0FscGhhICogMC43KTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUoYXgsIGF5LCByYWQgKiAwLjY1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgdGFnZ2VkID8gMHgyZGQ0YmYgOiAweDM4YmRmOCwgdmlzQWxwaGEpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShheCwgYXksIHJhZCAqIDAuNzIgKiBwdWxzZSk7XG4gICAgICAgIGcuZmlsbFN0eWxlKHRhZ2dlZCA/IDB4MmRkNGJmIDogMHgzOGJkZjgsIHZpc0FscGhhICogMC4xOCk7XG4gICAgICAgIGcuZmlsbENpcmNsZShheCwgYXksIHJhZCAqIDAuNTUpO1xuICAgICAgfVxuXG4gICAgICAvLyBDcm9zc2hhaXIgYnJhY2tldHNcbiAgICAgIGNvbnN0IGIgPSByYWQgKiAwLjg4O1xuICAgICAgZy5saW5lU3R5bGUoMiwgdGFnZ2VkID8gMHgyZGQ0YmYgOiAweGZiYmYyNCwgdmlzQWxwaGEpO1xuICAgICAgZy5saW5lQmV0d2VlbihheCAtIGIsIGF5LCBheCAtIGIgKiAwLjY1LCBheSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGF4ICsgYiAqIDAuNjUsIGF5LCBheCArIGIsIGF5KTtcbiAgICAgIGcubGluZUJldHdlZW4oYXgsIGF5IC0gYiwgYXgsIGF5IC0gYiAqIDAuNjUpO1xuICAgICAgZy5saW5lQmV0d2VlbihheCwgYXkgKyBiICogMC42NSwgYXgsIGF5ICsgYik7XG4gICAgfVxuXG4gICAgLy8gSW5zdHJ1bWVudCBkcmlmdCBzdGF0aWMgaW50ZXJmZXJlbmNlIG92ZXJsYXlcbiAgICBpZiAobm9pc2UgPiAwLjEyKSB7XG4gICAgICBjb25zdCBsaW5lcyA9IE1hdGguZmxvb3Iobm9pc2UgKiAyNCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxpbmVzOyBpKyspIHtcbiAgICAgICAgY29uc3Qgc3kgPSByZWN0LnkgKyA4ICsgKChNYXRoLnNpbih0ICogMjMgKyBpICogNy4zKSAqIDAuNSArIDAuNSkgKiAocmVjdC5oZWlnaHQgLSAxNikpO1xuICAgICAgICBjb25zdCBzeCA9IHJlY3QueCArIDggKyAoKE1hdGguY29zKHQgKiAxNyArIGkgKiA1LjEpICogMC41ICsgMC41KSAqIChyZWN0LndpZHRoICogMC41NSkpO1xuICAgICAgICBjb25zdCBzdyA9IDI0ICsgKChpICogMzcpICUgTWF0aC5tYXgoNDAsIE1hdGguZmxvb3IocmVjdC53aWR0aCAqIDAuMzUpKSk7XG4gICAgICAgIGcubGluZVN0eWxlKDEuNSwgaSAlIDIgPT09IDAgPyAweGY1OWUwYiA6IDB4ZjQzZjVlLCBub2lzZSAqIDAuNTUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHN4LCBzeSwgTWF0aC5taW4ocmVjdC54ICsgcmVjdC53aWR0aCAtIDgsIHN4ICsgc3cpLCBzeSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3dlZXAgc2NhbmxpbmVcbiAgICBjb25zdCBzd2VlcFggPSByZWN0LnggKyAoKHQgKiAwLjIyKSAlIDEpICogcmVjdC53aWR0aDtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MzhiZGY4LCAwLjIyICogY2xhcml0eSk7XG4gICAgZy5saW5lQmV0d2Vlbihzd2VlcFgsIHJlY3QueSArIDYsIHN3ZWVwWCwgcmVjdC55ICsgcmVjdC5oZWlnaHQgLSA2KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NtYk1hcChcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJ4OiBudW1iZXIsXG4gICAgcnk6IG51bWJlcixcbiAgICB0OiBudW1iZXIsXG4gICAgY2xhcml0eTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICAvLyBNb2xsd2VpZGUgb3ZhbCBib3VuZGFyeVxuICAgIGcuZmlsbFN0eWxlKDB4MGIxYTNkLCAwLjkpO1xuICAgIGcuZmlsbEVsbGlwc2UoY3gsIGN5LCByeCAqIDIsIHJ5ICogMS45KTtcblxuICAgIC8vIFByb2NlZHVyYWwgd2FybS9jb29sIENNQiB0ZW1wZXJhdHVyZSBmbHVjdHVhdGlvbnMgaW5zaWRlIGVsbGlwc2VcbiAgICBjb25zdCBwYXRjaGVzID0gMjY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwYXRjaGVzOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IGkgKiAyLjM5OTk2O1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguc3FydCgoaSArIDAuNSkgLyBwYXRjaGVzKSAqIDAuODI7XG4gICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5jb3MoYW5nICsgdCAqIDAuMDIpICogcnggKiBkaXN0O1xuICAgICAgY29uc3QgcHkgPSBjeSArIE1hdGguc2luKGFuZyArIHQgKiAwLjAyKSAqIHJ5ICogMC44NiAqIGRpc3Q7XG4gICAgICBjb25zdCBwciA9IDEwICsgKGkgJSA1KSAqIDY7XG4gICAgICBjb25zdCBpc1dhcm0gPSBpICUgMyA9PT0gMDtcbiAgICAgIGNvbnN0IGNvbCA9IGlzV2FybSA/IDB4ZjU5ZTBiIDogaSAlIDMgPT09IDEgPyAweDM4YmRmOCA6IDB4NjM2NmYxO1xuICAgICAgZy5maWxsU3R5bGUoY29sLCAoMC4xNCArIGNsYXJpdHkgKiAwLjIyKSAqICgwLjcgKyAwLjMgKiBNYXRoLnNpbih0ICsgaSkpKTtcbiAgICAgIGcuZmlsbENpcmNsZShweCwgcHksIHByKTtcbiAgICB9XG5cbiAgICBnLmxpbmVTdHlsZSgyLCAweDM4YmRmOCwgMC40NSk7XG4gICAgZy5zdHJva2VFbGxpcHNlKGN4LCBjeSwgcnggKiAyLCByeSAqIDEuOSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIb3Jpem9uQ29uZShcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJ4OiBudW1iZXIsXG4gICAgcnk6IG51bWJlcixcbiAgICB0OiBudW1iZXIsXG4gICAgY2xhcml0eTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBtYXhSID0gTWF0aC5taW4ocngsIHJ5KSAqIDAuOTI7XG4gICAgLy8gT3V0ZXIgdW5vYnNlcnZhYmxlIHBvY2tldCB6b25lXG4gICAgZy5saW5lU3R5bGUoMS41LCAweDY0NzQ4YiwgMC4zMik7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBtYXhSICogMS4wNSk7XG5cbiAgICAvLyBPYnNlcnZhYmxlIENvc21pYyBIb3Jpem9uIGJvdW5kYXJ5XG4gICAgZy5maWxsU3R5bGUoMHgwZWE1ZTksIDAuMSArIGNsYXJpdHkgKiAwLjA4KTtcbiAgICBnLmZpbGxDaXJjbGUoY3gsIGN5LCBtYXhSICogMC42NCk7XG4gICAgZy5saW5lU3R5bGUoMi41LCAweDM4YmRmOCwgMC41ICsgY2xhcml0eSAqIDAuNDUpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgbWF4UiAqIDAuNjQpO1xuXG4gICAgLy8gRXhwYW5kaW5nIGxpZ2h0LXdhdmUgcHVsc2VcbiAgICBjb25zdCB3YXZlUiA9ICgodCAqIDI4KSAlIChtYXhSICogMC42NCkpO1xuICAgIGcubGluZVN0eWxlKDEuMiwgMHg3ZGQzZmMsICgxIC0gd2F2ZVIgLyAobWF4UiAqIDAuNjQpKSAqIDAuNSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCB3YXZlUik7XG5cbiAgICAvLyBDZW50ZXIgb2JzZXJ2ZXIgZG90IChFYXJ0aClcbiAgICBnLmZpbGxTdHlsZSgweDJkZDRiZiwgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgNCk7XG5cbiAgICAvLyBEaXN0YW50IGdhbGF4eSBkb3RzIGluc2lkZSAmIGdob3N0bHkgcG9ja2V0cyBvdXRzaWRlXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoaSAvIDE2KSAqIE1hdGguUEkgKiAyICsgdCAqIDAuMDU7XG4gICAgICBjb25zdCBpbnNpZGUgPSBpIDwgMTA7XG4gICAgICBjb25zdCBkID0gaW5zaWRlID8gbWF4UiAqICgwLjIyICsgKGkgJSA0KSAqIDAuMSkgOiBtYXhSICogKDAuOCArIChpICUgMykgKiAwLjEpO1xuICAgICAgZy5maWxsU3R5bGUoaW5zaWRlID8gMHhmYmJmMjQgOiAweDk0YTNiOCwgaW5zaWRlID8gMC41NSArIGNsYXJpdHkgKiAwLjQgOiAwLjI1KTtcbiAgICAgIGcuZmlsbENpcmNsZShjeCArIE1hdGguY29zKGFuZykgKiBkLCBjeSArIE1hdGguc2luKGFuZykgKiBkLCBpbnNpZGUgPyAyLjggOiAyLjIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1F1YW50dW1CcmFuY2hlcyhcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJ4OiBudW1iZXIsXG4gICAgcnk6IG51bWJlcixcbiAgICB0OiBudW1iZXIsXG4gICAgY2xhcml0eTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydFggPSBjeCAtIHJ4ICogMC44O1xuICAgIGNvbnN0IGVuZFggPSBjeCArIHJ4ICogMC44MjtcbiAgICBjb25zdCBtaWRYID0gY3ggLSByeCAqIDAuMTU7XG5cbiAgICAvLyBJbmNvbWluZyBjb2hlcmVudCB3YXZlXG4gICAgZy5saW5lU3R5bGUoMi41LCAweDJkZDRiZiwgMC41NSArIGNsYXJpdHkgKiAwLjQpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMjQ7IGkrKykge1xuICAgICAgY29uc3QgdSA9IGkgLyAyNDtcbiAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnRYLCBtaWRYLCB1KTtcbiAgICAgIGNvbnN0IHkgPSBjeSArIE1hdGguc2luKHUgKiBNYXRoLlBJICogNiAtIHQgKiA1KSAqICgxMCAqIGNsYXJpdHkgKyA0KTtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgZy5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gQnJhbmNoaW5nIHBhdGhzIChNYW55LVdvcmxkcyBkZWNvaGVyZW5jZSBzcGxpdClcbiAgICBjb25zdCBicmFuY2hlcyA9IFstMC43MiwgLTAuMjgsIDAuMjgsIDAuNzJdO1xuICAgIGNvbnN0IGNvbG9ycyA9IFsweDM4YmRmOCwgMHgyZGQ0YmYsIDB4YTg1NWY3LCAweGY1OWUwYl07XG4gICAgYnJhbmNoZXMuZm9yRWFjaCgoYiwgaWR4KSA9PiB7XG4gICAgICBnLmxpbmVTdHlsZSgyLCBjb2xvcnNbaWR4XSwgMC4zNSArIGNsYXJpdHkgKiAwLjU1KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSAyODsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHUgPSBpIC8gMjg7XG4gICAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIobWlkWCwgZW5kWCwgdSk7XG4gICAgICAgIGNvbnN0IHNwcmVhZCA9IE1hdGgucG93KHUsIDAuODUpICogcnkgKiBiO1xuICAgICAgICBjb25zdCByaXBwbGUgPSBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDUgLSB0ICogNCArIGlkeCkgKiAoNCArICgxIC0gdSkgKiA1KTtcbiAgICAgICAgY29uc3QgeSA9IGN5ICsgc3ByZWFkICsgcmlwcGxlO1xuICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgZy5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhbmRzY2FwZU1hbmlmb2xkKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcng6IG51bWJlcixcbiAgICByeTogbnVtYmVyLFxuICAgIHQ6IG51bWJlcixcbiAgICBjbGFyaXR5OiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIC8vIFVuZHVsYXRpbmcgbXVsdGktdmFsbGV5IHdpcmVmcmFtZSBlbmVyZ3kgbGFuZHNjYXBlXG4gICAgY29uc3Qgcm93cyA9IDU7XG4gICAgY29uc3QgY29scyA9IDE2O1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgcm93czsgcisrKSB7XG4gICAgICBjb25zdCB2ID0gciAvIChyb3dzIC0gMSk7XG4gICAgICBjb25zdCBiYXNlWSA9IGN5ICsgKHYgLSAwLjUpICogcnkgKiAxLjI1O1xuICAgICAgZy5saW5lU3R5bGUoMS44LCByICUgMiA9PT0gMCA/IDB4ZjU5ZTBiIDogMHhhODU1ZjcsIDAuMzUgKyBjbGFyaXR5ICogMC40NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPD0gY29sczsgYysrKSB7XG4gICAgICAgIGNvbnN0IHUgPSBjIC8gY29scztcbiAgICAgICAgY29uc3QgeCA9IGN4ICsgKHUgLSAwLjUpICogcnggKiAxLjc1O1xuICAgICAgICBjb25zdCB3YXZlID1cbiAgICAgICAgICBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDQgKyB0ICogMC44ICsgcikgKiAxNCArXG4gICAgICAgICAgTWF0aC5jb3ModSAqIE1hdGguUEkgKiA3IC0gdCAqIDAuNSArIHIgKiAxLjcpICogODtcbiAgICAgICAgY29uc3QgeSA9IGJhc2VZICsgd2F2ZTtcbiAgICAgICAgaWYgKGMgPT09IDApIGcubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGcubGluZVRvKHgsIHkpO1xuICAgICAgfVxuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgR0xPU1NBUlksIEdSQU5UX1RJRVJTLCBNT0RFTF9MSVNULCBURU5VUkVfR09BTF9LIH0gZnJvbSAnLi4vZGF0YS9jb3Ntb2xvZ3lEYXRhJztcbmltcG9ydCB0eXBlIHtcbiAgQ2FzZURvc3NpZXIsXG4gIEdyYW50QWN0aW9uLFxuICBJbnN0cnVtZW50U2xpZGVyU3RhdGUsXG4gIE11bHRpdmVyc2VNb2RlbElkLFxuICBUZXN0YWJpbGl0eVJhdGluZyxcbiAgVmlld3BvcnRSZWN0LFxuICBXaXphcmRUb3BpYyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIERlc2tVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRHYW1lOiAoc2tpcFR1dG9yaWFsOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblNsaWRlcklucHV0OiAoaWQ6IEluc3RydW1lbnRTbGlkZXJTdGF0ZVsnaWQnXSwgdmFsdWU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZWxlY3RNb2RlbDogKG1vZGVsOiBNdWx0aXZlcnNlTW9kZWxJZCkgPT4gdm9pZDtcbiAgb25TZWxlY3RUZXN0YWJpbGl0eTogKHJhdGluZzogVGVzdGFiaWxpdHlSYXRpbmcpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlUGVlclJldmlldzogKGl0ZW1JZDogc3RyaW5nLCBjaGVja2VkOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblNlbGVjdEdyYW50QWN0aW9uOiAoYWN0aW9uOiBHcmFudEFjdGlvbikgPT4gdm9pZDtcbiAgb25TdWJtaXRSdWxpbmc6ICgpID0+IHZvaWQ7XG4gIG9uU2Nhbm5lckNsaWNrOiAoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxBZHZhbmNlOiAoKSA9PiB2b2lkO1xuICBvblR1dG9yaWFsU2tpcDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uVWlDbGljazogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIERlc2tVSSB7XG4gIHByaXZhdGUgY2I6IERlc2tVSUNhbGxiYWNrcztcbiAgcHJpdmF0ZSBtb2RhbENhbGxiYWNrOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzbGlkZXJJbnB1dHMgPSBuZXcgTWFwPHN0cmluZywgSFRNTElucHV0RWxlbWVudD4oKTtcbiAgcHJpdmF0ZSBzbGlkZXJSb3dzID0gbmV3IE1hcDxzdHJpbmcsIEhUTUxFbGVtZW50PigpO1xuICBwcml2YXRlIHNsaWRlclN0YXR1c2VzID0gbmV3IE1hcDxzdHJpbmcsIEhUTUxFbGVtZW50PigpO1xuXG4gIC8vIENhY2hlZCBET00gcmVmc1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1nYW1lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnRTa2lwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXInKSE7XG4gIHByaXZhdGUgZGVza0dyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzay1ncmlkJykhO1xuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhbm5lcicpITtcbiAgcHJpdmF0ZSB0dXRTdGVwUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC1waWxsJykhO1xuICBwcml2YXRlIHR1dE1zZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtbXNnJykhO1xuICBwcml2YXRlIGJ0blR1dE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0U2tpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LXNraXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZFRpZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpZXInKSE7XG4gIHByaXZhdGUgaHVkUmlnb3JWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJpZ29yLXZhbCcpITtcbiAgcHJpdmF0ZSBodWRSaWdvckZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJpZ29yLWZpbGwnKSE7XG4gIHByaXZhdGUgaHVkRnVuZGluZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZnVuZGluZycpITtcbiAgcHJpdmF0ZSBodWRDYXNlQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNhc2UtY291bnQnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc2Nhbm5lclBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjYW5uZXItcGFuZWwnKSE7XG4gIHByaXZhdGUgc2Nhbm5lclNsb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2Nhbm5lci1zbG90JykhO1xuICBwcml2YXRlIHNjYW5uZXJNb2RlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2Nhbm5lci1tb2RlLWxhYmVsJykhO1xuICBwcml2YXRlIGNsYXJpdHlQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsYXJpdHktcGlsbCcpITtcbiAgcHJpdmF0ZSBzY2FubmVySGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2FubmVyLWhpbnQnKSE7XG4gIHByaXZhdGUgYW5vbWFseUxvZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbm9tYWx5LWxvZycpITtcblxuICBwcml2YXRlIGluc3RydW1lbnRzUGFuZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zdHJ1bWVudHMtcGFuZWwnKSE7XG4gIHByaXZhdGUgc2xpZGVyc0NvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXJzLWNvbnRhaW5lcicpITtcbiAgcHJpdmF0ZSBkcmlmdFN0YXR1c1RhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmlmdC1zdGF0dXMtdGFnJykhO1xuXG4gIHByaXZhdGUgY2FzZUNvZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1jb2RlJykhO1xuICBwcml2YXRlIGNhc2VTb3VyY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1zb3VyY2UnKSE7XG4gIHByaXZhdGUgY2FzZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtdGl0bGUnKSE7XG4gIHByaXZhdGUgY2FzZVN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1zdW1tYXJ5JykhO1xuICBwcml2YXRlIGNhc2VCdWxsZXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtYnVsbGV0cycpITtcblxuICBwcml2YXRlIHJ1bGluZ1BhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3J1bGluZy1wYW5lbCcpITtcbiAgcHJpdmF0ZSBtb2RlbEdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kZWwtZ3JpZCcpITtcbiAgcHJpdmF0ZSBzY2FsZVJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2FsZS1yb3cnKSE7XG4gIHByaXZhdGUgcGVlclJldmlld0JveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwZWVyLXJldmlldy1ib3gnKSE7XG4gIHByaXZhdGUgcGVlclJldmlld0xpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGVlci1yZXZpZXctbGlzdCcpITtcbiAgcHJpdmF0ZSBncmFudEV2YWxCb3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JhbnQtZXZhbC1ib3gnKSE7XG4gIHByaXZhdGUgc3VibWl0SGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWJtaXQtaGludCcpITtcbiAgcHJpdmF0ZSBidG5TdWJtaXRSdWxpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1Ym1pdC1ydWxpbmcnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGluZm9Nb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbmZvLW1vZGFsJykhO1xuICBwcml2YXRlIG1vZGFsQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFkZ2UnKSE7XG4gIHByaXZhdGUgbW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10aXRsZScpITtcbiAgcHJpdmF0ZSBtb2RhbERlbHRhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1kZWx0YXMnKSE7XG4gIHByaXZhdGUgbW9kYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJvZHknKSE7XG4gIHByaXZhdGUgbW9kYWxUYWtlYXdheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10YWtlYXdheScpITtcbiAgcHJpdmF0ZSBidG5Nb2RhbE9rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RhbC1vaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeUNsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZW5kTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLW1vZGFsJykhO1xuICBwcml2YXRlIGVuZEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1iYWRnZScpITtcbiAgcHJpdmF0ZSBlbmRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtdGl0bGUnKSE7XG4gIHByaXZhdGUgZW5kQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtYm9keScpITtcbiAgcHJpdmF0ZSBlbmRTdGF0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc3RhdHMnKSE7XG4gIHByaXZhdGUgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdm9jYWJUb29sdGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZvY2FiLXRvb2x0aXAnKSE7XG4gIHByaXZhdGUgdHRUZXJtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R0LXRlcm0nKSE7XG4gIHByaXZhdGUgdHREZWYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHQtZGVmJykhO1xuICBwcml2YXRlIHR0QW5hbG9neSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dC1hbmFsb2d5JykhO1xuICBwcml2YXRlIHR0Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHQtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IERlc2tVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5idWlsZE1vZGVsQ2FyZHMoKTtcbiAgICB0aGlzLmJ1aWxkR2xvc3NhcnlNb2RhbCgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHVibGljIHNldFNjZW5lUmVhZHkodHV0b3JpYWxEb25lQmVmb3JlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSB0dXRvcmlhbERvbmVCZWZvcmUgPyAnU3RhcnQnIDogJ1N0YXJ0IFR1dG9yaWFsJztcbiAgICB0aGlzLmJ0blN0YXJ0U2tpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0blN0YXJ0U2tpcC50ZXh0Q29udGVudCA9IHR1dG9yaWFsRG9uZUJlZm9yZSA/ICdSZXBsYXkgVHV0b3JpYWwnIDogJ1NraXAgVHV0b3JpYWwnO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblN0YXJ0R2FtZShmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0U2tpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICBjb25zdCBpc1JlcGxheSA9IHRoaXMuYnRuU3RhcnRTa2lwLnRleHRDb250ZW50Py5pbmNsdWRlcygnUmVwbGF5JykgPz8gZmFsc2U7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKCFpc1JlcGxheSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblR1dG9yaWFsQWR2YW5jZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5UdXRTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2Iub25UdXRvcmlhbFNraXAoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Nb2RhbE9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuaW5mb01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgY29uc3QgZm4gPSB0aGlzLm1vZGFsQ2FsbGJhY2s7XG4gICAgICB0aGlzLm1vZGFsQ2FsbGJhY2sgPSBudWxsO1xuICAgICAgZm4/LigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNiLm9uUmVzdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdWJtaXRSdWxpbmcuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uU3VibWl0UnVsaW5nKCk7XG4gICAgfSk7XG5cbiAgICAvLyBTY2FubmVyIHNsb3QgY2xpY2sgZm9yd2FyZGluZyB0byBQaGFzZXJcbiAgICB0aGlzLnNjYW5uZXJTbG90LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIHRoaXMuY2Iub25TY2FubmVyQ2xpY2soZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIH0pO1xuXG4gICAgLy8gVGVzdGFiaWxpdHkgc2NhbGUgYnV0dG9uc1xuICAgIHRoaXMuc2NhbGVSb3cucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zY2FsZS1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgICAgY29uc3QgcmF0aW5nID0gYnRuLmRhdGFzZXQucmF0aW5nIGFzIFRlc3RhYmlsaXR5UmF0aW5nO1xuICAgICAgICB0aGlzLnNjYWxlUm93LnF1ZXJ5U2VsZWN0b3JBbGwoJy5zY2FsZS1idG4nKS5mb3JFYWNoKChiKSA9PiBiLmNsYXNzTGlzdC5yZW1vdmUoJ3NlbGVjdGVkJykpO1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgICAgdGhpcy5jYi5vblNlbGVjdFRlc3RhYmlsaXR5KHJhdGluZyk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEdyYW50IGV2YWx1YXRpb24gYnV0dG9uc1xuICAgIHRoaXMuZ3JhbnRFdmFsQm94LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuZ3JhbnQtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICAgIGNvbnN0IGFjdGlvbiA9IGJ0bi5kYXRhc2V0LmdyYW50IGFzIEdyYW50QWN0aW9uO1xuICAgICAgICB0aGlzLmdyYW50RXZhbEJveC5xdWVyeVNlbGVjdG9yQWxsKCcuZ3JhbnQtYnRuJykuZm9yRWFjaCgoYikgPT4gYi5jbGFzc0xpc3QucmVtb3ZlKCdzZWxlY3RlZCcpKTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3NlbGVjdGVkJyk7XG4gICAgICAgIHRoaXMuY2Iub25TZWxlY3RHcmFudEFjdGlvbihhY3Rpb24pO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBEZWxlZ2F0ZWQgYWNjZXNzaWJsZSB2b2NhYnVsYXJ5IHRvb2x0aXAgdHJpZ2dlciAod29ya3MgZm9yIHRhcCAmIGhvdmVyKVxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG4gICAgICBjb25zdCBjaGlwID0gdGFyZ2V0LmNsb3Nlc3QoJy52b2NhYi1jaGlwJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKGNoaXAgJiYgY2hpcC5kYXRhc2V0LnRlcm0pIHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy5zaG93Vm9jYWJUb29sdGlwKGNoaXAuZGF0YXNldC50ZXJtLCBjaGlwKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCF0YXJnZXQuY2xvc2VzdCgnI3ZvY2FiLXRvb2x0aXAnKSkge1xuICAgICAgICB0aGlzLmhpZGVWb2NhYlRvb2x0aXAoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMudHRDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGlkZVZvY2FiVG9vbHRpcCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRNb2RlbENhcmRzKCk6IHZvaWQge1xuICAgIHRoaXMubW9kZWxHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbSBvZiBNT0RFTF9MSVNUKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ21vZGVsLWNhcmQnO1xuICAgICAgYnRuLmRhdGFzZXQubW9kZWwgPSBtLmlkO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGltZyBzcmM9XCIke20uYmFkZ2VVcmx9XCIgYWx0PVwiJHttLnNob3J0TmFtZX1cIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kZWwtY2FyZC1uYW1lXCI+JHttLm5hbWV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGVsLWNhcmQtdGFnXCI+JHttLnRhZ2xpbmV9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy5tb2RlbEdyaWQucXVlcnlTZWxlY3RvckFsbCgnLm1vZGVsLWNhcmQnKS5mb3JFYWNoKChjKSA9PiBjLmNsYXNzTGlzdC5yZW1vdmUoJ3NlbGVjdGVkJykpO1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgICAgdGhpcy5jYi5vblNlbGVjdE1vZGVsKG0uaWQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLm1vZGVsR3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRHbG9zc2FyeU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZW50cnkgb2YgT2JqZWN0LnZhbHVlcyhHTE9TU0FSWSkpIHtcbiAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGl2LmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1lbnRyeSc7XG4gICAgICBkaXYuaW5uZXJIVE1MID0gYFxuICAgICAgICA8aDQ+JHtlbnRyeS50ZXJtfTwvaDQ+XG4gICAgICAgIDxwPiR7ZW50cnkuc2hvcnREZWZ9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktYW5hbG9neVwiPkV2ZXJ5ZGF5IGFuYWxvZ3k6ICR7ZW50cnkuYW5hbG9neX08L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmdsb3NzYXJ5TGlzdC5hcHBlbmRDaGlsZChkaXYpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93UGxheWluZ1VJKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5kZXNrR3JpZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTY2FubmVyVmlld3BvcnRSZWN0KCk6IFZpZXdwb3J0UmVjdCB8IG51bGwge1xuICAgIGlmICh0aGlzLmRlc2tHcmlkLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHIgPSB0aGlzLnNjYW5uZXJTbG90LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmIChyLndpZHRoIDwgMjAgfHwgci5oZWlnaHQgPCAyMCkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgeDogci5sZWZ0LCB5OiByLnRvcCwgd2lkdGg6IHIud2lkdGgsIGhlaWdodDogci5oZWlnaHQgfTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIdWQob3B0czoge1xuICAgIHJpZ29yOiBudW1iZXI7XG4gICAgZnVuZGluZ0s6IG51bWJlcjtcbiAgICB0aWVyOiAxIHwgMiB8IDM7XG4gICAgY2FzZUluZGV4OiBudW1iZXI7XG4gICAgdG90YWxDYXNlczogbnVtYmVyO1xuICB9KTogdm9pZCB7XG4gICAgY29uc3QgdGllckluZm8gPSBHUkFOVF9USUVSUy5maW5kKCh0KSA9PiB0LnRpZXIgPT09IG9wdHMudGllcikgPz8gR1JBTlRfVElFUlNbMF07XG4gICAgdGhpcy5odWRUaWVyLnRleHRDb250ZW50ID0gYCR7dGllckluZm8uYmFkZ2V9IFx1MDBCNyAke3RpZXJJbmZvLm5hbWV9YDtcbiAgICBjb25zdCByaWdvckNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQob3B0cy5yaWdvcikpKTtcbiAgICB0aGlzLmh1ZFJpZ29yVmFsLnRleHRDb250ZW50ID0gYCR7cmlnb3JDbGFtcGVkfSVgO1xuICAgIHRoaXMuaHVkUmlnb3JGaWxsLnN0eWxlLndpZHRoID0gYCR7cmlnb3JDbGFtcGVkfSVgO1xuICAgIHRoaXMuaHVkUmlnb3JGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2xvdycsIHJpZ29yQ2xhbXBlZCA8IDM1KTtcbiAgICB0aGlzLmh1ZEZ1bmRpbmcudGV4dENvbnRlbnQgPSBgJCR7b3B0cy5mdW5kaW5nS31rIC8gJCR7VEVOVVJFX0dPQUxfS31rYDtcbiAgICB0aGlzLmh1ZENhc2VDb3VudC50ZXh0Q29udGVudCA9IGAke01hdGgubWluKG9wdHMuY2FzZUluZGV4ICsgMSwgb3B0cy50b3RhbENhc2VzKX0gLyAke29wdHMudG90YWxDYXNlc31gO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbic7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyU2xpZGVycyhzbGlkZXJzOiBJbnN0cnVtZW50U2xpZGVyU3RhdGVbXSwgY3VycmVudFRpZXI6IDEgfCAyIHwgMyk6IHZvaWQge1xuICAgIHRoaXMuc2xpZGVyc0NvbnRhaW5lci5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLnNsaWRlcklucHV0cy5jbGVhcigpO1xuICAgIHRoaXMuc2xpZGVyUm93cy5jbGVhcigpO1xuICAgIHRoaXMuc2xpZGVyU3RhdHVzZXMuY2xlYXIoKTtcblxuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICB0aGlzLmRyaWZ0U3RhdHVzVGFnLnRleHRDb250ZW50ID0gaXNDb2Fyc2VcbiAgICAgID8gJ0RyYWcgb3IgdGFwIFx1MjIxMi8rIHRvIGhvbGQgZ3JlZW4nXG4gICAgICA6ICdEcmFnIG9yIFEvQSwgVy9TLCBFL0QnO1xuXG4gICAgZm9yIChjb25zdCBzIG9mIHNsaWRlcnMpIHtcbiAgICAgIGlmIChzLnVubG9ja2VkQXRUaWVyID4gY3VycmVudFRpZXIpIGNvbnRpbnVlO1xuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ3NsaWRlci1yb3cgaW4tem9uZSc7XG4gICAgICBjb25zdCBsZWZ0UGN0ID0gcy50YXJnZXRNaW47XG4gICAgICBjb25zdCB3aWR0aFBjdCA9IHMudGFyZ2V0TWF4IC0gcy50YXJnZXRNaW47XG5cbiAgICAgIHJvdy5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItaGVhZFwiPlxuICAgICAgICAgIDxzcGFuPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJ2b2NhYi1jaGlwXCIgZGF0YS10ZXJtPVwiJHtzLnRvb2x0aXBUZXJtfVwiPiR7cy5uYW1lfTwvYnV0dG9uPlxuICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNsaWRlci1zdGF0dXNcIj5MT0NLRUQ8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWNvbnRyb2xzXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJudWRnZS1idG5cIiBkYXRhLWRpcj1cIi0xXCIgYXJpYS1sYWJlbD1cIkRlY3JlYXNlICR7cy5uYW1lfVwiPlx1MjIxMjwvYnV0dG9uPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItdHJhY2std3JhcFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1ncmVlbi16b25lXCIgc3R5bGU9XCJsZWZ0OiR7bGVmdFBjdH0lOyB3aWR0aDoke3dpZHRoUGN0fSU7XCI+PC9kaXY+XG4gICAgICAgICAgICA8aW5wdXQgdHlwZT1cInJhbmdlXCIgY2xhc3M9XCJpbnN0LXNsaWRlclwiIG1pbj1cIjBcIiBtYXg9XCIxMDBcIiBzdGVwPVwiMC41XCIgdmFsdWU9XCIke3MudmFsdWV9XCIgYXJpYS1sYWJlbD1cIiR7cy5uYW1lfVwiPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibnVkZ2UtYnRuXCIgZGF0YS1kaXI9XCIxXCIgYXJpYS1sYWJlbD1cIkluY3JlYXNlICR7cy5uYW1lfVwiPis8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBjb25zdCBpbnB1dCA9IHJvdy5xdWVyeVNlbGVjdG9yKCdpbnB1dCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgICBjb25zdCBzdGF0dXMgPSByb3cucXVlcnlTZWxlY3RvcignLnNsaWRlci1zdGF0dXMnKSBhcyBIVE1MRWxlbWVudDtcblxuICAgICAgaW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25TbGlkZXJJbnB1dChzLmlkLCBOdW1iZXIoaW5wdXQudmFsdWUpKTtcbiAgICAgIH0pO1xuXG4gICAgICByb3cucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5udWRnZS1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGRpciA9IE51bWJlcihidG4uZGF0YXNldC5kaXIpO1xuICAgICAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE51bWJlcihpbnB1dC52YWx1ZSkgKyBkaXIgKiA4KSk7XG4gICAgICAgICAgaW5wdXQudmFsdWUgPSBTdHJpbmcobmV4dCk7XG4gICAgICAgICAgdGhpcy5jYi5vblNsaWRlcklucHV0KHMuaWQsIG5leHQpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnNsaWRlcnNDb250YWluZXIuYXBwZW5kQ2hpbGQocm93KTtcbiAgICAgIHRoaXMuc2xpZGVySW5wdXRzLnNldChzLmlkLCBpbnB1dCk7XG4gICAgICB0aGlzLnNsaWRlclJvd3Muc2V0KHMuaWQsIHJvdyk7XG4gICAgICB0aGlzLnNsaWRlclN0YXR1c2VzLnNldChzLmlkLCBzdGF0dXMpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jU2xpZGVycyhzbGlkZXJzOiBJbnN0cnVtZW50U2xpZGVyU3RhdGVbXSwgY2xhcml0eVBjdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzIG9mIHNsaWRlcnMpIHtcbiAgICAgIGNvbnN0IGlucHV0ID0gdGhpcy5zbGlkZXJJbnB1dHMuZ2V0KHMuaWQpO1xuICAgICAgY29uc3Qgcm93ID0gdGhpcy5zbGlkZXJSb3dzLmdldChzLmlkKTtcbiAgICAgIGNvbnN0IHN0YXR1cyA9IHRoaXMuc2xpZGVyU3RhdHVzZXMuZ2V0KHMuaWQpO1xuICAgICAgaWYgKCFpbnB1dCB8fCAhcm93IHx8ICFzdGF0dXMpIGNvbnRpbnVlO1xuICAgICAgaW5wdXQudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChzLnZhbHVlICogMikgLyAyKTtcbiAgICAgIHJvdy5jbGFzc0xpc3QudG9nZ2xlKCdpbi16b25lJywgcy5pblpvbmUpO1xuICAgICAgcm93LmNsYXNzTGlzdC50b2dnbGUoJ2RyaWZ0aW5nJywgIXMuaW5ab25lKTtcbiAgICAgIHN0YXR1cy50ZXh0Q29udGVudCA9IHMuaW5ab25lXG4gICAgICAgID8gYE9QVElNQUwgKCR7TWF0aC5yb3VuZChzLnZhbHVlKX0pYFxuICAgICAgICA6IHMudmFsdWUgPCBzLnRhcmdldE1pblxuICAgICAgICAgID8gYERSSUZUIExPVyAoJHtNYXRoLnJvdW5kKHMudmFsdWUpfSlgXG4gICAgICAgICAgOiBgRFJJRlQgSElHSCAoJHtNYXRoLnJvdW5kKHMudmFsdWUpfSlgO1xuICAgIH1cblxuICAgIGNvbnN0IHJvdW5kZWQgPSBNYXRoLnJvdW5kKGNsYXJpdHlQY3QpO1xuICAgIHRoaXMuY2xhcml0eVBpbGwudGV4dENvbnRlbnQgPSBgQ0xBUklUWSAke3JvdW5kZWR9JWA7XG4gICAgdGhpcy5jbGFyaXR5UGlsbC5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuJywgcm91bmRlZCA8IDYwKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJDYXNlKGRvc3NpZXI6IENhc2VEb3NzaWVyLCB0aWVyOiAxIHwgMiB8IDMpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VDb2RlLnRleHRDb250ZW50ID0gZG9zc2llci5jYXNlTnVtYmVyO1xuICAgIHRoaXMuY2FzZVNvdXJjZS50ZXh0Q29udGVudCA9IGRvc3NpZXIuc291cmNlTGFiO1xuICAgIHRoaXMuY2FzZVRpdGxlLnRleHRDb250ZW50ID0gZG9zc2llci50aXRsZTtcbiAgICB0aGlzLmNhc2VTdW1tYXJ5LmlubmVySFRNTCA9IHRoaXMuZm9ybWF0Vm9jYWJNYXJrdXAoZG9zc2llci5zdW1tYXJ5TWFya3VwKTtcbiAgICB0aGlzLmNhc2VCdWxsZXRzLmlubmVySFRNTCA9IGRvc3NpZXIuZXZpZGVuY2VCdWxsZXRzXG4gICAgICAubWFwKChiKSA9PiBgPGxpPiR7dGhpcy5mb3JtYXRWb2NhYk1hcmt1cChiKX08L2xpPmApXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBtb2RlTGFiZWxzOiBSZWNvcmQ8Q2FzZURvc3NpZXJbJ3Zpc3VhbGl6ZXJNb2RlJ10sIHN0cmluZz4gPSB7XG4gICAgICBjbWJfbWFwOiAnTElWRSBDTUIgU0tZLU1BUCBTQ0FOTkVSJyxcbiAgICAgIGhvcml6b25fY29uZTogJ0NPU01JQyBIT1JJWk9OIExJR0hULUNPTkUnLFxuICAgICAgcXVhbnR1bV9icmFuY2g6ICdRVUFOVFVNIERFQ09IRVJFTkNFIElOVEVSRkVST01FVEVSJyxcbiAgICAgIGxhbmRzY2FwZV9tYW5pZm9sZDogJ1RIRU9SRVRJQ0FMIExBTkRTQ0FQRSBNQU5JRk9MRCcsXG4gICAgfTtcbiAgICB0aGlzLnNjYW5uZXJNb2RlTGFiZWwudGV4dENvbnRlbnQgPSBtb2RlTGFiZWxzW2Rvc3NpZXIudmlzdWFsaXplck1vZGVdO1xuICAgIHRoaXMuc2Nhbm5lckhpbnQudGV4dENvbnRlbnQgPVxuICAgICAgZG9zc2llci52aXN1YWxpemVyTW9kZSA9PT0gJ2NtYl9tYXAnXG4gICAgICAgID8gJ0JhbGFuY2Ugc2xpZGVycyBpbiBncmVlbiB6b25lLCB0aGVuIHRhcCB0aGUgY2lyY3VsYXIgQ01CIGJydWlzZSByaW5nISdcbiAgICAgICAgOiAnQmFsYW5jZSBzbGlkZXJzIGZvciBjbGFyaXR5LCB0aGVuIHRhcCB0aGUgZ2xvd2luZyBhbm9tYWx5IG1hcmtlciB0byBpbnNwZWN0Lic7XG4gICAgdGhpcy5hbm9tYWx5TG9nLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYW5vbWFseUxvZy50ZXh0Q29udGVudCA9ICcnO1xuXG4gICAgLy8gUmVzZXQgc2VsZWN0aW9uc1xuICAgIHRoaXMubW9kZWxHcmlkLnF1ZXJ5U2VsZWN0b3JBbGwoJy5tb2RlbC1jYXJkJykuZm9yRWFjaCgoYykgPT4gYy5jbGFzc0xpc3QucmVtb3ZlKCdzZWxlY3RlZCcpKTtcbiAgICB0aGlzLnNjYWxlUm93LnF1ZXJ5U2VsZWN0b3JBbGwoJy5zY2FsZS1idG4nKS5mb3JFYWNoKChiKSA9PiBiLmNsYXNzTGlzdC5yZW1vdmUoJ3NlbGVjdGVkJykpO1xuICAgIHRoaXMuZ3JhbnRFdmFsQm94LnF1ZXJ5U2VsZWN0b3JBbGwoJy5ncmFudC1idG4nKS5mb3JFYWNoKChiKSA9PiBiLmNsYXNzTGlzdC5yZW1vdmUoJ3NlbGVjdGVkJykpO1xuXG4gICAgLy8gVGllciAyKzogUGVlciBSZXZpZXcgQ2hlY2tsaXN0XG4gICAgaWYgKHRpZXIgPj0gMiAmJiBkb3NzaWVyLnBlZXJSZXZpZXdDaGVja2xpc3QgJiYgZG9zc2llci5wZWVyUmV2aWV3Q2hlY2tsaXN0Lmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucGVlclJldmlld0JveC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucGVlclJldmlld0xpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgZG9zc2llci5wZWVyUmV2aWV3Q2hlY2tsaXN0KSB7XG4gICAgICAgIGNvbnN0IGxhYmVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnbGFiZWwnKTtcbiAgICAgICAgbGFiZWwuY2xhc3NOYW1lID0gJ3ByLWl0ZW0nO1xuICAgICAgICBsYWJlbC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGlucHV0IHR5cGU9XCJjaGVja2JveFwiIGRhdGEtcHI9XCIke2l0ZW0uaWR9XCI+XG4gICAgICAgICAgPHNwYW4+PHN0cm9uZz4ke2l0ZW0ubGFiZWx9PC9zdHJvbmc+IFx1MjAxNCA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLXRleHQtZGltKTsgZm9udC1zaXplOjEycHg7XCI+JHtpdGVtLmRldGFpbH08L3NwYW4+PC9zcGFuPlxuICAgICAgICBgO1xuICAgICAgICBjb25zdCBjYiA9IGxhYmVsLnF1ZXJ5U2VsZWN0b3IoJ2lucHV0JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICAgICAgY2IuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5jYi5vblRvZ2dsZVBlZXJSZXZpZXcoaXRlbS5pZCwgY2IuY2hlY2tlZCk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnBlZXJSZXZpZXdMaXN0LmFwcGVuZENoaWxkKGxhYmVsKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wZWVyUmV2aWV3Qm94LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFRpZXIgMys6IEdyYW50IEV2YWx1YXRpb25cbiAgICBpZiAodGllciA+PSAzICYmIGRvc3NpZXIuY29ycmVjdEdyYW50QWN0aW9uKSB7XG4gICAgICB0aGlzLmdyYW50RXZhbEJveC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ncmFudEV2YWxCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5zZXRTdWJtaXRFbmFibGVkKGZhbHNlLCAnU2VsZWN0IGEgbW9kZWwgYW5kIHRlc3RhYmlsaXR5IHJhdGluZyB0byBzdGFtcCB5b3VyIHJ1bGluZy4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93QW5vbWFseVRhZ2dlZChsYWJlbDogc3RyaW5nLCBjbHVlVGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5hbm9tYWx5TG9nLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYW5vbWFseUxvZy5pbm5lckhUTUwgPSBgPHN0cm9uZz5UQUdHRUQ6ICR7bGFiZWx9PC9zdHJvbmc+IFx1MjAxNCAke2NsdWVUZXh0fWA7XG4gIH1cblxuICBwdWJsaWMgc2V0U3VibWl0RW5hYmxlZChlbmFibGVkOiBib29sZWFuLCBoaW50OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN1Ym1pdFJ1bGluZy5kaXNhYmxlZCA9ICFlbmFibGVkO1xuICAgIHRoaXMuc3VibWl0SGludC50ZXh0Q29udGVudCA9IGhpbnQ7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlVHV0b3JpYWwoYWN0aXZlOiBib29sZWFuLCBzdGVwOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNjYW5uZXJQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdzcG90bGlnaHQtcHVsc2UnKTtcbiAgICB0aGlzLmluc3RydW1lbnRzUGFuZWwuY2xhc3NMaXN0LnJlbW92ZSgnc3BvdGxpZ2h0LXB1bHNlJyk7XG4gICAgdGhpcy5ydWxpbmdQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdzcG90bGlnaHQtcHVsc2UnKTtcblxuICAgIGlmICghYWN0aXZlKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50dXRTdGVwUGlsbC50ZXh0Q29udGVudCA9IGBUVVRPUklBTCAke3N0ZXB9LzRgO1xuXG4gICAgaWYgKHN0ZXAgPT09IDEpIHtcbiAgICAgIHRoaXMudHV0TXNnLnRleHRDb250ZW50ID1cbiAgICAgICAgJ1dlbGNvbWUsIFJlZmVyZWUhIFJlYWQgdGhlIGRvc3NpZXIgKHRhcCBkb3R0ZWQgYmx1ZSB0ZXJtcyBhbnl0aW1lIGZvciBwbGFpbi1sYW5ndWFnZSBkZWZpbml0aW9ucyksIHRoZW4gY2xpY2sgXCJOZXh0XCIuJztcbiAgICAgIHRoaXMuYnRuVHV0TmV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9ICdOZXh0JztcbiAgICB9IGVsc2UgaWYgKHN0ZXAgPT09IDIpIHtcbiAgICAgIHRoaXMudHV0TXNnLnRleHRDb250ZW50ID1cbiAgICAgICAgJ1lvdXIgaW5zdHJ1bWVudHMgYWN0aXZlbHkgZHJpZnQhIE1vdmUgQk9USCBzbGlkZXJzIGludG8gdGhlaXIgZ3JlZW4gb3B0aW1hbCB6b25lcyB0byBjbGVhciBzY2FubmVyIHN0YXRpYy4nO1xuICAgICAgdGhpcy5idG5UdXROZXh0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5pbnN0cnVtZW50c1BhbmVsLmNsYXNzTGlzdC5hZGQoJ3Nwb3RsaWdodC1wdWxzZScpO1xuICAgIH0gZWxzZSBpZiAoc3RlcCA9PT0gMykge1xuICAgICAgdGhpcy50dXRNc2cudGV4dENvbnRlbnQgPVxuICAgICAgICAnTmljZSBjYWxpYnJhdGlvbiEgTm93IHRhcC9jbGljayB0aGUgZ2xvd2luZyBjaXJjdWxhciBDTUIgYnJ1aXNlIHJpbmcgaW5zaWRlIHRoZSBMaXZlIFNjYW5uZXIgdG8gdGFnIHRoZSBldmlkZW5jZS4nO1xuICAgICAgdGhpcy5idG5UdXROZXh0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2FubmVyUGFuZWwuY2xhc3NMaXN0LmFkZCgnc3BvdGxpZ2h0LXB1bHNlJyk7XG4gICAgfSBlbHNlIGlmIChzdGVwID09PSA0KSB7XG4gICAgICB0aGlzLnR1dE1zZy50ZXh0Q29udGVudCA9XG4gICAgICAgICdHcmVhdCBzY2FuISBOb3cgcGljayBcIkV0ZXJuYWwgSW5mbGF0aW9uIEJ1YmJsZXNcIiArIFwiVGVzdGFibGUgSHlwb3RoZXNpc1wiIG9uIHRoZSByaWdodCwgdGhlbiBjbGljayBcIlN0YW1wIFJ1bGluZ1wiLic7XG4gICAgICB0aGlzLmJ0blR1dE5leHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJ1bGluZ1BhbmVsLmNsYXNzTGlzdC5hZGQoJ3Nwb3RsaWdodC1wdWxzZScpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93V2l6YXJkKHRvcGljOiBXaXphcmRUb3BpYywgb25DbG9zZT86ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQmFkZ2UudGV4dENvbnRlbnQgPSB0b3BpYy5iYWRnZTtcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSB0b3BpYy50aXRsZTtcbiAgICB0aGlzLm1vZGFsRGVsdGFzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxCb2R5LnRleHRDb250ZW50ID0gdG9waWMuYm9keTtcbiAgICB0aGlzLm1vZGFsVGFrZWF3YXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbFRha2Vhd2F5LnRleHRDb250ZW50ID0gYEtleSBSdWxlOiAke3RvcGljLmtleVRha2Vhd2F5fWA7XG4gICAgdGhpcy5idG5Nb2RhbE9rLnRleHRDb250ZW50ID0gJ1VuZGVyc3Rvb2QnO1xuICAgIHRoaXMubW9kYWxDYWxsYmFjayA9IG9uQ2xvc2UgPz8gbnVsbDtcbiAgICB0aGlzLmluZm9Nb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UnVsaW5nRmVlZGJhY2sob3B0czoge1xuICAgIHBlcmZlY3Q6IGJvb2xlYW47XG4gICAgdGl0bGU6IHN0cmluZztcbiAgICBib2R5OiBzdHJpbmc7XG4gICAgcmlnb3JEZWx0YTogbnVtYmVyO1xuICAgIGZ1bmRpbmdEZWx0YUs6IG51bWJlcjtcbiAgICB0YWtlYXdheTogc3RyaW5nO1xuICAgIG9uQ2xvc2U6ICgpID0+IHZvaWQ7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQmFkZ2UudGV4dENvbnRlbnQgPSBvcHRzLnBlcmZlY3QgPyAnUEVFUiBSRVZJRVcgQUNDRVBURUQnIDogJ1JFRkVSRUUgQ09SUkVDVElPTic7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gb3B0cy50aXRsZTtcbiAgICB0aGlzLm1vZGFsRGVsdGFzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IHJpZ29yU2lnbiA9IG9wdHMucmlnb3JEZWx0YSA+PSAwID8gYCske29wdHMucmlnb3JEZWx0YX1gIDogYCR7b3B0cy5yaWdvckRlbHRhfWA7XG4gICAgY29uc3QgZnVuZFNpZ24gPSBvcHRzLmZ1bmRpbmdEZWx0YUsgPj0gMCA/IGArJCR7b3B0cy5mdW5kaW5nRGVsdGFLfWtgIDogYCQwa2A7XG4gICAgdGhpcy5tb2RhbERlbHRhcy5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBjbGFzcz1cImRlbHRhLWNoaXAgJHtvcHRzLnJpZ29yRGVsdGEgPCAwID8gJ25lZycgOiAnJ31cIj5SaWdvciAke3JpZ29yU2lnbn0lPC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJkZWx0YS1jaGlwICR7b3B0cy5mdW5kaW5nRGVsdGFLIDw9IDAgPyAnbmVnJyA6ICcnfVwiPkdyYW50ICR7ZnVuZFNpZ259PC9zcGFuPlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbEJvZHkudGV4dENvbnRlbnQgPSBvcHRzLmJvZHk7XG4gICAgdGhpcy5tb2RhbFRha2Vhd2F5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxUYWtlYXdheS50ZXh0Q29udGVudCA9IG9wdHMudGFrZWF3YXk7XG4gICAgdGhpcy5idG5Nb2RhbE9rLnRleHRDb250ZW50ID0gJ05leHQgRG9zc2llcic7XG4gICAgdGhpcy5tb2RhbENhbGxiYWNrID0gb3B0cy5vbkNsb3NlO1xuICAgIHRoaXMuaW5mb01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dFbmRTY3JlZW4ob3B0czoge1xuICAgIHZpY3Rvcnk6IGJvb2xlYW47XG4gICAgZnVuZGluZ0s6IG51bWJlcjtcbiAgICBiZXN0RnVuZGluZ0s6IG51bWJlcjtcbiAgICBjYXNlc1NvbHZlZDogbnVtYmVyO1xuICAgIHJpZ29yOiBudW1iZXI7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmVuZEJhZGdlLnRleHRDb250ZW50ID0gb3B0cy52aWN0b3J5ID8gJ1RFTlVSRSBBV0FSREVEJyA6ICdGVU5ESU5HIFNVU1BFTkRFRCc7XG4gICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9IG9wdHMudmljdG9yeVxuICAgICAgPyAnRnJvbnRpZXIgQ29zbW9sb2d5IENoYWlyIEFjaGlldmVkISdcbiAgICAgIDogJ1JpZ29yIEdhdWdlIERlcGxldGVkJztcbiAgICB0aGlzLmVuZEJvZHkudGV4dENvbnRlbnQgPSBvcHRzLnZpY3RvcnlcbiAgICAgID8gJ1lvdXIgaG9uZXN0IHNlcGFyYXRpb24gb2YgcHJvdmVuIHBoeXNpY3MsIHRlc3RhYmxlIGh5cG90aGVzZXMsIGFuZCBmcm9udGllciBzcGVjdWxhdGlvbiBlYXJuZWQgZnVsbCBwZWVyLXJldmlld2VkIG9ic2VydmF0b3J5IGZ1bmRpbmchJ1xuICAgICAgOiAnVG9vIG1hbnkgdW52ZXJpZmllZCBjbGFpbXMgc2xpcHBlZCBwYXN0IHJldmlldy4gUmUtY2FsaWJyYXRlIHlvdXIgaW5zdHJ1bWVudHMsIGNoZWNrIHRoZSBnbG9zc2FyeSBjbHVlcywgYW5kIHRyeSBhIGZyZXNoIHJldmlldyBjeWNsZSEnO1xuICAgIHRoaXMuZW5kU3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4gY2xhc3M9XCJkZWx0YS1jaGlwXCI+RnVuZGluZzogJCR7b3B0cy5mdW5kaW5nS31rPC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJkZWx0YS1jaGlwXCI+QmVzdDogJCR7b3B0cy5iZXN0RnVuZGluZ0t9azwvc3Bhbj5cbiAgICAgIDxzcGFuIGNsYXNzPVwiZGVsdGEtY2hpcFwiPkNhc2VzIFJldmlld2VkOiAke29wdHMuY2FzZXNTb2x2ZWR9PC9zcGFuPlxuICAgIGA7XG4gICAgdGhpcy5lbmRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBmb3JtYXRWb2NhYk1hcmt1cCh0ZXh0OiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIHJldHVybiB0ZXh0LnJlcGxhY2UoL1xcW1xcWyhbXlxcXV0rKVxcXVxcXS9nLCAoX20sIHRlcm06IHN0cmluZykgPT4ge1xuICAgICAgaWYgKEdMT1NTQVJZW3Rlcm1dKSB7XG4gICAgICAgIHJldHVybiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJ2b2NhYi1jaGlwXCIgZGF0YS10ZXJtPVwiJHt0ZXJtfVwiPiR7dGVybX08L2J1dHRvbj5gO1xuICAgICAgfVxuICAgICAgcmV0dXJuIHRlcm07XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dWb2NhYlRvb2x0aXAodGVybTogc3RyaW5nLCBhbmNob3I6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgY29uc3QgZW50cnkgPSBHTE9TU0FSWVt0ZXJtXTtcbiAgICBpZiAoIWVudHJ5KSByZXR1cm47XG4gICAgdGhpcy50dFRlcm0udGV4dENvbnRlbnQgPSBlbnRyeS50ZXJtO1xuICAgIHRoaXMudHREZWYudGV4dENvbnRlbnQgPSBlbnRyeS5zaG9ydERlZjtcbiAgICB0aGlzLnR0QW5hbG9neS50ZXh0Q29udGVudCA9IGBBbmFsb2d5OiAke2VudHJ5LmFuYWxvZ3l9YDtcbiAgICB0aGlzLnZvY2FiVG9vbHRpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IHJlY3QgPSBhbmNob3IuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdHRSZWN0ID0gdGhpcy52b2NhYlRvb2x0aXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgbGV0IGxlZnQgPSByZWN0LmxlZnQ7XG4gICAgbGV0IHRvcCA9IHJlY3QuYm90dG9tICsgODtcblxuICAgIGlmIChsZWZ0ICsgdHRSZWN0LndpZHRoID4gd2luZG93LmlubmVyV2lkdGggLSAxMikge1xuICAgICAgbGVmdCA9IHdpbmRvdy5pbm5lcldpZHRoIC0gdHRSZWN0LndpZHRoIC0gMTI7XG4gICAgfVxuICAgIGlmIChsZWZ0IDwgMTIpIGxlZnQgPSAxMjtcbiAgICBpZiAodG9wICsgdHRSZWN0LmhlaWdodCA+IHdpbmRvdy5pbm5lckhlaWdodCAtIDEyKSB7XG4gICAgICB0b3AgPSBNYXRoLm1heCgxMiwgcmVjdC50b3AgLSB0dFJlY3QuaGVpZ2h0IC0gOCk7XG4gICAgfVxuXG4gICAgdGhpcy52b2NhYlRvb2x0aXAuc3R5bGUubGVmdCA9IGAke2xlZnR9cHhgO1xuICAgIHRoaXMudm9jYWJUb29sdGlwLnN0eWxlLnRvcCA9IGAke3RvcH1weGA7XG4gIH1cblxuICBwcml2YXRlIGhpZGVWb2NhYlRvb2x0aXAoKTogdm9pZCB7XG4gICAgdGhpcy52b2NhYlRvb2x0aXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9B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
