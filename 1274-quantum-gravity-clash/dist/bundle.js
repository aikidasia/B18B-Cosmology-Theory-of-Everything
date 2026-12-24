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

  // ../tmp/pf-build-phaser-shim-vzHyti/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-vzHyti/phaser-global-shim.cjs"(exports, module) {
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
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/scenes/BootScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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

  // src/systems/audio.ts
  var AUDIO_TRACKS = {
    bgm_quantum: "assets/audio/bgm_quantum.mp3",
    jump: "assets/audio/sfx_jump.wav",
    switch: "assets/audio/sfx_switch.wav",
    node_link: "assets/audio/sfx_node_link.wav",
    string_tune: "assets/audio/sfx_string_tune.wav",
    equation: "assets/audio/sfx_equation.wav",
    wave_hit: "assets/audio/sfx_wave_hit.wav",
    surge_clear: "assets/audio/sfx_surge_clear.wav",
    ui_click: "assets/audio/sfx_ui_click.wav"
  };
  var GameAudio = class {
    mgr;
    loadPromise = null;
    isLoaded = false;
    bgmWanted = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.72,
        muteStorageKey: "qgc_muted",
        defaultSfxMinGapMs: 55
      });
    }
    preload() {
      if (this.loadPromise) return this.loadPromise;
      this.loadPromise = this.mgr.load(AUDIO_TRACKS).then(() => {
        this.isLoaded = true;
        if (this.bgmWanted && !this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm_quantum", { loop: true, fadeMs: 600 });
        }
      }).catch(() => {
      });
      return this.loadPromise;
    }
    unlockAndStartBgm() {
      try {
        this.mgr.unlock();
        this.bgmWanted = true;
        if (this.isLoaded && !this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm_quantum", { loop: true, fadeMs: 600 });
        } else if (!this.loadPromise) {
          void this.preload();
        }
      } catch {
      }
    }
    playSfx(key, opts) {
      if (!this.isLoaded) return;
      try {
        this.mgr.unlock();
        this.mgr.playSfx(key, opts);
      } catch {
      }
    }
    toggleMute() {
      try {
        this.mgr.toggleMute();
        return this.mgr.isMuted();
      } catch {
        return false;
      }
    }
    isMuted() {
      try {
        return this.mgr.isMuted();
      } catch {
        return false;
      }
    }
  };
  var gameAudio = new GameAudio();

  // src/systems/storage.ts
  var STORAGE_KEY = "qgc_lifetime_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStability: 0,
    discoveredConcepts: ["smooth_vs_quantum"],
    completedRuns: 0
  };
  var cachedSave = { ...DEFAULT_SAVE, discoveredConcepts: [...DEFAULT_SAVE.discoveredConcepts] };
  async function initStorage() {
    const raw = await loadState(STORAGE_KEY, DEFAULT_SAVE);
    const discovered = Array.isArray(raw?.discoveredConcepts) ? raw.discoveredConcepts.filter((c) => typeof c === "string") : [...DEFAULT_SAVE.discoveredConcepts];
    cachedSave = {
      schemaVersion: 1,
      highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
      bestStability: Number.isFinite(raw?.bestStability) ? Number(raw.bestStability) : 0,
      discoveredConcepts: discovered.length > 0 ? discovered : ["smooth_vs_quantum"],
      completedRuns: Number.isFinite(raw?.completedRuns) ? Number(raw.completedRuns) : 0
    };
    return cachedSave;
  }
  function getSaveData() {
    return cachedSave;
  }
  function markConceptDiscovered(id) {
    if (!cachedSave.discoveredConcepts.includes(id)) {
      cachedSave.discoveredConcepts.push(id);
      void saveState(STORAGE_KEY, cachedSave);
    }
  }
  function recordRunResult(score, stability, victory) {
    cachedSave.highScore = Math.max(cachedSave.highScore, Math.round(score));
    cachedSave.bestStability = Math.max(cachedSave.bestStability, Math.round(stability));
    if (victory) {
      cachedSave.completedRuns += 1;
    }
    void saveState(STORAGE_KEY, cachedSave);
  }
  function attachAutoSave() {
    return registerAutoSave(() => ({ [STORAGE_KEY]: cachedSave }), { intervalMs: 12e3 });
  }

  // src/scenes/BootScene.ts
  var ANIM_NAMES = [
    "physicist_idle",
    "physicist_run",
    "physicist_jump",
    "physicist_cast",
    "physicist_hurt",
    "wisp_hover",
    "wisp_surge"
  ];
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "BootScene" });
    }
    preload() {
      this.load.image("bg_spacetime", "assets/backgrounds/bg_spacetime.png");
      this.load.image("bg_quantum_foam", "assets/backgrounds/bg_quantum_foam.png");
      this.load.image("physicist_fallback", "assets/physicist_idle.png");
      this.load.image("wisp_fallback", "assets/wisp_idle.png");
      this.load.image("spin_node", "assets/sprites/spin_node.png");
      this.load.image("equation_orb", "assets/sprites/equation_orb.png");
      this.load.image("singularity_core", "assets/sprites/singularity_core.png");
      this.load.image("platform_tile", "assets/sprites/platform_tile.png");
      for (const anim of ANIM_NAMES) {
        this.load.pack(`${anim}_pack`, `assets/${anim}/pack.json`);
      }
      if (!this.textures.exists("spark_dot")) {
        const canvas = this.textures.createCanvas("spark_dot", 32, 32);
        if (canvas) {
          const ctx = canvas.getContext();
          const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
          grad.addColorStop(0, "rgba(255,255,255,1)");
          grad.addColorStop(0.4, "rgba(255,255,255,0.75)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
          canvas.refresh();
        }
      }
    }
    create() {
      void gameAudio.preload();
      void initStorage();
      this.scene.start("GameScene");
    }
  };

  // src/scenes/GameScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/data/education.ts
  var CONCEPTS = {
    smooth_vs_quantum: {
      id: "smooth_vs_quantum",
      tag: "CORE MYSTERY",
      term: "General Relativity vs. Quantum Mechanics",
      title: "Smooth Fabric vs. Jittery Packets",
      plainDefinition: "General Relativity treats space and time like a silky-smooth stretchy trampoline bent by gravity. Quantum Mechanics treats tiny particles like jittery, leaping packets of probability. Inside a black hole core, both rules collide and produce impossible infinities!",
      realWorldConnection: 'GPS satellites already use General Relativity for time precision and Quantum Mechanics for atomic clocks\u2014scientists are searching for one unified "Theory of Everything" that connects both.'
    },
    spin_networks: {
      id: "spin_networks",
      tag: "THEORY 1 \xB7 LQG",
      term: "Loop Quantum Gravity & Spin Networks",
      title: "Pixels of Spacetime",
      plainDefinition: "Loop Quantum Gravity (LQG) suggests space is not infinitely smooth\u2014zoom in far enough and it is made of tiny indivisible building blocks connected in a geometric web called a Spin Network. Because space has a minimum pixel size, gravity can never crush down to an infinite point!",
      realWorldConnection: 'Astrophysicists study gamma-ray bursts from distant galaxies using space telescopes to check if ultra-high-energy light travels slightly differently across "pixelated" spacetime.'
    },
    vibrating_strings: {
      id: "vibrating_strings",
      tag: "THEORY 2 \xB7 STRING THEORY",
      term: "String Theory (1D Vibrating Strings)",
      title: "Cosmic Musical Harmonics",
      plainDefinition: "String Theory replaces zero-size point particles with unimaginably tiny vibrating 1D loops of energy\u2014like microscopic guitar strings. Different vibration frequencies (harmonics) create different particles, including the graviton, smoothing out violent black-hole infinities.",
      realWorldConnection: "Physicists at particle colliders like CERN's Large Hadron Collider search for tiny signatures of extra dimensions and partner particles predicted by string models."
    },
    probability_waves: {
      id: "probability_waves",
      tag: "QUANTUM HAZARD",
      term: "Quantum Probability Waves",
      title: "Rolling Quantum Tides",
      plainDefinition: "At subatomic scales, particles act like spreading ripples of probability\u2014describing where something is likely to be found. Strong probability tides can scramble unshielded quantum links! Jump over them or complete a Spin Network cluster to shield your nodes.",
      realWorldConnection: "Quantum engineers use error-correcting lattices in real quantum computers to protect delicate qubits from environmental wave noise\u2014just like your Spin-Foam Shields!"
    },
    planck_length: {
      id: "planck_length",
      tag: "EXTREME SCALE",
      term: "Planck Length (1.6 \xD7 10\u207B\xB3\u2075 m)",
      title: "Entering the Quantum Foam",
      plainDefinition: 'You have zoomed down to the Planck Length: 0.000000000000000000000000000000000016 meters! That is trillions of trillions of times smaller than a proton. Here, smooth spacetime boils into glowing geometric "quantum foam."',
      realWorldConnection: "Calculating the Planck Length combines three universal constants: the speed of light (c), Newton's gravity constant (G), and Planck's quantum constant (\u0127)."
    },
    real_world_experiments: {
      id: "real_world_experiments",
      tag: "REAL-WORLD LABS",
      term: "Testing Quantum Gravity",
      title: "How Scientists Test Black Hole Physics",
      plainDefinition: "We cannot fly a spaceship into a black hole core, so scientists test candidate theories using clever Earth-sized tools: laser interferometers that hear black hole mergers, global radio telescopes that photograph event horizons, and supercomputer simulations.",
      realWorldConnection: "LIGO detects ripples in spacetime smaller than 1/10,000th of a proton's width, while the Event Horizon Telescope links radio dishes across Earth to image black hole shadows."
    }
  };
  var GLOSSARY_ORDER = [
    "smooth_vs_quantum",
    "planck_length",
    "spin_networks",
    "vibrating_strings",
    "probability_waves",
    "real_world_experiments"
  ];
  var TUTORIAL_STEPS = [
    {
      id: "move",
      desktopText: "Move right with A/D or Arrow keys and press Space to jump across the spacetime grid.",
      touchText: "Hold \u25C0 / \u25B6 to move right and tap JUMP to leap across the spacetime grid."
    },
    {
      id: "lqg",
      desktopText: "Mode 1 (LQG) is active! Approach a cyan Spin Node and press E (or click it) to connect spacetime pixels.",
      touchText: "LQG mode is active! Move near a cyan Spin Node and tap LINK (or tap the node) to connect pixels."
    },
    {
      id: "string",
      desktopText: "Press 2 to switch to String Theory! Approach the amber Infinity Rift and press E (or click) to tune its 1D string harmonic.",
      touchText: "Tap LQG\u21C4STR to switch to String Theory! Approach the amber Infinity Rift and tap TUNE (or tap it)."
    },
    {
      id: "core",
      desktopText: "Great work! Collect floating Golden Equations to unlock higher harmonics, dodge purple Probability Waves, and tame the Planck Core ahead!",
      touchText: "Awesome! Collect Golden Equations to unlock harmonics, jump over Probability Waves, and tame the Planck Core ahead!"
    }
  ];
  var ZONES = [
    { index: 0, startX: 0, name: "EVENT HORIZON RIM", scaleLabel: "10\u2074 m" },
    { index: 1, startX: 1100, name: "CURVATURE WELL", scaleLabel: "10\u207B\xB9\u2075 m" },
    { index: 2, startX: 2250, name: "HARMONIC FRONTIER", scaleLabel: "10\u207B\xB2\u2078 m" },
    { index: 3, startX: 3350, name: "PLANCK FOAM CORE", scaleLabel: "1.6\xD710\u207B\xB3\u2075 m" }
  ];

  // src/data/levels.ts
  var WORLD_WIDTH = 4480;
  var WORLD_HEIGHT = 760;
  var GROUND_Y = 640;
  var PLATFORMS = [
    // Main continuous lower floor bridges across all 4 zones with small exciting gaps
    { x: 0, y: GROUND_Y, width: 980, zone: 0 },
    { x: 1060, y: GROUND_Y, width: 1060, zone: 1 },
    { x: 2200, y: GROUND_Y, width: 1040, zone: 2 },
    { x: 3320, y: GROUND_Y, width: 1160, zone: 3 },
    // Elevated spacetime bridges for vertical exploration, equation pickups, and dodging probability waves
    // Zone 0: Event Horizon Rim (Tutorial)
    { x: 360, y: 500, width: 240, zone: 0 },
    { x: 740, y: 450, width: 250, zone: 0 },
    // Zone 1: Curvature Well (Spin Networks & Equations)
    { x: 1180, y: 495, width: 260, zone: 1 },
    { x: 1520, y: 390, width: 270, zone: 1 },
    { x: 1870, y: 485, width: 250, zone: 1 },
    // Zone 2: Harmonic Frontier (String Theory Harmonics & Probability Waves)
    { x: 2340, y: 490, width: 260, zone: 2 },
    { x: 2680, y: 380, width: 280, zone: 2 },
    { x: 3020, y: 480, width: 250, zone: 2 },
    // Zone 3: Planck Core (Singularity Finale Arena)
    { x: 3440, y: 490, width: 240, zone: 3 },
    { x: 3760, y: 390, width: 260, zone: 3 },
    { x: 4080, y: 490, width: 240, zone: 3 }
  ];
  var SPIN_NODES = [
    // Cluster A (Tutorial Zone 0)
    { id: "n_a1", clusterId: "cluster_a", x: 440, y: 435 },
    { id: "n_a2", clusterId: "cluster_a", x: 560, y: 435 },
    // Cluster B (Zone 1 — triangle lattice)
    { id: "n_b1", clusterId: "cluster_b", x: 1240, y: 430 },
    { id: "n_b2", clusterId: "cluster_b", x: 1380, y: 430 },
    { id: "n_b3", clusterId: "cluster_b", x: 1310, y: 575 },
    // Cluster C (Zone 1->2 transition)
    { id: "n_c1", clusterId: "cluster_c", x: 1930, y: 420 },
    { id: "n_c2", clusterId: "cluster_c", x: 2060, y: 420 },
    { id: "n_c3", clusterId: "cluster_c", x: 1995, y: 575 },
    // Cluster D (Zone 2 — shielded quantum bridge)
    { id: "n_d1", clusterId: "cluster_d", x: 2740, y: 315 },
    { id: "n_d2", clusterId: "cluster_d", x: 2890, y: 315 },
    { id: "n_d3", clusterId: "cluster_d", x: 2815, y: 575 },
    // Cluster E (Zone 3 — Planck Core Stabilizer Ring!)
    { id: "n_core_1", clusterId: "cluster_core", x: 3560, y: 425 },
    { id: "n_core_2", clusterId: "cluster_core", x: 3890, y: 325 },
    { id: "n_core_3", clusterId: "cluster_core", x: 4200, y: 425 }
  ];
  var STRING_RIFTS = [
    { id: "r_tut", x: 850, y: 380, targetHarmonic: 1, label: "1st Harmonic Rift" },
    { id: "r_z1", x: 1650, y: 320, targetHarmonic: 2, label: "2nd Harmonic Rift" },
    { id: "r_z2a", x: 2470, y: 420, targetHarmonic: 2, label: "Curvature String" },
    { id: "r_z2b", x: 3140, y: 410, targetHarmonic: 3, label: "3rd Harmonic Rift" },
    { id: "r_core", x: 3890, y: 530, targetHarmonic: 3, label: "Core Graviton String" }
  ];
  var EQUATIONS = [
    {
      id: "eq_planck",
      x: 480,
      y: 575,
      formula: "\u2113\u209A = \u221A(\u0127G/c\xB3)",
      unlockTitle: "Planck Scale Caliper",
      workflowName: "Dimensional Analysis",
      insight: "Combines gravity (G), relativity (c), and quantum mechanics (\u0127) to define the smallest meaningful length."
    },
    {
      id: "eq_einstein",
      x: 1290,
      y: 345,
      formula: "G\u03BC\u03BD = 8\u03C0T\u03BC\u03BD",
      unlockTitle: "2nd String Harmonic Unlocked",
      workflowName: "Event Horizon Telescope Imaging",
      insight: "Einstein's Field Equation describes how matter and energy curve smooth spacetime."
    },
    {
      id: "eq_schrodinger",
      x: 1655,
      y: 565,
      formula: "i\u0127 \u2202\u03C8/\u2202t = \u0124\u03C8",
      unlockTitle: "LQG Spin-Foam Shield+",
      workflowName: "Quantum Wavefunction Modeling",
      insight: "Schr\xF6dinger's Equation predicts how quantum probability waves ripple and evolve over time."
    },
    {
      id: "eq_ligo",
      x: 2465,
      y: 565,
      formula: "h = \u0394L / L",
      unlockTitle: "Wave Early-Warning Radar",
      workflowName: "LIGO Laser Interferometry",
      insight: "Measures tiny spacetime ripples from colliding black holes using 4-kilometer laser arms."
    },
    {
      id: "eq_string",
      x: 2815,
      y: 265,
      formula: "E = n \xB7 h \xB7 f",
      unlockTitle: "3rd String Harmonic Unlocked",
      workflowName: "Particle Collider Spectroscopy",
      insight: "Higher vibrational frequencies (overtones) allow 1D strings to tame high-energy graviton infinities."
    },
    {
      id: "eq_hawking",
      x: 3560,
      y: 565,
      formula: "S = k\xB7A / 4\u2113\u209A\xB2",
      unlockTitle: "Singularity Resonance Stabilizer",
      workflowName: "Black Hole Thermodynamics",
      insight: "Bekenstein-Hawking Entropy links a black hole's surface area directly to discrete Planck-scale pixels!"
    }
  ];
  var WISPS = [
    { id: "w1", x: 1580, y: 540, patrolWidth: 220, speed: 95 },
    { id: "w2", x: 2540, y: 360, patrolWidth: 260, speed: 115 },
    { id: "w3", x: 3120, y: 550, patrolWidth: 240, speed: 125 },
    { id: "w4", x: 3740, y: 470, patrolWidth: 260, speed: 130 }
  ];
  var SINGULARITY_CORE_POS = { x: 3890, y: 525 };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/ui/hud.ts
  var gameBus = new eventemitter3_default();
  var HudController = class {
    hudTop = document.getElementById("hud-top");
    titleScreen = document.getElementById("title-screen");
    conceptModal = document.getElementById("concept-modal");
    glossaryModal = document.getElementById("glossary-modal");
    endModal = document.getElementById("end-modal");
    tutorialBar = document.getElementById("tutorial-bar");
    touchControls = document.getElementById("touch-controls");
    zoneBanner = document.getElementById("zone-banner");
    fulcrumNeedle = document.getElementById("fulcrum-needle");
    balanceLabel = document.getElementById("balance-label");
    stabilityFill = document.getElementById("stability-fill");
    stabilityPct = document.getElementById("stability-pct");
    hudScale = document.getElementById("hud-scale");
    hudEquations = document.getElementById("hud-equations");
    hudScore = document.getElementById("hud-score");
    btnModeLqg = document.getElementById("btn-mode-lqg");
    btnModeStr = document.getElementById("btn-mode-str");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    btnStart = document.getElementById("btn-start");
    btnTitleGlossary = document.getElementById("btn-title-glossary");
    btnConceptOk = document.getElementById("btn-concept-ok");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    btnPlayAgain = document.getElementById("btn-play-again");
    btnEndGlossary = document.getElementById("btn-end-glossary");
    btnTutorialSkip = document.getElementById("tutorial-skip");
    tcLeft = document.getElementById("tc-left");
    tcRight = document.getElementById("tc-right");
    tcJump = document.getElementById("tc-jump");
    tcSwitch = document.getElementById("tc-switch");
    tcAction = document.getElementById("tc-action");
    titleControlsHint = document.getElementById("title-controls-hint");
    tutorialStepLabel = document.getElementById("tutorial-step-label");
    tutorialText = document.getElementById("tutorial-text");
    touchState = {
      left: false,
      right: false,
      jumpJustPressed: false,
      actionJustPressed: false
    };
    isTouchDevice = false;
    bannerTimer = null;
    modalOpen = false;
    lastScreen = "title";
    sceneReady = false;
    startQueued = false;
    constructor() {
      this.detectTouchMode();
      window.addEventListener("resize", () => this.detectTouchMode());
      window.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") {
          this.isTouchDevice = true;
          this.updateTouchVisibility();
        }
      }, { passive: true });
      this.bindButtons();
      this.bindTouchPads();
      this.updateMuteIcon();
    }
    markSceneReady() {
      this.sceneReady = true;
      if (this.startQueued) {
        this.startQueued = false;
        gameBus.emit("ui:start");
      }
    }
    detectTouchMode() {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      const narrow = window.innerWidth <= 900;
      this.isTouchDevice = coarse || narrow || "ontouchstart" in window;
      this.titleControlsHint.textContent = this.isTouchDevice ? "Move: \u25C0 / \u25B6 \xB7 Jump: JUMP \xB7 Switch Theory: LQG\u21C4STR \xB7 Activate: LINK / TUNE or Tap Nodes" : "Move: A/D or Arrows \xB7 Jump: Space \xB7 Theories: 1 & 2 \xB7 Activate Tool: E or Click";
      this.updateTouchVisibility();
    }
    updateTouchVisibility() {
      const show = this.isTouchDevice && this.lastScreen === "playing" && !this.modalOpen;
      this.touchControls.classList.toggle("active", show);
    }
    bindButtons() {
      this.btnStart.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.playSfx("ui_click");
        if (this.sceneReady) {
          gameBus.emit("ui:start");
        } else {
          this.startQueued = true;
        }
      });
      this.btnPlayAgain.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.playSfx("ui_click");
        this.endModal.classList.add("hidden");
        this.modalOpen = false;
        gameBus.emit("ui:restart");
      });
      this.btnModeLqg.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        gameBus.emit("ui:setTheory", "lqg");
      });
      this.btnModeStr.addEventListener("click", () => {
        gameAudio.unlockAndStartBgm();
        gameBus.emit("ui:setTheory", "string");
      });
      this.btnGlossary.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        this.openGlossary();
      });
      this.btnTitleGlossary.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        this.openGlossary();
      });
      this.btnEndGlossary.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        this.openGlossary();
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        this.closeGlossary();
      });
      this.btnConceptOk.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        this.closeConceptModal();
      });
      this.btnTutorialSkip.addEventListener("click", () => {
        gameAudio.playSfx("ui_click");
        gameBus.emit("ui:skipTutorial");
      });
      this.btnMute.addEventListener("click", () => {
        gameAudio.toggleMute();
        this.updateMuteIcon();
      });
      window.addEventListener("keydown", (e) => {
        if (!this.conceptModal.classList.contains("hidden")) {
          if (e.code === "Space" || e.code === "Enter" || e.code === "Escape") {
            e.preventDefault();
            gameAudio.playSfx("ui_click");
            this.closeConceptModal();
          }
        } else if (!this.glossaryModal.classList.contains("hidden")) {
          if (e.code === "Escape" || e.code === "KeyG") {
            e.preventDefault();
            gameAudio.playSfx("ui_click");
            this.closeGlossary();
          }
        } else if (this.lastScreen === "playing" && e.code === "KeyG") {
          e.preventDefault();
          gameAudio.playSfx("ui_click");
          this.openGlossary();
        }
      });
    }
    bindTouchPads() {
      const bindHold = (btn, onChange) => {
        const start = (e) => {
          e.preventDefault();
          gameAudio.unlockAndStartBgm();
          btn.classList.add("pressed");
          onChange(true);
        };
        const end = (e) => {
          e.preventDefault();
          btn.classList.remove("pressed");
          onChange(false);
        };
        btn.addEventListener("pointerdown", start);
        btn.addEventListener("pointerup", end);
        btn.addEventListener("pointercancel", end);
        btn.addEventListener("pointerleave", end);
      };
      bindHold(this.tcLeft, (d) => {
        this.touchState.left = d;
      });
      bindHold(this.tcRight, (d) => {
        this.touchState.right = d;
      });
      this.tcJump.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        gameAudio.unlockAndStartBgm();
        this.tcJump.classList.add("pressed");
        this.touchState.jumpJustPressed = true;
      });
      const clearJump = () => this.tcJump.classList.remove("pressed");
      this.tcJump.addEventListener("pointerup", clearJump);
      this.tcJump.addEventListener("pointercancel", clearJump);
      this.tcAction.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        gameAudio.unlockAndStartBgm();
        this.tcAction.classList.add("pressed");
        this.touchState.actionJustPressed = true;
      });
      const clearAction = () => this.tcAction.classList.remove("pressed");
      this.tcAction.addEventListener("pointerup", clearAction);
      this.tcAction.addEventListener("pointercancel", clearAction);
      this.tcSwitch.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        gameAudio.unlockAndStartBgm();
        this.tcSwitch.classList.add("pressed");
        gameBus.emit("ui:toggleTheory");
      });
      const clearSwitch = () => this.tcSwitch.classList.remove("pressed");
      this.tcSwitch.addEventListener("pointerup", clearSwitch);
      this.tcSwitch.addEventListener("pointercancel", clearSwitch);
    }
    updateMuteIcon() {
      this.btnMute.textContent = gameAudio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
    }
    isModalOpen() {
      return this.modalOpen;
    }
    syncState(snap) {
      this.lastScreen = snap.screen;
      if (snap.screen === "title") {
        this.titleScreen.classList.remove("hidden");
        this.hudTop.classList.add("hidden");
        this.tutorialBar.classList.add("hidden");
        this.endModal.classList.add("hidden");
        this.updateTouchVisibility();
        return;
      }
      this.titleScreen.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      const clampedBal = Math.max(-100, Math.min(100, snap.balance));
      const pct = 50 + clampedBal * 0.44;
      this.fulcrumNeedle.style.left = `${pct.toFixed(1)}%`;
      if (Math.abs(clampedBal) <= 24) {
        this.balanceLabel.textContent = "BALANCED";
        this.balanceLabel.style.color = "#4effb8";
      } else if (clampedBal < -24) {
        this.balanceLabel.textContent = "TOO SMOOTH \xB7 USE LQG";
        this.balanceLabel.style.color = "#ffbe4d";
      } else {
        this.balanceLabel.textContent = "FOAM SPIKE \xB7 USE STRINGS";
        this.balanceLabel.style.color = "#4de8ff";
      }
      const stab = Math.max(0, Math.min(100, Math.round(snap.stability)));
      this.stabilityFill.style.width = `${stab}%`;
      this.stabilityPct.textContent = `${stab}%`;
      if (stab > 55) {
        this.stabilityFill.style.background = "linear-gradient(90deg, #4de8ff, #4effb8)";
      } else if (stab > 28) {
        this.stabilityFill.style.background = "linear-gradient(90deg, #ffbe4d, #ff8f3a)";
      } else {
        this.stabilityFill.style.background = "linear-gradient(90deg, #ff4b72, #f466d8)";
      }
      this.hudScale.textContent = snap.scaleLabel;
      this.hudEquations.textContent = `${snap.equationsCollected} / ${snap.totalEquations}`;
      this.hudScore.textContent = `${Math.round(snap.score)}`;
      this.updateTheoryButtons(snap.theoryMode);
      if (snap.screen === "playing" && snap.tutorialStep >= 0 && snap.tutorialStep < TUTORIAL_STEPS.length) {
        const step = TUTORIAL_STEPS[snap.tutorialStep];
        this.tutorialStepLabel.textContent = `STEP ${snap.tutorialStep + 1} OF ${TUTORIAL_STEPS.length} \xB7 INTERACTIVE GUIDE`;
        this.tutorialText.textContent = this.isTouchDevice ? step.touchText : step.desktopText;
        this.tutorialBar.classList.remove("hidden");
      } else {
        this.tutorialBar.classList.add("hidden");
      }
      this.updateTouchVisibility();
    }
    updateTheoryButtons(mode) {
      this.btnModeLqg.classList.toggle("active-lqg", mode === "lqg");
      this.btnModeStr.classList.toggle("active-string", mode === "string");
      this.tcAction.textContent = mode === "lqg" ? "LINK" : "TUNE";
    }
    showBanner(text, warning = false, durationMs = 2600) {
      this.zoneBanner.textContent = text;
      this.zoneBanner.classList.toggle("warning", warning);
      this.zoneBanner.classList.add("visible");
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
      }
      this.bannerTimer = window.setTimeout(() => {
        this.zoneBanner.classList.remove("visible");
      }, durationMs);
    }
    showConceptModal(id) {
      const entry = CONCEPTS[id];
      if (!entry) return;
      document.getElementById("concept-tag").textContent = entry.tag;
      document.getElementById("concept-title").textContent = entry.title;
      document.getElementById("concept-body").textContent = entry.plainDefinition;
      document.getElementById("concept-realworld").textContent = entry.realWorldConnection;
      this.conceptModal.classList.remove("hidden");
      this.modalOpen = true;
      this.updateTouchVisibility();
      gameBus.emit("ui:modalPaused", true);
    }
    closeConceptModal() {
      this.conceptModal.classList.add("hidden");
      this.modalOpen = false;
      this.updateTouchVisibility();
      gameBus.emit("ui:modalPaused", false);
    }
    openGlossary() {
      const list = document.getElementById("glossary-list");
      const discovered = new Set(getSaveData().discoveredConcepts);
      list.innerHTML = "";
      for (const id of GLOSSARY_ORDER) {
        const c = CONCEPTS[id];
        const isFound = discovered.has(id);
        const item = document.createElement("div");
        item.className = `glossary-item${isFound ? " discovered" : ""}`;
        item.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-term">${c.term}</span>
          <span class="glossary-status">${isFound ? "Discovered" : "Reference"}</span>
        </div>
        <p class="glossary-def">${c.plainDefinition}</p>
        <p class="glossary-real"><strong>Real World:</strong> ${c.realWorldConnection}</p>
      `;
        list.appendChild(item);
      }
      this.glossaryModal.classList.remove("hidden");
      this.modalOpen = true;
      this.updateTouchVisibility();
      gameBus.emit("ui:modalPaused", true);
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
      this.modalOpen = false;
      this.updateTouchVisibility();
      gameBus.emit("ui:modalPaused", false);
    }
    showEndReport(params) {
      const eyebrow = document.getElementById("end-eyebrow");
      const title = document.getElementById("end-title");
      const summary = document.getElementById("end-summary");
      const scoreEl = document.getElementById("end-score");
      const stabEl = document.getElementById("end-stability");
      const eqEl = document.getElementById("end-equations");
      const wfEl = document.getElementById("end-workflows");
      if (params.victory) {
        eyebrow.textContent = "PLANCK CORE STABILIZED \xB7 VICTORY";
        title.textContent = "Singularity Tamed!";
        summary.textContent = "You bridged smooth General Relativity and jittery Quantum Foam using both Loop Quantum Gravity spin networks and vibrating 1D String harmonics!";
      } else {
        eyebrow.textContent = "EQUATIONS DIVERGED \xB7 TRY AGAIN";
        title.textContent = "Infinity Surge Overload";
        summary.textContent = "Spacetime stability collapsed into a mathematical infinity. Keep your Relativity \u2194 Quantum balance near the center by combining LQG Spin Networks and String Theory harmonics!";
      }
      scoreEl.textContent = `${Math.round(params.score)}`;
      stabEl.textContent = `${Math.round(params.stability)}%`;
      eqEl.textContent = `${params.equationsCollected}/${params.totalEquations}`;
      wfEl.textContent = params.workflows.length > 0 ? params.workflows.join(" \xB7 ") : "Dimensional Analysis \xB7 Keep collecting Golden Equations to unlock real-world lab workflows!";
      this.endModal.classList.remove("hidden");
      this.modalOpen = true;
      this.updateTouchVisibility();
    }
  };

  // src/scenes/GameScene.ts
  var PLAYER_BODY_W = 22;
  var PLAYER_BODY_H = 84;
  var PLAYER_MOVE_SPEED = 275;
  var PLAYER_JUMP_VEL = -540;
  var LINK_RANGE = 165;
  var RIFT_RANGE = 175;
  var GameScene = class extends import_phaser2.default.Scene {
    hud;
    // Background layers
    bgSpacetime;
    bgQuantumFoam;
    worldGridGfx;
    linkGfx;
    waveGfx;
    // Entities
    platformsGroup;
    player;
    singularityCore;
    spinNodes = [];
    stringRifts = [];
    equations = [];
    wisps = [];
    probWaves = [];
    emitter;
    // Animation metadata cache
    animMeta = {};
    // Input
    cursors;
    keyA;
    keyD;
    keyW;
    keySpace;
    keyE;
    key1;
    key2;
    // Gameplay state
    screenMode = "title";
    pausedByModal = false;
    theoryMode = "lqg";
    score = 0;
    lives = 3;
    stability = 100;
    balance = 0;
    // -100 Smooth Relativity .. +100 Quantum Foam
    equationsCollected = 0;
    maxHarmonicUnlocked = 1;
    unlockedWorkflows = [];
    zoneIndex = 0;
    tutorialStep = 0;
    // 0..3, -1 when finished
    tutorialMovedDist = 0;
    singularityTamed = false;
    // Timers & state flags
    elapsed = 0;
    waveSpawnTimer = 5.5;
    castTimer = 0;
    hurtTimer = 0;
    invulnTimer = 0;
    airborneFrames = 0;
    currentPlayerAnim = "";
    shownConcepts = /* @__PURE__ */ new Set();
    hudSyncTimer = 0;
    prevGamepadJump = false;
    prevGamepadAction = false;
    prevGamepadSwitch = false;
    unsubAutoSave = null;
    resizeHandler;
    // Bound event bus handlers for clean shutdown
    onUiStart = () => this.startGame();
    onUiRestart = () => this.restartRun();
    onUiSetTheory = (mode) => this.setTheory(mode);
    onUiToggleTheory = () => this.setTheory(this.theoryMode === "lqg" ? "string" : "lqg");
    onUiModalPaused = (paused) => {
      this.pausedByModal = paused;
    };
    onUiSkipTutorial = () => {
      this.tutorialStep = -1;
      this.syncHud();
    };
    constructor() {
      super({ key: "GameScene" });
    }
    init() {
      this.screenMode = "title";
      this.pausedByModal = false;
      this.theoryMode = "lqg";
      this.score = 0;
      this.lives = 3;
      this.stability = 100;
      this.balance = -12;
      this.equationsCollected = 0;
      this.maxHarmonicUnlocked = 1;
      this.unlockedWorkflows = [];
      this.zoneIndex = 0;
      this.tutorialStep = 0;
      this.tutorialMovedDist = 0;
      this.singularityTamed = false;
      this.elapsed = 0;
      this.waveSpawnTimer = 6;
      this.castTimer = 0;
      this.hurtTimer = 0;
      this.invulnTimer = 0;
      this.airborneFrames = 0;
      this.currentPlayerAnim = "";
      this.shownConcepts = /* @__PURE__ */ new Set();
      this.spinNodes = [];
      this.stringRifts = [];
      this.equations = [];
      this.wisps = [];
      this.probWaves = [];
    }
    create() {
      this.hud = this.registry.get("hud");
      this.loadAnimMetadata();
      this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      const vw = this.scale.width;
      const vh = this.scale.height;
      this.bgSpacetime = this.add.tileSprite(0, 0, vw, vh, "bg_spacetime").setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
      this.bgQuantumFoam = this.add.tileSprite(0, 0, vw, vh, "bg_quantum_foam").setOrigin(0, 0).setScrollFactor(0).setAlpha(0).setDepth(-29);
      this.worldGridGfx = this.add.graphics().setDepth(-20);
      this.linkGfx = this.add.graphics().setDepth(15);
      this.waveGfx = this.add.graphics().setDepth(28);
      this.emitter = this.add.particles(0, 0, "spark_dot", {
        emitting: false,
        lifespan: { min: 320, max: 680 },
        speed: { min: 65, max: 210 },
        scale: { start: 0.75, end: 0 },
        alpha: { start: 0.95, end: 0 },
        blendMode: "ADD"
      });
      this.emitter.setDepth(35);
      this.buildPlatforms();
      this.singularityCore = this.add.image(SINGULARITY_CORE_POS.x, SINGULARITY_CORE_POS.y, "singularity_core").setDisplaySize(230, 230).setDepth(4);
      this.buildSpinNodes();
      this.buildStringRifts();
      this.buildEquations();
      this.buildWisps();
      this.buildPlayer();
      this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      this.cameras.main.startFollow(this.player, true, 0.1, 0.12);
      this.cameras.main.setFollowOffset(-80, 30);
      this.setupInputs();
      this.resizeHandler = (size) => this.handleResize(size.width, size.height);
      this.scale.on("resize", this.resizeHandler);
      this.handleResize(this.scale.width, this.scale.height);
      gameBus.on("ui:start", this.onUiStart);
      gameBus.on("ui:restart", this.onUiRestart);
      gameBus.on("ui:setTheory", this.onUiSetTheory);
      gameBus.on("ui:toggleTheory", this.onUiToggleTheory);
      gameBus.on("ui:modalPaused", this.onUiModalPaused);
      gameBus.on("ui:skipTutorial", this.onUiSkipTutorial);
      this.unsubAutoSave = attachAutoSave();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        gameBus.off("ui:start", this.onUiStart);
        gameBus.off("ui:restart", this.onUiRestart);
        gameBus.off("ui:setTheory", this.onUiSetTheory);
        gameBus.off("ui:toggleTheory", this.onUiToggleTheory);
        gameBus.off("ui:modalPaused", this.onUiModalPaused);
        gameBus.off("ui:skipTutorial", this.onUiSkipTutorial);
        this.unsubAutoSave?.();
        this.unsubAutoSave = null;
      });
      this.registerWindowHandle();
      this.syncHud();
      this.hud.markSceneReady();
    }
    loadAnimMetadata() {
      const names = [
        "physicist_idle",
        "physicist_run",
        "physicist_jump",
        "physicist_cast",
        "physicist_hurt",
        "wisp_hover",
        "wisp_surge"
      ];
      for (const key of names) {
        const json = this.cache.json.get(`${key}__anims`);
        const originRaw = Array.isArray(json?.origin) ? json.origin : [0.5, 0.94];
        const cycleSeconds = typeof json?.cycleSeconds === "number" ? json.cycleSeconds : 0.7;
        const strideHeights = typeof json?.strideHeights === "number" ? json.strideHeights : 1.7;
        const durationSeconds = typeof json?.durationSeconds === "number" ? json.durationSeconds : 0.45;
        this.animMeta[key] = {
          origin: [originRaw[0] ?? 0.5, originRaw[1] ?? 0.94],
          cycleSeconds,
          strideHeights,
          durationSeconds
        };
      }
    }
    buildPlatforms() {
      this.platformsGroup = this.physics.add.staticGroup();
      for (const p of PLATFORMS) {
        const segCount = Math.max(1, Math.round(p.width / 220));
        const segW = p.width / segCount;
        for (let i = 0; i < segCount; i++) {
          const segX = p.x + segW * (i + 0.5);
          const img = this.add.image(segX, p.y + 18, "platform_tile");
          img.setDisplaySize(segW + 4, 52);
          img.setDepth(5);
          if (p.zone === 2) img.setTint(13427967);
          if (p.zone === 3) img.setTint(14271231);
        }
        const zone = this.add.zone(p.x + p.width / 2, p.y + 24, p.width, 28);
        this.physics.add.existing(zone, true);
        this.platformsGroup.add(zone);
      }
    }
    buildSpinNodes() {
      for (const def of SPIN_NODES) {
        const spr = this.add.image(def.x, def.y, "spin_node").setDisplaySize(54, 54).setDepth(18).setInteractive({ useHandCursor: true });
        const runtime = {
          def,
          sprite: spr,
          linked: false,
          shielded: false,
          scrambledTimer: 0,
          pulsePhase: Math.random() * Math.PI * 2
        };
        spr.on("pointerdown", () => {
          if (this.screenMode !== "playing" || this.pausedByModal) return;
          this.tryInteractWithNode(runtime, true);
        });
        this.spinNodes.push(runtime);
      }
    }
    buildStringRifts() {
      for (const def of STRING_RIFTS) {
        const hitZone = this.add.zone(def.x, def.y, 136, 86).setInteractive({ useHandCursor: true }).setDepth(20);
        const labelText = this.add.text(def.x, def.y - 44, `${def.label} \xB7 Target: ${def.targetHarmonic}x`, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "13px",
          fontStyle: "bold",
          color: "#ffbe4d",
          stroke: "#070b1e",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(22);
        const runtime = {
          def,
          currentHarmonic: 0,
          stabilized: false,
          hitZone,
          labelText,
          phase: Math.random() * Math.PI * 2
        };
        hitZone.on("pointerdown", () => {
          if (this.screenMode !== "playing" || this.pausedByModal) return;
          this.tryInteractWithRift(runtime, true);
        });
        this.stringRifts.push(runtime);
      }
    }
    buildEquations() {
      for (const def of EQUATIONS) {
        const spr = this.add.image(def.x, def.y, "equation_orb").setDisplaySize(50, 50).setDepth(19);
        const label = this.add.text(def.x, def.y - 34, def.formula, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "13px",
          fontStyle: "bold",
          color: "#ffe08a",
          stroke: "#070b1e",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(21);
        this.equations.push({
          def,
          sprite: spr,
          label,
          collected: false,
          baseY: def.y,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    buildWisps() {
      const hasHoverAnim = this.anims.exists("wisp_hover");
      const initialTex = this.textures.exists("wisp_hover__f000") ? "wisp_hover__f000" : "wisp_fallback";
      for (const w of WISPS) {
        const spr = this.add.sprite(w.x, w.y, initialTex).setDepth(22);
        const meta = this.animMeta["wisp_hover"] ?? { origin: [0.5, 0.5] };
        spr.setOrigin(meta.origin[0], meta.origin[1]);
        if (hasHoverAnim) {
          spr.play("wisp_hover");
        }
        this.wisps.push({
          sprite: spr,
          originX: w.x,
          originY: w.y,
          patrolWidth: w.patrolWidth,
          speed: w.speed,
          dir: -1,
          surgeCooldown: 2.5 + Math.random() * 2.5,
          surging: false
        });
      }
    }
    buildPlayer() {
      const hasIdle = this.anims.exists("physicist_idle");
      const initialTex = this.textures.exists("physicist_idle__f000") ? "physicist_idle__f000" : "physicist_fallback";
      this.player = this.physics.add.sprite(160, GROUND_Y - 12, initialTex);
      this.player.setDepth(25);
      this.player.setCollideWorldBounds(true);
      const body = this.player.body;
      body.setGravityY(1080);
      body.setMaxVelocity(360, 760);
      body.setSize(PLAYER_BODY_W, PLAYER_BODY_H, false);
      this.physics.add.collider(this.player, this.platformsGroup);
      if (hasIdle) {
        this.playPlayerAnim("physicist_idle");
      } else {
        this.player.setOrigin(0.5, 1);
        this.syncPlayerBodyOffset(0.5, 1);
      }
    }
    playPlayerAnim(key, ignoreIfPlaying = true) {
      if (ignoreIfPlaying && this.currentPlayerAnim === key) return;
      if (!this.anims.exists(key)) return;
      this.currentPlayerAnim = key;
      const meta = this.animMeta[key] ?? { origin: [0.5, 0.94], cycleSeconds: 0.7, strideHeights: 1.7, durationSeconds: 0.45 };
      this.player.setOrigin(meta.origin[0], meta.origin[1]);
      this.player.anims.timeScale = 1;
      this.player.play(key, ignoreIfPlaying);
      this.syncPlayerBodyOffset(meta.origin[0], meta.origin[1]);
    }
    syncPlayerBodyOffset(_ox, oy) {
      const body = this.player.body;
      if (!body || !this.player.frame) return;
      const fw = this.player.frame.width;
      const fh = this.player.frame.height;
      body.setSize(PLAYER_BODY_W, PLAYER_BODY_H, false);
      body.setOffset((fw - PLAYER_BODY_W) / 2, oy * fh - PLAYER_BODY_H);
    }
    setupInputs() {
      const kb = this.input.keyboard;
      if (kb) {
        this.cursors = kb.createCursorKeys();
        this.keyA = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.A);
        this.keyD = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.D);
        this.keyW = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.W);
        this.keySpace = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.SPACE);
        this.keyE = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.E);
        this.key1 = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.ONE);
        this.key2 = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.TWO);
      }
    }
    handleResize(width, height) {
      if (!this.cameras || !this.cameras.main) return;
      const targetVisibleHeight = width < 520 ? 640 : 620;
      const zoom = import_phaser2.default.Math.Clamp(height / targetVisibleHeight, 0.62, 1.25);
      this.cameras.main.setZoom(zoom);
      const coverW = Math.ceil(width / zoom) + 8;
      const coverH = Math.ceil(height / zoom) + 8;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const scaleBg = Math.max(coverW / 2048, coverH / 1024);
      if (this.bgSpacetime) {
        this.bgSpacetime.setOrigin(0.5, 0.5).setPosition(cx, cy).setSize(coverW, coverH).setTileScale(scaleBg, scaleBg);
      }
      if (this.bgQuantumFoam) {
        this.bgQuantumFoam.setOrigin(0.5, 0.5).setPosition(cx, cy).setSize(coverW, coverH).setTileScale(scaleBg, scaleBg);
      }
    }
    startGame() {
      if (this.screenMode === "playing") return;
      this.screenMode = "playing";
      this.pausedByModal = false;
      gameAudio.unlockAndStartBgm();
      this.hud.showBanner("EVENT HORIZON RIM \xB7 10\u2074 m", false, 2400);
      this.triggerConcept("smooth_vs_quantum", false);
      this.syncHud();
    }
    restartRun() {
      this.scene.restart();
      this.time.delayedCall(30, () => {
        this.startGame();
      });
    }
    setTheory(mode) {
      if (this.theoryMode === mode) return;
      this.theoryMode = mode;
      gameAudio.playSfx("switch");
      const color = mode === "lqg" ? 5105919 : 16760397;
      this.burstParticles(this.player.x, this.player.y - 44, color, 14);
      this.hud.showBanner(
        mode === "lqg" ? "MODE 1: LOOP QUANTUM GRAVITY (Connect Spin Nodes)" : "MODE 2: STRING THEORY (Tune 1D Harmonics)",
        false,
        1900
      );
      if (mode === "string" && this.tutorialStep === 2) {
        this.triggerConcept("vibrating_strings", true);
      }
      this.syncHud();
    }
    triggerConcept(id, openWizard = true) {
      if (this.shownConcepts.has(id)) return;
      this.shownConcepts.add(id);
      markConceptDiscovered(id);
      if (openWizard && this.screenMode === "playing") {
        this.hud.showConceptModal(id);
      }
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      this.singularityCore.rotation += dt * 0.42;
      this.updateBackgroundCrossfade(dt);
      this.drawDynamicSpacetimeGrid();
      if (this.screenMode !== "playing" || this.pausedByModal) {
        const body = this.player.body;
        body.setVelocityX(0);
        this.drawLinksAndRifts();
        this.drawProbabilityWaves();
        return;
      }
      this.handlePlayerMovement(dt);
      this.updateEquations(dt);
      this.updateWisps(dt);
      this.updateProbabilityWaves(dt);
      this.updateZoneAndScale();
      this.updateBalanceAndStability(dt);
      this.drawLinksAndRifts();
      this.drawProbabilityWaves();
      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.08) {
        this.hudSyncTimer = 0;
        this.syncHud();
      }
    }
    updateBackgroundCrossfade(dt) {
      const progress = import_phaser2.default.Math.Clamp(this.player.x / (WORLD_WIDTH - 400), 0, 1);
      this.bgQuantumFoam.setAlpha(import_phaser2.default.Math.SmoothStep(progress, 0.18, 0.85));
      const camX = this.cameras.main.scrollX;
      this.bgSpacetime.tilePositionX = camX * 0.18 + this.elapsed * 6;
      this.bgQuantumFoam.tilePositionX = camX * 0.28 + this.elapsed * 12;
      void dt;
    }
    drawDynamicSpacetimeGrid() {
      const gfx = this.worldGridGfx;
      gfx.clear();
      const cam = this.cameras.main;
      const startX = Math.floor(cam.worldView.left / 80) * 80 - 80;
      const endX = cam.worldView.right + 160;
      const progress = import_phaser2.default.Math.Clamp(this.player.x / (WORLD_WIDTH - 400), 0, 1);
      const gridAlpha = Math.max(0.06, 0.22 * (1 - progress * 0.6));
      gfx.lineStyle(1, 5105919, gridAlpha);
      for (let x = startX; x <= endX; x += 80) {
        const jitter = progress > 0.35 ? Math.sin(this.elapsed * 4 + x * 0.05) * progress * 7 : 0;
        gfx.beginPath();
        gfx.moveTo(x + jitter, 140);
        gfx.lineTo(x - jitter * 0.6, GROUND_Y + 80);
        gfx.strokePath();
      }
      for (let y = 200; y <= GROUND_Y + 40; y += 80) {
        gfx.beginPath();
        let first = true;
        for (let x = startX; x <= endX; x += 80) {
          const warp = Math.sin(x * 4e-3 + this.elapsed * 1.1) * (10 + progress * 14);
          const py = y + warp;
          if (first) {
            gfx.moveTo(x, py);
            first = false;
          } else {
            gfx.lineTo(x, py);
          }
        }
        gfx.strokePath();
      }
    }
    handlePlayerMovement(dt) {
      const body = this.player.body;
      const touch = this.hud.touchState;
      let gpAxisX = 0;
      let gpJump = false;
      let gpAction = false;
      let gpSwitch = false;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (pad) {
        if (Math.abs(pad.axes[0] ?? 0) > 0.25) gpAxisX = pad.axes[0];
        const jumpNow = Boolean(pad.buttons[0]?.pressed);
        const actNow = Boolean(pad.buttons[2]?.pressed || pad.buttons[1]?.pressed);
        const swNow = Boolean(pad.buttons[3]?.pressed || pad.buttons[4]?.pressed || pad.buttons[5]?.pressed);
        gpJump = jumpNow && !this.prevGamepadJump;
        gpAction = actNow && !this.prevGamepadAction;
        gpSwitch = swNow && !this.prevGamepadSwitch;
        this.prevGamepadJump = jumpNow;
        this.prevGamepadAction = actNow;
        this.prevGamepadSwitch = swNow;
      }
      if (this.key1 && import_phaser2.default.Input.Keyboard.JustDown(this.key1)) this.setTheory("lqg");
      if (this.key2 && import_phaser2.default.Input.Keyboard.JustDown(this.key2)) this.setTheory("string");
      if (gpSwitch) this.setTheory(this.theoryMode === "lqg" ? "string" : "lqg");
      const moveLeft = Boolean(this.cursors?.left.isDown || this.keyA?.isDown || touch.left || gpAxisX < -0.25);
      const moveRight = Boolean(this.cursors?.right.isDown || this.keyD?.isDown || touch.right || gpAxisX > 0.25);
      const jumpPressed = Boolean(
        this.cursors?.up && import_phaser2.default.Input.Keyboard.JustDown(this.cursors.up) || this.keyW && import_phaser2.default.Input.Keyboard.JustDown(this.keyW) || this.keySpace && import_phaser2.default.Input.Keyboard.JustDown(this.keySpace) || touch.jumpJustPressed || gpJump
      );
      const actionPressed = Boolean(
        this.keyE && import_phaser2.default.Input.Keyboard.JustDown(this.keyE) || touch.actionJustPressed || gpAction
      );
      touch.jumpJustPressed = false;
      touch.actionJustPressed = false;
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.castTimer > 0) this.castTimer = Math.max(0, this.castTimer - dt);
      if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      if (this.hurtTimer <= 0) {
        let vx = 0;
        if (moveLeft) vx -= PLAYER_MOVE_SPEED;
        if (moveRight) vx += PLAYER_MOVE_SPEED;
        body.setVelocityX(vx);
        if (vx < -5) this.player.setFlipX(true);
        else if (vx > 5) this.player.setFlipX(false);
        if (Math.abs(vx) > 10) {
          this.tutorialMovedDist += Math.abs(vx) * dt;
          if (this.tutorialStep === 0 && this.tutorialMovedDist > 180) {
            this.tutorialStep = 1;
            this.triggerConcept("spin_networks", true);
            this.syncHud();
          }
        }
      }
      const onGround = body.blocked.down || body.touching.down;
      if (onGround) {
        this.airborneFrames = 0;
      } else {
        this.airborneFrames += 1;
      }
      if (jumpPressed && (onGround || this.airborneFrames < 6)) {
        body.setVelocityY(PLAYER_JUMP_VEL);
        gameAudio.playSfx("jump");
        this.burstParticles(this.player.x, this.player.y, 5105919, 10);
        this.playPlayerAnim("physicist_jump", false);
      }
      if (this.player.y > WORLD_HEIGHT - 16) {
        this.player.setPosition(Math.max(120, this.player.x - 140), GROUND_Y - 120);
        body.setVelocity(0, 0);
        this.applyStabilityDelta(-8);
        gameAudio.playSfx("wave_hit");
      }
      if (actionPressed) {
        this.activateNearestTool();
      }
      if (this.hurtTimer > 0) {
        this.playPlayerAnim("physicist_hurt");
      } else if (this.castTimer > 0) {
        this.playPlayerAnim("physicist_cast");
      } else if (this.airborneFrames >= 4) {
        this.playPlayerAnim("physicist_jump");
      } else if (Math.abs(body.velocity.x) > 20) {
        this.playPlayerAnim("physicist_run");
        const meta = this.animMeta["physicist_run"];
        if (meta) {
          const rate = import_phaser2.default.Math.Clamp(
            Math.abs(body.velocity.x) * meta.cycleSeconds / (meta.strideHeights * 96),
            0.7,
            1.8
          );
          this.player.anims.timeScale = rate;
        }
      } else {
        this.playPlayerAnim("physicist_idle");
      }
    }
    activateNearestTool() {
      if (this.theoryMode === "lqg") {
        let best = null;
        let bestDist = LINK_RANGE;
        for (const n of this.spinNodes) {
          if (n.linked && n.scrambledTimer <= 0) continue;
          const d = import_phaser2.default.Math.Distance.Between(this.player.x, this.player.y - 44, n.def.x, n.def.y);
          if (d < bestDist) {
            bestDist = d;
            best = n;
          }
        }
        if (best) {
          this.tryInteractWithNode(best, false);
        } else {
          this.hud.showBanner("Move closer to an unlinked cyan Spin Node to connect it!", false, 1500);
        }
      } else {
        let bestRift = null;
        let bestDist = RIFT_RANGE;
        for (const r of this.stringRifts) {
          if (r.stabilized) continue;
          const d = import_phaser2.default.Math.Distance.Between(this.player.x, this.player.y - 44, r.def.x, r.def.y);
          if (d < bestDist) {
            bestDist = d;
            bestRift = r;
          }
        }
        if (bestRift) {
          this.tryInteractWithRift(bestRift, false);
        } else {
          this.hud.showBanner("Approach an amber Infinity Rift to tune its 1D String!", false, 1500);
        }
      }
    }
    tryInteractWithNode(node, fromClick) {
      const dist = import_phaser2.default.Math.Distance.Between(this.player.x, this.player.y - 44, node.def.x, node.def.y);
      if (dist > LINK_RANGE + (fromClick ? 90 : 0)) {
        this.hud.showBanner("Move closer to link this Spin Network node!", false, 1400);
        return;
      }
      if (this.theoryMode !== "lqg") {
        if (fromClick) {
          this.setTheory("lqg");
        } else {
          this.hud.showBanner("Switch to Mode 1 (LQG) to link Spin Nodes!", false, 1500);
          return;
        }
      }
      node.linked = true;
      node.scrambledTimer = 0;
      this.castTimer = 0.35;
      this.playPlayerAnim("physicist_cast", false);
      gameAudio.playSfx("node_link", { jitter: 0.08 });
      this.burstParticles(node.def.x, node.def.y, 5105919, 22);
      navigator.vibrate?.(15);
      this.score += 120;
      this.balance = import_phaser2.default.Math.Clamp(this.balance + 18, -100, 100);
      this.applyStabilityDelta(8);
      const cluster = this.spinNodes.filter((n) => n.def.clusterId === node.def.clusterId);
      const allLinked = cluster.every((n) => n.linked && n.scrambledTimer <= 0);
      if (allLinked) {
        for (const n of cluster) n.shielded = true;
        this.score += 250;
        this.applyStabilityDelta(12);
        gameAudio.playSfx("surge_clear", { volume: 0.65 });
        this.hud.showBanner("SPIN-FOAM SHIELD ACTIVE! Cluster protected from Probability Waves!", false, 2300);
        for (const n of cluster) {
          this.burstParticles(n.def.x, n.def.y, 5177272, 24);
        }
      }
      if (this.tutorialStep === 1) {
        this.tutorialStep = 2;
      }
      this.checkSingularityVictory();
      this.syncHud();
    }
    tryInteractWithRift(rift, fromClick) {
      const dist = import_phaser2.default.Math.Distance.Between(this.player.x, this.player.y - 44, rift.def.x, rift.def.y);
      if (dist > RIFT_RANGE + (fromClick ? 90 : 0)) {
        this.hud.showBanner("Move closer to tune this 1D Vibrating String!", false, 1400);
        return;
      }
      if (this.theoryMode !== "string") {
        if (fromClick) {
          this.setTheory("string");
        } else {
          this.hud.showBanner("Switch to Mode 2 (String Theory) to tune Infinity Rifts!", false, 1500);
          return;
        }
      }
      if (rift.def.targetHarmonic > this.maxHarmonicUnlocked) {
        this.hud.showBanner(
          `Collect more Golden Equations to unlock ${rift.def.targetHarmonic}x String Harmonics!`,
          true,
          2400
        );
        gameAudio.playSfx("wave_hit", { volume: 0.45 });
        return;
      }
      this.castTimer = 0.35;
      this.playPlayerAnim("physicist_cast", false);
      rift.currentHarmonic = Math.min(rift.def.targetHarmonic, rift.currentHarmonic + 1);
      const pitchRate = 0.85 + rift.currentHarmonic * 0.2;
      gameAudio.playSfx("string_tune", { rate: pitchRate });
      this.burstParticles(rift.def.x, rift.def.y, 16760397, 22);
      navigator.vibrate?.(15);
      if (rift.currentHarmonic >= rift.def.targetHarmonic) {
        rift.stabilized = true;
        rift.labelText.setText(`${rift.def.label} \xB7 HARMONIZED \u2713`);
        rift.labelText.setColor("#4effb8");
        this.score += 300;
        this.balance = import_phaser2.default.Math.Clamp(this.balance - 24, -100, 100);
        this.applyStabilityDelta(15);
        gameAudio.playSfx("surge_clear", { volume: 0.7 });
        this.burstParticles(rift.def.x, rift.def.y, 5177272, 30);
        this.hud.showBanner("INFINITY SMOOTHED! 1D String Harmonic Resonance Achieved!", false, 2200);
        if (this.tutorialStep === 2) {
          this.tutorialStep = 3;
        }
        this.checkSingularityVictory();
      } else {
        rift.labelText.setText(`${rift.def.label} \xB7 ${rift.currentHarmonic}x / ${rift.def.targetHarmonic}x (Tune Again)`);
        this.score += 60;
        this.balance = import_phaser2.default.Math.Clamp(this.balance - 10, -100, 100);
      }
      this.syncHud();
    }
    updateEquations(dt) {
      for (const eq of this.equations) {
        if (eq.collected) continue;
        eq.phase += dt * 2.6;
        eq.sprite.y = eq.baseY + Math.sin(eq.phase) * 7;
        eq.label.y = eq.sprite.y - 34;
        const d = import_phaser2.default.Math.Distance.Between(this.player.x, this.player.y - 44, eq.sprite.x, eq.sprite.y);
        if (d < 52) {
          eq.collected = true;
          eq.sprite.setVisible(false);
          eq.label.setVisible(false);
          this.equationsCollected += 1;
          this.score += 200;
          this.applyStabilityDelta(10);
          this.unlockedWorkflows.push(eq.def.workflowName);
          if (this.equationsCollected >= 2) this.maxHarmonicUnlocked = Math.max(this.maxHarmonicUnlocked, 2);
          if (this.equationsCollected >= 4) this.maxHarmonicUnlocked = Math.max(this.maxHarmonicUnlocked, 3);
          gameAudio.playSfx("equation");
          this.burstParticles(eq.sprite.x, eq.sprite.y, 16760397, 28);
          navigator.vibrate?.(20);
          this.hud.showBanner(`EQUATION: ${eq.def.formula} \xB7 ${eq.def.unlockTitle}!`, false, 3e3);
          if (this.equationsCollected === 3) {
            this.triggerConcept("real_world_experiments", true);
          }
          this.syncHud();
        }
      }
    }
    updateWisps(dt) {
      for (const w of this.wisps) {
        w.sprite.x += w.dir * w.speed * dt;
        w.sprite.y = w.originY + Math.sin(this.elapsed * 3 + w.originX * 0.01) * 16;
        if (w.sprite.x < w.originX - w.patrolWidth / 2) {
          w.dir = 1;
          w.sprite.setFlipX(true);
        } else if (w.sprite.x > w.originX + w.patrolWidth / 2) {
          w.dir = -1;
          w.sprite.setFlipX(false);
        }
        w.surgeCooldown -= dt;
        if (w.surgeCooldown <= 0 && !w.surging) {
          w.surging = true;
          w.surgeCooldown = 3.5 + Math.random() * 2;
          if (this.anims.exists("wisp_surge")) {
            w.sprite.play("wisp_surge");
            w.sprite.once("animationcomplete", () => {
              w.surging = false;
              if (this.anims.exists("wisp_hover")) w.sprite.play("wisp_hover");
            });
          } else {
            w.surging = false;
          }
        }
        if (this.invulnTimer <= 0) {
          const d = import_phaser2.default.Math.Distance.Between(this.player.x, this.player.y - 44, w.sprite.x, w.sprite.y);
          if (d < 44) {
            this.hitPlayerByQuantumHazard(w.sprite.x, "Quantum Anomaly bump! Stability -10%");
          }
        }
      }
    }
    updateProbabilityWaves(dt) {
      if (this.player.x > 950) {
        this.waveSpawnTimer -= dt;
        if (this.waveSpawnTimer <= 0) {
          this.waveSpawnTimer = 7.5 - this.zoneIndex * 0.8;
          const spawnX = Math.min(WORLD_WIDTH - 80, this.player.x + 640);
          this.probWaves.push({
            x: spawnX,
            y: GROUND_Y - 56,
            width: 44,
            height: 112,
            speed: 235 + this.zoneIndex * 24,
            phase: 0,
            active: true,
            hitPlayerCooldown: 0
          });
          this.hud.showBanner("\u26A0 QUANTUM TIDE PROBABILITY WAVE INCOMING \u2014 JUMP!", true, 2e3);
          this.triggerConcept("probability_waves", true);
        }
      }
      for (const wave of this.probWaves) {
        if (!wave.active) continue;
        wave.x -= wave.speed * dt;
        wave.phase += dt * 8;
        if (wave.hitPlayerCooldown > 0) wave.hitPlayerCooldown -= dt;
        if (wave.x < this.player.x - 750 || wave.x < -80) {
          wave.active = false;
          continue;
        }
        for (const n of this.spinNodes) {
          if (n.linked && !n.shielded && n.scrambledTimer <= 0) {
            if (Math.abs(wave.x - n.def.x) < 28 && Math.abs(wave.y - n.def.y) < 95) {
              n.linked = false;
              n.scrambledTimer = 3.5;
              this.burstParticles(n.def.x, n.def.y, 16017112, 18);
              this.hud.showBanner("Probability Wave scrambled an unshielded Spin Node!", true, 1900);
            }
          }
        }
        if (wave.hitPlayerCooldown <= 0 && this.invulnTimer <= 0) {
          const dx = Math.abs(this.player.x - wave.x);
          const playerBottom = this.player.y;
          const waveTop = wave.y - wave.height / 2 + 12;
          if (dx < 28 && playerBottom > waveTop) {
            wave.hitPlayerCooldown = 1;
            this.hitPlayerByQuantumHazard(wave.x, "Hit by Probability Wave! Jump over rolling tides!");
          }
        }
      }
      for (const n of this.spinNodes) {
        if (n.scrambledTimer > 0) {
          n.scrambledTimer = Math.max(0, n.scrambledTimer - dt);
        }
      }
      this.probWaves = this.probWaves.filter((w) => w.active);
    }
    hitPlayerByQuantumHazard(hazardX, msg) {
      this.hurtTimer = 0.42;
      this.invulnTimer = 1.25;
      this.playPlayerAnim("physicist_hurt", false);
      gameAudio.playSfx("wave_hit");
      this.burstParticles(this.player.x, this.player.y - 44, 16017112, 20);
      navigator.vibrate?.(35);
      const body = this.player.body;
      const knockDir = this.player.x < hazardX ? -1 : 1;
      body.setVelocity(knockDir * 210, -240);
      this.player.setTint(16737996).setTintMode(import_phaser2.default.TintModes.FILL);
      this.time.delayedCall(140, () => {
        if (this.player && this.player.active) {
          this.player.clearTint().setTintMode(import_phaser2.default.TintModes.MULTIPLY);
        }
      });
      this.applyStabilityDelta(-11);
      this.balance = import_phaser2.default.Math.Clamp(this.balance + 14, -100, 100);
      this.hud.showBanner(msg, true, 1800);
      this.syncHud();
    }
    updateZoneAndScale() {
      let newZone = 0;
      for (const z of ZONES) {
        if (this.player.x >= z.startX) {
          newZone = z.index;
        }
      }
      if (newZone !== this.zoneIndex) {
        this.zoneIndex = newZone;
        const info = ZONES[newZone];
        this.hud.showBanner(`${info.name} \xB7 SCALE ${info.scaleLabel}`, false, 2600);
        if (newZone === 3) {
          this.triggerConcept("planck_length", true);
        }
      }
    }
    updateBalanceAndStability(dt) {
      const drift = (0.8 + this.zoneIndex * 0.9) * dt;
      const unstabilizedRifts = this.stringRifts.filter((r) => !r.stabilized).length;
      if (unstabilizedRifts > 0) {
        this.balance = import_phaser2.default.Math.Clamp(this.balance + drift * (this.zoneIndex >= 2 ? 1.15 : 0.4), -100, 100);
      }
      if (Math.abs(this.balance) > 62) {
        this.applyStabilityDelta(-2.6 * dt);
      } else if (Math.abs(this.balance) <= 24) {
        this.applyStabilityDelta(0.8 * dt);
      }
      if (this.stability <= 0 && this.screenMode === "playing") {
        this.finishRun(false);
      }
    }
    applyStabilityDelta(delta) {
      this.stability = import_phaser2.default.Math.Clamp(this.stability + delta, 0, 100);
    }
    checkSingularityVictory() {
      const coreNodes = this.spinNodes.filter((n) => n.def.clusterId === "cluster_core");
      const coreRift = this.stringRifts.find((r) => r.def.id === "r_core");
      const allCoreNodesLinked = coreNodes.every((n) => n.linked);
      const coreStringTuned = Boolean(coreRift?.stabilized);
      if (allCoreNodesLinked && coreStringTuned && !this.singularityTamed) {
        this.singularityTamed = true;
        this.score += 1e3 + Math.round(this.stability * 5);
        this.balance = 0;
        gameAudio.playSfx("surge_clear", { volume: 0.95 });
        this.burstParticles(SINGULARITY_CORE_POS.x, SINGULARITY_CORE_POS.y, 5177272, 50);
        this.burstParticles(SINGULARITY_CORE_POS.x, SINGULARITY_CORE_POS.y, 16760397, 40);
        this.time.delayedCall(650, () => {
          if (this.screenMode === "playing") {
            this.finishRun(true);
          }
        });
      }
    }
    finishRun(victory) {
      this.screenMode = victory ? "victory" : "gameover";
      recordRunResult(this.score, this.stability, victory);
      this.syncHud();
      this.hud.showEndReport({
        victory,
        score: this.score,
        stability: this.stability,
        equationsCollected: this.equationsCollected,
        totalEquations: EQUATIONS.length,
        workflows: [...new Set(this.unlockedWorkflows)]
      });
    }
    drawLinksAndRifts() {
      const gfx = this.linkGfx;
      gfx.clear();
      const clusters = /* @__PURE__ */ new Map();
      for (const n of this.spinNodes) {
        n.pulsePhase += 0.05;
        const list = clusters.get(n.def.clusterId) ?? [];
        list.push(n);
        clusters.set(n.def.clusterId, list);
        if (n.scrambledTimer > 0) {
          n.sprite.setTint(16017112);
        } else if (n.shielded) {
          n.sprite.setTint(7339974);
        } else if (n.linked) {
          n.sprite.setTint(5105919);
        } else {
          n.sprite.clearTint();
        }
        const scalePulse = 1 + Math.sin(n.pulsePhase) * 0.05;
        n.sprite.setDisplaySize(54 * scalePulse, 54 * scalePulse);
      }
      for (const [, nodes] of clusters) {
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i];
            const b = nodes[j];
            if (a.linked && b.linked) {
              const color = a.shielded && b.shielded ? 5177272 : 5105919;
              gfx.lineStyle(5, color, 0.35);
              gfx.lineBetween(a.def.x, a.def.y, b.def.x, b.def.y);
              gfx.lineStyle(2, 16777215, 0.9);
              gfx.lineBetween(a.def.x, a.def.y, b.def.x, b.def.y);
            } else {
              gfx.lineStyle(1.5, 5105919, 0.22);
              gfx.lineBetween(a.def.x, a.def.y, b.def.x, b.def.y);
            }
          }
        }
      }
      for (const r of this.stringRifts) {
        r.phase += 0.1;
        const x0 = r.def.x - 58;
        const x1 = r.def.x + 58;
        const yMid = r.def.y;
        const color = r.stabilized ? 5177272 : r.currentHarmonic > 0 ? 16760397 : 16017112;
        gfx.fillStyle(color, 0.9);
        gfx.fillCircle(x0, yMid, 5);
        gfx.fillCircle(x1, yMid, 5);
        gfx.lineStyle(4, color, 0.35);
        this.strokeVibratingString(gfx, x0, x1, yMid, r);
        gfx.lineStyle(2, 16777215, 0.92);
        this.strokeVibratingString(gfx, x0, x1, yMid, r);
      }
    }
    strokeVibratingString(gfx, x0, x1, yMid, r) {
      const segs = 28;
      const harmonic = r.currentHarmonic > 0 ? r.currentHarmonic : 1;
      gfx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const x = import_phaser2.default.Math.Linear(x0, x1, t);
        const envelope = Math.sin(Math.PI * t);
        let yOff = 0;
        if (r.currentHarmonic === 0) {
          yOff = envelope * (Math.sin(t * 18 + r.phase * 2.4) * 18 + Math.cos(t * 31 - r.phase * 3) * 9);
        } else {
          yOff = Math.sin(Math.PI * harmonic * t) * Math.sin(r.phase * 1.6) * (r.stabilized ? 15 : 22);
        }
        if (i === 0) gfx.moveTo(x, yMid + yOff);
        else gfx.lineTo(x, yMid + yOff);
      }
      gfx.strokePath();
    }
    drawProbabilityWaves() {
      const gfx = this.waveGfx;
      gfx.clear();
      for (const w of this.probWaves) {
        if (!w.active) continue;
        gfx.fillStyle(12144127, 0.24);
        gfx.fillRoundedRect(w.x - w.width / 2, w.y - w.height / 2, w.width, w.height, 14);
        gfx.lineStyle(3, 16017112, 0.9);
        gfx.beginPath();
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
          const ty = i / steps;
          const py = w.y - w.height / 2 + ty * w.height;
          const px = w.x + Math.sin(ty * Math.PI * 3 + w.phase) * 14;
          if (i === 0) gfx.moveTo(px, py);
          else gfx.lineTo(px, py);
        }
        gfx.strokePath();
      }
    }
    burstParticles(x, y, tint, count) {
      if (!this.emitter) return;
      this.emitter.setParticleTint(tint);
      this.emitter.explode(count, x, y);
    }
    getSnapshot() {
      const body = this.player?.body;
      const zone = ZONES[this.zoneIndex] ?? ZONES[0];
      return {
        screen: this.screenMode,
        score: Math.round(this.score),
        lives: this.lives,
        stability: Math.round(this.stability),
        balance: Math.round(this.balance),
        theoryMode: this.theoryMode,
        equationsCollected: this.equationsCollected,
        totalEquations: EQUATIONS.length,
        maxHarmonicUnlocked: this.maxHarmonicUnlocked,
        zoneIndex: this.zoneIndex,
        scaleLabel: zone.scaleLabel,
        tutorialStep: this.tutorialStep,
        singularityTamed: this.singularityTamed,
        player: {
          x: Math.round(this.player?.x ?? 0),
          y: Math.round(this.player?.y ?? 0),
          vx: Math.round(body?.velocity.x ?? 0),
          vy: Math.round(body?.velocity.y ?? 0),
          onGround: Boolean(body?.blocked.down || body?.touching.down)
        }
      };
    }
    syncHud() {
      const snap = this.getSnapshot();
      this.hud.syncState(snap);
      if (window.game) {
        window.game.state = snap;
      }
    }
    registerWindowHandle() {
      window.game = {
        state: this.getSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
          this.syncHud();
        },
        pause: () => {
          this.pausedByModal = true;
        },
        resume: () => {
          this.pausedByModal = false;
        },
        startGame: () => this.startGame(),
        setTheory: (mode) => this.setTheory(mode)
      };
    }
  };

  // src/main.ts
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
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser3.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser3.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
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
  function bootstrap() {
    const hud = new HudController();
    const config = {
      type: import_phaser3.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#070b1e",
      scale: {
        mode: import_phaser3.default.Scale.RESIZE,
        autoCenter: import_phaser3.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      physics: {
        default: "arcade",
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false
        }
      },
      callbacks: {
        postBoot: (game) => {
          enableTileSpriteHardwareRepeat(game);
          game.registry.set("hud", hud);
          game.canvas?.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }
      },
      scene: [BootScene, GameScene]
    };
    new import_phaser3.default.Game(config);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXZ6SHl0aS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0Jvb3RTY2VuZS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvc3RvcmFnZS50cyIsICIuLi9zcmMvc2NlbmVzL0dhbWVTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9lZHVjYXRpb24udHMiLCAiLi4vc3JjL2RhdGEvbGV2ZWxzLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3VpL2h1ZC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQm9vdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQm9vdFNjZW5lJztcbmltcG9ydCB7IEdhbWVTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0dhbWVTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9odWQnO1xuXG4vLyBQcmV2ZW50IDEtMnB4IFRpbGVTcHJpdGUgbWlwbWFwIHNlYW1zIGluIFBoYXNlciA0IFdlYkdMMSB3aGVuIExJTkVBUl9NSVBNQVBfTElORUFSIGlzIGFjdGl2ZVxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuZnVuY3Rpb24gYm9vdHN0cmFwKCk6IHZvaWQge1xuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcigpO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcwYjFlJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHBoeXNpY3M6IHtcbiAgICAgIGRlZmF1bHQ6ICdhcmNhZGUnLFxuICAgICAgYXJjYWRlOiB7XG4gICAgICAgIGdyYXZpdHk6IHsgeDogMCwgeTogMCB9LFxuICAgICAgICBkZWJ1ZzogZmFsc2UsXG4gICAgICB9LFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGdhbWUpID0+IHtcbiAgICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWUpO1xuICAgICAgICBnYW1lLnJlZ2lzdHJ5LnNldCgnaHVkJywgaHVkKTtcbiAgICAgICAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0sXG4gICAgc2NlbmU6IFtCb290U2NlbmUsIEdhbWVTY2VuZV0sXG4gIH07XG5cbiAgbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG59XG5cbmlmIChkb2N1bWVudC5yZWFkeVN0YXRlID09PSAnbG9hZGluZycpIHtcbiAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsIGJvb3RzdHJhcCwgeyBvbmNlOiB0cnVlIH0pO1xufSBlbHNlIHtcbiAgYm9vdHN0cmFwKCk7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBpbml0U3RvcmFnZSB9IGZyb20gJy4uL3N5c3RlbXMvc3RvcmFnZSc7XG5cbmV4cG9ydCBjb25zdCBBTklNX05BTUVTID0gW1xuICAncGh5c2ljaXN0X2lkbGUnLFxuICAncGh5c2ljaXN0X3J1bicsXG4gICdwaHlzaWNpc3RfanVtcCcsXG4gICdwaHlzaWNpc3RfY2FzdCcsXG4gICdwaHlzaWNpc3RfaHVydCcsXG4gICd3aXNwX2hvdmVyJyxcbiAgJ3dpc3Bfc3VyZ2UnLFxuXSBhcyBjb25zdDtcblxuZXhwb3J0IGNsYXNzIEJvb3RTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQm9vdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIC8vIExvYWQgYmFja2dyb3VuZHNcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX3NwYWNldGltZScsICdhc3NldHMvYmFja2dyb3VuZHMvYmdfc3BhY2V0aW1lLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfcXVhbnR1bV9mb2FtJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9iZ19xdWFudHVtX2ZvYW0ucG5nJyk7XG5cbiAgICAvLyBMb2FkIHN0YXRpYyBzcHJpdGVzICYgZmFsbGJhY2tzXG4gICAgdGhpcy5sb2FkLmltYWdlKCdwaHlzaWNpc3RfZmFsbGJhY2snLCAnYXNzZXRzL3BoeXNpY2lzdF9pZGxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2lzcF9mYWxsYmFjaycsICdhc3NldHMvd2lzcF9pZGxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3Bpbl9ub2RlJywgJ2Fzc2V0cy9zcHJpdGVzL3NwaW5fbm9kZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2VxdWF0aW9uX29yYicsICdhc3NldHMvc3ByaXRlcy9lcXVhdGlvbl9vcmIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzaW5ndWxhcml0eV9jb3JlJywgJ2Fzc2V0cy9zcHJpdGVzL3Npbmd1bGFyaXR5X2NvcmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwbGF0Zm9ybV90aWxlJywgJ2Fzc2V0cy9zcHJpdGVzL3BsYXRmb3JtX3RpbGUucG5nJyk7XG5cbiAgICAvLyBMb2FkIGFuaW1hdGVkIGNoYXJhY3RlciBwYWNrcyBnZW5lcmF0ZWQgYnkgYWRkX2FuaW1hdGlvbiBzdWJhZ2VudHNcbiAgICBmb3IgKGNvbnN0IGFuaW0gb2YgQU5JTV9OQU1FUykge1xuICAgICAgdGhpcy5sb2FkLnBhY2soYCR7YW5pbX1fcGFja2AsIGBhc3NldHMvJHthbmltfS9wYWNrLmpzb25gKTtcbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgYSBjcmlzcCBzb2Z0IGdsb3cgcGFydGljbGUgdGV4dHVyZSBwcm9ncmFtbWF0aWNhbGx5IGlmIG5vdCBwcmVzZW50XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc3BhcmtfZG90JykpIHtcbiAgICAgIGNvbnN0IGNhbnZhcyA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdzcGFya19kb3QnLCAzMiwgMzIpO1xuICAgICAgaWYgKGNhbnZhcykge1xuICAgICAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgpO1xuICAgICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDE2LCAxNiwgMSwgMTYsIDE2LCAxNik7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwyNTUsMjU1LDEpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNCwgJ3JnYmEoMjU1LDI1NSwyNTUsMC43NSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LDI1NSwyNTUsMCknKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCAzMiwgMzIpO1xuICAgICAgICBjYW52YXMucmVmcmVzaCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdm9pZCBnYW1lQXVkaW8ucHJlbG9hZCgpO1xuICAgIHZvaWQgaW5pdFN0b3JhZ2UoKTtcbiAgICB0aGlzLnNjZW5lLnN0YXJ0KCdHYW1lU2NlbmUnKTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnanVtcCdcbiAgfCAnc3dpdGNoJ1xuICB8ICdub2RlX2xpbmsnXG4gIHwgJ3N0cmluZ190dW5lJ1xuICB8ICdlcXVhdGlvbidcbiAgfCAnd2F2ZV9oaXQnXG4gIHwgJ3N1cmdlX2NsZWFyJ1xuICB8ICd1aV9jbGljayc7XG5cbmNvbnN0IEFVRElPX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtX3F1YW50dW06ICdhc3NldHMvYXVkaW8vYmdtX3F1YW50dW0ubXAzJyxcbiAganVtcDogJ2Fzc2V0cy9hdWRpby9zZnhfanVtcC53YXYnLFxuICBzd2l0Y2g6ICdhc3NldHMvYXVkaW8vc2Z4X3N3aXRjaC53YXYnLFxuICBub2RlX2xpbms6ICdhc3NldHMvYXVkaW8vc2Z4X25vZGVfbGluay53YXYnLFxuICBzdHJpbmdfdHVuZTogJ2Fzc2V0cy9hdWRpby9zZnhfc3RyaW5nX3R1bmUud2F2JyxcbiAgZXF1YXRpb246ICdhc3NldHMvYXVkaW8vc2Z4X2VxdWF0aW9uLndhdicsXG4gIHdhdmVfaGl0OiAnYXNzZXRzL2F1ZGlvL3NmeF93YXZlX2hpdC53YXYnLFxuICBzdXJnZV9jbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfc3VyZ2VfY2xlYXIud2F2JyxcbiAgdWlfY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtV2FudGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdxZ2NfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRQcm9taXNlKSByZXR1cm4gdGhpcy5sb2FkUHJvbWlzZTtcbiAgICB0aGlzLmxvYWRQcm9taXNlID0gdGhpcy5tZ3JcbiAgICAgIC5sb2FkKEFVRElPX1RSQUNLUylcbiAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgdGhpcy5pc0xvYWRlZCA9IHRydWU7XG4gICAgICAgIGlmICh0aGlzLmJnbVdhbnRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ21fcXVhbnR1bScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0pXG4gICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAvLyBJZ25vcmUgZGVjb2RlIGVycm9ycyBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICAgIH0pO1xuICAgIHJldHVybiB0aGlzLmxvYWRQcm9taXNlO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICAgIHRoaXMuYmdtV2FudGVkID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLmlzTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtX3F1YW50dW0nLCB7IGxvb3A6IHRydWUsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfSBlbHNlIGlmICghdGhpcy5sb2FkUHJvbWlzZSkge1xuICAgICAgICB2b2lkIHRoaXMucHJlbG9hZCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1ZGlvIHVubG9jayBpc3N1ZXNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc0xvYWRlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNhZmUgbm8tb3BcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0cnkge1xuICAgICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVBdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0SWQsIFNhdmVEYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICdxZ2NfbGlmZXRpbWVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RTdGFiaWxpdHk6IDAsXG4gIGRpc2NvdmVyZWRDb25jZXB0czogWydzbW9vdGhfdnNfcXVhbnR1bSddLFxuICBjb21wbGV0ZWRSdW5zOiAwLFxufTtcblxubGV0IGNhY2hlZFNhdmU6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUsIGRpc2NvdmVyZWRDb25jZXB0czogWy4uLkRFRkFVTFRfU0FWRS5kaXNjb3ZlcmVkQ29uY2VwdHNdIH07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBpbml0U3RvcmFnZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU1RPUkFHRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IGRpc2NvdmVyZWQgPSBBcnJheS5pc0FycmF5KHJhdz8uZGlzY292ZXJlZENvbmNlcHRzKVxuICAgID8gKHJhdy5kaXNjb3ZlcmVkQ29uY2VwdHMuZmlsdGVyKChjKTogYyBpcyBDb25jZXB0SWQgPT4gdHlwZW9mIGMgPT09ICdzdHJpbmcnKSBhcyBDb25jZXB0SWRbXSlcbiAgICA6IFsuLi5ERUZBVUxUX1NBVkUuZGlzY292ZXJlZENvbmNlcHRzXTtcblxuICBjYWNoZWRTYXZlID0ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICBiZXN0U3RhYmlsaXR5OiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0U3RhYmlsaXR5KSA/IE51bWJlcihyYXcuYmVzdFN0YWJpbGl0eSkgOiAwLFxuICAgIGRpc2NvdmVyZWRDb25jZXB0czogZGlzY292ZXJlZC5sZW5ndGggPiAwID8gZGlzY292ZXJlZCA6IFsnc21vb3RoX3ZzX3F1YW50dW0nXSxcbiAgICBjb21wbGV0ZWRSdW5zOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5jb21wbGV0ZWRSdW5zKSA/IE51bWJlcihyYXcuY29tcGxldGVkUnVucykgOiAwLFxuICB9O1xuICByZXR1cm4gY2FjaGVkU2F2ZTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNhdmVEYXRhKCk6IFNhdmVEYXRhIHtcbiAgcmV0dXJuIGNhY2hlZFNhdmU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBtYXJrQ29uY2VwdERpc2NvdmVyZWQoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICBpZiAoIWNhY2hlZFNhdmUuZGlzY292ZXJlZENvbmNlcHRzLmluY2x1ZGVzKGlkKSkge1xuICAgIGNhY2hlZFNhdmUuZGlzY292ZXJlZENvbmNlcHRzLnB1c2goaWQpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNUT1JBR0VfS0VZLCBjYWNoZWRTYXZlKTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVjb3JkUnVuUmVzdWx0KHNjb3JlOiBudW1iZXIsIHN0YWJpbGl0eTogbnVtYmVyLCB2aWN0b3J5OiBib29sZWFuKTogdm9pZCB7XG4gIGNhY2hlZFNhdmUuaGlnaFNjb3JlID0gTWF0aC5tYXgoY2FjaGVkU2F2ZS5oaWdoU2NvcmUsIE1hdGgucm91bmQoc2NvcmUpKTtcbiAgY2FjaGVkU2F2ZS5iZXN0U3RhYmlsaXR5ID0gTWF0aC5tYXgoY2FjaGVkU2F2ZS5iZXN0U3RhYmlsaXR5LCBNYXRoLnJvdW5kKHN0YWJpbGl0eSkpO1xuICBpZiAodmljdG9yeSkge1xuICAgIGNhY2hlZFNhdmUuY29tcGxldGVkUnVucyArPSAxO1xuICB9XG4gIHZvaWQgc2F2ZVN0YXRlKFNUT1JBR0VfS0VZLCBjYWNoZWRTYXZlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGF0dGFjaEF1dG9TYXZlKCk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU1RPUkFHRV9LRVldOiBjYWNoZWRTYXZlIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFpPTkVTIH0gZnJvbSAnLi4vZGF0YS9lZHVjYXRpb24nO1xuaW1wb3J0IHtcbiAgRVFVQVRJT05TLFxuICBHUk9VTkRfWSxcbiAgUExBVEZPUk1TLFxuICBTSU5HVUxBUklUWV9DT1JFX1BPUyxcbiAgU1BJTl9OT0RFUyxcbiAgU1RSSU5HX1JJRlRTLFxuICBXSVNQUyxcbiAgV09STERfSEVJR0hULFxuICBXT1JMRF9XSURUSCxcbn0gZnJvbSAnLi4vZGF0YS9sZXZlbHMnO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBhdHRhY2hBdXRvU2F2ZSwgbWFya0NvbmNlcHREaXNjb3ZlcmVkLCByZWNvcmRSdW5SZXN1bHQgfSBmcm9tICcuLi9zeXN0ZW1zL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUge1xuICBDb25jZXB0SWQsXG4gIEVxdWF0aW9uRGVmLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgU2NyZWVuTW9kZSxcbiAgU3Bpbk5vZGVEZWYsXG4gIFN0cmluZ1JpZnREZWYsXG4gIFRoZW9yeU1vZGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGdhbWVCdXMsIHR5cGUgSHVkQ29udHJvbGxlciB9IGZyb20gJy4uL3VpL2h1ZCc7XG5cbmludGVyZmFjZSBBbmltTWV0YSB7XG4gIG9yaWdpbjogW251bWJlciwgbnVtYmVyXTtcbiAgY3ljbGVTZWNvbmRzOiBudW1iZXI7XG4gIHN0cmlkZUhlaWdodHM6IG51bWJlcjtcbiAgZHVyYXRpb25TZWNvbmRzOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTcGluTm9kZVJ1bnRpbWUge1xuICBkZWY6IFNwaW5Ob2RlRGVmO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbGlua2VkOiBib29sZWFuO1xuICBzaGllbGRlZDogYm9vbGVhbjtcbiAgc2NyYW1ibGVkVGltZXI6IG51bWJlcjtcbiAgcHVsc2VQaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3RyaW5nUmlmdFJ1bnRpbWUge1xuICBkZWY6IFN0cmluZ1JpZnREZWY7XG4gIGN1cnJlbnRIYXJtb25pYzogbnVtYmVyOyAvLyAwID0gdW50dW5lZCBjaGFvcywgMS4uMyA9IGhhcm1vbmljIG92ZXJ0b25lXG4gIHN0YWJpbGl6ZWQ6IGJvb2xlYW47XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICBsYWJlbFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRXF1YXRpb25SdW50aW1lIHtcbiAgZGVmOiBFcXVhdGlvbkRlZjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgY29sbGVjdGVkOiBib29sZWFuO1xuICBiYXNlWTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgV2lzcFJ1bnRpbWUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIG9yaWdpblg6IG51bWJlcjtcbiAgb3JpZ2luWTogbnVtYmVyO1xuICBwYXRyb2xXaWR0aDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBkaXI6IG51bWJlcjtcbiAgc3VyZ2VDb29sZG93bjogbnVtYmVyO1xuICBzdXJnaW5nOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgUHJvYmFiaWxpdHlXYXZlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBhY3RpdmU6IGJvb2xlYW47XG4gIGhpdFBsYXllckNvb2xkb3duOiBudW1iZXI7XG59XG5cbmNvbnN0IFBMQVlFUl9CT0RZX1cgPSAyMjtcbmNvbnN0IFBMQVlFUl9CT0RZX0ggPSA4NDtcbmNvbnN0IFBMQVlFUl9NT1ZFX1NQRUVEID0gMjc1O1xuY29uc3QgUExBWUVSX0pVTVBfVkVMID0gLTU0MDtcbmNvbnN0IExJTktfUkFOR0UgPSAxNjU7XG5jb25zdCBSSUZUX1JBTkdFID0gMTc1O1xuXG5leHBvcnQgY2xhc3MgR2FtZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBodWQhOiBIdWRDb250cm9sbGVyO1xuXG4gIC8vIEJhY2tncm91bmQgbGF5ZXJzXG4gIHByaXZhdGUgYmdTcGFjZXRpbWUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBiZ1F1YW50dW1Gb2FtITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgd29ybGRHcmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxpbmtHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd2F2ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBFbnRpdGllc1xuICBwcml2YXRlIHBsYXRmb3Jtc0dyb3VwITogUGhhc2VyLlBoeXNpY3MuQXJjYWRlLlN0YXRpY0dyb3VwO1xuICBwcml2YXRlIHBsYXllciE6IFBoYXNlci5QaHlzaWNzLkFyY2FkZS5TcHJpdGU7XG4gIHByaXZhdGUgc2luZ3VsYXJpdHlDb3JlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHNwaW5Ob2RlczogU3Bpbk5vZGVSdW50aW1lW10gPSBbXTtcbiAgcHJpdmF0ZSBzdHJpbmdSaWZ0czogU3RyaW5nUmlmdFJ1bnRpbWVbXSA9IFtdO1xuICBwcml2YXRlIGVxdWF0aW9uczogRXF1YXRpb25SdW50aW1lW10gPSBbXTtcbiAgcHJpdmF0ZSB3aXNwczogV2lzcFJ1bnRpbWVbXSA9IFtdO1xuICBwcml2YXRlIHByb2JXYXZlczogUHJvYmFiaWxpdHlXYXZlW10gPSBbXTtcbiAgcHJpdmF0ZSBlbWl0dGVyITogUGhhc2VyLkdhbWVPYmplY3RzLlBhcnRpY2xlcy5QYXJ0aWNsZUVtaXR0ZXI7XG5cbiAgLy8gQW5pbWF0aW9uIG1ldGFkYXRhIGNhY2hlXG4gIHByaXZhdGUgYW5pbU1ldGE6IFJlY29yZDxzdHJpbmcsIEFuaW1NZXRhPiA9IHt9O1xuXG4gIC8vIElucHV0XG4gIHByaXZhdGUgY3Vyc29ycyE6IFBoYXNlci5UeXBlcy5JbnB1dC5LZXlib2FyZC5DdXJzb3JLZXlzO1xuICBwcml2YXRlIGtleUEhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUQhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVchOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVNwYWNlITogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlFITogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXkxITogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXkyITogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcblxuICAvLyBHYW1lcGxheSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbk1vZGU6IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZEJ5TW9kYWwgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aGVvcnlNb2RlOiBUaGVvcnlNb2RlID0gJ2xxZyc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBzdGFiaWxpdHkgPSAxMDA7XG4gIHByaXZhdGUgYmFsYW5jZSA9IDA7IC8vIC0xMDAgU21vb3RoIFJlbGF0aXZpdHkgLi4gKzEwMCBRdWFudHVtIEZvYW1cbiAgcHJpdmF0ZSBlcXVhdGlvbnNDb2xsZWN0ZWQgPSAwO1xuICBwcml2YXRlIG1heEhhcm1vbmljVW5sb2NrZWQgPSAxO1xuICBwcml2YXRlIHVubG9ja2VkV29ya2Zsb3dzOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHpvbmVJbmRleCA9IDA7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDsgLy8gMC4uMywgLTEgd2hlbiBmaW5pc2hlZFxuICBwcml2YXRlIHR1dG9yaWFsTW92ZWREaXN0ID0gMDtcbiAgcHJpdmF0ZSBzaW5ndWxhcml0eVRhbWVkID0gZmFsc2U7XG5cbiAgLy8gVGltZXJzICYgc3RhdGUgZmxhZ3NcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSB3YXZlU3Bhd25UaW1lciA9IDUuNTtcbiAgcHJpdmF0ZSBjYXN0VGltZXIgPSAwO1xuICBwcml2YXRlIGh1cnRUaW1lciA9IDA7XG4gIHByaXZhdGUgaW52dWxuVGltZXIgPSAwO1xuICBwcml2YXRlIGFpcmJvcm5lRnJhbWVzID0gMDtcbiAgcHJpdmF0ZSBjdXJyZW50UGxheWVyQW5pbSA9ICcnO1xuICBwcml2YXRlIHNob3duQ29uY2VwdHMgPSBuZXcgU2V0PENvbmNlcHRJZD4oKTtcbiAgcHJpdmF0ZSBodWRTeW5jVGltZXIgPSAwO1xuICBwcml2YXRlIHByZXZHYW1lcGFkSnVtcCA9IGZhbHNlO1xuICBwcml2YXRlIHByZXZHYW1lcGFkQWN0aW9uID0gZmFsc2U7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRTd2l0Y2ggPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bnN1YkF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIC8vIEJvdW5kIGV2ZW50IGJ1cyBoYW5kbGVycyBmb3IgY2xlYW4gc2h1dGRvd25cbiAgcHJpdmF0ZSBvblVpU3RhcnQgPSAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpO1xuICBwcml2YXRlIG9uVWlSZXN0YXJ0ID0gKCkgPT4gdGhpcy5yZXN0YXJ0UnVuKCk7XG4gIHByaXZhdGUgb25VaVNldFRoZW9yeSA9IChtb2RlOiBUaGVvcnlNb2RlKSA9PiB0aGlzLnNldFRoZW9yeShtb2RlKTtcbiAgcHJpdmF0ZSBvblVpVG9nZ2xlVGhlb3J5ID0gKCkgPT4gdGhpcy5zZXRUaGVvcnkodGhpcy50aGVvcnlNb2RlID09PSAnbHFnJyA/ICdzdHJpbmcnIDogJ2xxZycpO1xuICBwcml2YXRlIG9uVWlNb2RhbFBhdXNlZCA9IChwYXVzZWQ6IGJvb2xlYW4pID0+IHtcbiAgICB0aGlzLnBhdXNlZEJ5TW9kYWwgPSBwYXVzZWQ7XG4gIH07XG4gIHByaXZhdGUgb25VaVNraXBUdXRvcmlhbCA9ICgpID0+IHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnR2FtZVNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gICAgdGhpcy5wYXVzZWRCeU1vZGFsID0gZmFsc2U7XG4gICAgdGhpcy50aGVvcnlNb2RlID0gJ2xxZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSAxMDA7XG4gICAgdGhpcy5iYWxhbmNlID0gLTEyO1xuICAgIHRoaXMuZXF1YXRpb25zQ29sbGVjdGVkID0gMDtcbiAgICB0aGlzLm1heEhhcm1vbmljVW5sb2NrZWQgPSAxO1xuICAgIHRoaXMudW5sb2NrZWRXb3JrZmxvd3MgPSBbXTtcbiAgICB0aGlzLnpvbmVJbmRleCA9IDA7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMudHV0b3JpYWxNb3ZlZERpc3QgPSAwO1xuICAgIHRoaXMuc2luZ3VsYXJpdHlUYW1lZCA9IGZhbHNlO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy53YXZlU3Bhd25UaW1lciA9IDYuMDtcbiAgICB0aGlzLmNhc3RUaW1lciA9IDA7XG4gICAgdGhpcy5odXJ0VGltZXIgPSAwO1xuICAgIHRoaXMuaW52dWxuVGltZXIgPSAwO1xuICAgIHRoaXMuYWlyYm9ybmVGcmFtZXMgPSAwO1xuICAgIHRoaXMuY3VycmVudFBsYXllckFuaW0gPSAnJztcbiAgICB0aGlzLnNob3duQ29uY2VwdHMgPSBuZXcgU2V0PENvbmNlcHRJZD4oKTtcbiAgICB0aGlzLnNwaW5Ob2RlcyA9IFtdO1xuICAgIHRoaXMuc3RyaW5nUmlmdHMgPSBbXTtcbiAgICB0aGlzLmVxdWF0aW9ucyA9IFtdO1xuICAgIHRoaXMud2lzcHMgPSBbXTtcbiAgICB0aGlzLnByb2JXYXZlcyA9IFtdO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZCA9IHRoaXMucmVnaXN0cnkuZ2V0KCdodWQnKSBhcyBIdWRDb250cm9sbGVyO1xuICAgIHRoaXMubG9hZEFuaW1NZXRhZGF0YSgpO1xuXG4gICAgLy8gV29ybGQgYm91bmRzXG4gICAgdGhpcy5waHlzaWNzLndvcmxkLnNldEJvdW5kcygwLCAwLCBXT1JMRF9XSURUSCwgV09STERfSEVJR0hUKTtcblxuICAgIC8vIDEuIFNlYW1sZXNzIHBhcmFsbGF4IGJhY2tncm91bmRzIChTbW9vdGggUmVsYXRpdml0eSAtPiBRdWFudHVtIEZvYW0gY3Jvc3NmYWRlKVxuICAgIGNvbnN0IHZ3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCB2aCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIHRoaXMuYmdTcGFjZXRpbWUgPSB0aGlzLmFkZFxuICAgICAgLnRpbGVTcHJpdGUoMCwgMCwgdncsIHZoLCAnYmdfc3BhY2V0aW1lJylcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXRTY3JvbGxGYWN0b3IoMClcbiAgICAgIC5zZXREZXB0aCgtMzApO1xuICAgIHRoaXMuYmdRdWFudHVtRm9hbSA9IHRoaXMuYWRkXG4gICAgICAudGlsZVNwcml0ZSgwLCAwLCB2dywgdmgsICdiZ19xdWFudHVtX2ZvYW0nKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldFNjcm9sbEZhY3RvcigwKVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0RGVwdGgoLTI5KTtcblxuICAgIC8vIDIuIER5bmFtaWMgYXRtb3NwaGVyaWMgZ3JpZCAvIHF1YW50dW0gZm9hbSBvdmVybGF5ICYgZ2FtZXBsYXkgbGluayBncmFwaGljc1xuICAgIHRoaXMud29ybGRHcmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgtMjApO1xuICAgIHRoaXMubGlua0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTUpO1xuICAgIHRoaXMud2F2ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjgpO1xuXG4gICAgLy8gMy4gUGFydGljbGUgZW1pdHRlciBmb3IgYnVyc3RzIG9uIGVuZXJneSBzdXJnZXMsIGVxdWF0aW9uIHBpY2t1cHMsIGFuZCB0aGVvcnkgdGVzdHNcbiAgICB0aGlzLmVtaXR0ZXIgPSB0aGlzLmFkZC5wYXJ0aWNsZXMoMCwgMCwgJ3NwYXJrX2RvdCcsIHtcbiAgICAgIGVtaXR0aW5nOiBmYWxzZSxcbiAgICAgIGxpZmVzcGFuOiB7IG1pbjogMzIwLCBtYXg6IDY4MCB9LFxuICAgICAgc3BlZWQ6IHsgbWluOiA2NSwgbWF4OiAyMTAgfSxcbiAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjc1LCBlbmQ6IDAgfSxcbiAgICAgIGFscGhhOiB7IHN0YXJ0OiAwLjk1LCBlbmQ6IDAgfSxcbiAgICAgIGJsZW5kTW9kZTogJ0FERCcsXG4gICAgfSk7XG4gICAgdGhpcy5lbWl0dGVyLnNldERlcHRoKDM1KTtcblxuICAgIC8vIDQuIFBsYXRmb3Jtc1xuICAgIHRoaXMuYnVpbGRQbGF0Zm9ybXMoKTtcblxuICAgIC8vIDUuIFNpbmd1bGFyaXR5IENvcmUgYXQgUGxhbmNrIFNjYWxlIGZpbmFsZVxuICAgIHRoaXMuc2luZ3VsYXJpdHlDb3JlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShTSU5HVUxBUklUWV9DT1JFX1BPUy54LCBTSU5HVUxBUklUWV9DT1JFX1BPUy55LCAnc2luZ3VsYXJpdHlfY29yZScpXG4gICAgICAuc2V0RGlzcGxheVNpemUoMjMwLCAyMzApXG4gICAgICAuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyA2LiBJbnRlcmFjdGl2ZSBwaHlzaWNzIGVsZW1lbnRzOiBTcGluIE5vZGVzIChMUUcpLCBTdHJpbmcgUmlmdHMgKFN0cmluZyBUaGVvcnkpLCBFcXVhdGlvbnMsIFdpc3BzXG4gICAgdGhpcy5idWlsZFNwaW5Ob2RlcygpO1xuICAgIHRoaXMuYnVpbGRTdHJpbmdSaWZ0cygpO1xuICAgIHRoaXMuYnVpbGRFcXVhdGlvbnMoKTtcbiAgICB0aGlzLmJ1aWxkV2lzcHMoKTtcblxuICAgIC8vIDcuIFBsYXllciBjaGFyYWN0ZXIgKGFuaW1hdGVkIHBoeXNpY2lzdClcbiAgICB0aGlzLmJ1aWxkUGxheWVyKCk7XG5cbiAgICAvLyA4LiBDYW1lcmFcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRCb3VuZHMoMCwgMCwgV09STERfV0lEVEgsIFdPUkxEX0hFSUdIVCk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc3RhcnRGb2xsb3codGhpcy5wbGF5ZXIsIHRydWUsIDAuMSwgMC4xMik7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0Rm9sbG93T2Zmc2V0KC04MCwgMzApO1xuXG4gICAgLy8gOS4gSW5wdXQgc2V0dXBcbiAgICB0aGlzLnNldHVwSW5wdXRzKCk7XG5cbiAgICAvLyAxMC4gUmVzaXplIGhhbmRsZXJcbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoc2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdGhpcy5oYW5kbGVSZXNpemUoc2l6ZS53aWR0aCwgc2l6ZS5oZWlnaHQpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgLy8gMTEuIEV2ZW50IGJ1cyBiaW5kaW5nc1xuICAgIGdhbWVCdXMub24oJ3VpOnN0YXJ0JywgdGhpcy5vblVpU3RhcnQpO1xuICAgIGdhbWVCdXMub24oJ3VpOnJlc3RhcnQnLCB0aGlzLm9uVWlSZXN0YXJ0KTtcbiAgICBnYW1lQnVzLm9uKCd1aTpzZXRUaGVvcnknLCB0aGlzLm9uVWlTZXRUaGVvcnkpO1xuICAgIGdhbWVCdXMub24oJ3VpOnRvZ2dsZVRoZW9yeScsIHRoaXMub25VaVRvZ2dsZVRoZW9yeSk7XG4gICAgZ2FtZUJ1cy5vbigndWk6bW9kYWxQYXVzZWQnLCB0aGlzLm9uVWlNb2RhbFBhdXNlZCk7XG4gICAgZ2FtZUJ1cy5vbigndWk6c2tpcFR1dG9yaWFsJywgdGhpcy5vblVpU2tpcFR1dG9yaWFsKTtcblxuICAgIHRoaXMudW5zdWJBdXRvU2F2ZSA9IGF0dGFjaEF1dG9TYXZlKCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICBnYW1lQnVzLm9mZigndWk6c3RhcnQnLCB0aGlzLm9uVWlTdGFydCk7XG4gICAgICBnYW1lQnVzLm9mZigndWk6cmVzdGFydCcsIHRoaXMub25VaVJlc3RhcnQpO1xuICAgICAgZ2FtZUJ1cy5vZmYoJ3VpOnNldFRoZW9yeScsIHRoaXMub25VaVNldFRoZW9yeSk7XG4gICAgICBnYW1lQnVzLm9mZigndWk6dG9nZ2xlVGhlb3J5JywgdGhpcy5vblVpVG9nZ2xlVGhlb3J5KTtcbiAgICAgIGdhbWVCdXMub2ZmKCd1aTptb2RhbFBhdXNlZCcsIHRoaXMub25VaU1vZGFsUGF1c2VkKTtcbiAgICAgIGdhbWVCdXMub2ZmKCd1aTpza2lwVHV0b3JpYWwnLCB0aGlzLm9uVWlTa2lwVHV0b3JpYWwpO1xuICAgICAgdGhpcy51bnN1YkF1dG9TYXZlPy4oKTtcbiAgICAgIHRoaXMudW5zdWJBdXRvU2F2ZSA9IG51bGw7XG4gICAgfSk7XG5cbiAgICAvLyAxMi4gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMuaHVkLm1hcmtTY2VuZVJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRBbmltTWV0YWRhdGEoKTogdm9pZCB7XG4gICAgY29uc3QgbmFtZXMgPSBbXG4gICAgICAncGh5c2ljaXN0X2lkbGUnLFxuICAgICAgJ3BoeXNpY2lzdF9ydW4nLFxuICAgICAgJ3BoeXNpY2lzdF9qdW1wJyxcbiAgICAgICdwaHlzaWNpc3RfY2FzdCcsXG4gICAgICAncGh5c2ljaXN0X2h1cnQnLFxuICAgICAgJ3dpc3BfaG92ZXInLFxuICAgICAgJ3dpc3Bfc3VyZ2UnLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBrZXkgb2YgbmFtZXMpIHtcbiAgICAgIGNvbnN0IGpzb24gPSB0aGlzLmNhY2hlLmpzb24uZ2V0KGAke2tleX1fX2FuaW1zYCkgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmRlZmluZWQ7XG4gICAgICBjb25zdCBvcmlnaW5SYXcgPSBBcnJheS5pc0FycmF5KGpzb24/Lm9yaWdpbikgPyAoanNvbi5vcmlnaW4gYXMgbnVtYmVyW10pIDogWzAuNSwgMC45NF07XG4gICAgICBjb25zdCBjeWNsZVNlY29uZHMgPSB0eXBlb2YganNvbj8uY3ljbGVTZWNvbmRzID09PSAnbnVtYmVyJyA/IGpzb24uY3ljbGVTZWNvbmRzIDogMC43O1xuICAgICAgY29uc3Qgc3RyaWRlSGVpZ2h0cyA9IHR5cGVvZiBqc29uPy5zdHJpZGVIZWlnaHRzID09PSAnbnVtYmVyJyA/IGpzb24uc3RyaWRlSGVpZ2h0cyA6IDEuNztcbiAgICAgIGNvbnN0IGR1cmF0aW9uU2Vjb25kcyA9IHR5cGVvZiBqc29uPy5kdXJhdGlvblNlY29uZHMgPT09ICdudW1iZXInID8ganNvbi5kdXJhdGlvblNlY29uZHMgOiAwLjQ1O1xuICAgICAgdGhpcy5hbmltTWV0YVtrZXldID0ge1xuICAgICAgICBvcmlnaW46IFtvcmlnaW5SYXdbMF0gPz8gMC41LCBvcmlnaW5SYXdbMV0gPz8gMC45NF0sXG4gICAgICAgIGN5Y2xlU2Vjb25kcyxcbiAgICAgICAgc3RyaWRlSGVpZ2h0cyxcbiAgICAgICAgZHVyYXRpb25TZWNvbmRzLFxuICAgICAgfTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUGxhdGZvcm1zKCk6IHZvaWQge1xuICAgIHRoaXMucGxhdGZvcm1zR3JvdXAgPSB0aGlzLnBoeXNpY3MuYWRkLnN0YXRpY0dyb3VwKCk7XG4gICAgZm9yIChjb25zdCBwIG9mIFBMQVRGT1JNUykge1xuICAgICAgY29uc3Qgc2VnQ291bnQgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHAud2lkdGggLyAyMjApKTtcbiAgICAgIGNvbnN0IHNlZ1cgPSBwLndpZHRoIC8gc2VnQ291bnQ7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ0NvdW50OyBpKyspIHtcbiAgICAgICAgY29uc3Qgc2VnWCA9IHAueCArIHNlZ1cgKiAoaSArIDAuNSk7XG4gICAgICAgIGNvbnN0IGltZyA9IHRoaXMuYWRkLmltYWdlKHNlZ1gsIHAueSArIDE4LCAncGxhdGZvcm1fdGlsZScpO1xuICAgICAgICBpbWcuc2V0RGlzcGxheVNpemUoc2VnVyArIDQsIDUyKTtcbiAgICAgICAgaW1nLnNldERlcHRoKDUpO1xuICAgICAgICBpZiAocC56b25lID09PSAyKSBpbWcuc2V0VGludCgweGNjZTRmZik7XG4gICAgICAgIGlmIChwLnpvbmUgPT09IDMpIGltZy5zZXRUaW50KDB4ZDljMmZmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQWxpZ24gY29sbGlzaW9uIHRvcCB3aXRoIHRoZSB2aXNpYmxlIGdsb3dpbmcgY3lhbiBkZWNrIHN1cmZhY2UgKG9mZnNldCArMTAgZnJvbSBwLnkpXG4gICAgICBjb25zdCB6b25lID0gdGhpcy5hZGQuem9uZShwLnggKyBwLndpZHRoIC8gMiwgcC55ICsgMjQsIHAud2lkdGgsIDI4KTtcbiAgICAgIHRoaXMucGh5c2ljcy5hZGQuZXhpc3Rpbmcoem9uZSwgdHJ1ZSk7XG4gICAgICB0aGlzLnBsYXRmb3Jtc0dyb3VwLmFkZCh6b25lKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU3Bpbk5vZGVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgZGVmIG9mIFNQSU5fTk9ERVMpIHtcbiAgICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShkZWYueCwgZGVmLnksICdzcGluX25vZGUnKVxuICAgICAgICAuc2V0RGlzcGxheVNpemUoNTQsIDU0KVxuICAgICAgICAuc2V0RGVwdGgoMTgpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgIGNvbnN0IHJ1bnRpbWU6IFNwaW5Ob2RlUnVudGltZSA9IHtcbiAgICAgICAgZGVmLFxuICAgICAgICBzcHJpdGU6IHNwcixcbiAgICAgICAgbGlua2VkOiBmYWxzZSxcbiAgICAgICAgc2hpZWxkZWQ6IGZhbHNlLFxuICAgICAgICBzY3JhbWJsZWRUaW1lcjogMCxcbiAgICAgICAgcHVsc2VQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfTtcblxuICAgICAgc3ByLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkQnlNb2RhbCkgcmV0dXJuO1xuICAgICAgICB0aGlzLnRyeUludGVyYWN0V2l0aE5vZGUocnVudGltZSwgdHJ1ZSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5zcGluTm9kZXMucHVzaChydW50aW1lKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU3RyaW5nUmlmdHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBkZWYgb2YgU1RSSU5HX1JJRlRTKSB7XG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUoZGVmLngsIGRlZi55LCAxMzYsIDg2KVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAgIC5zZXREZXB0aCgyMCk7XG5cbiAgICAgIGNvbnN0IGxhYmVsVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KGRlZi54LCBkZWYueSAtIDQ0LCBgJHtkZWYubGFiZWx9IFx1MDBCNyBUYXJnZXQ6ICR7ZGVmLnRhcmdldEhhcm1vbmljfXhgLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZiZTRkJyxcbiAgICAgICAgICBzdHJva2U6ICcjMDcwYjFlJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoMjIpO1xuXG4gICAgICBjb25zdCBydW50aW1lOiBTdHJpbmdSaWZ0UnVudGltZSA9IHtcbiAgICAgICAgZGVmLFxuICAgICAgICBjdXJyZW50SGFybW9uaWM6IDAsXG4gICAgICAgIHN0YWJpbGl6ZWQ6IGZhbHNlLFxuICAgICAgICBoaXRab25lLFxuICAgICAgICBsYWJlbFRleHQsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9O1xuXG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkQnlNb2RhbCkgcmV0dXJuO1xuICAgICAgICB0aGlzLnRyeUludGVyYWN0V2l0aFJpZnQocnVudGltZSwgdHJ1ZSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5zdHJpbmdSaWZ0cy5wdXNoKHJ1bnRpbWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRFcXVhdGlvbnMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBkZWYgb2YgRVFVQVRJT05TKSB7XG4gICAgICBjb25zdCBzcHIgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoZGVmLngsIGRlZi55LCAnZXF1YXRpb25fb3JiJylcbiAgICAgICAgLnNldERpc3BsYXlTaXplKDUwLCA1MClcbiAgICAgICAgLnNldERlcHRoKDE5KTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChkZWYueCwgZGVmLnkgLSAzNCwgZGVmLmZvcm11bGEsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmUwOGEnLFxuICAgICAgICAgIHN0cm9rZTogJyMwNzBiMWUnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCgyMSk7XG5cbiAgICAgIHRoaXMuZXF1YXRpb25zLnB1c2goe1xuICAgICAgICBkZWYsXG4gICAgICAgIHNwcml0ZTogc3ByLFxuICAgICAgICBsYWJlbCxcbiAgICAgICAgY29sbGVjdGVkOiBmYWxzZSxcbiAgICAgICAgYmFzZVk6IGRlZi55LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFdpc3BzKCk6IHZvaWQge1xuICAgIGNvbnN0IGhhc0hvdmVyQW5pbSA9IHRoaXMuYW5pbXMuZXhpc3RzKCd3aXNwX2hvdmVyJyk7XG4gICAgY29uc3QgaW5pdGlhbFRleCA9IHRoaXMudGV4dHVyZXMuZXhpc3RzKCd3aXNwX2hvdmVyX19mMDAwJykgPyAnd2lzcF9ob3Zlcl9fZjAwMCcgOiAnd2lzcF9mYWxsYmFjayc7XG5cbiAgICBmb3IgKGNvbnN0IHcgb2YgV0lTUFMpIHtcbiAgICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkLnNwcml0ZSh3LngsIHcueSwgaW5pdGlhbFRleCkuc2V0RGVwdGgoMjIpO1xuICAgICAgY29uc3QgbWV0YSA9IHRoaXMuYW5pbU1ldGFbJ3dpc3BfaG92ZXInXSA/PyB7IG9yaWdpbjogWzAuNSwgMC41XSB9O1xuICAgICAgc3ByLnNldE9yaWdpbihtZXRhLm9yaWdpblswXSwgbWV0YS5vcmlnaW5bMV0pO1xuICAgICAgaWYgKGhhc0hvdmVyQW5pbSkge1xuICAgICAgICBzcHIucGxheSgnd2lzcF9ob3ZlcicpO1xuICAgICAgfVxuICAgICAgdGhpcy53aXNwcy5wdXNoKHtcbiAgICAgICAgc3ByaXRlOiBzcHIsXG4gICAgICAgIG9yaWdpblg6IHcueCxcbiAgICAgICAgb3JpZ2luWTogdy55LFxuICAgICAgICBwYXRyb2xXaWR0aDogdy5wYXRyb2xXaWR0aCxcbiAgICAgICAgc3BlZWQ6IHcuc3BlZWQsXG4gICAgICAgIGRpcjogLTEsXG4gICAgICAgIHN1cmdlQ29vbGRvd246IDIuNSArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgIHN1cmdpbmc6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFBsYXllcigpOiB2b2lkIHtcbiAgICBjb25zdCBoYXNJZGxlID0gdGhpcy5hbmltcy5leGlzdHMoJ3BoeXNpY2lzdF9pZGxlJyk7XG4gICAgY29uc3QgaW5pdGlhbFRleCA9IHRoaXMudGV4dHVyZXMuZXhpc3RzKCdwaHlzaWNpc3RfaWRsZV9fZjAwMCcpXG4gICAgICA/ICdwaHlzaWNpc3RfaWRsZV9fZjAwMCdcbiAgICAgIDogJ3BoeXNpY2lzdF9mYWxsYmFjayc7XG5cbiAgICB0aGlzLnBsYXllciA9IHRoaXMucGh5c2ljcy5hZGQuc3ByaXRlKDE2MCwgR1JPVU5EX1kgLSAxMiwgaW5pdGlhbFRleCk7XG4gICAgdGhpcy5wbGF5ZXIuc2V0RGVwdGgoMjUpO1xuICAgIHRoaXMucGxheWVyLnNldENvbGxpZGVXb3JsZEJvdW5kcyh0cnVlKTtcblxuICAgIGNvbnN0IGJvZHkgPSB0aGlzLnBsYXllci5ib2R5IGFzIFBoYXNlci5QaHlzaWNzLkFyY2FkZS5Cb2R5O1xuICAgIGJvZHkuc2V0R3Jhdml0eVkoMTA4MCk7XG4gICAgYm9keS5zZXRNYXhWZWxvY2l0eSgzNjAsIDc2MCk7XG4gICAgYm9keS5zZXRTaXplKFBMQVlFUl9CT0RZX1csIFBMQVlFUl9CT0RZX0gsIGZhbHNlKTtcblxuICAgIHRoaXMucGh5c2ljcy5hZGQuY29sbGlkZXIodGhpcy5wbGF5ZXIsIHRoaXMucGxhdGZvcm1zR3JvdXApO1xuXG4gICAgaWYgKGhhc0lkbGUpIHtcbiAgICAgIHRoaXMucGxheVBsYXllckFuaW0oJ3BoeXNpY2lzdF9pZGxlJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheWVyLnNldE9yaWdpbigwLjUsIDEuMCk7XG4gICAgICB0aGlzLnN5bmNQbGF5ZXJCb2R5T2Zmc2V0KDAuNSwgMS4wKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlQbGF5ZXJBbmltKGtleTogc3RyaW5nLCBpZ25vcmVJZlBsYXlpbmcgPSB0cnVlKTogdm9pZCB7XG4gICAgaWYgKGlnbm9yZUlmUGxheWluZyAmJiB0aGlzLmN1cnJlbnRQbGF5ZXJBbmltID09PSBrZXkpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuYW5pbXMuZXhpc3RzKGtleSkpIHJldHVybjtcblxuICAgIHRoaXMuY3VycmVudFBsYXllckFuaW0gPSBrZXk7XG4gICAgY29uc3QgbWV0YSA9IHRoaXMuYW5pbU1ldGFba2V5XSA/PyB7IG9yaWdpbjogWzAuNSwgMC45NF0sIGN5Y2xlU2Vjb25kczogMC43LCBzdHJpZGVIZWlnaHRzOiAxLjcsIGR1cmF0aW9uU2Vjb25kczogMC40NSB9O1xuICAgIHRoaXMucGxheWVyLnNldE9yaWdpbihtZXRhLm9yaWdpblswXSwgbWV0YS5vcmlnaW5bMV0pO1xuICAgIHRoaXMucGxheWVyLmFuaW1zLnRpbWVTY2FsZSA9IDE7XG4gICAgdGhpcy5wbGF5ZXIucGxheShrZXksIGlnbm9yZUlmUGxheWluZyk7XG4gICAgdGhpcy5zeW5jUGxheWVyQm9keU9mZnNldChtZXRhLm9yaWdpblswXSwgbWV0YS5vcmlnaW5bMV0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUGxheWVyQm9keU9mZnNldChfb3g6IG51bWJlciwgb3k6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGJvZHkgPSB0aGlzLnBsYXllci5ib2R5IGFzIFBoYXNlci5QaHlzaWNzLkFyY2FkZS5Cb2R5O1xuICAgIGlmICghYm9keSB8fCAhdGhpcy5wbGF5ZXIuZnJhbWUpIHJldHVybjtcbiAgICBjb25zdCBmdyA9IHRoaXMucGxheWVyLmZyYW1lLndpZHRoO1xuICAgIGNvbnN0IGZoID0gdGhpcy5wbGF5ZXIuZnJhbWUuaGVpZ2h0O1xuICAgIGJvZHkuc2V0U2l6ZShQTEFZRVJfQk9EWV9XLCBQTEFZRVJfQk9EWV9ILCBmYWxzZSk7XG4gICAgYm9keS5zZXRPZmZzZXQoKGZ3IC0gUExBWUVSX0JPRFlfVykgLyAyLCBveSAqIGZoIC0gUExBWUVSX0JPRFlfSCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwSW5wdXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGtiID0gdGhpcy5pbnB1dC5rZXlib2FyZDtcbiAgICBpZiAoa2IpIHtcbiAgICAgIHRoaXMuY3Vyc29ycyA9IGtiLmNyZWF0ZUN1cnNvcktleXMoKTtcbiAgICAgIHRoaXMua2V5QSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuQSk7XG4gICAgICB0aGlzLmtleUQgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkQpO1xuICAgICAgdGhpcy5rZXlXID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKTtcbiAgICAgIHRoaXMua2V5U3BhY2UgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKTtcbiAgICAgIHRoaXMua2V5RSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRSk7XG4gICAgICB0aGlzLmtleTEgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLk9ORSk7XG4gICAgICB0aGlzLmtleTIgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlRXTyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY2FtZXJhcyB8fCAhdGhpcy5jYW1lcmFzLm1haW4pIHJldHVybjtcbiAgICAvLyBSZXNwb25zaXZlIHpvb20gc28gYm90aCBkZXNrdG9wICgxMjgweDcyMCksIGxhbmRzY2FwZSBwaG9uZSAoODQ0eDM5MCksIGFuZCBwb3J0cmFpdCBwaG9uZSAoMzkweDg0NCkgbG9vayBiYWxhbmNlZFxuICAgIGNvbnN0IHRhcmdldFZpc2libGVIZWlnaHQgPSB3aWR0aCA8IDUyMCA/IDY0MCA6IDYyMDtcbiAgICBjb25zdCB6b29tID0gUGhhc2VyLk1hdGguQ2xhbXAoaGVpZ2h0IC8gdGFyZ2V0VmlzaWJsZUhlaWdodCwgMC42MiwgMS4yNSk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0Wm9vbSh6b29tKTtcblxuICAgIGNvbnN0IGNvdmVyVyA9IE1hdGguY2VpbCh3aWR0aCAvIHpvb20pICsgODtcbiAgICBjb25zdCBjb3ZlckggPSBNYXRoLmNlaWwoaGVpZ2h0IC8gem9vbSkgKyA4O1xuICAgIGNvbnN0IGN4ID0gd2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSBoZWlnaHQgKiAwLjU7XG4gICAgY29uc3Qgc2NhbGVCZyA9IE1hdGgubWF4KGNvdmVyVyAvIDIwNDgsIGNvdmVySCAvIDEwMjQpO1xuXG4gICAgaWYgKHRoaXMuYmdTcGFjZXRpbWUpIHtcbiAgICAgIHRoaXMuYmdTcGFjZXRpbWUuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXRQb3NpdGlvbihjeCwgY3kpLnNldFNpemUoY292ZXJXLCBjb3ZlckgpLnNldFRpbGVTY2FsZShzY2FsZUJnLCBzY2FsZUJnKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuYmdRdWFudHVtRm9hbSkge1xuICAgICAgdGhpcy5iZ1F1YW50dW1Gb2FtLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0UG9zaXRpb24oY3gsIGN5KS5zZXRTaXplKGNvdmVyVywgY292ZXJIKS5zZXRUaWxlU2NhbGUoc2NhbGVCZywgc2NhbGVCZyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNjcmVlbk1vZGUgPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWRCeU1vZGFsID0gZmFsc2U7XG4gICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5odWQuc2hvd0Jhbm5lcignRVZFTlQgSE9SSVpPTiBSSU0gXHUwMEI3IDEwXHUyMDc0IG0nLCBmYWxzZSwgMjQwMCk7XG4gICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnc21vb3RoX3ZzX3F1YW50dW0nLCBmYWxzZSk7IC8vIG1hcmsgZGlzY292ZXJlZCB3aXRob3V0IGludGVycnVwdGluZyB2ZXJ5IGZpcnN0IHN0ZXBcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXN0YXJ0UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmUucmVzdGFydCgpO1xuICAgIC8vIEltbWVkaWF0ZWx5IGVudGVyIHBsYXlpbmcgb24gcmVzdGFydFxuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCgzMCwgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRUaGVvcnkobW9kZTogVGhlb3J5TW9kZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRoZW9yeU1vZGUgPT09IG1vZGUpIHJldHVybjtcbiAgICB0aGlzLnRoZW9yeU1vZGUgPSBtb2RlO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdzd2l0Y2gnKTtcbiAgICBjb25zdCBjb2xvciA9IG1vZGUgPT09ICdscWcnID8gMHg0ZGU4ZmYgOiAweGZmYmU0ZDtcbiAgICB0aGlzLmJ1cnN0UGFydGljbGVzKHRoaXMucGxheWVyLngsIHRoaXMucGxheWVyLnkgLSA0NCwgY29sb3IsIDE0KTtcbiAgICB0aGlzLmh1ZC5zaG93QmFubmVyKFxuICAgICAgbW9kZSA9PT0gJ2xxZycgPyAnTU9ERSAxOiBMT09QIFFVQU5UVU0gR1JBVklUWSAoQ29ubmVjdCBTcGluIE5vZGVzKScgOiAnTU9ERSAyOiBTVFJJTkcgVEhFT1JZIChUdW5lIDFEIEhhcm1vbmljcyknLFxuICAgICAgZmFsc2UsXG4gICAgICAxOTAwLFxuICAgICk7XG4gICAgaWYgKG1vZGUgPT09ICdzdHJpbmcnICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCd2aWJyYXRpbmdfc3RyaW5ncycsIHRydWUpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbmNlcHQoaWQ6IENvbmNlcHRJZCwgb3BlbldpemFyZCA9IHRydWUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaG93bkNvbmNlcHRzLmhhcyhpZCkpIHJldHVybjtcbiAgICB0aGlzLnNob3duQ29uY2VwdHMuYWRkKGlkKTtcbiAgICBtYXJrQ29uY2VwdERpc2NvdmVyZWQoaWQpO1xuICAgIGlmIChvcGVuV2l6YXJkICYmIHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmh1ZC5zaG93Q29uY2VwdE1vZGFsKGlkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGFNcyAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBHZW50bGUgbGl2ZSB3b3JsZCBhbmltYXRpb24gZXZlbiBvbiB0aXRsZSBzY3JlZW5cbiAgICB0aGlzLnNpbmd1bGFyaXR5Q29yZS5yb3RhdGlvbiArPSBkdCAqIDAuNDI7XG4gICAgdGhpcy51cGRhdGVCYWNrZ3JvdW5kQ3Jvc3NmYWRlKGR0KTtcbiAgICB0aGlzLmRyYXdEeW5hbWljU3BhY2V0aW1lR3JpZCgpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkQnlNb2RhbCkge1xuICAgICAgY29uc3QgYm9keSA9IHRoaXMucGxheWVyLmJvZHkgYXMgUGhhc2VyLlBoeXNpY3MuQXJjYWRlLkJvZHk7XG4gICAgICBib2R5LnNldFZlbG9jaXR5WCgwKTtcbiAgICAgIHRoaXMuZHJhd0xpbmtzQW5kUmlmdHMoKTtcbiAgICAgIHRoaXMuZHJhd1Byb2JhYmlsaXR5V2F2ZXMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmhhbmRsZVBsYXllck1vdmVtZW50KGR0KTtcbiAgICB0aGlzLnVwZGF0ZUVxdWF0aW9ucyhkdCk7XG4gICAgdGhpcy51cGRhdGVXaXNwcyhkdCk7XG4gICAgdGhpcy51cGRhdGVQcm9iYWJpbGl0eVdhdmVzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZVpvbmVBbmRTY2FsZSgpO1xuICAgIHRoaXMudXBkYXRlQmFsYW5jZUFuZFN0YWJpbGl0eShkdCk7XG4gICAgdGhpcy5kcmF3TGlua3NBbmRSaWZ0cygpO1xuICAgIHRoaXMuZHJhd1Byb2JhYmlsaXR5V2F2ZXMoKTtcblxuICAgIHRoaXMuaHVkU3luY1RpbWVyICs9IGR0O1xuICAgIGlmICh0aGlzLmh1ZFN5bmNUaW1lciA+PSAwLjA4KSB7XG4gICAgICB0aGlzLmh1ZFN5bmNUaW1lciA9IDA7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUJhY2tncm91bmRDcm9zc2ZhZGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHByb2dyZXNzID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5wbGF5ZXIueCAvIChXT1JMRF9XSURUSCAtIDQwMCksIDAsIDEpO1xuICAgIC8vIFNtb290aGx5IHRyYW5zaXRpb24gZnJvbSBzbW9vdGggaW5kaWdvIFJlbGF0aXZpdHkgZ3JpZCB0byBnbG93aW5nIFBsYW5jayBRdWFudHVtIEZvYW1cbiAgICB0aGlzLmJnUXVhbnR1bUZvYW0uc2V0QWxwaGEoUGhhc2VyLk1hdGguU21vb3RoU3RlcChwcm9ncmVzcywgMC4xOCwgMC44NSkpO1xuXG4gICAgY29uc3QgY2FtWCA9IHRoaXMuY2FtZXJhcy5tYWluLnNjcm9sbFg7XG4gICAgdGhpcy5iZ1NwYWNldGltZS50aWxlUG9zaXRpb25YID0gY2FtWCAqIDAuMTggKyB0aGlzLmVsYXBzZWQgKiA2O1xuICAgIHRoaXMuYmdRdWFudHVtRm9hbS50aWxlUG9zaXRpb25YID0gY2FtWCAqIDAuMjggKyB0aGlzLmVsYXBzZWQgKiAxMjtcbiAgICB2b2lkIGR0O1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHluYW1pY1NwYWNldGltZUdyaWQoKTogdm9pZCB7XG4gICAgY29uc3QgZ2Z4ID0gdGhpcy53b3JsZEdyaWRHZng7XG4gICAgZ2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBjYW0gPSB0aGlzLmNhbWVyYXMubWFpbjtcbiAgICBjb25zdCBzdGFydFggPSBNYXRoLmZsb29yKGNhbS53b3JsZFZpZXcubGVmdCAvIDgwKSAqIDgwIC0gODA7XG4gICAgY29uc3QgZW5kWCA9IGNhbS53b3JsZFZpZXcucmlnaHQgKyAxNjA7XG4gICAgY29uc3QgcHJvZ3Jlc3MgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnBsYXllci54IC8gKFdPUkxEX1dJRFRIIC0gNDAwKSwgMCwgMSk7XG5cbiAgICAvLyBTbW9vdGggY3VydmVkIHNwYWNldGltZSBsaW5lcyBmYWRlIGludG8gZGlzY3JldGUgZ2xvd2luZyBQbGFuY2sgZm9hbSBoZXhhZ29uc1xuICAgIGNvbnN0IGdyaWRBbHBoYSA9IE1hdGgubWF4KDAuMDYsIDAuMjIgKiAoMSAtIHByb2dyZXNzICogMC42KSk7XG4gICAgZ2Z4LmxpbmVTdHlsZSgxLCAweDRkZThmZiwgZ3JpZEFscGhhKTtcblxuICAgIGZvciAobGV0IHggPSBzdGFydFg7IHggPD0gZW5kWDsgeCArPSA4MCkge1xuICAgICAgY29uc3Qgaml0dGVyID0gcHJvZ3Jlc3MgPiAwLjM1ID8gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNCArIHggKiAwLjA1KSAqIHByb2dyZXNzICogNyA6IDA7XG4gICAgICBnZnguYmVnaW5QYXRoKCk7XG4gICAgICBnZngubW92ZVRvKHggKyBqaXR0ZXIsIDE0MCk7XG4gICAgICBnZngubGluZVRvKHggLSBqaXR0ZXIgKiAwLjYsIEdST1VORF9ZICsgODApO1xuICAgICAgZ2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCB5ID0gMjAwOyB5IDw9IEdST1VORF9ZICsgNDA7IHkgKz0gODApIHtcbiAgICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICAgIGxldCBmaXJzdCA9IHRydWU7XG4gICAgICBmb3IgKGxldCB4ID0gc3RhcnRYOyB4IDw9IGVuZFg7IHggKz0gODApIHtcbiAgICAgICAgY29uc3Qgd2FycCA9IE1hdGguc2luKHggKiAwLjAwNCArIHRoaXMuZWxhcHNlZCAqIDEuMSkgKiAoMTAgKyBwcm9ncmVzcyAqIDE0KTtcbiAgICAgICAgY29uc3QgcHkgPSB5ICsgd2FycDtcbiAgICAgICAgaWYgKGZpcnN0KSB7XG4gICAgICAgICAgZ2Z4Lm1vdmVUbyh4LCBweSk7XG4gICAgICAgICAgZmlyc3QgPSBmYWxzZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBnZngubGluZVRvKHgsIHB5KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgZ2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBsYXllck1vdmVtZW50KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBib2R5ID0gdGhpcy5wbGF5ZXIuYm9keSBhcyBQaGFzZXIuUGh5c2ljcy5BcmNhZGUuQm9keTtcbiAgICBjb25zdCB0b3VjaCA9IHRoaXMuaHVkLnRvdWNoU3RhdGU7XG5cbiAgICAvLyBIYXJkd2FyZSBnYW1lcGFkIHBvbGxpbmdcbiAgICBsZXQgZ3BBeGlzWCA9IDA7XG4gICAgbGV0IGdwSnVtcCA9IGZhbHNlO1xuICAgIGxldCBncEFjdGlvbiA9IGZhbHNlO1xuICAgIGxldCBncFN3aXRjaCA9IGZhbHNlO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICBpZiAocGFkKSB7XG4gICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMF0gPz8gMCkgPiAwLjI1KSBncEF4aXNYID0gcGFkLmF4ZXNbMF07XG4gICAgICBjb25zdCBqdW1wTm93ID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBhY3ROb3cgPSBCb29sZWFuKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzFdPy5wcmVzc2VkKTtcbiAgICAgIGNvbnN0IHN3Tm93ID0gQm9vbGVhbihwYWQuYnV0dG9uc1szXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s0XT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZCk7XG4gICAgICBncEp1bXAgPSBqdW1wTm93ICYmICF0aGlzLnByZXZHYW1lcGFkSnVtcDtcbiAgICAgIGdwQWN0aW9uID0gYWN0Tm93ICYmICF0aGlzLnByZXZHYW1lcGFkQWN0aW9uO1xuICAgICAgZ3BTd2l0Y2ggPSBzd05vdyAmJiAhdGhpcy5wcmV2R2FtZXBhZFN3aXRjaDtcbiAgICAgIHRoaXMucHJldkdhbWVwYWRKdW1wID0ganVtcE5vdztcbiAgICAgIHRoaXMucHJldkdhbWVwYWRBY3Rpb24gPSBhY3ROb3c7XG4gICAgICB0aGlzLnByZXZHYW1lcGFkU3dpdGNoID0gc3dOb3c7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMua2V5MSAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXkxKSkgdGhpcy5zZXRUaGVvcnkoJ2xxZycpO1xuICAgIGlmICh0aGlzLmtleTIgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5MikpIHRoaXMuc2V0VGhlb3J5KCdzdHJpbmcnKTtcbiAgICBpZiAoZ3BTd2l0Y2gpIHRoaXMuc2V0VGhlb3J5KHRoaXMudGhlb3J5TW9kZSA9PT0gJ2xxZycgPyAnc3RyaW5nJyA6ICdscWcnKTtcblxuICAgIGNvbnN0IG1vdmVMZWZ0ID0gQm9vbGVhbih0aGlzLmN1cnNvcnM/LmxlZnQuaXNEb3duIHx8IHRoaXMua2V5QT8uaXNEb3duIHx8IHRvdWNoLmxlZnQgfHwgZ3BBeGlzWCA8IC0wLjI1KTtcbiAgICBjb25zdCBtb3ZlUmlnaHQgPSBCb29sZWFuKHRoaXMuY3Vyc29ycz8ucmlnaHQuaXNEb3duIHx8IHRoaXMua2V5RD8uaXNEb3duIHx8IHRvdWNoLnJpZ2h0IHx8IGdwQXhpc1ggPiAwLjI1KTtcbiAgICBjb25zdCBqdW1wUHJlc3NlZCA9IEJvb2xlYW4oXG4gICAgICAodGhpcy5jdXJzb3JzPy51cCAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5jdXJzb3JzLnVwKSkgfHxcbiAgICAgICAgKHRoaXMua2V5VyAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlXKSkgfHxcbiAgICAgICAgKHRoaXMua2V5U3BhY2UgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5U3BhY2UpKSB8fFxuICAgICAgICB0b3VjaC5qdW1wSnVzdFByZXNzZWQgfHxcbiAgICAgICAgZ3BKdW1wLFxuICAgICk7XG4gICAgY29uc3QgYWN0aW9uUHJlc3NlZCA9IEJvb2xlYW4oXG4gICAgICAodGhpcy5rZXlFICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleUUpKSB8fCB0b3VjaC5hY3Rpb25KdXN0UHJlc3NlZCB8fCBncEFjdGlvbixcbiAgICApO1xuXG4gICAgLy8gQ29uc3VtZSBvbmUtc2hvdCB0b3VjaCB0cmlnZ2Vyc1xuICAgIHRvdWNoLmp1bXBKdXN0UHJlc3NlZCA9IGZhbHNlO1xuICAgIHRvdWNoLmFjdGlvbkp1c3RQcmVzc2VkID0gZmFsc2U7XG5cbiAgICBpZiAodGhpcy5pbnZ1bG5UaW1lciA+IDApIHRoaXMuaW52dWxuVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmludnVsblRpbWVyIC0gZHQpO1xuICAgIGlmICh0aGlzLmNhc3RUaW1lciA+IDApIHRoaXMuY2FzdFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5jYXN0VGltZXIgLSBkdCk7XG4gICAgaWYgKHRoaXMuaHVydFRpbWVyID4gMCkgdGhpcy5odXJ0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmh1cnRUaW1lciAtIGR0KTtcblxuICAgIC8vIEhvcml6b250YWwgbW90aW9uIChyZWR1Y2VkIGNvbnRyb2wgYnJpZWZseSBkdXJpbmcgaHVydCBrbm9ja2JhY2spXG4gICAgaWYgKHRoaXMuaHVydFRpbWVyIDw9IDApIHtcbiAgICAgIGxldCB2eCA9IDA7XG4gICAgICBpZiAobW92ZUxlZnQpIHZ4IC09IFBMQVlFUl9NT1ZFX1NQRUVEO1xuICAgICAgaWYgKG1vdmVSaWdodCkgdnggKz0gUExBWUVSX01PVkVfU1BFRUQ7XG4gICAgICBib2R5LnNldFZlbG9jaXR5WCh2eCk7XG5cbiAgICAgIGlmICh2eCA8IC01KSB0aGlzLnBsYXllci5zZXRGbGlwWCh0cnVlKTtcbiAgICAgIGVsc2UgaWYgKHZ4ID4gNSkgdGhpcy5wbGF5ZXIuc2V0RmxpcFgoZmFsc2UpO1xuXG4gICAgICBpZiAoTWF0aC5hYnModngpID4gMTApIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbE1vdmVkRGlzdCArPSBNYXRoLmFicyh2eCkgKiBkdDtcbiAgICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwICYmIHRoaXMudHV0b3JpYWxNb3ZlZERpc3QgPiAxODApIHtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnc3Bpbl9uZXR3b3JrcycsIHRydWUpO1xuICAgICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3Qgb25Hcm91bmQgPSBib2R5LmJsb2NrZWQuZG93biB8fCBib2R5LnRvdWNoaW5nLmRvd247XG4gICAgaWYgKG9uR3JvdW5kKSB7XG4gICAgICB0aGlzLmFpcmJvcm5lRnJhbWVzID0gMDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5haXJib3JuZUZyYW1lcyArPSAxO1xuICAgIH1cblxuICAgIC8vIEp1bXAgLyBhbnRpLWdyYXZpdHkgYm9vc3RcbiAgICBpZiAoanVtcFByZXNzZWQgJiYgKG9uR3JvdW5kIHx8IHRoaXMuYWlyYm9ybmVGcmFtZXMgPCA2KSkge1xuICAgICAgYm9keS5zZXRWZWxvY2l0eVkoUExBWUVSX0pVTVBfVkVMKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdqdW1wJyk7XG4gICAgICB0aGlzLmJ1cnN0UGFydGljbGVzKHRoaXMucGxheWVyLngsIHRoaXMucGxheWVyLnksIDB4NGRlOGZmLCAxMCk7XG4gICAgICB0aGlzLnBsYXlQbGF5ZXJBbmltKCdwaHlzaWNpc3RfanVtcCcsIGZhbHNlKTtcbiAgICB9XG5cbiAgICAvLyBGYWxsIHNhZmV0eSAocmVzcGF3biBjbGVhbmx5IG9uIG5lYXJlc3QgYnJpZGdlIGlmIGZhbGxpbmcgaW50byBnYXApXG4gICAgaWYgKHRoaXMucGxheWVyLnkgPiBXT1JMRF9IRUlHSFQgLSAxNikge1xuICAgICAgdGhpcy5wbGF5ZXIuc2V0UG9zaXRpb24oTWF0aC5tYXgoMTIwLCB0aGlzLnBsYXllci54IC0gMTQwKSwgR1JPVU5EX1kgLSAxMjApO1xuICAgICAgYm9keS5zZXRWZWxvY2l0eSgwLCAwKTtcbiAgICAgIHRoaXMuYXBwbHlTdGFiaWxpdHlEZWx0YSgtOCk7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnd2F2ZV9oaXQnKTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmF0ZSBUaGVvcnkgVG9vbCAoRSAvIEFjdGlvbiBidXR0b24pXG4gICAgaWYgKGFjdGlvblByZXNzZWQpIHtcbiAgICAgIHRoaXMuYWN0aXZhdGVOZWFyZXN0VG9vbCgpO1xuICAgIH1cblxuICAgIC8vIENob29zZSBjaGFyYWN0ZXIgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuaHVydFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5wbGF5UGxheWVyQW5pbSgncGh5c2ljaXN0X2h1cnQnKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5wbGF5UGxheWVyQW5pbSgncGh5c2ljaXN0X2Nhc3QnKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWlyYm9ybmVGcmFtZXMgPj0gNCkge1xuICAgICAgdGhpcy5wbGF5UGxheWVyQW5pbSgncGh5c2ljaXN0X2p1bXAnKTtcbiAgICB9IGVsc2UgaWYgKE1hdGguYWJzKGJvZHkudmVsb2NpdHkueCkgPiAyMCkge1xuICAgICAgdGhpcy5wbGF5UGxheWVyQW5pbSgncGh5c2ljaXN0X3J1bicpO1xuICAgICAgLy8gU3luY2hyb25pemUgZ2FpdCBwbGF5YmFjayBzcGVlZCB0byBob3Jpem9udGFsIHZlbG9jaXR5XG4gICAgICBjb25zdCBtZXRhID0gdGhpcy5hbmltTWV0YVsncGh5c2ljaXN0X3J1biddO1xuICAgICAgaWYgKG1ldGEpIHtcbiAgICAgICAgY29uc3QgcmF0ZSA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgICAgIChNYXRoLmFicyhib2R5LnZlbG9jaXR5LngpICogbWV0YS5jeWNsZVNlY29uZHMpIC8gKG1ldGEuc3RyaWRlSGVpZ2h0cyAqIDk2KSxcbiAgICAgICAgICAwLjcsXG4gICAgICAgICAgMS44LFxuICAgICAgICApO1xuICAgICAgICB0aGlzLnBsYXllci5hbmltcy50aW1lU2NhbGUgPSByYXRlO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBsYXlQbGF5ZXJBbmltKCdwaHlzaWNpc3RfaWRsZScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWN0aXZhdGVOZWFyZXN0VG9vbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50aGVvcnlNb2RlID09PSAnbHFnJykge1xuICAgICAgbGV0IGJlc3Q6IFNwaW5Ob2RlUnVudGltZSB8IG51bGwgPSBudWxsO1xuICAgICAgbGV0IGJlc3REaXN0ID0gTElOS19SQU5HRTtcbiAgICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLnNwaW5Ob2Rlcykge1xuICAgICAgICBpZiAobi5saW5rZWQgJiYgbi5zY3JhbWJsZWRUaW1lciA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4odGhpcy5wbGF5ZXIueCwgdGhpcy5wbGF5ZXIueSAtIDQ0LCBuLmRlZi54LCBuLmRlZi55KTtcbiAgICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgICBiZXN0ID0gbjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKGJlc3QpIHtcbiAgICAgICAgdGhpcy50cnlJbnRlcmFjdFdpdGhOb2RlKGJlc3QsIGZhbHNlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaHVkLnNob3dCYW5uZXIoJ01vdmUgY2xvc2VyIHRvIGFuIHVubGlua2VkIGN5YW4gU3BpbiBOb2RlIHRvIGNvbm5lY3QgaXQhJywgZmFsc2UsIDE1MDApO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBsZXQgYmVzdFJpZnQ6IFN0cmluZ1JpZnRSdW50aW1lIHwgbnVsbCA9IG51bGw7XG4gICAgICBsZXQgYmVzdERpc3QgPSBSSUZUX1JBTkdFO1xuICAgICAgZm9yIChjb25zdCByIG9mIHRoaXMuc3RyaW5nUmlmdHMpIHtcbiAgICAgICAgaWYgKHIuc3RhYmlsaXplZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHRoaXMucGxheWVyLngsIHRoaXMucGxheWVyLnkgLSA0NCwgci5kZWYueCwgci5kZWYueSk7XG4gICAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgICAgYmVzdFJpZnQgPSByO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAoYmVzdFJpZnQpIHtcbiAgICAgICAgdGhpcy50cnlJbnRlcmFjdFdpdGhSaWZ0KGJlc3RSaWZ0LCBmYWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmh1ZC5zaG93QmFubmVyKCdBcHByb2FjaCBhbiBhbWJlciBJbmZpbml0eSBSaWZ0IHRvIHR1bmUgaXRzIDFEIFN0cmluZyEnLCBmYWxzZSwgMTUwMCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cnlJbnRlcmFjdFdpdGhOb2RlKG5vZGU6IFNwaW5Ob2RlUnVudGltZSwgZnJvbUNsaWNrOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4odGhpcy5wbGF5ZXIueCwgdGhpcy5wbGF5ZXIueSAtIDQ0LCBub2RlLmRlZi54LCBub2RlLmRlZi55KTtcbiAgICBpZiAoZGlzdCA+IExJTktfUkFOR0UgKyAoZnJvbUNsaWNrID8gOTAgOiAwKSkge1xuICAgICAgdGhpcy5odWQuc2hvd0Jhbm5lcignTW92ZSBjbG9zZXIgdG8gbGluayB0aGlzIFNwaW4gTmV0d29yayBub2RlIScsIGZhbHNlLCAxNDAwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50aGVvcnlNb2RlICE9PSAnbHFnJykge1xuICAgICAgaWYgKGZyb21DbGljaykge1xuICAgICAgICB0aGlzLnNldFRoZW9yeSgnbHFnJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmh1ZC5zaG93QmFubmVyKCdTd2l0Y2ggdG8gTW9kZSAxIChMUUcpIHRvIGxpbmsgU3BpbiBOb2RlcyEnLCBmYWxzZSwgMTUwMCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBub2RlLmxpbmtlZCA9IHRydWU7XG4gICAgbm9kZS5zY3JhbWJsZWRUaW1lciA9IDA7XG4gICAgdGhpcy5jYXN0VGltZXIgPSAwLjM1O1xuICAgIHRoaXMucGxheVBsYXllckFuaW0oJ3BoeXNpY2lzdF9jYXN0JywgZmFsc2UpO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdub2RlX2xpbmsnLCB7IGppdHRlcjogMC4wOCB9KTtcbiAgICB0aGlzLmJ1cnN0UGFydGljbGVzKG5vZGUuZGVmLngsIG5vZGUuZGVmLnksIDB4NGRlOGZmLCAyMik7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNSk7XG5cbiAgICB0aGlzLnNjb3JlICs9IDEyMDtcbiAgICB0aGlzLmJhbGFuY2UgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmJhbGFuY2UgKyAxOCwgLTEwMCwgMTAwKTtcbiAgICB0aGlzLmFwcGx5U3RhYmlsaXR5RGVsdGEoOCk7XG5cbiAgICAvLyBDaGVjayBpZiB0aGUgZW50aXJlIGNsdXN0ZXIgaXMgbm93IGxpbmtlZCAtPiBhY3RpdmF0ZSBTcGluLUZvYW0gU2hpZWxkIVxuICAgIGNvbnN0IGNsdXN0ZXIgPSB0aGlzLnNwaW5Ob2Rlcy5maWx0ZXIoKG4pID0+IG4uZGVmLmNsdXN0ZXJJZCA9PT0gbm9kZS5kZWYuY2x1c3RlcklkKTtcbiAgICBjb25zdCBhbGxMaW5rZWQgPSBjbHVzdGVyLmV2ZXJ5KChuKSA9PiBuLmxpbmtlZCAmJiBuLnNjcmFtYmxlZFRpbWVyIDw9IDApO1xuICAgIGlmIChhbGxMaW5rZWQpIHtcbiAgICAgIGZvciAoY29uc3QgbiBvZiBjbHVzdGVyKSBuLnNoaWVsZGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMjUwO1xuICAgICAgdGhpcy5hcHBseVN0YWJpbGl0eURlbHRhKDEyKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdzdXJnZV9jbGVhcicsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgICAgdGhpcy5odWQuc2hvd0Jhbm5lcignU1BJTi1GT0FNIFNISUVMRCBBQ1RJVkUhIENsdXN0ZXIgcHJvdGVjdGVkIGZyb20gUHJvYmFiaWxpdHkgV2F2ZXMhJywgZmFsc2UsIDIzMDApO1xuICAgICAgZm9yIChjb25zdCBuIG9mIGNsdXN0ZXIpIHtcbiAgICAgICAgdGhpcy5idXJzdFBhcnRpY2xlcyhuLmRlZi54LCBuLmRlZi55LCAweDRlZmZiOCwgMjQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgIH1cblxuICAgIHRoaXMuY2hlY2tTaW5ndWxhcml0eVZpY3RvcnkoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJ5SW50ZXJhY3RXaXRoUmlmdChyaWZ0OiBTdHJpbmdSaWZ0UnVudGltZSwgZnJvbUNsaWNrOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4odGhpcy5wbGF5ZXIueCwgdGhpcy5wbGF5ZXIueSAtIDQ0LCByaWZ0LmRlZi54LCByaWZ0LmRlZi55KTtcbiAgICBpZiAoZGlzdCA+IFJJRlRfUkFOR0UgKyAoZnJvbUNsaWNrID8gOTAgOiAwKSkge1xuICAgICAgdGhpcy5odWQuc2hvd0Jhbm5lcignTW92ZSBjbG9zZXIgdG8gdHVuZSB0aGlzIDFEIFZpYnJhdGluZyBTdHJpbmchJywgZmFsc2UsIDE0MDApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRoZW9yeU1vZGUgIT09ICdzdHJpbmcnKSB7XG4gICAgICBpZiAoZnJvbUNsaWNrKSB7XG4gICAgICAgIHRoaXMuc2V0VGhlb3J5KCdzdHJpbmcnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaHVkLnNob3dCYW5uZXIoJ1N3aXRjaCB0byBNb2RlIDIgKFN0cmluZyBUaGVvcnkpIHRvIHR1bmUgSW5maW5pdHkgUmlmdHMhJywgZmFsc2UsIDE1MDApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHJpZnQuZGVmLnRhcmdldEhhcm1vbmljID4gdGhpcy5tYXhIYXJtb25pY1VubG9ja2VkKSB7XG4gICAgICB0aGlzLmh1ZC5zaG93QmFubmVyKFxuICAgICAgICBgQ29sbGVjdCBtb3JlIEdvbGRlbiBFcXVhdGlvbnMgdG8gdW5sb2NrICR7cmlmdC5kZWYudGFyZ2V0SGFybW9uaWN9eCBTdHJpbmcgSGFybW9uaWNzIWAsXG4gICAgICAgIHRydWUsXG4gICAgICAgIDI0MDAsXG4gICAgICApO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3dhdmVfaGl0JywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5jYXN0VGltZXIgPSAwLjM1O1xuICAgIHRoaXMucGxheVBsYXllckFuaW0oJ3BoeXNpY2lzdF9jYXN0JywgZmFsc2UpO1xuXG4gICAgLy8gVHVuZSB1cCB0byB0YXJnZXQgaGFybW9uaWNcbiAgICByaWZ0LmN1cnJlbnRIYXJtb25pYyA9IE1hdGgubWluKHJpZnQuZGVmLnRhcmdldEhhcm1vbmljLCByaWZ0LmN1cnJlbnRIYXJtb25pYyArIDEpO1xuICAgIGNvbnN0IHBpdGNoUmF0ZSA9IDAuODUgKyByaWZ0LmN1cnJlbnRIYXJtb25pYyAqIDAuMjtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgnc3RyaW5nX3R1bmUnLCB7IHJhdGU6IHBpdGNoUmF0ZSB9KTtcbiAgICB0aGlzLmJ1cnN0UGFydGljbGVzKHJpZnQuZGVmLngsIHJpZnQuZGVmLnksIDB4ZmZiZTRkLCAyMik7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNSk7XG5cbiAgICBpZiAocmlmdC5jdXJyZW50SGFybW9uaWMgPj0gcmlmdC5kZWYudGFyZ2V0SGFybW9uaWMpIHtcbiAgICAgIHJpZnQuc3RhYmlsaXplZCA9IHRydWU7XG4gICAgICByaWZ0LmxhYmVsVGV4dC5zZXRUZXh0KGAke3JpZnQuZGVmLmxhYmVsfSBcdTAwQjcgSEFSTU9OSVpFRCBcdTI3MTNgKTtcbiAgICAgIHJpZnQubGFiZWxUZXh0LnNldENvbG9yKCcjNGVmZmI4Jyk7XG4gICAgICB0aGlzLnNjb3JlICs9IDMwMDtcbiAgICAgIHRoaXMuYmFsYW5jZSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuYmFsYW5jZSAtIDI0LCAtMTAwLCAxMDApO1xuICAgICAgdGhpcy5hcHBseVN0YWJpbGl0eURlbHRhKDE1KTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdzdXJnZV9jbGVhcicsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICB0aGlzLmJ1cnN0UGFydGljbGVzKHJpZnQuZGVmLngsIHJpZnQuZGVmLnksIDB4NGVmZmI4LCAzMCk7XG4gICAgICB0aGlzLmh1ZC5zaG93QmFubmVyKCdJTkZJTklUWSBTTU9PVEhFRCEgMUQgU3RyaW5nIEhhcm1vbmljIFJlc29uYW5jZSBBY2hpZXZlZCEnLCBmYWxzZSwgMjIwMCk7XG5cbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICB9XG4gICAgICB0aGlzLmNoZWNrU2luZ3VsYXJpdHlWaWN0b3J5KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHJpZnQubGFiZWxUZXh0LnNldFRleHQoYCR7cmlmdC5kZWYubGFiZWx9IFx1MDBCNyAke3JpZnQuY3VycmVudEhhcm1vbmljfXggLyAke3JpZnQuZGVmLnRhcmdldEhhcm1vbmljfXggKFR1bmUgQWdhaW4pYCk7XG4gICAgICB0aGlzLnNjb3JlICs9IDYwO1xuICAgICAgdGhpcy5iYWxhbmNlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5iYWxhbmNlIC0gMTAsIC0xMDAsIDEwMCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUVxdWF0aW9ucyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBlcSBvZiB0aGlzLmVxdWF0aW9ucykge1xuICAgICAgaWYgKGVxLmNvbGxlY3RlZCkgY29udGludWU7XG4gICAgICBlcS5waGFzZSArPSBkdCAqIDIuNjtcbiAgICAgIGVxLnNwcml0ZS55ID0gZXEuYmFzZVkgKyBNYXRoLnNpbihlcS5waGFzZSkgKiA3O1xuICAgICAgZXEubGFiZWwueSA9IGVxLnNwcml0ZS55IC0gMzQ7XG5cbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHRoaXMucGxheWVyLngsIHRoaXMucGxheWVyLnkgLSA0NCwgZXEuc3ByaXRlLngsIGVxLnNwcml0ZS55KTtcbiAgICAgIGlmIChkIDwgNTIpIHtcbiAgICAgICAgZXEuY29sbGVjdGVkID0gdHJ1ZTtcbiAgICAgICAgZXEuc3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICBlcS5sYWJlbC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgdGhpcy5lcXVhdGlvbnNDb2xsZWN0ZWQgKz0gMTtcbiAgICAgICAgdGhpcy5zY29yZSArPSAyMDA7XG4gICAgICAgIHRoaXMuYXBwbHlTdGFiaWxpdHlEZWx0YSgxMCk7XG4gICAgICAgIHRoaXMudW5sb2NrZWRXb3JrZmxvd3MucHVzaChlcS5kZWYud29ya2Zsb3dOYW1lKTtcblxuICAgICAgICAvLyBVbmxvY2sgaGlnaGVyIHN0cmluZyBoYXJtb25pY3MgYXMgZXF1YXRpb25zIGFyZSBjb2xsZWN0ZWRcbiAgICAgICAgaWYgKHRoaXMuZXF1YXRpb25zQ29sbGVjdGVkID49IDIpIHRoaXMubWF4SGFybW9uaWNVbmxvY2tlZCA9IE1hdGgubWF4KHRoaXMubWF4SGFybW9uaWNVbmxvY2tlZCwgMik7XG4gICAgICAgIGlmICh0aGlzLmVxdWF0aW9uc0NvbGxlY3RlZCA+PSA0KSB0aGlzLm1heEhhcm1vbmljVW5sb2NrZWQgPSBNYXRoLm1heCh0aGlzLm1heEhhcm1vbmljVW5sb2NrZWQsIDMpO1xuXG4gICAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdlcXVhdGlvbicpO1xuICAgICAgICB0aGlzLmJ1cnN0UGFydGljbGVzKGVxLnNwcml0ZS54LCBlcS5zcHJpdGUueSwgMHhmZmJlNGQsIDI4KTtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigyMCk7XG4gICAgICAgIHRoaXMuaHVkLnNob3dCYW5uZXIoYEVRVUFUSU9OOiAke2VxLmRlZi5mb3JtdWxhfSBcdTAwQjcgJHtlcS5kZWYudW5sb2NrVGl0bGV9IWAsIGZhbHNlLCAzMDAwKTtcblxuICAgICAgICBpZiAodGhpcy5lcXVhdGlvbnNDb2xsZWN0ZWQgPT09IDMpIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCdyZWFsX3dvcmxkX2V4cGVyaW1lbnRzJywgdHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXaXNwcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB3IG9mIHRoaXMud2lzcHMpIHtcbiAgICAgIHcuc3ByaXRlLnggKz0gdy5kaXIgKiB3LnNwZWVkICogZHQ7XG4gICAgICB3LnNwcml0ZS55ID0gdy5vcmlnaW5ZICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMyArIHcub3JpZ2luWCAqIDAuMDEpICogMTY7XG5cbiAgICAgIGlmICh3LnNwcml0ZS54IDwgdy5vcmlnaW5YIC0gdy5wYXRyb2xXaWR0aCAvIDIpIHtcbiAgICAgICAgdy5kaXIgPSAxO1xuICAgICAgICB3LnNwcml0ZS5zZXRGbGlwWCh0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAody5zcHJpdGUueCA+IHcub3JpZ2luWCArIHcucGF0cm9sV2lkdGggLyAyKSB7XG4gICAgICAgIHcuZGlyID0gLTE7XG4gICAgICAgIHcuc3ByaXRlLnNldEZsaXBYKGZhbHNlKTtcbiAgICAgIH1cblxuICAgICAgdy5zdXJnZUNvb2xkb3duIC09IGR0O1xuICAgICAgaWYgKHcuc3VyZ2VDb29sZG93biA8PSAwICYmICF3LnN1cmdpbmcpIHtcbiAgICAgICAgdy5zdXJnaW5nID0gdHJ1ZTtcbiAgICAgICAgdy5zdXJnZUNvb2xkb3duID0gMy41ICsgTWF0aC5yYW5kb20oKSAqIDI7XG4gICAgICAgIGlmICh0aGlzLmFuaW1zLmV4aXN0cygnd2lzcF9zdXJnZScpKSB7XG4gICAgICAgICAgdy5zcHJpdGUucGxheSgnd2lzcF9zdXJnZScpO1xuICAgICAgICAgIHcuc3ByaXRlLm9uY2UoJ2FuaW1hdGlvbmNvbXBsZXRlJywgKCkgPT4ge1xuICAgICAgICAgICAgdy5zdXJnaW5nID0gZmFsc2U7XG4gICAgICAgICAgICBpZiAodGhpcy5hbmltcy5leGlzdHMoJ3dpc3BfaG92ZXInKSkgdy5zcHJpdGUucGxheSgnd2lzcF9ob3ZlcicpO1xuICAgICAgICAgIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHcuc3VyZ2luZyA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGNvbGxpc2lvbiB3aXRoIHBsYXllclxuICAgICAgaWYgKHRoaXMuaW52dWxuVGltZXIgPD0gMCkge1xuICAgICAgICBjb25zdCBkID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih0aGlzLnBsYXllci54LCB0aGlzLnBsYXllci55IC0gNDQsIHcuc3ByaXRlLngsIHcuc3ByaXRlLnkpO1xuICAgICAgICBpZiAoZCA8IDQ0KSB7XG4gICAgICAgICAgdGhpcy5oaXRQbGF5ZXJCeVF1YW50dW1IYXphcmQody5zcHJpdGUueCwgJ1F1YW50dW0gQW5vbWFseSBidW1wISBTdGFiaWxpdHkgLTEwJScpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQcm9iYWJpbGl0eVdhdmVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTcGF3biByb2xsaW5nIHByb2JhYmlsaXR5IHdhdmVzIG9uY2UgcGxheWVyIHBhc3NlcyB0dXRvcmlhbCBhcmVhXG4gICAgaWYgKHRoaXMucGxheWVyLnggPiA5NTApIHtcbiAgICAgIHRoaXMud2F2ZVNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy53YXZlU3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMud2F2ZVNwYXduVGltZXIgPSA3LjUgLSB0aGlzLnpvbmVJbmRleCAqIDAuODtcbiAgICAgICAgY29uc3Qgc3Bhd25YID0gTWF0aC5taW4oV09STERfV0lEVEggLSA4MCwgdGhpcy5wbGF5ZXIueCArIDY0MCk7XG4gICAgICAgIHRoaXMucHJvYldhdmVzLnB1c2goe1xuICAgICAgICAgIHg6IHNwYXduWCxcbiAgICAgICAgICB5OiBHUk9VTkRfWSAtIDU2LFxuICAgICAgICAgIHdpZHRoOiA0NCxcbiAgICAgICAgICBoZWlnaHQ6IDExMixcbiAgICAgICAgICBzcGVlZDogMjM1ICsgdGhpcy56b25lSW5kZXggKiAyNCxcbiAgICAgICAgICBwaGFzZTogMCxcbiAgICAgICAgICBhY3RpdmU6IHRydWUsXG4gICAgICAgICAgaGl0UGxheWVyQ29vbGRvd246IDAsXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmh1ZC5zaG93QmFubmVyKCdcdTI2QTAgUVVBTlRVTSBUSURFIFBST0JBQklMSVRZIFdBVkUgSU5DT01JTkcgXHUyMDE0IEpVTVAhJywgdHJ1ZSwgMjAwMCk7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ3Byb2JhYmlsaXR5X3dhdmVzJywgdHJ1ZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCB3YXZlIG9mIHRoaXMucHJvYldhdmVzKSB7XG4gICAgICBpZiAoIXdhdmUuYWN0aXZlKSBjb250aW51ZTtcbiAgICAgIHdhdmUueCAtPSB3YXZlLnNwZWVkICogZHQ7XG4gICAgICB3YXZlLnBoYXNlICs9IGR0ICogODtcbiAgICAgIGlmICh3YXZlLmhpdFBsYXllckNvb2xkb3duID4gMCkgd2F2ZS5oaXRQbGF5ZXJDb29sZG93biAtPSBkdDtcblxuICAgICAgaWYgKHdhdmUueCA8IHRoaXMucGxheWVyLnggLSA3NTAgfHwgd2F2ZS54IDwgLTgwKSB7XG4gICAgICAgIHdhdmUuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBzY3JhbWJsaW5nIHVuc2hpZWxkZWQgc3BpbiBub2Rlc1xuICAgICAgZm9yIChjb25zdCBuIG9mIHRoaXMuc3Bpbk5vZGVzKSB7XG4gICAgICAgIGlmIChuLmxpbmtlZCAmJiAhbi5zaGllbGRlZCAmJiBuLnNjcmFtYmxlZFRpbWVyIDw9IDApIHtcbiAgICAgICAgICBpZiAoTWF0aC5hYnMod2F2ZS54IC0gbi5kZWYueCkgPCAyOCAmJiBNYXRoLmFicyh3YXZlLnkgLSBuLmRlZi55KSA8IDk1KSB7XG4gICAgICAgICAgICBuLmxpbmtlZCA9IGZhbHNlO1xuICAgICAgICAgICAgbi5zY3JhbWJsZWRUaW1lciA9IDMuNTtcbiAgICAgICAgICAgIHRoaXMuYnVyc3RQYXJ0aWNsZXMobi5kZWYueCwgbi5kZWYueSwgMHhmNDY2ZDgsIDE4KTtcbiAgICAgICAgICAgIHRoaXMuaHVkLnNob3dCYW5uZXIoJ1Byb2JhYmlsaXR5IFdhdmUgc2NyYW1ibGVkIGFuIHVuc2hpZWxkZWQgU3BpbiBOb2RlIScsIHRydWUsIDE5MDApO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBwbGF5ZXIgaGl0IChqdW1wIG92ZXIgd2F2ZSB0byBkb2RnZSEpXG4gICAgICBpZiAod2F2ZS5oaXRQbGF5ZXJDb29sZG93biA8PSAwICYmIHRoaXMuaW52dWxuVGltZXIgPD0gMCkge1xuICAgICAgICBjb25zdCBkeCA9IE1hdGguYWJzKHRoaXMucGxheWVyLnggLSB3YXZlLngpO1xuICAgICAgICBjb25zdCBwbGF5ZXJCb3R0b20gPSB0aGlzLnBsYXllci55O1xuICAgICAgICBjb25zdCB3YXZlVG9wID0gd2F2ZS55IC0gd2F2ZS5oZWlnaHQgLyAyICsgMTI7XG4gICAgICAgIGlmIChkeCA8IDI4ICYmIHBsYXllckJvdHRvbSA+IHdhdmVUb3ApIHtcbiAgICAgICAgICB3YXZlLmhpdFBsYXllckNvb2xkb3duID0gMS4wO1xuICAgICAgICAgIHRoaXMuaGl0UGxheWVyQnlRdWFudHVtSGF6YXJkKHdhdmUueCwgJ0hpdCBieSBQcm9iYWJpbGl0eSBXYXZlISBKdW1wIG92ZXIgcm9sbGluZyB0aWRlcyEnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRpY2sgc2NyYW1ibGVkIHRpbWVyc1xuICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLnNwaW5Ob2Rlcykge1xuICAgICAgaWYgKG4uc2NyYW1ibGVkVGltZXIgPiAwKSB7XG4gICAgICAgIG4uc2NyYW1ibGVkVGltZXIgPSBNYXRoLm1heCgwLCBuLnNjcmFtYmxlZFRpbWVyIC0gZHQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucHJvYldhdmVzID0gdGhpcy5wcm9iV2F2ZXMuZmlsdGVyKCh3KSA9PiB3LmFjdGl2ZSk7XG4gIH1cblxuICBwcml2YXRlIGhpdFBsYXllckJ5UXVhbnR1bUhhemFyZChoYXphcmRYOiBudW1iZXIsIG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5odXJ0VGltZXIgPSAwLjQyO1xuICAgIHRoaXMuaW52dWxuVGltZXIgPSAxLjI1O1xuICAgIHRoaXMucGxheVBsYXllckFuaW0oJ3BoeXNpY2lzdF9odXJ0JywgZmFsc2UpO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd3YXZlX2hpdCcpO1xuICAgIHRoaXMuYnVyc3RQYXJ0aWNsZXModGhpcy5wbGF5ZXIueCwgdGhpcy5wbGF5ZXIueSAtIDQ0LCAweGY0NjZkOCwgMjApO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMzUpO1xuXG4gICAgY29uc3QgYm9keSA9IHRoaXMucGxheWVyLmJvZHkgYXMgUGhhc2VyLlBoeXNpY3MuQXJjYWRlLkJvZHk7XG4gICAgY29uc3Qga25vY2tEaXIgPSB0aGlzLnBsYXllci54IDwgaGF6YXJkWCA/IC0xIDogMTtcbiAgICBib2R5LnNldFZlbG9jaXR5KGtub2NrRGlyICogMjEwLCAtMjQwKTtcblxuICAgIC8vIFBoYXNlciA0IHNhZmUgZmlsbCB0aW50IGZsYXNoXG4gICAgdGhpcy5wbGF5ZXIuc2V0VGludCgweGZmNjZjYykuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5GSUxMKTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMTQwLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5wbGF5ZXIgJiYgdGhpcy5wbGF5ZXIuYWN0aXZlKSB7XG4gICAgICAgIHRoaXMucGxheWVyLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5hcHBseVN0YWJpbGl0eURlbHRhKC0xMSk7XG4gICAgdGhpcy5iYWxhbmNlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5iYWxhbmNlICsgMTQsIC0xMDAsIDEwMCk7XG4gICAgdGhpcy5odWQuc2hvd0Jhbm5lcihtc2csIHRydWUsIDE4MDApO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVab25lQW5kU2NhbGUoKTogdm9pZCB7XG4gICAgbGV0IG5ld1pvbmUgPSAwO1xuICAgIGZvciAoY29uc3QgeiBvZiBaT05FUykge1xuICAgICAgaWYgKHRoaXMucGxheWVyLnggPj0gei5zdGFydFgpIHtcbiAgICAgICAgbmV3Wm9uZSA9IHouaW5kZXg7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChuZXdab25lICE9PSB0aGlzLnpvbmVJbmRleCkge1xuICAgICAgdGhpcy56b25lSW5kZXggPSBuZXdab25lO1xuICAgICAgY29uc3QgaW5mbyA9IFpPTkVTW25ld1pvbmVdO1xuICAgICAgdGhpcy5odWQuc2hvd0Jhbm5lcihgJHtpbmZvLm5hbWV9IFx1MDBCNyBTQ0FMRSAke2luZm8uc2NhbGVMYWJlbH1gLCBmYWxzZSwgMjYwMCk7XG4gICAgICBpZiAobmV3Wm9uZSA9PT0gMykge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCdwbGFuY2tfbGVuZ3RoJywgdHJ1ZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCYWxhbmNlQW5kU3RhYmlsaXR5KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBEZWVwZXIgem9uZXMgZ2VudGx5IHB1c2ggZXF1YXRpb25zIG91dCBvZiBiYWxhbmNlIHRvd2FyZCBxdWFudHVtIGZvYW0gY2hhb3MgdW5sZXNzIHN0YWJpbGl6ZWRcbiAgICBjb25zdCBkcmlmdCA9ICgwLjggKyB0aGlzLnpvbmVJbmRleCAqIDAuOSkgKiBkdDtcbiAgICBjb25zdCB1bnN0YWJpbGl6ZWRSaWZ0cyA9IHRoaXMuc3RyaW5nUmlmdHMuZmlsdGVyKChyKSA9PiAhci5zdGFiaWxpemVkKS5sZW5ndGg7XG4gICAgaWYgKHVuc3RhYmlsaXplZFJpZnRzID4gMCkge1xuICAgICAgdGhpcy5iYWxhbmNlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5iYWxhbmNlICsgZHJpZnQgKiAodGhpcy56b25lSW5kZXggPj0gMiA/IDEuMTUgOiAwLjQpLCAtMTAwLCAxMDApO1xuICAgIH1cblxuICAgIC8vIElmIHNldmVyZWx5IG91dCBvZiBiYWxhbmNlICh8YmFsYW5jZXwgPiA2MiksIHN0YWJpbGl0eSBzbG93bHkgZHJhaW5zIGZyb20gaW5maW5pdHkgc3VyZ2VzXG4gICAgaWYgKE1hdGguYWJzKHRoaXMuYmFsYW5jZSkgPiA2Mikge1xuICAgICAgdGhpcy5hcHBseVN0YWJpbGl0eURlbHRhKC0yLjYgKiBkdCk7XG4gICAgfSBlbHNlIGlmIChNYXRoLmFicyh0aGlzLmJhbGFuY2UpIDw9IDI0KSB7XG4gICAgICAvLyBSZXdhcmQga2VlcGluZyBiYWxhbmNlIG5lYXIgdGhlIHN3ZWV0IHNwb3RcbiAgICAgIHRoaXMuYXBwbHlTdGFiaWxpdHlEZWx0YSgwLjggKiBkdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhYmlsaXR5IDw9IDAgJiYgdGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuZmluaXNoUnVuKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFwcGx5U3RhYmlsaXR5RGVsdGEoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhYmlsaXR5ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5zdGFiaWxpdHkgKyBkZWx0YSwgMCwgMTAwKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tTaW5ndWxhcml0eVZpY3RvcnkoKTogdm9pZCB7XG4gICAgY29uc3QgY29yZU5vZGVzID0gdGhpcy5zcGluTm9kZXMuZmlsdGVyKChuKSA9PiBuLmRlZi5jbHVzdGVySWQgPT09ICdjbHVzdGVyX2NvcmUnKTtcbiAgICBjb25zdCBjb3JlUmlmdCA9IHRoaXMuc3RyaW5nUmlmdHMuZmluZCgocikgPT4gci5kZWYuaWQgPT09ICdyX2NvcmUnKTtcbiAgICBjb25zdCBhbGxDb3JlTm9kZXNMaW5rZWQgPSBjb3JlTm9kZXMuZXZlcnkoKG4pID0+IG4ubGlua2VkKTtcbiAgICBjb25zdCBjb3JlU3RyaW5nVHVuZWQgPSBCb29sZWFuKGNvcmVSaWZ0Py5zdGFiaWxpemVkKTtcblxuICAgIGlmIChhbGxDb3JlTm9kZXNMaW5rZWQgJiYgY29yZVN0cmluZ1R1bmVkICYmICF0aGlzLnNpbmd1bGFyaXR5VGFtZWQpIHtcbiAgICAgIHRoaXMuc2luZ3VsYXJpdHlUYW1lZCA9IHRydWU7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDAgKyBNYXRoLnJvdW5kKHRoaXMuc3RhYmlsaXR5ICogNSk7XG4gICAgICB0aGlzLmJhbGFuY2UgPSAwO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3N1cmdlX2NsZWFyJywgeyB2b2x1bWU6IDAuOTUgfSk7XG4gICAgICB0aGlzLmJ1cnN0UGFydGljbGVzKFNJTkdVTEFSSVRZX0NPUkVfUE9TLngsIFNJTkdVTEFSSVRZX0NPUkVfUE9TLnksIDB4NGVmZmI4LCA1MCk7XG4gICAgICB0aGlzLmJ1cnN0UGFydGljbGVzKFNJTkdVTEFSSVRZX0NPUkVfUE9TLngsIFNJTkdVTEFSSVRZX0NPUkVfUE9TLnksIDB4ZmZiZTRkLCA0MCk7XG4gICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoNjUwLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuZmluaXNoUnVuKHRydWUpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFJ1bih2aWN0b3J5OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gdmljdG9yeSA/ICd2aWN0b3J5JyA6ICdnYW1lb3Zlcic7XG4gICAgcmVjb3JkUnVuUmVzdWx0KHRoaXMuc2NvcmUsIHRoaXMuc3RhYmlsaXR5LCB2aWN0b3J5KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB0aGlzLmh1ZC5zaG93RW5kUmVwb3J0KHtcbiAgICAgIHZpY3RvcnksXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIHN0YWJpbGl0eTogdGhpcy5zdGFiaWxpdHksXG4gICAgICBlcXVhdGlvbnNDb2xsZWN0ZWQ6IHRoaXMuZXF1YXRpb25zQ29sbGVjdGVkLFxuICAgICAgdG90YWxFcXVhdGlvbnM6IEVRVUFUSU9OUy5sZW5ndGgsXG4gICAgICB3b3JrZmxvd3M6IFsuLi5uZXcgU2V0KHRoaXMudW5sb2NrZWRXb3JrZmxvd3MpXSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xpbmtzQW5kUmlmdHMoKTogdm9pZCB7XG4gICAgY29uc3QgZ2Z4ID0gdGhpcy5saW5rR2Z4O1xuICAgIGdmeC5jbGVhcigpO1xuXG4gICAgLy8gMS4gRHJhdyBMUUcgU3BpbiBOZXR3b3JrIGNsdXN0ZXIgbGlua3NcbiAgICBjb25zdCBjbHVzdGVycyA9IG5ldyBNYXA8c3RyaW5nLCBTcGluTm9kZVJ1bnRpbWVbXT4oKTtcbiAgICBmb3IgKGNvbnN0IG4gb2YgdGhpcy5zcGluTm9kZXMpIHtcbiAgICAgIG4ucHVsc2VQaGFzZSArPSAwLjA1O1xuICAgICAgY29uc3QgbGlzdCA9IGNsdXN0ZXJzLmdldChuLmRlZi5jbHVzdGVySWQpID8/IFtdO1xuICAgICAgbGlzdC5wdXNoKG4pO1xuICAgICAgY2x1c3RlcnMuc2V0KG4uZGVmLmNsdXN0ZXJJZCwgbGlzdCk7XG5cbiAgICAgIC8vIFZpc3VhbCBzdGF0ZSBvbiBub2RlIHNwcml0ZVxuICAgICAgaWYgKG4uc2NyYW1ibGVkVGltZXIgPiAwKSB7XG4gICAgICAgIG4uc3ByaXRlLnNldFRpbnQoMHhmNDY2ZDgpO1xuICAgICAgfSBlbHNlIGlmIChuLnNoaWVsZGVkKSB7XG4gICAgICAgIG4uc3ByaXRlLnNldFRpbnQoMHg2ZmZmYzYpO1xuICAgICAgfSBlbHNlIGlmIChuLmxpbmtlZCkge1xuICAgICAgICBuLnNwcml0ZS5zZXRUaW50KDB4NGRlOGZmKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG4uc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgfVxuICAgICAgY29uc3Qgc2NhbGVQdWxzZSA9IDEgKyBNYXRoLnNpbihuLnB1bHNlUGhhc2UpICogMC4wNTtcbiAgICAgIG4uc3ByaXRlLnNldERpc3BsYXlTaXplKDU0ICogc2NhbGVQdWxzZSwgNTQgKiBzY2FsZVB1bHNlKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IFssIG5vZGVzXSBvZiBjbHVzdGVycykge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBub2Rlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBmb3IgKGxldCBqID0gaSArIDE7IGogPCBub2Rlcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgIGNvbnN0IGEgPSBub2Rlc1tpXTtcbiAgICAgICAgICBjb25zdCBiID0gbm9kZXNbal07XG4gICAgICAgICAgaWYgKGEubGlua2VkICYmIGIubGlua2VkKSB7XG4gICAgICAgICAgICBjb25zdCBjb2xvciA9IGEuc2hpZWxkZWQgJiYgYi5zaGllbGRlZCA/IDB4NGVmZmI4IDogMHg0ZGU4ZmY7XG4gICAgICAgICAgICBnZngubGluZVN0eWxlKDUsIGNvbG9yLCAwLjM1KTtcbiAgICAgICAgICAgIGdmeC5saW5lQmV0d2VlbihhLmRlZi54LCBhLmRlZi55LCBiLmRlZi54LCBiLmRlZi55KTtcbiAgICAgICAgICAgIGdmeC5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuOSk7XG4gICAgICAgICAgICBnZngubGluZUJldHdlZW4oYS5kZWYueCwgYS5kZWYueSwgYi5kZWYueCwgYi5kZWYueSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIFN1YnRsZSBkYXNoZWQgZ3VpZGUgc2hvd2luZyBwb3RlbnRpYWwgTFFHIGxhdHRpY2UgYm9uZFxuICAgICAgICAgICAgZ2Z4LmxpbmVTdHlsZSgxLjUsIDB4NGRlOGZmLCAwLjIyKTtcbiAgICAgICAgICAgIGdmeC5saW5lQmV0d2VlbihhLmRlZi54LCBhLmRlZi55LCBiLmRlZi54LCBiLmRlZi55KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBEcmF3IFN0cmluZyBUaGVvcnkgMUQgVmlicmF0aW5nIFN0cmluZ3Mgb3ZlciBJbmZpbml0eSBSaWZ0c1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnN0cmluZ1JpZnRzKSB7XG4gICAgICByLnBoYXNlICs9IDAuMTtcbiAgICAgIGNvbnN0IHgwID0gci5kZWYueCAtIDU4O1xuICAgICAgY29uc3QgeDEgPSByLmRlZi54ICsgNTg7XG4gICAgICBjb25zdCB5TWlkID0gci5kZWYueTtcbiAgICAgIGNvbnN0IGNvbG9yID0gci5zdGFiaWxpemVkID8gMHg0ZWZmYjggOiByLmN1cnJlbnRIYXJtb25pYyA+IDAgPyAweGZmYmU0ZCA6IDB4ZjQ2NmQ4O1xuXG4gICAgICAvLyBBbmNob3IgcGluc1xuICAgICAgZ2Z4LmZpbGxTdHlsZShjb2xvciwgMC45KTtcbiAgICAgIGdmeC5maWxsQ2lyY2xlKHgwLCB5TWlkLCA1KTtcbiAgICAgIGdmeC5maWxsQ2lyY2xlKHgxLCB5TWlkLCA1KTtcblxuICAgICAgLy8gVmlicmF0aW5nIDFEIHN0cmluZyBzdGFuZGluZyB3YXZlXG4gICAgICBnZngubGluZVN0eWxlKDQsIGNvbG9yLCAwLjM1KTtcbiAgICAgIHRoaXMuc3Ryb2tlVmlicmF0aW5nU3RyaW5nKGdmeCwgeDAsIHgxLCB5TWlkLCByKTtcbiAgICAgIGdmeC5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuOTIpO1xuICAgICAgdGhpcy5zdHJva2VWaWJyYXRpbmdTdHJpbmcoZ2Z4LCB4MCwgeDEsIHlNaWQsIHIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Ryb2tlVmlicmF0aW5nU3RyaW5nKFxuICAgIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHgwOiBudW1iZXIsXG4gICAgeDE6IG51bWJlcixcbiAgICB5TWlkOiBudW1iZXIsXG4gICAgcjogU3RyaW5nUmlmdFJ1bnRpbWUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHNlZ3MgPSAyODtcbiAgICBjb25zdCBoYXJtb25pYyA9IHIuY3VycmVudEhhcm1vbmljID4gMCA/IHIuY3VycmVudEhhcm1vbmljIDogMTtcbiAgICBnZnguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2VnczsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHNlZ3M7XG4gICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHgwLCB4MSwgdCk7XG4gICAgICBjb25zdCBlbnZlbG9wZSA9IE1hdGguc2luKE1hdGguUEkgKiB0KTtcbiAgICAgIGxldCB5T2ZmID0gMDtcbiAgICAgIGlmIChyLmN1cnJlbnRIYXJtb25pYyA9PT0gMCkge1xuICAgICAgICAvLyBDaGFvdGljIGluZmluaXR5IHNwaWtlXG4gICAgICAgIHlPZmYgPSBlbnZlbG9wZSAqIChNYXRoLnNpbih0ICogMTggKyByLnBoYXNlICogMi40KSAqIDE4ICsgTWF0aC5jb3ModCAqIDMxIC0gci5waGFzZSAqIDMpICogOSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBDbGVhbiBoYXJtb25pYyBzdGFuZGluZyB3YXZlICgxc3QsIDJuZCwgb3IgM3JkIG92ZXJ0b25lKVxuICAgICAgICB5T2ZmID0gTWF0aC5zaW4oTWF0aC5QSSAqIGhhcm1vbmljICogdCkgKiBNYXRoLnNpbihyLnBoYXNlICogMS42KSAqIChyLnN0YWJpbGl6ZWQgPyAxNSA6IDIyKTtcbiAgICAgIH1cbiAgICAgIGlmIChpID09PSAwKSBnZngubW92ZVRvKHgsIHlNaWQgKyB5T2ZmKTtcbiAgICAgIGVsc2UgZ2Z4LmxpbmVUbyh4LCB5TWlkICsgeU9mZik7XG4gICAgfVxuICAgIGdmeC5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQcm9iYWJpbGl0eVdhdmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGdmeCA9IHRoaXMud2F2ZUdmeDtcbiAgICBnZnguY2xlYXIoKTtcblxuICAgIGZvciAoY29uc3QgdyBvZiB0aGlzLnByb2JXYXZlcykge1xuICAgICAgaWYgKCF3LmFjdGl2ZSkgY29udGludWU7XG4gICAgICAvLyBHbG93aW5nIHZpb2xldC1jeWFuIHJvbGxpbmcgcHJvYmFiaWxpdHkgdGlkZSBjcmVzdFxuICAgICAgZ2Z4LmZpbGxTdHlsZSgweGI5NGRmZiwgMC4yNCk7XG4gICAgICBnZnguZmlsbFJvdW5kZWRSZWN0KHcueCAtIHcud2lkdGggLyAyLCB3LnkgLSB3LmhlaWdodCAvIDIsIHcud2lkdGgsIHcuaGVpZ2h0LCAxNCk7XG5cbiAgICAgIGdmeC5saW5lU3R5bGUoMywgMHhmNDY2ZDgsIDAuOSk7XG4gICAgICBnZnguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzdGVwcyA9IDE4O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0eSA9IGkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgcHkgPSB3LnkgLSB3LmhlaWdodCAvIDIgKyB0eSAqIHcuaGVpZ2h0O1xuICAgICAgICBjb25zdCBweCA9IHcueCArIE1hdGguc2luKHR5ICogTWF0aC5QSSAqIDMgKyB3LnBoYXNlKSAqIDE0O1xuICAgICAgICBpZiAoaSA9PT0gMCkgZ2Z4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGdmeC5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidXJzdFBhcnRpY2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgdGludDogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmVtaXR0ZXIpIHJldHVybjtcbiAgICB0aGlzLmVtaXR0ZXIuc2V0UGFydGljbGVUaW50KHRpbnQpO1xuICAgIHRoaXMuZW1pdHRlci5leHBsb2RlKGNvdW50LCB4LCB5KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGJvZHkgPSB0aGlzLnBsYXllcj8uYm9keSBhcyBQaGFzZXIuUGh5c2ljcy5BcmNhZGUuQm9keSB8IHVuZGVmaW5lZDtcbiAgICBjb25zdCB6b25lID0gWk9ORVNbdGhpcy56b25lSW5kZXhdID8/IFpPTkVTWzBdO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuTW9kZSxcbiAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBzdGFiaWxpdHk6IE1hdGgucm91bmQodGhpcy5zdGFiaWxpdHkpLFxuICAgICAgYmFsYW5jZTogTWF0aC5yb3VuZCh0aGlzLmJhbGFuY2UpLFxuICAgICAgdGhlb3J5TW9kZTogdGhpcy50aGVvcnlNb2RlLFxuICAgICAgZXF1YXRpb25zQ29sbGVjdGVkOiB0aGlzLmVxdWF0aW9uc0NvbGxlY3RlZCxcbiAgICAgIHRvdGFsRXF1YXRpb25zOiBFUVVBVElPTlMubGVuZ3RoLFxuICAgICAgbWF4SGFybW9uaWNVbmxvY2tlZDogdGhpcy5tYXhIYXJtb25pY1VubG9ja2VkLFxuICAgICAgem9uZUluZGV4OiB0aGlzLnpvbmVJbmRleCxcbiAgICAgIHNjYWxlTGFiZWw6IHpvbmUuc2NhbGVMYWJlbCxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBzaW5ndWxhcml0eVRhbWVkOiB0aGlzLnNpbmd1bGFyaXR5VGFtZWQsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLnBsYXllcj8ueCA/PyAwKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLnBsYXllcj8ueSA/PyAwKSxcbiAgICAgICAgdng6IE1hdGgucm91bmQoYm9keT8udmVsb2NpdHkueCA/PyAwKSxcbiAgICAgICAgdnk6IE1hdGgucm91bmQoYm9keT8udmVsb2NpdHkueSA/PyAwKSxcbiAgICAgICAgb25Hcm91bmQ6IEJvb2xlYW4oYm9keT8uYmxvY2tlZC5kb3duIHx8IGJvZHk/LnRvdWNoaW5nLmRvd24pLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLmdldFNuYXBzaG90KCk7XG4gICAgdGhpcy5odWQuc3luY1N0YXRlKHNuYXApO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzbmFwO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5nZXRTbmFwc2hvdCgpLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkQnlNb2RhbCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkQnlNb2RhbCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIHNldFRoZW9yeTogKG1vZGU6IFRoZW9yeU1vZGUpID0+IHRoaXMuc2V0VGhlb3J5KG1vZGUpLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRFbnRyeSwgQ29uY2VwdElkLCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdEVudHJ5PiA9IHtcbiAgc21vb3RoX3ZzX3F1YW50dW06IHtcbiAgICBpZDogJ3Ntb290aF92c19xdWFudHVtJyxcbiAgICB0YWc6ICdDT1JFIE1ZU1RFUlknLFxuICAgIHRlcm06ICdHZW5lcmFsIFJlbGF0aXZpdHkgdnMuIFF1YW50dW0gTWVjaGFuaWNzJyxcbiAgICB0aXRsZTogJ1Ntb290aCBGYWJyaWMgdnMuIEppdHRlcnkgUGFja2V0cycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0dlbmVyYWwgUmVsYXRpdml0eSB0cmVhdHMgc3BhY2UgYW5kIHRpbWUgbGlrZSBhIHNpbGt5LXNtb290aCBzdHJldGNoeSB0cmFtcG9saW5lIGJlbnQgYnkgZ3Jhdml0eS4gUXVhbnR1bSBNZWNoYW5pY3MgdHJlYXRzIHRpbnkgcGFydGljbGVzIGxpa2Ugaml0dGVyeSwgbGVhcGluZyBwYWNrZXRzIG9mIHByb2JhYmlsaXR5LiBJbnNpZGUgYSBibGFjayBob2xlIGNvcmUsIGJvdGggcnVsZXMgY29sbGlkZSBhbmQgcHJvZHVjZSBpbXBvc3NpYmxlIGluZmluaXRpZXMhJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ0dQUyBzYXRlbGxpdGVzIGFscmVhZHkgdXNlIEdlbmVyYWwgUmVsYXRpdml0eSBmb3IgdGltZSBwcmVjaXNpb24gYW5kIFF1YW50dW0gTWVjaGFuaWNzIGZvciBhdG9taWMgY2xvY2tzXHUyMDE0c2NpZW50aXN0cyBhcmUgc2VhcmNoaW5nIGZvciBvbmUgdW5pZmllZCBcIlRoZW9yeSBvZiBFdmVyeXRoaW5nXCIgdGhhdCBjb25uZWN0cyBib3RoLicsXG4gIH0sXG4gIHNwaW5fbmV0d29ya3M6IHtcbiAgICBpZDogJ3NwaW5fbmV0d29ya3MnLFxuICAgIHRhZzogJ1RIRU9SWSAxIFx1MDBCNyBMUUcnLFxuICAgIHRlcm06ICdMb29wIFF1YW50dW0gR3Jhdml0eSAmIFNwaW4gTmV0d29ya3MnLFxuICAgIHRpdGxlOiAnUGl4ZWxzIG9mIFNwYWNldGltZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0xvb3AgUXVhbnR1bSBHcmF2aXR5IChMUUcpIHN1Z2dlc3RzIHNwYWNlIGlzIG5vdCBpbmZpbml0ZWx5IHNtb290aFx1MjAxNHpvb20gaW4gZmFyIGVub3VnaCBhbmQgaXQgaXMgbWFkZSBvZiB0aW55IGluZGl2aXNpYmxlIGJ1aWxkaW5nIGJsb2NrcyBjb25uZWN0ZWQgaW4gYSBnZW9tZXRyaWMgd2ViIGNhbGxlZCBhIFNwaW4gTmV0d29yay4gQmVjYXVzZSBzcGFjZSBoYXMgYSBtaW5pbXVtIHBpeGVsIHNpemUsIGdyYXZpdHkgY2FuIG5ldmVyIGNydXNoIGRvd24gdG8gYW4gaW5maW5pdGUgcG9pbnQhJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ0FzdHJvcGh5c2ljaXN0cyBzdHVkeSBnYW1tYS1yYXkgYnVyc3RzIGZyb20gZGlzdGFudCBnYWxheGllcyB1c2luZyBzcGFjZSB0ZWxlc2NvcGVzIHRvIGNoZWNrIGlmIHVsdHJhLWhpZ2gtZW5lcmd5IGxpZ2h0IHRyYXZlbHMgc2xpZ2h0bHkgZGlmZmVyZW50bHkgYWNyb3NzIFwicGl4ZWxhdGVkXCIgc3BhY2V0aW1lLicsXG4gIH0sXG4gIHZpYnJhdGluZ19zdHJpbmdzOiB7XG4gICAgaWQ6ICd2aWJyYXRpbmdfc3RyaW5ncycsXG4gICAgdGFnOiAnVEhFT1JZIDIgXHUwMEI3IFNUUklORyBUSEVPUlknLFxuICAgIHRlcm06ICdTdHJpbmcgVGhlb3J5ICgxRCBWaWJyYXRpbmcgU3RyaW5ncyknLFxuICAgIHRpdGxlOiAnQ29zbWljIE11c2ljYWwgSGFybW9uaWNzJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnU3RyaW5nIFRoZW9yeSByZXBsYWNlcyB6ZXJvLXNpemUgcG9pbnQgcGFydGljbGVzIHdpdGggdW5pbWFnaW5hYmx5IHRpbnkgdmlicmF0aW5nIDFEIGxvb3BzIG9mIGVuZXJneVx1MjAxNGxpa2UgbWljcm9zY29waWMgZ3VpdGFyIHN0cmluZ3MuIERpZmZlcmVudCB2aWJyYXRpb24gZnJlcXVlbmNpZXMgKGhhcm1vbmljcykgY3JlYXRlIGRpZmZlcmVudCBwYXJ0aWNsZXMsIGluY2x1ZGluZyB0aGUgZ3Jhdml0b24sIHNtb290aGluZyBvdXQgdmlvbGVudCBibGFjay1ob2xlIGluZmluaXRpZXMuJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ1BoeXNpY2lzdHMgYXQgcGFydGljbGUgY29sbGlkZXJzIGxpa2UgQ0VSTlxcJ3MgTGFyZ2UgSGFkcm9uIENvbGxpZGVyIHNlYXJjaCBmb3IgdGlueSBzaWduYXR1cmVzIG9mIGV4dHJhIGRpbWVuc2lvbnMgYW5kIHBhcnRuZXIgcGFydGljbGVzIHByZWRpY3RlZCBieSBzdHJpbmcgbW9kZWxzLicsXG4gIH0sXG4gIHByb2JhYmlsaXR5X3dhdmVzOiB7XG4gICAgaWQ6ICdwcm9iYWJpbGl0eV93YXZlcycsXG4gICAgdGFnOiAnUVVBTlRVTSBIQVpBUkQnLFxuICAgIHRlcm06ICdRdWFudHVtIFByb2JhYmlsaXR5IFdhdmVzJyxcbiAgICB0aXRsZTogJ1JvbGxpbmcgUXVhbnR1bSBUaWRlcycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0F0IHN1YmF0b21pYyBzY2FsZXMsIHBhcnRpY2xlcyBhY3QgbGlrZSBzcHJlYWRpbmcgcmlwcGxlcyBvZiBwcm9iYWJpbGl0eVx1MjAxNGRlc2NyaWJpbmcgd2hlcmUgc29tZXRoaW5nIGlzIGxpa2VseSB0byBiZSBmb3VuZC4gU3Ryb25nIHByb2JhYmlsaXR5IHRpZGVzIGNhbiBzY3JhbWJsZSB1bnNoaWVsZGVkIHF1YW50dW0gbGlua3MhIEp1bXAgb3ZlciB0aGVtIG9yIGNvbXBsZXRlIGEgU3BpbiBOZXR3b3JrIGNsdXN0ZXIgdG8gc2hpZWxkIHlvdXIgbm9kZXMuJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ1F1YW50dW0gZW5naW5lZXJzIHVzZSBlcnJvci1jb3JyZWN0aW5nIGxhdHRpY2VzIGluIHJlYWwgcXVhbnR1bSBjb21wdXRlcnMgdG8gcHJvdGVjdCBkZWxpY2F0ZSBxdWJpdHMgZnJvbSBlbnZpcm9ubWVudGFsIHdhdmUgbm9pc2VcdTIwMTRqdXN0IGxpa2UgeW91ciBTcGluLUZvYW0gU2hpZWxkcyEnLFxuICB9LFxuICBwbGFuY2tfbGVuZ3RoOiB7XG4gICAgaWQ6ICdwbGFuY2tfbGVuZ3RoJyxcbiAgICB0YWc6ICdFWFRSRU1FIFNDQUxFJyxcbiAgICB0ZXJtOiAnUGxhbmNrIExlbmd0aCAoMS42IFx1MDBENyAxMFx1MjA3Qlx1MDBCM1x1MjA3NSBtKScsXG4gICAgdGl0bGU6ICdFbnRlcmluZyB0aGUgUXVhbnR1bSBGb2FtJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnWW91IGhhdmUgem9vbWVkIGRvd24gdG8gdGhlIFBsYW5jayBMZW5ndGg6IDAuMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDE2IG1ldGVycyEgVGhhdCBpcyB0cmlsbGlvbnMgb2YgdHJpbGxpb25zIG9mIHRpbWVzIHNtYWxsZXIgdGhhbiBhIHByb3Rvbi4gSGVyZSwgc21vb3RoIHNwYWNldGltZSBib2lscyBpbnRvIGdsb3dpbmcgZ2VvbWV0cmljIFwicXVhbnR1bSBmb2FtLlwiJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ0NhbGN1bGF0aW5nIHRoZSBQbGFuY2sgTGVuZ3RoIGNvbWJpbmVzIHRocmVlIHVuaXZlcnNhbCBjb25zdGFudHM6IHRoZSBzcGVlZCBvZiBsaWdodCAoYyksIE5ld3RvblxcJ3MgZ3Jhdml0eSBjb25zdGFudCAoRyksIGFuZCBQbGFuY2tcXCdzIHF1YW50dW0gY29uc3RhbnQgKFx1MDEyNykuJyxcbiAgfSxcbiAgcmVhbF93b3JsZF9leHBlcmltZW50czoge1xuICAgIGlkOiAncmVhbF93b3JsZF9leHBlcmltZW50cycsXG4gICAgdGFnOiAnUkVBTC1XT1JMRCBMQUJTJyxcbiAgICB0ZXJtOiAnVGVzdGluZyBRdWFudHVtIEdyYXZpdHknLFxuICAgIHRpdGxlOiAnSG93IFNjaWVudGlzdHMgVGVzdCBCbGFjayBIb2xlIFBoeXNpY3MnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXZSBjYW5ub3QgZmx5IGEgc3BhY2VzaGlwIGludG8gYSBibGFjayBob2xlIGNvcmUsIHNvIHNjaWVudGlzdHMgdGVzdCBjYW5kaWRhdGUgdGhlb3JpZXMgdXNpbmcgY2xldmVyIEVhcnRoLXNpemVkIHRvb2xzOiBsYXNlciBpbnRlcmZlcm9tZXRlcnMgdGhhdCBoZWFyIGJsYWNrIGhvbGUgbWVyZ2VycywgZ2xvYmFsIHJhZGlvIHRlbGVzY29wZXMgdGhhdCBwaG90b2dyYXBoIGV2ZW50IGhvcml6b25zLCBhbmQgc3VwZXJjb21wdXRlciBzaW11bGF0aW9ucy4nLFxuICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAnTElHTyBkZXRlY3RzIHJpcHBsZXMgaW4gc3BhY2V0aW1lIHNtYWxsZXIgdGhhbiAxLzEwLDAwMHRoIG9mIGEgcHJvdG9uXFwncyB3aWR0aCwgd2hpbGUgdGhlIEV2ZW50IEhvcml6b24gVGVsZXNjb3BlIGxpbmtzIHJhZGlvIGRpc2hlcyBhY3Jvc3MgRWFydGggdG8gaW1hZ2UgYmxhY2sgaG9sZSBzaGFkb3dzLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfT1JERVI6IENvbmNlcHRJZFtdID0gW1xuICAnc21vb3RoX3ZzX3F1YW50dW0nLFxuICAncGxhbmNrX2xlbmd0aCcsXG4gICdzcGluX25ldHdvcmtzJyxcbiAgJ3ZpYnJhdGluZ19zdHJpbmdzJyxcbiAgJ3Byb2JhYmlsaXR5X3dhdmVzJyxcbiAgJ3JlYWxfd29ybGRfZXhwZXJpbWVudHMnLFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAnbW92ZScsXG4gICAgZGVza3RvcFRleHQ6ICdNb3ZlIHJpZ2h0IHdpdGggQS9EIG9yIEFycm93IGtleXMgYW5kIHByZXNzIFNwYWNlIHRvIGp1bXAgYWNyb3NzIHRoZSBzcGFjZXRpbWUgZ3JpZC4nLFxuICAgIHRvdWNoVGV4dDogJ0hvbGQgXHUyNUMwIC8gXHUyNUI2IHRvIG1vdmUgcmlnaHQgYW5kIHRhcCBKVU1QIHRvIGxlYXAgYWNyb3NzIHRoZSBzcGFjZXRpbWUgZ3JpZC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdscWcnLFxuICAgIGRlc2t0b3BUZXh0OiAnTW9kZSAxIChMUUcpIGlzIGFjdGl2ZSEgQXBwcm9hY2ggYSBjeWFuIFNwaW4gTm9kZSBhbmQgcHJlc3MgRSAob3IgY2xpY2sgaXQpIHRvIGNvbm5lY3Qgc3BhY2V0aW1lIHBpeGVscy4nLFxuICAgIHRvdWNoVGV4dDogJ0xRRyBtb2RlIGlzIGFjdGl2ZSEgTW92ZSBuZWFyIGEgY3lhbiBTcGluIE5vZGUgYW5kIHRhcCBMSU5LIChvciB0YXAgdGhlIG5vZGUpIHRvIGNvbm5lY3QgcGl4ZWxzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0cmluZycsXG4gICAgZGVza3RvcFRleHQ6ICdQcmVzcyAyIHRvIHN3aXRjaCB0byBTdHJpbmcgVGhlb3J5ISBBcHByb2FjaCB0aGUgYW1iZXIgSW5maW5pdHkgUmlmdCBhbmQgcHJlc3MgRSAob3IgY2xpY2spIHRvIHR1bmUgaXRzIDFEIHN0cmluZyBoYXJtb25pYy4nLFxuICAgIHRvdWNoVGV4dDogJ1RhcCBMUUdcdTIxQzRTVFIgdG8gc3dpdGNoIHRvIFN0cmluZyBUaGVvcnkhIEFwcHJvYWNoIHRoZSBhbWJlciBJbmZpbml0eSBSaWZ0IGFuZCB0YXAgVFVORSAob3IgdGFwIGl0KS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb3JlJyxcbiAgICBkZXNrdG9wVGV4dDogJ0dyZWF0IHdvcmshIENvbGxlY3QgZmxvYXRpbmcgR29sZGVuIEVxdWF0aW9ucyB0byB1bmxvY2sgaGlnaGVyIGhhcm1vbmljcywgZG9kZ2UgcHVycGxlIFByb2JhYmlsaXR5IFdhdmVzLCBhbmQgdGFtZSB0aGUgUGxhbmNrIENvcmUgYWhlYWQhJyxcbiAgICB0b3VjaFRleHQ6ICdBd2Vzb21lISBDb2xsZWN0IEdvbGRlbiBFcXVhdGlvbnMgdG8gdW5sb2NrIGhhcm1vbmljcywganVtcCBvdmVyIFByb2JhYmlsaXR5IFdhdmVzLCBhbmQgdGFtZSB0aGUgUGxhbmNrIENvcmUgYWhlYWQhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBpbnRlcmZhY2UgWm9uZUluZm8ge1xuICBpbmRleDogbnVtYmVyO1xuICBzdGFydFg6IG51bWJlcjtcbiAgbmFtZTogc3RyaW5nO1xuICBzY2FsZUxhYmVsOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBaT05FUzogWm9uZUluZm9bXSA9IFtcbiAgeyBpbmRleDogMCwgc3RhcnRYOiAwLCBuYW1lOiAnRVZFTlQgSE9SSVpPTiBSSU0nLCBzY2FsZUxhYmVsOiAnMTBcdTIwNzQgbScgfSxcbiAgeyBpbmRleDogMSwgc3RhcnRYOiAxMTAwLCBuYW1lOiAnQ1VSVkFUVVJFIFdFTEwnLCBzY2FsZUxhYmVsOiAnMTBcdTIwN0JcdTAwQjlcdTIwNzUgbScgfSxcbiAgeyBpbmRleDogMiwgc3RhcnRYOiAyMjUwLCBuYW1lOiAnSEFSTU9OSUMgRlJPTlRJRVInLCBzY2FsZUxhYmVsOiAnMTBcdTIwN0JcdTAwQjJcdTIwNzggbScgfSxcbiAgeyBpbmRleDogMywgc3RhcnRYOiAzMzUwLCBuYW1lOiAnUExBTkNLIEZPQU0gQ09SRScsIHNjYWxlTGFiZWw6ICcxLjZcdTAwRDcxMFx1MjA3Qlx1MDBCM1x1MjA3NSBtJyB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IEVxdWF0aW9uRGVmLCBQbGF0Zm9ybURlZiwgU3Bpbk5vZGVEZWYsIFN0cmluZ1JpZnREZWYsIFdpc3BEZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBXT1JMRF9XSURUSCA9IDQ0ODA7XG5leHBvcnQgY29uc3QgV09STERfSEVJR0hUID0gNzYwO1xuZXhwb3J0IGNvbnN0IEdST1VORF9ZID0gNjQwO1xuXG5leHBvcnQgY29uc3QgUExBVEZPUk1TOiBQbGF0Zm9ybURlZltdID0gW1xuICAvLyBNYWluIGNvbnRpbnVvdXMgbG93ZXIgZmxvb3IgYnJpZGdlcyBhY3Jvc3MgYWxsIDQgem9uZXMgd2l0aCBzbWFsbCBleGNpdGluZyBnYXBzXG4gIHsgeDogMCwgeTogR1JPVU5EX1ksIHdpZHRoOiA5ODAsIHpvbmU6IDAgfSxcbiAgeyB4OiAxMDYwLCB5OiBHUk9VTkRfWSwgd2lkdGg6IDEwNjAsIHpvbmU6IDEgfSxcbiAgeyB4OiAyMjAwLCB5OiBHUk9VTkRfWSwgd2lkdGg6IDEwNDAsIHpvbmU6IDIgfSxcbiAgeyB4OiAzMzIwLCB5OiBHUk9VTkRfWSwgd2lkdGg6IDExNjAsIHpvbmU6IDMgfSxcblxuICAvLyBFbGV2YXRlZCBzcGFjZXRpbWUgYnJpZGdlcyBmb3IgdmVydGljYWwgZXhwbG9yYXRpb24sIGVxdWF0aW9uIHBpY2t1cHMsIGFuZCBkb2RnaW5nIHByb2JhYmlsaXR5IHdhdmVzXG4gIC8vIFpvbmUgMDogRXZlbnQgSG9yaXpvbiBSaW0gKFR1dG9yaWFsKVxuICB7IHg6IDM2MCwgeTogNTAwLCB3aWR0aDogMjQwLCB6b25lOiAwIH0sXG4gIHsgeDogNzQwLCB5OiA0NTAsIHdpZHRoOiAyNTAsIHpvbmU6IDAgfSxcblxuICAvLyBab25lIDE6IEN1cnZhdHVyZSBXZWxsIChTcGluIE5ldHdvcmtzICYgRXF1YXRpb25zKVxuICB7IHg6IDExODAsIHk6IDQ5NSwgd2lkdGg6IDI2MCwgem9uZTogMSB9LFxuICB7IHg6IDE1MjAsIHk6IDM5MCwgd2lkdGg6IDI3MCwgem9uZTogMSB9LFxuICB7IHg6IDE4NzAsIHk6IDQ4NSwgd2lkdGg6IDI1MCwgem9uZTogMSB9LFxuXG4gIC8vIFpvbmUgMjogSGFybW9uaWMgRnJvbnRpZXIgKFN0cmluZyBUaGVvcnkgSGFybW9uaWNzICYgUHJvYmFiaWxpdHkgV2F2ZXMpXG4gIHsgeDogMjM0MCwgeTogNDkwLCB3aWR0aDogMjYwLCB6b25lOiAyIH0sXG4gIHsgeDogMjY4MCwgeTogMzgwLCB3aWR0aDogMjgwLCB6b25lOiAyIH0sXG4gIHsgeDogMzAyMCwgeTogNDgwLCB3aWR0aDogMjUwLCB6b25lOiAyIH0sXG5cbiAgLy8gWm9uZSAzOiBQbGFuY2sgQ29yZSAoU2luZ3VsYXJpdHkgRmluYWxlIEFyZW5hKVxuICB7IHg6IDM0NDAsIHk6IDQ5MCwgd2lkdGg6IDI0MCwgem9uZTogMyB9LFxuICB7IHg6IDM3NjAsIHk6IDM5MCwgd2lkdGg6IDI2MCwgem9uZTogMyB9LFxuICB7IHg6IDQwODAsIHk6IDQ5MCwgd2lkdGg6IDI0MCwgem9uZTogMyB9LFxuXTtcblxuLy8gTG9vcCBRdWFudHVtIEdyYXZpdHk6IFNwaW4gTmV0d29yayBub2RlIGNsdXN0ZXJzIChsaW5rIG5vZGVzIGluIGVhY2ggY2x1c3RlciB0byBmb3JtIHNoaWVsZGVkIGxhdHRpY2VzISlcbmV4cG9ydCBjb25zdCBTUElOX05PREVTOiBTcGluTm9kZURlZltdID0gW1xuICAvLyBDbHVzdGVyIEEgKFR1dG9yaWFsIFpvbmUgMClcbiAgeyBpZDogJ25fYTEnLCBjbHVzdGVySWQ6ICdjbHVzdGVyX2EnLCB4OiA0NDAsIHk6IDQzNSB9LFxuICB7IGlkOiAnbl9hMicsIGNsdXN0ZXJJZDogJ2NsdXN0ZXJfYScsIHg6IDU2MCwgeTogNDM1IH0sXG5cbiAgLy8gQ2x1c3RlciBCIChab25lIDEgXHUyMDE0IHRyaWFuZ2xlIGxhdHRpY2UpXG4gIHsgaWQ6ICduX2IxJywgY2x1c3RlcklkOiAnY2x1c3Rlcl9iJywgeDogMTI0MCwgeTogNDMwIH0sXG4gIHsgaWQ6ICduX2IyJywgY2x1c3RlcklkOiAnY2x1c3Rlcl9iJywgeDogMTM4MCwgeTogNDMwIH0sXG4gIHsgaWQ6ICduX2IzJywgY2x1c3RlcklkOiAnY2x1c3Rlcl9iJywgeDogMTMxMCwgeTogNTc1IH0sXG5cbiAgLy8gQ2x1c3RlciBDIChab25lIDEtPjIgdHJhbnNpdGlvbilcbiAgeyBpZDogJ25fYzEnLCBjbHVzdGVySWQ6ICdjbHVzdGVyX2MnLCB4OiAxOTMwLCB5OiA0MjAgfSxcbiAgeyBpZDogJ25fYzInLCBjbHVzdGVySWQ6ICdjbHVzdGVyX2MnLCB4OiAyMDYwLCB5OiA0MjAgfSxcbiAgeyBpZDogJ25fYzMnLCBjbHVzdGVySWQ6ICdjbHVzdGVyX2MnLCB4OiAxOTk1LCB5OiA1NzUgfSxcblxuICAvLyBDbHVzdGVyIEQgKFpvbmUgMiBcdTIwMTQgc2hpZWxkZWQgcXVhbnR1bSBicmlkZ2UpXG4gIHsgaWQ6ICduX2QxJywgY2x1c3RlcklkOiAnY2x1c3Rlcl9kJywgeDogMjc0MCwgeTogMzE1IH0sXG4gIHsgaWQ6ICduX2QyJywgY2x1c3RlcklkOiAnY2x1c3Rlcl9kJywgeDogMjg5MCwgeTogMzE1IH0sXG4gIHsgaWQ6ICduX2QzJywgY2x1c3RlcklkOiAnY2x1c3Rlcl9kJywgeDogMjgxNSwgeTogNTc1IH0sXG5cbiAgLy8gQ2x1c3RlciBFIChab25lIDMgXHUyMDE0IFBsYW5jayBDb3JlIFN0YWJpbGl6ZXIgUmluZyEpXG4gIHsgaWQ6ICduX2NvcmVfMScsIGNsdXN0ZXJJZDogJ2NsdXN0ZXJfY29yZScsIHg6IDM1NjAsIHk6IDQyNSB9LFxuICB7IGlkOiAnbl9jb3JlXzInLCBjbHVzdGVySWQ6ICdjbHVzdGVyX2NvcmUnLCB4OiAzODkwLCB5OiAzMjUgfSxcbiAgeyBpZDogJ25fY29yZV8zJywgY2x1c3RlcklkOiAnY2x1c3Rlcl9jb3JlJywgeDogNDIwMCwgeTogNDI1IH0sXG5dO1xuXG4vLyBTdHJpbmcgVGhlb3J5OiBWaWJyYXRpbmcgMUQgU3RyaW5nIEluZmluaXR5IFJpZnRzIHRvIHR1bmVcbmV4cG9ydCBjb25zdCBTVFJJTkdfUklGVFM6IFN0cmluZ1JpZnREZWZbXSA9IFtcbiAgeyBpZDogJ3JfdHV0JywgeDogODUwLCB5OiAzODAsIHRhcmdldEhhcm1vbmljOiAxLCBsYWJlbDogJzFzdCBIYXJtb25pYyBSaWZ0JyB9LFxuICB7IGlkOiAncl96MScsIHg6IDE2NTAsIHk6IDMyMCwgdGFyZ2V0SGFybW9uaWM6IDIsIGxhYmVsOiAnMm5kIEhhcm1vbmljIFJpZnQnIH0sXG4gIHsgaWQ6ICdyX3oyYScsIHg6IDI0NzAsIHk6IDQyMCwgdGFyZ2V0SGFybW9uaWM6IDIsIGxhYmVsOiAnQ3VydmF0dXJlIFN0cmluZycgfSxcbiAgeyBpZDogJ3JfejJiJywgeDogMzE0MCwgeTogNDEwLCB0YXJnZXRIYXJtb25pYzogMywgbGFiZWw6ICczcmQgSGFybW9uaWMgUmlmdCcgfSxcbiAgeyBpZDogJ3JfY29yZScsIHg6IDM4OTAsIHk6IDUzMCwgdGFyZ2V0SGFybW9uaWM6IDMsIGxhYmVsOiAnQ29yZSBHcmF2aXRvbiBTdHJpbmcnIH0sXG5dO1xuXG4vLyBGbG9hdGluZyBRdWFudHVtIEVxdWF0aW9ucyAodW5sb2NraW5nIGhhcm1vbmljIHRpZXJzICYgcmVhbC13b3JsZCBwaHlzaWNzIHRvb2xzKVxuZXhwb3J0IGNvbnN0IEVRVUFUSU9OUzogRXF1YXRpb25EZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnZXFfcGxhbmNrJyxcbiAgICB4OiA0ODAsXG4gICAgeTogNTc1LFxuICAgIGZvcm11bGE6ICdcdTIxMTNcdTIwOUEgPSBcdTIyMUEoXHUwMTI3Ry9jXHUwMEIzKScsXG4gICAgdW5sb2NrVGl0bGU6ICdQbGFuY2sgU2NhbGUgQ2FsaXBlcicsXG4gICAgd29ya2Zsb3dOYW1lOiAnRGltZW5zaW9uYWwgQW5hbHlzaXMnLFxuICAgIGluc2lnaHQ6ICdDb21iaW5lcyBncmF2aXR5IChHKSwgcmVsYXRpdml0eSAoYyksIGFuZCBxdWFudHVtIG1lY2hhbmljcyAoXHUwMTI3KSB0byBkZWZpbmUgdGhlIHNtYWxsZXN0IG1lYW5pbmdmdWwgbGVuZ3RoLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VxX2VpbnN0ZWluJyxcbiAgICB4OiAxMjkwLFxuICAgIHk6IDM0NSxcbiAgICBmb3JtdWxhOiAnR1x1MDNCQ1x1MDNCRCA9IDhcdTAzQzBUXHUwM0JDXHUwM0JEJyxcbiAgICB1bmxvY2tUaXRsZTogJzJuZCBTdHJpbmcgSGFybW9uaWMgVW5sb2NrZWQnLFxuICAgIHdvcmtmbG93TmFtZTogJ0V2ZW50IEhvcml6b24gVGVsZXNjb3BlIEltYWdpbmcnLFxuICAgIGluc2lnaHQ6ICdFaW5zdGVpblxcJ3MgRmllbGQgRXF1YXRpb24gZGVzY3JpYmVzIGhvdyBtYXR0ZXIgYW5kIGVuZXJneSBjdXJ2ZSBzbW9vdGggc3BhY2V0aW1lLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VxX3NjaHJvZGluZ2VyJyxcbiAgICB4OiAxNjU1LFxuICAgIHk6IDU2NSxcbiAgICBmb3JtdWxhOiAnaVx1MDEyNyBcdTIyMDJcdTAzQzgvXHUyMjAydCA9IFx1MDEyNFx1MDNDOCcsXG4gICAgdW5sb2NrVGl0bGU6ICdMUUcgU3Bpbi1Gb2FtIFNoaWVsZCsnLFxuICAgIHdvcmtmbG93TmFtZTogJ1F1YW50dW0gV2F2ZWZ1bmN0aW9uIE1vZGVsaW5nJyxcbiAgICBpbnNpZ2h0OiAnU2Noclx1MDBGNmRpbmdlclxcJ3MgRXF1YXRpb24gcHJlZGljdHMgaG93IHF1YW50dW0gcHJvYmFiaWxpdHkgd2F2ZXMgcmlwcGxlIGFuZCBldm9sdmUgb3ZlciB0aW1lLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VxX2xpZ28nLFxuICAgIHg6IDI0NjUsXG4gICAgeTogNTY1LFxuICAgIGZvcm11bGE6ICdoID0gXHUwMzk0TCAvIEwnLFxuICAgIHVubG9ja1RpdGxlOiAnV2F2ZSBFYXJseS1XYXJuaW5nIFJhZGFyJyxcbiAgICB3b3JrZmxvd05hbWU6ICdMSUdPIExhc2VyIEludGVyZmVyb21ldHJ5JyxcbiAgICBpbnNpZ2h0OiAnTWVhc3VyZXMgdGlueSBzcGFjZXRpbWUgcmlwcGxlcyBmcm9tIGNvbGxpZGluZyBibGFjayBob2xlcyB1c2luZyA0LWtpbG9tZXRlciBsYXNlciBhcm1zLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VxX3N0cmluZycsXG4gICAgeDogMjgxNSxcbiAgICB5OiAyNjUsXG4gICAgZm9ybXVsYTogJ0UgPSBuIFx1MDBCNyBoIFx1MDBCNyBmJyxcbiAgICB1bmxvY2tUaXRsZTogJzNyZCBTdHJpbmcgSGFybW9uaWMgVW5sb2NrZWQnLFxuICAgIHdvcmtmbG93TmFtZTogJ1BhcnRpY2xlIENvbGxpZGVyIFNwZWN0cm9zY29weScsXG4gICAgaW5zaWdodDogJ0hpZ2hlciB2aWJyYXRpb25hbCBmcmVxdWVuY2llcyAob3ZlcnRvbmVzKSBhbGxvdyAxRCBzdHJpbmdzIHRvIHRhbWUgaGlnaC1lbmVyZ3kgZ3Jhdml0b24gaW5maW5pdGllcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlcV9oYXdraW5nJyxcbiAgICB4OiAzNTYwLFxuICAgIHk6IDU2NSxcbiAgICBmb3JtdWxhOiAnUyA9IGtcdTAwQjdBIC8gNFx1MjExM1x1MjA5QVx1MDBCMicsXG4gICAgdW5sb2NrVGl0bGU6ICdTaW5ndWxhcml0eSBSZXNvbmFuY2UgU3RhYmlsaXplcicsXG4gICAgd29ya2Zsb3dOYW1lOiAnQmxhY2sgSG9sZSBUaGVybW9keW5hbWljcycsXG4gICAgaW5zaWdodDogJ0Jla2Vuc3RlaW4tSGF3a2luZyBFbnRyb3B5IGxpbmtzIGEgYmxhY2sgaG9sZVxcJ3Mgc3VyZmFjZSBhcmVhIGRpcmVjdGx5IHRvIGRpc2NyZXRlIFBsYW5jay1zY2FsZSBwaXhlbHMhJyxcbiAgfSxcbl07XG5cbi8vIEhvdmVyaW5nIFF1YW50dW0gUHJvYmFiaWxpdHkgQW5vbWFseSBXaXNwc1xuZXhwb3J0IGNvbnN0IFdJU1BTOiBXaXNwRGVmW10gPSBbXG4gIHsgaWQ6ICd3MScsIHg6IDE1ODAsIHk6IDU0MCwgcGF0cm9sV2lkdGg6IDIyMCwgc3BlZWQ6IDk1IH0sXG4gIHsgaWQ6ICd3MicsIHg6IDI1NDAsIHk6IDM2MCwgcGF0cm9sV2lkdGg6IDI2MCwgc3BlZWQ6IDExNSB9LFxuICB7IGlkOiAndzMnLCB4OiAzMTIwLCB5OiA1NTAsIHBhdHJvbFdpZHRoOiAyNDAsIHNwZWVkOiAxMjUgfSxcbiAgeyBpZDogJ3c0JywgeDogMzc0MCwgeTogNDcwLCBwYXRyb2xXaWR0aDogMjYwLCBzcGVlZDogMTMwIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU0lOR1VMQVJJVFlfQ09SRV9QT1MgPSB7IHg6IDM4OTAsIHk6IDUyNSB9O1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDT05DRVBUUywgR0xPU1NBUllfT1JERVIsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi4vZGF0YS9lZHVjYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0SWQsIEdhbWVTdGF0ZVNuYXBzaG90LCBUaGVvcnlNb2RlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBnZXRTYXZlRGF0YSB9IGZyb20gJy4uL3N5c3RlbXMvc3RvcmFnZSc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVG91Y2hJbnB1dFN0YXRlIHtcbiAgbGVmdDogYm9vbGVhbjtcbiAgcmlnaHQ6IGJvb2xlYW47XG4gIGp1bXBKdXN0UHJlc3NlZDogYm9vbGVhbjtcbiAgYWN0aW9uSnVzdFByZXNzZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQnVzID0gbmV3IEV2ZW50RW1pdHRlcigpO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gIHByaXZhdGUgdGl0bGVTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NyZWVuJykhO1xuICBwcml2YXRlIGNvbmNlcHRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW1vZGFsJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbW9kYWwnKSE7XG4gIHByaXZhdGUgZW5kTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLW1vZGFsJykhO1xuICBwcml2YXRlIHR1dG9yaWFsQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhcicpITtcbiAgcHJpdmF0ZSB0b3VjaENvbnRyb2xzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvdWNoLWNvbnRyb2xzJykhO1xuICBwcml2YXRlIHpvbmVCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnem9uZS1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSBmdWxjcnVtTmVlZGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Z1bGNydW0tbmVlZGxlJykhO1xuICBwcml2YXRlIGJhbGFuY2VMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYWxhbmNlLWxhYmVsJykhO1xuICBwcml2YXRlIHN0YWJpbGl0eUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhYmlsaXR5LWZpbGwnKSE7XG4gIHByaXZhdGUgc3RhYmlsaXR5UGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWJpbGl0eS1wY3QnKSE7XG4gIHByaXZhdGUgaHVkU2NhbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjYWxlJykhO1xuICBwcml2YXRlIGh1ZEVxdWF0aW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXF1YXRpb25zJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcblxuICBwcml2YXRlIGJ0bk1vZGVMcWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vZGUtbHFnJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTW9kZVN0ciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW9kZS1zdHInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVGl0bGVHbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db25jZXB0T2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeUNsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBsYXlBZ2FpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkVuZEdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbmQtZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UdXRvcmlhbFNraXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtc2tpcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGNMZWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RjLWxlZnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0Y1JpZ2h0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RjLXJpZ2h0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGNKdW1wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RjLWp1bXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0Y1N3aXRjaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0Yy1zd2l0Y2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0Y0FjdGlvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0Yy1hY3Rpb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRpdGxlQ29udHJvbHNIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzLWhpbnQnKSE7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtc3RlcC1sYWJlbCcpITtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtdGV4dCcpITtcblxuICBwdWJsaWMgdG91Y2hTdGF0ZTogVG91Y2hJbnB1dFN0YXRlID0ge1xuICAgIGxlZnQ6IGZhbHNlLFxuICAgIHJpZ2h0OiBmYWxzZSxcbiAgICBqdW1wSnVzdFByZXNzZWQ6IGZhbHNlLFxuICAgIGFjdGlvbkp1c3RQcmVzc2VkOiBmYWxzZSxcbiAgfTtcblxuICBwcml2YXRlIGlzVG91Y2hEZXZpY2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiYW5uZXJUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbW9kYWxPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFNjcmVlbjogc3RyaW5nID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY2VuZVJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhcnRRdWV1ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmRldGVjdFRvdWNoTW9kZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLmRldGVjdFRvdWNoTW9kZSgpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUucG9pbnRlclR5cGUgPT09ICd0b3VjaCcpIHtcbiAgICAgICAgdGhpcy5pc1RvdWNoRGV2aWNlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy51cGRhdGVUb3VjaFZpc2liaWxpdHkoKTtcbiAgICAgIH1cbiAgICB9LCB7IHBhc3NpdmU6IHRydWUgfSk7XG5cbiAgICB0aGlzLmJpbmRCdXR0b25zKCk7XG4gICAgdGhpcy5iaW5kVG91Y2hQYWRzKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlSWNvbigpO1xuICB9XG5cbiAgcHVibGljIG1hcmtTY2VuZVJlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmVSZWFkeSA9IHRydWU7XG4gICAgaWYgKHRoaXMuc3RhcnRRdWV1ZWQpIHtcbiAgICAgIHRoaXMuc3RhcnRRdWV1ZWQgPSBmYWxzZTtcbiAgICAgIGdhbWVCdXMuZW1pdCgndWk6c3RhcnQnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRldGVjdFRvdWNoTW9kZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG4gICAgY29uc3QgbmFycm93ID0gd2luZG93LmlubmVyV2lkdGggPD0gOTAwO1xuICAgIHRoaXMuaXNUb3VjaERldmljZSA9IGNvYXJzZSB8fCBuYXJyb3cgfHwgJ29udG91Y2hzdGFydCcgaW4gd2luZG93O1xuICAgIHRoaXMudGl0bGVDb250cm9sc0hpbnQudGV4dENvbnRlbnQgPSB0aGlzLmlzVG91Y2hEZXZpY2VcbiAgICAgID8gJ01vdmU6IFx1MjVDMCAvIFx1MjVCNiBcdTAwQjcgSnVtcDogSlVNUCBcdTAwQjcgU3dpdGNoIFRoZW9yeTogTFFHXHUyMUM0U1RSIFx1MDBCNyBBY3RpdmF0ZTogTElOSyAvIFRVTkUgb3IgVGFwIE5vZGVzJ1xuICAgICAgOiAnTW92ZTogQS9EIG9yIEFycm93cyBcdTAwQjcgSnVtcDogU3BhY2UgXHUwMEI3IFRoZW9yaWVzOiAxICYgMiBcdTAwQjcgQWN0aXZhdGUgVG9vbDogRSBvciBDbGljayc7XG4gICAgdGhpcy51cGRhdGVUb3VjaFZpc2liaWxpdHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVG91Y2hWaXNpYmlsaXR5KCk6IHZvaWQge1xuICAgIGNvbnN0IHNob3cgPSB0aGlzLmlzVG91Y2hEZXZpY2UgJiYgdGhpcy5sYXN0U2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMubW9kYWxPcGVuO1xuICAgIHRoaXMudG91Y2hDb250cm9scy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzaG93KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEJ1dHRvbnMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB7XG4gICAgICAgIGdhbWVCdXMuZW1pdCgndWk6c3RhcnQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhcnRRdWV1ZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QbGF5QWdhaW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5lbmRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3VpOnJlc3RhcnQnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTW9kZUxxZy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpzZXRUaGVvcnknLCAnbHFnJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk1vZGVTdHIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGdhbWVCdXMuZW1pdCgndWk6c2V0VGhlb3J5JywgJ3N0cmluZycpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVGl0bGVHbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRW5kR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db25jZXB0T2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VDb25jZXB0TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0b3JpYWxTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3VpOnNraXBUdXRvcmlhbCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcbiAgICB9KTtcblxuICAgIC8vIEFsbG93IEVudGVyL1NwYWNlL0VzY2FwZSB0byBkaXNtaXNzIGNvbmNlcHQgb3IgZ2xvc3NhcnkgbW9kYWxzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICAgICAgdGhpcy5jbG9zZUNvbmNlcHRNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKCF0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICBpZiAoZS5jb2RlID09PSAnRXNjYXBlJyB8fCBlLmNvZGUgPT09ICdLZXlHJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgICAgICB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLmxhc3RTY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBlLmNvZGUgPT09ICdLZXlHJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kVG91Y2hQYWRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGJpbmRIb2xkID0gKGJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQsIG9uQ2hhbmdlOiAoZG93bjogYm9vbGVhbikgPT4gdm9pZCkgPT4ge1xuICAgICAgY29uc3Qgc3RhcnQgPSAoZTogRXZlbnQpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3ByZXNzZWQnKTtcbiAgICAgICAgb25DaGFuZ2UodHJ1ZSk7XG4gICAgICB9O1xuICAgICAgY29uc3QgZW5kID0gKGU6IEV2ZW50KSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ3ByZXNzZWQnKTtcbiAgICAgICAgb25DaGFuZ2UoZmFsc2UpO1xuICAgICAgfTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHN0YXJ0KTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmQpO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmQpO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsIGVuZCk7XG4gICAgfTtcblxuICAgIGJpbmRIb2xkKHRoaXMudGNMZWZ0LCAoZCkgPT4geyB0aGlzLnRvdWNoU3RhdGUubGVmdCA9IGQ7IH0pO1xuICAgIGJpbmRIb2xkKHRoaXMudGNSaWdodCwgKGQpID0+IHsgdGhpcy50b3VjaFN0YXRlLnJpZ2h0ID0gZDsgfSk7XG5cbiAgICB0aGlzLnRjSnVtcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudGNKdW1wLmNsYXNzTGlzdC5hZGQoJ3ByZXNzZWQnKTtcbiAgICAgIHRoaXMudG91Y2hTdGF0ZS5qdW1wSnVzdFByZXNzZWQgPSB0cnVlO1xuICAgIH0pO1xuICAgIGNvbnN0IGNsZWFySnVtcCA9ICgpID0+IHRoaXMudGNKdW1wLmNsYXNzTGlzdC5yZW1vdmUoJ3ByZXNzZWQnKTtcbiAgICB0aGlzLnRjSnVtcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBjbGVhckp1bXApO1xuICAgIHRoaXMudGNKdW1wLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBjbGVhckp1bXApO1xuXG4gICAgdGhpcy50Y0FjdGlvbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudGNBY3Rpb24uY2xhc3NMaXN0LmFkZCgncHJlc3NlZCcpO1xuICAgICAgdGhpcy50b3VjaFN0YXRlLmFjdGlvbkp1c3RQcmVzc2VkID0gdHJ1ZTtcbiAgICB9KTtcbiAgICBjb25zdCBjbGVhckFjdGlvbiA9ICgpID0+IHRoaXMudGNBY3Rpb24uY2xhc3NMaXN0LnJlbW92ZSgncHJlc3NlZCcpO1xuICAgIHRoaXMudGNBY3Rpb24uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgY2xlYXJBY3Rpb24pO1xuICAgIHRoaXMudGNBY3Rpb24uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGNsZWFyQWN0aW9uKTtcblxuICAgIHRoaXMudGNTd2l0Y2guYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnRjU3dpdGNoLmNsYXNzTGlzdC5hZGQoJ3ByZXNzZWQnKTtcbiAgICAgIGdhbWVCdXMuZW1pdCgndWk6dG9nZ2xlVGhlb3J5Jyk7XG4gICAgfSk7XG4gICAgY29uc3QgY2xlYXJTd2l0Y2ggPSAoKSA9PiB0aGlzLnRjU3dpdGNoLmNsYXNzTGlzdC5yZW1vdmUoJ3ByZXNzZWQnKTtcbiAgICB0aGlzLnRjU3dpdGNoLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGNsZWFyU3dpdGNoKTtcbiAgICB0aGlzLnRjU3dpdGNoLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBjbGVhclN3aXRjaCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVJY29uKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IGdhbWVBdWRpby5pc011dGVkKCkgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgcHVibGljIGlzTW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1vZGFsT3BlbjtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jU3RhdGUoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RTY3JlZW4gPSBzbmFwLnNjcmVlbjtcblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnVwZGF0ZVRvdWNoVmlzaWJpbGl0eSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICAvLyBCYWxhbmNlIGZ1bGNydW0gbmVlZGxlOiAtMTAwIC0+IDYlLCAwIC0+IDUwJSwgKzEwMCAtPiA5NCVcbiAgICBjb25zdCBjbGFtcGVkQmFsID0gTWF0aC5tYXgoLTEwMCwgTWF0aC5taW4oMTAwLCBzbmFwLmJhbGFuY2UpKTtcbiAgICBjb25zdCBwY3QgPSA1MCArIGNsYW1wZWRCYWwgKiAwLjQ0O1xuICAgIHRoaXMuZnVsY3J1bU5lZWRsZS5zdHlsZS5sZWZ0ID0gYCR7cGN0LnRvRml4ZWQoMSl9JWA7XG5cbiAgICBpZiAoTWF0aC5hYnMoY2xhbXBlZEJhbCkgPD0gMjQpIHtcbiAgICAgIHRoaXMuYmFsYW5jZUxhYmVsLnRleHRDb250ZW50ID0gJ0JBTEFOQ0VEJztcbiAgICAgIHRoaXMuYmFsYW5jZUxhYmVsLnN0eWxlLmNvbG9yID0gJyM0ZWZmYjgnO1xuICAgIH0gZWxzZSBpZiAoY2xhbXBlZEJhbCA8IC0yNCkge1xuICAgICAgdGhpcy5iYWxhbmNlTGFiZWwudGV4dENvbnRlbnQgPSAnVE9PIFNNT09USCBcdTAwQjcgVVNFIExRRyc7XG4gICAgICB0aGlzLmJhbGFuY2VMYWJlbC5zdHlsZS5jb2xvciA9ICcjZmZiZTRkJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5iYWxhbmNlTGFiZWwudGV4dENvbnRlbnQgPSAnRk9BTSBTUElLRSBcdTAwQjcgVVNFIFNUUklOR1MnO1xuICAgICAgdGhpcy5iYWxhbmNlTGFiZWwuc3R5bGUuY29sb3IgPSAnIzRkZThmZic7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RhYiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChzbmFwLnN0YWJpbGl0eSkpKTtcbiAgICB0aGlzLnN0YWJpbGl0eUZpbGwuc3R5bGUud2lkdGggPSBgJHtzdGFifSVgO1xuICAgIHRoaXMuc3RhYmlsaXR5UGN0LnRleHRDb250ZW50ID0gYCR7c3RhYn0lYDtcbiAgICBpZiAoc3RhYiA+IDU1KSB7XG4gICAgICB0aGlzLnN0YWJpbGl0eUZpbGwuc3R5bGUuYmFja2dyb3VuZCA9ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICM0ZGU4ZmYsICM0ZWZmYjgpJztcbiAgICB9IGVsc2UgaWYgKHN0YWIgPiAyOCkge1xuICAgICAgdGhpcy5zdGFiaWxpdHlGaWxsLnN0eWxlLmJhY2tncm91bmQgPSAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZmZiZTRkLCAjZmY4ZjNhKSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhYmlsaXR5RmlsbC5zdHlsZS5iYWNrZ3JvdW5kID0gJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgI2ZmNGI3MiwgI2Y0NjZkOCknO1xuICAgIH1cblxuICAgIHRoaXMuaHVkU2NhbGUudGV4dENvbnRlbnQgPSBzbmFwLnNjYWxlTGFiZWw7XG4gICAgdGhpcy5odWRFcXVhdGlvbnMudGV4dENvbnRlbnQgPSBgJHtzbmFwLmVxdWF0aW9uc0NvbGxlY3RlZH0gLyAke3NuYXAudG90YWxFcXVhdGlvbnN9YDtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzbmFwLnNjb3JlKX1gO1xuXG4gICAgdGhpcy51cGRhdGVUaGVvcnlCdXR0b25zKHNuYXAudGhlb3J5TW9kZSk7XG5cbiAgICAvLyBUdXRvcmlhbCBiYXJcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzbmFwLnR1dG9yaWFsU3RlcCA+PSAwICYmIHNuYXAudHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbc25hcC50dXRvcmlhbFN0ZXBdO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBMYWJlbC50ZXh0Q29udGVudCA9IGBTVEVQICR7c25hcC50dXRvcmlhbFN0ZXAgKyAxfSBPRiAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH0gXHUwMEI3IElOVEVSQUNUSVZFIEdVSURFYDtcbiAgICAgIHRoaXMudHV0b3JpYWxUZXh0LnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoRGV2aWNlID8gc3RlcC50b3VjaFRleHQgOiBzdGVwLmRlc2t0b3BUZXh0O1xuICAgICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVRvdWNoVmlzaWJpbGl0eSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUaGVvcnlCdXR0b25zKG1vZGU6IFRoZW9yeU1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk1vZGVMcWcuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLWxxZycsIG1vZGUgPT09ICdscWcnKTtcbiAgICB0aGlzLmJ0bk1vZGVTdHIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLXN0cmluZycsIG1vZGUgPT09ICdzdHJpbmcnKTtcbiAgICB0aGlzLnRjQWN0aW9uLnRleHRDb250ZW50ID0gbW9kZSA9PT0gJ2xxZycgPyAnTElOSycgOiAnVFVORSc7XG4gIH1cblxuICBwdWJsaWMgc2hvd0Jhbm5lcih0ZXh0OiBzdHJpbmcsIHdhcm5pbmcgPSBmYWxzZSwgZHVyYXRpb25NcyA9IDI2MDApOiB2b2lkIHtcbiAgICB0aGlzLnpvbmVCYW5uZXIudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuem9uZUJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuaW5nJywgd2FybmluZyk7XG4gICAgdGhpcy56b25lQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmJhbm5lclRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy5iYW5uZXJUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuem9uZUJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvbmNlcHRNb2RhbChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3QgZW50cnkgPSBDT05DRVBUU1tpZF07XG4gICAgaWYgKCFlbnRyeSkgcmV0dXJuO1xuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10YWcnKSEpLnRleHRDb250ZW50ID0gZW50cnkudGFnO1xuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpISkudGV4dENvbnRlbnQgPSBlbnRyeS50aXRsZTtcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpISkudGV4dENvbnRlbnQgPSBlbnRyeS5wbGFpbkRlZmluaXRpb247XG4gICAgKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXJlYWx3b3JsZCcpISkudGV4dENvbnRlbnQgPSBlbnRyeS5yZWFsV29ybGRDb25uZWN0aW9uO1xuXG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMudXBkYXRlVG91Y2hWaXNpYmlsaXR5KCk7XG4gICAgZ2FtZUJ1cy5lbWl0KCd1aTptb2RhbFBhdXNlZCcsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlQ29uY2VwdE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy51cGRhdGVUb3VjaFZpc2liaWxpdHkoKTtcbiAgICBnYW1lQnVzLmVtaXQoJ3VpOm1vZGFsUGF1c2VkJywgZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKSE7XG4gICAgY29uc3QgZGlzY292ZXJlZCA9IG5ldyBTZXQoZ2V0U2F2ZURhdGEoKS5kaXNjb3ZlcmVkQ29uY2VwdHMpO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IGlkIG9mIEdMT1NTQVJZX09SREVSKSB7XG4gICAgICBjb25zdCBjID0gQ09OQ0VQVFNbaWRdO1xuICAgICAgY29uc3QgaXNGb3VuZCA9IGRpc2NvdmVyZWQuaGFzKGlkKTtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gYGdsb3NzYXJ5LWl0ZW0ke2lzRm91bmQgPyAnIGRpc2NvdmVyZWQnIDogJyd9YDtcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbS1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtjLnRlcm19PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3Nhcnktc3RhdHVzXCI+JHtpc0ZvdW5kID8gJ0Rpc2NvdmVyZWQnIDogJ1JlZmVyZW5jZSd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2MucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1yZWFsXCI+PHN0cm9uZz5SZWFsIFdvcmxkOjwvc3Ryb25nPiAke2MucmVhbFdvcmxkQ29ubmVjdGlvbn08L3A+XG4gICAgICBgO1xuICAgICAgbGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9XG5cbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMudXBkYXRlVG91Y2hWaXNpYmlsaXR5KCk7XG4gICAgZ2FtZUJ1cy5lbWl0KCd1aTptb2RhbFBhdXNlZCcsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy51cGRhdGVUb3VjaFZpc2liaWxpdHkoKTtcbiAgICBnYW1lQnVzLmVtaXQoJ3VpOm1vZGFsUGF1c2VkJywgZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIHNob3dFbmRSZXBvcnQocGFyYW1zOiB7XG4gICAgdmljdG9yeTogYm9vbGVhbjtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIHN0YWJpbGl0eTogbnVtYmVyO1xuICAgIGVxdWF0aW9uc0NvbGxlY3RlZDogbnVtYmVyO1xuICAgIHRvdGFsRXF1YXRpb25zOiBudW1iZXI7XG4gICAgd29ya2Zsb3dzOiBzdHJpbmdbXTtcbiAgfSk6IHZvaWQge1xuICAgIGNvbnN0IGV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWV5ZWJyb3cnKSE7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICAgIGNvbnN0IHN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXN1bW1hcnknKSE7XG4gICAgY29uc3Qgc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NvcmUnKSE7XG4gICAgY29uc3Qgc3RhYkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zdGFiaWxpdHknKSE7XG4gICAgY29uc3QgZXFFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtZXF1YXRpb25zJykhO1xuICAgIGNvbnN0IHdmRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXdvcmtmbG93cycpITtcblxuICAgIGlmIChwYXJhbXMudmljdG9yeSkge1xuICAgICAgZXllYnJvdy50ZXh0Q29udGVudCA9ICdQTEFOQ0sgQ09SRSBTVEFCSUxJWkVEIFx1MDBCNyBWSUNUT1JZJztcbiAgICAgIHRpdGxlLnRleHRDb250ZW50ID0gJ1Npbmd1bGFyaXR5IFRhbWVkISc7XG4gICAgICBzdW1tYXJ5LnRleHRDb250ZW50ID1cbiAgICAgICAgJ1lvdSBicmlkZ2VkIHNtb290aCBHZW5lcmFsIFJlbGF0aXZpdHkgYW5kIGppdHRlcnkgUXVhbnR1bSBGb2FtIHVzaW5nIGJvdGggTG9vcCBRdWFudHVtIEdyYXZpdHkgc3BpbiBuZXR3b3JrcyBhbmQgdmlicmF0aW5nIDFEIFN0cmluZyBoYXJtb25pY3MhJztcbiAgICB9IGVsc2Uge1xuICAgICAgZXllYnJvdy50ZXh0Q29udGVudCA9ICdFUVVBVElPTlMgRElWRVJHRUQgXHUwMEI3IFRSWSBBR0FJTic7XG4gICAgICB0aXRsZS50ZXh0Q29udGVudCA9ICdJbmZpbml0eSBTdXJnZSBPdmVybG9hZCc7XG4gICAgICBzdW1tYXJ5LnRleHRDb250ZW50ID1cbiAgICAgICAgJ1NwYWNldGltZSBzdGFiaWxpdHkgY29sbGFwc2VkIGludG8gYSBtYXRoZW1hdGljYWwgaW5maW5pdHkuIEtlZXAgeW91ciBSZWxhdGl2aXR5IFx1MjE5NCBRdWFudHVtIGJhbGFuY2UgbmVhciB0aGUgY2VudGVyIGJ5IGNvbWJpbmluZyBMUUcgU3BpbiBOZXR3b3JrcyBhbmQgU3RyaW5nIFRoZW9yeSBoYXJtb25pY3MhJztcbiAgICB9XG5cbiAgICBzY29yZUVsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChwYXJhbXMuc2NvcmUpfWA7XG4gICAgc3RhYkVsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChwYXJhbXMuc3RhYmlsaXR5KX0lYDtcbiAgICBlcUVsLnRleHRDb250ZW50ID0gYCR7cGFyYW1zLmVxdWF0aW9uc0NvbGxlY3RlZH0vJHtwYXJhbXMudG90YWxFcXVhdGlvbnN9YDtcbiAgICB3ZkVsLnRleHRDb250ZW50ID1cbiAgICAgIHBhcmFtcy53b3JrZmxvd3MubGVuZ3RoID4gMFxuICAgICAgICA/IHBhcmFtcy53b3JrZmxvd3Muam9pbignIFx1MDBCNyAnKVxuICAgICAgICA6ICdEaW1lbnNpb25hbCBBbmFseXNpcyBcdTAwQjcgS2VlcCBjb2xsZWN0aW5nIEdvbGRlbiBFcXVhdGlvbnMgdG8gdW5sb2NrIHJlYWwtd29ybGQgbGFiIHdvcmtmbG93cyEnO1xuXG4gICAgdGhpcy5lbmRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG4gICAgdGhpcy51cGRhdGVUb3VjaFZpc2liaWxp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QUN4QixVQUFFLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUNkLFVBQUUsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQ2QsVUFBRSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7QUFDZCxVQUFFLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUFBLE1BQ2hCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxXQUFTLFlBQWtCO0FBQ3pCLFVBQU0sTUFBTSxJQUFJLGNBQWM7QUFFOUIsVUFBTSxTQUF1QztBQUFBLE1BQzNDLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxTQUFTO0FBQUEsUUFDUCxTQUFTO0FBQUEsUUFDVCxRQUFRO0FBQUEsVUFDTixTQUFTLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLFVBQ3RCLE9BQU87QUFBQSxRQUNUO0FBQUEsTUFDRjtBQUFBLE1BQ0EsV0FBVztBQUFBLFFBQ1QsVUFBVSxDQUFDLFNBQVM7QUFDbEIseUNBQStCLElBQUk7QUFDbkMsZUFBSyxTQUFTLElBQUksT0FBTyxHQUFHO0FBQzVCLGVBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUN2RCxjQUFFLGVBQWU7QUFBQSxVQUNuQixDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0Y7QUFBQSxNQUNBLE9BQU8sQ0FBQyxXQUFXLFNBQVM7QUFBQSxJQUM5QjtBQUVBLFFBQUksZUFBQUEsUUFBTyxLQUFLLE1BQU07QUFBQSxFQUN4QjtBQUVBLE1BQUksU0FBUyxlQUFlLFdBQVc7QUFDckMsYUFBUyxpQkFBaUIsb0JBQW9CLFdBQVcsRUFBRSxNQUFNLEtBQUssQ0FBQztBQUFBLEVBQ3pFLE9BQU87QUFDTCxjQUFVO0FBQUEsRUFDWjsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
