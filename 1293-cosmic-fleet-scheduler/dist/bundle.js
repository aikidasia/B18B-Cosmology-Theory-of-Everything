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

  // ../tmp/pf-build-phaser-shim-DlpMZV/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-DlpMZV/phaser-global-shim.cjs"(exports, module) {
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
  var SFX_TRACKS = {
    bgm: "assets/audio/bgm_mission_hub.mp3",
    click: "assets/audio/sfx_click.wav",
    alert: "assets/audio/sfx_alert.wav",
    route: "assets/audio/sfx_route.wav",
    chain: "assets/audio/sfx_chain.wav",
    mystery: "assets/audio/sfx_mystery.wav",
    flare: "assets/audio/sfx_flare.wav",
    repair: "assets/audio/sfx_repair.wav",
    symposium: "assets/audio/sfx_symposium.wav",
    error: "assets/audio/sfx_error.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.62,
        muteStorageKey: "cosmic_fleet_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load(SFX_TRACKS);
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const nextMuted = !this.audio.isMuted();
      this.audio.setMuted(nextMuted);
      return nextMuted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.45, jitter: 0.04 });
    }
    playAlert() {
      this.audio.playSfx("alert", { volume: 0.48, jitter: 0.05 });
    }
    playRoute() {
      this.audio.playSfx("route", { volume: 0.58, jitter: 0.04 });
    }
    playChain() {
      this.audio.playSfx("chain", { volume: 0.65 });
    }
    playMystery() {
      this.audio.playSfx("mystery", { volume: 0.72 });
    }
    playFlare() {
      this.audio.playSfx("flare", { volume: 0.7 });
    }
    playRepair() {
      this.audio.playSfx("repair", { volume: 0.6 });
    }
    playSymposium() {
      this.audio.playSfx("symposium", { volume: 0.75 });
    }
    playError() {
      this.audio.playSfx("error", { volume: 0.52 });
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/scienceData.ts
  var OBSERVATORIES = [
    {
      id: "rubin",
      name: "Vera Rubin",
      shortName: "RUBIN",
      wavelengthLabel: "Wide-Field Optical",
      signalShort: "Sky Survey",
      colorHex: "#38bdf8",
      colorInt: 3718648,
      spriteKey: "obs_rubin",
      vulnerableToFlare: true,
      plainDescription: "A giant wide-angle ground telescope in Chile that photographs the entire visible southern sky every few nights, spotting millions of sudden changes.",
      realWorldFact: "Vera C. Rubin Observatory triggers up to 10 million nightly cosmic alerts so other telescopes know where to look.",
      hubAngleDeg: -90
    },
    {
      id: "hubble",
      name: "Hubble",
      shortName: "HUBBLE",
      wavelengthLabel: "Optical & UV",
      signalShort: "Sharp Optical/UV",
      colorHex: "#818cf8",
      colorInt: 8490232,
      spriteKey: "obs_hubble",
      vulnerableToFlare: true,
      plainDescription: "Orbits above Earth\u2019s blurry atmosphere to capture razor-sharp visible and ultraviolet snapshots of nebulae, galaxies, and star explosions.",
      realWorldFact: "Hubble has orbited Earth for over 30 years, taking more than 1.6 million observations.",
      hubAngleDeg: -30
    },
    {
      id: "jwst",
      name: "JWST",
      shortName: "JWST",
      wavelengthLabel: "Deep Infrared",
      signalShort: "Infrared Spectra",
      colorHex: "#fbbf24",
      colorInt: 16498468,
      spriteKey: "obs_jwst",
      vulnerableToFlare: true,
      plainDescription: "Uses a giant golden mirror and sunshield to sense faint heat (infrared light), peering straight through cosmic dust to study baby galaxies and exoplanets.",
      realWorldFact: "The James Webb Space Telescope sits 1.5 million km from Earth so its sunshield keeps its sensors super cold.",
      hubAngleDeg: 30
    },
    {
      id: "chandra",
      name: "Chandra",
      shortName: "CHANDRA",
      wavelengthLabel: "High-Energy X-Ray",
      signalShort: "X-Ray Gas",
      colorHex: "#c084fc",
      colorInt: 12616956,
      spriteKey: "obs_chandra",
      vulnerableToFlare: false,
      plainDescription: "Detects invisible high-energy X-rays from superheated gas swirling around black holes, neutron stars, and exploding stars. Immune to optical solar blinding!",
      realWorldFact: "Chandra\u2019s barrel-shaped mirrors gently skim X-rays like skipping stones across a pond.",
      hubAngleDeg: 90
    },
    {
      id: "roman",
      name: "Roman",
      shortName: "ROMAN",
      wavelengthLabel: "Wide-Field Infrared",
      signalShort: "Dark Energy Grid",
      colorHex: "#fb923c",
      colorInt: 16486972,
      spriteKey: "obs_roman",
      vulnerableToFlare: true,
      plainDescription: "Has Hubble\u2019s sharpness with a view 100\xD7 wider in infrared, mapping billions of galaxies and gravitational lenses to investigate mysterious dark energy.",
      realWorldFact: "The Nancy Grace Roman Space Telescope will survey huge swaths of sky to measure how fast the universe is expanding.",
      hubAngleDeg: 150
    },
    {
      id: "lisa",
      name: "LISA",
      shortName: "LISA",
      wavelengthLabel: "Gravitational Waves",
      signalShort: "Gravity Ripples",
      colorHex: "#34d399",
      colorInt: 3462041,
      spriteKey: "obs_lisa",
      vulnerableToFlare: false,
      plainDescription: "Three spacecraft flying in a million-kilometer laser triangle that listens to ripples in space itself from colliding supermassive black holes. Immune to solar flares!",
      realWorldFact: "LISA (Laser Interferometer Space Antenna) detects spacetime ripples even when colliding black holes emit zero light.",
      hubAngleDeg: -150
    }
  ];
  var OBSERVATORY_MAP = OBSERVATORIES.reduce((acc, obs) => {
    acc[obs.id] = obs;
    return acc;
  }, {});
  var MYSTERY_TEMPLATES = [
    {
      id: "supernova_flash",
      name: "Supernova Shockwave",
      category: "Exploding Star",
      rewardHours: 11,
      rewardScore: 300,
      discoverySummary: "Tracked a massive star explosion from initial optical flash to glowing ultraviolet debris.",
      steps: [
        {
          observatory: "rubin",
          alertTitle: "Sudden Brightening in Distant Galaxy",
          clueText: "Wide-field sky patrol spotted a brand-new point of visible light.",
          hourCost: 3,
          scanSeconds: 3
        },
        {
          observatory: "hubble",
          alertTitle: "UV Shockwave Zoom-In",
          clueText: "Follow up with sharp optical & UV imaging to measure the expanding shell.",
          hourCost: 4,
          scanSeconds: 3.4
        }
      ]
    },
    {
      id: "black_hole_merger",
      name: "Supermassive Black-Hole Merger",
      category: "Multi-Messenger Giant",
      rewardHours: 15,
      rewardScore: 520,
      discoverySummary: "Heard two giant black holes collide in gravity waves, then saw their hot X-ray gas and dusty infrared glow!",
      steps: [
        {
          observatory: "lisa",
          alertTitle: "Spacetime Chirp Detected",
          clueText: "Low-frequency gravitational-wave ripples from two spiraling black holes.",
          hourCost: 3,
          scanSeconds: 3.2
        },
        {
          observatory: "chandra",
          alertTitle: "Superheated X-Ray Disk",
          clueText: "Map million-degree X-ray plasma swirling around the merger site.",
          hourCost: 4,
          scanSeconds: 3.5
        },
        {
          observatory: "jwst",
          alertTitle: "Infrared Dust Spectrum",
          clueText: "Peer through thick host-galaxy dust to measure the merged core.",
          hourCost: 4,
          scanSeconds: 3.8
        }
      ]
    },
    {
      id: "kilonova_gold",
      name: "Kilonova Gold Forge",
      category: "Neutron Star Collision",
      rewardHours: 14,
      rewardScore: 480,
      discoverySummary: "Caught two neutron stars colliding and forging heavy elements like gold and platinum!",
      steps: [
        {
          observatory: "lisa",
          alertTitle: "Gravity-Wave Spiral Signal",
          clueText: "Dense neutron stars racing together send ripples across space.",
          hourCost: 3,
          scanSeconds: 3.1
        },
        {
          observatory: "rubin",
          alertTitle: "Rapid Sky Pinpoint",
          clueText: "Sweep the wide sky region to pinpoint the fading optical flash.",
          hourCost: 3,
          scanSeconds: 3
        },
        {
          observatory: "jwst",
          alertTitle: "Heavy-Element Infrared Glow",
          clueText: "Analyze infrared spectra to confirm freshly forged gold atoms.",
          hourCost: 4,
          scanSeconds: 3.6
        }
      ]
    },
    {
      id: "dark_energy_lens",
      name: "Dark-Energy Lensing Web",
      category: "Cosmic Expansion",
      rewardHours: 14,
      rewardScore: 460,
      discoverySummary: "Mapped how invisible dark matter bends distant starlight and measured cosmic expansion.",
      steps: [
        {
          observatory: "roman",
          alertTitle: "Wide-Field Galaxy Arc Grid",
          clueText: "Wide infrared survey finds warped galaxy arcs bent by gravity.",
          hourCost: 3,
          scanSeconds: 3.2
        },
        {
          observatory: "hubble",
          alertTitle: "High-Res Einstein Ring",
          clueText: "Capture crisp visible-light detail of the gravitational lens.",
          hourCost: 4,
          scanSeconds: 3.4
        },
        {
          observatory: "jwst",
          alertTitle: "Deep Redshift Spectrum",
          clueText: "Measure the exact infrared distance of the background galaxy.",
          hourCost: 4,
          scanSeconds: 3.6
        }
      ]
    },
    {
      id: "quasar_jet",
      name: "Blazing Quasar Jet",
      category: "Active Galaxy Core",
      rewardHours: 13,
      rewardScore: 440,
      discoverySummary: "Captured a relativistic jet blasting out of a feeding supermassive black hole.",
      steps: [
        {
          observatory: "chandra",
          alertTitle: "X-Ray Flare Spike",
          clueText: "Intense high-energy X-rays erupt from a distant galaxy nucleus.",
          hourCost: 4,
          scanSeconds: 3.3
        },
        {
          observatory: "rubin",
          alertTitle: "Nightly Optical Flare Check",
          clueText: "Compare against nightly sky snapshots to track brightness.",
          hourCost: 3,
          scanSeconds: 2.9
        },
        {
          observatory: "hubble",
          alertTitle: "UV Jet Structure Map",
          clueText: "Resolve fine knots inside the glowing ultraviolet particle jet.",
          hourCost: 4,
          scanSeconds: 3.4
        }
      ]
    },
    {
      id: "rogue_exoplanet",
      name: "Rogue Exoplanet Microlens",
      category: "Free-Floating World",
      rewardHours: 11,
      rewardScore: 340,
      discoverySummary: "Spotted a wandering planet drifting between stars without a sun of its own!",
      steps: [
        {
          observatory: "roman",
          alertTitle: "Brief Starlight Magnification",
          clueText: "Wide infrared grid catches a passing planet briefly magnifying a star.",
          hourCost: 3,
          scanSeconds: 3.1
        },
        {
          observatory: "jwst",
          alertTitle: "Cold-World Infrared Check",
          clueText: "Detect faint thermal infrared glow from the drifting planet\u2019s clouds.",
          hourCost: 4,
          scanSeconds: 3.5
        }
      ]
    },
    {
      id: "tidal_disruption",
      name: "Star Torn by Black Hole",
      category: "Tidal Disruption Event",
      rewardHours: 14,
      rewardScore: 470,
      discoverySummary: "Witnessed a wandering star stretched into glowing ribbons as it grazed a giant black hole.",
      steps: [
        {
          observatory: "rubin",
          alertTitle: "Core Flash in Quiet Galaxy",
          clueText: "Wide-field optical survey catches a sudden bright flash at a galaxy center.",
          hourCost: 3,
          scanSeconds: 3
        },
        {
          observatory: "chandra",
          alertTitle: "Hot Accretion X-Rays",
          clueText: "Confirm X-ray emission from superheated star debris spiraling inward.",
          hourCost: 4,
          scanSeconds: 3.5
        },
        {
          observatory: "jwst",
          alertTitle: "Dust Echo in Infrared",
          clueText: "Measure warm surrounding dust lit up by the flare.",
          hourCost: 4,
          scanSeconds: 3.6
        }
      ]
    },
    {
      id: "white_dwarf_hum",
      name: "Binary White-Dwarf Hum",
      category: "Stellar Remnants",
      rewardHours: 11,
      rewardScore: 350,
      discoverySummary: "Paired gravitational waves with X-rays to weigh two ultra-dense white dwarf stars orbiting in minutes.",
      steps: [
        {
          observatory: "lisa",
          alertTitle: "Steady Gravity-Wave Hum",
          clueText: "Continuous spacetime ripples from two compact stars whipping around each other.",
          hourCost: 3,
          scanSeconds: 3.2
        },
        {
          observatory: "chandra",
          alertTitle: "X-Ray Mass Transfer",
          clueText: "Hot X-ray glow shows gas siphoning between the twin stars.",
          hourCost: 4,
          scanSeconds: 3.4
        }
      ]
    }
  ];
  var CONCEPT_CARDS = {
    multi_messenger: {
      id: "multi_messenger",
      eyebrow: "Concept Unlocked \xB7 Multi-Messenger Astronomy",
      title: "Teaming Up Across Light & Gravity!",
      body: "Each telescope sees only one slice of the universe\u2014like visible light, heat (infrared), X-rays, or gravity ripples. When you link follow-up alerts from the same cosmic event across different observatories, you complete a Multi-Messenger Chain and earn bonus Observation Hours back!",
      realWorld: "In real astronomy, Vera Rubin sends rapid sky alerts within 60 seconds so telescopes like Hubble, JWST, and Chandra can swivel and solve cosmic mysteries together."
    },
    solar_flare: {
      id: "solar_flare",
      eyebrow: "Space Weather Alert \xB7 Solar Flare",
      title: "Why Solar Flares Blind Optical & IR Sensors",
      body: "A Solar Flare blasts bright light and charged particles from the Sun. Sensitive optical and infrared telescopes (Vera Rubin, Hubble, JWST, Roman) must close shutters and enter safe mode until you route them through the Backup-Power Maintenance Queue (costs 4 hours). Meanwhile, Chandra (X-ray) and LISA (gravitational waves) keep running!",
      realWorld: "Real mission schedulers monitor space-weather forecasts daily to protect delicate mirrors and detectors during solar storms."
    },
    symposium: {
      id: "symposium",
      eyebrow: "Milestone \xB7 Global Science Symposium",
      title: "Global Symposium Bonus Active!",
      body: "You solved 3 cosmic mysteries! Scientists across the Consortium are sharing data and calibrating every observatory. For the next 18 seconds, all six observatories collect data and complete repairs at 2\xD7 speed, plus you earned +6 bonus Observation Hours!",
      realWorld: "International astronomy symposia unite ground and space teams so breakthroughs from one mission speed up discoveries across the entire fleet."
    },
    gravitational_waves: {
      id: "gravitational_waves",
      eyebrow: "Concept Unlocked \xB7 Gravitational Waves",
      title: "Listening to Ripples in Space with LISA",
      body: "Massive objects like colliding black holes stretch and squeeze the fabric of space itself, creating invisible Gravitational Waves. LISA uses laser beams between three spacecraft to measure these tiny ripples\u2014even when no light escapes!",
      realWorld: "Because gravity passes straight through dust clouds and stars, LISA acts like cosmic ears that alert light-based telescopes where to look next."
    }
  };
  function getConsortiumRank(mysteriesSolved) {
    if (mysteriesSolved >= 12) return "Chief Consortium Astrophysicist";
    if (mysteriesSolved >= 8) return "Deep-Space Director";
    if (mysteriesSolved >= 5) return "Multi-Messenger Lead";
    if (mysteriesSolved >= 2) return "Orbital Coordinator";
    return "Junior Scheduler";
  }

  // src/gameEngine.ts
  var DEFAULT_PROFILE = {
    schemaVersion: 1,
    highScore: 0,
    bestMysteries: 0,
    tutorialCompleted: false
  };
  var STORAGE_KEY = "cosmic_fleet_profile_v1";
  var REPAIR_COST_HOURS = 4;
  var REPAIR_BASE_SECONDS = 4.6;
  var SYMPOSIUM_DURATION_SECONDS = 18;
  var SYMPOSIUM_SPEED_MULT = 2;
  var MAX_ACTIVE_ALERTS = 4;
  var GameEngine = class extends eventemitter3_default {
    screen = "title";
    score = 0;
    highScore = 0;
    hours = 48;
    maxHours = 60;
    mysteriesSolved = 0;
    chainsCompleted = 0;
    symposiumProgress = 0;
    symposiumActive = false;
    symposiumTimeLeft = 0;
    selectedAlertId = null;
    paused = false;
    activeConcept = null;
    tutorial = { active: false, step: 1 };
    observatories;
    alerts = [];
    activeMysteries = /* @__PURE__ */ new Map();
    flareWarningTime = 0;
    nextFlareTimer = 28;
    spawnTimer = 2.5;
    alertSeq = 1;
    mysterySeq = 1;
    seenConcepts = /* @__PURE__ */ new Set();
    profile = { ...DEFAULT_PROFILE };
    unsubscribeAutoSave = null;
    constructor() {
      super();
      this.observatories = this.createInitialObservatories();
    }
    createInitialObservatories() {
      const map = {};
      for (const cfg of OBSERVATORIES) {
        map[cfg.id] = {
          id: cfg.id,
          status: "idle",
          activeAlertId: null,
          activeMysteryId: null,
          progress: 0,
          duration: 1,
          repairProgress: 0,
          repairDuration: REPAIR_BASE_SECONDS
        };
      }
      return map;
    }
    async initPersistence() {
      try {
        const loaded = await loadState(STORAGE_KEY, DEFAULT_PROFILE);
        this.profile = {
          ...DEFAULT_PROFILE,
          ...loaded,
          highScore: Number.isFinite(loaded?.highScore) ? loaded.highScore : 0,
          bestMysteries: Number.isFinite(loaded?.bestMysteries) ? loaded.bestMysteries : 0,
          tutorialCompleted: Boolean(loaded?.tutorialCompleted)
        };
        this.highScore = this.profile.highScore;
        this.emitState();
      } catch {
        this.profile = { ...DEFAULT_PROFILE };
      }
      if (this.unsubscribeAutoSave) this.unsubscribeAutoSave();
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          [STORAGE_KEY]: {
            ...this.profile,
            highScore: Math.max(this.profile.highScore, this.score),
            bestMysteries: Math.max(this.profile.bestMysteries, this.mysteriesSolved)
          }
        }),
        { intervalMs: 12e3 }
      );
    }
    persistProfile() {
      this.profile.highScore = Math.max(this.profile.highScore, this.score);
      this.profile.bestMysteries = Math.max(this.profile.bestMysteries, this.mysteriesSolved);
      this.highScore = this.profile.highScore;
      void saveState(STORAGE_KEY, this.profile);
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: Math.round(this.score),
        highScore: Math.round(Math.max(this.highScore, this.score)),
        hours: Math.round(this.hours * 10) / 10,
        maxHours: this.maxHours,
        mysteriesSolved: this.mysteriesSolved,
        chainsCompleted: this.chainsCompleted,
        symposiumProgress: this.symposiumProgress,
        symposiumActive: this.symposiumActive,
        symposiumTimeLeft: Math.ceil(this.symposiumTimeLeft),
        rank: getConsortiumRank(this.mysteriesSolved),
        selectedAlertId: this.selectedAlertId,
        flareWarningTime: Math.ceil(this.flareWarningTime),
        paused: this.paused || this.activeConcept !== null,
        tutorial: { ...this.tutorial },
        lives: Math.max(0, Math.ceil(this.hours)),
        player: {
          hours: Math.round(this.hours * 10) / 10,
          score: Math.round(this.score),
          mysteriesSolved: this.mysteriesSolved
        }
      };
    }
    emitState() {
      this.emit("state", this.getSnapshot());
    }
    startShift(skipTutorial = false) {
      this.screen = "playing";
      this.score = 0;
      this.hours = 48;
      this.maxHours = 60;
      this.mysteriesSolved = 0;
      this.chainsCompleted = 0;
      this.symposiumProgress = 0;
      this.symposiumActive = false;
      this.symposiumTimeLeft = 0;
      this.selectedAlertId = null;
      this.paused = false;
      this.activeConcept = null;
      this.flareWarningTime = 0;
      this.nextFlareTimer = 26;
      this.spawnTimer = 3.2;
      this.alerts = [];
      this.activeMysteries.clear();
      this.observatories = this.createInitialObservatories();
      this.seenConcepts.clear();
      const runTutorial = !skipTutorial;
      this.tutorial = { active: runTutorial, step: runTutorial ? 1 : 4 };
      if (runTutorial) {
        this.spawnMysteryFromTemplate(MYSTERY_TEMPLATES[0], true);
      } else {
        this.spawnMysteryFromTemplate(MYSTERY_TEMPLATES[0], false);
        this.spawnMysteryFromTemplate(MYSTERY_TEMPLATES[1], false);
        this.autoSelectFirstAlert();
      }
      this.emit("shiftStart");
      this.emitState();
    }
    skipTutorial() {
      if (!this.tutorial.active) return;
      this.tutorial = { active: false, step: 4 };
      this.profile.tutorialCompleted = true;
      this.persistProfile();
      if (this.alerts.length < 2) {
        this.spawnRandomMystery();
      }
      this.emitState();
    }
    pause() {
      this.paused = true;
      this.emitState();
    }
    resume() {
      this.paused = false;
      this.emitState();
    }
    showConcept(id) {
      if (this.seenConcepts.has(id)) return;
      this.seenConcepts.add(id);
      this.activeConcept = CONCEPT_CARDS[id];
      this.emit("concept", this.activeConcept);
      this.emitState();
    }
    dismissConcept() {
      if (!this.activeConcept) return;
      this.activeConcept = null;
      this.emit("concept", null);
      this.emitState();
    }
    selectAlert(alertId) {
      if (this.screen !== "playing") return;
      if (alertId === null) {
        this.selectedAlertId = null;
        this.emitState();
        return;
      }
      const found = this.alerts.find((a) => a.id === alertId && !a.assigned);
      if (!found) return;
      this.selectedAlertId = found.id;
      if (this.tutorial.active && this.tutorial.step === 1) {
        this.tutorial.step = 2;
      }
      this.emit("alertSelected", found);
      this.emitState();
    }
    autoSelectFirstAlert() {
      const first = this.alerts.find((a) => !a.assigned);
      this.selectedAlertId = first ? first.id : null;
    }
    routeSelectedTo(obsId) {
      if (this.screen !== "playing" || this.activeConcept) return false;
      const obs = this.observatories[obsId];
      if (!obs) return false;
      if (obs.status === "blinded") {
        return this.repairObservatory(obsId);
      }
      if (obs.status === "repairing") {
        this.emitFeedback(`${OBSERVATORY_MAP[obsId].shortName} REPAIRING\u2026`, "#fb923c", obsId);
        this.emit("errorSfx");
        return false;
      }
      if (obs.status === "observing") {
        this.emitFeedback(`${OBSERVATORY_MAP[obsId].shortName} BUSY`, "#94a3b8", obsId);
        this.emit("errorSfx");
        return false;
      }
      let alert = this.alerts.find((a) => a.id === this.selectedAlertId && !a.assigned);
      if (!alert) {
        alert = this.alerts.find((a) => a.targetObservatory === obsId && !a.assigned);
        if (alert) {
          this.selectedAlertId = alert.id;
        }
      }
      if (!alert) {
        this.emitFeedback("SELECT AN ALERT FIRST", "#38bdf8", obsId);
        this.emit("errorSfx");
        return false;
      }
      if (alert.targetObservatory !== obsId) {
        const needed = OBSERVATORY_MAP[alert.targetObservatory];
        this.emitFeedback(`NEEDS ${needed.shortName} (${needed.signalShort})`, "#f87171", obsId);
        this.emit("errorSfx");
        return false;
      }
      if (this.hours < alert.hourCost) {
        this.emitFeedback("LOW OBSERVATION HOURS!", "#f87171", obsId);
        this.emit("errorSfx");
        return false;
      }
      this.hours = Math.max(0, this.hours - alert.hourCost);
      alert.assigned = true;
      obs.status = "observing";
      obs.activeAlertId = alert.id;
      obs.activeMysteryId = alert.mysteryInstanceId;
      obs.progress = 0;
      obs.duration = alert.scanSeconds;
      this.selectedAlertId = null;
      this.emitFeedback(`-${alert.hourCost}h SCHEDULED`, OBSERVATORY_MAP[obsId].colorHex, obsId);
      this.emit("routed", {
        alert,
        observatoryId: obsId,
        previousObservatory: alert.previousObservatory
      });
      if (this.tutorial.active && this.tutorial.step === 2) {
        this.tutorial.step = 3;
      }
      if (!this.tutorial.active || this.tutorial.step >= 3) {
        this.autoSelectFirstAlert();
      }
      this.checkDepletion();
      this.emitState();
      return true;
    }
    repairObservatory(obsId) {
      if (this.screen !== "playing" || this.activeConcept) return false;
      const obs = this.observatories[obsId];
      if (!obs || obs.status !== "blinded") return false;
      if (this.hours < REPAIR_COST_HOURS) {
        this.emitFeedback("NEED 4h FOR BACKUP POWER", "#f87171", obsId);
        this.emit("errorSfx");
        return false;
      }
      this.hours = Math.max(0, this.hours - REPAIR_COST_HOURS);
      obs.status = "repairing";
      obs.repairProgress = 0;
      obs.repairDuration = REPAIR_BASE_SECONDS;
      this.emitFeedback(`REPAIR QUEUED (-${REPAIR_COST_HOURS}h)`, "#fb923c", obsId);
      this.emit("repairStarted", obsId);
      this.checkDepletion();
      this.emitState();
      return true;
    }
    triggerTestFlare() {
      if (this.screen !== "playing") return;
      this.flareWarningTime = 0.05;
    }
    sim(dtSeconds) {
      if (this.screen !== "playing" || this.paused || this.activeConcept) return;
      const dt = Math.min(Math.max(dtSeconds, 0), 0.25);
      if (dt <= 0) return;
      const speedMult = this.symposiumActive ? SYMPOSIUM_SPEED_MULT : 1;
      if (this.symposiumActive) {
        this.symposiumTimeLeft = Math.max(0, this.symposiumTimeLeft - dt);
        if (this.symposiumTimeLeft <= 0) {
          this.symposiumActive = false;
          this.emit("symposiumEnd");
        }
      }
      for (const obs of Object.values(this.observatories)) {
        if (obs.status === "observing") {
          obs.progress += dt * speedMult / Math.max(0.2, obs.duration);
          if (obs.progress >= 1) {
            this.completeObservation(obs);
          }
        } else if (obs.status === "repairing") {
          obs.repairProgress += dt * speedMult / Math.max(0.2, obs.repairDuration);
          if (obs.repairProgress >= 1) {
            obs.status = "idle";
            obs.repairProgress = 0;
            this.emitFeedback(`${OBSERVATORY_MAP[obs.id].shortName} ONLINE!`, "#34d399", obs.id);
            this.emit("repairComplete", obs.id);
          }
        }
      }
      const decayTimers = !this.tutorial.active || this.tutorial.step >= 3;
      if (decayTimers) {
        const expired = [];
        for (const alert of this.alerts) {
          if (alert.assigned) continue;
          alert.timeRemaining -= dt;
          if (alert.timeRemaining <= 0) {
            expired.push(alert);
          }
        }
        for (const alert of expired) {
          this.handleExpiredAlert(alert);
        }
      }
      if (!this.tutorial.active) {
        this.spawnTimer -= dt;
        const unassignedCount = this.alerts.filter((a) => !a.assigned).length;
        if (this.spawnTimer <= 0 && unassignedCount < MAX_ACTIVE_ALERTS && this.activeMysteries.size < 4) {
          this.spawnRandomMystery();
          const pace = Math.max(4, 6.8 - this.mysteriesSolved * 0.18);
          this.spawnTimer = pace;
        }
        if (this.mysteriesSolved >= 1) {
          if (this.flareWarningTime > 0) {
            this.flareWarningTime -= dt;
            if (this.flareWarningTime <= 0) {
              this.flareWarningTime = 0;
              this.executeSolarFlare();
            }
          } else {
            this.nextFlareTimer -= dt;
            if (this.nextFlareTimer <= 0) {
              this.flareWarningTime = 4.2;
              this.nextFlareTimer = Math.max(24, 34 - this.mysteriesSolved * 0.7);
              this.emit("flareWarning");
            }
          }
        }
      }
      this.emitState();
    }
    completeObservation(obs) {
      const alertId = obs.activeAlertId;
      const alertIndex = this.alerts.findIndex((a) => a.id === alertId);
      const alert = alertIndex >= 0 ? this.alerts[alertIndex] : null;
      if (alertIndex >= 0) {
        this.alerts.splice(alertIndex, 1);
      }
      obs.status = "idle";
      obs.activeAlertId = null;
      obs.activeMysteryId = null;
      obs.progress = 0;
      if (!alert) return;
      const mystery = this.activeMysteries.get(alert.mysteryInstanceId);
      const template = MYSTERY_TEMPLATES.find((t) => t.id === alert.mysteryTemplateId);
      if (!mystery || !template) return;
      mystery.completedSteps += 1;
      mystery.linkedObservatories.push(obs.id);
      this.score += 75;
      const nextStepIndex = alert.stepIndex + 1;
      if (nextStepIndex < template.steps.length) {
        const nextStep = template.steps[nextStepIndex];
        const followUp = {
          id: `alert_${this.alertSeq++}`,
          mysteryInstanceId: mystery.instanceId,
          mysteryTemplateId: template.id,
          mysteryName: template.name,
          stepIndex: nextStepIndex,
          totalSteps: template.steps.length,
          targetObservatory: nextStep.observatory,
          alertTitle: nextStep.alertTitle,
          clueText: nextStep.clueText,
          hourCost: nextStep.hourCost,
          scanSeconds: nextStep.scanSeconds,
          timeRemaining: 28,
          maxTime: 28,
          isChainFollowUp: true,
          previousObservatory: obs.id,
          assigned: false
        };
        this.alerts.unshift(followUp);
        this.selectedAlertId = followUp.id;
        this.emitFeedback("CHAIN LINK READY!", "#34d399", obs.id);
        this.emit("chainStep", { from: obs.id, to: nextStep.observatory, alert: followUp });
        if (!this.seenConcepts.has("multi_messenger") && this.tutorial.active) {
          this.showConcept("multi_messenger");
        } else if (nextStep.observatory === "lisa" && !this.seenConcepts.has("gravitational_waves")) {
          this.showConcept("gravitational_waves");
        }
      } else {
        this.activeMysteries.delete(mystery.instanceId);
        this.mysteriesSolved += 1;
        this.chainsCompleted += 1;
        this.hours = Math.min(this.maxHours, this.hours + mystery.rewardHours);
        this.score += mystery.rewardScore;
        this.emitFeedback(
          `+${mystery.rewardHours}h CHAIN SOLVED!`,
          "#fbbf24",
          obs.id
        );
        this.emit("mysterySolved", {
          mystery,
          linkedObservatories: [...mystery.linkedObservatories],
          hoursEarned: mystery.rewardHours,
          scoreEarned: mystery.rewardScore
        });
        if (this.tutorial.active) {
          this.tutorial = { active: false, step: 4 };
          this.profile.tutorialCompleted = true;
          this.spawnRandomMystery();
          this.spawnRandomMystery();
          this.autoSelectFirstAlert();
        }
        this.symposiumProgress += 1;
        if (this.symposiumProgress >= 3) {
          this.symposiumProgress = 0;
          this.symposiumActive = true;
          this.symposiumTimeLeft = SYMPOSIUM_DURATION_SECONDS;
          this.hours = Math.min(this.maxHours, this.hours + 6);
          this.emitFeedback("GLOBAL SYMPOSIUM! 2\xD7 SPEED +6h", "#fbbf24");
          this.emit("symposiumStart");
          this.showConcept("symposium");
        }
        this.persistProfile();
      }
      if (!this.selectedAlertId) {
        this.autoSelectFirstAlert();
      }
      this.emitState();
    }
    handleExpiredAlert(alert) {
      const idx = this.alerts.findIndex((a) => a.id === alert.id);
      if (idx >= 0) this.alerts.splice(idx, 1);
      if (this.selectedAlertId === alert.id) {
        this.selectedAlertId = null;
        this.autoSelectFirstAlert();
      }
      this.activeMysteries.delete(alert.mysteryInstanceId);
      this.hours = Math.max(0, this.hours - 2);
      this.emitFeedback("MISSED WINDOW (-2h)", "#f87171", alert.targetObservatory);
      this.emit("errorSfx");
      this.checkDepletion();
    }
    executeSolarFlare() {
      const vulnerable = OBSERVATORIES.filter((o) => o.vulnerableToFlare).map((o) => o.id);
      const count = this.mysteriesSolved >= 6 ? 3 : 2;
      const candidates = vulnerable.filter((id) => this.observatories[id].status !== "blinded");
      const blindedIds = [];
      for (let i = 0; i < count && candidates.length > 0; i++) {
        const pickIdx = Math.floor(Math.random() * candidates.length);
        const id = candidates.splice(pickIdx, 1)[0];
        const obs = this.observatories[id];
        if (obs.status === "observing" && obs.activeAlertId) {
          const alert = this.alerts.find((a) => a.id === obs.activeAlertId);
          if (alert) {
            alert.assigned = false;
            alert.timeRemaining = Math.max(alert.timeRemaining, 20);
          }
        }
        obs.status = "blinded";
        obs.activeAlertId = null;
        obs.activeMysteryId = null;
        obs.progress = 0;
        obs.repairProgress = 0;
        blindedIds.push(id);
      }
      if (blindedIds.length > 0) {
        this.emit("solarFlare", blindedIds);
        this.emitFeedback("SOLAR FLARE! OPTICAL/IR BLINDED", "#f87171");
        this.showConcept("solar_flare");
      }
    }
    spawnRandomMystery() {
      const activeIds = new Set(Array.from(this.activeMysteries.values()).map((m) => m.templateId));
      const pool = MYSTERY_TEMPLATES.filter((t) => !activeIds.has(t.id));
      const choices = pool.length > 0 ? pool : MYSTERY_TEMPLATES;
      const template = choices[Math.floor(Math.random() * choices.length)];
      this.spawnMysteryFromTemplate(template, false);
    }
    spawnMysteryFromTemplate(template, isTutorial) {
      const instanceId = `myst_${this.mysterySeq++}`;
      const firstStep = template.steps[0];
      const mystery = {
        instanceId,
        templateId: template.id,
        name: template.name,
        totalSteps: template.steps.length,
        completedSteps: 0,
        linkedObservatories: [],
        rewardHours: template.rewardHours,
        rewardScore: template.rewardScore
      };
      this.activeMysteries.set(instanceId, mystery);
      const alert = {
        id: `alert_${this.alertSeq++}`,
        mysteryInstanceId: instanceId,
        mysteryTemplateId: template.id,
        mysteryName: template.name,
        stepIndex: 0,
        totalSteps: template.steps.length,
        targetObservatory: firstStep.observatory,
        alertTitle: firstStep.alertTitle,
        clueText: firstStep.clueText,
        hourCost: firstStep.hourCost,
        scanSeconds: firstStep.scanSeconds,
        timeRemaining: isTutorial ? 99 : 30,
        maxTime: isTutorial ? 99 : 30,
        isChainFollowUp: false,
        previousObservatory: null,
        assigned: false
      };
      this.alerts.push(alert);
      this.emit("alertSpawned", alert);
      if (firstStep.observatory === "lisa" && !this.seenConcepts.has("gravitational_waves") && !isTutorial) {
        this.showConcept("gravitational_waves");
      }
    }
    checkDepletion() {
      const anyObserving = Object.values(this.observatories).some((o) => o.status === "observing");
      const minAlertCost = this.alerts.reduce(
        (min, a) => !a.assigned ? Math.min(min, a.hourCost) : min,
        3
      );
      if (this.hours < Math.min(3, minAlertCost) && !anyObserving) {
        this.screen = "gameover";
        this.persistProfile();
        this.emit("gameOver", this.getSnapshot());
      }
    }
    emitFeedback(text, color, observatoryId) {
      this.emit("feedback", { text, color, observatoryId });
    }
  };

  // src/scenes/HubScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var HubScene = class extends import_phaser.default.Scene {
    engine;
    bgImage;
    hubGridGfx;
    beamGfx;
    coreContainer;
    coreTitleText;
    coreSubText;
    nodes = /* @__PURE__ */ new Map();
    beams = [];
    flareWaves = [];
    hubCenterX = 640;
    hubCenterY = 360;
    hubRadius = 210;
    elapsed = 0;
    boundResize;
    boundRouted;
    boundMysterySolved;
    boundSolarFlare;
    boundFeedback;
    boundSymposium;
    constructor() {
      super({ key: "HubScene" });
    }
    bindEngine(engine) {
      this.engine = engine;
    }
    preload() {
      this.load.image("starfield_hub", "assets/backgrounds/starfield_hub.png");
      for (const obs of OBSERVATORIES) {
        this.load.image(obs.spriteKey, `assets/sprites/${obs.spriteKey}.png`);
      }
    }
    create() {
      this.nodes.clear();
      this.beams = [];
      this.flareWaves = [];
      this.elapsed = 0;
      this.bgImage = this.add.image(0, 0, "starfield_hub").setOrigin(0.5, 0.5).setDepth(0);
      this.hubGridGfx = this.add.graphics().setDepth(2);
      this.beamGfx = this.add.graphics().setDepth(6);
      this.coreContainer = this.add.container(0, 0).setDepth(5);
      this.coreTitleText = this.add.text(0, -10, "CONSORTIUM HUB", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#e0f2fe",
        align: "center"
      }).setOrigin(0.5);
      this.coreSubText = this.add.text(0, 12, "6 OBSERVATORIES", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "12px",
        color: "#7dd3fc",
        align: "center"
      }).setOrigin(0.5);
      this.coreContainer.add([this.coreTitleText, this.coreSubText]);
      for (let i = 0; i < OBSERVATORIES.length; i++) {
        const cfg = OBSERVATORIES[i];
        const container = this.add.container(0, 0).setDepth(10);
        const ringGfx = this.add.graphics();
        const sprite = this.add.image(0, 0, cfg.spriteKey).setOrigin(0.5);
        const nameText = this.add.text(0, 56, cfg.name.toUpperCase(), {
          fontFamily: "Chakra Petch, sans-serif",
          fontSize: "14px",
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "rgba(7, 15, 34, 0.85)",
          padding: { x: 7, y: 2 }
        }).setOrigin(0.5);
        const subText = this.add.text(0, 75, cfg.signalShort, {
          fontFamily: "Chakra Petch, sans-serif",
          fontSize: "11px",
          color: cfg.colorHex,
          stroke: "#040915",
          strokeThickness: 3
        }).setOrigin(0.5);
        const statusBadge = this.add.text(0, -54, "", {
          fontFamily: "Chakra Petch, sans-serif",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#06101f",
          backgroundColor: "#fbbf24",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setVisible(false);
        const hitZone = this.add.zone(0, 0, 120, 120).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", () => {
          if (this.engine) {
            this.engine.routeSelectedTo(cfg.id);
          }
        });
        hitZone.on("pointerover", () => {
          this.tweens.add({
            targets: sprite,
            scaleX: (this.nodes.get(cfg.id)?.baseScale ?? 0.34) * 1.1,
            scaleY: (this.nodes.get(cfg.id)?.baseScale ?? 0.34) * 1.1,
            duration: 120,
            ease: "Sine.easeOut"
          });
        });
        hitZone.on("pointerout", () => {
          const node = this.nodes.get(cfg.id);
          if (!node) return;
          this.tweens.add({
            targets: sprite,
            scaleX: node.baseScale,
            scaleY: node.baseScale,
            duration: 140,
            ease: "Sine.easeOut"
          });
        });
        container.add([ringGfx, sprite, nameText, subText, statusBadge, hitZone]);
        this.nodes.set(cfg.id, {
          id: cfg.id,
          container,
          sprite,
          ringGfx,
          nameText,
          subText,
          statusBadge,
          hitZone,
          baseX: 0,
          baseY: 0,
          baseScale: 0.34,
          pulsePhase: i * 1.05
        });
      }
      this.layoutHub(this.scale.width, this.scale.height);
      this.boundResize = (size) => {
        this.layoutHub(size.width, size.height);
      };
      this.scale.on("resize", this.boundResize);
      this.bindEngineEvents();
      this.events.once("shutdown", () => {
        if (this.boundResize) this.scale.off("resize", this.boundResize);
        this.unbindEngineEvents();
      });
      this.game.events.emit("hub-ready");
    }
    bindEngineEvents() {
      if (!this.engine) return;
      this.boundRouted = (payload) => {
        const targetNode = this.nodes.get(payload.observatoryId);
        if (!targetNode) return;
        const color = OBSERVATORY_MAP[payload.observatoryId].colorInt;
        this.beams.push({
          fromX: this.hubCenterX,
          fromY: this.hubCenterY,
          toX: targetNode.baseX,
          toY: targetNode.baseY,
          color,
          life: 0.9,
          maxLife: 0.9,
          isChain: false
        });
        if (payload.previousObservatory) {
          const prevNode = this.nodes.get(payload.previousObservatory);
          if (prevNode) {
            this.beams.push({
              fromX: prevNode.baseX,
              fromY: prevNode.baseY,
              toX: targetNode.baseX,
              toY: targetNode.baseY,
              color: 3462041,
              life: 1.4,
              maxLife: 1.4,
              isChain: true
            });
          }
        }
        this.spawnBurst(targetNode.baseX, targetNode.baseY, color, 10);
      };
      this.boundMysterySolved = (payload) => {
        const ids = payload.linkedObservatories;
        for (let i = 0; i < ids.length - 1; i++) {
          const a = this.nodes.get(ids[i]);
          const b = this.nodes.get(ids[i + 1]);
          if (a && b) {
            this.beams.push({
              fromX: a.baseX,
              fromY: a.baseY,
              toX: b.baseX,
              toY: b.baseY,
              color: 16498468,
              life: 1.8,
              maxLife: 1.8,
              isChain: true
            });
          }
        }
        this.spawnBurst(this.hubCenterX, this.hubCenterY, 16498468, 18);
      };
      this.boundSolarFlare = (blindedIds) => {
        this.flareWaves.push({
          radius: 20,
          maxRadius: Math.max(this.scale.width, this.scale.height) * 0.85,
          alpha: 0.9
        });
        this.cameras.main.shake(220, 5e-3);
        for (const id of blindedIds) {
          const node = this.nodes.get(id);
          if (node) {
            this.spawnBurst(node.baseX, node.baseY, 16281969, 12);
          }
        }
      };
      this.boundSymposium = () => {
        this.spawnBurst(this.hubCenterX, this.hubCenterY, 16498468, 24);
        for (const node of this.nodes.values()) {
          this.spawnBurst(node.baseX, node.baseY, 3718648, 8);
        }
      };
      this.boundFeedback = (payload) => {
        const node = payload.observatoryId ? this.nodes.get(payload.observatoryId) : null;
        const x = node ? node.baseX : this.hubCenterX;
        const y = node ? node.baseY - 46 : this.hubCenterY - 40;
        this.spawnFloatingText(x, y, payload.text, payload.color);
      };
      this.engine.on("routed", this.boundRouted);
      this.engine.on("mysterySolved", this.boundMysterySolved);
      this.engine.on("solarFlare", this.boundSolarFlare);
      this.engine.on("symposiumStart", this.boundSymposium);
      this.engine.on("feedback", this.boundFeedback);
    }
    unbindEngineEvents() {
      if (!this.engine) return;
      if (this.boundRouted) this.engine.off("routed", this.boundRouted);
      if (this.boundMysterySolved) this.engine.off("mysterySolved", this.boundMysterySolved);
      if (this.boundSolarFlare) this.engine.off("solarFlare", this.boundSolarFlare);
      if (this.boundSymposium) this.engine.off("symposiumStart", this.boundSymposium);
      if (this.boundFeedback) this.engine.off("feedback", this.boundFeedback);
    }
    layoutHub(width, height) {
      if (!this.bgImage) return;
      const bgScale = Math.max(width / this.bgImage.width, height / this.bgImage.height);
      this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);
      const isPortrait = height > width && width < 700;
      const isShortLandscape = height < 440;
      if (isPortrait) {
        const topSafe = 110;
        const bottomSafe = height * 0.37;
        const availH = Math.max(210, height - topSafe - bottomSafe);
        this.hubCenterX = width * 0.5;
        this.hubCenterY = topSafe + availH * 0.46;
        this.hubRadius = Math.min(width * 0.32, availH * 0.33, 136);
      } else if (isShortLandscape) {
        const leftPanelW = 236;
        const availW = Math.max(260, width - leftPanelW - 24);
        this.hubCenterX = leftPanelW + availW * 0.52;
        this.hubCenterY = height * 0.45;
        this.hubRadius = Math.min(availW * 0.28, height * 0.25, 96);
      } else {
        const leftPanelW = width < 860 ? 248 : 296;
        const availW = Math.max(360, width - leftPanelW - 36);
        const topSafe = 82;
        const bottomSafe = 124;
        const availH = Math.max(280, height - topSafe - bottomSafe);
        this.hubCenterX = leftPanelW + availW * 0.5;
        this.hubCenterY = topSafe + availH * 0.48;
        this.hubRadius = Math.min(availW * 0.33, availH * 0.36, 188);
      }
      this.coreContainer.setPosition(this.hubCenterX, this.hubCenterY);
      const spriteSize = import_phaser.default.Math.Clamp(this.hubRadius * 0.44, 54, 96);
      const baseScale = spriteSize / 256;
      const labelOffset = spriteSize * 0.54 + 14;
      const compact = this.hubRadius < 155;
      for (const cfg of OBSERVATORIES) {
        const node = this.nodes.get(cfg.id);
        if (!node) continue;
        const rad = import_phaser.default.Math.DegToRad(cfg.hubAngleDeg);
        const nx = this.hubCenterX + Math.cos(rad) * this.hubRadius;
        const ny = this.hubCenterY + Math.sin(rad) * this.hubRadius;
        node.baseX = nx;
        node.baseY = ny;
        node.baseScale = baseScale;
        node.container.setPosition(nx, ny);
        node.sprite.setScale(baseScale);
        node.nameText.setPosition(0, labelOffset).setFontSize(compact ? "12px" : "14px");
        node.subText.setPosition(0, labelOffset + (compact ? 15 : 18)).setFontSize(compact ? "10px" : "11px");
        node.statusBadge.setPosition(0, -(spriteSize * 0.52 + 12));
        const hitDim = Math.max(88, spriteSize + 32);
        node.hitZone.setSize(hitDim, hitDim);
      }
    }
    spawnFloatingText(x, y, text, color) {
      const label = this.add.text(x, y, text, {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#040915",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(30);
      this.tweens.add({
        targets: label,
        y: y - 44,
        alpha: 0,
        duration: 1250,
        ease: "Cubic.easeOut",
        onComplete: () => label.destroy()
      });
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + Math.random() * 0.35;
        const dist = 26 + Math.random() * 44;
        const dot = this.add.circle(x, y, 2.5 + Math.random() * 2.5, color, 0.95).setDepth(25);
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.2,
          duration: 450 + Math.random() * 300,
          ease: "Quad.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.elapsed += dt;
      if (this.engine) {
        this.engine.sim(dt);
      }
      this.drawHubBackgroundRings();
      this.updateObservatoryVisuals();
      this.drawBeamsAndFlares(dt);
    }
    drawHubBackgroundRings() {
      const g = this.hubGridGfx;
      g.clear();
      const sympActive = this.engine?.symposiumActive ?? false;
      const ringColor = sympActive ? 16498468 : 3718648;
      const outerAlpha = sympActive ? 0.36 : 0.18;
      g.lineStyle(sympActive ? 2.5 : 1.5, ringColor, outerAlpha);
      g.strokeCircle(this.hubCenterX, this.hubCenterY, this.hubRadius);
      const coreRadius = Math.max(44, this.hubRadius * 0.32);
      g.lineStyle(1.5, ringColor, sympActive ? 0.55 : 0.3);
      g.strokeCircle(this.hubCenterX, this.hubCenterY, coreRadius);
      const pulse = 0.08 + 0.04 * Math.sin(this.elapsed * 2.4);
      g.fillStyle(sympActive ? 16498468 : 959977, sympActive ? pulse + 0.07 : pulse);
      g.fillCircle(this.hubCenterX, this.hubCenterY, coreRadius - 4);
      for (const node of this.nodes.values()) {
        const cfg = OBSERVATORY_MAP[node.id];
        const runtime = this.engine?.observatories[node.id];
        const isActive = runtime?.status === "observing";
        g.lineStyle(
          isActive ? 2.2 : 1,
          isActive ? cfg.colorInt : ringColor,
          isActive ? 0.55 : 0.11
        );
        g.lineBetween(this.hubCenterX, this.hubCenterY, node.baseX, node.baseY);
      }
      if (this.engine) {
        if (this.engine.symposiumActive) {
          this.coreTitleText.setText("SYMPOSIUM 2\xD7");
          this.coreTitleText.setColor("#fde047");
          this.coreSubText.setText(`${Math.ceil(this.engine.symposiumTimeLeft)}s BOOST`);
        } else if (this.engine.flareWarningTime > 0) {
          this.coreTitleText.setText("FLARE ALERT!");
          this.coreTitleText.setColor("#f87171");
          this.coreSubText.setText(`IMPACT ${Math.ceil(this.engine.flareWarningTime)}s`);
        } else {
          this.coreTitleText.setText("CONSORTIUM HUB");
          this.coreTitleText.setColor("#e0f2fe");
          const activeCount = this.engine.activeMysteries.size;
          this.coreSubText.setText(
            activeCount === 1 ? "1 MYSTERY LIVE" : `${activeCount} MYSTERIES LIVE`
          );
        }
      }
    }
    updateObservatoryVisuals() {
      if (!this.engine) return;
      const selectedAlert = this.engine.alerts.find(
        (a) => a.id === this.engine.selectedAlertId && !a.assigned
      );
      for (const node of this.nodes.values()) {
        const cfg = OBSERVATORY_MAP[node.id];
        const runtime = this.engine.observatories[node.id];
        const isTargetMatch = selectedAlert && selectedAlert.targetObservatory === node.id && runtime.status === "idle";
        const bobY = Math.sin(this.elapsed * 1.9 + node.pulsePhase) * 2.5;
        node.container.setPosition(node.baseX, node.baseY + bobY);
        const g = node.ringGfx;
        g.clear();
        const ringR = Math.max(36, node.baseScale * 256 * 0.56 + 6);
        g.fillStyle(397348, 0.72);
        g.fillCircle(0, 0, ringR);
        if (runtime.status === "blinded") {
          const flash = 0.55 + 0.45 * Math.sin(this.elapsed * 9);
          g.lineStyle(3, 16281969, flash);
          g.strokeCircle(0, 0, ringR + 2);
          node.sprite.setTint(16742229);
          node.statusBadge.setText("BLINDED \xB7 TAP TO REPAIR").setStyle({ backgroundColor: "#ef4444", color: "#ffffff" }).setVisible(true);
        } else if (runtime.status === "repairing") {
          g.lineStyle(2.5, 16486972, 0.4);
          g.strokeCircle(0, 0, ringR);
          g.lineStyle(4, 16486972, 0.95);
          g.beginPath();
          g.arc(
            0,
            0,
            ringR + 2,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * Math.min(1, runtime.repairProgress),
            false
          );
          g.strokePath();
          node.sprite.setTint(16628340);
          node.statusBadge.setText(`REPAIR ${Math.round(runtime.repairProgress * 100)}%`).setStyle({ backgroundColor: "#f59e0b", color: "#06101f" }).setVisible(true);
        } else if (runtime.status === "observing") {
          g.lineStyle(2, cfg.colorInt, 0.35);
          g.strokeCircle(0, 0, ringR);
          g.lineStyle(4.5, cfg.colorInt, 1);
          g.beginPath();
          g.arc(
            0,
            0,
            ringR + 2,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * Math.min(1, runtime.progress),
            false
          );
          g.strokePath();
          node.sprite.clearTint();
          node.statusBadge.setText(`SCANNING ${Math.round(runtime.progress * 100)}%`).setStyle({ backgroundColor: cfg.colorHex, color: "#06101f" }).setVisible(true);
        } else {
          node.sprite.clearTint();
          if (isTargetMatch) {
            const pulseR = ringR + 4 + Math.sin(this.elapsed * 6.5) * 4;
            g.lineStyle(3.5, 16498468, 0.92);
            g.strokeCircle(0, 0, pulseR);
            g.lineStyle(2, cfg.colorInt, 0.9);
            g.strokeCircle(0, 0, ringR);
            node.statusBadge.setText("MATCH \xB7 ROUTE HERE").setStyle({ backgroundColor: "#fbbf24", color: "#06101f" }).setVisible(true);
          } else {
            g.lineStyle(2, cfg.colorInt, 0.45);
            g.strokeCircle(0, 0, ringR);
            node.statusBadge.setVisible(false);
          }
        }
      }
    }
    drawBeamsAndFlares(dt) {
      const g = this.beamGfx;
      g.clear();
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.life -= dt;
        if (b.life <= 0) {
          this.beams.splice(i, 1);
          continue;
        }
        const alpha = Math.min(1, b.life / b.maxLife);
        g.lineStyle(b.isChain ? 5 : 3.5, b.color, alpha * 0.85);
        g.lineBetween(b.fromX, b.fromY, b.toX, b.toY);
        const t = 1 - b.life / b.maxLife;
        const px = import_phaser.default.Math.Linear(b.fromX, b.toX, t);
        const py = import_phaser.default.Math.Linear(b.fromY, b.toY, t);
        g.fillStyle(16777215, alpha);
        g.fillCircle(px, py, b.isChain ? 5.5 : 4);
      }
      for (let i = this.flareWaves.length - 1; i >= 0; i--) {
        const w = this.flareWaves[i];
        w.radius += dt * 760;
        w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
        if (w.alpha <= 0) {
          this.flareWaves.splice(i, 1);
          continue;
        }
        g.lineStyle(8, 16347926, w.alpha * 0.75);
        g.strokeCircle(this.hubCenterX, this.hubCenterY, w.radius);
        g.lineStyle(3, 16707722, w.alpha * 0.9);
        g.strokeCircle(this.hubCenterX, this.hubCenterY, Math.max(10, w.radius - 10));
      }
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    engine;
    sound;
    isCoarsePointer = false;
    // DOM elements
    topHud = document.getElementById("top-hud");
    middleHud = document.getElementById("middle-hud");
    titleModal = document.getElementById("title-modal");
    btnStart = document.getElementById("btn-start");
    titleBest = document.getElementById("title-best");
    hudHours = document.getElementById("hud-hours");
    hudHoursFill = document.getElementById("hud-hours-fill");
    hudRank = document.getElementById("hud-rank");
    hudScore = document.getElementById("hud-score");
    hudSolved = document.getElementById("hud-solved");
    sympDots = [
      document.getElementById("symp-dot-0"),
      document.getElementById("symp-dot-1"),
      document.getElementById("symp-dot-2")
    ];
    sympBadge = document.getElementById("symp-badge");
    btnGuide = document.getElementById("btn-guide");
    btnMute = document.getElementById("btn-mute");
    alertCount = document.getElementById("alert-count");
    alertList = document.getElementById("alert-list");
    flareBanner = document.getElementById("flare-banner");
    maintPanel = document.getElementById("maint-panel");
    maintList = document.getElementById("maint-list");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutStepLabel = document.getElementById("tut-step-label");
    tutStepText = document.getElementById("tut-step-text");
    btnSkipTut = document.getElementById("btn-skip-tut");
    conceptModal = document.getElementById("concept-modal");
    conceptEyebrow = document.getElementById("concept-eyebrow");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptRealworld = document.getElementById("concept-realworld");
    btnConceptOk = document.getElementById("btn-concept-ok");
    guideModal = document.getElementById("guide-modal");
    guideGrid = document.getElementById("guide-grid");
    btnGuideClose = document.getElementById("btn-guide-close");
    gameoverModal = document.getElementById("gameover-modal");
    goSummary = document.getElementById("go-summary");
    goScore = document.getElementById("go-score");
    goSolved = document.getElementById("go-solved");
    goChains = document.getElementById("go-chains");
    goRank = document.getElementById("go-rank");
    btnRestart = document.getElementById("btn-restart");
    lastAlertSignature = "";
    lastMaintSignature = "";
    constructor(engine, sound) {
      this.engine = engine;
      this.sound = sound;
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.populateFieldGuide();
      this.bindControls();
      this.bindEngineEvents();
      this.syncMuteLabel();
    }
    populateFieldGuide() {
      this.guideGrid.innerHTML = "";
      for (const obs of OBSERVATORIES) {
        const card = document.createElement("div");
        card.className = "guide-item";
        card.style.borderColor = `${obs.colorHex}55`;
        card.innerHTML = `
        <div class="guide-item-head">
          <span class="guide-item-name" style="color:${obs.colorHex}">${obs.name}</span>
          <span class="wave-tag" style="background:${obs.colorHex}">${obs.wavelengthLabel}</span>
        </div>
        <p>${obs.plainDescription}</p>
      `;
        this.guideGrid.appendChild(card);
      }
    }
    bindControls() {
      const launchShift = () => {
        this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.engine.startShift(false);
      };
      this.btnStart.addEventListener("click", launchShift);
      this.btnRestart.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.gameoverModal.classList.add("hidden");
        this.engine.startShift(true);
      });
      this.btnSkipTut.addEventListener("click", () => {
        this.sound.playClick();
        this.engine.skipTutorial();
      });
      this.btnConceptOk.addEventListener("click", () => {
        this.sound.playClick();
        this.engine.dismissConcept();
      });
      this.btnGuide.addEventListener("click", () => {
        this.sound.playClick();
        this.engine.pause();
        this.guideModal.classList.remove("hidden");
      });
      this.btnGuideClose.addEventListener("click", () => {
        this.sound.playClick();
        this.guideModal.classList.add("hidden");
        this.engine.resume();
      });
      this.btnMute.addEventListener("click", () => {
        this.sound.toggleMute();
        this.syncMuteLabel();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (this.engine.screen === "title" && !this.titleModal.classList.contains("hidden")) {
            e.preventDefault();
            launchShift();
          } else if (this.engine.activeConcept) {
            e.preventDefault();
            this.sound.playClick();
            this.engine.dismissConcept();
          }
        } else if (e.key === "Escape" && !this.guideModal.classList.contains("hidden")) {
          this.guideModal.classList.add("hidden");
          this.engine.resume();
        }
      });
    }
    bindEngineEvents() {
      this.engine.on("state", (snap) => this.render(snap));
      this.engine.on("alertSpawned", () => this.sound.playAlert());
      this.engine.on("routed", () => this.sound.playRoute());
      this.engine.on("chainStep", () => this.sound.playChain());
      this.engine.on("mysterySolved", () => this.sound.playMystery());
      this.engine.on("flareWarning", () => this.sound.playFlare());
      this.engine.on("solarFlare", () => this.sound.playFlare());
      this.engine.on("repairStarted", () => this.sound.playClick());
      this.engine.on("repairComplete", () => this.sound.playRepair());
      this.engine.on("symposiumStart", () => this.sound.playSymposium());
      this.engine.on("errorSfx", () => this.sound.playError());
      this.engine.on("concept", (card) => {
        if (!card) {
          this.conceptModal.classList.add("hidden");
          return;
        }
        this.conceptEyebrow.textContent = card.eyebrow;
        this.conceptTitle.textContent = card.title;
        this.conceptBody.textContent = card.body;
        this.conceptRealworld.textContent = card.realWorld;
        this.conceptModal.classList.remove("hidden");
      });
      this.engine.on("gameOver", (snap) => {
        this.goScore.textContent = String(snap.score);
        this.goSolved.textContent = String(snap.mysteriesSolved);
        this.goChains.textContent = String(snap.chainsCompleted);
        this.goRank.textContent = snap.rank;
        this.goSummary.textContent = snap.mysteriesSolved > 0 ? `Great coordination! Your fleet cracked ${snap.mysteriesSolved} cosmic ${snap.mysteriesSolved === 1 ? "mystery" : "mysteries"} across multiple wavelengths.` : "Your observation-hour budget ran out. Link multi-messenger alerts in chains to earn hours back!";
        this.gameoverModal.classList.remove("hidden");
      });
    }
    syncMuteLabel() {
      this.btnMute.textContent = this.sound.isMuted() ? "SFX Off" : "SFX On";
    }
    render(snap) {
      const isPlaying = snap.screen === "playing";
      this.titleModal.classList.toggle("hidden", snap.screen !== "title");
      this.topHud.classList.toggle("hidden", !isPlaying);
      this.middleHud.classList.toggle("hidden", !isPlaying);
      if (snap.screen === "title") {
        this.titleBest.textContent = snap.highScore > 0 ? `Best Shift: ${snap.highScore} pts \xB7 Interactive Tutorial Included` : "Interactive Tutorial Included \xB7 K\u201312 Space Science Strategy";
        return;
      }
      this.hudHours.textContent = `${snap.hours.toFixed(1)} / ${snap.maxHours}h`;
      const pct = Math.max(0, Math.min(100, snap.hours / snap.maxHours * 100));
      this.hudHoursFill.style.width = `${pct}%`;
      this.hudHoursFill.classList.toggle("warn", pct <= 40 && pct > 20);
      this.hudHoursFill.classList.toggle("crit", pct <= 20);
      this.hudRank.textContent = snap.rank;
      this.hudScore.textContent = String(snap.score);
      this.hudSolved.textContent = String(snap.mysteriesSolved);
      for (let i = 0; i < 3; i++) {
        this.sympDots[i].classList.toggle("filled", i < snap.symposiumProgress || snap.symposiumActive);
      }
      if (snap.symposiumActive) {
        this.sympBadge.classList.remove("hidden");
        this.sympBadge.textContent = `2\xD7 SPEED ${snap.symposiumTimeLeft}s`;
      } else {
        this.sympBadge.classList.add("hidden");
      }
      if (snap.flareWarningTime > 0) {
        this.flareBanner.classList.remove("hidden");
        this.flareBanner.textContent = `SOLAR FLARE IN ${snap.flareWarningTime}s! Optical & IR at risk (Chandra & LISA immune)`;
      } else {
        this.flareBanner.classList.add("hidden");
      }
      const verb = this.isCoarsePointer ? "Tap" : "Click";
      if (snap.tutorial.active && isPlaying) {
        this.tutorialBanner.classList.remove("hidden");
        if (snap.tutorial.step === 1) {
          this.tutStepLabel.textContent = "Interactive Tutorial \xB7 Step 1 of 3";
          this.tutStepText.textContent = `${verb} the incoming "Supernova Shockwave" alert in the Cosmic Alerts panel to inspect its wavelength.`;
        } else if (snap.tutorial.step === 2) {
          this.tutStepLabel.textContent = "Interactive Tutorial \xB7 Step 2 of 3";
          this.tutStepText.textContent = `Now ${verb.toLowerCase()} the glowing VERA RUBIN observatory on the star-hub to route this wide-field sky alert (-3h).`;
        } else {
          this.tutStepLabel.textContent = "Interactive Tutorial \xB7 Step 3 of 3";
          this.tutStepText.textContent = `Awesome! When Vera Rubin finishes, ${verb.toLowerCase()} the linked follow-up alert and route it to HUBBLE to complete a Multi-Messenger Chain (+11h)!`;
        }
      } else {
        this.tutorialBanner.classList.add("hidden");
      }
      this.renderAlertFeed(snap);
      this.renderMaintenanceQueue(snap);
    }
    renderAlertFeed(snap) {
      const openAlerts = this.engine.alerts.filter((a) => !a.assigned);
      this.alertCount.textContent = `${openAlerts.length} Active`;
      const sig = openAlerts.map(
        (a) => `${a.id}:${a.id === snap.selectedAlertId ? 1 : 0}:${Math.floor(a.timeRemaining)}`
      ).join("|") || "empty";
      if (sig === this.lastAlertSignature) return;
      this.lastAlertSignature = sig;
      if (openAlerts.length === 0) {
        this.alertList.innerHTML = '<div class="empty-feed">Observatories scanning\u2026 new cosmic alerts incoming.</div>';
        return;
      }
      const frag = document.createDocumentFragment();
      for (const alert of openAlerts) {
        const obs = OBSERVATORY_MAP[alert.targetObservatory];
        const selected = alert.id === snap.selectedAlertId;
        const timerPct = Math.max(0, Math.min(100, alert.timeRemaining / alert.maxTime * 100));
        const urgent = alert.timeRemaining <= 8 && !snap.tutorial.active;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `alert-card${selected ? " selected" : ""}${alert.isChainFollowUp ? " chain-link" : ""}`;
        btn.dataset.alertId = alert.id;
        btn.innerHTML = `
        <div class="alert-top">
          <span class="wave-tag" style="background:${obs.colorHex}">${obs.shortName} \xB7 ${obs.signalShort}</span>
          <span class="cost-tag">-${alert.hourCost}h</span>
        </div>
        <div class="alert-mystery">${alert.mysteryName}</div>
        <div class="alert-desc">${alert.alertTitle}</div>
        <div class="alert-footer">
          <span class="${alert.isChainFollowUp ? "chain-badge" : ""}">
            ${alert.isChainFollowUp ? "CHAIN LINK" : "NEW ALERT"} \xB7 Step ${alert.stepIndex + 1}/${alert.totalSteps}
          </span>
          <span>${snap.tutorial.active && snap.tutorial.step < 3 ? "TUTORIAL" : `${Math.ceil(alert.timeRemaining)}s`}</span>
        </div>
        <div class="alert-timer-track">
          <div class="alert-timer-fill${urgent ? " urgent" : ""}" style="width:${timerPct}%"></div>
        </div>
      `;
        btn.addEventListener("click", () => {
          this.sound.playClick();
          this.engine.selectAlert(alert.id);
        });
        frag.appendChild(btn);
      }
      this.alertList.innerHTML = "";
      this.alertList.appendChild(frag);
    }
    renderMaintenanceQueue(snap) {
      const affected = OBSERVATORIES.map((cfg) => ({
        cfg,
        rt: this.engine.observatories[cfg.id]
      })).filter(({ rt }) => rt.status === "blinded" || rt.status === "repairing");
      if (affected.length === 0) {
        this.maintPanel.classList.add("hidden");
        this.lastMaintSignature = "";
        return;
      }
      this.maintPanel.classList.remove("hidden");
      const sig = affected.map(
        ({ cfg, rt }) => `${cfg.id}:${rt.status}:${Math.floor(rt.repairProgress * 20)}:${snap.hours >= 4 ? 1 : 0}`
      ).join("|");
      if (sig === this.lastMaintSignature) return;
      this.lastMaintSignature = sig;
      const frag = document.createDocumentFragment();
      for (const { cfg, rt } of affected) {
        const row = document.createElement("div");
        row.className = "maint-row";
        if (rt.status === "blinded") {
          row.innerHTML = `
          <div>
            <div class="maint-name">${cfg.name}</div>
            <div class="maint-status">Blinded by Solar Flare</div>
          </div>
        `;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "repair-btn";
          btn.textContent = "REPAIR (-4h)";
          btn.disabled = snap.hours < 4;
          btn.addEventListener("click", () => {
            this.engine.repairObservatory(cfg.id);
          });
          row.appendChild(btn);
        } else {
          const pct = Math.round(rt.repairProgress * 100);
          row.innerHTML = `
          <div style="width:100%;">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
              <span class="maint-name">${cfg.name}</span>
              <span class="maint-status">Restoring ${pct}%</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill warn" style="width:${pct}%"></div>
            </div>
          </div>
        `;
        }
        frag.appendChild(row);
      }
      this.maintList.innerHTML = "";
      this.maintList.appendChild(frag);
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
    const sound = new SoundController();
    void sound.init();
    const engine = new GameEngine();
    void engine.initPersistence();
    const hud = new HudController(engine, sound);
    hud.render(engine.getSnapshot());
    const hubScene = new HubScene();
    hubScene.bindEngine(engine);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#060b18",
      width: window.innerWidth,
      height: window.innerHeight,
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [hubScene]
    });
    const handle = {
      get state() {
        return engine.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          engine.sim(dt);
        }
        hud.render(engine.getSnapshot());
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      startShift(skipTutorial = false) {
        engine.startShift(skipTutorial);
      },
      selectAlert(alertId) {
        engine.selectAlert(alertId);
      },
      routeSelectedTo(obsId) {
        return engine.routeSelectedTo(obsId);
      },
      repairObservatory(obsId) {
        return engine.repairObservatory(obsId);
      },
      dismissConcept() {
        engine.dismissConcept();
      },
      triggerTestFlare() {
        engine.triggerTestFlare();
      }
    };
    window.game = handle;
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          engine.pause();
        });
        canvas.addEventListener("webglcontextrestored", () => {
          engine.resume();
        });
      }
    });
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLURscE1aVi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvc2NpZW5jZURhdGEudHMiLCAiLi4vc3JjL2dhbWVFbmdpbmUudHMiLCAiLi4vc3JjL3NjZW5lcy9IdWJTY2VuZS50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBHYW1lRW5naW5lIH0gZnJvbSAnLi9nYW1lRW5naW5lJztcbmltcG9ydCB7IEh1YlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvSHViU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lSGFuZGxlLCBPYnNlcnZhdG9yeUlkIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBDaGFrcmEgUGV0Y2ggQGZvbnQtZmFjZSBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyBsYWJlbHNcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIENvbnRpbnVlIHdpdGggZmFsbGJhY2sgZm9udCBpZiBmb250IEFQSSByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHZvaWQgc291bmQuaW5pdCgpO1xuXG4gIGNvbnN0IGVuZ2luZSA9IG5ldyBHYW1lRW5naW5lKCk7XG4gIHZvaWQgZW5naW5lLmluaXRQZXJzaXN0ZW5jZSgpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKGVuZ2luZSwgc291bmQpO1xuICBodWQucmVuZGVyKGVuZ2luZS5nZXRTbmFwc2hvdCgpKTtcblxuICBjb25zdCBodWJTY2VuZSA9IG5ldyBIdWJTY2VuZSgpO1xuICBodWJTY2VuZS5iaW5kRW5naW5lKGVuZ2luZSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNjBiMTgnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICAgIH0sXG4gICAgc2NlbmU6IFtodWJTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBlbmdpbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBlbmdpbmUuc2ltKGR0KTtcbiAgICAgIH1cbiAgICAgIGh1ZC5yZW5kZXIoZW5naW5lLmdldFNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBlbmdpbmUucGF1c2UoKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGVuZ2luZS5yZXN1bWUoKTtcbiAgICB9LFxuICAgIHN0YXJ0U2hpZnQoc2tpcFR1dG9yaWFsID0gZmFsc2UpIHtcbiAgICAgIGVuZ2luZS5zdGFydFNoaWZ0KHNraXBUdXRvcmlhbCk7XG4gICAgfSxcbiAgICBzZWxlY3RBbGVydChhbGVydElkOiBzdHJpbmcgfCBudWxsKSB7XG4gICAgICBlbmdpbmUuc2VsZWN0QWxlcnQoYWxlcnRJZCk7XG4gICAgfSxcbiAgICByb3V0ZVNlbGVjdGVkVG8ob2JzSWQ6IE9ic2VydmF0b3J5SWQpIHtcbiAgICAgIHJldHVybiBlbmdpbmUucm91dGVTZWxlY3RlZFRvKG9ic0lkKTtcbiAgICB9LFxuICAgIHJlcGFpck9ic2VydmF0b3J5KG9ic0lkOiBPYnNlcnZhdG9yeUlkKSB7XG4gICAgICByZXR1cm4gZW5naW5lLnJlcGFpck9ic2VydmF0b3J5KG9ic0lkKTtcbiAgICB9LFxuICAgIGRpc21pc3NDb25jZXB0KCkge1xuICAgICAgZW5naW5lLmRpc21pc3NDb25jZXB0KCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyVGVzdEZsYXJlKCkge1xuICAgICAgZW5naW5lLnRyaWdnZXJUZXN0RmxhcmUoKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZW5naW5lLnBhdXNlKCk7XG4gICAgICB9KTtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgICAgZW5naW5lLnJlc3VtZSgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFNGWF9UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbWlzc2lvbl9odWIubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIGFsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGVydC53YXYnLFxuICByb3V0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfcm91dGUud2F2JyxcbiAgY2hhaW46ICdhc3NldHMvYXVkaW8vc2Z4X2NoYWluLndhdicsXG4gIG15c3Rlcnk6ICdhc3NldHMvYXVkaW8vc2Z4X215c3Rlcnkud2F2JyxcbiAgZmxhcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZsYXJlLndhdicsXG4gIHJlcGFpcjogJ2Fzc2V0cy9hdWRpby9zZnhfcmVwYWlyLndhdicsXG4gIHN5bXBvc2l1bTogJ2Fzc2V0cy9hdWRpby9zZnhfc3ltcG9zaXVtLndhdicsXG4gIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29zbWljX2ZsZWV0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoU0ZYX1RSQUNLUyk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IG5leHRNdXRlZCA9ICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKG5leHRNdXRlZCk7XG4gICAgcmV0dXJuIG5leHRNdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheUFsZXJ0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYWxlcnQnLCB7IHZvbHVtZTogMC40OCwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcGxheVJvdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncm91dGUnLCB7IHZvbHVtZTogMC41OCwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheUNoYWluKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2hhaW4nLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxuXG4gIHBsYXlNeXN0ZXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbXlzdGVyeScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICB9XG5cbiAgcGxheUZsYXJlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmxhcmUnLCB7IHZvbHVtZTogMC43IH0pO1xuICB9XG5cbiAgcGxheVJlcGFpcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JlcGFpcicsIHsgdm9sdW1lOiAwLjYgfSk7XG4gIH1cblxuICBwbGF5U3ltcG9zaXVtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3ltcG9zaXVtJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwbGF5RXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdlcnJvcicsIHsgdm9sdW1lOiAwLjUyIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUge1xuICBNeXN0ZXJ5VGVtcGxhdGUsXG4gIE9ic2VydmF0b3J5Q29uZmlnLFxuICBPYnNlcnZhdG9yeUlkLFxuICBTY2llbmNlQ29uY2VwdENhcmQsXG4gIFNjaWVuY2VDb25jZXB0SWQsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE9CU0VSVkFUT1JJRVM6IE9ic2VydmF0b3J5Q29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ3J1YmluJyxcbiAgICBuYW1lOiAnVmVyYSBSdWJpbicsXG4gICAgc2hvcnROYW1lOiAnUlVCSU4nLFxuICAgIHdhdmVsZW5ndGhMYWJlbDogJ1dpZGUtRmllbGQgT3B0aWNhbCcsXG4gICAgc2lnbmFsU2hvcnQ6ICdTa3kgU3VydmV5JyxcbiAgICBjb2xvckhleDogJyMzOGJkZjgnLFxuICAgIGNvbG9ySW50OiAweDM4YmRmOCxcbiAgICBzcHJpdGVLZXk6ICdvYnNfcnViaW4nLFxuICAgIHZ1bG5lcmFibGVUb0ZsYXJlOiB0cnVlLFxuICAgIHBsYWluRGVzY3JpcHRpb246XG4gICAgICAnQSBnaWFudCB3aWRlLWFuZ2xlIGdyb3VuZCB0ZWxlc2NvcGUgaW4gQ2hpbGUgdGhhdCBwaG90b2dyYXBocyB0aGUgZW50aXJlIHZpc2libGUgc291dGhlcm4gc2t5IGV2ZXJ5IGZldyBuaWdodHMsIHNwb3R0aW5nIG1pbGxpb25zIG9mIHN1ZGRlbiBjaGFuZ2VzLicsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdWZXJhIEMuIFJ1YmluIE9ic2VydmF0b3J5IHRyaWdnZXJzIHVwIHRvIDEwIG1pbGxpb24gbmlnaHRseSBjb3NtaWMgYWxlcnRzIHNvIG90aGVyIHRlbGVzY29wZXMga25vdyB3aGVyZSB0byBsb29rLicsXG4gICAgaHViQW5nbGVEZWc6IC05MCxcbiAgfSxcbiAge1xuICAgIGlkOiAnaHViYmxlJyxcbiAgICBuYW1lOiAnSHViYmxlJyxcbiAgICBzaG9ydE5hbWU6ICdIVUJCTEUnLFxuICAgIHdhdmVsZW5ndGhMYWJlbDogJ09wdGljYWwgJiBVVicsXG4gICAgc2lnbmFsU2hvcnQ6ICdTaGFycCBPcHRpY2FsL1VWJyxcbiAgICBjb2xvckhleDogJyM4MThjZjgnLFxuICAgIGNvbG9ySW50OiAweDgxOGNmOCxcbiAgICBzcHJpdGVLZXk6ICdvYnNfaHViYmxlJyxcbiAgICB2dWxuZXJhYmxlVG9GbGFyZTogdHJ1ZSxcbiAgICBwbGFpbkRlc2NyaXB0aW9uOlxuICAgICAgJ09yYml0cyBhYm92ZSBFYXJ0aFx1MjAxOXMgYmx1cnJ5IGF0bW9zcGhlcmUgdG8gY2FwdHVyZSByYXpvci1zaGFycCB2aXNpYmxlIGFuZCB1bHRyYXZpb2xldCBzbmFwc2hvdHMgb2YgbmVidWxhZSwgZ2FsYXhpZXMsIGFuZCBzdGFyIGV4cGxvc2lvbnMuJyxcbiAgICByZWFsV29ybGRGYWN0OlxuICAgICAgJ0h1YmJsZSBoYXMgb3JiaXRlZCBFYXJ0aCBmb3Igb3ZlciAzMCB5ZWFycywgdGFraW5nIG1vcmUgdGhhbiAxLjYgbWlsbGlvbiBvYnNlcnZhdGlvbnMuJyxcbiAgICBodWJBbmdsZURlZzogLTMwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdqd3N0JyxcbiAgICBuYW1lOiAnSldTVCcsXG4gICAgc2hvcnROYW1lOiAnSldTVCcsXG4gICAgd2F2ZWxlbmd0aExhYmVsOiAnRGVlcCBJbmZyYXJlZCcsXG4gICAgc2lnbmFsU2hvcnQ6ICdJbmZyYXJlZCBTcGVjdHJhJyxcbiAgICBjb2xvckhleDogJyNmYmJmMjQnLFxuICAgIGNvbG9ySW50OiAweGZiYmYyNCxcbiAgICBzcHJpdGVLZXk6ICdvYnNfandzdCcsXG4gICAgdnVsbmVyYWJsZVRvRmxhcmU6IHRydWUsXG4gICAgcGxhaW5EZXNjcmlwdGlvbjpcbiAgICAgICdVc2VzIGEgZ2lhbnQgZ29sZGVuIG1pcnJvciBhbmQgc3Vuc2hpZWxkIHRvIHNlbnNlIGZhaW50IGhlYXQgKGluZnJhcmVkIGxpZ2h0KSwgcGVlcmluZyBzdHJhaWdodCB0aHJvdWdoIGNvc21pYyBkdXN0IHRvIHN0dWR5IGJhYnkgZ2FsYXhpZXMgYW5kIGV4b3BsYW5ldHMuJyxcbiAgICByZWFsV29ybGRGYWN0OlxuICAgICAgJ1RoZSBKYW1lcyBXZWJiIFNwYWNlIFRlbGVzY29wZSBzaXRzIDEuNSBtaWxsaW9uIGttIGZyb20gRWFydGggc28gaXRzIHN1bnNoaWVsZCBrZWVwcyBpdHMgc2Vuc29ycyBzdXBlciBjb2xkLicsXG4gICAgaHViQW5nbGVEZWc6IDMwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjaGFuZHJhJyxcbiAgICBuYW1lOiAnQ2hhbmRyYScsXG4gICAgc2hvcnROYW1lOiAnQ0hBTkRSQScsXG4gICAgd2F2ZWxlbmd0aExhYmVsOiAnSGlnaC1FbmVyZ3kgWC1SYXknLFxuICAgIHNpZ25hbFNob3J0OiAnWC1SYXkgR2FzJyxcbiAgICBjb2xvckhleDogJyNjMDg0ZmMnLFxuICAgIGNvbG9ySW50OiAweGMwODRmYyxcbiAgICBzcHJpdGVLZXk6ICdvYnNfY2hhbmRyYScsXG4gICAgdnVsbmVyYWJsZVRvRmxhcmU6IGZhbHNlLFxuICAgIHBsYWluRGVzY3JpcHRpb246XG4gICAgICAnRGV0ZWN0cyBpbnZpc2libGUgaGlnaC1lbmVyZ3kgWC1yYXlzIGZyb20gc3VwZXJoZWF0ZWQgZ2FzIHN3aXJsaW5nIGFyb3VuZCBibGFjayBob2xlcywgbmV1dHJvbiBzdGFycywgYW5kIGV4cGxvZGluZyBzdGFycy4gSW1tdW5lIHRvIG9wdGljYWwgc29sYXIgYmxpbmRpbmchJyxcbiAgICByZWFsV29ybGRGYWN0OlxuICAgICAgJ0NoYW5kcmFcdTIwMTlzIGJhcnJlbC1zaGFwZWQgbWlycm9ycyBnZW50bHkgc2tpbSBYLXJheXMgbGlrZSBza2lwcGluZyBzdG9uZXMgYWNyb3NzIGEgcG9uZC4nLFxuICAgIGh1YkFuZ2xlRGVnOiA5MCxcbiAgfSxcbiAge1xuICAgIGlkOiAncm9tYW4nLFxuICAgIG5hbWU6ICdSb21hbicsXG4gICAgc2hvcnROYW1lOiAnUk9NQU4nLFxuICAgIHdhdmVsZW5ndGhMYWJlbDogJ1dpZGUtRmllbGQgSW5mcmFyZWQnLFxuICAgIHNpZ25hbFNob3J0OiAnRGFyayBFbmVyZ3kgR3JpZCcsXG4gICAgY29sb3JIZXg6ICcjZmI5MjNjJyxcbiAgICBjb2xvckludDogMHhmYjkyM2MsXG4gICAgc3ByaXRlS2V5OiAnb2JzX3JvbWFuJyxcbiAgICB2dWxuZXJhYmxlVG9GbGFyZTogdHJ1ZSxcbiAgICBwbGFpbkRlc2NyaXB0aW9uOlxuICAgICAgJ0hhcyBIdWJibGVcdTIwMTlzIHNoYXJwbmVzcyB3aXRoIGEgdmlldyAxMDBcdTAwRDcgd2lkZXIgaW4gaW5mcmFyZWQsIG1hcHBpbmcgYmlsbGlvbnMgb2YgZ2FsYXhpZXMgYW5kIGdyYXZpdGF0aW9uYWwgbGVuc2VzIHRvIGludmVzdGlnYXRlIG15c3RlcmlvdXMgZGFyayBlbmVyZ3kuJyxcbiAgICByZWFsV29ybGRGYWN0OlxuICAgICAgJ1RoZSBOYW5jeSBHcmFjZSBSb21hbiBTcGFjZSBUZWxlc2NvcGUgd2lsbCBzdXJ2ZXkgaHVnZSBzd2F0aHMgb2Ygc2t5IHRvIG1lYXN1cmUgaG93IGZhc3QgdGhlIHVuaXZlcnNlIGlzIGV4cGFuZGluZy4nLFxuICAgIGh1YkFuZ2xlRGVnOiAxNTAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xpc2EnLFxuICAgIG5hbWU6ICdMSVNBJyxcbiAgICBzaG9ydE5hbWU6ICdMSVNBJyxcbiAgICB3YXZlbGVuZ3RoTGFiZWw6ICdHcmF2aXRhdGlvbmFsIFdhdmVzJyxcbiAgICBzaWduYWxTaG9ydDogJ0dyYXZpdHkgUmlwcGxlcycsXG4gICAgY29sb3JIZXg6ICcjMzRkMzk5JyxcbiAgICBjb2xvckludDogMHgzNGQzOTksXG4gICAgc3ByaXRlS2V5OiAnb2JzX2xpc2EnLFxuICAgIHZ1bG5lcmFibGVUb0ZsYXJlOiBmYWxzZSxcbiAgICBwbGFpbkRlc2NyaXB0aW9uOlxuICAgICAgJ1RocmVlIHNwYWNlY3JhZnQgZmx5aW5nIGluIGEgbWlsbGlvbi1raWxvbWV0ZXIgbGFzZXIgdHJpYW5nbGUgdGhhdCBsaXN0ZW5zIHRvIHJpcHBsZXMgaW4gc3BhY2UgaXRzZWxmIGZyb20gY29sbGlkaW5nIHN1cGVybWFzc2l2ZSBibGFjayBob2xlcy4gSW1tdW5lIHRvIHNvbGFyIGZsYXJlcyEnLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnTElTQSAoTGFzZXIgSW50ZXJmZXJvbWV0ZXIgU3BhY2UgQW50ZW5uYSkgZGV0ZWN0cyBzcGFjZXRpbWUgcmlwcGxlcyBldmVuIHdoZW4gY29sbGlkaW5nIGJsYWNrIGhvbGVzIGVtaXQgemVybyBsaWdodC4nLFxuICAgIGh1YkFuZ2xlRGVnOiAtMTUwLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IE9CU0VSVkFUT1JZX01BUDogUmVjb3JkPE9ic2VydmF0b3J5SWQsIE9ic2VydmF0b3J5Q29uZmlnPiA9XG4gIE9CU0VSVkFUT1JJRVMucmVkdWNlKChhY2MsIG9icykgPT4ge1xuICAgIGFjY1tvYnMuaWRdID0gb2JzO1xuICAgIHJldHVybiBhY2M7XG4gIH0sIHt9IGFzIFJlY29yZDxPYnNlcnZhdG9yeUlkLCBPYnNlcnZhdG9yeUNvbmZpZz4pO1xuXG5leHBvcnQgY29uc3QgTVlTVEVSWV9URU1QTEFURVM6IE15c3RlcnlUZW1wbGF0ZVtdID0gW1xuICB7XG4gICAgaWQ6ICdzdXBlcm5vdmFfZmxhc2gnLFxuICAgIG5hbWU6ICdTdXBlcm5vdmEgU2hvY2t3YXZlJyxcbiAgICBjYXRlZ29yeTogJ0V4cGxvZGluZyBTdGFyJyxcbiAgICByZXdhcmRIb3VyczogMTEsXG4gICAgcmV3YXJkU2NvcmU6IDMwMCxcbiAgICBkaXNjb3ZlcnlTdW1tYXJ5OiAnVHJhY2tlZCBhIG1hc3NpdmUgc3RhciBleHBsb3Npb24gZnJvbSBpbml0aWFsIG9wdGljYWwgZmxhc2ggdG8gZ2xvd2luZyB1bHRyYXZpb2xldCBkZWJyaXMuJyxcbiAgICBzdGVwczogW1xuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ3J1YmluJyxcbiAgICAgICAgYWxlcnRUaXRsZTogJ1N1ZGRlbiBCcmlnaHRlbmluZyBpbiBEaXN0YW50IEdhbGF4eScsXG4gICAgICAgIGNsdWVUZXh0OiAnV2lkZS1maWVsZCBza3kgcGF0cm9sIHNwb3R0ZWQgYSBicmFuZC1uZXcgcG9pbnQgb2YgdmlzaWJsZSBsaWdodC4nLFxuICAgICAgICBob3VyQ29zdDogMyxcbiAgICAgICAgc2NhblNlY29uZHM6IDMuMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG9ic2VydmF0b3J5OiAnaHViYmxlJyxcbiAgICAgICAgYWxlcnRUaXRsZTogJ1VWIFNob2Nrd2F2ZSBab29tLUluJyxcbiAgICAgICAgY2x1ZVRleHQ6ICdGb2xsb3cgdXAgd2l0aCBzaGFycCBvcHRpY2FsICYgVVYgaW1hZ2luZyB0byBtZWFzdXJlIHRoZSBleHBhbmRpbmcgc2hlbGwuJyxcbiAgICAgICAgaG91ckNvc3Q6IDQsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjQsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JsYWNrX2hvbGVfbWVyZ2VyJyxcbiAgICBuYW1lOiAnU3VwZXJtYXNzaXZlIEJsYWNrLUhvbGUgTWVyZ2VyJyxcbiAgICBjYXRlZ29yeTogJ011bHRpLU1lc3NlbmdlciBHaWFudCcsXG4gICAgcmV3YXJkSG91cnM6IDE1LFxuICAgIHJld2FyZFNjb3JlOiA1MjAsXG4gICAgZGlzY292ZXJ5U3VtbWFyeTogJ0hlYXJkIHR3byBnaWFudCBibGFjayBob2xlcyBjb2xsaWRlIGluIGdyYXZpdHkgd2F2ZXMsIHRoZW4gc2F3IHRoZWlyIGhvdCBYLXJheSBnYXMgYW5kIGR1c3R5IGluZnJhcmVkIGdsb3chJyxcbiAgICBzdGVwczogW1xuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ2xpc2EnLFxuICAgICAgICBhbGVydFRpdGxlOiAnU3BhY2V0aW1lIENoaXJwIERldGVjdGVkJyxcbiAgICAgICAgY2x1ZVRleHQ6ICdMb3ctZnJlcXVlbmN5IGdyYXZpdGF0aW9uYWwtd2F2ZSByaXBwbGVzIGZyb20gdHdvIHNwaXJhbGluZyBibGFjayBob2xlcy4nLFxuICAgICAgICBob3VyQ29zdDogMyxcbiAgICAgICAgc2NhblNlY29uZHM6IDMuMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG9ic2VydmF0b3J5OiAnY2hhbmRyYScsXG4gICAgICAgIGFsZXJ0VGl0bGU6ICdTdXBlcmhlYXRlZCBYLVJheSBEaXNrJyxcbiAgICAgICAgY2x1ZVRleHQ6ICdNYXAgbWlsbGlvbi1kZWdyZWUgWC1yYXkgcGxhc21hIHN3aXJsaW5nIGFyb3VuZCB0aGUgbWVyZ2VyIHNpdGUuJyxcbiAgICAgICAgaG91ckNvc3Q6IDQsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ2p3c3QnLFxuICAgICAgICBhbGVydFRpdGxlOiAnSW5mcmFyZWQgRHVzdCBTcGVjdHJ1bScsXG4gICAgICAgIGNsdWVUZXh0OiAnUGVlciB0aHJvdWdoIHRoaWNrIGhvc3QtZ2FsYXh5IGR1c3QgdG8gbWVhc3VyZSB0aGUgbWVyZ2VkIGNvcmUuJyxcbiAgICAgICAgaG91ckNvc3Q6IDQsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjgsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2tpbG9ub3ZhX2dvbGQnLFxuICAgIG5hbWU6ICdLaWxvbm92YSBHb2xkIEZvcmdlJyxcbiAgICBjYXRlZ29yeTogJ05ldXRyb24gU3RhciBDb2xsaXNpb24nLFxuICAgIHJld2FyZEhvdXJzOiAxNCxcbiAgICByZXdhcmRTY29yZTogNDgwLFxuICAgIGRpc2NvdmVyeVN1bW1hcnk6ICdDYXVnaHQgdHdvIG5ldXRyb24gc3RhcnMgY29sbGlkaW5nIGFuZCBmb3JnaW5nIGhlYXZ5IGVsZW1lbnRzIGxpa2UgZ29sZCBhbmQgcGxhdGludW0hJyxcbiAgICBzdGVwczogW1xuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ2xpc2EnLFxuICAgICAgICBhbGVydFRpdGxlOiAnR3Jhdml0eS1XYXZlIFNwaXJhbCBTaWduYWwnLFxuICAgICAgICBjbHVlVGV4dDogJ0RlbnNlIG5ldXRyb24gc3RhcnMgcmFjaW5nIHRvZ2V0aGVyIHNlbmQgcmlwcGxlcyBhY3Jvc3Mgc3BhY2UuJyxcbiAgICAgICAgaG91ckNvc3Q6IDMsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ3J1YmluJyxcbiAgICAgICAgYWxlcnRUaXRsZTogJ1JhcGlkIFNreSBQaW5wb2ludCcsXG4gICAgICAgIGNsdWVUZXh0OiAnU3dlZXAgdGhlIHdpZGUgc2t5IHJlZ2lvbiB0byBwaW5wb2ludCB0aGUgZmFkaW5nIG9wdGljYWwgZmxhc2guJyxcbiAgICAgICAgaG91ckNvc3Q6IDMsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ2p3c3QnLFxuICAgICAgICBhbGVydFRpdGxlOiAnSGVhdnktRWxlbWVudCBJbmZyYXJlZCBHbG93JyxcbiAgICAgICAgY2x1ZVRleHQ6ICdBbmFseXplIGluZnJhcmVkIHNwZWN0cmEgdG8gY29uZmlybSBmcmVzaGx5IGZvcmdlZCBnb2xkIGF0b21zLicsXG4gICAgICAgIGhvdXJDb3N0OiA0LFxuICAgICAgICBzY2FuU2Vjb25kczogMy42LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkYXJrX2VuZXJneV9sZW5zJyxcbiAgICBuYW1lOiAnRGFyay1FbmVyZ3kgTGVuc2luZyBXZWInLFxuICAgIGNhdGVnb3J5OiAnQ29zbWljIEV4cGFuc2lvbicsXG4gICAgcmV3YXJkSG91cnM6IDE0LFxuICAgIHJld2FyZFNjb3JlOiA0NjAsXG4gICAgZGlzY292ZXJ5U3VtbWFyeTogJ01hcHBlZCBob3cgaW52aXNpYmxlIGRhcmsgbWF0dGVyIGJlbmRzIGRpc3RhbnQgc3RhcmxpZ2h0IGFuZCBtZWFzdXJlZCBjb3NtaWMgZXhwYW5zaW9uLicsXG4gICAgc3RlcHM6IFtcbiAgICAgIHtcbiAgICAgICAgb2JzZXJ2YXRvcnk6ICdyb21hbicsXG4gICAgICAgIGFsZXJ0VGl0bGU6ICdXaWRlLUZpZWxkIEdhbGF4eSBBcmMgR3JpZCcsXG4gICAgICAgIGNsdWVUZXh0OiAnV2lkZSBpbmZyYXJlZCBzdXJ2ZXkgZmluZHMgd2FycGVkIGdhbGF4eSBhcmNzIGJlbnQgYnkgZ3Jhdml0eS4nLFxuICAgICAgICBob3VyQ29zdDogMyxcbiAgICAgICAgc2NhblNlY29uZHM6IDMuMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG9ic2VydmF0b3J5OiAnaHViYmxlJyxcbiAgICAgICAgYWxlcnRUaXRsZTogJ0hpZ2gtUmVzIEVpbnN0ZWluIFJpbmcnLFxuICAgICAgICBjbHVlVGV4dDogJ0NhcHR1cmUgY3Jpc3AgdmlzaWJsZS1saWdodCBkZXRhaWwgb2YgdGhlIGdyYXZpdGF0aW9uYWwgbGVucy4nLFxuICAgICAgICBob3VyQ29zdDogNCxcbiAgICAgICAgc2NhblNlY29uZHM6IDMuNCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG9ic2VydmF0b3J5OiAnandzdCcsXG4gICAgICAgIGFsZXJ0VGl0bGU6ICdEZWVwIFJlZHNoaWZ0IFNwZWN0cnVtJyxcbiAgICAgICAgY2x1ZVRleHQ6ICdNZWFzdXJlIHRoZSBleGFjdCBpbmZyYXJlZCBkaXN0YW5jZSBvZiB0aGUgYmFja2dyb3VuZCBnYWxheHkuJyxcbiAgICAgICAgaG91ckNvc3Q6IDQsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjYsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3F1YXNhcl9qZXQnLFxuICAgIG5hbWU6ICdCbGF6aW5nIFF1YXNhciBKZXQnLFxuICAgIGNhdGVnb3J5OiAnQWN0aXZlIEdhbGF4eSBDb3JlJyxcbiAgICByZXdhcmRIb3VyczogMTMsXG4gICAgcmV3YXJkU2NvcmU6IDQ0MCxcbiAgICBkaXNjb3ZlcnlTdW1tYXJ5OiAnQ2FwdHVyZWQgYSByZWxhdGl2aXN0aWMgamV0IGJsYXN0aW5nIG91dCBvZiBhIGZlZWRpbmcgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUuJyxcbiAgICBzdGVwczogW1xuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ2NoYW5kcmEnLFxuICAgICAgICBhbGVydFRpdGxlOiAnWC1SYXkgRmxhcmUgU3Bpa2UnLFxuICAgICAgICBjbHVlVGV4dDogJ0ludGVuc2UgaGlnaC1lbmVyZ3kgWC1yYXlzIGVydXB0IGZyb20gYSBkaXN0YW50IGdhbGF4eSBudWNsZXVzLicsXG4gICAgICAgIGhvdXJDb3N0OiA0LFxuICAgICAgICBzY2FuU2Vjb25kczogMy4zLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgb2JzZXJ2YXRvcnk6ICdydWJpbicsXG4gICAgICAgIGFsZXJ0VGl0bGU6ICdOaWdodGx5IE9wdGljYWwgRmxhcmUgQ2hlY2snLFxuICAgICAgICBjbHVlVGV4dDogJ0NvbXBhcmUgYWdhaW5zdCBuaWdodGx5IHNreSBzbmFwc2hvdHMgdG8gdHJhY2sgYnJpZ2h0bmVzcy4nLFxuICAgICAgICBob3VyQ29zdDogMyxcbiAgICAgICAgc2NhblNlY29uZHM6IDIuOSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG9ic2VydmF0b3J5OiAnaHViYmxlJyxcbiAgICAgICAgYWxlcnRUaXRsZTogJ1VWIEpldCBTdHJ1Y3R1cmUgTWFwJyxcbiAgICAgICAgY2x1ZVRleHQ6ICdSZXNvbHZlIGZpbmUga25vdHMgaW5zaWRlIHRoZSBnbG93aW5nIHVsdHJhdmlvbGV0IHBhcnRpY2xlIGpldC4nLFxuICAgICAgICBob3VyQ29zdDogNCxcbiAgICAgICAgc2NhblNlY29uZHM6IDMuNCxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncm9ndWVfZXhvcGxhbmV0JyxcbiAgICBuYW1lOiAnUm9ndWUgRXhvcGxhbmV0IE1pY3JvbGVucycsXG4gICAgY2F0ZWdvcnk6ICdGcmVlLUZsb2F0aW5nIFdvcmxkJyxcbiAgICByZXdhcmRIb3VyczogMTEsXG4gICAgcmV3YXJkU2NvcmU6IDM0MCxcbiAgICBkaXNjb3ZlcnlTdW1tYXJ5OiAnU3BvdHRlZCBhIHdhbmRlcmluZyBwbGFuZXQgZHJpZnRpbmcgYmV0d2VlbiBzdGFycyB3aXRob3V0IGEgc3VuIG9mIGl0cyBvd24hJyxcbiAgICBzdGVwczogW1xuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ3JvbWFuJyxcbiAgICAgICAgYWxlcnRUaXRsZTogJ0JyaWVmIFN0YXJsaWdodCBNYWduaWZpY2F0aW9uJyxcbiAgICAgICAgY2x1ZVRleHQ6ICdXaWRlIGluZnJhcmVkIGdyaWQgY2F0Y2hlcyBhIHBhc3NpbmcgcGxhbmV0IGJyaWVmbHkgbWFnbmlmeWluZyBhIHN0YXIuJyxcbiAgICAgICAgaG91ckNvc3Q6IDMsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ2p3c3QnLFxuICAgICAgICBhbGVydFRpdGxlOiAnQ29sZC1Xb3JsZCBJbmZyYXJlZCBDaGVjaycsXG4gICAgICAgIGNsdWVUZXh0OiAnRGV0ZWN0IGZhaW50IHRoZXJtYWwgaW5mcmFyZWQgZ2xvdyBmcm9tIHRoZSBkcmlmdGluZyBwbGFuZXRcdTIwMTlzIGNsb3Vkcy4nLFxuICAgICAgICBob3VyQ29zdDogNCxcbiAgICAgICAgc2NhblNlY29uZHM6IDMuNSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndGlkYWxfZGlzcnVwdGlvbicsXG4gICAgbmFtZTogJ1N0YXIgVG9ybiBieSBCbGFjayBIb2xlJyxcbiAgICBjYXRlZ29yeTogJ1RpZGFsIERpc3J1cHRpb24gRXZlbnQnLFxuICAgIHJld2FyZEhvdXJzOiAxNCxcbiAgICByZXdhcmRTY29yZTogNDcwLFxuICAgIGRpc2NvdmVyeVN1bW1hcnk6ICdXaXRuZXNzZWQgYSB3YW5kZXJpbmcgc3RhciBzdHJldGNoZWQgaW50byBnbG93aW5nIHJpYmJvbnMgYXMgaXQgZ3JhemVkIGEgZ2lhbnQgYmxhY2sgaG9sZS4nLFxuICAgIHN0ZXBzOiBbXG4gICAgICB7XG4gICAgICAgIG9ic2VydmF0b3J5OiAncnViaW4nLFxuICAgICAgICBhbGVydFRpdGxlOiAnQ29yZSBGbGFzaCBpbiBRdWlldCBHYWxheHknLFxuICAgICAgICBjbHVlVGV4dDogJ1dpZGUtZmllbGQgb3B0aWNhbCBzdXJ2ZXkgY2F0Y2hlcyBhIHN1ZGRlbiBicmlnaHQgZmxhc2ggYXQgYSBnYWxheHkgY2VudGVyLicsXG4gICAgICAgIGhvdXJDb3N0OiAzLFxuICAgICAgICBzY2FuU2Vjb25kczogMy4wLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgb2JzZXJ2YXRvcnk6ICdjaGFuZHJhJyxcbiAgICAgICAgYWxlcnRUaXRsZTogJ0hvdCBBY2NyZXRpb24gWC1SYXlzJyxcbiAgICAgICAgY2x1ZVRleHQ6ICdDb25maXJtIFgtcmF5IGVtaXNzaW9uIGZyb20gc3VwZXJoZWF0ZWQgc3RhciBkZWJyaXMgc3BpcmFsaW5nIGlud2FyZC4nLFxuICAgICAgICBob3VyQ29zdDogNCxcbiAgICAgICAgc2NhblNlY29uZHM6IDMuNSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG9ic2VydmF0b3J5OiAnandzdCcsXG4gICAgICAgIGFsZXJ0VGl0bGU6ICdEdXN0IEVjaG8gaW4gSW5mcmFyZWQnLFxuICAgICAgICBjbHVlVGV4dDogJ01lYXN1cmUgd2FybSBzdXJyb3VuZGluZyBkdXN0IGxpdCB1cCBieSB0aGUgZmxhcmUuJyxcbiAgICAgICAgaG91ckNvc3Q6IDQsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjYsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3doaXRlX2R3YXJmX2h1bScsXG4gICAgbmFtZTogJ0JpbmFyeSBXaGl0ZS1Ed2FyZiBIdW0nLFxuICAgIGNhdGVnb3J5OiAnU3RlbGxhciBSZW1uYW50cycsXG4gICAgcmV3YXJkSG91cnM6IDExLFxuICAgIHJld2FyZFNjb3JlOiAzNTAsXG4gICAgZGlzY292ZXJ5U3VtbWFyeTogJ1BhaXJlZCBncmF2aXRhdGlvbmFsIHdhdmVzIHdpdGggWC1yYXlzIHRvIHdlaWdoIHR3byB1bHRyYS1kZW5zZSB3aGl0ZSBkd2FyZiBzdGFycyBvcmJpdGluZyBpbiBtaW51dGVzLicsXG4gICAgc3RlcHM6IFtcbiAgICAgIHtcbiAgICAgICAgb2JzZXJ2YXRvcnk6ICdsaXNhJyxcbiAgICAgICAgYWxlcnRUaXRsZTogJ1N0ZWFkeSBHcmF2aXR5LVdhdmUgSHVtJyxcbiAgICAgICAgY2x1ZVRleHQ6ICdDb250aW51b3VzIHNwYWNldGltZSByaXBwbGVzIGZyb20gdHdvIGNvbXBhY3Qgc3RhcnMgd2hpcHBpbmcgYXJvdW5kIGVhY2ggb3RoZXIuJyxcbiAgICAgICAgaG91ckNvc3Q6IDMsXG4gICAgICAgIHNjYW5TZWNvbmRzOiAzLjIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBvYnNlcnZhdG9yeTogJ2NoYW5kcmEnLFxuICAgICAgICBhbGVydFRpdGxlOiAnWC1SYXkgTWFzcyBUcmFuc2ZlcicsXG4gICAgICAgIGNsdWVUZXh0OiAnSG90IFgtcmF5IGdsb3cgc2hvd3MgZ2FzIHNpcGhvbmluZyBiZXR3ZWVuIHRoZSB0d2luIHN0YXJzLicsXG4gICAgICAgIGhvdXJDb3N0OiA0LFxuICAgICAgICBzY2FuU2Vjb25kczogMy40LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQ0FSRFM6IFJlY29yZDxTY2llbmNlQ29uY2VwdElkLCBTY2llbmNlQ29uY2VwdENhcmQ+ID0ge1xuICBtdWx0aV9tZXNzZW5nZXI6IHtcbiAgICBpZDogJ211bHRpX21lc3NlbmdlcicsXG4gICAgZXllYnJvdzogJ0NvbmNlcHQgVW5sb2NrZWQgXHUwMEI3IE11bHRpLU1lc3NlbmdlciBBc3Ryb25vbXknLFxuICAgIHRpdGxlOiAnVGVhbWluZyBVcCBBY3Jvc3MgTGlnaHQgJiBHcmF2aXR5IScsXG4gICAgYm9keTogJ0VhY2ggdGVsZXNjb3BlIHNlZXMgb25seSBvbmUgc2xpY2Ugb2YgdGhlIHVuaXZlcnNlXHUyMDE0bGlrZSB2aXNpYmxlIGxpZ2h0LCBoZWF0IChpbmZyYXJlZCksIFgtcmF5cywgb3IgZ3Jhdml0eSByaXBwbGVzLiBXaGVuIHlvdSBsaW5rIGZvbGxvdy11cCBhbGVydHMgZnJvbSB0aGUgc2FtZSBjb3NtaWMgZXZlbnQgYWNyb3NzIGRpZmZlcmVudCBvYnNlcnZhdG9yaWVzLCB5b3UgY29tcGxldGUgYSBNdWx0aS1NZXNzZW5nZXIgQ2hhaW4gYW5kIGVhcm4gYm9udXMgT2JzZXJ2YXRpb24gSG91cnMgYmFjayEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdJbiByZWFsIGFzdHJvbm9teSwgVmVyYSBSdWJpbiBzZW5kcyByYXBpZCBza3kgYWxlcnRzIHdpdGhpbiA2MCBzZWNvbmRzIHNvIHRlbGVzY29wZXMgbGlrZSBIdWJibGUsIEpXU1QsIGFuZCBDaGFuZHJhIGNhbiBzd2l2ZWwgYW5kIHNvbHZlIGNvc21pYyBteXN0ZXJpZXMgdG9nZXRoZXIuJyxcbiAgfSxcbiAgc29sYXJfZmxhcmU6IHtcbiAgICBpZDogJ3NvbGFyX2ZsYXJlJyxcbiAgICBleWVicm93OiAnU3BhY2UgV2VhdGhlciBBbGVydCBcdTAwQjcgU29sYXIgRmxhcmUnLFxuICAgIHRpdGxlOiAnV2h5IFNvbGFyIEZsYXJlcyBCbGluZCBPcHRpY2FsICYgSVIgU2Vuc29ycycsXG4gICAgYm9keTogJ0EgU29sYXIgRmxhcmUgYmxhc3RzIGJyaWdodCBsaWdodCBhbmQgY2hhcmdlZCBwYXJ0aWNsZXMgZnJvbSB0aGUgU3VuLiBTZW5zaXRpdmUgb3B0aWNhbCBhbmQgaW5mcmFyZWQgdGVsZXNjb3BlcyAoVmVyYSBSdWJpbiwgSHViYmxlLCBKV1NULCBSb21hbikgbXVzdCBjbG9zZSBzaHV0dGVycyBhbmQgZW50ZXIgc2FmZSBtb2RlIHVudGlsIHlvdSByb3V0ZSB0aGVtIHRocm91Z2ggdGhlIEJhY2t1cC1Qb3dlciBNYWludGVuYW5jZSBRdWV1ZSAoY29zdHMgNCBob3VycykuIE1lYW53aGlsZSwgQ2hhbmRyYSAoWC1yYXkpIGFuZCBMSVNBIChncmF2aXRhdGlvbmFsIHdhdmVzKSBrZWVwIHJ1bm5pbmchJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbCBtaXNzaW9uIHNjaGVkdWxlcnMgbW9uaXRvciBzcGFjZS13ZWF0aGVyIGZvcmVjYXN0cyBkYWlseSB0byBwcm90ZWN0IGRlbGljYXRlIG1pcnJvcnMgYW5kIGRldGVjdG9ycyBkdXJpbmcgc29sYXIgc3Rvcm1zLicsXG4gIH0sXG4gIHN5bXBvc2l1bToge1xuICAgIGlkOiAnc3ltcG9zaXVtJyxcbiAgICBleWVicm93OiAnTWlsZXN0b25lIFx1MDBCNyBHbG9iYWwgU2NpZW5jZSBTeW1wb3NpdW0nLFxuICAgIHRpdGxlOiAnR2xvYmFsIFN5bXBvc2l1bSBCb251cyBBY3RpdmUhJyxcbiAgICBib2R5OiAnWW91IHNvbHZlZCAzIGNvc21pYyBteXN0ZXJpZXMhIFNjaWVudGlzdHMgYWNyb3NzIHRoZSBDb25zb3J0aXVtIGFyZSBzaGFyaW5nIGRhdGEgYW5kIGNhbGlicmF0aW5nIGV2ZXJ5IG9ic2VydmF0b3J5LiBGb3IgdGhlIG5leHQgMTggc2Vjb25kcywgYWxsIHNpeCBvYnNlcnZhdG9yaWVzIGNvbGxlY3QgZGF0YSBhbmQgY29tcGxldGUgcmVwYWlycyBhdCAyXHUwMEQ3IHNwZWVkLCBwbHVzIHlvdSBlYXJuZWQgKzYgYm9udXMgT2JzZXJ2YXRpb24gSG91cnMhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnSW50ZXJuYXRpb25hbCBhc3Ryb25vbXkgc3ltcG9zaWEgdW5pdGUgZ3JvdW5kIGFuZCBzcGFjZSB0ZWFtcyBzbyBicmVha3Rocm91Z2hzIGZyb20gb25lIG1pc3Npb24gc3BlZWQgdXAgZGlzY292ZXJpZXMgYWNyb3NzIHRoZSBlbnRpcmUgZmxlZXQuJyxcbiAgfSxcbiAgZ3Jhdml0YXRpb25hbF93YXZlczoge1xuICAgIGlkOiAnZ3Jhdml0YXRpb25hbF93YXZlcycsXG4gICAgZXllYnJvdzogJ0NvbmNlcHQgVW5sb2NrZWQgXHUwMEI3IEdyYXZpdGF0aW9uYWwgV2F2ZXMnLFxuICAgIHRpdGxlOiAnTGlzdGVuaW5nIHRvIFJpcHBsZXMgaW4gU3BhY2Ugd2l0aCBMSVNBJyxcbiAgICBib2R5OiAnTWFzc2l2ZSBvYmplY3RzIGxpa2UgY29sbGlkaW5nIGJsYWNrIGhvbGVzIHN0cmV0Y2ggYW5kIHNxdWVlemUgdGhlIGZhYnJpYyBvZiBzcGFjZSBpdHNlbGYsIGNyZWF0aW5nIGludmlzaWJsZSBHcmF2aXRhdGlvbmFsIFdhdmVzLiBMSVNBIHVzZXMgbGFzZXIgYmVhbXMgYmV0d2VlbiB0aHJlZSBzcGFjZWNyYWZ0IHRvIG1lYXN1cmUgdGhlc2UgdGlueSByaXBwbGVzXHUyMDE0ZXZlbiB3aGVuIG5vIGxpZ2h0IGVzY2FwZXMhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQmVjYXVzZSBncmF2aXR5IHBhc3NlcyBzdHJhaWdodCB0aHJvdWdoIGR1c3QgY2xvdWRzIGFuZCBzdGFycywgTElTQSBhY3RzIGxpa2UgY29zbWljIGVhcnMgdGhhdCBhbGVydCBsaWdodC1iYXNlZCB0ZWxlc2NvcGVzIHdoZXJlIHRvIGxvb2sgbmV4dC4nLFxuICB9LFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldENvbnNvcnRpdW1SYW5rKG15c3Rlcmllc1NvbHZlZDogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKG15c3Rlcmllc1NvbHZlZCA+PSAxMikgcmV0dXJuICdDaGllZiBDb25zb3J0aXVtIEFzdHJvcGh5c2ljaXN0JztcbiAgaWYgKG15c3Rlcmllc1NvbHZlZCA+PSA4KSByZXR1cm4gJ0RlZXAtU3BhY2UgRGlyZWN0b3InO1xuICBpZiAobXlzdGVyaWVzU29sdmVkID49IDUpIHJldHVybiAnTXVsdGktTWVzc2VuZ2VyIExlYWQnO1xuICBpZiAobXlzdGVyaWVzU29sdmVkID49IDIpIHJldHVybiAnT3JiaXRhbCBDb29yZGluYXRvcic7XG4gIHJldHVybiAnSnVuaW9yIFNjaGVkdWxlcic7XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQge1xuICBDT05DRVBUX0NBUkRTLFxuICBNWVNURVJZX1RFTVBMQVRFUyxcbiAgT0JTRVJWQVRPUklFUyxcbiAgT0JTRVJWQVRPUllfTUFQLFxuICBnZXRDb25zb3J0aXVtUmFuayxcbn0gZnJvbSAnLi9kYXRhL3NjaWVuY2VEYXRhJztcbmltcG9ydCB0eXBlIHtcbiAgQWN0aXZlTXlzdGVyeSxcbiAgQ29zbWljQWxlcnQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBPYnNlcnZhdG9yeUlkLFxuICBPYnNlcnZhdG9yeVJ1bnRpbWUsXG4gIFNhdmVkUHJvZmlsZSxcbiAgU2NpZW5jZUNvbmNlcHRDYXJkLFxuICBTY2llbmNlQ29uY2VwdElkLFxuICBTY3JlZW5TdGF0ZSxcbiAgVHV0b3JpYWxTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUm91dGVFdmVudFBheWxvYWQge1xuICBhbGVydDogQ29zbWljQWxlcnQ7XG4gIG9ic2VydmF0b3J5SWQ6IE9ic2VydmF0b3J5SWQ7XG4gIHByZXZpb3VzT2JzZXJ2YXRvcnk6IE9ic2VydmF0b3J5SWQgfCBudWxsO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENoYWluQ29tcGxldGVQYXlsb2FkIHtcbiAgbXlzdGVyeTogQWN0aXZlTXlzdGVyeTtcbiAgbGlua2VkT2JzZXJ2YXRvcmllczogT2JzZXJ2YXRvcnlJZFtdO1xuICBob3Vyc0Vhcm5lZDogbnVtYmVyO1xuICBzY29yZUVhcm5lZDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEZlZWRiYWNrQ2FsbG91dFBheWxvYWQge1xuICB0ZXh0OiBzdHJpbmc7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIG9ic2VydmF0b3J5SWQ/OiBPYnNlcnZhdG9yeUlkO1xufVxuXG5jb25zdCBERUZBVUxUX1BST0ZJTEU6IFNhdmVkUHJvZmlsZSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0TXlzdGVyaWVzOiAwLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG59O1xuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICdjb3NtaWNfZmxlZXRfcHJvZmlsZV92MSc7XG5jb25zdCBSRVBBSVJfQ09TVF9IT1VSUyA9IDQ7XG5jb25zdCBSRVBBSVJfQkFTRV9TRUNPTkRTID0gNC42O1xuY29uc3QgU1lNUE9TSVVNX0RVUkFUSU9OX1NFQ09ORFMgPSAxODtcbmNvbnN0IFNZTVBPU0lVTV9TUEVFRF9NVUxUID0gMi4wO1xuY29uc3QgTUFYX0FDVElWRV9BTEVSVFMgPSA0O1xuXG5leHBvcnQgY2xhc3MgR2FtZUVuZ2luZSBleHRlbmRzIEV2ZW50RW1pdHRlciB7XG4gIHB1YmxpYyBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGhpZ2hTY29yZSA9IDA7XG4gIHB1YmxpYyBob3VycyA9IDQ4O1xuICBwdWJsaWMgbWF4SG91cnMgPSA2MDtcbiAgcHVibGljIG15c3Rlcmllc1NvbHZlZCA9IDA7XG4gIHB1YmxpYyBjaGFpbnNDb21wbGV0ZWQgPSAwO1xuICBwdWJsaWMgc3ltcG9zaXVtUHJvZ3Jlc3MgPSAwO1xuICBwdWJsaWMgc3ltcG9zaXVtQWN0aXZlID0gZmFsc2U7XG4gIHB1YmxpYyBzeW1wb3NpdW1UaW1lTGVmdCA9IDA7XG4gIHB1YmxpYyBzZWxlY3RlZEFsZXJ0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG4gIHB1YmxpYyBhY3RpdmVDb25jZXB0OiBTY2llbmNlQ29uY2VwdENhcmQgfCBudWxsID0gbnVsbDtcblxuICBwdWJsaWMgdHV0b3JpYWw6IFR1dG9yaWFsU3RhdGUgPSB7IGFjdGl2ZTogZmFsc2UsIHN0ZXA6IDEgfTtcbiAgcHVibGljIG9ic2VydmF0b3JpZXM6IFJlY29yZDxPYnNlcnZhdG9yeUlkLCBPYnNlcnZhdG9yeVJ1bnRpbWU+O1xuICBwdWJsaWMgYWxlcnRzOiBDb3NtaWNBbGVydFtdID0gW107XG4gIHB1YmxpYyBhY3RpdmVNeXN0ZXJpZXM6IE1hcDxzdHJpbmcsIEFjdGl2ZU15c3Rlcnk+ID0gbmV3IE1hcCgpO1xuXG4gIHB1YmxpYyBmbGFyZVdhcm5pbmdUaW1lID0gMDtcbiAgcHJpdmF0ZSBuZXh0RmxhcmVUaW1lciA9IDI4O1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAyLjU7XG4gIHByaXZhdGUgYWxlcnRTZXEgPSAxO1xuICBwcml2YXRlIG15c3RlcnlTZXEgPSAxO1xuICBwcml2YXRlIHNlZW5Db25jZXB0czogU2V0PFNjaWVuY2VDb25jZXB0SWQ+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIHByb2ZpbGU6IFNhdmVkUHJvZmlsZSA9IHsgLi4uREVGQVVMVF9QUk9GSUxFIH07XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLm9ic2VydmF0b3JpZXMgPSB0aGlzLmNyZWF0ZUluaXRpYWxPYnNlcnZhdG9yaWVzKCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUluaXRpYWxPYnNlcnZhdG9yaWVzKCk6IFJlY29yZDxPYnNlcnZhdG9yeUlkLCBPYnNlcnZhdG9yeVJ1bnRpbWU+IHtcbiAgICBjb25zdCBtYXAgPSB7fSBhcyBSZWNvcmQ8T2JzZXJ2YXRvcnlJZCwgT2JzZXJ2YXRvcnlSdW50aW1lPjtcbiAgICBmb3IgKGNvbnN0IGNmZyBvZiBPQlNFUlZBVE9SSUVTKSB7XG4gICAgICBtYXBbY2ZnLmlkXSA9IHtcbiAgICAgICAgaWQ6IGNmZy5pZCxcbiAgICAgICAgc3RhdHVzOiAnaWRsZScsXG4gICAgICAgIGFjdGl2ZUFsZXJ0SWQ6IG51bGwsXG4gICAgICAgIGFjdGl2ZU15c3RlcnlJZDogbnVsbCxcbiAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAxLFxuICAgICAgICByZXBhaXJQcm9ncmVzczogMCxcbiAgICAgICAgcmVwYWlyRHVyYXRpb246IFJFUEFJUl9CQVNFX1NFQ09ORFMsXG4gICAgICB9O1xuICAgIH1cbiAgICByZXR1cm4gbWFwO1xuICB9XG5cbiAgYXN5bmMgaW5pdFBlcnNpc3RlbmNlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRQcm9maWxlPihTVE9SQUdFX0tFWSwgREVGQVVMVF9QUk9GSUxFKTtcbiAgICAgIHRoaXMucHJvZmlsZSA9IHtcbiAgICAgICAgLi4uREVGQVVMVF9QUk9GSUxFLFxuICAgICAgICAuLi5sb2FkZWQsXG4gICAgICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZD8uaGlnaFNjb3JlKSA/IGxvYWRlZC5oaWdoU2NvcmUgOiAwLFxuICAgICAgICBiZXN0TXlzdGVyaWVzOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5iZXN0TXlzdGVyaWVzKSA/IGxvYWRlZC5iZXN0TXlzdGVyaWVzIDogMCxcbiAgICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4obG9hZGVkPy50dXRvcmlhbENvbXBsZXRlZCksXG4gICAgICB9O1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSB0aGlzLnByb2ZpbGUuaGlnaFNjb3JlO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMucHJvZmlsZSA9IHsgLi4uREVGQVVMVF9QUk9GSUxFIH07XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSkgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlKCk7XG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIFtTVE9SQUdFX0tFWV06IHtcbiAgICAgICAgICAuLi50aGlzLnByb2ZpbGUsXG4gICAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLnByb2ZpbGUuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgICAgICBiZXN0TXlzdGVyaWVzOiBNYXRoLm1heCh0aGlzLnByb2ZpbGUuYmVzdE15c3RlcmllcywgdGhpcy5teXN0ZXJpZXNTb2x2ZWQpLFxuICAgICAgICB9LFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH0sXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFByb2ZpbGUoKTogdm9pZCB7XG4gICAgdGhpcy5wcm9maWxlLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMucHJvZmlsZS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMucHJvZmlsZS5iZXN0TXlzdGVyaWVzID0gTWF0aC5tYXgodGhpcy5wcm9maWxlLmJlc3RNeXN0ZXJpZXMsIHRoaXMubXlzdGVyaWVzU29sdmVkKTtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMucHJvZmlsZS5oaWdoU2NvcmU7XG4gICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHRoaXMucHJvZmlsZSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgICBoaWdoU2NvcmU6IE1hdGgucm91bmQoTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpKSxcbiAgICAgIGhvdXJzOiBNYXRoLnJvdW5kKHRoaXMuaG91cnMgKiAxMCkgLyAxMCxcbiAgICAgIG1heEhvdXJzOiB0aGlzLm1heEhvdXJzLFxuICAgICAgbXlzdGVyaWVzU29sdmVkOiB0aGlzLm15c3Rlcmllc1NvbHZlZCxcbiAgICAgIGNoYWluc0NvbXBsZXRlZDogdGhpcy5jaGFpbnNDb21wbGV0ZWQsXG4gICAgICBzeW1wb3NpdW1Qcm9ncmVzczogdGhpcy5zeW1wb3NpdW1Qcm9ncmVzcyxcbiAgICAgIHN5bXBvc2l1bUFjdGl2ZTogdGhpcy5zeW1wb3NpdW1BY3RpdmUsXG4gICAgICBzeW1wb3NpdW1UaW1lTGVmdDogTWF0aC5jZWlsKHRoaXMuc3ltcG9zaXVtVGltZUxlZnQpLFxuICAgICAgcmFuazogZ2V0Q29uc29ydGl1bVJhbmsodGhpcy5teXN0ZXJpZXNTb2x2ZWQpLFxuICAgICAgc2VsZWN0ZWRBbGVydElkOiB0aGlzLnNlbGVjdGVkQWxlcnRJZCxcbiAgICAgIGZsYXJlV2FybmluZ1RpbWU6IE1hdGguY2VpbCh0aGlzLmZsYXJlV2FybmluZ1RpbWUpLFxuICAgICAgcGF1c2VkOiB0aGlzLnBhdXNlZCB8fCB0aGlzLmFjdGl2ZUNvbmNlcHQgIT09IG51bGwsXG4gICAgICB0dXRvcmlhbDogeyAuLi50aGlzLnR1dG9yaWFsIH0sXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMuaG91cnMpKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBob3VyczogTWF0aC5yb3VuZCh0aGlzLmhvdXJzICogMTApIC8gMTAsXG4gICAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpLFxuICAgICAgICBteXN0ZXJpZXNTb2x2ZWQ6IHRoaXMubXlzdGVyaWVzU29sdmVkLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNoaWZ0KHNraXBUdXRvcmlhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5ob3VycyA9IDQ4O1xuICAgIHRoaXMubWF4SG91cnMgPSA2MDtcbiAgICB0aGlzLm15c3Rlcmllc1NvbHZlZCA9IDA7XG4gICAgdGhpcy5jaGFpbnNDb21wbGV0ZWQgPSAwO1xuICAgIHRoaXMuc3ltcG9zaXVtUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuc3ltcG9zaXVtQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zeW1wb3NpdW1UaW1lTGVmdCA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZEFsZXJ0SWQgPSBudWxsO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICB0aGlzLmZsYXJlV2FybmluZ1RpbWUgPSAwO1xuICAgIHRoaXMubmV4dEZsYXJlVGltZXIgPSAyNjtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAzLjI7XG4gICAgdGhpcy5hbGVydHMgPSBbXTtcbiAgICB0aGlzLmFjdGl2ZU15c3Rlcmllcy5jbGVhcigpO1xuICAgIHRoaXMub2JzZXJ2YXRvcmllcyA9IHRoaXMuY3JlYXRlSW5pdGlhbE9ic2VydmF0b3JpZXMoKTtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5jbGVhcigpO1xuXG4gICAgY29uc3QgcnVuVHV0b3JpYWwgPSAhc2tpcFR1dG9yaWFsO1xuICAgIHRoaXMudHV0b3JpYWwgPSB7IGFjdGl2ZTogcnVuVHV0b3JpYWwsIHN0ZXA6IHJ1blR1dG9yaWFsID8gMSA6IDQgfTtcblxuICAgIGlmIChydW5UdXRvcmlhbCkge1xuICAgICAgLy8gU3Bhd24gdGhlIGludHJvZHVjdG9yeSBTdXBlcm5vdmEgU2hvY2t3YXZlIChSdWJpbiAtPiBIdWJibGUpIG15c3RlcnlcbiAgICAgIHRoaXMuc3Bhd25NeXN0ZXJ5RnJvbVRlbXBsYXRlKE1ZU1RFUllfVEVNUExBVEVTWzBdLCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zcGF3bk15c3RlcnlGcm9tVGVtcGxhdGUoTVlTVEVSWV9URU1QTEFURVNbMF0sIGZhbHNlKTtcbiAgICAgIHRoaXMuc3Bhd25NeXN0ZXJ5RnJvbVRlbXBsYXRlKE1ZU1RFUllfVEVNUExBVEVTWzFdLCBmYWxzZSk7XG4gICAgICB0aGlzLmF1dG9TZWxlY3RGaXJzdEFsZXJ0KCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdzaGlmdFN0YXJ0Jyk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnR1dG9yaWFsLmFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMudHV0b3JpYWwgPSB7IGFjdGl2ZTogZmFsc2UsIHN0ZXA6IDQgfTtcbiAgICB0aGlzLnByb2ZpbGUudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgIHRoaXMucGVyc2lzdFByb2ZpbGUoKTtcbiAgICBpZiAodGhpcy5hbGVydHMubGVuZ3RoIDwgMikge1xuICAgICAgdGhpcy5zcGF3blJhbmRvbU15c3RlcnkoKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBwYXVzZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNob3dDb25jZXB0KGlkOiBTY2llbmNlQ29uY2VwdElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2VlbkNvbmNlcHRzLmhhcyhpZCkpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoaWQpO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IENPTkNFUFRfQ0FSRFNbaWRdO1xuICAgIHRoaXMuZW1pdCgnY29uY2VwdCcsIHRoaXMuYWN0aXZlQ29uY2VwdCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzQ29uY2VwdCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlQ29uY2VwdCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgdGhpcy5lbWl0KCdjb25jZXB0JywgbnVsbCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RBbGVydChhbGVydElkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAoYWxlcnRJZCA9PT0gbnVsbCkge1xuICAgICAgdGhpcy5zZWxlY3RlZEFsZXJ0SWQgPSBudWxsO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgZm91bmQgPSB0aGlzLmFsZXJ0cy5maW5kKChhKSA9PiBhLmlkID09PSBhbGVydElkICYmICFhLmFzc2lnbmVkKTtcbiAgICBpZiAoIWZvdW5kKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZEFsZXJ0SWQgPSBmb3VuZC5pZDtcbiAgICBpZiAodGhpcy50dXRvcmlhbC5hY3RpdmUgJiYgdGhpcy50dXRvcmlhbC5zdGVwID09PSAxKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsLnN0ZXAgPSAyO1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ2FsZXJ0U2VsZWN0ZWQnLCBmb3VuZCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXV0b1NlbGVjdEZpcnN0QWxlcnQoKTogdm9pZCB7XG4gICAgY29uc3QgZmlyc3QgPSB0aGlzLmFsZXJ0cy5maW5kKChhKSA9PiAhYS5hc3NpZ25lZCk7XG4gICAgdGhpcy5zZWxlY3RlZEFsZXJ0SWQgPSBmaXJzdCA/IGZpcnN0LmlkIDogbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyByb3V0ZVNlbGVjdGVkVG8ob2JzSWQ6IE9ic2VydmF0b3J5SWQpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBvYnMgPSB0aGlzLm9ic2VydmF0b3JpZXNbb2JzSWRdO1xuICAgIGlmICghb2JzKSByZXR1cm4gZmFsc2U7XG5cbiAgICAvLyBDbGlja2luZyBhIGJsaW5kZWQgb2JzZXJ2YXRvcnkgcm91dGVzIGl0IHN0cmFpZ2h0IGludG8gYmFja3VwLXBvd2VyIG1haW50ZW5hbmNlIVxuICAgIGlmIChvYnMuc3RhdHVzID09PSAnYmxpbmRlZCcpIHtcbiAgICAgIHJldHVybiB0aGlzLnJlcGFpck9ic2VydmF0b3J5KG9ic0lkKTtcbiAgICB9XG5cbiAgICBpZiAob2JzLnN0YXR1cyA9PT0gJ3JlcGFpcmluZycpIHtcbiAgICAgIHRoaXMuZW1pdEZlZWRiYWNrKGAke09CU0VSVkFUT1JZX01BUFtvYnNJZF0uc2hvcnROYW1lfSBSRVBBSVJJTkdcdTIwMjZgLCAnI2ZiOTIzYycsIG9ic0lkKTtcbiAgICAgIHRoaXMuZW1pdCgnZXJyb3JTZngnKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBpZiAob2JzLnN0YXR1cyA9PT0gJ29ic2VydmluZycpIHtcbiAgICAgIHRoaXMuZW1pdEZlZWRiYWNrKGAke09CU0VSVkFUT1JZX01BUFtvYnNJZF0uc2hvcnROYW1lfSBCVVNZYCwgJyM5NGEzYjgnLCBvYnNJZCk7XG4gICAgICB0aGlzLmVtaXQoJ2Vycm9yU2Z4Jyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gSWYgbm8gYWxlcnQgc2VsZWN0ZWQgeWV0LCBhdXRvLXNlbGVjdCBhIG1hdGNoaW5nIHVuYXNzaWduZWQgYWxlcnQgaWYgb25lIGV4aXN0c1xuICAgIGxldCBhbGVydCA9IHRoaXMuYWxlcnRzLmZpbmQoKGEpID0+IGEuaWQgPT09IHRoaXMuc2VsZWN0ZWRBbGVydElkICYmICFhLmFzc2lnbmVkKTtcbiAgICBpZiAoIWFsZXJ0KSB7XG4gICAgICBhbGVydCA9IHRoaXMuYWxlcnRzLmZpbmQoKGEpID0+IGEudGFyZ2V0T2JzZXJ2YXRvcnkgPT09IG9ic0lkICYmICFhLmFzc2lnbmVkKTtcbiAgICAgIGlmIChhbGVydCkge1xuICAgICAgICB0aGlzLnNlbGVjdGVkQWxlcnRJZCA9IGFsZXJ0LmlkO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghYWxlcnQpIHtcbiAgICAgIHRoaXMuZW1pdEZlZWRiYWNrKCdTRUxFQ1QgQU4gQUxFUlQgRklSU1QnLCAnIzM4YmRmOCcsIG9ic0lkKTtcbiAgICAgIHRoaXMuZW1pdCgnZXJyb3JTZngnKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBpZiAoYWxlcnQudGFyZ2V0T2JzZXJ2YXRvcnkgIT09IG9ic0lkKSB7XG4gICAgICBjb25zdCBuZWVkZWQgPSBPQlNFUlZBVE9SWV9NQVBbYWxlcnQudGFyZ2V0T2JzZXJ2YXRvcnldO1xuICAgICAgdGhpcy5lbWl0RmVlZGJhY2soYE5FRURTICR7bmVlZGVkLnNob3J0TmFtZX0gKCR7bmVlZGVkLnNpZ25hbFNob3J0fSlgLCAnI2Y4NzE3MScsIG9ic0lkKTtcbiAgICAgIHRoaXMuZW1pdCgnZXJyb3JTZngnKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5ob3VycyA8IGFsZXJ0LmhvdXJDb3N0KSB7XG4gICAgICB0aGlzLmVtaXRGZWVkYmFjaygnTE9XIE9CU0VSVkFUSU9OIEhPVVJTIScsICcjZjg3MTcxJywgb2JzSWQpO1xuICAgICAgdGhpcy5lbWl0KCdlcnJvclNmeCcpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8vIERlZHVjdCBvYnNlcnZhdGlvbiBob3VycyAmIHN0YXJ0IHNjYW5cbiAgICB0aGlzLmhvdXJzID0gTWF0aC5tYXgoMCwgdGhpcy5ob3VycyAtIGFsZXJ0LmhvdXJDb3N0KTtcbiAgICBhbGVydC5hc3NpZ25lZCA9IHRydWU7XG4gICAgb2JzLnN0YXR1cyA9ICdvYnNlcnZpbmcnO1xuICAgIG9icy5hY3RpdmVBbGVydElkID0gYWxlcnQuaWQ7XG4gICAgb2JzLmFjdGl2ZU15c3RlcnlJZCA9IGFsZXJ0Lm15c3RlcnlJbnN0YW5jZUlkO1xuICAgIG9icy5wcm9ncmVzcyA9IDA7XG4gICAgb2JzLmR1cmF0aW9uID0gYWxlcnQuc2NhblNlY29uZHM7XG4gICAgdGhpcy5zZWxlY3RlZEFsZXJ0SWQgPSBudWxsO1xuXG4gICAgdGhpcy5lbWl0RmVlZGJhY2soYC0ke2FsZXJ0LmhvdXJDb3N0fWggU0NIRURVTEVEYCwgT0JTRVJWQVRPUllfTUFQW29ic0lkXS5jb2xvckhleCwgb2JzSWQpO1xuICAgIHRoaXMuZW1pdCgncm91dGVkJywge1xuICAgICAgYWxlcnQsXG4gICAgICBvYnNlcnZhdG9yeUlkOiBvYnNJZCxcbiAgICAgIHByZXZpb3VzT2JzZXJ2YXRvcnk6IGFsZXJ0LnByZXZpb3VzT2JzZXJ2YXRvcnksXG4gICAgfSBzYXRpc2ZpZXMgUm91dGVFdmVudFBheWxvYWQpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWwuYWN0aXZlICYmIHRoaXMudHV0b3JpYWwuc3RlcCA9PT0gMikge1xuICAgICAgdGhpcy50dXRvcmlhbC5zdGVwID0gMztcbiAgICB9XG5cbiAgICAvLyBBdXRvLXNlbGVjdCBuZXh0IHVuYXNzaWduZWQgYWxlcnQgZm9yIHNtb290aCBmbG93IChvdXRzaWRlIHN0ZXAgMSBvZiB0dXRvcmlhbClcbiAgICBpZiAoIXRoaXMudHV0b3JpYWwuYWN0aXZlIHx8IHRoaXMudHV0b3JpYWwuc3RlcCA+PSAzKSB7XG4gICAgICB0aGlzLmF1dG9TZWxlY3RGaXJzdEFsZXJ0KCk7XG4gICAgfVxuXG4gICAgdGhpcy5jaGVja0RlcGxldGlvbigpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgcmVwYWlyT2JzZXJ2YXRvcnkob2JzSWQ6IE9ic2VydmF0b3J5SWQpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZUNvbmNlcHQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBvYnMgPSB0aGlzLm9ic2VydmF0b3JpZXNbb2JzSWRdO1xuICAgIGlmICghb2JzIHx8IG9icy5zdGF0dXMgIT09ICdibGluZGVkJykgcmV0dXJuIGZhbHNlO1xuXG4gICAgaWYgKHRoaXMuaG91cnMgPCBSRVBBSVJfQ09TVF9IT1VSUykge1xuICAgICAgdGhpcy5lbWl0RmVlZGJhY2soJ05FRUQgNGggRk9SIEJBQ0tVUCBQT1dFUicsICcjZjg3MTcxJywgb2JzSWQpO1xuICAgICAgdGhpcy5lbWl0KCdlcnJvclNmeCcpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMuaG91cnMgPSBNYXRoLm1heCgwLCB0aGlzLmhvdXJzIC0gUkVQQUlSX0NPU1RfSE9VUlMpO1xuICAgIG9icy5zdGF0dXMgPSAncmVwYWlyaW5nJztcbiAgICBvYnMucmVwYWlyUHJvZ3Jlc3MgPSAwO1xuICAgIG9icy5yZXBhaXJEdXJhdGlvbiA9IFJFUEFJUl9CQVNFX1NFQ09ORFM7XG5cbiAgICB0aGlzLmVtaXRGZWVkYmFjayhgUkVQQUlSIFFVRVVFRCAoLSR7UkVQQUlSX0NPU1RfSE9VUlN9aClgLCAnI2ZiOTIzYycsIG9ic0lkKTtcbiAgICB0aGlzLmVtaXQoJ3JlcGFpclN0YXJ0ZWQnLCBvYnNJZCk7XG4gICAgdGhpcy5jaGVja0RlcGxldGlvbigpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclRlc3RGbGFyZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuZmxhcmVXYXJuaW5nVGltZSA9IDAuMDU7XG4gIH1cblxuICBwdWJsaWMgc2ltKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgdGhpcy5hY3RpdmVDb25jZXB0KSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihNYXRoLm1heChkdFNlY29uZHMsIDApLCAwLjI1KTtcbiAgICBpZiAoZHQgPD0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3BlZWRNdWx0ID0gdGhpcy5zeW1wb3NpdW1BY3RpdmUgPyBTWU1QT1NJVU1fU1BFRURfTVVMVCA6IDEuMDtcblxuICAgIC8vIDEuIFN5bXBvc2l1bSB0aW1lclxuICAgIGlmICh0aGlzLnN5bXBvc2l1bUFjdGl2ZSkge1xuICAgICAgdGhpcy5zeW1wb3NpdW1UaW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMuc3ltcG9zaXVtVGltZUxlZnQgLSBkdCk7XG4gICAgICBpZiAodGhpcy5zeW1wb3NpdW1UaW1lTGVmdCA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3ltcG9zaXVtQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZW1pdCgnc3ltcG9zaXVtRW5kJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gVXBkYXRlIG9ic2VydmF0b3JpZXMgKHNjYW5zICYgcmVwYWlycylcbiAgICBmb3IgKGNvbnN0IG9icyBvZiBPYmplY3QudmFsdWVzKHRoaXMub2JzZXJ2YXRvcmllcykpIHtcbiAgICAgIGlmIChvYnMuc3RhdHVzID09PSAnb2JzZXJ2aW5nJykge1xuICAgICAgICBvYnMucHJvZ3Jlc3MgKz0gKGR0ICogc3BlZWRNdWx0KSAvIE1hdGgubWF4KDAuMiwgb2JzLmR1cmF0aW9uKTtcbiAgICAgICAgaWYgKG9icy5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZU9ic2VydmF0aW9uKG9icyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAob2JzLnN0YXR1cyA9PT0gJ3JlcGFpcmluZycpIHtcbiAgICAgICAgb2JzLnJlcGFpclByb2dyZXNzICs9IChkdCAqIHNwZWVkTXVsdCkgLyBNYXRoLm1heCgwLjIsIG9icy5yZXBhaXJEdXJhdGlvbik7XG4gICAgICAgIGlmIChvYnMucmVwYWlyUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICAgIG9icy5zdGF0dXMgPSAnaWRsZSc7XG4gICAgICAgICAgb2JzLnJlcGFpclByb2dyZXNzID0gMDtcbiAgICAgICAgICB0aGlzLmVtaXRGZWVkYmFjayhgJHtPQlNFUlZBVE9SWV9NQVBbb2JzLmlkXS5zaG9ydE5hbWV9IE9OTElORSFgLCAnIzM0ZDM5OScsIG9icy5pZCk7XG4gICAgICAgICAgdGhpcy5lbWl0KCdyZXBhaXJDb21wbGV0ZScsIG9icy5pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBVcGRhdGUgdW5hc3NpZ25lZCBhbGVydCBjb3VudGRvd25zIChwYXVzZWQgZHVyaW5nIHR1dG9yaWFsIHN0ZXBzIDFcdTIwMTMyIHNvIGxlYXJuZXJzIG5ldmVyIGZlZWwgcnVzaGVkKVxuICAgIGNvbnN0IGRlY2F5VGltZXJzID0gIXRoaXMudHV0b3JpYWwuYWN0aXZlIHx8IHRoaXMudHV0b3JpYWwuc3RlcCA+PSAzO1xuICAgIGlmIChkZWNheVRpbWVycykge1xuICAgICAgY29uc3QgZXhwaXJlZDogQ29zbWljQWxlcnRbXSA9IFtdO1xuICAgICAgZm9yIChjb25zdCBhbGVydCBvZiB0aGlzLmFsZXJ0cykge1xuICAgICAgICBpZiAoYWxlcnQuYXNzaWduZWQpIGNvbnRpbnVlO1xuICAgICAgICBhbGVydC50aW1lUmVtYWluaW5nIC09IGR0O1xuICAgICAgICBpZiAoYWxlcnQudGltZVJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgICAgZXhwaXJlZC5wdXNoKGFsZXJ0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBhbGVydCBvZiBleHBpcmVkKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlRXhwaXJlZEFsZXJ0KGFsZXJ0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBTcGF3biBuZXcgY29zbWljIG15c3RlcmllcyB3aGVuIGZlZWQgaGFzIHJvb20gKGFmdGVyIHR1dG9yaWFsIGZpbmlzaGVzKVxuICAgIGlmICghdGhpcy50dXRvcmlhbC5hY3RpdmUpIHtcbiAgICAgIHRoaXMuc3Bhd25UaW1lciAtPSBkdDtcbiAgICAgIGNvbnN0IHVuYXNzaWduZWRDb3VudCA9IHRoaXMuYWxlcnRzLmZpbHRlcigoYSkgPT4gIWEuYXNzaWduZWQpLmxlbmd0aDtcbiAgICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCAmJiB1bmFzc2lnbmVkQ291bnQgPCBNQVhfQUNUSVZFX0FMRVJUUyAmJiB0aGlzLmFjdGl2ZU15c3Rlcmllcy5zaXplIDwgNCkge1xuICAgICAgICB0aGlzLnNwYXduUmFuZG9tTXlzdGVyeSgpO1xuICAgICAgICBjb25zdCBwYWNlID0gTWF0aC5tYXgoNC4wLCA2LjggLSB0aGlzLm15c3Rlcmllc1NvbHZlZCAqIDAuMTgpO1xuICAgICAgICB0aGlzLnNwYXduVGltZXIgPSBwYWNlO1xuICAgICAgfVxuXG4gICAgICAvLyA1LiBQZXJpb2RpYyBTb2xhciBGbGFyZXMgKHN0YXJ0cyBhZnRlciBmaXJzdCBteXN0ZXJ5IGlzIHNvbHZlZClcbiAgICAgIGlmICh0aGlzLm15c3Rlcmllc1NvbHZlZCA+PSAxKSB7XG4gICAgICAgIGlmICh0aGlzLmZsYXJlV2FybmluZ1RpbWUgPiAwKSB7XG4gICAgICAgICAgdGhpcy5mbGFyZVdhcm5pbmdUaW1lIC09IGR0O1xuICAgICAgICAgIGlmICh0aGlzLmZsYXJlV2FybmluZ1RpbWUgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5mbGFyZVdhcm5pbmdUaW1lID0gMDtcbiAgICAgICAgICAgIHRoaXMuZXhlY3V0ZVNvbGFyRmxhcmUoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5uZXh0RmxhcmVUaW1lciAtPSBkdDtcbiAgICAgICAgICBpZiAodGhpcy5uZXh0RmxhcmVUaW1lciA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLmZsYXJlV2FybmluZ1RpbWUgPSA0LjI7XG4gICAgICAgICAgICB0aGlzLm5leHRGbGFyZVRpbWVyID0gTWF0aC5tYXgoMjQsIDM0IC0gdGhpcy5teXN0ZXJpZXNTb2x2ZWQgKiAwLjcpO1xuICAgICAgICAgICAgdGhpcy5lbWl0KCdmbGFyZVdhcm5pbmcnKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZU9ic2VydmF0aW9uKG9iczogT2JzZXJ2YXRvcnlSdW50aW1lKTogdm9pZCB7XG4gICAgY29uc3QgYWxlcnRJZCA9IG9icy5hY3RpdmVBbGVydElkO1xuICAgIGNvbnN0IGFsZXJ0SW5kZXggPSB0aGlzLmFsZXJ0cy5maW5kSW5kZXgoKGEpID0+IGEuaWQgPT09IGFsZXJ0SWQpO1xuICAgIGNvbnN0IGFsZXJ0ID0gYWxlcnRJbmRleCA+PSAwID8gdGhpcy5hbGVydHNbYWxlcnRJbmRleF0gOiBudWxsO1xuICAgIGlmIChhbGVydEluZGV4ID49IDApIHtcbiAgICAgIHRoaXMuYWxlcnRzLnNwbGljZShhbGVydEluZGV4LCAxKTtcbiAgICB9XG5cbiAgICBvYnMuc3RhdHVzID0gJ2lkbGUnO1xuICAgIG9icy5hY3RpdmVBbGVydElkID0gbnVsbDtcbiAgICBvYnMuYWN0aXZlTXlzdGVyeUlkID0gbnVsbDtcbiAgICBvYnMucHJvZ3Jlc3MgPSAwO1xuXG4gICAgaWYgKCFhbGVydCkgcmV0dXJuO1xuXG4gICAgY29uc3QgbXlzdGVyeSA9IHRoaXMuYWN0aXZlTXlzdGVyaWVzLmdldChhbGVydC5teXN0ZXJ5SW5zdGFuY2VJZCk7XG4gICAgY29uc3QgdGVtcGxhdGUgPSBNWVNURVJZX1RFTVBMQVRFUy5maW5kKCh0KSA9PiB0LmlkID09PSBhbGVydC5teXN0ZXJ5VGVtcGxhdGVJZCk7XG4gICAgaWYgKCFteXN0ZXJ5IHx8ICF0ZW1wbGF0ZSkgcmV0dXJuO1xuXG4gICAgbXlzdGVyeS5jb21wbGV0ZWRTdGVwcyArPSAxO1xuICAgIG15c3RlcnkubGlua2VkT2JzZXJ2YXRvcmllcy5wdXNoKG9icy5pZCk7XG4gICAgdGhpcy5zY29yZSArPSA3NTtcblxuICAgIGNvbnN0IG5leHRTdGVwSW5kZXggPSBhbGVydC5zdGVwSW5kZXggKyAxO1xuICAgIGlmIChuZXh0U3RlcEluZGV4IDwgdGVtcGxhdGUuc3RlcHMubGVuZ3RoKSB7XG4gICAgICAvLyBTcGF3biBuZXh0IGxpbmtlZCBhbGVydCBpbiB0aGUgTXVsdGktTWVzc2VuZ2VyIENoYWluIVxuICAgICAgY29uc3QgbmV4dFN0ZXAgPSB0ZW1wbGF0ZS5zdGVwc1tuZXh0U3RlcEluZGV4XTtcbiAgICAgIGNvbnN0IGZvbGxvd1VwOiBDb3NtaWNBbGVydCA9IHtcbiAgICAgICAgaWQ6IGBhbGVydF8ke3RoaXMuYWxlcnRTZXErK31gLFxuICAgICAgICBteXN0ZXJ5SW5zdGFuY2VJZDogbXlzdGVyeS5pbnN0YW5jZUlkLFxuICAgICAgICBteXN0ZXJ5VGVtcGxhdGVJZDogdGVtcGxhdGUuaWQsXG4gICAgICAgIG15c3RlcnlOYW1lOiB0ZW1wbGF0ZS5uYW1lLFxuICAgICAgICBzdGVwSW5kZXg6IG5leHRTdGVwSW5kZXgsXG4gICAgICAgIHRvdGFsU3RlcHM6IHRlbXBsYXRlLnN0ZXBzLmxlbmd0aCxcbiAgICAgICAgdGFyZ2V0T2JzZXJ2YXRvcnk6IG5leHRTdGVwLm9ic2VydmF0b3J5LFxuICAgICAgICBhbGVydFRpdGxlOiBuZXh0U3RlcC5hbGVydFRpdGxlLFxuICAgICAgICBjbHVlVGV4dDogbmV4dFN0ZXAuY2x1ZVRleHQsXG4gICAgICAgIGhvdXJDb3N0OiBuZXh0U3RlcC5ob3VyQ29zdCxcbiAgICAgICAgc2NhblNlY29uZHM6IG5leHRTdGVwLnNjYW5TZWNvbmRzLFxuICAgICAgICB0aW1lUmVtYWluaW5nOiAyOCxcbiAgICAgICAgbWF4VGltZTogMjgsXG4gICAgICAgIGlzQ2hhaW5Gb2xsb3dVcDogdHJ1ZSxcbiAgICAgICAgcHJldmlvdXNPYnNlcnZhdG9yeTogb2JzLmlkLFxuICAgICAgICBhc3NpZ25lZDogZmFsc2UsXG4gICAgICB9O1xuICAgICAgdGhpcy5hbGVydHMudW5zaGlmdChmb2xsb3dVcCk7XG4gICAgICB0aGlzLnNlbGVjdGVkQWxlcnRJZCA9IGZvbGxvd1VwLmlkO1xuICAgICAgdGhpcy5lbWl0RmVlZGJhY2soJ0NIQUlOIExJTksgUkVBRFkhJywgJyMzNGQzOTknLCBvYnMuaWQpO1xuICAgICAgdGhpcy5lbWl0KCdjaGFpblN0ZXAnLCB7IGZyb206IG9icy5pZCwgdG86IG5leHRTdGVwLm9ic2VydmF0b3J5LCBhbGVydDogZm9sbG93VXAgfSk7XG5cbiAgICAgIGlmICghdGhpcy5zZWVuQ29uY2VwdHMuaGFzKCdtdWx0aV9tZXNzZW5nZXInKSAmJiB0aGlzLnR1dG9yaWFsLmFjdGl2ZSkge1xuICAgICAgICB0aGlzLnNob3dDb25jZXB0KCdtdWx0aV9tZXNzZW5nZXInKTtcbiAgICAgIH0gZWxzZSBpZiAobmV4dFN0ZXAub2JzZXJ2YXRvcnkgPT09ICdsaXNhJyAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKCdncmF2aXRhdGlvbmFsX3dhdmVzJykpIHtcbiAgICAgICAgdGhpcy5zaG93Q29uY2VwdCgnZ3Jhdml0YXRpb25hbF93YXZlcycpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBGdWxsIE11bHRpLU1lc3NlbmdlciBNeXN0ZXJ5IFNPTFZFRCFcbiAgICAgIHRoaXMuYWN0aXZlTXlzdGVyaWVzLmRlbGV0ZShteXN0ZXJ5Lmluc3RhbmNlSWQpO1xuICAgICAgdGhpcy5teXN0ZXJpZXNTb2x2ZWQgKz0gMTtcbiAgICAgIHRoaXMuY2hhaW5zQ29tcGxldGVkICs9IDE7XG4gICAgICB0aGlzLmhvdXJzID0gTWF0aC5taW4odGhpcy5tYXhIb3VycywgdGhpcy5ob3VycyArIG15c3RlcnkucmV3YXJkSG91cnMpO1xuICAgICAgdGhpcy5zY29yZSArPSBteXN0ZXJ5LnJld2FyZFNjb3JlO1xuXG4gICAgICB0aGlzLmVtaXRGZWVkYmFjayhcbiAgICAgICAgYCske215c3RlcnkucmV3YXJkSG91cnN9aCBDSEFJTiBTT0xWRUQhYCxcbiAgICAgICAgJyNmYmJmMjQnLFxuICAgICAgICBvYnMuaWQsXG4gICAgICApO1xuICAgICAgdGhpcy5lbWl0KCdteXN0ZXJ5U29sdmVkJywge1xuICAgICAgICBteXN0ZXJ5LFxuICAgICAgICBsaW5rZWRPYnNlcnZhdG9yaWVzOiBbLi4ubXlzdGVyeS5saW5rZWRPYnNlcnZhdG9yaWVzXSxcbiAgICAgICAgaG91cnNFYXJuZWQ6IG15c3RlcnkucmV3YXJkSG91cnMsXG4gICAgICAgIHNjb3JlRWFybmVkOiBteXN0ZXJ5LnJld2FyZFNjb3JlLFxuICAgICAgfSBzYXRpc2ZpZXMgQ2hhaW5Db21wbGV0ZVBheWxvYWQpO1xuXG4gICAgICAvLyBGaW5pc2ggdHV0b3JpYWwgb24gZmlyc3Qgc29sdmVkIG15c3RlcnkhXG4gICAgICBpZiAodGhpcy50dXRvcmlhbC5hY3RpdmUpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbCA9IHsgYWN0aXZlOiBmYWxzZSwgc3RlcDogNCB9O1xuICAgICAgICB0aGlzLnByb2ZpbGUudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNwYXduUmFuZG9tTXlzdGVyeSgpO1xuICAgICAgICB0aGlzLnNwYXduUmFuZG9tTXlzdGVyeSgpO1xuICAgICAgICB0aGlzLmF1dG9TZWxlY3RGaXJzdEFsZXJ0KCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEFkdmFuY2UgU3ltcG9zaXVtIHRyYWNrZXIgKGV2ZXJ5IDMgbXlzdGVyaWVzISlcbiAgICAgIHRoaXMuc3ltcG9zaXVtUHJvZ3Jlc3MgKz0gMTtcbiAgICAgIGlmICh0aGlzLnN5bXBvc2l1bVByb2dyZXNzID49IDMpIHtcbiAgICAgICAgdGhpcy5zeW1wb3NpdW1Qcm9ncmVzcyA9IDA7XG4gICAgICAgIHRoaXMuc3ltcG9zaXVtQWN0aXZlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zeW1wb3NpdW1UaW1lTGVmdCA9IFNZTVBPU0lVTV9EVVJBVElPTl9TRUNPTkRTO1xuICAgICAgICB0aGlzLmhvdXJzID0gTWF0aC5taW4odGhpcy5tYXhIb3VycywgdGhpcy5ob3VycyArIDYpO1xuICAgICAgICB0aGlzLmVtaXRGZWVkYmFjaygnR0xPQkFMIFNZTVBPU0lVTSEgMlx1MDBENyBTUEVFRCArNmgnLCAnI2ZiYmYyNCcpO1xuICAgICAgICB0aGlzLmVtaXQoJ3N5bXBvc2l1bVN0YXJ0Jyk7XG4gICAgICAgIHRoaXMuc2hvd0NvbmNlcHQoJ3N5bXBvc2l1bScpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnBlcnNpc3RQcm9maWxlKCk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnNlbGVjdGVkQWxlcnRJZCkge1xuICAgICAgdGhpcy5hdXRvU2VsZWN0Rmlyc3RBbGVydCgpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVFeHBpcmVkQWxlcnQoYWxlcnQ6IENvc21pY0FsZXJ0KTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5hbGVydHMuZmluZEluZGV4KChhKSA9PiBhLmlkID09PSBhbGVydC5pZCk7XG4gICAgaWYgKGlkeCA+PSAwKSB0aGlzLmFsZXJ0cy5zcGxpY2UoaWR4LCAxKTtcbiAgICBpZiAodGhpcy5zZWxlY3RlZEFsZXJ0SWQgPT09IGFsZXJ0LmlkKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkQWxlcnRJZCA9IG51bGw7XG4gICAgICB0aGlzLmF1dG9TZWxlY3RGaXJzdEFsZXJ0KCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlTXlzdGVyaWVzLmRlbGV0ZShhbGVydC5teXN0ZXJ5SW5zdGFuY2VJZCk7XG4gICAgdGhpcy5ob3VycyA9IE1hdGgubWF4KDAsIHRoaXMuaG91cnMgLSAyKTtcbiAgICB0aGlzLmVtaXRGZWVkYmFjaygnTUlTU0VEIFdJTkRPVyAoLTJoKScsICcjZjg3MTcxJywgYWxlcnQudGFyZ2V0T2JzZXJ2YXRvcnkpO1xuICAgIHRoaXMuZW1pdCgnZXJyb3JTZngnKTtcbiAgICB0aGlzLmNoZWNrRGVwbGV0aW9uKCk7XG4gIH1cblxuICBwcml2YXRlIGV4ZWN1dGVTb2xhckZsYXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IHZ1bG5lcmFibGUgPSBPQlNFUlZBVE9SSUVTLmZpbHRlcigobykgPT4gby52dWxuZXJhYmxlVG9GbGFyZSkubWFwKChvKSA9PiBvLmlkKTtcbiAgICAvLyBTaHVmZmxlIGRldGVybWluaXN0aWNhbGx5LWlzaCB3aXRoIE1hdGgucmFuZG9tIGFuZCBibGluZCAyIG9ic2VydmF0b3JpZXMgKDMgYXQgaGlnaGVyIHJhbmtzKVxuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5teXN0ZXJpZXNTb2x2ZWQgPj0gNiA/IDMgOiAyO1xuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSB2dWxuZXJhYmxlLmZpbHRlcigoaWQpID0+IHRoaXMub2JzZXJ2YXRvcmllc1tpZF0uc3RhdHVzICE9PSAnYmxpbmRlZCcpO1xuICAgIGNvbnN0IGJsaW5kZWRJZHM6IE9ic2VydmF0b3J5SWRbXSA9IFtdO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudCAmJiBjYW5kaWRhdGVzLmxlbmd0aCA+IDA7IGkrKykge1xuICAgICAgY29uc3QgcGlja0lkeCA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNhbmRpZGF0ZXMubGVuZ3RoKTtcbiAgICAgIGNvbnN0IGlkID0gY2FuZGlkYXRlcy5zcGxpY2UocGlja0lkeCwgMSlbMF07XG4gICAgICBjb25zdCBvYnMgPSB0aGlzLm9ic2VydmF0b3JpZXNbaWRdO1xuXG4gICAgICAvLyBJZiBpdCB3YXMgbWlkLXNjYW4sIHJlbGVhc2UgaXRzIGFsZXJ0IGJhY2sgdG8gdGhlIGZlZWQgc28gdGhlIHBsYXllciBkb2Vzbid0IGxvc2UgdGhlIG15c3RlcnkgdW5mYWlybHkhXG4gICAgICBpZiAob2JzLnN0YXR1cyA9PT0gJ29ic2VydmluZycgJiYgb2JzLmFjdGl2ZUFsZXJ0SWQpIHtcbiAgICAgICAgY29uc3QgYWxlcnQgPSB0aGlzLmFsZXJ0cy5maW5kKChhKSA9PiBhLmlkID09PSBvYnMuYWN0aXZlQWxlcnRJZCk7XG4gICAgICAgIGlmIChhbGVydCkge1xuICAgICAgICAgIGFsZXJ0LmFzc2lnbmVkID0gZmFsc2U7XG4gICAgICAgICAgYWxlcnQudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KGFsZXJ0LnRpbWVSZW1haW5pbmcsIDIwKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBvYnMuc3RhdHVzID0gJ2JsaW5kZWQnO1xuICAgICAgb2JzLmFjdGl2ZUFsZXJ0SWQgPSBudWxsO1xuICAgICAgb2JzLmFjdGl2ZU15c3RlcnlJZCA9IG51bGw7XG4gICAgICBvYnMucHJvZ3Jlc3MgPSAwO1xuICAgICAgb2JzLnJlcGFpclByb2dyZXNzID0gMDtcbiAgICAgIGJsaW5kZWRJZHMucHVzaChpZCk7XG4gICAgfVxuXG4gICAgaWYgKGJsaW5kZWRJZHMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5lbWl0KCdzb2xhckZsYXJlJywgYmxpbmRlZElkcyk7XG4gICAgICB0aGlzLmVtaXRGZWVkYmFjaygnU09MQVIgRkxBUkUhIE9QVElDQUwvSVIgQkxJTkRFRCcsICcjZjg3MTcxJyk7XG4gICAgICB0aGlzLnNob3dDb25jZXB0KCdzb2xhcl9mbGFyZScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25SYW5kb21NeXN0ZXJ5KCk6IHZvaWQge1xuICAgIC8vIFByZWZlciB0ZW1wbGF0ZXMgbm90IGN1cnJlbnRseSBhY3RpdmVcbiAgICBjb25zdCBhY3RpdmVJZHMgPSBuZXcgU2V0KEFycmF5LmZyb20odGhpcy5hY3RpdmVNeXN0ZXJpZXMudmFsdWVzKCkpLm1hcCgobSkgPT4gbS50ZW1wbGF0ZUlkKSk7XG4gICAgY29uc3QgcG9vbCA9IE1ZU1RFUllfVEVNUExBVEVTLmZpbHRlcigodCkgPT4gIWFjdGl2ZUlkcy5oYXModC5pZCkpO1xuICAgIGNvbnN0IGNob2ljZXMgPSBwb29sLmxlbmd0aCA+IDAgPyBwb29sIDogTVlTVEVSWV9URU1QTEFURVM7XG4gICAgY29uc3QgdGVtcGxhdGUgPSBjaG9pY2VzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNob2ljZXMubGVuZ3RoKV07XG4gICAgdGhpcy5zcGF3bk15c3RlcnlGcm9tVGVtcGxhdGUodGVtcGxhdGUsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25NeXN0ZXJ5RnJvbVRlbXBsYXRlKHRlbXBsYXRlOiAodHlwZW9mIE1ZU1RFUllfVEVNUExBVEVTKVtudW1iZXJdLCBpc1R1dG9yaWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgaW5zdGFuY2VJZCA9IGBteXN0XyR7dGhpcy5teXN0ZXJ5U2VxKyt9YDtcbiAgICBjb25zdCBmaXJzdFN0ZXAgPSB0ZW1wbGF0ZS5zdGVwc1swXTtcbiAgICBjb25zdCBteXN0ZXJ5OiBBY3RpdmVNeXN0ZXJ5ID0ge1xuICAgICAgaW5zdGFuY2VJZCxcbiAgICAgIHRlbXBsYXRlSWQ6IHRlbXBsYXRlLmlkLFxuICAgICAgbmFtZTogdGVtcGxhdGUubmFtZSxcbiAgICAgIHRvdGFsU3RlcHM6IHRlbXBsYXRlLnN0ZXBzLmxlbmd0aCxcbiAgICAgIGNvbXBsZXRlZFN0ZXBzOiAwLFxuICAgICAgbGlua2VkT2JzZXJ2YXRvcmllczogW10sXG4gICAgICByZXdhcmRIb3VyczogdGVtcGxhdGUucmV3YXJkSG91cnMsXG4gICAgICByZXdhcmRTY29yZTogdGVtcGxhdGUucmV3YXJkU2NvcmUsXG4gICAgfTtcbiAgICB0aGlzLmFjdGl2ZU15c3Rlcmllcy5zZXQoaW5zdGFuY2VJZCwgbXlzdGVyeSk7XG5cbiAgICBjb25zdCBhbGVydDogQ29zbWljQWxlcnQgPSB7XG4gICAgICBpZDogYGFsZXJ0XyR7dGhpcy5hbGVydFNlcSsrfWAsXG4gICAgICBteXN0ZXJ5SW5zdGFuY2VJZDogaW5zdGFuY2VJZCxcbiAgICAgIG15c3RlcnlUZW1wbGF0ZUlkOiB0ZW1wbGF0ZS5pZCxcbiAgICAgIG15c3RlcnlOYW1lOiB0ZW1wbGF0ZS5uYW1lLFxuICAgICAgc3RlcEluZGV4OiAwLFxuICAgICAgdG90YWxTdGVwczogdGVtcGxhdGUuc3RlcHMubGVuZ3RoLFxuICAgICAgdGFyZ2V0T2JzZXJ2YXRvcnk6IGZpcnN0U3RlcC5vYnNlcnZhdG9yeSxcbiAgICAgIGFsZXJ0VGl0bGU6IGZpcnN0U3RlcC5hbGVydFRpdGxlLFxuICAgICAgY2x1ZVRleHQ6IGZpcnN0U3RlcC5jbHVlVGV4dCxcbiAgICAgIGhvdXJDb3N0OiBmaXJzdFN0ZXAuaG91ckNvc3QsXG4gICAgICBzY2FuU2Vjb25kczogZmlyc3RTdGVwLnNjYW5TZWNvbmRzLFxuICAgICAgdGltZVJlbWFpbmluZzogaXNUdXRvcmlhbCA/IDk5IDogMzAsXG4gICAgICBtYXhUaW1lOiBpc1R1dG9yaWFsID8gOTkgOiAzMCxcbiAgICAgIGlzQ2hhaW5Gb2xsb3dVcDogZmFsc2UsXG4gICAgICBwcmV2aW91c09ic2VydmF0b3J5OiBudWxsLFxuICAgICAgYXNzaWduZWQ6IGZhbHNlLFxuICAgIH07XG4gICAgdGhpcy5hbGVydHMucHVzaChhbGVydCk7XG4gICAgdGhpcy5lbWl0KCdhbGVydFNwYXduZWQnLCBhbGVydCk7XG5cbiAgICBpZiAoZmlyc3RTdGVwLm9ic2VydmF0b3J5ID09PSAnbGlzYScgJiYgIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygnZ3Jhdml0YXRpb25hbF93YXZlcycpICYmICFpc1R1dG9yaWFsKSB7XG4gICAgICB0aGlzLnNob3dDb25jZXB0KCdncmF2aXRhdGlvbmFsX3dhdmVzJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0RlcGxldGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBhbnlPYnNlcnZpbmcgPSBPYmplY3QudmFsdWVzKHRoaXMub2JzZXJ2YXRvcmllcykuc29tZSgobykgPT4gby5zdGF0dXMgPT09ICdvYnNlcnZpbmcnKTtcbiAgICBjb25zdCBtaW5BbGVydENvc3QgPSB0aGlzLmFsZXJ0cy5yZWR1Y2UoXG4gICAgICAobWluLCBhKSA9PiAoIWEuYXNzaWduZWQgPyBNYXRoLm1pbihtaW4sIGEuaG91ckNvc3QpIDogbWluKSxcbiAgICAgIDMsXG4gICAgKTtcbiAgICBpZiAodGhpcy5ob3VycyA8IE1hdGgubWluKDMsIG1pbkFsZXJ0Q29zdCkgJiYgIWFueU9ic2VydmluZykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5wZXJzaXN0UHJvZmlsZSgpO1xuICAgICAgdGhpcy5lbWl0KCdnYW1lT3ZlcicsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlbWl0RmVlZGJhY2sodGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nLCBvYnNlcnZhdG9yeUlkPzogT2JzZXJ2YXRvcnlJZCk6IHZvaWQge1xuICAgIHRoaXMuZW1pdCgnZmVlZGJhY2snLCB7IHRleHQsIGNvbG9yLCBvYnNlcnZhdG9yeUlkIH0gc2F0aXNmaWVzIEZlZWRiYWNrQ2FsbG91dFBheWxvYWQpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgT0JTRVJWQVRPUklFUywgT0JTRVJWQVRPUllfTUFQIH0gZnJvbSAnLi4vZGF0YS9zY2llbmNlRGF0YSc7XG5pbXBvcnQgdHlwZSB7XG4gIENoYWluQ29tcGxldGVQYXlsb2FkLFxuICBGZWVkYmFja0NhbGxvdXRQYXlsb2FkLFxuICBHYW1lRW5naW5lLFxuICBSb3V0ZUV2ZW50UGF5bG9hZCxcbn0gZnJvbSAnLi4vZ2FtZUVuZ2luZSc7XG5pbXBvcnQgdHlwZSB7IE9ic2VydmF0b3J5SWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBPYnNlcnZhdG9yeU5vZGVWaXN1YWwge1xuICBpZDogT2JzZXJ2YXRvcnlJZDtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcmluZ0dmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBuYW1lVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN1YlRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzdGF0dXNCYWRnZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICBiYXNlWDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbiAgcHVsc2VQaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQmVhbUVmZmVjdCB7XG4gIGZyb21YOiBudW1iZXI7XG4gIGZyb21ZOiBudW1iZXI7XG4gIHRvWDogbnVtYmVyO1xuICB0b1k6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGlzQ2hhaW46IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBGbGFyZVdhdmUge1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWJTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgZW5naW5lITogR2FtZUVuZ2luZTtcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGh1YkdyaWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYmVhbUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjb3JlQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBjb3JlVGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY29yZVN1YlRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBub2RlczogTWFwPE9ic2VydmF0b3J5SWQsIE9ic2VydmF0b3J5Tm9kZVZpc3VhbD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgYmVhbXM6IEJlYW1FZmZlY3RbXSA9IFtdO1xuICBwcml2YXRlIGZsYXJlV2F2ZXM6IEZsYXJlV2F2ZVtdID0gW107XG4gIHByaXZhdGUgaHViQ2VudGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSBodWJDZW50ZXJZID0gMzYwO1xuICBwcml2YXRlIGh1YlJhZGl1cyA9IDIxMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBib3VuZFJlc2l6ZT86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZFJvdXRlZD86IChwYXlsb2FkOiBSb3V0ZUV2ZW50UGF5bG9hZCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZE15c3RlcnlTb2x2ZWQ/OiAocGF5bG9hZDogQ2hhaW5Db21wbGV0ZVBheWxvYWQpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRTb2xhckZsYXJlPzogKGJsaW5kZWRJZHM6IE9ic2VydmF0b3J5SWRbXSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZEZlZWRiYWNrPzogKHBheWxvYWQ6IEZlZWRiYWNrQ2FsbG91dFBheWxvYWQpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRTeW1wb3NpdW0/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnSHViU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmRFbmdpbmUoZW5naW5lOiBHYW1lRW5naW5lKTogdm9pZCB7XG4gICAgdGhpcy5lbmdpbmUgPSBlbmdpbmU7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RhcmZpZWxkX2h1YicsICdhc3NldHMvYmFja2dyb3VuZHMvc3RhcmZpZWxkX2h1Yi5wbmcnKTtcbiAgICBmb3IgKGNvbnN0IG9icyBvZiBPQlNFUlZBVE9SSUVTKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2Uob2JzLnNwcml0ZUtleSwgYGFzc2V0cy9zcHJpdGVzLyR7b2JzLnNwcml0ZUtleX0ucG5nYCk7XG4gICAgfVxuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMubm9kZXMuY2xlYXIoKTtcbiAgICB0aGlzLmJlYW1zID0gW107XG4gICAgdGhpcy5mbGFyZVdhdmVzID0gW107XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcblxuICAgIC8vIDEuIFN0YXJmaWVsZCBCYWNrZHJvcFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGFyZmllbGRfaHViJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIEh1YiBvcmJpdGFsIHJpbmdzICYgdGVsZW1ldHJ5IGdyYXBoaWNzIGxheWVyXG4gICAgdGhpcy5odWJHcmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmJlYW1HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuXG4gICAgLy8gMy4gQ2VudHJhbCBDb3NtaWMgTXlzdGVyeSBDb3JlXG4gICAgdGhpcy5jb3JlQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDUpO1xuICAgIHRoaXMuY29yZVRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtMTAsICdDT05TT1JUSVVNIEhVQicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNlMGYyZmUnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuY29yZVN1YlRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMTIsICc2IE9CU0VSVkFUT1JJRVMnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyM3ZGQzZmMnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuY29yZUNvbnRhaW5lci5hZGQoW3RoaXMuY29yZVRpdGxlVGV4dCwgdGhpcy5jb3JlU3ViVGV4dF0pO1xuXG4gICAgLy8gNC4gQ3JlYXRlIHRoZSA2IEZsYWdzaGlwIE9ic2VydmF0b3J5IE5vZGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBPQlNFUlZBVE9SSUVTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBjZmcgPSBPQlNFUlZBVE9SSUVTW2ldO1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEwKTtcbiAgICAgIGNvbnN0IHJpbmdHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgY2ZnLnNwcml0ZUtleSkuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnN0IG5hbWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgNTYsIGNmZy5uYW1lLnRvVXBwZXJDYXNlKCksIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg3LCAxNSwgMzQsIDAuODUpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDcsIHk6IDIgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb25zdCBzdWJUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgNzUsIGNmZy5zaWduYWxTaG9ydCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgY29sb3I6IGNmZy5jb2xvckhleCxcbiAgICAgICAgICBzdHJva2U6ICcjMDQwOTE1JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3Qgc3RhdHVzQmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtNTQsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyMwNjEwMWYnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmYmJmMjQnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUoMCwgMCwgMTIwLCAxMjApXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5lbmdpbmUpIHtcbiAgICAgICAgICB0aGlzLmVuZ2luZS5yb3V0ZVNlbGVjdGVkVG8oY2ZnLmlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgICAgICBzY2FsZVg6ICh0aGlzLm5vZGVzLmdldChjZmcuaWQpPy5iYXNlU2NhbGUgPz8gMC4zNCkgKiAxLjEsXG4gICAgICAgICAgc2NhbGVZOiAodGhpcy5ub2Rlcy5nZXQoY2ZnLmlkKT8uYmFzZVNjYWxlID8/IDAuMzQpICogMS4xLFxuICAgICAgICAgIGR1cmF0aW9uOiAxMjAsXG4gICAgICAgICAgZWFzZTogJ1NpbmUuZWFzZU91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLm5vZGVzLmdldChjZmcuaWQpO1xuICAgICAgICBpZiAoIW5vZGUpIHJldHVybjtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBzcHJpdGUsXG4gICAgICAgICAgc2NhbGVYOiBub2RlLmJhc2VTY2FsZSxcbiAgICAgICAgICBzY2FsZVk6IG5vZGUuYmFzZVNjYWxlLFxuICAgICAgICAgIGR1cmF0aW9uOiAxNDAsXG4gICAgICAgICAgZWFzZTogJ1NpbmUuZWFzZU91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW3JpbmdHZngsIHNwcml0ZSwgbmFtZVRleHQsIHN1YlRleHQsIHN0YXR1c0JhZGdlLCBoaXRab25lXSk7XG5cbiAgICAgIHRoaXMubm9kZXMuc2V0KGNmZy5pZCwge1xuICAgICAgICBpZDogY2ZnLmlkLFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgcmluZ0dmeCxcbiAgICAgICAgbmFtZVRleHQsXG4gICAgICAgIHN1YlRleHQsXG4gICAgICAgIHN0YXR1c0JhZGdlLFxuICAgICAgICBoaXRab25lLFxuICAgICAgICBiYXNlWDogMCxcbiAgICAgICAgYmFzZVk6IDAsXG4gICAgICAgIGJhc2VTY2FsZTogMC4zNCxcbiAgICAgICAgcHVsc2VQaGFzZTogaSAqIDEuMDUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyA1LiBJbml0aWFsIHJlc3BvbnNpdmUgbGF5b3V0ICYgcmVzaXplIGxpc3RlbmVyXG4gICAgdGhpcy5sYXlvdXRIdWIodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuYm91bmRSZXNpemUgPSAoc2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRIdWIoc2l6ZS53aWR0aCwgc2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG5cbiAgICAvLyA2LiBCaW5kIEVuZ2luZSBWRlggZXZlbnRzXG4gICAgdGhpcy5iaW5kRW5naW5lRXZlbnRzKCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmJvdW5kUmVzaXplKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG4gICAgICB0aGlzLnVuYmluZEVuZ2luZUV2ZW50cygpO1xuICAgIH0pO1xuXG4gICAgLy8gTm90aWZ5IG1haW4gdGhhdCBQaGFzZXIgc2NlbmUgaXMgcmVhZHlcbiAgICB0aGlzLmdhbWUuZXZlbnRzLmVtaXQoJ2h1Yi1yZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRW5naW5lRXZlbnRzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5lbmdpbmUpIHJldHVybjtcblxuICAgIHRoaXMuYm91bmRSb3V0ZWQgPSAocGF5bG9hZDogUm91dGVFdmVudFBheWxvYWQpID0+IHtcbiAgICAgIGNvbnN0IHRhcmdldE5vZGUgPSB0aGlzLm5vZGVzLmdldChwYXlsb2FkLm9ic2VydmF0b3J5SWQpO1xuICAgICAgaWYgKCF0YXJnZXROb2RlKSByZXR1cm47XG4gICAgICBjb25zdCBjb2xvciA9IE9CU0VSVkFUT1JZX01BUFtwYXlsb2FkLm9ic2VydmF0b3J5SWRdLmNvbG9ySW50O1xuXG4gICAgICAvLyBFbmVyZ3kgYmVhbSBmcm9tIGNvcmUgdG8gb2JzZXJ2YXRvcnlcbiAgICAgIHRoaXMuYmVhbXMucHVzaCh7XG4gICAgICAgIGZyb21YOiB0aGlzLmh1YkNlbnRlclgsXG4gICAgICAgIGZyb21ZOiB0aGlzLmh1YkNlbnRlclksXG4gICAgICAgIHRvWDogdGFyZ2V0Tm9kZS5iYXNlWCxcbiAgICAgICAgdG9ZOiB0YXJnZXROb2RlLmJhc2VZLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgbGlmZTogMC45LFxuICAgICAgICBtYXhMaWZlOiAwLjksXG4gICAgICAgIGlzQ2hhaW46IGZhbHNlLFxuICAgICAgfSk7XG5cbiAgICAgIC8vIElmIHRoaXMgY29udGludWVzIGEgTXVsdGktTWVzc2VuZ2VyIENoYWluLCBhbHNvIGRyYXcgYSBnb2xkZW4gY2hhaW4gYXJjIGZyb20gcHJldmlvdXMgb2JzZXJ2YXRvcnkhXG4gICAgICBpZiAocGF5bG9hZC5wcmV2aW91c09ic2VydmF0b3J5KSB7XG4gICAgICAgIGNvbnN0IHByZXZOb2RlID0gdGhpcy5ub2Rlcy5nZXQocGF5bG9hZC5wcmV2aW91c09ic2VydmF0b3J5KTtcbiAgICAgICAgaWYgKHByZXZOb2RlKSB7XG4gICAgICAgICAgdGhpcy5iZWFtcy5wdXNoKHtcbiAgICAgICAgICAgIGZyb21YOiBwcmV2Tm9kZS5iYXNlWCxcbiAgICAgICAgICAgIGZyb21ZOiBwcmV2Tm9kZS5iYXNlWSxcbiAgICAgICAgICAgIHRvWDogdGFyZ2V0Tm9kZS5iYXNlWCxcbiAgICAgICAgICAgIHRvWTogdGFyZ2V0Tm9kZS5iYXNlWSxcbiAgICAgICAgICAgIGNvbG9yOiAweDM0ZDM5OSxcbiAgICAgICAgICAgIGxpZmU6IDEuNCxcbiAgICAgICAgICAgIG1heExpZmU6IDEuNCxcbiAgICAgICAgICAgIGlzQ2hhaW46IHRydWUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRhcmdldE5vZGUuYmFzZVgsIHRhcmdldE5vZGUuYmFzZVksIGNvbG9yLCAxMCk7XG4gICAgfTtcblxuICAgIHRoaXMuYm91bmRNeXN0ZXJ5U29sdmVkID0gKHBheWxvYWQ6IENoYWluQ29tcGxldGVQYXlsb2FkKSA9PiB7XG4gICAgICBjb25zdCBpZHMgPSBwYXlsb2FkLmxpbmtlZE9ic2VydmF0b3JpZXM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGlkcy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IHRoaXMubm9kZXMuZ2V0KGlkc1tpXSk7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVzLmdldChpZHNbaSArIDFdKTtcbiAgICAgICAgaWYgKGEgJiYgYikge1xuICAgICAgICAgIHRoaXMuYmVhbXMucHVzaCh7XG4gICAgICAgICAgICBmcm9tWDogYS5iYXNlWCxcbiAgICAgICAgICAgIGZyb21ZOiBhLmJhc2VZLFxuICAgICAgICAgICAgdG9YOiBiLmJhc2VYLFxuICAgICAgICAgICAgdG9ZOiBiLmJhc2VZLFxuICAgICAgICAgICAgY29sb3I6IDB4ZmJiZjI0LFxuICAgICAgICAgICAgbGlmZTogMS44LFxuICAgICAgICAgICAgbWF4TGlmZTogMS44LFxuICAgICAgICAgICAgaXNDaGFpbjogdHJ1ZSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMuaHViQ2VudGVyWCwgdGhpcy5odWJDZW50ZXJZLCAweGZiYmYyNCwgMTgpO1xuICAgIH07XG5cbiAgICB0aGlzLmJvdW5kU29sYXJGbGFyZSA9IChibGluZGVkSWRzOiBPYnNlcnZhdG9yeUlkW10pID0+IHtcbiAgICAgIHRoaXMuZmxhcmVXYXZlcy5wdXNoKHtcbiAgICAgICAgcmFkaXVzOiAyMCxcbiAgICAgICAgbWF4UmFkaXVzOiBNYXRoLm1heCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCkgKiAwLjg1LFxuICAgICAgICBhbHBoYTogMC45LFxuICAgICAgfSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyMjAsIDAuMDA1KTtcbiAgICAgIGZvciAoY29uc3QgaWQgb2YgYmxpbmRlZElkcykge1xuICAgICAgICBjb25zdCBub2RlID0gdGhpcy5ub2Rlcy5nZXQoaWQpO1xuICAgICAgICBpZiAobm9kZSkge1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChub2RlLmJhc2VYLCBub2RlLmJhc2VZLCAweGY4NzE3MSwgMTIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcblxuICAgIHRoaXMuYm91bmRTeW1wb3NpdW0gPSAoKSA9PiB7XG4gICAgICB0aGlzLnNwYXduQnVyc3QodGhpcy5odWJDZW50ZXJYLCB0aGlzLmh1YkNlbnRlclksIDB4ZmJiZjI0LCAyNCk7XG4gICAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5ub2Rlcy52YWx1ZXMoKSkge1xuICAgICAgICB0aGlzLnNwYXduQnVyc3Qobm9kZS5iYXNlWCwgbm9kZS5iYXNlWSwgMHgzOGJkZjgsIDgpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICB0aGlzLmJvdW5kRmVlZGJhY2sgPSAocGF5bG9hZDogRmVlZGJhY2tDYWxsb3V0UGF5bG9hZCkgPT4ge1xuICAgICAgY29uc3Qgbm9kZSA9IHBheWxvYWQub2JzZXJ2YXRvcnlJZCA/IHRoaXMubm9kZXMuZ2V0KHBheWxvYWQub2JzZXJ2YXRvcnlJZCkgOiBudWxsO1xuICAgICAgY29uc3QgeCA9IG5vZGUgPyBub2RlLmJhc2VYIDogdGhpcy5odWJDZW50ZXJYO1xuICAgICAgY29uc3QgeSA9IG5vZGUgPyBub2RlLmJhc2VZIC0gNDYgOiB0aGlzLmh1YkNlbnRlclkgLSA0MDtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoeCwgeSwgcGF5bG9hZC50ZXh0LCBwYXlsb2FkLmNvbG9yKTtcbiAgICB9O1xuXG4gICAgdGhpcy5lbmdpbmUub24oJ3JvdXRlZCcsIHRoaXMuYm91bmRSb3V0ZWQpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdteXN0ZXJ5U29sdmVkJywgdGhpcy5ib3VuZE15c3RlcnlTb2x2ZWQpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdzb2xhckZsYXJlJywgdGhpcy5ib3VuZFNvbGFyRmxhcmUpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdzeW1wb3NpdW1TdGFydCcsIHRoaXMuYm91bmRTeW1wb3NpdW0pO1xuICAgIHRoaXMuZW5naW5lLm9uKCdmZWVkYmFjaycsIHRoaXMuYm91bmRGZWVkYmFjayk7XG4gIH1cblxuICBwcml2YXRlIHVuYmluZEVuZ2luZUV2ZW50cygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZW5naW5lKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYm91bmRSb3V0ZWQpIHRoaXMuZW5naW5lLm9mZigncm91dGVkJywgdGhpcy5ib3VuZFJvdXRlZCk7XG4gICAgaWYgKHRoaXMuYm91bmRNeXN0ZXJ5U29sdmVkKSB0aGlzLmVuZ2luZS5vZmYoJ215c3RlcnlTb2x2ZWQnLCB0aGlzLmJvdW5kTXlzdGVyeVNvbHZlZCk7XG4gICAgaWYgKHRoaXMuYm91bmRTb2xhckZsYXJlKSB0aGlzLmVuZ2luZS5vZmYoJ3NvbGFyRmxhcmUnLCB0aGlzLmJvdW5kU29sYXJGbGFyZSk7XG4gICAgaWYgKHRoaXMuYm91bmRTeW1wb3NpdW0pIHRoaXMuZW5naW5lLm9mZignc3ltcG9zaXVtU3RhcnQnLCB0aGlzLmJvdW5kU3ltcG9zaXVtKTtcbiAgICBpZiAodGhpcy5ib3VuZEZlZWRiYWNrKSB0aGlzLmVuZ2luZS5vZmYoJ2ZlZWRiYWNrJywgdGhpcy5ib3VuZEZlZWRiYWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0SHViKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnSW1hZ2UpIHJldHVybjtcblxuICAgIC8vIENvdmVyIHN0YXJmaWVsZCBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgod2lkdGggLyB0aGlzLmJnSW1hZ2Uud2lkdGgsIGhlaWdodCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGhlaWdodCA+IHdpZHRoICYmIHdpZHRoIDwgNzAwO1xuICAgIGNvbnN0IGlzU2hvcnRMYW5kc2NhcGUgPSBoZWlnaHQgPCA0NDA7XG5cbiAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgLy8gVG9wIEhVRCAofjEwNHB4KSArIEJvdHRvbSBBbGVydCBEcmF3ZXIgKH4zMiUgaGVpZ2h0KSAtPiBwbGFjZSBodWIgY2xlYW5seSBpbiB1cHBlci1taWRkbGUgb3BlbiBjYW52YXNcbiAgICAgIGNvbnN0IHRvcFNhZmUgPSAxMTA7XG4gICAgICBjb25zdCBib3R0b21TYWZlID0gaGVpZ2h0ICogMC4zNztcbiAgICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDIxMCwgaGVpZ2h0IC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuICAgICAgdGhpcy5odWJDZW50ZXJYID0gd2lkdGggKiAwLjU7XG4gICAgICB0aGlzLmh1YkNlbnRlclkgPSB0b3BTYWZlICsgYXZhaWxIICogMC40NjtcbiAgICAgIHRoaXMuaHViUmFkaXVzID0gTWF0aC5taW4od2lkdGggKiAwLjMyLCBhdmFpbEggKiAwLjMzLCAxMzYpO1xuICAgIH0gZWxzZSBpZiAoaXNTaG9ydExhbmRzY2FwZSkge1xuICAgICAgLy8gQ29tcGFjdCBsYW5kc2NhcGUgcGhvbmUgKDg0NHgzOTApXG4gICAgICBjb25zdCBsZWZ0UGFuZWxXID0gMjM2O1xuICAgICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjYwLCB3aWR0aCAtIGxlZnRQYW5lbFcgLSAyNCk7XG4gICAgICB0aGlzLmh1YkNlbnRlclggPSBsZWZ0UGFuZWxXICsgYXZhaWxXICogMC41MjtcbiAgICAgIHRoaXMuaHViQ2VudGVyWSA9IGhlaWdodCAqIDAuNDU7XG4gICAgICB0aGlzLmh1YlJhZGl1cyA9IE1hdGgubWluKGF2YWlsVyAqIDAuMjgsIGhlaWdodCAqIDAuMjUsIDk2KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRGVza3RvcCAmIGVkaXRvciBwYW5lIChvZmZzZXQgc2xpZ2h0bHkgcmlnaHQgdG8gYmFsYW5jZSBsZWZ0IEFsZXJ0IEZlZWQgcGFuZWwsIGNsZWFyIG9mIGJvdHRvbSB0dXRvcmlhbCBiYW5uZXIpXG4gICAgICBjb25zdCBsZWZ0UGFuZWxXID0gd2lkdGggPCA4NjAgPyAyNDggOiAyOTY7XG4gICAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgzNjAsIHdpZHRoIC0gbGVmdFBhbmVsVyAtIDM2KTtcbiAgICAgIGNvbnN0IHRvcFNhZmUgPSA4MjtcbiAgICAgIGNvbnN0IGJvdHRvbVNhZmUgPSAxMjQ7XG4gICAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyODAsIGhlaWdodCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICAgIHRoaXMuaHViQ2VudGVyWCA9IGxlZnRQYW5lbFcgKyBhdmFpbFcgKiAwLjU7XG4gICAgICB0aGlzLmh1YkNlbnRlclkgPSB0b3BTYWZlICsgYXZhaWxIICogMC40ODtcbiAgICAgIHRoaXMuaHViUmFkaXVzID0gTWF0aC5taW4oYXZhaWxXICogMC4zMywgYXZhaWxIICogMC4zNiwgMTg4KTtcbiAgICB9XG5cbiAgICB0aGlzLmNvcmVDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5odWJDZW50ZXJYLCB0aGlzLmh1YkNlbnRlclkpO1xuXG4gICAgY29uc3Qgc3ByaXRlU2l6ZSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuaHViUmFkaXVzICogMC40NCwgNTQsIDk2KTtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSBzcHJpdGVTaXplIC8gMjU2O1xuICAgIGNvbnN0IGxhYmVsT2Zmc2V0ID0gc3ByaXRlU2l6ZSAqIDAuNTQgKyAxNDtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy5odWJSYWRpdXMgPCAxNTU7XG5cbiAgICBmb3IgKGNvbnN0IGNmZyBvZiBPQlNFUlZBVE9SSUVTKSB7XG4gICAgICBjb25zdCBub2RlID0gdGhpcy5ub2Rlcy5nZXQoY2ZnLmlkKTtcbiAgICAgIGlmICghbm9kZSkgY29udGludWU7XG4gICAgICBjb25zdCByYWQgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZChjZmcuaHViQW5nbGVEZWcpO1xuICAgICAgY29uc3QgbnggPSB0aGlzLmh1YkNlbnRlclggKyBNYXRoLmNvcyhyYWQpICogdGhpcy5odWJSYWRpdXM7XG4gICAgICBjb25zdCBueSA9IHRoaXMuaHViQ2VudGVyWSArIE1hdGguc2luKHJhZCkgKiB0aGlzLmh1YlJhZGl1cztcblxuICAgICAgbm9kZS5iYXNlWCA9IG54O1xuICAgICAgbm9kZS5iYXNlWSA9IG55O1xuICAgICAgbm9kZS5iYXNlU2NhbGUgPSBiYXNlU2NhbGU7XG4gICAgICBub2RlLmNvbnRhaW5lci5zZXRQb3NpdGlvbihueCwgbnkpO1xuICAgICAgbm9kZS5zcHJpdGUuc2V0U2NhbGUoYmFzZVNjYWxlKTtcbiAgICAgIG5vZGUubmFtZVRleHQuc2V0UG9zaXRpb24oMCwgbGFiZWxPZmZzZXQpLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcpO1xuICAgICAgbm9kZS5zdWJUZXh0XG4gICAgICAgIC5zZXRQb3NpdGlvbigwLCBsYWJlbE9mZnNldCArIChjb21wYWN0ID8gMTUgOiAxOCkpXG4gICAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzExcHgnKTtcbiAgICAgIG5vZGUuc3RhdHVzQmFkZ2Uuc2V0UG9zaXRpb24oMCwgLShzcHJpdGVTaXplICogMC41MiArIDEyKSk7XG4gICAgICBjb25zdCBoaXREaW0gPSBNYXRoLm1heCg4OCwgc3ByaXRlU2l6ZSArIDMyKTtcbiAgICAgIG5vZGUuaGl0Wm9uZS5zZXRTaXplKGhpdERpbSwgaGl0RGltKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdUZXh0KHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCB0ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwNDA5MTUnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMzApO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGxhYmVsLFxuICAgICAgeTogeSAtIDQ0LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogMTI1MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IGxhYmVsLmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgTWF0aC5yYW5kb20oKSAqIDAuMzU7XG4gICAgICBjb25zdCBkaXN0ID0gMjYgKyBNYXRoLnJhbmRvbSgpICogNDQ7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgMi41ICsgTWF0aC5yYW5kb20oKSAqIDIuNSwgY29sb3IsIDAuOTUpLnNldERlcHRoKDI1KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGRvdCxcbiAgICAgICAgeDogeCArIE1hdGguY29zKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgIHk6IHkgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0LFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgc2NhbGU6IDAuMixcbiAgICAgICAgZHVyYXRpb246IDQ1MCArIE1hdGgucmFuZG9tKCkgKiAzMDAsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBkb3QuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5lbmdpbmUpIHtcbiAgICAgIHRoaXMuZW5naW5lLnNpbShkdCk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3SHViQmFja2dyb3VuZFJpbmdzKCk7XG4gICAgdGhpcy51cGRhdGVPYnNlcnZhdG9yeVZpc3VhbHMoKTtcbiAgICB0aGlzLmRyYXdCZWFtc0FuZEZsYXJlcyhkdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIdWJCYWNrZ3JvdW5kUmluZ3MoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuaHViR3JpZEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBzeW1wQWN0aXZlID0gdGhpcy5lbmdpbmU/LnN5bXBvc2l1bUFjdGl2ZSA/PyBmYWxzZTtcbiAgICBjb25zdCByaW5nQ29sb3IgPSBzeW1wQWN0aXZlID8gMHhmYmJmMjQgOiAweDM4YmRmODtcbiAgICBjb25zdCBvdXRlckFscGhhID0gc3ltcEFjdGl2ZSA/IDAuMzYgOiAwLjE4O1xuXG4gICAgLy8gTWFpbiBoZXhhZ29uYWwgb3JiaXQgcmluZyBjb25uZWN0aW5nIHRoZSA2IG9ic2VydmF0b3JpZXNcbiAgICBnLmxpbmVTdHlsZShzeW1wQWN0aXZlID8gMi41IDogMS41LCByaW5nQ29sb3IsIG91dGVyQWxwaGEpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHRoaXMuaHViQ2VudGVyWCwgdGhpcy5odWJDZW50ZXJZLCB0aGlzLmh1YlJhZGl1cyk7XG5cbiAgICAvLyBJbm5lciByYWRhciByaW5nIGFyb3VuZCBjZW50cmFsIGNvcmVcbiAgICBjb25zdCBjb3JlUmFkaXVzID0gTWF0aC5tYXgoNDQsIHRoaXMuaHViUmFkaXVzICogMC4zMik7XG4gICAgZy5saW5lU3R5bGUoMS41LCByaW5nQ29sb3IsIHN5bXBBY3RpdmUgPyAwLjU1IDogMC4zKTtcbiAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmh1YkNlbnRlclgsIHRoaXMuaHViQ2VudGVyWSwgY29yZVJhZGl1cyk7XG5cbiAgICAvLyBTdWJ0bGUgcHVsc2luZyBjb3JlIGZpbGxcbiAgICBjb25zdCBwdWxzZSA9IDAuMDggKyAwLjA0ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi40KTtcbiAgICBnLmZpbGxTdHlsZShzeW1wQWN0aXZlID8gMHhmYmJmMjQgOiAweDBlYTVlOSwgc3ltcEFjdGl2ZSA/IHB1bHNlICsgMC4wNyA6IHB1bHNlKTtcbiAgICBnLmZpbGxDaXJjbGUodGhpcy5odWJDZW50ZXJYLCB0aGlzLmh1YkNlbnRlclksIGNvcmVSYWRpdXMgLSA0KTtcblxuICAgIC8vIFN1YnRsZSByYWRpYWwgc3Bva2VzIGZyb20gY29yZSB0byBlYWNoIG9ic2VydmF0b3J5XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGNmZyA9IE9CU0VSVkFUT1JZX01BUFtub2RlLmlkXTtcbiAgICAgIGNvbnN0IHJ1bnRpbWUgPSB0aGlzLmVuZ2luZT8ub2JzZXJ2YXRvcmllc1tub2RlLmlkXTtcbiAgICAgIGNvbnN0IGlzQWN0aXZlID0gcnVudGltZT8uc3RhdHVzID09PSAnb2JzZXJ2aW5nJztcbiAgICAgIGcubGluZVN0eWxlKFxuICAgICAgICBpc0FjdGl2ZSA/IDIuMiA6IDEsXG4gICAgICAgIGlzQWN0aXZlID8gY2ZnLmNvbG9ySW50IDogcmluZ0NvbG9yLFxuICAgICAgICBpc0FjdGl2ZSA/IDAuNTUgOiAwLjExLFxuICAgICAgKTtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5odWJDZW50ZXJYLCB0aGlzLmh1YkNlbnRlclksIG5vZGUuYmFzZVgsIG5vZGUuYmFzZVkpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBjZW50cmFsIGNvcmUgc3RhdHVzIHRleHRcbiAgICBpZiAodGhpcy5lbmdpbmUpIHtcbiAgICAgIGlmICh0aGlzLmVuZ2luZS5zeW1wb3NpdW1BY3RpdmUpIHtcbiAgICAgICAgdGhpcy5jb3JlVGl0bGVUZXh0LnNldFRleHQoJ1NZTVBPU0lVTSAyXHUwMEQ3Jyk7XG4gICAgICAgIHRoaXMuY29yZVRpdGxlVGV4dC5zZXRDb2xvcignI2ZkZTA0NycpO1xuICAgICAgICB0aGlzLmNvcmVTdWJUZXh0LnNldFRleHQoYCR7TWF0aC5jZWlsKHRoaXMuZW5naW5lLnN5bXBvc2l1bVRpbWVMZWZ0KX1zIEJPT1NUYCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZW5naW5lLmZsYXJlV2FybmluZ1RpbWUgPiAwKSB7XG4gICAgICAgIHRoaXMuY29yZVRpdGxlVGV4dC5zZXRUZXh0KCdGTEFSRSBBTEVSVCEnKTtcbiAgICAgICAgdGhpcy5jb3JlVGl0bGVUZXh0LnNldENvbG9yKCcjZjg3MTcxJyk7XG4gICAgICAgIHRoaXMuY29yZVN1YlRleHQuc2V0VGV4dChgSU1QQUNUICR7TWF0aC5jZWlsKHRoaXMuZW5naW5lLmZsYXJlV2FybmluZ1RpbWUpfXNgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY29yZVRpdGxlVGV4dC5zZXRUZXh0KCdDT05TT1JUSVVNIEhVQicpO1xuICAgICAgICB0aGlzLmNvcmVUaXRsZVRleHQuc2V0Q29sb3IoJyNlMGYyZmUnKTtcbiAgICAgICAgY29uc3QgYWN0aXZlQ291bnQgPSB0aGlzLmVuZ2luZS5hY3RpdmVNeXN0ZXJpZXMuc2l6ZTtcbiAgICAgICAgdGhpcy5jb3JlU3ViVGV4dC5zZXRUZXh0KFxuICAgICAgICAgIGFjdGl2ZUNvdW50ID09PSAxID8gJzEgTVlTVEVSWSBMSVZFJyA6IGAke2FjdGl2ZUNvdW50fSBNWVNURVJJRVMgTElWRWAsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVPYnNlcnZhdG9yeVZpc3VhbHMoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmVuZ2luZSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc2VsZWN0ZWRBbGVydCA9IHRoaXMuZW5naW5lLmFsZXJ0cy5maW5kKFxuICAgICAgKGEpID0+IGEuaWQgPT09IHRoaXMuZW5naW5lLnNlbGVjdGVkQWxlcnRJZCAmJiAhYS5hc3NpZ25lZCxcbiAgICApO1xuXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGNmZyA9IE9CU0VSVkFUT1JZX01BUFtub2RlLmlkXTtcbiAgICAgIGNvbnN0IHJ1bnRpbWUgPSB0aGlzLmVuZ2luZS5vYnNlcnZhdG9yaWVzW25vZGUuaWRdO1xuICAgICAgY29uc3QgaXNUYXJnZXRNYXRjaCA9XG4gICAgICAgIHNlbGVjdGVkQWxlcnQgJiZcbiAgICAgICAgc2VsZWN0ZWRBbGVydC50YXJnZXRPYnNlcnZhdG9yeSA9PT0gbm9kZS5pZCAmJlxuICAgICAgICBydW50aW1lLnN0YXR1cyA9PT0gJ2lkbGUnO1xuXG4gICAgICAvLyBHZW50bGUgb3JiaXRhbCBib2JcbiAgICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjkgKyBub2RlLnB1bHNlUGhhc2UpICogMi41O1xuICAgICAgbm9kZS5jb250YWluZXIuc2V0UG9zaXRpb24obm9kZS5iYXNlWCwgbm9kZS5iYXNlWSArIGJvYlkpO1xuXG4gICAgICBjb25zdCBnID0gbm9kZS5yaW5nR2Z4O1xuICAgICAgZy5jbGVhcigpO1xuICAgICAgY29uc3QgcmluZ1IgPSBNYXRoLm1heCgzNiwgbm9kZS5iYXNlU2NhbGUgKiAyNTYgKiAwLjU2ICsgNik7XG5cbiAgICAgIC8vIERhcmsgY29udHJhc3QgYmFja2luZyBkaXNjIGJlaGluZCBzcHJpdGVcbiAgICAgIGcuZmlsbFN0eWxlKDB4MDYxMDI0LCAwLjcyKTtcbiAgICAgIGcuZmlsbENpcmNsZSgwLCAwLCByaW5nUik7XG5cbiAgICAgIGlmIChydW50aW1lLnN0YXR1cyA9PT0gJ2JsaW5kZWQnKSB7XG4gICAgICAgIC8vIEJsaW5kaW5nIHNvbGFyLWZsYXJlIGhhemFyZCBoYWxvXG4gICAgICAgIGNvbnN0IGZsYXNoID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA5KTtcbiAgICAgICAgZy5saW5lU3R5bGUoMywgMHhmODcxNzEsIGZsYXNoKTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUoMCwgMCwgcmluZ1IgKyAyKTtcbiAgICAgICAgbm9kZS5zcHJpdGUuc2V0VGludCgweGZmNzc1NSk7XG4gICAgICAgIG5vZGUuc3RhdHVzQmFkZ2VcbiAgICAgICAgICAuc2V0VGV4dCgnQkxJTkRFRCBcdTAwQjcgVEFQIFRPIFJFUEFJUicpXG4gICAgICAgICAgLnNldFN0eWxlKHsgYmFja2dyb3VuZENvbG9yOiAnI2VmNDQ0NCcsIGNvbG9yOiAnI2ZmZmZmZicgfSlcbiAgICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAocnVudGltZS5zdGF0dXMgPT09ICdyZXBhaXJpbmcnKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmYjkyM2MsIDAuNCk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKDAsIDAsIHJpbmdSKTtcbiAgICAgICAgLy8gUmVwYWlyIHByb2dyZXNzIGFyY1xuICAgICAgICBnLmxpbmVTdHlsZSg0LCAweGZiOTIzYywgMC45NSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcuYXJjKFxuICAgICAgICAgIDAsXG4gICAgICAgICAgMCxcbiAgICAgICAgICByaW5nUiArIDIsXG4gICAgICAgICAgLU1hdGguUEkgLyAyLFxuICAgICAgICAgIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogTWF0aC5taW4oMSwgcnVudGltZS5yZXBhaXJQcm9ncmVzcyksXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgICBub2RlLnNwcml0ZS5zZXRUaW50KDB4ZmRiYTc0KTtcbiAgICAgICAgbm9kZS5zdGF0dXNCYWRnZVxuICAgICAgICAgIC5zZXRUZXh0KGBSRVBBSVIgJHtNYXRoLnJvdW5kKHJ1bnRpbWUucmVwYWlyUHJvZ3Jlc3MgKiAxMDApfSVgKVxuICAgICAgICAgIC5zZXRTdHlsZSh7IGJhY2tncm91bmRDb2xvcjogJyNmNTllMGInLCBjb2xvcjogJyMwNjEwMWYnIH0pXG4gICAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKHJ1bnRpbWUuc3RhdHVzID09PSAnb2JzZXJ2aW5nJykge1xuICAgICAgICBnLmxpbmVTdHlsZSgyLCBjZmcuY29sb3JJbnQsIDAuMzUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZSgwLCAwLCByaW5nUik7XG4gICAgICAgIC8vIEFjdGl2ZSBkYXRhLWNvbGxlY3Rpb24gYXJjXG4gICAgICAgIGcubGluZVN0eWxlKDQuNSwgY2ZnLmNvbG9ySW50LCAxKTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5hcmMoXG4gICAgICAgICAgMCxcbiAgICAgICAgICAwLFxuICAgICAgICAgIHJpbmdSICsgMixcbiAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBNYXRoLm1pbigxLCBydW50aW1lLnByb2dyZXNzKSxcbiAgICAgICAgICBmYWxzZSxcbiAgICAgICAgKTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICAgIG5vZGUuc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgICBub2RlLnN0YXR1c0JhZGdlXG4gICAgICAgICAgLnNldFRleHQoYFNDQU5OSU5HICR7TWF0aC5yb3VuZChydW50aW1lLnByb2dyZXNzICogMTAwKX0lYClcbiAgICAgICAgICAuc2V0U3R5bGUoeyBiYWNrZ3JvdW5kQ29sb3I6IGNmZy5jb2xvckhleCwgY29sb3I6ICcjMDYxMDFmJyB9KVxuICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gSWRsZSBcdTIwMTQgcHVsc2UgYnJpZ2h0bHkgd2hlbiBtYXRjaGluZyB0aGUgY3VycmVudGx5IHNlbGVjdGVkIGFsZXJ0IVxuICAgICAgICBub2RlLnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgICAgaWYgKGlzVGFyZ2V0TWF0Y2gpIHtcbiAgICAgICAgICBjb25zdCBwdWxzZVIgPSByaW5nUiArIDQgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA2LjUpICogNDtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgzLjUsIDB4ZmJiZjI0LCAwLjkyKTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZSgwLCAwLCBwdWxzZVIpO1xuICAgICAgICAgIGcubGluZVN0eWxlKDIsIGNmZy5jb2xvckludCwgMC45KTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZSgwLCAwLCByaW5nUik7XG4gICAgICAgICAgbm9kZS5zdGF0dXNCYWRnZVxuICAgICAgICAgICAgLnNldFRleHQoJ01BVENIIFx1MDBCNyBST1VURSBIRVJFJylcbiAgICAgICAgICAgIC5zZXRTdHlsZSh7IGJhY2tncm91bmRDb2xvcjogJyNmYmJmMjQnLCBjb2xvcjogJyMwNjEwMWYnIH0pXG4gICAgICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLCBjZmcuY29sb3JJbnQsIDAuNDUpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKDAsIDAsIHJpbmdSKTtcbiAgICAgICAgICBub2RlLnN0YXR1c0JhZGdlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVhbXNBbmRGbGFyZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmJlYW1HZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gVXBkYXRlICYgcmVuZGVyIHRlbGVtZXRyeSBiZWFtc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmJlYW1zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5iZWFtc1tpXTtcbiAgICAgIGIubGlmZSAtPSBkdDtcbiAgICAgIGlmIChiLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLmJlYW1zLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWluKDEsIGIubGlmZSAvIGIubWF4TGlmZSk7XG4gICAgICBnLmxpbmVTdHlsZShiLmlzQ2hhaW4gPyA1IDogMy41LCBiLmNvbG9yLCBhbHBoYSAqIDAuODUpO1xuICAgICAgZy5saW5lQmV0d2VlbihiLmZyb21YLCBiLmZyb21ZLCBiLnRvWCwgYi50b1kpO1xuXG4gICAgICAvLyBNb3ZpbmcgZW5lcmd5IHBhY2tldCBkb3QgYWxvbmcgYmVhbVxuICAgICAgY29uc3QgdCA9IDEgLSBiLmxpZmUgLyBiLm1heExpZmU7XG4gICAgICBjb25zdCBweCA9IFBoYXNlci5NYXRoLkxpbmVhcihiLmZyb21YLCBiLnRvWCwgdCk7XG4gICAgICBjb25zdCBweSA9IFBoYXNlci5NYXRoLkxpbmVhcihiLmZyb21ZLCBiLnRvWSwgdCk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgYWxwaGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgYi5pc0NoYWluID8gNS41IDogNCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlICYgcmVuZGVyIGV4cGFuZGluZyBTb2xhciBGbGFyZSB3YXZlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsYXJlV2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHcgPSB0aGlzLmZsYXJlV2F2ZXNbaV07XG4gICAgICB3LnJhZGl1cyArPSBkdCAqIDc2MDtcbiAgICAgIHcuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gdy5yYWRpdXMgLyB3Lm1heFJhZGl1cyk7XG4gICAgICBpZiAody5hbHBoYSA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmxhcmVXYXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgZy5saW5lU3R5bGUoOCwgMHhmOTczMTYsIHcuYWxwaGEgKiAwLjc1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHRoaXMuaHViQ2VudGVyWCwgdGhpcy5odWJDZW50ZXJZLCB3LnJhZGl1cyk7XG4gICAgICBnLmxpbmVTdHlsZSgzLCAweGZlZjA4YSwgdy5hbHBoYSAqIDAuOSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmh1YkNlbnRlclgsIHRoaXMuaHViQ2VudGVyWSwgTWF0aC5tYXgoMTAsIHcucmFkaXVzIC0gMTApKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IE9CU0VSVkFUT1JJRVMsIE9CU0VSVkFUT1JZX01BUCB9IGZyb20gJy4uL2RhdGEvc2NpZW5jZURhdGEnO1xuaW1wb3J0IHR5cGUgeyBHYW1lRW5naW5lIH0gZnJvbSAnLi4vZ2FtZUVuZ2luZSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90LCBTY2llbmNlQ29uY2VwdENhcmQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBlbmdpbmU6IEdhbWVFbmdpbmU7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBtaWRkbGVIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlkZGxlLWh1ZCcpITtcbiAgcHJpdmF0ZSB0aXRsZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW1vZGFsJykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0JykhO1xuXG4gIHByaXZhdGUgaHVkSG91cnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhvdXJzJykhO1xuICBwcml2YXRlIGh1ZEhvdXJzRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaG91cnMtZmlsbCcpITtcbiAgcHJpdmF0ZSBodWRSYW5rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yYW5rJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBodWRTb2x2ZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNvbHZlZCcpITtcbiAgcHJpdmF0ZSBzeW1wRG90cyA9IFtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ltcC1kb3QtMCcpISxcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ltcC1kb3QtMScpISxcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ltcC1kb3QtMicpISxcbiAgXTtcbiAgcHJpdmF0ZSBzeW1wQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ltcC1iYWRnZScpITtcbiAgcHJpdmF0ZSBidG5HdWlkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBhbGVydENvdW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FsZXJ0LWNvdW50JykhO1xuICBwcml2YXRlIGFsZXJ0TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGVydC1saXN0JykhO1xuICBwcml2YXRlIGZsYXJlQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZsYXJlLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBtYWludFBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21haW50LXBhbmVsJykhO1xuICBwcml2YXRlIG1haW50TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYWludC1saXN0JykhO1xuXG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIHR1dFN0ZXBMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC1sYWJlbCcpITtcbiAgcHJpdmF0ZSB0dXRTdGVwVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC10ZXh0JykhO1xuICBwcml2YXRlIGJ0blNraXBUdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNraXAtdHV0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0RXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWV5ZWJyb3cnKSE7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29uY2VwdEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1ib2R5JykhO1xuICBwcml2YXRlIGNvbmNlcHRSZWFsd29ybGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1yZWFsd29ybGQnKSE7XG4gIHByaXZhdGUgYnRuQ29uY2VwdE9rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBndWlkZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLW1vZGFsJykhO1xuICBwcml2YXRlIGd1aWRlR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdndWlkZS1ncmlkJykhO1xuICBwcml2YXRlIGJ0bkd1aWRlQ2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnYW1lb3Zlck1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW1vZGFsJykhO1xuICBwcml2YXRlIGdvU3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zdW1tYXJ5JykhO1xuICBwcml2YXRlIGdvU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc2NvcmUnKSE7XG4gIHByaXZhdGUgZ29Tb2x2ZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc29sdmVkJykhO1xuICBwcml2YXRlIGdvQ2hhaW5zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWNoYWlucycpITtcbiAgcHJpdmF0ZSBnb1JhbmsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tcmFuaycpITtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0QWxlcnRTaWduYXR1cmUgPSAnJztcbiAgcHJpdmF0ZSBsYXN0TWFpbnRTaWduYXR1cmUgPSAnJztcblxuICBjb25zdHJ1Y3RvcihlbmdpbmU6IEdhbWVFbmdpbmUsIHNvdW5kOiBTb3VuZENvbnRyb2xsZXIpIHtcbiAgICB0aGlzLmVuZ2luZSA9IGVuZ2luZTtcbiAgICB0aGlzLnNvdW5kID0gc291bmQ7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICB0aGlzLnBvcHVsYXRlRmllbGRHdWlkZSgpO1xuICAgIHRoaXMuYmluZENvbnRyb2xzKCk7XG4gICAgdGhpcy5iaW5kRW5naW5lRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jTXV0ZUxhYmVsKCk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlRmllbGRHdWlkZSgpOiB2b2lkIHtcbiAgICB0aGlzLmd1aWRlR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IG9icyBvZiBPQlNFUlZBVE9SSUVTKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdndWlkZS1pdGVtJztcbiAgICAgIGNhcmQuc3R5bGUuYm9yZGVyQ29sb3IgPSBgJHtvYnMuY29sb3JIZXh9NTVgO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1pdGVtLWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImd1aWRlLWl0ZW0tbmFtZVwiIHN0eWxlPVwiY29sb3I6JHtvYnMuY29sb3JIZXh9XCI+JHtvYnMubmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ3YXZlLXRhZ1wiIHN0eWxlPVwiYmFja2dyb3VuZDoke29icy5jb2xvckhleH1cIj4ke29icy53YXZlbGVuZ3RoTGFiZWx9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHA+JHtvYnMucGxhaW5EZXNjcmlwdGlvbn08L3A+XG4gICAgICBgO1xuICAgICAgdGhpcy5ndWlkZUdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgY29uc3QgbGF1bmNoU2hpZnQgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5lbmdpbmUuc3RhcnRTaGlmdChmYWxzZSk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBsYXVuY2hTaGlmdCk7XG5cbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5nYW1lb3Zlck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbmdpbmUuc3RhcnRTaGlmdCh0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU2tpcFR1dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmVuZ2luZS5za2lwVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdE9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLmRpc21pc3NDb25jZXB0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZW5naW5lLnBhdXNlKCk7XG4gICAgICB0aGlzLmd1aWRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkd1aWRlQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5ndWlkZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbmdpbmUucmVzdW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzOiBFbnRlci9TcGFjZSBvbiB0aXRsZSBvciBjb25jZXB0IG1vZGFsLCAxLTQgdG8gc2VsZWN0IGFsZXJ0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGlmICh0aGlzLmVuZ2luZS5zY3JlZW4gPT09ICd0aXRsZScgJiYgIXRoaXMudGl0bGVNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIGxhdW5jaFNoaWZ0KCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5lbmdpbmUuYWN0aXZlQ29uY2VwdCkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMuZW5naW5lLmRpc21pc3NDb25jZXB0KCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmICF0aGlzLmd1aWRlTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICB0aGlzLmd1aWRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZW5naW5lLnJlc3VtZSgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRW5naW5lRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuZW5naW5lLm9uKCdzdGF0ZScsIChzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdGhpcy5yZW5kZXIoc25hcCkpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdhbGVydFNwYXduZWQnLCAoKSA9PiB0aGlzLnNvdW5kLnBsYXlBbGVydCgpKTtcbiAgICB0aGlzLmVuZ2luZS5vbigncm91dGVkJywgKCkgPT4gdGhpcy5zb3VuZC5wbGF5Um91dGUoKSk7XG4gICAgdGhpcy5lbmdpbmUub24oJ2NoYWluU3RlcCcsICgpID0+IHRoaXMuc291bmQucGxheUNoYWluKCkpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdteXN0ZXJ5U29sdmVkJywgKCkgPT4gdGhpcy5zb3VuZC5wbGF5TXlzdGVyeSgpKTtcbiAgICB0aGlzLmVuZ2luZS5vbignZmxhcmVXYXJuaW5nJywgKCkgPT4gdGhpcy5zb3VuZC5wbGF5RmxhcmUoKSk7XG4gICAgdGhpcy5lbmdpbmUub24oJ3NvbGFyRmxhcmUnLCAoKSA9PiB0aGlzLnNvdW5kLnBsYXlGbGFyZSgpKTtcbiAgICB0aGlzLmVuZ2luZS5vbigncmVwYWlyU3RhcnRlZCcsICgpID0+IHRoaXMuc291bmQucGxheUNsaWNrKCkpO1xuICAgIHRoaXMuZW5naW5lLm9uKCdyZXBhaXJDb21wbGV0ZScsICgpID0+IHRoaXMuc291bmQucGxheVJlcGFpcigpKTtcbiAgICB0aGlzLmVuZ2luZS5vbignc3ltcG9zaXVtU3RhcnQnLCAoKSA9PiB0aGlzLnNvdW5kLnBsYXlTeW1wb3NpdW0oKSk7XG4gICAgdGhpcy5lbmdpbmUub24oJ2Vycm9yU2Z4JywgKCkgPT4gdGhpcy5zb3VuZC5wbGF5RXJyb3IoKSk7XG5cbiAgICB0aGlzLmVuZ2luZS5vbignY29uY2VwdCcsIChjYXJkOiBTY2llbmNlQ29uY2VwdENhcmQgfCBudWxsKSA9PiB7XG4gICAgICBpZiAoIWNhcmQpIHtcbiAgICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuY29uY2VwdEV5ZWJyb3cudGV4dENvbnRlbnQgPSBjYXJkLmV5ZWJyb3c7XG4gICAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGNhcmQudGl0bGU7XG4gICAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gY2FyZC5ib2R5O1xuICAgICAgdGhpcy5jb25jZXB0UmVhbHdvcmxkLnRleHRDb250ZW50ID0gY2FyZC5yZWFsV29ybGQ7XG4gICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZW5naW5lLm9uKCdnYW1lT3ZlcicsIChzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4ge1xuICAgICAgdGhpcy5nb1Njb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgICAgdGhpcy5nb1NvbHZlZC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLm15c3Rlcmllc1NvbHZlZCk7XG4gICAgICB0aGlzLmdvQ2hhaW5zLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuY2hhaW5zQ29tcGxldGVkKTtcbiAgICAgIHRoaXMuZ29SYW5rLnRleHRDb250ZW50ID0gc25hcC5yYW5rO1xuICAgICAgdGhpcy5nb1N1bW1hcnkudGV4dENvbnRlbnQgPVxuICAgICAgICBzbmFwLm15c3Rlcmllc1NvbHZlZCA+IDBcbiAgICAgICAgICA/IGBHcmVhdCBjb29yZGluYXRpb24hIFlvdXIgZmxlZXQgY3JhY2tlZCAke3NuYXAubXlzdGVyaWVzU29sdmVkfSBjb3NtaWMgJHtcbiAgICAgICAgICAgICAgc25hcC5teXN0ZXJpZXNTb2x2ZWQgPT09IDEgPyAnbXlzdGVyeScgOiAnbXlzdGVyaWVzJ1xuICAgICAgICAgICAgfSBhY3Jvc3MgbXVsdGlwbGUgd2F2ZWxlbmd0aHMuYFxuICAgICAgICAgIDogJ1lvdXIgb2JzZXJ2YXRpb24taG91ciBidWRnZXQgcmFuIG91dC4gTGluayBtdWx0aS1tZXNzZW5nZXIgYWxlcnRzIGluIGNoYWlucyB0byBlYXJuIGhvdXJzIGJhY2shJztcbiAgICAgIHRoaXMuZ2FtZW92ZXJNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVMYWJlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKSA/ICdTRlggT2ZmJyA6ICdTRlggT24nO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHNuYXAuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICB0aGlzLm1pZGRsZUh1ZC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZUJlc3QudGV4dENvbnRlbnQgPVxuICAgICAgICBzbmFwLmhpZ2hTY29yZSA+IDBcbiAgICAgICAgICA/IGBCZXN0IFNoaWZ0OiAke3NuYXAuaGlnaFNjb3JlfSBwdHMgXHUwMEI3IEludGVyYWN0aXZlIFR1dG9yaWFsIEluY2x1ZGVkYFxuICAgICAgICAgIDogJ0ludGVyYWN0aXZlIFR1dG9yaWFsIEluY2x1ZGVkIFx1MDBCNyBLXHUyMDEzMTIgU3BhY2UgU2NpZW5jZSBTdHJhdGVneSc7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVG9wIEhVRCBjb3VudGVyc1xuICAgIHRoaXMuaHVkSG91cnMudGV4dENvbnRlbnQgPSBgJHtzbmFwLmhvdXJzLnRvRml4ZWQoMSl9IC8gJHtzbmFwLm1heEhvdXJzfWhgO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKHNuYXAuaG91cnMgLyBzbmFwLm1heEhvdXJzKSAqIDEwMCkpO1xuICAgIHRoaXMuaHVkSG91cnNGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuaHVkSG91cnNGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm4nLCBwY3QgPD0gNDAgJiYgcGN0ID4gMjApO1xuICAgIHRoaXMuaHVkSG91cnNGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2NyaXQnLCBwY3QgPD0gMjApO1xuXG4gICAgdGhpcy5odWRSYW5rLnRleHRDb250ZW50ID0gc25hcC5yYW5rO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgdGhpcy5odWRTb2x2ZWQudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5teXN0ZXJpZXNTb2x2ZWQpO1xuXG4gICAgLy8gU3ltcG9zaXVtIGRvdHMgJiBhY3RpdmUgYmFkZ2VcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgdGhpcy5zeW1wRG90c1tpXS5jbGFzc0xpc3QudG9nZ2xlKCdmaWxsZWQnLCBpIDwgc25hcC5zeW1wb3NpdW1Qcm9ncmVzcyB8fCBzbmFwLnN5bXBvc2l1bUFjdGl2ZSk7XG4gICAgfVxuICAgIGlmIChzbmFwLnN5bXBvc2l1bUFjdGl2ZSkge1xuICAgICAgdGhpcy5zeW1wQmFkZ2UuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN5bXBCYWRnZS50ZXh0Q29udGVudCA9IGAyXHUwMEQ3IFNQRUVEICR7c25hcC5zeW1wb3NpdW1UaW1lTGVmdH1zYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zeW1wQmFkZ2UuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gRmxhcmUgV2FybmluZyBiYW5uZXJcbiAgICBpZiAoc25hcC5mbGFyZVdhcm5pbmdUaW1lID4gMCkge1xuICAgICAgdGhpcy5mbGFyZUJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZmxhcmVCYW5uZXIudGV4dENvbnRlbnQgPSBgU09MQVIgRkxBUkUgSU4gJHtzbmFwLmZsYXJlV2FybmluZ1RpbWV9cyEgT3B0aWNhbCAmIElSIGF0IHJpc2sgKENoYW5kcmEgJiBMSVNBIGltbXVuZSlgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZsYXJlQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFR1dG9yaWFsIENvYWNoIEJhbm5lclxuICAgIGNvbnN0IHZlcmIgPSB0aGlzLmlzQ29hcnNlUG9pbnRlciA/ICdUYXAnIDogJ0NsaWNrJztcbiAgICBpZiAoc25hcC50dXRvcmlhbC5hY3RpdmUgJiYgaXNQbGF5aW5nKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgaWYgKHNuYXAudHV0b3JpYWwuc3RlcCA9PT0gMSkge1xuICAgICAgICB0aGlzLnR1dFN0ZXBMYWJlbC50ZXh0Q29udGVudCA9ICdJbnRlcmFjdGl2ZSBUdXRvcmlhbCBcdTAwQjcgU3RlcCAxIG9mIDMnO1xuICAgICAgICB0aGlzLnR1dFN0ZXBUZXh0LnRleHRDb250ZW50ID0gYCR7dmVyYn0gdGhlIGluY29taW5nIFwiU3VwZXJub3ZhIFNob2Nrd2F2ZVwiIGFsZXJ0IGluIHRoZSBDb3NtaWMgQWxlcnRzIHBhbmVsIHRvIGluc3BlY3QgaXRzIHdhdmVsZW5ndGguYDtcbiAgICAgIH0gZWxzZSBpZiAoc25hcC50dXRvcmlhbC5zdGVwID09PSAyKSB7XG4gICAgICAgIHRoaXMudHV0U3RlcExhYmVsLnRleHRDb250ZW50ID0gJ0ludGVyYWN0aXZlIFR1dG9yaWFsIFx1MDBCNyBTdGVwIDIgb2YgMyc7XG4gICAgICAgIHRoaXMudHV0U3RlcFRleHQudGV4dENvbnRlbnQgPSBgTm93ICR7dmVyYi50b0xvd2VyQ2FzZSgpfSB0aGUgZ2xvd2luZyBWRVJBIFJVQklOIG9ic2VydmF0b3J5IG9uIHRoZSBzdGFyLWh1YiB0byByb3V0ZSB0aGlzIHdpZGUtZmllbGQgc2t5IGFsZXJ0ICgtM2gpLmA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnR1dFN0ZXBMYWJlbC50ZXh0Q29udGVudCA9ICdJbnRlcmFjdGl2ZSBUdXRvcmlhbCBcdTAwQjcgU3RlcCAzIG9mIDMnO1xuICAgICAgICB0aGlzLnR1dFN0ZXBUZXh0LnRleHRDb250ZW50ID0gYEF3ZXNvbWUhIFdoZW4gVmVyYSBSdWJpbiBmaW5pc2hlcywgJHt2ZXJiLnRvTG93ZXJDYXNlKCl9IHRoZSBsaW5rZWQgZm9sbG93LXVwIGFsZXJ0IGFuZCByb3V0ZSBpdCB0byBIVUJCTEUgdG8gY29tcGxldGUgYSBNdWx0aS1NZXNzZW5nZXIgQ2hhaW4gKCsxMWgpIWA7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJBbGVydEZlZWQoc25hcCk7XG4gICAgdGhpcy5yZW5kZXJNYWludGVuYW5jZVF1ZXVlKHNuYXApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJBbGVydEZlZWQoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBvcGVuQWxlcnRzID0gdGhpcy5lbmdpbmUuYWxlcnRzLmZpbHRlcigoYSkgPT4gIWEuYXNzaWduZWQpO1xuICAgIHRoaXMuYWxlcnRDb3VudC50ZXh0Q29udGVudCA9IGAke29wZW5BbGVydHMubGVuZ3RofSBBY3RpdmVgO1xuXG4gICAgLy8gQnVpbGQgbGlnaHR3ZWlnaHQgc2lnbmF0dXJlIHRvIGF2b2lkIHVubmVjZXNzYXJ5IERPTSByZWJ1aWxkcyBldmVyeSBmcmFtZVxuICAgIGNvbnN0IHNpZyA9XG4gICAgICBvcGVuQWxlcnRzXG4gICAgICAgIC5tYXAoXG4gICAgICAgICAgKGEpID0+XG4gICAgICAgICAgICBgJHthLmlkfToke2EuaWQgPT09IHNuYXAuc2VsZWN0ZWRBbGVydElkID8gMSA6IDB9OiR7TWF0aC5mbG9vcihhLnRpbWVSZW1haW5pbmcpfWAsXG4gICAgICAgIClcbiAgICAgICAgLmpvaW4oJ3wnKSB8fCAnZW1wdHknO1xuXG4gICAgaWYgKHNpZyA9PT0gdGhpcy5sYXN0QWxlcnRTaWduYXR1cmUpIHJldHVybjtcbiAgICB0aGlzLmxhc3RBbGVydFNpZ25hdHVyZSA9IHNpZztcblxuICAgIGlmIChvcGVuQWxlcnRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5hbGVydExpc3QuaW5uZXJIVE1MID1cbiAgICAgICAgJzxkaXYgY2xhc3M9XCJlbXB0eS1mZWVkXCI+T2JzZXJ2YXRvcmllcyBzY2FubmluZ1x1MjAyNiBuZXcgY29zbWljIGFsZXJ0cyBpbmNvbWluZy48L2Rpdj4nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGZyYWcgPSBkb2N1bWVudC5jcmVhdGVEb2N1bWVudEZyYWdtZW50KCk7XG4gICAgZm9yIChjb25zdCBhbGVydCBvZiBvcGVuQWxlcnRzKSB7XG4gICAgICBjb25zdCBvYnMgPSBPQlNFUlZBVE9SWV9NQVBbYWxlcnQudGFyZ2V0T2JzZXJ2YXRvcnldO1xuICAgICAgY29uc3Qgc2VsZWN0ZWQgPSBhbGVydC5pZCA9PT0gc25hcC5zZWxlY3RlZEFsZXJ0SWQ7XG4gICAgICBjb25zdCB0aW1lclBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKGFsZXJ0LnRpbWVSZW1haW5pbmcgLyBhbGVydC5tYXhUaW1lKSAqIDEwMCkpO1xuICAgICAgY29uc3QgdXJnZW50ID0gYWxlcnQudGltZVJlbWFpbmluZyA8PSA4ICYmICFzbmFwLnR1dG9yaWFsLmFjdGl2ZTtcblxuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBhbGVydC1jYXJkJHtzZWxlY3RlZCA/ICcgc2VsZWN0ZWQnIDogJyd9JHthbGVydC5pc0NoYWluRm9sbG93VXAgPyAnIGNoYWluLWxpbmsnIDogJyd9YDtcbiAgICAgIGJ0bi5kYXRhc2V0LmFsZXJ0SWQgPSBhbGVydC5pZDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJhbGVydC10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIndhdmUtdGFnXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7b2JzLmNvbG9ySGV4fVwiPiR7b2JzLnNob3J0TmFtZX0gXHUwMEI3ICR7b2JzLnNpZ25hbFNob3J0fTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvc3QtdGFnXCI+LSR7YWxlcnQuaG91ckNvc3R9aDwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhbGVydC1teXN0ZXJ5XCI+JHthbGVydC5teXN0ZXJ5TmFtZX08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImFsZXJ0LWRlc2NcIj4ke2FsZXJ0LmFsZXJ0VGl0bGV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhbGVydC1mb290ZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIiR7YWxlcnQuaXNDaGFpbkZvbGxvd1VwID8gJ2NoYWluLWJhZGdlJyA6ICcnfVwiPlxuICAgICAgICAgICAgJHthbGVydC5pc0NoYWluRm9sbG93VXAgPyAnQ0hBSU4gTElOSycgOiAnTkVXIEFMRVJUJ30gXHUwMEI3IFN0ZXAgJHthbGVydC5zdGVwSW5kZXggKyAxfS8ke2FsZXJ0LnRvdGFsU3RlcHN9XG4gICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgIDxzcGFuPiR7c25hcC50dXRvcmlhbC5hY3RpdmUgJiYgc25hcC50dXRvcmlhbC5zdGVwIDwgMyA/ICdUVVRPUklBTCcgOiBgJHtNYXRoLmNlaWwoYWxlcnQudGltZVJlbWFpbmluZyl9c2B9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImFsZXJ0LXRpbWVyLXRyYWNrXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImFsZXJ0LXRpbWVyLWZpbGwke3VyZ2VudCA/ICcgdXJnZW50JyA6ICcnfVwiIHN0eWxlPVwid2lkdGg6JHt0aW1lclBjdH0lXCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5lbmdpbmUuc2VsZWN0QWxlcnQoYWxlcnQuaWQpO1xuICAgICAgfSk7XG4gICAgICBmcmFnLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgdGhpcy5hbGVydExpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5hbGVydExpc3QuYXBwZW5kQ2hpbGQoZnJhZyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1haW50ZW5hbmNlUXVldWUoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBhZmZlY3RlZCA9IE9CU0VSVkFUT1JJRVMubWFwKChjZmcpID0+ICh7XG4gICAgICBjZmcsXG4gICAgICBydDogdGhpcy5lbmdpbmUub2JzZXJ2YXRvcmllc1tjZmcuaWRdLFxuICAgIH0pKS5maWx0ZXIoKHsgcnQgfSkgPT4gcnQuc3RhdHVzID09PSAnYmxpbmRlZCcgfHwgcnQuc3RhdHVzID09PSAncmVwYWlyaW5nJyk7XG5cbiAgICBpZiAoYWZmZWN0ZWQubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLm1haW50UGFuZWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmxhc3RNYWludFNpZ25hdHVyZSA9ICcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMubWFpbnRQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBjb25zdCBzaWcgPSBhZmZlY3RlZFxuICAgICAgLm1hcChcbiAgICAgICAgKHsgY2ZnLCBydCB9KSA9PlxuICAgICAgICAgIGAke2NmZy5pZH06JHtydC5zdGF0dXN9OiR7TWF0aC5mbG9vcihydC5yZXBhaXJQcm9ncmVzcyAqIDIwKX06JHtzbmFwLmhvdXJzID49IDQgPyAxIDogMH1gLFxuICAgICAgKVxuICAgICAgLmpvaW4oJ3wnKTtcbiAgICBpZiAoc2lnID09PSB0aGlzLmxhc3RNYWludFNpZ25hdHVyZSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdE1haW50U2lnbmF0dXJlID0gc2lnO1xuXG4gICAgY29uc3QgZnJhZyA9IGRvY3VtZW50LmNyZWF0ZURvY3VtZW50RnJhZ21lbnQoKTtcbiAgICBmb3IgKGNvbnN0IHsgY2ZnLCBydCB9IG9mIGFmZmVjdGVkKSB7XG4gICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHJvdy5jbGFzc05hbWUgPSAnbWFpbnQtcm93JztcblxuICAgICAgaWYgKHJ0LnN0YXR1cyA9PT0gJ2JsaW5kZWQnKSB7XG4gICAgICAgIHJvdy5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYWludC1uYW1lXCI+JHtjZmcubmFtZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYWludC1zdGF0dXNcIj5CbGluZGVkIGJ5IFNvbGFyIEZsYXJlPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ3JlcGFpci1idG4nO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSAnUkVQQUlSICgtNGgpJztcbiAgICAgICAgYnRuLmRpc2FibGVkID0gc25hcC5ob3VycyA8IDQ7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmVuZ2luZS5yZXBhaXJPYnNlcnZhdG9yeShjZmcuaWQpO1xuICAgICAgICB9KTtcbiAgICAgICAgcm93LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHJ0LnJlcGFpclByb2dyZXNzICogMTAwKTtcbiAgICAgICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2IHN0eWxlPVwid2lkdGg6MTAwJTtcIj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47bWFyZ2luLWJvdHRvbTo0cHg7XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWFpbnQtbmFtZVwiPiR7Y2ZnLm5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1haW50LXN0YXR1c1wiPlJlc3RvcmluZyAke3BjdH0lPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItZmlsbCB3YXJuXCIgc3R5bGU9XCJ3aWR0aDoke3BjdH0lXCI+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH1cbiAgICAgIGZyYWcuYXBwZW5kQ2hpbGQocm93KTtcbiAgICB9XG5cbiAgICB0aGlzLm1haW50TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLm1haW50TGlzdC5hcHBlbmRDaGlsZChmcmFnKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdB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QUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxpQkFBaUI7QUFBQSxNQUNqQixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxtQkFBbUI7QUFBQSxNQUNuQixrQkFDRTtBQUFBLE1BQ0YsZUFDRTtBQUFBLE1BQ0YsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxpQkFBaUI7QUFBQSxNQUNqQixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxtQkFBbUI7QUFBQSxNQUNuQixrQkFDRTtBQUFBLE1BQ0YsZUFDRTtBQUFBLE1BQ0YsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxpQkFBaUI7QUFBQSxNQUNqQixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxtQkFBbUI7QUFBQSxNQUNuQixrQkFDRTtBQUFBLE1BQ0YsZUFDRTtBQUFBLE1BQ0YsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxpQkFBaUI7QUFBQSxNQUNqQixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxtQkFBbUI7QUFBQSxNQUNuQixrQkFDRTtBQUFBLE1BQ0YsZUFDRTtBQUFBLE1BQ0YsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxpQkFBaUI7QUFBQSxNQUNqQixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxtQkFBbUI7QUFBQSxNQUNuQixrQkFDRTtBQUFBLE1BQ0YsZUFDRTtBQUFBLE1BQ0YsYUFBYTtBQUFBLElBQ2Y7QUFBQSxFQUNGO0FBRU8sTUFBTSxrQkFDWCxjQUFjLE9BQU8sQ0FBQyxLQUFLLFFBQVE7QUFDakMsUUFBSSxJQUFJLEVBQUUsSUFBSTtBQUNkLFdBQU87QUFBQSxFQUNULEdBQUcsQ0FBQyxDQUE2QztBQUU1QyxNQUFNLG9CQUF1QztBQUFBLElBQ2xEO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsTUFDYixrQkFBa0I7QUFBQSxNQUNsQixPQUFPO0FBQUEsUUFDTDtBQUFBLFVBQ0UsYUFBYTtBQUFBLFVBQ2IsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxhQUFhO0FBQUEsVUFDYixZQUFZO0FBQUEsVUFDWixVQUFVO0FBQUEsVUFDVixVQUFVO0FBQUEsVUFDVixhQUFhO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsYUFBYTtBQUFBLE1BQ2Isa0JBQWtCO0FBQUEsTUFDbEIsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLGFBQWE7QUFBQSxVQUNiLFlBQVk7QUFBQSxVQUNaLFVBQVU7QUFBQSxVQUNWLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxRQUNmO0FBQUEsUUFDQTtBQUFBLFVBQ0UsYUFBYTtBQUFBLFVBQ2IsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxhQUFhO0FBQUEsVUFDYixZQUFZO0FBQUEsVUFDWixVQUFVO0FBQUEsVUFDVixVQUFVO0FBQUEsVUFDVixhQUFhO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsYUFBYTtBQUFBLE1BQ2Isa0JBQWtCO0FBQUEsTUFDbEIsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLGFBQWE7QUFBQSxVQUNiLFlBQVk7QUFBQSxVQUNaLFVBQVU7QUFBQSxVQUNWLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxRQUNmO0FBQUEsUUFDQTtBQUFBLFVBQ0UsYUFBYTtBQUFBLFVBQ2IsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxhQUFhO0FBQUEsVUFDYixZQUFZO0FBQUEsVUFDWixVQUFVO0FBQUEsVUFDVixVQUFVO0FBQUEsVUFDVixhQUFhO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsYUFBYTtBQUFBLE1BQ2Isa0JBQWtCO0FBQUEsTUFDbEIsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLGFBQWE7QUFBQSxVQUNiLFlBQVk7QUFBQSxVQUNaLFVBQVU7QUFBQSxVQUNWLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxRQUNmO0FBQUEsUUFDQTtBQUFBLFVBQ0UsYUFBYTtBQUFBLFVBQ2IsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxhQUFhO0FBQUEsVUFDYixZQUFZO0FBQUEsVUFDWixVQUFVO0FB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R0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBTyxJQUFJLEVBQUU7QUFBQSxRQUNmO0FBQ0EsWUFBSSxPQUFPLE9BQU8sWUFBWSxDQUFDO0FBQUEsTUFDakM7QUFBQSxNQUNBLFFBQVE7QUFDTixlQUFPLE1BQU07QUFBQSxNQUNmO0FBQUEsTUFDQSxTQUFTO0FBQ1AsZUFBTyxPQUFPO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFdBQVcsZUFBZSxPQUFPO0FBQy9CLGVBQU8sV0FBVyxZQUFZO0FBQUEsTUFDaEM7QUFBQSxNQUNBLFlBQVksU0FBd0I7QUFDbEMsZUFBTyxZQUFZLE9BQU87QUFBQSxNQUM1QjtBQUFBLE1BQ0EsZ0JBQWdCLE9BQXNCO0FBQ3BDLGVBQU8sT0FBTyxnQkFBZ0IsS0FBSztBQUFBLE1BQ3JDO0FBQUEsTUFDQSxrQkFBa0IsT0FBc0I7QUFDdEMsZUFBTyxPQUFPLGtCQUFrQixLQUFLO0FBQUEsTUFDdkM7QUFBQSxNQUNBLGlCQUFpQjtBQUNmLGVBQU8sZUFBZTtBQUFBLE1BQ3hCO0FBQUEsTUFDQSxtQkFBbUI7QUFDakIsZUFBTyxpQkFBaUI7QUFBQSxNQUMxQjtBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFHZCxTQUFLLE9BQU8sS0FBSyxTQUFTLE1BQU07QUFDOUIsWUFBTSxTQUFTLEtBQUs7QUFDcEIsVUFBSSxRQUFRO0FBQ1YsZUFBTyxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUNqRCxZQUFFLGVBQWU7QUFDakIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUNELGVBQU8saUJBQWlCLHdCQUF3QixNQUFNO0FBQ3BELGlCQUFPLE9BQU87QUFBQSxRQUNoQixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0YsQ0FBQztBQUFBLEVBQ0g7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
