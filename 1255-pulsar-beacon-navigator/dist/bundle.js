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

  // ../tmp/pf-build-phaser-shim-C3wN9h/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-C3wN9h/phaser-global-shim.cjs"(exports, module) {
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

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameBus = new eventemitter3_default();

  // src/audio.ts
  var TRACKS = {
    bgm_cosmic: "assets/audio/cosmic_ambient.mp3",
    chime_lock: "assets/audio/chime_lock.wav",
    ui_click: "assets/audio/ui_click.wav",
    pulsar_tick: "assets/audio/pulsar_tick.wav",
    warp_jump: "assets/audio/warp_jump.wav",
    gw_detect: "assets/audio/gw_detect.wav",
    tutorial_chime: "assets/audio/tutorial_chime.wav"
  };
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.72,
        muteStorageKey: "pulsar_nav_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm_cosmic", { loop: true, volume: 0.42, fadeMs: 1200 });
      }
    }
    playSfx(key, opts) {
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      gameBus.emit("audio:muteChanged", muted);
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };
  var gameAudio = new GameAudio();

  // src/scenes/RadarScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/curriculum.ts
  var GLOSSARY_TERMS = [
    {
      id: "millisecond-pulsar",
      term: "Millisecond Pulsar",
      shortDef: "A super-dense spinning neutron star that rotates hundreds of times every single second.",
      kidFriendlyAnalogy: "Imagine a city-sized star spinning faster than a kitchen blender, flashing radio and X-ray beams like a cosmic lighthouse!",
      realWorldFact: 'Millisecond pulsars are "recycled" by siphoning gas from a companion star, which spins them up to astonishing speeds with clock stability rivaling Earth\u2019s best atomic clocks.'
    },
    {
      id: "triangulation",
      term: "Galactic GPS Triangulation",
      shortDef: "Finding a spacecraft\u2019s exact 3D location in space by measuring arrival times from at least 4 pulsar beacons.",
      kidFriendlyAnalogy: "Just like GPS satellites tell your phone where you are on Earth, pulsar lighthouses tell a spaceship where it is anywhere in the Milky Way!",
      realWorldFact: "NASA\u2019s SEXTANT experiment aboard the International Space Station proved that spacecraft can navigate autonomously using millisecond pulsar X-ray timing."
    },
    {
      id: "pulse-offset",
      term: "Pulse Arrival Offset",
      shortDef: "The tiny difference in when a pulsar flash arrives at your ship compared to when it would arrive at the Solar System center.",
      kidFriendlyAnalogy: "If you walk toward a lighthouse, each flash reaches you a split second sooner. Measuring that tiny time shift reveals your distance!",
      realWorldFact: "Light travels 300 kilometers in just 1 millisecond \u2014 so timing pulses to microseconds pinpoints a deep-space probe within a few kilometers."
    },
    {
      id: "galactic-z",
      term: "Galactic Altitude (Z-Axis)",
      shortDef: "How far above or below the flat disk of the Milky Way galaxy your spacecraft is located.",
      kidFriendlyAnalogy: "A flat map shows North-South (Y) and East-West (X), while the Z-axis is like your airplane\u2019s altitude above or below the clouds.",
      realWorldFact: "Because space is 3D, you need a 4th pulsar beacon to lock down your Z-altitude and clock offset at the same time."
    },
    {
      id: "pta",
      term: "Pulsar Timing Array (PTA)",
      shortDef: "A galaxy-sized observatory that monitors dozens of millisecond pulsars simultaneously to detect gravitational waves.",
      kidFriendlyAnalogy: "Picture 60 cosmic metronomes ticking in perfect unison across the sky. If a giant ripple passes through space, their beats wobble together!",
      realWorldFact: "Real collaborations like NANOGrav, EPTA, PPTA, and the International Pulsar Timing Array watch 60+ millisecond pulsars for decades to hear the cosmic hum of merging galaxies."
    },
    {
      id: "timing-residual",
      term: "Timing Residual",
      shortDef: "The tiny nanosecond wobble left over after subtracting a pulsar\u2019s expected ticking schedule from its actual arrivals.",
      kidFriendlyAnalogy: "If a drumbeat is supposed to hit every 1.000000 second, arriving 0.000000050 seconds early is a 50-nanosecond timing residual.",
      realWorldFact: "Astronomers look for correlated timing residuals \u2014 where pulsars in one direction arrive early while pulsars 90 degrees away arrive late."
    },
    {
      id: "gravitational-wave",
      term: "Gravitational Wave",
      shortDef: "An invisible ripple in the fabric of space and time caused by massive accelerating objects like orbiting black holes.",
      kidFriendlyAnalogy: "Like ripples spreading across a pond when two stones swirl around each other, gravitational waves gently stretch and squeeze space itself.",
      realWorldFact: "Pulsar Timing Arrays detect ultra-low-frequency (nanohertz) gravitational waves with wavelengths spanning several light-years!"
    },
    {
      id: "smbh-pair",
      term: "Supermassive Black Hole Pair",
      shortDef: "Two gargantuan black holes \u2014 each millions to billions of times heavier than our Sun \u2014 locked in a slow orbital dance.",
      kidFriendlyAnalogy: "When two galaxies merge, the giant black holes at their centers sink together and waltz for millions of years, churning spacetime like a cosmic blender.",
      realWorldFact: "In 2023, Pulsar Timing Arrays around the world announced compelling evidence of the gravitational wave background from supermassive black hole binaries across the universe."
    }
  ];
  var CONCEPT_BRIEFS = {
    intro_pulsars: {
      id: "intro_pulsars",
      badge: "MISSION BRIEFING \u2022 GALACTIC GPS",
      title: "Welcome, Cosmic Navigator!",
      summary: "Far beyond Earth, GPS satellites cannot reach your ship. Instead, you will navigate using Millisecond Pulsars \u2014 dead stars spinning up to 700 times per second like ultra-steady cosmic lighthouses.",
      realWorldConnection: "NASA\u2019s SEXTANT experiment uses real millisecond pulsars to let deep-space probes find their 3D location anywhere in the galaxy.",
      keyTermIds: ["millisecond-pulsar", "triangulation"]
    },
    intro_3d_fix: {
      id: "intro_3d_fix",
      badge: "NAVIGATION INSTRUMENT \u2022 3D TRIANGULATION",
      title: "Converging the 4 Beacon Rings",
      summary: "Each locked pulsar draws a golden range ring on your Coordinate Radar. Move the 2D target crosshair onto the spot where the rings meet, and adjust the Z-Axis Depth slider until all 4 rings snap into one sharp golden point!",
      realWorldConnection: "Why 4 beacons instead of 3? Space has 3 dimensions (X, Y, Z), and the 4th pulsar resolves your vertical Z-altitude above or below the Galactic Plane.",
      keyTermIds: ["pulse-offset", "galactic-z"]
    },
    intro_pta: {
      id: "intro_pta",
      badge: "OBSERVATORY MODE \u2022 PULSAR TIMING ARRAY",
      title: "Listening for Gravitational Waves",
      summary: "You are now monitoring 60 millisecond pulsars across the sky! Random cosmic noise makes individual pulsars jitter, but an orbiting Supermassive Black Hole Pair sends a smooth, correlated ripple that stretches one axis (gold) and squeezes the perpendicular axis (blue).",
      realWorldConnection: "Real astronomers in the International Pulsar Timing Array (IPTA) use 60+ pulsars as a galaxy-sized gravitational wave telescope!",
      keyTermIds: ["pta", "timing-residual", "gravitational-wave", "smbh-pair"]
    }
  };
  var GPS_WAYPOINTS = [
    {
      index: 0,
      name: "Proxima Relay",
      sector: "Local Interstellar Cloud",
      distanceLabel: "4.2 Light-Years from Sol",
      objective: "Lock all 4 millisecond pulsar beacons, then align X, Y & Z-Depth to triangulate your ship.",
      trueX: 0.14,
      trueY: -0.1,
      trueZ: 25,
      lockWindow: 0.18,
      fixToleranceXY: 0.11,
      fixToleranceZ: 14,
      conceptBriefId: "intro_pulsars",
      beacons: [
        { catalogName: "PSR J0437-4715", spinHz: 174, distanceLy: 510, x: -0.76, y: -0.62, z: -40, sweepSpeed: 0.42 },
        { catalogName: "PSR J1909-3744", spinHz: 339, distanceLy: 3700, x: 0.78, y: -0.58, z: 45, sweepSpeed: 0.48 },
        { catalogName: "PSR J1713+0747", spinHz: 219, distanceLy: 3800, x: 0.72, y: 0.68, z: -30, sweepSpeed: 0.45 },
        { catalogName: "PSR B1937+21", spinHz: 642, distanceLy: 11500, x: -0.74, y: 0.64, z: 55, sweepSpeed: 0.54 }
      ]
    },
    {
      index: 1,
      name: "Orion Spur Outpost",
      sector: "Orion-Cygnus Arm",
      distanceLabel: "1,340 Light-Years from Sol",
      objective: "Measure 4 deeper pulsar beacons and tune your Galactic Z-Altitude for a precision 3D lock.",
      trueX: -0.26,
      trueY: 0.19,
      trueZ: -52,
      lockWindow: 0.15,
      fixToleranceXY: 0.09,
      fixToleranceZ: 11,
      beacons: [
        { catalogName: "PSR J2145-0750", spinHz: 62, distanceLy: 1700, x: -0.82, y: -0.45, z: 30, sweepSpeed: 0.52 },
        { catalogName: "PSR J1600-3053", spinHz: 278, distanceLy: 6100, x: 0.68, y: -0.74, z: -65, sweepSpeed: 0.58 },
        { catalogName: "PSR J0030+0451", spinHz: 205, distanceLy: 1060, x: 0.8, y: 0.54, z: 20, sweepSpeed: 0.55 },
        { catalogName: "PSR J1748-2446ad", spinHz: 716, distanceLy: 18e3, x: -0.62, y: 0.78, z: -45, sweepSpeed: 0.64 }
      ]
    },
    {
      index: 2,
      name: "Carina Nebula Beacon",
      sector: "Carina-Sagittarius Arm",
      distanceLabel: "7,500 Light-Years from Sol",
      objective: "Fast-spinning pulsars require sharp timing! Lock all 4 signals and converge your 3D fix.",
      trueX: 0.3,
      trueY: 0.24,
      trueZ: 68,
      lockWindow: 0.13,
      fixToleranceXY: 0.08,
      fixToleranceZ: 9,
      beacons: [
        { catalogName: "PSR J1012+5307", spinHz: 190, distanceLy: 2700, x: -0.68, y: -0.72, z: -50, sweepSpeed: 0.6 },
        { catalogName: "PSR J1640+2224", spinHz: 316, distanceLy: 4900, x: 0.84, y: -0.38, z: 75, sweepSpeed: 0.65 },
        { catalogName: "PSR J0613-0200", spinHz: 327, distanceLy: 3600, x: 0.56, y: 0.82, z: -20, sweepSpeed: 0.68 },
        { catalogName: "PSR J0952-0607", spinHz: 707, distanceLy: 2e4, x: -0.82, y: 0.44, z: 60, sweepSpeed: 0.72 }
      ]
    },
    {
      index: 3,
      name: "Sagittarius Core Rim",
      sector: "Galactic Center Approach",
      distanceLabel: "25,600 Light-Years from Sol",
      objective: "Final Galactic GPS jump! Master 4-pulsar triangulation to unlock the 60-Pulsar Timing Array.",
      trueX: -0.18,
      trueY: -0.28,
      trueZ: -74,
      lockWindow: 0.12,
      fixToleranceXY: 0.075,
      fixToleranceZ: 8,
      beacons: [
        { catalogName: "PSR J1959+2048", spinHz: 622, distanceLy: 5600, x: -0.84, y: -0.28, z: 65, sweepSpeed: 0.68 },
        { catalogName: "PSR J1857+0943", spinHz: 186, distanceLy: 3900, x: 0.42, y: -0.84, z: -80, sweepSpeed: 0.62 },
        { catalogName: "PSR J2317+1439", spinHz: 290, distanceLy: 5400, x: 0.82, y: 0.46, z: 40, sweepSpeed: 0.7 },
        { catalogName: "PSR J1748-2446ad", spinHz: 716, distanceLy: 18e3, x: -0.44, y: 0.82, z: -70, sweepSpeed: 0.75 }
      ]
    }
  ];
  var PTA_MISSIONS = [
    {
      index: 0,
      name: "Observation 01 \u2022 Virgo Cluster",
      sourceName: "SMBH Binary OJ-287 Analog",
      distanceMly: 54,
      massBillionSuns: 3.4,
      orbitalPeriodYears: 7.5,
      targetFreqNhz: 6.4,
      sourceX: 0.28,
      sourceY: -0.22,
      polarAngle: 0.45,
      discoveryNote: "You isolated a 6.4 nanohertz gravitational wave! Two supermassive black holes totaling 3.4 billion Suns are warping spacetime across our 60-pulsar network."
    },
    {
      index: 1,
      name: "Observation 02 \u2022 Coma Supercluster",
      sourceName: "SMBH Binary NGC-4889 Pair",
      distanceMly: 320,
      massBillionSuns: 12.8,
      orbitalPeriodYears: 4.1,
      targetFreqNhz: 11.2,
      sourceX: -0.34,
      sourceY: 0.26,
      polarAngle: 1.18,
      discoveryNote: "Remarkable! At 11.2 nHz, this colossal pair of black holes stretches pulsar arrival times by 45 nanoseconds along one axis while compressing the perpendicular axis."
    },
    {
      index: 2,
      name: "Observation 03 \u2022 Perseus Core",
      sourceName: "SMBH Binary 3C-84 System",
      distanceMly: 240,
      massBillionSuns: 8.6,
      orbitalPeriodYears: 5.8,
      targetFreqNhz: 8.8,
      sourceX: 0.08,
      sourceY: 0.36,
      polarAngle: 2.15,
      discoveryNote: "Gravitational wave signature mapped! By combining 60 millisecond pulsars, you turned the Milky Way itself into a cosmic observatory."
    }
  ];
  function computeRank(score) {
    if (score >= 2400) return "Lead PTA Astrophysicist";
    if (score >= 1500) return "Pulsar Cartographer";
    if (score >= 700) return "Telemetry Analyst";
    return "Cadet Navigator";
  }
  function getGlossaryTerm(id) {
    return GLOSSARY_TERMS.find((t) => t.id === id);
  }

  // src/storage.ts
  var SAVE_KEY = "pulsar_nav_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    completedWaypoints: [],
    completedPtaMissions: [],
    seenConcepts: [],
    tutorialCompleted: false
  };
  async function loadNavigatorSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return {
        ...DEFAULT_SAVE,
        completedWaypoints: [],
        completedPtaMissions: [],
        seenConcepts: []
      };
    }
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
      completedWaypoints: Array.isArray(raw.completedWaypoints) ? raw.completedWaypoints.filter((n) => Number.isFinite(n)) : [],
      completedPtaMissions: Array.isArray(raw.completedPtaMissions) ? raw.completedPtaMissions.filter((n) => Number.isFinite(n)) : [],
      seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((s) => typeof s === "string") : [],
      tutorialCompleted: Boolean(raw.tutorialCompleted)
    };
  }
  async function saveNavigatorProgress(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindNavigatorAutoSave(getSnapshot) {
    return registerAutoSave(
      () => ({
        [SAVE_KEY]: getSnapshot(),
        high_score: getSnapshot().highScore
      }),
      { intervalMs: 12e3 }
    );
  }

  // src/scenes/RadarScene.ts
  var RadarScene = class extends import_phaser.default.Scene {
    // Core state
    screenState = "title";
    mode = "gps";
    score = 0;
    waypointIndex = 0;
    ptaIndex = 0;
    saveData = { ...DEFAULT_SAVE };
    unsubAutoSave = null;
    activeConceptId = null;
    paused = false;
    // Radar layout
    radarCx = 480;
    radarCy = 360;
    radarRadius = 250;
    sweepAngle = 0;
    simTime = 0;
    lastTickTime = 0;
    // Mode 1: Galactic GPS
    beacons = [];
    selectedBeaconIndex = 0;
    estimatedX = 0;
    estimatedY = 0;
    estimatedZ = 0;
    fixErrorKm = 999;
    fixAccuracyPct = 0;
    fixReady = false;
    fixReadyCelebrated = false;
    warping = false;
    warpTimer = 0;
    tutorialStep = 0;
    // 0: lock beacon 1, 1: lock remaining beacons, 2: align 3D fix, 3: warp jump, 4: complete
    isDraggingCraft = false;
    // Mode 2: 60-Pulsar Timing Array
    ptaPulsars = [];
    ptaFilterFreq = 4;
    ptaReticleX = 0;
    ptaReticleY = 0;
    ptaSelectedPulsarId = 0;
    ptaSnrPct = 0;
    ptaAlignmentPct = 0;
    ptaCanLock = false;
    ptaGwDetected = false;
    ptaDetectAnimTimer = 0;
    // Visual objects
    bgImage;
    starGfx;
    radarGfx;
    overlayGfx;
    beaconSprites = [];
    beaconLabels = [];
    craftSprite;
    smbhSprite;
    ripples = [];
    warpStreaks = [];
    bgStars = [];
    // Telemetry emit throttling
    telemetryAccum = 0;
    keys;
    resizeHandler = () => this.layoutScene();
    constructor() {
      super({ key: "RadarScene" });
    }
    init() {
      this.screenState = "title";
      this.mode = "gps";
      this.score = 0;
      this.waypointIndex = 0;
      this.ptaIndex = 0;
      this.activeConceptId = null;
      this.paused = false;
      this.warping = false;
      this.warpTimer = 0;
      this.fixReady = false;
      this.fixReadyCelebrated = false;
      this.ptaGwDetected = false;
      this.tutorialStep = 0;
      this.ripples = [];
      this.warpStreaks = [];
    }
    preload() {
      if (!this.textures.exists("deep_space_bg")) {
        this.load.image("deep_space_bg", "assets/backgrounds/deep_space_bg.png");
      }
      if (!this.textures.exists("spacecraft")) {
        this.load.image("spacecraft", "assets/sprites/spacecraft.png");
      }
      if (!this.textures.exists("pulsar_beacon")) {
        this.load.image("pulsar_beacon", "assets/sprites/pulsar_beacon.png");
      }
      if (!this.textures.exists("smbh_binary")) {
        this.load.image("smbh_binary", "assets/sprites/smbh_binary.png");
      }
    }
    create() {
      this.screenState = "title";
      this.paused = false;
      this.warping = false;
      this.ripples = [];
      this.warpStreaks = [];
      this.bgStars = [];
      for (let i = 0; i < 85; i++) {
        const s = i * 16807 % 2147483647;
        this.bgStars.push({
          nx: s * 13e-5 % 1,
          ny: (s * 37e-5 + i * 0.19) % 1,
          size: 0.9 + i % 3 * 0.55,
          baseAlpha: 0.25 + i * 17 % 55 / 100,
          twinkleSpeed: 1.1 + i % 5 * 0.35,
          phase: i * 0.7
        });
      }
      this.bgImage = this.add.image(0, 0, "deep_space_bg").setOrigin(0.5).setDepth(0);
      this.starGfx = this.add.graphics().setDepth(1);
      this.radarGfx = this.add.graphics().setDepth(2);
      this.beaconSprites = [];
      this.beaconLabels = [];
      for (let i = 0; i < 4; i++) {
        const sprite = this.add.image(0, 0, "pulsar_beacon").setDepth(4).setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", (pointer) => {
          pointer.event?.stopPropagation?.();
          if (this.screenState !== "playing" || this.mode !== "gps" || this.warping) return;
          this.handleBeaconTap(i);
        });
        this.beaconSprites.push(sprite);
        const lbl = this.add.text(0, 0, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#F5C542",
          backgroundColor: "rgba(11,13,18,0.82)",
          padding: { x: 5, y: 2 }
        }).setOrigin(0.5, 0).setDepth(6);
        this.beaconLabels.push(lbl);
      }
      this.craftSprite = this.add.image(0, 0, "spacecraft").setDepth(5);
      this.smbhSprite = this.add.image(0, 0, "smbh_binary").setDepth(5).setVisible(false).setAlpha(0);
      this.overlayGfx = this.add.graphics().setDepth(7);
      this.loadWaypoint(0, false);
      this.loadPtaMission(0, false);
      this.input.on("pointerdown", (pointer) => {
        if (this.screenState !== "playing" || this.warping || this.activeConceptId) return;
        gameAudio.unlockAndStartBgm();
        this.handleRadarPointerDown(pointer.x, pointer.y);
      });
      this.input.on("pointermove", (pointer) => {
        if (!pointer.isDown || this.screenState !== "playing" || this.warping || this.activeConceptId) return;
        if (this.mode === "gps" && this.isDraggingCraft) {
          this.updateEstimatedXYFromScreen(pointer.x, pointer.y);
        } else if (this.mode === "pta") {
          this.updatePtaReticleFromScreen(pointer.x, pointer.y);
        }
      });
      this.input.on("pointerup", () => {
        this.isDraggingCraft = false;
      });
      if (this.input.keyboard) {
        this.keys = {
          up: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.UP),
          down: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.DOWN),
          left: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.LEFT),
          right: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.RIGHT),
          w: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          a: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          s: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          d: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          space: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          one: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ONE),
          two: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.TWO),
          three: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.THREE),
          four: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.FOUR)
        };
        this.keys.space.on("down", () => {
          if (this.screenState !== "playing" || this.activeConceptId || this.warping) return;
          if (this.mode === "gps") {
            if (this.fixReady) {
              this.triggerWarp();
            } else {
              this.lockSelectedBeacon();
            }
          } else {
            this.lockGwSignature();
          }
        });
        this.keys.one.on("down", () => this.selectBeacon(0));
        this.keys.two.on("down", () => this.selectBeacon(1));
        this.keys.three.on("down", () => this.selectBeacon(2));
        this.keys.four.on("down", () => this.selectBeacon(3));
      }
      this.layoutScene();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.resizeHandler);
        if (this.unsubAutoSave) {
          this.unsubAutoSave();
          this.unsubAutoSave = null;
        }
      });
      void loadNavigatorSave().then((saved) => {
        this.saveData = saved;
        this.unsubAutoSave = bindNavigatorAutoSave(() => this.saveData);
        this.emitTelemetry();
      });
      this.emitTelemetry();
    }
    layoutScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.bgImage && this.bgImage.texture) {
        const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
        this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(scale);
      }
      const isPortraitPhone = w <= 680 && h > w;
      const isCompactLandscape = h <= 440 && w > h;
      if (this.screenState === "title") {
        this.radarCx = w * 0.5;
        this.radarCy = h * 0.5;
        this.radarRadius = Math.min(w, h) * 0.38;
      } else if (isPortraitPhone) {
        const topPad = 116;
        const bottomPad = Math.max(220, h * 0.39);
        const availH = Math.max(180, h - topPad - bottomPad);
        this.radarCx = w * 0.5;
        this.radarCy = topPad + availH * 0.5;
        this.radarRadius = Math.min(w * 0.41, availH * 0.45);
      } else {
        const dockW = isCompactLandscape ? 260 : w <= 860 ? 280 : 320;
        const topPad = isCompactLandscape ? 58 : 116;
        const availW = Math.max(240, w - dockW - 24);
        const availH = Math.max(200, h - topPad - 20);
        this.radarCx = availW * 0.5 + 12;
        this.radarCy = topPad + availH * 0.5;
        this.radarRadius = Math.min(availW * 0.42, availH * 0.45);
      }
    }
    // ==================== PUBLIC CONTROLS ====================
    startMission(mode = "gps") {
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx("ui_click");
      this.screenState = "playing";
      this.mode = mode;
      this.layoutScene();
      if (mode === "gps") {
        this.loadWaypoint(this.waypointIndex, true);
      } else {
        this.loadPtaMission(this.ptaIndex, true);
      }
      this.emitTelemetry();
    }
    switchMode(mode) {
      if (this.warping) return;
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx("ui_click");
      this.mode = mode;
      if (this.screenState === "title") {
        this.screenState = "playing";
      }
      this.layoutScene();
      if (mode === "gps") {
        this.loadWaypoint(this.waypointIndex, true);
      } else {
        this.loadPtaMission(this.ptaIndex, true);
      }
      this.emitTelemetry();
    }
    setConceptActive(conceptId) {
      this.activeConceptId = conceptId;
      if (conceptId && !this.saveData.seenConcepts.includes(conceptId)) {
        this.saveData.seenConcepts.push(conceptId);
        void saveNavigatorProgress(this.saveData);
      }
      this.emitTelemetry();
    }
    setPaused(paused) {
      this.paused = paused;
    }
    selectBeacon(index) {
      if (this.mode !== "gps" || index < 0 || index >= this.beacons.length) return;
      this.selectedBeaconIndex = index;
      gameAudio.playSfx("ui_click", { volume: 0.45 });
      this.emitTelemetry();
    }
    setEstimatedZ(z) {
      this.estimatedZ = import_phaser.default.Math.Clamp(z, -100, 100);
      this.evaluateGpsFix();
      this.emitTelemetry();
    }
    setPtaFilterFreq(freq) {
      this.ptaFilterFreq = import_phaser.default.Math.Clamp(freq, 2, 16);
      this.evaluatePtaSignal();
      this.emitTelemetry();
    }
    lockSelectedBeacon() {
      if (this.screenState !== "playing" || this.mode !== "gps" || this.warping) return;
      const beacon = this.beacons[this.selectedBeaconIndex];
      if (!beacon) return;
      if (beacon.locked) {
        const nextIdx = this.beacons.findIndex((b) => !b.locked);
        if (nextIdx !== -1) {
          this.selectedBeaconIndex = nextIdx;
          this.emitTelemetry();
        }
        return;
      }
      const wp = GPS_WAYPOINTS[this.waypointIndex];
      const diff = this.phaseDistance(beacon.phase, beacon.targetPhase);
      if (diff <= wp.lockWindow) {
        beacon.locked = true;
        beacon.lockError = diff;
        this.score += Math.round(120 + (1 - diff / wp.lockWindow) * 80);
        this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
        const pos = this.normToScreen(beacon.x, beacon.y);
        this.spawnGoldRipple(pos.x, pos.y, this.radarRadius * 1.15, 16766720, 3.2);
        this.spawnGoldRipple(pos.x, pos.y, this.radarRadius * 0.65, 16773288, 2);
        gameAudio.playSfx("chime_lock");
        navigator.vibrate?.(16);
        const lockedCount = this.beacons.filter((b) => b.locked).length;
        gameBus.emit(
          "toast:show",
          `${beacon.catalogName} LOCKED (${lockedCount}/4)`,
          "gold"
        );
        const nextIdx = this.beacons.findIndex((b) => !b.locked);
        if (nextIdx !== -1) {
          this.selectedBeaconIndex = nextIdx;
          if (this.tutorialStep === 0) this.tutorialStep = 1;
        } else {
          if (this.tutorialStep < 2) this.tutorialStep = 2;
          if (!this.saveData.seenConcepts.includes("intro_3d_fix")) {
            this.showConcept("intro_3d_fix");
          }
        }
        this.evaluateGpsFix();
        void saveNavigatorProgress(this.saveData);
        this.emitTelemetry();
      } else {
        gameAudio.playSfx("ui_click", { rate: 0.72, volume: 0.5 });
        gameBus.emit(
          "toast:show",
          "Wait for the white pulse needle to enter the gold sync zone!",
          "warn"
        );
      }
    }
    triggerWarp() {
      if (this.screenState !== "playing" || this.mode !== "gps" || !this.fixReady || this.warping) {
        return;
      }
      this.warping = true;
      this.warpTimer = 0;
      this.warpStreaks = [];
      for (let i = 0; i < 64; i++) {
        this.warpStreaks.push({
          angle: i / 64 * Math.PI * 2 + i % 3 * 0.04,
          dist: 18 + i % 7 * 28,
          speed: 320 + i % 5 * 140,
          length: 14 + i % 4 * 14,
          alpha: 0.45 + i % 4 * 0.14
        });
      }
      const pos = this.normToScreen(this.estimatedX, this.estimatedY);
      this.spawnGoldRipple(pos.x, pos.y, this.radarRadius * 1.5, 16766720, 4);
      gameAudio.playSfx("warp_jump");
      navigator.vibrate?.([20, 40, 35]);
      this.score += 350;
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      if (!this.saveData.completedWaypoints.includes(this.waypointIndex)) {
        this.saveData.completedWaypoints.push(this.waypointIndex);
      }
      if (this.waypointIndex === 0) {
        this.saveData.tutorialCompleted = true;
      }
      this.tutorialStep = 4;
      void saveNavigatorProgress(this.saveData);
      this.emitTelemetry();
    }
    lockGwSignature() {
      if (this.screenState !== "playing" || this.mode !== "pta" || this.ptaGwDetected) return;
      this.evaluatePtaSignal();
      if (!this.ptaCanLock) {
        gameAudio.playSfx("ui_click", { rate: 0.75 });
        gameBus.emit(
          "toast:show",
          "Tune Frequency Filter for high SNR and place reticle over the gold/blue ripple center!",
          "warn"
        );
        return;
      }
      const mission = PTA_MISSIONS[this.ptaIndex];
      this.ptaGwDetected = true;
      this.ptaDetectAnimTimer = 0;
      this.score += 500;
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      if (!this.saveData.completedPtaMissions.includes(this.ptaIndex)) {
        this.saveData.completedPtaMissions.push(this.ptaIndex);
      }
      void saveNavigatorProgress(this.saveData);
      const src = this.normToScreen(mission.sourceX, mission.sourceY);
      this.smbhSprite.setPosition(src.x, src.y).setVisible(true).setAlpha(0).setScale(0.18);
      this.spawnGoldRipple(src.x, src.y, this.radarRadius * 1.35, 16766720, 3.6);
      this.spawnGoldRipple(src.x, src.y, this.radarRadius * 0.9, 6080767, 2.4);
      gameAudio.playSfx("gw_detect");
      navigator.vibrate?.([25, 30, 40]);
      gameBus.emit("discovery:show", {
        badge: `GRAVITATIONAL WAVE DETECTED \u2022 ${mission.name}`,
        title: mission.sourceName,
        body: mission.discoveryNote,
        stats: [
          { label: "Frequency", value: `${mission.targetFreqNhz.toFixed(1)} nHz` },
          { label: "Combined Mass", value: `${mission.massBillionSuns}B Suns` },
          { label: "Orbital Period", value: `${mission.orbitalPeriodYears} Years` },
          { label: "Distance", value: `${mission.distanceMly} Mly` }
        ],
        ctaLabel: this.ptaIndex < PTA_MISSIONS.length - 1 ? "NEXT OBSERVATION" : "RETURN TO GALACTIC GPS",
        onContinue: () => {
          if (this.ptaIndex < PTA_MISSIONS.length - 1) {
            this.loadPtaMission(this.ptaIndex + 1, false);
          } else {
            this.waypointIndex = 0;
            this.switchMode("gps");
          }
        }
      });
      this.emitTelemetry();
    }
    // ==================== INTERNAL STATE LOADERS ====================
    loadWaypoint(index, showBriefIfNew) {
      this.waypointIndex = import_phaser.default.Math.Clamp(index, 0, GPS_WAYPOINTS.length - 1);
      const wp = GPS_WAYPOINTS[this.waypointIndex];
      this.beacons = wp.beacons.map((b, i) => ({
        id: `beacon_${i}`,
        catalogName: b.catalogName,
        spinHz: b.spinHz,
        distanceLy: b.distanceLy,
        x: b.x,
        y: b.y,
        z: b.z,
        targetPhase: 0.5,
        phase: i * 0.23 % 1,
        sweepSpeed: b.sweepSpeed,
        locked: false,
        lockError: 1
      }));
      this.selectedBeaconIndex = 0;
      this.estimatedX = 0;
      this.estimatedY = 0;
      this.estimatedZ = 0;
      this.fixReady = false;
      this.fixReadyCelebrated = false;
      this.warping = false;
      this.warpTimer = 0;
      this.tutorialStep = this.waypointIndex === 0 && !this.saveData.tutorialCompleted ? 0 : 4;
      this.evaluateGpsFix();
      if (showBriefIfNew && wp.conceptBriefId && !this.saveData.seenConcepts.includes(wp.conceptBriefId)) {
        this.showConcept(wp.conceptBriefId);
      }
      this.emitTelemetry();
    }
    loadPtaMission(index, showBriefIfNew) {
      this.ptaIndex = import_phaser.default.Math.Clamp(index, 0, PTA_MISSIONS.length - 1);
      const mission = PTA_MISSIONS[this.ptaIndex];
      this.ptaFilterFreq = 3.2;
      this.ptaReticleX = 0;
      this.ptaReticleY = 0;
      this.ptaGwDetected = false;
      this.ptaDetectAnimTimer = 0;
      this.smbhSprite.setVisible(false);
      this.ptaPulsars = [];
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < 60; i++) {
        const r = 0.14 + 0.8 * Math.sqrt((i + 0.5) / 60);
        const theta = i * goldenAngle + this.ptaIndex * 0.8;
        const px = Math.cos(theta) * r;
        const py = Math.sin(theta) * r;
        const dx = px - mission.sourceX;
        const dy = py - mission.sourceY;
        const dist = Math.hypot(dx, dy);
        const angleToSrc = Math.atan2(dy, dx);
        const quadSign = Math.cos(2 * (angleToSrc - mission.polarAngle));
        const gwStrength = Math.exp(-(dist * dist) / 0.24);
        const raHr = String(Math.floor((theta % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * 24)).padStart(2, "0");
        const decDeg = String(Math.floor(Math.abs(py) * 85)).padStart(2, "0");
        const sign = py >= 0 ? "+" : "-";
        this.ptaPulsars.push({
          id: i,
          catalogName: `PSR J${raHr}${String(i * 13 % 60).padStart(2, "0")}${sign}${decDeg}`,
          x: px,
          y: py,
          spinHz: 140 + i * 73 % 560,
          noisePhase: i * 1.37,
          noiseFreq: 1.4 + i % 7 * 0.45,
          noiseAmp: 12 + i % 5 * 4.5,
          residualNs: 0,
          gwStrength,
          quadSign
        });
      }
      this.ptaSelectedPulsarId = 0;
      this.evaluatePtaSignal();
      if (showBriefIfNew && !this.saveData.seenConcepts.includes("intro_pta")) {
        this.showConcept("intro_pta");
      }
      this.emitTelemetry();
    }
    showConcept(conceptId) {
      this.activeConceptId = conceptId;
      gameAudio.playSfx("tutorial_chime");
      gameBus.emit("concept:show", conceptId);
    }
    // ==================== POINTER & INPUT HANDLERS ====================
    handleBeaconTap(index) {
      if (this.selectedBeaconIndex === index && !this.beacons[index].locked) {
        this.lockSelectedBeacon();
      } else {
        this.selectBeacon(index);
      }
    }
    handleRadarPointerDown(sx, sy) {
      const distFromCenter = Math.hypot(sx - this.radarCx, sy - this.radarCy);
      if (distFromCenter > this.radarRadius * 1.12) return;
      if (this.mode === "gps") {
        for (let i = 0; i < this.beacons.length; i++) {
          const bp = this.normToScreen(this.beacons[i].x, this.beacons[i].y);
          if (Math.hypot(sx - bp.x, sy - bp.y) < 34) {
            this.handleBeaconTap(i);
            return;
          }
        }
        this.isDraggingCraft = true;
        this.updateEstimatedXYFromScreen(sx, sy);
      } else {
        this.updatePtaReticleFromScreen(sx, sy);
      }
    }
    updateEstimatedXYFromScreen(sx, sy) {
      const nx = import_phaser.default.Math.Clamp((sx - this.radarCx) / this.radarRadius, -0.82, 0.82);
      const ny = import_phaser.default.Math.Clamp((sy - this.radarCy) / this.radarRadius, -0.82, 0.82);
      this.estimatedX = nx;
      this.estimatedY = ny;
      this.evaluateGpsFix();
      this.emitTelemetry();
    }
    updatePtaReticleFromScreen(sx, sy) {
      let nx = (sx - this.radarCx) / this.radarRadius;
      let ny = (sy - this.radarCy) / this.radarRadius;
      const len = Math.hypot(nx, ny);
      if (len > 0.92) {
        nx = nx / len * 0.92;
        ny = ny / len * 0.92;
      }
      this.ptaReticleX = nx;
      this.ptaReticleY = ny;
      let bestId = 0;
      let bestDist = Infinity;
      for (const p of this.ptaPulsars) {
        const d = Math.hypot(p.x - nx, p.y - ny);
        if (d < bestDist) {
          bestDist = d;
          bestId = p.id;
        }
      }
      this.ptaSelectedPulsarId = bestId;
      this.evaluatePtaSignal();
      this.emitTelemetry();
    }
    // ==================== SIMULATION EVALUATION ====================
    evaluateGpsFix() {
      const wp = GPS_WAYPOINTS[this.waypointIndex];
      const allLocked = this.beacons.every((b) => b.locked);
      const dxy = Math.hypot(this.estimatedX - wp.trueX, this.estimatedY - wp.trueY);
      const dz = Math.abs(this.estimatedZ - wp.trueZ);
      this.fixErrorKm = Math.round(dxy * 850 + dz * 8.5);
      const xyScore = import_phaser.default.Math.Clamp(1 - dxy / 0.55, 0, 1);
      const zScore = import_phaser.default.Math.Clamp(1 - dz / 85, 0, 1);
      this.fixAccuracyPct = Math.round((xyScore * 0.6 + zScore * 0.4) * 100);
      const isAligned = dxy <= wp.fixToleranceXY && dz <= wp.fixToleranceZ;
      this.fixReady = allLocked && isAligned;
      if (this.fixReady && !this.fixReadyCelebrated) {
        this.fixReadyCelebrated = true;
        if (this.tutorialStep < 3) this.tutorialStep = 3;
        const pos = this.normToScreen(wp.trueX, wp.trueY);
        this.spawnGoldRipple(pos.x, pos.y, this.radarRadius * 0.95, 8122792, 3);
        gameAudio.playSfx("chime_lock", { rate: 1.18 });
        gameBus.emit("toast:show", "3D POSITION FIX LOCKED! Engage Warp Jump!", "gold");
      } else if (!this.fixReady) {
        this.fixReadyCelebrated = false;
      }
    }
    evaluatePtaSignal() {
      const mission = PTA_MISSIONS[this.ptaIndex];
      const freqDiff = Math.abs(this.ptaFilterFreq - mission.targetFreqNhz);
      const freqMatch = Math.exp(-(freqDiff * freqDiff) / 2.2);
      this.ptaSnrPct = Math.round(freqMatch * 100);
      const dist = Math.hypot(this.ptaReticleX - mission.sourceX, this.ptaReticleY - mission.sourceY);
      this.ptaAlignmentPct = Math.round(import_phaser.default.Math.Clamp(1 - dist / 0.65, 0, 1) * 100);
      this.ptaCanLock = !this.ptaGwDetected && this.ptaSnrPct >= 78 && dist <= 0.2;
    }
    phaseDistance(a, b) {
      const d = Math.abs(a - b) % 1;
      return Math.min(d, 1 - d);
    }
    normToScreen(nx, ny) {
      return {
        x: this.radarCx + nx * this.radarRadius,
        y: this.radarCy + ny * this.radarRadius
      };
    }
    spawnGoldRipple(x, y, maxRadius, color = 16766720, lineWidth = 2.8) {
      this.ripples.push({
        x,
        y,
        radius: 10,
        maxRadius,
        alpha: 0.95,
        color,
        lineWidth
      });
    }
    // ==================== UPDATE & DETERMINISTIC SIM ====================
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
      this.renderFrame();
    }
    sim(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
      this.emitTelemetry();
    }
    stepSimulation(dt) {
      this.simTime += dt;
      this.sweepAngle = (this.sweepAngle + dt * 0.55) % (Math.PI * 2);
      if (this.screenState === "playing" && !this.activeConceptId && !this.warping) {
        if (this.simTime - this.lastTickTime >= 1.25) {
          this.lastTickTime = this.simTime;
          gameAudio.playSfx("pulsar_tick", { volume: 0.16, rate: 0.96 + this.simTime % 0.08 });
        }
      }
      if (this.screenState === "playing" && !this.warping && this.keys) {
        const moveSpeed = 0.52 * dt;
        let dx = 0;
        let dy = 0;
        if (this.keys.left.isDown || this.keys.a.isDown) dx -= moveSpeed;
        if (this.keys.right.isDown || this.keys.d.isDown) dx += moveSpeed;
        if (this.keys.up.isDown || this.keys.w.isDown) dy -= moveSpeed;
        if (this.keys.down.isDown || this.keys.s.isDown) dy += moveSpeed;
        if (dx !== 0 || dy !== 0) {
          if (this.activeConceptId) {
            window.game?.dismissModal();
          }
          if (this.mode === "gps") {
            this.estimatedX = import_phaser.default.Math.Clamp(this.estimatedX + dx, -0.82, 0.82);
            this.estimatedY = import_phaser.default.Math.Clamp(this.estimatedY + dy, -0.82, 0.82);
            this.evaluateGpsFix();
          } else {
            this.ptaReticleX = import_phaser.default.Math.Clamp(this.ptaReticleX + dx, -0.88, 0.88);
            this.ptaReticleY = import_phaser.default.Math.Clamp(this.ptaReticleY + dy, -0.88, 0.88);
            this.evaluatePtaSignal();
          }
        }
      }
      for (const b of this.beacons) {
        if (!b.locked) {
          b.phase = (b.phase + b.sweepSpeed * dt) % 1;
        }
      }
      const mission = PTA_MISSIONS[this.ptaIndex];
      const freqDiff = Math.abs(this.ptaFilterFreq - mission.targetFreqNhz);
      const filterClarity = Math.exp(-(freqDiff * freqDiff) / 2.2);
      const noiseSuppression = 1 - filterClarity * 0.82;
      for (const p of this.ptaPulsars) {
        const noise = Math.sin(this.simTime * p.noiseFreq + p.noisePhase) * p.noiseAmp * noiseSuppression;
        const gwWave = Math.sin(this.simTime * 2.6) * p.gwStrength * p.quadSign * (16 + filterClarity * 42);
        p.residualNs = noise + gwWave;
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 3.8) + dt * 90;
        r.alpha -= dt * 0.92;
        if (r.alpha <= 0.02 || r.radius >= r.maxRadius) {
          this.ripples.splice(i, 1);
        }
      }
      if (this.ptaGwDetected) {
        this.ptaDetectAnimTimer += dt;
        this.smbhSprite.setAlpha(Math.min(1, this.ptaDetectAnimTimer * 1.4));
        this.smbhSprite.setScale(0.18 + Math.min(0.24, this.ptaDetectAnimTimer * 0.22));
        this.smbhSprite.rotation += dt * 1.3;
      }
      if (this.warping) {
        this.warpTimer += dt;
        for (const st of this.warpStreaks) {
          st.dist += st.speed * dt * (1 + this.warpTimer * 2.2);
          st.length += dt * 180;
          if (st.dist > Math.max(this.scale.width, this.scale.height)) {
            st.dist = 18;
            st.length = 20;
          }
        }
        if (this.warpTimer >= 2.15) {
          this.warping = false;
          this.finishWarpJump();
        }
      }
      this.telemetryAccum += dt;
      if (this.telemetryAccum >= 0.05) {
        this.telemetryAccum = 0;
        this.emitTelemetry();
      }
    }
    finishWarpJump() {
      const wp = GPS_WAYPOINTS[this.waypointIndex];
      const hasNextWaypoint = this.waypointIndex < GPS_WAYPOINTS.length - 1;
      gameBus.emit("discovery:show", {
        badge: `WARP JUMP COMPLETE \u2022 WAYPOINT ${this.waypointIndex + 1}/${GPS_WAYPOINTS.length}`,
        title: `Arrived at ${wp.name}`,
        body: hasNextWaypoint ? `Your 4-pulsar Galactic GPS triangulation guided the probe across ${wp.distanceLabel} with atomic-clock precision! Ready for the next deep-space sector?` : "Outstanding navigation! You mastered 4-pulsar Galactic GPS across the Milky Way. Now unlock the 60-Pulsar Timing Array to hunt for Gravitational Waves from Supermassive Black Hole Pairs!",
        stats: [
          { label: "Sector", value: wp.sector },
          { label: "3D Fix Error", value: `${this.fixErrorKm} km` },
          { label: "Navigator Score", value: `${this.score}` },
          { label: "Rank", value: computeRank(this.score) }
        ],
        ctaLabel: hasNextWaypoint ? "NEXT WAYPOINT" : "LAUNCH 60-PULSAR ARRAY",
        onContinue: () => {
          if (hasNextWaypoint) {
            this.loadWaypoint(this.waypointIndex + 1, true);
          } else {
            this.switchMode("pta");
          }
        }
      });
    }
    // ==================== RENDERING ====================
    renderFrame() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.starGfx.clear();
      this.radarGfx.clear();
      this.overlayGfx.clear();
      for (const s of this.bgStars) {
        const a = s.baseAlpha * (0.65 + 0.35 * Math.sin(this.simTime * s.twinkleSpeed + s.phase));
        this.starGfx.fillStyle(16773577, a);
        this.starGfx.fillCircle(s.nx * w, s.ny * h, s.size);
      }
      const cx = this.radarCx;
      const cy = this.radarCy;
      const R = this.radarRadius;
      this.radarGfx.fillStyle(724242, 0.56);
      this.radarGfx.fillCircle(cx, cy, R);
      for (let i = 1; i <= 4; i++) {
        const rr = R * i / 4;
        this.radarGfx.lineStyle(i === 4 ? 1.8 : 1, 16106818, i === 4 ? 0.52 : 0.18);
        this.radarGfx.strokeCircle(cx, cy, rr);
      }
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = import_phaser.default.Math.DegToRad(deg);
        const inner = deg % 45 === 0 ? R - 10 : R - 5;
        this.radarGfx.lineStyle(deg % 45 === 0 ? 1.5 : 1, 16106818, deg % 45 === 0 ? 0.5 : 0.24);
        this.radarGfx.beginPath();
        this.radarGfx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
        this.radarGfx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
        this.radarGfx.strokePath();
      }
      this.radarGfx.lineStyle(1, 16106818, 0.16);
      this.radarGfx.beginPath();
      this.radarGfx.moveTo(cx - R, cy);
      this.radarGfx.lineTo(cx + R, cy);
      this.radarGfx.moveTo(cx, cy - R);
      this.radarGfx.lineTo(cx, cy + R);
      this.radarGfx.strokePath();
      this.radarGfx.fillStyle(16106818, 0.06);
      this.radarGfx.slice(cx, cy, R, this.sweepAngle - 0.34, this.sweepAngle, false);
      this.radarGfx.fillPath();
      this.radarGfx.lineStyle(1.4, 16766720, 0.42);
      this.radarGfx.beginPath();
      this.radarGfx.moveTo(cx, cy);
      this.radarGfx.lineTo(
        cx + Math.cos(this.sweepAngle) * R,
        cy + Math.sin(this.sweepAngle) * R
      );
      this.radarGfx.strokePath();
      if (this.mode === "gps" || this.screenState === "title") {
        this.renderGpsMode();
      } else {
        this.renderPtaMode();
      }
      for (const rp of this.ripples) {
        this.overlayGfx.lineStyle(rp.lineWidth, rp.color, Math.max(0, rp.alpha));
        this.overlayGfx.strokeCircle(rp.x, rp.y, rp.radius);
      }
      if (this.warping) {
        const intensity = Math.min(1, this.warpTimer / 0.8);
        this.overlayGfx.fillStyle(16766720, intensity * 0.08);
        this.overlayGfx.fillRect(0, 0, w, h);
        for (const st of this.warpStreaks) {
          const x1 = cx + Math.cos(st.angle) * st.dist;
          const y1 = cy + Math.sin(st.angle) * st.dist;
          const x2 = cx + Math.cos(st.angle) * (st.dist + st.length);
          const y2 = cy + Math.sin(st.angle) * (st.dist + st.length);
          this.overlayGfx.lineStyle(2.2, 16768880, st.alpha);
          this.overlayGfx.beginPath();
          this.overlayGfx.moveTo(x1, y1);
          this.overlayGfx.lineTo(x2, y2);
          this.overlayGfx.strokePath();
        }
      }
    }
    renderGpsMode() {
      const wp = GPS_WAYPOINTS[this.waypointIndex];
      const craftPos = this.normToScreen(this.estimatedX, this.estimatedY);
      this.smbhSprite.setVisible(false);
      this.craftSprite.setVisible(true);
      const craftScale = import_phaser.default.Math.Clamp(this.radarRadius / 920, 0.16, 0.27);
      const warpScaleBoost = this.warping ? 1 + Math.sin(this.warpTimer * 8) * 0.12 : 1;
      this.craftSprite.setPosition(craftPos.x, craftPos.y).setScale(craftScale * warpScaleBoost).setRotation(this.screenState === "title" ? Math.sin(this.simTime * 0.7) * 0.18 : 0);
      for (let i = 0; i < this.beacons.length; i++) {
        const b = this.beacons[i];
        const bp = this.normToScreen(b.x, b.y);
        const sprite = this.beaconSprites[i];
        const lbl = this.beaconLabels[i];
        const bScale = import_phaser.default.Math.Clamp(this.radarRadius / 860, 0.17, 0.28);
        sprite.setVisible(true).setPosition(bp.x, bp.y).setScale(bScale);
        sprite.rotation += 0.04 + b.spinHz * 25e-5;
        lbl.setVisible(this.screenState === "playing").setPosition(bp.x, bp.y + 24).setText(`${b.catalogName.replace("PSR ", "")} \u2022 ${b.spinHz}Hz`).setColor(b.locked ? "#7BF1A8" : i === this.selectedBeaconIndex ? "#FFD700" : "#D5C79C");
        if (this.screenState === "playing" && i === this.selectedBeaconIndex && !b.locked) {
          const pulseR = 26 + Math.sin(this.simTime * 6) * 3.5;
          this.overlayGfx.lineStyle(2.2, 16766720, 0.9);
          this.overlayGfx.strokeCircle(bp.x, bp.y, pulseR);
          const angle = b.phase * Math.PI * 2 - Math.PI / 2;
          this.overlayGfx.fillStyle(16777215, 0.95);
          this.overlayGfx.fillCircle(
            bp.x + Math.cos(angle) * pulseR,
            bp.y + Math.sin(angle) * pulseR,
            4
          );
        }
        if (b.locked) {
          const dzTrue = (b.z - wp.trueZ) / 160;
          const trueDist3D = Math.hypot(b.x - wp.trueX, b.y - wp.trueY, dzTrue);
          const dzEst = (b.z - this.estimatedZ) / 160;
          const projected2D = Math.sqrt(Math.max(4e-4, trueDist3D * trueDist3D - dzEst * dzEst));
          const ringPx = projected2D * this.radarRadius;
          this.radarGfx.lineStyle(
            this.fixReady ? 2.4 : 1.7,
            this.fixReady ? 8122792 : 16106818,
            this.fixReady ? 0.72 : 0.48
          );
          this.radarGfx.strokeCircle(bp.x, bp.y, ringPx);
          this.radarGfx.lineStyle(1, 16106818, 0.24);
          this.radarGfx.beginPath();
          this.radarGfx.moveTo(bp.x, bp.y);
          this.radarGfx.lineTo(craftPos.x, craftPos.y);
          this.radarGfx.strokePath();
          this.overlayGfx.lineStyle(1.8, 8122792, 0.85);
          this.overlayGfx.strokeCircle(bp.x, bp.y, 22);
        }
      }
      if (this.screenState === "playing") {
        const retColor = this.fixReady ? 8122792 : 16106818;
        this.overlayGfx.lineStyle(1.8, retColor, 0.9);
        this.overlayGfx.strokeCircle(craftPos.x, craftPos.y, 20);
        this.overlayGfx.beginPath();
        this.overlayGfx.moveTo(craftPos.x - 28, craftPos.y);
        this.overlayGfx.lineTo(craftPos.x - 14, craftPos.y);
        this.overlayGfx.moveTo(craftPos.x + 14, craftPos.y);
        this.overlayGfx.lineTo(craftPos.x + 28, craftPos.y);
        this.overlayGfx.moveTo(craftPos.x, craftPos.y - 28);
        this.overlayGfx.lineTo(craftPos.x, craftPos.y - 14);
        this.overlayGfx.moveTo(craftPos.x, craftPos.y + 14);
        this.overlayGfx.lineTo(craftPos.x, craftPos.y + 28);
        this.overlayGfx.strokePath();
      }
    }
    renderPtaMode() {
      this.craftSprite.setVisible(false);
      for (let i = 0; i < this.beaconSprites.length; i++) {
        this.beaconSprites[i].setVisible(false);
        this.beaconLabels[i].setVisible(false);
      }
      const mission = PTA_MISSIONS[this.ptaIndex];
      const srcPos = this.normToScreen(mission.sourceX, mission.sourceY);
      if (this.ptaGwDetected) {
        for (let k = 0; k < 3; k++) {
          const waveR = (this.simTime * 55 + k * 60) % (this.radarRadius * 0.9) + 20;
          const alpha = Math.max(0, 0.6 - waveR / (this.radarRadius * 1.1));
          this.radarGfx.lineStyle(2, 16766720, alpha);
          this.radarGfx.strokeCircle(srcPos.x, srcPos.y, waveR);
        }
      }
      for (const p of this.ptaPulsars) {
        const pos = this.normToScreen(p.x, p.y);
        const mag = Math.min(1, Math.abs(p.residualNs) / 48);
        const isEarly = p.residualNs >= 0;
        const haloColor = isEarly ? 16766720 : 6080767;
        if (mag > 0.08) {
          this.radarGfx.fillStyle(haloColor, 0.14 + mag * 0.34);
          this.radarGfx.fillCircle(pos.x, pos.y, 4 + mag * 11);
        }
        const isSelected = p.id === this.ptaSelectedPulsarId;
        this.radarGfx.fillStyle(isSelected ? 16777215 : 16774084, 0.95);
        this.radarGfx.fillCircle(pos.x, pos.y, isSelected ? 4.2 : 2.5);
        if (isSelected) {
          this.overlayGfx.lineStyle(1.6, 16766720, 0.9);
          this.overlayGfx.strokeCircle(pos.x, pos.y, 11);
        }
      }
      const ret = this.normToScreen(this.ptaReticleX, this.ptaReticleY);
      const retColor = this.ptaCanLock || this.ptaGwDetected ? 8122792 : 16766720;
      this.overlayGfx.lineStyle(2, retColor, 0.92);
      this.overlayGfx.strokeCircle(ret.x, ret.y, 26);
      this.overlayGfx.lineStyle(1.2, retColor, 0.55);
      this.overlayGfx.strokeCircle(ret.x, ret.y, 40);
      this.overlayGfx.beginPath();
      this.overlayGfx.moveTo(ret.x - 34, ret.y);
      this.overlayGfx.lineTo(ret.x - 16, ret.y);
      this.overlayGfx.moveTo(ret.x + 16, ret.y);
      this.overlayGfx.lineTo(ret.x + 34, ret.y);
      this.overlayGfx.moveTo(ret.x, ret.y - 34);
      this.overlayGfx.lineTo(ret.x, ret.y - 16);
      this.overlayGfx.moveTo(ret.x, ret.y + 16);
      this.overlayGfx.lineTo(ret.x, ret.y + 34);
      this.overlayGfx.strokePath();
    }
    // ==================== TELEMETRY & SNAPSHOT ====================
    getStateSnapshot() {
      const lockedCount = this.beacons.filter((b) => b.locked).length;
      return {
        screen: this.screenState,
        mode: this.mode,
        score: this.score,
        lives: 3,
        rank: computeRank(this.score),
        waypointIndex: this.waypointIndex,
        ptaIndex: this.ptaIndex,
        lockedBeacons: lockedCount,
        totalBeacons: this.beacons.length,
        fixReady: this.fixReady,
        warping: this.warping,
        gwDetected: this.ptaGwDetected,
        tutorialStep: this.tutorialStep,
        activeConceptId: this.activeConceptId,
        player: {
          x: Math.round(this.estimatedX * 100) / 100,
          y: Math.round(this.estimatedY * 100) / 100,
          z: Math.round(this.estimatedZ)
        }
      };
    }
    getTutorialHint() {
      if (this.screenState !== "playing") return null;
      if (this.mode === "gps") {
        const lockedCount = this.beacons.filter((b) => b.locked).length;
        if (lockedCount === 0) {
          return "Step 1: Watch the glowing pulsar\u2019s white pulse needle. Tap LOCK BEACON (or Space) when it enters the gold sync zone!";
        }
        if (lockedCount < 4) {
          return `Step 2: Great lock! Select and lock the remaining millisecond pulsars (${lockedCount}/4 locked) to build your 3D fix.`;
        }
        if (!this.fixReady) {
          return "Step 3: Drag on the radar to move your ship into the golden ring overlap, and slide Z-Axis Depth until all 4 rings meet!";
        }
        return "Step 4: 3D Galactic GPS Fix locked! Press ENGAGE WARP JUMP to launch to the next stellar waypoint.";
      }
      if (this.ptaGwDetected) {
        return "Gravitational Wave signature confirmed! Orbiting Supermassive Black Hole Pair mapped.";
      }
      if (this.ptaSnrPct < 78) {
        return "Step 1: Slide the Frequency Filter (nHz) until the background noise drops and a gold/blue ripple pattern emerges.";
      }
      return "Step 2: Tap or drag on the sky map to center the reticle over the correlated ripple, then press LOCK GW SIGNATURE!";
    }
    buildSelectedResidualSeries() {
      const p = this.ptaPulsars[this.ptaSelectedPulsarId];
      if (!p) return [];
      const mission = PTA_MISSIONS[this.ptaIndex];
      const freqDiff = Math.abs(this.ptaFilterFreq - mission.targetFreqNhz);
      const clarity = Math.exp(-(freqDiff * freqDiff) / 2.2);
      const noiseSuppression = 1 - clarity * 0.82;
      const samples = [];
      for (let i = 0; i < 40; i++) {
        const t = this.simTime - (40 - i) * 0.08;
        const noise = Math.sin(t * p.noiseFreq + p.noisePhase) * p.noiseAmp * noiseSuppression;
        const gw = Math.sin(t * 2.6) * p.gwStrength * p.quadSign * (16 + clarity * 42);
        samples.push(noise + gw);
      }
      return samples;
    }
    emitTelemetry() {
      const wp = GPS_WAYPOINTS[this.waypointIndex];
      const ptaMission = PTA_MISSIONS[this.ptaIndex];
      const selectedP = this.ptaPulsars[this.ptaSelectedPulsarId];
      const telemetry = {
        snapshot: this.getStateSnapshot(),
        mode: this.mode,
        waypointName: this.mode === "gps" ? wp.name : ptaMission.name,
        waypointSector: this.mode === "gps" ? wp.sector : "60-Pulsar All-Sky Array",
        waypointDistance: this.mode === "gps" ? wp.distanceLabel : `${ptaMission.distanceMly} Mly Target`,
        objective: this.mode === "gps" ? wp.objective : "Isolate the correlated nanohertz gravitational wave wobble.",
        beacons: this.beacons.map((b) => ({ ...b })),
        selectedBeaconIndex: this.selectedBeaconIndex,
        estimatedX: this.estimatedX,
        estimatedY: this.estimatedY,
        estimatedZ: this.estimatedZ,
        fixErrorKm: this.fixErrorKm,
        fixAccuracyPct: this.fixAccuracyPct,
        fixReady: this.fixReady,
        warping: this.warping,
        tutorialHint: this.getTutorialHint(),
        ptaMission,
        ptaFilterFreq: this.ptaFilterFreq,
        ptaSnrPct: this.ptaSnrPct,
        ptaAlignmentPct: this.ptaAlignmentPct,
        ptaCanLock: this.ptaCanLock,
        ptaSelectedPulsarName: selectedP ? `${selectedP.catalogName} (${selectedP.spinHz} Hz)` : "PSR Array",
        ptaSelectedResidualSeries: this.buildSelectedResidualSeries(),
        ptaGwDetected: this.ptaGwDetected
      };
      gameBus.emit("telemetry:update", telemetry);
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    root;
    scene;
    lastTelemetry = null;
    // Persistent DOM sections
    titleOverlay;
    hudTop;
    tutorialStrip;
    workspaceMid;
    dockEl;
    modalHost;
    toastEl;
    toastTimer = null;
    // Dynamic sub-elements to avoid rebuilding slider DOM while dragging
    currentDockMode = "none";
    oscCanvas = null;
    glossaryOpen = false;
    activeModalType = "none";
    constructor(root, scene) {
      this.root = root;
      this.scene = scene;
      this.titleOverlay = document.createElement("div");
      this.titleOverlay.className = "title-overlay";
      this.titleOverlay.innerHTML = `
      <div class="title-card">
        <div class="title-eyebrow">DEEP-SPACE ASTROPHYSICS SIMULATOR</div>
        <h1 class="title-heading">PULSAR BEACON <span>NAVIGATOR</span></h1>
        <p class="title-subtitle">
          Triangulate your spacecraft across the Milky Way using millisecond pulsar lighthouses,
          then analyze 60 cosmic clocks to detect gravitational waves from orbiting supermassive black holes.
        </p>
        <div class="title-cta-row">
          <button type="button" class="btn-gold" id="btn-launch-mission">LAUNCH MISSION</button>
          <div class="title-secondary-row">
            <button type="button" class="btn-obsidian" id="btn-start-pta">60-PULSAR ARRAY</button>
            <button type="button" class="btn-obsidian" id="btn-title-glossary">GLOSSARY</button>
          </div>
        </div>
      </div>
    `;
      this.hudTop = document.createElement("header");
      this.hudTop.className = "hud-top";
      this.hudTop.style.display = "none";
      this.hudTop.innerHTML = `
      <div class="hud-pill interactive">
        <div class="mission-title-block">
          <span class="mission-kicker" id="hud-kicker">GALACTIC GPS</span>
          <span class="mission-name" id="hud-mission-name">Proxima Relay</span>
        </div>
      </div>
      <div class="mode-tabs interactive" role="tablist" aria-label="Observatory Mode">
        <button type="button" class="mode-tab active" id="tab-gps">Galactic GPS</button>
        <button type="button" class="mode-tab" id="tab-pta">60-Pulsar PTA</button>
      </div>
      <div class="hud-actions interactive">
        <div class="hud-pill">
          <span class="stat-chip" id="hud-score">0 PTS</span>
        </div>
        <button type="button" class="icon-btn" id="btn-glossary" title="Astrophysics Glossary">GLOSSARY</button>
        <button type="button" class="icon-btn" id="btn-mute" title="Toggle Audio">SFX ON</button>
      </div>
    `;
      this.tutorialStrip = document.createElement("div");
      this.tutorialStrip.className = "tutorial-strip";
      this.tutorialStrip.style.display = "none";
      this.workspaceMid = document.createElement("div");
      this.workspaceMid.className = "workspace-middle";
      this.workspaceMid.style.display = "none";
      this.dockEl = document.createElement("aside");
      this.dockEl.className = "instrument-dock interactive";
      this.workspaceMid.appendChild(this.dockEl);
      this.modalHost = document.createElement("div");
      this.toastEl = document.createElement("div");
      this.toastEl.className = "toast-banner";
      this.toastEl.style.display = "none";
      this.root.append(
        this.hudTop,
        this.tutorialStrip,
        this.workspaceMid,
        this.titleOverlay,
        this.modalHost,
        this.toastEl
      );
      this.bindStaticButtons();
      this.bindBusEvents();
    }
    bindStaticButtons() {
      this.titleOverlay.querySelector("#btn-launch-mission")?.addEventListener("click", () => {
        this.scene.startMission("gps");
      });
      this.titleOverlay.querySelector("#btn-start-pta")?.addEventListener("click", () => {
        this.scene.startMission("pta");
      });
      this.titleOverlay.querySelector("#btn-title-glossary")?.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.playSfx("ui_click");
        this.openGlossaryModal();
      });
      this.hudTop.querySelector("#tab-gps")?.addEventListener("click", () => {
        this.scene.switchMode("gps");
      });
      this.hudTop.querySelector("#tab-pta")?.addEventListener("click", () => {
        this.scene.switchMode("pta");
      });
      this.hudTop.querySelector("#btn-glossary")?.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        this.openGlossaryModal();
      });
      this.hudTop.querySelector("#btn-mute")?.addEventListener("click", () => {
        const muted = gameAudio.toggleMute();
        this.updateMuteLabel(muted);
      });
    }
    bindBusEvents() {
      gameBus.on("telemetry:update", (telemetry) => {
        this.lastTelemetry = telemetry;
        this.renderTelemetry(telemetry);
      });
      gameBus.on("concept:show", (conceptId) => {
        this.openConceptModal(conceptId);
      });
      gameBus.on("discovery:show", (payload) => {
        this.openDiscoveryModal(payload);
      });
      gameBus.on("toast:show", (message) => {
        this.showToast(message);
      });
      gameBus.on("audio:muteChanged", (muted) => {
        this.updateMuteLabel(muted);
      });
    }
    updateMuteLabel(muted) {
      const btn = this.hudTop.querySelector("#btn-mute");
      if (btn) btn.textContent = muted ? "MUTED" : "SFX ON";
    }
    showToast(message) {
      this.toastEl.textContent = message;
      this.toastEl.style.display = "block";
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.style.display = "none";
        this.toastTimer = null;
      }, 2800);
    }
    renderTelemetry(t) {
      const isPlaying = t.snapshot.screen === "playing";
      const modalBlocking = this.isModalOpen();
      this.titleOverlay.style.display = isPlaying || modalBlocking ? "none" : "flex";
      this.hudTop.style.display = isPlaying && !modalBlocking ? "flex" : "none";
      this.workspaceMid.style.display = isPlaying && !modalBlocking ? "flex" : "none";
      if (!isPlaying || modalBlocking) {
        this.tutorialStrip.style.display = "none";
        return;
      }
      const kickerEl = this.hudTop.querySelector("#hud-kicker");
      const nameEl = this.hudTop.querySelector("#hud-mission-name");
      const scoreEl = this.hudTop.querySelector("#hud-score");
      const tabGps = this.hudTop.querySelector("#tab-gps");
      const tabPta = this.hudTop.querySelector("#tab-pta");
      if (kickerEl) kickerEl.textContent = `${t.waypointSector} \u2022 ${t.waypointDistance}`;
      if (nameEl) nameEl.textContent = t.waypointName;
      if (scoreEl) scoreEl.textContent = `${t.snapshot.score} PTS`;
      tabGps?.classList.toggle("active", t.mode === "gps");
      tabPta?.classList.toggle("active", t.mode === "pta");
      if (t.tutorialHint && !t.warping) {
        this.tutorialStrip.style.display = "block";
        this.tutorialStrip.innerHTML = `<strong>GUIDANCE:</strong> ${t.tutorialHint}`;
      } else {
        this.tutorialStrip.style.display = "none";
      }
      if (this.currentDockMode !== t.mode) {
        this.buildInstrumentDock(t.mode);
      }
      if (t.mode === "gps") {
        this.updateGpsDock(t);
      } else {
        this.updatePtaDock(t);
      }
    }
    buildInstrumentDock(mode) {
      this.currentDockMode = mode;
      this.oscCanvas = null;
      if (mode === "gps") {
        this.dockEl.innerHTML = `
        <div class="panel-header">
          <span class="panel-title">4-Pulsar Triangulation</span>
          <span class="panel-sub" id="gps-lock-count">0/4 LOCKED</span>
        </div>
        <div class="beacon-grid" id="gps-beacon-grid"></div>
        <div class="phase-meter-box">
          <div class="slider-label-row">
            <span id="gps-selected-label" style="font-size:12px;color:#F5C542;">PSR J0437-4715</span>
            <span class="panel-sub">PULSE SYNC</span>
          </div>
          <div class="phase-bar-track">
            <div class="phase-bar-zone" id="gps-sync-zone"></div>
            <div class="phase-bar-needle" id="gps-sync-needle"></div>
          </div>
          <button type="button" class="btn-gold" id="btn-lock-beacon">LOCK BEACON</button>
        </div>
        <div class="slider-group">
          <div class="slider-label-row">
            <span>Z-Axis Depth (Altitude)</span>
            <span class="slider-val" id="gps-z-val">0 ly</span>
          </div>
          <input type="range" class="gold-slider" id="slider-z-depth" min="-100" max="100" step="1" value="0" />
        </div>
        <div class="readout-grid">
          <div class="readout-cell">
            <div class="readout-label">3D Fix Accuracy</div>
            <div class="readout-value gold" id="gps-fix-acc">0%</div>
          </div>
          <div class="readout-cell">
            <div class="readout-label">Position Error</div>
            <div class="readout-value" id="gps-fix-err">--- km</div>
          </div>
        </div>
        <button type="button" class="btn-gold" id="btn-warp-jump" disabled>ENGAGE WARP JUMP</button>
      `;
        const zSlider = this.dockEl.querySelector("#slider-z-depth");
        zSlider?.addEventListener("input", () => {
          this.scene.setEstimatedZ(Number(zSlider.value));
        });
        this.dockEl.querySelector("#btn-lock-beacon")?.addEventListener("click", () => {
          this.scene.lockSelectedBeacon();
        });
        this.dockEl.querySelector("#btn-warp-jump")?.addEventListener("click", () => {
          this.scene.triggerWarp();
        });
      } else {
        this.dockEl.innerHTML = `
        <div class="panel-header">
          <span class="panel-title">60-Pulsar Timing Array</span>
          <span class="panel-sub">GW DETECTOR</span>
        </div>
        <div class="slider-group">
          <div class="slider-label-row">
            <span>Frequency Filter</span>
            <span class="slider-val" id="pta-freq-val">4.0 nHz</span>
          </div>
          <input type="range" class="gold-slider" id="slider-pta-freq" min="2" max="16" step="0.1" value="4" />
        </div>
        <div class="readout-grid">
          <div class="readout-cell">
            <div class="readout-label">Signal-to-Noise</div>
            <div class="readout-value gold" id="pta-snr-val">0%</div>
          </div>
          <div class="readout-cell">
            <div class="readout-label">Source Match</div>
            <div class="readout-value" id="pta-align-val">0%</div>
          </div>
        </div>
        <div class="oscilloscope-wrap">
          <div class="slider-label-row" style="margin-bottom:4px;">
            <span style="font-size:11px;color:#A9B2C4;" id="pta-osc-name">PSR Residual</span>
            <span style="font-size:11px;color:#F5C542;">\xB150 ns</span>
          </div>
          <canvas class="oscilloscope-canvas" id="pta-osc-canvas" width="260" height="64"></canvas>
        </div>
        <button type="button" class="btn-gold" id="btn-lock-gw" disabled>LOCK GW SIGNATURE</button>
      `;
        this.oscCanvas = this.dockEl.querySelector("#pta-osc-canvas");
        const freqSlider = this.dockEl.querySelector("#slider-pta-freq");
        freqSlider?.addEventListener("input", () => {
          this.scene.setPtaFilterFreq(Number(freqSlider.value));
        });
        this.dockEl.querySelector("#btn-lock-gw")?.addEventListener("click", () => {
          this.scene.lockGwSignature();
        });
      }
    }
    updateGpsDock(t) {
      const lockCountEl = this.dockEl.querySelector("#gps-lock-count");
      if (lockCountEl) {
        lockCountEl.textContent = `${t.snapshot.lockedBeacons}/${t.snapshot.totalBeacons} LOCKED`;
      }
      const grid = this.dockEl.querySelector("#gps-beacon-grid");
      if (grid) {
        if (grid.children.length !== t.beacons.length) {
          grid.innerHTML = "";
          t.beacons.forEach((b, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "beacon-slot";
            btn.dataset.idx = String(idx);
            btn.innerHTML = `
            <span class="beacon-slot-name">${b.catalogName.replace("PSR ", "")}</span>
            <span class="beacon-slot-meta"><span>${b.spinHz} Hz</span><span class="status-tag">OPEN</span></span>
          `;
            btn.addEventListener("click", () => this.scene.selectBeacon(idx));
            grid.appendChild(btn);
          });
        }
        t.beacons.forEach((b, idx) => {
          const slot = grid.children[idx];
          if (!slot) return;
          slot.classList.toggle("selected", idx === t.selectedBeaconIndex);
          slot.classList.toggle("locked", b.locked);
          const nameSpan = slot.querySelector(".beacon-slot-name");
          const statusSpan = slot.querySelector(".status-tag");
          if (nameSpan) nameSpan.textContent = b.catalogName.replace("PSR ", "");
          if (statusSpan) statusSpan.textContent = b.locked ? "LOCKED" : "SYNC";
        });
      }
      const activeBeacon = t.beacons[t.selectedBeaconIndex];
      const wp = GPS_WAYPOINTS[t.snapshot.waypointIndex];
      const selLabel = this.dockEl.querySelector("#gps-selected-label");
      const zoneEl = this.dockEl.querySelector("#gps-sync-zone");
      const needleEl = this.dockEl.querySelector("#gps-sync-needle");
      const lockBtn = this.dockEl.querySelector("#btn-lock-beacon");
      if (activeBeacon && wp) {
        if (selLabel) selLabel.textContent = `${activeBeacon.catalogName} \u2022 ${activeBeacon.spinHz} Hz`;
        if (zoneEl) {
          const leftPct = (activeBeacon.targetPhase - wp.lockWindow) * 100;
          const widthPct = wp.lockWindow * 200;
          zoneEl.style.left = `${leftPct}%`;
          zoneEl.style.width = `${widthPct}%`;
        }
        if (needleEl) {
          needleEl.style.left = `${activeBeacon.phase * 100}%`;
        }
        if (lockBtn) {
          const allLocked = t.snapshot.lockedBeacons === t.snapshot.totalBeacons;
          lockBtn.disabled = allLocked || t.warping;
          lockBtn.textContent = allLocked ? "ALL 4 BEACONS LOCKED" : activeBeacon.locked ? "SELECT NEXT BEACON" : "LOCK BEACON";
        }
      }
      const zSlider = this.dockEl.querySelector("#slider-z-depth");
      const zVal = this.dockEl.querySelector("#gps-z-val");
      if (zSlider && document.activeElement !== zSlider) {
        zSlider.value = String(Math.round(t.estimatedZ));
      }
      if (zVal) {
        const sign = t.estimatedZ > 0 ? "+" : "";
        zVal.textContent = `${sign}${Math.round(t.estimatedZ)} ly`;
      }
      const accEl = this.dockEl.querySelector("#gps-fix-acc");
      const errEl = this.dockEl.querySelector("#gps-fix-err");
      const warpBtn = this.dockEl.querySelector("#btn-warp-jump");
      if (accEl) {
        accEl.textContent = `${t.fixAccuracyPct}%`;
        accEl.className = `readout-value ${t.fixReady ? "good" : "gold"}`;
      }
      if (errEl) {
        errEl.textContent = `${t.fixErrorKm} km`;
        errEl.className = `readout-value ${t.fixReady ? "good" : ""}`;
      }
      if (warpBtn) {
        warpBtn.disabled = !t.fixReady || t.warping;
        warpBtn.textContent = t.warping ? "WARPING..." : "ENGAGE WARP JUMP";
      }
    }
    updatePtaDock(t) {
      const freqSlider = this.dockEl.querySelector("#slider-pta-freq");
      const freqVal = this.dockEl.querySelector("#pta-freq-val");
      const snrEl = this.dockEl.querySelector("#pta-snr-val");
      const alignEl = this.dockEl.querySelector("#pta-align-val");
      const oscName = this.dockEl.querySelector("#pta-osc-name");
      const lockBtn = this.dockEl.querySelector("#btn-lock-gw");
      if (freqSlider && document.activeElement !== freqSlider) {
        freqSlider.value = t.ptaFilterFreq.toFixed(1);
      }
      if (freqVal) freqVal.textContent = `${t.ptaFilterFreq.toFixed(1)} nHz`;
      if (snrEl) {
        snrEl.textContent = `${t.ptaSnrPct}%`;
        snrEl.className = `readout-value ${t.ptaSnrPct >= 78 ? "good" : "gold"}`;
      }
      if (alignEl) {
        alignEl.textContent = `${t.ptaAlignmentPct}%`;
        alignEl.className = `readout-value ${t.ptaAlignmentPct >= 70 ? "good" : ""}`;
      }
      if (oscName) oscName.textContent = t.ptaSelectedPulsarName;
      if (lockBtn) {
        lockBtn.disabled = !t.ptaCanLock;
        lockBtn.textContent = t.ptaGwDetected ? "GW SIGNATURE MAPPED" : "LOCK GW SIGNATURE";
      }
      if (this.oscCanvas) {
        const ctx = this.oscCanvas.getContext("2d");
        if (ctx) {
          const cw = this.oscCanvas.width;
          const ch = this.oscCanvas.height;
          ctx.clearRect(0, 0, cw, ch);
          ctx.strokeStyle = "rgba(245, 197, 66, 0.25)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, ch / 2);
          ctx.lineTo(cw, ch / 2);
          ctx.stroke();
          const series = t.ptaSelectedResidualSeries;
          if (series.length > 1) {
            ctx.strokeStyle = t.ptaSnrPct >= 78 ? "#7BF1A8" : "#F5C542";
            ctx.lineWidth = 2;
            ctx.beginPath();
            series.forEach((val, idx) => {
              const x = idx / (series.length - 1) * cw;
              const y = ch / 2 - val / 55 * (ch * 0.44);
              if (idx === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            });
            ctx.stroke();
          }
        }
      }
    }
    // ==================== EDUCATIONAL MODALS ====================
    openConceptModal(conceptId) {
      const brief = CONCEPT_BRIEFS[conceptId];
      if (!brief) return;
      this.activeModalType = "concept";
      this.scene.setConceptActive(conceptId);
      let activeTermId = brief.keyTermIds[0] ?? "";
      const renderModal = () => {
        const term = getGlossaryTerm(activeTermId);
        const chipsHtml = brief.keyTermIds.map((id) => {
          const gt = getGlossaryTerm(id);
          if (!gt) return "";
          return `<button type="button" class="term-chip ${id === activeTermId ? "active" : ""}" data-term-id="${id}">${gt.term}</button>`;
        }).join("");
        this.modalHost.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card" role="dialog" aria-modal="true">
            <div class="modal-badge">${brief.badge}</div>
            <h2 class="modal-title">${brief.title}</h2>
            <p class="modal-body">${brief.summary}</p>
            <div class="real-world-box">
              <strong>Real-World Astrophysics</strong>
              ${brief.realWorldConnection}
            </div>
            <div>
              <div class="readout-label" style="margin-bottom:6px;">Tap a term for plain-language definition:</div>
              <div class="term-chip-row">${chipsHtml}</div>
            </div>
            ${term ? `<div class="inline-def-box">
                    <strong style="color:#FFD700;">${term.term}:</strong> ${term.shortDef}
                    <div class="analogy"><em>Think of it like this:</em> ${term.kidFriendlyAnalogy}</div>
                  </div>` : ""}
            <div class="modal-footer">
              <button type="button" class="btn-gold" id="btn-concept-continue">BEGIN NAVIGATION</button>
            </div>
          </div>
        </div>
      `;
        this.modalHost.querySelectorAll(".term-chip").forEach((chip) => {
          chip.addEventListener("click", () => {
            gameAudio.playSfx("ui_click");
            activeTermId = chip.dataset.termId ?? "";
            renderModal();
          });
        });
        this.modalHost.querySelector("#btn-concept-continue")?.addEventListener("click", () => {
          gameAudio.playSfx("ui_click");
          this.closeModal();
        });
      };
      renderModal();
    }
    openGlossaryModal() {
      this.glossaryOpen = true;
      this.activeModalType = "glossary";
      if (this.lastTelemetry) this.renderTelemetry(this.lastTelemetry);
      const itemsHtml = GLOSSARY_TERMS.map(
        (t) => `
        <div class="glossary-item">
          <h4>${t.term}</h4>
          <p>${t.shortDef}</p>
          <p style="color:#F5C542;font-size:13px;"><em>Analogy:</em> ${t.kidFriendlyAnalogy}</p>
          <div class="fact"><strong>Real-World Science:</strong> ${t.realWorldFact}</div>
        </div>
      `
      ).join("");
      this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-badge">K\u201312 ASTROPHYSICS GLOSSARY</div>
          <h2 class="modal-title">Cosmic Navigation Dictionary</h2>
          <div class="glossary-list">${itemsHtml}</div>
          <div class="modal-footer">
            <button type="button" class="btn-gold" id="btn-close-glossary">CLOSE GLOSSARY</button>
          </div>
        </div>
      </div>
    `;
      this.modalHost.querySelector("#btn-close-glossary")?.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        this.closeModal();
      });
    }
    openDiscoveryModal(payload) {
      this.activeModalType = "discovery";
      const statsHtml = payload.stats.map(
        (s) => `
          <div class="readout-cell">
            <div class="readout-label">${s.label}</div>
            <div class="readout-value gold">${s.value}</div>
          </div>
        `
      ).join("");
      this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-badge">${payload.badge}</div>
          <h2 class="modal-title">${payload.title}</h2>
          <p class="modal-body">${payload.body}</p>
          <div class="readout-grid">${statsHtml}</div>
          <div class="modal-footer">
            <button type="button" class="btn-gold" id="btn-discovery-next">${payload.ctaLabel}</button>
          </div>
        </div>
      </div>
    `;
      this.modalHost.querySelector("#btn-discovery-next")?.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        this.closeModal();
        payload.onContinue();
      });
    }
    closeModal() {
      this.modalHost.innerHTML = "";
      this.glossaryOpen = false;
      this.activeModalType = "none";
      this.scene.setConceptActive(null);
      if (this.lastTelemetry) {
        this.renderTelemetry(this.lastTelemetry);
      }
    }
    isModalOpen() {
      return this.activeModalType !== "none" || this.glossaryOpen;
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void gameAudio.preload();
    const radarScene = new RadarScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0B0D12",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [radarScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    const uiRoot = document.getElementById("ui-root");
    let hud = null;
    if (uiRoot) {
      hud = new HudController(uiRoot, radarScene);
    }
    window.game = {
      get state() {
        return radarScene.getStateSnapshot();
      },
      sim(seconds) {
        radarScene.sim(seconds);
      },
      pause() {
        radarScene.setPaused(true);
      },
      resume() {
        radarScene.setPaused(false);
      },
      startMission(mode) {
        radarScene.startMission(mode ?? "gps");
      },
      switchMode(mode) {
        radarScene.switchMode(mode);
      },
      dismissModal() {
        hud?.closeModal();
      },
      lockSelectedBeacon() {
        radarScene.lockSelectedBeacon();
      },
      triggerWarp() {
        radarScene.triggerWarp();
      },
      lockGwSignature() {
        radarScene.lockGwSignature();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUMzd045aC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZXZlbnRzLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmVzL1JhZGFyU2NlbmUudHMiLCAiLi4vc3JjL2RhdGEvY3VycmljdWx1bS50cyIsICIuLi9zcmMvc3RvcmFnZS50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBSYWRhclNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvUmFkYXJTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHsgR2FtZU1vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBidW5kbGVkIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIFBoYXNlciBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICAvLyBLaWNrIG9mZiBhdWRpbyBhc3NldCBwcmVsb2FkaW5nIGluIGJhY2tncm91bmRcbiAgdm9pZCBnYW1lQXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHJhZGFyU2NlbmUgPSBuZXcgUmFkYXJTY2VuZSgpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMEIwRDEyJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3JhZGFyU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZShQaGFzZXIuQ29yZS5FdmVudHMuUkVBRFksICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgbGV0IGh1ZDogSHVkQ29udHJvbGxlciB8IG51bGwgPSBudWxsO1xuICBpZiAodWlSb290KSB7XG4gICAgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIodWlSb290LCByYWRhclNjZW5lKTtcbiAgfVxuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIGRlYnVnICYgcGxheXRlc3QgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiByYWRhclNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHJhZGFyU2NlbmUuc2ltKHNlY29uZHMpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICByYWRhclNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHJhZGFyU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0TWlzc2lvbihtb2RlPzogR2FtZU1vZGUpIHtcbiAgICAgIHJhZGFyU2NlbmUuc3RhcnRNaXNzaW9uKG1vZGUgPz8gJ2dwcycpO1xuICAgIH0sXG4gICAgc3dpdGNoTW9kZShtb2RlOiBHYW1lTW9kZSkge1xuICAgICAgcmFkYXJTY2VuZS5zd2l0Y2hNb2RlKG1vZGUpO1xuICAgIH0sXG4gICAgZGlzbWlzc01vZGFsKCkge1xuICAgICAgaHVkPy5jbG9zZU1vZGFsKCk7XG4gICAgfSxcbiAgICBsb2NrU2VsZWN0ZWRCZWFjb24oKSB7XG4gICAgICByYWRhclNjZW5lLmxvY2tTZWxlY3RlZEJlYWNvbigpO1xuICAgIH0sXG4gICAgdHJpZ2dlcldhcnAoKSB7XG4gICAgICByYWRhclNjZW5lLnRyaWdnZXJXYXJwKCk7XG4gICAgfSxcbiAgICBsb2NrR3dTaWduYXR1cmUoKSB7XG4gICAgICByYWRhclNjZW5lLmxvY2tHd1NpZ25hdHVyZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVNb2RlLCBHYW1lU3RhdGVTbmFwc2hvdCwgUHRhTWlzc2lvbiwgUHVsc2FyQmVhY29uRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZFRlbGVtZXRyeSB7XG4gIHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdDtcbiAgbW9kZTogR2FtZU1vZGU7XG4gIHdheXBvaW50TmFtZTogc3RyaW5nO1xuICB3YXlwb2ludFNlY3Rvcjogc3RyaW5nO1xuICB3YXlwb2ludERpc3RhbmNlOiBzdHJpbmc7XG4gIG9iamVjdGl2ZTogc3RyaW5nO1xuICBiZWFjb25zOiBQdWxzYXJCZWFjb25EYXRhW107XG4gIHNlbGVjdGVkQmVhY29uSW5kZXg6IG51bWJlcjtcbiAgZXN0aW1hdGVkWDogbnVtYmVyO1xuICBlc3RpbWF0ZWRZOiBudW1iZXI7XG4gIGVzdGltYXRlZFo6IG51bWJlcjtcbiAgZml4RXJyb3JLbTogbnVtYmVyO1xuICBmaXhBY2N1cmFjeVBjdDogbnVtYmVyO1xuICBmaXhSZWFkeTogYm9vbGVhbjtcbiAgd2FycGluZzogYm9vbGVhbjtcbiAgdHV0b3JpYWxIaW50OiBzdHJpbmcgfCBudWxsO1xuICAvLyBQVEEgdGVsZW1ldHJ5XG4gIHB0YU1pc3Npb246IFB0YU1pc3Npb247XG4gIHB0YUZpbHRlckZyZXE6IG51bWJlcjtcbiAgcHRhU25yUGN0OiBudW1iZXI7XG4gIHB0YUFsaWdubWVudFBjdDogbnVtYmVyO1xuICBwdGFDYW5Mb2NrOiBib29sZWFuO1xuICBwdGFTZWxlY3RlZFB1bHNhck5hbWU6IHN0cmluZztcbiAgcHRhU2VsZWN0ZWRSZXNpZHVhbFNlcmllczogbnVtYmVyW107XG4gIHB0YUd3RGV0ZWN0ZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZUV2ZW50cyB7XG4gICd0ZWxlbWV0cnk6dXBkYXRlJzogKHRlbGVtZXRyeTogSHVkVGVsZW1ldHJ5KSA9PiB2b2lkO1xuICAnY29uY2VwdDpzaG93JzogKGNvbmNlcHRJZDogc3RyaW5nKSA9PiB2b2lkO1xuICAnZGlzY292ZXJ5OnNob3cnOiAocGF5bG9hZDoge1xuICAgIGJhZGdlOiBzdHJpbmc7XG4gICAgdGl0bGU6IHN0cmluZztcbiAgICBib2R5OiBzdHJpbmc7XG4gICAgc3RhdHM6IEFycmF5PHsgbGFiZWw6IHN0cmluZzsgdmFsdWU6IHN0cmluZyB9PjtcbiAgICBjdGFMYWJlbDogc3RyaW5nO1xuICAgIG9uQ29udGludWU6ICgpID0+IHZvaWQ7XG4gIH0pID0+IHZvaWQ7XG4gICd0b2FzdDpzaG93JzogKG1lc3NhZ2U6IHN0cmluZywga2luZD86ICdnb2xkJyB8ICdpbmZvJyB8ICd3YXJuJykgPT4gdm9pZDtcbiAgJ2F1ZGlvOm11dGVDaGFuZ2VkJzogKG11dGVkOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgZ2FtZUJ1cyA9IG5ldyBFdmVudEVtaXR0ZXI8R2FtZUV2ZW50cz4oKTtcbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGdhbWVCdXMgfSBmcm9tICcuL2V2ZW50cyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2NoaW1lX2xvY2snXG4gIHwgJ3VpX2NsaWNrJ1xuICB8ICdwdWxzYXJfdGljaydcbiAgfCAnd2FycF9qdW1wJ1xuICB8ICdnd19kZXRlY3QnXG4gIHwgJ3R1dG9yaWFsX2NoaW1lJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ21fY29zbWljOiAnYXNzZXRzL2F1ZGlvL2Nvc21pY19hbWJpZW50Lm1wMycsXG4gIGNoaW1lX2xvY2s6ICdhc3NldHMvYXVkaW8vY2hpbWVfbG9jay53YXYnLFxuICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxuICBwdWxzYXJfdGljazogJ2Fzc2V0cy9hdWRpby9wdWxzYXJfdGljay53YXYnLFxuICB3YXJwX2p1bXA6ICdhc3NldHMvYXVkaW8vd2FycF9qdW1wLndhdicsXG4gIGd3X2RldGVjdDogJ2Fzc2V0cy9hdWRpby9nd19kZXRlY3Qud2F2JyxcbiAgdHV0b3JpYWxfY2hpbWU6ICdhc3NldHMvYXVkaW8vdHV0b3JpYWxfY2hpbWUud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdwdWxzYXJfbmF2X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEdyYWNlZnVsbHkgaWdub3JlIGF1ZGlvIGxvYWQgaXNzdWVzIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ21fY29zbWljJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuNDIsIGZhZGVNczogMTIwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGdhbWVCdXMuZW1pdCgnYXVkaW86bXV0ZUNoYW5nZWQnLCBtdXRlZCk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgZ2FtZUF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIEdQU19XQVlQT0lOVFMsXG4gIFBUQV9NSVNTSU9OUyxcbiAgY29tcHV0ZVJhbmssXG59IGZyb20gJy4uL2RhdGEvY3VycmljdWx1bSc7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBnYW1lQnVzLCB0eXBlIEh1ZFRlbGVtZXRyeSB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQge1xuICBERUZBVUxUX1NBVkUsXG4gIGJpbmROYXZpZ2F0b3JBdXRvU2F2ZSxcbiAgbG9hZE5hdmlnYXRvclNhdmUsXG4gIHNhdmVOYXZpZ2F0b3JQcm9ncmVzcyxcbn0gZnJvbSAnLi4vc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIEdhbWVNb2RlLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUHRhUHVsc2FyLFxuICBQdWxzYXJCZWFjb25EYXRhLFxuICBTYXZlRGF0YSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUmlwcGxlRWZmZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGluZVdpZHRoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBXYXJwU3RyZWFrIHtcbiAgYW5nbGU6IG51bWJlcjtcbiAgZGlzdDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBsZW5ndGg6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEJhY2tncm91bmRTdGFyIHtcbiAgbng6IG51bWJlcjtcbiAgbnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBiYXNlQWxwaGE6IG51bWJlcjtcbiAgdHdpbmtsZVNwZWVkOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBSYWRhclNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgLy8gQ29yZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlblN0YXRlOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiBHYW1lTW9kZSA9ICdncHMnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSB3YXlwb2ludEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBwdGFJbmRleCA9IDA7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgcHJpdmF0ZSB1bnN1YkF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVDb25jZXB0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIFJhZGFyIGxheW91dFxuICBwcml2YXRlIHJhZGFyQ3ggPSA0ODA7XG4gIHByaXZhdGUgcmFkYXJDeSA9IDM2MDtcbiAgcHJpdmF0ZSByYWRhclJhZGl1cyA9IDI1MDtcbiAgcHJpdmF0ZSBzd2VlcEFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBsYXN0VGlja1RpbWUgPSAwO1xuXG4gIC8vIE1vZGUgMTogR2FsYWN0aWMgR1BTXG4gIHByaXZhdGUgYmVhY29uczogUHVsc2FyQmVhY29uRGF0YVtdID0gW107XG4gIHByaXZhdGUgc2VsZWN0ZWRCZWFjb25JbmRleCA9IDA7XG4gIHByaXZhdGUgZXN0aW1hdGVkWCA9IDA7XG4gIHByaXZhdGUgZXN0aW1hdGVkWSA9IDA7XG4gIHByaXZhdGUgZXN0aW1hdGVkWiA9IDA7XG4gIHByaXZhdGUgZml4RXJyb3JLbSA9IDk5OTtcbiAgcHJpdmF0ZSBmaXhBY2N1cmFjeVBjdCA9IDA7XG4gIHByaXZhdGUgZml4UmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBmaXhSZWFkeUNlbGVicmF0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3YXJwaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgd2FycFRpbWVyID0gMDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwOyAvLyAwOiBsb2NrIGJlYWNvbiAxLCAxOiBsb2NrIHJlbWFpbmluZyBiZWFjb25zLCAyOiBhbGlnbiAzRCBmaXgsIDM6IHdhcnAganVtcCwgNDogY29tcGxldGVcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nQ3JhZnQgPSBmYWxzZTtcblxuICAvLyBNb2RlIDI6IDYwLVB1bHNhciBUaW1pbmcgQXJyYXlcbiAgcHJpdmF0ZSBwdGFQdWxzYXJzOiBQdGFQdWxzYXJbXSA9IFtdO1xuICBwcml2YXRlIHB0YUZpbHRlckZyZXEgPSA0LjA7XG4gIHByaXZhdGUgcHRhUmV0aWNsZVggPSAwO1xuICBwcml2YXRlIHB0YVJldGljbGVZID0gMDtcbiAgcHJpdmF0ZSBwdGFTZWxlY3RlZFB1bHNhcklkID0gMDtcbiAgcHJpdmF0ZSBwdGFTbnJQY3QgPSAwO1xuICBwcml2YXRlIHB0YUFsaWdubWVudFBjdCA9IDA7XG4gIHByaXZhdGUgcHRhQ2FuTG9jayA9IGZhbHNlO1xuICBwcml2YXRlIHB0YUd3RGV0ZWN0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwdGFEZXRlY3RBbmltVGltZXIgPSAwO1xuXG4gIC8vIFZpc3VhbCBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdGFyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJhZGFyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG92ZXJsYXlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYmVhY29uU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBiZWFjb25MYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBjcmFmdFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzbWJoU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJpcHBsZXM6IFJpcHBsZUVmZmVjdFtdID0gW107XG4gIHByaXZhdGUgd2FycFN0cmVha3M6IFdhcnBTdHJlYWtbXSA9IFtdO1xuICBwcml2YXRlIGJnU3RhcnM6IEJhY2tncm91bmRTdGFyW10gPSBbXTtcblxuICAvLyBUZWxlbWV0cnkgZW1pdCB0aHJvdHRsaW5nXG4gIHByaXZhdGUgdGVsZW1ldHJ5QWNjdW0gPSAwO1xuICBwcml2YXRlIGtleXM/OiB7XG4gICAgdXA6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgZG93bjogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBsZWZ0OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHJpZ2h0OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHc6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgYTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBzOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGQ6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgc3BhY2U6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgb25lOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHR3bzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICB0aHJlZTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBmb3VyOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICB9O1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlciA9ICgpID0+IHRoaXMubGF5b3V0U2NlbmUoKTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1JhZGFyU2NlbmUnIH0pO1xuICB9XG5cbiAgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgICB0aGlzLm1vZGUgPSAnZ3BzJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLndheXBvaW50SW5kZXggPSAwO1xuICAgIHRoaXMucHRhSW5kZXggPSAwO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gbnVsbDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMud2FycGluZyA9IGZhbHNlO1xuICAgIHRoaXMud2FycFRpbWVyID0gMDtcbiAgICB0aGlzLmZpeFJlYWR5ID0gZmFsc2U7XG4gICAgdGhpcy5maXhSZWFkeUNlbGVicmF0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnB0YUd3RGV0ZWN0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5yaXBwbGVzID0gW107XG4gICAgdGhpcy53YXJwU3RyZWFrcyA9IFtdO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdkZWVwX3NwYWNlX2JnJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnZGVlcF9zcGFjZV9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvZGVlcF9zcGFjZV9iZy5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc3BhY2VjcmFmdCcpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NwYWNlY3JhZnQnLCAnYXNzZXRzL3Nwcml0ZXMvc3BhY2VjcmFmdC5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygncHVsc2FyX2JlYWNvbicpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ3B1bHNhcl9iZWFjb24nLCAnYXNzZXRzL3Nwcml0ZXMvcHVsc2FyX2JlYWNvbi5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc21iaF9iaW5hcnknKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdzbWJoX2JpbmFyeScsICdhc3NldHMvc3ByaXRlcy9zbWJoX2JpbmFyeS5wbmcnKTtcbiAgICB9XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLndhcnBpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnJpcHBsZXMgPSBbXTtcbiAgICB0aGlzLndhcnBTdHJlYWtzID0gW107XG5cbiAgICAvLyBTZWVkIGJhY2tncm91bmQgc3RhcnNcbiAgICB0aGlzLmJnU3RhcnMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg1OyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSAoaSAqIDE2ODA3KSAlIDIxNDc0ODM2NDc7XG4gICAgICB0aGlzLmJnU3RhcnMucHVzaCh7XG4gICAgICAgIG54OiAoKHMgKiAwLjAwMDEzKSAlIDEpLFxuICAgICAgICBueTogKCgocyAqIDAuMDAwMzcpICsgaSAqIDAuMTkpICUgMSksXG4gICAgICAgIHNpemU6IDAuOSArIChpICUgMykgKiAwLjU1LFxuICAgICAgICBiYXNlQWxwaGE6IDAuMjUgKyAoKGkgKiAxNykgJSA1NSkgLyAxMDAsXG4gICAgICAgIHR3aW5rbGVTcGVlZDogMS4xICsgKGkgJSA1KSAqIDAuMzUsXG4gICAgICAgIHBoYXNlOiBpICogMC43LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2RlZXBfc3BhY2VfYmcnKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLnN0YXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEpO1xuICAgIHRoaXMucmFkYXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuXG4gICAgdGhpcy5iZWFjb25TcHJpdGVzID0gW107XG4gICAgdGhpcy5iZWFjb25MYWJlbHMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdwdWxzYXJfYmVhY29uJylcbiAgICAgICAgLnNldERlcHRoKDQpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICBzcHJpdGUub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICAgIHBvaW50ZXIuZXZlbnQ/LnN0b3BQcm9wYWdhdGlvbj8uKCk7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycgfHwgdGhpcy5tb2RlICE9PSAnZ3BzJyB8fCB0aGlzLndhcnBpbmcpIHJldHVybjtcbiAgICAgICAgdGhpcy5oYW5kbGVCZWFjb25UYXAoaSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuYmVhY29uU3ByaXRlcy5wdXNoKHNwcml0ZSk7XG5cbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI0Y1QzU0MicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxMSwxMywxOCwwLjgyKScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA1LCB5OiAyIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgICB0aGlzLmJlYWNvbkxhYmVscy5wdXNoKGxibCk7XG4gICAgfVxuXG4gICAgdGhpcy5jcmFmdFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzcGFjZWNyYWZ0Jykuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5zbWJoU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnc21iaF9iaW5hcnknKVxuICAgICAgLnNldERlcHRoKDUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSlcbiAgICAgIC5zZXRBbHBoYSgwKTtcbiAgICB0aGlzLm92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuXG4gICAgLy8gSW5pdGlhbGl6ZSBib3RoIG1vZGVzJyBkYXRhXG4gICAgdGhpcy5sb2FkV2F5cG9pbnQoMCwgZmFsc2UpO1xuICAgIHRoaXMubG9hZFB0YU1pc3Npb24oMCwgZmFsc2UpO1xuXG4gICAgLy8gUG9pbnRlciBpbnRlcmFjdGlvbiBvbiByYWRhclxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMud2FycGluZyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHRJZCkgcmV0dXJuO1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmhhbmRsZVJhZGFyUG9pbnRlckRvd24ocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghcG9pbnRlci5pc0Rvd24gfHwgdGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMud2FycGluZyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHRJZCkgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ2dwcycgJiYgdGhpcy5pc0RyYWdnaW5nQ3JhZnQpIHtcbiAgICAgICAgdGhpcy51cGRhdGVFc3RpbWF0ZWRYWUZyb21TY3JlZW4ocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdwdGEnKSB7XG4gICAgICAgIHRoaXMudXBkYXRlUHRhUmV0aWNsZUZyb21TY3JlZW4ocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0RyYWdnaW5nQ3JhZnQgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmtleXMgPSB7XG4gICAgICAgIHVwOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVVApLFxuICAgICAgICBkb3duOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRE9XTiksXG4gICAgICAgIGxlZnQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5MRUZUKSxcbiAgICAgICAgcmlnaHQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5SSUdIVCksXG4gICAgICAgIHc6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKSxcbiAgICAgICAgYTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpLFxuICAgICAgICBzOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUyksXG4gICAgICAgIGQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5EKSxcbiAgICAgICAgc3BhY2U6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TUEFDRSksXG4gICAgICAgIG9uZTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLk9ORSksXG4gICAgICAgIHR3bzogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlRXTyksXG4gICAgICAgIHRocmVlOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVEhSRUUpLFxuICAgICAgICBmb3VyOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRk9VUiksXG4gICAgICB9O1xuXG4gICAgICB0aGlzLmtleXMuc3BhY2Uub24oJ2Rvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVDb25jZXB0SWQgfHwgdGhpcy53YXJwaW5nKSByZXR1cm47XG4gICAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdncHMnKSB7XG4gICAgICAgICAgaWYgKHRoaXMuZml4UmVhZHkpIHtcbiAgICAgICAgICAgIHRoaXMudHJpZ2dlcldhcnAoKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5sb2NrU2VsZWN0ZWRCZWFjb24oKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5sb2NrR3dTaWduYXR1cmUoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLmtleXMub25lLm9uKCdkb3duJywgKCkgPT4gdGhpcy5zZWxlY3RCZWFjb24oMCkpO1xuICAgICAgdGhpcy5rZXlzLnR3by5vbignZG93bicsICgpID0+IHRoaXMuc2VsZWN0QmVhY29uKDEpKTtcbiAgICAgIHRoaXMua2V5cy50aHJlZS5vbignZG93bicsICgpID0+IHRoaXMuc2VsZWN0QmVhY29uKDIpKTtcbiAgICAgIHRoaXMua2V5cy5mb3VyLm9uKCdkb3duJywgKCkgPT4gdGhpcy5zZWxlY3RCZWFjb24oMykpO1xuICAgIH1cblxuICAgIHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICBpZiAodGhpcy51bnN1YkF1dG9TYXZlKSB7XG4gICAgICAgIHRoaXMudW5zdWJBdXRvU2F2ZSgpO1xuICAgICAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gSHlkcmF0ZSBzYXZlZCBzdGF0ZSBhc3luY2hyb25vdXNseSAoa2VlcCBhY3RpdmUgcnVuIHNjb3JlIHNlcGFyYXRlIGZyb20gbGlmZXRpbWUgaGlnaFNjb3JlKVxuICAgIHZvaWQgbG9hZE5hdmlnYXRvclNhdmUoKS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgdGhpcy5zYXZlRGF0YSA9IHNhdmVkO1xuICAgICAgdGhpcy51bnN1YkF1dG9TYXZlID0gYmluZE5hdmlnYXRvckF1dG9TYXZlKCgpID0+IHRoaXMuc2F2ZURhdGEpO1xuICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBpbWFnZVxuICAgIGlmICh0aGlzLmJnSW1hZ2UgJiYgdGhpcy5iZ0ltYWdlLnRleHR1cmUpIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIHRoaXMuYmdJbWFnZS53aWR0aCwgaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICBjb25zdCBpc1BvcnRyYWl0UGhvbmUgPSB3IDw9IDY4MCAmJiBoID4gdztcbiAgICBjb25zdCBpc0NvbXBhY3RMYW5kc2NhcGUgPSBoIDw9IDQ0MCAmJiB3ID4gaDtcblxuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnJhZGFyQ3ggPSB3ICogMC41O1xuICAgICAgdGhpcy5yYWRhckN5ID0gaCAqIDAuNTtcbiAgICAgIHRoaXMucmFkYXJSYWRpdXMgPSBNYXRoLm1pbih3LCBoKSAqIDAuMzg7XG4gICAgfSBlbHNlIGlmIChpc1BvcnRyYWl0UGhvbmUpIHtcbiAgICAgIC8vIExlYXZlIHJvb20gZm9yIHRvcCBIVUQgYW5kIGJvdHRvbSBpbnN0cnVtZW50IGRvY2tcbiAgICAgIGNvbnN0IHRvcFBhZCA9IDExNjtcbiAgICAgIGNvbnN0IGJvdHRvbVBhZCA9IE1hdGgubWF4KDIyMCwgaCAqIDAuMzkpO1xuICAgICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCBoIC0gdG9wUGFkIC0gYm90dG9tUGFkKTtcbiAgICAgIHRoaXMucmFkYXJDeCA9IHcgKiAwLjU7XG4gICAgICB0aGlzLnJhZGFyQ3kgPSB0b3BQYWQgKyBhdmFpbEggKiAwLjU7XG4gICAgICB0aGlzLnJhZGFyUmFkaXVzID0gTWF0aC5taW4odyAqIDAuNDEsIGF2YWlsSCAqIDAuNDUpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBSaWdodC1oYW5kIGluc3RydW1lbnQgZG9ja1xuICAgICAgY29uc3QgZG9ja1cgPSBpc0NvbXBhY3RMYW5kc2NhcGUgPyAyNjAgOiB3IDw9IDg2MCA/IDI4MCA6IDMyMDtcbiAgICAgIGNvbnN0IHRvcFBhZCA9IGlzQ29tcGFjdExhbmRzY2FwZSA/IDU4IDogMTE2O1xuICAgICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjQwLCB3IC0gZG9ja1cgLSAyNCk7XG4gICAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyMDAsIGggLSB0b3BQYWQgLSAyMCk7XG4gICAgICB0aGlzLnJhZGFyQ3ggPSBhdmFpbFcgKiAwLjUgKyAxMjtcbiAgICAgIHRoaXMucmFkYXJDeSA9IHRvcFBhZCArIGF2YWlsSCAqIDAuNTtcbiAgICAgIHRoaXMucmFkYXJSYWRpdXMgPSBNYXRoLm1pbihhdmFpbFcgKiAwLjQyLCBhdmFpbEggKiAwLjQ1KTtcbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBQVUJMSUMgQ09OVFJPTFMgPT09PT09PT09PT09PT09PT09PT1cblxuICBwdWJsaWMgc3RhcnRNaXNzaW9uKG1vZGU6IEdhbWVNb2RlID0gJ2dwcycpOiB2b2lkIHtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICB0aGlzLnNjcmVlblN0YXRlID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuXG4gICAgaWYgKG1vZGUgPT09ICdncHMnKSB7XG4gICAgICB0aGlzLmxvYWRXYXlwb2ludCh0aGlzLndheXBvaW50SW5kZXgsIHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxvYWRQdGFNaXNzaW9uKHRoaXMucHRhSW5kZXgsIHRydWUpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzd2l0Y2hNb2RlKG1vZGU6IEdhbWVNb2RlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMud2FycGluZykgcmV0dXJuO1xuICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAncGxheWluZyc7XG4gICAgfVxuICAgIHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgICBpZiAobW9kZSA9PT0gJ2dwcycpIHtcbiAgICAgIHRoaXMubG9hZFdheXBvaW50KHRoaXMud2F5cG9pbnRJbmRleCwgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubG9hZFB0YU1pc3Npb24odGhpcy5wdGFJbmRleCwgdHJ1ZSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIHNldENvbmNlcHRBY3RpdmUoY29uY2VwdElkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBjb25jZXB0SWQ7XG4gICAgaWYgKGNvbmNlcHRJZCAmJiAhdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoY29uY2VwdElkKSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMucHVzaChjb25jZXB0SWQpO1xuICAgICAgdm9pZCBzYXZlTmF2aWdhdG9yUHJvZ3Jlc3ModGhpcy5zYXZlRGF0YSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHBhdXNlZDtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RCZWFjb24oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vZGUgIT09ICdncHMnIHx8IGluZGV4IDwgMCB8fCBpbmRleCA+PSB0aGlzLmJlYWNvbnMubGVuZ3RoKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZEJlYWNvbkluZGV4ID0gaW5kZXg7XG4gICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0RXN0aW1hdGVkWih6OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVzdGltYXRlZFogPSBQaGFzZXIuTWF0aC5DbGFtcCh6LCAtMTAwLCAxMDApO1xuICAgIHRoaXMuZXZhbHVhdGVHcHNGaXgoKTtcbiAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQdGFGaWx0ZXJGcmVxKGZyZXE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHRhRmlsdGVyRnJlcSA9IFBoYXNlci5NYXRoLkNsYW1wKGZyZXEsIDIuMCwgMTYuMCk7XG4gICAgdGhpcy5ldmFsdWF0ZVB0YVNpZ25hbCgpO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIGxvY2tTZWxlY3RlZEJlYWNvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kZSAhPT0gJ2dwcycgfHwgdGhpcy53YXJwaW5nKSByZXR1cm47XG4gICAgY29uc3QgYmVhY29uID0gdGhpcy5iZWFjb25zW3RoaXMuc2VsZWN0ZWRCZWFjb25JbmRleF07XG4gICAgaWYgKCFiZWFjb24pIHJldHVybjtcbiAgICBpZiAoYmVhY29uLmxvY2tlZCkge1xuICAgICAgLy8gQXV0by1zZWxlY3QgbmV4dCB1bmxvY2tlZCBiZWFjb25cbiAgICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLmJlYWNvbnMuZmluZEluZGV4KChiKSA9PiAhYi5sb2NrZWQpO1xuICAgICAgaWYgKG5leHRJZHggIT09IC0xKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRCZWFjb25JbmRleCA9IG5leHRJZHg7XG4gICAgICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHdwID0gR1BTX1dBWVBPSU5UU1t0aGlzLndheXBvaW50SW5kZXhdO1xuICAgIGNvbnN0IGRpZmYgPSB0aGlzLnBoYXNlRGlzdGFuY2UoYmVhY29uLnBoYXNlLCBiZWFjb24udGFyZ2V0UGhhc2UpO1xuICAgIGlmIChkaWZmIDw9IHdwLmxvY2tXaW5kb3cpIHtcbiAgICAgIGJlYWNvbi5sb2NrZWQgPSB0cnVlO1xuICAgICAgYmVhY29uLmxvY2tFcnJvciA9IGRpZmY7XG4gICAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQoMTIwICsgKDEgLSBkaWZmIC8gd3AubG9ja1dpbmRvdykgKiA4MCk7XG4gICAgICB0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcblxuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9TY3JlZW4oYmVhY29uLngsIGJlYWNvbi55KTtcbiAgICAgIHRoaXMuc3Bhd25Hb2xkUmlwcGxlKHBvcy54LCBwb3MueSwgdGhpcy5yYWRhclJhZGl1cyAqIDEuMTUsIDB4ZmZkNzAwLCAzLjIpO1xuICAgICAgdGhpcy5zcGF3bkdvbGRSaXBwbGUocG9zLngsIHBvcy55LCB0aGlzLnJhZGFyUmFkaXVzICogMC42NSwgMHhmZmYwYTgsIDIuMCk7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2hpbWVfbG9jaycpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNik7XG5cbiAgICAgIGNvbnN0IGxvY2tlZENvdW50ID0gdGhpcy5iZWFjb25zLmZpbHRlcigoYikgPT4gYi5sb2NrZWQpLmxlbmd0aDtcbiAgICAgIGdhbWVCdXMuZW1pdChcbiAgICAgICAgJ3RvYXN0OnNob3cnLFxuICAgICAgICBgJHtiZWFjb24uY2F0YWxvZ05hbWV9IExPQ0tFRCAoJHtsb2NrZWRDb3VudH0vNClgLFxuICAgICAgICAnZ29sZCcsXG4gICAgICApO1xuXG4gICAgICAvLyBBZHZhbmNlIHR1dG9yaWFsICYgYXV0by1zZWxlY3QgbmV4dCB1bmxvY2tlZCBiZWFjb25cbiAgICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLmJlYWNvbnMuZmluZEluZGV4KChiKSA9PiAhYi5sb2NrZWQpO1xuICAgICAgaWYgKG5leHRJZHggIT09IC0xKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRCZWFjb25JbmRleCA9IG5leHRJZHg7XG4gICAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQWxsIDQgYmVhY29ucyBsb2NrZWQhIFNob3cgM0QgdHJpYW5ndWxhdGlvbiBjb25jZXB0IGlmIGZpcnN0IHRpbWVcbiAgICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDwgMikgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgICBpZiAoIXRoaXMuc2F2ZURhdGEuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdpbnRyb18zZF9maXgnKSkge1xuICAgICAgICAgIHRoaXMuc2hvd0NvbmNlcHQoJ2ludHJvXzNkX2ZpeCcpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZXZhbHVhdGVHcHNGaXgoKTtcbiAgICAgIHZvaWQgc2F2ZU5hdmlnYXRvclByb2dyZXNzKHRoaXMuc2F2ZURhdGEpO1xuICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycsIHsgcmF0ZTogMC43Miwgdm9sdW1lOiAwLjUgfSk7XG4gICAgICBnYW1lQnVzLmVtaXQoXG4gICAgICAgICd0b2FzdDpzaG93JyxcbiAgICAgICAgJ1dhaXQgZm9yIHRoZSB3aGl0ZSBwdWxzZSBuZWVkbGUgdG8gZW50ZXIgdGhlIGdvbGQgc3luYyB6b25lIScsXG4gICAgICAgICd3YXJuJyxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJXYXJwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycgfHwgdGhpcy5tb2RlICE9PSAnZ3BzJyB8fCAhdGhpcy5maXhSZWFkeSB8fCB0aGlzLndhcnBpbmcpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy53YXJwaW5nID0gdHJ1ZTtcbiAgICB0aGlzLndhcnBUaW1lciA9IDA7XG4gICAgdGhpcy53YXJwU3RyZWFrcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjQ7IGkrKykge1xuICAgICAgdGhpcy53YXJwU3RyZWFrcy5wdXNoKHtcbiAgICAgICAgYW5nbGU6IChpIC8gNjQpICogTWF0aC5QSSAqIDIgKyAoaSAlIDMpICogMC4wNCxcbiAgICAgICAgZGlzdDogMTggKyAoaSAlIDcpICogMjgsXG4gICAgICAgIHNwZWVkOiAzMjAgKyAoaSAlIDUpICogMTQwLFxuICAgICAgICBsZW5ndGg6IDE0ICsgKGkgJSA0KSAqIDE0LFxuICAgICAgICBhbHBoYTogMC40NSArIChpICUgNCkgKiAwLjE0LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9TY3JlZW4odGhpcy5lc3RpbWF0ZWRYLCB0aGlzLmVzdGltYXRlZFkpO1xuICAgIHRoaXMuc3Bhd25Hb2xkUmlwcGxlKHBvcy54LCBwb3MueSwgdGhpcy5yYWRhclJhZGl1cyAqIDEuNSwgMHhmZmQ3MDAsIDQuMCk7XG4gICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3dhcnBfanVtcCcpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzIwLCA0MCwgMzVdKTtcblxuICAgIHRoaXMuc2NvcmUgKz0gMzUwO1xuICAgIHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIGlmICghdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRXYXlwb2ludHMuaW5jbHVkZXModGhpcy53YXlwb2ludEluZGV4KSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRXYXlwb2ludHMucHVzaCh0aGlzLndheXBvaW50SW5kZXgpO1xuICAgIH1cbiAgICBpZiAodGhpcy53YXlwb2ludEluZGV4ID09PSAwKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSA0O1xuICAgIHZvaWQgc2F2ZU5hdmlnYXRvclByb2dyZXNzKHRoaXMuc2F2ZURhdGEpO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIGxvY2tHd1NpZ25hdHVyZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kZSAhPT0gJ3B0YScgfHwgdGhpcy5wdGFHd0RldGVjdGVkKSByZXR1cm47XG4gICAgdGhpcy5ldmFsdWF0ZVB0YVNpZ25hbCgpO1xuICAgIGlmICghdGhpcy5wdGFDYW5Mb2NrKSB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgndWlfY2xpY2snLCB7IHJhdGU6IDAuNzUgfSk7XG4gICAgICBnYW1lQnVzLmVtaXQoXG4gICAgICAgICd0b2FzdDpzaG93JyxcbiAgICAgICAgJ1R1bmUgRnJlcXVlbmN5IEZpbHRlciBmb3IgaGlnaCBTTlIgYW5kIHBsYWNlIHJldGljbGUgb3ZlciB0aGUgZ29sZC9ibHVlIHJpcHBsZSBjZW50ZXIhJyxcbiAgICAgICAgJ3dhcm4nLFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBtaXNzaW9uID0gUFRBX01JU1NJT05TW3RoaXMucHRhSW5kZXhdO1xuICAgIHRoaXMucHRhR3dEZXRlY3RlZCA9IHRydWU7XG4gICAgdGhpcy5wdGFEZXRlY3RBbmltVGltZXIgPSAwO1xuICAgIHRoaXMuc2NvcmUgKz0gNTAwO1xuICAgIHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIGlmICghdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRQdGFNaXNzaW9ucy5pbmNsdWRlcyh0aGlzLnB0YUluZGV4KSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRQdGFNaXNzaW9ucy5wdXNoKHRoaXMucHRhSW5kZXgpO1xuICAgIH1cbiAgICB2b2lkIHNhdmVOYXZpZ2F0b3JQcm9ncmVzcyh0aGlzLnNhdmVEYXRhKTtcblxuICAgIGNvbnN0IHNyYyA9IHRoaXMubm9ybVRvU2NyZWVuKG1pc3Npb24uc291cmNlWCwgbWlzc2lvbi5zb3VyY2VZKTtcbiAgICB0aGlzLnNtYmhTcHJpdGUuc2V0UG9zaXRpb24oc3JjLngsIHNyYy55KS5zZXRWaXNpYmxlKHRydWUpLnNldEFscGhhKDApLnNldFNjYWxlKDAuMTgpO1xuICAgIHRoaXMuc3Bhd25Hb2xkUmlwcGxlKHNyYy54LCBzcmMueSwgdGhpcy5yYWRhclJhZGl1cyAqIDEuMzUsIDB4ZmZkNzAwLCAzLjYpO1xuICAgIHRoaXMuc3Bhd25Hb2xkUmlwcGxlKHNyYy54LCBzcmMueSwgdGhpcy5yYWRhclJhZGl1cyAqIDAuOSwgMHg1Y2M4ZmYsIDIuNCk7XG4gICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2d3X2RldGVjdCcpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzI1LCAzMCwgNDBdKTtcblxuICAgIGdhbWVCdXMuZW1pdCgnZGlzY292ZXJ5OnNob3cnLCB7XG4gICAgICBiYWRnZTogYEdSQVZJVEFUSU9OQUwgV0FWRSBERVRFQ1RFRCBcdTIwMjIgJHttaXNzaW9uLm5hbWV9YCxcbiAgICAgIHRpdGxlOiBtaXNzaW9uLnNvdXJjZU5hbWUsXG4gICAgICBib2R5OiBtaXNzaW9uLmRpc2NvdmVyeU5vdGUsXG4gICAgICBzdGF0czogW1xuICAgICAgICB7IGxhYmVsOiAnRnJlcXVlbmN5JywgdmFsdWU6IGAke21pc3Npb24udGFyZ2V0RnJlcU5oei50b0ZpeGVkKDEpfSBuSHpgIH0sXG4gICAgICAgIHsgbGFiZWw6ICdDb21iaW5lZCBNYXNzJywgdmFsdWU6IGAke21pc3Npb24ubWFzc0JpbGxpb25TdW5zfUIgU3Vuc2AgfSxcbiAgICAgICAgeyBsYWJlbDogJ09yYml0YWwgUGVyaW9kJywgdmFsdWU6IGAke21pc3Npb24ub3JiaXRhbFBlcmlvZFllYXJzfSBZZWFyc2AgfSxcbiAgICAgICAgeyBsYWJlbDogJ0Rpc3RhbmNlJywgdmFsdWU6IGAke21pc3Npb24uZGlzdGFuY2VNbHl9IE1seWAgfSxcbiAgICAgIF0sXG4gICAgICBjdGFMYWJlbDpcbiAgICAgICAgdGhpcy5wdGFJbmRleCA8IFBUQV9NSVNTSU9OUy5sZW5ndGggLSAxXG4gICAgICAgICAgPyAnTkVYVCBPQlNFUlZBVElPTidcbiAgICAgICAgICA6ICdSRVRVUk4gVE8gR0FMQUNUSUMgR1BTJyxcbiAgICAgIG9uQ29udGludWU6ICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMucHRhSW5kZXggPCBQVEFfTUlTU0lPTlMubGVuZ3RoIC0gMSkge1xuICAgICAgICAgIHRoaXMubG9hZFB0YU1pc3Npb24odGhpcy5wdGFJbmRleCArIDEsIGZhbHNlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLndheXBvaW50SW5kZXggPSAwO1xuICAgICAgICAgIHRoaXMuc3dpdGNoTW9kZSgnZ3BzJyk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IElOVEVSTkFMIFNUQVRFIExPQURFUlMgPT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIGxvYWRXYXlwb2ludChpbmRleDogbnVtYmVyLCBzaG93QnJpZWZJZk5ldzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMud2F5cG9pbnRJbmRleCA9IFBoYXNlci5NYXRoLkNsYW1wKGluZGV4LCAwLCBHUFNfV0FZUE9JTlRTLmxlbmd0aCAtIDEpO1xuICAgIGNvbnN0IHdwID0gR1BTX1dBWVBPSU5UU1t0aGlzLndheXBvaW50SW5kZXhdO1xuXG4gICAgdGhpcy5iZWFjb25zID0gd3AuYmVhY29ucy5tYXAoKGIsIGkpID0+ICh7XG4gICAgICBpZDogYGJlYWNvbl8ke2l9YCxcbiAgICAgIGNhdGFsb2dOYW1lOiBiLmNhdGFsb2dOYW1lLFxuICAgICAgc3Bpbkh6OiBiLnNwaW5IeixcbiAgICAgIGRpc3RhbmNlTHk6IGIuZGlzdGFuY2VMeSxcbiAgICAgIHg6IGIueCxcbiAgICAgIHk6IGIueSxcbiAgICAgIHo6IGIueixcbiAgICAgIHRhcmdldFBoYXNlOiAwLjUsXG4gICAgICBwaGFzZTogKGkgKiAwLjIzKSAlIDEsXG4gICAgICBzd2VlcFNwZWVkOiBiLnN3ZWVwU3BlZWQsXG4gICAgICBsb2NrZWQ6IGZhbHNlLFxuICAgICAgbG9ja0Vycm9yOiAxLFxuICAgIH0pKTtcblxuICAgIHRoaXMuc2VsZWN0ZWRCZWFjb25JbmRleCA9IDA7XG4gICAgdGhpcy5lc3RpbWF0ZWRYID0gMDtcbiAgICB0aGlzLmVzdGltYXRlZFkgPSAwO1xuICAgIHRoaXMuZXN0aW1hdGVkWiA9IDA7XG4gICAgdGhpcy5maXhSZWFkeSA9IGZhbHNlO1xuICAgIHRoaXMuZml4UmVhZHlDZWxlYnJhdGVkID0gZmFsc2U7XG4gICAgdGhpcy53YXJwaW5nID0gZmFsc2U7XG4gICAgdGhpcy53YXJwVGltZXIgPSAwO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gdGhpcy53YXlwb2ludEluZGV4ID09PSAwICYmICF0aGlzLnNhdmVEYXRhLnR1dG9yaWFsQ29tcGxldGVkID8gMCA6IDQ7XG5cbiAgICB0aGlzLmV2YWx1YXRlR3BzRml4KCk7XG5cbiAgICBpZiAoc2hvd0JyaWVmSWZOZXcgJiYgd3AuY29uY2VwdEJyaWVmSWQgJiYgIXRoaXMuc2F2ZURhdGEuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKHdwLmNvbmNlcHRCcmllZklkKSkge1xuICAgICAgdGhpcy5zaG93Q29uY2VwdCh3cC5jb25jZXB0QnJpZWZJZCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkUHRhTWlzc2lvbihpbmRleDogbnVtYmVyLCBzaG93QnJpZWZJZk5ldzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucHRhSW5kZXggPSBQaGFzZXIuTWF0aC5DbGFtcChpbmRleCwgMCwgUFRBX01JU1NJT05TLmxlbmd0aCAtIDEpO1xuICAgIGNvbnN0IG1pc3Npb24gPSBQVEFfTUlTU0lPTlNbdGhpcy5wdGFJbmRleF07XG5cbiAgICB0aGlzLnB0YUZpbHRlckZyZXEgPSAzLjI7XG4gICAgdGhpcy5wdGFSZXRpY2xlWCA9IDA7XG4gICAgdGhpcy5wdGFSZXRpY2xlWSA9IDA7XG4gICAgdGhpcy5wdGFHd0RldGVjdGVkID0gZmFsc2U7XG4gICAgdGhpcy5wdGFEZXRlY3RBbmltVGltZXIgPSAwO1xuICAgIHRoaXMuc21iaFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIERldGVybWluaXN0aWNhbGx5IGdlbmVyYXRlIDYwIG1pbGxpc2Vjb25kIHB1bHNhcnMgYWNyb3NzIHRoZSBza3kgZGlzayAoZ29sZGVuLWFuZ2xlIHNwaXJhbCArIHNsaWdodCBqaXR0ZXIpXG4gICAgdGhpcy5wdGFQdWxzYXJzID0gW107XG4gICAgY29uc3QgZ29sZGVuQW5nbGUgPSBNYXRoLlBJICogKDMgLSBNYXRoLnNxcnQoNSkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjA7IGkrKykge1xuICAgICAgY29uc3QgciA9IDAuMTQgKyAwLjggKiBNYXRoLnNxcnQoKGkgKyAwLjUpIC8gNjApO1xuICAgICAgY29uc3QgdGhldGEgPSBpICogZ29sZGVuQW5nbGUgKyAodGhpcy5wdGFJbmRleCAqIDAuOCk7XG4gICAgICBjb25zdCBweCA9IE1hdGguY29zKHRoZXRhKSAqIHI7XG4gICAgICBjb25zdCBweSA9IE1hdGguc2luKHRoZXRhKSAqIHI7XG5cbiAgICAgIGNvbnN0IGR4ID0gcHggLSBtaXNzaW9uLnNvdXJjZVg7XG4gICAgICBjb25zdCBkeSA9IHB5IC0gbWlzc2lvbi5zb3VyY2VZO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIGNvbnN0IGFuZ2xlVG9TcmMgPSBNYXRoLmF0YW4yKGR5LCBkeCk7XG4gICAgICAvLyBRdWFkcnVwb2xhciBncmF2aXRhdGlvbmFsIHdhdmUgcGF0dGVybjogY29zKDIqKGFuZ2xlIC0gcG9sYXJBbmdsZSkpXG4gICAgICBjb25zdCBxdWFkU2lnbiA9IE1hdGguY29zKDIgKiAoYW5nbGVUb1NyYyAtIG1pc3Npb24ucG9sYXJBbmdsZSkpO1xuICAgICAgY29uc3QgZ3dTdHJlbmd0aCA9IE1hdGguZXhwKC0oZGlzdCAqIGRpc3QpIC8gMC4yNCk7XG5cbiAgICAgIGNvbnN0IHJhSHIgPSBTdHJpbmcoTWF0aC5mbG9vcigoKHRoZXRhICUgKE1hdGguUEkgKiAyKSkgKyBNYXRoLlBJICogMikgJSAoTWF0aC5QSSAqIDIpIC8gKE1hdGguUEkgKiAyKSAqIDI0KSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICAgIGNvbnN0IGRlY0RlZyA9IFN0cmluZyhNYXRoLmZsb29yKE1hdGguYWJzKHB5KSAqIDg1KSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICAgIGNvbnN0IHNpZ24gPSBweSA+PSAwID8gJysnIDogJy0nO1xuXG4gICAgICB0aGlzLnB0YVB1bHNhcnMucHVzaCh7XG4gICAgICAgIGlkOiBpLFxuICAgICAgICBjYXRhbG9nTmFtZTogYFBTUiBKJHtyYUhyfSR7U3RyaW5nKChpICogMTMpICUgNjApLnBhZFN0YXJ0KDIsICcwJyl9JHtzaWdufSR7ZGVjRGVnfWAsXG4gICAgICAgIHg6IHB4LFxuICAgICAgICB5OiBweSxcbiAgICAgICAgc3Bpbkh6OiAxNDAgKyAoKGkgKiA3MykgJSA1NjApLFxuICAgICAgICBub2lzZVBoYXNlOiBpICogMS4zNyxcbiAgICAgICAgbm9pc2VGcmVxOiAxLjQgKyAoaSAlIDcpICogMC40NSxcbiAgICAgICAgbm9pc2VBbXA6IDEyICsgKGkgJSA1KSAqIDQuNSxcbiAgICAgICAgcmVzaWR1YWxOczogMCxcbiAgICAgICAgZ3dTdHJlbmd0aCxcbiAgICAgICAgcXVhZFNpZ24sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnB0YVNlbGVjdGVkUHVsc2FySWQgPSAwO1xuICAgIHRoaXMuZXZhbHVhdGVQdGFTaWduYWwoKTtcblxuICAgIGlmIChzaG93QnJpZWZJZk5ldyAmJiAhdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ2ludHJvX3B0YScpKSB7XG4gICAgICB0aGlzLnNob3dDb25jZXB0KCdpbnRyb19wdGEnKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dDb25jZXB0KGNvbmNlcHRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBjb25jZXB0SWQ7XG4gICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3R1dG9yaWFsX2NoaW1lJyk7XG4gICAgZ2FtZUJ1cy5lbWl0KCdjb25jZXB0OnNob3cnLCBjb25jZXB0SWQpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gUE9JTlRFUiAmIElOUFVUIEhBTkRMRVJTID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBoYW5kbGVCZWFjb25UYXAoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNlbGVjdGVkQmVhY29uSW5kZXggPT09IGluZGV4ICYmICF0aGlzLmJlYWNvbnNbaW5kZXhdLmxvY2tlZCkge1xuICAgICAgdGhpcy5sb2NrU2VsZWN0ZWRCZWFjb24oKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZWxlY3RCZWFjb24oaW5kZXgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmFkYXJQb2ludGVyRG93bihzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZGlzdEZyb21DZW50ZXIgPSBNYXRoLmh5cG90KHN4IC0gdGhpcy5yYWRhckN4LCBzeSAtIHRoaXMucmFkYXJDeSk7XG4gICAgaWYgKGRpc3RGcm9tQ2VudGVyID4gdGhpcy5yYWRhclJhZGl1cyAqIDEuMTIpIHJldHVybjtcblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdncHMnKSB7XG4gICAgICAvLyBDaGVjayBpZiBjbGlja2luZyBuZWFyIGEgYmVhY29uIGZpcnN0XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuYmVhY29ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBicCA9IHRoaXMubm9ybVRvU2NyZWVuKHRoaXMuYmVhY29uc1tpXS54LCB0aGlzLmJlYWNvbnNbaV0ueSk7XG4gICAgICAgIGlmIChNYXRoLmh5cG90KHN4IC0gYnAueCwgc3kgLSBicC55KSA8IDM0KSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVCZWFjb25UYXAoaSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICAvLyBPdGhlcndpc2UgcG9zaXRpb24gdGhlIHNwYWNlY3JhZnQgdHJpYW5ndWxhdGlvbiBjcm9zc2hhaXJcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ0NyYWZ0ID0gdHJ1ZTtcbiAgICAgIHRoaXMudXBkYXRlRXN0aW1hdGVkWFlGcm9tU2NyZWVuKHN4LCBzeSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudXBkYXRlUHRhUmV0aWNsZUZyb21TY3JlZW4oc3gsIHN5KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUVzdGltYXRlZFhZRnJvbVNjcmVlbihzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbnggPSBQaGFzZXIuTWF0aC5DbGFtcCgoc3ggLSB0aGlzLnJhZGFyQ3gpIC8gdGhpcy5yYWRhclJhZGl1cywgLTAuODIsIDAuODIpO1xuICAgIGNvbnN0IG55ID0gUGhhc2VyLk1hdGguQ2xhbXAoKHN5IC0gdGhpcy5yYWRhckN5KSAvIHRoaXMucmFkYXJSYWRpdXMsIC0wLjgyLCAwLjgyKTtcbiAgICB0aGlzLmVzdGltYXRlZFggPSBueDtcbiAgICB0aGlzLmVzdGltYXRlZFkgPSBueTtcbiAgICB0aGlzLmV2YWx1YXRlR3BzRml4KCk7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVB0YVJldGljbGVGcm9tU2NyZWVuKHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBsZXQgbnggPSAoc3ggLSB0aGlzLnJhZGFyQ3gpIC8gdGhpcy5yYWRhclJhZGl1cztcbiAgICBsZXQgbnkgPSAoc3kgLSB0aGlzLnJhZGFyQ3kpIC8gdGhpcy5yYWRhclJhZGl1cztcbiAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KG54LCBueSk7XG4gICAgaWYgKGxlbiA+IDAuOTIpIHtcbiAgICAgIG54ID0gKG54IC8gbGVuKSAqIDAuOTI7XG4gICAgICBueSA9IChueSAvIGxlbikgKiAwLjkyO1xuICAgIH1cbiAgICB0aGlzLnB0YVJldGljbGVYID0gbng7XG4gICAgdGhpcy5wdGFSZXRpY2xlWSA9IG55O1xuXG4gICAgLy8gU2VsZWN0IG5lYXJlc3QgcHVsc2FyIHRvIHNob3cgb24gb3NjaWxsb3Njb3BlXG4gICAgbGV0IGJlc3RJZCA9IDA7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHRhUHVsc2Fycykge1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QocC54IC0gbngsIHAueSAtIG55KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0SWQgPSBwLmlkO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnB0YVNlbGVjdGVkUHVsc2FySWQgPSBiZXN0SWQ7XG4gICAgdGhpcy5ldmFsdWF0ZVB0YVNpZ25hbCgpO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gU0lNVUxBVElPTiBFVkFMVUFUSU9OID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZUdwc0ZpeCgpOiB2b2lkIHtcbiAgICBjb25zdCB3cCA9IEdQU19XQVlQT0lOVFNbdGhpcy53YXlwb2ludEluZGV4XTtcbiAgICBjb25zdCBhbGxMb2NrZWQgPSB0aGlzLmJlYWNvbnMuZXZlcnkoKGIpID0+IGIubG9ja2VkKTtcblxuICAgIGNvbnN0IGR4eSA9IE1hdGguaHlwb3QodGhpcy5lc3RpbWF0ZWRYIC0gd3AudHJ1ZVgsIHRoaXMuZXN0aW1hdGVkWSAtIHdwLnRydWVZKTtcbiAgICBjb25zdCBkeiA9IE1hdGguYWJzKHRoaXMuZXN0aW1hdGVkWiAtIHdwLnRydWVaKTtcblxuICAgIC8vIE1hcCBlcnJvciB0byByZWFsaXN0aWMga2lsb21ldGVyIHJlYWRvdXRcbiAgICB0aGlzLmZpeEVycm9yS20gPSBNYXRoLnJvdW5kKGR4eSAqIDg1MCArIGR6ICogOC41KTtcbiAgICBjb25zdCB4eVNjb3JlID0gUGhhc2VyLk1hdGguQ2xhbXAoMSAtIGR4eSAvIDAuNTUsIDAsIDEpO1xuICAgIGNvbnN0IHpTY29yZSA9IFBoYXNlci5NYXRoLkNsYW1wKDEgLSBkeiAvIDg1LCAwLCAxKTtcbiAgICB0aGlzLmZpeEFjY3VyYWN5UGN0ID0gTWF0aC5yb3VuZCgoeHlTY29yZSAqIDAuNiArIHpTY29yZSAqIDAuNCkgKiAxMDApO1xuXG4gICAgY29uc3QgaXNBbGlnbmVkID0gZHh5IDw9IHdwLmZpeFRvbGVyYW5jZVhZICYmIGR6IDw9IHdwLmZpeFRvbGVyYW5jZVo7XG4gICAgdGhpcy5maXhSZWFkeSA9IGFsbExvY2tlZCAmJiBpc0FsaWduZWQ7XG5cbiAgICBpZiAodGhpcy5maXhSZWFkeSAmJiAhdGhpcy5maXhSZWFkeUNlbGVicmF0ZWQpIHtcbiAgICAgIHRoaXMuZml4UmVhZHlDZWxlYnJhdGVkID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA8IDMpIHRoaXMudHV0b3JpYWxTdGVwID0gMztcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMubm9ybVRvU2NyZWVuKHdwLnRydWVYLCB3cC50cnVlWSk7XG4gICAgICB0aGlzLnNwYXduR29sZFJpcHBsZShwb3MueCwgcG9zLnksIHRoaXMucmFkYXJSYWRpdXMgKiAwLjk1LCAweDdiZjFhOCwgMy4wKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdjaGltZV9sb2NrJywgeyByYXRlOiAxLjE4IH0pO1xuICAgICAgZ2FtZUJ1cy5lbWl0KCd0b2FzdDpzaG93JywgJzNEIFBPU0lUSU9OIEZJWCBMT0NLRUQhIEVuZ2FnZSBXYXJwIEp1bXAhJywgJ2dvbGQnKTtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLmZpeFJlYWR5KSB7XG4gICAgICB0aGlzLmZpeFJlYWR5Q2VsZWJyYXRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZXZhbHVhdGVQdGFTaWduYWwoKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2lvbiA9IFBUQV9NSVNTSU9OU1t0aGlzLnB0YUluZGV4XTtcbiAgICBjb25zdCBmcmVxRGlmZiA9IE1hdGguYWJzKHRoaXMucHRhRmlsdGVyRnJlcSAtIG1pc3Npb24udGFyZ2V0RnJlcU5oeik7XG4gICAgLy8gU05SIHBlYWtzIGF0IDEwMCUgd2hlbiB0dW5lZCB3aXRoaW4gMC4yNSBuSHpcbiAgICBjb25zdCBmcmVxTWF0Y2ggPSBNYXRoLmV4cCgtKGZyZXFEaWZmICogZnJlcURpZmYpIC8gMi4yKTtcbiAgICB0aGlzLnB0YVNuclBjdCA9IE1hdGgucm91bmQoZnJlcU1hdGNoICogMTAwKTtcblxuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHRoaXMucHRhUmV0aWNsZVggLSBtaXNzaW9uLnNvdXJjZVgsIHRoaXMucHRhUmV0aWNsZVkgLSBtaXNzaW9uLnNvdXJjZVkpO1xuICAgIHRoaXMucHRhQWxpZ25tZW50UGN0ID0gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5DbGFtcCgxIC0gZGlzdCAvIDAuNjUsIDAsIDEpICogMTAwKTtcbiAgICB0aGlzLnB0YUNhbkxvY2sgPSAhdGhpcy5wdGFHd0RldGVjdGVkICYmIHRoaXMucHRhU25yUGN0ID49IDc4ICYmIGRpc3QgPD0gMC4yO1xuICB9XG5cbiAgcHJpdmF0ZSBwaGFzZURpc3RhbmNlKGE6IG51bWJlciwgYjogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBkID0gTWF0aC5hYnMoYSAtIGIpICUgMTtcbiAgICByZXR1cm4gTWF0aC5taW4oZCwgMSAtIGQpO1xuICB9XG5cbiAgcHJpdmF0ZSBub3JtVG9TY3JlZW4obng6IG51bWJlciwgbnk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMucmFkYXJDeCArIG54ICogdGhpcy5yYWRhclJhZGl1cyxcbiAgICAgIHk6IHRoaXMucmFkYXJDeSArIG55ICogdGhpcy5yYWRhclJhZGl1cyxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkdvbGRSaXBwbGUoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBtYXhSYWRpdXM6IG51bWJlcixcbiAgICBjb2xvciA9IDB4ZmZkNzAwLFxuICAgIGxpbmVXaWR0aCA9IDIuOCxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDEwLFxuICAgICAgbWF4UmFkaXVzLFxuICAgICAgYWxwaGE6IDAuOTUsXG4gICAgICBjb2xvcixcbiAgICAgIGxpbmVXaWR0aCxcbiAgICB9KTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IFVQREFURSAmIERFVEVSTUlOSVNUSUMgU0lNID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuICAgIHRoaXMuc3dlZXBBbmdsZSA9ICh0aGlzLnN3ZWVwQW5nbGUgKyBkdCAqIDAuNTUpICUgKE1hdGguUEkgKiAyKTtcblxuICAgIC8vIFN1YnRsZSBhdG9taWMtY2xvY2sgcHVsc2FyIHRpY2sgZHVyaW5nIGFjdGl2ZSBnYW1lcGxheVxuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlID09PSAncGxheWluZycgJiYgIXRoaXMuYWN0aXZlQ29uY2VwdElkICYmICF0aGlzLndhcnBpbmcpIHtcbiAgICAgIGlmICh0aGlzLnNpbVRpbWUgLSB0aGlzLmxhc3RUaWNrVGltZSA+PSAxLjI1KSB7XG4gICAgICAgIHRoaXMubGFzdFRpY2tUaW1lID0gdGhpcy5zaW1UaW1lO1xuICAgICAgICBnYW1lQXVkaW8ucGxheVNmeCgncHVsc2FyX3RpY2snLCB7IHZvbHVtZTogMC4xNiwgcmF0ZTogMC45NiArICh0aGlzLnNpbVRpbWUgJSAwLjA4KSB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBLZXlib2FyZCBjcm9zc2hhaXIgbnVkZ2luZyAoYWxzbyBkaXNtaXNzZXMgYW4gb3BlbiBjb25jZXB0IGJyaWVmIGlmIHRoZSBwbGF5ZXIgc3RhcnRzIHN0ZWVyaW5nKVxuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlID09PSAncGxheWluZycgJiYgIXRoaXMud2FycGluZyAmJiB0aGlzLmtleXMpIHtcbiAgICAgIGNvbnN0IG1vdmVTcGVlZCA9IDAuNTIgKiBkdDtcbiAgICAgIGxldCBkeCA9IDA7XG4gICAgICBsZXQgZHkgPSAwO1xuICAgICAgaWYgKHRoaXMua2V5cy5sZWZ0LmlzRG93biB8fCB0aGlzLmtleXMuYS5pc0Rvd24pIGR4IC09IG1vdmVTcGVlZDtcbiAgICAgIGlmICh0aGlzLmtleXMucmlnaHQuaXNEb3duIHx8IHRoaXMua2V5cy5kLmlzRG93bikgZHggKz0gbW92ZVNwZWVkO1xuICAgICAgaWYgKHRoaXMua2V5cy51cC5pc0Rvd24gfHwgdGhpcy5rZXlzLncuaXNEb3duKSBkeSAtPSBtb3ZlU3BlZWQ7XG4gICAgICBpZiAodGhpcy5rZXlzLmRvd24uaXNEb3duIHx8IHRoaXMua2V5cy5zLmlzRG93bikgZHkgKz0gbW92ZVNwZWVkO1xuICAgICAgaWYgKGR4ICE9PSAwIHx8IGR5ICE9PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHRJZCkge1xuICAgICAgICAgIHdpbmRvdy5nYW1lPy5kaXNtaXNzTW9kYWwoKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAnZ3BzJykge1xuICAgICAgICAgIHRoaXMuZXN0aW1hdGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZXN0aW1hdGVkWCArIGR4LCAtMC44MiwgMC44Mik7XG4gICAgICAgICAgdGhpcy5lc3RpbWF0ZWRZID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5lc3RpbWF0ZWRZICsgZHksIC0wLjgyLCAwLjgyKTtcbiAgICAgICAgICB0aGlzLmV2YWx1YXRlR3BzRml4KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5wdGFSZXRpY2xlWCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucHRhUmV0aWNsZVggKyBkeCwgLTAuODgsIDAuODgpO1xuICAgICAgICAgIHRoaXMucHRhUmV0aWNsZVkgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnB0YVJldGljbGVZICsgZHksIC0wLjg4LCAwLjg4KTtcbiAgICAgICAgICB0aGlzLmV2YWx1YXRlUHRhU2lnbmFsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIEdQUyBiZWFjb24gc3dlZXAgcGhhc2VzXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmVhY29ucykge1xuICAgICAgaWYgKCFiLmxvY2tlZCkge1xuICAgICAgICBiLnBoYXNlID0gKGIucGhhc2UgKyBiLnN3ZWVwU3BlZWQgKiBkdCkgJSAxO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBQVEEgNjAtcHVsc2FyIHJlc2lkdWFsc1xuICAgIGNvbnN0IG1pc3Npb24gPSBQVEFfTUlTU0lPTlNbdGhpcy5wdGFJbmRleF07XG4gICAgY29uc3QgZnJlcURpZmYgPSBNYXRoLmFicyh0aGlzLnB0YUZpbHRlckZyZXEgLSBtaXNzaW9uLnRhcmdldEZyZXFOaHopO1xuICAgIGNvbnN0IGZpbHRlckNsYXJpdHkgPSBNYXRoLmV4cCgtKGZyZXFEaWZmICogZnJlcURpZmYpIC8gMi4yKTtcbiAgICBjb25zdCBub2lzZVN1cHByZXNzaW9uID0gMSAtIGZpbHRlckNsYXJpdHkgKiAwLjgyO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHRhUHVsc2Fycykge1xuICAgICAgY29uc3Qgbm9pc2UgPVxuICAgICAgICBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiBwLm5vaXNlRnJlcSArIHAubm9pc2VQaGFzZSkgKiBwLm5vaXNlQW1wICogbm9pc2VTdXBwcmVzc2lvbjtcbiAgICAgIGNvbnN0IGd3V2F2ZSA9XG4gICAgICAgIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDIuNikgKlxuICAgICAgICBwLmd3U3RyZW5ndGggKlxuICAgICAgICBwLnF1YWRTaWduICpcbiAgICAgICAgKDE2ICsgZmlsdGVyQ2xhcml0eSAqIDQyKTtcbiAgICAgIHAucmVzaWR1YWxOcyA9IG5vaXNlICsgZ3dXYXZlO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSByaXBwbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmlwcGxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgciA9IHRoaXMucmlwcGxlc1tpXTtcbiAgICAgIHIucmFkaXVzICs9IChyLm1heFJhZGl1cyAtIHIucmFkaXVzKSAqIE1hdGgubWluKDEsIGR0ICogMy44KSArIGR0ICogOTA7XG4gICAgICByLmFscGhhIC09IGR0ICogMC45MjtcbiAgICAgIGlmIChyLmFscGhhIDw9IDAuMDIgfHwgci5yYWRpdXMgPj0gci5tYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgUFRBIGRldGVjdGlvbiBjZWxlYnJhdGlvblxuICAgIGlmICh0aGlzLnB0YUd3RGV0ZWN0ZWQpIHtcbiAgICAgIHRoaXMucHRhRGV0ZWN0QW5pbVRpbWVyICs9IGR0O1xuICAgICAgdGhpcy5zbWJoU3ByaXRlLnNldEFscGhhKE1hdGgubWluKDEsIHRoaXMucHRhRGV0ZWN0QW5pbVRpbWVyICogMS40KSk7XG4gICAgICB0aGlzLnNtYmhTcHJpdGUuc2V0U2NhbGUoMC4xOCArIE1hdGgubWluKDAuMjQsIHRoaXMucHRhRGV0ZWN0QW5pbVRpbWVyICogMC4yMikpO1xuICAgICAgdGhpcy5zbWJoU3ByaXRlLnJvdGF0aW9uICs9IGR0ICogMS4zO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBjaW5lbWF0aWMgd2FycCBqdW1wXG4gICAgaWYgKHRoaXMud2FycGluZykge1xuICAgICAgdGhpcy53YXJwVGltZXIgKz0gZHQ7XG4gICAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMud2FycFN0cmVha3MpIHtcbiAgICAgICAgc3QuZGlzdCArPSBzdC5zcGVlZCAqIGR0ICogKDEgKyB0aGlzLndhcnBUaW1lciAqIDIuMik7XG4gICAgICAgIHN0Lmxlbmd0aCArPSBkdCAqIDE4MDtcbiAgICAgICAgaWYgKHN0LmRpc3QgPiBNYXRoLm1heCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCkpIHtcbiAgICAgICAgICBzdC5kaXN0ID0gMTg7XG4gICAgICAgICAgc3QubGVuZ3RoID0gMjA7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMud2FycFRpbWVyID49IDIuMTUpIHtcbiAgICAgICAgdGhpcy53YXJwaW5nID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZmluaXNoV2FycEp1bXAoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUaHJvdHRsZSB0ZWxlbWV0cnkgdG8gfjIwIEh6IGZvciBzaWxreSBVSSB1cGRhdGVzIHdpdGhvdXQgRE9NIGNodXJuXG4gICAgdGhpcy50ZWxlbWV0cnlBY2N1bSArPSBkdDtcbiAgICBpZiAodGhpcy50ZWxlbWV0cnlBY2N1bSA+PSAwLjA1KSB7XG4gICAgICB0aGlzLnRlbGVtZXRyeUFjY3VtID0gMDtcbiAgICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoV2FycEp1bXAoKTogdm9pZCB7XG4gICAgY29uc3Qgd3AgPSBHUFNfV0FZUE9JTlRTW3RoaXMud2F5cG9pbnRJbmRleF07XG4gICAgY29uc3QgaGFzTmV4dFdheXBvaW50ID0gdGhpcy53YXlwb2ludEluZGV4IDwgR1BTX1dBWVBPSU5UUy5sZW5ndGggLSAxO1xuXG4gICAgZ2FtZUJ1cy5lbWl0KCdkaXNjb3Zlcnk6c2hvdycsIHtcbiAgICAgIGJhZGdlOiBgV0FSUCBKVU1QIENPTVBMRVRFIFx1MjAyMiBXQVlQT0lOVCAke3RoaXMud2F5cG9pbnRJbmRleCArIDF9LyR7R1BTX1dBWVBPSU5UUy5sZW5ndGh9YCxcbiAgICAgIHRpdGxlOiBgQXJyaXZlZCBhdCAke3dwLm5hbWV9YCxcbiAgICAgIGJvZHk6IGhhc05leHRXYXlwb2ludFxuICAgICAgICA/IGBZb3VyIDQtcHVsc2FyIEdhbGFjdGljIEdQUyB0cmlhbmd1bGF0aW9uIGd1aWRlZCB0aGUgcHJvYmUgYWNyb3NzICR7d3AuZGlzdGFuY2VMYWJlbH0gd2l0aCBhdG9taWMtY2xvY2sgcHJlY2lzaW9uISBSZWFkeSBmb3IgdGhlIG5leHQgZGVlcC1zcGFjZSBzZWN0b3I/YFxuICAgICAgICA6ICdPdXRzdGFuZGluZyBuYXZpZ2F0aW9uISBZb3UgbWFzdGVyZWQgNC1wdWxzYXIgR2FsYWN0aWMgR1BTIGFjcm9zcyB0aGUgTWlsa3kgV2F5LiBOb3cgdW5sb2NrIHRoZSA2MC1QdWxzYXIgVGltaW5nIEFycmF5IHRvIGh1bnQgZm9yIEdyYXZpdGF0aW9uYWwgV2F2ZXMgZnJvbSBTdXBlcm1hc3NpdmUgQmxhY2sgSG9sZSBQYWlycyEnLFxuICAgICAgc3RhdHM6IFtcbiAgICAgICAgeyBsYWJlbDogJ1NlY3RvcicsIHZhbHVlOiB3cC5zZWN0b3IgfSxcbiAgICAgICAgeyBsYWJlbDogJzNEIEZpeCBFcnJvcicsIHZhbHVlOiBgJHt0aGlzLmZpeEVycm9yS219IGttYCB9LFxuICAgICAgICB7IGxhYmVsOiAnTmF2aWdhdG9yIFNjb3JlJywgdmFsdWU6IGAke3RoaXMuc2NvcmV9YCB9LFxuICAgICAgICB7IGxhYmVsOiAnUmFuaycsIHZhbHVlOiBjb21wdXRlUmFuayh0aGlzLnNjb3JlKSB9LFxuICAgICAgXSxcbiAgICAgIGN0YUxhYmVsOiBoYXNOZXh0V2F5cG9pbnQgPyAnTkVYVCBXQVlQT0lOVCcgOiAnTEFVTkNIIDYwLVBVTFNBUiBBUlJBWScsXG4gICAgICBvbkNvbnRpbnVlOiAoKSA9PiB7XG4gICAgICAgIGlmIChoYXNOZXh0V2F5cG9pbnQpIHtcbiAgICAgICAgICB0aGlzLmxvYWRXYXlwb2ludCh0aGlzLndheXBvaW50SW5kZXggKyAxLCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnN3aXRjaE1vZGUoJ3B0YScpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gUkVOREVSSU5HID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICB0aGlzLnN0YXJHZnguY2xlYXIoKTtcbiAgICB0aGlzLnJhZGFyR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmNsZWFyKCk7XG5cbiAgICAvLyAxLiBTdWJ0bGUgYW5pbWF0ZWQgYmFja2dyb3VuZCBzdGFyc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLmJnU3RhcnMpIHtcbiAgICAgIGNvbnN0IGEgPSBzLmJhc2VBbHBoYSAqICgwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIHMudHdpbmtsZVNwZWVkICsgcy5waGFzZSkpO1xuICAgICAgdGhpcy5zdGFyR2Z4LmZpbGxTdHlsZSgweGZmZjFjOSwgYSk7XG4gICAgICB0aGlzLnN0YXJHZnguZmlsbENpcmNsZShzLm54ICogdywgcy5ueSAqIGgsIHMuc2l6ZSk7XG4gICAgfVxuXG4gICAgLy8gMi4gQ29vcmRpbmF0ZSBSYWRhciBQbG90dGVyIGJhc2UgcmluZ3MgJiBjcm9zc2hhaXJzXG4gICAgY29uc3QgY3ggPSB0aGlzLnJhZGFyQ3g7XG4gICAgY29uc3QgY3kgPSB0aGlzLnJhZGFyQ3k7XG4gICAgY29uc3QgUiA9IHRoaXMucmFkYXJSYWRpdXM7XG5cbiAgICAvLyBEYXJrIG9ic2lkaWFuIHJhZGFyIHdlbGxcbiAgICB0aGlzLnJhZGFyR2Z4LmZpbGxTdHlsZSgweDBiMGQxMiwgMC41Nik7XG4gICAgdGhpcy5yYWRhckdmeC5maWxsQ2lyY2xlKGN4LCBjeSwgUik7XG5cbiAgICAvLyBDb25jZW50cmljIHJhbmdlIHJpbmdzXG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gNDsgaSsrKSB7XG4gICAgICBjb25zdCByciA9IChSICogaSkgLyA0O1xuICAgICAgdGhpcy5yYWRhckdmeC5saW5lU3R5bGUoaSA9PT0gNCA/IDEuOCA6IDEsIDB4ZjVjNTQyLCBpID09PSA0ID8gMC41MiA6IDAuMTgpO1xuICAgICAgdGhpcy5yYWRhckdmeC5zdHJva2VDaXJjbGUoY3gsIGN5LCBycik7XG4gICAgfVxuXG4gICAgLy8gQXppbXV0aCBkZWdyZWUgdGlja3MgYXJvdW5kIG91dGVyIHBlcmltZXRlclxuICAgIGZvciAobGV0IGRlZyA9IDA7IGRlZyA8IDM2MDsgZGVnICs9IDE1KSB7XG4gICAgICBjb25zdCByYWQgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZChkZWcpO1xuICAgICAgY29uc3QgaW5uZXIgPSBkZWcgJSA0NSA9PT0gMCA/IFIgLSAxMCA6IFIgLSA1O1xuICAgICAgdGhpcy5yYWRhckdmeC5saW5lU3R5bGUoZGVnICUgNDUgPT09IDAgPyAxLjUgOiAxLCAweGY1YzU0MiwgZGVnICUgNDUgPT09IDAgPyAwLjUgOiAwLjI0KTtcbiAgICAgIHRoaXMucmFkYXJHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLnJhZGFyR2Z4Lm1vdmVUbyhjeCArIE1hdGguY29zKHJhZCkgKiBpbm5lciwgY3kgKyBNYXRoLnNpbihyYWQpICogaW5uZXIpO1xuICAgICAgdGhpcy5yYWRhckdmeC5saW5lVG8oY3ggKyBNYXRoLmNvcyhyYWQpICogUiwgY3kgKyBNYXRoLnNpbihyYWQpICogUik7XG4gICAgICB0aGlzLnJhZGFyR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBDcm9zc2hhaXJzXG4gICAgdGhpcy5yYWRhckdmeC5saW5lU3R5bGUoMSwgMHhmNWM1NDIsIDAuMTYpO1xuICAgIHRoaXMucmFkYXJHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5yYWRhckdmeC5tb3ZlVG8oY3ggLSBSLCBjeSk7XG4gICAgdGhpcy5yYWRhckdmeC5saW5lVG8oY3ggKyBSLCBjeSk7XG4gICAgdGhpcy5yYWRhckdmeC5tb3ZlVG8oY3gsIGN5IC0gUik7XG4gICAgdGhpcy5yYWRhckdmeC5saW5lVG8oY3gsIGN5ICsgUik7XG4gICAgdGhpcy5yYWRhckdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBSb3RhdGluZyBnb2xkZW4gcmFkYXIgc3dlZXAgd2VkZ2VcbiAgICB0aGlzLnJhZGFyR2Z4LmZpbGxTdHlsZSgweGY1YzU0MiwgMC4wNik7XG4gICAgdGhpcy5yYWRhckdmeC5zbGljZShjeCwgY3ksIFIsIHRoaXMuc3dlZXBBbmdsZSAtIDAuMzQsIHRoaXMuc3dlZXBBbmdsZSwgZmFsc2UpO1xuICAgIHRoaXMucmFkYXJHZnguZmlsbFBhdGgoKTtcbiAgICB0aGlzLnJhZGFyR2Z4LmxpbmVTdHlsZSgxLjQsIDB4ZmZkNzAwLCAwLjQyKTtcbiAgICB0aGlzLnJhZGFyR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMucmFkYXJHZngubW92ZVRvKGN4LCBjeSk7XG4gICAgdGhpcy5yYWRhckdmeC5saW5lVG8oXG4gICAgICBjeCArIE1hdGguY29zKHRoaXMuc3dlZXBBbmdsZSkgKiBSLFxuICAgICAgY3kgKyBNYXRoLnNpbih0aGlzLnN3ZWVwQW5nbGUpICogUixcbiAgICApO1xuICAgIHRoaXMucmFkYXJHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gMy4gTW9kZS1zcGVjaWZpYyByZW5kZXJpbmdcbiAgICBpZiAodGhpcy5tb2RlID09PSAnZ3BzJyB8fCB0aGlzLnNjcmVlblN0YXRlID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnJlbmRlckdwc01vZGUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJQdGFNb2RlKCk7XG4gICAgfVxuXG4gICAgLy8gNC4gRXhwYW5kaW5nIGdvbGQgbG9jayByaXBwbGVzXG4gICAgZm9yIChjb25zdCBycCBvZiB0aGlzLnJpcHBsZXMpIHtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUocnAubGluZVdpZHRoLCBycC5jb2xvciwgTWF0aC5tYXgoMCwgcnAuYWxwaGEpKTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUocnAueCwgcnAueSwgcnAucmFkaXVzKTtcbiAgICB9XG5cbiAgICAvLyA1LiBDaW5lbWF0aWMgV2FycCBKdW1wIFN0YXJmaWVsZCBUdW5uZWxcbiAgICBpZiAodGhpcy53YXJwaW5nKSB7XG4gICAgICBjb25zdCBpbnRlbnNpdHkgPSBNYXRoLm1pbigxLCB0aGlzLndhcnBUaW1lciAvIDAuOCk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKDB4ZmZkNzAwLCBpbnRlbnNpdHkgKiAwLjA4KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgICAgZm9yIChjb25zdCBzdCBvZiB0aGlzLndhcnBTdHJlYWtzKSB7XG4gICAgICAgIGNvbnN0IHgxID0gY3ggKyBNYXRoLmNvcyhzdC5hbmdsZSkgKiBzdC5kaXN0O1xuICAgICAgICBjb25zdCB5MSA9IGN5ICsgTWF0aC5zaW4oc3QuYW5nbGUpICogc3QuZGlzdDtcbiAgICAgICAgY29uc3QgeDIgPSBjeCArIE1hdGguY29zKHN0LmFuZ2xlKSAqIChzdC5kaXN0ICsgc3QubGVuZ3RoKTtcbiAgICAgICAgY29uc3QgeTIgPSBjeSArIE1hdGguc2luKHN0LmFuZ2xlKSAqIChzdC5kaXN0ICsgc3QubGVuZ3RoKTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLjIsIDB4ZmZkZjcwLCBzdC5hbHBoYSk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4Lm1vdmVUbyh4MSwgeTEpO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVRvKHgyLCB5Mik7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHcHNNb2RlKCk6IHZvaWQge1xuICAgIGNvbnN0IHdwID0gR1BTX1dBWVBPSU5UU1t0aGlzLndheXBvaW50SW5kZXhdO1xuICAgIGNvbnN0IGNyYWZ0UG9zID0gdGhpcy5ub3JtVG9TY3JlZW4odGhpcy5lc3RpbWF0ZWRYLCB0aGlzLmVzdGltYXRlZFkpO1xuXG4gICAgLy8gSGlkZSBTTUJIIHNwcml0ZVxuICAgIHRoaXMuc21iaFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIFBvc2l0aW9uIGFuZCBhbmltYXRlIHNwYWNlY3JhZnQgc3ByaXRlXG4gICAgdGhpcy5jcmFmdFNwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIGNvbnN0IGNyYWZ0U2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnJhZGFyUmFkaXVzIC8gOTIwLCAwLjE2LCAwLjI3KTtcbiAgICBjb25zdCB3YXJwU2NhbGVCb29zdCA9IHRoaXMud2FycGluZyA/IDEgKyBNYXRoLnNpbih0aGlzLndhcnBUaW1lciAqIDgpICogMC4xMiA6IDE7XG4gICAgdGhpcy5jcmFmdFNwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKGNyYWZ0UG9zLngsIGNyYWZ0UG9zLnkpXG4gICAgICAuc2V0U2NhbGUoY3JhZnRTY2FsZSAqIHdhcnBTY2FsZUJvb3N0KVxuICAgICAgLnNldFJvdGF0aW9uKHRoaXMuc2NyZWVuU3RhdGUgPT09ICd0aXRsZScgPyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAwLjcpICogMC4xOCA6IDApO1xuXG4gICAgLy8gRHJhdyB0cmlhbmd1bGF0aW9uIHJhbmdlIHJpbmdzIGZvciBsb2NrZWQgYmVhY29uc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5iZWFjb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5iZWFjb25zW2ldO1xuICAgICAgY29uc3QgYnAgPSB0aGlzLm5vcm1Ub1NjcmVlbihiLngsIGIueSk7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmJlYWNvblNwcml0ZXNbaV07XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmJlYWNvbkxhYmVsc1tpXTtcblxuICAgICAgY29uc3QgYlNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5yYWRhclJhZGl1cyAvIDg2MCwgMC4xNywgMC4yOCk7XG4gICAgICBzcHJpdGUuc2V0VmlzaWJsZSh0cnVlKS5zZXRQb3NpdGlvbihicC54LCBicC55KS5zZXRTY2FsZShiU2NhbGUpO1xuICAgICAgLy8gTWlsbGlzZWNvbmQgcHVsc2FyIHJhcGlkIGxpZ2h0aG91c2Ugc3BpbiB2aXN1YWxcbiAgICAgIHNwcml0ZS5yb3RhdGlvbiArPSAoMC4wNCArIGIuc3Bpbkh6ICogMC4wMDAyNSk7XG5cbiAgICAgIGxibFxuICAgICAgICAuc2V0VmlzaWJsZSh0aGlzLnNjcmVlblN0YXRlID09PSAncGxheWluZycpXG4gICAgICAgIC5zZXRQb3NpdGlvbihicC54LCBicC55ICsgMjQpXG4gICAgICAgIC5zZXRUZXh0KGAke2IuY2F0YWxvZ05hbWUucmVwbGFjZSgnUFNSICcsICcnKX0gXHUyMDIyICR7Yi5zcGluSHp9SHpgKVxuICAgICAgICAuc2V0Q29sb3IoYi5sb2NrZWQgPyAnIzdCRjFBOCcgOiBpID09PSB0aGlzLnNlbGVjdGVkQmVhY29uSW5kZXggPyAnI0ZGRDcwMCcgOiAnI0Q1Qzc5QycpO1xuXG4gICAgICAvLyBIaWdobGlnaHQgc2VsZWN0ZWQgYmVhY29uIHdpdGggcHVsc2luZyByaW5nICYgcGhhc2UgYXJjXG4gICAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnICYmIGkgPT09IHRoaXMuc2VsZWN0ZWRCZWFjb25JbmRleCAmJiAhYi5sb2NrZWQpIHtcbiAgICAgICAgY29uc3QgcHVsc2VSID0gMjYgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA2KSAqIDMuNTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLjIsIDB4ZmZkNzAwLCAwLjkpO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKGJwLngsIGJwLnksIHB1bHNlUik7XG5cbiAgICAgICAgLy8gTGl2ZSBzd2VlcCBpbmRpY2F0b3IgZG90IG9yYml0aW5nIGJlYWNvblxuICAgICAgICBjb25zdCBhbmdsZSA9IGIucGhhc2UgKiBNYXRoLlBJICogMiAtIE1hdGguUEkgLyAyO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjk1KTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxDaXJjbGUoXG4gICAgICAgICAgYnAueCArIE1hdGguY29zKGFuZ2xlKSAqIHB1bHNlUixcbiAgICAgICAgICBicC55ICsgTWF0aC5zaW4oYW5nbGUpICogcHVsc2VSLFxuICAgICAgICAgIDQsXG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIGlmIChiLmxvY2tlZCkge1xuICAgICAgICAvLyBDb21wdXRlIHRydWUgM0QgZGlzdGFuY2UgZnJvbSBiZWFjb24gdG8gdHJ1ZSBzaGlwIHBvc2l0aW9uXG4gICAgICAgIGNvbnN0IGR6VHJ1ZSA9IChiLnogLSB3cC50cnVlWikgLyAxNjA7XG4gICAgICAgIGNvbnN0IHRydWVEaXN0M0QgPSBNYXRoLmh5cG90KGIueCAtIHdwLnRydWVYLCBiLnkgLSB3cC50cnVlWSwgZHpUcnVlKTtcblxuICAgICAgICAvLyBQcm9qZWN0IG9udG8gcGxheWVyJ3MgY3VycmVudCBlc3RpbWF0ZWQgWi1wbGFuZVxuICAgICAgICBjb25zdCBkekVzdCA9IChiLnogLSB0aGlzLmVzdGltYXRlZFopIC8gMTYwO1xuICAgICAgICBjb25zdCBwcm9qZWN0ZWQyRCA9IE1hdGguc3FydChNYXRoLm1heCgwLjAwMDQsIHRydWVEaXN0M0QgKiB0cnVlRGlzdDNEIC0gZHpFc3QgKiBkekVzdCkpO1xuICAgICAgICBjb25zdCByaW5nUHggPSBwcm9qZWN0ZWQyRCAqIHRoaXMucmFkYXJSYWRpdXM7XG5cbiAgICAgICAgLy8gR29sZGVuIHRyaWFuZ3VsYXRpb24gcmFuZ2UgYXJjXG4gICAgICAgIHRoaXMucmFkYXJHZngubGluZVN0eWxlKFxuICAgICAgICAgIHRoaXMuZml4UmVhZHkgPyAyLjQgOiAxLjcsXG4gICAgICAgICAgdGhpcy5maXhSZWFkeSA/IDB4N2JmMWE4IDogMHhmNWM1NDIsXG4gICAgICAgICAgdGhpcy5maXhSZWFkeSA/IDAuNzIgOiAwLjQ4LFxuICAgICAgICApO1xuICAgICAgICB0aGlzLnJhZGFyR2Z4LnN0cm9rZUNpcmNsZShicC54LCBicC55LCByaW5nUHgpO1xuXG4gICAgICAgIC8vIEZhaW50IGJlYXJpbmcgcmF5IGZyb20gYmVhY29uIHRvd2FyZCBzcGFjZWNyYWZ0XG4gICAgICAgIHRoaXMucmFkYXJHZngubGluZVN0eWxlKDEsIDB4ZjVjNTQyLCAwLjI0KTtcbiAgICAgICAgdGhpcy5yYWRhckdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5yYWRhckdmeC5tb3ZlVG8oYnAueCwgYnAueSk7XG4gICAgICAgIHRoaXMucmFkYXJHZngubGluZVRvKGNyYWZ0UG9zLngsIGNyYWZ0UG9zLnkpO1xuICAgICAgICB0aGlzLnJhZGFyR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgICAvLyBMb2NrZWQgYmFkZ2UgaGFsb1xuICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDEuOCwgMHg3YmYxYTgsIDAuODUpO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKGJwLngsIGJwLnksIDIyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUYXJnZXQgY29udmVyZ2VuY2UgcmV0aWNsZSBhcm91bmQgc3BhY2VjcmFmdFxuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHJldENvbG9yID0gdGhpcy5maXhSZWFkeSA/IDB4N2JmMWE4IDogMHhmNWM1NDI7XG4gICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDEuOCwgcmV0Q29sb3IsIDAuOSk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKGNyYWZ0UG9zLngsIGNyYWZ0UG9zLnksIDIwKTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5tb3ZlVG8oY3JhZnRQb3MueCAtIDI4LCBjcmFmdFBvcy55KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lVG8oY3JhZnRQb3MueCAtIDE0LCBjcmFmdFBvcy55KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5tb3ZlVG8oY3JhZnRQb3MueCArIDE0LCBjcmFmdFBvcy55KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lVG8oY3JhZnRQb3MueCArIDI4LCBjcmFmdFBvcy55KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5tb3ZlVG8oY3JhZnRQb3MueCwgY3JhZnRQb3MueSAtIDI4KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lVG8oY3JhZnRQb3MueCwgY3JhZnRQb3MueSAtIDE0KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5tb3ZlVG8oY3JhZnRQb3MueCwgY3JhZnRQb3MueSArIDE0KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lVG8oY3JhZnRQb3MueCwgY3JhZnRQb3MueSArIDI4KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQdGFNb2RlKCk6IHZvaWQge1xuICAgIC8vIEhpZGUgR1BTIHNwcml0ZXNcbiAgICB0aGlzLmNyYWZ0U3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5iZWFjb25TcHJpdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLmJlYWNvblNwcml0ZXNbaV0uc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLmJlYWNvbkxhYmVsc1tpXS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICBjb25zdCBtaXNzaW9uID0gUFRBX01JU1NJT05TW3RoaXMucHRhSW5kZXhdO1xuICAgIGNvbnN0IHNyY1BvcyA9IHRoaXMubm9ybVRvU2NyZWVuKG1pc3Npb24uc291cmNlWCwgbWlzc2lvbi5zb3VyY2VZKTtcblxuICAgIC8vIElmIGRldGVjdGVkLCBkcmF3IHB1bHNpbmcgcXVhZHJ1cG9sYXIgZ3Jhdml0YXRpb25hbCB3YXZlIHJpbmdzIGFyb3VuZCBTTUJIIHBhaXJcbiAgICBpZiAodGhpcy5wdGFHd0RldGVjdGVkKSB7XG4gICAgICBmb3IgKGxldCBrID0gMDsgayA8IDM7IGsrKykge1xuICAgICAgICBjb25zdCB3YXZlUiA9ICgodGhpcy5zaW1UaW1lICogNTUgKyBrICogNjApICUgKHRoaXMucmFkYXJSYWRpdXMgKiAwLjkpKSArIDIwO1xuICAgICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDAuNiAtIHdhdmVSIC8gKHRoaXMucmFkYXJSYWRpdXMgKiAxLjEpKTtcbiAgICAgICAgdGhpcy5yYWRhckdmeC5saW5lU3R5bGUoMiwgMHhmZmQ3MDAsIGFscGhhKTtcbiAgICAgICAgdGhpcy5yYWRhckdmeC5zdHJva2VDaXJjbGUoc3JjUG9zLngsIHNyY1Bvcy55LCB3YXZlUik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBhbGwgNjAgbWlsbGlzZWNvbmQgcHVsc2FycyB3aXRoIGxpdmUgdGltaW5nIHJlc2lkdWFsIGhhbG9zXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHRhUHVsc2Fycykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9TY3JlZW4ocC54LCBwLnkpO1xuICAgICAgY29uc3QgbWFnID0gTWF0aC5taW4oMSwgTWF0aC5hYnMocC5yZXNpZHVhbE5zKSAvIDQ4KTtcbiAgICAgIGNvbnN0IGlzRWFybHkgPSBwLnJlc2lkdWFsTnMgPj0gMDtcbiAgICAgIGNvbnN0IGhhbG9Db2xvciA9IGlzRWFybHkgPyAweGZmZDcwMCA6IDB4NWNjOGZmO1xuXG4gICAgICAvLyBUaW1pbmcgcmVzaWR1YWwgaGFsb1xuICAgICAgaWYgKG1hZyA+IDAuMDgpIHtcbiAgICAgICAgdGhpcy5yYWRhckdmeC5maWxsU3R5bGUoaGFsb0NvbG9yLCAwLjE0ICsgbWFnICogMC4zNCk7XG4gICAgICAgIHRoaXMucmFkYXJHZnguZmlsbENpcmNsZShwb3MueCwgcG9zLnksIDQgKyBtYWcgKiAxMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFB1bHNhciBzdGFyIGNvcmVcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBwLmlkID09PSB0aGlzLnB0YVNlbGVjdGVkUHVsc2FySWQ7XG4gICAgICB0aGlzLnJhZGFyR2Z4LmZpbGxTdHlsZShpc1NlbGVjdGVkID8gMHhmZmZmZmYgOiAweGZmZjNjNCwgMC45NSk7XG4gICAgICB0aGlzLnJhZGFyR2Z4LmZpbGxDaXJjbGUocG9zLngsIHBvcy55LCBpc1NlbGVjdGVkID8gNC4yIDogMi41KTtcblxuICAgICAgaWYgKGlzU2VsZWN0ZWQpIHtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgxLjYsIDB4ZmZkNzAwLCAwLjkpO1xuICAgICAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKHBvcy54LCBwb3MueSwgMTEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgR1cgU291cmNlIFJldGljbGUgY29udHJvbGxlZCBieSBwbGF5ZXJcbiAgICBjb25zdCByZXQgPSB0aGlzLm5vcm1Ub1NjcmVlbih0aGlzLnB0YVJldGljbGVYLCB0aGlzLnB0YVJldGljbGVZKTtcbiAgICBjb25zdCByZXRDb2xvciA9IHRoaXMucHRhQ2FuTG9jayB8fCB0aGlzLnB0YUd3RGV0ZWN0ZWQgPyAweDdiZjFhOCA6IDB4ZmZkNzAwO1xuICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoMiwgcmV0Q29sb3IsIDAuOTIpO1xuICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUocmV0LngsIHJldC55LCAyNik7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgxLjIsIHJldENvbG9yLCAwLjU1KTtcbiAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKHJldC54LCByZXQueSwgNDApO1xuICAgIHRoaXMub3ZlcmxheUdmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLm92ZXJsYXlHZngubW92ZVRvKHJldC54IC0gMzQsIHJldC55KTtcbiAgICB0aGlzLm92ZXJsYXlHZngubGluZVRvKHJldC54IC0gMTYsIHJldC55KTtcbiAgICB0aGlzLm92ZXJsYXlHZngubW92ZVRvKHJldC54ICsgMTYsIHJldC55KTtcbiAgICB0aGlzLm92ZXJsYXlHZngubGluZVRvKHJldC54ICsgMzQsIHJldC55KTtcbiAgICB0aGlzLm92ZXJsYXlHZngubW92ZVRvKHJldC54LCByZXQueSAtIDM0KTtcbiAgICB0aGlzLm92ZXJsYXlHZngubGluZVRvKHJldC54LCByZXQueSAtIDE2KTtcbiAgICB0aGlzLm92ZXJsYXlHZngubW92ZVRvKHJldC54LCByZXQueSArIDE2KTtcbiAgICB0aGlzLm92ZXJsYXlHZngubGluZVRvKHJldC54LCByZXQueSArIDM0KTtcbiAgICB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gVEVMRU1FVFJZICYgU05BUFNIT1QgPT09PT09PT09PT09PT09PT09PT1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgbG9ja2VkQ291bnQgPSB0aGlzLmJlYWNvbnMuZmlsdGVyKChiKSA9PiBiLmxvY2tlZCkubGVuZ3RoO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuU3RhdGUsXG4gICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcmFuazogY29tcHV0ZVJhbmsodGhpcy5zY29yZSksXG4gICAgICB3YXlwb2ludEluZGV4OiB0aGlzLndheXBvaW50SW5kZXgsXG4gICAgICBwdGFJbmRleDogdGhpcy5wdGFJbmRleCxcbiAgICAgIGxvY2tlZEJlYWNvbnM6IGxvY2tlZENvdW50LFxuICAgICAgdG90YWxCZWFjb25zOiB0aGlzLmJlYWNvbnMubGVuZ3RoLFxuICAgICAgZml4UmVhZHk6IHRoaXMuZml4UmVhZHksXG4gICAgICB3YXJwaW5nOiB0aGlzLndhcnBpbmcsXG4gICAgICBnd0RldGVjdGVkOiB0aGlzLnB0YUd3RGV0ZWN0ZWQsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgYWN0aXZlQ29uY2VwdElkOiB0aGlzLmFjdGl2ZUNvbmNlcHRJZCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuZXN0aW1hdGVkWCAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5lc3RpbWF0ZWRZICogMTAwKSAvIDEwMCxcbiAgICAgICAgejogTWF0aC5yb3VuZCh0aGlzLmVzdGltYXRlZFopLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRUdXRvcmlhbEhpbnQoKTogc3RyaW5nIHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJykgcmV0dXJuIG51bGw7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2dwcycpIHtcbiAgICAgIGNvbnN0IGxvY2tlZENvdW50ID0gdGhpcy5iZWFjb25zLmZpbHRlcigoYikgPT4gYi5sb2NrZWQpLmxlbmd0aDtcbiAgICAgIGlmIChsb2NrZWRDb3VudCA9PT0gMCkge1xuICAgICAgICByZXR1cm4gJ1N0ZXAgMTogV2F0Y2ggdGhlIGdsb3dpbmcgcHVsc2FyXHUyMDE5cyB3aGl0ZSBwdWxzZSBuZWVkbGUuIFRhcCBMT0NLIEJFQUNPTiAob3IgU3BhY2UpIHdoZW4gaXQgZW50ZXJzIHRoZSBnb2xkIHN5bmMgem9uZSEnO1xuICAgICAgfVxuICAgICAgaWYgKGxvY2tlZENvdW50IDwgNCkge1xuICAgICAgICByZXR1cm4gYFN0ZXAgMjogR3JlYXQgbG9jayEgU2VsZWN0IGFuZCBsb2NrIHRoZSByZW1haW5pbmcgbWlsbGlzZWNvbmQgcHVsc2FycyAoJHtsb2NrZWRDb3VudH0vNCBsb2NrZWQpIHRvIGJ1aWxkIHlvdXIgM0QgZml4LmA7XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuZml4UmVhZHkpIHtcbiAgICAgICAgcmV0dXJuICdTdGVwIDM6IERyYWcgb24gdGhlIHJhZGFyIHRvIG1vdmUgeW91ciBzaGlwIGludG8gdGhlIGdvbGRlbiByaW5nIG92ZXJsYXAsIGFuZCBzbGlkZSBaLUF4aXMgRGVwdGggdW50aWwgYWxsIDQgcmluZ3MgbWVldCEnO1xuICAgICAgfVxuICAgICAgcmV0dXJuICdTdGVwIDQ6IDNEIEdhbGFjdGljIEdQUyBGaXggbG9ja2VkISBQcmVzcyBFTkdBR0UgV0FSUCBKVU1QIHRvIGxhdW5jaCB0byB0aGUgbmV4dCBzdGVsbGFyIHdheXBvaW50Lic7XG4gICAgfVxuICAgIGlmICh0aGlzLnB0YUd3RGV0ZWN0ZWQpIHtcbiAgICAgIHJldHVybiAnR3Jhdml0YXRpb25hbCBXYXZlIHNpZ25hdHVyZSBjb25maXJtZWQhIE9yYml0aW5nIFN1cGVybWFzc2l2ZSBCbGFjayBIb2xlIFBhaXIgbWFwcGVkLic7XG4gICAgfVxuICAgIGlmICh0aGlzLnB0YVNuclBjdCA8IDc4KSB7XG4gICAgICByZXR1cm4gJ1N0ZXAgMTogU2xpZGUgdGhlIEZyZXF1ZW5jeSBGaWx0ZXIgKG5IeikgdW50aWwgdGhlIGJhY2tncm91bmQgbm9pc2UgZHJvcHMgYW5kIGEgZ29sZC9ibHVlIHJpcHBsZSBwYXR0ZXJuIGVtZXJnZXMuJztcbiAgICB9XG4gICAgcmV0dXJuICdTdGVwIDI6IFRhcCBvciBkcmFnIG9uIHRoZSBza3kgbWFwIHRvIGNlbnRlciB0aGUgcmV0aWNsZSBvdmVyIHRoZSBjb3JyZWxhdGVkIHJpcHBsZSwgdGhlbiBwcmVzcyBMT0NLIEdXIFNJR05BVFVSRSEnO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNlbGVjdGVkUmVzaWR1YWxTZXJpZXMoKTogbnVtYmVyW10ge1xuICAgIGNvbnN0IHAgPSB0aGlzLnB0YVB1bHNhcnNbdGhpcy5wdGFTZWxlY3RlZFB1bHNhcklkXTtcbiAgICBpZiAoIXApIHJldHVybiBbXTtcbiAgICBjb25zdCBtaXNzaW9uID0gUFRBX01JU1NJT05TW3RoaXMucHRhSW5kZXhdO1xuICAgIGNvbnN0IGZyZXFEaWZmID0gTWF0aC5hYnModGhpcy5wdGFGaWx0ZXJGcmVxIC0gbWlzc2lvbi50YXJnZXRGcmVxTmh6KTtcbiAgICBjb25zdCBjbGFyaXR5ID0gTWF0aC5leHAoLShmcmVxRGlmZiAqIGZyZXFEaWZmKSAvIDIuMik7XG4gICAgY29uc3Qgbm9pc2VTdXBwcmVzc2lvbiA9IDEgLSBjbGFyaXR5ICogMC44MjtcblxuICAgIGNvbnN0IHNhbXBsZXM6IG51bWJlcltdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MDsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5zaW1UaW1lIC0gKDQwIC0gaSkgKiAwLjA4O1xuICAgICAgY29uc3Qgbm9pc2UgPSBNYXRoLnNpbih0ICogcC5ub2lzZUZyZXEgKyBwLm5vaXNlUGhhc2UpICogcC5ub2lzZUFtcCAqIG5vaXNlU3VwcHJlc3Npb247XG4gICAgICBjb25zdCBndyA9IE1hdGguc2luKHQgKiAyLjYpICogcC5nd1N0cmVuZ3RoICogcC5xdWFkU2lnbiAqICgxNiArIGNsYXJpdHkgKiA0Mik7XG4gICAgICBzYW1wbGVzLnB1c2gobm9pc2UgKyBndyk7XG4gICAgfVxuICAgIHJldHVybiBzYW1wbGVzO1xuICB9XG5cbiAgcHVibGljIGVtaXRUZWxlbWV0cnkoKTogdm9pZCB7XG4gICAgY29uc3Qgd3AgPSBHUFNfV0FZUE9JTlRTW3RoaXMud2F5cG9pbnRJbmRleF07XG4gICAgY29uc3QgcHRhTWlzc2lvbiA9IFBUQV9NSVNTSU9OU1t0aGlzLnB0YUluZGV4XTtcbiAgICBjb25zdCBzZWxlY3RlZFAgPSB0aGlzLnB0YVB1bHNhcnNbdGhpcy5wdGFTZWxlY3RlZFB1bHNhcklkXTtcblxuICAgIGNvbnN0IHRlbGVtZXRyeTogSHVkVGVsZW1ldHJ5ID0ge1xuICAgICAgc25hcHNob3Q6IHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgd2F5cG9pbnROYW1lOiB0aGlzLm1vZGUgPT09ICdncHMnID8gd3AubmFtZSA6IHB0YU1pc3Npb24ubmFtZSxcbiAgICAgIHdheXBvaW50U2VjdG9yOiB0aGlzLm1vZGUgPT09ICdncHMnID8gd3Auc2VjdG9yIDogJzYwLVB1bHNhciBBbGwtU2t5IEFycmF5JyxcbiAgICAgIHdheXBvaW50RGlzdGFuY2U6IHRoaXMubW9kZSA9PT0gJ2dwcycgPyB3cC5kaXN0YW5jZUxhYmVsIDogYCR7cHRhTWlzc2lvbi5kaXN0YW5jZU1seX0gTWx5IFRhcmdldGAsXG4gICAgICBvYmplY3RpdmU6IHRoaXMubW9kZSA9PT0gJ2dwcycgPyB3cC5vYmplY3RpdmUgOiAnSXNvbGF0ZSB0aGUgY29ycmVsYXRlZCBuYW5vaGVydHogZ3Jhdml0YXRpb25hbCB3YXZlIHdvYmJsZS4nLFxuICAgICAgYmVhY29uczogdGhpcy5iZWFjb25zLm1hcCgoYikgPT4gKHsgLi4uYiB9KSksXG4gICAgICBzZWxlY3RlZEJlYWNvbkluZGV4OiB0aGlzLnNlbGVjdGVkQmVhY29uSW5kZXgsXG4gICAgICBlc3RpbWF0ZWRYOiB0aGlzLmVzdGltYXRlZFgsXG4gICAgICBlc3RpbWF0ZWRZOiB0aGlzLmVzdGltYXRlZFksXG4gICAgICBlc3RpbWF0ZWRaOiB0aGlzLmVzdGltYXRlZFosXG4gICAgICBmaXhFcnJvckttOiB0aGlzLmZpeEVycm9yS20sXG4gICAgICBmaXhBY2N1cmFjeVBjdDogdGhpcy5maXhBY2N1cmFjeVBjdCxcbiAgICAgIGZpeFJlYWR5OiB0aGlzLmZpeFJlYWR5LFxuICAgICAgd2FycGluZzogdGhpcy53YXJwaW5nLFxuICAgICAgdHV0b3JpYWxIaW50OiB0aGlzLmdldFR1dG9yaWFsSGludCgpLFxuICAgICAgcHRhTWlzc2lvbixcbiAgICAgIHB0YUZpbHRlckZyZXE6IHRoaXMucHRhRmlsdGVyRnJlcSxcbiAgICAgIHB0YVNuclBjdDogdGhpcy5wdGFTbnJQY3QsXG4gICAgICBwdGFBbGlnbm1lbnRQY3Q6IHRoaXMucHRhQWxpZ25tZW50UGN0LFxuICAgICAgcHRhQ2FuTG9jazogdGhpcy5wdGFDYW5Mb2NrLFxuICAgICAgcHRhU2VsZWN0ZWRQdWxzYXJOYW1lOiBzZWxlY3RlZFAgPyBgJHtzZWxlY3RlZFAuY2F0YWxvZ05hbWV9ICgke3NlbGVjdGVkUC5zcGluSHp9IEh6KWAgOiAnUFNSIEFycmF5JyxcbiAgICAgIHB0YVNlbGVjdGVkUmVzaWR1YWxTZXJpZXM6IHRoaXMuYnVpbGRTZWxlY3RlZFJlc2lkdWFsU2VyaWVzKCksXG4gICAgICBwdGFHd0RldGVjdGVkOiB0aGlzLnB0YUd3RGV0ZWN0ZWQsXG4gICAgfTtcblxuICAgIGdhbWVCdXMuZW1pdCgndGVsZW1ldHJ5OnVwZGF0ZScsIHRlbGVtZXRyeSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRCcmllZiwgR2xvc3NhcnlUZXJtLCBHcHNXYXlwb2ludCwgUHRhTWlzc2lvbiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX1RFUk1TOiBHbG9zc2FyeVRlcm1bXSA9IFtcbiAge1xuICAgIGlkOiAnbWlsbGlzZWNvbmQtcHVsc2FyJyxcbiAgICB0ZXJtOiAnTWlsbGlzZWNvbmQgUHVsc2FyJyxcbiAgICBzaG9ydERlZjogJ0Egc3VwZXItZGVuc2Ugc3Bpbm5pbmcgbmV1dHJvbiBzdGFyIHRoYXQgcm90YXRlcyBodW5kcmVkcyBvZiB0aW1lcyBldmVyeSBzaW5nbGUgc2Vjb25kLicsXG4gICAga2lkRnJpZW5kbHlBbmFsb2d5OiAnSW1hZ2luZSBhIGNpdHktc2l6ZWQgc3RhciBzcGlubmluZyBmYXN0ZXIgdGhhbiBhIGtpdGNoZW4gYmxlbmRlciwgZmxhc2hpbmcgcmFkaW8gYW5kIFgtcmF5IGJlYW1zIGxpa2UgYSBjb3NtaWMgbGlnaHRob3VzZSEnLFxuICAgIHJlYWxXb3JsZEZhY3Q6ICdNaWxsaXNlY29uZCBwdWxzYXJzIGFyZSBcInJlY3ljbGVkXCIgYnkgc2lwaG9uaW5nIGdhcyBmcm9tIGEgY29tcGFuaW9uIHN0YXIsIHdoaWNoIHNwaW5zIHRoZW0gdXAgdG8gYXN0b25pc2hpbmcgc3BlZWRzIHdpdGggY2xvY2sgc3RhYmlsaXR5IHJpdmFsaW5nIEVhcnRoXHUyMDE5cyBiZXN0IGF0b21pYyBjbG9ja3MuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndHJpYW5ndWxhdGlvbicsXG4gICAgdGVybTogJ0dhbGFjdGljIEdQUyBUcmlhbmd1bGF0aW9uJyxcbiAgICBzaG9ydERlZjogJ0ZpbmRpbmcgYSBzcGFjZWNyYWZ0XHUyMDE5cyBleGFjdCAzRCBsb2NhdGlvbiBpbiBzcGFjZSBieSBtZWFzdXJpbmcgYXJyaXZhbCB0aW1lcyBmcm9tIGF0IGxlYXN0IDQgcHVsc2FyIGJlYWNvbnMuJyxcbiAgICBraWRGcmllbmRseUFuYWxvZ3k6ICdKdXN0IGxpa2UgR1BTIHNhdGVsbGl0ZXMgdGVsbCB5b3VyIHBob25lIHdoZXJlIHlvdSBhcmUgb24gRWFydGgsIHB1bHNhciBsaWdodGhvdXNlcyB0ZWxsIGEgc3BhY2VzaGlwIHdoZXJlIGl0IGlzIGFueXdoZXJlIGluIHRoZSBNaWxreSBXYXkhJyxcbiAgICByZWFsV29ybGRGYWN0OiAnTkFTQVx1MjAxOXMgU0VYVEFOVCBleHBlcmltZW50IGFib2FyZCB0aGUgSW50ZXJuYXRpb25hbCBTcGFjZSBTdGF0aW9uIHByb3ZlZCB0aGF0IHNwYWNlY3JhZnQgY2FuIG5hdmlnYXRlIGF1dG9ub21vdXNseSB1c2luZyBtaWxsaXNlY29uZCBwdWxzYXIgWC1yYXkgdGltaW5nLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3B1bHNlLW9mZnNldCcsXG4gICAgdGVybTogJ1B1bHNlIEFycml2YWwgT2Zmc2V0JyxcbiAgICBzaG9ydERlZjogJ1RoZSB0aW55IGRpZmZlcmVuY2UgaW4gd2hlbiBhIHB1bHNhciBmbGFzaCBhcnJpdmVzIGF0IHlvdXIgc2hpcCBjb21wYXJlZCB0byB3aGVuIGl0IHdvdWxkIGFycml2ZSBhdCB0aGUgU29sYXIgU3lzdGVtIGNlbnRlci4nLFxuICAgIGtpZEZyaWVuZGx5QW5hbG9neTogJ0lmIHlvdSB3YWxrIHRvd2FyZCBhIGxpZ2h0aG91c2UsIGVhY2ggZmxhc2ggcmVhY2hlcyB5b3UgYSBzcGxpdCBzZWNvbmQgc29vbmVyLiBNZWFzdXJpbmcgdGhhdCB0aW55IHRpbWUgc2hpZnQgcmV2ZWFscyB5b3VyIGRpc3RhbmNlIScsXG4gICAgcmVhbFdvcmxkRmFjdDogJ0xpZ2h0IHRyYXZlbHMgMzAwIGtpbG9tZXRlcnMgaW4ganVzdCAxIG1pbGxpc2Vjb25kIFx1MjAxNCBzbyB0aW1pbmcgcHVsc2VzIHRvIG1pY3Jvc2Vjb25kcyBwaW5wb2ludHMgYSBkZWVwLXNwYWNlIHByb2JlIHdpdGhpbiBhIGZldyBraWxvbWV0ZXJzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dhbGFjdGljLXonLFxuICAgIHRlcm06ICdHYWxhY3RpYyBBbHRpdHVkZSAoWi1BeGlzKScsXG4gICAgc2hvcnREZWY6ICdIb3cgZmFyIGFib3ZlIG9yIGJlbG93IHRoZSBmbGF0IGRpc2sgb2YgdGhlIE1pbGt5IFdheSBnYWxheHkgeW91ciBzcGFjZWNyYWZ0IGlzIGxvY2F0ZWQuJyxcbiAgICBraWRGcmllbmRseUFuYWxvZ3k6ICdBIGZsYXQgbWFwIHNob3dzIE5vcnRoLVNvdXRoIChZKSBhbmQgRWFzdC1XZXN0IChYKSwgd2hpbGUgdGhlIFotYXhpcyBpcyBsaWtlIHlvdXIgYWlycGxhbmVcdTIwMTlzIGFsdGl0dWRlIGFib3ZlIG9yIGJlbG93IHRoZSBjbG91ZHMuJyxcbiAgICByZWFsV29ybGRGYWN0OiAnQmVjYXVzZSBzcGFjZSBpcyAzRCwgeW91IG5lZWQgYSA0dGggcHVsc2FyIGJlYWNvbiB0byBsb2NrIGRvd24geW91ciBaLWFsdGl0dWRlIGFuZCBjbG9jayBvZmZzZXQgYXQgdGhlIHNhbWUgdGltZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwdGEnLFxuICAgIHRlcm06ICdQdWxzYXIgVGltaW5nIEFycmF5IChQVEEpJyxcbiAgICBzaG9ydERlZjogJ0EgZ2FsYXh5LXNpemVkIG9ic2VydmF0b3J5IHRoYXQgbW9uaXRvcnMgZG96ZW5zIG9mIG1pbGxpc2Vjb25kIHB1bHNhcnMgc2ltdWx0YW5lb3VzbHkgdG8gZGV0ZWN0IGdyYXZpdGF0aW9uYWwgd2F2ZXMuJyxcbiAgICBraWRGcmllbmRseUFuYWxvZ3k6ICdQaWN0dXJlIDYwIGNvc21pYyBtZXRyb25vbWVzIHRpY2tpbmcgaW4gcGVyZmVjdCB1bmlzb24gYWNyb3NzIHRoZSBza3kuIElmIGEgZ2lhbnQgcmlwcGxlIHBhc3NlcyB0aHJvdWdoIHNwYWNlLCB0aGVpciBiZWF0cyB3b2JibGUgdG9nZXRoZXIhJyxcbiAgICByZWFsV29ybGRGYWN0OiAnUmVhbCBjb2xsYWJvcmF0aW9ucyBsaWtlIE5BTk9HcmF2LCBFUFRBLCBQUFRBLCBhbmQgdGhlIEludGVybmF0aW9uYWwgUHVsc2FyIFRpbWluZyBBcnJheSB3YXRjaCA2MCsgbWlsbGlzZWNvbmQgcHVsc2FycyBmb3IgZGVjYWRlcyB0byBoZWFyIHRoZSBjb3NtaWMgaHVtIG9mIG1lcmdpbmcgZ2FsYXhpZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGltaW5nLXJlc2lkdWFsJyxcbiAgICB0ZXJtOiAnVGltaW5nIFJlc2lkdWFsJyxcbiAgICBzaG9ydERlZjogJ1RoZSB0aW55IG5hbm9zZWNvbmQgd29iYmxlIGxlZnQgb3ZlciBhZnRlciBzdWJ0cmFjdGluZyBhIHB1bHNhclx1MjAxOXMgZXhwZWN0ZWQgdGlja2luZyBzY2hlZHVsZSBmcm9tIGl0cyBhY3R1YWwgYXJyaXZhbHMuJyxcbiAgICBraWRGcmllbmRseUFuYWxvZ3k6ICdJZiBhIGRydW1iZWF0IGlzIHN1cHBvc2VkIHRvIGhpdCBldmVyeSAxLjAwMDAwMCBzZWNvbmQsIGFycml2aW5nIDAuMDAwMDAwMDUwIHNlY29uZHMgZWFybHkgaXMgYSA1MC1uYW5vc2Vjb25kIHRpbWluZyByZXNpZHVhbC4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6ICdBc3Ryb25vbWVycyBsb29rIGZvciBjb3JyZWxhdGVkIHRpbWluZyByZXNpZHVhbHMgXHUyMDE0IHdoZXJlIHB1bHNhcnMgaW4gb25lIGRpcmVjdGlvbiBhcnJpdmUgZWFybHkgd2hpbGUgcHVsc2FycyA5MCBkZWdyZWVzIGF3YXkgYXJyaXZlIGxhdGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ3Jhdml0YXRpb25hbC13YXZlJyxcbiAgICB0ZXJtOiAnR3Jhdml0YXRpb25hbCBXYXZlJyxcbiAgICBzaG9ydERlZjogJ0FuIGludmlzaWJsZSByaXBwbGUgaW4gdGhlIGZhYnJpYyBvZiBzcGFjZSBhbmQgdGltZSBjYXVzZWQgYnkgbWFzc2l2ZSBhY2NlbGVyYXRpbmcgb2JqZWN0cyBsaWtlIG9yYml0aW5nIGJsYWNrIGhvbGVzLicsXG4gICAga2lkRnJpZW5kbHlBbmFsb2d5OiAnTGlrZSByaXBwbGVzIHNwcmVhZGluZyBhY3Jvc3MgYSBwb25kIHdoZW4gdHdvIHN0b25lcyBzd2lybCBhcm91bmQgZWFjaCBvdGhlciwgZ3Jhdml0YXRpb25hbCB3YXZlcyBnZW50bHkgc3RyZXRjaCBhbmQgc3F1ZWV6ZSBzcGFjZSBpdHNlbGYuJyxcbiAgICByZWFsV29ybGRGYWN0OiAnUHVsc2FyIFRpbWluZyBBcnJheXMgZGV0ZWN0IHVsdHJhLWxvdy1mcmVxdWVuY3kgKG5hbm9oZXJ0eikgZ3Jhdml0YXRpb25hbCB3YXZlcyB3aXRoIHdhdmVsZW5ndGhzIHNwYW5uaW5nIHNldmVyYWwgbGlnaHQteWVhcnMhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc21iaC1wYWlyJyxcbiAgICB0ZXJtOiAnU3VwZXJtYXNzaXZlIEJsYWNrIEhvbGUgUGFpcicsXG4gICAgc2hvcnREZWY6ICdUd28gZ2FyZ2FudHVhbiBibGFjayBob2xlcyBcdTIwMTQgZWFjaCBtaWxsaW9ucyB0byBiaWxsaW9ucyBvZiB0aW1lcyBoZWF2aWVyIHRoYW4gb3VyIFN1biBcdTIwMTQgbG9ja2VkIGluIGEgc2xvdyBvcmJpdGFsIGRhbmNlLicsXG4gICAga2lkRnJpZW5kbHlBbmFsb2d5OiAnV2hlbiB0d28gZ2FsYXhpZXMgbWVyZ2UsIHRoZSBnaWFudCBibGFjayBob2xlcyBhdCB0aGVpciBjZW50ZXJzIHNpbmsgdG9nZXRoZXIgYW5kIHdhbHR6IGZvciBtaWxsaW9ucyBvZiB5ZWFycywgY2h1cm5pbmcgc3BhY2V0aW1lIGxpa2UgYSBjb3NtaWMgYmxlbmRlci4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6ICdJbiAyMDIzLCBQdWxzYXIgVGltaW5nIEFycmF5cyBhcm91bmQgdGhlIHdvcmxkIGFubm91bmNlZCBjb21wZWxsaW5nIGV2aWRlbmNlIG9mIHRoZSBncmF2aXRhdGlvbmFsIHdhdmUgYmFja2dyb3VuZCBmcm9tIHN1cGVybWFzc2l2ZSBibGFjayBob2xlIGJpbmFyaWVzIGFjcm9zcyB0aGUgdW5pdmVyc2UuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX0JSSUVGUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdEJyaWVmPiA9IHtcbiAgaW50cm9fcHVsc2Fyczoge1xuICAgIGlkOiAnaW50cm9fcHVsc2FycycsXG4gICAgYmFkZ2U6ICdNSVNTSU9OIEJSSUVGSU5HIFx1MjAyMiBHQUxBQ1RJQyBHUFMnLFxuICAgIHRpdGxlOiAnV2VsY29tZSwgQ29zbWljIE5hdmlnYXRvciEnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnRmFyIGJleW9uZCBFYXJ0aCwgR1BTIHNhdGVsbGl0ZXMgY2Fubm90IHJlYWNoIHlvdXIgc2hpcC4gSW5zdGVhZCwgeW91IHdpbGwgbmF2aWdhdGUgdXNpbmcgTWlsbGlzZWNvbmQgUHVsc2FycyBcdTIwMTQgZGVhZCBzdGFycyBzcGlubmluZyB1cCB0byA3MDAgdGltZXMgcGVyIHNlY29uZCBsaWtlIHVsdHJhLXN0ZWFkeSBjb3NtaWMgbGlnaHRob3VzZXMuJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ05BU0FcdTIwMTlzIFNFWFRBTlQgZXhwZXJpbWVudCB1c2VzIHJlYWwgbWlsbGlzZWNvbmQgcHVsc2FycyB0byBsZXQgZGVlcC1zcGFjZSBwcm9iZXMgZmluZCB0aGVpciAzRCBsb2NhdGlvbiBhbnl3aGVyZSBpbiB0aGUgZ2FsYXh5LicsXG4gICAga2V5VGVybUlkczogWydtaWxsaXNlY29uZC1wdWxzYXInLCAndHJpYW5ndWxhdGlvbiddLFxuICB9LFxuICBpbnRyb18zZF9maXg6IHtcbiAgICBpZDogJ2ludHJvXzNkX2ZpeCcsXG4gICAgYmFkZ2U6ICdOQVZJR0FUSU9OIElOU1RSVU1FTlQgXHUyMDIyIDNEIFRSSUFOR1VMQVRJT04nLFxuICAgIHRpdGxlOiAnQ29udmVyZ2luZyB0aGUgNCBCZWFjb24gUmluZ3MnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnRWFjaCBsb2NrZWQgcHVsc2FyIGRyYXdzIGEgZ29sZGVuIHJhbmdlIHJpbmcgb24geW91ciBDb29yZGluYXRlIFJhZGFyLiBNb3ZlIHRoZSAyRCB0YXJnZXQgY3Jvc3NoYWlyIG9udG8gdGhlIHNwb3Qgd2hlcmUgdGhlIHJpbmdzIG1lZXQsIGFuZCBhZGp1c3QgdGhlIFotQXhpcyBEZXB0aCBzbGlkZXIgdW50aWwgYWxsIDQgcmluZ3Mgc25hcCBpbnRvIG9uZSBzaGFycCBnb2xkZW4gcG9pbnQhJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ1doeSA0IGJlYWNvbnMgaW5zdGVhZCBvZiAzPyBTcGFjZSBoYXMgMyBkaW1lbnNpb25zIChYLCBZLCBaKSwgYW5kIHRoZSA0dGggcHVsc2FyIHJlc29sdmVzIHlvdXIgdmVydGljYWwgWi1hbHRpdHVkZSBhYm92ZSBvciBiZWxvdyB0aGUgR2FsYWN0aWMgUGxhbmUuJyxcbiAgICBrZXlUZXJtSWRzOiBbJ3B1bHNlLW9mZnNldCcsICdnYWxhY3RpYy16J10sXG4gIH0sXG4gIGludHJvX3B0YToge1xuICAgIGlkOiAnaW50cm9fcHRhJyxcbiAgICBiYWRnZTogJ09CU0VSVkFUT1JZIE1PREUgXHUyMDIyIFBVTFNBUiBUSU1JTkcgQVJSQVknLFxuICAgIHRpdGxlOiAnTGlzdGVuaW5nIGZvciBHcmF2aXRhdGlvbmFsIFdhdmVzJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1lvdSBhcmUgbm93IG1vbml0b3JpbmcgNjAgbWlsbGlzZWNvbmQgcHVsc2FycyBhY3Jvc3MgdGhlIHNreSEgUmFuZG9tIGNvc21pYyBub2lzZSBtYWtlcyBpbmRpdmlkdWFsIHB1bHNhcnMgaml0dGVyLCBidXQgYW4gb3JiaXRpbmcgU3VwZXJtYXNzaXZlIEJsYWNrIEhvbGUgUGFpciBzZW5kcyBhIHNtb290aCwgY29ycmVsYXRlZCByaXBwbGUgdGhhdCBzdHJldGNoZXMgb25lIGF4aXMgKGdvbGQpIGFuZCBzcXVlZXplcyB0aGUgcGVycGVuZGljdWxhciBheGlzIChibHVlKS4nLFxuICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAnUmVhbCBhc3Ryb25vbWVycyBpbiB0aGUgSW50ZXJuYXRpb25hbCBQdWxzYXIgVGltaW5nIEFycmF5IChJUFRBKSB1c2UgNjArIHB1bHNhcnMgYXMgYSBnYWxheHktc2l6ZWQgZ3Jhdml0YXRpb25hbCB3YXZlIHRlbGVzY29wZSEnLFxuICAgIGtleVRlcm1JZHM6IFsncHRhJywgJ3RpbWluZy1yZXNpZHVhbCcsICdncmF2aXRhdGlvbmFsLXdhdmUnLCAnc21iaC1wYWlyJ10sXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR1BTX1dBWVBPSU5UUzogR3BzV2F5cG9pbnRbXSA9IFtcbiAge1xuICAgIGluZGV4OiAwLFxuICAgIG5hbWU6ICdQcm94aW1hIFJlbGF5JyxcbiAgICBzZWN0b3I6ICdMb2NhbCBJbnRlcnN0ZWxsYXIgQ2xvdWQnLFxuICAgIGRpc3RhbmNlTGFiZWw6ICc0LjIgTGlnaHQtWWVhcnMgZnJvbSBTb2wnLFxuICAgIG9iamVjdGl2ZTogJ0xvY2sgYWxsIDQgbWlsbGlzZWNvbmQgcHVsc2FyIGJlYWNvbnMsIHRoZW4gYWxpZ24gWCwgWSAmIFotRGVwdGggdG8gdHJpYW5ndWxhdGUgeW91ciBzaGlwLicsXG4gICAgdHJ1ZVg6IDAuMTQsXG4gICAgdHJ1ZVk6IC0wLjEsXG4gICAgdHJ1ZVo6IDI1LFxuICAgIGxvY2tXaW5kb3c6IDAuMTgsXG4gICAgZml4VG9sZXJhbmNlWFk6IDAuMTEsXG4gICAgZml4VG9sZXJhbmNlWjogMTQsXG4gICAgY29uY2VwdEJyaWVmSWQ6ICdpbnRyb19wdWxzYXJzJyxcbiAgICBiZWFjb25zOiBbXG4gICAgICB7IGNhdGFsb2dOYW1lOiAnUFNSIEowNDM3LTQ3MTUnLCBzcGluSHo6IDE3NCwgZGlzdGFuY2VMeTogNTEwLCB4OiAtMC43NiwgeTogLTAuNjIsIHo6IC00MCwgc3dlZXBTcGVlZDogMC40MiB9LFxuICAgICAgeyBjYXRhbG9nTmFtZTogJ1BTUiBKMTkwOS0zNzQ0Jywgc3Bpbkh6OiAzMzksIGRpc3RhbmNlTHk6IDM3MDAsIHg6IDAuNzgsIHk6IC0wLjU4LCB6OiA0NSwgc3dlZXBTcGVlZDogMC40OCB9LFxuICAgICAgeyBjYXRhbG9nTmFtZTogJ1BTUiBKMTcxMyswNzQ3Jywgc3Bpbkh6OiAyMTksIGRpc3RhbmNlTHk6IDM4MDAsIHg6IDAuNzIsIHk6IDAuNjgsIHo6IC0zMCwgc3dlZXBTcGVlZDogMC40NSB9LFxuICAgICAgeyBjYXRhbG9nTmFtZTogJ1BTUiBCMTkzNysyMScsIHNwaW5IejogNjQyLCBkaXN0YW5jZUx5OiAxMTUwMCwgeDogLTAuNzQsIHk6IDAuNjQsIHo6IDU1LCBzd2VlcFNwZWVkOiAwLjU0IH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAxLFxuICAgIG5hbWU6ICdPcmlvbiBTcHVyIE91dHBvc3QnLFxuICAgIHNlY3RvcjogJ09yaW9uLUN5Z251cyBBcm0nLFxuICAgIGRpc3RhbmNlTGFiZWw6ICcxLDM0MCBMaWdodC1ZZWFycyBmcm9tIFNvbCcsXG4gICAgb2JqZWN0aXZlOiAnTWVhc3VyZSA0IGRlZXBlciBwdWxzYXIgYmVhY29ucyBhbmQgdHVuZSB5b3VyIEdhbGFjdGljIFotQWx0aXR1ZGUgZm9yIGEgcHJlY2lzaW9uIDNEIGxvY2suJyxcbiAgICB0cnVlWDogLTAuMjYsXG4gICAgdHJ1ZVk6IDAuMTksXG4gICAgdHJ1ZVo6IC01MixcbiAgICBsb2NrV2luZG93OiAwLjE1LFxuICAgIGZpeFRvbGVyYW5jZVhZOiAwLjA5LFxuICAgIGZpeFRvbGVyYW5jZVo6IDExLFxuICAgIGJlYWNvbnM6IFtcbiAgICAgIHsgY2F0YWxvZ05hbWU6ICdQU1IgSjIxNDUtMDc1MCcsIHNwaW5IejogNjIsIGRpc3RhbmNlTHk6IDE3MDAsIHg6IC0wLjgyLCB5OiAtMC40NSwgejogMzAsIHN3ZWVwU3BlZWQ6IDAuNTIgfSxcbiAgICAgIHsgY2F0YWxvZ05hbWU6ICdQU1IgSjE2MDAtMzA1MycsIHNwaW5IejogMjc4LCBkaXN0YW5jZUx5OiA2MTAwLCB4OiAwLjY4LCB5OiAtMC43NCwgejogLTY1LCBzd2VlcFNwZWVkOiAwLjU4IH0sXG4gICAgICB7IGNhdGFsb2dOYW1lOiAnUFNSIEowMDMwKzA0NTEnLCBzcGluSHo6IDIwNSwgZGlzdGFuY2VMeTogMTA2MCwgeDogMC44LCB5OiAwLjU0LCB6OiAyMCwgc3dlZXBTcGVlZDogMC41NSB9LFxuICAgICAgeyBjYXRhbG9nTmFtZTogJ1BTUiBKMTc0OC0yNDQ2YWQnLCBzcGluSHo6IDcxNiwgZGlzdGFuY2VMeTogMTgwMDAsIHg6IC0wLjYyLCB5OiAwLjc4LCB6OiAtNDUsIHN3ZWVwU3BlZWQ6IDAuNjQgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDIsXG4gICAgbmFtZTogJ0NhcmluYSBOZWJ1bGEgQmVhY29uJyxcbiAgICBzZWN0b3I6ICdDYXJpbmEtU2FnaXR0YXJpdXMgQXJtJyxcbiAgICBkaXN0YW5jZUxhYmVsOiAnNyw1MDAgTGlnaHQtWWVhcnMgZnJvbSBTb2wnLFxuICAgIG9iamVjdGl2ZTogJ0Zhc3Qtc3Bpbm5pbmcgcHVsc2FycyByZXF1aXJlIHNoYXJwIHRpbWluZyEgTG9jayBhbGwgNCBzaWduYWxzIGFuZCBjb252ZXJnZSB5b3VyIDNEIGZpeC4nLFxuICAgIHRydWVYOiAwLjMsXG4gICAgdHJ1ZVk6IDAuMjQsXG4gICAgdHJ1ZVo6IDY4LFxuICAgIGxvY2tXaW5kb3c6IDAuMTMsXG4gICAgZml4VG9sZXJhbmNlWFk6IDAuMDgsXG4gICAgZml4VG9sZXJhbmNlWjogOSxcbiAgICBiZWFjb25zOiBbXG4gICAgICB7IGNhdGFsb2dOYW1lOiAnUFNSIEoxMDEyKzUzMDcnLCBzcGluSHo6IDE5MCwgZGlzdGFuY2VMeTogMjcwMCwgeDogLTAuNjgsIHk6IC0wLjcyLCB6OiAtNTAsIHN3ZWVwU3BlZWQ6IDAuNiB9LFxuICAgICAgeyBjYXRhbG9nTmFtZTogJ1BTUiBKMTY0MCsyMjI0Jywgc3Bpbkh6OiAzMTYsIGRpc3RhbmNlTHk6IDQ5MDAsIHg6IDAuODQsIHk6IC0wLjM4LCB6OiA3NSwgc3dlZXBTcGVlZDogMC42NSB9LFxuICAgICAgeyBjYXRhbG9nTmFtZTogJ1BTUiBKMDYxMy0wMjAwJywgc3Bpbkh6OiAzMjcsIGRpc3RhbmNlTHk6IDM2MDAsIHg6IDAuNTYsIHk6IDAuODIsIHo6IC0yMCwgc3dlZXBTcGVlZDogMC42OCB9LFxuICAgICAgeyBjYXRhbG9nTmFtZTogJ1BTUiBKMDk1Mi0wNjA3Jywgc3Bpbkh6OiA3MDcsIGRpc3RhbmNlTHk6IDIwMDAwLCB4OiAtMC44MiwgeTogMC40NCwgejogNjAsIHN3ZWVwU3BlZWQ6IDAuNzIgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDMsXG4gICAgbmFtZTogJ1NhZ2l0dGFyaXVzIENvcmUgUmltJyxcbiAgICBzZWN0b3I6ICdHYWxhY3RpYyBDZW50ZXIgQXBwcm9hY2gnLFxuICAgIGRpc3RhbmNlTGFiZWw6ICcyNSw2MDAgTGlnaHQtWWVhcnMgZnJvbSBTb2wnLFxuICAgIG9iamVjdGl2ZTogJ0ZpbmFsIEdhbGFjdGljIEdQUyBqdW1wISBNYXN0ZXIgNC1wdWxzYXIgdHJpYW5ndWxhdGlvbiB0byB1bmxvY2sgdGhlIDYwLVB1bHNhciBUaW1pbmcgQXJyYXkuJyxcbiAgICB0cnVlWDogLTAuMTgsXG4gICAgdHJ1ZVk6IC0wLjI4LFxuICAgIHRydWVaOiAtNzQsXG4gICAgbG9ja1dpbmRvdzogMC4xMixcbiAgICBmaXhUb2xlcmFuY2VYWTogMC4wNzUsXG4gICAgZml4VG9sZXJhbmNlWjogOCxcbiAgICBiZWFjb25zOiBbXG4gICAgICB7IGNhdGFsb2dOYW1lOiAnUFNSIEoxOTU5KzIwNDgnLCBzcGluSHo6IDYyMiwgZGlzdGFuY2VMeTogNTYwMCwgeDogLTAuODQsIHk6IC0wLjI4LCB6OiA2NSwgc3dlZXBTcGVlZDogMC42OCB9LFxuICAgICAgeyBjYXRhbG9nTmFtZTogJ1BTUiBKMTg1NyswOTQzJywgc3Bpbkh6OiAxODYsIGRpc3RhbmNlTHk6IDM5MDAsIHg6IDAuNDIsIHk6IC0wLjg0LCB6OiAtODAsIHN3ZWVwU3BlZWQ6IDAuNjIgfSxcbiAgICAgIHsgY2F0YWxvZ05hbWU6ICdQU1IgSjIzMTcrMTQzOScsIHNwaW5IejogMjkwLCBkaXN0YW5jZUx5OiA1NDAwLCB4OiAwLjgyLCB5OiAwLjQ2LCB6OiA0MCwgc3dlZXBTcGVlZDogMC43IH0sXG4gICAgICB7IGNhdGFsb2dOYW1lOiAnUFNSIEoxNzQ4LTI0NDZhZCcsIHNwaW5IejogNzE2LCBkaXN0YW5jZUx5OiAxODAwMCwgeDogLTAuNDQsIHk6IDAuODIsIHo6IC03MCwgc3dlZXBTcGVlZDogMC43NSB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUFRBX01JU1NJT05TOiBQdGFNaXNzaW9uW10gPSBbXG4gIHtcbiAgICBpbmRleDogMCxcbiAgICBuYW1lOiAnT2JzZXJ2YXRpb24gMDEgXHUyMDIyIFZpcmdvIENsdXN0ZXInLFxuICAgIHNvdXJjZU5hbWU6ICdTTUJIIEJpbmFyeSBPSi0yODcgQW5hbG9nJyxcbiAgICBkaXN0YW5jZU1seTogNTQsXG4gICAgbWFzc0JpbGxpb25TdW5zOiAzLjQsXG4gICAgb3JiaXRhbFBlcmlvZFllYXJzOiA3LjUsXG4gICAgdGFyZ2V0RnJlcU5oejogNi40LFxuICAgIHNvdXJjZVg6IDAuMjgsXG4gICAgc291cmNlWTogLTAuMjIsXG4gICAgcG9sYXJBbmdsZTogMC40NSxcbiAgICBkaXNjb3ZlcnlOb3RlOlxuICAgICAgJ1lvdSBpc29sYXRlZCBhIDYuNCBuYW5vaGVydHogZ3Jhdml0YXRpb25hbCB3YXZlISBUd28gc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGVzIHRvdGFsaW5nIDMuNCBiaWxsaW9uIFN1bnMgYXJlIHdhcnBpbmcgc3BhY2V0aW1lIGFjcm9zcyBvdXIgNjAtcHVsc2FyIG5ldHdvcmsuJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAxLFxuICAgIG5hbWU6ICdPYnNlcnZhdGlvbiAwMiBcdTIwMjIgQ29tYSBTdXBlcmNsdXN0ZXInLFxuICAgIHNvdXJjZU5hbWU6ICdTTUJIIEJpbmFyeSBOR0MtNDg4OSBQYWlyJyxcbiAgICBkaXN0YW5jZU1seTogMzIwLFxuICAgIG1hc3NCaWxsaW9uU3VuczogMTIuOCxcbiAgICBvcmJpdGFsUGVyaW9kWWVhcnM6IDQuMSxcbiAgICB0YXJnZXRGcmVxTmh6OiAxMS4yLFxuICAgIHNvdXJjZVg6IC0wLjM0LFxuICAgIHNvdXJjZVk6IDAuMjYsXG4gICAgcG9sYXJBbmdsZTogMS4xOCxcbiAgICBkaXNjb3ZlcnlOb3RlOlxuICAgICAgJ1JlbWFya2FibGUhIEF0IDExLjIgbkh6LCB0aGlzIGNvbG9zc2FsIHBhaXIgb2YgYmxhY2sgaG9sZXMgc3RyZXRjaGVzIHB1bHNhciBhcnJpdmFsIHRpbWVzIGJ5IDQ1IG5hbm9zZWNvbmRzIGFsb25nIG9uZSBheGlzIHdoaWxlIGNvbXByZXNzaW5nIHRoZSBwZXJwZW5kaWN1bGFyIGF4aXMuJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAyLFxuICAgIG5hbWU6ICdPYnNlcnZhdGlvbiAwMyBcdTIwMjIgUGVyc2V1cyBDb3JlJyxcbiAgICBzb3VyY2VOYW1lOiAnU01CSCBCaW5hcnkgM0MtODQgU3lzdGVtJyxcbiAgICBkaXN0YW5jZU1seTogMjQwLFxuICAgIG1hc3NCaWxsaW9uU3VuczogOC42LFxuICAgIG9yYml0YWxQZXJpb2RZZWFyczogNS44LFxuICAgIHRhcmdldEZyZXFOaHo6IDguOCxcbiAgICBzb3VyY2VYOiAwLjA4LFxuICAgIHNvdXJjZVk6IDAuMzYsXG4gICAgcG9sYXJBbmdsZTogMi4xNSxcbiAgICBkaXNjb3ZlcnlOb3RlOlxuICAgICAgJ0dyYXZpdGF0aW9uYWwgd2F2ZSBzaWduYXR1cmUgbWFwcGVkISBCeSBjb21iaW5pbmcgNjAgbWlsbGlzZWNvbmQgcHVsc2FycywgeW91IHR1cm5lZCB0aGUgTWlsa3kgV2F5IGl0c2VsZiBpbnRvIGEgY29zbWljIG9ic2VydmF0b3J5LicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVJhbmsoc2NvcmU6IG51bWJlcik6IHN0cmluZyB7XG4gIGlmIChzY29yZSA+PSAyNDAwKSByZXR1cm4gJ0xlYWQgUFRBIEFzdHJvcGh5c2ljaXN0JztcbiAgaWYgKHNjb3JlID49IDE1MDApIHJldHVybiAnUHVsc2FyIENhcnRvZ3JhcGhlcic7XG4gIGlmIChzY29yZSA+PSA3MDApIHJldHVybiAnVGVsZW1ldHJ5IEFuYWx5c3QnO1xuICByZXR1cm4gJ0NhZGV0IE5hdmlnYXRvcic7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRHbG9zc2FyeVRlcm0oaWQ6IHN0cmluZyk6IEdsb3NzYXJ5VGVybSB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiBHTE9TU0FSWV9URVJNUy5maW5kKCh0KSA9PiB0LmlkID09PSBpZCk7XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAncHVsc2FyX25hdl9zYXZlX3YxJztcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgY29tcGxldGVkV2F5cG9pbnRzOiBbXSxcbiAgY29tcGxldGVkUHRhTWlzc2lvbnM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZE5hdmlnYXRvclNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAgIGNvbXBsZXRlZFdheXBvaW50czogW10sXG4gICAgICBjb21wbGV0ZWRQdGFNaXNzaW9uczogW10sXG4gICAgICBzZWVuQ29uY2VwdHM6IFtdLFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICBjb21wbGV0ZWRXYXlwb2ludHM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZFdheXBvaW50cylcbiAgICAgID8gcmF3LmNvbXBsZXRlZFdheXBvaW50cy5maWx0ZXIoKG4pID0+IE51bWJlci5pc0Zpbml0ZShuKSlcbiAgICAgIDogW10sXG4gICAgY29tcGxldGVkUHRhTWlzc2lvbnM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZFB0YU1pc3Npb25zKVxuICAgICAgPyByYXcuY29tcGxldGVkUHRhTWlzc2lvbnMuZmlsdGVyKChuKSA9PiBOdW1iZXIuaXNGaW5pdGUobikpXG4gICAgICA6IFtdLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKVxuICAgICAgPyByYXcuc2VlbkNvbmNlcHRzLmZpbHRlcigocyk6IHMgaXMgc3RyaW5nID0+IHR5cGVvZiBzID09PSAnc3RyaW5nJylcbiAgICAgIDogW10sXG4gICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4ocmF3LnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVOYXZpZ2F0b3JQcm9ncmVzcyhkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYmluZE5hdmlnYXRvckF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiAoe1xuICAgICAgW1NBVkVfS0VZXTogZ2V0U25hcHNob3QoKSxcbiAgICAgIGhpZ2hfc2NvcmU6IGdldFNuYXBzaG90KCkuaGlnaFNjb3JlLFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgKTtcbn1cbiIsICJpbXBvcnQge1xuICBDT05DRVBUX0JSSUVGUyxcbiAgR0xPU1NBUllfVEVSTVMsXG4gIEdQU19XQVlQT0lOVFMsXG4gIGdldEdsb3NzYXJ5VGVybSxcbn0gZnJvbSAnLi4vZGF0YS9jdXJyaWN1bHVtJztcbmltcG9ydCB7IGdhbWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IGdhbWVCdXMsIHR5cGUgSHVkVGVsZW1ldHJ5IH0gZnJvbSAnLi4vZXZlbnRzJztcbmltcG9ydCB0eXBlIHsgUmFkYXJTY2VuZSB9IGZyb20gJy4uL3NjZW5lcy9SYWRhclNjZW5lJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjZW5lOiBSYWRhclNjZW5lO1xuICBwcml2YXRlIGxhc3RUZWxlbWV0cnk6IEh1ZFRlbGVtZXRyeSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFBlcnNpc3RlbnQgRE9NIHNlY3Rpb25zXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsU3RyaXA6IEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHdvcmtzcGFjZU1pZDogSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZG9ja0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEhvc3Q6IEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0RWw6IEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIC8vIER5bmFtaWMgc3ViLWVsZW1lbnRzIHRvIGF2b2lkIHJlYnVpbGRpbmcgc2xpZGVyIERPTSB3aGlsZSBkcmFnZ2luZ1xuICBwcml2YXRlIGN1cnJlbnREb2NrTW9kZTogJ25vbmUnIHwgJ2dwcycgfCAncHRhJyA9ICdub25lJztcbiAgcHJpdmF0ZSBvc2NDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlTW9kYWxUeXBlOiAnbm9uZScgfCAnY29uY2VwdCcgfCAnZ2xvc3NhcnknIHwgJ2Rpc2NvdmVyeScgPSAnbm9uZSc7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIHNjZW5lOiBSYWRhclNjZW5lKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG5cbiAgICAvLyAxLiBUaXRsZSBPdmVybGF5XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc05hbWUgPSAndGl0bGUtb3ZlcmxheSc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIj5ERUVQLVNQQUNFIEFTVFJPUEhZU0lDUyBTSU1VTEFUT1I8L2Rpdj5cbiAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPlBVTFNBUiBCRUFDT04gPHNwYW4+TkFWSUdBVE9SPC9zcGFuPjwvaDE+XG4gICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3VidGl0bGVcIj5cbiAgICAgICAgICBUcmlhbmd1bGF0ZSB5b3VyIHNwYWNlY3JhZnQgYWNyb3NzIHRoZSBNaWxreSBXYXkgdXNpbmcgbWlsbGlzZWNvbmQgcHVsc2FyIGxpZ2h0aG91c2VzLFxuICAgICAgICAgIHRoZW4gYW5hbHl6ZSA2MCBjb3NtaWMgY2xvY2tzIHRvIGRldGVjdCBncmF2aXRhdGlvbmFsIHdhdmVzIGZyb20gb3JiaXRpbmcgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGVzLlxuICAgICAgICA8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jdGEtcm93XCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tZ29sZFwiIGlkPVwiYnRuLWxhdW5jaC1taXNzaW9uXCI+TEFVTkNIIE1JU1NJT048L2J1dHRvbj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtc2Vjb25kYXJ5LXJvd1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tb2JzaWRpYW5cIiBpZD1cImJ0bi1zdGFydC1wdGFcIj42MC1QVUxTQVIgQVJSQVk8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLW9ic2lkaWFuXCIgaWQ9XCJidG4tdGl0bGUtZ2xvc3NhcnlcIj5HTE9TU0FSWTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICAvLyAyLiBUb3AgSFVEIEJhclxuICAgIHRoaXMuaHVkVG9wID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaGVhZGVyJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NOYW1lID0gJ2h1ZC10b3AnO1xuICAgIHRoaXMuaHVkVG9wLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy5odWRUb3AuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsIGludGVyYWN0aXZlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtaXNzaW9uLXRpdGxlLWJsb2NrXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtaXNzaW9uLWtpY2tlclwiIGlkPVwiaHVkLWtpY2tlclwiPkdBTEFDVElDIEdQUzwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1pc3Npb24tbmFtZVwiIGlkPVwiaHVkLW1pc3Npb24tbmFtZVwiPlByb3hpbWEgUmVsYXk8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kZS10YWJzIGludGVyYWN0aXZlXCIgcm9sZT1cInRhYmxpc3RcIiBhcmlhLWxhYmVsPVwiT2JzZXJ2YXRvcnkgTW9kZVwiPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIm1vZGUtdGFiIGFjdGl2ZVwiIGlkPVwidGFiLWdwc1wiPkdhbGFjdGljIEdQUzwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIm1vZGUtdGFiXCIgaWQ9XCJ0YWItcHRhXCI+NjAtUHVsc2FyIFBUQTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWFjdGlvbnMgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LWNoaXBcIiBpZD1cImh1ZC1zY29yZVwiPjAgUFRTPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJpY29uLWJ0blwiIGlkPVwiYnRuLWdsb3NzYXJ5XCIgdGl0bGU9XCJBc3Ryb3BoeXNpY3MgR2xvc3NhcnlcIj5HTE9TU0FSWTwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImljb24tYnRuXCIgaWQ9XCJidG4tbXV0ZVwiIHRpdGxlPVwiVG9nZ2xlIEF1ZGlvXCI+U0ZYIE9OPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgLy8gMy4gVHV0b3JpYWwgSGludCBTdHJpcFxuICAgIHRoaXMudHV0b3JpYWxTdHJpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudHV0b3JpYWxTdHJpcC5jbGFzc05hbWUgPSAndHV0b3JpYWwtc3RyaXAnO1xuICAgIHRoaXMudHV0b3JpYWxTdHJpcC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuXG4gICAgLy8gNC4gSW5zdHJ1bWVudCBEb2NrXG4gICAgdGhpcy53b3Jrc3BhY2VNaWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aGlzLndvcmtzcGFjZU1pZC5jbGFzc05hbWUgPSAnd29ya3NwYWNlLW1pZGRsZSc7XG4gICAgdGhpcy53b3Jrc3BhY2VNaWQuc3R5bGUuZGlzcGxheSA9ICdub25lJztcblxuICAgIHRoaXMuZG9ja0VsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYXNpZGUnKTtcbiAgICB0aGlzLmRvY2tFbC5jbGFzc05hbWUgPSAnaW5zdHJ1bWVudC1kb2NrIGludGVyYWN0aXZlJztcbiAgICB0aGlzLndvcmtzcGFjZU1pZC5hcHBlbmRDaGlsZCh0aGlzLmRvY2tFbCk7XG5cbiAgICAvLyA1LiBNb2RhbCBIb3N0ICYgVG9hc3RcbiAgICB0aGlzLm1vZGFsSG9zdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudG9hc3RFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc05hbWUgPSAndG9hc3QtYmFubmVyJztcbiAgICB0aGlzLnRvYXN0RWwuc3R5bGUuZGlzcGxheSA9ICdub25lJztcblxuICAgIHRoaXMucm9vdC5hcHBlbmQoXG4gICAgICB0aGlzLmh1ZFRvcCxcbiAgICAgIHRoaXMudHV0b3JpYWxTdHJpcCxcbiAgICAgIHRoaXMud29ya3NwYWNlTWlkLFxuICAgICAgdGhpcy50aXRsZU92ZXJsYXksXG4gICAgICB0aGlzLm1vZGFsSG9zdCxcbiAgICAgIHRoaXMudG9hc3RFbCxcbiAgICApO1xuXG4gICAgdGhpcy5iaW5kU3RhdGljQnV0dG9ucygpO1xuICAgIHRoaXMuYmluZEJ1c0V2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU3RhdGljQnV0dG9ucygpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5xdWVyeVNlbGVjdG9yKCcjYnRuLWxhdW5jaC1taXNzaW9uJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zdGFydE1pc3Npb24oJ2dwcycpO1xuICAgIH0pO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc3RhcnQtcHRhJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zdGFydE1pc3Npb24oJ3B0YScpO1xuICAgIH0pO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tdGl0bGUtZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5vcGVuR2xvc3NhcnlNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5odWRUb3AucXVlcnlTZWxlY3RvcignI3RhYi1ncHMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnN3aXRjaE1vZGUoJ2dwcycpO1xuICAgIH0pO1xuICAgIHRoaXMuaHVkVG9wLnF1ZXJ5U2VsZWN0b3IoJyN0YWItcHRhJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zd2l0Y2hNb2RlKCdwdGEnKTtcbiAgICB9KTtcbiAgICB0aGlzLmh1ZFRvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5odWRUb3AucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBnYW1lQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQnVzRXZlbnRzKCk6IHZvaWQge1xuICAgIGdhbWVCdXMub24oJ3RlbGVtZXRyeTp1cGRhdGUnLCAodGVsZW1ldHJ5KSA9PiB7XG4gICAgICB0aGlzLmxhc3RUZWxlbWV0cnkgPSB0ZWxlbWV0cnk7XG4gICAgICB0aGlzLnJlbmRlclRlbGVtZXRyeSh0ZWxlbWV0cnkpO1xuICAgIH0pO1xuXG4gICAgZ2FtZUJ1cy5vbignY29uY2VwdDpzaG93JywgKGNvbmNlcHRJZCkgPT4ge1xuICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKGNvbmNlcHRJZCk7XG4gICAgfSk7XG5cbiAgICBnYW1lQnVzLm9uKCdkaXNjb3Zlcnk6c2hvdycsIChwYXlsb2FkKSA9PiB7XG4gICAgICB0aGlzLm9wZW5EaXNjb3ZlcnlNb2RhbChwYXlsb2FkKTtcbiAgICB9KTtcblxuICAgIGdhbWVCdXMub24oJ3RvYXN0OnNob3cnLCAobWVzc2FnZSkgPT4ge1xuICAgICAgdGhpcy5zaG93VG9hc3QobWVzc2FnZSk7XG4gICAgfSk7XG5cbiAgICBnYW1lQnVzLm9uKCdhdWRpbzptdXRlQ2hhbmdlZCcsIChtdXRlZCkgPT4ge1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBidG4gPSB0aGlzLmh1ZFRvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKTtcbiAgICBpZiAoYnRuKSBidG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdEVsLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBudWxsO1xuICAgIH0sIDI4MDApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUZWxlbWV0cnkodDogSHVkVGVsZW1ldHJ5KTogdm9pZCB7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gdC5zbmFwc2hvdC5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBtb2RhbEJsb2NraW5nID0gdGhpcy5pc01vZGFsT3BlbigpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LnN0eWxlLmRpc3BsYXkgPSBpc1BsYXlpbmcgfHwgbW9kYWxCbG9ja2luZyA/ICdub25lJyA6ICdmbGV4JztcbiAgICB0aGlzLmh1ZFRvcC5zdHlsZS5kaXNwbGF5ID0gaXNQbGF5aW5nICYmICFtb2RhbEJsb2NraW5nID8gJ2ZsZXgnIDogJ25vbmUnO1xuICAgIHRoaXMud29ya3NwYWNlTWlkLnN0eWxlLmRpc3BsYXkgPSBpc1BsYXlpbmcgJiYgIW1vZGFsQmxvY2tpbmcgPyAnZmxleCcgOiAnbm9uZSc7XG5cbiAgICBpZiAoIWlzUGxheWluZyB8fCBtb2RhbEJsb2NraW5nKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RyaXAuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgVG9wIEJhclxuICAgIGNvbnN0IGtpY2tlckVsID0gdGhpcy5odWRUb3AucXVlcnlTZWxlY3RvcignI2h1ZC1raWNrZXInKTtcbiAgICBjb25zdCBuYW1lRWwgPSB0aGlzLmh1ZFRvcC5xdWVyeVNlbGVjdG9yKCcjaHVkLW1pc3Npb24tbmFtZScpO1xuICAgIGNvbnN0IHNjb3JlRWwgPSB0aGlzLmh1ZFRvcC5xdWVyeVNlbGVjdG9yKCcjaHVkLXNjb3JlJyk7XG4gICAgY29uc3QgdGFiR3BzID0gdGhpcy5odWRUb3AucXVlcnlTZWxlY3RvcignI3RhYi1ncHMnKTtcbiAgICBjb25zdCB0YWJQdGEgPSB0aGlzLmh1ZFRvcC5xdWVyeVNlbGVjdG9yKCcjdGFiLXB0YScpO1xuXG4gICAgaWYgKGtpY2tlckVsKSBraWNrZXJFbC50ZXh0Q29udGVudCA9IGAke3Qud2F5cG9pbnRTZWN0b3J9IFx1MjAyMiAke3Qud2F5cG9pbnREaXN0YW5jZX1gO1xuICAgIGlmIChuYW1lRWwpIG5hbWVFbC50ZXh0Q29udGVudCA9IHQud2F5cG9pbnROYW1lO1xuICAgIGlmIChzY29yZUVsKSBzY29yZUVsLnRleHRDb250ZW50ID0gYCR7dC5zbmFwc2hvdC5zY29yZX0gUFRTYDtcbiAgICB0YWJHcHM/LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHQubW9kZSA9PT0gJ2dwcycpO1xuICAgIHRhYlB0YT8uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdC5tb2RlID09PSAncHRhJyk7XG5cbiAgICAvLyBVcGRhdGUgVHV0b3JpYWwgSGludFxuICAgIGlmICh0LnR1dG9yaWFsSGludCAmJiAhdC53YXJwaW5nKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RyaXAuc3R5bGUuZGlzcGxheSA9ICdibG9jayc7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RyaXAuaW5uZXJIVE1MID0gYDxzdHJvbmc+R1VJREFOQ0U6PC9zdHJvbmc+ICR7dC50dXRvcmlhbEhpbnR9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbFN0cmlwLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgfVxuXG4gICAgLy8gQnVpbGQgb3IgdXBkYXRlIEluc3RydW1lbnQgRG9jayB3aXRob3V0IGRlc3Ryb3lpbmcgYWN0aXZlIHNsaWRlcnNcbiAgICBpZiAodGhpcy5jdXJyZW50RG9ja01vZGUgIT09IHQubW9kZSkge1xuICAgICAgdGhpcy5idWlsZEluc3RydW1lbnREb2NrKHQubW9kZSk7XG4gICAgfVxuXG4gICAgaWYgKHQubW9kZSA9PT0gJ2dwcycpIHtcbiAgICAgIHRoaXMudXBkYXRlR3BzRG9jayh0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51cGRhdGVQdGFEb2NrKHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRJbnN0cnVtZW50RG9jayhtb2RlOiAnZ3BzJyB8ICdwdGEnKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50RG9ja01vZGUgPSBtb2RlO1xuICAgIHRoaXMub3NjQ2FudmFzID0gbnVsbDtcblxuICAgIGlmIChtb2RlID09PSAnZ3BzJykge1xuICAgICAgdGhpcy5kb2NrRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtaGVhZGVyXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC10aXRsZVwiPjQtUHVsc2FyIFRyaWFuZ3VsYXRpb248L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC1zdWJcIiBpZD1cImdwcy1sb2NrLWNvdW50XCI+MC80IExPQ0tFRDwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJiZWFjb24tZ3JpZFwiIGlkPVwiZ3BzLWJlYWNvbi1ncmlkXCI+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwaGFzZS1tZXRlci1ib3hcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWxhYmVsLXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4gaWQ9XCJncHMtc2VsZWN0ZWQtbGFiZWxcIiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiNGNUM1NDI7XCI+UFNSIEowNDM3LTQ3MTU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhbmVsLXN1YlwiPlBVTFNFIFNZTkM8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBoYXNlLWJhci10cmFja1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBoYXNlLWJhci16b25lXCIgaWQ9XCJncHMtc3luYy16b25lXCI+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGhhc2UtYmFyLW5lZWRsZVwiIGlkPVwiZ3BzLXN5bmMtbmVlZGxlXCI+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tZ29sZFwiIGlkPVwiYnRuLWxvY2stYmVhY29uXCI+TE9DSyBCRUFDT048L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItZ3JvdXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWxhYmVsLXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4+Wi1BeGlzIERlcHRoIChBbHRpdHVkZSk8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNsaWRlci12YWxcIiBpZD1cImdwcy16LXZhbFwiPjAgbHk8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIGNsYXNzPVwiZ29sZC1zbGlkZXJcIiBpZD1cInNsaWRlci16LWRlcHRoXCIgbWluPVwiLTEwMFwiIG1heD1cIjEwMFwiIHN0ZXA9XCIxXCIgdmFsdWU9XCIwXCIgLz5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZWFkb3V0LWdyaWRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1jZWxsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1sYWJlbFwiPjNEIEZpeCBBY2N1cmFjeTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtdmFsdWUgZ29sZFwiIGlkPVwiZ3BzLWZpeC1hY2NcIj4wJTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWFkb3V0LWNlbGxcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWFkb3V0LWxhYmVsXCI+UG9zaXRpb24gRXJyb3I8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWFkb3V0LXZhbHVlXCIgaWQ9XCJncHMtZml4LWVyclwiPi0tLSBrbTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tZ29sZFwiIGlkPVwiYnRuLXdhcnAtanVtcFwiIGRpc2FibGVkPkVOR0FHRSBXQVJQIEpVTVA8L2J1dHRvbj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IHpTbGlkZXIgPSB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjc2xpZGVyLXotZGVwdGgnKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICAgIHpTbGlkZXI/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLnNldEVzdGltYXRlZFooTnVtYmVyKHpTbGlkZXIudmFsdWUpKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLWxvY2stYmVhY29uJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLmxvY2tTZWxlY3RlZEJlYWNvbigpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZG9ja0VsLnF1ZXJ5U2VsZWN0b3IoJyNidG4td2FycC1qdW1wJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLnRyaWdnZXJXYXJwKCk7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kb2NrRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtaGVhZGVyXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC10aXRsZVwiPjYwLVB1bHNhciBUaW1pbmcgQXJyYXk8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC1zdWJcIj5HVyBERVRFQ1RPUjwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItZ3JvdXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWxhYmVsLXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4+RnJlcXVlbmN5IEZpbHRlcjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2xpZGVyLXZhbFwiIGlkPVwicHRhLWZyZXEtdmFsXCI+NC4wIG5Iejwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgdHlwZT1cInJhbmdlXCIgY2xhc3M9XCJnb2xkLXNsaWRlclwiIGlkPVwic2xpZGVyLXB0YS1mcmVxXCIgbWluPVwiMlwiIG1heD1cIjE2XCIgc3RlcD1cIjAuMVwiIHZhbHVlPVwiNFwiIC8+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1ncmlkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtY2VsbFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtbGFiZWxcIj5TaWduYWwtdG8tTm9pc2U8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWFkb3V0LXZhbHVlIGdvbGRcIiBpZD1cInB0YS1zbnItdmFsXCI+MCU8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1jZWxsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1sYWJlbFwiPlNvdXJjZSBNYXRjaDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtdmFsdWVcIiBpZD1cInB0YS1hbGlnbi12YWxcIj4wJTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm9zY2lsbG9zY29wZS13cmFwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1sYWJlbC1yb3dcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206NHB4O1wiPlxuICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojQTlCMkM0O1wiIGlkPVwicHRhLW9zYy1uYW1lXCI+UFNSIFJlc2lkdWFsPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojRjVDNTQyO1wiPlx1MDBCMTUwIG5zPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxjYW52YXMgY2xhc3M9XCJvc2NpbGxvc2NvcGUtY2FudmFzXCIgaWQ9XCJwdGEtb3NjLWNhbnZhc1wiIHdpZHRoPVwiMjYwXCIgaGVpZ2h0PVwiNjRcIj48L2NhbnZhcz5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLWdvbGRcIiBpZD1cImJ0bi1sb2NrLWd3XCIgZGlzYWJsZWQ+TE9DSyBHVyBTSUdOQVRVUkU8L2J1dHRvbj5cbiAgICAgIGA7XG5cbiAgICAgIHRoaXMub3NjQ2FudmFzID0gdGhpcy5kb2NrRWwucXVlcnlTZWxlY3RvcignI3B0YS1vc2MtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICAgICAgY29uc3QgZnJlcVNsaWRlciA9IHRoaXMuZG9ja0VsLnF1ZXJ5U2VsZWN0b3IoJyNzbGlkZXItcHRhLWZyZXEnKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICAgIGZyZXFTbGlkZXI/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLnNldFB0YUZpbHRlckZyZXEoTnVtYmVyKGZyZXFTbGlkZXIudmFsdWUpKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLWxvY2stZ3cnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NlbmUubG9ja0d3U2lnbmF0dXJlKCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUdwc0RvY2sodDogSHVkVGVsZW1ldHJ5KTogdm9pZCB7XG4gICAgY29uc3QgbG9ja0NvdW50RWwgPSB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjZ3BzLWxvY2stY291bnQnKTtcbiAgICBpZiAobG9ja0NvdW50RWwpIHtcbiAgICAgIGxvY2tDb3VudEVsLnRleHRDb250ZW50ID0gYCR7dC5zbmFwc2hvdC5sb2NrZWRCZWFjb25zfS8ke3Quc25hcHNob3QudG90YWxCZWFjb25zfSBMT0NLRURgO1xuICAgIH1cblxuICAgIGNvbnN0IGdyaWQgPSB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjZ3BzLWJlYWNvbi1ncmlkJyk7XG4gICAgaWYgKGdyaWQpIHtcbiAgICAgIGlmIChncmlkLmNoaWxkcmVuLmxlbmd0aCAhPT0gdC5iZWFjb25zLmxlbmd0aCkge1xuICAgICAgICBncmlkLmlubmVySFRNTCA9ICcnO1xuICAgICAgICB0LmJlYWNvbnMuZm9yRWFjaCgoYiwgaWR4KSA9PiB7XG4gICAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2JlYWNvbi1zbG90JztcbiAgICAgICAgICBidG4uZGF0YXNldC5pZHggPSBTdHJpbmcoaWR4KTtcbiAgICAgICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJiZWFjb24tc2xvdC1uYW1lXCI+JHtiLmNhdGFsb2dOYW1lLnJlcGxhY2UoJ1BTUiAnLCAnJyl9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJiZWFjb24tc2xvdC1tZXRhXCI+PHNwYW4+JHtiLnNwaW5Ien0gSHo8L3NwYW4+PHNwYW4gY2xhc3M9XCJzdGF0dXMtdGFnXCI+T1BFTjwvc3Bhbj48L3NwYW4+XG4gICAgICAgICAgYDtcbiAgICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLnNlbGVjdEJlYWNvbihpZHgpKTtcbiAgICAgICAgICBncmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICB0LmJlYWNvbnMuZm9yRWFjaCgoYiwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IHNsb3QgPSBncmlkLmNoaWxkcmVuW2lkeF0gYXMgSFRNTEVsZW1lbnQgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICghc2xvdCkgcmV0dXJuO1xuICAgICAgICBzbG90LmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaWR4ID09PSB0LnNlbGVjdGVkQmVhY29uSW5kZXgpO1xuICAgICAgICBzbG90LmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIGIubG9ja2VkKTtcbiAgICAgICAgY29uc3QgbmFtZVNwYW4gPSBzbG90LnF1ZXJ5U2VsZWN0b3IoJy5iZWFjb24tc2xvdC1uYW1lJyk7XG4gICAgICAgIGNvbnN0IHN0YXR1c1NwYW4gPSBzbG90LnF1ZXJ5U2VsZWN0b3IoJy5zdGF0dXMtdGFnJyk7XG4gICAgICAgIGlmIChuYW1lU3BhbikgbmFtZVNwYW4udGV4dENvbnRlbnQgPSBiLmNhdGFsb2dOYW1lLnJlcGxhY2UoJ1BTUiAnLCAnJyk7XG4gICAgICAgIGlmIChzdGF0dXNTcGFuKSBzdGF0dXNTcGFuLnRleHRDb250ZW50ID0gYi5sb2NrZWQgPyAnTE9DS0VEJyA6ICdTWU5DJztcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2ZUJlYWNvbiA9IHQuYmVhY29uc1t0LnNlbGVjdGVkQmVhY29uSW5kZXhdO1xuICAgIGNvbnN0IHdwID0gR1BTX1dBWVBPSU5UU1t0LnNuYXBzaG90LndheXBvaW50SW5kZXhdO1xuICAgIGNvbnN0IHNlbExhYmVsID0gdGhpcy5kb2NrRWwucXVlcnlTZWxlY3RvcignI2dwcy1zZWxlY3RlZC1sYWJlbCcpO1xuICAgIGNvbnN0IHpvbmVFbCA9IHRoaXMuZG9ja0VsLnF1ZXJ5U2VsZWN0b3IoJyNncHMtc3luYy16b25lJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgIGNvbnN0IG5lZWRsZUVsID0gdGhpcy5kb2NrRWwucXVlcnlTZWxlY3RvcignI2dwcy1zeW5jLW5lZWRsZScpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICBjb25zdCBsb2NrQnRuID0gdGhpcy5kb2NrRWwucXVlcnlTZWxlY3RvcignI2J0bi1sb2NrLWJlYWNvbicpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcblxuICAgIGlmIChhY3RpdmVCZWFjb24gJiYgd3ApIHtcbiAgICAgIGlmIChzZWxMYWJlbCkgc2VsTGFiZWwudGV4dENvbnRlbnQgPSBgJHthY3RpdmVCZWFjb24uY2F0YWxvZ05hbWV9IFx1MjAyMiAke2FjdGl2ZUJlYWNvbi5zcGluSHp9IEh6YDtcbiAgICAgIGlmICh6b25lRWwpIHtcbiAgICAgICAgY29uc3QgbGVmdFBjdCA9IChhY3RpdmVCZWFjb24udGFyZ2V0UGhhc2UgLSB3cC5sb2NrV2luZG93KSAqIDEwMDtcbiAgICAgICAgY29uc3Qgd2lkdGhQY3QgPSB3cC5sb2NrV2luZG93ICogMjAwO1xuICAgICAgICB6b25lRWwuc3R5bGUubGVmdCA9IGAke2xlZnRQY3R9JWA7XG4gICAgICAgIHpvbmVFbC5zdHlsZS53aWR0aCA9IGAke3dpZHRoUGN0fSVgO1xuICAgICAgfVxuICAgICAgaWYgKG5lZWRsZUVsKSB7XG4gICAgICAgIG5lZWRsZUVsLnN0eWxlLmxlZnQgPSBgJHthY3RpdmVCZWFjb24ucGhhc2UgKiAxMDB9JWA7XG4gICAgICB9XG4gICAgICBpZiAobG9ja0J0bikge1xuICAgICAgICBjb25zdCBhbGxMb2NrZWQgPSB0LnNuYXBzaG90LmxvY2tlZEJlYWNvbnMgPT09IHQuc25hcHNob3QudG90YWxCZWFjb25zO1xuICAgICAgICBsb2NrQnRuLmRpc2FibGVkID0gYWxsTG9ja2VkIHx8IHQud2FycGluZztcbiAgICAgICAgbG9ja0J0bi50ZXh0Q29udGVudCA9IGFsbExvY2tlZFxuICAgICAgICAgID8gJ0FMTCA0IEJFQUNPTlMgTE9DS0VEJ1xuICAgICAgICAgIDogYWN0aXZlQmVhY29uLmxvY2tlZFxuICAgICAgICAgICAgPyAnU0VMRUNUIE5FWFQgQkVBQ09OJ1xuICAgICAgICAgICAgOiAnTE9DSyBCRUFDT04nO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHpTbGlkZXIgPSB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjc2xpZGVyLXotZGVwdGgnKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICBjb25zdCB6VmFsID0gdGhpcy5kb2NrRWwucXVlcnlTZWxlY3RvcignI2dwcy16LXZhbCcpO1xuICAgIGlmICh6U2xpZGVyICYmIGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgIT09IHpTbGlkZXIpIHtcbiAgICAgIHpTbGlkZXIudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZCh0LmVzdGltYXRlZFopKTtcbiAgICB9XG4gICAgaWYgKHpWYWwpIHtcbiAgICAgIGNvbnN0IHNpZ24gPSB0LmVzdGltYXRlZFogPiAwID8gJysnIDogJyc7XG4gICAgICB6VmFsLnRleHRDb250ZW50ID0gYCR7c2lnbn0ke01hdGgucm91bmQodC5lc3RpbWF0ZWRaKX0gbHlgO1xuICAgIH1cblxuICAgIGNvbnN0IGFjY0VsID0gdGhpcy5kb2NrRWwucXVlcnlTZWxlY3RvcignI2dwcy1maXgtYWNjJyk7XG4gICAgY29uc3QgZXJyRWwgPSB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjZ3BzLWZpeC1lcnInKTtcbiAgICBjb25zdCB3YXJwQnRuID0gdGhpcy5kb2NrRWwucXVlcnlTZWxlY3RvcignI2J0bi13YXJwLWp1bXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG5cbiAgICBpZiAoYWNjRWwpIHtcbiAgICAgIGFjY0VsLnRleHRDb250ZW50ID0gYCR7dC5maXhBY2N1cmFjeVBjdH0lYDtcbiAgICAgIGFjY0VsLmNsYXNzTmFtZSA9IGByZWFkb3V0LXZhbHVlICR7dC5maXhSZWFkeSA/ICdnb29kJyA6ICdnb2xkJ31gO1xuICAgIH1cbiAgICBpZiAoZXJyRWwpIHtcbiAgICAgIGVyckVsLnRleHRDb250ZW50ID0gYCR7dC5maXhFcnJvckttfSBrbWA7XG4gICAgICBlcnJFbC5jbGFzc05hbWUgPSBgcmVhZG91dC12YWx1ZSAke3QuZml4UmVhZHkgPyAnZ29vZCcgOiAnJ31gO1xuICAgIH1cbiAgICBpZiAod2FycEJ0bikge1xuICAgICAgd2FycEJ0bi5kaXNhYmxlZCA9ICF0LmZpeFJlYWR5IHx8IHQud2FycGluZztcbiAgICAgIHdhcnBCdG4udGV4dENvbnRlbnQgPSB0LndhcnBpbmcgPyAnV0FSUElORy4uLicgOiAnRU5HQUdFIFdBUlAgSlVNUCc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQdGFEb2NrKHQ6IEh1ZFRlbGVtZXRyeSk6IHZvaWQge1xuICAgIGNvbnN0IGZyZXFTbGlkZXIgPSB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjc2xpZGVyLXB0YS1mcmVxJykgYXMgSFRNTElucHV0RWxlbWVudCB8IG51bGw7XG4gICAgY29uc3QgZnJlcVZhbCA9IHRoaXMuZG9ja0VsLnF1ZXJ5U2VsZWN0b3IoJyNwdGEtZnJlcS12YWwnKTtcbiAgICBjb25zdCBzbnJFbCA9IHRoaXMuZG9ja0VsLnF1ZXJ5U2VsZWN0b3IoJyNwdGEtc25yLXZhbCcpO1xuICAgIGNvbnN0IGFsaWduRWwgPSB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjcHRhLWFsaWduLXZhbCcpO1xuICAgIGNvbnN0IG9zY05hbWUgPSB0aGlzLmRvY2tFbC5xdWVyeVNlbGVjdG9yKCcjcHRhLW9zYy1uYW1lJyk7XG4gICAgY29uc3QgbG9ja0J0biA9IHRoaXMuZG9ja0VsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbG9jay1ndycpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcblxuICAgIGlmIChmcmVxU2xpZGVyICYmIGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgIT09IGZyZXFTbGlkZXIpIHtcbiAgICAgIGZyZXFTbGlkZXIudmFsdWUgPSB0LnB0YUZpbHRlckZyZXEudG9GaXhlZCgxKTtcbiAgICB9XG4gICAgaWYgKGZyZXFWYWwpIGZyZXFWYWwudGV4dENvbnRlbnQgPSBgJHt0LnB0YUZpbHRlckZyZXEudG9GaXhlZCgxKX0gbkh6YDtcbiAgICBpZiAoc25yRWwpIHtcbiAgICAgIHNuckVsLnRleHRDb250ZW50ID0gYCR7dC5wdGFTbnJQY3R9JWA7XG4gICAgICBzbnJFbC5jbGFzc05hbWUgPSBgcmVhZG91dC12YWx1ZSAke3QucHRhU25yUGN0ID49IDc4ID8gJ2dvb2QnIDogJ2dvbGQnfWA7XG4gICAgfVxuICAgIGlmIChhbGlnbkVsKSB7XG4gICAgICBhbGlnbkVsLnRleHRDb250ZW50ID0gYCR7dC5wdGFBbGlnbm1lbnRQY3R9JWA7XG4gICAgICBhbGlnbkVsLmNsYXNzTmFtZSA9IGByZWFkb3V0LXZhbHVlICR7dC5wdGFBbGlnbm1lbnRQY3QgPj0gNzAgPyAnZ29vZCcgOiAnJ31gO1xuICAgIH1cbiAgICBpZiAob3NjTmFtZSkgb3NjTmFtZS50ZXh0Q29udGVudCA9IHQucHRhU2VsZWN0ZWRQdWxzYXJOYW1lO1xuICAgIGlmIChsb2NrQnRuKSB7XG4gICAgICBsb2NrQnRuLmRpc2FibGVkID0gIXQucHRhQ2FuTG9jaztcbiAgICAgIGxvY2tCdG4udGV4dENvbnRlbnQgPSB0LnB0YUd3RGV0ZWN0ZWQgPyAnR1cgU0lHTkFUVVJFIE1BUFBFRCcgOiAnTE9DSyBHVyBTSUdOQVRVUkUnO1xuICAgIH1cblxuICAgIC8vIERyYXcgbGl2ZSBUaW1pbmcgUmVzaWR1YWwgT3NjaWxsb3Njb3BlXG4gICAgaWYgKHRoaXMub3NjQ2FudmFzKSB7XG4gICAgICBjb25zdCBjdHggPSB0aGlzLm9zY0NhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgICAgaWYgKGN0eCkge1xuICAgICAgICBjb25zdCBjdyA9IHRoaXMub3NjQ2FudmFzLndpZHRoO1xuICAgICAgICBjb25zdCBjaCA9IHRoaXMub3NjQ2FudmFzLmhlaWdodDtcbiAgICAgICAgY3R4LmNsZWFyUmVjdCgwLCAwLCBjdywgY2gpO1xuXG4gICAgICAgIC8vIENlbnRlciBiYXNlbGluZVxuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDUsIDE5NywgNjYsIDAuMjUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCBjaCAvIDIpO1xuICAgICAgICBjdHgubGluZVRvKGN3LCBjaCAvIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgLy8gUmVzaWR1YWwgd2F2ZWZvcm1cbiAgICAgICAgY29uc3Qgc2VyaWVzID0gdC5wdGFTZWxlY3RlZFJlc2lkdWFsU2VyaWVzO1xuICAgICAgICBpZiAoc2VyaWVzLmxlbmd0aCA+IDEpIHtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSB0LnB0YVNuclBjdCA+PSA3OCA/ICcjN0JGMUE4JyA6ICcjRjVDNTQyJztcbiAgICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgc2VyaWVzLmZvckVhY2goKHZhbCwgaWR4KSA9PiB7XG4gICAgICAgICAgICBjb25zdCB4ID0gKGlkeCAvIChzZXJpZXMubGVuZ3RoIC0gMSkpICogY3c7XG4gICAgICAgICAgICBjb25zdCB5ID0gY2ggLyAyIC0gKHZhbCAvIDU1KSAqIChjaCAqIDAuNDQpO1xuICAgICAgICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBFRFVDQVRJT05BTCBNT0RBTFMgPT09PT09PT09PT09PT09PT09PT1cblxuICBwdWJsaWMgb3BlbkNvbmNlcHRNb2RhbChjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGJyaWVmID0gQ09OQ0VQVF9CUklFRlNbY29uY2VwdElkXTtcbiAgICBpZiAoIWJyaWVmKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVNb2RhbFR5cGUgPSAnY29uY2VwdCc7XG4gICAgdGhpcy5zY2VuZS5zZXRDb25jZXB0QWN0aXZlKGNvbmNlcHRJZCk7XG5cbiAgICBsZXQgYWN0aXZlVGVybUlkID0gYnJpZWYua2V5VGVybUlkc1swXSA/PyAnJztcblxuICAgIGNvbnN0IHJlbmRlck1vZGFsID0gKCkgPT4ge1xuICAgICAgY29uc3QgdGVybSA9IGdldEdsb3NzYXJ5VGVybShhY3RpdmVUZXJtSWQpO1xuICAgICAgY29uc3QgY2hpcHNIdG1sID0gYnJpZWYua2V5VGVybUlkc1xuICAgICAgICAubWFwKChpZCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGd0ID0gZ2V0R2xvc3NhcnlUZXJtKGlkKTtcbiAgICAgICAgICBpZiAoIWd0KSByZXR1cm4gJyc7XG4gICAgICAgICAgcmV0dXJuIGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRlcm0tY2hpcCAke2lkID09PSBhY3RpdmVUZXJtSWQgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtdGVybS1pZD1cIiR7aWR9XCI+JHtndC50ZXJtfTwvYnV0dG9uPmA7XG4gICAgICAgIH0pXG4gICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgdGhpcy5tb2RhbEhvc3QuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhZGdlXCI+JHticmllZi5iYWRnZX08L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHticmllZi50aXRsZX08L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHticmllZi5zdW1tYXJ5fTwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWFsLXdvcmxkLWJveFwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPlJlYWwtV29ybGQgQXN0cm9waHlzaWNzPC9zdHJvbmc+XG4gICAgICAgICAgICAgICR7YnJpZWYucmVhbFdvcmxkQ29ubmVjdGlvbn1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtbGFiZWxcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206NnB4O1wiPlRhcCBhIHRlcm0gZm9yIHBsYWluLWxhbmd1YWdlIGRlZmluaXRpb246PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0ZXJtLWNoaXAtcm93XCI+JHtjaGlwc0h0bWx9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIHRlcm1cbiAgICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiaW5saW5lLWRlZi1ib3hcIj5cbiAgICAgICAgICAgICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOiNGRkQ3MDA7XCI+JHt0ZXJtLnRlcm19Ojwvc3Ryb25nPiAke3Rlcm0uc2hvcnREZWZ9XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhbmFsb2d5XCI+PGVtPlRoaW5rIG9mIGl0IGxpa2UgdGhpczo8L2VtPiAke3Rlcm0ua2lkRnJpZW5kbHlBbmFsb2d5fTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tZ29sZFwiIGlkPVwiYnRuLWNvbmNlcHQtY29udGludWVcIj5CRUdJTiBOQVZJR0FUSU9OPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICB0aGlzLm1vZGFsSG9zdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRlcm0tY2hpcCcpLmZvckVhY2goKGNoaXApID0+IHtcbiAgICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgICAgICBhY3RpdmVUZXJtSWQgPSBjaGlwLmRhdGFzZXQudGVybUlkID8/ICcnO1xuICAgICAgICAgIHJlbmRlck1vZGFsKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMubW9kYWxIb3N0LnF1ZXJ5U2VsZWN0b3IoJyNidG4tY29uY2VwdC1jb250aW51ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfSk7XG4gICAgfTtcblxuICAgIHJlbmRlck1vZGFsKCk7XG4gIH1cblxuICBwdWJsaWMgb3Blbkdsb3NzYXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSB0cnVlO1xuICAgIHRoaXMuYWN0aXZlTW9kYWxUeXBlID0gJ2dsb3NzYXJ5JztcbiAgICBpZiAodGhpcy5sYXN0VGVsZW1ldHJ5KSB0aGlzLnJlbmRlclRlbGVtZXRyeSh0aGlzLmxhc3RUZWxlbWV0cnkpO1xuXG4gICAgY29uc3QgaXRlbXNIdG1sID0gR0xPU1NBUllfVEVSTVMubWFwKFxuICAgICAgKHQpID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICA8aDQ+JHt0LnRlcm19PC9oND5cbiAgICAgICAgICA8cD4ke3Quc2hvcnREZWZ9PC9wPlxuICAgICAgICAgIDxwIHN0eWxlPVwiY29sb3I6I0Y1QzU0Mjtmb250LXNpemU6MTNweDtcIj48ZW0+QW5hbG9neTo8L2VtPiAke3Qua2lkRnJpZW5kbHlBbmFsb2d5fTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmFjdFwiPjxzdHJvbmc+UmVhbC1Xb3JsZCBTY2llbmNlOjwvc3Ryb25nPiAke3QucmVhbFdvcmxkRmFjdH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgLFxuICAgICkuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsSG9zdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj5LXHUyMDEzMTIgQVNUUk9QSFlTSUNTIEdMT1NTQVJZPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5Db3NtaWMgTmF2aWdhdGlvbiBEaWN0aW9uYXJ5PC9oMj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktbGlzdFwiPiR7aXRlbXNIdG1sfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLWdvbGRcIiBpZD1cImJ0bi1jbG9zZS1nbG9zc2FyeVwiPkNMT1NFIEdMT1NTQVJZPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxIb3N0LnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG9wZW5EaXNjb3ZlcnlNb2RhbChwYXlsb2FkOiB7XG4gICAgYmFkZ2U6IHN0cmluZztcbiAgICB0aXRsZTogc3RyaW5nO1xuICAgIGJvZHk6IHN0cmluZztcbiAgICBzdGF0czogQXJyYXk8eyBsYWJlbDogc3RyaW5nOyB2YWx1ZTogc3RyaW5nIH0+O1xuICAgIGN0YUxhYmVsOiBzdHJpbmc7XG4gICAgb25Db250aW51ZTogKCkgPT4gdm9pZDtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTW9kYWxUeXBlID0gJ2Rpc2NvdmVyeSc7XG4gICAgY29uc3Qgc3RhdHNIdG1sID0gcGF5bG9hZC5zdGF0c1xuICAgICAgLm1hcChcbiAgICAgICAgKHMpID0+IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1jZWxsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1sYWJlbFwiPiR7cy5sYWJlbH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWFkb3V0LXZhbHVlIGdvbGRcIj4ke3MudmFsdWV9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGAsXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsSG9zdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj4ke3BheWxvYWQuYmFkZ2V9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3BheWxvYWQudGl0bGV9PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3BheWxvYWQuYm9keX08L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtZ3JpZFwiPiR7c3RhdHNIdG1sfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLWdvbGRcIiBpZD1cImJ0bi1kaXNjb3ZlcnktbmV4dFwiPiR7cGF5bG9hZC5jdGFMYWJlbH08L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5tb2RhbEhvc3QucXVlcnlTZWxlY3RvcignI2J0bi1kaXNjb3ZlcnktbmV4dCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICBwYXlsb2FkLm9uQ29udGludWUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxIb3N0LmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5hY3RpdmVNb2RhbFR5cGUgPSAnbm9uZSc7XG4gICAgdGhpcy5zY2VuZS5zZXRDb25jZXB0QWN0aXZlKG51bGwpO1xuICAgIGlmICh0aGlzLmxhc3RUZWxlbWV0cnkpIHtcbiAgICAgIHRoaXMucmVuZGVyVGVsZW1ldHJ5KHRoaXMubGFzdFRlbGVtZXRyeSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmFjdGl2ZU1vZGFsVHlwZSAhPT0gJ25vbmUnIHx8IHRoaXMuZ2xvc3NhcnlPcGVuO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMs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QSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sV0FBVyxpQkFBaUI7QUFBQSxNQUNyQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixtQkFBVyxJQUFJLE9BQU87QUFBQSxNQUN4QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLG1CQUFXLFVBQVUsSUFBSTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsbUJBQVcsVUFBVSxLQUFLO0FBQUEsTUFDNUI7QUFBQSxNQUNBLGFBQWEsTUFBaUI7QUFDNUIsbUJBQVcsYUFBYSxRQUFRLEtBQUs7QUFBQSxNQUN2QztBQUFBLE1BQ0EsV0FBVyxNQUFnQjtBQUN6QixtQkFBVyxXQUFXLElBQUk7QUFBQSxNQUM1QjtBQUFBLE1BQ0EsZUFBZTtBQUNiLGFBQUssV0FBVztBQUFBLE1BQ2xCO0FBQUEsTUFDQSxxQkFBcUI7QUFDbkIsbUJBQVcsbUJBQW1CO0FBQUEsTUFDaEM7QUFBQSxNQUNBLGNBQWM7QUFDWixtQkFBVyxZQUFZO0FBQUEsTUFDekI7QUFBQSxNQUNBLGtCQUFrQjtBQUNoQixtQkFBVyxnQkFBZ0I7QUFBQSxNQUM3QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
