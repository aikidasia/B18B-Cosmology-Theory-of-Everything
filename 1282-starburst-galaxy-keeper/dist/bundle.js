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

  // ../tmp/pf-build-phaser-shim-GNzJvi/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-GNzJvi/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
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
  var CosmicAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.65,
        muteStorageKey: "starburst_galaxy_keeper_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/cosmic_bgm.mp3",
        click: "assets/audio/sfx_click.wav",
        starbirth: "assets/audio/sfx_starbirth.wav",
        sift: "assets/audio/sfx_sift.wav",
        supernova: "assets/audio/sfx_supernova.wav",
        tidal: "assets/audio/sfx_tidal.wav",
        alert: "assets/audio/sfx_alert.wav",
        victory: "assets/audio/sfx_victory.wav"
      });
    }
    unlockAndStartBgm() {
      void this.manager.unlock().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 900 });
        }
      });
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.5, jitter: 0.06, minGapMs: 55 });
    }
    playStarbirth() {
      this.manager.playSfx("starbirth", { volume: 0.72, jitter: 0.08, minGapMs: 120 });
    }
    playSift() {
      this.manager.playSfx("sift", { volume: 0.42, jitter: 0.1, minGapMs: 240 });
    }
    playSupernova() {
      this.manager.playSfx("supernova", { volume: 0.85, jitter: 0.04, minGapMs: 500 });
    }
    playTidal() {
      this.manager.playSfx("tidal", { volume: 0.65, jitter: 0.04, minGapMs: 800 });
    }
    playAlert() {
      this.manager.playSfx("alert", { volume: 0.55, minGapMs: 900 });
    }
    playVictory() {
      this.manager.playSfx("victory", { volume: 0.8, minGapMs: 500 });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var TARGET_MYR = 1e3;
  var GalaxySimulation = class extends eventemitter3_default {
    state;
    nextPocketId = 1;
    nextBurstId = 1;
    pocketSpawnTimer = 0;
    tidalCycleTimer = 0;
    tidalActiveDuration = 0;
    tidalCooldown = 14;
    lastAlertCooldown = 0;
    endlessMode = false;
    constructor(highScore = 0) {
      super();
      this.state = this.createInitialState(highScore);
    }
    createInitialState(highScore) {
      const initial = {
        screen: "title",
        paused: false,
        simSpeed: 1,
        spectrum: "visible",
        era: "prologue",
        myr: 0,
        targetMyr: TARGET_MYR,
        gasInflow: 32,
        gasPressure: 34,
        starburstRate: 28,
        supernovaFeedback: 20,
        stability: 100,
        score: 0,
        highScore,
        starsBornMillions: 0,
        blowoutCount: 0,
        siftedGasTotal: 0,
        nurseriesTriggered: 0,
        tidalIntensity: 0,
        tidalOrbitPhase: 0,
        blowoutTimer: 0,
        quenchedTimer: 0,
        nurseryCooldown: 0,
        sifterActive: false,
        sifterDiskX: 0,
        sifterDiskY: 0,
        prologueStep: 0,
        prologueProgress: 0,
        activeConcept: null,
        unlockedConcepts: ["gas_inflow"],
        gasPockets: [],
        nurseryBursts: [],
        telemetry: this.computeTelemetry("visible", 28, 34, 20),
        alertMessage: "Welcome to M82 Observatory \u2014 Ready to begin cosmic simulation.",
        alertLevel: "info",
        endReason: ""
      };
      return initial;
    }
    startNewGame(skipPrologue = false) {
      const prevHigh = this.state.highScore;
      this.state = this.createInitialState(prevHigh);
      this.state.screen = "playing";
      this.endlessMode = false;
      this.nextPocketId = 1;
      this.nextBurstId = 1;
      this.pocketSpawnTimer = 1.2;
      this.tidalCycleTimer = 0;
      this.tidalActiveDuration = 0;
      this.tidalCooldown = 12;
      this.lastAlertCooldown = 0;
      if (skipPrologue) {
        this.state.prologueStep = 4;
        this.state.era = "tidal_graze";
        this.state.myr = 150;
        this.state.gasInflow = 50;
        this.state.gasPressure = 48;
        this.state.unlockedConcepts = [
          "gas_inflow",
          "stellar_nursery",
          "magnetic_sifter",
          "spectrum_view"
        ];
        this.setAlert("Simulation live! Balance gas inflow, nurseries, and superwinds.", "info");
      } else {
        this.state.prologueStep = 0;
        this.state.era = "prologue";
        this.state.gasInflow = 22;
        this.state.gasPressure = 28;
        this.setAlert("Guided Prologue: Raise Gas Inflow to bring Gas Pressure into 40\u201365%.", "info");
      }
      this.spawnGasPocket(-0.35, 0.05, false, 35);
      this.spawnGasPocket(0.32, -0.06, false, 38);
      this.emit("stateChanged", this.state);
    }
    continueEndless() {
      if (this.state.screen !== "victory") return;
      this.endlessMode = true;
      this.state.screen = "playing";
      this.state.era = "endless";
      this.state.paused = false;
      this.setAlert("Endless Observatory Mode active \u2014 keep the cosmic cycle thriving!", "info");
      this.emit("stateChanged", this.state);
    }
    skipPrologue() {
      if (this.state.screen !== "playing" || this.state.prologueStep >= 4) return;
      this.state.prologueStep = 4;
      this.state.era = "tidal_graze";
      if (this.state.myr < 150) this.state.myr = 150;
      for (const c of ["gas_inflow", "stellar_nursery", "magnetic_sifter", "spectrum_view"]) {
        if (!this.state.unlockedConcepts.includes(c)) {
          this.state.unlockedConcepts.push(c);
        }
      }
      this.state.activeConcept = null;
      this.setAlert("Prologue complete! Watch for companion galaxy M81 approaching.", "info");
      this.emit("stateChanged", this.state);
    }
    setPaused(paused) {
      this.state.paused = paused;
      this.emit("stateChanged", this.state);
    }
    togglePause() {
      if (this.state.screen !== "playing") return this.state.paused;
      this.state.paused = !this.state.paused;
      this.emit("stateChanged", this.state);
      return this.state.paused;
    }
    setSimSpeed(speed) {
      this.state.simSpeed = speed;
      this.emit("stateChanged", this.state);
    }
    setGasInflow(val) {
      this.state.gasInflow = Math.max(0, Math.min(100, Math.round(val)));
      this.emit("stateChanged", this.state);
    }
    nudgeGasInflow(delta) {
      this.setGasInflow(this.state.gasInflow + delta);
    }
    setSpectrum(mode) {
      if (this.state.spectrum === mode) return;
      this.state.spectrum = mode;
      this.state.telemetry = this.computeTelemetry(
        mode,
        this.state.starburstRate,
        this.state.gasPressure,
        this.state.supernovaFeedback
      );
      if (this.state.screen === "playing" && this.state.prologueStep === 3) {
        this.advancePrologueStep();
      }
      this.emit("stateChanged", this.state);
    }
    setSifter(active, diskX = 0, diskY = 0) {
      this.state.sifterActive = active;
      this.state.sifterDiskX = Math.max(-1.15, Math.min(1.15, diskX));
      this.state.sifterDiskY = Math.max(-0.85, Math.min(0.85, diskY));
    }
    dismissConcept() {
      if (!this.state.activeConcept) return;
      this.state.activeConcept = null;
      this.emit("stateChanged", this.state);
    }
    unlockAndShowConcept(concept) {
      if (!this.state.unlockedConcepts.includes(concept)) {
        this.state.unlockedConcepts.push(concept);
        this.state.activeConcept = concept;
        this.emit("conceptUnlocked", concept);
        this.emit("stateChanged", this.state);
      }
    }
    triggerNursery(targetDiskX, targetDiskY) {
      if (this.state.screen !== "playing" || this.state.paused || this.state.activeConcept) {
        return false;
      }
      if (this.state.nurseryCooldown > 0) return false;
      if (this.state.quenchedTimer > 0) {
        this.setAlert("Galaxy is temporarily quenched! Refill gas inflow before igniting nurseries.", "warn");
        return false;
      }
      if (this.state.gasPressure < 16) {
        this.setAlert("Gas Pressure too low to ignite a Stellar Nursery \u2014 raise Gas Inflow!", "warn");
        return false;
      }
      let burstX = targetDiskX ?? Math.random() * 1.1 - 0.55;
      let burstY = targetDiskY ?? Math.random() * 0.24 - 0.12;
      let pocketBonus = 0;
      if (this.state.gasPockets.length > 0) {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < this.state.gasPockets.length; i++) {
          const p = this.state.gasPockets[i];
          const d = targetDiskX !== void 0 ? Math.hypot(p.diskX - targetDiskX, p.diskY - (targetDiskY ?? 0)) : Math.abs(p.diskX);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        if (targetDiskX === void 0 || bestDist < 0.45) {
          const pocket = this.state.gasPockets[bestIdx];
          burstX = pocket.diskX;
          burstY = pocket.diskY;
          pocketBonus = pocket.amount * 0.22;
          this.state.gasPockets.splice(bestIdx, 1);
        }
      }
      const gasUsed = Math.min(this.state.gasPressure - 8, 12 + pocketBonus * 0.35);
      this.state.gasPressure = Math.max(6, this.state.gasPressure - gasUsed);
      this.state.starburstRate = Math.min(100, this.state.starburstRate + 16 + pocketBonus * 0.45);
      this.state.supernovaFeedback = Math.min(100, this.state.supernovaFeedback + 7.5 + pocketBonus * 0.15);
      this.state.starsBornMillions += 4.5 + pocketBonus * 0.25;
      this.state.nurseriesTriggered += 1;
      this.state.nurseryCooldown = 1.65;
      this.addScore(Math.round(90 + pocketBonus * 4));
      const burst = {
        id: this.nextBurstId++,
        diskX: burstX,
        diskY: burstY,
        age: 0,
        duration: 2.2,
        intensity: 1 + pocketBonus * 0.02
      };
      this.state.nurseryBursts.push(burst);
      this.emit("starbirth", burst);
      if (this.state.prologueStep === 1) {
        this.advancePrologueStep();
      }
      if (this.state.prologueStep >= 4 && this.state.starburstRate >= 64) {
        this.unlockAndShowConcept("starburst");
      }
      this.emit("stateChanged", this.state);
      return true;
    }
    advancePrologueStep() {
      const prev = this.state.prologueStep;
      this.state.prologueStep = prev + 1;
      this.state.prologueProgress = 0;
      if (this.state.prologueStep === 1) {
        if (!this.state.unlockedConcepts.includes("stellar_nursery")) {
          this.state.unlockedConcepts.push("stellar_nursery");
        }
        this.setAlert('Great! Now click "Ignite Nursery" (or press SPACE) to birth newborn stars.', "info");
      } else if (this.state.prologueStep === 2) {
        if (!this.state.unlockedConcepts.includes("magnetic_sifter")) {
          this.state.unlockedConcepts.push("magnetic_sifter");
        }
        this.spawnGasPocket(0.18, 0, true, 68);
        this.spawnGasPocket(-0.24, 0.04, true, 62);
        this.state.gasPressure = Math.max(this.state.gasPressure, 64);
        this.setAlert("Now click/touch and drag across the galaxy disk to sift rogue gas safely away!", "info");
      } else if (this.state.prologueStep === 3) {
        if (!this.state.unlockedConcepts.includes("spectrum_view")) {
          this.state.unlockedConcepts.push("spectrum_view");
        }
        this.setAlert("Awesome! Try switching the Telescope Spectrum (Infrared or X-Ray / H-\u03B1) at the top.", "info");
      } else if (this.state.prologueStep >= 4) {
        this.state.era = "tidal_graze";
        this.state.myr = Math.max(this.state.myr, 150);
        this.tidalCooldown = 5.5;
        this.setAlert("Prologue complete! Companion galaxy M81 is entering tidal range\u2014stay balanced!", "info");
        this.unlockAndShowConcept("spectrum_view");
      }
    }
    step(rawDt) {
      const dt = Math.min(Math.max(rawDt, 0), 0.1);
      if (dt <= 0) return;
      if (this.state.screen === "title") {
        const t = performance.now() * 5e-4;
        this.state.gasPressure = 42 + Math.sin(t) * 10;
        this.state.starburstRate = 48 + Math.cos(t * 0.8) * 12;
        this.state.supernovaFeedback = 38 + Math.sin(t * 1.1 + 1) * 14;
        this.state.tidalOrbitPhase = (this.state.tidalOrbitPhase + dt * 0.03) % 1;
        this.updateBursts(dt);
        return;
      }
      if (this.state.screen !== "playing" || this.state.paused || this.state.activeConcept) {
        return;
      }
      const simDt = dt * this.state.simSpeed;
      this.lastAlertCooldown = Math.max(0, this.lastAlertCooldown - dt);
      this.state.nurseryCooldown = Math.max(0, this.state.nurseryCooldown - simDt);
      const myrRate = this.state.prologueStep < 4 ? 2.2 : 8.2;
      this.state.myr += simDt * myrRate;
      if (this.state.prologueStep < 4) {
        this.state.era = "prologue";
      } else if (this.endlessMode) {
        this.state.era = "endless";
      } else if (this.state.myr < 450) {
        this.state.era = "tidal_graze";
      } else if (this.state.myr < 750) {
        this.state.era = "peak_starburst";
      } else {
        this.state.era = "equilibrium";
      }
      if (this.state.prologueStep >= 4) {
        this.updateTidalEncounters(simDt);
      } else {
        this.state.tidalIntensity = Math.max(0, this.state.tidalIntensity - simDt * 0.5);
      }
      if (this.state.sifterActive) {
        this.applyMagneticSifter(simDt);
      }
      this.updateGasPockets(simDt);
      const tidalBoost = this.state.tidalIntensity * (this.state.era === "equilibrium" ? 24 : 18);
      const pocketPressure = this.state.gasPockets.reduce((acc, p) => acc + (p.rogue ? 0.045 : 0.015) * p.amount, 0);
      const inflowRate = (this.state.gasInflow - 36) * 0.22 + tidalBoost * 0.36 + pocketPressure * 0.18;
      const starConsumption = this.state.starburstRate * 0.085;
      const windExpulsion = this.state.blowoutTimer > 0 ? 18.5 : Math.max(0, this.state.supernovaFeedback - 45) * 0.14;
      this.state.gasPressure = this.clamp(
        this.state.gasPressure + (inflowRate - starConsumption - windExpulsion) * simDt,
        0,
        100
      );
      if (this.state.quenchedTimer > 0) {
        this.state.quenchedTimer = Math.max(0, this.state.quenchedTimer - simDt);
        this.state.starburstRate = this.clamp(this.state.starburstRate - 14 * simDt, 4, 100);
      } else if (this.state.blowoutTimer > 0) {
        this.state.starburstRate = this.clamp(this.state.starburstRate + 16 * simDt, 0, 100);
      } else {
        const targetStarburst = this.clamp(this.state.gasPressure * 1.05, 5, 92);
        const deltaSB = (targetStarburst - this.state.starburstRate) * 0.32;
        this.state.starburstRate = this.clamp(this.state.starburstRate + deltaSB * simDt, 2, 100);
      }
      const feedbackDrive = this.state.starburstRate * 0.85 + Math.max(0, this.state.gasPressure - 72) * 1.35;
      const feedbackDecay = this.state.blowoutTimer > 0 ? 0.15 : 0.42;
      this.state.supernovaFeedback = this.clamp(
        this.state.supernovaFeedback + (feedbackDrive - this.state.supernovaFeedback) * feedbackDecay * simDt,
        4,
        100
      );
      this.state.starsBornMillions += this.state.starburstRate * 0.085 * simDt;
      if (this.state.blowoutTimer > 0) {
        this.state.blowoutTimer = Math.max(0, this.state.blowoutTimer - simDt);
        this.state.stability = this.clamp(this.state.stability - 4.8 * simDt, 0, 100);
        if (this.state.blowoutTimer === 0) {
          this.state.quenchedTimer = 5.5;
          this.state.gasPressure = Math.min(this.state.gasPressure, 26);
          this.setAlert("Superwinds expelled core gas \u2014 Starbirth Quenched! Gently refill gas inflow.", "warn");
          if (this.state.prologueStep >= 4) {
            this.unlockAndShowConcept("quenching");
          }
        }
      } else if (this.state.prologueStep >= 4 && (this.state.gasPressure >= 87 || this.state.supernovaFeedback >= 88)) {
        this.triggerSupernovaBlowout();
      }
      if (this.state.prologueStep >= 4) {
        if (this.state.supernovaFeedback >= 58 && !this.state.unlockedConcepts.includes("supernova_feedback")) {
          this.unlockAndShowConcept("supernova_feedback");
        } else if (this.state.starburstRate >= 66 && !this.state.unlockedConcepts.includes("starburst")) {
          this.unlockAndShowConcept("starburst");
        } else if (this.state.gasPressure >= 76 && this.lastAlertCooldown <= 0) {
          this.setAlert("Crimson Core Glare! Gas Pressure peaking \u2014 sift rogue gas or lower Inflow!", "danger");
          this.lastAlertCooldown = 4.5;
        }
      }
      const healthyPressure = this.state.gasPressure >= 28 && this.state.gasPressure <= 76;
      const healthyStarburst = this.state.starburstRate >= 25 && this.state.starburstRate <= 84;
      const healthyFeedback = this.state.supernovaFeedback <= 78;
      if (this.state.prologueStep < 4) {
        this.state.stability = Math.max(85, this.state.stability);
        this.state.gasPressure = Math.min(78, this.state.gasPressure);
        this.updatePrologueChecks(simDt);
      } else {
        if (healthyPressure && healthyStarburst && healthyFeedback && this.state.blowoutTimer <= 0) {
          this.state.stability = this.clamp(this.state.stability + 2.4 * simDt, 0, 100);
          this.addScore(Math.round((14 + this.state.starburstRate * 0.35) * simDt));
        } else {
          let drain = 0;
          if (this.state.gasPressure < 14) drain += 3.8;
          if (this.state.gasPressure > 80) drain += 4.2;
          if (this.state.starburstRate < 12) drain += 3.2;
          if (this.state.supernovaFeedback > 80) drain += 3.5;
          this.state.stability = this.clamp(this.state.stability - drain * simDt, 0, 100);
          if (this.state.starburstRate >= 20) {
            this.addScore(Math.round(this.state.starburstRate * 0.12 * simDt));
          }
        }
      }
      this.updateBursts(simDt);
      this.state.telemetry = this.computeTelemetry(
        this.state.spectrum,
        this.state.starburstRate,
        this.state.gasPressure,
        this.state.supernovaFeedback
      );
      if (!this.endlessMode && this.state.myr >= this.state.targetMyr && this.state.prologueStep >= 4) {
        this.state.myr = this.state.targetMyr;
        this.state.screen = "victory";
        this.addScore(Math.round(this.state.stability * 25));
        if (!this.state.unlockedConcepts.includes("equilibrium")) {
          this.state.unlockedConcepts.push("equilibrium");
        }
        this.emit("victory");
        this.emit("stateChanged", this.state);
        return;
      }
      if (this.state.stability <= 0) {
        this.state.stability = 0;
        this.state.screen = "gameover";
        this.state.endReason = this.state.gasPressure < 20 ? "The galactic core ran dry and star formation went permanently dormant." : "Unchecked supernova blowouts stripped the galaxy of its star-forming gas.";
        this.emit("gameover", this.state.endReason);
        this.emit("stateChanged", this.state);
        return;
      }
      this.emit("stateChanged", this.state);
    }
    updatePrologueChecks(simDt) {
      if (this.state.prologueStep === 0) {
        if (this.state.gasPressure >= 40 && this.state.gasPressure <= 68) {
          this.state.prologueProgress = Math.min(1, this.state.prologueProgress + simDt * 0.65);
          if (this.state.prologueProgress >= 1) {
            this.advancePrologueStep();
          }
        }
      }
    }
    updateTidalEncounters(simDt) {
      this.tidalCycleTimer += simDt;
      if (this.tidalActiveDuration > 0) {
        this.tidalActiveDuration = Math.max(0, this.tidalActiveDuration - simDt);
        this.state.tidalOrbitPhase = Math.min(1, this.state.tidalOrbitPhase + simDt / 16);
        this.state.tidalIntensity = Math.sin(this.state.tidalOrbitPhase * Math.PI);
        if (this.tidalActiveDuration === 0) {
          this.state.tidalIntensity = 0;
          this.tidalCooldown = this.state.era === "equilibrium" ? 11 : 15;
          this.setAlert("M81 is receding \u2014 tidal gravity surge easing.", "info");
        }
      } else {
        this.tidalCooldown -= simDt;
        if (this.tidalCooldown <= 0) {
          this.tidalActiveDuration = 16;
          this.state.tidalOrbitPhase = 0;
          this.state.tidalIntensity = 0.1;
          this.setAlert("Tidal Gravity Surge! Companion galaxy M81 is grazing close!", "warn");
          this.emit("tidalStart");
          this.unlockAndShowConcept("tidal_gravity");
          this.spawnGasPocket(-0.45, 0.06, true, 65);
          this.spawnGasPocket(0.42, -0.05, true, 68);
        }
      }
    }
    applyMagneticSifter(simDt) {
      const baseDrain = 13.5 * simDt;
      this.state.gasPressure = Math.max(4, this.state.gasPressure - baseDrain);
      this.state.siftedGasTotal += baseDrain;
      let drainedPocket = false;
      for (let i = this.state.gasPockets.length - 1; i >= 0; i--) {
        const p = this.state.gasPockets[i];
        const dist = Math.hypot(p.diskX - this.state.sifterDiskX, p.diskY - this.state.sifterDiskY);
        if (dist < 0.34) {
          const pull = 58 * simDt;
          p.amount -= pull;
          this.state.gasPressure = Math.max(4, this.state.gasPressure - pull * 0.14);
          this.state.siftedGasTotal += pull * 0.4;
          drainedPocket = true;
          this.emit("sifted", p.diskX, p.diskY, pull);
          if (p.amount <= 4) {
            this.state.gasPockets.splice(i, 1);
            this.addScore(45);
          }
        }
      }
      if (!drainedPocket) {
        this.emit("sifted", this.state.sifterDiskX, this.state.sifterDiskY, baseDrain);
      }
      if (this.state.prologueStep === 2) {
        this.state.prologueProgress = Math.min(
          1,
          this.state.prologueProgress + simDt * (drainedPocket ? 0.65 : 0.35)
        );
        if (this.state.prologueProgress >= 1) {
          this.advancePrologueStep();
        }
      }
    }
    updateGasPockets(simDt) {
      this.pocketSpawnTimer -= simDt;
      const maxPockets = this.state.tidalIntensity > 0.25 ? 7 : 5;
      if (this.pocketSpawnTimer <= 0 && this.state.gasPockets.length < maxPockets) {
        const isRogue = this.state.prologueStep >= 2 && (this.state.gasPressure > 60 || this.state.tidalIntensity > 0.3 || Math.random() < 0.35);
        const diskX = Math.random() * 1.44 - 0.72;
        const diskY = Math.random() * 0.22 - 0.11;
        this.spawnGasPocket(diskX, diskY, isRogue, isRogue ? 58 + Math.random() * 22 : 34 + Math.random() * 20);
        this.pocketSpawnTimer = this.state.tidalIntensity > 0.25 ? 2.4 : 4.2;
      }
      for (const p of this.state.gasPockets) {
        p.phase += simDt * 2.4;
        p.diskX *= 1 - 0.04 * simDt;
        if (this.state.gasInflow > 55) {
          p.amount = Math.min(p.maxAmount, p.amount + 3.2 * simDt);
        }
      }
    }
    spawnGasPocket(diskX, diskY, rogue, amount) {
      this.state.gasPockets.push({
        id: this.nextPocketId++,
        diskX,
        diskY,
        amount,
        maxAmount: Math.max(amount, rogue ? 85 : 60),
        rogue,
        phase: Math.random() * Math.PI * 2
      });
    }
    triggerSupernovaBlowout() {
      this.state.blowoutTimer = 4.6;
      this.state.blowoutCount += 1;
      this.state.supernovaFeedback = 98;
      this.state.starburstRate = Math.min(100, this.state.starburstRate + 22);
      for (let i = 0; i < 2; i++) {
        const burst = {
          id: this.nextBurstId++,
          diskX: (i === 0 ? -0.14 : 0.14) + (Math.random() * 0.1 - 0.05),
          diskY: Math.random() * 0.08 - 0.04,
          age: 0,
          duration: 2,
          intensity: 1.5
        };
        this.state.nurseryBursts.push(burst);
        this.emit("starbirth", burst);
      }
      this.setAlert("SUPERNOVA BLOWOUT! Crimson bipolar superwinds erupting from the core!", "danger");
      this.emit("blowout");
      this.unlockAndShowConcept("bipolar_superwind");
    }
    updateBursts(dt) {
      for (let i = this.state.nurseryBursts.length - 1; i >= 0; i--) {
        const b = this.state.nurseryBursts[i];
        b.age += dt;
        if (b.age >= b.duration) {
          this.state.nurseryBursts.splice(i, 1);
        }
      }
    }
    computeTelemetry(spectrum, starburstRate, gasPressure, feedback) {
      const sfr = +(0.6 + starburstRate / 100 * 11.4).toFixed(1);
      const temp = +(1.2 + feedback / 100 * 8.6 + (gasPressure > 75 ? 2.4 : 0)).toFixed(1);
      const wind = Math.round(280 + feedback / 100 * 1350);
      const gasReserve = +(0.4 + gasPressure / 100 * 2.8).toFixed(2);
      if (spectrum === "infrared") {
        return {
          bandpassLabel: "MID-INFRARED \xB7 DUST & H\u2082 GAS",
          wavelength: "3.6 \u2013 24 \u03BCm",
          observatoryRef: "JWST / Spitzer Mode",
          sfrSolarMassPerYr: sfr,
          coreTempMK: temp,
          windVelocityKmS: wind,
          gasReserveBillionM: gasReserve
        };
      }
      if (spectrum === "xray") {
        return {
          bandpassLabel: "X-RAY & H-\u03B1 \xB7 SUPERWIND PLASMA",
          wavelength: "0.5 \u2013 7 keV / 656 nm",
          observatoryRef: "Chandra / H-\u03B1 Mode",
          sfrSolarMassPerYr: sfr,
          coreTempMK: temp,
          windVelocityKmS: wind,
          gasReserveBillionM: gasReserve
        };
      }
      return {
        bandpassLabel: "VISIBLE OPTICAL \xB7 STARLIGHT & H-\u03B1",
        wavelength: "400 \u2013 700 nm",
        observatoryRef: "Hubble Optical Mode",
        sfrSolarMassPerYr: sfr,
        coreTempMK: temp,
        windVelocityKmS: wind,
        gasReserveBillionM: gasReserve
      };
    }
    setAlert(message, level) {
      this.state.alertMessage = message;
      this.state.alertLevel = level;
      this.emit("alert", message, level);
    }
    addScore(points) {
      if (points <= 0) return;
      this.state.score += points;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
      }
    }
    clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }
  };

  // src/scenes/GalaxyScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var GalaxyScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    // Visual layers
    bgImage;
    passingGalaxy;
    tidalStreamGfx;
    plumeTop;
    plumeBottom;
    coreGlareOuter;
    coreGlareInner;
    galaxyDisk;
    fxGfx;
    sifterRing;
    // Dynamic sprite pools
    burstSprites = /* @__PURE__ */ new Map();
    windParticles = [];
    diskStars = [];
    siftParticles = [];
    // Layout metrics
    cx = 640;
    cy = 360;
    diskHalfW = 360;
    diskHalfH = 72;
    pointerDown = false;
    pointerStartX = 0;
    pointerStartY = 0;
    pointerMoved = false;
    shakeTimer = 0;
    shakeIntensity = 0;
    elapsed = 0;
    // Bound event listeners for clean teardown
    onResizeBound;
    onStarbirthBound;
    onBlowoutBound;
    onTidalStartBound;
    onSiftedBound;
    constructor(sim, audio) {
      super({ key: "GalaxyScene" });
      this.sim = sim;
      this.audio = audio;
    }
    init(data) {
      if (data?.sim) this.sim = data.sim;
      if (data?.audio) this.audio = data.audio;
      this.pointerDown = false;
      this.pointerStartX = 0;
      this.pointerStartY = 0;
      this.pointerMoved = false;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.elapsed = 0;
      this.windParticles = [];
      this.siftParticles = [];
      this.burstSprites.clear();
    }
    preload() {
      this.load.image("deep_space_bg", "assets/backgrounds/deep_space_bg.png");
      this.load.image("galaxy_disk", "assets/sprites/galaxy_disk.png");
      this.load.image("passing_galaxy", "assets/sprites/passing_galaxy.png");
      this.load.image("sifter_drone", "assets/sprites/sifter_drone.png");
      this.load.image("nursery_cluster", "assets/sprites/nursery_cluster.png");
      this.load.image("superwind_plume", "assets/sprites/superwind_plume.png");
    }
    create() {
      this.ensureRadialGlowTexture();
      this.bgImage = this.add.image(0, 0, "deep_space_bg").setOrigin(0.5).setDepth(0);
      this.tidalStreamGfx = this.add.graphics().setDepth(2);
      this.passingGalaxy = this.add.image(0, 0, "passing_galaxy").setOrigin(0.5).setDepth(3).setAlpha(0);
      this.plumeTop = this.add.image(0, 0, "superwind_plume").setOrigin(0.5, 0.94).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(4).setAlpha(0.2);
      this.plumeBottom = this.add.image(0, 0, "superwind_plume").setOrigin(0.5, 0.06).setFlipY(true).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(4).setAlpha(0.2);
      this.coreGlareOuter = this.add.image(0, 0, "radial_glow").setOrigin(0.5).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(5).setAlpha(0.45);
      this.coreGlareInner = this.add.image(0, 0, "radial_glow").setOrigin(0.5).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(7).setAlpha(0.55);
      this.galaxyDisk = this.add.image(0, 0, "galaxy_disk").setOrigin(0.5, 0.715).setDepth(6);
      this.fxGfx = this.add.graphics().setDepth(9);
      this.sifterRing = this.add.image(0, 0, "sifter_drone").setOrigin(0.5).setDepth(12).setVisible(false).setAlpha(0.95);
      this.diskStars = [];
      for (let i = 0; i < 65; i++) {
        const u = (Math.random() - 0.5) * 1.85;
        const spread = (1 - Math.min(1, Math.abs(u))) * 0.45 + 0.08;
        this.diskStars.push({
          diskX: u,
          diskY: (Math.random() - 0.5) * 2 * spread,
          size: 1.1 + Math.random() * 2.1,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: 1.8 + Math.random() * 2.8,
          color: Math.random() < 0.65 ? 12248829 : 16776171
        });
      }
      for (let i = 0; i < 45; i++) {
        this.spawnWindParticle(true);
      }
      this.layoutScene();
      this.onResizeBound = () => this.layoutScene();
      this.scale.on("resize", this.onResizeBound);
      this.input.on("pointerdown", (pointer) => {
        if (this.sim.state.screen !== "playing" || this.sim.state.paused || this.sim.state.activeConcept) {
          return;
        }
        this.audio?.unlockAndStartBgm();
        this.pointerDown = true;
        this.pointerStartX = pointer.x;
        this.pointerStartY = pointer.y;
        this.pointerMoved = false;
        const { diskX, diskY } = this.screenToDisk(pointer.x, pointer.y);
        this.sim.setSifter(true, diskX, diskY);
        this.sifterRing.setPosition(pointer.x, pointer.y).setVisible(true);
      });
      this.input.on("pointermove", (pointer) => {
        if (!this.pointerDown) return;
        if (Math.hypot(pointer.x - this.pointerStartX, pointer.y - this.pointerStartY) > 12) {
          this.pointerMoved = true;
        }
        const { diskX, diskY } = this.screenToDisk(pointer.x, pointer.y);
        this.sim.setSifter(true, diskX, diskY);
        this.sifterRing.setPosition(pointer.x, pointer.y);
      });
      this.input.on("pointerup", (pointer) => {
        if (!this.pointerDown) return;
        const wasClick = !this.pointerMoved;
        this.pointerDown = false;
        this.sim.setSifter(false);
        this.sifterRing.setVisible(false);
        if (wasClick && this.sim.state.screen === "playing" && !this.sim.state.activeConcept) {
          const { diskX, diskY } = this.screenToDisk(pointer.x, pointer.y);
          if (Math.abs(diskX) < 1 && Math.abs(diskY) < 0.75) {
            const nearPocket = this.sim.state.gasPockets.some(
              (p) => Math.hypot(p.diskX - diskX, p.diskY - diskY) < 0.28
            );
            if (nearPocket) {
              this.sim.triggerNursery(diskX, diskY);
            }
          }
        }
      });
      this.onStarbirthBound = (burst) => {
        this.audio?.playStarbirth();
        const pos = this.diskToScreen(burst.diskX, burst.diskY);
        const sp = this.add.image(pos.x, pos.y, "nursery_cluster").setOrigin(0.5).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(10).setScale(0.12);
        this.burstSprites.set(burst.id, sp);
      };
      this.onBlowoutBound = () => {
        this.audio?.playSupernova();
        this.shakeTimer = 1.6;
        this.shakeIntensity = 9;
        for (let i = 0; i < 40; i++) {
          this.spawnWindParticle(false);
        }
      };
      this.onTidalStartBound = () => {
        this.audio?.playTidal();
      };
      this.onSiftedBound = (dx, dy) => {
        this.audio?.playSift();
        const pos = this.diskToScreen(dx, dy);
        if (this.siftParticles.length < 90) {
          const angle = Math.atan2(pos.y - this.cy, pos.x - this.cx) + (Math.random() - 0.5) * 1.4;
          const speed = 75 + Math.random() * 110;
          this.siftParticles.push({
            x: pos.x + (Math.random() - 0.5) * 20,
            y: pos.y + (Math.random() - 0.5) * 14,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.35,
            size: 2.2 + Math.random() * 2.6
          });
        }
      };
      this.sim.on("starbirth", this.onStarbirthBound);
      this.sim.on("blowout", this.onBlowoutBound);
      this.sim.on("tidalStart", this.onTidalStartBound);
      this.sim.on("sifted", this.onSiftedBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) this.scale.off("resize", this.onResizeBound);
        if (this.onStarbirthBound) this.sim.off("starbirth", this.onStarbirthBound);
        if (this.onBlowoutBound) this.sim.off("blowout", this.onBlowoutBound);
        if (this.onTidalStartBound) this.sim.off("tidalStart", this.onTidalStartBound);
        if (this.onSiftedBound) this.sim.off("sifted", this.onSiftedBound);
      });
    }
    ensureRadialGlowTexture() {
      if (this.textures.exists("radial_glow")) return;
      const size = 256;
      const canvasTex = this.textures.createCanvas("radial_glow", size, size);
      if (!canvasTex) return;
      const ctx = canvasTex.getContext();
      const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
      grad.addColorStop(0.25, "rgba(255, 235, 240, 0.72)");
      grad.addColorStop(0.55, "rgba(255, 140, 170, 0.26)");
      grad.addColorStop(1, "rgba(255, 60, 100, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      canvasTex.refresh();
    }
    layoutScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      const isPortrait = h > w;
      this.cx = w * 0.5;
      this.cy = isPortrait ? h * 0.44 : h * 0.49;
      const bgScale = Math.max(w / 2048, h / 1024) * 1.04;
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const maxDiskW = isPortrait ? w * 0.94 : Math.min(w * 0.72, h * 1.25);
      const diskScale = Math.max(0.36, maxDiskW / 766);
      this.galaxyDisk.setPosition(this.cx, this.cy).setScale(diskScale);
      this.diskHalfW = 365 * diskScale;
      this.diskHalfH = 62 * diskScale;
      const plumeBaseScale = diskScale * 0.85;
      this.plumeTop.setPosition(this.cx, this.cy - 6 * diskScale).setScale(plumeBaseScale);
      this.plumeBottom.setPosition(this.cx, this.cy + 6 * diskScale).setScale(plumeBaseScale);
      this.coreGlareOuter.setPosition(this.cx, this.cy);
      this.coreGlareInner.setPosition(this.cx, this.cy);
      const sifterScale = Math.max(0.28, Math.min(0.45, Math.min(w, h) / 1450));
      this.sifterRing.setScale(sifterScale);
    }
    diskToScreen(diskX, diskY) {
      return {
        x: this.cx + diskX * this.diskHalfW,
        y: this.cy + diskY * this.diskHalfH
      };
    }
    screenToDisk(x, y) {
      return {
        diskX: (x - this.cx) / Math.max(1, this.diskHalfW),
        diskY: (y - this.cy) / Math.max(1, this.diskHalfH)
      };
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.elapsed += dt;
      this.sim.step(dt);
      const st = this.sim.state;
      const isBlowout = st.blowoutTimer > 0;
      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const amp = this.shakeIntensity * (this.shakeTimer / 1.6);
        shakeX = (Math.random() - 0.5) * 2 * amp;
        shakeY = (Math.random() - 0.5) * 2 * amp;
      }
      this.applySpectrumVisuals(st.spectrum);
      const breath = 1 + Math.sin(this.elapsed * 1.4) * 0.012;
      this.galaxyDisk.setPosition(this.cx + shakeX, this.cy + shakeY);
      this.galaxyDisk.setScale(
        this.diskHalfW / 365 * breath,
        this.diskHalfW / 365 * (1 + st.gasPressure / 100 * 0.08)
      );
      const pressureNorm = st.gasPressure / 100;
      const crimsonFactor = import_phaser.default.Math.Clamp((pressureNorm - 0.52) / 0.36, 0, 1);
      const pulse = 1 + Math.sin(this.elapsed * (3.2 + crimsonFactor * 7.5)) * (0.08 + crimsonFactor * 0.14);
      const baseScale = this.diskHalfW / 365;
      const coreTintOuter = this.lerpColor(16639626, 16719437, isBlowout ? 1 : crimsonFactor);
      const coreTintInner = this.lerpColor(16776171, 16731501, isBlowout ? 0.95 : crimsonFactor * 0.85);
      this.coreGlareOuter.setPosition(this.cx + shakeX, this.cy + shakeY).setTint(coreTintOuter).setAlpha(0.28 + pressureNorm * 0.38 + (isBlowout ? 0.32 : crimsonFactor * 0.25)).setScale((1.05 + pressureNorm * 0.85 + (isBlowout ? 0.65 : 0)) * baseScale * pulse);
      this.coreGlareInner.setPosition(this.cx + shakeX, this.cy + shakeY).setTint(coreTintInner).setAlpha(0.32 + pressureNorm * 0.42 + (isBlowout ? 0.25 : 0)).setScale((0.55 + pressureNorm * 0.45 + (isBlowout ? 0.35 : 0)) * baseScale * pulse);
      const windPower = import_phaser.default.Math.Clamp(st.supernovaFeedback / 100, 0, 1);
      const blowoutBoost = isBlowout ? 0.55 : 0;
      const plumeHeightScale = (0.38 + windPower * 0.92 + blowoutBoost) * baseScale;
      const plumeWidthScale = (0.55 + windPower * 0.55 + blowoutBoost * 0.4) * baseScale;
      const plumeAlpha = import_phaser.default.Math.Clamp(
        (st.spectrum === "xray" ? 0.35 : 0.14) + windPower * 0.72 + blowoutBoost * 0.35,
        0.08,
        1
      );
      const plumeTint = st.spectrum === "xray" ? 15235577 : st.spectrum === "infrared" ? 16478597 : 16722527;
      const sway = Math.sin(this.elapsed * 2.1) * 0.025;
      this.plumeTop.setPosition(this.cx + shakeX, this.cy + shakeY - 4 * baseScale).setScale(plumeWidthScale, plumeHeightScale * (1 + Math.sin(this.elapsed * 3.1) * 0.04)).setRotation(sway).setAlpha(plumeAlpha).setTint(plumeTint);
      this.plumeBottom.setPosition(this.cx + shakeX, this.cy + shakeY + 4 * baseScale).setScale(plumeWidthScale, plumeHeightScale * (1 + Math.cos(this.elapsed * 2.9) * 0.04)).setRotation(-sway).setAlpha(plumeAlpha).setTint(plumeTint);
      this.updatePassingGalaxy(st.tidalIntensity, st.tidalOrbitPhase, shakeX, shakeY);
      if (st.sifterActive && !st.paused && !st.activeConcept) {
        this.sifterRing.setVisible(true);
        this.sifterRing.rotation += dt * 3.8;
      } else if (!this.pointerDown) {
        this.sifterRing.setVisible(false);
      }
      this.updateNurserySprites(st.nurseryBursts);
      this.updateWindParticles(dt, windPower, isBlowout, st.spectrum);
      this.updateSiftParticles(dt);
      this.renderDynamicFX(shakeX, shakeY);
    }
    applySpectrumVisuals(mode) {
      if (mode === "infrared") {
        this.galaxyDisk.setTint(16638023);
        this.bgImage.setTint(2042167);
      } else if (mode === "xray") {
        this.galaxyDisk.setTint(9684477);
        this.bgImage.setTint(1973067);
      } else {
        this.galaxyDisk.clearTint();
        this.bgImage.clearTint();
      }
    }
    updatePassingGalaxy(tidalIntensity, phase, shakeX, shakeY) {
      this.tidalStreamGfx.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      if (tidalIntensity <= 0.02 && this.sim.state.screen !== "title") {
        this.passingGalaxy.setAlpha(0.18);
        this.passingGalaxy.setPosition(w * 0.87, h * 0.22).setScale(Math.min(w, h) / 1700).setRotation(this.elapsed * 0.05);
        return;
      }
      const alpha = this.sim.state.screen === "title" ? 0.35 : 0.25 + tidalIntensity * 0.72;
      const gx = w * (0.9 - phase * 0.24) + shakeX;
      const gy = h * (0.19 + Math.sin(phase * Math.PI) * 0.09) + shakeY;
      const scale = Math.min(w, h) / 1350 * (0.85 + tidalIntensity * 0.45);
      this.passingGalaxy.setPosition(gx, gy).setScale(scale).setAlpha(alpha).setRotation(this.elapsed * 0.14);
      if (tidalIntensity > 0.08) {
        const steps = 18;
        for (let i = 0; i < steps; i++) {
          const t = i / steps;
          const px = import_phaser.default.Math.Linear(gx, this.cx + this.diskHalfW * 0.28, t);
          const py = import_phaser.default.Math.Linear(gy, this.cy, t) + Math.sin(t * Math.PI + this.elapsed * 2.5) * 26 * tidalIntensity;
          const r = (2.5 + Math.sin(t * Math.PI) * 5.5) * tidalIntensity;
          const col = this.sim.state.spectrum === "infrared" ? 3462041 : 6333946;
          this.tidalStreamGfx.fillStyle(col, 0.14 + tidalIntensity * 0.24);
          this.tidalStreamGfx.fillCircle(px, py, r);
        }
      }
    }
    updateNurserySprites(bursts) {
      const activeIds = /* @__PURE__ */ new Set();
      const baseScale = this.diskHalfW / 365;
      for (const b of bursts) {
        activeIds.add(b.id);
        let sp = this.burstSprites.get(b.id);
        const pos = this.diskToScreen(b.diskX, b.diskY);
        if (!sp) {
          sp = this.add.image(pos.x, pos.y, "nursery_cluster").setOrigin(0.5).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(10);
          this.burstSprites.set(b.id, sp);
        }
        const progress = b.age / b.duration;
        const scale = (0.18 + Math.sin(progress * Math.PI) * 0.46) * baseScale * b.intensity;
        const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);
        sp.setPosition(pos.x, pos.y).setScale(scale).setAlpha(alpha).setRotation(b.age * 0.4);
      }
      for (const [id, sp] of this.burstSprites.entries()) {
        if (!activeIds.has(id)) {
          sp.destroy();
          this.burstSprites.delete(id);
        }
      }
    }
    spawnWindParticle(randomAge) {
      if (this.windParticles.length >= 140) return;
      const dir = Math.random() < 0.5 ? -1 : 1;
      const spreadX = (Math.random() - 0.5) * this.diskHalfW * 0.46;
      const maxLife = 1.6 + Math.random() * 1.8;
      const speedY = (55 + Math.random() * 125) * (0.6 + (this.sim?.state.supernovaFeedback ?? 30) / 85);
      const p = {
        x: this.cx + spreadX,
        y: this.cy + dir * (8 + Math.random() * 14),
        vx: spreadX * 0.38 + (Math.random() - 0.5) * 24,
        vy: dir * speedY,
        size: 2.2 + Math.random() * 5.2,
        alpha: 0.45 + Math.random() * 0.45,
        life: randomAge ? Math.random() * maxLife : 0,
        maxLife,
        dir,
        hueType: Math.random() < 0.7 ? "crimson" : Math.random() < 0.75 ? "magenta" : "cyan"
      };
      if (randomAge) {
        p.x += p.vx * p.life;
        p.y += p.vy * p.life;
      }
      this.windParticles.push(p);
    }
    updateWindParticles(dt, windPower, isBlowout, _spectrum) {
      const targetCount = Math.floor(32 + windPower * 75 + (isBlowout ? 35 : 0));
      while (this.windParticles.length < targetCount && this.windParticles.length < 140) {
        this.spawnWindParticle(false);
      }
      const speedMult = isBlowout ? 1.85 : 0.7 + windPower * 0.9;
      for (let i = this.windParticles.length - 1; i >= 0; i--) {
        const p = this.windParticles[i];
        p.life += dt;
        p.x += p.vx * dt * speedMult;
        p.y += p.vy * dt * speedMult;
        p.vx += Math.sign(p.x - this.cx || 1) * 14 * dt;
        if (p.life >= p.maxLife) {
          this.windParticles.splice(i, 1);
        }
      }
    }
    updateSiftParticles(dt) {
      for (let i = this.siftParticles.length - 1; i >= 0; i--) {
        const p = this.siftParticles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life >= p.maxLife) {
          this.siftParticles.splice(i, 1);
        }
      }
    }
    renderDynamicFX(shakeX, shakeY) {
      const g = this.fxGfx;
      g.clear();
      const st = this.sim.state;
      for (const p of this.windParticles) {
        const t = p.life / p.maxLife;
        const a = p.alpha * Math.sin(t * Math.PI) * (0.3 + st.supernovaFeedback / 100 * 0.75);
        if (a <= 0.02) continue;
        let col = 16723547;
        if (st.spectrum === "xray") {
          col = p.hueType === "cyan" ? 3718648 : 15235577;
        } else if (st.spectrum === "infrared") {
          col = p.hueType === "crimson" ? 16478597 : 16498468;
        } else {
          col = p.hueType === "crimson" ? 16007006 : p.hueType === "magenta" ? 16478597 : 16638023;
        }
        g.fillStyle(col, a);
        g.fillCircle(p.x + shakeX, p.y + shakeY, p.size * (0.7 + t * 0.8));
      }
      const starVis = 0.25 + st.starburstRate / 100 * 0.75;
      for (const s of this.diskStars) {
        const pos = this.diskToScreen(s.diskX, s.diskY);
        const tw = 0.45 + 0.55 * Math.sin(this.elapsed * s.twinkleSpeed + s.twinklePhase);
        const col = st.spectrum === "infrared" ? 16707722 : s.color;
        g.fillStyle(col, tw * starVis);
        g.fillCircle(pos.x + shakeX, pos.y + shakeY, s.size);
      }
      for (const pocket of st.gasPockets) {
        const pos = this.diskToScreen(pocket.diskX, pocket.diskY);
        const radius = (12 + pocket.amount / pocket.maxAmount * 18) * (this.diskHalfW / 365);
        const pulse = 1 + Math.sin(pocket.phase) * 0.1;
        let outerCol = pocket.rogue ? 16007006 : 3718648;
        let innerCol = pocket.rogue ? 16622767 : 12248829;
        if (st.spectrum === "infrared") {
          outerCol = pocket.rogue ? 16096779 : 1096065;
          innerCol = pocket.rogue ? 16707722 : 11006928;
        } else if (st.spectrum === "xray") {
          outerCol = pocket.rogue ? 15235577 : 6333946;
          innerCol = 16109822;
        }
        const alphaMult = st.spectrum === "infrared" ? 1.2 : 0.92;
        g.fillStyle(outerCol, Math.min(1, 0.26 * alphaMult));
        g.fillCircle(pos.x + shakeX, pos.y + shakeY, radius * 1.45 * pulse);
        g.fillStyle(outerCol, Math.min(1, 0.42 * alphaMult));
        g.fillCircle(pos.x + shakeX, pos.y + shakeY, radius * pulse);
        g.fillStyle(innerCol, 0.65);
        g.fillCircle(pos.x + shakeX, pos.y + shakeY, radius * 0.45 * pulse);
        if (pocket.rogue) {
          g.lineStyle(1.6, innerCol, 0.72);
          g.strokeCircle(pos.x + shakeX, pos.y + shakeY, radius * 1.25 * pulse);
        }
      }
      if (st.sifterActive && !st.paused && !st.activeConcept) {
        const sx = this.sifterRing.x;
        const sy = this.sifterRing.y;
        g.lineStyle(2, 3003583, 0.55);
        g.strokeCircle(sx, sy, 48 + Math.sin(this.elapsed * 12) * 4);
        g.fillStyle(3003583, 0.14);
        g.fillCircle(sx, sy, 48);
      }
      for (const sp of this.siftParticles) {
        const t = sp.life / sp.maxLife;
        g.fillStyle(6220500, (1 - t) * 0.85);
        g.fillCircle(sp.x, sp.y, sp.size * (1 - t * 0.5));
      }
    }
    lerpColor(c1, c2, t) {
      const r1 = c1 >> 16 & 255;
      const g1 = c1 >> 8 & 255;
      const b1 = c1 & 255;
      const r2 = c2 >> 16 & 255;
      const g2 = c2 >> 8 & 255;
      const b2 = c2 & 255;
      const r = Math.round(r1 + (r2 - r1) * t);
      const g = Math.round(g1 + (g2 - g1) * t);
      const b = Math.round(b1 + (b2 - b1) * t);
      return r << 16 | g << 8 | b;
    }
  };

  // src/education.ts
  var ERA_LABELS = {
    prologue: {
      name: "Era I \xB7 Guided Prologue",
      subtitle: "Learning Galactic Gas & Starbirth Loops"
    },
    tidal_graze: {
      name: "Era II \xB7 First Tidal Graze",
      subtitle: "Companion Galaxy M81 Approaches"
    },
    peak_starburst: {
      name: "Era III \xB7 10\xD7 Starburst Boom",
      subtitle: "Balancing Runaway Starbirth & Superwinds"
    },
    equilibrium: {
      name: "Era IV \xB7 Superwind Equilibrium",
      subtitle: "Holding Cosmic Balance to 1.00 Gyr"
    },
    endless: {
      name: "Endless Observatory Mode",
      subtitle: "Long-Term Galactic Ecology Simulation"
    }
  };
  var PROLOGUE_STEPS = [
    {
      id: 0,
      title: "Step 1 of 4 \xB7 Tune Cosmic Gas Inflow",
      instructionDesktop: "Use the Gas Inflow slider (or W / S keys) to bring Gas Pressure into the healthy green zone (40\u201365%).",
      instructionTouch: "Drag the Gas Inflow slider at the bottom to raise Gas Pressure into the healthy green zone (40\u201365%).",
      highlightControl: "inflow",
      conceptToUnlock: "gas_inflow"
    },
    {
      id: 1,
      title: "Step 2 of 4 \xB7 Ignite a Stellar Nursery",
      instructionDesktop: 'Click "Ignite Nursery" (or press SPACE) to compress dense gas clouds into newborn blue-white stars!',
      instructionTouch: 'Tap "Ignite Nursery" (or tap a bright gas pocket in the galaxy) to birth newborn blue-white stars!',
      highlightControl: "nursery",
      conceptToUnlock: "stellar_nursery"
    },
    {
      id: 2,
      title: "Step 3 of 4 \xB7 Sweep with the Magnetic Sifter",
      instructionDesktop: "Click and drag directly across the glowing galaxy disk to drain rogue gas safely into deep space.",
      instructionTouch: "Touch and drag directly across the glowing galaxy disk to drain rogue gas safely into deep space.",
      highlightControl: "sifter",
      conceptToUnlock: "magnetic_sifter"
    },
    {
      id: 3,
      title: "Step 4 of 4 \xB7 Switch Telescope Spectrum",
      instructionDesktop: "Switch between Visible, Infrared, and X-Ray / H-\u03B1 views (top bar or keys 1\u20133) like a real astrophysicist.",
      instructionTouch: "Tap Infrared or X-Ray / H-\u03B1 in the top Observatory bar to reveal hidden dust and superwind plasma.",
      highlightControl: "spectrum",
      conceptToUnlock: "spectrum_view"
    }
  ];
  var CONCEPTS = {
    gas_inflow: {
      id: "gas_inflow",
      title: "Cosmic Gas Inflow",
      tag: "FUEL FOR STARS",
      summary: "Galaxies are like giant living ecosystems powered by cold hydrogen gas. Fresh gas flows into the galaxy disk and builds up Gas Pressure at the core.",
      realWorld: "Astronomers measure cold molecular hydrogen (H\u2082) flowing into galaxies using radio telescopes. Without fresh gas, a galaxy runs out of fuel to make new stars!",
      tip: "Keep Gas Pressure near 40\u201368% for steady starbirth. Above 85%, pressure becomes explosive!",
      accent: "#38bdf8"
    },
    stellar_nursery: {
      id: "stellar_nursery",
      title: "Stellar Nursery",
      tag: "STARBIRTH",
      summary: "When dense clouds of gas collapse under gravity, they ignite into a Stellar Nursery\u2014a blazing cluster of hundreds of newborn blue-white stars.",
      realWorld: "The Cigar Galaxy (M82) contains super star clusters over 100 times more massive than normal clusters in our Milky Way.",
      tip: "Igniting nurseries converts excess gas into Starburst Rate and Score\u2014but massive stars also live fast and soon trigger Supernova Feedback!",
      accent: "#60a5fa"
    },
    magnetic_sifter: {
      id: "magnetic_sifter",
      title: "Magnetic Sifter",
      tag: "CONTAINMENT TOOL",
      summary: "Your orbital Magnetic Sifter channels rogue gas pockets safely out of the galactic core and into deep space before pressure peaks.",
      realWorld: "In real galaxies, magnetic fields thread through ionized gas clouds, guiding how plasma moves and escapes along galactic halos.",
      tip: "Click or touch and drag across bright gas pockets in the disk whenever Gas Pressure climbs too high!",
      accent: "#2dd4bf"
    },
    spectrum_view: {
      id: "spectrum_view",
      title: "Multi-Wavelength Astronomy",
      tag: "REAL OBSERVATORY",
      summary: "Real astronomers look beyond Visible light! Infrared sees through thick dust to spot warm gas clouds, while X-Ray & H-\u03B1 reveal million-degree superwind plasma.",
      realWorld: "NASA combined Hubble (Visible), Spitzer/Webb (Infrared), and Chandra (X-Ray) images of M82 to map its full starburst engine.",
      tip: "Use Infrared to spot hidden rogue gas pockets clearly, and X-Ray / H-\u03B1 to monitor Supernova Feedback shockwaves.",
      accent: "#a78bfa"
    },
    tidal_gravity: {
      id: "tidal_gravity",
      title: "Tidal Gravity Surge (M81 Flyby)",
      tag: "COSMIC ENCOUNTER",
      summary: "When nearby spiral galaxy M81 swings past, its gravity tugs on our galaxy\u2019s gas\u2014slamming clouds inward and causing a sudden surge in Gas Pressure!",
      realWorld: "Roughly 100 million years ago, a close flyby by M81 triggered M82\u2019s real-life starburst explosion\u2014making it form stars 10\xD7 faster than the Milky Way.",
      tip: "Lower Gas Inflow and sweep with the Magnetic Sifter while M81 is passing close!",
      accent: "#fbbf24"
    },
    starburst: {
      id: "starburst",
      title: "10\xD7 Starburst Boom",
      tag: "EXTREME STARBIRTH",
      summary: "A Starburst happens when a galaxy forms new stars at 10 times its normal pace! The disk blazes with sapphire-blue OB star clusters.",
      realWorld: "While the Milky Way makes ~1\u20132 Sun-sized stars per year, M82\u2019s core churns out roughly 10 solar masses of new stars every single year.",
      tip: "High Starburst Rate earns huge Ecosystem Score\u2014just watch Supernova Feedback so it does not boil over!",
      accent: "#38bdf8"
    },
    supernova_feedback: {
      id: "supernova_feedback",
      title: "Supernova Feedback",
      tag: "SELF-REGULATION",
      summary: "Giant newborn stars burn bright and die young in fiery Supernova explosions. Overlapping shockwaves heat the core and push back against incoming gas.",
      realWorld: "In M82\u2019s starburst core, a massive star explodes as a supernova roughly once every 10 to 30 years!",
      tip: "Moderate Supernova Feedback is healthy, but if Gas Pressure or Feedback hits critical levels, a Blowout erupts!",
      accent: "#fb923c"
    },
    bipolar_superwind: {
      id: "bipolar_superwind",
      title: "Crimson Bipolar Superwinds",
      tag: "GALACTIC FOUNTAIN",
      summary: "When gas pressure overloads, overlapping supernovae blow giant crimson gas fountains straight out the top and bottom of the galaxy disk at millions of miles per hour!",
      realWorld: "M82\u2019s iconic red H-alpha plumes stretch over 20,000 light-years above and below its disk\u2014visible as glowing crimson hydrogen filaments.",
      tip: "Sift rogue gas and dial down Gas Inflow immediately to calm the crimson core glare and save Ecosystem Stability.",
      accent: "#f43f5e"
    },
    quenching: {
      id: "quenching",
      title: "Starbirth Quenching",
      tag: "ECOSYSTEM SHUTDOWN",
      summary: 'After a massive Supernova Blowout blasts away the core\u2019s gas, the galaxy is temporarily "quenched"\u2014too empty and turbulent to birth new stars.',
      realWorld: "Galactic superwinds are nature\u2019s thermostat: by blowing gas out into intergalactic space, starburst galaxies eventually shut down their own star formation.",
      tip: "During Quenching, raise Gas Inflow gently so fresh hydrogen can refill the disk and restart the cycle!",
      accent: "#e879f9"
    },
    equilibrium: {
      id: "equilibrium",
      title: "Cosmic Ecosystem Balance",
      tag: "1.00 BILLION YEARS",
      summary: "By balancing gas inflow, stellar nurseries, and supernova winds, you kept the galaxy thriving across a full billion years of cosmic evolution!",
      realWorld: 'Astrophysicists call this the "baryon cycle"\u2014the grand recycling loop of gas, stars, and superwinds that shapes every galaxy in the universe.',
      tip: "You can keep exploring in Endless Observatory Mode or start a fresh simulation anytime.",
      accent: "#34d399"
    }
  };

  // src/ui.ts
  var ObservatoryUI = class {
    sim;
    audio;
    isCoarsePointer = false;
    fieldGuideOpen = false;
    lastGamepadPoll = 0;
    // Root overlays
    titleOverlay;
    hudOverlay;
    conceptModal;
    fieldGuideModal;
    endModal;
    // Top bar
    eraTitleEl;
    clockTextEl;
    clockBarFill;
    scoreValEl;
    speedBtn;
    pauseBtn;
    muteBtn;
    guideBtn;
    spectrumBtns;
    // Telemetry & Prologue
    telemetryPanel;
    telBandEl;
    telSfrEl;
    telTempEl;
    telWindEl;
    prologueBanner;
    prologueTitleEl;
    prologueDescEl;
    prologueSkipBtn;
    alertBanner;
    // Bottom deck: Meters & Controls
    meterPressureFill;
    meterPressureVal;
    meterStarburstFill;
    meterStarburstVal;
    meterFeedbackFill;
    meterFeedbackVal;
    meterStabilityFill;
    meterStabilityVal;
    inflowSlider;
    inflowValEl;
    inflowMinusBtn;
    inflowPlusBtn;
    nurseryBtn;
    nurseryBtnLabel;
    sifterHintEl;
    // Concept modal fields
    conceptTagEl;
    conceptTitleEl;
    conceptSummaryEl;
    conceptRealWorldEl;
    conceptTipEl;
    conceptContinueBtn;
    // Field guide list
    fieldGuideListEl;
    fieldGuideCloseBtn;
    // End modal fields
    endBadgeEl;
    endTitleEl;
    endSubtitleEl;
    endStatsEl;
    endContinueBtn;
    endRestartBtn;
    // Title buttons
    startBtn;
    startQuickBtn;
    titleHighScoreEl;
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bindElements();
      this.attachEvents();
      this.syncUI(this.sim.state);
    }
    q(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing UI element #${id}`);
      return el;
    }
    bindElements() {
      this.titleOverlay = this.q("title-overlay");
      this.hudOverlay = this.q("hud-overlay");
      this.conceptModal = this.q("concept-modal");
      this.fieldGuideModal = this.q("field-guide-modal");
      this.endModal = this.q("end-modal");
      this.startBtn = this.q("btn-start");
      this.startQuickBtn = this.q("btn-start-quick");
      this.titleHighScoreEl = this.q("title-highscore");
      this.eraTitleEl = this.q("era-title");
      this.clockTextEl = this.q("clock-text");
      this.clockBarFill = this.q("clock-bar-fill");
      this.scoreValEl = this.q("score-val");
      this.speedBtn = this.q("btn-speed");
      this.pauseBtn = this.q("btn-pause");
      this.muteBtn = this.q("btn-mute");
      this.guideBtn = this.q("btn-guide");
      this.spectrumBtns = document.querySelectorAll("[data-spectrum]");
      this.telemetryPanel = this.q("telemetry-panel");
      this.telBandEl = this.q("tel-band");
      this.telSfrEl = this.q("tel-sfr");
      this.telTempEl = this.q("tel-temp");
      this.telWindEl = this.q("tel-wind");
      this.prologueBanner = this.q("prologue-banner");
      this.prologueTitleEl = this.q("prologue-title");
      this.prologueDescEl = this.q("prologue-desc");
      this.prologueSkipBtn = this.q("btn-skip-prologue");
      this.alertBanner = this.q("alert-banner");
      this.meterPressureFill = this.q("meter-pressure-fill");
      this.meterPressureVal = this.q("meter-pressure-val");
      this.meterStarburstFill = this.q("meter-starburst-fill");
      this.meterStarburstVal = this.q("meter-starburst-val");
      this.meterFeedbackFill = this.q("meter-feedback-fill");
      this.meterFeedbackVal = this.q("meter-feedback-val");
      this.meterStabilityFill = this.q("meter-stability-fill");
      this.meterStabilityVal = this.q("meter-stability-val");
      this.inflowSlider = this.q("inflow-slider");
      this.inflowValEl = this.q("inflow-val");
      this.inflowMinusBtn = this.q("btn-inflow-minus");
      this.inflowPlusBtn = this.q("btn-inflow-plus");
      this.nurseryBtn = this.q("btn-nursery");
      this.nurseryBtnLabel = this.q("btn-nursery-label");
      this.sifterHintEl = this.q("sifter-hint");
      this.conceptTagEl = this.q("concept-tag");
      this.conceptTitleEl = this.q("concept-title");
      this.conceptSummaryEl = this.q("concept-summary");
      this.conceptRealWorldEl = this.q("concept-realworld");
      this.conceptTipEl = this.q("concept-tip");
      this.conceptContinueBtn = this.q("btn-concept-continue");
      this.fieldGuideListEl = this.q("field-guide-list");
      this.fieldGuideCloseBtn = this.q("btn-guide-close");
      this.endBadgeEl = this.q("end-badge");
      this.endTitleEl = this.q("end-title");
      this.endSubtitleEl = this.q("end-subtitle");
      this.endStatsEl = this.q("end-stats");
      this.endContinueBtn = this.q("btn-end-continue");
      this.endRestartBtn = this.q("btn-end-restart");
    }
    attachEvents() {
      this.startBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.startNewGame(false);
      });
      this.startQuickBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.startNewGame(true);
      });
      this.inflowSlider.addEventListener("input", () => {
        this.audio.unlockAndStartBgm();
        this.sim.setGasInflow(Number(this.inflowSlider.value));
      });
      this.inflowMinusBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.nudgeGasInflow(-10);
      });
      this.inflowPlusBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.nudgeGasInflow(10);
      });
      this.nurseryBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        if (!this.sim.triggerNursery()) {
          this.audio.playAlert();
        }
      });
      this.spectrumBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          const mode = btn.dataset.spectrum;
          if (mode) this.sim.setSpectrum(mode);
        });
      });
      this.speedBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.sim.setSimSpeed(this.sim.state.simSpeed === 1 ? 2 : 1);
      });
      this.pauseBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.sim.togglePause();
      });
      this.muteBtn.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "Muted" : "Audio";
        this.muteBtn.setAttribute("aria-pressed", String(muted));
      });
      this.guideBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.openFieldGuide();
      });
      this.fieldGuideCloseBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.closeFieldGuide();
      });
      this.prologueSkipBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.sim.skipPrologue();
      });
      this.conceptContinueBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.sim.dismissConcept();
      });
      this.endContinueBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.sim.continueEndless();
      });
      this.endRestartBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.sim.startNewGame(false);
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat && (e.code === "Space" || e.code === "KeyP")) return;
        if (this.sim.state.screen === "title") {
          if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.audio.playClick();
            this.sim.startNewGame(false);
          }
          return;
        }
        if (this.sim.state.activeConcept && (e.code === "Enter" || e.code === "Space" || e.code === "Escape")) {
          e.preventDefault();
          this.audio.playClick();
          this.sim.dismissConcept();
          return;
        }
        if (this.fieldGuideOpen && e.code === "Escape") {
          this.closeFieldGuide();
          return;
        }
        if (this.sim.state.screen !== "playing") return;
        switch (e.code) {
          case "ArrowUp":
          case "KeyW":
            e.preventDefault();
            this.sim.nudgeGasInflow(6);
            break;
          case "ArrowDown":
          case "KeyS":
            e.preventDefault();
            this.sim.nudgeGasInflow(-6);
            break;
          case "Space":
            e.preventDefault();
            this.sim.triggerNursery();
            break;
          case "Digit1":
            this.sim.setSpectrum("visible");
            break;
          case "Digit2":
            this.sim.setSpectrum("infrared");
            break;
          case "Digit3":
            this.sim.setSpectrum("xray");
            break;
          case "KeyP":
            this.sim.togglePause();
            break;
          case "KeyM": {
            const muted = this.audio.toggleMute();
            this.muteBtn.textContent = muted ? "Muted" : "Audio";
            break;
          }
        }
      });
      this.sim.on("stateChanged", (st) => this.syncUI(st));
      this.sim.on("victory", () => this.audio.playVictory());
      this.sim.on("alert", (_msg, level) => {
        if (level === "danger") this.audio.playAlert();
      });
      window.addEventListener(
        "touchstart",
        () => {
          this.isCoarsePointer = true;
          this.syncUI(this.sim.state);
        },
        { passive: true, once: true }
      );
    }
    pollGamepad(nowMs) {
      if (nowMs - this.lastGamepadPoll < 120) return;
      this.lastGamepadPoll = nowMs;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      for (const pad of pads) {
        if (!pad) continue;
        if (this.sim.state.screen === "playing" && !this.sim.state.activeConcept) {
          const axisY = pad.axes[1] ?? 0;
          if (Math.abs(axisY) > 0.35) {
            this.sim.nudgeGasInflow(axisY < 0 ? 5 : -5);
          }
          if (pad.buttons[0]?.pressed) {
            this.sim.triggerNursery();
          }
        } else if (this.sim.state.activeConcept && pad.buttons[0]?.pressed) {
          this.sim.dismissConcept();
        }
      }
    }
    openFieldGuide() {
      this.fieldGuideOpen = true;
      this.sim.setPaused(true);
      this.fieldGuideListEl.innerHTML = "";
      const allIds = Object.keys(CONCEPTS);
      for (const id of allIds) {
        const entry = CONCEPTS[id];
        const unlocked = this.sim.state.unlockedConcepts.includes(id);
        const card = document.createElement("div");
        card.className = `guide-card ${unlocked ? "unlocked" : "locked"}`;
        card.innerHTML = unlocked ? `<div class="guide-card-head"><span class="guide-tag" style="color:${entry.accent}">${entry.tag}</span><h4>${entry.title}</h4></div>
           <p>${entry.summary}</p>
           <p class="guide-rw"><strong>Real Astronomy:</strong> ${entry.realWorld}</p>` : `<div class="guide-card-head"><span class="guide-tag">UNDISCOVERED</span><h4>Locked Cosmic Phenomenon</h4></div>
           <p>Keep regulating the galaxy across cosmic eras to discover this concept.</p>`;
        this.fieldGuideListEl.appendChild(card);
      }
      this.fieldGuideModal.classList.remove("hidden");
    }
    closeFieldGuide() {
      this.fieldGuideOpen = false;
      this.fieldGuideModal.classList.add("hidden");
      if (this.sim.state.screen === "playing" && !this.sim.state.activeConcept) {
        this.sim.setPaused(false);
      }
    }
    formatCosmicTime(myr) {
      if (myr >= 1e3) {
        return `${(myr / 1e3).toFixed(2)} Gyr`;
      }
      return `${Math.floor(myr)} Myr`;
    }
    syncUI(st) {
      const isTitle = st.screen === "title";
      const isEnd = st.screen === "victory" || st.screen === "gameover";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudOverlay.classList.toggle("hidden", isTitle);
      this.endModal.classList.toggle("hidden", !isEnd);
      if (isTitle) {
        this.titleHighScoreEl.textContent = st.highScore > 0 ? `Best Observatory Score: ${st.highScore.toLocaleString()}` : "";
        return;
      }
      const eraMeta = ERA_LABELS[st.era];
      this.eraTitleEl.textContent = eraMeta.name;
      this.clockTextEl.textContent = st.era === "endless" ? `${this.formatCosmicTime(st.myr)} \xB7 Endless` : `${this.formatCosmicTime(st.myr)} / 1.00 Gyr`;
      const pct = Math.min(100, st.myr / st.targetMyr * 100);
      this.clockBarFill.style.width = `${pct.toFixed(1)}%`;
      this.scoreValEl.textContent = st.score.toLocaleString();
      this.speedBtn.textContent = `${st.simSpeed}\xD7`;
      this.pauseBtn.textContent = st.paused ? "Resume" : "Pause";
      this.muteBtn.textContent = this.audio.isMuted() ? "Muted" : "Audio";
      this.spectrumBtns.forEach((btn) => {
        const active = btn.dataset.spectrum === st.spectrum;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      this.telemetryPanel.dataset.spectrum = st.spectrum;
      this.telBandEl.textContent = `${st.telemetry.observatoryRef} \xB7 ${st.telemetry.wavelength}`;
      this.telSfrEl.textContent = `${st.telemetry.sfrSolarMassPerYr.toFixed(1)} M\u2609/yr`;
      this.telTempEl.textContent = `${st.telemetry.coreTempMK.toFixed(1)} MK`;
      this.telWindEl.textContent = `${st.telemetry.windVelocityKmS} km/s`;
      if (st.prologueStep < PROLOGUE_STEPS.length && st.screen === "playing") {
        const step = PROLOGUE_STEPS[st.prologueStep];
        this.prologueBanner.classList.remove("hidden");
        this.prologueTitleEl.textContent = step.title;
        this.prologueDescEl.textContent = this.isCoarsePointer ? step.instructionTouch : step.instructionDesktop;
        this.alertBanner.classList.add("hidden");
      } else {
        this.prologueBanner.classList.add("hidden");
        this.alertBanner.classList.remove("hidden");
        this.alertBanner.textContent = st.alertMessage;
        this.alertBanner.dataset.level = st.alertLevel;
      }
      this.updateMeter(
        this.meterPressureFill,
        this.meterPressureVal,
        st.gasPressure,
        st.gasPressure >= 78 ? "danger" : st.gasPressure < 22 ? "warn" : "ok"
      );
      this.updateMeter(
        this.meterStarburstFill,
        this.meterStarburstVal,
        st.starburstRate,
        st.quenchedTimer > 0 ? "warn" : "star"
      );
      this.updateMeter(
        this.meterFeedbackFill,
        this.meterFeedbackVal,
        st.supernovaFeedback,
        st.supernovaFeedback >= 75 ? "danger" : st.supernovaFeedback >= 55 ? "warn" : "wind"
      );
      this.updateMeter(
        this.meterStabilityFill,
        this.meterStabilityVal,
        st.stability,
        st.stability <= 30 ? "danger" : st.stability <= 55 ? "warn" : "eco"
      );
      if (document.activeElement !== this.inflowSlider) {
        this.inflowSlider.value = String(Math.round(st.gasInflow));
      }
      this.inflowValEl.textContent = `${Math.round(st.gasInflow)}%`;
      const nurseryReady = st.nurseryCooldown <= 0 && st.quenchedTimer <= 0 && st.gasPressure >= 16;
      this.nurseryBtn.disabled = !nurseryReady;
      if (st.quenchedTimer > 0) {
        this.nurseryBtnLabel.textContent = `Quenched (${Math.ceil(st.quenchedTimer)}s)`;
      } else if (st.nurseryCooldown > 0) {
        this.nurseryBtnLabel.textContent = `Cooling (${st.nurseryCooldown.toFixed(1)}s)`;
      } else {
        this.nurseryBtnLabel.textContent = "Ignite Nursery";
      }
      this.sifterHintEl.textContent = this.isCoarsePointer ? "Drag on galaxy to sift rogue gas" : "Drag across disk to sift rogue gas";
      if (st.activeConcept) {
        const c = CONCEPTS[st.activeConcept];
        this.conceptTagEl.textContent = c.tag;
        this.conceptTagEl.style.color = c.accent;
        this.conceptTitleEl.textContent = c.title;
        this.conceptSummaryEl.textContent = c.summary;
        this.conceptRealWorldEl.textContent = c.realWorld;
        this.conceptTipEl.textContent = c.tip;
        this.conceptModal.classList.remove("hidden");
      } else {
        this.conceptModal.classList.add("hidden");
      }
      if (isEnd) {
        const won = st.screen === "victory";
        this.endBadgeEl.textContent = won ? "1.00 BILLION YEARS REACHED" : "ECOSYSTEM COLLAPSED";
        this.endBadgeEl.dataset.state = won ? "victory" : "gameover";
        this.endTitleEl.textContent = won ? "Stable Cosmic Ecosystem Achieved!" : "Galaxy Starbirth Halted";
        this.endSubtitleEl.textContent = won ? "You balanced gas inflow, 10\xD7 starbursts, and crimson bipolar superwinds across a full billion years of galactic evolution." : st.endReason;
        this.endStatsEl.innerHTML = `
        <div class="end-stat"><span>Final Score</span><strong>${st.score.toLocaleString()}</strong></div>
        <div class="end-stat"><span>Cosmic Time</span><strong>${this.formatCosmicTime(st.myr)}</strong></div>
        <div class="end-stat"><span>Stars Born</span><strong>${Math.round(st.starsBornMillions)}M \u2605</strong></div>
        <div class="end-stat"><span>Blowouts Survived</span><strong>${st.blowoutCount}</strong></div>
      `;
        this.endContinueBtn.classList.toggle("hidden", !won);
      }
    }
    updateMeter(fillEl, valEl, value, tone) {
      const v = Math.max(0, Math.min(100, Math.round(value)));
      fillEl.style.width = `${v}%`;
      fillEl.dataset.tone = tone;
      valEl.textContent = `${v}%`;
    }
  };

  // src/main.ts
  var SAVE_KEY = "starburst_galaxy_keeper_v1";
  async function bootstrap() {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
    }
    const saved = await loadState(SAVE_KEY, { highScore: 0 });
    const audio = new CosmicAudio();
    void audio.preload();
    const sim = new GalaxySimulation(saved.highScore ?? 0);
    const ui = new ObservatoryUI(sim, audio);
    let lastSavedHigh = saved.highScore ?? 0;
    sim.on("stateChanged", (st) => {
      if (st.highScore > lastSavedHigh && (st.screen === "victory" || st.screen === "gameover" || st.highScore - lastSavedHigh >= 250)) {
        lastSavedHigh = st.highScore;
        void saveState(SAVE_KEY, { highScore: lastSavedHigh });
      }
    });
    const container = document.getElementById("game-container") ?? document.body;
    const config = {
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#050712",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [new GalaxyScene(sim, audio)]
    };
    const game = new import_phaser2.default.Game(config);
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          sim.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          if (sim.state.screen === "playing" && !sim.state.activeConcept) {
            sim.setPaused(false);
          }
        });
      }
    });
    const pollLoop = (now) => {
      ui.pollGamepad(now);
      requestAnimationFrame(pollLoop);
    };
    requestAnimationFrame(pollLoop);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && sim.state.screen === "playing" && !sim.state.paused) {
        sim.setPaused(true);
      }
    });
    window.game = {
      get state() {
        const s = sim.state;
        return {
          screen: s.screen,
          score: s.score,
          lives: Math.max(0, Math.ceil(s.stability / 25)),
          myr: Math.round(s.myr),
          gasPressure: Math.round(s.gasPressure),
          starburstRate: Math.round(s.starburstRate),
          supernovaFeedback: Math.round(s.supernovaFeedback),
          stability: Math.round(s.stability),
          spectrum: s.spectrum,
          prologueStep: s.prologueStep,
          paused: s.paused,
          player: {
            gasInflow: s.gasInflow,
            sifterActive: s.sifterActive
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
      },
      pause() {
        sim.setPaused(true);
      },
      resume() {
        sim.setPaused(false);
      },
      start() {
        sim.startNewGame(false);
      },
      restart() {
        sim.startNewGame(false);
      },
      setSpectrum(mode) {
        sim.setSpectrum(mode);
      },
      setGasInflow(val) {
        sim.setGasInflow(val);
      },
      triggerNursery() {
        return sim.triggerNursery();
      },
      dismissConcept() {
        sim.dismissConcept();
      },
      skipPrologue() {
        sim.skipPrologue();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUdOekp2aS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3NjZW5lcy9HYWxheHlTY2VuZS50cyIsICIuLi9zcmMvZWR1Y2F0aW9uLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENvc21pY0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBHYWxheHlTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEdhbGF4eVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvR2FsYXh5U2NlbmUnO1xuaW1wb3J0IHsgT2JzZXJ2YXRvcnlVSSB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgU3BlY3RydW1Nb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgaGlnaFNjb3JlOiBudW1iZXI7XG59XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3N0YXJidXJzdF9nYWxheHlfa2VlcGVyX3YxJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGJyaWVmbHkgZm9yIG9mZmxpbmUgQGZvbnQtZmFjZSBmb250cyBzbyB0eXBvZ3JhcGh5IHJlbmRlcnMgY3Jpc3BseVxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtkb2N1bWVudC5mb250cy5yZWFkeSwgbmV3IFByb21pc2UoKHIpID0+IHNldFRpbWVvdXQociwgODAwKSldKTtcbiAgfVxuXG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCB7IGhpZ2hTY29yZTogMCB9KTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgQ29zbWljQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgc2ltID0gbmV3IEdhbGF4eVNpbXVsYXRpb24oc2F2ZWQuaGlnaFNjb3JlID8/IDApO1xuICBjb25zdCB1aSA9IG5ldyBPYnNlcnZhdG9yeVVJKHNpbSwgYXVkaW8pO1xuXG4gIC8vIFBlcnNpc3QgaGlnaCBzY29yZSB3aGVuIGltcHJvdmVkXG4gIGxldCBsYXN0U2F2ZWRIaWdoID0gc2F2ZWQuaGlnaFNjb3JlID8/IDA7XG4gIHNpbS5vbignc3RhdGVDaGFuZ2VkJywgKHN0KSA9PiB7XG4gICAgaWYgKHN0LmhpZ2hTY29yZSA+IGxhc3RTYXZlZEhpZ2ggJiYgKHN0LnNjcmVlbiA9PT0gJ3ZpY3RvcnknIHx8IHN0LnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyB8fCBzdC5oaWdoU2NvcmUgLSBsYXN0U2F2ZWRIaWdoID49IDI1MCkpIHtcbiAgICAgIGxhc3RTYXZlZEhpZ2ggPSBzdC5oaWdoU2NvcmU7XG4gICAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlZFByb2dyZXNzPihTQVZFX0tFWSwgeyBoaWdoU2NvcmU6IGxhc3RTYXZlZEhpZ2ggfSk7XG4gICAgfVxuICB9KTtcblxuICBjb25zdCBjb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jb250YWluZXInKSA/PyBkb2N1bWVudC5ib2R5O1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGNvbnRhaW5lcixcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA1MDcxMicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogJzEwMCUnLFxuICAgICAgaGVpZ2h0OiAnMTAwJScsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHJvdW5kUGl4ZWxzOiBmYWxzZSxcbiAgICB9LFxuICAgIHNjZW5lOiBbbmV3IEdhbGF4eVNjZW5lKHNpbSwgYXVkaW8pXSxcbiAgfTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgIXNpbS5zdGF0ZS5hY3RpdmVDb25jZXB0KSB7XG4gICAgICAgICAgc2ltLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBwb2xsaW5nIGluIGFuaW1hdGlvbiBsb29wXG4gIGNvbnN0IHBvbGxMb29wID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgdWkucG9sbEdhbWVwYWQobm93KTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUocG9sbExvb3ApO1xuICB9O1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUocG9sbExvb3ApO1xuXG4gIC8vIFBhdXNlIGdyYWNlZnVsbHkgb24gYmFja2dyb3VuZCB0YWJcbiAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndmlzaWJpbGl0eWNoYW5nZScsICgpID0+IHtcbiAgICBpZiAoZG9jdW1lbnQuaGlkZGVuICYmIHNpbS5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc2ltLnN0YXRlLnBhdXNlZCkge1xuICAgICAgc2ltLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIGNvbnN0IHMgPSBzaW0uc3RhdGU7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHMuc2NyZWVuLFxuICAgICAgICBzY29yZTogcy5zY29yZSxcbiAgICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbChzLnN0YWJpbGl0eSAvIDI1KSksXG4gICAgICAgIG15cjogTWF0aC5yb3VuZChzLm15ciksXG4gICAgICAgIGdhc1ByZXNzdXJlOiBNYXRoLnJvdW5kKHMuZ2FzUHJlc3N1cmUpLFxuICAgICAgICBzdGFyYnVyc3RSYXRlOiBNYXRoLnJvdW5kKHMuc3RhcmJ1cnN0UmF0ZSksXG4gICAgICAgIHN1cGVybm92YUZlZWRiYWNrOiBNYXRoLnJvdW5kKHMuc3VwZXJub3ZhRmVlZGJhY2spLFxuICAgICAgICBzdGFiaWxpdHk6IE1hdGgucm91bmQocy5zdGFiaWxpdHkpLFxuICAgICAgICBzcGVjdHJ1bTogcy5zcGVjdHJ1bSxcbiAgICAgICAgcHJvbG9ndWVTdGVwOiBzLnByb2xvZ3VlU3RlcCxcbiAgICAgICAgcGF1c2VkOiBzLnBhdXNlZCxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgZ2FzSW5mbG93OiBzLmdhc0luZmxvdyxcbiAgICAgICAgICBzaWZ0ZXJBY3RpdmU6IHMuc2lmdGVyQWN0aXZlLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0uc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0KCkge1xuICAgICAgc2ltLnN0YXJ0TmV3R2FtZShmYWxzZSk7XG4gICAgfSxcbiAgICByZXN0YXJ0KCkge1xuICAgICAgc2ltLnN0YXJ0TmV3R2FtZShmYWxzZSk7XG4gICAgfSxcbiAgICBzZXRTcGVjdHJ1bShtb2RlOiBTcGVjdHJ1bU1vZGUpIHtcbiAgICAgIHNpbS5zZXRTcGVjdHJ1bShtb2RlKTtcbiAgICB9LFxuICAgIHNldEdhc0luZmxvdyh2YWw6IG51bWJlcikge1xuICAgICAgc2ltLnNldEdhc0luZmxvdyh2YWwpO1xuICAgIH0sXG4gICAgdHJpZ2dlck51cnNlcnkoKSB7XG4gICAgICByZXR1cm4gc2ltLnRyaWdnZXJOdXJzZXJ5KCk7XG4gICAgfSxcbiAgICBkaXNtaXNzQ29uY2VwdCgpIHtcbiAgICAgIHNpbS5kaXNtaXNzQ29uY2VwdCgpO1xuICAgIH0sXG4gICAgc2tpcFByb2xvZ3VlKCkge1xuICAgICAgc2ltLnNraXBQcm9sb2d1ZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgQ29zbWljQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzdGFyYnVyc3RfZ2FsYXh5X2tlZXBlcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDcwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9jb3NtaWNfYmdtLm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIHN0YXJiaXJ0aDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhcmJpcnRoLndhdicsXG4gICAgICBzaWZ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9zaWZ0LndhdicsXG4gICAgICBzdXBlcm5vdmE6ICdhc3NldHMvYXVkaW8vc2Z4X3N1cGVybm92YS53YXYnLFxuICAgICAgdGlkYWw6ICdhc3NldHMvYXVkaW8vc2Z4X3RpZGFsLndhdicsXG4gICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnQud2F2JyxcbiAgICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMubWFuYWdlci51bmxvY2soKS50aGVuKCgpID0+IHtcbiAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA5MDAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjUsIGppdHRlcjogMC4wNiwgbWluR2FwTXM6IDU1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdGFyYmlydGgoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3N0YXJiaXJ0aCcsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3NpZnQnLCB7IHZvbHVtZTogMC40Miwgaml0dGVyOiAwLjEsIG1pbkdhcE1zOiAyNDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN1cGVybm92YSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnc3VwZXJub3ZhJywgeyB2b2x1bWU6IDAuODUsIGppdHRlcjogMC4wNCwgbWluR2FwTXM6IDUwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VGlkYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3RpZGFsJywgeyB2b2x1bWU6IDAuNjUsIGppdHRlcjogMC4wNCwgbWluR2FwTXM6IDgwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QWxlcnQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2FsZXJ0JywgeyB2b2x1bWU6IDAuNTUsIG1pbkdhcE1zOiA5MDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVZpY3RvcnkoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3ZpY3RvcnknLCB7IHZvbHVtZTogMC44LCBtaW5HYXBNczogNTAwIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIENvbmNlcHRJZCxcbiAgRXJhSWQsXG4gIEdhc1BvY2tldCxcbiAgTnVyc2VyeUJ1cnN0LFxuICBTaW1TdGF0ZSxcbiAgU3BlY3RydW1Nb2RlLFxuICBUZWxlbWV0cnlEYXRhLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBzdGF0ZUNoYW5nZWQ6IChzdGF0ZTogU2ltU3RhdGUpID0+IHZvaWQ7XG4gIGNvbmNlcHRVbmxvY2tlZDogKGNvbmNlcHQ6IENvbmNlcHRJZCkgPT4gdm9pZDtcbiAgc3RhcmJpcnRoOiAoYnVyc3Q6IE51cnNlcnlCdXJzdCkgPT4gdm9pZDtcbiAgYmxvd291dDogKCkgPT4gdm9pZDtcbiAgdGlkYWxTdGFydDogKCkgPT4gdm9pZDtcbiAgc2lmdGVkOiAoZGlza1g6IG51bWJlciwgZGlza1k6IG51bWJlciwgYW1vdW50OiBudW1iZXIpID0+IHZvaWQ7XG4gIGFsZXJ0OiAobWVzc2FnZTogc3RyaW5nLCBsZXZlbDogJ2luZm8nIHwgJ3dhcm4nIHwgJ2RhbmdlcicpID0+IHZvaWQ7XG4gIHZpY3Rvcnk6ICgpID0+IHZvaWQ7XG4gIGdhbWVvdmVyOiAocmVhc29uOiBzdHJpbmcpID0+IHZvaWQ7XG59XG5cbmNvbnN0IFRBUkdFVF9NWVIgPSAxMDAwOyAvLyAxLjAwIEJpbGxpb24gWWVhcnMgKDEuMDAgR3lyKVxuXG5leHBvcnQgY2xhc3MgR2FsYXh5U2ltdWxhdGlvbiBleHRlbmRzIEV2ZW50RW1pdHRlcjxTaW1FdmVudHM+IHtcbiAgcHVibGljIHN0YXRlOiBTaW1TdGF0ZTtcbiAgcHJpdmF0ZSBuZXh0UG9ja2V0SWQgPSAxO1xuICBwcml2YXRlIG5leHRCdXJzdElkID0gMTtcbiAgcHJpdmF0ZSBwb2NrZXRTcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSB0aWRhbEN5Y2xlVGltZXIgPSAwO1xuICBwcml2YXRlIHRpZGFsQWN0aXZlRHVyYXRpb24gPSAwO1xuICBwcml2YXRlIHRpZGFsQ29vbGRvd24gPSAxNDtcbiAgcHJpdmF0ZSBsYXN0QWxlcnRDb29sZG93biA9IDA7XG4gIHByaXZhdGUgZW5kbGVzc01vZGUgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihoaWdoU2NvcmUgPSAwKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoaGlnaFNjb3JlKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSW5pdGlhbFN0YXRlKGhpZ2hTY29yZTogbnVtYmVyKTogU2ltU3RhdGUge1xuICAgIGNvbnN0IGluaXRpYWw6IFNpbVN0YXRlID0ge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgcGF1c2VkOiBmYWxzZSxcbiAgICAgIHNpbVNwZWVkOiAxLFxuICAgICAgc3BlY3RydW06ICd2aXNpYmxlJyxcbiAgICAgIGVyYTogJ3Byb2xvZ3VlJyxcbiAgICAgIG15cjogMCxcbiAgICAgIHRhcmdldE15cjogVEFSR0VUX01ZUixcbiAgICAgIGdhc0luZmxvdzogMzIsXG4gICAgICBnYXNQcmVzc3VyZTogMzQsXG4gICAgICBzdGFyYnVyc3RSYXRlOiAyOCxcbiAgICAgIHN1cGVybm92YUZlZWRiYWNrOiAyMCxcbiAgICAgIHN0YWJpbGl0eTogMTAwLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICBoaWdoU2NvcmUsXG4gICAgICBzdGFyc0Jvcm5NaWxsaW9uczogMCxcbiAgICAgIGJsb3dvdXRDb3VudDogMCxcbiAgICAgIHNpZnRlZEdhc1RvdGFsOiAwLFxuICAgICAgbnVyc2VyaWVzVHJpZ2dlcmVkOiAwLFxuICAgICAgdGlkYWxJbnRlbnNpdHk6IDAsXG4gICAgICB0aWRhbE9yYml0UGhhc2U6IDAsXG4gICAgICBibG93b3V0VGltZXI6IDAsXG4gICAgICBxdWVuY2hlZFRpbWVyOiAwLFxuICAgICAgbnVyc2VyeUNvb2xkb3duOiAwLFxuICAgICAgc2lmdGVyQWN0aXZlOiBmYWxzZSxcbiAgICAgIHNpZnRlckRpc2tYOiAwLFxuICAgICAgc2lmdGVyRGlza1k6IDAsXG4gICAgICBwcm9sb2d1ZVN0ZXA6IDAsXG4gICAgICBwcm9sb2d1ZVByb2dyZXNzOiAwLFxuICAgICAgYWN0aXZlQ29uY2VwdDogbnVsbCxcbiAgICAgIHVubG9ja2VkQ29uY2VwdHM6IFsnZ2FzX2luZmxvdyddLFxuICAgICAgZ2FzUG9ja2V0czogW10sXG4gICAgICBudXJzZXJ5QnVyc3RzOiBbXSxcbiAgICAgIHRlbGVtZXRyeTogdGhpcy5jb21wdXRlVGVsZW1ldHJ5KCd2aXNpYmxlJywgMjgsIDM0LCAyMCksXG4gICAgICBhbGVydE1lc3NhZ2U6ICdXZWxjb21lIHRvIE04MiBPYnNlcnZhdG9yeSBcdTIwMTQgUmVhZHkgdG8gYmVnaW4gY29zbWljIHNpbXVsYXRpb24uJyxcbiAgICAgIGFsZXJ0TGV2ZWw6ICdpbmZvJyxcbiAgICAgIGVuZFJlYXNvbjogJycsXG4gICAgfTtcbiAgICByZXR1cm4gaW5pdGlhbDtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoc2tpcFByb2xvZ3VlID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBwcmV2SGlnaCA9IHRoaXMuc3RhdGUuaGlnaFNjb3JlO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZShwcmV2SGlnaCk7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5lbmRsZXNzTW9kZSA9IGZhbHNlO1xuICAgIHRoaXMubmV4dFBvY2tldElkID0gMTtcbiAgICB0aGlzLm5leHRCdXJzdElkID0gMTtcbiAgICB0aGlzLnBvY2tldFNwYXduVGltZXIgPSAxLjI7XG4gICAgdGhpcy50aWRhbEN5Y2xlVGltZXIgPSAwO1xuICAgIHRoaXMudGlkYWxBY3RpdmVEdXJhdGlvbiA9IDA7XG4gICAgdGhpcy50aWRhbENvb2xkb3duID0gMTI7XG4gICAgdGhpcy5sYXN0QWxlcnRDb29sZG93biA9IDA7XG5cbiAgICBpZiAoc2tpcFByb2xvZ3VlKSB7XG4gICAgICB0aGlzLnN0YXRlLnByb2xvZ3VlU3RlcCA9IDQ7XG4gICAgICB0aGlzLnN0YXRlLmVyYSA9ICd0aWRhbF9ncmF6ZSc7XG4gICAgICB0aGlzLnN0YXRlLm15ciA9IDE1MDtcbiAgICAgIHRoaXMuc3RhdGUuZ2FzSW5mbG93ID0gNTA7XG4gICAgICB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlID0gNDg7XG4gICAgICB0aGlzLnN0YXRlLnVubG9ja2VkQ29uY2VwdHMgPSBbXG4gICAgICAgICdnYXNfaW5mbG93JyxcbiAgICAgICAgJ3N0ZWxsYXJfbnVyc2VyeScsXG4gICAgICAgICdtYWduZXRpY19zaWZ0ZXInLFxuICAgICAgICAnc3BlY3RydW1fdmlldycsXG4gICAgICBdO1xuICAgICAgdGhpcy5zZXRBbGVydCgnU2ltdWxhdGlvbiBsaXZlISBCYWxhbmNlIGdhcyBpbmZsb3csIG51cnNlcmllcywgYW5kIHN1cGVyd2luZHMuJywgJ2luZm8nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0ZS5wcm9sb2d1ZVN0ZXAgPSAwO1xuICAgICAgdGhpcy5zdGF0ZS5lcmEgPSAncHJvbG9ndWUnO1xuICAgICAgdGhpcy5zdGF0ZS5nYXNJbmZsb3cgPSAyMjtcbiAgICAgIHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPSAyODtcbiAgICAgIHRoaXMuc2V0QWxlcnQoJ0d1aWRlZCBQcm9sb2d1ZTogUmFpc2UgR2FzIEluZmxvdyB0byBicmluZyBHYXMgUHJlc3N1cmUgaW50byA0MFx1MjAxMzY1JS4nLCAnaW5mbycpO1xuICAgIH1cblxuICAgIC8vIFNlZWQgdHdvIGdlbnRsZSBzdGFydGluZyBnYXMgcG9ja2V0cyBhbG9uZyB0aGUgZGlza1xuICAgIHRoaXMuc3Bhd25HYXNQb2NrZXQoLTAuMzUsIDAuMDUsIGZhbHNlLCAzNSk7XG4gICAgdGhpcy5zcGF3bkdhc1BvY2tldCgwLjMyLCAtMC4wNiwgZmFsc2UsIDM4KTtcblxuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgY29udGludWVFbmRsZXNzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3ZpY3RvcnknKSByZXR1cm47XG4gICAgdGhpcy5lbmRsZXNzTW9kZSA9IHRydWU7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGF0ZS5lcmEgPSAnZW5kbGVzcyc7XG4gICAgdGhpcy5zdGF0ZS5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNldEFsZXJ0KCdFbmRsZXNzIE9ic2VydmF0b3J5IE1vZGUgYWN0aXZlIFx1MjAxNCBrZWVwIHRoZSBjb3NtaWMgY3ljbGUgdGhyaXZpbmchJywgJ2luZm8nKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNraXBQcm9sb2d1ZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnByb2xvZ3VlU3RlcCA+PSA0KSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5wcm9sb2d1ZVN0ZXAgPSA0O1xuICAgIHRoaXMuc3RhdGUuZXJhID0gJ3RpZGFsX2dyYXplJztcbiAgICBpZiAodGhpcy5zdGF0ZS5teXIgPCAxNTApIHRoaXMuc3RhdGUubXlyID0gMTUwO1xuICAgIGZvciAoY29uc3QgYyBvZiBbJ2dhc19pbmZsb3cnLCAnc3RlbGxhcl9udXJzZXJ5JywgJ21hZ25ldGljX3NpZnRlcicsICdzcGVjdHJ1bV92aWV3J10gYXMgQ29uY2VwdElkW10pIHtcbiAgICAgIGlmICghdGhpcy5zdGF0ZS51bmxvY2tlZENvbmNlcHRzLmluY2x1ZGVzKGMpKSB7XG4gICAgICAgIHRoaXMuc3RhdGUudW5sb2NrZWRDb25jZXB0cy5wdXNoKGMpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnN0YXRlLmFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgIHRoaXMuc2V0QWxlcnQoJ1Byb2xvZ3VlIGNvbXBsZXRlISBXYXRjaCBmb3IgY29tcGFuaW9uIGdhbGF4eSBNODEgYXBwcm9hY2hpbmcuJywgJ2luZm8nKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnBhdXNlZCA9IHBhdXNlZDtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVBhdXNlKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gdGhpcy5zdGF0ZS5wYXVzZWQ7XG4gICAgdGhpcy5zdGF0ZS5wYXVzZWQgPSAhdGhpcy5zdGF0ZS5wYXVzZWQ7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLnN0YXRlKTtcbiAgICByZXR1cm4gdGhpcy5zdGF0ZS5wYXVzZWQ7XG4gIH1cblxuICBwdWJsaWMgc2V0U2ltU3BlZWQoc3BlZWQ6IDEgfCAyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zaW1TcGVlZCA9IHNwZWVkO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0R2FzSW5mbG93KHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5nYXNJbmZsb3cgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQodmFsKSkpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgbnVkZ2VHYXNJbmZsb3coZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2V0R2FzSW5mbG93KHRoaXMuc3RhdGUuZ2FzSW5mbG93ICsgZGVsdGEpO1xuICB9XG5cbiAgcHVibGljIHNldFNwZWN0cnVtKG1vZGU6IFNwZWN0cnVtTW9kZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNwZWN0cnVtID09PSBtb2RlKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5zcGVjdHJ1bSA9IG1vZGU7XG4gICAgdGhpcy5zdGF0ZS50ZWxlbWV0cnkgPSB0aGlzLmNvbXB1dGVUZWxlbWV0cnkoXG4gICAgICBtb2RlLFxuICAgICAgdGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlLFxuICAgICAgdGhpcy5zdGF0ZS5nYXNQcmVzc3VyZSxcbiAgICAgIHRoaXMuc3RhdGUuc3VwZXJub3ZhRmVlZGJhY2tcbiAgICApO1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuc3RhdGUucHJvbG9ndWVTdGVwID09PSAzKSB7XG4gICAgICB0aGlzLmFkdmFuY2VQcm9sb2d1ZVN0ZXAoKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTaWZ0ZXIoYWN0aXZlOiBib29sZWFuLCBkaXNrWCA9IDAsIGRpc2tZID0gMCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc2lmdGVyQWN0aXZlID0gYWN0aXZlO1xuICAgIHRoaXMuc3RhdGUuc2lmdGVyRGlza1ggPSBNYXRoLm1heCgtMS4xNSwgTWF0aC5taW4oMS4xNSwgZGlza1gpKTtcbiAgICB0aGlzLnN0YXRlLnNpZnRlckRpc2tZID0gTWF0aC5tYXgoLTAuODUsIE1hdGgubWluKDAuODUsIGRpc2tZKSk7XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc0NvbmNlcHQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YXRlLmFjdGl2ZUNvbmNlcHQpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU2hvd0NvbmNlcHQoY29uY2VwdDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YXRlLnVubG9ja2VkQ29uY2VwdHMuaW5jbHVkZXMoY29uY2VwdCkpIHtcbiAgICAgIHRoaXMuc3RhdGUudW5sb2NrZWRDb25jZXB0cy5wdXNoKGNvbmNlcHQpO1xuICAgICAgdGhpcy5zdGF0ZS5hY3RpdmVDb25jZXB0ID0gY29uY2VwdDtcbiAgICAgIHRoaXMuZW1pdCgnY29uY2VwdFVubG9ja2VkJywgY29uY2VwdCk7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTnVyc2VyeSh0YXJnZXREaXNrWD86IG51bWJlciwgdGFyZ2V0RGlza1k/OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBhdXNlZCB8fCB0aGlzLnN0YXRlLmFjdGl2ZUNvbmNlcHQpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhdGUubnVyc2VyeUNvb2xkb3duID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnN0YXRlLnF1ZW5jaGVkVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnNldEFsZXJ0KCdHYWxheHkgaXMgdGVtcG9yYXJpbHkgcXVlbmNoZWQhIFJlZmlsbCBnYXMgaW5mbG93IGJlZm9yZSBpZ25pdGluZyBudXJzZXJpZXMuJywgJ3dhcm4nKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPCAxNikge1xuICAgICAgdGhpcy5zZXRBbGVydCgnR2FzIFByZXNzdXJlIHRvbyBsb3cgdG8gaWduaXRlIGEgU3RlbGxhciBOdXJzZXJ5IFx1MjAxNCByYWlzZSBHYXMgSW5mbG93IScsICd3YXJuJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gQ29uc3VtZSBuZWFyZXN0IGdhcyBwb2NrZXQgaWYgYXZhaWxhYmxlXG4gICAgbGV0IGJ1cnN0WCA9IHRhcmdldERpc2tYID8/IChNYXRoLnJhbmRvbSgpICogMS4xIC0gMC41NSk7XG4gICAgbGV0IGJ1cnN0WSA9IHRhcmdldERpc2tZID8/IChNYXRoLnJhbmRvbSgpICogMC4yNCAtIDAuMTIpO1xuICAgIGxldCBwb2NrZXRCb251cyA9IDA7XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5nYXNQb2NrZXRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGxldCBiZXN0SWR4ID0gMDtcbiAgICAgIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnN0YXRlLmdhc1BvY2tldHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMuc3RhdGUuZ2FzUG9ja2V0c1tpXTtcbiAgICAgICAgY29uc3QgZCA9XG4gICAgICAgICAgdGFyZ2V0RGlza1ggIT09IHVuZGVmaW5lZFxuICAgICAgICAgICAgPyBNYXRoLmh5cG90KHAuZGlza1ggLSB0YXJnZXREaXNrWCwgcC5kaXNrWSAtICh0YXJnZXREaXNrWSA/PyAwKSlcbiAgICAgICAgICAgIDogTWF0aC5hYnMocC5kaXNrWCk7XG4gICAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgICAgYmVzdElkeCA9IGk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh0YXJnZXREaXNrWCA9PT0gdW5kZWZpbmVkIHx8IGJlc3REaXN0IDwgMC40NSkge1xuICAgICAgICBjb25zdCBwb2NrZXQgPSB0aGlzLnN0YXRlLmdhc1BvY2tldHNbYmVzdElkeF07XG4gICAgICAgIGJ1cnN0WCA9IHBvY2tldC5kaXNrWDtcbiAgICAgICAgYnVyc3RZID0gcG9ja2V0LmRpc2tZO1xuICAgICAgICBwb2NrZXRCb251cyA9IHBvY2tldC5hbW91bnQgKiAwLjIyO1xuICAgICAgICB0aGlzLnN0YXRlLmdhc1BvY2tldHMuc3BsaWNlKGJlc3RJZHgsIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGdhc1VzZWQgPSBNYXRoLm1pbih0aGlzLnN0YXRlLmdhc1ByZXNzdXJlIC0gOCwgMTIgKyBwb2NrZXRCb251cyAqIDAuMzUpO1xuICAgIHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPSBNYXRoLm1heCg2LCB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlIC0gZ2FzVXNlZCk7XG4gICAgdGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRlLnN0YXJidXJzdFJhdGUgKyAxNiArIHBvY2tldEJvbnVzICogMC40NSk7XG4gICAgdGhpcy5zdGF0ZS5zdXBlcm5vdmFGZWVkYmFjayA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGF0ZS5zdXBlcm5vdmFGZWVkYmFjayArIDcuNSArIHBvY2tldEJvbnVzICogMC4xNSk7XG4gICAgdGhpcy5zdGF0ZS5zdGFyc0Jvcm5NaWxsaW9ucyArPSA0LjUgKyBwb2NrZXRCb251cyAqIDAuMjU7XG4gICAgdGhpcy5zdGF0ZS5udXJzZXJpZXNUcmlnZ2VyZWQgKz0gMTtcbiAgICB0aGlzLnN0YXRlLm51cnNlcnlDb29sZG93biA9IDEuNjU7XG4gICAgdGhpcy5hZGRTY29yZShNYXRoLnJvdW5kKDkwICsgcG9ja2V0Qm9udXMgKiA0KSk7XG5cbiAgICBjb25zdCBidXJzdDogTnVyc2VyeUJ1cnN0ID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dEJ1cnN0SWQrKyxcbiAgICAgIGRpc2tYOiBidXJzdFgsXG4gICAgICBkaXNrWTogYnVyc3RZLFxuICAgICAgYWdlOiAwLFxuICAgICAgZHVyYXRpb246IDIuMixcbiAgICAgIGludGVuc2l0eTogMSArIHBvY2tldEJvbnVzICogMC4wMixcbiAgICB9O1xuICAgIHRoaXMuc3RhdGUubnVyc2VyeUJ1cnN0cy5wdXNoKGJ1cnN0KTtcbiAgICB0aGlzLmVtaXQoJ3N0YXJiaXJ0aCcsIGJ1cnN0KTtcblxuICAgIGlmICh0aGlzLnN0YXRlLnByb2xvZ3VlU3RlcCA9PT0gMSkge1xuICAgICAgdGhpcy5hZHZhbmNlUHJvbG9ndWVTdGVwKCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUucHJvbG9ndWVTdGVwID49IDQgJiYgdGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlID49IDY0KSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFNob3dDb25jZXB0KCdzdGFyYnVyc3QnKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlUHJvbG9ndWVTdGVwKCk6IHZvaWQge1xuICAgIGNvbnN0IHByZXYgPSB0aGlzLnN0YXRlLnByb2xvZ3VlU3RlcDtcbiAgICB0aGlzLnN0YXRlLnByb2xvZ3VlU3RlcCA9IHByZXYgKyAxO1xuICAgIHRoaXMuc3RhdGUucHJvbG9ndWVQcm9ncmVzcyA9IDA7XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5wcm9sb2d1ZVN0ZXAgPT09IDEpIHtcbiAgICAgIGlmICghdGhpcy5zdGF0ZS51bmxvY2tlZENvbmNlcHRzLmluY2x1ZGVzKCdzdGVsbGFyX251cnNlcnknKSkge1xuICAgICAgICB0aGlzLnN0YXRlLnVubG9ja2VkQ29uY2VwdHMucHVzaCgnc3RlbGxhcl9udXJzZXJ5Jyk7XG4gICAgICB9XG4gICAgICB0aGlzLnNldEFsZXJ0KCdHcmVhdCEgTm93IGNsaWNrIFwiSWduaXRlIE51cnNlcnlcIiAob3IgcHJlc3MgU1BBQ0UpIHRvIGJpcnRoIG5ld2Jvcm4gc3RhcnMuJywgJ2luZm8nKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUucHJvbG9ndWVTdGVwID09PSAyKSB7XG4gICAgICBpZiAoIXRoaXMuc3RhdGUudW5sb2NrZWRDb25jZXB0cy5pbmNsdWRlcygnbWFnbmV0aWNfc2lmdGVyJykpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS51bmxvY2tlZENvbmNlcHRzLnB1c2goJ21hZ25ldGljX3NpZnRlcicpO1xuICAgICAgfVxuICAgICAgLy8gU3Bhd24gYSBwcm9taW5lbnQgcm9ndWUgcG9ja2V0IHNvIHRoZSBwbGF5ZXIgaGFzIHNvbWV0aGluZyBjbGVhciB0byBzaWZ0XG4gICAgICB0aGlzLnNwYXduR2FzUG9ja2V0KDAuMTgsIDAuMCwgdHJ1ZSwgNjgpO1xuICAgICAgdGhpcy5zcGF3bkdhc1BvY2tldCgtMC4yNCwgMC4wNCwgdHJ1ZSwgNjIpO1xuICAgICAgdGhpcy5zdGF0ZS5nYXNQcmVzc3VyZSA9IE1hdGgubWF4KHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUsIDY0KTtcbiAgICAgIHRoaXMuc2V0QWxlcnQoJ05vdyBjbGljay90b3VjaCBhbmQgZHJhZyBhY3Jvc3MgdGhlIGdhbGF4eSBkaXNrIHRvIHNpZnQgcm9ndWUgZ2FzIHNhZmVseSBhd2F5IScsICdpbmZvJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnByb2xvZ3VlU3RlcCA9PT0gMykge1xuICAgICAgaWYgKCF0aGlzLnN0YXRlLnVubG9ja2VkQ29uY2VwdHMuaW5jbHVkZXMoJ3NwZWN0cnVtX3ZpZXcnKSkge1xuICAgICAgICB0aGlzLnN0YXRlLnVubG9ja2VkQ29uY2VwdHMucHVzaCgnc3BlY3RydW1fdmlldycpO1xuICAgICAgfVxuICAgICAgdGhpcy5zZXRBbGVydCgnQXdlc29tZSEgVHJ5IHN3aXRjaGluZyB0aGUgVGVsZXNjb3BlIFNwZWN0cnVtIChJbmZyYXJlZCBvciBYLVJheSAvIEgtXHUwM0IxKSBhdCB0aGUgdG9wLicsICdpbmZvJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnByb2xvZ3VlU3RlcCA+PSA0KSB7XG4gICAgICB0aGlzLnN0YXRlLmVyYSA9ICd0aWRhbF9ncmF6ZSc7XG4gICAgICB0aGlzLnN0YXRlLm15ciA9IE1hdGgubWF4KHRoaXMuc3RhdGUubXlyLCAxNTApO1xuICAgICAgdGhpcy50aWRhbENvb2xkb3duID0gNS41O1xuICAgICAgdGhpcy5zZXRBbGVydCgnUHJvbG9ndWUgY29tcGxldGUhIENvbXBhbmlvbiBnYWxheHkgTTgxIGlzIGVudGVyaW5nIHRpZGFsIHJhbmdlXHUyMDE0c3RheSBiYWxhbmNlZCEnLCAnaW5mbycpO1xuICAgICAgdGhpcy51bmxvY2tBbmRTaG93Q29uY2VwdCgnc3BlY3RydW1fdmlldycpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKHJhd0R0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKE1hdGgubWF4KHJhd0R0LCAwKSwgMC4xKTtcbiAgICBpZiAoZHQgPD0gMCkgcmV0dXJuO1xuXG4gICAgLy8gR2VudGxlIGFtYmllbnQgdGl0bGUgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBjb25zdCB0ID0gcGVyZm9ybWFuY2Uubm93KCkgKiAwLjAwMDU7XG4gICAgICB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlID0gNDIgKyBNYXRoLnNpbih0KSAqIDEwO1xuICAgICAgdGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlID0gNDggKyBNYXRoLmNvcyh0ICogMC44KSAqIDEyO1xuICAgICAgdGhpcy5zdGF0ZS5zdXBlcm5vdmFGZWVkYmFjayA9IDM4ICsgTWF0aC5zaW4odCAqIDEuMSArIDEpICogMTQ7XG4gICAgICB0aGlzLnN0YXRlLnRpZGFsT3JiaXRQaGFzZSA9ICh0aGlzLnN0YXRlLnRpZGFsT3JiaXRQaGFzZSArIGR0ICogMC4wMykgJSAxO1xuICAgICAgdGhpcy51cGRhdGVCdXJzdHMoZHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUucGF1c2VkIHx8IHRoaXMuc3RhdGUuYWN0aXZlQ29uY2VwdCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHNpbUR0ID0gZHQgKiB0aGlzLnN0YXRlLnNpbVNwZWVkO1xuICAgIHRoaXMubGFzdEFsZXJ0Q29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmxhc3RBbGVydENvb2xkb3duIC0gZHQpO1xuICAgIHRoaXMuc3RhdGUubnVyc2VyeUNvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS5udXJzZXJ5Q29vbGRvd24gLSBzaW1EdCk7XG5cbiAgICAvLyAxLiBDb3NtaWMgdGltZXNjYWxlIHByb2dyZXNzaW9uICgxMDAwIE15ciB+IDExNXMgYXQgMXggYWZ0ZXIgcHJvbG9ndWUpXG4gICAgY29uc3QgbXlyUmF0ZSA9IHRoaXMuc3RhdGUucHJvbG9ndWVTdGVwIDwgNCA/IDIuMiA6IDguMjtcbiAgICB0aGlzLnN0YXRlLm15ciArPSBzaW1EdCAqIG15clJhdGU7XG5cbiAgICAvLyBVcGRhdGUgRXJhXG4gICAgaWYgKHRoaXMuc3RhdGUucHJvbG9ndWVTdGVwIDwgNCkge1xuICAgICAgdGhpcy5zdGF0ZS5lcmEgPSAncHJvbG9ndWUnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5lbmRsZXNzTW9kZSkge1xuICAgICAgdGhpcy5zdGF0ZS5lcmEgPSAnZW5kbGVzcyc7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLm15ciA8IDQ1MCkge1xuICAgICAgdGhpcy5zdGF0ZS5lcmEgPSAndGlkYWxfZ3JhemUnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5teXIgPCA3NTApIHtcbiAgICAgIHRoaXMuc3RhdGUuZXJhID0gJ3BlYWtfc3RhcmJ1cnN0JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0ZS5lcmEgPSAnZXF1aWxpYnJpdW0nO1xuICAgIH1cblxuICAgIC8vIDIuIFRpZGFsIEdyYXZpdHkgZW5jb3VudGVycyB3aXRoIHBhc3NpbmcgY29tcGFuaW9uIGdhbGF4eSBNODFcbiAgICBpZiAodGhpcy5zdGF0ZS5wcm9sb2d1ZVN0ZXAgPj0gNCkge1xuICAgICAgdGhpcy51cGRhdGVUaWRhbEVuY291bnRlcnMoc2ltRHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXRlLnRpZGFsSW50ZW5zaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS50aWRhbEludGVuc2l0eSAtIHNpbUR0ICogMC41KTtcbiAgICB9XG5cbiAgICAvLyAzLiBNYWduZXRpYyBTaWZ0ZXIgZHJhaW5pbmcgcm9ndWUgZ2FzICYgcHJlc3N1cmVcbiAgICBpZiAodGhpcy5zdGF0ZS5zaWZ0ZXJBY3RpdmUpIHtcbiAgICAgIHRoaXMuYXBwbHlNYWduZXRpY1NpZnRlcihzaW1EdCk7XG4gICAgfVxuXG4gICAgLy8gNC4gU3Bhd24gJiBhbmltYXRlIEdhcyBQb2NrZXRzXG4gICAgdGhpcy51cGRhdGVHYXNQb2NrZXRzKHNpbUR0KTtcblxuICAgIC8vIDUuIENvcmUgZ2FsYWN0aWMgZWNvbG9neSBkaWZmZXJlbnRpYWwgZXF1YXRpb25zXG4gICAgY29uc3QgdGlkYWxCb29zdCA9IHRoaXMuc3RhdGUudGlkYWxJbnRlbnNpdHkgKiAodGhpcy5zdGF0ZS5lcmEgPT09ICdlcXVpbGlicml1bScgPyAyNCA6IDE4KTtcbiAgICBjb25zdCBwb2NrZXRQcmVzc3VyZSA9IHRoaXMuc3RhdGUuZ2FzUG9ja2V0cy5yZWR1Y2UoKGFjYywgcCkgPT4gYWNjICsgKHAucm9ndWUgPyAwLjA0NSA6IDAuMDE1KSAqIHAuYW1vdW50LCAwKTtcblxuICAgIC8vIEdhcyBpbmZsb3cgZmlsbHMgZ2FzIHByZXNzdXJlOyBzdGFyYnVyc3QgY29uc3VtZXMgZ2FzOyBzdXBlcndpbmRzIGV4cGVsIGdhc1xuICAgIGNvbnN0IGluZmxvd1JhdGUgPSAodGhpcy5zdGF0ZS5nYXNJbmZsb3cgLSAzNikgKiAwLjIyICsgdGlkYWxCb29zdCAqIDAuMzYgKyBwb2NrZXRQcmVzc3VyZSAqIDAuMTg7XG4gICAgY29uc3Qgc3RhckNvbnN1bXB0aW9uID0gdGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlICogMC4wODU7XG4gICAgY29uc3Qgd2luZEV4cHVsc2lvbiA9XG4gICAgICB0aGlzLnN0YXRlLmJsb3dvdXRUaW1lciA+IDBcbiAgICAgICAgPyAxOC41XG4gICAgICAgIDogTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS5zdXBlcm5vdmFGZWVkYmFjayAtIDQ1KSAqIDAuMTQ7XG5cbiAgICB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlID0gdGhpcy5jbGFtcChcbiAgICAgIHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgKyAoaW5mbG93UmF0ZSAtIHN0YXJDb25zdW1wdGlvbiAtIHdpbmRFeHB1bHNpb24pICogc2ltRHQsXG4gICAgICAwLFxuICAgICAgMTAwXG4gICAgKTtcblxuICAgIC8vIFN0YXJidXJzdCByYXRlIHJlc3BvbmRzIHRvIGdhcyBwcmVzc3VyZSB1bmxlc3MgcXVlbmNoZWRcbiAgICBpZiAodGhpcy5zdGF0ZS5xdWVuY2hlZFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zdGF0ZS5xdWVuY2hlZFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS5xdWVuY2hlZFRpbWVyIC0gc2ltRHQpO1xuICAgICAgdGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlID0gdGhpcy5jbGFtcCh0aGlzLnN0YXRlLnN0YXJidXJzdFJhdGUgLSAxNCAqIHNpbUR0LCA0LCAxMDApO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5ibG93b3V0VGltZXIgPiAwKSB7XG4gICAgICAvLyBSdW5hd2F5IHN0YXJiaXJ0aCBzcGlrZSBkdXJpbmcgYmxvd291dCFcbiAgICAgIHRoaXMuc3RhdGUuc3RhcmJ1cnN0UmF0ZSA9IHRoaXMuY2xhbXAodGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlICsgMTYgKiBzaW1EdCwgMCwgMTAwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgdGFyZ2V0U3RhcmJ1cnN0ID0gdGhpcy5jbGFtcCh0aGlzLnN0YXRlLmdhc1ByZXNzdXJlICogMS4wNSwgNSwgOTIpO1xuICAgICAgY29uc3QgZGVsdGFTQiA9ICh0YXJnZXRTdGFyYnVyc3QgLSB0aGlzLnN0YXRlLnN0YXJidXJzdFJhdGUpICogMC4zMjtcbiAgICAgIHRoaXMuc3RhdGUuc3RhcmJ1cnN0UmF0ZSA9IHRoaXMuY2xhbXAodGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlICsgZGVsdGFTQiAqIHNpbUR0LCAyLCAxMDApO1xuICAgIH1cblxuICAgIC8vIFN1cGVybm92YSBmZWVkYmFjayBsYWdzIGJlaGluZCBzdGFyYnVyc3QgcmF0ZSBhbmQgc3Bpa2VzIHdoZW4gcHJlc3N1cmUgPiA3NSVcbiAgICBjb25zdCBmZWVkYmFja0RyaXZlID1cbiAgICAgIHRoaXMuc3RhdGUuc3RhcmJ1cnN0UmF0ZSAqIDAuODUgKyBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlIC0gNzIpICogMS4zNTtcbiAgICBjb25zdCBmZWVkYmFja0RlY2F5ID0gdGhpcy5zdGF0ZS5ibG93b3V0VGltZXIgPiAwID8gMC4xNSA6IDAuNDI7XG4gICAgdGhpcy5zdGF0ZS5zdXBlcm5vdmFGZWVkYmFjayA9IHRoaXMuY2xhbXAoXG4gICAgICB0aGlzLnN0YXRlLnN1cGVybm92YUZlZWRiYWNrICsgKGZlZWRiYWNrRHJpdmUgLSB0aGlzLnN0YXRlLnN1cGVybm92YUZlZWRiYWNrKSAqIGZlZWRiYWNrRGVjYXkgKiBzaW1EdCxcbiAgICAgIDQsXG4gICAgICAxMDBcbiAgICApO1xuXG4gICAgLy8gU3RhcnMgYm9ybiBjb3VudGVyIChNODIgcmVhbC1zY2FsZSB+MTAgc29sYXIgbWFzc2VzL3lyIC0+IG1pbGxpb25zIHBlciBNeXIpXG4gICAgdGhpcy5zdGF0ZS5zdGFyc0Jvcm5NaWxsaW9ucyArPSAodGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlICogMC4wODUpICogc2ltRHQ7XG5cbiAgICAvLyA2LiBTdXBlcm5vdmEgQmxvd291dCAmIFF1ZW5jaGluZyB0cmlnZ2VyXG4gICAgaWYgKHRoaXMuc3RhdGUuYmxvd291dFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zdGF0ZS5ibG93b3V0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmJsb3dvdXRUaW1lciAtIHNpbUR0KTtcbiAgICAgIHRoaXMuc3RhdGUuc3RhYmlsaXR5ID0gdGhpcy5jbGFtcCh0aGlzLnN0YXRlLnN0YWJpbGl0eSAtIDQuOCAqIHNpbUR0LCAwLCAxMDApO1xuICAgICAgaWYgKHRoaXMuc3RhdGUuYmxvd291dFRpbWVyID09PSAwKSB7XG4gICAgICAgIC8vIEFmdGVyIGJsb3dvdXQgZmluaXNoZXMsIGdhbGF4eSBlbnRlcnMgYnJpZWYgcXVlbmNoaW5nIVxuICAgICAgICB0aGlzLnN0YXRlLnF1ZW5jaGVkVGltZXIgPSA1LjU7XG4gICAgICAgIHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPSBNYXRoLm1pbih0aGlzLnN0YXRlLmdhc1ByZXNzdXJlLCAyNik7XG4gICAgICAgIHRoaXMuc2V0QWxlcnQoJ1N1cGVyd2luZHMgZXhwZWxsZWQgY29yZSBnYXMgXHUyMDE0IFN0YXJiaXJ0aCBRdWVuY2hlZCEgR2VudGx5IHJlZmlsbCBnYXMgaW5mbG93LicsICd3YXJuJyk7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLnByb2xvZ3VlU3RlcCA+PSA0KSB7XG4gICAgICAgICAgdGhpcy51bmxvY2tBbmRTaG93Q29uY2VwdCgncXVlbmNoaW5nJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKFxuICAgICAgdGhpcy5zdGF0ZS5wcm9sb2d1ZVN0ZXAgPj0gNCAmJlxuICAgICAgKHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPj0gODcgfHwgdGhpcy5zdGF0ZS5zdXBlcm5vdmFGZWVkYmFjayA+PSA4OClcbiAgICApIHtcbiAgICAgIHRoaXMudHJpZ2dlclN1cGVybm92YUJsb3dvdXQoKTtcbiAgICB9XG5cbiAgICAvLyBFZHVjYXRpb25hbCB0cmlnZ2VycyBkdXJpbmcgbWFpbiBnYW1lXG4gICAgaWYgKHRoaXMuc3RhdGUucHJvbG9ndWVTdGVwID49IDQpIHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnN1cGVybm92YUZlZWRiYWNrID49IDU4ICYmICF0aGlzLnN0YXRlLnVubG9ja2VkQ29uY2VwdHMuaW5jbHVkZXMoJ3N1cGVybm92YV9mZWVkYmFjaycpKSB7XG4gICAgICAgIHRoaXMudW5sb2NrQW5kU2hvd0NvbmNlcHQoJ3N1cGVybm92YV9mZWVkYmFjaycpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnN0YXJidXJzdFJhdGUgPj0gNjYgJiYgIXRoaXMuc3RhdGUudW5sb2NrZWRDb25jZXB0cy5pbmNsdWRlcygnc3RhcmJ1cnN0JykpIHtcbiAgICAgICAgdGhpcy51bmxvY2tBbmRTaG93Q29uY2VwdCgnc3RhcmJ1cnN0Jyk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPj0gNzYgJiYgdGhpcy5sYXN0QWxlcnRDb29sZG93biA8PSAwKSB7XG4gICAgICAgIHRoaXMuc2V0QWxlcnQoJ0NyaW1zb24gQ29yZSBHbGFyZSEgR2FzIFByZXNzdXJlIHBlYWtpbmcgXHUyMDE0IHNpZnQgcm9ndWUgZ2FzIG9yIGxvd2VyIEluZmxvdyEnLCAnZGFuZ2VyJyk7XG4gICAgICAgIHRoaXMubGFzdEFsZXJ0Q29vbGRvd24gPSA0LjU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNy4gRWNvc3lzdGVtIFN0YWJpbGl0eSAmIFNjb3JlIGNhbGN1bGF0aW9uXG4gICAgY29uc3QgaGVhbHRoeVByZXNzdXJlID0gdGhpcy5zdGF0ZS5nYXNQcmVzc3VyZSA+PSAyOCAmJiB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlIDw9IDc2O1xuICAgIGNvbnN0IGhlYWx0aHlTdGFyYnVyc3QgPSB0aGlzLnN0YXRlLnN0YXJidXJzdFJhdGUgPj0gMjUgJiYgdGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlIDw9IDg0O1xuICAgIGNvbnN0IGhlYWx0aHlGZWVkYmFjayA9IHRoaXMuc3RhdGUuc3VwZXJub3ZhRmVlZGJhY2sgPD0gNzg7XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5wcm9sb2d1ZVN0ZXAgPCA0KSB7XG4gICAgICAvLyBHZW50bGUgc2FmZXR5IG5ldCBkdXJpbmcgZ3VpZGVkIHByb2xvZ3VlXG4gICAgICB0aGlzLnN0YXRlLnN0YWJpbGl0eSA9IE1hdGgubWF4KDg1LCB0aGlzLnN0YXRlLnN0YWJpbGl0eSk7XG4gICAgICB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlID0gTWF0aC5taW4oNzgsIHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUpO1xuICAgICAgdGhpcy51cGRhdGVQcm9sb2d1ZUNoZWNrcyhzaW1EdCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmIChoZWFsdGh5UHJlc3N1cmUgJiYgaGVhbHRoeVN0YXJidXJzdCAmJiBoZWFsdGh5RmVlZGJhY2sgJiYgdGhpcy5zdGF0ZS5ibG93b3V0VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnN0YXRlLnN0YWJpbGl0eSA9IHRoaXMuY2xhbXAodGhpcy5zdGF0ZS5zdGFiaWxpdHkgKyAyLjQgKiBzaW1EdCwgMCwgMTAwKTtcbiAgICAgICAgdGhpcy5hZGRTY29yZShNYXRoLnJvdW5kKCgxNCArIHRoaXMuc3RhdGUuc3RhcmJ1cnN0UmF0ZSAqIDAuMzUpICogc2ltRHQpKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGxldCBkcmFpbiA9IDA7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLmdhc1ByZXNzdXJlIDwgMTQpIGRyYWluICs9IDMuODtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPiA4MCkgZHJhaW4gKz0gNC4yO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlIDwgMTIpIGRyYWluICs9IDMuMjtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuc3VwZXJub3ZhRmVlZGJhY2sgPiA4MCkgZHJhaW4gKz0gMy41O1xuICAgICAgICB0aGlzLnN0YXRlLnN0YWJpbGl0eSA9IHRoaXMuY2xhbXAodGhpcy5zdGF0ZS5zdGFiaWxpdHkgLSBkcmFpbiAqIHNpbUR0LCAwLCAxMDApO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5zdGFyYnVyc3RSYXRlID49IDIwKSB7XG4gICAgICAgICAgdGhpcy5hZGRTY29yZShNYXRoLnJvdW5kKHRoaXMuc3RhdGUuc3RhcmJ1cnN0UmF0ZSAqIDAuMTIgKiBzaW1EdCkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gOC4gVXBkYXRlIGJ1cnN0cyAmIHJlYWwtd29ybGQgYXN0cm9ub215IHRlbGVtZXRyeVxuICAgIHRoaXMudXBkYXRlQnVyc3RzKHNpbUR0KTtcbiAgICB0aGlzLnN0YXRlLnRlbGVtZXRyeSA9IHRoaXMuY29tcHV0ZVRlbGVtZXRyeShcbiAgICAgIHRoaXMuc3RhdGUuc3BlY3RydW0sXG4gICAgICB0aGlzLnN0YXRlLnN0YXJidXJzdFJhdGUsXG4gICAgICB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlLFxuICAgICAgdGhpcy5zdGF0ZS5zdXBlcm5vdmFGZWVkYmFja1xuICAgICk7XG5cbiAgICAvLyA5LiBXaW4gLyBMb3NzIGNvbmRpdGlvbnNcbiAgICBpZiAoIXRoaXMuZW5kbGVzc01vZGUgJiYgdGhpcy5zdGF0ZS5teXIgPj0gdGhpcy5zdGF0ZS50YXJnZXRNeXIgJiYgdGhpcy5zdGF0ZS5wcm9sb2d1ZVN0ZXAgPj0gNCkge1xuICAgICAgdGhpcy5zdGF0ZS5teXIgPSB0aGlzLnN0YXRlLnRhcmdldE15cjtcbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5hZGRTY29yZShNYXRoLnJvdW5kKHRoaXMuc3RhdGUuc3RhYmlsaXR5ICogMjUpKTtcbiAgICAgIGlmICghdGhpcy5zdGF0ZS51bmxvY2tlZENvbmNlcHRzLmluY2x1ZGVzKCdlcXVpbGlicml1bScpKSB7XG4gICAgICAgIHRoaXMuc3RhdGUudW5sb2NrZWRDb25jZXB0cy5wdXNoKCdlcXVpbGlicml1bScpO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0KCd2aWN0b3J5Jyk7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRlLnN0YWJpbGl0eSA8PSAwKSB7XG4gICAgICB0aGlzLnN0YXRlLnN0YWJpbGl0eSA9IDA7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnN0YXRlLmVuZFJlYXNvbiA9XG4gICAgICAgIHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPCAyMFxuICAgICAgICAgID8gJ1RoZSBnYWxhY3RpYyBjb3JlIHJhbiBkcnkgYW5kIHN0YXIgZm9ybWF0aW9uIHdlbnQgcGVybWFuZW50bHkgZG9ybWFudC4nXG4gICAgICAgICAgOiAnVW5jaGVja2VkIHN1cGVybm92YSBibG93b3V0cyBzdHJpcHBlZCB0aGUgZ2FsYXh5IG9mIGl0cyBzdGFyLWZvcm1pbmcgZ2FzLic7XG4gICAgICB0aGlzLmVtaXQoJ2dhbWVvdmVyJywgdGhpcy5zdGF0ZS5lbmRSZWFzb24pO1xuICAgICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLnN0YXRlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQcm9sb2d1ZUNoZWNrcyhzaW1EdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUucHJvbG9ndWVTdGVwID09PSAwKSB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5nYXNQcmVzc3VyZSA+PSA0MCAmJiB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlIDw9IDY4KSB7XG4gICAgICAgIHRoaXMuc3RhdGUucHJvbG9ndWVQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMuc3RhdGUucHJvbG9ndWVQcm9ncmVzcyArIHNpbUR0ICogMC42NSk7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLnByb2xvZ3VlUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICAgIHRoaXMuYWR2YW5jZVByb2xvZ3VlU3RlcCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUaWRhbEVuY291bnRlcnMoc2ltRHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGlkYWxDeWNsZVRpbWVyICs9IHNpbUR0O1xuICAgIGlmICh0aGlzLnRpZGFsQWN0aXZlRHVyYXRpb24gPiAwKSB7XG4gICAgICB0aGlzLnRpZGFsQWN0aXZlRHVyYXRpb24gPSBNYXRoLm1heCgwLCB0aGlzLnRpZGFsQWN0aXZlRHVyYXRpb24gLSBzaW1EdCk7XG4gICAgICB0aGlzLnN0YXRlLnRpZGFsT3JiaXRQaGFzZSA9IE1hdGgubWluKDEsIHRoaXMuc3RhdGUudGlkYWxPcmJpdFBoYXNlICsgc2ltRHQgLyAxNik7XG4gICAgICAvLyBTbW9vdGggYmVsbCBjdXJ2ZSBpbnRlbnNpdHkgYWNyb3NzIHRoZSBmbHlieVxuICAgICAgdGhpcy5zdGF0ZS50aWRhbEludGVuc2l0eSA9IE1hdGguc2luKHRoaXMuc3RhdGUudGlkYWxPcmJpdFBoYXNlICogTWF0aC5QSSk7XG4gICAgICBpZiAodGhpcy50aWRhbEFjdGl2ZUR1cmF0aW9uID09PSAwKSB7XG4gICAgICAgIHRoaXMuc3RhdGUudGlkYWxJbnRlbnNpdHkgPSAwO1xuICAgICAgICB0aGlzLnRpZGFsQ29vbGRvd24gPSB0aGlzLnN0YXRlLmVyYSA9PT0gJ2VxdWlsaWJyaXVtJyA/IDExIDogMTU7XG4gICAgICAgIHRoaXMuc2V0QWxlcnQoJ004MSBpcyByZWNlZGluZyBcdTIwMTQgdGlkYWwgZ3Jhdml0eSBzdXJnZSBlYXNpbmcuJywgJ2luZm8nKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aWRhbENvb2xkb3duIC09IHNpbUR0O1xuICAgICAgaWYgKHRoaXMudGlkYWxDb29sZG93biA8PSAwKSB7XG4gICAgICAgIHRoaXMudGlkYWxBY3RpdmVEdXJhdGlvbiA9IDE2O1xuICAgICAgICB0aGlzLnN0YXRlLnRpZGFsT3JiaXRQaGFzZSA9IDA7XG4gICAgICAgIHRoaXMuc3RhdGUudGlkYWxJbnRlbnNpdHkgPSAwLjE7XG4gICAgICAgIHRoaXMuc2V0QWxlcnQoJ1RpZGFsIEdyYXZpdHkgU3VyZ2UhIENvbXBhbmlvbiBnYWxheHkgTTgxIGlzIGdyYXppbmcgY2xvc2UhJywgJ3dhcm4nKTtcbiAgICAgICAgdGhpcy5lbWl0KCd0aWRhbFN0YXJ0Jyk7XG4gICAgICAgIHRoaXMudW5sb2NrQW5kU2hvd0NvbmNlcHQoJ3RpZGFsX2dyYXZpdHknKTtcbiAgICAgICAgLy8gU3Bhd24gYSB3YXZlIG9mIGRlbnNlIHJvZ3VlIGdhcyBwb2NrZXRzXG4gICAgICAgIHRoaXMuc3Bhd25HYXNQb2NrZXQoLTAuNDUsIDAuMDYsIHRydWUsIDY1KTtcbiAgICAgICAgdGhpcy5zcGF3bkdhc1BvY2tldCgwLjQyLCAtMC4wNSwgdHJ1ZSwgNjgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlNYWduZXRpY1NpZnRlcihzaW1EdDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gU2lmdGluZyBkaXJlY3RseSBjb29scyBuZWFyYnkgZ2FzIHByZXNzdXJlXG4gICAgY29uc3QgYmFzZURyYWluID0gMTMuNSAqIHNpbUR0O1xuICAgIHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPSBNYXRoLm1heCg0LCB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlIC0gYmFzZURyYWluKTtcbiAgICB0aGlzLnN0YXRlLnNpZnRlZEdhc1RvdGFsICs9IGJhc2VEcmFpbjtcblxuICAgIGxldCBkcmFpbmVkUG9ja2V0ID0gZmFsc2U7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3RhdGUuZ2FzUG9ja2V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3RhdGUuZ2FzUG9ja2V0c1tpXTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHAuZGlza1ggLSB0aGlzLnN0YXRlLnNpZnRlckRpc2tYLCBwLmRpc2tZIC0gdGhpcy5zdGF0ZS5zaWZ0ZXJEaXNrWSk7XG4gICAgICBpZiAoZGlzdCA8IDAuMzQpIHtcbiAgICAgICAgY29uc3QgcHVsbCA9IDU4ICogc2ltRHQ7XG4gICAgICAgIHAuYW1vdW50IC09IHB1bGw7XG4gICAgICAgIHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPSBNYXRoLm1heCg0LCB0aGlzLnN0YXRlLmdhc1ByZXNzdXJlIC0gcHVsbCAqIDAuMTQpO1xuICAgICAgICB0aGlzLnN0YXRlLnNpZnRlZEdhc1RvdGFsICs9IHB1bGwgKiAwLjQ7XG4gICAgICAgIGRyYWluZWRQb2NrZXQgPSB0cnVlO1xuICAgICAgICB0aGlzLmVtaXQoJ3NpZnRlZCcsIHAuZGlza1gsIHAuZGlza1ksIHB1bGwpO1xuICAgICAgICBpZiAocC5hbW91bnQgPD0gNCkge1xuICAgICAgICAgIHRoaXMuc3RhdGUuZ2FzUG9ja2V0cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgdGhpcy5hZGRTY29yZSg0NSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIWRyYWluZWRQb2NrZXQpIHtcbiAgICAgIHRoaXMuZW1pdCgnc2lmdGVkJywgdGhpcy5zdGF0ZS5zaWZ0ZXJEaXNrWCwgdGhpcy5zdGF0ZS5zaWZ0ZXJEaXNrWSwgYmFzZURyYWluKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5wcm9sb2d1ZVN0ZXAgPT09IDIpIHtcbiAgICAgIHRoaXMuc3RhdGUucHJvbG9ndWVQcm9ncmVzcyA9IE1hdGgubWluKFxuICAgICAgICAxLFxuICAgICAgICB0aGlzLnN0YXRlLnByb2xvZ3VlUHJvZ3Jlc3MgKyBzaW1EdCAqIChkcmFpbmVkUG9ja2V0ID8gMC42NSA6IDAuMzUpXG4gICAgICApO1xuICAgICAgaWYgKHRoaXMuc3RhdGUucHJvbG9ndWVQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZVByb2xvZ3VlU3RlcCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlR2FzUG9ja2V0cyhzaW1EdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wb2NrZXRTcGF3blRpbWVyIC09IHNpbUR0O1xuICAgIGNvbnN0IG1heFBvY2tldHMgPSB0aGlzLnN0YXRlLnRpZGFsSW50ZW5zaXR5ID4gMC4yNSA/IDcgOiA1O1xuICAgIGlmICh0aGlzLnBvY2tldFNwYXduVGltZXIgPD0gMCAmJiB0aGlzLnN0YXRlLmdhc1BvY2tldHMubGVuZ3RoIDwgbWF4UG9ja2V0cykge1xuICAgICAgY29uc3QgaXNSb2d1ZSA9XG4gICAgICAgIHRoaXMuc3RhdGUucHJvbG9ndWVTdGVwID49IDIgJiZcbiAgICAgICAgKHRoaXMuc3RhdGUuZ2FzUHJlc3N1cmUgPiA2MCB8fCB0aGlzLnN0YXRlLnRpZGFsSW50ZW5zaXR5ID4gMC4zIHx8IE1hdGgucmFuZG9tKCkgPCAwLjM1KTtcbiAgICAgIGNvbnN0IGRpc2tYID0gKE1hdGgucmFuZG9tKCkgKiAxLjQ0IC0gMC43Mik7XG4gICAgICBjb25zdCBkaXNrWSA9IChNYXRoLnJhbmRvbSgpICogMC4yMiAtIDAuMTEpO1xuICAgICAgdGhpcy5zcGF3bkdhc1BvY2tldChkaXNrWCwgZGlza1ksIGlzUm9ndWUsIGlzUm9ndWUgPyA1OCArIE1hdGgucmFuZG9tKCkgKiAyMiA6IDM0ICsgTWF0aC5yYW5kb20oKSAqIDIwKTtcbiAgICAgIHRoaXMucG9ja2V0U3Bhd25UaW1lciA9IHRoaXMuc3RhdGUudGlkYWxJbnRlbnNpdHkgPiAwLjI1ID8gMi40IDogNC4yO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnN0YXRlLmdhc1BvY2tldHMpIHtcbiAgICAgIHAucGhhc2UgKz0gc2ltRHQgKiAyLjQ7XG4gICAgICAvLyBHZW50bGUgaW53YXJkIGdyYXZpdGF0aW9uYWwgZHJpZnQgdG93YXJkIHRoZSBjb3JlXG4gICAgICBwLmRpc2tYICo9IDEgLSAwLjA0ICogc2ltRHQ7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5nYXNJbmZsb3cgPiA1NSkge1xuICAgICAgICBwLmFtb3VudCA9IE1hdGgubWluKHAubWF4QW1vdW50LCBwLmFtb3VudCArIDMuMiAqIHNpbUR0KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduR2FzUG9ja2V0KGRpc2tYOiBudW1iZXIsIGRpc2tZOiBudW1iZXIsIHJvZ3VlOiBib29sZWFuLCBhbW91bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuZ2FzUG9ja2V0cy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRQb2NrZXRJZCsrLFxuICAgICAgZGlza1gsXG4gICAgICBkaXNrWSxcbiAgICAgIGFtb3VudCxcbiAgICAgIG1heEFtb3VudDogTWF0aC5tYXgoYW1vdW50LCByb2d1ZSA/IDg1IDogNjApLFxuICAgICAgcm9ndWUsXG4gICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyU3VwZXJub3ZhQmxvd291dCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmJsb3dvdXRUaW1lciA9IDQuNjtcbiAgICB0aGlzLnN0YXRlLmJsb3dvdXRDb3VudCArPSAxO1xuICAgIHRoaXMuc3RhdGUuc3VwZXJub3ZhRmVlZGJhY2sgPSA5ODtcbiAgICB0aGlzLnN0YXRlLnN0YXJidXJzdFJhdGUgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhdGUuc3RhcmJ1cnN0UmF0ZSArIDIyKTtcbiAgICAvLyBTcGF3biAyIHJ1bmF3YXkgc3RhcmJpcnRoIGJ1cnN0cyBpbiB0aGUgY29yZVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICBjb25zdCBidXJzdDogTnVyc2VyeUJ1cnN0ID0ge1xuICAgICAgICBpZDogdGhpcy5uZXh0QnVyc3RJZCsrLFxuICAgICAgICBkaXNrWDogKGkgPT09IDAgPyAtMC4xNCA6IDAuMTQpICsgKE1hdGgucmFuZG9tKCkgKiAwLjEgLSAwLjA1KSxcbiAgICAgICAgZGlza1k6IE1hdGgucmFuZG9tKCkgKiAwLjA4IC0gMC4wNCxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBkdXJhdGlvbjogMi4wLFxuICAgICAgICBpbnRlbnNpdHk6IDEuNSxcbiAgICAgIH07XG4gICAgICB0aGlzLnN0YXRlLm51cnNlcnlCdXJzdHMucHVzaChidXJzdCk7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXJiaXJ0aCcsIGJ1cnN0KTtcbiAgICB9XG4gICAgdGhpcy5zZXRBbGVydCgnU1VQRVJOT1ZBIEJMT1dPVVQhIENyaW1zb24gYmlwb2xhciBzdXBlcndpbmRzIGVydXB0aW5nIGZyb20gdGhlIGNvcmUhJywgJ2RhbmdlcicpO1xuICAgIHRoaXMuZW1pdCgnYmxvd291dCcpO1xuICAgIHRoaXMudW5sb2NrQW5kU2hvd0NvbmNlcHQoJ2JpcG9sYXJfc3VwZXJ3aW5kJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUJ1cnN0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3RhdGUubnVyc2VyeUJ1cnN0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuc3RhdGUubnVyc2VyeUJ1cnN0c1tpXTtcbiAgICAgIGIuYWdlICs9IGR0O1xuICAgICAgaWYgKGIuYWdlID49IGIuZHVyYXRpb24pIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5udXJzZXJ5QnVyc3RzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVUZWxlbWV0cnkoXG4gICAgc3BlY3RydW06IFNwZWN0cnVtTW9kZSxcbiAgICBzdGFyYnVyc3RSYXRlOiBudW1iZXIsXG4gICAgZ2FzUHJlc3N1cmU6IG51bWJlcixcbiAgICBmZWVkYmFjazogbnVtYmVyXG4gICk6IFRlbGVtZXRyeURhdGEge1xuICAgIGNvbnN0IHNmciA9ICsoMC42ICsgKHN0YXJidXJzdFJhdGUgLyAxMDApICogMTEuNCkudG9GaXhlZCgxKTsgLy8gdXAgdG8gMTIuMCBNXHUyNjA5L3lyIChNODIgcmVhbC1zY2FsZSEpXG4gICAgY29uc3QgdGVtcCA9ICsoMS4yICsgKGZlZWRiYWNrIC8gMTAwKSAqIDguNiArIChnYXNQcmVzc3VyZSA+IDc1ID8gMi40IDogMCkpLnRvRml4ZWQoMSk7XG4gICAgY29uc3Qgd2luZCA9IE1hdGgucm91bmQoMjgwICsgKGZlZWRiYWNrIC8gMTAwKSAqIDEzNTApO1xuICAgIGNvbnN0IGdhc1Jlc2VydmUgPSArKDAuNCArIChnYXNQcmVzc3VyZSAvIDEwMCkgKiAyLjgpLnRvRml4ZWQoMik7XG5cbiAgICBpZiAoc3BlY3RydW0gPT09ICdpbmZyYXJlZCcpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGJhbmRwYXNzTGFiZWw6ICdNSUQtSU5GUkFSRUQgXHUwMEI3IERVU1QgJiBIXHUyMDgyIEdBUycsXG4gICAgICAgIHdhdmVsZW5ndGg6ICczLjYgXHUyMDEzIDI0IFx1MDNCQ20nLFxuICAgICAgICBvYnNlcnZhdG9yeVJlZjogJ0pXU1QgLyBTcGl0emVyIE1vZGUnLFxuICAgICAgICBzZnJTb2xhck1hc3NQZXJZcjogc2ZyLFxuICAgICAgICBjb3JlVGVtcE1LOiB0ZW1wLFxuICAgICAgICB3aW5kVmVsb2NpdHlLbVM6IHdpbmQsXG4gICAgICAgIGdhc1Jlc2VydmVCaWxsaW9uTTogZ2FzUmVzZXJ2ZSxcbiAgICAgIH07XG4gICAgfVxuICAgIGlmIChzcGVjdHJ1bSA9PT0gJ3hyYXknKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBiYW5kcGFzc0xhYmVsOiAnWC1SQVkgJiBILVx1MDNCMSBcdTAwQjcgU1VQRVJXSU5EIFBMQVNNQScsXG4gICAgICAgIHdhdmVsZW5ndGg6ICcwLjUgXHUyMDEzIDcga2VWIC8gNjU2IG5tJyxcbiAgICAgICAgb2JzZXJ2YXRvcnlSZWY6ICdDaGFuZHJhIC8gSC1cdTAzQjEgTW9kZScsXG4gICAgICAgIHNmclNvbGFyTWFzc1BlcllyOiBzZnIsXG4gICAgICAgIGNvcmVUZW1wTUs6IHRlbXAsXG4gICAgICAgIHdpbmRWZWxvY2l0eUttUzogd2luZCxcbiAgICAgICAgZ2FzUmVzZXJ2ZUJpbGxpb25NOiBnYXNSZXNlcnZlLFxuICAgICAgfTtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIGJhbmRwYXNzTGFiZWw6ICdWSVNJQkxFIE9QVElDQUwgXHUwMEI3IFNUQVJMSUdIVCAmIEgtXHUwM0IxJyxcbiAgICAgIHdhdmVsZW5ndGg6ICc0MDAgXHUyMDEzIDcwMCBubScsXG4gICAgICBvYnNlcnZhdG9yeVJlZjogJ0h1YmJsZSBPcHRpY2FsIE1vZGUnLFxuICAgICAgc2ZyU29sYXJNYXNzUGVyWXI6IHNmcixcbiAgICAgIGNvcmVUZW1wTUs6IHRlbXAsXG4gICAgICB3aW5kVmVsb2NpdHlLbVM6IHdpbmQsXG4gICAgICBnYXNSZXNlcnZlQmlsbGlvbk06IGdhc1Jlc2VydmUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0QWxlcnQobWVzc2FnZTogc3RyaW5nLCBsZXZlbDogJ2luZm8nIHwgJ3dhcm4nIHwgJ2RhbmdlcicpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmFsZXJ0TWVzc2FnZSA9IG1lc3NhZ2U7XG4gICAgdGhpcy5zdGF0ZS5hbGVydExldmVsID0gbGV2ZWw7XG4gICAgdGhpcy5lbWl0KCdhbGVydCcsIG1lc3NhZ2UsIGxldmVsKTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkU2NvcmUocG9pbnRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAocG9pbnRzIDw9IDApIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLnNjb3JlICs9IHBvaW50cztcbiAgICBpZiAodGhpcy5zdGF0ZS5zY29yZSA+IHRoaXMuc3RhdGUuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZSA9IHRoaXMuc3RhdGUuc2NvcmU7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGFtcCh2OiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBHYWxheHlTaW11bGF0aW9uIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBDb3NtaWNBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IE51cnNlcnlCdXJzdCwgU3BlY3RydW1Nb2RlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgV2luZFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGRpcjogMSB8IC0xOyAvLyAtMSA9IG5vcnRoIHBsdW1lLCArMSA9IHNvdXRoIHBsdW1lXG4gIGh1ZVR5cGU6ICdjcmltc29uJyB8ICdtYWdlbnRhJyB8ICdjeWFuJztcbn1cblxuaW50ZXJmYWNlIERpc2tTdGFyIHtcbiAgZGlza1g6IG51bWJlcjtcbiAgZGlza1k6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICB0d2lua2xlUGhhc2U6IG51bWJlcjtcbiAgdHdpbmtsZVNwZWVkOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTaWZ0UGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbGF4eVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBHYWxheHlTaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvITogQ29zbWljQXVkaW87XG5cbiAgLy8gVmlzdWFsIGxheWVyc1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcGFzc2luZ0dhbGF4eSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB0aWRhbFN0cmVhbUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBwbHVtZVRvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwbHVtZUJvdHRvbSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb3JlR2xhcmVPdXRlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb3JlR2xhcmVJbm5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBnYWxheHlEaXNrITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNpZnRlclJpbmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgLy8gRHluYW1pYyBzcHJpdGUgcG9vbHNcbiAgcHJpdmF0ZSBidXJzdFNwcml0ZXMgPSBuZXcgTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPigpO1xuICBwcml2YXRlIHdpbmRQYXJ0aWNsZXM6IFdpbmRQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgZGlza1N0YXJzOiBEaXNrU3RhcltdID0gW107XG4gIHByaXZhdGUgc2lmdFBhcnRpY2xlczogU2lmdFBhcnRpY2xlW10gPSBbXTtcblxuICAvLyBMYXlvdXQgbWV0cmljc1xuICBwcml2YXRlIGN4ID0gNjQwO1xuICBwcml2YXRlIGN5ID0gMzYwO1xuICBwcml2YXRlIGRpc2tIYWxmVyA9IDM2MDtcbiAgcHJpdmF0ZSBkaXNrSGFsZkggPSA3MjtcbiAgcHJpdmF0ZSBwb2ludGVyRG93biA9IGZhbHNlO1xuICBwcml2YXRlIHBvaW50ZXJTdGFydFggPSAwO1xuICBwcml2YXRlIHBvaW50ZXJTdGFydFkgPSAwO1xuICBwcml2YXRlIHBvaW50ZXJNb3ZlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuICBwcml2YXRlIHNoYWtlSW50ZW5zaXR5ID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICAvLyBCb3VuZCBldmVudCBsaXN0ZW5lcnMgZm9yIGNsZWFuIHRlYXJkb3duXG4gIHByaXZhdGUgb25SZXNpemVCb3VuZD86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TdGFyYmlydGhCb3VuZD86IChidXJzdDogTnVyc2VyeUJ1cnN0KSA9PiB2b2lkO1xuICBwcml2YXRlIG9uQmxvd291dEJvdW5kPzogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblRpZGFsU3RhcnRCb3VuZD86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TaWZ0ZWRCb3VuZD86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyLCBhbXQ6IG51bWJlcikgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihzaW06IEdhbGF4eVNpbXVsYXRpb24sIGF1ZGlvOiBDb3NtaWNBdWRpbykge1xuICAgIHN1cGVyKHsga2V5OiAnR2FsYXh5U2NlbmUnIH0pO1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgfVxuXG4gIHB1YmxpYyBpbml0KGRhdGE/OiB7IHNpbT86IEdhbGF4eVNpbXVsYXRpb247IGF1ZGlvPzogQ29zbWljQXVkaW8gfSk6IHZvaWQge1xuICAgIGlmIChkYXRhPy5zaW0pIHRoaXMuc2ltID0gZGF0YS5zaW07XG4gICAgaWYgKGRhdGE/LmF1ZGlvKSB0aGlzLmF1ZGlvID0gZGF0YS5hdWRpbztcbiAgICB0aGlzLnBvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgdGhpcy5wb2ludGVyU3RhcnRYID0gMDtcbiAgICB0aGlzLnBvaW50ZXJTdGFydFkgPSAwO1xuICAgIHRoaXMucG9pbnRlck1vdmVkID0gZmFsc2U7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMDtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gMDtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMud2luZFBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuc2lmdFBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuYnVyc3RTcHJpdGVzLmNsZWFyKCk7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2RlZXBfc3BhY2VfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2RlZXBfc3BhY2VfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnYWxheHlfZGlzaycsICdhc3NldHMvc3ByaXRlcy9nYWxheHlfZGlzay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Bhc3NpbmdfZ2FsYXh5JywgJ2Fzc2V0cy9zcHJpdGVzL3Bhc3NpbmdfZ2FsYXh5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2lmdGVyX2Ryb25lJywgJ2Fzc2V0cy9zcHJpdGVzL3NpZnRlcl9kcm9uZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ251cnNlcnlfY2x1c3RlcicsICdhc3NldHMvc3ByaXRlcy9udXJzZXJ5X2NsdXN0ZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdXBlcndpbmRfcGx1bWUnLCAnYXNzZXRzL3Nwcml0ZXMvc3VwZXJ3aW5kX3BsdW1lLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVuc3VyZVJhZGlhbEdsb3dUZXh0dXJlKCk7XG5cbiAgICAvLyAxLiBEZWVwIHNwYWNlIGJhY2tkcm9wXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2RlZXBfc3BhY2VfYmcnKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIFRpZGFsIHN0cmVhbSBncmFwaGljcyAmIGNvbXBhbmlvbiBnYWxheHkgTTgxXG4gICAgdGhpcy50aWRhbFN0cmVhbUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5wYXNzaW5nR2FsYXh5ID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAncGFzc2luZ19nYWxheHknKVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMylcbiAgICAgIC5zZXRBbHBoYSgwLjApO1xuXG4gICAgLy8gMy4gU3dlZXBpbmcgY3JpbXNvbiBiaXBvbGFyIHN1cGVyd2luZCBwbHVtZXMgKG5vcnRoICYgc291dGgpXG4gICAgdGhpcy5wbHVtZVRvcCA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3N1cGVyd2luZF9wbHVtZScpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC45NClcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldERlcHRoKDQpXG4gICAgICAuc2V0QWxwaGEoMC4yKTtcblxuICAgIHRoaXMucGx1bWVCb3R0b20gPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdzdXBlcndpbmRfcGx1bWUnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuMDYpXG4gICAgICAuc2V0RmxpcFkodHJ1ZSlcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldERlcHRoKDQpXG4gICAgICAuc2V0QWxwaGEoMC4yKTtcblxuICAgIC8vIDQuIEdsb3dpbmcgY29yZSBnbGFyZSAoc2hpZnRzIHRvIGludGVuc2UgY3JpbXNvbiB3aGVuIGdhcyBwcmVzc3VyZSBwZWFrcyEpXG4gICAgdGhpcy5jb3JlR2xhcmVPdXRlciA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3JhZGlhbF9nbG93JylcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0RGVwdGgoNSlcbiAgICAgIC5zZXRBbHBoYSgwLjQ1KTtcblxuICAgIHRoaXMuY29yZUdsYXJlSW5uZXIgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdyYWRpYWxfZ2xvdycpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldERlcHRoKDcpXG4gICAgICAuc2V0QWxwaGEoMC41NSk7XG5cbiAgICAvLyA1LiBFZGdlLW9uIE04MiBHYWxhY3RpYyBEaXNrIChvcmlnaW4gWT0wLjcxNSBhbGlnbnMgdGhlIGx1bWlub3VzIGVxdWF0b3JpYWwgcGxhbmUgb24gY3kpXG4gICAgdGhpcy5nYWxheHlEaXNrID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2dhbGF4eV9kaXNrJykuc2V0T3JpZ2luKDAuNSwgMC43MTUpLnNldERlcHRoKDYpO1xuXG4gICAgLy8gNi4gRHluYW1pYyBwYXJ0aWNsZXMsIGdhcyBwb2NrZXRzLCBzdGFyIGNsdXN0ZXJzLCBhbmQgbWFnbmV0aWMgc2lmdGVyIGJlYW1zXG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOSk7XG5cbiAgICAvLyA3LiBNYWduZXRpYyBTaWZ0ZXIgY29udGFpbm1lbnQgcmluZ1xuICAgIHRoaXMuc2lmdGVyUmluZyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3NpZnRlcl9kcm9uZScpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMilcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKVxuICAgICAgLnNldEFscGhhKDAuOTUpO1xuXG4gICAgLy8gU2VlZCBhbWJpZW50IHR3aW5rbGluZyBzdGFycyBpbnNpZGUgdGhlIGVkZ2Utb24gZGlza1xuICAgIHRoaXMuZGlza1N0YXJzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NTsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMS44NTtcbiAgICAgIGNvbnN0IHNwcmVhZCA9ICgxIC0gTWF0aC5taW4oMSwgTWF0aC5hYnModSkpKSAqIDAuNDUgKyAwLjA4O1xuICAgICAgdGhpcy5kaXNrU3RhcnMucHVzaCh7XG4gICAgICAgIGRpc2tYOiB1LFxuICAgICAgICBkaXNrWTogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMiAqIHNwcmVhZCxcbiAgICAgICAgc2l6ZTogMS4xICsgTWF0aC5yYW5kb20oKSAqIDIuMSxcbiAgICAgICAgdHdpbmtsZVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHR3aW5rbGVTcGVlZDogMS44ICsgTWF0aC5yYW5kb20oKSAqIDIuOCxcbiAgICAgICAgY29sb3I6IE1hdGgucmFuZG9tKCkgPCAwLjY1ID8gMHhiYWU2ZmQgOiAweGZmZmJlYixcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFNlZWQgaW5pdGlhbCBiaXBvbGFyIHdpbmQgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0NTsgaSsrKSB7XG4gICAgICB0aGlzLnNwYXduV2luZFBhcnRpY2xlKHRydWUpO1xuICAgIH1cblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9ICgpID0+IHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgLy8gUG9pbnRlciAvIFRvdWNoIGludGVyYWN0aW9uIGRpcmVjdGx5IG9uIHRoZSBnYWxheHkgY2FudmFzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNpbS5zdGF0ZS5wYXVzZWQgfHwgdGhpcy5zaW0uc3RhdGUuYWN0aXZlQ29uY2VwdCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5wb2ludGVyRG93biA9IHRydWU7XG4gICAgICB0aGlzLnBvaW50ZXJTdGFydFggPSBwb2ludGVyLng7XG4gICAgICB0aGlzLnBvaW50ZXJTdGFydFkgPSBwb2ludGVyLnk7XG4gICAgICB0aGlzLnBvaW50ZXJNb3ZlZCA9IGZhbHNlO1xuICAgICAgY29uc3QgeyBkaXNrWCwgZGlza1kgfSA9IHRoaXMuc2NyZWVuVG9EaXNrKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMuc2ltLnNldFNpZnRlcih0cnVlLCBkaXNrWCwgZGlza1kpO1xuICAgICAgdGhpcy5zaWZ0ZXJSaW5nLnNldFBvc2l0aW9uKHBvaW50ZXIueCwgcG9pbnRlci55KS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5wb2ludGVyRG93bikgcmV0dXJuO1xuICAgICAgaWYgKE1hdGguaHlwb3QocG9pbnRlci54IC0gdGhpcy5wb2ludGVyU3RhcnRYLCBwb2ludGVyLnkgLSB0aGlzLnBvaW50ZXJTdGFydFkpID4gMTIpIHtcbiAgICAgICAgdGhpcy5wb2ludGVyTW92ZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgeyBkaXNrWCwgZGlza1kgfSA9IHRoaXMuc2NyZWVuVG9EaXNrKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMuc2ltLnNldFNpZnRlcih0cnVlLCBkaXNrWCwgZGlza1kpO1xuICAgICAgdGhpcy5zaWZ0ZXJSaW5nLnNldFBvc2l0aW9uKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLnBvaW50ZXJEb3duKSByZXR1cm47XG4gICAgICBjb25zdCB3YXNDbGljayA9ICF0aGlzLnBvaW50ZXJNb3ZlZDtcbiAgICAgIHRoaXMucG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICAgIHRoaXMuc2ltLnNldFNpZnRlcihmYWxzZSk7XG4gICAgICB0aGlzLnNpZnRlclJpbmcuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIC8vIFF1aWNrIHRhcC9jbGljayBkaXJlY3RseSBvbiBhIGdhcyBwb2NrZXQgdHJpZ2dlcnMgYSBTdGVsbGFyIE51cnNlcnkgdGhlcmUhXG4gICAgICBpZiAod2FzQ2xpY2sgJiYgdGhpcy5zaW0uc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuc2ltLnN0YXRlLmFjdGl2ZUNvbmNlcHQpIHtcbiAgICAgICAgY29uc3QgeyBkaXNrWCwgZGlza1kgfSA9IHRoaXMuc2NyZWVuVG9EaXNrKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgICAgaWYgKE1hdGguYWJzKGRpc2tYKSA8IDEuMCAmJiBNYXRoLmFicyhkaXNrWSkgPCAwLjc1KSB7XG4gICAgICAgICAgY29uc3QgbmVhclBvY2tldCA9IHRoaXMuc2ltLnN0YXRlLmdhc1BvY2tldHMuc29tZShcbiAgICAgICAgICAgIChwKSA9PiBNYXRoLmh5cG90KHAuZGlza1ggLSBkaXNrWCwgcC5kaXNrWSAtIGRpc2tZKSA8IDAuMjhcbiAgICAgICAgICApO1xuICAgICAgICAgIGlmIChuZWFyUG9ja2V0KSB7XG4gICAgICAgICAgICB0aGlzLnNpbS50cmlnZ2VyTnVyc2VyeShkaXNrWCwgZGlza1kpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gU3Vic2NyaWJlIHRvIHNpbXVsYXRpb24gZXZlbnRzXG4gICAgdGhpcy5vblN0YXJiaXJ0aEJvdW5kID0gKGJ1cnN0OiBOdXJzZXJ5QnVyc3QpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlTdGFyYmlydGgoKTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZGlza1RvU2NyZWVuKGJ1cnN0LmRpc2tYLCBidXJzdC5kaXNrWSk7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShwb3MueCwgcG9zLnksICdudXJzZXJ5X2NsdXN0ZXInKVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAgIC5zZXREZXB0aCgxMClcbiAgICAgICAgLnNldFNjYWxlKDAuMTIpO1xuICAgICAgdGhpcy5idXJzdFNwcml0ZXMuc2V0KGJ1cnN0LmlkLCBzcCk7XG4gICAgfTtcblxuICAgIHRoaXMub25CbG93b3V0Qm91bmQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5U3VwZXJub3ZhKCk7XG4gICAgICB0aGlzLnNoYWtlVGltZXIgPSAxLjY7XG4gICAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gOTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDA7IGkrKykge1xuICAgICAgICB0aGlzLnNwYXduV2luZFBhcnRpY2xlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5vblRpZGFsU3RhcnRCb3VuZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlUaWRhbCgpO1xuICAgIH07XG5cbiAgICB0aGlzLm9uU2lmdGVkQm91bmQgPSAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4ge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVNpZnQoKTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZGlza1RvU2NyZWVuKGR4LCBkeSk7XG4gICAgICBpZiAodGhpcy5zaWZ0UGFydGljbGVzLmxlbmd0aCA8IDkwKSB7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihwb3MueSAtIHRoaXMuY3ksIHBvcy54IC0gdGhpcy5jeCkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxLjQ7XG4gICAgICAgIGNvbnN0IHNwZWVkID0gNzUgKyBNYXRoLnJhbmRvbSgpICogMTEwO1xuICAgICAgICB0aGlzLnNpZnRQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogcG9zLnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyMCxcbiAgICAgICAgICB5OiBwb3MueSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0LFxuICAgICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgICAgc2l6ZTogMi4yICsgTWF0aC5yYW5kb20oKSAqIDIuNixcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIHRoaXMuc2ltLm9uKCdzdGFyYmlydGgnLCB0aGlzLm9uU3RhcmJpcnRoQm91bmQpO1xuICAgIHRoaXMuc2ltLm9uKCdibG93b3V0JywgdGhpcy5vbkJsb3dvdXRCb3VuZCk7XG4gICAgdGhpcy5zaW0ub24oJ3RpZGFsU3RhcnQnLCB0aGlzLm9uVGlkYWxTdGFydEJvdW5kKTtcbiAgICB0aGlzLnNpbS5vbignc2lmdGVkJywgdGhpcy5vblNpZnRlZEJvdW5kKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vblN0YXJiaXJ0aEJvdW5kKSB0aGlzLnNpbS5vZmYoJ3N0YXJiaXJ0aCcsIHRoaXMub25TdGFyYmlydGhCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vbkJsb3dvdXRCb3VuZCkgdGhpcy5zaW0ub2ZmKCdibG93b3V0JywgdGhpcy5vbkJsb3dvdXRCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vblRpZGFsU3RhcnRCb3VuZCkgdGhpcy5zaW0ub2ZmKCd0aWRhbFN0YXJ0JywgdGhpcy5vblRpZGFsU3RhcnRCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vblNpZnRlZEJvdW5kKSB0aGlzLnNpbS5vZmYoJ3NpZnRlZCcsIHRoaXMub25TaWZ0ZWRCb3VuZCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZVJhZGlhbEdsb3dUZXh0dXJlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cygncmFkaWFsX2dsb3cnKSkgcmV0dXJuO1xuICAgIGNvbnN0IHNpemUgPSAyNTY7XG4gICAgY29uc3QgY2FudmFzVGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ3JhZGlhbF9nbG93Jywgc2l6ZSwgc2l6ZSk7XG4gICAgaWYgKCFjYW52YXNUZXgpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSBjYW52YXNUZXguZ2V0Q29udGV4dCgpO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoc2l6ZSAvIDIsIHNpemUgLyAyLCAwLCBzaXplIC8gMiwgc2l6ZSAvIDIsIHNpemUgLyAyKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjAsICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDEuMCknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjI1LCAncmdiYSgyNTUsIDIzNSwgMjQwLCAwLjcyKScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICdyZ2JhKDI1NSwgMTQwLCAxNzAsIDAuMjYpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMS4wLCAncmdiYSgyNTUsIDYwLCAxMDAsIDAuMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgc2l6ZSwgc2l6ZSk7XG4gICAgY2FudmFzVGV4LnJlZnJlc2goKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdztcblxuICAgIHRoaXMuY3ggPSB3ICogMC41O1xuICAgIC8vIFNsaWdodCB1cHdhcmQgb2Zmc2V0IG9uIGRlc2t0b3AvbGFuZHNjYXBlIHNvIGJvdHRvbSBvYnNlcnZhdG9yeSBkZWNrIGhhcyBnZW5lcm91cyByb29tXG4gICAgdGhpcy5jeSA9IGlzUG9ydHJhaXQgPyBoICogMC40NCA6IGggKiAwLjQ5O1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBzZWFtbGVzc2x5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCkgKiAxLjA0O1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIFNjYWxlIGVkZ2Utb24gZ2FsYXh5IGRpc2sgcHJvcG9ydGlvbmFsbHkgdG8gdmlld3BvcnQgd2lkdGggJiBoZWlnaHRcbiAgICBjb25zdCBtYXhEaXNrVyA9IGlzUG9ydHJhaXQgPyB3ICogMC45NCA6IE1hdGgubWluKHcgKiAwLjcyLCBoICogMS4yNSk7XG4gICAgY29uc3QgZGlza1NjYWxlID0gTWF0aC5tYXgoMC4zNiwgbWF4RGlza1cgLyA3NjYpO1xuICAgIHRoaXMuZ2FsYXh5RGlzay5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KS5zZXRTY2FsZShkaXNrU2NhbGUpO1xuICAgIHRoaXMuZGlza0hhbGZXID0gMzY1ICogZGlza1NjYWxlO1xuICAgIHRoaXMuZGlza0hhbGZIID0gNjIgKiBkaXNrU2NhbGU7XG5cbiAgICAvLyBQb3NpdGlvbiBiaXBvbGFyIHN1cGVyd2luZCBwbHVtZXMgYW5jaG9yZWQgdG8gdGhlIGdhbGFjdGljIGNvcmVcbiAgICBjb25zdCBwbHVtZUJhc2VTY2FsZSA9IGRpc2tTY2FsZSAqIDAuODU7XG4gICAgdGhpcy5wbHVtZVRvcC5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5IC0gNiAqIGRpc2tTY2FsZSkuc2V0U2NhbGUocGx1bWVCYXNlU2NhbGUpO1xuICAgIHRoaXMucGx1bWVCb3R0b20uc2V0UG9zaXRpb24odGhpcy5jeCwgdGhpcy5jeSArIDYgKiBkaXNrU2NhbGUpLnNldFNjYWxlKHBsdW1lQmFzZVNjYWxlKTtcblxuICAgIC8vIFBvc2l0aW9uIGNvcmUgZ2xhcmVzXG4gICAgdGhpcy5jb3JlR2xhcmVPdXRlci5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KTtcbiAgICB0aGlzLmNvcmVHbGFyZUlubmVyLnNldFBvc2l0aW9uKHRoaXMuY3gsIHRoaXMuY3kpO1xuXG4gICAgLy8gU2lmdGVyIHJpbmcgc2l6ZVxuICAgIGNvbnN0IHNpZnRlclNjYWxlID0gTWF0aC5tYXgoMC4yOCwgTWF0aC5taW4oMC40NSwgTWF0aC5taW4odywgaCkgLyAxNDUwKSk7XG4gICAgdGhpcy5zaWZ0ZXJSaW5nLnNldFNjYWxlKHNpZnRlclNjYWxlKTtcbiAgfVxuXG4gIHByaXZhdGUgZGlza1RvU2NyZWVuKGRpc2tYOiBudW1iZXIsIGRpc2tZOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLmN4ICsgZGlza1ggKiB0aGlzLmRpc2tIYWxmVyxcbiAgICAgIHk6IHRoaXMuY3kgKyBkaXNrWSAqIHRoaXMuZGlza0hhbGZILFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNjcmVlblRvRGlzayh4OiBudW1iZXIsIHk6IG51bWJlcik6IHsgZGlza1g6IG51bWJlcjsgZGlza1k6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgZGlza1g6ICh4IC0gdGhpcy5jeCkgLyBNYXRoLm1heCgxLCB0aGlzLmRpc2tIYWxmVyksXG4gICAgICBkaXNrWTogKHkgLSB0aGlzLmN5KSAvIE1hdGgubWF4KDEsIHRoaXMuZGlza0hhbGZIKSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhTXMgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBBZHZhbmNlIHNpbXVsYXRpb25cbiAgICB0aGlzLnNpbS5zdGVwKGR0KTtcblxuICAgIGNvbnN0IHN0ID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3QgaXNCbG93b3V0ID0gc3QuYmxvd291dFRpbWVyID4gMDtcblxuICAgIC8vIENhbWVyYSBzaGFrZSBkdXJpbmcgc3VwZXJub3ZhIGJsb3dvdXRcbiAgICBsZXQgc2hha2VYID0gMDtcbiAgICBsZXQgc2hha2VZID0gMDtcbiAgICBpZiAodGhpcy5zaGFrZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zaGFrZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWVyIC0gZHQpO1xuICAgICAgY29uc3QgYW1wID0gdGhpcy5zaGFrZUludGVuc2l0eSAqICh0aGlzLnNoYWtlVGltZXIgLyAxLjYpO1xuICAgICAgc2hha2VYID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMiAqIGFtcDtcbiAgICAgIHNoYWtlWSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiBhbXA7XG4gICAgfVxuXG4gICAgLy8gQXBwbHkgc3BlY3RydW0gY29sb3IgZ3JhZGluZyB0byBnYWxheHkgZGlzayAmIGJhY2tkcm9wXG4gICAgdGhpcy5hcHBseVNwZWN0cnVtVmlzdWFscyhzdC5zcGVjdHJ1bSk7XG5cbiAgICAvLyBTdWJ0bGUgYnJlYXRoaW5nICYgcm90YXRpb24gb2YgZ2FsYXh5IGVsZW1lbnRzXG4gICAgY29uc3QgYnJlYXRoID0gMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuNCkgKiAwLjAxMjtcbiAgICB0aGlzLmdhbGF4eURpc2suc2V0UG9zaXRpb24odGhpcy5jeCArIHNoYWtlWCwgdGhpcy5jeSArIHNoYWtlWSk7XG4gICAgdGhpcy5nYWxheHlEaXNrLnNldFNjYWxlKFxuICAgICAgKHRoaXMuZGlza0hhbGZXIC8gMzY1KSAqIGJyZWF0aCxcbiAgICAgICh0aGlzLmRpc2tIYWxmVyAvIDM2NSkgKiAoMSArIChzdC5nYXNQcmVzc3VyZSAvIDEwMCkgKiAwLjA4KVxuICAgICk7XG5cbiAgICAvLyBHbG93aW5nIENyaW1zb24gQ29yZSBHbGFyZSBhcyBnYXMgcHJlc3N1cmUgcGVha3MhXG4gICAgY29uc3QgcHJlc3N1cmVOb3JtID0gc3QuZ2FzUHJlc3N1cmUgLyAxMDA7XG4gICAgY29uc3QgY3JpbXNvbkZhY3RvciA9IFBoYXNlci5NYXRoLkNsYW1wKChwcmVzc3VyZU5vcm0gLSAwLjUyKSAvIDAuMzYsIDAsIDEpO1xuICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqICgzLjIgKyBjcmltc29uRmFjdG9yICogNy41KSkgKiAoMC4wOCArIGNyaW1zb25GYWN0b3IgKiAwLjE0KTtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSB0aGlzLmRpc2tIYWxmVyAvIDM2NTtcblxuICAgIGNvbnN0IGNvcmVUaW50T3V0ZXIgPSB0aGlzLmxlcnBDb2xvcigweGZkZTY4YSwgMHhmZjFlNGQsIGlzQmxvd291dCA/IDEgOiBjcmltc29uRmFjdG9yKTtcbiAgICBjb25zdCBjb3JlVGludElubmVyID0gdGhpcy5sZXJwQ29sb3IoMHhmZmZiZWIsIDB4ZmY0ZDZkLCBpc0Jsb3dvdXQgPyAwLjk1IDogY3JpbXNvbkZhY3RvciAqIDAuODUpO1xuXG4gICAgdGhpcy5jb3JlR2xhcmVPdXRlclxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuY3ggKyBzaGFrZVgsIHRoaXMuY3kgKyBzaGFrZVkpXG4gICAgICAuc2V0VGludChjb3JlVGludE91dGVyKVxuICAgICAgLnNldEFscGhhKDAuMjggKyBwcmVzc3VyZU5vcm0gKiAwLjM4ICsgKGlzQmxvd291dCA/IDAuMzIgOiBjcmltc29uRmFjdG9yICogMC4yNSkpXG4gICAgICAuc2V0U2NhbGUoKDEuMDUgKyBwcmVzc3VyZU5vcm0gKiAwLjg1ICsgKGlzQmxvd291dCA/IDAuNjUgOiAwKSkgKiBiYXNlU2NhbGUgKiBwdWxzZSk7XG5cbiAgICB0aGlzLmNvcmVHbGFyZUlubmVyXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5jeCArIHNoYWtlWCwgdGhpcy5jeSArIHNoYWtlWSlcbiAgICAgIC5zZXRUaW50KGNvcmVUaW50SW5uZXIpXG4gICAgICAuc2V0QWxwaGEoMC4zMiArIHByZXNzdXJlTm9ybSAqIDAuNDIgKyAoaXNCbG93b3V0ID8gMC4yNSA6IDApKVxuICAgICAgLnNldFNjYWxlKCgwLjU1ICsgcHJlc3N1cmVOb3JtICogMC40NSArIChpc0Jsb3dvdXQgPyAwLjM1IDogMCkpICogYmFzZVNjYWxlICogcHVsc2UpO1xuXG4gICAgLy8gU3dlZXBpbmcgQ3JpbXNvbiBCaXBvbGFyIFN1cGVyd2luZCBQbHVtZXMgKG5vcnRoICYgc291dGgpXG4gICAgY29uc3Qgd2luZFBvd2VyID0gUGhhc2VyLk1hdGguQ2xhbXAoc3Quc3VwZXJub3ZhRmVlZGJhY2sgLyAxMDAsIDAsIDEpO1xuICAgIGNvbnN0IGJsb3dvdXRCb29zdCA9IGlzQmxvd291dCA/IDAuNTUgOiAwO1xuICAgIGNvbnN0IHBsdW1lSGVpZ2h0U2NhbGUgPSAoMC4zOCArIHdpbmRQb3dlciAqIDAuOTIgKyBibG93b3V0Qm9vc3QpICogYmFzZVNjYWxlO1xuICAgIGNvbnN0IHBsdW1lV2lkdGhTY2FsZSA9ICgwLjU1ICsgd2luZFBvd2VyICogMC41NSArIGJsb3dvdXRCb29zdCAqIDAuNCkgKiBiYXNlU2NhbGU7XG4gICAgY29uc3QgcGx1bWVBbHBoYSA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgKHN0LnNwZWN0cnVtID09PSAneHJheScgPyAwLjM1IDogMC4xNCkgKyB3aW5kUG93ZXIgKiAwLjcyICsgYmxvd291dEJvb3N0ICogMC4zNSxcbiAgICAgIDAuMDgsXG4gICAgICAxLjBcbiAgICApO1xuICAgIGNvbnN0IHBsdW1lVGludCA9XG4gICAgICBzdC5zcGVjdHJ1bSA9PT0gJ3hyYXknID8gMHhlODc5ZjkgOiBzdC5zcGVjdHJ1bSA9PT0gJ2luZnJhcmVkJyA/IDB4ZmI3MTg1IDogMHhmZjJhNWY7XG4gICAgY29uc3Qgc3dheSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSkgKiAwLjAyNTtcblxuICAgIHRoaXMucGx1bWVUb3BcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmN4ICsgc2hha2VYLCB0aGlzLmN5ICsgc2hha2VZIC0gNCAqIGJhc2VTY2FsZSlcbiAgICAgIC5zZXRTY2FsZShwbHVtZVdpZHRoU2NhbGUsIHBsdW1lSGVpZ2h0U2NhbGUgKiAoMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMSkgKiAwLjA0KSlcbiAgICAgIC5zZXRSb3RhdGlvbihzd2F5KVxuICAgICAgLnNldEFscGhhKHBsdW1lQWxwaGEpXG4gICAgICAuc2V0VGludChwbHVtZVRpbnQpO1xuXG4gICAgdGhpcy5wbHVtZUJvdHRvbVxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuY3ggKyBzaGFrZVgsIHRoaXMuY3kgKyBzaGFrZVkgKyA0ICogYmFzZVNjYWxlKVxuICAgICAgLnNldFNjYWxlKHBsdW1lV2lkdGhTY2FsZSwgcGx1bWVIZWlnaHRTY2FsZSAqICgxICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMi45KSAqIDAuMDQpKVxuICAgICAgLnNldFJvdGF0aW9uKC1zd2F5KVxuICAgICAgLnNldEFscGhhKHBsdW1lQWxwaGEpXG4gICAgICAuc2V0VGludChwbHVtZVRpbnQpO1xuXG4gICAgLy8gQ29tcGFuaW9uIFNwaXJhbCBHYWxheHkgTTgxICYgVGlkYWwgR2FzIEJyaWRnZVxuICAgIHRoaXMudXBkYXRlUGFzc2luZ0dhbGF4eShzdC50aWRhbEludGVuc2l0eSwgc3QudGlkYWxPcmJpdFBoYXNlLCBzaGFrZVgsIHNoYWtlWSk7XG5cbiAgICAvLyBVcGRhdGUgU2lmdGVyIFJpbmcgYW5pbWF0aW9uXG4gICAgaWYgKHN0LnNpZnRlckFjdGl2ZSAmJiAhc3QucGF1c2VkICYmICFzdC5hY3RpdmVDb25jZXB0KSB7XG4gICAgICB0aGlzLnNpZnRlclJpbmcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIHRoaXMuc2lmdGVyUmluZy5yb3RhdGlvbiArPSBkdCAqIDMuODtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLnBvaW50ZXJEb3duKSB7XG4gICAgICB0aGlzLnNpZnRlclJpbmcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIE51cnNlcnkgQnVyc3QgU3ByaXRlc1xuICAgIHRoaXMudXBkYXRlTnVyc2VyeVNwcml0ZXMoc3QubnVyc2VyeUJ1cnN0cyk7XG5cbiAgICAvLyBVcGRhdGUgJiByZW5kZXIgcGFydGljbGVzICsgaW50ZXJhY3RpdmUgZ2FzIHBvY2tldHNcbiAgICB0aGlzLnVwZGF0ZVdpbmRQYXJ0aWNsZXMoZHQsIHdpbmRQb3dlciwgaXNCbG93b3V0LCBzdC5zcGVjdHJ1bSk7XG4gICAgdGhpcy51cGRhdGVTaWZ0UGFydGljbGVzKGR0KTtcbiAgICB0aGlzLnJlbmRlckR5bmFtaWNGWChzaGFrZVgsIHNoYWtlWSk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5U3BlY3RydW1WaXN1YWxzKG1vZGU6IFNwZWN0cnVtTW9kZSk6IHZvaWQge1xuICAgIGlmIChtb2RlID09PSAnaW5mcmFyZWQnKSB7XG4gICAgICB0aGlzLmdhbGF4eURpc2suc2V0VGludCgweGZkZTA0Nyk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0VGludCgweDFmMjkzNyk7XG4gICAgfSBlbHNlIGlmIChtb2RlID09PSAneHJheScpIHtcbiAgICAgIHRoaXMuZ2FsYXh5RGlzay5zZXRUaW50KDB4OTNjNWZkKTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRUaW50KDB4MWUxYjRiKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5nYWxheHlEaXNrLmNsZWFyVGludCgpO1xuICAgICAgdGhpcy5iZ0ltYWdlLmNsZWFyVGludCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGFzc2luZ0dhbGF4eShcbiAgICB0aWRhbEludGVuc2l0eTogbnVtYmVyLFxuICAgIHBoYXNlOiBudW1iZXIsXG4gICAgc2hha2VYOiBudW1iZXIsXG4gICAgc2hha2VZOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgdGhpcy50aWRhbFN0cmVhbUdmeC5jbGVhcigpO1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIGlmICh0aWRhbEludGVuc2l0eSA8PSAwLjAyICYmIHRoaXMuc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5wYXNzaW5nR2FsYXh5LnNldEFscGhhKDAuMTgpO1xuICAgICAgdGhpcy5wYXNzaW5nR2FsYXh5XG4gICAgICAgIC5zZXRQb3NpdGlvbih3ICogMC44NywgaCAqIDAuMjIpXG4gICAgICAgIC5zZXRTY2FsZShNYXRoLm1pbih3LCBoKSAvIDE3MDApXG4gICAgICAgIC5zZXRSb3RhdGlvbih0aGlzLmVsYXBzZWQgKiAwLjA1KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBhbHBoYSA9IHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IDAuMzUgOiAwLjI1ICsgdGlkYWxJbnRlbnNpdHkgKiAwLjcyO1xuICAgIGNvbnN0IGd4ID0gdyAqICgwLjkgLSBwaGFzZSAqIDAuMjQpICsgc2hha2VYO1xuICAgIGNvbnN0IGd5ID0gaCAqICgwLjE5ICsgTWF0aC5zaW4ocGhhc2UgKiBNYXRoLlBJKSAqIDAuMDkpICsgc2hha2VZO1xuICAgIGNvbnN0IHNjYWxlID0gKE1hdGgubWluKHcsIGgpIC8gMTM1MCkgKiAoMC44NSArIHRpZGFsSW50ZW5zaXR5ICogMC40NSk7XG5cbiAgICB0aGlzLnBhc3NpbmdHYWxheHlcbiAgICAgIC5zZXRQb3NpdGlvbihneCwgZ3kpXG4gICAgICAuc2V0U2NhbGUoc2NhbGUpXG4gICAgICAuc2V0QWxwaGEoYWxwaGEpXG4gICAgICAuc2V0Um90YXRpb24odGhpcy5lbGFwc2VkICogMC4xNCk7XG5cbiAgICAvLyBEcmF3IGx1bWlub3VzIHRpZGFsIGdyYXZpdHkgZ2FzIHN0cmVhbSBiZXR3ZWVuIE04MSBhbmQgTTgyXG4gICAgaWYgKHRpZGFsSW50ZW5zaXR5ID4gMC4wOCkge1xuICAgICAgY29uc3Qgc3RlcHMgPSAxODtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgICBjb25zdCBweCA9IFBoYXNlci5NYXRoLkxpbmVhcihneCwgdGhpcy5jeCArIHRoaXMuZGlza0hhbGZXICogMC4yOCwgdCk7XG4gICAgICAgIGNvbnN0IHB5ID1cbiAgICAgICAgICBQaGFzZXIuTWF0aC5MaW5lYXIoZ3ksIHRoaXMuY3ksIHQpICsgTWF0aC5zaW4odCAqIE1hdGguUEkgKyB0aGlzLmVsYXBzZWQgKiAyLjUpICogMjYgKiB0aWRhbEludGVuc2l0eTtcbiAgICAgICAgY29uc3QgciA9ICgyLjUgKyBNYXRoLnNpbih0ICogTWF0aC5QSSkgKiA1LjUpICogdGlkYWxJbnRlbnNpdHk7XG4gICAgICAgIGNvbnN0IGNvbCA9IHRoaXMuc2ltLnN0YXRlLnNwZWN0cnVtID09PSAnaW5mcmFyZWQnID8gMHgzNGQzOTkgOiAweDYwYTVmYTtcbiAgICAgICAgdGhpcy50aWRhbFN0cmVhbUdmeC5maWxsU3R5bGUoY29sLCAwLjE0ICsgdGlkYWxJbnRlbnNpdHkgKiAwLjI0KTtcbiAgICAgICAgdGhpcy50aWRhbFN0cmVhbUdmeC5maWxsQ2lyY2xlKHB4LCBweSwgcik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVOdXJzZXJ5U3ByaXRlcyhidXJzdHM6IE51cnNlcnlCdXJzdFtdKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlSWRzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgY29uc3QgYmFzZVNjYWxlID0gdGhpcy5kaXNrSGFsZlcgLyAzNjU7XG5cbiAgICBmb3IgKGNvbnN0IGIgb2YgYnVyc3RzKSB7XG4gICAgICBhY3RpdmVJZHMuYWRkKGIuaWQpO1xuICAgICAgbGV0IHNwID0gdGhpcy5idXJzdFNwcml0ZXMuZ2V0KGIuaWQpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5kaXNrVG9TY3JlZW4oYi5kaXNrWCwgYi5kaXNrWSk7XG4gICAgICBpZiAoIXNwKSB7XG4gICAgICAgIHNwID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UocG9zLngsIHBvcy55LCAnbnVyc2VyeV9jbHVzdGVyJylcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgICAgICAuc2V0RGVwdGgoMTApO1xuICAgICAgICB0aGlzLmJ1cnN0U3ByaXRlcy5zZXQoYi5pZCwgc3ApO1xuICAgICAgfVxuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSBiLmFnZSAvIGIuZHVyYXRpb247XG4gICAgICBjb25zdCBzY2FsZSA9ICgwLjE4ICsgTWF0aC5zaW4ocHJvZ3Jlc3MgKiBNYXRoLlBJKSAqIDAuNDYpICogYmFzZVNjYWxlICogYi5pbnRlbnNpdHk7XG4gICAgICBjb25zdCBhbHBoYSA9IHByb2dyZXNzIDwgMC4yID8gcHJvZ3Jlc3MgLyAwLjIgOiBNYXRoLm1heCgwLCAxIC0gKHByb2dyZXNzIC0gMC4yKSAvIDAuOCk7XG4gICAgICBzcC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpLnNldFNjYWxlKHNjYWxlKS5zZXRBbHBoYShhbHBoYSkuc2V0Um90YXRpb24oYi5hZ2UgKiAwLjQpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2lkLCBzcF0gb2YgdGhpcy5idXJzdFNwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5idXJzdFNwcml0ZXMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduV2luZFBhcnRpY2xlKHJhbmRvbUFnZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLndpbmRQYXJ0aWNsZXMubGVuZ3RoID49IDE0MCkgcmV0dXJuO1xuICAgIGNvbnN0IGRpcjogMSB8IC0xID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IC0xIDogMTtcbiAgICBjb25zdCBzcHJlYWRYID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogdGhpcy5kaXNrSGFsZlcgKiAwLjQ2O1xuICAgIGNvbnN0IG1heExpZmUgPSAxLjYgKyBNYXRoLnJhbmRvbSgpICogMS44O1xuICAgIGNvbnN0IHNwZWVkWSA9ICg1NSArIE1hdGgucmFuZG9tKCkgKiAxMjUpICogKDAuNiArICh0aGlzLnNpbT8uc3RhdGUuc3VwZXJub3ZhRmVlZGJhY2sgPz8gMzApIC8gODUpO1xuICAgIGNvbnN0IHA6IFdpbmRQYXJ0aWNsZSA9IHtcbiAgICAgIHg6IHRoaXMuY3ggKyBzcHJlYWRYLFxuICAgICAgeTogdGhpcy5jeSArIGRpciAqICg4ICsgTWF0aC5yYW5kb20oKSAqIDE0KSxcbiAgICAgIHZ4OiBzcHJlYWRYICogMC4zOCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI0LFxuICAgICAgdnk6IGRpciAqIHNwZWVkWSxcbiAgICAgIHNpemU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiA1LjIsXG4gICAgICBhbHBoYTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgbGlmZTogcmFuZG9tQWdlID8gTWF0aC5yYW5kb20oKSAqIG1heExpZmUgOiAwLFxuICAgICAgbWF4TGlmZSxcbiAgICAgIGRpcixcbiAgICAgIGh1ZVR5cGU6IE1hdGgucmFuZG9tKCkgPCAwLjcgPyAnY3JpbXNvbicgOiBNYXRoLnJhbmRvbSgpIDwgMC43NSA/ICdtYWdlbnRhJyA6ICdjeWFuJyxcbiAgICB9O1xuICAgIGlmIChyYW5kb21BZ2UpIHtcbiAgICAgIHAueCArPSBwLnZ4ICogcC5saWZlO1xuICAgICAgcC55ICs9IHAudnkgKiBwLmxpZmU7XG4gICAgfVxuICAgIHRoaXMud2luZFBhcnRpY2xlcy5wdXNoKHApO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXaW5kUGFydGljbGVzKFxuICAgIGR0OiBudW1iZXIsXG4gICAgd2luZFBvd2VyOiBudW1iZXIsXG4gICAgaXNCbG93b3V0OiBib29sZWFuLFxuICAgIF9zcGVjdHJ1bTogU3BlY3RydW1Nb2RlXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldENvdW50ID0gTWF0aC5mbG9vcigzMiArIHdpbmRQb3dlciAqIDc1ICsgKGlzQmxvd291dCA/IDM1IDogMCkpO1xuICAgIHdoaWxlICh0aGlzLndpbmRQYXJ0aWNsZXMubGVuZ3RoIDwgdGFyZ2V0Q291bnQgJiYgdGhpcy53aW5kUGFydGljbGVzLmxlbmd0aCA8IDE0MCkge1xuICAgICAgdGhpcy5zcGF3bldpbmRQYXJ0aWNsZShmYWxzZSk7XG4gICAgfVxuXG4gICAgY29uc3Qgc3BlZWRNdWx0ID0gaXNCbG93b3V0ID8gMS44NSA6IDAuNyArIHdpbmRQb3dlciAqIDAuOTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy53aW5kUGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy53aW5kUGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdCAqIHNwZWVkTXVsdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQgKiBzcGVlZE11bHQ7XG4gICAgICAvLyBHZW50bHkgZmFuIG91dHdhcmQgYXMgcGx1bWVzIHJpc2UgYWJvdmUvYmVsb3cgdGhlIGRpc2tcbiAgICAgIHAudnggKz0gTWF0aC5zaWduKHAueCAtIHRoaXMuY3ggfHwgMSkgKiAxNCAqIGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy53aW5kUGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNpZnRQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNpZnRQYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnNpZnRQYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc2lmdFBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEeW5hbWljRlgoc2hha2VYOiBudW1iZXIsIHNoYWtlWTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZnhHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHN0ID0gdGhpcy5zaW0uc3RhdGU7XG5cbiAgICAvLyAxLiBCaXBvbGFyIGNyaW1zb24gc3VwZXJ3aW5kIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLndpbmRQYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IHQgPSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgICBjb25zdCBhID0gcC5hbHBoYSAqIE1hdGguc2luKHQgKiBNYXRoLlBJKSAqICgwLjMgKyAoc3Quc3VwZXJub3ZhRmVlZGJhY2sgLyAxMDApICogMC43NSk7XG4gICAgICBpZiAoYSA8PSAwLjAyKSBjb250aW51ZTtcbiAgICAgIGxldCBjb2wgPSAweGZmMmU1YjtcbiAgICAgIGlmIChzdC5zcGVjdHJ1bSA9PT0gJ3hyYXknKSB7XG4gICAgICAgIGNvbCA9IHAuaHVlVHlwZSA9PT0gJ2N5YW4nID8gMHgzOGJkZjggOiAweGU4NzlmOTtcbiAgICAgIH0gZWxzZSBpZiAoc3Quc3BlY3RydW0gPT09ICdpbmZyYXJlZCcpIHtcbiAgICAgICAgY29sID0gcC5odWVUeXBlID09PSAnY3JpbXNvbicgPyAweGZiNzE4NSA6IDB4ZmJiZjI0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29sID0gcC5odWVUeXBlID09PSAnY3JpbXNvbicgPyAweGY0M2Y1ZSA6IHAuaHVlVHlwZSA9PT0gJ21hZ2VudGEnID8gMHhmYjcxODUgOiAweGZkZTA0NztcbiAgICAgIH1cbiAgICAgIGcuZmlsbFN0eWxlKGNvbCwgYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54ICsgc2hha2VYLCBwLnkgKyBzaGFrZVksIHAuc2l6ZSAqICgwLjcgKyB0ICogMC44KSk7XG4gICAgfVxuXG4gICAgLy8gMi4gVHdpbmtsaW5nIG5ld2Jvcm4gc3RhcnMgYWxvbmcgdGhlIGdhbGFjdGljIGRpc2tcbiAgICBjb25zdCBzdGFyVmlzID0gMC4yNSArIChzdC5zdGFyYnVyc3RSYXRlIC8gMTAwKSAqIDAuNzU7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuZGlza1N0YXJzKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmRpc2tUb1NjcmVlbihzLmRpc2tYLCBzLmRpc2tZKTtcbiAgICAgIGNvbnN0IHR3ID0gMC40NSArIDAuNTUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiBzLnR3aW5rbGVTcGVlZCArIHMudHdpbmtsZVBoYXNlKTtcbiAgICAgIGNvbnN0IGNvbCA9IHN0LnNwZWN0cnVtID09PSAnaW5mcmFyZWQnID8gMHhmZWYwOGEgOiBzLmNvbG9yO1xuICAgICAgZy5maWxsU3R5bGUoY29sLCB0dyAqIHN0YXJWaXMpO1xuICAgICAgZy5maWxsQ2lyY2xlKHBvcy54ICsgc2hha2VYLCBwb3MueSArIHNoYWtlWSwgcy5zaXplKTtcbiAgICB9XG5cbiAgICAvLyAzLiBJbnRlcmFjdGl2ZSBHYXMgUG9ja2V0cyBhbG9uZyB0aGUgZGlza1xuICAgIGZvciAoY29uc3QgcG9ja2V0IG9mIHN0Lmdhc1BvY2tldHMpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZGlza1RvU2NyZWVuKHBvY2tldC5kaXNrWCwgcG9ja2V0LmRpc2tZKTtcbiAgICAgIGNvbnN0IHJhZGl1cyA9ICgxMiArIChwb2NrZXQuYW1vdW50IC8gcG9ja2V0Lm1heEFtb3VudCkgKiAxOCkgKiAodGhpcy5kaXNrSGFsZlcgLyAzNjUpO1xuICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4ocG9ja2V0LnBoYXNlKSAqIDAuMTtcblxuICAgICAgbGV0IG91dGVyQ29sID0gcG9ja2V0LnJvZ3VlID8gMHhmNDNmNWUgOiAweDM4YmRmODtcbiAgICAgIGxldCBpbm5lckNvbCA9IHBvY2tldC5yb2d1ZSA/IDB4ZmRhNGFmIDogMHhiYWU2ZmQ7XG4gICAgICBpZiAoc3Quc3BlY3RydW0gPT09ICdpbmZyYXJlZCcpIHtcbiAgICAgICAgb3V0ZXJDb2wgPSBwb2NrZXQucm9ndWUgPyAweGY1OWUwYiA6IDB4MTBiOTgxO1xuICAgICAgICBpbm5lckNvbCA9IHBvY2tldC5yb2d1ZSA/IDB4ZmVmMDhhIDogMHhhN2YzZDA7XG4gICAgICB9IGVsc2UgaWYgKHN0LnNwZWN0cnVtID09PSAneHJheScpIHtcbiAgICAgICAgb3V0ZXJDb2wgPSBwb2NrZXQucm9ndWUgPyAweGU4NzlmOSA6IDB4NjBhNWZhO1xuICAgICAgICBpbm5lckNvbCA9IDB4ZjVkMGZlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBhbHBoYU11bHQgPSBzdC5zcGVjdHJ1bSA9PT0gJ2luZnJhcmVkJyA/IDEuMiA6IDAuOTI7XG4gICAgICBnLmZpbGxTdHlsZShvdXRlckNvbCwgTWF0aC5taW4oMSwgMC4yNiAqIGFscGhhTXVsdCkpO1xuICAgICAgZy5maWxsQ2lyY2xlKHBvcy54ICsgc2hha2VYLCBwb3MueSArIHNoYWtlWSwgcmFkaXVzICogMS40NSAqIHB1bHNlKTtcbiAgICAgIGcuZmlsbFN0eWxlKG91dGVyQ29sLCBNYXRoLm1pbigxLCAwLjQyICogYWxwaGFNdWx0KSk7XG4gICAgICBnLmZpbGxDaXJjbGUocG9zLnggKyBzaGFrZVgsIHBvcy55ICsgc2hha2VZLCByYWRpdXMgKiBwdWxzZSk7XG4gICAgICBnLmZpbGxTdHlsZShpbm5lckNvbCwgMC42NSk7XG4gICAgICBnLmZpbGxDaXJjbGUocG9zLnggKyBzaGFrZVgsIHBvcy55ICsgc2hha2VZLCByYWRpdXMgKiAwLjQ1ICogcHVsc2UpO1xuXG4gICAgICAvLyBDcmlzcCBkYXNoZWQgY29udGFpbm1lbnQgcmluZyBhcm91bmQgcm9ndWUgcG9ja2V0c1xuICAgICAgaWYgKHBvY2tldC5yb2d1ZSkge1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjYsIGlubmVyQ29sLCAwLjcyKTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUocG9zLnggKyBzaGFrZVgsIHBvcy55ICsgc2hha2VZLCByYWRpdXMgKiAxLjI1ICogcHVsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIE1hZ25ldGljIFNpZnRlciBjb250YWlubWVudCBiZWFtICYgZHJhaW5lZCBnYXMgc3RyZWFtXG4gICAgaWYgKHN0LnNpZnRlckFjdGl2ZSAmJiAhc3QucGF1c2VkICYmICFzdC5hY3RpdmVDb25jZXB0KSB7XG4gICAgICBjb25zdCBzeCA9IHRoaXMuc2lmdGVyUmluZy54O1xuICAgICAgY29uc3Qgc3kgPSB0aGlzLnNpZnRlclJpbmcueTtcbiAgICAgIGcubGluZVN0eWxlKDIsIDB4MmRkNGJmLCAwLjU1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHN4LCBzeSwgNDggKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxMikgKiA0KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MmRkNGJmLCAwLjE0KTtcbiAgICAgIGcuZmlsbENpcmNsZShzeCwgc3ksIDQ4KTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHNwIG9mIHRoaXMuc2lmdFBhcnRpY2xlcykge1xuICAgICAgY29uc3QgdCA9IHNwLmxpZmUgLyBzcC5tYXhMaWZlO1xuICAgICAgZy5maWxsU3R5bGUoMHg1ZWVhZDQsICgxIC0gdCkgKiAwLjg1KTtcbiAgICAgIGcuZmlsbENpcmNsZShzcC54LCBzcC55LCBzcC5zaXplICogKDEgLSB0ICogMC41KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsZXJwQ29sb3IoYzE6IG51bWJlciwgYzI6IG51bWJlciwgdDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCByMSA9IChjMSA+PiAxNikgJiAweGZmO1xuICAgIGNvbnN0IGcxID0gKGMxID4+IDgpICYgMHhmZjtcbiAgICBjb25zdCBiMSA9IGMxICYgMHhmZjtcbiAgICBjb25zdCByMiA9IChjMiA+PiAxNikgJiAweGZmO1xuICAgIGNvbnN0IGcyID0gKGMyID4+IDgpICYgMHhmZjtcbiAgICBjb25zdCBiMiA9IGMyICYgMHhmZjtcbiAgICBjb25zdCByID0gTWF0aC5yb3VuZChyMSArIChyMiAtIHIxKSAqIHQpO1xuICAgIGNvbnN0IGcgPSBNYXRoLnJvdW5kKGcxICsgKGcyIC0gZzEpICogdCk7XG4gICAgY29uc3QgYiA9IE1hdGgucm91bmQoYjEgKyAoYjIgLSBiMSkgKiB0KTtcbiAgICByZXR1cm4gKHIgPDwgMTYpIHwgKGcgPDwgOCkgfCBiO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdEVudHJ5LCBDb25jZXB0SWQsIEVyYUlkLCBQcm9sb2d1ZVN0ZXAgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEVSQV9MQUJFTFM6IFJlY29yZDxFcmFJZCwgeyBuYW1lOiBzdHJpbmc7IHN1YnRpdGxlOiBzdHJpbmcgfT4gPSB7XG4gIHByb2xvZ3VlOiB7XG4gICAgbmFtZTogJ0VyYSBJIFx1MDBCNyBHdWlkZWQgUHJvbG9ndWUnLFxuICAgIHN1YnRpdGxlOiAnTGVhcm5pbmcgR2FsYWN0aWMgR2FzICYgU3RhcmJpcnRoIExvb3BzJyxcbiAgfSxcbiAgdGlkYWxfZ3JhemU6IHtcbiAgICBuYW1lOiAnRXJhIElJIFx1MDBCNyBGaXJzdCBUaWRhbCBHcmF6ZScsXG4gICAgc3VidGl0bGU6ICdDb21wYW5pb24gR2FsYXh5IE04MSBBcHByb2FjaGVzJyxcbiAgfSxcbiAgcGVha19zdGFyYnVyc3Q6IHtcbiAgICBuYW1lOiAnRXJhIElJSSBcdTAwQjcgMTBcdTAwRDcgU3RhcmJ1cnN0IEJvb20nLFxuICAgIHN1YnRpdGxlOiAnQmFsYW5jaW5nIFJ1bmF3YXkgU3RhcmJpcnRoICYgU3VwZXJ3aW5kcycsXG4gIH0sXG4gIGVxdWlsaWJyaXVtOiB7XG4gICAgbmFtZTogJ0VyYSBJViBcdTAwQjcgU3VwZXJ3aW5kIEVxdWlsaWJyaXVtJyxcbiAgICBzdWJ0aXRsZTogJ0hvbGRpbmcgQ29zbWljIEJhbGFuY2UgdG8gMS4wMCBHeXInLFxuICB9LFxuICBlbmRsZXNzOiB7XG4gICAgbmFtZTogJ0VuZGxlc3MgT2JzZXJ2YXRvcnkgTW9kZScsXG4gICAgc3VidGl0bGU6ICdMb25nLVRlcm0gR2FsYWN0aWMgRWNvbG9neSBTaW11bGF0aW9uJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBQUk9MT0dVRV9TVEVQUzogUHJvbG9ndWVTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogMCxcbiAgICB0aXRsZTogJ1N0ZXAgMSBvZiA0IFx1MDBCNyBUdW5lIENvc21pYyBHYXMgSW5mbG93JyxcbiAgICBpbnN0cnVjdGlvbkRlc2t0b3A6XG4gICAgICAnVXNlIHRoZSBHYXMgSW5mbG93IHNsaWRlciAob3IgVyAvIFMga2V5cykgdG8gYnJpbmcgR2FzIFByZXNzdXJlIGludG8gdGhlIGhlYWx0aHkgZ3JlZW4gem9uZSAoNDBcdTIwMTM2NSUpLicsXG4gICAgaW5zdHJ1Y3Rpb25Ub3VjaDpcbiAgICAgICdEcmFnIHRoZSBHYXMgSW5mbG93IHNsaWRlciBhdCB0aGUgYm90dG9tIHRvIHJhaXNlIEdhcyBQcmVzc3VyZSBpbnRvIHRoZSBoZWFsdGh5IGdyZWVuIHpvbmUgKDQwXHUyMDEzNjUlKS4nLFxuICAgIGhpZ2hsaWdodENvbnRyb2w6ICdpbmZsb3cnLFxuICAgIGNvbmNlcHRUb1VubG9jazogJ2dhc19pbmZsb3cnLFxuICB9LFxuICB7XG4gICAgaWQ6IDEsXG4gICAgdGl0bGU6ICdTdGVwIDIgb2YgNCBcdTAwQjcgSWduaXRlIGEgU3RlbGxhciBOdXJzZXJ5JyxcbiAgICBpbnN0cnVjdGlvbkRlc2t0b3A6XG4gICAgICAnQ2xpY2sgXCJJZ25pdGUgTnVyc2VyeVwiIChvciBwcmVzcyBTUEFDRSkgdG8gY29tcHJlc3MgZGVuc2UgZ2FzIGNsb3VkcyBpbnRvIG5ld2Jvcm4gYmx1ZS13aGl0ZSBzdGFycyEnLFxuICAgIGluc3RydWN0aW9uVG91Y2g6XG4gICAgICAnVGFwIFwiSWduaXRlIE51cnNlcnlcIiAob3IgdGFwIGEgYnJpZ2h0IGdhcyBwb2NrZXQgaW4gdGhlIGdhbGF4eSkgdG8gYmlydGggbmV3Ym9ybiBibHVlLXdoaXRlIHN0YXJzIScsXG4gICAgaGlnaGxpZ2h0Q29udHJvbDogJ251cnNlcnknLFxuICAgIGNvbmNlcHRUb1VubG9jazogJ3N0ZWxsYXJfbnVyc2VyeScsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1N0ZXAgMyBvZiA0IFx1MDBCNyBTd2VlcCB3aXRoIHRoZSBNYWduZXRpYyBTaWZ0ZXInLFxuICAgIGluc3RydWN0aW9uRGVza3RvcDpcbiAgICAgICdDbGljayBhbmQgZHJhZyBkaXJlY3RseSBhY3Jvc3MgdGhlIGdsb3dpbmcgZ2FsYXh5IGRpc2sgdG8gZHJhaW4gcm9ndWUgZ2FzIHNhZmVseSBpbnRvIGRlZXAgc3BhY2UuJyxcbiAgICBpbnN0cnVjdGlvblRvdWNoOlxuICAgICAgJ1RvdWNoIGFuZCBkcmFnIGRpcmVjdGx5IGFjcm9zcyB0aGUgZ2xvd2luZyBnYWxheHkgZGlzayB0byBkcmFpbiByb2d1ZSBnYXMgc2FmZWx5IGludG8gZGVlcCBzcGFjZS4nLFxuICAgIGhpZ2hsaWdodENvbnRyb2w6ICdzaWZ0ZXInLFxuICAgIGNvbmNlcHRUb1VubG9jazogJ21hZ25ldGljX3NpZnRlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICB0aXRsZTogJ1N0ZXAgNCBvZiA0IFx1MDBCNyBTd2l0Y2ggVGVsZXNjb3BlIFNwZWN0cnVtJyxcbiAgICBpbnN0cnVjdGlvbkRlc2t0b3A6XG4gICAgICAnU3dpdGNoIGJldHdlZW4gVmlzaWJsZSwgSW5mcmFyZWQsIGFuZCBYLVJheSAvIEgtXHUwM0IxIHZpZXdzICh0b3AgYmFyIG9yIGtleXMgMVx1MjAxMzMpIGxpa2UgYSByZWFsIGFzdHJvcGh5c2ljaXN0LicsXG4gICAgaW5zdHJ1Y3Rpb25Ub3VjaDpcbiAgICAgICdUYXAgSW5mcmFyZWQgb3IgWC1SYXkgLyBILVx1MDNCMSBpbiB0aGUgdG9wIE9ic2VydmF0b3J5IGJhciB0byByZXZlYWwgaGlkZGVuIGR1c3QgYW5kIHN1cGVyd2luZCBwbGFzbWEuJyxcbiAgICBoaWdobGlnaHRDb250cm9sOiAnc3BlY3RydW0nLFxuICAgIGNvbmNlcHRUb1VubG9jazogJ3NwZWN0cnVtX3ZpZXcnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RW50cnk+ID0ge1xuICBnYXNfaW5mbG93OiB7XG4gICAgaWQ6ICdnYXNfaW5mbG93JyxcbiAgICB0aXRsZTogJ0Nvc21pYyBHYXMgSW5mbG93JyxcbiAgICB0YWc6ICdGVUVMIEZPUiBTVEFSUycsXG4gICAgc3VtbWFyeTpcbiAgICAgICdHYWxheGllcyBhcmUgbGlrZSBnaWFudCBsaXZpbmcgZWNvc3lzdGVtcyBwb3dlcmVkIGJ5IGNvbGQgaHlkcm9nZW4gZ2FzLiBGcmVzaCBnYXMgZmxvd3MgaW50byB0aGUgZ2FsYXh5IGRpc2sgYW5kIGJ1aWxkcyB1cCBHYXMgUHJlc3N1cmUgYXQgdGhlIGNvcmUuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQXN0cm9ub21lcnMgbWVhc3VyZSBjb2xkIG1vbGVjdWxhciBoeWRyb2dlbiAoSFx1MjA4MikgZmxvd2luZyBpbnRvIGdhbGF4aWVzIHVzaW5nIHJhZGlvIHRlbGVzY29wZXMuIFdpdGhvdXQgZnJlc2ggZ2FzLCBhIGdhbGF4eSBydW5zIG91dCBvZiBmdWVsIHRvIG1ha2UgbmV3IHN0YXJzIScsXG4gICAgdGlwOiAnS2VlcCBHYXMgUHJlc3N1cmUgbmVhciA0MFx1MjAxMzY4JSBmb3Igc3RlYWR5IHN0YXJiaXJ0aC4gQWJvdmUgODUlLCBwcmVzc3VyZSBiZWNvbWVzIGV4cGxvc2l2ZSEnLFxuICAgIGFjY2VudDogJyMzOGJkZjgnLFxuICB9LFxuICBzdGVsbGFyX251cnNlcnk6IHtcbiAgICBpZDogJ3N0ZWxsYXJfbnVyc2VyeScsXG4gICAgdGl0bGU6ICdTdGVsbGFyIE51cnNlcnknLFxuICAgIHRhZzogJ1NUQVJCSVJUSCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdXaGVuIGRlbnNlIGNsb3VkcyBvZiBnYXMgY29sbGFwc2UgdW5kZXIgZ3Jhdml0eSwgdGhleSBpZ25pdGUgaW50byBhIFN0ZWxsYXIgTnVyc2VyeVx1MjAxNGEgYmxhemluZyBjbHVzdGVyIG9mIGh1bmRyZWRzIG9mIG5ld2Jvcm4gYmx1ZS13aGl0ZSBzdGFycy4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdUaGUgQ2lnYXIgR2FsYXh5IChNODIpIGNvbnRhaW5zIHN1cGVyIHN0YXIgY2x1c3RlcnMgb3ZlciAxMDAgdGltZXMgbW9yZSBtYXNzaXZlIHRoYW4gbm9ybWFsIGNsdXN0ZXJzIGluIG91ciBNaWxreSBXYXkuJyxcbiAgICB0aXA6ICdJZ25pdGluZyBudXJzZXJpZXMgY29udmVydHMgZXhjZXNzIGdhcyBpbnRvIFN0YXJidXJzdCBSYXRlIGFuZCBTY29yZVx1MjAxNGJ1dCBtYXNzaXZlIHN0YXJzIGFsc28gbGl2ZSBmYXN0IGFuZCBzb29uIHRyaWdnZXIgU3VwZXJub3ZhIEZlZWRiYWNrIScsXG4gICAgYWNjZW50OiAnIzYwYTVmYScsXG4gIH0sXG4gIG1hZ25ldGljX3NpZnRlcjoge1xuICAgIGlkOiAnbWFnbmV0aWNfc2lmdGVyJyxcbiAgICB0aXRsZTogJ01hZ25ldGljIFNpZnRlcicsXG4gICAgdGFnOiAnQ09OVEFJTk1FTlQgVE9PTCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdZb3VyIG9yYml0YWwgTWFnbmV0aWMgU2lmdGVyIGNoYW5uZWxzIHJvZ3VlIGdhcyBwb2NrZXRzIHNhZmVseSBvdXQgb2YgdGhlIGdhbGFjdGljIGNvcmUgYW5kIGludG8gZGVlcCBzcGFjZSBiZWZvcmUgcHJlc3N1cmUgcGVha3MuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnSW4gcmVhbCBnYWxheGllcywgbWFnbmV0aWMgZmllbGRzIHRocmVhZCB0aHJvdWdoIGlvbml6ZWQgZ2FzIGNsb3VkcywgZ3VpZGluZyBob3cgcGxhc21hIG1vdmVzIGFuZCBlc2NhcGVzIGFsb25nIGdhbGFjdGljIGhhbG9zLicsXG4gICAgdGlwOiAnQ2xpY2sgb3IgdG91Y2ggYW5kIGRyYWcgYWNyb3NzIGJyaWdodCBnYXMgcG9ja2V0cyBpbiB0aGUgZGlzayB3aGVuZXZlciBHYXMgUHJlc3N1cmUgY2xpbWJzIHRvbyBoaWdoIScsXG4gICAgYWNjZW50OiAnIzJkZDRiZicsXG4gIH0sXG4gIHNwZWN0cnVtX3ZpZXc6IHtcbiAgICBpZDogJ3NwZWN0cnVtX3ZpZXcnLFxuICAgIHRpdGxlOiAnTXVsdGktV2F2ZWxlbmd0aCBBc3Ryb25vbXknLFxuICAgIHRhZzogJ1JFQUwgT0JTRVJWQVRPUlknLFxuICAgIHN1bW1hcnk6XG4gICAgICAnUmVhbCBhc3Ryb25vbWVycyBsb29rIGJleW9uZCBWaXNpYmxlIGxpZ2h0ISBJbmZyYXJlZCBzZWVzIHRocm91Z2ggdGhpY2sgZHVzdCB0byBzcG90IHdhcm0gZ2FzIGNsb3Vkcywgd2hpbGUgWC1SYXkgJiBILVx1MDNCMSByZXZlYWwgbWlsbGlvbi1kZWdyZWUgc3VwZXJ3aW5kIHBsYXNtYS4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdOQVNBIGNvbWJpbmVkIEh1YmJsZSAoVmlzaWJsZSksIFNwaXR6ZXIvV2ViYiAoSW5mcmFyZWQpLCBhbmQgQ2hhbmRyYSAoWC1SYXkpIGltYWdlcyBvZiBNODIgdG8gbWFwIGl0cyBmdWxsIHN0YXJidXJzdCBlbmdpbmUuJyxcbiAgICB0aXA6ICdVc2UgSW5mcmFyZWQgdG8gc3BvdCBoaWRkZW4gcm9ndWUgZ2FzIHBvY2tldHMgY2xlYXJseSwgYW5kIFgtUmF5IC8gSC1cdTAzQjEgdG8gbW9uaXRvciBTdXBlcm5vdmEgRmVlZGJhY2sgc2hvY2t3YXZlcy4nLFxuICAgIGFjY2VudDogJyNhNzhiZmEnLFxuICB9LFxuICB0aWRhbF9ncmF2aXR5OiB7XG4gICAgaWQ6ICd0aWRhbF9ncmF2aXR5JyxcbiAgICB0aXRsZTogJ1RpZGFsIEdyYXZpdHkgU3VyZ2UgKE04MSBGbHlieSknLFxuICAgIHRhZzogJ0NPU01JQyBFTkNPVU5URVInLFxuICAgIHN1bW1hcnk6XG4gICAgICAnV2hlbiBuZWFyYnkgc3BpcmFsIGdhbGF4eSBNODEgc3dpbmdzIHBhc3QsIGl0cyBncmF2aXR5IHR1Z3Mgb24gb3VyIGdhbGF4eVx1MjAxOXMgZ2FzXHUyMDE0c2xhbW1pbmcgY2xvdWRzIGlud2FyZCBhbmQgY2F1c2luZyBhIHN1ZGRlbiBzdXJnZSBpbiBHYXMgUHJlc3N1cmUhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUm91Z2hseSAxMDAgbWlsbGlvbiB5ZWFycyBhZ28sIGEgY2xvc2UgZmx5YnkgYnkgTTgxIHRyaWdnZXJlZCBNODJcdTIwMTlzIHJlYWwtbGlmZSBzdGFyYnVyc3QgZXhwbG9zaW9uXHUyMDE0bWFraW5nIGl0IGZvcm0gc3RhcnMgMTBcdTAwRDcgZmFzdGVyIHRoYW4gdGhlIE1pbGt5IFdheS4nLFxuICAgIHRpcDogJ0xvd2VyIEdhcyBJbmZsb3cgYW5kIHN3ZWVwIHdpdGggdGhlIE1hZ25ldGljIFNpZnRlciB3aGlsZSBNODEgaXMgcGFzc2luZyBjbG9zZSEnLFxuICAgIGFjY2VudDogJyNmYmJmMjQnLFxuICB9LFxuICBzdGFyYnVyc3Q6IHtcbiAgICBpZDogJ3N0YXJidXJzdCcsXG4gICAgdGl0bGU6ICcxMFx1MDBENyBTdGFyYnVyc3QgQm9vbScsXG4gICAgdGFnOiAnRVhUUkVNRSBTVEFSQklSVEgnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQSBTdGFyYnVyc3QgaGFwcGVucyB3aGVuIGEgZ2FsYXh5IGZvcm1zIG5ldyBzdGFycyBhdCAxMCB0aW1lcyBpdHMgbm9ybWFsIHBhY2UhIFRoZSBkaXNrIGJsYXplcyB3aXRoIHNhcHBoaXJlLWJsdWUgT0Igc3RhciBjbHVzdGVycy4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdXaGlsZSB0aGUgTWlsa3kgV2F5IG1ha2VzIH4xXHUyMDEzMiBTdW4tc2l6ZWQgc3RhcnMgcGVyIHllYXIsIE04Mlx1MjAxOXMgY29yZSBjaHVybnMgb3V0IHJvdWdobHkgMTAgc29sYXIgbWFzc2VzIG9mIG5ldyBzdGFycyBldmVyeSBzaW5nbGUgeWVhci4nLFxuICAgIHRpcDogJ0hpZ2ggU3RhcmJ1cnN0IFJhdGUgZWFybnMgaHVnZSBFY29zeXN0ZW0gU2NvcmVcdTIwMTRqdXN0IHdhdGNoIFN1cGVybm92YSBGZWVkYmFjayBzbyBpdCBkb2VzIG5vdCBib2lsIG92ZXIhJyxcbiAgICBhY2NlbnQ6ICcjMzhiZGY4JyxcbiAgfSxcbiAgc3VwZXJub3ZhX2ZlZWRiYWNrOiB7XG4gICAgaWQ6ICdzdXBlcm5vdmFfZmVlZGJhY2snLFxuICAgIHRpdGxlOiAnU3VwZXJub3ZhIEZlZWRiYWNrJyxcbiAgICB0YWc6ICdTRUxGLVJFR1VMQVRJT04nLFxuICAgIHN1bW1hcnk6XG4gICAgICAnR2lhbnQgbmV3Ym9ybiBzdGFycyBidXJuIGJyaWdodCBhbmQgZGllIHlvdW5nIGluIGZpZXJ5IFN1cGVybm92YSBleHBsb3Npb25zLiBPdmVybGFwcGluZyBzaG9ja3dhdmVzIGhlYXQgdGhlIGNvcmUgYW5kIHB1c2ggYmFjayBhZ2FpbnN0IGluY29taW5nIGdhcy4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdJbiBNODJcdTIwMTlzIHN0YXJidXJzdCBjb3JlLCBhIG1hc3NpdmUgc3RhciBleHBsb2RlcyBhcyBhIHN1cGVybm92YSByb3VnaGx5IG9uY2UgZXZlcnkgMTAgdG8gMzAgeWVhcnMhJyxcbiAgICB0aXA6ICdNb2RlcmF0ZSBTdXBlcm5vdmEgRmVlZGJhY2sgaXMgaGVhbHRoeSwgYnV0IGlmIEdhcyBQcmVzc3VyZSBvciBGZWVkYmFjayBoaXRzIGNyaXRpY2FsIGxldmVscywgYSBCbG93b3V0IGVydXB0cyEnLFxuICAgIGFjY2VudDogJyNmYjkyM2MnLFxuICB9LFxuICBiaXBvbGFyX3N1cGVyd2luZDoge1xuICAgIGlkOiAnYmlwb2xhcl9zdXBlcndpbmQnLFxuICAgIHRpdGxlOiAnQ3JpbXNvbiBCaXBvbGFyIFN1cGVyd2luZHMnLFxuICAgIHRhZzogJ0dBTEFDVElDIEZPVU5UQUlOJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1doZW4gZ2FzIHByZXNzdXJlIG92ZXJsb2Fkcywgb3ZlcmxhcHBpbmcgc3VwZXJub3ZhZSBibG93IGdpYW50IGNyaW1zb24gZ2FzIGZvdW50YWlucyBzdHJhaWdodCBvdXQgdGhlIHRvcCBhbmQgYm90dG9tIG9mIHRoZSBnYWxheHkgZGlzayBhdCBtaWxsaW9ucyBvZiBtaWxlcyBwZXIgaG91ciEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdNODJcdTIwMTlzIGljb25pYyByZWQgSC1hbHBoYSBwbHVtZXMgc3RyZXRjaCBvdmVyIDIwLDAwMCBsaWdodC15ZWFycyBhYm92ZSBhbmQgYmVsb3cgaXRzIGRpc2tcdTIwMTR2aXNpYmxlIGFzIGdsb3dpbmcgY3JpbXNvbiBoeWRyb2dlbiBmaWxhbWVudHMuJyxcbiAgICB0aXA6ICdTaWZ0IHJvZ3VlIGdhcyBhbmQgZGlhbCBkb3duIEdhcyBJbmZsb3cgaW1tZWRpYXRlbHkgdG8gY2FsbSB0aGUgY3JpbXNvbiBjb3JlIGdsYXJlIGFuZCBzYXZlIEVjb3N5c3RlbSBTdGFiaWxpdHkuJyxcbiAgICBhY2NlbnQ6ICcjZjQzZjVlJyxcbiAgfSxcbiAgcXVlbmNoaW5nOiB7XG4gICAgaWQ6ICdxdWVuY2hpbmcnLFxuICAgIHRpdGxlOiAnU3RhcmJpcnRoIFF1ZW5jaGluZycsXG4gICAgdGFnOiAnRUNPU1lTVEVNIFNIVVRET1dOJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0FmdGVyIGEgbWFzc2l2ZSBTdXBlcm5vdmEgQmxvd291dCBibGFzdHMgYXdheSB0aGUgY29yZVx1MjAxOXMgZ2FzLCB0aGUgZ2FsYXh5IGlzIHRlbXBvcmFyaWx5IFwicXVlbmNoZWRcIlx1MjAxNHRvbyBlbXB0eSBhbmQgdHVyYnVsZW50IHRvIGJpcnRoIG5ldyBzdGFycy4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdHYWxhY3RpYyBzdXBlcndpbmRzIGFyZSBuYXR1cmVcdTIwMTlzIHRoZXJtb3N0YXQ6IGJ5IGJsb3dpbmcgZ2FzIG91dCBpbnRvIGludGVyZ2FsYWN0aWMgc3BhY2UsIHN0YXJidXJzdCBnYWxheGllcyBldmVudHVhbGx5IHNodXQgZG93biB0aGVpciBvd24gc3RhciBmb3JtYXRpb24uJyxcbiAgICB0aXA6ICdEdXJpbmcgUXVlbmNoaW5nLCByYWlzZSBHYXMgSW5mbG93IGdlbnRseSBzbyBmcmVzaCBoeWRyb2dlbiBjYW4gcmVmaWxsIHRoZSBkaXNrIGFuZCByZXN0YXJ0IHRoZSBjeWNsZSEnLFxuICAgIGFjY2VudDogJyNlODc5ZjknLFxuICB9LFxuICBlcXVpbGlicml1bToge1xuICAgIGlkOiAnZXF1aWxpYnJpdW0nLFxuICAgIHRpdGxlOiAnQ29zbWljIEVjb3N5c3RlbSBCYWxhbmNlJyxcbiAgICB0YWc6ICcxLjAwIEJJTExJT04gWUVBUlMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQnkgYmFsYW5jaW5nIGdhcyBpbmZsb3csIHN0ZWxsYXIgbnVyc2VyaWVzLCBhbmQgc3VwZXJub3ZhIHdpbmRzLCB5b3Uga2VwdCB0aGUgZ2FsYXh5IHRocml2aW5nIGFjcm9zcyBhIGZ1bGwgYmlsbGlvbiB5ZWFycyBvZiBjb3NtaWMgZXZvbHV0aW9uIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0FzdHJvcGh5c2ljaXN0cyBjYWxsIHRoaXMgdGhlIFwiYmFyeW9uIGN5Y2xlXCJcdTIwMTR0aGUgZ3JhbmQgcmVjeWNsaW5nIGxvb3Agb2YgZ2FzLCBzdGFycywgYW5kIHN1cGVyd2luZHMgdGhhdCBzaGFwZXMgZXZlcnkgZ2FsYXh5IGluIHRoZSB1bml2ZXJzZS4nLFxuICAgIHRpcDogJ1lvdSBjYW4ga2VlcCBleHBsb3JpbmcgaW4gRW5kbGVzcyBPYnNlcnZhdG9yeSBNb2RlIG9yIHN0YXJ0IGEgZnJlc2ggc2ltdWxhdGlvbiBhbnl0aW1lLicsXG4gICAgYWNjZW50OiAnIzM0ZDM5OScsXG4gIH0sXG59O1xuIiwgImltcG9ydCB7IENPTkNFUFRTLCBFUkFfTEFCRUxTLCBQUk9MT0dVRV9TVEVQUyB9IGZyb20gJy4vZWR1Y2F0aW9uJztcbmltcG9ydCB7IEdhbGF4eVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQ29zbWljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENvbmNlcHRJZCwgU2ltU3RhdGUsIFNwZWN0cnVtTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgT2JzZXJ2YXRvcnlVSSB7XG4gIHByaXZhdGUgc2ltOiBHYWxheHlTaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvOiBDb3NtaWNBdWRpbztcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBmaWVsZEd1aWRlT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RHYW1lcGFkUG9sbCA9IDA7XG5cbiAgLy8gUm9vdCBvdmVybGF5c1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZE92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmaWVsZEd1aWRlTW9kYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRNb2RhbCE6IEhUTUxFbGVtZW50O1xuXG4gIC8vIFRvcCBiYXJcbiAgcHJpdmF0ZSBlcmFUaXRsZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2xvY2tUZXh0RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbG9ja0JhckZpbGwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZVZhbEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3BlZWRCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBwYXVzZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBndWlkZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHNwZWN0cnVtQnRucyE6IE5vZGVMaXN0T2Y8SFRNTEJ1dHRvbkVsZW1lbnQ+O1xuXG4gIC8vIFRlbGVtZXRyeSAmIFByb2xvZ3VlXG4gIHByaXZhdGUgdGVsZW1ldHJ5UGFuZWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0ZWxCYW5kRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0ZWxTZnJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRlbFRlbXBFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRlbFdpbmRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByb2xvZ3VlQmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvbG9ndWVUaXRsZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvbG9ndWVEZXNjRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwcm9sb2d1ZVNraXBCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBhbGVydEJhbm5lciE6IEhUTUxFbGVtZW50O1xuXG4gIC8vIEJvdHRvbSBkZWNrOiBNZXRlcnMgJiBDb250cm9sc1xuICBwcml2YXRlIG1ldGVyUHJlc3N1cmVGaWxsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0ZXJQcmVzc3VyZVZhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1ldGVyU3RhcmJ1cnN0RmlsbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1ldGVyU3RhcmJ1cnN0VmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0ZXJGZWVkYmFja0ZpbGwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtZXRlckZlZWRiYWNrVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0ZXJTdGFiaWxpdHlGaWxsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0ZXJTdGFiaWxpdHlWYWwhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGluZmxvd1NsaWRlciE6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5mbG93VmFsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbmZsb3dNaW51c0J0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGluZmxvd1BsdXNCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBudXJzZXJ5QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbnVyc2VyeUJ0bkxhYmVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2lmdGVySGludEVsITogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gQ29uY2VwdCBtb2RhbCBmaWVsZHNcbiAgcHJpdmF0ZSBjb25jZXB0VGFnRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRTdW1tYXJ5RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0UmVhbFdvcmxkRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGlwRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0Q29udGludWVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBGaWVsZCBndWlkZSBsaXN0XG4gIHByaXZhdGUgZmllbGRHdWlkZUxpc3RFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZpZWxkR3VpZGVDbG9zZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIEVuZCBtb2RhbCBmaWVsZHNcbiAgcHJpdmF0ZSBlbmRCYWRnZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kVGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZFN1YnRpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRTdGF0c0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kQ29udGludWVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRSZXN0YXJ0QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gVGl0bGUgYnV0dG9uc1xuICBwcml2YXRlIHN0YXJ0QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRRdWlja0J0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpdGxlSGlnaFNjb3JlRWwhOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihzaW06IEdhbGF4eVNpbXVsYXRpb24sIGF1ZGlvOiBDb3NtaWNBdWRpbykge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLmJpbmRFbGVtZW50cygpO1xuICAgIHRoaXMuYXR0YWNoRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jVUkodGhpcy5zaW0uc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBxPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oaWQ6IHN0cmluZyk6IFQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBVSSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBlbCBhcyBUO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRWxlbWVudHMoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLnEoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmh1ZE92ZXJsYXkgPSB0aGlzLnEoJ2h1ZC1vdmVybGF5Jyk7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwgPSB0aGlzLnEoJ2NvbmNlcHQtbW9kYWwnKTtcbiAgICB0aGlzLmZpZWxkR3VpZGVNb2RhbCA9IHRoaXMucSgnZmllbGQtZ3VpZGUtbW9kYWwnKTtcbiAgICB0aGlzLmVuZE1vZGFsID0gdGhpcy5xKCdlbmQtbW9kYWwnKTtcblxuICAgIHRoaXMuc3RhcnRCdG4gPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3RhcnQnKTtcbiAgICB0aGlzLnN0YXJ0UXVpY2tCdG4gPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3RhcnQtcXVpY2snKTtcbiAgICB0aGlzLnRpdGxlSGlnaFNjb3JlRWwgPSB0aGlzLnEoJ3RpdGxlLWhpZ2hzY29yZScpO1xuXG4gICAgdGhpcy5lcmFUaXRsZUVsID0gdGhpcy5xKCdlcmEtdGl0bGUnKTtcbiAgICB0aGlzLmNsb2NrVGV4dEVsID0gdGhpcy5xKCdjbG9jay10ZXh0Jyk7XG4gICAgdGhpcy5jbG9ja0JhckZpbGwgPSB0aGlzLnEoJ2Nsb2NrLWJhci1maWxsJyk7XG4gICAgdGhpcy5zY29yZVZhbEVsID0gdGhpcy5xKCdzY29yZS12YWwnKTtcbiAgICB0aGlzLnNwZWVkQnRuID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXNwZWVkJyk7XG4gICAgdGhpcy5wYXVzZUJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1wYXVzZScpO1xuICAgIHRoaXMubXV0ZUJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1tdXRlJyk7XG4gICAgdGhpcy5ndWlkZUJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1ndWlkZScpO1xuICAgIHRoaXMuc3BlY3RydW1CdG5zID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXNwZWN0cnVtXScpO1xuXG4gICAgdGhpcy50ZWxlbWV0cnlQYW5lbCA9IHRoaXMucSgndGVsZW1ldHJ5LXBhbmVsJyk7XG4gICAgdGhpcy50ZWxCYW5kRWwgPSB0aGlzLnEoJ3RlbC1iYW5kJyk7XG4gICAgdGhpcy50ZWxTZnJFbCA9IHRoaXMucSgndGVsLXNmcicpO1xuICAgIHRoaXMudGVsVGVtcEVsID0gdGhpcy5xKCd0ZWwtdGVtcCcpO1xuICAgIHRoaXMudGVsV2luZEVsID0gdGhpcy5xKCd0ZWwtd2luZCcpO1xuXG4gICAgdGhpcy5wcm9sb2d1ZUJhbm5lciA9IHRoaXMucSgncHJvbG9ndWUtYmFubmVyJyk7XG4gICAgdGhpcy5wcm9sb2d1ZVRpdGxlRWwgPSB0aGlzLnEoJ3Byb2xvZ3VlLXRpdGxlJyk7XG4gICAgdGhpcy5wcm9sb2d1ZURlc2NFbCA9IHRoaXMucSgncHJvbG9ndWUtZGVzYycpO1xuICAgIHRoaXMucHJvbG9ndWVTa2lwQnRuID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXNraXAtcHJvbG9ndWUnKTtcbiAgICB0aGlzLmFsZXJ0QmFubmVyID0gdGhpcy5xKCdhbGVydC1iYW5uZXInKTtcblxuICAgIHRoaXMubWV0ZXJQcmVzc3VyZUZpbGwgPSB0aGlzLnEoJ21ldGVyLXByZXNzdXJlLWZpbGwnKTtcbiAgICB0aGlzLm1ldGVyUHJlc3N1cmVWYWwgPSB0aGlzLnEoJ21ldGVyLXByZXNzdXJlLXZhbCcpO1xuICAgIHRoaXMubWV0ZXJTdGFyYnVyc3RGaWxsID0gdGhpcy5xKCdtZXRlci1zdGFyYnVyc3QtZmlsbCcpO1xuICAgIHRoaXMubWV0ZXJTdGFyYnVyc3RWYWwgPSB0aGlzLnEoJ21ldGVyLXN0YXJidXJzdC12YWwnKTtcbiAgICB0aGlzLm1ldGVyRmVlZGJhY2tGaWxsID0gdGhpcy5xKCdtZXRlci1mZWVkYmFjay1maWxsJyk7XG4gICAgdGhpcy5tZXRlckZlZWRiYWNrVmFsID0gdGhpcy5xKCdtZXRlci1mZWVkYmFjay12YWwnKTtcbiAgICB0aGlzLm1ldGVyU3RhYmlsaXR5RmlsbCA9IHRoaXMucSgnbWV0ZXItc3RhYmlsaXR5LWZpbGwnKTtcbiAgICB0aGlzLm1ldGVyU3RhYmlsaXR5VmFsID0gdGhpcy5xKCdtZXRlci1zdGFiaWxpdHktdmFsJyk7XG5cbiAgICB0aGlzLmluZmxvd1NsaWRlciA9IHRoaXMucTxIVE1MSW5wdXRFbGVtZW50PignaW5mbG93LXNsaWRlcicpO1xuICAgIHRoaXMuaW5mbG93VmFsRWwgPSB0aGlzLnEoJ2luZmxvdy12YWwnKTtcbiAgICB0aGlzLmluZmxvd01pbnVzQnRuID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWluZmxvdy1taW51cycpO1xuICAgIHRoaXMuaW5mbG93UGx1c0J0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1pbmZsb3ctcGx1cycpO1xuICAgIHRoaXMubnVyc2VyeUJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1udXJzZXJ5Jyk7XG4gICAgdGhpcy5udXJzZXJ5QnRuTGFiZWwgPSB0aGlzLnEoJ2J0bi1udXJzZXJ5LWxhYmVsJyk7XG4gICAgdGhpcy5zaWZ0ZXJIaW50RWwgPSB0aGlzLnEoJ3NpZnRlci1oaW50Jyk7XG5cbiAgICB0aGlzLmNvbmNlcHRUYWdFbCA9IHRoaXMucSgnY29uY2VwdC10YWcnKTtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZUVsID0gdGhpcy5xKCdjb25jZXB0LXRpdGxlJyk7XG4gICAgdGhpcy5jb25jZXB0U3VtbWFyeUVsID0gdGhpcy5xKCdjb25jZXB0LXN1bW1hcnknKTtcbiAgICB0aGlzLmNvbmNlcHRSZWFsV29ybGRFbCA9IHRoaXMucSgnY29uY2VwdC1yZWFsd29ybGQnKTtcbiAgICB0aGlzLmNvbmNlcHRUaXBFbCA9IHRoaXMucSgnY29uY2VwdC10aXAnKTtcbiAgICB0aGlzLmNvbmNlcHRDb250aW51ZUJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jb25jZXB0LWNvbnRpbnVlJyk7XG5cbiAgICB0aGlzLmZpZWxkR3VpZGVMaXN0RWwgPSB0aGlzLnEoJ2ZpZWxkLWd1aWRlLWxpc3QnKTtcbiAgICB0aGlzLmZpZWxkR3VpZGVDbG9zZUJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1ndWlkZS1jbG9zZScpO1xuXG4gICAgdGhpcy5lbmRCYWRnZUVsID0gdGhpcy5xKCdlbmQtYmFkZ2UnKTtcbiAgICB0aGlzLmVuZFRpdGxlRWwgPSB0aGlzLnEoJ2VuZC10aXRsZScpO1xuICAgIHRoaXMuZW5kU3VidGl0bGVFbCA9IHRoaXMucSgnZW5kLXN1YnRpdGxlJyk7XG4gICAgdGhpcy5lbmRTdGF0c0VsID0gdGhpcy5xKCdlbmQtc3RhdHMnKTtcbiAgICB0aGlzLmVuZENvbnRpbnVlQnRuID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWVuZC1jb250aW51ZScpO1xuICAgIHRoaXMuZW5kUmVzdGFydEJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1lbmQtcmVzdGFydCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBhdHRhY2hFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNpbS5zdGFydE5ld0dhbWUoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zdGFydFF1aWNrQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0TmV3R2FtZSh0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5mbG93U2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zaW0uc2V0R2FzSW5mbG93KE51bWJlcih0aGlzLmluZmxvd1NsaWRlci52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbmZsb3dNaW51c0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNpbS5udWRnZUdhc0luZmxvdygtMTApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbmZsb3dQbHVzQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLm51ZGdlR2FzSW5mbG93KDEwKTtcbiAgICB9KTtcblxuICAgIHRoaXMubnVyc2VyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICghdGhpcy5zaW0udHJpZ2dlck51cnNlcnkoKSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlBbGVydCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5zcGVjdHJ1bUJ0bnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgY29uc3QgbW9kZSA9IGJ0bi5kYXRhc2V0LnNwZWN0cnVtIGFzIFNwZWN0cnVtTW9kZTtcbiAgICAgICAgaWYgKG1vZGUpIHRoaXMuc2ltLnNldFNwZWN0cnVtKG1vZGUpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNwZWVkQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLnNldFNpbVNwZWVkKHRoaXMuc2ltLnN0YXRlLnNpbVNwZWVkID09PSAxID8gMiA6IDEpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wYXVzZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNpbS50b2dnbGVQYXVzZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdBdWRpbyc7XG4gICAgICB0aGlzLm11dGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZ3VpZGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuRmllbGRHdWlkZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5maWVsZEd1aWRlQ2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUZpZWxkR3VpZGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucHJvbG9ndWVTa2lwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLnNraXBQcm9sb2d1ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jb25jZXB0Q29udGludWVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaW0uZGlzbWlzc0NvbmNlcHQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZW5kQ29udGludWVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaW0uY29udGludWVFbmRsZXNzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVuZFJlc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaW0uc3RhcnROZXdHYW1lKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnJlcGVhdCAmJiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0tleVAnKSkgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLnNpbS5zdGFydE5ld0dhbWUoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLmFjdGl2ZUNvbmNlcHQgJiYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRXNjYXBlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnNpbS5kaXNtaXNzQ29uY2VwdCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmZpZWxkR3VpZGVPcGVuICYmIGUuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5jbG9zZUZpZWxkR3VpZGUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgc3dpdGNoIChlLmNvZGUpIHtcbiAgICAgICAgY2FzZSAnQXJyb3dVcCc6XG4gICAgICAgIGNhc2UgJ0tleVcnOlxuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNpbS5udWRnZUdhc0luZmxvdyg2KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnQXJyb3dEb3duJzpcbiAgICAgICAgY2FzZSAnS2V5Uyc6XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2ltLm51ZGdlR2FzSW5mbG93KC02KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnU3BhY2UnOlxuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNpbS50cmlnZ2VyTnVyc2VyeSgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdEaWdpdDEnOlxuICAgICAgICAgIHRoaXMuc2ltLnNldFNwZWN0cnVtKCd2aXNpYmxlJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ0RpZ2l0Mic6XG4gICAgICAgICAgdGhpcy5zaW0uc2V0U3BlY3RydW0oJ2luZnJhcmVkJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ0RpZ2l0Myc6XG4gICAgICAgICAgdGhpcy5zaW0uc2V0U3BlY3RydW0oJ3hyYXknKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnS2V5UCc6XG4gICAgICAgICAgdGhpcy5zaW0udG9nZ2xlUGF1c2UoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnS2V5TSc6IHtcbiAgICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdBdWRpbyc7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFNpbXVsYXRpb24gbGlzdGVuZXJzXG4gICAgdGhpcy5zaW0ub24oJ3N0YXRlQ2hhbmdlZCcsIChzdCkgPT4gdGhpcy5zeW5jVUkoc3QpKTtcbiAgICB0aGlzLnNpbS5vbigndmljdG9yeScsICgpID0+IHRoaXMuYXVkaW8ucGxheVZpY3RvcnkoKSk7XG4gICAgdGhpcy5zaW0ub24oJ2FsZXJ0JywgKF9tc2csIGxldmVsKSA9PiB7XG4gICAgICBpZiAobGV2ZWwgPT09ICdkYW5nZXInKSB0aGlzLmF1ZGlvLnBsYXlBbGVydCgpO1xuICAgIH0pO1xuXG4gICAgLy8gVXBkYXRlIHBvaW50ZXIgaGludCBpZiB0b3VjaCBvY2N1cnNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAgICd0b3VjaHN0YXJ0JyxcbiAgICAgICgpID0+IHtcbiAgICAgICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB0cnVlO1xuICAgICAgICB0aGlzLnN5bmNVSSh0aGlzLnNpbS5zdGF0ZSk7XG4gICAgICB9LFxuICAgICAgeyBwYXNzaXZlOiB0cnVlLCBvbmNlOiB0cnVlIH1cbiAgICApO1xuICB9XG5cbiAgcHVibGljIHBvbGxHYW1lcGFkKG5vd01zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RHYW1lcGFkUG9sbCA8IDEyMCkgcmV0dXJuO1xuICAgIHRoaXMubGFzdEdhbWVwYWRQb2xsID0gbm93TXM7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnNpbS5zdGF0ZS5hY3RpdmVDb25jZXB0KSB7XG4gICAgICAgIGNvbnN0IGF4aXNZID0gcGFkLmF4ZXNbMV0gPz8gMDtcbiAgICAgICAgaWYgKE1hdGguYWJzKGF4aXNZKSA+IDAuMzUpIHtcbiAgICAgICAgICB0aGlzLnNpbS5udWRnZUdhc0luZmxvdyhheGlzWSA8IDAgPyA1IDogLTUpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkge1xuICAgICAgICAgIHRoaXMuc2ltLnRyaWdnZXJOdXJzZXJ5KCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zaW0uc3RhdGUuYWN0aXZlQ29uY2VwdCAmJiBwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkge1xuICAgICAgICB0aGlzLnNpbS5kaXNtaXNzQ29uY2VwdCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb3BlbkZpZWxkR3VpZGUoKTogdm9pZCB7XG4gICAgdGhpcy5maWVsZEd1aWRlT3BlbiA9IHRydWU7XG4gICAgdGhpcy5zaW0uc2V0UGF1c2VkKHRydWUpO1xuICAgIHRoaXMuZmllbGRHdWlkZUxpc3RFbC5pbm5lckhUTUwgPSAnJztcblxuICAgIGNvbnN0IGFsbElkcyA9IE9iamVjdC5rZXlzKENPTkNFUFRTKSBhcyBDb25jZXB0SWRbXTtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIGFsbElkcykge1xuICAgICAgY29uc3QgZW50cnkgPSBDT05DRVBUU1tpZF07XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHRoaXMuc2ltLnN0YXRlLnVubG9ja2VkQ29uY2VwdHMuaW5jbHVkZXMoaWQpO1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgZ3VpZGUtY2FyZCAke3VubG9ja2VkID8gJ3VubG9ja2VkJyA6ICdsb2NrZWQnfWA7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IHVubG9ja2VkXG4gICAgICAgID8gYDxkaXYgY2xhc3M9XCJndWlkZS1jYXJkLWhlYWRcIj48c3BhbiBjbGFzcz1cImd1aWRlLXRhZ1wiIHN0eWxlPVwiY29sb3I6JHtlbnRyeS5hY2NlbnR9XCI+JHtlbnRyeS50YWd9PC9zcGFuPjxoND4ke2VudHJ5LnRpdGxlfTwvaDQ+PC9kaXY+XG4gICAgICAgICAgIDxwPiR7ZW50cnkuc3VtbWFyeX08L3A+XG4gICAgICAgICAgIDxwIGNsYXNzPVwiZ3VpZGUtcndcIj48c3Ryb25nPlJlYWwgQXN0cm9ub215Ojwvc3Ryb25nPiAke2VudHJ5LnJlYWxXb3JsZH08L3A+YFxuICAgICAgICA6IGA8ZGl2IGNsYXNzPVwiZ3VpZGUtY2FyZC1oZWFkXCI+PHNwYW4gY2xhc3M9XCJndWlkZS10YWdcIj5VTkRJU0NPVkVSRUQ8L3NwYW4+PGg0PkxvY2tlZCBDb3NtaWMgUGhlbm9tZW5vbjwvaDQ+PC9kaXY+XG4gICAgICAgICAgIDxwPktlZXAgcmVndWxhdGluZyB0aGUgZ2FsYXh5IGFjcm9zcyBjb3NtaWMgZXJhcyB0byBkaXNjb3ZlciB0aGlzIGNvbmNlcHQuPC9wPmA7XG4gICAgICB0aGlzLmZpZWxkR3VpZGVMaXN0RWwuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuXG4gICAgdGhpcy5maWVsZEd1aWRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlRmllbGRHdWlkZSgpOiB2b2lkIHtcbiAgICB0aGlzLmZpZWxkR3VpZGVPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5maWVsZEd1aWRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnNpbS5zdGF0ZS5hY3RpdmVDb25jZXB0KSB7XG4gICAgICB0aGlzLnNpbS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZm9ybWF0Q29zbWljVGltZShteXI6IG51bWJlcik6IHN0cmluZyB7XG4gICAgaWYgKG15ciA+PSAxMDAwKSB7XG4gICAgICByZXR1cm4gYCR7KG15ciAvIDEwMDApLnRvRml4ZWQoMil9IEd5cmA7XG4gICAgfVxuICAgIHJldHVybiBgJHtNYXRoLmZsb29yKG15cil9IE15cmA7XG4gIH1cblxuICBwcml2YXRlIHN5bmNVSShzdDogU2ltU3RhdGUpOiB2b2lkIHtcbiAgICAvLyAxLiBTY3JlZW4gdmlzaWJpbGl0eVxuICAgIGNvbnN0IGlzVGl0bGUgPSBzdC5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3QgaXNFbmQgPSBzdC5zY3JlZW4gPT09ICd2aWN0b3J5JyB8fCBzdC5zY3JlZW4gPT09ICdnYW1lb3Zlcic7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5odWRPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzRW5kKTtcblxuICAgIGlmIChpc1RpdGxlKSB7XG4gICAgICB0aGlzLnRpdGxlSGlnaFNjb3JlRWwudGV4dENvbnRlbnQgPVxuICAgICAgICBzdC5oaWdoU2NvcmUgPiAwID8gYEJlc3QgT2JzZXJ2YXRvcnkgU2NvcmU6ICR7c3QuaGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9YCA6ICcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDIuIFRvcCBiYXIgJiBjb3NtaWMgdGltZXNjYWxlXG4gICAgY29uc3QgZXJhTWV0YSA9IEVSQV9MQUJFTFNbc3QuZXJhXTtcbiAgICB0aGlzLmVyYVRpdGxlRWwudGV4dENvbnRlbnQgPSBlcmFNZXRhLm5hbWU7XG4gICAgdGhpcy5jbG9ja1RleHRFbC50ZXh0Q29udGVudCA9XG4gICAgICBzdC5lcmEgPT09ICdlbmRsZXNzJ1xuICAgICAgICA/IGAke3RoaXMuZm9ybWF0Q29zbWljVGltZShzdC5teXIpfSBcdTAwQjcgRW5kbGVzc2BcbiAgICAgICAgOiBgJHt0aGlzLmZvcm1hdENvc21pY1RpbWUoc3QubXlyKX0gLyAxLjAwIEd5cmA7XG4gICAgY29uc3QgcGN0ID0gTWF0aC5taW4oMTAwLCAoc3QubXlyIC8gc3QudGFyZ2V0TXlyKSAqIDEwMCk7XG4gICAgdGhpcy5jbG9ja0JhckZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3QudG9GaXhlZCgxKX0lYDtcbiAgICB0aGlzLnNjb3JlVmFsRWwudGV4dENvbnRlbnQgPSBzdC5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuXG4gICAgdGhpcy5zcGVlZEJ0bi50ZXh0Q29udGVudCA9IGAke3N0LnNpbVNwZWVkfVx1MDBEN2A7XG4gICAgdGhpcy5wYXVzZUJ0bi50ZXh0Q29udGVudCA9IHN0LnBhdXNlZCA/ICdSZXN1bWUnIDogJ1BhdXNlJztcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdNdXRlZCcgOiAnQXVkaW8nO1xuXG4gICAgLy8gU3BlY3RydW0gYnV0dG9uc1xuICAgIHRoaXMuc3BlY3RydW1CdG5zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgY29uc3QgYWN0aXZlID0gYnRuLmRhdGFzZXQuc3BlY3RydW0gPT09IHN0LnNwZWN0cnVtO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGFjdGl2ZSk7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoYWN0aXZlKSk7XG4gICAgfSk7XG5cbiAgICAvLyAzLiBUZWxlc2NvcGUgVGVsZW1ldHJ5IHJlYWRvdXRcbiAgICB0aGlzLnRlbGVtZXRyeVBhbmVsLmRhdGFzZXQuc3BlY3RydW0gPSBzdC5zcGVjdHJ1bTtcbiAgICB0aGlzLnRlbEJhbmRFbC50ZXh0Q29udGVudCA9IGAke3N0LnRlbGVtZXRyeS5vYnNlcnZhdG9yeVJlZn0gXHUwMEI3ICR7c3QudGVsZW1ldHJ5LndhdmVsZW5ndGh9YDtcbiAgICB0aGlzLnRlbFNmckVsLnRleHRDb250ZW50ID0gYCR7c3QudGVsZW1ldHJ5LnNmclNvbGFyTWFzc1BlcllyLnRvRml4ZWQoMSl9IE1cdTI2MDkveXJgO1xuICAgIHRoaXMudGVsVGVtcEVsLnRleHRDb250ZW50ID0gYCR7c3QudGVsZW1ldHJ5LmNvcmVUZW1wTUsudG9GaXhlZCgxKX0gTUtgO1xuICAgIHRoaXMudGVsV2luZEVsLnRleHRDb250ZW50ID0gYCR7c3QudGVsZW1ldHJ5LndpbmRWZWxvY2l0eUttU30ga20vc2A7XG5cbiAgICAvLyA0LiBHdWlkZWQgUHJvbG9ndWUgQmFubmVyIHZzIEFsZXJ0IEJhbm5lclxuICAgIGlmIChzdC5wcm9sb2d1ZVN0ZXAgPCBQUk9MT0dVRV9TVEVQUy5sZW5ndGggJiYgc3Quc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBQUk9MT0dVRV9TVEVQU1tzdC5wcm9sb2d1ZVN0ZXBdO1xuICAgICAgdGhpcy5wcm9sb2d1ZUJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucHJvbG9ndWVUaXRsZUVsLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICAgIHRoaXMucHJvbG9ndWVEZXNjRWwudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICA/IHN0ZXAuaW5zdHJ1Y3Rpb25Ub3VjaFxuICAgICAgICA6IHN0ZXAuaW5zdHJ1Y3Rpb25EZXNrdG9wO1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wcm9sb2d1ZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmFsZXJ0QmFubmVyLnRleHRDb250ZW50ID0gc3QuYWxlcnRNZXNzYWdlO1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5kYXRhc2V0LmxldmVsID0gc3QuYWxlcnRMZXZlbDtcbiAgICB9XG5cbiAgICAvLyA1LiBDb3JlIE1ldGVyc1xuICAgIHRoaXMudXBkYXRlTWV0ZXIoXG4gICAgICB0aGlzLm1ldGVyUHJlc3N1cmVGaWxsLFxuICAgICAgdGhpcy5tZXRlclByZXNzdXJlVmFsLFxuICAgICAgc3QuZ2FzUHJlc3N1cmUsXG4gICAgICBzdC5nYXNQcmVzc3VyZSA+PSA3OCA/ICdkYW5nZXInIDogc3QuZ2FzUHJlc3N1cmUgPCAyMiA/ICd3YXJuJyA6ICdvaydcbiAgICApO1xuICAgIHRoaXMudXBkYXRlTWV0ZXIoXG4gICAgICB0aGlzLm1ldGVyU3RhcmJ1cnN0RmlsbCxcbiAgICAgIHRoaXMubWV0ZXJTdGFyYnVyc3RWYWwsXG4gICAgICBzdC5zdGFyYnVyc3RSYXRlLFxuICAgICAgc3QucXVlbmNoZWRUaW1lciA+IDAgPyAnd2FybicgOiAnc3RhcidcbiAgICApO1xuICAgIHRoaXMudXBkYXRlTWV0ZXIoXG4gICAgICB0aGlzLm1ldGVyRmVlZGJhY2tGaWxsLFxuICAgICAgdGhpcy5tZXRlckZlZWRiYWNrVmFsLFxuICAgICAgc3Quc3VwZXJub3ZhRmVlZGJhY2ssXG4gICAgICBzdC5zdXBlcm5vdmFGZWVkYmFjayA+PSA3NSA/ICdkYW5nZXInIDogc3Quc3VwZXJub3ZhRmVlZGJhY2sgPj0gNTUgPyAnd2FybicgOiAnd2luZCdcbiAgICApO1xuICAgIHRoaXMudXBkYXRlTWV0ZXIoXG4gICAgICB0aGlzLm1ldGVyU3RhYmlsaXR5RmlsbCxcbiAgICAgIHRoaXMubWV0ZXJTdGFiaWxpdHlWYWwsXG4gICAgICBzdC5zdGFiaWxpdHksXG4gICAgICBzdC5zdGFiaWxpdHkgPD0gMzAgPyAnZGFuZ2VyJyA6IHN0LnN0YWJpbGl0eSA8PSA1NSA/ICd3YXJuJyA6ICdlY28nXG4gICAgKTtcblxuICAgIC8vIDYuIENvbnRyb2xzXG4gICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgIT09IHRoaXMuaW5mbG93U2xpZGVyKSB7XG4gICAgICB0aGlzLmluZmxvd1NsaWRlci52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHN0Lmdhc0luZmxvdykpO1xuICAgIH1cbiAgICB0aGlzLmluZmxvd1ZhbEVsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzdC5nYXNJbmZsb3cpfSVgO1xuXG4gICAgY29uc3QgbnVyc2VyeVJlYWR5ID0gc3QubnVyc2VyeUNvb2xkb3duIDw9IDAgJiYgc3QucXVlbmNoZWRUaW1lciA8PSAwICYmIHN0Lmdhc1ByZXNzdXJlID49IDE2O1xuICAgIHRoaXMubnVyc2VyeUJ0bi5kaXNhYmxlZCA9ICFudXJzZXJ5UmVhZHk7XG4gICAgaWYgKHN0LnF1ZW5jaGVkVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLm51cnNlcnlCdG5MYWJlbC50ZXh0Q29udGVudCA9IGBRdWVuY2hlZCAoJHtNYXRoLmNlaWwoc3QucXVlbmNoZWRUaW1lcil9cylgO1xuICAgIH0gZWxzZSBpZiAoc3QubnVyc2VyeUNvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5udXJzZXJ5QnRuTGFiZWwudGV4dENvbnRlbnQgPSBgQ29vbGluZyAoJHtzdC5udXJzZXJ5Q29vbGRvd24udG9GaXhlZCgxKX1zKWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubnVyc2VyeUJ0bkxhYmVsLnRleHRDb250ZW50ID0gJ0lnbml0ZSBOdXJzZXJ5JztcbiAgICB9XG5cbiAgICB0aGlzLnNpZnRlckhpbnRFbC50ZXh0Q29udGVudCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICA/ICdEcmFnIG9uIGdhbGF4eSB0byBzaWZ0IHJvZ3VlIGdhcydcbiAgICAgIDogJ0RyYWcgYWNyb3NzIGRpc2sgdG8gc2lmdCByb2d1ZSBnYXMnO1xuXG4gICAgLy8gNy4gRWR1Y2F0aW9uYWwgQ29uY2VwdCBNb2RhbFxuICAgIGlmIChzdC5hY3RpdmVDb25jZXB0KSB7XG4gICAgICBjb25zdCBjID0gQ09OQ0VQVFNbc3QuYWN0aXZlQ29uY2VwdF07XG4gICAgICB0aGlzLmNvbmNlcHRUYWdFbC50ZXh0Q29udGVudCA9IGMudGFnO1xuICAgICAgdGhpcy5jb25jZXB0VGFnRWwuc3R5bGUuY29sb3IgPSBjLmFjY2VudDtcbiAgICAgIHRoaXMuY29uY2VwdFRpdGxlRWwudGV4dENvbnRlbnQgPSBjLnRpdGxlO1xuICAgICAgdGhpcy5jb25jZXB0U3VtbWFyeUVsLnRleHRDb250ZW50ID0gYy5zdW1tYXJ5O1xuICAgICAgdGhpcy5jb25jZXB0UmVhbFdvcmxkRWwudGV4dENvbnRlbnQgPSBjLnJlYWxXb3JsZDtcbiAgICAgIHRoaXMuY29uY2VwdFRpcEVsLnRleHRDb250ZW50ID0gYy50aXA7XG4gICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gOC4gVmljdG9yeSAvIEdhbWUgT3ZlciBNb2RhbFxuICAgIGlmIChpc0VuZCkge1xuICAgICAgY29uc3Qgd29uID0gc3Quc2NyZWVuID09PSAndmljdG9yeSc7XG4gICAgICB0aGlzLmVuZEJhZGdlRWwudGV4dENvbnRlbnQgPSB3b24gPyAnMS4wMCBCSUxMSU9OIFlFQVJTIFJFQUNIRUQnIDogJ0VDT1NZU1RFTSBDT0xMQVBTRUQnO1xuICAgICAgdGhpcy5lbmRCYWRnZUVsLmRhdGFzZXQuc3RhdGUgPSB3b24gPyAndmljdG9yeScgOiAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5lbmRUaXRsZUVsLnRleHRDb250ZW50ID0gd29uXG4gICAgICAgID8gJ1N0YWJsZSBDb3NtaWMgRWNvc3lzdGVtIEFjaGlldmVkISdcbiAgICAgICAgOiAnR2FsYXh5IFN0YXJiaXJ0aCBIYWx0ZWQnO1xuICAgICAgdGhpcy5lbmRTdWJ0aXRsZUVsLnRleHRDb250ZW50ID0gd29uXG4gICAgICAgID8gJ1lvdSBiYWxhbmNlZCBnYXMgaW5mbG93LCAxMFx1MDBENyBzdGFyYnVyc3RzLCBhbmQgY3JpbXNvbiBiaXBvbGFyIHN1cGVyd2luZHMgYWNyb3NzIGEgZnVsbCBiaWxsaW9uIHllYXJzIG9mIGdhbGFjdGljIGV2b2x1dGlvbi4nXG4gICAgICAgIDogc3QuZW5kUmVhc29uO1xuICAgICAgdGhpcy5lbmRTdGF0c0VsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImVuZC1zdGF0XCI+PHNwYW4+RmluYWwgU2NvcmU8L3NwYW4+PHN0cm9uZz4ke3N0LnNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJlbmQtc3RhdFwiPjxzcGFuPkNvc21pYyBUaW1lPC9zcGFuPjxzdHJvbmc+JHt0aGlzLmZvcm1hdENvc21pY1RpbWUoc3QubXlyKX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImVuZC1zdGF0XCI+PHNwYW4+U3RhcnMgQm9ybjwvc3Bhbj48c3Ryb25nPiR7TWF0aC5yb3VuZChzdC5zdGFyc0Jvcm5NaWxsaW9ucyl9TSBcdTI2MDU8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImVuZC1zdGF0XCI+PHNwYW4+Qmxvd291dHMgU3Vydml2ZWQ8L3NwYW4+PHN0cm9uZz4ke3N0LmJsb3dvdXRDb3VudH08L3N0cm9uZz48L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmVuZENvbnRpbnVlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF3b24pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTWV0ZXIoXG4gICAgZmlsbEVsOiBIVE1MRWxlbWVudCxcbiAgICB2YWxFbDogSFRNTEVsZW1lbnQsXG4gICAgdmFsdWU6IG51bWJlcixcbiAgICB0b25lOiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCh2YWx1ZSkpKTtcbiAgICBmaWxsRWwuc3R5bGUud2lkdGggPSBgJHt2fSVgO1xuICAgIGZpbGxFbC5kYXRhc2V0LnRvbmUgPSB0b25lO1xuICAgIHZhbEVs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aUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLElBQUksQ0FBQztBQUNuRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksVUFBVSxJQUFJO0FBQUEsTUFDcEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLFVBQVUsS0FBSztBQUFBLE1BQ3JCO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxhQUFhLEtBQUs7QUFBQSxNQUN4QjtBQUFBLE1BQ0EsVUFBVTtBQUNSLFlBQUksYUFBYSxLQUFLO0FBQUEsTUFDeEI7QUFBQSxNQUNBLFlBQVksTUFBb0I7QUFDOUIsWUFBSSxZQUFZLElBQUk7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsYUFBYSxLQUFhO0FBQ3hCLFlBQUksYUFBYSxHQUFHO0FBQUEsTUFDdEI7QUFBQSxNQUNBLGlCQUFpQjtBQUNmLGVBQU8sSUFBSSxlQUFlO0FBQUEsTUFDNUI7QUFBQSxNQUNBLGlCQUFpQjtBQUNmLFlBQUksZUFBZTtBQUFBLE1BQ3JCO0FBQUEsTUFDQSxlQUFlO0FBQ2IsWUFBSSxhQUFhO0FBQUEsTUFDbkI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
