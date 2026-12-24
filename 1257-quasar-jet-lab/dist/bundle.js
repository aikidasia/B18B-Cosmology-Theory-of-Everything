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

  // ../tmp/pf-build-phaser-shim-QixCYT/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-QixCYT/phaser-global-shim.cjs"(exports, module) {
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
  var LabAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    rumbleOsc = null;
    rumbleGain = null;
    constructor(initialMuted = false) {
      this.mgr = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.68,
        muted: initialMuted,
        muteStorageKey: "quasar_jet_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      const next = this.mgr.toggleMute();
      if (next && this.rumbleGain && this.mgr.context) {
        this.rumbleGain.gain.setTargetAtTime(0, this.mgr.context.currentTime, 0.05);
      }
      return next;
    }
    setMuted(muted) {
      this.mgr.setMuted(muted);
    }
    async unlockAndStart() {
      this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        const res = await this.mgr.load({
          bgm: "assets/audio/cosmic_bgm.mp3"
        });
        if (res.loaded.includes("bgm") && !this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 900 });
        }
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 600 });
      }
      this.ensureRumbleNode();
    }
    ensureRumbleNode() {
      const ctx = this.mgr.context;
      const sfxGain = this.mgr.sfxGain;
      if (!ctx || !sfxGain || this.rumbleOsc) return;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = 46;
      filter.type = "lowpass";
      filter.frequency.value = 110;
      gain.gain.value = 0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      osc.start();
      this.rumbleOsc = osc;
      this.rumbleGain = gain;
    }
    updateAmbientRumble(intensity, active) {
      const ctx = this.mgr.context;
      if (!ctx || !this.rumbleGain || !this.rumbleOsc) return;
      const now = ctx.currentTime;
      const targetGain = active && !this.mgr.isMuted() ? Math.min(0.24, Math.max(0, intensity * 0.22)) : 0;
      const targetFreq = 42 + Math.min(1, Math.max(0, intensity)) * 28;
      this.rumbleGain.gain.setTargetAtTime(targetGain, now, 0.12);
      this.rumbleOsc.frequency.setTargetAtTime(targetFreq, now, 0.12);
    }
    playClick(pitch = 1) {
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out || this.mgr.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(620 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(940 * pitch, now + 0.045);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.06);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.065);
    }
    playAngleSwitch(angleDeg) {
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out || this.mgr.isMuted()) return;
      const now = ctx.currentTime;
      const startFreq = 260 + (90 - angleDeg) * 3.2;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(startFreq * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.25);
    }
    playJetLaunch() {
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out || this.mgr.isMuted()) return;
      const now = ctx.currentTime;
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(118, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.75);
      subGain.gain.setValueAtTime(0.45, now);
      subGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.85);
      sub.connect(subGain);
      subGain.connect(out);
      sub.start(now);
      sub.stop(now + 0.88);
      const bufferSize = Math.floor(ctx.sampleRate * 0.65);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.38));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(420, now);
      bandpass.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
      bandpass.frequency.exponentialRampToValueAtTime(680, now + 0.62);
      bandpass.Q.value = 1.6;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.32, now);
      noiseGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.65);
      noise.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(out);
      noise.start(now);
      const notes = [440, 659.25, 880, 1318.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        const t = now + idx * 0.03;
        osc.frequency.setValueAtTime(freq * 0.85, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.35);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(1e-3, t + 0.42);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.44);
      });
    }
    playWarning(type) {
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out || this.mgr.isMuted()) return;
      const now = ctx.currentTime;
      const baseFreq = type === "radiation_spike" ? 520 : 370;
      for (let i = 0; i < 2; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.16;
        osc.type = type === "radiation_spike" ? "sawtooth" : "square";
        osc.frequency.setValueAtTime(baseFreq, t);
        osc.frequency.linearRampToValueAtTime(baseFreq * 0.78, t + 0.12);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1200;
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.15);
      }
    }
    playFeedbackChime() {
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out || this.mgr.isMuted()) return;
      const now = ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.065;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.55);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    }
    dispose() {
      try {
        this.rumbleOsc?.stop();
      } catch {
      }
      this.rumbleOsc = null;
      this.rumbleGain = null;
      this.mgr.dispose();
    }
  };

  // src/content.ts
  var RANKS = [
    { name: "Observatory Intern", minScore: 0 },
    { name: "Junior Astrophysicist", minScore: 250 },
    { name: "AGN Specialist", minScore: 650 },
    { name: "Relativistic Jet Director", minScore: 1200 },
    { name: "Quasar Master", minScore: 2e3 }
  ];
  var ANGLE_PRESETS = {
    blazar: 5,
    quasar: 52,
    seyfert: 84
  };
  var TUTORIAL_STEPS = [
    {
      title: "1. Feed the Accretion Disk",
      body: "Raise Gas Inflow to ~65\u201380% so spiraling superheated plasma glows golden near the Eddington sweet spot.",
      check: (s) => s.gasInflow >= 58 && s.gasInflow <= 88
    },
    {
      title: "2. Twist the Magnetic Field",
      body: "Adjust Magnetic Field Twist into the ~60\u201378% collimation band to focus the twin violet plasma jets.",
      check: (s) => s.jetAlignment >= 72 && s.hazard === "none" && s.magneticTwist >= 52
    },
    {
      title: "3. Launch Relativistic Jets!",
      body: "Hold steady until Jet Charge reaches 75%+, then press LAUNCH JET (or Space) to blast plasma across the galaxy!",
      check: (s) => s.jetsLaunched >= 1
    },
    {
      title: "4. Explore AGN Unification",
      body: "Switch Viewing Angle to Blazar (5\xB0) and Seyfert (84\xB0) to see how one black hole looks like three cosmic objects!",
      check: (s) => s.anglesObserved.length >= 3
    }
  ];
  var MISSIONS = [
    {
      id: "first_jet",
      title: "Ignite Twin Relativistic Jets",
      description: "Balance inflow & magnetic twist to launch your first collimated jet.",
      reward: 150,
      check: (s) => s.jetsLaunched >= 1
    },
    {
      id: "unification_survey",
      title: "AGN Unification Survey",
      description: "Observe the same AGN from Blazar, Quasar, and Seyfert angles.",
      reward: 200,
      check: (s) => s.anglesObserved.length >= 3
    },
    {
      id: "galaxy_feedback",
      title: "Regulate Host Galaxy Stars",
      description: "Launch jets to fill Galaxy Feedback to 100% and balance star formation.",
      reward: 250,
      check: (s) => s.galaxyFeedbackCount >= 1
    },
    {
      id: "eddington_mastery",
      title: "TON 618 Power Output",
      description: "Launch 4 relativistic jets while maintaining high efficiency.",
      reward: 350,
      check: (s) => s.jetsLaunched >= 4
    },
    {
      id: "cosmic_feedback_loop",
      title: "Cosmic Feedback Architect",
      description: "Trigger 3 Galaxy Feedback pulses to shape an entire host galaxy.",
      reward: 500,
      check: (s) => s.galaxyFeedbackCount >= 3
    }
  ];
  var CONCEPT_POPUPS = {
    eddington_limit: {
      id: "eddington_limit",
      eyebrow: "ASTROPHYSICS CONCEPT",
      title: "The Eddington Luminosity Limit",
      body: "As gas spirals into a supermassive black hole, friction heats it so fiercely that up to 40% of its mass turns directly into light\u201450 times more efficient than nuclear fusion inside stars! The Eddington Limit is the maximum brightness where outward light pressure balances inward gravity.",
      whyItMatters: "Keep luminosity between 65% and 95% of the Eddington Limit for maximum jet power without blowing your fuel away.",
      realWorldTool: "Real-World Tool: Chandra X-ray Observatory measures high-energy accretion glow from quasars billions of light-years away."
    },
    radiation_spike: {
      id: "radiation_spike",
      eyebrow: "HAZARD DETECTED",
      title: "Radiation Pressure Blowout!",
      body: "Your accretion disk grew brighter than 100% of the Eddington Limit! Light itself carries momentum\u2014when radiation pressure overwhelms gravity, a blinding wind blasts infalling gas away and temporarily starves the black hole.",
      whyItMatters: "Lower Gas Inflow below 75% to let gravity pull fresh golden plasma back into a stable orbit.",
      realWorldTool: 'Real-World Tool: Astronomers detect these "quasar winds" using ultraviolet spectrographs on the Hubble Space Telescope.'
    },
    magnetic_shear: {
      id: "magnetic_shear",
      eyebrow: "HAZARD DETECTED",
      title: "Magnetic Shear Instability!",
      body: "A spinning black hole twists magnetic field lines into tight cosmic springs that funnel plasma into twin jets. If you over-twist or misalign the field, magnetic shear kinks and snaps the lines, wobbling the jets off-target.",
      whyItMatters: "Ease Magnetic Field Twist back toward the middle-high sweet spot (~60\u201378%) to restore crisp jet collimation.",
      realWorldTool: "Real-World Tool: The Event Horizon Telescope (EHT) maps polarized light to trace twisted magnetic fields right next to black holes."
    },
    blazar_view: {
      id: "blazar_view",
      eyebrow: "AGN UNIFICATION \u2022 5\xB0 VIEW",
      title: "Blazar: Looking Down the Barrel",
      body: "You are viewing the exact same black hole almost straight down its blazing-violet relativistic jet! Because plasma races toward Earth at ~99.9% the speed of light, Einstein\u2019s relativistic beaming makes the jet appear wildly brighter and rapidly flickering.",
      whyItMatters: "Blazars can outshine entire trillion-star galaxies because their light is focused directly at our telescopes like a cosmic lighthouse.",
      realWorldTool: "Real-World Tool: NASA\u2019s Fermi Gamma-ray Space Telescope tracks blazing gamma-ray flares from blazars across the universe."
    },
    seyfert_view: {
      id: "seyfert_view",
      eyebrow: "AGN UNIFICATION \u2022 84\xB0 VIEW",
      title: "Seyfert: Edge-On Through the Dusty Torus",
      body: "From the side, a thick, donut-shaped cloud of cosmic dust and gas\u2014the molecular torus\u2014partially hides the bright central accretion disk and jet base. Only the outer glowing plasma cones and distant jet lobes peek above and below the dust.",
      whyItMatters: "Quasars, Blazars, and Seyfert galaxies are not different monsters\u2014they are the same Active Galactic Nucleus viewed from different angles!",
      realWorldTool: "Real-World Tool: The James Webb Space Telescope (JWST) uses infrared vision to peer right through these dusty molecular tori."
    },
    galaxy_feedback: {
      id: "galaxy_feedback",
      eyebrow: "COSMIC MILESTONE",
      title: "Galaxy Feedback & Star Formation",
      body: "Your twin relativistic jets just pumped energy millions of light-years into the surrounding host galaxy! By gently heating cold intergalactic gas clouds, a feeding black hole prevents runaway star-formation crashes and regulates how galaxies grow.",
      whyItMatters: "Even though a supermassive black hole is tiny compared to its galaxy, its jets act like a cosmic thermostat for hundreds of billions of stars.",
      realWorldTool: "Real-World Tool: Radio arrays like the Very Large Array (VLA) map giant violet-coded radio lobes carving cavities in galaxy clusters."
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Supermassive Black Hole (SMBH)",
      definition: "A gravitational giant weighing millions to tens of billions of Suns (like TON 618 at ~66 billion solar masses) sitting at the heart of a galaxy. Its event horizon emits no light of its own.",
      realTool: "Event Horizon Telescope (EHT)"
    },
    {
      term: "Accretion Disk (40% Efficiency)",
      definition: "A swirling, superheated disk of gas spiraling toward a black hole. Friction converts up to 40% of infalling mass into pure light\u2014over 50\xD7 more efficient than nuclear fusion in stars (0.7%).",
      realTool: "Chandra X-ray Observatory"
    },
    {
      term: "Eddington Luminosity Limit",
      definition: "The brightness ceiling where outward pressure from light balances inward gravitational pull. Exceeding 100% triggers radiation pressure winds that blow fuel away.",
      realTool: "Hubble Space Telescope Spectrograph"
    },
    {
      term: "Relativistic Jets",
      definition: "Twin narrow beams of ionized plasma accelerated by twisted magnetic fields to nearly the speed of light, stretching millions of light-years beyond the host galaxy.",
      realTool: "Very Large Array (VLA) Radio Telescopes"
    },
    {
      term: "Magnetic Collimation & Shear",
      definition: "Spinning spacetime winds magnetic field lines into a tight helix that focuses plasma into jets. Over-twisting causes magnetic shear kinks that destabilize the beam.",
      realTool: "EHT Polarimetric Imaging"
    },
    {
      term: "AGN Unification (Blazar / Quasar / Seyfert)",
      definition: "One unified model explaining why Active Galactic Nuclei look so different from Earth: head-on = Blazar, angled = Quasar, edge-on through dust = Seyfert.",
      realTool: "Fermi Gamma-ray & JWST Infrared"
    },
    {
      term: "Dusty Molecular Torus",
      definition: "A thick, warm donut of cosmic dust and molecular gas orbiting outside the accretion disk that blocks our direct view of the core when seen edge-on.",
      realTool: "James Webb Space Telescope (JWST)"
    },
    {
      term: "Galaxy Feedback",
      definition: "Energy and winds from black hole jets heating surrounding gas clouds across the host galaxy, acting as a thermostat that regulates new star formation.",
      realTool: "ALMA & Chandra Cluster Surveys"
    }
  ];

  // src/hud.ts
  function byId(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }
  var LabHUD = class {
    sim;
    audio;
    onSaveTrigger;
    // DOM Elements
    hudRoot = byId("hud-root");
    titleOverlay = byId("title-overlay");
    btnStart = byId("btn-start");
    btnTitleGlossary = byId("btn-title-glossary");
    toastBanner = byId("toast-banner");
    hudRank = byId("hud-rank");
    hudScore = byId("hud-score");
    hudMissionText = byId("hud-mission-text");
    hudModeBadge = byId("hud-mode-badge");
    hudEddVal = byId("hud-edd-val");
    hudEddBar = byId("hud-edd-bar");
    hudAlignVal = byId("hud-align-val");
    hudAlignBar = byId("hud-align-bar");
    hudFeedbackVal = byId("hud-feedback-val");
    hudFeedbackBar = byId("hud-feedback-bar");
    hudEffVal = byId("hud-eff-val");
    hazardBanner = byId("hud-hazard-banner");
    hazardTitle = byId("hud-hazard-title");
    hazardDesc = byId("hud-hazard-desc");
    wizardCard = byId("hud-wizard-card");
    wizardStepLabel = byId("wizard-step-label");
    wizardTitle = byId("wizard-title");
    wizardBody = byId("wizard-body");
    btnSkipWizard = byId("btn-skip-wizard");
    hudAngleDeg = byId("hud-angle-deg");
    angleButtons = {
      blazar: byId("btn-angle-blazar"),
      quasar: byId("btn-angle-quasar"),
      seyfert: byId("btn-angle-seyfert")
    };
    sliderInflow = byId("slider-inflow");
    sliderTwist = byId("slider-twist");
    hudInflowVal = byId("hud-inflow-val");
    hudTwistVal = byId("hud-twist-val");
    btnLaunchJet = byId("btn-launch-jet");
    hudChargeSub = byId("hud-charge-sub");
    btnGlossary = byId("btn-glossary");
    btnWizard = byId("btn-wizard");
    btnMute = byId("btn-mute");
    conceptModal = byId("concept-modal");
    conceptEyebrow = byId("concept-eyebrow");
    conceptTitle = byId("concept-title");
    conceptBody = byId("concept-body");
    conceptWhy = byId("concept-why");
    conceptTool = byId("concept-tool");
    chkMutePopups = byId("chk-mute-popups");
    glossaryModal = byId("glossary-modal");
    glossaryGrid = byId("glossary-grid");
    toastTimeout = null;
    isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    constructor(sim, audio, onSaveTrigger) {
      this.sim = sim;
      this.audio = audio;
      this.onSaveTrigger = onSaveTrigger;
      this.populateGlossary();
      this.updatePointerHints();
      this.bindEvents();
      this.bindSimEvents();
      this.syncMuteLabel();
    }
    markSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "BEGIN SIMULATION";
    }
    showGameplayHUD() {
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
      this.sync(this.sim.state);
    }
    showToast(message) {
      this.toastBanner.textContent = message;
      this.toastBanner.classList.add("visible");
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.toastBanner.classList.remove("visible");
        this.toastTimeout = null;
      }, 3e3);
    }
    showConceptPopup(id) {
      const def = CONCEPT_POPUPS[id];
      if (!def) return;
      this.conceptEyebrow.textContent = def.eyebrow;
      this.conceptTitle.textContent = def.title;
      this.conceptBody.textContent = def.body;
      this.conceptWhy.textContent = def.whyItMatters;
      this.conceptTool.textContent = def.realWorldTool;
      this.chkMutePopups.checked = !this.sim.state.autoPopupsEnabled;
      this.hudRoot.classList.add("hidden");
      this.conceptModal.classList.remove("hidden");
      this.sim.setPaused(true);
    }
    toggleGlossary(forceOpen) {
      const isHidden = this.glossaryModal.classList.contains("hidden");
      const shouldOpen = forceOpen ?? isHidden;
      if (shouldOpen) {
        this.hudRoot.classList.add("hidden");
        this.glossaryModal.classList.remove("hidden");
        this.sim.setPaused(true);
      } else {
        this.glossaryModal.classList.add("hidden");
        if (this.conceptModal.classList.contains("hidden")) {
          if (this.sim.state.screen === "playing") {
            this.hudRoot.classList.remove("hidden");
          }
          this.sim.setPaused(false);
        }
      }
    }
    dismissModals() {
      this.conceptModal.classList.add("hidden");
      this.glossaryModal.classList.add("hidden");
      if (this.sim.state.screen === "playing") {
        this.hudRoot.classList.remove("hidden");
      }
      this.sim.setPaused(false);
    }
    updatePointerHints() {
      const hintInflow = document.getElementById("hint-inflow");
      const hintTwist = document.getElementById("hint-twist");
      if (this.isCoarsePointer) {
        if (hintInflow) hintInflow.textContent = "(Slide / Tap)";
        if (hintTwist) hintTwist.textContent = "(Slide / Tap)";
      }
    }
    populateGlossary() {
      this.glossaryGrid.innerHTML = "";
      for (const entry of GLOSSARY_ENTRIES) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `
        <div class="glossary-term">${entry.term}</div>
        <div class="glossary-def">${entry.definition}</div>
        <div class="glossary-tool">Telescope Tool: ${entry.realTool}</div>
      `;
        this.glossaryGrid.appendChild(card);
      }
    }
    bindEvents() {
      const startAction = () => {
        if (this.btnStart.disabled) return;
        this.sim.startGame(false);
        this.showGameplayHUD();
        void this.audio.unlockAndStart().then(() => {
          this.audio.playClick(1.1);
        });
      };
      this.btnStart.addEventListener("click", startAction);
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) {
          void startAction();
        }
      });
      this.btnTitleGlossary.addEventListener("click", async () => {
        await this.audio.unlockAndStart();
        this.audio.playClick();
        this.toggleGlossary(true);
      });
      this.sliderInflow.addEventListener("input", () => {
        void this.audio.unlockAndStart();
        this.sim.setGasInflow(Number(this.sliderInflow.value));
      });
      this.sliderTwist.addEventListener("input", () => {
        void this.audio.unlockAndStart();
        this.sim.setMagneticTwist(Number(this.sliderTwist.value));
      });
      byId("btn-inflow-down").addEventListener("click", () => {
        this.audio.playClick(0.9);
        this.sim.setGasInflow(this.sim.state.gasInflow - 6);
      });
      byId("btn-inflow-up").addEventListener("click", () => {
        this.audio.playClick(1.1);
        this.sim.setGasInflow(this.sim.state.gasInflow + 6);
      });
      byId("btn-twist-down").addEventListener("click", () => {
        this.audio.playClick(0.9);
        this.sim.setMagneticTwist(this.sim.state.magneticTwist - 6);
      });
      byId("btn-twist-up").addEventListener("click", () => {
        this.audio.playClick(1.1);
        this.sim.setMagneticTwist(this.sim.state.magneticTwist + 6);
      });
      this.btnLaunchJet.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        if (!this.sim.launchJet()) {
          this.audio.playClick(0.75);
          this.showToast("Balance inflow & magnetic twist until Jet Charge reaches 75%+");
        }
      });
      ["blazar", "quasar", "seyfert"].forEach((mode) => {
        this.angleButtons[mode].addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.sim.setViewingMode(mode);
        });
      });
      this.btnGlossary.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.playClick();
        this.toggleGlossary();
      });
      this.btnWizard.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.playClick(1.08);
        this.sim.restartWizard();
        this.showToast("Calibration Wizard restarted!");
      });
      this.btnSkipWizard.addEventListener("click", () => {
        this.audio.playClick(0.9);
        this.sim.skipWizard();
        this.onSaveTrigger();
      });
      this.btnMute.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.toggleMute();
        this.syncMuteLabel();
        this.onSaveTrigger();
      });
      const closeConcept = () => {
        this.audio.playClick();
        this.sim.setAutoPopups(!this.chkMutePopups.checked);
        this.conceptModal.classList.add("hidden");
        if (this.glossaryModal.classList.contains("hidden")) {
          if (this.sim.state.screen === "playing") {
            this.hudRoot.classList.remove("hidden");
          }
          this.sim.setPaused(false);
        }
        this.onSaveTrigger();
      };
      byId("btn-concept-close").addEventListener("click", closeConcept);
      byId("btn-concept-ok").addEventListener("click", closeConcept);
      const closeGlossary = () => {
        this.audio.playClick();
        this.toggleGlossary(false);
      };
      byId("btn-glossary-close").addEventListener("click", closeGlossary);
      byId("btn-glossary-ok").addEventListener("click", closeGlossary);
    }
    bindSimEvents() {
      this.sim.on("jet_launch", () => {
        this.audio.playJetLaunch();
        navigator.vibrate?.(22);
        this.showToast("RELATIVISTIC JET LAUNCHED! +Discovery Points");
        this.onSaveTrigger();
      });
      this.sim.on("galaxy_feedback", (count) => {
        this.audio.playFeedbackChime();
        this.showToast(`GALAXY FEEDBACK #${count}! Star formation stabilized (+180 PTS)`);
        this.onSaveTrigger();
      });
      this.sim.on("hazard_start", (hazard) => {
        this.audio.playWarning(hazard);
        navigator.vibrate?.([20, 40, 20]);
      });
      this.sim.on("hazard_clear", () => {
        this.audio.playFeedbackChime();
        this.showToast("Accretion & Magnetic Field Stabilized!");
      });
      this.sim.on("angle_change", (mode, angleDeg) => {
        this.audio.playAngleSwitch(angleDeg);
        const label = mode === "blazar" ? "Blazar (Head-On Jet)" : mode === "seyfert" ? "Seyfert (Dusty Torus)" : "Quasar (Angled View)";
        this.showToast(`Viewing Angle: ${label}`);
      });
      this.sim.on("mission_complete", (title, reward) => {
        this.audio.playFeedbackChime();
        this.showToast(`LAB GOAL COMPLETE: ${title} (+${reward} PTS)`);
        this.onSaveTrigger();
      });
      this.sim.on("concept_discovered", (id) => {
        this.showConceptPopup(id);
        this.onSaveTrigger();
      });
      this.sim.on("tutorial_done", () => {
        this.audio.playFeedbackChime();
        this.showToast("Calibration Complete! You are ready for deep-space AGN research!");
        this.onSaveTrigger();
      });
    }
    syncMuteLabel() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "Audio: OFF" : "Audio: ON";
      this.btnMute.classList.toggle("active", !muted);
    }
    sync(s) {
      if (s.screen !== "playing") return;
      this.hudRank.textContent = RANKS[s.rankIndex]?.name ?? RANKS[0].name;
      this.hudScore.textContent = String(s.score);
      const activeMission = MISSIONS[s.activeMissionIndex];
      this.hudMissionText.textContent = activeMission ? `${activeMission.title}: ${activeMission.description}` : "All lab goals complete! Free cosmic research mode.";
      this.hudModeBadge.textContent = s.viewingMode.toUpperCase();
      this.hudAngleDeg.textContent = `${Math.round(s.viewingAngle)}\xB0`;
      ["blazar", "quasar", "seyfert"].forEach((m) => {
        this.angleButtons[m].classList.toggle("active", s.viewingMode === m);
      });
      const lumRounded = Math.round(s.luminosityPct);
      this.hudEddVal.textContent = `${lumRounded}%`;
      const eddWidth = Math.min(100, s.luminosityPct / 139 * 100);
      this.hudEddBar.style.width = `${eddWidth.toFixed(1)}%`;
      this.hudEddBar.classList.toggle("danger", s.luminosityPct > 100);
      this.hudEddBar.classList.toggle("gold", s.luminosityPct <= 100);
      const alignRounded = Math.round(s.jetAlignment);
      this.hudAlignVal.textContent = `${alignRounded}%`;
      this.hudAlignBar.style.width = `${alignRounded}%`;
      const fbRounded = Math.round(s.feedbackProgress);
      this.hudFeedbackVal.textContent = `${fbRounded}% (${s.galaxyFeedbackCount}\xD7)`;
      this.hudFeedbackBar.style.width = `${fbRounded}%`;
      this.hudEffVal.textContent = `${s.massConversionPct.toFixed(1)}%`;
      if (document.activeElement !== this.sliderInflow) {
        this.sliderInflow.value = String(s.gasInflow);
      }
      if (document.activeElement !== this.sliderTwist) {
        this.sliderTwist.value = String(s.magneticTwist);
      }
      this.hudInflowVal.textContent = `${s.gasInflow}%`;
      this.hudTwistVal.textContent = `${s.magneticTwist}%`;
      const chargeRounded = Math.round(s.jetCharge);
      const canLaunch = s.jetCharge >= 75 && s.hazard === "none" && s.jetActiveTimer <= 0;
      this.btnLaunchJet.classList.toggle("ready", canLaunch);
      if (s.jetActiveTimer > 0) {
        this.hudChargeSub.textContent = "JET BLASTING!";
      } else if (canLaunch) {
        this.hudChargeSub.textContent = `READY (${chargeRounded}%)`;
      } else {
        this.hudChargeSub.textContent = `CHARGE ${chargeRounded}%`;
      }
      if (s.hazard === "radiation_spike") {
        this.hazardBanner.classList.remove("hidden", "shear");
        this.hazardTitle.textContent = "HAZARD: RADIATION PRESSURE SPIKE!";
        this.hazardDesc.textContent = "Luminosity exceeded 100% Eddington\u2014fuel is blowing away! Lower Gas Inflow below 75%.";
      } else if (s.hazard === "magnetic_shear") {
        this.hazardBanner.classList.remove("hidden");
        this.hazardBanner.classList.add("shear");
        this.hazardTitle.textContent = "HAZARD: MAGNETIC SHEAR INSTABILITY!";
        this.hazardDesc.textContent = "Magnetic lines are over-twisted! Ease Magnetic Twist back toward 60\u201375% to align jets.";
      } else {
        this.hazardBanner.classList.add("hidden");
      }
      if (s.tutorialActive && s.tutorialStep < TUTORIAL_STEPS.length) {
        const step = TUTORIAL_STEPS[s.tutorialStep];
        this.wizardCard.classList.remove("hidden");
        this.wizardStepLabel.textContent = `CALIBRATION WIZARD \u2022 STEP ${s.tutorialStep + 1} / ${TUTORIAL_STEPS.length}`;
        this.wizardTitle.textContent = step.title;
        this.wizardBody.textContent = step.body;
      } else {
        this.wizardCard.classList.add("hidden");
      }
    }
  };

  // src/scenes/AGNSimScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var AGNSimScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    hud;
    onReadyCallback;
    bgSprite;
    diskMain;
    diskGlow;
    dustyTorus;
    blazarFlare;
    blazarFlareOuter;
    bgStarsGfx;
    recedingJetGfx;
    gasGfx;
    coreGfx;
    approachingJetGfx;
    fxGfx;
    centerX = 640;
    centerY = 360;
    unitScale = 1;
    simTime = 0;
    gasParticles = [];
    jetKnots = [];
    shockRings = [];
    galaxyClouds = [];
    bgStars = [];
    draggingAngle = false;
    lastDragY = 0;
    unsubSimListeners = [];
    constructor() {
      super({ key: "AGNSimScene" });
    }
    bindSystems(sim, audio, hud, onReady) {
      this.sim = sim;
      this.audio = audio;
      this.hud = hud;
      this.onReadyCallback = onReady;
    }
    preload() {
      this.load.image("cosmic_bg", "assets/backgrounds/cosmic_starfield.png");
      this.load.image("accretion_disk", "assets/sprites/accretion_disk.png");
      this.load.image("dusty_torus", "assets/sprites/dusty_torus.png");
      this.load.image("jet_flare", "assets/sprites/jet_flare.png");
    }
    create() {
      this.simTime = 0;
      this.draggingAngle = false;
      this.lastDragY = 0;
      this.shockRings = [];
      this.initParticles();
      this.bgSprite = this.add.image(0, 0, "cosmic_bg").setOrigin(0.5).setDepth(0);
      this.bgStarsGfx = this.add.graphics().setDepth(1);
      this.recedingJetGfx = this.add.graphics().setDepth(2);
      this.gasGfx = this.add.graphics().setDepth(3);
      this.diskMain = this.add.image(0, 0, "accretion_disk").setOrigin(0.5).setDepth(4);
      this.diskGlow = this.add.image(0, 0, "accretion_disk").setOrigin(0.5).setDepth(4.2).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.55);
      this.coreGfx = this.add.graphics().setDepth(5);
      this.dustyTorus = this.add.image(0, 0, "dusty_torus").setOrigin(0.5).setDepth(6).setAlpha(0);
      this.approachingJetGfx = this.add.graphics().setDepth(7);
      this.blazarFlareOuter = this.add.image(0, 0, "jet_flare").setOrigin(0.5).setDepth(7.4).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.35);
      this.blazarFlare = this.add.image(0, 0, "jet_flare").setOrigin(0.5).setDepth(7.6).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.55);
      this.fxGfx = this.add.graphics().setDepth(8);
      this.handleResize(this.scale.gameSize);
      this.scale.on("resize", this.handleResize, this);
      this.input.on("pointerdown", (p) => {
        if (this.sim?.state.screen !== "playing") return;
        this.draggingAngle = true;
        this.lastDragY = p.y;
      });
      this.input.on("pointermove", (p) => {
        if (!this.draggingAngle || !p.isDown || this.sim?.state.screen !== "playing") return;
        const dy = p.y - this.lastDragY;
        this.lastDragY = p.y;
        if (Math.abs(dy) > 0.5) {
          this.sim.nudgeViewingAngle(dy * 0.25);
        }
      });
      this.input.on("pointerup", () => {
        this.draggingAngle = false;
      });
      this.bindSimulationEffects();
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
        this.unsubSimListeners.forEach((fn) => fn());
        this.unsubSimListeners = [];
      });
      this.onReadyCallback?.();
    }
    bindSimulationEffects() {
      this.unsubSimListeners.forEach((fn) => fn());
      this.unsubSimListeners = [];
      if (!this.sim) return;
      const onJetLaunch = (power) => {
        this.cameras.main.shake(420, 8e-3 + power * 6e-3);
        this.shockRings.push(
          { radius: 22 * this.unitScale, maxRadius: 340 * this.unitScale, alpha: 0.95, color: 13203711, lineWidth: 5 },
          { radius: 14 * this.unitScale, maxRadius: 240 * this.unitScale, alpha: 0.85, color: 16777215, lineWidth: 3 },
          { radius: 30 * this.unitScale, maxRadius: 420 * this.unitScale, alpha: 0.65, color: 16303714, lineWidth: 2 }
        );
      };
      const onFeedback = () => {
        this.cameras.main.shake(260, 5e-3);
        for (const cloud of this.galaxyClouds) {
          cloud.feedbackGlow = 1;
        }
        this.shockRings.push({
          radius: 40 * this.unitScale,
          maxRadius: Math.max(this.scale.width, this.scale.height) * 0.68,
          alpha: 0.9,
          color: 6088447,
          lineWidth: 4
        });
      };
      const onHazard = (hazard) => {
        this.cameras.main.shake(260, 7e-3);
        const color = hazard === "radiation_spike" ? 16755268 : 13921279;
        this.shockRings.push({
          radius: 30 * this.unitScale,
          maxRadius: 360 * this.unitScale,
          alpha: 0.9,
          color,
          lineWidth: 5
        });
        if (hazard === "radiation_spike") {
          for (const p of this.gasParticles) {
            p.blownOut = 1;
          }
        }
      };
      this.sim.on("jet_launch", onJetLaunch);
      this.sim.on("galaxy_feedback", onFeedback);
      this.sim.on("hazard_start", onHazard);
      this.unsubSimListeners.push(
        () => this.sim.off("jet_launch", onJetLaunch),
        () => this.sim.off("galaxy_feedback", onFeedback),
        () => this.sim.off("hazard_start", onHazard)
      );
    }
    initParticles() {
      this.gasParticles = [];
      for (let i = 0; i < 54; i++) {
        this.gasParticles.push({
          angle: Math.random() * Math.PI * 2,
          radius: 0.35 + Math.random() * 1.15,
          speed: 0.55 + Math.random() * 1.1,
          size: 1.5 + Math.random() * 2.8,
          hue: Math.random(),
          blownOut: 0
        });
      }
      this.jetKnots = [];
      for (let i = 0; i < 24; i++) {
        this.jetKnots.push({
          dist: Math.random(),
          speed: 0.55 + Math.random() * 0.65,
          size: 4 + Math.random() * 8,
          side: i % 2 === 0 ? 1 : -1
        });
      }
      this.galaxyClouds = [];
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + i % 2 * 0.18;
        this.galaxyClouds.push({
          angle: a,
          distRatio: 0.36 + i % 3 * 0.06,
          size: 18 + i % 3 * 9,
          feedbackGlow: 0
        });
      }
      this.bgStars = [];
      for (let i = 0; i < 65; i++) {
        this.bgStars.push({
          nx: Math.random(),
          ny: Math.random(),
          size: 0.8 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          tint: i % 5 === 0 ? 16770216 : i % 7 === 0 ? 14267391 : 16777215
        });
      }
    }
    handleResize(gameSize) {
      const w = Math.max(320, gameSize.width);
      const h = Math.max(240, gameSize.height);
      this.cameras.main.setViewport(0, 0, w, h);
      this.centerX = w * 0.5;
      const yOffset = w < 680 ? h * 0.04 : h < 460 ? -h * 0.04 : h * 0.035;
      this.centerY = h * 0.5 + yOffset;
      this.unitScale = Math.min(w, h) / 720;
      if (this.bgSprite) {
        this.bgSprite.setPosition(w * 0.5, h * 0.5);
        const scaleX = w / this.bgSprite.width;
        const scaleY = h / this.bgSprite.height;
        this.bgSprite.setScale(Math.max(scaleX, scaleY) * 1.04);
      }
    }
    update(_time, deltaMs) {
      if (!this.sim) return;
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.sim.step(dt);
      this.simTime += this.sim.state.paused ? 0 : dt;
      const s = this.sim.state;
      const rumbleLevel = s.screen === "playing" && !s.paused ? s.jetActiveTimer > 0 ? 0.95 : s.jetCharge / 100 * 0.45 + (s.luminosityPct > 100 ? 0.35 : 0) : 0;
      this.audio?.updateAmbientRumble(rumbleLevel, s.screen === "playing" && !s.paused);
      this.hud?.sync(s);
      this.renderScene(dt);
    }
    renderScene(dt) {
      const s = this.sim.state;
      const w = this.scale.width;
      const h = this.scale.height;
      const cx = this.centerX;
      const cy = this.centerY;
      const u = this.unitScale;
      const angleRad = import_phaser.default.Math.DegToRad(s.viewingAngle);
      const sinA = Math.sin(angleRad);
      const cosA = Math.cos(angleRad);
      const blazarFactor = Math.pow(Math.max(0, 1 - s.viewingAngle / 28), 1.8);
      const seyfertFactor = import_phaser.default.Math.Clamp((s.viewingAngle - 46) / 36, 0, 1);
      this.bgSprite.rotation = Math.sin(this.simTime * 0.04) * 0.025;
      this.bgStarsGfx.clear();
      for (const star of this.bgStars) {
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.simTime * 2.2 + star.phase));
        this.bgStarsGfx.fillStyle(star.tint, tw * 0.75);
        this.bgStarsGfx.fillCircle(star.nx * w, star.ny * h, star.size);
      }
      const galaxyRadBase = Math.min(w, h);
      for (const cloud of this.galaxyClouds) {
        cloud.angle += dt * 0.04;
        cloud.feedbackGlow = Math.max(0, cloud.feedbackGlow - dt * 0.25);
        const gx = cx + Math.cos(cloud.angle) * galaxyRadBase * cloud.distRatio * 1.15;
        const gy = cy + Math.sin(cloud.angle) * galaxyRadBase * cloud.distRatio * 0.78;
        const glow = 0.14 + cloud.feedbackGlow * 0.55;
        const col = cloud.feedbackGlow > 0.15 ? 6088447 : 16303714;
        this.bgStarsGfx.fillStyle(col, glow * 0.35);
        this.bgStarsGfx.fillCircle(gx, gy, cloud.size * u * (1 + cloud.feedbackGlow * 0.5));
        this.bgStarsGfx.fillStyle(16777215, glow * 0.55);
        this.bgStarsGfx.fillCircle(gx, gy, cloud.size * u * 0.24);
        if (cloud.feedbackGlow > 0.05) {
          this.bgStarsGfx.lineStyle(2, 6088447, cloud.feedbackGlow * 0.75);
          this.bgStarsGfx.strokeCircle(gx, gy, cloud.size * u * (1.2 + (1 - cloud.feedbackGlow) * 1.5));
        }
      }
      const axisTilt = import_phaser.default.Math.DegToRad(-24);
      const jetDirX = Math.sin(axisTilt);
      const jetDirY = -Math.cos(axisTilt);
      const perpX = -jetDirY;
      const perpY = jetDirX;
      const maxJetLen = Math.max(w, h) * 0.58 * (0.2 + 0.85 * sinA) * (0.45 + 0.75 * s.jetPower);
      const jetBaseWidth = (18 + s.jetPower * 22) * u * (1 + (1 - s.jetAlignment / 100) * 0.55);
      for (const k of this.jetKnots) {
        if (!s.paused) {
          k.dist += dt * k.speed * (0.65 + s.jetPower * 1.45);
          if (k.dist > 1) k.dist -= 1;
        }
      }
      this.recedingJetGfx.clear();
      if (s.viewingAngle > 10) {
        const recedeAlpha = import_phaser.default.Math.Clamp((s.viewingAngle - 10) / 30, 0, 1) * (0.35 + 0.65 * s.jetPower);
        this.drawJetBeam(
          this.recedingJetGfx,
          cx,
          cy,
          -jetDirX,
          -jetDirY,
          perpX,
          perpY,
          maxJetLen * 0.92,
          jetBaseWidth * 0.9,
          recedeAlpha * 0.85,
          -1
        );
      }
      this.gasGfx.clear();
      const diskRx = (175 + s.diskMass * 0.65) * u;
      const diskRy = diskRx * Math.max(0.18, cosA);
      const inflowSpeed = 0.4 + s.gasInflow / 100 * 1.8;
      for (const p of this.gasParticles) {
        if (!s.paused) {
          p.angle += dt * p.speed * inflowSpeed * (1.2 / Math.max(0.35, p.radius));
          if (s.hazard === "radiation_spike" || p.blownOut > 0.05) {
            p.radius += dt * (1.1 + p.blownOut * 1.4);
            p.blownOut = Math.max(0, p.blownOut - dt * 0.6);
            if (p.radius > 2.2) {
              p.radius = 0.42 + Math.random() * 0.35;
            }
          } else {
            p.radius -= dt * (0.14 + s.gasInflow / 100 * 0.28);
            if (p.radius < 0.28) {
              p.radius = 1.15 + Math.random() * 0.55;
            }
          }
        }
        const px = cx + Math.cos(p.angle) * diskRx * p.radius;
        const py = cy + Math.sin(p.angle) * diskRy * p.radius;
        const alpha = import_phaser.default.Math.Clamp(1.3 - p.radius * 0.65, 0.12, 0.9) * (0.35 + s.gasInflow / 130);
        const col = s.hazard === "radiation_spike" ? 16774072 : p.hue > 0.45 ? 16303714 : 16751421;
        this.gasGfx.fillStyle(col, alpha);
        this.gasGfx.fillCircle(px, py, p.size * u);
      }
      const baseDiskScale = (0.72 + s.diskMass / 100 * 0.32) * u;
      const diskScaleY = Math.max(0.16, cosA) * baseDiskScale;
      const spinRate = 0.45 + s.luminosityPct / 100 * 1.55;
      const diskRot = this.simTime * spinRate;
      this.diskMain.setPosition(cx, cy);
      this.diskMain.setScale(baseDiskScale, diskScaleY);
      this.diskMain.setRotation(diskRot * 0.35);
      this.diskMain.setAlpha(0.72 + Math.min(0.28, s.luminosityPct / 340));
      this.diskGlow.setPosition(cx, cy);
      this.diskGlow.setScale(baseDiskScale * (1.02 + Math.sin(this.simTime * 5) * 0.025), diskScaleY * 1.04);
      this.diskGlow.setRotation(-diskRot * 0.22);
      const glowAlpha = import_phaser.default.Math.Clamp(0.22 + s.luminosityPct / 110 * 0.65, 0.15, 0.95);
      this.diskGlow.setAlpha(glowAlpha);
      if (s.luminosityPct > 100) {
        this.diskGlow.setTint(16773314);
      } else {
        this.diskGlow.clearTint();
      }
      this.coreGfx.clear();
      const bhRadius = 34 * u * (1 - seyfertFactor * 0.2);
      const lensAlpha = (0.45 + Math.min(0.5, s.luminosityPct / 180)) * (1 - seyfertFactor * 0.55);
      this.coreGfx.lineStyle(5 * u, 16303714, lensAlpha * 0.55);
      this.coreGfx.strokeCircle(cx, cy, bhRadius * 1.24);
      this.coreGfx.lineStyle(2.2 * u, 16775126, lensAlpha * 0.92);
      this.coreGfx.strokeCircle(cx, cy, bhRadius * 1.07);
      this.coreGfx.fillStyle(197128, 1);
      this.coreGfx.fillCircle(cx, cy, bhRadius);
      this.dustyTorus.setPosition(cx, cy + 6 * u);
      this.dustyTorus.setScale(baseDiskScale * 1.18, baseDiskScale * (0.68 + seyfertFactor * 0.36));
      this.dustyTorus.setAlpha(seyfertFactor * 0.96);
      this.approachingJetGfx.clear();
      const approachAlpha = import_phaser.default.Math.Clamp(0.45 + s.jetPower * 0.65, 0.25, 1);
      if (s.viewingAngle > 8) {
        this.drawJetBeam(
          this.approachingJetGfx,
          cx,
          cy,
          jetDirX,
          jetDirY,
          perpX,
          perpY,
          maxJetLen,
          jetBaseWidth,
          approachAlpha,
          1
        );
      }
      const blazarFlicker = 1 + Math.sin(this.simTime * 19) * 0.08 * blazarFactor + Math.cos(this.simTime * 31) * 0.05 * blazarFactor;
      const burstScale = s.jetActiveTimer > 0 ? 1.38 : 1;
      const flareScale = (0.28 + s.jetPower * 0.34 + blazarFactor * 0.85) * u * blazarFlicker * burstScale;
      const flareAlpha = import_phaser.default.Math.Clamp(
        (0.25 + s.jetPower * 0.45 + blazarFactor * 0.65) * (1 - seyfertFactor * 0.68),
        0.08,
        1
      );
      this.blazarFlare.setPosition(cx, cy);
      this.blazarFlare.setScale(flareScale);
      this.blazarFlare.setRotation(this.simTime * (0.4 + blazarFactor * 0.9));
      this.blazarFlare.setAlpha(flareAlpha);
      this.blazarFlareOuter.setPosition(cx, cy);
      this.blazarFlareOuter.setScale(flareScale * 1.55);
      this.blazarFlareOuter.setRotation(-this.simTime * 0.28);
      this.blazarFlareOuter.setAlpha(flareAlpha * (0.42 + blazarFactor * 0.4));
      if (blazarFactor > 0.4 && s.jetPower > 0.35 && Math.random() < dt * (2.5 + s.jetPower * 4)) {
        this.shockRings.push({
          radius: 18 * u,
          maxRadius: 260 * u * (0.7 + s.jetPower * 0.6),
          alpha: 0.65 * blazarFactor,
          color: 13203711,
          lineWidth: 2.5
        });
      }
      this.fxGfx.clear();
      for (let i = this.shockRings.length - 1; i >= 0; i--) {
        const ring = this.shockRings[i];
        if (!s.paused) {
          ring.radius += dt * (260 * u);
          ring.alpha = Math.max(0, ring.alpha * (1 - dt * 1.45));
        }
        if (ring.radius >= ring.maxRadius || ring.alpha <= 0.02) {
          this.shockRings.splice(i, 1);
          continue;
        }
        this.fxGfx.lineStyle(ring.lineWidth, ring.color, ring.alpha);
        this.fxGfx.strokeCircle(cx, cy, ring.radius);
      }
    }
    drawJetBeam(gfx, cx, cy, dirX, dirY, perpX, perpY, length, baseWidth, alpha, side) {
      const s = this.sim.state;
      const segments = 16;
      const wobbleAmp = (s.shearWobble * 34 + (s.hazard === "magnetic_shear" ? 24 : 0)) * this.unitScale;
      const twistFreq = 0.03 + s.magneticTwist / 100 * 0.07;
      const layers = [
        { widthMult: 1.65, color: 8072447, alphaMult: 0.24 },
        { widthMult: 0.95, color: 11953919, alphaMult: 0.56 },
        { widthMult: 0.36, color: 16246527, alphaMult: 0.92 }
      ];
      for (const layer of layers) {
        let prevX = cx;
        let prevY = cy;
        for (let i = 1; i <= segments; i++) {
          const t = i / segments;
          const dist = t * length;
          const shearOffset = Math.sin(t * 7.5 - this.simTime * 9 * side) * wobbleAmp * t;
          const nx = cx + dirX * dist + perpX * shearOffset;
          const ny = cy + dirY * dist + perpY * shearOffset;
          const width = baseWidth * layer.widthMult * (0.42 + t * 0.95);
          const segAlpha = alpha * layer.alphaMult * (1 - t * 0.72);
          gfx.lineStyle(width, layer.color, segAlpha);
          gfx.beginPath();
          gfx.moveTo(prevX, prevY);
          gfx.lineTo(nx, ny);
          gfx.strokePath();
          prevX = nx;
          prevY = ny;
        }
      }
      const helixWidth = baseWidth * (0.95 + (1 - s.jetAlignment / 100) * 0.8);
      const helixColor = s.hazard === "magnetic_shear" ? 16739302 : 13934335;
      for (let strand = 0; strand < 2; strand++) {
        const phaseOffset = strand * Math.PI;
        gfx.lineStyle(1.8 * this.unitScale, helixColor, alpha * 0.55);
        gfx.beginPath();
        for (let i = 0; i <= 52; i++) {
          const t = i / 52;
          const dist = t * length * 0.92;
          const shearOffset = Math.sin(t * 7.5 - this.simTime * 9 * side) * wobbleAmp * t;
          const helixOffset = Math.sin(dist * twistFreq - this.simTime * 7.5 + phaseOffset) * helixWidth * (0.45 + t * 0.85);
          const px = cx + dirX * dist + perpX * (shearOffset + helixOffset);
          const py = cy + dirY * dist + perpY * (shearOffset + helixOffset);
          if (i === 0) gfx.moveTo(px, py);
          else gfx.lineTo(px, py);
        }
        gfx.strokePath();
      }
      for (const k of this.jetKnots) {
        if (k.side !== side) continue;
        const t = k.dist;
        const dist = t * length;
        const shearOffset = Math.sin(t * 7.5 - this.simTime * 9 * side) * wobbleAmp * t;
        const kx = cx + dirX * dist + perpX * shearOffset;
        const ky = cy + dirY * dist + perpY * shearOffset;
        const kAlpha = alpha * (1 - t * 0.85);
        gfx.fillStyle(16777215, kAlpha * 0.9);
        gfx.fillCircle(kx, ky, k.size * this.unitScale * (0.5 + s.jetPower * 0.45));
        gfx.fillStyle(13139455, kAlpha * 0.45);
        gfx.fillCircle(kx, ky, k.size * this.unitScale * 1.45);
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  var AGNSimulation = class extends eventemitter3_default {
    state;
    hadSpikeBefore = false;
    constructor(saved) {
      super();
      this.state = {
        screen: "title",
        score: 0,
        highScore: Number.isFinite(saved?.highScore) ? Number(saved.highScore) : 0,
        lives: 3,
        gasInflow: 38,
        magneticTwist: 44,
        viewingAngle: ANGLE_PRESETS.quasar,
        targetViewingAngle: ANGLE_PRESETS.quasar,
        viewingMode: "quasar",
        diskMass: 52,
        luminosityPct: 48,
        massConversionPct: 24.5,
        jetCharge: 0,
        jetActiveTimer: 0,
        jetPower: 0.25,
        jetAlignment: 88,
        shearWobble: 0,
        hazard: "none",
        radiationPressureTimer: 0,
        shearStressTimer: 0,
        feedbackProgress: 0,
        galaxyFeedbackCount: 0,
        jetsLaunched: 0,
        rankIndex: 0,
        activeMissionIndex: 0,
        completedMissions: [],
        anglesObserved: ["quasar"],
        recoveredFromSpike: false,
        tutorialActive: !saved?.tutorialCompleted,
        tutorialStep: 0,
        autoPopupsEnabled: saved?.autoPopupsEnabled ?? true,
        seenConcepts: Array.isArray(saved?.seenConcepts) ? [...saved.seenConcepts] : [],
        paused: false,
        player: {
          inflow: 38,
          twist: 44,
          viewingMode: "quasar",
          rank: RANKS[0].name
        }
      };
    }
    startGame(skipTutorial = false) {
      this.state.screen = "playing";
      this.state.paused = false;
      this.state.diskMass = this.state.gasInflow;
      this.state.luminosityPct = Math.round(this.state.gasInflow * 1.08);
      if (skipTutorial) {
        this.state.tutorialActive = false;
      }
      this.emit("state_changed", this.state);
    }
    setPaused(paused) {
      this.state.paused = paused;
    }
    setGasInflow(value) {
      this.state.gasInflow = clamp(Math.round(value), 0, 100);
      this.state.player.inflow = this.state.gasInflow;
    }
    setMagneticTwist(value) {
      this.state.magneticTwist = clamp(Math.round(value), 0, 100);
      this.state.player.twist = this.state.magneticTwist;
    }
    setViewingMode(mode) {
      this.state.viewingMode = mode;
      this.state.targetViewingAngle = ANGLE_PRESETS[mode];
      this.state.player.viewingMode = mode;
      if (!this.state.anglesObserved.includes(mode)) {
        this.state.anglesObserved.push(mode);
        this.addScore(40);
      }
      this.emit("angle_change", mode, this.state.targetViewingAngle);
      if (mode === "blazar") {
        this.discoverConcept("blazar_view");
      } else if (mode === "seyfert") {
        this.discoverConcept("seyfert_view");
      }
    }
    nudgeViewingAngle(deltaDeg) {
      const next = clamp(this.state.targetViewingAngle + deltaDeg, 2, 88);
      this.state.targetViewingAngle = next;
      let nextMode = "quasar";
      if (next <= 16) nextMode = "blazar";
      else if (next >= 66) nextMode = "seyfert";
      if (nextMode !== this.state.viewingMode) {
        this.state.viewingMode = nextMode;
        this.state.player.viewingMode = nextMode;
        if (!this.state.anglesObserved.includes(nextMode)) {
          this.state.anglesObserved.push(nextMode);
          this.addScore(40);
        }
        if (nextMode === "blazar") this.discoverConcept("blazar_view");
        if (nextMode === "seyfert") this.discoverConcept("seyfert_view");
        this.emit("angle_change", nextMode, next);
      }
    }
    launchJet() {
      const s = this.state;
      if (s.screen !== "playing" || s.jetCharge < 75 || s.hazard !== "none") {
        return false;
      }
      const quality = clamp(s.jetAlignment / 100, 0.5, 1);
      const effBonus = Math.round(s.massConversionPct / 40 * 60);
      const points = Math.round((90 + effBonus) * quality);
      s.jetCharge = 0;
      s.jetActiveTimer = 3.2;
      s.jetsLaunched += 1;
      this.addScore(points);
      this.emit("jet_launch", quality);
      s.feedbackProgress += Math.round(38 + quality * 14);
      if (s.feedbackProgress >= 100) {
        s.feedbackProgress -= 100;
        s.galaxyFeedbackCount += 1;
        this.addScore(180);
        this.emit("galaxy_feedback", s.galaxyFeedbackCount);
        this.discoverConcept("galaxy_feedback");
      }
      this.checkProgression();
      return true;
    }
    restartWizard() {
      this.state.tutorialActive = true;
      this.state.tutorialStep = 0;
      this.emit("tutorial_step", 0);
    }
    skipWizard() {
      this.state.tutorialActive = false;
      this.emit("tutorial_done");
    }
    setAutoPopups(enabled) {
      this.state.autoPopupsEnabled = enabled;
    }
    getOptimalTwist() {
      return clamp(44 + this.state.gasInflow * 0.34, 48, 82);
    }
    step(dtRaw) {
      const dt = clamp(dtRaw, 0, 0.1);
      const s = this.state;
      s.viewingAngle += (s.targetViewingAngle - s.viewingAngle) * Math.min(1, dt * 5.5);
      if (s.screen === "title") {
        s.luminosityPct = 76 + Math.sin(performance.now() * 12e-4) * 6;
        s.massConversionPct = 36.8;
        s.jetPower = 0.72 + Math.sin(performance.now() * 2e-3) * 0.08;
        s.jetAlignment = 95;
        s.shearWobble = 0;
        return;
      }
      if (s.paused) {
        return;
      }
      const targetDiskMass = s.hazard === "radiation_spike" ? Math.max(15, s.gasInflow * 0.38) : s.gasInflow;
      const massRate = s.hazard === "radiation_spike" ? 1.8 : 2.6;
      s.diskMass += (targetDiskMass - s.diskMass) * Math.min(1, dt * massRate);
      const baseLum = s.diskMass * 1.08 + Math.max(0, s.gasInflow - 80) * 1.85;
      const targetLum = s.hazard === "radiation_spike" ? Math.max(45, baseLum * 0.72) : baseLum;
      s.luminosityPct += (clamp(targetLum, 0, 145) - s.luminosityPct) * Math.min(1, dt * 3.4);
      if (s.luminosityPct < 10) {
        s.massConversionPct = s.luminosityPct * 0.8;
      } else if (s.luminosityPct <= 96) {
        s.massConversionPct = clamp(12 + s.luminosityPct / 95 * 28, 0, 40);
      } else {
        s.massConversionPct = clamp(40 - (s.luminosityPct - 96) * 0.45, 18, 40);
      }
      if (s.gasInflow >= 60 && s.luminosityPct >= 72) {
        this.discoverConcept("eddington_limit");
      }
      const optimalTwist = this.getOptimalTwist();
      const twistDiff = Math.abs(s.magneticTwist - optimalTwist);
      const overTorqued = s.magneticTwist > 87;
      const misaligned = s.gasInflow > 35 && twistDiff > 30;
      const targetAlignment = clamp(100 - twistDiff * 1.45 - (overTorqued ? (s.magneticTwist - 87) * 3.5 : 0), 15, 100);
      s.jetAlignment += (targetAlignment - s.jetAlignment) * Math.min(1, dt * 4);
      if (s.luminosityPct > 100 && s.gasInflow > 84) {
        s.radiationPressureTimer += dt;
      } else {
        s.radiationPressureTimer = Math.max(0, s.radiationPressureTimer - dt * 1.6);
      }
      if (overTorqued || misaligned) {
        s.shearStressTimer += dt;
      } else {
        s.shearStressTimer = Math.max(0, s.shearStressTimer - dt * 1.8);
      }
      const prevHazard = s.hazard;
      if (s.hazard === "none") {
        if (s.radiationPressureTimer >= 2.2) {
          s.hazard = "radiation_spike";
          this.hadSpikeBefore = true;
          s.jetCharge = Math.max(0, s.jetCharge - 28);
          this.emit("hazard_start", "radiation_spike");
          this.discoverConcept("radiation_spike");
        } else if (s.shearStressTimer >= 2.3) {
          s.hazard = "magnetic_shear";
          s.jetCharge = Math.max(0, s.jetCharge - 20);
          this.emit("hazard_start", "magnetic_shear");
          this.discoverConcept("magnetic_shear");
        }
      } else if (s.hazard === "radiation_spike") {
        s.jetCharge = Math.max(0, s.jetCharge - dt * 14);
        if (s.gasInflow <= 76 && s.radiationPressureTimer <= 0.3) {
          s.hazard = "none";
          if (this.hadSpikeBefore && !s.recoveredFromSpike) {
            s.recoveredFromSpike = true;
            this.addScore(60);
          }
          this.emit("hazard_clear", prevHazard);
        }
      } else if (s.hazard === "magnetic_shear") {
        s.jetCharge = Math.max(0, s.jetCharge - dt * 10);
        if (!overTorqued && twistDiff <= 22 && s.shearStressTimer <= 0.3) {
          s.hazard = "none";
          this.emit("hazard_clear", prevHazard);
        }
      }
      const targetWobble = s.hazard === "magnetic_shear" ? 1 : clamp((100 - s.jetAlignment) / 95, 0, 0.35);
      s.shearWobble += (targetWobble - s.shearWobble) * Math.min(1, dt * 5);
      if (s.jetActiveTimer > 0) {
        s.jetActiveTimer = Math.max(0, s.jetActiveTimer - dt);
      } else if (s.hazard === "none" && s.luminosityPct >= 52 && s.luminosityPct <= 101 && s.jetAlignment >= 62) {
        const sweetFactor = clamp((s.luminosityPct - 45) / 45, 0.35, 1.15) * (s.jetAlignment / 100);
        s.jetCharge = clamp(s.jetCharge + dt * 24 * sweetFactor, 0, 100);
        if (s.jetCharge >= 100) {
          this.launchJet();
        }
      } else {
        s.jetCharge = Math.max(0, s.jetCharge - dt * 6);
      }
      const baseJet = s.hazard === "radiation_spike" ? 0.08 : clamp(s.luminosityPct / 110, 0.06, 0.52) * (s.jetAlignment / 100);
      const burstBoost = s.jetActiveTimer > 0 ? 0.65 * Math.min(1, s.jetActiveTimer / 0.6) : s.jetCharge / 100 * 0.28;
      const targetJetPower = clamp(baseJet + burstBoost, 0.05, 1.2);
      s.jetPower += (targetJetPower - s.jetPower) * Math.min(1, dt * 6);
      this.checkProgression();
    }
    addScore(points) {
      this.state.score += points;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
      }
      let nextRank = 0;
      for (let i = RANKS.length - 1; i >= 0; i--) {
        if (this.state.score >= RANKS[i].minScore) {
          nextRank = i;
          break;
        }
      }
      this.state.rankIndex = nextRank;
      this.state.player.rank = RANKS[nextRank].name;
    }
    discoverConcept(id) {
      if (this.state.seenConcepts.includes(id)) return;
      this.state.seenConcepts.push(id);
      if (this.state.autoPopupsEnabled && this.state.screen === "playing") {
        this.emit("concept_discovered", id);
      }
    }
    checkProgression() {
      const s = this.state;
      if (s.tutorialActive && s.tutorialStep < TUTORIAL_STEPS.length) {
        const stepDef = TUTORIAL_STEPS[s.tutorialStep];
        if (stepDef.check(s)) {
          s.tutorialStep += 1;
          this.addScore(35);
          if (s.tutorialStep >= TUTORIAL_STEPS.length) {
            s.tutorialActive = false;
            this.emit("tutorial_done");
          } else {
            this.emit("tutorial_step", s.tutorialStep);
          }
        }
      }
      if (s.activeMissionIndex < MISSIONS.length) {
        const mission = MISSIONS[s.activeMissionIndex];
        if (!s.completedMissions.includes(mission.id) && mission.check(s)) {
          s.completedMissions.push(mission.id);
          this.addScore(mission.reward);
          s.activeMissionIndex += 1;
          this.emit("mission_complete", mission.title, mission.reward);
        }
      }
    }
    buildSaveData(muted) {
      return {
        schemaVersion: 1,
        highScore: this.state.highScore,
        seenConcepts: [...this.state.seenConcepts],
        tutorialCompleted: !this.state.tutorialActive && this.state.tutorialStep >= TUTORIAL_STEPS.length,
        autoPopupsEnabled: this.state.autoPopupsEnabled,
        muted
      };
    }
  };

  // src/main.ts
  var SAVE_KEY = "quasar_jet_lab_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    seenConcepts: [],
    tutorialCompleted: false,
    autoPopupsEnabled: true,
    muted: false
  };
  async function boot() {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 400))
      ]);
    }
    const savedRaw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    const saved = {
      ...DEFAULT_SAVE,
      ...savedRaw && typeof savedRaw === "object" ? savedRaw : {}
    };
    const sim = new AGNSimulation(saved);
    const audio = new LabAudio(saved.muted);
    const persistSave = () => {
      void saveState(SAVE_KEY, sim.buildSaveData(audio.isMuted()));
    };
    const hud = new LabHUD(sim, audio, persistSave);
    const agnScene = new AGNSimScene();
    agnScene.bindSystems(sim, audio, hud, () => {
      hud.markSceneReady();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#05040d",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [agnScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          sim.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          sim.setPaused(false);
        });
      }
    });
    registerAutoSave(
      () => ({ [SAVE_KEY]: sim.buildSaveData(audio.isMuted()) }),
      { intervalMs: 12e3 }
    );
    window.addEventListener("keydown", (e) => {
      if (sim.state.screen === "title") {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          const startBtn = document.getElementById("btn-start");
          startBtn?.click();
        }
        return;
      }
      if (e.code === "Escape") {
        hud.dismissModals();
        return;
      }
      if (e.code === "KeyG") {
        e.preventDefault();
        hud.toggleGlossary();
        return;
      }
      if (e.code === "KeyM") {
        e.preventDefault();
        const muteBtn = document.getElementById("btn-mute");
        muteBtn?.click();
        return;
      }
      if (sim.state.paused) return;
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        sim.setGasInflow(sim.state.gasInflow + 4);
      } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        sim.setGasInflow(sim.state.gasInflow - 4);
      } else if (e.code === "ArrowUp" || e.code === "KeyW") {
        sim.setMagneticTwist(sim.state.magneticTwist + 4);
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        sim.setMagneticTwist(sim.state.magneticTwist - 4);
      } else if (e.code === "Space") {
        e.preventDefault();
        void audio.unlockAndStart();
        sim.launchJet();
      } else if (e.code === "Digit1") {
        sim.setViewingMode("blazar");
      } else if (e.code === "Digit2") {
        sim.setViewingMode("quasar");
      } else if (e.code === "Digit3") {
        sim.setViewingMode("seyfert");
      }
    });
    window.game = {
      get state() {
        return sim.state;
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.sync(sim.state);
      },
      pause() {
        sim.setPaused(true);
      },
      resume() {
        sim.setPaused(false);
      },
      startGame(skipTutorial = false) {
        sim.startGame(skipTutorial);
        hud.showGameplayHUD();
      },
      setControls(inflow, twist) {
        if (typeof inflow === "number") sim.setGasInflow(inflow);
        if (typeof twist === "number") sim.setMagneticTwist(twist);
        hud.sync(sim.state);
      },
      setViewingMode(mode) {
        sim.setViewingMode(mode);
        hud.sync(sim.state);
      },
      launchJet() {
        const ok = sim.launchJet();
        hud.sync(sim.state);
        return ok;
      },
      dismissModals() {
        hud.dismissModals();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVFpeENZVC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9jb250ZW50LnRzIiwgIi4uL3NyYy9odWQudHMiLCAiLi4vc3JjL3NjZW5lcy9BR05TaW1TY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IExhYkhVRCB9IGZyb20gJy4vaHVkJztcbmltcG9ydCB7IEFHTlNpbVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQUdOU2ltU2NlbmUnO1xuaW1wb3J0IHsgQUdOU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IFNhdmVEYXRhLCBWaWV3aW5nTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdxdWFzYXJfamV0X2xhYl92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICBhdXRvUG9wdXBzRW5hYmxlZDogdHJ1ZSxcbiAgbXV0ZWQ6IGZhbHNlLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIE9GTCBmb250cyBzbyBDYW52YXMvRE9NIHR5cG9ncmFwaHkgcmVuZGVycyBjcmlzcGx5XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gd2luZG93LnNldFRpbWVvdXQocmVzb2x2ZSwgNDAwKSksXG4gICAgXSk7XG4gIH1cblxuICBjb25zdCBzYXZlZFJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHNhdmVkOiBTYXZlRGF0YSA9IHtcbiAgICAuLi5ERUZBVUxUX1NBVkUsXG4gICAgLi4uKHNhdmVkUmF3ICYmIHR5cGVvZiBzYXZlZFJhdyA9PT0gJ29iamVjdCcgPyBzYXZlZFJhdyA6IHt9KSxcbiAgfTtcblxuICBjb25zdCBzaW0gPSBuZXcgQUdOU2ltdWxhdGlvbihzYXZlZCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKHNhdmVkLm11dGVkKTtcblxuICBjb25zdCBwZXJzaXN0U2F2ZSA9ICgpID0+IHtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgc2ltLmJ1aWxkU2F2ZURhdGEoYXVkaW8uaXNNdXRlZCgpKSk7XG4gIH07XG5cbiAgY29uc3QgaHVkID0gbmV3IExhYkhVRChzaW0sIGF1ZGlvLCBwZXJzaXN0U2F2ZSk7XG4gIGNvbnN0IGFnblNjZW5lID0gbmV3IEFHTlNpbVNjZW5lKCk7XG5cbiAgYWduU2NlbmUuYmluZFN5c3RlbXMoc2ltLCBhdWRpbywgaHVkLCAoKSA9PiB7XG4gICAgaHVkLm1hcmtTY2VuZVJlYWR5KCk7XG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDUwNDBkJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gICAgfSxcbiAgICBzY2VuZTogW2FnblNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIHNpbS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBSZWdpc3RlciBwbGF0Zm9ybSBhdXRvLXNhdmVcbiAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiAoeyBbU0FWRV9LRVldOiBzaW0uYnVpbGRTYXZlRGF0YShhdWRpby5pc011dGVkKCkpIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICApO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZGVza3RvcCAmIGhhcmR3YXJlIGFjY2Vzc2liaWxpdHlcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcbiAgICAgICAgc3RhcnRCdG4/LmNsaWNrKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgIGh1ZC5kaXNtaXNzTW9kYWxzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGUuY29kZSA9PT0gJ0tleUcnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBodWQudG9nZ2xlR2xvc3NhcnkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZS5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGNvbnN0IG11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG4gICAgICBtdXRlQnRuPy5jbGljaygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzaW0uc3RhdGUucGF1c2VkKSByZXR1cm47XG5cbiAgICBpZiAoZS5jb2RlID09PSAnQXJyb3dSaWdodCcgfHwgZS5jb2RlID09PSAnS2V5RCcpIHtcbiAgICAgIHNpbS5zZXRHYXNJbmZsb3coc2ltLnN0YXRlLmdhc0luZmxvdyArIDQpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBlLmNvZGUgPT09ICdLZXlBJykge1xuICAgICAgc2ltLnNldEdhc0luZmxvdyhzaW0uc3RhdGUuZ2FzSW5mbG93IC0gNCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1VwJyB8fCBlLmNvZGUgPT09ICdLZXlXJykge1xuICAgICAgc2ltLnNldE1hZ25ldGljVHdpc3Qoc2ltLnN0YXRlLm1hZ25ldGljVHdpc3QgKyA0KTtcbiAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZS5jb2RlID09PSAnS2V5UycpIHtcbiAgICAgIHNpbS5zZXRNYWduZXRpY1R3aXN0KHNpbS5zdGF0ZS5tYWduZXRpY1R3aXN0IC0gNCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHZvaWQgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHNpbS5sYXVuY2hKZXQoKTtcbiAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0RpZ2l0MScpIHtcbiAgICAgIHNpbS5zZXRWaWV3aW5nTW9kZSgnYmxhemFyJyk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDInKSB7XG4gICAgICBzaW0uc2V0Vmlld2luZ01vZGUoJ3F1YXNhcicpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQzJykge1xuICAgICAgc2ltLnNldFZpZXdpbmdNb2RlKCdzZXlmZXJ0Jyk7XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGF1dG9tYXRlZCBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNpbS5zdGF0ZTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGh1ZC5zeW5jKHNpbS5zdGF0ZSk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0uc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZShza2lwVHV0b3JpYWwgPSBmYWxzZSkge1xuICAgICAgc2ltLnN0YXJ0R2FtZShza2lwVHV0b3JpYWwpO1xuICAgICAgaHVkLnNob3dHYW1lcGxheUhVRCgpO1xuICAgIH0sXG4gICAgc2V0Q29udHJvbHMoaW5mbG93PzogbnVtYmVyLCB0d2lzdD86IG51bWJlcikge1xuICAgICAgaWYgKHR5cGVvZiBpbmZsb3cgPT09ICdudW1iZXInKSBzaW0uc2V0R2FzSW5mbG93KGluZmxvdyk7XG4gICAgICBpZiAodHlwZW9mIHR3aXN0ID09PSAnbnVtYmVyJykgc2ltLnNldE1hZ25ldGljVHdpc3QodHdpc3QpO1xuICAgICAgaHVkLnN5bmMoc2ltLnN0YXRlKTtcbiAgICB9LFxuICAgIHNldFZpZXdpbmdNb2RlKG1vZGU6IFZpZXdpbmdNb2RlKSB7XG4gICAgICBzaW0uc2V0Vmlld2luZ01vZGUobW9kZSk7XG4gICAgICBodWQuc3luYyhzaW0uc3RhdGUpO1xuICAgIH0sXG4gICAgbGF1bmNoSmV0KCkge1xuICAgICAgY29uc3Qgb2sgPSBzaW0ubGF1bmNoSmV0KCk7XG4gICAgICBodWQuc3luYyhzaW0uc3RhdGUpO1xuICAgICAgcmV0dXJuIG9rO1xuICAgIH0sXG4gICAgZGlzbWlzc01vZGFscygpIHtcbiAgICAgIGh1ZC5kaXNtaXNzTW9kYWxzKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBIYXphcmRUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJ1bWJsZU9zYzogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBydW1ibGVHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGluaXRpYWxNdXRlZCA9IGZhbHNlKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuNDIsXG4gICAgICBzZnhWb2x1bWU6IDAuNjgsXG4gICAgICBtdXRlZDogaW5pdGlhbE11dGVkLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdxdWFzYXJfamV0X2xhYl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKG5leHQgJiYgdGhpcy5ydW1ibGVHYWluICYmIHRoaXMubWdyLmNvbnRleHQpIHtcbiAgICAgIHRoaXMucnVtYmxlR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSgwLCB0aGlzLm1nci5jb250ZXh0LmN1cnJlbnRUaW1lLCAwLjA1KTtcbiAgICB9XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1nci5zZXRNdXRlZChtdXRlZCk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgdW5sb2NrQW5kU3RhcnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9jb3NtaWNfYmdtLm1wMycsXG4gICAgICB9KTtcbiAgICAgIGlmIChyZXMubG9hZGVkLmluY2x1ZGVzKCdiZ20nKSAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjQyLCBmYWRlTXM6IDkwMCB9KTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40MiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICAgIHRoaXMuZW5zdXJlUnVtYmxlTm9kZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVSdW1ibGVOb2RlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWdyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4gfHwgdGhpcy5ydW1ibGVPc2MpIHJldHVybjtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kudmFsdWUgPSA0NjtcbiAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMTEwO1xuICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IDA7XG5cbiAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICBvc2Muc3RhcnQoKTtcblxuICAgIHRoaXMucnVtYmxlT3NjID0gb3NjO1xuICAgIHRoaXMucnVtYmxlR2FpbiA9IGdhaW47XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlQW1iaWVudFJ1bWJsZShpbnRlbnNpdHk6IG51bWJlciwgYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tZ3IuY29udGV4dDtcbiAgICBpZiAoIWN0eCB8fCAhdGhpcy5ydW1ibGVHYWluIHx8ICF0aGlzLnJ1bWJsZU9zYykgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCB0YXJnZXRHYWluID0gYWN0aXZlICYmICF0aGlzLm1nci5pc011dGVkKCkgPyBNYXRoLm1pbigwLjI0LCBNYXRoLm1heCgwLCBpbnRlbnNpdHkgKiAwLjIyKSkgOiAwO1xuICAgIGNvbnN0IHRhcmdldEZyZXEgPSA0MiArIE1hdGgubWluKDEsIE1hdGgubWF4KDAsIGludGVuc2l0eSkpICogMjg7XG4gICAgdGhpcy5ydW1ibGVHYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKHRhcmdldEdhaW4sIG5vdywgMC4xMik7XG4gICAgdGhpcy5ydW1ibGVPc2MuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSh0YXJnZXRGcmVxLCBub3csIDAuMTIpO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljayhwaXRjaCA9IDEpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1nci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLm1nci5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjIwICogcGl0Y2gsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDk0MCAqIHBpdGNoLCBub3cgKyAwLjA0NSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMSwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNik7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA2NSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUFuZ2xlU3dpdGNoKGFuZ2xlRGVnOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1nci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLm1nci5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBzdGFydEZyZXEgPSAyNjAgKyAoOTAgLSBhbmdsZURlZykgKiAzLjI7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShzdGFydEZyZXEgKiAwLjcyLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShzdGFydEZyZXEsIG5vdyArIDAuMTgpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTQsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjQpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4yNSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUpldExhdW5jaCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1nci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLm1nci5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyAxLiBQdW5jaHkgc3ViLWJhc3MgY29zbWljIHJ1bWJsZSBkcm9wXG4gICAgY29uc3Qgc3ViID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBzdWJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBzdWIudHlwZSA9ICdzaW5lJztcbiAgICBzdWIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDExOCwgbm93KTtcbiAgICBzdWIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMzYsIG5vdyArIDAuNzUpO1xuICAgIHN1YkdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjQ1LCBub3cpO1xuICAgIHN1YkdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjg1KTtcbiAgICBzdWIuY29ubmVjdChzdWJHYWluKTtcbiAgICBzdWJHYWluLmNvbm5lY3Qob3V0KTtcbiAgICBzdWIuc3RhcnQobm93KTtcbiAgICBzdWIuc3RvcChub3cgKyAwLjg4KTtcblxuICAgIC8vIDIuIENyaXNwIGJsYXppbmcgcGxhc21hIGJ1cnN0IChmaWx0ZXJlZCBub2lzZSlcbiAgICBjb25zdCBidWZmZXJTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIDAuNjUpO1xuICAgIGNvbnN0IG5vaXNlQnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IG5vaXNlQnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBNYXRoLmV4cCgtaSAvIChidWZmZXJTaXplICogMC4zOCkpO1xuICAgIH1cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBub2lzZUJ1ZmZlcjtcbiAgICBjb25zdCBiYW5kcGFzcyA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBiYW5kcGFzcy50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBiYW5kcGFzcy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNDIwLCBub3cpO1xuICAgIGJhbmRwYXNzLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDI0MDAsIG5vdyArIDAuMTQpO1xuICAgIGJhbmRwYXNzLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDY4MCwgbm93ICsgMC42Mik7XG4gICAgYmFuZHBhc3MuUS52YWx1ZSA9IDEuNjtcblxuICAgIGNvbnN0IG5vaXNlR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgbm9pc2VHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4zMiwgbm93KTtcbiAgICBub2lzZUdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjY1KTtcblxuICAgIG5vaXNlLmNvbm5lY3QoYmFuZHBhc3MpO1xuICAgIGJhbmRwYXNzLmNvbm5lY3Qobm9pc2VHYWluKTtcbiAgICBub2lzZUdhaW4uY29ubmVjdChvdXQpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG5cbiAgICAvLyAzLiBSZWxhdGl2aXN0aWMgaGFybW9uaWMgc2hpbW1lciBzd2VlcFxuICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNjU5LjI1LCA4ODAsIDEzMTguNV07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjAzO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxICogMC44NSwgdCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoZnJlcSAqIDEuMTUsIHQgKyAwLjM1KTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA4LCB0KTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC40Mik7XG4gICAgICBvc2MuY29ubmVjdChnKTtcbiAgICAgIGcuY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNDQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlXYXJuaW5nKHR5cGU6IEhhemFyZFR5cGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1nci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLm1nci5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBiYXNlRnJlcSA9IHR5cGUgPT09ICdyYWRpYXRpb25fc3Bpa2UnID8gNTIwIDogMzcwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMTY7XG4gICAgICBvc2MudHlwZSA9IHR5cGUgPT09ICdyYWRpYXRpb25fc3Bpa2UnID8gJ3Nhd3Rvb3RoJyA6ICdzcXVhcmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShiYXNlRnJlcSwgdCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKGJhc2VGcmVxICogMC43OCwgdCArIDAuMTIpO1xuXG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAxMjAwO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMSwgdCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMTQpO1xuXG4gICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjE1KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheUZlZWRiYWNrQ2hpbWUoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tZ3IuY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLm1nci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5tZ3IuaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3QgY2hvcmQgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICBjaG9yZC5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDY1O1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjEzLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC41NSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNTgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMucnVtYmxlT3NjPy5zdG9wKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG4gICAgdGhpcy5ydW1ibGVPc2MgPSBudWxsO1xuICAgIHRoaXMucnVtYmxlR2FpbiA9IG51bGw7XG4gICAgdGhpcy5tZ3IuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0RGVmLCBDb25jZXB0SWQsIEdsb3NzYXJ5RW50cnksIE1pc3Npb25EZWYsIFR1dG9yaWFsU3RlcERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUkFOS1MgPSBbXG4gIHsgbmFtZTogJ09ic2VydmF0b3J5IEludGVybicsIG1pblNjb3JlOiAwIH0sXG4gIHsgbmFtZTogJ0p1bmlvciBBc3Ryb3BoeXNpY2lzdCcsIG1pblNjb3JlOiAyNTAgfSxcbiAgeyBuYW1lOiAnQUdOIFNwZWNpYWxpc3QnLCBtaW5TY29yZTogNjUwIH0sXG4gIHsgbmFtZTogJ1JlbGF0aXZpc3RpYyBKZXQgRGlyZWN0b3InLCBtaW5TY29yZTogMTIwMCB9LFxuICB7IG5hbWU6ICdRdWFzYXIgTWFzdGVyJywgbWluU2NvcmU6IDIwMDAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBBTkdMRV9QUkVTRVRTID0ge1xuICBibGF6YXI6IDUsXG4gIHF1YXNhcjogNTIsXG4gIHNleWZlcnQ6IDg0LFxufSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBEZWZbXSA9IFtcbiAge1xuICAgIHRpdGxlOiAnMS4gRmVlZCB0aGUgQWNjcmV0aW9uIERpc2snLFxuICAgIGJvZHk6ICdSYWlzZSBHYXMgSW5mbG93IHRvIH42NVx1MjAxMzgwJSBzbyBzcGlyYWxpbmcgc3VwZXJoZWF0ZWQgcGxhc21hIGdsb3dzIGdvbGRlbiBuZWFyIHRoZSBFZGRpbmd0b24gc3dlZXQgc3BvdC4nLFxuICAgIGNoZWNrOiAocykgPT4gcy5nYXNJbmZsb3cgPj0gNTggJiYgcy5nYXNJbmZsb3cgPD0gODgsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJzIuIFR3aXN0IHRoZSBNYWduZXRpYyBGaWVsZCcsXG4gICAgYm9keTogJ0FkanVzdCBNYWduZXRpYyBGaWVsZCBUd2lzdCBpbnRvIHRoZSB+NjBcdTIwMTM3OCUgY29sbGltYXRpb24gYmFuZCB0byBmb2N1cyB0aGUgdHdpbiB2aW9sZXQgcGxhc21hIGpldHMuJyxcbiAgICBjaGVjazogKHMpID0+IHMuamV0QWxpZ25tZW50ID49IDcyICYmIHMuaGF6YXJkID09PSAnbm9uZScgJiYgcy5tYWduZXRpY1R3aXN0ID49IDUyLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICczLiBMYXVuY2ggUmVsYXRpdmlzdGljIEpldHMhJyxcbiAgICBib2R5OiAnSG9sZCBzdGVhZHkgdW50aWwgSmV0IENoYXJnZSByZWFjaGVzIDc1JSssIHRoZW4gcHJlc3MgTEFVTkNIIEpFVCAob3IgU3BhY2UpIHRvIGJsYXN0IHBsYXNtYSBhY3Jvc3MgdGhlIGdhbGF4eSEnLFxuICAgIGNoZWNrOiAocykgPT4gcy5qZXRzTGF1bmNoZWQgPj0gMSxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnNC4gRXhwbG9yZSBBR04gVW5pZmljYXRpb24nLFxuICAgIGJvZHk6ICdTd2l0Y2ggVmlld2luZyBBbmdsZSB0byBCbGF6YXIgKDVcdTAwQjApIGFuZCBTZXlmZXJ0ICg4NFx1MDBCMCkgdG8gc2VlIGhvdyBvbmUgYmxhY2sgaG9sZSBsb29rcyBsaWtlIHRocmVlIGNvc21pYyBvYmplY3RzIScsXG4gICAgY2hlY2s6IChzKSA9PiBzLmFuZ2xlc09ic2VydmVkLmxlbmd0aCA+PSAzLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IE1JU1NJT05TOiBNaXNzaW9uRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ2ZpcnN0X2pldCcsXG4gICAgdGl0bGU6ICdJZ25pdGUgVHdpbiBSZWxhdGl2aXN0aWMgSmV0cycsXG4gICAgZGVzY3JpcHRpb246ICdCYWxhbmNlIGluZmxvdyAmIG1hZ25ldGljIHR3aXN0IHRvIGxhdW5jaCB5b3VyIGZpcnN0IGNvbGxpbWF0ZWQgamV0LicsXG4gICAgcmV3YXJkOiAxNTAsXG4gICAgY2hlY2s6IChzKSA9PiBzLmpldHNMYXVuY2hlZCA+PSAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICd1bmlmaWNhdGlvbl9zdXJ2ZXknLFxuICAgIHRpdGxlOiAnQUdOIFVuaWZpY2F0aW9uIFN1cnZleScsXG4gICAgZGVzY3JpcHRpb246ICdPYnNlcnZlIHRoZSBzYW1lIEFHTiBmcm9tIEJsYXphciwgUXVhc2FyLCBhbmQgU2V5ZmVydCBhbmdsZXMuJyxcbiAgICByZXdhcmQ6IDIwMCxcbiAgICBjaGVjazogKHMpID0+IHMuYW5nbGVzT2JzZXJ2ZWQubGVuZ3RoID49IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dhbGF4eV9mZWVkYmFjaycsXG4gICAgdGl0bGU6ICdSZWd1bGF0ZSBIb3N0IEdhbGF4eSBTdGFycycsXG4gICAgZGVzY3JpcHRpb246ICdMYXVuY2ggamV0cyB0byBmaWxsIEdhbGF4eSBGZWVkYmFjayB0byAxMDAlIGFuZCBiYWxhbmNlIHN0YXIgZm9ybWF0aW9uLicsXG4gICAgcmV3YXJkOiAyNTAsXG4gICAgY2hlY2s6IChzKSA9PiBzLmdhbGF4eUZlZWRiYWNrQ291bnQgPj0gMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZWRkaW5ndG9uX21hc3RlcnknLFxuICAgIHRpdGxlOiAnVE9OIDYxOCBQb3dlciBPdXRwdXQnLFxuICAgIGRlc2NyaXB0aW9uOiAnTGF1bmNoIDQgcmVsYXRpdmlzdGljIGpldHMgd2hpbGUgbWFpbnRhaW5pbmcgaGlnaCBlZmZpY2llbmN5LicsXG4gICAgcmV3YXJkOiAzNTAsXG4gICAgY2hlY2s6IChzKSA9PiBzLmpldHNMYXVuY2hlZCA+PSA0LFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb3NtaWNfZmVlZGJhY2tfbG9vcCcsXG4gICAgdGl0bGU6ICdDb3NtaWMgRmVlZGJhY2sgQXJjaGl0ZWN0JyxcbiAgICBkZXNjcmlwdGlvbjogJ1RyaWdnZXIgMyBHYWxheHkgRmVlZGJhY2sgcHVsc2VzIHRvIHNoYXBlIGFuIGVudGlyZSBob3N0IGdhbGF4eS4nLFxuICAgIHJld2FyZDogNTAwLFxuICAgIGNoZWNrOiAocykgPT4gcy5nYWxheHlGZWVkYmFja0NvdW50ID49IDMsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9QT1BVUFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHREZWY+ID0ge1xuICBlZGRpbmd0b25fbGltaXQ6IHtcbiAgICBpZDogJ2VkZGluZ3Rvbl9saW1pdCcsXG4gICAgZXllYnJvdzogJ0FTVFJPUEhZU0lDUyBDT05DRVBUJyxcbiAgICB0aXRsZTogJ1RoZSBFZGRpbmd0b24gTHVtaW5vc2l0eSBMaW1pdCcsXG4gICAgYm9keTogJ0FzIGdhcyBzcGlyYWxzIGludG8gYSBzdXBlcm1hc3NpdmUgYmxhY2sgaG9sZSwgZnJpY3Rpb24gaGVhdHMgaXQgc28gZmllcmNlbHkgdGhhdCB1cCB0byA0MCUgb2YgaXRzIG1hc3MgdHVybnMgZGlyZWN0bHkgaW50byBsaWdodFx1MjAxNDUwIHRpbWVzIG1vcmUgZWZmaWNpZW50IHRoYW4gbnVjbGVhciBmdXNpb24gaW5zaWRlIHN0YXJzISBUaGUgRWRkaW5ndG9uIExpbWl0IGlzIHRoZSBtYXhpbXVtIGJyaWdodG5lc3Mgd2hlcmUgb3V0d2FyZCBsaWdodCBwcmVzc3VyZSBiYWxhbmNlcyBpbndhcmQgZ3Jhdml0eS4nLFxuICAgIHdoeUl0TWF0dGVyczogJ0tlZXAgbHVtaW5vc2l0eSBiZXR3ZWVuIDY1JSBhbmQgOTUlIG9mIHRoZSBFZGRpbmd0b24gTGltaXQgZm9yIG1heGltdW0gamV0IHBvd2VyIHdpdGhvdXQgYmxvd2luZyB5b3VyIGZ1ZWwgYXdheS4nLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdSZWFsLVdvcmxkIFRvb2w6IENoYW5kcmEgWC1yYXkgT2JzZXJ2YXRvcnkgbWVhc3VyZXMgaGlnaC1lbmVyZ3kgYWNjcmV0aW9uIGdsb3cgZnJvbSBxdWFzYXJzIGJpbGxpb25zIG9mIGxpZ2h0LXllYXJzIGF3YXkuJyxcbiAgfSxcbiAgcmFkaWF0aW9uX3NwaWtlOiB7XG4gICAgaWQ6ICdyYWRpYXRpb25fc3Bpa2UnLFxuICAgIGV5ZWJyb3c6ICdIQVpBUkQgREVURUNURUQnLFxuICAgIHRpdGxlOiAnUmFkaWF0aW9uIFByZXNzdXJlIEJsb3dvdXQhJyxcbiAgICBib2R5OiAnWW91ciBhY2NyZXRpb24gZGlzayBncmV3IGJyaWdodGVyIHRoYW4gMTAwJSBvZiB0aGUgRWRkaW5ndG9uIExpbWl0ISBMaWdodCBpdHNlbGYgY2FycmllcyBtb21lbnR1bVx1MjAxNHdoZW4gcmFkaWF0aW9uIHByZXNzdXJlIG92ZXJ3aGVsbXMgZ3Jhdml0eSwgYSBibGluZGluZyB3aW5kIGJsYXN0cyBpbmZhbGxpbmcgZ2FzIGF3YXkgYW5kIHRlbXBvcmFyaWx5IHN0YXJ2ZXMgdGhlIGJsYWNrIGhvbGUuJyxcbiAgICB3aHlJdE1hdHRlcnM6ICdMb3dlciBHYXMgSW5mbG93IGJlbG93IDc1JSB0byBsZXQgZ3Jhdml0eSBwdWxsIGZyZXNoIGdvbGRlbiBwbGFzbWEgYmFjayBpbnRvIGEgc3RhYmxlIG9yYml0LicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ1JlYWwtV29ybGQgVG9vbDogQXN0cm9ub21lcnMgZGV0ZWN0IHRoZXNlIFwicXVhc2FyIHdpbmRzXCIgdXNpbmcgdWx0cmF2aW9sZXQgc3BlY3Ryb2dyYXBocyBvbiB0aGUgSHViYmxlIFNwYWNlIFRlbGVzY29wZS4nLFxuICB9LFxuICBtYWduZXRpY19zaGVhcjoge1xuICAgIGlkOiAnbWFnbmV0aWNfc2hlYXInLFxuICAgIGV5ZWJyb3c6ICdIQVpBUkQgREVURUNURUQnLFxuICAgIHRpdGxlOiAnTWFnbmV0aWMgU2hlYXIgSW5zdGFiaWxpdHkhJyxcbiAgICBib2R5OiAnQSBzcGlubmluZyBibGFjayBob2xlIHR3aXN0cyBtYWduZXRpYyBmaWVsZCBsaW5lcyBpbnRvIHRpZ2h0IGNvc21pYyBzcHJpbmdzIHRoYXQgZnVubmVsIHBsYXNtYSBpbnRvIHR3aW4gamV0cy4gSWYgeW91IG92ZXItdHdpc3Qgb3IgbWlzYWxpZ24gdGhlIGZpZWxkLCBtYWduZXRpYyBzaGVhciBraW5rcyBhbmQgc25hcHMgdGhlIGxpbmVzLCB3b2JibGluZyB0aGUgamV0cyBvZmYtdGFyZ2V0LicsXG4gICAgd2h5SXRNYXR0ZXJzOiAnRWFzZSBNYWduZXRpYyBGaWVsZCBUd2lzdCBiYWNrIHRvd2FyZCB0aGUgbWlkZGxlLWhpZ2ggc3dlZXQgc3BvdCAofjYwXHUyMDEzNzglKSB0byByZXN0b3JlIGNyaXNwIGpldCBjb2xsaW1hdGlvbi4nLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdSZWFsLVdvcmxkIFRvb2w6IFRoZSBFdmVudCBIb3Jpem9uIFRlbGVzY29wZSAoRUhUKSBtYXBzIHBvbGFyaXplZCBsaWdodCB0byB0cmFjZSB0d2lzdGVkIG1hZ25ldGljIGZpZWxkcyByaWdodCBuZXh0IHRvIGJsYWNrIGhvbGVzLicsXG4gIH0sXG4gIGJsYXphcl92aWV3OiB7XG4gICAgaWQ6ICdibGF6YXJfdmlldycsXG4gICAgZXllYnJvdzogJ0FHTiBVTklGSUNBVElPTiBcdTIwMjIgNVx1MDBCMCBWSUVXJyxcbiAgICB0aXRsZTogJ0JsYXphcjogTG9va2luZyBEb3duIHRoZSBCYXJyZWwnLFxuICAgIGJvZHk6ICdZb3UgYXJlIHZpZXdpbmcgdGhlIGV4YWN0IHNhbWUgYmxhY2sgaG9sZSBhbG1vc3Qgc3RyYWlnaHQgZG93biBpdHMgYmxhemluZy12aW9sZXQgcmVsYXRpdmlzdGljIGpldCEgQmVjYXVzZSBwbGFzbWEgcmFjZXMgdG93YXJkIEVhcnRoIGF0IH45OS45JSB0aGUgc3BlZWQgb2YgbGlnaHQsIEVpbnN0ZWluXHUyMDE5cyByZWxhdGl2aXN0aWMgYmVhbWluZyBtYWtlcyB0aGUgamV0IGFwcGVhciB3aWxkbHkgYnJpZ2h0ZXIgYW5kIHJhcGlkbHkgZmxpY2tlcmluZy4nLFxuICAgIHdoeUl0TWF0dGVyczogJ0JsYXphcnMgY2FuIG91dHNoaW5lIGVudGlyZSB0cmlsbGlvbi1zdGFyIGdhbGF4aWVzIGJlY2F1c2UgdGhlaXIgbGlnaHQgaXMgZm9jdXNlZCBkaXJlY3RseSBhdCBvdXIgdGVsZXNjb3BlcyBsaWtlIGEgY29zbWljIGxpZ2h0aG91c2UuJyxcbiAgICByZWFsV29ybGRUb29sOiAnUmVhbC1Xb3JsZCBUb29sOiBOQVNBXHUyMDE5cyBGZXJtaSBHYW1tYS1yYXkgU3BhY2UgVGVsZXNjb3BlIHRyYWNrcyBibGF6aW5nIGdhbW1hLXJheSBmbGFyZXMgZnJvbSBibGF6YXJzIGFjcm9zcyB0aGUgdW5pdmVyc2UuJyxcbiAgfSxcbiAgc2V5ZmVydF92aWV3OiB7XG4gICAgaWQ6ICdzZXlmZXJ0X3ZpZXcnLFxuICAgIGV5ZWJyb3c6ICdBR04gVU5JRklDQVRJT04gXHUyMDIyIDg0XHUwMEIwIFZJRVcnLFxuICAgIHRpdGxlOiAnU2V5ZmVydDogRWRnZS1PbiBUaHJvdWdoIHRoZSBEdXN0eSBUb3J1cycsXG4gICAgYm9keTogJ0Zyb20gdGhlIHNpZGUsIGEgdGhpY2ssIGRvbnV0LXNoYXBlZCBjbG91ZCBvZiBjb3NtaWMgZHVzdCBhbmQgZ2FzXHUyMDE0dGhlIG1vbGVjdWxhciB0b3J1c1x1MjAxNHBhcnRpYWxseSBoaWRlcyB0aGUgYnJpZ2h0IGNlbnRyYWwgYWNjcmV0aW9uIGRpc2sgYW5kIGpldCBiYXNlLiBPbmx5IHRoZSBvdXRlciBnbG93aW5nIHBsYXNtYSBjb25lcyBhbmQgZGlzdGFudCBqZXQgbG9iZXMgcGVlayBhYm92ZSBhbmQgYmVsb3cgdGhlIGR1c3QuJyxcbiAgICB3aHlJdE1hdHRlcnM6ICdRdWFzYXJzLCBCbGF6YXJzLCBhbmQgU2V5ZmVydCBnYWxheGllcyBhcmUgbm90IGRpZmZlcmVudCBtb25zdGVyc1x1MjAxNHRoZXkgYXJlIHRoZSBzYW1lIEFjdGl2ZSBHYWxhY3RpYyBOdWNsZXVzIHZpZXdlZCBmcm9tIGRpZmZlcmVudCBhbmdsZXMhJyxcbiAgICByZWFsV29ybGRUb29sOiAnUmVhbC1Xb3JsZCBUb29sOiBUaGUgSmFtZXMgV2ViYiBTcGFjZSBUZWxlc2NvcGUgKEpXU1QpIHVzZXMgaW5mcmFyZWQgdmlzaW9uIHRvIHBlZXIgcmlnaHQgdGhyb3VnaCB0aGVzZSBkdXN0eSBtb2xlY3VsYXIgdG9yaS4nLFxuICB9LFxuICBnYWxheHlfZmVlZGJhY2s6IHtcbiAgICBpZDogJ2dhbGF4eV9mZWVkYmFjaycsXG4gICAgZXllYnJvdzogJ0NPU01JQyBNSUxFU1RPTkUnLFxuICAgIHRpdGxlOiAnR2FsYXh5IEZlZWRiYWNrICYgU3RhciBGb3JtYXRpb24nLFxuICAgIGJvZHk6ICdZb3VyIHR3aW4gcmVsYXRpdmlzdGljIGpldHMganVzdCBwdW1wZWQgZW5lcmd5IG1pbGxpb25zIG9mIGxpZ2h0LXllYXJzIGludG8gdGhlIHN1cnJvdW5kaW5nIGhvc3QgZ2FsYXh5ISBCeSBnZW50bHkgaGVhdGluZyBjb2xkIGludGVyZ2FsYWN0aWMgZ2FzIGNsb3VkcywgYSBmZWVkaW5nIGJsYWNrIGhvbGUgcHJldmVudHMgcnVuYXdheSBzdGFyLWZvcm1hdGlvbiBjcmFzaGVzIGFuZCByZWd1bGF0ZXMgaG93IGdhbGF4aWVzIGdyb3cuJyxcbiAgICB3aHlJdE1hdHRlcnM6ICdFdmVuIHRob3VnaCBhIHN1cGVybWFzc2l2ZSBibGFjayBob2xlIGlzIHRpbnkgY29tcGFyZWQgdG8gaXRzIGdhbGF4eSwgaXRzIGpldHMgYWN0IGxpa2UgYSBjb3NtaWMgdGhlcm1vc3RhdCBmb3IgaHVuZHJlZHMgb2YgYmlsbGlvbnMgb2Ygc3RhcnMuJyxcbiAgICByZWFsV29ybGRUb29sOiAnUmVhbC1Xb3JsZCBUb29sOiBSYWRpbyBhcnJheXMgbGlrZSB0aGUgVmVyeSBMYXJnZSBBcnJheSAoVkxBKSBtYXAgZ2lhbnQgdmlvbGV0LWNvZGVkIHJhZGlvIGxvYmVzIGNhcnZpbmcgY2F2aXRpZXMgaW4gZ2FsYXh5IGNsdXN0ZXJzLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgdGVybTogJ1N1cGVybWFzc2l2ZSBCbGFjayBIb2xlIChTTUJIKScsXG4gICAgZGVmaW5pdGlvbjogJ0EgZ3Jhdml0YXRpb25hbCBnaWFudCB3ZWlnaGluZyBtaWxsaW9ucyB0byB0ZW5zIG9mIGJpbGxpb25zIG9mIFN1bnMgKGxpa2UgVE9OIDYxOCBhdCB+NjYgYmlsbGlvbiBzb2xhciBtYXNzZXMpIHNpdHRpbmcgYXQgdGhlIGhlYXJ0IG9mIGEgZ2FsYXh5LiBJdHMgZXZlbnQgaG9yaXpvbiBlbWl0cyBubyBsaWdodCBvZiBpdHMgb3duLicsXG4gICAgcmVhbFRvb2w6ICdFdmVudCBIb3Jpem9uIFRlbGVzY29wZSAoRUhUKScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQWNjcmV0aW9uIERpc2sgKDQwJSBFZmZpY2llbmN5KScsXG4gICAgZGVmaW5pdGlvbjogJ0Egc3dpcmxpbmcsIHN1cGVyaGVhdGVkIGRpc2sgb2YgZ2FzIHNwaXJhbGluZyB0b3dhcmQgYSBibGFjayBob2xlLiBGcmljdGlvbiBjb252ZXJ0cyB1cCB0byA0MCUgb2YgaW5mYWxsaW5nIG1hc3MgaW50byBwdXJlIGxpZ2h0XHUyMDE0b3ZlciA1MFx1MDBENyBtb3JlIGVmZmljaWVudCB0aGFuIG51Y2xlYXIgZnVzaW9uIGluIHN0YXJzICgwLjclKS4nLFxuICAgIHJlYWxUb29sOiAnQ2hhbmRyYSBYLXJheSBPYnNlcnZhdG9yeScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRWRkaW5ndG9uIEx1bWlub3NpdHkgTGltaXQnLFxuICAgIGRlZmluaXRpb246ICdUaGUgYnJpZ2h0bmVzcyBjZWlsaW5nIHdoZXJlIG91dHdhcmQgcHJlc3N1cmUgZnJvbSBsaWdodCBiYWxhbmNlcyBpbndhcmQgZ3Jhdml0YXRpb25hbCBwdWxsLiBFeGNlZWRpbmcgMTAwJSB0cmlnZ2VycyByYWRpYXRpb24gcHJlc3N1cmUgd2luZHMgdGhhdCBibG93IGZ1ZWwgYXdheS4nLFxuICAgIHJlYWxUb29sOiAnSHViYmxlIFNwYWNlIFRlbGVzY29wZSBTcGVjdHJvZ3JhcGgnLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1JlbGF0aXZpc3RpYyBKZXRzJyxcbiAgICBkZWZpbml0aW9uOiAnVHdpbiBuYXJyb3cgYmVhbXMgb2YgaW9uaXplZCBwbGFzbWEgYWNjZWxlcmF0ZWQgYnkgdHdpc3RlZCBtYWduZXRpYyBmaWVsZHMgdG8gbmVhcmx5IHRoZSBzcGVlZCBvZiBsaWdodCwgc3RyZXRjaGluZyBtaWxsaW9ucyBvZiBsaWdodC15ZWFycyBiZXlvbmQgdGhlIGhvc3QgZ2FsYXh5LicsXG4gICAgcmVhbFRvb2w6ICdWZXJ5IExhcmdlIEFycmF5IChWTEEpIFJhZGlvIFRlbGVzY29wZXMnLFxuICB9LFxuICB7XG4gICAgdGVybTogJ01hZ25ldGljIENvbGxpbWF0aW9uICYgU2hlYXInLFxuICAgIGRlZmluaXRpb246ICdTcGlubmluZyBzcGFjZXRpbWUgd2luZHMgbWFnbmV0aWMgZmllbGQgbGluZXMgaW50byBhIHRpZ2h0IGhlbGl4IHRoYXQgZm9jdXNlcyBwbGFzbWEgaW50byBqZXRzLiBPdmVyLXR3aXN0aW5nIGNhdXNlcyBtYWduZXRpYyBzaGVhciBraW5rcyB0aGF0IGRlc3RhYmlsaXplIHRoZSBiZWFtLicsXG4gICAgcmVhbFRvb2w6ICdFSFQgUG9sYXJpbWV0cmljIEltYWdpbmcnLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0FHTiBVbmlmaWNhdGlvbiAoQmxhemFyIC8gUXVhc2FyIC8gU2V5ZmVydCknLFxuICAgIGRlZmluaXRpb246ICdPbmUgdW5pZmllZCBtb2RlbCBleHBsYWluaW5nIHdoeSBBY3RpdmUgR2FsYWN0aWMgTnVjbGVpIGxvb2sgc28gZGlmZmVyZW50IGZyb20gRWFydGg6IGhlYWQtb24gPSBCbGF6YXIsIGFuZ2xlZCA9IFF1YXNhciwgZWRnZS1vbiB0aHJvdWdoIGR1c3QgPSBTZXlmZXJ0LicsXG4gICAgcmVhbFRvb2w6ICdGZXJtaSBHYW1tYS1yYXkgJiBKV1NUIEluZnJhcmVkJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdEdXN0eSBNb2xlY3VsYXIgVG9ydXMnLFxuICAgIGRlZmluaXRpb246ICdBIHRoaWNrLCB3YXJtIGRvbnV0IG9mIGNvc21pYyBkdXN0IGFuZCBtb2xlY3VsYXIgZ2FzIG9yYml0aW5nIG91dHNpZGUgdGhlIGFjY3JldGlvbiBkaXNrIHRoYXQgYmxvY2tzIG91ciBkaXJlY3QgdmlldyBvZiB0aGUgY29yZSB3aGVuIHNlZW4gZWRnZS1vbi4nLFxuICAgIHJlYWxUb29sOiAnSmFtZXMgV2ViYiBTcGFjZSBUZWxlc2NvcGUgKEpXU1QpJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdHYWxheHkgRmVlZGJhY2snLFxuICAgIGRlZmluaXRpb246ICdFbmVyZ3kgYW5kIHdpbmRzIGZyb20gYmxhY2sgaG9sZSBqZXRzIGhlYXRpbmcgc3Vycm91bmRpbmcgZ2FzIGNsb3VkcyBhY3Jvc3MgdGhlIGhvc3QgZ2FsYXh5LCBhY3RpbmcgYXMgYSB0aGVybW9zdGF0IHRoYXQgcmVndWxhdGVzIG5ldyBzdGFyIGZvcm1hdGlvbi4nLFxuICAgIHJlYWxUb29sOiAnQUxNQSAmIENoYW5kcmEgQ2x1c3RlciBTdXJ2ZXlzJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVF9QT1BVUFMsIEdMT1NTQVJZX0VOVFJJRVMsIE1JU1NJT05TLCBSQU5LUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuL2NvbnRlbnQnO1xuaW1wb3J0IHR5cGUgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBBR05TaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgQ29uY2VwdElkLCBTaW1TdGF0ZSwgVmlld2luZ01vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gYnlJZDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgcmV0dXJuIGVsIGFzIFQ7XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJIVUQge1xuICBwcml2YXRlIHNpbTogQUdOU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBhdWRpbzogTGFiQXVkaW87XG4gIHByaXZhdGUgb25TYXZlVHJpZ2dlcjogKCkgPT4gdm9pZDtcblxuICAvLyBET00gRWxlbWVudHNcbiAgcHJpdmF0ZSBodWRSb290ID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2h1ZC1yb290Jyk7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3RpdGxlLW92ZXJsYXknKTtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3RhcnQnKTtcbiAgcHJpdmF0ZSBidG5UaXRsZUdsb3NzYXJ5ID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10aXRsZS1nbG9zc2FyeScpO1xuICBwcml2YXRlIHRvYXN0QmFubmVyID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3RvYXN0LWJhbm5lcicpO1xuXG4gIHByaXZhdGUgaHVkUmFuayA9IGJ5SWQ8SFRNTFNwYW5FbGVtZW50PignaHVkLXJhbmsnKTtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGJ5SWQ8SFRNTFNwYW5FbGVtZW50PignaHVkLXNjb3JlJyk7XG4gIHByaXZhdGUgaHVkTWlzc2lvblRleHQgPSBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1taXNzaW9uLXRleHQnKTtcbiAgcHJpdmF0ZSBodWRNb2RlQmFkZ2UgPSBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1tb2RlLWJhZGdlJyk7XG5cbiAgcHJpdmF0ZSBodWRFZGRWYWwgPSBieUlkPEhUTUxFbGVtZW50PignaHVkLWVkZC12YWwnKTtcbiAgcHJpdmF0ZSBodWRFZGRCYXIgPSBieUlkPEhUTUxEaXZFbGVtZW50PignaHVkLWVkZC1iYXInKTtcbiAgcHJpdmF0ZSBodWRBbGlnblZhbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdodWQtYWxpZ24tdmFsJyk7XG4gIHByaXZhdGUgaHVkQWxpZ25CYXIgPSBieUlkPEhUTUxEaXZFbGVtZW50PignaHVkLWFsaWduLWJhcicpO1xuICBwcml2YXRlIGh1ZEZlZWRiYWNrVmFsID0gYnlJZDxIVE1MRWxlbWVudD4oJ2h1ZC1mZWVkYmFjay12YWwnKTtcbiAgcHJpdmF0ZSBodWRGZWVkYmFja0JhciA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdodWQtZmVlZGJhY2stYmFyJyk7XG4gIHByaXZhdGUgaHVkRWZmVmFsID0gYnlJZDxIVE1MRWxlbWVudD4oJ2h1ZC1lZmYtdmFsJyk7XG5cbiAgcHJpdmF0ZSBoYXphcmRCYW5uZXIgPSBieUlkPEhUTUxEaXZFbGVtZW50PignaHVkLWhhemFyZC1iYW5uZXInKTtcbiAgcHJpdmF0ZSBoYXphcmRUaXRsZSA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdodWQtaGF6YXJkLXRpdGxlJyk7XG4gIHByaXZhdGUgaGF6YXJkRGVzYyA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdodWQtaGF6YXJkLWRlc2MnKTtcblxuICBwcml2YXRlIHdpemFyZENhcmQgPSBieUlkPEhUTUxEaXZFbGVtZW50PignaHVkLXdpemFyZC1jYXJkJyk7XG4gIHByaXZhdGUgd2l6YXJkU3RlcExhYmVsID0gYnlJZDxIVE1MU3BhbkVsZW1lbnQ+KCd3aXphcmQtc3RlcC1sYWJlbCcpO1xuICBwcml2YXRlIHdpemFyZFRpdGxlID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3dpemFyZC10aXRsZScpO1xuICBwcml2YXRlIHdpemFyZEJvZHkgPSBieUlkPEhUTUxEaXZFbGVtZW50Pignd2l6YXJkLWJvZHknKTtcbiAgcHJpdmF0ZSBidG5Ta2lwV2l6YXJkID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1za2lwLXdpemFyZCcpO1xuXG4gIHByaXZhdGUgaHVkQW5nbGVEZWcgPSBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1hbmdsZS1kZWcnKTtcbiAgcHJpdmF0ZSBhbmdsZUJ1dHRvbnM6IFJlY29yZDxWaWV3aW5nTW9kZSwgSFRNTEJ1dHRvbkVsZW1lbnQ+ID0ge1xuICAgIGJsYXphcjogYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1hbmdsZS1ibGF6YXInKSxcbiAgICBxdWFzYXI6IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tYW5nbGUtcXVhc2FyJyksXG4gICAgc2V5ZmVydDogYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1hbmdsZS1zZXlmZXJ0JyksXG4gIH07XG5cbiAgcHJpdmF0ZSBzbGlkZXJJbmZsb3cgPSBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdzbGlkZXItaW5mbG93Jyk7XG4gIHByaXZhdGUgc2xpZGVyVHdpc3QgPSBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdzbGlkZXItdHdpc3QnKTtcbiAgcHJpdmF0ZSBodWRJbmZsb3dWYWwgPSBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1pbmZsb3ctdmFsJyk7XG4gIHByaXZhdGUgaHVkVHdpc3RWYWwgPSBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC10d2lzdC12YWwnKTtcbiAgcHJpdmF0ZSBidG5MYXVuY2hKZXQgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWxhdW5jaC1qZXQnKTtcbiAgcHJpdmF0ZSBodWRDaGFyZ2VTdWIgPSBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1jaGFyZ2Utc3ViJyk7XG5cbiAgcHJpdmF0ZSBidG5HbG9zc2FyeSA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZ2xvc3NhcnknKTtcbiAgcHJpdmF0ZSBidG5XaXphcmQgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXdpemFyZCcpO1xuICBwcml2YXRlIGJ0bk11dGUgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW11dGUnKTtcblxuICBwcml2YXRlIGNvbmNlcHRNb2RhbCA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdjb25jZXB0LW1vZGFsJyk7XG4gIHByaXZhdGUgY29uY2VwdEV5ZWJyb3cgPSBieUlkPEhUTUxEaXZFbGVtZW50PignY29uY2VwdC1leWVicm93Jyk7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gYnlJZDxIVE1MSGVhZGluZ0VsZW1lbnQ+KCdjb25jZXB0LXRpdGxlJyk7XG4gIHByaXZhdGUgY29uY2VwdEJvZHkgPSBieUlkPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignY29uY2VwdC1ib2R5Jyk7XG4gIHByaXZhdGUgY29uY2VwdFdoeSA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdjb25jZXB0LXdoeScpO1xuICBwcml2YXRlIGNvbmNlcHRUb29sID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2NvbmNlcHQtdG9vbCcpO1xuICBwcml2YXRlIGNoa011dGVQb3B1cHMgPSBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdjaGstbXV0ZS1wb3B1cHMnKTtcblxuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWwgPSBieUlkPEhUTUxEaXZFbGVtZW50PignZ2xvc3NhcnktbW9kYWwnKTtcbiAgcHJpdmF0ZSBnbG9zc2FyeUdyaWQgPSBieUlkPEhUTUxEaXZFbGVtZW50PignZ2xvc3NhcnktZ3JpZCcpO1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgY29uc3RydWN0b3Ioc2ltOiBBR05TaW11bGF0aW9uLCBhdWRpbzogTGFiQXVkaW8sIG9uU2F2ZVRyaWdnZXI6ICgpID0+IHZvaWQpIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5vblNhdmVUcmlnZ2VyID0gb25TYXZlVHJpZ2dlcjtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMudXBkYXRlUG9pbnRlckhpbnRzKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5iaW5kU2ltRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jTXV0ZUxhYmVsKCk7XG4gIH1cblxuICBwdWJsaWMgbWFya1NjZW5lUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnQkVHSU4gU0lNVUxBVElPTic7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVwbGF5SFVEKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmModGhpcy5zaW0uc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0QmFubmVyLnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVvdXQpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy50b2FzdFRpbWVvdXQgPSBudWxsO1xuICAgIH0sIDMwMDApO1xuICB9XG5cbiAgcHVibGljIHNob3dDb25jZXB0UG9wdXAoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGNvbnN0IGRlZiA9IENPTkNFUFRfUE9QVVBTW2lkXTtcbiAgICBpZiAoIWRlZikgcmV0dXJuO1xuICAgIHRoaXMuY29uY2VwdEV5ZWJyb3cudGV4dENvbnRlbnQgPSBkZWYuZXllYnJvdztcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGRlZi50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gZGVmLmJvZHk7XG4gICAgdGhpcy5jb25jZXB0V2h5LnRleHRDb250ZW50ID0gZGVmLndoeUl0TWF0dGVycztcbiAgICB0aGlzLmNvbmNlcHRUb29sLnRleHRDb250ZW50ID0gZGVmLnJlYWxXb3JsZFRvb2w7XG4gICAgdGhpcy5jaGtNdXRlUG9wdXBzLmNoZWNrZWQgPSAhdGhpcy5zaW0uc3RhdGUuYXV0b1BvcHVwc0VuYWJsZWQ7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2ltLnNldFBhdXNlZCh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVHbG9zc2FyeShmb3JjZU9wZW4/OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgaXNIaWRkZW4gPSB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgICBjb25zdCBzaG91bGRPcGVuID0gZm9yY2VPcGVuID8/IGlzSGlkZGVuO1xuICAgIGlmIChzaG91bGRPcGVuKSB7XG4gICAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNpbS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGlmICh0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnNpbS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzTW9kYWxzKCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gICAgdGhpcy5zaW0uc2V0UGF1c2VkKGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUG9pbnRlckhpbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGhpbnRJbmZsb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC1pbmZsb3cnKTtcbiAgICBjb25zdCBoaW50VHdpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC10d2lzdCcpO1xuICAgIGlmICh0aGlzLmlzQ29hcnNlUG9pbnRlcikge1xuICAgICAgaWYgKGhpbnRJbmZsb3cpIGhpbnRJbmZsb3cudGV4dENvbnRlbnQgPSAnKFNsaWRlIC8gVGFwKSc7XG4gICAgICBpZiAoaGludFR3aXN0KSBoaW50VHdpc3QudGV4dENvbnRlbnQgPSAnKFNsaWRlIC8gVGFwKSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZW50cnkgb2YgR0xPU1NBUllfRU5UUklFUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2VudHJ5LnRlcm19PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2VudHJ5LmRlZmluaXRpb259PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10b29sXCI+VGVsZXNjb3BlIFRvb2w6ICR7ZW50cnkucmVhbFRvb2x9PC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5nbG9zc2FyeUdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0QWN0aW9uID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0R2FtZShmYWxzZSk7XG4gICAgICB0aGlzLnNob3dHYW1lcGxheUhVRCgpO1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCkudGhlbigoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKDEuMSk7XG4gICAgICB9KTtcbiAgICB9O1xuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0QWN0aW9uKTtcblxuICAgIC8vIEFsbG93IHRhcHBpbmcgdGl0bGUgb3ZlcmxheSBiYWNrZ3JvdW5kIHRvIHN0YXJ0IG9uIHRvdWNoIGRldmljZXNcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMudGl0bGVPdmVybGF5KSB7XG4gICAgICAgIHZvaWQgc3RhcnRBY3Rpb24oKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVGl0bGVHbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnRvZ2dsZUdsb3NzYXJ5KHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gU2xpZGVycyAmIE51ZGdlIGJ1dHRvbnNcbiAgICB0aGlzLnNsaWRlckluZmxvdy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5zaW0uc2V0R2FzSW5mbG93KE51bWJlcih0aGlzLnNsaWRlckluZmxvdy52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJUd2lzdC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5zaW0uc2V0TWFnbmV0aWNUd2lzdChOdW1iZXIodGhpcy5zbGlkZXJUd2lzdC52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1pbmZsb3ctZG93bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soMC45KTtcbiAgICAgIHRoaXMuc2ltLnNldEdhc0luZmxvdyh0aGlzLnNpbS5zdGF0ZS5nYXNJbmZsb3cgLSA2KTtcbiAgICB9KTtcbiAgICBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWluZmxvdy11cCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soMS4xKTtcbiAgICAgIHRoaXMuc2ltLnNldEdhc0luZmxvdyh0aGlzLnNpbS5zdGF0ZS5nYXNJbmZsb3cgKyA2KTtcbiAgICB9KTtcbiAgICBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXR3aXN0LWRvd24nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKDAuOSk7XG4gICAgICB0aGlzLnNpbS5zZXRNYWduZXRpY1R3aXN0KHRoaXMuc2ltLnN0YXRlLm1hZ25ldGljVHdpc3QgLSA2KTtcbiAgICB9KTtcbiAgICBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXR3aXN0LXVwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygxLjEpO1xuICAgICAgdGhpcy5zaW0uc2V0TWFnbmV0aWNUd2lzdCh0aGlzLnNpbS5zdGF0ZS5tYWduZXRpY1R3aXN0ICsgNik7XG4gICAgfSk7XG5cbiAgICAvLyBMYXVuY2ggSmV0IGJ1dHRvblxuICAgIHRoaXMuYnRuTGF1bmNoSmV0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBpZiAoIXRoaXMuc2ltLmxhdW5jaEpldCgpKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKDAuNzUpO1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnQmFsYW5jZSBpbmZsb3cgJiBtYWduZXRpYyB0d2lzdCB1bnRpbCBKZXQgQ2hhcmdlIHJlYWNoZXMgNzUlKycpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gVmlld2luZyBBbmdsZSBCdXR0b25zXG4gICAgKFsnYmxhemFyJywgJ3F1YXNhcicsICdzZXlmZXJ0J10gYXMgVmlld2luZ01vZGVbXSkuZm9yRWFjaCgobW9kZSkgPT4ge1xuICAgICAgdGhpcy5hbmdsZUJ1dHRvbnNbbW9kZV0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLnNpbS5zZXRWaWV3aW5nTW9kZShtb2RlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIEFjdGlvbiBCdXR0b25zXG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudG9nZ2xlR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuV2l6YXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygxLjA4KTtcbiAgICAgIHRoaXMuc2ltLnJlc3RhcnRXaXphcmQoKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdDYWxpYnJhdGlvbiBXaXphcmQgcmVzdGFydGVkIScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ta2lwV2l6YXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soMC45KTtcbiAgICAgIHRoaXMuc2ltLnNraXBXaXphcmQoKTtcbiAgICAgIHRoaXMub25TYXZlVHJpZ2dlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICAgICAgdGhpcy5vblNhdmVUcmlnZ2VyKCk7XG4gICAgfSk7XG5cbiAgICAvLyBDb25jZXB0IE1vZGFsXG4gICAgY29uc3QgY2xvc2VDb25jZXB0ID0gKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLnNldEF1dG9Qb3B1cHMoIXRoaXMuY2hrTXV0ZVBvcHVwcy5jaGVja2VkKTtcbiAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgaWYgKHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnNpbS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfVxuICAgICAgdGhpcy5vblNhdmVUcmlnZ2VyKCk7XG4gICAgfTtcbiAgICBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNvbmNlcHQtY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNsb3NlQ29uY2VwdCk7XG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jb25jZXB0LW9rJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjbG9zZUNvbmNlcHQpO1xuXG4gICAgLy8gR2xvc3NhcnkgTW9kYWxcbiAgICBjb25zdCBjbG9zZUdsb3NzYXJ5ID0gKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudG9nZ2xlR2xvc3NhcnkoZmFsc2UpO1xuICAgIH07XG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1nbG9zc2FyeS1jbG9zZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2xvc2VHbG9zc2FyeSk7XG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1nbG9zc2FyeS1vaycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2xvc2VHbG9zc2FyeSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zaW0ub24oJ2pldF9sYXVuY2gnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlKZXRMYXVuY2goKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMjIpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ1JFTEFUSVZJU1RJQyBKRVQgTEFVTkNIRUQhICtEaXNjb3ZlcnkgUG9pbnRzJyk7XG4gICAgICB0aGlzLm9uU2F2ZVRyaWdnZXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2ltLm9uKCdnYWxheHlfZmVlZGJhY2snLCAoY291bnQpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZlZWRiYWNrQ2hpbWUoKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBHQUxBWFkgRkVFREJBQ0sgIyR7Y291bnR9ISBTdGFyIGZvcm1hdGlvbiBzdGFiaWxpemVkICgrMTgwIFBUUylgKTtcbiAgICAgIHRoaXMub25TYXZlVHJpZ2dlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0ub24oJ2hhemFyZF9zdGFydCcsIChoYXphcmQpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVdhcm5pbmcoaGF6YXJkKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzIwLCA0MCwgMjBdKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2ltLm9uKCdoYXphcmRfY2xlYXInLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlGZWVkYmFja0NoaW1lKCk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnQWNjcmV0aW9uICYgTWFnbmV0aWMgRmllbGQgU3RhYmlsaXplZCEnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2ltLm9uKCdhbmdsZV9jaGFuZ2UnLCAobW9kZSwgYW5nbGVEZWcpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUFuZ2xlU3dpdGNoKGFuZ2xlRGVnKTtcbiAgICAgIGNvbnN0IGxhYmVsID0gbW9kZSA9PT0gJ2JsYXphcicgPyAnQmxhemFyIChIZWFkLU9uIEpldCknIDogbW9kZSA9PT0gJ3NleWZlcnQnID8gJ1NleWZlcnQgKER1c3R5IFRvcnVzKScgOiAnUXVhc2FyIChBbmdsZWQgVmlldyknO1xuICAgICAgdGhpcy5zaG93VG9hc3QoYFZpZXdpbmcgQW5nbGU6ICR7bGFiZWx9YCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNpbS5vbignbWlzc2lvbl9jb21wbGV0ZScsICh0aXRsZSwgcmV3YXJkKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlGZWVkYmFja0NoaW1lKCk7XG4gICAgICB0aGlzLnNob3dUb2FzdChgTEFCIEdPQUwgQ09NUExFVEU6ICR7dGl0bGV9ICgrJHtyZXdhcmR9IFBUUylgKTtcbiAgICAgIHRoaXMub25TYXZlVHJpZ2dlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0ub24oJ2NvbmNlcHRfZGlzY292ZXJlZCcsIChpZCkgPT4ge1xuICAgICAgdGhpcy5zaG93Q29uY2VwdFBvcHVwKGlkKTtcbiAgICAgIHRoaXMub25TYXZlVHJpZ2dlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0ub24oJ3R1dG9yaWFsX2RvbmUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlGZWVkYmFja0NoaW1lKCk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnQ2FsaWJyYXRpb24gQ29tcGxldGUhIFlvdSBhcmUgcmVhZHkgZm9yIGRlZXAtc3BhY2UgQUdOIHJlc2VhcmNoIScpO1xuICAgICAgdGhpcy5vblNhdmVUcmlnZ2VyKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBdWRpbzogT0ZGJyA6ICdBdWRpbzogT04nO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhbXV0ZWQpO1xuICB9XG5cbiAgcHVibGljIHN5bmMoczogU2ltU3RhdGUpOiB2b2lkIHtcbiAgICBpZiAocy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgLy8gU2NvcmUgJiBSYW5rXG4gICAgdGhpcy5odWRSYW5rLnRleHRDb250ZW50ID0gUkFOS1Nbcy5yYW5rSW5kZXhdPy5uYW1lID8/IFJBTktTWzBdLm5hbWU7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzLnNjb3JlKTtcblxuICAgIC8vIEFjdGl2ZSBNaXNzaW9uXG4gICAgY29uc3QgYWN0aXZlTWlzc2lvbiA9IE1JU1NJT05TW3MuYWN0aXZlTWlzc2lvbkluZGV4XTtcbiAgICB0aGlzLmh1ZE1pc3Npb25UZXh0LnRleHRDb250ZW50ID0gYWN0aXZlTWlzc2lvblxuICAgICAgPyBgJHthY3RpdmVNaXNzaW9uLnRpdGxlfTogJHthY3RpdmVNaXNzaW9uLmRlc2NyaXB0aW9ufWBcbiAgICAgIDogJ0FsbCBsYWIgZ29hbHMgY29tcGxldGUhIEZyZWUgY29zbWljIHJlc2VhcmNoIG1vZGUuJztcblxuICAgIC8vIE1vZGUgQmFkZ2UgJiBBbmdsZVxuICAgIHRoaXMuaHVkTW9kZUJhZGdlLnRleHRDb250ZW50ID0gcy52aWV3aW5nTW9kZS50b1VwcGVyQ2FzZSgpO1xuICAgIHRoaXMuaHVkQW5nbGVEZWcudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMudmlld2luZ0FuZ2xlKX1cdTAwQjBgO1xuICAgIChbJ2JsYXphcicsICdxdWFzYXInLCAnc2V5ZmVydCddIGFzIFZpZXdpbmdNb2RlW10pLmZvckVhY2goKG0pID0+IHtcbiAgICAgIHRoaXMuYW5nbGVCdXR0b25zW21dLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMudmlld2luZ01vZGUgPT09IG0pO1xuICAgIH0pO1xuXG4gICAgLy8gVGVsZW1ldHJ5IE1ldGVyc1xuICAgIGNvbnN0IGx1bVJvdW5kZWQgPSBNYXRoLnJvdW5kKHMubHVtaW5vc2l0eVBjdCk7XG4gICAgdGhpcy5odWRFZGRWYWwudGV4dENvbnRlbnQgPSBgJHtsdW1Sb3VuZGVkfSVgO1xuICAgIC8vIDEwMCUgRWRkaW5ndG9uIHNpdHMgYXQgNzIlIHdpZHRoIG9uIGJhciAobWF4IH4xMzklKVxuICAgIGNvbnN0IGVkZFdpZHRoID0gTWF0aC5taW4oMTAwLCAocy5sdW1pbm9zaXR5UGN0IC8gMTM5KSAqIDEwMCk7XG4gICAgdGhpcy5odWRFZGRCYXIuc3R5bGUud2lkdGggPSBgJHtlZGRXaWR0aC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuaHVkRWRkQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2RhbmdlcicsIHMubHVtaW5vc2l0eVBjdCA+IDEwMCk7XG4gICAgdGhpcy5odWRFZGRCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnZ29sZCcsIHMubHVtaW5vc2l0eVBjdCA8PSAxMDApO1xuXG4gICAgY29uc3QgYWxpZ25Sb3VuZGVkID0gTWF0aC5yb3VuZChzLmpldEFsaWdubWVudCk7XG4gICAgdGhpcy5odWRBbGlnblZhbC50ZXh0Q29udGVudCA9IGAke2FsaWduUm91bmRlZH0lYDtcbiAgICB0aGlzLmh1ZEFsaWduQmFyLnN0eWxlLndpZHRoID0gYCR7YWxpZ25Sb3VuZGVkfSVgO1xuXG4gICAgY29uc3QgZmJSb3VuZGVkID0gTWF0aC5yb3VuZChzLmZlZWRiYWNrUHJvZ3Jlc3MpO1xuICAgIHRoaXMuaHVkRmVlZGJhY2tWYWwudGV4dENvbnRlbnQgPSBgJHtmYlJvdW5kZWR9JSAoJHtzLmdhbGF4eUZlZWRiYWNrQ291bnR9XHUwMEQ3KWA7XG4gICAgdGhpcy5odWRGZWVkYmFja0Jhci5zdHlsZS53aWR0aCA9IGAke2ZiUm91bmRlZH0lYDtcblxuICAgIHRoaXMuaHVkRWZmVmFsLnRleHRDb250ZW50ID0gYCR7cy5tYXNzQ29udmVyc2lvblBjdC50b0ZpeGVkKDEpfSVgO1xuXG4gICAgLy8gU2xpZGVycyAoYXZvaWQgZmlnaHRpbmcgdXNlciBkcmFnKVxuICAgIGlmIChkb2N1bWVudC5hY3RpdmVFbGVtZW50ICE9PSB0aGlzLnNsaWRlckluZmxvdykge1xuICAgICAgdGhpcy5zbGlkZXJJbmZsb3cudmFsdWUgPSBTdHJpbmcocy5nYXNJbmZsb3cpO1xuICAgIH1cbiAgICBpZiAoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCAhPT0gdGhpcy5zbGlkZXJUd2lzdCkge1xuICAgICAgdGhpcy5zbGlkZXJUd2lzdC52YWx1ZSA9IFN0cmluZyhzLm1hZ25ldGljVHdpc3QpO1xuICAgIH1cbiAgICB0aGlzLmh1ZEluZmxvd1ZhbC50ZXh0Q29udGVudCA9IGAke3MuZ2FzSW5mbG93fSVgO1xuICAgIHRoaXMuaHVkVHdpc3RWYWwudGV4dENvbnRlbnQgPSBgJHtzLm1hZ25ldGljVHdpc3R9JWA7XG5cbiAgICAvLyBMYXVuY2ggQnV0dG9uXG4gICAgY29uc3QgY2hhcmdlUm91bmRlZCA9IE1hdGgucm91bmQocy5qZXRDaGFyZ2UpO1xuICAgIGNvbnN0IGNhbkxhdW5jaCA9IHMuamV0Q2hhcmdlID49IDc1ICYmIHMuaGF6YXJkID09PSAnbm9uZScgJiYgcy5qZXRBY3RpdmVUaW1lciA8PSAwO1xuICAgIHRoaXMuYnRuTGF1bmNoSmV0LmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5JywgY2FuTGF1bmNoKTtcbiAgICBpZiAocy5qZXRBY3RpdmVUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuaHVkQ2hhcmdlU3ViLnRleHRDb250ZW50ID0gJ0pFVCBCTEFTVElORyEnO1xuICAgIH0gZWxzZSBpZiAoY2FuTGF1bmNoKSB7XG4gICAgICB0aGlzLmh1ZENoYXJnZVN1Yi50ZXh0Q29udGVudCA9IGBSRUFEWSAoJHtjaGFyZ2VSb3VuZGVkfSUpYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRDaGFyZ2VTdWIudGV4dENvbnRlbnQgPSBgQ0hBUkdFICR7Y2hhcmdlUm91bmRlZH0lYDtcbiAgICB9XG5cbiAgICAvLyBIYXphcmQgQmFubmVyXG4gICAgaWYgKHMuaGF6YXJkID09PSAncmFkaWF0aW9uX3NwaWtlJykge1xuICAgICAgdGhpcy5oYXphcmRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ3NoZWFyJyk7XG4gICAgICB0aGlzLmhhemFyZFRpdGxlLnRleHRDb250ZW50ID0gJ0hBWkFSRDogUkFESUFUSU9OIFBSRVNTVVJFIFNQSUtFISc7XG4gICAgICB0aGlzLmhhemFyZERlc2MudGV4dENvbnRlbnQgPSAnTHVtaW5vc2l0eSBleGNlZWRlZCAxMDAlIEVkZGluZ3Rvblx1MjAxNGZ1ZWwgaXMgYmxvd2luZyBhd2F5ISBMb3dlciBHYXMgSW5mbG93IGJlbG93IDc1JS4nO1xuICAgIH0gZWxzZSBpZiAocy5oYXphcmQgPT09ICdtYWduZXRpY19zaGVhcicpIHtcbiAgICAgIHRoaXMuaGF6YXJkQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5oYXphcmRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnc2hlYXInKTtcbiAgICAgIHRoaXMuaGF6YXJkVGl0bGUudGV4dENvbnRlbnQgPSAnSEFaQVJEOiBNQUdORVRJQyBTSEVBUiBJTlNUQUJJTElUWSEnO1xuICAgICAgdGhpcy5oYXphcmREZXNjLnRleHRDb250ZW50ID0gJ01hZ25ldGljIGxpbmVzIGFyZSBvdmVyLXR3aXN0ZWQhIEVhc2UgTWFnbmV0aWMgVHdpc3QgYmFjayB0b3dhcmQgNjBcdTIwMTM3NSUgdG8gYWxpZ24gamV0cy4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhhemFyZEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBDYWxpYnJhdGlvbiBXaXphcmRcbiAgICBpZiAocy50dXRvcmlhbEFjdGl2ZSAmJiBzLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3MudHV0b3JpYWxTdGVwXTtcbiAgICAgIHRoaXMud2l6YXJkQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMud2l6YXJkU3RlcExhYmVsLnRleHRDb250ZW50ID0gYENBTElCUkFUSU9OIFdJWkFSRCBcdTIwMjIgU1RFUCAke3MudHV0b3JpYWxTdGVwICsgMX0gLyAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgICAgdGhpcy53aXphcmRUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgICB0aGlzLndpemFyZEJvZHkudGV4dENvbnRlbnQgPSBzdGVwLmJvZHk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMud2l6YXJkQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IExhYkF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBMYWJIVUQgfSBmcm9tICcuLi9odWQnO1xuaW1wb3J0IHR5cGUgeyBBR05TaW11bGF0aW9uIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEhhemFyZFR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBHYXNQYXJ0aWNsZSB7XG4gIGFuZ2xlOiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGh1ZTogbnVtYmVyOyAvLyAwID0gZ29sZCwgMSA9IGFtYmVyLXdoaXRlXG4gIGJsb3duT3V0OiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBKZXRLbm90IHtcbiAgZGlzdDogbnVtYmVyOyAvLyAwLi4xIGFsb25nIGpldFxuICBzcGVlZDogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIHNpZGU6IDEgfCAtMTtcbn1cblxuaW50ZXJmYWNlIFNob2NrUmluZyB7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGluZVdpZHRoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBHYWxheHlDbG91ZCB7XG4gIGFuZ2xlOiBudW1iZXI7XG4gIGRpc3RSYXRpbzogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGZlZWRiYWNrR2xvdzogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQmdTdGFyIHtcbiAgbng6IG51bWJlcjtcbiAgbnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICB0aW50OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBBR05TaW1TY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltITogQUdOU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBhdWRpbyE6IExhYkF1ZGlvO1xuICBwcml2YXRlIGh1ZCE6IExhYkhVRDtcbiAgcHJpdmF0ZSBvblJlYWR5Q2FsbGJhY2s/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgYmdTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZGlza01haW4hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZGlza0dsb3chOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZHVzdHlUb3J1cyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBibGF6YXJGbGFyZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBibGF6YXJGbGFyZU91dGVyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgYmdTdGFyc0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByZWNlZGluZ0pldEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBnYXNHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29yZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBhcHByb2FjaGluZ0pldEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIGNlbnRlclggPSA2NDA7XG4gIHByaXZhdGUgY2VudGVyWSA9IDM2MDtcbiAgcHJpdmF0ZSB1bml0U2NhbGUgPSAxO1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuXG4gIHByaXZhdGUgZ2FzUGFydGljbGVzOiBHYXNQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgamV0S25vdHM6IEpldEtub3RbXSA9IFtdO1xuICBwcml2YXRlIHNob2NrUmluZ3M6IFNob2NrUmluZ1tdID0gW107XG4gIHByaXZhdGUgZ2FsYXh5Q2xvdWRzOiBHYWxheHlDbG91ZFtdID0gW107XG4gIHByaXZhdGUgYmdTdGFyczogQmdTdGFyW10gPSBbXTtcblxuICBwcml2YXRlIGRyYWdnaW5nQW5nbGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0RHJhZ1kgPSAwO1xuXG4gIHByaXZhdGUgdW5zdWJTaW1MaXN0ZW5lcnM6IEFycmF5PCgpID0+IHZvaWQ+ID0gW107XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdBR05TaW1TY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgYmluZFN5c3RlbXMoc2ltOiBBR05TaW11bGF0aW9uLCBhdWRpbzogTGFiQXVkaW8sIGh1ZDogTGFiSFVELCBvblJlYWR5OiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuaHVkID0gaHVkO1xuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrID0gb25SZWFkeTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29zbWljX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb3NtaWNfc3RhcmZpZWxkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYWNjcmV0aW9uX2Rpc2snLCAnYXNzZXRzL3Nwcml0ZXMvYWNjcmV0aW9uX2Rpc2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkdXN0eV90b3J1cycsICdhc3NldHMvc3ByaXRlcy9kdXN0eV90b3J1cy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2pldF9mbGFyZScsICdhc3NldHMvc3ByaXRlcy9qZXRfZmxhcmUucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG4gICAgdGhpcy5kcmFnZ2luZ0FuZ2xlID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0RHJhZ1kgPSAwO1xuICAgIHRoaXMuc2hvY2tSaW5ncyA9IFtdO1xuICAgIHRoaXMuaW5pdFBhcnRpY2xlcygpO1xuXG4gICAgLy8gMS4gRGVlcCBjb3NtaWMgc3RhcmZpZWxkIGJhY2tkcm9wXG4gICAgdGhpcy5iZ1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjb3NtaWNfYmcnKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIFR3aW5rbGluZyBzdGFycyAmIGhvc3QgZ2FsYXh5IHN0YXItZm9ybWluZyBjbG91ZHNcbiAgICB0aGlzLmJnU3RhcnNHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEpO1xuXG4gICAgLy8gMy4gUmVjZWRpbmcgcmVsYXRpdmlzdGljIGpldCAoYmVoaW5kIGFjY3JldGlvbiBkaXNrKVxuICAgIHRoaXMucmVjZWRpbmdKZXRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuXG4gICAgLy8gNC4gSW5mYWxsaW5nIGdvbGRlbiBnYXMgc3RyZWFtcyAmIHJhZGlhdGlvbiBibG93b3V0IHBhcnRpY2xlc1xuICAgIHRoaXMuZ2FzR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcblxuICAgIC8vIDUuIFN3aXJsaW5nIEdvbGRlbiBBY2NyZXRpb24gRGlzayAobm9ybWFsICsgYWRkaXRpdmUgaW5uZXIgcGxhc21hIGdsb3cpXG4gICAgdGhpcy5kaXNrTWFpbiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdhY2NyZXRpb25fZGlzaycpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuZGlza0dsb3cgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdhY2NyZXRpb25fZGlzaycpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg0LjIpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXRBbHBoYSgwLjU1KTtcblxuICAgIC8vIDYuIEV2ZW50IEhvcml6b24gU2hhZG93ICYgR3Jhdml0YXRpb25hbCBMZW5zaW5nIFBob3RvbiBSaW5nXG4gICAgdGhpcy5jb3JlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcblxuICAgIC8vIDcuIER1c3R5IE1vbGVjdWxhciBUb3J1cyAoZmFkZXMgaW4gZm9yIFNleWZlcnQgZWRnZS1vbiB2aWV3KVxuICAgIHRoaXMuZHVzdHlUb3J1cyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2R1c3R5X3RvcnVzJylcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDYpXG4gICAgICAuc2V0QWxwaGEoMCk7XG5cbiAgICAvLyA4LiBBcHByb2FjaGluZyBSZWxhdGl2aXN0aWMgSmV0ICsgVHdpc3RlZCBNYWduZXRpYyBIZWxpeFxuICAgIHRoaXMuYXBwcm9hY2hpbmdKZXRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuXG4gICAgLy8gOS4gQmxhemluZyBWaW9sZXQgUGxhc21hIFN0YXJidXJzdCBGbGFyZSAobm96emxlICYgQmxhemFyIERvcHBsZXIgYmVhbSlcbiAgICB0aGlzLmJsYXphckZsYXJlT3V0ZXIgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdqZXRfZmxhcmUnKVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNy40KVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0QWxwaGEoMC4zNSk7XG4gICAgdGhpcy5ibGF6YXJGbGFyZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2pldF9mbGFyZScpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg3LjYpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXRBbHBoYSgwLjU1KTtcblxuICAgIC8vIDEwLiBTaG9ja3dhdmVzICYgRmVlZGJhY2sgUmluZ3NcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg4KTtcblxuICAgIC8vIExheW91dCAmIFJlc2l6ZSBsaXN0ZW5lclxuICAgIHRoaXMuaGFuZGxlUmVzaXplKHRoaXMuc2NhbGUuZ2FtZVNpemUpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcblxuICAgIC8vIENhbnZhcyBkcmFnIHRvIHNtb290aGx5IHRpbHQgdmlld2luZyBhbmdsZVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0/LnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdnaW5nQW5nbGUgPSB0cnVlO1xuICAgICAgdGhpcy5sYXN0RHJhZ1kgPSBwLnk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocDogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZ0FuZ2xlIHx8ICFwLmlzRG93biB8fCB0aGlzLnNpbT8uc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IGR5ID0gcC55IC0gdGhpcy5sYXN0RHJhZ1k7XG4gICAgICB0aGlzLmxhc3REcmFnWSA9IHAueTtcbiAgICAgIGlmIChNYXRoLmFicyhkeSkgPiAwLjUpIHtcbiAgICAgICAgdGhpcy5zaW0ubnVkZ2VWaWV3aW5nQW5nbGUoZHkgKiAwLjI1KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRyYWdnaW5nQW5nbGUgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIC8vIFN1YnNjcmliZSB0byBzaW11bGF0aW9uIGV2ZW50c1xuICAgIHRoaXMuYmluZFNpbXVsYXRpb25FZmZlY3RzKCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgICB0aGlzLnVuc3ViU2ltTGlzdGVuZXJzLmZvckVhY2goKGZuKSA9PiBmbigpKTtcbiAgICAgIHRoaXMudW5zdWJTaW1MaXN0ZW5lcnMgPSBbXTtcbiAgICB9KTtcblxuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrPy4oKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFNpbXVsYXRpb25FZmZlY3RzKCk6IHZvaWQge1xuICAgIHRoaXMudW5zdWJTaW1MaXN0ZW5lcnMuZm9yRWFjaCgoZm4pID0+IGZuKCkpO1xuICAgIHRoaXMudW5zdWJTaW1MaXN0ZW5lcnMgPSBbXTtcbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm47XG5cbiAgICBjb25zdCBvbkpldExhdW5jaCA9IChwb3dlcjogbnVtYmVyKSA9PiB7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSg0MjAsIDAuMDA4ICsgcG93ZXIgKiAwLjAwNik7XG4gICAgICB0aGlzLnNob2NrUmluZ3MucHVzaChcbiAgICAgICAgeyByYWRpdXM6IDIyICogdGhpcy51bml0U2NhbGUsIG1heFJhZGl1czogMzQwICogdGhpcy51bml0U2NhbGUsIGFscGhhOiAwLjk1LCBjb2xvcjogMHhjOTc4ZmYsIGxpbmVXaWR0aDogNSB9LFxuICAgICAgICB7IHJhZGl1czogMTQgKiB0aGlzLnVuaXRTY2FsZSwgbWF4UmFkaXVzOiAyNDAgKiB0aGlzLnVuaXRTY2FsZSwgYWxwaGE6IDAuODUsIGNvbG9yOiAweGZmZmZmZiwgbGluZVdpZHRoOiAzIH0sXG4gICAgICAgIHsgcmFkaXVzOiAzMCAqIHRoaXMudW5pdFNjYWxlLCBtYXhSYWRpdXM6IDQyMCAqIHRoaXMudW5pdFNjYWxlLCBhbHBoYTogMC42NSwgY29sb3I6IDB4ZjhjNjYyLCBsaW5lV2lkdGg6IDIgfVxuICAgICAgKTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb25GZWVkYmFjayA9ICgpID0+IHtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMDUpO1xuICAgICAgZm9yIChjb25zdCBjbG91ZCBvZiB0aGlzLmdhbGF4eUNsb3Vkcykge1xuICAgICAgICBjbG91ZC5mZWVkYmFja0dsb3cgPSAxLjA7XG4gICAgICB9XG4gICAgICB0aGlzLnNob2NrUmluZ3MucHVzaCh7XG4gICAgICAgIHJhZGl1czogNDAgKiB0aGlzLnVuaXRTY2FsZSxcbiAgICAgICAgbWF4UmFkaXVzOiBNYXRoLm1heCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCkgKiAwLjY4LFxuICAgICAgICBhbHBoYTogMC45LFxuICAgICAgICBjb2xvcjogMHg1Y2U2ZmYsXG4gICAgICAgIGxpbmVXaWR0aDogNCxcbiAgICAgIH0pO1xuICAgIH07XG5cbiAgICBjb25zdCBvbkhhemFyZCA9IChoYXphcmQ6IEhhemFyZFR5cGUpID0+IHtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMDcpO1xuICAgICAgY29uc3QgY29sb3IgPSBoYXphcmQgPT09ICdyYWRpYXRpb25fc3Bpa2UnID8gMHhmZmFhNDQgOiAweGQ0NmJmZjtcbiAgICAgIHRoaXMuc2hvY2tSaW5ncy5wdXNoKHtcbiAgICAgICAgcmFkaXVzOiAzMCAqIHRoaXMudW5pdFNjYWxlLFxuICAgICAgICBtYXhSYWRpdXM6IDM2MCAqIHRoaXMudW5pdFNjYWxlLFxuICAgICAgICBhbHBoYTogMC45LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgbGluZVdpZHRoOiA1LFxuICAgICAgfSk7XG4gICAgICBpZiAoaGF6YXJkID09PSAncmFkaWF0aW9uX3NwaWtlJykge1xuICAgICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5nYXNQYXJ0aWNsZXMpIHtcbiAgICAgICAgICBwLmJsb3duT3V0ID0gMS4wO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcblxuICAgIHRoaXMuc2ltLm9uKCdqZXRfbGF1bmNoJywgb25KZXRMYXVuY2gpO1xuICAgIHRoaXMuc2ltLm9uKCdnYWxheHlfZmVlZGJhY2snLCBvbkZlZWRiYWNrKTtcbiAgICB0aGlzLnNpbS5vbignaGF6YXJkX3N0YXJ0Jywgb25IYXphcmQpO1xuXG4gICAgdGhpcy51bnN1YlNpbUxpc3RlbmVycy5wdXNoKFxuICAgICAgKCkgPT4gdGhpcy5zaW0ub2ZmKCdqZXRfbGF1bmNoJywgb25KZXRMYXVuY2gpLFxuICAgICAgKCkgPT4gdGhpcy5zaW0ub2ZmKCdnYWxheHlfZmVlZGJhY2snLCBvbkZlZWRiYWNrKSxcbiAgICAgICgpID0+IHRoaXMuc2ltLm9mZignaGF6YXJkX3N0YXJ0Jywgb25IYXphcmQpXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFBhcnRpY2xlcygpOiB2b2lkIHtcbiAgICB0aGlzLmdhc1BhcnRpY2xlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTQ7IGkrKykge1xuICAgICAgdGhpcy5nYXNQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIGFuZ2xlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHJhZGl1czogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAxLjE1LFxuICAgICAgICBzcGVlZDogMC41NSArIE1hdGgucmFuZG9tKCkgKiAxLjEsXG4gICAgICAgIHNpemU6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAyLjgsXG4gICAgICAgIGh1ZTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgYmxvd25PdXQ6IDAsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmpldEtub3RzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICB0aGlzLmpldEtub3RzLnB1c2goe1xuICAgICAgICBkaXN0OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICBzcGVlZDogMC41NSArIE1hdGgucmFuZG9tKCkgKiAwLjY1LFxuICAgICAgICBzaXplOiA0ICsgTWF0aC5yYW5kb20oKSAqIDgsXG4gICAgICAgIHNpZGU6IGkgJSAyID09PSAwID8gMSA6IC0xLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5nYWxheHlDbG91ZHMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEwOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoaSAvIDEwKSAqIE1hdGguUEkgKiAyICsgKGkgJSAyKSAqIDAuMTg7XG4gICAgICB0aGlzLmdhbGF4eUNsb3Vkcy5wdXNoKHtcbiAgICAgICAgYW5nbGU6IGEsXG4gICAgICAgIGRpc3RSYXRpbzogMC4zNiArIChpICUgMykgKiAwLjA2LFxuICAgICAgICBzaXplOiAxOCArIChpICUgMykgKiA5LFxuICAgICAgICBmZWVkYmFja0dsb3c6IDAsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJnU3RhcnMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY1OyBpKyspIHtcbiAgICAgIHRoaXMuYmdTdGFycy5wdXNoKHtcbiAgICAgICAgbng6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIG55OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICBzaXplOiAwLjggKyBNYXRoLnJhbmRvbSgpICogMS42LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB0aW50OiBpICUgNSA9PT0gMCA/IDB4ZmZlNGE4IDogaSAlIDcgPT09IDAgPyAweGQ5YjNmZiA6IDB4ZmZmZmZmLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzIwLCBnYW1lU2l6ZS53aWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDI0MCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRWaWV3cG9ydCgwLCAwLCB3LCBoKTtcblxuICAgIHRoaXMuY2VudGVyWCA9IHcgKiAwLjU7XG4gICAgLy8gU2xpZ2h0IGRvd253YXJkIG9mZnNldCBvbiBkZXNrdG9wIHNvIENhbGlicmF0aW9uIFdpemFyZCBuZXZlciB0b3VjaGVzIGRpc2s7IHVwd2FyZCBvbiBzaG9ydCBzY3JlZW5zXG4gICAgY29uc3QgeU9mZnNldCA9IHcgPCA2ODAgPyBoICogMC4wNCA6IGggPCA0NjAgPyAtaCAqIDAuMDQgOiBoICogMC4wMzU7XG4gICAgdGhpcy5jZW50ZXJZID0gaCAqIDAuNSArIHlPZmZzZXQ7XG4gICAgdGhpcy51bml0U2NhbGUgPSBNYXRoLm1pbih3LCBoKSAvIDcyMDtcblxuICAgIGlmICh0aGlzLmJnU3ByaXRlKSB7XG4gICAgICB0aGlzLmJnU3ByaXRlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpO1xuICAgICAgY29uc3Qgc2NhbGVYID0gdyAvIHRoaXMuYmdTcHJpdGUud2lkdGg7XG4gICAgICBjb25zdCBzY2FsZVkgPSBoIC8gdGhpcy5iZ1Nwcml0ZS5oZWlnaHQ7XG4gICAgICB0aGlzLmJnU3ByaXRlLnNldFNjYWxlKE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKSAqIDEuMDQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGFNcyAvIDEwMDApO1xuICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgIHRoaXMuc2ltVGltZSArPSB0aGlzLnNpbS5zdGF0ZS5wYXVzZWQgPyAwIDogZHQ7XG5cbiAgICAvLyBVcGRhdGUgY29udGludW91cyBhdWRpbyBydW1ibGUgYmFzZWQgb24gamV0IGNoYXJnZSAmIGFjdGl2ZSBidXJzdFxuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCBydW1ibGVMZXZlbCA9XG4gICAgICBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFzLnBhdXNlZFxuICAgICAgICA/IHMuamV0QWN0aXZlVGltZXIgPiAwXG4gICAgICAgICAgPyAwLjk1XG4gICAgICAgICAgOiAocy5qZXRDaGFyZ2UgLyAxMDApICogMC40NSArIChzLmx1bWlub3NpdHlQY3QgPiAxMDAgPyAwLjM1IDogMClcbiAgICAgICAgOiAwO1xuICAgIHRoaXMuYXVkaW8/LnVwZGF0ZUFtYmllbnRSdW1ibGUocnVtYmxlTGV2ZWwsIHMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXMucGF1c2VkKTtcblxuICAgIC8vIFN5bmMgSFVEXG4gICAgdGhpcy5odWQ/LnN5bmMocyk7XG5cbiAgICAvLyBSZW5kZXIgYWxsIHZpc3VhbCBsYXllcnNcbiAgICB0aGlzLnJlbmRlclNjZW5lKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2NlbmUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgY3ggPSB0aGlzLmNlbnRlclg7XG4gICAgY29uc3QgY3kgPSB0aGlzLmNlbnRlclk7XG4gICAgY29uc3QgdSA9IHRoaXMudW5pdFNjYWxlO1xuXG4gICAgLy8gVmlld2luZyBhbmdsZSB0cmlnb25vbWV0cnk6IDAgZGVnID0gQmxhemFyIChmYWNlLW9uIGRvd24gamV0KSwgOTAgZGVnID0gU2V5ZmVydCAoZWRnZS1vbilcbiAgICBjb25zdCBhbmdsZVJhZCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKHMudmlld2luZ0FuZ2xlKTtcbiAgICBjb25zdCBzaW5BID0gTWF0aC5zaW4oYW5nbGVSYWQpOyAvLyAwIGF0IEJsYXphciwgMSBhdCBTZXlmZXJ0XG4gICAgY29uc3QgY29zQSA9IE1hdGguY29zKGFuZ2xlUmFkKTsgLy8gMSBhdCBCbGF6YXIsIDAgYXQgU2V5ZmVydFxuICAgIGNvbnN0IGJsYXphckZhY3RvciA9IE1hdGgucG93KE1hdGgubWF4KDAsIDEgLSBzLnZpZXdpbmdBbmdsZSAvIDI4KSwgMS44KTtcbiAgICBjb25zdCBzZXlmZXJ0RmFjdG9yID0gUGhhc2VyLk1hdGguQ2xhbXAoKHMudmlld2luZ0FuZ2xlIC0gNDYpIC8gMzYsIDAsIDEpO1xuXG4gICAgLy8gU3VidGxlIGNvc21pYyBiYWNrZ3JvdW5kIGRyaWZ0XG4gICAgdGhpcy5iZ1Nwcml0ZS5yb3RhdGlvbiA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDAuMDQpICogMC4wMjU7XG5cbiAgICAvLyAxLiBUd2lua2xpbmcgc3RhcnMgJiBIb3N0IEdhbGF4eSBzdGFyLWZvcm1pbmcgbmVidWxhZVxuICAgIHRoaXMuYmdTdGFyc0dmeC5jbGVhcigpO1xuICAgIGZvciAoY29uc3Qgc3RhciBvZiB0aGlzLmJnU3RhcnMpIHtcbiAgICAgIGNvbnN0IHR3ID0gMC4zNSArIDAuNjUgKiAoMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi4yICsgc3Rhci5waGFzZSkpO1xuICAgICAgdGhpcy5iZ1N0YXJzR2Z4LmZpbGxTdHlsZShzdGFyLnRpbnQsIHR3ICogMC43NSk7XG4gICAgICB0aGlzLmJnU3RhcnNHZnguZmlsbENpcmNsZShzdGFyLm54ICogdywgc3Rhci5ueSAqIGgsIHN0YXIuc2l6ZSk7XG4gICAgfVxuXG4gICAgY29uc3QgZ2FsYXh5UmFkQmFzZSA9IE1hdGgubWluKHcsIGgpO1xuICAgIGZvciAoY29uc3QgY2xvdWQgb2YgdGhpcy5nYWxheHlDbG91ZHMpIHtcbiAgICAgIGNsb3VkLmFuZ2xlICs9IGR0ICogMC4wNDtcbiAgICAgIGNsb3VkLmZlZWRiYWNrR2xvdyA9IE1hdGgubWF4KDAsIGNsb3VkLmZlZWRiYWNrR2xvdyAtIGR0ICogMC4yNSk7XG4gICAgICBjb25zdCBneCA9IGN4ICsgTWF0aC5jb3MoY2xvdWQuYW5nbGUpICogZ2FsYXh5UmFkQmFzZSAqIGNsb3VkLmRpc3RSYXRpbyAqIDEuMTU7XG4gICAgICBjb25zdCBneSA9IGN5ICsgTWF0aC5zaW4oY2xvdWQuYW5nbGUpICogZ2FsYXh5UmFkQmFzZSAqIGNsb3VkLmRpc3RSYXRpbyAqIDAuNzg7XG4gICAgICBjb25zdCBnbG93ID0gMC4xNCArIGNsb3VkLmZlZWRiYWNrR2xvdyAqIDAuNTU7XG4gICAgICBjb25zdCBjb2wgPSBjbG91ZC5mZWVkYmFja0dsb3cgPiAwLjE1ID8gMHg1Y2U2ZmYgOiAweGY4YzY2MjtcbiAgICAgIHRoaXMuYmdTdGFyc0dmeC5maWxsU3R5bGUoY29sLCBnbG93ICogMC4zNSk7XG4gICAgICB0aGlzLmJnU3RhcnNHZnguZmlsbENpcmNsZShneCwgZ3ksIGNsb3VkLnNpemUgKiB1ICogKDEgKyBjbG91ZC5mZWVkYmFja0dsb3cgKiAwLjUpKTtcbiAgICAgIHRoaXMuYmdTdGFyc0dmeC5maWxsU3R5bGUoMHhmZmZmZmYsIGdsb3cgKiAwLjU1KTtcbiAgICAgIHRoaXMuYmdTdGFyc0dmeC5maWxsQ2lyY2xlKGd4LCBneSwgY2xvdWQuc2l6ZSAqIHUgKiAwLjI0KTtcbiAgICAgIGlmIChjbG91ZC5mZWVkYmFja0dsb3cgPiAwLjA1KSB7XG4gICAgICAgIHRoaXMuYmdTdGFyc0dmeC5saW5lU3R5bGUoMiwgMHg1Y2U2ZmYsIGNsb3VkLmZlZWRiYWNrR2xvdyAqIDAuNzUpO1xuICAgICAgICB0aGlzLmJnU3RhcnNHZnguc3Ryb2tlQ2lyY2xlKGd4LCBneSwgY2xvdWQuc2l6ZSAqIHUgKiAoMS4yICsgKDEgLSBjbG91ZC5mZWVkYmFja0dsb3cpICogMS41KSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSmV0IGF4aXMgb3JpZW50YXRpb246IHRpbHRlZCBzbGlnaHRseSAoLTI0IGRlZykgZm9yIGRyYW1hdGljIGFzdHJvcGh5c2ljYWwgY29tcG9zaXRpb25cbiAgICBjb25zdCBheGlzVGlsdCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKC0yNCk7XG4gICAgY29uc3QgamV0RGlyWCA9IE1hdGguc2luKGF4aXNUaWx0KTtcbiAgICBjb25zdCBqZXREaXJZID0gLU1hdGguY29zKGF4aXNUaWx0KTtcbiAgICBjb25zdCBwZXJwWCA9IC1qZXREaXJZO1xuICAgIGNvbnN0IHBlcnBZID0gamV0RGlyWDtcblxuICAgIC8vIEpldCBwcm9qZWN0ZWQgbGVuZ3RoIHNjYWxlcyB3aXRoIHNpbih2aWV3aW5nQW5nbGUpXG4gICAgY29uc3QgbWF4SmV0TGVuID0gTWF0aC5tYXgodywgaCkgKiAwLjU4ICogKDAuMiArIDAuODUgKiBzaW5BKSAqICgwLjQ1ICsgMC43NSAqIHMuamV0UG93ZXIpO1xuICAgIGNvbnN0IGpldEJhc2VXaWR0aCA9ICgxOCArIHMuamV0UG93ZXIgKiAyMikgKiB1ICogKDEgKyAoMSAtIHMuamV0QWxpZ25tZW50IC8gMTAwKSAqIDAuNTUpO1xuXG4gICAgLy8gVXBkYXRlIHRyYXZlbGluZyBqZXQgcGxhc21hIGtub3RzXG4gICAgZm9yIChjb25zdCBrIG9mIHRoaXMuamV0S25vdHMpIHtcbiAgICAgIGlmICghcy5wYXVzZWQpIHtcbiAgICAgICAgay5kaXN0ICs9IGR0ICogay5zcGVlZCAqICgwLjY1ICsgcy5qZXRQb3dlciAqIDEuNDUpO1xuICAgICAgICBpZiAoay5kaXN0ID4gMSkgay5kaXN0IC09IDE7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gUmVjZWRpbmcgSmV0IChzaWRlID0gLTEsIGJlaGluZCBhY2NyZXRpb24gZGlzaylcbiAgICB0aGlzLnJlY2VkaW5nSmV0R2Z4LmNsZWFyKCk7XG4gICAgaWYgKHMudmlld2luZ0FuZ2xlID4gMTApIHtcbiAgICAgIGNvbnN0IHJlY2VkZUFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoKHMudmlld2luZ0FuZ2xlIC0gMTApIC8gMzAsIDAsIDEpICogKDAuMzUgKyAwLjY1ICogcy5qZXRQb3dlcik7XG4gICAgICB0aGlzLmRyYXdKZXRCZWFtKFxuICAgICAgICB0aGlzLnJlY2VkaW5nSmV0R2Z4LFxuICAgICAgICBjeCxcbiAgICAgICAgY3ksXG4gICAgICAgIC1qZXREaXJYLFxuICAgICAgICAtamV0RGlyWSxcbiAgICAgICAgcGVycFgsXG4gICAgICAgIHBlcnBZLFxuICAgICAgICBtYXhKZXRMZW4gKiAwLjkyLFxuICAgICAgICBqZXRCYXNlV2lkdGggKiAwLjksXG4gICAgICAgIHJlY2VkZUFscGhhICogMC44NSxcbiAgICAgICAgLTFcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gMy4gSW5mYWxsaW5nIEdvbGRlbiBHYXMgU3RyZWFtcyAmIFJhZGlhdGlvbiBCbG93b3V0IFBhcnRpY2xlc1xuICAgIHRoaXMuZ2FzR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgZGlza1J4ID0gKDE3NSArIHMuZGlza01hc3MgKiAwLjY1KSAqIHU7XG4gICAgY29uc3QgZGlza1J5ID0gZGlza1J4ICogTWF0aC5tYXgoMC4xOCwgY29zQSk7XG4gICAgY29uc3QgaW5mbG93U3BlZWQgPSAwLjQgKyAocy5nYXNJbmZsb3cgLyAxMDApICogMS44O1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuZ2FzUGFydGljbGVzKSB7XG4gICAgICBpZiAoIXMucGF1c2VkKSB7XG4gICAgICAgIHAuYW5nbGUgKz0gZHQgKiBwLnNwZWVkICogaW5mbG93U3BlZWQgKiAoMS4yIC8gTWF0aC5tYXgoMC4zNSwgcC5yYWRpdXMpKTtcbiAgICAgICAgaWYgKHMuaGF6YXJkID09PSAncmFkaWF0aW9uX3NwaWtlJyB8fCBwLmJsb3duT3V0ID4gMC4wNSkge1xuICAgICAgICAgIHAucmFkaXVzICs9IGR0ICogKDEuMSArIHAuYmxvd25PdXQgKiAxLjQpO1xuICAgICAgICAgIHAuYmxvd25PdXQgPSBNYXRoLm1heCgwLCBwLmJsb3duT3V0IC0gZHQgKiAwLjYpO1xuICAgICAgICAgIGlmIChwLnJhZGl1cyA+IDIuMikge1xuICAgICAgICAgICAgcC5yYWRpdXMgPSAwLjQyICsgTWF0aC5yYW5kb20oKSAqIDAuMzU7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHAucmFkaXVzIC09IGR0ICogKDAuMTQgKyAocy5nYXNJbmZsb3cgLyAxMDApICogMC4yOCk7XG4gICAgICAgICAgaWYgKHAucmFkaXVzIDwgMC4yOCkge1xuICAgICAgICAgICAgcC5yYWRpdXMgPSAxLjE1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHB4ID0gY3ggKyBNYXRoLmNvcyhwLmFuZ2xlKSAqIGRpc2tSeCAqIHAucmFkaXVzO1xuICAgICAgY29uc3QgcHkgPSBjeSArIE1hdGguc2luKHAuYW5nbGUpICogZGlza1J5ICogcC5yYWRpdXM7XG4gICAgICBjb25zdCBhbHBoYSA9IFBoYXNlci5NYXRoLkNsYW1wKDEuMyAtIHAucmFkaXVzICogMC42NSwgMC4xMiwgMC45KSAqICgwLjM1ICsgcy5nYXNJbmZsb3cgLyAxMzApO1xuICAgICAgY29uc3QgY29sID0gcy5oYXphcmQgPT09ICdyYWRpYXRpb25fc3Bpa2UnID8gMHhmZmYzYjggOiBwLmh1ZSA+IDAuNDUgPyAweGY4YzY2MiA6IDB4ZmY5YjNkO1xuICAgICAgdGhpcy5nYXNHZnguZmlsbFN0eWxlKGNvbCwgYWxwaGEpO1xuICAgICAgdGhpcy5nYXNHZnguZmlsbENpcmNsZShweCwgcHksIHAuc2l6ZSAqIHUpO1xuICAgIH1cblxuICAgIC8vIDQuIFN3aXJsaW5nIEdvbGRlbiBBY2NyZXRpb24gRGlzayBTcHJpdGVzXG4gICAgY29uc3QgYmFzZURpc2tTY2FsZSA9ICgwLjcyICsgKHMuZGlza01hc3MgLyAxMDApICogMC4zMikgKiB1O1xuICAgIGNvbnN0IGRpc2tTY2FsZVkgPSBNYXRoLm1heCgwLjE2LCBjb3NBKSAqIGJhc2VEaXNrU2NhbGU7XG4gICAgY29uc3Qgc3BpblJhdGUgPSAwLjQ1ICsgKHMubHVtaW5vc2l0eVBjdCAvIDEwMCkgKiAxLjU1O1xuICAgIGNvbnN0IGRpc2tSb3QgPSB0aGlzLnNpbVRpbWUgKiBzcGluUmF0ZTtcblxuICAgIHRoaXMuZGlza01haW4uc2V0UG9zaXRpb24oY3gsIGN5KTtcbiAgICB0aGlzLmRpc2tNYWluLnNldFNjYWxlKGJhc2VEaXNrU2NhbGUsIGRpc2tTY2FsZVkpO1xuICAgIHRoaXMuZGlza01haW4uc2V0Um90YXRpb24oZGlza1JvdCAqIDAuMzUpO1xuICAgIHRoaXMuZGlza01haW4uc2V0QWxwaGEoMC43MiArIE1hdGgubWluKDAuMjgsIHMubHVtaW5vc2l0eVBjdCAvIDM0MCkpO1xuXG4gICAgdGhpcy5kaXNrR2xvdy5zZXRQb3NpdGlvbihjeCwgY3kpO1xuICAgIHRoaXMuZGlza0dsb3cuc2V0U2NhbGUoYmFzZURpc2tTY2FsZSAqICgxLjAyICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNSkgKiAwLjAyNSksIGRpc2tTY2FsZVkgKiAxLjA0KTtcbiAgICB0aGlzLmRpc2tHbG93LnNldFJvdGF0aW9uKC1kaXNrUm90ICogMC4yMik7XG4gICAgY29uc3QgZ2xvd0FscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoMC4yMiArIChzLmx1bWlub3NpdHlQY3QgLyAxMTApICogMC42NSwgMC4xNSwgMC45NSk7XG4gICAgdGhpcy5kaXNrR2xvdy5zZXRBbHBoYShnbG93QWxwaGEpO1xuICAgIGlmIChzLmx1bWlub3NpdHlQY3QgPiAxMDApIHtcbiAgICAgIHRoaXMuZGlza0dsb3cuc2V0VGludCgweGZmZjBjMik7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZGlza0dsb3cuY2xlYXJUaW50KCk7XG4gICAgfVxuXG4gICAgLy8gNS4gRXZlbnQgSG9yaXpvbiBTaGFkb3cgKyBHcmF2aXRhdGlvbmFsIExlbnNpbmcgUGhvdG9uIFJpbmdcbiAgICB0aGlzLmNvcmVHZnguY2xlYXIoKTtcbiAgICBjb25zdCBiaFJhZGl1cyA9IDM0ICogdSAqICgxIC0gc2V5ZmVydEZhY3RvciAqIDAuMik7XG5cbiAgICAvLyBTdWJ0bGUgZ29sZGVuIGdyYXZpdGF0aW9uYWwgbGVuc2luZyB1cHBlci9sb3dlciBoYWxvIGFyb3VuZCBldmVudCBob3Jpem9uXG4gICAgY29uc3QgbGVuc0FscGhhID0gKDAuNDUgKyBNYXRoLm1pbigwLjUsIHMubHVtaW5vc2l0eVBjdCAvIDE4MCkpICogKDEgLSBzZXlmZXJ0RmFjdG9yICogMC41NSk7XG4gICAgdGhpcy5jb3JlR2Z4LmxpbmVTdHlsZSg1ICogdSwgMHhmOGM2NjIsIGxlbnNBbHBoYSAqIDAuNTUpO1xuICAgIHRoaXMuY29yZUdmeC5zdHJva2VDaXJjbGUoY3gsIGN5LCBiaFJhZGl1cyAqIDEuMjQpO1xuICAgIHRoaXMuY29yZUdmeC5saW5lU3R5bGUoMi4yICogdSwgMHhmZmY3ZDYsIGxlbnNBbHBoYSAqIDAuOTIpO1xuICAgIHRoaXMuY29yZUdmeC5zdHJva2VDaXJjbGUoY3gsIGN5LCBiaFJhZGl1cyAqIDEuMDcpO1xuXG4gICAgLy8gUGl0Y2gtYmxhY2sgZXZlbnQgaG9yaXpvbiBzaGFkb3dcbiAgICB0aGlzLmNvcmVHZnguZmlsbFN0eWxlKDB4MDMwMjA4LCAxKTtcbiAgICB0aGlzLmNvcmVHZnguZmlsbENpcmNsZShjeCwgY3ksIGJoUmFkaXVzKTtcblxuICAgIC8vIDYuIER1c3R5IE1vbGVjdWxhciBUb3J1cyAoU2V5ZmVydCBFZGdlLU9uIE9ic2N1cmF0aW9uKVxuICAgIHRoaXMuZHVzdHlUb3J1cy5zZXRQb3NpdGlvbihjeCwgY3kgKyA2ICogdSk7XG4gICAgdGhpcy5kdXN0eVRvcnVzLnNldFNjYWxlKGJhc2VEaXNrU2NhbGUgKiAxLjE4LCBiYXNlRGlza1NjYWxlICogKDAuNjggKyBzZXlmZXJ0RmFjdG9yICogMC4zNikpO1xuICAgIHRoaXMuZHVzdHlUb3J1cy5zZXRBbHBoYShzZXlmZXJ0RmFjdG9yICogMC45Nik7XG5cbiAgICAvLyA3LiBBcHByb2FjaGluZyBSZWxhdGl2aXN0aWMgSmV0ICsgVHdpc3RlZCBNYWduZXRpYyBIZWxpeCAoc2lkZSA9ICsxLCBpbiBmcm9udCBvZiBkaXNrKVxuICAgIHRoaXMuYXBwcm9hY2hpbmdKZXRHZnguY2xlYXIoKTtcbiAgICBjb25zdCBhcHByb2FjaEFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoMC40NSArIHMuamV0UG93ZXIgKiAwLjY1LCAwLjI1LCAxLjApO1xuICAgIGlmIChzLnZpZXdpbmdBbmdsZSA+IDgpIHtcbiAgICAgIHRoaXMuZHJhd0pldEJlYW0oXG4gICAgICAgIHRoaXMuYXBwcm9hY2hpbmdKZXRHZngsXG4gICAgICAgIGN4LFxuICAgICAgICBjeSxcbiAgICAgICAgamV0RGlyWCxcbiAgICAgICAgamV0RGlyWSxcbiAgICAgICAgcGVycFgsXG4gICAgICAgIHBlcnBZLFxuICAgICAgICBtYXhKZXRMZW4sXG4gICAgICAgIGpldEJhc2VXaWR0aCxcbiAgICAgICAgYXBwcm9hY2hBbHBoYSxcbiAgICAgICAgMVxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyA4LiBCbGF6aW5nIFZpb2xldCBQbGFzbWEgQ29yZSBGbGFyZSAoc2NhbGVzIGRyYW1hdGljYWxseSBpbiBCbGF6YXIgaGVhZC1vbiB2aWV3ISlcbiAgICBjb25zdCBibGF6YXJGbGlja2VyID0gMSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDE5KSAqIDAuMDggKiBibGF6YXJGYWN0b3IgKyBNYXRoLmNvcyh0aGlzLnNpbVRpbWUgKiAzMSkgKiAwLjA1ICogYmxhemFyRmFjdG9yO1xuICAgIGNvbnN0IGJ1cnN0U2NhbGUgPSBzLmpldEFjdGl2ZVRpbWVyID4gMCA/IDEuMzggOiAxLjA7XG4gICAgY29uc3QgZmxhcmVTY2FsZSA9ICgwLjI4ICsgcy5qZXRQb3dlciAqIDAuMzQgKyBibGF6YXJGYWN0b3IgKiAwLjg1KSAqIHUgKiBibGF6YXJGbGlja2VyICogYnVyc3RTY2FsZTtcbiAgICBjb25zdCBmbGFyZUFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAoMC4yNSArIHMuamV0UG93ZXIgKiAwLjQ1ICsgYmxhemFyRmFjdG9yICogMC42NSkgKiAoMSAtIHNleWZlcnRGYWN0b3IgKiAwLjY4KSxcbiAgICAgIDAuMDgsXG4gICAgICAxXG4gICAgKTtcblxuICAgIHRoaXMuYmxhemFyRmxhcmUuc2V0UG9zaXRpb24oY3gsIGN5KTtcbiAgICB0aGlzLmJsYXphckZsYXJlLnNldFNjYWxlKGZsYXJlU2NhbGUpO1xuICAgIHRoaXMuYmxhemFyRmxhcmUuc2V0Um90YXRpb24odGhpcy5zaW1UaW1lICogKDAuNCArIGJsYXphckZhY3RvciAqIDAuOSkpO1xuICAgIHRoaXMuYmxhemFyRmxhcmUuc2V0QWxwaGEoZmxhcmVBbHBoYSk7XG5cbiAgICB0aGlzLmJsYXphckZsYXJlT3V0ZXIuc2V0UG9zaXRpb24oY3gsIGN5KTtcbiAgICB0aGlzLmJsYXphckZsYXJlT3V0ZXIuc2V0U2NhbGUoZmxhcmVTY2FsZSAqIDEuNTUpO1xuICAgIHRoaXMuYmxhemFyRmxhcmVPdXRlci5zZXRSb3RhdGlvbigtdGhpcy5zaW1UaW1lICogMC4yOCk7XG4gICAgdGhpcy5ibGF6YXJGbGFyZU91dGVyLnNldEFscGhhKGZsYXJlQWxwaGEgKiAoMC40MiArIGJsYXphckZhY3RvciAqIDAuNCkpO1xuXG4gICAgLy8gSW4gQmxhemFyIHZpZXcsIGVtaXQgcHVsc2luZyByZWxhdGl2aXN0aWMgRG9wcGxlciByaW5ncyBzdHJhaWdodCB0b3dhcmQgY2FtZXJhXG4gICAgaWYgKGJsYXphckZhY3RvciA+IDAuNCAmJiBzLmpldFBvd2VyID4gMC4zNSAmJiBNYXRoLnJhbmRvbSgpIDwgZHQgKiAoMi41ICsgcy5qZXRQb3dlciAqIDQpKSB7XG4gICAgICB0aGlzLnNob2NrUmluZ3MucHVzaCh7XG4gICAgICAgIHJhZGl1czogMTggKiB1LFxuICAgICAgICBtYXhSYWRpdXM6IDI2MCAqIHUgKiAoMC43ICsgcy5qZXRQb3dlciAqIDAuNiksXG4gICAgICAgIGFscGhhOiAwLjY1ICogYmxhemFyRmFjdG9yLFxuICAgICAgICBjb2xvcjogMHhjOTc4ZmYsXG4gICAgICAgIGxpbmVXaWR0aDogMi41LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gOS4gVXBkYXRlICYgRHJhdyBTaG9ja3dhdmUgUmluZ3NcbiAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvY2tSaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuc2hvY2tSaW5nc1tpXTtcbiAgICAgIGlmICghcy5wYXVzZWQpIHtcbiAgICAgICAgcmluZy5yYWRpdXMgKz0gZHQgKiAoMjYwICogdSk7XG4gICAgICAgIHJpbmcuYWxwaGEgPSBNYXRoLm1heCgwLCByaW5nLmFscGhhICogKDEgLSBkdCAqIDEuNDUpKTtcbiAgICAgIH1cbiAgICAgIGlmIChyaW5nLnJhZGl1cyA+PSByaW5nLm1heFJhZGl1cyB8fCByaW5nLmFscGhhIDw9IDAuMDIpIHtcbiAgICAgICAgdGhpcy5zaG9ja1JpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZShyaW5nLmxpbmVXaWR0aCwgcmluZy5jb2xvciwgcmluZy5hbHBoYSk7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShjeCwgY3ksIHJpbmcucmFkaXVzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdKZXRCZWFtKFxuICAgIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBkaXJYOiBudW1iZXIsXG4gICAgZGlyWTogbnVtYmVyLFxuICAgIHBlcnBYOiBudW1iZXIsXG4gICAgcGVycFk6IG51bWJlcixcbiAgICBsZW5ndGg6IG51bWJlcixcbiAgICBiYXNlV2lkdGg6IG51bWJlcixcbiAgICBhbHBoYTogbnVtYmVyLFxuICAgIHNpZGU6IDEgfCAtMVxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG4gICAgY29uc3Qgc2VnbWVudHMgPSAxNjtcbiAgICBjb25zdCB3b2JibGVBbXAgPSAocy5zaGVhcldvYmJsZSAqIDM0ICsgKHMuaGF6YXJkID09PSAnbWFnbmV0aWNfc2hlYXInID8gMjQgOiAwKSkgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICBjb25zdCB0d2lzdEZyZXEgPSAwLjAzICsgKHMubWFnbmV0aWNUd2lzdCAvIDEwMCkgKiAwLjA3O1xuXG4gICAgLy8gRHJhdyBvdXRlciBibGF6aW5nIHZpb2xldCBzaGVhdGggJiBpbm5lciBpbmNhbmRlc2NlbnQgd2hpdGUtbGF2ZW5kZXIgY29yZVxuICAgIGNvbnN0IGxheWVycyA9IFtcbiAgICAgIHsgd2lkdGhNdWx0OiAxLjY1LCBjb2xvcjogMHg3YjJjZmYsIGFscGhhTXVsdDogMC4yNCB9LFxuICAgICAgeyB3aWR0aE11bHQ6IDAuOTUsIGNvbG9yOiAweGI2NjZmZiwgYWxwaGFNdWx0OiAwLjU2IH0sXG4gICAgICB7IHdpZHRoTXVsdDogMC4zNiwgY29sb3I6IDB4ZjdlNmZmLCBhbHBoYU11bHQ6IDAuOTIgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCBsYXllciBvZiBsYXllcnMpIHtcbiAgICAgIGxldCBwcmV2WCA9IGN4O1xuICAgICAgbGV0IHByZXZZID0gY3k7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8PSBzZWdtZW50czsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHQgPSBpIC8gc2VnbWVudHM7XG4gICAgICAgIGNvbnN0IGRpc3QgPSB0ICogbGVuZ3RoO1xuICAgICAgICBjb25zdCBzaGVhck9mZnNldCA9IE1hdGguc2luKHQgKiA3LjUgLSB0aGlzLnNpbVRpbWUgKiA5ICogc2lkZSkgKiB3b2JibGVBbXAgKiB0O1xuICAgICAgICBjb25zdCBueCA9IGN4ICsgZGlyWCAqIGRpc3QgKyBwZXJwWCAqIHNoZWFyT2Zmc2V0O1xuICAgICAgICBjb25zdCBueSA9IGN5ICsgZGlyWSAqIGRpc3QgKyBwZXJwWSAqIHNoZWFyT2Zmc2V0O1xuXG4gICAgICAgIGNvbnN0IHdpZHRoID0gYmFzZVdpZHRoICogbGF5ZXIud2lkdGhNdWx0ICogKDAuNDIgKyB0ICogMC45NSk7XG4gICAgICAgIGNvbnN0IHNlZ0FscGhhID0gYWxwaGEgKiBsYXllci5hbHBoYU11bHQgKiAoMSAtIHQgKiAwLjcyKTtcbiAgICAgICAgZ2Z4LmxpbmVTdHlsZSh3aWR0aCwgbGF5ZXIuY29sb3IsIHNlZ0FscGhhKTtcbiAgICAgICAgZ2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICBnZngubW92ZVRvKHByZXZYLCBwcmV2WSk7XG4gICAgICAgIGdmeC5saW5lVG8obngsIG55KTtcbiAgICAgICAgZ2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgICBwcmV2WCA9IG54O1xuICAgICAgICBwcmV2WSA9IG55O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgdHdpc3RlZCBoZWxpY2FsIG1hZ25ldGljIGZpZWxkIGxpbmVzIHdyYXBwaW5nIHRoZSBqZXRcbiAgICBjb25zdCBoZWxpeFdpZHRoID0gYmFzZVdpZHRoICogKDAuOTUgKyAoMSAtIHMuamV0QWxpZ25tZW50IC8gMTAwKSAqIDAuOCk7XG4gICAgY29uc3QgaGVsaXhDb2xvciA9IHMuaGF6YXJkID09PSAnbWFnbmV0aWNfc2hlYXInID8gMHhmZjZiZTYgOiAweGQ0OWVmZjtcbiAgICBmb3IgKGxldCBzdHJhbmQgPSAwOyBzdHJhbmQgPCAyOyBzdHJhbmQrKykge1xuICAgICAgY29uc3QgcGhhc2VPZmZzZXQgPSBzdHJhbmQgKiBNYXRoLlBJO1xuICAgICAgZ2Z4LmxpbmVTdHlsZSgxLjggKiB0aGlzLnVuaXRTY2FsZSwgaGVsaXhDb2xvciwgYWxwaGEgKiAwLjU1KTtcbiAgICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDUyOyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9IGkgLyA1MjtcbiAgICAgICAgY29uc3QgZGlzdCA9IHQgKiBsZW5ndGggKiAwLjkyO1xuICAgICAgICBjb25zdCBzaGVhck9mZnNldCA9IE1hdGguc2luKHQgKiA3LjUgLSB0aGlzLnNpbVRpbWUgKiA5ICogc2lkZSkgKiB3b2JibGVBbXAgKiB0O1xuICAgICAgICBjb25zdCBoZWxpeE9mZnNldCA9IE1hdGguc2luKGRpc3QgKiB0d2lzdEZyZXEgLSB0aGlzLnNpbVRpbWUgKiA3LjUgKyBwaGFzZU9mZnNldCkgKiBoZWxpeFdpZHRoICogKDAuNDUgKyB0ICogMC44NSk7XG4gICAgICAgIGNvbnN0IHB4ID0gY3ggKyBkaXJYICogZGlzdCArIHBlcnBYICogKHNoZWFyT2Zmc2V0ICsgaGVsaXhPZmZzZXQpO1xuICAgICAgICBjb25zdCBweSA9IGN5ICsgZGlyWSAqIGRpc3QgKyBwZXJwWSAqIChzaGVhck9mZnNldCArIGhlbGl4T2Zmc2V0KTtcbiAgICAgICAgaWYgKGkgPT09IDApIGdmeC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnZngubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBnZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgdHJhdmVsaW5nIHJlbGF0aXZpc3RpYyBzeW5jaHJvdHJvbiBwbGFzbWEga25vdHNcbiAgICBmb3IgKGNvbnN0IGsgb2YgdGhpcy5qZXRLbm90cykge1xuICAgICAgaWYgKGsuc2lkZSAhPT0gc2lkZSkgY29udGludWU7XG4gICAgICBjb25zdCB0ID0gay5kaXN0O1xuICAgICAgY29uc3QgZGlzdCA9IHQgKiBsZW5ndGg7XG4gICAgICBjb25zdCBzaGVhck9mZnNldCA9IE1hdGguc2luKHQgKiA3LjUgLSB0aGlzLnNpbVRpbWUgKiA5ICogc2lkZSkgKiB3b2JibGVBbXAgKiB0O1xuICAgICAgY29uc3Qga3ggPSBjeCArIGRpclggKiBkaXN0ICsgcGVycFggKiBzaGVhck9mZnNldDtcbiAgICAgIGNvbnN0IGt5ID0gY3kgKyBkaXJZICogZGlzdCArIHBlcnBZICogc2hlYXJPZmZzZXQ7XG4gICAgICBjb25zdCBrQWxwaGEgPSBhbHBoYSAqICgxIC0gdCAqIDAuODUpO1xuICAgICAgZ2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwga0FscGhhICogMC45KTtcbiAgICAgIGdmeC5maWxsQ2lyY2xlKGt4LCBreSwgay5zaXplICogdGhpcy51bml0U2NhbGUgKiAoMC41ICsgcy5qZXRQb3dlciAqIDAuNDUpKTtcbiAgICAgIGdmeC5maWxsU3R5bGUoMHhjODdkZmYsIGtBbHBoYSAqIDAuNDUpO1xuICAgICAgZ2Z4LmZpbGxDaXJjbGUoa3gsIGt5LCBrLnNpemUgKiB0aGlzLnVuaXRTY2FsZSAqIDEuNDUpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBBTkdMRV9QUkVTRVRTLCBNSVNTSU9OUywgUkFOS1MsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB0eXBlIHsgQ29uY2VwdElkLCBIYXphcmRUeXBlLCBTYXZlRGF0YSwgU2ltU3RhdGUsIFZpZXdpbmdNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgc3RhdGVfY2hhbmdlZDogKHN0YXRlOiBTaW1TdGF0ZSkgPT4gdm9pZDtcbiAgamV0X2xhdW5jaDogKHBvd2VyOiBudW1iZXIpID0+IHZvaWQ7XG4gIGdhbGF4eV9mZWVkYmFjazogKGNvdW50OiBudW1iZXIpID0+IHZvaWQ7XG4gIGhhemFyZF9zdGFydDogKGhhemFyZDogSGF6YXJkVHlwZSkgPT4gdm9pZDtcbiAgaGF6YXJkX2NsZWFyOiAoaGF6YXJkOiBIYXphcmRUeXBlKSA9PiB2b2lkO1xuICBhbmdsZV9jaGFuZ2U6IChtb2RlOiBWaWV3aW5nTW9kZSwgYW5nbGVEZWc6IG51bWJlcikgPT4gdm9pZDtcbiAgbWlzc2lvbl9jb21wbGV0ZTogKHRpdGxlOiBzdHJpbmcsIHJld2FyZDogbnVtYmVyKSA9PiB2b2lkO1xuICBjb25jZXB0X2Rpc2NvdmVyZWQ6IChjb25jZXB0SWQ6IENvbmNlcHRJZCkgPT4gdm9pZDtcbiAgdHV0b3JpYWxfc3RlcDogKHN0ZXBJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICB0dXRvcmlhbF9kb25lOiAoKSA9PiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChtaW4sIE1hdGgubWluKG1heCwgdikpO1xufVxuXG5leHBvcnQgY2xhc3MgQUdOU2ltdWxhdGlvbiBleHRlbmRzIEV2ZW50RW1pdHRlcjxTaW1FdmVudHM+IHtcbiAgcHVibGljIHN0YXRlOiBTaW1TdGF0ZTtcbiAgcHJpdmF0ZSBoYWRTcGlrZUJlZm9yZSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKHNhdmVkPzogUGFydGlhbDxTYXZlRGF0YT4pIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHNhdmVkPy5oaWdoU2NvcmUpID8gTnVtYmVyKHNhdmVkIS5oaWdoU2NvcmUpIDogMCxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgZ2FzSW5mbG93OiAzOCxcbiAgICAgIG1hZ25ldGljVHdpc3Q6IDQ0LFxuICAgICAgdmlld2luZ0FuZ2xlOiBBTkdMRV9QUkVTRVRTLnF1YXNhcixcbiAgICAgIHRhcmdldFZpZXdpbmdBbmdsZTogQU5HTEVfUFJFU0VUUy5xdWFzYXIsXG4gICAgICB2aWV3aW5nTW9kZTogJ3F1YXNhcicsXG4gICAgICBkaXNrTWFzczogNTIsXG4gICAgICBsdW1pbm9zaXR5UGN0OiA0OCxcbiAgICAgIG1hc3NDb252ZXJzaW9uUGN0OiAyNC41LFxuICAgICAgamV0Q2hhcmdlOiAwLFxuICAgICAgamV0QWN0aXZlVGltZXI6IDAsXG4gICAgICBqZXRQb3dlcjogMC4yNSxcbiAgICAgIGpldEFsaWdubWVudDogODgsXG4gICAgICBzaGVhcldvYmJsZTogMCxcbiAgICAgIGhhemFyZDogJ25vbmUnLFxuICAgICAgcmFkaWF0aW9uUHJlc3N1cmVUaW1lcjogMCxcbiAgICAgIHNoZWFyU3RyZXNzVGltZXI6IDAsXG4gICAgICBmZWVkYmFja1Byb2dyZXNzOiAwLFxuICAgICAgZ2FsYXh5RmVlZGJhY2tDb3VudDogMCxcbiAgICAgIGpldHNMYXVuY2hlZDogMCxcbiAgICAgIHJhbmtJbmRleDogMCxcbiAgICAgIGFjdGl2ZU1pc3Npb25JbmRleDogMCxcbiAgICAgIGNvbXBsZXRlZE1pc3Npb25zOiBbXSxcbiAgICAgIGFuZ2xlc09ic2VydmVkOiBbJ3F1YXNhciddLFxuICAgICAgcmVjb3ZlcmVkRnJvbVNwaWtlOiBmYWxzZSxcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiAhc2F2ZWQ/LnR1dG9yaWFsQ29tcGxldGVkLFxuICAgICAgdHV0b3JpYWxTdGVwOiAwLFxuICAgICAgYXV0b1BvcHVwc0VuYWJsZWQ6IHNhdmVkPy5hdXRvUG9wdXBzRW5hYmxlZCA/PyB0cnVlLFxuICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHNhdmVkPy5zZWVuQ29uY2VwdHMpID8gWy4uLnNhdmVkIS5zZWVuQ29uY2VwdHNdIDogW10sXG4gICAgICBwYXVzZWQ6IGZhbHNlLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGluZmxvdzogMzgsXG4gICAgICAgIHR3aXN0OiA0NCxcbiAgICAgICAgdmlld2luZ01vZGU6ICdxdWFzYXInLFxuICAgICAgICByYW5rOiBSQU5LU1swXS5uYW1lLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZShza2lwVHV0b3JpYWwgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5kaXNrTWFzcyA9IHRoaXMuc3RhdGUuZ2FzSW5mbG93O1xuICAgIHRoaXMuc3RhdGUubHVtaW5vc2l0eVBjdCA9IE1hdGgucm91bmQodGhpcy5zdGF0ZS5nYXNJbmZsb3cgKiAxLjA4KTtcbiAgICBpZiAoc2tpcFR1dG9yaWFsKSB7XG4gICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnc3RhdGVfY2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnBhdXNlZCA9IHBhdXNlZDtcbiAgfVxuXG4gIHB1YmxpYyBzZXRHYXNJbmZsb3codmFsdWU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuZ2FzSW5mbG93ID0gY2xhbXAoTWF0aC5yb3VuZCh2YWx1ZSksIDAsIDEwMCk7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIuaW5mbG93ID0gdGhpcy5zdGF0ZS5nYXNJbmZsb3c7XG4gIH1cblxuICBwdWJsaWMgc2V0TWFnbmV0aWNUd2lzdCh2YWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5tYWduZXRpY1R3aXN0ID0gY2xhbXAoTWF0aC5yb3VuZCh2YWx1ZSksIDAsIDEwMCk7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIudHdpc3QgPSB0aGlzLnN0YXRlLm1hZ25ldGljVHdpc3Q7XG4gIH1cblxuICBwdWJsaWMgc2V0Vmlld2luZ01vZGUobW9kZTogVmlld2luZ01vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnZpZXdpbmdNb2RlID0gbW9kZTtcbiAgICB0aGlzLnN0YXRlLnRhcmdldFZpZXdpbmdBbmdsZSA9IEFOR0xFX1BSRVNFVFNbbW9kZV07XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIudmlld2luZ01vZGUgPSBtb2RlO1xuICAgIGlmICghdGhpcy5zdGF0ZS5hbmdsZXNPYnNlcnZlZC5pbmNsdWRlcyhtb2RlKSkge1xuICAgICAgdGhpcy5zdGF0ZS5hbmdsZXNPYnNlcnZlZC5wdXNoKG1vZGUpO1xuICAgICAgdGhpcy5hZGRTY29yZSg0MCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnYW5nbGVfY2hhbmdlJywgbW9kZSwgdGhpcy5zdGF0ZS50YXJnZXRWaWV3aW5nQW5nbGUpO1xuXG4gICAgaWYgKG1vZGUgPT09ICdibGF6YXInKSB7XG4gICAgICB0aGlzLmRpc2NvdmVyQ29uY2VwdCgnYmxhemFyX3ZpZXcnKTtcbiAgICB9IGVsc2UgaWYgKG1vZGUgPT09ICdzZXlmZXJ0Jykge1xuICAgICAgdGhpcy5kaXNjb3ZlckNvbmNlcHQoJ3NleWZlcnRfdmlldycpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBudWRnZVZpZXdpbmdBbmdsZShkZWx0YURlZzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dCA9IGNsYW1wKHRoaXMuc3RhdGUudGFyZ2V0Vmlld2luZ0FuZ2xlICsgZGVsdGFEZWcsIDIsIDg4KTtcbiAgICB0aGlzLnN0YXRlLnRhcmdldFZpZXdpbmdBbmdsZSA9IG5leHQ7XG4gICAgbGV0IG5leHRNb2RlOiBWaWV3aW5nTW9kZSA9ICdxdWFzYXInO1xuICAgIGlmIChuZXh0IDw9IDE2KSBuZXh0TW9kZSA9ICdibGF6YXInO1xuICAgIGVsc2UgaWYgKG5leHQgPj0gNjYpIG5leHRNb2RlID0gJ3NleWZlcnQnO1xuXG4gICAgaWYgKG5leHRNb2RlICE9PSB0aGlzLnN0YXRlLnZpZXdpbmdNb2RlKSB7XG4gICAgICB0aGlzLnN0YXRlLnZpZXdpbmdNb2RlID0gbmV4dE1vZGU7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllci52aWV3aW5nTW9kZSA9IG5leHRNb2RlO1xuICAgICAgaWYgKCF0aGlzLnN0YXRlLmFuZ2xlc09ic2VydmVkLmluY2x1ZGVzKG5leHRNb2RlKSkge1xuICAgICAgICB0aGlzLnN0YXRlLmFuZ2xlc09ic2VydmVkLnB1c2gobmV4dE1vZGUpO1xuICAgICAgICB0aGlzLmFkZFNjb3JlKDQwKTtcbiAgICAgIH1cbiAgICAgIGlmIChuZXh0TW9kZSA9PT0gJ2JsYXphcicpIHRoaXMuZGlzY292ZXJDb25jZXB0KCdibGF6YXJfdmlldycpO1xuICAgICAgaWYgKG5leHRNb2RlID09PSAnc2V5ZmVydCcpIHRoaXMuZGlzY292ZXJDb25jZXB0KCdzZXlmZXJ0X3ZpZXcnKTtcbiAgICAgIHRoaXMuZW1pdCgnYW5nbGVfY2hhbmdlJywgbmV4dE1vZGUsIG5leHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBsYXVuY2hKZXQoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKHMuc2NyZWVuICE9PSAncGxheWluZycgfHwgcy5qZXRDaGFyZ2UgPCA3NSB8fCBzLmhhemFyZCAhPT0gJ25vbmUnKSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3QgcXVhbGl0eSA9IGNsYW1wKHMuamV0QWxpZ25tZW50IC8gMTAwLCAwLjUsIDEpO1xuICAgIGNvbnN0IGVmZkJvbnVzID0gTWF0aC5yb3VuZCgocy5tYXNzQ29udmVyc2lvblBjdCAvIDQwKSAqIDYwKTtcbiAgICBjb25zdCBwb2ludHMgPSBNYXRoLnJvdW5kKCg5MCArIGVmZkJvbnVzKSAqIHF1YWxpdHkpO1xuXG4gICAgcy5qZXRDaGFyZ2UgPSAwO1xuICAgIHMuamV0QWN0aXZlVGltZXIgPSAzLjI7XG4gICAgcy5qZXRzTGF1bmNoZWQgKz0gMTtcbiAgICB0aGlzLmFkZFNjb3JlKHBvaW50cyk7XG4gICAgdGhpcy5lbWl0KCdqZXRfbGF1bmNoJywgcXVhbGl0eSk7XG5cbiAgICAvLyBBZHZhbmNlIEdhbGF4eSBGZWVkYmFja1xuICAgIHMuZmVlZGJhY2tQcm9ncmVzcyArPSBNYXRoLnJvdW5kKDM4ICsgcXVhbGl0eSAqIDE0KTtcbiAgICBpZiAocy5mZWVkYmFja1Byb2dyZXNzID49IDEwMCkge1xuICAgICAgcy5mZWVkYmFja1Byb2dyZXNzIC09IDEwMDtcbiAgICAgIHMuZ2FsYXh5RmVlZGJhY2tDb3VudCArPSAxO1xuICAgICAgdGhpcy5hZGRTY29yZSgxODApO1xuICAgICAgdGhpcy5lbWl0KCdnYWxheHlfZmVlZGJhY2snLCBzLmdhbGF4eUZlZWRiYWNrQ291bnQpO1xuICAgICAgdGhpcy5kaXNjb3ZlckNvbmNlcHQoJ2dhbGF4eV9mZWVkYmFjaycpO1xuICAgIH1cblxuICAgIHRoaXMuY2hlY2tQcm9ncmVzc2lvbigpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHJlc3RhcnRXaXphcmQoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS50dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMuZW1pdCgndHV0b3JpYWxfc3RlcCcsIDApO1xuICB9XG5cbiAgcHVibGljIHNraXBXaXphcmQoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZW1pdCgndHV0b3JpYWxfZG9uZScpO1xuICB9XG5cbiAgcHVibGljIHNldEF1dG9Qb3B1cHMoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuYXV0b1BvcHVwc0VuYWJsZWQgPSBlbmFibGVkO1xuICB9XG5cbiAgcHVibGljIGdldE9wdGltYWxUd2lzdCgpOiBudW1iZXIge1xuICAgIHJldHVybiBjbGFtcCg0NCArIHRoaXMuc3RhdGUuZ2FzSW5mbG93ICogMC4zNCwgNDgsIDgyKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0UmF3OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IGNsYW1wKGR0UmF3LCAwLCAwLjEpO1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuXG4gICAgLy8gU21vb3RoIHZpZXdpbmcgYW5nbGUgaW50ZXJwb2xhdGlvbiBldmVuIG9uIHRpdGxlIHNjcmVlblxuICAgIHMudmlld2luZ0FuZ2xlICs9IChzLnRhcmdldFZpZXdpbmdBbmdsZSAtIHMudmlld2luZ0FuZ2xlKSAqIE1hdGgubWluKDEsIGR0ICogNS41KTtcblxuICAgIGlmIChzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIHNob3djYXNlIGFuaW1hdGlvbiBvbiB0aXRsZSBzY3JlZW5cbiAgICAgIHMubHVtaW5vc2l0eVBjdCA9IDc2ICsgTWF0aC5zaW4ocGVyZm9ybWFuY2Uubm93KCkgKiAwLjAwMTIpICogNjtcbiAgICAgIHMubWFzc0NvbnZlcnNpb25QY3QgPSAzNi44O1xuICAgICAgcy5qZXRQb3dlciA9IDAuNzIgKyBNYXRoLnNpbihwZXJmb3JtYW5jZS5ub3coKSAqIDAuMDAyKSAqIDAuMDg7XG4gICAgICBzLmpldEFsaWdubWVudCA9IDk1O1xuICAgICAgcy5zaGVhcldvYmJsZSA9IDA7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHMucGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMS4gRGlzayBtYXNzICYgRWRkaW5ndG9uIGx1bWlub3NpdHkgcGh5c2ljc1xuICAgIGNvbnN0IHRhcmdldERpc2tNYXNzID0gcy5oYXphcmQgPT09ICdyYWRpYXRpb25fc3Bpa2UnID8gTWF0aC5tYXgoMTUsIHMuZ2FzSW5mbG93ICogMC4zOCkgOiBzLmdhc0luZmxvdztcbiAgICBjb25zdCBtYXNzUmF0ZSA9IHMuaGF6YXJkID09PSAncmFkaWF0aW9uX3NwaWtlJyA/IDEuOCA6IDIuNjtcbiAgICBzLmRpc2tNYXNzICs9ICh0YXJnZXREaXNrTWFzcyAtIHMuZGlza01hc3MpICogTWF0aC5taW4oMSwgZHQgKiBtYXNzUmF0ZSk7XG5cbiAgICAvLyBMdW1pbm9zaXR5IHJpc2VzIG5vbi1saW5lYXJseSBhYm92ZSA4MiUgaW5mbG93IHRvIGNyZWF0ZSBjbGVhciBFZGRpbmd0b24gb3ZlcnNob290IGFib3ZlIDg4JVxuICAgIGNvbnN0IGJhc2VMdW0gPSBzLmRpc2tNYXNzICogMS4wOCArIE1hdGgubWF4KDAsIHMuZ2FzSW5mbG93IC0gODApICogMS44NTtcbiAgICBjb25zdCB0YXJnZXRMdW0gPSBzLmhhemFyZCA9PT0gJ3JhZGlhdGlvbl9zcGlrZScgPyBNYXRoLm1heCg0NSwgYmFzZUx1bSAqIDAuNzIpIDogYmFzZUx1bTtcbiAgICBzLmx1bWlub3NpdHlQY3QgKz0gKGNsYW1wKHRhcmdldEx1bSwgMCwgMTQ1KSAtIHMubHVtaW5vc2l0eVBjdCkgKiBNYXRoLm1pbigxLCBkdCAqIDMuNCk7XG5cbiAgICAvLyBNYXNzLXRvLWVuZXJneSBjb252ZXJzaW9uIGVmZmljaWVuY3kgKHBlYWtzIGF0IDQwLjAlIGluIG9wdGltYWwgNzBcdTIwMTM5NSUgRWRkaW5ndG9uIGJhbmQpXG4gICAgaWYgKHMubHVtaW5vc2l0eVBjdCA8IDEwKSB7XG4gICAgICBzLm1hc3NDb252ZXJzaW9uUGN0ID0gcy5sdW1pbm9zaXR5UGN0ICogMC44O1xuICAgIH0gZWxzZSBpZiAocy5sdW1pbm9zaXR5UGN0IDw9IDk2KSB7XG4gICAgICBzLm1hc3NDb252ZXJzaW9uUGN0ID0gY2xhbXAoMTIgKyAocy5sdW1pbm9zaXR5UGN0IC8gOTUpICogMjgsIDAsIDQwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gT3ZlcnNob290aW5nIEVkZGluZ3RvbiB3YXN0ZXMgZW5lcmd5IGFzIGJsb3dvdXQgd2luZFxuICAgICAgcy5tYXNzQ29udmVyc2lvblBjdCA9IGNsYW1wKDQwIC0gKHMubHVtaW5vc2l0eVBjdCAtIDk2KSAqIDAuNDUsIDE4LCA0MCk7XG4gICAgfVxuXG4gICAgaWYgKHMuZ2FzSW5mbG93ID49IDYwICYmIHMubHVtaW5vc2l0eVBjdCA+PSA3Mikge1xuICAgICAgdGhpcy5kaXNjb3ZlckNvbmNlcHQoJ2VkZGluZ3Rvbl9saW1pdCcpO1xuICAgIH1cblxuICAgIC8vIDIuIE1hZ25ldGljIGNvbGxpbWF0aW9uICYgc2hlYXJcbiAgICBjb25zdCBvcHRpbWFsVHdpc3QgPSB0aGlzLmdldE9wdGltYWxUd2lzdCgpO1xuICAgIGNvbnN0IHR3aXN0RGlmZiA9IE1hdGguYWJzKHMubWFnbmV0aWNUd2lzdCAtIG9wdGltYWxUd2lzdCk7XG4gICAgY29uc3Qgb3ZlclRvcnF1ZWQgPSBzLm1hZ25ldGljVHdpc3QgPiA4NztcbiAgICBjb25zdCBtaXNhbGlnbmVkID0gcy5nYXNJbmZsb3cgPiAzNSAmJiB0d2lzdERpZmYgPiAzMDtcblxuICAgIGNvbnN0IHRhcmdldEFsaWdubWVudCA9IGNsYW1wKDEwMCAtIHR3aXN0RGlmZiAqIDEuNDUgLSAob3ZlclRvcnF1ZWQgPyAocy5tYWduZXRpY1R3aXN0IC0gODcpICogMy41IDogMCksIDE1LCAxMDApO1xuICAgIHMuamV0QWxpZ25tZW50ICs9ICh0YXJnZXRBbGlnbm1lbnQgLSBzLmpldEFsaWdubWVudCkgKiBNYXRoLm1pbigxLCBkdCAqIDQuMCk7XG5cbiAgICAvLyAzLiBIYXphcmQgZGV0ZWN0aW9uICYgcmVjb3ZlcnlcbiAgICBpZiAocy5sdW1pbm9zaXR5UGN0ID4gMTAwICYmIHMuZ2FzSW5mbG93ID4gODQpIHtcbiAgICAgIHMucmFkaWF0aW9uUHJlc3N1cmVUaW1lciArPSBkdDtcbiAgICB9IGVsc2Uge1xuICAgICAgcy5yYWRpYXRpb25QcmVzc3VyZVRpbWVyID0gTWF0aC5tYXgoMCwgcy5yYWRpYXRpb25QcmVzc3VyZVRpbWVyIC0gZHQgKiAxLjYpO1xuICAgIH1cblxuICAgIGlmIChvdmVyVG9ycXVlZCB8fCBtaXNhbGlnbmVkKSB7XG4gICAgICBzLnNoZWFyU3RyZXNzVGltZXIgKz0gZHQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHMuc2hlYXJTdHJlc3NUaW1lciA9IE1hdGgubWF4KDAsIHMuc2hlYXJTdHJlc3NUaW1lciAtIGR0ICogMS44KTtcbiAgICB9XG5cbiAgICBjb25zdCBwcmV2SGF6YXJkID0gcy5oYXphcmQ7XG5cbiAgICBpZiAocy5oYXphcmQgPT09ICdub25lJykge1xuICAgICAgaWYgKHMucmFkaWF0aW9uUHJlc3N1cmVUaW1lciA+PSAyLjIpIHtcbiAgICAgICAgcy5oYXphcmQgPSAncmFkaWF0aW9uX3NwaWtlJztcbiAgICAgICAgdGhpcy5oYWRTcGlrZUJlZm9yZSA9IHRydWU7XG4gICAgICAgIHMuamV0Q2hhcmdlID0gTWF0aC5tYXgoMCwgcy5qZXRDaGFyZ2UgLSAyOCk7XG4gICAgICAgIHRoaXMuZW1pdCgnaGF6YXJkX3N0YXJ0JywgJ3JhZGlhdGlvbl9zcGlrZScpO1xuICAgICAgICB0aGlzLmRpc2NvdmVyQ29uY2VwdCgncmFkaWF0aW9uX3NwaWtlJyk7XG4gICAgICB9IGVsc2UgaWYgKHMuc2hlYXJTdHJlc3NUaW1lciA+PSAyLjMpIHtcbiAgICAgICAgcy5oYXphcmQgPSAnbWFnbmV0aWNfc2hlYXInO1xuICAgICAgICBzLmpldENoYXJnZSA9IE1hdGgubWF4KDAsIHMuamV0Q2hhcmdlIC0gMjApO1xuICAgICAgICB0aGlzLmVtaXQoJ2hhemFyZF9zdGFydCcsICdtYWduZXRpY19zaGVhcicpO1xuICAgICAgICB0aGlzLmRpc2NvdmVyQ29uY2VwdCgnbWFnbmV0aWNfc2hlYXInKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHMuaGF6YXJkID09PSAncmFkaWF0aW9uX3NwaWtlJykge1xuICAgICAgcy5qZXRDaGFyZ2UgPSBNYXRoLm1heCgwLCBzLmpldENoYXJnZSAtIGR0ICogMTQpO1xuICAgICAgaWYgKHMuZ2FzSW5mbG93IDw9IDc2ICYmIHMucmFkaWF0aW9uUHJlc3N1cmVUaW1lciA8PSAwLjMpIHtcbiAgICAgICAgcy5oYXphcmQgPSAnbm9uZSc7XG4gICAgICAgIGlmICh0aGlzLmhhZFNwaWtlQmVmb3JlICYmICFzLnJlY292ZXJlZEZyb21TcGlrZSkge1xuICAgICAgICAgIHMucmVjb3ZlcmVkRnJvbVNwaWtlID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmFkZFNjb3JlKDYwKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmVtaXQoJ2hhemFyZF9jbGVhcicsIHByZXZIYXphcmQpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocy5oYXphcmQgPT09ICdtYWduZXRpY19zaGVhcicpIHtcbiAgICAgIHMuamV0Q2hhcmdlID0gTWF0aC5tYXgoMCwgcy5qZXRDaGFyZ2UgLSBkdCAqIDEwKTtcbiAgICAgIGlmICghb3ZlclRvcnF1ZWQgJiYgdHdpc3REaWZmIDw9IDIyICYmIHMuc2hlYXJTdHJlc3NUaW1lciA8PSAwLjMpIHtcbiAgICAgICAgcy5oYXphcmQgPSAnbm9uZSc7XG4gICAgICAgIHRoaXMuZW1pdCgnaGF6YXJkX2NsZWFyJywgcHJldkhhemFyZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdGFyZ2V0V29iYmxlID0gcy5oYXphcmQgPT09ICdtYWduZXRpY19zaGVhcicgPyAxLjAgOiBjbGFtcCgoMTAwIC0gcy5qZXRBbGlnbm1lbnQpIC8gOTUsIDAsIDAuMzUpO1xuICAgIHMuc2hlYXJXb2JibGUgKz0gKHRhcmdldFdvYmJsZSAtIHMuc2hlYXJXb2JibGUpICogTWF0aC5taW4oMSwgZHQgKiA1KTtcblxuICAgIC8vIDQuIEpldCBjaGFyZ2luZyAmIGFjdGl2ZSBqZXQgYnVyc3RcbiAgICBpZiAocy5qZXRBY3RpdmVUaW1lciA+IDApIHtcbiAgICAgIHMuamV0QWN0aXZlVGltZXIgPSBNYXRoLm1heCgwLCBzLmpldEFjdGl2ZVRpbWVyIC0gZHQpO1xuICAgIH0gZWxzZSBpZiAocy5oYXphcmQgPT09ICdub25lJyAmJiBzLmx1bWlub3NpdHlQY3QgPj0gNTIgJiYgcy5sdW1pbm9zaXR5UGN0IDw9IDEwMSAmJiBzLmpldEFsaWdubWVudCA+PSA2Mikge1xuICAgICAgY29uc3Qgc3dlZXRGYWN0b3IgPSBjbGFtcCgocy5sdW1pbm9zaXR5UGN0IC0gNDUpIC8gNDUsIDAuMzUsIDEuMTUpICogKHMuamV0QWxpZ25tZW50IC8gMTAwKTtcbiAgICAgIHMuamV0Q2hhcmdlID0gY2xhbXAocy5qZXRDaGFyZ2UgKyBkdCAqIDI0ICogc3dlZXRGYWN0b3IsIDAsIDEwMCk7XG4gICAgICAvLyBTbWFsbCBzdGVhZHkgZGlzY292ZXJ5IHRyaWNrbGUgZm9yIHN0YWJsZSBmZWVkaW5nXG4gICAgICBpZiAocy5qZXRDaGFyZ2UgPj0gMTAwKSB7XG4gICAgICAgIC8vIEF1dG8tbGF1bmNoIGlmIHBsYXllciBob2xkcyBmdWxsIGNoYXJnZSBhdCAxMDAlXG4gICAgICAgIHRoaXMubGF1bmNoSmV0KCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHMuamV0Q2hhcmdlID0gTWF0aC5tYXgoMCwgcy5qZXRDaGFyZ2UgLSBkdCAqIDYpO1xuICAgIH1cblxuICAgIC8vIFZpc3VhbCBqZXQgcG93ZXJcbiAgICBjb25zdCBiYXNlSmV0ID0gcy5oYXphcmQgPT09ICdyYWRpYXRpb25fc3Bpa2UnID8gMC4wOCA6IGNsYW1wKHMubHVtaW5vc2l0eVBjdCAvIDExMCwgMC4wNiwgMC41MikgKiAocy5qZXRBbGlnbm1lbnQgLyAxMDApO1xuICAgIGNvbnN0IGJ1cnN0Qm9vc3QgPSBzLmpldEFjdGl2ZVRpbWVyID4gMCA/IDAuNjUgKiBNYXRoLm1pbigxLCBzLmpldEFjdGl2ZVRpbWVyIC8gMC42KSA6IChzLmpldENoYXJnZSAvIDEwMCkgKiAwLjI4O1xuICAgIGNvbnN0IHRhcmdldEpldFBvd2VyID0gY2xhbXAoYmFzZUpldCArIGJ1cnN0Qm9vc3QsIDAuMDUsIDEuMik7XG4gICAgcy5qZXRQb3dlciArPSAodGFyZ2V0SmV0UG93ZXIgLSBzLmpldFBvd2VyKSAqIE1hdGgubWluKDEsIGR0ICogNik7XG5cbiAgICB0aGlzLmNoZWNrUHJvZ3Jlc3Npb24oKTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkU2NvcmUocG9pbnRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNjb3JlICs9IHBvaW50cztcbiAgICBpZiAodGhpcy5zdGF0ZS5zY29yZSA+IHRoaXMuc3RhdGUuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZSA9IHRoaXMuc3RhdGUuc2NvcmU7XG4gICAgfVxuICAgIC8vIFVwZGF0ZSByYW5rXG4gICAgbGV0IG5leHRSYW5rID0gMDtcbiAgICBmb3IgKGxldCBpID0gUkFOS1MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjb3JlID49IFJBTktTW2ldLm1pblNjb3JlKSB7XG4gICAgICAgIG5leHRSYW5rID0gaTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuc3RhdGUucmFua0luZGV4ID0gbmV4dFJhbms7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIucmFuayA9IFJBTktTW25leHRSYW5rXS5uYW1lO1xuICB9XG5cbiAgcHJpdmF0ZSBkaXNjb3ZlckNvbmNlcHQoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhpZCkpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLnNlZW5Db25jZXB0cy5wdXNoKGlkKTtcbiAgICBpZiAodGhpcy5zdGF0ZS5hdXRvUG9wdXBzRW5hYmxlZCAmJiB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmVtaXQoJ2NvbmNlcHRfZGlzY292ZXJlZCcsIGlkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrUHJvZ3Jlc3Npb24oKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG5cbiAgICAvLyBUdXRvcmlhbCB3aXphcmQgYXV0by1hZHZhbmNlbWVudFxuICAgIGlmIChzLnR1dG9yaWFsQWN0aXZlICYmIHMudHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBzdGVwRGVmID0gVFVUT1JJQUxfU1RFUFNbcy50dXRvcmlhbFN0ZXBdO1xuICAgICAgaWYgKHN0ZXBEZWYuY2hlY2socykpIHtcbiAgICAgICAgcy50dXRvcmlhbFN0ZXAgKz0gMTtcbiAgICAgICAgdGhpcy5hZGRTY29yZSgzNSk7XG4gICAgICAgIGlmIChzLnR1dG9yaWFsU3RlcCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgICAgICBzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5lbWl0KCd0dXRvcmlhbF9kb25lJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5lbWl0KCd0dXRvcmlhbF9zdGVwJywgcy50dXRvcmlhbFN0ZXApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIGxhYiBtaXNzaW9uIGNoZWNrXG4gICAgaWYgKHMuYWN0aXZlTWlzc2lvbkluZGV4IDwgTUlTU0lPTlMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBtaXNzaW9uID0gTUlTU0lPTlNbcy5hY3RpdmVNaXNzaW9uSW5kZXhdO1xuICAgICAgaWYgKCFzLmNvbXBsZXRlZE1pc3Npb25zLmluY2x1ZGVzKG1pc3Npb24uaWQpICYmIG1pc3Npb24uY2hlY2socykpIHtcbiAgICAgICAgcy5jb21wbGV0ZWRNaXNzaW9ucy5wdXNoKG1pc3Npb24uaWQpO1xuICAgICAgICB0aGlzLmFkZFNjb3JlKG1pc3Npb24ucmV3YXJkKTtcbiAgICAgICAgcy5hY3RpdmVNaXNzaW9uSW5kZXggKz0gMTtcbiAgICAgICAgdGhpcy5lbWl0KCdtaXNzaW9uX2NvbXBsZXRlJywgbWlzc2lvbi50aXRsZSwgbWlzc2lvbi5yZXdhcmQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBidWlsZFNhdmVEYXRhKG11dGVkOiBib29sZWFuKTogU2F2ZURhdGEge1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLnN0YXRlLmhpZ2hTY29yZSxcbiAgICAgIHNlZW5Db25jZXB0czogWy4uLnRoaXMuc3RhdGUuc2VlbkNvbmNlcHRzXSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiAhdGhpcy5zdGF0ZS50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgsXG4gICAgICBhdXRvUG9wdXBzRW5hYmxlZDogdGhpcy5zdGF0ZS5hdXRvUG9wdXBzRW5hYmxlZCxcbiAgICAgIG11dGVkLFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxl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VTtBQUM5QixZQUFJLGVBQWUsUUFBUTtBQUFBLE1BQzdCLFdBQVcsRUFBRSxTQUFTLFVBQVU7QUFDOUIsWUFBSSxlQUFlLFFBQVE7QUFBQSxNQUM3QixXQUFXLEVBQUUsU0FBUyxVQUFVO0FBQzlCLFlBQUksZUFBZSxTQUFTO0FBQUEsTUFDOUI7QUFBQSxJQUNGLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sSUFBSTtBQUFBLE1BQ2I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQ0EsWUFBSSxLQUFLLElBQUksS0FBSztBQUFBLE1BQ3BCO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxVQUFVLElBQUk7QUFBQSxNQUNwQjtBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksVUFBVSxLQUFLO0FBQUEsTUFDckI7QUFBQSxNQUNBLFVBQVUsZUFBZSxPQUFPO0FBQzlCLFlBQUksVUFBVSxZQUFZO0FBQzFCLFlBQUksZ0JBQWdCO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFlBQVksUUFBaUIsT0FBZ0I7QUFDM0MsWUFBSSxPQUFPLFdBQVcsU0FBVSxLQUFJLGFBQWEsTUFBTTtBQUN2RCxZQUFJLE9BQU8sVUFBVSxTQUFVLEtBQUksaUJBQWlCLEtBQUs7QUFDekQsWUFBSSxLQUFLLElBQUksS0FBSztBQUFBLE1BQ3BCO0FBQUEsTUFDQSxlQUFlLE1BQW1CO0FBQ2hDLFlBQUksZUFBZSxJQUFJO0FBQ3ZCLFlBQUksS0FBSyxJQUFJLEtBQUs7QUFBQSxNQUNwQjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGNBQU0sS0FBSyxJQUFJLFVBQVU7QUFDekIsWUFBSSxLQUFLLElBQUksS0FBSztBQUNsQixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsZ0JBQWdCO0FBQ2QsWUFBSSxjQUFjO0FBQUEsTUFDcEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiXQp9Cg==
