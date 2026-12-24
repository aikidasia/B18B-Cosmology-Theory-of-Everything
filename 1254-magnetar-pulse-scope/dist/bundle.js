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
  var ScopeAudio = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    // Continuous ambient nodes (created lazily on unlock)
    continuousReady = false;
    staticGain = null;
    lockOsc = null;
    lockGain = null;
    alarmOsc = null;
    alarmGain = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.55,
        muteStorageKey: "magnetar_pulse_scope_muted"
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/cosmic_pulse_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      this.initContinuousNodes();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    initContinuousNodes() {
      if (this.continuousReady || !this.audio.context || !this.audio.sfxGain) return;
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuffer;
      noiseSrc.loop = true;
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.value = 1800;
      bandpass.Q.value = 1.6;
      this.staticGain = ctx.createGain();
      this.staticGain.gain.value = 0;
      noiseSrc.connect(bandpass);
      bandpass.connect(this.staticGain);
      this.staticGain.connect(dest);
      noiseSrc.start();
      this.lockOsc = ctx.createOscillator();
      this.lockOsc.type = "sine";
      this.lockOsc.frequency.value = 440;
      this.lockGain = ctx.createGain();
      this.lockGain.gain.value = 0;
      this.lockOsc.connect(this.lockGain);
      this.lockGain.connect(dest);
      this.lockOsc.start();
      this.alarmOsc = ctx.createOscillator();
      this.alarmOsc.type = "sawtooth";
      this.alarmOsc.frequency.value = 110;
      const alarmFilter = ctx.createBiquadFilter();
      alarmFilter.type = "lowpass";
      alarmFilter.frequency.value = 420;
      this.alarmGain = ctx.createGain();
      this.alarmGain.gain.value = 0;
      this.alarmOsc.connect(alarmFilter);
      alarmFilter.connect(this.alarmGain);
      this.alarmGain.connect(dest);
      this.alarmOsc.start();
      this.continuousReady = true;
    }
    updateContinuous(active, lockQuality, overloadLevel, time) {
      if (!this.continuousReady || !this.audio.context) return;
      const now = this.audio.context.currentTime;
      if (!active || this.audio.isMuted()) {
        this.staticGain?.gain.setTargetAtTime(0, now, 0.08);
        this.lockGain?.gain.setTargetAtTime(0, now, 0.08);
        this.alarmGain?.gain.setTargetAtTime(0, now, 0.08);
        return;
      }
      const staticVol = (1 - lockQuality * 0.8) * 0.055;
      this.staticGain?.gain.setTargetAtTime(staticVol, now, 0.1);
      const lockVol = lockQuality > 0.65 ? (lockQuality - 0.65) * 0.16 : 0;
      this.lockGain?.gain.setTargetAtTime(lockVol, now, 0.08);
      this.lockOsc?.frequency.setTargetAtTime(320 + lockQuality * 220, now, 0.08);
      if (overloadLevel > 2) {
        const pulse = 0.5 + 0.5 * Math.sin(time * (8 + overloadLevel * 0.12));
        const alarmVol = Math.min(0.16, overloadLevel / 100 * 0.14 * (0.4 + 0.6 * pulse));
        this.alarmGain?.gain.setTargetAtTime(alarmVol, now, 0.04);
        this.alarmOsc?.frequency.setTargetAtTime(95 + overloadLevel / 100 * 90, now, 0.04);
      } else {
        this.alarmGain?.gain.setTargetAtTime(0, now, 0.08);
      }
    }
    playUiClick() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.055);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.065);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.07);
    }
    playLockChime() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const freqs = [587.33, 880];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + idx * 0.06);
        gain.gain.setValueAtTime(1e-3, now + idx * 0.06);
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.06 + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + idx * 0.06 + 0.28);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.3);
      });
    }
    playStarquakeAlarm() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = "sawtooth";
      sub.frequency.setValueAtTime(88, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.45);
      subGain.gain.setValueAtTime(0.28, now);
      subGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.5);
      sub.connect(subGain);
      subGain.connect(dest);
      sub.start(now);
      sub.stop(now + 0.52);
      [0, 0.16].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(660, now + offset);
        osc.frequency.linearRampToValueAtTime(920, now + offset + 0.11);
        gain.gain.setValueAtTime(0.1, now + offset);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + offset + 0.13);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + offset);
        osc.stop(now + offset + 0.14);
      });
    }
    playPowerDump() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.38);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.42);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.44);
      const ping = ctx.createOscillator();
      const pGain = ctx.createGain();
      ping.type = "triangle";
      ping.frequency.setValueAtTime(1046.5, now + 0.08);
      pGain.gain.setValueAtTime(0.12, now + 0.08);
      pGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.34);
      ping.connect(pGain);
      pGain.connect(dest);
      ping.start(now + 0.08);
      ping.stop(now + 0.36);
    }
    playOverloadFail() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.45);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.48);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.5);
    }
    playBreakthrough() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.55);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    }
  };

  // src/education.ts
  var BREAKTHROUGHS = [
    {
      id: "bt_magnetar",
      code: "FRB-01 // SGR-1935",
      title: "The Quadrillion-Gauss Dynamo",
      subtitle: "10\xB9\u2075 Gauss Magnetic Field Confirmed",
      summary: "You decoded your first pulse! A Magnetar is the super-dense leftover core of a massive exploded star\u2014about the width of a city, yet heavier than our Sun. Its magnetic field reaches 10\xB9\u2075 Gauss: a quadrillion times stronger than Earth\u2019s.",
      realWorld: "At 1,000 kilometers away, a Magnetar\u2019s magnetic pull is strong enough to wipe every credit card on Earth and distort the shapes of atoms themselves.",
      signalFreq: 860,
      signalDM: 320,
      driftSpeed: 0,
      driftRange: 0,
      dmDriftRange: 0
    },
    {
      id: "bt_frb",
      code: "FRB-02 // MILLISECOND FLASH",
      title: "Fast Radio Bursts (FRBs)",
      subtitle: "Galactic Radio Lighthouse Decoded",
      summary: "Fast Radio Bursts last only a few thousandths of a second, yet in that brief flash they can radiate as much radio energy as our Sun produces in an entire month! Magnetars are the leading cosmic engines behind these mysterious bursts.",
      realWorld: "Radio telescopes like CHIME in Canada scan the entire northern sky every day, catching hundreds of millisecond FRB sweeps just like the one on your scope.",
      signalFreq: 1080,
      signalDM: 540,
      driftSpeed: 0.42,
      driftRange: 135,
      dmDriftRange: 0
    },
    {
      id: "bt_dispersion",
      code: "FRB-03 // PLASMA SWEEP",
      title: "Intergalactic Plasma & Dispersion",
      subtitle: "Curved Frequency Sweep Measured",
      summary: "Notice how the burst arrives at high frequencies first and curves down to lower frequencies? Empty space is not truly empty\u2014it holds thin, invisible plasma (free electrons). Lower radio frequencies bump into more electrons and arrive slightly later.",
      realWorld: "By measuring that exact curve\u2014called the Dispersion Measure (DM)\u2014astronomers can weigh the invisible gas floating between galaxies millions of light-years away!",
      signalFreq: 680,
      signalDM: 720,
      driftSpeed: 0.55,
      driftRange: 170,
      dmDriftRange: 45
    },
    {
      id: "bt_starquake",
      code: "FRB-04 // CRUST FRACTURE",
      title: "Millimeter Starquakes & Gamma Flares",
      subtitle: "Twisted Flux Loop Snap Recorded",
      summary: "A Magnetar\u2019s outer crust is made of ultra-dense iron crystals locked to its twisted magnetic field lines. When magnetic tension cracks the crust by just ONE millimeter, the snapping flux loops unleash a blinding gamma-ray flare!",
      realWorld: "In December 2004, a giant starquake on Magnetar SGR 1806-20\u201450,000 light-years away\u2014briefly ionized Earth\u2019s upper atmosphere in a tenth of a second.",
      signalFreq: 1180,
      signalDM: 260,
      driftSpeed: 0.68,
      driftRange: 195,
      dmDriftRange: 65
    },
    {
      id: "bt_atoms",
      code: "FRB-05 // ATOMIC WARP ZONE",
      title: "Needle-Shaped Electron Clouds",
      subtitle: "Safe Standoff Boundary Mapped",
      summary: "Inside a Magnetar\u2019s extreme magnetic field, electrons can no longer orbit atoms in neat round shells. The magnetic force squeezes atomic electron clouds into thin, needle-like rods up to 200 times longer than they are wide!",
      realWorld: "Because normal chemical bonds break apart in needle-shaped atoms, deep-space probes must carefully balance Standoff Distance\u2014close enough for clear radio data, far enough to keep circuits intact.",
      signalFreq: 560,
      signalDM: 810,
      driftSpeed: 0.78,
      driftRange: 215,
      dmDriftRange: 85
    },
    {
      id: "bt_observatory",
      code: "FRB-06 // DEEP SPACE ARRAY",
      title: "Real-World Radio Astrophysics",
      subtitle: "Full Magnetar Dossier Complete",
      summary: "You have mastered the core workflow of a high-energy radio astrophysicist: tracking drifting frequencies, de-dispersing millisecond FRB sweeps, balancing orbital safety, and shielding sensitive receivers from gamma-ray surges.",
      realWorld: "Real observatories use automated de-dispersion pipelines and surge-protected cryogenic receivers to turn cosmic static into breakthroughs about how our universe works.",
      signalFreq: 960,
      signalDM: 610,
      driftSpeed: 0.88,
      driftRange: 230,
      dmDriftRange: 100
    }
  ];
  var GLOSSARY_TERMS = [
    {
      term: "Magnetar",
      shortTag: "NEUTRON STAR",
      definition: "A rare, ultra-dense collapsed star with the strongest magnetic field known in the universe\u2014up to 10\xB9\u2075 Gauss.",
      analogy: "Imagine squeezing the entire Sun into a ball the size of a city, then turning it into a cosmic super-magnet."
    },
    {
      term: "Gauss (10\xB9\u2075 G)",
      shortTag: "MAGNETIC UNIT",
      definition: "A unit used to measure magnetic field strength. Earth\u2019s field is about 0.5 Gauss; a fridge magnet is ~100 Gauss; a Magnetar reaches 1,000,000,000,000,000 Gauss.",
      analogy: "A Magnetar\u2019s field is a quadrillion times stronger than the magnetic field that guides a hiking compass on Earth."
    },
    {
      term: "Fast Radio Burst (FRB)",
      shortTag: "RADIO PULSE",
      definition: "An intensely bright flash of radio waves lasting only a few milliseconds, often triggered by Magnetar activity.",
      analogy: "Like a cosmic camera flash in radio light\u2014over in the blink of an eye, yet visible across billions of light-years."
    },
    {
      term: "Dispersion Measure (DM)",
      shortTag: "PLASMA DELAY",
      definition: "A measurement of how much free-electron plasma a radio burst traveled through, shown by how sharply the pulse curves on a waterfall scope.",
      analogy: "Like runners sprinting through shallow water: high-frequency waves run fast, while low-frequency waves splash behind."
    },
    {
      term: "Twisted Flux Loop",
      shortTag: "MAGNETOSPHERE",
      definition: "A giant glowing arch of magnetic field lines anchored to the Magnetar\u2019s crust that gets twisted like a rubber band as the star shifts.",
      analogy: "Twist a rubber band tighter and tighter\u2014eventually it snaps and releases all that stored energy at once!"
    },
    {
      term: "Starquake",
      shortTag: "CRUST FRACTURE",
      definition: "A sudden crack in a Magnetar\u2019s rigid iron crust\u2014even a millimeter slip can release a blinding burst of gamma rays and radio waves.",
      analogy: "Like an earthquake on Earth, except the ground is solid neutron-star iron and the shockwave shakes space itself."
    },
    {
      term: "Standoff Distance",
      shortTag: "ORBITAL SAFETY",
      definition: "How far an observation probe orbits from the Magnetar to balance strong, clear radio signals against dangerous magnetic stress.",
      analogy: "Like standing near a campfire: closer is brighter, but too close will overheat your gear!"
    },
    {
      term: "Electron-Cloud Warping",
      shortTag: "QUANTUM EFFECT",
      definition: "In a 10\xB9\u2075 Gauss field, magnetic forces overpower electric attraction inside atoms, stretching round electron clouds into thin needles.",
      analogy: "Like stretching a round soap bubble into a long thin pencil\u2014ordinary molecules cannot hold together."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      kicker: "MISSION BRIEFING // STEP 1 OF 3",
      title: "Meet the Magnetar (10\xB9\u2075 Gauss)",
      body: "On the left is a rotating Magnetar\u2014the strongest magnet in the universe. Its twisted violet-and-cyan magnetic flux loops store unimaginable energy, and tiny millimeter crust fractures unleash blinding flares.",
      callout: "<strong>Your Goal:</strong> As a high-energy radio astrophysicist, decode incoming Fast Radio Bursts (FRBs) to unlock all 6 Data Breakthroughs in your Research Log.",
      highlightTarget: "magnetar"
    },
    {
      kicker: "MISSION BRIEFING // STEP 2 OF 3",
      title: "Tune the Oscilloscope Sliders",
      body: "On the right is your FRB Waterfall Scope. Incoming radio bursts appear as glowing violet curves. Drag the <strong>Frequency Lock</strong> and <strong>Dispersion (DM)</strong> sliders until your cyan curve overlaps the violet pulse!",
      callout: "<strong>Tip:</strong> When both sliders match, the scope locks on in bright cyan and fills your <strong>Decode Progress</strong> bar automatically.",
      highlightTarget: "sliders"
    },
    {
      kicker: "MISSION BRIEFING // STEP 3 OF 3",
      title: "Survive Starquake Overloads",
      body: "When a Magnetar crust starquake hits, a magenta gamma-ray flare will flood your receiver and spike the overload meter. Hit the glowing <strong>AUX POWER DUMP</strong> button (or press <strong>SPACE</strong>) quickly to vent the surge!",
      callout: "<strong>Ready to observe?</strong> New scientific concepts will pop up with plain-language explanations as you discover them\u2014and gameplay pauses while you read.",
      highlightTarget: "dump"
    }
  ];
  var CONCEPT_EXPLANATIONS = {
    first_drift: {
      id: "first_drift",
      kicker: "NEW PHENOMENON // SIGNAL DRIFT",
      title: "Why Is the Frequency Wandering?",
      body: "Your target FRB is now drifting! As the Magnetar spins and plasma clouds swirl through its twisted magnetosphere, the radio frequency shifts gently up and down.",
      callout: "<strong>Action:</strong> Actively track the moving violet curve by nudging your <strong>Frequency Lock</strong> (and later <strong>DM</strong>) slider to keep the cyan lock steady!",
      theme: "cyan"
    },
    first_standoff: {
      id: "first_standoff",
      kicker: "ORBITAL CONTROL // STANDOFF DISTANCE",
      title: "Balancing Signal Clarity vs. 10\xB9\u2075 Gauss",
      body: "You can adjust the <strong>Standoff Orbit</strong> slider to move your deep-space probe closer to or farther from the Magnetar.",
      callout: "<strong>Trade-Off:</strong> Moving <strong>closer</strong> boosts signal clarity for faster decoding, but enters the <strong>WARP RISK</strong> zone where extreme Gauss fields accelerate starquake overloads! Stay in <strong>OPTIMAL</strong> for a balanced boost.",
      theme: "violet"
    },
    first_starquake: {
      id: "first_starquake",
      kicker: "GAMMA-RAY ALERT // STARQUAKE FLARE",
      title: "Millimeter Crust Starquake Detected!",
      body: "A tiny 1-millimeter crack just snapped across the Magnetar\u2019s iron crust, whipping a twisted magnetic flux loop and blasting a gamma-ray flare at your telescope!",
      callout: "<strong>Action:</strong> Tap <strong>AUX POWER DUMP</strong> (or press <strong>SPACE</strong>) right away to safely discharge the excess energy before your scope shield trips.",
      theme: "magenta"
    },
    first_log: {
      id: "first_log",
      kicker: "DATA BREAKTHROUGH UNLOCKED",
      title: "Your Research Log Is Growing!",
      body: "Congratulations on decoding your first Fast Radio Burst! Every breakthrough saves a plain-language astrophysics report to your <strong>Research Log</strong>.",
      callout: "<strong>Real-World Science:</strong> Click <strong>Research Log</strong> in the top bar anytime to review breakthroughs and look up terms like <em>Gauss</em>, <em>Dispersion Measure</em>, and <em>Flux Loops</em>.",
      theme: "cyan"
    }
  };

  // src/renderer.ts
  var ScopeRenderer = class {
    canvas;
    ctx;
    bgImg = null;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    // Dynamic safe insets measured from DOM HUD
    topInset = 68;
    bottomInset = 185;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      const img = new Image();
      img.onload = () => {
        this.bgImg = img;
        this.bgReady = true;
      };
      img.src = "assets/bg_deep_space.png";
    }
    resize(topInset, bottomInset) {
      this.topInset = topInset;
      this.bottomInset = bottomInset;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(300, window.innerHeight);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    render(state) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#060714";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady && this.bgImg) {
        const imgAspect = this.bgImg.width / this.bgImg.height;
        const viewAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (viewAspect > imgAspect) {
          dh = w / imgAspect;
          dy = (h - dh) * 0.5;
        } else {
          dw = h * imgAspect;
          dx = (w - dw) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.58;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.restore();
      }
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      vig.addColorStop(0, "rgba(6, 7, 20, 0.08)");
      vig.addColorStop(1, "rgba(6, 7, 20, 0.72)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      const padX = Math.max(12, Math.min(24, w * 0.02));
      const usableTop = state.screen === "title" ? 24 : this.topInset + 8;
      const usableBottom = state.screen === "title" ? h - 24 : Math.max(usableTop + 140, h - this.bottomInset - 8);
      const usableH = Math.max(140, usableBottom - usableTop);
      const usableW = Math.max(240, w - padX * 2);
      const isPortrait = h > w * 1.05;
      let magRect;
      let scopeRect;
      if (isPortrait) {
        const magH = Math.floor(usableH * 0.44);
        const gap = 10;
        magRect = { x: padX, y: usableTop, w: usableW, h: magH };
        scopeRect = { x: padX, y: usableTop + magH + gap, w: usableW, h: Math.max(110, usableH - magH - gap) };
      } else {
        const gap = 14;
        const magW = Math.floor(usableW * 0.44);
        magRect = { x: padX, y: usableTop, w: magW, h: usableH };
        scopeRect = { x: padX + magW + gap, y: usableTop, w: usableW - magW - gap, h: usableH };
      }
      this.drawMagnetarPanel(magRect, state);
      this.drawOscilloscopePanel(scopeRect, state);
      if (state.starquakeActive || state.flareFlash > 0.01) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 12);
        const dangerAlpha = state.flareFlash * 0.36 + (state.starquakeActive ? state.overloadLevel / 100 * 0.32 * (0.55 + 0.45 * pulse) : 0);
        ctx.save();
        const edgeGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        edgeGrad.addColorStop(0, `rgba(255, 42, 133, ${dangerAlpha * 0.25})`);
        edgeGrad.addColorStop(1, `rgba(255, 42, 133, ${dangerAlpha})`);
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      if (state.breakthroughFlash > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(0, 240, 255, ${state.breakthroughFlash * 0.22})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
    drawMagnetarPanel(rect, state) {
      const ctx = this.ctx;
      ctx.save();
      this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
      ctx.fillStyle = "rgba(8, 10, 26, 0.52)";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = state.starquakeActive ? "rgba(255, 42, 133, 0.7)" : "rgba(157, 78, 221, 0.35)";
      ctx.stroke();
      ctx.clip();
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.52;
      const minDim = Math.min(rect.w, rect.h);
      const coreR = Math.max(18, Math.min(44, minDim * 0.145));
      const maxOrbitR = Math.max(coreR + 34, minDim * 0.43);
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#C77DFF";
      ctx.fillText("MAGNETAR // 10\xB9\u2075 GAUSS FLUX FIELD", rect.x + 12, rect.y + 20);
      const warpR = coreR + (maxOrbitR - coreR) * 0.28;
      const optR = coreR + (maxOrbitR - coreR) * 0.62;
      const warpGrad = ctx.createRadialGradient(cx, cy, coreR, cx, cy, warpR * 1.15);
      warpGrad.addColorStop(0, "rgba(255, 42, 133, 0.24)");
      warpGrad.addColorStop(0.7, "rgba(157, 78, 221, 0.12)");
      warpGrad.addColorStop(1, "rgba(157, 78, 221, 0)");
      ctx.fillStyle = warpGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, warpR * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255, 42, 133, 0.35)";
      ctx.beginPath();
      ctx.arc(cx, cy, warpR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
      ctx.beginPath();
      ctx.arc(cx, cy, optR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const loopCount = 10;
      const tilt = Math.sin(state.magnetarAngle * 0.6) * 0.32;
      const twistAmount = state.fluxTwist;
      for (let i = 0; i < loopCount; i++) {
        const phi = i / loopCount * Math.PI * 2 + state.magnetarAngle * 0.45;
        const depth = Math.sin(phi);
        const reach = coreR * (2.2 + i % 2 * 0.85) * (0.85 + 0.18 * Math.cos(phi));
        const loopColor = state.starquakeActive ? i % 2 === 0 ? "#FF2A85" : "#FFB703" : i % 2 === 0 ? "#00F0FF" : "#C77DFF";
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.beginPath();
        const steps = 28;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const theta = u * Math.PI;
          const rField = coreR * 0.82 + reach * Math.pow(Math.sin(theta), 1.65);
          const twistOffset = Math.sin(theta * 2) * twistAmount * 0.85;
          const projX = Math.cos(phi + twistOffset) * rField * Math.sin(theta);
          const projY = -Math.cos(theta) * (coreR * 0.9 + reach * 0.42);
          if (s === 0) ctx.moveTo(projX, projY);
          else ctx.lineTo(projX, projY);
        }
        ctx.strokeStyle = loopColor;
        ctx.globalAlpha = 0.24 + (depth + 1) * 0.28;
        ctx.lineWidth = 1.2 + (depth + 1) * 0.85;
        ctx.shadowColor = loopColor;
        ctx.shadowBlur = 10;
        ctx.stroke();
        const beadU = (state.time * (0.45 + i % 3 * 0.14) + i * 0.21) % 1;
        const bTheta = beadU * Math.PI;
        const br = coreR * 0.82 + reach * Math.pow(Math.sin(bTheta), 1.65);
        const bTwist = Math.sin(bTheta * 2) * twistAmount * 0.85;
        const bx = Math.cos(phi + bTwist) * br * Math.sin(bTheta);
        const by = -Math.cos(bTheta) * (coreR * 0.9 + reach * 0.42);
        ctx.fillStyle = "#FFFFFF";
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (state.dumpWave > 0.01) {
        const waveR = coreR + (1 - state.dumpWave) * maxOrbitR * 1.4;
        ctx.save();
        ctx.strokeStyle = `rgba(0, 240, 255, ${state.dumpWave * 0.9})`;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = "#00F0FF";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const starGrad = ctx.createRadialGradient(cx - coreR * 0.25, cy - coreR * 0.25, coreR * 0.1, cx, cy, coreR * 1.45);
      starGrad.addColorStop(0, "#FFFFFF");
      starGrad.addColorStop(0.32, state.starquakeActive ? "#FF7EB6" : "#80F8FF");
      starGrad.addColorStop(0.68, state.starquakeActive ? "#FF2A85" : "#7B2CBF");
      starGrad.addColorStop(1, "rgba(157, 78, 221, 0)");
      ctx.fillStyle = starGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.45, 0, Math.PI * 2);
      ctx.fill();
      const coreSphere = ctx.createRadialGradient(cx - coreR * 0.2, cy - coreR * 0.2, 2, cx, cy, coreR);
      coreSphere.addColorStop(0, "#FFFFFF");
      coreSphere.addColorStop(0.55, state.starquakeActive ? "#FF2A85" : "#00F0FF");
      coreSphere.addColorStop(1, "#3C096C");
      ctx.fillStyle = coreSphere;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();
      for (const sp of state.sparks) {
        const t = sp.life / sp.maxLife;
        const dist = coreR * (0.95 + t * 0.85);
        const sx = cx + Math.cos(sp.angle) * dist;
        const sy = cy + Math.sin(sp.angle) * dist;
        ctx.save();
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = 1 - t;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(sx, sy, sp.size * (1 - t * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const normStandoff = (state.standoffKm - 500) / 4500;
      const probeOrbitR = coreR + 14 + normStandoff * (maxOrbitR - coreR - 14);
      const probeAngle = state.time * 0.42 - 0.6;
      const px = cx + Math.cos(probeAngle) * probeOrbitR;
      const py = cy + Math.sin(probeAngle) * probeOrbitR;
      const zoneColor = state.standoffZone === "WARP RISK" ? "#FF2A85" : state.standoffZone === "OPTIMAL" ? "#00F0FF" : "#C77DFF";
      ctx.strokeStyle = zoneColor;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(cx, cy, probeOrbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(probeAngle + Math.PI * 0.5);
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = zoneColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(5, 4);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = zoneColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 1);
      ctx.lineTo(10, 1);
      ctx.stroke();
      ctx.restore();
      const gaussExp = state.localGauss.toExponential(1).replace("+", "");
      ctx.font = '400 11px "Space Mono", monospace';
      ctx.fillStyle = zoneColor;
      ctx.fillText(
        `PROBE: ${state.standoffKm} km | ${gaussExp} G (${state.standoffZone})`,
        rect.x + 12,
        rect.y + rect.h - 10
      );
      ctx.restore();
    }
    drawOscilloscopePanel(rect, state) {
      const ctx = this.ctx;
      ctx.save();
      this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
      ctx.fillStyle = "rgba(7, 9, 24, 0.78)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = state.starquakeActive ? "#FF2A85" : state.isLocked ? "#00F0FF" : "rgba(0, 240, 255, 0.35)";
      ctx.stroke();
      ctx.clip();
      const headerH = 28;
      const footerWaveH = Math.max(38, Math.min(54, rect.h * 0.22));
      const plotLeft = rect.x + 48;
      const plotRight = rect.x + rect.w - 14;
      const plotTop = rect.y + headerH + 6;
      const plotBottom = rect.y + rect.h - footerWaveH - 12;
      const plotW = Math.max(80, plotRight - plotLeft);
      const plotH = Math.max(60, plotBottom - plotTop);
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#00F0FF";
      ctx.fillText("FRB DISPERSION WATERFALL SCOPE", rect.x + 12, rect.y + 20);
      if (state.starquakeActive || state.overloadLevel > 1) {
        const barW = Math.min(150, rect.w * 0.36);
        const barX = rect.x + rect.w - barW - 12;
        const barY = rect.y + 9;
        ctx.fillStyle = "rgba(255, 42, 133, 0.22)";
        ctx.fillRect(barX, barY, barW, 12);
        ctx.fillStyle = "#FF2A85";
        ctx.fillRect(barX, barY, barW * (state.overloadLevel / 100), 12);
        ctx.strokeStyle = "#FF2A85";
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, 12);
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(`SURGE ${Math.round(state.overloadLevel)}%`, barX + 6, barY + 10);
      } else {
        ctx.font = '400 11px "Space Mono", monospace';
        ctx.fillStyle = state.isLocked ? "#00F0FF" : "#9AB4D0";
        const lockText = `LOCK ${Math.round(state.lockQuality * 100)}%`;
        const tw = ctx.measureText(lockText).width;
        ctx.fillText(lockText, rect.x + rect.w - tw - 12, rect.y + 20);
      }
      ctx.strokeStyle = "rgba(0, 240, 255, 0.12)";
      ctx.lineWidth = 1;
      const freqTicks = [1400, 1150, 900, 650, 400];
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = "#7E99B8";
      freqTicks.forEach((f, idx) => {
        const y = plotTop + idx / (freqTicks.length - 1) * plotH;
        ctx.beginPath();
        ctx.moveTo(plotLeft, y);
        ctx.lineTo(plotRight, y);
        ctx.stroke();
        ctx.fillText(`${f}`, rect.x + 10, y + 3);
      });
      for (let c = 0; c <= 6; c++) {
        const x = plotLeft + c / 6 * plotW;
        ctx.beginPath();
        ctx.moveTo(x, plotTop);
        ctx.lineTo(x, plotBottom);
        ctx.stroke();
      }
      const freqToY = (f) => {
        const norm = (1400 - f) / 1e3;
        return plotTop + Math.max(0, Math.min(1, norm)) * plotH;
      };
      const dispersionX = (f, centerFreq, dm) => {
        const anchorNorm = 0.16 + (centerFreq - 400) / 1e3 * 0.34;
        const delayFactor = Math.pow(400 / Math.max(380, f), 1.65) - Math.pow(400 / 1400, 1.65);
        const dmNorm = dm / 900 * 0.46;
        const xNorm = Math.min(0.96, Math.max(0.04, anchorNorm + delayFactor * dmNorm));
        return plotLeft + xNorm * plotW;
      };
      const staticAmt = Math.max(10, Math.round((1.45 - state.signalClarity) * 40));
      ctx.fillStyle = "rgba(199, 125, 255, 0.16)";
      for (let i = 0; i < staticAmt; i++) {
        const rx = plotLeft + (Math.sin(i * 12.9898 + state.time * 18) * 43758.5453 % 1 + 1) % 1 * plotW;
        const ry = plotTop + (Math.sin(i * 78.233 + state.time * 23) * 24634.6345 % 1 + 1) % 1 * plotH;
        ctx.fillRect(rx, ry, 2, 2);
      }
      const trailCount = Math.min(14, state.waterfall.length);
      for (let i = 0; i < trailCount; i++) {
        const slice = state.waterfall[state.waterfall.length - 1 - i * 4];
        if (!slice) continue;
        const ageAlpha = (1 - i / trailCount) * 0.16;
        ctx.beginPath();
        for (let f = 1400; f >= 400; f -= 50) {
          const x = dispersionX(f, slice.targetFreq, slice.targetDM) + i * 1.4;
          const y = freqToY(f);
          if (f === 1400) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = slice.flare ? `rgba(255, 42, 133, ${ageAlpha * 1.6})` : `rgba(157, 78, 221, ${ageAlpha})`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.save();
      ctx.beginPath();
      for (let f = 1400; f >= 400; f -= 20) {
        const x = dispersionX(f, state.targetFreq, state.targetDM);
        const y = freqToY(f);
        if (f === 1400) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = state.starquakeActive ? "#FF2A85" : "#C77DFF";
      ctx.lineWidth = 4.2;
      ctx.shadowColor = state.starquakeActive ? "#FF2A85" : "#9D4EDD";
      ctx.shadowBlur = 16;
      ctx.stroke();
      const targetPeakX = dispersionX(state.targetFreq, state.targetFreq, state.targetDM);
      const targetPeakY = freqToY(state.targetFreq);
      const beaconR = 6 + 2.5 * Math.sin(state.time * 7);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(targetPeakX, targetPeakY, beaconR * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = state.starquakeActive ? "#FF2A85" : "#C77DFF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(targetPeakX, targetPeakY, beaconR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      for (let f = 1400; f >= 400; f -= 20) {
        const x = dispersionX(f, state.playerFreq, state.playerDM);
        const y = freqToY(f);
        if (f === 1400) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.setLineDash(state.isLocked ? [] : [7, 5]);
      ctx.strokeStyle = "#00F0FF";
      ctx.lineWidth = state.isLocked ? 3.5 : 2.6;
      ctx.shadowColor = "#00F0FF";
      ctx.shadowBlur = state.isLocked ? 20 : 10;
      ctx.stroke();
      ctx.setLineDash([]);
      const playerPeakX = dispersionX(state.playerFreq, state.playerFreq, state.playerDM);
      const playerPeakY = freqToY(state.playerFreq);
      ctx.strokeStyle = "#00F0FF";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(playerPeakX, playerPeakY, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(playerPeakX - 15, playerPeakY);
      ctx.lineTo(playerPeakX + 15, playerPeakY);
      ctx.moveTo(playerPeakX, playerPeakY - 15);
      ctx.lineTo(playerPeakX, playerPeakY + 15);
      ctx.stroke();
      ctx.restore();
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#C77DFF";
      ctx.fillText("\u25CF INCOMING FRB", plotLeft + 6, plotBottom - 6);
      ctx.fillStyle = "#00F0FF";
      ctx.fillText("\u25CE YOUR TUNER", plotLeft + 108, plotBottom - 6);
      const waveTop = plotBottom + 8;
      const waveMidY = waveTop + footerWaveH * 0.5;
      ctx.fillStyle = "rgba(0, 240, 255, 0.05)";
      ctx.fillRect(plotLeft, waveTop, plotW, footerWaveH);
      ctx.strokeStyle = "rgba(0, 240, 255, 0.2)";
      ctx.lineWidth = 1;
      ctx.strokeRect(plotLeft, waveTop, plotW, footerWaveH);
      ctx.save();
      ctx.beginPath();
      const samples = 80;
      const ampBase = footerWaveH * 0.36;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = plotLeft + u * plotW;
        const env = Math.exp(-Math.pow((u - 0.5) * 4.5, 2));
        const cleanSignal = Math.sin(u * 28 - state.time * 14) * ampBase * env * (0.35 + 0.65 * state.lockQuality);
        const jitter = Math.sin(u * 91 + state.time * 35) * ampBase * 0.45 * (1 - state.lockQuality * 0.82);
        const flareSpike = state.starquakeActive ? Math.sin(u * 130 + state.time * 60) * ampBase * 0.45 : 0;
        const y = waveMidY + cleanSignal + jitter + flareSpike;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = state.starquakeActive ? "#FF2A85" : state.isLocked ? "#00F0FF" : "#9D4EDD";
      ctx.lineWidth = 2;
      ctx.shadowColor = state.isLocked ? "#00F0FF" : "#9D4EDD";
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.restore();
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = "#7E99B8";
      ctx.fillText("PULSE", rect.x + 8, waveMidY + 3);
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var WATERFALL_MAX_SLICES = 72;
  var WATERFALL_SAMPLE_INTERVAL = 0.085;
  var MagnetarSimulation = class extends eventemitter3_default {
    state;
    waterfallAccum = 0;
    wasLocked = false;
    standoffTouched = false;
    constructor(saved) {
      super();
      this.state = this.createInitialState(saved);
      this.seedWaterfall();
    }
    createInitialState(saved) {
      const first = BREAKTHROUGHS[0];
      return {
        screen: "title",
        paused: false,
        time: 0,
        score: 0,
        highScore: Number.isFinite(saved?.highScore) ? saved.highScore : 0,
        lives: 3,
        maxLives: 3,
        signalsDecoded: 0,
        currentStageIndex: 0,
        playerFreq: 680,
        playerDM: 500,
        standoffKm: 2200,
        targetFreq: first.signalFreq,
        targetDM: first.signalDM,
        baseTargetFreq: first.signalFreq,
        baseTargetDM: first.signalDM,
        driftPhase: 0,
        driftActive: false,
        freqMatch: 0,
        dmMatch: 0,
        lockQuality: 0,
        isLocked: false,
        decodeProgress: 0,
        signalClarity: 1,
        localGauss: 1e13,
        standoffZone: "OPTIMAL",
        starquakeActive: false,
        starquakeTimer: 0,
        nextStarquakeIn: 14,
        overloadLevel: 0,
        flareFlash: 0,
        dumpWave: 0,
        breakthroughFlash: 0,
        magnetarAngle: 0,
        fluxTwist: 0.35,
        waterfall: [],
        sparks: [],
        unlockedBreakthroughIds: Array.isArray(saved?.unlockedBreakthroughIds) ? [...saved.unlockedBreakthroughIds] : [],
        seenConcepts: Array.isArray(saved?.seenConcepts) ? [...saved.seenConcepts] : [],
        hasUnreadLog: false,
        tutorialActive: false,
        tutorialStep: 0,
        activeConcept: null,
        victoryShown: false
      };
    }
    seedWaterfall() {
      this.state.waterfall = [];
      for (let i = 0; i < WATERFALL_MAX_SLICES; i++) {
        this.state.waterfall.push({
          time: -((WATERFALL_MAX_SLICES - i) * WATERFALL_SAMPLE_INTERVAL),
          targetFreq: this.state.targetFreq,
          targetDM: this.state.targetDM,
          intensity: 0.45 + 0.35 * Math.sin(i * 0.35),
          flare: false
        });
      }
    }
    startNewRun(showTutorial) {
      const s = this.state;
      s.screen = "playing";
      s.paused = false;
      s.score = 0;
      s.lives = s.maxLives;
      s.signalsDecoded = 0;
      s.currentStageIndex = 0;
      s.decodeProgress = 0;
      s.starquakeActive = false;
      s.overloadLevel = 0;
      s.flareFlash = 0;
      s.dumpWave = 0;
      s.breakthroughFlash = 0;
      s.nextStarquakeIn = 15;
      s.standoffKm = 2200;
      s.victoryShown = false;
      this.wasLocked = false;
      this.loadStage(0, false);
      s.playerFreq = Math.max(460, Math.min(1340, s.targetFreq - 180));
      s.playerDM = Math.max(150, Math.min(850, s.targetDM + 160));
      if (showTutorial) {
        s.tutorialActive = true;
        s.tutorialStep = 0;
      } else {
        s.tutorialActive = false;
      }
      this.updateStandoffMetrics();
      this.updateLockMetrics();
    }
    loadStage(index, triggerConcepts = true) {
      const s = this.state;
      s.currentStageIndex = index;
      const bt = BREAKTHROUGHS[index % BREAKTHROUGHS.length];
      const loopTier = Math.floor(index / BREAKTHROUGHS.length);
      s.baseTargetFreq = bt.signalFreq;
      s.baseTargetDM = bt.signalDM;
      s.targetFreq = bt.signalFreq;
      s.targetDM = bt.signalDM;
      s.driftPhase = 0;
      s.driftActive = bt.driftRange > 0 || loopTier > 0;
      s.decodeProgress = 0;
      if (triggerConcepts) {
        if (s.driftActive && !s.seenConcepts.includes("first_drift")) {
          this.triggerConcept("first_drift");
        } else if (index >= 2 && !s.seenConcepts.includes("first_standoff")) {
          this.triggerConcept("first_standoff");
        }
      }
    }
    getCurrentBreakthrough() {
      return BREAKTHROUGHS[this.state.currentStageIndex % BREAKTHROUGHS.length];
    }
    setPlayerFreq(freq) {
      this.state.playerFreq = Math.max(400, Math.min(1400, freq));
      this.updateLockMetrics();
    }
    setPlayerDM(dm) {
      this.state.playerDM = Math.max(100, Math.min(900, dm));
      this.updateLockMetrics();
    }
    setStandoffKm(km) {
      const nextKm = Math.max(500, Math.min(5e3, km));
      const changed = Math.abs(nextKm - this.state.standoffKm) >= 1;
      this.state.standoffKm = nextKm;
      this.updateStandoffMetrics();
      if (changed && !this.standoffTouched && this.state.screen === "playing" && !this.state.tutorialActive) {
        this.standoffTouched = true;
        if (!this.state.seenConcepts.includes("first_standoff")) {
          this.triggerConcept("first_standoff");
        }
      }
    }
    triggerConcept(id) {
      const s = this.state;
      if (s.seenConcepts.includes(id)) return;
      s.seenConcepts.push(id);
      s.activeConcept = id;
      s.paused = true;
      this.emit("conceptTrigger", id);
    }
    dismissConcept() {
      const s = this.state;
      s.activeConcept = null;
      if (!s.tutorialActive && s.screen === "playing") {
        s.paused = false;
      }
    }
    triggerStarquake() {
      const s = this.state;
      if (s.starquakeActive || s.screen !== "playing") return;
      s.starquakeActive = true;
      s.starquakeTimer = 0;
      s.overloadLevel = Math.max(s.overloadLevel, 14);
      s.flareFlash = 1;
      s.fluxTwist = 1;
      for (let i = 0; i < 18; i++) {
        s.sparks.push({
          angle: Math.random() * Math.PI * 2,
          life: 0,
          maxLife: 0.6 + Math.random() * 0.7,
          size: 2.5 + Math.random() * 4.5,
          color: i % 2 === 0 ? "#FF2A85" : "#00F0FF"
        });
      }
      this.emit("starquakeStart");
      this.emit("banner", "STARQUAKE FLARE! HIT AUX POWER DUMP!", true);
      if (!s.seenConcepts.includes("first_starquake")) {
        this.triggerConcept("first_starquake");
      }
    }
    triggerPowerDump() {
      const s = this.state;
      if (s.screen !== "playing") return false;
      const vented = s.overloadLevel;
      s.dumpWave = 1;
      if (s.starquakeActive || vented > 5) {
        s.starquakeActive = false;
        s.overloadLevel = 0;
        s.flareFlash = 0;
        s.nextStarquakeIn = Math.max(11, 20 - s.signalsDecoded * 1.1);
        const bonus = Math.round(120 + vented * 2.5);
        s.score += bonus;
        if (s.score > s.highScore) s.highScore = s.score;
        this.emit("powerDump", vented);
        this.emit("banner", `AUX POWER DUMPED! +${bonus} STABILITY`, false);
        return true;
      }
      this.emit("powerDump", 0);
      this.emit("banner", "CAPACITORS VENTED \u2014 SCOPE NOMINAL", false);
      return false;
    }
    updateStandoffMetrics() {
      const s = this.state;
      const ratio = 500 / s.standoffKm;
      s.localGauss = 4e14 * Math.pow(ratio, 2.3);
      const norm = (s.standoffKm - 500) / 4500;
      s.signalClarity = 1.42 - norm * 0.85;
      if (s.standoffKm < 1350) {
        s.standoffZone = "WARP RISK";
      } else if (s.standoffKm <= 3100) {
        s.standoffZone = "OPTIMAL";
      } else {
        s.standoffZone = "SAFE";
      }
    }
    updateLockMetrics() {
      const s = this.state;
      const freqErr = Math.abs(s.playerFreq - s.targetFreq);
      const dmErr = Math.abs(s.playerDM - s.targetDM);
      s.freqMatch = Math.max(0, 1 - freqErr / 145);
      s.dmMatch = Math.max(0, 1 - dmErr / 135);
      s.lockQuality = Math.pow(s.freqMatch * s.dmMatch, 0.72);
      s.isLocked = s.lockQuality >= 0.72;
    }
    step(rawDt) {
      const dt = Math.min(Math.max(rawDt, 0), 0.1);
      const s = this.state;
      s.time += dt;
      s.magnetarAngle += dt * (s.starquakeActive ? 2.4 : 0.75);
      s.flareFlash = Math.max(0, s.flareFlash - dt * 1.4);
      s.dumpWave = Math.max(0, s.dumpWave - dt * 1.7);
      s.breakthroughFlash = Math.max(0, s.breakthroughFlash - dt * 1.2);
      s.fluxTwist += ((s.starquakeActive ? 1 : 0.35 + 0.18 * Math.sin(s.time * 0.9)) - s.fluxTwist) * Math.min(1, dt * 3);
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        s.sparks[i].life += dt;
        if (s.sparks[i].life >= s.sparks[i].maxLife) {
          s.sparks.splice(i, 1);
        }
      }
      if (Math.random() < dt * (s.starquakeActive ? 9 : 1.3)) {
        s.sparks.push({
          angle: Math.random() * Math.PI * 2,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          size: 1.8 + Math.random() * 2.8,
          color: s.starquakeActive ? "#FF2A85" : "#C77DFF"
        });
      }
      this.waterfallAccum += dt;
      if (this.waterfallAccum >= WATERFALL_SAMPLE_INTERVAL) {
        this.waterfallAccum -= WATERFALL_SAMPLE_INTERVAL;
        s.waterfall.push({
          time: s.time,
          targetFreq: s.targetFreq,
          targetDM: s.targetDM,
          intensity: s.starquakeActive ? 1 : 0.65 + 0.3 * Math.sin(s.time * 4.2),
          flare: s.starquakeActive
        });
        if (s.waterfall.length > WATERFALL_MAX_SLICES) {
          s.waterfall.shift();
        }
      }
      if (s.screen !== "playing" || s.paused) {
        return;
      }
      const bt = this.getCurrentBreakthrough();
      const loopTier = Math.floor(s.currentStageIndex / BREAKTHROUGHS.length);
      const driftSpeed = bt.driftSpeed + loopTier * 0.12;
      const driftRange = bt.driftRange + (loopTier > 0 ? 50 : 0);
      const dmDriftRange = bt.dmDriftRange + (loopTier > 0 ? 30 : 0);
      if (driftRange > 0) {
        s.driftPhase += dt * driftSpeed;
        const freqWave = Math.sin(s.driftPhase) * 0.72 + Math.sin(s.driftPhase * 1.9 + 0.8) * 0.28;
        s.targetFreq = Math.max(460, Math.min(1340, s.baseTargetFreq + freqWave * driftRange));
      }
      if (dmDriftRange > 0) {
        const dmWave = Math.cos(s.driftPhase * 0.75 + 0.4);
        s.targetDM = Math.max(150, Math.min(850, s.baseTargetDM + dmWave * dmDriftRange));
      }
      this.updateStandoffMetrics();
      this.updateLockMetrics();
      if (s.isLocked && !this.wasLocked) {
        this.emit("lockAcquired");
      }
      this.wasLocked = s.isLocked;
      if (s.isLocked) {
        const fillRate = (12.5 + s.lockQuality * 5.5) * s.signalClarity;
        s.decodeProgress = Math.min(100, s.decodeProgress + fillRate * dt);
        s.score += Math.round(fillRate * dt * 2.5);
        if (s.score > s.highScore) s.highScore = s.score;
      } else {
        s.decodeProgress = Math.max(0, s.decodeProgress - 2.2 * dt);
      }
      if (s.decodeProgress >= 100) {
        this.completeCurrentBreakthrough();
        return;
      }
      const riskMultiplier = s.standoffZone === "WARP RISK" ? 1.55 : s.standoffZone === "SAFE" ? 0.72 : 1;
      if (!s.tutorialActive) {
        if (!s.starquakeActive) {
          s.nextStarquakeIn -= dt * riskMultiplier;
          if (s.nextStarquakeIn <= 0) {
            this.triggerStarquake();
          }
        } else {
          s.starquakeTimer += dt;
          const overloadRate = 13.5 * riskMultiplier;
          s.overloadLevel = Math.min(100, s.overloadLevel + overloadRate * dt);
          if (s.overloadLevel >= 100) {
            this.handleOverloadTrip();
          }
        }
      }
    }
    completeCurrentBreakthrough() {
      const s = this.state;
      const bt = this.getCurrentBreakthrough();
      const isNew = !s.unlockedBreakthroughIds.includes(bt.id);
      if (isNew) {
        s.unlockedBreakthroughIds.push(bt.id);
        s.hasUnreadLog = true;
      }
      s.signalsDecoded += 1;
      s.score += 500;
      if (s.score > s.highScore) s.highScore = s.score;
      s.breakthroughFlash = 1;
      s.decodeProgress = 0;
      this.emit("breakthroughUnlocked", bt, isNew);
      this.emit("banner", `BREAKTHROUGH: ${bt.title.toUpperCase()}`, false);
      const nextIdx = s.currentStageIndex + 1;
      this.loadStage(nextIdx, true);
      if (!s.seenConcepts.includes("first_log")) {
        this.triggerConcept("first_log");
      } else if (s.unlockedBreakthroughIds.length >= BREAKTHROUGHS.length && !s.victoryShown) {
        s.victoryShown = true;
        s.paused = true;
        this.emit("victory");
      }
    }
    handleOverloadTrip() {
      const s = this.state;
      s.starquakeActive = false;
      s.overloadLevel = 0;
      s.flareFlash = 1;
      s.lives = Math.max(0, s.lives - 1);
      s.decodeProgress = Math.max(0, s.decodeProgress - 28);
      s.nextStarquakeIn = 15;
      this.emit("overloadTrip", s.lives);
      this.emit("banner", "SCOPE OVERLOADED! SHIELD INTEGRITY LOST", true);
      if (s.lives <= 0) {
        s.screen = "gameover";
        s.paused = true;
        this.emit("gameover");
      }
    }
  };

  // src/ui.ts
  var ScopeUI = class {
    cb;
    isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    logOpen = false;
    activeLogTab = "breakthroughs";
    bannerTimeout = null;
    endMode = "gameover";
    // Cached DOM elements
    topHud = document.getElementById("top-hud");
    controlDeck = document.getElementById("control-deck");
    titleOverlay = document.getElementById("title-overlay");
    titleSavedMeta = document.getElementById("title-saved-meta");
    btnStart = document.getElementById("btn-start");
    hudBreakthroughs = document.getElementById("hud-breakthroughs");
    hudScore = document.getElementById("hud-score");
    hudIntegrity = document.getElementById("hud-integrity");
    btnLog = document.getElementById("btn-log");
    logBadge = document.getElementById("log-badge");
    btnTutorial = document.getElementById("btn-tutorial");
    btnMute = document.getElementById("btn-mute");
    muteLabel = document.getElementById("mute-label");
    statusBanner = document.getElementById("status-banner");
    decodeSignalName = document.getElementById("decode-signal-name");
    lockStatusPill = document.getElementById("lock-status-pill");
    decodeFill = document.getElementById("decode-fill");
    btnPowerDump = document.getElementById("btn-power-dump");
    dumpKeyHint = document.getElementById("dump-key-hint");
    cardFreq = document.getElementById("card-freq");
    cardDM = document.getElementById("card-dm");
    cardStandoff = document.getElementById("card-standoff");
    sliderFreq = document.getElementById("slider-freq");
    sliderDM = document.getElementById("slider-dm");
    sliderStandoff = document.getElementById("slider-standoff");
    valFreq = document.getElementById("val-freq");
    valDM = document.getElementById("val-dm");
    valStandoff = document.getElementById("val-standoff");
    hintGauss = document.getElementById("hint-gauss");
    hintZone = document.getElementById("hint-zone");
    // Tutorial modal
    tutorialModal = document.getElementById("tutorial-modal");
    tutKicker = document.getElementById("tut-kicker");
    tutDots = document.getElementById("tut-dots");
    tutTitle = document.getElementById("tut-title");
    tutBody = document.getElementById("tut-body");
    tutCallout = document.getElementById("tut-callout");
    btnTutSkip = document.getElementById("btn-tut-skip");
    btnTutNext = document.getElementById("btn-tut-next");
    // Concept popup modal
    conceptModal = document.getElementById("concept-modal");
    conceptCard = document.getElementById("concept-card");
    conceptKicker = document.getElementById("concept-kicker");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptCallout = document.getElementById("concept-callout");
    btnConceptOk = document.getElementById("btn-concept-ok");
    // Research log modal
    logModal = document.getElementById("log-modal");
    btnLogClose = document.getElementById("btn-log-close");
    tabBreakthroughs = document.getElementById("tab-breakthroughs");
    tabGlossary = document.getElementById("tab-glossary");
    logContent = document.getElementById("log-content");
    // End modal
    endModal = document.getElementById("end-modal");
    endCard = document.getElementById("end-card");
    endKicker = document.getElementById("end-kicker");
    endTitle = document.getElementById("end-title");
    endBody = document.getElementById("end-body");
    endStats = document.getElementById("end-stats");
    btnEndLog = document.getElementById("btn-end-log");
    btnEndRestart = document.getElementById("btn-end-restart");
    constructor(callbacks) {
      this.cb = callbacks;
      this.dumpKeyHint.textContent = this.isTouch ? "TAP" : "SPACE";
      this.bindEvents();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onStart();
      });
      this.sliderFreq.addEventListener("input", () => {
        this.cb.onFreqChange(Number(this.sliderFreq.value));
      });
      this.sliderDM.addEventListener("input", () => {
        this.cb.onDMChange(Number(this.sliderDM.value));
      });
      this.sliderStandoff.addEventListener("input", () => {
        this.cb.onStandoffChange(Number(this.sliderStandoff.value));
      });
      this.btnPowerDump.addEventListener("click", () => {
        this.cb.onPowerDump();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.updateMuteLabel(muted);
      });
      this.btnTutorial.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onTutorialReplay();
      });
      this.btnTutNext.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onTutorialNext();
      });
      this.btnTutSkip.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onTutorialSkip();
      });
      this.btnConceptOk.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onConceptDismiss();
      });
      this.btnLog.addEventListener("click", () => {
        this.cb.onUiClick();
        this.openLog("breakthroughs");
      });
      this.btnLogClose.addEventListener("click", () => {
        this.cb.onUiClick();
        this.closeLog();
      });
      this.tabBreakthroughs.addEventListener("click", () => {
        this.cb.onUiClick();
        this.activeLogTab = "breakthroughs";
        this.tabBreakthroughs.classList.add("active");
        this.tabGlossary.classList.remove("active");
        if (this.lastState) this.renderLogContent(this.lastState);
      });
      this.tabGlossary.addEventListener("click", () => {
        this.cb.onUiClick();
        this.activeLogTab = "glossary";
        this.tabGlossary.classList.add("active");
        this.tabBreakthroughs.classList.remove("active");
        if (this.lastState) this.renderLogContent(this.lastState);
      });
      this.btnEndLog.addEventListener("click", () => {
        this.cb.onUiClick();
        this.endModal.classList.remove("open");
        this.openLog("breakthroughs");
      });
      this.btnEndRestart.addEventListener("click", () => {
        this.cb.onUiClick();
        this.endModal.classList.remove("open");
        if (this.endMode === "victory") {
          this.cb.onContinueEndless();
        } else {
          this.cb.onRestart();
        }
      });
    }
    lastState = null;
    updateMuteLabel(muted) {
      this.muteLabel.textContent = muted ? "Muted" : "SFX On";
    }
    getLayoutInsets() {
      const topRect = this.topHud.getBoundingClientRect();
      const deckRect = this.controlDeck.getBoundingClientRect();
      const top = Math.max(52, Math.ceil(topRect.bottom));
      const bottom = Math.max(130, Math.ceil(window.innerHeight - deckRect.top));
      return { top, bottom };
    }
    showBanner(text, danger = false) {
      if (this.lastState?.tutorialActive && !danger) return;
      this.statusBanner.textContent = text;
      this.statusBanner.classList.toggle("danger", danger);
      this.statusBanner.classList.add("visible");
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
      }
      this.bannerTimeout = window.setTimeout(() => {
        this.statusBanner.classList.remove("visible");
      }, danger ? 4500 : 3e3);
    }
    showConceptPopup(id) {
      const data = CONCEPT_EXPLANATIONS[id];
      this.conceptKicker.textContent = data.kicker;
      this.conceptTitle.textContent = data.title;
      this.conceptBody.innerHTML = data.body;
      this.conceptCallout.innerHTML = data.callout;
      this.conceptCard.classList.remove("violet-border", "magenta-border");
      if (data.theme === "violet") this.conceptCard.classList.add("violet-border");
      if (data.theme === "magenta") this.conceptCard.classList.add("magenta-border");
      this.conceptModal.classList.add("open");
    }
    hideConceptPopup() {
      this.conceptModal.classList.remove("open");
    }
    openLog(tab = "breakthroughs") {
      this.logOpen = true;
      this.activeLogTab = tab;
      this.tabBreakthroughs.classList.toggle("active", tab === "breakthroughs");
      this.tabGlossary.classList.toggle("active", tab === "glossary");
      this.logModal.classList.add("open");
      this.cb.onLogToggle(true);
      if (this.lastState) this.renderLogContent(this.lastState);
    }
    closeLog() {
      if (!this.logOpen) return;
      this.logOpen = false;
      this.logModal.classList.remove("open");
      this.cb.onLogToggle(false);
    }
    isLogOpen() {
      return this.logOpen;
    }
    showEndModal(mode, state) {
      this.endMode = mode;
      this.endCard.classList.remove("magenta-border", "violet-border");
      if (mode === "victory") {
        this.endCard.classList.add("violet-border");
        this.endKicker.textContent = "MISSION ACCOMPLISHED // CHIEF ASTROPHYSICIST";
        this.endTitle.textContent = "All 6 Magnetar Breakthroughs Decoded!";
        this.endBody.textContent = "Outstanding work! You mapped 10\xB9\u2075 Gauss magnetic fields, measured intergalactic plasma with FRB dispersion sweeps, and weathered millimeter starquakes. You can keep monitoring deep-space FRBs or review your archive anytime.";
        this.btnEndRestart.textContent = "Continue Monitoring";
      } else {
        this.endCard.classList.add("magenta-border");
        this.endKicker.textContent = "RECEIVER SHIELD DEPLETED";
        this.endTitle.textContent = "Oscilloscope Overloaded";
        this.endBody.textContent = "Gamma-ray starquake flares overwhelmed your receiver shield. Your unlocked Research Log entries are safely saved\u2014recalibrate and jump back in!";
        this.btnEndRestart.textContent = "Restart Observation";
      }
      this.endStats.innerHTML = `<strong>Score:</strong> ${state.score} &nbsp;|&nbsp; <strong>Best:</strong> ${state.highScore} &nbsp;|&nbsp; <strong>Breakthroughs:</strong> ${state.unlockedBreakthroughIds.length} / ${BREAKTHROUGHS.length}`;
      this.endModal.classList.add("open");
    }
    renderLogContent(state) {
      this.logContent.innerHTML = "";
      if (this.activeLogTab === "breakthroughs") {
        for (const bt of BREAKTHROUGHS) {
          const unlocked = state.unlockedBreakthroughIds.includes(bt.id);
          const item = document.createElement("div");
          item.className = `log-item${unlocked ? "" : " locked"}`;
          item.innerHTML = unlocked ? `
            <div class="log-item-head">
              <span class="log-item-title">${bt.title}</span>
              <span class="log-item-tag">${bt.code}</span>
            </div>
            <p class="log-item-body">${bt.summary}</p>
            <p class="log-item-body" style="margin-top:6px; color:#9EEFFF;"><strong>Real-World Science:</strong> ${bt.realWorld}</p>
          ` : `
            <div class="log-item-head">
              <span class="log-item-title">Locked Signal Data</span>
              <span class="log-item-tag">${bt.code}</span>
            </div>
            <p class="log-item-body">Decode incoming Fast Radio Bursts on the oscilloscope to unlock this astrophysics breakthrough.</p>
          `;
          this.logContent.appendChild(item);
        }
      } else {
        for (const g of GLOSSARY_TERMS) {
          const item = document.createElement("div");
          item.className = "log-item";
          item.innerHTML = `
          <div class="log-item-head">
            <span class="log-item-title">${g.term}</span>
            <span class="log-item-tag">${g.shortTag}</span>
          </div>
          <p class="log-item-body">${g.definition}</p>
          <p class="log-item-body" style="margin-top:6px; color:#D8B4FE;"><strong>Think of it like:</strong> ${g.analogy}</p>
        `;
          this.logContent.appendChild(item);
        }
      }
    }
    sync(state) {
      this.lastState = state;
      const isTitle = state.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.topHud.classList.toggle("hidden-hud", isTitle);
      this.controlDeck.classList.toggle("hidden-hud", isTitle);
      if (isTitle) {
        if (state.unlockedBreakthroughIds.length > 0) {
          this.titleSavedMeta.textContent = `Saved Archive: ${state.unlockedBreakthroughIds.length}/${BREAKTHROUGHS.length} Breakthroughs \u2022 Best Score: ${state.highScore}`;
        } else {
          this.titleSavedMeta.textContent = "Interactive K-12 Astrophysics Simulation";
        }
        return;
      }
      this.hudBreakthroughs.textContent = `${state.unlockedBreakthroughIds.length} / ${BREAKTHROUGHS.length}`;
      this.hudScore.textContent = String(state.score);
      this.logBadge.classList.toggle("visible", state.hasUnreadLog);
      const pips = this.hudIntegrity.children;
      for (let i = 0; i < pips.length; i++) {
        pips[i].classList.toggle("lost", i >= state.lives);
      }
      const bt = BREAKTHROUGHS[state.currentStageIndex % BREAKTHROUGHS.length];
      this.decodeSignalName.textContent = `${bt.code} \u2022 ${Math.round(state.decodeProgress)}%`;
      this.decodeFill.style.width = `${state.decodeProgress.toFixed(1)}%`;
      this.lockStatusPill.classList.toggle("locked", state.isLocked);
      this.lockStatusPill.textContent = state.isLocked ? `LOCKED (${Math.round(state.lockQuality * 100)}%)` : state.driftActive ? "TRACKING DRIFT" : "ALIGN CURVES";
      this.btnPowerDump.classList.toggle("urgent", state.starquakeActive);
      if (document.activeElement !== this.sliderFreq) {
        this.sliderFreq.value = String(Math.round(state.playerFreq));
      }
      if (document.activeElement !== this.sliderDM) {
        this.sliderDM.value = String(Math.round(state.playerDM));
      }
      if (document.activeElement !== this.sliderStandoff) {
        this.sliderStandoff.value = String(Math.round(state.standoffKm));
      }
      this.valFreq.textContent = `${Math.round(state.playerFreq)} MHz`;
      this.valDM.textContent = `${Math.round(state.playerDM)} pc/cm\xB3`;
      this.valStandoff.textContent = `${Math.round(state.standoffKm)} km`;
      this.cardFreq.classList.toggle("matched", state.freqMatch >= 0.78);
      this.cardDM.classList.toggle("matched", state.dmMatch >= 0.78);
      const gaussStr = state.localGauss.toExponential(1).replace("+", "");
      this.hintGauss.textContent = `Field: ${gaussStr} G`;
      this.hintZone.textContent = state.standoffZone;
      this.valStandoff.classList.remove("warn", "danger");
      if (state.standoffZone === "WARP RISK") this.valStandoff.classList.add("danger");
      else if (state.standoffZone === "SAFE") this.valStandoff.classList.add("warn");
      if (state.tutorialActive) {
        const step = TUTORIAL_STEPS[state.tutorialStep] ?? TUTORIAL_STEPS[0];
        this.tutKicker.textContent = step.kicker;
        this.tutTitle.textContent = step.title;
        this.tutBody.innerHTML = step.body;
        this.tutCallout.innerHTML = step.callout;
        this.btnTutNext.textContent = state.tutorialStep >= TUTORIAL_STEPS.length - 1 ? "Start Decoding!" : "Next Step";
        this.tutDots.innerHTML = TUTORIAL_STEPS.map(
          (_, idx) => `<span class="step-dot${idx === state.tutorialStep ? " active" : ""}"></span>`
        ).join("");
        this.cardFreq.classList.toggle("highlight-ring", step.highlightTarget === "sliders");
        this.cardDM.classList.toggle("highlight-ring", step.highlightTarget === "sliders");
        this.tutorialModal.classList.add("open");
      } else {
        this.tutorialModal.classList.remove("open");
        this.cardFreq.classList.remove("highlight-ring");
        this.cardDM.classList.remove("highlight-ring");
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "magnetar_pulse_scope_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    unlockedBreakthroughIds: [],
    seenConcepts: [],
    tutorialCompleted: false
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600))
      ]);
    }
    const rawSaved = await loadState(SAVE_KEY, DEFAULT_SAVE);
    const saved = {
      ...DEFAULT_SAVE,
      ...rawSaved && typeof rawSaved === "object" ? rawSaved : {},
      highScore: Number.isFinite(rawSaved?.highScore) ? rawSaved.highScore : 0,
      unlockedBreakthroughIds: Array.isArray(rawSaved?.unlockedBreakthroughIds) ? rawSaved.unlockedBreakthroughIds : [],
      seenConcepts: Array.isArray(rawSaved?.seenConcepts) ? rawSaved.seenConcepts : [],
      tutorialCompleted: Boolean(rawSaved?.tutorialCompleted)
    };
    const canvas = document.getElementById("game-canvas");
    const renderer = new ScopeRenderer(canvas);
    const audio = new ScopeAudio();
    const sim = new MagnetarSimulation(saved);
    void audio.preload();
    let tutorialCompleted = saved.tutorialCompleted;
    const buildSavePayload = () => ({
      schemaVersion: 1,
      highScore: sim.state.highScore,
      unlockedBreakthroughIds: [...sim.state.unlockedBreakthroughIds],
      seenConcepts: [...sim.state.seenConcepts],
      tutorialCompleted
    });
    const persistProgress = () => {
      void saveState(SAVE_KEY, buildSavePayload());
    };
    const ui = new ScopeUI({
      onStart: () => {
        audio.unlockAndStartBgm();
        sim.startNewRun(!tutorialCompleted);
        ui.sync(sim.state);
        handleResize();
      },
      onFreqChange: (val) => {
        audio.unlockAndStartBgm();
        sim.setPlayerFreq(val);
      },
      onDMChange: (val) => {
        audio.unlockAndStartBgm();
        sim.setPlayerDM(val);
      },
      onStandoffChange: (val) => {
        audio.unlockAndStartBgm();
        sim.setStandoffKm(val);
      },
      onPowerDump: () => {
        audio.unlockAndStartBgm();
        sim.triggerPowerDump();
      },
      onToggleMute: () => audio.toggleMute(),
      onTutorialNext: () => {
        if (sim.state.tutorialStep < TUTORIAL_STEPS.length - 1) {
          sim.state.tutorialStep += 1;
        } else {
          sim.state.tutorialActive = false;
          tutorialCompleted = true;
          if (!sim.state.activeConcept && !ui.isLogOpen()) {
            sim.state.paused = false;
          }
          persistProgress();
        }
        ui.sync(sim.state);
      },
      onTutorialSkip: () => {
        sim.state.tutorialActive = false;
        tutorialCompleted = true;
        if (!sim.state.activeConcept && !ui.isLogOpen()) {
          sim.state.paused = false;
        }
        persistProgress();
        ui.sync(sim.state);
      },
      onTutorialReplay: () => {
        if (sim.state.screen !== "playing") return;
        sim.state.tutorialActive = true;
        sim.state.tutorialStep = 0;
        ui.sync(sim.state);
      },
      onConceptDismiss: () => {
        ui.hideConceptPopup();
        sim.dismissConcept();
        persistProgress();
      },
      onLogToggle: (open) => {
        if (open) {
          sim.state.hasUnreadLog = false;
          if (sim.state.screen === "playing") sim.state.paused = true;
        } else if (sim.state.screen === "playing" && !sim.state.tutorialActive && !sim.state.activeConcept) {
          sim.state.paused = false;
        }
        ui.sync(sim.state);
      },
      onRestart: () => {
        audio.unlockAndStartBgm();
        sim.startNewRun(false);
        ui.sync(sim.state);
        handleResize();
      },
      onContinueEndless: () => {
        sim.state.paused = false;
        ui.showBanner("ENDLESS DEEP-SPACE MONITORING ACTIVE", false);
        ui.sync(sim.state);
      },
      onUiClick: () => {
        audio.unlockAndStartBgm();
        audio.playUiClick();
      }
    });
    ui.updateMuteLabel(audio.isMuted());
    sim.on("lockAcquired", () => {
      audio.playLockChime();
    });
    sim.on("starquakeStart", () => {
      audio.playStarquakeAlarm();
      navigator.vibrate?.([35, 30, 50]);
    });
    sim.on("powerDump", () => {
      audio.playPowerDump();
      navigator.vibrate?.(20);
    });
    sim.on("overloadTrip", () => {
      audio.playOverloadFail();
      navigator.vibrate?.([60, 40, 80]);
    });
    sim.on("breakthroughUnlocked", () => {
      audio.playBreakthrough();
      navigator.vibrate?.([20, 20, 40]);
      persistProgress();
    });
    sim.on("conceptTrigger", (id) => {
      ui.showConceptPopup(id);
      persistProgress();
    });
    sim.on("banner", (text, danger) => {
      ui.showBanner(text, Boolean(danger));
    });
    sim.on("victory", () => {
      persistProgress();
      ui.showEndModal("victory", sim.state);
    });
    sim.on("gameover", () => {
      persistProgress();
      ui.showEndModal("gameover", sim.state);
    });
    registerAutoSave(() => ({ [SAVE_KEY]: buildSavePayload() }), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
    const handleResize = () => {
      const insets = ui.getLayoutInsets();
      renderer.resize(insets.top, insets.bottom);
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    const keysDown = /* @__PURE__ */ new Set();
    window.addEventListener("keydown", (e) => {
      keysDown.add(e.code);
      if (e.code === "Space") {
        if (sim.state.screen === "playing" && !sim.state.paused) {
          e.preventDefault();
          audio.unlockAndStartBgm();
          sim.triggerPowerDump();
        }
      } else if (e.code === "KeyM") {
        const muted = audio.toggleMute();
        ui.updateMuteLabel(muted);
      } else if (e.code === "KeyL" && sim.state.screen === "playing") {
        if (ui.isLogOpen()) ui.closeLog();
        else ui.openLog("breakthroughs");
      } else if (e.code === "Escape" && ui.isLogOpen()) {
        ui.closeLog();
      }
    });
    window.addEventListener("keyup", (e) => {
      keysDown.delete(e.code);
    });
    let prevGamepadDump = false;
    const pollContinuousInputs = (dt) => {
      if (sim.state.screen !== "playing" || sim.state.paused) return;
      let dFreq = 0;
      let dDM = 0;
      let dStand = 0;
      if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) dFreq += 1;
      if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) dFreq -= 1;
      if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) dDM += 1;
      if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) dDM -= 1;
      if (keysDown.has("KeyE")) dStand += 1;
      if (keysDown.has("KeyQ")) dStand -= 1;
      const pads = navigator.getGamepads?.();
      if (pads) {
        for (const gp of pads) {
          if (!gp) continue;
          if (Math.abs(gp.axes[0] ?? 0) > 0.18) dFreq += gp.axes[0];
          if (Math.abs(gp.axes[1] ?? 0) > 0.18) dDM -= gp.axes[1];
          if (Math.abs(gp.axes[2] ?? 0) > 0.25) dStand += gp.axes[2];
          const dumpPressed = Boolean(gp.buttons[0]?.pressed || gp.buttons[2]?.pressed);
          if (dumpPressed && !prevGamepadDump) {
            audio.unlockAndStartBgm();
            sim.triggerPowerDump();
          }
          prevGamepadDump = dumpPressed;
        }
      }
      if (dFreq !== 0) sim.setPlayerFreq(sim.state.playerFreq + dFreq * 360 * dt);
      if (dDM !== 0) sim.setPlayerDM(sim.state.playerDM + dDM * 320 * dt);
      if (dStand !== 0) sim.setStandoffKm(sim.state.standoffKm + dStand * 1400 * dt);
    };
    const syncWindowHandle = () => {
      const s = sim.state;
      window.game = {
        state: {
          screen: s.screen,
          score: s.score,
          lives: s.lives,
          player: {
            freq: Math.round(s.playerFreq),
            dm: Math.round(s.playerDM),
            standoffKm: Math.round(s.standoffKm),
            lockQuality: Number(s.lockQuality.toFixed(3)),
            decodeProgress: Number(s.decodeProgress.toFixed(1))
          },
          overloadLevel: Number(s.overloadLevel.toFixed(1)),
          starquakeActive: s.starquakeActive,
          breakthroughsUnlocked: s.unlockedBreakthroughIds.length,
          paused: s.paused
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            sim.step(stepDt);
          }
          ui.sync(sim.state);
          renderer.render(sim.state);
          syncWindowHandle();
        },
        pause() {
          sim.state.paused = true;
          ui.sync(sim.state);
        },
        resume() {
          sim.state.paused = false;
          ui.sync(sim.state);
        },
        triggerStarquake() {
          sim.triggerStarquake();
          ui.sync(sim.state);
        },
        powerDump() {
          sim.triggerPowerDump();
          ui.sync(sim.state);
        },
        setControls(freq, dm, standoffKm) {
          sim.setPlayerFreq(freq);
          sim.setPlayerDM(dm);
          if (typeof standoffKm === "number") sim.setStandoffKm(standoffKm);
          ui.sync(sim.state);
        }
      };
    };
    syncWindowHandle();
    ui.sync(sim.state);
    renderer.render(sim.state);
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(1e-3, (now - lastTime) / 1e3));
      lastTime = now;
      pollContinuousInputs(dt);
      sim.step(dt);
      audio.updateContinuous(
        sim.state.screen === "playing" && !sim.state.paused,
        sim.state.lockQuality,
        sim.state.overloadLevel,
        sim.state.time
      );
      ui.sync(sim.state);
      renderer.render(sim.state);
      syncWindowHandle();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2VkdWNhdGlvbi50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgU2NvcGVBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgLy8gQ29udGludW91cyBhbWJpZW50IG5vZGVzIChjcmVhdGVkIGxhemlseSBvbiB1bmxvY2spXG4gIHByaXZhdGUgY29udGludW91c1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhdGljR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsb2NrT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxvY2tHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFsYXJtT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFsYXJtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdtYWduZXRhcl9wdWxzZV9zY29wZV9tdXRlZCcsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vY29zbWljX3B1bHNlX2JnbS5tcDMnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuaW5pdENvbnRpbnVvdXNOb2RlcygpO1xuICAgIGlmICh0aGlzLmJnbUxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdENvbnRpbnVvdXNOb2RlcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jb250aW51b3VzUmVhZHkgfHwgIXRoaXMuYXVkaW8uY29udGV4dCB8fCAhdGhpcy5hdWRpby5zZnhHYWluKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG5cbiAgICAvLyAxLiBTdWJ0bGUgZmlsdGVyZWQgcmFkaW8gc3RhdGljIGxvb3BcbiAgICBjb25zdCBidWZmZXJTaXplID0gY3R4LnNhbXBsZVJhdGUgKiAyO1xuICAgIGNvbnN0IG5vaXNlQnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IG5vaXNlQnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiAwLjQ1O1xuICAgIH1cbiAgICBjb25zdCBub2lzZVNyYyA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZVNyYy5idWZmZXIgPSBub2lzZUJ1ZmZlcjtcbiAgICBub2lzZVNyYy5sb29wID0gdHJ1ZTtcblxuICAgIGNvbnN0IGJhbmRwYXNzID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGJhbmRwYXNzLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGJhbmRwYXNzLmZyZXF1ZW5jeS52YWx1ZSA9IDE4MDA7XG4gICAgYmFuZHBhc3MuUS52YWx1ZSA9IDEuNjtcblxuICAgIHRoaXMuc3RhdGljR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgdGhpcy5zdGF0aWNHYWluLmdhaW4udmFsdWUgPSAwO1xuXG4gICAgbm9pc2VTcmMuY29ubmVjdChiYW5kcGFzcyk7XG4gICAgYmFuZHBhc3MuY29ubmVjdCh0aGlzLnN0YXRpY0dhaW4pO1xuICAgIHRoaXMuc3RhdGljR2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgIG5vaXNlU3JjLnN0YXJ0KCk7XG5cbiAgICAvLyAyLiBDcnlzdGFsbGluZSBsb2NrLW9uIGhhcm1vbmljIGh1bVxuICAgIHRoaXMubG9ja09zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgdGhpcy5sb2NrT3NjLnR5cGUgPSAnc2luZSc7XG4gICAgdGhpcy5sb2NrT3NjLmZyZXF1ZW5jeS52YWx1ZSA9IDQ0MDtcbiAgICB0aGlzLmxvY2tHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICB0aGlzLmxvY2tHYWluLmdhaW4udmFsdWUgPSAwO1xuICAgIHRoaXMubG9ja09zYy5jb25uZWN0KHRoaXMubG9ja0dhaW4pO1xuICAgIHRoaXMubG9ja0dhaW4uY29ubmVjdChkZXN0KTtcbiAgICB0aGlzLmxvY2tPc2Muc3RhcnQoKTtcblxuICAgIC8vIDMuIFN0YXJxdWFrZSBvdmVybG9hZCB3YXJuaW5nIGh1bVxuICAgIHRoaXMuYWxhcm1Pc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIHRoaXMuYWxhcm1Pc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgdGhpcy5hbGFybU9zYy5mcmVxdWVuY3kudmFsdWUgPSAxMTA7XG4gICAgY29uc3QgYWxhcm1GaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgYWxhcm1GaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBhbGFybUZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSA0MjA7XG4gICAgdGhpcy5hbGFybUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHRoaXMuYWxhcm1HYWluLmdhaW4udmFsdWUgPSAwO1xuICAgIHRoaXMuYWxhcm1Pc2MuY29ubmVjdChhbGFybUZpbHRlcik7XG4gICAgYWxhcm1GaWx0ZXIuY29ubmVjdCh0aGlzLmFsYXJtR2Fpbik7XG4gICAgdGhpcy5hbGFybUdhaW4uY29ubmVjdChkZXN0KTtcbiAgICB0aGlzLmFsYXJtT3NjLnN0YXJ0KCk7XG5cbiAgICB0aGlzLmNvbnRpbnVvdXNSZWFkeSA9IHRydWU7XG4gIH1cblxuICB1cGRhdGVDb250aW51b3VzKFxuICAgIGFjdGl2ZTogYm9vbGVhbixcbiAgICBsb2NrUXVhbGl0eTogbnVtYmVyLFxuICAgIG92ZXJsb2FkTGV2ZWw6IG51bWJlcixcbiAgICB0aW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNvbnRpbnVvdXNSZWFkeSB8fCAhdGhpcy5hdWRpby5jb250ZXh0KSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gdGhpcy5hdWRpby5jb250ZXh0LmN1cnJlbnRUaW1lO1xuXG4gICAgaWYgKCFhY3RpdmUgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHtcbiAgICAgIHRoaXMuc3RhdGljR2Fpbj8uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoMCwgbm93LCAwLjA4KTtcbiAgICAgIHRoaXMubG9ja0dhaW4/LmdhaW4uc2V0VGFyZ2V0QXRUaW1lKDAsIG5vdywgMC4wOCk7XG4gICAgICB0aGlzLmFsYXJtR2Fpbj8uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoMCwgbm93LCAwLjA4KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBNb3JlIHN0YXRpYyB3aGVuIHVubG9ja2VkLCBjbGVhbiBxdWlldCB3aGVuIGxvY2tlZFxuICAgIGNvbnN0IHN0YXRpY1ZvbCA9ICgxIC0gbG9ja1F1YWxpdHkgKiAwLjgpICogMC4wNTU7XG4gICAgdGhpcy5zdGF0aWNHYWluPy5nYWluLnNldFRhcmdldEF0VGltZShzdGF0aWNWb2wsIG5vdywgMC4xKTtcblxuICAgIC8vIEdlbnRsZSByZXNvbmFudCBjeWFuIGh1bSB3aGVuIGxvY2tRdWFsaXR5ID4gMC42NVxuICAgIGNvbnN0IGxvY2tWb2wgPSBsb2NrUXVhbGl0eSA+IDAuNjUgPyAobG9ja1F1YWxpdHkgLSAwLjY1KSAqIDAuMTYgOiAwO1xuICAgIHRoaXMubG9ja0dhaW4/LmdhaW4uc2V0VGFyZ2V0QXRUaW1lKGxvY2tWb2wsIG5vdywgMC4wOCk7XG4gICAgdGhpcy5sb2NrT3NjPy5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKDMyMCArIGxvY2tRdWFsaXR5ICogMjIwLCBub3csIDAuMDgpO1xuXG4gICAgLy8gUHVsc2luZyBsb3cgd2FybmluZyB0b25lIGR1cmluZyBzdGFycXVha2Ugb3ZlcmxvYWRcbiAgICBpZiAob3ZlcmxvYWRMZXZlbCA+IDIpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGltZSAqICg4ICsgb3ZlcmxvYWRMZXZlbCAqIDAuMTIpKTtcbiAgICAgIGNvbnN0IGFsYXJtVm9sID0gTWF0aC5taW4oMC4xNiwgKG92ZXJsb2FkTGV2ZWwgLyAxMDApICogMC4xNCAqICgwLjQgKyAwLjYgKiBwdWxzZSkpO1xuICAgICAgdGhpcy5hbGFybUdhaW4/LmdhaW4uc2V0VGFyZ2V0QXRUaW1lKGFsYXJtVm9sLCBub3csIDAuMDQpO1xuICAgICAgdGhpcy5hbGFybU9zYz8uZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSg5NSArIChvdmVybG9hZExldmVsIC8gMTAwKSAqIDkwLCBub3csIDAuMDQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFsYXJtR2Fpbj8uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoMCwgbm93LCAwLjA4KTtcbiAgICB9XG4gIH1cblxuICBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDc2MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTEyMCwgbm93ICsgMC4wNTUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjEyLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA2NSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDcpO1xuICB9XG5cbiAgcGxheUxvY2tDaGltZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBmcmVxcyA9IFs1ODcuMzMsIDg4MF07IC8vIEQ1IC0+IEE1IGNyaXNwIGhhcm1vbmljIGZpZnRoXG4gICAgZnJlcXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgbm93ICsgaWR4ICogMC4wNik7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIGlkeCAqIDAuMDYpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIG5vdyArIGlkeCAqIDAuMDYgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBpZHggKiAwLjA2ICsgMC4yOCk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydChub3cgKyBpZHggKiAwLjA2KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIGlkeCAqIDAuMDYgKyAwLjMpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheVN0YXJxdWFrZUFsYXJtKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBkZXN0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFkZXN0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gRGVlcCBjcnVzdCBjcmFjayBzdWItYmFzcyBydW1ibGVcbiAgICBjb25zdCBzdWIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IHN1YkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHN1Yi50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBzdWIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDg4LCBub3cpO1xuICAgIHN1Yi5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgzNCwgbm93ICsgMC40NSk7XG4gICAgc3ViR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjgsIG5vdyk7XG4gICAgc3ViR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuNSk7XG4gICAgc3ViLmNvbm5lY3Qoc3ViR2Fpbik7XG4gICAgc3ViR2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgIHN1Yi5zdGFydChub3cpO1xuICAgIHN1Yi5zdG9wKG5vdyArIDAuNTIpO1xuXG4gICAgLy8gRHVhbC1iZWVwIHdhcm5pbmcgY2hpcnBcbiAgICBbMCwgMC4xNl0uZm9yRWFjaCgob2Zmc2V0KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzcXVhcmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NjAsIG5vdyArIG9mZnNldCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDkyMCwgbm93ICsgb2Zmc2V0ICsgMC4xMSk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xLCBub3cgKyBvZmZzZXQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIG9mZnNldCArIDAuMTMpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQobm93ICsgb2Zmc2V0KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIG9mZnNldCArIDAuMTQpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheVBvd2VyRHVtcCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFNhdGlzZnlpbmcgcGxhc21hIGNhcGFjaXRvciBkaXNjaGFyZ2Ugc3dlZXBcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTIwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxMTAsIG5vdyArIDAuMzgpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjIyLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjQyKTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC40NCk7XG5cbiAgICAvLyBIaWdoIHNoaW1tZXIgY29uZmlybVxuICAgIGNvbnN0IHBpbmcgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IHBHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBwaW5nLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIHBpbmcuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDEwNDYuNSwgbm93ICsgMC4wOCk7XG4gICAgcEdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjEyLCBub3cgKyAwLjA4KTtcbiAgICBwR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMzQpO1xuICAgIHBpbmcuY29ubmVjdChwR2Fpbik7XG4gICAgcEdhaW4uY29ubmVjdChkZXN0KTtcbiAgICBwaW5nLnN0YXJ0KG5vdyArIDAuMDgpO1xuICAgIHBpbmcuc3RvcChub3cgKyAwLjM2KTtcbiAgfVxuXG4gIHBsYXlPdmVybG9hZEZhaWwoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWRlc3QgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDIyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNTIsIG5vdyArIDAuNDUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjI1LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjQ4KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC41KTtcbiAgfVxuXG4gIHBsYXlCcmVha3Rocm91Z2goKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWRlc3QgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBVcGxpZnRpbmcgY29zbWljIG1ham9yLTl0aCBhcnBlZ2dpb1xuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDk4Ny43NywgMTE3NC42Nl07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNzU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE2LCB0ICsgMC4wMjUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjU1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNTgpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQnJlYWt0aHJvdWdoLCBDb25jZXB0RXhwbGFuYXRpb24sIENvbmNlcHRJZCwgR2xvc3NhcnlUZXJtLCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEJSRUFLVEhST1VHSFM6IEJyZWFrdGhyb3VnaFtdID0gW1xuICB7XG4gICAgaWQ6ICdidF9tYWduZXRhcicsXG4gICAgY29kZTogJ0ZSQi0wMSAvLyBTR1ItMTkzNScsXG4gICAgdGl0bGU6ICdUaGUgUXVhZHJpbGxpb24tR2F1c3MgRHluYW1vJyxcbiAgICBzdWJ0aXRsZTogJzEwXHUwMEI5XHUyMDc1IEdhdXNzIE1hZ25ldGljIEZpZWxkIENvbmZpcm1lZCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdZb3UgZGVjb2RlZCB5b3VyIGZpcnN0IHB1bHNlISBBIE1hZ25ldGFyIGlzIHRoZSBzdXBlci1kZW5zZSBsZWZ0b3ZlciBjb3JlIG9mIGEgbWFzc2l2ZSBleHBsb2RlZCBzdGFyXHUyMDE0YWJvdXQgdGhlIHdpZHRoIG9mIGEgY2l0eSwgeWV0IGhlYXZpZXIgdGhhbiBvdXIgU3VuLiBJdHMgbWFnbmV0aWMgZmllbGQgcmVhY2hlcyAxMFx1MDBCOVx1MjA3NSBHYXVzczogYSBxdWFkcmlsbGlvbiB0aW1lcyBzdHJvbmdlciB0aGFuIEVhcnRoXHUyMDE5cy4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdBdCAxLDAwMCBraWxvbWV0ZXJzIGF3YXksIGEgTWFnbmV0YXJcdTIwMTlzIG1hZ25ldGljIHB1bGwgaXMgc3Ryb25nIGVub3VnaCB0byB3aXBlIGV2ZXJ5IGNyZWRpdCBjYXJkIG9uIEVhcnRoIGFuZCBkaXN0b3J0IHRoZSBzaGFwZXMgb2YgYXRvbXMgdGhlbXNlbHZlcy4nLFxuICAgIHNpZ25hbEZyZXE6IDg2MCxcbiAgICBzaWduYWxETTogMzIwLFxuICAgIGRyaWZ0U3BlZWQ6IDAuMCxcbiAgICBkcmlmdFJhbmdlOiAwLFxuICAgIGRtRHJpZnRSYW5nZTogMCxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnRfZnJiJyxcbiAgICBjb2RlOiAnRlJCLTAyIC8vIE1JTExJU0VDT05EIEZMQVNIJyxcbiAgICB0aXRsZTogJ0Zhc3QgUmFkaW8gQnVyc3RzIChGUkJzKScsXG4gICAgc3VidGl0bGU6ICdHYWxhY3RpYyBSYWRpbyBMaWdodGhvdXNlIERlY29kZWQnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnRmFzdCBSYWRpbyBCdXJzdHMgbGFzdCBvbmx5IGEgZmV3IHRob3VzYW5kdGhzIG9mIGEgc2Vjb25kLCB5ZXQgaW4gdGhhdCBicmllZiBmbGFzaCB0aGV5IGNhbiByYWRpYXRlIGFzIG11Y2ggcmFkaW8gZW5lcmd5IGFzIG91ciBTdW4gcHJvZHVjZXMgaW4gYW4gZW50aXJlIG1vbnRoISBNYWduZXRhcnMgYXJlIHRoZSBsZWFkaW5nIGNvc21pYyBlbmdpbmVzIGJlaGluZCB0aGVzZSBteXN0ZXJpb3VzIGJ1cnN0cy4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSYWRpbyB0ZWxlc2NvcGVzIGxpa2UgQ0hJTUUgaW4gQ2FuYWRhIHNjYW4gdGhlIGVudGlyZSBub3J0aGVybiBza3kgZXZlcnkgZGF5LCBjYXRjaGluZyBodW5kcmVkcyBvZiBtaWxsaXNlY29uZCBGUkIgc3dlZXBzIGp1c3QgbGlrZSB0aGUgb25lIG9uIHlvdXIgc2NvcGUuJyxcbiAgICBzaWduYWxGcmVxOiAxMDgwLFxuICAgIHNpZ25hbERNOiA1NDAsXG4gICAgZHJpZnRTcGVlZDogMC40MixcbiAgICBkcmlmdFJhbmdlOiAxMzUsXG4gICAgZG1EcmlmdFJhbmdlOiAwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdidF9kaXNwZXJzaW9uJyxcbiAgICBjb2RlOiAnRlJCLTAzIC8vIFBMQVNNQSBTV0VFUCcsXG4gICAgdGl0bGU6ICdJbnRlcmdhbGFjdGljIFBsYXNtYSAmIERpc3BlcnNpb24nLFxuICAgIHN1YnRpdGxlOiAnQ3VydmVkIEZyZXF1ZW5jeSBTd2VlcCBNZWFzdXJlZCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdOb3RpY2UgaG93IHRoZSBidXJzdCBhcnJpdmVzIGF0IGhpZ2ggZnJlcXVlbmNpZXMgZmlyc3QgYW5kIGN1cnZlcyBkb3duIHRvIGxvd2VyIGZyZXF1ZW5jaWVzPyBFbXB0eSBzcGFjZSBpcyBub3QgdHJ1bHkgZW1wdHlcdTIwMTRpdCBob2xkcyB0aGluLCBpbnZpc2libGUgcGxhc21hIChmcmVlIGVsZWN0cm9ucykuIExvd2VyIHJhZGlvIGZyZXF1ZW5jaWVzIGJ1bXAgaW50byBtb3JlIGVsZWN0cm9ucyBhbmQgYXJyaXZlIHNsaWdodGx5IGxhdGVyLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0J5IG1lYXN1cmluZyB0aGF0IGV4YWN0IGN1cnZlXHUyMDE0Y2FsbGVkIHRoZSBEaXNwZXJzaW9uIE1lYXN1cmUgKERNKVx1MjAxNGFzdHJvbm9tZXJzIGNhbiB3ZWlnaCB0aGUgaW52aXNpYmxlIGdhcyBmbG9hdGluZyBiZXR3ZWVuIGdhbGF4aWVzIG1pbGxpb25zIG9mIGxpZ2h0LXllYXJzIGF3YXkhJyxcbiAgICBzaWduYWxGcmVxOiA2ODAsXG4gICAgc2lnbmFsRE06IDcyMCxcbiAgICBkcmlmdFNwZWVkOiAwLjU1LFxuICAgIGRyaWZ0UmFuZ2U6IDE3MCxcbiAgICBkbURyaWZ0UmFuZ2U6IDQ1LFxuICB9LFxuICB7XG4gICAgaWQ6ICdidF9zdGFycXVha2UnLFxuICAgIGNvZGU6ICdGUkItMDQgLy8gQ1JVU1QgRlJBQ1RVUkUnLFxuICAgIHRpdGxlOiAnTWlsbGltZXRlciBTdGFycXVha2VzICYgR2FtbWEgRmxhcmVzJyxcbiAgICBzdWJ0aXRsZTogJ1R3aXN0ZWQgRmx1eCBMb29wIFNuYXAgUmVjb3JkZWQnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQSBNYWduZXRhclx1MjAxOXMgb3V0ZXIgY3J1c3QgaXMgbWFkZSBvZiB1bHRyYS1kZW5zZSBpcm9uIGNyeXN0YWxzIGxvY2tlZCB0byBpdHMgdHdpc3RlZCBtYWduZXRpYyBmaWVsZCBsaW5lcy4gV2hlbiBtYWduZXRpYyB0ZW5zaW9uIGNyYWNrcyB0aGUgY3J1c3QgYnkganVzdCBPTkUgbWlsbGltZXRlciwgdGhlIHNuYXBwaW5nIGZsdXggbG9vcHMgdW5sZWFzaCBhIGJsaW5kaW5nIGdhbW1hLXJheSBmbGFyZSEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdJbiBEZWNlbWJlciAyMDA0LCBhIGdpYW50IHN0YXJxdWFrZSBvbiBNYWduZXRhciBTR1IgMTgwNi0yMFx1MjAxNDUwLDAwMCBsaWdodC15ZWFycyBhd2F5XHUyMDE0YnJpZWZseSBpb25pemVkIEVhcnRoXHUyMDE5cyB1cHBlciBhdG1vc3BoZXJlIGluIGEgdGVudGggb2YgYSBzZWNvbmQuJyxcbiAgICBzaWduYWxGcmVxOiAxMTgwLFxuICAgIHNpZ25hbERNOiAyNjAsXG4gICAgZHJpZnRTcGVlZDogMC42OCxcbiAgICBkcmlmdFJhbmdlOiAxOTUsXG4gICAgZG1EcmlmdFJhbmdlOiA2NSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnRfYXRvbXMnLFxuICAgIGNvZGU6ICdGUkItMDUgLy8gQVRPTUlDIFdBUlAgWk9ORScsXG4gICAgdGl0bGU6ICdOZWVkbGUtU2hhcGVkIEVsZWN0cm9uIENsb3VkcycsXG4gICAgc3VidGl0bGU6ICdTYWZlIFN0YW5kb2ZmIEJvdW5kYXJ5IE1hcHBlZCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdJbnNpZGUgYSBNYWduZXRhclx1MjAxOXMgZXh0cmVtZSBtYWduZXRpYyBmaWVsZCwgZWxlY3Ryb25zIGNhbiBubyBsb25nZXIgb3JiaXQgYXRvbXMgaW4gbmVhdCByb3VuZCBzaGVsbHMuIFRoZSBtYWduZXRpYyBmb3JjZSBzcXVlZXplcyBhdG9taWMgZWxlY3Ryb24gY2xvdWRzIGludG8gdGhpbiwgbmVlZGxlLWxpa2Ugcm9kcyB1cCB0byAyMDAgdGltZXMgbG9uZ2VyIHRoYW4gdGhleSBhcmUgd2lkZSEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdCZWNhdXNlIG5vcm1hbCBjaGVtaWNhbCBib25kcyBicmVhayBhcGFydCBpbiBuZWVkbGUtc2hhcGVkIGF0b21zLCBkZWVwLXNwYWNlIHByb2JlcyBtdXN0IGNhcmVmdWxseSBiYWxhbmNlIFN0YW5kb2ZmIERpc3RhbmNlXHUyMDE0Y2xvc2UgZW5vdWdoIGZvciBjbGVhciByYWRpbyBkYXRhLCBmYXIgZW5vdWdoIHRvIGtlZXAgY2lyY3VpdHMgaW50YWN0LicsXG4gICAgc2lnbmFsRnJlcTogNTYwLFxuICAgIHNpZ25hbERNOiA4MTAsXG4gICAgZHJpZnRTcGVlZDogMC43OCxcbiAgICBkcmlmdFJhbmdlOiAyMTUsXG4gICAgZG1EcmlmdFJhbmdlOiA4NSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnRfb2JzZXJ2YXRvcnknLFxuICAgIGNvZGU6ICdGUkItMDYgLy8gREVFUCBTUEFDRSBBUlJBWScsXG4gICAgdGl0bGU6ICdSZWFsLVdvcmxkIFJhZGlvIEFzdHJvcGh5c2ljcycsXG4gICAgc3VidGl0bGU6ICdGdWxsIE1hZ25ldGFyIERvc3NpZXIgQ29tcGxldGUnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnWW91IGhhdmUgbWFzdGVyZWQgdGhlIGNvcmUgd29ya2Zsb3cgb2YgYSBoaWdoLWVuZXJneSByYWRpbyBhc3Ryb3BoeXNpY2lzdDogdHJhY2tpbmcgZHJpZnRpbmcgZnJlcXVlbmNpZXMsIGRlLWRpc3BlcnNpbmcgbWlsbGlzZWNvbmQgRlJCIHN3ZWVwcywgYmFsYW5jaW5nIG9yYml0YWwgc2FmZXR5LCBhbmQgc2hpZWxkaW5nIHNlbnNpdGl2ZSByZWNlaXZlcnMgZnJvbSBnYW1tYS1yYXkgc3VyZ2VzLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwgb2JzZXJ2YXRvcmllcyB1c2UgYXV0b21hdGVkIGRlLWRpc3BlcnNpb24gcGlwZWxpbmVzIGFuZCBzdXJnZS1wcm90ZWN0ZWQgY3J5b2dlbmljIHJlY2VpdmVycyB0byB0dXJuIGNvc21pYyBzdGF0aWMgaW50byBicmVha3Rocm91Z2hzIGFib3V0IGhvdyBvdXIgdW5pdmVyc2Ugd29ya3MuJyxcbiAgICBzaWduYWxGcmVxOiA5NjAsXG4gICAgc2lnbmFsRE06IDYxMCxcbiAgICBkcmlmdFNwZWVkOiAwLjg4LFxuICAgIGRyaWZ0UmFuZ2U6IDIzMCxcbiAgICBkbURyaWZ0UmFuZ2U6IDEwMCxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9URVJNUzogR2xvc3NhcnlUZXJtW10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnTWFnbmV0YXInLFxuICAgIHNob3J0VGFnOiAnTkVVVFJPTiBTVEFSJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgcmFyZSwgdWx0cmEtZGVuc2UgY29sbGFwc2VkIHN0YXIgd2l0aCB0aGUgc3Ryb25nZXN0IG1hZ25ldGljIGZpZWxkIGtub3duIGluIHRoZSB1bml2ZXJzZVx1MjAxNHVwIHRvIDEwXHUwMEI5XHUyMDc1IEdhdXNzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdJbWFnaW5lIHNxdWVlemluZyB0aGUgZW50aXJlIFN1biBpbnRvIGEgYmFsbCB0aGUgc2l6ZSBvZiBhIGNpdHksIHRoZW4gdHVybmluZyBpdCBpbnRvIGEgY29zbWljIHN1cGVyLW1hZ25ldC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0dhdXNzICgxMFx1MDBCOVx1MjA3NSBHKScsXG4gICAgc2hvcnRUYWc6ICdNQUdORVRJQyBVTklUJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgdW5pdCB1c2VkIHRvIG1lYXN1cmUgbWFnbmV0aWMgZmllbGQgc3RyZW5ndGguIEVhcnRoXHUyMDE5cyBmaWVsZCBpcyBhYm91dCAwLjUgR2F1c3M7IGEgZnJpZGdlIG1hZ25ldCBpcyB+MTAwIEdhdXNzOyBhIE1hZ25ldGFyIHJlYWNoZXMgMSwwMDAsMDAwLDAwMCwwMDAsMDAwIEdhdXNzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdBIE1hZ25ldGFyXHUyMDE5cyBmaWVsZCBpcyBhIHF1YWRyaWxsaW9uIHRpbWVzIHN0cm9uZ2VyIHRoYW4gdGhlIG1hZ25ldGljIGZpZWxkIHRoYXQgZ3VpZGVzIGEgaGlraW5nIGNvbXBhc3Mgb24gRWFydGguJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdGYXN0IFJhZGlvIEJ1cnN0IChGUkIpJyxcbiAgICBzaG9ydFRhZzogJ1JBRElPIFBVTFNFJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0FuIGludGVuc2VseSBicmlnaHQgZmxhc2ggb2YgcmFkaW8gd2F2ZXMgbGFzdGluZyBvbmx5IGEgZmV3IG1pbGxpc2Vjb25kcywgb2Z0ZW4gdHJpZ2dlcmVkIGJ5IE1hZ25ldGFyIGFjdGl2aXR5LicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIGEgY29zbWljIGNhbWVyYSBmbGFzaCBpbiByYWRpbyBsaWdodFx1MjAxNG92ZXIgaW4gdGhlIGJsaW5rIG9mIGFuIGV5ZSwgeWV0IHZpc2libGUgYWNyb3NzIGJpbGxpb25zIG9mIGxpZ2h0LXllYXJzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRGlzcGVyc2lvbiBNZWFzdXJlIChETSknLFxuICAgIHNob3J0VGFnOiAnUExBU01BIERFTEFZJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgbWVhc3VyZW1lbnQgb2YgaG93IG11Y2ggZnJlZS1lbGVjdHJvbiBwbGFzbWEgYSByYWRpbyBidXJzdCB0cmF2ZWxlZCB0aHJvdWdoLCBzaG93biBieSBob3cgc2hhcnBseSB0aGUgcHVsc2UgY3VydmVzIG9uIGEgd2F0ZXJmYWxsIHNjb3BlLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIHJ1bm5lcnMgc3ByaW50aW5nIHRocm91Z2ggc2hhbGxvdyB3YXRlcjogaGlnaC1mcmVxdWVuY3kgd2F2ZXMgcnVuIGZhc3QsIHdoaWxlIGxvdy1mcmVxdWVuY3kgd2F2ZXMgc3BsYXNoIGJlaGluZC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1R3aXN0ZWQgRmx1eCBMb29wJyxcbiAgICBzaG9ydFRhZzogJ01BR05FVE9TUEhFUkUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBnaWFudCBnbG93aW5nIGFyY2ggb2YgbWFnbmV0aWMgZmllbGQgbGluZXMgYW5jaG9yZWQgdG8gdGhlIE1hZ25ldGFyXHUyMDE5cyBjcnVzdCB0aGF0IGdldHMgdHdpc3RlZCBsaWtlIGEgcnViYmVyIGJhbmQgYXMgdGhlIHN0YXIgc2hpZnRzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdUd2lzdCBhIHJ1YmJlciBiYW5kIHRpZ2h0ZXIgYW5kIHRpZ2h0ZXJcdTIwMTRldmVudHVhbGx5IGl0IHNuYXBzIGFuZCByZWxlYXNlcyBhbGwgdGhhdCBzdG9yZWQgZW5lcmd5IGF0IG9uY2UhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdTdGFycXVha2UnLFxuICAgIHNob3J0VGFnOiAnQ1JVU1QgRlJBQ1RVUkUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBzdWRkZW4gY3JhY2sgaW4gYSBNYWduZXRhclx1MjAxOXMgcmlnaWQgaXJvbiBjcnVzdFx1MjAxNGV2ZW4gYSBtaWxsaW1ldGVyIHNsaXAgY2FuIHJlbGVhc2UgYSBibGluZGluZyBidXJzdCBvZiBnYW1tYSByYXlzIGFuZCByYWRpbyB3YXZlcy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnTGlrZSBhbiBlYXJ0aHF1YWtlIG9uIEVhcnRoLCBleGNlcHQgdGhlIGdyb3VuZCBpcyBzb2xpZCBuZXV0cm9uLXN0YXIgaXJvbiBhbmQgdGhlIHNob2Nrd2F2ZSBzaGFrZXMgc3BhY2UgaXRzZWxmLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU3RhbmRvZmYgRGlzdGFuY2UnLFxuICAgIHNob3J0VGFnOiAnT1JCSVRBTCBTQUZFVFknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnSG93IGZhciBhbiBvYnNlcnZhdGlvbiBwcm9iZSBvcmJpdHMgZnJvbSB0aGUgTWFnbmV0YXIgdG8gYmFsYW5jZSBzdHJvbmcsIGNsZWFyIHJhZGlvIHNpZ25hbHMgYWdhaW5zdCBkYW5nZXJvdXMgbWFnbmV0aWMgc3RyZXNzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIHN0YW5kaW5nIG5lYXIgYSBjYW1wZmlyZTogY2xvc2VyIGlzIGJyaWdodGVyLCBidXQgdG9vIGNsb3NlIHdpbGwgb3ZlcmhlYXQgeW91ciBnZWFyIScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRWxlY3Ryb24tQ2xvdWQgV2FycGluZycsXG4gICAgc2hvcnRUYWc6ICdRVUFOVFVNIEVGRkVDVCcsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdJbiBhIDEwXHUwMEI5XHUyMDc1IEdhdXNzIGZpZWxkLCBtYWduZXRpYyBmb3JjZXMgb3ZlcnBvd2VyIGVsZWN0cmljIGF0dHJhY3Rpb24gaW5zaWRlIGF0b21zLCBzdHJldGNoaW5nIHJvdW5kIGVsZWN0cm9uIGNsb3VkcyBpbnRvIHRoaW4gbmVlZGxlcy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnTGlrZSBzdHJldGNoaW5nIGEgcm91bmQgc29hcCBidWJibGUgaW50byBhIGxvbmcgdGhpbiBwZW5jaWxcdTIwMTRvcmRpbmFyeSBtb2xlY3VsZXMgY2Fubm90IGhvbGQgdG9nZXRoZXIuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBraWNrZXI6ICdNSVNTSU9OIEJSSUVGSU5HIC8vIFNURVAgMSBPRiAzJyxcbiAgICB0aXRsZTogJ01lZXQgdGhlIE1hZ25ldGFyICgxMFx1MDBCOVx1MjA3NSBHYXVzcyknLFxuICAgIGJvZHk6ICdPbiB0aGUgbGVmdCBpcyBhIHJvdGF0aW5nIE1hZ25ldGFyXHUyMDE0dGhlIHN0cm9uZ2VzdCBtYWduZXQgaW4gdGhlIHVuaXZlcnNlLiBJdHMgdHdpc3RlZCB2aW9sZXQtYW5kLWN5YW4gbWFnbmV0aWMgZmx1eCBsb29wcyBzdG9yZSB1bmltYWdpbmFibGUgZW5lcmd5LCBhbmQgdGlueSBtaWxsaW1ldGVyIGNydXN0IGZyYWN0dXJlcyB1bmxlYXNoIGJsaW5kaW5nIGZsYXJlcy4nLFxuICAgIGNhbGxvdXQ6XG4gICAgICAnPHN0cm9uZz5Zb3VyIEdvYWw6PC9zdHJvbmc+IEFzIGEgaGlnaC1lbmVyZ3kgcmFkaW8gYXN0cm9waHlzaWNpc3QsIGRlY29kZSBpbmNvbWluZyBGYXN0IFJhZGlvIEJ1cnN0cyAoRlJCcykgdG8gdW5sb2NrIGFsbCA2IERhdGEgQnJlYWt0aHJvdWdocyBpbiB5b3VyIFJlc2VhcmNoIExvZy4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ21hZ25ldGFyJyxcbiAgfSxcbiAge1xuICAgIGtpY2tlcjogJ01JU1NJT04gQlJJRUZJTkcgLy8gU1RFUCAyIE9GIDMnLFxuICAgIHRpdGxlOiAnVHVuZSB0aGUgT3NjaWxsb3Njb3BlIFNsaWRlcnMnLFxuICAgIGJvZHk6ICdPbiB0aGUgcmlnaHQgaXMgeW91ciBGUkIgV2F0ZXJmYWxsIFNjb3BlLiBJbmNvbWluZyByYWRpbyBidXJzdHMgYXBwZWFyIGFzIGdsb3dpbmcgdmlvbGV0IGN1cnZlcy4gRHJhZyB0aGUgPHN0cm9uZz5GcmVxdWVuY3kgTG9jazwvc3Ryb25nPiBhbmQgPHN0cm9uZz5EaXNwZXJzaW9uIChETSk8L3N0cm9uZz4gc2xpZGVycyB1bnRpbCB5b3VyIGN5YW4gY3VydmUgb3ZlcmxhcHMgdGhlIHZpb2xldCBwdWxzZSEnLFxuICAgIGNhbGxvdXQ6XG4gICAgICAnPHN0cm9uZz5UaXA6PC9zdHJvbmc+IFdoZW4gYm90aCBzbGlkZXJzIG1hdGNoLCB0aGUgc2NvcGUgbG9ja3Mgb24gaW4gYnJpZ2h0IGN5YW4gYW5kIGZpbGxzIHlvdXIgPHN0cm9uZz5EZWNvZGUgUHJvZ3Jlc3M8L3N0cm9uZz4gYmFyIGF1dG9tYXRpY2FsbHkuJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdzbGlkZXJzJyxcbiAgfSxcbiAge1xuICAgIGtpY2tlcjogJ01JU1NJT04gQlJJRUZJTkcgLy8gU1RFUCAzIE9GIDMnLFxuICAgIHRpdGxlOiAnU3Vydml2ZSBTdGFycXVha2UgT3ZlcmxvYWRzJyxcbiAgICBib2R5OiAnV2hlbiBhIE1hZ25ldGFyIGNydXN0IHN0YXJxdWFrZSBoaXRzLCBhIG1hZ2VudGEgZ2FtbWEtcmF5IGZsYXJlIHdpbGwgZmxvb2QgeW91ciByZWNlaXZlciBhbmQgc3Bpa2UgdGhlIG92ZXJsb2FkIG1ldGVyLiBIaXQgdGhlIGdsb3dpbmcgPHN0cm9uZz5BVVggUE9XRVIgRFVNUDwvc3Ryb25nPiBidXR0b24gKG9yIHByZXNzIDxzdHJvbmc+U1BBQ0U8L3N0cm9uZz4pIHF1aWNrbHkgdG8gdmVudCB0aGUgc3VyZ2UhJyxcbiAgICBjYWxsb3V0OlxuICAgICAgJzxzdHJvbmc+UmVhZHkgdG8gb2JzZXJ2ZT88L3N0cm9uZz4gTmV3IHNjaWVudGlmaWMgY29uY2VwdHMgd2lsbCBwb3AgdXAgd2l0aCBwbGFpbi1sYW5ndWFnZSBleHBsYW5hdGlvbnMgYXMgeW91IGRpc2NvdmVyIHRoZW1cdTIwMTRhbmQgZ2FtZXBsYXkgcGF1c2VzIHdoaWxlIHlvdSByZWFkLicsXG4gICAgaGlnaGxpZ2h0VGFyZ2V0OiAnZHVtcCcsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9FWFBMQU5BVElPTlM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRFeHBsYW5hdGlvbj4gPSB7XG4gIGZpcnN0X2RyaWZ0OiB7XG4gICAgaWQ6ICdmaXJzdF9kcmlmdCcsXG4gICAga2lja2VyOiAnTkVXIFBIRU5PTUVOT04gLy8gU0lHTkFMIERSSUZUJyxcbiAgICB0aXRsZTogJ1doeSBJcyB0aGUgRnJlcXVlbmN5IFdhbmRlcmluZz8nLFxuICAgIGJvZHk6ICdZb3VyIHRhcmdldCBGUkIgaXMgbm93IGRyaWZ0aW5nISBBcyB0aGUgTWFnbmV0YXIgc3BpbnMgYW5kIHBsYXNtYSBjbG91ZHMgc3dpcmwgdGhyb3VnaCBpdHMgdHdpc3RlZCBtYWduZXRvc3BoZXJlLCB0aGUgcmFkaW8gZnJlcXVlbmN5IHNoaWZ0cyBnZW50bHkgdXAgYW5kIGRvd24uJyxcbiAgICBjYWxsb3V0OlxuICAgICAgJzxzdHJvbmc+QWN0aW9uOjwvc3Ryb25nPiBBY3RpdmVseSB0cmFjayB0aGUgbW92aW5nIHZpb2xldCBjdXJ2ZSBieSBudWRnaW5nIHlvdXIgPHN0cm9uZz5GcmVxdWVuY3kgTG9jazwvc3Ryb25nPiAoYW5kIGxhdGVyIDxzdHJvbmc+RE08L3N0cm9uZz4pIHNsaWRlciB0byBrZWVwIHRoZSBjeWFuIGxvY2sgc3RlYWR5IScsXG4gICAgdGhlbWU6ICdjeWFuJyxcbiAgfSxcbiAgZmlyc3Rfc3RhbmRvZmY6IHtcbiAgICBpZDogJ2ZpcnN0X3N0YW5kb2ZmJyxcbiAgICBraWNrZXI6ICdPUkJJVEFMIENPTlRST0wgLy8gU1RBTkRPRkYgRElTVEFOQ0UnLFxuICAgIHRpdGxlOiAnQmFsYW5jaW5nIFNpZ25hbCBDbGFyaXR5IHZzLiAxMFx1MDBCOVx1MjA3NSBHYXVzcycsXG4gICAgYm9keTogJ1lvdSBjYW4gYWRqdXN0IHRoZSA8c3Ryb25nPlN0YW5kb2ZmIE9yYml0PC9zdHJvbmc+IHNsaWRlciB0byBtb3ZlIHlvdXIgZGVlcC1zcGFjZSBwcm9iZSBjbG9zZXIgdG8gb3IgZmFydGhlciBmcm9tIHRoZSBNYWduZXRhci4nLFxuICAgIGNhbGxvdXQ6XG4gICAgICAnPHN0cm9uZz5UcmFkZS1PZmY6PC9zdHJvbmc+IE1vdmluZyA8c3Ryb25nPmNsb3Nlcjwvc3Ryb25nPiBib29zdHMgc2lnbmFsIGNsYXJpdHkgZm9yIGZhc3RlciBkZWNvZGluZywgYnV0IGVudGVycyB0aGUgPHN0cm9uZz5XQVJQIFJJU0s8L3N0cm9uZz4gem9uZSB3aGVyZSBleHRyZW1lIEdhdXNzIGZpZWxkcyBhY2NlbGVyYXRlIHN0YXJxdWFrZSBvdmVybG9hZHMhIFN0YXkgaW4gPHN0cm9uZz5PUFRJTUFMPC9zdHJvbmc+IGZvciBhIGJhbGFuY2VkIGJvb3N0LicsXG4gICAgdGhlbWU6ICd2aW9sZXQnLFxuICB9LFxuICBmaXJzdF9zdGFycXVha2U6IHtcbiAgICBpZDogJ2ZpcnN0X3N0YXJxdWFrZScsXG4gICAga2lja2VyOiAnR0FNTUEtUkFZIEFMRVJUIC8vIFNUQVJRVUFLRSBGTEFSRScsXG4gICAgdGl0bGU6ICdNaWxsaW1ldGVyIENydXN0IFN0YXJxdWFrZSBEZXRlY3RlZCEnLFxuICAgIGJvZHk6ICdBIHRpbnkgMS1taWxsaW1ldGVyIGNyYWNrIGp1c3Qgc25hcHBlZCBhY3Jvc3MgdGhlIE1hZ25ldGFyXHUyMDE5cyBpcm9uIGNydXN0LCB3aGlwcGluZyBhIHR3aXN0ZWQgbWFnbmV0aWMgZmx1eCBsb29wIGFuZCBibGFzdGluZyBhIGdhbW1hLXJheSBmbGFyZSBhdCB5b3VyIHRlbGVzY29wZSEnLFxuICAgIGNhbGxvdXQ6XG4gICAgICAnPHN0cm9uZz5BY3Rpb246PC9zdHJvbmc+IFRhcCA8c3Ryb25nPkFVWCBQT1dFUiBEVU1QPC9zdHJvbmc+IChvciBwcmVzcyA8c3Ryb25nPlNQQUNFPC9zdHJvbmc+KSByaWdodCBhd2F5IHRvIHNhZmVseSBkaXNjaGFyZ2UgdGhlIGV4Y2VzcyBlbmVyZ3kgYmVmb3JlIHlvdXIgc2NvcGUgc2hpZWxkIHRyaXBzLicsXG4gICAgdGhlbWU6ICdtYWdlbnRhJyxcbiAgfSxcbiAgZmlyc3RfbG9nOiB7XG4gICAgaWQ6ICdmaXJzdF9sb2cnLFxuICAgIGtpY2tlcjogJ0RBVEEgQlJFQUtUSFJPVUdIIFVOTE9DS0VEJyxcbiAgICB0aXRsZTogJ1lvdXIgUmVzZWFyY2ggTG9nIElzIEdyb3dpbmchJyxcbiAgICBib2R5OiAnQ29uZ3JhdHVsYXRpb25zIG9uIGRlY29kaW5nIHlvdXIgZmlyc3QgRmFzdCBSYWRpbyBCdXJzdCEgRXZlcnkgYnJlYWt0aHJvdWdoIHNhdmVzIGEgcGxhaW4tbGFuZ3VhZ2UgYXN0cm9waHlzaWNzIHJlcG9ydCB0byB5b3VyIDxzdHJvbmc+UmVzZWFyY2ggTG9nPC9zdHJvbmc+LicsXG4gICAgY2FsbG91dDpcbiAgICAgICc8c3Ryb25nPlJlYWwtV29ybGQgU2NpZW5jZTo8L3N0cm9uZz4gQ2xpY2sgPHN0cm9uZz5SZXNlYXJjaCBMb2c8L3N0cm9uZz4gaW4gdGhlIHRvcCBiYXIgYW55dGltZSB0byByZXZpZXcgYnJlYWt0aHJvdWdocyBhbmQgbG9vayB1cCB0ZXJtcyBsaWtlIDxlbT5HYXVzczwvZW0+LCA8ZW0+RGlzcGVyc2lvbiBNZWFzdXJlPC9lbT4sIGFuZCA8ZW0+Rmx1eCBMb29wczwvZW0+LicsXG4gICAgdGhlbWU6ICdjeWFuJyxcbiAgfSxcbn07XG4iLCAiaW1wb3J0IHsgU2ltU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBTY29wZVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1nOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcblxuICAvLyBEeW5hbWljIHNhZmUgaW5zZXRzIG1lYXN1cmVkIGZyb20gRE9NIEhVRFxuICBwcml2YXRlIHRvcEluc2V0ID0gNjg7XG4gIHByaXZhdGUgYm90dG9tSW5zZXQgPSAxODU7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBpbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0ltZyA9IGltZztcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICBpbWcuc3JjID0gJ2Fzc2V0cy9iZ19kZWVwX3NwYWNlLnBuZyc7XG4gIH1cblxuICByZXNpemUodG9wSW5zZXQ6IG51bWJlciwgYm90dG9tSW5zZXQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudG9wSW5zZXQgPSB0b3BJbnNldDtcbiAgICB0aGlzLmJvdHRvbUluc2V0ID0gYm90dG9tSW5zZXQ7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgzMDAsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogU2ltU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyAxLiBEZWVwIHNwYWNlIGJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwNjA3MTQnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICh0aGlzLmJnUmVhZHkgJiYgdGhpcy5iZ0ltZykge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltZy53aWR0aCAvIHRoaXMuYmdJbWcuaGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld0FzcGVjdCA9IHcgLyBoO1xuICAgICAgbGV0IGR3ID0gdztcbiAgICAgIGxldCBkaCA9IGg7XG4gICAgICBsZXQgZHggPSAwO1xuICAgICAgbGV0IGR5ID0gMDtcbiAgICAgIGlmICh2aWV3QXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRoID0gdyAvIGltZ0FzcGVjdDtcbiAgICAgICAgZHkgPSAoaCAtIGRoKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGR3ID0gaCAqIGltZ0FzcGVjdDtcbiAgICAgICAgZHggPSAodyAtIGR3KSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjU4O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBkeCwgZHksIGR3LCBkaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBkZWVwIHJhZGlhbCB2aWduZXR0ZVxuICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC41LCBNYXRoLm1pbih3LCBoKSAqIDAuMTUsIHcgKiAwLjUsIGggKiAwLjUsIE1hdGgubWF4KHcsIGgpICogMC43NSk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSg2LCA3LCAyMCwgMC4wOCknKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDYsIDcsIDIwLCAwLjcyKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB2aWc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gQ29tcHV0ZSBhY3RpdmUgd29ya3NwYWNlIHJlY3RhbmdsZSBiZXR3ZWVuIHRvcCBIVUQgYW5kIGJvdHRvbSBjb250cm9sIGRlY2tcbiAgICBjb25zdCBwYWRYID0gTWF0aC5tYXgoMTIsIE1hdGgubWluKDI0LCB3ICogMC4wMikpO1xuICAgIGNvbnN0IHVzYWJsZVRvcCA9IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IDI0IDogdGhpcy50b3BJbnNldCArIDg7XG4gICAgY29uc3QgdXNhYmxlQm90dG9tID0gc3RhdGUuc2NyZWVuID09PSAndGl0bGUnID8gaCAtIDI0IDogTWF0aC5tYXgodXNhYmxlVG9wICsgMTQwLCBoIC0gdGhpcy5ib3R0b21JbnNldCAtIDgpO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxNDAsIHVzYWJsZUJvdHRvbSAtIHVzYWJsZVRvcCk7XG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDI0MCwgdyAtIHBhZFggKiAyKTtcblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdyAqIDEuMDU7XG4gICAgbGV0IG1hZ1JlY3Q6IFJlY3Q7XG4gICAgbGV0IHNjb3BlUmVjdDogUmVjdDtcblxuICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICBjb25zdCBtYWdIID0gTWF0aC5mbG9vcih1c2FibGVIICogMC40NCk7XG4gICAgICBjb25zdCBnYXAgPSAxMDtcbiAgICAgIG1hZ1JlY3QgPSB7IHg6IHBhZFgsIHk6IHVzYWJsZVRvcCwgdzogdXNhYmxlVywgaDogbWFnSCB9O1xuICAgICAgc2NvcGVSZWN0ID0geyB4OiBwYWRYLCB5OiB1c2FibGVUb3AgKyBtYWdIICsgZ2FwLCB3OiB1c2FibGVXLCBoOiBNYXRoLm1heCgxMTAsIHVzYWJsZUggLSBtYWdIIC0gZ2FwKSB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBnYXAgPSAxNDtcbiAgICAgIGNvbnN0IG1hZ1cgPSBNYXRoLmZsb29yKHVzYWJsZVcgKiAwLjQ0KTtcbiAgICAgIG1hZ1JlY3QgPSB7IHg6IHBhZFgsIHk6IHVzYWJsZVRvcCwgdzogbWFnVywgaDogdXNhYmxlSCB9O1xuICAgICAgc2NvcGVSZWN0ID0geyB4OiBwYWRYICsgbWFnVyArIGdhcCwgeTogdXNhYmxlVG9wLCB3OiB1c2FibGVXIC0gbWFnVyAtIGdhcCwgaDogdXNhYmxlSCB9O1xuICAgIH1cblxuICAgIC8vIDIuIFJlbmRlciBNYWduZXRhciAmIFR3aXN0ZWQgRmx1eCBMb29wcyBWaWV3cG9ydFxuICAgIHRoaXMuZHJhd01hZ25ldGFyUGFuZWwobWFnUmVjdCwgc3RhdGUpO1xuXG4gICAgLy8gMy4gUmVuZGVyIEZSQiBEaXNwZXJzaW9uIE9zY2lsbG9zY29wZSAmIFdhdGVyZmFsbCBTcGVjdHJvZ3JhbVxuICAgIHRoaXMuZHJhd09zY2lsbG9zY29wZVBhbmVsKHNjb3BlUmVjdCwgc3RhdGUpO1xuXG4gICAgLy8gNC4gU2NyZWVuLXdpZGUgU3RhcnF1YWtlIE92ZXJsb2FkIEZsYXNoICYgVmlnbmV0dGVcbiAgICBpZiAoc3RhdGUuc3RhcnF1YWtlQWN0aXZlIHx8IHN0YXRlLmZsYXJlRmxhc2ggPiAwLjAxKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiAxMik7XG4gICAgICBjb25zdCBkYW5nZXJBbHBoYSA9XG4gICAgICAgIHN0YXRlLmZsYXJlRmxhc2ggKiAwLjM2ICtcbiAgICAgICAgKHN0YXRlLnN0YXJxdWFrZUFjdGl2ZSA/IChzdGF0ZS5vdmVybG9hZExldmVsIC8gMTAwKSAqIDAuMzIgKiAoMC41NSArIDAuNDUgKiBwdWxzZSkgOiAwKTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGNvbnN0IGVkZ2VHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjUsIGggKiAwLjUsIE1hdGgubWluKHcsIGgpICogMC4yLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzIpO1xuICAgICAgZWRnZUdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI1NSwgNDIsIDEzMywgJHtkYW5nZXJBbHBoYSAqIDAuMjV9KWApO1xuICAgICAgZWRnZUdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKDI1NSwgNDIsIDEzMywgJHtkYW5nZXJBbHBoYX0pYCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZWRnZUdyYWQ7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDUuIEJyZWFrdGhyb3VnaCBDZWxlYnJhdGlvbiBTaGltbWVyXG4gICAgaWYgKHN0YXRlLmJyZWFrdGhyb3VnaEZsYXNoID4gMC4wMSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgwLCAyNDAsIDI1NSwgJHtzdGF0ZS5icmVha3Rocm91Z2hGbGFzaCAqIDAuMjJ9KWA7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd01hZ25ldGFyUGFuZWwocmVjdDogUmVjdCwgc3RhdGU6IFNpbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIFN1YnRsZSBkaWVnZXRpYyBmcmFtZVxuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcmVjdC54LCByZWN0LnksIHJlY3QudywgcmVjdC5oLCAxNCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDgsIDEwLCAyNiwgMC41MiknO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5zdGFycXVha2VBY3RpdmVcbiAgICAgID8gJ3JnYmEoMjU1LCA0MiwgMTMzLCAwLjcpJ1xuICAgICAgOiAncmdiYSgxNTcsIDc4LCAyMjEsIDAuMzUpJztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgY3ggPSByZWN0LnggKyByZWN0LncgKiAwLjU7XG4gICAgY29uc3QgY3kgPSByZWN0LnkgKyByZWN0LmggKiAwLjUyO1xuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHJlY3QudywgcmVjdC5oKTtcbiAgICBjb25zdCBjb3JlUiA9IE1hdGgubWF4KDE4LCBNYXRoLm1pbig0NCwgbWluRGltICogMC4xNDUpKTtcbiAgICBjb25zdCBtYXhPcmJpdFIgPSBNYXRoLm1heChjb3JlUiArIDM0LCBtaW5EaW0gKiAwLjQzKTtcblxuICAgIC8vIEhlYWRlciBsYWJlbCBpbnNpZGUgdmlld3BvcnRcbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyNDNzdERkYnO1xuICAgIGN0eC5maWxsVGV4dCgnTUFHTkVUQVIgLy8gMTBcdTAwQjlcdTIwNzUgR0FVU1MgRkxVWCBGSUVMRCcsIHJlY3QueCArIDEyLCByZWN0LnkgKyAyMCk7XG5cbiAgICAvLyBTdGFuZG9mZiBEYW5nZXIgQXVyYSAoaW5uZXIgd2FycCByaXNrIHpvbmUpXG4gICAgY29uc3Qgd2FycFIgPSBjb3JlUiArIChtYXhPcmJpdFIgLSBjb3JlUikgKiAwLjI4O1xuICAgIGNvbnN0IG9wdFIgPSBjb3JlUiArIChtYXhPcmJpdFIgLSBjb3JlUikgKiAwLjYyO1xuXG4gICAgY29uc3Qgd2FycEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCBjb3JlUiwgY3gsIGN5LCB3YXJwUiAqIDEuMTUpO1xuICAgIHdhcnBHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDQyLCAxMzMsIDAuMjQpJyk7XG4gICAgd2FycEdyYWQuYWRkQ29sb3JTdG9wKDAuNywgJ3JnYmEoMTU3LCA3OCwgMjIxLCAwLjEyKScpO1xuICAgIHdhcnBHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNTcsIDc4LCAyMjEsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHdhcnBHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgd2FycFIgKiAxLjE1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENvbmNlbnRyaWMgc3RhbmRvZmYgZGlzdGFuY2UgZ3VpZGUgcmluZ3NcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDVdKTtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDQyLCAxMzMsIDAuMzUpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHdhcnBSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMjQwLCAyNTUsIDAuMjUpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIG9wdFIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIFR3aXN0ZWQgTWFnbmV0b3NwaGVyaWMgRmx1eCBMb29wcyAoMTAgZGlwb2xlIGFyY2hlcyB3aXRoIGhlbGljYWwgdHdpc3QpXG4gICAgY29uc3QgbG9vcENvdW50ID0gMTA7XG4gICAgY29uc3QgdGlsdCA9IE1hdGguc2luKHN0YXRlLm1hZ25ldGFyQW5nbGUgKiAwLjYpICogMC4zMjtcbiAgICBjb25zdCB0d2lzdEFtb3VudCA9IHN0YXRlLmZsdXhUd2lzdDtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbG9vcENvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHBoaSA9IChpIC8gbG9vcENvdW50KSAqIE1hdGguUEkgKiAyICsgc3RhdGUubWFnbmV0YXJBbmdsZSAqIDAuNDU7XG4gICAgICBjb25zdCBkZXB0aCA9IE1hdGguc2luKHBoaSk7IC8vIC0xLi4xIGZvciAzRCBwcm9qZWN0aW9uIGRlcHRoXG4gICAgICBjb25zdCByZWFjaCA9IGNvcmVSICogKDIuMiArIChpICUgMikgKiAwLjg1KSAqICgwLjg1ICsgMC4xOCAqIE1hdGguY29zKHBoaSkpO1xuICAgICAgY29uc3QgbG9vcENvbG9yID0gc3RhdGUuc3RhcnF1YWtlQWN0aXZlXG4gICAgICAgID8gaSAlIDIgPT09IDBcbiAgICAgICAgICA/ICcjRkYyQTg1J1xuICAgICAgICAgIDogJyNGRkI3MDMnXG4gICAgICAgIDogaSAlIDIgPT09IDBcbiAgICAgICAgICA/ICcjMDBGMEZGJ1xuICAgICAgICAgIDogJyNDNzdERkYnO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgICAgY3R4LnJvdGF0ZSh0aWx0KTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY29uc3Qgc3RlcHMgPSAyODtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IHN0ZXBzOyBzKyspIHtcbiAgICAgICAgY29uc3QgdSA9IHMgLyBzdGVwczsgLy8gMCAobm9ydGggcG9sZSkgLT4gMSAoc291dGggcG9sZSlcbiAgICAgICAgY29uc3QgdGhldGEgPSB1ICogTWF0aC5QSTtcbiAgICAgICAgLy8gRGlwb2xlIHIgPSBSICogc2luXjIodGhldGEpIHdpdGggaGVsaWNhbCBtYWduZXRhciB0d2lzdCFcbiAgICAgICAgY29uc3QgckZpZWxkID0gY29yZVIgKiAwLjgyICsgcmVhY2ggKiBNYXRoLnBvdyhNYXRoLnNpbih0aGV0YSksIDEuNjUpO1xuICAgICAgICBjb25zdCB0d2lzdE9mZnNldCA9IE1hdGguc2luKHRoZXRhICogMikgKiB0d2lzdEFtb3VudCAqIDAuODU7XG4gICAgICAgIGNvbnN0IHByb2pYID0gTWF0aC5jb3MocGhpICsgdHdpc3RPZmZzZXQpICogckZpZWxkICogTWF0aC5zaW4odGhldGEpO1xuICAgICAgICBjb25zdCBwcm9qWSA9IC1NYXRoLmNvcyh0aGV0YSkgKiAoY29yZVIgKiAwLjkgKyByZWFjaCAqIDAuNDIpO1xuICAgICAgICBpZiAocyA9PT0gMCkgY3R4Lm1vdmVUbyhwcm9qWCwgcHJvalkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHJvalgsIHByb2pZKTtcbiAgICAgIH1cblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gbG9vcENvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC4yNCArIChkZXB0aCArIDEpICogMC4yODtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjIgKyAoZGVwdGggKyAxKSAqIDAuODU7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBsb29wQ29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBTdHJlYW1pbmcgZ2xvd2luZyBwbGFzbWEgYmVhZCBhbG9uZyBmbHV4IGxvb3BcbiAgICAgIGNvbnN0IGJlYWRVID0gKHN0YXRlLnRpbWUgKiAoMC40NSArIChpICUgMykgKiAwLjE0KSArIGkgKiAwLjIxKSAlIDE7XG4gICAgICBjb25zdCBiVGhldGEgPSBiZWFkVSAqIE1hdGguUEk7XG4gICAgICBjb25zdCBiciA9IGNvcmVSICogMC44MiArIHJlYWNoICogTWF0aC5wb3coTWF0aC5zaW4oYlRoZXRhKSwgMS42NSk7XG4gICAgICBjb25zdCBiVHdpc3QgPSBNYXRoLnNpbihiVGhldGEgKiAyKSAqIHR3aXN0QW1vdW50ICogMC44NTtcbiAgICAgIGNvbnN0IGJ4ID0gTWF0aC5jb3MocGhpICsgYlR3aXN0KSAqIGJyICogTWF0aC5zaW4oYlRoZXRhKTtcbiAgICAgIGNvbnN0IGJ5ID0gLU1hdGguY29zKGJUaGV0YSkgKiAoY29yZVIgKiAwLjkgKyByZWFjaCAqIDAuNDIpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43NTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYngsIGJ5LCAyLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEF1eGlsaWFyeSBQb3dlciBEdW1wIGV4cGFuZGluZyBjeWFuIHJpbmdcbiAgICBpZiAoc3RhdGUuZHVtcFdhdmUgPiAwLjAxKSB7XG4gICAgICBjb25zdCB3YXZlUiA9IGNvcmVSICsgKDEgLSBzdGF0ZS5kdW1wV2F2ZSkgKiBtYXhPcmJpdFIgKiAxLjQ7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMCwgMjQwLCAyNTUsICR7c3RhdGUuZHVtcFdhdmUgKiAwLjl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMwMEYwRkYnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxODtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCB3YXZlUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBDZW50cmFsIE5ldXRyb24gU3RhciBNYWduZXRhciBDb3JlXG4gICAgY29uc3Qgc3RhckdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3ggLSBjb3JlUiAqIDAuMjUsIGN5IC0gY29yZVIgKiAwLjI1LCBjb3JlUiAqIDAuMSwgY3gsIGN5LCBjb3JlUiAqIDEuNDUpO1xuICAgIHN0YXJHcmFkLmFkZENvbG9yU3RvcCgwLCAnI0ZGRkZGRicpO1xuICAgIHN0YXJHcmFkLmFkZENvbG9yU3RvcCgwLjMyLCBzdGF0ZS5zdGFycXVha2VBY3RpdmUgPyAnI0ZGN0VCNicgOiAnIzgwRjhGRicpO1xuICAgIHN0YXJHcmFkLmFkZENvbG9yU3RvcCgwLjY4LCBzdGF0ZS5zdGFycXVha2VBY3RpdmUgPyAnI0ZGMkE4NScgOiAnIzdCMkNCRicpO1xuICAgIHN0YXJHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNTcsIDc4LCAyMjEsIDApJyk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gc3RhckdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCBjb3JlUiAqIDEuNDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gU29saWQgYnJpZ2h0IGNvcmUgc3BoZXJlXG4gICAgY29uc3QgY29yZVNwaGVyZSA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCAtIGNvcmVSICogMC4yLCBjeSAtIGNvcmVSICogMC4yLCAyLCBjeCwgY3ksIGNvcmVSKTtcbiAgICBjb3JlU3BoZXJlLmFkZENvbG9yU3RvcCgwLCAnI0ZGRkZGRicpO1xuICAgIGNvcmVTcGhlcmUuYWRkQ29sb3JTdG9wKDAuNTUsIHN0YXRlLnN0YXJxdWFrZUFjdGl2ZSA/ICcjRkYyQTg1JyA6ICcjMDBGMEZGJyk7XG4gICAgY29yZVNwaGVyZS5hZGRDb2xvclN0b3AoMSwgJyMzQzA5NkMnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gY29yZVNwaGVyZTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIGNvcmVSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIE1pbGxpbWV0ZXIgY3J1c3QgZnJhY3R1cmUgc3BhcmtzXG4gICAgZm9yIChjb25zdCBzcCBvZiBzdGF0ZS5zcGFya3MpIHtcbiAgICAgIGNvbnN0IHQgPSBzcC5saWZlIC8gc3AubWF4TGlmZTtcbiAgICAgIGNvbnN0IGRpc3QgPSBjb3JlUiAqICgwLjk1ICsgdCAqIDAuODUpO1xuICAgICAgY29uc3Qgc3ggPSBjeCArIE1hdGguY29zKHNwLmFuZ2xlKSAqIGRpc3Q7XG4gICAgICBjb25zdCBzeSA9IGN5ICsgTWF0aC5zaW4oc3AuYW5nbGUpICogZGlzdDtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3AuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxIC0gdDtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHNwLmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3gsIHN5LCBzcC5zaXplICogKDEgLSB0ICogMC41KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gT3JiaXRhbCBQcm9iZSAmIEFjdGl2ZSBTdGFuZG9mZiBSaW5nXG4gICAgY29uc3Qgbm9ybVN0YW5kb2ZmID0gKHN0YXRlLnN0YW5kb2ZmS20gLSA1MDApIC8gNDUwMDtcbiAgICBjb25zdCBwcm9iZU9yYml0UiA9IGNvcmVSICsgMTQgKyBub3JtU3RhbmRvZmYgKiAobWF4T3JiaXRSIC0gY29yZVIgLSAxNCk7XG4gICAgY29uc3QgcHJvYmVBbmdsZSA9IHN0YXRlLnRpbWUgKiAwLjQyIC0gMC42O1xuICAgIGNvbnN0IHB4ID0gY3ggKyBNYXRoLmNvcyhwcm9iZUFuZ2xlKSAqIHByb2JlT3JiaXRSO1xuICAgIGNvbnN0IHB5ID0gY3kgKyBNYXRoLnNpbihwcm9iZUFuZ2xlKSAqIHByb2JlT3JiaXRSO1xuXG4gICAgY29uc3Qgem9uZUNvbG9yID1cbiAgICAgIHN0YXRlLnN0YW5kb2ZmWm9uZSA9PT0gJ1dBUlAgUklTSydcbiAgICAgICAgPyAnI0ZGMkE4NSdcbiAgICAgICAgOiBzdGF0ZS5zdGFuZG9mZlpvbmUgPT09ICdPUFRJTUFMJ1xuICAgICAgICAgID8gJyMwMEYwRkYnXG4gICAgICAgICAgOiAnI0M3N0RGRic7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB6b25lQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjY1O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgcHJvYmVPcmJpdFIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIFByb2JlIHNhdGVsbGl0ZSBpY29uXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKHB4LCBweSk7XG4gICAgY3R4LnJvdGF0ZShwcm9iZUFuZ2xlICsgTWF0aC5QSSAqIDAuNSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGRkZGJztcbiAgICBjdHguc2hhZG93Q29sb3IgPSB6b25lQ29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCAtNik7XG4gICAgY3R4LmxpbmVUbyg1LCA0KTtcbiAgICBjdHgubGluZVRvKC01LCA0KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICAvLyBTb2xhci9yYWRpbyBkaXNoIHdpbmdzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gem9uZUNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKC0xMCwgMSk7XG4gICAgY3R4LmxpbmVUbygxMCwgMSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBCb3R0b20gdGVsZW1ldHJ5IGNhcHRpb24gaW5zaWRlIE1hZ25ldGFyIHZpZXdwb3J0XG4gICAgY29uc3QgZ2F1c3NFeHAgPSBzdGF0ZS5sb2NhbEdhdXNzLnRvRXhwb25lbnRpYWwoMSkucmVwbGFjZSgnKycsICcnKTtcbiAgICBjdHguZm9udCA9ICc0MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gem9uZUNvbG9yO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIGBQUk9CRTogJHtzdGF0ZS5zdGFuZG9mZkttfSBrbSB8ICR7Z2F1c3NFeHB9IEcgKCR7c3RhdGUuc3RhbmRvZmZab25lfSlgLFxuICAgICAgcmVjdC54ICsgMTIsXG4gICAgICByZWN0LnkgKyByZWN0LmggLSAxMFxuICAgICk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3T3NjaWxsb3Njb3BlUGFuZWwocmVjdDogUmVjdCwgc3RhdGU6IFNpbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIE91dGVyIG9zY2lsbG9zY29wZSBmcmFtZVxuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcmVjdC54LCByZWN0LnksIHJlY3QudywgcmVjdC5oLCAxNCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcsIDksIDI0LCAwLjc4KSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLnN0YXJxdWFrZUFjdGl2ZVxuICAgICAgPyAnI0ZGMkE4NSdcbiAgICAgIDogc3RhdGUuaXNMb2NrZWRcbiAgICAgICAgPyAnIzAwRjBGRidcbiAgICAgICAgOiAncmdiYSgwLCAyNDAsIDI1NSwgMC4zNSknO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5jbGlwKCk7XG5cbiAgICBjb25zdCBoZWFkZXJIID0gMjg7XG4gICAgY29uc3QgZm9vdGVyV2F2ZUggPSBNYXRoLm1heCgzOCwgTWF0aC5taW4oNTQsIHJlY3QuaCAqIDAuMjIpKTtcbiAgICBjb25zdCBwbG90TGVmdCA9IHJlY3QueCArIDQ4O1xuICAgIGNvbnN0IHBsb3RSaWdodCA9IHJlY3QueCArIHJlY3QudyAtIDE0O1xuICAgIGNvbnN0IHBsb3RUb3AgPSByZWN0LnkgKyBoZWFkZXJIICsgNjtcbiAgICBjb25zdCBwbG90Qm90dG9tID0gcmVjdC55ICsgcmVjdC5oIC0gZm9vdGVyV2F2ZUggLSAxMjtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDgwLCBwbG90UmlnaHQgLSBwbG90TGVmdCk7XG4gICAgY29uc3QgcGxvdEggPSBNYXRoLm1heCg2MCwgcGxvdEJvdHRvbSAtIHBsb3RUb3ApO1xuXG4gICAgLy8gSGVhZGVyIFRpdGxlXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDBGMEZGJztcbiAgICBjdHguZmlsbFRleHQoJ0ZSQiBESVNQRVJTSU9OIFdBVEVSRkFMTCBTQ09QRScsIHJlY3QueCArIDEyLCByZWN0LnkgKyAyMCk7XG5cbiAgICAvLyBTdGFycXVha2UgT3ZlcmxvYWQgaW5saW5lIGJhciBpbiBoZWFkZXIgcmlnaHQgd2hlbiBhY3RpdmVcbiAgICBpZiAoc3RhdGUuc3RhcnF1YWtlQWN0aXZlIHx8IHN0YXRlLm92ZXJsb2FkTGV2ZWwgPiAxKSB7XG4gICAgICBjb25zdCBiYXJXID0gTWF0aC5taW4oMTUwLCByZWN0LncgKiAwLjM2KTtcbiAgICAgIGNvbnN0IGJhclggPSByZWN0LnggKyByZWN0LncgLSBiYXJXIC0gMTI7XG4gICAgICBjb25zdCBiYXJZID0gcmVjdC55ICsgOTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDQyLCAxMzMsIDAuMjIpJztcbiAgICAgIGN0eC5maWxsUmVjdChiYXJYLCBiYXJZLCBiYXJXLCAxMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRjJBODUnO1xuICAgICAgY3R4LmZpbGxSZWN0KGJhclgsIGJhclksIGJhclcgKiAoc3RhdGUub3ZlcmxvYWRMZXZlbCAvIDEwMCksIDEyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRkYyQTg1JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LnN0cm9rZVJlY3QoYmFyWCwgYmFyWSwgYmFyVywgMTIpO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgY3R4LmZpbGxUZXh0KGBTVVJHRSAke01hdGgucm91bmQoc3RhdGUub3ZlcmxvYWRMZXZlbCl9JWAsIGJhclggKyA2LCBiYXJZICsgMTApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZm9udCA9ICc0MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5pc0xvY2tlZCA/ICcjMDBGMEZGJyA6ICcjOUFCNEQwJztcbiAgICAgIGNvbnN0IGxvY2tUZXh0ID0gYExPQ0sgJHtNYXRoLnJvdW5kKHN0YXRlLmxvY2tRdWFsaXR5ICogMTAwKX0lYDtcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxvY2tUZXh0KS53aWR0aDtcbiAgICAgIGN0eC5maWxsVGV4dChsb2NrVGV4dCwgcmVjdC54ICsgcmVjdC53IC0gdHcgLSAxMiwgcmVjdC55ICsgMjApO1xuICAgIH1cblxuICAgIC8vIE9zY2lsbG9zY29wZSBncmlkICYgTUh6IGxhYmVsc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDAsIDI0MCwgMjU1LCAwLjEyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgZnJlcVRpY2tzID0gWzE0MDAsIDExNTAsIDkwMCwgNjUwLCA0MDBdO1xuICAgIGN0eC5mb250ID0gJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzdFOTlCOCc7XG5cbiAgICBmcmVxVGlja3MuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB5ID0gcGxvdFRvcCArIChpZHggLyAoZnJlcVRpY2tzLmxlbmd0aCAtIDEpKSAqIHBsb3RIO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwbG90TGVmdCwgeSk7XG4gICAgICBjdHgubGluZVRvKHBsb3RSaWdodCwgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZmlsbFRleHQoYCR7Zn1gLCByZWN0LnggKyAxMCwgeSArIDMpO1xuICAgIH0pO1xuXG4gICAgZm9yIChsZXQgYyA9IDA7IGMgPD0gNjsgYysrKSB7XG4gICAgICBjb25zdCB4ID0gcGxvdExlZnQgKyAoYyAvIDYpICogcGxvdFc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHBsb3RUb3ApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBwbG90Qm90dG9tKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBIZWxwZXI6IE1hcCBmcmVxdWVuY3kgKDQwMC4uMTQwMCBNSHopIHRvIFkgaW4gcGxvdFxuICAgIGNvbnN0IGZyZXFUb1kgPSAoZjogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBub3JtID0gKDE0MDAgLSBmKSAvIDEwMDA7XG4gICAgICByZXR1cm4gcGxvdFRvcCArIE1hdGgubWF4KDAsIE1hdGgubWluKDEsIG5vcm0pKSAqIHBsb3RIO1xuICAgIH07XG5cbiAgICAvLyBIZWxwZXI6IERpc3BlcnNpb24gY3VydmUgWChmLCBjZW50ZXJGcmVxLCBkbSlcbiAgICAvLyBIaWdoIGZyZXF1ZW5jaWVzIGFycml2ZSBlYXJsaWVyIChsZWZ0KSwgbG93ZXIgZnJlcXVlbmNpZXMgbGFnIChyaWdodCkgcHJvcG9ydGlvbmFsIHRvIERNIVxuICAgIGNvbnN0IGRpc3BlcnNpb25YID0gKGY6IG51bWJlciwgY2VudGVyRnJlcTogbnVtYmVyLCBkbTogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBhbmNob3JOb3JtID0gMC4xNiArICgoY2VudGVyRnJlcSAtIDQwMCkgLyAxMDAwKSAqIDAuMzQ7XG4gICAgICBjb25zdCBkZWxheUZhY3RvciA9IE1hdGgucG93KDQwMCAvIE1hdGgubWF4KDM4MCwgZiksIDEuNjUpIC0gTWF0aC5wb3coNDAwIC8gMTQwMCwgMS42NSk7XG4gICAgICBjb25zdCBkbU5vcm0gPSAoZG0gLyA5MDApICogMC40NjtcbiAgICAgIGNvbnN0IHhOb3JtID0gTWF0aC5taW4oMC45NiwgTWF0aC5tYXgoMC4wNCwgYW5jaG9yTm9ybSArIGRlbGF5RmFjdG9yICogZG1Ob3JtKSk7XG4gICAgICByZXR1cm4gcGxvdExlZnQgKyB4Tm9ybSAqIHBsb3RXO1xuICAgIH07XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGNvc21pYyBzdGF0aWMgZ3JhaW4gaW5zaWRlIHNwZWN0cm9ncmFtXG4gICAgY29uc3Qgc3RhdGljQW10ID0gTWF0aC5tYXgoMTAsIE1hdGgucm91bmQoKDEuNDUgLSBzdGF0ZS5zaWduYWxDbGFyaXR5KSAqIDQwKSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE5OSwgMTI1LCAyNTUsIDAuMTYpJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0YXRpY0FtdDsgaSsrKSB7XG4gICAgICBjb25zdCByeCA9IHBsb3RMZWZ0ICsgKChNYXRoLnNpbihpICogMTIuOTg5OCArIHN0YXRlLnRpbWUgKiAxOCkgKiA0Mzc1OC41NDUzKSAlIDEgKyAxKSAlIDEgKiBwbG90VztcbiAgICAgIGNvbnN0IHJ5ID0gcGxvdFRvcCArICgoTWF0aC5zaW4oaSAqIDc4LjIzMyArIHN0YXRlLnRpbWUgKiAyMykgKiAyNDYzNC42MzQ1KSAlIDEgKyAxKSAlIDEgKiBwbG90SDtcbiAgICAgIGN0eC5maWxsUmVjdChyeCwgcnksIDIsIDIpO1xuICAgIH1cblxuICAgIC8vIFdhdGVyZmFsbCBlY2hvIHRyYWlscyBmcm9tIHJlY2VudCBGUkIgc2xpY2VzXG4gICAgY29uc3QgdHJhaWxDb3VudCA9IE1hdGgubWluKDE0LCBzdGF0ZS53YXRlcmZhbGwubGVuZ3RoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRyYWlsQ291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgc2xpY2UgPSBzdGF0ZS53YXRlcmZhbGxbc3RhdGUud2F0ZXJmYWxsLmxlbmd0aCAtIDEgLSBpICogNF07XG4gICAgICBpZiAoIXNsaWNlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGFnZUFscGhhID0gKDEgLSBpIC8gdHJhaWxDb3VudCkgKiAwLjE2O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgZiA9IDE0MDA7IGYgPj0gNDAwOyBmIC09IDUwKSB7XG4gICAgICAgIGNvbnN0IHggPSBkaXNwZXJzaW9uWChmLCBzbGljZS50YXJnZXRGcmVxLCBzbGljZS50YXJnZXRETSkgKyBpICogMS40O1xuICAgICAgICBjb25zdCB5ID0gZnJlcVRvWShmKTtcbiAgICAgICAgaWYgKGYgPT09IDE0MDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHNsaWNlLmZsYXJlXG4gICAgICAgID8gYHJnYmEoMjU1LCA0MiwgMTMzLCAke2FnZUFscGhhICogMS42fSlgXG4gICAgICAgIDogYHJnYmEoMTU3LCA3OCwgMjIxLCAke2FnZUFscGhhfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gMS4gSU5DT01JTkcgRlJCIERJU1BFUlNJT04gU1dFRVAgQ1VSVkUgKEVsZWN0cmljIFZpb2xldClcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBmID0gMTQwMDsgZiA+PSA0MDA7IGYgLT0gMjApIHtcbiAgICAgIGNvbnN0IHggPSBkaXNwZXJzaW9uWChmLCBzdGF0ZS50YXJnZXRGcmVxLCBzdGF0ZS50YXJnZXRETSk7XG4gICAgICBjb25zdCB5ID0gZnJlcVRvWShmKTtcbiAgICAgIGlmIChmID09PSAxNDAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5zdGFycXVha2VBY3RpdmUgPyAnI0ZGMkE4NScgOiAnI0M3N0RGRic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQuMjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBzdGF0ZS5zdGFycXVha2VBY3RpdmUgPyAnI0ZGMkE4NScgOiAnIzlENEVERCc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBCcmlnaHQgcGVhay1mcmVxdWVuY3kgYmVhY29uIG9uIHRoZSBpbmNvbWluZyBGUkIgY3VydmVcbiAgICBjb25zdCB0YXJnZXRQZWFrWCA9IGRpc3BlcnNpb25YKHN0YXRlLnRhcmdldEZyZXEsIHN0YXRlLnRhcmdldEZyZXEsIHN0YXRlLnRhcmdldERNKTtcbiAgICBjb25zdCB0YXJnZXRQZWFrWSA9IGZyZXFUb1koc3RhdGUudGFyZ2V0RnJlcSk7XG4gICAgY29uc3QgYmVhY29uUiA9IDYgKyAyLjUgKiBNYXRoLnNpbihzdGF0ZS50aW1lICogNyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGRkZGJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0YXJnZXRQZWFrWCwgdGFyZ2V0UGVha1ksIGJlYWNvblIgKiAwLjU1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5zdGFycXVha2VBY3RpdmUgPyAnI0ZGMkE4NScgOiAnI0M3N0RGRic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmModGFyZ2V0UGVha1gsIHRhcmdldFBlYWtZLCBiZWFjb25SLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAyLiBQTEFZRVIgVFVOSU5HIERJU1BFUlNJT04gQ1VSVkUgKEdsb3dpbmcgQ3lhbilcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBmID0gMTQwMDsgZiA+PSA0MDA7IGYgLT0gMjApIHtcbiAgICAgIGNvbnN0IHggPSBkaXNwZXJzaW9uWChmLCBzdGF0ZS5wbGF5ZXJGcmVxLCBzdGF0ZS5wbGF5ZXJETSk7XG4gICAgICBjb25zdCB5ID0gZnJlcVRvWShmKTtcbiAgICAgIGlmIChmID09PSAxNDAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc2V0TGluZURhc2goc3RhdGUuaXNMb2NrZWQgPyBbXSA6IFs3LCA1XSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwMEYwRkYnO1xuICAgIGN0eC5saW5lV2lkdGggPSBzdGF0ZS5pc0xvY2tlZCA/IDMuNSA6IDIuNjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSAnIzAwRjBGRic7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBzdGF0ZS5pc0xvY2tlZCA/IDIwIDogMTA7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBQbGF5ZXIgRnJlcXVlbmN5IHJldGljbGUgY3Jvc3NoYWlyXG4gICAgY29uc3QgcGxheWVyUGVha1ggPSBkaXNwZXJzaW9uWChzdGF0ZS5wbGF5ZXJGcmVxLCBzdGF0ZS5wbGF5ZXJGcmVxLCBzdGF0ZS5wbGF5ZXJETSk7XG4gICAgY29uc3QgcGxheWVyUGVha1kgPSBmcmVxVG9ZKHN0YXRlLnBsYXllckZyZXEpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMDBGMEZGJztcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHBsYXllclBlYWtYLCBwbGF5ZXJQZWFrWSwgMTAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocGxheWVyUGVha1ggLSAxNSwgcGxheWVyUGVha1kpO1xuICAgIGN0eC5saW5lVG8ocGxheWVyUGVha1ggKyAxNSwgcGxheWVyUGVha1kpO1xuICAgIGN0eC5tb3ZlVG8ocGxheWVyUGVha1gsIHBsYXllclBlYWtZIC0gMTUpO1xuICAgIGN0eC5saW5lVG8ocGxheWVyUGVha1gsIHBsYXllclBlYWtZICsgMTUpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gTGVnZW5kIHBpbGxzIGluIGJvdHRvbS1yaWdodCBvZiBwbG90XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjQzc3REZGJztcbiAgICBjdHguZmlsbFRleHQoJ1x1MjVDRiBJTkNPTUlORyBGUkInLCBwbG90TGVmdCArIDYsIHBsb3RCb3R0b20gLSA2KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwMEYwRkYnO1xuICAgIGN0eC5maWxsVGV4dCgnXHUyNUNFIFlPVVIgVFVORVInLCBwbG90TGVmdCArIDEwOCwgcGxvdEJvdHRvbSAtIDYpO1xuXG4gICAgLy8gMy4gUkVBTC1USU1FIFJBRElPIFBVTFNFIFdBVkVGT1JNIFNUUklQIChib3R0b20gb2Ygb3NjaWxsb3Njb3BlKVxuICAgIGNvbnN0IHdhdmVUb3AgPSBwbG90Qm90dG9tICsgODtcbiAgICBjb25zdCB3YXZlTWlkWSA9IHdhdmVUb3AgKyBmb290ZXJXYXZlSCAqIDAuNTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMCwgMjQwLCAyNTUsIDAuMDUpJztcbiAgICBjdHguZmlsbFJlY3QocGxvdExlZnQsIHdhdmVUb3AsIHBsb3RXLCBmb290ZXJXYXZlSCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMjQwLCAyNTUsIDAuMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2VSZWN0KHBsb3RMZWZ0LCB3YXZlVG9wLCBwbG90VywgZm9vdGVyV2F2ZUgpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3Qgc2FtcGxlcyA9IDgwO1xuICAgIGNvbnN0IGFtcEJhc2UgPSBmb290ZXJXYXZlSCAqIDAuMzY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2FtcGxlczsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gaSAvIHNhbXBsZXM7XG4gICAgICBjb25zdCB4ID0gcGxvdExlZnQgKyB1ICogcGxvdFc7XG4gICAgICBjb25zdCBlbnYgPSBNYXRoLmV4cCgtTWF0aC5wb3coKHUgLSAwLjUpICogNC41LCAyKSk7XG4gICAgICBjb25zdCBjbGVhblNpZ25hbCA9XG4gICAgICAgIE1hdGguc2luKHUgKiAyOCAtIHN0YXRlLnRpbWUgKiAxNCkgKiBhbXBCYXNlICogZW52ICogKDAuMzUgKyAwLjY1ICogc3RhdGUubG9ja1F1YWxpdHkpO1xuICAgICAgY29uc3Qgaml0dGVyID1cbiAgICAgICAgTWF0aC5zaW4odSAqIDkxICsgc3RhdGUudGltZSAqIDM1KSAqXG4gICAgICAgIGFtcEJhc2UgKlxuICAgICAgICAwLjQ1ICpcbiAgICAgICAgKDEgLSBzdGF0ZS5sb2NrUXVhbGl0eSAqIDAuODIpO1xuICAgICAgY29uc3QgZmxhcmVTcGlrZSA9IHN0YXRlLnN0YXJxdWFrZUFjdGl2ZVxuICAgICAgICA/IE1hdGguc2luKHUgKiAxMzAgKyBzdGF0ZS50aW1lICogNjApICogYW1wQmFzZSAqIDAuNDVcbiAgICAgICAgOiAwO1xuICAgICAgY29uc3QgeSA9IHdhdmVNaWRZICsgY2xlYW5TaWduYWwgKyBqaXR0ZXIgKyBmbGFyZVNwaWtlO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLnN0YXJxdWFrZUFjdGl2ZVxuICAgICAgPyAnI0ZGMkE4NSdcbiAgICAgIDogc3RhdGUuaXNMb2NrZWRcbiAgICAgICAgPyAnIzAwRjBGRidcbiAgICAgICAgOiAnIzlENEVERCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gc3RhdGUuaXNMb2NrZWQgPyAnIzAwRjBGRicgOiAnIzlENEVERCc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSA4O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY3R4LmZvbnQgPSAnNDAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjN0U5OUI4JztcbiAgICBjdHguZmlsbFRleHQoJ1BVTFNFJywgcmVjdC54ICsgOCwgd2F2ZU1pZFkgKyAzKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgQlJFQUtUSFJPVUdIUyB9IGZyb20gJy4vZWR1Y2F0aW9uJztcbmltcG9ydCB7IEJyZWFrdGhyb3VnaCwgQ29uY2VwdElkLCBTYXZlRGF0YSwgU2ltU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBsb2NrQWNxdWlyZWQ6ICgpID0+IHZvaWQ7XG4gIHN0YXJxdWFrZVN0YXJ0OiAoKSA9PiB2b2lkO1xuICBwb3dlckR1bXA6ICh2ZW50ZWRBbW91bnQ6IG51bWJlcikgPT4gdm9pZDtcbiAgb3ZlcmxvYWRUcmlwOiAobGl2ZXNSZW1haW5pbmc6IG51bWJlcikgPT4gdm9pZDtcbiAgYnJlYWt0aHJvdWdoVW5sb2NrZWQ6IChidDogQnJlYWt0aHJvdWdoLCBpc05ldzogYm9vbGVhbikgPT4gdm9pZDtcbiAgY29uY2VwdFRyaWdnZXI6IChpZDogQ29uY2VwdElkKSA9PiB2b2lkO1xuICB2aWN0b3J5OiAoKSA9PiB2b2lkO1xuICBnYW1lb3ZlcjogKCkgPT4gdm9pZDtcbiAgYmFubmVyOiAodGV4dDogc3RyaW5nLCBkYW5nZXI/OiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5jb25zdCBXQVRFUkZBTExfTUFYX1NMSUNFUyA9IDcyO1xuY29uc3QgV0FURVJGQUxMX1NBTVBMRV9JTlRFUlZBTCA9IDAuMDg1O1xuXG5leHBvcnQgY2xhc3MgTWFnbmV0YXJTaW11bGF0aW9uIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFNpbUV2ZW50cz4ge1xuICBwdWJsaWMgc3RhdGU6IFNpbVN0YXRlO1xuICBwcml2YXRlIHdhdGVyZmFsbEFjY3VtID0gMDtcbiAgcHJpdmF0ZSB3YXNMb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzdGFuZG9mZlRvdWNoZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihzYXZlZD86IFBhcnRpYWw8U2F2ZURhdGE+KSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoc2F2ZWQpO1xuICAgIHRoaXMuc2VlZFdhdGVyZmFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsU3RhdGUoc2F2ZWQ/OiBQYXJ0aWFsPFNhdmVEYXRhPik6IFNpbVN0YXRlIHtcbiAgICBjb25zdCBmaXJzdCA9IEJSRUFLVEhST1VHSFNbMF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHBhdXNlZDogZmFsc2UsXG4gICAgICB0aW1lOiAwLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShzYXZlZD8uaGlnaFNjb3JlKSA/IChzYXZlZCEuaGlnaFNjb3JlIGFzIG51bWJlcikgOiAwLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBtYXhMaXZlczogMyxcbiAgICAgIHNpZ25hbHNEZWNvZGVkOiAwLFxuICAgICAgY3VycmVudFN0YWdlSW5kZXg6IDAsXG5cbiAgICAgIHBsYXllckZyZXE6IDY4MCxcbiAgICAgIHBsYXllckRNOiA1MDAsXG4gICAgICBzdGFuZG9mZkttOiAyMjAwLFxuXG4gICAgICB0YXJnZXRGcmVxOiBmaXJzdC5zaWduYWxGcmVxLFxuICAgICAgdGFyZ2V0RE06IGZpcnN0LnNpZ25hbERNLFxuICAgICAgYmFzZVRhcmdldEZyZXE6IGZpcnN0LnNpZ25hbEZyZXEsXG4gICAgICBiYXNlVGFyZ2V0RE06IGZpcnN0LnNpZ25hbERNLFxuICAgICAgZHJpZnRQaGFzZTogMCxcbiAgICAgIGRyaWZ0QWN0aXZlOiBmYWxzZSxcblxuICAgICAgZnJlcU1hdGNoOiAwLFxuICAgICAgZG1NYXRjaDogMCxcbiAgICAgIGxvY2tRdWFsaXR5OiAwLFxuICAgICAgaXNMb2NrZWQ6IGZhbHNlLFxuICAgICAgZGVjb2RlUHJvZ3Jlc3M6IDAsXG4gICAgICBzaWduYWxDbGFyaXR5OiAxLjAsXG4gICAgICBsb2NhbEdhdXNzOiAxLjBlMTMsXG4gICAgICBzdGFuZG9mZlpvbmU6ICdPUFRJTUFMJyxcblxuICAgICAgc3RhcnF1YWtlQWN0aXZlOiBmYWxzZSxcbiAgICAgIHN0YXJxdWFrZVRpbWVyOiAwLFxuICAgICAgbmV4dFN0YXJxdWFrZUluOiAxNCxcbiAgICAgIG92ZXJsb2FkTGV2ZWw6IDAsXG4gICAgICBmbGFyZUZsYXNoOiAwLFxuICAgICAgZHVtcFdhdmU6IDAsXG4gICAgICBicmVha3Rocm91Z2hGbGFzaDogMCxcbiAgICAgIG1hZ25ldGFyQW5nbGU6IDAsXG4gICAgICBmbHV4VHdpc3Q6IDAuMzUsXG5cbiAgICAgIHdhdGVyZmFsbDogW10sXG4gICAgICBzcGFya3M6IFtdLFxuXG4gICAgICB1bmxvY2tlZEJyZWFrdGhyb3VnaElkczogQXJyYXkuaXNBcnJheShzYXZlZD8udW5sb2NrZWRCcmVha3Rocm91Z2hJZHMpXG4gICAgICAgID8gWy4uLnNhdmVkIS51bmxvY2tlZEJyZWFrdGhyb3VnaElkc11cbiAgICAgICAgOiBbXSxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShzYXZlZD8uc2VlbkNvbmNlcHRzKSA/IFsuLi5zYXZlZCEuc2VlbkNvbmNlcHRzXSA6IFtdLFxuICAgICAgaGFzVW5yZWFkTG9nOiBmYWxzZSxcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiBmYWxzZSxcbiAgICAgIHR1dG9yaWFsU3RlcDogMCxcbiAgICAgIGFjdGl2ZUNvbmNlcHQ6IG51bGwsXG4gICAgICB2aWN0b3J5U2hvd246IGZhbHNlLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNlZWRXYXRlcmZhbGwoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS53YXRlcmZhbGwgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IFdBVEVSRkFMTF9NQVhfU0xJQ0VTOyBpKyspIHtcbiAgICAgIHRoaXMuc3RhdGUud2F0ZXJmYWxsLnB1c2goe1xuICAgICAgICB0aW1lOiAtKChXQVRFUkZBTExfTUFYX1NMSUNFUyAtIGkpICogV0FURVJGQUxMX1NBTVBMRV9JTlRFUlZBTCksXG4gICAgICAgIHRhcmdldEZyZXE6IHRoaXMuc3RhdGUudGFyZ2V0RnJlcSxcbiAgICAgICAgdGFyZ2V0RE06IHRoaXMuc3RhdGUudGFyZ2V0RE0sXG4gICAgICAgIGludGVuc2l0eTogMC40NSArIDAuMzUgKiBNYXRoLnNpbihpICogMC4zNSksXG4gICAgICAgIGZsYXJlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHN0YXJ0TmV3UnVuKHNob3dUdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIHMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHMucGF1c2VkID0gZmFsc2U7XG4gICAgcy5zY29yZSA9IDA7XG4gICAgcy5saXZlcyA9IHMubWF4TGl2ZXM7XG4gICAgcy5zaWduYWxzRGVjb2RlZCA9IDA7XG4gICAgcy5jdXJyZW50U3RhZ2VJbmRleCA9IDA7XG4gICAgcy5kZWNvZGVQcm9ncmVzcyA9IDA7XG4gICAgcy5zdGFycXVha2VBY3RpdmUgPSBmYWxzZTtcbiAgICBzLm92ZXJsb2FkTGV2ZWwgPSAwO1xuICAgIHMuZmxhcmVGbGFzaCA9IDA7XG4gICAgcy5kdW1wV2F2ZSA9IDA7XG4gICAgcy5icmVha3Rocm91Z2hGbGFzaCA9IDA7XG4gICAgcy5uZXh0U3RhcnF1YWtlSW4gPSAxNTtcbiAgICBzLnN0YW5kb2ZmS20gPSAyMjAwO1xuICAgIHMudmljdG9yeVNob3duID0gZmFsc2U7XG4gICAgdGhpcy53YXNMb2NrZWQgPSBmYWxzZTtcblxuICAgIHRoaXMubG9hZFN0YWdlKDAsIGZhbHNlKTtcblxuICAgIC8vIE9mZnNldCBwbGF5ZXIgc2xpZGVycyBzbGlnaHRseSBmcm9tIHRhcmdldCBzbyBwbGF5ZXIgYWN0aXZlbHkgdHVuZXMgdGhlbVxuICAgIHMucGxheWVyRnJlcSA9IE1hdGgubWF4KDQ2MCwgTWF0aC5taW4oMTM0MCwgcy50YXJnZXRGcmVxIC0gMTgwKSk7XG4gICAgcy5wbGF5ZXJETSA9IE1hdGgubWF4KDE1MCwgTWF0aC5taW4oODUwLCBzLnRhcmdldERNICsgMTYwKSk7XG5cbiAgICBpZiAoc2hvd1R1dG9yaWFsKSB7XG4gICAgICBzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB9IGVsc2Uge1xuICAgICAgcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVN0YW5kb2ZmTWV0cmljcygpO1xuICAgIHRoaXMudXBkYXRlTG9ja01ldHJpY3MoKTtcbiAgfVxuXG4gIGxvYWRTdGFnZShpbmRleDogbnVtYmVyLCB0cmlnZ2VyQ29uY2VwdHMgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgcy5jdXJyZW50U3RhZ2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGJ0ID0gQlJFQUtUSFJPVUdIU1tpbmRleCAlIEJSRUFLVEhST1VHSFMubGVuZ3RoXTtcbiAgICBjb25zdCBsb29wVGllciA9IE1hdGguZmxvb3IoaW5kZXggLyBCUkVBS1RIUk9VR0hTLmxlbmd0aCk7XG5cbiAgICBzLmJhc2VUYXJnZXRGcmVxID0gYnQuc2lnbmFsRnJlcTtcbiAgICBzLmJhc2VUYXJnZXRETSA9IGJ0LnNpZ25hbERNO1xuICAgIHMudGFyZ2V0RnJlcSA9IGJ0LnNpZ25hbEZyZXE7XG4gICAgcy50YXJnZXRETSA9IGJ0LnNpZ25hbERNO1xuICAgIHMuZHJpZnRQaGFzZSA9IDA7XG4gICAgcy5kcmlmdEFjdGl2ZSA9IGJ0LmRyaWZ0UmFuZ2UgPiAwIHx8IGxvb3BUaWVyID4gMDtcbiAgICBzLmRlY29kZVByb2dyZXNzID0gMDtcblxuICAgIGlmICh0cmlnZ2VyQ29uY2VwdHMpIHtcbiAgICAgIGlmIChzLmRyaWZ0QWN0aXZlICYmICFzLnNlZW5Db25jZXB0cy5pbmNsdWRlcygnZmlyc3RfZHJpZnQnKSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCdmaXJzdF9kcmlmdCcpO1xuICAgICAgfSBlbHNlIGlmIChpbmRleCA+PSAyICYmICFzLnNlZW5Db25jZXB0cy5pbmNsdWRlcygnZmlyc3Rfc3RhbmRvZmYnKSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCdmaXJzdF9zdGFuZG9mZicpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGdldEN1cnJlbnRCcmVha3Rocm91Z2goKTogQnJlYWt0aHJvdWdoIHtcbiAgICByZXR1cm4gQlJFQUtUSFJPVUdIU1t0aGlzLnN0YXRlLmN1cnJlbnRTdGFnZUluZGV4ICUgQlJFQUtUSFJPVUdIUy5sZW5ndGhdO1xuICB9XG5cbiAgc2V0UGxheWVyRnJlcShmcmVxOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnBsYXllckZyZXEgPSBNYXRoLm1heCg0MDAsIE1hdGgubWluKDE0MDAsIGZyZXEpKTtcbiAgICB0aGlzLnVwZGF0ZUxvY2tNZXRyaWNzKCk7XG4gIH1cblxuICBzZXRQbGF5ZXJETShkbTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXJETSA9IE1hdGgubWF4KDEwMCwgTWF0aC5taW4oOTAwLCBkbSkpO1xuICAgIHRoaXMudXBkYXRlTG9ja01ldHJpY3MoKTtcbiAgfVxuXG4gIHNldFN0YW5kb2ZmS20oa206IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5leHRLbSA9IE1hdGgubWF4KDUwMCwgTWF0aC5taW4oNTAwMCwga20pKTtcbiAgICBjb25zdCBjaGFuZ2VkID0gTWF0aC5hYnMobmV4dEttIC0gdGhpcy5zdGF0ZS5zdGFuZG9mZkttKSA+PSAxO1xuICAgIHRoaXMuc3RhdGUuc3RhbmRvZmZLbSA9IG5leHRLbTtcbiAgICB0aGlzLnVwZGF0ZVN0YW5kb2ZmTWV0cmljcygpO1xuICAgIGlmIChjaGFuZ2VkICYmICF0aGlzLnN0YW5kb2ZmVG91Y2hlZCAmJiB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnN0YXRlLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICB0aGlzLnN0YW5kb2ZmVG91Y2hlZCA9IHRydWU7XG4gICAgICBpZiAoIXRoaXMuc3RhdGUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdmaXJzdF9zdGFuZG9mZicpKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ2ZpcnN0X3N0YW5kb2ZmJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlckNvbmNlcHQoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmIChzLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhpZCkpIHJldHVybjtcbiAgICBzLnNlZW5Db25jZXB0cy5wdXNoKGlkKTtcbiAgICBzLmFjdGl2ZUNvbmNlcHQgPSBpZDtcbiAgICBzLnBhdXNlZCA9IHRydWU7XG4gICAgdGhpcy5lbWl0KCdjb25jZXB0VHJpZ2dlcicsIGlkKTtcbiAgfVxuXG4gIGRpc21pc3NDb25jZXB0KCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIHMuYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgaWYgKCFzLnR1dG9yaWFsQWN0aXZlICYmIHMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHMucGF1c2VkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlclN0YXJxdWFrZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAocy5zdGFycXVha2VBY3RpdmUgfHwgcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHMuc3RhcnF1YWtlQWN0aXZlID0gdHJ1ZTtcbiAgICBzLnN0YXJxdWFrZVRpbWVyID0gMDtcbiAgICBzLm92ZXJsb2FkTGV2ZWwgPSBNYXRoLm1heChzLm92ZXJsb2FkTGV2ZWwsIDE0KTtcbiAgICBzLmZsYXJlRmxhc2ggPSAxLjA7XG4gICAgcy5mbHV4VHdpc3QgPSAxLjA7XG5cbiAgICAvLyBTcGF3biBjcnVzdCBmcmFjdHVyZSBzcGFya3NcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIHMuc3BhcmtzLnB1c2goe1xuICAgICAgICBhbmdsZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjYgKyBNYXRoLnJhbmRvbSgpICogMC43LFxuICAgICAgICBzaXplOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogNC41LFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAnI0ZGMkE4NScgOiAnIzAwRjBGRicsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3N0YXJxdWFrZVN0YXJ0Jyk7XG4gICAgdGhpcy5lbWl0KCdiYW5uZXInLCAnU1RBUlFVQUtFIEZMQVJFISBISVQgQVVYIFBPV0VSIERVTVAhJywgdHJ1ZSk7XG5cbiAgICBpZiAoIXMuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdmaXJzdF9zdGFycXVha2UnKSkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnZmlyc3Rfc3RhcnF1YWtlJyk7XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlclBvd2VyRHVtcCgpOiBib29sZWFuIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAocy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHZlbnRlZCA9IHMub3ZlcmxvYWRMZXZlbDtcbiAgICBzLmR1bXBXYXZlID0gMS4wO1xuXG4gICAgaWYgKHMuc3RhcnF1YWtlQWN0aXZlIHx8IHZlbnRlZCA+IDUpIHtcbiAgICAgIHMuc3RhcnF1YWtlQWN0aXZlID0gZmFsc2U7XG4gICAgICBzLm92ZXJsb2FkTGV2ZWwgPSAwO1xuICAgICAgcy5mbGFyZUZsYXNoID0gMDtcbiAgICAgIHMubmV4dFN0YXJxdWFrZUluID0gTWF0aC5tYXgoMTEsIDIwIC0gcy5zaWduYWxzRGVjb2RlZCAqIDEuMSk7XG4gICAgICBjb25zdCBib251cyA9IE1hdGgucm91bmQoMTIwICsgdmVudGVkICogMi41KTtcbiAgICAgIHMuc2NvcmUgKz0gYm9udXM7XG4gICAgICBpZiAocy5zY29yZSA+IHMuaGlnaFNjb3JlKSBzLmhpZ2hTY29yZSA9IHMuc2NvcmU7XG4gICAgICB0aGlzLmVtaXQoJ3Bvd2VyRHVtcCcsIHZlbnRlZCk7XG4gICAgICB0aGlzLmVtaXQoJ2Jhbm5lcicsIGBBVVggUE9XRVIgRFVNUEVEISArJHtib251c30gU1RBQklMSVRZYCwgZmFsc2UpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLy8gRXZlbiBpZiBwcmVzc2VkIHByZWVtcHRpdmVseSwgdHJpZ2dlciBhIG1pbm9yIHNhZmUgZGlzY2hhcmdlIHZpc3VhbFxuICAgIHRoaXMuZW1pdCgncG93ZXJEdW1wJywgMCk7XG4gICAgdGhpcy5lbWl0KCdiYW5uZXInLCAnQ0FQQUNJVE9SUyBWRU5URUQgXHUyMDE0IFNDT1BFIE5PTUlOQUwnLCBmYWxzZSk7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdGFuZG9mZk1ldHJpY3MoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgLy8gRGlwb2xlIGZhbGxvZmYgc2NhbGVkIGZvciBkcmFtYXRpYyBlZHVjYXRpb25hbCByZWFkb3V0czpcbiAgICAvLyBTdXJmYWNlID0gMTBeMTUgRzsgYXQgNTAwIGttID0gfjRlMTQgRzsgYXQgMjIwMCBrbSA9IH4xZTEzIEc7IGF0IDUwMDAga20gPSB+OGUxMSBHXG4gICAgY29uc3QgcmF0aW8gPSA1MDAgLyBzLnN0YW5kb2ZmS207XG4gICAgcy5sb2NhbEdhdXNzID0gNC4wZTE0ICogTWF0aC5wb3cocmF0aW8sIDIuMyk7XG5cbiAgICAvLyBDbG9zZXIgb3JiaXQgPT4gY2xlYXJlciBzaWduYWwgKDEuNHggYXQgNTAwa20sIDEuMHggYXQgMjIwMGttLCAwLjU1eCBhdCA1MDAwa20pXG4gICAgY29uc3Qgbm9ybSA9IChzLnN0YW5kb2ZmS20gLSA1MDApIC8gNDUwMDsgLy8gMCAoY2xvc2UpIC4uIDEgKGZhcilcbiAgICBzLnNpZ25hbENsYXJpdHkgPSAxLjQyIC0gbm9ybSAqIDAuODU7XG5cbiAgICBpZiAocy5zdGFuZG9mZkttIDwgMTM1MCkge1xuICAgICAgcy5zdGFuZG9mZlpvbmUgPSAnV0FSUCBSSVNLJztcbiAgICB9IGVsc2UgaWYgKHMuc3RhbmRvZmZLbSA8PSAzMTAwKSB7XG4gICAgICBzLnN0YW5kb2ZmWm9uZSA9ICdPUFRJTUFMJztcbiAgICB9IGVsc2Uge1xuICAgICAgcy5zdGFuZG9mZlpvbmUgPSAnU0FGRSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVMb2NrTWV0cmljcygpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBmcmVxRXJyID0gTWF0aC5hYnMocy5wbGF5ZXJGcmVxIC0gcy50YXJnZXRGcmVxKTtcbiAgICBjb25zdCBkbUVyciA9IE1hdGguYWJzKHMucGxheWVyRE0gLSBzLnRhcmdldERNKTtcblxuICAgIC8vIEZvcmdpdmluZyBLLTEyIHR1bmluZyB3aW5kb3dzXG4gICAgcy5mcmVxTWF0Y2ggPSBNYXRoLm1heCgwLCAxIC0gZnJlcUVyciAvIDE0NSk7XG4gICAgcy5kbU1hdGNoID0gTWF0aC5tYXgoMCwgMSAtIGRtRXJyIC8gMTM1KTtcblxuICAgIHMubG9ja1F1YWxpdHkgPSBNYXRoLnBvdyhzLmZyZXFNYXRjaCAqIHMuZG1NYXRjaCwgMC43Mik7XG4gICAgcy5pc0xvY2tlZCA9IHMubG9ja1F1YWxpdHkgPj0gMC43MjtcbiAgfVxuXG4gIHN0ZXAocmF3RHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oTWF0aC5tYXgocmF3RHQsIDApLCAwLjEpO1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuXG4gICAgLy8gQWx3YXlzIGdlbnRseSBhbmltYXRlIG1hZ25ldGFyICYgdmlzdWFsIHdhdmVzIG9uIHRpdGxlIHNjcmVlbiB0b29cbiAgICBzLnRpbWUgKz0gZHQ7XG4gICAgcy5tYWduZXRhckFuZ2xlICs9IGR0ICogKHMuc3RhcnF1YWtlQWN0aXZlID8gMi40IDogMC43NSk7XG4gICAgcy5mbGFyZUZsYXNoID0gTWF0aC5tYXgoMCwgcy5mbGFyZUZsYXNoIC0gZHQgKiAxLjQpO1xuICAgIHMuZHVtcFdhdmUgPSBNYXRoLm1heCgwLCBzLmR1bXBXYXZlIC0gZHQgKiAxLjcpO1xuICAgIHMuYnJlYWt0aHJvdWdoRmxhc2ggPSBNYXRoLm1heCgwLCBzLmJyZWFrdGhyb3VnaEZsYXNoIC0gZHQgKiAxLjIpO1xuICAgIHMuZmx1eFR3aXN0ICs9ICgocy5zdGFycXVha2VBY3RpdmUgPyAxLjAgOiAwLjM1ICsgMC4xOCAqIE1hdGguc2luKHMudGltZSAqIDAuOSkpIC0gcy5mbHV4VHdpc3QpICogTWF0aC5taW4oMSwgZHQgKiAzKTtcblxuICAgIC8vIFVwZGF0ZSBjcnVzdCBzcGFya3NcbiAgICBmb3IgKGxldCBpID0gcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHMuc3BhcmtzW2ldLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocy5zcGFya3NbaV0ubGlmZSA+PSBzLnNwYXJrc1tpXS5tYXhMaWZlKSB7XG4gICAgICAgIHMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBPY2Nhc2lvbmFsIGFtYmllbnQgY3J1c3Qgc3Bhcmsgb24gdGhlIG1hZ25ldGFyXG4gICAgaWYgKE1hdGgucmFuZG9tKCkgPCBkdCAqIChzLnN0YXJxdWFrZUFjdGl2ZSA/IDkgOiAxLjMpKSB7XG4gICAgICBzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgYW5nbGU6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBzaXplOiAxLjggKyBNYXRoLnJhbmRvbSgpICogMi44LFxuICAgICAgICBjb2xvcjogcy5zdGFycXVha2VBY3RpdmUgPyAnI0ZGMkE4NScgOiAnI0M3N0RGRicsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgd2F0ZXJmYWxsIHNsaWNlc1xuICAgIHRoaXMud2F0ZXJmYWxsQWNjdW0gKz0gZHQ7XG4gICAgaWYgKHRoaXMud2F0ZXJmYWxsQWNjdW0gPj0gV0FURVJGQUxMX1NBTVBMRV9JTlRFUlZBTCkge1xuICAgICAgdGhpcy53YXRlcmZhbGxBY2N1bSAtPSBXQVRFUkZBTExfU0FNUExFX0lOVEVSVkFMO1xuICAgICAgcy53YXRlcmZhbGwucHVzaCh7XG4gICAgICAgIHRpbWU6IHMudGltZSxcbiAgICAgICAgdGFyZ2V0RnJlcTogcy50YXJnZXRGcmVxLFxuICAgICAgICB0YXJnZXRETTogcy50YXJnZXRETSxcbiAgICAgICAgaW50ZW5zaXR5OiBzLnN0YXJxdWFrZUFjdGl2ZSA/IDEuMCA6IDAuNjUgKyAwLjMgKiBNYXRoLnNpbihzLnRpbWUgKiA0LjIpLFxuICAgICAgICBmbGFyZTogcy5zdGFycXVha2VBY3RpdmUsXG4gICAgICB9KTtcbiAgICAgIGlmIChzLndhdGVyZmFsbC5sZW5ndGggPiBXQVRFUkZBTExfTUFYX1NMSUNFUykge1xuICAgICAgICBzLndhdGVyZmFsbC5zaGlmdCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN0b3Agc2ltdWxhdGlvbiBwcm9ncmVzc2lvbiBpZiBub3QgYWN0aXZlbHkgcGxheWluZyBvciBwYXVzZWRcbiAgICBpZiAocy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzLnBhdXNlZCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDEuIFNpZ25hbCBEcmlmdFxuICAgIGNvbnN0IGJ0ID0gdGhpcy5nZXRDdXJyZW50QnJlYWt0aHJvdWdoKCk7XG4gICAgY29uc3QgbG9vcFRpZXIgPSBNYXRoLmZsb29yKHMuY3VycmVudFN0YWdlSW5kZXggLyBCUkVBS1RIUk9VR0hTLmxlbmd0aCk7XG4gICAgY29uc3QgZHJpZnRTcGVlZCA9IGJ0LmRyaWZ0U3BlZWQgKyBsb29wVGllciAqIDAuMTI7XG4gICAgY29uc3QgZHJpZnRSYW5nZSA9IGJ0LmRyaWZ0UmFuZ2UgKyAobG9vcFRpZXIgPiAwID8gNTAgOiAwKTtcbiAgICBjb25zdCBkbURyaWZ0UmFuZ2UgPSBidC5kbURyaWZ0UmFuZ2UgKyAobG9vcFRpZXIgPiAwID8gMzAgOiAwKTtcblxuICAgIGlmIChkcmlmdFJhbmdlID4gMCkge1xuICAgICAgcy5kcmlmdFBoYXNlICs9IGR0ICogZHJpZnRTcGVlZDtcbiAgICAgIGNvbnN0IGZyZXFXYXZlID0gTWF0aC5zaW4ocy5kcmlmdFBoYXNlKSAqIDAuNzIgKyBNYXRoLnNpbihzLmRyaWZ0UGhhc2UgKiAxLjkgKyAwLjgpICogMC4yODtcbiAgICAgIHMudGFyZ2V0RnJlcSA9IE1hdGgubWF4KDQ2MCwgTWF0aC5taW4oMTM0MCwgcy5iYXNlVGFyZ2V0RnJlcSArIGZyZXFXYXZlICogZHJpZnRSYW5nZSkpO1xuICAgIH1cbiAgICBpZiAoZG1EcmlmdFJhbmdlID4gMCkge1xuICAgICAgY29uc3QgZG1XYXZlID0gTWF0aC5jb3Mocy5kcmlmdFBoYXNlICogMC43NSArIDAuNCk7XG4gICAgICBzLnRhcmdldERNID0gTWF0aC5tYXgoMTUwLCBNYXRoLm1pbig4NTAsIHMuYmFzZVRhcmdldERNICsgZG1XYXZlICogZG1EcmlmdFJhbmdlKSk7XG4gICAgfVxuXG4gICAgLy8gMi4gTG9jayAmIERlY29kZSBQcm9ncmVzc1xuICAgIHRoaXMudXBkYXRlU3RhbmRvZmZNZXRyaWNzKCk7XG4gICAgdGhpcy51cGRhdGVMb2NrTWV0cmljcygpO1xuXG4gICAgaWYgKHMuaXNMb2NrZWQgJiYgIXRoaXMud2FzTG9ja2VkKSB7XG4gICAgICB0aGlzLmVtaXQoJ2xvY2tBY3F1aXJlZCcpO1xuICAgIH1cbiAgICB0aGlzLndhc0xvY2tlZCA9IHMuaXNMb2NrZWQ7XG5cbiAgICBpZiAocy5pc0xvY2tlZCkge1xuICAgICAgLy8gVGFrZXMgfjYtOSBzZWNvbmRzIG9mIHNvbGlkIGxvY2sgdG8gZGVjb2RlIGEgYnJlYWt0aHJvdWdoXG4gICAgICBjb25zdCBmaWxsUmF0ZSA9ICgxMi41ICsgcy5sb2NrUXVhbGl0eSAqIDUuNSkgKiBzLnNpZ25hbENsYXJpdHk7XG4gICAgICBzLmRlY29kZVByb2dyZXNzID0gTWF0aC5taW4oMTAwLCBzLmRlY29kZVByb2dyZXNzICsgZmlsbFJhdGUgKiBkdCk7XG4gICAgICBzLnNjb3JlICs9IE1hdGgucm91bmQoZmlsbFJhdGUgKiBkdCAqIDIuNSk7XG4gICAgICBpZiAocy5zY29yZSA+IHMuaGlnaFNjb3JlKSBzLmhpZ2hTY29yZSA9IHMuc2NvcmU7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFZlcnkgZ2VudGxlIGRlY2F5IHNvIHlvdW5nIGxlYXJuZXJzIHN0YXkgZW5jb3VyYWdlZFxuICAgICAgcy5kZWNvZGVQcm9ncmVzcyA9IE1hdGgubWF4KDAsIHMuZGVjb2RlUHJvZ3Jlc3MgLSAyLjIgKiBkdCk7XG4gICAgfVxuXG4gICAgLy8gMy4gQnJlYWt0aHJvdWdoIENvbXBsZXRlIVxuICAgIGlmIChzLmRlY29kZVByb2dyZXNzID49IDEwMCkge1xuICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRCcmVha3Rocm91Z2goKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyA0LiBTdGFycXVha2UgT3ZlcmxvYWQgU3lzdGVtIChoZWxkIG9mZiB3aGlsZSBpbnRlcmFjdGl2ZSBvbmJvYXJkaW5nIGlzIG9wZW4pXG4gICAgY29uc3Qgcmlza011bHRpcGxpZXIgPVxuICAgICAgcy5zdGFuZG9mZlpvbmUgPT09ICdXQVJQIFJJU0snID8gMS41NSA6IHMuc3RhbmRvZmZab25lID09PSAnU0FGRScgPyAwLjcyIDogMS4wO1xuXG4gICAgaWYgKCFzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICBpZiAoIXMuc3RhcnF1YWtlQWN0aXZlKSB7XG4gICAgICAgIHMubmV4dFN0YXJxdWFrZUluIC09IGR0ICogcmlza011bHRpcGxpZXI7XG4gICAgICAgIGlmIChzLm5leHRTdGFycXVha2VJbiA8PSAwKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyU3RhcnF1YWtlKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHMuc3RhcnF1YWtlVGltZXIgKz0gZHQ7XG4gICAgICAgIC8vIEJ1aWxkcyB0byAxMDAlIGluIH42LjVzIChmYXN0ZXIgaW4gV0FSUCBSSVNLLCBzbG93ZXIgaW4gU0FGRSlcbiAgICAgICAgY29uc3Qgb3ZlcmxvYWRSYXRlID0gMTMuNSAqIHJpc2tNdWx0aXBsaWVyO1xuICAgICAgICBzLm92ZXJsb2FkTGV2ZWwgPSBNYXRoLm1pbigxMDAsIHMub3ZlcmxvYWRMZXZlbCArIG92ZXJsb2FkUmF0ZSAqIGR0KTtcblxuICAgICAgICBpZiAocy5vdmVybG9hZExldmVsID49IDEwMCkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlT3ZlcmxvYWRUcmlwKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlQ3VycmVudEJyZWFrdGhyb3VnaCgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBidCA9IHRoaXMuZ2V0Q3VycmVudEJyZWFrdGhyb3VnaCgpO1xuICAgIGNvbnN0IGlzTmV3ID0gIXMudW5sb2NrZWRCcmVha3Rocm91Z2hJZHMuaW5jbHVkZXMoYnQuaWQpO1xuICAgIGlmIChpc05ldykge1xuICAgICAgcy51bmxvY2tlZEJyZWFrdGhyb3VnaElkcy5wdXNoKGJ0LmlkKTtcbiAgICAgIHMuaGFzVW5yZWFkTG9nID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBzLnNpZ25hbHNEZWNvZGVkICs9IDE7XG4gICAgcy5zY29yZSArPSA1MDA7XG4gICAgaWYgKHMuc2NvcmUgPiBzLmhpZ2hTY29yZSkgcy5oaWdoU2NvcmUgPSBzLnNjb3JlO1xuICAgIHMuYnJlYWt0aHJvdWdoRmxhc2ggPSAxLjA7XG4gICAgcy5kZWNvZGVQcm9ncmVzcyA9IDA7XG5cbiAgICB0aGlzLmVtaXQoJ2JyZWFrdGhyb3VnaFVubG9ja2VkJywgYnQsIGlzTmV3KTtcbiAgICB0aGlzLmVtaXQoJ2Jhbm5lcicsIGBCUkVBS1RIUk9VR0g6ICR7YnQudGl0bGUudG9VcHBlckNhc2UoKX1gLCBmYWxzZSk7XG5cbiAgICAvLyBBZHZhbmNlIHRvIG5leHQgc2lnbmFsIHN0YWdlXG4gICAgY29uc3QgbmV4dElkeCA9IHMuY3VycmVudFN0YWdlSW5kZXggKyAxO1xuICAgIHRoaXMubG9hZFN0YWdlKG5leHRJZHgsIHRydWUpO1xuXG4gICAgLy8gU2hvdyBmaXJzdF9sb2cgZXhwbGFuYXRpb24gYWZ0ZXIgdmVyeSBmaXJzdCBkZWNvZGVcbiAgICBpZiAoIXMuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdmaXJzdF9sb2cnKSkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnZmlyc3RfbG9nJyk7XG4gICAgfSBlbHNlIGlmIChcbiAgICAgIHMudW5sb2NrZWRCcmVha3Rocm91Z2hJZHMubGVuZ3RoID49IEJSRUFLVEhST1VHSFMubGVuZ3RoICYmXG4gICAgICAhcy52aWN0b3J5U2hvd25cbiAgICApIHtcbiAgICAgIHMudmljdG9yeVNob3duID0gdHJ1ZTtcbiAgICAgIHMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZW1pdCgndmljdG9yeScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlT3ZlcmxvYWRUcmlwKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIHMuc3RhcnF1YWtlQWN0aXZlID0gZmFsc2U7XG4gICAgcy5vdmVybG9hZExldmVsID0gMDtcbiAgICBzLmZsYXJlRmxhc2ggPSAxLjA7XG4gICAgcy5saXZlcyA9IE1hdGgubWF4KDAsIHMubGl2ZXMgLSAxKTtcbiAgICBzLmRlY29kZVByb2dyZXNzID0gTWF0aC5tYXgoMCwgcy5kZWNvZGVQcm9ncmVzcyAtIDI4KTtcbiAgICBzLm5leHRTdGFycXVha2VJbiA9IDE1O1xuXG4gICAgdGhpcy5lbWl0KCdvdmVybG9hZFRyaXAnLCBzLmxpdmVzKTtcbiAgICB0aGlzLmVtaXQoJ2Jhbm5lcicsICdTQ09QRSBPVkVSTE9BREVEISBTSElFTEQgSU5URUdSSVRZIExPU1QnLCB0cnVlKTtcblxuICAgIGlmIChzLmxpdmVzIDw9IDApIHtcbiAgICAgIHMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZW1pdCgnZ2FtZW92ZXInKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBCUkVBS1RIUk9VR0hTLFxuICBDT05DRVBUX0VYUExBTkFUSU9OUyxcbiAgR0xPU1NBUllfVEVSTVMsXG4gIFRVVE9SSUFMX1NURVBTLFxufSBmcm9tICcuL2VkdWNhdGlvbic7XG5pbXBvcnQgeyBDb25jZXB0SWQsIFNpbVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvbkZyZXFDaGFuZ2U6ICh2YWw6IG51bWJlcikgPT4gdm9pZDtcbiAgb25ETUNoYW5nZTogKHZhbDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblN0YW5kb2ZmQ2hhbmdlOiAodmFsOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUG93ZXJEdW1wOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uVHV0b3JpYWxOZXh0OiAoKSA9PiB2b2lkO1xuICBvblR1dG9yaWFsU2tpcDogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbFJlcGxheTogKCkgPT4gdm9pZDtcbiAgb25Db25jZXB0RGlzbWlzczogKCkgPT4gdm9pZDtcbiAgb25Mb2dUb2dnbGU6IChvcGVuOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblJlc3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uQ29udGludWVFbmRsZXNzOiAoKSA9PiB2b2lkO1xuICBvblVpQ2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBTY29wZVVJIHtcbiAgcHJpdmF0ZSBjYjogVUlDYWxsYmFja3M7XG4gIHByaXZhdGUgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgcHJpdmF0ZSBsb2dPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlTG9nVGFiOiAnYnJlYWt0aHJvdWdocycgfCAnZ2xvc3NhcnknID0gJ2JyZWFrdGhyb3VnaHMnO1xuICBwcml2YXRlIGJhbm5lclRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGVuZE1vZGU6ICdnYW1lb3ZlcicgfCAndmljdG9yeScgPSAnZ2FtZW92ZXInO1xuXG4gIC8vIENhY2hlZCBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBjb250cm9sRGVjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWRlY2snKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdGl0bGVTYXZlZE1ldGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2F2ZWQtbWV0YScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZEJyZWFrdGhyb3VnaHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJyZWFrdGhyb3VnaHMnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGh1ZEludGVncml0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW50ZWdyaXR5JykhO1xuICBwcml2YXRlIGJ0bkxvZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbG9nJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbG9nQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9nLWJhZGdlJykhO1xuICBwcml2YXRlIGJ0blR1dG9yaWFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXRvcmlhbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1sYWJlbCcpITtcbiAgcHJpdmF0ZSBzdGF0dXNCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLWJhbm5lcicpITtcblxuICBwcml2YXRlIGRlY29kZVNpZ25hbE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVjb2RlLXNpZ25hbC1uYW1lJykhO1xuICBwcml2YXRlIGxvY2tTdGF0dXNQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvY2stc3RhdHVzLXBpbGwnKSE7XG4gIHByaXZhdGUgZGVjb2RlRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZWNvZGUtZmlsbCcpITtcbiAgcHJpdmF0ZSBidG5Qb3dlckR1bXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBvd2VyLWR1bXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBkdW1wS2V5SGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkdW1wLWtleS1oaW50JykhO1xuXG4gIHByaXZhdGUgY2FyZEZyZXEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC1mcmVxJykhO1xuICBwcml2YXRlIGNhcmRETSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWRtJykhO1xuICBwcml2YXRlIGNhcmRTdGFuZG9mZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLXN0YW5kb2ZmJykhO1xuXG4gIHByaXZhdGUgc2xpZGVyRnJlcSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItZnJlcScpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyRE0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWRtJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJTdGFuZG9mZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItc3RhbmRvZmYnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuXG4gIHByaXZhdGUgdmFsRnJlcSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZnJlcScpITtcbiAgcHJpdmF0ZSB2YWxETSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZG0nKSE7XG4gIHByaXZhdGUgdmFsU3RhbmRvZmYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXN0YW5kb2ZmJykhO1xuICBwcml2YXRlIGhpbnRHYXVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LWdhdXNzJykhO1xuICBwcml2YXRlIGhpbnRab25lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtem9uZScpITtcblxuICAvLyBUdXRvcmlhbCBtb2RhbFxuICBwcml2YXRlIHR1dG9yaWFsTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtbW9kYWwnKSE7XG4gIHByaXZhdGUgdHV0S2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1raWNrZXInKSE7XG4gIHByaXZhdGUgdHV0RG90cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtZG90cycpITtcbiAgcHJpdmF0ZSB0dXRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtdGl0bGUnKSE7XG4gIHByaXZhdGUgdHV0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtYm9keScpITtcbiAgcHJpdmF0ZSB0dXRDYWxsb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1jYWxsb3V0JykhO1xuICBwcml2YXRlIGJ0blR1dFNraXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0TmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBDb25jZXB0IHBvcHVwIG1vZGFsXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgY29uY2VwdENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1jYXJkJykhO1xuICBwcml2YXRlIGNvbmNlcHRLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1raWNrZXInKSE7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29uY2VwdEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1ib2R5JykhO1xuICBwcml2YXRlIGNvbmNlcHRDYWxsb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtY2FsbG91dCcpITtcbiAgcHJpdmF0ZSBidG5Db25jZXB0T2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBSZXNlYXJjaCBsb2cgbW9kYWxcbiAgcHJpdmF0ZSBsb2dNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2ctbW9kYWwnKSE7XG4gIHByaXZhdGUgYnRuTG9nQ2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxvZy1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRhYkJyZWFrdGhyb3VnaHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFiLWJyZWFrdGhyb3VnaHMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0YWJHbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWItZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBsb2dDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvZy1jb250ZW50JykhO1xuXG4gIC8vIEVuZCBtb2RhbFxuICBwcml2YXRlIGVuZE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBlbmRDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1jYXJkJykhO1xuICBwcml2YXRlIGVuZEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykhO1xuICBwcml2YXRlIGVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1ib2R5JykhO1xuICBwcml2YXRlIGVuZFN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zdGF0cycpITtcbiAgcHJpdmF0ZSBidG5FbmRMb2cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVuZC1sb2cnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5FbmRSZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbmQtcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuZHVtcEtleUhpbnQudGV4dENvbnRlbnQgPSB0aGlzLmlzVG91Y2ggPyAnVEFQJyA6ICdTUEFDRSc7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2xpZGVyRnJlcS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25GcmVxQ2hhbmdlKE51bWJlcih0aGlzLnNsaWRlckZyZXEudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2xpZGVyRE0uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uRE1DaGFuZ2UoTnVtYmVyKHRoaXMuc2xpZGVyRE0udmFsdWUpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2xpZGVyU3RhbmRvZmYuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uU3RhbmRvZmZDaGFuZ2UoTnVtYmVyKHRoaXMuc2xpZGVyU3RhbmRvZmYudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUG93ZXJEdW1wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBvd2VyRHVtcCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5UdXRvcmlhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uVHV0b3JpYWxSZXBsYXkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uVHV0b3JpYWxOZXh0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blR1dFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblR1dG9yaWFsU2tpcCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db25jZXB0T2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vbkNvbmNlcHREaXNtaXNzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkxvZy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5Mb2coJ2JyZWFrdGhyb3VnaHMnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTG9nQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUxvZygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50YWJCcmVha3Rocm91Z2hzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuYWN0aXZlTG9nVGFiID0gJ2JyZWFrdGhyb3VnaHMnO1xuICAgICAgdGhpcy50YWJCcmVha3Rocm91Z2hzLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgdGhpcy50YWJHbG9zc2FyeS5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZSkgdGhpcy5yZW5kZXJMb2dDb250ZW50KHRoaXMubGFzdFN0YXRlKTtcbiAgICB9KTtcblxuICAgIHRoaXMudGFiR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5hY3RpdmVMb2dUYWIgPSAnZ2xvc3NhcnknO1xuICAgICAgdGhpcy50YWJHbG9zc2FyeS5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIHRoaXMudGFiQnJlYWt0aHJvdWdocy5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZSkgdGhpcy5yZW5kZXJMb2dDb250ZW50KHRoaXMubGFzdFN0YXRlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRW5kTG9nLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgdGhpcy5vcGVuTG9nKCdicmVha3Rocm91Z2hzJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkVuZFJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5lbmRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgICBpZiAodGhpcy5lbmRNb2RlID09PSAndmljdG9yeScpIHtcbiAgICAgICAgdGhpcy5jYi5vbkNvbnRpbnVlRW5kbGVzcygpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jYi5vblJlc3RhcnQoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGFzdFN0YXRlOiBTaW1TdGF0ZSB8IG51bGwgPSBudWxsO1xuXG4gIHVwZGF0ZU11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUxhYmVsLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NGWCBPbic7XG4gIH1cblxuICBnZXRMYXlvdXRJbnNldHMoKTogeyB0b3A6IG51bWJlcjsgYm90dG9tOiBudW1iZXIgfSB7XG4gICAgY29uc3QgdG9wUmVjdCA9IHRoaXMudG9wSHVkLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGRlY2tSZWN0ID0gdGhpcy5jb250cm9sRGVjay5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB0b3AgPSBNYXRoLm1heCg1MiwgTWF0aC5jZWlsKHRvcFJlY3QuYm90dG9tKSk7XG4gICAgY29uc3QgYm90dG9tID0gTWF0aC5tYXgoMTMwLCBNYXRoLmNlaWwod2luZG93LmlubmVySGVpZ2h0IC0gZGVja1JlY3QudG9wKSk7XG4gICAgcmV0dXJuIHsgdG9wLCBib3R0b20gfTtcbiAgfVxuXG4gIHNob3dCYW5uZXIodGV4dDogc3RyaW5nLCBkYW5nZXIgPSBmYWxzZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLmxhc3RTdGF0ZT8udHV0b3JpYWxBY3RpdmUgJiYgIWRhbmdlcikgcmV0dXJuO1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdkYW5nZXInLCBkYW5nZXIpO1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcblxuICAgIGlmICh0aGlzLmJhbm5lclRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5iYW5uZXJUaW1lb3V0KTtcbiAgICB9XG4gICAgdGhpcy5iYW5uZXJUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0sIGRhbmdlciA/IDQ1MDAgOiAzMDAwKTtcbiAgfVxuXG4gIHNob3dDb25jZXB0UG9wdXAoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGNvbnN0IGRhdGEgPSBDT05DRVBUX0VYUExBTkFUSU9OU1tpZF07XG4gICAgdGhpcy5jb25jZXB0S2lja2VyLnRleHRDb250ZW50ID0gZGF0YS5raWNrZXI7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBkYXRhLnRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEJvZHkuaW5uZXJIVE1MID0gZGF0YS5ib2R5O1xuICAgIHRoaXMuY29uY2VwdENhbGxvdXQuaW5uZXJIVE1MID0gZGF0YS5jYWxsb3V0O1xuXG4gICAgdGhpcy5jb25jZXB0Q2FyZC5jbGFzc0xpc3QucmVtb3ZlKCd2aW9sZXQtYm9yZGVyJywgJ21hZ2VudGEtYm9yZGVyJyk7XG4gICAgaWYgKGRhdGEudGhlbWUgPT09ICd2aW9sZXQnKSB0aGlzLmNvbmNlcHRDYXJkLmNsYXNzTGlzdC5hZGQoJ3Zpb2xldC1ib3JkZXInKTtcbiAgICBpZiAoZGF0YS50aGVtZSA9PT0gJ21hZ2VudGEnKSB0aGlzLmNvbmNlcHRDYXJkLmNsYXNzTGlzdC5hZGQoJ21hZ2VudGEtYm9yZGVyJyk7XG5cbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gIH1cblxuICBoaWRlQ29uY2VwdFBvcHVwKCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgfVxuXG4gIG9wZW5Mb2codGFiOiAnYnJlYWt0aHJvdWdocycgfCAnZ2xvc3NhcnknID0gJ2JyZWFrdGhyb3VnaHMnKTogdm9pZCB7XG4gICAgdGhpcy5sb2dPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmFjdGl2ZUxvZ1RhYiA9IHRhYjtcbiAgICB0aGlzLnRhYkJyZWFrdGhyb3VnaHMuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnYnJlYWt0aHJvdWdocycpO1xuICAgIHRoaXMudGFiR2xvc3NhcnkuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnZ2xvc3NhcnknKTtcbiAgICB0aGlzLmxvZ01vZGFsLmNsYXNzTGlzdC5hZGQoJ29wZW4nKTtcbiAgICB0aGlzLmNiLm9uTG9nVG9nZ2xlKHRydWUpO1xuICAgIGlmICh0aGlzLmxhc3RTdGF0ZSkgdGhpcy5yZW5kZXJMb2dDb250ZW50KHRoaXMubGFzdFN0YXRlKTtcbiAgfVxuXG4gIGNsb3NlTG9nKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2dPcGVuKSByZXR1cm47XG4gICAgdGhpcy5sb2dPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5sb2dNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgdGhpcy5jYi5vbkxvZ1RvZ2dsZShmYWxzZSk7XG4gIH1cblxuICBpc0xvZ09wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubG9nT3BlbjtcbiAgfVxuXG4gIHNob3dFbmRNb2RhbChtb2RlOiAnZ2FtZW92ZXInIHwgJ3ZpY3RvcnknLCBzdGF0ZTogU2ltU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLmVuZE1vZGUgPSBtb2RlO1xuICAgIHRoaXMuZW5kQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdtYWdlbnRhLWJvcmRlcicsICd2aW9sZXQtYm9yZGVyJyk7XG5cbiAgICBpZiAobW9kZSA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICB0aGlzLmVuZENhcmQuY2xhc3NMaXN0LmFkZCgndmlvbGV0LWJvcmRlcicpO1xuICAgICAgdGhpcy5lbmRLaWNrZXIudGV4dENvbnRlbnQgPSAnTUlTU0lPTiBBQ0NPTVBMSVNIRUQgLy8gQ0hJRUYgQVNUUk9QSFlTSUNJU1QnO1xuICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9ICdBbGwgNiBNYWduZXRhciBCcmVha3Rocm91Z2hzIERlY29kZWQhJztcbiAgICAgIHRoaXMuZW5kQm9keS50ZXh0Q29udGVudCA9XG4gICAgICAgICdPdXRzdGFuZGluZyB3b3JrISBZb3UgbWFwcGVkIDEwXHUwMEI5XHUyMDc1IEdhdXNzIG1hZ25ldGljIGZpZWxkcywgbWVhc3VyZWQgaW50ZXJnYWxhY3RpYyBwbGFzbWEgd2l0aCBGUkIgZGlzcGVyc2lvbiBzd2VlcHMsIGFuZCB3ZWF0aGVyZWQgbWlsbGltZXRlciBzdGFycXVha2VzLiBZb3UgY2FuIGtlZXAgbW9uaXRvcmluZyBkZWVwLXNwYWNlIEZSQnMgb3IgcmV2aWV3IHlvdXIgYXJjaGl2ZSBhbnl0aW1lLic7XG4gICAgICB0aGlzLmJ0bkVuZFJlc3RhcnQudGV4dENvbnRlbnQgPSAnQ29udGludWUgTW9uaXRvcmluZyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW5kQ2FyZC5jbGFzc0xpc3QuYWRkKCdtYWdlbnRhLWJvcmRlcicpO1xuICAgICAgdGhpcy5lbmRLaWNrZXIudGV4dENvbnRlbnQgPSAnUkVDRUlWRVIgU0hJRUxEIERFUExFVEVEJztcbiAgICAgIHRoaXMuZW5kVGl0bGUudGV4dENvbnRlbnQgPSAnT3NjaWxsb3Njb3BlIE92ZXJsb2FkZWQnO1xuICAgICAgdGhpcy5lbmRCb2R5LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0dhbW1hLXJheSBzdGFycXVha2UgZmxhcmVzIG92ZXJ3aGVsbWVkIHlvdXIgcmVjZWl2ZXIgc2hpZWxkLiBZb3VyIHVubG9ja2VkIFJlc2VhcmNoIExvZyBlbnRyaWVzIGFyZSBzYWZlbHkgc2F2ZWRcdTIwMTRyZWNhbGlicmF0ZSBhbmQganVtcCBiYWNrIGluISc7XG4gICAgICB0aGlzLmJ0bkVuZFJlc3RhcnQudGV4dENvbnRlbnQgPSAnUmVzdGFydCBPYnNlcnZhdGlvbic7XG4gICAgfVxuXG4gICAgdGhpcy5lbmRTdGF0cy5pbm5lckhUTUwgPSBgPHN0cm9uZz5TY29yZTo8L3N0cm9uZz4gJHtzdGF0ZS5zY29yZX0gJm5ic3A7fCZuYnNwOyA8c3Ryb25nPkJlc3Q6PC9zdHJvbmc+ICR7c3RhdGUuaGlnaFNjb3JlfSAmbmJzcDt8Jm5ic3A7IDxzdHJvbmc+QnJlYWt0aHJvdWdoczo8L3N0cm9uZz4gJHtzdGF0ZS51bmxvY2tlZEJyZWFrdGhyb3VnaElkcy5sZW5ndGh9IC8gJHtCUkVBS1RIUk9VR0hTLmxlbmd0aH1gO1xuICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJMb2dDb250ZW50KHN0YXRlOiBTaW1TdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMubG9nQ29udGVudC5pbm5lckhUTUwgPSAnJztcblxuICAgIGlmICh0aGlzLmFjdGl2ZUxvZ1RhYiA9PT0gJ2JyZWFrdGhyb3VnaHMnKSB7XG4gICAgICBmb3IgKGNvbnN0IGJ0IG9mIEJSRUFLVEhST1VHSFMpIHtcbiAgICAgICAgY29uc3QgdW5sb2NrZWQgPSBzdGF0ZS51bmxvY2tlZEJyZWFrdGhyb3VnaElkcy5pbmNsdWRlcyhidC5pZCk7XG4gICAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgaXRlbS5jbGFzc05hbWUgPSBgbG9nLWl0ZW0ke3VubG9ja2VkID8gJycgOiAnIGxvY2tlZCd9YDtcbiAgICAgICAgaXRlbS5pbm5lckhUTUwgPSB1bmxvY2tlZFxuICAgICAgICAgID8gYFxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1pdGVtLWhlYWRcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2ctaXRlbS10aXRsZVwiPiR7YnQudGl0bGV9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxvZy1pdGVtLXRhZ1wiPiR7YnQuY29kZX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwibG9nLWl0ZW0tYm9keVwiPiR7YnQuc3VtbWFyeX08L3A+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImxvZy1pdGVtLWJvZHlcIiBzdHlsZT1cIm1hcmdpbi10b3A6NnB4OyBjb2xvcjojOUVFRkZGO1wiPjxzdHJvbmc+UmVhbC1Xb3JsZCBTY2llbmNlOjwvc3Ryb25nPiAke2J0LnJlYWxXb3JsZH08L3A+XG4gICAgICAgICAgYFxuICAgICAgICAgIDogYFxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1pdGVtLWhlYWRcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2ctaXRlbS10aXRsZVwiPkxvY2tlZCBTaWduYWwgRGF0YTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2ctaXRlbS10YWdcIj4ke2J0LmNvZGV9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImxvZy1pdGVtLWJvZHlcIj5EZWNvZGUgaW5jb21pbmcgRmFzdCBSYWRpbyBCdXJzdHMgb24gdGhlIG9zY2lsbG9zY29wZSB0byB1bmxvY2sgdGhpcyBhc3Ryb3BoeXNpY3MgYnJlYWt0aHJvdWdoLjwvcD5cbiAgICAgICAgICBgO1xuICAgICAgICB0aGlzLmxvZ0NvbnRlbnQuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGZvciAoY29uc3QgZyBvZiBHTE9TU0FSWV9URVJNUykge1xuICAgICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2xvZy1pdGVtJztcbiAgICAgICAgaXRlbS5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1pdGVtLWhlYWRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibG9nLWl0ZW0tdGl0bGVcIj4ke2cudGVybX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxvZy1pdGVtLXRhZ1wiPiR7Zy5zaG9ydFRhZ308L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJsb2ctaXRlbS1ib2R5XCI+JHtnLmRlZmluaXRpb259PC9wPlxuICAgICAgICAgIDxwIGNsYXNzPVwibG9nLWl0ZW0tYm9keVwiIHN0eWxlPVwibWFyZ2luLXRvcDo2cHg7IGNvbG9yOiNEOEI0RkU7XCI+PHN0cm9uZz5UaGluayBvZiBpdCBsaWtlOjwvc3Ryb25nPiAke2cuYW5hbG9neX08L3A+XG4gICAgICAgIGA7XG4gICAgICAgIHRoaXMubG9nQ29udGVudC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzeW5jKHN0YXRlOiBTaW1TdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMubGFzdFN0YXRlID0gc3RhdGU7XG4gICAgY29uc3QgaXNUaXRsZSA9IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4taHVkJywgaXNUaXRsZSk7XG4gICAgdGhpcy5jb250cm9sRGVjay5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4taHVkJywgaXNUaXRsZSk7XG5cbiAgICBpZiAoaXNUaXRsZSkge1xuICAgICAgaWYgKHN0YXRlLnVubG9ja2VkQnJlYWt0aHJvdWdoSWRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy50aXRsZVNhdmVkTWV0YS50ZXh0Q29udGVudCA9IGBTYXZlZCBBcmNoaXZlOiAke3N0YXRlLnVubG9ja2VkQnJlYWt0aHJvdWdoSWRzLmxlbmd0aH0vJHtCUkVBS1RIUk9VR0hTLmxlbmd0aH0gQnJlYWt0aHJvdWdocyBcdTIwMjIgQmVzdCBTY29yZTogJHtzdGF0ZS5oaWdoU2NvcmV9YDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudGl0bGVTYXZlZE1ldGEudGV4dENvbnRlbnQgPSAnSW50ZXJhY3RpdmUgSy0xMiBBc3Ryb3BoeXNpY3MgU2ltdWxhdGlvbic7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVG9wIEhVRCByZWFkb3V0c1xuICAgIHRoaXMuaHVkQnJlYWt0aHJvdWdocy50ZXh0Q29udGVudCA9IGAke3N0YXRlLnVubG9ja2VkQnJlYWt0aHJvdWdoSWRzLmxlbmd0aH0gLyAke0JSRUFLVEhST1VHSFMubGVuZ3RofWA7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG4gICAgdGhpcy5sb2dCYWRnZS5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgc3RhdGUuaGFzVW5yZWFkTG9nKTtcblxuICAgIGNvbnN0IHBpcHMgPSB0aGlzLmh1ZEludGVncml0eS5jaGlsZHJlbjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBpcHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHBpcHNbaV0uY2xhc3NMaXN0LnRvZ2dsZSgnbG9zdCcsIGkgPj0gc3RhdGUubGl2ZXMpO1xuICAgIH1cblxuICAgIC8vIERlY29kZSBwcm9ncmVzcyAmIGxvY2sgc3RhdHVzXG4gICAgY29uc3QgYnQgPSBCUkVBS1RIUk9VR0hTW3N0YXRlLmN1cnJlbnRTdGFnZUluZGV4ICUgQlJFQUtUSFJPVUdIUy5sZW5ndGhdO1xuICAgIHRoaXMuZGVjb2RlU2lnbmFsTmFtZS50ZXh0Q29udGVudCA9IGAke2J0LmNvZGV9IFx1MjAyMiAke01hdGgucm91bmQoc3RhdGUuZGVjb2RlUHJvZ3Jlc3MpfSVgO1xuICAgIHRoaXMuZGVjb2RlRmlsbC5zdHlsZS53aWR0aCA9IGAke3N0YXRlLmRlY29kZVByb2dyZXNzLnRvRml4ZWQoMSl9JWA7XG5cbiAgICB0aGlzLmxvY2tTdGF0dXNQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIHN0YXRlLmlzTG9ja2VkKTtcbiAgICB0aGlzLmxvY2tTdGF0dXNQaWxsLnRleHRDb250ZW50ID0gc3RhdGUuaXNMb2NrZWRcbiAgICAgID8gYExPQ0tFRCAoJHtNYXRoLnJvdW5kKHN0YXRlLmxvY2tRdWFsaXR5ICogMTAwKX0lKWBcbiAgICAgIDogc3RhdGUuZHJpZnRBY3RpdmVcbiAgICAgICAgPyAnVFJBQ0tJTkcgRFJJRlQnXG4gICAgICAgIDogJ0FMSUdOIENVUlZFUyc7XG5cbiAgICAvLyBQb3dlciBEdW1wIHVyZ2VuY3lcbiAgICB0aGlzLmJ0blBvd2VyRHVtcC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBzdGF0ZS5zdGFycXVha2VBY3RpdmUpO1xuXG4gICAgLy8gU3luYyBzbGlkZXJzIGlmIG5vdCBhY3RpdmVseSBmb2N1c2VkIGJ5IHBvaW50ZXIgZHJhZ1xuICAgIGlmIChkb2N1bWVudC5hY3RpdmVFbGVtZW50ICE9PSB0aGlzLnNsaWRlckZyZXEpIHtcbiAgICAgIHRoaXMuc2xpZGVyRnJlcS52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHN0YXRlLnBsYXllckZyZXEpKTtcbiAgICB9XG4gICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgIT09IHRoaXMuc2xpZGVyRE0pIHtcbiAgICAgIHRoaXMuc2xpZGVyRE0udmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChzdGF0ZS5wbGF5ZXJETSkpO1xuICAgIH1cbiAgICBpZiAoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCAhPT0gdGhpcy5zbGlkZXJTdGFuZG9mZikge1xuICAgICAgdGhpcy5zbGlkZXJTdGFuZG9mZi52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHN0YXRlLnN0YW5kb2ZmS20pKTtcbiAgICB9XG5cbiAgICB0aGlzLnZhbEZyZXEudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLnBsYXllckZyZXEpfSBNSHpgO1xuICAgIHRoaXMudmFsRE0udGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLnBsYXllckRNKX0gcGMvY21cdTAwQjNgO1xuICAgIHRoaXMudmFsU3RhbmRvZmYudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLnN0YW5kb2ZmS20pfSBrbWA7XG5cbiAgICB0aGlzLmNhcmRGcmVxLmNsYXNzTGlzdC50b2dnbGUoJ21hdGNoZWQnLCBzdGF0ZS5mcmVxTWF0Y2ggPj0gMC43OCk7XG4gICAgdGhpcy5jYXJkRE0uY2xhc3NMaXN0LnRvZ2dsZSgnbWF0Y2hlZCcsIHN0YXRlLmRtTWF0Y2ggPj0gMC43OCk7XG5cbiAgICBjb25zdCBnYXVzc1N0ciA9IHN0YXRlLmxvY2FsR2F1c3MudG9FeHBvbmVudGlhbCgxKS5yZXBsYWNlKCcrJywgJycpO1xuICAgIHRoaXMuaGludEdhdXNzLnRleHRDb250ZW50ID0gYEZpZWxkOiAke2dhdXNzU3RyfSBHYDtcbiAgICB0aGlzLmhpbnRab25lLnRleHRDb250ZW50ID0gc3RhdGUuc3RhbmRvZmZab25lO1xuXG4gICAgdGhpcy52YWxTdGFuZG9mZi5jbGFzc0xpc3QucmVtb3ZlKCd3YXJuJywgJ2RhbmdlcicpO1xuICAgIGlmIChzdGF0ZS5zdGFuZG9mZlpvbmUgPT09ICdXQVJQIFJJU0snKSB0aGlzLnZhbFN0YW5kb2ZmLmNsYXNzTGlzdC5hZGQoJ2RhbmdlcicpO1xuICAgIGVsc2UgaWYgKHN0YXRlLnN0YW5kb2ZmWm9uZSA9PT0gJ1NBRkUnKSB0aGlzLnZhbFN0YW5kb2ZmLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcblxuICAgIC8vIFR1dG9yaWFsIG1vZGFsIHN0YXRlXG4gICAgaWYgKHN0YXRlLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbc3RhdGUudHV0b3JpYWxTdGVwXSA/PyBUVVRPUklBTF9TVEVQU1swXTtcbiAgICAgIHRoaXMudHV0S2lja2VyLnRleHRDb250ZW50ID0gc3RlcC5raWNrZXI7XG4gICAgICB0aGlzLnR1dFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICAgIHRoaXMudHV0Qm9keS5pbm5lckhUTUwgPSBzdGVwLmJvZHk7XG4gICAgICB0aGlzLnR1dENhbGxvdXQuaW5uZXJIVE1MID0gc3RlcC5jYWxsb3V0O1xuICAgICAgdGhpcy5idG5UdXROZXh0LnRleHRDb250ZW50ID1cbiAgICAgICAgc3RhdGUudHV0b3JpYWxTdGVwID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEgPyAnU3RhcnQgRGVjb2RpbmchJyA6ICdOZXh0IFN0ZXAnO1xuXG4gICAgICB0aGlzLnR1dERvdHMuaW5uZXJIVE1MID0gVFVUT1JJQUxfU1RFUFMubWFwKFxuICAgICAgICAoXywgaWR4KSA9PiBgPHNwYW4gY2xhc3M9XCJzdGVwLWRvdCR7aWR4ID09PSBzdGF0ZS50dXRvcmlhbFN0ZXAgPyAnIGFjdGl2ZScgOiAnJ31cIj48L3NwYW4+YFxuICAgICAgKS5qb2luKCcnKTtcblxuICAgICAgdGhpcy5jYXJkRnJlcS5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHQtcmluZycsIHN0ZXAuaGlnaGxpZ2h0VGFyZ2V0ID09PSAnc2xpZGVycycpO1xuICAgICAgdGhpcy5jYXJkRE0uY2xhc3NMaXN0LnRvZ2dsZSgnaGlnaGxpZ2h0LXJpbmcnLCBzdGVwLmhpZ2hsaWdodFRhcmdldCA9PT0gJ3NsaWRlcnMnKTtcbiAgICAgIHRoaXMudHV0b3JpYWxNb2RhbC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgICB0aGlzLmNhcmRGcmVxLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZ2hsaWdodC1yaW5nJyk7XG4gICAgICB0aGlzLmNhcmRETS5jbGFzc0xpc3QucmVtb3ZlKCdoaWdobGlnaHQtcmluZycpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTY29wZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vZWR1Y2F0aW9uJztcbmltcG9ydCB7IFNjb3BlUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IE1hZ25ldGFyU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgU2NvcGVVSSB9IGZyb20gJy4vdWknO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdtYWduZXRhcl9wdWxzZV9zY29wZV9zYXZlX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICB1bmxvY2tlZEJyZWFrdGhyb3VnaElkczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHR1dG9yaWFsQ29tcGxldGVkOiBmYWxzZSxcbn07XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIE9GTCBmb250cyBzbyBjYW52YXMgdGV4dCByZW5kZXJzIGNyaXNwXG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCA2MDApKSxcbiAgICBdKTtcbiAgfVxuXG4gIGNvbnN0IHJhd1NhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgY29uc3Qgc2F2ZWQ6IFNhdmVEYXRhID0ge1xuICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAuLi4ocmF3U2F2ZWQgJiYgdHlwZW9mIHJhd1NhdmVkID09PSAnb2JqZWN0JyA/IHJhd1NhdmVkIDoge30pLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhd1NhdmVkPy5oaWdoU2NvcmUpID8gKHJhd1NhdmVkLmhpZ2hTY29yZSBhcyBudW1iZXIpIDogMCxcbiAgICB1bmxvY2tlZEJyZWFrdGhyb3VnaElkczogQXJyYXkuaXNBcnJheShyYXdTYXZlZD8udW5sb2NrZWRCcmVha3Rocm91Z2hJZHMpXG4gICAgICA/IHJhd1NhdmVkLnVubG9ja2VkQnJlYWt0aHJvdWdoSWRzXG4gICAgICA6IFtdLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXdTYXZlZD8uc2VlbkNvbmNlcHRzKSA/IHJhd1NhdmVkLnNlZW5Db25jZXB0cyA6IFtdLFxuICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhd1NhdmVkPy50dXRvcmlhbENvbXBsZXRlZCksXG4gIH07XG5cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IFNjb3BlUmVuZGVyZXIoY2FudmFzKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgU2NvcGVBdWRpbygpO1xuICBjb25zdCBzaW0gPSBuZXcgTWFnbmV0YXJTaW11bGF0aW9uKHNhdmVkKTtcblxuICAvLyBQcmVsb2FkIEJHTSBpbiBiYWNrZ3JvdW5kXG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGxldCB0dXRvcmlhbENvbXBsZXRlZCA9IHNhdmVkLnR1dG9yaWFsQ29tcGxldGVkO1xuXG4gIGNvbnN0IGJ1aWxkU2F2ZVBheWxvYWQgPSAoKTogU2F2ZURhdGEgPT4gKHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogc2ltLnN0YXRlLmhpZ2hTY29yZSxcbiAgICB1bmxvY2tlZEJyZWFrdGhyb3VnaElkczogWy4uLnNpbS5zdGF0ZS51bmxvY2tlZEJyZWFrdGhyb3VnaElkc10sXG4gICAgc2VlbkNvbmNlcHRzOiBbLi4uc2ltLnN0YXRlLnNlZW5Db25jZXB0c10sXG4gICAgdHV0b3JpYWxDb21wbGV0ZWQsXG4gIH0pO1xuXG4gIGNvbnN0IHBlcnNpc3RQcm9ncmVzcyA9ICgpID0+IHtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgYnVpbGRTYXZlUGF5bG9hZCgpKTtcbiAgfTtcblxuICBjb25zdCB1aSA9IG5ldyBTY29wZVVJKHtcbiAgICBvblN0YXJ0OiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLnN0YXJ0TmV3UnVuKCF0dXRvcmlhbENvbXBsZXRlZCk7XG4gICAgICB1aS5zeW5jKHNpbS5zdGF0ZSk7XG4gICAgICBoYW5kbGVSZXNpemUoKTtcbiAgICB9LFxuICAgIG9uRnJlcUNoYW5nZTogKHZhbCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5zZXRQbGF5ZXJGcmVxKHZhbCk7XG4gICAgfSxcbiAgICBvbkRNQ2hhbmdlOiAodmFsKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLnNldFBsYXllckRNKHZhbCk7XG4gICAgfSxcbiAgICBvblN0YW5kb2ZmQ2hhbmdlOiAodmFsKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLnNldFN0YW5kb2ZmS20odmFsKTtcbiAgICB9LFxuICAgIG9uUG93ZXJEdW1wOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLnRyaWdnZXJQb3dlckR1bXAoKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYXVkaW8udG9nZ2xlTXV0ZSgpLFxuICAgIG9uVHV0b3JpYWxOZXh0OiAoKSA9PiB7XG4gICAgICBpZiAoc2ltLnN0YXRlLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgc2ltLnN0YXRlLnR1dG9yaWFsU3RlcCArPSAxO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2ltLnN0YXRlLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgaWYgKCFzaW0uc3RhdGUuYWN0aXZlQ29uY2VwdCAmJiAhdWkuaXNMb2dPcGVuKCkpIHtcbiAgICAgICAgICBzaW0uc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgcGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICB9XG4gICAgICB1aS5zeW5jKHNpbS5zdGF0ZSk7XG4gICAgfSxcbiAgICBvblR1dG9yaWFsU2tpcDogKCkgPT4ge1xuICAgICAgc2ltLnN0YXRlLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICBpZiAoIXNpbS5zdGF0ZS5hY3RpdmVDb25jZXB0ICYmICF1aS5pc0xvZ09wZW4oKSkge1xuICAgICAgICBzaW0uc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgICB9XG4gICAgICBwZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIHVpLnN5bmMoc2ltLnN0YXRlKTtcbiAgICB9LFxuICAgIG9uVHV0b3JpYWxSZXBsYXk6ICgpID0+IHtcbiAgICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHNpbS5zdGF0ZS50dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gICAgICBzaW0uc3RhdGUudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHVpLnN5bmMoc2ltLnN0YXRlKTtcbiAgICB9LFxuICAgIG9uQ29uY2VwdERpc21pc3M6ICgpID0+IHtcbiAgICAgIHVpLmhpZGVDb25jZXB0UG9wdXAoKTtcbiAgICAgIHNpbS5kaXNtaXNzQ29uY2VwdCgpO1xuICAgICAgcGVyc2lzdFByb2dyZXNzKCk7XG4gICAgfSxcbiAgICBvbkxvZ1RvZ2dsZTogKG9wZW4pID0+IHtcbiAgICAgIGlmIChvcGVuKSB7XG4gICAgICAgIHNpbS5zdGF0ZS5oYXNVbnJlYWRMb2cgPSBmYWxzZTtcbiAgICAgICAgaWYgKHNpbS5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykgc2ltLnN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgICB9IGVsc2UgaWYgKFxuICAgICAgICBzaW0uc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiZcbiAgICAgICAgIXNpbS5zdGF0ZS50dXRvcmlhbEFjdGl2ZSAmJlxuICAgICAgICAhc2ltLnN0YXRlLmFjdGl2ZUNvbmNlcHRcbiAgICAgICkge1xuICAgICAgICBzaW0uc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgICB9XG4gICAgICB1aS5zeW5jKHNpbS5zdGF0ZSk7XG4gICAgfSxcbiAgICBvblJlc3RhcnQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc3RhcnROZXdSdW4oZmFsc2UpO1xuICAgICAgdWkuc3luYyhzaW0uc3RhdGUpO1xuICAgICAgaGFuZGxlUmVzaXplKCk7XG4gICAgfSxcbiAgICBvbkNvbnRpbnVlRW5kbGVzczogKCkgPT4ge1xuICAgICAgc2ltLnN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgdWkuc2hvd0Jhbm5lcignRU5ETEVTUyBERUVQLVNQQUNFIE1PTklUT1JJTkcgQUNUSVZFJywgZmFsc2UpO1xuICAgICAgdWkuc3luYyhzaW0uc3RhdGUpO1xuICAgIH0sXG4gICAgb25VaUNsaWNrOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB9LFxuICB9KTtcblxuICB1aS51cGRhdGVNdXRlTGFiZWwoYXVkaW8uaXNNdXRlZCgpKTtcblxuICAvLyBXaXJlIHNpbXVsYXRpb24gZXZlbnRzIHRvIGF1ZGlvLCBVSSwgYW5kIHN0b3JhZ2VcbiAgc2ltLm9uKCdsb2NrQWNxdWlyZWQnLCAoKSA9PiB7XG4gICAgYXVkaW8ucGxheUxvY2tDaGltZSgpO1xuICB9KTtcblxuICBzaW0ub24oJ3N0YXJxdWFrZVN0YXJ0JywgKCkgPT4ge1xuICAgIGF1ZGlvLnBsYXlTdGFycXVha2VBbGFybSgpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzM1LCAzMCwgNTBdKTtcbiAgfSk7XG5cbiAgc2ltLm9uKCdwb3dlckR1bXAnLCAoKSA9PiB7XG4gICAgYXVkaW8ucGxheVBvd2VyRHVtcCgpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMjApO1xuICB9KTtcblxuICBzaW0ub24oJ292ZXJsb2FkVHJpcCcsICgpID0+IHtcbiAgICBhdWRpby5wbGF5T3ZlcmxvYWRGYWlsKCk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbNjAsIDQwLCA4MF0pO1xuICB9KTtcblxuICBzaW0ub24oJ2JyZWFrdGhyb3VnaFVubG9ja2VkJywgKCkgPT4ge1xuICAgIGF1ZGlvLnBsYXlCcmVha3Rocm91Z2goKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgMjAsIDQwXSk7XG4gICAgcGVyc2lzdFByb2dyZXNzKCk7XG4gIH0pO1xuXG4gIHNpbS5vbignY29uY2VwdFRyaWdnZXInLCAoaWQpID0+IHtcbiAgICB1aS5zaG93Q29uY2VwdFBvcHVwKGlkKTtcbiAgICBwZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfSk7XG5cbiAgc2ltLm9uKCdiYW5uZXInLCAodGV4dCwgZGFuZ2VyKSA9PiB7XG4gICAgdWkuc2hvd0Jhbm5lcih0ZXh0LCBCb29sZWFuKGRhbmdlcikpO1xuICB9KTtcblxuICBzaW0ub24oJ3ZpY3RvcnknLCAoKSA9PiB7XG4gICAgcGVyc2lzdFByb2dyZXNzKCk7XG4gICAgdWkuc2hvd0VuZE1vZGFsKCd2aWN0b3J5Jywgc2ltLnN0YXRlKTtcbiAgfSk7XG5cbiAgc2ltLm9uKCdnYW1lb3ZlcicsICgpID0+IHtcbiAgICBwZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICB1aS5zaG93RW5kTW9kYWwoJ2dhbWVvdmVyJywgc2ltLnN0YXRlKTtcbiAgfSk7XG5cbiAgLy8gUGVyaW9kaWMgJiB0YWItY2xvc2UgYXV0by1zYXZlXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogYnVpbGRTYXZlUGF5bG9hZCgpIH0pLCB7XG4gICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAga2V5OiBTQVZFX0tFWSxcbiAgfSk7XG5cbiAgLy8gUmVzcG9uc2l2ZSBsYXlvdXQgcmVzaXplXG4gIGNvbnN0IGhhbmRsZVJlc2l6ZSA9ICgpID0+IHtcbiAgICBjb25zdCBpbnNldHMgPSB1aS5nZXRMYXlvdXRJbnNldHMoKTtcbiAgICByZW5kZXJlci5yZXNpemUoaW5zZXRzLnRvcCwgaW5zZXRzLmJvdHRvbSk7XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBoYW5kbGVSZXNpemUpO1xuICBoYW5kbGVSZXNpemUoKTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgY29uc3Qga2V5c0Rvd24gPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGtleXNEb3duLmFkZChlLmNvZGUpO1xuXG4gICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgaWYgKHNpbS5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc2ltLnN0YXRlLnBhdXNlZCkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHNpbS50cmlnZ2VyUG93ZXJEdW1wKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB1aS51cGRhdGVNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5TCcgJiYgc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAodWkuaXNMb2dPcGVuKCkpIHVpLmNsb3NlTG9nKCk7XG4gICAgICBlbHNlIHVpLm9wZW5Mb2coJ2JyZWFrdGhyb3VnaHMnKTtcbiAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScgJiYgdWkuaXNMb2dPcGVuKCkpIHtcbiAgICAgIHVpLmNsb3NlTG9nKCk7XG4gICAgfVxuICB9KTtcblxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCAoZSkgPT4ge1xuICAgIGtleXNEb3duLmRlbGV0ZShlLmNvZGUpO1xuICB9KTtcblxuICAvLyBQb2xsIGNvbnRpbnVvdXMga2V5Ym9hcmQgJiBoYXJkd2FyZSBnYW1lcGFkIGFkanVzdG1lbnRzXG4gIGxldCBwcmV2R2FtZXBhZER1bXAgPSBmYWxzZTtcbiAgY29uc3QgcG9sbENvbnRpbnVvdXNJbnB1dHMgPSAoZHQ6IG51bWJlcikgPT4ge1xuICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgc2ltLnN0YXRlLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgbGV0IGRGcmVxID0gMDtcbiAgICBsZXQgZERNID0gMDtcbiAgICBsZXQgZFN0YW5kID0gMDtcblxuICAgIGlmIChrZXlzRG93bi5oYXMoJ0Fycm93UmlnaHQnKSB8fCBrZXlzRG93bi5oYXMoJ0tleUQnKSkgZEZyZXEgKz0gMTtcbiAgICBpZiAoa2V5c0Rvd24uaGFzKCdBcnJvd0xlZnQnKSB8fCBrZXlzRG93bi5oYXMoJ0tleUEnKSkgZEZyZXEgLT0gMTtcbiAgICBpZiAoa2V5c0Rvd24uaGFzKCdBcnJvd1VwJykgfHwga2V5c0Rvd24uaGFzKCdLZXlXJykpIGRETSArPSAxO1xuICAgIGlmIChrZXlzRG93bi5oYXMoJ0Fycm93RG93bicpIHx8IGtleXNEb3duLmhhcygnS2V5UycpKSBkRE0gLT0gMTtcbiAgICBpZiAoa2V5c0Rvd24uaGFzKCdLZXlFJykpIGRTdGFuZCArPSAxO1xuICAgIGlmIChrZXlzRG93bi5oYXMoJ0tleVEnKSkgZFN0YW5kIC09IDE7XG5cbiAgICAvLyBIYXJkd2FyZSBnYW1lcGFkIHN1cHBvcnRcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAocGFkcykge1xuICAgICAgZm9yIChjb25zdCBncCBvZiBwYWRzKSB7XG4gICAgICAgIGlmICghZ3ApIGNvbnRpbnVlO1xuICAgICAgICBpZiAoTWF0aC5hYnMoZ3AuYXhlc1swXSA/PyAwKSA+IDAuMTgpIGRGcmVxICs9IGdwLmF4ZXNbMF07XG4gICAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzFdID8/IDApID4gMC4xOCkgZERNIC09IGdwLmF4ZXNbMV07XG4gICAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzJdID8/IDApID4gMC4yNSkgZFN0YW5kICs9IGdwLmF4ZXNbMl07XG4gICAgICAgIGNvbnN0IGR1bXBQcmVzc2VkID0gQm9vbGVhbihncC5idXR0b25zWzBdPy5wcmVzc2VkIHx8IGdwLmJ1dHRvbnNbMl0/LnByZXNzZWQpO1xuICAgICAgICBpZiAoZHVtcFByZXNzZWQgJiYgIXByZXZHYW1lcGFkRHVtcCkge1xuICAgICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgc2ltLnRyaWdnZXJQb3dlckR1bXAoKTtcbiAgICAgICAgfVxuICAgICAgICBwcmV2R2FtZXBhZER1bXAgPSBkdW1wUHJlc3NlZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoZEZyZXEgIT09IDApIHNpbS5zZXRQbGF5ZXJGcmVxKHNpbS5zdGF0ZS5wbGF5ZXJGcmVxICsgZEZyZXEgKiAzNjAgKiBkdCk7XG4gICAgaWYgKGRETSAhPT0gMCkgc2ltLnNldFBsYXllckRNKHNpbS5zdGF0ZS5wbGF5ZXJETSArIGRETSAqIDMyMCAqIGR0KTtcbiAgICBpZiAoZFN0YW5kICE9PSAwKSBzaW0uc2V0U3RhbmRvZmZLbShzaW0uc3RhdGUuc3RhbmRvZmZLbSArIGRTdGFuZCAqIDE0MDAgKiBkdCk7XG4gIH07XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgY29uc3Qgc3luY1dpbmRvd0hhbmRsZSA9ICgpID0+IHtcbiAgICBjb25zdCBzID0gc2ltLnN0YXRlO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiBzLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHMuc2NvcmUsXG4gICAgICAgIGxpdmVzOiBzLmxpdmVzLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBmcmVxOiBNYXRoLnJvdW5kKHMucGxheWVyRnJlcSksXG4gICAgICAgICAgZG06IE1hdGgucm91bmQocy5wbGF5ZXJETSksXG4gICAgICAgICAgc3RhbmRvZmZLbTogTWF0aC5yb3VuZChzLnN0YW5kb2ZmS20pLFxuICAgICAgICAgIGxvY2tRdWFsaXR5OiBOdW1iZXIocy5sb2NrUXVhbGl0eS50b0ZpeGVkKDMpKSxcbiAgICAgICAgICBkZWNvZGVQcm9ncmVzczogTnVtYmVyKHMuZGVjb2RlUHJvZ3Jlc3MudG9GaXhlZCgxKSksXG4gICAgICAgIH0sXG4gICAgICAgIG92ZXJsb2FkTGV2ZWw6IE51bWJlcihzLm92ZXJsb2FkTGV2ZWwudG9GaXhlZCgxKSksXG4gICAgICAgIHN0YXJxdWFrZUFjdGl2ZTogcy5zdGFycXVha2VBY3RpdmUsXG4gICAgICAgIGJyZWFrdGhyb3VnaHNVbmxvY2tlZDogcy51bmxvY2tlZEJyZWFrdGhyb3VnaElkcy5sZW5ndGgsXG4gICAgICAgIHBhdXNlZDogcy5wYXVzZWQsXG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2ltLnN0ZXAoc3RlcER0KTtcbiAgICAgICAgfVxuICAgICAgICB1aS5zeW5jKHNpbS5zdGF0ZSk7XG4gICAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0uc3RhdGUpO1xuICAgICAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNpbS5zdGF0ZS5wYXVzZWQgPSB0cnVlO1xuICAgICAgICB1aS5zeW5jKHNpbS5zdGF0ZSk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzaW0uc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHVpLnN5bmMoc2ltLnN0YXRlKTtcbiAgICAgIH0sXG4gICAgICB0cmlnZ2VyU3RhcnF1YWtlKCkge1xuICAgICAgICBzaW0udHJpZ2dlclN0YXJxdWFrZSgpO1xuICAgICAgICB1aS5zeW5jKHNpbS5zdGF0ZSk7XG4gICAgICB9LFxuICAgICAgcG93ZXJEdW1wKCkge1xuICAgICAgICBzaW0udHJpZ2dlclBvd2VyRHVtcCgpO1xuICAgICAgICB1aS5zeW5jKHNpbS5zdGF0ZSk7XG4gICAgICB9LFxuICAgICAgc2V0Q29udHJvbHMoZnJlcTogbnVtYmVyLCBkbTogbnVtYmVyLCBzdGFuZG9mZkttPzogbnVtYmVyKSB7XG4gICAgICAgIHNpbS5zZXRQbGF5ZXJGcmVxKGZyZXEpO1xuICAgICAgICBzaW0uc2V0UGxheWVyRE0oZG0pO1xuICAgICAgICBpZiAodHlwZW9mIHN0YW5kb2ZmS20gPT09ICdudW1iZXInKSBzaW0uc2V0U3RhbmRvZmZLbShzdGFuZG9mZkttKTtcbiAgICAgICAgdWkuc3luYyhzaW0uc3RhdGUpO1xuICAgICAgfSxcbiAgICB9O1xuICB9O1xuXG4gIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgdWkuc3luYyhzaW0uc3RhdGUpO1xuICByZW5kZXJlci5yZW5kZXIoc2ltLnN0YXRlKTtcblxuICAvLyBNYWluIDYwSHogYW5pbWF0aW9uIGxvb3BcbiAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IGxvb3AgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gbGFzdFRpbWUpIC8gMTAwMCkpO1xuICAgIGxhc3RUaW1lID0gbm93O1xuXG4gICAgcG9sbENvbnRpbnVvdXNJbnB1dHMoZHQpO1xuICAgIHNpbS5zdGVwKGR0KTtcbiAgICBhdWRpby51cGRhdGVDb250aW51b3VzKFxuICAgICAgc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFzaW0uc3RhdGUucGF1c2VkLFxuICAgICAgc2ltLnN0YXRlLmxvY2tRdWFsaXR5LFxuICAgICAgc2ltLnN0YXRlLm92ZXJsb2FkTGV2ZWwsXG4gICAgICBzaW0uc3RhdGUudGltZVxuICAgICk7XG4gICAgdWkuc3luYyhzaW0uc3RhdGUpO1xuICAgIHJlbmRlcmVyLnJlbmRlcihzaW0uc3RhdGUpO1xuICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcblxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRyxTQUFRLFFBQVEsR0FBRyxJQUFJLFVBQVUsUUFBUTtBQUFBLGlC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ekIsbUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGdCQUFJLEtBQUssTUFBTTtBQUFBLFVBQ2pCO0FBQ0EsYUFBRyxLQUFLLElBQUksS0FBSztBQUNqQixtQkFBUyxPQUFPLElBQUksS0FBSztBQUN6QiwyQkFBaUI7QUFBQSxRQUNuQjtBQUFBLFFBQ0EsUUFBUTtBQUNOLGNBQUksTUFBTSxTQUFTO0FBQ25CLGFBQUcsS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUNuQjtBQUFBLFFBQ0EsU0FBUztBQUNQLGNBQUksTUFBTSxTQUFTO0FBQ25CLGFBQUcsS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUNuQjtBQUFBLFFBQ0EsbUJBQW1CO0FBQ2pCLGNBQUksaUJBQWlCO0FBQ3JCLGFBQUcsS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUNuQjtBQUFBLFFBQ0EsWUFBWTtBQUNWLGNBQUksaUJBQWlCO0FBQ3JCLGFBQUcsS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUNuQjtBQUFBLFFBQ0EsWUFBWSxNQUFjLElBQVksWUFBcUI7QUFDekQsY0FBSSxjQUFjLElBQUk7QUFDdEIsY0FBSSxZQUFZLEVBQUU7QUFDbEIsY0FBSSxPQUFPLGVBQWUsU0FBVSxLQUFJLGNBQWMsVUFBVTtBQUNoRSxhQUFHLEtBQUssSUFBSSxLQUFLO0FBQUEsUUFDbkI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLHFCQUFpQjtBQUNqQixPQUFHLEtBQUssSUFBSSxLQUFLO0FBQ2pCLGFBQVMsT0FBTyxJQUFJLEtBQUs7QUFHekIsUUFBSSxXQUFXLFlBQVksSUFBSTtBQUMvQixVQUFNLE9BQU8sQ0FBQyxRQUFnQjtBQUM1QixZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE9BQVEsTUFBTSxZQUFZLEdBQUksQ0FBQztBQUNsRSxpQkFBVztBQUVYLDJCQUFxQixFQUFFO0FBQ3ZCLFVBQUksS0FBSyxFQUFFO0FBQ1gsWUFBTTtBQUFBLFFBQ0osSUFBSSxNQUFNLFdBQVcsYUFBYSxDQUFDLElBQUksTUFBTTtBQUFBLFFBQzdDLElBQUksTUFBTTtBQUFBLFFBQ1YsSUFBSSxNQUFNO0FBQUEsUUFDVixJQUFJLE1BQU07QUFBQSxNQUNaO0FBQ0EsU0FBRyxLQUFLLElBQUksS0FBSztBQUNqQixlQUFTLE9BQU8sSUFBSSxLQUFLO0FBQ3pCLHVCQUFpQjtBQUVqQiw0QkFBc0IsSUFBSTtBQUFBLElBQzVCO0FBQ0EsMEJBQXNCLElBQUk7QUFBQSxFQUM1QjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgIkV2ZW50RW1pdHRlciJdCn0K
