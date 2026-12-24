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

  // ../tmp/pf-build-phaser-shim-xcKie4/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-xcKie4/phaser-global-shim.cjs"(exports, module) {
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
  var TRACKS = {
    bgm: "assets/audio/bgm_observatory.mp3",
    cascade: "assets/audio/sfx_cascade.wav",
    chime: "assets/audio/sfx_chime.wav",
    energy_spike: "assets/audio/sfx_energy_spike.wav",
    calibrate: "assets/audio/sfx_calibrate.wav",
    filter: "assets/audio/sfx_filter.wav",
    success: "assets/audio/sfx_success.wav",
    error: "assets/audio/sfx_error.wav",
    ui_click: "assets/audio/sfx_ui_click.wav"
  };
  var ObservatoryAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "cosmic_shower_tracer_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 900 });
      }
    }
    playSfx(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };
  var gameAudio = new ObservatoryAudio();

  // src/scenes/ObservatoryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/physicsData.ts
  var GRID_COLS = 6;
  var GRID_ROWS = 5;
  var GALAXY_SOURCES = [
    {
      id: "centaurus_a",
      name: "Centaurus Jet A",
      shortName: "Centaurus A",
      angleRad: -Math.PI * 0.78,
      // NNW
      distanceMly: 12,
      colorHex: "#00f5ff",
      colorNum: 62975,
      fact: "Centaurus A is one of the closest active galaxies to Earth, shooting twin particle jets thousands of light-years into space."
    },
    {
      id: "virgo_m87",
      name: "Virgo Blazar M-87",
      shortName: "Virgo M-87",
      angleRad: -Math.PI * 0.22,
      // NNE
      distanceMly: 53,
      colorHex: "#66d9ff",
      colorNum: 6740479,
      fact: "M-87 hosts a supermassive black hole 6.5 billion times heavier than our Sun, acting like a giant natural particle accelerator."
    },
    {
      id: "cygnus_lobe",
      name: "Cygnus Radio Lobe",
      shortName: "Cygnus A",
      angleRad: Math.PI * 0.08,
      // ESE
      distanceMly: 760,
      colorHex: "#9b6bff",
      colorNum: 10185727,
      fact: "Radio galaxies like Cygnus A launch shockwaves that can accelerate protons to energies millions of times beyond Earth-made colliders."
    },
    {
      id: "fornax_starburst",
      name: "Fornax Starburst Core",
      shortName: "Fornax A",
      angleRad: Math.PI * 0.34,
      // SE
      distanceMly: 62,
      colorHex: "#3dff9e",
      colorNum: 4063134,
      fact: "Starburst galaxies trigger chains of supernova explosions whose magnetic shock fronts whip cosmic rays up to near light speed."
    },
    {
      id: "perseus_quasar",
      name: "Perseus Quasar Jet",
      shortName: "Perseus Q",
      angleRad: Math.PI * 0.68,
      // SSW
      distanceMly: 240,
      colorHex: "#ff6ae6",
      colorNum: 16739046,
      fact: "When a galaxy jet points almost straight at Earth, we call it a blazar\u2014one of the brightest particle beacons in the universe."
    },
    {
      id: "local_void_omg",
      name: "Ursa Deep Jet",
      shortName: "Ursa Jet",
      angleRad: Math.PI * 0.94,
      // WSW
      distanceMly: 180,
      colorHex: "#ffcf33",
      colorNum: 16764723,
      fact: "Ultra-high-energy protons travel so fast that intergalactic magnetic fields barely bend them, letting us point right back to their home galaxy!"
    }
  ];
  var SHIFTS = [
    {
      shiftNumber: 1,
      title: "First Light",
      subtitle: "Learn how Cherenkov flashes and nanosecond timing pips reveal a cosmic ray\u2019s home galaxy.",
      eventsCount: 2,
      noiseRange: [0, 0],
      driftRange: [0, 0],
      energyRange: [18.3, 19.3]
    },
    {
      shiftNumber: 2,
      title: "Desert Static",
      subtitle: "Stray background muons and desert lightning are triggering false hits. Filter them out first!",
      eventsCount: 2,
      noiseRange: [2, 3],
      driftRange: [0, 0],
      energyRange: [18.6, 19.7],
      introConcept: "noise_filter"
    },
    {
      shiftNumber: 3,
      title: "Atomic Clock Sync",
      subtitle: "Desert temperature swings caused sensor clocks to drift. Re-zero amber stations mid-shift!",
      eventsCount: 2,
      noiseRange: [1, 2],
      driftRange: [1, 2],
      energyRange: [18.9, 19.9],
      introConcept: "sensor_drift"
    },
    {
      shiftNumber: 4,
      title: "Extragalactic Storm",
      subtitle: "High-energy showers are sweeping the basin. Combine noise filtering, clock calibration, and energy analysis.",
      eventsCount: 2,
      noiseRange: [2, 3],
      driftRange: [1, 2],
      energyRange: [19.4, 20.2]
    },
    {
      shiftNumber: 5,
      title: 'The "Oh-My-God" Event',
      subtitle: "Extreme alert! A single proton packing the punch of a 100 km/h baseball is entering the atmosphere!",
      eventsCount: 2,
      noiseRange: [2, 3],
      driftRange: [2, 2],
      energyRange: [19.8, 20.5],
      introConcept: "omg_particle",
      includesOmgFinale: true
    }
  ];
  function formatEnergySci(logVal) {
    const clamped = Math.max(18, Math.min(20.5, logVal));
    const exp = Math.floor(clamped);
    const mantissa = Math.pow(10, clamped - exp);
    const rounded = Math.round(mantissa * 10) / 10;
    const supMap = {
      "0": "\u2070",
      "1": "\xB9",
      "2": "\xB2",
      "3": "\xB3",
      "4": "\u2074",
      "5": "\u2075",
      "6": "\u2076",
      "7": "\u2077",
      "8": "\u2078",
      "9": "\u2079"
    };
    const expStr = String(exp).split("").map((c) => supMap[c] ?? c).join("");
    return `${rounded.toFixed(1)} \xD7 10${expStr} eV`;
  }
  function getEnergyAnalogy(logVal) {
    if (logVal < 18.5) return "Bouncing ping-pong ball (0.2\u20130.5 J)";
    if (logVal < 19.1) return "Brisk tennis ball toss (1\u20132 J)";
    if (logVal < 19.7) return "Fast soccer kick (5\u20138 J)";
    if (logVal < 20.2) return "Heavy bowling ball drop (15\u201325 J)";
    return '100 km/h Baseball in ONE proton! ("Oh-My-God")';
  }
  function normalizeAngle(rad) {
    let a = rad;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function angleDiffDeg(aRad, bRad) {
    const diff = Math.abs(normalizeAngle(aRad - bRad));
    return Math.round(diff * 180 / Math.PI);
  }
  function findNearestGalaxy(angleRad) {
    let best = GALAXY_SOURCES[0];
    let bestDiff = Infinity;
    for (const g of GALAXY_SOURCES) {
      const d = Math.abs(normalizeAngle(angleRad - g.angleRad));
      if (d < bestDiff) {
        bestDiff = d;
        best = g;
      }
    }
    return best;
  }
  function generateShowerEvent(shiftNumber, eventInShift, seedOffset = 0) {
    const shiftCfg = SHIFTS[Math.min(shiftNumber - 1, SHIFTS.length - 1)];
    const isOmgEvent = Boolean(
      shiftCfg.includesOmgFinale && eventInShift === shiftCfg.eventsCount
    );
    const sourceIdx = (shiftNumber * 2 + eventInShift + seedOffset) % GALAXY_SOURCES.length;
    const source = GALAXY_SOURCES[sourceIdx];
    const jitterRad = (Math.random() - 0.5) * 0.12;
    const trueSourceAngleRad = normalizeAngle(source.angleRad + jitterRad);
    let trueEnergyLog;
    if (isOmgEvent) {
      trueEnergyLog = 20.5;
    } else {
      const [eMin, eMax] = shiftCfg.energyRange;
      const t = eventInShift === 1 ? 0.28 + Math.random() * 0.25 : 0.62 + Math.random() * 0.32;
      trueEnergyLog = Math.round((eMin + (eMax - eMin) * t) * 10) / 10;
    }
    const eNorm = Math.max(0, Math.min(1, (trueEnergyLog - 18) / 2.5));
    const coreNx = (Math.random() - 0.5) * 0.42;
    const coreNy = (Math.random() - 0.5) * 0.36;
    const footprintRadius = 0.48 + eNorm * 0.58;
    const propX = -Math.cos(trueSourceAngleRad);
    const propY = -Math.sin(trueSourceAngleRad);
    const stations = [];
    let idx = 0;
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const nx = col / (GRID_COLS - 1) * 2 - 1;
        const ny = row / (GRID_ROWS - 1) * 2 - 1;
        const dx = nx - coreNx;
        const dy = ny - coreNy;
        const along = dx * propX + dy * propY;
        const perp = -dx * propY + dy * propX;
        const ellipDist = Math.hypot(along * 0.82, perp * 1.15);
        const isSignal = ellipDist <= footprintRadius;
        const intensity = isSignal ? Math.max(0.25, Math.min(1, 1 - ellipDist / (footprintRadius * 1.15))) : 0;
        stations.push({
          index: idx++,
          col,
          row,
          nx,
          ny,
          kind: isSignal ? "signal" : "idle",
          timingNs: 0,
          intensity,
          filtered: false,
          calibrated: false,
          driftOffsetNs: 0
        });
      }
    }
    let signalStations = stations.filter((s) => s.kind === "signal");
    if (signalStations.length < 4) {
      const sorted = [...stations].sort(
        (a, b) => Math.hypot(a.nx - coreNx, a.ny - coreNy) - Math.hypot(b.nx - coreNx, b.ny - coreNy)
      );
      for (let i = 0; i < 4; i++) {
        sorted[i].kind = "signal";
        sorted[i].intensity = Math.max(0.45, 1 - i * 0.14);
      }
      signalStations = stations.filter((s) => s.kind === "signal");
    }
    let minProj = Infinity;
    let maxProj = -Infinity;
    const projs = /* @__PURE__ */ new Map();
    for (const s of signalStations) {
      const p = s.nx * propX + s.ny * propY;
      projs.set(s.index, p);
      if (p < minProj) minProj = p;
      if (p > maxProj) maxProj = p;
    }
    const nsPerNormUnit = 380;
    for (const s of signalStations) {
      const p = projs.get(s.index) ?? minProj;
      s.timingNs = Math.round((p - minProj) * nsPerNormUnit);
    }
    const [dMin, dMax] = shiftCfg.driftRange;
    const desiredDrift = dMax > 0 ? Math.min(signalStations.length - 2, dMin + Math.floor(Math.random() * (dMax - dMin + 1))) : 0;
    let driftCount = 0;
    if (desiredDrift > 0) {
      const candidates = signalStations.filter((s) => s.timingNs > 40).sort(() => Math.random() - 0.5);
      for (let i = 0; i < Math.min(desiredDrift, candidates.length); i++) {
        candidates[i].kind = "drift";
        candidates[i].driftOffsetNs = (Math.random() < 0.5 ? -1 : 1) * (320 + Math.round(Math.random() * 240));
        driftCount++;
      }
    }
    const [nMin, nMax] = shiftCfg.noiseRange;
    const desiredNoise = nMax > 0 ? nMin + Math.floor(Math.random() * (nMax - nMin + 1)) : 0;
    let noiseCount = 0;
    if (desiredNoise > 0) {
      const idleCandidates = stations.filter((s) => s.kind === "idle").sort((a, b) => {
        const da = Math.hypot(a.nx - coreNx, a.ny - coreNy);
        const db = Math.hypot(b.nx - coreNx, b.ny - coreNy);
        return db - da;
      });
      for (let i = 0; i < Math.min(desiredNoise, idleCandidates.length); i++) {
        const st = idleCandidates[i];
        st.kind = "noise";
        st.intensity = 0.55;
        st.timingNs = Math.random() < 0.5 ? -(450 + Math.round(Math.random() * 400)) : 980 + Math.round(Math.random() * 600);
        noiseCount++;
      }
    }
    const trueSignalCount = stations.filter((s) => s.kind === "signal" || s.kind === "drift").length;
    const cascadeSpreadKm = Math.round((1.8 + eNorm * 5.2 + (Math.random() - 0.5) * 0.25) * 10) / 10;
    const cherenkovIntensityPct = Math.round(Math.max(18, Math.min(100, 22 + eNorm * 76 + (Math.random() - 0.5) * 4)));
    return {
      id: `S${shiftNumber}E${eventInShift}`,
      shiftNumber,
      eventInShift,
      eventsInShift: shiftCfg.eventsCount,
      isOmgEvent,
      source,
      trueSourceAngleRad,
      coreNx,
      coreNy,
      trueEnergyLog,
      signalStationCount: trueSignalCount,
      cascadeSpreadKm,
      cherenkovIntensityPct,
      noiseCount,
      driftCount,
      stations
    };
  }
  function getPhysicistRank(score) {
    if (score >= 3800) return "Oh-My-God Laureate";
    if (score >= 2800) return "Lead Astroparticle Physicist";
    if (score >= 1700) return "Cosmic Ray Analyst";
    return "Observatory Junior Fellow";
  }

  // src/scenes/ObservatoryScene.ts
  var ObservatoryScene = class extends import_phaser.default.Scene {
    hud;
    onProfileChanged;
    // Background & world visuals
    desertTile;
    gridGfx;
    cascadeGfx;
    vectorGfx;
    domeSprite;
    cherenkovFlashRing;
    stationVisuals = [];
    galaxyVisuals = [];
    // Layout geometry
    centerX = 640;
    centerY = 360;
    gridWidthPx = 460;
    gridHeightPx = 310;
    compassRadiusPx = 240;
    // Game state
    screenMode = "title";
    shiftNum = 1;
    eventInShift = 1;
    score = 0;
    streak = 0;
    tutorialEnabled = true;
    currentEvent = null;
    shiftReports = [];
    allRunReports = [];
    // Player controls state
    aimAngleRad = null;
    selectedSource = null;
    energyLog = 19;
    isDraggingVector = false;
    modalOpen = false;
    traceAnimating = false;
    traceAnimProgress = 0;
    traceAnimTargetAngle = 0;
    // Cascade animation
    cascadeBranches = [];
    cascadeClock = 0;
    ambientDemoTimer = 0;
    pulseClock = 0;
    // Input keys
    cursors;
    keys;
    gamepadCooldown = 0;
    constructor() {
      super("ObservatoryScene");
    }
    configure(hud, profile, onProfileChanged) {
      this.hud = hud;
      this.onProfileChanged = onProfileChanged;
      this.hud.setProfileStats(profile);
    }
    preload() {
      this.load.image("desert_night", "assets/backgrounds/desert_night.png");
      this.load.spritesheet("detector_station", "assets/sprites/detector_station_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.image("observatory_dome", "assets/sprites/observatory_dome.png");
      this.load.image("galaxy_jet", "assets/sprites/galaxy_jet.png");
    }
    create() {
      this.screenMode = "title";
      this.isDraggingVector = false;
      this.modalOpen = false;
      this.traceAnimating = false;
      this.cascadeBranches = [];
      this.stationVisuals = [];
      this.galaxyVisuals = [];
      this.ambientDemoTimer = 0.6;
      this.pulseClock = 0;
      this.desertTile = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "desert_night");
      this.desertTile.setOrigin(0, 0);
      this.desertTile.setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.cherenkovFlashRing = this.add.circle(0, 0, 20, 62975, 0);
      this.cherenkovFlashRing.setStrokeStyle(4, 62975, 0);
      this.cherenkovFlashRing.setBlendMode(import_phaser.default.BlendModes.ADD);
      this.cherenkovFlashRing.setDepth(4);
      this.cascadeGfx = this.add.graphics().setDepth(5);
      this.cascadeGfx.setBlendMode(import_phaser.default.BlendModes.ADD);
      this.domeSprite = this.add.image(0, 0, "observatory_dome").setDepth(6);
      const totalStations = GRID_COLS * GRID_ROWS;
      for (let i = 0; i < totalStations; i++) {
        const ring = this.add.circle(0, 0, 24, 62975, 0);
        ring.setStrokeStyle(2.5, 62975, 0);
        ring.setDepth(7);
        const sprite = this.add.sprite(0, 0, "detector_station", 0);
        sprite.setDepth(8);
        sprite.setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", (pointer) => {
          if (this.screenMode !== "playing" || this.modalOpen || this.traceAnimating) return;
          const handled = this.handleStationClick(i);
          if (!handled) {
            this.startVectorDrag(pointer.x, pointer.y);
          }
        });
        const label = this.add.text(0, 0, "", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#eef7ff",
          backgroundColor: "rgba(6, 14, 32, 0.82)",
          padding: { x: 4, y: 2 }
        });
        label.setOrigin(0.5, 0);
        label.setDepth(12);
        label.setVisible(false);
        this.stationVisuals.push({
          index: i,
          sprite,
          label,
          ring,
          baseScale: 0.2
        });
      }
      for (const source of GALAXY_SOURCES) {
        const halo = this.add.circle(0, 0, 28, source.colorNum, 0.14);
        halo.setStrokeStyle(2, source.colorNum, 0.55);
        halo.setDepth(9);
        const sprite = this.add.image(0, 0, "galaxy_jet");
        sprite.setTint(source.colorNum);
        sprite.setDepth(10);
        const label = this.add.text(0, 0, source.shortName, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "rgba(6, 13, 30, 0.86)",
          padding: { x: 6, y: 2 }
        });
        label.setOrigin(0.5, 0);
        label.setDepth(13);
        const hitZone = this.add.zone(0, 0, 72, 72).setInteractive({ useHandCursor: true });
        hitZone.setDepth(14);
        hitZone.on("pointerdown", () => {
          if (this.screenMode !== "playing" || this.modalOpen || this.traceAnimating) return;
          this.selectGalaxySource(source);
        });
        this.galaxyVisuals.push({ source, sprite, label, halo, hitZone });
      }
      this.vectorGfx = this.add.graphics().setDepth(11);
      this.input.on("pointerdown", (pointer, currentlyOver) => {
        if (this.screenMode !== "playing" || this.modalOpen || this.traceAnimating) return;
        if (currentlyOver.length === 0) {
          this.startVectorDrag(pointer.x, pointer.y);
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (!this.isDraggingVector || this.screenMode !== "playing" || this.modalOpen || this.traceAnimating) return;
        this.updateVectorFromPointer(pointer.x, pointer.y);
      });
      this.input.on("pointerup", () => {
        this.isDraggingVector = false;
      });
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = {
          A: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          D: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          W: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          S: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          E: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E),
          SPACE: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          ENTER: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ENTER)
        };
        this.keys.E.on("down", () => this.autoHandleNextFlaggedStation());
        this.keys.SPACE.on("down", () => this.handlePrimaryKeyAction());
        this.keys.ENTER.on("down", () => this.handlePrimaryKeyAction());
      }
      this.layoutScene(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.spawnDemoCascade();
    }
    layoutScene(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(320, height);
      this.desertTile.setSize(w, h);
      const isNarrow = w < 620;
      const isShortLandscape = h < 450;
      const topSafe = isShortLandscape ? 54 : isNarrow ? 64 : 74;
      const bottomSafe = isShortLandscape ? 92 : isNarrow ? 176 : 138;
      const usableH = Math.max(180, h - topSafe - bottomSafe);
      const usableW = Math.max(260, w - (isNarrow ? 24 : 64));
      this.centerX = w * 0.5;
      this.centerY = topSafe + usableH * 0.5;
      const maxRadius = Math.min(usableW * (isNarrow ? 0.37 : 0.44), usableH * 0.42);
      this.compassRadiusPx = Math.max(100, Math.min(275, maxRadius));
      this.gridWidthPx = this.compassRadiusPx * 1.24;
      this.gridHeightPx = this.compassRadiusPx * 0.94;
      const domeAngle = Math.PI * 0.82;
      const domeDist = this.compassRadiusPx * 0.86;
      this.domeSprite.setPosition(
        this.centerX + Math.cos(domeAngle) * domeDist,
        this.centerY + Math.sin(domeAngle) * domeDist
      );
      const domeScale = Math.max(0.14, Math.min(0.28, this.compassRadiusPx / 880));
      this.domeSprite.setScale(domeScale);
      const stationScale = Math.max(0.11, Math.min(0.21, this.gridWidthPx / 2150));
      const cellW = this.gridWidthPx / (GRID_COLS - 1);
      const cellH = this.gridHeightPx / (GRID_ROWS - 1);
      for (let i = 0; i < this.stationVisuals.length; i++) {
        const sv = this.stationVisuals[i];
        const col = i % GRID_COLS;
        const row = Math.floor(i / GRID_COLS);
        const sx = this.centerX - this.gridWidthPx * 0.5 + col * cellW;
        const sy = this.centerY - this.gridHeightPx * 0.5 + row * cellH;
        sv.baseScale = stationScale;
        sv.sprite.setPosition(sx, sy);
        sv.sprite.setScale(stationScale);
        sv.ring.setPosition(sx, sy);
        sv.ring.setRadius(Math.max(14, stationScale * 135));
        sv.label.setPosition(sx, sy + Math.max(14, stationScale * 118));
        sv.label.setFontSize(isNarrow ? "10px" : "12px");
      }
      const galaxyScale = Math.max(0.14, Math.min(0.24, this.compassRadiusPx / 980));
      const galaxyOrbit = this.compassRadiusPx + (isNarrow ? 12 : 18);
      for (const gv of this.galaxyVisuals) {
        const gx = this.centerX + Math.cos(gv.source.angleRad) * galaxyOrbit;
        const gy = this.centerY + Math.sin(gv.source.angleRad) * galaxyOrbit;
        gv.sprite.setPosition(gx, gy);
        gv.sprite.setScale(galaxyScale);
        gv.halo.setPosition(gx, gy);
        gv.halo.setRadius(Math.max(18, galaxyScale * 135));
        gv.hitZone.setPosition(gx, gy);
        gv.label.setPosition(gx, gy + Math.max(17, galaxyScale * 125));
        gv.label.setFontSize(isNarrow ? "10px" : "12px");
      }
      this.drawGridAndCompass();
      this.redrawVector();
    }
    drawGridAndCompass() {
      const g = this.gridGfx;
      g.clear();
      g.lineStyle(1.5, 62975, 0.24);
      g.strokeCircle(this.centerX, this.centerY, this.compassRadiusPx);
      g.lineStyle(1, 5155071, 0.14);
      g.strokeCircle(this.centerX, this.centerY, this.compassRadiusPx * 0.68);
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = deg * Math.PI / 180;
        const inner = deg % 45 === 0 ? this.compassRadiusPx - 9 : this.compassRadiusPx - 4;
        const outer = this.compassRadiusPx + 3;
        g.lineStyle(deg % 45 === 0 ? 1.5 : 1, 62975, deg % 45 === 0 ? 0.35 : 0.16);
        g.beginPath();
        g.moveTo(this.centerX + Math.cos(rad) * inner, this.centerY + Math.sin(rad) * inner);
        g.lineTo(this.centerX + Math.cos(rad) * outer, this.centerY + Math.sin(rad) * outer);
        g.strokePath();
      }
      const left = this.centerX - this.gridWidthPx * 0.5;
      const top = this.centerY - this.gridHeightPx * 0.5;
      const cellW = this.gridWidthPx / (GRID_COLS - 1);
      const cellH = this.gridHeightPx / (GRID_ROWS - 1);
      g.lineStyle(1, 3900150, 0.16);
      for (let c = 0; c < GRID_COLS; c++) {
        const x = left + c * cellW;
        g.beginPath();
        g.moveTo(x, top);
        g.lineTo(x, top + this.gridHeightPx);
        g.strokePath();
      }
      for (let r = 0; r < GRID_ROWS; r++) {
        const y = top + r * cellH;
        g.beginPath();
        g.moveTo(left, y);
        g.lineTo(left + this.gridWidthPx, y);
        g.strokePath();
      }
    }
    // ---------- PUBLIC FLOW CONTROL ----------
    startNewRun(tutorialEnabled) {
      gameAudio.unlockAndStartBgm();
      this.tutorialEnabled = tutorialEnabled;
      this.screenMode = "playing";
      this.shiftNum = 1;
      this.eventInShift = 1;
      this.score = 0;
      this.streak = 0;
      this.shiftReports = [];
      this.allRunReports = [];
      this.hud.showGameplayHud();
      this.loadCurrentEvent();
      if (this.tutorialEnabled) {
        this.hud.showTutorial();
      }
    }
    setModalOpen(open) {
      this.modalOpen = open;
      if (open) {
        this.isDraggingVector = false;
      }
    }
    replayCurrentFlash() {
      if (this.screenMode !== "playing" || !this.currentEvent || this.traceAnimating) return;
      this.triggerCascadeVisuals(this.currentEvent);
    }
    setEnergyLog(logVal) {
      const prev = this.energyLog;
      this.energyLog = Math.max(18, Math.min(20.5, Math.round(logVal * 10) / 10));
      if (Math.abs(this.energyLog - prev) >= 0.19 && this.screenMode === "playing") {
        const rate = 0.8 + (this.energyLog - 18) / 2.5 * 0.75;
        gameAudio.playSfx("energy_spike", { volume: 0.35, rate });
      }
    }
    selectGalaxyById(sourceId) {
      const found = GALAXY_SOURCES.find((g) => g.id === sourceId);
      if (found) {
        this.selectGalaxySource(found);
      }
    }
    loadCurrentEvent() {
      const ev = generateShowerEvent(this.shiftNum, this.eventInShift, Math.floor(Math.random() * 6));
      this.currentEvent = ev;
      this.aimAngleRad = null;
      this.selectedSource = null;
      this.traceAnimating = false;
      this.energyLog = 19;
      this.hud.setEnergyValue(this.energyLog, false);
      this.hud.updateHudMetrics(
        this.shiftNum,
        this.eventInShift,
        ev.eventsInShift,
        this.score,
        this.streak
      );
      this.hud.updateAimStatus(null, null);
      this.refreshStationVisuals();
      this.triggerCascadeVisuals(ev);
      const shiftCfg = SHIFTS[Math.min(this.shiftNum - 1, SHIFTS.length - 1)];
      if (this.eventInShift === 1 && shiftCfg.introConcept) {
        this.hud.showConceptPopup(shiftCfg.introConcept);
      }
    }
    advanceAfterReport() {
      if (!this.currentEvent) return;
      if (this.eventInShift < this.currentEvent.eventsInShift) {
        this.eventInShift++;
        this.loadCurrentEvent();
      } else {
        const isCampaignComplete = this.shiftNum >= SHIFTS.length;
        if (isCampaignComplete) {
          this.screenMode = "gameover";
        }
        this.onProfileChanged?.(this.score, 0, this.shiftNum, true);
        this.hud.showShiftSummary(
          this.shiftNum,
          isCampaignComplete ? this.allRunReports : this.shiftReports,
          this.score,
          isCampaignComplete
        );
      }
    }
    startNextShift() {
      this.shiftNum = Math.min(SHIFTS.length, this.shiftNum + 1);
      this.eventInShift = 1;
      this.shiftReports = [];
      this.screenMode = "playing";
      this.loadCurrentEvent();
    }
    // ---------- STATION & VECTOR INTERACTION ----------
    handleStationClick(stationIndex) {
      if (!this.currentEvent) return false;
      const st = this.currentEvent.stations[stationIndex];
      if (!st) return false;
      if (st.kind === "noise" && !st.filtered) {
        st.filtered = true;
        gameAudio.playSfx("filter", { volume: 0.75 });
        navigator.vibrate?.(15);
        this.playStationBurst(stationIndex, 16732120);
        this.refreshStationVisuals();
        return true;
      }
      if (st.kind === "drift" && !st.calibrated) {
        st.calibrated = true;
        gameAudio.playSfx("calibrate", { volume: 0.8 });
        navigator.vibrate?.(18);
        this.playStationBurst(stationIndex, 4063134);
        this.refreshStationVisuals();
        return true;
      }
      if (st.kind === "signal" || st.kind === "drift" && st.calibrated) {
        gameAudio.playSfx("chime", {
          volume: 0.55,
          rate: Math.max(0.75, 1.3 - st.timingNs / 900)
        });
      }
      return false;
    }
    autoHandleNextFlaggedStation() {
      if (this.screenMode !== "playing" || this.modalOpen || !this.currentEvent) return;
      const flagged = this.currentEvent.stations.find(
        (s) => s.kind === "noise" && !s.filtered || s.kind === "drift" && !s.calibrated
      );
      if (flagged) {
        this.handleStationClick(flagged.index);
      }
    }
    handlePrimaryKeyAction() {
      if (this.screenMode === "title") {
        this.startNewRun(true);
        return;
      }
      if (this.modalOpen) {
        this.hud.dismissActiveModal();
        return;
      }
      if (this.screenMode === "playing" && this.aimAngleRad !== null && !this.traceAnimating) {
        this.submitReconstruction();
      }
    }
    startVectorDrag(px, py) {
      this.isDraggingVector = true;
      this.updateVectorFromPointer(px, py);
    }
    updateVectorFromPointer(px, py) {
      const corePos = this.getShowerCoreWorldPos();
      const dx = px - corePos.x;
      const dy = py - corePos.y;
      if (Math.hypot(dx, dy) < 12) return;
      this.aimAngleRad = Math.atan2(dy, dx);
      const nearest = findNearestGalaxy(this.aimAngleRad);
      if (!this.selectedSource || this.selectedSource.id !== nearest.id) {
        this.selectedSource = nearest;
        gameAudio.playSfx("chime", { volume: 0.4, rate: 1.15 });
      }
      const deg = Math.round((this.aimAngleRad * 180 / Math.PI + 360) % 360);
      this.hud.updateAimStatus(nearest.name, deg);
      this.redrawVector();
    }
    selectGalaxySource(source) {
      this.aimAngleRad = source.angleRad;
      this.selectedSource = source;
      gameAudio.playSfx("chime", { volume: 0.6, rate: 1.2 });
      const deg = Math.round((source.angleRad * 180 / Math.PI + 360) % 360);
      this.hud.updateAimStatus(source.name, deg);
      this.redrawVector();
    }
    submitReconstruction() {
      if (!this.currentEvent || this.aimAngleRad === null || this.traceAnimating) return;
      const ev = this.currentEvent;
      const guessedSource = this.selectedSource ?? findNearestGalaxy(this.aimAngleRad);
      const sourceMatched = guessedSource.id === ev.source.id;
      const errDeg = angleDiffDeg(this.aimAngleRad, ev.trueSourceAngleRad);
      const energyDiff = Math.abs(this.energyLog - ev.trueEnergyLog);
      const energyAccuracyPct = Math.max(0, Math.round((1 - energyDiff / 1.5) * 100));
      const noiseCleared = ev.stations.filter((s) => s.kind === "noise" && s.filtered).length;
      const driftCalibrated = ev.stations.filter((s) => s.kind === "drift" && s.calibrated).length;
      let points = 0;
      points += sourceMatched ? 220 : Math.max(30, 140 - errDeg * 2);
      points += Math.round(energyAccuracyPct * 1.8);
      points += noiseCleared * 35 + driftCalibrated * 45;
      if (ev.isOmgEvent && sourceMatched) points += 200;
      if (sourceMatched && energyAccuracyPct >= 70) {
        this.streak++;
        points += Math.min(150, (this.streak - 1) * 30);
        gameAudio.playSfx("success", { volume: 0.85 });
        navigator.vibrate?.(25);
      } else {
        this.streak = 0;
        gameAudio.playSfx(sourceMatched ? "chime" : "error", { volume: 0.75 });
      }
      this.score += points;
      this.hud.updateHudMetrics(
        this.shiftNum,
        this.eventInShift,
        ev.eventsInShift,
        this.score,
        this.streak
      );
      this.onProfileChanged?.(this.score, sourceMatched ? 1 : 0, 0, true);
      const report = {
        eventId: ev.id,
        sourceName: ev.source.name,
        selectedSourceName: guessedSource.name,
        sourceMatched,
        angleErrorDeg: errDeg,
        energyAccuracyPct,
        trueEnergyLog: ev.trueEnergyLog,
        guessedEnergyLog: this.energyLog,
        noiseCleared,
        noiseTotal: ev.noiseCount,
        driftCalibrated,
        driftTotal: ev.driftCount,
        pointsEarned: points,
        fact: ev.source.fact,
        isOmgEvent: ev.isOmgEvent
      };
      this.shiftReports.push(report);
      this.allRunReports.push(report);
      this.traceAnimating = true;
      this.traceAnimProgress = 0;
      this.traceAnimTargetAngle = ev.trueSourceAngleRad;
      gameAudio.playSfx("energy_spike", { volume: 0.7, rate: 1.15 });
      const isLastInShift = this.eventInShift >= ev.eventsInShift;
      this.time.delayedCall(760, () => {
        this.traceAnimating = false;
        this.hud.showEventReport(report, isLastInShift);
      });
    }
    // ---------- VISUAL RENDERING ----------
    getShowerCoreWorldPos() {
      if (!this.currentEvent) return { x: this.centerX, y: this.centerY };
      return {
        x: this.centerX + this.currentEvent.coreNx * (this.gridWidthPx * 0.5),
        y: this.centerY + this.currentEvent.coreNy * (this.gridHeightPx * 0.5)
      };
    }
    refreshStationVisuals() {
      const ev = this.currentEvent;
      if (!ev) return;
      let remainingNoise = 0;
      let remainingDrift = 0;
      for (let i = 0; i < this.stationVisuals.length; i++) {
        const sv = this.stationVisuals[i];
        const st = ev.stations[i];
        if (!st) continue;
        if (st.kind === "idle" || st.kind === "noise" && st.filtered) {
          sv.sprite.setFrame(0);
          sv.sprite.setAlpha(0.75);
          sv.sprite.clearTint();
          sv.ring.setStrokeStyle(2, 62975, 0);
          sv.label.setVisible(false);
        } else if (st.kind === "noise" && !st.filtered) {
          remainingNoise++;
          sv.sprite.setFrame(1);
          sv.sprite.setAlpha(1);
          sv.sprite.setTint(16732120);
          sv.ring.setStrokeStyle(3, 16732120, 0.9);
          sv.label.setText(`NOISE ${st.timingNs}ns`);
          sv.label.setColor("#ff8ae6");
          sv.label.setVisible(true);
        } else if (st.kind === "drift" && !st.calibrated) {
          remainingDrift++;
          sv.sprite.setFrame(2);
          sv.sprite.setAlpha(1);
          sv.sprite.clearTint();
          sv.ring.setStrokeStyle(3, 16756782, 0.95);
          const badNs = st.timingNs + st.driftOffsetNs;
          sv.label.setText(`DRIFT ${badNs >= 0 ? "+" : ""}${badNs}ns`);
          sv.label.setColor("#ffd17a");
          sv.label.setVisible(true);
        } else {
          sv.sprite.setFrame(1);
          sv.sprite.setAlpha(1);
          sv.sprite.clearTint();
          const isFirst = st.timingNs <= 25;
          const ringColor = isFirst ? 16777215 : st.timingNs < 180 ? 62975 : 3900150;
          sv.ring.setStrokeStyle(isFirst ? 3.5 : 2.5, ringColor, 0.95);
          sv.label.setText(isFirst ? "0 ns \u2605" : `+${st.timingNs} ns`);
          sv.label.setColor(isFirst ? "#ffef99" : "#7ffaff");
          sv.label.setVisible(true);
        }
      }
      this.hud.updateEventClues(ev, remainingNoise, remainingDrift);
    }
    playStationBurst(stationIndex, color) {
      const sv = this.stationVisuals[stationIndex];
      if (!sv) return;
      const burst = this.add.circle(sv.sprite.x, sv.sprite.y, 12, color, 0.35);
      burst.setStrokeStyle(3, color, 0.95);
      burst.setBlendMode(import_phaser.default.BlendModes.ADD);
      burst.setDepth(15);
      this.tweens.add({
        targets: burst,
        radius: 44,
        alpha: 0,
        duration: 320,
        ease: "Quad.easeOut",
        onComplete: () => burst.destroy()
      });
    }
    triggerCascadeVisuals(ev) {
      const core = this.getShowerCoreWorldPos();
      this.cascadeBranches = [];
      this.cascadeClock = 0;
      const domeAngle = Math.atan2(core.y - this.domeSprite.y, core.x - this.domeSprite.x);
      this.domeSprite.setRotation(domeAngle + Math.PI * 0.5);
      const entryDist = this.compassRadiusPx * 1.1;
      const startX = core.x + Math.cos(ev.trueSourceAngleRad) * entryDist;
      const startY = core.y + Math.sin(ev.trueSourceAngleRad) * entryDist;
      const midX = (startX + core.x) * 0.5 + (Math.random() - 0.5) * 28;
      const midY = (startY + core.y) * 0.5 + (Math.random() - 0.5) * 28;
      this.cascadeBranches.push({
        x1: startX,
        y1: startY,
        x2: midX,
        y2: midY,
        width: ev.isOmgEvent ? 5 : 3.5,
        alpha: 0.95,
        delay: 0
      });
      this.cascadeBranches.push({
        x1: midX,
        y1: midY,
        x2: core.x,
        y2: core.y,
        width: ev.isOmgEvent ? 4.5 : 3,
        alpha: 0.9,
        delay: 0.06
      });
      for (const st of ev.stations) {
        if (st.kind === "signal" || st.kind === "drift") {
          const sv = this.stationVisuals[st.index];
          if (!sv) continue;
          const jx = (core.x + sv.sprite.x) * 0.5 + (Math.random() - 0.5) * 22;
          const jy = (core.y + sv.sprite.y) * 0.5 + (Math.random() - 0.5) * 22;
          const d = 0.08 + st.timingNs / 800 * 0.28;
          this.cascadeBranches.push({
            x1: core.x,
            y1: core.y,
            x2: jx,
            y2: jy,
            width: 2.2,
            alpha: 0.78,
            delay: d
          });
          this.cascadeBranches.push({
            x1: jx,
            y1: jy,
            x2: sv.sprite.x,
            y2: sv.sprite.y,
            width: 1.6,
            alpha: 0.68,
            delay: d + 0.04
          });
        }
      }
      this.cherenkovFlashRing.setPosition(core.x, core.y);
      this.cherenkovFlashRing.setRadius(16);
      this.cherenkovFlashRing.setFillStyle(62975, ev.isOmgEvent ? 0.34 : 0.22);
      this.cherenkovFlashRing.setStrokeStyle(ev.isOmgEvent ? 5 : 3, 8387327, 0.95);
      this.cherenkovFlashRing.setAlpha(1);
      this.tweens.killTweensOf(this.cherenkovFlashRing);
      this.tweens.add({
        targets: this.cherenkovFlashRing,
        radius: this.compassRadiusPx * (ev.isOmgEvent ? 1.15 : 0.85),
        alpha: 0,
        duration: ev.isOmgEvent ? 950 : 680,
        ease: "Cubic.easeOut"
      });
      if (this.screenMode === "playing") {
        gameAudio.playSfx("cascade", { volume: ev.isOmgEvent ? 0.9 : 0.68 });
      }
    }
    spawnDemoCascade() {
      const demoEv = generateShowerEvent(4, 2, Math.floor(Math.random() * 6));
      this.currentEvent = demoEv;
      this.triggerCascadeVisuals(demoEv);
      for (let i = 0; i < this.stationVisuals.length; i++) {
        const sv = this.stationVisuals[i];
        const st = demoEv.stations[i];
        sv.label.setVisible(false);
        if (st && st.kind === "signal") {
          sv.sprite.setFrame(1);
          sv.sprite.clearTint();
          sv.ring.setStrokeStyle(2, 62975, 0.55);
        } else {
          sv.sprite.setFrame(0);
          sv.sprite.clearTint();
          sv.ring.setStrokeStyle(2, 62975, 0);
        }
      }
    }
    redrawVector() {
      const g = this.vectorGfx;
      g.clear();
      for (const gv of this.galaxyVisuals) {
        const isSelected = this.selectedSource?.id === gv.source.id;
        gv.halo.setFillStyle(gv.source.colorNum, isSelected ? 0.38 : 0.12);
        gv.halo.setStrokeStyle(isSelected ? 3.5 : 1.5, gv.source.colorNum, isSelected ? 1 : 0.45);
        gv.label.setColor(isSelected ? "#00f5ff" : "#dbeafe");
      }
      if (this.screenMode !== "playing" || this.aimAngleRad === null) return;
      const core = this.getShowerCoreWorldPos();
      const len = this.compassRadiusPx + 10;
      const tipX = core.x + Math.cos(this.aimAngleRad) * len;
      const tipY = core.y + Math.sin(this.aimAngleRad) * len;
      const backX = core.x - Math.cos(this.aimAngleRad) * (this.compassRadiusPx * 0.42);
      const backY = core.y - Math.sin(this.aimAngleRad) * (this.compassRadiusPx * 0.42);
      g.lineStyle(2, 62975, 0.32);
      g.beginPath();
      g.moveTo(backX, backY);
      g.lineTo(core.x, core.y);
      g.strokePath();
      g.lineStyle(3.5, 62975, 0.92);
      g.beginPath();
      g.moveTo(core.x, core.y);
      g.lineTo(tipX, tipY);
      g.strokePath();
      const headLen = 14;
      const a1 = this.aimAngleRad + Math.PI * 0.82;
      const a2 = this.aimAngleRad - Math.PI * 0.82;
      g.fillStyle(62975, 1);
      g.fillTriangle(
        tipX,
        tipY,
        tipX + Math.cos(a1) * headLen,
        tipY + Math.sin(a1) * headLen,
        tipX + Math.cos(a2) * headLen,
        tipY + Math.sin(a2) * headLen
      );
      g.lineStyle(2.5, 16777215, 0.9);
      g.strokeCircle(core.x, core.y, 8);
    }
    // ---------- FRAME UPDATE ----------
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.pulseClock += dt;
      this.cascadeClock += dt;
      for (const gv of this.galaxyVisuals) {
        gv.sprite.rotation += dt * 0.22;
      }
      if (this.screenMode === "title") {
        this.ambientDemoTimer -= dt;
        if (this.ambientDemoTimer <= 0) {
          this.ambientDemoTimer = 2.8;
          this.spawnDemoCascade();
        }
      }
      if (this.screenMode === "playing" && this.currentEvent) {
        const pulse = 0.88 + Math.sin(this.pulseClock * 7.5) * 0.14;
        for (const st of this.currentEvent.stations) {
          const sv = this.stationVisuals[st.index];
          if (!sv) continue;
          if (st.kind === "noise" && !st.filtered || st.kind === "drift" && !st.calibrated) {
            sv.ring.setScale(pulse);
          } else if (st.kind === "signal" && st.timingNs <= 25) {
            sv.ring.setScale(0.95 + Math.sin(this.pulseClock * 5) * 0.08);
          } else {
            sv.ring.setScale(1);
          }
        }
      }
      this.renderCascadeAndTrace(dt);
      if (this.screenMode === "playing" && !this.modalOpen && !this.traceAnimating) {
        this.handleContinuousInputs(dt);
      }
    }
    renderCascadeAndTrace(dt) {
      const g = this.cascadeGfx;
      g.clear();
      const decay = this.screenMode === "title" ? Math.max(0, 1 - this.cascadeClock / 2.2) : Math.max(0.16, 1 - this.cascadeClock / 1.8);
      if (decay > 0.01) {
        for (const b of this.cascadeBranches) {
          if (this.cascadeClock < b.delay) continue;
          const segAlpha = b.alpha * decay;
          g.lineStyle(b.width * 2.4, 55807, segAlpha * 0.26);
          g.beginPath();
          g.moveTo(b.x1, b.y1);
          g.lineTo(b.x2, b.y2);
          g.strokePath();
          g.lineStyle(b.width, 10091519, segAlpha);
          g.beginPath();
          g.moveTo(b.x1, b.y1);
          g.lineTo(b.x2, b.y2);
          g.strokePath();
        }
      }
      if (this.traceAnimating) {
        this.traceAnimProgress = Math.min(1, this.traceAnimProgress + dt * 1.55);
        const core = this.getShowerCoreWorldPos();
        const totalLen = this.compassRadiusPx + 24;
        const curLen = totalLen * this.traceAnimProgress;
        const ex = core.x + Math.cos(this.traceAnimTargetAngle) * curLen;
        const ey = core.y + Math.sin(this.traceAnimTargetAngle) * curLen;
        g.lineStyle(9, 62975, 0.35);
        g.beginPath();
        g.moveTo(core.x, core.y);
        g.lineTo(ex, ey);
        g.strokePath();
        g.lineStyle(3.5, 16777215, 0.98);
        g.beginPath();
        g.moveTo(core.x, core.y);
        g.lineTo(ex, ey);
        g.strokePath();
        g.fillStyle(16764723, 1);
        g.fillCircle(ex, ey, 7);
      }
    }
    handleContinuousInputs(dt) {
      let rotInput = 0;
      let energyInput = 0;
      if (this.cursors?.left.isDown || this.keys?.A.isDown) rotInput -= 1;
      if (this.cursors?.right.isDown || this.keys?.D.isDown) rotInput += 1;
      if (this.cursors?.up.isDown || this.keys?.W.isDown) energyInput += 1;
      if (this.cursors?.down.isDown || this.keys?.S.isDown) energyInput -= 1;
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (pad) {
        if (Math.abs(pad.axes[0]) > 0.25) rotInput += pad.axes[0];
        if (Math.abs(pad.axes[1]) > 0.25) energyInput -= pad.axes[1];
        if (pad.buttons[0]?.pressed && this.gamepadCooldown <= 0) {
          this.gamepadCooldown = 0.35;
          this.handlePrimaryKeyAction();
        }
        if (pad.buttons[2]?.pressed && this.gamepadCooldown <= 0) {
          this.gamepadCooldown = 0.3;
          this.autoHandleNextFlaggedStation();
        }
      }
      if (rotInput !== 0) {
        const base = this.aimAngleRad ?? -Math.PI * 0.5;
        this.aimAngleRad = normalizeAngle(base + rotInput * dt * 2.1);
        const nearest = findNearestGalaxy(this.aimAngleRad);
        this.selectedSource = nearest;
        const deg = Math.round((this.aimAngleRad * 180 / Math.PI + 360) % 360);
        this.hud.updateAimStatus(nearest.name, deg);
        this.redrawVector();
      }
      if (energyInput !== 0) {
        const next = Math.max(18, Math.min(20.5, this.energyLog + energyInput * dt * 1.1));
        if (Math.abs(next - this.energyLog) >= 0.05) {
          this.energyLog = next;
          this.hud.setEnergyValue(next, false);
        }
      }
    }
    // ---------- DEBUG / PLAYTEST SNAPSHOT ----------
    getStateSnapshot() {
      const ev = this.currentEvent;
      const remainingNoise = ev ? ev.stations.filter((s) => s.kind === "noise" && !s.filtered).length : 0;
      const remainingDrift = ev ? ev.stations.filter((s) => s.kind === "drift" && !s.calibrated).length : 0;
      return {
        screen: this.screenMode,
        score: this.score,
        lives: 1,
        shift: this.shiftNum,
        eventIndex: this.eventInShift,
        streak: this.streak,
        aimAngleRad: this.aimAngleRad,
        selectedSourceId: this.selectedSource?.id ?? null,
        energyLog: this.energyLog,
        remainingNoise,
        remainingDrift,
        modalOpen: this.modalOpen,
        player: {
          shift: this.shiftNum,
          score: this.score,
          streak: this.streak
        }
      };
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/concepts.ts
  var TUTORIAL_SEQUENCE = [
    "air_shower",
    "timing_pips",
    "energy_calc"
  ];
  var CONCEPTS = {
    air_shower: {
      id: "air_shower",
      tabLabel: "Air-Showers",
      tag: "TUTORIAL 1 / 3 \u2022 COSMIC RAYS",
      title: "What Is a Cosmic Air-Shower?",
      body: "High above the desert, a single invisible proton from deep space slams into an air molecule. The collision shatters into billions of secondary particles (mostly muons) that rain down like a branching neon tree\u2014and create a brief flash of blue Cherenkov light.",
      glossaryTerm: "Cherenkov Light",
      glossaryDef: "A faint blue light flash made when charged particles zip through air or water faster than light travels through that medium\u2014like a sonic boom made of light!",
      svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0a1632"/>
            <stop offset="100%" stop-color="#050b19"/>
          </linearGradient>
        </defs>
        <rect width="460" height="140" rx="8" fill="url(#g1)"/>
        <line x1="20" y1="115" x2="440" y2="115" stroke="#2c4a7a" stroke-width="2"/>
        <circle cx="155" cy="18" r="6" fill="#ffcf33"/>
        <text x="168" y="22" fill="#ffe58f" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">1 Primary Proton (from Space)</text>
        <line x1="155" y1="24" x2="210" y2="52" stroke="#ffcf33" stroke-width="2.5" stroke-dasharray="4 3"/>
        <circle cx="210" cy="52" r="16" fill="#00f5ff" fill-opacity="0.22"/>
        <circle cx="210" cy="52" r="5" fill="#ffffff"/>
        <path d="M210 52 L170 86 L145 114 M210 52 L205 88 L195 114 M210 52 L245 84 L268 114 M245 84 L232 114 M170 86 L178 114" stroke="#00f5ff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <circle cx="145" cy="115" r="5" fill="#00f5ff"/>
        <circle cx="195" cy="115" r="5" fill="#00f5ff"/>
        <circle cx="232" cy="115" r="5" fill="#00f5ff"/>
        <circle cx="268" cy="115" r="5" fill="#00f5ff"/>
        <text x="275" y="60" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">Cherenkov Flash</text>
        <text x="275" y="75" fill="#9ab3d4" font-size="10" font-family="ChakraPetch, sans-serif">&amp; Muon Cascade</text>
        <text x="305" y="130" fill="#9ab3d4" font-size="10" font-family="ChakraPetch, sans-serif">Desert Detector Array</text>
      </svg>
    `
    },
    timing_pips: {
      id: "timing_pips",
      tabLabel: "Timing Pips",
      tag: "TUTORIAL 2 / 3 \u2022 DIRECTION",
      title: "Follow the Nanosecond Timing Pips",
      body: "A cosmic air-shower arrives like a tilted pancake sweeping across the desert. Stations closest to the incoming galaxy get hit FIRST (0 ns, bright white-cyan), and farther stations get hit LATER (+300 ns, deep blue). Drag across the array\u2014or tap a Galaxy Jet on the outer ring\u2014to point back toward the source!",
      glossaryTerm: "Nanosecond (ns)",
      glossaryDef: "One billionth of a second! Light travels only about 30 centimeters (1 foot) in a single nanosecond, letting scientists pinpoint the shower\u2019s angle.",
      svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <circle cx="72" cy="36" r="14" fill="#9b6bff" fill-opacity="0.35" stroke="#00f5ff" stroke-width="1.5"/>
        <line x1="56" y1="52" x2="88" y2="20" stroke="#00f5ff" stroke-width="2"/>
        <text x="95" y="34" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">Active Galaxy Jet</text>
        <text x="95" y="48" fill="#7ffaff" font-size="10" font-family="ChakraPetch, sans-serif">Point Arrival Vector Here!</text>
        <line x1="290" y1="106" x2="96" y2="44" stroke="#00f5ff" stroke-width="3" stroke-dasharray="6 4"/>
        <polygon points="90,42 104,39 100,51" fill="#00f5ff"/>
        <circle cx="170" cy="88" r="11" fill="#ffffff" stroke="#00f5ff" stroke-width="3"/>
        <text x="150" y="116" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">0 ns (FIRST)</text>
        <circle cx="245" cy="96" r="10" fill="#00d2ff" stroke="#00f5ff" stroke-width="2"/>
        <text x="228" y="122" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif">+180 ns</text>
        <circle cx="320" cy="104" r="9" fill="#2563eb" stroke="#60a5fa" stroke-width="2"/>
        <text x="296" y="128" fill="#9ab3d4" font-size="11" font-family="ChakraPetch, sans-serif">+380 ns (LAST)</text>
      </svg>
    `
    },
    energy_calc: {
      id: "energy_calc",
      tabLabel: "Energy Gauge",
      tag: "TUTORIAL 3 / 3 \u2022 ENERGY CALCULATOR",
      title: "Estimate Primary Proton Energy",
      body: "Check the bottom console clues: more triggered stations, a wider cascade spread (in km), and a brighter Cherenkov flash all mean a more energetic cosmic ray! Tune the Energy Slider to match the clues, watch the gauge spike, and press TRACE SOURCE.",
      glossaryTerm: "Electron-Volt (eV)",
      glossaryDef: "A tiny unit physicists use for subatomic energy. At 10\xB2\u2070 eV, one microscopic proton carries as much kinetic punch as a 100 km/h pitched baseball!",
      svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <rect x="26" y="84" width="76" height="32" rx="5" fill="#00d9ff" fill-opacity="0.25" stroke="#00d9ff"/>
        <text x="36" y="104" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">10\xB9\u2078 eV</text>
        <text x="28" y="75" fill="#9ab3d4" font-size="10" font-family="ChakraPetch, sans-serif">Small \u2022 4\u20136 hits</text>

        <rect x="132" y="64" width="90" height="52" rx="5" fill="#8a5cff" fill-opacity="0.28" stroke="#9b6bff"/>
        <text x="148" y="94" fill="#e5d4ff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">10\xB9\u2079 eV</text>
        <text x="134" y="55" fill="#9ab3d4" font-size="10" font-family="ChakraPetch, sans-serif">Medium \u2022 7\u201311 hits</text>

        <rect x="254" y="34" width="176" height="82" rx="6" fill="#ffcf33" fill-opacity="0.22" stroke="#ffcf33" stroke-width="2"/>
        <text x="270" y="66" fill="#ffcf33" font-size="13" font-family="ChakraPetch, sans-serif" font-weight="700">3.2 \xD7 10\xB2\u2070 eV ("OMG")</text>
        <text x="270" y="86" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif">Huge \u2022 14+ hits \u2022 95%+ Flash</text>
        <text x="270" y="104" fill="#ffe58f" font-size="10" font-family="ChakraPetch, sans-serif">= 100 km/h Baseball Punch!</text>
      </svg>
    `
    },
    noise_filter: {
      id: "noise_filter",
      tabLabel: "Noise Filter",
      tag: "NEW SYSTEM \u2022 SHIFT 2",
      title: "Filter Out Background Noise",
      body: "Real desert detectors pick up stray random muons and distant desert lightning! These false hits glow jagged MAGENTA with wild timing (like -650 ns or +1200 ns) far from the main shower. Tap or click each magenta station to filter it out before tracing.",
      glossaryTerm: "Signal-to-Noise Filtering",
      glossaryDef: "Separating real cosmic-ray shower data (coherent timing across neighbors) from random background static so your trajectory stays accurate.",
      svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <circle cx="130" cy="70" r="42" fill="#00f5ff" fill-opacity="0.1" stroke="#00f5ff" stroke-dasharray="4 4"/>
        <circle cx="115" cy="62" r="8" fill="#00f5ff"/>
        <circle cx="142" cy="78" r="8" fill="#00d2ff"/>
        <text x="78" y="126" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">Coherent Shower (KEEP)</text>
        <circle cx="335" cy="66" r="14" fill="#ff4fd8" fill-opacity="0.28" stroke="#ff4fd8" stroke-width="2.5"/>
        <line x1="325" y1="56" x2="345" y2="76" stroke="#ffffff" stroke-width="2.5"/>
        <line x1="345" y1="56" x2="325" y2="76" stroke="#ffffff" stroke-width="2.5"/>
        <text x="272" y="104" fill="#ff8ae6" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">Stray Noise (-720 ns)</text>
        <text x="282" y="122" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif">Tap to Purge!</text>
      </svg>
    `
    },
    sensor_drift: {
      id: "sensor_drift",
      tabLabel: "Clock Sync",
      tag: "NEW SYSTEM \u2022 SHIFT 3",
      title: "Calibrate Drifting Sensor Clocks",
      body: "Cold desert nights make atomic timing electronics drift out of sync! Stations flashing AMBER with a DRIFT warning are reporting wrong nanosecond times. Tap or click every amber station to re-zero its clock before aiming your arrival vector.",
      glossaryTerm: "Sensor Calibration",
      glossaryDef: "Re-zeroing an instrument against a GPS atomic clock reference so every station across the kilometer-wide grid shares the exact same nanosecond time.",
      svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <circle cx="120" cy="68" r="22" fill="#ffb02e" fill-opacity="0.22" stroke="#ffb02e" stroke-width="3"/>
        <text x="103" y="72" fill="#ffd17a" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">DRIFT</text>
        <text x="72" y="114" fill="#ffb02e" font-size="11" font-family="ChakraPetch, sans-serif">Clock off by \xB1400 ns</text>
        <line x1="175" y1="68" x2="275" y2="68" stroke="#00f5ff" stroke-width="2.5" stroke-dasharray="5 4"/>
        <polygon points="282,68 270,62 270,74" fill="#00f5ff"/>
        <text x="188" y="56" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">TAP TO RE-ZERO</text>
        <circle cx="335" cy="68" r="22" fill="#00f5ff" fill-opacity="0.22" stroke="#3dff9e" stroke-width="3"/>
        <text x="317" y="72" fill="#3dff9e" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">0.0 ns</text>
        <text x="292" y="114" fill="#3dff9e" font-size="11" font-family="ChakraPetch, sans-serif">Synced to GPS!</text>
      </svg>
    `
    },
    omg_particle: {
      id: "omg_particle",
      tabLabel: "OMG Particle",
      tag: "EXTREME ALERT \u2022 SHIFT 5",
      title: 'The "Oh-My-God" Particle!',
      body: "In 1991, a desert observatory in Utah detected a single subatomic proton moving at 99.9999999999999999999995% the speed of light\u2014carrying 40 million times more energy than the Large Hadron Collider! Watch for an enormous cascade spanning the entire array.",
      glossaryTerm: "3.2 \xD7 10\xB2\u2070 eV",
      glossaryDef: "Equal to ~51 Joules packed into ONE proton\u2014the kinetic energy of a 100 km/h baseball! Only the universe\u2019s most extreme active galaxy jets can launch particles this fast.",
      svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <circle cx="95" cy="70" r="26" fill="#ffcf33" fill-opacity="0.2" stroke="#ffcf33" stroke-width="2"/>
        <circle cx="95" cy="70" r="6" fill="#ffffff"/>
        <text x="58" y="118" fill="#ffe58f" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">1 Single Proton</text>
        <text x="215" y="76" fill="#00f5ff" font-size="22" font-family="ChakraPetch, sans-serif" font-weight="700">=</text>
        <circle cx="350" cy="70" r="24" fill="#eef7ff" stroke="#ff4fd8" stroke-width="2.5"/>
        <path d="M336 56 Q348 70 336 84 M364 56 Q352 70 364 84" stroke="#ff4fd8" stroke-width="2" fill="none"/>
        <text x="285" y="118" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">100 km/h Baseball Punch!</text>
      </svg>
    `
    }
  };

  // src/ui/HudController.ts
  var HudController = class extends eventemitter3_default {
    titleOverlay;
    hudTop;
    hudBottom;
    eduModal;
    resultModal;
    summaryModal;
    btnStart;
    chkTutorial;
    titleBestScore;
    titleBestTraced;
    hudShift;
    hudEvent;
    hudScore;
    hudStreak;
    objectiveBanner;
    btnGuide;
    btnMute;
    clueHits;
    clueSpread;
    clueCherenkov;
    clueNoiseBox;
    clueNoise;
    clueDriftBox;
    clueDrift;
    energySlider;
    energyReadout;
    energyAnalogy;
    energyGauge;
    gaugeSegs = [];
    btnEnergyMinus;
    btnEnergyPlus;
    aimStatus;
    btnTrace;
    eduTag;
    eduTitle;
    eduGuideTabs;
    eduDiagram;
    eduBody;
    eduGlossary;
    eduStepIndicator;
    btnEduSkip;
    btnEduNext;
    resultTag;
    resultTitle;
    resDir;
    resEnergy;
    resPoints;
    resultDetail;
    resultFact;
    btnResultNext;
    summaryTag;
    summaryTitle;
    summarySubtitle;
    summaryLog;
    summaryRank;
    btnSummaryNext;
    conceptQueue = [];
    currentConceptIndex = 0;
    guideMode = false;
    isCoarsePointer = false;
    isFinalSummary = false;
    constructor() {
      super();
      this.isCoarsePointer = typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);
      this.titleOverlay = this.el("title-overlay");
      this.hudTop = this.el("hud-top");
      this.hudBottom = this.el("hud-bottom");
      this.eduModal = this.el("edu-modal");
      this.resultModal = this.el("result-modal");
      this.summaryModal = this.el("summary-modal");
      this.btnStart = this.el("btn-start");
      this.chkTutorial = this.el("chk-tutorial");
      this.titleBestScore = this.el("title-best-score");
      this.titleBestTraced = this.el("title-best-traced");
      this.hudShift = this.el("hud-shift");
      this.hudEvent = this.el("hud-event");
      this.hudScore = this.el("hud-score");
      this.hudStreak = this.el("hud-streak");
      this.objectiveBanner = this.el("objective-banner");
      this.btnGuide = this.el("btn-guide");
      this.btnMute = this.el("btn-mute");
      this.clueHits = this.el("clue-hits");
      this.clueSpread = this.el("clue-spread");
      this.clueCherenkov = this.el("clue-cherenkov");
      this.clueNoiseBox = this.el("clue-noise-box");
      this.clueNoise = this.el("clue-noise");
      this.clueDriftBox = this.el("clue-drift-box");
      this.clueDrift = this.el("clue-drift");
      this.energySlider = this.el("energy-slider");
      this.energyReadout = this.el("energy-readout");
      this.energyAnalogy = this.el("energy-analogy");
      this.energyGauge = this.el("energy-gauge");
      this.btnEnergyMinus = this.el("btn-energy-minus");
      this.btnEnergyPlus = this.el("btn-energy-plus");
      this.aimStatus = this.el("aim-status");
      this.btnTrace = this.el("btn-trace");
      this.eduTag = this.el("edu-tag");
      this.eduTitle = this.el("edu-title");
      this.eduGuideTabs = this.el("edu-guide-tabs");
      this.eduDiagram = this.el("edu-diagram");
      this.eduBody = this.el("edu-body");
      this.eduGlossary = this.el("edu-glossary");
      this.eduStepIndicator = this.el("edu-step-indicator");
      this.btnEduSkip = this.el("btn-edu-skip");
      this.btnEduNext = this.el("btn-edu-next");
      this.resultTag = this.el("result-tag");
      this.resultTitle = this.el("result-title");
      this.resDir = this.el("res-dir");
      this.resEnergy = this.el("res-energy");
      this.resPoints = this.el("res-points");
      this.resultDetail = this.el("result-detail");
      this.resultFact = this.el("result-fact");
      this.btnResultNext = this.el("btn-result-next");
      this.summaryTag = this.el("summary-tag");
      this.summaryTitle = this.el("summary-title");
      this.summarySubtitle = this.el("summary-subtitle");
      this.summaryLog = this.el("summary-log");
      this.summaryRank = this.el("summary-rank");
      this.btnSummaryNext = this.el("btn-summary-next");
      this.buildEnergyGauge();
      this.bindEvents();
      this.updateEnergyDisplay(19);
    }
    el(id) {
      const found = document.getElementById(id);
      if (!found) throw new Error(`Missing DOM element #${id}`);
      return found;
    }
    buildEnergyGauge() {
      this.energyGauge.innerHTML = "";
      this.gaugeSegs = [];
      for (let i = 0; i < 16; i++) {
        const seg = document.createElement("div");
        seg.className = "gauge-seg";
        this.energyGauge.appendChild(seg);
        this.gaugeSegs.push(seg);
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.emit("uiClick");
        this.emit("startRequested", this.chkTutorial.checked);
      });
      this.energySlider.addEventListener("input", () => {
        const val = parseFloat(this.energySlider.value);
        this.updateEnergyDisplay(val);
        this.emit("energyChanged", val);
      });
      this.btnEnergyMinus.addEventListener("click", () => {
        const next = Math.max(18, Math.round((parseFloat(this.energySlider.value) - 0.1) * 10) / 10);
        this.setEnergyValue(next, true);
      });
      this.btnEnergyPlus.addEventListener("click", () => {
        const next = Math.min(20.5, Math.round((parseFloat(this.energySlider.value) + 0.1) * 10) / 10);
        this.setEnergyValue(next, true);
      });
      this.btnTrace.addEventListener("click", () => {
        this.emit("traceRequested");
      });
      this.btnMute.addEventListener("click", () => {
        this.emit("muteToggled");
      });
      this.btnGuide.addEventListener("click", () => {
        this.emit("uiClick");
        this.openFieldGuide();
      });
      const btnReplayFlash = document.getElementById("btn-replay-flash");
      btnReplayFlash?.addEventListener("click", () => {
        this.emit("replayFlashRequested");
      });
      this.btnEduNext.addEventListener("click", () => {
        this.emit("uiClick");
        if (this.guideMode) {
          this.closeEduModal();
          return;
        }
        if (this.currentConceptIndex < this.conceptQueue.length - 1) {
          this.currentConceptIndex++;
          this.renderCurrentConcept();
        } else {
          this.closeEduModal();
        }
      });
      this.btnEduSkip.addEventListener("click", () => {
        this.emit("uiClick");
        this.closeEduModal();
      });
      this.btnResultNext.addEventListener("click", () => {
        this.emit("uiClick");
        this.resultModal.classList.add("hidden");
        this.emit("modalStateChanged", false);
        this.emit("nextEventRequested");
      });
      this.btnSummaryNext.addEventListener("click", () => {
        this.emit("uiClick");
        this.summaryModal.classList.add("hidden");
        this.emit("modalStateChanged", false);
        if (this.isFinalSummary) {
          this.emit("restartRequested");
        } else {
          this.emit("nextShiftRequested");
        }
      });
    }
    setProfileStats(profile) {
      this.titleBestScore.textContent = `Best Score: ${profile.highScore}`;
      this.titleBestTraced.textContent = `Sources Traced: ${profile.totalSourcesTraced}`;
      this.chkTutorial.checked = !profile.tutorialSeen;
    }
    setMuteIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.hudTop.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.eduModal.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
    }
    showGameplayHud() {
      this.titleOverlay.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.hudBottom.classList.remove("hidden");
    }
    updateHudMetrics(shiftNum, eventInShift, eventsInShift, score, streak) {
      this.hudShift.textContent = `${shiftNum} / ${SHIFTS.length}`;
      this.hudEvent.textContent = `${eventInShift} / ${eventsInShift}`;
      this.hudScore.textContent = String(score);
      this.hudStreak.textContent = streak > 0 ? `${streak}\xD7` : "0";
    }
    updateEventClues(ev, remainingNoise, remainingDrift) {
      this.clueHits.textContent = `${ev.signalStationCount}`;
      this.clueSpread.textContent = `${ev.cascadeSpreadKm.toFixed(1)} km`;
      this.clueCherenkov.textContent = `${ev.cherenkovIntensityPct}%`;
      if (ev.noiseCount > 0) {
        this.clueNoiseBox.classList.remove("hidden");
        this.clueNoise.textContent = remainingNoise > 0 ? `${remainingNoise} left` : "Clean";
        this.clueNoiseBox.classList.toggle("alert-noise", remainingNoise > 0);
      } else {
        this.clueNoiseBox.classList.add("hidden");
      }
      if (ev.driftCount > 0) {
        this.clueDriftBox.classList.remove("hidden");
        this.clueDrift.textContent = remainingDrift > 0 ? `${remainingDrift} drift` : "Synced";
        this.clueDriftBox.classList.toggle("alert-drift", remainingDrift > 0);
      } else {
        this.clueDriftBox.classList.add("hidden");
      }
      const tapVerb = this.isCoarsePointer ? "Tap" : "Click";
      if (remainingNoise > 0) {
        this.objectiveBanner.textContent = `Step 1: ${tapVerb} ${remainingNoise} magenta NOISE station${remainingNoise > 1 ? "s" : ""} to purge stray static.`;
      } else if (remainingDrift > 0) {
        this.objectiveBanner.textContent = `Step 1: ${tapVerb} ${remainingDrift} amber DRIFT station${remainingDrift > 1 ? "s" : ""} to re-zero atomic clocks.`;
      } else if (ev.isOmgEvent) {
        this.objectiveBanner.textContent = `EXTREME "OH-MY-GOD" SHOWER! Aim back to the galaxy jet & spike the Energy Gauge!`;
      } else {
        this.objectiveBanner.textContent = `${this.isCoarsePointer ? "Drag on array or tap" : "Drag array or click"} a Galaxy Jet to aim from 0 ns, then tune Energy & Trace.`;
      }
    }
    updateAimStatus(sourceName, angleDeg) {
      if (sourceName && angleDeg !== null) {
        this.aimStatus.textContent = `AIM: ${sourceName.toUpperCase()}`;
        this.btnTrace.disabled = false;
      } else {
        this.aimStatus.textContent = this.isCoarsePointer ? "AIM: DRAG ARRAY OR TAP GALAXY" : "AIM: DRAG ARRAY OR CLICK GALAXY";
        this.btnTrace.disabled = true;
      }
    }
    setEnergyValue(val, emitEvent = false) {
      const clamped = Math.max(18, Math.min(20.5, Math.round(val * 10) / 10));
      this.energySlider.value = clamped.toFixed(1);
      this.updateEnergyDisplay(clamped);
      if (emitEvent) {
        this.emit("energyChanged", clamped);
      }
    }
    updateEnergyDisplay(logVal) {
      this.energyReadout.textContent = formatEnergySci(logVal);
      this.energyAnalogy.textContent = getEnergyAnalogy(logVal);
      const norm = (logVal - 18) / 2.5;
      const litCount = Math.max(1, Math.round(norm * this.gaugeSegs.length));
      this.gaugeSegs.forEach((seg, i) => {
        seg.className = "gauge-seg";
        if (i < litCount) {
          if (i >= 13) seg.classList.add("lit-omg");
          else if (i >= 9) seg.classList.add("lit-high");
          else if (i >= 5) seg.classList.add("lit-mid");
          else seg.classList.add("lit-low");
        }
      });
    }
    showTutorial() {
      this.guideMode = false;
      this.conceptQueue = [...TUTORIAL_SEQUENCE];
      this.currentConceptIndex = 0;
      this.eduGuideTabs.classList.add("hidden");
      this.btnEduSkip.classList.remove("hidden");
      this.renderCurrentConcept();
      this.eduModal.classList.remove("hidden");
      this.emit("modalStateChanged", true);
    }
    showConceptPopup(id) {
      this.guideMode = false;
      this.conceptQueue = [id];
      this.currentConceptIndex = 0;
      this.eduGuideTabs.classList.add("hidden");
      this.btnEduSkip.classList.add("hidden");
      this.renderCurrentConcept();
      this.eduModal.classList.remove("hidden");
      this.emit("modalStateChanged", true);
    }
    openFieldGuide() {
      this.guideMode = true;
      const allIds = [
        "air_shower",
        "timing_pips",
        "energy_calc",
        "noise_filter",
        "sensor_drift",
        "omg_particle"
      ];
      this.conceptQueue = allIds;
      this.currentConceptIndex = 0;
      this.eduGuideTabs.classList.remove("hidden");
      this.btnEduSkip.classList.add("hidden");
      this.renderGuideTabs();
      this.renderCurrentConcept();
      this.eduModal.classList.remove("hidden");
      this.emit("modalStateChanged", true);
    }
    renderGuideTabs() {
      this.eduGuideTabs.innerHTML = "";
      this.conceptQueue.forEach((cid, idx) => {
        const btn = document.createElement("button");
        btn.className = `guide-tab${idx === this.currentConceptIndex ? " active" : ""}`;
        btn.textContent = CONCEPTS[cid].tabLabel;
        btn.addEventListener("click", () => {
          this.emit("uiClick");
          this.currentConceptIndex = idx;
          this.renderGuideTabs();
          this.renderCurrentConcept();
        });
        this.eduGuideTabs.appendChild(btn);
      });
    }
    renderCurrentConcept() {
      const entry = CONCEPTS[this.conceptQueue[this.currentConceptIndex]];
      this.eduTag.textContent = this.guideMode ? "OBSERVATORY FIELD GUIDE" : entry.tag;
      this.eduTitle.textContent = entry.title;
      this.eduDiagram.innerHTML = entry.svgDiagram;
      this.eduBody.textContent = entry.body;
      this.eduGlossary.innerHTML = `<strong>Key Term \u2014 ${entry.glossaryTerm}:</strong> ${entry.glossaryDef}`;
      if (this.guideMode) {
        this.eduStepIndicator.textContent = "Reference Diagrams";
        this.btnEduNext.textContent = "CLOSE GUIDE";
      } else if (this.conceptQueue.length > 1) {
        this.eduStepIndicator.textContent = `Step ${this.currentConceptIndex + 1} of ${this.conceptQueue.length}`;
        this.btnEduNext.textContent = this.currentConceptIndex === this.conceptQueue.length - 1 ? "BEGIN SHIFT" : "NEXT STEP \u2192";
      } else {
        this.eduStepIndicator.textContent = "Observatory Alert";
        this.btnEduNext.textContent = "GOT IT \u2014 CONTINUE";
      }
    }
    closeEduModal() {
      if (this.eduModal.classList.contains("hidden")) return;
      this.eduModal.classList.add("hidden");
      this.emit("modalStateChanged", false);
    }
    showEventReport(report, isLastEventInShift) {
      this.resultTag.textContent = report.isOmgEvent ? 'LEGENDARY "OH-MY-GOD" EVENT RECONSTRUCTED' : "SHOWER RECONSTRUCTION REPORT";
      this.resultTitle.textContent = report.sourceMatched ? `Traced to ${report.sourceName}!` : `Close! True Source: ${report.sourceName}`;
      this.resDir.textContent = `\xB1${report.angleErrorDeg}\xB0`;
      this.resEnergy.textContent = `${report.energyAccuracyPct}%`;
      this.resPoints.textContent = `+${report.pointsEarned}`;
      const bonusParts = [];
      if (report.noiseTotal > 0) {
        bonusParts.push(`Noise Filtered: ${report.noiseCleared}/${report.noiseTotal}`);
      }
      if (report.driftTotal > 0) {
        bonusParts.push(`Clocks Synced: ${report.driftCalibrated}/${report.driftTotal}`);
      }
      const bonusLine = bonusParts.length > 0 ? ` (${bonusParts.join(" \u2022 ")})` : "";
      this.resultDetail.textContent = `True Energy: ${formatEnergySci(report.trueEnergyLog)} vs. Your Estimate: ${formatEnergySci(report.guessedEnergyLog)}.${bonusLine}`;
      this.resultFact.textContent = `Astrophysics Note: ${report.fact}`;
      this.btnResultNext.textContent = isLastEventInShift ? "VIEW SHIFT SUMMARY" : "NEXT COSMIC RAY";
      this.resultModal.classList.remove("hidden");
      this.emit("modalStateChanged", true);
    }
    showShiftSummary(shiftNum, reports, totalScore, isCampaignComplete) {
      this.isFinalSummary = isCampaignComplete;
      const shiftCfg = SHIFTS[Math.min(shiftNum - 1, SHIFTS.length - 1)];
      this.summaryTag.textContent = isCampaignComplete ? "OBSERVATORY CAMPAIGN COMPLETE" : `SHIFT ${shiftNum} LOG COMPLETE`;
      this.summaryTitle.textContent = isCampaignComplete ? "All 5 Observatory Shifts Complete!" : `Shift ${shiftNum}: ${shiftCfg.title} Complete`;
      const matched = reports.filter((r) => r.sourceMatched).length;
      this.summarySubtitle.textContent = isCampaignComplete ? `You traced ${matched} of ${reports.length} cosmic air-showers\u2014including the "Oh-My-God" particle\u2014back to their distant active galaxy jets!` : `Great work! You accurately matched ${matched} of ${reports.length} cosmic-ray sources this shift. Ready for deeper desert observations?`;
      this.summaryLog.innerHTML = "";
      for (const r of reports) {
        const row = document.createElement("div");
        row.className = "log-row";
        const badge = r.sourceMatched ? "\u2713" : "\u25B3";
        const omgBadge = r.isOmgEvent ? " \u26A1OMG" : "";
        row.innerHTML = `
        <span><strong>${badge} ${r.sourceName}${omgBadge}</strong></span>
        <span style="color: var(--cyan-soft);">${formatEnergySci(r.trueEnergyLog)} \u2022 +${r.pointsEarned} pts</span>
      `;
        this.summaryLog.appendChild(row);
      }
      this.summaryRank.textContent = `Rank: ${getPhysicistRank(totalScore)} (${totalScore} pts)`;
      this.btnSummaryNext.textContent = isCampaignComplete ? "NEW OBSERVATION RUN" : `START SHIFT ${shiftNum + 1}`;
      this.summaryModal.classList.remove("hidden");
      this.emit("modalStateChanged", true);
    }
    isAnyModalOpen() {
      return !this.eduModal.classList.contains("hidden") || !this.resultModal.classList.contains("hidden") || !this.summaryModal.classList.contains("hidden");
    }
    dismissActiveModal() {
      if (!this.eduModal.classList.contains("hidden")) {
        this.btnEduNext.click();
      } else if (!this.resultModal.classList.contains("hidden")) {
        this.btnResultNext.click();
      } else if (!this.summaryModal.classList.contains("hidden")) {
        this.btnSummaryNext.click();
      }
    }
  };

  // src/main.ts
  var DEFAULT_PROFILE = {
    schemaVersion: 1,
    highScore: 0,
    totalSourcesTraced: 0,
    highestShiftCleared: 0,
    tutorialSeen: false
  };
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function hydrateProfile() {
    const raw = await loadState("cosmic_shower_profile", DEFAULT_PROFILE);
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
      totalSourcesTraced: Number.isFinite(raw?.totalSourcesTraced) ? Number(raw.totalSourcesTraced) : 0,
      highestShiftCleared: Number.isFinite(raw?.highestShiftCleared) ? Number(raw.highestShiftCleared) : 0,
      tutorialSeen: Boolean(raw?.tutorialSeen)
    };
  }
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const profile = await hydrateProfile();
    const hud = new HudController();
    hud.setMuteIcon(gameAudio.isMuted());
    void gameAudio.preload();
    const scene = new ObservatoryScene();
    scene.configure(hud, profile, (score, sourcesTracedDelta, shiftCleared, tutorialSeen) => {
      let dirty = false;
      if (score > profile.highScore) {
        profile.highScore = score;
        dirty = true;
      }
      if (sourcesTracedDelta > 0) {
        profile.totalSourcesTraced += sourcesTracedDelta;
        dirty = true;
      }
      if (shiftCleared > profile.highestShiftCleared) {
        profile.highestShiftCleared = shiftCleared;
        dirty = true;
      }
      if (tutorialSeen && !profile.tutorialSeen) {
        profile.tutorialSeen = true;
        dirty = true;
      }
      if (dirty) {
        hud.setProfileStats(profile);
        void saveState("cosmic_shower_profile", profile);
      }
    });
    hud.on("uiClick", () => {
      gameAudio.playSfx("ui_click", { volume: 0.6 });
    });
    hud.on("muteToggled", () => {
      const muted = gameAudio.toggleMute();
      hud.setMuteIcon(muted);
    });
    hud.on("startRequested", (tutorialEnabled) => {
      scene.startNewRun(tutorialEnabled);
    });
    hud.on("energyChanged", (energyLog) => {
      scene.setEnergyLog(energyLog);
    });
    hud.on("traceRequested", () => {
      scene.submitReconstruction();
    });
    hud.on("replayFlashRequested", () => {
      scene.replayCurrentFlash();
    });
    hud.on("nextEventRequested", () => {
      scene.advanceAfterReport();
    });
    hud.on("nextShiftRequested", () => {
      scene.startNextShift();
    });
    hud.on("restartRequested", () => {
      scene.startNewRun(false);
    });
    hud.on("modalStateChanged", (open) => {
      scene.setModalOpen(open);
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#060b18",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
          g.canvas?.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }
      },
      scene: [scene]
    });
    registerAutoSave(
      () => ({ cosmic_shower_profile: profile }),
      { intervalMs: 12e3 }
    );
    window.game = {
      get state() {
        return scene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("ObservatoryScene");
      },
      resume() {
        game.scene.resume("ObservatoryScene");
      },
      startGame() {
        scene.startNewRun(false);
      },
      dismissModal() {
        hud.dismissActiveModal();
      },
      selectSource(sourceId) {
        scene.selectGalaxyById(sourceId);
      },
      setEnergyLog(logVal) {
        hud.setEnergyValue(logVal, true);
      },
      submitReconstruction() {
        scene.submitReconstruction();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXhjS2llNC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvT2JzZXJ2YXRvcnlTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9waHlzaWNzRGF0YS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL2NvbmNlcHRzLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBPYnNlcnZhdG9yeVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvT2JzZXJ2YXRvcnlTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHsgU2F2ZVByb2ZpbGUgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9QUk9GSUxFOiBTYXZlUHJvZmlsZSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICB0b3RhbFNvdXJjZXNUcmFjZWQ6IDAsXG4gIGhpZ2hlc3RTaGlmdENsZWFyZWQ6IDAsXG4gIHR1dG9yaWFsU2VlbjogZmFsc2Vcbn07XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIHVua25vd24gYXMge1xuICAgIHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKG5hbWU6IHN0cmluZykgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmRlZmluZWQgfTtcbiAgfSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHsgX3JlbmRlck9wdGlvbnM6IHsgd3JhcEZyYW1lOiBib29sZWFuIH0gfVxuICAgIHwgdW5kZWZpbmVkO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7XG4gICAgICAgIF9od1JlcGVhdFBhdGNoZWQ/OiBib29sZWFuO1xuICAgICAgICBydW46IChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICAgIGZyYW1lPzoge1xuICAgICAgICAgIHUwOiBudW1iZXI7XG4gICAgICAgICAgdjA6IG51bWJlcjtcbiAgICAgICAgICB1MTogbnVtYmVyO1xuICAgICAgICAgIHYxOiBudW1iZXI7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTPzogbnVtYmVyOyB3cmFwVD86IG51bWJlciB9IH07XG4gICAgICAgIH07XG4gICAgICAgIHV2TWF0cml4OiB7IHF1YWQ6IG51bWJlcltdIH07XG4gICAgICB9XG4gICAgfCB1bmRlZmluZWQ7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAoY3R4LCBnbywgZWwpIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGY/LnUwID09PSAwICYmXG4gICAgICBmPy52MCA9PT0gMSAmJlxuICAgICAgZj8udTEgPT09IDEgJiZcbiAgICAgIGY/LnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gaHlkcmF0ZVByb2ZpbGUoKTogUHJvbWlzZTxTYXZlUHJvZmlsZT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlUHJvZmlsZT4+KCdjb3NtaWNfc2hvd2VyX3Byb2ZpbGUnLCBERUZBVUxUX1BST0ZJTEUpO1xuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICB0b3RhbFNvdXJjZXNUcmFjZWQ6IE51bWJlci5pc0Zpbml0ZShyYXc/LnRvdGFsU291cmNlc1RyYWNlZCkgPyBOdW1iZXIocmF3LnRvdGFsU291cmNlc1RyYWNlZCkgOiAwLFxuICAgIGhpZ2hlc3RTaGlmdENsZWFyZWQ6IE51bWJlci5pc0Zpbml0ZShyYXc/LmhpZ2hlc3RTaGlmdENsZWFyZWQpID8gTnVtYmVyKHJhdy5oaWdoZXN0U2hpZnRDbGVhcmVkKSA6IDAsXG4gICAgdHV0b3JpYWxTZWVuOiBCb29sZWFuKHJhdz8udHV0b3JpYWxTZWVuKVxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250cy5yZWFkeSByZWplY3RzXG4gIH1cblxuICBjb25zdCBwcm9maWxlID0gYXdhaXQgaHlkcmF0ZVByb2ZpbGUoKTtcbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoKTtcbiAgaHVkLnNldE11dGVJY29uKGdhbWVBdWRpby5pc011dGVkKCkpO1xuXG4gIC8vIEtpY2sgb2ZmIGF1ZGlvIGFzc2V0IHByZWxvYWRpbmcgaW4gYmFja2dyb3VuZFxuICB2b2lkIGdhbWVBdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgT2JzZXJ2YXRvcnlTY2VuZSgpO1xuICBzY2VuZS5jb25maWd1cmUoaHVkLCBwcm9maWxlLCAoc2NvcmUsIHNvdXJjZXNUcmFjZWREZWx0YSwgc2hpZnRDbGVhcmVkLCB0dXRvcmlhbFNlZW4pID0+IHtcbiAgICBsZXQgZGlydHkgPSBmYWxzZTtcbiAgICBpZiAoc2NvcmUgPiBwcm9maWxlLmhpZ2hTY29yZSkge1xuICAgICAgcHJvZmlsZS5oaWdoU2NvcmUgPSBzY29yZTtcbiAgICAgIGRpcnR5ID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHNvdXJjZXNUcmFjZWREZWx0YSA+IDApIHtcbiAgICAgIHByb2ZpbGUudG90YWxTb3VyY2VzVHJhY2VkICs9IHNvdXJjZXNUcmFjZWREZWx0YTtcbiAgICAgIGRpcnR5ID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHNoaWZ0Q2xlYXJlZCA+IHByb2ZpbGUuaGlnaGVzdFNoaWZ0Q2xlYXJlZCkge1xuICAgICAgcHJvZmlsZS5oaWdoZXN0U2hpZnRDbGVhcmVkID0gc2hpZnRDbGVhcmVkO1xuICAgICAgZGlydHkgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAodHV0b3JpYWxTZWVuICYmICFwcm9maWxlLnR1dG9yaWFsU2Vlbikge1xuICAgICAgcHJvZmlsZS50dXRvcmlhbFNlZW4gPSB0cnVlO1xuICAgICAgZGlydHkgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAoZGlydHkpIHtcbiAgICAgIGh1ZC5zZXRQcm9maWxlU3RhdHMocHJvZmlsZSk7XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgnY29zbWljX3Nob3dlcl9wcm9maWxlJywgcHJvZmlsZSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBXaXJlIEhVRCAtPiBTY2VuZSBldmVudHNcbiAgaHVkLm9uKCd1aUNsaWNrJywgKCkgPT4ge1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycsIHsgdm9sdW1lOiAwLjYgfSk7XG4gIH0pO1xuXG4gIGh1ZC5vbignbXV0ZVRvZ2dsZWQnLCAoKSA9PiB7XG4gICAgY29uc3QgbXV0ZWQgPSBnYW1lQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGh1ZC5zZXRNdXRlSWNvbihtdXRlZCk7XG4gIH0pO1xuXG4gIGh1ZC5vbignc3RhcnRSZXF1ZXN0ZWQnLCAodHV0b3JpYWxFbmFibGVkKSA9PiB7XG4gICAgc2NlbmUuc3RhcnROZXdSdW4odHV0b3JpYWxFbmFibGVkKTtcbiAgfSk7XG5cbiAgaHVkLm9uKCdlbmVyZ3lDaGFuZ2VkJywgKGVuZXJneUxvZykgPT4ge1xuICAgIHNjZW5lLnNldEVuZXJneUxvZyhlbmVyZ3lMb2cpO1xuICB9KTtcblxuICBodWQub24oJ3RyYWNlUmVxdWVzdGVkJywgKCkgPT4ge1xuICAgIHNjZW5lLnN1Ym1pdFJlY29uc3RydWN0aW9uKCk7XG4gIH0pO1xuXG4gIGh1ZC5vbigncmVwbGF5Rmxhc2hSZXF1ZXN0ZWQnLCAoKSA9PiB7XG4gICAgc2NlbmUucmVwbGF5Q3VycmVudEZsYXNoKCk7XG4gIH0pO1xuXG4gIGh1ZC5vbignbmV4dEV2ZW50UmVxdWVzdGVkJywgKCkgPT4ge1xuICAgIHNjZW5lLmFkdmFuY2VBZnRlclJlcG9ydCgpO1xuICB9KTtcblxuICBodWQub24oJ25leHRTaGlmdFJlcXVlc3RlZCcsICgpID0+IHtcbiAgICBzY2VuZS5zdGFydE5leHRTaGlmdCgpO1xuICB9KTtcblxuICBodWQub24oJ3Jlc3RhcnRSZXF1ZXN0ZWQnLCAoKSA9PiB7XG4gICAgc2NlbmUuc3RhcnROZXdSdW4oZmFsc2UpO1xuICB9KTtcblxuICBodWQub24oJ21vZGFsU3RhdGVDaGFuZ2VkJywgKG9wZW4pID0+IHtcbiAgICBzY2VuZS5zZXRNb2RhbE9wZW4ob3Blbik7XG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNjBiMTgnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUlxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUidcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnKTtcbiAgICAgICAgZy5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXVxuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7IGNvc21pY19zaG93ZXJfcHJvZmlsZTogcHJvZmlsZSB9KSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnT2JzZXJ2YXRvcnlTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ09ic2VydmF0b3J5U2NlbmUnKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIHNjZW5lLnN0YXJ0TmV3UnVuKGZhbHNlKTtcbiAgICB9LFxuICAgIGRpc21pc3NNb2RhbCgpIHtcbiAgICAgIGh1ZC5kaXNtaXNzQWN0aXZlTW9kYWwoKTtcbiAgICB9LFxuICAgIHNlbGVjdFNvdXJjZShzb3VyY2VJZDogc3RyaW5nKSB7XG4gICAgICBzY2VuZS5zZWxlY3RHYWxheHlCeUlkKHNvdXJjZUlkKTtcbiAgICB9LFxuICAgIHNldEVuZXJneUxvZyhsb2dWYWw6IG51bWJlcikge1xuICAgICAgaHVkLnNldEVuZXJneVZhbHVlKGxvZ1ZhbCwgdHJ1ZSk7XG4gICAgfSxcbiAgICBzdWJtaXRSZWNvbnN0cnVjdGlvbigpIHtcbiAgICAgIHNjZW5lLnN1Ym1pdFJlY29uc3RydWN0aW9uKCk7XG4gICAgfVxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2FzY2FkZSdcbiAgfCAnY2hpbWUnXG4gIHwgJ2VuZXJneV9zcGlrZSdcbiAgfCAnY2FsaWJyYXRlJ1xuICB8ICdmaWx0ZXInXG4gIHwgJ3N1Y2Nlc3MnXG4gIHwgJ2Vycm9yJ1xuICB8ICd1aV9jbGljayc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9vYnNlcnZhdG9yeS5tcDMnLFxuICBjYXNjYWRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jYXNjYWRlLndhdicsXG4gIGNoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGltZS53YXYnLFxuICBlbmVyZ3lfc3Bpa2U6ICdhc3NldHMvYXVkaW8vc2Z4X2VuZXJneV9zcGlrZS53YXYnLFxuICBjYWxpYnJhdGU6ICdhc3NldHMvYXVkaW8vc2Z4X2NhbGlicmF0ZS53YXYnLFxuICBmaWx0ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2ZpbHRlci53YXYnLFxuICBzdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdWNjZXNzLndhdicsXG4gIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxuICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdWlfY2xpY2sud2F2J1xufTtcblxuY2xhc3MgT2JzZXJ2YXRvcnlBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb3NtaWNfc2hvd2VyX3RyYWNlcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1XG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5kaXNwb3NlKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVBdWRpbyA9IG5ldyBPYnNlcnZhdG9yeUF1ZGlvKCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgYW5nbGVEaWZmRGVnLFxuICBmaW5kTmVhcmVzdEdhbGF4eSxcbiAgR0FMQVhZX1NPVVJDRVMsXG4gIGdlbmVyYXRlU2hvd2VyRXZlbnQsXG4gIEdSSURfQ09MUyxcbiAgR1JJRF9ST1dTLFxuICBub3JtYWxpemVBbmdsZSxcbiAgU0hJRlRTXG59IGZyb20gJy4uL2RhdGEvcGh5c2ljc0RhdGEnO1xuaW1wb3J0IHR5cGUge1xuICBFdmVudFJlcG9ydCxcbiAgR2FsYXh5U291cmNlLFxuICBTYXZlUHJvZmlsZSxcbiAgU2NyZWVuTW9kZSxcbiAgU2hvd2VyRXZlbnQsXG4gIFN0YXRpb25TdGF0ZVxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuLi91aS9IdWRDb250cm9sbGVyJztcblxuaW50ZXJmYWNlIFN0YXRpb25WaXN1YWwge1xuICBpbmRleDogbnVtYmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgYmFzZVNjYWxlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBHYWxheHlWaXN1YWwge1xuICBzb3VyY2U6IEdhbGF4eVNvdXJjZTtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaGFsbzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgaGl0Wm9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG59XG5cbmludGVyZmFjZSBDYXNjYWRlQnJhbmNoIHtcbiAgeDE6IG51bWJlcjtcbiAgeTE6IG51bWJlcjtcbiAgeDI6IG51bWJlcjtcbiAgeTI6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgZGVsYXk6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGh1ZCE6IEh1ZENvbnRyb2xsZXI7XG4gIHByaXZhdGUgb25Qcm9maWxlQ2hhbmdlZD86IChzY29yZTogbnVtYmVyLCBzb3VyY2VzVHJhY2VkRGVsdGE6IG51bWJlciwgc2hpZnRDbGVhcmVkOiBudW1iZXIsIHR1dG9yaWFsU2VlbjogYm9vbGVhbikgPT4gdm9pZDtcblxuICAvLyBCYWNrZ3JvdW5kICYgd29ybGQgdmlzdWFsc1xuICBwcml2YXRlIGRlc2VydFRpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBncmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNhc2NhZGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdmVjdG9yR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGRvbWVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY2hlcmVua292Rmxhc2hSaW5nITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBzdGF0aW9uVmlzdWFsczogU3RhdGlvblZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgZ2FsYXh5VmlzdWFsczogR2FsYXh5VmlzdWFsW10gPSBbXTtcblxuICAvLyBMYXlvdXQgZ2VvbWV0cnlcbiAgcHJpdmF0ZSBjZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIGNlbnRlclkgPSAzNjA7XG4gIHByaXZhdGUgZ3JpZFdpZHRoUHggPSA0NjA7XG4gIHByaXZhdGUgZ3JpZEhlaWdodFB4ID0gMzEwO1xuICBwcml2YXRlIGNvbXBhc3NSYWRpdXNQeCA9IDI0MDtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuTW9kZTogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2hpZnROdW0gPSAxO1xuICBwcml2YXRlIGV2ZW50SW5TaGlmdCA9IDE7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgdHV0b3JpYWxFbmFibGVkID0gdHJ1ZTtcbiAgcHJpdmF0ZSBjdXJyZW50RXZlbnQ6IFNob3dlckV2ZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2hpZnRSZXBvcnRzOiBFdmVudFJlcG9ydFtdID0gW107XG4gIHByaXZhdGUgYWxsUnVuUmVwb3J0czogRXZlbnRSZXBvcnRbXSA9IFtdO1xuXG4gIC8vIFBsYXllciBjb250cm9scyBzdGF0ZVxuICBwcml2YXRlIGFpbUFuZ2xlUmFkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZFNvdXJjZTogR2FsYXh5U291cmNlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZW5lcmd5TG9nID0gMTkuMDtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nVmVjdG9yID0gZmFsc2U7XG4gIHByaXZhdGUgbW9kYWxPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgdHJhY2VBbmltYXRpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0cmFjZUFuaW1Qcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgdHJhY2VBbmltVGFyZ2V0QW5nbGUgPSAwO1xuXG4gIC8vIENhc2NhZGUgYW5pbWF0aW9uXG4gIHByaXZhdGUgY2FzY2FkZUJyYW5jaGVzOiBDYXNjYWRlQnJhbmNoW10gPSBbXTtcbiAgcHJpdmF0ZSBjYXNjYWRlQ2xvY2sgPSAwO1xuICBwcml2YXRlIGFtYmllbnREZW1vVGltZXIgPSAwO1xuICBwcml2YXRlIHB1bHNlQ2xvY2sgPSAwO1xuXG4gIC8vIElucHV0IGtleXNcbiAgcHJpdmF0ZSBjdXJzb3JzPzogUGhhc2VyLlR5cGVzLklucHV0LktleWJvYXJkLkN1cnNvcktleXM7XG4gIHByaXZhdGUga2V5cz86IFJlY29yZDxzdHJpbmcsIFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk+O1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ09ic2VydmF0b3J5U2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBjb25maWd1cmUoXG4gICAgaHVkOiBIdWRDb250cm9sbGVyLFxuICAgIHByb2ZpbGU6IFNhdmVQcm9maWxlLFxuICAgIG9uUHJvZmlsZUNoYW5nZWQ6IChzY29yZTogbnVtYmVyLCBzb3VyY2VzVHJhY2VkRGVsdGE6IG51bWJlciwgc2hpZnRDbGVhcmVkOiBudW1iZXIsIHR1dG9yaWFsU2VlbjogYm9vbGVhbikgPT4gdm9pZFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmh1ZCA9IGh1ZDtcbiAgICB0aGlzLm9uUHJvZmlsZUNoYW5nZWQgPSBvblByb2ZpbGVDaGFuZ2VkO1xuICAgIHRoaXMuaHVkLnNldFByb2ZpbGVTdGF0cyhwcm9maWxlKTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkZXNlcnRfbmlnaHQnLCAnYXNzZXRzL2JhY2tncm91bmRzL2Rlc2VydF9uaWdodC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2RldGVjdG9yX3N0YXRpb24nLCAnYXNzZXRzL3Nwcml0ZXMvZGV0ZWN0b3Jfc3RhdGlvbl80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogMjU2LFxuICAgICAgZnJhbWVIZWlnaHQ6IDI1NlxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb2JzZXJ2YXRvcnlfZG9tZScsICdhc3NldHMvc3ByaXRlcy9vYnNlcnZhdG9yeV9kb21lLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2FsYXh5X2pldCcsICdhc3NldHMvc3ByaXRlcy9nYWxheHlfamV0LnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHNpbmdsZXRvbiBzY2VuZSBzdGF0ZSBjbGVhbmx5XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgICB0aGlzLmlzRHJhZ2dpbmdWZWN0b3IgPSBmYWxzZTtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMudHJhY2VBbmltYXRpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmNhc2NhZGVCcmFuY2hlcyA9IFtdO1xuICAgIHRoaXMuc3RhdGlvblZpc3VhbHMgPSBbXTtcbiAgICB0aGlzLmdhbGF4eVZpc3VhbHMgPSBbXTtcbiAgICB0aGlzLmFtYmllbnREZW1vVGltZXIgPSAwLjY7XG4gICAgdGhpcy5wdWxzZUNsb2NrID0gMDtcblxuICAgIC8vIFNlYW1sZXNzIGRlc2VydCBiYWNrZHJvcFxuICAgIHRoaXMuZGVzZXJ0VGlsZSA9IHRoaXMuYWRkLnRpbGVTcHJpdGUoMCwgMCwgdGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQsICdkZXNlcnRfbmlnaHQnKTtcbiAgICB0aGlzLmRlc2VydFRpbGUuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMuZGVzZXJ0VGlsZS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSBjb29yZGluYXRlIGdyaWQgJiBjb21wYXNzIGdyYXBoaWNzXG4gICAgdGhpcy5ncmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIENoZXJlbmtvdiBmbGFzaCBleHBhbmRpbmcgcmluZ1xuICAgIHRoaXMuY2hlcmVua292Rmxhc2hSaW5nID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDIwLCAweDAwZjVmZiwgMC4wKTtcbiAgICB0aGlzLmNoZXJlbmtvdkZsYXNoUmluZy5zZXRTdHJva2VTdHlsZSg0LCAweDAwZjVmZiwgMC4wKTtcbiAgICB0aGlzLmNoZXJlbmtvdkZsYXNoUmluZy5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKTtcbiAgICB0aGlzLmNoZXJlbmtvdkZsYXNoUmluZy5zZXREZXB0aCg0KTtcblxuICAgIC8vIE5lb24tY3lhbiBicmFuY2hpbmcgcGFydGljbGUgY2FzY2FkZSBsYXllclxuICAgIHRoaXMuY2FzY2FkZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5jYXNjYWRlR2Z4LnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuXG4gICAgLy8gT2JzZXJ2YXRvcnkgZmx1b3Jlc2NlbmNlIHRlbGVzY29wZSBkb21lXG4gICAgdGhpcy5kb21lU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ29ic2VydmF0b3J5X2RvbWUnKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIEJ1aWxkIDZ4NSBkZXNlcnQgZGV0ZWN0b3Igc3RhdGlvbnNcbiAgICBjb25zdCB0b3RhbFN0YXRpb25zID0gR1JJRF9DT0xTICogR1JJRF9ST1dTO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdG90YWxTdGF0aW9uczsgaSsrKSB7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDI0LCAweDAwZjVmZiwgMC4wKTtcbiAgICAgIHJpbmcuc2V0U3Ryb2tlU3R5bGUoMi41LCAweDAwZjVmZiwgMC4wKTtcbiAgICAgIHJpbmcuc2V0RGVwdGgoNyk7XG5cbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLnNwcml0ZSgwLCAwLCAnZGV0ZWN0b3Jfc3RhdGlvbicsIDApO1xuICAgICAgc3ByaXRlLnNldERlcHRoKDgpO1xuICAgICAgc3ByaXRlLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICAgIHNwcml0ZS5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxPcGVuIHx8IHRoaXMudHJhY2VBbmltYXRpbmcpIHJldHVybjtcbiAgICAgICAgY29uc3QgaGFuZGxlZCA9IHRoaXMuaGFuZGxlU3RhdGlvbkNsaWNrKGkpO1xuICAgICAgICBpZiAoIWhhbmRsZWQpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0VmVjdG9yRHJhZyhwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2VlZjdmZicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNiwgMTQsIDMyLCAwLjgyKScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMiB9XG4gICAgICB9KTtcbiAgICAgIGxhYmVsLnNldE9yaWdpbigwLjUsIDApO1xuICAgICAgbGFiZWwuc2V0RGVwdGgoMTIpO1xuICAgICAgbGFiZWwuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIHRoaXMuc3RhdGlvblZpc3VhbHMucHVzaCh7XG4gICAgICAgIGluZGV4OiBpLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGxhYmVsLFxuICAgICAgICByaW5nLFxuICAgICAgICBiYXNlU2NhbGU6IDAuMlxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQnVpbGQgNiBkaXN0YW50IEFjdGl2ZSBHYWxheHkgSmV0cyBhcm91bmQgc2t5IGNvbXBhc3NcbiAgICBmb3IgKGNvbnN0IHNvdXJjZSBvZiBHQUxBWFlfU09VUkNFUykge1xuICAgICAgY29uc3QgaGFsbyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCAyOCwgc291cmNlLmNvbG9yTnVtLCAwLjE0KTtcbiAgICAgIGhhbG8uc2V0U3Ryb2tlU3R5bGUoMiwgc291cmNlLmNvbG9yTnVtLCAwLjU1KTtcbiAgICAgIGhhbG8uc2V0RGVwdGgoOSk7XG5cbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdnYWxheHlfamV0Jyk7XG4gICAgICBzcHJpdGUuc2V0VGludChzb3VyY2UuY29sb3JOdW0pO1xuICAgICAgc3ByaXRlLnNldERlcHRoKDEwKTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsIHNvdXJjZS5zaG9ydE5hbWUsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNiwgMTMsIDMwLCAwLjg2KScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9XG4gICAgICB9KTtcbiAgICAgIGxhYmVsLnNldE9yaWdpbigwLjUsIDApO1xuICAgICAgbGFiZWwuc2V0RGVwdGgoMTMpO1xuXG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGQuem9uZSgwLCAwLCA3MiwgNzIpLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICAgIGhpdFpvbmUuc2V0RGVwdGgoMTQpO1xuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsT3BlbiB8fCB0aGlzLnRyYWNlQW5pbWF0aW5nKSByZXR1cm47XG4gICAgICAgIHRoaXMuc2VsZWN0R2FsYXh5U291cmNlKHNvdXJjZSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5nYWxheHlWaXN1YWxzLnB1c2goeyBzb3VyY2UsIHNwcml0ZSwgbGFiZWwsIGhhbG8sIGhpdFpvbmUgfSk7XG4gICAgfVxuXG4gICAgLy8gQXJyaXZhbCB2ZWN0b3Igb3ZlcmxheSBncmFwaGljc1xuICAgIHRoaXMudmVjdG9yR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMSk7XG5cbiAgICAvLyBQb2ludGVyIGRyYWcgYWltaW5nIGFjcm9zcyB0aGUgZGVzZXJ0IGFycmF5XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIGN1cnJlbnRseU92ZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0W10pID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsT3BlbiB8fCB0aGlzLnRyYWNlQW5pbWF0aW5nKSByZXR1cm47XG4gICAgICBpZiAoY3VycmVudGx5T3Zlci5sZW5ndGggPT09IDApIHtcbiAgICAgICAgdGhpcy5zdGFydFZlY3RvckRyYWcocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nVmVjdG9yIHx8IHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxPcGVuIHx8IHRoaXMudHJhY2VBbmltYXRpbmcpIHJldHVybjtcbiAgICAgIHRoaXMudXBkYXRlVmVjdG9yRnJvbVBvaW50ZXIocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0RyYWdnaW5nVmVjdG9yID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBjb250cm9sc1xuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmN1cnNvcnMgPSB0aGlzLmlucHV0LmtleWJvYXJkLmNyZWF0ZUN1cnNvcktleXMoKTtcbiAgICAgIHRoaXMua2V5cyA9IHtcbiAgICAgICAgQTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpLFxuICAgICAgICBEOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRCksXG4gICAgICAgIFc6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKSxcbiAgICAgICAgUzogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlMpLFxuICAgICAgICBFOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRSksXG4gICAgICAgIFNQQUNFOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpLFxuICAgICAgICBFTlRFUjogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkVOVEVSKVxuICAgICAgfTtcblxuICAgICAgdGhpcy5rZXlzLkUub24oJ2Rvd24nLCAoKSA9PiB0aGlzLmF1dG9IYW5kbGVOZXh0RmxhZ2dlZFN0YXRpb24oKSk7XG4gICAgICB0aGlzLmtleXMuU1BBQ0Uub24oJ2Rvd24nLCAoKSA9PiB0aGlzLmhhbmRsZVByaW1hcnlLZXlBY3Rpb24oKSk7XG4gICAgICB0aGlzLmtleXMuRU5URVIub24oJ2Rvd24nLCAoKSA9PiB0aGlzLmhhbmRsZVByaW1hcnlLZXlBY3Rpb24oKSk7XG4gICAgfVxuXG4gICAgLy8gUmVzcG9uc2l2ZSBsYXlvdXRcbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRTY2VuZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBLaWNrIG9mZiBhbWJpZW50IHRpdGxlLXNjcmVlbiBkZW1vIHNob3dlciBpbW1lZGlhdGVseVxuICAgIHRoaXMuc3Bhd25EZW1vQ2FzY2FkZSgpO1xuICB9XG5cbiAgcHVibGljIGxheW91dFNjZW5lKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgzMjAsIGhlaWdodCk7XG5cbiAgICB0aGlzLmRlc2VydFRpbGUuc2V0U2l6ZSh3LCBoKTtcblxuICAgIC8vIFJlc2VydmUgc2FmZSB2ZXJ0aWNhbCBtYXJnaW5zIGZvciB0b3AgSFVEIGFuZCBib3R0b20gcmVjb25zdHJ1Y3Rpb24gY29uc29sZVxuICAgIGNvbnN0IGlzTmFycm93ID0gdyA8IDYyMDtcbiAgICBjb25zdCBpc1Nob3J0TGFuZHNjYXBlID0gaCA8IDQ1MDtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNTaG9ydExhbmRzY2FwZSA/IDU0IDogaXNOYXJyb3cgPyA2NCA6IDc0O1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBpc1Nob3J0TGFuZHNjYXBlID8gOTIgOiBpc05hcnJvdyA/IDE3NiA6IDEzODtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMTgwLCBoIC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuICAgIGNvbnN0IHVzYWJsZVcgPSBNYXRoLm1heCgyNjAsIHcgLSAoaXNOYXJyb3cgPyAyNCA6IDY0KSk7XG5cbiAgICB0aGlzLmNlbnRlclggPSB3ICogMC41O1xuICAgIHRoaXMuY2VudGVyWSA9IHRvcFNhZmUgKyB1c2FibGVIICogMC41O1xuXG4gICAgLy8gQ29tcGFzcyByaW5nIHJhZGl1cyBmaXRzIGNvbWZvcnRhYmx5IHdpdGggcm9vbSBmb3IgZ2FsYXh5IGljb25zICsgbGFiZWxzXG4gICAgY29uc3QgbWF4UmFkaXVzID0gTWF0aC5taW4odXNhYmxlVyAqIChpc05hcnJvdyA/IDAuMzcgOiAwLjQ0KSwgdXNhYmxlSCAqIDAuNDIpO1xuICAgIHRoaXMuY29tcGFzc1JhZGl1c1B4ID0gTWF0aC5tYXgoMTAwLCBNYXRoLm1pbigyNzUsIG1heFJhZGl1cykpO1xuXG4gICAgLy8gRGV0ZWN0b3IgZ3JpZCBzaXRzIGNsZWFubHkgaW5zaWRlIHRoZSBjb21wYXNzIHJpbmdcbiAgICB0aGlzLmdyaWRXaWR0aFB4ID0gdGhpcy5jb21wYXNzUmFkaXVzUHggKiAxLjI0O1xuICAgIHRoaXMuZ3JpZEhlaWdodFB4ID0gdGhpcy5jb21wYXNzUmFkaXVzUHggKiAwLjk0O1xuXG4gICAgLy8gUG9zaXRpb24gb2JzZXJ2YXRvcnkgZG9tZSBhdCBib3R0b20tbGVmdCBlZGdlIG9mIGNvbXBhc3MgcmluZ1xuICAgIGNvbnN0IGRvbWVBbmdsZSA9IE1hdGguUEkgKiAwLjgyO1xuICAgIGNvbnN0IGRvbWVEaXN0ID0gdGhpcy5jb21wYXNzUmFkaXVzUHggKiAwLjg2O1xuICAgIHRoaXMuZG9tZVNwcml0ZS5zZXRQb3NpdGlvbihcbiAgICAgIHRoaXMuY2VudGVyWCArIE1hdGguY29zKGRvbWVBbmdsZSkgKiBkb21lRGlzdCxcbiAgICAgIHRoaXMuY2VudGVyWSArIE1hdGguc2luKGRvbWVBbmdsZSkgKiBkb21lRGlzdFxuICAgICk7XG4gICAgY29uc3QgZG9tZVNjYWxlID0gTWF0aC5tYXgoMC4xNCwgTWF0aC5taW4oMC4yOCwgdGhpcy5jb21wYXNzUmFkaXVzUHggLyA4ODApKTtcbiAgICB0aGlzLmRvbWVTcHJpdGUuc2V0U2NhbGUoZG9tZVNjYWxlKTtcblxuICAgIC8vIFBvc2l0aW9uIHN0YXRpb25zXG4gICAgY29uc3Qgc3RhdGlvblNjYWxlID0gTWF0aC5tYXgoMC4xMSwgTWF0aC5taW4oMC4yMSwgdGhpcy5ncmlkV2lkdGhQeCAvIDIxNTApKTtcbiAgICBjb25zdCBjZWxsVyA9IHRoaXMuZ3JpZFdpZHRoUHggLyAoR1JJRF9DT0xTIC0gMSk7XG4gICAgY29uc3QgY2VsbEggPSB0aGlzLmdyaWRIZWlnaHRQeCAvIChHUklEX1JPV1MgLSAxKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zdGF0aW9uVmlzdWFscy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3YgPSB0aGlzLnN0YXRpb25WaXN1YWxzW2ldO1xuICAgICAgY29uc3QgY29sID0gaSAlIEdSSURfQ09MUztcbiAgICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoaSAvIEdSSURfQ09MUyk7XG4gICAgICBjb25zdCBzeCA9IHRoaXMuY2VudGVyWCAtIHRoaXMuZ3JpZFdpZHRoUHggKiAwLjUgKyBjb2wgKiBjZWxsVztcbiAgICAgIGNvbnN0IHN5ID0gdGhpcy5jZW50ZXJZIC0gdGhpcy5ncmlkSGVpZ2h0UHggKiAwLjUgKyByb3cgKiBjZWxsSDtcbiAgICAgIHN2LmJhc2VTY2FsZSA9IHN0YXRpb25TY2FsZTtcbiAgICAgIHN2LnNwcml0ZS5zZXRQb3NpdGlvbihzeCwgc3kpO1xuICAgICAgc3Yuc3ByaXRlLnNldFNjYWxlKHN0YXRpb25TY2FsZSk7XG4gICAgICBzdi5yaW5nLnNldFBvc2l0aW9uKHN4LCBzeSk7XG4gICAgICBzdi5yaW5nLnNldFJhZGl1cyhNYXRoLm1heCgxNCwgc3RhdGlvblNjYWxlICogMTM1KSk7XG4gICAgICBzdi5sYWJlbC5zZXRQb3NpdGlvbihzeCwgc3kgKyBNYXRoLm1heCgxNCwgc3RhdGlvblNjYWxlICogMTE4KSk7XG4gICAgICBzdi5sYWJlbC5zZXRGb250U2l6ZShpc05hcnJvdyA/ICcxMHB4JyA6ICcxMnB4Jyk7XG4gICAgfVxuXG4gICAgLy8gUG9zaXRpb24gQWN0aXZlIEdhbGF4eSBKZXRzIG9uIG91dGVyIGNvbXBhc3MgcmluZ1xuICAgIGNvbnN0IGdhbGF4eVNjYWxlID0gTWF0aC5tYXgoMC4xNCwgTWF0aC5taW4oMC4yNCwgdGhpcy5jb21wYXNzUmFkaXVzUHggLyA5ODApKTtcbiAgICBjb25zdCBnYWxheHlPcmJpdCA9IHRoaXMuY29tcGFzc1JhZGl1c1B4ICsgKGlzTmFycm93ID8gMTIgOiAxOCk7XG4gICAgZm9yIChjb25zdCBndiBvZiB0aGlzLmdhbGF4eVZpc3VhbHMpIHtcbiAgICAgIGNvbnN0IGd4ID0gdGhpcy5jZW50ZXJYICsgTWF0aC5jb3MoZ3Yuc291cmNlLmFuZ2xlUmFkKSAqIGdhbGF4eU9yYml0O1xuICAgICAgY29uc3QgZ3kgPSB0aGlzLmNlbnRlclkgKyBNYXRoLnNpbihndi5zb3VyY2UuYW5nbGVSYWQpICogZ2FsYXh5T3JiaXQ7XG4gICAgICBndi5zcHJpdGUuc2V0UG9zaXRpb24oZ3gsIGd5KTtcbiAgICAgIGd2LnNwcml0ZS5zZXRTY2FsZShnYWxheHlTY2FsZSk7XG4gICAgICBndi5oYWxvLnNldFBvc2l0aW9uKGd4LCBneSk7XG4gICAgICBndi5oYWxvLnNldFJhZGl1cyhNYXRoLm1heCgxOCwgZ2FsYXh5U2NhbGUgKiAxMzUpKTtcbiAgICAgIGd2LmhpdFpvbmUuc2V0UG9zaXRpb24oZ3gsIGd5KTtcbiAgICAgIGd2LmxhYmVsLnNldFBvc2l0aW9uKGd4LCBneSArIE1hdGgubWF4KDE3LCBnYWxheHlTY2FsZSAqIDEyNSkpO1xuICAgICAgZ3YubGFiZWwuc2V0Rm9udFNpemUoaXNOYXJyb3cgPyAnMTBweCcgOiAnMTJweCcpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0dyaWRBbmRDb21wYXNzKCk7XG4gICAgdGhpcy5yZWRyYXdWZWN0b3IoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dyaWRBbmRDb21wYXNzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdyaWRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gT3V0ZXIgY29tcGFzcyByaW5nXG4gICAgZy5saW5lU3R5bGUoMS41LCAweDAwZjVmZiwgMC4yNCk7XG4gICAgZy5zdHJva2VDaXJjbGUodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHRoaXMuY29tcGFzc1JhZGl1c1B4KTtcbiAgICBnLmxpbmVTdHlsZSgxLCAweDRlYThmZiwgMC4xNCk7XG4gICAgZy5zdHJva2VDaXJjbGUodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHRoaXMuY29tcGFzc1JhZGl1c1B4ICogMC42OCk7XG5cbiAgICAvLyBDb21wYXNzIHRpY2sgbWFya3MgZXZlcnkgMTUgZGVncmVlc1xuICAgIGZvciAobGV0IGRlZyA9IDA7IGRlZyA8IDM2MDsgZGVnICs9IDE1KSB7XG4gICAgICBjb25zdCByYWQgPSAoZGVnICogTWF0aC5QSSkgLyAxODA7XG4gICAgICBjb25zdCBpbm5lciA9IGRlZyAlIDQ1ID09PSAwID8gdGhpcy5jb21wYXNzUmFkaXVzUHggLSA5IDogdGhpcy5jb21wYXNzUmFkaXVzUHggLSA0O1xuICAgICAgY29uc3Qgb3V0ZXIgPSB0aGlzLmNvbXBhc3NSYWRpdXNQeCArIDM7XG4gICAgICBnLmxpbmVTdHlsZShkZWcgJSA0NSA9PT0gMCA/IDEuNSA6IDEsIDB4MDBmNWZmLCBkZWcgJSA0NSA9PT0gMCA/IDAuMzUgOiAwLjE2KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh0aGlzLmNlbnRlclggKyBNYXRoLmNvcyhyYWQpICogaW5uZXIsIHRoaXMuY2VudGVyWSArIE1hdGguc2luKHJhZCkgKiBpbm5lcik7XG4gICAgICBnLmxpbmVUbyh0aGlzLmNlbnRlclggKyBNYXRoLmNvcyhyYWQpICogb3V0ZXIsIHRoaXMuY2VudGVyWSArIE1hdGguc2luKHJhZCkgKiBvdXRlcik7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZGV0ZWN0b3IgYXJyYXkgaW50ZXJjb25uZWN0IGxpbmVzXG4gICAgY29uc3QgbGVmdCA9IHRoaXMuY2VudGVyWCAtIHRoaXMuZ3JpZFdpZHRoUHggKiAwLjU7XG4gICAgY29uc3QgdG9wID0gdGhpcy5jZW50ZXJZIC0gdGhpcy5ncmlkSGVpZ2h0UHggKiAwLjU7XG4gICAgY29uc3QgY2VsbFcgPSB0aGlzLmdyaWRXaWR0aFB4IC8gKEdSSURfQ09MUyAtIDEpO1xuICAgIGNvbnN0IGNlbGxIID0gdGhpcy5ncmlkSGVpZ2h0UHggLyAoR1JJRF9ST1dTIC0gMSk7XG5cbiAgICBnLmxpbmVTdHlsZSgxLCAweDNiODJmNiwgMC4xNik7XG4gICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgY29uc3QgeCA9IGxlZnQgKyBjICogY2VsbFc7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oeCwgdG9wKTtcbiAgICAgIGcubGluZVRvKHgsIHRvcCArIHRoaXMuZ3JpZEhlaWdodFB4KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBjb25zdCB5ID0gdG9wICsgciAqIGNlbGxIO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKGxlZnQsIHkpO1xuICAgICAgZy5saW5lVG8obGVmdCArIHRoaXMuZ3JpZFdpZHRoUHgsIHkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tLS0tLS0tLSBQVUJMSUMgRkxPVyBDT05UUk9MIC0tLS0tLS0tLS1cblxuICBwdWJsaWMgc3RhcnROZXdSdW4odHV0b3JpYWxFbmFibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy50dXRvcmlhbEVuYWJsZWQgPSB0dXRvcmlhbEVuYWJsZWQ7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2hpZnROdW0gPSAxO1xuICAgIHRoaXMuZXZlbnRJblNoaWZ0ID0gMTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zaGlmdFJlcG9ydHMgPSBbXTtcbiAgICB0aGlzLmFsbFJ1blJlcG9ydHMgPSBbXTtcbiAgICB0aGlzLmh1ZC5zaG93R2FtZXBsYXlIdWQoKTtcblxuICAgIHRoaXMubG9hZEN1cnJlbnRFdmVudCgpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxFbmFibGVkKSB7XG4gICAgICB0aGlzLmh1ZC5zaG93VHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kYWxPcGVuKG9wZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IG9wZW47XG4gICAgaWYgKG9wZW4pIHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1ZlY3RvciA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXBsYXlDdXJyZW50Rmxhc2goKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmN1cnJlbnRFdmVudCB8fCB0aGlzLnRyYWNlQW5pbWF0aW5nKSByZXR1cm47XG4gICAgdGhpcy50cmlnZ2VyQ2FzY2FkZVZpc3VhbHModGhpcy5jdXJyZW50RXZlbnQpO1xuICB9XG5cbiAgcHVibGljIHNldEVuZXJneUxvZyhsb2dWYWw6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHByZXYgPSB0aGlzLmVuZXJneUxvZztcbiAgICB0aGlzLmVuZXJneUxvZyA9IE1hdGgubWF4KDE4LjAsIE1hdGgubWluKDIwLjUsIE1hdGgucm91bmQobG9nVmFsICogMTApIC8gMTApKTtcbiAgICBpZiAoTWF0aC5hYnModGhpcy5lbmVyZ3lMb2cgLSBwcmV2KSA+PSAwLjE5ICYmIHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCByYXRlID0gMC44ICsgKCh0aGlzLmVuZXJneUxvZyAtIDE4LjApIC8gMi41KSAqIDAuNzU7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnZW5lcmd5X3NwaWtlJywgeyB2b2x1bWU6IDAuMzUsIHJhdGUgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNlbGVjdEdhbGF4eUJ5SWQoc291cmNlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGZvdW5kID0gR0FMQVhZX1NPVVJDRVMuZmluZCgoZykgPT4gZy5pZCA9PT0gc291cmNlSWQpO1xuICAgIGlmIChmb3VuZCkge1xuICAgICAgdGhpcy5zZWxlY3RHYWxheHlTb3VyY2UoZm91bmQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBsb2FkQ3VycmVudEV2ZW50KCk6IHZvaWQge1xuICAgIGNvbnN0IGV2ID0gZ2VuZXJhdGVTaG93ZXJFdmVudCh0aGlzLnNoaWZ0TnVtLCB0aGlzLmV2ZW50SW5TaGlmdCwgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogNikpO1xuICAgIHRoaXMuY3VycmVudEV2ZW50ID0gZXY7XG4gICAgdGhpcy5haW1BbmdsZVJhZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFNvdXJjZSA9IG51bGw7XG4gICAgdGhpcy50cmFjZUFuaW1hdGluZyA9IGZhbHNlO1xuICAgIHRoaXMuZW5lcmd5TG9nID0gMTkuMDtcbiAgICB0aGlzLmh1ZC5zZXRFbmVyZ3lWYWx1ZSh0aGlzLmVuZXJneUxvZywgZmFsc2UpO1xuXG4gICAgdGhpcy5odWQudXBkYXRlSHVkTWV0cmljcyhcbiAgICAgIHRoaXMuc2hpZnROdW0sXG4gICAgICB0aGlzLmV2ZW50SW5TaGlmdCxcbiAgICAgIGV2LmV2ZW50c0luU2hpZnQsXG4gICAgICB0aGlzLnNjb3JlLFxuICAgICAgdGhpcy5zdHJlYWtcbiAgICApO1xuICAgIHRoaXMuaHVkLnVwZGF0ZUFpbVN0YXR1cyhudWxsLCBudWxsKTtcbiAgICB0aGlzLnJlZnJlc2hTdGF0aW9uVmlzdWFscygpO1xuICAgIHRoaXMudHJpZ2dlckNhc2NhZGVWaXN1YWxzKGV2KTtcblxuICAgIC8vIFRyaWdnZXIgc2hpZnQgY29uY2VwdCBpbnRybyBvbiBmaXJzdCBldmVudCBvZiBzaGlmdHMgd2l0aCBuZXcgbWVjaGFuaWNzXG4gICAgY29uc3Qgc2hpZnRDZmcgPSBTSElGVFNbTWF0aC5taW4odGhpcy5zaGlmdE51bSAtIDEsIFNISUZUUy5sZW5ndGggLSAxKV07XG4gICAgaWYgKHRoaXMuZXZlbnRJblNoaWZ0ID09PSAxICYmIHNoaWZ0Q2ZnLmludHJvQ29uY2VwdCkge1xuICAgICAgdGhpcy5odWQuc2hvd0NvbmNlcHRQb3B1cChzaGlmdENmZy5pbnRyb0NvbmNlcHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlQWZ0ZXJSZXBvcnQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRFdmVudCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmV2ZW50SW5TaGlmdCA8IHRoaXMuY3VycmVudEV2ZW50LmV2ZW50c0luU2hpZnQpIHtcbiAgICAgIHRoaXMuZXZlbnRJblNoaWZ0Kys7XG4gICAgICB0aGlzLmxvYWRDdXJyZW50RXZlbnQoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU2hpZnQgY29tcGxldGUhXG4gICAgICBjb25zdCBpc0NhbXBhaWduQ29tcGxldGUgPSB0aGlzLnNoaWZ0TnVtID49IFNISUZUUy5sZW5ndGg7XG4gICAgICBpZiAoaXNDYW1wYWlnbkNvbXBsZXRlKSB7XG4gICAgICAgIHRoaXMuc2NyZWVuTW9kZSA9ICdnYW1lb3Zlcic7XG4gICAgICB9XG4gICAgICB0aGlzLm9uUHJvZmlsZUNoYW5nZWQ/Lih0aGlzLnNjb3JlLCAwLCB0aGlzLnNoaWZ0TnVtLCB0cnVlKTtcbiAgICAgIHRoaXMuaHVkLnNob3dTaGlmdFN1bW1hcnkoXG4gICAgICAgIHRoaXMuc2hpZnROdW0sXG4gICAgICAgIGlzQ2FtcGFpZ25Db21wbGV0ZSA/IHRoaXMuYWxsUnVuUmVwb3J0cyA6IHRoaXMuc2hpZnRSZXBvcnRzLFxuICAgICAgICB0aGlzLnNjb3JlLFxuICAgICAgICBpc0NhbXBhaWduQ29tcGxldGVcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV4dFNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuc2hpZnROdW0gPSBNYXRoLm1pbihTSElGVFMubGVuZ3RoLCB0aGlzLnNoaWZ0TnVtICsgMSk7XG4gICAgdGhpcy5ldmVudEluU2hpZnQgPSAxO1xuICAgIHRoaXMuc2hpZnRSZXBvcnRzID0gW107XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubG9hZEN1cnJlbnRFdmVudCgpO1xuICB9XG5cbiAgLy8gLS0tLS0tLS0tLSBTVEFUSU9OICYgVkVDVE9SIElOVEVSQUNUSU9OIC0tLS0tLS0tLS1cblxuICBwcml2YXRlIGhhbmRsZVN0YXRpb25DbGljayhzdGF0aW9uSW5kZXg6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5jdXJyZW50RXZlbnQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBzdCA9IHRoaXMuY3VycmVudEV2ZW50LnN0YXRpb25zW3N0YXRpb25JbmRleF07XG4gICAgaWYgKCFzdCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgaWYgKHN0LmtpbmQgPT09ICdub2lzZScgJiYgIXN0LmZpbHRlcmVkKSB7XG4gICAgICBzdC5maWx0ZXJlZCA9IHRydWU7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnZmlsdGVyJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE1KTtcbiAgICAgIHRoaXMucGxheVN0YXRpb25CdXJzdChzdGF0aW9uSW5kZXgsIDB4ZmY0ZmQ4KTtcbiAgICAgIHRoaXMucmVmcmVzaFN0YXRpb25WaXN1YWxzKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAoc3Qua2luZCA9PT0gJ2RyaWZ0JyAmJiAhc3QuY2FsaWJyYXRlZCkge1xuICAgICAgc3QuY2FsaWJyYXRlZCA9IHRydWU7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2FsaWJyYXRlJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuICAgICAgdGhpcy5wbGF5U3RhdGlvbkJ1cnN0KHN0YXRpb25JbmRleCwgMHgzZGZmOWUpO1xuICAgICAgdGhpcy5yZWZyZXNoU3RhdGlvblZpc3VhbHMoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGlmIChzdC5raW5kID09PSAnc2lnbmFsJyB8fCAoc3Qua2luZCA9PT0gJ2RyaWZ0JyAmJiBzdC5jYWxpYnJhdGVkKSkge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NoaW1lJywge1xuICAgICAgICB2b2x1bWU6IDAuNTUsXG4gICAgICAgIHJhdGU6IE1hdGgubWF4KDAuNzUsIDEuMyAtIHN0LnRpbWluZ05zIC8gOTAwKVxuICAgICAgfSk7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgYXV0b0hhbmRsZU5leHRGbGFnZ2VkU3RhdGlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycgfHwgdGhpcy5tb2RhbE9wZW4gfHwgIXRoaXMuY3VycmVudEV2ZW50KSByZXR1cm47XG4gICAgY29uc3QgZmxhZ2dlZCA9IHRoaXMuY3VycmVudEV2ZW50LnN0YXRpb25zLmZpbmQoXG4gICAgICAocykgPT4gKHMua2luZCA9PT0gJ25vaXNlJyAmJiAhcy5maWx0ZXJlZCkgfHwgKHMua2luZCA9PT0gJ2RyaWZ0JyAmJiAhcy5jYWxpYnJhdGVkKVxuICAgICk7XG4gICAgaWYgKGZsYWdnZWQpIHtcbiAgICAgIHRoaXMuaGFuZGxlU3RhdGlvbkNsaWNrKGZsYWdnZWQuaW5kZXgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUHJpbWFyeUtleUFjdGlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5tb2RhbE9wZW4pIHtcbiAgICAgIHRoaXMuaHVkLmRpc21pc3NBY3RpdmVNb2RhbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycgJiYgdGhpcy5haW1BbmdsZVJhZCAhPT0gbnVsbCAmJiAhdGhpcy50cmFjZUFuaW1hdGluZykge1xuICAgICAgdGhpcy5zdWJtaXRSZWNvbnN0cnVjdGlvbigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRWZWN0b3JEcmFnKHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmlzRHJhZ2dpbmdWZWN0b3IgPSB0cnVlO1xuICAgIHRoaXMudXBkYXRlVmVjdG9yRnJvbVBvaW50ZXIocHgsIHB5KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVmVjdG9yRnJvbVBvaW50ZXIocHg6IG51bWJlciwgcHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNvcmVQb3MgPSB0aGlzLmdldFNob3dlckNvcmVXb3JsZFBvcygpO1xuICAgIGNvbnN0IGR4ID0gcHggLSBjb3JlUG9zLng7XG4gICAgY29uc3QgZHkgPSBweSAtIGNvcmVQb3MueTtcbiAgICBpZiAoTWF0aC5oeXBvdChkeCwgZHkpIDwgMTIpIHJldHVybjtcblxuICAgIHRoaXMuYWltQW5nbGVSYWQgPSBNYXRoLmF0YW4yKGR5LCBkeCk7XG4gICAgY29uc3QgbmVhcmVzdCA9IGZpbmROZWFyZXN0R2FsYXh5KHRoaXMuYWltQW5nbGVSYWQpO1xuICAgIGlmICghdGhpcy5zZWxlY3RlZFNvdXJjZSB8fCB0aGlzLnNlbGVjdGVkU291cmNlLmlkICE9PSBuZWFyZXN0LmlkKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkU291cmNlID0gbmVhcmVzdDtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdjaGltZScsIHsgdm9sdW1lOiAwLjQsIHJhdGU6IDEuMTUgfSk7XG4gICAgfVxuICAgIGNvbnN0IGRlZyA9IE1hdGgucm91bmQoKCh0aGlzLmFpbUFuZ2xlUmFkICogMTgwKSAvIE1hdGguUEkgKyAzNjApICUgMzYwKTtcbiAgICB0aGlzLmh1ZC51cGRhdGVBaW1TdGF0dXMobmVhcmVzdC5uYW1lLCBkZWcpO1xuICAgIHRoaXMucmVkcmF3VmVjdG9yKCk7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdEdhbGF4eVNvdXJjZShzb3VyY2U6IEdhbGF4eVNvdXJjZSk6IHZvaWQge1xuICAgIHRoaXMuYWltQW5nbGVSYWQgPSBzb3VyY2UuYW5nbGVSYWQ7XG4gICAgdGhpcy5zZWxlY3RlZFNvdXJjZSA9IHNvdXJjZTtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2hpbWUnLCB7IHZvbHVtZTogMC42LCByYXRlOiAxLjIgfSk7XG4gICAgY29uc3QgZGVnID0gTWF0aC5yb3VuZCgoKHNvdXJjZS5hbmdsZVJhZCAqIDE4MCkgLyBNYXRoLlBJICsgMzYwKSAlIDM2MCk7XG4gICAgdGhpcy5odWQudXBkYXRlQWltU3RhdHVzKHNvdXJjZS5uYW1lLCBkZWcpO1xuICAgIHRoaXMucmVkcmF3VmVjdG9yKCk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0UmVjb25zdHJ1Y3Rpb24oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRFdmVudCB8fCB0aGlzLmFpbUFuZ2xlUmFkID09PSBudWxsIHx8IHRoaXMudHJhY2VBbmltYXRpbmcpIHJldHVybjtcblxuICAgIGNvbnN0IGV2ID0gdGhpcy5jdXJyZW50RXZlbnQ7XG4gICAgY29uc3QgZ3Vlc3NlZFNvdXJjZSA9IHRoaXMuc2VsZWN0ZWRTb3VyY2UgPz8gZmluZE5lYXJlc3RHYWxheHkodGhpcy5haW1BbmdsZVJhZCk7XG4gICAgY29uc3Qgc291cmNlTWF0Y2hlZCA9IGd1ZXNzZWRTb3VyY2UuaWQgPT09IGV2LnNvdXJjZS5pZDtcbiAgICBjb25zdCBlcnJEZWcgPSBhbmdsZURpZmZEZWcodGhpcy5haW1BbmdsZVJhZCwgZXYudHJ1ZVNvdXJjZUFuZ2xlUmFkKTtcblxuICAgIGNvbnN0IGVuZXJneURpZmYgPSBNYXRoLmFicyh0aGlzLmVuZXJneUxvZyAtIGV2LnRydWVFbmVyZ3lMb2cpO1xuICAgIGNvbnN0IGVuZXJneUFjY3VyYWN5UGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCgoMSAtIGVuZXJneURpZmYgLyAxLjUpICogMTAwKSk7XG5cbiAgICBjb25zdCBub2lzZUNsZWFyZWQgPSBldi5zdGF0aW9ucy5maWx0ZXIoKHMpID0+IHMua2luZCA9PT0gJ25vaXNlJyAmJiBzLmZpbHRlcmVkKS5sZW5ndGg7XG4gICAgY29uc3QgZHJpZnRDYWxpYnJhdGVkID0gZXYuc3RhdGlvbnMuZmlsdGVyKChzKSA9PiBzLmtpbmQgPT09ICdkcmlmdCcgJiYgcy5jYWxpYnJhdGVkKS5sZW5ndGg7XG5cbiAgICBsZXQgcG9pbnRzID0gMDtcbiAgICBwb2ludHMgKz0gc291cmNlTWF0Y2hlZCA/IDIyMCA6IE1hdGgubWF4KDMwLCAxNDAgLSBlcnJEZWcgKiAyKTtcbiAgICBwb2ludHMgKz0gTWF0aC5yb3VuZChlbmVyZ3lBY2N1cmFjeVBjdCAqIDEuOCk7XG4gICAgcG9pbnRzICs9IG5vaXNlQ2xlYXJlZCAqIDM1ICsgZHJpZnRDYWxpYnJhdGVkICogNDU7XG4gICAgaWYgKGV2LmlzT21nRXZlbnQgJiYgc291cmNlTWF0Y2hlZCkgcG9pbnRzICs9IDIwMDtcblxuICAgIGlmIChzb3VyY2VNYXRjaGVkICYmIGVuZXJneUFjY3VyYWN5UGN0ID49IDcwKSB7XG4gICAgICB0aGlzLnN0cmVhaysrO1xuICAgICAgcG9pbnRzICs9IE1hdGgubWluKDE1MCwgKHRoaXMuc3RyZWFrIC0gMSkgKiAzMCk7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnc3VjY2VzcycsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigyNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KHNvdXJjZU1hdGNoZWQgPyAnY2hpbWUnIDogJ2Vycm9yJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5zY29yZSArPSBwb2ludHM7XG4gICAgdGhpcy5odWQudXBkYXRlSHVkTWV0cmljcyhcbiAgICAgIHRoaXMuc2hpZnROdW0sXG4gICAgICB0aGlzLmV2ZW50SW5TaGlmdCxcbiAgICAgIGV2LmV2ZW50c0luU2hpZnQsXG4gICAgICB0aGlzLnNjb3JlLFxuICAgICAgdGhpcy5zdHJlYWtcbiAgICApO1xuICAgIHRoaXMub25Qcm9maWxlQ2hhbmdlZD8uKHRoaXMuc2NvcmUsIHNvdXJjZU1hdGNoZWQgPyAxIDogMCwgMCwgdHJ1ZSk7XG5cbiAgICBjb25zdCByZXBvcnQ6IEV2ZW50UmVwb3J0ID0ge1xuICAgICAgZXZlbnRJZDogZXYuaWQsXG4gICAgICBzb3VyY2VOYW1lOiBldi5zb3VyY2UubmFtZSxcbiAgICAgIHNlbGVjdGVkU291cmNlTmFtZTogZ3Vlc3NlZFNvdXJjZS5uYW1lLFxuICAgICAgc291cmNlTWF0Y2hlZCxcbiAgICAgIGFuZ2xlRXJyb3JEZWc6IGVyckRlZyxcbiAgICAgIGVuZXJneUFjY3VyYWN5UGN0LFxuICAgICAgdHJ1ZUVuZXJneUxvZzogZXYudHJ1ZUVuZXJneUxvZyxcbiAgICAgIGd1ZXNzZWRFbmVyZ3lMb2c6IHRoaXMuZW5lcmd5TG9nLFxuICAgICAgbm9pc2VDbGVhcmVkLFxuICAgICAgbm9pc2VUb3RhbDogZXYubm9pc2VDb3VudCxcbiAgICAgIGRyaWZ0Q2FsaWJyYXRlZCxcbiAgICAgIGRyaWZ0VG90YWw6IGV2LmRyaWZ0Q291bnQsXG4gICAgICBwb2ludHNFYXJuZWQ6IHBvaW50cyxcbiAgICAgIGZhY3Q6IGV2LnNvdXJjZS5mYWN0LFxuICAgICAgaXNPbWdFdmVudDogZXYuaXNPbWdFdmVudFxuICAgIH07XG5cbiAgICB0aGlzLnNoaWZ0UmVwb3J0cy5wdXNoKHJlcG9ydCk7XG4gICAgdGhpcy5hbGxSdW5SZXBvcnRzLnB1c2gocmVwb3J0KTtcblxuICAgIC8vIExhdW5jaCBuZW9uIHRyYWNlIHB1bHNlIHRvd2FyZCB0YXJnZXQgZ2FsYXh5LCB0aGVuIHNob3cgcmVwb3J0IG1vZGFsXG4gICAgdGhpcy50cmFjZUFuaW1hdGluZyA9IHRydWU7XG4gICAgdGhpcy50cmFjZUFuaW1Qcm9ncmVzcyA9IDA7XG4gICAgdGhpcy50cmFjZUFuaW1UYXJnZXRBbmdsZSA9IGV2LnRydWVTb3VyY2VBbmdsZVJhZDtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgnZW5lcmd5X3NwaWtlJywgeyB2b2x1bWU6IDAuNywgcmF0ZTogMS4xNSB9KTtcblxuICAgIGNvbnN0IGlzTGFzdEluU2hpZnQgPSB0aGlzLmV2ZW50SW5TaGlmdCA+PSBldi5ldmVudHNJblNoaWZ0O1xuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg3NjAsICgpID0+IHtcbiAgICAgIHRoaXMudHJhY2VBbmltYXRpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuaHVkLnNob3dFdmVudFJlcG9ydChyZXBvcnQsIGlzTGFzdEluU2hpZnQpO1xuICAgIH0pO1xuICB9XG5cbiAgLy8gLS0tLS0tLS0tLSBWSVNVQUwgUkVOREVSSU5HIC0tLS0tLS0tLS1cblxuICBwcml2YXRlIGdldFNob3dlckNvcmVXb3JsZFBvcygpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGlmICghdGhpcy5jdXJyZW50RXZlbnQpIHJldHVybiB7IHg6IHRoaXMuY2VudGVyWCwgeTogdGhpcy5jZW50ZXJZIH07XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMuY2VudGVyWCArIHRoaXMuY3VycmVudEV2ZW50LmNvcmVOeCAqICh0aGlzLmdyaWRXaWR0aFB4ICogMC41KSxcbiAgICAgIHk6IHRoaXMuY2VudGVyWSArIHRoaXMuY3VycmVudEV2ZW50LmNvcmVOeSAqICh0aGlzLmdyaWRIZWlnaHRQeCAqIDAuNSlcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoU3RhdGlvblZpc3VhbHMoKTogdm9pZCB7XG4gICAgY29uc3QgZXYgPSB0aGlzLmN1cnJlbnRFdmVudDtcbiAgICBpZiAoIWV2KSByZXR1cm47XG5cbiAgICBsZXQgcmVtYWluaW5nTm9pc2UgPSAwO1xuICAgIGxldCByZW1haW5pbmdEcmlmdCA9IDA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3RhdGlvblZpc3VhbHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHN2ID0gdGhpcy5zdGF0aW9uVmlzdWFsc1tpXTtcbiAgICAgIGNvbnN0IHN0ID0gZXYuc3RhdGlvbnNbaV07XG4gICAgICBpZiAoIXN0KSBjb250aW51ZTtcblxuICAgICAgaWYgKHN0LmtpbmQgPT09ICdpZGxlJyB8fCAoc3Qua2luZCA9PT0gJ25vaXNlJyAmJiBzdC5maWx0ZXJlZCkpIHtcbiAgICAgICAgc3Yuc3ByaXRlLnNldEZyYW1lKDApO1xuICAgICAgICBzdi5zcHJpdGUuc2V0QWxwaGEoMC43NSk7XG4gICAgICAgIHN2LnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgICAgc3YucmluZy5zZXRTdHJva2VTdHlsZSgyLCAweDAwZjVmZiwgMC4wKTtcbiAgICAgICAgc3YubGFiZWwuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKHN0LmtpbmQgPT09ICdub2lzZScgJiYgIXN0LmZpbHRlcmVkKSB7XG4gICAgICAgIHJlbWFpbmluZ05vaXNlKys7XG4gICAgICAgIHN2LnNwcml0ZS5zZXRGcmFtZSgxKTtcbiAgICAgICAgc3Yuc3ByaXRlLnNldEFscGhhKDEpO1xuICAgICAgICBzdi5zcHJpdGUuc2V0VGludCgweGZmNGZkOCk7XG4gICAgICAgIHN2LnJpbmcuc2V0U3Ryb2tlU3R5bGUoMywgMHhmZjRmZDgsIDAuOSk7XG4gICAgICAgIHN2LmxhYmVsLnNldFRleHQoYE5PSVNFICR7c3QudGltaW5nTnN9bnNgKTtcbiAgICAgICAgc3YubGFiZWwuc2V0Q29sb3IoJyNmZjhhZTYnKTtcbiAgICAgICAgc3YubGFiZWwuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAoc3Qua2luZCA9PT0gJ2RyaWZ0JyAmJiAhc3QuY2FsaWJyYXRlZCkge1xuICAgICAgICByZW1haW5pbmdEcmlmdCsrO1xuICAgICAgICBzdi5zcHJpdGUuc2V0RnJhbWUoMik7XG4gICAgICAgIHN2LnNwcml0ZS5zZXRBbHBoYSgxKTtcbiAgICAgICAgc3Yuc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgICBzdi5yaW5nLnNldFN0cm9rZVN0eWxlKDMsIDB4ZmZiMDJlLCAwLjk1KTtcbiAgICAgICAgY29uc3QgYmFkTnMgPSBzdC50aW1pbmdOcyArIHN0LmRyaWZ0T2Zmc2V0TnM7XG4gICAgICAgIHN2LmxhYmVsLnNldFRleHQoYERSSUZUICR7YmFkTnMgPj0gMCA/ICcrJyA6ICcnfSR7YmFkTnN9bnNgKTtcbiAgICAgICAgc3YubGFiZWwuc2V0Q29sb3IoJyNmZmQxN2EnKTtcbiAgICAgICAgc3YubGFiZWwuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEFjdGl2ZSBzaWduYWwgKG9yIGNhbGlicmF0ZWQgZHJpZnQpXG4gICAgICAgIHN2LnNwcml0ZS5zZXRGcmFtZSgxKTtcbiAgICAgICAgc3Yuc3ByaXRlLnNldEFscGhhKDEpO1xuICAgICAgICBzdi5zcHJpdGUuY2xlYXJUaW50KCk7XG4gICAgICAgIGNvbnN0IGlzRmlyc3QgPSBzdC50aW1pbmdOcyA8PSAyNTtcbiAgICAgICAgY29uc3QgcmluZ0NvbG9yID0gaXNGaXJzdCA/IDB4ZmZmZmZmIDogc3QudGltaW5nTnMgPCAxODAgPyAweDAwZjVmZiA6IDB4M2I4MmY2O1xuICAgICAgICBzdi5yaW5nLnNldFN0cm9rZVN0eWxlKGlzRmlyc3QgPyAzLjUgOiAyLjUsIHJpbmdDb2xvciwgMC45NSk7XG4gICAgICAgIHN2LmxhYmVsLnNldFRleHQoaXNGaXJzdCA/ICcwIG5zIFx1MjYwNScgOiBgKyR7c3QudGltaW5nTnN9IG5zYCk7XG4gICAgICAgIHN2LmxhYmVsLnNldENvbG9yKGlzRmlyc3QgPyAnI2ZmZWY5OScgOiAnIzdmZmFmZicpO1xuICAgICAgICBzdi5sYWJlbC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuaHVkLnVwZGF0ZUV2ZW50Q2x1ZXMoZXYsIHJlbWFpbmluZ05vaXNlLCByZW1haW5pbmdEcmlmdCk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlTdGF0aW9uQnVyc3Qoc3RhdGlvbkluZGV4OiBudW1iZXIsIGNvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdiA9IHRoaXMuc3RhdGlvblZpc3VhbHNbc3RhdGlvbkluZGV4XTtcbiAgICBpZiAoIXN2KSByZXR1cm47XG4gICAgY29uc3QgYnVyc3QgPSB0aGlzLmFkZC5jaXJjbGUoc3Yuc3ByaXRlLngsIHN2LnNwcml0ZS55LCAxMiwgY29sb3IsIDAuMzUpO1xuICAgIGJ1cnN0LnNldFN0cm9rZVN0eWxlKDMsIGNvbG9yLCAwLjk1KTtcbiAgICBidXJzdC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKTtcbiAgICBidXJzdC5zZXREZXB0aCgxNSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGJ1cnN0LFxuICAgICAgcmFkaXVzOiA0NCxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDMyMCxcbiAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gYnVyc3QuZGVzdHJveSgpXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJDYXNjYWRlVmlzdWFscyhldjogU2hvd2VyRXZlbnQpOiB2b2lkIHtcbiAgICBjb25zdCBjb3JlID0gdGhpcy5nZXRTaG93ZXJDb3JlV29ybGRQb3MoKTtcbiAgICB0aGlzLmNhc2NhZGVCcmFuY2hlcyA9IFtdO1xuICAgIHRoaXMuY2FzY2FkZUNsb2NrID0gMDtcblxuICAgIC8vIFBvaW50IGZsdW9yZXNjZW5jZSBkb21lIHRvd2FyZCB0aGUgc2hvd2VyIGNvcmVcbiAgICBjb25zdCBkb21lQW5nbGUgPSBNYXRoLmF0YW4yKGNvcmUueSAtIHRoaXMuZG9tZVNwcml0ZS55LCBjb3JlLnggLSB0aGlzLmRvbWVTcHJpdGUueCk7XG4gICAgdGhpcy5kb21lU3ByaXRlLnNldFJvdGF0aW9uKGRvbWVBbmdsZSArIE1hdGguUEkgKiAwLjUpO1xuXG4gICAgLy8gQnVpbGQgZHJhbWF0aWMgbmVvbi1jeWFuIGJyYW5jaGluZyBjYXNjYWRlIGZyb20gaW5jb21pbmcgc2t5IGVkZ2UgdG8gaGl0IHN0YXRpb25zXG4gICAgY29uc3QgZW50cnlEaXN0ID0gdGhpcy5jb21wYXNzUmFkaXVzUHggKiAxLjE7XG4gICAgY29uc3Qgc3RhcnRYID0gY29yZS54ICsgTWF0aC5jb3MoZXYudHJ1ZVNvdXJjZUFuZ2xlUmFkKSAqIGVudHJ5RGlzdDtcbiAgICBjb25zdCBzdGFydFkgPSBjb3JlLnkgKyBNYXRoLnNpbihldi50cnVlU291cmNlQW5nbGVSYWQpICogZW50cnlEaXN0O1xuXG4gICAgY29uc3QgbWlkWCA9IChzdGFydFggKyBjb3JlLngpICogMC41ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjg7XG4gICAgY29uc3QgbWlkWSA9IChzdGFydFkgKyBjb3JlLnkpICogMC41ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjg7XG5cbiAgICB0aGlzLmNhc2NhZGVCcmFuY2hlcy5wdXNoKHtcbiAgICAgIHgxOiBzdGFydFgsXG4gICAgICB5MTogc3RhcnRZLFxuICAgICAgeDI6IG1pZFgsXG4gICAgICB5MjogbWlkWSxcbiAgICAgIHdpZHRoOiBldi5pc09tZ0V2ZW50ID8gNSA6IDMuNSxcbiAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgZGVsYXk6IDBcbiAgICB9KTtcbiAgICB0aGlzLmNhc2NhZGVCcmFuY2hlcy5wdXNoKHtcbiAgICAgIHgxOiBtaWRYLFxuICAgICAgeTE6IG1pZFksXG4gICAgICB4MjogY29yZS54LFxuICAgICAgeTI6IGNvcmUueSxcbiAgICAgIHdpZHRoOiBldi5pc09tZ0V2ZW50ID8gNC41IDogMyxcbiAgICAgIGFscGhhOiAwLjksXG4gICAgICBkZWxheTogMC4wNlxuICAgIH0pO1xuXG4gICAgLy8gQnJhbmNoIG91dCBmcm9tIGNvcmUgdG8gZXZlcnkgdHJpZ2dlcmVkIHNpZ25hbCBzdGF0aW9uXG4gICAgZm9yIChjb25zdCBzdCBvZiBldi5zdGF0aW9ucykge1xuICAgICAgaWYgKHN0LmtpbmQgPT09ICdzaWduYWwnIHx8IHN0LmtpbmQgPT09ICdkcmlmdCcpIHtcbiAgICAgICAgY29uc3Qgc3YgPSB0aGlzLnN0YXRpb25WaXN1YWxzW3N0LmluZGV4XTtcbiAgICAgICAgaWYgKCFzdikgY29udGludWU7XG4gICAgICAgIGNvbnN0IGp4ID0gKGNvcmUueCArIHN2LnNwcml0ZS54KSAqIDAuNSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIyO1xuICAgICAgICBjb25zdCBqeSA9IChjb3JlLnkgKyBzdi5zcHJpdGUueSkgKiAwLjUgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyMjtcbiAgICAgICAgY29uc3QgZCA9IDAuMDggKyAoc3QudGltaW5nTnMgLyA4MDApICogMC4yODtcbiAgICAgICAgdGhpcy5jYXNjYWRlQnJhbmNoZXMucHVzaCh7XG4gICAgICAgICAgeDE6IGNvcmUueCxcbiAgICAgICAgICB5MTogY29yZS55LFxuICAgICAgICAgIHgyOiBqeCxcbiAgICAgICAgICB5MjoganksXG4gICAgICAgICAgd2lkdGg6IDIuMixcbiAgICAgICAgICBhbHBoYTogMC43OCxcbiAgICAgICAgICBkZWxheTogZFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5jYXNjYWRlQnJhbmNoZXMucHVzaCh7XG4gICAgICAgICAgeDE6IGp4LFxuICAgICAgICAgIHkxOiBqeSxcbiAgICAgICAgICB4Mjogc3Yuc3ByaXRlLngsXG4gICAgICAgICAgeTI6IHN2LnNwcml0ZS55LFxuICAgICAgICAgIHdpZHRoOiAxLjYsXG4gICAgICAgICAgYWxwaGE6IDAuNjgsXG4gICAgICAgICAgZGVsYXk6IGQgKyAwLjA0XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZXJlbmtvdiBibHVlIGZsYXNoIHNob2Nrd2F2ZVxuICAgIHRoaXMuY2hlcmVua292Rmxhc2hSaW5nLnNldFBvc2l0aW9uKGNvcmUueCwgY29yZS55KTtcbiAgICB0aGlzLmNoZXJlbmtvdkZsYXNoUmluZy5zZXRSYWRpdXMoMTYpO1xuICAgIHRoaXMuY2hlcmVua292Rmxhc2hSaW5nLnNldEZpbGxTdHlsZSgweDAwZjVmZiwgZXYuaXNPbWdFdmVudCA/IDAuMzQgOiAwLjIyKTtcbiAgICB0aGlzLmNoZXJlbmtvdkZsYXNoUmluZy5zZXRTdHJva2VTdHlsZShldi5pc09tZ0V2ZW50ID8gNSA6IDMsIDB4N2ZmYWZmLCAwLjk1KTtcbiAgICB0aGlzLmNoZXJlbmtvdkZsYXNoUmluZy5zZXRBbHBoYSgxKTtcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5jaGVyZW5rb3ZGbGFzaFJpbmcpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmNoZXJlbmtvdkZsYXNoUmluZyxcbiAgICAgIHJhZGl1czogdGhpcy5jb21wYXNzUmFkaXVzUHggKiAoZXYuaXNPbWdFdmVudCA/IDEuMTUgOiAwLjg1KSxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IGV2LmlzT21nRXZlbnQgPyA5NTAgOiA2ODAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCdcbiAgICB9KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2Nhc2NhZGUnLCB7IHZvbHVtZTogZXYuaXNPbWdFdmVudCA/IDAuOSA6IDAuNjggfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkRlbW9DYXNjYWRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGRlbW9FdiA9IGdlbmVyYXRlU2hvd2VyRXZlbnQoNCwgMiwgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogNikpO1xuICAgIHRoaXMuY3VycmVudEV2ZW50ID0gZGVtb0V2O1xuICAgIHRoaXMudHJpZ2dlckNhc2NhZGVWaXN1YWxzKGRlbW9Fdik7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnN0YXRpb25WaXN1YWxzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzdiA9IHRoaXMuc3RhdGlvblZpc3VhbHNbaV07XG4gICAgICBjb25zdCBzdCA9IGRlbW9Fdi5zdGF0aW9uc1tpXTtcbiAgICAgIHN2LmxhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgaWYgKHN0ICYmIHN0LmtpbmQgPT09ICdzaWduYWwnKSB7XG4gICAgICAgIHN2LnNwcml0ZS5zZXRGcmFtZSgxKTtcbiAgICAgICAgc3Yuc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgICBzdi5yaW5nLnNldFN0cm9rZVN0eWxlKDIsIDB4MDBmNWZmLCAwLjU1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHN2LnNwcml0ZS5zZXRGcmFtZSgwKTtcbiAgICAgICAgc3Yuc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgICBzdi5yaW5nLnNldFN0cm9rZVN0eWxlKDIsIDB4MDBmNWZmLCAwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd1ZlY3RvcigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy52ZWN0b3JHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gVXBkYXRlIGdhbGF4eSBoYWxvIGhpZ2hsaWdodHNcbiAgICBmb3IgKGNvbnN0IGd2IG9mIHRoaXMuZ2FsYXh5VmlzdWFscykge1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHRoaXMuc2VsZWN0ZWRTb3VyY2U/LmlkID09PSBndi5zb3VyY2UuaWQ7XG4gICAgICBndi5oYWxvLnNldEZpbGxTdHlsZShndi5zb3VyY2UuY29sb3JOdW0sIGlzU2VsZWN0ZWQgPyAwLjM4IDogMC4xMik7XG4gICAgICBndi5oYWxvLnNldFN0cm9rZVN0eWxlKGlzU2VsZWN0ZWQgPyAzLjUgOiAxLjUsIGd2LnNvdXJjZS5jb2xvck51bSwgaXNTZWxlY3RlZCA/IDEgOiAwLjQ1KTtcbiAgICAgIGd2LmxhYmVsLnNldENvbG9yKGlzU2VsZWN0ZWQgPyAnIzAwZjVmZicgOiAnI2RiZWFmZScpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFpbUFuZ2xlUmFkID09PSBudWxsKSByZXR1cm47XG5cbiAgICBjb25zdCBjb3JlID0gdGhpcy5nZXRTaG93ZXJDb3JlV29ybGRQb3MoKTtcbiAgICBjb25zdCBsZW4gPSB0aGlzLmNvbXBhc3NSYWRpdXNQeCArIDEwO1xuICAgIGNvbnN0IHRpcFggPSBjb3JlLnggKyBNYXRoLmNvcyh0aGlzLmFpbUFuZ2xlUmFkKSAqIGxlbjtcbiAgICBjb25zdCB0aXBZID0gY29yZS55ICsgTWF0aC5zaW4odGhpcy5haW1BbmdsZVJhZCkgKiBsZW47XG4gICAgY29uc3QgYmFja1ggPSBjb3JlLnggLSBNYXRoLmNvcyh0aGlzLmFpbUFuZ2xlUmFkKSAqICh0aGlzLmNvbXBhc3NSYWRpdXNQeCAqIDAuNDIpO1xuICAgIGNvbnN0IGJhY2tZID0gY29yZS55IC0gTWF0aC5zaW4odGhpcy5haW1BbmdsZVJhZCkgKiAodGhpcy5jb21wYXNzUmFkaXVzUHggKiAwLjQyKTtcblxuICAgIC8vIFN1YnRsZSB0YWlsIGxpbmUgdGhyb3VnaCBzaG93ZXJcbiAgICBnLmxpbmVTdHlsZSgyLCAweDAwZjVmZiwgMC4zMik7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhiYWNrWCwgYmFja1kpO1xuICAgIGcubGluZVRvKGNvcmUueCwgY29yZS55KTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIEJyaWdodCBhaW1pbmcgcmF5IHBvaW50aW5nIGJhY2sgdG8gc291cmNlIGdhbGF4eVxuICAgIGcubGluZVN0eWxlKDMuNSwgMHgwMGY1ZmYsIDAuOTIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oY29yZS54LCBjb3JlLnkpO1xuICAgIGcubGluZVRvKHRpcFgsIHRpcFkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gQXJyb3doZWFkIGF0IHRpcFxuICAgIGNvbnN0IGhlYWRMZW4gPSAxNDtcbiAgICBjb25zdCBhMSA9IHRoaXMuYWltQW5nbGVSYWQgKyBNYXRoLlBJICogMC44MjtcbiAgICBjb25zdCBhMiA9IHRoaXMuYWltQW5nbGVSYWQgLSBNYXRoLlBJICogMC44MjtcbiAgICBnLmZpbGxTdHlsZSgweDAwZjVmZiwgMSk7XG4gICAgZy5maWxsVHJpYW5nbGUoXG4gICAgICB0aXBYLFxuICAgICAgdGlwWSxcbiAgICAgIHRpcFggKyBNYXRoLmNvcyhhMSkgKiBoZWFkTGVuLFxuICAgICAgdGlwWSArIE1hdGguc2luKGExKSAqIGhlYWRMZW4sXG4gICAgICB0aXBYICsgTWF0aC5jb3MoYTIpICogaGVhZExlbixcbiAgICAgIHRpcFkgKyBNYXRoLnNpbihhMikgKiBoZWFkTGVuXG4gICAgKTtcblxuICAgIC8vIENvcmUgcGl2b3QgcmluZ1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZmZmZmYsIDAuOSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY29yZS54LCBjb3JlLnksIDgpO1xuICB9XG5cbiAgLy8gLS0tLS0tLS0tLSBGUkFNRSBVUERBVEUgLS0tLS0tLS0tLVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhTXMgLyAxMDAwKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wdWxzZUNsb2NrICs9IGR0O1xuICAgIHRoaXMuY2FzY2FkZUNsb2NrICs9IGR0O1xuXG4gICAgLy8gR2VudGxlIHJvdGF0aW9uIG9uIGFjdGl2ZSBnYWxheHkgaWNvbnNcbiAgICBmb3IgKGNvbnN0IGd2IG9mIHRoaXMuZ2FsYXh5VmlzdWFscykge1xuICAgICAgZ3Yuc3ByaXRlLnJvdGF0aW9uICs9IGR0ICogMC4yMjtcbiAgICB9XG5cbiAgICAvLyBBbWJpZW50IGxpdmUgYWlyLXNob3dlcnMgb24gVGl0bGUgU2NyZWVuXG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5hbWJpZW50RGVtb1RpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuYW1iaWVudERlbW9UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYW1iaWVudERlbW9UaW1lciA9IDIuODtcbiAgICAgICAgdGhpcy5zcGF3bkRlbW9DYXNjYWRlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUHVsc2UgZmxhZ2dlZCBub2lzZSAmIGRyaWZ0IHN0YXRpb25zXG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuY3VycmVudEV2ZW50KSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuODggKyBNYXRoLnNpbih0aGlzLnB1bHNlQ2xvY2sgKiA3LjUpICogMC4xNDtcbiAgICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5jdXJyZW50RXZlbnQuc3RhdGlvbnMpIHtcbiAgICAgICAgY29uc3Qgc3YgPSB0aGlzLnN0YXRpb25WaXN1YWxzW3N0LmluZGV4XTtcbiAgICAgICAgaWYgKCFzdikgY29udGludWU7XG4gICAgICAgIGlmICgoc3Qua2luZCA9PT0gJ25vaXNlJyAmJiAhc3QuZmlsdGVyZWQpIHx8IChzdC5raW5kID09PSAnZHJpZnQnICYmICFzdC5jYWxpYnJhdGVkKSkge1xuICAgICAgICAgIHN2LnJpbmcuc2V0U2NhbGUocHVsc2UpO1xuICAgICAgICB9IGVsc2UgaWYgKHN0LmtpbmQgPT09ICdzaWduYWwnICYmIHN0LnRpbWluZ05zIDw9IDI1KSB7XG4gICAgICAgICAgc3YucmluZy5zZXRTY2FsZSgwLjk1ICsgTWF0aC5zaW4odGhpcy5wdWxzZUNsb2NrICogNSkgKiAwLjA4KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzdi5yaW5nLnNldFNjYWxlKDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVuZGVyIGJyYW5jaGluZyBuZW9uLWN5YW4gY2FzY2FkZSBkZWNheSArIHRyYWNlIHB1bHNlXG4gICAgdGhpcy5yZW5kZXJDYXNjYWRlQW5kVHJhY2UoZHQpO1xuXG4gICAgLy8gS2V5Ym9hcmQgJiBIYXJkd2FyZSBHYW1lcGFkIGNvbnRpbnVvdXMgY29udHJvbHNcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycgJiYgIXRoaXMubW9kYWxPcGVuICYmICF0aGlzLnRyYWNlQW5pbWF0aW5nKSB7XG4gICAgICB0aGlzLmhhbmRsZUNvbnRpbnVvdXNJbnB1dHMoZHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2FzY2FkZUFuZFRyYWNlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5jYXNjYWRlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIEJyYW5jaGluZyBuZW9uLWN5YW4gc2hvd2VyIChicmlnaHQgb24gYXJyaXZhbCwgc2V0dGxlcyBpbnRvIHN1YnRsZSBmYWludCBnbG93KVxuICAgIGNvbnN0IGRlY2F5ID0gdGhpcy5zY3JlZW5Nb2RlID09PSAndGl0bGUnXG4gICAgICA/IE1hdGgubWF4KDAsIDEgLSB0aGlzLmNhc2NhZGVDbG9jayAvIDIuMilcbiAgICAgIDogTWF0aC5tYXgoMC4xNiwgMSAtIHRoaXMuY2FzY2FkZUNsb2NrIC8gMS44KTtcblxuICAgIGlmIChkZWNheSA+IDAuMDEpIHtcbiAgICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmNhc2NhZGVCcmFuY2hlcykge1xuICAgICAgICBpZiAodGhpcy5jYXNjYWRlQ2xvY2sgPCBiLmRlbGF5KSBjb250aW51ZTtcbiAgICAgICAgY29uc3Qgc2VnQWxwaGEgPSBiLmFscGhhICogZGVjYXk7XG4gICAgICAgIC8vIE91dGVyIGdsb3cgc3Ryb2tlXG4gICAgICAgIGcubGluZVN0eWxlKGIud2lkdGggKiAyLjQsIDB4MDBkOWZmLCBzZWdBbHBoYSAqIDAuMjYpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhiLngxLCBiLnkxKTtcbiAgICAgICAgZy5saW5lVG8oYi54MiwgYi55Mik7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgIC8vIEJyaWdodCBjb3JlIHN0cm9rZVxuICAgICAgICBnLmxpbmVTdHlsZShiLndpZHRoLCAweDk5ZmJmZiwgc2VnQWxwaGEpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhiLngxLCBiLnkxKTtcbiAgICAgICAgZy5saW5lVG8oYi54MiwgYi55Mik7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJlY29uc3RydWN0ZWQgdHJhY2UgYmVhbSBzdXJnaW5nIHRvIHRoZSB0cnVlIGdhbGF4eSBqZXRcbiAgICBpZiAodGhpcy50cmFjZUFuaW1hdGluZykge1xuICAgICAgdGhpcy50cmFjZUFuaW1Qcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMudHJhY2VBbmltUHJvZ3Jlc3MgKyBkdCAqIDEuNTUpO1xuICAgICAgY29uc3QgY29yZSA9IHRoaXMuZ2V0U2hvd2VyQ29yZVdvcmxkUG9zKCk7XG4gICAgICBjb25zdCB0b3RhbExlbiA9IHRoaXMuY29tcGFzc1JhZGl1c1B4ICsgMjQ7XG4gICAgICBjb25zdCBjdXJMZW4gPSB0b3RhbExlbiAqIHRoaXMudHJhY2VBbmltUHJvZ3Jlc3M7XG4gICAgICBjb25zdCBleCA9IGNvcmUueCArIE1hdGguY29zKHRoaXMudHJhY2VBbmltVGFyZ2V0QW5nbGUpICogY3VyTGVuO1xuICAgICAgY29uc3QgZXkgPSBjb3JlLnkgKyBNYXRoLnNpbih0aGlzLnRyYWNlQW5pbVRhcmdldEFuZ2xlKSAqIGN1ckxlbjtcblxuICAgICAgZy5saW5lU3R5bGUoOSwgMHgwMGY1ZmYsIDAuMzUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKGNvcmUueCwgY29yZS55KTtcbiAgICAgIGcubGluZVRvKGV4LCBleSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgZy5saW5lU3R5bGUoMy41LCAweGZmZmZmZiwgMC45OCk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oY29yZS54LCBjb3JlLnkpO1xuICAgICAgZy5saW5lVG8oZXgsIGV5KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICBnLmZpbGxTdHlsZSgweGZmY2YzMywgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUoZXgsIGV5LCA3KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNvbnRpbnVvdXNJbnB1dHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGxldCByb3RJbnB1dCA9IDA7XG4gICAgbGV0IGVuZXJneUlucHV0ID0gMDtcblxuICAgIGlmICh0aGlzLmN1cnNvcnM/LmxlZnQuaXNEb3duIHx8IHRoaXMua2V5cz8uQS5pc0Rvd24pIHJvdElucHV0IC09IDE7XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8ucmlnaHQuaXNEb3duIHx8IHRoaXMua2V5cz8uRC5pc0Rvd24pIHJvdElucHV0ICs9IDE7XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8udXAuaXNEb3duIHx8IHRoaXMua2V5cz8uVy5pc0Rvd24pIGVuZXJneUlucHV0ICs9IDE7XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8uZG93bi5pc0Rvd24gfHwgdGhpcy5rZXlzPy5TLmlzRG93bikgZW5lcmd5SW5wdXQgLT0gMTtcblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgc3VwcG9ydCB2aWEgbmF2aWdhdG9yLmdldEdhbWVwYWRzKClcbiAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZ2FtZXBhZENvb2xkb3duIC0gZHQpO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICBpZiAocGFkKSB7XG4gICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMF0pID4gMC4yNSkgcm90SW5wdXQgKz0gcGFkLmF4ZXNbMF07XG4gICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMV0pID4gMC4yNSkgZW5lcmd5SW5wdXQgLT0gcGFkLmF4ZXNbMV07XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgJiYgdGhpcy5nYW1lcGFkQ29vbGRvd24gPD0gMCkge1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICAgIHRoaXMuaGFuZGxlUHJpbWFyeUtleUFjdGlvbigpO1xuICAgICAgfVxuICAgICAgaWYgKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkICYmIHRoaXMuZ2FtZXBhZENvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjM7XG4gICAgICAgIHRoaXMuYXV0b0hhbmRsZU5leHRGbGFnZ2VkU3RhdGlvbigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChyb3RJbnB1dCAhPT0gMCkge1xuICAgICAgY29uc3QgYmFzZSA9IHRoaXMuYWltQW5nbGVSYWQgPz8gLU1hdGguUEkgKiAwLjU7XG4gICAgICB0aGlzLmFpbUFuZ2xlUmFkID0gbm9ybWFsaXplQW5nbGUoYmFzZSArIHJvdElucHV0ICogZHQgKiAyLjEpO1xuICAgICAgY29uc3QgbmVhcmVzdCA9IGZpbmROZWFyZXN0R2FsYXh5KHRoaXMuYWltQW5nbGVSYWQpO1xuICAgICAgdGhpcy5zZWxlY3RlZFNvdXJjZSA9IG5lYXJlc3Q7XG4gICAgICBjb25zdCBkZWcgPSBNYXRoLnJvdW5kKCgodGhpcy5haW1BbmdsZVJhZCAqIDE4MCkgLyBNYXRoLlBJICsgMzYwKSAlIDM2MCk7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVBaW1TdGF0dXMobmVhcmVzdC5uYW1lLCBkZWcpO1xuICAgICAgdGhpcy5yZWRyYXdWZWN0b3IoKTtcbiAgICB9XG5cbiAgICBpZiAoZW5lcmd5SW5wdXQgIT09IDApIHtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgxOC4wLCBNYXRoLm1pbigyMC41LCB0aGlzLmVuZXJneUxvZyArIGVuZXJneUlucHV0ICogZHQgKiAxLjEpKTtcbiAgICAgIGlmIChNYXRoLmFicyhuZXh0IC0gdGhpcy5lbmVyZ3lMb2cpID49IDAuMDUpIHtcbiAgICAgICAgdGhpcy5lbmVyZ3lMb2cgPSBuZXh0O1xuICAgICAgICB0aGlzLmh1ZC5zZXRFbmVyZ3lWYWx1ZShuZXh0LCBmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tLS0tLS0tLSBERUJVRyAvIFBMQVlURVNUIFNOQVBTSE9UIC0tLS0tLS0tLS1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpIHtcbiAgICBjb25zdCBldiA9IHRoaXMuY3VycmVudEV2ZW50O1xuICAgIGNvbnN0IHJlbWFpbmluZ05vaXNlID0gZXZcbiAgICAgID8gZXYuc3RhdGlvbnMuZmlsdGVyKChzKSA9PiBzLmtpbmQgPT09ICdub2lzZScgJiYgIXMuZmlsdGVyZWQpLmxlbmd0aFxuICAgICAgOiAwO1xuICAgIGNvbnN0IHJlbWFpbmluZ0RyaWZ0ID0gZXZcbiAgICAgID8gZXYuc3RhdGlvbnMuZmlsdGVyKChzKSA9PiBzLmtpbmQgPT09ICdkcmlmdCcgJiYgIXMuY2FsaWJyYXRlZCkubGVuZ3RoXG4gICAgICA6IDA7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbk1vZGUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAxLFxuICAgICAgc2hpZnQ6IHRoaXMuc2hpZnROdW0sXG4gICAgICBldmVudEluZGV4OiB0aGlzLmV2ZW50SW5TaGlmdCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBhaW1BbmdsZVJhZDogdGhpcy5haW1BbmdsZVJhZCxcbiAgICAgIHNlbGVjdGVkU291cmNlSWQ6IHRoaXMuc2VsZWN0ZWRTb3VyY2U/LmlkID8/IG51bGwsXG4gICAgICBlbmVyZ3lMb2c6IHRoaXMuZW5lcmd5TG9nLFxuICAgICAgcmVtYWluaW5nTm9pc2UsXG4gICAgICByZW1haW5pbmdEcmlmdCxcbiAgICAgIG1vZGFsT3BlbjogdGhpcy5tb2RhbE9wZW4sXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgc2hpZnQ6IHRoaXMuc2hpZnROdW0sXG4gICAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrXG4gICAgICB9XG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgR2FsYXh5U291cmNlLCBTaGlmdENvbmZpZywgU2hvd2VyRXZlbnQsIFN0YXRpb25TdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdSSURfQ09MUyA9IDY7XG5leHBvcnQgY29uc3QgR1JJRF9ST1dTID0gNTtcbmV4cG9ydCBjb25zdCBTVEFUSU9OX1NQQUNJTkdfS00gPSAxLjU7XG5cbmV4cG9ydCBjb25zdCBHQUxBWFlfU09VUkNFUzogR2FsYXh5U291cmNlW10gPSBbXG4gIHtcbiAgICBpZDogJ2NlbnRhdXJ1c19hJyxcbiAgICBuYW1lOiAnQ2VudGF1cnVzIEpldCBBJyxcbiAgICBzaG9ydE5hbWU6ICdDZW50YXVydXMgQScsXG4gICAgYW5nbGVSYWQ6IC1NYXRoLlBJICogMC43OCwgLy8gTk5XXG4gICAgZGlzdGFuY2VNbHk6IDEyLFxuICAgIGNvbG9ySGV4OiAnIzAwZjVmZicsXG4gICAgY29sb3JOdW06IDB4MDBmNWZmLFxuICAgIGZhY3Q6ICdDZW50YXVydXMgQSBpcyBvbmUgb2YgdGhlIGNsb3Nlc3QgYWN0aXZlIGdhbGF4aWVzIHRvIEVhcnRoLCBzaG9vdGluZyB0d2luIHBhcnRpY2xlIGpldHMgdGhvdXNhbmRzIG9mIGxpZ2h0LXllYXJzIGludG8gc3BhY2UuJ1xuICB9LFxuICB7XG4gICAgaWQ6ICd2aXJnb19tODcnLFxuICAgIG5hbWU6ICdWaXJnbyBCbGF6YXIgTS04NycsXG4gICAgc2hvcnROYW1lOiAnVmlyZ28gTS04NycsXG4gICAgYW5nbGVSYWQ6IC1NYXRoLlBJICogMC4yMiwgLy8gTk5FXG4gICAgZGlzdGFuY2VNbHk6IDUzLFxuICAgIGNvbG9ySGV4OiAnIzY2ZDlmZicsXG4gICAgY29sb3JOdW06IDB4NjZkOWZmLFxuICAgIGZhY3Q6ICdNLTg3IGhvc3RzIGEgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUgNi41IGJpbGxpb24gdGltZXMgaGVhdmllciB0aGFuIG91ciBTdW4sIGFjdGluZyBsaWtlIGEgZ2lhbnQgbmF0dXJhbCBwYXJ0aWNsZSBhY2NlbGVyYXRvci4nXG4gIH0sXG4gIHtcbiAgICBpZDogJ2N5Z251c19sb2JlJyxcbiAgICBuYW1lOiAnQ3lnbnVzIFJhZGlvIExvYmUnLFxuICAgIHNob3J0TmFtZTogJ0N5Z251cyBBJyxcbiAgICBhbmdsZVJhZDogTWF0aC5QSSAqIDAuMDgsIC8vIEVTRVxuICAgIGRpc3RhbmNlTWx5OiA3NjAsXG4gICAgY29sb3JIZXg6ICcjOWI2YmZmJyxcbiAgICBjb2xvck51bTogMHg5YjZiZmYsXG4gICAgZmFjdDogJ1JhZGlvIGdhbGF4aWVzIGxpa2UgQ3lnbnVzIEEgbGF1bmNoIHNob2Nrd2F2ZXMgdGhhdCBjYW4gYWNjZWxlcmF0ZSBwcm90b25zIHRvIGVuZXJnaWVzIG1pbGxpb25zIG9mIHRpbWVzIGJleW9uZCBFYXJ0aC1tYWRlIGNvbGxpZGVycy4nXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Zvcm5heF9zdGFyYnVyc3QnLFxuICAgIG5hbWU6ICdGb3JuYXggU3RhcmJ1cnN0IENvcmUnLFxuICAgIHNob3J0TmFtZTogJ0Zvcm5heCBBJyxcbiAgICBhbmdsZVJhZDogTWF0aC5QSSAqIDAuMzQsIC8vIFNFXG4gICAgZGlzdGFuY2VNbHk6IDYyLFxuICAgIGNvbG9ySGV4OiAnIzNkZmY5ZScsXG4gICAgY29sb3JOdW06IDB4M2RmZjllLFxuICAgIGZhY3Q6ICdTdGFyYnVyc3QgZ2FsYXhpZXMgdHJpZ2dlciBjaGFpbnMgb2Ygc3VwZXJub3ZhIGV4cGxvc2lvbnMgd2hvc2UgbWFnbmV0aWMgc2hvY2sgZnJvbnRzIHdoaXAgY29zbWljIHJheXMgdXAgdG8gbmVhciBsaWdodCBzcGVlZC4nXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BlcnNldXNfcXVhc2FyJyxcbiAgICBuYW1lOiAnUGVyc2V1cyBRdWFzYXIgSmV0JyxcbiAgICBzaG9ydE5hbWU6ICdQZXJzZXVzIFEnLFxuICAgIGFuZ2xlUmFkOiBNYXRoLlBJICogMC42OCwgLy8gU1NXXG4gICAgZGlzdGFuY2VNbHk6IDI0MCxcbiAgICBjb2xvckhleDogJyNmZjZhZTYnLFxuICAgIGNvbG9yTnVtOiAweGZmNmFlNixcbiAgICBmYWN0OiAnV2hlbiBhIGdhbGF4eSBqZXQgcG9pbnRzIGFsbW9zdCBzdHJhaWdodCBhdCBFYXJ0aCwgd2UgY2FsbCBpdCBhIGJsYXphclx1MjAxNG9uZSBvZiB0aGUgYnJpZ2h0ZXN0IHBhcnRpY2xlIGJlYWNvbnMgaW4gdGhlIHVuaXZlcnNlLidcbiAgfSxcbiAge1xuICAgIGlkOiAnbG9jYWxfdm9pZF9vbWcnLFxuICAgIG5hbWU6ICdVcnNhIERlZXAgSmV0JyxcbiAgICBzaG9ydE5hbWU6ICdVcnNhIEpldCcsXG4gICAgYW5nbGVSYWQ6IE1hdGguUEkgKiAwLjk0LCAvLyBXU1dcbiAgICBkaXN0YW5jZU1seTogMTgwLFxuICAgIGNvbG9ySGV4OiAnI2ZmY2YzMycsXG4gICAgY29sb3JOdW06IDB4ZmZjZjMzLFxuICAgIGZhY3Q6ICdVbHRyYS1oaWdoLWVuZXJneSBwcm90b25zIHRyYXZlbCBzbyBmYXN0IHRoYXQgaW50ZXJnYWxhY3RpYyBtYWduZXRpYyBmaWVsZHMgYmFyZWx5IGJlbmQgdGhlbSwgbGV0dGluZyB1cyBwb2ludCByaWdodCBiYWNrIHRvIHRoZWlyIGhvbWUgZ2FsYXh5ISdcbiAgfVxuXTtcblxuZXhwb3J0IGNvbnN0IFNISUZUUzogU2hpZnRDb25maWdbXSA9IFtcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnRmlyc3QgTGlnaHQnLFxuICAgIHN1YnRpdGxlOiAnTGVhcm4gaG93IENoZXJlbmtvdiBmbGFzaGVzIGFuZCBuYW5vc2Vjb25kIHRpbWluZyBwaXBzIHJldmVhbCBhIGNvc21pYyByYXlcdTIwMTlzIGhvbWUgZ2FsYXh5LicsXG4gICAgZXZlbnRzQ291bnQ6IDIsXG4gICAgbm9pc2VSYW5nZTogWzAsIDBdLFxuICAgIGRyaWZ0UmFuZ2U6IFswLCAwXSxcbiAgICBlbmVyZ3lSYW5nZTogWzE4LjMsIDE5LjNdXG4gIH0sXG4gIHtcbiAgICBzaGlmdE51bWJlcjogMixcbiAgICB0aXRsZTogJ0Rlc2VydCBTdGF0aWMnLFxuICAgIHN1YnRpdGxlOiAnU3RyYXkgYmFja2dyb3VuZCBtdW9ucyBhbmQgZGVzZXJ0IGxpZ2h0bmluZyBhcmUgdHJpZ2dlcmluZyBmYWxzZSBoaXRzLiBGaWx0ZXIgdGhlbSBvdXQgZmlyc3QhJyxcbiAgICBldmVudHNDb3VudDogMixcbiAgICBub2lzZVJhbmdlOiBbMiwgM10sXG4gICAgZHJpZnRSYW5nZTogWzAsIDBdLFxuICAgIGVuZXJneVJhbmdlOiBbMTguNiwgMTkuN10sXG4gICAgaW50cm9Db25jZXB0OiAnbm9pc2VfZmlsdGVyJ1xuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDMsXG4gICAgdGl0bGU6ICdBdG9taWMgQ2xvY2sgU3luYycsXG4gICAgc3VidGl0bGU6ICdEZXNlcnQgdGVtcGVyYXR1cmUgc3dpbmdzIGNhdXNlZCBzZW5zb3IgY2xvY2tzIHRvIGRyaWZ0LiBSZS16ZXJvIGFtYmVyIHN0YXRpb25zIG1pZC1zaGlmdCEnLFxuICAgIGV2ZW50c0NvdW50OiAyLFxuICAgIG5vaXNlUmFuZ2U6IFsxLCAyXSxcbiAgICBkcmlmdFJhbmdlOiBbMSwgMl0sXG4gICAgZW5lcmd5UmFuZ2U6IFsxOC45LCAxOS45XSxcbiAgICBpbnRyb0NvbmNlcHQ6ICdzZW5zb3JfZHJpZnQnXG4gIH0sXG4gIHtcbiAgICBzaGlmdE51bWJlcjogNCxcbiAgICB0aXRsZTogJ0V4dHJhZ2FsYWN0aWMgU3Rvcm0nLFxuICAgIHN1YnRpdGxlOiAnSGlnaC1lbmVyZ3kgc2hvd2VycyBhcmUgc3dlZXBpbmcgdGhlIGJhc2luLiBDb21iaW5lIG5vaXNlIGZpbHRlcmluZywgY2xvY2sgY2FsaWJyYXRpb24sIGFuZCBlbmVyZ3kgYW5hbHlzaXMuJyxcbiAgICBldmVudHNDb3VudDogMixcbiAgICBub2lzZVJhbmdlOiBbMiwgM10sXG4gICAgZHJpZnRSYW5nZTogWzEsIDJdLFxuICAgIGVuZXJneVJhbmdlOiBbMTkuNCwgMjAuMl1cbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiA1LFxuICAgIHRpdGxlOiAnVGhlIFwiT2gtTXktR29kXCIgRXZlbnQnLFxuICAgIHN1YnRpdGxlOiAnRXh0cmVtZSBhbGVydCEgQSBzaW5nbGUgcHJvdG9uIHBhY2tpbmcgdGhlIHB1bmNoIG9mIGEgMTAwIGttL2ggYmFzZWJhbGwgaXMgZW50ZXJpbmcgdGhlIGF0bW9zcGhlcmUhJyxcbiAgICBldmVudHNDb3VudDogMixcbiAgICBub2lzZVJhbmdlOiBbMiwgM10sXG4gICAgZHJpZnRSYW5nZTogWzIsIDJdLFxuICAgIGVuZXJneVJhbmdlOiBbMTkuOCwgMjAuNV0sXG4gICAgaW50cm9Db25jZXB0OiAnb21nX3BhcnRpY2xlJyxcbiAgICBpbmNsdWRlc09tZ0ZpbmFsZTogdHJ1ZVxuICB9XG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0RW5lcmd5U2NpKGxvZ1ZhbDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDE4LjAsIE1hdGgubWluKDIwLjUsIGxvZ1ZhbCkpO1xuICBjb25zdCBleHAgPSBNYXRoLmZsb29yKGNsYW1wZWQpO1xuICBjb25zdCBtYW50aXNzYSA9IE1hdGgucG93KDEwLCBjbGFtcGVkIC0gZXhwKTtcbiAgY29uc3Qgcm91bmRlZCA9IE1hdGgucm91bmQobWFudGlzc2EgKiAxMCkgLyAxMDtcbiAgY29uc3Qgc3VwTWFwOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICAgICcwJzogJ1x1MjA3MCcsICcxJzogJ1x1MDBCOScsICcyJzogJ1x1MDBCMicsICczJzogJ1x1MDBCMycsICc0JzogJ1x1MjA3NCcsXG4gICAgJzUnOiAnXHUyMDc1JywgJzYnOiAnXHUyMDc2JywgJzcnOiAnXHUyMDc3JywgJzgnOiAnXHUyMDc4JywgJzknOiAnXHUyMDc5J1xuICB9O1xuICBjb25zdCBleHBTdHIgPSBTdHJpbmcoZXhwKS5zcGxpdCgnJykubWFwKChjKSA9PiBzdXBNYXBbY10gPz8gYykuam9pbignJyk7XG4gIHJldHVybiBgJHtyb3VuZGVkLnRvRml4ZWQoMSl9IFx1MDBENyAxMCR7ZXhwU3RyfSBlVmA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRFbmVyZ3lBbmFsb2d5KGxvZ1ZhbDogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKGxvZ1ZhbCA8IDE4LjUpIHJldHVybiAnQm91bmNpbmcgcGluZy1wb25nIGJhbGwgKDAuMlx1MjAxMzAuNSBKKSc7XG4gIGlmIChsb2dWYWwgPCAxOS4xKSByZXR1cm4gJ0JyaXNrIHRlbm5pcyBiYWxsIHRvc3MgKDFcdTIwMTMyIEopJztcbiAgaWYgKGxvZ1ZhbCA8IDE5LjcpIHJldHVybiAnRmFzdCBzb2NjZXIga2ljayAoNVx1MjAxMzggSiknO1xuICBpZiAobG9nVmFsIDwgMjAuMikgcmV0dXJuICdIZWF2eSBib3dsaW5nIGJhbGwgZHJvcCAoMTVcdTIwMTMyNSBKKSc7XG4gIHJldHVybiAnMTAwIGttL2ggQmFzZWJhbGwgaW4gT05FIHByb3RvbiEgKFwiT2gtTXktR29kXCIpJztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG5vcm1hbGl6ZUFuZ2xlKHJhZDogbnVtYmVyKTogbnVtYmVyIHtcbiAgbGV0IGEgPSByYWQ7XG4gIHdoaWxlIChhID4gTWF0aC5QSSkgYSAtPSBNYXRoLlBJICogMjtcbiAgd2hpbGUgKGEgPCAtTWF0aC5QSSkgYSArPSBNYXRoLlBJICogMjtcbiAgcmV0dXJuIGE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhbmdsZURpZmZEZWcoYVJhZDogbnVtYmVyLCBiUmFkOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBkaWZmID0gTWF0aC5hYnMobm9ybWFsaXplQW5nbGUoYVJhZCAtIGJSYWQpKTtcbiAgcmV0dXJuIE1hdGgucm91bmQoKGRpZmYgKiAxODApIC8gTWF0aC5QSSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmaW5kTmVhcmVzdEdhbGF4eShhbmdsZVJhZDogbnVtYmVyKTogR2FsYXh5U291cmNlIHtcbiAgbGV0IGJlc3QgPSBHQUxBWFlfU09VUkNFU1swXTtcbiAgbGV0IGJlc3REaWZmID0gSW5maW5pdHk7XG4gIGZvciAoY29uc3QgZyBvZiBHQUxBWFlfU09VUkNFUykge1xuICAgIGNvbnN0IGQgPSBNYXRoLmFicyhub3JtYWxpemVBbmdsZShhbmdsZVJhZCAtIGcuYW5nbGVSYWQpKTtcbiAgICBpZiAoZCA8IGJlc3REaWZmKSB7XG4gICAgICBiZXN0RGlmZiA9IGQ7XG4gICAgICBiZXN0ID0gZztcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGJlc3Q7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZVNob3dlckV2ZW50KFxuICBzaGlmdE51bWJlcjogbnVtYmVyLFxuICBldmVudEluU2hpZnQ6IG51bWJlcixcbiAgc2VlZE9mZnNldCA9IDBcbik6IFNob3dlckV2ZW50IHtcbiAgY29uc3Qgc2hpZnRDZmcgPSBTSElGVFNbTWF0aC5taW4oc2hpZnROdW1iZXIgLSAxLCBTSElGVFMubGVuZ3RoIC0gMSldO1xuICBjb25zdCBpc09tZ0V2ZW50ID0gQm9vbGVhbihcbiAgICBzaGlmdENmZy5pbmNsdWRlc09tZ0ZpbmFsZSAmJiBldmVudEluU2hpZnQgPT09IHNoaWZ0Q2ZnLmV2ZW50c0NvdW50XG4gICk7XG5cbiAgLy8gUGljayBhIHNvdXJjZSBkZXRlcm1pbmlzdGljYWxseSB2YXJpZWQgcGVyIHNoaWZ0L2V2ZW50ICsgc3VidGxlIHJhbmRvbW5lc3NcbiAgY29uc3Qgc291cmNlSWR4ID0gKHNoaWZ0TnVtYmVyICogMiArIGV2ZW50SW5TaGlmdCArIHNlZWRPZmZzZXQpICUgR0FMQVhZX1NPVVJDRVMubGVuZ3RoO1xuICBjb25zdCBzb3VyY2UgPSBHQUxBWFlfU09VUkNFU1tzb3VyY2VJZHhdO1xuICBjb25zdCBqaXR0ZXJSYWQgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjEyO1xuICBjb25zdCB0cnVlU291cmNlQW5nbGVSYWQgPSBub3JtYWxpemVBbmdsZShzb3VyY2UuYW5nbGVSYWQgKyBqaXR0ZXJSYWQpO1xuXG4gIC8vIFByaW1hcnkgZW5lcmd5IGxvZzEwKGVWKVxuICBsZXQgdHJ1ZUVuZXJneUxvZzogbnVtYmVyO1xuICBpZiAoaXNPbWdFdmVudCkge1xuICAgIHRydWVFbmVyZ3lMb2cgPSAyMC41OyAvLyAzLjIgeCAxMF4yMCBlVlxuICB9IGVsc2Uge1xuICAgIGNvbnN0IFtlTWluLCBlTWF4XSA9IHNoaWZ0Q2ZnLmVuZXJneVJhbmdlO1xuICAgIGNvbnN0IHQgPSBldmVudEluU2hpZnQgPT09IDEgPyAwLjI4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUgOiAwLjYyICsgTWF0aC5yYW5kb20oKSAqIDAuMzI7XG4gICAgdHJ1ZUVuZXJneUxvZyA9IE1hdGgucm91bmQoKGVNaW4gKyAoZU1heCAtIGVNaW4pICogdCkgKiAxMCkgLyAxMDtcbiAgfVxuXG4gIC8vIE5vcm1hbGl6ZSBlbmVyZ3kgMC4uMSBhY3Jvc3MgWzE4LjAsIDIwLjVdXG4gIGNvbnN0IGVOb3JtID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKHRydWVFbmVyZ3lMb2cgLSAxOC4wKSAvIDIuNSkpO1xuXG4gIC8vIFNob3dlciBjb3JlIG5lYXIgY2VudGVyIHNvIGZvb3RwcmludCBmaXRzIGNsZWFubHkgaW5zaWRlIGFycmF5XG4gIGNvbnN0IGNvcmVOeCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDI7XG4gIGNvbnN0IGNvcmVOeSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzY7XG5cbiAgLy8gVGFyZ2V0IGZvb3RwcmludCByYWRpdXMgaW4gbm9ybWFsaXplZCBncmlkIHVuaXRzICgwLjQ4IHRvIDEuMDUpXG4gIGNvbnN0IGZvb3RwcmludFJhZGl1cyA9IDAuNDggKyBlTm9ybSAqIDAuNTg7XG5cbiAgLy8gUHJvcGFnYXRpb24gZGlyZWN0aW9uIGFjcm9zcyB0aGUgZ3JvdW5kIChmcm9tIHNvdXJjZSAtPiBvcHBvc2l0ZSBzaWRlKVxuICBjb25zdCBwcm9wWCA9IC1NYXRoLmNvcyh0cnVlU291cmNlQW5nbGVSYWQpO1xuICBjb25zdCBwcm9wWSA9IC1NYXRoLnNpbih0cnVlU291cmNlQW5nbGVSYWQpO1xuXG4gIGNvbnN0IHN0YXRpb25zOiBTdGF0aW9uU3RhdGVbXSA9IFtdO1xuICBsZXQgaWR4ID0gMDtcbiAgZm9yIChsZXQgcm93ID0gMDsgcm93IDwgR1JJRF9ST1dTOyByb3crKykge1xuICAgIGZvciAobGV0IGNvbCA9IDA7IGNvbCA8IEdSSURfQ09MUzsgY29sKyspIHtcbiAgICAgIGNvbnN0IG54ID0gKGNvbCAvIChHUklEX0NPTFMgLSAxKSkgKiAyIC0gMTtcbiAgICAgIGNvbnN0IG55ID0gKHJvdyAvIChHUklEX1JPV1MgLSAxKSkgKiAyIC0gMTtcbiAgICAgIGNvbnN0IGR4ID0gbnggLSBjb3JlTng7XG4gICAgICBjb25zdCBkeSA9IG55IC0gY29yZU55O1xuICAgICAgLy8gU2xpZ2h0bHkgZWxsaXB0aWNhbCBmb290cHJpbnQgc3RyZXRjaGVkIGFsb25nIGFycml2YWwgYXhpc1xuICAgICAgY29uc3QgYWxvbmcgPSBkeCAqIHByb3BYICsgZHkgKiBwcm9wWTtcbiAgICAgIGNvbnN0IHBlcnAgPSAtZHggKiBwcm9wWSArIGR5ICogcHJvcFg7XG4gICAgICBjb25zdCBlbGxpcERpc3QgPSBNYXRoLmh5cG90KGFsb25nICogMC44MiwgcGVycCAqIDEuMTUpO1xuXG4gICAgICBjb25zdCBpc1NpZ25hbCA9IGVsbGlwRGlzdCA8PSBmb290cHJpbnRSYWRpdXM7XG4gICAgICBjb25zdCBpbnRlbnNpdHkgPSBpc1NpZ25hbFxuICAgICAgICA/IE1hdGgubWF4KDAuMjUsIE1hdGgubWluKDEsIDEgLSAoZWxsaXBEaXN0IC8gKGZvb3RwcmludFJhZGl1cyAqIDEuMTUpKSkpXG4gICAgICAgIDogMDtcblxuICAgICAgc3RhdGlvbnMucHVzaCh7XG4gICAgICAgIGluZGV4OiBpZHgrKyxcbiAgICAgICAgY29sLFxuICAgICAgICByb3csXG4gICAgICAgIG54LFxuICAgICAgICBueSxcbiAgICAgICAga2luZDogaXNTaWduYWwgPyAnc2lnbmFsJyA6ICdpZGxlJyxcbiAgICAgICAgdGltaW5nTnM6IDAsXG4gICAgICAgIGludGVuc2l0eSxcbiAgICAgICAgZmlsdGVyZWQ6IGZhbHNlLFxuICAgICAgICBjYWxpYnJhdGVkOiBmYWxzZSxcbiAgICAgICAgZHJpZnRPZmZzZXROczogMFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLy8gRW5zdXJlIGF0IGxlYXN0IDQgc2lnbmFsIHN0YXRpb25zIHNvIHRpbWluZyBncmFkaWVudCBpcyBhbHdheXMgY3J5c3RhbCBjbGVhclxuICBsZXQgc2lnbmFsU3RhdGlvbnMgPSBzdGF0aW9ucy5maWx0ZXIoKHMpID0+IHMua2luZCA9PT0gJ3NpZ25hbCcpO1xuICBpZiAoc2lnbmFsU3RhdGlvbnMubGVuZ3RoIDwgNCkge1xuICAgIGNvbnN0IHNvcnRlZCA9IFsuLi5zdGF0aW9uc10uc29ydChcbiAgICAgIChhLCBiKSA9PiBNYXRoLmh5cG90KGEubnggLSBjb3JlTngsIGEubnkgLSBjb3JlTnkpIC0gTWF0aC5oeXBvdChiLm54IC0gY29yZU54LCBiLm55IC0gY29yZU55KVxuICAgICk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIHNvcnRlZFtpXS5raW5kID0gJ3NpZ25hbCc7XG4gICAgICBzb3J0ZWRbaV0uaW50ZW5zaXR5ID0gTWF0aC5tYXgoMC40NSwgMSAtIGkgKiAwLjE0KTtcbiAgICB9XG4gICAgc2lnbmFsU3RhdGlvbnMgPSBzdGF0aW9ucy5maWx0ZXIoKHMpID0+IHMua2luZCA9PT0gJ3NpZ25hbCcpO1xuICB9XG5cbiAgLy8gQ29tcHV0ZSBhdXRoZW50aWMgcGxhbmUtd2F2ZSBuYW5vc2Vjb25kIHRpbWluZyBvZmZzZXRzXG4gIGxldCBtaW5Qcm9qID0gSW5maW5pdHk7XG4gIGxldCBtYXhQcm9qID0gLUluZmluaXR5O1xuICBjb25zdCBwcm9qcyA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXI+KCk7XG4gIGZvciAoY29uc3QgcyBvZiBzaWduYWxTdGF0aW9ucykge1xuICAgIGNvbnN0IHAgPSBzLm54ICogcHJvcFggKyBzLm55ICogcHJvcFk7XG4gICAgcHJvanMuc2V0KHMuaW5kZXgsIHApO1xuICAgIGlmIChwIDwgbWluUHJvaikgbWluUHJvaiA9IHA7XG4gICAgaWYgKHAgPiBtYXhQcm9qKSBtYXhQcm9qID0gcDtcbiAgfVxuXG4gIC8vIFNjYWxlIHByb2plY3Rpb24gdG8gcmVhbGlzdGljIG5hbm9zZWNvbmQgb2Zmc2V0cyAofjI2MFx1MjAxMzY4MCBucyBhY3Jvc3MgYXJyYXkpXG4gIGNvbnN0IG5zUGVyTm9ybVVuaXQgPSAzODA7XG4gIGZvciAoY29uc3QgcyBvZiBzaWduYWxTdGF0aW9ucykge1xuICAgIGNvbnN0IHAgPSBwcm9qcy5nZXQocy5pbmRleCkgPz8gbWluUHJvajtcbiAgICBzLnRpbWluZ05zID0gTWF0aC5yb3VuZCgocCAtIG1pblByb2opICogbnNQZXJOb3JtVW5pdCk7XG4gIH1cblxuICAvLyBBZGQgc2Vuc29yIGRyaWZ0IHRvIDEuLjIgc2lnbmFsIHN0YXRpb25zIGluIHNoaWZ0cyAzK1xuICBjb25zdCBbZE1pbiwgZE1heF0gPSBzaGlmdENmZy5kcmlmdFJhbmdlO1xuICBjb25zdCBkZXNpcmVkRHJpZnQgPSBkTWF4ID4gMFxuICAgID8gTWF0aC5taW4oc2lnbmFsU3RhdGlvbnMubGVuZ3RoIC0gMiwgZE1pbiArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChkTWF4IC0gZE1pbiArIDEpKSlcbiAgICA6IDA7XG5cbiAgbGV0IGRyaWZ0Q291bnQgPSAwO1xuICBpZiAoZGVzaXJlZERyaWZ0ID4gMCkge1xuICAgIC8vIFBpY2sgbm9uLWVhcmxpZXN0IHNpZ25hbCBzdGF0aW9ucyBzbyBlYXJsaWVzdCBzdGF5cyByZWFkYWJsZVxuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBzaWduYWxTdGF0aW9uc1xuICAgICAgLmZpbHRlcigocykgPT4gcy50aW1pbmdOcyA+IDQwKVxuICAgICAgLnNvcnQoKCkgPT4gTWF0aC5yYW5kb20oKSAtIDAuNSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNYXRoLm1pbihkZXNpcmVkRHJpZnQsIGNhbmRpZGF0ZXMubGVuZ3RoKTsgaSsrKSB7XG4gICAgICBjYW5kaWRhdGVzW2ldLmtpbmQgPSAnZHJpZnQnO1xuICAgICAgY2FuZGlkYXRlc1tpXS5kcmlmdE9mZnNldE5zID0gKE1hdGgucmFuZG9tKCkgPCAwLjUgPyAtMSA6IDEpICogKDMyMCArIE1hdGgucm91bmQoTWF0aC5yYW5kb20oKSAqIDI0MCkpO1xuICAgICAgZHJpZnRDb3VudCsrO1xuICAgIH1cbiAgfVxuXG4gIC8vIEFkZCBiYWNrZ3JvdW5kIG5vaXNlIHRvIGlzb2xhdGVkIGlkbGUgc3RhdGlvbnMgaW4gc2hpZnRzIDIrXG4gIGNvbnN0IFtuTWluLCBuTWF4XSA9IHNoaWZ0Q2ZnLm5vaXNlUmFuZ2U7XG4gIGNvbnN0IGRlc2lyZWROb2lzZSA9IG5NYXggPiAwXG4gICAgPyBuTWluICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKG5NYXggLSBuTWluICsgMSkpXG4gICAgOiAwO1xuXG4gIGxldCBub2lzZUNvdW50ID0gMDtcbiAgaWYgKGRlc2lyZWROb2lzZSA+IDApIHtcbiAgICBjb25zdCBpZGxlQ2FuZGlkYXRlcyA9IHN0YXRpb25zXG4gICAgICAuZmlsdGVyKChzKSA9PiBzLmtpbmQgPT09ICdpZGxlJylcbiAgICAgIC5zb3J0KChhLCBiKSA9PiB7XG4gICAgICAgIGNvbnN0IGRhID0gTWF0aC5oeXBvdChhLm54IC0gY29yZU54LCBhLm55IC0gY29yZU55KTtcbiAgICAgICAgY29uc3QgZGIgPSBNYXRoLmh5cG90KGIubnggLSBjb3JlTngsIGIubnkgLSBjb3JlTnkpO1xuICAgICAgICByZXR1cm4gZGIgLSBkYTsgLy8gUHJlZmVyIG91dGVyIGlzb2xhdGVkIHN0YXRpb25zXG4gICAgICB9KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IE1hdGgubWluKGRlc2lyZWROb2lzZSwgaWRsZUNhbmRpZGF0ZXMubGVuZ3RoKTsgaSsrKSB7XG4gICAgICBjb25zdCBzdCA9IGlkbGVDYW5kaWRhdGVzW2ldO1xuICAgICAgc3Qua2luZCA9ICdub2lzZSc7XG4gICAgICBzdC5pbnRlbnNpdHkgPSAwLjU1O1xuICAgICAgc3QudGltaW5nTnMgPSBNYXRoLnJhbmRvbSgpIDwgMC41ID8gLSg0NTAgKyBNYXRoLnJvdW5kKE1hdGgucmFuZG9tKCkgKiA0MDApKSA6IDk4MCArIE1hdGgucm91bmQoTWF0aC5yYW5kb20oKSAqIDYwMCk7XG4gICAgICBub2lzZUNvdW50Kys7XG4gICAgfVxuICB9XG5cbiAgLy8gQ29tcHV0ZSBwaHlzaWNhbCBjbHVlcyBjb3JyZWxhdGVkIHdpdGggZW5lcmd5XG4gIGNvbnN0IHRydWVTaWduYWxDb3VudCA9IHN0YXRpb25zLmZpbHRlcigocykgPT4gcy5raW5kID09PSAnc2lnbmFsJyB8fCBzLmtpbmQgPT09ICdkcmlmdCcpLmxlbmd0aDtcbiAgY29uc3QgY2FzY2FkZVNwcmVhZEttID0gTWF0aC5yb3VuZCgoMS44ICsgZU5vcm0gKiA1LjIgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI1KSAqIDEwKSAvIDEwO1xuICBjb25zdCBjaGVyZW5rb3ZJbnRlbnNpdHlQY3QgPSBNYXRoLnJvdW5kKE1hdGgubWF4KDE4LCBNYXRoLm1pbigxMDAsIDIyICsgZU5vcm0gKiA3NiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQpKSk7XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogYFMke3NoaWZ0TnVtYmVyfUUke2V2ZW50SW5TaGlmdH1gLFxuICAgIHNoaWZ0TnVtYmVyLFxuICAgIGV2ZW50SW5TaGlmdCxcbiAgICBldmVudHNJblNoaWZ0OiBzaGlmdENmZy5ldmVudHNDb3VudCxcbiAgICBpc09tZ0V2ZW50LFxuICAgIHNvdXJjZSxcbiAgICB0cnVlU291cmNlQW5nbGVSYWQsXG4gICAgY29yZU54LFxuICAgIGNvcmVOeSxcbiAgICB0cnVlRW5lcmd5TG9nLFxuICAgIHNpZ25hbFN0YXRpb25Db3VudDogdHJ1ZVNpZ25hbENvdW50LFxuICAgIGNhc2NhZGVTcHJlYWRLbSxcbiAgICBjaGVyZW5rb3ZJbnRlbnNpdHlQY3QsXG4gICAgbm9pc2VDb3VudCxcbiAgICBkcmlmdENvdW50LFxuICAgIHN0YXRpb25zXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQaHlzaWNpc3RSYW5rKHNjb3JlOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoc2NvcmUgPj0gMzgwMCkgcmV0dXJuICdPaC1NeS1Hb2QgTGF1cmVhdGUnO1xuICBpZiAoc2NvcmUgPj0gMjgwMCkgcmV0dXJuICdMZWFkIEFzdHJvcGFydGljbGUgUGh5c2ljaXN0JztcbiAgaWYgKHNjb3JlID49IDE3MDApIHJldHVybiAnQ29zbWljIFJheSBBbmFseXN0JztcbiAgcmV0dXJuICdPYnNlcnZhdG9yeSBKdW5pb3IgRmVsbG93Jztcbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBDb25jZXB0RW50cnkge1xuICBpZDogQ29uY2VwdElkO1xuICB0YWJMYWJlbDogc3RyaW5nO1xuICB0YWc6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgYm9keTogc3RyaW5nO1xuICBnbG9zc2FyeVRlcm06IHN0cmluZztcbiAgZ2xvc3NhcnlEZWY6IHN0cmluZztcbiAgc3ZnRGlhZ3JhbTogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU0VRVUVOQ0U6IENvbmNlcHRJZFtdID0gW1xuICAnYWlyX3Nob3dlcicsXG4gICd0aW1pbmdfcGlwcycsXG4gICdlbmVyZ3lfY2FsYydcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdEVudHJ5PiA9IHtcbiAgYWlyX3Nob3dlcjoge1xuICAgIGlkOiAnYWlyX3Nob3dlcicsXG4gICAgdGFiTGFiZWw6ICdBaXItU2hvd2VycycsXG4gICAgdGFnOiAnVFVUT1JJQUwgMSAvIDMgXHUyMDIyIENPU01JQyBSQVlTJyxcbiAgICB0aXRsZTogJ1doYXQgSXMgYSBDb3NtaWMgQWlyLVNob3dlcj8nLFxuICAgIGJvZHk6ICdIaWdoIGFib3ZlIHRoZSBkZXNlcnQsIGEgc2luZ2xlIGludmlzaWJsZSBwcm90b24gZnJvbSBkZWVwIHNwYWNlIHNsYW1zIGludG8gYW4gYWlyIG1vbGVjdWxlLiBUaGUgY29sbGlzaW9uIHNoYXR0ZXJzIGludG8gYmlsbGlvbnMgb2Ygc2Vjb25kYXJ5IHBhcnRpY2xlcyAobW9zdGx5IG11b25zKSB0aGF0IHJhaW4gZG93biBsaWtlIGEgYnJhbmNoaW5nIG5lb24gdHJlZVx1MjAxNGFuZCBjcmVhdGUgYSBicmllZiBmbGFzaCBvZiBibHVlIENoZXJlbmtvdiBsaWdodC4nLFxuICAgIGdsb3NzYXJ5VGVybTogJ0NoZXJlbmtvdiBMaWdodCcsXG4gICAgZ2xvc3NhcnlEZWY6ICdBIGZhaW50IGJsdWUgbGlnaHQgZmxhc2ggbWFkZSB3aGVuIGNoYXJnZWQgcGFydGljbGVzIHppcCB0aHJvdWdoIGFpciBvciB3YXRlciBmYXN0ZXIgdGhhbiBsaWdodCB0cmF2ZWxzIHRocm91Z2ggdGhhdCBtZWRpdW1cdTIwMTRsaWtlIGEgc29uaWMgYm9vbSBtYWRlIG9mIGxpZ2h0IScsXG4gICAgc3ZnRGlhZ3JhbTogYFxuICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwIDQ2MCAxNDBcIiB4bWxucz1cImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI+XG4gICAgICAgIDxkZWZzPlxuICAgICAgICAgIDxsaW5lYXJHcmFkaWVudCBpZD1cImcxXCIgeDE9XCIwXCIgeTE9XCIwXCIgeDI9XCIwXCIgeTI9XCIxXCI+XG4gICAgICAgICAgICA8c3RvcCBvZmZzZXQ9XCIwJVwiIHN0b3AtY29sb3I9XCIjMGExNjMyXCIvPlxuICAgICAgICAgICAgPHN0b3Agb2Zmc2V0PVwiMTAwJVwiIHN0b3AtY29sb3I9XCIjMDUwYjE5XCIvPlxuICAgICAgICAgIDwvbGluZWFyR3JhZGllbnQ+XG4gICAgICAgIDwvZGVmcz5cbiAgICAgICAgPHJlY3Qgd2lkdGg9XCI0NjBcIiBoZWlnaHQ9XCIxNDBcIiByeD1cIjhcIiBmaWxsPVwidXJsKCNnMSlcIi8+XG4gICAgICAgIDxsaW5lIHgxPVwiMjBcIiB5MT1cIjExNVwiIHgyPVwiNDQwXCIgeTI9XCIxMTVcIiBzdHJva2U9XCIjMmM0YTdhXCIgc3Ryb2tlLXdpZHRoPVwiMlwiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjE1NVwiIGN5PVwiMThcIiByPVwiNlwiIGZpbGw9XCIjZmZjZjMzXCIvPlxuICAgICAgICA8dGV4dCB4PVwiMTY4XCIgeT1cIjIyXCIgZmlsbD1cIiNmZmU1OGZcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXdlaWdodD1cIjcwMFwiPjEgUHJpbWFyeSBQcm90b24gKGZyb20gU3BhY2UpPC90ZXh0PlxuICAgICAgICA8bGluZSB4MT1cIjE1NVwiIHkxPVwiMjRcIiB4Mj1cIjIxMFwiIHkyPVwiNTJcIiBzdHJva2U9XCIjZmZjZjMzXCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgc3Ryb2tlLWRhc2hhcnJheT1cIjQgM1wiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjIxMFwiIGN5PVwiNTJcIiByPVwiMTZcIiBmaWxsPVwiIzAwZjVmZlwiIGZpbGwtb3BhY2l0eT1cIjAuMjJcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIyMTBcIiBjeT1cIjUyXCIgcj1cIjVcIiBmaWxsPVwiI2ZmZmZmZlwiLz5cbiAgICAgICAgPHBhdGggZD1cIk0yMTAgNTIgTDE3MCA4NiBMMTQ1IDExNCBNMjEwIDUyIEwyMDUgODggTDE5NSAxMTQgTTIxMCA1MiBMMjQ1IDg0IEwyNjggMTE0IE0yNDUgODQgTDIzMiAxMTQgTTE3MCA4NiBMMTc4IDExNFwiIHN0cm9rZT1cIiMwMGY1ZmZcIiBzdHJva2Utd2lkdGg9XCIyLjJcIiBmaWxsPVwibm9uZVwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIxNDVcIiBjeT1cIjExNVwiIHI9XCI1XCIgZmlsbD1cIiMwMGY1ZmZcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIxOTVcIiBjeT1cIjExNVwiIHI9XCI1XCIgZmlsbD1cIiMwMGY1ZmZcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIyMzJcIiBjeT1cIjExNVwiIHI9XCI1XCIgZmlsbD1cIiMwMGY1ZmZcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIyNjhcIiBjeT1cIjExNVwiIHI9XCI1XCIgZmlsbD1cIiMwMGY1ZmZcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCIyNzVcIiB5PVwiNjBcIiBmaWxsPVwiIzdmZmFmZlwiIGZvbnQtc2l6ZT1cIjExXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+Q2hlcmVua292IEZsYXNoPC90ZXh0PlxuICAgICAgICA8dGV4dCB4PVwiMjc1XCIgeT1cIjc1XCIgZmlsbD1cIiM5YWIzZDRcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj4mYW1wOyBNdW9uIENhc2NhZGU8L3RleHQ+XG4gICAgICAgIDx0ZXh0IHg9XCIzMDVcIiB5PVwiMTMwXCIgZmlsbD1cIiM5YWIzZDRcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj5EZXNlcnQgRGV0ZWN0b3IgQXJyYXk8L3RleHQ+XG4gICAgICA8L3N2Zz5cbiAgICBgXG4gIH0sXG4gIHRpbWluZ19waXBzOiB7XG4gICAgaWQ6ICd0aW1pbmdfcGlwcycsXG4gICAgdGFiTGFiZWw6ICdUaW1pbmcgUGlwcycsXG4gICAgdGFnOiAnVFVUT1JJQUwgMiAvIDMgXHUyMDIyIERJUkVDVElPTicsXG4gICAgdGl0bGU6ICdGb2xsb3cgdGhlIE5hbm9zZWNvbmQgVGltaW5nIFBpcHMnLFxuICAgIGJvZHk6ICdBIGNvc21pYyBhaXItc2hvd2VyIGFycml2ZXMgbGlrZSBhIHRpbHRlZCBwYW5jYWtlIHN3ZWVwaW5nIGFjcm9zcyB0aGUgZGVzZXJ0LiBTdGF0aW9ucyBjbG9zZXN0IHRvIHRoZSBpbmNvbWluZyBnYWxheHkgZ2V0IGhpdCBGSVJTVCAoMCBucywgYnJpZ2h0IHdoaXRlLWN5YW4pLCBhbmQgZmFydGhlciBzdGF0aW9ucyBnZXQgaGl0IExBVEVSICgrMzAwIG5zLCBkZWVwIGJsdWUpLiBEcmFnIGFjcm9zcyB0aGUgYXJyYXlcdTIwMTRvciB0YXAgYSBHYWxheHkgSmV0IG9uIHRoZSBvdXRlciByaW5nXHUyMDE0dG8gcG9pbnQgYmFjayB0b3dhcmQgdGhlIHNvdXJjZSEnLFxuICAgIGdsb3NzYXJ5VGVybTogJ05hbm9zZWNvbmQgKG5zKScsXG4gICAgZ2xvc3NhcnlEZWY6ICdPbmUgYmlsbGlvbnRoIG9mIGEgc2Vjb25kISBMaWdodCB0cmF2ZWxzIG9ubHkgYWJvdXQgMzAgY2VudGltZXRlcnMgKDEgZm9vdCkgaW4gYSBzaW5nbGUgbmFub3NlY29uZCwgbGV0dGluZyBzY2llbnRpc3RzIHBpbnBvaW50IHRoZSBzaG93ZXJcdTIwMTlzIGFuZ2xlLicsXG4gICAgc3ZnRGlhZ3JhbTogYFxuICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwIDQ2MCAxNDBcIiB4bWxucz1cImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI+XG4gICAgICAgIDxyZWN0IHdpZHRoPVwiNDYwXCIgaGVpZ2h0PVwiMTQwXCIgcng9XCI4XCIgZmlsbD1cIiMwNjBlMjFcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCI3MlwiIGN5PVwiMzZcIiByPVwiMTRcIiBmaWxsPVwiIzliNmJmZlwiIGZpbGwtb3BhY2l0eT1cIjAuMzVcIiBzdHJva2U9XCIjMDBmNWZmXCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIvPlxuICAgICAgICA8bGluZSB4MT1cIjU2XCIgeTE9XCI1MlwiIHgyPVwiODhcIiB5Mj1cIjIwXCIgc3Ryb2tlPVwiIzAwZjVmZlwiIHN0cm9rZS13aWR0aD1cIjJcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCI5NVwiIHk9XCIzNFwiIGZpbGw9XCIjZmZmZmZmXCIgZm9udC1zaXplPVwiMTFcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC13ZWlnaHQ9XCI3MDBcIj5BY3RpdmUgR2FsYXh5IEpldDwvdGV4dD5cbiAgICAgICAgPHRleHQgeD1cIjk1XCIgeT1cIjQ4XCIgZmlsbD1cIiM3ZmZhZmZcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj5Qb2ludCBBcnJpdmFsIFZlY3RvciBIZXJlITwvdGV4dD5cbiAgICAgICAgPGxpbmUgeDE9XCIyOTBcIiB5MT1cIjEwNlwiIHgyPVwiOTZcIiB5Mj1cIjQ0XCIgc3Ryb2tlPVwiIzAwZjVmZlwiIHN0cm9rZS13aWR0aD1cIjNcIiBzdHJva2UtZGFzaGFycmF5PVwiNiA0XCIvPlxuICAgICAgICA8cG9seWdvbiBwb2ludHM9XCI5MCw0MiAxMDQsMzkgMTAwLDUxXCIgZmlsbD1cIiMwMGY1ZmZcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIxNzBcIiBjeT1cIjg4XCIgcj1cIjExXCIgZmlsbD1cIiNmZmZmZmZcIiBzdHJva2U9XCIjMDBmNWZmXCIgc3Ryb2tlLXdpZHRoPVwiM1wiLz5cbiAgICAgICAgPHRleHQgeD1cIjE1MFwiIHk9XCIxMTZcIiBmaWxsPVwiI2ZmZmZmZlwiIGZvbnQtc2l6ZT1cIjExXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+MCBucyAoRklSU1QpPC90ZXh0PlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMjQ1XCIgY3k9XCI5NlwiIHI9XCIxMFwiIGZpbGw9XCIjMDBkMmZmXCIgc3Ryb2tlPVwiIzAwZjVmZlwiIHN0cm9rZS13aWR0aD1cIjJcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCIyMjhcIiB5PVwiMTIyXCIgZmlsbD1cIiM3ZmZhZmZcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj4rMTgwIG5zPC90ZXh0PlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMzIwXCIgY3k9XCIxMDRcIiByPVwiOVwiIGZpbGw9XCIjMjU2M2ViXCIgc3Ryb2tlPVwiIzYwYTVmYVwiIHN0cm9rZS13aWR0aD1cIjJcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCIyOTZcIiB5PVwiMTI4XCIgZmlsbD1cIiM5YWIzZDRcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj4rMzgwIG5zIChMQVNUKTwvdGV4dD5cbiAgICAgIDwvc3ZnPlxuICAgIGBcbiAgfSxcbiAgZW5lcmd5X2NhbGM6IHtcbiAgICBpZDogJ2VuZXJneV9jYWxjJyxcbiAgICB0YWJMYWJlbDogJ0VuZXJneSBHYXVnZScsXG4gICAgdGFnOiAnVFVUT1JJQUwgMyAvIDMgXHUyMDIyIEVORVJHWSBDQUxDVUxBVE9SJyxcbiAgICB0aXRsZTogJ0VzdGltYXRlIFByaW1hcnkgUHJvdG9uIEVuZXJneScsXG4gICAgYm9keTogJ0NoZWNrIHRoZSBib3R0b20gY29uc29sZSBjbHVlczogbW9yZSB0cmlnZ2VyZWQgc3RhdGlvbnMsIGEgd2lkZXIgY2FzY2FkZSBzcHJlYWQgKGluIGttKSwgYW5kIGEgYnJpZ2h0ZXIgQ2hlcmVua292IGZsYXNoIGFsbCBtZWFuIGEgbW9yZSBlbmVyZ2V0aWMgY29zbWljIHJheSEgVHVuZSB0aGUgRW5lcmd5IFNsaWRlciB0byBtYXRjaCB0aGUgY2x1ZXMsIHdhdGNoIHRoZSBnYXVnZSBzcGlrZSwgYW5kIHByZXNzIFRSQUNFIFNPVVJDRS4nLFxuICAgIGdsb3NzYXJ5VGVybTogJ0VsZWN0cm9uLVZvbHQgKGVWKScsXG4gICAgZ2xvc3NhcnlEZWY6ICdBIHRpbnkgdW5pdCBwaHlzaWNpc3RzIHVzZSBmb3Igc3ViYXRvbWljIGVuZXJneS4gQXQgMTBcdTAwQjJcdTIwNzAgZVYsIG9uZSBtaWNyb3Njb3BpYyBwcm90b24gY2FycmllcyBhcyBtdWNoIGtpbmV0aWMgcHVuY2ggYXMgYSAxMDAga20vaCBwaXRjaGVkIGJhc2ViYWxsIScsXG4gICAgc3ZnRGlhZ3JhbTogYFxuICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwIDQ2MCAxNDBcIiB4bWxucz1cImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI+XG4gICAgICAgIDxyZWN0IHdpZHRoPVwiNDYwXCIgaGVpZ2h0PVwiMTQwXCIgcng9XCI4XCIgZmlsbD1cIiMwNjBlMjFcIi8+XG4gICAgICAgIDxyZWN0IHg9XCIyNlwiIHk9XCI4NFwiIHdpZHRoPVwiNzZcIiBoZWlnaHQ9XCIzMlwiIHJ4PVwiNVwiIGZpbGw9XCIjMDBkOWZmXCIgZmlsbC1vcGFjaXR5PVwiMC4yNVwiIHN0cm9rZT1cIiMwMGQ5ZmZcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCIzNlwiIHk9XCIxMDRcIiBmaWxsPVwiIzdmZmFmZlwiIGZvbnQtc2l6ZT1cIjExXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+MTBcdTAwQjlcdTIwNzggZVY8L3RleHQ+XG4gICAgICAgIDx0ZXh0IHg9XCIyOFwiIHk9XCI3NVwiIGZpbGw9XCIjOWFiM2Q0XCIgZm9udC1zaXplPVwiMTBcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCI+U21hbGwgXHUyMDIyIDRcdTIwMTM2IGhpdHM8L3RleHQ+XG5cbiAgICAgICAgPHJlY3QgeD1cIjEzMlwiIHk9XCI2NFwiIHdpZHRoPVwiOTBcIiBoZWlnaHQ9XCI1MlwiIHJ4PVwiNVwiIGZpbGw9XCIjOGE1Y2ZmXCIgZmlsbC1vcGFjaXR5PVwiMC4yOFwiIHN0cm9rZT1cIiM5YjZiZmZcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCIxNDhcIiB5PVwiOTRcIiBmaWxsPVwiI2U1ZDRmZlwiIGZvbnQtc2l6ZT1cIjExXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+MTBcdTAwQjlcdTIwNzkgZVY8L3RleHQ+XG4gICAgICAgIDx0ZXh0IHg9XCIxMzRcIiB5PVwiNTVcIiBmaWxsPVwiIzlhYjNkNFwiIGZvbnQtc2l6ZT1cIjEwXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiPk1lZGl1bSBcdTIwMjIgN1x1MjAxMzExIGhpdHM8L3RleHQ+XG5cbiAgICAgICAgPHJlY3QgeD1cIjI1NFwiIHk9XCIzNFwiIHdpZHRoPVwiMTc2XCIgaGVpZ2h0PVwiODJcIiByeD1cIjZcIiBmaWxsPVwiI2ZmY2YzM1wiIGZpbGwtb3BhY2l0eT1cIjAuMjJcIiBzdHJva2U9XCIjZmZjZjMzXCIgc3Ryb2tlLXdpZHRoPVwiMlwiLz5cbiAgICAgICAgPHRleHQgeD1cIjI3MFwiIHk9XCI2NlwiIGZpbGw9XCIjZmZjZjMzXCIgZm9udC1zaXplPVwiMTNcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC13ZWlnaHQ9XCI3MDBcIj4zLjIgXHUwMEQ3IDEwXHUwMEIyXHUyMDcwIGVWIChcIk9NR1wiKTwvdGV4dD5cbiAgICAgICAgPHRleHQgeD1cIjI3MFwiIHk9XCI4NlwiIGZpbGw9XCIjZmZmZmZmXCIgZm9udC1zaXplPVwiMTFcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCI+SHVnZSBcdTIwMjIgMTQrIGhpdHMgXHUyMDIyIDk1JSsgRmxhc2g8L3RleHQ+XG4gICAgICAgIDx0ZXh0IHg9XCIyNzBcIiB5PVwiMTA0XCIgZmlsbD1cIiNmZmU1OGZcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj49IDEwMCBrbS9oIEJhc2ViYWxsIFB1bmNoITwvdGV4dD5cbiAgICAgIDwvc3ZnPlxuICAgIGBcbiAgfSxcbiAgbm9pc2VfZmlsdGVyOiB7XG4gICAgaWQ6ICdub2lzZV9maWx0ZXInLFxuICAgIHRhYkxhYmVsOiAnTm9pc2UgRmlsdGVyJyxcbiAgICB0YWc6ICdORVcgU1lTVEVNIFx1MjAyMiBTSElGVCAyJyxcbiAgICB0aXRsZTogJ0ZpbHRlciBPdXQgQmFja2dyb3VuZCBOb2lzZScsXG4gICAgYm9keTogJ1JlYWwgZGVzZXJ0IGRldGVjdG9ycyBwaWNrIHVwIHN0cmF5IHJhbmRvbSBtdW9ucyBhbmQgZGlzdGFudCBkZXNlcnQgbGlnaHRuaW5nISBUaGVzZSBmYWxzZSBoaXRzIGdsb3cgamFnZ2VkIE1BR0VOVEEgd2l0aCB3aWxkIHRpbWluZyAobGlrZSAtNjUwIG5zIG9yICsxMjAwIG5zKSBmYXIgZnJvbSB0aGUgbWFpbiBzaG93ZXIuIFRhcCBvciBjbGljayBlYWNoIG1hZ2VudGEgc3RhdGlvbiB0byBmaWx0ZXIgaXQgb3V0IGJlZm9yZSB0cmFjaW5nLicsXG4gICAgZ2xvc3NhcnlUZXJtOiAnU2lnbmFsLXRvLU5vaXNlIEZpbHRlcmluZycsXG4gICAgZ2xvc3NhcnlEZWY6ICdTZXBhcmF0aW5nIHJlYWwgY29zbWljLXJheSBzaG93ZXIgZGF0YSAoY29oZXJlbnQgdGltaW5nIGFjcm9zcyBuZWlnaGJvcnMpIGZyb20gcmFuZG9tIGJhY2tncm91bmQgc3RhdGljIHNvIHlvdXIgdHJhamVjdG9yeSBzdGF5cyBhY2N1cmF0ZS4nLFxuICAgIHN2Z0RpYWdyYW06IGBcbiAgICAgIDxzdmcgdmlld0JveD1cIjAgMCA0NjAgMTQwXCIgeG1sbnM9XCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiPlxuICAgICAgICA8cmVjdCB3aWR0aD1cIjQ2MFwiIGhlaWdodD1cIjE0MFwiIHJ4PVwiOFwiIGZpbGw9XCIjMDYwZTIxXCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMTMwXCIgY3k9XCI3MFwiIHI9XCI0MlwiIGZpbGw9XCIjMDBmNWZmXCIgZmlsbC1vcGFjaXR5PVwiMC4xXCIgc3Ryb2tlPVwiIzAwZjVmZlwiIHN0cm9rZS1kYXNoYXJyYXk9XCI0IDRcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIxMTVcIiBjeT1cIjYyXCIgcj1cIjhcIiBmaWxsPVwiIzAwZjVmZlwiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjE0MlwiIGN5PVwiNzhcIiByPVwiOFwiIGZpbGw9XCIjMDBkMmZmXCIvPlxuICAgICAgICA8dGV4dCB4PVwiNzhcIiB5PVwiMTI2XCIgZmlsbD1cIiM3ZmZhZmZcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXdlaWdodD1cIjcwMFwiPkNvaGVyZW50IFNob3dlciAoS0VFUCk8L3RleHQ+XG4gICAgICAgIDxjaXJjbGUgY3g9XCIzMzVcIiBjeT1cIjY2XCIgcj1cIjE0XCIgZmlsbD1cIiNmZjRmZDhcIiBmaWxsLW9wYWNpdHk9XCIwLjI4XCIgc3Ryb2tlPVwiI2ZmNGZkOFwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgPGxpbmUgeDE9XCIzMjVcIiB5MT1cIjU2XCIgeDI9XCIzNDVcIiB5Mj1cIjc2XCIgc3Ryb2tlPVwiI2ZmZmZmZlwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgPGxpbmUgeDE9XCIzNDVcIiB5MT1cIjU2XCIgeDI9XCIzMjVcIiB5Mj1cIjc2XCIgc3Ryb2tlPVwiI2ZmZmZmZlwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgPHRleHQgeD1cIjI3MlwiIHk9XCIxMDRcIiBmaWxsPVwiI2ZmOGFlNlwiIGZvbnQtc2l6ZT1cIjExXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+U3RyYXkgTm9pc2UgKC03MjAgbnMpPC90ZXh0PlxuICAgICAgICA8dGV4dCB4PVwiMjgyXCIgeT1cIjEyMlwiIGZpbGw9XCIjZmZmZmZmXCIgZm9udC1zaXplPVwiMTFcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCI+VGFwIHRvIFB1cmdlITwvdGV4dD5cbiAgICAgIDwvc3ZnPlxuICAgIGBcbiAgfSxcbiAgc2Vuc29yX2RyaWZ0OiB7XG4gICAgaWQ6ICdzZW5zb3JfZHJpZnQnLFxuICAgIHRhYkxhYmVsOiAnQ2xvY2sgU3luYycsXG4gICAgdGFnOiAnTkVXIFNZU1RFTSBcdTIwMjIgU0hJRlQgMycsXG4gICAgdGl0bGU6ICdDYWxpYnJhdGUgRHJpZnRpbmcgU2Vuc29yIENsb2NrcycsXG4gICAgYm9keTogJ0NvbGQgZGVzZXJ0IG5pZ2h0cyBtYWtlIGF0b21pYyB0aW1pbmcgZWxlY3Ryb25pY3MgZHJpZnQgb3V0IG9mIHN5bmMhIFN0YXRpb25zIGZsYXNoaW5nIEFNQkVSIHdpdGggYSBEUklGVCB3YXJuaW5nIGFyZSByZXBvcnRpbmcgd3JvbmcgbmFub3NlY29uZCB0aW1lcy4gVGFwIG9yIGNsaWNrIGV2ZXJ5IGFtYmVyIHN0YXRpb24gdG8gcmUtemVybyBpdHMgY2xvY2sgYmVmb3JlIGFpbWluZyB5b3VyIGFycml2YWwgdmVjdG9yLicsXG4gICAgZ2xvc3NhcnlUZXJtOiAnU2Vuc29yIENhbGlicmF0aW9uJyxcbiAgICBnbG9zc2FyeURlZjogJ1JlLXplcm9pbmcgYW4gaW5zdHJ1bWVudCBhZ2FpbnN0IGEgR1BTIGF0b21pYyBjbG9jayByZWZlcmVuY2Ugc28gZXZlcnkgc3RhdGlvbiBhY3Jvc3MgdGhlIGtpbG9tZXRlci13aWRlIGdyaWQgc2hhcmVzIHRoZSBleGFjdCBzYW1lIG5hbm9zZWNvbmQgdGltZS4nLFxuICAgIHN2Z0RpYWdyYW06IGBcbiAgICAgIDxzdmcgdmlld0JveD1cIjAgMCA0NjAgMTQwXCIgeG1sbnM9XCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiPlxuICAgICAgICA8cmVjdCB3aWR0aD1cIjQ2MFwiIGhlaWdodD1cIjE0MFwiIHJ4PVwiOFwiIGZpbGw9XCIjMDYwZTIxXCIvPlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMTIwXCIgY3k9XCI2OFwiIHI9XCIyMlwiIGZpbGw9XCIjZmZiMDJlXCIgZmlsbC1vcGFjaXR5PVwiMC4yMlwiIHN0cm9rZT1cIiNmZmIwMmVcIiBzdHJva2Utd2lkdGg9XCIzXCIvPlxuICAgICAgICA8dGV4dCB4PVwiMTAzXCIgeT1cIjcyXCIgZmlsbD1cIiNmZmQxN2FcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXdlaWdodD1cIjcwMFwiPkRSSUZUPC90ZXh0PlxuICAgICAgICA8dGV4dCB4PVwiNzJcIiB5PVwiMTE0XCIgZmlsbD1cIiNmZmIwMmVcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj5DbG9jayBvZmYgYnkgXHUwMEIxNDAwIG5zPC90ZXh0PlxuICAgICAgICA8bGluZSB4MT1cIjE3NVwiIHkxPVwiNjhcIiB4Mj1cIjI3NVwiIHkyPVwiNjhcIiBzdHJva2U9XCIjMDBmNWZmXCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgc3Ryb2tlLWRhc2hhcnJheT1cIjUgNFwiLz5cbiAgICAgICAgPHBvbHlnb24gcG9pbnRzPVwiMjgyLDY4IDI3MCw2MiAyNzAsNzRcIiBmaWxsPVwiIzAwZjVmZlwiLz5cbiAgICAgICAgPHRleHQgeD1cIjE4OFwiIHk9XCI1NlwiIGZpbGw9XCIjN2ZmYWZmXCIgZm9udC1zaXplPVwiMTFcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC13ZWlnaHQ9XCI3MDBcIj5UQVAgVE8gUkUtWkVSTzwvdGV4dD5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjMzNVwiIGN5PVwiNjhcIiByPVwiMjJcIiBmaWxsPVwiIzAwZjVmZlwiIGZpbGwtb3BhY2l0eT1cIjAuMjJcIiBzdHJva2U9XCIjM2RmZjllXCIgc3Ryb2tlLXdpZHRoPVwiM1wiLz5cbiAgICAgICAgPHRleHQgeD1cIjMxN1wiIHk9XCI3MlwiIGZpbGw9XCIjM2RmZjllXCIgZm9udC1zaXplPVwiMTFcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC13ZWlnaHQ9XCI3MDBcIj4wLjAgbnM8L3RleHQ+XG4gICAgICAgIDx0ZXh0IHg9XCIyOTJcIiB5PVwiMTE0XCIgZmlsbD1cIiMzZGZmOWVcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIj5TeW5jZWQgdG8gR1BTITwvdGV4dD5cbiAgICAgIDwvc3ZnPlxuICAgIGBcbiAgfSxcbiAgb21nX3BhcnRpY2xlOiB7XG4gICAgaWQ6ICdvbWdfcGFydGljbGUnLFxuICAgIHRhYkxhYmVsOiAnT01HIFBhcnRpY2xlJyxcbiAgICB0YWc6ICdFWFRSRU1FIEFMRVJUIFx1MjAyMiBTSElGVCA1JyxcbiAgICB0aXRsZTogJ1RoZSBcIk9oLU15LUdvZFwiIFBhcnRpY2xlIScsXG4gICAgYm9keTogJ0luIDE5OTEsIGEgZGVzZXJ0IG9ic2VydmF0b3J5IGluIFV0YWggZGV0ZWN0ZWQgYSBzaW5nbGUgc3ViYXRvbWljIHByb3RvbiBtb3ZpbmcgYXQgOTkuOTk5OTk5OTk5OTk5OTk5OTk5OTk5NSUgdGhlIHNwZWVkIG9mIGxpZ2h0XHUyMDE0Y2FycnlpbmcgNDAgbWlsbGlvbiB0aW1lcyBtb3JlIGVuZXJneSB0aGFuIHRoZSBMYXJnZSBIYWRyb24gQ29sbGlkZXIhIFdhdGNoIGZvciBhbiBlbm9ybW91cyBjYXNjYWRlIHNwYW5uaW5nIHRoZSBlbnRpcmUgYXJyYXkuJyxcbiAgICBnbG9zc2FyeVRlcm06ICczLjIgXHUwMEQ3IDEwXHUwMEIyXHUyMDcwIGVWJyxcbiAgICBnbG9zc2FyeURlZjogJ0VxdWFsIHRvIH41MSBKb3VsZXMgcGFja2VkIGludG8gT05FIHByb3Rvblx1MjAxNHRoZSBraW5ldGljIGVuZXJneSBvZiBhIDEwMCBrbS9oIGJhc2ViYWxsISBPbmx5IHRoZSB1bml2ZXJzZVx1MjAxOXMgbW9zdCBleHRyZW1lIGFjdGl2ZSBnYWxheHkgamV0cyBjYW4gbGF1bmNoIHBhcnRpY2xlcyB0aGlzIGZhc3QuJyxcbiAgICBzdmdEaWFncmFtOiBgXG4gICAgICA8c3ZnIHZpZXdCb3g9XCIwIDAgNDYwIDE0MFwiIHhtbG5zPVwiaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmdcIj5cbiAgICAgICAgPHJlY3Qgd2lkdGg9XCI0NjBcIiBoZWlnaHQ9XCIxNDBcIiByeD1cIjhcIiBmaWxsPVwiIzA2MGUyMVwiLz5cbiAgICAgICAgPGNpcmNsZSBjeD1cIjk1XCIgY3k9XCI3MFwiIHI9XCIyNlwiIGZpbGw9XCIjZmZjZjMzXCIgZmlsbC1vcGFjaXR5PVwiMC4yXCIgc3Ryb2tlPVwiI2ZmY2YzM1wiIHN0cm9rZS13aWR0aD1cIjJcIi8+XG4gICAgICAgIDxjaXJjbGUgY3g9XCI5NVwiIGN5PVwiNzBcIiByPVwiNlwiIGZpbGw9XCIjZmZmZmZmXCIvPlxuICAgICAgICA8dGV4dCB4PVwiNThcIiB5PVwiMTE4XCIgZmlsbD1cIiNmZmU1OGZcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXdlaWdodD1cIjcwMFwiPjEgU2luZ2xlIFByb3RvbjwvdGV4dD5cbiAgICAgICAgPHRleHQgeD1cIjIxNVwiIHk9XCI3NlwiIGZpbGw9XCIjMDBmNWZmXCIgZm9udC1zaXplPVwiMjJcIiBmb250LWZhbWlseT1cIkNoYWtyYVBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC13ZWlnaHQ9XCI3MDBcIj49PC90ZXh0PlxuICAgICAgICA8Y2lyY2xlIGN4PVwiMzUwXCIgY3k9XCI3MFwiIHI9XCIyNFwiIGZpbGw9XCIjZWVmN2ZmXCIgc3Ryb2tlPVwiI2ZmNGZkOFwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgPHBhdGggZD1cIk0zMzYgNTYgUTM0OCA3MCAzMzYgODQgTTM2NCA1NiBRMzUyIDcwIDM2NCA4NFwiIHN0cm9rZT1cIiNmZjRmZDhcIiBzdHJva2Utd2lkdGg9XCIyXCIgZmlsbD1cIm5vbmVcIi8+XG4gICAgICAgIDx0ZXh0IHg9XCIyODVcIiB5PVwiMTE4XCIgZmlsbD1cIiNmZmZmZmZcIiBmb250LXNpemU9XCIxMVwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWZcIiBmb250LXdlaWdodD1cIjcwMFwiPjEwMCBrbS9oIEJhc2ViYWxsIFB1bmNoITwvdGV4dD5cbiAgICAgIDwvc3ZnPlxuICAgIGBcbiAgfVxufTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgZm9ybWF0RW5lcmd5U2NpLFxuICBnZXRFbmVyZ3lBbmFsb2d5LFxuICBnZXRQaHlzaWNpc3RSYW5rLFxuICBTSElGVFNcbn0gZnJvbSAnLi4vZGF0YS9waHlzaWNzRGF0YSc7XG5pbXBvcnQgeyBDT05DRVBUUywgVFVUT1JJQUxfU0VRVUVOQ0UgfSBmcm9tICcuLi9kYXRhL2NvbmNlcHRzJztcbmltcG9ydCB0eXBlIHsgQ29uY2VwdElkLCBFdmVudFJlcG9ydCwgU2F2ZVByb2ZpbGUsIFNob3dlckV2ZW50IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZEV2ZW50cyB7XG4gIHN0YXJ0UmVxdWVzdGVkOiAodHV0b3JpYWxFbmFibGVkOiBib29sZWFuKSA9PiB2b2lkO1xuICBlbmVyZ3lDaGFuZ2VkOiAoZW5lcmd5TG9nOiBudW1iZXIpID0+IHZvaWQ7XG4gIHRyYWNlUmVxdWVzdGVkOiAoKSA9PiB2b2lkO1xuICByZXBsYXlGbGFzaFJlcXVlc3RlZDogKCkgPT4gdm9pZDtcbiAgbmV4dEV2ZW50UmVxdWVzdGVkOiAoKSA9PiB2b2lkO1xuICBuZXh0U2hpZnRSZXF1ZXN0ZWQ6ICgpID0+IHZvaWQ7XG4gIHJlc3RhcnRSZXF1ZXN0ZWQ6ICgpID0+IHZvaWQ7XG4gIG11dGVUb2dnbGVkOiAoKSA9PiB2b2lkO1xuICBtb2RhbFN0YXRlQ2hhbmdlZDogKG9wZW46IGJvb2xlYW4pID0+IHZvaWQ7XG4gIHVpQ2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIGV4dGVuZHMgRXZlbnRFbWl0dGVyPEh1ZEV2ZW50cz4ge1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVG9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCb3R0b206IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVkdU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZXN1bHRNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeU1vZGFsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGtUdXRvcmlhbDogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUJlc3RTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0VHJhY2VkOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZFNoaWZ0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRFdmVudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFN0cmVhazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb2JqZWN0aXZlQmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HdWlkZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjbHVlSGl0czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2x1ZVNwcmVhZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2x1ZUNoZXJlbmtvdjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2x1ZU5vaXNlQm94OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbHVlTm9pc2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsdWVEcmlmdEJveDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2x1ZURyaWZ0OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGVuZXJneVNsaWRlcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbmVyZ3lSZWFkb3V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmVyZ3lBbmFsb2d5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmVyZ3lHYXVnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2F1Z2VTZWdzOiBIVE1MRWxlbWVudFtdID0gW107XG4gIHByaXZhdGUgYnRuRW5lcmd5TWludXM6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkVuZXJneVBsdXM6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYWltU3RhdHVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UcmFjZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlZHVUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVkdVRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlZHVHdWlkZVRhYnM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVkdURpYWdyYW06IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVkdUJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVkdUdsb3NzYXJ5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlZHVTdGVwSW5kaWNhdG9yOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5FZHVTa2lwOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5FZHVOZXh0OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlc3VsdFRhZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzdWx0VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc0RpcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzRW5lcmd5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZXNQb2ludHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdERldGFpbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzdWx0RmFjdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzdWx0TmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5VGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTdWJ0aXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeUxvZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVJhbms6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN1bW1hcnlOZXh0OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNvbmNlcHRRdWV1ZTogQ29uY2VwdElkW10gPSBbXTtcbiAgcHJpdmF0ZSBjdXJyZW50Q29uY2VwdEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBndWlkZU1vZGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0ZpbmFsU3VtbWFyeSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPVxuICAgICAgdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIEJvb2xlYW4od2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzKTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5lbCgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuaHVkVG9wID0gdGhpcy5lbCgnaHVkLXRvcCcpO1xuICAgIHRoaXMuaHVkQm90dG9tID0gdGhpcy5lbCgnaHVkLWJvdHRvbScpO1xuICAgIHRoaXMuZWR1TW9kYWwgPSB0aGlzLmVsKCdlZHUtbW9kYWwnKTtcbiAgICB0aGlzLnJlc3VsdE1vZGFsID0gdGhpcy5lbCgncmVzdWx0LW1vZGFsJyk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwgPSB0aGlzLmVsKCdzdW1tYXJ5LW1vZGFsJyk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0ID0gdGhpcy5lbCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5jaGtUdXRvcmlhbCA9IHRoaXMuZWwoJ2Noay10dXRvcmlhbCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy50aXRsZUJlc3RTY29yZSA9IHRoaXMuZWwoJ3RpdGxlLWJlc3Qtc2NvcmUnKTtcbiAgICB0aGlzLnRpdGxlQmVzdFRyYWNlZCA9IHRoaXMuZWwoJ3RpdGxlLWJlc3QtdHJhY2VkJyk7XG5cbiAgICB0aGlzLmh1ZFNoaWZ0ID0gdGhpcy5lbCgnaHVkLXNoaWZ0Jyk7XG4gICAgdGhpcy5odWRFdmVudCA9IHRoaXMuZWwoJ2h1ZC1ldmVudCcpO1xuICAgIHRoaXMuaHVkU2NvcmUgPSB0aGlzLmVsKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLmh1ZFN0cmVhayA9IHRoaXMuZWwoJ2h1ZC1zdHJlYWsnKTtcbiAgICB0aGlzLm9iamVjdGl2ZUJhbm5lciA9IHRoaXMuZWwoJ29iamVjdGl2ZS1iYW5uZXInKTtcbiAgICB0aGlzLmJ0bkd1aWRlID0gdGhpcy5lbCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5NdXRlID0gdGhpcy5lbCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuY2x1ZUhpdHMgPSB0aGlzLmVsKCdjbHVlLWhpdHMnKTtcbiAgICB0aGlzLmNsdWVTcHJlYWQgPSB0aGlzLmVsKCdjbHVlLXNwcmVhZCcpO1xuICAgIHRoaXMuY2x1ZUNoZXJlbmtvdiA9IHRoaXMuZWwoJ2NsdWUtY2hlcmVua292Jyk7XG4gICAgdGhpcy5jbHVlTm9pc2VCb3ggPSB0aGlzLmVsKCdjbHVlLW5vaXNlLWJveCcpO1xuICAgIHRoaXMuY2x1ZU5vaXNlID0gdGhpcy5lbCgnY2x1ZS1ub2lzZScpO1xuICAgIHRoaXMuY2x1ZURyaWZ0Qm94ID0gdGhpcy5lbCgnY2x1ZS1kcmlmdC1ib3gnKTtcbiAgICB0aGlzLmNsdWVEcmlmdCA9IHRoaXMuZWwoJ2NsdWUtZHJpZnQnKTtcblxuICAgIHRoaXMuZW5lcmd5U2xpZGVyID0gdGhpcy5lbCgnZW5lcmd5LXNsaWRlcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5lbmVyZ3lSZWFkb3V0ID0gdGhpcy5lbCgnZW5lcmd5LXJlYWRvdXQnKTtcbiAgICB0aGlzLmVuZXJneUFuYWxvZ3kgPSB0aGlzLmVsKCdlbmVyZ3ktYW5hbG9neScpO1xuICAgIHRoaXMuZW5lcmd5R2F1Z2UgPSB0aGlzLmVsKCdlbmVyZ3ktZ2F1Z2UnKTtcbiAgICB0aGlzLmJ0bkVuZXJneU1pbnVzID0gdGhpcy5lbCgnYnRuLWVuZXJneS1taW51cycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuRW5lcmd5UGx1cyA9IHRoaXMuZWwoJ2J0bi1lbmVyZ3ktcGx1cycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5haW1TdGF0dXMgPSB0aGlzLmVsKCdhaW0tc3RhdHVzJyk7XG4gICAgdGhpcy5idG5UcmFjZSA9IHRoaXMuZWwoJ2J0bi10cmFjZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5lZHVUYWcgPSB0aGlzLmVsKCdlZHUtdGFnJyk7XG4gICAgdGhpcy5lZHVUaXRsZSA9IHRoaXMuZWwoJ2VkdS10aXRsZScpO1xuICAgIHRoaXMuZWR1R3VpZGVUYWJzID0gdGhpcy5lbCgnZWR1LWd1aWRlLXRhYnMnKTtcbiAgICB0aGlzLmVkdURpYWdyYW0gPSB0aGlzLmVsKCdlZHUtZGlhZ3JhbScpO1xuICAgIHRoaXMuZWR1Qm9keSA9IHRoaXMuZWwoJ2VkdS1ib2R5Jyk7XG4gICAgdGhpcy5lZHVHbG9zc2FyeSA9IHRoaXMuZWwoJ2VkdS1nbG9zc2FyeScpO1xuICAgIHRoaXMuZWR1U3RlcEluZGljYXRvciA9IHRoaXMuZWwoJ2VkdS1zdGVwLWluZGljYXRvcicpO1xuICAgIHRoaXMuYnRuRWR1U2tpcCA9IHRoaXMuZWwoJ2J0bi1lZHUtc2tpcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuRWR1TmV4dCA9IHRoaXMuZWwoJ2J0bi1lZHUtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5yZXN1bHRUYWcgPSB0aGlzLmVsKCdyZXN1bHQtdGFnJyk7XG4gICAgdGhpcy5yZXN1bHRUaXRsZSA9IHRoaXMuZWwoJ3Jlc3VsdC10aXRsZScpO1xuICAgIHRoaXMucmVzRGlyID0gdGhpcy5lbCgncmVzLWRpcicpO1xuICAgIHRoaXMucmVzRW5lcmd5ID0gdGhpcy5lbCgncmVzLWVuZXJneScpO1xuICAgIHRoaXMucmVzUG9pbnRzID0gdGhpcy5lbCgncmVzLXBvaW50cycpO1xuICAgIHRoaXMucmVzdWx0RGV0YWlsID0gdGhpcy5lbCgncmVzdWx0LWRldGFpbCcpO1xuICAgIHRoaXMucmVzdWx0RmFjdCA9IHRoaXMuZWwoJ3Jlc3VsdC1mYWN0Jyk7XG4gICAgdGhpcy5idG5SZXN1bHROZXh0ID0gdGhpcy5lbCgnYnRuLXJlc3VsdC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnN1bW1hcnlUYWcgPSB0aGlzLmVsKCdzdW1tYXJ5LXRhZycpO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlID0gdGhpcy5lbCgnc3VtbWFyeS10aXRsZScpO1xuICAgIHRoaXMuc3VtbWFyeVN1YnRpdGxlID0gdGhpcy5lbCgnc3VtbWFyeS1zdWJ0aXRsZScpO1xuICAgIHRoaXMuc3VtbWFyeUxvZyA9IHRoaXMuZWwoJ3N1bW1hcnktbG9nJyk7XG4gICAgdGhpcy5zdW1tYXJ5UmFuayA9IHRoaXMuZWwoJ3N1bW1hcnktcmFuaycpO1xuICAgIHRoaXMuYnRuU3VtbWFyeU5leHQgPSB0aGlzLmVsKCdidG4tc3VtbWFyeS1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmJ1aWxkRW5lcmd5R2F1Z2UoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZUVuZXJneURpc3BsYXkoMTkuMCk7XG4gIH1cblxuICBwcml2YXRlIGVsKGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgZm91bmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFmb3VuZCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBmb3VuZDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRFbmVyZ3lHYXVnZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVuZXJneUdhdWdlLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuZ2F1Z2VTZWdzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBzZWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHNlZy5jbGFzc05hbWUgPSAnZ2F1Z2Utc2VnJztcbiAgICAgIHRoaXMuZW5lcmd5R2F1Z2UuYXBwZW5kQ2hpbGQoc2VnKTtcbiAgICAgIHRoaXMuZ2F1Z2VTZWdzLnB1c2goc2VnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy5lbWl0KCdzdGFydFJlcXVlc3RlZCcsIHRoaXMuY2hrVHV0b3JpYWwuY2hlY2tlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVuZXJneVNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IHBhcnNlRmxvYXQodGhpcy5lbmVyZ3lTbGlkZXIudmFsdWUpO1xuICAgICAgdGhpcy51cGRhdGVFbmVyZ3lEaXNwbGF5KHZhbCk7XG4gICAgICB0aGlzLmVtaXQoJ2VuZXJneUNoYW5nZWQnLCB2YWwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5FbmVyZ3lNaW51cy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgxOC4wLCBNYXRoLnJvdW5kKChwYXJzZUZsb2F0KHRoaXMuZW5lcmd5U2xpZGVyLnZhbHVlKSAtIDAuMSkgKiAxMCkgLyAxMCk7XG4gICAgICB0aGlzLnNldEVuZXJneVZhbHVlKG5leHQsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5FbmVyZ3lQbHVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWluKDIwLjUsIE1hdGgucm91bmQoKHBhcnNlRmxvYXQodGhpcy5lbmVyZ3lTbGlkZXIudmFsdWUpICsgMC4xKSAqIDEwKSAvIDEwKTtcbiAgICAgIHRoaXMuc2V0RW5lcmd5VmFsdWUobmV4dCwgdHJ1ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blRyYWNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd0cmFjZVJlcXVlc3RlZCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCdtdXRlVG9nZ2xlZCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy5vcGVuRmllbGRHdWlkZSgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgYnRuUmVwbGF5Rmxhc2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheS1mbGFzaCcpO1xuICAgIGJ0blJlcGxheUZsYXNoPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgncmVwbGF5Rmxhc2hSZXF1ZXN0ZWQnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRWR1TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgaWYgKHRoaXMuZ3VpZGVNb2RlKSB7XG4gICAgICAgIHRoaXMuY2xvc2VFZHVNb2RhbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5jdXJyZW50Q29uY2VwdEluZGV4IDwgdGhpcy5jb25jZXB0UXVldWUubGVuZ3RoIC0gMSkge1xuICAgICAgICB0aGlzLmN1cnJlbnRDb25jZXB0SW5kZXgrKztcbiAgICAgICAgdGhpcy5yZW5kZXJDdXJyZW50Q29uY2VwdCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jbG9zZUVkdU1vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkVkdVNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VFZHVNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN1bHROZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbWl0KCdtb2RhbFN0YXRlQ2hhbmdlZCcsIGZhbHNlKTtcbiAgICAgIHRoaXMuZW1pdCgnbmV4dEV2ZW50UmVxdWVzdGVkJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN1bW1hcnlOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZW1pdCgnbW9kYWxTdGF0ZUNoYW5nZWQnLCBmYWxzZSk7XG4gICAgICBpZiAodGhpcy5pc0ZpbmFsU3VtbWFyeSkge1xuICAgICAgICB0aGlzLmVtaXQoJ3Jlc3RhcnRSZXF1ZXN0ZWQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZW1pdCgnbmV4dFNoaWZ0UmVxdWVzdGVkJyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UHJvZmlsZVN0YXRzKHByb2ZpbGU6IFNhdmVQcm9maWxlKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZUJlc3RTY29yZS50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke3Byb2ZpbGUuaGlnaFNjb3JlfWA7XG4gICAgdGhpcy50aXRsZUJlc3RUcmFjZWQudGV4dENvbnRlbnQgPSBgU291cmNlcyBUcmFjZWQ6ICR7cHJvZmlsZS50b3RhbFNvdXJjZXNUcmFjZWR9YDtcbiAgICB0aGlzLmNoa1R1dG9yaWFsLmNoZWNrZWQgPSAhcHJvZmlsZS50dXRvcmlhbFNlZW47XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZUljb24obXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWR1TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZXBsYXlIdWQoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlSHVkTWV0cmljcyhcbiAgICBzaGlmdE51bTogbnVtYmVyLFxuICAgIGV2ZW50SW5TaGlmdDogbnVtYmVyLFxuICAgIGV2ZW50c0luU2hpZnQ6IG51bWJlcixcbiAgICBzY29yZTogbnVtYmVyLFxuICAgIHN0cmVhazogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMuaHVkU2hpZnQudGV4dENvbnRlbnQgPSBgJHtzaGlmdE51bX0gLyAke1NISUZUUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZEV2ZW50LnRleHRDb250ZW50ID0gYCR7ZXZlbnRJblNoaWZ0fSAvICR7ZXZlbnRzSW5TaGlmdH1gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc2NvcmUpO1xuICAgIHRoaXMuaHVkU3RyZWFrLnRleHRDb250ZW50ID0gc3RyZWFrID4gMCA/IGAke3N0cmVha31cdTAwRDdgIDogJzAnO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUV2ZW50Q2x1ZXMoXG4gICAgZXY6IFNob3dlckV2ZW50LFxuICAgIHJlbWFpbmluZ05vaXNlOiBudW1iZXIsXG4gICAgcmVtYWluaW5nRHJpZnQ6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLmNsdWVIaXRzLnRleHRDb250ZW50ID0gYCR7ZXYuc2lnbmFsU3RhdGlvbkNvdW50fWA7XG4gICAgdGhpcy5jbHVlU3ByZWFkLnRleHRDb250ZW50ID0gYCR7ZXYuY2FzY2FkZVNwcmVhZEttLnRvRml4ZWQoMSl9IGttYDtcbiAgICB0aGlzLmNsdWVDaGVyZW5rb3YudGV4dENvbnRlbnQgPSBgJHtldi5jaGVyZW5rb3ZJbnRlbnNpdHlQY3R9JWA7XG5cbiAgICBpZiAoZXYubm9pc2VDb3VudCA+IDApIHtcbiAgICAgIHRoaXMuY2x1ZU5vaXNlQm94LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jbHVlTm9pc2UudGV4dENvbnRlbnQgPSByZW1haW5pbmdOb2lzZSA+IDAgPyBgJHtyZW1haW5pbmdOb2lzZX0gbGVmdGAgOiAnQ2xlYW4nO1xuICAgICAgdGhpcy5jbHVlTm9pc2VCb3guY2xhc3NMaXN0LnRvZ2dsZSgnYWxlcnQtbm9pc2UnLCByZW1haW5pbmdOb2lzZSA+IDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNsdWVOb2lzZUJveC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICBpZiAoZXYuZHJpZnRDb3VudCA+IDApIHtcbiAgICAgIHRoaXMuY2x1ZURyaWZ0Qm94LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jbHVlRHJpZnQudGV4dENvbnRlbnQgPSByZW1haW5pbmdEcmlmdCA+IDAgPyBgJHtyZW1haW5pbmdEcmlmdH0gZHJpZnRgIDogJ1N5bmNlZCc7XG4gICAgICB0aGlzLmNsdWVEcmlmdEJveC5jbGFzc0xpc3QudG9nZ2xlKCdhbGVydC1kcmlmdCcsIHJlbWFpbmluZ0RyaWZ0ID4gMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2x1ZURyaWZ0Qm94LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIER5bmFtaWMgaGVscGZ1bCBvYmplY3RpdmUgcHJvbXB0XG4gICAgY29uc3QgdGFwVmVyYiA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RhcCcgOiAnQ2xpY2snO1xuICAgIGlmIChyZW1haW5pbmdOb2lzZSA+IDApIHtcbiAgICAgIHRoaXMub2JqZWN0aXZlQmFubmVyLnRleHRDb250ZW50ID0gYFN0ZXAgMTogJHt0YXBWZXJifSAke3JlbWFpbmluZ05vaXNlfSBtYWdlbnRhIE5PSVNFIHN0YXRpb24ke3JlbWFpbmluZ05vaXNlID4gMSA/ICdzJyA6ICcnfSB0byBwdXJnZSBzdHJheSBzdGF0aWMuYDtcbiAgICB9IGVsc2UgaWYgKHJlbWFpbmluZ0RyaWZ0ID4gMCkge1xuICAgICAgdGhpcy5vYmplY3RpdmVCYW5uZXIudGV4dENvbnRlbnQgPSBgU3RlcCAxOiAke3RhcFZlcmJ9ICR7cmVtYWluaW5nRHJpZnR9IGFtYmVyIERSSUZUIHN0YXRpb24ke3JlbWFpbmluZ0RyaWZ0ID4gMSA/ICdzJyA6ICcnfSB0byByZS16ZXJvIGF0b21pYyBjbG9ja3MuYDtcbiAgICB9IGVsc2UgaWYgKGV2LmlzT21nRXZlbnQpIHtcbiAgICAgIHRoaXMub2JqZWN0aXZlQmFubmVyLnRleHRDb250ZW50ID0gYEVYVFJFTUUgXCJPSC1NWS1HT0RcIiBTSE9XRVIhIEFpbSBiYWNrIHRvIHRoZSBnYWxheHkgamV0ICYgc3Bpa2UgdGhlIEVuZXJneSBHYXVnZSFgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm9iamVjdGl2ZUJhbm5lci50ZXh0Q29udGVudCA9IGAke3RoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ0RyYWcgb24gYXJyYXkgb3IgdGFwJyA6ICdEcmFnIGFycmF5IG9yIGNsaWNrJ30gYSBHYWxheHkgSmV0IHRvIGFpbSBmcm9tIDAgbnMsIHRoZW4gdHVuZSBFbmVyZ3kgJiBUcmFjZS5gO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVBaW1TdGF0dXMoc291cmNlTmFtZTogc3RyaW5nIHwgbnVsbCwgYW5nbGVEZWc6IG51bWJlciB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoc291cmNlTmFtZSAmJiBhbmdsZURlZyAhPT0gbnVsbCkge1xuICAgICAgdGhpcy5haW1TdGF0dXMudGV4dENvbnRlbnQgPSBgQUlNOiAke3NvdXJjZU5hbWUudG9VcHBlckNhc2UoKX1gO1xuICAgICAgdGhpcy5idG5UcmFjZS5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFpbVN0YXR1cy50ZXh0Q29udGVudCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgID8gJ0FJTTogRFJBRyBBUlJBWSBPUiBUQVAgR0FMQVhZJ1xuICAgICAgICA6ICdBSU06IERSQUcgQVJSQVkgT1IgQ0xJQ0sgR0FMQVhZJztcbiAgICAgIHRoaXMuYnRuVHJhY2UuZGlzYWJsZWQgPSB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRFbmVyZ3lWYWx1ZSh2YWw6IG51bWJlciwgZW1pdEV2ZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMTguMCwgTWF0aC5taW4oMjAuNSwgTWF0aC5yb3VuZCh2YWwgKiAxMCkgLyAxMCkpO1xuICAgIHRoaXMuZW5lcmd5U2xpZGVyLnZhbHVlID0gY2xhbXBlZC50b0ZpeGVkKDEpO1xuICAgIHRoaXMudXBkYXRlRW5lcmd5RGlzcGxheShjbGFtcGVkKTtcbiAgICBpZiAoZW1pdEV2ZW50KSB7XG4gICAgICB0aGlzLmVtaXQoJ2VuZXJneUNoYW5nZWQnLCBjbGFtcGVkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUVuZXJneURpc3BsYXkobG9nVmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVuZXJneVJlYWRvdXQudGV4dENvbnRlbnQgPSBmb3JtYXRFbmVyZ3lTY2kobG9nVmFsKTtcbiAgICB0aGlzLmVuZXJneUFuYWxvZ3kudGV4dENvbnRlbnQgPSBnZXRFbmVyZ3lBbmFsb2d5KGxvZ1ZhbCk7XG4gICAgY29uc3Qgbm9ybSA9IChsb2dWYWwgLSAxOC4wKSAvIDIuNTtcbiAgICBjb25zdCBsaXRDb3VudCA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQobm9ybSAqIHRoaXMuZ2F1Z2VTZWdzLmxlbmd0aCkpO1xuICAgIHRoaXMuZ2F1Z2VTZWdzLmZvckVhY2goKHNlZywgaSkgPT4ge1xuICAgICAgc2VnLmNsYXNzTmFtZSA9ICdnYXVnZS1zZWcnO1xuICAgICAgaWYgKGkgPCBsaXRDb3VudCkge1xuICAgICAgICBpZiAoaSA+PSAxMykgc2VnLmNsYXNzTGlzdC5hZGQoJ2xpdC1vbWcnKTtcbiAgICAgICAgZWxzZSBpZiAoaSA+PSA5KSBzZWcuY2xhc3NMaXN0LmFkZCgnbGl0LWhpZ2gnKTtcbiAgICAgICAgZWxzZSBpZiAoaSA+PSA1KSBzZWcuY2xhc3NMaXN0LmFkZCgnbGl0LW1pZCcpO1xuICAgICAgICBlbHNlIHNlZy5jbGFzc0xpc3QuYWRkKCdsaXQtbG93Jyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1R1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuZ3VpZGVNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5jb25jZXB0UXVldWUgPSBbLi4uVFVUT1JJQUxfU0VRVUVOQ0VdO1xuICAgIHRoaXMuY3VycmVudENvbmNlcHRJbmRleCA9IDA7XG4gICAgdGhpcy5lZHVHdWlkZVRhYnMuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5idG5FZHVTa2lwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVuZGVyQ3VycmVudENvbmNlcHQoKTtcbiAgICB0aGlzLmVkdU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW1pdCgnbW9kYWxTdGF0ZUNoYW5nZWQnLCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29uY2VwdFBvcHVwKGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICB0aGlzLmd1aWRlTW9kZSA9IGZhbHNlO1xuICAgIHRoaXMuY29uY2VwdFF1ZXVlID0gW2lkXTtcbiAgICB0aGlzLmN1cnJlbnRDb25jZXB0SW5kZXggPSAwO1xuICAgIHRoaXMuZWR1R3VpZGVUYWJzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYnRuRWR1U2tpcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlckN1cnJlbnRDb25jZXB0KCk7XG4gICAgdGhpcy5lZHVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVtaXQoJ21vZGFsU3RhdGVDaGFuZ2VkJywgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgb3BlbkZpZWxkR3VpZGUoKTogdm9pZCB7XG4gICAgdGhpcy5ndWlkZU1vZGUgPSB0cnVlO1xuICAgIGNvbnN0IGFsbElkczogQ29uY2VwdElkW10gPSBbXG4gICAgICAnYWlyX3Nob3dlcicsXG4gICAgICAndGltaW5nX3BpcHMnLFxuICAgICAgJ2VuZXJneV9jYWxjJyxcbiAgICAgICdub2lzZV9maWx0ZXInLFxuICAgICAgJ3NlbnNvcl9kcmlmdCcsXG4gICAgICAnb21nX3BhcnRpY2xlJ1xuICAgIF07XG4gICAgdGhpcy5jb25jZXB0UXVldWUgPSBhbGxJZHM7XG4gICAgdGhpcy5jdXJyZW50Q29uY2VwdEluZGV4ID0gMDtcbiAgICB0aGlzLmVkdUd1aWRlVGFicy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0bkVkdVNraXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZW5kZXJHdWlkZVRhYnMoKTtcbiAgICB0aGlzLnJlbmRlckN1cnJlbnRDb25jZXB0KCk7XG4gICAgdGhpcy5lZHVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVtaXQoJ21vZGFsU3RhdGVDaGFuZ2VkJywgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckd1aWRlVGFicygpOiB2b2lkIHtcbiAgICB0aGlzLmVkdUd1aWRlVGFicy5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmNvbmNlcHRRdWV1ZS5mb3JFYWNoKChjaWQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGd1aWRlLXRhYiR7aWR4ID09PSB0aGlzLmN1cnJlbnRDb25jZXB0SW5kZXggPyAnIGFjdGl2ZScgOiAnJ31gO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gQ09OQ0VQVFNbY2lkXS50YWJMYWJlbDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICAgIHRoaXMuY3VycmVudENvbmNlcHRJbmRleCA9IGlkeDtcbiAgICAgICAgdGhpcy5yZW5kZXJHdWlkZVRhYnMoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJDdXJyZW50Q29uY2VwdCgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmVkdUd1aWRlVGFicy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDdXJyZW50Q29uY2VwdCgpOiB2b2lkIHtcbiAgICBjb25zdCBlbnRyeSA9IENPTkNFUFRTW3RoaXMuY29uY2VwdFF1ZXVlW3RoaXMuY3VycmVudENvbmNlcHRJbmRleF1dO1xuICAgIHRoaXMuZWR1VGFnLnRleHRDb250ZW50ID0gdGhpcy5ndWlkZU1vZGUgPyAnT0JTRVJWQVRPUlkgRklFTEQgR1VJREUnIDogZW50cnkudGFnO1xuICAgIHRoaXMuZWR1VGl0bGUudGV4dENvbnRlbnQgPSBlbnRyeS50aXRsZTtcbiAgICB0aGlzLmVkdURpYWdyYW0uaW5uZXJIVE1MID0gZW50cnkuc3ZnRGlhZ3JhbTtcbiAgICB0aGlzLmVkdUJvZHkudGV4dENvbnRlbnQgPSBlbnRyeS5ib2R5O1xuICAgIHRoaXMuZWR1R2xvc3NhcnkuaW5uZXJIVE1MID0gYDxzdHJvbmc+S2V5IFRlcm0gXHUyMDE0ICR7ZW50cnkuZ2xvc3NhcnlUZXJtfTo8L3N0cm9uZz4gJHtlbnRyeS5nbG9zc2FyeURlZn1gO1xuXG4gICAgaWYgKHRoaXMuZ3VpZGVNb2RlKSB7XG4gICAgICB0aGlzLmVkdVN0ZXBJbmRpY2F0b3IudGV4dENvbnRlbnQgPSAnUmVmZXJlbmNlIERpYWdyYW1zJztcbiAgICAgIHRoaXMuYnRuRWR1TmV4dC50ZXh0Q29udGVudCA9ICdDTE9TRSBHVUlERSc7XG4gICAgfSBlbHNlIGlmICh0aGlzLmNvbmNlcHRRdWV1ZS5sZW5ndGggPiAxKSB7XG4gICAgICB0aGlzLmVkdVN0ZXBJbmRpY2F0b3IudGV4dENvbnRlbnQgPSBgU3RlcCAke3RoaXMuY3VycmVudENvbmNlcHRJbmRleCArIDF9IG9mICR7dGhpcy5jb25jZXB0UXVldWUubGVuZ3RofWA7XG4gICAgICB0aGlzLmJ0bkVkdU5leHQudGV4dENvbnRlbnQgPVxuICAgICAgICB0aGlzLmN1cnJlbnRDb25jZXB0SW5kZXggPT09IHRoaXMuY29uY2VwdFF1ZXVlLmxlbmd0aCAtIDEgPyAnQkVHSU4gU0hJRlQnIDogJ05FWFQgU1RFUCBcdTIxOTInO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVkdVN0ZXBJbmRpY2F0b3IudGV4dENvbnRlbnQgPSAnT2JzZXJ2YXRvcnkgQWxlcnQnO1xuICAgICAgdGhpcy5idG5FZHVOZXh0LnRleHRDb250ZW50ID0gJ0dPVCBJVCBcdTIwMTQgQ09OVElOVUUnO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUVkdU1vZGFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmVkdU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybjtcbiAgICB0aGlzLmVkdU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW1pdCgnbW9kYWxTdGF0ZUNoYW5nZWQnLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0V2ZW50UmVwb3J0KHJlcG9ydDogRXZlbnRSZXBvcnQsIGlzTGFzdEV2ZW50SW5TaGlmdDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucmVzdWx0VGFnLnRleHRDb250ZW50ID0gcmVwb3J0LmlzT21nRXZlbnRcbiAgICAgID8gJ0xFR0VOREFSWSBcIk9ILU1ZLUdPRFwiIEVWRU5UIFJFQ09OU1RSVUNURUQnXG4gICAgICA6ICdTSE9XRVIgUkVDT05TVFJVQ1RJT04gUkVQT1JUJztcbiAgICB0aGlzLnJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gcmVwb3J0LnNvdXJjZU1hdGNoZWRcbiAgICAgID8gYFRyYWNlZCB0byAke3JlcG9ydC5zb3VyY2VOYW1lfSFgXG4gICAgICA6IGBDbG9zZSEgVHJ1ZSBTb3VyY2U6ICR7cmVwb3J0LnNvdXJjZU5hbWV9YDtcblxuICAgIHRoaXMucmVzRGlyLnRleHRDb250ZW50ID0gYFx1MDBCMSR7cmVwb3J0LmFuZ2xlRXJyb3JEZWd9XHUwMEIwYDtcbiAgICB0aGlzLnJlc0VuZXJneS50ZXh0Q29udGVudCA9IGAke3JlcG9ydC5lbmVyZ3lBY2N1cmFjeVBjdH0lYDtcbiAgICB0aGlzLnJlc1BvaW50cy50ZXh0Q29udGVudCA9IGArJHtyZXBvcnQucG9pbnRzRWFybmVkfWA7XG5cbiAgICBjb25zdCBib251c1BhcnRzOiBzdHJpbmdbXSA9IFtdO1xuICAgIGlmIChyZXBvcnQubm9pc2VUb3RhbCA+IDApIHtcbiAgICAgIGJvbnVzUGFydHMucHVzaChgTm9pc2UgRmlsdGVyZWQ6ICR7cmVwb3J0Lm5vaXNlQ2xlYXJlZH0vJHtyZXBvcnQubm9pc2VUb3RhbH1gKTtcbiAgICB9XG4gICAgaWYgKHJlcG9ydC5kcmlmdFRvdGFsID4gMCkge1xuICAgICAgYm9udXNQYXJ0cy5wdXNoKGBDbG9ja3MgU3luY2VkOiAke3JlcG9ydC5kcmlmdENhbGlicmF0ZWR9LyR7cmVwb3J0LmRyaWZ0VG90YWx9YCk7XG4gICAgfVxuICAgIGNvbnN0IGJvbnVzTGluZSA9IGJvbnVzUGFydHMubGVuZ3RoID4gMCA/IGAgKCR7Ym9udXNQYXJ0cy5qb2luKCcgXHUyMDIyICcpfSlgIDogJyc7XG5cbiAgICB0aGlzLnJlc3VsdERldGFpbC50ZXh0Q29udGVudCA9XG4gICAgICBgVHJ1ZSBFbmVyZ3k6ICR7Zm9ybWF0RW5lcmd5U2NpKHJlcG9ydC50cnVlRW5lcmd5TG9nKX0gdnMuIFlvdXIgRXN0aW1hdGU6ICR7Zm9ybWF0RW5lcmd5U2NpKHJlcG9ydC5ndWVzc2VkRW5lcmd5TG9nKX0uJHtib251c0xpbmV9YDtcbiAgICB0aGlzLnJlc3VsdEZhY3QudGV4dENvbnRlbnQgPSBgQXN0cm9waHlzaWNzIE5vdGU6ICR7cmVwb3J0LmZhY3R9YDtcbiAgICB0aGlzLmJ0blJlc3VsdE5leHQudGV4dENvbnRlbnQgPSBpc0xhc3RFdmVudEluU2hpZnQgPyAnVklFVyBTSElGVCBTVU1NQVJZJyA6ICdORVhUIENPU01JQyBSQVknO1xuXG4gICAgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVtaXQoJ21vZGFsU3RhdGVDaGFuZ2VkJywgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1NoaWZ0U3VtbWFyeShcbiAgICBzaGlmdE51bTogbnVtYmVyLFxuICAgIHJlcG9ydHM6IEV2ZW50UmVwb3J0W10sXG4gICAgdG90YWxTY29yZTogbnVtYmVyLFxuICAgIGlzQ2FtcGFpZ25Db21wbGV0ZTogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICB0aGlzLmlzRmluYWxTdW1tYXJ5ID0gaXNDYW1wYWlnbkNvbXBsZXRlO1xuICAgIGNvbnN0IHNoaWZ0Q2ZnID0gU0hJRlRTW01hdGgubWluKHNoaWZ0TnVtIC0gMSwgU0hJRlRTLmxlbmd0aCAtIDEpXTtcblxuICAgIHRoaXMuc3VtbWFyeVRhZy50ZXh0Q29udGVudCA9IGlzQ2FtcGFpZ25Db21wbGV0ZVxuICAgICAgPyAnT0JTRVJWQVRPUlkgQ0FNUEFJR04gQ09NUExFVEUnXG4gICAgICA6IGBTSElGVCAke3NoaWZ0TnVtfSBMT0cgQ09NUExFVEVgO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gaXNDYW1wYWlnbkNvbXBsZXRlXG4gICAgICA/ICdBbGwgNSBPYnNlcnZhdG9yeSBTaGlmdHMgQ29tcGxldGUhJ1xuICAgICAgOiBgU2hpZnQgJHtzaGlmdE51bX06ICR7c2hpZnRDZmcudGl0bGV9IENvbXBsZXRlYDtcblxuICAgIGNvbnN0IG1hdGNoZWQgPSByZXBvcnRzLmZpbHRlcigocikgPT4gci5zb3VyY2VNYXRjaGVkKS5sZW5ndGg7XG4gICAgdGhpcy5zdW1tYXJ5U3VidGl0bGUudGV4dENvbnRlbnQgPSBpc0NhbXBhaWduQ29tcGxldGVcbiAgICAgID8gYFlvdSB0cmFjZWQgJHttYXRjaGVkfSBvZiAke3JlcG9ydHMubGVuZ3RofSBjb3NtaWMgYWlyLXNob3dlcnNcdTIwMTRpbmNsdWRpbmcgdGhlIFwiT2gtTXktR29kXCIgcGFydGljbGVcdTIwMTRiYWNrIHRvIHRoZWlyIGRpc3RhbnQgYWN0aXZlIGdhbGF4eSBqZXRzIWBcbiAgICAgIDogYEdyZWF0IHdvcmshIFlvdSBhY2N1cmF0ZWx5IG1hdGNoZWQgJHttYXRjaGVkfSBvZiAke3JlcG9ydHMubGVuZ3RofSBjb3NtaWMtcmF5IHNvdXJjZXMgdGhpcyBzaGlmdC4gUmVhZHkgZm9yIGRlZXBlciBkZXNlcnQgb2JzZXJ2YXRpb25zP2A7XG5cbiAgICB0aGlzLnN1bW1hcnlMb2cuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCByIG9mIHJlcG9ydHMpIHtcbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9ICdsb2ctcm93JztcbiAgICAgIGNvbnN0IGJhZGdlID0gci5zb3VyY2VNYXRjaGVkID8gJ1x1MjcxMycgOiAnXHUyNUIzJztcbiAgICAgIGNvbnN0IG9tZ0JhZGdlID0gci5pc09tZ0V2ZW50ID8gJyBcdTI2QTFPTUcnIDogJyc7XG4gICAgICByb3cuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3Bhbj48c3Ryb25nPiR7YmFkZ2V9ICR7ci5zb3VyY2VOYW1lfSR7b21nQmFkZ2V9PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOiB2YXIoLS1jeWFuLXNvZnQpO1wiPiR7Zm9ybWF0RW5lcmd5U2NpKHIudHJ1ZUVuZXJneUxvZyl9IFx1MjAyMiArJHtyLnBvaW50c0Vhcm5lZH0gcHRzPC9zcGFuPlxuICAgICAgYDtcbiAgICAgIHRoaXMuc3VtbWFyeUxvZy5hcHBlbmRDaGlsZChyb3cpO1xuICAgIH1cblxuICAgIHRoaXMuc3VtbWFyeVJhbmsudGV4dENvbnRlbnQgPSBgUmFuazogJHtnZXRQaHlzaWNpc3RSYW5rKHRvdGFsU2NvcmUpfSAoJHt0b3RhbFNjb3JlfSBwdHMpYDtcbiAgICB0aGlzLmJ0blN1bW1hcnlOZXh0LnRleHRDb250ZW50ID0gaXNDYW1wYWlnbkNvbXBsZXRlID8gJ05FVyBPQlNFUlZBVElPTiBSVU4nIDogYFNUQVJUIFNISUZUICR7c2hpZnROdW0gKyAxfWA7XG5cbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVtaXQoJ21vZGFsU3RhdGVDaGFuZ2VkJywgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgaXNBbnlNb2RhbE9wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIChcbiAgICAgICF0aGlzLmVkdU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzQWN0aXZlTW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmVkdU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMuYnRuRWR1TmV4dC5jbGljaygpO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgdGhpcy5idG5SZXN1bHROZXh0LmNsaWNrKCk7XG4gICAgfSBlbHNlIGlmICghdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgdGhpcy5idG5TdW1tYXJ5TmV4dC5jbGljaygpO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFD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QU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGdCQUFNLGVBQWUsRUFBRTtBQUFBLFFBQ3pCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGFBQUssTUFBTSxNQUFNLGtCQUFrQjtBQUFBLE1BQ3JDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sa0JBQWtCO0FBQUEsTUFDdEM7QUFBQSxNQUNBLFlBQVk7QUFDVixjQUFNLFlBQVksS0FBSztBQUFBLE1BQ3pCO0FBQUEsTUFDQSxlQUFlO0FBQ2IsWUFBSSxtQkFBbUI7QUFBQSxNQUN6QjtBQUFBLE1BQ0EsYUFBYSxVQUFrQjtBQUM3QixjQUFNLGlCQUFpQixRQUFRO0FBQUEsTUFDakM7QUFBQSxNQUNBLGFBQWEsUUFBZ0I7QUFDM0IsWUFBSSxlQUFlLFFBQVEsSUFBSTtBQUFBLE1BQ2pDO0FBQUEsTUFDQSx1QkFBdUI7QUFDckIsY0FBTSxxQkFBcUI7QUFBQSxNQUM3QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciJdCn0K
