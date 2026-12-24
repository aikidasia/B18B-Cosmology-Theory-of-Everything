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

  // ../tmp/pf-build-phaser-shim-LwEs7W/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-LwEs7W/phaser-global-shim.cjs"(exports, module) {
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

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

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
  var GameAudio = class {
    mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: "ergosphere_surf_muted",
      defaultSfxMinGapMs: 55
    });
    loaded = false;
    bgmStarted = false;
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load({
          bgm: "assets/audio/bgm_ergosphere.mp3",
          thrust: "assets/audio/sfx_thrust.wav",
          ergosphere: "assets/audio/sfx_ergosphere_enter.wav",
          penrose: "assets/audio/sfx_penrose_split.wav",
          beacon: "assets/audio/sfx_beacon.wav",
          popup: "assets/audio/sfx_popup.wav",
          horizon: "assets/audio/sfx_horizon_warn.wav",
          mission: "assets/audio/sfx_mission_complete.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    playThrust() {
      this.mgr.playSfx("thrust", { volume: 0.28, jitter: 0.08, minGapMs: 140 });
    }
    playErgosphereEnter() {
      this.mgr.playSfx("ergosphere", { volume: 0.58, minGapMs: 700 });
    }
    playPenroseSplit() {
      this.mgr.playSfx("penrose", { volume: 0.78, minGapMs: 300 });
    }
    playBeacon() {
      this.mgr.playSfx("beacon", { volume: 0.65, jitter: 0.05, minGapMs: 120 });
    }
    playPopup() {
      this.mgr.playSfx("popup", { volume: 0.45, minGapMs: 150 });
    }
    playHorizonWarn() {
      this.mgr.playSfx("horizon", { volume: 0.72, minGapMs: 400 });
    }
    playMissionComplete() {
      this.mgr.playSfx("mission", { volume: 0.72, minGapMs: 400 });
    }
  };

  // src/scenes/OrbitalScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/education.ts
  function getTutorialSteps(isTouch) {
    const controlLine = isTouch ? "Drag anywhere on the starfield to aim and fire your ion thrusters. Tap the buttons at the bottom to switch orbits or drop ballast." : "Use W/A/S/D or Arrow Keys to fire your ion thrusters. Press SPACE (or click the gold button) to drop ballast inside the Ergosphere.";
    return [
      {
        kicker: "Onboarding \u2022 Step 1 of 3",
        title: "Welcome, Relativistic Navigator!",
        body: "Almost every real black hole in our universe spins near the speed of light. Unlike a simple stationary hole, a spinning Kerr black hole twists the fabric of spacetime itself around it!",
        analogy: "Think of it like a spinning blender submerged in thick honey: the golden grid lines show spacetime being swirled around the black hole.",
        vocab: ["Kerr Black Hole: A rotating black hole", "Spacetime: The 4D fabric of space & time"],
        primaryLabel: "Next: Controls"
      },
      {
        kicker: "Onboarding \u2022 Step 2 of 3",
        title: "Surfing & Steering Controls",
        body: `${controlLine} Use Co-Rot Orbit and Counter-Rot buttons anytime to compare orbiting WITH the spin versus AGAINST the spin.`,
        analogy: "Tip: Surfing WITH the spin (counter-clockwise) lets you skim much closer to the black hole safely!",
        vocab: ["Co-Rotating: Orbiting with the spin", "Counter-Rotating: Orbiting against the spin"],
        primaryLabel: "Next: Your Goal"
      },
      {
        kicker: "Onboarding \u2022 Step 3 of 3",
        title: "Harvest Black Hole Energy!",
        body: "Complete 4 orbital missions: explore Frame Dragging, compare Co-Rotating vs. Counter-Rotating ISCOs, then dive into the glowing golden Ergosphere and drop ballast to trigger a Penrose Process slingshot!",
        analogy: 'New astrophysics concepts will pop up automatically as you discover them, and you can review them anytime in the "? Guide" button.',
        vocab: ["ISCO: Closest safe circular orbit", "Penrose Process: Stealing spin energy"],
        primaryLabel: "Start Surfing!"
      }
    ];
  }
  var CONCEPTS = {
    frame_dragging: {
      id: "frame_dragging",
      kicker: "Relativity Concept \u2022 Frame Dragging",
      title: "Spacetime Swirls Like Honey!",
      body: "Because this Kerr black hole spins rapidly, its gravity drags the surrounding spacetime in the direction of its rotation. Watch the golden grid twist around the center\u2014your spacecraft is gently swept along with that current!",
      analogy: "Think of it like spinning a marble inside a bowl of thick honey: the honey right next to the marble swirls fastest, pulling nearby crumbs along with it.",
      vocab: ["Frame Dragging (Lense-Thirring Effect)", "Spin Parameter (a/M): 0 = still, ~1 = max spin"]
    },
    isco: {
      id: "isco",
      kicker: "Relativity Concept \u2022 ISCO",
      title: "Co-Rotating vs. Counter-Rotating ISCO",
      body: "ISCO stands for Innermost Stable Circular Orbit\u2014the closest ring where a spacecraft can orbit stably without spiraling inward. Surfing WITH the spin (Co-Rotating, cyan ring) lets you orbit super close. Fighting AGAINST the spin (Counter-Rotating, orange dashed ring) pushes your safe limit way farther out!",
      analogy: "Think of it like running on a merry-go-round: running WITH the spin feels effortless, while running AGAINST it makes you lose your footing much sooner.",
      vocab: ["ISCO: Innermost Stable Circular Orbit", "Prograde = Co-Rotating", "Retrograde = Counter-Rotating"]
    },
    ergosphere: {
      id: "ergosphere",
      kicker: "Relativity Concept \u2022 The Ergosphere",
      title: "Welcome to the Ergosphere!",
      body: "You just crossed the glowing golden Ergosphere boundary! Inside this ellipsoid region, spacetime itself is dragged faster than light relative to distant stars. Nothing can stand still here\u2014everything must surf with the spin\u2014yet you can STILL escape!",
      analogy: "Think of it like a powerful whirlpool outer rim: you cannot swim backwards to stay in one spot, but you can ride the current and slingshot back out!",
      vocab: ['Ergosphere: From Greek "ergon" (work/energy)', "Static Limit: Outer edge of the Ergosphere"]
    },
    penrose_process: {
      id: "penrose_process",
      kicker: "Relativity Concept \u2022 The Penrose Process",
      title: "Stealing Spin Energy with Ballast!",
      body: 'Physicist Roger Penrose discovered a wild trick: if you drop a ballast pod backward inside the Ergosphere, it falls into a "negative energy" path into the black hole. Because total energy is conserved, YOUR spacecraft flies out with MORE energy than it started with!',
      analogy: "Think of it like pushing off a heavy backpack while skating on a moving conveyor belt: the backpack slows the black hole down a tiny bit, and you rocket away faster!",
      vocab: ["Penrose Process: Energy extraction from spin", "Conservation of Energy: E_ship = E_start - E_ballast"]
    },
    event_horizon: {
      id: "event_horizon",
      kicker: "Relativity Concept \u2022 Event Horizon",
      title: "Point of No Return!",
      body: "Your spacecraft crossed the Event Horizon\u2014the dark central boundary where escape velocity exceeds the speed of light. Not even a laser beam can climb back out! Let us reset your ship to a safe orbital altitude so you can try again.",
      analogy: "Think of it like going over the lip of a waterfall faster than your boat can ever paddle upstream.",
      vocab: ["Event Horizon (r+): One-way boundary", "Escape Velocity > Speed of Light (c)"]
    }
  };
  var MISSIONS = [
    {
      id: 0,
      title: "Co-Rotating ISCO Surf",
      desc: "Surf WITH the spin near the cyan Co-Rot ISCO ring and collect 2 golden telemetry buoys.",
      goalLabel: "Buoys",
      targetCount: 2
    },
    {
      id: 1,
      title: "Counter-Rotating Instability",
      desc: 'Click "Counter-Rot", dip inside the dashed orange Counter-Rot ISCO to feel instability, then stabilize or switch back to Co-Rot!',
      goalLabel: "Test",
      targetCount: 1
    },
    {
      id: 2,
      title: "Execute a Penrose Slingshot",
      desc: "Dive inside the glowing golden Ergosphere, press DROP BALLAST (SPACE), and escape back to Safe Space with boosted energy!",
      goalLabel: "Split",
      targetCount: 1
    },
    {
      id: 3,
      title: "Extreme Spin Harvester",
      desc: "Set Spin (a/M) to 0.95+ using the slider and execute a deep Ergosphere Penrose Split to reach Energy E \u2265 1.22!",
      goalLabel: "Peak E",
      targetCount: 1
    }
  ];

  // src/physics/kerrPhysics.ts
  var RG_PX = 34;
  function clampSpin(a) {
    if (!Number.isFinite(a)) return 0.92;
    return Math.max(0, Math.min(0.995, a));
  }
  function computeKerrRadii(rawSpin) {
    const a = clampSpin(rawSpin);
    const rHorizon = 1 + Math.sqrt(Math.max(0, 1 - a * a));
    const rErgosphere = 2;
    const oneMinusA2 = Math.max(1e-9, 1 - a * a);
    const z1 = 1 + Math.cbrt(oneMinusA2) * (Math.cbrt(1 + a) + Math.cbrt(Math.max(0, 1 - a)));
    const z2 = Math.sqrt(3 * a * a + z1 * z1);
    const term = Math.sqrt(Math.max(0, (3 - z1) * (3 + z1 + 2 * z2)));
    const rIscoPro = 3 + z2 - term;
    const rIscoRetro = 3 + z2 + term;
    return {
      spin: a,
      rHorizon,
      rErgosphere,
      rIscoPro,
      rIscoRetro
    };
  }
  function frameDraggingOmega(rRg, spin) {
    const r = Math.max(0.85, rRg);
    const a = clampSpin(spin);
    const raw = 2 * a / (r * r * r + a * a * r + 2 * a * a);
    return raw * 2.9;
  }
  function circularOrbitSpeed(rRg, spin, mode) {
    const r = Math.max(1.2, rRg);
    const a = clampSpin(spin);
    const s = mode === "corotating" ? 1 : -1;
    const sqrtMu = Math.sqrt(GRAVITY_MU);
    const omega = sqrtMu / (Math.pow(r, 1.5) + s * a * 0.55);
    return omega * r;
  }
  var GRAVITY_MU = 15.5;
  function classifyZone(rRg, radii) {
    if (rRg <= radii.rHorizon * 1.03) return "EVENT_HORIZON";
    if (rRg <= radii.rErgosphere) return "ERGOSPHERE";
    if (rRg <= radii.rIscoPro * 1.25) return "ISCO_ZONE";
    return "SAFE_SPACE";
  }
  function zoneDisplayName(zone) {
    switch (zone) {
      case "EVENT_HORIZON":
        return "Event Horizon";
      case "ERGOSPHERE":
        return "Ergosphere";
      case "ISCO_ZONE":
        return "ISCO Rim";
      default:
        return "Safe Space";
    }
  }
  function computeOrbitalEnergy(state, spin) {
    const r = Math.max(1, Math.hypot(state.x, state.y));
    const v2 = state.vx * state.vx + state.vy * state.vy;
    const specificE = 1 + (0.5 * v2 - GRAVITY_MU / r) * 0.014 + state.penroseBonusEnergy;
    const lz = -(state.x * state.vy - state.y * state.vx);
    const spinCouple = lz > 0 ? spin * 0.018 / r : 0;
    return Math.max(0.65, Math.min(2.5, specificE + spinCouple));
  }
  function stepShipPhysics(state, dt, thrustX, thrustY, spin) {
    const radii = computeKerrRadii(spin);
    const subSteps = 4;
    const h = Math.min(dt, 0.05) / subSteps;
    const THRUST_ACCEL = 4.6;
    let isCounterUnstable = false;
    let hitHorizon = false;
    for (let i = 0; i < subSteps; i++) {
      const r2 = state.x * state.x + state.y * state.y;
      const r = Math.max(0.5, Math.sqrt(r2));
      const ux = state.x / r;
      const uy = state.y / r;
      const tx2 = uy;
      const ty2 = -ux;
      const vTan = state.vx * tx2 + state.vy * ty2;
      const L = r * vTan;
      let aRadial = -GRAVITY_MU / (r * r);
      if (L < -0.5 && r < radii.rIscoRetro && r > radii.rHorizon) {
        const depth = (radii.rIscoRetro - r) / Math.max(1, radii.rIscoRetro - radii.rHorizon);
        aRadial -= depth * 1.85 * (1 + spin * 0.8);
        isCounterUnstable = true;
      }
      if (L > 0.5 && r < radii.rIscoPro * 0.94 && r > radii.rHorizon && !state.penroseBoosted) {
        const depth = (radii.rIscoPro - r) / Math.max(0.4, radii.rIscoPro - radii.rHorizon);
        aRadial -= depth * 0.75;
      }
      const omega = frameDraggingOmega(r, spin);
      const vDragTarget = omega * r;
      const dragCoupling = r <= radii.rErgosphere ? 2.6 : 0.75;
      const aTanDrag = (vDragTarget - vTan) * dragCoupling * (spin > 0.01 ? 1 : 0);
      const ax = aRadial * ux + aTanDrag * tx2 + thrustX * THRUST_ACCEL;
      const ay = aRadial * uy + aTanDrag * ty2 + thrustY * THRUST_ACCEL;
      state.vx += ax * h;
      state.vy += ay * h;
      const newX = state.x + state.vx * h;
      const newY = state.y + state.vy * h;
      const newR = Math.hypot(newX, newY);
      if (newR > 11.2) {
        const pull = (newR - 11.2) * 3.5;
        state.vx -= newX / newR * pull * h;
        state.vy -= newY / newR * pull * h;
      }
      state.x += state.vx * h;
      state.y += state.vy * h;
      const spd = Math.hypot(state.vx, state.vy);
      const maxSpd = 9.8;
      if (spd > maxSpd) {
        state.vx = state.vx / spd * maxSpd;
        state.vy = state.vy / spd * maxSpd;
      }
      if (Math.hypot(state.x, state.y) <= radii.rHorizon * 1.03) {
        hitHorizon = true;
        break;
      }
    }
    if (state.penroseBoostTimer > 0) {
      state.penroseBoostTimer = Math.max(0, state.penroseBoostTimer - dt);
    }
    const rRg = Math.hypot(state.x, state.y);
    const zone = classifyZone(rRg, radii);
    const tx = state.y / Math.max(1e-3, rRg);
    const ty = -state.x / Math.max(1e-3, rRg);
    const angularMomentum = rRg * (state.vx * tx + state.vy * ty);
    const energy = computeOrbitalEnergy(state, spin);
    if (!state.hasBallast && rRg > radii.rErgosphere + 2.2 && state.penroseBoostTimer <= 0.2) {
      state.hasBallast = true;
    }
    return {
      rRg,
      zone,
      energy,
      angularMomentum,
      isCounterUnstable,
      hitHorizon
    };
  }
  function createLaunchOrbitState(mode, spin) {
    const radii = computeKerrRadii(spin);
    const rStart = mode === "corotating" ? Math.max(3.6, radii.rIscoPro + 1.35) : Math.min(9.6, Math.max(6.8, radii.rIscoRetro + 0.55));
    const speed = circularOrbitSpeed(rStart, spin, mode);
    const dir = mode === "corotating" ? -1 : 1;
    return {
      x: rStart,
      y: 0,
      vx: 0,
      vy: dir * speed,
      heading: dir < 0 ? -Math.PI / 2 : Math.PI / 2,
      hasBallast: true,
      penroseBoosted: false,
      penroseBonusEnergy: 0,
      penroseBoostTimer: 0
    };
  }
  function executePenroseSplit(state, spin) {
    const radii = computeKerrRadii(spin);
    const r = Math.hypot(state.x, state.y);
    if (!state.hasBallast || r > radii.rErgosphere || r <= radii.rHorizon) {
      return { success: false, energyGain: 0, ballastVx: 0, ballastVy: 0 };
    }
    const ux = state.x / r;
    const uy = state.y / r;
    const tx = uy;
    const ty = -ux;
    const depth = Math.max(
      0.15,
      Math.min(1, (radii.rErgosphere - r) / Math.max(0.15, radii.rErgosphere - radii.rHorizon))
    );
    const energyGain = Number((0.14 + spin * 0.14 * (0.45 + 0.55 * depth)).toFixed(3));
    const boostPrograde = 2.5 + spin * 1.45;
    const boostOutward = 2.3 + depth * 0.9;
    state.vx = state.vx * 0.45 + tx * boostPrograde + ux * boostOutward;
    state.vy = state.vy * 0.45 + ty * boostPrograde + uy * boostOutward;
    state.hasBallast = false;
    state.penroseBoosted = true;
    state.penroseBonusEnergy = Math.min(0.42, state.penroseBonusEnergy + energyGain);
    state.penroseBoostTimer = 4.5;
    const ballastVx = -tx * 1.8 - ux * 1.4;
    const ballastVy = -ty * 1.8 - uy * 1.4;
    return {
      success: true,
      energyGain,
      ballastVx,
      ballastVy
    };
  }

  // src/scenes/OrbitalScene.ts
  var OrbitalScene = class extends import_phaser.default.Scene {
    bus;
    audio;
    saveData;
    onSaveProgress;
    // Core state
    screen = "title";
    paused = false;
    score = 0;
    spin = 0.92;
    orbitMode = "corotating";
    missionIndex = 0;
    ship;
    currentZone = "SAFE_SPACE";
    currentEnergy = 1;
    currentAngularMomentum = 3.2;
    simTime = 0;
    gridPhase = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    frameDraggingPopupTimer = 0;
    // Mission tracking
    missionBuoysCollected = 0;
    missionCounterUnstableFelt = false;
    missionPenroseTriggered = false;
    missionPenrosePeakEnergy = 1;
    // Visuals
    bgImage;
    gridGraphics;
    zoneGraphics;
    trailGraphics;
    vfxGraphics;
    shipSprite;
    shipBallastBadge;
    labelIscoPro;
    labelIscoRetro;
    labelErgo;
    labelHorizon;
    trailPoints = [];
    activeBallasts = [];
    beacons = [];
    shockwaves = [];
    particles = [];
    // Input
    cursors;
    wasd;
    pointerDown = false;
    pointerStartX = 0;
    pointerStartY = 0;
    pointerCurrX = 0;
    pointerCurrY = 0;
    centerX = 640;
    centerY = 360;
    worldScale = 1;
    telemetryAccum = 0;
    prevZone = "SAFE_SPACE";
    constructor(bus, audio, saveData, onSaveProgress) {
      super({ key: "OrbitalScene" });
      this.bus = bus;
      this.audio = audio;
      this.saveData = saveData;
      this.onSaveProgress = onSaveProgress;
    }
    init(data) {
      if (data?.bus) this.bus = data.bus;
      if (data?.audio) this.audio = data.audio;
      if (data?.saveData) this.saveData = data.saveData;
      if (data?.onSaveProgress) this.onSaveProgress = data.onSaveProgress;
      this.screen = "title";
      this.paused = false;
      this.score = 0;
      this.spin = 0.92;
      this.orbitMode = "corotating";
      this.missionIndex = Math.min(this.saveData?.missionsCompleted ?? 0, MISSIONS.length);
      if (this.missionIndex >= MISSIONS.length) {
        this.missionIndex = 0;
      }
      this.seenConcepts = new Set(this.saveData?.seenConcepts ?? []);
      this.simTime = 0;
      this.gridPhase = 0;
      this.frameDraggingPopupTimer = 0;
      this.trailPoints = [];
      this.activeBallasts = [];
      this.beacons = [];
      this.shockwaves = [];
      this.particles = [];
      this.pointerDown = false;
      this.pointerStartX = 0;
      this.pointerStartY = 0;
      this.pointerCurrX = 0;
      this.pointerCurrY = 0;
    }
    preload() {
      this.load.image("space_backdrop", "assets/backgrounds/space_backdrop.png");
      this.load.image("spacecraft", "assets/sprites/spacecraft.png");
      this.load.image("ballast_pod", "assets/sprites/ballast_pod.png");
      this.load.image("energy_beacon", "assets/sprites/energy_beacon.png");
    }
    create() {
      this.bgImage = this.add.image(0, 0, "space_backdrop").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGraphics = this.add.graphics().setDepth(2);
      this.zoneGraphics = this.add.graphics().setDepth(4);
      this.trailGraphics = this.add.graphics().setDepth(6);
      this.vfxGraphics = this.add.graphics().setDepth(8);
      const labelStyle = {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#f4c452",
        stroke: "#060811",
        strokeThickness: 3
      };
      this.labelErgo = this.add.text(0, 0, "ERGOSPHERE", { ...labelStyle, color: "#ffe18c" }).setOrigin(0.5).setDepth(5);
      this.labelIscoPro = this.add.text(0, 0, "CO-ROT ISCO", { ...labelStyle, color: "#5ae4ff" }).setOrigin(0.5).setDepth(5);
      this.labelIscoRetro = this.add.text(0, 0, "COUNTER-ROT ISCO", { ...labelStyle, color: "#ffab66" }).setOrigin(0.5).setDepth(5);
      this.labelHorizon = this.add.text(0, 0, "EVENT\nHORIZON", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "9px",
        color: "#9e8c66",
        align: "center"
      }).setOrigin(0.5).setDepth(5);
      this.shipSprite = this.add.image(0, 0, "spacecraft").setOrigin(0.5, 0.5).setDepth(12);
      this.shipBallastBadge = this.add.image(0, 0, "ballast_pod").setOrigin(0.5, 0.5).setDepth(11);
      this.ship = createLaunchOrbitState("corotating", this.spin);
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = {
          W: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          A: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          S: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          D: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          SPACE: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          R: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.R),
          ONE: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ONE),
          TWO: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.TWO)
        };
        this.wasd.SPACE.on("down", () => {
          if (this.screen === "playing" && !this.paused) {
            this.triggerPenroseSplit();
          }
        });
        this.wasd.R.on("down", () => {
          if (this.screen === "playing" && !this.paused) {
            this.launchOrbit(this.orbitMode);
          }
        });
        this.wasd.ONE.on("down", () => {
          if (this.screen === "playing" && !this.paused) {
            this.launchOrbit("corotating");
          }
        });
        this.wasd.TWO.on("down", () => {
          if (this.screen === "playing" && !this.paused) {
            this.launchOrbit("counterrotating");
          }
        });
      }
      this.input.on("pointerdown", (ptr) => {
        if (this.screen !== "playing" || this.paused) return;
        this.audio.unlockAndStartBgm();
        this.pointerDown = true;
        this.pointerStartX = ptr.x;
        this.pointerStartY = ptr.y;
        this.pointerCurrX = ptr.x;
        this.pointerCurrY = ptr.y;
      });
      this.input.on("pointermove", (ptr) => {
        if (!this.pointerDown) return;
        this.pointerCurrX = ptr.x;
        this.pointerCurrY = ptr.y;
      });
      this.input.on("pointerup", () => {
        this.pointerDown = false;
      });
      const onStart = () => this.beginGameplay();
      const onLaunchOrbit = (mode) => this.launchOrbit(mode);
      const onResetOrbit = () => this.launchOrbit(this.orbitMode);
      const onSetSpin = (s) => this.setSpin(s);
      const onTriggerPenrose = () => this.triggerPenroseSplit();
      const onModalOpen = (open) => {
        this.paused = open;
        if (open) {
          this.pointerDown = false;
          this.audio.playPopup();
        }
      };
      this.bus.on("game:start", onStart);
      this.bus.on("ui:launchOrbit", onLaunchOrbit);
      this.bus.on("ui:resetOrbit", onResetOrbit);
      this.bus.on("ui:setSpin", onSetSpin);
      this.bus.on("ui:triggerPenrose", onTriggerPenrose);
      this.bus.on("ui:modalOpen", onModalOpen);
      this.handleResize(this.scale.gameSize);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
        this.bus.off("game:start", onStart);
        this.bus.off("ui:launchOrbit", onLaunchOrbit);
        this.bus.off("ui:resetOrbit", onResetOrbit);
        this.bus.off("ui:setSpin", onSetSpin);
        this.bus.off("ui:triggerPenrose", onTriggerPenrose);
        this.bus.off("ui:modalOpen", onModalOpen);
      });
      this.setupMissionBeacons();
      this.drawWorld();
    }
    handleResize(gameSize) {
      const w = Math.max(320, gameSize.width);
      const h = Math.max(320, gameSize.height);
      this.centerX = w * 0.5;
      this.centerY = h * 0.52;
      const minDim = Math.min(w, h);
      this.worldScale = Math.max(0.45, Math.min(1.22, minDim * 0.43 / (10.2 * RG_PX)));
      if (this.bgImage) {
        this.bgImage.setPosition(w * 0.5, h * 0.5);
        const scaleX = w / 2048;
        const scaleY = h / 1024;
        this.bgImage.setScale(Math.max(scaleX, scaleY));
      }
      if (this.shipSprite) {
        const shipScale = 0.21 * this.worldScale;
        this.shipSprite.setScale(shipScale);
        this.shipBallastBadge.setScale(0.095 * this.worldScale);
      }
      for (const b of this.beacons) {
        b.sprite.setScale(0.17 * this.worldScale);
      }
      for (const ball of this.activeBallasts) {
        ball.sprite.setScale(0.14 * this.worldScale);
      }
    }
    beginGameplay() {
      this.audio.unlockAndStartBgm();
      this.screen = "playing";
      this.launchOrbit("corotating", true);
      this.setupMissionBeacons();
      this.emitTelemetry();
    }
    setSpin(newSpin) {
      this.spin = clampSpin(newSpin);
      this.emitTelemetry();
    }
    launchOrbit(mode, silent = false) {
      this.orbitMode = mode;
      this.ship = createLaunchOrbitState(mode, this.spin);
      this.trailPoints = [];
      this.prevZone = "SAFE_SPACE";
      this.missionCounterUnstableFelt = false;
      this.missionPenroseTriggered = false;
      if (!silent) {
        this.audio.playPopup();
        if (mode === "counterrotating") {
          this.bus.emit("game:banner", "Counter-Rotating Orbit: Notice how much farther out the orange ISCO is!");
          this.maybeTriggerConcept("isco");
        } else {
          this.bus.emit("game:banner", "Co-Rotating Orbit: Surfing WITH spacetime spin!");
        }
      }
      this.emitTelemetry();
    }
    triggerPenroseSplit() {
      if (this.screen !== "playing" || this.paused) return false;
      const res = executePenroseSplit(this.ship, this.spin);
      if (!res.success) {
        if (!this.ship.hasBallast) {
          this.bus.emit("game:banner", "Ballast already dropped! Escape to Safe Space to recharge.");
        } else {
          this.bus.emit("game:banner", "Dive inside the glowing golden Ergosphere first to drop ballast!");
        }
        return false;
      }
      const sprite = this.add.image(this.toScreenX(this.ship.x), this.toScreenY(this.ship.y), "ballast_pod").setOrigin(0.5).setScale(0.14 * this.worldScale).setDepth(10);
      this.activeBallasts.push({
        x: this.ship.x,
        y: this.ship.y,
        vx: res.ballastVx,
        vy: res.ballastVy,
        life: 4,
        sprite
      });
      const sx = this.toScreenX(this.ship.x);
      const sy = this.toScreenY(this.ship.y);
      this.shockwaves.push({
        x: sx,
        y: sy,
        radius: 10,
        maxRadius: 120 * this.worldScale,
        alpha: 1,
        color: 16769420
      });
      this.shockwaves.push({
        x: sx,
        y: sy,
        radius: 6,
        maxRadius: 85 * this.worldScale,
        alpha: 0.9,
        color: 5956863
      });
      for (let i = 0; i < 24; i++) {
        const ang = Math.PI * 2 * i / 24 + Math.random() * 0.2;
        const spd = 60 + Math.random() * 140;
        this.particles.push({
          x: sx,
          y: sy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 1,
          color: i % 2 === 0 ? 16769420 : 5956863,
          size: 3 + Math.random() * 2.5
        });
      }
      this.audio.playPenroseSplit();
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(20);
      }
      this.score += Math.round(250 + res.energyGain * 1e3);
      this.missionPenroseTriggered = true;
      this.missionPenrosePeakEnergy = Math.max(this.missionPenrosePeakEnergy, this.currentEnergy + res.energyGain);
      this.bus.emit(
        "game:banner",
        `PENROSE SPLIT! +${Math.round(res.energyGain * 100)}% Orbital Energy Boost! Ride out to Safe Space!`,
        4200
      );
      this.maybeTriggerConcept("penrose_process");
      this.emitTelemetry();
      return true;
    }
    setupMissionBeacons() {
      for (const b of this.beacons) {
        b.sprite.destroy();
      }
      this.beacons = [];
      this.missionBuoysCollected = 0;
      const radii = computeKerrRadii(this.spin);
      if (this.missionIndex === 0) {
        const rRing = Math.max(3.1, radii.rIscoPro + 0.95);
        const angles = [-Math.PI * 0.65, Math.PI * 0.35];
        for (const ang of angles) {
          const sprite = this.add.image(0, 0, "energy_beacon").setOrigin(0.5).setScale(0.17 * this.worldScale).setDepth(9);
          this.beacons.push({ angle: ang, radiusRg: rRing, collected: false, sprite });
        }
      } else if (this.missionIndex >= MISSIONS.length) {
        const configs = [
          { r: 3.3, ang: -1.2 },
          { r: 5.5, ang: 1 },
          { r: 7.4, ang: 2.8 }
        ];
        for (const cfg of configs) {
          const sprite = this.add.image(0, 0, "energy_beacon").setOrigin(0.5).setScale(0.17 * this.worldScale).setDepth(9);
          this.beacons.push({ angle: cfg.ang, radiusRg: cfg.r, collected: false, sprite });
        }
      }
    }
    maybeTriggerConcept(id) {
      if (this.seenConcepts.has(id)) return;
      this.seenConcepts.add(id);
      this.onSaveProgress({ seenConcepts: Array.from(this.seenConcepts) });
      this.bus.emit("game:concept", id);
    }
    completeCurrentMission() {
      if (this.missionIndex >= MISSIONS.length) return;
      const completedIdx = this.missionIndex;
      const completedTitle = MISSIONS[completedIdx].title;
      this.score += 500;
      this.missionIndex++;
      const nextTitle = this.missionIndex < MISSIONS.length ? MISSIONS[this.missionIndex].title : null;
      this.audio.playMissionComplete();
      this.onSaveProgress({
        highScore: Math.max(this.saveData.highScore, this.score),
        missionsCompleted: Math.max(this.saveData.missionsCompleted, this.missionIndex)
      });
      this.missionBuoysCollected = 0;
      this.missionCounterUnstableFelt = false;
      this.missionPenroseTriggered = false;
      this.setupMissionBeacons();
      this.bus.emit("game:missionComplete", completedIdx, completedTitle, nextTitle);
      this.emitTelemetry();
    }
    readThrustInput() {
      if (this.screen !== "playing" || this.paused) return { tx: 0, ty: 0 };
      let tx = 0;
      let ty = 0;
      if (this.cursors && this.wasd) {
        if (this.cursors.left.isDown || this.wasd.A.isDown) tx -= 1;
        if (this.cursors.right.isDown || this.wasd.D.isDown) tx += 1;
        if (this.cursors.up.isDown || this.wasd.W.isDown) ty -= 1;
        if (this.cursors.down.isDown || this.wasd.S.isDown) ty += 1;
      }
      if (this.pointerDown) {
        const dx = this.pointerCurrX - this.pointerStartX;
        const dy = this.pointerCurrY - this.pointerStartY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          const mag = Math.min(1, (dist - 10) / 55);
          tx += dx / dist * mag;
          ty += dy / dist * mag;
        }
      }
      if (typeof navigator !== "undefined" && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = pads?.[0];
        if (pad) {
          const gx = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
          const gy = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
          tx += gx;
          ty += gy;
          if (pad.buttons[0]?.pressed) {
            this.triggerPenroseSplit();
          }
        }
      }
      const len = Math.hypot(tx, ty);
      if (len > 1) {
        tx /= len;
        ty /= len;
      }
      return { tx, ty };
    }
    stepSimulation(dt) {
      const safeDt = Math.min(dt, 0.05);
      this.simTime += safeDt;
      this.gridPhase += safeDt * (0.35 + this.spin * 1.1);
      if (this.screen === "title") {
        const res2 = stepShipPhysics(this.ship, safeDt, 0, 0, this.spin);
        this.currentZone = res2.zone;
        this.currentEnergy = res2.energy;
        this.currentAngularMomentum = res2.angularMomentum;
        if (res2.hitHorizon) {
          this.ship = createLaunchOrbitState("corotating", this.spin);
          this.trailPoints = [];
        }
        this.updateShipHeading(0, 0, safeDt);
        this.recordTrail();
        return;
      }
      if (this.paused) return;
      const { tx, ty } = this.readThrustInput();
      const isThrusting = Math.hypot(tx, ty) > 0.08;
      if (isThrusting) {
        this.audio.playThrust();
        this.spawnThrusterParticles(tx, ty);
      }
      const res = stepShipPhysics(this.ship, safeDt, tx, ty, this.spin);
      this.currentZone = res.zone;
      this.currentEnergy = res.energy;
      this.currentAngularMomentum = res.angularMomentum;
      this.updateShipHeading(tx, ty, safeDt);
      this.recordTrail();
      const radii = computeKerrRadii(this.spin);
      for (let i = this.activeBallasts.length - 1; i >= 0; i--) {
        const b = this.activeBallasts[i];
        b.life -= safeDt;
        const r = Math.max(0.3, Math.hypot(b.x, b.y));
        b.vx += -b.x / r * (18 / (r * r)) * safeDt;
        b.vy += -b.y / r * (18 / (r * r)) * safeDt;
        b.x += b.vx * safeDt;
        b.y += b.vy * safeDt;
        b.sprite.setPosition(this.toScreenX(b.x), this.toScreenY(b.y));
        b.sprite.rotation += safeDt * 4.5;
        const shrink = Math.max(0, Math.min(1, (r - radii.rHorizon * 0.7) / 1.2));
        b.sprite.setAlpha(Math.min(1, b.life) * shrink);
        if (r <= radii.rHorizon * 0.85 || b.life <= 0) {
          b.sprite.destroy();
          this.activeBallasts.splice(i, 1);
        }
      }
      for (const b of this.beacons) {
        if (b.collected) continue;
        b.angle -= frameDraggingOmega(b.radiusRg, this.spin) * 0.35 * safeDt;
        const bx = Math.cos(b.angle) * b.radiusRg;
        const by = Math.sin(b.angle) * b.radiusRg;
        b.sprite.setPosition(this.toScreenX(bx), this.toScreenY(by));
        b.sprite.rotation += safeDt * 1.1;
        const dist = Math.hypot(this.ship.x - bx, this.ship.y - by);
        if (dist < 0.72) {
          b.collected = true;
          b.sprite.setVisible(false);
          this.score += 150;
          this.missionBuoysCollected++;
          this.audio.playBeacon();
          this.shockwaves.push({
            x: this.toScreenX(bx),
            y: this.toScreenY(by),
            radius: 8,
            maxRadius: 65 * this.worldScale,
            alpha: 0.9,
            color: 5956863
          });
          this.bus.emit("game:banner", `Telemetry Buoy Logged! (+150 Score)`);
          if (this.missionIndex === 0 && this.missionBuoysCollected >= MISSIONS[0].targetCount) {
            this.completeCurrentMission();
          }
        }
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, safeDt * 5.5) + 40 * safeDt;
        sw.alpha -= safeDt * 1.45;
        if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.life -= safeDt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      this.frameDraggingPopupTimer += safeDt;
      if (this.frameDraggingPopupTimer > 4.5 && !this.seenConcepts.has("frame_dragging")) {
        this.maybeTriggerConcept("frame_dragging");
      }
      if (res.zone === "ERGOSPHERE" && this.prevZone !== "ERGOSPHERE") {
        this.audio.playErgosphereEnter();
        this.bus.emit("game:banner", "Entered Ergosphere! Drop Ballast now for a Penrose Slingshot!");
        this.maybeTriggerConcept("ergosphere");
      }
      this.prevZone = res.zone;
      if (res.hitHorizon) {
        this.audio.playHorizonWarn();
        if (!this.seenConcepts.has("event_horizon")) {
          this.maybeTriggerConcept("event_horizon");
        } else {
          this.bus.emit("game:banner", "Crossed Event Horizon! Resetting to Safe Orbit...");
          this.launchOrbit(this.orbitMode, true);
        }
        return;
      }
      if (this.missionIndex === 1) {
        if (this.orbitMode === "counterrotating" && res.isCounterUnstable) {
          if (!this.missionCounterUnstableFelt) {
            this.missionCounterUnstableFelt = true;
            this.bus.emit("game:banner", "Counter-Rot Instability Felt! Now escape outward or switch to Co-Rot!");
          }
        } else if (this.missionCounterUnstableFelt && (res.rRg > radii.rIscoRetro * 0.96 || this.orbitMode === "corotating")) {
          this.completeCurrentMission();
        }
      }
      if (this.missionIndex === 2 && this.missionPenroseTriggered && res.zone === "SAFE_SPACE" && res.rRg > radii.rErgosphere + 1.2) {
        this.completeCurrentMission();
      }
      if (this.missionIndex === 3 && this.spin >= 0.945 && this.missionPenroseTriggered && (this.currentEnergy >= 1.22 || this.missionPenrosePeakEnergy >= 1.22) && res.rRg > radii.rErgosphere + 0.8) {
        this.onSaveProgress({
          bestEnergy: Math.max(this.saveData.bestEnergy, this.currentEnergy)
        });
        this.completeCurrentMission();
      }
      this.telemetryAccum += safeDt;
      if (this.telemetryAccum >= 0.05) {
        this.telemetryAccum = 0;
        this.emitTelemetry(res.isCounterUnstable);
      }
    }
    updateShipHeading(tx, ty, dt) {
      const thrustMag = Math.hypot(tx, ty);
      let targetAngle = this.ship.heading;
      if (thrustMag > 0.1) {
        targetAngle = Math.atan2(ty, tx);
      } else if (Math.hypot(this.ship.vx, this.ship.vy) > 0.2) {
        targetAngle = Math.atan2(this.ship.vy, this.ship.vx);
      }
      let diff = targetAngle - this.ship.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.ship.heading += diff * Math.min(1, dt * 10);
    }
    recordTrail() {
      const last = this.trailPoints[this.trailPoints.length - 1];
      if (!last || Math.hypot(this.ship.x - last.x, this.ship.y - last.y) > 0.1) {
        this.trailPoints.push({
          x: this.ship.x,
          y: this.ship.y,
          boosted: this.ship.penroseBoosted && this.ship.penroseBoostTimer > 0,
          retro: this.currentAngularMomentum < -0.2
        });
        if (this.trailPoints.length > 95) {
          this.trailPoints.shift();
        }
      }
    }
    spawnThrusterParticles(tx, ty) {
      if (this.particles.length > 90) return;
      const sx = this.toScreenX(this.ship.x);
      const sy = this.toScreenY(this.ship.y);
      const backX = -tx;
      const backY = -ty;
      const offset = 16 * this.worldScale;
      this.particles.push({
        x: sx + backX * offset + (Math.random() - 0.5) * 4,
        y: sy + backY * offset + (Math.random() - 0.5) * 4,
        vx: backX * (85 + Math.random() * 55) + (Math.random() - 0.5) * 20,
        vy: backY * (85 + Math.random() * 55) + (Math.random() - 0.5) * 20,
        life: 0.28 + Math.random() * 0.18,
        maxLife: 0.46,
        color: this.ship.penroseBoostTimer > 0 ? 16769420 : 5956863,
        size: 2.5 + Math.random() * 2
      });
    }
    emitTelemetry(isCounterUnstable = false) {
      const radii = computeKerrRadii(this.spin);
      const rRg = Math.hypot(this.ship.x, this.ship.y);
      const canPenroseSplit = this.ship.hasBallast && rRg <= radii.rErgosphere && rRg > radii.rHorizon;
      let missionTitle = "Free Relativistic Lab";
      let missionDesc = "Tune Spin (a/M) from 0.00 to 0.99, compare ISCOs, and surf the Ergosphere!";
      let missionProgressText = "Free Mode";
      if (this.missionIndex < MISSIONS.length) {
        const m = MISSIONS[this.missionIndex];
        missionTitle = m.title;
        missionDesc = m.desc;
        if (this.missionIndex === 0) {
          missionProgressText = `${this.missionBuoysCollected} / ${m.targetCount}`;
        } else if (this.missionIndex === 1) {
          missionProgressText = this.missionCounterUnstableFelt ? "Recover!" : "Test ISCO";
        } else if (this.missionIndex === 2) {
          missionProgressText = this.missionPenroseTriggered ? "Escape!" : "Enter Ergo";
        } else {
          missionProgressText = `E ${this.currentEnergy.toFixed(2)} / 1.22`;
        }
      }
      const snapshot = {
        zone: this.currentZone,
        zoneLabel: zoneDisplayName(this.currentZone),
        energy: this.currentEnergy,
        angularMomentum: this.currentAngularMomentum,
        spin: this.spin,
        radiusRg: rRg,
        rHorizon: radii.rHorizon,
        rErgosphere: radii.rErgosphere,
        rIscoPro: radii.rIscoPro,
        rIscoRetro: radii.rIscoRetro,
        orbitMode: this.orbitMode,
        hasBallast: this.ship.hasBallast,
        canPenroseSplit,
        penroseBoosted: this.ship.penroseBoostTimer > 0,
        score: this.score,
        missionIndex: this.missionIndex,
        missionCount: MISSIONS.length,
        missionTitle,
        missionDesc,
        missionProgressText,
        isCounterUnstable
      };
      this.bus.emit("game:telemetry", snapshot);
    }
    toScreenX(xRg) {
      return this.centerX + xRg * RG_PX * this.worldScale;
    }
    toScreenY(yRg) {
      return this.centerY + yRg * RG_PX * this.worldScale;
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
      this.drawWorld();
    }
    drawWorld() {
      const radii = computeKerrRadii(this.spin);
      const pxPerRg = RG_PX * this.worldScale;
      this.drawSpacetimeGrid(radii.rHorizon, radii.rErgosphere, pxPerRg);
      this.drawRelativisticZones(radii, pxPerRg);
      this.drawTrailAndVfx();
      const sx = this.toScreenX(this.ship.x);
      const sy = this.toScreenY(this.ship.y);
      this.shipSprite.setPosition(sx, sy);
      this.shipSprite.setRotation(this.ship.heading + Math.PI / 2);
      if (this.ship.hasBallast) {
        const tailDist = 14 * this.worldScale;
        this.shipBallastBadge.setVisible(true).setPosition(sx - Math.cos(this.ship.heading) * tailDist, sy - Math.sin(this.ship.heading) * tailDist).setRotation(this.simTime * 1.4);
      } else {
        this.shipBallastBadge.setVisible(false);
      }
    }
    drawSpacetimeGrid(rHorizon, rErgo, pxPerRg) {
      const g = this.gridGraphics;
      g.clear();
      const maxR = 11.4;
      const minR = rHorizon * 1.01;
      const numRings = 11;
      const numSpokes = 24;
      for (let i = 0; i < numRings; i++) {
        const frac = i / (numRings - 1);
        const r = minR + frac * (maxR - minR);
        const nearErgo = Math.exp(-Math.pow((r - rErgo) / 1.4, 2));
        const alpha = 0.08 + nearErgo * 0.22;
        g.lineStyle(1, 16041042, alpha);
        g.strokeCircle(this.centerX, this.centerY, r * pxPerRg);
      }
      const samples = 26;
      for (let s = 0; s < numSpokes; s++) {
        const baseAngle = s / numSpokes * Math.PI * 2;
        const isMajor = s % 3 === 0;
        g.lineStyle(isMajor ? 1.4 : 0.9, 16041042, isMajor ? 0.34 : 0.16);
        g.beginPath();
        for (let k = 0; k <= samples; k++) {
          const t = k / samples;
          const r = minR + Math.pow(t, 1.55) * (maxR - minR);
          const omega = frameDraggingOmega(r, this.spin);
          const twist = -(omega * 1.85 + Math.sin(this.gridPhase + r * 0.4) * 0.03 * this.spin) - this.gridPhase * 0.12 * this.spin * (2.5 / (r + 0.8));
          const angle = baseAngle + twist;
          const px = this.centerX + Math.cos(angle) * r * pxPerRg;
          const py = this.centerY + Math.sin(angle) * r * pxPerRg;
          if (k === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }
    }
    drawRelativisticZones(radii, pxPerRg) {
      const g = this.zoneGraphics;
      g.clear();
      const rRetroPx = radii.rIscoRetro * pxPerRg;
      const dashCount = 48;
      g.lineStyle(1.6, 16091704, 0.55);
      for (let i = 0; i < dashCount; i += 2) {
        const a0 = i / dashCount * Math.PI * 2;
        const a1 = (i + 1) / dashCount * Math.PI * 2;
        g.beginPath();
        g.arc(this.centerX, this.centerY, rRetroPx, a0, a1, false);
        g.strokePath();
      }
      this.labelIscoRetro.setPosition(this.centerX, this.centerY - rRetroPx - 10);
      const rProPx = radii.rIscoPro * pxPerRg;
      g.lineStyle(2, 5956863, 0.65);
      g.strokeCircle(this.centerX, this.centerY, rProPx);
      this.labelIscoPro.setPosition(this.centerX, this.centerY + rProPx + 11);
      const rErgoPx = radii.rErgosphere * pxPerRg;
      const rHorPx = radii.rHorizon * pxPerRg;
      const oblateness = 1 - this.spin * 0.08;
      if (this.spin > 0.02) {
        const pulse = 0.88 + 0.12 * Math.sin(this.simTime * 3.2);
        g.fillStyle(16041042, 0.16 * pulse);
        g.fillEllipse(this.centerX, this.centerY, rErgoPx * 2, rErgoPx * 2 * oblateness);
        g.lineStyle(2.5, 16769420, 0.85 * pulse);
        g.strokeEllipse(this.centerX, this.centerY, rErgoPx * 2, rErgoPx * 2 * oblateness);
        const chevCount = 6;
        const midR = (rHorPx + rErgoPx) * 0.52;
        g.lineStyle(1.6, 16769420, 0.65);
        for (let i = 0; i < chevCount; i++) {
          const ang = i / chevCount * Math.PI * 2 - this.simTime * (1.2 + this.spin * 1.8);
          const cx = this.centerX + Math.cos(ang) * midR;
          const cy = this.centerY + Math.sin(ang) * midR * oblateness;
          const tanAng = ang - Math.PI / 2;
          const len = 6 * this.worldScale;
          g.beginPath();
          g.moveTo(cx - Math.cos(tanAng - 0.5) * len, cy - Math.sin(tanAng - 0.5) * len);
          g.lineTo(cx, cy);
          g.lineTo(cx - Math.cos(tanAng + 0.5) * len, cy - Math.sin(tanAng + 0.5) * len);
          g.strokePath();
        }
        this.labelErgo.setVisible(true).setPosition(this.centerX, this.centerY - Math.max(rErgoPx * oblateness, rProPx) - 12);
      } else {
        this.labelErgo.setVisible(false);
      }
      g.lineStyle(4, 16758861, 0.35);
      g.strokeEllipse(this.centerX, this.centerY, (rHorPx + 3) * 2, (rHorPx + 3) * 2 * oblateness);
      g.lineStyle(1.8, 16773314, 0.9);
      g.strokeEllipse(this.centerX, this.centerY, (rHorPx + 1) * 2, (rHorPx + 1) * 2 * oblateness);
      g.fillStyle(131848, 1);
      g.fillEllipse(this.centerX, this.centerY, rHorPx * 2, rHorPx * 2 * oblateness);
      this.labelHorizon.setPosition(this.centerX, this.centerY).setVisible(rHorPx >= 24);
    }
    drawTrailAndVfx() {
      const tg = this.trailGraphics;
      tg.clear();
      if (this.trailPoints.length > 1) {
        for (let i = 1; i < this.trailPoints.length; i++) {
          const p0 = this.trailPoints[i - 1];
          const p1 = this.trailPoints[i];
          const alpha = i / this.trailPoints.length * 0.8;
          const color = p1.boosted ? 16769420 : p1.retro ? 16091704 : 5956863;
          tg.lineStyle(p1.boosted ? 3 : 2, color, alpha);
          tg.beginPath();
          tg.moveTo(this.toScreenX(p0.x), this.toScreenY(p0.y));
          tg.lineTo(this.toScreenX(p1.x), this.toScreenY(p1.y));
          tg.strokePath();
        }
      }
      const vg = this.vfxGraphics;
      vg.clear();
      for (const sw of this.shockwaves) {
        vg.lineStyle(2.5, sw.color, Math.max(0, sw.alpha));
        vg.strokeCircle(sw.x, sw.y, sw.radius);
      }
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        vg.fillStyle(p.color, a);
        vg.fillCircle(p.x, p.y, p.size * a);
      }
      if (this.ship.penroseBoostTimer > 0) {
        const sx = this.toScreenX(this.ship.x);
        const sy = this.toScreenY(this.ship.y);
        const pulse = 0.55 + 0.35 * Math.sin(this.simTime * 14);
        vg.lineStyle(2.2, 16769420, pulse);
        vg.strokeCircle(sx, sy, 26 * this.worldScale);
      }
      if (this.pointerDown && this.screen === "playing" && !this.paused) {
        vg.lineStyle(2, 16041042, 0.55);
        vg.strokeCircle(this.pointerStartX, this.pointerStartY, 24);
        vg.beginPath();
        vg.moveTo(this.pointerStartX, this.pointerStartY);
        vg.lineTo(this.pointerCurrX, this.pointerCurrY);
        vg.strokePath();
        vg.fillStyle(16769420, 0.85);
        vg.fillCircle(this.pointerCurrX, this.pointerCurrY, 6);
      }
    }
  };

  // src/ui/hud.ts
  var HudController = class {
    bus;
    isTouch;
    titleOverlay;
    uiRoot;
    btnStart;
    titleControlsHint;
    zonePill;
    statEnergy;
    statMomentum;
    statSpin;
    statScore;
    missionTag;
    missionProgress;
    missionTitle;
    missionDesc;
    statusBanner;
    bannerTimeout = null;
    btnCoRot;
    btnCounterRot;
    btnReset;
    spinSlider;
    spinSliderVal;
    btnPenrose;
    btnGuide;
    btnMute;
    modalBackdrop;
    modalKicker;
    modalTitle;
    modalBody;
    modalAnalogy;
    modalVocab;
    modalGuideList;
    modalBtnPrimary;
    modalBtnSecondary;
    tutorialBar;
    tutKicker;
    tutTitle;
    tutBody;
    tutSkip;
    tutNext;
    modalOpen = false;
    modalOnPrimary = null;
    modalOnSecondary = null;
    tutorialStepIndex = 0;
    tutorialOnDone = null;
    constructor(bus) {
      this.bus = bus;
      this.isTouch = typeof window !== "undefined" && (window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window);
      this.titleOverlay = document.getElementById("title-overlay");
      this.uiRoot = document.getElementById("ui-root");
      this.btnStart = document.getElementById("btn-start");
      this.titleControlsHint = document.getElementById("title-controls-hint");
      this.zonePill = document.getElementById("zone-pill");
      this.statEnergy = document.getElementById("stat-energy");
      this.statMomentum = document.getElementById("stat-momentum");
      this.statSpin = document.getElementById("stat-spin");
      this.statScore = document.getElementById("stat-score");
      this.missionTag = document.getElementById("mission-tag");
      this.missionProgress = document.getElementById("mission-progress");
      this.missionTitle = document.getElementById("mission-title");
      this.missionDesc = document.getElementById("mission-desc");
      this.statusBanner = document.getElementById("status-banner");
      this.btnCoRot = document.getElementById("btn-corot");
      this.btnCounterRot = document.getElementById("btn-counterrot");
      this.btnReset = document.getElementById("btn-reset");
      this.spinSlider = document.getElementById("spin-slider");
      this.spinSliderVal = document.getElementById("spin-slider-val");
      this.btnPenrose = document.getElementById("btn-penrose");
      this.btnGuide = document.getElementById("btn-guide");
      this.btnMute = document.getElementById("btn-mute");
      this.modalBackdrop = document.getElementById("modal-backdrop");
      this.modalKicker = document.getElementById("modal-kicker");
      this.modalTitle = document.getElementById("modal-title");
      this.modalBody = document.getElementById("modal-body");
      this.modalAnalogy = document.getElementById("modal-analogy");
      this.modalVocab = document.getElementById("modal-vocab");
      this.modalGuideList = document.getElementById("modal-guide-list");
      this.modalBtnPrimary = document.getElementById("modal-btn-primary");
      this.modalBtnSecondary = document.getElementById("modal-btn-secondary");
      this.tutorialBar = document.getElementById("tutorial-bar");
      this.tutKicker = document.getElementById("tut-kicker");
      this.tutTitle = document.getElementById("tut-title");
      this.tutBody = document.getElementById("tut-body");
      this.tutSkip = document.getElementById("tut-skip");
      this.tutNext = document.getElementById("tut-next");
      if (this.isTouch) {
        this.titleControlsHint.textContent = "Drag Anywhere to Thrust \u2022 Tap Buttons for Orbits & Penrose Split";
      }
      this.bindControls();
      this.bindBus();
    }
    bindControls() {
      this.btnStart.addEventListener("click", () => {
        this.titleOverlay.classList.add("hidden");
        this.uiRoot.classList.remove("hidden");
        this.bus.emit("game:start");
      });
      this.btnCoRot.addEventListener("click", () => {
        this.bus.emit("ui:launchOrbit", "corotating");
      });
      this.btnCounterRot.addEventListener("click", () => {
        this.bus.emit("ui:launchOrbit", "counterrotating");
      });
      this.btnReset.addEventListener("click", () => {
        this.bus.emit("ui:resetOrbit");
      });
      this.spinSlider.addEventListener("input", () => {
        const val = parseFloat(this.spinSlider.value);
        this.spinSliderVal.textContent = val.toFixed(2);
        this.bus.emit("ui:setSpin", val);
      });
      this.btnPenrose.addEventListener("click", () => {
        this.bus.emit("ui:triggerPenrose");
      });
      this.btnGuide.addEventListener("click", () => {
        this.openFieldGuide();
      });
      this.btnMute.addEventListener("click", () => {
        this.bus.emit("ui:toggleMute");
      });
      this.tutNext.addEventListener("click", () => {
        const steps = getTutorialSteps(this.isTouch);
        this.tutorialStepIndex++;
        if (this.tutorialStepIndex >= steps.length) {
          this.closeTutorial();
        } else {
          this.renderTutorialStep();
        }
      });
      this.tutSkip.addEventListener("click", () => {
        this.closeTutorial();
      });
      this.modalBtnPrimary.addEventListener("click", () => {
        const cb = this.modalOnPrimary;
        if (cb) {
          cb();
        } else {
          this.closeModal();
        }
      });
      this.modalBtnSecondary.addEventListener("click", () => {
        const cb = this.modalOnSecondary;
        if (cb) {
          cb();
        } else {
          this.closeModal();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (this.modalOpen && (e.key === "Enter" || e.key === "Escape")) {
          e.preventDefault();
          if (this.modalOnPrimary) {
            this.modalOnPrimary();
          } else {
            this.closeModal();
          }
        }
      });
    }
    bindBus() {
      this.bus.on("game:telemetry", (t) => this.renderTelemetry(t));
      this.bus.on("game:concept", (id) => this.openConceptModal(id));
      this.bus.on("game:banner", (text, ms) => this.showBanner(text, ms));
      this.bus.on("game:missionComplete", (idx, title, nextTitle) => {
        this.openMissionCompleteModal(idx, title, nextTitle);
      });
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
    }
    isModalOpen() {
      return this.modalOpen;
    }
    dismissModal() {
      if (this.modalOpen) {
        if (this.modalOnPrimary) {
          this.modalOnPrimary();
        } else {
          this.closeModal();
        }
        return;
      }
      if (!this.tutorialBar.classList.contains("hidden")) {
        this.closeTutorial();
      }
    }
    startTutorial(onDone) {
      this.tutorialStepIndex = 0;
      this.tutorialOnDone = onDone ?? null;
      this.tutorialBar.classList.remove("hidden");
      this.renderTutorialStep();
    }
    renderTutorialStep() {
      const steps = getTutorialSteps(this.isTouch);
      const step = steps[this.tutorialStepIndex];
      if (!step) {
        this.closeTutorial();
        return;
      }
      this.tutKicker.textContent = step.kicker;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = step.body;
      this.tutNext.textContent = step.primaryLabel;
      this.tutSkip.classList.toggle("hidden", this.tutorialStepIndex >= steps.length - 1);
    }
    closeTutorial() {
      this.tutorialBar.classList.add("hidden");
      const cb = this.tutorialOnDone;
      this.tutorialOnDone = null;
      cb?.();
    }
    openConceptModal(id) {
      const entry = CONCEPTS[id];
      if (!entry) return;
      this.openModal({
        kicker: entry.kicker,
        title: entry.title,
        body: entry.body,
        analogy: entry.analogy,
        vocab: entry.vocab,
        primaryLabel: id === "event_horizon" ? "Reset to Safe Orbit" : "Got It!",
        onPrimary: () => {
          this.closeModal();
          if (id === "event_horizon") {
            this.bus.emit("ui:resetOrbit");
          }
        }
      });
    }
    openMissionCompleteModal(missionIdx, title, nextTitle) {
      if (nextTitle) {
        this.openModal({
          kicker: `Mission ${missionIdx + 1} Complete!`,
          title: `${title} \u2014 Cleared`,
          body: `Outstanding relativistic navigation! Your telemetry data has been logged. Next up: ${nextTitle}.`,
          analogy: "Pro Tip: Watch how the Ergosphere widens and the Co-Rotating ISCO pulls closer whenever you increase Spin (a/M).",
          vocab: [`+500 Research Score`, `Next: ${nextTitle}`],
          primaryLabel: "Continue Mission",
          onPrimary: () => this.closeModal()
        });
      } else {
        this.openModal({
          kicker: "All 4 Missions Complete!",
          title: "Master Kerr Navigator",
          body: "You mastered Frame Dragging, Co-Rotating vs. Counter-Rotating ISCOs, and the Penrose Process! Free Relativistic Lab is now active\u2014experiment with Spin (a/M) from 0.00 (non-spinning) to 0.99 (near light-speed spin)!",
          analogy: "Try setting Spin to 0.00 to watch the Ergosphere vanish completely, then crank it back to 0.99 to see spacetime whirl!",
          vocab: ["Free Lab Unlocked", "Schwarzschild (a=0) vs Kerr (a>0)"],
          primaryLabel: "Explore Free Lab",
          onPrimary: () => this.closeModal()
        });
      }
    }
    openFieldGuide() {
      this.modalKicker.textContent = "Astrophysics Field Guide";
      this.modalTitle.textContent = "Kerr Black Hole Concepts";
      this.modalBody.textContent = "Plain-English definitions of every relativistic phenomenon you surf in Ergosphere Surf:";
      this.modalAnalogy.classList.add("hidden");
      this.modalVocab.classList.add("hidden");
      this.modalGuideList.innerHTML = "";
      const order = [
        "frame_dragging",
        "isco",
        "ergosphere",
        "penrose_process",
        "event_horizon"
      ];
      for (const id of order) {
        const c = CONCEPTS[id];
        const div = document.createElement("div");
        div.className = "guide-entry";
        div.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p>`;
        this.modalGuideList.appendChild(div);
      }
      this.modalGuideList.classList.remove("hidden");
      this.modalBtnSecondary.classList.add("hidden");
      this.modalBtnPrimary.textContent = "Back to Orbit";
      this.modalOnPrimary = () => this.closeModal();
      this.modalOnSecondary = null;
      this.uiRoot.classList.add("hidden");
      this.modalBackdrop.classList.remove("hidden");
      this.modalOpen = true;
      this.bus.emit("ui:modalOpen", true);
    }
    openModal(opts) {
      this.modalKicker.textContent = opts.kicker;
      this.modalTitle.textContent = opts.title;
      this.modalBody.textContent = opts.body;
      this.modalGuideList.classList.add("hidden");
      if (opts.analogy) {
        this.modalAnalogy.textContent = opts.analogy;
        this.modalAnalogy.classList.remove("hidden");
      } else {
        this.modalAnalogy.classList.add("hidden");
      }
      if (opts.vocab && opts.vocab.length > 0) {
        this.modalVocab.innerHTML = "";
        for (const item of opts.vocab) {
          const span = document.createElement("span");
          span.className = "vocab-chip";
          span.textContent = item;
          this.modalVocab.appendChild(span);
        }
        this.modalVocab.classList.remove("hidden");
      } else {
        this.modalVocab.classList.add("hidden");
      }
      this.modalBtnPrimary.textContent = opts.primaryLabel;
      this.modalOnPrimary = opts.onPrimary ?? null;
      if (opts.secondaryLabel) {
        this.modalBtnSecondary.textContent = opts.secondaryLabel;
        this.modalBtnSecondary.classList.remove("hidden");
        this.modalOnSecondary = opts.onSecondary ?? null;
      } else {
        this.modalBtnSecondary.classList.add("hidden");
        this.modalOnSecondary = null;
      }
      this.uiRoot.classList.add("hidden");
      this.modalBackdrop.classList.remove("hidden");
      this.modalOpen = true;
      this.bus.emit("ui:modalOpen", true);
    }
    closeModal() {
      this.modalBackdrop.classList.add("hidden");
      this.uiRoot.classList.remove("hidden");
      this.modalOpen = false;
      this.modalOnPrimary = null;
      this.modalOnSecondary = null;
      this.bus.emit("ui:modalOpen", false);
    }
    showBanner(text, durationMs = 3200) {
      this.statusBanner.textContent = text;
      this.statusBanner.classList.remove("hidden");
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
      }
      this.bannerTimeout = window.setTimeout(() => {
        this.statusBanner.classList.add("hidden");
        this.bannerTimeout = null;
      }, durationMs);
    }
    renderTelemetry(t) {
      this.zonePill.textContent = t.zoneLabel;
      this.zonePill.className = "zone-pill";
      if (t.zone === "EVENT_HORIZON") this.zonePill.classList.add("zone-horizon");
      else if (t.zone === "ERGOSPHERE") this.zonePill.classList.add("zone-ergosphere");
      else if (t.zone === "ISCO_ZONE") this.zonePill.classList.add("zone-isco");
      else this.zonePill.classList.add("zone-safe");
      this.statEnergy.textContent = t.energy.toFixed(3);
      this.statEnergy.classList.toggle("boosted", t.penroseBoosted || t.energy >= 1.15);
      const sign = t.angularMomentum >= 0 ? "+" : "";
      this.statMomentum.textContent = `${sign}${t.angularMomentum.toFixed(2)}`;
      this.statSpin.textContent = t.spin.toFixed(2);
      this.statScore.textContent = String(Math.round(t.score));
      if (Math.abs(parseFloat(this.spinSlider.value) - t.spin) > 5e-3) {
        this.spinSlider.value = t.spin.toFixed(2);
        this.spinSliderVal.textContent = t.spin.toFixed(2);
      }
      this.btnCoRot.classList.toggle("active-pro", t.orbitMode === "corotating");
      this.btnCounterRot.classList.toggle("active-retro", t.orbitMode === "counterrotating");
      if (t.missionIndex < t.missionCount) {
        this.missionTag.textContent = `Mission ${t.missionIndex + 1} / ${t.missionCount}`;
      } else {
        this.missionTag.textContent = "Free Relativistic Lab";
      }
      this.missionProgress.textContent = t.missionProgressText;
      this.missionTitle.textContent = t.missionTitle;
      this.missionDesc.textContent = t.missionDesc;
      if (t.canPenroseSplit) {
        this.btnPenrose.classList.add("ready");
        this.btnPenrose.textContent = this.isTouch ? "DROP BALLAST \u2014 PENROSE SPLIT!" : "DROP BALLAST [SPACE]";
      } else if (!t.hasBallast) {
        this.btnPenrose.classList.remove("ready");
        this.btnPenrose.textContent = "Penrose Boosted! Escape to Recharge";
      } else {
        this.btnPenrose.classList.remove("ready");
        this.btnPenrose.textContent = "Drop Ballast (Dive into Ergosphere)";
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestEnergy: 1,
    missionsCompleted: 0,
    seenConcepts: [],
    tutorialDone: false
  };
  async function hydrateSave() {
    try {
      const raw = await loadState("ergosphere_surf_save", DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
      return {
        schemaVersion: 1,
        highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
        bestEnergy: Number.isFinite(raw.bestEnergy) ? Number(raw.bestEnergy) : 1,
        missionsCompleted: Number.isFinite(raw.missionsCompleted) ? Number(raw.missionsCompleted) : 0,
        seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
        tutorialDone: Boolean(raw.tutorialDone)
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => window.setTimeout(resolve, 1200))
        ]);
      } catch {
      }
    }
    const bus = new eventemitter3_default();
    const audio = new GameAudio();
    void audio.preload();
    const saveData = await hydrateSave();
    const hud = new HudController(bus);
    hud.setMuteLabel(audio.isMuted());
    bus.on("ui:toggleMute", () => {
      const muted = audio.toggleMute();
      hud.setMuteLabel(muted);
    });
    const persistProgress = (patch) => {
      Object.assign(saveData, patch);
      void saveState("ergosphere_surf_save", saveData);
    };
    const scene = new OrbitalScene(bus, audio, saveData, persistProgress);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#060811",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    });
    let tutorialShownThisSession = false;
    bus.on("game:start", () => {
      if (!tutorialShownThisSession) {
        tutorialShownThisSession = true;
        hud.startTutorial(() => {
          persistProgress({ tutorialDone: true });
        });
      }
    });
    registerAutoSave(
      () => ({
        ergosphere_surf_save: {
          ...saveData,
          highScore: Math.max(saveData.highScore, Math.round(scene.score))
        }
      }),
      { intervalMs: 12e3 }
    );
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return {
          screen: scene.screen,
          score: Math.round(scene.score),
          lives: 1,
          zone: scene.currentZone,
          energy: Number(scene.currentEnergy.toFixed(3)),
          spin: Number(scene.spin.toFixed(3)),
          missionIndex: scene.missionIndex,
          modalOpen: hud.isModalOpen(),
          player: {
            x: Number((scene.ship?.x ?? 0).toFixed(3)),
            y: Number((scene.ship?.y ?? 0).toFixed(3)),
            vx: Number((scene.ship?.vx ?? 0).toFixed(3)),
            vy: Number((scene.ship?.vy ?? 0).toFixed(3)),
            r: Number(Math.hypot(scene.ship?.x ?? 0, scene.ship?.y ?? 0).toFixed(3))
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        scene.paused = true;
      },
      resume() {
        scene.paused = false;
      },
      launchOrbit(mode) {
        scene.launchOrbit(mode);
      },
      triggerPenrose() {
        return scene.triggerPenroseSplit();
      },
      dismissModal() {
        hud.dismissModal();
      },
      setSpin(spin) {
        scene.setSpin(spin);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUx3RXM3Vy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9PcmJpdGFsU2NlbmUudHMiLCAiLi4vc3JjL2RhdGEvZWR1Y2F0aW9uLnRzIiwgIi4uL3NyYy9waHlzaWNzL2tlcnJQaHlzaWNzLnRzIiwgIi4uL3NyYy91aS9odWQudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBPcmJpdGFsU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9PcmJpdGFsU2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvaHVkJztcbmltcG9ydCB0eXBlIHsgR2FtZUV2ZW50cywgT3JiaXRNb2RlLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RFbmVyZ3k6IDEuMCxcbiAgbWlzc2lvbnNDb21wbGV0ZWQ6IDAsXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHR1dG9yaWFsRG9uZTogZmFsc2UsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PignZXJnb3NwaGVyZV9zdXJmX3NhdmUnLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IE51bWJlcihyYXcuaGlnaFNjb3JlKSA6IDAsXG4gICAgICBiZXN0RW5lcmd5OiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RFbmVyZ3kpID8gTnVtYmVyKHJhdy5iZXN0RW5lcmd5KSA6IDEuMCxcbiAgICAgIG1pc3Npb25zQ29tcGxldGVkOiBOdW1iZXIuaXNGaW5pdGUocmF3Lm1pc3Npb25zQ29tcGxldGVkKSA/IE51bWJlcihyYXcubWlzc2lvbnNDb21wbGV0ZWQpIDogMCxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKSA/IHJhdy5zZWVuQ29uY2VwdHMgOiBbXSxcbiAgICAgIHR1dG9yaWFsRG9uZTogQm9vbGVhbihyYXcudHV0b3JpYWxEb25lKSxcbiAgICB9O1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBidW5kbGVkIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyBsYWJlbHNcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LFxuICAgICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gd2luZG93LnNldFRpbWVvdXQocmVzb2x2ZSwgMTIwMCkpLFxuICAgICAgXSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmUgZm9udCByYWNlIGZhaWx1cmVcbiAgICB9XG4gIH1cblxuICBjb25zdCBidXMgPSBuZXcgRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+KCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBzYXZlRGF0YSA9IGF3YWl0IGh5ZHJhdGVTYXZlKCk7XG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKGJ1cyk7XG4gIGh1ZC5zZXRNdXRlTGFiZWwoYXVkaW8uaXNNdXRlZCgpKTtcblxuICBidXMub24oJ3VpOnRvZ2dsZU11dGUnLCAoKSA9PiB7XG4gICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaHVkLnNldE11dGVMYWJlbChtdXRlZCk7XG4gIH0pO1xuXG4gIGNvbnN0IHBlcnNpc3RQcm9ncmVzcyA9IChwYXRjaDogUGFydGlhbDxTYXZlRGF0YT4pID0+IHtcbiAgICBPYmplY3QuYXNzaWduKHNhdmVEYXRhLCBwYXRjaCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2VyZ29zcGhlcmVfc3VyZl9zYXZlJywgc2F2ZURhdGEpO1xuICB9O1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IE9yYml0YWxTY2VuZShidXMsIGF1ZGlvLCBzYXZlRGF0YSwgcGVyc2lzdFByb2dyZXNzKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA2MDgxMScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIFRyaWdnZXIgaW50ZXJhY3RpdmUgb25ib2FyZGluZyB0dXRvcmlhbCBvbiBmaXJzdCBMYXVuY2ggTWlzc2lvblxuICBsZXQgdHV0b3JpYWxTaG93blRoaXNTZXNzaW9uID0gZmFsc2U7XG4gIGJ1cy5vbignZ2FtZTpzdGFydCcsICgpID0+IHtcbiAgICBpZiAoIXR1dG9yaWFsU2hvd25UaGlzU2Vzc2lvbikge1xuICAgICAgdHV0b3JpYWxTaG93blRoaXNTZXNzaW9uID0gdHJ1ZTtcbiAgICAgIGh1ZC5zdGFydFR1dG9yaWFsKCgpID0+IHtcbiAgICAgICAgcGVyc2lzdFByb2dyZXNzKHsgdHV0b3JpYWxEb25lOiB0cnVlIH0pO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBSZWdpc3RlciBwZXJpb2RpYyAvIHRhYi1jbG9zZSBhdXRvLXNhdmVcbiAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiAoe1xuICAgICAgZXJnb3NwaGVyZV9zdXJmX3NhdmU6IHtcbiAgICAgICAgLi4uc2F2ZURhdGEsXG4gICAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgoc2F2ZURhdGEuaGlnaFNjb3JlLCBNYXRoLnJvdW5kKHNjZW5lLnNjb3JlKSksXG4gICAgICB9LFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICApO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogc2NlbmUuc2NyZWVuLFxuICAgICAgICBzY29yZTogTWF0aC5yb3VuZChzY2VuZS5zY29yZSksXG4gICAgICAgIGxpdmVzOiAxLFxuICAgICAgICB6b25lOiBzY2VuZS5jdXJyZW50Wm9uZSxcbiAgICAgICAgZW5lcmd5OiBOdW1iZXIoc2NlbmUuY3VycmVudEVuZXJneS50b0ZpeGVkKDMpKSxcbiAgICAgICAgc3BpbjogTnVtYmVyKHNjZW5lLnNwaW4udG9GaXhlZCgzKSksXG4gICAgICAgIG1pc3Npb25JbmRleDogc2NlbmUubWlzc2lvbkluZGV4LFxuICAgICAgICBtb2RhbE9wZW46IGh1ZC5pc01vZGFsT3BlbigpLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICB4OiBOdW1iZXIoKHNjZW5lLnNoaXA/LnggPz8gMCkudG9GaXhlZCgzKSksXG4gICAgICAgICAgeTogTnVtYmVyKChzY2VuZS5zaGlwPy55ID8/IDApLnRvRml4ZWQoMykpLFxuICAgICAgICAgIHZ4OiBOdW1iZXIoKHNjZW5lLnNoaXA/LnZ4ID8/IDApLnRvRml4ZWQoMykpLFxuICAgICAgICAgIHZ5OiBOdW1iZXIoKHNjZW5lLnNoaXA/LnZ5ID8/IDApLnRvRml4ZWQoMykpLFxuICAgICAgICAgIHI6IE51bWJlcihNYXRoLmh5cG90KHNjZW5lLnNoaXA/LnggPz8gMCwgc2NlbmUuc2hpcD8ueSA/PyAwKS50b0ZpeGVkKDMpKSxcbiAgICAgICAgfSxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzY2VuZS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIGxhdW5jaE9yYml0KG1vZGU6IE9yYml0TW9kZSkge1xuICAgICAgc2NlbmUubGF1bmNoT3JiaXQobW9kZSk7XG4gICAgfSxcbiAgICB0cmlnZ2VyUGVucm9zZSgpIHtcbiAgICAgIHJldHVybiBzY2VuZS50cmlnZ2VyUGVucm9zZVNwbGl0KCk7XG4gICAgfSxcbiAgICBkaXNtaXNzTW9kYWwoKSB7XG4gICAgICBodWQuZGlzbWlzc01vZGFsKCk7XG4gICAgfSxcbiAgICBzZXRTcGluKHNwaW46IG51bWJlcikge1xuICAgICAgc2NlbmUuc2V0U3BpbihzcGluKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSByZWFkb25seSBtZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgIHNmeFZvbHVtZTogMC42MixcbiAgICBtdXRlU3RvcmFnZUtleTogJ2VyZ29zcGhlcmVfc3VyZl9tdXRlZCcsXG4gICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgfSk7XG5cbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2VyZ29zcGhlcmUubXAzJyxcbiAgICAgICAgdGhydXN0OiAnYXNzZXRzL2F1ZGlvL3NmeF90aHJ1c3Qud2F2JyxcbiAgICAgICAgZXJnb3NwaGVyZTogJ2Fzc2V0cy9hdWRpby9zZnhfZXJnb3NwaGVyZV9lbnRlci53YXYnLFxuICAgICAgICBwZW5yb3NlOiAnYXNzZXRzL2F1ZGlvL3NmeF9wZW5yb3NlX3NwbGl0LndhdicsXG4gICAgICAgIGJlYWNvbjogJ2Fzc2V0cy9hdWRpby9zZnhfYmVhY29uLndhdicsXG4gICAgICAgIHBvcHVwOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb3B1cC53YXYnLFxuICAgICAgICBob3Jpem9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9ob3Jpem9uX3dhcm4ud2F2JyxcbiAgICAgICAgbWlzc2lvbjogJ2Fzc2V0cy9hdWRpby9zZnhfbWlzc2lvbl9jb21wbGV0ZS53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzIHdpdGhvdXQgYXVkaW8gZGV2aWNlXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHBsYXlUaHJ1c3QoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgndGhydXN0JywgeyB2b2x1bWU6IDAuMjgsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDE0MCB9KTtcbiAgfVxuXG4gIHBsYXlFcmdvc3BoZXJlRW50ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnZXJnb3NwaGVyZScsIHsgdm9sdW1lOiAwLjU4LCBtaW5HYXBNczogNzAwIH0pO1xuICB9XG5cbiAgcGxheVBlbnJvc2VTcGxpdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdwZW5yb3NlJywgeyB2b2x1bWU6IDAuNzgsIG1pbkdhcE1zOiAzMDAgfSk7XG4gIH1cblxuICBwbGF5QmVhY29uKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2JlYWNvbicsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDUsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwbGF5UG9wdXAoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgncG9wdXAnLCB7IHZvbHVtZTogMC40NSwgbWluR2FwTXM6IDE1MCB9KTtcbiAgfVxuXG4gIHBsYXlIb3Jpem9uV2FybigpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdob3Jpem9uJywgeyB2b2x1bWU6IDAuNzIsIG1pbkdhcE1zOiA0MDAgfSk7XG4gIH1cblxuICBwbGF5TWlzc2lvbkNvbXBsZXRlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ21pc3Npb24nLCB7IHZvbHVtZTogMC43MiwgbWluR2FwTXM6IDQwMCB9KTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBNSVNTSU9OUyB9IGZyb20gJy4uL2RhdGEvZWR1Y2F0aW9uJztcbmltcG9ydCB7XG4gIFJHX1BYLFxuICBjbGFtcFNwaW4sXG4gIGNvbXB1dGVLZXJyUmFkaWksXG4gIGNyZWF0ZUxhdW5jaE9yYml0U3RhdGUsXG4gIGV4ZWN1dGVQZW5yb3NlU3BsaXQsXG4gIGZyYW1lRHJhZ2dpbmdPbWVnYSxcbiAgc3RlcFNoaXBQaHlzaWNzLFxuICB6b25lRGlzcGxheU5hbWUsXG4gIHR5cGUgU2hpcFBoeXNpY3NTdGF0ZSxcbn0gZnJvbSAnLi4vcGh5c2ljcy9rZXJyUGh5c2ljcyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgQ29uY2VwdElkLFxuICBHYW1lRXZlbnRzLFxuICBPcmJpdE1vZGUsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbiAgVGVsZW1ldHJ5U25hcHNob3QsXG4gIFpvbmVUeXBlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBBY3RpdmVCYWxsYXN0IHtcbiAgeDogbnVtYmVyOyAvLyByX2dcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xufVxuXG5pbnRlcmZhY2UgVGVsZW1ldHJ5QmVhY29uIHtcbiAgYW5nbGU6IG51bWJlcjtcbiAgcmFkaXVzUmc6IG51bWJlcjtcbiAgY29sbGVjdGVkOiBib29sZWFuO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbn1cblxuaW50ZXJmYWNlIFNob2Nrd2F2ZVJpbmcge1xuICB4OiBudW1iZXI7IC8vIHdvcmxkIHB4XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgVGhydXN0UGFydGljbGUge1xuICB4OiBudW1iZXI7IC8vIHdvcmxkIHB4XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE9yYml0YWxTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYnVzITogRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+O1xuICBwcml2YXRlIGF1ZGlvITogR2FtZUF1ZGlvO1xuICBwcml2YXRlIHNhdmVEYXRhITogU2F2ZURhdGE7XG4gIHByaXZhdGUgb25TYXZlUHJvZ3Jlc3MhOiAocGF0Y2g6IFBhcnRpYWw8U2F2ZURhdGE+KSA9PiB2b2lkO1xuXG4gIC8vIENvcmUgc3RhdGVcbiAgcHVibGljIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBzcGluID0gMC45MjtcbiAgcHVibGljIG9yYml0TW9kZTogT3JiaXRNb2RlID0gJ2Nvcm90YXRpbmcnO1xuICBwdWJsaWMgbWlzc2lvbkluZGV4ID0gMDtcbiAgcHVibGljIHNoaXAhOiBTaGlwUGh5c2ljc1N0YXRlO1xuICBwdWJsaWMgY3VycmVudFpvbmU6IFpvbmVUeXBlID0gJ1NBRkVfU1BBQ0UnO1xuICBwdWJsaWMgY3VycmVudEVuZXJneSA9IDEuMDtcbiAgcHVibGljIGN1cnJlbnRBbmd1bGFyTW9tZW50dW0gPSAzLjI7XG5cbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBncmlkUGhhc2UgPSAwO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIGZyYW1lRHJhZ2dpbmdQb3B1cFRpbWVyID0gMDtcblxuICAvLyBNaXNzaW9uIHRyYWNraW5nXG4gIHByaXZhdGUgbWlzc2lvbkJ1b3lzQ29sbGVjdGVkID0gMDtcbiAgcHJpdmF0ZSBtaXNzaW9uQ291bnRlclVuc3RhYmxlRmVsdCA9IGZhbHNlO1xuICBwcml2YXRlIG1pc3Npb25QZW5yb3NlVHJpZ2dlcmVkID0gZmFsc2U7XG4gIHByaXZhdGUgbWlzc2lvblBlbnJvc2VQZWFrRW5lcmd5ID0gMS4wO1xuXG4gIC8vIFZpc3VhbHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdyaWRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB6b25lR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHJhaWxHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB2ZnhHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzaGlwU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHNoaXBCYWxsYXN0QmFkZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBsYWJlbElzY29Qcm8hOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsYWJlbElzY29SZXRybyE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsRXJnbyE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsSG9yaXpvbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgdHJhaWxQb2ludHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IGJvb3N0ZWQ6IGJvb2xlYW47IHJldHJvOiBib29sZWFuIH0+ID0gW107XG4gIHByaXZhdGUgYWN0aXZlQmFsbGFzdHM6IEFjdGl2ZUJhbGxhc3RbXSA9IFtdO1xuICBwcml2YXRlIGJlYWNvbnM6IFRlbGVtZXRyeUJlYWNvbltdID0gW107XG4gIHByaXZhdGUgc2hvY2t3YXZlczogU2hvY2t3YXZlUmluZ1tdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVzOiBUaHJ1c3RQYXJ0aWNsZVtdID0gW107XG5cbiAgLy8gSW5wdXRcbiAgcHJpdmF0ZSBjdXJzb3JzPzogUGhhc2VyLlR5cGVzLklucHV0LktleWJvYXJkLkN1cnNvcktleXM7XG4gIHByaXZhdGUgd2FzZD86IHtcbiAgICBXOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIEE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgUzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBEOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIFNQQUNFOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIFI6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgT05FOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIFRXTzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgfTtcbiAgcHJpdmF0ZSBwb2ludGVyRG93biA9IGZhbHNlO1xuICBwcml2YXRlIHBvaW50ZXJTdGFydFggPSAwO1xuICBwcml2YXRlIHBvaW50ZXJTdGFydFkgPSAwO1xuICBwcml2YXRlIHBvaW50ZXJDdXJyWCA9IDA7XG4gIHByaXZhdGUgcG9pbnRlckN1cnJZID0gMDtcblxuICBwcml2YXRlIGNlbnRlclggPSA2NDA7XG4gIHByaXZhdGUgY2VudGVyWSA9IDM2MDtcbiAgcHJpdmF0ZSB3b3JsZFNjYWxlID0gMS4wO1xuICBwcml2YXRlIHRlbGVtZXRyeUFjY3VtID0gMDtcbiAgcHJpdmF0ZSBwcmV2Wm9uZTogWm9uZVR5cGUgPSAnU0FGRV9TUEFDRSc7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgYnVzOiBFdmVudEVtaXR0ZXI8R2FtZUV2ZW50cz4sXG4gICAgYXVkaW86IEdhbWVBdWRpbyxcbiAgICBzYXZlRGF0YTogU2F2ZURhdGEsXG4gICAgb25TYXZlUHJvZ3Jlc3M6IChwYXRjaDogUGFydGlhbDxTYXZlRGF0YT4pID0+IHZvaWRcbiAgKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdPcmJpdGFsU2NlbmUnIH0pO1xuICAgIHRoaXMuYnVzID0gYnVzO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLnNhdmVEYXRhID0gc2F2ZURhdGE7XG4gICAgdGhpcy5vblNhdmVQcm9ncmVzcyA9IG9uU2F2ZVByb2dyZXNzO1xuICB9XG5cbiAgaW5pdChkYXRhPzoge1xuICAgIGJ1cz86IEV2ZW50RW1pdHRlcjxHYW1lRXZlbnRzPjtcbiAgICBhdWRpbz86IEdhbWVBdWRpbztcbiAgICBzYXZlRGF0YT86IFNhdmVEYXRhO1xuICAgIG9uU2F2ZVByb2dyZXNzPzogKHBhdGNoOiBQYXJ0aWFsPFNhdmVEYXRhPikgPT4gdm9pZDtcbiAgfSk6IHZvaWQge1xuICAgIGlmIChkYXRhPy5idXMpIHRoaXMuYnVzID0gZGF0YS5idXM7XG4gICAgaWYgKGRhdGE/LmF1ZGlvKSB0aGlzLmF1ZGlvID0gZGF0YS5hdWRpbztcbiAgICBpZiAoZGF0YT8uc2F2ZURhdGEpIHRoaXMuc2F2ZURhdGEgPSBkYXRhLnNhdmVEYXRhO1xuICAgIGlmIChkYXRhPy5vblNhdmVQcm9ncmVzcykgdGhpcy5vblNhdmVQcm9ncmVzcyA9IGRhdGEub25TYXZlUHJvZ3Jlc3M7XG5cbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnNwaW4gPSAwLjkyO1xuICAgIHRoaXMub3JiaXRNb2RlID0gJ2Nvcm90YXRpbmcnO1xuICAgIHRoaXMubWlzc2lvbkluZGV4ID0gTWF0aC5taW4odGhpcy5zYXZlRGF0YT8ubWlzc2lvbnNDb21wbGV0ZWQgPz8gMCwgTUlTU0lPTlMubGVuZ3RoKTtcbiAgICBpZiAodGhpcy5taXNzaW9uSW5kZXggPj0gTUlTU0lPTlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLm1pc3Npb25JbmRleCA9IDA7XG4gICAgfVxuICAgIHRoaXMuc2VlbkNvbmNlcHRzID0gbmV3IFNldDxDb25jZXB0SWQ+KHRoaXMuc2F2ZURhdGE/LnNlZW5Db25jZXB0cyA/PyBbXSk7XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLmdyaWRQaGFzZSA9IDA7XG4gICAgdGhpcy5mcmFtZURyYWdnaW5nUG9wdXBUaW1lciA9IDA7XG4gICAgdGhpcy50cmFpbFBvaW50cyA9IFtdO1xuICAgIHRoaXMuYWN0aXZlQmFsbGFzdHMgPSBbXTtcbiAgICB0aGlzLmJlYWNvbnMgPSBbXTtcbiAgICB0aGlzLnNob2Nrd2F2ZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMucG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICB0aGlzLnBvaW50ZXJTdGFydFggPSAwO1xuICAgIHRoaXMucG9pbnRlclN0YXJ0WSA9IDA7XG4gICAgdGhpcy5wb2ludGVyQ3VyclggPSAwO1xuICAgIHRoaXMucG9pbnRlckN1cnJZID0gMDtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcGFjZV9iYWNrZHJvcCcsICdhc3NldHMvYmFja2dyb3VuZHMvc3BhY2VfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcGFjZWNyYWZ0JywgJ2Fzc2V0cy9zcHJpdGVzL3NwYWNlY3JhZnQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYWxsYXN0X3BvZCcsICdhc3NldHMvc3ByaXRlcy9iYWxsYXN0X3BvZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2VuZXJneV9iZWFjb24nLCAnYXNzZXRzL3Nwcml0ZXMvZW5lcmd5X2JlYWNvbi5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc3BhY2VfYmFja2Ryb3AnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuZ3JpZEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnpvbmVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy50cmFpbEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLnZmeEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg4KTtcblxuICAgIC8vIERpZWdldGljIHpvbmUgbGFiZWxzIGluIHdvcmxkIHNwYWNlXG4gICAgY29uc3QgbGFiZWxTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICBjb2xvcjogJyNmNGM0NTInLFxuICAgICAgc3Ryb2tlOiAnIzA2MDgxMScsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfTtcbiAgICB0aGlzLmxhYmVsRXJnbyA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0VSR09TUEhFUkUnLCB7IC4uLmxhYmVsU3R5bGUsIGNvbG9yOiAnI2ZmZTE4YycgfSkuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5sYWJlbElzY29Qcm8gPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdDTy1ST1QgSVNDTycsIHsgLi4ubGFiZWxTdHlsZSwgY29sb3I6ICcjNWFlNGZmJyB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmxhYmVsSXNjb1JldHJvID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnQ09VTlRFUi1ST1QgSVNDTycsIHsgLi4ubGFiZWxTdHlsZSwgY29sb3I6ICcjZmZhYjY2JyB9KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmxhYmVsSG9yaXpvbiA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0VWRU5UXFxuSE9SSVpPTicsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzlweCcsXG4gICAgICBjb2xvcjogJyM5ZThjNjYnLFxuICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgIH0pLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDUpO1xuXG4gICAgLy8gU3BhY2VjcmFmdCBzcHJpdGUgKDI1NngyNTYgdG9wLWRvd24gZmFjaW5nIHN0cmFpZ2h0IHVwIC0+IHJvdGF0aW9uID0gaGVhZGluZyArIFBJLzIpXG4gICAgdGhpcy5zaGlwU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3NwYWNlY3JhZnQnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDEyKTtcbiAgICB0aGlzLnNoaXBCYWxsYXN0QmFkZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmFsbGFzdF9wb2QnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDExKTtcblxuICAgIHRoaXMuc2hpcCA9IGNyZWF0ZUxhdW5jaE9yYml0U3RhdGUoJ2Nvcm90YXRpbmcnLCB0aGlzLnNwaW4pO1xuXG4gICAgLy8gS2V5Ym9hcmQgaW5wdXRcbiAgICBpZiAodGhpcy5pbnB1dC5rZXlib2FyZCkge1xuICAgICAgdGhpcy5jdXJzb3JzID0gdGhpcy5pbnB1dC5rZXlib2FyZC5jcmVhdGVDdXJzb3JLZXlzKCk7XG4gICAgICB0aGlzLndhc2QgPSB7XG4gICAgICAgIFc6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKSxcbiAgICAgICAgQTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpLFxuICAgICAgICBTOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUyksXG4gICAgICAgIEQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5EKSxcbiAgICAgICAgU1BBQ0U6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TUEFDRSksXG4gICAgICAgIFI6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5SKSxcbiAgICAgICAgT05FOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuT05FKSxcbiAgICAgICAgVFdPOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVFdPKSxcbiAgICAgIH07XG5cbiAgICAgIHRoaXMud2FzZC5TUEFDRS5vbignZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyUGVucm9zZVNwbGl0KCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy53YXNkLlIub24oJ2Rvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgICAgIHRoaXMubGF1bmNoT3JiaXQodGhpcy5vcmJpdE1vZGUpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMud2FzZC5PTkUub24oJ2Rvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgICAgIHRoaXMubGF1bmNoT3JiaXQoJ2Nvcm90YXRpbmcnKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLndhc2QuVFdPLm9uKCdkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgICB0aGlzLmxhdW5jaE9yYml0KCdjb3VudGVycm90YXRpbmcnKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gVG91Y2ggLyBwb2ludGVyIGRyYWctdG8tdGhydXN0IGNvbnRyb2xzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMucG9pbnRlckRvd24gPSB0cnVlO1xuICAgICAgdGhpcy5wb2ludGVyU3RhcnRYID0gcHRyLng7XG4gICAgICB0aGlzLnBvaW50ZXJTdGFydFkgPSBwdHIueTtcbiAgICAgIHRoaXMucG9pbnRlckN1cnJYID0gcHRyLng7XG4gICAgICB0aGlzLnBvaW50ZXJDdXJyWSA9IHB0ci55O1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHB0cjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5wb2ludGVyRG93bikgcmV0dXJuO1xuICAgICAgdGhpcy5wb2ludGVyQ3VyclggPSBwdHIueDtcbiAgICAgIHRoaXMucG9pbnRlckN1cnJZID0gcHRyLnk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyRG93biA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgLy8gRXZlbnQgYnVzIGxpc3RlbmVyc1xuICAgIGNvbnN0IG9uU3RhcnQgPSAoKSA9PiB0aGlzLmJlZ2luR2FtZXBsYXkoKTtcbiAgICBjb25zdCBvbkxhdW5jaE9yYml0ID0gKG1vZGU6IE9yYml0TW9kZSkgPT4gdGhpcy5sYXVuY2hPcmJpdChtb2RlKTtcbiAgICBjb25zdCBvblJlc2V0T3JiaXQgPSAoKSA9PiB0aGlzLmxhdW5jaE9yYml0KHRoaXMub3JiaXRNb2RlKTtcbiAgICBjb25zdCBvblNldFNwaW4gPSAoczogbnVtYmVyKSA9PiB0aGlzLnNldFNwaW4ocyk7XG4gICAgY29uc3Qgb25UcmlnZ2VyUGVucm9zZSA9ICgpID0+IHRoaXMudHJpZ2dlclBlbnJvc2VTcGxpdCgpO1xuICAgIGNvbnN0IG9uTW9kYWxPcGVuID0gKG9wZW46IGJvb2xlYW4pID0+IHtcbiAgICAgIHRoaXMucGF1c2VkID0gb3BlbjtcbiAgICAgIGlmIChvcGVuKSB7XG4gICAgICAgIHRoaXMucG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UG9wdXAoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5idXMub24oJ2dhbWU6c3RhcnQnLCBvblN0YXJ0KTtcbiAgICB0aGlzLmJ1cy5vbigndWk6bGF1bmNoT3JiaXQnLCBvbkxhdW5jaE9yYml0KTtcbiAgICB0aGlzLmJ1cy5vbigndWk6cmVzZXRPcmJpdCcsIG9uUmVzZXRPcmJpdCk7XG4gICAgdGhpcy5idXMub24oJ3VpOnNldFNwaW4nLCBvblNldFNwaW4pO1xuICAgIHRoaXMuYnVzLm9uKCd1aTp0cmlnZ2VyUGVucm9zZScsIG9uVHJpZ2dlclBlbnJvc2UpO1xuICAgIHRoaXMuYnVzLm9uKCd1aTptb2RhbE9wZW4nLCBvbk1vZGFsT3Blbik7XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMuaGFuZGxlUmVzaXplKHRoaXMuc2NhbGUuZ2FtZVNpemUpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICAgIHRoaXMuYnVzLm9mZignZ2FtZTpzdGFydCcsIG9uU3RhcnQpO1xuICAgICAgdGhpcy5idXMub2ZmKCd1aTpsYXVuY2hPcmJpdCcsIG9uTGF1bmNoT3JiaXQpO1xuICAgICAgdGhpcy5idXMub2ZmKCd1aTpyZXNldE9yYml0Jywgb25SZXNldE9yYml0KTtcbiAgICAgIHRoaXMuYnVzLm9mZigndWk6c2V0U3BpbicsIG9uU2V0U3Bpbik7XG4gICAgICB0aGlzLmJ1cy5vZmYoJ3VpOnRyaWdnZXJQZW5yb3NlJywgb25UcmlnZ2VyUGVucm9zZSk7XG4gICAgICB0aGlzLmJ1cy5vZmYoJ3VpOm1vZGFsT3BlbicsIG9uTW9kYWxPcGVuKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2V0dXBNaXNzaW9uQmVhY29ucygpO1xuICAgIHRoaXMuZHJhd1dvcmxkKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZShnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgzMjAsIGdhbWVTaXplLndpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMzIwLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIHRoaXMuY2VudGVyWCA9IHcgKiAwLjU7XG4gICAgdGhpcy5jZW50ZXJZID0gaCAqIDAuNTI7XG5cbiAgICAvLyBGaXQgdXAgdG8gfjEwLjIgcl9nIGNvbWZvcnRhYmx5IGluIHRoZSBzbWFsbGVyIHNjcmVlbiBkaW1lbnNpb25cbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbih3LCBoKTtcbiAgICB0aGlzLndvcmxkU2NhbGUgPSBNYXRoLm1heCgwLjQ1LCBNYXRoLm1pbigxLjIyLCAobWluRGltICogMC40MykgLyAoMTAuMiAqIFJHX1BYKSkpO1xuXG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpO1xuICAgICAgY29uc3Qgc2NhbGVYID0gdyAvIDIwNDg7XG4gICAgICBjb25zdCBzY2FsZVkgPSBoIC8gMTAyNDtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShNYXRoLm1heChzY2FsZVgsIHNjYWxlWSkpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNoaXBTcHJpdGUpIHtcbiAgICAgIGNvbnN0IHNoaXBTY2FsZSA9IDAuMjEgKiB0aGlzLndvcmxkU2NhbGU7XG4gICAgICB0aGlzLnNoaXBTcHJpdGUuc2V0U2NhbGUoc2hpcFNjYWxlKTtcbiAgICAgIHRoaXMuc2hpcEJhbGxhc3RCYWRnZS5zZXRTY2FsZSgwLjA5NSAqIHRoaXMud29ybGRTY2FsZSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmVhY29ucykge1xuICAgICAgYi5zcHJpdGUuc2V0U2NhbGUoMC4xNyAqIHRoaXMud29ybGRTY2FsZSk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgYmFsbCBvZiB0aGlzLmFjdGl2ZUJhbGxhc3RzKSB7XG4gICAgICBiYWxsLnNwcml0ZS5zZXRTY2FsZSgwLjE0ICogdGhpcy53b3JsZFNjYWxlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYmVnaW5HYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sYXVuY2hPcmJpdCgnY29yb3RhdGluZycsIHRydWUpO1xuICAgIHRoaXMuc2V0dXBNaXNzaW9uQmVhY29ucygpO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIHNldFNwaW4obmV3U3BpbjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zcGluID0gY2xhbXBTcGluKG5ld1NwaW4pO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIGxhdW5jaE9yYml0KG1vZGU6IE9yYml0TW9kZSwgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLm9yYml0TW9kZSA9IG1vZGU7XG4gICAgdGhpcy5zaGlwID0gY3JlYXRlTGF1bmNoT3JiaXRTdGF0ZShtb2RlLCB0aGlzLnNwaW4pO1xuICAgIHRoaXMudHJhaWxQb2ludHMgPSBbXTtcbiAgICB0aGlzLnByZXZab25lID0gJ1NBRkVfU1BBQ0UnO1xuICAgIHRoaXMubWlzc2lvbkNvdW50ZXJVbnN0YWJsZUZlbHQgPSBmYWxzZTtcbiAgICB0aGlzLm1pc3Npb25QZW5yb3NlVHJpZ2dlcmVkID0gZmFsc2U7XG5cbiAgICBpZiAoIXNpbGVudCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5UG9wdXAoKTtcbiAgICAgIGlmIChtb2RlID09PSAnY291bnRlcnJvdGF0aW5nJykge1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCdnYW1lOmJhbm5lcicsICdDb3VudGVyLVJvdGF0aW5nIE9yYml0OiBOb3RpY2UgaG93IG11Y2ggZmFydGhlciBvdXQgdGhlIG9yYW5nZSBJU0NPIGlzIScpO1xuICAgICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ2lzY28nKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ2dhbWU6YmFubmVyJywgJ0NvLVJvdGF0aW5nIE9yYml0OiBTdXJmaW5nIFdJVEggc3BhY2V0aW1lIHNwaW4hJyk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJQZW5yb3NlU3BsaXQoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCByZXMgPSBleGVjdXRlUGVucm9zZVNwbGl0KHRoaXMuc2hpcCwgdGhpcy5zcGluKTtcbiAgICBpZiAoIXJlcy5zdWNjZXNzKSB7XG4gICAgICBpZiAoIXRoaXMuc2hpcC5oYXNCYWxsYXN0KSB7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ2dhbWU6YmFubmVyJywgJ0JhbGxhc3QgYWxyZWFkeSBkcm9wcGVkISBFc2NhcGUgdG8gU2FmZSBTcGFjZSB0byByZWNoYXJnZS4nKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ2dhbWU6YmFubmVyJywgJ0RpdmUgaW5zaWRlIHRoZSBnbG93aW5nIGdvbGRlbiBFcmdvc3BoZXJlIGZpcnN0IHRvIGRyb3AgYmFsbGFzdCEnKTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biB2aXNpYmxlIGJhbGxhc3QgcG9kIHNwaXJhbGluZyBpbndhcmQgaW50byB0aGUgRXZlbnQgSG9yaXpvblxuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodGhpcy50b1NjcmVlblgodGhpcy5zaGlwLngpLCB0aGlzLnRvU2NyZWVuWSh0aGlzLnNoaXAueSksICdiYWxsYXN0X3BvZCcpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXRTY2FsZSgwLjE0ICogdGhpcy53b3JsZFNjYWxlKVxuICAgICAgLnNldERlcHRoKDEwKTtcblxuICAgIHRoaXMuYWN0aXZlQmFsbGFzdHMucHVzaCh7XG4gICAgICB4OiB0aGlzLnNoaXAueCxcbiAgICAgIHk6IHRoaXMuc2hpcC55LFxuICAgICAgdng6IHJlcy5iYWxsYXN0VngsXG4gICAgICB2eTogcmVzLmJhbGxhc3RWeSxcbiAgICAgIGxpZmU6IDQuMCxcbiAgICAgIHNwcml0ZSxcbiAgICB9KTtcblxuICAgIC8vIERyYW1hdGljIHJlbGF0aXZpc3RpYyBnb2xkZW4gc2hvY2t3YXZlICsgcGFydGljbGUgYnVyc3QhXG4gICAgY29uc3Qgc3ggPSB0aGlzLnRvU2NyZWVuWCh0aGlzLnNoaXAueCk7XG4gICAgY29uc3Qgc3kgPSB0aGlzLnRvU2NyZWVuWSh0aGlzLnNoaXAueSk7XG4gICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgeDogc3gsXG4gICAgICB5OiBzeSxcbiAgICAgIHJhZGl1czogMTAsXG4gICAgICBtYXhSYWRpdXM6IDEyMCAqIHRoaXMud29ybGRTY2FsZSxcbiAgICAgIGFscGhhOiAxLFxuICAgICAgY29sb3I6IDB4ZmZlMThjLFxuICAgIH0pO1xuICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgIHg6IHN4LFxuICAgICAgeTogc3ksXG4gICAgICByYWRpdXM6IDYsXG4gICAgICBtYXhSYWRpdXM6IDg1ICogdGhpcy53b3JsZFNjYWxlLFxuICAgICAgYWxwaGE6IDAuOSxcbiAgICAgIGNvbG9yOiAweDVhZTRmZixcbiAgICB9KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gMjQgKyBNYXRoLnJhbmRvbSgpICogMC4yO1xuICAgICAgY29uc3Qgc3BkID0gNjAgKyBNYXRoLnJhbmRvbSgpICogMTQwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHN4LFxuICAgICAgICB5OiBzeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIG1heExpZmU6IDEuMCxcbiAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gMHhmZmUxOGMgOiAweDVhZTRmZixcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlQZW5yb3NlU3BsaXQoKTtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlKDIwKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgdmlzdWFsIHNwaW4gY29uc2VydmF0aW9uOiBibGFjayBob2xlIGxvc2VzIGEgdGlueSBiaXQgb2Ygc3BpbiAoMC4wMDUpXG4gICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKDI1MCArIHJlcy5lbmVyZ3lHYWluICogMTAwMCk7XG4gICAgdGhpcy5taXNzaW9uUGVucm9zZVRyaWdnZXJlZCA9IHRydWU7XG4gICAgdGhpcy5taXNzaW9uUGVucm9zZVBlYWtFbmVyZ3kgPSBNYXRoLm1heCh0aGlzLm1pc3Npb25QZW5yb3NlUGVha0VuZXJneSwgdGhpcy5jdXJyZW50RW5lcmd5ICsgcmVzLmVuZXJneUdhaW4pO1xuXG4gICAgdGhpcy5idXMuZW1pdChcbiAgICAgICdnYW1lOmJhbm5lcicsXG4gICAgICBgUEVOUk9TRSBTUExJVCEgKyR7TWF0aC5yb3VuZChyZXMuZW5lcmd5R2FpbiAqIDEwMCl9JSBPcmJpdGFsIEVuZXJneSBCb29zdCEgUmlkZSBvdXQgdG8gU2FmZSBTcGFjZSFgLFxuICAgICAgNDIwMFxuICAgICk7XG5cbiAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ3BlbnJvc2VfcHJvY2VzcycpO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cE1pc3Npb25CZWFjb25zKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJlYWNvbnMpIHtcbiAgICAgIGIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5iZWFjb25zID0gW107XG4gICAgdGhpcy5taXNzaW9uQnVveXNDb2xsZWN0ZWQgPSAwO1xuXG4gICAgY29uc3QgcmFkaWkgPSBjb21wdXRlS2VyclJhZGlpKHRoaXMuc3Bpbik7XG5cbiAgICBpZiAodGhpcy5taXNzaW9uSW5kZXggPT09IDApIHtcbiAgICAgIC8vIE1pc3Npb24gMTogMiB0ZWxlbWV0cnkgYnVveXMgcmlnaHQgb3V0c2lkZSBDby1Sb3QgSVNDT1xuICAgICAgY29uc3QgclJpbmcgPSBNYXRoLm1heCgzLjEsIHJhZGlpLnJJc2NvUHJvICsgMC45NSk7XG4gICAgICBjb25zdCBhbmdsZXMgPSBbLU1hdGguUEkgKiAwLjY1LCBNYXRoLlBJICogMC4zNV07XG4gICAgICBmb3IgKGNvbnN0IGFuZyBvZiBhbmdsZXMpIHtcbiAgICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UoMCwgMCwgJ2VuZXJneV9iZWFjb24nKVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAgIC5zZXRTY2FsZSgwLjE3ICogdGhpcy53b3JsZFNjYWxlKVxuICAgICAgICAgIC5zZXREZXB0aCg5KTtcbiAgICAgICAgdGhpcy5iZWFjb25zLnB1c2goeyBhbmdsZTogYW5nLCByYWRpdXNSZzogclJpbmcsIGNvbGxlY3RlZDogZmFsc2UsIHNwcml0ZSB9KTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMubWlzc2lvbkluZGV4ID49IE1JU1NJT05TLmxlbmd0aCkge1xuICAgICAgLy8gRnJlZSBsYWI6IHNwYXduIDMgZnVuIGVuZXJneSByZXNlYXJjaCBidW95cyBhdCB2YXJpZWQgb3JiaXRzXG4gICAgICBjb25zdCBjb25maWdzID0gW1xuICAgICAgICB7IHI6IDMuMywgYW5nOiAtMS4yIH0sXG4gICAgICAgIHsgcjogNS41LCBhbmc6IDEuMCB9LFxuICAgICAgICB7IHI6IDcuNCwgYW5nOiAyLjggfSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IGNmZyBvZiBjb25maWdzKSB7XG4gICAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgICAgLmltYWdlKDAsIDAsICdlbmVyZ3lfYmVhY29uJylcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgICAuc2V0U2NhbGUoMC4xNyAqIHRoaXMud29ybGRTY2FsZSlcbiAgICAgICAgICAuc2V0RGVwdGgoOSk7XG4gICAgICAgIHRoaXMuYmVhY29ucy5wdXNoKHsgYW5nbGU6IGNmZy5hbmcsIHJhZGl1c1JnOiBjZmcuciwgY29sbGVjdGVkOiBmYWxzZSwgc3ByaXRlIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVUcmlnZ2VyQ29uY2VwdChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2VlbkNvbmNlcHRzLmhhcyhpZCkpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoaWQpO1xuICAgIHRoaXMub25TYXZlUHJvZ3Jlc3MoeyBzZWVuQ29uY2VwdHM6IEFycmF5LmZyb20odGhpcy5zZWVuQ29uY2VwdHMpIH0pO1xuICAgIHRoaXMuYnVzLmVtaXQoJ2dhbWU6Y29uY2VwdCcsIGlkKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVDdXJyZW50TWlzc2lvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5taXNzaW9uSW5kZXggPj0gTUlTU0lPTlMubGVuZ3RoKSByZXR1cm47XG4gICAgY29uc3QgY29tcGxldGVkSWR4ID0gdGhpcy5taXNzaW9uSW5kZXg7XG4gICAgY29uc3QgY29tcGxldGVkVGl0bGUgPSBNSVNTSU9OU1tjb21wbGV0ZWRJZHhdLnRpdGxlO1xuICAgIHRoaXMuc2NvcmUgKz0gNTAwO1xuICAgIHRoaXMubWlzc2lvbkluZGV4Kys7XG5cbiAgICBjb25zdCBuZXh0VGl0bGUgPSB0aGlzLm1pc3Npb25JbmRleCA8IE1JU1NJT05TLmxlbmd0aCA/IE1JU1NJT05TW3RoaXMubWlzc2lvbkluZGV4XS50aXRsZSA6IG51bGw7XG4gICAgdGhpcy5hdWRpby5wbGF5TWlzc2lvbkNvbXBsZXRlKCk7XG4gICAgdGhpcy5vblNhdmVQcm9ncmVzcyh7XG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIG1pc3Npb25zQ29tcGxldGVkOiBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLm1pc3Npb25zQ29tcGxldGVkLCB0aGlzLm1pc3Npb25JbmRleCksXG4gICAgfSk7XG5cbiAgICB0aGlzLm1pc3Npb25CdW95c0NvbGxlY3RlZCA9IDA7XG4gICAgdGhpcy5taXNzaW9uQ291bnRlclVuc3RhYmxlRmVsdCA9IGZhbHNlO1xuICAgIHRoaXMubWlzc2lvblBlbnJvc2VUcmlnZ2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNldHVwTWlzc2lvbkJlYWNvbnMoKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdnYW1lOm1pc3Npb25Db21wbGV0ZScsIGNvbXBsZXRlZElkeCwgY29tcGxldGVkVGl0bGUsIG5leHRUaXRsZSk7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwcml2YXRlIHJlYWRUaHJ1c3RJbnB1dCgpOiB7IHR4OiBudW1iZXI7IHR5OiBudW1iZXIgfSB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiB7IHR4OiAwLCB0eTogMCB9O1xuXG4gICAgbGV0IHR4ID0gMDtcbiAgICBsZXQgdHkgPSAwO1xuXG4gICAgLy8gS2V5Ym9hcmQgV0FTRCAvIEFycm93c1xuICAgIGlmICh0aGlzLmN1cnNvcnMgJiYgdGhpcy53YXNkKSB7XG4gICAgICBpZiAodGhpcy5jdXJzb3JzLmxlZnQuaXNEb3duIHx8IHRoaXMud2FzZC5BLmlzRG93bikgdHggLT0gMTtcbiAgICAgIGlmICh0aGlzLmN1cnNvcnMucmlnaHQuaXNEb3duIHx8IHRoaXMud2FzZC5ELmlzRG93bikgdHggKz0gMTtcbiAgICAgIGlmICh0aGlzLmN1cnNvcnMudXAuaXNEb3duIHx8IHRoaXMud2FzZC5XLmlzRG93bikgdHkgLT0gMTtcbiAgICAgIGlmICh0aGlzLmN1cnNvcnMuZG93bi5pc0Rvd24gfHwgdGhpcy53YXNkLlMuaXNEb3duKSB0eSArPSAxO1xuICAgIH1cblxuICAgIC8vIFRvdWNoIC8gUG9pbnRlciBkcmFnIHZlY3RvclxuICAgIGlmICh0aGlzLnBvaW50ZXJEb3duKSB7XG4gICAgICBjb25zdCBkeCA9IHRoaXMucG9pbnRlckN1cnJYIC0gdGhpcy5wb2ludGVyU3RhcnRYO1xuICAgICAgY29uc3QgZHkgPSB0aGlzLnBvaW50ZXJDdXJyWSAtIHRoaXMucG9pbnRlclN0YXJ0WTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICBpZiAoZGlzdCA+IDEwKSB7XG4gICAgICAgIGNvbnN0IG1hZyA9IE1hdGgubWluKDEsIChkaXN0IC0gMTApIC8gNTUpO1xuICAgICAgICB0eCArPSAoZHggLyBkaXN0KSAqIG1hZztcbiAgICAgICAgdHkgKz0gKGR5IC8gZGlzdCkgKiBtYWc7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSGFyZHdhcmUgR2FtZXBhZCBzdXBwb3J0XG4gICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09ICd1bmRlZmluZWQnICYmIG5hdmlnYXRvci5nZXRHYW1lcGFkcykge1xuICAgICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgICAgaWYgKHBhZCkge1xuICAgICAgICBjb25zdCBneCA9IE1hdGguYWJzKHBhZC5heGVzWzBdID8/IDApID4gMC4xOCA/IHBhZC5heGVzWzBdIDogMDtcbiAgICAgICAgY29uc3QgZ3kgPSBNYXRoLmFicyhwYWQuYXhlc1sxXSA/PyAwKSA+IDAuMTggPyBwYWQuYXhlc1sxXSA6IDA7XG4gICAgICAgIHR4ICs9IGd4O1xuICAgICAgICB0eSArPSBneTtcbiAgICAgICAgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyUGVucm9zZVNwbGl0KCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KHR4LCB0eSk7XG4gICAgaWYgKGxlbiA+IDEpIHtcbiAgICAgIHR4IC89IGxlbjtcbiAgICAgIHR5IC89IGxlbjtcbiAgICB9XG4gICAgcmV0dXJuIHsgdHgsIHR5IH07XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKGR0LCAwLjA1KTtcbiAgICB0aGlzLnNpbVRpbWUgKz0gc2FmZUR0O1xuICAgIHRoaXMuZ3JpZFBoYXNlICs9IHNhZmVEdCAqICgwLjM1ICsgdGhpcy5zcGluICogMS4xKTtcblxuICAgIC8vIE9uIHRpdGxlIHNjcmVlbiwgcnVuIGdyYWNlZnVsIGxpdmUgYmFja2dyb3VuZCBvcmJpdCFcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGNvbnN0IHJlcyA9IHN0ZXBTaGlwUGh5c2ljcyh0aGlzLnNoaXAsIHNhZmVEdCwgMCwgMCwgdGhpcy5zcGluKTtcbiAgICAgIHRoaXMuY3VycmVudFpvbmUgPSByZXMuem9uZTtcbiAgICAgIHRoaXMuY3VycmVudEVuZXJneSA9IHJlcy5lbmVyZ3k7XG4gICAgICB0aGlzLmN1cnJlbnRBbmd1bGFyTW9tZW50dW0gPSByZXMuYW5ndWxhck1vbWVudHVtO1xuICAgICAgaWYgKHJlcy5oaXRIb3Jpem9uKSB7XG4gICAgICAgIHRoaXMuc2hpcCA9IGNyZWF0ZUxhdW5jaE9yYml0U3RhdGUoJ2Nvcm90YXRpbmcnLCB0aGlzLnNwaW4pO1xuICAgICAgICB0aGlzLnRyYWlsUG9pbnRzID0gW107XG4gICAgICB9XG4gICAgICB0aGlzLnVwZGF0ZVNoaXBIZWFkaW5nKDAsIDAsIHNhZmVEdCk7XG4gICAgICB0aGlzLnJlY29yZFRyYWlsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICBjb25zdCB7IHR4LCB0eSB9ID0gdGhpcy5yZWFkVGhydXN0SW5wdXQoKTtcbiAgICBjb25zdCBpc1RocnVzdGluZyA9IE1hdGguaHlwb3QodHgsIHR5KSA+IDAuMDg7XG5cbiAgICBpZiAoaXNUaHJ1c3RpbmcpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRocnVzdCgpO1xuICAgICAgdGhpcy5zcGF3blRocnVzdGVyUGFydGljbGVzKHR4LCB0eSk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzID0gc3RlcFNoaXBQaHlzaWNzKHRoaXMuc2hpcCwgc2FmZUR0LCB0eCwgdHksIHRoaXMuc3Bpbik7XG4gICAgdGhpcy5jdXJyZW50Wm9uZSA9IHJlcy56b25lO1xuICAgIHRoaXMuY3VycmVudEVuZXJneSA9IHJlcy5lbmVyZ3k7XG4gICAgdGhpcy5jdXJyZW50QW5ndWxhck1vbWVudHVtID0gcmVzLmFuZ3VsYXJNb21lbnR1bTtcblxuICAgIHRoaXMudXBkYXRlU2hpcEhlYWRpbmcodHgsIHR5LCBzYWZlRHQpO1xuICAgIHRoaXMucmVjb3JkVHJhaWwoKTtcblxuICAgIC8vIFVwZGF0ZSBqZXR0aXNvbmVkIGJhbGxhc3QgcG9kcyAoc3BpcmFsIGludG8gRXZlbnQgSG9yaXpvbiEpXG4gICAgY29uc3QgcmFkaWkgPSBjb21wdXRlS2VyclJhZGlpKHRoaXMuc3Bpbik7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYWN0aXZlQmFsbGFzdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmFjdGl2ZUJhbGxhc3RzW2ldO1xuICAgICAgYi5saWZlIC09IHNhZmVEdDtcbiAgICAgIGNvbnN0IHIgPSBNYXRoLm1heCgwLjMsIE1hdGguaHlwb3QoYi54LCBiLnkpKTtcbiAgICAgIC8vIFN0cm9uZyBpbndhcmQgcHVsbCB0b3dhcmQgRXZlbnQgSG9yaXpvblxuICAgICAgYi52eCArPSAoLWIueCAvIHIpICogKDE4IC8gKHIgKiByKSkgKiBzYWZlRHQ7XG4gICAgICBiLnZ5ICs9ICgtYi55IC8gcikgKiAoMTggLyAociAqIHIpKSAqIHNhZmVEdDtcbiAgICAgIGIueCArPSBiLnZ4ICogc2FmZUR0O1xuICAgICAgYi55ICs9IGIudnkgKiBzYWZlRHQ7XG4gICAgICBiLnNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnRvU2NyZWVuWChiLngpLCB0aGlzLnRvU2NyZWVuWShiLnkpKTtcbiAgICAgIGIuc3ByaXRlLnJvdGF0aW9uICs9IHNhZmVEdCAqIDQuNTtcbiAgICAgIGNvbnN0IHNocmluayA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChyIC0gcmFkaWkuckhvcml6b24gKiAwLjcpIC8gMS4yKSk7XG4gICAgICBiLnNwcml0ZS5zZXRBbHBoYShNYXRoLm1pbigxLCBiLmxpZmUpICogc2hyaW5rKTtcblxuICAgICAgaWYgKHIgPD0gcmFkaWkuckhvcml6b24gKiAwLjg1IHx8IGIubGlmZSA8PSAwKSB7XG4gICAgICAgIGIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5hY3RpdmVCYWxsYXN0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIG9yYml0YWwgYmVhY29ucyAoZ2VudGx5IGNhcnJpZWQgYnkgZnJhbWUgZHJhZ2dpbmchKVxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJlYWNvbnMpIHtcbiAgICAgIGlmIChiLmNvbGxlY3RlZCkgY29udGludWU7XG4gICAgICBiLmFuZ2xlIC09IGZyYW1lRHJhZ2dpbmdPbWVnYShiLnJhZGl1c1JnLCB0aGlzLnNwaW4pICogMC4zNSAqIHNhZmVEdDtcbiAgICAgIGNvbnN0IGJ4ID0gTWF0aC5jb3MoYi5hbmdsZSkgKiBiLnJhZGl1c1JnO1xuICAgICAgY29uc3QgYnkgPSBNYXRoLnNpbihiLmFuZ2xlKSAqIGIucmFkaXVzUmc7XG4gICAgICBiLnNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnRvU2NyZWVuWChieCksIHRoaXMudG9TY3JlZW5ZKGJ5KSk7XG4gICAgICBiLnNwcml0ZS5yb3RhdGlvbiArPSBzYWZlRHQgKiAxLjE7XG5cbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHRoaXMuc2hpcC54IC0gYngsIHRoaXMuc2hpcC55IC0gYnkpO1xuICAgICAgaWYgKGRpc3QgPCAwLjcyKSB7XG4gICAgICAgIGIuY29sbGVjdGVkID0gdHJ1ZTtcbiAgICAgICAgYi5zcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTUwO1xuICAgICAgICB0aGlzLm1pc3Npb25CdW95c0NvbGxlY3RlZCsrO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZWFjb24oKTtcbiAgICAgICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgICAgIHg6IHRoaXMudG9TY3JlZW5YKGJ4KSxcbiAgICAgICAgICB5OiB0aGlzLnRvU2NyZWVuWShieSksXG4gICAgICAgICAgcmFkaXVzOiA4LFxuICAgICAgICAgIG1heFJhZGl1czogNjUgKiB0aGlzLndvcmxkU2NhbGUsXG4gICAgICAgICAgYWxwaGE6IDAuOSxcbiAgICAgICAgICBjb2xvcjogMHg1YWU0ZmYsXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCdnYW1lOmJhbm5lcicsIGBUZWxlbWV0cnkgQnVveSBMb2dnZWQhICgrMTUwIFNjb3JlKWApO1xuICAgICAgICBpZiAodGhpcy5taXNzaW9uSW5kZXggPT09IDAgJiYgdGhpcy5taXNzaW9uQnVveXNDb2xsZWN0ZWQgPj0gTUlTU0lPTlNbMF0udGFyZ2V0Q291bnQpIHtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlQ3VycmVudE1pc3Npb24oKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzaG9ja3dhdmVzICYgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvY2t3YXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3cgPSB0aGlzLnNob2Nrd2F2ZXNbaV07XG4gICAgICBzdy5yYWRpdXMgKz0gKHN3Lm1heFJhZGl1cyAtIHN3LnJhZGl1cykgKiBNYXRoLm1pbigxLCBzYWZlRHQgKiA1LjUpICsgNDAgKiBzYWZlRHQ7XG4gICAgICBzdy5hbHBoYSAtPSBzYWZlRHQgKiAxLjQ1O1xuICAgICAgaWYgKHN3LmFscGhhIDw9IDApIHRoaXMuc2hvY2t3YXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC54ICs9IHAudnggKiBzYWZlRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIHNhZmVEdDtcbiAgICAgIHAubGlmZSAtPSBzYWZlRHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICAvLyBFZHVjYXRpb25hbCBjb25jZXB0IGF1dG8tdHJpZ2dlcnNcbiAgICB0aGlzLmZyYW1lRHJhZ2dpbmdQb3B1cFRpbWVyICs9IHNhZmVEdDtcbiAgICBpZiAodGhpcy5mcmFtZURyYWdnaW5nUG9wdXBUaW1lciA+IDQuNSAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKCdmcmFtZV9kcmFnZ2luZycpKSB7XG4gICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ2ZyYW1lX2RyYWdnaW5nJyk7XG4gICAgfVxuXG4gICAgaWYgKHJlcy56b25lID09PSAnRVJHT1NQSEVSRScgJiYgdGhpcy5wcmV2Wm9uZSAhPT0gJ0VSR09TUEhFUkUnKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcmdvc3BoZXJlRW50ZXIoKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ2dhbWU6YmFubmVyJywgJ0VudGVyZWQgRXJnb3NwaGVyZSEgRHJvcCBCYWxsYXN0IG5vdyBmb3IgYSBQZW5yb3NlIFNsaW5nc2hvdCEnKTtcbiAgICAgIHRoaXMubWF5YmVUcmlnZ2VyQ29uY2VwdCgnZXJnb3NwaGVyZScpO1xuICAgIH1cbiAgICB0aGlzLnByZXZab25lID0gcmVzLnpvbmU7XG5cbiAgICAvLyBFdmVudCBIb3Jpem9uIGNoZWNrXG4gICAgaWYgKHJlcy5oaXRIb3Jpem9uKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlIb3Jpem9uV2FybigpO1xuICAgICAgaWYgKCF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ2V2ZW50X2hvcml6b24nKSkge1xuICAgICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ2V2ZW50X2hvcml6b24nKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ2dhbWU6YmFubmVyJywgJ0Nyb3NzZWQgRXZlbnQgSG9yaXpvbiEgUmVzZXR0aW5nIHRvIFNhZmUgT3JiaXQuLi4nKTtcbiAgICAgICAgdGhpcy5sYXVuY2hPcmJpdCh0aGlzLm9yYml0TW9kZSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gTWlzc2lvbiAyOiBDb3VudGVyLVJvdGF0aW5nIEluc3RhYmlsaXR5IGNoZWNrXG4gICAgaWYgKHRoaXMubWlzc2lvbkluZGV4ID09PSAxKSB7XG4gICAgICBpZiAodGhpcy5vcmJpdE1vZGUgPT09ICdjb3VudGVycm90YXRpbmcnICYmIHJlcy5pc0NvdW50ZXJVbnN0YWJsZSkge1xuICAgICAgICBpZiAoIXRoaXMubWlzc2lvbkNvdW50ZXJVbnN0YWJsZUZlbHQpIHtcbiAgICAgICAgICB0aGlzLm1pc3Npb25Db3VudGVyVW5zdGFibGVGZWx0ID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmJ1cy5lbWl0KCdnYW1lOmJhbm5lcicsICdDb3VudGVyLVJvdCBJbnN0YWJpbGl0eSBGZWx0ISBOb3cgZXNjYXBlIG91dHdhcmQgb3Igc3dpdGNoIHRvIENvLVJvdCEnKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgdGhpcy5taXNzaW9uQ291bnRlclVuc3RhYmxlRmVsdCAmJlxuICAgICAgICAocmVzLnJSZyA+IHJhZGlpLnJJc2NvUmV0cm8gKiAwLjk2IHx8IHRoaXMub3JiaXRNb2RlID09PSAnY29yb3RhdGluZycpXG4gICAgICApIHtcbiAgICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRNaXNzaW9uKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTWlzc2lvbiAzOiBFeGVjdXRlIGEgUGVucm9zZSBTbGluZ3Nob3QgJiBlc2NhcGUgdG8gU2FmZSBTcGFjZVxuICAgIGlmICh0aGlzLm1pc3Npb25JbmRleCA9PT0gMiAmJiB0aGlzLm1pc3Npb25QZW5yb3NlVHJpZ2dlcmVkICYmIHJlcy56b25lID09PSAnU0FGRV9TUEFDRScgJiYgcmVzLnJSZyA+IHJhZGlpLnJFcmdvc3BoZXJlICsgMS4yKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlQ3VycmVudE1pc3Npb24oKTtcbiAgICB9XG5cbiAgICAvLyBNaXNzaW9uIDQ6IEV4dHJlbWUgU3BpbiAoYSA+PSAwLjk1KSAmIFBlYWsgRW5lcmd5ID49IDEuMjJcbiAgICBpZiAoXG4gICAgICB0aGlzLm1pc3Npb25JbmRleCA9PT0gMyAmJlxuICAgICAgdGhpcy5zcGluID49IDAuOTQ1ICYmXG4gICAgICB0aGlzLm1pc3Npb25QZW5yb3NlVHJpZ2dlcmVkICYmXG4gICAgICAodGhpcy5jdXJyZW50RW5lcmd5ID49IDEuMjIgfHwgdGhpcy5taXNzaW9uUGVucm9zZVBlYWtFbmVyZ3kgPj0gMS4yMikgJiZcbiAgICAgIHJlcy5yUmcgPiByYWRpaS5yRXJnb3NwaGVyZSArIDAuOFxuICAgICkge1xuICAgICAgdGhpcy5vblNhdmVQcm9ncmVzcyh7XG4gICAgICAgIGJlc3RFbmVyZ3k6IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuYmVzdEVuZXJneSwgdGhpcy5jdXJyZW50RW5lcmd5KSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRNaXNzaW9uKCk7XG4gICAgfVxuXG4gICAgLy8gRW1pdCBIVUQgdGVsZW1ldHJ5IGF0IH4yMCBIelxuICAgIHRoaXMudGVsZW1ldHJ5QWNjdW0gKz0gc2FmZUR0O1xuICAgIGlmICh0aGlzLnRlbGVtZXRyeUFjY3VtID49IDAuMDUpIHtcbiAgICAgIHRoaXMudGVsZW1ldHJ5QWNjdW0gPSAwO1xuICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KHJlcy5pc0NvdW50ZXJVbnN0YWJsZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTaGlwSGVhZGluZyh0eDogbnVtYmVyLCB0eTogbnVtYmVyLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdGhydXN0TWFnID0gTWF0aC5oeXBvdCh0eCwgdHkpO1xuICAgIGxldCB0YXJnZXRBbmdsZSA9IHRoaXMuc2hpcC5oZWFkaW5nO1xuICAgIGlmICh0aHJ1c3RNYWcgPiAwLjEpIHtcbiAgICAgIHRhcmdldEFuZ2xlID0gTWF0aC5hdGFuMih0eSwgdHgpO1xuICAgIH0gZWxzZSBpZiAoTWF0aC5oeXBvdCh0aGlzLnNoaXAudngsIHRoaXMuc2hpcC52eSkgPiAwLjIpIHtcbiAgICAgIHRhcmdldEFuZ2xlID0gTWF0aC5hdGFuMih0aGlzLnNoaXAudnksIHRoaXMuc2hpcC52eCk7XG4gICAgfVxuICAgIC8vIFNtb290aCBhbmd1bGFyIGludGVycG9sYXRpb25cbiAgICBsZXQgZGlmZiA9IHRhcmdldEFuZ2xlIC0gdGhpcy5zaGlwLmhlYWRpbmc7XG4gICAgd2hpbGUgKGRpZmYgPiBNYXRoLlBJKSBkaWZmIC09IE1hdGguUEkgKiAyO1xuICAgIHdoaWxlIChkaWZmIDwgLU1hdGguUEkpIGRpZmYgKz0gTWF0aC5QSSAqIDI7XG4gICAgdGhpcy5zaGlwLmhlYWRpbmcgKz0gZGlmZiAqIE1hdGgubWluKDEsIGR0ICogMTApO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvcmRUcmFpbCgpOiB2b2lkIHtcbiAgICBjb25zdCBsYXN0ID0gdGhpcy50cmFpbFBvaW50c1t0aGlzLnRyYWlsUG9pbnRzLmxlbmd0aCAtIDFdO1xuICAgIGlmICghbGFzdCB8fCBNYXRoLmh5cG90KHRoaXMuc2hpcC54IC0gbGFzdC54LCB0aGlzLnNoaXAueSAtIGxhc3QueSkgPiAwLjEpIHtcbiAgICAgIHRoaXMudHJhaWxQb2ludHMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMuc2hpcC54LFxuICAgICAgICB5OiB0aGlzLnNoaXAueSxcbiAgICAgICAgYm9vc3RlZDogdGhpcy5zaGlwLnBlbnJvc2VCb29zdGVkICYmIHRoaXMuc2hpcC5wZW5yb3NlQm9vc3RUaW1lciA+IDAsXG4gICAgICAgIHJldHJvOiB0aGlzLmN1cnJlbnRBbmd1bGFyTW9tZW50dW0gPCAtMC4yLFxuICAgICAgfSk7XG4gICAgICBpZiAodGhpcy50cmFpbFBvaW50cy5sZW5ndGggPiA5NSkge1xuICAgICAgICB0aGlzLnRyYWlsUG9pbnRzLnNoaWZ0KCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blRocnVzdGVyUGFydGljbGVzKHR4OiBudW1iZXIsIHR5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXJ0aWNsZXMubGVuZ3RoID4gOTApIHJldHVybjtcbiAgICBjb25zdCBzeCA9IHRoaXMudG9TY3JlZW5YKHRoaXMuc2hpcC54KTtcbiAgICBjb25zdCBzeSA9IHRoaXMudG9TY3JlZW5ZKHRoaXMuc2hpcC55KTtcbiAgICBjb25zdCBiYWNrWCA9IC10eDtcbiAgICBjb25zdCBiYWNrWSA9IC10eTtcbiAgICBjb25zdCBvZmZzZXQgPSAxNiAqIHRoaXMud29ybGRTY2FsZTtcbiAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgIHg6IHN4ICsgYmFja1ggKiBvZmZzZXQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0LFxuICAgICAgeTogc3kgKyBiYWNrWSAqIG9mZnNldCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQsXG4gICAgICB2eDogYmFja1ggKiAoODUgKyBNYXRoLnJhbmRvbSgpICogNTUpICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjAsXG4gICAgICB2eTogYmFja1kgKiAoODUgKyBNYXRoLnJhbmRvbSgpICogNTUpICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjAsXG4gICAgICBsaWZlOiAwLjI4ICsgTWF0aC5yYW5kb20oKSAqIDAuMTgsXG4gICAgICBtYXhMaWZlOiAwLjQ2LFxuICAgICAgY29sb3I6IHRoaXMuc2hpcC5wZW5yb3NlQm9vc3RUaW1lciA+IDAgPyAweGZmZTE4YyA6IDB4NWFlNGZmLFxuICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDIsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGVtaXRUZWxlbWV0cnkoaXNDb3VudGVyVW5zdGFibGUgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IHJhZGlpID0gY29tcHV0ZUtlcnJSYWRpaSh0aGlzLnNwaW4pO1xuICAgIGNvbnN0IHJSZyA9IE1hdGguaHlwb3QodGhpcy5zaGlwLngsIHRoaXMuc2hpcC55KTtcbiAgICBjb25zdCBjYW5QZW5yb3NlU3BsaXQgPVxuICAgICAgdGhpcy5zaGlwLmhhc0JhbGxhc3QgJiYgclJnIDw9IHJhZGlpLnJFcmdvc3BoZXJlICYmIHJSZyA+IHJhZGlpLnJIb3Jpem9uO1xuXG4gICAgbGV0IG1pc3Npb25UaXRsZSA9ICdGcmVlIFJlbGF0aXZpc3RpYyBMYWInO1xuICAgIGxldCBtaXNzaW9uRGVzYyA9ICdUdW5lIFNwaW4gKGEvTSkgZnJvbSAwLjAwIHRvIDAuOTksIGNvbXBhcmUgSVNDT3MsIGFuZCBzdXJmIHRoZSBFcmdvc3BoZXJlISc7XG4gICAgbGV0IG1pc3Npb25Qcm9ncmVzc1RleHQgPSAnRnJlZSBNb2RlJztcblxuICAgIGlmICh0aGlzLm1pc3Npb25JbmRleCA8IE1JU1NJT05TLmxlbmd0aCkge1xuICAgICAgY29uc3QgbSA9IE1JU1NJT05TW3RoaXMubWlzc2lvbkluZGV4XTtcbiAgICAgIG1pc3Npb25UaXRsZSA9IG0udGl0bGU7XG4gICAgICBtaXNzaW9uRGVzYyA9IG0uZGVzYztcbiAgICAgIGlmICh0aGlzLm1pc3Npb25JbmRleCA9PT0gMCkge1xuICAgICAgICBtaXNzaW9uUHJvZ3Jlc3NUZXh0ID0gYCR7dGhpcy5taXNzaW9uQnVveXNDb2xsZWN0ZWR9IC8gJHttLnRhcmdldENvdW50fWA7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMubWlzc2lvbkluZGV4ID09PSAxKSB7XG4gICAgICAgIG1pc3Npb25Qcm9ncmVzc1RleHQgPSB0aGlzLm1pc3Npb25Db3VudGVyVW5zdGFibGVGZWx0ID8gJ1JlY292ZXIhJyA6ICdUZXN0IElTQ08nO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLm1pc3Npb25JbmRleCA9PT0gMikge1xuICAgICAgICBtaXNzaW9uUHJvZ3Jlc3NUZXh0ID0gdGhpcy5taXNzaW9uUGVucm9zZVRyaWdnZXJlZCA/ICdFc2NhcGUhJyA6ICdFbnRlciBFcmdvJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1pc3Npb25Qcm9ncmVzc1RleHQgPSBgRSAke3RoaXMuY3VycmVudEVuZXJneS50b0ZpeGVkKDIpfSAvIDEuMjJgO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHNuYXBzaG90OiBUZWxlbWV0cnlTbmFwc2hvdCA9IHtcbiAgICAgIHpvbmU6IHRoaXMuY3VycmVudFpvbmUsXG4gICAgICB6b25lTGFiZWw6IHpvbmVEaXNwbGF5TmFtZSh0aGlzLmN1cnJlbnRab25lKSxcbiAgICAgIGVuZXJneTogdGhpcy5jdXJyZW50RW5lcmd5LFxuICAgICAgYW5ndWxhck1vbWVudHVtOiB0aGlzLmN1cnJlbnRBbmd1bGFyTW9tZW50dW0sXG4gICAgICBzcGluOiB0aGlzLnNwaW4sXG4gICAgICByYWRpdXNSZzogclJnLFxuICAgICAgckhvcml6b246IHJhZGlpLnJIb3Jpem9uLFxuICAgICAgckVyZ29zcGhlcmU6IHJhZGlpLnJFcmdvc3BoZXJlLFxuICAgICAgcklzY29Qcm86IHJhZGlpLnJJc2NvUHJvLFxuICAgICAgcklzY29SZXRybzogcmFkaWkucklzY29SZXRybyxcbiAgICAgIG9yYml0TW9kZTogdGhpcy5vcmJpdE1vZGUsXG4gICAgICBoYXNCYWxsYXN0OiB0aGlzLnNoaXAuaGFzQmFsbGFzdCxcbiAgICAgIGNhblBlbnJvc2VTcGxpdCxcbiAgICAgIHBlbnJvc2VCb29zdGVkOiB0aGlzLnNoaXAucGVucm9zZUJvb3N0VGltZXIgPiAwLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBtaXNzaW9uSW5kZXg6IHRoaXMubWlzc2lvbkluZGV4LFxuICAgICAgbWlzc2lvbkNvdW50OiBNSVNTSU9OUy5sZW5ndGgsXG4gICAgICBtaXNzaW9uVGl0bGUsXG4gICAgICBtaXNzaW9uRGVzYyxcbiAgICAgIG1pc3Npb25Qcm9ncmVzc1RleHQsXG4gICAgICBpc0NvdW50ZXJVbnN0YWJsZSxcbiAgICB9O1xuICAgIHRoaXMuYnVzLmVtaXQoJ2dhbWU6dGVsZW1ldHJ5Jywgc25hcHNob3QpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b1NjcmVlblgoeFJnOiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmNlbnRlclggKyB4UmcgKiBSR19QWCAqIHRoaXMud29ybGRTY2FsZTtcbiAgfVxuXG4gIHByaXZhdGUgdG9TY3JlZW5ZKHlSZzogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5jZW50ZXJZICsgeVJnICogUkdfUFggKiB0aGlzLndvcmxkU2NhbGU7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB0aGlzLmRyYXdXb3JsZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V29ybGQoKTogdm9pZCB7XG4gICAgY29uc3QgcmFkaWkgPSBjb21wdXRlS2VyclJhZGlpKHRoaXMuc3Bpbik7XG4gICAgY29uc3QgcHhQZXJSZyA9IFJHX1BYICogdGhpcy53b3JsZFNjYWxlO1xuXG4gICAgdGhpcy5kcmF3U3BhY2V0aW1lR3JpZChyYWRpaS5ySG9yaXpvbiwgcmFkaWkuckVyZ29zcGhlcmUsIHB4UGVyUmcpO1xuICAgIHRoaXMuZHJhd1JlbGF0aXZpc3RpY1pvbmVzKHJhZGlpLCBweFBlclJnKTtcbiAgICB0aGlzLmRyYXdUcmFpbEFuZFZmeCgpO1xuXG4gICAgLy8gVXBkYXRlIHNwYWNlY3JhZnQgdHJhbnNmb3JtXG4gICAgY29uc3Qgc3ggPSB0aGlzLnRvU2NyZWVuWCh0aGlzLnNoaXAueCk7XG4gICAgY29uc3Qgc3kgPSB0aGlzLnRvU2NyZWVuWSh0aGlzLnNoaXAueSk7XG4gICAgdGhpcy5zaGlwU3ByaXRlLnNldFBvc2l0aW9uKHN4LCBzeSk7XG4gICAgLy8gU3ByaXRlIGZhY2VzIHN0cmFpZ2h0IFVQICgtUEkvMiksIHNvIGFkZCArUEkvMiB0byBhbGlnbiBub3NlIHdpdGggaGVhZGluZ1xuICAgIHRoaXMuc2hpcFNwcml0ZS5zZXRSb3RhdGlvbih0aGlzLnNoaXAuaGVhZGluZyArIE1hdGguUEkgLyAyKTtcblxuICAgIC8vIFN1YnRsZSBhdHRhY2hlZCBiYWxsYXN0IGluZGljYXRvciB0dWNrZWQgYmVoaW5kIHNoaXAgdGFpbFxuICAgIGlmICh0aGlzLnNoaXAuaGFzQmFsbGFzdCkge1xuICAgICAgY29uc3QgdGFpbERpc3QgPSAxNCAqIHRoaXMud29ybGRTY2FsZTtcbiAgICAgIHRoaXMuc2hpcEJhbGxhc3RCYWRnZVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAuc2V0UG9zaXRpb24oc3ggLSBNYXRoLmNvcyh0aGlzLnNoaXAuaGVhZGluZykgKiB0YWlsRGlzdCwgc3kgLSBNYXRoLnNpbih0aGlzLnNoaXAuaGVhZGluZykgKiB0YWlsRGlzdClcbiAgICAgICAgLnNldFJvdGF0aW9uKHRoaXMuc2ltVGltZSAqIDEuNCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2hpcEJhbGxhc3RCYWRnZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTcGFjZXRpbWVHcmlkKHJIb3Jpem9uOiBudW1iZXIsIHJFcmdvOiBudW1iZXIsIHB4UGVyUmc6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdyaWRHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBtYXhSID0gMTEuNDtcbiAgICBjb25zdCBtaW5SID0gckhvcml6b24gKiAxLjAxO1xuICAgIGNvbnN0IG51bVJpbmdzID0gMTE7XG4gICAgY29uc3QgbnVtU3Bva2VzID0gMjQ7XG5cbiAgICAvLyAxLiBDb25jZW50cmljIGdvbGRlbiBzcGFjZXRpbWUgcmluZ3MgKHN1YnRseSBicmlnaHRlciBuZWFyIEVyZ29zcGhlcmUpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBudW1SaW5nczsgaSsrKSB7XG4gICAgICBjb25zdCBmcmFjID0gaSAvIChudW1SaW5ncyAtIDEpO1xuICAgICAgY29uc3QgciA9IG1pblIgKyBmcmFjICogKG1heFIgLSBtaW5SKTtcbiAgICAgIGNvbnN0IG5lYXJFcmdvID0gTWF0aC5leHAoLU1hdGgucG93KChyIC0gckVyZ28pIC8gMS40LCAyKSk7XG4gICAgICBjb25zdCBhbHBoYSA9IDAuMDggKyBuZWFyRXJnbyAqIDAuMjI7XG4gICAgICBnLmxpbmVTdHlsZSgxLCAweGY0YzQ1MiwgYWxwaGEpO1xuICAgICAgZy5zdHJva2VDaXJjbGUodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHIgKiBweFBlclJnKTtcbiAgICB9XG5cbiAgICAvLyAyLiBTd2lybGluZyBGcmFtZS1EcmFnZ2luZyByYWRpYWwgZ2VvZGVzaWMgbGluZXMhXG4gICAgLy8gRWFjaCBzcG9rZSB0d2lzdHMgY291bnRlci1jbG9ja3dpc2UgKHByb2dyYWRlKSBhY2NvcmRpbmcgdG8gb21lZ2EocikgKiBzcGluIVxuICAgIGNvbnN0IHNhbXBsZXMgPSAyNjtcbiAgICBmb3IgKGxldCBzID0gMDsgcyA8IG51bVNwb2tlczsgcysrKSB7XG4gICAgICBjb25zdCBiYXNlQW5nbGUgPSAocyAvIG51bVNwb2tlcykgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBzICUgMyA9PT0gMDtcbiAgICAgIGcubGluZVN0eWxlKGlzTWFqb3IgPyAxLjQgOiAwLjksIDB4ZjRjNDUyLCBpc01ham9yID8gMC4zNCA6IDAuMTYpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcblxuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPD0gc2FtcGxlczsgaysrKSB7XG4gICAgICAgIGNvbnN0IHQgPSBrIC8gc2FtcGxlcztcbiAgICAgICAgLy8gRGVuc2Ugc2FtcGxpbmcgbmVhciB0aGUgYmxhY2sgaG9sZSB3aGVyZSBmcmFtZS1kcmFnZ2luZyB0d2lzdCBpcyBzdHJvbmdlc3RcbiAgICAgICAgY29uc3QgciA9IG1pblIgKyBNYXRoLnBvdyh0LCAxLjU1KSAqIChtYXhSIC0gbWluUik7XG4gICAgICAgIC8vIEZyYW1lIGRyYWdnaW5nIHN3aXJsIGFuZ2xlIChjb3VudGVyLWNsb2Nrd2lzZSBvbiBzY3JlZW4gPSBuZWdhdGl2ZSBhbmdsZSlcbiAgICAgICAgY29uc3Qgb21lZ2EgPSBmcmFtZURyYWdnaW5nT21lZ2EociwgdGhpcy5zcGluKTtcbiAgICAgICAgY29uc3QgdHdpc3QgPSAtKG9tZWdhICogMS44NSArIE1hdGguc2luKHRoaXMuZ3JpZFBoYXNlICsgciAqIDAuNCkgKiAwLjAzICogdGhpcy5zcGluKSAtIHRoaXMuZ3JpZFBoYXNlICogMC4xMiAqIHRoaXMuc3BpbiAqICgyLjUgLyAociArIDAuOCkpO1xuICAgICAgICBjb25zdCBhbmdsZSA9IGJhc2VBbmdsZSArIHR3aXN0O1xuICAgICAgICBjb25zdCBweCA9IHRoaXMuY2VudGVyWCArIE1hdGguY29zKGFuZ2xlKSAqIHIgKiBweFBlclJnO1xuICAgICAgICBjb25zdCBweSA9IHRoaXMuY2VudGVyWSArIE1hdGguc2luKGFuZ2xlKSAqIHIgKiBweFBlclJnO1xuICAgICAgICBpZiAoayA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UmVsYXRpdmlzdGljWm9uZXMocmFkaWk6IFJldHVyblR5cGU8dHlwZW9mIGNvbXB1dGVLZXJyUmFkaWk+LCBweFBlclJnOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy56b25lR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gMS4gQ291bnRlci1Sb3RhdGluZyBJU0NPIChkYXNoZWQgY29yYWwtYW1iZXIgcmluZylcbiAgICBjb25zdCByUmV0cm9QeCA9IHJhZGlpLnJJc2NvUmV0cm8gKiBweFBlclJnO1xuICAgIGNvbnN0IGRhc2hDb3VudCA9IDQ4O1xuICAgIGcubGluZVN0eWxlKDEuNiwgMHhmNThhMzgsIDAuNTUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZGFzaENvdW50OyBpICs9IDIpIHtcbiAgICAgIGNvbnN0IGEwID0gKGkgLyBkYXNoQ291bnQpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBhMSA9ICgoaSArIDEpIC8gZGFzaENvdW50KSAqIE1hdGguUEkgKiAyO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcuYXJjKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCByUmV0cm9QeCwgYTAsIGExLCBmYWxzZSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gICAgdGhpcy5sYWJlbElzY29SZXRyby5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSAtIHJSZXRyb1B4IC0gMTApO1xuXG4gICAgLy8gMi4gQ28tUm90YXRpbmcgSVNDTyAobHVtaW5vdXMgY3lhbi1nb2xkIHJpbmcpXG4gICAgY29uc3QgclByb1B4ID0gcmFkaWkucklzY29Qcm8gKiBweFBlclJnO1xuICAgIGcubGluZVN0eWxlKDIsIDB4NWFlNGZmLCAwLjY1KTtcbiAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgclByb1B4KTtcbiAgICB0aGlzLmxhYmVsSXNjb1Byby5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSArIHJQcm9QeCArIDExKTtcblxuICAgIC8vIDMuIEVyZ29zcGhlcmUgKGdsb3dpbmcgZ29sZGVuIG9ibGF0ZSBib3VuZGFyeSBcdTIwMTQgdmlzaWJsZSB3aGVuIHNwaW4gPiAwLjAyISlcbiAgICBjb25zdCByRXJnb1B4ID0gcmFkaWkuckVyZ29zcGhlcmUgKiBweFBlclJnO1xuICAgIGNvbnN0IHJIb3JQeCA9IHJhZGlpLnJIb3Jpem9uICogcHhQZXJSZztcbiAgICBjb25zdCBvYmxhdGVuZXNzID0gMSAtIHRoaXMuc3BpbiAqIDAuMDg7IC8vIHN1YnRsZSBLZXJyIGVxdWF0b3JpYWwgYnVsZ2VcblxuICAgIGlmICh0aGlzLnNwaW4gPiAwLjAyKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuODggKyAwLjEyICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMy4yKTtcbiAgICAgIC8vIFdhcm0gZ29sZGVuIHRyYW5zbHVjZW50IGZpbGwgaW5zaWRlIEVyZ29zcGhlcmVcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZjRjNDUyLCAwLjE2ICogcHVsc2UpO1xuICAgICAgZy5maWxsRWxsaXBzZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgckVyZ29QeCAqIDIsIHJFcmdvUHggKiAyICogb2JsYXRlbmVzcyk7XG5cbiAgICAgIC8vIEdsb3dpbmcgb3V0ZXIgRXJnb3NwaGVyZSByaW1cbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZmUxOGMsIDAuODUgKiBwdWxzZSk7XG4gICAgICBnLnN0cm9rZUVsbGlwc2UodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHJFcmdvUHggKiAyLCByRXJnb1B4ICogMiAqIG9ibGF0ZW5lc3MpO1xuXG4gICAgICAvLyBBbmltYXRlZCBwcm9ncmFkZSBzd2lybCBjaGV2cm9ucyBpbnNpZGUgdGhlIEVyZ29zcGhlcmUgc2hvd2luZyBmb3JjZWQgcm90YXRpb25cbiAgICAgIGNvbnN0IGNoZXZDb3VudCA9IDY7XG4gICAgICBjb25zdCBtaWRSID0gKHJIb3JQeCArIHJFcmdvUHgpICogMC41MjtcbiAgICAgIGcubGluZVN0eWxlKDEuNiwgMHhmZmUxOGMsIDAuNjUpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjaGV2Q291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoaSAvIGNoZXZDb3VudCkgKiBNYXRoLlBJICogMiAtIHRoaXMuc2ltVGltZSAqICgxLjIgKyB0aGlzLnNwaW4gKiAxLjgpO1xuICAgICAgICBjb25zdCBjeCA9IHRoaXMuY2VudGVyWCArIE1hdGguY29zKGFuZykgKiBtaWRSO1xuICAgICAgICBjb25zdCBjeSA9IHRoaXMuY2VudGVyWSArIE1hdGguc2luKGFuZykgKiBtaWRSICogb2JsYXRlbmVzcztcbiAgICAgICAgY29uc3QgdGFuQW5nID0gYW5nIC0gTWF0aC5QSSAvIDI7IC8vIENDVyBkaXJlY3Rpb25cbiAgICAgICAgY29uc3QgbGVuID0gNiAqIHRoaXMud29ybGRTY2FsZTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8oY3ggLSBNYXRoLmNvcyh0YW5BbmcgLSAwLjUpICogbGVuLCBjeSAtIE1hdGguc2luKHRhbkFuZyAtIDAuNSkgKiBsZW4pO1xuICAgICAgICBnLmxpbmVUbyhjeCwgY3kpO1xuICAgICAgICBnLmxpbmVUbyhjeCAtIE1hdGguY29zKHRhbkFuZyArIDAuNSkgKiBsZW4sIGN5IC0gTWF0aC5zaW4odGFuQW5nICsgMC41KSAqIGxlbik7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgICAgdGhpcy5sYWJlbEVyZ28uc2V0VmlzaWJsZSh0cnVlKS5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSAtIE1hdGgubWF4KHJFcmdvUHggKiBvYmxhdGVuZXNzLCByUHJvUHgpIC0gMTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxhYmVsRXJnby5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICAvLyA0LiBLZXJyIEJsYWNrIEhvbGUgKERhcmsgRWxsaXBzb2lkIEV2ZW50IEhvcml6b24gKyBQaG90b24gUmluZylcbiAgICAvLyBPdXRlciBwaG90b24gcmluZyBnbG93XG4gICAgZy5saW5lU3R5bGUoNCwgMHhmZmI4NGQsIDAuMzUpO1xuICAgIGcuc3Ryb2tlRWxsaXBzZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgKHJIb3JQeCArIDMpICogMiwgKHJIb3JQeCArIDMpICogMiAqIG9ibGF0ZW5lc3MpO1xuICAgIGcubGluZVN0eWxlKDEuOCwgMHhmZmYwYzIsIDAuOSk7XG4gICAgZy5zdHJva2VFbGxpcHNlKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCAockhvclB4ICsgMSkgKiAyLCAockhvclB4ICsgMSkgKiAyICogb2JsYXRlbmVzcyk7XG5cbiAgICAvLyBQaXRjaC1ibGFjayBvYnNpZGlhbiBlbGxpcHNvaWQgY29yZVxuICAgIGcuZmlsbFN0eWxlKDB4MDIwMzA4LCAxLjApO1xuICAgIGcuZmlsbEVsbGlwc2UodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHJIb3JQeCAqIDIsIHJIb3JQeCAqIDIgKiBvYmxhdGVuZXNzKTtcbiAgICB0aGlzLmxhYmVsSG9yaXpvbi5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSkuc2V0VmlzaWJsZShySG9yUHggPj0gMjQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHJhaWxBbmRWZngoKTogdm9pZCB7XG4gICAgY29uc3QgdGcgPSB0aGlzLnRyYWlsR3JhcGhpY3M7XG4gICAgdGcuY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLnRyYWlsUG9pbnRzLmxlbmd0aCA+IDEpIHtcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgdGhpcy50cmFpbFBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBwMCA9IHRoaXMudHJhaWxQb2ludHNbaSAtIDFdO1xuICAgICAgICBjb25zdCBwMSA9IHRoaXMudHJhaWxQb2ludHNbaV07XG4gICAgICAgIGNvbnN0IGFscGhhID0gKGkgLyB0aGlzLnRyYWlsUG9pbnRzLmxlbmd0aCkgKiAwLjg7XG4gICAgICAgIGNvbnN0IGNvbG9yID0gcDEuYm9vc3RlZCA/IDB4ZmZlMThjIDogcDEucmV0cm8gPyAweGY1OGEzOCA6IDB4NWFlNGZmO1xuICAgICAgICB0Zy5saW5lU3R5bGUocDEuYm9vc3RlZCA/IDMuMCA6IDIuMCwgY29sb3IsIGFscGhhKTtcbiAgICAgICAgdGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIHRnLm1vdmVUbyh0aGlzLnRvU2NyZWVuWChwMC54KSwgdGhpcy50b1NjcmVlblkocDAueSkpO1xuICAgICAgICB0Zy5saW5lVG8odGhpcy50b1NjcmVlblgocDEueCksIHRoaXMudG9TY3JlZW5ZKHAxLnkpKTtcbiAgICAgICAgdGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHZnID0gdGhpcy52ZnhHcmFwaGljcztcbiAgICB2Zy5jbGVhcigpO1xuXG4gICAgLy8gU2hvY2t3YXZlc1xuICAgIGZvciAoY29uc3Qgc3cgb2YgdGhpcy5zaG9ja3dhdmVzKSB7XG4gICAgICB2Zy5saW5lU3R5bGUoMi41LCBzdy5jb2xvciwgTWF0aC5tYXgoMCwgc3cuYWxwaGEpKTtcbiAgICAgIHZnLnN0cm9rZUNpcmNsZShzdy54LCBzdy55LCBzdy5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIFRocnVzdGVyICYgUGVucm9zZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgdmcuZmlsbFN0eWxlKHAuY29sb3IsIGEpO1xuICAgICAgdmcuZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplICogYSk7XG4gICAgfVxuXG4gICAgLy8gUGVucm9zZSBhY3RpdmUgZ29sZGVuIGF1cmEgYXJvdW5kIHNwYWNlY3JhZnRcbiAgICBpZiAodGhpcy5zaGlwLnBlbnJvc2VCb29zdFRpbWVyID4gMCkge1xuICAgICAgY29uc3Qgc3ggPSB0aGlzLnRvU2NyZWVuWCh0aGlzLnNoaXAueCk7XG4gICAgICBjb25zdCBzeSA9IHRoaXMudG9TY3JlZW5ZKHRoaXMuc2hpcC55KTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxNCk7XG4gICAgICB2Zy5saW5lU3R5bGUoMi4yLCAweGZmZTE4YywgcHVsc2UpO1xuICAgICAgdmcuc3Ryb2tlQ2lyY2xlKHN4LCBzeSwgMjYgKiB0aGlzLndvcmxkU2NhbGUpO1xuICAgIH1cblxuICAgIC8vIFRvdWNoIGRyYWctdG8tdGhydXN0IGRpZWdldGljIHZlY3RvciBndWlkZVxuICAgIGlmICh0aGlzLnBvaW50ZXJEb3duICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB7XG4gICAgICB2Zy5saW5lU3R5bGUoMiwgMHhmNGM0NTIsIDAuNTUpO1xuICAgICAgdmcuc3Ryb2tlQ2lyY2xlKHRoaXMucG9pbnRlclN0YXJ0WCwgdGhpcy5wb2ludGVyU3RhcnRZLCAyNCk7XG4gICAgICB2Zy5iZWdpblBhdGgoKTtcbiAgICAgIHZnLm1vdmVUbyh0aGlzLnBvaW50ZXJTdGFydFgsIHRoaXMucG9pbnRlclN0YXJ0WSk7XG4gICAgICB2Zy5saW5lVG8odGhpcy5wb2ludGVyQ3VyclgsIHRoaXMucG9pbnRlckN1cnJZKTtcbiAgICAgIHZnLnN0cm9rZVBhdGgoKTtcbiAgICAgIHZnLmZpbGxTdHlsZSgweGZmZTE4YywgMC44NSk7XG4gICAgICB2Zy5maWxsQ2lyY2xlKHRoaXMucG9pbnRlckN1cnJYLCB0aGlzLnBvaW50ZXJDdXJyWSwgNik7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0SWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHV0b3JpYWxTdGVwIHtcbiAga2lja2VyOiBzdHJpbmc7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGJvZHk6IHN0cmluZztcbiAgYW5hbG9neTogc3RyaW5nO1xuICB2b2NhYjogc3RyaW5nW107XG4gIHByaW1hcnlMYWJlbDogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENvbmNlcHRFbnRyeSB7XG4gIGlkOiBDb25jZXB0SWQ7XG4gIGtpY2tlcjogc3RyaW5nO1xuICB0aXRsZTogc3RyaW5nO1xuICBib2R5OiBzdHJpbmc7XG4gIGFuYWxvZ3k6IHN0cmluZztcbiAgdm9jYWI6IHN0cmluZ1tdO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIE1pc3Npb25EZWYge1xuICBpZDogbnVtYmVyO1xuICB0aXRsZTogc3RyaW5nO1xuICBkZXNjOiBzdHJpbmc7XG4gIGdvYWxMYWJlbDogc3RyaW5nO1xuICB0YXJnZXRDb3VudDogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VHV0b3JpYWxTdGVwcyhpc1RvdWNoOiBib29sZWFuKTogVHV0b3JpYWxTdGVwW10ge1xuICBjb25zdCBjb250cm9sTGluZSA9IGlzVG91Y2hcbiAgICA/ICdEcmFnIGFueXdoZXJlIG9uIHRoZSBzdGFyZmllbGQgdG8gYWltIGFuZCBmaXJlIHlvdXIgaW9uIHRocnVzdGVycy4gVGFwIHRoZSBidXR0b25zIGF0IHRoZSBib3R0b20gdG8gc3dpdGNoIG9yYml0cyBvciBkcm9wIGJhbGxhc3QuJ1xuICAgIDogJ1VzZSBXL0EvUy9EIG9yIEFycm93IEtleXMgdG8gZmlyZSB5b3VyIGlvbiB0aHJ1c3RlcnMuIFByZXNzIFNQQUNFIChvciBjbGljayB0aGUgZ29sZCBidXR0b24pIHRvIGRyb3AgYmFsbGFzdCBpbnNpZGUgdGhlIEVyZ29zcGhlcmUuJztcblxuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIGtpY2tlcjogJ09uYm9hcmRpbmcgXHUyMDIyIFN0ZXAgMSBvZiAzJyxcbiAgICAgIHRpdGxlOiAnV2VsY29tZSwgUmVsYXRpdmlzdGljIE5hdmlnYXRvciEnLFxuICAgICAgYm9keTogJ0FsbW9zdCBldmVyeSByZWFsIGJsYWNrIGhvbGUgaW4gb3VyIHVuaXZlcnNlIHNwaW5zIG5lYXIgdGhlIHNwZWVkIG9mIGxpZ2h0LiBVbmxpa2UgYSBzaW1wbGUgc3RhdGlvbmFyeSBob2xlLCBhIHNwaW5uaW5nIEtlcnIgYmxhY2sgaG9sZSB0d2lzdHMgdGhlIGZhYnJpYyBvZiBzcGFjZXRpbWUgaXRzZWxmIGFyb3VuZCBpdCEnLFxuICAgICAgYW5hbG9neTpcbiAgICAgICAgJ1RoaW5rIG9mIGl0IGxpa2UgYSBzcGlubmluZyBibGVuZGVyIHN1Ym1lcmdlZCBpbiB0aGljayBob25leTogdGhlIGdvbGRlbiBncmlkIGxpbmVzIHNob3cgc3BhY2V0aW1lIGJlaW5nIHN3aXJsZWQgYXJvdW5kIHRoZSBibGFjayBob2xlLicsXG4gICAgICB2b2NhYjogWydLZXJyIEJsYWNrIEhvbGU6IEEgcm90YXRpbmcgYmxhY2sgaG9sZScsICdTcGFjZXRpbWU6IFRoZSA0RCBmYWJyaWMgb2Ygc3BhY2UgJiB0aW1lJ10sXG4gICAgICBwcmltYXJ5TGFiZWw6ICdOZXh0OiBDb250cm9scycsXG4gICAgfSxcbiAgICB7XG4gICAgICBraWNrZXI6ICdPbmJvYXJkaW5nIFx1MjAyMiBTdGVwIDIgb2YgMycsXG4gICAgICB0aXRsZTogJ1N1cmZpbmcgJiBTdGVlcmluZyBDb250cm9scycsXG4gICAgICBib2R5OiBgJHtjb250cm9sTGluZX0gVXNlIENvLVJvdCBPcmJpdCBhbmQgQ291bnRlci1Sb3QgYnV0dG9ucyBhbnl0aW1lIHRvIGNvbXBhcmUgb3JiaXRpbmcgV0lUSCB0aGUgc3BpbiB2ZXJzdXMgQUdBSU5TVCB0aGUgc3Bpbi5gLFxuICAgICAgYW5hbG9neTpcbiAgICAgICAgJ1RpcDogU3VyZmluZyBXSVRIIHRoZSBzcGluIChjb3VudGVyLWNsb2Nrd2lzZSkgbGV0cyB5b3Ugc2tpbSBtdWNoIGNsb3NlciB0byB0aGUgYmxhY2sgaG9sZSBzYWZlbHkhJyxcbiAgICAgIHZvY2FiOiBbJ0NvLVJvdGF0aW5nOiBPcmJpdGluZyB3aXRoIHRoZSBzcGluJywgJ0NvdW50ZXItUm90YXRpbmc6IE9yYml0aW5nIGFnYWluc3QgdGhlIHNwaW4nXSxcbiAgICAgIHByaW1hcnlMYWJlbDogJ05leHQ6IFlvdXIgR29hbCcsXG4gICAgfSxcbiAgICB7XG4gICAgICBraWNrZXI6ICdPbmJvYXJkaW5nIFx1MjAyMiBTdGVwIDMgb2YgMycsXG4gICAgICB0aXRsZTogJ0hhcnZlc3QgQmxhY2sgSG9sZSBFbmVyZ3khJyxcbiAgICAgIGJvZHk6ICdDb21wbGV0ZSA0IG9yYml0YWwgbWlzc2lvbnM6IGV4cGxvcmUgRnJhbWUgRHJhZ2dpbmcsIGNvbXBhcmUgQ28tUm90YXRpbmcgdnMuIENvdW50ZXItUm90YXRpbmcgSVNDT3MsIHRoZW4gZGl2ZSBpbnRvIHRoZSBnbG93aW5nIGdvbGRlbiBFcmdvc3BoZXJlIGFuZCBkcm9wIGJhbGxhc3QgdG8gdHJpZ2dlciBhIFBlbnJvc2UgUHJvY2VzcyBzbGluZ3Nob3QhJyxcbiAgICAgIGFuYWxvZ3k6XG4gICAgICAgICdOZXcgYXN0cm9waHlzaWNzIGNvbmNlcHRzIHdpbGwgcG9wIHVwIGF1dG9tYXRpY2FsbHkgYXMgeW91IGRpc2NvdmVyIHRoZW0sIGFuZCB5b3UgY2FuIHJldmlldyB0aGVtIGFueXRpbWUgaW4gdGhlIFwiPyBHdWlkZVwiIGJ1dHRvbi4nLFxuICAgICAgdm9jYWI6IFsnSVNDTzogQ2xvc2VzdCBzYWZlIGNpcmN1bGFyIG9yYml0JywgJ1BlbnJvc2UgUHJvY2VzczogU3RlYWxpbmcgc3BpbiBlbmVyZ3knXSxcbiAgICAgIHByaW1hcnlMYWJlbDogJ1N0YXJ0IFN1cmZpbmchJyxcbiAgICB9LFxuICBdO1xufVxuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRFbnRyeT4gPSB7XG4gIGZyYW1lX2RyYWdnaW5nOiB7XG4gICAgaWQ6ICdmcmFtZV9kcmFnZ2luZycsXG4gICAga2lja2VyOiAnUmVsYXRpdml0eSBDb25jZXB0IFx1MjAyMiBGcmFtZSBEcmFnZ2luZycsXG4gICAgdGl0bGU6ICdTcGFjZXRpbWUgU3dpcmxzIExpa2UgSG9uZXkhJyxcbiAgICBib2R5OiAnQmVjYXVzZSB0aGlzIEtlcnIgYmxhY2sgaG9sZSBzcGlucyByYXBpZGx5LCBpdHMgZ3Jhdml0eSBkcmFncyB0aGUgc3Vycm91bmRpbmcgc3BhY2V0aW1lIGluIHRoZSBkaXJlY3Rpb24gb2YgaXRzIHJvdGF0aW9uLiBXYXRjaCB0aGUgZ29sZGVuIGdyaWQgdHdpc3QgYXJvdW5kIHRoZSBjZW50ZXJcdTIwMTR5b3VyIHNwYWNlY3JhZnQgaXMgZ2VudGx5IHN3ZXB0IGFsb25nIHdpdGggdGhhdCBjdXJyZW50IScsXG4gICAgYW5hbG9neTpcbiAgICAgICdUaGluayBvZiBpdCBsaWtlIHNwaW5uaW5nIGEgbWFyYmxlIGluc2lkZSBhIGJvd2wgb2YgdGhpY2sgaG9uZXk6IHRoZSBob25leSByaWdodCBuZXh0IHRvIHRoZSBtYXJibGUgc3dpcmxzIGZhc3Rlc3QsIHB1bGxpbmcgbmVhcmJ5IGNydW1icyBhbG9uZyB3aXRoIGl0LicsXG4gICAgdm9jYWI6IFsnRnJhbWUgRHJhZ2dpbmcgKExlbnNlLVRoaXJyaW5nIEVmZmVjdCknLCAnU3BpbiBQYXJhbWV0ZXIgKGEvTSk6IDAgPSBzdGlsbCwgfjEgPSBtYXggc3BpbiddLFxuICB9LFxuICBpc2NvOiB7XG4gICAgaWQ6ICdpc2NvJyxcbiAgICBraWNrZXI6ICdSZWxhdGl2aXR5IENvbmNlcHQgXHUyMDIyIElTQ08nLFxuICAgIHRpdGxlOiAnQ28tUm90YXRpbmcgdnMuIENvdW50ZXItUm90YXRpbmcgSVNDTycsXG4gICAgYm9keTogJ0lTQ08gc3RhbmRzIGZvciBJbm5lcm1vc3QgU3RhYmxlIENpcmN1bGFyIE9yYml0XHUyMDE0dGhlIGNsb3Nlc3QgcmluZyB3aGVyZSBhIHNwYWNlY3JhZnQgY2FuIG9yYml0IHN0YWJseSB3aXRob3V0IHNwaXJhbGluZyBpbndhcmQuIFN1cmZpbmcgV0lUSCB0aGUgc3BpbiAoQ28tUm90YXRpbmcsIGN5YW4gcmluZykgbGV0cyB5b3Ugb3JiaXQgc3VwZXIgY2xvc2UuIEZpZ2h0aW5nIEFHQUlOU1QgdGhlIHNwaW4gKENvdW50ZXItUm90YXRpbmcsIG9yYW5nZSBkYXNoZWQgcmluZykgcHVzaGVzIHlvdXIgc2FmZSBsaW1pdCB3YXkgZmFydGhlciBvdXQhJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1RoaW5rIG9mIGl0IGxpa2UgcnVubmluZyBvbiBhIG1lcnJ5LWdvLXJvdW5kOiBydW5uaW5nIFdJVEggdGhlIHNwaW4gZmVlbHMgZWZmb3J0bGVzcywgd2hpbGUgcnVubmluZyBBR0FJTlNUIGl0IG1ha2VzIHlvdSBsb3NlIHlvdXIgZm9vdGluZyBtdWNoIHNvb25lci4nLFxuICAgIHZvY2FiOiBbJ0lTQ086IElubmVybW9zdCBTdGFibGUgQ2lyY3VsYXIgT3JiaXQnLCAnUHJvZ3JhZGUgPSBDby1Sb3RhdGluZycsICdSZXRyb2dyYWRlID0gQ291bnRlci1Sb3RhdGluZyddLFxuICB9LFxuICBlcmdvc3BoZXJlOiB7XG4gICAgaWQ6ICdlcmdvc3BoZXJlJyxcbiAgICBraWNrZXI6ICdSZWxhdGl2aXR5IENvbmNlcHQgXHUyMDIyIFRoZSBFcmdvc3BoZXJlJyxcbiAgICB0aXRsZTogJ1dlbGNvbWUgdG8gdGhlIEVyZ29zcGhlcmUhJyxcbiAgICBib2R5OiAnWW91IGp1c3QgY3Jvc3NlZCB0aGUgZ2xvd2luZyBnb2xkZW4gRXJnb3NwaGVyZSBib3VuZGFyeSEgSW5zaWRlIHRoaXMgZWxsaXBzb2lkIHJlZ2lvbiwgc3BhY2V0aW1lIGl0c2VsZiBpcyBkcmFnZ2VkIGZhc3RlciB0aGFuIGxpZ2h0IHJlbGF0aXZlIHRvIGRpc3RhbnQgc3RhcnMuIE5vdGhpbmcgY2FuIHN0YW5kIHN0aWxsIGhlcmVcdTIwMTRldmVyeXRoaW5nIG11c3Qgc3VyZiB3aXRoIHRoZSBzcGluXHUyMDE0eWV0IHlvdSBjYW4gU1RJTEwgZXNjYXBlIScsXG4gICAgYW5hbG9neTpcbiAgICAgICdUaGluayBvZiBpdCBsaWtlIGEgcG93ZXJmdWwgd2hpcmxwb29sIG91dGVyIHJpbTogeW91IGNhbm5vdCBzd2ltIGJhY2t3YXJkcyB0byBzdGF5IGluIG9uZSBzcG90LCBidXQgeW91IGNhbiByaWRlIHRoZSBjdXJyZW50IGFuZCBzbGluZ3Nob3QgYmFjayBvdXQhJyxcbiAgICB2b2NhYjogWydFcmdvc3BoZXJlOiBGcm9tIEdyZWVrIFwiZXJnb25cIiAod29yay9lbmVyZ3kpJywgJ1N0YXRpYyBMaW1pdDogT3V0ZXIgZWRnZSBvZiB0aGUgRXJnb3NwaGVyZSddLFxuICB9LFxuICBwZW5yb3NlX3Byb2Nlc3M6IHtcbiAgICBpZDogJ3BlbnJvc2VfcHJvY2VzcycsXG4gICAga2lja2VyOiAnUmVsYXRpdml0eSBDb25jZXB0IFx1MjAyMiBUaGUgUGVucm9zZSBQcm9jZXNzJyxcbiAgICB0aXRsZTogJ1N0ZWFsaW5nIFNwaW4gRW5lcmd5IHdpdGggQmFsbGFzdCEnLFxuICAgIGJvZHk6ICdQaHlzaWNpc3QgUm9nZXIgUGVucm9zZSBkaXNjb3ZlcmVkIGEgd2lsZCB0cmljazogaWYgeW91IGRyb3AgYSBiYWxsYXN0IHBvZCBiYWNrd2FyZCBpbnNpZGUgdGhlIEVyZ29zcGhlcmUsIGl0IGZhbGxzIGludG8gYSBcIm5lZ2F0aXZlIGVuZXJneVwiIHBhdGggaW50byB0aGUgYmxhY2sgaG9sZS4gQmVjYXVzZSB0b3RhbCBlbmVyZ3kgaXMgY29uc2VydmVkLCBZT1VSIHNwYWNlY3JhZnQgZmxpZXMgb3V0IHdpdGggTU9SRSBlbmVyZ3kgdGhhbiBpdCBzdGFydGVkIHdpdGghJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1RoaW5rIG9mIGl0IGxpa2UgcHVzaGluZyBvZmYgYSBoZWF2eSBiYWNrcGFjayB3aGlsZSBza2F0aW5nIG9uIGEgbW92aW5nIGNvbnZleW9yIGJlbHQ6IHRoZSBiYWNrcGFjayBzbG93cyB0aGUgYmxhY2sgaG9sZSBkb3duIGEgdGlueSBiaXQsIGFuZCB5b3Ugcm9ja2V0IGF3YXkgZmFzdGVyIScsXG4gICAgdm9jYWI6IFsnUGVucm9zZSBQcm9jZXNzOiBFbmVyZ3kgZXh0cmFjdGlvbiBmcm9tIHNwaW4nLCAnQ29uc2VydmF0aW9uIG9mIEVuZXJneTogRV9zaGlwID0gRV9zdGFydCAtIEVfYmFsbGFzdCddLFxuICB9LFxuICBldmVudF9ob3Jpem9uOiB7XG4gICAgaWQ6ICdldmVudF9ob3Jpem9uJyxcbiAgICBraWNrZXI6ICdSZWxhdGl2aXR5IENvbmNlcHQgXHUyMDIyIEV2ZW50IEhvcml6b24nLFxuICAgIHRpdGxlOiAnUG9pbnQgb2YgTm8gUmV0dXJuIScsXG4gICAgYm9keTogJ1lvdXIgc3BhY2VjcmFmdCBjcm9zc2VkIHRoZSBFdmVudCBIb3Jpem9uXHUyMDE0dGhlIGRhcmsgY2VudHJhbCBib3VuZGFyeSB3aGVyZSBlc2NhcGUgdmVsb2NpdHkgZXhjZWVkcyB0aGUgc3BlZWQgb2YgbGlnaHQuIE5vdCBldmVuIGEgbGFzZXIgYmVhbSBjYW4gY2xpbWIgYmFjayBvdXQhIExldCB1cyByZXNldCB5b3VyIHNoaXAgdG8gYSBzYWZlIG9yYml0YWwgYWx0aXR1ZGUgc28geW91IGNhbiB0cnkgYWdhaW4uJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1RoaW5rIG9mIGl0IGxpa2UgZ29pbmcgb3ZlciB0aGUgbGlwIG9mIGEgd2F0ZXJmYWxsIGZhc3RlciB0aGFuIHlvdXIgYm9hdCBjYW4gZXZlciBwYWRkbGUgdXBzdHJlYW0uJyxcbiAgICB2b2NhYjogWydFdmVudCBIb3Jpem9uIChyKyk6IE9uZS13YXkgYm91bmRhcnknLCAnRXNjYXBlIFZlbG9jaXR5ID4gU3BlZWQgb2YgTGlnaHQgKGMpJ10sXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgTUlTU0lPTlM6IE1pc3Npb25EZWZbXSA9IFtcbiAge1xuICAgIGlkOiAwLFxuICAgIHRpdGxlOiAnQ28tUm90YXRpbmcgSVNDTyBTdXJmJyxcbiAgICBkZXNjOiAnU3VyZiBXSVRIIHRoZSBzcGluIG5lYXIgdGhlIGN5YW4gQ28tUm90IElTQ08gcmluZyBhbmQgY29sbGVjdCAyIGdvbGRlbiB0ZWxlbWV0cnkgYnVveXMuJyxcbiAgICBnb2FsTGFiZWw6ICdCdW95cycsXG4gICAgdGFyZ2V0Q291bnQ6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICB0aXRsZTogJ0NvdW50ZXItUm90YXRpbmcgSW5zdGFiaWxpdHknLFxuICAgIGRlc2M6ICdDbGljayBcIkNvdW50ZXItUm90XCIsIGRpcCBpbnNpZGUgdGhlIGRhc2hlZCBvcmFuZ2UgQ291bnRlci1Sb3QgSVNDTyB0byBmZWVsIGluc3RhYmlsaXR5LCB0aGVuIHN0YWJpbGl6ZSBvciBzd2l0Y2ggYmFjayB0byBDby1Sb3QhJyxcbiAgICBnb2FsTGFiZWw6ICdUZXN0JyxcbiAgICB0YXJnZXRDb3VudDogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIHRpdGxlOiAnRXhlY3V0ZSBhIFBlbnJvc2UgU2xpbmdzaG90JyxcbiAgICBkZXNjOiAnRGl2ZSBpbnNpZGUgdGhlIGdsb3dpbmcgZ29sZGVuIEVyZ29zcGhlcmUsIHByZXNzIERST1AgQkFMTEFTVCAoU1BBQ0UpLCBhbmQgZXNjYXBlIGJhY2sgdG8gU2FmZSBTcGFjZSB3aXRoIGJvb3N0ZWQgZW5lcmd5IScsXG4gICAgZ29hbExhYmVsOiAnU3BsaXQnLFxuICAgIHRhcmdldENvdW50OiAxLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgdGl0bGU6ICdFeHRyZW1lIFNwaW4gSGFydmVzdGVyJyxcbiAgICBkZXNjOiAnU2V0IFNwaW4gKGEvTSkgdG8gMC45NSsgdXNpbmcgdGhlIHNsaWRlciBhbmQgZXhlY3V0ZSBhIGRlZXAgRXJnb3NwaGVyZSBQZW5yb3NlIFNwbGl0IHRvIHJlYWNoIEVuZXJneSBFIFx1MjI2NSAxLjIyIScsXG4gICAgZ29hbExhYmVsOiAnUGVhayBFJyxcbiAgICB0YXJnZXRDb3VudDogMSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUgeyBPcmJpdE1vZGUsIFpvbmVUeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG4vKipcbiAqIEtlcnIgQmxhY2sgSG9sZSBQaHlzaWNzIChHZW9tZXRyaWMgdW5pdHM6IEcgPSBjID0gTSA9IDEpXG4gKiBTY2FsZXMgY2xlYW5seSB0byAyRCB0b3AtZG93biB3b3JsZCBjb29yZGluYXRlcyB3aGVyZSAxIHJfZyA9IFJHX1BYIHBpeGVscy5cbiAqL1xuZXhwb3J0IGNvbnN0IFJHX1BYID0gMzQ7IC8vIDEgZ3Jhdml0YXRpb25hbCByYWRpdXMgKEdNL2NeMikgaW4gd29ybGQgcGl4ZWxzXG5cbmV4cG9ydCBpbnRlcmZhY2UgS2VyclJhZGlpIHtcbiAgc3BpbjogbnVtYmVyO1xuICBySG9yaXpvbjogbnVtYmVyOyAgICAgIC8vIHJfKyA9IDEgKyBzcXJ0KDEgLSBhXjIpXG4gIHJFcmdvc3BoZXJlOiBudW1iZXI7ICAgLy8gZXF1YXRvcmlhbCBzdGF0aWMgbGltaXQgPSAyLjAgcl9nXG4gIHJJc2NvUHJvOiBudW1iZXI7ICAgICAgLy8gY28tcm90YXRpbmcgSVNDTyAoQmFyZGVlbi1QcmVzcy1UZXVrb2xza3kpXG4gIHJJc2NvUmV0cm86IG51bWJlcjsgICAgLy8gY291bnRlci1yb3RhdGluZyBJU0NPIChCYXJkZWVuLVByZXNzLVRldWtvbHNreSlcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNsYW1wU3BpbihhOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAoIU51bWJlci5pc0Zpbml0ZShhKSkgcmV0dXJuIDAuOTI7XG4gIHJldHVybiBNYXRoLm1heCgwLjAsIE1hdGgubWluKDAuOTk1LCBhKSk7XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgZXhhY3QgS2VyciBtZXRyaWMgY2hhcmFjdGVyaXN0aWMgcmFkaWkgaW4gdW5pdHMgb2Ygcl9nID0gR00vY14yLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUtlcnJSYWRpaShyYXdTcGluOiBudW1iZXIpOiBLZXJyUmFkaWkge1xuICBjb25zdCBhID0gY2xhbXBTcGluKHJhd1NwaW4pO1xuICBjb25zdCBySG9yaXpvbiA9IDEgKyBNYXRoLnNxcnQoTWF0aC5tYXgoMCwgMSAtIGEgKiBhKSk7XG4gIGNvbnN0IHJFcmdvc3BoZXJlID0gMi4wO1xuXG4gIC8vIEV4YWN0IEJhcmRlZW4tUHJlc3MtVGV1a29sc2t5ICgxOTcyKSBJU0NPIGZvcm11bGFcbiAgY29uc3Qgb25lTWludXNBMiA9IE1hdGgubWF4KDFlLTksIDEgLSBhICogYSk7XG4gIGNvbnN0IHoxID1cbiAgICAxICtcbiAgICBNYXRoLmNicnQob25lTWludXNBMikgKiAoTWF0aC5jYnJ0KDEgKyBhKSArIE1hdGguY2JydChNYXRoLm1heCgwLCAxIC0gYSkpKTtcbiAgY29uc3QgejIgPSBNYXRoLnNxcnQoMyAqIGEgKiBhICsgejEgKiB6MSk7XG4gIGNvbnN0IHRlcm0gPSBNYXRoLnNxcnQoTWF0aC5tYXgoMCwgKDMgLSB6MSkgKiAoMyArIHoxICsgMiAqIHoyKSkpO1xuXG4gIGNvbnN0IHJJc2NvUHJvID0gMyArIHoyIC0gdGVybTtcbiAgY29uc3QgcklzY29SZXRybyA9IDMgKyB6MiArIHRlcm07XG5cbiAgcmV0dXJuIHtcbiAgICBzcGluOiBhLFxuICAgIHJIb3Jpem9uLFxuICAgIHJFcmdvc3BoZXJlLFxuICAgIHJJc2NvUHJvLFxuICAgIHJJc2NvUmV0cm8sXG4gIH07XG59XG5cbi8qKlxuICogRnJhbWUtZHJhZ2dpbmcgYW5ndWxhciB2ZWxvY2l0eSBvbWVnYShyKSBpbiByYWQvcyAodmlzdWFsICsgb3JiaXRhbCBjb3VwbGluZykuXG4gKiBUcnVlIEtlcnIgZXF1YXRvcmlhbCBvbWVnYSA9IDJhIC8gKHJeMyArIGFeMiByICsgMmFeMikuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBmcmFtZURyYWdnaW5nT21lZ2EoclJnOiBudW1iZXIsIHNwaW46IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IHIgPSBNYXRoLm1heCgwLjg1LCByUmcpO1xuICBjb25zdCBhID0gY2xhbXBTcGluKHNwaW4pO1xuICBjb25zdCByYXcgPSAoMiAqIGEpIC8gKHIgKiByICogciArIGEgKiBhICogciArIDIgKiBhICogYSk7XG4gIC8vIFNjYWxlIHRvIGNyaXNwIGdhbWVwbGF5IGFuZ3VsYXIgc3BlZWQgKHJhZC9zZWMpXG4gIHJldHVybiByYXcgKiAyLjk7XG59XG5cbi8qKlxuICogQ2lyY3VsYXIgb3JiaXRhbCBzcGVlZCAoaW4gcl9nIC8gc2VjKSBmb3IgYSBnaXZlbiByYWRpdXMsIHNwaW4sIGFuZCBkaXJlY3Rpb24uXG4gKiBDb3VudGVyLWNsb2Nrd2lzZSAoKzEpIGlzIHByb2dyYWRlIChjby1yb3RhdGluZyB3aXRoIGJsYWNrIGhvbGUgc3BpbikuXG4gKiBDbG9ja3dpc2UgKC0xKSBpcyByZXRyb2dyYWRlIChjb3VudGVyLXJvdGF0aW5nKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNpcmN1bGFyT3JiaXRTcGVlZChyUmc6IG51bWJlciwgc3BpbjogbnVtYmVyLCBtb2RlOiBPcmJpdE1vZGUpOiBudW1iZXIge1xuICBjb25zdCByID0gTWF0aC5tYXgoMS4yLCByUmcpO1xuICBjb25zdCBhID0gY2xhbXBTcGluKHNwaW4pO1xuICBjb25zdCBzID0gbW9kZSA9PT0gJ2Nvcm90YXRpbmcnID8gMSA6IC0xO1xuICAvLyBLZXJyIGVxdWF0b3JpYWwgY2lyY3VsYXIgYW5ndWxhciB2ZWxvY2l0eTogT21lZ2EgPSBzIC8gKHJeKDMvMikgKyBzICogYSlcbiAgLy8gTXVsdGlwbHkgYnkgciBmb3IgdGFuZ2VudGlhbCBzcGVlZCwgc2NhbGVkIGJ5IGdhbWVwbGF5IGdyYXZpdHkgY29uc3RhbnQgTVVcbiAgY29uc3Qgc3FydE11ID0gTWF0aC5zcXJ0KEdSQVZJVFlfTVUpO1xuICBjb25zdCBvbWVnYSA9IHNxcnRNdSAvIChNYXRoLnBvdyhyLCAxLjUpICsgcyAqIGEgKiAwLjU1KTtcbiAgcmV0dXJuIG9tZWdhICogcjtcbn1cblxuZXhwb3J0IGNvbnN0IEdSQVZJVFlfTVUgPSAxNS41OyAvLyBUdW5lZCBzbyBvcmJpdHMgZmVlbCBncmFjZWZ1bCwgcmVzcG9uc2l2ZSwgYW5kIHJlYWRhYmxlXG5cbmV4cG9ydCBpbnRlcmZhY2UgU2hpcFBoeXNpY3NTdGF0ZSB7XG4gIHg6IG51bWJlcjsgLy8gaW4gcl9nIHVuaXRzIChibGFjayBob2xlIGF0IDAsMClcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyOyAvLyBpbiByX2cgLyBzZWNcbiAgdnk6IG51bWJlcjtcbiAgaGVhZGluZzogbnVtYmVyOyAvLyByYWRpYW5zXG4gIGhhc0JhbGxhc3Q6IGJvb2xlYW47XG4gIHBlbnJvc2VCb29zdGVkOiBib29sZWFuO1xuICBwZW5yb3NlQm9udXNFbmVyZ3k6IG51bWJlcjtcbiAgcGVucm9zZUJvb3N0VGltZXI6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTdGVwUmVzdWx0IHtcbiAgclJnOiBudW1iZXI7XG4gIHpvbmU6IFpvbmVUeXBlO1xuICBlbmVyZ3k6IG51bWJlcjtcbiAgYW5ndWxhck1vbWVudHVtOiBudW1iZXI7XG4gIGlzQ291bnRlclVuc3RhYmxlOiBib29sZWFuO1xuICBoaXRIb3Jpem9uOiBib29sZWFuO1xufVxuXG4vKipcbiAqIENsYXNzaWZpZXMgY3VycmVudCByYWRpYWwgZGlzdGFuY2UgaW50byBhIEtlcnIgc3BhY2V0aW1lIHpvbmUuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjbGFzc2lmeVpvbmUoclJnOiBudW1iZXIsIHJhZGlpOiBLZXJyUmFkaWkpOiBab25lVHlwZSB7XG4gIGlmIChyUmcgPD0gcmFkaWkuckhvcml6b24gKiAxLjAzKSByZXR1cm4gJ0VWRU5UX0hPUklaT04nO1xuICBpZiAoclJnIDw9IHJhZGlpLnJFcmdvc3BoZXJlKSByZXR1cm4gJ0VSR09TUEhFUkUnO1xuICBpZiAoclJnIDw9IHJhZGlpLnJJc2NvUHJvICogMS4yNSkgcmV0dXJuICdJU0NPX1pPTkUnO1xuICByZXR1cm4gJ1NBRkVfU1BBQ0UnO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gem9uZURpc3BsYXlOYW1lKHpvbmU6IFpvbmVUeXBlKTogc3RyaW5nIHtcbiAgc3dpdGNoICh6b25lKSB7XG4gICAgY2FzZSAnRVZFTlRfSE9SSVpPTic6XG4gICAgICByZXR1cm4gJ0V2ZW50IEhvcml6b24nO1xuICAgIGNhc2UgJ0VSR09TUEhFUkUnOlxuICAgICAgcmV0dXJuICdFcmdvc3BoZXJlJztcbiAgICBjYXNlICdJU0NPX1pPTkUnOlxuICAgICAgcmV0dXJuICdJU0NPIFJpbSc7XG4gICAgZGVmYXVsdDpcbiAgICAgIHJldHVybiAnU2FmZSBTcGFjZSc7XG4gIH1cbn1cblxuLyoqXG4gKiBDb21wdXRlcyBkaW1lbnNpb25sZXNzIHNwZWNpZmljIG9yYml0YWwgZW5lcmd5IEUgKGJhc2VsaW5lIH4xLjAgaW4gU2FmZSBTcGFjZSxcbiAqIHJpc2luZyB0byA+MS4yMCBhZnRlciBhIHN1Y2Nlc3NmdWwgUGVucm9zZSBQcm9jZXNzIGV4dHJhY3Rpb24pLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZU9yYml0YWxFbmVyZ3koc3RhdGU6IFNoaXBQaHlzaWNzU3RhdGUsIHNwaW46IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IHIgPSBNYXRoLm1heCgxLjAsIE1hdGguaHlwb3Qoc3RhdGUueCwgc3RhdGUueSkpO1xuICBjb25zdCB2MiA9IHN0YXRlLnZ4ICogc3RhdGUudnggKyBzdGF0ZS52eSAqIHN0YXRlLnZ5O1xuICAvLyBBdXRoZW50aWMgcmVsYXRpdmlzdGljIHNwZWNpZmljIGVuZXJneSBFL21jXjI6IH4wLjk1IGluIGJvdW5kIG9yYml0LCA+MS4yMCBhZnRlciBQZW5yb3NlIGV4dHJhY3Rpb25cbiAgY29uc3Qgc3BlY2lmaWNFID0gMS4wICsgKDAuNSAqIHYyIC0gR1JBVklUWV9NVSAvIHIpICogMC4wMTQgKyBzdGF0ZS5wZW5yb3NlQm9udXNFbmVyZ3k7XG4gIGNvbnN0IGx6ID0gLShzdGF0ZS54ICogc3RhdGUudnkgLSBzdGF0ZS55ICogc3RhdGUudngpO1xuICBjb25zdCBzcGluQ291cGxlID0gbHogPiAwID8gKHNwaW4gKiAwLjAxOCkgLyByIDogMDtcbiAgcmV0dXJuIE1hdGgubWF4KDAuNjUsIE1hdGgubWluKDIuNSwgc3BlY2lmaWNFICsgc3BpbkNvdXBsZSkpO1xufVxuXG4vKipcbiAqIFN0ZXBzIHRoZSBzcGFjZWNyYWZ0IHBoeXNpY3MgdXNpbmcgNCBzdWItc3RlcHMgZm9yIGNyaXNwIG9yYml0YWwgc3RhYmlsaXR5LlxuICogQ29udmVudGlvbjogK3ggcmlnaHQsICt5IGRvd24gb24gc2NyZWVuOyBjb3VudGVyLWNsb2Nrd2lzZSBpbiBzY3JlZW4gY29vcmRzIGlzICh4KnZ5IC0geSp2eCA8IDApLlxuICogTGV0J3MgZGVmaW5lIHByb2dyYWRlIChjby1yb3RhdGluZykgYXMgY291bnRlci1jbG9ja3dpc2UgdmlzdWFsbHkgb24gc2NyZWVuIVxuICogSW4gc2NyZWVuIGNvb3JkcyAoeSBkb3duKTpcbiAqICAgYW5nbGUgdGhldGEgPSBhdGFuMih5LCB4KS4gQ291bnRlci1jbG9ja3dpc2UgbWVhbnMgZCh0aGV0YSkvZHQgPCAwLlxuICogICBVbml0IHRhbmdlbnQgQ0NXID0gKHNpbih0aGV0YSksIC1jb3ModGhldGEpKSA9ICh5L3IsIC14L3IpLlxuICogICBQcm9ncmFkZSBhbmd1bGFyIG1vbWVudHVtIEx6ID0gLSh4ICogdnkgLSB5ICogdngpID4gMC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHN0ZXBTaGlwUGh5c2ljcyhcbiAgc3RhdGU6IFNoaXBQaHlzaWNzU3RhdGUsXG4gIGR0OiBudW1iZXIsXG4gIHRocnVzdFg6IG51bWJlcixcbiAgdGhydXN0WTogbnVtYmVyLFxuICBzcGluOiBudW1iZXJcbik6IFN0ZXBSZXN1bHQge1xuICBjb25zdCByYWRpaSA9IGNvbXB1dGVLZXJyUmFkaWkoc3Bpbik7XG4gIGNvbnN0IHN1YlN0ZXBzID0gNDtcbiAgY29uc3QgaCA9IE1hdGgubWluKGR0LCAwLjA1KSAvIHN1YlN0ZXBzO1xuICBjb25zdCBUSFJVU1RfQUNDRUwgPSA0LjY7XG5cbiAgbGV0IGlzQ291bnRlclVuc3RhYmxlID0gZmFsc2U7XG4gIGxldCBoaXRIb3Jpem9uID0gZmFsc2U7XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdWJTdGVwczsgaSsrKSB7XG4gICAgY29uc3QgcjIgPSBzdGF0ZS54ICogc3RhdGUueCArIHN0YXRlLnkgKiBzdGF0ZS55O1xuICAgIGNvbnN0IHIgPSBNYXRoLm1heCgwLjUsIE1hdGguc3FydChyMikpO1xuICAgIGNvbnN0IHV4ID0gc3RhdGUueCAvIHI7IC8vIHJhZGlhbCBvdXR3YXJkIHVuaXQgdmVjdG9yXG4gICAgY29uc3QgdXkgPSBzdGF0ZS55IC8gcjtcblxuICAgIC8vIFByb2dyYWRlIChDQ1cgb24gc2NyZWVuKSB1bml0IHRhbmdlbnQgdmVjdG9yOiAoeS9yLCAteC9yKVxuICAgIGNvbnN0IHR4ID0gdXk7XG4gICAgY29uc3QgdHkgPSAtdXg7XG5cbiAgICAvLyBQcm9ncmFkZSBhbmd1bGFyIG1vbWVudHVtIEwgPiAwIHdoZW4gbW92aW5nIENDV1xuICAgIGNvbnN0IHZUYW4gPSBzdGF0ZS52eCAqIHR4ICsgc3RhdGUudnkgKiB0eTtcbiAgICBjb25zdCBMID0gciAqIHZUYW47XG5cbiAgICAvLyBCYXNlIGdyYXZpdGF0aW9uYWwgYWNjZWxlcmF0aW9uXG4gICAgbGV0IGFSYWRpYWwgPSAtR1JBVklUWV9NVSAvIChyICogcik7XG5cbiAgICAvLyBSZWxhdGl2aXN0aWMgZWZmZWN0aXZlIHBvdGVudGlhbCBjb3JyZWN0aW9uOlxuICAgIC8vIEZvciBjb3VudGVyLXJvdGF0aW5nIG9yYml0cyAoTCA8IDApIGluc2lkZSBySXNjb1JldHJvLCB0aGUgZWZmZWN0aXZlIGJhcnJpZXIgY29sbGFwc2VzXG4gICAgLy8gY2F1c2luZyBnZW51aW5lIGlud2FyZCBzcGlyYWwgaW5zdGFiaWxpdHkhXG4gICAgaWYgKEwgPCAtMC41ICYmIHIgPCByYWRpaS5ySXNjb1JldHJvICYmIHIgPiByYWRpaS5ySG9yaXpvbikge1xuICAgICAgY29uc3QgZGVwdGggPSAocmFkaWkucklzY29SZXRybyAtIHIpIC8gTWF0aC5tYXgoMS4wLCByYWRpaS5ySXNjb1JldHJvIC0gcmFkaWkuckhvcml6b24pO1xuICAgICAgYVJhZGlhbCAtPSBkZXB0aCAqIDEuODUgKiAoMSArIHNwaW4gKiAwLjgpO1xuICAgICAgaXNDb3VudGVyVW5zdGFibGUgPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIEZvciBjby1yb3RhdGluZyBvcmJpdHMgKEwgPiAwKSBpbnNpZGUgcklzY29Qcm8gKGFuZCBvdXRzaWRlIGhvcml6b24pLCBnZW50bGUgcmVsYXRpdmlzdGljIHBsdW5nZVxuICAgIGlmIChMID4gMC41ICYmIHIgPCByYWRpaS5ySXNjb1BybyAqIDAuOTQgJiYgciA+IHJhZGlpLnJIb3Jpem9uICYmICFzdGF0ZS5wZW5yb3NlQm9vc3RlZCkge1xuICAgICAgY29uc3QgZGVwdGggPSAocmFkaWkucklzY29Qcm8gLSByKSAvIE1hdGgubWF4KDAuNCwgcmFkaWkucklzY29Qcm8gLSByYWRpaS5ySG9yaXpvbik7XG4gICAgICBhUmFkaWFsIC09IGRlcHRoICogMC43NTtcbiAgICB9XG5cbiAgICAvLyBGcmFtZS1kcmFnZ2luZyBzd2lybCBhY2NlbGVyYXRpb24gKHByb2dyYWRlIHRhbmdlbnRpYWwgcHVzaCBwcm9wb3J0aW9uYWwgdG8gb21lZ2EocikpXG4gICAgY29uc3Qgb21lZ2EgPSBmcmFtZURyYWdnaW5nT21lZ2Eociwgc3Bpbik7XG4gICAgY29uc3QgdkRyYWdUYXJnZXQgPSBvbWVnYSAqIHI7XG4gICAgLy8gU3Ryb25nZXIgY291cGxpbmcgaW5zaWRlIHRoZSBFcmdvc3BoZXJlIHNvIG5vdGhpbmcgY2FuIHN0YW5kIHN0aWxsIVxuICAgIGNvbnN0IGRyYWdDb3VwbGluZyA9IHIgPD0gcmFkaWkuckVyZ29zcGhlcmUgPyAyLjYgOiAwLjc1O1xuICAgIGNvbnN0IGFUYW5EcmFnID0gKHZEcmFnVGFyZ2V0IC0gdlRhbikgKiBkcmFnQ291cGxpbmcgKiAoc3BpbiA+IDAuMDEgPyAxIDogMCk7XG5cbiAgICAvLyBDb21iaW5lIHJhZGlhbCBncmF2aXR5ICsgZnJhbWUtZHJhZ2dpbmcgc3dpcmwgKyBwbGF5ZXIgdGhydXN0XG4gICAgY29uc3QgYXggPSBhUmFkaWFsICogdXggKyBhVGFuRHJhZyAqIHR4ICsgdGhydXN0WCAqIFRIUlVTVF9BQ0NFTDtcbiAgICBjb25zdCBheSA9IGFSYWRpYWwgKiB1eSArIGFUYW5EcmFnICogdHkgKyB0aHJ1c3RZICogVEhSVVNUX0FDQ0VMO1xuXG4gICAgc3RhdGUudnggKz0gYXggKiBoO1xuICAgIHN0YXRlLnZ5ICs9IGF5ICogaDtcblxuICAgIC8vIEdlbnRsZSBvdXRlciBib3VuZGFyeSBjb250YWlubWVudCBzbyBwbGF5ZXIgbmV2ZXIgZHJpZnRzIG9mZiBpbnRvIGluZmluaXR5XG4gICAgY29uc3QgbmV3WCA9IHN0YXRlLnggKyBzdGF0ZS52eCAqIGg7XG4gICAgY29uc3QgbmV3WSA9IHN0YXRlLnkgKyBzdGF0ZS52eSAqIGg7XG4gICAgY29uc3QgbmV3UiA9IE1hdGguaHlwb3QobmV3WCwgbmV3WSk7XG4gICAgaWYgKG5ld1IgPiAxMS4yKSB7XG4gICAgICBjb25zdCBwdWxsID0gKG5ld1IgLSAxMS4yKSAqIDMuNTtcbiAgICAgIHN0YXRlLnZ4IC09IChuZXdYIC8gbmV3UikgKiBwdWxsICogaDtcbiAgICAgIHN0YXRlLnZ5IC09IChuZXdZIC8gbmV3UikgKiBwdWxsICogaDtcbiAgICB9XG5cbiAgICBzdGF0ZS54ICs9IHN0YXRlLnZ4ICogaDtcbiAgICBzdGF0ZS55ICs9IHN0YXRlLnZ5ICogaDtcblxuICAgIC8vIFNwZWVkIGNhcCBmb3IgY2xlYW4gcGxheWFiaWxpdHlcbiAgICBjb25zdCBzcGQgPSBNYXRoLmh5cG90KHN0YXRlLnZ4LCBzdGF0ZS52eSk7XG4gICAgY29uc3QgbWF4U3BkID0gOS44O1xuICAgIGlmIChzcGQgPiBtYXhTcGQpIHtcbiAgICAgIHN0YXRlLnZ4ID0gKHN0YXRlLnZ4IC8gc3BkKSAqIG1heFNwZDtcbiAgICAgIHN0YXRlLnZ5ID0gKHN0YXRlLnZ5IC8gc3BkKSAqIG1heFNwZDtcbiAgICB9XG5cbiAgICBpZiAoTWF0aC5oeXBvdChzdGF0ZS54LCBzdGF0ZS55KSA8PSByYWRpaS5ySG9yaXpvbiAqIDEuMDMpIHtcbiAgICAgIGhpdEhvcml6b24gPSB0cnVlO1xuICAgICAgYnJlYWs7XG4gICAgfVxuICB9XG5cbiAgaWYgKHN0YXRlLnBlbnJvc2VCb29zdFRpbWVyID4gMCkge1xuICAgIHN0YXRlLnBlbnJvc2VCb29zdFRpbWVyID0gTWF0aC5tYXgoMCwgc3RhdGUucGVucm9zZUJvb3N0VGltZXIgLSBkdCk7XG4gIH1cblxuICBjb25zdCByUmcgPSBNYXRoLmh5cG90KHN0YXRlLngsIHN0YXRlLnkpO1xuICBjb25zdCB6b25lID0gY2xhc3NpZnlab25lKHJSZywgcmFkaWkpO1xuICBjb25zdCB0eCA9IHN0YXRlLnkgLyBNYXRoLm1heCgwLjAwMSwgclJnKTtcbiAgY29uc3QgdHkgPSAtc3RhdGUueCAvIE1hdGgubWF4KDAuMDAxLCByUmcpO1xuICBjb25zdCBhbmd1bGFyTW9tZW50dW0gPSByUmcgKiAoc3RhdGUudnggKiB0eCArIHN0YXRlLnZ5ICogdHkpO1xuICBjb25zdCBlbmVyZ3kgPSBjb21wdXRlT3JiaXRhbEVuZXJneShzdGF0ZSwgc3Bpbik7XG5cbiAgLy8gUmVwbGVuaXNoIGJhbGxhc3Qgb25jZSBwbGF5ZXIgcmV0dXJucyB0byBTYWZlIFNwYWNlIGFmdGVyIGEgY29tcGxldGVkIGJvb3N0XG4gIGlmICghc3RhdGUuaGFzQmFsbGFzdCAmJiByUmcgPiByYWRpaS5yRXJnb3NwaGVyZSArIDIuMiAmJiBzdGF0ZS5wZW5yb3NlQm9vc3RUaW1lciA8PSAwLjIpIHtcbiAgICBzdGF0ZS5oYXNCYWxsYXN0ID0gdHJ1ZTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgclJnLFxuICAgIHpvbmUsXG4gICAgZW5lcmd5LFxuICAgIGFuZ3VsYXJNb21lbnR1bSxcbiAgICBpc0NvdW50ZXJVbnN0YWJsZSxcbiAgICBoaXRIb3Jpem9uLFxuICB9O1xufVxuXG4vKipcbiAqIENyZWF0ZXMgYSBjbGVhbiBpbml0aWFsIGNpcmN1bGFyIG9yYml0IHN0YXRlIGZvciBlaXRoZXIgQ28tUm90YXRpbmcgb3IgQ291bnRlci1Sb3RhdGluZyBsYXVuY2guXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVMYXVuY2hPcmJpdFN0YXRlKG1vZGU6IE9yYml0TW9kZSwgc3BpbjogbnVtYmVyKTogU2hpcFBoeXNpY3NTdGF0ZSB7XG4gIGNvbnN0IHJhZGlpID0gY29tcHV0ZUtlcnJSYWRpaShzcGluKTtcbiAgLy8gQ28tcm90YXRpbmcgbGF1bmNoZXMgY29tZm9ydGFibHkgbmVhciBDby1Sb3QgSVNDTzsgQ291bnRlci1yb3RhdGluZyBsYXVuY2hlcyBqdXN0IG91dHNpZGUgQ291bnRlci1Sb3QgSVNDT1xuICBjb25zdCByU3RhcnQgPVxuICAgIG1vZGUgPT09ICdjb3JvdGF0aW5nJ1xuICAgICAgPyBNYXRoLm1heCgzLjYsIHJhZGlpLnJJc2NvUHJvICsgMS4zNSlcbiAgICAgIDogTWF0aC5taW4oOS42LCBNYXRoLm1heCg2LjgsIHJhZGlpLnJJc2NvUmV0cm8gKyAwLjU1KSk7XG4gIGNvbnN0IHNwZWVkID0gY2lyY3VsYXJPcmJpdFNwZWVkKHJTdGFydCwgc3BpbiwgbW9kZSk7XG4gIC8vIFN0YXJ0IGF0IHRvcC1yaWdodCBvciByaWdodCAoeCA9IHJTdGFydCwgeSA9IDApXG4gIC8vIFByb2dyYWRlIChDQ1cgb24gc2NyZWVuKSBhdCAociwgMCkgaGFzIHZlbG9jaXR5ICgwLCAtc3BlZWQpXG4gIC8vIFJldHJvZ3JhZGUgKENXIG9uIHNjcmVlbikgYXQgKHIsIDApIGhhcyB2ZWxvY2l0eSAoMCwgK3NwZWVkKVxuICBjb25zdCBkaXIgPSBtb2RlID09PSAnY29yb3RhdGluZycgPyAtMSA6IDE7XG4gIHJldHVybiB7XG4gICAgeDogclN0YXJ0LFxuICAgIHk6IDAsXG4gICAgdng6IDAsXG4gICAgdnk6IGRpciAqIHNwZWVkLFxuICAgIGhlYWRpbmc6IGRpciA8IDAgPyAtTWF0aC5QSSAvIDIgOiBNYXRoLlBJIC8gMixcbiAgICBoYXNCYWxsYXN0OiB0cnVlLFxuICAgIHBlbnJvc2VCb29zdGVkOiBmYWxzZSxcbiAgICBwZW5yb3NlQm9udXNFbmVyZ3k6IDAsXG4gICAgcGVucm9zZUJvb3N0VGltZXI6IDAsXG4gIH07XG59XG5cbi8qKlxuICogRXhlY3V0ZXMgdGhlIFBlbnJvc2UgUHJvY2VzcyBzcGxpdCBpbnNpZGUgdGhlIEVyZ29zcGhlcmUhXG4gKiBEcm9wcyBiYWxsYXN0IHJldHJvZ3JhZGUgKG5lZ2F0aXZlIGVuZXJneSBvcmJpdCkgYW5kIHNsaW5nc2hvdHMgdGhlIHNoaXAgcHJvZ3JhZGUgKyBvdXR3YXJkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXhlY3V0ZVBlbnJvc2VTcGxpdChcbiAgc3RhdGU6IFNoaXBQaHlzaWNzU3RhdGUsXG4gIHNwaW46IG51bWJlclxuKToge1xuICBzdWNjZXNzOiBib29sZWFuO1xuICBlbmVyZ3lHYWluOiBudW1iZXI7XG4gIGJhbGxhc3RWeDogbnVtYmVyO1xuICBiYWxsYXN0Vnk6IG51bWJlcjtcbn0ge1xuICBjb25zdCByYWRpaSA9IGNvbXB1dGVLZXJyUmFkaWkoc3Bpbik7XG4gIGNvbnN0IHIgPSBNYXRoLmh5cG90KHN0YXRlLngsIHN0YXRlLnkpO1xuICBpZiAoIXN0YXRlLmhhc0JhbGxhc3QgfHwgciA+IHJhZGlpLnJFcmdvc3BoZXJlIHx8IHIgPD0gcmFkaWkuckhvcml6b24pIHtcbiAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZW5lcmd5R2FpbjogMCwgYmFsbGFzdFZ4OiAwLCBiYWxsYXN0Vnk6IDAgfTtcbiAgfVxuXG4gIGNvbnN0IHV4ID0gc3RhdGUueCAvIHI7XG4gIGNvbnN0IHV5ID0gc3RhdGUueSAvIHI7XG4gIGNvbnN0IHR4ID0gdXk7ICAvLyBwcm9ncmFkZSBDQ1cgdGFuZ2VudFxuICBjb25zdCB0eSA9IC11eDtcblxuICAvLyBEZXB0aCBpbnNpZGUgZXJnb3NwaGVyZSAoMCBhdCBlZGdlLCAxIG5lYXIgZXZlbnQgaG9yaXpvbilcbiAgY29uc3QgZGVwdGggPSBNYXRoLm1heChcbiAgICAwLjE1LFxuICAgIE1hdGgubWluKDEsIChyYWRpaS5yRXJnb3NwaGVyZSAtIHIpIC8gTWF0aC5tYXgoMC4xNSwgcmFkaWkuckVyZ29zcGhlcmUgLSByYWRpaS5ySG9yaXpvbikpXG4gICk7XG5cbiAgLy8gVGhlb3JldGljYWwgbWF4aW11bSBQZW5yb3NlIGVmZmljaWVuY3kgZm9yIGV4dHJlbWFsIEtlcnIgaXMgfjI5JTsgc2NhbGUgbmljZWx5IHdpdGggc3BpbiAmIGRlcHRoXG4gIGNvbnN0IGVuZXJneUdhaW4gPSBOdW1iZXIoKDAuMTQgKyBzcGluICogMC4xNCAqICgwLjQ1ICsgMC41NSAqIGRlcHRoKSkudG9GaXhlZCgzKSk7XG5cbiAgLy8gU2xpbmdzaG90IHNwYWNlY3JhZnQgb3V0d2FyZCArIHByb2dyYWRlIVxuICBjb25zdCBib29zdFByb2dyYWRlID0gMi41ICsgc3BpbiAqIDEuNDU7XG4gIGNvbnN0IGJvb3N0T3V0d2FyZCA9IDIuMyArIGRlcHRoICogMC45O1xuICBzdGF0ZS52eCA9IHN0YXRlLnZ4ICogMC40NSArIHR4ICogYm9vc3RQcm9ncmFkZSArIHV4ICogYm9vc3RPdXR3YXJkO1xuICBzdGF0ZS52eSA9IHN0YXRlLnZ5ICogMC40NSArIHR5ICogYm9vc3RQcm9ncmFkZSArIHV5ICogYm9vc3RPdXR3YXJkO1xuICBzdGF0ZS5oYXNCYWxsYXN0ID0gZmFsc2U7XG4gIHN0YXRlLnBlbnJvc2VCb29zdGVkID0gdHJ1ZTtcbiAgc3RhdGUucGVucm9zZUJvbnVzRW5lcmd5ID0gTWF0aC5taW4oMC40Miwgc3RhdGUucGVucm9zZUJvbnVzRW5lcmd5ICsgZW5lcmd5R2Fpbik7XG4gIHN0YXRlLnBlbnJvc2VCb29zdFRpbWVyID0gNC41O1xuXG4gIC8vIEJhbGxhc3QgZ2V0cyBraWNrZWQgcmV0cm9ncmFkZSAmIGlud2FyZCBpbnRvIGEgbmVnYXRpdmUtZW5lcmd5IHBsdW5naW5nIHBhdGhcbiAgY29uc3QgYmFsbGFzdFZ4ID0gLXR4ICogMS44IC0gdXggKiAxLjQ7XG4gIGNvbnN0IGJhbGxhc3RWeSA9IC10eSAqIDEuOCAtIHV5ICogMS40O1xuXG4gIHJldHVybiB7XG4gICAgc3VjY2VzczogdHJ1ZSxcbiAgICBlbmVyZ3lHYWluLFxuICAgIGJhbGxhc3RWeCxcbiAgICBiYWxsYXN0VnksXG4gIH07XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IENPTkNFUFRTLCBnZXRUdXRvcmlhbFN0ZXBzIH0gZnJvbSAnLi4vZGF0YS9lZHVjYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0SWQsIEdhbWVFdmVudHMsIFRlbGVtZXRyeVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnVzOiBFdmVudEVtaXR0ZXI8R2FtZUV2ZW50cz47XG4gIHByaXZhdGUgcmVhZG9ubHkgaXNUb3VjaDogYm9vbGVhbjtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdWlSb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVDb250cm9sc0hpbnQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgem9uZVBpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRFbmVyZ3k6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRNb21lbnR1bTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdFNwaW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRTY29yZTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtaXNzaW9uVGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uUHJvZ3Jlc3M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1pc3Npb25UaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWlzc2lvbkRlc2M6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc3RhdHVzQmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYW5uZXJUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGJ0bkNvUm90OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db3VudGVyUm90OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXNldDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3BpblNsaWRlcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzcGluU2xpZGVyVmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QZW5yb3NlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HdWlkZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEtpY2tlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEFuYWxvZ3k6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsVm9jYWI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsR3VpZGVMaXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEJ0blByaW1hcnk6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG1vZGFsQnRuU2Vjb25kYXJ5OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHR1dG9yaWFsQmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRLaWNrZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRTa2lwOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXROZXh0OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIG1vZGFsT25QcmltYXJ5OiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtb2RhbE9uU2Vjb25kYXJ5OiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gIHByaXZhdGUgdHV0b3JpYWxPbkRvbmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGJ1czogRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+KSB7XG4gICAgdGhpcy5idXMgPSBidXM7XG4gICAgdGhpcy5pc1RvdWNoID1cbiAgICAgIHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmXG4gICAgICAod2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzIHx8ICdvbnRvdWNoc3RhcnQnIGluIHdpbmRvdyk7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMudWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKSE7XG4gICAgdGhpcy5idG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlQ29udHJvbHNIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzLWhpbnQnKSE7XG5cbiAgICB0aGlzLnpvbmVQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3pvbmUtcGlsbCcpITtcbiAgICB0aGlzLnN0YXRFbmVyZ3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1lbmVyZ3knKSE7XG4gICAgdGhpcy5zdGF0TW9tZW50dW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1tb21lbnR1bScpITtcbiAgICB0aGlzLnN0YXRTcGluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc3BpbicpITtcbiAgICB0aGlzLnN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykhO1xuXG4gICAgdGhpcy5taXNzaW9uVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tdGFnJykhO1xuICAgIHRoaXMubWlzc2lvblByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tcHJvZ3Jlc3MnKSE7XG4gICAgdGhpcy5taXNzaW9uVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi10aXRsZScpITtcbiAgICB0aGlzLm1pc3Npb25EZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tZGVzYycpITtcblxuICAgIHRoaXMuc3RhdHVzQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1iYW5uZXInKSE7XG5cbiAgICB0aGlzLmJ0bkNvUm90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb3JvdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuQ291bnRlclJvdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY291bnRlcnJvdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zcGluU2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwaW4tc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNwaW5TbGlkZXJWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3Bpbi1zbGlkZXItdmFsJykhO1xuICAgIHRoaXMuYnRuUGVucm9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGVucm9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFja2Ryb3AnKSE7XG4gICAgdGhpcy5tb2RhbEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1raWNrZXInKSE7XG4gICAgdGhpcy5tb2RhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJykhO1xuICAgIHRoaXMubW9kYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJvZHknKSE7XG4gICAgdGhpcy5tb2RhbEFuYWxvZ3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYW5hbG9neScpITtcbiAgICB0aGlzLm1vZGFsVm9jYWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdm9jYWInKSE7XG4gICAgdGhpcy5tb2RhbEd1aWRlTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1ndWlkZS1saXN0JykhO1xuICAgIHRoaXMubW9kYWxCdG5QcmltYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJ0bi1wcmltYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5tb2RhbEJ0blNlY29uZGFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1idG4tc2Vjb25kYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnR1dG9yaWFsQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhcicpITtcbiAgICB0aGlzLnR1dEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQta2lja2VyJykhO1xuICAgIHRoaXMudHV0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXRpdGxlJykhO1xuICAgIHRoaXMudHV0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtYm9keScpITtcbiAgICB0aGlzLnR1dFNraXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXNraXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnR1dE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIGlmICh0aGlzLmlzVG91Y2gpIHtcbiAgICAgIHRoaXMudGl0bGVDb250cm9sc0hpbnQudGV4dENvbnRlbnQgPSAnRHJhZyBBbnl3aGVyZSB0byBUaHJ1c3QgXHUyMDIyIFRhcCBCdXR0b25zIGZvciBPcmJpdHMgJiBQZW5yb3NlIFNwbGl0JztcbiAgICB9XG5cbiAgICB0aGlzLmJpbmRDb250cm9scygpO1xuICAgIHRoaXMuYmluZEJ1cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdnYW1lOnN0YXJ0Jyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNvUm90LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6bGF1bmNoT3JiaXQnLCAnY29yb3RhdGluZycpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db3VudGVyUm90LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6bGF1bmNoT3JiaXQnLCAnY291bnRlcnJvdGF0aW5nJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6cmVzZXRPcmJpdCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zcGluU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgdmFsID0gcGFyc2VGbG9hdCh0aGlzLnNwaW5TbGlkZXIudmFsdWUpO1xuICAgICAgdGhpcy5zcGluU2xpZGVyVmFsLnRleHRDb250ZW50ID0gdmFsLnRvRml4ZWQoMik7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTpzZXRTcGluJywgdmFsKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGVucm9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnRyaWdnZXJQZW5yb3NlJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vcGVuRmllbGRHdWlkZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6dG9nZ2xlTXV0ZScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50dXROZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3Qgc3RlcHMgPSBnZXRUdXRvcmlhbFN0ZXBzKHRoaXMuaXNUb3VjaCk7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4Kys7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA+PSBzdGVwcy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5jbG9zZVR1dG9yaWFsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJlbmRlclR1dG9yaWFsU3RlcCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy50dXRTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jbG9zZVR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm1vZGFsQnRuUHJpbWFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IGNiID0gdGhpcy5tb2RhbE9uUHJpbWFyeTtcbiAgICAgIGlmIChjYikge1xuICAgICAgICBjYigpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLm1vZGFsQnRuU2Vjb25kYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgY2IgPSB0aGlzLm1vZGFsT25TZWNvbmRhcnk7XG4gICAgICBpZiAoY2IpIHtcbiAgICAgICAgY2IoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXQgdG8gZGlzbWlzcyBtb2RhbHMgY2xlYW5seSB3aXRoIEVudGVyXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMubW9kYWxPcGVuICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJ0VzY2FwZScpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKHRoaXMubW9kYWxPblByaW1hcnkpIHtcbiAgICAgICAgICB0aGlzLm1vZGFsT25QcmltYXJ5KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEJ1cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5vbignZ2FtZTp0ZWxlbWV0cnknLCAodCkgPT4gdGhpcy5yZW5kZXJUZWxlbWV0cnkodCkpO1xuICAgIHRoaXMuYnVzLm9uKCdnYW1lOmNvbmNlcHQnLCAoaWQpID0+IHRoaXMub3BlbkNvbmNlcHRNb2RhbChpZCkpO1xuICAgIHRoaXMuYnVzLm9uKCdnYW1lOmJhbm5lcicsICh0ZXh0LCBtcykgPT4gdGhpcy5zaG93QmFubmVyKHRleHQsIG1zKSk7XG4gICAgdGhpcy5idXMub24oJ2dhbWU6bWlzc2lvbkNvbXBsZXRlJywgKGlkeCwgdGl0bGUsIG5leHRUaXRsZSkgPT4ge1xuICAgICAgdGhpcy5vcGVuTWlzc2lvbkNvbXBsZXRlTW9kYWwoaWR4LCB0aXRsZSwgbmV4dFRpdGxlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHNldE11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTRlggT24nO1xuICB9XG5cbiAgaXNNb2RhbE9wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubW9kYWxPcGVuO1xuICB9XG5cbiAgZGlzbWlzc01vZGFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vZGFsT3Blbikge1xuICAgICAgaWYgKHRoaXMubW9kYWxPblByaW1hcnkpIHtcbiAgICAgICAgdGhpcy5tb2RhbE9uUHJpbWFyeSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICB0aGlzLmNsb3NlVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBzdGFydFR1dG9yaWFsKG9uRG9uZT86ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgICB0aGlzLnR1dG9yaWFsT25Eb25lID0gb25Eb25lID8/IG51bGw7XG4gICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlclR1dG9yaWFsU3RlcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbFN0ZXAoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcHMgPSBnZXRUdXRvcmlhbFN0ZXBzKHRoaXMuaXNUb3VjaCk7XG4gICAgY29uc3Qgc3RlcCA9IHN0ZXBzW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgIGlmICghc3RlcCkge1xuICAgICAgdGhpcy5jbG9zZVR1dG9yaWFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudHV0S2lja2VyLnRleHRDb250ZW50ID0gc3RlcC5raWNrZXI7XG4gICAgdGhpcy50dXRUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgdGhpcy50dXRCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgIHRoaXMudHV0TmV4dC50ZXh0Q29udGVudCA9IHN0ZXAucHJpbWFyeUxhYmVsO1xuICAgIHRoaXMudHV0U2tpcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID49IHN0ZXBzLmxlbmd0aCAtIDEpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxCYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgY29uc3QgY2IgPSB0aGlzLnR1dG9yaWFsT25Eb25lO1xuICAgIHRoaXMudHV0b3JpYWxPbkRvbmUgPSBudWxsO1xuICAgIGNiPy4oKTtcbiAgfVxuXG4gIG9wZW5Db25jZXB0TW9kYWwoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGNvbnN0IGVudHJ5ID0gQ09OQ0VQVFNbaWRdO1xuICAgIGlmICghZW50cnkpIHJldHVybjtcbiAgICB0aGlzLm9wZW5Nb2RhbCh7XG4gICAgICBraWNrZXI6IGVudHJ5LmtpY2tlcixcbiAgICAgIHRpdGxlOiBlbnRyeS50aXRsZSxcbiAgICAgIGJvZHk6IGVudHJ5LmJvZHksXG4gICAgICBhbmFsb2d5OiBlbnRyeS5hbmFsb2d5LFxuICAgICAgdm9jYWI6IGVudHJ5LnZvY2FiLFxuICAgICAgcHJpbWFyeUxhYmVsOiBpZCA9PT0gJ2V2ZW50X2hvcml6b24nID8gJ1Jlc2V0IHRvIFNhZmUgT3JiaXQnIDogJ0dvdCBJdCEnLFxuICAgICAgb25QcmltYXJ5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICBpZiAoaWQgPT09ICdldmVudF9ob3Jpem9uJykge1xuICAgICAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnJlc2V0T3JiaXQnKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIG9wZW5NaXNzaW9uQ29tcGxldGVNb2RhbChtaXNzaW9uSWR4OiBudW1iZXIsIHRpdGxlOiBzdHJpbmcsIG5leHRUaXRsZTogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIGlmIChuZXh0VGl0bGUpIHtcbiAgICAgIHRoaXMub3Blbk1vZGFsKHtcbiAgICAgICAga2lja2VyOiBgTWlzc2lvbiAke21pc3Npb25JZHggKyAxfSBDb21wbGV0ZSFgLFxuICAgICAgICB0aXRsZTogYCR7dGl0bGV9IFx1MjAxNCBDbGVhcmVkYCxcbiAgICAgICAgYm9keTogYE91dHN0YW5kaW5nIHJlbGF0aXZpc3RpYyBuYXZpZ2F0aW9uISBZb3VyIHRlbGVtZXRyeSBkYXRhIGhhcyBiZWVuIGxvZ2dlZC4gTmV4dCB1cDogJHtuZXh0VGl0bGV9LmAsXG4gICAgICAgIGFuYWxvZ3k6ICdQcm8gVGlwOiBXYXRjaCBob3cgdGhlIEVyZ29zcGhlcmUgd2lkZW5zIGFuZCB0aGUgQ28tUm90YXRpbmcgSVNDTyBwdWxscyBjbG9zZXIgd2hlbmV2ZXIgeW91IGluY3JlYXNlIFNwaW4gKGEvTSkuJyxcbiAgICAgICAgdm9jYWI6IFtgKzUwMCBSZXNlYXJjaCBTY29yZWAsIGBOZXh0OiAke25leHRUaXRsZX1gXSxcbiAgICAgICAgcHJpbWFyeUxhYmVsOiAnQ29udGludWUgTWlzc2lvbicsXG4gICAgICAgIG9uUHJpbWFyeTogKCkgPT4gdGhpcy5jbG9zZU1vZGFsKCksXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5vcGVuTW9kYWwoe1xuICAgICAgICBraWNrZXI6ICdBbGwgNCBNaXNzaW9ucyBDb21wbGV0ZSEnLFxuICAgICAgICB0aXRsZTogJ01hc3RlciBLZXJyIE5hdmlnYXRvcicsXG4gICAgICAgIGJvZHk6ICdZb3UgbWFzdGVyZWQgRnJhbWUgRHJhZ2dpbmcsIENvLVJvdGF0aW5nIHZzLiBDb3VudGVyLVJvdGF0aW5nIElTQ09zLCBhbmQgdGhlIFBlbnJvc2UgUHJvY2VzcyEgRnJlZSBSZWxhdGl2aXN0aWMgTGFiIGlzIG5vdyBhY3RpdmVcdTIwMTRleHBlcmltZW50IHdpdGggU3BpbiAoYS9NKSBmcm9tIDAuMDAgKG5vbi1zcGlubmluZykgdG8gMC45OSAobmVhciBsaWdodC1zcGVlZCBzcGluKSEnLFxuICAgICAgICBhbmFsb2d5OiAnVHJ5IHNldHRpbmcgU3BpbiB0byAwLjAwIHRvIHdhdGNoIHRoZSBFcmdvc3BoZXJlIHZhbmlzaCBjb21wbGV0ZWx5LCB0aGVuIGNyYW5rIGl0IGJhY2sgdG8gMC45OSB0byBzZWUgc3BhY2V0aW1lIHdoaXJsIScsXG4gICAgICAgIHZvY2FiOiBbJ0ZyZWUgTGFiIFVubG9ja2VkJywgJ1NjaHdhcnpzY2hpbGQgKGE9MCkgdnMgS2VyciAoYT4wKSddLFxuICAgICAgICBwcmltYXJ5TGFiZWw6ICdFeHBsb3JlIEZyZWUgTGFiJyxcbiAgICAgICAgb25QcmltYXJ5OiAoKSA9PiB0aGlzLmNsb3NlTW9kYWwoKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIG9wZW5GaWVsZEd1aWRlKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxLaWNrZXIudGV4dENvbnRlbnQgPSAnQXN0cm9waHlzaWNzIEZpZWxkIEd1aWRlJztcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSAnS2VyciBCbGFjayBIb2xlIENvbmNlcHRzJztcbiAgICB0aGlzLm1vZGFsQm9keS50ZXh0Q29udGVudCA9ICdQbGFpbi1FbmdsaXNoIGRlZmluaXRpb25zIG9mIGV2ZXJ5IHJlbGF0aXZpc3RpYyBwaGVub21lbm9uIHlvdSBzdXJmIGluIEVyZ29zcGhlcmUgU3VyZjonO1xuICAgIHRoaXMubW9kYWxBbmFsb2d5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxWb2NhYi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIHRoaXMubW9kYWxHdWlkZUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3Qgb3JkZXI6IENvbmNlcHRJZFtdID0gW1xuICAgICAgJ2ZyYW1lX2RyYWdnaW5nJyxcbiAgICAgICdpc2NvJyxcbiAgICAgICdlcmdvc3BoZXJlJyxcbiAgICAgICdwZW5yb3NlX3Byb2Nlc3MnLFxuICAgICAgJ2V2ZW50X2hvcml6b24nLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBpZCBvZiBvcmRlcikge1xuICAgICAgY29uc3QgYyA9IENPTkNFUFRTW2lkXTtcbiAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGl2LmNsYXNzTmFtZSA9ICdndWlkZS1lbnRyeSc7XG4gICAgICBkaXYuaW5uZXJIVE1MID0gYDxoND4ke2MudGl0bGV9PC9oND48cD4ke2MuYm9keX08L3A+YDtcbiAgICAgIHRoaXMubW9kYWxHdWlkZUxpc3QuYXBwZW5kQ2hpbGQoZGl2KTtcbiAgICB9XG4gICAgdGhpcy5tb2RhbEd1aWRlTGlzdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMubW9kYWxCdG5TZWNvbmRhcnkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbEJ0blByaW1hcnkudGV4dENvbnRlbnQgPSAnQmFjayB0byBPcmJpdCc7XG4gICAgdGhpcy5tb2RhbE9uUHJpbWFyeSA9ICgpID0+IHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIHRoaXMubW9kYWxPblNlY29uZGFyeSA9IG51bGw7XG5cbiAgICB0aGlzLnVpUm9vdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3VpOm1vZGFsT3BlbicsIHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuTW9kYWwob3B0czoge1xuICAgIGtpY2tlcjogc3RyaW5nO1xuICAgIHRpdGxlOiBzdHJpbmc7XG4gICAgYm9keTogc3RyaW5nO1xuICAgIGFuYWxvZ3k/OiBzdHJpbmc7XG4gICAgdm9jYWI/OiBzdHJpbmdbXTtcbiAgICBwcmltYXJ5TGFiZWw6IHN0cmluZztcbiAgICBzZWNvbmRhcnlMYWJlbD86IHN0cmluZztcbiAgICBvblByaW1hcnk/OiAoKSA9PiB2b2lkO1xuICAgIG9uU2Vjb25kYXJ5PzogKCkgPT4gdm9pZDtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxLaWNrZXIudGV4dENvbnRlbnQgPSBvcHRzLmtpY2tlcjtcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBvcHRzLnRpdGxlO1xuICAgIHRoaXMubW9kYWxCb2R5LnRleHRDb250ZW50ID0gb3B0cy5ib2R5O1xuICAgIHRoaXMubW9kYWxHdWlkZUxpc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICBpZiAob3B0cy5hbmFsb2d5KSB7XG4gICAgICB0aGlzLm1vZGFsQW5hbG9neS50ZXh0Q29udGVudCA9IG9wdHMuYW5hbG9neTtcbiAgICAgIHRoaXMubW9kYWxBbmFsb2d5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1vZGFsQW5hbG9neS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICBpZiAob3B0cy52b2NhYiAmJiBvcHRzLnZvY2FiLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMubW9kYWxWb2NhYi5pbm5lckhUTUwgPSAnJztcbiAgICAgIGZvciAoY29uc3QgaXRlbSBvZiBvcHRzLnZvY2FiKSB7XG4gICAgICAgIGNvbnN0IHNwYW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIHNwYW4uY2xhc3NOYW1lID0gJ3ZvY2FiLWNoaXAnO1xuICAgICAgICBzcGFuLnRleHRDb250ZW50ID0gaXRlbTtcbiAgICAgICAgdGhpcy5tb2RhbFZvY2FiLmFwcGVuZENoaWxkKHNwYW4pO1xuICAgICAgfVxuICAgICAgdGhpcy5tb2RhbFZvY2FiLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1vZGFsVm9jYWIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5tb2RhbEJ0blByaW1hcnkudGV4dENvbnRlbnQgPSBvcHRzLnByaW1hcnlMYWJlbDtcbiAgICB0aGlzLm1vZGFsT25QcmltYXJ5ID0gb3B0cy5vblByaW1hcnkgPz8gbnVsbDtcblxuICAgIGlmIChvcHRzLnNlY29uZGFyeUxhYmVsKSB7XG4gICAgICB0aGlzLm1vZGFsQnRuU2Vjb25kYXJ5LnRleHRDb250ZW50ID0gb3B0cy5zZWNvbmRhcnlMYWJlbDtcbiAgICAgIHRoaXMubW9kYWxCdG5TZWNvbmRhcnkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1vZGFsT25TZWNvbmRhcnkgPSBvcHRzLm9uU2Vjb25kYXJ5ID8/IG51bGw7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubW9kYWxCdG5TZWNvbmRhcnkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1vZGFsT25TZWNvbmRhcnkgPSBudWxsO1xuICAgIH1cblxuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG4gICAgdGhpcy5idXMuZW1pdCgndWk6bW9kYWxPcGVuJywgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5tb2RhbE9uUHJpbWFyeSA9IG51bGw7XG4gICAgdGhpcy5tb2RhbE9uU2Vjb25kYXJ5ID0gbnVsbDtcbiAgICB0aGlzLmJ1cy5lbWl0KCd1aTptb2RhbE9wZW4nLCBmYWxzZSk7XG4gIH1cblxuICBzaG93QmFubmVyKHRleHQ6IHN0cmluZywgZHVyYXRpb25NcyA9IDMyMDApOiB2b2lkIHtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuYmFubmVyVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmJhbm5lclRpbWVvdXQpO1xuICAgIH1cbiAgICB0aGlzLmJhbm5lclRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYmFubmVyVGltZW91dCA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRlbGVtZXRyeSh0OiBUZWxlbWV0cnlTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMuem9uZVBpbGwudGV4dENvbnRlbnQgPSB0LnpvbmVMYWJlbDtcbiAgICB0aGlzLnpvbmVQaWxsLmNsYXNzTmFtZSA9ICd6b25lLXBpbGwnO1xuICAgIGlmICh0LnpvbmUgPT09ICdFVkVOVF9IT1JJWk9OJykgdGhpcy56b25lUGlsbC5jbGFzc0xpc3QuYWRkKCd6b25lLWhvcml6b24nKTtcbiAgICBlbHNlIGlmICh0LnpvbmUgPT09ICdFUkdPU1BIRVJFJykgdGhpcy56b25lUGlsbC5jbGFzc0xpc3QuYWRkKCd6b25lLWVyZ29zcGhlcmUnKTtcbiAgICBlbHNlIGlmICh0LnpvbmUgPT09ICdJU0NPX1pPTkUnKSB0aGlzLnpvbmVQaWxsLmNsYXNzTGlzdC5hZGQoJ3pvbmUtaXNjbycpO1xuICAgIGVsc2UgdGhpcy56b25lUGlsbC5jbGFzc0xpc3QuYWRkKCd6b25lLXNhZmUnKTtcblxuICAgIHRoaXMuc3RhdEVuZXJneS50ZXh0Q29udGVudCA9IHQuZW5lcmd5LnRvRml4ZWQoMyk7XG4gICAgdGhpcy5zdGF0RW5lcmd5LmNsYXNzTGlzdC50b2dnbGUoJ2Jvb3N0ZWQnLCB0LnBlbnJvc2VCb29zdGVkIHx8IHQuZW5lcmd5ID49IDEuMTUpO1xuXG4gICAgY29uc3Qgc2lnbiA9IHQuYW5ndWxhck1vbWVudHVtID49IDAgPyAnKycgOiAnJztcbiAgICB0aGlzLnN0YXRNb21lbnR1bS50ZXh0Q29udGVudCA9IGAke3NpZ259JHt0LmFuZ3VsYXJNb21lbnR1bS50b0ZpeGVkKDIpfWA7XG4gICAgdGhpcy5zdGF0U3Bpbi50ZXh0Q29udGVudCA9IHQuc3Bpbi50b0ZpeGVkKDIpO1xuICAgIHRoaXMuc3RhdFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGgucm91bmQodC5zY29yZSkpO1xuXG4gICAgLy8gU3luYyBzbGlkZXIgZGlzcGxheSBpZiBjaGFuZ2VkIHByb2dyYW1tYXRpY2FsbHlcbiAgICBpZiAoTWF0aC5hYnMocGFyc2VGbG9hdCh0aGlzLnNwaW5TbGlkZXIudmFsdWUpIC0gdC5zcGluKSA+IDAuMDA1KSB7XG4gICAgICB0aGlzLnNwaW5TbGlkZXIudmFsdWUgPSB0LnNwaW4udG9GaXhlZCgyKTtcbiAgICAgIHRoaXMuc3BpblNsaWRlclZhbC50ZXh0Q29udGVudCA9IHQuc3Bpbi50b0ZpeGVkKDIpO1xuICAgIH1cblxuICAgIHRoaXMuYnRuQ29Sb3QuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLXBybycsIHQub3JiaXRNb2RlID09PSAnY29yb3RhdGluZycpO1xuICAgIHRoaXMuYnRuQ291bnRlclJvdC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtcmV0cm8nLCB0Lm9yYml0TW9kZSA9PT0gJ2NvdW50ZXJyb3RhdGluZycpO1xuXG4gICAgaWYgKHQubWlzc2lvbkluZGV4IDwgdC5taXNzaW9uQ291bnQpIHtcbiAgICAgIHRoaXMubWlzc2lvblRhZy50ZXh0Q29udGVudCA9IGBNaXNzaW9uICR7dC5taXNzaW9uSW5kZXggKyAxfSAvICR7dC5taXNzaW9uQ291bnR9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5taXNzaW9uVGFnLnRleHRDb250ZW50ID0gJ0ZyZWUgUmVsYXRpdmlzdGljIExhYic7XG4gICAgfVxuICAgIHRoaXMubWlzc2lvblByb2dyZXNzLnRleHRDb250ZW50ID0gdC5taXNzaW9uUHJvZ3Jlc3NUZXh0O1xuICAgIHRoaXMubWlzc2lvblRpdGxlLnRleHRDb250ZW50ID0gdC5taXNzaW9uVGl0bGU7XG4gICAgdGhpcy5taXNzaW9uRGVzYy50ZXh0Q29udGVudCA9IHQubWlzc2lvbkRlc2M7XG5cbiAgICBpZiAodC5jYW5QZW5yb3NlU3BsaXQpIHtcbiAgICAgIHRoaXMuYnRuUGVucm9zZS5jbGFzc0xpc3QuYWRkKCdyZWFkeScpO1xuICAgICAgdGhpcy5idG5QZW5yb3NlLnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoXG4gICAgICAgID8gJ0RST1AgQkFMTEFTVCBcdTIwMTQgUEVOUk9TRSBTUExJVCEnXG4gICAgICAgIDogJ0RST1AgQkFMTEFTVCBbU1BBQ0VdJztcbiAgICB9IGVsc2UgaWYgKCF0Lmhhc0JhbGxhc3QpIHtcbiAgICAgIHRoaXMuYnRuUGVucm9zZS5jbGFzc0xpc3QucmVtb3ZlKCdyZWFkeScpO1xuICAgICAgdGhpcy5idG5QZW5yb3NlLnRleHRDb250ZW50ID0gJ1BlbnJvc2UgQm9vc3RlZCEgRXNjYXBlIHRvIFJlY2hhcmdlJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5QZW5yb3NlLmNsYXNzTGlzdC5yZW1vdmUoJ3JlYWR5Jyk7XG4gICAgICB0aGlzLmJ0blBlbnJvc2UudGV4dENvbnRlbnQgPSAnRHJvcCBCYWxsYXN0IChEaXZlIGludG8gRXJnb3NwaGVyZSknO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcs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QUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGdCQUFNLGVBQWUsRUFBRTtBQUFBLFFBQ3pCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGNBQU0sU0FBUztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxTQUFTO0FBQUEsTUFDakI7QUFBQSxNQUNBLFlBQVksTUFBaUI7QUFDM0IsY0FBTSxZQUFZLElBQUk7QUFBQSxNQUN4QjtBQUFBLE1BQ0EsaUJBQWlCO0FBQ2YsZUFBTyxNQUFNLG9CQUFvQjtBQUFBLE1BQ25DO0FBQUEsTUFDQSxlQUFlO0FBQ2IsWUFBSSxhQUFhO0FBQUEsTUFDbkI7QUFBQSxNQUNBLFFBQVEsTUFBYztBQUNwQixjQUFNLFFBQVEsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJ0eCIsICJ0eSIsICJQaGFzZXIiLCAicmVzIiwgIlBoYXNlciJdCn0K
