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

  // ../tmp/pf-build-phaser-shim-966oHg/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-966oHg/phaser-global-shim.cjs"(exports, module) {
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
  var audio = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.72,
    muteStorageKey: "stellar_fate_scale_muted",
    defaultSfxMinGapMs: 45
  });
  var TRACKS = {
    bgm_space: "assets/audio/bgm_space.mp3",
    sfx_tick: "assets/audio/sfx_tick.wav",
    sfx_ui_click: "assets/audio/sfx_ui_click.wav",
    sfx_ignite: "assets/audio/sfx_ignite.wav",
    sfx_white_dwarf: "assets/audio/sfx_white_dwarf.wav",
    sfx_neutron_star: "assets/audio/sfx_neutron_star.wav",
    sfx_black_hole: "assets/audio/sfx_black_hole.wav",
    sfx_pair_instability: "assets/audio/sfx_pair_instability.wav",
    sfx_direct_collapse: "assets/audio/sfx_direct_collapse.wav",
    sfx_discovery: "assets/audio/sfx_discovery.wav",
    sfx_mission_complete: "assets/audio/sfx_mission_complete.wav"
  };
  var unlocked = false;
  var bgmStarted = false;
  async function preloadAudio() {
    await audio.load(TRACKS);
  }
  function unlockAndStartBgm() {
    if (!unlocked) {
      audio.unlock();
      unlocked = true;
    }
    if (!bgmStarted) {
      audio.playBgm("bgm_space", { loop: true, volume: 0.36, fadeMs: 900 });
      bgmStarted = true;
    }
  }
  function playSfx(key, opts) {
    if (!unlocked) return;
    audio.playSfx(key, opts);
  }
  function toggleAudioMute() {
    if (!unlocked) {
      audio.unlock();
      unlocked = true;
    }
    const muted = audio.toggleMute();
    if (!muted && !bgmStarted) {
      audio.playBgm("bgm_space", { loop: true, volume: 0.36, fadeMs: 600 });
      bgmStarted = true;
    }
    return muted;
  }
  function isAudioMuted() {
    return audio.isMuted();
  }

  // src/scenes/ObservatoryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/astrophysics.ts
  var MIN_MASS = 8;
  var MAX_MASS = 300;
  var REMNANT_ORDER = [
    "white_dwarf",
    "neutron_star",
    "black_hole",
    "pair_instability",
    "direct_collapse"
  ];
  var REMNANTS = {
    white_dwarf: {
      id: "white_dwarf",
      name: "White Dwarf",
      shortName: "White Dwarf",
      minMass: 8,
      maxMass: 9.9,
      massRangeLabel: "8 \u2013 9.9 M\u2609",
      colorHex: "#7ef9ff",
      colorInt: 8321535,
      secondaryColorHex: "#c4b5fd",
      secondaryColorInt: 12891645,
      spriteKey: "remnant_white_dwarf",
      iconPath: "assets/sprites/remnant_white_dwarf.png",
      sfxKey: "sfx_white_dwarf",
      leavesRemnant: true,
      tagline: "Gentle Planetary Nebula \u2022 Glowing Carbon-Oxygen Core",
      summary: "At the lower edge of massive stars, gravity is not strong enough to trigger a violent core collapse. Instead, the star sheds its outer gas layers into a glowing planetary nebula, leaving behind a hot, Earth-sized diamond-dense White Dwarf.",
      howItWorks: [
        "The star fuses hydrogen into helium, then helium into carbon and oxygen.",
        "Outer layers gently drift outward as a luminous teal-and-violet nebula shell.",
        "Quantum electron pressure halts gravity, leaving a glowing White Dwarf core."
      ],
      realWorldLink: "Over 95% of stars in our Milky Way\u2014including our own Sun in about 5 billion years\u2014will end their lives as glowing White Dwarfs.",
      glossary: [
        {
          term: "Solar Mass (M\u2609)",
          definition: "A unit of mass equal to the mass of our Sun\u2014about 333,000 times heavier than Earth."
        },
        {
          term: "Planetary Nebula",
          definition: "A glowing shell of gas puffed off by an aging star (not actually a planet!)."
        }
      ]
    },
    neutron_star: {
      id: "neutron_star",
      name: "Neutron Star",
      shortName: "Neutron Star",
      minMass: 10,
      maxMass: 19.9,
      massRangeLabel: "10 \u2013 19.9 M\u2609",
      colorHex: "#38bdf8",
      colorInt: 3718648,
      secondaryColorHex: "#22d3ee",
      secondaryColorInt: 2282478,
      spriteKey: "remnant_neutron_star",
      iconPath: "assets/sprites/remnant_neutron_star.png",
      sfxKey: "sfx_neutron_star",
      leavesRemnant: true,
      tagline: "Core-Collapse Supernova \u2022 Ultra-Dense Spinning Pulsar",
      summary: "Between 10 and 19.9 solar masses, the star builds an iron core that can no longer generate energy. The core collapses in a fraction of a second, rebounding in a brilliant supernova while crushing protons and electrons into a city-sized Neutron Star!",
      howItWorks: [
        "Nuclear fusion stops at iron, causing outward thermal pressure to vanish instantly.",
        "Gravity crushes the core to nuclear density, sending a supersonic shockwave outward.",
        "A spinning, super-magnetized Neutron Star (often a pulsar) remains at the center."
      ],
      realWorldLink: "A single teaspoon of Neutron Star material weighs about 4 billion tons on Earth! Astronomers detect spinning neutron stars as cosmic lighthouses called pulsars.",
      glossary: [
        {
          term: "Supernova",
          definition: "A titanic stellar explosion that can briefly outshine an entire galaxy."
        },
        {
          term: "Pulsar",
          definition: "A rapidly spinning neutron star that sweeps beams of radiation across space."
        }
      ]
    },
    black_hole: {
      id: "black_hole",
      name: "Core-Collapse Black Hole",
      shortName: "Black Hole",
      minMass: 20,
      maxMass: 139.9,
      massRangeLabel: "20 \u2013 139.9 M\u2609",
      colorHex: "#818cf8",
      colorInt: 8490232,
      secondaryColorHex: "#a855f7",
      secondaryColorInt: 11032055,
      spriteKey: "remnant_black_hole",
      iconPath: "assets/sprites/remnant_black_hole.png",
      sfxKey: "sfx_black_hole",
      leavesRemnant: true,
      tagline: "Massive Implosion \u2022 Event Horizon Remnant",
      summary: "Stars from 20 up to nearly 140 solar masses are so heavy that even neutron pressure cannot stop gravity. After a dramatic collapse, the core crushes down past its escape-velocity limit, forging a stellar-mass Black Hole.",
      howItWorks: [
        "The iron core collapses with unstoppable gravitational force.",
        "Not even tightly packed neutrons can hold back the crushing weight.",
        "Spacetime curves completely inward, forming an Event Horizon from which not even light escapes."
      ],
      realWorldLink: "Observatories like LIGO detect ripples in spacetime (gravitational waves) when two stellar-mass black holes spiral together and merge.",
      glossary: [
        {
          term: "Event Horizon",
          definition: "The boundary around a black hole where gravity is so strong that nothing\u2014not even light\u2014can escape."
        },
        {
          term: "Gravitational Waves",
          definition: "Tiny ripples in the fabric of space created by massive accelerating cosmic objects."
        }
      ]
    },
    pair_instability: {
      id: "pair_instability",
      name: "Pair-Instability Supernova",
      shortName: "Pair-Instability",
      minMass: 140,
      maxMass: 250,
      massRangeLabel: "140 \u2013 250 M\u2609",
      colorHex: "#fbbf24",
      colorInt: 16498468,
      secondaryColorHex: "#fb923c",
      secondaryColorInt: 16486972,
      spriteKey: "remnant_pair_instability",
      iconPath: "assets/sprites/remnant_pair_instability.png",
      sfxKey: "sfx_pair_instability",
      leavesRemnant: false,
      tagline: "COMPLETE OBLITERATION \u2022 ZERO REMNANT LEFT BEHIND!",
      summary: "Inside ultra-massive primordial stars (140\u2013250 M\u2609), core gamma-ray photons grow so energetic they spontaneously convert into electron-positron pairs! Outward light pressure plummets, the core contracts, and runaway oxygen fusion blows the ENTIRE star to smithereens\u2014leaving NOT EVEN A BLACK HOLE behind!",
      howItWorks: [
        "Core temperatures exceed 1 billion Kelvin; gamma-ray light supports the star against gravity.",
        "Photons spontaneously transform into matter-antimatter (electron + positron) pairs, stealing pressure.",
        "The core plunges inward, igniting explosive runaway oxygen fusion that vaporizes 100% of the star\u2014ZERO remnant!"
      ],
      realWorldLink: 'This exact "Pair-Instability Mass Gap" explains why gravitational-wave detectors see a mysterious gap in black hole sizes\u2014and these cosmic titans seeded the early universe with heavy elements!',
      glossary: [
        {
          term: "Electron-Positron Pairs",
          definition: "A particle of matter (electron) and its antimatter twin (positron) created straight from high-energy gamma-ray light."
        },
        {
          term: "Runaway Oxygen Fusion",
          definition: "An uncontrollable nuclear chain reaction where oxygen atoms fuse so fast the entire star detonates at once."
        }
      ]
    },
    direct_collapse: {
      id: "direct_collapse",
      name: "Direct-Collapse Black Hole",
      shortName: "Direct Collapse",
      minMass: 250.1,
      maxMass: 300,
      massRangeLabel: "250.1 \u2013 300 M\u2609",
      colorHex: "#f43f5e",
      colorInt: 16007006,
      secondaryColorHex: "#d946ef",
      secondaryColorInt: 14239471,
      spriteKey: "remnant_direct_collapse",
      iconPath: "assets/sprites/remnant_direct_collapse.png",
      sfxKey: "sfx_direct_collapse",
      leavesRemnant: true,
      tagline: "Too Massive to Explode \u2022 Instant Super-Heavy Black Hole",
      summary: "Above 250 solar masses, even runaway oxygen fusion cannot blow the star apart! High-energy photons actually tear heavy nuclei apart (photodisintegration), absorbing energy and letting gravity win instantly\u2014collapsing the entire titan straight into a massive Black Hole.",
      howItWorks: [
        "Gravity is so colossal that pair-instability collapse cannot be reversed by fusion.",
        "Ultra-hot gamma rays shatter atomic nuclei instead of heating the star, draining pressure.",
        "The star swallows itself directly into a super-heavy Black Hole with almost no explosion."
      ],
      realWorldLink: 'Astrophysicists using the James Webb Space Telescope think direct-collapse titans in the early universe may have acted as the "seeds" that grew into supermassive black holes at the centers of galaxies.',
      glossary: [
        {
          term: "Direct Collapse",
          definition: "When a giant star collapses straight into a black hole without rebounding in a bright supernova."
        },
        {
          term: "Primordial Star",
          definition: "One of the very first giant stars formed after the Big Bang, made almost entirely of hydrogen and helium."
        }
      ]
    }
  };
  var MISSIONS = [
    {
      id: 1,
      title: "Mission 1: Calibration Baseline",
      briefing: "Chart the lower stellar thresholds! Trigger 1 White Dwarf and 1 Neutron Star while staying within your 30 M\u2609 Solar Mass Budget.",
      budget: 30,
      quotas: [
        { remnantId: "white_dwarf", count: 1 },
        { remnantId: "neutron_star", count: 1 }
      ],
      hint: "Try dialing 8\u20139.9 M\u2609 for a White Dwarf and 10\u201319.9 M\u2609 for a Neutron Star."
    },
    {
      id: 2,
      title: "Mission 2: Across the Horizon",
      briefing: "Compare a spinning Neutron Star with a Core-Collapse Black Hole. Stay within a tight 40 M\u2609 budget!",
      budget: 40,
      quotas: [
        { remnantId: "neutron_star", count: 1 },
        { remnantId: "black_hole", count: 1 }
      ],
      hint: "Use ~10\u201312 M\u2609 for the Neutron Star so you have at least 20 M\u2609 left for the Black Hole!"
    },
    {
      id: 3,
      title: "Mission 3: The Zero-Remnant Window",
      briefing: "Find the elusive Pair-Instability zone where runaway oxygen fusion leaves ZERO remnant behind! Budget: 170 M\u2609.",
      budget: 170,
      quotas: [{ remnantId: "pair_instability", count: 1 }],
      hint: "Dial between 140 and 170 M\u2609 to enter the Pair-Instability threshold without exceeding your budget."
    },
    {
      id: 4,
      title: "Mission 4: Cosmic Alchemy Trio",
      briefing: "Prove your mastery of mass budgeting: trigger 1 Pair-Instability Supernova, 1 Neutron Star, and 1 White Dwarf in just 175 M\u2609!",
      budget: 175,
      quotas: [
        { remnantId: "pair_instability", count: 1 },
        { remnantId: "neutron_star", count: 1 },
        { remnantId: "white_dwarf", count: 1 }
      ],
      hint: "Stay close to each threshold floor: ~142 M\u2609 + ~11 M\u2609 + ~8.5 M\u2609 = 161.5 M\u2609!"
    },
    {
      id: 5,
      title: "Mission 5: Titan Spectrum Mastery",
      briefing: "Contrast the two ultra-massive fates: 1 Pair-Instability Obliteration and 1 Direct-Collapse Black Hole within 415 M\u2609!",
      budget: 415,
      quotas: [
        { remnantId: "pair_instability", count: 1 },
        { remnantId: "direct_collapse", count: 1 }
      ],
      hint: "Direct Collapse starts right above 250 M\u2609 (e.g., 255 M\u2609) and Pair-Instability starts at 140 M\u2609."
    }
  ];
  function clampMass(mass) {
    const clamped = Math.max(MIN_MASS, Math.min(MAX_MASS, mass));
    return Math.round(clamped * 10) / 10;
  }
  function getRemnantForMass(mass) {
    const m = clampMass(mass);
    if (m < 10) return REMNANTS.white_dwarf;
    if (m < 20) return REMNANTS.neutron_star;
    if (m < 140) return REMNANTS.black_hole;
    if (m <= 250) return REMNANTS.pair_instability;
    return REMNANTS.direct_collapse;
  }
  function getStarVisualProfile(mass) {
    const m = clampMass(mass);
    const norm = (m - MIN_MASS) / (MAX_MASS - MIN_MASS);
    const radiusPx = 26 + Math.pow(norm, 0.55) * 34;
    if (m < 10) {
      return {
        coreColor: 14743551,
        glowColor: 8321535,
        radiusPx,
        tempMK: Math.round(180 + (m - 8) * 60),
        pressureRatio: 0.54,
        instability: 0.08,
        balanceLabel: "Thermal Pressure Holds"
      };
    }
    if (m < 20) {
      return {
        coreColor: 14218239,
        glowColor: 3718648,
        radiusPx,
        tempMK: Math.round(450 + (m - 10) * 35),
        pressureRatio: 0.42,
        instability: 0.25,
        balanceLabel: "Iron Core Compression"
      };
    }
    if (m < 140) {
      return {
        coreColor: 14538494,
        glowColor: 8490232,
        radiusPx,
        tempMK: Math.round(800 + (m - 20) / 120 * 350),
        pressureRatio: 0.28,
        instability: 0.42,
        balanceLabel: "Gravity Overwhelms Core"
      };
    }
    if (m <= 250) {
      return {
        coreColor: 16775126,
        glowColor: 16498468,
        radiusPx,
        tempMK: Math.round(1250 + (m - 140) / 110 * 850),
        pressureRatio: 0.14,
        instability: 0.92,
        balanceLabel: "PAIR-INSTABILITY CRITICAL!"
      };
    }
    return {
      coreColor: 16770278,
      glowColor: 16007006,
      radiusPx,
      tempMK: Math.round(2200 + (m - 250) / 50 * 600),
      pressureRatio: 0.06,
      instability: 0.65,
      balanceLabel: "Total Gravitational Collapse"
    };
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameEvents = new eventemitter3_default();

  // src/scenes/ObservatoryScene.ts
  var ObservatoryScene = class extends import_phaser.default.Scene {
    bgImage;
    pedestalSprite;
    bgStarGfx;
    scaleGfx;
    starGfx;
    fxGfx;
    flashRect;
    remnantSprite;
    leftMassText;
    rightLabelText;
    statusPillGfx;
    statusText;
    zeroRemnantText;
    bgStars = [];
    particles = [];
    rings = [];
    // Layout coordinates
    cx = 640;
    pivotY = 310;
    beamHalfLen = 190;
    chainLen = 108;
    scaleFactor = 0.72;
    leftPanX = 450;
    leftPanY = 418;
    rightPanX = 830;
    rightPanY = 418;
    // Physics & simulation state
    mass = 12;
    mode = "mission";
    budgetRemaining = 30;
    budgetTotal = 30;
    tiltAngle = 0;
    tiltVel = 0;
    elapsed = 0;
    simPhase = "idle";
    simTimer = 0;
    activeSimMass = 12;
    activeRemnantId = "neutron_star";
    peakEmitted = false;
    completeEmitted = false;
    shakeTimer = 0;
    shakeIntensity = 0;
    flashAlpha = 0;
    flashColor = 16777215;
    remnantSpin = 0;
    pairFlashTimer = 0;
    // Bound event listeners for clean shutdown
    onMassChangeBound;
    onIgniteBound;
    onModeChangeBound;
    onResizeBound;
    constructor() {
      super("ObservatoryScene");
    }
    preload() {
      this.load.image("bg_cosmic", "assets/backgrounds/cosmic_observatory.png");
      this.load.image("scale_pedestal", "assets/sprites/scale_pedestal.png");
      this.load.image("remnant_white_dwarf", "assets/sprites/remnant_white_dwarf.png");
      this.load.image("remnant_neutron_star", "assets/sprites/remnant_neutron_star.png");
      this.load.image("remnant_black_hole", "assets/sprites/remnant_black_hole.png");
      this.load.image("remnant_pair_instability", "assets/sprites/remnant_pair_instability.png");
      this.load.image("remnant_direct_collapse", "assets/sprites/remnant_direct_collapse.png");
    }
    create() {
      this.particles = [];
      this.rings = [];
      this.mass = 12;
      this.simPhase = "idle";
      this.simTimer = 0;
      this.tiltAngle = 0;
      this.tiltVel = 0;
      this.elapsed = 0;
      this.shakeTimer = 0;
      this.flashAlpha = 0;
      this.bgImage = this.add.image(0, 0, "bg_cosmic").setOrigin(0.5).setDepth(0);
      this.bgStars = [];
      for (let i = 0; i < 65; i++) {
        this.bgStars.push({
          nx: Math.random(),
          ny: Math.random(),
          size: 0.8 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 2.2,
          alpha: 0.25 + Math.random() * 0.55
        });
      }
      this.bgStarGfx = this.add.graphics().setDepth(1);
      this.pedestalSprite = this.add.image(0, 0, "scale_pedestal").setOrigin(0.5, 0.5).setDepth(3);
      this.scaleGfx = this.add.graphics().setDepth(4);
      this.starGfx = this.add.graphics().setDepth(5);
      this.remnantSprite = this.add.image(0, 0, "remnant_white_dwarf").setOrigin(0.5).setDepth(6).setVisible(false);
      this.fxGfx = this.add.graphics().setDepth(8);
      this.leftMassText = this.add.text(0, 0, "12.0 M\u2609", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#e0f2fe",
        stroke: "#060c1f",
        strokeThickness: 4
      }).setOrigin(0.5, 0).setDepth(7);
      this.rightLabelText = this.add.text(0, 0, "GRAVITY PULL", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#93c5fd",
        stroke: "#060c1f",
        strokeThickness: 4,
        align: "center"
      }).setOrigin(0.5, 0).setDepth(7);
      this.statusPillGfx = this.add.graphics().setDepth(9);
      this.statusText = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "14px",
        fontStyle: "bold",
        color: "#fef3c7",
        stroke: "#050914",
        strokeThickness: 3
      }).setOrigin(0.5, 0.5).setDepth(10);
      this.zeroRemnantText = this.add.text(0, 0, "ZERO REMNANT\n100% OBLITERATED", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#fde68a",
        stroke: "#090d1f",
        strokeThickness: 5,
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(10).setVisible(false);
      this.flashRect = this.add.rectangle(0, 0, 1280, 720, 16777215, 0).setOrigin(0, 0).setDepth(12);
      this.layout(this.scale.width, this.scale.height);
      this.onResizeBound = (gameSize) => {
        if (!this.scene || !this.scene.isActive()) return;
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.onMassChangeBound = (newMass) => {
        this.setMass(newMass);
      };
      this.onIgniteBound = () => {
        this.triggerIgnition();
      };
      this.onModeChangeBound = (mode) => {
        this.mode = mode;
      };
      gameEvents.on("ui:mass-change", this.onMassChangeBound);
      gameEvents.on("ui:ignite", this.onIgniteBound);
      gameEvents.on("ui:mode-change", this.onModeChangeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) this.scale.off("resize", this.onResizeBound);
        if (this.onMassChangeBound) gameEvents.off("ui:mass-change", this.onMassChangeBound);
        if (this.onIgniteBound) gameEvents.off("ui:ignite", this.onIgniteBound);
        if (this.onModeChangeBound) gameEvents.off("ui:mode-change", this.onModeChangeBound);
      });
    }
    setBudgetContext(remaining, total, mode) {
      this.budgetRemaining = remaining;
      this.budgetTotal = total;
      this.mode = mode;
    }
    setMass(newMass) {
      this.mass = Math.max(MIN_MASS, Math.min(MAX_MASS, Math.round(newMass * 10) / 10));
      if (this.simPhase === "settled") {
        this.simPhase = "idle";
        this.remnantSprite.setVisible(false);
        this.zeroRemnantText.setVisible(false);
      }
    }
    getMass() {
      return this.mass;
    }
    getTiltAngle() {
      return this.tiltAngle;
    }
    isSimulating() {
      return this.simPhase === "charging" || this.simPhase === "burst";
    }
    resetToIdle() {
      this.simPhase = "idle";
      this.simTimer = 0;
      this.remnantSprite.setVisible(false);
      this.zeroRemnantText.setVisible(false);
      this.particles = [];
      this.rings = [];
    }
    triggerIgnition() {
      if (this.simPhase === "charging" || this.simPhase === "burst") return;
      this.activeSimMass = this.mass;
      const remnant = getRemnantForMass(this.activeSimMass);
      this.activeRemnantId = remnant.id;
      this.simPhase = "charging";
      this.simTimer = 0;
      this.peakEmitted = false;
      this.completeEmitted = false;
      this.remnantSprite.setVisible(false);
      this.zeroRemnantText.setVisible(false);
      playSfx("sfx_ignite", { volume: 0.7 });
      gameEvents.emit("sim:started", this.activeSimMass, this.activeRemnantId);
    }
    layout(w, h) {
      const safeW = Math.max(320, w);
      const safeH = Math.max(320, h);
      const isPortrait = safeH > safeW * 1.05;
      const isCompactH = safeH < 520;
      const bgScale = Math.max(safeW / 2048, safeH / 1024);
      this.bgImage.setPosition(safeW * 0.5, safeH * 0.5).setScale(bgScale);
      this.flashRect.setSize(safeW, safeH);
      const topReserve = isCompactH ? 92 : isPortrait ? 168 : 138;
      const bottomReserve = isCompactH ? 112 : isPortrait ? 196 : 158;
      const availH = Math.max(160, safeH - topReserve - bottomReserve);
      const playCenterY = topReserve + availH * 0.52;
      this.cx = safeW * 0.5;
      const maxScaleByH = availH / 410;
      const maxScaleByW = safeW / (isPortrait ? 520 : 680);
      this.scaleFactor = import_phaser.default.Math.Clamp(Math.min(maxScaleByH, maxScaleByW), 0.38, 0.92);
      const pedY = playCenterY + 38 * this.scaleFactor;
      this.pedestalSprite.setPosition(this.cx, pedY).setScale(this.scaleFactor);
      this.pivotY = pedY - 71 * this.scaleFactor;
      this.beamHalfLen = Math.min(safeW * 0.34, 240 * this.scaleFactor);
      this.chainLen = 112 * this.scaleFactor;
      const fontSizeMain = isCompactH ? "12px" : "14px";
      this.leftMassText.setFontSize(fontSizeMain);
      this.rightLabelText.setFontSize(isCompactH ? "11px" : "12px");
      this.statusText.setFontSize(isCompactH ? "12px" : "14px");
      this.zeroRemnantText.setFontSize(isCompactH ? "12px" : "14px");
    }
    stepSim(dt) {
      const safeDt = Math.min(Math.max(dt, 0), 0.05);
      this.elapsed += safeDt;
      this.remnantSpin += safeDt;
      const targetTilt = this.computeTargetTilt();
      const stiffness = 28;
      const damping = 7.2;
      const accel = (targetTilt - this.tiltAngle) * stiffness - this.tiltVel * damping;
      this.tiltVel += accel * safeDt;
      this.tiltAngle += this.tiltVel * safeDt;
      const profile = getStarVisualProfile(this.mass);
      let tremor = 0;
      if (this.simPhase === "charging") {
        tremor = Math.sin(this.elapsed * 55) * 0.035 * (this.simTimer / 0.65);
      } else if (this.simPhase === "idle" && profile.instability > 0.7) {
        tremor = Math.sin(this.elapsed * 26) * 0.012;
      }
      const displayAngle = this.tiltAngle + tremor;
      const cosA = Math.cos(displayAngle);
      const sinA = Math.sin(displayAngle);
      const leftTipX = this.cx - this.beamHalfLen * cosA;
      const leftTipY = this.pivotY - this.beamHalfLen * sinA;
      const rightTipX = this.cx + this.beamHalfLen * cosA;
      const rightTipY = this.pivotY + this.beamHalfLen * sinA;
      this.leftPanX = leftTipX;
      this.leftPanY = leftTipY + this.chainLen;
      this.rightPanX = rightTipX;
      this.rightPanY = rightTipY + this.chainLen;
      this.updateSimState(safeDt);
      if (this.simPhase === "idle" && this.mass >= 140 && this.mass <= 250) {
        this.pairFlashTimer -= safeDt;
        if (this.pairFlashTimer <= 0) {
          this.pairFlashTimer = 0.14;
          const a = Math.random() * Math.PI * 2;
          const r = (10 + Math.random() * 20) * this.scaleFactor;
          const sx = this.leftPanX + Math.cos(a) * r;
          const sy = this.leftPanY - 38 * this.scaleFactor + Math.sin(a) * r;
          this.particles.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * 35,
            vy: Math.sin(a) * 35,
            life: 0.35,
            maxLife: 0.35,
            size: 2.5,
            color: Math.random() > 0.5 ? 16498468 : 3718648,
            drag: 0.94
          });
        }
      }
      this.updateParticles(safeDt);
      this.updateRings(safeDt);
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - safeDt);
        const decay = this.shakeTimer / 0.5;
        const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
        const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
        this.cameras.main.setScroll(sx, sy);
      } else {
        this.cameras.main.setScroll(0, 0);
      }
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - safeDt * 1.9);
        this.flashRect.setFillStyle(this.flashColor, this.flashAlpha);
      }
      this.drawBgStars();
      this.drawScale(leftTipX, leftTipY, rightTipX, rightTipY, displayAngle);
      this.drawStarAndWeights();
      this.drawFx();
      this.updateLabelsAndRemnant();
    }
    computeTargetTilt() {
      if (this.simPhase === "settled") {
        const rem = REMNANTS[this.activeRemnantId];
        if (!rem.leavesRemnant) {
          return 0.24;
        }
        if (this.activeRemnantId === "white_dwarf") return 0.04;
        if (this.activeRemnantId === "neutron_star") return -0.06;
        if (this.activeRemnantId === "black_hole") return -0.18;
        return -0.27;
      }
      const norm = (this.mass - MIN_MASS) / (MAX_MASS - MIN_MASS);
      return 0.07 - norm * 0.34;
    }
    updateSimState(dt) {
      const starX = this.leftPanX;
      const starY = this.leftPanY - 40 * this.scaleFactor;
      if (this.simPhase === "charging") {
        this.simTimer += dt;
        if (Math.random() < 0.75) {
          const ang = Math.random() * Math.PI * 2;
          const dist = (65 + Math.random() * 55) * this.scaleFactor;
          const rem = REMNANTS[this.activeRemnantId];
          this.particles.push({
            x: starX + Math.cos(ang) * dist,
            y: starY + Math.sin(ang) * dist,
            vx: -Math.cos(ang) * 140 * this.scaleFactor,
            vy: -Math.sin(ang) * 140 * this.scaleFactor,
            life: 0.42,
            maxLife: 0.42,
            size: 2.8,
            color: Math.random() > 0.4 ? rem.colorInt : 16777215,
            drag: 0.98,
            inward: true,
            targetX: starX,
            targetY: starY
          });
        }
        if (this.simTimer >= 0.65) {
          this.simPhase = "burst";
          this.simTimer = 0;
          this.spawnDetonationVfx(starX, starY, this.activeRemnantId);
          if (!this.peakEmitted) {
            this.peakEmitted = true;
            gameEvents.emit("sim:peak", this.activeSimMass, this.activeRemnantId);
          }
        }
      } else if (this.simPhase === "burst") {
        this.simTimer += dt;
        if (this.simTimer >= 1.35) {
          this.simPhase = "settled";
          this.simTimer = 0;
          const rem = REMNANTS[this.activeRemnantId];
          if (rem.leavesRemnant) {
            this.remnantSprite.setTexture(rem.spriteKey).setVisible(true).setAlpha(1);
            this.zeroRemnantText.setVisible(false);
          } else {
            this.remnantSprite.setVisible(false);
            this.zeroRemnantText.setVisible(true);
          }
          if (!this.completeEmitted) {
            this.completeEmitted = true;
            gameEvents.emit("sim:complete", this.activeSimMass, this.activeRemnantId);
          }
        }
      }
    }
    spawnDetonationVfx(x, y, remnantId) {
      const rem = REMNANTS[remnantId];
      playSfx(rem.sfxKey, { volume: 0.85 });
      if (remnantId === "white_dwarf") {
        this.rings.push({
          x,
          y,
          radius: 12,
          maxRadius: 155 * this.scaleFactor,
          life: 1.25,
          maxLife: 1.25,
          color: 8321535,
          lineWidth: 4,
          inward: false
        });
        this.rings.push({
          x,
          y,
          radius: 8,
          maxRadius: 120 * this.scaleFactor,
          life: 1.1,
          maxLife: 1.1,
          color: 12891645,
          lineWidth: 2.5,
          inward: false
        });
        this.spawnRadialParticles(x, y, 42, [8321535, 12891645, 16777215], 140, 1.15);
        this.flashColor = 8321535;
        this.flashAlpha = 0.22;
        this.shakeTimer = 0.2;
        this.shakeIntensity = 3;
      } else if (remnantId === "neutron_star") {
        this.rings.push({
          x,
          y,
          radius: 14,
          maxRadius: 230 * this.scaleFactor,
          life: 1.1,
          maxLife: 1.1,
          color: 3718648,
          lineWidth: 6,
          inward: false
        });
        this.rings.push({
          x,
          y,
          radius: 10,
          maxRadius: 175 * this.scaleFactor,
          life: 0.9,
          maxLife: 0.9,
          color: 2282478,
          lineWidth: 3.5,
          inward: false
        });
        this.spawnRadialParticles(x, y, 65, [3718648, 2282478, 14742270], 240, 1.05);
        this.flashColor = 3718648;
        this.flashAlpha = 0.35;
        this.shakeTimer = 0.35;
        this.shakeIntensity = 7;
      } else if (remnantId === "black_hole") {
        this.rings.push({
          x,
          y,
          radius: 180 * this.scaleFactor,
          maxRadius: 12,
          life: 0.7,
          maxLife: 0.7,
          color: 8490232,
          lineWidth: 5,
          inward: true
        });
        this.rings.push({
          x,
          y,
          radius: 15,
          maxRadius: 240 * this.scaleFactor,
          life: 1.25,
          maxLife: 1.25,
          color: 11032055,
          lineWidth: 4.5,
          inward: false
        });
        this.spawnRadialParticles(x, y, 58, [8490232, 11032055, 12616956], 210, 1.1);
        this.flashColor = 6514417;
        this.flashAlpha = 0.32;
        this.shakeTimer = 0.42;
        this.shakeIntensity = 9;
      } else if (remnantId === "pair_instability") {
        this.rings.push({
          x,
          y,
          radius: 18,
          maxRadius: 360 * this.scaleFactor,
          life: 1.35,
          maxLife: 1.35,
          color: 16777215,
          lineWidth: 8,
          inward: false
        });
        this.rings.push({
          x,
          y,
          radius: 14,
          maxRadius: 300 * this.scaleFactor,
          life: 1.2,
          maxLife: 1.2,
          color: 16498468,
          lineWidth: 6,
          inward: false
        });
        this.rings.push({
          x,
          y,
          radius: 10,
          maxRadius: 230 * this.scaleFactor,
          life: 1.05,
          maxLife: 1.05,
          color: 16347926,
          lineWidth: 5,
          inward: false
        });
        this.spawnRadialParticles(
          x,
          y,
          105,
          [16777215, 16707722, 16498468, 16347926, 16708551],
          340,
          1.35
        );
        this.flashColor = 16708551;
        this.flashAlpha = 0.72;
        this.shakeTimer = 0.55;
        this.shakeIntensity = 15;
        this.tiltVel = 2.4;
      } else {
        this.rings.push({
          x,
          y,
          radius: 220 * this.scaleFactor,
          maxRadius: 10,
          life: 0.65,
          maxLife: 0.65,
          color: 16007006,
          lineWidth: 7,
          inward: true
        });
        this.rings.push({
          x,
          y,
          radius: 150 * this.scaleFactor,
          maxRadius: 8,
          life: 0.85,
          maxLife: 0.85,
          color: 14239471,
          lineWidth: 4.5,
          inward: true
        });
        this.rings.push({
          x,
          y,
          radius: 20,
          maxRadius: 210 * this.scaleFactor,
          life: 1.15,
          maxLife: 1.15,
          color: 12456508,
          lineWidth: 4,
          inward: false
        });
        this.spawnRadialParticles(x, y, 65, [16007006, 14239471, 16622767], 190, 1.1);
        this.flashColor = 16007006;
        this.flashAlpha = 0.38;
        this.shakeTimer = 0.48;
        this.shakeIntensity = 11;
        this.tiltVel = -1.6;
      }
    }
    spawnRadialParticles(x, y, count, palette, maxSpeed, maxLife) {
      for (let i = 0; i < count; i++) {
        const ang = i / count * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const spd = (0.28 + Math.random() * 0.72) * maxSpeed * this.scaleFactor;
        const life = maxLife * (0.55 + Math.random() * 0.45);
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life,
          maxLife: life,
          size: (2.2 + Math.random() * 4.2) * this.scaleFactor,
          color: palette[i % palette.length],
          drag: 0.96
        });
      }
    }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy *= Math.pow(p.drag, dt * 60);
      }
    }
    updateRings(dt) {
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        if (r.life <= 0) {
          this.rings.splice(i, 1);
        }
      }
    }
    drawBgStars() {
      const g = this.bgStarGfx;
      g.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      for (const s of this.bgStars) {
        const tw = 0.55 + 0.45 * Math.sin(this.elapsed * s.speed + s.phase);
        g.fillStyle(14742270, s.alpha * tw);
        g.fillCircle(s.nx * w, s.ny * h, s.size);
      }
    }
    drawScale(leftTipX, leftTipY, rightTipX, rightTipY, angle) {
      const g = this.scaleGfx;
      g.clear();
      const sf = this.scaleFactor;
      const arcR = 66 * sf;
      g.lineStyle(2, 3718648, 0.25);
      g.beginPath();
      g.arc(this.cx, this.pivotY, arcR, -Math.PI * 0.82, -Math.PI * 0.18, false);
      g.strokePath();
      const needleAng = -Math.PI * 0.5 + angle * 1.4;
      g.lineStyle(3, 16498468, 0.9);
      g.beginPath();
      g.moveTo(this.cx, this.pivotY);
      g.lineTo(this.cx + Math.cos(needleAng) * (arcR - 6 * sf), this.pivotY + Math.sin(needleAng) * (arcR - 6 * sf));
      g.strokePath();
      g.lineStyle(14 * sf, 1976635, 1);
      g.beginPath();
      g.moveTo(leftTipX, leftTipY);
      g.lineTo(rightTipX, rightTipY);
      g.strokePath();
      g.lineStyle(10 * sf, 11831878, 0.92);
      g.beginPath();
      g.moveTo(leftTipX, leftTipY);
      g.lineTo(rightTipX, rightTipY);
      g.strokePath();
      g.lineStyle(3 * sf, 3718648, 0.85);
      g.beginPath();
      g.moveTo(leftTipX, leftTipY);
      g.lineTo(rightTipX, rightTipY);
      g.strokePath();
      g.fillStyle(13936723, 1);
      g.fillCircle(this.cx, this.pivotY, 13 * sf);
      g.fillStyle(988970, 1);
      g.fillCircle(this.cx, this.pivotY, 7 * sf);
      g.fillStyle(3718648, 0.95);
      g.fillCircle(this.cx, this.pivotY, 3.5 * sf);
      for (const [tx, ty] of [
        [leftTipX, leftTipY],
        [rightTipX, rightTipY]
      ]) {
        g.fillStyle(13936723, 1);
        g.fillCircle(tx, ty, 7.5 * sf);
        g.fillStyle(3718648, 0.9);
        g.fillCircle(tx, ty, 3 * sf);
      }
      const panHalfW = 54 * sf;
      const drawPan = (tipX, tipY, panX, panY, accentColor) => {
        g.lineStyle(2.2 * sf, 13213776, 0.88);
        g.beginPath();
        g.moveTo(tipX, tipY + 4 * sf);
        g.lineTo(panX - panHalfW * 0.82, panY);
        g.moveTo(tipX, tipY + 4 * sf);
        g.lineTo(panX + panHalfW * 0.82, panY);
        g.strokePath();
        g.fillStyle(988970, 0.95);
        g.lineStyle(3 * sf, 13936723, 1);
        g.fillRoundedRect(panX - panHalfW, panY - 4 * sf, panHalfW * 2, 13 * sf, 6 * sf);
        g.strokeRoundedRect(panX - panHalfW, panY - 4 * sf, panHalfW * 2, 13 * sf, 6 * sf);
        g.lineStyle(2.5 * sf, accentColor, 0.85);
        g.beginPath();
        g.moveTo(panX - panHalfW * 0.72, panY + 9 * sf);
        g.lineTo(panX + panHalfW * 0.72, panY + 9 * sf);
        g.strokePath();
      };
      const profile = getStarVisualProfile(this.mass);
      drawPan(leftTipX, leftTipY, this.leftPanX, this.leftPanY, profile.glowColor);
      drawPan(rightTipX, rightTipY, this.rightPanX, this.rightPanY, 3718648);
    }
    drawStarAndWeights() {
      const g = this.starGfx;
      g.clear();
      const sf = this.scaleFactor;
      const starX = this.leftPanX;
      const starY = this.leftPanY - 40 * sf;
      const profile = getStarVisualProfile(this.mass);
      if (this.simPhase === "idle" || this.simPhase === "charging") {
        const pulse = 1 + 0.05 * Math.sin(this.elapsed * (4 + profile.instability * 10));
        let chargeScale = 1;
        if (this.simPhase === "charging") {
          const p = this.simTimer / 0.65;
          chargeScale = 1 + 0.16 * Math.sin(p * Math.PI * 3) - p * 0.28;
        }
        const r = profile.radiusPx * sf * pulse * chargeScale;
        g.fillStyle(profile.glowColor, 0.14);
        g.fillCircle(starX, starY, r * 1.95);
        g.fillStyle(profile.glowColor, 0.26);
        g.fillCircle(starX, starY, r * 1.45);
        g.fillStyle(profile.glowColor, 0.62);
        g.fillCircle(starX, starY, r * 1.12);
        g.fillStyle(profile.coreColor, 0.98);
        g.fillCircle(starX, starY, r * 0.88);
        g.fillStyle(16777215, 0.92);
        g.fillCircle(starX - r * 0.18, starY - r * 0.18, r * 0.36);
        if (this.mass >= 140 && this.mass <= 250) {
          const ringAlpha = 0.4 + 0.4 * Math.sin(this.elapsed * 12);
          g.lineStyle(2.5 * sf, 16498468, ringAlpha);
          g.strokeCircle(starX, starY, r * 1.55);
        }
      } else if (this.simPhase === "settled" && !REMNANTS[this.activeRemnantId].leavesRemnant) {
        const voidR = 34 * sf;
        const segs = 16;
        g.lineStyle(2.5 * sf, 16498468, 0.65 + 0.25 * Math.sin(this.elapsed * 5));
        for (let i = 0; i < segs; i += 2) {
          const a0 = i / segs * Math.PI * 2 + this.elapsed * 0.5;
          const a1 = (i + 1) / segs * Math.PI * 2 + this.elapsed * 0.5;
          g.beginPath();
          g.arc(starX, starY, voidR, a0, a1, false);
          g.strokePath();
        }
      }
      const weightX = this.rightPanX;
      const weightBaseY = this.rightPanY - 6 * sf;
      const ratio = this.mode === "mission" && this.budgetTotal > 0 ? import_phaser.default.Math.Clamp(this.budgetRemaining / this.budgetTotal, 0, 1) : import_phaser.default.Math.Clamp(this.mass / MAX_MASS, 0.15, 1);
      const blocks = Math.max(1, Math.round(ratio * 5));
      const overBudget = this.mode === "mission" && this.mass > this.budgetRemaining;
      const blockColor = overBudget ? 16007006 : 3718648;
      for (let i = 0; i < blocks; i++) {
        const bw = (62 - i * 7) * sf;
        const bh = 11 * sf;
        const by = weightBaseY - (i + 1) * (bh + 3 * sf);
        g.fillStyle(1976635, 0.95);
        g.lineStyle(2 * sf, blockColor, 0.9);
        g.fillRoundedRect(weightX - bw * 0.5, by, bw, bh, 4 * sf);
        g.strokeRoundedRect(weightX - bw * 0.5, by, bw, bh, 4 * sf);
        g.fillStyle(blockColor, 0.35);
        g.fillRoundedRect(weightX - bw * 0.35, by + 2.5 * sf, bw * 0.7, bh - 5 * sf, 2 * sf);
      }
    }
    drawFx() {
      const g = this.fxGfx;
      g.clear();
      for (const r of this.rings) {
        const t = 1 - r.life / r.maxLife;
        const ease = 1 - Math.pow(1 - t, 3);
        const curRadius = r.inward ? r.radius + (r.maxRadius - r.radius) * ease : r.radius + (r.maxRadius - r.radius) * ease;
        const alpha = Math.max(0, 1 - t);
        g.lineStyle(r.lineWidth * (0.4 + 0.6 * alpha), r.color, alpha * 0.95);
        g.strokeCircle(r.x, r.y, Math.max(2, curRadius));
      }
      for (const p of this.particles) {
        const alpha = import_phaser.default.Math.Clamp(p.life / p.maxLife, 0, 1);
        g.fillStyle(p.color, alpha);
        g.fillCircle(p.x, p.y, p.size * (0.4 + 0.6 * alpha));
      }
    }
    updateLabelsAndRemnant() {
      const sf = this.scaleFactor;
      const starX = this.leftPanX;
      const starY = this.leftPanY - 40 * sf;
      this.leftMassText.setPosition(this.leftPanX, this.leftPanY + 14 * sf);
      if (this.simPhase === "settled") {
        const rem = REMNANTS[this.activeRemnantId];
        this.leftMassText.setText(rem.shortName.toUpperCase());
        this.leftMassText.setColor(rem.colorHex);
      } else {
        this.leftMassText.setText(`${this.mass.toFixed(1)} M\u2609`);
        this.leftMassText.setColor("#e0f2fe");
      }
      this.rightLabelText.setPosition(this.rightPanX, this.rightPanY + 14 * sf);
      if (this.mode === "mission") {
        const over = this.mass > this.budgetRemaining;
        this.rightLabelText.setText(over ? "OVER BUDGET!" : `BUDGET: ${this.budgetRemaining.toFixed(1)} M\u2609`);
        this.rightLabelText.setColor(over ? "#fda4af" : "#93c5fd");
      } else {
        this.rightLabelText.setText("FREE LAB SCALE");
        this.rightLabelText.setColor("#7dd3fc");
      }
      if (this.simPhase === "settled") {
        const rem = REMNANTS[this.activeRemnantId];
        if (rem.leavesRemnant) {
          const hover = Math.sin(this.elapsed * 3) * 4 * sf;
          this.remnantSprite.setPosition(starX, starY + hover);
          const targetDisp = 108 * sf;
          this.remnantSprite.setScale(targetDisp / 256);
          if (this.activeRemnantId === "neutron_star") {
            this.remnantSprite.setRotation(this.remnantSpin * 2.4);
          } else {
            this.remnantSprite.setRotation(Math.sin(this.elapsed * 0.8) * 0.08);
          }
        } else {
          this.zeroRemnantText.setPosition(starX, starY);
        }
      }
      const pillY = this.pivotY - 82 * sf;
      const profile = getStarVisualProfile(this.mass);
      let label = profile.balanceLabel;
      let accent = profile.glowColor;
      let textColor = "#e0f2fe";
      if (this.simPhase === "charging") {
        label = "IGNITING STELLAR CORE...";
        accent = 16498468;
        textColor = "#fef3c7";
      } else if (this.simPhase === "burst" || this.simPhase === "settled") {
        const rem = REMNANTS[this.activeRemnantId];
        label = rem.leavesRemnant ? `${rem.name.toUpperCase()} FORMED` : "PAIR-INSTABILITY \u2022 ZERO REMNANT!";
        accent = rem.colorInt;
        textColor = rem.colorHex;
      }
      this.statusText.setText(label).setColor(textColor).setPosition(this.cx, pillY);
      const padX = 14;
      const padY = 6;
      const bw = this.statusText.width + padX * 2;
      const bh = this.statusText.height + padY * 2;
      this.statusPillGfx.clear();
      this.statusPillGfx.fillStyle(462111, 0.84);
      this.statusPillGfx.lineStyle(1.5, accent, 0.78);
      this.statusPillGfx.fillRoundedRect(this.cx - bw * 0.5, pillY - bh * 0.5, bw, bh, 999);
      this.statusPillGfx.strokeRoundedRect(this.cx - bw * 0.5, pillY - bh * 0.5, bw, bh, 999);
    }
    update(_time, delta) {
      this.stepSim(delta / 1e3);
    }
  };

  // src/storage.ts
  var SAVE_KEY = "stellar_fate_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    discovered: [],
    completedMissions: [],
    tutorialSeen: false,
    highScore: 0,
    currentMissionIndex: 0
  };
  function sanitizeSave(raw) {
    if (!raw || typeof raw !== "object") {
      return {
        ...DEFAULT_SAVE,
        discovered: [],
        completedMissions: []
      };
    }
    const r = raw;
    const validRemnants = new Set(REMNANT_ORDER);
    const discovered = Array.isArray(r.discovered) ? r.discovered.filter((id) => typeof id === "string" && validRemnants.has(id)) : [];
    const completedMissions = Array.isArray(r.completedMissions) ? r.completedMissions.filter((n) => typeof n === "number" && Number.isFinite(n)) : [];
    return {
      schemaVersion: 1,
      discovered: Array.from(new Set(discovered)),
      completedMissions: Array.from(new Set(completedMissions)),
      tutorialSeen: Boolean(r.tutorialSeen),
      highScore: typeof r.highScore === "number" && Number.isFinite(r.highScore) ? Math.max(0, r.highScore) : 0,
      currentMissionIndex: typeof r.currentMissionIndex === "number" && Number.isFinite(r.currentMissionIndex) ? Math.max(0, Math.min(4, Math.floor(r.currentMissionIndex))) : 0
    };
  }
  async function loadPlayerProgress() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      return sanitizeSave(raw);
    } catch {
      return sanitizeSave(null);
    }
  }
  async function savePlayerProgress(data) {
    try {
      await saveState(SAVE_KEY, data);
    } catch {
    }
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12e3 });
  }

  // src/ui/HudController.ts
  var TUTORIAL_STEPS = [
    {
      title: "Welcome, Stellar Physicist!",
      body: "Your mission is to map how massive primordial stars end their lives\u2014from 8 to 300 Solar Masses (M\u2609). Use the Mass Dial below to choose a star\u2019s starting weight.",
      targetSelector: "#console-panel"
    },
    {
      title: "Watch the Balance Scale & Budget",
      body: "Inside every star, outward thermal pressure fights inward gravity. In Mission Mode, each test spends Solar Mass from your budget\u2014so dial smartly to hit every quota!",
      targetSelector: "#mission-strip"
    },
    {
      title: "Ignite & Chart the Destiny Spectrum",
      body: "Press IGNITE STAR to trigger the star\u2019s fate! Each new remnant you discover unlocks on the top Destiny Chart with plain-language astrophysics notes. Can you find the 140\u2013250 M\u2609 Pair-Instability window that leaves ZERO remnant?",
      targetSelector: "#btn-ignite"
    }
  ];
  var HudController = class _HudController {
    scene;
    save;
    screen = "title";
    mode = "mission";
    mass = 12;
    score = 0;
    missionIndex = 0;
    budgetRemaining = MISSIONS[0].budget;
    missionProgress = {
      white_dwarf: 0,
      neutron_star: 0,
      black_hole: 0,
      pair_instability: 0,
      direct_collapse: 0
    };
    lastRemnant = null;
    tutorialStep = -1;
    pendingMissionResult = null;
    lastTickMass = 12;
    // DOM references
    titleOverlay;
    hudRoot;
    chartStrip;
    missionStrip;
    missionTitleEl;
    missionQuotasEl;
    budgetTextEl;
    budgetBarFillEl;
    btnModeMission;
    btnModeSandbox;
    btnMute;
    btnGuide;
    btnRetryMission;
    massSlider;
    massValueEl;
    tempReadoutEl;
    regimeReadoutEl;
    btnIgnite;
    // Modals
    modalBackdrop;
    discoveryModal;
    missionModal;
    tutorialCard;
    constructor(scene, initialSave) {
      this.scene = scene;
      this.save = initialSave;
      this.missionIndex = Math.min(MISSIONS.length - 1, initialSave.currentMissionIndex || 0);
      this.score = initialSave.highScore || 0;
      this.cacheDom();
      this.bindEvents();
      this.renderDestinyChart();
      this.loadMission(this.missionIndex, false);
      this.updateMuteButton();
      this.setMassInternal(12, false);
      bindAutoSave(() => ({
        ...this.save,
        highScore: Math.max(this.save.highScore, this.score),
        currentMissionIndex: this.missionIndex
      }));
    }
    static async create(scene) {
      const save = await loadPlayerProgress();
      return new _HudController(scene, save);
    }
    cacheDom() {
      this.titleOverlay = document.getElementById("title-overlay");
      this.hudRoot = document.getElementById("hud-root");
      this.chartStrip = document.getElementById("destiny-chart");
      this.missionStrip = document.getElementById("mission-strip");
      this.missionTitleEl = document.getElementById("mission-title");
      this.missionQuotasEl = document.getElementById("mission-quotas");
      this.budgetTextEl = document.getElementById("budget-text");
      this.budgetBarFillEl = document.getElementById("budget-bar-fill");
      this.btnModeMission = document.getElementById("btn-mode-mission");
      this.btnModeSandbox = document.getElementById("btn-mode-sandbox");
      this.btnMute = document.getElementById("btn-mute");
      this.btnGuide = document.getElementById("btn-guide");
      this.btnRetryMission = document.getElementById("btn-retry-inline");
      this.massSlider = document.getElementById("mass-slider");
      this.massValueEl = document.getElementById("mass-value");
      this.tempReadoutEl = document.getElementById("temp-readout");
      this.regimeReadoutEl = document.getElementById("regime-readout");
      this.btnIgnite = document.getElementById("btn-ignite");
      this.modalBackdrop = document.getElementById("modal-backdrop");
      this.discoveryModal = document.getElementById("discovery-modal");
      this.missionModal = document.getElementById("mission-modal");
      this.tutorialCard = document.getElementById("tutorial-card");
    }
    bindEvents() {
      const startMissionBtn = document.getElementById("btn-start-mission");
      const startSandboxBtn = document.getElementById("btn-start-sandbox");
      startMissionBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("sfx_ui_click");
        this.startGame("mission");
      });
      startSandboxBtn.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("sfx_ui_click");
        this.startGame("sandbox");
      });
      this.btnModeMission.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("sfx_ui_click");
        this.setMode("mission");
      });
      this.btnModeSandbox.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("sfx_ui_click");
        this.setMode("sandbox");
      });
      this.btnMute.addEventListener("click", () => {
        toggleAudioMute();
        this.updateMuteButton();
      });
      this.btnGuide.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("sfx_ui_click");
        this.startTutorial();
      });
      this.btnRetryMission.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("sfx_ui_click");
        this.loadMission(this.missionIndex, true);
      });
      this.massSlider.addEventListener("input", () => {
        unlockAndStartBgm();
        const val = parseFloat(this.massSlider.value);
        this.setMassInternal(val, true);
      });
      document.querySelectorAll("[data-mass-delta]").forEach((btn) => {
        btn.addEventListener("click", () => {
          unlockAndStartBgm();
          const delta = parseFloat(btn.dataset.massDelta || "0");
          this.setMassInternal(this.mass + delta, true);
        });
      });
      this.btnIgnite.addEventListener("click", () => {
        unlockAndStartBgm();
        this.requestIgnite();
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") return;
        if (!this.modalBackdrop.classList.contains("hidden")) {
          if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.closeAllModals();
          }
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          this.setMassInternal(this.mass + (e.shiftKey ? 10 : 1), true);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.setMassInternal(this.mass - (e.shiftKey ? 10 : 1), true);
        } else if (e.key === " " || e.key === "Enter") {
          if (document.activeElement?.tagName !== "BUTTON") {
            e.preventDefault();
            this.requestIgnite();
          }
        }
      });
      document.getElementById("btn-close-discovery").addEventListener("click", () => {
        playSfx("sfx_ui_click");
        this.closeAllModals();
        if (this.pendingMissionResult) {
          const res = this.pendingMissionResult;
          this.pendingMissionResult = null;
          this.showMissionModal(res);
        }
      });
      document.getElementById("btn-mission-next").addEventListener("click", () => {
        playSfx("sfx_ui_click");
        this.closeAllModals();
        if (this.missionIndex + 1 < MISSIONS.length) {
          this.loadMission(this.missionIndex + 1, true);
        } else {
          this.setMode("sandbox");
        }
      });
      document.getElementById("btn-mission-retry").addEventListener("click", () => {
        playSfx("sfx_ui_click");
        this.closeAllModals();
        this.loadMission(this.missionIndex, true);
      });
      document.getElementById("btn-mission-sandbox").addEventListener("click", () => {
        playSfx("sfx_ui_click");
        this.closeAllModals();
        this.setMode("sandbox");
      });
      document.getElementById("btn-tut-next").addEventListener("click", () => {
        playSfx("sfx_ui_click");
        this.advanceTutorial();
      });
      document.getElementById("btn-tut-skip").addEventListener("click", () => {
        playSfx("sfx_ui_click");
        this.finishTutorial();
      });
      gameEvents.on("sim:complete", (simMass, remnantId) => {
        this.handleSimulationComplete(simMass, remnantId);
      });
    }
    startGame(mode = "mission") {
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
      this.setMode(mode);
      gameEvents.emit("state:changed", this.screen);
      if (!this.save.tutorialSeen && mode === "mission") {
        this.startTutorial();
      }
    }
    setMode(mode) {
      this.mode = mode;
      this.btnModeMission.classList.toggle("active", mode === "mission");
      this.btnModeSandbox.classList.toggle("active", mode === "sandbox");
      this.missionStrip.classList.toggle("sandbox-mode", mode === "sandbox");
      this.scene.resetToIdle();
      gameEvents.emit("ui:mode-change", mode);
      if (mode === "mission") {
        this.loadMission(this.missionIndex, false);
      } else {
        this.renderMissionStrip();
        this.scene.setBudgetContext(999, 999, "sandbox");
        this.updateIgniteButton();
      }
    }
    loadMission(index, resetScene) {
      this.missionIndex = Math.max(0, Math.min(MISSIONS.length - 1, index));
      const m = MISSIONS[this.missionIndex];
      this.budgetRemaining = m.budget;
      this.missionProgress = {
        white_dwarf: 0,
        neutron_star: 0,
        black_hole: 0,
        pair_instability: 0,
        direct_collapse: 0
      };
      this.pendingMissionResult = null;
      if (resetScene) {
        this.scene.resetToIdle();
      }
      this.scene.setBudgetContext(this.budgetRemaining, m.budget, this.mode);
      this.renderMissionStrip();
      this.updateIgniteButton();
    }
    setMass(mass) {
      this.setMassInternal(mass, false);
    }
    setMassInternal(mass, playTick) {
      const next = clampMass(mass);
      if (playTick && Math.abs(next - this.lastTickMass) >= 0.9) {
        playSfx("sfx_tick", { volume: 0.35, rate: 0.9 + next / MAX_MASS * 0.35 });
        this.lastTickMass = next;
      }
      this.mass = next;
      this.massSlider.value = String(next);
      this.massValueEl.textContent = `${next.toFixed(1)} M\u2609`;
      const profile = getStarVisualProfile(next);
      this.tempReadoutEl.textContent = `${profile.tempMK.toLocaleString()} MK`;
      const rem = getRemnantForMass(next);
      const isDiscovered = this.save.discovered.includes(rem.id);
      if (isDiscovered) {
        this.regimeReadoutEl.textContent = rem.shortName;
        this.regimeReadoutEl.style.color = rem.colorHex;
      } else {
        this.regimeReadoutEl.textContent = "Uncharted Regime";
        this.regimeReadoutEl.style.color = "#94a3b8";
      }
      this.updateChartPointer();
      this.updateIgniteButton();
      gameEvents.emit("ui:mass-change", next);
    }
    requestIgnite() {
      if (this.scene.isSimulating()) return;
      if (this.mode === "mission" && this.mass > this.budgetRemaining) {
        playSfx("sfx_ui_click", { rate: 0.6 });
        this.budgetTextEl.classList.remove("pulse-error");
        void this.budgetTextEl.offsetWidth;
        this.budgetTextEl.classList.add("pulse-error");
        return;
      }
      if (this.tutorialStep >= 0) {
        this.finishTutorial();
      }
      if (this.mode === "mission") {
        this.budgetRemaining = Math.max(0, Math.round((this.budgetRemaining - this.mass) * 10) / 10);
        const m = MISSIONS[this.missionIndex];
        this.scene.setBudgetContext(this.budgetRemaining, m.budget, "mission");
        this.renderMissionStrip();
      }
      this.btnIgnite.disabled = true;
      this.btnIgnite.textContent = "SIMULATING...";
      gameEvents.emit("ui:ignite");
    }
    handleSimulationComplete(simMass, remnantId) {
      this.lastRemnant = remnantId;
      this.updateIgniteButton();
      const isNewDiscovery = !this.save.discovered.includes(remnantId);
      if (isNewDiscovery) {
        this.save.discovered.push(remnantId);
        this.score += remnantId === "pair_instability" ? 500 : 250;
        this.save.highScore = Math.max(this.save.highScore, this.score);
        void savePlayerProgress(this.save);
        this.renderDestinyChart();
        this.setMassInternal(this.mass, false);
        playSfx("sfx_discovery", { volume: 0.8 });
      } else {
        this.score += 50;
      }
      let missionOutcome = null;
      if (this.mode === "mission") {
        this.missionProgress[remnantId] = (this.missionProgress[remnantId] || 0) + 1;
        this.renderMissionStrip();
        const m = MISSIONS[this.missionIndex];
        const allMet = m.quotas.every((q) => (this.missionProgress[q.remnantId] || 0) >= q.count);
        if (allMet) {
          missionOutcome = "complete";
          const efficiencyBonus = Math.round(this.budgetRemaining * 15);
          this.score += 400 + efficiencyBonus;
          if (!this.save.completedMissions.includes(m.id)) {
            this.save.completedMissions.push(m.id);
          }
          this.save.highScore = Math.max(this.save.highScore, this.score);
          this.save.currentMissionIndex = Math.min(MISSIONS.length - 1, this.missionIndex + 1);
          void savePlayerProgress(this.save);
        } else if (this.budgetRemaining < MIN_MASS) {
          missionOutcome = "failed";
        } else {
          const minNeeded = m.quotas.reduce((sum, q) => {
            const left = Math.max(0, q.count - (this.missionProgress[q.remnantId] || 0));
            return sum + left * REMNANTS[q.remnantId].minMass;
          }, 0);
          if (this.budgetRemaining < minNeeded) {
            missionOutcome = "failed";
          }
        }
      }
      if (isNewDiscovery) {
        this.pendingMissionResult = missionOutcome;
        this.showDiscoveryModal(remnantId, simMass, true);
      } else if (missionOutcome) {
        this.showMissionModal(missionOutcome);
      }
    }
    renderDestinyChart() {
      this.chartStrip.innerHTML = "";
      for (const id of REMNANT_ORDER) {
        const rem = REMNANTS[id];
        const unlocked2 = this.save.discovered.includes(id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `chart-node ${unlocked2 ? "unlocked" : "locked"}`;
        btn.dataset.remnant = id;
        btn.style.setProperty("--node-color", rem.colorHex);
        btn.title = unlocked2 ? `${rem.name} (${rem.massRangeLabel}) \u2014 Click for Field Notes` : `${rem.massRangeLabel} \u2014 Uncharted`;
        btn.innerHTML = `
        <div class="chart-icon-wrap">
          <img src="${rem.iconPath}" alt="${rem.name}" class="chart-icon" />
        </div>
        <div class="chart-meta">
          <span class="chart-name">${unlocked2 ? rem.shortName : "???"}</span>
          <span class="chart-range">${rem.massRangeLabel}</span>
        </div>
      `;
        btn.addEventListener("click", () => {
          unlockAndStartBgm();
          playSfx("sfx_ui_click");
          if (unlocked2) {
            this.showDiscoveryModal(id, null, false);
          } else {
            this.setMassInternal(Math.min(MAX_MASS, Math.round((rem.minMass + Math.min(rem.maxMass, rem.minMass + 15)) * 0.5)), true);
          }
        });
        this.chartStrip.appendChild(btn);
      }
      this.updateChartPointer();
    }
    updateChartPointer() {
      const activeRem = getRemnantForMass(this.mass).id;
      this.chartStrip.querySelectorAll(".chart-node").forEach((node) => {
        node.classList.toggle("current-range", node.dataset.remnant === activeRem);
      });
    }
    renderMissionStrip() {
      if (this.mode === "sandbox") {
        this.missionTitleEl.textContent = "FREE LAB SANDBOX";
        this.missionQuotasEl.innerHTML = `<span class="sandbox-note">Unlimited Solar Mass \u2022 Chart all 5 Stellar Fates (${this.save.discovered.length}/5 Discovered)</span>`;
        this.budgetTextEl.textContent = "\u221E M\u2609";
        this.budgetBarFillEl.style.width = "100%";
        this.budgetBarFillEl.style.background = "linear-gradient(90deg, #38bdf8, #818cf8)";
        this.btnRetryMission.classList.add("hidden");
        return;
      }
      this.btnRetryMission.classList.remove("hidden");
      const m = MISSIONS[this.missionIndex];
      this.missionTitleEl.textContent = m.title;
      this.missionQuotasEl.innerHTML = m.quotas.map((q) => {
        const rem = REMNANTS[q.remnantId];
        const done = Math.min(q.count, this.missionProgress[q.remnantId] || 0);
        const met = done >= q.count;
        return `
          <span class="quota-pill ${met ? "met" : ""}" style="--pill-color:${rem.colorHex}">
            <span class="quota-dot"></span>
            ${rem.shortName}: ${done}/${q.count}
          </span>
        `;
      }).join("");
      const pct = Math.max(0, Math.min(100, this.budgetRemaining / m.budget * 100));
      this.budgetTextEl.textContent = `${this.budgetRemaining.toFixed(1)} / ${m.budget} M\u2609`;
      this.budgetBarFillEl.style.width = `${pct}%`;
      const low = this.mass > this.budgetRemaining;
      this.budgetBarFillEl.style.background = low ? "linear-gradient(90deg, #f43f5e, #fb7185)" : "linear-gradient(90deg, #38bdf8, #fbbf24)";
    }
    updateIgniteButton() {
      if (this.scene.isSimulating()) {
        this.btnIgnite.disabled = true;
        this.btnIgnite.textContent = "SIMULATING...";
        return;
      }
      const over = this.mode === "mission" && this.mass > this.budgetRemaining;
      this.btnIgnite.disabled = over;
      this.btnIgnite.classList.toggle("over-budget", over);
      this.btnIgnite.textContent = over ? "EXCEEDS BUDGET" : "IGNITE STAR";
    }
    showDiscoveryModal(remnantId, testedMass, isNew) {
      const rem = REMNANTS[remnantId];
      const badge = document.getElementById("disc-badge");
      badge.textContent = isNew ? "NEW STELLAR FATE DISCOVERED!" : "OBSERVATORY FIELD NOTES";
      badge.style.color = rem.colorHex;
      document.getElementById("disc-icon").src = rem.iconPath;
      document.getElementById("disc-title").textContent = rem.name;
      document.getElementById("disc-range").textContent = testedMass !== null ? `Triggered at ${testedMass.toFixed(1)} M\u2609 \u2022 Threshold: ${rem.massRangeLabel}` : `Threshold: ${rem.massRangeLabel}`;
      document.getElementById("disc-tagline").textContent = rem.tagline;
      document.getElementById("disc-tagline").style.color = rem.colorHex;
      document.getElementById("disc-summary").textContent = rem.summary;
      const stepsEl = document.getElementById("disc-steps");
      stepsEl.innerHTML = rem.howItWorks.map((s) => `<li>${s}</li>`).join("");
      document.getElementById("disc-realworld").textContent = rem.realWorldLink;
      const glossEl = document.getElementById("disc-glossary");
      glossEl.innerHTML = rem.glossary.map((g) => `<div class="gloss-item"><strong>${g.term}:</strong> ${g.definition}</div>`).join("");
      this.discoveryModal.style.setProperty("--accent-color", rem.colorHex);
      this.modalBackdrop.classList.remove("hidden");
      this.discoveryModal.classList.remove("hidden");
      this.missionModal.classList.add("hidden");
    }
    showMissionModal(outcome) {
      const m = MISSIONS[this.missionIndex];
      const titleEl = document.getElementById("mm-title");
      const bodyEl = document.getElementById("mm-body");
      const statsEl = document.getElementById("mm-stats");
      const nextBtn = document.getElementById("btn-mission-next");
      if (outcome === "complete") {
        playSfx("sfx_mission_complete", { volume: 0.85 });
        titleEl.textContent = this.missionIndex === MISSIONS.length - 1 ? "ALL MISSIONS MASTERED!" : "MISSION COMPLETE!";
        titleEl.style.color = "#fbbf24";
        bodyEl.textContent = `You fulfilled every quota for ${m.title} with ${this.budgetRemaining.toFixed(
          1
        )} M\u2609 still in reserve!`;
        statsEl.innerHTML = `
        <div class="stat-box"><span>Budget Saved</span><strong>${this.budgetRemaining.toFixed(1)} M\u2609</strong></div>
        <div class="stat-box"><span>Discovered</span><strong>${this.save.discovered.length} / 5</strong></div>
        <div class="stat-box"><span>Score</span><strong>${this.score}</strong></div>
      `;
        nextBtn.classList.remove("hidden");
        nextBtn.textContent = this.missionIndex + 1 < MISSIONS.length ? "NEXT MISSION" : "ENTER FREE LAB";
      } else {
        titleEl.textContent = "SOLAR MASS BUDGET DEPLETED";
        titleEl.style.color = "#fda4af";
        bodyEl.textContent = `Not enough Solar Mass remains to complete the remaining quotas. Hint: ${m.hint}`;
        statsEl.innerHTML = `
        <div class="stat-box"><span>Remaining</span><strong>${this.budgetRemaining.toFixed(1)} M\u2609</strong></div>
        <div class="stat-box"><span>Budget</span><strong>${m.budget} M\u2609</strong></div>
      `;
        nextBtn.classList.add("hidden");
      }
      this.modalBackdrop.classList.remove("hidden");
      this.missionModal.classList.remove("hidden");
      this.discoveryModal.classList.add("hidden");
    }
    closeAllModals() {
      this.modalBackdrop.classList.add("hidden");
      this.discoveryModal.classList.add("hidden");
      this.missionModal.classList.add("hidden");
    }
    startTutorial() {
      this.tutorialStep = 0;
      this.renderTutorialStep();
    }
    advanceTutorial() {
      this.tutorialStep++;
      if (this.tutorialStep >= TUTORIAL_STEPS.length) {
        this.finishTutorial();
      } else {
        this.renderTutorialStep();
      }
    }
    finishTutorial() {
      this.tutorialStep = -1;
      this.tutorialCard.classList.add("hidden");
      document.querySelectorAll(".tut-highlight").forEach((el) => el.classList.remove("tut-highlight"));
      if (!this.save.tutorialSeen) {
        this.save.tutorialSeen = true;
        void savePlayerProgress(this.save);
      }
    }
    renderTutorialStep() {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      if (!step) return;
      document.querySelectorAll(".tut-highlight").forEach((el) => el.classList.remove("tut-highlight"));
      const target = document.querySelector(step.targetSelector);
      if (target) target.classList.add("tut-highlight");
      document.getElementById("tut-step-badge").textContent = `STEP ${this.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
      document.getElementById("tut-title").textContent = step.title;
      document.getElementById("tut-body").textContent = step.body;
      document.getElementById("btn-tut-next").textContent = this.tutorialStep === TUTORIAL_STEPS.length - 1 ? "GOT IT!" : "NEXT";
      this.tutorialCard.classList.remove("hidden");
    }
    updateMuteButton() {
      const muted = isAudioMuted();
      this.btnMute.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
      this.btnMute.classList.toggle("muted", muted);
    }
    getSnapshot() {
      const rem = getRemnantForMass(this.mass);
      const m = MISSIONS[this.missionIndex];
      return {
        screen: this.screen,
        mode: this.mode,
        score: this.score,
        lives: 1,
        mass: this.mass,
        missionIndex: this.missionIndex,
        budgetRemaining: this.mode === "mission" ? this.budgetRemaining : 999,
        budgetTotal: this.mode === "mission" ? m.budget : 999,
        isSimulating: this.scene.isSimulating(),
        discoveredCount: this.save.discovered.length,
        lastRemnant: this.lastRemnant,
        player: {
          mass: this.mass,
          remnant: rem.id,
          tiltAngle: Math.round(this.scene.getTiltAngle() * 1e3) / 1e3
        }
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void preloadAudio();
    const observatoryScene = new ObservatoryScene();
    const container = document.getElementById("game-container");
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      backgroundColor: "#060a18",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (g) => {
          g.canvas?.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }
      },
      scene: [observatoryScene]
    });
    const hud = await HudController.create(observatoryScene);
    document.querySelectorAll("#title-overlay button").forEach((btn) => {
      btn.disabled = false;
    });
    window.game = {
      get state() {
        return hud.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          observatoryScene.stepSim(dt);
        }
      },
      pause() {
        game.scene.pause("ObservatoryScene");
      },
      resume() {
        game.scene.resume("ObservatoryScene");
      },
      setMass(mass) {
        hud.setMass(mass);
      },
      ignite() {
        hud.requestIgnite();
      },
      startGame(mode = "mission") {
        hud.startGame(mode);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTk2Nm9IZy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvT2JzZXJ2YXRvcnlTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9hc3Ryb3BoeXNpY3MudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZXZlbnRzLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBwcmVsb2FkQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IE9ic2VydmF0b3J5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9PYnNlcnZhdG9yeVNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHR5cGUgeyBHYW1lTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBidW5kbGVkIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIFBoYXNlciBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgZm9udCBsb2FkIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIC8vIEtpY2sgb2ZmIGF1ZGlvIHByZWxvYWRpbmcgaW4gcGFyYWxsZWxcbiAgdm9pZCBwcmVsb2FkQXVkaW8oKTtcblxuICBjb25zdCBvYnNlcnZhdG9yeVNjZW5lID0gbmV3IE9ic2VydmF0b3J5U2NlbmUoKTtcbiAgY29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJykhO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogY29udGFpbmVyLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNjBhMTgnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnKSA9PiB7XG4gICAgICAgIGcuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9LFxuICAgIHNjZW5lOiBbb2JzZXJ2YXRvcnlTY2VuZV0sXG4gIH0pO1xuXG4gIGNvbnN0IGh1ZCA9IGF3YWl0IEh1ZENvbnRyb2xsZXIuY3JlYXRlKG9ic2VydmF0b3J5U2NlbmUpO1xuXG4gIC8vIEVuYWJsZSB0aXRsZSBzdGFydCBidXR0b25zIG5vdyB0aGF0IHNjZW5lICYgSFVEIGFyZSByZWFkeVxuICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignI3RpdGxlLW92ZXJsYXkgYnV0dG9uJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgYnRuLmRpc2FibGVkID0gZmFsc2U7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGh1ZC5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgb2JzZXJ2YXRvcnlTY2VuZS5zdGVwU2ltKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnT2JzZXJ2YXRvcnlTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ09ic2VydmF0b3J5U2NlbmUnKTtcbiAgICB9LFxuICAgIHNldE1hc3MobWFzczogbnVtYmVyKSB7XG4gICAgICBodWQuc2V0TWFzcyhtYXNzKTtcbiAgICB9LFxuICAgIGlnbml0ZSgpIHtcbiAgICAgIGh1ZC5yZXF1ZXN0SWduaXRlKCk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUobW9kZTogR2FtZU1vZGUgPSAnbWlzc2lvbicpIHtcbiAgICAgIGh1ZC5zdGFydEdhbWUobW9kZSk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgYmdtVm9sdW1lOiAwLjM2LFxuICBzZnhWb2x1bWU6IDAuNzIsXG4gIG11dGVTdG9yYWdlS2V5OiAnc3RlbGxhcl9mYXRlX3NjYWxlX211dGVkJyxcbiAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbn0pO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbV9zcGFjZTogJ2Fzc2V0cy9hdWRpby9iZ21fc3BhY2UubXAzJyxcbiAgc2Z4X3RpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgc2Z4X3VpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF91aV9jbGljay53YXYnLFxuICBzZnhfaWduaXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9pZ25pdGUud2F2JyxcbiAgc2Z4X3doaXRlX2R3YXJmOiAnYXNzZXRzL2F1ZGlvL3NmeF93aGl0ZV9kd2FyZi53YXYnLFxuICBzZnhfbmV1dHJvbl9zdGFyOiAnYXNzZXRzL2F1ZGlvL3NmeF9uZXV0cm9uX3N0YXIud2F2JyxcbiAgc2Z4X2JsYWNrX2hvbGU6ICdhc3NldHMvYXVkaW8vc2Z4X2JsYWNrX2hvbGUud2F2JyxcbiAgc2Z4X3BhaXJfaW5zdGFiaWxpdHk6ICdhc3NldHMvYXVkaW8vc2Z4X3BhaXJfaW5zdGFiaWxpdHkud2F2JyxcbiAgc2Z4X2RpcmVjdF9jb2xsYXBzZTogJ2Fzc2V0cy9hdWRpby9zZnhfZGlyZWN0X2NvbGxhcHNlLndhdicsXG4gIHNmeF9kaXNjb3Zlcnk6ICdhc3NldHMvYXVkaW8vc2Z4X2Rpc2NvdmVyeS53YXYnLFxuICBzZnhfbWlzc2lvbl9jb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfbWlzc2lvbl9jb21wbGV0ZS53YXYnLFxufTtcblxubGV0IHVubG9ja2VkID0gZmFsc2U7XG5sZXQgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcHJlbG9hZEF1ZGlvKCk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBhdWRpby5sb2FkKFRSQUNLUyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgaWYgKCF1bmxvY2tlZCkge1xuICAgIGF1ZGlvLnVubG9jaygpO1xuICAgIHVubG9ja2VkID0gdHJ1ZTtcbiAgfVxuICBpZiAoIWJnbVN0YXJ0ZWQpIHtcbiAgICBhdWRpby5wbGF5QmdtKCdiZ21fc3BhY2UnLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA5MDAgfSk7XG4gICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlTZngoa2V5OiBzdHJpbmcsIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgaWYgKCF1bmxvY2tlZCkgcmV0dXJuO1xuICBhdWRpby5wbGF5U2Z4KGtleSwgb3B0cyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b2dnbGVBdWRpb011dGUoKTogYm9vbGVhbiB7XG4gIGlmICghdW5sb2NrZWQpIHtcbiAgICBhdWRpby51bmxvY2soKTtcbiAgICB1bmxvY2tlZCA9IHRydWU7XG4gIH1cbiAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gIGlmICghbXV0ZWQgJiYgIWJnbVN0YXJ0ZWQpIHtcbiAgICBhdWRpby5wbGF5QmdtKCdiZ21fc3BhY2UnLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gIH1cbiAgcmV0dXJuIG11dGVkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNBdWRpb011dGVkKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gYXVkaW8uaXNNdXRlZCgpO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IHBsYXlTZnggfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQge1xuICBnZXRSZW1uYW50Rm9yTWFzcyxcbiAgZ2V0U3RhclZpc3VhbFByb2ZpbGUsXG4gIE1BWF9NQVNTLFxuICBNSU5fTUFTUyxcbiAgUkVNTkFOVFMsXG59IGZyb20gJy4uL2RhdGEvYXN0cm9waHlzaWNzJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lTW9kZSwgUmVtbmFudElkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU3RhclBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGRyYWc6IG51bWJlcjtcbiAgaW53YXJkPzogYm9vbGVhbjtcbiAgdGFyZ2V0WD86IG51bWJlcjtcbiAgdGFyZ2V0WT86IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNob2Nrd2F2ZVJpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGluZVdpZHRoOiBudW1iZXI7XG4gIGlud2FyZDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEJnU3RhciB7XG4gIG54OiBudW1iZXI7XG4gIG55OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxudHlwZSBTaW1QaGFzZSA9ICdpZGxlJyB8ICdjaGFyZ2luZycgfCAnYnVyc3QnIHwgJ3NldHRsZWQnO1xuXG5leHBvcnQgY2xhc3MgT2JzZXJ2YXRvcnlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwZWRlc3RhbFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBiZ1N0YXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc2NhbGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RhckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmbGFzaFJlY3QhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuXG4gIHByaXZhdGUgcmVtbmFudFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsZWZ0TWFzc1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByaWdodExhYmVsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0YXR1c1BpbGxHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RhdHVzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHplcm9SZW1uYW50VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgYmdTdGFyczogQmdTdGFyW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFN0YXJQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcmluZ3M6IFNob2Nrd2F2ZVJpbmdbXSA9IFtdO1xuXG4gIC8vIExheW91dCBjb29yZGluYXRlc1xuICBwcml2YXRlIGN4ID0gNjQwO1xuICBwcml2YXRlIHBpdm90WSA9IDMxMDtcbiAgcHJpdmF0ZSBiZWFtSGFsZkxlbiA9IDE5MDtcbiAgcHJpdmF0ZSBjaGFpbkxlbiA9IDEwODtcbiAgcHJpdmF0ZSBzY2FsZUZhY3RvciA9IDAuNzI7XG4gIHByaXZhdGUgbGVmdFBhblggPSA0NTA7XG4gIHByaXZhdGUgbGVmdFBhblkgPSA0MTg7XG4gIHByaXZhdGUgcmlnaHRQYW5YID0gODMwO1xuICBwcml2YXRlIHJpZ2h0UGFuWSA9IDQxODtcblxuICAvLyBQaHlzaWNzICYgc2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIG1hc3MgPSAxMjtcbiAgcHJpdmF0ZSBtb2RlOiBHYW1lTW9kZSA9ICdtaXNzaW9uJztcbiAgcHJpdmF0ZSBidWRnZXRSZW1haW5pbmcgPSAzMDtcbiAgcHJpdmF0ZSBidWRnZXRUb3RhbCA9IDMwO1xuICBwcml2YXRlIHRpbHRBbmdsZSA9IDA7XG4gIHByaXZhdGUgdGlsdFZlbCA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgcHJpdmF0ZSBzaW1QaGFzZTogU2ltUGhhc2UgPSAnaWRsZSc7XG4gIHByaXZhdGUgc2ltVGltZXIgPSAwO1xuICBwcml2YXRlIGFjdGl2ZVNpbU1hc3MgPSAxMjtcbiAgcHJpdmF0ZSBhY3RpdmVSZW1uYW50SWQ6IFJlbW5hbnRJZCA9ICduZXV0cm9uX3N0YXInO1xuICBwcml2YXRlIHBlYWtFbWl0dGVkID0gZmFsc2U7XG4gIHByaXZhdGUgY29tcGxldGVFbWl0dGVkID0gZmFsc2U7XG4gIHByaXZhdGUgc2hha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgc2hha2VJbnRlbnNpdHkgPSAwO1xuICBwcml2YXRlIGZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIGZsYXNoQ29sb3IgPSAweGZmZmZmZjtcbiAgcHJpdmF0ZSByZW1uYW50U3BpbiA9IDA7XG4gIHByaXZhdGUgcGFpckZsYXNoVGltZXIgPSAwO1xuXG4gIC8vIEJvdW5kIGV2ZW50IGxpc3RlbmVycyBmb3IgY2xlYW4gc2h1dGRvd25cbiAgcHJpdmF0ZSBvbk1hc3NDaGFuZ2VCb3VuZD86IChtOiBudW1iZXIpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25JZ25pdGVCb3VuZD86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25Nb2RlQ2hhbmdlQm91bmQ/OiAobW9kZTogR2FtZU1vZGUpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25SZXNpemVCb3VuZD86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignT2JzZXJ2YXRvcnlTY2VuZScpO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX2Nvc21pYycsICdhc3NldHMvYmFja2dyb3VuZHMvY29zbWljX29ic2VydmF0b3J5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2NhbGVfcGVkZXN0YWwnLCAnYXNzZXRzL3Nwcml0ZXMvc2NhbGVfcGVkZXN0YWwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZW1uYW50X3doaXRlX2R3YXJmJywgJ2Fzc2V0cy9zcHJpdGVzL3JlbW5hbnRfd2hpdGVfZHdhcmYucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZW1uYW50X25ldXRyb25fc3RhcicsICdhc3NldHMvc3ByaXRlcy9yZW1uYW50X25ldXRyb25fc3Rhci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JlbW5hbnRfYmxhY2tfaG9sZScsICdhc3NldHMvc3ByaXRlcy9yZW1uYW50X2JsYWNrX2hvbGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZW1uYW50X3BhaXJfaW5zdGFiaWxpdHknLCAnYXNzZXRzL3Nwcml0ZXMvcmVtbmFudF9wYWlyX2luc3RhYmlsaXR5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVtbmFudF9kaXJlY3RfY29sbGFwc2UnLCAnYXNzZXRzL3Nwcml0ZXMvcmVtbmFudF9kaXJlY3RfY29sbGFwc2UucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgc2luZ2xldG9uIHN0YXRlIG9uIHJlc3RhcnRcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgICB0aGlzLm1hc3MgPSAxMjtcbiAgICB0aGlzLnNpbVBoYXNlID0gJ2lkbGUnO1xuICAgIHRoaXMuc2ltVGltZXIgPSAwO1xuICAgIHRoaXMudGlsdEFuZ2xlID0gMDtcbiAgICB0aGlzLnRpbHRWZWwgPSAwO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMDtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBuZWJ1bGFcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmdfY29zbWljJykuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyAyLiBUd2lua2xpbmcgcHJvY2VkdXJhbCBzdGFyZmllbGRcbiAgICB0aGlzLmJnU3RhcnMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY1OyBpKyspIHtcbiAgICAgIHRoaXMuYmdTdGFycy5wdXNoKHtcbiAgICAgICAgbng6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIG55OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICBzaXplOiAwLjggKyBNYXRoLnJhbmRvbSgpICogMS44LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBzcGVlZDogMC44ICsgTWF0aC5yYW5kb20oKSAqIDIuMixcbiAgICAgICAgYWxwaGE6IDAuMjUgKyBNYXRoLnJhbmRvbSgpICogMC41NSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLmJnU3RhckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG5cbiAgICAvLyAzLiBQZWRlc3RhbCAmIEZ1bGNydW0gc3ByaXRlXG4gICAgdGhpcy5wZWRlc3RhbFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzY2FsZV9wZWRlc3RhbCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyA0LiBEeW5hbWljIEJhbGFuY2UgQmVhbSwgQ2hhaW5zICYgUGFuc1xuICAgIHRoaXMuc2NhbGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gNS4gUHJpbW9yZGlhbCBTdGFyICYgQ291bnRlcndlaWdodCB2aXN1YWxzXG4gICAgdGhpcy5zdGFyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcblxuICAgIC8vIDYuIFJlbW5hbnQgc3ByaXRlIChzaG93biBhZnRlciBkZXRvbmF0aW9uIHdoZW4gbGVhdmVzUmVtbmFudCBpcyB0cnVlKVxuICAgIHRoaXMucmVtbmFudFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3JlbW5hbnRfd2hpdGVfZHdhcmYnKVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNilcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIDcuIFNob2Nrd2F2ZSByaW5ncyAmIGV4cGxvc2lvbiBwYXJ0aWNsZXNcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg4KTtcblxuICAgIC8vIDguIENhbnZhcyBsYWJlbHMgKGNyaXNwIFNwYWNlIE1vbm8gLyBDaGFrcmEgUGV0Y2gpXG4gICAgdGhpcy5sZWZ0TWFzc1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJzEyLjAgTVx1MjYwOScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZTBmMmZlJyxcbiAgICAgICAgc3Ryb2tlOiAnIzA2MGMxZicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgIC5zZXREZXB0aCg3KTtcblxuICAgIHRoaXMucmlnaHRMYWJlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0dSQVZJVFkgUFVMTCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOTNjNWZkJyxcbiAgICAgICAgc3Ryb2tlOiAnIzA2MGMxZicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgdGhpcy5zdGF0dXNQaWxsR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg5KTtcbiAgICB0aGlzLnN0YXR1c1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmVmM2M3JyxcbiAgICAgICAgc3Ryb2tlOiAnIzA1MDkxNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDEwKTtcblxuICAgIHRoaXMuemVyb1JlbW5hbnRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdaRVJPIFJFTU5BTlRcXG4xMDAlIE9CTElURVJBVEVEJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZGU2OGEnLFxuICAgICAgICBzdHJva2U6ICcjMDkwZDFmJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA1LFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMClcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIDkuIFNjcmVlbiBmbGFzaCBvdmVybGF5IGZvciBQYWlyLUluc3RhYmlsaXR5IGJ1cnN0XG4gICAgdGhpcy5mbGFzaFJlY3QgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxMjgwLCA3MjAsIDB4ZmZmZmZmLCAwKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldERlcHRoKDEyKTtcblxuICAgIC8vIExheW91dCBvbmNlIGluaXRpYWxseSAmIGxpc3RlbiB0byByZXNpemVcbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIGlmICghdGhpcy5zY2VuZSB8fCAhdGhpcy5zY2VuZS5pc0FjdGl2ZSgpKSByZXR1cm47XG4gICAgICB0aGlzLmxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG5cbiAgICAvLyBFdmVudCBiaW5kaW5nc1xuICAgIHRoaXMub25NYXNzQ2hhbmdlQm91bmQgPSAobmV3TWFzczogbnVtYmVyKSA9PiB7XG4gICAgICB0aGlzLnNldE1hc3MobmV3TWFzcyk7XG4gICAgfTtcbiAgICB0aGlzLm9uSWduaXRlQm91bmQgPSAoKSA9PiB7XG4gICAgICB0aGlzLnRyaWdnZXJJZ25pdGlvbigpO1xuICAgIH07XG4gICAgdGhpcy5vbk1vZGVDaGFuZ2VCb3VuZCA9IChtb2RlOiBHYW1lTW9kZSkgPT4ge1xuICAgICAgdGhpcy5tb2RlID0gbW9kZTtcbiAgICB9O1xuXG4gICAgZ2FtZUV2ZW50cy5vbigndWk6bWFzcy1jaGFuZ2UnLCB0aGlzLm9uTWFzc0NoYW5nZUJvdW5kKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTppZ25pdGUnLCB0aGlzLm9uSWduaXRlQm91bmQpO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOm1vZGUtY2hhbmdlJywgdGhpcy5vbk1vZGVDaGFuZ2VCb3VuZCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm9uUmVzaXplQm91bmQpIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgaWYgKHRoaXMub25NYXNzQ2hhbmdlQm91bmQpIGdhbWVFdmVudHMub2ZmKCd1aTptYXNzLWNoYW5nZScsIHRoaXMub25NYXNzQ2hhbmdlQm91bmQpO1xuICAgICAgaWYgKHRoaXMub25JZ25pdGVCb3VuZCkgZ2FtZUV2ZW50cy5vZmYoJ3VpOmlnbml0ZScsIHRoaXMub25JZ25pdGVCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vbk1vZGVDaGFuZ2VCb3VuZCkgZ2FtZUV2ZW50cy5vZmYoJ3VpOm1vZGUtY2hhbmdlJywgdGhpcy5vbk1vZGVDaGFuZ2VCb3VuZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0QnVkZ2V0Q29udGV4dChyZW1haW5pbmc6IG51bWJlciwgdG90YWw6IG51bWJlciwgbW9kZTogR2FtZU1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLmJ1ZGdldFJlbWFpbmluZyA9IHJlbWFpbmluZztcbiAgICB0aGlzLmJ1ZGdldFRvdGFsID0gdG90YWw7XG4gICAgdGhpcy5tb2RlID0gbW9kZTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNYXNzKG5ld01hc3M6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubWFzcyA9IE1hdGgubWF4KE1JTl9NQVNTLCBNYXRoLm1pbihNQVhfTUFTUywgTWF0aC5yb3VuZChuZXdNYXNzICogMTApIC8gMTApKTtcbiAgICBpZiAodGhpcy5zaW1QaGFzZSA9PT0gJ3NldHRsZWQnKSB7XG4gICAgICAvLyBSZXR1cm5pbmcgdG8gbGl2ZSBzdGFyIHByZXZpZXcgd2hlbiBwbGF5ZXIgYWRqdXN0cyBtYXNzXG4gICAgICB0aGlzLnNpbVBoYXNlID0gJ2lkbGUnO1xuICAgICAgdGhpcy5yZW1uYW50U3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy56ZXJvUmVtbmFudFRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldE1hc3MoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5tYXNzO1xuICB9XG5cbiAgcHVibGljIGdldFRpbHRBbmdsZSgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnRpbHRBbmdsZTtcbiAgfVxuXG4gIHB1YmxpYyBpc1NpbXVsYXRpbmcoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuc2ltUGhhc2UgPT09ICdjaGFyZ2luZycgfHwgdGhpcy5zaW1QaGFzZSA9PT0gJ2J1cnN0JztcbiAgfVxuXG4gIHB1YmxpYyByZXNldFRvSWRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVBoYXNlID0gJ2lkbGUnO1xuICAgIHRoaXMuc2ltVGltZXIgPSAwO1xuICAgIHRoaXMucmVtbmFudFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnplcm9SZW1uYW50VGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VySWduaXRpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltUGhhc2UgPT09ICdjaGFyZ2luZycgfHwgdGhpcy5zaW1QaGFzZSA9PT0gJ2J1cnN0JykgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlU2ltTWFzcyA9IHRoaXMubWFzcztcbiAgICBjb25zdCByZW1uYW50ID0gZ2V0UmVtbmFudEZvck1hc3ModGhpcy5hY3RpdmVTaW1NYXNzKTtcbiAgICB0aGlzLmFjdGl2ZVJlbW5hbnRJZCA9IHJlbW5hbnQuaWQ7XG4gICAgdGhpcy5zaW1QaGFzZSA9ICdjaGFyZ2luZyc7XG4gICAgdGhpcy5zaW1UaW1lciA9IDA7XG4gICAgdGhpcy5wZWFrRW1pdHRlZCA9IGZhbHNlO1xuICAgIHRoaXMuY29tcGxldGVFbWl0dGVkID0gZmFsc2U7XG4gICAgdGhpcy5yZW1uYW50U3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuemVyb1JlbW5hbnRUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgcGxheVNmeCgnc2Z4X2lnbml0ZScsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdzaW06c3RhcnRlZCcsIHRoaXMuYWN0aXZlU2ltTWFzcywgdGhpcy5hY3RpdmVSZW1uYW50SWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlVyA9IE1hdGgubWF4KDMyMCwgdyk7XG4gICAgY29uc3Qgc2FmZUggPSBNYXRoLm1heCgzMjAsIGgpO1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBzYWZlSCA+IHNhZmVXICogMS4wNTtcbiAgICBjb25zdCBpc0NvbXBhY3RIID0gc2FmZUggPCA1MjA7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIHByb3BvcnRpb25hbGx5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHNhZmVXIC8gMjA0OCwgc2FmZUggLyAxMDI0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24oc2FmZVcgKiAwLjUsIHNhZmVIICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcbiAgICB0aGlzLmZsYXNoUmVjdC5zZXRTaXplKHNhZmVXLCBzYWZlSCk7XG5cbiAgICAvLyBSZXNlcnZlIHRvcCBIVUQgJiBib3R0b20gY29uc29sZSBzcGFjZSBjbGVhbmx5XG4gICAgY29uc3QgdG9wUmVzZXJ2ZSA9IGlzQ29tcGFjdEggPyA5MiA6IGlzUG9ydHJhaXQgPyAxNjggOiAxMzg7XG4gICAgY29uc3QgYm90dG9tUmVzZXJ2ZSA9IGlzQ29tcGFjdEggPyAxMTIgOiBpc1BvcnRyYWl0ID8gMTk2IDogMTU4O1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE2MCwgc2FmZUggLSB0b3BSZXNlcnZlIC0gYm90dG9tUmVzZXJ2ZSk7XG4gICAgY29uc3QgcGxheUNlbnRlclkgPSB0b3BSZXNlcnZlICsgYXZhaWxIICogMC41MjtcblxuICAgIHRoaXMuY3ggPSBzYWZlVyAqIDAuNTtcbiAgICAvLyBTY2FsZSBwZWRlc3RhbCB0byBmaXQgY29tZm9ydGFibHkgaW4gYXZhaWxIIGFuZCBzYWZlV1xuICAgIGNvbnN0IG1heFNjYWxlQnlIID0gYXZhaWxIIC8gNDEwO1xuICAgIGNvbnN0IG1heFNjYWxlQnlXID0gc2FmZVcgLyAoaXNQb3J0cmFpdCA/IDUyMCA6IDY4MCk7XG4gICAgdGhpcy5zY2FsZUZhY3RvciA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKG1heFNjYWxlQnlILCBtYXhTY2FsZUJ5VyksIDAuMzgsIDAuOTIpO1xuXG4gICAgY29uc3QgcGVkWSA9IHBsYXlDZW50ZXJZICsgMzggKiB0aGlzLnNjYWxlRmFjdG9yO1xuICAgIHRoaXMucGVkZXN0YWxTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5jeCwgcGVkWSkuc2V0U2NhbGUodGhpcy5zY2FsZUZhY3Rvcik7XG5cbiAgICAvLyBGdWxjcnVtIHBpdm90IGdlYXIgc2l0cyA3MXB4IGFib3ZlIGNlbnRlciBpbiA1MTJweCBzb3VyY2UgaW1hZ2VcbiAgICB0aGlzLnBpdm90WSA9IHBlZFkgLSA3MSAqIHRoaXMuc2NhbGVGYWN0b3I7XG4gICAgdGhpcy5iZWFtSGFsZkxlbiA9IE1hdGgubWluKHNhZmVXICogMC4zNCwgMjQwICogdGhpcy5zY2FsZUZhY3Rvcik7XG4gICAgdGhpcy5jaGFpbkxlbiA9IDExMiAqIHRoaXMuc2NhbGVGYWN0b3I7XG5cbiAgICBjb25zdCBmb250U2l6ZU1haW4gPSBpc0NvbXBhY3RIID8gJzEycHgnIDogJzE0cHgnO1xuICAgIHRoaXMubGVmdE1hc3NUZXh0LnNldEZvbnRTaXplKGZvbnRTaXplTWFpbik7XG4gICAgdGhpcy5yaWdodExhYmVsVGV4dC5zZXRGb250U2l6ZShpc0NvbXBhY3RIID8gJzExcHgnIDogJzEycHgnKTtcbiAgICB0aGlzLnN0YXR1c1RleHQuc2V0Rm9udFNpemUoaXNDb21wYWN0SCA/ICcxMnB4JyA6ICcxNHB4Jyk7XG4gICAgdGhpcy56ZXJvUmVtbmFudFRleHQuc2V0Rm9udFNpemUoaXNDb21wYWN0SCA/ICcxMnB4JyA6ICcxNHB4Jyk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUR0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gc2FmZUR0O1xuICAgIHRoaXMucmVtbmFudFNwaW4gKz0gc2FmZUR0O1xuXG4gICAgLy8gMS4gVXBkYXRlIEJhbGFuY2UgU2NhbGUgc3ByaW5nIHBoeXNpY3NcbiAgICBjb25zdCB0YXJnZXRUaWx0ID0gdGhpcy5jb21wdXRlVGFyZ2V0VGlsdCgpO1xuICAgIGNvbnN0IHN0aWZmbmVzcyA9IDI4O1xuICAgIGNvbnN0IGRhbXBpbmcgPSA3LjI7XG4gICAgY29uc3QgYWNjZWwgPSAodGFyZ2V0VGlsdCAtIHRoaXMudGlsdEFuZ2xlKSAqIHN0aWZmbmVzcyAtIHRoaXMudGlsdFZlbCAqIGRhbXBpbmc7XG4gICAgdGhpcy50aWx0VmVsICs9IGFjY2VsICogc2FmZUR0O1xuICAgIHRoaXMudGlsdEFuZ2xlICs9IHRoaXMudGlsdFZlbCAqIHNhZmVEdDtcblxuICAgIC8vIEFkZCBsaXZlIHRyZW1vciBpbiBQYWlyLUluc3RhYmlsaXR5IHpvbmUgb3IgZHVyaW5nIGNoYXJnaW5nXG4gICAgY29uc3QgcHJvZmlsZSA9IGdldFN0YXJWaXN1YWxQcm9maWxlKHRoaXMubWFzcyk7XG4gICAgbGV0IHRyZW1vciA9IDA7XG4gICAgaWYgKHRoaXMuc2ltUGhhc2UgPT09ICdjaGFyZ2luZycpIHtcbiAgICAgIHRyZW1vciA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDU1KSAqIDAuMDM1ICogKHRoaXMuc2ltVGltZXIgLyAwLjY1KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2ltUGhhc2UgPT09ICdpZGxlJyAmJiBwcm9maWxlLmluc3RhYmlsaXR5ID4gMC43KSB7XG4gICAgICB0cmVtb3IgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyNikgKiAwLjAxMjtcbiAgICB9XG5cbiAgICBjb25zdCBkaXNwbGF5QW5nbGUgPSB0aGlzLnRpbHRBbmdsZSArIHRyZW1vcjtcbiAgICBjb25zdCBjb3NBID0gTWF0aC5jb3MoZGlzcGxheUFuZ2xlKTtcbiAgICBjb25zdCBzaW5BID0gTWF0aC5zaW4oZGlzcGxheUFuZ2xlKTtcblxuICAgIC8vIExlZnQgYW5kIHJpZ2h0IGJlYW0gdGlwIHBvc2l0aW9uc1xuICAgIGNvbnN0IGxlZnRUaXBYID0gdGhpcy5jeCAtIHRoaXMuYmVhbUhhbGZMZW4gKiBjb3NBO1xuICAgIGNvbnN0IGxlZnRUaXBZID0gdGhpcy5waXZvdFkgLSB0aGlzLmJlYW1IYWxmTGVuICogc2luQTtcbiAgICBjb25zdCByaWdodFRpcFggPSB0aGlzLmN4ICsgdGhpcy5iZWFtSGFsZkxlbiAqIGNvc0E7XG4gICAgY29uc3QgcmlnaHRUaXBZID0gdGhpcy5waXZvdFkgKyB0aGlzLmJlYW1IYWxmTGVuICogc2luQTtcblxuICAgIHRoaXMubGVmdFBhblggPSBsZWZ0VGlwWDtcbiAgICB0aGlzLmxlZnRQYW5ZID0gbGVmdFRpcFkgKyB0aGlzLmNoYWluTGVuO1xuICAgIHRoaXMucmlnaHRQYW5YID0gcmlnaHRUaXBYO1xuICAgIHRoaXMucmlnaHRQYW5ZID0gcmlnaHRUaXBZICsgdGhpcy5jaGFpbkxlbjtcblxuICAgIC8vIDIuIFVwZGF0ZSBJZ25pdGlvbiBTaW11bGF0aW9uIFN0YXRlIE1hY2hpbmVcbiAgICB0aGlzLnVwZGF0ZVNpbVN0YXRlKHNhZmVEdCk7XG5cbiAgICAvLyAzLiBBbWJpZW50IGVsZWN0cm9uLXBvc2l0cm9uIHNwYXJrcyBpbiBQYWlyLUluc3RhYmlsaXR5IGlkbGUgcHJldmlld1xuICAgIGlmICh0aGlzLnNpbVBoYXNlID09PSAnaWRsZScgJiYgdGhpcy5tYXNzID49IDE0MCAmJiB0aGlzLm1hc3MgPD0gMjUwKSB7XG4gICAgICB0aGlzLnBhaXJGbGFzaFRpbWVyIC09IHNhZmVEdDtcbiAgICAgIGlmICh0aGlzLnBhaXJGbGFzaFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYWlyRmxhc2hUaW1lciA9IDAuMTQ7XG4gICAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIGNvbnN0IHIgPSAoMTAgKyBNYXRoLnJhbmRvbSgpICogMjApICogdGhpcy5zY2FsZUZhY3RvcjtcbiAgICAgICAgY29uc3Qgc3ggPSB0aGlzLmxlZnRQYW5YICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgICBjb25zdCBzeSA9IHRoaXMubGVmdFBhblkgLSAzOCAqIHRoaXMuc2NhbGVGYWN0b3IgKyBNYXRoLnNpbihhKSAqIHI7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICAgIHg6IHN4LFxuICAgICAgICAgIHk6IHN5LFxuICAgICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIDM1LFxuICAgICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIDM1LFxuICAgICAgICAgIGxpZmU6IDAuMzUsXG4gICAgICAgICAgbWF4TGlmZTogMC4zNSxcbiAgICAgICAgICBzaXplOiAyLjUsXG4gICAgICAgICAgY29sb3I6IE1hdGgucmFuZG9tKCkgPiAwLjUgPyAweGZiYmYyNCA6IDB4MzhiZGY4LFxuICAgICAgICAgIGRyYWc6IDAuOTQsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIFVwZGF0ZSBwYXJ0aWNsZXMgJiBzaG9ja3dhdmUgcmluZ3NcbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhzYWZlRHQpO1xuICAgIHRoaXMudXBkYXRlUmluZ3Moc2FmZUR0KTtcblxuICAgIC8vIDUuIFVwZGF0ZSBjYW1lcmEgc2hha2UgJiBmbGFzaFxuICAgIGlmICh0aGlzLnNoYWtlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnNoYWtlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnNoYWtlVGltZXIgLSBzYWZlRHQpO1xuICAgICAgY29uc3QgZGVjYXkgPSB0aGlzLnNoYWtlVGltZXIgLyAwLjU7XG4gICAgICBjb25zdCBzeCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlSW50ZW5zaXR5ICogZGVjYXk7XG4gICAgICBjb25zdCBzeSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlSW50ZW5zaXR5ICogZGVjYXk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRTY3JvbGwoc3gsIHN5KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0U2Nyb2xsKDAsIDApO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICB0aGlzLmZsYXNoQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLmZsYXNoQWxwaGEgLSBzYWZlRHQgKiAxLjkpO1xuICAgICAgdGhpcy5mbGFzaFJlY3Quc2V0RmlsbFN0eWxlKHRoaXMuZmxhc2hDb2xvciwgdGhpcy5mbGFzaEFscGhhKTtcbiAgICB9XG5cbiAgICAvLyA2LiBSZWRyYXcgZ3JhcGhpY3MgbGF5ZXJzXG4gICAgdGhpcy5kcmF3QmdTdGFycygpO1xuICAgIHRoaXMuZHJhd1NjYWxlKGxlZnRUaXBYLCBsZWZ0VGlwWSwgcmlnaHRUaXBYLCByaWdodFRpcFksIGRpc3BsYXlBbmdsZSk7XG4gICAgdGhpcy5kcmF3U3RhckFuZFdlaWdodHMoKTtcbiAgICB0aGlzLmRyYXdGeCgpO1xuICAgIHRoaXMudXBkYXRlTGFiZWxzQW5kUmVtbmFudCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlVGFyZ2V0VGlsdCgpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLnNpbVBoYXNlID09PSAnc2V0dGxlZCcpIHtcbiAgICAgIGNvbnN0IHJlbSA9IFJFTU5BTlRTW3RoaXMuYWN0aXZlUmVtbmFudElkXTtcbiAgICAgIGlmICghcmVtLmxlYXZlc1JlbW5hbnQpIHtcbiAgICAgICAgLy8gUGFpci1JbnN0YWJpbGl0eTogWkVSTyByZW1uYW50IGxlZnQgYmVoaW5kISBMZWZ0IHBhbiBzcHJpbmdzIFVQIVxuICAgICAgICByZXR1cm4gMC4yNDtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmFjdGl2ZVJlbW5hbnRJZCA9PT0gJ3doaXRlX2R3YXJmJykgcmV0dXJuIDAuMDQ7XG4gICAgICBpZiAodGhpcy5hY3RpdmVSZW1uYW50SWQgPT09ICduZXV0cm9uX3N0YXInKSByZXR1cm4gLTAuMDY7XG4gICAgICBpZiAodGhpcy5hY3RpdmVSZW1uYW50SWQgPT09ICdibGFja19ob2xlJykgcmV0dXJuIC0wLjE4O1xuICAgICAgcmV0dXJuIC0wLjI3O1xuICAgIH1cbiAgICBjb25zdCBub3JtID0gKHRoaXMubWFzcyAtIE1JTl9NQVNTKSAvIChNQVhfTUFTUyAtIE1JTl9NQVNTKTtcbiAgICAvLyBMb3cgbWFzcyAoOC0xMCk6IHNsaWdodCBwb3NpdGl2ZSB0aWx0OyBoaWdoIG1hc3MgKDI1MC0zMDApOiBoZWF2eSBkb3dud2FyZCB0aWx0IG9uIGxlZnQgcGFuXG4gICAgLy8gUmVtZW1iZXI6IG5lZ2F0aXZlIGRpc3BsYXlBbmdsZSBtb3ZlcyBsZWZ0VGlwIERPV04/IExldCdzIGNoZWNrOlxuICAgIC8vIGxlZnRUaXBZID0gcGl2b3RZIC0gYmVhbUhhbGZMZW4gKiBzaW4oYW5nbGUpLlxuICAgIC8vIFNvIGlmIGFuZ2xlIDwgMCwgc2luKGFuZ2xlKSA8IDAsIC1zaW4oYW5nbGUpID4gMCA9PiBsZWZ0VGlwWSBtb3ZlcyBET1dOIChoZWF2aWVyIGxlZnQgcGFuISkuXG4gICAgcmV0dXJuIDAuMDcgLSBub3JtICogMC4zNDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2ltU3RhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJYID0gdGhpcy5sZWZ0UGFuWDtcbiAgICBjb25zdCBzdGFyWSA9IHRoaXMubGVmdFBhblkgLSA0MCAqIHRoaXMuc2NhbGVGYWN0b3I7XG5cbiAgICBpZiAodGhpcy5zaW1QaGFzZSA9PT0gJ2NoYXJnaW5nJykge1xuICAgICAgdGhpcy5zaW1UaW1lciArPSBkdDtcbiAgICAgIC8vIFNwYXduIGlud2FyZCBjaGFyZ2UgcGFydGljbGVzXG4gICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNzUpIHtcbiAgICAgICAgY29uc3QgYW5nID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgICBjb25zdCBkaXN0ID0gKDY1ICsgTWF0aC5yYW5kb20oKSAqIDU1KSAqIHRoaXMuc2NhbGVGYWN0b3I7XG4gICAgICAgIGNvbnN0IHJlbSA9IFJFTU5BTlRTW3RoaXMuYWN0aXZlUmVtbmFudElkXTtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogc3RhclggKyBNYXRoLmNvcyhhbmcpICogZGlzdCxcbiAgICAgICAgICB5OiBzdGFyWSArIE1hdGguc2luKGFuZykgKiBkaXN0LFxuICAgICAgICAgIHZ4OiAtTWF0aC5jb3MoYW5nKSAqIDE0MCAqIHRoaXMuc2NhbGVGYWN0b3IsXG4gICAgICAgICAgdnk6IC1NYXRoLnNpbihhbmcpICogMTQwICogdGhpcy5zY2FsZUZhY3RvcixcbiAgICAgICAgICBsaWZlOiAwLjQyLFxuICAgICAgICAgIG1heExpZmU6IDAuNDIsXG4gICAgICAgICAgc2l6ZTogMi44LFxuICAgICAgICAgIGNvbG9yOiBNYXRoLnJhbmRvbSgpID4gMC40ID8gcmVtLmNvbG9ySW50IDogMHhmZmZmZmYsXG4gICAgICAgICAgZHJhZzogMC45OCxcbiAgICAgICAgICBpbndhcmQ6IHRydWUsXG4gICAgICAgICAgdGFyZ2V0WDogc3RhclgsXG4gICAgICAgICAgdGFyZ2V0WTogc3RhclksXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zaW1UaW1lciA+PSAwLjY1KSB7XG4gICAgICAgIHRoaXMuc2ltUGhhc2UgPSAnYnVyc3QnO1xuICAgICAgICB0aGlzLnNpbVRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5zcGF3bkRldG9uYXRpb25WZngoc3RhclgsIHN0YXJZLCB0aGlzLmFjdGl2ZVJlbW5hbnRJZCk7XG4gICAgICAgIGlmICghdGhpcy5wZWFrRW1pdHRlZCkge1xuICAgICAgICAgIHRoaXMucGVha0VtaXR0ZWQgPSB0cnVlO1xuICAgICAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2ltOnBlYWsnLCB0aGlzLmFjdGl2ZVNpbU1hc3MsIHRoaXMuYWN0aXZlUmVtbmFudElkKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zaW1QaGFzZSA9PT0gJ2J1cnN0Jykge1xuICAgICAgdGhpcy5zaW1UaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLnNpbVRpbWVyID49IDEuMzUpIHtcbiAgICAgICAgdGhpcy5zaW1QaGFzZSA9ICdzZXR0bGVkJztcbiAgICAgICAgdGhpcy5zaW1UaW1lciA9IDA7XG4gICAgICAgIGNvbnN0IHJlbSA9IFJFTU5BTlRTW3RoaXMuYWN0aXZlUmVtbmFudElkXTtcbiAgICAgICAgaWYgKHJlbS5sZWF2ZXNSZW1uYW50KSB7XG4gICAgICAgICAgdGhpcy5yZW1uYW50U3ByaXRlLnNldFRleHR1cmUocmVtLnNwcml0ZUtleSkuc2V0VmlzaWJsZSh0cnVlKS5zZXRBbHBoYSgxKTtcbiAgICAgICAgICB0aGlzLnplcm9SZW1uYW50VGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnJlbW5hbnRTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgICAgdGhpcy56ZXJvUmVtbmFudFRleHQuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIXRoaXMuY29tcGxldGVFbWl0dGVkKSB7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZUVtaXR0ZWQgPSB0cnVlO1xuICAgICAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2ltOmNvbXBsZXRlJywgdGhpcy5hY3RpdmVTaW1NYXNzLCB0aGlzLmFjdGl2ZVJlbW5hbnRJZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRGV0b25hdGlvblZmeCh4OiBudW1iZXIsIHk6IG51bWJlciwgcmVtbmFudElkOiBSZW1uYW50SWQpOiB2b2lkIHtcbiAgICBjb25zdCByZW0gPSBSRU1OQU5UU1tyZW1uYW50SWRdO1xuICAgIHBsYXlTZngocmVtLnNmeEtleSwgeyB2b2x1bWU6IDAuODUgfSk7XG5cbiAgICBpZiAocmVtbmFudElkID09PSAnd2hpdGVfZHdhcmYnKSB7XG4gICAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgICB4LCB5LCByYWRpdXM6IDEyLCBtYXhSYWRpdXM6IDE1NSAqIHRoaXMuc2NhbGVGYWN0b3IsIGxpZmU6IDEuMjUsIG1heExpZmU6IDEuMjUsXG4gICAgICAgIGNvbG9yOiAweDdlZjlmZiwgbGluZVdpZHRoOiA0LCBpbndhcmQ6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgICB4LCB5LCByYWRpdXM6IDgsIG1heFJhZGl1czogMTIwICogdGhpcy5zY2FsZUZhY3RvciwgbGlmZTogMS4xLCBtYXhMaWZlOiAxLjEsXG4gICAgICAgIGNvbG9yOiAweGM0YjVmZCwgbGluZVdpZHRoOiAyLjUsIGlud2FyZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuc3Bhd25SYWRpYWxQYXJ0aWNsZXMoeCwgeSwgNDIsIFsweDdlZjlmZiwgMHhjNGI1ZmQsIDB4ZmZmZmZmXSwgMTQwLCAxLjE1KTtcbiAgICAgIHRoaXMuZmxhc2hDb2xvciA9IDB4N2VmOWZmO1xuICAgICAgdGhpcy5mbGFzaEFscGhhID0gMC4yMjtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IDAuMjtcbiAgICAgIHRoaXMuc2hha2VJbnRlbnNpdHkgPSAzO1xuICAgIH0gZWxzZSBpZiAocmVtbmFudElkID09PSAnbmV1dHJvbl9zdGFyJykge1xuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeCwgeSwgcmFkaXVzOiAxNCwgbWF4UmFkaXVzOiAyMzAgKiB0aGlzLnNjYWxlRmFjdG9yLCBsaWZlOiAxLjEsIG1heExpZmU6IDEuMSxcbiAgICAgICAgY29sb3I6IDB4MzhiZGY4LCBsaW5lV2lkdGg6IDYsIGlud2FyZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICAgIHgsIHksIHJhZGl1czogMTAsIG1heFJhZGl1czogMTc1ICogdGhpcy5zY2FsZUZhY3RvciwgbGlmZTogMC45LCBtYXhMaWZlOiAwLjksXG4gICAgICAgIGNvbG9yOiAweDIyZDNlZSwgbGluZVdpZHRoOiAzLjUsIGlud2FyZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuc3Bhd25SYWRpYWxQYXJ0aWNsZXMoeCwgeSwgNjUsIFsweDM4YmRmOCwgMHgyMmQzZWUsIDB4ZTBmMmZlXSwgMjQwLCAxLjA1KTtcbiAgICAgIHRoaXMuZmxhc2hDb2xvciA9IDB4MzhiZGY4O1xuICAgICAgdGhpcy5mbGFzaEFscGhhID0gMC4zNTtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IDAuMzU7XG4gICAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gNztcbiAgICB9IGVsc2UgaWYgKHJlbW5hbnRJZCA9PT0gJ2JsYWNrX2hvbGUnKSB7XG4gICAgICAvLyBJbndhcmQgY29sbGFwc2UgcmluZyArIG91dHdhcmQgcHVycGxlIGdyYXZpdGF0aW9uYWwgd2F2ZVxuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeCwgeSwgcmFkaXVzOiAxODAgKiB0aGlzLnNjYWxlRmFjdG9yLCBtYXhSYWRpdXM6IDEyLCBsaWZlOiAwLjcsIG1heExpZmU6IDAuNyxcbiAgICAgICAgY29sb3I6IDB4ODE4Y2Y4LCBsaW5lV2lkdGg6IDUsIGlud2FyZDogdHJ1ZSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeCwgeSwgcmFkaXVzOiAxNSwgbWF4UmFkaXVzOiAyNDAgKiB0aGlzLnNjYWxlRmFjdG9yLCBsaWZlOiAxLjI1LCBtYXhMaWZlOiAxLjI1LFxuICAgICAgICBjb2xvcjogMHhhODU1ZjcsIGxpbmVXaWR0aDogNC41LCBpbndhcmQ6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICB0aGlzLnNwYXduUmFkaWFsUGFydGljbGVzKHgsIHksIDU4LCBbMHg4MThjZjgsIDB4YTg1NWY3LCAweGMwODRmY10sIDIxMCwgMS4xKTtcbiAgICAgIHRoaXMuZmxhc2hDb2xvciA9IDB4NjM2NmYxO1xuICAgICAgdGhpcy5mbGFzaEFscGhhID0gMC4zMjtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IDAuNDI7XG4gICAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gOTtcbiAgICB9IGVsc2UgaWYgKHJlbW5hbnRJZCA9PT0gJ3BhaXJfaW5zdGFiaWxpdHknKSB7XG4gICAgICAvLyBUSEUgQ0VOVEVSUElFQ0U6IE1hc3NpdmUgZ29sZGVuL29yYW5nZS93aGl0ZSBjb21wbGV0ZSBvYmxpdGVyYXRpb24hXG4gICAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgICB4LCB5LCByYWRpdXM6IDE4LCBtYXhSYWRpdXM6IDM2MCAqIHRoaXMuc2NhbGVGYWN0b3IsIGxpZmU6IDEuMzUsIG1heExpZmU6IDEuMzUsXG4gICAgICAgIGNvbG9yOiAweGZmZmZmZiwgbGluZVdpZHRoOiA4LCBpbndhcmQ6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgICB4LCB5LCByYWRpdXM6IDE0LCBtYXhSYWRpdXM6IDMwMCAqIHRoaXMuc2NhbGVGYWN0b3IsIGxpZmU6IDEuMiwgbWF4TGlmZTogMS4yLFxuICAgICAgICBjb2xvcjogMHhmYmJmMjQsIGxpbmVXaWR0aDogNiwgaW53YXJkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeCwgeSwgcmFkaXVzOiAxMCwgbWF4UmFkaXVzOiAyMzAgKiB0aGlzLnNjYWxlRmFjdG9yLCBsaWZlOiAxLjA1LCBtYXhMaWZlOiAxLjA1LFxuICAgICAgICBjb2xvcjogMHhmOTczMTYsIGxpbmVXaWR0aDogNSwgaW53YXJkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zcGF3blJhZGlhbFBhcnRpY2xlcyhcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgMTA1LFxuICAgICAgICBbMHhmZmZmZmYsIDB4ZmVmMDhhLCAweGZiYmYyNCwgMHhmOTczMTYsIDB4ZmVmM2M3XSxcbiAgICAgICAgMzQwLFxuICAgICAgICAxLjM1XG4gICAgICApO1xuICAgICAgdGhpcy5mbGFzaENvbG9yID0gMHhmZWYzYzc7XG4gICAgICB0aGlzLmZsYXNoQWxwaGEgPSAwLjcyO1xuICAgICAgdGhpcy5zaGFrZVRpbWVyID0gMC41NTtcbiAgICAgIHRoaXMuc2hha2VJbnRlbnNpdHkgPSAxNTtcbiAgICAgIC8vIEtpY2sgdGhlIGxlZnQgcGFuIHVwd2FyZCB2aW9sZW50bHkgYXMgMTAwJSBvZiBtYXNzIHZhbmlzaGVzIVxuICAgICAgdGhpcy50aWx0VmVsID0gMi40O1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBEaXJlY3QtQ29sbGFwc2UgQmxhY2sgSG9sZTogY29sb3NzYWwgaW53YXJkIGNyaW1zb24vbWFnZW50YSBpbXBsb3Npb25cbiAgICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICAgIHgsIHksIHJhZGl1czogMjIwICogdGhpcy5zY2FsZUZhY3RvciwgbWF4UmFkaXVzOiAxMCwgbGlmZTogMC42NSwgbWF4TGlmZTogMC42NSxcbiAgICAgICAgY29sb3I6IDB4ZjQzZjVlLCBsaW5lV2lkdGg6IDcsIGlud2FyZDogdHJ1ZSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeCwgeSwgcmFkaXVzOiAxNTAgKiB0aGlzLnNjYWxlRmFjdG9yLCBtYXhSYWRpdXM6IDgsIGxpZmU6IDAuODUsIG1heExpZmU6IDAuODUsXG4gICAgICAgIGNvbG9yOiAweGQ5NDZlZiwgbGluZVdpZHRoOiA0LjUsIGlud2FyZDogdHJ1ZSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgICAgeCwgeSwgcmFkaXVzOiAyMCwgbWF4UmFkaXVzOiAyMTAgKiB0aGlzLnNjYWxlRmFjdG9yLCBsaWZlOiAxLjE1LCBtYXhMaWZlOiAxLjE1LFxuICAgICAgICBjb2xvcjogMHhiZTEyM2MsIGxpbmVXaWR0aDogNCwgaW53YXJkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zcGF3blJhZGlhbFBhcnRpY2xlcyh4LCB5LCA2NSwgWzB4ZjQzZjVlLCAweGQ5NDZlZiwgMHhmZGE0YWZdLCAxOTAsIDEuMSk7XG4gICAgICB0aGlzLmZsYXNoQ29sb3IgPSAweGY0M2Y1ZTtcbiAgICAgIHRoaXMuZmxhc2hBbHBoYSA9IDAuMzg7XG4gICAgICB0aGlzLnNoYWtlVGltZXIgPSAwLjQ4O1xuICAgICAgdGhpcy5zaGFrZUludGVuc2l0eSA9IDExO1xuICAgICAgdGhpcy50aWx0VmVsID0gLTEuNjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduUmFkaWFsUGFydGljbGVzKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgY291bnQ6IG51bWJlcixcbiAgICBwYWxldHRlOiBudW1iZXJbXSxcbiAgICBtYXhTcGVlZDogbnVtYmVyLFxuICAgIG1heExpZmU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChpIC8gY291bnQpICogTWF0aC5QSSAqIDIgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI1O1xuICAgICAgY29uc3Qgc3BkID0gKDAuMjggKyBNYXRoLnJhbmRvbSgpICogMC43MikgKiBtYXhTcGVlZCAqIHRoaXMuc2NhbGVGYWN0b3I7XG4gICAgICBjb25zdCBsaWZlID0gbWF4TGlmZSAqICgwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUpO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZSxcbiAgICAgICAgbWF4TGlmZTogbGlmZSxcbiAgICAgICAgc2l6ZTogKDIuMiArIE1hdGgucmFuZG9tKCkgKiA0LjIpICogdGhpcy5zY2FsZUZhY3RvcixcbiAgICAgICAgY29sb3I6IHBhbGV0dGVbaSAlIHBhbGV0dGUubGVuZ3RoXSxcbiAgICAgICAgZHJhZzogMC45NixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGFydGljbGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IE1hdGgucG93KHAuZHJhZywgZHQgKiA2MCk7XG4gICAgICBwLnZ5ICo9IE1hdGgucG93KHAuZHJhZywgZHQgKiA2MCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVSaW5ncyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgci5saWZlIC09IGR0O1xuICAgICAgaWYgKHIubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMucmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JnU3RhcnMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYmdTdGFyR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuYmdTdGFycykge1xuICAgICAgY29uc3QgdHcgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIHMuc3BlZWQgKyBzLnBoYXNlKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZTBmMmZlLCBzLmFscGhhICogdHcpO1xuICAgICAgZy5maWxsQ2lyY2xlKHMubnggKiB3LCBzLm55ICogaCwgcy5zaXplKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTY2FsZShcbiAgICBsZWZ0VGlwWDogbnVtYmVyLFxuICAgIGxlZnRUaXBZOiBudW1iZXIsXG4gICAgcmlnaHRUaXBYOiBudW1iZXIsXG4gICAgcmlnaHRUaXBZOiBudW1iZXIsXG4gICAgYW5nbGU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zY2FsZUdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3Qgc2YgPSB0aGlzLnNjYWxlRmFjdG9yO1xuXG4gICAgLy8gMS4gRXF1aWxpYnJpdW0gaG9sb2dyYXBoaWMgYXJjIGJlaGluZCBmdWxjcnVtXG4gICAgY29uc3QgYXJjUiA9IDY2ICogc2Y7XG4gICAgZy5saW5lU3R5bGUoMiwgMHgzOGJkZjgsIDAuMjUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmModGhpcy5jeCwgdGhpcy5waXZvdFksIGFyY1IsIC1NYXRoLlBJICogMC44MiwgLU1hdGguUEkgKiAwLjE4LCBmYWxzZSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBQb2ludGVyIG5lZWRsZSBzaG93aW5nIHRpbHQgb24gYXJjXG4gICAgY29uc3QgbmVlZGxlQW5nID0gLU1hdGguUEkgKiAwLjUgKyBhbmdsZSAqIDEuNDtcbiAgICBnLmxpbmVTdHlsZSgzLCAweGZiYmYyNCwgMC45KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHRoaXMuY3gsIHRoaXMucGl2b3RZKTtcbiAgICBnLmxpbmVUbyh0aGlzLmN4ICsgTWF0aC5jb3MobmVlZGxlQW5nKSAqIChhcmNSIC0gNiAqIHNmKSwgdGhpcy5waXZvdFkgKyBNYXRoLnNpbihuZWVkbGVBbmcpICogKGFyY1IgLSA2ICogc2YpKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIDIuIE1haW4gQmFsYW5jZSBCZWFtIChtZXRhbGxpYyBkYXJrIHRpdGFuaXVtIGJvZHkgKyBicmFzcyB0cmltICsgZ2xvd2luZyBjeWFuIGNlbnRlciBjb25kdWl0KVxuICAgIGcubGluZVN0eWxlKDE0ICogc2YsIDB4MWUyOTNiLCAxKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKGxlZnRUaXBYLCBsZWZ0VGlwWSk7XG4gICAgZy5saW5lVG8ocmlnaHRUaXBYLCByaWdodFRpcFkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgZy5saW5lU3R5bGUoMTAgKiBzZiwgMHhiNDhhNDYsIDAuOTIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8obGVmdFRpcFgsIGxlZnRUaXBZKTtcbiAgICBnLmxpbmVUbyhyaWdodFRpcFgsIHJpZ2h0VGlwWSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICBnLmxpbmVTdHlsZSgzICogc2YsIDB4MzhiZGY4LCAwLjg1KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKGxlZnRUaXBYLCBsZWZ0VGlwWSk7XG4gICAgZy5saW5lVG8ocmlnaHRUaXBYLCByaWdodFRpcFkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gUGl2b3QgY2FwIHJpbmdcbiAgICBnLmZpbGxTdHlsZSgweGQ0YTg1MywgMSk7XG4gICAgZy5maWxsQ2lyY2xlKHRoaXMuY3gsIHRoaXMucGl2b3RZLCAxMyAqIHNmKTtcbiAgICBnLmZpbGxTdHlsZSgweDBmMTcyYSwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKHRoaXMuY3gsIHRoaXMucGl2b3RZLCA3ICogc2YpO1xuICAgIGcuZmlsbFN0eWxlKDB4MzhiZGY4LCAwLjk1KTtcbiAgICBnLmZpbGxDaXJjbGUodGhpcy5jeCwgdGhpcy5waXZvdFksIDMuNSAqIHNmKTtcblxuICAgIC8vIEJlYW0gZW5kIGpvaW50c1xuICAgIGZvciAoY29uc3QgW3R4LCB0eV0gb2YgW1xuICAgICAgW2xlZnRUaXBYLCBsZWZ0VGlwWV0sXG4gICAgICBbcmlnaHRUaXBYLCByaWdodFRpcFldLFxuICAgIF0pIHtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZDRhODUzLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZSh0eCwgdHksIDcuNSAqIHNmKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MzhiZGY4LCAwLjkpO1xuICAgICAgZy5maWxsQ2lyY2xlKHR4LCB0eSwgMyAqIHNmKTtcbiAgICB9XG5cbiAgICAvLyAzLiBTdXNwZW5zaW9uIGNoYWlucyAmIGhhbmdpbmcgY3JhZGxlIHBhbnNcbiAgICBjb25zdCBwYW5IYWxmVyA9IDU0ICogc2Y7XG4gICAgY29uc3QgZHJhd1BhbiA9ICh0aXBYOiBudW1iZXIsIHRpcFk6IG51bWJlciwgcGFuWDogbnVtYmVyLCBwYW5ZOiBudW1iZXIsIGFjY2VudENvbG9yOiBudW1iZXIpID0+IHtcbiAgICAgIC8vIFR3aW4gY2hhaW5zXG4gICAgICBnLmxpbmVTdHlsZSgyLjIgKiBzZiwgMHhjOWEwNTAsIDAuODgpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHRpcFgsIHRpcFkgKyA0ICogc2YpO1xuICAgICAgZy5saW5lVG8ocGFuWCAtIHBhbkhhbGZXICogMC44MiwgcGFuWSk7XG4gICAgICBnLm1vdmVUbyh0aXBYLCB0aXBZICsgNCAqIHNmKTtcbiAgICAgIGcubGluZVRvKHBhblggKyBwYW5IYWxmVyAqIDAuODIsIHBhblkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIFBhbiBjcmFkbGUgc2F1Y2VyXG4gICAgICBnLmZpbGxTdHlsZSgweDBmMTcyYSwgMC45NSk7XG4gICAgICBnLmxpbmVTdHlsZSgzICogc2YsIDB4ZDRhODUzLCAxKTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHBhblggLSBwYW5IYWxmVywgcGFuWSAtIDQgKiBzZiwgcGFuSGFsZlcgKiAyLCAxMyAqIHNmLCA2ICogc2YpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChwYW5YIC0gcGFuSGFsZlcsIHBhblkgLSA0ICogc2YsIHBhbkhhbGZXICogMiwgMTMgKiBzZiwgNiAqIHNmKTtcblxuICAgICAgLy8gR2xvd2luZyB1bmRlcnNpZGUgcmltXG4gICAgICBnLmxpbmVTdHlsZSgyLjUgKiBzZiwgYWNjZW50Q29sb3IsIDAuODUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHBhblggLSBwYW5IYWxmVyAqIDAuNzIsIHBhblkgKyA5ICogc2YpO1xuICAgICAgZy5saW5lVG8ocGFuWCArIHBhbkhhbGZXICogMC43MiwgcGFuWSArIDkgKiBzZik7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9O1xuXG4gICAgY29uc3QgcHJvZmlsZSA9IGdldFN0YXJWaXN1YWxQcm9maWxlKHRoaXMubWFzcyk7XG4gICAgZHJhd1BhbihsZWZ0VGlwWCwgbGVmdFRpcFksIHRoaXMubGVmdFBhblgsIHRoaXMubGVmdFBhblksIHByb2ZpbGUuZ2xvd0NvbG9yKTtcbiAgICBkcmF3UGFuKHJpZ2h0VGlwWCwgcmlnaHRUaXBZLCB0aGlzLnJpZ2h0UGFuWCwgdGhpcy5yaWdodFBhblksIDB4MzhiZGY4KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0YXJBbmRXZWlnaHRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnN0YXJHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHNmID0gdGhpcy5zY2FsZUZhY3RvcjtcblxuICAgIC8vIDEuIExFRlQgUEFOOiBQcmltb3JkaWFsIFN0YXIgKHdoZW4gaWRsZSBvciBjaGFyZ2luZykgT1IgRW1wdHkgT2JsaXRlcmF0aW9uIFJpbmcgKHdoZW4gUGFpci1JbnN0YWJpbGl0eSBzZXR0bGVkKVxuICAgIGNvbnN0IHN0YXJYID0gdGhpcy5sZWZ0UGFuWDtcbiAgICBjb25zdCBzdGFyWSA9IHRoaXMubGVmdFBhblkgLSA0MCAqIHNmO1xuICAgIGNvbnN0IHByb2ZpbGUgPSBnZXRTdGFyVmlzdWFsUHJvZmlsZSh0aGlzLm1hc3MpO1xuXG4gICAgaWYgKHRoaXMuc2ltUGhhc2UgPT09ICdpZGxlJyB8fCB0aGlzLnNpbVBoYXNlID09PSAnY2hhcmdpbmcnKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyAwLjA1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogKDQgKyBwcm9maWxlLmluc3RhYmlsaXR5ICogMTApKTtcbiAgICAgIGxldCBjaGFyZ2VTY2FsZSA9IDE7XG4gICAgICBpZiAodGhpcy5zaW1QaGFzZSA9PT0gJ2NoYXJnaW5nJykge1xuICAgICAgICAvLyBDb21wcmVzcyBzbGlnaHRseSBpbndhcmQgcmlnaHQgYmVmb3JlIGRldG9uYXRpb24hXG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLnNpbVRpbWVyIC8gMC42NTtcbiAgICAgICAgY2hhcmdlU2NhbGUgPSAxICsgMC4xNiAqIE1hdGguc2luKHAgKiBNYXRoLlBJICogMykgLSBwICogMC4yODtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHIgPSBwcm9maWxlLnJhZGl1c1B4ICogc2YgKiBwdWxzZSAqIGNoYXJnZVNjYWxlO1xuXG4gICAgICAvLyBPdXRlciBjb3JvbmEgaGFsbyBsYXllcnNcbiAgICAgIGcuZmlsbFN0eWxlKHByb2ZpbGUuZ2xvd0NvbG9yLCAwLjE0KTtcbiAgICAgIGcuZmlsbENpcmNsZShzdGFyWCwgc3RhclksIHIgKiAxLjk1KTtcbiAgICAgIGcuZmlsbFN0eWxlKHByb2ZpbGUuZ2xvd0NvbG9yLCAwLjI2KTtcbiAgICAgIGcuZmlsbENpcmNsZShzdGFyWCwgc3RhclksIHIgKiAxLjQ1KTtcbiAgICAgIGcuZmlsbFN0eWxlKHByb2ZpbGUuZ2xvd0NvbG9yLCAwLjYyKTtcbiAgICAgIGcuZmlsbENpcmNsZShzdGFyWCwgc3RhclksIHIgKiAxLjEyKTtcblxuICAgICAgLy8gSG90IGx1bWlub3VzIGNvcmVcbiAgICAgIGcuZmlsbFN0eWxlKHByb2ZpbGUuY29yZUNvbG9yLCAwLjk4KTtcbiAgICAgIGcuZmlsbENpcmNsZShzdGFyWCwgc3RhclksIHIgKiAwLjg4KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkyKTtcbiAgICAgIGcuZmlsbENpcmNsZShzdGFyWCAtIHIgKiAwLjE4LCBzdGFyWSAtIHIgKiAwLjE4LCByICogMC4zNik7XG5cbiAgICAgIC8vIFBhaXItSW5zdGFiaWxpdHkgd2FybmluZyByaW5nIHdoZW4gaW4gMTQwXHUyMDEzMjUwIE1cdTI2MDlcbiAgICAgIGlmICh0aGlzLm1hc3MgPj0gMTQwICYmIHRoaXMubWFzcyA8PSAyNTApIHtcbiAgICAgICAgY29uc3QgcmluZ0FscGhhID0gMC40ICsgMC40ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMTIpO1xuICAgICAgICBnLmxpbmVTdHlsZSgyLjUgKiBzZiwgMHhmYmJmMjQsIHJpbmdBbHBoYSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHN0YXJYLCBzdGFyWSwgciAqIDEuNTUpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zaW1QaGFzZSA9PT0gJ3NldHRsZWQnICYmICFSRU1OQU5UU1t0aGlzLmFjdGl2ZVJlbW5hbnRJZF0ubGVhdmVzUmVtbmFudCkge1xuICAgICAgLy8gUGFpci1JbnN0YWJpbGl0eSBaRVJPIFJFTU5BTlQgZGFzaGVkIGhvbGxvdyB2b2lkIG1hcmtlciFcbiAgICAgIGNvbnN0IHZvaWRSID0gMzQgKiBzZjtcbiAgICAgIGNvbnN0IHNlZ3MgPSAxNjtcbiAgICAgIGcubGluZVN0eWxlKDIuNSAqIHNmLCAweGZiYmYyNCwgMC42NSArIDAuMjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA1KSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ3M7IGkgKz0gMikge1xuICAgICAgICBjb25zdCBhMCA9IChpIC8gc2VncykgKiBNYXRoLlBJICogMiArIHRoaXMuZWxhcHNlZCAqIDAuNTtcbiAgICAgICAgY29uc3QgYTEgPSAoKGkgKyAxKSAvIHNlZ3MpICogTWF0aC5QSSAqIDIgKyB0aGlzLmVsYXBzZWQgKiAwLjU7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcuYXJjKHN0YXJYLCBzdGFyWSwgdm9pZFIsIGEwLCBhMSwgZmFsc2UpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBSSUdIVCBQQU46IEdyYXZpdHkgLyBCdWRnZXQgQ291bnRlcndlaWdodCBDcnlzdGFsIFN0YWNrXG4gICAgY29uc3Qgd2VpZ2h0WCA9IHRoaXMucmlnaHRQYW5YO1xuICAgIGNvbnN0IHdlaWdodEJhc2VZID0gdGhpcy5yaWdodFBhblkgLSA2ICogc2Y7XG4gICAgY29uc3QgcmF0aW8gPVxuICAgICAgdGhpcy5tb2RlID09PSAnbWlzc2lvbicgJiYgdGhpcy5idWRnZXRUb3RhbCA+IDBcbiAgICAgICAgPyBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmJ1ZGdldFJlbWFpbmluZyAvIHRoaXMuYnVkZ2V0VG90YWwsIDAsIDEpXG4gICAgICAgIDogUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5tYXNzIC8gTUFYX01BU1MsIDAuMTUsIDEpO1xuXG4gICAgY29uc3QgYmxvY2tzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChyYXRpbyAqIDUpKTtcbiAgICBjb25zdCBvdmVyQnVkZ2V0ID0gdGhpcy5tb2RlID09PSAnbWlzc2lvbicgJiYgdGhpcy5tYXNzID4gdGhpcy5idWRnZXRSZW1haW5pbmc7XG4gICAgY29uc3QgYmxvY2tDb2xvciA9IG92ZXJCdWRnZXQgPyAweGY0M2Y1ZSA6IDB4MzhiZGY4O1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBibG9ja3M7IGkrKykge1xuICAgICAgY29uc3QgYncgPSAoNjIgLSBpICogNykgKiBzZjtcbiAgICAgIGNvbnN0IGJoID0gMTEgKiBzZjtcbiAgICAgIGNvbnN0IGJ5ID0gd2VpZ2h0QmFzZVkgLSAoaSArIDEpICogKGJoICsgMyAqIHNmKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MWUyOTNiLCAwLjk1KTtcbiAgICAgIGcubGluZVN0eWxlKDIgKiBzZiwgYmxvY2tDb2xvciwgMC45KTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHdlaWdodFggLSBidyAqIDAuNSwgYnksIGJ3LCBiaCwgNCAqIHNmKTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3Qod2VpZ2h0WCAtIGJ3ICogMC41LCBieSwgYncsIGJoLCA0ICogc2YpO1xuXG4gICAgICBnLmZpbGxTdHlsZShibG9ja0NvbG9yLCAwLjM1KTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHdlaWdodFggLSBidyAqIDAuMzUsIGJ5ICsgMi41ICogc2YsIGJ3ICogMC43LCBiaCAtIDUgKiBzZiwgMiAqIHNmKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdGeCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5meEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBFeHBhbmRpbmcgb3IgaW1wbG9kaW5nIHNob2Nrd2F2ZSByaW5nc1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICBjb25zdCB0ID0gMSAtIHIubGlmZSAvIHIubWF4TGlmZTtcbiAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIHQsIDMpO1xuICAgICAgY29uc3QgY3VyUmFkaXVzID0gci5pbndhcmRcbiAgICAgICAgPyByLnJhZGl1cyArIChyLm1heFJhZGl1cyAtIHIucmFkaXVzKSAqIGVhc2VcbiAgICAgICAgOiByLnJhZGl1cyArIChyLm1heFJhZGl1cyAtIHIucmFkaXVzKSAqIGVhc2U7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSB0KTtcbiAgICAgIGcubGluZVN0eWxlKHIubGluZVdpZHRoICogKDAuNCArIDAuNiAqIGFscGhhKSwgci5jb2xvciwgYWxwaGEgKiAwLjk1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHIueCwgci55LCBNYXRoLm1heCgyLCBjdXJSYWRpdXMpKTtcbiAgICB9XG5cbiAgICAvLyBHbG93aW5nIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBQaGFzZXIuTWF0aC5DbGFtcChwLmxpZmUgLyBwLm1heExpZmUsIDAsIDEpO1xuICAgICAgZy5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnNpemUgKiAoMC40ICsgMC42ICogYWxwaGEpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUxhYmVsc0FuZFJlbW5hbnQoKTogdm9pZCB7XG4gICAgY29uc3Qgc2YgPSB0aGlzLnNjYWxlRmFjdG9yO1xuICAgIGNvbnN0IHN0YXJYID0gdGhpcy5sZWZ0UGFuWDtcbiAgICBjb25zdCBzdGFyWSA9IHRoaXMubGVmdFBhblkgLSA0MCAqIHNmO1xuXG4gICAgLy8gUG9zaXRpb24gbGVmdCBwYW4gbGFiZWxcbiAgICB0aGlzLmxlZnRNYXNzVGV4dC5zZXRQb3NpdGlvbih0aGlzLmxlZnRQYW5YLCB0aGlzLmxlZnRQYW5ZICsgMTQgKiBzZik7XG4gICAgaWYgKHRoaXMuc2ltUGhhc2UgPT09ICdzZXR0bGVkJykge1xuICAgICAgY29uc3QgcmVtID0gUkVNTkFOVFNbdGhpcy5hY3RpdmVSZW1uYW50SWRdO1xuICAgICAgdGhpcy5sZWZ0TWFzc1RleHQuc2V0VGV4dChyZW0uc2hvcnROYW1lLnRvVXBwZXJDYXNlKCkpO1xuICAgICAgdGhpcy5sZWZ0TWFzc1RleHQuc2V0Q29sb3IocmVtLmNvbG9ySGV4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sZWZ0TWFzc1RleHQuc2V0VGV4dChgJHt0aGlzLm1hc3MudG9GaXhlZCgxKX0gTVx1MjYwOWApO1xuICAgICAgdGhpcy5sZWZ0TWFzc1RleHQuc2V0Q29sb3IoJyNlMGYyZmUnKTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiByaWdodCBwYW4gbGFiZWxcbiAgICB0aGlzLnJpZ2h0TGFiZWxUZXh0LnNldFBvc2l0aW9uKHRoaXMucmlnaHRQYW5YLCB0aGlzLnJpZ2h0UGFuWSArIDE0ICogc2YpO1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdtaXNzaW9uJykge1xuICAgICAgY29uc3Qgb3ZlciA9IHRoaXMubWFzcyA+IHRoaXMuYnVkZ2V0UmVtYWluaW5nO1xuICAgICAgdGhpcy5yaWdodExhYmVsVGV4dC5zZXRUZXh0KG92ZXIgPyAnT1ZFUiBCVURHRVQhJyA6IGBCVURHRVQ6ICR7dGhpcy5idWRnZXRSZW1haW5pbmcudG9GaXhlZCgxKX0gTVx1MjYwOWApO1xuICAgICAgdGhpcy5yaWdodExhYmVsVGV4dC5zZXRDb2xvcihvdmVyID8gJyNmZGE0YWYnIDogJyM5M2M1ZmQnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yaWdodExhYmVsVGV4dC5zZXRUZXh0KCdGUkVFIExBQiBTQ0FMRScpO1xuICAgICAgdGhpcy5yaWdodExhYmVsVGV4dC5zZXRDb2xvcignIzdkZDNmYycpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIHJlbW5hbnQgc3ByaXRlIGlmIHNldHRsZWRcbiAgICBpZiAodGhpcy5zaW1QaGFzZSA9PT0gJ3NldHRsZWQnKSB7XG4gICAgICBjb25zdCByZW0gPSBSRU1OQU5UU1t0aGlzLmFjdGl2ZVJlbW5hbnRJZF07XG4gICAgICBpZiAocmVtLmxlYXZlc1JlbW5hbnQpIHtcbiAgICAgICAgY29uc3QgaG92ZXIgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzKSAqIDQgKiBzZjtcbiAgICAgICAgdGhpcy5yZW1uYW50U3ByaXRlLnNldFBvc2l0aW9uKHN0YXJYLCBzdGFyWSArIGhvdmVyKTtcbiAgICAgICAgY29uc3QgdGFyZ2V0RGlzcCA9IDEwOCAqIHNmO1xuICAgICAgICB0aGlzLnJlbW5hbnRTcHJpdGUuc2V0U2NhbGUodGFyZ2V0RGlzcCAvIDI1Nik7XG4gICAgICAgIGlmICh0aGlzLmFjdGl2ZVJlbW5hbnRJZCA9PT0gJ25ldXRyb25fc3RhcicpIHtcbiAgICAgICAgICB0aGlzLnJlbW5hbnRTcHJpdGUuc2V0Um90YXRpb24odGhpcy5yZW1uYW50U3BpbiAqIDIuNCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5yZW1uYW50U3ByaXRlLnNldFJvdGF0aW9uKE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDAuOCkgKiAwLjA4KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy56ZXJvUmVtbmFudFRleHQuc2V0UG9zaXRpb24oc3RhclgsIHN0YXJZKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdGF0dXMgcGlsbCBhYm92ZSBmdWxjcnVtXG4gICAgY29uc3QgcGlsbFkgPSB0aGlzLnBpdm90WSAtIDgyICogc2Y7XG4gICAgY29uc3QgcHJvZmlsZSA9IGdldFN0YXJWaXN1YWxQcm9maWxlKHRoaXMubWFzcyk7XG4gICAgbGV0IGxhYmVsID0gcHJvZmlsZS5iYWxhbmNlTGFiZWw7XG4gICAgbGV0IGFjY2VudCA9IHByb2ZpbGUuZ2xvd0NvbG9yO1xuICAgIGxldCB0ZXh0Q29sb3IgPSAnI2UwZjJmZSc7XG5cbiAgICBpZiAodGhpcy5zaW1QaGFzZSA9PT0gJ2NoYXJnaW5nJykge1xuICAgICAgbGFiZWwgPSAnSUdOSVRJTkcgU1RFTExBUiBDT1JFLi4uJztcbiAgICAgIGFjY2VudCA9IDB4ZmJiZjI0O1xuICAgICAgdGV4dENvbG9yID0gJyNmZWYzYzcnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zaW1QaGFzZSA9PT0gJ2J1cnN0JyB8fCB0aGlzLnNpbVBoYXNlID09PSAnc2V0dGxlZCcpIHtcbiAgICAgIGNvbnN0IHJlbSA9IFJFTU5BTlRTW3RoaXMuYWN0aXZlUmVtbmFudElkXTtcbiAgICAgIGxhYmVsID0gcmVtLmxlYXZlc1JlbW5hbnQgPyBgJHtyZW0ubmFtZS50b1VwcGVyQ2FzZSgpfSBGT1JNRURgIDogJ1BBSVItSU5TVEFCSUxJVFkgXHUyMDIyIFpFUk8gUkVNTkFOVCEnO1xuICAgICAgYWNjZW50ID0gcmVtLmNvbG9ySW50O1xuICAgICAgdGV4dENvbG9yID0gcmVtLmNvbG9ySGV4O1xuICAgIH1cblxuICAgIHRoaXMuc3RhdHVzVGV4dC5zZXRUZXh0KGxhYmVsKS5zZXRDb2xvcih0ZXh0Q29sb3IpLnNldFBvc2l0aW9uKHRoaXMuY3gsIHBpbGxZKTtcbiAgICBjb25zdCBwYWRYID0gMTQ7XG4gICAgY29uc3QgcGFkWSA9IDY7XG4gICAgY29uc3QgYncgPSB0aGlzLnN0YXR1c1RleHQud2lkdGggKyBwYWRYICogMjtcbiAgICBjb25zdCBiaCA9IHRoaXMuc3RhdHVzVGV4dC5oZWlnaHQgKyBwYWRZICogMjtcbiAgICB0aGlzLnN0YXR1c1BpbGxHZnguY2xlYXIoKTtcbiAgICB0aGlzLnN0YXR1c1BpbGxHZnguZmlsbFN0eWxlKDB4MDcwZDFmLCAwLjg0KTtcbiAgICB0aGlzLnN0YXR1c1BpbGxHZngubGluZVN0eWxlKDEuNSwgYWNjZW50LCAwLjc4KTtcbiAgICB0aGlzLnN0YXR1c1BpbGxHZnguZmlsbFJvdW5kZWRSZWN0KHRoaXMuY3ggLSBidyAqIDAuNSwgcGlsbFkgLSBiaCAqIDAuNSwgYncsIGJoLCA5OTkpO1xuICAgIHRoaXMuc3RhdHVzUGlsbEdmeC5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLmN4IC0gYncgKiAwLjUsIHBpbGxZIC0gYmggKiAwLjUsIGJ3LCBiaCwgOTk5KTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVwU2ltKGRlbHRhIC8gMTAwMCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IE1pc3Npb25EZWYsIFJlbW5hbnRJZCwgUmVtbmFudEluZm8gfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNSU5fTUFTUyA9IDg7XG5leHBvcnQgY29uc3QgTUFYX01BU1MgPSAzMDA7XG5cbmV4cG9ydCBjb25zdCBSRU1OQU5UX09SREVSOiBSZW1uYW50SWRbXSA9IFtcbiAgJ3doaXRlX2R3YXJmJyxcbiAgJ25ldXRyb25fc3RhcicsXG4gICdibGFja19ob2xlJyxcbiAgJ3BhaXJfaW5zdGFiaWxpdHknLFxuICAnZGlyZWN0X2NvbGxhcHNlJyxcbl07XG5cbmV4cG9ydCBjb25zdCBSRU1OQU5UUzogUmVjb3JkPFJlbW5hbnRJZCwgUmVtbmFudEluZm8+ID0ge1xuICB3aGl0ZV9kd2FyZjoge1xuICAgIGlkOiAnd2hpdGVfZHdhcmYnLFxuICAgIG5hbWU6ICdXaGl0ZSBEd2FyZicsXG4gICAgc2hvcnROYW1lOiAnV2hpdGUgRHdhcmYnLFxuICAgIG1pbk1hc3M6IDgsXG4gICAgbWF4TWFzczogOS45LFxuICAgIG1hc3NSYW5nZUxhYmVsOiAnOCBcdTIwMTMgOS45IE1cdTI2MDknLFxuICAgIGNvbG9ySGV4OiAnIzdlZjlmZicsXG4gICAgY29sb3JJbnQ6IDB4N2VmOWZmLFxuICAgIHNlY29uZGFyeUNvbG9ySGV4OiAnI2M0YjVmZCcsXG4gICAgc2Vjb25kYXJ5Q29sb3JJbnQ6IDB4YzRiNWZkLFxuICAgIHNwcml0ZUtleTogJ3JlbW5hbnRfd2hpdGVfZHdhcmYnLFxuICAgIGljb25QYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcmVtbmFudF93aGl0ZV9kd2FyZi5wbmcnLFxuICAgIHNmeEtleTogJ3NmeF93aGl0ZV9kd2FyZicsXG4gICAgbGVhdmVzUmVtbmFudDogdHJ1ZSxcbiAgICB0YWdsaW5lOiAnR2VudGxlIFBsYW5ldGFyeSBOZWJ1bGEgXHUyMDIyIEdsb3dpbmcgQ2FyYm9uLU94eWdlbiBDb3JlJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0F0IHRoZSBsb3dlciBlZGdlIG9mIG1hc3NpdmUgc3RhcnMsIGdyYXZpdHkgaXMgbm90IHN0cm9uZyBlbm91Z2ggdG8gdHJpZ2dlciBhIHZpb2xlbnQgY29yZSBjb2xsYXBzZS4gSW5zdGVhZCwgdGhlIHN0YXIgc2hlZHMgaXRzIG91dGVyIGdhcyBsYXllcnMgaW50byBhIGdsb3dpbmcgcGxhbmV0YXJ5IG5lYnVsYSwgbGVhdmluZyBiZWhpbmQgYSBob3QsIEVhcnRoLXNpemVkIGRpYW1vbmQtZGVuc2UgV2hpdGUgRHdhcmYuJyxcbiAgICBob3dJdFdvcmtzOiBbXG4gICAgICAnVGhlIHN0YXIgZnVzZXMgaHlkcm9nZW4gaW50byBoZWxpdW0sIHRoZW4gaGVsaXVtIGludG8gY2FyYm9uIGFuZCBveHlnZW4uJyxcbiAgICAgICdPdXRlciBsYXllcnMgZ2VudGx5IGRyaWZ0IG91dHdhcmQgYXMgYSBsdW1pbm91cyB0ZWFsLWFuZC12aW9sZXQgbmVidWxhIHNoZWxsLicsXG4gICAgICAnUXVhbnR1bSBlbGVjdHJvbiBwcmVzc3VyZSBoYWx0cyBncmF2aXR5LCBsZWF2aW5nIGEgZ2xvd2luZyBXaGl0ZSBEd2FyZiBjb3JlLicsXG4gICAgXSxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ092ZXIgOTUlIG9mIHN0YXJzIGluIG91ciBNaWxreSBXYXlcdTIwMTRpbmNsdWRpbmcgb3VyIG93biBTdW4gaW4gYWJvdXQgNSBiaWxsaW9uIHllYXJzXHUyMDE0d2lsbCBlbmQgdGhlaXIgbGl2ZXMgYXMgZ2xvd2luZyBXaGl0ZSBEd2FyZnMuJyxcbiAgICBnbG9zc2FyeTogW1xuICAgICAge1xuICAgICAgICB0ZXJtOiAnU29sYXIgTWFzcyAoTVx1MjYwOSknLFxuICAgICAgICBkZWZpbml0aW9uOiAnQSB1bml0IG9mIG1hc3MgZXF1YWwgdG8gdGhlIG1hc3Mgb2Ygb3VyIFN1blx1MjAxNGFib3V0IDMzMywwMDAgdGltZXMgaGVhdmllciB0aGFuIEVhcnRoLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXJtOiAnUGxhbmV0YXJ5IE5lYnVsYScsXG4gICAgICAgIGRlZmluaXRpb246ICdBIGdsb3dpbmcgc2hlbGwgb2YgZ2FzIHB1ZmZlZCBvZmYgYnkgYW4gYWdpbmcgc3RhciAobm90IGFjdHVhbGx5IGEgcGxhbmV0ISkuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAgbmV1dHJvbl9zdGFyOiB7XG4gICAgaWQ6ICduZXV0cm9uX3N0YXInLFxuICAgIG5hbWU6ICdOZXV0cm9uIFN0YXInLFxuICAgIHNob3J0TmFtZTogJ05ldXRyb24gU3RhcicsXG4gICAgbWluTWFzczogMTAsXG4gICAgbWF4TWFzczogMTkuOSxcbiAgICBtYXNzUmFuZ2VMYWJlbDogJzEwIFx1MjAxMyAxOS45IE1cdTI2MDknLFxuICAgIGNvbG9ySGV4OiAnIzM4YmRmOCcsXG4gICAgY29sb3JJbnQ6IDB4MzhiZGY4LFxuICAgIHNlY29uZGFyeUNvbG9ySGV4OiAnIzIyZDNlZScsXG4gICAgc2Vjb25kYXJ5Q29sb3JJbnQ6IDB4MjJkM2VlLFxuICAgIHNwcml0ZUtleTogJ3JlbW5hbnRfbmV1dHJvbl9zdGFyJyxcbiAgICBpY29uUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3JlbW5hbnRfbmV1dHJvbl9zdGFyLnBuZycsXG4gICAgc2Z4S2V5OiAnc2Z4X25ldXRyb25fc3RhcicsXG4gICAgbGVhdmVzUmVtbmFudDogdHJ1ZSxcbiAgICB0YWdsaW5lOiAnQ29yZS1Db2xsYXBzZSBTdXBlcm5vdmEgXHUyMDIyIFVsdHJhLURlbnNlIFNwaW5uaW5nIFB1bHNhcicsXG4gICAgc3VtbWFyeTpcbiAgICAgICdCZXR3ZWVuIDEwIGFuZCAxOS45IHNvbGFyIG1hc3NlcywgdGhlIHN0YXIgYnVpbGRzIGFuIGlyb24gY29yZSB0aGF0IGNhbiBubyBsb25nZXIgZ2VuZXJhdGUgZW5lcmd5LiBUaGUgY29yZSBjb2xsYXBzZXMgaW4gYSBmcmFjdGlvbiBvZiBhIHNlY29uZCwgcmVib3VuZGluZyBpbiBhIGJyaWxsaWFudCBzdXBlcm5vdmEgd2hpbGUgY3J1c2hpbmcgcHJvdG9ucyBhbmQgZWxlY3Ryb25zIGludG8gYSBjaXR5LXNpemVkIE5ldXRyb24gU3RhciEnLFxuICAgIGhvd0l0V29ya3M6IFtcbiAgICAgICdOdWNsZWFyIGZ1c2lvbiBzdG9wcyBhdCBpcm9uLCBjYXVzaW5nIG91dHdhcmQgdGhlcm1hbCBwcmVzc3VyZSB0byB2YW5pc2ggaW5zdGFudGx5LicsXG4gICAgICAnR3Jhdml0eSBjcnVzaGVzIHRoZSBjb3JlIHRvIG51Y2xlYXIgZGVuc2l0eSwgc2VuZGluZyBhIHN1cGVyc29uaWMgc2hvY2t3YXZlIG91dHdhcmQuJyxcbiAgICAgICdBIHNwaW5uaW5nLCBzdXBlci1tYWduZXRpemVkIE5ldXRyb24gU3RhciAob2Z0ZW4gYSBwdWxzYXIpIHJlbWFpbnMgYXQgdGhlIGNlbnRlci4nLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBIHNpbmdsZSB0ZWFzcG9vbiBvZiBOZXV0cm9uIFN0YXIgbWF0ZXJpYWwgd2VpZ2hzIGFib3V0IDQgYmlsbGlvbiB0b25zIG9uIEVhcnRoISBBc3Ryb25vbWVycyBkZXRlY3Qgc3Bpbm5pbmcgbmV1dHJvbiBzdGFycyBhcyBjb3NtaWMgbGlnaHRob3VzZXMgY2FsbGVkIHB1bHNhcnMuJyxcbiAgICBnbG9zc2FyeTogW1xuICAgICAge1xuICAgICAgICB0ZXJtOiAnU3VwZXJub3ZhJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0EgdGl0YW5pYyBzdGVsbGFyIGV4cGxvc2lvbiB0aGF0IGNhbiBicmllZmx5IG91dHNoaW5lIGFuIGVudGlyZSBnYWxheHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdQdWxzYXInLFxuICAgICAgICBkZWZpbml0aW9uOiAnQSByYXBpZGx5IHNwaW5uaW5nIG5ldXRyb24gc3RhciB0aGF0IHN3ZWVwcyBiZWFtcyBvZiByYWRpYXRpb24gYWNyb3NzIHNwYWNlLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIGJsYWNrX2hvbGU6IHtcbiAgICBpZDogJ2JsYWNrX2hvbGUnLFxuICAgIG5hbWU6ICdDb3JlLUNvbGxhcHNlIEJsYWNrIEhvbGUnLFxuICAgIHNob3J0TmFtZTogJ0JsYWNrIEhvbGUnLFxuICAgIG1pbk1hc3M6IDIwLFxuICAgIG1heE1hc3M6IDEzOS45LFxuICAgIG1hc3NSYW5nZUxhYmVsOiAnMjAgXHUyMDEzIDEzOS45IE1cdTI2MDknLFxuICAgIGNvbG9ySGV4OiAnIzgxOGNmOCcsXG4gICAgY29sb3JJbnQ6IDB4ODE4Y2Y4LFxuICAgIHNlY29uZGFyeUNvbG9ySGV4OiAnI2E4NTVmNycsXG4gICAgc2Vjb25kYXJ5Q29sb3JJbnQ6IDB4YTg1NWY3LFxuICAgIHNwcml0ZUtleTogJ3JlbW5hbnRfYmxhY2tfaG9sZScsXG4gICAgaWNvblBhdGg6ICdhc3NldHMvc3ByaXRlcy9yZW1uYW50X2JsYWNrX2hvbGUucG5nJyxcbiAgICBzZnhLZXk6ICdzZnhfYmxhY2tfaG9sZScsXG4gICAgbGVhdmVzUmVtbmFudDogdHJ1ZSxcbiAgICB0YWdsaW5lOiAnTWFzc2l2ZSBJbXBsb3Npb24gXHUyMDIyIEV2ZW50IEhvcml6b24gUmVtbmFudCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdTdGFycyBmcm9tIDIwIHVwIHRvIG5lYXJseSAxNDAgc29sYXIgbWFzc2VzIGFyZSBzbyBoZWF2eSB0aGF0IGV2ZW4gbmV1dHJvbiBwcmVzc3VyZSBjYW5ub3Qgc3RvcCBncmF2aXR5LiBBZnRlciBhIGRyYW1hdGljIGNvbGxhcHNlLCB0aGUgY29yZSBjcnVzaGVzIGRvd24gcGFzdCBpdHMgZXNjYXBlLXZlbG9jaXR5IGxpbWl0LCBmb3JnaW5nIGEgc3RlbGxhci1tYXNzIEJsYWNrIEhvbGUuJyxcbiAgICBob3dJdFdvcmtzOiBbXG4gICAgICAnVGhlIGlyb24gY29yZSBjb2xsYXBzZXMgd2l0aCB1bnN0b3BwYWJsZSBncmF2aXRhdGlvbmFsIGZvcmNlLicsXG4gICAgICAnTm90IGV2ZW4gdGlnaHRseSBwYWNrZWQgbmV1dHJvbnMgY2FuIGhvbGQgYmFjayB0aGUgY3J1c2hpbmcgd2VpZ2h0LicsXG4gICAgICAnU3BhY2V0aW1lIGN1cnZlcyBjb21wbGV0ZWx5IGlud2FyZCwgZm9ybWluZyBhbiBFdmVudCBIb3Jpem9uIGZyb20gd2hpY2ggbm90IGV2ZW4gbGlnaHQgZXNjYXBlcy4nLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdPYnNlcnZhdG9yaWVzIGxpa2UgTElHTyBkZXRlY3QgcmlwcGxlcyBpbiBzcGFjZXRpbWUgKGdyYXZpdGF0aW9uYWwgd2F2ZXMpIHdoZW4gdHdvIHN0ZWxsYXItbWFzcyBibGFjayBob2xlcyBzcGlyYWwgdG9nZXRoZXIgYW5kIG1lcmdlLicsXG4gICAgZ2xvc3Nhcnk6IFtcbiAgICAgIHtcbiAgICAgICAgdGVybTogJ0V2ZW50IEhvcml6b24nLFxuICAgICAgICBkZWZpbml0aW9uOiAnVGhlIGJvdW5kYXJ5IGFyb3VuZCBhIGJsYWNrIGhvbGUgd2hlcmUgZ3Jhdml0eSBpcyBzbyBzdHJvbmcgdGhhdCBub3RoaW5nXHUyMDE0bm90IGV2ZW4gbGlnaHRcdTIwMTRjYW4gZXNjYXBlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXJtOiAnR3Jhdml0YXRpb25hbCBXYXZlcycsXG4gICAgICAgIGRlZmluaXRpb246ICdUaW55IHJpcHBsZXMgaW4gdGhlIGZhYnJpYyBvZiBzcGFjZSBjcmVhdGVkIGJ5IG1hc3NpdmUgYWNjZWxlcmF0aW5nIGNvc21pYyBvYmplY3RzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHBhaXJfaW5zdGFiaWxpdHk6IHtcbiAgICBpZDogJ3BhaXJfaW5zdGFiaWxpdHknLFxuICAgIG5hbWU6ICdQYWlyLUluc3RhYmlsaXR5IFN1cGVybm92YScsXG4gICAgc2hvcnROYW1lOiAnUGFpci1JbnN0YWJpbGl0eScsXG4gICAgbWluTWFzczogMTQwLFxuICAgIG1heE1hc3M6IDI1MCxcbiAgICBtYXNzUmFuZ2VMYWJlbDogJzE0MCBcdTIwMTMgMjUwIE1cdTI2MDknLFxuICAgIGNvbG9ySGV4OiAnI2ZiYmYyNCcsXG4gICAgY29sb3JJbnQ6IDB4ZmJiZjI0LFxuICAgIHNlY29uZGFyeUNvbG9ySGV4OiAnI2ZiOTIzYycsXG4gICAgc2Vjb25kYXJ5Q29sb3JJbnQ6IDB4ZmI5MjNjLFxuICAgIHNwcml0ZUtleTogJ3JlbW5hbnRfcGFpcl9pbnN0YWJpbGl0eScsXG4gICAgaWNvblBhdGg6ICdhc3NldHMvc3ByaXRlcy9yZW1uYW50X3BhaXJfaW5zdGFiaWxpdHkucG5nJyxcbiAgICBzZnhLZXk6ICdzZnhfcGFpcl9pbnN0YWJpbGl0eScsXG4gICAgbGVhdmVzUmVtbmFudDogZmFsc2UsXG4gICAgdGFnbGluZTogJ0NPTVBMRVRFIE9CTElURVJBVElPTiBcdTIwMjIgWkVSTyBSRU1OQU5UIExFRlQgQkVISU5EIScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdJbnNpZGUgdWx0cmEtbWFzc2l2ZSBwcmltb3JkaWFsIHN0YXJzICgxNDBcdTIwMTMyNTAgTVx1MjYwOSksIGNvcmUgZ2FtbWEtcmF5IHBob3RvbnMgZ3JvdyBzbyBlbmVyZ2V0aWMgdGhleSBzcG9udGFuZW91c2x5IGNvbnZlcnQgaW50byBlbGVjdHJvbi1wb3NpdHJvbiBwYWlycyEgT3V0d2FyZCBsaWdodCBwcmVzc3VyZSBwbHVtbWV0cywgdGhlIGNvcmUgY29udHJhY3RzLCBhbmQgcnVuYXdheSBveHlnZW4gZnVzaW9uIGJsb3dzIHRoZSBFTlRJUkUgc3RhciB0byBzbWl0aGVyZWVuc1x1MjAxNGxlYXZpbmcgTk9UIEVWRU4gQSBCTEFDSyBIT0xFIGJlaGluZCEnLFxuICAgIGhvd0l0V29ya3M6IFtcbiAgICAgICdDb3JlIHRlbXBlcmF0dXJlcyBleGNlZWQgMSBiaWxsaW9uIEtlbHZpbjsgZ2FtbWEtcmF5IGxpZ2h0IHN1cHBvcnRzIHRoZSBzdGFyIGFnYWluc3QgZ3Jhdml0eS4nLFxuICAgICAgJ1Bob3RvbnMgc3BvbnRhbmVvdXNseSB0cmFuc2Zvcm0gaW50byBtYXR0ZXItYW50aW1hdHRlciAoZWxlY3Ryb24gKyBwb3NpdHJvbikgcGFpcnMsIHN0ZWFsaW5nIHByZXNzdXJlLicsXG4gICAgICAnVGhlIGNvcmUgcGx1bmdlcyBpbndhcmQsIGlnbml0aW5nIGV4cGxvc2l2ZSBydW5hd2F5IG94eWdlbiBmdXNpb24gdGhhdCB2YXBvcml6ZXMgMTAwJSBvZiB0aGUgc3Rhclx1MjAxNFpFUk8gcmVtbmFudCEnLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdUaGlzIGV4YWN0IFwiUGFpci1JbnN0YWJpbGl0eSBNYXNzIEdhcFwiIGV4cGxhaW5zIHdoeSBncmF2aXRhdGlvbmFsLXdhdmUgZGV0ZWN0b3JzIHNlZSBhIG15c3RlcmlvdXMgZ2FwIGluIGJsYWNrIGhvbGUgc2l6ZXNcdTIwMTRhbmQgdGhlc2UgY29zbWljIHRpdGFucyBzZWVkZWQgdGhlIGVhcmx5IHVuaXZlcnNlIHdpdGggaGVhdnkgZWxlbWVudHMhJyxcbiAgICBnbG9zc2FyeTogW1xuICAgICAge1xuICAgICAgICB0ZXJtOiAnRWxlY3Ryb24tUG9zaXRyb24gUGFpcnMnLFxuICAgICAgICBkZWZpbml0aW9uOiAnQSBwYXJ0aWNsZSBvZiBtYXR0ZXIgKGVsZWN0cm9uKSBhbmQgaXRzIGFudGltYXR0ZXIgdHdpbiAocG9zaXRyb24pIGNyZWF0ZWQgc3RyYWlnaHQgZnJvbSBoaWdoLWVuZXJneSBnYW1tYS1yYXkgbGlnaHQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdSdW5hd2F5IE94eWdlbiBGdXNpb24nLFxuICAgICAgICBkZWZpbml0aW9uOiAnQW4gdW5jb250cm9sbGFibGUgbnVjbGVhciBjaGFpbiByZWFjdGlvbiB3aGVyZSBveHlnZW4gYXRvbXMgZnVzZSBzbyBmYXN0IHRoZSBlbnRpcmUgc3RhciBkZXRvbmF0ZXMgYXQgb25jZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICBkaXJlY3RfY29sbGFwc2U6IHtcbiAgICBpZDogJ2RpcmVjdF9jb2xsYXBzZScsXG4gICAgbmFtZTogJ0RpcmVjdC1Db2xsYXBzZSBCbGFjayBIb2xlJyxcbiAgICBzaG9ydE5hbWU6ICdEaXJlY3QgQ29sbGFwc2UnLFxuICAgIG1pbk1hc3M6IDI1MC4xLFxuICAgIG1heE1hc3M6IDMwMCxcbiAgICBtYXNzUmFuZ2VMYWJlbDogJzI1MC4xIFx1MjAxMyAzMDAgTVx1MjYwOScsXG4gICAgY29sb3JIZXg6ICcjZjQzZjVlJyxcbiAgICBjb2xvckludDogMHhmNDNmNWUsXG4gICAgc2Vjb25kYXJ5Q29sb3JIZXg6ICcjZDk0NmVmJyxcbiAgICBzZWNvbmRhcnlDb2xvckludDogMHhkOTQ2ZWYsXG4gICAgc3ByaXRlS2V5OiAncmVtbmFudF9kaXJlY3RfY29sbGFwc2UnLFxuICAgIGljb25QYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcmVtbmFudF9kaXJlY3RfY29sbGFwc2UucG5nJyxcbiAgICBzZnhLZXk6ICdzZnhfZGlyZWN0X2NvbGxhcHNlJyxcbiAgICBsZWF2ZXNSZW1uYW50OiB0cnVlLFxuICAgIHRhZ2xpbmU6ICdUb28gTWFzc2l2ZSB0byBFeHBsb2RlIFx1MjAyMiBJbnN0YW50IFN1cGVyLUhlYXZ5IEJsYWNrIEhvbGUnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQWJvdmUgMjUwIHNvbGFyIG1hc3NlcywgZXZlbiBydW5hd2F5IG94eWdlbiBmdXNpb24gY2Fubm90IGJsb3cgdGhlIHN0YXIgYXBhcnQhIEhpZ2gtZW5lcmd5IHBob3RvbnMgYWN0dWFsbHkgdGVhciBoZWF2eSBudWNsZWkgYXBhcnQgKHBob3RvZGlzaW50ZWdyYXRpb24pLCBhYnNvcmJpbmcgZW5lcmd5IGFuZCBsZXR0aW5nIGdyYXZpdHkgd2luIGluc3RhbnRseVx1MjAxNGNvbGxhcHNpbmcgdGhlIGVudGlyZSB0aXRhbiBzdHJhaWdodCBpbnRvIGEgbWFzc2l2ZSBCbGFjayBIb2xlLicsXG4gICAgaG93SXRXb3JrczogW1xuICAgICAgJ0dyYXZpdHkgaXMgc28gY29sb3NzYWwgdGhhdCBwYWlyLWluc3RhYmlsaXR5IGNvbGxhcHNlIGNhbm5vdCBiZSByZXZlcnNlZCBieSBmdXNpb24uJyxcbiAgICAgICdVbHRyYS1ob3QgZ2FtbWEgcmF5cyBzaGF0dGVyIGF0b21pYyBudWNsZWkgaW5zdGVhZCBvZiBoZWF0aW5nIHRoZSBzdGFyLCBkcmFpbmluZyBwcmVzc3VyZS4nLFxuICAgICAgJ1RoZSBzdGFyIHN3YWxsb3dzIGl0c2VsZiBkaXJlY3RseSBpbnRvIGEgc3VwZXItaGVhdnkgQmxhY2sgSG9sZSB3aXRoIGFsbW9zdCBubyBleHBsb3Npb24uJyxcbiAgICBdLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnQXN0cm9waHlzaWNpc3RzIHVzaW5nIHRoZSBKYW1lcyBXZWJiIFNwYWNlIFRlbGVzY29wZSB0aGluayBkaXJlY3QtY29sbGFwc2UgdGl0YW5zIGluIHRoZSBlYXJseSB1bml2ZXJzZSBtYXkgaGF2ZSBhY3RlZCBhcyB0aGUgXCJzZWVkc1wiIHRoYXQgZ3JldyBpbnRvIHN1cGVybWFzc2l2ZSBibGFjayBob2xlcyBhdCB0aGUgY2VudGVycyBvZiBnYWxheGllcy4nLFxuICAgIGdsb3NzYXJ5OiBbXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdEaXJlY3QgQ29sbGFwc2UnLFxuICAgICAgICBkZWZpbml0aW9uOiAnV2hlbiBhIGdpYW50IHN0YXIgY29sbGFwc2VzIHN0cmFpZ2h0IGludG8gYSBibGFjayBob2xlIHdpdGhvdXQgcmVib3VuZGluZyBpbiBhIGJyaWdodCBzdXBlcm5vdmEuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdQcmltb3JkaWFsIFN0YXInLFxuICAgICAgICBkZWZpbml0aW9uOiAnT25lIG9mIHRoZSB2ZXJ5IGZpcnN0IGdpYW50IHN0YXJzIGZvcm1lZCBhZnRlciB0aGUgQmlnIEJhbmcsIG1hZGUgYWxtb3N0IGVudGlyZWx5IG9mIGh5ZHJvZ2VuIGFuZCBoZWxpdW0uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBNSVNTSU9OUzogTWlzc2lvbkRlZltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgdGl0bGU6ICdNaXNzaW9uIDE6IENhbGlicmF0aW9uIEJhc2VsaW5lJyxcbiAgICBicmllZmluZzogJ0NoYXJ0IHRoZSBsb3dlciBzdGVsbGFyIHRocmVzaG9sZHMhIFRyaWdnZXIgMSBXaGl0ZSBEd2FyZiBhbmQgMSBOZXV0cm9uIFN0YXIgd2hpbGUgc3RheWluZyB3aXRoaW4geW91ciAzMCBNXHUyNjA5IFNvbGFyIE1hc3MgQnVkZ2V0LicsXG4gICAgYnVkZ2V0OiAzMCxcbiAgICBxdW90YXM6IFtcbiAgICAgIHsgcmVtbmFudElkOiAnd2hpdGVfZHdhcmYnLCBjb3VudDogMSB9LFxuICAgICAgeyByZW1uYW50SWQ6ICduZXV0cm9uX3N0YXInLCBjb3VudDogMSB9LFxuICAgIF0sXG4gICAgaGludDogJ1RyeSBkaWFsaW5nIDhcdTIwMTM5LjkgTVx1MjYwOSBmb3IgYSBXaGl0ZSBEd2FyZiBhbmQgMTBcdTIwMTMxOS45IE1cdTI2MDkgZm9yIGEgTmV1dHJvbiBTdGFyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ01pc3Npb24gMjogQWNyb3NzIHRoZSBIb3Jpem9uJyxcbiAgICBicmllZmluZzogJ0NvbXBhcmUgYSBzcGlubmluZyBOZXV0cm9uIFN0YXIgd2l0aCBhIENvcmUtQ29sbGFwc2UgQmxhY2sgSG9sZS4gU3RheSB3aXRoaW4gYSB0aWdodCA0MCBNXHUyNjA5IGJ1ZGdldCEnLFxuICAgIGJ1ZGdldDogNDAsXG4gICAgcXVvdGFzOiBbXG4gICAgICB7IHJlbW5hbnRJZDogJ25ldXRyb25fc3RhcicsIGNvdW50OiAxIH0sXG4gICAgICB7IHJlbW5hbnRJZDogJ2JsYWNrX2hvbGUnLCBjb3VudDogMSB9LFxuICAgIF0sXG4gICAgaGludDogJ1VzZSB+MTBcdTIwMTMxMiBNXHUyNjA5IGZvciB0aGUgTmV1dHJvbiBTdGFyIHNvIHlvdSBoYXZlIGF0IGxlYXN0IDIwIE1cdTI2MDkgbGVmdCBmb3IgdGhlIEJsYWNrIEhvbGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIHRpdGxlOiAnTWlzc2lvbiAzOiBUaGUgWmVyby1SZW1uYW50IFdpbmRvdycsXG4gICAgYnJpZWZpbmc6ICdGaW5kIHRoZSBlbHVzaXZlIFBhaXItSW5zdGFiaWxpdHkgem9uZSB3aGVyZSBydW5hd2F5IG94eWdlbiBmdXNpb24gbGVhdmVzIFpFUk8gcmVtbmFudCBiZWhpbmQhIEJ1ZGdldDogMTcwIE1cdTI2MDkuJyxcbiAgICBidWRnZXQ6IDE3MCxcbiAgICBxdW90YXM6IFt7IHJlbW5hbnRJZDogJ3BhaXJfaW5zdGFiaWxpdHknLCBjb3VudDogMSB9XSxcbiAgICBoaW50OiAnRGlhbCBiZXR3ZWVuIDE0MCBhbmQgMTcwIE1cdTI2MDkgdG8gZW50ZXIgdGhlIFBhaXItSW5zdGFiaWxpdHkgdGhyZXNob2xkIHdpdGhvdXQgZXhjZWVkaW5nIHlvdXIgYnVkZ2V0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICB0aXRsZTogJ01pc3Npb24gNDogQ29zbWljIEFsY2hlbXkgVHJpbycsXG4gICAgYnJpZWZpbmc6ICdQcm92ZSB5b3VyIG1hc3Rlcnkgb2YgbWFzcyBidWRnZXRpbmc6IHRyaWdnZXIgMSBQYWlyLUluc3RhYmlsaXR5IFN1cGVybm92YSwgMSBOZXV0cm9uIFN0YXIsIGFuZCAxIFdoaXRlIER3YXJmIGluIGp1c3QgMTc1IE1cdTI2MDkhJyxcbiAgICBidWRnZXQ6IDE3NSxcbiAgICBxdW90YXM6IFtcbiAgICAgIHsgcmVtbmFudElkOiAncGFpcl9pbnN0YWJpbGl0eScsIGNvdW50OiAxIH0sXG4gICAgICB7IHJlbW5hbnRJZDogJ25ldXRyb25fc3RhcicsIGNvdW50OiAxIH0sXG4gICAgICB7IHJlbW5hbnRJZDogJ3doaXRlX2R3YXJmJywgY291bnQ6IDEgfSxcbiAgICBdLFxuICAgIGhpbnQ6ICdTdGF5IGNsb3NlIHRvIGVhY2ggdGhyZXNob2xkIGZsb29yOiB+MTQyIE1cdTI2MDkgKyB+MTEgTVx1MjYwOSArIH44LjUgTVx1MjYwOSA9IDE2MS41IE1cdTI2MDkhJyxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIHRpdGxlOiAnTWlzc2lvbiA1OiBUaXRhbiBTcGVjdHJ1bSBNYXN0ZXJ5JyxcbiAgICBicmllZmluZzogJ0NvbnRyYXN0IHRoZSB0d28gdWx0cmEtbWFzc2l2ZSBmYXRlczogMSBQYWlyLUluc3RhYmlsaXR5IE9ibGl0ZXJhdGlvbiBhbmQgMSBEaXJlY3QtQ29sbGFwc2UgQmxhY2sgSG9sZSB3aXRoaW4gNDE1IE1cdTI2MDkhJyxcbiAgICBidWRnZXQ6IDQxNSxcbiAgICBxdW90YXM6IFtcbiAgICAgIHsgcmVtbmFudElkOiAncGFpcl9pbnN0YWJpbGl0eScsIGNvdW50OiAxIH0sXG4gICAgICB7IHJlbW5hbnRJZDogJ2RpcmVjdF9jb2xsYXBzZScsIGNvdW50OiAxIH0sXG4gICAgXSxcbiAgICBoaW50OiAnRGlyZWN0IENvbGxhcHNlIHN0YXJ0cyByaWdodCBhYm92ZSAyNTAgTVx1MjYwOSAoZS5nLiwgMjU1IE1cdTI2MDkpIGFuZCBQYWlyLUluc3RhYmlsaXR5IHN0YXJ0cyBhdCAxNDAgTVx1MjYwOS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNsYW1wTWFzcyhtYXNzOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoTUlOX01BU1MsIE1hdGgubWluKE1BWF9NQVNTLCBtYXNzKSk7XG4gIHJldHVybiBNYXRoLnJvdW5kKGNsYW1wZWQgKiAxMCkgLyAxMDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFJlbW5hbnRGb3JNYXNzKG1hc3M6IG51bWJlcik6IFJlbW5hbnRJbmZvIHtcbiAgY29uc3QgbSA9IGNsYW1wTWFzcyhtYXNzKTtcbiAgaWYgKG0gPCAxMCkgcmV0dXJuIFJFTU5BTlRTLndoaXRlX2R3YXJmO1xuICBpZiAobSA8IDIwKSByZXR1cm4gUkVNTkFOVFMubmV1dHJvbl9zdGFyO1xuICBpZiAobSA8IDE0MCkgcmV0dXJuIFJFTU5BTlRTLmJsYWNrX2hvbGU7XG4gIGlmIChtIDw9IDI1MCkgcmV0dXJuIFJFTU5BTlRTLnBhaXJfaW5zdGFiaWxpdHk7XG4gIHJldHVybiBSRU1OQU5UUy5kaXJlY3RfY29sbGFwc2U7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhclZpc3VhbFByb2ZpbGUge1xuICBjb3JlQ29sb3I6IG51bWJlcjtcbiAgZ2xvd0NvbG9yOiBudW1iZXI7XG4gIHJhZGl1c1B4OiBudW1iZXI7XG4gIHRlbXBNSzogbnVtYmVyOyAvLyBDb3JlIHRlbXBlcmF0dXJlIGluIE1pbGxpb24gS2VsdmluXG4gIHByZXNzdXJlUmF0aW86IG51bWJlcjsgLy8gMC4uMSB3aGVyZSAwLjUgaXMgYmFsYW5jZWQ7IDwwLjUgZ3Jhdml0eSB3aW5zOyA+MC41IHRoZXJtYWwgcHJlc3N1cmUgc3VyZ2VzXG4gIGluc3RhYmlsaXR5OiBudW1iZXI7IC8vIDAuLjEgdmlzdWFsIHRyZW1vciBpbnRlbnNpdHkgKHBlYWtzIGluIFBhaXItSW5zdGFiaWxpdHkgMTQwLTI1MClcbiAgYmFsYW5jZUxhYmVsOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTdGFyVmlzdWFsUHJvZmlsZShtYXNzOiBudW1iZXIpOiBTdGFyVmlzdWFsUHJvZmlsZSB7XG4gIGNvbnN0IG0gPSBjbGFtcE1hc3MobWFzcyk7XG4gIGNvbnN0IG5vcm0gPSAobSAtIE1JTl9NQVNTKSAvIChNQVhfTUFTUyAtIE1JTl9NQVNTKTtcbiAgY29uc3QgcmFkaXVzUHggPSAyNiArIE1hdGgucG93KG5vcm0sIDAuNTUpICogMzQ7IC8vIDI2cHggdG8gNjBweFxuXG4gIGlmIChtIDwgMTApIHtcbiAgICByZXR1cm4ge1xuICAgICAgY29yZUNvbG9yOiAweGUwZjdmZixcbiAgICAgIGdsb3dDb2xvcjogMHg3ZWY5ZmYsXG4gICAgICByYWRpdXNQeCxcbiAgICAgIHRlbXBNSzogTWF0aC5yb3VuZCgxODAgKyAobSAtIDgpICogNjApLFxuICAgICAgcHJlc3N1cmVSYXRpbzogMC41NCxcbiAgICAgIGluc3RhYmlsaXR5OiAwLjA4LFxuICAgICAgYmFsYW5jZUxhYmVsOiAnVGhlcm1hbCBQcmVzc3VyZSBIb2xkcycsXG4gICAgfTtcbiAgfVxuICBpZiAobSA8IDIwKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGNvcmVDb2xvcjogMHhkOGYzZmYsXG4gICAgICBnbG93Q29sb3I6IDB4MzhiZGY4LFxuICAgICAgcmFkaXVzUHgsXG4gICAgICB0ZW1wTUs6IE1hdGgucm91bmQoNDUwICsgKG0gLSAxMCkgKiAzNSksXG4gICAgICBwcmVzc3VyZVJhdGlvOiAwLjQyLFxuICAgICAgaW5zdGFiaWxpdHk6IDAuMjUsXG4gICAgICBiYWxhbmNlTGFiZWw6ICdJcm9uIENvcmUgQ29tcHJlc3Npb24nLFxuICAgIH07XG4gIH1cbiAgaWYgKG0gPCAxNDApIHtcbiAgICByZXR1cm4ge1xuICAgICAgY29yZUNvbG9yOiAweGRkZDZmZSxcbiAgICAgIGdsb3dDb2xvcjogMHg4MThjZjgsXG4gICAgICByYWRpdXNQeCxcbiAgICAgIHRlbXBNSzogTWF0aC5yb3VuZCg4MDAgKyAoKG0gLSAyMCkgLyAxMjApICogMzUwKSxcbiAgICAgIHByZXNzdXJlUmF0aW86IDAuMjgsXG4gICAgICBpbnN0YWJpbGl0eTogMC40MixcbiAgICAgIGJhbGFuY2VMYWJlbDogJ0dyYXZpdHkgT3ZlcndoZWxtcyBDb3JlJyxcbiAgICB9O1xuICB9XG4gIGlmIChtIDw9IDI1MCkge1xuICAgIHJldHVybiB7XG4gICAgICBjb3JlQ29sb3I6IDB4ZmZmN2Q2LFxuICAgICAgZ2xvd0NvbG9yOiAweGZiYmYyNCxcbiAgICAgIHJhZGl1c1B4LFxuICAgICAgdGVtcE1LOiBNYXRoLnJvdW5kKDEyNTAgKyAoKG0gLSAxNDApIC8gMTEwKSAqIDg1MCksXG4gICAgICBwcmVzc3VyZVJhdGlvOiAwLjE0LFxuICAgICAgaW5zdGFiaWxpdHk6IDAuOTIsXG4gICAgICBiYWxhbmNlTGFiZWw6ICdQQUlSLUlOU1RBQklMSVRZIENSSVRJQ0FMIScsXG4gICAgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIGNvcmVDb2xvcjogMHhmZmU0ZTYsXG4gICAgZ2xvd0NvbG9yOiAweGY0M2Y1ZSxcbiAgICByYWRpdXNQeCxcbiAgICB0ZW1wTUs6IE1hdGgucm91bmQoMjIwMCArICgobSAtIDI1MCkgLyA1MCkgKiA2MDApLFxuICAgIHByZXNzdXJlUmF0aW86IDAuMDYsXG4gICAgaW5zdGFiaWxpdHk6IDAuNjUsXG4gICAgYmFsYW5jZUxhYmVsOiAnVG90YWwgR3Jhdml0YXRpb25hbCBDb2xsYXBzZScsXG4gIH07XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB0eXBlIHsgR2FtZU1vZGUsIEdhbWVTY3JlZW4sIFJlbW5hbnRJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVFdmVudE1hcCB7XG4gICd1aTpzdGFydCc6IChtb2RlOiBHYW1lTW9kZSkgPT4gdm9pZDtcbiAgJ3VpOm1hc3MtY2hhbmdlJzogKG1hc3M6IG51bWJlcikgPT4gdm9pZDtcbiAgJ3VpOmlnbml0ZSc6ICgpID0+IHZvaWQ7XG4gICd1aTptb2RlLWNoYW5nZSc6IChtb2RlOiBHYW1lTW9kZSkgPT4gdm9pZDtcbiAgJ3VpOnNlbGVjdC1taXNzaW9uJzogKG1pc3Npb25JbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICAndWk6cmV0cnktbWlzc2lvbic6ICgpID0+IHZvaWQ7XG4gICd1aTpuZXh0LW1pc3Npb24nOiAoKSA9PiB2b2lkO1xuICAnc2ltOnN0YXJ0ZWQnOiAobWFzczogbnVtYmVyLCByZW1uYW50SWQ6IFJlbW5hbnRJZCkgPT4gdm9pZDtcbiAgJ3NpbTpwZWFrJzogKG1hc3M6IG51bWJlciwgcmVtbmFudElkOiBSZW1uYW50SWQpID0+IHZvaWQ7XG4gICdzaW06Y29tcGxldGUnOiAobWFzczogbnVtYmVyLCByZW1uYW50SWQ6IFJlbW5hbnRJZCkgPT4gdm9pZDtcbiAgJ3N0YXRlOmNoYW5nZWQnOiAoc2NyZWVuOiBHYW1lU2NyZWVuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgZ2FtZUV2ZW50cyA9IG5ldyBFdmVudEVtaXR0ZXI8R2FtZUV2ZW50TWFwPigpO1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBSRU1OQU5UX09SREVSIH0gZnJvbSAnLi9kYXRhL2FzdHJvcGh5c2ljcyc7XG5pbXBvcnQgdHlwZSB7IFJlbW5hbnRJZCwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc3RlbGxhcl9mYXRlX3NhdmVfdjEnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgZGlzY292ZXJlZDogW10sXG4gIGNvbXBsZXRlZE1pc3Npb25zOiBbXSxcbiAgdHV0b3JpYWxTZWVuOiBmYWxzZSxcbiAgaGlnaFNjb3JlOiAwLFxuICBjdXJyZW50TWlzc2lvbkluZGV4OiAwLFxufTtcblxuZnVuY3Rpb24gc2FuaXRpemVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4ge1xuICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgZGlzY292ZXJlZDogW10sXG4gICAgICBjb21wbGV0ZWRNaXNzaW9uczogW10sXG4gICAgfTtcbiAgfVxuICBjb25zdCByID0gcmF3IGFzIFBhcnRpYWw8U2F2ZURhdGE+O1xuICBjb25zdCB2YWxpZFJlbW5hbnRzID0gbmV3IFNldDxzdHJpbmc+KFJFTU5BTlRfT1JERVIpO1xuICBjb25zdCBkaXNjb3ZlcmVkID0gQXJyYXkuaXNBcnJheShyLmRpc2NvdmVyZWQpXG4gICAgPyAoci5kaXNjb3ZlcmVkLmZpbHRlcigoaWQpOiBpZCBpcyBSZW1uYW50SWQgPT4gdHlwZW9mIGlkID09PSAnc3RyaW5nJyAmJiB2YWxpZFJlbW5hbnRzLmhhcyhpZCkpKVxuICAgIDogW107XG4gIGNvbnN0IGNvbXBsZXRlZE1pc3Npb25zID0gQXJyYXkuaXNBcnJheShyLmNvbXBsZXRlZE1pc3Npb25zKVxuICAgID8gci5jb21wbGV0ZWRNaXNzaW9ucy5maWx0ZXIoKG4pOiBuIGlzIG51bWJlciA9PiB0eXBlb2YgbiA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKG4pKVxuICAgIDogW107XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBkaXNjb3ZlcmVkOiBBcnJheS5mcm9tKG5ldyBTZXQoZGlzY292ZXJlZCkpLFxuICAgIGNvbXBsZXRlZE1pc3Npb25zOiBBcnJheS5mcm9tKG5ldyBTZXQoY29tcGxldGVkTWlzc2lvbnMpKSxcbiAgICB0dXRvcmlhbFNlZW46IEJvb2xlYW4oci50dXRvcmlhbFNlZW4pLFxuICAgIGhpZ2hTY29yZTogdHlwZW9mIHIuaGlnaFNjb3JlID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUoci5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgci5oaWdoU2NvcmUpIDogMCxcbiAgICBjdXJyZW50TWlzc2lvbkluZGV4OlxuICAgICAgdHlwZW9mIHIuY3VycmVudE1pc3Npb25JbmRleCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHIuY3VycmVudE1pc3Npb25JbmRleClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbig0LCBNYXRoLmZsb29yKHIuY3VycmVudE1pc3Npb25JbmRleCkpKVxuICAgICAgICA6IDAsXG4gIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUGxheWVyUHJvZ3Jlc3MoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgcmV0dXJuIHNhbml0aXplU2F2ZShyYXcpO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gc2FuaXRpemVTYXZlKG51bGwpO1xuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlUGxheWVyUHJvZ3Jlc3MoZGF0YTogU2F2ZURhdGEpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBHcmFjZWZ1bCBuby1vcCBpZiBzdG9yYWdlIHVuYXZhaWxhYmxlXG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJpbmRBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogZ2V0U25hcHNob3QoKSB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCB9KTtcbn1cbiIsICJpbXBvcnQgeyBpc0F1ZGlvTXV0ZWQsIHBsYXlTZngsIHRvZ2dsZUF1ZGlvTXV0ZSwgdW5sb2NrQW5kU3RhcnRCZ20gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQge1xuICBjbGFtcE1hc3MsXG4gIGdldFJlbW5hbnRGb3JNYXNzLFxuICBnZXRTdGFyVmlzdWFsUHJvZmlsZSxcbiAgTUFYX01BU1MsXG4gIE1JTl9NQVNTLFxuICBNSVNTSU9OUyxcbiAgUkVNTkFOVF9PUkRFUixcbiAgUkVNTkFOVFMsXG59IGZyb20gJy4uL2RhdGEvYXN0cm9waHlzaWNzJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUgeyBPYnNlcnZhdG9yeVNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL09ic2VydmF0b3J5U2NlbmUnO1xuaW1wb3J0IHsgYmluZEF1dG9TYXZlLCBsb2FkUGxheWVyUHJvZ3Jlc3MsIHNhdmVQbGF5ZXJQcm9ncmVzcyB9IGZyb20gJy4uL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUgeyBHYW1lTW9kZSwgR2FtZVNjcmVlbiwgR2FtZVN0YXRlU25hcHNob3QsIFJlbW5hbnRJZCwgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBUdXRvcmlhbFN0ZXAge1xuICB0aXRsZTogc3RyaW5nO1xuICBib2R5OiBzdHJpbmc7XG4gIHRhcmdldFNlbGVjdG9yOiBzdHJpbmc7XG59XG5cbmNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHRpdGxlOiAnV2VsY29tZSwgU3RlbGxhciBQaHlzaWNpc3QhJyxcbiAgICBib2R5OiAnWW91ciBtaXNzaW9uIGlzIHRvIG1hcCBob3cgbWFzc2l2ZSBwcmltb3JkaWFsIHN0YXJzIGVuZCB0aGVpciBsaXZlc1x1MjAxNGZyb20gOCB0byAzMDAgU29sYXIgTWFzc2VzIChNXHUyNjA5KS4gVXNlIHRoZSBNYXNzIERpYWwgYmVsb3cgdG8gY2hvb3NlIGEgc3Rhclx1MjAxOXMgc3RhcnRpbmcgd2VpZ2h0LicsXG4gICAgdGFyZ2V0U2VsZWN0b3I6ICcjY29uc29sZS1wYW5lbCcsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1dhdGNoIHRoZSBCYWxhbmNlIFNjYWxlICYgQnVkZ2V0JyxcbiAgICBib2R5OiAnSW5zaWRlIGV2ZXJ5IHN0YXIsIG91dHdhcmQgdGhlcm1hbCBwcmVzc3VyZSBmaWdodHMgaW53YXJkIGdyYXZpdHkuIEluIE1pc3Npb24gTW9kZSwgZWFjaCB0ZXN0IHNwZW5kcyBTb2xhciBNYXNzIGZyb20geW91ciBidWRnZXRcdTIwMTRzbyBkaWFsIHNtYXJ0bHkgdG8gaGl0IGV2ZXJ5IHF1b3RhIScsXG4gICAgdGFyZ2V0U2VsZWN0b3I6ICcjbWlzc2lvbi1zdHJpcCcsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ0lnbml0ZSAmIENoYXJ0IHRoZSBEZXN0aW55IFNwZWN0cnVtJyxcbiAgICBib2R5OiAnUHJlc3MgSUdOSVRFIFNUQVIgdG8gdHJpZ2dlciB0aGUgc3Rhclx1MjAxOXMgZmF0ZSEgRWFjaCBuZXcgcmVtbmFudCB5b3UgZGlzY292ZXIgdW5sb2NrcyBvbiB0aGUgdG9wIERlc3RpbnkgQ2hhcnQgd2l0aCBwbGFpbi1sYW5ndWFnZSBhc3Ryb3BoeXNpY3Mgbm90ZXMuIENhbiB5b3UgZmluZCB0aGUgMTQwXHUyMDEzMjUwIE1cdTI2MDkgUGFpci1JbnN0YWJpbGl0eSB3aW5kb3cgdGhhdCBsZWF2ZXMgWkVSTyByZW1uYW50PycsXG4gICAgdGFyZ2V0U2VsZWN0b3I6ICcjYnRuLWlnbml0ZScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2NlbmU6IE9ic2VydmF0b3J5U2NlbmU7XG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGE7XG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiBHYW1lTW9kZSA9ICdtaXNzaW9uJztcbiAgcHJpdmF0ZSBtYXNzID0gMTI7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIG1pc3Npb25JbmRleCA9IDA7XG4gIHByaXZhdGUgYnVkZ2V0UmVtYWluaW5nID0gTUlTU0lPTlNbMF0uYnVkZ2V0O1xuICBwcml2YXRlIG1pc3Npb25Qcm9ncmVzczogUmVjb3JkPFJlbW5hbnRJZCwgbnVtYmVyPiA9IHtcbiAgICB3aGl0ZV9kd2FyZjogMCxcbiAgICBuZXV0cm9uX3N0YXI6IDAsXG4gICAgYmxhY2tfaG9sZTogMCxcbiAgICBwYWlyX2luc3RhYmlsaXR5OiAwLFxuICAgIGRpcmVjdF9jb2xsYXBzZTogMCxcbiAgfTtcbiAgcHJpdmF0ZSBsYXN0UmVtbmFudDogUmVtbmFudElkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gLTE7XG4gIHByaXZhdGUgcGVuZGluZ01pc3Npb25SZXN1bHQ6ICdjb21wbGV0ZScgfCAnZmFpbGVkJyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RUaWNrTWFzcyA9IDEyO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUm9vdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNoYXJ0U3RyaXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uU3RyaXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uVGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1pc3Npb25RdW90YXNFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ1ZGdldFRleHRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ1ZGdldEJhckZpbGxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk1vZGVNaXNzaW9uITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTW9kZVNhbmRib3ghOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR3VpZGUhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXRyeU1pc3Npb24hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG1hc3NTbGlkZXIhOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIG1hc3NWYWx1ZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGVtcFJlYWRvdXRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlZ2ltZVJlYWRvdXRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bklnbml0ZSE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIE1vZGFsc1xuICBwcml2YXRlIG1vZGFsQmFja2Ryb3AhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXNjb3ZlcnlNb2RhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1pc3Npb25Nb2RhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsQ2FyZCE6IEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBPYnNlcnZhdG9yeVNjZW5lLCBpbml0aWFsU2F2ZTogU2F2ZURhdGEpIHtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5zYXZlID0gaW5pdGlhbFNhdmU7XG4gICAgdGhpcy5taXNzaW9uSW5kZXggPSBNYXRoLm1pbihNSVNTSU9OUy5sZW5ndGggLSAxLCBpbml0aWFsU2F2ZS5jdXJyZW50TWlzc2lvbkluZGV4IHx8IDApO1xuICAgIHRoaXMuc2NvcmUgPSBpbml0aWFsU2F2ZS5oaWdoU2NvcmUgfHwgMDtcblxuICAgIHRoaXMuY2FjaGVEb20oKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlbmRlckRlc3RpbnlDaGFydCgpO1xuICAgIHRoaXMubG9hZE1pc3Npb24odGhpcy5taXNzaW9uSW5kZXgsIGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB0aGlzLnNldE1hc3NJbnRlcm5hbCgxMiwgZmFsc2UpO1xuXG4gICAgYmluZEF1dG9TYXZlKCgpID0+ICh7XG4gICAgICAuLi50aGlzLnNhdmUsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgY3VycmVudE1pc3Npb25JbmRleDogdGhpcy5taXNzaW9uSW5kZXgsXG4gICAgfSkpO1xuICB9XG5cbiAgcHVibGljIHN0YXRpYyBhc3luYyBjcmVhdGUoc2NlbmU6IE9ic2VydmF0b3J5U2NlbmUpOiBQcm9taXNlPEh1ZENvbnRyb2xsZXI+IHtcbiAgICBjb25zdCBzYXZlID0gYXdhaXQgbG9hZFBsYXllclByb2dyZXNzKCk7XG4gICAgcmV0dXJuIG5ldyBIdWRDb250cm9sbGVyKHNjZW5lLCBzYXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgY2FjaGVEb20oKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLmh1ZFJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvb3QnKSE7XG4gICAgdGhpcy5jaGFydFN0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc3RpbnktY2hhcnQnKSE7XG4gICAgdGhpcy5taXNzaW9uU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1zdHJpcCcpITtcbiAgICB0aGlzLm1pc3Npb25UaXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tdGl0bGUnKSE7XG4gICAgdGhpcy5taXNzaW9uUXVvdGFzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1xdW90YXMnKSE7XG4gICAgdGhpcy5idWRnZXRUZXh0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnVkZ2V0LXRleHQnKSE7XG4gICAgdGhpcy5idWRnZXRCYXJGaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnVkZ2V0LWJhci1maWxsJykhO1xuICAgIHRoaXMuYnRuTW9kZU1pc3Npb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vZGUtbWlzc2lvbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTW9kZVNhbmRib3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vZGUtc2FuZGJveCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5SZXRyeU1pc3Npb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJldHJ5LWlubGluZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5tYXNzU2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc3Mtc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLm1hc3NWYWx1ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc3MtdmFsdWUnKSE7XG4gICAgdGhpcy50ZW1wUmVhZG91dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbXAtcmVhZG91dCcpITtcbiAgICB0aGlzLnJlZ2ltZVJlYWRvdXRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWdpbWUtcmVhZG91dCcpITtcbiAgICB0aGlzLmJ0bklnbml0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taWduaXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFja2Ryb3AnKSE7XG4gICAgdGhpcy5kaXNjb3ZlcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNjb3ZlcnktbW9kYWwnKSE7XG4gICAgdGhpcy5taXNzaW9uTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1tb2RhbCcpITtcbiAgICB0aGlzLnR1dG9yaWFsQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1jYXJkJykhO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0TWlzc2lvbkJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtbWlzc2lvbicpITtcbiAgICBjb25zdCBzdGFydFNhbmRib3hCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LXNhbmRib3gnKSE7XG5cbiAgICBzdGFydE1pc3Npb25CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgcGxheVNmeCgnc2Z4X3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgnbWlzc2lvbicpO1xuICAgIH0pO1xuXG4gICAgc3RhcnRTYW5kYm94QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHBsYXlTZngoJ3NmeF91aV9jbGljaycpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoJ3NhbmRib3gnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTW9kZU1pc3Npb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgcGxheVNmeCgnc2Z4X3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnNldE1vZGUoJ21pc3Npb24nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTW9kZVNhbmRib3guYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgcGxheVNmeCgnc2Z4X3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnNldE1vZGUoJ3NhbmRib3gnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRvZ2dsZUF1ZGlvTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHBsYXlTZngoJ3NmeF91aV9jbGljaycpO1xuICAgICAgdGhpcy5zdGFydFR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJldHJ5TWlzc2lvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5U2Z4KCdzZnhfdWlfY2xpY2snKTtcbiAgICAgIHRoaXMubG9hZE1pc3Npb24odGhpcy5taXNzaW9uSW5kZXgsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gU2xpZGVyIGlucHV0XG4gICAgdGhpcy5tYXNzU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IHZhbCA9IHBhcnNlRmxvYXQodGhpcy5tYXNzU2xpZGVyLnZhbHVlKTtcbiAgICAgIHRoaXMuc2V0TWFzc0ludGVybmFsKHZhbCwgdHJ1ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBGaW5lLXR1bmUgYnV0dG9uc1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1tYXNzLWRlbHRhXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCBkZWx0YSA9IHBhcnNlRmxvYXQoYnRuLmRhdGFzZXQubWFzc0RlbHRhIHx8ICcwJyk7XG4gICAgICAgIHRoaXMuc2V0TWFzc0ludGVybmFsKHRoaXMubWFzcyArIGRlbHRhLCB0cnVlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gSWduaXRlIGJ1dHRvblxuICAgIHRoaXMuYnRuSWduaXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMucmVxdWVzdElnbml0ZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIChTcGFjZS9FbnRlciB0byBpZ25pdGUsIExlZnQvUmlnaHQgYXJyb3dzIHRvIGRpYWwpXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmICghdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyB8fCBlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2xvc2VBbGxNb2RhbHMoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2V0TWFzc0ludGVybmFsKHRoaXMubWFzcyArIChlLnNoaWZ0S2V5ID8gMTAgOiAxKSwgdHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2V0TWFzc0ludGVybmFsKHRoaXMubWFzcyAtIChlLnNoaWZ0S2V5ID8gMTAgOiAxKSwgdHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ/LnRhZ05hbWUgIT09ICdCVVRUT04nKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMucmVxdWVzdElnbml0ZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBEaXNjb3ZlcnkgbW9kYWwgY2xvc2VcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWRpc2NvdmVyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHBsYXlTZngoJ3NmeF91aV9jbGljaycpO1xuICAgICAgdGhpcy5jbG9zZUFsbE1vZGFscygpO1xuICAgICAgaWYgKHRoaXMucGVuZGluZ01pc3Npb25SZXN1bHQpIHtcbiAgICAgICAgY29uc3QgcmVzID0gdGhpcy5wZW5kaW5nTWlzc2lvblJlc3VsdDtcbiAgICAgICAgdGhpcy5wZW5kaW5nTWlzc2lvblJlc3VsdCA9IG51bGw7XG4gICAgICAgIHRoaXMuc2hvd01pc3Npb25Nb2RhbChyZXMpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gTWlzc2lvbiBtb2RhbCBidXR0b25zXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1taXNzaW9uLW5leHQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdzZnhfdWlfY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VBbGxNb2RhbHMoKTtcbiAgICAgIGlmICh0aGlzLm1pc3Npb25JbmRleCArIDEgPCBNSVNTSU9OUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5sb2FkTWlzc2lvbih0aGlzLm1pc3Npb25JbmRleCArIDEsIHRydWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZXRNb2RlKCdzYW5kYm94Jyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1pc3Npb24tcmV0cnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdzZnhfdWlfY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VBbGxNb2RhbHMoKTtcbiAgICAgIHRoaXMubG9hZE1pc3Npb24odGhpcy5taXNzaW9uSW5kZXgsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1taXNzaW9uLXNhbmRib3gnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdzZnhfdWlfY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VBbGxNb2RhbHMoKTtcbiAgICAgIHRoaXMuc2V0TW9kZSgnc2FuZGJveCcpO1xuICAgIH0pO1xuXG4gICAgLy8gVHV0b3JpYWwgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LW5leHQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdzZnhfdWlfY2xpY2snKTtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1za2lwJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgcGxheVNmeCgnc2Z4X3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBMaXN0ZW4gdG8gc2ltdWxhdGlvbiBjb21wbGV0aW9uIGZyb20gUGhhc2VyIHNjZW5lXG4gICAgZ2FtZUV2ZW50cy5vbignc2ltOmNvbXBsZXRlJywgKHNpbU1hc3M6IG51bWJlciwgcmVtbmFudElkOiBSZW1uYW50SWQpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlU2ltdWxhdGlvbkNvbXBsZXRlKHNpbU1hc3MsIHJlbW5hbnRJZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKG1vZGU6IEdhbWVNb2RlID0gJ21pc3Npb24nKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2V0TW9kZShtb2RlKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnLCB0aGlzLnNjcmVlbik7XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS50dXRvcmlhbFNlZW4gJiYgbW9kZSA9PT0gJ21pc3Npb24nKSB7XG4gICAgICB0aGlzLnN0YXJ0VHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kZShtb2RlOiBHYW1lTW9kZSk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5idG5Nb2RlTWlzc2lvbi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBtb2RlID09PSAnbWlzc2lvbicpO1xuICAgIHRoaXMuYnRuTW9kZVNhbmRib3guY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbW9kZSA9PT0gJ3NhbmRib3gnKTtcbiAgICB0aGlzLm1pc3Npb25TdHJpcC5jbGFzc0xpc3QudG9nZ2xlKCdzYW5kYm94LW1vZGUnLCBtb2RlID09PSAnc2FuZGJveCcpO1xuICAgIHRoaXMuc2NlbmUucmVzZXRUb0lkbGUoKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOm1vZGUtY2hhbmdlJywgbW9kZSk7XG5cbiAgICBpZiAobW9kZSA9PT0gJ21pc3Npb24nKSB7XG4gICAgICB0aGlzLmxvYWRNaXNzaW9uKHRoaXMubWlzc2lvbkluZGV4LCBmYWxzZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVuZGVyTWlzc2lvblN0cmlwKCk7XG4gICAgICB0aGlzLnNjZW5lLnNldEJ1ZGdldENvbnRleHQoOTk5LCA5OTksICdzYW5kYm94Jyk7XG4gICAgICB0aGlzLnVwZGF0ZUlnbml0ZUJ1dHRvbigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9hZE1pc3Npb24oaW5kZXg6IG51bWJlciwgcmVzZXRTY2VuZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubWlzc2lvbkluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUlTU0lPTlMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICBjb25zdCBtID0gTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdO1xuICAgIHRoaXMuYnVkZ2V0UmVtYWluaW5nID0gbS5idWRnZXQ7XG4gICAgdGhpcy5taXNzaW9uUHJvZ3Jlc3MgPSB7XG4gICAgICB3aGl0ZV9kd2FyZjogMCxcbiAgICAgIG5ldXRyb25fc3RhcjogMCxcbiAgICAgIGJsYWNrX2hvbGU6IDAsXG4gICAgICBwYWlyX2luc3RhYmlsaXR5OiAwLFxuICAgICAgZGlyZWN0X2NvbGxhcHNlOiAwLFxuICAgIH07XG4gICAgdGhpcy5wZW5kaW5nTWlzc2lvblJlc3VsdCA9IG51bGw7XG4gICAgaWYgKHJlc2V0U2NlbmUpIHtcbiAgICAgIHRoaXMuc2NlbmUucmVzZXRUb0lkbGUoKTtcbiAgICB9XG4gICAgdGhpcy5zY2VuZS5zZXRCdWRnZXRDb250ZXh0KHRoaXMuYnVkZ2V0UmVtYWluaW5nLCBtLmJ1ZGdldCwgdGhpcy5tb2RlKTtcbiAgICB0aGlzLnJlbmRlck1pc3Npb25TdHJpcCgpO1xuICAgIHRoaXMudXBkYXRlSWduaXRlQnV0dG9uKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TWFzcyhtYXNzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNldE1hc3NJbnRlcm5hbChtYXNzLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHNldE1hc3NJbnRlcm5hbChtYXNzOiBudW1iZXIsIHBsYXlUaWNrOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dCA9IGNsYW1wTWFzcyhtYXNzKTtcbiAgICBpZiAocGxheVRpY2sgJiYgTWF0aC5hYnMobmV4dCAtIHRoaXMubGFzdFRpY2tNYXNzKSA+PSAwLjkpIHtcbiAgICAgIHBsYXlTZngoJ3NmeF90aWNrJywgeyB2b2x1bWU6IDAuMzUsIHJhdGU6IDAuOSArIChuZXh0IC8gTUFYX01BU1MpICogMC4zNSB9KTtcbiAgICAgIHRoaXMubGFzdFRpY2tNYXNzID0gbmV4dDtcbiAgICB9XG4gICAgdGhpcy5tYXNzID0gbmV4dDtcbiAgICB0aGlzLm1hc3NTbGlkZXIudmFsdWUgPSBTdHJpbmcobmV4dCk7XG4gICAgdGhpcy5tYXNzVmFsdWVFbC50ZXh0Q29udGVudCA9IGAke25leHQudG9GaXhlZCgxKX0gTVx1MjYwOWA7XG5cbiAgICBjb25zdCBwcm9maWxlID0gZ2V0U3RhclZpc3VhbFByb2ZpbGUobmV4dCk7XG4gICAgdGhpcy50ZW1wUmVhZG91dEVsLnRleHRDb250ZW50ID0gYCR7cHJvZmlsZS50ZW1wTUsudG9Mb2NhbGVTdHJpbmcoKX0gTUtgO1xuXG4gICAgY29uc3QgcmVtID0gZ2V0UmVtbmFudEZvck1hc3MobmV4dCk7XG4gICAgY29uc3QgaXNEaXNjb3ZlcmVkID0gdGhpcy5zYXZlLmRpc2NvdmVyZWQuaW5jbHVkZXMocmVtLmlkKTtcbiAgICBpZiAoaXNEaXNjb3ZlcmVkKSB7XG4gICAgICB0aGlzLnJlZ2ltZVJlYWRvdXRFbC50ZXh0Q29udGVudCA9IHJlbS5zaG9ydE5hbWU7XG4gICAgICB0aGlzLnJlZ2ltZVJlYWRvdXRFbC5zdHlsZS5jb2xvciA9IHJlbS5jb2xvckhleDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZWdpbWVSZWFkb3V0RWwudGV4dENvbnRlbnQgPSAnVW5jaGFydGVkIFJlZ2ltZSc7XG4gICAgICB0aGlzLnJlZ2ltZVJlYWRvdXRFbC5zdHlsZS5jb2xvciA9ICcjOTRhM2I4JztcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUNoYXJ0UG9pbnRlcigpO1xuICAgIHRoaXMudXBkYXRlSWduaXRlQnV0dG9uKCk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTptYXNzLWNoYW5nZScsIG5leHQpO1xuICB9XG5cbiAgcHVibGljIHJlcXVlc3RJZ25pdGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NlbmUuaXNTaW11bGF0aW5nKCkpIHJldHVybjtcbiAgICBpZiAodGhpcy5tb2RlID09PSAnbWlzc2lvbicgJiYgdGhpcy5tYXNzID4gdGhpcy5idWRnZXRSZW1haW5pbmcpIHtcbiAgICAgIHBsYXlTZngoJ3NmeF91aV9jbGljaycsIHsgcmF0ZTogMC42IH0pO1xuICAgICAgdGhpcy5idWRnZXRUZXh0RWwuY2xhc3NMaXN0LnJlbW92ZSgncHVsc2UtZXJyb3InKTtcbiAgICAgIHZvaWQgdGhpcy5idWRnZXRUZXh0RWwub2Zmc2V0V2lkdGg7XG4gICAgICB0aGlzLmJ1ZGdldFRleHRFbC5jbGFzc0xpc3QuYWRkKCdwdWxzZS1lcnJvcicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIERpc21pc3MgdHV0b3JpYWwgaWYgdXNlciBoaXRzIElnbml0ZSBvbiBzdGVwIDNcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPj0gMCkge1xuICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdtaXNzaW9uJykge1xuICAgICAgdGhpcy5idWRnZXRSZW1haW5pbmcgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKCh0aGlzLmJ1ZGdldFJlbWFpbmluZyAtIHRoaXMubWFzcykgKiAxMCkgLyAxMCk7XG4gICAgICBjb25zdCBtID0gTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdO1xuICAgICAgdGhpcy5zY2VuZS5zZXRCdWRnZXRDb250ZXh0KHRoaXMuYnVkZ2V0UmVtYWluaW5nLCBtLmJ1ZGdldCwgJ21pc3Npb24nKTtcbiAgICAgIHRoaXMucmVuZGVyTWlzc2lvblN0cmlwKCk7XG4gICAgfVxuXG4gICAgdGhpcy5idG5JZ25pdGUuZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMuYnRuSWduaXRlLnRleHRDb250ZW50ID0gJ1NJTVVMQVRJTkcuLi4nO1xuICAgIGdhbWVFdmVudHMuZW1pdCgndWk6aWduaXRlJyk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNpbXVsYXRpb25Db21wbGV0ZShzaW1NYXNzOiBudW1iZXIsIHJlbW5hbnRJZDogUmVtbmFudElkKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0UmVtbmFudCA9IHJlbW5hbnRJZDtcbiAgICB0aGlzLnVwZGF0ZUlnbml0ZUJ1dHRvbigpO1xuXG4gICAgY29uc3QgaXNOZXdEaXNjb3ZlcnkgPSAhdGhpcy5zYXZlLmRpc2NvdmVyZWQuaW5jbHVkZXMocmVtbmFudElkKTtcbiAgICBpZiAoaXNOZXdEaXNjb3ZlcnkpIHtcbiAgICAgIHRoaXMuc2F2ZS5kaXNjb3ZlcmVkLnB1c2gocmVtbmFudElkKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcmVtbmFudElkID09PSAncGFpcl9pbnN0YWJpbGl0eScgPyA1MDAgOiAyNTA7XG4gICAgICB0aGlzLnNhdmUuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICB2b2lkIHNhdmVQbGF5ZXJQcm9ncmVzcyh0aGlzLnNhdmUpO1xuICAgICAgdGhpcy5yZW5kZXJEZXN0aW55Q2hhcnQoKTtcbiAgICAgIHRoaXMuc2V0TWFzc0ludGVybmFsKHRoaXMubWFzcywgZmFsc2UpO1xuICAgICAgcGxheVNmeCgnc2Z4X2Rpc2NvdmVyeScsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgbWlzc2lvbiBxdW90YSBwcm9ncmVzc1xuICAgIGxldCBtaXNzaW9uT3V0Y29tZTogJ2NvbXBsZXRlJyB8ICdmYWlsZWQnIHwgbnVsbCA9IG51bGw7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ21pc3Npb24nKSB7XG4gICAgICB0aGlzLm1pc3Npb25Qcm9ncmVzc1tyZW1uYW50SWRdID0gKHRoaXMubWlzc2lvblByb2dyZXNzW3JlbW5hbnRJZF0gfHwgMCkgKyAxO1xuICAgICAgdGhpcy5yZW5kZXJNaXNzaW9uU3RyaXAoKTtcblxuICAgICAgY29uc3QgbSA9IE1JU1NJT05TW3RoaXMubWlzc2lvbkluZGV4XTtcbiAgICAgIGNvbnN0IGFsbE1ldCA9IG0ucXVvdGFzLmV2ZXJ5KChxKSA9PiAodGhpcy5taXNzaW9uUHJvZ3Jlc3NbcS5yZW1uYW50SWRdIHx8IDApID49IHEuY291bnQpO1xuICAgICAgaWYgKGFsbE1ldCkge1xuICAgICAgICBtaXNzaW9uT3V0Y29tZSA9ICdjb21wbGV0ZSc7XG4gICAgICAgIGNvbnN0IGVmZmljaWVuY3lCb251cyA9IE1hdGgucm91bmQodGhpcy5idWRnZXRSZW1haW5pbmcgKiAxNSk7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gNDAwICsgZWZmaWNpZW5jeUJvbnVzO1xuICAgICAgICBpZiAoIXRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5pbmNsdWRlcyhtLmlkKSkge1xuICAgICAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5wdXNoKG0uaWQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc2F2ZS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmUuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICAgICAgdGhpcy5zYXZlLmN1cnJlbnRNaXNzaW9uSW5kZXggPSBNYXRoLm1pbihNSVNTSU9OUy5sZW5ndGggLSAxLCB0aGlzLm1pc3Npb25JbmRleCArIDEpO1xuICAgICAgICB2b2lkIHNhdmVQbGF5ZXJQcm9ncmVzcyh0aGlzLnNhdmUpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmJ1ZGdldFJlbWFpbmluZyA8IE1JTl9NQVNTKSB7XG4gICAgICAgIC8vIENhbm5vdCBhZmZvcmQgZXZlbiB0aGUgc21hbGxlc3QgOCBNXHUyNjA5IHN0YXJcbiAgICAgICAgbWlzc2lvbk91dGNvbWUgPSAnZmFpbGVkJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEFsc28gY2hlY2sgaWYgcmVtYWluaW5nIGJ1ZGdldCBpcyBzdHJpY3RseSBsZXNzIHRoYW4gbWluaW11bSBtYXNzIG5lZWRlZCBmb3IgYW55IHVubWV0IHF1b3RhXG4gICAgICAgIGNvbnN0IG1pbk5lZWRlZCA9IG0ucXVvdGFzLnJlZHVjZSgoc3VtLCBxKSA9PiB7XG4gICAgICAgICAgY29uc3QgbGVmdCA9IE1hdGgubWF4KDAsIHEuY291bnQgLSAodGhpcy5taXNzaW9uUHJvZ3Jlc3NbcS5yZW1uYW50SWRdIHx8IDApKTtcbiAgICAgICAgICByZXR1cm4gc3VtICsgbGVmdCAqIFJFTU5BTlRTW3EucmVtbmFudElkXS5taW5NYXNzO1xuICAgICAgICB9LCAwKTtcbiAgICAgICAgaWYgKHRoaXMuYnVkZ2V0UmVtYWluaW5nIDwgbWluTmVlZGVkKSB7XG4gICAgICAgICAgbWlzc2lvbk91dGNvbWUgPSAnZmFpbGVkJztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChpc05ld0Rpc2NvdmVyeSkge1xuICAgICAgdGhpcy5wZW5kaW5nTWlzc2lvblJlc3VsdCA9IG1pc3Npb25PdXRjb21lO1xuICAgICAgdGhpcy5zaG93RGlzY292ZXJ5TW9kYWwocmVtbmFudElkLCBzaW1NYXNzLCB0cnVlKTtcbiAgICB9IGVsc2UgaWYgKG1pc3Npb25PdXRjb21lKSB7XG4gICAgICB0aGlzLnNob3dNaXNzaW9uTW9kYWwobWlzc2lvbk91dGNvbWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGVzdGlueUNoYXJ0KCk6IHZvaWQge1xuICAgIHRoaXMuY2hhcnRTdHJpcC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIFJFTU5BTlRfT1JERVIpIHtcbiAgICAgIGNvbnN0IHJlbSA9IFJFTU5BTlRTW2lkXTtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5zYXZlLmRpc2NvdmVyZWQuaW5jbHVkZXMoaWQpO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBjaGFydC1ub2RlICR7dW5sb2NrZWQgPyAndW5sb2NrZWQnIDogJ2xvY2tlZCd9YDtcbiAgICAgIGJ0bi5kYXRhc2V0LnJlbW5hbnQgPSBpZDtcbiAgICAgIGJ0bi5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1ub2RlLWNvbG9yJywgcmVtLmNvbG9ySGV4KTtcbiAgICAgIGJ0bi50aXRsZSA9IHVubG9ja2VkID8gYCR7cmVtLm5hbWV9ICgke3JlbS5tYXNzUmFuZ2VMYWJlbH0pIFx1MjAxNCBDbGljayBmb3IgRmllbGQgTm90ZXNgIDogYCR7cmVtLm1hc3NSYW5nZUxhYmVsfSBcdTIwMTQgVW5jaGFydGVkYDtcblxuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNoYXJ0LWljb24td3JhcFwiPlxuICAgICAgICAgIDxpbWcgc3JjPVwiJHtyZW0uaWNvblBhdGh9XCIgYWx0PVwiJHtyZW0ubmFtZX1cIiBjbGFzcz1cImNoYXJ0LWljb25cIiAvPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNoYXJ0LW1ldGFcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNoYXJ0LW5hbWVcIj4ke3VubG9ja2VkID8gcmVtLnNob3J0TmFtZSA6ICc/Pz8nfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNoYXJ0LXJhbmdlXCI+JHtyZW0ubWFzc1JhbmdlTGFiZWx9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgcGxheVNmeCgnc2Z4X3VpX2NsaWNrJyk7XG4gICAgICAgIGlmICh1bmxvY2tlZCkge1xuICAgICAgICAgIHRoaXMuc2hvd0Rpc2NvdmVyeU1vZGFsKGlkLCBudWxsLCBmYWxzZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gSGludDogbnVkZ2Ugc2xpZGVyIHRvIG1pZHBvaW50IG9mIHRoYXQgdGhyZXNob2xkPyBMZXQncyBrZWVwIGRpc2NvdmVyeSByZXdhcmRpbmc6IHNob3cgYSBzdWJ0bGUgaGludCBvciBsZXQgcGxheWVyIHRlc3QhXG4gICAgICAgICAgdGhpcy5zZXRNYXNzSW50ZXJuYWwoTWF0aC5taW4oTUFYX01BU1MsIE1hdGgucm91bmQoKHJlbS5taW5NYXNzICsgTWF0aC5taW4ocmVtLm1heE1hc3MsIHJlbS5taW5NYXNzICsgMTUpKSAqIDAuNSkpLCB0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuY2hhcnRTdHJpcC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZUNoYXJ0UG9pbnRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDaGFydFBvaW50ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlUmVtID0gZ2V0UmVtbmFudEZvck1hc3ModGhpcy5tYXNzKS5pZDtcbiAgICB0aGlzLmNoYXJ0U3RyaXAucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5jaGFydC1ub2RlJykuZm9yRWFjaCgobm9kZSkgPT4ge1xuICAgICAgbm9kZS5jbGFzc0xpc3QudG9nZ2xlKCdjdXJyZW50LXJhbmdlJywgbm9kZS5kYXRhc2V0LnJlbW5hbnQgPT09IGFjdGl2ZVJlbSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1pc3Npb25TdHJpcCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlID09PSAnc2FuZGJveCcpIHtcbiAgICAgIHRoaXMubWlzc2lvblRpdGxlRWwudGV4dENvbnRlbnQgPSAnRlJFRSBMQUIgU0FOREJPWCc7XG4gICAgICB0aGlzLm1pc3Npb25RdW90YXNFbC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJzYW5kYm94LW5vdGVcIj5VbmxpbWl0ZWQgU29sYXIgTWFzcyBcdTIwMjIgQ2hhcnQgYWxsIDUgU3RlbGxhciBGYXRlcyAoJHt0aGlzLnNhdmUuZGlzY292ZXJlZC5sZW5ndGh9LzUgRGlzY292ZXJlZCk8L3NwYW4+YDtcbiAgICAgIHRoaXMuYnVkZ2V0VGV4dEVsLnRleHRDb250ZW50ID0gJ1x1MjIxRSBNXHUyNjA5JztcbiAgICAgIHRoaXMuYnVkZ2V0QmFyRmlsbEVsLnN0eWxlLndpZHRoID0gJzEwMCUnO1xuICAgICAgdGhpcy5idWRnZXRCYXJGaWxsRWwuc3R5bGUuYmFja2dyb3VuZCA9ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICMzOGJkZjgsICM4MThjZjgpJztcbiAgICAgIHRoaXMuYnRuUmV0cnlNaXNzaW9uLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuYnRuUmV0cnlNaXNzaW9uLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IG0gPSBNSVNTSU9OU1t0aGlzLm1pc3Npb25JbmRleF07XG4gICAgdGhpcy5taXNzaW9uVGl0bGVFbC50ZXh0Q29udGVudCA9IG0udGl0bGU7XG5cbiAgICB0aGlzLm1pc3Npb25RdW90YXNFbC5pbm5lckhUTUwgPSBtLnF1b3Rhc1xuICAgICAgLm1hcCgocSkgPT4ge1xuICAgICAgICBjb25zdCByZW0gPSBSRU1OQU5UU1txLnJlbW5hbnRJZF07XG4gICAgICAgIGNvbnN0IGRvbmUgPSBNYXRoLm1pbihxLmNvdW50LCB0aGlzLm1pc3Npb25Qcm9ncmVzc1txLnJlbW5hbnRJZF0gfHwgMCk7XG4gICAgICAgIGNvbnN0IG1ldCA9IGRvbmUgPj0gcS5jb3VudDtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInF1b3RhLXBpbGwgJHttZXQgPyAnbWV0JyA6ICcnfVwiIHN0eWxlPVwiLS1waWxsLWNvbG9yOiR7cmVtLmNvbG9ySGV4fVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJxdW90YS1kb3RcIj48L3NwYW4+XG4gICAgICAgICAgICAke3JlbS5zaG9ydE5hbWV9OiAke2RvbmV9LyR7cS5jb3VudH1cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgcGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAodGhpcy5idWRnZXRSZW1haW5pbmcgLyBtLmJ1ZGdldCkgKiAxMDApKTtcbiAgICB0aGlzLmJ1ZGdldFRleHRFbC50ZXh0Q29udGVudCA9IGAke3RoaXMuYnVkZ2V0UmVtYWluaW5nLnRvRml4ZWQoMSl9IC8gJHttLmJ1ZGdldH0gTVx1MjYwOWA7XG4gICAgdGhpcy5idWRnZXRCYXJGaWxsRWwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgY29uc3QgbG93ID0gdGhpcy5tYXNzID4gdGhpcy5idWRnZXRSZW1haW5pbmc7XG4gICAgdGhpcy5idWRnZXRCYXJGaWxsRWwuc3R5bGUuYmFja2dyb3VuZCA9IGxvd1xuICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZjQzZjVlLCAjZmI3MTg1KSdcbiAgICAgIDogJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgIzM4YmRmOCwgI2ZiYmYyNCknO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVJZ25pdGVCdXR0b24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NlbmUuaXNTaW11bGF0aW5nKCkpIHtcbiAgICAgIHRoaXMuYnRuSWduaXRlLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYnRuSWduaXRlLnRleHRDb250ZW50ID0gJ1NJTVVMQVRJTkcuLi4nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBvdmVyID0gdGhpcy5tb2RlID09PSAnbWlzc2lvbicgJiYgdGhpcy5tYXNzID4gdGhpcy5idWRnZXRSZW1haW5pbmc7XG4gICAgdGhpcy5idG5JZ25pdGUuZGlzYWJsZWQgPSBvdmVyO1xuICAgIHRoaXMuYnRuSWduaXRlLmNsYXNzTGlzdC50b2dnbGUoJ292ZXItYnVkZ2V0Jywgb3Zlcik7XG4gICAgdGhpcy5idG5JZ25pdGUudGV4dENvbnRlbnQgPSBvdmVyID8gJ0VYQ0VFRFMgQlVER0VUJyA6ICdJR05JVEUgU1RBUic7XG4gIH1cblxuICBwcml2YXRlIHNob3dEaXNjb3ZlcnlNb2RhbChyZW1uYW50SWQ6IFJlbW5hbnRJZCwgdGVzdGVkTWFzczogbnVtYmVyIHwgbnVsbCwgaXNOZXc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCByZW0gPSBSRU1OQU5UU1tyZW1uYW50SWRdO1xuICAgIGNvbnN0IGJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rpc2MtYmFkZ2UnKSE7XG4gICAgYmFkZ2UudGV4dENvbnRlbnQgPSBpc05ldyA/ICdORVcgU1RFTExBUiBGQVRFIERJU0NPVkVSRUQhJyA6ICdPQlNFUlZBVE9SWSBGSUVMRCBOT1RFUyc7XG4gICAgYmFkZ2Uuc3R5bGUuY29sb3IgPSByZW0uY29sb3JIZXg7XG5cbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rpc2MtaWNvbicpIGFzIEhUTUxJbWFnZUVsZW1lbnQpLnNyYyA9IHJlbS5pY29uUGF0aDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzYy10aXRsZScpIS50ZXh0Q29udGVudCA9IHJlbS5uYW1lO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNjLXJhbmdlJykhLnRleHRDb250ZW50ID1cbiAgICAgIHRlc3RlZE1hc3MgIT09IG51bGxcbiAgICAgICAgPyBgVHJpZ2dlcmVkIGF0ICR7dGVzdGVkTWFzcy50b0ZpeGVkKDEpfSBNXHUyNjA5IFx1MjAyMiBUaHJlc2hvbGQ6ICR7cmVtLm1hc3NSYW5nZUxhYmVsfWBcbiAgICAgICAgOiBgVGhyZXNob2xkOiAke3JlbS5tYXNzUmFuZ2VMYWJlbH1gO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNjLXRhZ2xpbmUnKSEudGV4dENvbnRlbnQgPSByZW0udGFnbGluZTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzYy10YWdsaW5lJykhLnN0eWxlLmNvbG9yID0gcmVtLmNvbG9ySGV4O1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNjLXN1bW1hcnknKSEudGV4dENvbnRlbnQgPSByZW0uc3VtbWFyeTtcblxuICAgIGNvbnN0IHN0ZXBzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzYy1zdGVwcycpITtcbiAgICBzdGVwc0VsLmlubmVySFRNTCA9IHJlbS5ob3dJdFdvcmtzLm1hcCgocykgPT4gYDxsaT4ke3N9PC9saT5gKS5qb2luKCcnKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNjLXJlYWx3b3JsZCcpIS50ZXh0Q29udGVudCA9IHJlbS5yZWFsV29ybGRMaW5rO1xuXG4gICAgY29uc3QgZ2xvc3NFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNjLWdsb3NzYXJ5JykhO1xuICAgIGdsb3NzRWwuaW5uZXJIVE1MID0gcmVtLmdsb3NzYXJ5XG4gICAgICAubWFwKChnKSA9PiBgPGRpdiBjbGFzcz1cImdsb3NzLWl0ZW1cIj48c3Ryb25nPiR7Zy50ZXJtfTo8L3N0cm9uZz4gJHtnLmRlZmluaXRpb259PC9kaXY+YClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMuZGlzY292ZXJ5TW9kYWwuc3R5bGUuc2V0UHJvcGVydHkoJy0tYWNjZW50LWNvbG9yJywgcmVtLmNvbG9ySGV4KTtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5kaXNjb3ZlcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1pc3Npb25Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd01pc3Npb25Nb2RhbChvdXRjb21lOiAnY29tcGxldGUnIHwgJ2ZhaWxlZCcpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdO1xuICAgIGNvbnN0IHRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW0tdGl0bGUnKSE7XG4gICAgY29uc3QgYm9keUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21tLWJvZHknKSE7XG4gICAgY29uc3Qgc3RhdHNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtbS1zdGF0cycpITtcbiAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1taXNzaW9uLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIGlmIChvdXRjb21lID09PSAnY29tcGxldGUnKSB7XG4gICAgICBwbGF5U2Z4KCdzZnhfbWlzc2lvbl9jb21wbGV0ZScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgdGl0bGVFbC50ZXh0Q29udGVudCA9XG4gICAgICAgIHRoaXMubWlzc2lvbkluZGV4ID09PSBNSVNTSU9OUy5sZW5ndGggLSAxID8gJ0FMTCBNSVNTSU9OUyBNQVNURVJFRCEnIDogJ01JU1NJT04gQ09NUExFVEUhJztcbiAgICAgIHRpdGxlRWwuc3R5bGUuY29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgICBib2R5RWwudGV4dENvbnRlbnQgPSBgWW91IGZ1bGZpbGxlZCBldmVyeSBxdW90YSBmb3IgJHttLnRpdGxlfSB3aXRoICR7dGhpcy5idWRnZXRSZW1haW5pbmcudG9GaXhlZChcbiAgICAgICAgMVxuICAgICAgKX0gTVx1MjYwOSBzdGlsbCBpbiByZXNlcnZlIWA7XG4gICAgICBzdGF0c0VsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4+QnVkZ2V0IFNhdmVkPC9zcGFuPjxzdHJvbmc+JHt0aGlzLmJ1ZGdldFJlbWFpbmluZy50b0ZpeGVkKDEpfSBNXHUyNjA5PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuPkRpc2NvdmVyZWQ8L3NwYW4+PHN0cm9uZz4ke3RoaXMuc2F2ZS5kaXNjb3ZlcmVkLmxlbmd0aH0gLyA1PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuPlNjb3JlPC9zcGFuPjxzdHJvbmc+JHt0aGlzLnNjb3JlfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgYDtcbiAgICAgIG5leHRCdG4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBuZXh0QnRuLnRleHRDb250ZW50ID1cbiAgICAgICAgdGhpcy5taXNzaW9uSW5kZXggKyAxIDwgTUlTU0lPTlMubGVuZ3RoID8gJ05FWFQgTUlTU0lPTicgOiAnRU5URVIgRlJFRSBMQUInO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aXRsZUVsLnRleHRDb250ZW50ID0gJ1NPTEFSIE1BU1MgQlVER0VUIERFUExFVEVEJztcbiAgICAgIHRpdGxlRWwuc3R5bGUuY29sb3IgPSAnI2ZkYTRhZic7XG4gICAgICBib2R5RWwudGV4dENvbnRlbnQgPSBgTm90IGVub3VnaCBTb2xhciBNYXNzIHJlbWFpbnMgdG8gY29tcGxldGUgdGhlIHJlbWFpbmluZyBxdW90YXMuIEhpbnQ6ICR7bS5oaW50fWA7XG4gICAgICBzdGF0c0VsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4+UmVtYWluaW5nPC9zcGFuPjxzdHJvbmc+JHt0aGlzLmJ1ZGdldFJlbWFpbmluZy50b0ZpeGVkKDEpfSBNXHUyNjA5PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuPkJ1ZGdldDwvc3Bhbj48c3Ryb25nPiR7bS5idWRnZXR9IE1cdTI2MDk8L3N0cm9uZz48L2Rpdj5cbiAgICAgIGA7XG4gICAgICBuZXh0QnRuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1pc3Npb25Nb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRpc2NvdmVyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZUFsbE1vZGFscygpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kaXNjb3ZlcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1pc3Npb25Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5yZW5kZXJUdXRvcmlhbFN0ZXAoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdGVwKys7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsU3RlcCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcudHV0LWhpZ2hsaWdodCcpLmZvckVhY2goKGVsKSA9PiBlbC5jbGFzc0xpc3QucmVtb3ZlKCd0dXQtaGlnaGxpZ2h0JykpO1xuICAgIGlmICghdGhpcy5zYXZlLnR1dG9yaWFsU2Vlbikge1xuICAgICAgdGhpcy5zYXZlLnR1dG9yaWFsU2VlbiA9IHRydWU7XG4gICAgICB2b2lkIHNhdmVQbGF5ZXJQcm9ncmVzcyh0aGlzLnNhdmUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHV0b3JpYWxTdGVwKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcF07XG4gICAgaWYgKCFzdGVwKSByZXR1cm47XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLnR1dC1oaWdobGlnaHQnKS5mb3JFYWNoKChlbCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgndHV0LWhpZ2hsaWdodCcpKTtcbiAgICBjb25zdCB0YXJnZXQgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKHN0ZXAudGFyZ2V0U2VsZWN0b3IpO1xuICAgIGlmICh0YXJnZXQpIHRhcmdldC5jbGFzc0xpc3QuYWRkKCd0dXQtaGlnaGxpZ2h0Jyk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtYmFkZ2UnKSEudGV4dENvbnRlbnQgPSBgU1RFUCAke3RoaXMudHV0b3JpYWxTdGVwICsgMX0gT0YgJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXRpdGxlJykhLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LWJvZHknKSEudGV4dENvbnRlbnQgPSBzdGVwLmJvZHk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtbmV4dCcpIS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdHT1QgSVQhJyA6ICdORVhUJztcbiAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IGlzQXVkaW9NdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NPVU5EOiBPRkYnIDogJ1NPVU5EOiBPTic7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCByZW0gPSBnZXRSZW1uYW50Rm9yTWFzcyh0aGlzLm1hc3MpO1xuICAgIGNvbnN0IG0gPSBNSVNTSU9OU1t0aGlzLm1pc3Npb25JbmRleF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAxLFxuICAgICAgbWFzczogdGhpcy5tYXNzLFxuICAgICAgbWlzc2lvbkluZGV4OiB0aGlzLm1pc3Npb25JbmRleCxcbiAgICAgIGJ1ZGdldFJlbWFpbmluZzogdGhpcy5tb2RlID09PSAnbWlzc2lvbicgPyB0aGlzLmJ1ZGdldFJlbWFpbmluZyA6IDk5OSxcbiAgICAgIGJ1ZGdldFRvdGFsOiB0aGlzLm1vZGUgPT09ICdtaXNzaW9uJyA/IG0uYnVkZ2V0IDogOTk5LFxuICAgICAgaXNTaW11bGF0aW5nOiB0aGlzLnNjZW5lLmlzU2ltdWxhdGluZygpLFxuICAgICAgZGlzY292ZXJlZENvdW50OiB0aGlzLnNhdmUuZGlzY292ZXJlZC5sZW5ndGgsXG4gICAgICBsYXN0UmVtbmFudDogdGhpcy5sYXN0UmVtbmFudCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBtYXNzOiB0aGlzLm1hc3MsXG4gICAgICAgIHJlbW5hbnQ6IHJlbS5pZCxcbiAgICAgICAgdGlsdEFuZ2xlOiBNYXRoLnJvdW5kKHRoaXMuc2NlbmUuZ2V0VGlsdEFuZ2xlKCkgKiAxMDAwKSAvIDEwMDAsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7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UyxNQUFNLE9BQU87QUFDMUMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBR0EsU0FBSyxhQUFhO0FBRWxCLFVBQU0sbUJBQW1CLElBQUksaUJBQWlCO0FBQzlDLFVBQU0sWUFBWSxTQUFTLGVBQWUsZ0JBQWdCO0FBRTFELFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFdBQVc7QUFBQSxRQUNULFVBQVUsQ0FBQyxNQUFNO0FBQ2YsWUFBRSxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3BELGNBQUUsZUFBZTtBQUFBLFVBQ25CLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRjtBQUFBLE1BQ0EsT0FBTyxDQUFDLGdCQUFnQjtBQUFBLElBQzFCLENBQUM7QUFFRCxVQUFNLE1BQU0sTUFBTSxjQUFjLE9BQU8sZ0JBQWdCO0FBR3ZELGFBQVMsaUJBQW9DLHVCQUF1QixFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQ3JGLFVBQUksV0FBVztBQUFBLElBQ2pCLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sSUFBSSxZQUFZO0FBQUEsTUFDekI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsMkJBQWlCLFFBQVEsRUFBRTtBQUFBLFFBQzdCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGFBQUssTUFBTSxNQUFNLGtCQUFrQjtBQUFBLE1BQ3JDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sa0JBQWtCO0FBQUEsTUFDdEM7QUFBQSxNQUNBLFFBQVEsTUFBYztBQUNwQixZQUFJLFFBQVEsSUFBSTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsWUFBSSxjQUFjO0FBQUEsTUFDcEI7QUFBQSxNQUNBLFVBQVUsT0FBaUIsV0FBVztBQUNwQyxZQUFJLFVBQVUsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAidW5sb2NrZWQiLCAiUGhhc2VyIl0KfQo=
