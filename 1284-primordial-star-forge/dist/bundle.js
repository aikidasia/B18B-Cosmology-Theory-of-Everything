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

  // ../tmp/pf-build-phaser-shim-HuJsy5/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-HuJsy5/phaser-global-shim.cjs"(exports, module) {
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
  var CosmosAudio = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    lastTickMs = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "primordial_star_forge_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({
          cosmos_bgm: "assets/audio/cosmos_ambient.mp3"
        });
        this.bgmLoaded = res.loaded.includes("cosmos_bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("cosmos_bgm", { loop: true, volume: 0.34, fadeMs: 1200 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    setVolume(bgm, sfx) {
      this.audio.setBgmVolume(bgm);
      this.audio.setSfxVolume(sfx);
    }
    getCtxAndBus() {
      if (this.audio.isMuted()) return null;
      this.audio.unlock();
      const ctx = this.audio.context;
      const bus = this.audio.sfxGain;
      if (!ctx || !bus) return null;
      return { ctx, bus };
    }
    playUiClick() {
      const out = this.getCtxAndBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.07);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.08);
    }
    playSliderTick(pitchNorm) {
      const nowMs = performance.now();
      if (nowMs - this.lastTickMs < 48) return;
      this.lastTickMs = nowMs;
      const out = this.getCtxAndBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const freq = 320 + Math.max(0, Math.min(1, pitchNorm)) * 520;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.045);
    }
    playIgnite(starMassSolar) {
      const out = this.getCtxAndBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const baseFreq = starMassSolar > 40 ? 110 : 196;
      const freqs = [baseFreq, baseFreq * 1.5, baseFreq * 2, baseFreq * 3];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? "sawtooth" : "sine";
        osc.frequency.setValueAtTime(f * 0.65, now);
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.35);
        osc.frequency.exponentialRampToValueAtTime(f * 1.04, now + 1.1);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(450, now);
        filter.frequency.exponentialRampToValueAtTime(2800, now + 0.45);
        filter.frequency.exponentialRampToValueAtTime(900, now + 1.25);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.09, now + 0.25);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 1.3);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 1.35);
      });
    }
    playStabilize() {
      const out = this.getCtxAndBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      [440, 660, 880].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f * 0.9, now + i * 0.04);
        osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + i * 0.04 + 0.24);
        gain.gain.setValueAtTime(0.11, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + i * 0.04 + 0.32);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.34);
      });
    }
    playShockwaveWarning() {
      const out = this.getCtxAndBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.22;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(900, t);
        filter.Q.setValueAtTime(4, t);
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(240, t + 0.18);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.19);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(bus);
        osc.start(t);
        osc.stop(t + 0.2);
      }
    }
    playSupernova() {
      const out = this.getCtxAndBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 1.2);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.36));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 1.15);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.32, now);
      nGain.gain.exponentialRampToValueAtTime(1e-3, now + 1.2);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(bus);
      noise.start(now);
      const sub = ctx.createOscillator();
      const sGain = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(125, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.85);
      sGain.gain.setValueAtTime(0.28, now);
      sGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.9);
      sub.connect(sGain);
      sGain.connect(bus);
      sub.start(now);
      sub.stop(now + 0.95);
    }
    playScanChime(isHabitable) {
      const out = this.getCtxAndBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const notes = isHabitable ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.42);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
    playEpochUnlock() {
      const out = this.getCtxAndBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const chord = [392, 493.88, 587.33, 783.99, 987.77];
      chord.forEach((f, idx) => {
        const t = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.65);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t);
        osc.stop(t + 0.68);
      });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/scenes/CosmosScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/astrophysics.ts
  var MIN_Z = 0;
  var MAX_Z = 0.02;
  var MIN_H = 0.6;
  var MAX_H = 0.85;
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }
  function computeStarMetrics(metallicityInput, hydrogenInput) {
    const Z = clamp(metallicityInput, MIN_Z, MAX_Z);
    const H = clamp(hydrogenInput, MIN_H, MAX_H);
    const He = Math.max(0.01, 1 - H - Z);
    const idealH = 0.75 - Z / MAX_Z * 0.04;
    const ratioOptimalDelta = Math.abs(H - idealH);
    const zNorm = Z / MAX_Z;
    const coolingBase = 6 + 91 * (1 - Math.exp(-5.4 * Math.pow(zNorm, 0.72)));
    const ratioPenalty = ratioOptimalDelta * 45;
    const coolingEfficiency = clamp(coolingBase - ratioPenalty * 0.4, 4, 98);
    const cloudTempK = Math.round(
      clamp(14 + 296 * Math.exp(-4.6 * Math.pow(zNorm, 0.68)) + ratioOptimalDelta * 90, 11, 360)
    );
    const massDecay = Math.pow(200, 1 - Math.pow(zNorm, 0.56));
    const hFactor = 1 + (H - idealH) * 0.85;
    const rawMass = 0.85 + (massDecay - 1) * clamp(hFactor, 0.82, 1.25);
    const starMassSolar = Math.round(clamp(rawMass, 0.75, 225) * 10) / 10;
    const massLog = Math.log10(Math.max(0.75, starMassSolar));
    const surfaceTempK = Math.round(clamp(5780 * Math.pow(starMassSolar, 0.39), 4600, 48500));
    const lifespanMyr = starMassSolar >= 40 ? Math.round((2.1 + 120 / starMassSolar) * 10) / 10 : Math.round(clamp(1e4 / Math.pow(starMassSolar, 2.35), 3, 14e3) * 10) / 10;
    let spectralClass = "Pop III Blue Titan (O-Hypergiant)";
    let populationLabel = "Population III";
    let coreColorHex = 15267583;
    let glowColorHex = 3718648;
    let coreColorCss = "#7dd3fc";
    if (Z < 5e-4 && starMassSolar >= 80) {
      spectralClass = "Pop III Blue Titan (O-Hypergiant)";
      populationLabel = "Population III";
      coreColorHex = 15792639;
      glowColorHex = 2282478;
      coreColorCss = "#7dd3fc";
    } else if (starMassSolar >= 25) {
      spectralClass = "Pop II Blue Supergiant (O/B-Type)";
      populationLabel = "Population II";
      coreColorHex = 14742270;
      glowColorHex = 3900150;
      coreColorCss = "#60a5fa";
    } else if (starMassSolar >= 6) {
      spectralClass = "Blue-White Main Sequence (B/A-Type)";
      populationLabel = "Population II";
      coreColorHex = 15857151;
      glowColorHex = 8490232;
      coreColorCss = "#a5b4fc";
    } else if (starMassSolar >= 2) {
      spectralClass = "Warm White Star (F-Type)";
      populationLabel = "Population I/II";
      coreColorHex = 16776171;
      glowColorHex = 16638023;
      coreColorCss = "#fef08a";
    } else if (starMassSolar >= 0.85) {
      spectralClass = "Sun-Like Yellow Dwarf (G-Type)";
      populationLabel = "Population I";
      coreColorHex = 16775126;
      glowColorHex = 16498468;
      coreColorCss = "#fcd34d";
    } else {
      spectralClass = "Orange Dwarf (K-Type)";
      populationLabel = "Population I";
      coreColorHex = 16772565;
      glowColorHex = 16347926;
      coreColorCss = "#fb923c";
    }
    const seedingYieldZ = starMassSolar >= 80 ? 45e-4 : starMassSolar >= 20 ? 55e-4 : starMassSolar >= 5 ? 5e-3 : 3e-3;
    const metalFactor = clamp((Z - 3e-3) / 0.013, 0, 1);
    const lifeFactor = clamp(Math.log10(Math.max(1, lifespanMyr)) / 3.8, 0, 1);
    const massFactor = starMassSolar <= 1.8 ? 1 : clamp(2.5 / starMassSolar, 0.05, 0.9);
    const rockyPlanetPotential = Math.round(clamp(metalFactor * lifeFactor * massFactor * 100, 0, 99));
    void massLog;
    return {
      metallicity: Z,
      hydrogenRatio: H,
      heliumRatio: He,
      coolingEfficiency: Math.round(coolingEfficiency),
      cloudTempK,
      starMassSolar,
      surfaceTempK,
      lifespanMyr,
      spectralClass,
      populationLabel,
      coreColorHex,
      glowColorHex,
      coreColorCss,
      seedingYieldZ,
      rockyPlanetPotential,
      ratioOptimalDelta
    };
  }
  function formatLifespan(myr) {
    if (myr >= 1e3) {
      return `${(myr / 1e3).toFixed(1)} Gyr`;
    }
    return `${myr.toFixed(1)} Myr`;
  }
  function formatZ(z) {
    return z.toFixed(4);
  }
  function runHabitableZoneScan(metrics) {
    const lum = metrics.starMassSolar > 20 ? Math.pow(20, 3) * Math.pow(metrics.starMassSolar / 20, 1.4) : Math.pow(Math.max(0.7, metrics.starMassSolar), 3.2);
    const centerAu = Math.sqrt(lum);
    const innerAu = Math.round(centerAu * 0.85 * 100) / 100;
    const outerAu = Math.round(centerAu * 1.38 * 100) / 100;
    const lifeStability = clamp((Math.log10(Math.max(1, metrics.lifespanMyr)) - 0.5) / 3.3, 0.04, 1);
    const ratioStability = clamp(1 - metrics.ratioOptimalDelta * 2.5, 0.55, 1);
    const tempStabilityPct = Math.round(clamp(lifeStability * ratioStability * 100, 5, 98));
    const rockyPlanetChancePct = metrics.rockyPlanetPotential;
    const isHabitable = metrics.starMassSolar <= 1.8 && metrics.metallicity >= 0.012 && tempStabilityPct >= 75 && rockyPlanetChancePct >= 65;
    let verdict = "";
    if (metrics.metallicity < 2e-3) {
      verdict = "No rocky planets possible yet: zero carbon, silicon, or iron dust exists, and this Blue Titan will explode in a few million years!";
    } else if (metrics.starMassSolar > 4) {
      verdict = "Too fierce and short-lived: radiation blasts the Habitable Zone far outward, and the star burns out before rocky worlds can cool.";
    } else if (!isHabitable) {
      verdict = "Promising disk! Raise Metallicity closer to Solar levels (Z >= 0.014) and balance H/He to forge a cozy, long-lived Sun-like star.";
    } else {
      verdict = "HABITABLE WORLD CONFIRMED! Stable liquid-water temperatures (12\xB0C\u201324\xB0C) and rocky iron-silicate planets can thrive for billions of years!";
    }
    const planets = [];
    if (metrics.metallicity >= 1e-3) {
      planets.push({
        name: "Planet b",
        orbitAu: Math.round(innerAu * 0.52 * 100) / 100,
        tempC: Math.round(280 + metrics.starMassSolar * 18),
        type: "Scorched Rock",
        inHabitableZone: false,
        orbitRadiusNorm: 0.34,
        angle: 0.7,
        speed: 1.35
      });
      planets.push({
        name: isHabitable ? "Terra Nova" : "Planet c",
        orbitAu: Math.round(centerAu * 1.04 * 100) / 100,
        tempC: isHabitable ? 16 : Math.round(45 + (metrics.starMassSolar - 1) * 14),
        type: isHabitable ? "Temperate Rocky" : metrics.metallicity >= 6e-3 ? "Scorched Rock" : "Gas Giant",
        inHabitableZone: isHabitable || metrics.starMassSolar <= 3.5,
        orbitRadiusNorm: 0.62,
        angle: 2.8,
        speed: 0.78
      });
      planets.push({
        name: "Planet d",
        orbitAu: Math.round(outerAu * 1.65 * 100) / 100,
        tempC: -135,
        type: metrics.metallicity >= 5e-3 ? "Frozen World" : "Gas Giant",
        inHabitableZone: false,
        orbitRadiusNorm: 0.88,
        angle: 4.9,
        speed: 0.42
      });
    }
    return {
      innerAu,
      outerAu,
      tempStabilityPct,
      rockyPlanetChancePct,
      verdict,
      isHabitable,
      planets
    };
  }

  // src/education.ts
  var EPOCHS = [
    {
      id: 0,
      code: "EPOCH I",
      name: "Cosmic Dawn",
      ageLabel: "13.6 Billion Years Ago",
      maxMetallicityZ: 0,
      targetMinZ: 0,
      targetMaxMassSolar: 250,
      requireScan: false,
      requireHabitable: false,
      objectiveSummary: "Ignite a pristine Z = 0 Population III Blue Titan (~200 M\u2609), then Seed the nebula via Supernova to forge the first heavy elements.",
      wizardId: "epoch_1"
    },
    {
      id: 1,
      code: "EPOCH II",
      name: "First Carbon & Oxygen",
      ageLabel: "13.4 Billion Years Ago",
      maxMetallicityZ: 45e-4,
      targetMinZ: 2e-3,
      targetMaxMassSolar: 65,
      requireScan: false,
      requireHabitable: false,
      objectiveSummary: "Raise Metallicity (Z >= 0.0020) to cool the cloud below 90 K, forge a smaller Population II star, and Seed more heavy elements.",
      wizardId: "epoch_2"
    },
    {
      id: 2,
      code: "EPOCH III",
      name: "Dust-Cooled Nurseries",
      ageLabel: "11.0 Billion Years Ago",
      maxMetallicityZ: 0.011,
      targetMinZ: 7e-3,
      targetMaxMassSolar: 12,
      requireScan: true,
      requireHabitable: false,
      objectiveSummary: "Raise Metallicity (Z >= 0.0070) to drop star mass below 12 M\u2609, run a Habitable Zone Scan, then Seed the cosmos to reach Solar Metallicity.",
      wizardId: "epoch_3"
    },
    {
      id: 3,
      code: "EPOCH IV",
      name: "Solar Birth & Living Worlds",
      ageLabel: "4.6 Billion Years Ago",
      maxMetallicityZ: 0.02,
      targetMinZ: 0.014,
      targetMaxMassSolar: 1.5,
      requireScan: true,
      requireHabitable: true,
      objectiveSummary: "Set Solar Metallicity (Z >= 0.0140) and balanced H/He (~71% H) to forge a long-lived Sun-like star (~1.0 M\u2609) and confirm a Habitable Zone!",
      wizardId: "epoch_4"
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: "observe_z0",
      stepNumber: 1,
      title: "Step 1 of 4: Pristine Metal-Free Gas",
      instruction: "Right now Metallicity is Z = 0.0000\u2014only Hydrogen and Helium exist! Notice the hot Cloud Temp (~310 K) and giant Predicted Mass (~200 M\u2609). Adjust the H/He Ratio slider to tune the primordial mix.",
      highlightSelector: "#hydrogen-slider"
    },
    {
      id: "ignite_pop3",
      stepNumber: 2,
      title: "Step 2 of 4: Ignite a Blue Titan",
      instruction: "Your gas cloud is primed! Press IGNITE STAR to collapse this hot primordial nebula into one of the universe\u2019s very first 200-solar-mass Population III Blue Titans.",
      highlightSelector: "#btn-ignite"
    },
    {
      id: "seed_supernova",
      stepNumber: 3,
      title: "Step 3 of 4: Seed the Cosmos",
      instruction: "Blinding blue titans live fast and die young (~2 Myr)! Press SEED NEBULA (or wait for its lifecycle bar) to trigger a Supernova and scatter the universe\u2019s very first Carbon and Oxygen dust.",
      highlightSelector: "#btn-seed"
    },
    {
      id: "advance_epoch",
      stepNumber: 4,
      title: "Step 4 of 4: Watch Star Mass Drop!",
      instruction: "Awesome! You unlocked Carbon & Oxygen dust! Drag the Metallicity (Z) slider right to see Cooling Efficiency soar and Star Mass plunge toward cozy Sun-like stars.",
      highlightSelector: "#metallicity-slider"
    }
  ];
  var WIZARDS = {
    epoch_1: {
      id: "epoch_1",
      badge: "EPOCH I \xB7 13.6 BILLION YEARS AGO",
      title: "Welcome to Cosmic Dawn!",
      lead: "Just after the Big Bang, the universe had ZERO carbon, oxygen, or iron\u2014only pure Hydrogen and Helium gas.",
      bullets: [
        "Without heavy-element dust to radiate heat away, gas clouds stayed hot (~300 K) and could only collapse into gigantic ~200-solar-mass Population III Blue Titans.",
        "These monster stars shine millions of times brighter than our Sun\u2014but burn out in just 2\u20133 million years!",
        "Your mission: forge the first Blue Titan, detonate it as a Supernova, and seed the universe with heavy elements."
      ],
      realWorldNote: "Astrophysics Connection: Telescopes like JWST search the farthest galaxies for the ultraviolet glow of these metal-free Population III stars.",
      ctaLabel: "Start Lab Mission"
    },
    shockwave: {
      id: "shockwave",
      badge: "COSMIC HAZARD ALERT",
      title: "Shockwave Disruption Incoming!",
      lead: "Electric-blue ripple distortions announce a supersonic cosmic shockwave from nearby exploding stars.",
      bullets: [
        "If a shockwave slams into an unignited gas cloud, it scatters your primordial gas and drops Cloud Stability.",
        "Click STABILIZE (or tap the nebula / press Space) to emit a gravitational containment pulse and calm the cloud.",
        "You can also time your IGNITE STAR right before impact to lock the gas into a newborn star!"
      ],
      realWorldNote: "Real Space Physics: Supernova shockwaves can either blow apart fragile gas clouds or compress them into new bursts of star formation.",
      ctaLabel: "Stabilize Cloud"
    },
    epoch_2: {
      id: "epoch_2",
      badge: "EPOCH II \xB7 FIRST HEAVY ELEMENTS",
      title: "Carbon & Oxygen Cooling Unlocked!",
      lead: "Your Population III Supernova forged the universe\u2019s very first Carbon, Oxygen, and Silicon atoms!",
      bullets: [
        'Astronomers call any element heavier than Hydrogen and Helium a "metal" (measured by Metallicity Z).',
        "Even a tiny pinch of Z = 0.0020 acts like millions of microscopic space radiators, cooling the gas cloud rapidly.",
        "Cooler gas fragments into smaller clumps\u2014watch Predicted Star Mass drop dramatically as you slide Metallicity upward!"
      ],
      realWorldNote: "Real-World Lab Skill: Scientists measure a star\u2019s Metallicity using spectroscopy\u2014splitting starlight into a rainbow to read chemical fingerprints.",
      ctaLabel: "Explore Cooling"
    },
    epoch_3: {
      id: "epoch_3",
      badge: "EPOCH III \xB7 NEW TOOL UNLOCKED",
      title: "Habitable Zone Scanner Online!",
      lead: "With richer cosmic dust (up to Z = 0.0110), stars shrink down to manageable sizes and rocky dust disks begin to form.",
      bullets: [
        "You have unlocked the SCAN HABITABLE ZONE tool\u2014modeled on real exoplanet observatory workflows!",
        "After igniting a star, press SCAN HABITABLE ZONE to measure orbital temperature stability and rocky planet potential.",
        "Watch how massive stars push their Habitable Zone far outward and die too soon, while smaller stars create gentle, stable orbits."
      ],
      realWorldNote: 'Real-World Workflow: Exoplanet astronomers calculate the "Goldilocks Zone" where liquid water can exist on a rocky planet\u2019s surface.',
      ctaLabel: "Activate Scanner"
    },
    epoch_4: {
      id: "epoch_4",
      badge: "EPOCH IV \xB7 SOLAR METALLICITY (Z = 0.02)",
      title: "Forge a Sun-Like Star!",
      lead: "Billions of years of supernovae have enriched the galaxy to Solar Metallicity (Z = 0.014 \u2013 0.020).",
      bullets: [
        "Slide Metallicity up near Z = 0.018\u20130.020 and tune Hydrogen near ~71\u201375% to cool the nebula down to ~15 K.",
        "Ignite a cozy ~1.0-solar-mass G-type star that burns calmly for 10 Billion Years!",
        "Run a Habitable Zone Scan to confirm stable temperatures and rocky planet potential for living worlds."
      ],
      realWorldNote: "Our Own Story: Every carbon atom in your body and iron atom in your blood was forged inside ancient stars just like the ones you seeded!",
      ctaLabel: "Forge Our Sun"
    },
    mission_complete: {
      id: "mission_complete",
      badge: "COSMIC DAWN COMPLETE!",
      title: "A Living Star System Is Born!",
      lead: "You guided the universe from blinding 200-solar-mass metal-free Blue Titans all the way to a cozy, long-lived Sun-like star with a stable Habitable Zone!",
      bullets: [
        "You witnessed how heavy-element cooling (Z = 0 -> Z = 0.02) transforms giant short-lived stars into planet-hosting suns.",
        "Free Lab Sandbox Mode is now unlocked: slide Metallicity and H/He freely anywhere from Z = 0.0000 to Z = 0.0200 and scan any star type!"
      ],
      realWorldNote: "Keep Exploring: Compare a Z = 0 Blue Titan scan against a Z = 0.02 Sun-like star scan to see the difference in lifespan and planetary stability.",
      ctaLabel: "Enter Free Sandbox"
    }
  };
  var GLOSSARY = [
    {
      id: "metallicity",
      term: "Metallicity (Z)",
      shortTag: "Heavy-Element Fraction",
      definition: "The fraction of a gas cloud or star made of elements heavier than Hydrogen and Helium\u2014such as Carbon, Oxygen, Silicon, and Iron.",
      analogy: "Think of metals like tiny cooling fins in space: even a pinch (Z = 0.02, or 2%) lets a hot gas cloud shed heat and form cozy Sun-sized stars!"
    },
    {
      id: "population_iii",
      term: "Population III Stars",
      shortTag: "First-Generation Titans",
      definition: "The very first stars born ~13.6 billion years ago from pure Hydrogen and Helium (Z = 0). They were 100\u2013300 times heavier than our Sun and blazed electric white-blue.",
      analogy: "Like giant cosmic bonfires that burn super bright and hot, they ran out of fuel in just a few million years and exploded to seed the universe."
    },
    {
      id: "cooling_efficiency",
      term: "Cooling Efficiency",
      shortTag: "Heat Radiation Rate",
      definition: "How quickly a collapsing gas cloud can radiate away heat into space. Cooler clouds have less outward gas pressure, so gravity can break them into smaller stars.",
      analogy: "A hot balloon pushes outward and resists squeezing; cool the air inside and it shrinks easily into small, dense pockets."
    },
    {
      id: "hydrogen_helium",
      term: "Hydrogen / Helium Ratio",
      shortTag: "Primordial Fuel Mix",
      definition: "The Big Bang created roughly 75% Hydrogen and 25% Helium by mass. Stars fuse Hydrogen into Helium in their cores to shine.",
      analogy: "Hydrogen is a star\u2019s main fuel tank\u2014keeping the H/He balance near cosmic ratios keeps the nebula calm and stable during collapse."
    },
    {
      id: "supernova",
      term: "Supernova",
      shortTag: "Element-Seeding Explosion",
      definition: "The titanic explosion at the end of a massive star\u2019s life. Its extreme heat fuses and blasts Carbon, Oxygen, and Iron across the galaxy.",
      analogy: "A cosmic dandelion puff that scatters the chemical seeds needed to build future planets, oceans, and people."
    },
    {
      id: "shockwave",
      term: "Cosmic Shockwave",
      shortTag: "Supersonic Pressure Ripple",
      definition: "A fast-moving ripple of energy and gas sweeping through space from nearby supernovae or galaxy collisions.",
      analogy: "Like a speedboat wake hitting a floating raft\u2014without stabilization, it can scatter loose nebula gas before a star ignites."
    },
    {
      id: "habitable_zone",
      term: "Habitable Zone",
      shortTag: "Goldilocks Orbit",
      definition: "The orbital distance around a star where temperatures are neither boiling hot nor frozen solid, allowing liquid water on a rocky planet.",
      analogy: "Just like sitting at the right distance from a campfire\u2014too close and you scorch, too far and you freeze!"
    },
    {
      id: "solar_mass",
      term: "Solar Mass (M\u2609)",
      shortTag: "Cosmic Weight Unit",
      definition: "A standard astronomy unit equal to the mass of our own Sun (1.0 M\u2609). A 200 M\u2609 Blue Titan weighs as much as 200 Suns combined!",
      analogy: "Instead of writing 30 zeros in kilograms, astronomers measure other stars by comparing them directly to our Sun."
    },
    {
      id: "nuclear_fusion",
      term: "Nuclear Fusion",
      shortTag: "Star-Powering Engine",
      definition: "When gravity squeezes a star\u2019s core so tightly that Hydrogen atoms merge into Helium, releasing tremendous light and heat.",
      analogy: "The engine that turns a dark, cold cloud of gas into a shining star."
    }
  ];
  function getGlossaryEntry(id) {
    return GLOSSARY.find((g) => g.id === id);
  }

  // src/scenes/CosmosScene.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestEpoch: 0,
    unlockedMaxZ: 0,
    starsForged: 0,
    habitableWorldsFound: 0,
    bestScore: 0,
    seenWizards: [],
    tutorialCompleted: false
  };
  var CosmosScene = class extends import_phaser.default.Scene {
    eventsBus = new eventemitter3_default();
    audio;
    // Layout state
    centerX = 640;
    centerY = 360;
    simRadius = 210;
    // Simulation state
    screen = "title";
    phase = "nebula";
    epochIndex = 0;
    sandboxMode = false;
    score = 0;
    starsForged = 0;
    habitableWorldsFound = 0;
    shockwavesCountered = 0;
    metallicity = 0;
    unlockedMaxZ = 0;
    hydrogenRatio = 0.75;
    cloudStability = 100;
    starAgeFraction = 0;
    collapseProgress = 0;
    supernovaTimer = 0;
    simTime = 0;
    paused = false;
    metrics = computeStarMetrics(0, 0.75);
    scanResult = null;
    scanning = false;
    scanProgress = 0;
    shockwave = {
      active: false,
      progress: 0,
      intensity: 0.75,
      angle: 0.4,
      cooldown: 16,
      warningAnnounced: false
    };
    // Educational state
    tutorialStepIndex = -1;
    activeWizardId = null;
    seenWizards = /* @__PURE__ */ new Set();
    tutorialCompleted = false;
    hasAdjustedRatioInTutorial = false;
    // Visual objects
    bgImage;
    nebulaGlow;
    starCoreGlow;
    starHaloGlow;
    gfx;
    overlayGfx;
    gasParticles = [];
    bgStars = [];
    pulseRings = [];
    supernovaSparks = [];
    resizeHandler;
    lastEmitTime = 0;
    currentSave = structuredClone(DEFAULT_SAVE);
    onPersistCallback;
    constructor() {
      super({ key: "CosmosScene" });
    }
    bindServices(audio, initialSave, onPersist) {
      this.audio = audio;
      this.currentSave = { ...structuredClone(DEFAULT_SAVE), ...initialSave };
      this.onPersistCallback = onPersist;
      this.seenWizards = new Set(this.currentSave.seenWizards || []);
      this.tutorialCompleted = Boolean(this.currentSave.tutorialCompleted);
    }
    preload() {
      this.load.image("bg_cosmos", "assets/bg_primordial_cosmos.png");
    }
    create() {
      this.paused = false;
      this.simTime = 0;
      this.pulseRings = [];
      this.supernovaSparks = [];
      if (!this.textures.exists("glow_radial")) {
        const tex = this.textures.createCanvas("glow_radial", 256, 256);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
          grad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
          grad.addColorStop(0.22, "rgba(224, 246, 255, 0.85)");
          grad.addColorStop(0.55, "rgba(56, 189, 248, 0.28)");
          grad.addColorStop(1, "rgba(14, 165, 233, 0.0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 256, 256);
          tex.refresh();
        }
      }
      if (this.textures.exists("bg_cosmos")) {
        this.bgImage = this.add.image(0, 0, "bg_cosmos").setOrigin(0.5, 0.5).setAlpha(0.72);
      }
      this.gfx = this.add.graphics();
      this.nebulaGlow = this.add.image(this.centerX, this.centerY, "glow_radial").setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.32);
      this.starHaloGlow = this.add.image(this.centerX, this.centerY, "glow_radial").setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0);
      this.starCoreGlow = this.add.image(this.centerX, this.centerY, "glow_radial").setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0);
      this.overlayGfx = this.add.graphics();
      this.initStarfield();
      this.initGasParticles();
      this.updateLayout(this.scale.width, this.scale.height);
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.activeWizardId) return;
        this.audio?.unlockAndStartBgm();
        const dx = pointer.x - this.centerX;
        const dy = pointer.y - this.centerY;
        const dist = Math.hypot(dx, dy);
        if (dist <= this.simRadius * 1.45) {
          if (this.shockwave.active || this.cloudStability < 98) {
            this.stabilizeCloud();
          } else {
            this.spawnPulseRing(3718648, this.simRadius * 0.75, 2);
            this.audio?.playUiClick();
          }
        }
      });
      this.input.keyboard?.on("keydown-SPACE", () => {
        if (this.screen !== "playing" || this.activeWizardId) return;
        if (this.shockwave.active || this.cloudStability < 90) {
          this.stabilizeCloud();
        } else if (this.phase === "nebula") {
          this.igniteStar();
        } else if (this.phase === "star") {
          this.triggerSeedNebula();
        }
      });
      this.input.keyboard?.on("keydown-ENTER", () => {
        if (this.screen !== "playing" || this.activeWizardId) return;
        if (this.phase === "nebula") {
          this.igniteStar();
        } else if (this.phase === "star") {
          this.triggerSeedNebula();
        }
      });
      this.input.keyboard?.on("keydown-RIGHT", () => {
        if (this.screen !== "playing" || this.activeWizardId || this.phase !== "nebula") return;
        if (this.unlockedMaxZ > 0) {
          this.setMetallicity(this.metallicity + 1e-3);
        } else {
          this.setHydrogenRatio(this.hydrogenRatio + 0.01);
        }
      });
      this.input.keyboard?.on("keydown-LEFT", () => {
        if (this.screen !== "playing" || this.activeWizardId || this.phase !== "nebula") return;
        if (this.unlockedMaxZ > 0) {
          this.setMetallicity(this.metallicity - 1e-3);
        } else {
          this.setHydrogenRatio(this.hydrogenRatio - 0.01);
        }
      });
      this.input.keyboard?.on("keydown-D", () => {
        if (this.screen !== "playing" || this.activeWizardId || this.phase !== "nebula") return;
        this.setHydrogenRatio(this.hydrogenRatio + 0.01);
      });
      this.input.keyboard?.on("keydown-A", () => {
        if (this.screen !== "playing" || this.activeWizardId || this.phase !== "nebula") return;
        this.setHydrogenRatio(this.hydrogenRatio - 0.01);
      });
      this.resizeHandler = (gameSize) => {
        this.updateLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
      this.emitSnapshot(true);
      this.eventsBus.emit("scene_ready");
    }
    initStarfield() {
      this.bgStars = [];
      for (let i = 0; i < 95; i++) {
        this.bgStars.push({
          xNorm: Math.random(),
          yNorm: Math.random(),
          size: 0.7 + Math.random() * 1.6,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.7 + Math.random() * 1.8
        });
      }
    }
    initGasParticles() {
      this.gasParticles = [];
      const count = 210;
      for (let i = 0; i < count; i++) {
        const r = 0.14 + Math.pow(Math.random(), 0.72) * 0.92;
        const kind = i % 10 === 0 ? "metal" : i % 4 === 0 ? "He" : "H";
        this.gasParticles.push({
          angle: Math.random() * Math.PI * 2,
          radiusNorm: r,
          angularVel: (0.16 + (1 - r) * 0.45) * (Math.random() > 0.08 ? 1 : -0.6),
          radialJitter: Math.random() * Math.PI * 2,
          size: kind === "metal" ? 2.4 : 1.5 + Math.random() * 2.2,
          kind,
          scatterVel: 0,
          alpha: 0.42 + Math.random() * 0.5
        });
      }
    }
    updateLayout(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(320, height);
      if (this.bgImage) {
        this.bgImage.setPosition(w * 0.5, h * 0.5);
        const scaleX = w / this.bgImage.width;
        const scaleY = h / this.bgImage.height;
        this.bgImage.setScale(Math.max(scaleX, scaleY));
      }
      if (w >= 960) {
        this.centerX = w * 0.52;
        this.centerY = h * 0.51;
        this.simRadius = Math.min((w - 600) * 0.42, (h - 120) * 0.4, 235);
      } else if (w >= 680 && h >= 480) {
        this.centerX = w * 0.63;
        this.centerY = h * 0.49;
        this.simRadius = Math.min((w - 310) * 0.4, (h - 120) * 0.38, 195);
      } else if (h > w) {
        this.centerX = w * 0.5;
        this.centerY = Math.max(155, h * 0.29);
        this.simRadius = Math.min(w * 0.36, h * 0.175, 145);
      } else {
        this.centerX = 265 + (w - 265) * 0.5;
        this.centerY = h * 0.54;
        this.simRadius = Math.min((w - 285) * 0.37, (h - 72) * 0.37, 130);
      }
      this.simRadius = Math.max(85, this.simRadius);
      this.nebulaGlow?.setPosition(this.centerX, this.centerY);
      this.starHaloGlow?.setPosition(this.centerX, this.centerY);
      this.starCoreGlow?.setPosition(this.centerX, this.centerY);
    }
    // ---- Public Game Actions ----
    startNewGame(continueProgress = false) {
      this.audio?.unlockAndStartBgm();
      this.audio?.playUiClick();
      this.screen = "playing";
      this.phase = "nebula";
      this.cloudStability = 100;
      this.starAgeFraction = 0;
      this.scanResult = null;
      this.scanning = false;
      this.scanProgress = 0;
      this.shockwave = {
        active: false,
        progress: 0,
        intensity: 0.7,
        angle: 0.4,
        cooldown: 19,
        warningAnnounced: false
      };
      if (continueProgress && this.currentSave.highestEpoch > 0) {
        this.epochIndex = Math.min(EPOCHS.length - 1, this.currentSave.highestEpoch);
        this.unlockedMaxZ = Math.max(
          EPOCHS[this.epochIndex].maxMetallicityZ,
          this.currentSave.unlockedMaxZ
        );
        this.metallicity = Math.min(this.unlockedMaxZ, EPOCHS[this.epochIndex].targetMinZ);
        this.starsForged = this.currentSave.starsForged;
        this.habitableWorldsFound = this.currentSave.habitableWorldsFound;
        this.score = this.currentSave.bestScore;
        this.sandboxMode = this.currentSave.habitableWorldsFound > 0;
        this.tutorialStepIndex = -1;
      } else {
        this.epochIndex = 0;
        this.sandboxMode = false;
        this.unlockedMaxZ = EPOCHS[0].maxMetallicityZ;
        this.metallicity = 0;
        this.hydrogenRatio = 0.75;
        this.score = 0;
        this.starsForged = 0;
        this.habitableWorldsFound = 0;
        this.shockwavesCountered = 0;
        this.hasAdjustedRatioInTutorial = false;
        this.tutorialStepIndex = 0;
        this.activeWizardId = null;
      }
      this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
      this.emitSnapshot(true);
    }
    setMetallicity(z) {
      const cap = this.sandboxMode ? MAX_Z : this.unlockedMaxZ;
      const nextZ = clamp(z, MIN_Z, cap);
      if (Math.abs(nextZ - this.metallicity) < 1e-5) return;
      this.metallicity = Math.round(nextZ * 1e4) / 1e4;
      this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
      this.audio?.playSliderTick(this.metallicity / MAX_Z);
      if (this.tutorialStepIndex === 3 && this.metallicity >= 1e-3) {
        this.tutorialStepIndex = -1;
        this.tutorialCompleted = true;
        this.persistProgress();
      }
      this.emitSnapshot(true);
    }
    setHydrogenRatio(h) {
      const nextH = clamp(h, MIN_H, MAX_H);
      if (Math.abs(nextH - this.hydrogenRatio) < 5e-4) return;
      this.hydrogenRatio = Math.round(nextH * 1e3) / 1e3;
      this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
      this.audio?.playSliderTick((this.hydrogenRatio - MIN_H) / (MAX_H - MIN_H));
      if (this.tutorialStepIndex === 0 && !this.hasAdjustedRatioInTutorial) {
        this.hasAdjustedRatioInTutorial = true;
        this.tutorialStepIndex = 1;
      }
      this.emitSnapshot(true);
    }
    igniteStar() {
      if (this.screen !== "playing" || this.phase !== "nebula") return;
      this.audio?.unlockAndStartBgm();
      if (this.cloudStability < 20) {
        this.stabilizeCloud();
        return;
      }
      this.phase = "collapsing";
      this.collapseProgress = 0;
      this.starAgeFraction = 0;
      this.scanResult = null;
      this.scanning = false;
      this.scanProgress = 0;
      if (this.shockwave.active) {
        this.shockwave.active = false;
        this.shockwave.cooldown = 18;
        this.score += 150;
        this.shockwavesCountered += 1;
      }
      this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
      this.audio?.playIgnite(this.metrics.starMassSolar);
      this.spawnPulseRing(this.metrics.glowColorHex, this.simRadius * 1.15, 3);
      if (this.tutorialStepIndex <= 1 && this.tutorialStepIndex >= 0) {
        this.tutorialStepIndex = 2;
      }
      this.emitSnapshot(true);
    }
    stabilizeCloud() {
      if (this.screen !== "playing") return;
      this.audio?.unlockAndStartBgm();
      this.audio?.playStabilize();
      this.cloudStability = clamp(this.cloudStability + 38, 0, 100);
      for (const p of this.gasParticles) {
        p.scatterVel *= 0.25;
        p.radiusNorm = clamp(p.radiusNorm * 0.9, 0.14, 1);
      }
      if (this.shockwave.active) {
        this.shockwave.active = false;
        this.shockwave.progress = 0;
        this.shockwave.cooldown = 16 + Math.random() * 8;
        this.shockwavesCountered += 1;
        this.score += 120;
        this.spawnPulseRing(3718648, this.simRadius * 1.45, 4);
        this.spawnPulseRing(16707722, this.simRadius * 1.1, 2);
      } else {
        this.spawnPulseRing(3718648, this.simRadius * 0.95, 2.5);
      }
      this.emitSnapshot(true);
    }
    triggerHabitableScan() {
      if (this.screen !== "playing" || this.phase !== "star") return;
      if (this.epochIndex < 2 && !this.sandboxMode) return;
      if (this.scanning) return;
      this.audio?.unlockAndStartBgm();
      this.audio?.playUiClick();
      this.scanning = true;
      this.scanProgress = 0;
      this.scanResult = null;
      this.emitSnapshot(true);
    }
    triggerSeedNebula() {
      if (this.screen !== "playing" || this.phase !== "star") return;
      this.audio?.unlockAndStartBgm();
      this.beginSupernova();
    }
    dismissWizard() {
      this.audio?.playUiClick();
      if (this.activeWizardId) {
        this.seenWizards.add(this.activeWizardId);
        this.activeWizardId = null;
        this.persistProgress();
        this.emitSnapshot(true);
      }
    }
    skipTutorial() {
      this.audio?.playUiClick();
      this.tutorialStepIndex = -1;
      this.tutorialCompleted = true;
      this.persistProgress();
      this.emitSnapshot(true);
    }
    replayTutorial() {
      this.audio?.playUiClick();
      this.tutorialStepIndex = 0;
      this.hasAdjustedRatioInTutorial = false;
      this.emitSnapshot(true);
    }
    triggerShockwaveNow() {
      if (this.screen !== "playing" || this.phase !== "nebula") return;
      this.shockwave.active = true;
      this.shockwave.progress = 0;
      this.shockwave.intensity = 0.85;
      this.shockwave.angle = Math.random() * Math.PI * 2;
      this.shockwave.warningAnnounced = true;
      this.audio?.playShockwaveWarning();
      if (!this.seenWizards.has("shockwave")) {
        this.triggerWizard("shockwave", false);
      }
      this.emitSnapshot(true);
    }
    setPaused(p) {
      this.paused = p;
    }
    sim(seconds) {
      const dt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / dt));
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(dt);
      }
      this.renderCosmos();
      this.emitSnapshot(true);
    }
    getSnapshot() {
      return {
        screen: this.screen,
        phase: this.phase,
        epochIndex: this.epochIndex,
        sandboxMode: this.sandboxMode,
        score: this.score,
        starsForged: this.starsForged,
        habitableWorldsFound: this.habitableWorldsFound,
        metallicity: this.metallicity,
        unlockedMaxZ: this.sandboxMode ? MAX_Z : this.unlockedMaxZ,
        hydrogenRatio: this.hydrogenRatio,
        cloudStability: Math.round(this.cloudStability),
        starAgeFraction: this.starAgeFraction,
        shockwave: { ...this.shockwave },
        metrics: { ...this.metrics },
        scanResult: this.scanResult,
        scanProgress: this.scanProgress,
        scanning: this.scanning,
        tutorialStepIndex: this.tutorialStepIndex,
        activeWizardId: this.activeWizardId,
        shockwavesCountered: this.shockwavesCountered,
        muted: this.audio ? this.audio.isMuted() : false
      };
    }
    // ---- Internal Simulation Loop ----
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderCosmos();
      this.lastEmitTime += dt;
      if (this.lastEmitTime >= 0.12) {
        this.lastEmitTime = 0;
        this.emitSnapshot(false);
      }
    }
    stepSimulation(dt) {
      this.simTime += dt;
      const coolingScale = 1 - this.metrics.coolingEfficiency / 100 * 0.42;
      for (const p of this.gasParticles) {
        p.angle += p.angularVel * dt * (this.phase === "collapsing" ? 3.5 : 1);
        if (this.phase === "collapsing") {
          p.radiusNorm = Math.max(0.02, p.radiusNorm - dt * 0.72);
        } else if (this.phase === "nebula") {
          const targetMax = 0.22 + coolingScale * 0.85;
          if (p.scatterVel > 1e-3) {
            p.radiusNorm += p.scatterVel * dt;
            p.scatterVel *= Math.max(0, 1 - dt * 2.2);
          } else {
            if (p.radiusNorm > targetMax) {
              p.radiusNorm -= dt * 0.16;
            }
          }
        }
      }
      for (let i = this.pulseRings.length - 1; i >= 0; i--) {
        const r = this.pulseRings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4.5) + dt * 40;
        r.alpha -= dt * 1.15;
        if (r.alpha <= 0.01) {
          this.pulseRings.splice(i, 1);
        }
      }
      for (let i = this.supernovaSparks.length - 1; i >= 0; i--) {
        const s = this.supernovaSparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.max(0, 1 - dt * 1.2);
        s.vy *= Math.max(0, 1 - dt * 1.2);
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.supernovaSparks.splice(i, 1);
        }
      }
      if (this.scanResult) {
        for (const pl of this.scanResult.planets) {
          pl.angle += pl.speed * dt * 0.6;
        }
      }
      if (this.screen !== "playing" || this.activeWizardId) return;
      if (this.phase === "collapsing") {
        this.collapseProgress += dt * 1.15;
        if (this.collapseProgress >= 1) {
          this.phase = "star";
          this.starAgeFraction = 0;
          this.starsForged += 1;
          this.score += 250;
          this.cameras.main.shake(180, 4e-3);
          this.spawnPulseRing(this.metrics.coreColorHex, this.simRadius * 1.35, 3);
          this.persistProgress();
          this.emitSnapshot(true);
        }
        return;
      }
      if (this.phase === "star") {
        const ageSpeed = this.metrics.starMassSolar >= 80 ? 0.065 : this.metrics.starMassSolar >= 20 ? 0.038 : this.metrics.starMassSolar >= 5 ? 0.02 : 6e-3;
        this.starAgeFraction = Math.min(1, this.starAgeFraction + dt * ageSpeed);
        if (this.scanning) {
          this.scanProgress += dt * 0.75;
          if (this.scanProgress >= 1) {
            this.scanning = false;
            this.scanProgress = 1;
            this.scanResult = runHabitableZoneScan(this.metrics);
            this.audio?.playScanChime(this.scanResult.isHabitable);
            this.score += this.scanResult.isHabitable ? 500 : 180;
            if (this.scanResult.isHabitable) {
              this.habitableWorldsFound += 1;
              if (this.epochIndex === EPOCHS.length - 1 && !this.sandboxMode) {
                this.sandboxMode = true;
                this.unlockedMaxZ = MAX_Z;
                this.audio?.playEpochUnlock();
                this.triggerWizard("mission_complete", false);
              }
            }
            this.persistProgress();
            this.emitSnapshot(true);
          }
        }
        if (this.starAgeFraction >= 1 && this.metrics.starMassSolar >= 25) {
          this.beginSupernova();
        }
        return;
      }
      if (this.phase === "supernova") {
        this.supernovaTimer += dt;
        if (this.supernovaTimer >= 1.55) {
          this.finishSupernovaAndReturnToNebula();
        }
        return;
      }
      if (this.phase === "nebula" && (this.epochIndex >= 1 || this.starsForged >= 1)) {
        if (!this.shockwave.active) {
          this.shockwave.cooldown -= dt;
          this.cloudStability = clamp(this.cloudStability + dt * 2.5, 0, 100);
          if (this.shockwave.cooldown <= 0) {
            this.triggerShockwaveNow();
          }
        } else {
          this.shockwave.progress += dt * 0.22;
          if (this.shockwave.progress >= 1) {
            this.shockwave.active = false;
            this.shockwave.progress = 0;
            this.shockwave.cooldown = 16 + Math.random() * 8;
            this.cloudStability = clamp(this.cloudStability - 32, 10, 100);
            this.cameras.main.shake(220, 6e-3);
            this.spawnPulseRing(959977, this.simRadius * 1.4, 3.5);
            for (const p of this.gasParticles) {
              p.scatterVel = 0.4 + Math.random() * 0.65;
            }
            this.emitSnapshot(true);
          }
        }
      }
    }
    beginSupernova() {
      this.phase = "supernova";
      this.supernovaTimer = 0;
      this.scanning = false;
      this.audio?.playSupernova();
      this.cameras.main.shake(320, 9e-3);
      this.spawnPulseRing(16777215, this.simRadius * 1.7, 5);
      this.spawnPulseRing(3718648, this.simRadius * 1.5, 3.5);
      this.spawnPulseRing(16498468, this.simRadius * 1.25, 2.5);
      for (let i = 0; i < 65; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 210;
        this.supernovaSparks.push({
          x: this.centerX,
          y: this.centerY,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 1 + Math.random() * 0.7,
          color: i % 3 === 0 ? 16498468 : i % 3 === 1 ? 3718648 : 14742270,
          size: 2 + Math.random() * 2.5
        });
      }
      this.emitSnapshot(true);
    }
    finishSupernovaAndReturnToNebula() {
      this.phase = "nebula";
      this.starAgeFraction = 0;
      this.cloudStability = 100;
      this.scanResult = null;
      this.scanning = false;
      for (const p of this.gasParticles) {
        p.radiusNorm = 0.16 + Math.pow(Math.random(), 0.72) * 0.88;
        p.scatterVel = 0;
      }
      const currentEpoch = EPOCHS[this.epochIndex];
      const metRequirements = this.metrics.metallicity >= currentEpoch.targetMinZ - 1e-4 && this.metrics.starMassSolar <= currentEpoch.targetMaxMassSolar + 0.5 && (!currentEpoch.requireScan || this.scanResult !== null || this.epochIndex === 2);
      this.score += 300;
      if (this.epochIndex < EPOCHS.length - 1 && metRequirements) {
        this.epochIndex += 1;
        const nextEpoch = EPOCHS[this.epochIndex];
        this.unlockedMaxZ = Math.max(this.unlockedMaxZ, nextEpoch.maxMetallicityZ);
        this.audio?.playEpochUnlock();
        if (this.tutorialStepIndex === 2) {
          this.tutorialStepIndex = 3;
        }
        this.triggerWizard(nextEpoch.wizardId, false);
      } else {
        this.unlockedMaxZ = Math.min(
          MAX_Z,
          Math.max(this.unlockedMaxZ, currentEpoch.maxMetallicityZ)
        );
      }
      this.persistProgress();
      this.emitSnapshot(true);
    }
    triggerWizard(wizardId, force) {
      if (!force && this.seenWizards.has(wizardId)) return;
      this.activeWizardId = wizardId;
      this.emitSnapshot(true);
    }
    spawnPulseRing(color, maxRadius, lineWidth) {
      this.pulseRings.push({
        radius: 16,
        maxRadius,
        alpha: 0.95,
        color,
        lineWidth
      });
    }
    persistProgress() {
      this.currentSave = {
        schemaVersion: 1,
        highestEpoch: Math.max(this.currentSave.highestEpoch, this.epochIndex),
        unlockedMaxZ: Math.max(this.currentSave.unlockedMaxZ, this.unlockedMaxZ),
        starsForged: Math.max(this.currentSave.starsForged, this.starsForged),
        habitableWorldsFound: Math.max(
          this.currentSave.habitableWorldsFound,
          this.habitableWorldsFound
        ),
        bestScore: Math.max(this.currentSave.bestScore, this.score),
        seenWizards: Array.from(this.seenWizards),
        tutorialCompleted: this.tutorialCompleted
      };
      this.onPersistCallback?.(this.currentSave);
    }
    emitSnapshot(force) {
      void force;
      this.eventsBus.emit("state_update", this.getSnapshot());
    }
    // ---- Radiant Vector Cosmos Renderer ----
    renderCosmos() {
      const g = this.gfx;
      const og = this.overlayGfx;
      g.clear();
      og.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      const cx = this.centerX;
      const cy = this.centerY;
      const R = this.simRadius;
      for (const s of this.bgStars) {
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.simTime * s.twinkleSpeed + s.twinklePhase));
        g.fillStyle(14742270, a);
        g.fillCircle(s.xNorm * w, s.yNorm * h, s.size);
      }
      g.lineStyle(1, 3718648, 0.13);
      g.strokeCircle(cx, cy, R * 0.45);
      g.strokeCircle(cx, cy, R * 0.85);
      g.strokeCircle(cx, cy, R * 1.22);
      g.lineStyle(1, 8246268, 0.1);
      g.lineBetween(cx - R * 1.32, cy, cx + R * 1.32, cy);
      g.lineBetween(cx, cy - R * 1.32, cx, cy + R * 1.32);
      for (let i = 0; i < 12; i++) {
        const ang = i / 12 * Math.PI * 2;
        const r1 = R * 1.18;
        const r2 = R * 1.25;
        g.lineStyle(1.2, 3718648, 0.22);
        g.lineBetween(
          cx + Math.cos(ang) * r1,
          cy + Math.sin(ang) * r1,
          cx + Math.cos(ang) * r2,
          cy + Math.sin(ang) * r2
        );
      }
      const metalVisFrac = clamp(this.metallicity / MAX_Z, 0, 1);
      if (this.phase === "nebula" || this.phase === "collapsing") {
        const cloudCompression = 1 - this.metrics.coolingEfficiency / 100 * 0.34;
        const visualCloudR = R * (0.72 + cloudCompression * 0.34);
        this.nebulaGlow?.setVisible(true);
        this.nebulaGlow?.setTint(this.metrics.glowColorHex);
        const glowScale = visualCloudR * 2.5 / 256;
        this.nebulaGlow?.setScale(glowScale);
        this.nebulaGlow?.setAlpha(0.28 + 0.06 * Math.sin(this.simTime * 2.2));
        this.starCoreGlow?.setAlpha(this.phase === "collapsing" ? this.collapseProgress * 0.9 : 0);
        this.starHaloGlow?.setAlpha(0);
        for (let i = 0; i < this.gasParticles.length; i++) {
          const p = this.gasParticles[i];
          if (p.kind === "metal" && i / this.gasParticles.length > metalVisFrac * 1.15) {
            continue;
          }
          const wobble = Math.sin(this.simTime * 1.8 + p.radialJitter) * 6;
          const rad = p.radiusNorm * visualCloudR + wobble;
          const px = cx + Math.cos(p.angle) * rad;
          const py = cy + Math.sin(p.angle) * rad * 0.88;
          const color = p.kind === "metal" ? 16498468 : p.kind === "He" ? 14742270 : 3718648;
          g.fillStyle(color, p.alpha);
          g.fillCircle(px, py, p.size);
        }
        const coreR = this.phase === "collapsing" ? 14 + this.collapseProgress * 26 : 10 + (1 - cloudCompression) * 14;
        g.fillStyle(14742270, 0.35);
        g.fillCircle(cx, cy, coreR);
      }
      if (this.phase === "star") {
        this.nebulaGlow?.setVisible(false);
        const massNorm = clamp(Math.log10(Math.max(0.8, this.metrics.starMassSolar)) / 2.35, 0.05, 1);
        const starR = R * (0.16 + massNorm * 0.34);
        const pulse = 1 + 0.025 * Math.sin(this.simTime * (this.metrics.starMassSolar > 40 ? 6.5 : 2.6));
        const drawR = starR * pulse;
        this.starHaloGlow?.setTint(this.metrics.glowColorHex);
        this.starHaloGlow?.setScale(drawR * 5.2 / 256);
        this.starHaloGlow?.setAlpha(0.58 + 0.08 * Math.sin(this.simTime * 3.1));
        this.starCoreGlow?.setTint(this.metrics.coreColorHex);
        this.starCoreGlow?.setScale(drawR * 2.7 / 256);
        this.starCoreGlow?.setAlpha(0.92);
        const spikeLen = drawR * (1.8 + massNorm * 0.85);
        g.lineStyle(2.2, this.metrics.coreColorHex, 0.55);
        g.lineBetween(cx - spikeLen, cy, cx + spikeLen, cy);
        g.lineBetween(cx, cy - spikeLen, cx, cy + spikeLen);
        g.lineStyle(1.4, this.metrics.glowColorHex, 0.35);
        const diag = spikeLen * 0.62;
        g.lineBetween(cx - diag, cy - diag, cx + diag, cy + diag);
        g.lineBetween(cx - diag, cy + diag, cx + diag, cy - diag);
        g.fillStyle(this.metrics.glowColorHex, 0.32);
        g.fillCircle(cx, cy, drawR * 1.18);
        g.fillStyle(this.metrics.coreColorHex, 0.96);
        g.fillCircle(cx, cy, drawR);
        g.fillStyle(16777215, 0.85);
        g.fillCircle(cx, cy, drawR * 0.72);
        for (let i = 0; i < 4; i++) {
          const startA = this.simTime * (0.55 + i * 0.12) + i * 1.57;
          g.lineStyle(2, this.metrics.glowColorHex, 0.55);
          g.beginPath();
          g.arc(cx, cy, drawR * (1.08 + i * 0.05), startA, startA + 0.85, false);
          g.strokePath();
        }
      }
      if (this.phase === "supernova") {
        const flashAlpha = Math.max(0, 1 - this.supernovaTimer * 1.1);
        this.starHaloGlow?.setTint(3718648);
        this.starHaloGlow?.setScale(R * (1.5 + this.supernovaTimer * 3.5) / 256);
        this.starHaloGlow?.setAlpha(flashAlpha * 0.85);
        this.starCoreGlow?.setAlpha(flashAlpha);
        for (const s of this.supernovaSparks) {
          const a = Math.max(0, 1 - s.life / s.maxLife);
          og.fillStyle(s.color, a);
          og.fillCircle(s.x, s.y, s.size);
        }
      }
      if (this.phase === "star" && (this.scanning || this.scanResult)) {
        const hzInnerR = R * 0.54;
        const hzOuterR = R * 0.76;
        if (this.scanning) {
          const sweepAngle = this.scanProgress * Math.PI * 2 - Math.PI / 2;
          og.fillStyle(2282478, 0.14);
          og.slice(cx, cy, R * 1.15, sweepAngle - 0.55, sweepAngle, false);
          og.fillPath();
          og.lineStyle(2.5, 3718648, 0.9);
          og.lineBetween(
            cx,
            cy,
            cx + Math.cos(sweepAngle) * R * 1.15,
            cy + Math.sin(sweepAngle) * R * 1.15
          );
        }
        if (this.scanResult) {
          const hzColor = this.scanResult.isHabitable ? 3462041 : 3718648;
          og.lineStyle(1.4, 16347926, 0.4);
          og.strokeCircle(cx, cy, R * 0.34);
          og.lineStyle(hzOuterR - hzInnerR, hzColor, this.scanResult.isHabitable ? 0.18 : 0.09);
          og.strokeCircle(cx, cy, (hzInnerR + hzOuterR) * 0.5);
          og.lineStyle(1.8, hzColor, 0.75);
          og.strokeCircle(cx, cy, hzInnerR);
          og.strokeCircle(cx, cy, hzOuterR);
          og.lineStyle(1.2, 9684477, 0.35);
          og.strokeCircle(cx, cy, R * 0.88);
          for (const pl of this.scanResult.planets) {
            const orbitR = R * pl.orbitRadiusNorm;
            const px = cx + Math.cos(pl.angle) * orbitR;
            const py = cy + Math.sin(pl.angle) * orbitR;
            const pColor = pl.type === "Temperate Rocky" ? 3462041 : pl.type === "Scorched Rock" ? 16486972 : pl.type === "Frozen World" ? 9684477 : 12616956;
            og.fillStyle(pColor, 0.32);
            og.fillCircle(px, py, pl.inHabitableZone ? 11 : 8);
            og.fillStyle(pColor, 1);
            og.fillCircle(px, py, pl.inHabitableZone ? 5.5 : 4);
          }
        }
      }
      if (this.shockwave.active) {
        const distFromCenter = R * (1.85 - this.shockwave.progress * 1.45);
        const waveAngle = this.shockwave.angle;
        for (let k = 0; k < 3; k++) {
          const ringR = Math.max(20, distFromCenter + k * 18);
          const rippleWobble = Math.sin(this.simTime * 16 + k * 2) * 3;
          og.lineStyle(3.2 - k * 0.7, k === 0 ? 14742270 : 959977, 0.9 - k * 0.24);
          og.beginPath();
          og.arc(
            cx,
            cy,
            ringR + rippleWobble,
            waveAngle - 0.85,
            waveAngle + 0.85,
            false
          );
          og.strokePath();
        }
        og.lineStyle(1.5, 3718648, 0.3 + 0.25 * Math.sin(this.simTime * 14));
        og.strokeCircle(cx, cy, Math.max(24, distFromCenter));
      }
      for (const r of this.pulseRings) {
        og.lineStyle(r.lineWidth, r.color, Math.max(0, r.alpha));
        og.strokeCircle(cx, cy, r.radius);
      }
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    scene;
    audio;
    root;
    // Cached DOM nodes
    titleOverlay;
    btnStart;
    btnContinue;
    hudLayer;
    epochCodeEl;
    epochNameEl;
    scoreValEl;
    starsValEl;
    btnMute;
    btnGlossary;
    btnReplayTut;
    zSlider;
    zValueEl;
    zCapHintEl;
    hSlider;
    hValueEl;
    statTempEl;
    statCoolingEl;
    statMassEl;
    statLifeEl;
    statClassEl;
    stabilityBarFill;
    stabilityValEl;
    btnIgnite;
    btnStabilize;
    btnScan;
    btnSeed;
    objectiveBodyEl;
    scanCardEl;
    shockwaveBannerEl;
    tutorialCardEl;
    tutorialTitleEl;
    tutorialTextEl;
    btnSkipTutorial;
    wizardBackdropEl;
    wizardBadgeEl;
    wizardTitleEl;
    wizardLeadEl;
    wizardBulletsEl;
    wizardNoteEl;
    btnWizardCta;
    glossaryBackdropEl;
    glossaryListEl;
    btnCloseGlossary;
    vocabPopoverEl;
    vocabTermEl;
    vocabTagEl;
    vocabDefEl;
    vocabAnalogyEl;
    lastWizardId = null;
    constructor(scene, audio, hasSave) {
      this.scene = scene;
      this.audio = audio;
      const el = document.getElementById("ui-root");
      if (!el) throw new Error("#ui-root not found");
      this.root = el;
      this.bindDom();
      this.populateGlossaryModal();
      this.wireEvents();
      if (hasSave) {
        this.btnContinue.classList.remove("hidden");
      }
      this.scene.eventsBus.on("state_update", (snap) => {
        this.render(snap);
      });
    }
    q(selector) {
      const node = this.root.querySelector(selector);
      if (!node) throw new Error(`Missing HUD element: ${selector}`);
      return node;
    }
    bindDom() {
      this.titleOverlay = this.q("#title-overlay");
      this.btnStart = this.q("#btn-start");
      this.btnContinue = this.q("#btn-continue");
      this.hudLayer = this.q("#hud-layer");
      this.epochCodeEl = this.q("#epoch-code");
      this.epochNameEl = this.q("#epoch-name");
      this.scoreValEl = this.q("#score-val");
      this.starsValEl = this.q("#stars-val");
      this.btnMute = this.q("#btn-mute");
      this.btnGlossary = this.q("#btn-glossary");
      this.btnReplayTut = this.q("#btn-replay-tutorial");
      this.zSlider = this.q("#metallicity-slider");
      this.zValueEl = this.q("#z-value");
      this.zCapHintEl = this.q("#z-cap-hint");
      this.hSlider = this.q("#hydrogen-slider");
      this.hValueEl = this.q("#h-value");
      this.statTempEl = this.q("#stat-temp");
      this.statCoolingEl = this.q("#stat-cooling");
      this.statMassEl = this.q("#stat-mass");
      this.statLifeEl = this.q("#stat-life");
      this.statClassEl = this.q("#stat-class");
      this.stabilityBarFill = this.q("#stability-fill");
      this.stabilityValEl = this.q("#stability-val");
      this.btnIgnite = this.q("#btn-ignite");
      this.btnStabilize = this.q("#btn-stabilize");
      this.btnScan = this.q("#btn-scan");
      this.btnSeed = this.q("#btn-seed");
      this.objectiveBodyEl = this.q("#objective-body");
      this.scanCardEl = this.q("#scan-result-card");
      this.shockwaveBannerEl = this.q("#shockwave-banner");
      this.tutorialCardEl = this.q("#tutorial-card");
      this.tutorialTitleEl = this.q("#tutorial-title");
      this.tutorialTextEl = this.q("#tutorial-text");
      this.btnSkipTutorial = this.q("#btn-skip-tutorial");
      this.wizardBackdropEl = this.q("#wizard-backdrop");
      this.wizardBadgeEl = this.q("#wizard-badge");
      this.wizardTitleEl = this.q("#wizard-title");
      this.wizardLeadEl = this.q("#wizard-lead");
      this.wizardBulletsEl = this.q("#wizard-bullets");
      this.wizardNoteEl = this.q("#wizard-note");
      this.btnWizardCta = this.q("#btn-wizard-cta");
      this.glossaryBackdropEl = this.q("#glossary-backdrop");
      this.glossaryListEl = this.q("#glossary-list");
      this.btnCloseGlossary = this.q("#btn-close-glossary");
      this.vocabPopoverEl = this.q("#vocab-popover");
      this.vocabTermEl = this.q("#vocab-term");
      this.vocabTagEl = this.q("#vocab-tag");
      this.vocabDefEl = this.q("#vocab-def");
      this.vocabAnalogyEl = this.q("#vocab-analogy");
      this.zSlider.min = String(MIN_Z);
      this.zSlider.max = String(MAX_Z);
      this.zSlider.step = "0.0005";
      this.hSlider.min = String(MIN_H);
      this.hSlider.max = String(MAX_H);
      this.hSlider.step = "0.005";
    }
    populateGlossaryModal() {
      this.glossaryListEl.innerHTML = "";
      for (const item of GLOSSARY) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-term">${item.term}</span>
          <span class="glossary-tag">${item.shortTag}</span>
        </div>
        <p class="glossary-def">${item.definition}</p>
        <p class="glossary-analogy"><strong>Everyday Analogy:</strong> ${item.analogy}</p>
      `;
        this.glossaryListEl.appendChild(card);
      }
    }
    wireEvents() {
      this.btnStart.addEventListener("click", () => {
        this.scene.startNewGame(false);
      });
      this.btnContinue.addEventListener("click", () => {
        this.scene.startNewGame(true);
      });
      this.zSlider.addEventListener("input", () => {
        this.scene.setMetallicity(parseFloat(this.zSlider.value));
      });
      this.hSlider.addEventListener("input", () => {
        this.scene.setHydrogenRatio(parseFloat(this.hSlider.value));
      });
      this.btnIgnite.addEventListener("click", () => this.scene.igniteStar());
      this.btnStabilize.addEventListener("click", () => this.scene.stabilizeCloud());
      this.btnScan.addEventListener("click", () => this.scene.triggerHabitableScan());
      this.btnSeed.addEventListener("click", () => this.scene.triggerSeedNebula());
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
        this.btnMute.classList.toggle("muted", muted);
      });
      this.btnGlossary.addEventListener("click", () => {
        this.audio.playUiClick();
        this.glossaryBackdropEl.classList.remove("hidden");
        this.hudLayer.classList.add("modal-open");
      });
      this.btnCloseGlossary.addEventListener("click", () => {
        this.audio.playUiClick();
        this.glossaryBackdropEl.classList.add("hidden");
        this.hudLayer.classList.remove("modal-open");
      });
      this.glossaryBackdropEl.addEventListener("click", (e) => {
        if (e.target === this.glossaryBackdropEl) {
          this.glossaryBackdropEl.classList.add("hidden");
          this.hudLayer.classList.remove("modal-open");
        }
      });
      this.btnReplayTut.addEventListener("click", () => {
        this.scene.replayTutorial();
      });
      this.btnSkipTutorial.addEventListener("click", () => {
        this.scene.skipTutorial();
      });
      this.btnWizardCta.addEventListener("click", () => {
        this.scene.dismissWizard();
      });
      this.root.addEventListener("click", (e) => {
        const target = e.target;
        const vocabBtn = target?.closest("[data-term]");
        if (vocabBtn) {
          e.stopPropagation();
          const termId = vocabBtn.getAttribute("data-term") || "";
          this.showVocabPopover(termId);
          return;
        }
        if (!target?.closest("#vocab-popover")) {
          this.vocabPopoverEl.classList.add("hidden");
        }
      });
      const closeVocab = this.q("#btn-close-vocab");
      closeVocab.addEventListener("click", () => {
        this.vocabPopoverEl.classList.add("hidden");
      });
    }
    showVocabPopover(termId) {
      const entry = getGlossaryEntry(termId);
      if (!entry) return;
      this.audio.playUiClick();
      this.vocabTermEl.textContent = entry.term;
      this.vocabTagEl.textContent = entry.shortTag;
      this.vocabDefEl.textContent = entry.definition;
      this.vocabAnalogyEl.textContent = entry.analogy;
      this.vocabPopoverEl.classList.remove("hidden");
    }
    setSceneReady() {
      this.btnStart.disabled = false;
      this.btnContinue.disabled = false;
    }
    render(snap) {
      const onTitle = snap.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !onTitle);
      this.hudLayer.classList.toggle("hidden", onTitle);
      this.btnMute.textContent = snap.muted ? "SOUND: OFF" : "SOUND: ON";
      this.btnMute.classList.toggle("muted", snap.muted);
      if (onTitle) return;
      const epoch = EPOCHS[Math.min(EPOCHS.length - 1, snap.epochIndex)];
      this.epochCodeEl.textContent = snap.sandboxMode ? "SANDBOX LAB" : epoch.code;
      this.epochNameEl.textContent = snap.sandboxMode ? "Full Cosmic Range" : epoch.name;
      this.scoreValEl.textContent = String(snap.score);
      this.starsValEl.textContent = String(snap.starsForged);
      this.zSlider.value = String(snap.metallicity);
      this.zSlider.disabled = snap.phase !== "nebula" || snap.unlockedMaxZ <= 0;
      this.zValueEl.textContent = `Z = ${formatZ(snap.metallicity)}`;
      if (snap.unlockedMaxZ <= 0) {
        this.zCapHintEl.textContent = "Pristine Z = 0 (Seed a Titan to unlock C/O dust)";
      } else if (snap.unlockedMaxZ < MAX_Z) {
        this.zCapHintEl.textContent = `Epoch Cap: Z <= ${formatZ(snap.unlockedMaxZ)}`;
      } else {
        this.zCapHintEl.textContent = "Solar Metallicity Unlocked (up to Z = 0.0200)";
      }
      const hPct = Math.round(snap.hydrogenRatio * 100);
      const hePct = Math.max(1, Math.round(snap.metrics.heliumRatio * 100));
      this.hSlider.value = String(snap.hydrogenRatio);
      this.hSlider.disabled = snap.phase !== "nebula";
      this.hValueEl.textContent = `${hPct}% H / ${hePct}% He`;
      this.statTempEl.textContent = `${snap.metrics.cloudTempK} K`;
      this.statCoolingEl.textContent = `${snap.metrics.coolingEfficiency}%`;
      this.statMassEl.textContent = `${snap.metrics.starMassSolar.toFixed(1)} M\u2609`;
      this.statMassEl.style.color = snap.metrics.coreColorCss;
      this.statLifeEl.textContent = formatLifespan(snap.metrics.lifespanMyr);
      this.statClassEl.textContent = snap.metrics.spectralClass;
      this.statClassEl.style.color = snap.metrics.coreColorCss;
      this.stabilityBarFill.style.width = `${snap.cloudStability}%`;
      this.stabilityBarFill.classList.toggle("warn", snap.cloudStability < 55);
      this.stabilityValEl.textContent = `${snap.cloudStability}%`;
      const isNebula = snap.phase === "nebula";
      const isStar = snap.phase === "star";
      const scanUnlocked = snap.epochIndex >= 2 || snap.sandboxMode;
      this.btnIgnite.disabled = !isNebula;
      this.btnIgnite.textContent = snap.phase === "collapsing" ? "COLLAPSING..." : "IGNITE STAR";
      this.btnStabilize.disabled = !isNebula;
      this.btnStabilize.classList.toggle("alert-pulse", snap.shockwave.active);
      this.btnScan.disabled = !isStar || !scanUnlocked || snap.scanning;
      this.btnScan.classList.toggle("action-ready", isStar && scanUnlocked && !snap.scanResult && !snap.scanning);
      this.btnScan.textContent = !scanUnlocked ? "SCAN (EPOCH III)" : snap.scanning ? "SCANNING..." : "SCAN ZONE";
      this.btnSeed.disabled = !isStar;
      this.btnSeed.classList.toggle("action-ready", isStar && (!scanUnlocked || snap.scanResult !== null));
      this.btnSeed.textContent = snap.phase === "supernova" ? "SEEDING..." : isStar ? `SEED (${Math.round(snap.starAgeFraction * 100)}%)` : "SEED NEBULA";
      this.shockwaveBannerEl.classList.toggle("hidden", !snap.shockwave.active);
      this.objectiveBodyEl.textContent = snap.sandboxMode ? "Free Sandbox Lab: Experiment with Metallicity (Z = 0 to 0.02) and scan any star for rocky planet stability!" : epoch.objectiveSummary;
      if (snap.scanResult) {
        this.scanCardEl.classList.remove("hidden");
        this.scanCardEl.classList.toggle("habitable", snap.scanResult.isHabitable);
        this.scanCardEl.innerHTML = `
        <div class="scan-head">
          <span>HABITABLE ZONE SCAN</span>
          <span class="scan-badge ${snap.scanResult.isHabitable ? "ok" : "hot"}">${snap.scanResult.isHabitable ? "HABITABLE" : "UNSTABLE"}</span>
        </div>
        <div class="scan-grid">
          <div><small>Zone Range</small><strong>${snap.scanResult.innerAu}\u2013${snap.scanResult.outerAu} AU</strong></div>
          <div><small>Temp Stability</small><strong>${snap.scanResult.tempStabilityPct}%</strong></div>
          <div><small>Rocky Potential</small><strong>${snap.scanResult.rockyPlanetChancePct}%</strong></div>
        </div>
        <p class="scan-verdict">${snap.scanResult.verdict}</p>
      `;
      } else {
        this.scanCardEl.classList.add("hidden");
      }
      const showTut = snap.tutorialStepIndex >= 0 && snap.tutorialStepIndex < TUTORIAL_STEPS.length && !snap.activeWizardId;
      this.tutorialCardEl.classList.toggle("hidden", !showTut);
      if (showTut) {
        const step = TUTORIAL_STEPS[snap.tutorialStepIndex];
        this.tutorialTitleEl.textContent = step.title;
        this.tutorialTextEl.textContent = step.instruction;
      }
      if (snap.activeWizardId !== this.lastWizardId) {
        this.lastWizardId = snap.activeWizardId;
        if (snap.activeWizardId && WIZARDS[snap.activeWizardId]) {
          const w = WIZARDS[snap.activeWizardId];
          this.wizardBadgeEl.textContent = w.badge;
          this.wizardTitleEl.textContent = w.title;
          this.wizardLeadEl.textContent = w.lead;
          this.wizardBulletsEl.innerHTML = w.bullets.map((b) => `<li>${b}</li>`).join("");
          this.wizardNoteEl.textContent = w.realWorldNote;
          this.btnWizardCta.textContent = w.ctaLabel;
          this.wizardBackdropEl.classList.remove("hidden");
        } else {
          this.wizardBackdropEl.classList.add("hidden");
        }
      }
      const modalVisible = !this.wizardBackdropEl.classList.contains("hidden") || !this.glossaryBackdropEl.classList.contains("hidden");
      this.hudLayer.classList.toggle("modal-open", modalVisible);
    }
  };

  // src/main.ts
  var SAVE_KEY = "primordial_star_forge_save_v1";
  async function bootstrap() {
    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 800))
        ]);
      }
    } catch {
    }
    const audio = new CosmosAudio();
    void audio.preload();
    const loadedSave = await loadState(SAVE_KEY, structuredClone(DEFAULT_SAVE));
    const mergedSave = {
      ...structuredClone(DEFAULT_SAVE),
      ...loadedSave && typeof loadedSave === "object" ? loadedSave : {}
    };
    let latestSave = mergedSave;
    const cosmosScene = new CosmosScene();
    cosmosScene.bindServices(audio, mergedSave, (nextSave) => {
      latestSave = nextSave;
      void saveState(SAVE_KEY, nextSave);
    });
    const hasContinueSave = mergedSave.highestEpoch > 0 || mergedSave.starsForged > 0;
    const hud = new HudController(cosmosScene, audio, hasContinueSave);
    cosmosScene.eventsBus.once("scene_ready", () => {
      hud.setSceneReady();
    });
    const parentEl = document.getElementById("game-container") || document.body;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: parentEl,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#040914",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [cosmosScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    registerAutoSave(
      () => ({
        [SAVE_KEY]: latestSave
      }),
      { intervalMs: 12e3 }
    );
    const buildState = () => {
      const snap = cosmosScene.getSnapshot();
      return {
        screen: snap.screen,
        score: snap.score,
        lives: Math.max(1, Math.round(snap.cloudStability / 33)),
        player: {
          epoch: snap.epochIndex + 1,
          metallicity: snap.metallicity,
          hydrogenRatio: snap.hydrogenRatio,
          phase: snap.phase,
          cloudStability: snap.cloudStability,
          starMassSolar: snap.metrics.starMassSolar
        },
        epochIndex: snap.epochIndex,
        starsForged: snap.starsForged,
        habitableWorldsFound: snap.habitableWorldsFound,
        shockwaveActive: snap.shockwave.active,
        tutorialStep: snap.tutorialStepIndex
      };
    };
    window.game = {
      get state() {
        return buildState();
      },
      sim(seconds) {
        cosmosScene.sim(seconds);
      },
      pause() {
        cosmosScene.setPaused(true);
      },
      resume() {
        cosmosScene.setPaused(false);
      },
      startGame() {
        cosmosScene.startNewGame(false);
      },
      ignite() {
        cosmosScene.igniteStar();
      },
      stabilize() {
        cosmosScene.stabilizeCloud();
      },
      scan() {
        cosmosScene.triggerHabitableScan();
      },
      seed() {
        cosmosScene.triggerSeedNebula();
      },
      setMetallicity(z) {
        cosmosScene.setMetallicity(z);
      },
      setHydrogenRatio(h) {
        cosmosScene.setHydrogenRatio(h);
      },
      dismissModal() {
        cosmosScene.dismissWizard();
      },
      triggerShockwave() {
        cosmosScene.triggerShockwaveNow();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUh1SnN5NS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ29zbW9zU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvYXN0cm9waHlzaWNzLnRzIiwgIi4uL3NyYy9lZHVjYXRpb24udHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDb3Ntb3NBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ29zbW9zU2NlbmUsIERFRkFVTFRfU0FWRSB9IGZyb20gJy4vc2NlbmVzL0Nvc21vc1NjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAncHJpbW9yZGlhbF9zdGFyX2ZvcmdlX3NhdmVfdjEnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGN1cmF0ZWQgb2ZmbGluZSBAZm9udC1mYWNlIGZvbnRzIHRvIGJlIHJlYWR5XG4gIHRyeSB7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgODAwKSksXG4gICAgICBdKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIENvbnRpbnVlIHNhZmVseSBpZiBmb250cyBBUEkgaXMgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IENvc21vc0F1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGxvYWRlZFNhdmUgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KFNBVkVfS0VZLCBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSk7XG4gIGNvbnN0IG1lcmdlZFNhdmU6IFNhdmVEYXRhID0ge1xuICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgIC4uLihsb2FkZWRTYXZlICYmIHR5cGVvZiBsb2FkZWRTYXZlID09PSAnb2JqZWN0JyA/IGxvYWRlZFNhdmUgOiB7fSksXG4gIH07XG5cbiAgbGV0IGxhdGVzdFNhdmU6IFNhdmVEYXRhID0gbWVyZ2VkU2F2ZTtcbiAgY29uc3QgY29zbW9zU2NlbmUgPSBuZXcgQ29zbW9zU2NlbmUoKTtcbiAgY29zbW9zU2NlbmUuYmluZFNlcnZpY2VzKGF1ZGlvLCBtZXJnZWRTYXZlLCAobmV4dFNhdmUpID0+IHtcbiAgICBsYXRlc3RTYXZlID0gbmV4dFNhdmU7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIG5leHRTYXZlKTtcbiAgfSk7XG5cbiAgY29uc3QgaGFzQ29udGludWVTYXZlID0gbWVyZ2VkU2F2ZS5oaWdoZXN0RXBvY2ggPiAwIHx8IG1lcmdlZFNhdmUuc3RhcnNGb3JnZWQgPiAwO1xuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihjb3Ntb3NTY2VuZSwgYXVkaW8sIGhhc0NvbnRpbnVlU2F2ZSk7XG5cbiAgY29zbW9zU2NlbmUuZXZlbnRzQnVzLm9uY2UoJ3NjZW5lX3JlYWR5JywgKCkgPT4ge1xuICAgIGh1ZC5zZXRTY2VuZVJlYWR5KCk7XG4gIH0pO1xuXG4gIGNvbnN0IHBhcmVudEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJykgfHwgZG9jdW1lbnQuYm9keTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IHBhcmVudEVsLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDQwOTE0JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2Nvc21vc1NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gQXV0by1zYXZlIG9uIHRhYiBjbG9zZSAvIHBlcmlvZGljIGNoZWNrcG9pbnRcbiAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiAoe1xuICAgICAgW1NBVkVfS0VZXTogbGF0ZXN0U2F2ZSxcbiAgICB9KSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBmLXBsYXl0ZXN0ICYgcGYtaW5zcGVjdFxuICBjb25zdCBidWlsZFN0YXRlID0gKCkgPT4ge1xuICAgIGNvbnN0IHNuYXAgPSBjb3Ntb3NTY2VuZS5nZXRTbmFwc2hvdCgpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHNuYXAuc2NyZWVuLFxuICAgICAgc2NvcmU6IHNuYXAuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzbmFwLmNsb3VkU3RhYmlsaXR5IC8gMzMpKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBlcG9jaDogc25hcC5lcG9jaEluZGV4ICsgMSxcbiAgICAgICAgbWV0YWxsaWNpdHk6IHNuYXAubWV0YWxsaWNpdHksXG4gICAgICAgIGh5ZHJvZ2VuUmF0aW86IHNuYXAuaHlkcm9nZW5SYXRpbyxcbiAgICAgICAgcGhhc2U6IHNuYXAucGhhc2UsXG4gICAgICAgIGNsb3VkU3RhYmlsaXR5OiBzbmFwLmNsb3VkU3RhYmlsaXR5LFxuICAgICAgICBzdGFyTWFzc1NvbGFyOiBzbmFwLm1ldHJpY3Muc3Rhck1hc3NTb2xhcixcbiAgICAgIH0sXG4gICAgICBlcG9jaEluZGV4OiBzbmFwLmVwb2NoSW5kZXgsXG4gICAgICBzdGFyc0ZvcmdlZDogc25hcC5zdGFyc0ZvcmdlZCxcbiAgICAgIGhhYml0YWJsZVdvcmxkc0ZvdW5kOiBzbmFwLmhhYml0YWJsZVdvcmxkc0ZvdW5kLFxuICAgICAgc2hvY2t3YXZlQWN0aXZlOiBzbmFwLnNob2Nrd2F2ZS5hY3RpdmUsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHNuYXAudHV0b3JpYWxTdGVwSW5kZXgsXG4gICAgfTtcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gYnVpbGRTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29zbW9zU2NlbmUuc2ltKHNlY29uZHMpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBjb3Ntb3NTY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBjb3Ntb3NTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgY29zbW9zU2NlbmUuc3RhcnROZXdHYW1lKGZhbHNlKTtcbiAgICB9LFxuICAgIGlnbml0ZSgpIHtcbiAgICAgIGNvc21vc1NjZW5lLmlnbml0ZVN0YXIoKTtcbiAgICB9LFxuICAgIHN0YWJpbGl6ZSgpIHtcbiAgICAgIGNvc21vc1NjZW5lLnN0YWJpbGl6ZUNsb3VkKCk7XG4gICAgfSxcbiAgICBzY2FuKCkge1xuICAgICAgY29zbW9zU2NlbmUudHJpZ2dlckhhYml0YWJsZVNjYW4oKTtcbiAgICB9LFxuICAgIHNlZWQoKSB7XG4gICAgICBjb3Ntb3NTY2VuZS50cmlnZ2VyU2VlZE5lYnVsYSgpO1xuICAgIH0sXG4gICAgc2V0TWV0YWxsaWNpdHkoejogbnVtYmVyKSB7XG4gICAgICBjb3Ntb3NTY2VuZS5zZXRNZXRhbGxpY2l0eSh6KTtcbiAgICB9LFxuICAgIHNldEh5ZHJvZ2VuUmF0aW8oaDogbnVtYmVyKSB7XG4gICAgICBjb3Ntb3NTY2VuZS5zZXRIeWRyb2dlblJhdGlvKGgpO1xuICAgIH0sXG4gICAgZGlzbWlzc01vZGFsKCkge1xuICAgICAgY29zbW9zU2NlbmUuZGlzbWlzc1dpemFyZCgpO1xuICAgIH0sXG4gICAgdHJpZ2dlclNob2Nrd2F2ZSgpIHtcbiAgICAgIGNvc21vc1NjZW5lLnRyaWdnZXJTaG9ja3dhdmVOb3coKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIENvc21vc0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0VGlja01zID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdwcmltb3JkaWFsX3N0YXJfZm9yZ2VfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGNvc21vc19iZ206ICdhc3NldHMvYXVkaW8vY29zbW9zX2FtYmllbnQubXAzJyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSByZXMubG9hZGVkLmluY2x1ZGVzKCdjb3Ntb3NfYmdtJyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2Nvc21vc19iZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiAxMjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gIXRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYXVkaW8uc2V0TXV0ZWQobmV4dCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBzZXRWb2x1bWUoYmdtOiBudW1iZXIsIHNmeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5zZXRCZ21Wb2x1bWUoYmdtKTtcbiAgICB0aGlzLmF1ZGlvLnNldFNmeFZvbHVtZShzZngpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHhBbmRCdXMoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgYnVzOiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm4gbnVsbDtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBidXMgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJ1cykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBidXMgfTtcbiAgfVxuXG4gIHBsYXlVaUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZ2V0Q3R4QW5kQnVzKCk7XG4gICAgaWYgKCFvdXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgYnVzIH0gPSBvdXQ7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDk4MCwgbm93ICsgMC4wNTUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA3KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA4KTtcbiAgfVxuXG4gIHBsYXlTbGlkZXJUaWNrKHBpdGNoTm9ybTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgbm93TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RUaWNrTXMgPCA0OCkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFRpY2tNcyA9IG5vd01zO1xuXG4gICAgY29uc3Qgb3V0ID0gdGhpcy5nZXRDdHhBbmRCdXMoKTtcbiAgICBpZiAoIW91dCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IG91dDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgY29uc3QgZnJlcSA9IDMyMCArIE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHBpdGNoTm9ybSkpICogNTIwO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wOCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNCk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wNDUpO1xuICB9XG5cbiAgcGxheUlnbml0ZShzdGFyTWFzc1NvbGFyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmdldEN0eEFuZEJ1cygpO1xuICAgIGlmICghb3V0KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGJ1cyB9ID0gb3V0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIERlZXAgZ3Jhdml0YXRpb25hbCBjb2xsYXBzZSBzd2VlcCArIGNyeXN0YWxsaW5lIGZ1c2lvbiBibG9vbVxuICAgIGNvbnN0IGJhc2VGcmVxID0gc3Rhck1hc3NTb2xhciA+IDQwID8gMTEwIDogMTk2O1xuICAgIGNvbnN0IGZyZXFzID0gW2Jhc2VGcmVxLCBiYXNlRnJlcSAqIDEuNSwgYmFzZUZyZXEgKiAyLCBiYXNlRnJlcSAqIDNdO1xuICAgIGZyZXFzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSBpZHggPT09IDAgPyAnc2F3dG9vdGgnIDogJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmICogMC42NSwgbm93KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShmLCBub3cgKyAwLjM1KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShmICogMS4wNCwgbm93ICsgMS4xKTtcblxuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQ1MCwgbm93KTtcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgyODAwLCBub3cgKyAwLjQ1KTtcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg5MDAsIG5vdyArIDEuMjUpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoaWR4ID09PSAwID8gMC4xNiA6IDAuMDksIG5vdyArIDAuMjUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDEuMyk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAxLjM1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlTdGFiaWxpemUoKTogdm9pZCB7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5nZXRDdHhBbmRCdXMoKTtcbiAgICBpZiAoIW91dCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IG91dDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgWzQ0MCwgNjYwLCA4ODBdLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmICogMC45LCBub3cgKyBpICogMC4wNCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoZiAqIDEuMTUsIG5vdyArIGkgKiAwLjA0ICsgMC4yNCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMSwgbm93ICsgaSAqIDAuMDQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIGkgKiAwLjA0ICsgMC4zMik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyArIGkgKiAwLjA0KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIGkgKiAwLjA0ICsgMC4zNCk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5U2hvY2t3YXZlV2FybmluZygpOiB2b2lkIHtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmdldEN0eEFuZEJ1cygpO1xuICAgIGlmICghb3V0KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGJ1cyB9ID0gb3V0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAvLyBFbGVjdHJpYy1ibHVlIG9zY2lsbGF0aW5nIHJpcHBsZSB3YXJuaW5nXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4yMjtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTAwLCB0KTtcbiAgICAgIGZpbHRlci5RLnNldFZhbHVlQXRUaW1lKDQsIHQpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg1MjAsIHQpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDI0MCwgdCArIDAuMTgpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTQsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjE5KTtcbiAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMik7XG4gICAgfVxuICB9XG5cbiAgcGxheVN1cGVybm92YSgpOiB2b2lkIHtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmdldEN0eEFuZEJ1cygpO1xuICAgIGlmICghb3V0KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGJ1cyB9ID0gb3V0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIEZpbHRlcmVkIG5vaXNlIGJ1cnN0ICsgc3ViLWJhc3MgYm9vbVxuICAgIGNvbnN0IGJ1ZmZlclNpemUgPSBNYXRoLmZsb29yKGN0eC5zYW1wbGVSYXRlICogMS4yKTtcbiAgICBjb25zdCBidWZmZXIgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZmZlclNpemUsIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBkYXRhID0gYnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBNYXRoLmV4cCgtaSAvIChjdHguc2FtcGxlUmF0ZSAqIDAuMzYpKTtcbiAgICB9XG4gICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgbm9pc2UuYnVmZmVyID0gYnVmZmVyO1xuXG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTkwMCwgbm93KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTYwLCBub3cgKyAxLjE1KTtcblxuICAgIGNvbnN0IG5HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBuR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMzIsIG5vdyk7XG4gICAgbkdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAxLjIpO1xuXG4gICAgbm9pc2UuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KG5HYWluKTtcbiAgICBuR2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgbm9pc2Uuc3RhcnQobm93KTtcblxuICAgIGNvbnN0IHN1YiA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3Qgc0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHN1Yi50eXBlID0gJ3NpbmUnO1xuICAgIHN1Yi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTI1LCBub3cpO1xuICAgIHN1Yi5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgzNiwgbm93ICsgMC44NSk7XG4gICAgc0dhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjI4LCBub3cpO1xuICAgIHNHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC45KTtcbiAgICBzdWIuY29ubmVjdChzR2Fpbik7XG4gICAgc0dhaW4uY29ubmVjdChidXMpO1xuICAgIHN1Yi5zdGFydChub3cpO1xuICAgIHN1Yi5zdG9wKG5vdyArIDAuOTUpO1xuICB9XG5cbiAgcGxheVNjYW5DaGltZShpc0hhYml0YWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZ2V0Q3R4QW5kQnVzKCk7XG4gICAgaWYgKCFvdXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgYnVzIH0gPSBvdXQ7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gaXNIYWJpdGFibGUgPyBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XSA6IFs0NDAsIDU1NC4zNywgNjU5LjI1XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA5O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTMsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjQyKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC40NSk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5RXBvY2hVbmxvY2soKTogdm9pZCB7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5nZXRDdHhBbmRCdXMoKTtcbiAgICBpZiAoIW91dCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IG91dDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgY2hvcmQgPSBbMzkyLjAsIDQ5My44OCwgNTg3LjMzLCA3ODMuOTksIDk4Ny43N107XG4gICAgY2hvcmQuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNzU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTIsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjY1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC42OCk7XG4gICAgfSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIGNsYW1wLFxuICBjb21wdXRlU3Rhck1ldHJpY3MsXG4gIE1BWF9ILFxuICBNQVhfWixcbiAgTUlOX0gsXG4gIE1JTl9aLFxuICBydW5IYWJpdGFibGVab25lU2Nhbixcbn0gZnJvbSAnLi4vYXN0cm9waHlzaWNzJztcbmltcG9ydCB7IEVQT0NIUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuLi9lZHVjYXRpb24nO1xuaW1wb3J0IHtcbiAgR2FtZVNjcmVlbixcbiAgSGFiaXRhYmxlU2NhblJlc3VsdCxcbiAgU2F2ZURhdGEsXG4gIFNob2Nrd2F2ZVN0YXRlLFxuICBTaW11bGF0aW9uU25hcHNob3QsXG4gIFN0YXJNZXRyaWNzLFxuICBTdGFyUGhhc2UsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IENvc21vc0F1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5pbnRlcmZhY2UgR2FzUGFydGljbGUge1xuICBhbmdsZTogbnVtYmVyO1xuICByYWRpdXNOb3JtOiBudW1iZXI7IC8vIDAuMTUgdG8gMS4wNVxuICBhbmd1bGFyVmVsOiBudW1iZXI7XG4gIHJhZGlhbEppdHRlcjogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGtpbmQ6ICdIJyB8ICdIZScgfCAnbWV0YWwnO1xuICBzY2F0dGVyVmVsOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCZ1N0YXIge1xuICB4Tm9ybTogbnVtYmVyO1xuICB5Tm9ybTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIHR3aW5rbGVQaGFzZTogbnVtYmVyO1xuICB0d2lua2xlU3BlZWQ6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFB1bHNlUmluZyB7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGluZVdpZHRoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTdXBlcm5vdmFTcGFyayB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaGVzdEVwb2NoOiAwLFxuICB1bmxvY2tlZE1heFo6IDAuMCxcbiAgc3RhcnNGb3JnZWQ6IDAsXG4gIGhhYml0YWJsZVdvcmxkc0ZvdW5kOiAwLFxuICBiZXN0U2NvcmU6IDAsXG4gIHNlZW5XaXphcmRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuZXhwb3J0IGNsYXNzIENvc21vc1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIGV2ZW50c0J1cyA9IG5ldyBFdmVudEVtaXR0ZXIoKTtcbiAgcHJpdmF0ZSBhdWRpbyE6IENvc21vc0F1ZGlvO1xuXG4gIC8vIExheW91dCBzdGF0ZVxuICBwcml2YXRlIGNlbnRlclggPSA2NDA7XG4gIHByaXZhdGUgY2VudGVyWSA9IDM2MDtcbiAgcHJpdmF0ZSBzaW1SYWRpdXMgPSAyMTA7XG5cbiAgLy8gU2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IFN0YXJQaGFzZSA9ICduZWJ1bGEnO1xuICBwcml2YXRlIGVwb2NoSW5kZXggPSAwO1xuICBwcml2YXRlIHNhbmRib3hNb2RlID0gZmFsc2U7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHN0YXJzRm9yZ2VkID0gMDtcbiAgcHJpdmF0ZSBoYWJpdGFibGVXb3JsZHNGb3VuZCA9IDA7XG4gIHByaXZhdGUgc2hvY2t3YXZlc0NvdW50ZXJlZCA9IDA7XG5cbiAgcHJpdmF0ZSBtZXRhbGxpY2l0eSA9IDAuMDtcbiAgcHJpdmF0ZSB1bmxvY2tlZE1heFogPSAwLjA7XG4gIHByaXZhdGUgaHlkcm9nZW5SYXRpbyA9IDAuNzU7XG4gIHByaXZhdGUgY2xvdWRTdGFiaWxpdHkgPSAxMDA7XG4gIHByaXZhdGUgc3RhckFnZUZyYWN0aW9uID0gMDtcbiAgcHJpdmF0ZSBjb2xsYXBzZVByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBzdXBlcm5vdmFUaW1lciA9IDA7XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBtZXRyaWNzOiBTdGFyTWV0cmljcyA9IGNvbXB1dGVTdGFyTWV0cmljcygwLCAwLjc1KTtcbiAgcHJpdmF0ZSBzY2FuUmVzdWx0OiBIYWJpdGFibGVTY2FuUmVzdWx0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2Nhbm5pbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY2FuUHJvZ3Jlc3MgPSAwO1xuXG4gIHByaXZhdGUgc2hvY2t3YXZlOiBTaG9ja3dhdmVTdGF0ZSA9IHtcbiAgICBhY3RpdmU6IGZhbHNlLFxuICAgIHByb2dyZXNzOiAwLFxuICAgIGludGVuc2l0eTogMC43NSxcbiAgICBhbmdsZTogMC40LFxuICAgIGNvb2xkb3duOiAxNixcbiAgICB3YXJuaW5nQW5ub3VuY2VkOiBmYWxzZSxcbiAgfTtcblxuICAvLyBFZHVjYXRpb25hbCBzdGF0ZVxuICBwcml2YXRlIHR1dG9yaWFsU3RlcEluZGV4ID0gLTE7XG4gIHByaXZhdGUgYWN0aXZlV2l6YXJkSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlZW5XaXphcmRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgdHV0b3JpYWxDb21wbGV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBoYXNBZGp1c3RlZFJhdGlvSW5UdXRvcmlhbCA9IGZhbHNlO1xuXG4gIC8vIFZpc3VhbCBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBuZWJ1bGFHbG93PzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0YXJDb3JlR2xvdz86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdGFySGFsb0dsb3c/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG92ZXJsYXlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBnYXNQYXJ0aWNsZXM6IEdhc1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBiZ1N0YXJzOiBCZ1N0YXJbXSA9IFtdO1xuICBwcml2YXRlIHB1bHNlUmluZ3M6IFB1bHNlUmluZ1tdID0gW107XG4gIHByaXZhdGUgc3VwZXJub3ZhU3BhcmtzOiBTdXBlcm5vdmFTcGFya1tdID0gW107XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIGxhc3RFbWl0VGltZSA9IDA7XG4gIHByaXZhdGUgY3VycmVudFNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgb25QZXJzaXN0Q2FsbGJhY2s/OiAoc2F2ZTogU2F2ZURhdGEpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdDb3Ntb3NTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgYmluZFNlcnZpY2VzKFxuICAgIGF1ZGlvOiBDb3Ntb3NBdWRpbyxcbiAgICBpbml0aWFsU2F2ZTogU2F2ZURhdGEsXG4gICAgb25QZXJzaXN0OiAoc2F2ZTogU2F2ZURhdGEpID0+IHZvaWRcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuY3VycmVudFNhdmUgPSB7IC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLCAuLi5pbml0aWFsU2F2ZSB9O1xuICAgIHRoaXMub25QZXJzaXN0Q2FsbGJhY2sgPSBvblBlcnNpc3Q7XG4gICAgdGhpcy5zZWVuV2l6YXJkcyA9IG5ldyBTZXQodGhpcy5jdXJyZW50U2F2ZS5zZWVuV2l6YXJkcyB8fCBbXSk7XG4gICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IEJvb2xlYW4odGhpcy5jdXJyZW50U2F2ZS50dXRvcmlhbENvbXBsZXRlZCk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfY29zbW9zJywgJ2Fzc2V0cy9iZ19wcmltb3JkaWFsX2Nvc21vcy5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG4gICAgdGhpcy5wdWxzZVJpbmdzID0gW107XG4gICAgdGhpcy5zdXBlcm5vdmFTcGFya3MgPSBbXTtcblxuICAgIC8vIEdlbmVyYXRlIHNvZnQgcmFkaWFsIGdsb3cgdGV4dHVyZSAocG93ZXItb2YtdHdvIDI1NngyNTYgZm9yIGNyaXNwIG1pcG1hcHBpbmcpXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnZ2xvd19yYWRpYWwnKSkge1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ2dsb3dfcmFkaWFsJywgMjU2LCAyNTYpO1xuICAgICAgaWYgKHRleCkge1xuICAgICAgICBjb25zdCBjdHggPSB0ZXguZ2V0Q29udGV4dCgpO1xuICAgICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDEyOCwgMTI4LCAyLCAxMjgsIDEyOCwgMTI4KTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC4wLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAxLjApJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuMjIsICdyZ2JhKDIyNCwgMjQ2LCAyNTUsIDAuODUpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yOCknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMS4wLCAncmdiYSgxNCwgMTY1LCAyMzMsIDAuMCknKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCAyNTYsIDI1Nik7XG4gICAgICAgIHRleC5yZWZyZXNoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQmFja2dyb3VuZCBpbWFnZVxuICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cygnYmdfY29zbW9zJykpIHtcbiAgICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdiZ19jb3Ntb3MnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldEFscGhhKDAuNzIpO1xuICAgIH1cblxuICAgIC8vIFByaW1hcnkgdmVjdG9yIGdyYXBoaWNzIGxheWVyXG4gICAgdGhpcy5nZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgLy8gQWRkaXRpdmUgZ2xvdyBzcHJpdGVzXG4gICAgdGhpcy5uZWJ1bGFHbG93ID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgJ2dsb3dfcmFkaWFsJylcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldEFscGhhKDAuMzIpO1xuXG4gICAgdGhpcy5zdGFySGFsb0dsb3cgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCAnZ2xvd19yYWRpYWwnKVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0QWxwaGEoMCk7XG5cbiAgICB0aGlzLnN0YXJDb3JlR2xvdyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksICdnbG93X3JhZGlhbCcpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXRBbHBoYSgwKTtcblxuICAgIC8vIEZvcmVncm91bmQgc2Nhbm5lciAvIHNob2Nrd2F2ZSBvdmVybGF5IGxheWVyXG4gICAgdGhpcy5vdmVybGF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIHRoaXMuaW5pdFN0YXJmaWVsZCgpO1xuICAgIHRoaXMuaW5pdEdhc1BhcnRpY2xlcygpO1xuICAgIHRoaXMudXBkYXRlTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIERpcmVjdCBjYW52YXMgaW50ZXJhY3Rpb246IGNsaWNraW5nL3RhcHBpbmcgdGhlIG5lYnVsYSBzdGFiaWxpemVzIGR1cmluZyBzaG9ja3dhdmVzIG9yIHJpcHBsZXMgZ2FzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlV2l6YXJkSWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBkeCA9IHBvaW50ZXIueCAtIHRoaXMuY2VudGVyWDtcbiAgICAgIGNvbnN0IGR5ID0gcG9pbnRlci55IC0gdGhpcy5jZW50ZXJZO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIGlmIChkaXN0IDw9IHRoaXMuc2ltUmFkaXVzICogMS40NSkge1xuICAgICAgICBpZiAodGhpcy5zaG9ja3dhdmUuYWN0aXZlIHx8IHRoaXMuY2xvdWRTdGFiaWxpdHkgPCA5OCkge1xuICAgICAgICAgIHRoaXMuc3RhYmlsaXplQ2xvdWQoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNwYXduUHVsc2VSaW5nKDB4MzhiZGY4LCB0aGlzLnNpbVJhZGl1cyAqIDAuNzUsIDIpO1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlVaUNsaWNrKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoU3BhY2UgPSBJZ25pdGUvU3RhYmlsaXplLCBFbnRlciA9IElnbml0ZS9TZWVkLCBBcnJvd3MvQUQgPSB0dW5lIHNsaWRlcnMpXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tU1BBQ0UnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZVdpemFyZElkKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5zaG9ja3dhdmUuYWN0aXZlIHx8IHRoaXMuY2xvdWRTdGFiaWxpdHkgPCA5MCkge1xuICAgICAgICB0aGlzLnN0YWJpbGl6ZUNsb3VkKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICduZWJ1bGEnKSB7XG4gICAgICAgIHRoaXMuaWduaXRlU3RhcigpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc3RhcicpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyU2VlZE5lYnVsYSgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLUVOVEVSJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVXaXphcmRJZCkgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICduZWJ1bGEnKSB7XG4gICAgICAgIHRoaXMuaWduaXRlU3RhcigpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc3RhcicpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyU2VlZE5lYnVsYSgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVJJR0hUJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVXaXphcmRJZCB8fCB0aGlzLnBoYXNlICE9PSAnbmVidWxhJykgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMudW5sb2NrZWRNYXhaID4gMCkge1xuICAgICAgICB0aGlzLnNldE1ldGFsbGljaXR5KHRoaXMubWV0YWxsaWNpdHkgKyAwLjAwMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNldEh5ZHJvZ2VuUmF0aW8odGhpcy5oeWRyb2dlblJhdGlvICsgMC4wMSk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tTEVGVCcsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlV2l6YXJkSWQgfHwgdGhpcy5waGFzZSAhPT0gJ25lYnVsYScpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLnVubG9ja2VkTWF4WiA+IDApIHtcbiAgICAgICAgdGhpcy5zZXRNZXRhbGxpY2l0eSh0aGlzLm1ldGFsbGljaXR5IC0gMC4wMDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZXRIeWRyb2dlblJhdGlvKHRoaXMuaHlkcm9nZW5SYXRpbyAtIDAuMDEpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLUQnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZVdpemFyZElkIHx8IHRoaXMucGhhc2UgIT09ICduZWJ1bGEnKSByZXR1cm47XG4gICAgICB0aGlzLnNldEh5ZHJvZ2VuUmF0aW8odGhpcy5oeWRyb2dlblJhdGlvICsgMC4wMSk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tQScsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlV2l6YXJkSWQgfHwgdGhpcy5waGFzZSAhPT0gJ25lYnVsYScpIHJldHVybjtcbiAgICAgIHRoaXMuc2V0SHlkcm9nZW5SYXRpbyh0aGlzLmh5ZHJvZ2VuUmF0aW8gLSAwLjAxKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy51cGRhdGVMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLm1ldHJpY3MgPSBjb21wdXRlU3Rhck1ldHJpY3ModGhpcy5tZXRhbGxpY2l0eSwgdGhpcy5oeWRyb2dlblJhdGlvKTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCh0cnVlKTtcbiAgICB0aGlzLmV2ZW50c0J1cy5lbWl0KCdzY2VuZV9yZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0U3RhcmZpZWxkKCk6IHZvaWQge1xuICAgIHRoaXMuYmdTdGFycyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgOTU7IGkrKykge1xuICAgICAgdGhpcy5iZ1N0YXJzLnB1c2goe1xuICAgICAgICB4Tm9ybTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeU5vcm06IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHNpemU6IDAuNyArIE1hdGgucmFuZG9tKCkgKiAxLjYsXG4gICAgICAgIHR3aW5rbGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB0d2lua2xlU3BlZWQ6IDAuNyArIE1hdGgucmFuZG9tKCkgKiAxLjgsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGluaXRHYXNQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgdGhpcy5nYXNQYXJ0aWNsZXMgPSBbXTtcbiAgICBjb25zdCBjb3VudCA9IDIxMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHIgPSAwLjE0ICsgTWF0aC5wb3coTWF0aC5yYW5kb20oKSwgMC43MikgKiAwLjkyO1xuICAgICAgY29uc3Qga2luZDogJ0gnIHwgJ0hlJyB8ICdtZXRhbCcgPVxuICAgICAgICBpICUgMTAgPT09IDAgPyAnbWV0YWwnIDogaSAlIDQgPT09IDAgPyAnSGUnIDogJ0gnO1xuICAgICAgdGhpcy5nYXNQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIGFuZ2xlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHJhZGl1c05vcm06IHIsXG4gICAgICAgIGFuZ3VsYXJWZWw6ICgwLjE2ICsgKDEgLSByKSAqIDAuNDUpICogKE1hdGgucmFuZG9tKCkgPiAwLjA4ID8gMSA6IC0wLjYpLFxuICAgICAgICByYWRpYWxKaXR0ZXI6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc2l6ZToga2luZCA9PT0gJ21ldGFsJyA/IDIuNCA6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICAgIGtpbmQsXG4gICAgICAgIHNjYXR0ZXJWZWw6IDAsXG4gICAgICAgIGFscGhhOiAwLjQyICsgTWF0aC5yYW5kb20oKSAqIDAuNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgzMjAsIGhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgICBjb25zdCBzY2FsZVggPSB3IC8gdGhpcy5iZ0ltYWdlLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpKTtcbiAgICB9XG5cbiAgICBpZiAodyA+PSA5NjApIHtcbiAgICAgIC8vIERlc2t0b3Agd2lkZTogbGVmdCBsYWIgZGVjayB+MzEwcHgsIHJpZ2h0IG9iamVjdGl2ZSBjYXJkIH4yNzBweFxuICAgICAgdGhpcy5jZW50ZXJYID0gdyAqIDAuNTI7XG4gICAgICB0aGlzLmNlbnRlclkgPSBoICogMC41MTtcbiAgICAgIHRoaXMuc2ltUmFkaXVzID0gTWF0aC5taW4oKHcgLSA2MDApICogMC40MiwgKGggLSAxMjApICogMC40MCwgMjM1KTtcbiAgICB9IGVsc2UgaWYgKHcgPj0gNjgwICYmIGggPj0gNDgwKSB7XG4gICAgICAvLyBFZGl0b3IgcGFuZSAvIHRhYmxldFxuICAgICAgdGhpcy5jZW50ZXJYID0gdyAqIDAuNjM7XG4gICAgICB0aGlzLmNlbnRlclkgPSBoICogMC40OTtcbiAgICAgIHRoaXMuc2ltUmFkaXVzID0gTWF0aC5taW4oKHcgLSAzMTApICogMC40MCwgKGggLSAxMjApICogMC4zOCwgMTk1KTtcbiAgICB9IGVsc2UgaWYgKGggPiB3KSB7XG4gICAgICAvLyBQb3J0cmFpdCBwaG9uZTogYm90dG9tIGRlY2sgb2NjdXBpZXMgbG93ZXIgfjQzJSwgdG9wIGJhciB+NTZweFxuICAgICAgdGhpcy5jZW50ZXJYID0gdyAqIDAuNTtcbiAgICAgIHRoaXMuY2VudGVyWSA9IE1hdGgubWF4KDE1NSwgaCAqIDAuMjkpO1xuICAgICAgdGhpcy5zaW1SYWRpdXMgPSBNYXRoLm1pbih3ICogMC4zNiwgaCAqIDAuMTc1LCAxNDUpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBMYW5kc2NhcGUgcGhvbmU6IGxlZnQgY29tcGFjdCBkZWNrIH4yNjBweFxuICAgICAgdGhpcy5jZW50ZXJYID0gMjY1ICsgKHcgLSAyNjUpICogMC41O1xuICAgICAgdGhpcy5jZW50ZXJZID0gaCAqIDAuNTQ7XG4gICAgICB0aGlzLnNpbVJhZGl1cyA9IE1hdGgubWluKCh3IC0gMjg1KSAqIDAuMzcsIChoIC0gNzIpICogMC4zNywgMTMwKTtcbiAgICB9XG4gICAgdGhpcy5zaW1SYWRpdXMgPSBNYXRoLm1heCg4NSwgdGhpcy5zaW1SYWRpdXMpO1xuXG4gICAgdGhpcy5uZWJ1bGFHbG93Py5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSk7XG4gICAgdGhpcy5zdGFySGFsb0dsb3c/LnNldFBvc2l0aW9uKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZKTtcbiAgICB0aGlzLnN0YXJDb3JlR2xvdz8uc2V0UG9zaXRpb24odGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkpO1xuICB9XG5cbiAgLy8gLS0tLSBQdWJsaWMgR2FtZSBBY3Rpb25zIC0tLS1cblxuICBwdWJsaWMgc3RhcnROZXdHYW1lKGNvbnRpbnVlUHJvZ3Jlc3MgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpbz8ucGxheVVpQ2xpY2soKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGhhc2UgPSAnbmVidWxhJztcbiAgICB0aGlzLmNsb3VkU3RhYmlsaXR5ID0gMTAwO1xuICAgIHRoaXMuc3RhckFnZUZyYWN0aW9uID0gMDtcbiAgICB0aGlzLnNjYW5SZXN1bHQgPSBudWxsO1xuICAgIHRoaXMuc2Nhbm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNjYW5Qcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5zaG9ja3dhdmUgPSB7XG4gICAgICBhY3RpdmU6IGZhbHNlLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBpbnRlbnNpdHk6IDAuNyxcbiAgICAgIGFuZ2xlOiAwLjQsXG4gICAgICBjb29sZG93bjogMTksXG4gICAgICB3YXJuaW5nQW5ub3VuY2VkOiBmYWxzZSxcbiAgICB9O1xuXG4gICAgaWYgKGNvbnRpbnVlUHJvZ3Jlc3MgJiYgdGhpcy5jdXJyZW50U2F2ZS5oaWdoZXN0RXBvY2ggPiAwKSB7XG4gICAgICB0aGlzLmVwb2NoSW5kZXggPSBNYXRoLm1pbihFUE9DSFMubGVuZ3RoIC0gMSwgdGhpcy5jdXJyZW50U2F2ZS5oaWdoZXN0RXBvY2gpO1xuICAgICAgdGhpcy51bmxvY2tlZE1heFogPSBNYXRoLm1heChcbiAgICAgICAgRVBPQ0hTW3RoaXMuZXBvY2hJbmRleF0ubWF4TWV0YWxsaWNpdHlaLFxuICAgICAgICB0aGlzLmN1cnJlbnRTYXZlLnVubG9ja2VkTWF4WlxuICAgICAgKTtcbiAgICAgIHRoaXMubWV0YWxsaWNpdHkgPSBNYXRoLm1pbih0aGlzLnVubG9ja2VkTWF4WiwgRVBPQ0hTW3RoaXMuZXBvY2hJbmRleF0udGFyZ2V0TWluWik7XG4gICAgICB0aGlzLnN0YXJzRm9yZ2VkID0gdGhpcy5jdXJyZW50U2F2ZS5zdGFyc0ZvcmdlZDtcbiAgICAgIHRoaXMuaGFiaXRhYmxlV29ybGRzRm91bmQgPSB0aGlzLmN1cnJlbnRTYXZlLmhhYml0YWJsZVdvcmxkc0ZvdW5kO1xuICAgICAgdGhpcy5zY29yZSA9IHRoaXMuY3VycmVudFNhdmUuYmVzdFNjb3JlO1xuICAgICAgdGhpcy5zYW5kYm94TW9kZSA9IHRoaXMuY3VycmVudFNhdmUuaGFiaXRhYmxlV29ybGRzRm91bmQgPiAwO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IC0xO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVwb2NoSW5kZXggPSAwO1xuICAgICAgdGhpcy5zYW5kYm94TW9kZSA9IGZhbHNlO1xuICAgICAgdGhpcy51bmxvY2tlZE1heFogPSBFUE9DSFNbMF0ubWF4TWV0YWxsaWNpdHlaO1xuICAgICAgdGhpcy5tZXRhbGxpY2l0eSA9IDAuMDtcbiAgICAgIHRoaXMuaHlkcm9nZW5SYXRpbyA9IDAuNzU7XG4gICAgICB0aGlzLnNjb3JlID0gMDtcbiAgICAgIHRoaXMuc3RhcnNGb3JnZWQgPSAwO1xuICAgICAgdGhpcy5oYWJpdGFibGVXb3JsZHNGb3VuZCA9IDA7XG4gICAgICB0aGlzLnNob2Nrd2F2ZXNDb3VudGVyZWQgPSAwO1xuICAgICAgdGhpcy5oYXNBZGp1c3RlZFJhdGlvSW5UdXRvcmlhbCA9IGZhbHNlO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgICB0aGlzLmFjdGl2ZVdpemFyZElkID0gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLm1ldHJpY3MgPSBjb21wdXRlU3Rhck1ldHJpY3ModGhpcy5tZXRhbGxpY2l0eSwgdGhpcy5oeWRyb2dlblJhdGlvKTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNZXRhbGxpY2l0eSh6OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjYXAgPSB0aGlzLnNhbmRib3hNb2RlID8gTUFYX1ogOiB0aGlzLnVubG9ja2VkTWF4WjtcbiAgICBjb25zdCBuZXh0WiA9IGNsYW1wKHosIE1JTl9aLCBjYXApO1xuICAgIGlmIChNYXRoLmFicyhuZXh0WiAtIHRoaXMubWV0YWxsaWNpdHkpIDwgMC4wMDAwMSkgcmV0dXJuO1xuICAgIHRoaXMubWV0YWxsaWNpdHkgPSBNYXRoLnJvdW5kKG5leHRaICogMTAwMDApIC8gMTAwMDA7XG4gICAgdGhpcy5tZXRyaWNzID0gY29tcHV0ZVN0YXJNZXRyaWNzKHRoaXMubWV0YWxsaWNpdHksIHRoaXMuaHlkcm9nZW5SYXRpbyk7XG4gICAgdGhpcy5hdWRpbz8ucGxheVNsaWRlclRpY2sodGhpcy5tZXRhbGxpY2l0eSAvIE1BWF9aKTtcblxuICAgIC8vIFR1dG9yaWFsIHN0ZXAgNCBjb21wbGV0aW9uOiBwbGF5ZXIgZHJhZ2dlZCBNZXRhbGxpY2l0eSBzbGlkZXIgaW4gRXBvY2ggMlxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID09PSAzICYmIHRoaXMubWV0YWxsaWNpdHkgPj0gMC4wMDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAtMTtcbiAgICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U25hcHNob3QodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0SHlkcm9nZW5SYXRpbyhoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0SCA9IGNsYW1wKGgsIE1JTl9ILCBNQVhfSCk7XG4gICAgaWYgKE1hdGguYWJzKG5leHRIIC0gdGhpcy5oeWRyb2dlblJhdGlvKSA8IDAuMDAwNSkgcmV0dXJuO1xuICAgIHRoaXMuaHlkcm9nZW5SYXRpbyA9IE1hdGgucm91bmQobmV4dEggKiAxMDAwKSAvIDEwMDA7XG4gICAgdGhpcy5tZXRyaWNzID0gY29tcHV0ZVN0YXJNZXRyaWNzKHRoaXMubWV0YWxsaWNpdHksIHRoaXMuaHlkcm9nZW5SYXRpbyk7XG4gICAgdGhpcy5hdWRpbz8ucGxheVNsaWRlclRpY2soKHRoaXMuaHlkcm9nZW5SYXRpbyAtIE1JTl9IKSAvIChNQVhfSCAtIE1JTl9IKSk7XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9PT0gMCAmJiAhdGhpcy5oYXNBZGp1c3RlZFJhdGlvSW5UdXRvcmlhbCkge1xuICAgICAgdGhpcy5oYXNBZGp1c3RlZFJhdGlvSW5UdXRvcmlhbCA9IHRydWU7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gMTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U25hcHNob3QodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgaWduaXRlU3RhcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnbmVidWxhJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBpZiAodGhpcy5jbG91ZFN0YWJpbGl0eSA8IDIwKSB7XG4gICAgICAvLyBDbG91ZCB0b28gc2NhdHRlcmVkIFx1MjAxNCBnZW50bHkgcmVzdG9yZSBhIGxpdHRsZSBhbmQgcHJvbXB0IHN0YWJpbGl6ZVxuICAgICAgdGhpcy5zdGFiaWxpemVDbG91ZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucGhhc2UgPSAnY29sbGFwc2luZyc7XG4gICAgdGhpcy5jb2xsYXBzZVByb2dyZXNzID0gMDtcbiAgICB0aGlzLnN0YXJBZ2VGcmFjdGlvbiA9IDA7XG4gICAgdGhpcy5zY2FuUmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLnNjYW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zY2FuUHJvZ3Jlc3MgPSAwO1xuXG4gICAgLy8gSWYgYSBzaG9ja3dhdmUgd2FzIGluY29taW5nLCBjbGV2ZXIgdGltZWQgaWduaXRpb24gbmV1dHJhbGl6ZXMgaXQhXG4gICAgaWYgKHRoaXMuc2hvY2t3YXZlLmFjdGl2ZSkge1xuICAgICAgdGhpcy5zaG9ja3dhdmUuYWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnNob2Nrd2F2ZS5jb29sZG93biA9IDE4O1xuICAgICAgdGhpcy5zY29yZSArPSAxNTA7XG4gICAgICB0aGlzLnNob2Nrd2F2ZXNDb3VudGVyZWQgKz0gMTtcbiAgICB9XG5cbiAgICB0aGlzLm1ldHJpY3MgPSBjb21wdXRlU3Rhck1ldHJpY3ModGhpcy5tZXRhbGxpY2l0eSwgdGhpcy5oeWRyb2dlblJhdGlvKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5SWduaXRlKHRoaXMubWV0cmljcy5zdGFyTWFzc1NvbGFyKTtcbiAgICB0aGlzLnNwYXduUHVsc2VSaW5nKHRoaXMubWV0cmljcy5nbG93Q29sb3JIZXgsIHRoaXMuc2ltUmFkaXVzICogMS4xNSwgMyk7XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA8PSAxICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPj0gMCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDI7XG4gICAgfVxuICAgIHRoaXMuZW1pdFNuYXBzaG90KHRydWUpO1xuICB9XG5cbiAgcHVibGljIHN0YWJpbGl6ZUNsb3VkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5U3RhYmlsaXplKCk7XG5cbiAgICB0aGlzLmNsb3VkU3RhYmlsaXR5ID0gY2xhbXAodGhpcy5jbG91ZFN0YWJpbGl0eSArIDM4LCAwLCAxMDApO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmdhc1BhcnRpY2xlcykge1xuICAgICAgcC5zY2F0dGVyVmVsICo9IDAuMjU7XG4gICAgICBwLnJhZGl1c05vcm0gPSBjbGFtcChwLnJhZGl1c05vcm0gKiAwLjksIDAuMTQsIDEuMCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2hvY2t3YXZlLmFjdGl2ZSkge1xuICAgICAgdGhpcy5zaG9ja3dhdmUuYWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnNob2Nrd2F2ZS5wcm9ncmVzcyA9IDA7XG4gICAgICB0aGlzLnNob2Nrd2F2ZS5jb29sZG93biA9IDE2ICsgTWF0aC5yYW5kb20oKSAqIDg7XG4gICAgICB0aGlzLnNob2Nrd2F2ZXNDb3VudGVyZWQgKz0gMTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTIwO1xuICAgICAgdGhpcy5zcGF3blB1bHNlUmluZygweDM4YmRmOCwgdGhpcy5zaW1SYWRpdXMgKiAxLjQ1LCA0KTtcbiAgICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcoMHhmZWYwOGEsIHRoaXMuc2ltUmFkaXVzICogMS4xLCAyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zcGF3blB1bHNlUmluZygweDM4YmRmOCwgdGhpcy5zaW1SYWRpdXMgKiAwLjk1LCAyLjUpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTbmFwc2hvdCh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VySGFiaXRhYmxlU2NhbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnc3RhcicpIHJldHVybjtcbiAgICBpZiAodGhpcy5lcG9jaEluZGV4IDwgMiAmJiAhdGhpcy5zYW5kYm94TW9kZSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNjYW5uaW5nKSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy5zY2FubmluZyA9IHRydWU7XG4gICAgdGhpcy5zY2FuUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuc2NhblJlc3VsdCA9IG51bGw7XG4gICAgdGhpcy5lbWl0U25hcHNob3QodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclNlZWROZWJ1bGEoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3N0YXInKSByZXR1cm47XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmJlZ2luU3VwZXJub3ZhKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc1dpemFyZCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5VWlDbGljaygpO1xuICAgIGlmICh0aGlzLmFjdGl2ZVdpemFyZElkKSB7XG4gICAgICB0aGlzLnNlZW5XaXphcmRzLmFkZCh0aGlzLmFjdGl2ZVdpemFyZElkKTtcbiAgICAgIHRoaXMuYWN0aXZlV2l6YXJkSWQgPSBudWxsO1xuICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIHRoaXMuZW1pdFNuYXBzaG90KHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbz8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gLTE7XG4gICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyByZXBsYXlUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAwO1xuICAgIHRoaXMuaGFzQWRqdXN0ZWRSYXRpb0luVHV0b3JpYWwgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU2hvY2t3YXZlTm93KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICduZWJ1bGEnKSByZXR1cm47XG4gICAgdGhpcy5zaG9ja3dhdmUuYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnNob2Nrd2F2ZS5wcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5zaG9ja3dhdmUuaW50ZW5zaXR5ID0gMC44NTtcbiAgICB0aGlzLnNob2Nrd2F2ZS5hbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICB0aGlzLnNob2Nrd2F2ZS53YXJuaW5nQW5ub3VuY2VkID0gdHJ1ZTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5U2hvY2t3YXZlV2FybmluZygpO1xuICAgIGlmICghdGhpcy5zZWVuV2l6YXJkcy5oYXMoJ3Nob2Nrd2F2ZScpKSB7XG4gICAgICB0aGlzLnRyaWdnZXJXaXphcmQoJ3Nob2Nrd2F2ZScsIGZhbHNlKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U25hcHNob3QodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICBwdWJsaWMgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gMSAvIDYwO1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gZHQpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlckNvc21vcygpO1xuICAgIHRoaXMuZW1pdFNuYXBzaG90KHRydWUpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IFNpbXVsYXRpb25TbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIGVwb2NoSW5kZXg6IHRoaXMuZXBvY2hJbmRleCxcbiAgICAgIHNhbmRib3hNb2RlOiB0aGlzLnNhbmRib3hNb2RlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBzdGFyc0ZvcmdlZDogdGhpcy5zdGFyc0ZvcmdlZCxcbiAgICAgIGhhYml0YWJsZVdvcmxkc0ZvdW5kOiB0aGlzLmhhYml0YWJsZVdvcmxkc0ZvdW5kLFxuICAgICAgbWV0YWxsaWNpdHk6IHRoaXMubWV0YWxsaWNpdHksXG4gICAgICB1bmxvY2tlZE1heFo6IHRoaXMuc2FuZGJveE1vZGUgPyBNQVhfWiA6IHRoaXMudW5sb2NrZWRNYXhaLFxuICAgICAgaHlkcm9nZW5SYXRpbzogdGhpcy5oeWRyb2dlblJhdGlvLFxuICAgICAgY2xvdWRTdGFiaWxpdHk6IE1hdGgucm91bmQodGhpcy5jbG91ZFN0YWJpbGl0eSksXG4gICAgICBzdGFyQWdlRnJhY3Rpb246IHRoaXMuc3RhckFnZUZyYWN0aW9uLFxuICAgICAgc2hvY2t3YXZlOiB7IC4uLnRoaXMuc2hvY2t3YXZlIH0sXG4gICAgICBtZXRyaWNzOiB7IC4uLnRoaXMubWV0cmljcyB9LFxuICAgICAgc2NhblJlc3VsdDogdGhpcy5zY2FuUmVzdWx0LFxuICAgICAgc2NhblByb2dyZXNzOiB0aGlzLnNjYW5Qcm9ncmVzcyxcbiAgICAgIHNjYW5uaW5nOiB0aGlzLnNjYW5uaW5nLFxuICAgICAgdHV0b3JpYWxTdGVwSW5kZXg6IHRoaXMudHV0b3JpYWxTdGVwSW5kZXgsXG4gICAgICBhY3RpdmVXaXphcmRJZDogdGhpcy5hY3RpdmVXaXphcmRJZCxcbiAgICAgIHNob2Nrd2F2ZXNDb3VudGVyZWQ6IHRoaXMuc2hvY2t3YXZlc0NvdW50ZXJlZCxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvID8gdGhpcy5hdWRpby5pc011dGVkKCkgOiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgLy8gLS0tLSBJbnRlcm5hbCBTaW11bGF0aW9uIExvb3AgLS0tLVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlckNvc21vcygpO1xuXG4gICAgdGhpcy5sYXN0RW1pdFRpbWUgKz0gZHQ7XG4gICAgaWYgKHRoaXMubGFzdEVtaXRUaW1lID49IDAuMTIpIHtcbiAgICAgIHRoaXMubGFzdEVtaXRUaW1lID0gMDtcbiAgICAgIHRoaXMuZW1pdFNuYXBzaG90KGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBHZW50bGUgYW1iaWVudCBwYXJ0aWNsZSBzd2lybCBldmVuIG9uIFRpdGxlIHNjcmVlblxuICAgIGNvbnN0IGNvb2xpbmdTY2FsZSA9IDEuMCAtICh0aGlzLm1ldHJpY3MuY29vbGluZ0VmZmljaWVuY3kgLyAxMDApICogMC40MjtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5nYXNQYXJ0aWNsZXMpIHtcbiAgICAgIHAuYW5nbGUgKz0gcC5hbmd1bGFyVmVsICogZHQgKiAodGhpcy5waGFzZSA9PT0gJ2NvbGxhcHNpbmcnID8gMy41IDogMS4wKTtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29sbGFwc2luZycpIHtcbiAgICAgICAgcC5yYWRpdXNOb3JtID0gTWF0aC5tYXgoMC4wMiwgcC5yYWRpdXNOb3JtIC0gZHQgKiAwLjcyKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ25lYnVsYScpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0TWF4ID0gMC4yMiArIGNvb2xpbmdTY2FsZSAqIDAuODU7XG4gICAgICAgIGlmIChwLnNjYXR0ZXJWZWwgPiAwLjAwMSkge1xuICAgICAgICAgIHAucmFkaXVzTm9ybSArPSBwLnNjYXR0ZXJWZWwgKiBkdDtcbiAgICAgICAgICBwLnNjYXR0ZXJWZWwgKj0gTWF0aC5tYXgoMCwgMSAtIGR0ICogMi4yKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBEcmlmdCBzbW9vdGhseSBiYWNrIHRvd2FyZCBjbG91ZCByYWRpdXNcbiAgICAgICAgICBpZiAocC5yYWRpdXNOb3JtID4gdGFyZ2V0TWF4KSB7XG4gICAgICAgICAgICBwLnJhZGl1c05vcm0gLT0gZHQgKiAwLjE2O1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwdWxzZSByaW5nc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnB1bHNlUmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnB1bHNlUmluZ3NbaV07XG4gICAgICByLnJhZGl1cyArPSAoci5tYXhSYWRpdXMgLSByLnJhZGl1cykgKiBNYXRoLm1pbigxLCBkdCAqIDQuNSkgKyBkdCAqIDQwO1xuICAgICAgci5hbHBoYSAtPSBkdCAqIDEuMTU7XG4gICAgICBpZiAoci5hbHBoYSA8PSAwLjAxKSB7XG4gICAgICAgIHRoaXMucHVsc2VSaW5ncy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHN1cGVybm92YSBzcGFya3NcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zdXBlcm5vdmFTcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnN1cGVybm92YVNwYXJrc1tpXTtcbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuICAgICAgcy52eCAqPSBNYXRoLm1heCgwLCAxIC0gZHQgKiAxLjIpO1xuICAgICAgcy52eSAqPSBNYXRoLm1heCgwLCAxIC0gZHQgKiAxLjIpO1xuICAgICAgcy5saWZlICs9IGR0O1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zdXBlcm5vdmFTcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE9yYml0IHNjYW5uZWQgZXhvcGxhbmV0c1xuICAgIGlmICh0aGlzLnNjYW5SZXN1bHQpIHtcbiAgICAgIGZvciAoY29uc3QgcGwgb2YgdGhpcy5zY2FuUmVzdWx0LnBsYW5ldHMpIHtcbiAgICAgICAgcGwuYW5nbGUgKz0gcGwuc3BlZWQgKiBkdCAqIDAuNjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZVdpemFyZElkKSByZXR1cm47XG5cbiAgICAvLyBDb2xsYXBzaW5nIHBoYXNlIC0+IFN0YXIgaWduaXRpb25cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2NvbGxhcHNpbmcnKSB7XG4gICAgICB0aGlzLmNvbGxhcHNlUHJvZ3Jlc3MgKz0gZHQgKiAxLjE1O1xuICAgICAgaWYgKHRoaXMuY29sbGFwc2VQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMucGhhc2UgPSAnc3Rhcic7XG4gICAgICAgIHRoaXMuc3RhckFnZUZyYWN0aW9uID0gMDtcbiAgICAgICAgdGhpcy5zdGFyc0ZvcmdlZCArPSAxO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDI1MDtcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwNCk7XG4gICAgICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcodGhpcy5tZXRyaWNzLmNvcmVDb2xvckhleCwgdGhpcy5zaW1SYWRpdXMgKiAxLjM1LCAzKTtcbiAgICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgICAgdGhpcy5lbWl0U25hcHNob3QodHJ1ZSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIFN0YXIgcGhhc2VcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3N0YXInKSB7XG4gICAgICAvLyBTaG9ydC1saXZlZCBQb3AgSUlJIHRpdGFucyBhZ2Ugbm90aWNlYWJseSBmYXN0ZXIgdGhhbiAxMCBHeXIgU3VuLWxpa2Ugc3RhcnMhXG4gICAgICBjb25zdCBhZ2VTcGVlZCA9XG4gICAgICAgIHRoaXMubWV0cmljcy5zdGFyTWFzc1NvbGFyID49IDgwXG4gICAgICAgICAgPyAwLjA2NVxuICAgICAgICAgIDogdGhpcy5tZXRyaWNzLnN0YXJNYXNzU29sYXIgPj0gMjBcbiAgICAgICAgICAgID8gMC4wMzhcbiAgICAgICAgICAgIDogdGhpcy5tZXRyaWNzLnN0YXJNYXNzU29sYXIgPj0gNVxuICAgICAgICAgICAgICA/IDAuMDJcbiAgICAgICAgICAgICAgOiAwLjAwNjtcblxuICAgICAgdGhpcy5zdGFyQWdlRnJhY3Rpb24gPSBNYXRoLm1pbigxLCB0aGlzLnN0YXJBZ2VGcmFjdGlvbiArIGR0ICogYWdlU3BlZWQpO1xuXG4gICAgICBpZiAodGhpcy5zY2FubmluZykge1xuICAgICAgICB0aGlzLnNjYW5Qcm9ncmVzcyArPSBkdCAqIDAuNzU7XG4gICAgICAgIGlmICh0aGlzLnNjYW5Qcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgdGhpcy5zY2FubmluZyA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuc2NhblByb2dyZXNzID0gMTtcbiAgICAgICAgICB0aGlzLnNjYW5SZXN1bHQgPSBydW5IYWJpdGFibGVab25lU2Nhbih0aGlzLm1ldHJpY3MpO1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTY2FuQ2hpbWUodGhpcy5zY2FuUmVzdWx0LmlzSGFiaXRhYmxlKTtcbiAgICAgICAgICB0aGlzLnNjb3JlICs9IHRoaXMuc2NhblJlc3VsdC5pc0hhYml0YWJsZSA/IDUwMCA6IDE4MDtcbiAgICAgICAgICBpZiAodGhpcy5zY2FuUmVzdWx0LmlzSGFiaXRhYmxlKSB7XG4gICAgICAgICAgICB0aGlzLmhhYml0YWJsZVdvcmxkc0ZvdW5kICs9IDE7XG4gICAgICAgICAgICBpZiAodGhpcy5lcG9jaEluZGV4ID09PSBFUE9DSFMubGVuZ3RoIC0gMSAmJiAhdGhpcy5zYW5kYm94TW9kZSkge1xuICAgICAgICAgICAgICB0aGlzLnNhbmRib3hNb2RlID0gdHJ1ZTtcbiAgICAgICAgICAgICAgdGhpcy51bmxvY2tlZE1heFogPSBNQVhfWjtcbiAgICAgICAgICAgICAgdGhpcy5hdWRpbz8ucGxheUVwb2NoVW5sb2NrKCk7XG4gICAgICAgICAgICAgIHRoaXMudHJpZ2dlcldpemFyZCgnbWlzc2lvbl9jb21wbGV0ZScsIGZhbHNlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgICAgICB0aGlzLmVtaXRTbmFwc2hvdCh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBNYXNzaXZlIFBvcHVsYXRpb24gSUlJIHN0YXJzIGF1dG8tZGV0b25hdGUgd2hlbiBhZ2UgcmVhY2hlcyAxMDAlXG4gICAgICBpZiAodGhpcy5zdGFyQWdlRnJhY3Rpb24gPj0gMSAmJiB0aGlzLm1ldHJpY3Muc3Rhck1hc3NTb2xhciA+PSAyNSkge1xuICAgICAgICB0aGlzLmJlZ2luU3VwZXJub3ZhKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU3VwZXJub3ZhIHNlZWRpbmcgcGhhc2VcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3N1cGVybm92YScpIHtcbiAgICAgIHRoaXMuc3VwZXJub3ZhVGltZXIgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5zdXBlcm5vdmFUaW1lciA+PSAxLjU1KSB7XG4gICAgICAgIHRoaXMuZmluaXNoU3VwZXJub3ZhQW5kUmV0dXJuVG9OZWJ1bGEoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBOZWJ1bGEgcGhhc2U6IFNob2Nrd2F2ZSBkaXNydXB0aW9ucyAoZW5hYmxlZCBhZnRlciBmaXJzdCBzdGFyIG9yIGFmdGVyIHR1dG9yaWFsIHN0ZXAgMilcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ25lYnVsYScgJiYgKHRoaXMuZXBvY2hJbmRleCA+PSAxIHx8IHRoaXMuc3RhcnNGb3JnZWQgPj0gMSkpIHtcbiAgICAgIGlmICghdGhpcy5zaG9ja3dhdmUuYWN0aXZlKSB7XG4gICAgICAgIHRoaXMuc2hvY2t3YXZlLmNvb2xkb3duIC09IGR0O1xuICAgICAgICAvLyBTbG93bHkgcmVjb3ZlciBzdGFiaWxpdHkgd2hlbiBjYWxtXG4gICAgICAgIHRoaXMuY2xvdWRTdGFiaWxpdHkgPSBjbGFtcCh0aGlzLmNsb3VkU3RhYmlsaXR5ICsgZHQgKiAyLjUsIDAsIDEwMCk7XG4gICAgICAgIGlmICh0aGlzLnNob2Nrd2F2ZS5jb29sZG93biA8PSAwKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyU2hvY2t3YXZlTm93KCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2hvY2t3YXZlLnByb2dyZXNzICs9IGR0ICogMC4yMjtcbiAgICAgICAgaWYgKHRoaXMuc2hvY2t3YXZlLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICAvLyBTaG9ja3dhdmUgaW1wYWN0cyB0aGUgdW5pZ25pdGVkIG5lYnVsYSFcbiAgICAgICAgICB0aGlzLnNob2Nrd2F2ZS5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnNob2Nrd2F2ZS5wcm9ncmVzcyA9IDA7XG4gICAgICAgICAgdGhpcy5zaG9ja3dhdmUuY29vbGRvd24gPSAxNiArIE1hdGgucmFuZG9tKCkgKiA4O1xuICAgICAgICAgIHRoaXMuY2xvdWRTdGFiaWxpdHkgPSBjbGFtcCh0aGlzLmNsb3VkU3RhYmlsaXR5IC0gMzIsIDEwLCAxMDApO1xuICAgICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDIyMCwgMC4wMDYpO1xuICAgICAgICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcoMHgwZWE1ZTksIHRoaXMuc2ltUmFkaXVzICogMS40LCAzLjUpO1xuICAgICAgICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmdhc1BhcnRpY2xlcykge1xuICAgICAgICAgICAgcC5zY2F0dGVyVmVsID0gMC40ICsgTWF0aC5yYW5kb20oKSAqIDAuNjU7XG4gICAgICAgICAgfVxuICAgICAgICAgIHRoaXMuZW1pdFNuYXBzaG90KHRydWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiZWdpblN1cGVybm92YSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ3N1cGVybm92YSc7XG4gICAgdGhpcy5zdXBlcm5vdmFUaW1lciA9IDA7XG4gICAgdGhpcy5zY2FubmluZyA9IGZhbHNlO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlTdXBlcm5vdmEoKTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzMjAsIDAuMDA5KTtcblxuICAgIHRoaXMuc3Bhd25QdWxzZVJpbmcoMHhmZmZmZmYsIHRoaXMuc2ltUmFkaXVzICogMS43LCA1KTtcbiAgICB0aGlzLnNwYXduUHVsc2VSaW5nKDB4MzhiZGY4LCB0aGlzLnNpbVJhZGl1cyAqIDEuNSwgMy41KTtcbiAgICB0aGlzLnNwYXduUHVsc2VSaW5nKDB4ZmJiZjI0LCB0aGlzLnNpbVJhZGl1cyAqIDEuMjUsIDIuNSk7XG5cbiAgICAvLyBCdXJzdCBoZWF2eS1lbGVtZW50IHNlZWRpbmcgc3BhcmtzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NTsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMjEwO1xuICAgICAgdGhpcy5zdXBlcm5vdmFTcGFya3MucHVzaCh7XG4gICAgICAgIHg6IHRoaXMuY2VudGVyWCxcbiAgICAgICAgeTogdGhpcy5jZW50ZXJZLFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMS4wICsgTWF0aC5yYW5kb20oKSAqIDAuNyxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gMHhmYmJmMjQgOiBpICUgMyA9PT0gMSA/IDB4MzhiZGY4IDogMHhlMGYyZmUsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgfSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFNuYXBzaG90KHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hTdXBlcm5vdmFBbmRSZXR1cm5Ub05lYnVsYSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ25lYnVsYSc7XG4gICAgdGhpcy5zdGFyQWdlRnJhY3Rpb24gPSAwO1xuICAgIHRoaXMuY2xvdWRTdGFiaWxpdHkgPSAxMDA7XG4gICAgdGhpcy5zY2FuUmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLnNjYW5uaW5nID0gZmFsc2U7XG5cbiAgICAvLyBSZXNldCBnYXMgcGFydGljbGVzIHNtb290aGx5XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuZ2FzUGFydGljbGVzKSB7XG4gICAgICBwLnJhZGl1c05vcm0gPSAwLjE2ICsgTWF0aC5wb3coTWF0aC5yYW5kb20oKSwgMC43MikgKiAwLjg4O1xuICAgICAgcC5zY2F0dGVyVmVsID0gMDtcbiAgICB9XG5cbiAgICAvLyBTZWVkIGhlYXZ5IGVsZW1lbnRzICYgY2hlY2sgZXBvY2ggcHJvZ3Jlc3Npb25cbiAgICBjb25zdCBjdXJyZW50RXBvY2ggPSBFUE9DSFNbdGhpcy5lcG9jaEluZGV4XTtcbiAgICBjb25zdCBtZXRSZXF1aXJlbWVudHMgPVxuICAgICAgdGhpcy5tZXRyaWNzLm1ldGFsbGljaXR5ID49IGN1cnJlbnRFcG9jaC50YXJnZXRNaW5aIC0gMC4wMDAxICYmXG4gICAgICB0aGlzLm1ldHJpY3Muc3Rhck1hc3NTb2xhciA8PSBjdXJyZW50RXBvY2gudGFyZ2V0TWF4TWFzc1NvbGFyICsgMC41ICYmXG4gICAgICAoIWN1cnJlbnRFcG9jaC5yZXF1aXJlU2NhbiB8fCB0aGlzLnNjYW5SZXN1bHQgIT09IG51bGwgfHwgdGhpcy5lcG9jaEluZGV4ID09PSAyKTtcblxuICAgIHRoaXMuc2NvcmUgKz0gMzAwO1xuXG4gICAgaWYgKHRoaXMuZXBvY2hJbmRleCA8IEVQT0NIUy5sZW5ndGggLSAxICYmIG1ldFJlcXVpcmVtZW50cykge1xuICAgICAgdGhpcy5lcG9jaEluZGV4ICs9IDE7XG4gICAgICBjb25zdCBuZXh0RXBvY2ggPSBFUE9DSFNbdGhpcy5lcG9jaEluZGV4XTtcbiAgICAgIHRoaXMudW5sb2NrZWRNYXhaID0gTWF0aC5tYXgodGhpcy51bmxvY2tlZE1heFosIG5leHRFcG9jaC5tYXhNZXRhbGxpY2l0eVopO1xuICAgICAgdGhpcy5hdWRpbz8ucGxheUVwb2NoVW5sb2NrKCk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9PT0gMikge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gMztcbiAgICAgIH1cbiAgICAgIHRoaXMudHJpZ2dlcldpemFyZChuZXh0RXBvY2gud2l6YXJkSWQsIGZhbHNlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU3RpbGwgcmFpc2UgdW5sb2NrZWRNYXhaIGdlbnRseSB1cCB0byBjdXJyZW50IGVwb2NoIGNhcFxuICAgICAgdGhpcy51bmxvY2tlZE1heFogPSBNYXRoLm1pbihcbiAgICAgICAgTUFYX1osXG4gICAgICAgIE1hdGgubWF4KHRoaXMudW5sb2NrZWRNYXhaLCBjdXJyZW50RXBvY2gubWF4TWV0YWxsaWNpdHlaKVxuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIHRoaXMuZW1pdFNuYXBzaG90KHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyV2l6YXJkKHdpemFyZElkOiBzdHJpbmcsIGZvcmNlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCFmb3JjZSAmJiB0aGlzLnNlZW5XaXphcmRzLmhhcyh3aXphcmRJZCkpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZVdpemFyZElkID0gd2l6YXJkSWQ7XG4gICAgdGhpcy5lbWl0U25hcHNob3QodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduUHVsc2VSaW5nKGNvbG9yOiBudW1iZXIsIG1heFJhZGl1czogbnVtYmVyLCBsaW5lV2lkdGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHVsc2VSaW5ncy5wdXNoKHtcbiAgICAgIHJhZGl1czogMTYsXG4gICAgICBtYXhSYWRpdXMsXG4gICAgICBhbHBoYTogMC45NSxcbiAgICAgIGNvbG9yLFxuICAgICAgbGluZVdpZHRoLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50U2F2ZSA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoZXN0RXBvY2g6IE1hdGgubWF4KHRoaXMuY3VycmVudFNhdmUuaGlnaGVzdEVwb2NoLCB0aGlzLmVwb2NoSW5kZXgpLFxuICAgICAgdW5sb2NrZWRNYXhaOiBNYXRoLm1heCh0aGlzLmN1cnJlbnRTYXZlLnVubG9ja2VkTWF4WiwgdGhpcy51bmxvY2tlZE1heFopLFxuICAgICAgc3RhcnNGb3JnZWQ6IE1hdGgubWF4KHRoaXMuY3VycmVudFNhdmUuc3RhcnNGb3JnZWQsIHRoaXMuc3RhcnNGb3JnZWQpLFxuICAgICAgaGFiaXRhYmxlV29ybGRzRm91bmQ6IE1hdGgubWF4KFxuICAgICAgICB0aGlzLmN1cnJlbnRTYXZlLmhhYml0YWJsZVdvcmxkc0ZvdW5kLFxuICAgICAgICB0aGlzLmhhYml0YWJsZVdvcmxkc0ZvdW5kXG4gICAgICApLFxuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLmN1cnJlbnRTYXZlLmJlc3RTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBzZWVuV2l6YXJkczogQXJyYXkuZnJvbSh0aGlzLnNlZW5XaXphcmRzKSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiB0aGlzLnR1dG9yaWFsQ29tcGxldGVkLFxuICAgIH07XG4gICAgdGhpcy5vblBlcnNpc3RDYWxsYmFjaz8uKHRoaXMuY3VycmVudFNhdmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U25hcHNob3QoZm9yY2U6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB2b2lkIGZvcmNlO1xuICAgIHRoaXMuZXZlbnRzQnVzLmVtaXQoJ3N0YXRlX3VwZGF0ZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICAvLyAtLS0tIFJhZGlhbnQgVmVjdG9yIENvc21vcyBSZW5kZXJlciAtLS0tXG5cbiAgcHJpdmF0ZSByZW5kZXJDb3Ntb3MoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2Z4O1xuICAgIGNvbnN0IG9nID0gdGhpcy5vdmVybGF5R2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBvZy5jbGVhcigpO1xuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IGN4ID0gdGhpcy5jZW50ZXJYO1xuICAgIGNvbnN0IGN5ID0gdGhpcy5jZW50ZXJZO1xuICAgIGNvbnN0IFIgPSB0aGlzLnNpbVJhZGl1cztcblxuICAgIC8vIDEuIFR3aW5rbGluZyBiYWNrZ3JvdW5kIHZlY3RvciBzdGFyc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLmJnU3RhcnMpIHtcbiAgICAgIGNvbnN0IGEgPSAwLjI1ICsgMC41NSAqICgwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiBzLnR3aW5rbGVTcGVlZCArIHMudHdpbmtsZVBoYXNlKSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGUwZjJmZSwgYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocy54Tm9ybSAqIHcsIHMueU5vcm0gKiBoLCBzLnNpemUpO1xuICAgIH1cblxuICAgIC8vIDIuIEFzdHJvcGh5c2ljcyBjb29yZGluYXRlIHJldGljbGUgcmluZ3NcbiAgICBnLmxpbmVTdHlsZSgxLCAweDM4YmRmOCwgMC4xMyk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBSICogMC40NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBSICogMC44NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBSICogMS4yMik7XG5cbiAgICAvLyBTdWJ0bGUgY3Jvc3NoYWlycyAmIGRlZ3JlZSB0aWNrc1xuICAgIGcubGluZVN0eWxlKDEsIDB4N2RkM2ZjLCAwLjEpO1xuICAgIGcubGluZUJldHdlZW4oY3ggLSBSICogMS4zMiwgY3ksIGN4ICsgUiAqIDEuMzIsIGN5KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGN4LCBjeSAtIFIgKiAxLjMyLCBjeCwgY3kgKyBSICogMS4zMik7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChpIC8gMTIpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCByMSA9IFIgKiAxLjE4O1xuICAgICAgY29uc3QgcjIgPSBSICogMS4yNTtcbiAgICAgIGcubGluZVN0eWxlKDEuMiwgMHgzOGJkZjgsIDAuMjIpO1xuICAgICAgZy5saW5lQmV0d2VlbihcbiAgICAgICAgY3ggKyBNYXRoLmNvcyhhbmcpICogcjEsXG4gICAgICAgIGN5ICsgTWF0aC5zaW4oYW5nKSAqIHIxLFxuICAgICAgICBjeCArIE1hdGguY29zKGFuZykgKiByMixcbiAgICAgICAgY3kgKyBNYXRoLnNpbihhbmcpICogcjJcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gMy4gTmVidWxhIGdhcyBwYXJ0aWNsZXMgKHZpc2libGUgZHVyaW5nIG5lYnVsYSAmIGNvbGxhcHNpbmcpXG4gICAgY29uc3QgbWV0YWxWaXNGcmFjID0gY2xhbXAodGhpcy5tZXRhbGxpY2l0eSAvIE1BWF9aLCAwLCAxKTtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ25lYnVsYScgfHwgdGhpcy5waGFzZSA9PT0gJ2NvbGxhcHNpbmcnKSB7XG4gICAgICBjb25zdCBjbG91ZENvbXByZXNzaW9uID0gMS4wIC0gKHRoaXMubWV0cmljcy5jb29saW5nRWZmaWNpZW5jeSAvIDEwMCkgKiAwLjM0O1xuICAgICAgY29uc3QgdmlzdWFsQ2xvdWRSID0gUiAqICgwLjcyICsgY2xvdWRDb21wcmVzc2lvbiAqIDAuMzQpO1xuXG4gICAgICB0aGlzLm5lYnVsYUdsb3c/LnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLm5lYnVsYUdsb3c/LnNldFRpbnQodGhpcy5tZXRyaWNzLmdsb3dDb2xvckhleCk7XG4gICAgICBjb25zdCBnbG93U2NhbGUgPSAodmlzdWFsQ2xvdWRSICogMi41KSAvIDI1NjtcbiAgICAgIHRoaXMubmVidWxhR2xvdz8uc2V0U2NhbGUoZ2xvd1NjYWxlKTtcbiAgICAgIHRoaXMubmVidWxhR2xvdz8uc2V0QWxwaGEoMC4yOCArIDAuMDYgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjIpKTtcblxuICAgICAgdGhpcy5zdGFyQ29yZUdsb3c/LnNldEFscGhhKHRoaXMucGhhc2UgPT09ICdjb2xsYXBzaW5nJyA/IHRoaXMuY29sbGFwc2VQcm9ncmVzcyAqIDAuOSA6IDApO1xuICAgICAgdGhpcy5zdGFySGFsb0dsb3c/LnNldEFscGhhKDApO1xuXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZ2FzUGFydGljbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmdhc1BhcnRpY2xlc1tpXTtcbiAgICAgICAgLy8gU2hvdyBnb2xkZW4vdmlvbGV0IG1ldGFsIGR1c3Qgc3BlY2tzIHByb3BvcnRpb25hbGx5IHRvIFpcbiAgICAgICAgaWYgKHAua2luZCA9PT0gJ21ldGFsJyAmJiBpIC8gdGhpcy5nYXNQYXJ0aWNsZXMubGVuZ3RoID4gbWV0YWxWaXNGcmFjICogMS4xNSkge1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHdvYmJsZSA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEuOCArIHAucmFkaWFsSml0dGVyKSAqIDY7XG4gICAgICAgIGNvbnN0IHJhZCA9IHAucmFkaXVzTm9ybSAqIHZpc3VhbENsb3VkUiArIHdvYmJsZTtcbiAgICAgICAgY29uc3QgcHggPSBjeCArIE1hdGguY29zKHAuYW5nbGUpICogcmFkO1xuICAgICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4ocC5hbmdsZSkgKiByYWQgKiAwLjg4O1xuXG4gICAgICAgIGNvbnN0IGNvbG9yID1cbiAgICAgICAgICBwLmtpbmQgPT09ICdtZXRhbCdcbiAgICAgICAgICAgID8gMHhmYmJmMjRcbiAgICAgICAgICAgIDogcC5raW5kID09PSAnSGUnXG4gICAgICAgICAgICAgID8gMHhlMGYyZmVcbiAgICAgICAgICAgICAgOiAweDM4YmRmODtcbiAgICAgICAgZy5maWxsU3R5bGUoY29sb3IsIHAuYWxwaGEpO1xuICAgICAgICBnLmZpbGxDaXJjbGUocHgsIHB5LCBwLnNpemUpO1xuICAgICAgfVxuXG4gICAgICAvLyBJbm5lciBwcm90by1jb3JlIGNvbmRlbnNhdGlvbiBnbG93XG4gICAgICBjb25zdCBjb3JlUiA9IHRoaXMucGhhc2UgPT09ICdjb2xsYXBzaW5nJyA/IDE0ICsgdGhpcy5jb2xsYXBzZVByb2dyZXNzICogMjYgOiAxMCArICgxIC0gY2xvdWRDb21wcmVzc2lvbikgKiAxNDtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZTBmMmZlLCAwLjM1KTtcbiAgICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIGNvcmVSKTtcbiAgICB9XG5cbiAgICAvLyA0LiBGb3JtZWQgU3RhciAmIEFuaW1hdGVkIFJhZGlhbnQgQ29yb25hXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdzdGFyJykge1xuICAgICAgdGhpcy5uZWJ1bGFHbG93Py5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgICAgLy8gVmlzdWFsIHJhZGl1cyByZWZsZWN0cyBzdGFyIG1hc3M6IH4yMDAgTV9zdW4gQmx1ZSBUaXRhbiBpcyBtYXNzaXZlOyAxIE1fc3VuIGlzIGNvbXBhY3QgJiBjb3p5XG4gICAgICBjb25zdCBtYXNzTm9ybSA9IGNsYW1wKE1hdGgubG9nMTAoTWF0aC5tYXgoMC44LCB0aGlzLm1ldHJpY3Muc3Rhck1hc3NTb2xhcikpIC8gMi4zNSwgMC4wNSwgMSk7XG4gICAgICBjb25zdCBzdGFyUiA9IFIgKiAoMC4xNiArIG1hc3NOb3JtICogMC4zNCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyAwLjAyNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqICh0aGlzLm1ldHJpY3Muc3Rhck1hc3NTb2xhciA+IDQwID8gNi41IDogMi42KSk7XG4gICAgICBjb25zdCBkcmF3UiA9IHN0YXJSICogcHVsc2U7XG5cbiAgICAgIC8vIEhhbG8gKyBDb3JlIGFkZGl0aXZlIGdsb3dzXG4gICAgICB0aGlzLnN0YXJIYWxvR2xvdz8uc2V0VGludCh0aGlzLm1ldHJpY3MuZ2xvd0NvbG9ySGV4KTtcbiAgICAgIHRoaXMuc3RhckhhbG9HbG93Py5zZXRTY2FsZSgoZHJhd1IgKiA1LjIpIC8gMjU2KTtcbiAgICAgIHRoaXMuc3RhckhhbG9HbG93Py5zZXRBbHBoYSgwLjU4ICsgMC4wOCAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDMuMSkpO1xuXG4gICAgICB0aGlzLnN0YXJDb3JlR2xvdz8uc2V0VGludCh0aGlzLm1ldHJpY3MuY29yZUNvbG9ySGV4KTtcbiAgICAgIHRoaXMuc3RhckNvcmVHbG93Py5zZXRTY2FsZSgoZHJhd1IgKiAyLjcpIC8gMjU2KTtcbiAgICAgIHRoaXMuc3RhckNvcmVHbG93Py5zZXRBbHBoYSgwLjkyKTtcblxuICAgICAgLy8gUmFkaWFudCBzdGFyYnVyc3Qgc3Bpa2VzIGZvciBlbGVjdHJpYy13aGl0ZS1ibHVlIHZlY3RvciBhZXN0aGV0aWNcbiAgICAgIGNvbnN0IHNwaWtlTGVuID0gZHJhd1IgKiAoMS44ICsgbWFzc05vcm0gKiAwLjg1KTtcbiAgICAgIGcubGluZVN0eWxlKDIuMiwgdGhpcy5tZXRyaWNzLmNvcmVDb2xvckhleCwgMC41NSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGN4IC0gc3Bpa2VMZW4sIGN5LCBjeCArIHNwaWtlTGVuLCBjeSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGN4LCBjeSAtIHNwaWtlTGVuLCBjeCwgY3kgKyBzcGlrZUxlbik7XG4gICAgICBnLmxpbmVTdHlsZSgxLjQsIHRoaXMubWV0cmljcy5nbG93Q29sb3JIZXgsIDAuMzUpO1xuICAgICAgY29uc3QgZGlhZyA9IHNwaWtlTGVuICogMC42MjtcbiAgICAgIGcubGluZUJldHdlZW4oY3ggLSBkaWFnLCBjeSAtIGRpYWcsIGN4ICsgZGlhZywgY3kgKyBkaWFnKTtcbiAgICAgIGcubGluZUJldHdlZW4oY3ggLSBkaWFnLCBjeSArIGRpYWcsIGN4ICsgZGlhZywgY3kgLSBkaWFnKTtcblxuICAgICAgLy8gTGF5ZXJlZCBwbGFzbWEgcmluZ3NcbiAgICAgIGcuZmlsbFN0eWxlKHRoaXMubWV0cmljcy5nbG93Q29sb3JIZXgsIDAuMzIpO1xuICAgICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgZHJhd1IgKiAxLjE4KTtcbiAgICAgIGcuZmlsbFN0eWxlKHRoaXMubWV0cmljcy5jb3JlQ29sb3JIZXgsIDAuOTYpO1xuICAgICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgZHJhd1IpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuODUpO1xuICAgICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgZHJhd1IgKiAwLjcyKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgY29yb25hbCBwcm9taW5lbmNlIGFyY3NcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHN0YXJ0QSA9IHRoaXMuc2ltVGltZSAqICgwLjU1ICsgaSAqIDAuMTIpICsgaSAqIDEuNTc7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIHRoaXMubWV0cmljcy5nbG93Q29sb3JIZXgsIDAuNTUpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLmFyYyhjeCwgY3ksIGRyYXdSICogKDEuMDggKyBpICogMC4wNSksIHN0YXJ0QSwgc3RhcnRBICsgMC44NSwgZmFsc2UpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBTdXBlcm5vdmEgU2VlZGluZyBGbGFzaCAmIFNwYXJrc1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnc3VwZXJub3ZhJykge1xuICAgICAgY29uc3QgZmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIDEgLSB0aGlzLnN1cGVybm92YVRpbWVyICogMS4xKTtcbiAgICAgIHRoaXMuc3RhckhhbG9HbG93Py5zZXRUaW50KDB4MzhiZGY4KTtcbiAgICAgIHRoaXMuc3RhckhhbG9HbG93Py5zZXRTY2FsZSgoUiAqICgxLjUgKyB0aGlzLnN1cGVybm92YVRpbWVyICogMy41KSkgLyAyNTYpO1xuICAgICAgdGhpcy5zdGFySGFsb0dsb3c/LnNldEFscGhhKGZsYXNoQWxwaGEgKiAwLjg1KTtcbiAgICAgIHRoaXMuc3RhckNvcmVHbG93Py5zZXRBbHBoYShmbGFzaEFscGhhKTtcblxuICAgICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3VwZXJub3ZhU3BhcmtzKSB7XG4gICAgICAgIGNvbnN0IGEgPSBNYXRoLm1heCgwLCAxIC0gcy5saWZlIC8gcy5tYXhMaWZlKTtcbiAgICAgICAgb2cuZmlsbFN0eWxlKHMuY29sb3IsIGEpO1xuICAgICAgICBvZy5maWxsQ2lyY2xlKHMueCwgcy55LCBzLnNpemUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDYuIEhhYml0YWJsZSBab25lIFJhZGFyIFN3ZWVwICYgT3JiaXRhbCBCYW5kc1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnc3RhcicgJiYgKHRoaXMuc2Nhbm5pbmcgfHwgdGhpcy5zY2FuUmVzdWx0KSkge1xuICAgICAgY29uc3QgaHpJbm5lclIgPSBSICogMC41NDtcbiAgICAgIGNvbnN0IGh6T3V0ZXJSID0gUiAqIDAuNzY7XG5cbiAgICAgIGlmICh0aGlzLnNjYW5uaW5nKSB7XG4gICAgICAgIGNvbnN0IHN3ZWVwQW5nbGUgPSB0aGlzLnNjYW5Qcm9ncmVzcyAqIE1hdGguUEkgKiAyIC0gTWF0aC5QSSAvIDI7XG4gICAgICAgIG9nLmZpbGxTdHlsZSgweDIyZDNlZSwgMC4xNCk7XG4gICAgICAgIG9nLnNsaWNlKGN4LCBjeSwgUiAqIDEuMTUsIHN3ZWVwQW5nbGUgLSAwLjU1LCBzd2VlcEFuZ2xlLCBmYWxzZSk7XG4gICAgICAgIG9nLmZpbGxQYXRoKCk7XG4gICAgICAgIG9nLmxpbmVTdHlsZSgyLjUsIDB4MzhiZGY4LCAwLjkpO1xuICAgICAgICBvZy5saW5lQmV0d2VlbihcbiAgICAgICAgICBjeCxcbiAgICAgICAgICBjeSxcbiAgICAgICAgICBjeCArIE1hdGguY29zKHN3ZWVwQW5nbGUpICogUiAqIDEuMTUsXG4gICAgICAgICAgY3kgKyBNYXRoLnNpbihzd2VlcEFuZ2xlKSAqIFIgKiAxLjE1XG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjYW5SZXN1bHQpIHtcbiAgICAgICAgY29uc3QgaHpDb2xvciA9IHRoaXMuc2NhblJlc3VsdC5pc0hhYml0YWJsZSA/IDB4MzRkMzk5IDogMHgzOGJkZjg7XG4gICAgICAgIC8vIElubmVyIHNjb3JjaGVkIG9yYml0IHJpbmdcbiAgICAgICAgb2cubGluZVN0eWxlKDEuNCwgMHhmOTczMTYsIDAuNCk7XG4gICAgICAgIG9nLnN0cm9rZUNpcmNsZShjeCwgY3ksIFIgKiAwLjM0KTtcblxuICAgICAgICAvLyBHbG93aW5nIEhhYml0YWJsZSAoXCJHb2xkaWxvY2tzXCIpIFpvbmUgYmFuZFxuICAgICAgICBvZy5saW5lU3R5bGUoaHpPdXRlclIgLSBoeklubmVyUiwgaHpDb2xvciwgdGhpcy5zY2FuUmVzdWx0LmlzSGFiaXRhYmxlID8gMC4xOCA6IDAuMDkpO1xuICAgICAgICBvZy5zdHJva2VDaXJjbGUoY3gsIGN5LCAoaHpJbm5lclIgKyBoek91dGVyUikgKiAwLjUpO1xuICAgICAgICBvZy5saW5lU3R5bGUoMS44LCBoekNvbG9yLCAwLjc1KTtcbiAgICAgICAgb2cuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgaHpJbm5lclIpO1xuICAgICAgICBvZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBoek91dGVyUik7XG5cbiAgICAgICAgLy8gT3V0ZXIgZnJvemVuIG9yYml0IHJpbmdcbiAgICAgICAgb2cubGluZVN0eWxlKDEuMiwgMHg5M2M1ZmQsIDAuMzUpO1xuICAgICAgICBvZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBSICogMC44OCk7XG5cbiAgICAgICAgLy8gT3JiaXRpbmcgZXhvcGxhbmV0IGNhbmRpZGF0ZXNcbiAgICAgICAgZm9yIChjb25zdCBwbCBvZiB0aGlzLnNjYW5SZXN1bHQucGxhbmV0cykge1xuICAgICAgICAgIGNvbnN0IG9yYml0UiA9IFIgKiBwbC5vcmJpdFJhZGl1c05vcm07XG4gICAgICAgICAgY29uc3QgcHggPSBjeCArIE1hdGguY29zKHBsLmFuZ2xlKSAqIG9yYml0UjtcbiAgICAgICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4ocGwuYW5nbGUpICogb3JiaXRSO1xuICAgICAgICAgIGNvbnN0IHBDb2xvciA9XG4gICAgICAgICAgICBwbC50eXBlID09PSAnVGVtcGVyYXRlIFJvY2t5J1xuICAgICAgICAgICAgICA/IDB4MzRkMzk5XG4gICAgICAgICAgICAgIDogcGwudHlwZSA9PT0gJ1Njb3JjaGVkIFJvY2snXG4gICAgICAgICAgICAgICAgPyAweGZiOTIzY1xuICAgICAgICAgICAgICAgIDogcGwudHlwZSA9PT0gJ0Zyb3plbiBXb3JsZCdcbiAgICAgICAgICAgICAgICAgID8gMHg5M2M1ZmRcbiAgICAgICAgICAgICAgICAgIDogMHhjMDg0ZmM7XG4gICAgICAgICAgb2cuZmlsbFN0eWxlKHBDb2xvciwgMC4zMik7XG4gICAgICAgICAgb2cuZmlsbENpcmNsZShweCwgcHksIHBsLmluSGFiaXRhYmxlWm9uZSA/IDExIDogOCk7XG4gICAgICAgICAgb2cuZmlsbFN0eWxlKHBDb2xvciwgMSk7XG4gICAgICAgICAgb2cuZmlsbENpcmNsZShweCwgcHksIHBsLmluSGFiaXRhYmxlWm9uZSA/IDUuNSA6IDQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNy4gRWxlY3RyaWMtQmx1ZSBTaG9ja3dhdmUgUmlwcGxlIERpc3RvcnRpb25zIVxuICAgIGlmICh0aGlzLnNob2Nrd2F2ZS5hY3RpdmUpIHtcbiAgICAgIGNvbnN0IGRpc3RGcm9tQ2VudGVyID0gUiAqICgxLjg1IC0gdGhpcy5zaG9ja3dhdmUucHJvZ3Jlc3MgKiAxLjQ1KTtcbiAgICAgIGNvbnN0IHdhdmVBbmdsZSA9IHRoaXMuc2hvY2t3YXZlLmFuZ2xlO1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCAzOyBrKyspIHtcbiAgICAgICAgY29uc3QgcmluZ1IgPSBNYXRoLm1heCgyMCwgZGlzdEZyb21DZW50ZXIgKyBrICogMTgpO1xuICAgICAgICBjb25zdCByaXBwbGVXb2JibGUgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxNiArIGsgKiAyKSAqIDM7XG4gICAgICAgIG9nLmxpbmVTdHlsZSgzLjIgLSBrICogMC43LCBrID09PSAwID8gMHhlMGYyZmUgOiAweDBlYTVlOSwgMC45IC0gayAqIDAuMjQpO1xuICAgICAgICBvZy5iZWdpblBhdGgoKTtcbiAgICAgICAgb2cuYXJjKFxuICAgICAgICAgIGN4LFxuICAgICAgICAgIGN5LFxuICAgICAgICAgIHJpbmdSICsgcmlwcGxlV29iYmxlLFxuICAgICAgICAgIHdhdmVBbmdsZSAtIDAuODUsXG4gICAgICAgICAgd2F2ZUFuZ2xlICsgMC44NSxcbiAgICAgICAgICBmYWxzZVxuICAgICAgICApO1xuICAgICAgICBvZy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgICAvLyBTdWJ0bGUgZnVsbC1wZXJpbWV0ZXIgZWxlY3RyaWMgZGlzdG9ydGlvbiBzaGltbWVyXG4gICAgICBvZy5saW5lU3R5bGUoMS41LCAweDM4YmRmOCwgMC4zICsgMC4yNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDE0KSk7XG4gICAgICBvZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBNYXRoLm1heCgyNCwgZGlzdEZyb21DZW50ZXIpKTtcbiAgICB9XG5cbiAgICAvLyA4LiBFeHBhbmRpbmcgUHVsc2UgUmluZ3MgKFN0YWJpbGl6ZSAvIElnbml0aW9uIC8gU3VwZXJub3ZhKVxuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnB1bHNlUmluZ3MpIHtcbiAgICAgIG9nLmxpbmVTdHlsZShyLmxpbmVXaWR0aCwgci5jb2xvciwgTWF0aC5tYXgoMCwgci5hbHBoYSkpO1xuICAgICAgb2cuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgci5yYWRpdXMpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB7IEV4b3BsYW5ldENhbmRpZGF0ZSwgSGFiaXRhYmxlU2NhblJlc3VsdCwgU3Rhck1ldHJpY3MgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE1JTl9aID0gMC4wO1xuZXhwb3J0IGNvbnN0IE1BWF9aID0gMC4wMjtcbmV4cG9ydCBjb25zdCBNSU5fSCA9IDAuNjA7XG5leHBvcnQgY29uc3QgTUFYX0ggPSAwLjg1O1xuXG5leHBvcnQgZnVuY3Rpb24gY2xhbXAodmFsOiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChtaW4sIE1hdGgubWluKG1heCwgdmFsKSk7XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgcGh5c2ljYWxseSBpbnNwaXJlZCBwcmltb3JkaWFsLXRvLXNvbGFyIHN0YXIgZm9ybWF0aW9uIG1ldHJpY3MuXG4gKiAtIEF0IFogPSAwIChwcmlzdGluZSBCaWcgQmFuZyBnYXMpLCBvbmx5IG1vbGVjdWxhciBIMiBjb29saW5nIGV4aXN0czogY2xvdWRzIHN0YXkgfjMwMCBLXG4gKiAgIGFuZCBjb2xsYXBzZSBpbnRvIH4yMDAgTV9zdW4gUG9wdWxhdGlvbiBJSUkgYmx1ZSBoeXBlcmdpYW50cyB0aGF0IGJ1cm4gb3V0IGluIH4yLjIgTXlyLlxuICogLSBBcyBaIHJpc2VzIHRvd2FyZCBTb2xhciBtZXRhbGxpY2l0eSAoWiA9IDAuMDIpLCBDYXJib24vT3h5Z2VuIGZpbmUtc3RydWN0dXJlIGxpbmVzIGFuZFxuICogICBjb3NtaWMgZHVzdCByYWRpYXRlIGhlYXQgYXdheSByYXBpZGx5ICh+MTIgSyBjbG91ZHMpLCBkcm9wcGluZyB0eXBpY2FsIHN0YXIgbWFzcyBzbW9vdGhseVxuICogICBkb3duIHRvIH4xLjAgTV9zdW4gbG9uZy1saXZlZCBHLXR5cGUgU3VuLWxpa2Ugc3RhcnMhXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlU3Rhck1ldHJpY3MobWV0YWxsaWNpdHlJbnB1dDogbnVtYmVyLCBoeWRyb2dlbklucHV0OiBudW1iZXIpOiBTdGFyTWV0cmljcyB7XG4gIGNvbnN0IFogPSBjbGFtcChtZXRhbGxpY2l0eUlucHV0LCBNSU5fWiwgTUFYX1opO1xuICBjb25zdCBIID0gY2xhbXAoaHlkcm9nZW5JbnB1dCwgTUlOX0gsIE1BWF9IKTtcbiAgY29uc3QgSGUgPSBNYXRoLm1heCgwLjAxLCAxIC0gSCAtIFopO1xuXG4gIC8vIElkZWFsIEggcmF0aW8gc2hpZnRzIGdlbnRseSBmcm9tIEJpZyBCYW5nIHByaW1vcmRpYWwgKDAuNzUpIHRvIFNvbGFyICgwLjcxKVxuICBjb25zdCBpZGVhbEggPSAwLjc1IC0gKFogLyBNQVhfWikgKiAwLjA0O1xuICBjb25zdCByYXRpb09wdGltYWxEZWx0YSA9IE1hdGguYWJzKEggLSBpZGVhbEgpO1xuXG4gIC8vIENvb2xpbmcgZWZmaWNpZW5jeSByaXNlcyBzaGFycGx5IG9uY2UgdHJhY2UgQy9PIGR1c3QgYXBwZWFycyAoWiA+IDAuMDAwNSlcbiAgLy8gU21vb3RoIGxvZ2FyaXRobWljLXN0eWxlIGN1cnZlIGZyb20gNiUgYXQgWj0wIHRvIDk3JSBhdCBaPTAuMDJcbiAgY29uc3Qgek5vcm0gPSBaIC8gTUFYX1o7IC8vIDAgLi4gMVxuICBjb25zdCBjb29saW5nQmFzZSA9IDYgKyA5MSAqICgxIC0gTWF0aC5leHAoLTUuNCAqIE1hdGgucG93KHpOb3JtLCAwLjcyKSkpO1xuICBjb25zdCByYXRpb1BlbmFsdHkgPSByYXRpb09wdGltYWxEZWx0YSAqIDQ1O1xuICBjb25zdCBjb29saW5nRWZmaWNpZW5jeSA9IGNsYW1wKGNvb2xpbmdCYXNlIC0gcmF0aW9QZW5hbHR5ICogMC40LCA0LCA5OCk7XG5cbiAgLy8gQ2xvdWQgY29sbGFwc2UgdGVtcGVyYXR1cmU6IH4zMTAgSyBhdCBaPTAgZG93biB0byB+MTQgSyBhdCBaPTAuMDJcbiAgY29uc3QgY2xvdWRUZW1wSyA9IE1hdGgucm91bmQoXG4gICAgY2xhbXAoMTQgKyAyOTYgKiBNYXRoLmV4cCgtNC42ICogTWF0aC5wb3coek5vcm0sIDAuNjgpKSArIHJhdGlvT3B0aW1hbERlbHRhICogOTAsIDExLCAzNjApXG4gICk7XG5cbiAgLy8gVHlwaWNhbCBzdGFyIG1hc3MgKE1fc3VuKTogfjIwMCBNX3N1biBhdCBaPTAsIH4zNSBNX3N1biBhdCBaPTAuMDAyLCB+NSBNX3N1biBhdCBaPTAuMDA4LCB+MS4wIE1fc3VuIGF0IFo9MC4wMTgtMC4wMjBcbiAgLy8gVXNlcyBzbW9vdGggSmVhbnMtbWFzcyBpbnNwaXJlZCBkZWNheSB3aXRoIEgvSGUgYmFsYW5jZSBhZGp1c3RtZW50XG4gIGNvbnN0IG1hc3NEZWNheSA9IE1hdGgucG93KDIwMCwgMSAtIE1hdGgucG93KHpOb3JtLCAwLjU2KSk7XG4gIGNvbnN0IGhGYWN0b3IgPSAxICsgKEggLSBpZGVhbEgpICogMC44NTtcbiAgY29uc3QgcmF3TWFzcyA9IDAuODUgKyAobWFzc0RlY2F5IC0gMSkgKiBjbGFtcChoRmFjdG9yLCAwLjgyLCAxLjI1KTtcbiAgY29uc3Qgc3Rhck1hc3NTb2xhciA9IE1hdGgucm91bmQoY2xhbXAocmF3TWFzcywgMC43NSwgMjI1KSAqIDEwKSAvIDEwO1xuXG4gIC8vIFN1cmZhY2UgdGVtcGVyYXR1cmUgKEspOiA0NiwwMDAgSyBmb3IgMjAwIE1fc3VuIFBvcCBJSUkgdGl0YW4gLT4gNSw3ODAgSyBmb3IgMS4wIE1fc3VuIFN1blxuICBjb25zdCBtYXNzTG9nID0gTWF0aC5sb2cxMChNYXRoLm1heCgwLjc1LCBzdGFyTWFzc1NvbGFyKSk7IC8vIC0wLjEyIHRvIDIuMzVcbiAgY29uc3Qgc3VyZmFjZVRlbXBLID0gTWF0aC5yb3VuZChjbGFtcCg1NzgwICogTWF0aC5wb3coc3Rhck1hc3NTb2xhciwgMC4zOSksIDQ2MDAsIDQ4NTAwKSk7XG5cbiAgLy8gTWFpbi1zZXF1ZW5jZSBsaWZlc3BhbiAoTXlyKTogfjEwLDAwMCBNeXIgZm9yIDEgTV9zdW4sIH4yLjIgTXlyIGZvciAyMDAgTV9zdW5cbiAgY29uc3QgbGlmZXNwYW5NeXIgPVxuICAgIHN0YXJNYXNzU29sYXIgPj0gNDBcbiAgICAgID8gTWF0aC5yb3VuZCgoMi4xICsgMTIwIC8gc3Rhck1hc3NTb2xhcikgKiAxMCkgLyAxMFxuICAgICAgOiBNYXRoLnJvdW5kKGNsYW1wKDEwMDAwIC8gTWF0aC5wb3coc3Rhck1hc3NTb2xhciwgMi4zNSksIDMuMCwgMTQwMDApICogMTApIC8gMTA7XG5cbiAgLy8gQ2xhc3NpZmljYXRpb24gJiByYWRpYW50IGVsZWN0cmljLXdoaXRlLWJsdWUgLT4gZ29sZGVuIGNvbG9yIHJhbXBcbiAgbGV0IHNwZWN0cmFsQ2xhc3MgPSAnUG9wIElJSSBCbHVlIFRpdGFuIChPLUh5cGVyZ2lhbnQpJztcbiAgbGV0IHBvcHVsYXRpb25MYWJlbCA9ICdQb3B1bGF0aW9uIElJSSc7XG4gIGxldCBjb3JlQ29sb3JIZXggPSAweGU4ZjZmZjtcbiAgbGV0IGdsb3dDb2xvckhleCA9IDB4MzhiZGY4O1xuICBsZXQgY29yZUNvbG9yQ3NzID0gJyM3ZGQzZmMnO1xuXG4gIGlmIChaIDwgMC4wMDA1ICYmIHN0YXJNYXNzU29sYXIgPj0gODApIHtcbiAgICBzcGVjdHJhbENsYXNzID0gJ1BvcCBJSUkgQmx1ZSBUaXRhbiAoTy1IeXBlcmdpYW50KSc7XG4gICAgcG9wdWxhdGlvbkxhYmVsID0gJ1BvcHVsYXRpb24gSUlJJztcbiAgICBjb3JlQ29sb3JIZXggPSAweGYwZjlmZjtcbiAgICBnbG93Q29sb3JIZXggPSAweDIyZDNlZTtcbiAgICBjb3JlQ29sb3JDc3MgPSAnIzdkZDNmYyc7XG4gIH0gZWxzZSBpZiAoc3Rhck1hc3NTb2xhciA+PSAyNSkge1xuICAgIHNwZWN0cmFsQ2xhc3MgPSAnUG9wIElJIEJsdWUgU3VwZXJnaWFudCAoTy9CLVR5cGUpJztcbiAgICBwb3B1bGF0aW9uTGFiZWwgPSAnUG9wdWxhdGlvbiBJSSc7XG4gICAgY29yZUNvbG9ySGV4ID0gMHhlMGYyZmU7XG4gICAgZ2xvd0NvbG9ySGV4ID0gMHgzYjgyZjY7XG4gICAgY29yZUNvbG9yQ3NzID0gJyM2MGE1ZmEnO1xuICB9IGVsc2UgaWYgKHN0YXJNYXNzU29sYXIgPj0gNikge1xuICAgIHNwZWN0cmFsQ2xhc3MgPSAnQmx1ZS1XaGl0ZSBNYWluIFNlcXVlbmNlIChCL0EtVHlwZSknO1xuICAgIHBvcHVsYXRpb25MYWJlbCA9ICdQb3B1bGF0aW9uIElJJztcbiAgICBjb3JlQ29sb3JIZXggPSAweGYxZjVmZjtcbiAgICBnbG93Q29sb3JIZXggPSAweDgxOGNmODtcbiAgICBjb3JlQ29sb3JDc3MgPSAnI2E1YjRmYyc7XG4gIH0gZWxzZSBpZiAoc3Rhck1hc3NTb2xhciA+PSAyLjApIHtcbiAgICBzcGVjdHJhbENsYXNzID0gJ1dhcm0gV2hpdGUgU3RhciAoRi1UeXBlKSc7XG4gICAgcG9wdWxhdGlvbkxhYmVsID0gJ1BvcHVsYXRpb24gSS9JSSc7XG4gICAgY29yZUNvbG9ySGV4ID0gMHhmZmZiZWI7XG4gICAgZ2xvd0NvbG9ySGV4ID0gMHhmZGUwNDc7XG4gICAgY29yZUNvbG9yQ3NzID0gJyNmZWYwOGEnO1xuICB9IGVsc2UgaWYgKHN0YXJNYXNzU29sYXIgPj0gMC44NSkge1xuICAgIHNwZWN0cmFsQ2xhc3MgPSAnU3VuLUxpa2UgWWVsbG93IER3YXJmIChHLVR5cGUpJztcbiAgICBwb3B1bGF0aW9uTGFiZWwgPSAnUG9wdWxhdGlvbiBJJztcbiAgICBjb3JlQ29sb3JIZXggPSAweGZmZjdkNjtcbiAgICBnbG93Q29sb3JIZXggPSAweGZiYmYyNDtcbiAgICBjb3JlQ29sb3JDc3MgPSAnI2ZjZDM0ZCc7XG4gIH0gZWxzZSB7XG4gICAgc3BlY3RyYWxDbGFzcyA9ICdPcmFuZ2UgRHdhcmYgKEstVHlwZSknO1xuICAgIHBvcHVsYXRpb25MYWJlbCA9ICdQb3B1bGF0aW9uIEknO1xuICAgIGNvcmVDb2xvckhleCA9IDB4ZmZlZGQ1O1xuICAgIGdsb3dDb2xvckhleCA9IDB4Zjk3MzE2O1xuICAgIGNvcmVDb2xvckNzcyA9ICcjZmI5MjNjJztcbiAgfVxuXG4gIC8vIEhlYXZ5IGVsZW1lbnQgc2VlZGluZyB5aWVsZCAoaGlnaGVyIG1hc3Mgc3VwZXJub3ZhZSBmb3JnZSBodWdlIEMvTy9GZSB5aWVsZHMhKVxuICBjb25zdCBzZWVkaW5nWWllbGRaID1cbiAgICBzdGFyTWFzc1NvbGFyID49IDgwXG4gICAgICA/IDAuMDA0NVxuICAgICAgOiBzdGFyTWFzc1NvbGFyID49IDIwXG4gICAgICAgID8gMC4wMDU1XG4gICAgICAgIDogc3Rhck1hc3NTb2xhciA+PSA1XG4gICAgICAgICAgPyAwLjAwNVxuICAgICAgICAgIDogMC4wMDM7XG5cbiAgLy8gUm9ja3kgcGxhbmV0IHBvdGVudGlhbCByZXF1aXJlcyBoZWF2eSBlbGVtZW50cyAoc2lsaWNhdGVzLCBpcm9uLCBjYXJib24pICsgbG9uZyBsaWZlc3BhblxuICBjb25zdCBtZXRhbEZhY3RvciA9IGNsYW1wKChaIC0gMC4wMDMpIC8gMC4wMTMsIDAsIDEpO1xuICBjb25zdCBsaWZlRmFjdG9yID0gY2xhbXAoTWF0aC5sb2cxMChNYXRoLm1heCgxLCBsaWZlc3Bhbk15cikpIC8gMy44LCAwLCAxKTtcbiAgY29uc3QgbWFzc0ZhY3RvciA9IHN0YXJNYXNzU29sYXIgPD0gMS44ID8gMS4wIDogY2xhbXAoMi41IC8gc3Rhck1hc3NTb2xhciwgMC4wNSwgMC45KTtcbiAgY29uc3Qgcm9ja3lQbGFuZXRQb3RlbnRpYWwgPSBNYXRoLnJvdW5kKGNsYW1wKG1ldGFsRmFjdG9yICogbGlmZUZhY3RvciAqIG1hc3NGYWN0b3IgKiAxMDAsIDAsIDk5KSk7XG5cbiAgLy8gS2VlcCBtYXNzTG9nIHJlZmVyZW5jZWQgY2xlYW5seVxuICB2b2lkIG1hc3NMb2c7XG5cbiAgcmV0dXJuIHtcbiAgICBtZXRhbGxpY2l0eTogWixcbiAgICBoeWRyb2dlblJhdGlvOiBILFxuICAgIGhlbGl1bVJhdGlvOiBIZSxcbiAgICBjb29saW5nRWZmaWNpZW5jeTogTWF0aC5yb3VuZChjb29saW5nRWZmaWNpZW5jeSksXG4gICAgY2xvdWRUZW1wSyxcbiAgICBzdGFyTWFzc1NvbGFyLFxuICAgIHN1cmZhY2VUZW1wSyxcbiAgICBsaWZlc3Bhbk15cixcbiAgICBzcGVjdHJhbENsYXNzLFxuICAgIHBvcHVsYXRpb25MYWJlbCxcbiAgICBjb3JlQ29sb3JIZXgsXG4gICAgZ2xvd0NvbG9ySGV4LFxuICAgIGNvcmVDb2xvckNzcyxcbiAgICBzZWVkaW5nWWllbGRaLFxuICAgIHJvY2t5UGxhbmV0UG90ZW50aWFsLFxuICAgIHJhdGlvT3B0aW1hbERlbHRhLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0TGlmZXNwYW4obXlyOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAobXlyID49IDEwMDApIHtcbiAgICByZXR1cm4gYCR7KG15ciAvIDEwMDApLnRvRml4ZWQoMSl9IEd5cmA7XG4gIH1cbiAgcmV0dXJuIGAke215ci50b0ZpeGVkKDEpfSBNeXJgO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0Wih6OiBudW1iZXIpOiBzdHJpbmcge1xuICByZXR1cm4gei50b0ZpeGVkKDQpO1xufVxuXG4vKipcbiAqIEdlbmVyYXRlcyBhbiBvcmJpdGFsIEhhYml0YWJsZSBab25lIHNjYW4gcmVzdWx0IGZvciB0aGUgY3VycmVudGx5IGZvcm1lZCBzdGFyLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcnVuSGFiaXRhYmxlWm9uZVNjYW4obWV0cmljczogU3Rhck1ldHJpY3MpOiBIYWJpdGFibGVTY2FuUmVzdWx0IHtcbiAgLy8gTHVtaW5vc2l0eSBzY2FsZXMgcm91Z2hseSB3aXRoIE1eMy4yIGZvciBsb3dlci9taWQgc3RhcnMsIGZsYXR0ZXIgZm9yIGh5cGVyZ2lhbnRzXG4gIGNvbnN0IGx1bSA9XG4gICAgbWV0cmljcy5zdGFyTWFzc1NvbGFyID4gMjBcbiAgICAgID8gTWF0aC5wb3coMjAsIDMuMCkgKiBNYXRoLnBvdyhtZXRyaWNzLnN0YXJNYXNzU29sYXIgLyAyMCwgMS40KVxuICAgICAgOiBNYXRoLnBvdyhNYXRoLm1heCgwLjcsIG1ldHJpY3Muc3Rhck1hc3NTb2xhciksIDMuMik7XG5cbiAgY29uc3QgY2VudGVyQXUgPSBNYXRoLnNxcnQobHVtKTtcbiAgY29uc3QgaW5uZXJBdSA9IE1hdGgucm91bmQoY2VudGVyQXUgKiAwLjg1ICogMTAwKSAvIDEwMDtcbiAgY29uc3Qgb3V0ZXJBdSA9IE1hdGgucm91bmQoY2VudGVyQXUgKiAxLjM4ICogMTAwKSAvIDEwMDtcblxuICAvLyBPcmJpdGFsIHRlbXBlcmF0dXJlIHN0YWJpbGl0eTogbG9uZy1saXZlZCBsb3ctbWFzcyBzdGFycyBoYXZlIHN0ZWFkeSBvdXRwdXRcbiAgY29uc3QgbGlmZVN0YWJpbGl0eSA9IGNsYW1wKChNYXRoLmxvZzEwKE1hdGgubWF4KDEsIG1ldHJpY3MubGlmZXNwYW5NeXIpKSAtIDAuNSkgLyAzLjMsIDAuMDQsIDEpO1xuICBjb25zdCByYXRpb1N0YWJpbGl0eSA9IGNsYW1wKDEgLSBtZXRyaWNzLnJhdGlvT3B0aW1hbERlbHRhICogMi41LCAwLjU1LCAxKTtcbiAgY29uc3QgdGVtcFN0YWJpbGl0eVBjdCA9IE1hdGgucm91bmQoY2xhbXAobGlmZVN0YWJpbGl0eSAqIHJhdGlvU3RhYmlsaXR5ICogMTAwLCA1LCA5OCkpO1xuXG4gIGNvbnN0IHJvY2t5UGxhbmV0Q2hhbmNlUGN0ID0gbWV0cmljcy5yb2NreVBsYW5ldFBvdGVudGlhbDtcbiAgY29uc3QgaXNIYWJpdGFibGUgPVxuICAgIG1ldHJpY3Muc3Rhck1hc3NTb2xhciA8PSAxLjggJiZcbiAgICBtZXRyaWNzLm1ldGFsbGljaXR5ID49IDAuMDEyICYmXG4gICAgdGVtcFN0YWJpbGl0eVBjdCA+PSA3NSAmJlxuICAgIHJvY2t5UGxhbmV0Q2hhbmNlUGN0ID49IDY1O1xuXG4gIGxldCB2ZXJkaWN0ID0gJyc7XG4gIGlmIChtZXRyaWNzLm1ldGFsbGljaXR5IDwgMC4wMDIpIHtcbiAgICB2ZXJkaWN0ID1cbiAgICAgICdObyByb2NreSBwbGFuZXRzIHBvc3NpYmxlIHlldDogemVybyBjYXJib24sIHNpbGljb24sIG9yIGlyb24gZHVzdCBleGlzdHMsIGFuZCB0aGlzIEJsdWUgVGl0YW4gd2lsbCBleHBsb2RlIGluIGEgZmV3IG1pbGxpb24geWVhcnMhJztcbiAgfSBlbHNlIGlmIChtZXRyaWNzLnN0YXJNYXNzU29sYXIgPiA0LjApIHtcbiAgICB2ZXJkaWN0ID1cbiAgICAgICdUb28gZmllcmNlIGFuZCBzaG9ydC1saXZlZDogcmFkaWF0aW9uIGJsYXN0cyB0aGUgSGFiaXRhYmxlIFpvbmUgZmFyIG91dHdhcmQsIGFuZCB0aGUgc3RhciBidXJucyBvdXQgYmVmb3JlIHJvY2t5IHdvcmxkcyBjYW4gY29vbC4nO1xuICB9IGVsc2UgaWYgKCFpc0hhYml0YWJsZSkge1xuICAgIHZlcmRpY3QgPVxuICAgICAgJ1Byb21pc2luZyBkaXNrISBSYWlzZSBNZXRhbGxpY2l0eSBjbG9zZXIgdG8gU29sYXIgbGV2ZWxzIChaID49IDAuMDE0KSBhbmQgYmFsYW5jZSBIL0hlIHRvIGZvcmdlIGEgY296eSwgbG9uZy1saXZlZCBTdW4tbGlrZSBzdGFyLic7XG4gIH0gZWxzZSB7XG4gICAgdmVyZGljdCA9XG4gICAgICAnSEFCSVRBQkxFIFdPUkxEIENPTkZJUk1FRCEgU3RhYmxlIGxpcXVpZC13YXRlciB0ZW1wZXJhdHVyZXMgKDEyXHUwMEIwQ1x1MjAxMzI0XHUwMEIwQykgYW5kIHJvY2t5IGlyb24tc2lsaWNhdGUgcGxhbmV0cyBjYW4gdGhyaXZlIGZvciBiaWxsaW9ucyBvZiB5ZWFycyEnO1xuICB9XG5cbiAgY29uc3QgcGxhbmV0czogRXhvcGxhbmV0Q2FuZGlkYXRlW10gPSBbXTtcbiAgaWYgKG1ldHJpY3MubWV0YWxsaWNpdHkgPj0gMC4wMDEpIHtcbiAgICAvLyBJbm5lciBob3QgcGxhbmV0XG4gICAgcGxhbmV0cy5wdXNoKHtcbiAgICAgIG5hbWU6ICdQbGFuZXQgYicsXG4gICAgICBvcmJpdEF1OiBNYXRoLnJvdW5kKGlubmVyQXUgKiAwLjUyICogMTAwKSAvIDEwMCxcbiAgICAgIHRlbXBDOiBNYXRoLnJvdW5kKDI4MCArIG1ldHJpY3Muc3Rhck1hc3NTb2xhciAqIDE4KSxcbiAgICAgIHR5cGU6ICdTY29yY2hlZCBSb2NrJyxcbiAgICAgIGluSGFiaXRhYmxlWm9uZTogZmFsc2UsXG4gICAgICBvcmJpdFJhZGl1c05vcm06IDAuMzQsXG4gICAgICBhbmdsZTogMC43LFxuICAgICAgc3BlZWQ6IDEuMzUsXG4gICAgfSk7XG5cbiAgICAvLyBNaWQtem9uZSBjYW5kaWRhdGUgKHRlbXBlcmF0ZSBpZiBoYWJpdGFibGUhKVxuICAgIHBsYW5ldHMucHVzaCh7XG4gICAgICBuYW1lOiBpc0hhYml0YWJsZSA/ICdUZXJyYSBOb3ZhJyA6ICdQbGFuZXQgYycsXG4gICAgICBvcmJpdEF1OiBNYXRoLnJvdW5kKGNlbnRlckF1ICogMS4wNCAqIDEwMCkgLyAxMDAsXG4gICAgICB0ZW1wQzogaXNIYWJpdGFibGUgPyAxNiA6IE1hdGgucm91bmQoNDUgKyAobWV0cmljcy5zdGFyTWFzc1NvbGFyIC0gMSkgKiAxNCksXG4gICAgICB0eXBlOiBpc0hhYml0YWJsZVxuICAgICAgICA/ICdUZW1wZXJhdGUgUm9ja3knXG4gICAgICAgIDogbWV0cmljcy5tZXRhbGxpY2l0eSA+PSAwLjAwNlxuICAgICAgICAgID8gJ1Njb3JjaGVkIFJvY2snXG4gICAgICAgICAgOiAnR2FzIEdpYW50JyxcbiAgICAgIGluSGFiaXRhYmxlWm9uZTogaXNIYWJpdGFibGUgfHwgbWV0cmljcy5zdGFyTWFzc1NvbGFyIDw9IDMuNSxcbiAgICAgIG9yYml0UmFkaXVzTm9ybTogMC42MixcbiAgICAgIGFuZ2xlOiAyLjgsXG4gICAgICBzcGVlZDogMC43OCxcbiAgICB9KTtcblxuICAgIC8vIE91dGVyIGNvbGQgcGxhbmV0XG4gICAgcGxhbmV0cy5wdXNoKHtcbiAgICAgIG5hbWU6ICdQbGFuZXQgZCcsXG4gICAgICBvcmJpdEF1OiBNYXRoLnJvdW5kKG91dGVyQXUgKiAxLjY1ICogMTAwKSAvIDEwMCxcbiAgICAgIHRlbXBDOiAtMTM1LFxuICAgICAgdHlwZTogbWV0cmljcy5tZXRhbGxpY2l0eSA+PSAwLjAwNSA/ICdGcm96ZW4gV29ybGQnIDogJ0dhcyBHaWFudCcsXG4gICAgICBpbkhhYml0YWJsZVpvbmU6IGZhbHNlLFxuICAgICAgb3JiaXRSYWRpdXNOb3JtOiAwLjg4LFxuICAgICAgYW5nbGU6IDQuOSxcbiAgICAgIHNwZWVkOiAwLjQyLFxuICAgIH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBpbm5lckF1LFxuICAgIG91dGVyQXUsXG4gICAgdGVtcFN0YWJpbGl0eVBjdCxcbiAgICByb2NreVBsYW5ldENoYW5jZVBjdCxcbiAgICB2ZXJkaWN0LFxuICAgIGlzSGFiaXRhYmxlLFxuICAgIHBsYW5ldHMsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgRXBvY2hDb25maWcsIEdsb3NzYXJ5RW50cnksIFR1dG9yaWFsU3RlcCwgV2l6YXJkQ29udGVudCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgRVBPQ0hTOiBFcG9jaENvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgY29kZTogJ0VQT0NIIEknLFxuICAgIG5hbWU6ICdDb3NtaWMgRGF3bicsXG4gICAgYWdlTGFiZWw6ICcxMy42IEJpbGxpb24gWWVhcnMgQWdvJyxcbiAgICBtYXhNZXRhbGxpY2l0eVo6IDAuMCxcbiAgICB0YXJnZXRNaW5aOiAwLjAsXG4gICAgdGFyZ2V0TWF4TWFzc1NvbGFyOiAyNTAsXG4gICAgcmVxdWlyZVNjYW46IGZhbHNlLFxuICAgIHJlcXVpcmVIYWJpdGFibGU6IGZhbHNlLFxuICAgIG9iamVjdGl2ZVN1bW1hcnk6XG4gICAgICAnSWduaXRlIGEgcHJpc3RpbmUgWiA9IDAgUG9wdWxhdGlvbiBJSUkgQmx1ZSBUaXRhbiAofjIwMCBNXHUyNjA5KSwgdGhlbiBTZWVkIHRoZSBuZWJ1bGEgdmlhIFN1cGVybm92YSB0byBmb3JnZSB0aGUgZmlyc3QgaGVhdnkgZWxlbWVudHMuJyxcbiAgICB3aXphcmRJZDogJ2Vwb2NoXzEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ0VQT0NIIElJJyxcbiAgICBuYW1lOiAnRmlyc3QgQ2FyYm9uICYgT3h5Z2VuJyxcbiAgICBhZ2VMYWJlbDogJzEzLjQgQmlsbGlvbiBZZWFycyBBZ28nLFxuICAgIG1heE1ldGFsbGljaXR5WjogMC4wMDQ1LFxuICAgIHRhcmdldE1pblo6IDAuMDAyLFxuICAgIHRhcmdldE1heE1hc3NTb2xhcjogNjUsXG4gICAgcmVxdWlyZVNjYW46IGZhbHNlLFxuICAgIHJlcXVpcmVIYWJpdGFibGU6IGZhbHNlLFxuICAgIG9iamVjdGl2ZVN1bW1hcnk6XG4gICAgICAnUmFpc2UgTWV0YWxsaWNpdHkgKFogPj0gMC4wMDIwKSB0byBjb29sIHRoZSBjbG91ZCBiZWxvdyA5MCBLLCBmb3JnZSBhIHNtYWxsZXIgUG9wdWxhdGlvbiBJSSBzdGFyLCBhbmQgU2VlZCBtb3JlIGhlYXZ5IGVsZW1lbnRzLicsXG4gICAgd2l6YXJkSWQ6ICdlcG9jaF8yJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIGNvZGU6ICdFUE9DSCBJSUknLFxuICAgIG5hbWU6ICdEdXN0LUNvb2xlZCBOdXJzZXJpZXMnLFxuICAgIGFnZUxhYmVsOiAnMTEuMCBCaWxsaW9uIFllYXJzIEFnbycsXG4gICAgbWF4TWV0YWxsaWNpdHlaOiAwLjAxMSxcbiAgICB0YXJnZXRNaW5aOiAwLjAwNyxcbiAgICB0YXJnZXRNYXhNYXNzU29sYXI6IDEyLFxuICAgIHJlcXVpcmVTY2FuOiB0cnVlLFxuICAgIHJlcXVpcmVIYWJpdGFibGU6IGZhbHNlLFxuICAgIG9iamVjdGl2ZVN1bW1hcnk6XG4gICAgICAnUmFpc2UgTWV0YWxsaWNpdHkgKFogPj0gMC4wMDcwKSB0byBkcm9wIHN0YXIgbWFzcyBiZWxvdyAxMiBNXHUyNjA5LCBydW4gYSBIYWJpdGFibGUgWm9uZSBTY2FuLCB0aGVuIFNlZWQgdGhlIGNvc21vcyB0byByZWFjaCBTb2xhciBNZXRhbGxpY2l0eS4nLFxuICAgIHdpemFyZElkOiAnZXBvY2hfMycsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBjb2RlOiAnRVBPQ0ggSVYnLFxuICAgIG5hbWU6ICdTb2xhciBCaXJ0aCAmIExpdmluZyBXb3JsZHMnLFxuICAgIGFnZUxhYmVsOiAnNC42IEJpbGxpb24gWWVhcnMgQWdvJyxcbiAgICBtYXhNZXRhbGxpY2l0eVo6IDAuMDIsXG4gICAgdGFyZ2V0TWluWjogMC4wMTQsXG4gICAgdGFyZ2V0TWF4TWFzc1NvbGFyOiAxLjUsXG4gICAgcmVxdWlyZVNjYW46IHRydWUsXG4gICAgcmVxdWlyZUhhYml0YWJsZTogdHJ1ZSxcbiAgICBvYmplY3RpdmVTdW1tYXJ5OlxuICAgICAgJ1NldCBTb2xhciBNZXRhbGxpY2l0eSAoWiA+PSAwLjAxNDApIGFuZCBiYWxhbmNlZCBIL0hlICh+NzElIEgpIHRvIGZvcmdlIGEgbG9uZy1saXZlZCBTdW4tbGlrZSBzdGFyICh+MS4wIE1cdTI2MDkpIGFuZCBjb25maXJtIGEgSGFiaXRhYmxlIFpvbmUhJyxcbiAgICB3aXphcmRJZDogJ2Vwb2NoXzQnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAnb2JzZXJ2ZV96MCcsXG4gICAgc3RlcE51bWJlcjogMSxcbiAgICB0aXRsZTogJ1N0ZXAgMSBvZiA0OiBQcmlzdGluZSBNZXRhbC1GcmVlIEdhcycsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnUmlnaHQgbm93IE1ldGFsbGljaXR5IGlzIFogPSAwLjAwMDBcdTIwMTRvbmx5IEh5ZHJvZ2VuIGFuZCBIZWxpdW0gZXhpc3QhIE5vdGljZSB0aGUgaG90IENsb3VkIFRlbXAgKH4zMTAgSykgYW5kIGdpYW50IFByZWRpY3RlZCBNYXNzICh+MjAwIE1cdTI2MDkpLiBBZGp1c3QgdGhlIEgvSGUgUmF0aW8gc2xpZGVyIHRvIHR1bmUgdGhlIHByaW1vcmRpYWwgbWl4LicsXG4gICAgaGlnaGxpZ2h0U2VsZWN0b3I6ICcjaHlkcm9nZW4tc2xpZGVyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaWduaXRlX3BvcDMnLFxuICAgIHN0ZXBOdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdTdGVwIDIgb2YgNDogSWduaXRlIGEgQmx1ZSBUaXRhbicsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnWW91ciBnYXMgY2xvdWQgaXMgcHJpbWVkISBQcmVzcyBJR05JVEUgU1RBUiB0byBjb2xsYXBzZSB0aGlzIGhvdCBwcmltb3JkaWFsIG5lYnVsYSBpbnRvIG9uZSBvZiB0aGUgdW5pdmVyc2VcdTIwMTlzIHZlcnkgZmlyc3QgMjAwLXNvbGFyLW1hc3MgUG9wdWxhdGlvbiBJSUkgQmx1ZSBUaXRhbnMuJyxcbiAgICBoaWdobGlnaHRTZWxlY3RvcjogJyNidG4taWduaXRlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2VlZF9zdXBlcm5vdmEnLFxuICAgIHN0ZXBOdW1iZXI6IDMsXG4gICAgdGl0bGU6ICdTdGVwIDMgb2YgNDogU2VlZCB0aGUgQ29zbW9zJyxcbiAgICBpbnN0cnVjdGlvbjpcbiAgICAgICdCbGluZGluZyBibHVlIHRpdGFucyBsaXZlIGZhc3QgYW5kIGRpZSB5b3VuZyAofjIgTXlyKSEgUHJlc3MgU0VFRCBORUJVTEEgKG9yIHdhaXQgZm9yIGl0cyBsaWZlY3ljbGUgYmFyKSB0byB0cmlnZ2VyIGEgU3VwZXJub3ZhIGFuZCBzY2F0dGVyIHRoZSB1bml2ZXJzZVx1MjAxOXMgdmVyeSBmaXJzdCBDYXJib24gYW5kIE94eWdlbiBkdXN0LicsXG4gICAgaGlnaGxpZ2h0U2VsZWN0b3I6ICcjYnRuLXNlZWQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhZHZhbmNlX2Vwb2NoJyxcbiAgICBzdGVwTnVtYmVyOiA0LFxuICAgIHRpdGxlOiAnU3RlcCA0IG9mIDQ6IFdhdGNoIFN0YXIgTWFzcyBEcm9wIScsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnQXdlc29tZSEgWW91IHVubG9ja2VkIENhcmJvbiAmIE94eWdlbiBkdXN0ISBEcmFnIHRoZSBNZXRhbGxpY2l0eSAoWikgc2xpZGVyIHJpZ2h0IHRvIHNlZSBDb29saW5nIEVmZmljaWVuY3kgc29hciBhbmQgU3RhciBNYXNzIHBsdW5nZSB0b3dhcmQgY296eSBTdW4tbGlrZSBzdGFycy4nLFxuICAgIGhpZ2hsaWdodFNlbGVjdG9yOiAnI21ldGFsbGljaXR5LXNsaWRlcicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgV0laQVJEUzogUmVjb3JkPHN0cmluZywgV2l6YXJkQ29udGVudD4gPSB7XG4gIGVwb2NoXzE6IHtcbiAgICBpZDogJ2Vwb2NoXzEnLFxuICAgIGJhZGdlOiAnRVBPQ0ggSSBcdTAwQjcgMTMuNiBCSUxMSU9OIFlFQVJTIEFHTycsXG4gICAgdGl0bGU6ICdXZWxjb21lIHRvIENvc21pYyBEYXduIScsXG4gICAgbGVhZDogJ0p1c3QgYWZ0ZXIgdGhlIEJpZyBCYW5nLCB0aGUgdW5pdmVyc2UgaGFkIFpFUk8gY2FyYm9uLCBveHlnZW4sIG9yIGlyb25cdTIwMTRvbmx5IHB1cmUgSHlkcm9nZW4gYW5kIEhlbGl1bSBnYXMuJyxcbiAgICBidWxsZXRzOiBbXG4gICAgICAnV2l0aG91dCBoZWF2eS1lbGVtZW50IGR1c3QgdG8gcmFkaWF0ZSBoZWF0IGF3YXksIGdhcyBjbG91ZHMgc3RheWVkIGhvdCAofjMwMCBLKSBhbmQgY291bGQgb25seSBjb2xsYXBzZSBpbnRvIGdpZ2FudGljIH4yMDAtc29sYXItbWFzcyBQb3B1bGF0aW9uIElJSSBCbHVlIFRpdGFucy4nLFxuICAgICAgJ1RoZXNlIG1vbnN0ZXIgc3RhcnMgc2hpbmUgbWlsbGlvbnMgb2YgdGltZXMgYnJpZ2h0ZXIgdGhhbiBvdXIgU3VuXHUyMDE0YnV0IGJ1cm4gb3V0IGluIGp1c3QgMlx1MjAxMzMgbWlsbGlvbiB5ZWFycyEnLFxuICAgICAgJ1lvdXIgbWlzc2lvbjogZm9yZ2UgdGhlIGZpcnN0IEJsdWUgVGl0YW4sIGRldG9uYXRlIGl0IGFzIGEgU3VwZXJub3ZhLCBhbmQgc2VlZCB0aGUgdW5pdmVyc2Ugd2l0aCBoZWF2eSBlbGVtZW50cy4nLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdBc3Ryb3BoeXNpY3MgQ29ubmVjdGlvbjogVGVsZXNjb3BlcyBsaWtlIEpXU1Qgc2VhcmNoIHRoZSBmYXJ0aGVzdCBnYWxheGllcyBmb3IgdGhlIHVsdHJhdmlvbGV0IGdsb3cgb2YgdGhlc2UgbWV0YWwtZnJlZSBQb3B1bGF0aW9uIElJSSBzdGFycy4nLFxuICAgIGN0YUxhYmVsOiAnU3RhcnQgTGFiIE1pc3Npb24nLFxuICB9LFxuICBzaG9ja3dhdmU6IHtcbiAgICBpZDogJ3Nob2Nrd2F2ZScsXG4gICAgYmFkZ2U6ICdDT1NNSUMgSEFaQVJEIEFMRVJUJyxcbiAgICB0aXRsZTogJ1Nob2Nrd2F2ZSBEaXNydXB0aW9uIEluY29taW5nIScsXG4gICAgbGVhZDogJ0VsZWN0cmljLWJsdWUgcmlwcGxlIGRpc3RvcnRpb25zIGFubm91bmNlIGEgc3VwZXJzb25pYyBjb3NtaWMgc2hvY2t3YXZlIGZyb20gbmVhcmJ5IGV4cGxvZGluZyBzdGFycy4nLFxuICAgIGJ1bGxldHM6IFtcbiAgICAgICdJZiBhIHNob2Nrd2F2ZSBzbGFtcyBpbnRvIGFuIHVuaWduaXRlZCBnYXMgY2xvdWQsIGl0IHNjYXR0ZXJzIHlvdXIgcHJpbW9yZGlhbCBnYXMgYW5kIGRyb3BzIENsb3VkIFN0YWJpbGl0eS4nLFxuICAgICAgJ0NsaWNrIFNUQUJJTElaRSAob3IgdGFwIHRoZSBuZWJ1bGEgLyBwcmVzcyBTcGFjZSkgdG8gZW1pdCBhIGdyYXZpdGF0aW9uYWwgY29udGFpbm1lbnQgcHVsc2UgYW5kIGNhbG0gdGhlIGNsb3VkLicsXG4gICAgICAnWW91IGNhbiBhbHNvIHRpbWUgeW91ciBJR05JVEUgU1RBUiByaWdodCBiZWZvcmUgaW1wYWN0IHRvIGxvY2sgdGhlIGdhcyBpbnRvIGEgbmV3Ym9ybiBzdGFyIScsXG4gICAgXSxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ1JlYWwgU3BhY2UgUGh5c2ljczogU3VwZXJub3ZhIHNob2Nrd2F2ZXMgY2FuIGVpdGhlciBibG93IGFwYXJ0IGZyYWdpbGUgZ2FzIGNsb3VkcyBvciBjb21wcmVzcyB0aGVtIGludG8gbmV3IGJ1cnN0cyBvZiBzdGFyIGZvcm1hdGlvbi4nLFxuICAgIGN0YUxhYmVsOiAnU3RhYmlsaXplIENsb3VkJyxcbiAgfSxcbiAgZXBvY2hfMjoge1xuICAgIGlkOiAnZXBvY2hfMicsXG4gICAgYmFkZ2U6ICdFUE9DSCBJSSBcdTAwQjcgRklSU1QgSEVBVlkgRUxFTUVOVFMnLFxuICAgIHRpdGxlOiAnQ2FyYm9uICYgT3h5Z2VuIENvb2xpbmcgVW5sb2NrZWQhJyxcbiAgICBsZWFkOiAnWW91ciBQb3B1bGF0aW9uIElJSSBTdXBlcm5vdmEgZm9yZ2VkIHRoZSB1bml2ZXJzZVx1MjAxOXMgdmVyeSBmaXJzdCBDYXJib24sIE94eWdlbiwgYW5kIFNpbGljb24gYXRvbXMhJyxcbiAgICBidWxsZXRzOiBbXG4gICAgICAnQXN0cm9ub21lcnMgY2FsbCBhbnkgZWxlbWVudCBoZWF2aWVyIHRoYW4gSHlkcm9nZW4gYW5kIEhlbGl1bSBhIFwibWV0YWxcIiAobWVhc3VyZWQgYnkgTWV0YWxsaWNpdHkgWikuJyxcbiAgICAgICdFdmVuIGEgdGlueSBwaW5jaCBvZiBaID0gMC4wMDIwIGFjdHMgbGlrZSBtaWxsaW9ucyBvZiBtaWNyb3Njb3BpYyBzcGFjZSByYWRpYXRvcnMsIGNvb2xpbmcgdGhlIGdhcyBjbG91ZCByYXBpZGx5LicsXG4gICAgICAnQ29vbGVyIGdhcyBmcmFnbWVudHMgaW50byBzbWFsbGVyIGNsdW1wc1x1MjAxNHdhdGNoIFByZWRpY3RlZCBTdGFyIE1hc3MgZHJvcCBkcmFtYXRpY2FsbHkgYXMgeW91IHNsaWRlIE1ldGFsbGljaXR5IHVwd2FyZCEnLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdSZWFsLVdvcmxkIExhYiBTa2lsbDogU2NpZW50aXN0cyBtZWFzdXJlIGEgc3Rhclx1MjAxOXMgTWV0YWxsaWNpdHkgdXNpbmcgc3BlY3Ryb3Njb3B5XHUyMDE0c3BsaXR0aW5nIHN0YXJsaWdodCBpbnRvIGEgcmFpbmJvdyB0byByZWFkIGNoZW1pY2FsIGZpbmdlcnByaW50cy4nLFxuICAgIGN0YUxhYmVsOiAnRXhwbG9yZSBDb29saW5nJyxcbiAgfSxcbiAgZXBvY2hfMzoge1xuICAgIGlkOiAnZXBvY2hfMycsXG4gICAgYmFkZ2U6ICdFUE9DSCBJSUkgXHUwMEI3IE5FVyBUT09MIFVOTE9DS0VEJyxcbiAgICB0aXRsZTogJ0hhYml0YWJsZSBab25lIFNjYW5uZXIgT25saW5lIScsXG4gICAgbGVhZDogJ1dpdGggcmljaGVyIGNvc21pYyBkdXN0ICh1cCB0byBaID0gMC4wMTEwKSwgc3RhcnMgc2hyaW5rIGRvd24gdG8gbWFuYWdlYWJsZSBzaXplcyBhbmQgcm9ja3kgZHVzdCBkaXNrcyBiZWdpbiB0byBmb3JtLicsXG4gICAgYnVsbGV0czogW1xuICAgICAgJ1lvdSBoYXZlIHVubG9ja2VkIHRoZSBTQ0FOIEhBQklUQUJMRSBaT05FIHRvb2xcdTIwMTRtb2RlbGVkIG9uIHJlYWwgZXhvcGxhbmV0IG9ic2VydmF0b3J5IHdvcmtmbG93cyEnLFxuICAgICAgJ0FmdGVyIGlnbml0aW5nIGEgc3RhciwgcHJlc3MgU0NBTiBIQUJJVEFCTEUgWk9ORSB0byBtZWFzdXJlIG9yYml0YWwgdGVtcGVyYXR1cmUgc3RhYmlsaXR5IGFuZCByb2NreSBwbGFuZXQgcG90ZW50aWFsLicsXG4gICAgICAnV2F0Y2ggaG93IG1hc3NpdmUgc3RhcnMgcHVzaCB0aGVpciBIYWJpdGFibGUgWm9uZSBmYXIgb3V0d2FyZCBhbmQgZGllIHRvbyBzb29uLCB3aGlsZSBzbWFsbGVyIHN0YXJzIGNyZWF0ZSBnZW50bGUsIHN0YWJsZSBvcmJpdHMuJyxcbiAgICBdLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnUmVhbC1Xb3JsZCBXb3JrZmxvdzogRXhvcGxhbmV0IGFzdHJvbm9tZXJzIGNhbGN1bGF0ZSB0aGUgXCJHb2xkaWxvY2tzIFpvbmVcIiB3aGVyZSBsaXF1aWQgd2F0ZXIgY2FuIGV4aXN0IG9uIGEgcm9ja3kgcGxhbmV0XHUyMDE5cyBzdXJmYWNlLicsXG4gICAgY3RhTGFiZWw6ICdBY3RpdmF0ZSBTY2FubmVyJyxcbiAgfSxcbiAgZXBvY2hfNDoge1xuICAgIGlkOiAnZXBvY2hfNCcsXG4gICAgYmFkZ2U6ICdFUE9DSCBJViBcdTAwQjcgU09MQVIgTUVUQUxMSUNJVFkgKFogPSAwLjAyKScsXG4gICAgdGl0bGU6ICdGb3JnZSBhIFN1bi1MaWtlIFN0YXIhJyxcbiAgICBsZWFkOiAnQmlsbGlvbnMgb2YgeWVhcnMgb2Ygc3VwZXJub3ZhZSBoYXZlIGVucmljaGVkIHRoZSBnYWxheHkgdG8gU29sYXIgTWV0YWxsaWNpdHkgKFogPSAwLjAxNCBcdTIwMTMgMC4wMjApLicsXG4gICAgYnVsbGV0czogW1xuICAgICAgJ1NsaWRlIE1ldGFsbGljaXR5IHVwIG5lYXIgWiA9IDAuMDE4XHUyMDEzMC4wMjAgYW5kIHR1bmUgSHlkcm9nZW4gbmVhciB+NzFcdTIwMTM3NSUgdG8gY29vbCB0aGUgbmVidWxhIGRvd24gdG8gfjE1IEsuJyxcbiAgICAgICdJZ25pdGUgYSBjb3p5IH4xLjAtc29sYXItbWFzcyBHLXR5cGUgc3RhciB0aGF0IGJ1cm5zIGNhbG1seSBmb3IgMTAgQmlsbGlvbiBZZWFycyEnLFxuICAgICAgJ1J1biBhIEhhYml0YWJsZSBab25lIFNjYW4gdG8gY29uZmlybSBzdGFibGUgdGVtcGVyYXR1cmVzIGFuZCByb2NreSBwbGFuZXQgcG90ZW50aWFsIGZvciBsaXZpbmcgd29ybGRzLicsXG4gICAgXSxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ091ciBPd24gU3Rvcnk6IEV2ZXJ5IGNhcmJvbiBhdG9tIGluIHlvdXIgYm9keSBhbmQgaXJvbiBhdG9tIGluIHlvdXIgYmxvb2Qgd2FzIGZvcmdlZCBpbnNpZGUgYW5jaWVudCBzdGFycyBqdXN0IGxpa2UgdGhlIG9uZXMgeW91IHNlZWRlZCEnLFxuICAgIGN0YUxhYmVsOiAnRm9yZ2UgT3VyIFN1bicsXG4gIH0sXG4gIG1pc3Npb25fY29tcGxldGU6IHtcbiAgICBpZDogJ21pc3Npb25fY29tcGxldGUnLFxuICAgIGJhZGdlOiAnQ09TTUlDIERBV04gQ09NUExFVEUhJyxcbiAgICB0aXRsZTogJ0EgTGl2aW5nIFN0YXIgU3lzdGVtIElzIEJvcm4hJyxcbiAgICBsZWFkOiAnWW91IGd1aWRlZCB0aGUgdW5pdmVyc2UgZnJvbSBibGluZGluZyAyMDAtc29sYXItbWFzcyBtZXRhbC1mcmVlIEJsdWUgVGl0YW5zIGFsbCB0aGUgd2F5IHRvIGEgY296eSwgbG9uZy1saXZlZCBTdW4tbGlrZSBzdGFyIHdpdGggYSBzdGFibGUgSGFiaXRhYmxlIFpvbmUhJyxcbiAgICBidWxsZXRzOiBbXG4gICAgICAnWW91IHdpdG5lc3NlZCBob3cgaGVhdnktZWxlbWVudCBjb29saW5nIChaID0gMCAtPiBaID0gMC4wMikgdHJhbnNmb3JtcyBnaWFudCBzaG9ydC1saXZlZCBzdGFycyBpbnRvIHBsYW5ldC1ob3N0aW5nIHN1bnMuJyxcbiAgICAgICdGcmVlIExhYiBTYW5kYm94IE1vZGUgaXMgbm93IHVubG9ja2VkOiBzbGlkZSBNZXRhbGxpY2l0eSBhbmQgSC9IZSBmcmVlbHkgYW55d2hlcmUgZnJvbSBaID0gMC4wMDAwIHRvIFogPSAwLjAyMDAgYW5kIHNjYW4gYW55IHN0YXIgdHlwZSEnLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdLZWVwIEV4cGxvcmluZzogQ29tcGFyZSBhIFogPSAwIEJsdWUgVGl0YW4gc2NhbiBhZ2FpbnN0IGEgWiA9IDAuMDIgU3VuLWxpa2Ugc3RhciBzY2FuIHRvIHNlZSB0aGUgZGlmZmVyZW5jZSBpbiBsaWZlc3BhbiBhbmQgcGxhbmV0YXJ5IHN0YWJpbGl0eS4nLFxuICAgIGN0YUxhYmVsOiAnRW50ZXIgRnJlZSBTYW5kYm94JyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWTogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgaWQ6ICdtZXRhbGxpY2l0eScsXG4gICAgdGVybTogJ01ldGFsbGljaXR5IChaKScsXG4gICAgc2hvcnRUYWc6ICdIZWF2eS1FbGVtZW50IEZyYWN0aW9uJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBmcmFjdGlvbiBvZiBhIGdhcyBjbG91ZCBvciBzdGFyIG1hZGUgb2YgZWxlbWVudHMgaGVhdmllciB0aGFuIEh5ZHJvZ2VuIGFuZCBIZWxpdW1cdTIwMTRzdWNoIGFzIENhcmJvbiwgT3h5Z2VuLCBTaWxpY29uLCBhbmQgSXJvbi4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnVGhpbmsgb2YgbWV0YWxzIGxpa2UgdGlueSBjb29saW5nIGZpbnMgaW4gc3BhY2U6IGV2ZW4gYSBwaW5jaCAoWiA9IDAuMDIsIG9yIDIlKSBsZXRzIGEgaG90IGdhcyBjbG91ZCBzaGVkIGhlYXQgYW5kIGZvcm0gY296eSBTdW4tc2l6ZWQgc3RhcnMhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncG9wdWxhdGlvbl9paWknLFxuICAgIHRlcm06ICdQb3B1bGF0aW9uIElJSSBTdGFycycsXG4gICAgc2hvcnRUYWc6ICdGaXJzdC1HZW5lcmF0aW9uIFRpdGFucycsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgdmVyeSBmaXJzdCBzdGFycyBib3JuIH4xMy42IGJpbGxpb24geWVhcnMgYWdvIGZyb20gcHVyZSBIeWRyb2dlbiBhbmQgSGVsaXVtIChaID0gMCkuIFRoZXkgd2VyZSAxMDBcdTIwMTMzMDAgdGltZXMgaGVhdmllciB0aGFuIG91ciBTdW4gYW5kIGJsYXplZCBlbGVjdHJpYyB3aGl0ZS1ibHVlLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIGdpYW50IGNvc21pYyBib25maXJlcyB0aGF0IGJ1cm4gc3VwZXIgYnJpZ2h0IGFuZCBob3QsIHRoZXkgcmFuIG91dCBvZiBmdWVsIGluIGp1c3QgYSBmZXcgbWlsbGlvbiB5ZWFycyBhbmQgZXhwbG9kZWQgdG8gc2VlZCB0aGUgdW5pdmVyc2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29vbGluZ19lZmZpY2llbmN5JyxcbiAgICB0ZXJtOiAnQ29vbGluZyBFZmZpY2llbmN5JyxcbiAgICBzaG9ydFRhZzogJ0hlYXQgUmFkaWF0aW9uIFJhdGUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnSG93IHF1aWNrbHkgYSBjb2xsYXBzaW5nIGdhcyBjbG91ZCBjYW4gcmFkaWF0ZSBhd2F5IGhlYXQgaW50byBzcGFjZS4gQ29vbGVyIGNsb3VkcyBoYXZlIGxlc3Mgb3V0d2FyZCBnYXMgcHJlc3N1cmUsIHNvIGdyYXZpdHkgY2FuIGJyZWFrIHRoZW0gaW50byBzbWFsbGVyIHN0YXJzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdBIGhvdCBiYWxsb29uIHB1c2hlcyBvdXR3YXJkIGFuZCByZXNpc3RzIHNxdWVlemluZzsgY29vbCB0aGUgYWlyIGluc2lkZSBhbmQgaXQgc2hyaW5rcyBlYXNpbHkgaW50byBzbWFsbCwgZGVuc2UgcG9ja2V0cy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoeWRyb2dlbl9oZWxpdW0nLFxuICAgIHRlcm06ICdIeWRyb2dlbiAvIEhlbGl1bSBSYXRpbycsXG4gICAgc2hvcnRUYWc6ICdQcmltb3JkaWFsIEZ1ZWwgTWl4JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBCaWcgQmFuZyBjcmVhdGVkIHJvdWdobHkgNzUlIEh5ZHJvZ2VuIGFuZCAyNSUgSGVsaXVtIGJ5IG1hc3MuIFN0YXJzIGZ1c2UgSHlkcm9nZW4gaW50byBIZWxpdW0gaW4gdGhlaXIgY29yZXMgdG8gc2hpbmUuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0h5ZHJvZ2VuIGlzIGEgc3Rhclx1MjAxOXMgbWFpbiBmdWVsIHRhbmtcdTIwMTRrZWVwaW5nIHRoZSBIL0hlIGJhbGFuY2UgbmVhciBjb3NtaWMgcmF0aW9zIGtlZXBzIHRoZSBuZWJ1bGEgY2FsbSBhbmQgc3RhYmxlIGR1cmluZyBjb2xsYXBzZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdXBlcm5vdmEnLFxuICAgIHRlcm06ICdTdXBlcm5vdmEnLFxuICAgIHNob3J0VGFnOiAnRWxlbWVudC1TZWVkaW5nIEV4cGxvc2lvbicsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgdGl0YW5pYyBleHBsb3Npb24gYXQgdGhlIGVuZCBvZiBhIG1hc3NpdmUgc3Rhclx1MjAxOXMgbGlmZS4gSXRzIGV4dHJlbWUgaGVhdCBmdXNlcyBhbmQgYmxhc3RzIENhcmJvbiwgT3h5Z2VuLCBhbmQgSXJvbiBhY3Jvc3MgdGhlIGdhbGF4eS4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnQSBjb3NtaWMgZGFuZGVsaW9uIHB1ZmYgdGhhdCBzY2F0dGVycyB0aGUgY2hlbWljYWwgc2VlZHMgbmVlZGVkIHRvIGJ1aWxkIGZ1dHVyZSBwbGFuZXRzLCBvY2VhbnMsIGFuZCBwZW9wbGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2hvY2t3YXZlJyxcbiAgICB0ZXJtOiAnQ29zbWljIFNob2Nrd2F2ZScsXG4gICAgc2hvcnRUYWc6ICdTdXBlcnNvbmljIFByZXNzdXJlIFJpcHBsZScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIGZhc3QtbW92aW5nIHJpcHBsZSBvZiBlbmVyZ3kgYW5kIGdhcyBzd2VlcGluZyB0aHJvdWdoIHNwYWNlIGZyb20gbmVhcmJ5IHN1cGVybm92YWUgb3IgZ2FsYXh5IGNvbGxpc2lvbnMuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgYSBzcGVlZGJvYXQgd2FrZSBoaXR0aW5nIGEgZmxvYXRpbmcgcmFmdFx1MjAxNHdpdGhvdXQgc3RhYmlsaXphdGlvbiwgaXQgY2FuIHNjYXR0ZXIgbG9vc2UgbmVidWxhIGdhcyBiZWZvcmUgYSBzdGFyIGlnbml0ZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGFiaXRhYmxlX3pvbmUnLFxuICAgIHRlcm06ICdIYWJpdGFibGUgWm9uZScsXG4gICAgc2hvcnRUYWc6ICdHb2xkaWxvY2tzIE9yYml0JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBvcmJpdGFsIGRpc3RhbmNlIGFyb3VuZCBhIHN0YXIgd2hlcmUgdGVtcGVyYXR1cmVzIGFyZSBuZWl0aGVyIGJvaWxpbmcgaG90IG5vciBmcm96ZW4gc29saWQsIGFsbG93aW5nIGxpcXVpZCB3YXRlciBvbiBhIHJvY2t5IHBsYW5ldC4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSnVzdCBsaWtlIHNpdHRpbmcgYXQgdGhlIHJpZ2h0IGRpc3RhbmNlIGZyb20gYSBjYW1wZmlyZVx1MjAxNHRvbyBjbG9zZSBhbmQgeW91IHNjb3JjaCwgdG9vIGZhciBhbmQgeW91IGZyZWV6ZSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzb2xhcl9tYXNzJyxcbiAgICB0ZXJtOiAnU29sYXIgTWFzcyAoTVx1MjYwOSknLFxuICAgIHNob3J0VGFnOiAnQ29zbWljIFdlaWdodCBVbml0JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0Egc3RhbmRhcmQgYXN0cm9ub215IHVuaXQgZXF1YWwgdG8gdGhlIG1hc3Mgb2Ygb3VyIG93biBTdW4gKDEuMCBNXHUyNjA5KS4gQSAyMDAgTVx1MjYwOSBCbHVlIFRpdGFuIHdlaWdocyBhcyBtdWNoIGFzIDIwMCBTdW5zIGNvbWJpbmVkIScsXG4gICAgYW5hbG9neTpcbiAgICAgICdJbnN0ZWFkIG9mIHdyaXRpbmcgMzAgemVyb3MgaW4ga2lsb2dyYW1zLCBhc3Ryb25vbWVycyBtZWFzdXJlIG90aGVyIHN0YXJzIGJ5IGNvbXBhcmluZyB0aGVtIGRpcmVjdGx5IHRvIG91ciBTdW4uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbnVjbGVhcl9mdXNpb24nLFxuICAgIHRlcm06ICdOdWNsZWFyIEZ1c2lvbicsXG4gICAgc2hvcnRUYWc6ICdTdGFyLVBvd2VyaW5nIEVuZ2luZScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdXaGVuIGdyYXZpdHkgc3F1ZWV6ZXMgYSBzdGFyXHUyMDE5cyBjb3JlIHNvIHRpZ2h0bHkgdGhhdCBIeWRyb2dlbiBhdG9tcyBtZXJnZSBpbnRvIEhlbGl1bSwgcmVsZWFzaW5nIHRyZW1lbmRvdXMgbGlnaHQgYW5kIGhlYXQuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1RoZSBlbmdpbmUgdGhhdCB0dXJucyBhIGRhcmssIGNvbGQgY2xvdWQgb2YgZ2FzIGludG8gYSBzaGluaW5nIHN0YXIuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRHbG9zc2FyeUVudHJ5KGlkOiBzdHJpbmcpOiBHbG9zc2FyeUVudHJ5IHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIEdMT1NTQVJZLmZpbmQoKGcpID0+IGcuaWQgPT09IGlkKTtcbn1cbiIsICJpbXBvcnQgeyBmb3JtYXRMaWZlc3BhbiwgZm9ybWF0WiwgTUFYX0gsIE1BWF9aLCBNSU5fSCwgTUlOX1ogfSBmcm9tICcuLi9hc3Ryb3BoeXNpY3MnO1xuaW1wb3J0IHsgRVBPQ0hTLCBnZXRHbG9zc2FyeUVudHJ5LCBHTE9TU0FSWSwgVFVUT1JJQUxfU1RFUFMsIFdJWkFSRFMgfSBmcm9tICcuLi9lZHVjYXRpb24nO1xuaW1wb3J0IHsgQ29zbW9zU2NlbmUgfSBmcm9tICcuLi9zY2VuZXMvQ29zbW9zU2NlbmUnO1xuaW1wb3J0IHsgQ29zbW9zQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBTaW11bGF0aW9uU25hcHNob3QgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzY2VuZTogQ29zbW9zU2NlbmU7XG4gIHByaXZhdGUgYXVkaW86IENvc21vc0F1ZGlvO1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuXG4gIC8vIENhY2hlZCBET00gbm9kZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNvbnRpbnVlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGF5ZXIhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGVwb2NoQ29kZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXBvY2hOYW1lRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZVZhbEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnNWYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeSE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlcGxheVR1dCE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgelNsaWRlciE6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgelZhbHVlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB6Q2FwSGludEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaFNsaWRlciE6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgaFZhbHVlRWwhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHN0YXRUZW1wRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0Q29vbGluZ0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdE1hc3NFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRMaWZlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0Q2xhc3NFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YWJpbGl0eUJhckZpbGwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFiaWxpdHlWYWxFbCE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuSWduaXRlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhYmlsaXplITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU2NhbiE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNlZWQhOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG9iamVjdGl2ZUJvZHlFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjYW5DYXJkRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVCYW5uZXJFbCE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxDYXJkRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRleHRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blNraXBUdXRvcmlhbCE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgd2l6YXJkQmFja2Ryb3BFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpemFyZEJhZGdlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXphcmRUaXRsZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkTGVhZEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkQnVsbGV0c0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkTm90ZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuV2l6YXJkQ3RhITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeUJhY2tkcm9wRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3RFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkNsb3NlR2xvc3NhcnkhOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHZvY2FiUG9wb3ZlckVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdm9jYWJUZXJtRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2b2NhYlRhZ0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdm9jYWJEZWZFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZvY2FiQW5hbG9neUVsITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0V2l6YXJkSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBDb3Ntb3NTY2VuZSwgYXVkaW86IENvc21vc0F1ZGlvLCBoYXNTYXZlOiBib29sZWFuKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290Jyk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKCcjdWktcm9vdCBub3QgZm91bmQnKTtcbiAgICB0aGlzLnJvb3QgPSBlbDtcblxuICAgIHRoaXMuYmluZERvbSgpO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeU1vZGFsKCk7XG4gICAgdGhpcy53aXJlRXZlbnRzKCk7XG5cbiAgICBpZiAoaGFzU2F2ZSkge1xuICAgICAgdGhpcy5idG5Db250aW51ZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLnNjZW5lLmV2ZW50c0J1cy5vbignc3RhdGVfdXBkYXRlJywgKHNuYXA6IFNpbXVsYXRpb25TbmFwc2hvdCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXIoc25hcCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHE8VCBleHRlbmRzIEhUTUxFbGVtZW50PihzZWxlY3Rvcjogc3RyaW5nKTogVCB7XG4gICAgY29uc3Qgbm9kZSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPFQ+KHNlbGVjdG9yKTtcbiAgICBpZiAoIW5vZGUpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBIVUQgZWxlbWVudDogJHtzZWxlY3Rvcn1gKTtcbiAgICByZXR1cm4gbm9kZTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERvbSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMucSgnI3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gdGhpcy5xKCcjYnRuLXN0YXJ0Jyk7XG4gICAgdGhpcy5idG5Db250aW51ZSA9IHRoaXMucSgnI2J0bi1jb250aW51ZScpO1xuICAgIHRoaXMuaHVkTGF5ZXIgPSB0aGlzLnEoJyNodWQtbGF5ZXInKTtcblxuICAgIHRoaXMuZXBvY2hDb2RlRWwgPSB0aGlzLnEoJyNlcG9jaC1jb2RlJyk7XG4gICAgdGhpcy5lcG9jaE5hbWVFbCA9IHRoaXMucSgnI2Vwb2NoLW5hbWUnKTtcbiAgICB0aGlzLnNjb3JlVmFsRWwgPSB0aGlzLnEoJyNzY29yZS12YWwnKTtcbiAgICB0aGlzLnN0YXJzVmFsRWwgPSB0aGlzLnEoJyNzdGFycy12YWwnKTtcbiAgICB0aGlzLmJ0bk11dGUgPSB0aGlzLnEoJyNidG4tbXV0ZScpO1xuICAgIHRoaXMuYnRuR2xvc3NhcnkgPSB0aGlzLnEoJyNidG4tZ2xvc3NhcnknKTtcbiAgICB0aGlzLmJ0blJlcGxheVR1dCA9IHRoaXMucSgnI2J0bi1yZXBsYXktdHV0b3JpYWwnKTtcblxuICAgIHRoaXMuelNsaWRlciA9IHRoaXMucSgnI21ldGFsbGljaXR5LXNsaWRlcicpO1xuICAgIHRoaXMuelZhbHVlRWwgPSB0aGlzLnEoJyN6LXZhbHVlJyk7XG4gICAgdGhpcy56Q2FwSGludEVsID0gdGhpcy5xKCcjei1jYXAtaGludCcpO1xuICAgIHRoaXMuaFNsaWRlciA9IHRoaXMucSgnI2h5ZHJvZ2VuLXNsaWRlcicpO1xuICAgIHRoaXMuaFZhbHVlRWwgPSB0aGlzLnEoJyNoLXZhbHVlJyk7XG5cbiAgICB0aGlzLnN0YXRUZW1wRWwgPSB0aGlzLnEoJyNzdGF0LXRlbXAnKTtcbiAgICB0aGlzLnN0YXRDb29saW5nRWwgPSB0aGlzLnEoJyNzdGF0LWNvb2xpbmcnKTtcbiAgICB0aGlzLnN0YXRNYXNzRWwgPSB0aGlzLnEoJyNzdGF0LW1hc3MnKTtcbiAgICB0aGlzLnN0YXRMaWZlRWwgPSB0aGlzLnEoJyNzdGF0LWxpZmUnKTtcbiAgICB0aGlzLnN0YXRDbGFzc0VsID0gdGhpcy5xKCcjc3RhdC1jbGFzcycpO1xuICAgIHRoaXMuc3RhYmlsaXR5QmFyRmlsbCA9IHRoaXMucSgnI3N0YWJpbGl0eS1maWxsJyk7XG4gICAgdGhpcy5zdGFiaWxpdHlWYWxFbCA9IHRoaXMucSgnI3N0YWJpbGl0eS12YWwnKTtcblxuICAgIHRoaXMuYnRuSWduaXRlID0gdGhpcy5xKCcjYnRuLWlnbml0ZScpO1xuICAgIHRoaXMuYnRuU3RhYmlsaXplID0gdGhpcy5xKCcjYnRuLXN0YWJpbGl6ZScpO1xuICAgIHRoaXMuYnRuU2NhbiA9IHRoaXMucSgnI2J0bi1zY2FuJyk7XG4gICAgdGhpcy5idG5TZWVkID0gdGhpcy5xKCcjYnRuLXNlZWQnKTtcblxuICAgIHRoaXMub2JqZWN0aXZlQm9keUVsID0gdGhpcy5xKCcjb2JqZWN0aXZlLWJvZHknKTtcbiAgICB0aGlzLnNjYW5DYXJkRWwgPSB0aGlzLnEoJyNzY2FuLXJlc3VsdC1jYXJkJyk7XG4gICAgdGhpcy5zaG9ja3dhdmVCYW5uZXJFbCA9IHRoaXMucSgnI3Nob2Nrd2F2ZS1iYW5uZXInKTtcblxuICAgIHRoaXMudHV0b3JpYWxDYXJkRWwgPSB0aGlzLnEoJyN0dXRvcmlhbC1jYXJkJyk7XG4gICAgdGhpcy50dXRvcmlhbFRpdGxlRWwgPSB0aGlzLnEoJyN0dXRvcmlhbC10aXRsZScpO1xuICAgIHRoaXMudHV0b3JpYWxUZXh0RWwgPSB0aGlzLnEoJyN0dXRvcmlhbC10ZXh0Jyk7XG4gICAgdGhpcy5idG5Ta2lwVHV0b3JpYWwgPSB0aGlzLnEoJyNidG4tc2tpcC10dXRvcmlhbCcpO1xuXG4gICAgdGhpcy53aXphcmRCYWNrZHJvcEVsID0gdGhpcy5xKCcjd2l6YXJkLWJhY2tkcm9wJyk7XG4gICAgdGhpcy53aXphcmRCYWRnZUVsID0gdGhpcy5xKCcjd2l6YXJkLWJhZGdlJyk7XG4gICAgdGhpcy53aXphcmRUaXRsZUVsID0gdGhpcy5xKCcjd2l6YXJkLXRpdGxlJyk7XG4gICAgdGhpcy53aXphcmRMZWFkRWwgPSB0aGlzLnEoJyN3aXphcmQtbGVhZCcpO1xuICAgIHRoaXMud2l6YXJkQnVsbGV0c0VsID0gdGhpcy5xKCcjd2l6YXJkLWJ1bGxldHMnKTtcbiAgICB0aGlzLndpemFyZE5vdGVFbCA9IHRoaXMucSgnI3dpemFyZC1ub3RlJyk7XG4gICAgdGhpcy5idG5XaXphcmRDdGEgPSB0aGlzLnEoJyNidG4td2l6YXJkLWN0YScpO1xuXG4gICAgdGhpcy5nbG9zc2FyeUJhY2tkcm9wRWwgPSB0aGlzLnEoJyNnbG9zc2FyeS1iYWNrZHJvcCcpO1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0RWwgPSB0aGlzLnEoJyNnbG9zc2FyeS1saXN0Jyk7XG4gICAgdGhpcy5idG5DbG9zZUdsb3NzYXJ5ID0gdGhpcy5xKCcjYnRuLWNsb3NlLWdsb3NzYXJ5Jyk7XG5cbiAgICB0aGlzLnZvY2FiUG9wb3ZlckVsID0gdGhpcy5xKCcjdm9jYWItcG9wb3ZlcicpO1xuICAgIHRoaXMudm9jYWJUZXJtRWwgPSB0aGlzLnEoJyN2b2NhYi10ZXJtJyk7XG4gICAgdGhpcy52b2NhYlRhZ0VsID0gdGhpcy5xKCcjdm9jYWItdGFnJyk7XG4gICAgdGhpcy52b2NhYkRlZkVsID0gdGhpcy5xKCcjdm9jYWItZGVmJyk7XG4gICAgdGhpcy52b2NhYkFuYWxvZ3lFbCA9IHRoaXMucSgnI3ZvY2FiLWFuYWxvZ3knKTtcblxuICAgIHRoaXMuelNsaWRlci5taW4gPSBTdHJpbmcoTUlOX1opO1xuICAgIHRoaXMuelNsaWRlci5tYXggPSBTdHJpbmcoTUFYX1opO1xuICAgIHRoaXMuelNsaWRlci5zdGVwID0gJzAuMDAwNSc7XG5cbiAgICB0aGlzLmhTbGlkZXIubWluID0gU3RyaW5nKE1JTl9IKTtcbiAgICB0aGlzLmhTbGlkZXIubWF4ID0gU3RyaW5nKE1BWF9IKTtcbiAgICB0aGlzLmhTbGlkZXIuc3RlcCA9ICcwLjAwNSc7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnlNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdEVsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBHTE9TU0FSWSkge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0taGVhZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7aXRlbS50ZXJtfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LXRhZ1wiPiR7aXRlbS5zaG9ydFRhZ308L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7aXRlbS5kZWZpbml0aW9ufTwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1hbmFsb2d5XCI+PHN0cm9uZz5FdmVyeWRheSBBbmFsb2d5Ojwvc3Ryb25nPiAke2l0ZW0uYW5hbG9neX08L3A+XG4gICAgICBgO1xuICAgICAgdGhpcy5nbG9zc2FyeUxpc3RFbC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHdpcmVFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUuc3RhcnROZXdHYW1lKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29udGludWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3R2FtZSh0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuelNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUuc2V0TWV0YWxsaWNpdHkocGFyc2VGbG9hdCh0aGlzLnpTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaFNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUuc2V0SHlkcm9nZW5SYXRpbyhwYXJzZUZsb2F0KHRoaXMuaFNsaWRlci52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5JZ25pdGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLmlnbml0ZVN0YXIoKSk7XG4gICAgdGhpcy5idG5TdGFiaWxpemUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLnN0YWJpbGl6ZUNsb3VkKCkpO1xuICAgIHRoaXMuYnRuU2Nhbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUudHJpZ2dlckhhYml0YWJsZVNjYW4oKSk7XG4gICAgdGhpcy5idG5TZWVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS50cmlnZ2VyU2VlZE5lYnVsYSgpKTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTT1VORDogT0ZGJyA6ICdTT1VORDogT04nO1xuICAgICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlCYWNrZHJvcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QuYWRkKCdtb2RhbC1vcGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNsb3NlR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmdsb3NzYXJ5QmFja2Ryb3BFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnbW9kYWwtb3BlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5nbG9zc2FyeUJhY2tkcm9wRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLmdsb3NzYXJ5QmFja2Ryb3BFbCkge1xuICAgICAgICB0aGlzLmdsb3NzYXJ5QmFja2Ryb3BFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdtb2RhbC1vcGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlcGxheVR1dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUucmVwbGF5VHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU2tpcFR1dG9yaWFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5za2lwVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuV2l6YXJkQ3RhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5kaXNtaXNzV2l6YXJkKCk7XG4gICAgfSk7XG5cbiAgICAvLyBDbGlja2FibGUgdm9jYWJ1bGFyeSB0ZXJtcyBhbnl3aGVyZSBpbnNpZGUgI3VpLXJvb3RcbiAgICB0aGlzLnJvb3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgY29uc3Qgdm9jYWJCdG4gPSB0YXJnZXQ/LmNsb3Nlc3Q8SFRNTEVsZW1lbnQ+KCdbZGF0YS10ZXJtXScpO1xuICAgICAgaWYgKHZvY2FiQnRuKSB7XG4gICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIGNvbnN0IHRlcm1JZCA9IHZvY2FiQnRuLmdldEF0dHJpYnV0ZSgnZGF0YS10ZXJtJykgfHwgJyc7XG4gICAgICAgIHRoaXMuc2hvd1ZvY2FiUG9wb3Zlcih0ZXJtSWQpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoIXRhcmdldD8uY2xvc2VzdCgnI3ZvY2FiLXBvcG92ZXInKSkge1xuICAgICAgICB0aGlzLnZvY2FiUG9wb3ZlckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgY2xvc2VWb2NhYiA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJyNidG4tY2xvc2Utdm9jYWInKTtcbiAgICBjbG9zZVZvY2FiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy52b2NhYlBvcG92ZXJFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1ZvY2FiUG9wb3Zlcih0ZXJtSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGVudHJ5ID0gZ2V0R2xvc3NhcnlFbnRyeSh0ZXJtSWQpO1xuICAgIGlmICghZW50cnkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy52b2NhYlRlcm1FbC50ZXh0Q29udGVudCA9IGVudHJ5LnRlcm07XG4gICAgdGhpcy52b2NhYlRhZ0VsLnRleHRDb250ZW50ID0gZW50cnkuc2hvcnRUYWc7XG4gICAgdGhpcy52b2NhYkRlZkVsLnRleHRDb250ZW50ID0gZW50cnkuZGVmaW5pdGlvbjtcbiAgICB0aGlzLnZvY2FiQW5hbG9neUVsLnRleHRDb250ZW50ID0gZW50cnkuYW5hbG9neTtcbiAgICB0aGlzLnZvY2FiUG9wb3ZlckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNldFNjZW5lUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuQ29udGludWUuZGlzYWJsZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKHNuYXA6IFNpbXVsYXRpb25TbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IG9uVGl0bGUgPSBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhb25UaXRsZSk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBvblRpdGxlKTtcblxuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHNuYXAubXV0ZWQgPyAnU09VTkQ6IE9GRicgOiAnU09VTkQ6IE9OJztcbiAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnbXV0ZWQnLCBzbmFwLm11dGVkKTtcblxuICAgIGlmIChvblRpdGxlKSByZXR1cm47XG5cbiAgICBjb25zdCBlcG9jaCA9IEVQT0NIU1tNYXRoLm1pbihFUE9DSFMubGVuZ3RoIC0gMSwgc25hcC5lcG9jaEluZGV4KV07XG4gICAgdGhpcy5lcG9jaENvZGVFbC50ZXh0Q29udGVudCA9IHNuYXAuc2FuZGJveE1vZGUgPyAnU0FOREJPWCBMQUInIDogZXBvY2guY29kZTtcbiAgICB0aGlzLmVwb2NoTmFtZUVsLnRleHRDb250ZW50ID0gc25hcC5zYW5kYm94TW9kZSA/ICdGdWxsIENvc21pYyBSYW5nZScgOiBlcG9jaC5uYW1lO1xuICAgIHRoaXMuc2NvcmVWYWxFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcbiAgICB0aGlzLnN0YXJzVmFsRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zdGFyc0ZvcmdlZCk7XG5cbiAgICAvLyBNZXRhbGxpY2l0eSBzbGlkZXIgJiBjYXAgZmVlZGJhY2tcbiAgICB0aGlzLnpTbGlkZXIudmFsdWUgPSBTdHJpbmcoc25hcC5tZXRhbGxpY2l0eSk7XG4gICAgdGhpcy56U2xpZGVyLmRpc2FibGVkID0gc25hcC5waGFzZSAhPT0gJ25lYnVsYScgfHwgc25hcC51bmxvY2tlZE1heFogPD0gMDtcbiAgICB0aGlzLnpWYWx1ZUVsLnRleHRDb250ZW50ID0gYFogPSAke2Zvcm1hdFooc25hcC5tZXRhbGxpY2l0eSl9YDtcbiAgICBpZiAoc25hcC51bmxvY2tlZE1heFogPD0gMCkge1xuICAgICAgdGhpcy56Q2FwSGludEVsLnRleHRDb250ZW50ID0gJ1ByaXN0aW5lIFogPSAwIChTZWVkIGEgVGl0YW4gdG8gdW5sb2NrIEMvTyBkdXN0KSc7XG4gICAgfSBlbHNlIGlmIChzbmFwLnVubG9ja2VkTWF4WiA8IE1BWF9aKSB7XG4gICAgICB0aGlzLnpDYXBIaW50RWwudGV4dENvbnRlbnQgPSBgRXBvY2ggQ2FwOiBaIDw9ICR7Zm9ybWF0WihzbmFwLnVubG9ja2VkTWF4Wil9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy56Q2FwSGludEVsLnRleHRDb250ZW50ID0gJ1NvbGFyIE1ldGFsbGljaXR5IFVubG9ja2VkICh1cCB0byBaID0gMC4wMjAwKSc7XG4gICAgfVxuXG4gICAgLy8gSC9IZSBzbGlkZXJcbiAgICBjb25zdCBoUGN0ID0gTWF0aC5yb3VuZChzbmFwLmh5ZHJvZ2VuUmF0aW8gKiAxMDApO1xuICAgIGNvbnN0IGhlUGN0ID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzbmFwLm1ldHJpY3MuaGVsaXVtUmF0aW8gKiAxMDApKTtcbiAgICB0aGlzLmhTbGlkZXIudmFsdWUgPSBTdHJpbmcoc25hcC5oeWRyb2dlblJhdGlvKTtcbiAgICB0aGlzLmhTbGlkZXIuZGlzYWJsZWQgPSBzbmFwLnBoYXNlICE9PSAnbmVidWxhJztcbiAgICB0aGlzLmhWYWx1ZUVsLnRleHRDb250ZW50ID0gYCR7aFBjdH0lIEggLyAke2hlUGN0fSUgSGVgO1xuXG4gICAgLy8gUmVhbC10aW1lIGFzdHJvcGh5c2ljcyB0ZWxlbWV0cnlcbiAgICB0aGlzLnN0YXRUZW1wRWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLm1ldHJpY3MuY2xvdWRUZW1wS30gS2A7XG4gICAgdGhpcy5zdGF0Q29vbGluZ0VsLnRleHRDb250ZW50ID0gYCR7c25hcC5tZXRyaWNzLmNvb2xpbmdFZmZpY2llbmN5fSVgO1xuICAgIHRoaXMuc3RhdE1hc3NFbC50ZXh0Q29udGVudCA9IGAke3NuYXAubWV0cmljcy5zdGFyTWFzc1NvbGFyLnRvRml4ZWQoMSl9IE1cdTI2MDlgO1xuICAgIHRoaXMuc3RhdE1hc3NFbC5zdHlsZS5jb2xvciA9IHNuYXAubWV0cmljcy5jb3JlQ29sb3JDc3M7XG4gICAgdGhpcy5zdGF0TGlmZUVsLnRleHRDb250ZW50ID0gZm9ybWF0TGlmZXNwYW4oc25hcC5tZXRyaWNzLmxpZmVzcGFuTXlyKTtcbiAgICB0aGlzLnN0YXRDbGFzc0VsLnRleHRDb250ZW50ID0gc25hcC5tZXRyaWNzLnNwZWN0cmFsQ2xhc3M7XG4gICAgdGhpcy5zdGF0Q2xhc3NFbC5zdHlsZS5jb2xvciA9IHNuYXAubWV0cmljcy5jb3JlQ29sb3JDc3M7XG5cbiAgICAvLyBDbG91ZCBzdGFiaWxpdHkgbWV0ZXJcbiAgICB0aGlzLnN0YWJpbGl0eUJhckZpbGwuc3R5bGUud2lkdGggPSBgJHtzbmFwLmNsb3VkU3RhYmlsaXR5fSVgO1xuICAgIHRoaXMuc3RhYmlsaXR5QmFyRmlsbC5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuJywgc25hcC5jbG91ZFN0YWJpbGl0eSA8IDU1KTtcbiAgICB0aGlzLnN0YWJpbGl0eVZhbEVsLnRleHRDb250ZW50ID0gYCR7c25hcC5jbG91ZFN0YWJpbGl0eX0lYDtcblxuICAgIC8vIEFjdGlvbiBidXR0b24gc3RhdGVzXG4gICAgY29uc3QgaXNOZWJ1bGEgPSBzbmFwLnBoYXNlID09PSAnbmVidWxhJztcbiAgICBjb25zdCBpc1N0YXIgPSBzbmFwLnBoYXNlID09PSAnc3Rhcic7XG4gICAgY29uc3Qgc2NhblVubG9ja2VkID0gc25hcC5lcG9jaEluZGV4ID49IDIgfHwgc25hcC5zYW5kYm94TW9kZTtcblxuICAgIHRoaXMuYnRuSWduaXRlLmRpc2FibGVkID0gIWlzTmVidWxhO1xuICAgIHRoaXMuYnRuSWduaXRlLnRleHRDb250ZW50ID1cbiAgICAgIHNuYXAucGhhc2UgPT09ICdjb2xsYXBzaW5nJyA/ICdDT0xMQVBTSU5HLi4uJyA6ICdJR05JVEUgU1RBUic7XG5cbiAgICB0aGlzLmJ0blN0YWJpbGl6ZS5kaXNhYmxlZCA9ICFpc05lYnVsYTtcbiAgICB0aGlzLmJ0blN0YWJpbGl6ZS5jbGFzc0xpc3QudG9nZ2xlKCdhbGVydC1wdWxzZScsIHNuYXAuc2hvY2t3YXZlLmFjdGl2ZSk7XG5cbiAgICB0aGlzLmJ0blNjYW4uZGlzYWJsZWQgPSAhaXNTdGFyIHx8ICFzY2FuVW5sb2NrZWQgfHwgc25hcC5zY2FubmluZztcbiAgICB0aGlzLmJ0blNjYW4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aW9uLXJlYWR5JywgaXNTdGFyICYmIHNjYW5VbmxvY2tlZCAmJiAhc25hcC5zY2FuUmVzdWx0ICYmICFzbmFwLnNjYW5uaW5nKTtcbiAgICB0aGlzLmJ0blNjYW4udGV4dENvbnRlbnQgPSAhc2NhblVubG9ja2VkXG4gICAgICA/ICdTQ0FOIChFUE9DSCBJSUkpJ1xuICAgICAgOiBzbmFwLnNjYW5uaW5nXG4gICAgICAgID8gJ1NDQU5OSU5HLi4uJ1xuICAgICAgICA6ICdTQ0FOIFpPTkUnO1xuXG4gICAgdGhpcy5idG5TZWVkLmRpc2FibGVkID0gIWlzU3RhcjtcbiAgICB0aGlzLmJ0blNlZWQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aW9uLXJlYWR5JywgaXNTdGFyICYmICghc2NhblVubG9ja2VkIHx8IHNuYXAuc2NhblJlc3VsdCAhPT0gbnVsbCkpO1xuICAgIHRoaXMuYnRuU2VlZC50ZXh0Q29udGVudCA9XG4gICAgICBzbmFwLnBoYXNlID09PSAnc3VwZXJub3ZhJ1xuICAgICAgICA/ICdTRUVESU5HLi4uJ1xuICAgICAgICA6IGlzU3RhclxuICAgICAgICAgID8gYFNFRUQgKCR7TWF0aC5yb3VuZChzbmFwLnN0YXJBZ2VGcmFjdGlvbiAqIDEwMCl9JSlgXG4gICAgICAgICAgOiAnU0VFRCBORUJVTEEnO1xuXG4gICAgLy8gU2hvY2t3YXZlIGFsZXJ0IGJhbm5lclxuICAgIHRoaXMuc2hvY2t3YXZlQmFubmVyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNuYXAuc2hvY2t3YXZlLmFjdGl2ZSk7XG5cbiAgICAvLyBPYmplY3RpdmUgJiBIYWJpdGFibGUgWm9uZSBTY2FuIGNhcmRcbiAgICB0aGlzLm9iamVjdGl2ZUJvZHlFbC50ZXh0Q29udGVudCA9IHNuYXAuc2FuZGJveE1vZGVcbiAgICAgID8gJ0ZyZWUgU2FuZGJveCBMYWI6IEV4cGVyaW1lbnQgd2l0aCBNZXRhbGxpY2l0eSAoWiA9IDAgdG8gMC4wMikgYW5kIHNjYW4gYW55IHN0YXIgZm9yIHJvY2t5IHBsYW5ldCBzdGFiaWxpdHkhJ1xuICAgICAgOiBlcG9jaC5vYmplY3RpdmVTdW1tYXJ5O1xuXG4gICAgaWYgKHNuYXAuc2NhblJlc3VsdCkge1xuICAgICAgdGhpcy5zY2FuQ2FyZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2FuQ2FyZEVsLmNsYXNzTGlzdC50b2dnbGUoJ2hhYml0YWJsZScsIHNuYXAuc2NhblJlc3VsdC5pc0hhYml0YWJsZSk7XG4gICAgICB0aGlzLnNjYW5DYXJkRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwic2Nhbi1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4+SEFCSVRBQkxFIFpPTkUgU0NBTjwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNjYW4tYmFkZ2UgJHtzbmFwLnNjYW5SZXN1bHQuaXNIYWJpdGFibGUgPyAnb2snIDogJ2hvdCd9XCI+JHtcbiAgICAgICAgICAgIHNuYXAuc2NhblJlc3VsdC5pc0hhYml0YWJsZSA/ICdIQUJJVEFCTEUnIDogJ1VOU1RBQkxFJ1xuICAgICAgICAgIH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2Nhbi1ncmlkXCI+XG4gICAgICAgICAgPGRpdj48c21hbGw+Wm9uZSBSYW5nZTwvc21hbGw+PHN0cm9uZz4ke3NuYXAuc2NhblJlc3VsdC5pbm5lckF1fVx1MjAxMyR7c25hcC5zY2FuUmVzdWx0Lm91dGVyQXV9IEFVPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdj48c21hbGw+VGVtcCBTdGFiaWxpdHk8L3NtYWxsPjxzdHJvbmc+JHtzbmFwLnNjYW5SZXN1bHQudGVtcFN0YWJpbGl0eVBjdH0lPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdj48c21hbGw+Um9ja3kgUG90ZW50aWFsPC9zbWFsbD48c3Ryb25nPiR7c25hcC5zY2FuUmVzdWx0LnJvY2t5UGxhbmV0Q2hhbmNlUGN0fSU8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwic2Nhbi12ZXJkaWN0XCI+JHtzbmFwLnNjYW5SZXN1bHQudmVyZGljdH08L3A+XG4gICAgICBgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjYW5DYXJkRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gSW50ZXJhY3RpdmUgVHV0b3JpYWwgQmFubmVyXG4gICAgY29uc3Qgc2hvd1R1dCA9XG4gICAgICBzbmFwLnR1dG9yaWFsU3RlcEluZGV4ID49IDAgJiZcbiAgICAgIHNuYXAudHV0b3JpYWxTdGVwSW5kZXggPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggJiZcbiAgICAgICFzbmFwLmFjdGl2ZVdpemFyZElkO1xuICAgIHRoaXMudHV0b3JpYWxDYXJkRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dUdXQpO1xuICAgIGlmIChzaG93VHV0KSB7XG4gICAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbc25hcC50dXRvcmlhbFN0ZXBJbmRleF07XG4gICAgICB0aGlzLnR1dG9yaWFsVGl0bGVFbC50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgICB0aGlzLnR1dG9yaWFsVGV4dEVsLnRleHRDb250ZW50ID0gc3RlcC5pbnN0cnVjdGlvbjtcbiAgICB9XG5cbiAgICAvLyBTdGVwLXVwIFN5c3RlbSBXaXphcmQgTW9kYWxcbiAgICBpZiAoc25hcC5hY3RpdmVXaXphcmRJZCAhPT0gdGhpcy5sYXN0V2l6YXJkSWQpIHtcbiAgICAgIHRoaXMubGFzdFdpemFyZElkID0gc25hcC5hY3RpdmVXaXphcmRJZDtcbiAgICAgIGlmIChzbmFwLmFjdGl2ZVdpemFyZElkICYmIFdJWkFSRFNbc25hcC5hY3RpdmVXaXphcmRJZF0pIHtcbiAgICAgICAgY29uc3QgdyA9IFdJWkFSRFNbc25hcC5hY3RpdmVXaXphcmRJZF07XG4gICAgICAgIHRoaXMud2l6YXJkQmFkZ2VFbC50ZXh0Q29udGVudCA9IHcuYmFkZ2U7XG4gICAgICAgIHRoaXMud2l6YXJkVGl0bGVFbC50ZXh0Q29udGVudCA9IHcudGl0bGU7XG4gICAgICAgIHRoaXMud2l6YXJkTGVhZEVsLnRleHRDb250ZW50ID0gdy5sZWFkO1xuICAgICAgICB0aGlzLndpemFyZEJ1bGxldHNFbC5pbm5lckhUTUwgPSB3LmJ1bGxldHMubWFwKChiKSA9PiBgPGxpPiR7Yn08L2xpPmApLmpvaW4oJycpO1xuICAgICAgICB0aGlzLndpemFyZE5vdGVFbC50ZXh0Q29udGVudCA9IHcucmVhbFdvcmxkTm90ZTtcbiAgICAgICAgdGhpcy5idG5XaXphcmRDdGEudGV4dENvbnRlbnQgPSB3LmN0YUxhYmVsO1xuICAgICAgICB0aGlzLndpemFyZEJhY2tkcm9wRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLndpemFyZEJhY2tkcm9wRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgbW9kYWxWaXNpYmxlID1cbiAgICAgICF0aGlzLndpemFyZEJhY2tkcm9wRWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMuZ2xvc3NhcnlCYWNrZHJvcEVsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QudG9nZ2xlKCdtb2RhbC1vcGVuJywgbW9kYWxWaXNpYmxlKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFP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
