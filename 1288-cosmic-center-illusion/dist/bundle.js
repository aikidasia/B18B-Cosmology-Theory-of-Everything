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

  // ../tmp/pf-build-phaser-shim-fGauk5/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-fGauk5/phaser-global-shim.cjs"(exports, module) {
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
  var CosmicAudio = class {
    mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.65,
      muteStorageKey: "cosmic_center_illusion_muted",
      defaultSfxMinGapMs: 50
    });
    loaded = false;
    bgmStarted = false;
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/cosmic_ambient.mp3",
        seatShift: "assets/audio/sfx_seat_shift.wav",
        laserPing: "assets/audio/sfx_laser_ping.wav",
        expandTick: "assets/audio/sfx_expand_tick.wav",
        cardChime: "assets/audio/sfx_card_chime.wav",
        badgeFanfare: "assets/audio/sfx_badge_fanfare.wav",
        uiClick: "assets/audio/sfx_ui_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    playSeatShift() {
      this.mgr.playSfx("seatShift", { volume: 0.7, jitter: 0.04 });
    }
    playLaserPing() {
      this.mgr.playSfx("laserPing", { volume: 0.75, jitter: 0.03 });
    }
    playExpandTick() {
      this.mgr.playSfx("expandTick", { volume: 0.35, minGapMs: 110, jitter: 0.06 });
    }
    playCardChime() {
      this.mgr.playSfx("cardChime", { volume: 0.6 });
    }
    playBadgeFanfare() {
      this.mgr.playSfx("badgeFanfare", { volume: 0.85 });
    }
    playUiClick() {
      this.mgr.playSfx("uiClick", { volume: 0.45, minGapMs: 40 });
    }
    toggleMute() {
      const next = !this.mgr.isMuted();
      this.mgr.setMuted(next);
      return next;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    setMuted(muted) {
      this.mgr.setMuted(muted);
    }
  };

  // src/CosmicScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data.ts
  var UNIT_TO_MPC = 10;
  var MPC_TO_MLY = 3.26156;
  var BASE_CELL_PX = 68;
  var MIN_SCALE = 0.55;
  var MAX_SCALE = 2.4;
  var DEFAULT_HUBBLE = 70;
  function createInitialGalaxies() {
    return [
      {
        id: "aurora",
        name: "Aurora Spiral",
        shortName: "Aurora",
        spriteKey: "galaxy_aurora",
        colorHex: "#5ce1ff",
        colorInt: 6087167,
        u: 0,
        v: 0,
        isCore: true,
        visited: true,
        rotationSpeed: 0.14
      },
      {
        id: "helios",
        name: "Helios Core",
        shortName: "Helios",
        spriteKey: "galaxy_amber",
        colorHex: "#ffbe55",
        colorInt: 16760405,
        u: 1.95,
        v: -0.95,
        isCore: true,
        visited: false,
        rotationSpeed: -0.11
      },
      {
        id: "rosette",
        name: "Rosette Ring",
        shortName: "Rosette",
        spriteKey: "galaxy_rose",
        colorHex: "#ff6eb4",
        colorInt: 16740020,
        u: -1.75,
        v: -1.25,
        isCore: true,
        visited: false,
        rotationSpeed: 0.12
      },
      {
        id: "verdant",
        name: "Verdant Eddy",
        shortName: "Verdant",
        spriteKey: "galaxy_emerald",
        colorHex: "#44e5a0",
        colorInt: 4515232,
        u: -2.05,
        v: 1.25,
        isCore: true,
        visited: false,
        rotationSpeed: -0.13
      },
      {
        id: "amethyst",
        name: "Amethyst Halo",
        shortName: "Amethyst",
        spriteKey: "galaxy_violet",
        colorHex: "#b685ff",
        colorInt: 11961855,
        u: 1.65,
        v: 1.45,
        isCore: true,
        visited: false,
        rotationSpeed: 0.1
      }
    ];
  }
  var EXTRA_SANDBOX_NAMES = [
    "Lyra Drift",
    "Vega Swirl",
    "Cygni Arc",
    "Orionis Knot",
    "Draco Mist",
    "Perseus Glow",
    "Carina Ring"
  ];
  var EXTRA_SPRITE_POOL = [
    { spriteKey: "galaxy_aurora", colorHex: "#5ce1ff", colorInt: 6087167 },
    { spriteKey: "galaxy_amber", colorHex: "#ffbe55", colorInt: 16760405 },
    { spriteKey: "galaxy_rose", colorHex: "#ff6eb4", colorInt: 16740020 },
    { spriteKey: "galaxy_emerald", colorHex: "#44e5a0", colorInt: 4515232 },
    { spriteKey: "galaxy_violet", colorHex: "#b685ff", colorInt: 11961855 }
  ];
  var GLOSSARY_TERMS = {
    cosmological_principle: {
      id: "cosmological_principle",
      term: "Cosmological Principle",
      plain: 'On huge cosmic scales, the universe looks the same in every direction from every galaxy. No galaxy sits in a "special" center.',
      analogy: "Real-world picture: Imagine standing in a vast foggy field with evenly spaced trees\u2014every person sees the same view around them."
    },
    scale_factor: {
      id: "scale_factor",
      term: "Expansion Scale a(t)",
      plain: "A number that tracks how much the fabric of space itself has stretched over time. When a(t) doubles from 1.0\xD7 to 2.0\xD7, the distance between every pair of galaxies doubles!",
      analogy: "Real-world picture: Like zooming in on a rubber ruler\u2014the marks on the ruler stay in place while the rubber between them stretches."
    },
    raisin_bread: {
      id: "raisin_bread",
      term: "Raisin Bread Analogy",
      plain: "Galaxies are like raisins baked inside rising bread dough. They are not flying through empty space from one explosion point\u2014instead, the dough (space itself) expands everywhere at once.",
      analogy: "Try noticing: Every raisin sees all neighboring raisins moving away from it, and farther raisins move away even faster!"
    },
    observer_seat: {
      id: "observer_seat",
      term: "Observer Seat",
      plain: "The galaxy you are currently watching the universe from. Shifting seats shows that every galaxy feels like the exact center of expansion.",
      analogy: "Myth busted: Just because every galaxy moves away from Earth does NOT mean Earth is the center of the Big Bang!"
    },
    hubbles_law: {
      id: "hubbles_law",
      term: "Hubble's Law (v = H \xD7 d)",
      plain: "The farther away a galaxy is (d), the faster it appears to move away from you (v). Plotting speed vs. distance makes a straight diagonal line!",
      analogy: "Because space stretches uniformly, twice the distance means twice as much stretching space in between\u2014so twice the recession speed."
    },
    no_center_edge: {
      id: "no_center_edge",
      term: "No Center & No Brick-Wall Edge",
      plain: "The Big Bang was not an explosion in one spot of empty space. It was the rapid stretching of all of space everywhere at once\u2014so there is no center point and no outer brick wall.",
      analogy: "Like dots painted on an inflating balloon surface: every dot moves away from every other dot, yet there is no center dot on the surface."
    }
  };
  var TUTORIAL_CARDS = [
    {
      id: "step_elastic_grid",
      stepBadge: "STEP 1 OF 4",
      title: "Space Stretches Like Raisin Bread!",
      text: 'Welcome aboard! Right now you are seated in Aurora Spiral. Press "Expand" or drag the Expansion Scale slider below to watch the elastic cosmic grid stretch everywhere at once.',
      goal: "Goal: Press Expand or drag the a(t) slider",
      expression: "welcome",
      terms: ["raisin_bread", "scale_factor"],
      actionLabel: "Got It!"
    },
    {
      id: "step_shift_seat",
      stepBadge: "STEP 2 OF 4",
      title: "Wait\u2014Are WE the Center?",
      text: "Notice how all arrows point away from Aurora Spiral! It looks like Aurora is the center of an explosion. Test that idea: click any other glowing galaxy to jump into its Observer Seat!",
      goal: "Goal: Click another galaxy to shift seats",
      expression: "eureka",
      terms: ["observer_seat", "cosmological_principle"],
      actionLabel: "Try Another Seat"
    },
    {
      id: "step_laser_ruler",
      stepBadge: "STEP 3 OF 4",
      title: "Every Seat Looks Like the Center!",
      text: "Aha! From your new seat, every other galaxy STILL recedes symmetrically away from you! Now activate the Laser Ruler tool at the top and click two galaxies to chart their distance and speed.",
      goal: "Goal: Use Laser Ruler on 2 galaxies",
      expression: "eureka",
      terms: ["hubbles_law", "no_center_edge"],
      actionLabel: "Use Laser Ruler"
    },
    {
      id: "step_prove_all",
      stepBadge: "STEP 4 OF 4",
      title: "Prove the Cosmological Principle!",
      text: "Awesome measurement! Look at your dot on the Hubble Expansion Chart. Visit all 5 galaxy seats and take at least 3 Laser Ruler readings to earn your Master Observer badge and unlock Sandbox Mode!",
      goal: "Goal: Visit all 5 seats & take 3 readings",
      expression: "proud",
      terms: ["cosmological_principle", "hubbles_law"],
      actionLabel: "Let\u2019s Prove It!"
    }
  ];

  // src/CosmicScene.ts
  var CosmicScene = class extends import_phaser.default.Scene {
    bus;
    // Simulation State
    screenState = "title";
    galaxies = createInitialGalaxies();
    observerSeatId = "aurora";
    scaleFactor = 1;
    hubbleRate = DEFAULT_HUBBLE;
    isExpanding = false;
    expandDir = 1;
    showArrows = true;
    toolMode = "seat";
    rulerFirstId = null;
    measurements = [];
    nextMeasureId = 1;
    masterUnlocked = false;
    sandboxActive = false;
    tutorialStep = 0;
    // Smooth camera focus in comoving coordinates (u, v)
    focusU = 0;
    focusV = 0;
    targetFocusU = 0;
    targetFocusV = 0;
    elapsedSec = 0;
    lastTickScale = 1;
    // Visual objects
    bgImage;
    gridGraphics;
    overlayGraphics;
    galaxyVisuals = /* @__PURE__ */ new Map();
    laserMidLabel;
    activeLaser = null;
    // Responsive viewport center (offsets slightly on desktop so right Hubble panel doesn't crowd center)
    viewW = 1280;
    viewH = 720;
    centerX = 640;
    centerY = 360;
    zoomScale = 1;
    // Starfield ambient points
    ambientStars = [];
    constructor(bus) {
      super({ key: "CosmicScene" });
      this.bus = bus;
    }
    preload() {
      this.load.image("deep_space_bg", "assets/backgrounds/deep_space_bg.png");
      this.load.image("galaxy_aurora", "assets/sprites/galaxy_aurora.png");
      this.load.image("galaxy_amber", "assets/sprites/galaxy_amber.png");
      this.load.image("galaxy_rose", "assets/sprites/galaxy_rose.png");
      this.load.image("galaxy_emerald", "assets/sprites/galaxy_emerald.png");
      this.load.image("galaxy_violet", "assets/sprites/galaxy_violet.png");
    }
    create() {
      this.galaxyVisuals.clear();
      this.activeLaser = null;
      this.ambientStars = [];
      for (let i = 0; i < 65; i++) {
        this.ambientStars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.8 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.25 + Math.random() * 0.55
        });
      }
      this.bgImage = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "deep_space_bg").setOrigin(0, 0);
      this.bgImage.setDepth(0);
      this.gridGraphics = this.add.graphics().setDepth(2);
      this.overlayGraphics = this.add.graphics().setDepth(12);
      this.laserMidLabel = this.add.text(0, 0, "", {
        fontFamily: "Space Mono, monospace",
        fontSize: "12px",
        color: "#ffffff",
        backgroundColor: "rgba(9, 17, 38, 0.92)",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5).setDepth(20).setVisible(false);
      for (const g of this.galaxies) {
        this.createGalaxyVisual(g);
      }
      this.input.on("pointerdown", (pointer, currentlyOver) => {
        if (this.screenState === "title") return;
        if (currentlyOver.length > 0) return;
        if (this.toolMode === "add_galaxy" && this.sandboxActive) {
          this.addSandboxGalaxyAtScreen(pointer.x, pointer.y);
        }
      });
      this.updateLayout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.updateLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.emitSnapshot();
      this.bus.emit("scene:ready");
    }
    updateLayout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(320, height);
      if (this.bgImage) {
        this.bgImage.setSize(this.viewW, this.viewH);
      }
      const hasRightPanel = this.viewW > 720 && this.screenState !== "title";
      const rightPanelOffset = hasRightPanel ? this.viewW > 960 ? 130 : 100 : 0;
      this.centerX = (this.viewW - rightPanelOffset) * 0.5;
      this.centerY = this.viewH * 0.49;
      const minDim = Math.min(this.viewW - rightPanelOffset, this.viewH);
      this.zoomScale = import_phaser.default.Math.Clamp(minDim / 640, 0.54, 1.15);
    }
    createGalaxyVisual(g) {
      const container = this.add.container(this.centerX, this.centerY).setDepth(8);
      const halo = this.add.circle(0, 0, 44, g.colorInt, 0.16);
      halo.setStrokeStyle(2.2, g.colorInt, 0.78);
      const sprite = this.add.image(0, 0, g.spriteKey);
      sprite.setDisplaySize(76, 76);
      const label = this.add.text(0, 44, g.name, {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#eef5ff",
        backgroundColor: "rgba(8, 14, 32, 0.82)",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 0);
      const subLabel = this.add.text(0, -48, "", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#5ce1ff",
        backgroundColor: "rgba(8, 14, 32, 0.88)",
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 1).setVisible(false);
      const hitZone = this.add.zone(0, 0, 92, 92).setInteractive({ useHandCursor: true });
      hitZone.on("pointerdown", () => {
        this.handleGalaxyClick(g.id);
      });
      hitZone.on("pointerover", () => {
        sprite.setScale(sprite.scaleX * 1.08);
      });
      hitZone.on("pointerout", () => {
        sprite.setDisplaySize(76, 76);
      });
      container.add([halo, sprite, label, subLabel, hitZone]);
      this.galaxyVisuals.set(g.id, { container, sprite, halo, label, subLabel, hitZone });
    }
    galaxyToScreen(u, v) {
      const cellPx = BASE_CELL_PX * this.scaleFactor * this.zoomScale;
      return {
        x: this.centerX + (u - this.focusU) * cellPx,
        y: this.centerY + (v - this.focusV) * cellPx
      };
    }
    screenToComoving(sx, sy) {
      const cellPx = BASE_CELL_PX * this.scaleFactor * this.zoomScale;
      return {
        u: this.focusU + (sx - this.centerX) / cellPx,
        v: this.focusV + (sy - this.centerY) / cellPx
      };
    }
    handleGalaxyClick(galaxyId) {
      if (this.screenState === "title") return;
      if (this.toolMode === "ruler") {
        if (!this.rulerFirstId) {
          this.rulerFirstId = galaxyId;
          this.bus.emit("sfx:click");
          this.emitSnapshot();
          return;
        }
        if (this.rulerFirstId === galaxyId) {
          this.rulerFirstId = null;
          this.bus.emit("sfx:click");
          this.emitSnapshot();
          return;
        }
        this.measurePair(this.rulerFirstId, galaxyId);
        this.rulerFirstId = null;
        return;
      }
      this.selectSeat(galaxyId);
    }
    startMission(openSandbox = false) {
      this.screenState = openSandbox ? "sandbox" : "playing";
      this.sandboxActive = openSandbox || this.masterUnlocked;
      this.isExpanding = false;
      this.scaleFactor = 1;
      this.updateLayout(this.scale.width, this.scale.height);
      this.emitSnapshot();
    }
    resetMission() {
      this.galaxies = createInitialGalaxies();
      this.rebuildAllGalaxyVisuals();
      this.observerSeatId = "aurora";
      this.focusU = 0;
      this.focusV = 0;
      this.targetFocusU = 0;
      this.targetFocusV = 0;
      this.scaleFactor = 1;
      this.hubbleRate = DEFAULT_HUBBLE;
      this.isExpanding = false;
      this.toolMode = "seat";
      this.rulerFirstId = null;
      this.measurements = [];
      this.activeLaser = null;
      this.tutorialStep = 0;
      this.screenState = "playing";
      this.updateLayout(this.scale.width, this.scale.height);
      this.emitSnapshot();
    }
    resetSandboxGrid() {
      this.galaxies = createInitialGalaxies();
      for (const g of this.galaxies) {
        g.visited = true;
      }
      this.rebuildAllGalaxyVisuals();
      this.observerSeatId = "aurora";
      this.targetFocusU = 0;
      this.targetFocusV = 0;
      this.scaleFactor = 1;
      this.hubbleRate = DEFAULT_HUBBLE;
      this.rulerFirstId = null;
      this.activeLaser = null;
      this.measurements = [];
      this.emitSnapshot();
    }
    rebuildAllGalaxyVisuals() {
      for (const vis of this.galaxyVisuals.values()) {
        vis.container.destroy();
      }
      this.galaxyVisuals.clear();
      for (const g of this.galaxies) {
        this.createGalaxyVisual(g);
      }
    }
    selectSeat(galaxyId) {
      const target = this.galaxies.find((g) => g.id === galaxyId);
      if (!target) return;
      const changed = this.observerSeatId !== galaxyId;
      this.observerSeatId = galaxyId;
      target.visited = true;
      this.targetFocusU = target.u;
      this.targetFocusV = target.v;
      if (changed) {
        this.bus.emit("sfx:seatShift");
        if (this.tutorialStep === 1) {
          this.tutorialStep = 2;
          this.bus.emit("tutorial:advance", 2);
        }
      } else {
        this.bus.emit("sfx:click");
      }
      this.checkMasterUnlock();
      this.emitSnapshot();
    }
    setToolMode(mode) {
      this.toolMode = mode;
      if (mode !== "ruler") {
        this.rulerFirstId = null;
      }
      this.emitSnapshot();
    }
    toggleArrows() {
      this.showArrows = !this.showArrows;
      this.emitSnapshot();
    }
    setExpanding(expanding) {
      this.isExpanding = expanding;
      if (expanding && this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.bus.emit("tutorial:advance", 1);
      }
      this.emitSnapshot();
    }
    stepExpansion() {
      this.isExpanding = false;
      let next = this.scaleFactor + 0.25;
      if (next > MAX_SCALE) next = MIN_SCALE + 0.2;
      this.setScaleFactor(next, true);
    }
    setScaleFactor(val, fromUser = false) {
      const clamped = import_phaser.default.Math.Clamp(val, MIN_SCALE, MAX_SCALE);
      this.scaleFactor = clamped;
      if (fromUser && Math.abs(clamped - this.lastTickScale) >= 0.08) {
        this.lastTickScale = clamped;
        this.bus.emit("sfx:expandTick");
      }
      if (fromUser && this.tutorialStep === 0 && Math.abs(clamped - 1) >= 0.14) {
        this.tutorialStep = 1;
        this.bus.emit("tutorial:advance", 1);
      }
      if (this.activeLaser) {
        const gA = this.galaxies.find((g) => g.id === this.activeLaser.fromId);
        const gB = this.galaxies.find((g) => g.id === this.activeLaser.toId);
        if (gA && gB) {
          const dComoving = Math.hypot(gB.u - gA.u, gB.v - gA.v);
          const dMpc = dComoving * this.scaleFactor * UNIT_TO_MPC;
          this.activeLaser.distanceMly = dMpc * MPC_TO_MLY;
          this.activeLaser.speedKmS = this.hubbleRate * dMpc;
        }
      }
      this.emitSnapshot();
    }
    setHubbleRate(h) {
      this.hubbleRate = import_phaser.default.Math.Clamp(h, 30, 120);
      if (this.activeLaser) {
        const gA = this.galaxies.find((g) => g.id === this.activeLaser.fromId);
        const gB = this.galaxies.find((g) => g.id === this.activeLaser.toId);
        if (gA && gB) {
          const dComoving = Math.hypot(gB.u - gA.u, gB.v - gA.v);
          const dMpc = dComoving * this.scaleFactor * UNIT_TO_MPC;
          this.activeLaser.speedKmS = this.hubbleRate * dMpc;
        }
      }
      this.emitSnapshot();
    }
    measurePair(idA, idB) {
      if (idA === idB) return;
      const gA = this.galaxies.find((g) => g.id === idA);
      const gB = this.galaxies.find((g) => g.id === idB);
      const seat = this.galaxies.find((g) => g.id === this.observerSeatId) ?? this.galaxies[0];
      if (!gA || !gB) return;
      const dComoving = Math.hypot(gB.u - gA.u, gB.v - gA.v);
      const distanceMpc = dComoving * this.scaleFactor * UNIT_TO_MPC;
      const distanceMly = distanceMpc * MPC_TO_MLY;
      const speedKmS = this.hubbleRate * distanceMpc;
      const rec = {
        id: this.nextMeasureId++,
        fromId: gA.id,
        fromName: gA.shortName,
        toId: gB.id,
        toName: gB.shortName,
        observerSeatId: seat.id,
        observerColorHex: seat.colorHex,
        scaleAtMeasure: this.scaleFactor,
        distanceMly,
        distanceMpc,
        speedKmS
      };
      this.measurements.push(rec);
      if (this.measurements.length > 24) {
        this.measurements.shift();
      }
      this.activeLaser = {
        fromId: gA.id,
        toId: gB.id,
        distanceMly,
        speedKmS,
        timer: 5.5
      };
      this.bus.emit("sfx:laserPing");
      if (this.tutorialStep === 2) {
        this.tutorialStep = 3;
        this.bus.emit("tutorial:advance", 3);
      }
      this.checkMasterUnlock();
      this.emitSnapshot();
    }
    addSandboxGalaxyAtScreen(sx, sy) {
      if (this.galaxies.length >= 12) return;
      const { u, v } = this.screenToComoving(sx, sy);
      const extraIdx = this.galaxies.length - 5;
      const style = EXTRA_SPRITE_POOL[extraIdx % EXTRA_SPRITE_POOL.length];
      const name = EXTRA_SANDBOX_NAMES[extraIdx % EXTRA_SANDBOX_NAMES.length] ?? `Nova-${this.galaxies.length + 1}`;
      const newGalaxy = {
        id: `custom_${Date.now()}_${extraIdx}`,
        name,
        shortName: name.split(" ")[0],
        spriteKey: style.spriteKey,
        colorHex: style.colorHex,
        colorInt: style.colorInt,
        u,
        v,
        isCore: false,
        visited: true,
        rotationSpeed: (extraIdx % 2 === 0 ? 1 : -1) * 0.12
      };
      this.galaxies.push(newGalaxy);
      this.createGalaxyVisual(newGalaxy);
      this.bus.emit("sfx:cardChime");
      this.emitSnapshot();
    }
    checkMasterUnlock() {
      if (this.masterUnlocked) return;
      const coreGalaxies = this.galaxies.filter((g) => g.isCore);
      const visitedCore = coreGalaxies.filter((g) => g.visited).length;
      if (visitedCore >= coreGalaxies.length && this.measurements.length >= 3) {
        this.masterUnlocked = true;
        this.sandboxActive = true;
        this.emitSnapshot();
        this.bus.emit("master:unlocked");
      }
    }
    hydrateProgress(masterUnlocked, visitedCoreIds) {
      this.masterUnlocked = masterUnlocked;
      this.sandboxActive = masterUnlocked;
      for (const g of this.galaxies) {
        if (visitedCoreIds.includes(g.id)) {
          g.visited = true;
        }
      }
      this.emitSnapshot();
    }
    enterSandboxMode() {
      this.sandboxActive = true;
      this.screenState = "sandbox";
      this.emitSnapshot();
    }
    stepSimulation(dtSec) {
      this.elapsedSec += dtSec;
      if (this.screenState === "title") {
        this.scaleFactor = 1.05 + Math.sin(this.elapsedSec * 0.45) * 0.35;
      } else if (this.isExpanding) {
        this.scaleFactor += this.expandDir * 0.24 * dtSec;
        if (this.scaleFactor >= MAX_SCALE) {
          this.scaleFactor = MAX_SCALE;
          this.expandDir = -1;
        } else if (this.scaleFactor <= MIN_SCALE + 0.1) {
          this.scaleFactor = MIN_SCALE + 0.1;
          this.expandDir = 1;
        }
        this.emitSnapshot();
      }
      const lerpAlpha = 1 - Math.exp(-7.5 * dtSec);
      this.focusU += (this.targetFocusU - this.focusU) * lerpAlpha;
      this.focusV += (this.targetFocusV - this.focusV) * lerpAlpha;
      if (this.bgImage) {
        this.bgImage.tilePositionX = this.focusU * 26 + this.elapsedSec * 2.5;
        this.bgImage.tilePositionY = this.focusV * 26 + this.elapsedSec * 1.2;
      }
      if (this.activeLaser) {
        this.activeLaser.timer -= dtSec;
        if (this.activeLaser.timer <= 0) {
          this.activeLaser = null;
        }
      }
      this.renderCosmos(dtSec);
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dtSec);
    }
    renderCosmos(dtSec) {
      const g = this.gridGraphics;
      const ov = this.overlayGraphics;
      g.clear();
      ov.clear();
      for (const s of this.ambientStars) {
        const a = s.alpha * (0.65 + 0.35 * Math.sin(this.elapsedSec * 1.8 + s.phase));
        g.fillStyle(14216447, a);
        g.fillCircle(s.x * this.viewW, s.y * this.viewH, s.r);
      }
      const cellPx = BASE_CELL_PX * this.scaleFactor * this.zoomScale;
      const uMin = Math.floor(this.focusU - this.centerX / cellPx) - 1;
      const uMax = Math.ceil(this.focusU + (this.viewW - this.centerX) / cellPx) + 1;
      const vMin = Math.floor(this.focusV - this.centerY / cellPx) - 1;
      const vMax = Math.ceil(this.focusV + (this.viewH - this.centerY) / cellPx) + 1;
      g.lineStyle(1, 3826856, 0.34);
      for (let u = uMin; u <= uMax; u++) {
        const x = this.centerX + (u - this.focusU) * cellPx;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, this.viewH);
        g.strokePath();
      }
      for (let v = vMin; v <= vMax; v++) {
        const y = this.centerY + (v - this.focusV) * cellPx;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(this.viewW, y);
        g.strokePath();
      }
      g.fillStyle(6543359, 0.32);
      for (let u = uMin; u <= uMax; u++) {
        const x = this.centerX + (u - this.focusU) * cellPx;
        for (let v = vMin; v <= vMax; v++) {
          const y = this.centerY + (v - this.focusV) * cellPx;
          g.fillCircle(x, y, 2.1);
        }
      }
      const observer = this.galaxies.find((gal) => gal.id === this.observerSeatId) ?? this.galaxies[0];
      const obsPos = this.galaxyToScreen(observer.u, observer.v);
      for (let ring = 1; ring <= 4; ring++) {
        const rad = ring * cellPx * 1.15;
        g.lineStyle(1.2, observer.colorInt, 0.16);
        g.strokeCircle(obsPos.x, obsPos.y, rad);
      }
      for (const gal of this.galaxies) {
        const pos = this.galaxyToScreen(gal.u, gal.v);
        const vis = this.galaxyVisuals.get(gal.id);
        if (!vis) continue;
        vis.container.setPosition(pos.x, pos.y);
        const spriteDisplayPx = 68 * import_phaser.default.Math.Clamp(this.zoomScale, 0.72, 1.08);
        vis.sprite.setDisplaySize(spriteDisplayPx, spriteDisplayPx);
        vis.sprite.rotation += gal.rotationSpeed * dtSec;
        const isObserver = gal.id === this.observerSeatId;
        const isRulerFirst = gal.id === this.rulerFirstId;
        if (isObserver) {
          const pulse = 1 + Math.sin(this.elapsedSec * 3.4) * 0.08;
          vis.halo.setRadius(spriteDisplayPx * 0.62 * pulse);
          vis.halo.setFillStyle(gal.colorInt, 0.22);
          vis.halo.setStrokeStyle(2.6, 16777215, 0.92);
          vis.subLabel.setText("\u2605 OBSERVER SEAT");
          vis.subLabel.setColor("#5ce1ff");
          vis.subLabel.setVisible(this.screenState !== "title");
        } else if (isRulerFirst) {
          const pulse = 1 + Math.sin(this.elapsedSec * 6) * 0.12;
          vis.halo.setRadius(spriteDisplayPx * 0.65 * pulse);
          vis.halo.setFillStyle(16760405, 0.25);
          vis.halo.setStrokeStyle(2.6, 16760405, 1);
          vis.subLabel.setText("RULER POINT A");
          vis.subLabel.setColor("#ffbe55");
          vis.subLabel.setVisible(true);
        } else {
          vis.halo.setRadius(spriteDisplayPx * 0.54);
          vis.halo.setFillStyle(gal.colorInt, 0.09);
          vis.halo.setStrokeStyle(1.4, gal.colorInt, gal.visited ? 0.65 : 0.35);
          if (gal.visited && gal.isCore && this.screenState !== "title") {
            vis.subLabel.setText("\u2713 VISITED");
            vis.subLabel.setColor("#44e5a0");
            vis.subLabel.setVisible(true);
          } else {
            vis.subLabel.setVisible(false);
          }
        }
        vis.label.setY(spriteDisplayPx * 0.54 + 4);
        vis.subLabel.setY(-(spriteDisplayPx * 0.54 + 6));
        if (this.showArrows && !isObserver) {
          const dx = pos.x - obsPos.x;
          const dy = pos.y - obsPos.y;
          const distPx = Math.hypot(dx, dy);
          if (distPx > 12) {
            const nx = dx / distPx;
            const ny = dy / distPx;
            const dComoving = Math.hypot(gal.u - observer.u, gal.v - observer.v);
            const speedFactor = this.hubbleRate / DEFAULT_HUBBLE * this.scaleFactor;
            const arrowLen = import_phaser.default.Math.Clamp(dComoving * 22 * speedFactor * this.zoomScale, 20, 128);
            const startX = pos.x + nx * (spriteDisplayPx * 0.52);
            const startY = pos.y + ny * (spriteDisplayPx * 0.52);
            const endX = startX + nx * arrowLen;
            const endY = startY + ny * arrowLen;
            ov.lineStyle(1, gal.colorInt, 0.16);
            ov.beginPath();
            ov.moveTo(obsPos.x, obsPos.y);
            ov.lineTo(pos.x, pos.y);
            ov.strokePath();
            ov.lineStyle(3, gal.colorInt, 0.88);
            ov.beginPath();
            ov.moveTo(startX, startY);
            ov.lineTo(endX, endY);
            ov.strokePath();
            const headSize = 10;
            const angle = Math.atan2(ny, nx);
            ov.fillStyle(gal.colorInt, 0.95);
            ov.fillTriangle(
              endX + nx * 4,
              endY + ny * 4,
              endX - Math.cos(angle - 0.5) * headSize,
              endY - Math.sin(angle - 0.5) * headSize,
              endX - Math.cos(angle + 0.5) * headSize,
              endY - Math.sin(angle + 0.5) * headSize
            );
          }
        }
      }
      if (this.activeLaser) {
        const gA = this.galaxies.find((gal) => gal.id === this.activeLaser.fromId);
        const gB = this.galaxies.find((gal) => gal.id === this.activeLaser.toId);
        if (gA && gB) {
          const pA = this.galaxyToScreen(gA.u, gA.v);
          const pB = this.galaxyToScreen(gB.u, gB.v);
          const alpha = import_phaser.default.Math.Clamp(this.activeLaser.timer / 0.8, 0, 1);
          ov.lineStyle(7, 6087167, 0.25 * alpha);
          ov.beginPath();
          ov.moveTo(pA.x, pA.y);
          ov.lineTo(pB.x, pB.y);
          ov.strokePath();
          ov.lineStyle(2.4, 16760405, 0.95 * alpha);
          ov.beginPath();
          ov.moveTo(pA.x, pA.y);
          ov.lineTo(pB.x, pB.y);
          ov.strokePath();
          ov.lineStyle(2.2, 16760405, alpha);
          ov.strokeCircle(pA.x, pA.y, 12);
          ov.strokeCircle(pB.x, pB.y, 12);
          const midX = (pA.x + pB.x) * 0.5;
          const midY = (pA.y + pB.y) * 0.5 - 16;
          this.laserMidLabel.setPosition(midX, midY);
          this.laserMidLabel.setText(
            `d = ${this.activeLaser.distanceMly.toFixed(0)} Mly  |  v = ${this.activeLaser.speedKmS.toFixed(0)} km/s`
          );
          this.laserMidLabel.setAlpha(alpha);
          this.laserMidLabel.setVisible(true);
        } else {
          this.laserMidLabel.setVisible(false);
        }
      } else {
        this.laserMidLabel.setVisible(false);
      }
    }
    getSnapshot() {
      const coreGalaxies = this.galaxies.filter((g) => g.isCore);
      return {
        screen: this.screenState,
        scaleFactor: this.scaleFactor,
        hubbleRate: this.hubbleRate,
        isExpanding: this.isExpanding,
        showArrows: this.showArrows,
        toolMode: this.toolMode,
        observerSeatId: this.observerSeatId,
        rulerFirstId: this.rulerFirstId,
        galaxies: this.galaxies.map((g) => ({ ...g })),
        measurements: [...this.measurements],
        visitedCoreCount: coreGalaxies.filter((g) => g.visited).length,
        totalCoreCount: coreGalaxies.length,
        masterUnlocked: this.masterUnlocked,
        sandboxActive: this.sandboxActive,
        tutorialStep: this.tutorialStep
      };
    }
    emitSnapshot() {
      this.bus.emit("state:update", this.getSnapshot());
    }
  };

  // src/HubbleChart.ts
  var HubbleChart = class {
    container;
    constructor(container) {
      this.container = container;
      this.render([], 70);
    }
    render(measurements, hubbleRate) {
      const w = 256;
      const h = 152;
      const padL = 38;
      const padR = 12;
      const padT = 12;
      const padB = 26;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxD = Math.max(
        260,
        ...measurements.map((m) => Math.ceil(m.distanceMly / 50) * 50 + 30)
      );
      const maxTheoryV = maxD / MPC_TO_MLY * hubbleRate;
      const maxV = Math.max(
        5500,
        Math.ceil(maxTheoryV / 1e3) * 1e3,
        ...measurements.map((m) => Math.ceil(m.speedKmS / 1e3) * 1e3 + 500)
      );
      const toX = (d) => padL + d / maxD * plotW;
      const toY = (v) => padT + plotH - v / maxV * plotH;
      const gridLines = [];
      for (let i = 1; i <= 3; i++) {
        const gy = padT + plotH * i / 4;
        gridLines.push(
          `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="rgba(148,179,255,0.14)" stroke-dasharray="3 3" />`
        );
        const gx = padL + plotW * i / 4;
        gridLines.push(
          `<line x1="${gx.toFixed(1)}" y1="${padT}" x2="${gx.toFixed(1)}" y2="${padT + plotH}" stroke="rgba(148,179,255,0.14)" stroke-dasharray="3 3" />`
        );
      }
      const endD = Math.min(maxD, maxV / hubbleRate * MPC_TO_MLY);
      const endV = endD / MPC_TO_MLY * hubbleRate;
      const lineX2 = toX(endD);
      const lineY2 = toY(endV);
      const points = measurements.map((m, idx) => {
        const cx = toX(m.distanceMly);
        const cy = toY(m.speedKmS);
        const isLatest = idx === measurements.length - 1;
        return `
          <g>
            ${isLatest ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="8" fill="${m.observerColorHex}" opacity="0.28" />` : ""}
            <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isLatest ? 4.8 : 3.8}" fill="${m.observerColorHex}" stroke="#ffffff" stroke-width="1.2">
              <title>${m.fromName} \u2194 ${m.toName}: ${m.distanceMly.toFixed(0)} Mly, ${m.speedKmS.toFixed(0)} km/s</title>
            </circle>
          </g>
        `;
      }).join("");
      const midDLabel = Math.round(maxD / 2);
      const midVLabel = Math.round(maxV / 2 / 100) * 100;
      this.container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Hubble Expansion Chart plotting recession speed against distance">
        ${gridLines.join("")}
        <!-- Axes -->
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#7b96cf" stroke-width="1.4" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#7b96cf" stroke-width="1.4" />

        <!-- Theoretical Hubble Law Line -->
        <line x1="${toX(0).toFixed(1)}" y1="${toY(0).toFixed(1)}" x2="${lineX2.toFixed(1)}" y2="${lineY2.toFixed(1)}"
              stroke="#5ce1ff" stroke-width="2" stroke-dasharray="5 3" opacity="0.82" />
        <text x="${Math.min(lineX2 - 4, w - padR - 4).toFixed(1)}" y="${Math.max(padT + 11, lineY2 - 5).toFixed(1)}"
              text-anchor="end" fill="#5ce1ff" font-size="9" font-family="Space Mono, monospace">v = H\xB7d</text>

        <!-- Plotted Measurements -->
        ${points}

        <!-- Axis Tick Labels -->
        <text x="${padL - 4}" y="${padT + 4}" text-anchor="end" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">${maxV}</text>
        <text x="${padL - 4}" y="${(padT + plotH / 2 + 3).toFixed(1)}" text-anchor="end" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">${midVLabel}</text>
        <text x="${padL - 4}" y="${padT + plotH + 3}" text-anchor="end" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">0</text>

        <text x="${(padL + plotW / 2).toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">${midDLabel}</text>
        <text x="${w - padR}" y="${h - 10}" text-anchor="end" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">${maxD}</text>

        <!-- Axis Titles -->
        <text x="${padL + plotW / 2}" y="${h - 1}" text-anchor="middle" fill="#eef5ff" font-size="9" font-weight="700" font-family="Chakra Petch, sans-serif">Distance d (Mly)</text>
        <text x="10" y="${padT + plotH / 2}" text-anchor="middle" fill="#eef5ff" font-size="9" font-weight="700" font-family="Chakra Petch, sans-serif" transform="rotate(-90 10 ${padT + plotH / 2})">Speed (km/s)</text>
      </svg>
    `;
    }
  };

  // src/HudController.ts
  var HudController = class {
    scene;
    audio;
    bus;
    chart;
    // DOM refs
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    btnStartSandbox = document.getElementById("btn-start-sandbox");
    gameplayHud = document.getElementById("gameplay-hud");
    hudSeatName = document.getElementById("hud-seat-name");
    seatPills = document.getElementById("seat-pills");
    hudMeasurePill = document.getElementById("hud-measure-pill");
    hudMeasureCount = document.getElementById("hud-measure-count");
    btnToolSeat = document.getElementById("btn-tool-seat");
    btnToolRuler = document.getElementById("btn-tool-ruler");
    btnToggleArrows = document.getElementById("btn-toggle-arrows");
    btnGlossary = document.getElementById("btn-glossary");
    btnChartToggle = document.getElementById("btn-chart-toggle");
    btnChartClose = document.getElementById("btn-chart-close");
    btnMute = document.getElementById("btn-mute");
    rulerBanner = document.getElementById("ruler-banner");
    rulerPromptText = document.getElementById("ruler-prompt-text");
    btnRulerCancel = document.getElementById("btn-ruler-cancel");
    hubblePanel = document.getElementById("hubble-panel");
    latestReadout = document.getElementById("latest-readout");
    mascotCard = document.getElementById("mascot-card");
    mascotImgs = {
      welcome: document.getElementById("mascot-img-welcome"),
      eureka: document.getElementById("mascot-img-eureka"),
      proud: document.getElementById("mascot-img-proud")
    };
    mascotStepBadge = document.getElementById("mascot-step-badge");
    mascotTitle = document.getElementById("mascot-title");
    mascotText = document.getElementById("mascot-text");
    mascotChips = document.getElementById("mascot-chips");
    mascotGoal = document.getElementById("mascot-goal");
    btnMascotClose = document.getElementById("btn-mascot-close");
    btnMascotAction = document.getElementById("btn-mascot-action");
    btnMascotReopen = document.getElementById("btn-mascot-reopen");
    btnPlayPause = document.getElementById("btn-play-pause");
    btnStepExpand = document.getElementById("btn-step-expand");
    btnResetScale = document.getElementById("btn-reset-scale");
    sliderScale = document.getElementById("slider-scale");
    hudScaleVal = document.getElementById("hud-scale-val");
    sandboxBar = document.getElementById("sandbox-bar");
    sliderHubble = document.getElementById("slider-hubble");
    hudHVal = document.getElementById("hud-h-val");
    btnToolAdd = document.getElementById("btn-tool-add");
    btnSandboxReset = document.getElementById("btn-sandbox-reset");
    btnViewCert = document.getElementById("btn-view-cert");
    termPopover = document.getElementById("term-popover");
    popoverTitle = document.getElementById("popover-title");
    popoverPlain = document.getElementById("popover-plain");
    popoverAnalogy = document.getElementById("popover-analogy");
    btnPopoverClose = document.getElementById("btn-popover-close");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    certModal = document.getElementById("cert-modal");
    certStatSeats = document.getElementById("cert-stat-seats");
    certStatMeasures = document.getElementById("cert-stat-measures");
    btnEnterSandbox = document.getElementById("btn-enter-sandbox");
    btnReplayMission = document.getElementById("btn-replay-mission");
    mascotDismissed = false;
    activeCardIndex = 0;
    lastSnapshot = null;
    isDraggingScale = false;
    constructor(scene, audio, bus) {
      this.scene = scene;
      this.audio = audio;
      this.bus = bus;
      this.chart = new HubbleChart(document.getElementById("hubble-chart-wrap"));
      this.populateGlossary();
      this.bindEvents();
      this.updateMuteButton();
    }
    populateGlossary() {
      this.glossaryList.innerHTML = Object.values(GLOSSARY_TERMS).map(
        (t) => `
        <article class="glossary-item">
          <h4>${t.term}</h4>
          <p>${t.plain}</p>
          <p class="glossary-ex">${t.analogy}</p>
        </article>
      `
      ).join("");
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playCardChime();
        this.scene.startMission(false);
        this.showTutorialCard(0);
      });
      this.btnStartSandbox.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playCardChime();
        this.scene.startMission(true);
        this.mascotDismissed = true;
        this.mascotCard.classList.add("hidden");
        this.btnMascotReopen.classList.remove("hidden");
      });
      this.btnToolSeat.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.scene.setToolMode("seat");
      });
      this.btnToolRuler.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.scene.setToolMode(this.lastSnapshot?.toolMode === "ruler" ? "seat" : "ruler");
      });
      this.btnRulerCancel.addEventListener("click", () => {
        this.audio.playUiClick();
        this.scene.setToolMode("seat");
      });
      this.btnToggleArrows.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.scene.toggleArrows();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.glossaryModal.classList.remove("hidden");
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.audio.playUiClick();
        this.glossaryModal.classList.add("hidden");
      });
      this.btnChartToggle.addEventListener("click", () => {
        this.audio.playUiClick();
        this.hubblePanel.classList.toggle("mobile-open");
      });
      this.btnChartClose.addEventListener("click", () => {
        this.audio.playUiClick();
        this.hubblePanel.classList.remove("mobile-open");
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.btnPlayPause.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.scene.setExpanding(!(this.lastSnapshot?.isExpanding ?? false));
      });
      this.btnStepExpand.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.scene.stepExpansion();
      });
      this.btnResetScale.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.scene.setExpanding(false);
        this.scene.setScaleFactor(1, false);
      });
      this.sliderScale.addEventListener("pointerdown", () => {
        this.isDraggingScale = true;
        this.audio.unlockAndStartBgm();
      });
      this.sliderScale.addEventListener("pointerup", () => {
        this.isDraggingScale = false;
      });
      this.sliderScale.addEventListener("input", () => {
        this.scene.setExpanding(false);
        this.scene.setScaleFactor(parseFloat(this.sliderScale.value), true);
      });
      this.sliderHubble.addEventListener("input", () => {
        this.scene.setHubbleRate(parseFloat(this.sliderHubble.value));
      });
      this.btnToolAdd.addEventListener("click", () => {
        this.audio.playUiClick();
        this.scene.setToolMode(this.lastSnapshot?.toolMode === "add_galaxy" ? "seat" : "add_galaxy");
      });
      this.btnSandboxReset.addEventListener("click", () => {
        this.audio.playUiClick();
        this.scene.resetSandboxGrid();
      });
      this.btnViewCert.addEventListener("click", () => {
        this.audio.playCardChime();
        this.openCertificate();
      });
      this.btnMascotClose.addEventListener("click", () => {
        this.audio.playUiClick();
        this.mascotDismissed = true;
        this.mascotCard.classList.add("hidden");
        this.btnMascotReopen.classList.remove("hidden");
      });
      this.btnMascotAction.addEventListener("click", () => {
        this.audio.playUiClick();
        if (this.activeCardIndex === 2) {
          this.scene.setToolMode("ruler");
        }
        this.mascotDismissed = true;
        this.mascotCard.classList.add("hidden");
        this.btnMascotReopen.classList.remove("hidden");
      });
      this.btnMascotReopen.addEventListener("click", () => {
        this.audio.playCardChime();
        this.mascotDismissed = false;
        this.showTutorialCard(this.activeCardIndex);
      });
      this.btnEnterSandbox.addEventListener("click", () => {
        this.audio.playUiClick();
        this.certModal.classList.add("hidden");
        this.scene.enterSandboxMode();
      });
      this.btnReplayMission.addEventListener("click", () => {
        this.audio.playUiClick();
        this.certModal.classList.add("hidden");
        this.scene.resetMission();
        this.showTutorialCard(0);
      });
      document.addEventListener("click", (ev) => {
        const target = ev.target;
        const chip = target?.closest("[data-term]");
        if (chip) {
          const termId = chip.dataset.term;
          if (termId && GLOSSARY_TERMS[termId]) {
            this.audio.playUiClick();
            this.openTermPopover(termId);
          }
        }
      });
      this.btnPopoverClose.addEventListener("click", () => {
        this.audio.playUiClick();
        this.termPopover.classList.add("hidden");
      });
      this.termPopover.addEventListener("click", (ev) => {
        if (ev.target === this.termPopover) {
          this.audio.playUiClick();
          this.termPopover.classList.add("hidden");
        }
      });
      this.bus.on("state:update", (snap) => this.renderState(snap));
      this.bus.on("tutorial:advance", (stepIdx) => {
        this.audio.playCardChime();
        this.showTutorialCard(stepIdx);
      });
      this.bus.on("master:unlocked", () => {
        this.audio.playBadgeFanfare();
        this.openCertificate();
      });
      this.bus.on("sfx:seatShift", () => this.audio.playSeatShift());
      this.bus.on("sfx:laserPing", () => this.audio.playLaserPing());
      this.bus.on("sfx:expandTick", () => this.audio.playExpandTick());
      this.bus.on("sfx:cardChime", () => this.audio.playCardChime());
      this.bus.on("sfx:click", () => this.audio.playUiClick());
    }
    openTermPopover(termId) {
      const t = GLOSSARY_TERMS[termId];
      if (!t) return;
      this.popoverTitle.textContent = t.term;
      this.popoverPlain.textContent = t.plain;
      this.popoverAnalogy.textContent = t.analogy;
      this.termPopover.classList.remove("hidden");
    }
    showTutorialCard(index) {
      const clamped = Math.max(0, Math.min(TUTORIAL_CARDS.length - 1, index));
      this.activeCardIndex = clamped;
      const card = TUTORIAL_CARDS[clamped];
      Object.keys(this.mascotImgs).forEach((key) => {
        this.mascotImgs[key].classList.toggle("hidden", key !== card.expression);
      });
      this.mascotStepBadge.textContent = card.stepBadge;
      this.mascotTitle.textContent = card.title;
      this.mascotText.textContent = card.text;
      this.mascotGoal.textContent = card.goal;
      this.btnMascotAction.textContent = card.actionLabel;
      this.mascotChips.innerHTML = card.terms.map((id) => {
        const t = GLOSSARY_TERMS[id];
        return t ? `<button class="chip-term" data-term="${id}" type="button">\u{1F4A1} ${t.term}</button>` : "";
      }).join("");
      this.mascotDismissed = false;
      this.mascotCard.classList.remove("hidden");
      this.btnMascotReopen.classList.add("hidden");
    }
    openCertificate() {
      const snap = this.lastSnapshot;
      if (snap) {
        this.certStatSeats.textContent = `${snap.visitedCoreCount} / ${snap.totalCoreCount}`;
        this.certStatMeasures.textContent = `${snap.measurements.length}`;
      }
      this.certModal.classList.remove("hidden");
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMute.innerHTML = muted ? `<svg class="tool-svg" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8v4h3.5L11 16V4L6.5 8H3z"/><path d="M14 8l4 4M18 8l-4 4"/></svg>` : `<svg class="tool-svg" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8v4h3.5L11 16V4L6.5 8H3z"/><path d="M14 7.5a4 4 0 0 1 0 5M16.2 5.3a7 7 0 0 1 0 9.4"/></svg>`;
      this.btnMute.setAttribute("aria-label", muted ? "Unmute Sound" : "Mute Sound");
    }
    renderState(snap) {
      this.lastSnapshot = snap;
      if (snap.screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.gameplayHud.classList.add("hidden");
        this.btnStartSandbox.classList.toggle("hidden", !snap.masterUnlocked);
        return;
      }
      this.titleOverlay.classList.add("hidden");
      this.gameplayHud.classList.remove("hidden");
      const seat = snap.galaxies.find((g) => g.id === snap.observerSeatId) ?? snap.galaxies[0];
      this.hudSeatName.textContent = seat.name;
      this.hudSeatName.style.color = seat.colorHex;
      const coreGalaxies = snap.galaxies.filter((g) => g.isCore);
      this.seatPills.innerHTML = coreGalaxies.map((g) => {
        const cls = [
          "seat-pill",
          g.visited ? "visited" : "",
          g.id === snap.observerSeatId ? "current" : ""
        ].filter(Boolean).join(" ");
        return `<button class="${cls}" data-seat-id="${g.id}" type="button" title="Jump to ${g.name}">
          <span class="dot" style="background:${g.colorHex}"></span>
          <span class="pill-name">${g.shortName}</span>
        </button>`;
      }).join("");
      this.seatPills.querySelectorAll("[data-seat-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.seatId;
          if (id) {
            this.audio.unlockAndStartBgm();
            this.scene.selectSeat(id);
          }
        });
      });
      const mCount = snap.measurements.length;
      this.hudMeasureCount.textContent = mCount >= 3 ? `${mCount} \u2713` : `${mCount}/3`;
      this.hudMeasurePill.classList.toggle("complete", mCount >= 3);
      this.btnToolSeat.classList.toggle("active", snap.toolMode === "seat");
      this.btnToolRuler.classList.toggle("active", snap.toolMode === "ruler");
      this.btnToolAdd.classList.toggle("active", snap.toolMode === "add_galaxy");
      this.btnToggleArrows.classList.toggle("active", snap.showArrows);
      if (snap.toolMode === "ruler") {
        this.rulerBanner.classList.remove("hidden");
        if (snap.rulerFirstId) {
          const firstG = snap.galaxies.find((g) => g.id === snap.rulerFirstId);
          this.rulerPromptText.textContent = `Laser Ruler: Locked on ${firstG?.shortName ?? "Galaxy 1"} \u2014 click a 2nd galaxy to measure!`;
        } else {
          this.rulerPromptText.textContent = "Laser Ruler Active: Click any 2 galaxies to measure distance & recession speed";
        }
      } else if (snap.toolMode === "add_galaxy") {
        this.rulerBanner.classList.remove("hidden");
        this.rulerPromptText.textContent = `Sandbox: Click empty grid space to place a new galaxy (${snap.galaxies.length}/12)`;
      } else {
        this.rulerBanner.classList.add("hidden");
      }
      this.btnPlayPause.textContent = snap.isExpanding ? "\u23F8 Pause" : "\u25B6 Expand";
      this.hudScaleVal.textContent = `${snap.scaleFactor.toFixed(2)}\xD7`;
      if (!this.isDraggingScale) {
        this.sliderScale.value = snap.scaleFactor.toFixed(2);
      }
      this.sandboxBar.classList.toggle("hidden", !snap.sandboxActive);
      this.hudHVal.textContent = `${Math.round(snap.hubbleRate)}`;
      this.sliderHubble.value = `${Math.round(snap.hubbleRate)}`;
      this.chart.render(snap.measurements, snap.hubbleRate);
      const latest = snap.measurements[snap.measurements.length - 1];
      if (latest) {
        this.latestReadout.innerHTML = `
        <div class="readout-pair">${latest.fromName} \u2194 ${latest.toName}</div>
        <div class="readout-metrics mono">
          <span>d = ${latest.distanceMly.toFixed(0)} Mly</span>
          <span>v = ${latest.speedKmS.toFixed(0)} km/s</span>
        </div>
        <div class="readout-plain">
          At scale <strong>${latest.scaleAtMeasure.toFixed(2)}\xD7</strong>, space stretching pushes them apart at <strong>${latest.speedKmS.toFixed(0)} km/s</strong>\u2014same speed from every seat!
        </div>
      `;
      } else {
        this.latestReadout.innerHTML = '<div class="readout-empty">Use the <strong>Laser Ruler</strong> on any two galaxies to plot a point on the Hubble line!</div>';
      }
      if (this.mascotDismissed) {
        this.mascotCard.classList.add("hidden");
        this.btnMascotReopen.classList.remove("hidden");
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "cosmic_center_illusion_progress_v1";
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    masterUnlocked: false,
    bestMeasurements: 0,
    visitedCoreIds: ["aurora"],
    muted: false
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
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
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
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const bus = new eventemitter3_default();
    const audio = new CosmicAudio();
    void audio.preload();
    const savedRaw = await loadState(SAVE_KEY, DEFAULT_PROGRESS);
    const progress = {
      ...DEFAULT_PROGRESS,
      ...savedRaw && typeof savedRaw === "object" ? savedRaw : {},
      visitedCoreIds: Array.isArray(savedRaw?.visitedCoreIds) ? savedRaw.visitedCoreIds : [...DEFAULT_PROGRESS.visitedCoreIds]
    };
    if (progress.muted) {
      audio.setMuted(true);
    }
    const scene = new CosmicScene(bus);
    const hud = new HudController(scene, audio, bus);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      backgroundColor: "#070b18",
      width: window.innerWidth,
      height: window.innerHeight,
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [scene]
    });
    const handle = {
      state: {
        screen: "title",
        score: 0,
        lives: 5,
        player: { x: 0, y: 0, seat: "aurora" },
        scaleFactor: 1,
        hubbleRate: 70,
        visitedSeats: 1,
        measurements: 0,
        masterUnlocked: progress.masterUnlocked,
        sandboxActive: progress.masterUnlocked
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        scene.setExpanding(false);
      },
      resume() {
        scene.setExpanding(true);
      },
      selectSeat(galaxyId) {
        scene.selectSeat(galaxyId);
      },
      setTool(mode) {
        scene.setToolMode(mode);
      },
      measurePair(idA, idB) {
        scene.measurePair(idA, idB);
      },
      setScale(a) {
        scene.setScaleFactor(a, true);
      },
      startMission() {
        scene.startMission(false);
      }
    };
    window.game = handle;
    let latestSnap = null;
    bus.on("state:update", (snap) => {
      latestSnap = snap;
      const seat = snap.galaxies.find((g) => g.id === snap.observerSeatId) ?? snap.galaxies[0];
      handle.state.screen = snap.screen === "title" ? "title" : "playing";
      handle.state.score = snap.visitedCoreCount * 100 + snap.measurements.length * 50;
      handle.state.lives = snap.totalCoreCount;
      handle.state.player = { x: seat.u, y: seat.v, seat: seat.id };
      handle.state.scaleFactor = Number(snap.scaleFactor.toFixed(2));
      handle.state.hubbleRate = snap.hubbleRate;
      handle.state.visitedSeats = snap.visitedCoreCount;
      handle.state.measurements = snap.measurements.length;
      handle.state.masterUnlocked = snap.masterUnlocked;
      handle.state.sandboxActive = snap.sandboxActive;
    });
    bus.once("scene:ready", () => {
      scene.hydrateProgress(progress.masterUnlocked, progress.visitedCoreIds);
    });
    bus.on("master:unlocked", () => {
      const snap = scene.getSnapshot();
      const nextSave = {
        schemaVersion: 1,
        masterUnlocked: true,
        bestMeasurements: Math.max(progress.bestMeasurements, snap.measurements.length),
        visitedCoreIds: snap.galaxies.filter((g) => g.isCore && g.visited).map((g) => g.id),
        muted: audio.isMuted()
      };
      void saveState(SAVE_KEY, nextSave);
    });
    registerAutoSave(
      () => {
        if (!latestSnap) return null;
        return {
          [SAVE_KEY]: {
            schemaVersion: 1,
            masterUnlocked: latestSnap.masterUnlocked,
            bestMeasurements: Math.max(progress.bestMeasurements, latestSnap.measurements.length),
            visitedCoreIds: latestSnap.galaxies.filter((g) => g.isCore && g.visited).map((g) => g.id),
            muted: audio.isMuted()
          }
        };
      },
      { intervalMs: 12e3 }
    );
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    void hud;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWZHYXVrNS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL0Nvc21pY1NjZW5lLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy9IdWJibGVDaGFydC50cyIsICIuLi9zcmMvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDb3NtaWNBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ29zbWljU2NlbmUgfSBmcm9tICcuL0Nvc21pY1NjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL0h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHR5cGUgeyBHYW1lU25hcHNob3QsIFBlcnNpc3RlZFByb2dyZXNzLCBUb29sTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjb3NtaWNfY2VudGVyX2lsbHVzaW9uX3Byb2dyZXNzX3YxJztcblxuY29uc3QgREVGQVVMVF9QUk9HUkVTUzogUGVyc2lzdGVkUHJvZ3Jlc3MgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIG1hc3RlclVubG9ja2VkOiBmYWxzZSxcbiAgYmVzdE1lYXN1cmVtZW50czogMCxcbiAgdmlzaXRlZENvcmVJZHM6IFsnYXVyb3JhJ10sXG4gIG11dGVkOiBmYWxzZSxcbn07XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIGFueSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIGN1cmF0ZWQgZm9udHMgYXJlIGxvYWRlZCBiZWZvcmUgUGhhc2VyIGRyYXdzIGNhbnZhcyBsYWJlbHNcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBidXMgPSBuZXcgRXZlbnRFbWl0dGVyKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IENvc21pY0F1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNhdmVkUmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBlcnNpc3RlZFByb2dyZXNzPihTQVZFX0tFWSwgREVGQVVMVF9QUk9HUkVTUyk7XG4gIGNvbnN0IHByb2dyZXNzOiBQZXJzaXN0ZWRQcm9ncmVzcyA9IHtcbiAgICAuLi5ERUZBVUxUX1BST0dSRVNTLFxuICAgIC4uLihzYXZlZFJhdyAmJiB0eXBlb2Ygc2F2ZWRSYXcgPT09ICdvYmplY3QnID8gc2F2ZWRSYXcgOiB7fSksXG4gICAgdmlzaXRlZENvcmVJZHM6IEFycmF5LmlzQXJyYXkoc2F2ZWRSYXc/LnZpc2l0ZWRDb3JlSWRzKVxuICAgICAgPyBzYXZlZFJhdy52aXNpdGVkQ29yZUlkc1xuICAgICAgOiBbLi4uREVGQVVMVF9QUk9HUkVTUy52aXNpdGVkQ29yZUlkc10sXG4gIH07XG5cbiAgaWYgKHByb2dyZXNzLm11dGVkKSB7XG4gICAgYXVkaW8uc2V0TXV0ZWQodHJ1ZSk7XG4gIH1cblxuICBjb25zdCBzY2VuZSA9IG5ldyBDb3NtaWNTY2VuZShidXMpO1xuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihzY2VuZSwgYXVkaW8sIGJ1cyk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcwYjE4JyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHBvc3RCb290OiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyBhbmQgaW5zcGVjdGlvblxuICBjb25zdCBoYW5kbGUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgbGl2ZXM6IDUsXG4gICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCwgc2VhdDogJ2F1cm9yYScgfSxcbiAgICAgIHNjYWxlRmFjdG9yOiAxLjAsXG4gICAgICBodWJibGVSYXRlOiA3MCxcbiAgICAgIHZpc2l0ZWRTZWF0czogMSxcbiAgICAgIG1lYXN1cmVtZW50czogMCxcbiAgICAgIG1hc3RlclVubG9ja2VkOiBwcm9ncmVzcy5tYXN0ZXJVbmxvY2tlZCxcbiAgICAgIHNhbmRib3hBY3RpdmU6IHByb2dyZXNzLm1hc3RlclVubG9ja2VkLFxuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICBzY2VuZS5zZXRFeHBhbmRpbmcoZmFsc2UpO1xuICAgIH0sXG4gICAgcmVzdW1lKCk6IHZvaWQge1xuICAgICAgc2NlbmUuc2V0RXhwYW5kaW5nKHRydWUpO1xuICAgIH0sXG4gICAgc2VsZWN0U2VhdChnYWxheHlJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgICBzY2VuZS5zZWxlY3RTZWF0KGdhbGF4eUlkKTtcbiAgICB9LFxuICAgIHNldFRvb2wobW9kZTogVG9vbE1vZGUpOiB2b2lkIHtcbiAgICAgIHNjZW5lLnNldFRvb2xNb2RlKG1vZGUpO1xuICAgIH0sXG4gICAgbWVhc3VyZVBhaXIoaWRBOiBzdHJpbmcsIGlkQjogc3RyaW5nKTogdm9pZCB7XG4gICAgICBzY2VuZS5tZWFzdXJlUGFpcihpZEEsIGlkQik7XG4gICAgfSxcbiAgICBzZXRTY2FsZShhOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgIHNjZW5lLnNldFNjYWxlRmFjdG9yKGEsIHRydWUpO1xuICAgIH0sXG4gICAgc3RhcnRNaXNzaW9uKCk6IHZvaWQge1xuICAgICAgc2NlbmUuc3RhcnRNaXNzaW9uKGZhbHNlKTtcbiAgICB9LFxuICB9O1xuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcblxuICAvLyBLZWVwIHdpbmRvdy5nYW1lLnN0YXRlIGFuZCBwZXJzaXN0ZW5jZSBzeW5jaHJvbml6ZWRcbiAgbGV0IGxhdGVzdFNuYXA6IEdhbWVTbmFwc2hvdCB8IG51bGwgPSBudWxsO1xuICBidXMub24oJ3N0YXRlOnVwZGF0ZScsIChzbmFwOiBHYW1lU25hcHNob3QpID0+IHtcbiAgICBsYXRlc3RTbmFwID0gc25hcDtcbiAgICBjb25zdCBzZWF0ID0gc25hcC5nYWxheGllcy5maW5kKChnKSA9PiBnLmlkID09PSBzbmFwLm9ic2VydmVyU2VhdElkKSA/PyBzbmFwLmdhbGF4aWVzWzBdO1xuICAgIGhhbmRsZS5zdGF0ZS5zY3JlZW4gPSBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJyA/ICd0aXRsZScgOiAncGxheWluZyc7XG4gICAgaGFuZGxlLnN0YXRlLnNjb3JlID0gc25hcC52aXNpdGVkQ29yZUNvdW50ICogMTAwICsgc25hcC5tZWFzdXJlbWVudHMubGVuZ3RoICogNTA7XG4gICAgaGFuZGxlLnN0YXRlLmxpdmVzID0gc25hcC50b3RhbENvcmVDb3VudDtcbiAgICBoYW5kbGUuc3RhdGUucGxheWVyID0geyB4OiBzZWF0LnUsIHk6IHNlYXQudiwgc2VhdDogc2VhdC5pZCB9O1xuICAgIGhhbmRsZS5zdGF0ZS5zY2FsZUZhY3RvciA9IE51bWJlcihzbmFwLnNjYWxlRmFjdG9yLnRvRml4ZWQoMikpO1xuICAgIGhhbmRsZS5zdGF0ZS5odWJibGVSYXRlID0gc25hcC5odWJibGVSYXRlO1xuICAgIGhhbmRsZS5zdGF0ZS52aXNpdGVkU2VhdHMgPSBzbmFwLnZpc2l0ZWRDb3JlQ291bnQ7XG4gICAgaGFuZGxlLnN0YXRlLm1lYXN1cmVtZW50cyA9IHNuYXAubWVhc3VyZW1lbnRzLmxlbmd0aDtcbiAgICBoYW5kbGUuc3RhdGUubWFzdGVyVW5sb2NrZWQgPSBzbmFwLm1hc3RlclVubG9ja2VkO1xuICAgIGhhbmRsZS5zdGF0ZS5zYW5kYm94QWN0aXZlID0gc25hcC5zYW5kYm94QWN0aXZlO1xuICB9KTtcblxuICBidXMub25jZSgnc2NlbmU6cmVhZHknLCAoKSA9PiB7XG4gICAgc2NlbmUuaHlkcmF0ZVByb2dyZXNzKHByb2dyZXNzLm1hc3RlclVubG9ja2VkLCBwcm9ncmVzcy52aXNpdGVkQ29yZUlkcyk7XG4gIH0pO1xuXG4gIGJ1cy5vbignbWFzdGVyOnVubG9ja2VkJywgKCkgPT4ge1xuICAgIGNvbnN0IHNuYXAgPSBzY2VuZS5nZXRTbmFwc2hvdCgpO1xuICAgIGNvbnN0IG5leHRTYXZlOiBQZXJzaXN0ZWRQcm9ncmVzcyA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBtYXN0ZXJVbmxvY2tlZDogdHJ1ZSxcbiAgICAgIGJlc3RNZWFzdXJlbWVudHM6IE1hdGgubWF4KHByb2dyZXNzLmJlc3RNZWFzdXJlbWVudHMsIHNuYXAubWVhc3VyZW1lbnRzLmxlbmd0aCksXG4gICAgICB2aXNpdGVkQ29yZUlkczogc25hcC5nYWxheGllcy5maWx0ZXIoKGcpID0+IGcuaXNDb3JlICYmIGcudmlzaXRlZCkubWFwKChnKSA9PiBnLmlkKSxcbiAgICAgIG11dGVkOiBhdWRpby5pc011dGVkKCksXG4gICAgfTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgbmV4dFNhdmUpO1xuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+IHtcbiAgICAgIGlmICghbGF0ZXN0U25hcCkgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBbU0FWRV9LRVldOiB7XG4gICAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgICBtYXN0ZXJVbmxvY2tlZDogbGF0ZXN0U25hcC5tYXN0ZXJVbmxvY2tlZCxcbiAgICAgICAgICBiZXN0TWVhc3VyZW1lbnRzOiBNYXRoLm1heChwcm9ncmVzcy5iZXN0TWVhc3VyZW1lbnRzLCBsYXRlc3RTbmFwLm1lYXN1cmVtZW50cy5sZW5ndGgpLFxuICAgICAgICAgIHZpc2l0ZWRDb3JlSWRzOiBsYXRlc3RTbmFwLmdhbGF4aWVzLmZpbHRlcigoZykgPT4gZy5pc0NvcmUgJiYgZy52aXNpdGVkKS5tYXAoKGcpID0+IGcuaWQpLFxuICAgICAgICAgIG11dGVkOiBhdWRpby5pc011dGVkKCksXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEtlZXAgcmVmZXJlbmNlIHNvIGJ1bmRsZXJzL1RTIGRvbid0IGZsYWcgaHVkIHVudXNlZFxuICB2b2lkIGh1ZDtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBDb3NtaWNBdWRpbyB7XG4gIHByaXZhdGUgbWdyID0gY3JlYXRlQXVkaW8oe1xuICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb3NtaWNfY2VudGVyX2lsbHVzaW9uX211dGVkJyxcbiAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDUwLFxuICB9KTtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vY29zbWljX2FtYmllbnQubXAzJyxcbiAgICAgIHNlYXRTaGlmdDogJ2Fzc2V0cy9hdWRpby9zZnhfc2VhdF9zaGlmdC53YXYnLFxuICAgICAgbGFzZXJQaW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF9sYXNlcl9waW5nLndhdicsXG4gICAgICBleHBhbmRUaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9leHBhbmRfdGljay53YXYnLFxuICAgICAgY2FyZENoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jYXJkX2NoaW1lLndhdicsXG4gICAgICBiYWRnZUZhbmZhcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2JhZGdlX2ZhbmZhcmUud2F2JyxcbiAgICAgIHVpQ2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNlYXRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdzZWF0U2hpZnQnLCB7IHZvbHVtZTogMC43LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwbGF5TGFzZXJQaW5nKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2xhc2VyUGluZycsIHsgdm9sdW1lOiAwLjc1LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5RXhwYW5kVGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdleHBhbmRUaWNrJywgeyB2b2x1bWU6IDAuMzUsIG1pbkdhcE1zOiAxMTAsIGppdHRlcjogMC4wNiB9KTtcbiAgfVxuXG4gIHBsYXlDYXJkQ2hpbWUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2FyZENoaW1lJywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgfVxuXG4gIHBsYXlCYWRnZUZhbmZhcmUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnYmFkZ2VGYW5mYXJlJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd1aUNsaWNrJywgeyB2b2x1bWU6IDAuNDUsIG1pbkdhcE1zOiA0MCB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9ICF0aGlzLm1nci5pc011dGVkKCk7XG4gICAgdGhpcy5tZ3Iuc2V0TXV0ZWQobmV4dCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubWdyLnNldE11dGVkKG11dGVkKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQge1xuICBCQVNFX0NFTExfUFgsXG4gIGNyZWF0ZUluaXRpYWxHYWxheGllcyxcbiAgREVGQVVMVF9IVUJCTEUsXG4gIEVYVFJBX1NBTkRCT1hfTkFNRVMsXG4gIEVYVFJBX1NQUklURV9QT09MLFxuICBNQVhfU0NBTEUsXG4gIE1JTl9TQ0FMRSxcbiAgTVBDX1RPX01MWSxcbiAgVU5JVF9UT19NUEMsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgdHlwZSB7XG4gIEdhbGF4eU5vZGUsXG4gIEdhbWVTbmFwc2hvdCxcbiAgTWVhc3VyZW1lbnRSZWNvcmQsXG4gIFNjcmVlblN0YXRlLFxuICBUb29sTW9kZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBHYWxheHlWaXN1YWwge1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBoYWxvOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN1YkxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaGl0Wm9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG59XG5cbmludGVyZmFjZSBBY3RpdmVMYXNlckJlYW0ge1xuICBmcm9tSWQ6IHN0cmluZztcbiAgdG9JZDogc3RyaW5nO1xuICBkaXN0YW5jZU1seTogbnVtYmVyO1xuICBzcGVlZEttUzogbnVtYmVyO1xuICB0aW1lcjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ29zbWljU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgcmVhZG9ubHkgYnVzOiBFdmVudEVtaXR0ZXI7XG5cbiAgLy8gU2ltdWxhdGlvbiBTdGF0ZVxuICBwcml2YXRlIHNjcmVlblN0YXRlOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgZ2FsYXhpZXM6IEdhbGF4eU5vZGVbXSA9IGNyZWF0ZUluaXRpYWxHYWxheGllcygpO1xuICBwcml2YXRlIG9ic2VydmVyU2VhdElkID0gJ2F1cm9yYSc7XG4gIHByaXZhdGUgc2NhbGVGYWN0b3IgPSAxLjA7XG4gIHByaXZhdGUgaHViYmxlUmF0ZSA9IERFRkFVTFRfSFVCQkxFO1xuICBwcml2YXRlIGlzRXhwYW5kaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgZXhwYW5kRGlyID0gMTtcbiAgcHJpdmF0ZSBzaG93QXJyb3dzID0gdHJ1ZTtcbiAgcHJpdmF0ZSB0b29sTW9kZTogVG9vbE1vZGUgPSAnc2VhdCc7XG4gIHByaXZhdGUgcnVsZXJGaXJzdElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtZWFzdXJlbWVudHM6IE1lYXN1cmVtZW50UmVjb3JkW10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0TWVhc3VyZUlkID0gMTtcbiAgcHJpdmF0ZSBtYXN0ZXJVbmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNhbmRib3hBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuXG4gIC8vIFNtb290aCBjYW1lcmEgZm9jdXMgaW4gY29tb3ZpbmcgY29vcmRpbmF0ZXMgKHUsIHYpXG4gIHByaXZhdGUgZm9jdXNVID0gMDtcbiAgcHJpdmF0ZSBmb2N1c1YgPSAwO1xuICBwcml2YXRlIHRhcmdldEZvY3VzVSA9IDA7XG4gIHByaXZhdGUgdGFyZ2V0Rm9jdXNWID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkU2VjID0gMDtcbiAgcHJpdmF0ZSBsYXN0VGlja1NjYWxlID0gMS4wO1xuXG4gIC8vIFZpc3VhbCBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGdyaWRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2FsYXh5VmlzdWFscyA9IG5ldyBNYXA8c3RyaW5nLCBHYWxheHlWaXN1YWw+KCk7XG4gIHByaXZhdGUgbGFzZXJNaWRMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGFjdGl2ZUxhc2VyOiBBY3RpdmVMYXNlckJlYW0gfCBudWxsID0gbnVsbDtcblxuICAvLyBSZXNwb25zaXZlIHZpZXdwb3J0IGNlbnRlciAob2Zmc2V0cyBzbGlnaHRseSBvbiBkZXNrdG9wIHNvIHJpZ2h0IEh1YmJsZSBwYW5lbCBkb2Vzbid0IGNyb3dkIGNlbnRlcilcbiAgcHJpdmF0ZSB2aWV3VyA9IDEyODA7XG4gIHByaXZhdGUgdmlld0ggPSA3MjA7XG4gIHByaXZhdGUgY2VudGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSBjZW50ZXJZID0gMzYwO1xuICBwcml2YXRlIHpvb21TY2FsZSA9IDEuMDtcblxuICAvLyBTdGFyZmllbGQgYW1iaWVudCBwb2ludHNcbiAgcHJpdmF0ZSBhbWJpZW50U3RhcnM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHI6IG51bWJlcjsgcGhhc2U6IG51bWJlcjsgYWxwaGE6IG51bWJlciB9PiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGJ1czogRXZlbnRFbWl0dGVyKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdDb3NtaWNTY2VuZScgfSk7XG4gICAgdGhpcy5idXMgPSBidXM7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVlcF9zcGFjZV9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvZGVlcF9zcGFjZV9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dhbGF4eV9hdXJvcmEnLCAnYXNzZXRzL3Nwcml0ZXMvZ2FsYXh5X2F1cm9yYS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dhbGF4eV9hbWJlcicsICdhc3NldHMvc3ByaXRlcy9nYWxheHlfYW1iZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnYWxheHlfcm9zZScsICdhc3NldHMvc3ByaXRlcy9nYWxheHlfcm9zZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dhbGF4eV9lbWVyYWxkJywgJ2Fzc2V0cy9zcHJpdGVzL2dhbGF4eV9lbWVyYWxkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2FsYXh5X3Zpb2xldCcsICdhc3NldHMvc3ByaXRlcy9nYWxheHlfdmlvbGV0LnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZ2FsYXh5VmlzdWFscy5jbGVhcigpO1xuICAgIHRoaXMuYWN0aXZlTGFzZXIgPSBudWxsO1xuICAgIHRoaXMuYW1iaWVudFN0YXJzID0gW107XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY1OyBpKyspIHtcbiAgICAgIHRoaXMuYW1iaWVudFN0YXJzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICByOiAwLjggKyBNYXRoLnJhbmRvbSgpICogMS42LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBhbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjU1LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCwgJ2RlZXBfc3BhY2VfYmcnKS5zZXRPcmlnaW4oMCwgMCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldERlcHRoKDApO1xuXG4gICAgdGhpcy5ncmlkR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMub3ZlcmxheUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMik7XG5cbiAgICB0aGlzLmxhc2VyTWlkTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoOSwgMTcsIDM4LCAwLjkyKScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogNCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDIwKVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gUmVidWlsZCBnYWxheHkgdmlzdWFsc1xuICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmdhbGF4aWVzKSB7XG4gICAgICB0aGlzLmNyZWF0ZUdhbGF4eVZpc3VhbChnKTtcbiAgICB9XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGNsaWNrIGhhbmRsZXIgZm9yIFNhbmRib3ggXCIrIEFkZCBHYWxheHlcIlxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLCBjdXJyZW50bHlPdmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdFtdKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3RpdGxlJykgcmV0dXJuO1xuICAgICAgaWYgKGN1cnJlbnRseU92ZXIubGVuZ3RoID4gMCkgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMudG9vbE1vZGUgPT09ICdhZGRfZ2FsYXh5JyAmJiB0aGlzLnNhbmRib3hBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5hZGRTYW5kYm94R2FsYXh5QXRTY3JlZW4ocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy51cGRhdGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIGNvbnN0IG9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIG9uUmVzaXplKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6cmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52aWV3VyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgzMjAsIGhlaWdodCk7XG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFNpemUodGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgfVxuXG4gICAgLy8gU2hpZnQgdmlzdWFsIGNlbnRlciBzbGlnaHRseSBsZWZ0IG9uIHdpZGUgc2NyZWVucyB3aGVyZSBIdWJibGUgcGFuZWwgc2l0cyBvbiB0aGUgcmlnaHRcbiAgICBjb25zdCBoYXNSaWdodFBhbmVsID0gdGhpcy52aWV3VyA+IDcyMCAmJiB0aGlzLnNjcmVlblN0YXRlICE9PSAndGl0bGUnO1xuICAgIGNvbnN0IHJpZ2h0UGFuZWxPZmZzZXQgPSBoYXNSaWdodFBhbmVsID8gKHRoaXMudmlld1cgPiA5NjAgPyAxMzAgOiAxMDApIDogMDtcbiAgICB0aGlzLmNlbnRlclggPSAodGhpcy52aWV3VyAtIHJpZ2h0UGFuZWxPZmZzZXQpICogMC41O1xuICAgIHRoaXMuY2VudGVyWSA9IHRoaXMudmlld0ggKiAwLjQ5O1xuXG4gICAgLy8gRml0IDUgZ2FsYXhpZXMgbmljZWx5IG9uIGJvdGggZGVza3RvcCBhbmQgcG9ydHJhaXQgcGhvbmVzXG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odGhpcy52aWV3VyAtIHJpZ2h0UGFuZWxPZmZzZXQsIHRoaXMudmlld0gpO1xuICAgIHRoaXMuem9vbVNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAobWluRGltIC8gNjQwLCAwLjU0LCAxLjE1KTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlR2FsYXh5VmlzdWFsKGc6IEdhbGF4eU5vZGUpOiB2b2lkIHtcbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkpLnNldERlcHRoKDgpO1xuXG4gICAgY29uc3QgaGFsbyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCA0NCwgZy5jb2xvckludCwgMC4xNik7XG4gICAgaGFsby5zZXRTdHJva2VTdHlsZSgyLjIsIGcuY29sb3JJbnQsIDAuNzgpO1xuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgZy5zcHJpdGVLZXkpO1xuICAgIHNwcml0ZS5zZXREaXNwbGF5U2l6ZSg3NiwgNzYpO1xuXG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgNDQsIGcubmFtZSwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2VlZjVmZicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoOCwgMTQsIDMyLCAwLjgyKScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKTtcblxuICAgIGNvbnN0IHN1YkxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC00OCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyM1Y2UxZmYnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDgsIDE0LCAzMiwgMC44OCknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDIgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIGNvbnN0IGhpdFpvbmUgPSB0aGlzLmFkZC56b25lKDAsIDAsIDkyLCA5Mikuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVHYWxheHlDbGljayhnLmlkKTtcbiAgICB9KTtcbiAgICBoaXRab25lLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgIHNwcml0ZS5zZXRTY2FsZShzcHJpdGUuc2NhbGVYICogMS4wOCk7XG4gICAgfSk7XG4gICAgaGl0Wm9uZS5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgIHNwcml0ZS5zZXREaXNwbGF5U2l6ZSg3NiwgNzYpO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLmFkZChbaGFsbywgc3ByaXRlLCBsYWJlbCwgc3ViTGFiZWwsIGhpdFpvbmVdKTtcbiAgICB0aGlzLmdhbGF4eVZpc3VhbHMuc2V0KGcuaWQsIHsgY29udGFpbmVyLCBzcHJpdGUsIGhhbG8sIGxhYmVsLCBzdWJMYWJlbCwgaGl0Wm9uZSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2FsYXh5VG9TY3JlZW4odTogbnVtYmVyLCB2OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGNlbGxQeCA9IEJBU0VfQ0VMTF9QWCAqIHRoaXMuc2NhbGVGYWN0b3IgKiB0aGlzLnpvb21TY2FsZTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5jZW50ZXJYICsgKHUgLSB0aGlzLmZvY3VzVSkgKiBjZWxsUHgsXG4gICAgICB5OiB0aGlzLmNlbnRlclkgKyAodiAtIHRoaXMuZm9jdXNWKSAqIGNlbGxQeCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub0NvbW92aW5nKHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiB7IHU6IG51bWJlcjsgdjogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGNlbGxQeCA9IEJBU0VfQ0VMTF9QWCAqIHRoaXMuc2NhbGVGYWN0b3IgKiB0aGlzLnpvb21TY2FsZTtcbiAgICByZXR1cm4ge1xuICAgICAgdTogdGhpcy5mb2N1c1UgKyAoc3ggLSB0aGlzLmNlbnRlclgpIC8gY2VsbFB4LFxuICAgICAgdjogdGhpcy5mb2N1c1YgKyAoc3kgLSB0aGlzLmNlbnRlclkpIC8gY2VsbFB4LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUdhbGF4eUNsaWNrKGdhbGF4eUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3RpdGxlJykgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMudG9vbE1vZGUgPT09ICdydWxlcicpIHtcbiAgICAgIGlmICghdGhpcy5ydWxlckZpcnN0SWQpIHtcbiAgICAgICAgdGhpcy5ydWxlckZpcnN0SWQgPSBnYWxheHlJZDtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgnc2Z4OmNsaWNrJyk7XG4gICAgICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnJ1bGVyRmlyc3RJZCA9PT0gZ2FsYXh5SWQpIHtcbiAgICAgICAgLy8gRGVzZWxlY3QgaWYgc2FtZSBnYWxheHkgdGFwcGVkIHR3aWNlXG4gICAgICAgIHRoaXMucnVsZXJGaXJzdElkID0gbnVsbDtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgnc2Z4OmNsaWNrJyk7XG4gICAgICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMubWVhc3VyZVBhaXIodGhpcy5ydWxlckZpcnN0SWQsIGdhbGF4eUlkKTtcbiAgICAgIHRoaXMucnVsZXJGaXJzdElkID0gbnVsbDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBEZWZhdWx0OiBzaGlmdCBPYnNlcnZlciBTZWF0XG4gICAgdGhpcy5zZWxlY3RTZWF0KGdhbGF4eUlkKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE1pc3Npb24ob3BlblNhbmRib3ggPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSBvcGVuU2FuZGJveCA/ICdzYW5kYm94JyA6ICdwbGF5aW5nJztcbiAgICB0aGlzLnNhbmRib3hBY3RpdmUgPSBvcGVuU2FuZGJveCB8fCB0aGlzLm1hc3RlclVubG9ja2VkO1xuICAgIHRoaXMuaXNFeHBhbmRpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNjYWxlRmFjdG9yID0gMS4wO1xuICAgIHRoaXMudXBkYXRlTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0TWlzc2lvbigpOiB2b2lkIHtcbiAgICB0aGlzLmdhbGF4aWVzID0gY3JlYXRlSW5pdGlhbEdhbGF4aWVzKCk7XG4gICAgdGhpcy5yZWJ1aWxkQWxsR2FsYXh5VmlzdWFscygpO1xuICAgIHRoaXMub2JzZXJ2ZXJTZWF0SWQgPSAnYXVyb3JhJztcbiAgICB0aGlzLmZvY3VzVSA9IDA7XG4gICAgdGhpcy5mb2N1c1YgPSAwO1xuICAgIHRoaXMudGFyZ2V0Rm9jdXNVID0gMDtcbiAgICB0aGlzLnRhcmdldEZvY3VzViA9IDA7XG4gICAgdGhpcy5zY2FsZUZhY3RvciA9IDEuMDtcbiAgICB0aGlzLmh1YmJsZVJhdGUgPSBERUZBVUxUX0hVQkJMRTtcbiAgICB0aGlzLmlzRXhwYW5kaW5nID0gZmFsc2U7XG4gICAgdGhpcy50b29sTW9kZSA9ICdzZWF0JztcbiAgICB0aGlzLnJ1bGVyRmlyc3RJZCA9IG51bGw7XG4gICAgdGhpcy5tZWFzdXJlbWVudHMgPSBbXTtcbiAgICB0aGlzLmFjdGl2ZUxhc2VyID0gbnVsbDtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVwZGF0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldFNhbmRib3hHcmlkKCk6IHZvaWQge1xuICAgIHRoaXMuZ2FsYXhpZXMgPSBjcmVhdGVJbml0aWFsR2FsYXhpZXMoKTtcbiAgICBmb3IgKGNvbnN0IGcgb2YgdGhpcy5nYWxheGllcykge1xuICAgICAgZy52aXNpdGVkID0gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy5yZWJ1aWxkQWxsR2FsYXh5VmlzdWFscygpO1xuICAgIHRoaXMub2JzZXJ2ZXJTZWF0SWQgPSAnYXVyb3JhJztcbiAgICB0aGlzLnRhcmdldEZvY3VzVSA9IDA7XG4gICAgdGhpcy50YXJnZXRGb2N1c1YgPSAwO1xuICAgIHRoaXMuc2NhbGVGYWN0b3IgPSAxLjA7XG4gICAgdGhpcy5odWJibGVSYXRlID0gREVGQVVMVF9IVUJCTEU7XG4gICAgdGhpcy5ydWxlckZpcnN0SWQgPSBudWxsO1xuICAgIHRoaXMuYWN0aXZlTGFzZXIgPSBudWxsO1xuICAgIHRoaXMubWVhc3VyZW1lbnRzID0gW107XG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZEFsbEdhbGF4eVZpc3VhbHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB2aXMgb2YgdGhpcy5nYWxheHlWaXN1YWxzLnZhbHVlcygpKSB7XG4gICAgICB2aXMuY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5nYWxheHlWaXN1YWxzLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBnIG9mIHRoaXMuZ2FsYXhpZXMpIHtcbiAgICAgIHRoaXMuY3JlYXRlR2FsYXh5VmlzdWFsKGcpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RTZWF0KGdhbGF4eUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmdhbGF4aWVzLmZpbmQoKGcpID0+IGcuaWQgPT09IGdhbGF4eUlkKTtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY2hhbmdlZCA9IHRoaXMub2JzZXJ2ZXJTZWF0SWQgIT09IGdhbGF4eUlkO1xuICAgIHRoaXMub2JzZXJ2ZXJTZWF0SWQgPSBnYWxheHlJZDtcbiAgICB0YXJnZXQudmlzaXRlZCA9IHRydWU7XG4gICAgdGhpcy50YXJnZXRGb2N1c1UgPSB0YXJnZXQudTtcbiAgICB0aGlzLnRhcmdldEZvY3VzViA9IHRhcmdldC52O1xuXG4gICAgaWYgKGNoYW5nZWQpIHtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3NmeDpzZWF0U2hpZnQnKTtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3R1dG9yaWFsOmFkdmFuY2UnLCAyKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idXMuZW1pdCgnc2Z4OmNsaWNrJyk7XG4gICAgfVxuXG4gICAgdGhpcy5jaGVja01hc3RlclVubG9jaygpO1xuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0VG9vbE1vZGUobW9kZTogVG9vbE1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnRvb2xNb2RlID0gbW9kZTtcbiAgICBpZiAobW9kZSAhPT0gJ3J1bGVyJykge1xuICAgICAgdGhpcy5ydWxlckZpcnN0SWQgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUFycm93cygpOiB2b2lkIHtcbiAgICB0aGlzLnNob3dBcnJvd3MgPSAhdGhpcy5zaG93QXJyb3dzO1xuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0RXhwYW5kaW5nKGV4cGFuZGluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNFeHBhbmRpbmcgPSBleHBhbmRpbmc7XG4gICAgaWYgKGV4cGFuZGluZyAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgdGhpcy5idXMuZW1pdCgndHV0b3JpYWw6YWR2YW5jZScsIDEpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBFeHBhbnNpb24oKTogdm9pZCB7XG4gICAgdGhpcy5pc0V4cGFuZGluZyA9IGZhbHNlO1xuICAgIGxldCBuZXh0ID0gdGhpcy5zY2FsZUZhY3RvciArIDAuMjU7XG4gICAgaWYgKG5leHQgPiBNQVhfU0NBTEUpIG5leHQgPSBNSU5fU0NBTEUgKyAwLjI7XG4gICAgdGhpcy5zZXRTY2FsZUZhY3RvcihuZXh0LCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTY2FsZUZhY3Rvcih2YWw6IG51bWJlciwgZnJvbVVzZXIgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBQaGFzZXIuTWF0aC5DbGFtcCh2YWwsIE1JTl9TQ0FMRSwgTUFYX1NDQUxFKTtcbiAgICB0aGlzLnNjYWxlRmFjdG9yID0gY2xhbXBlZDtcblxuICAgIGlmIChmcm9tVXNlciAmJiBNYXRoLmFicyhjbGFtcGVkIC0gdGhpcy5sYXN0VGlja1NjYWxlKSA+PSAwLjA4KSB7XG4gICAgICB0aGlzLmxhc3RUaWNrU2NhbGUgPSBjbGFtcGVkO1xuICAgICAgdGhpcy5idXMuZW1pdCgnc2Z4OmV4cGFuZFRpY2snKTtcbiAgICB9XG5cbiAgICBpZiAoZnJvbVVzZXIgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDAgJiYgTWF0aC5hYnMoY2xhbXBlZCAtIDEuMCkgPj0gMC4xNCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgdGhpcy5idXMuZW1pdCgndHV0b3JpYWw6YWR2YW5jZScsIDEpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBhY3RpdmUgbGFzZXIgYmVhbSByZWFkb3V0IGR5bmFtaWNhbGx5IGFzIHNwYWNlIHN0cmV0Y2hlc1xuICAgIGlmICh0aGlzLmFjdGl2ZUxhc2VyKSB7XG4gICAgICBjb25zdCBnQSA9IHRoaXMuZ2FsYXhpZXMuZmluZCgoZykgPT4gZy5pZCA9PT0gdGhpcy5hY3RpdmVMYXNlciEuZnJvbUlkKTtcbiAgICAgIGNvbnN0IGdCID0gdGhpcy5nYWxheGllcy5maW5kKChnKSA9PiBnLmlkID09PSB0aGlzLmFjdGl2ZUxhc2VyIS50b0lkKTtcbiAgICAgIGlmIChnQSAmJiBnQikge1xuICAgICAgICBjb25zdCBkQ29tb3ZpbmcgPSBNYXRoLmh5cG90KGdCLnUgLSBnQS51LCBnQi52IC0gZ0Eudik7XG4gICAgICAgIGNvbnN0IGRNcGMgPSBkQ29tb3ZpbmcgKiB0aGlzLnNjYWxlRmFjdG9yICogVU5JVF9UT19NUEM7XG4gICAgICAgIHRoaXMuYWN0aXZlTGFzZXIuZGlzdGFuY2VNbHkgPSBkTXBjICogTVBDX1RPX01MWTtcbiAgICAgICAgdGhpcy5hY3RpdmVMYXNlci5zcGVlZEttUyA9IHRoaXMuaHViYmxlUmF0ZSAqIGRNcGM7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRIdWJibGVSYXRlKGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaHViYmxlUmF0ZSA9IFBoYXNlci5NYXRoLkNsYW1wKGgsIDMwLCAxMjApO1xuICAgIGlmICh0aGlzLmFjdGl2ZUxhc2VyKSB7XG4gICAgICBjb25zdCBnQSA9IHRoaXMuZ2FsYXhpZXMuZmluZCgoZykgPT4gZy5pZCA9PT0gdGhpcy5hY3RpdmVMYXNlciEuZnJvbUlkKTtcbiAgICAgIGNvbnN0IGdCID0gdGhpcy5nYWxheGllcy5maW5kKChnKSA9PiBnLmlkID09PSB0aGlzLmFjdGl2ZUxhc2VyIS50b0lkKTtcbiAgICAgIGlmIChnQSAmJiBnQikge1xuICAgICAgICBjb25zdCBkQ29tb3ZpbmcgPSBNYXRoLmh5cG90KGdCLnUgLSBnQS51LCBnQi52IC0gZ0Eudik7XG4gICAgICAgIGNvbnN0IGRNcGMgPSBkQ29tb3ZpbmcgKiB0aGlzLnNjYWxlRmFjdG9yICogVU5JVF9UT19NUEM7XG4gICAgICAgIHRoaXMuYWN0aXZlTGFzZXIuc3BlZWRLbVMgPSB0aGlzLmh1YmJsZVJhdGUgKiBkTXBjO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIG1lYXN1cmVQYWlyKGlkQTogc3RyaW5nLCBpZEI6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmIChpZEEgPT09IGlkQikgcmV0dXJuO1xuICAgIGNvbnN0IGdBID0gdGhpcy5nYWxheGllcy5maW5kKChnKSA9PiBnLmlkID09PSBpZEEpO1xuICAgIGNvbnN0IGdCID0gdGhpcy5nYWxheGllcy5maW5kKChnKSA9PiBnLmlkID09PSBpZEIpO1xuICAgIGNvbnN0IHNlYXQgPSB0aGlzLmdhbGF4aWVzLmZpbmQoKGcpID0+IGcuaWQgPT09IHRoaXMub2JzZXJ2ZXJTZWF0SWQpID8/IHRoaXMuZ2FsYXhpZXNbMF07XG4gICAgaWYgKCFnQSB8fCAhZ0IpIHJldHVybjtcblxuICAgIGNvbnN0IGRDb21vdmluZyA9IE1hdGguaHlwb3QoZ0IudSAtIGdBLnUsIGdCLnYgLSBnQS52KTtcbiAgICBjb25zdCBkaXN0YW5jZU1wYyA9IGRDb21vdmluZyAqIHRoaXMuc2NhbGVGYWN0b3IgKiBVTklUX1RPX01QQztcbiAgICBjb25zdCBkaXN0YW5jZU1seSA9IGRpc3RhbmNlTXBjICogTVBDX1RPX01MWTtcbiAgICBjb25zdCBzcGVlZEttUyA9IHRoaXMuaHViYmxlUmF0ZSAqIGRpc3RhbmNlTXBjO1xuXG4gICAgY29uc3QgcmVjOiBNZWFzdXJlbWVudFJlY29yZCA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRNZWFzdXJlSWQrKyxcbiAgICAgIGZyb21JZDogZ0EuaWQsXG4gICAgICBmcm9tTmFtZTogZ0Euc2hvcnROYW1lLFxuICAgICAgdG9JZDogZ0IuaWQsXG4gICAgICB0b05hbWU6IGdCLnNob3J0TmFtZSxcbiAgICAgIG9ic2VydmVyU2VhdElkOiBzZWF0LmlkLFxuICAgICAgb2JzZXJ2ZXJDb2xvckhleDogc2VhdC5jb2xvckhleCxcbiAgICAgIHNjYWxlQXRNZWFzdXJlOiB0aGlzLnNjYWxlRmFjdG9yLFxuICAgICAgZGlzdGFuY2VNbHksXG4gICAgICBkaXN0YW5jZU1wYyxcbiAgICAgIHNwZWVkS21TLFxuICAgIH07XG5cbiAgICB0aGlzLm1lYXN1cmVtZW50cy5wdXNoKHJlYyk7XG4gICAgaWYgKHRoaXMubWVhc3VyZW1lbnRzLmxlbmd0aCA+IDI0KSB7XG4gICAgICB0aGlzLm1lYXN1cmVtZW50cy5zaGlmdCgpO1xuICAgIH1cblxuICAgIHRoaXMuYWN0aXZlTGFzZXIgPSB7XG4gICAgICBmcm9tSWQ6IGdBLmlkLFxuICAgICAgdG9JZDogZ0IuaWQsXG4gICAgICBkaXN0YW5jZU1seSxcbiAgICAgIHNwZWVkS21TLFxuICAgICAgdGltZXI6IDUuNSxcbiAgICB9O1xuXG4gICAgdGhpcy5idXMuZW1pdCgnc2Z4Omxhc2VyUGluZycpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd0dXRvcmlhbDphZHZhbmNlJywgMyk7XG4gICAgfVxuXG4gICAgdGhpcy5jaGVja01hc3RlclVubG9jaygpO1xuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIGFkZFNhbmRib3hHYWxheHlBdFNjcmVlbihzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ2FsYXhpZXMubGVuZ3RoID49IDEyKSByZXR1cm47XG4gICAgY29uc3QgeyB1LCB2IH0gPSB0aGlzLnNjcmVlblRvQ29tb3Zpbmcoc3gsIHN5KTtcbiAgICBjb25zdCBleHRyYUlkeCA9IHRoaXMuZ2FsYXhpZXMubGVuZ3RoIC0gNTtcbiAgICBjb25zdCBzdHlsZSA9IEVYVFJBX1NQUklURV9QT09MW2V4dHJhSWR4ICUgRVhUUkFfU1BSSVRFX1BPT0wubGVuZ3RoXTtcbiAgICBjb25zdCBuYW1lID0gRVhUUkFfU0FOREJPWF9OQU1FU1tleHRyYUlkeCAlIEVYVFJBX1NBTkRCT1hfTkFNRVMubGVuZ3RoXSA/PyBgTm92YS0ke3RoaXMuZ2FsYXhpZXMubGVuZ3RoICsgMX1gO1xuICAgIGNvbnN0IG5ld0dhbGF4eTogR2FsYXh5Tm9kZSA9IHtcbiAgICAgIGlkOiBgY3VzdG9tXyR7RGF0ZS5ub3coKX1fJHtleHRyYUlkeH1gLFxuICAgICAgbmFtZSxcbiAgICAgIHNob3J0TmFtZTogbmFtZS5zcGxpdCgnICcpWzBdLFxuICAgICAgc3ByaXRlS2V5OiBzdHlsZS5zcHJpdGVLZXksXG4gICAgICBjb2xvckhleDogc3R5bGUuY29sb3JIZXgsXG4gICAgICBjb2xvckludDogc3R5bGUuY29sb3JJbnQsXG4gICAgICB1LFxuICAgICAgdixcbiAgICAgIGlzQ29yZTogZmFsc2UsXG4gICAgICB2aXNpdGVkOiB0cnVlLFxuICAgICAgcm90YXRpb25TcGVlZDogKGV4dHJhSWR4ICUgMiA9PT0gMCA/IDEgOiAtMSkgKiAwLjEyLFxuICAgIH07XG4gICAgdGhpcy5nYWxheGllcy5wdXNoKG5ld0dhbGF4eSk7XG4gICAgdGhpcy5jcmVhdGVHYWxheHlWaXN1YWwobmV3R2FsYXh5KTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzZng6Y2FyZENoaW1lJyk7XG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tNYXN0ZXJVbmxvY2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWFzdGVyVW5sb2NrZWQpIHJldHVybjtcbiAgICBjb25zdCBjb3JlR2FsYXhpZXMgPSB0aGlzLmdhbGF4aWVzLmZpbHRlcigoZykgPT4gZy5pc0NvcmUpO1xuICAgIGNvbnN0IHZpc2l0ZWRDb3JlID0gY29yZUdhbGF4aWVzLmZpbHRlcigoZykgPT4gZy52aXNpdGVkKS5sZW5ndGg7XG4gICAgaWYgKHZpc2l0ZWRDb3JlID49IGNvcmVHYWxheGllcy5sZW5ndGggJiYgdGhpcy5tZWFzdXJlbWVudHMubGVuZ3RoID49IDMpIHtcbiAgICAgIHRoaXMubWFzdGVyVW5sb2NrZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zYW5kYm94QWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdtYXN0ZXI6dW5sb2NrZWQnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaHlkcmF0ZVByb2dyZXNzKG1hc3RlclVubG9ja2VkOiBib29sZWFuLCB2aXNpdGVkQ29yZUlkczogc3RyaW5nW10pOiB2b2lkIHtcbiAgICB0aGlzLm1hc3RlclVubG9ja2VkID0gbWFzdGVyVW5sb2NrZWQ7XG4gICAgdGhpcy5zYW5kYm94QWN0aXZlID0gbWFzdGVyVW5sb2NrZWQ7XG4gICAgZm9yIChjb25zdCBnIG9mIHRoaXMuZ2FsYXhpZXMpIHtcbiAgICAgIGlmICh2aXNpdGVkQ29yZUlkcy5pbmNsdWRlcyhnLmlkKSkge1xuICAgICAgICBnLnZpc2l0ZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIGVudGVyU2FuZGJveE1vZGUoKTogdm9pZCB7XG4gICAgdGhpcy5zYW5kYm94QWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnNjcmVlblN0YXRlID0gJ3NhbmRib3gnO1xuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZFNlYyArPSBkdFNlYztcblxuICAgIC8vIEdlbnRsZSBsaXZpbmcgdGl0bGUtc2NyZWVuIGV4cGFuc2lvbiBhbmltYXRpb25cbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zY2FsZUZhY3RvciA9IDEuMDUgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAwLjQ1KSAqIDAuMzU7XG4gICAgfSBlbHNlIGlmICh0aGlzLmlzRXhwYW5kaW5nKSB7XG4gICAgICB0aGlzLnNjYWxlRmFjdG9yICs9IHRoaXMuZXhwYW5kRGlyICogMC4yNCAqIGR0U2VjO1xuICAgICAgaWYgKHRoaXMuc2NhbGVGYWN0b3IgPj0gTUFYX1NDQUxFKSB7XG4gICAgICAgIHRoaXMuc2NhbGVGYWN0b3IgPSBNQVhfU0NBTEU7XG4gICAgICAgIHRoaXMuZXhwYW5kRGlyID0gLTE7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NhbGVGYWN0b3IgPD0gTUlOX1NDQUxFICsgMC4xKSB7XG4gICAgICAgIHRoaXMuc2NhbGVGYWN0b3IgPSBNSU5fU0NBTEUgKyAwLjE7XG4gICAgICAgIHRoaXMuZXhwYW5kRGlyID0gMTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIGNhbWVyYSBzZWF0IGdsaWRlXG4gICAgY29uc3QgbGVycEFscGhhID0gMSAtIE1hdGguZXhwKC03LjUgKiBkdFNlYyk7XG4gICAgdGhpcy5mb2N1c1UgKz0gKHRoaXMudGFyZ2V0Rm9jdXNVIC0gdGhpcy5mb2N1c1UpICogbGVycEFscGhhO1xuICAgIHRoaXMuZm9jdXNWICs9ICh0aGlzLnRhcmdldEZvY3VzViAtIHRoaXMuZm9jdXNWKSAqIGxlcnBBbHBoYTtcblxuICAgIC8vIFN1YnRsZSBwYXJhbGxheCBzY3JvbGwgb2YgZGVlcCBzcGFjZSBiYWNrZ3JvdW5kXG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgdGhpcy5iZ0ltYWdlLnRpbGVQb3NpdGlvblggPSB0aGlzLmZvY3VzVSAqIDI2ICsgdGhpcy5lbGFwc2VkU2VjICogMi41O1xuICAgICAgdGhpcy5iZ0ltYWdlLnRpbGVQb3NpdGlvblkgPSB0aGlzLmZvY3VzViAqIDI2ICsgdGhpcy5lbGFwc2VkU2VjICogMS4yO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZUxhc2VyKSB7XG4gICAgICB0aGlzLmFjdGl2ZUxhc2VyLnRpbWVyIC09IGR0U2VjO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlTGFzZXIudGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmFjdGl2ZUxhc2VyID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckNvc21vcyhkdFNlYyk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0U2VjID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0U2VjKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29zbW9zKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5ncmlkR3JhcGhpY3M7XG4gICAgY29uc3Qgb3YgPSB0aGlzLm92ZXJsYXlHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgb3YuY2xlYXIoKTtcblxuICAgIC8vIDEuIFR3aW5rbGluZyBiYWNrZ3JvdW5kIHN0YXJmaWVsZFxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLmFtYmllbnRTdGFycykge1xuICAgICAgY29uc3QgYSA9IHMuYWxwaGEgKiAoMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAxLjggKyBzLnBoYXNlKSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGQ4ZWNmZiwgYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocy54ICogdGhpcy52aWV3Vywgcy55ICogdGhpcy52aWV3SCwgcy5yKTtcbiAgICB9XG5cbiAgICAvLyAyLiBJbmZpbml0ZSBFeHBhbmRpbmcgRWxhc3RpYyBDb3NtaWMgR3JpZFxuICAgIGNvbnN0IGNlbGxQeCA9IEJBU0VfQ0VMTF9QWCAqIHRoaXMuc2NhbGVGYWN0b3IgKiB0aGlzLnpvb21TY2FsZTtcbiAgICBjb25zdCB1TWluID0gTWF0aC5mbG9vcih0aGlzLmZvY3VzVSAtIHRoaXMuY2VudGVyWCAvIGNlbGxQeCkgLSAxO1xuICAgIGNvbnN0IHVNYXggPSBNYXRoLmNlaWwodGhpcy5mb2N1c1UgKyAodGhpcy52aWV3VyAtIHRoaXMuY2VudGVyWCkgLyBjZWxsUHgpICsgMTtcbiAgICBjb25zdCB2TWluID0gTWF0aC5mbG9vcih0aGlzLmZvY3VzViAtIHRoaXMuY2VudGVyWSAvIGNlbGxQeCkgLSAxO1xuICAgIGNvbnN0IHZNYXggPSBNYXRoLmNlaWwodGhpcy5mb2N1c1YgKyAodGhpcy52aWV3SCAtIHRoaXMuY2VudGVyWSkgLyBjZWxsUHgpICsgMTtcblxuICAgIC8vIE1pbm9yIGVsYXN0aWMgZ3JpZCBsaW5lc1xuICAgIGcubGluZVN0eWxlKDEsIDB4M2E2NGE4LCAwLjM0KTtcbiAgICBmb3IgKGxldCB1ID0gdU1pbjsgdSA8PSB1TWF4OyB1KyspIHtcbiAgICAgIGNvbnN0IHggPSB0aGlzLmNlbnRlclggKyAodSAtIHRoaXMuZm9jdXNVKSAqIGNlbGxQeDtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4LCAwKTtcbiAgICAgIGcubGluZVRvKHgsIHRoaXMudmlld0gpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICAgIGZvciAobGV0IHYgPSB2TWluOyB2IDw9IHZNYXg7IHYrKykge1xuICAgICAgY29uc3QgeSA9IHRoaXMuY2VudGVyWSArICh2IC0gdGhpcy5mb2N1c1YpICogY2VsbFB4O1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKDAsIHkpO1xuICAgICAgZy5saW5lVG8odGhpcy52aWV3VywgeSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBHbG93aW5nIGVsYXN0aWMgZ3JpZCBpbnRlcnNlY3Rpb24gZG90cyAobGlrZSByaXNpbmcgZG91Z2ggbWFya2VycylcbiAgICBnLmZpbGxTdHlsZSgweDYzZDdmZiwgMC4zMik7XG4gICAgZm9yIChsZXQgdSA9IHVNaW47IHUgPD0gdU1heDsgdSsrKSB7XG4gICAgICBjb25zdCB4ID0gdGhpcy5jZW50ZXJYICsgKHUgLSB0aGlzLmZvY3VzVSkgKiBjZWxsUHg7XG4gICAgICBmb3IgKGxldCB2ID0gdk1pbjsgdiA8PSB2TWF4OyB2KyspIHtcbiAgICAgICAgY29uc3QgeSA9IHRoaXMuY2VudGVyWSArICh2IC0gdGhpcy5mb2N1c1YpICogY2VsbFB4O1xuICAgICAgICBnLmZpbGxDaXJjbGUoeCwgeSwgMi4xKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBDb25jZW50cmljIFJhZGlhbCBTeW1tZXRyeSBSaW5ncyBjZW50ZXJlZCBvbiBDdXJyZW50IE9ic2VydmVyIFNlYXRcbiAgICBjb25zdCBvYnNlcnZlciA9IHRoaXMuZ2FsYXhpZXMuZmluZCgoZ2FsKSA9PiBnYWwuaWQgPT09IHRoaXMub2JzZXJ2ZXJTZWF0SWQpID8/IHRoaXMuZ2FsYXhpZXNbMF07XG4gICAgY29uc3Qgb2JzUG9zID0gdGhpcy5nYWxheHlUb1NjcmVlbihvYnNlcnZlci51LCBvYnNlcnZlci52KTtcblxuICAgIGZvciAobGV0IHJpbmcgPSAxOyByaW5nIDw9IDQ7IHJpbmcrKykge1xuICAgICAgY29uc3QgcmFkID0gcmluZyAqIGNlbGxQeCAqIDEuMTU7XG4gICAgICBnLmxpbmVTdHlsZSgxLjIsIG9ic2VydmVyLmNvbG9ySW50LCAwLjE2KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKG9ic1Bvcy54LCBvYnNQb3MueSwgcmFkKTtcbiAgICB9XG5cbiAgICAvLyA0LiBVcGRhdGUgR2FsYXh5IFBvc2l0aW9ucywgU3ByaXRlcyAmIFJlY2Vzc2lvbiBWZWxvY2l0eSBBcnJvd3NcbiAgICBmb3IgKGNvbnN0IGdhbCBvZiB0aGlzLmdhbGF4aWVzKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdhbGF4eVRvU2NyZWVuKGdhbC51LCBnYWwudik7XG4gICAgICBjb25zdCB2aXMgPSB0aGlzLmdhbGF4eVZpc3VhbHMuZ2V0KGdhbC5pZCk7XG4gICAgICBpZiAoIXZpcykgY29udGludWU7XG5cbiAgICAgIHZpcy5jb250YWluZXIuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55KTtcbiAgICAgIC8vIEdhbGF4aWVzIHN0YXkgYm91bmQgYnkgZ3Jhdml0eSBcdTIwMTQgdGhleSBkbyBOT1Qgc3RyZXRjaCB3aXRoIHNwYWNlIVxuICAgICAgY29uc3Qgc3ByaXRlRGlzcGxheVB4ID0gNjggKiBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnpvb21TY2FsZSwgMC43MiwgMS4wOCk7XG4gICAgICB2aXMuc3ByaXRlLnNldERpc3BsYXlTaXplKHNwcml0ZURpc3BsYXlQeCwgc3ByaXRlRGlzcGxheVB4KTtcbiAgICAgIHZpcy5zcHJpdGUucm90YXRpb24gKz0gZ2FsLnJvdGF0aW9uU3BlZWQgKiBkdFNlYztcblxuICAgICAgY29uc3QgaXNPYnNlcnZlciA9IGdhbC5pZCA9PT0gdGhpcy5vYnNlcnZlclNlYXRJZDtcbiAgICAgIGNvbnN0IGlzUnVsZXJGaXJzdCA9IGdhbC5pZCA9PT0gdGhpcy5ydWxlckZpcnN0SWQ7XG5cbiAgICAgIGlmIChpc09ic2VydmVyKSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDMuNCkgKiAwLjA4O1xuICAgICAgICB2aXMuaGFsby5zZXRSYWRpdXMoc3ByaXRlRGlzcGxheVB4ICogMC42MiAqIHB1bHNlKTtcbiAgICAgICAgdmlzLmhhbG8uc2V0RmlsbFN0eWxlKGdhbC5jb2xvckludCwgMC4yMik7XG4gICAgICAgIHZpcy5oYWxvLnNldFN0cm9rZVN0eWxlKDIuNiwgMHhmZmZmZmYsIDAuOTIpO1xuICAgICAgICB2aXMuc3ViTGFiZWwuc2V0VGV4dCgnXHUyNjA1IE9CU0VSVkVSIFNFQVQnKTtcbiAgICAgICAgdmlzLnN1YkxhYmVsLnNldENvbG9yKCcjNWNlMWZmJyk7XG4gICAgICAgIHZpcy5zdWJMYWJlbC5zZXRWaXNpYmxlKHRoaXMuc2NyZWVuU3RhdGUgIT09ICd0aXRsZScpO1xuICAgICAgfSBlbHNlIGlmIChpc1J1bGVyRmlyc3QpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogNi4wKSAqIDAuMTI7XG4gICAgICAgIHZpcy5oYWxvLnNldFJhZGl1cyhzcHJpdGVEaXNwbGF5UHggKiAwLjY1ICogcHVsc2UpO1xuICAgICAgICB2aXMuaGFsby5zZXRGaWxsU3R5bGUoMHhmZmJlNTUsIDAuMjUpO1xuICAgICAgICB2aXMuaGFsby5zZXRTdHJva2VTdHlsZSgyLjYsIDB4ZmZiZTU1LCAxLjApO1xuICAgICAgICB2aXMuc3ViTGFiZWwuc2V0VGV4dCgnUlVMRVIgUE9JTlQgQScpO1xuICAgICAgICB2aXMuc3ViTGFiZWwuc2V0Q29sb3IoJyNmZmJlNTUnKTtcbiAgICAgICAgdmlzLnN1YkxhYmVsLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2aXMuaGFsby5zZXRSYWRpdXMoc3ByaXRlRGlzcGxheVB4ICogMC41NCk7XG4gICAgICAgIHZpcy5oYWxvLnNldEZpbGxTdHlsZShnYWwuY29sb3JJbnQsIDAuMDkpO1xuICAgICAgICB2aXMuaGFsby5zZXRTdHJva2VTdHlsZSgxLjQsIGdhbC5jb2xvckludCwgZ2FsLnZpc2l0ZWQgPyAwLjY1IDogMC4zNSk7XG4gICAgICAgIGlmIChnYWwudmlzaXRlZCAmJiBnYWwuaXNDb3JlICYmIHRoaXMuc2NyZWVuU3RhdGUgIT09ICd0aXRsZScpIHtcbiAgICAgICAgICB2aXMuc3ViTGFiZWwuc2V0VGV4dCgnXHUyNzEzIFZJU0lURUQnKTtcbiAgICAgICAgICB2aXMuc3ViTGFiZWwuc2V0Q29sb3IoJyM0NGU1YTAnKTtcbiAgICAgICAgICB2aXMuc3ViTGFiZWwuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2aXMuc3ViTGFiZWwuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdmlzLmxhYmVsLnNldFkoc3ByaXRlRGlzcGxheVB4ICogMC41NCArIDQpO1xuICAgICAgdmlzLnN1YkxhYmVsLnNldFkoLShzcHJpdGVEaXNwbGF5UHggKiAwLjU0ICsgNikpO1xuXG4gICAgICAvLyBEcmF3IEh1YmJsZSBSZWNlc3Npb24gVmVsb2NpdHkgQXJyb3cgcmFkaWF0aW5nIG91dHdhcmQgZnJvbSBPYnNlcnZlciBTZWF0XG4gICAgICBpZiAodGhpcy5zaG93QXJyb3dzICYmICFpc09ic2VydmVyKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gcG9zLnggLSBvYnNQb3MueDtcbiAgICAgICAgY29uc3QgZHkgPSBwb3MueSAtIG9ic1Bvcy55O1xuICAgICAgICBjb25zdCBkaXN0UHggPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICAgIGlmIChkaXN0UHggPiAxMikge1xuICAgICAgICAgIGNvbnN0IG54ID0gZHggLyBkaXN0UHg7XG4gICAgICAgICAgY29uc3QgbnkgPSBkeSAvIGRpc3RQeDtcbiAgICAgICAgICAvLyBBcnJvdyBsZW5ndGggcHJvcG9ydGlvbmFsIHRvIHYgPSBIICogZFxuICAgICAgICAgIGNvbnN0IGRDb21vdmluZyA9IE1hdGguaHlwb3QoZ2FsLnUgLSBvYnNlcnZlci51LCBnYWwudiAtIG9ic2VydmVyLnYpO1xuICAgICAgICAgIGNvbnN0IHNwZWVkRmFjdG9yID0gKHRoaXMuaHViYmxlUmF0ZSAvIERFRkFVTFRfSFVCQkxFKSAqIHRoaXMuc2NhbGVGYWN0b3I7XG4gICAgICAgICAgY29uc3QgYXJyb3dMZW4gPSBQaGFzZXIuTWF0aC5DbGFtcChkQ29tb3ZpbmcgKiAyMiAqIHNwZWVkRmFjdG9yICogdGhpcy56b29tU2NhbGUsIDIwLCAxMjgpO1xuXG4gICAgICAgICAgY29uc3Qgc3RhcnRYID0gcG9zLnggKyBueCAqIChzcHJpdGVEaXNwbGF5UHggKiAwLjUyKTtcbiAgICAgICAgICBjb25zdCBzdGFydFkgPSBwb3MueSArIG55ICogKHNwcml0ZURpc3BsYXlQeCAqIDAuNTIpO1xuICAgICAgICAgIGNvbnN0IGVuZFggPSBzdGFydFggKyBueCAqIGFycm93TGVuO1xuICAgICAgICAgIGNvbnN0IGVuZFkgPSBzdGFydFkgKyBueSAqIGFycm93TGVuO1xuXG4gICAgICAgICAgLy8gU3VidGxlIHJhZGlhbCBzaWdodGxpbmUgZnJvbSBvYnNlcnZlclxuICAgICAgICAgIG92LmxpbmVTdHlsZSgxLCBnYWwuY29sb3JJbnQsIDAuMTYpO1xuICAgICAgICAgIG92LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIG92Lm1vdmVUbyhvYnNQb3MueCwgb2JzUG9zLnkpO1xuICAgICAgICAgIG92LmxpbmVUbyhwb3MueCwgcG9zLnkpO1xuICAgICAgICAgIG92LnN0cm9rZVBhdGgoKTtcblxuICAgICAgICAgIC8vIEdsb3dpbmcgdmVsb2NpdHkgdmVjdG9yIHNoYWZ0XG4gICAgICAgICAgb3YubGluZVN0eWxlKDMsIGdhbC5jb2xvckludCwgMC44OCk7XG4gICAgICAgICAgb3YuYmVnaW5QYXRoKCk7XG4gICAgICAgICAgb3YubW92ZVRvKHN0YXJ0WCwgc3RhcnRZKTtcbiAgICAgICAgICBvdi5saW5lVG8oZW5kWCwgZW5kWSk7XG4gICAgICAgICAgb3Yuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgICAgLy8gQXJyb3doZWFkXG4gICAgICAgICAgY29uc3QgaGVhZFNpemUgPSAxMDtcbiAgICAgICAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIobnksIG54KTtcbiAgICAgICAgICBvdi5maWxsU3R5bGUoZ2FsLmNvbG9ySW50LCAwLjk1KTtcbiAgICAgICAgICBvdi5maWxsVHJpYW5nbGUoXG4gICAgICAgICAgICBlbmRYICsgbnggKiA0LFxuICAgICAgICAgICAgZW5kWSArIG55ICogNCxcbiAgICAgICAgICAgIGVuZFggLSBNYXRoLmNvcyhhbmdsZSAtIDAuNSkgKiBoZWFkU2l6ZSxcbiAgICAgICAgICAgIGVuZFkgLSBNYXRoLnNpbihhbmdsZSAtIDAuNSkgKiBoZWFkU2l6ZSxcbiAgICAgICAgICAgIGVuZFggLSBNYXRoLmNvcyhhbmdsZSArIDAuNSkgKiBoZWFkU2l6ZSxcbiAgICAgICAgICAgIGVuZFkgLSBNYXRoLnNpbihhbmdsZSArIDAuNSkgKiBoZWFkU2l6ZVxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBSZW5kZXIgQWN0aXZlIExhc2VyIERpc3RhbmNlIFJ1bGVyIEJlYW1cbiAgICBpZiAodGhpcy5hY3RpdmVMYXNlcikge1xuICAgICAgY29uc3QgZ0EgPSB0aGlzLmdhbGF4aWVzLmZpbmQoKGdhbCkgPT4gZ2FsLmlkID09PSB0aGlzLmFjdGl2ZUxhc2VyIS5mcm9tSWQpO1xuICAgICAgY29uc3QgZ0IgPSB0aGlzLmdhbGF4aWVzLmZpbmQoKGdhbCkgPT4gZ2FsLmlkID09PSB0aGlzLmFjdGl2ZUxhc2VyIS50b0lkKTtcbiAgICAgIGlmIChnQSAmJiBnQikge1xuICAgICAgICBjb25zdCBwQSA9IHRoaXMuZ2FsYXh5VG9TY3JlZW4oZ0EudSwgZ0Eudik7XG4gICAgICAgIGNvbnN0IHBCID0gdGhpcy5nYWxheHlUb1NjcmVlbihnQi51LCBnQi52KTtcbiAgICAgICAgY29uc3QgYWxwaGEgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFjdGl2ZUxhc2VyLnRpbWVyIC8gMC44LCAwLCAxKTtcblxuICAgICAgICAvLyBPdXRlciBnbG93XG4gICAgICAgIG92LmxpbmVTdHlsZSg3LCAweDVjZTFmZiwgMC4yNSAqIGFscGhhKTtcbiAgICAgICAgb3YuYmVnaW5QYXRoKCk7XG4gICAgICAgIG92Lm1vdmVUbyhwQS54LCBwQS55KTtcbiAgICAgICAgb3YubGluZVRvKHBCLngsIHBCLnkpO1xuICAgICAgICBvdi5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgLy8gQ3Jpc3AgY29yZSBiZWFtXG4gICAgICAgIG92LmxpbmVTdHlsZSgyLjQsIDB4ZmZiZTU1LCAwLjk1ICogYWxwaGEpO1xuICAgICAgICBvdi5iZWdpblBhdGgoKTtcbiAgICAgICAgb3YubW92ZVRvKHBBLngsIHBBLnkpO1xuICAgICAgICBvdi5saW5lVG8ocEIueCwgcEIueSk7XG4gICAgICAgIG92LnN0cm9rZVBhdGgoKTtcblxuICAgICAgICAvLyBFbmRwb2ludCByaW5nc1xuICAgICAgICBvdi5saW5lU3R5bGUoMi4yLCAweGZmYmU1NSwgYWxwaGEpO1xuICAgICAgICBvdi5zdHJva2VDaXJjbGUocEEueCwgcEEueSwgMTIpO1xuICAgICAgICBvdi5zdHJva2VDaXJjbGUocEIueCwgcEIueSwgMTIpO1xuXG4gICAgICAgIC8vIE1pZHBvaW50IHRlbGVtZXRyeSBiYWRnZVxuICAgICAgICBjb25zdCBtaWRYID0gKHBBLnggKyBwQi54KSAqIDAuNTtcbiAgICAgICAgY29uc3QgbWlkWSA9IChwQS55ICsgcEIueSkgKiAwLjUgLSAxNjtcbiAgICAgICAgdGhpcy5sYXNlck1pZExhYmVsLnNldFBvc2l0aW9uKG1pZFgsIG1pZFkpO1xuICAgICAgICB0aGlzLmxhc2VyTWlkTGFiZWwuc2V0VGV4dChcbiAgICAgICAgICBgZCA9ICR7dGhpcy5hY3RpdmVMYXNlci5kaXN0YW5jZU1seS50b0ZpeGVkKDApfSBNbHkgIHwgIHYgPSAke3RoaXMuYWN0aXZlTGFzZXIuc3BlZWRLbVMudG9GaXhlZCgwKX0ga20vc2BcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5sYXNlck1pZExhYmVsLnNldEFscGhhKGFscGhhKTtcbiAgICAgICAgdGhpcy5sYXNlck1pZExhYmVsLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxhc2VyTWlkTGFiZWwuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubGFzZXJNaWRMYWJlbC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVNuYXBzaG90IHtcbiAgICBjb25zdCBjb3JlR2FsYXhpZXMgPSB0aGlzLmdhbGF4aWVzLmZpbHRlcigoZykgPT4gZy5pc0NvcmUpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuU3RhdGUsXG4gICAgICBzY2FsZUZhY3RvcjogdGhpcy5zY2FsZUZhY3RvcixcbiAgICAgIGh1YmJsZVJhdGU6IHRoaXMuaHViYmxlUmF0ZSxcbiAgICAgIGlzRXhwYW5kaW5nOiB0aGlzLmlzRXhwYW5kaW5nLFxuICAgICAgc2hvd0Fycm93czogdGhpcy5zaG93QXJyb3dzLFxuICAgICAgdG9vbE1vZGU6IHRoaXMudG9vbE1vZGUsXG4gICAgICBvYnNlcnZlclNlYXRJZDogdGhpcy5vYnNlcnZlclNlYXRJZCxcbiAgICAgIHJ1bGVyRmlyc3RJZDogdGhpcy5ydWxlckZpcnN0SWQsXG4gICAgICBnYWxheGllczogdGhpcy5nYWxheGllcy5tYXAoKGcpID0+ICh7IC4uLmcgfSkpLFxuICAgICAgbWVhc3VyZW1lbnRzOiBbLi4udGhpcy5tZWFzdXJlbWVudHNdLFxuICAgICAgdmlzaXRlZENvcmVDb3VudDogY29yZUdhbGF4aWVzLmZpbHRlcigoZykgPT4gZy52aXNpdGVkKS5sZW5ndGgsXG4gICAgICB0b3RhbENvcmVDb3VudDogY29yZUdhbGF4aWVzLmxlbmd0aCxcbiAgICAgIG1hc3RlclVubG9ja2VkOiB0aGlzLm1hc3RlclVubG9ja2VkLFxuICAgICAgc2FuZGJveEFjdGl2ZTogdGhpcy5zYW5kYm94QWN0aXZlLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U25hcHNob3QoKTogdm9pZCB7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdGU6dXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgR2FsYXh5Tm9kZSwgR2xvc3NhcnlUZXJtLCBNYXNjb3RDYXJkQ29udGVudCB9IGZyb20gJy4vdHlwZXMnO1xuXG4vKipcbiAqIDEgY29tb3ZpbmcgZ3JpZCB1bml0ID0gMzIuNiBNbHkgKH4xMCBNcGMpIGF0IHNjYWxlIGZhY3RvciBhID0gMS4wLlxuICogVGhhdCB5aWVsZHMgY2xlYW4gSy0xMi1mcmllbmRseSBudW1iZXJzOiBkaXN0YW5jZXMgYXJvdW5kIDQwXHUyMDEzMjQwIE1seVxuICogYW5kIHJlY2Vzc2lvbiBzcGVlZHMgYXJvdW5kIDgwMFx1MjAxMzUsNTAwIGttL3MgYXQgSCA9IDcwIGttL3MvTXBjLlxuICovXG5leHBvcnQgY29uc3QgVU5JVF9UT19NUEMgPSAxMC4wO1xuZXhwb3J0IGNvbnN0IE1QQ19UT19NTFkgPSAzLjI2MTU2O1xuZXhwb3J0IGNvbnN0IEJBU0VfQ0VMTF9QWCA9IDY4O1xuZXhwb3J0IGNvbnN0IE1JTl9TQ0FMRSA9IDAuNTU7XG5leHBvcnQgY29uc3QgTUFYX1NDQUxFID0gMi40O1xuZXhwb3J0IGNvbnN0IERFRkFVTFRfSFVCQkxFID0gNzA7IC8vIGttL3MvTXBjXG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsR2FsYXhpZXMoKTogR2FsYXh5Tm9kZVtdIHtcbiAgcmV0dXJuIFtcbiAgICB7XG4gICAgICBpZDogJ2F1cm9yYScsXG4gICAgICBuYW1lOiAnQXVyb3JhIFNwaXJhbCcsXG4gICAgICBzaG9ydE5hbWU6ICdBdXJvcmEnLFxuICAgICAgc3ByaXRlS2V5OiAnZ2FsYXh5X2F1cm9yYScsXG4gICAgICBjb2xvckhleDogJyM1Y2UxZmYnLFxuICAgICAgY29sb3JJbnQ6IDB4NWNlMWZmLFxuICAgICAgdTogMC4wLFxuICAgICAgdjogMC4wLFxuICAgICAgaXNDb3JlOiB0cnVlLFxuICAgICAgdmlzaXRlZDogdHJ1ZSxcbiAgICAgIHJvdGF0aW9uU3BlZWQ6IDAuMTQsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2hlbGlvcycsXG4gICAgICBuYW1lOiAnSGVsaW9zIENvcmUnLFxuICAgICAgc2hvcnROYW1lOiAnSGVsaW9zJyxcbiAgICAgIHNwcml0ZUtleTogJ2dhbGF4eV9hbWJlcicsXG4gICAgICBjb2xvckhleDogJyNmZmJlNTUnLFxuICAgICAgY29sb3JJbnQ6IDB4ZmZiZTU1LFxuICAgICAgdTogMS45NSxcbiAgICAgIHY6IC0wLjk1LFxuICAgICAgaXNDb3JlOiB0cnVlLFxuICAgICAgdmlzaXRlZDogZmFsc2UsXG4gICAgICByb3RhdGlvblNwZWVkOiAtMC4xMSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAncm9zZXR0ZScsXG4gICAgICBuYW1lOiAnUm9zZXR0ZSBSaW5nJyxcbiAgICAgIHNob3J0TmFtZTogJ1Jvc2V0dGUnLFxuICAgICAgc3ByaXRlS2V5OiAnZ2FsYXh5X3Jvc2UnLFxuICAgICAgY29sb3JIZXg6ICcjZmY2ZWI0JyxcbiAgICAgIGNvbG9ySW50OiAweGZmNmViNCxcbiAgICAgIHU6IC0xLjc1LFxuICAgICAgdjogLTEuMjUsXG4gICAgICBpc0NvcmU6IHRydWUsXG4gICAgICB2aXNpdGVkOiBmYWxzZSxcbiAgICAgIHJvdGF0aW9uU3BlZWQ6IDAuMTIsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ3ZlcmRhbnQnLFxuICAgICAgbmFtZTogJ1ZlcmRhbnQgRWRkeScsXG4gICAgICBzaG9ydE5hbWU6ICdWZXJkYW50JyxcbiAgICAgIHNwcml0ZUtleTogJ2dhbGF4eV9lbWVyYWxkJyxcbiAgICAgIGNvbG9ySGV4OiAnIzQ0ZTVhMCcsXG4gICAgICBjb2xvckludDogMHg0NGU1YTAsXG4gICAgICB1OiAtMi4wNSxcbiAgICAgIHY6IDEuMjUsXG4gICAgICBpc0NvcmU6IHRydWUsXG4gICAgICB2aXNpdGVkOiBmYWxzZSxcbiAgICAgIHJvdGF0aW9uU3BlZWQ6IC0wLjEzLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdhbWV0aHlzdCcsXG4gICAgICBuYW1lOiAnQW1ldGh5c3QgSGFsbycsXG4gICAgICBzaG9ydE5hbWU6ICdBbWV0aHlzdCcsXG4gICAgICBzcHJpdGVLZXk6ICdnYWxheHlfdmlvbGV0JyxcbiAgICAgIGNvbG9ySGV4OiAnI2I2ODVmZicsXG4gICAgICBjb2xvckludDogMHhiNjg1ZmYsXG4gICAgICB1OiAxLjY1LFxuICAgICAgdjogMS40NSxcbiAgICAgIGlzQ29yZTogdHJ1ZSxcbiAgICAgIHZpc2l0ZWQ6IGZhbHNlLFxuICAgICAgcm90YXRpb25TcGVlZDogMC4xLFxuICAgIH0sXG4gIF07XG59XG5cbmV4cG9ydCBjb25zdCBFWFRSQV9TQU5EQk9YX05BTUVTID0gW1xuICAnTHlyYSBEcmlmdCcsXG4gICdWZWdhIFN3aXJsJyxcbiAgJ0N5Z25pIEFyYycsXG4gICdPcmlvbmlzIEtub3QnLFxuICAnRHJhY28gTWlzdCcsXG4gICdQZXJzZXVzIEdsb3cnLFxuICAnQ2FyaW5hIFJpbmcnLFxuXTtcblxuZXhwb3J0IGNvbnN0IEVYVFJBX1NQUklURV9QT09MID0gW1xuICB7IHNwcml0ZUtleTogJ2dhbGF4eV9hdXJvcmEnLCBjb2xvckhleDogJyM1Y2UxZmYnLCBjb2xvckludDogMHg1Y2UxZmYgfSxcbiAgeyBzcHJpdGVLZXk6ICdnYWxheHlfYW1iZXInLCBjb2xvckhleDogJyNmZmJlNTUnLCBjb2xvckludDogMHhmZmJlNTUgfSxcbiAgeyBzcHJpdGVLZXk6ICdnYWxheHlfcm9zZScsIGNvbG9ySGV4OiAnI2ZmNmViNCcsIGNvbG9ySW50OiAweGZmNmViNCB9LFxuICB7IHNwcml0ZUtleTogJ2dhbGF4eV9lbWVyYWxkJywgY29sb3JIZXg6ICcjNDRlNWEwJywgY29sb3JJbnQ6IDB4NDRlNWEwIH0sXG4gIHsgc3ByaXRlS2V5OiAnZ2FsYXh5X3Zpb2xldCcsIGNvbG9ySGV4OiAnI2I2ODVmZicsIGNvbG9ySW50OiAweGI2ODVmZiB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX1RFUk1TOiBSZWNvcmQ8c3RyaW5nLCBHbG9zc2FyeVRlcm0+ID0ge1xuICBjb3Ntb2xvZ2ljYWxfcHJpbmNpcGxlOiB7XG4gICAgaWQ6ICdjb3Ntb2xvZ2ljYWxfcHJpbmNpcGxlJyxcbiAgICB0ZXJtOiAnQ29zbW9sb2dpY2FsIFByaW5jaXBsZScsXG4gICAgcGxhaW46XG4gICAgICAnT24gaHVnZSBjb3NtaWMgc2NhbGVzLCB0aGUgdW5pdmVyc2UgbG9va3MgdGhlIHNhbWUgaW4gZXZlcnkgZGlyZWN0aW9uIGZyb20gZXZlcnkgZ2FsYXh5LiBObyBnYWxheHkgc2l0cyBpbiBhIFwic3BlY2lhbFwiIGNlbnRlci4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnUmVhbC13b3JsZCBwaWN0dXJlOiBJbWFnaW5lIHN0YW5kaW5nIGluIGEgdmFzdCBmb2dneSBmaWVsZCB3aXRoIGV2ZW5seSBzcGFjZWQgdHJlZXNcdTIwMTRldmVyeSBwZXJzb24gc2VlcyB0aGUgc2FtZSB2aWV3IGFyb3VuZCB0aGVtLicsXG4gIH0sXG4gIHNjYWxlX2ZhY3Rvcjoge1xuICAgIGlkOiAnc2NhbGVfZmFjdG9yJyxcbiAgICB0ZXJtOiAnRXhwYW5zaW9uIFNjYWxlIGEodCknLFxuICAgIHBsYWluOlxuICAgICAgJ0EgbnVtYmVyIHRoYXQgdHJhY2tzIGhvdyBtdWNoIHRoZSBmYWJyaWMgb2Ygc3BhY2UgaXRzZWxmIGhhcyBzdHJldGNoZWQgb3ZlciB0aW1lLiBXaGVuIGEodCkgZG91YmxlcyBmcm9tIDEuMFx1MDBENyB0byAyLjBcdTAwRDcsIHRoZSBkaXN0YW5jZSBiZXR3ZWVuIGV2ZXJ5IHBhaXIgb2YgZ2FsYXhpZXMgZG91YmxlcyEnLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnUmVhbC13b3JsZCBwaWN0dXJlOiBMaWtlIHpvb21pbmcgaW4gb24gYSBydWJiZXIgcnVsZXJcdTIwMTR0aGUgbWFya3Mgb24gdGhlIHJ1bGVyIHN0YXkgaW4gcGxhY2Ugd2hpbGUgdGhlIHJ1YmJlciBiZXR3ZWVuIHRoZW0gc3RyZXRjaGVzLicsXG4gIH0sXG4gIHJhaXNpbl9icmVhZDoge1xuICAgIGlkOiAncmFpc2luX2JyZWFkJyxcbiAgICB0ZXJtOiAnUmFpc2luIEJyZWFkIEFuYWxvZ3knLFxuICAgIHBsYWluOlxuICAgICAgJ0dhbGF4aWVzIGFyZSBsaWtlIHJhaXNpbnMgYmFrZWQgaW5zaWRlIHJpc2luZyBicmVhZCBkb3VnaC4gVGhleSBhcmUgbm90IGZseWluZyB0aHJvdWdoIGVtcHR5IHNwYWNlIGZyb20gb25lIGV4cGxvc2lvbiBwb2ludFx1MjAxNGluc3RlYWQsIHRoZSBkb3VnaCAoc3BhY2UgaXRzZWxmKSBleHBhbmRzIGV2ZXJ5d2hlcmUgYXQgb25jZS4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnVHJ5IG5vdGljaW5nOiBFdmVyeSByYWlzaW4gc2VlcyBhbGwgbmVpZ2hib3JpbmcgcmFpc2lucyBtb3ZpbmcgYXdheSBmcm9tIGl0LCBhbmQgZmFydGhlciByYWlzaW5zIG1vdmUgYXdheSBldmVuIGZhc3RlciEnLFxuICB9LFxuICBvYnNlcnZlcl9zZWF0OiB7XG4gICAgaWQ6ICdvYnNlcnZlcl9zZWF0JyxcbiAgICB0ZXJtOiAnT2JzZXJ2ZXIgU2VhdCcsXG4gICAgcGxhaW46XG4gICAgICAnVGhlIGdhbGF4eSB5b3UgYXJlIGN1cnJlbnRseSB3YXRjaGluZyB0aGUgdW5pdmVyc2UgZnJvbS4gU2hpZnRpbmcgc2VhdHMgc2hvd3MgdGhhdCBldmVyeSBnYWxheHkgZmVlbHMgbGlrZSB0aGUgZXhhY3QgY2VudGVyIG9mIGV4cGFuc2lvbi4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnTXl0aCBidXN0ZWQ6IEp1c3QgYmVjYXVzZSBldmVyeSBnYWxheHkgbW92ZXMgYXdheSBmcm9tIEVhcnRoIGRvZXMgTk9UIG1lYW4gRWFydGggaXMgdGhlIGNlbnRlciBvZiB0aGUgQmlnIEJhbmchJyxcbiAgfSxcbiAgaHViYmxlc19sYXc6IHtcbiAgICBpZDogJ2h1YmJsZXNfbGF3JyxcbiAgICB0ZXJtOiBcIkh1YmJsZSdzIExhdyAodiA9IEggXHUwMEQ3IGQpXCIsXG4gICAgcGxhaW46XG4gICAgICAnVGhlIGZhcnRoZXIgYXdheSBhIGdhbGF4eSBpcyAoZCksIHRoZSBmYXN0ZXIgaXQgYXBwZWFycyB0byBtb3ZlIGF3YXkgZnJvbSB5b3UgKHYpLiBQbG90dGluZyBzcGVlZCB2cy4gZGlzdGFuY2UgbWFrZXMgYSBzdHJhaWdodCBkaWFnb25hbCBsaW5lIScsXG4gICAgYW5hbG9neTpcbiAgICAgICdCZWNhdXNlIHNwYWNlIHN0cmV0Y2hlcyB1bmlmb3JtbHksIHR3aWNlIHRoZSBkaXN0YW5jZSBtZWFucyB0d2ljZSBhcyBtdWNoIHN0cmV0Y2hpbmcgc3BhY2UgaW4gYmV0d2Vlblx1MjAxNHNvIHR3aWNlIHRoZSByZWNlc3Npb24gc3BlZWQuJyxcbiAgfSxcbiAgbm9fY2VudGVyX2VkZ2U6IHtcbiAgICBpZDogJ25vX2NlbnRlcl9lZGdlJyxcbiAgICB0ZXJtOiAnTm8gQ2VudGVyICYgTm8gQnJpY2stV2FsbCBFZGdlJyxcbiAgICBwbGFpbjpcbiAgICAgICdUaGUgQmlnIEJhbmcgd2FzIG5vdCBhbiBleHBsb3Npb24gaW4gb25lIHNwb3Qgb2YgZW1wdHkgc3BhY2UuIEl0IHdhcyB0aGUgcmFwaWQgc3RyZXRjaGluZyBvZiBhbGwgb2Ygc3BhY2UgZXZlcnl3aGVyZSBhdCBvbmNlXHUyMDE0c28gdGhlcmUgaXMgbm8gY2VudGVyIHBvaW50IGFuZCBubyBvdXRlciBicmljayB3YWxsLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIGRvdHMgcGFpbnRlZCBvbiBhbiBpbmZsYXRpbmcgYmFsbG9vbiBzdXJmYWNlOiBldmVyeSBkb3QgbW92ZXMgYXdheSBmcm9tIGV2ZXJ5IG90aGVyIGRvdCwgeWV0IHRoZXJlIGlzIG5vIGNlbnRlciBkb3Qgb24gdGhlIHN1cmZhY2UuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9DQVJEUzogTWFzY290Q2FyZENvbnRlbnRbXSA9IFtcbiAge1xuICAgIGlkOiAnc3RlcF9lbGFzdGljX2dyaWQnLFxuICAgIHN0ZXBCYWRnZTogJ1NURVAgMSBPRiA0JyxcbiAgICB0aXRsZTogJ1NwYWNlIFN0cmV0Y2hlcyBMaWtlIFJhaXNpbiBCcmVhZCEnLFxuICAgIHRleHQ6ICdXZWxjb21lIGFib2FyZCEgUmlnaHQgbm93IHlvdSBhcmUgc2VhdGVkIGluIEF1cm9yYSBTcGlyYWwuIFByZXNzIFwiRXhwYW5kXCIgb3IgZHJhZyB0aGUgRXhwYW5zaW9uIFNjYWxlIHNsaWRlciBiZWxvdyB0byB3YXRjaCB0aGUgZWxhc3RpYyBjb3NtaWMgZ3JpZCBzdHJldGNoIGV2ZXJ5d2hlcmUgYXQgb25jZS4nLFxuICAgIGdvYWw6ICdHb2FsOiBQcmVzcyBFeHBhbmQgb3IgZHJhZyB0aGUgYSh0KSBzbGlkZXInLFxuICAgIGV4cHJlc3Npb246ICd3ZWxjb21lJyxcbiAgICB0ZXJtczogWydyYWlzaW5fYnJlYWQnLCAnc2NhbGVfZmFjdG9yJ10sXG4gICAgYWN0aW9uTGFiZWw6ICdHb3QgSXQhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RlcF9zaGlmdF9zZWF0JyxcbiAgICBzdGVwQmFkZ2U6ICdTVEVQIDIgT0YgNCcsXG4gICAgdGl0bGU6ICdXYWl0XHUyMDE0QXJlIFdFIHRoZSBDZW50ZXI/JyxcbiAgICB0ZXh0OiAnTm90aWNlIGhvdyBhbGwgYXJyb3dzIHBvaW50IGF3YXkgZnJvbSBBdXJvcmEgU3BpcmFsISBJdCBsb29rcyBsaWtlIEF1cm9yYSBpcyB0aGUgY2VudGVyIG9mIGFuIGV4cGxvc2lvbi4gVGVzdCB0aGF0IGlkZWE6IGNsaWNrIGFueSBvdGhlciBnbG93aW5nIGdhbGF4eSB0byBqdW1wIGludG8gaXRzIE9ic2VydmVyIFNlYXQhJyxcbiAgICBnb2FsOiAnR29hbDogQ2xpY2sgYW5vdGhlciBnYWxheHkgdG8gc2hpZnQgc2VhdHMnLFxuICAgIGV4cHJlc3Npb246ICdldXJla2EnLFxuICAgIHRlcm1zOiBbJ29ic2VydmVyX3NlYXQnLCAnY29zbW9sb2dpY2FsX3ByaW5jaXBsZSddLFxuICAgIGFjdGlvbkxhYmVsOiAnVHJ5IEFub3RoZXIgU2VhdCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfbGFzZXJfcnVsZXInLFxuICAgIHN0ZXBCYWRnZTogJ1NURVAgMyBPRiA0JyxcbiAgICB0aXRsZTogJ0V2ZXJ5IFNlYXQgTG9va3MgTGlrZSB0aGUgQ2VudGVyIScsXG4gICAgdGV4dDogJ0FoYSEgRnJvbSB5b3VyIG5ldyBzZWF0LCBldmVyeSBvdGhlciBnYWxheHkgU1RJTEwgcmVjZWRlcyBzeW1tZXRyaWNhbGx5IGF3YXkgZnJvbSB5b3UhIE5vdyBhY3RpdmF0ZSB0aGUgTGFzZXIgUnVsZXIgdG9vbCBhdCB0aGUgdG9wIGFuZCBjbGljayB0d28gZ2FsYXhpZXMgdG8gY2hhcnQgdGhlaXIgZGlzdGFuY2UgYW5kIHNwZWVkLicsXG4gICAgZ29hbDogJ0dvYWw6IFVzZSBMYXNlciBSdWxlciBvbiAyIGdhbGF4aWVzJyxcbiAgICBleHByZXNzaW9uOiAnZXVyZWthJyxcbiAgICB0ZXJtczogWydodWJibGVzX2xhdycsICdub19jZW50ZXJfZWRnZSddLFxuICAgIGFjdGlvbkxhYmVsOiAnVXNlIExhc2VyIFJ1bGVyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RlcF9wcm92ZV9hbGwnLFxuICAgIHN0ZXBCYWRnZTogJ1NURVAgNCBPRiA0JyxcbiAgICB0aXRsZTogJ1Byb3ZlIHRoZSBDb3Ntb2xvZ2ljYWwgUHJpbmNpcGxlIScsXG4gICAgdGV4dDogJ0F3ZXNvbWUgbWVhc3VyZW1lbnQhIExvb2sgYXQgeW91ciBkb3Qgb24gdGhlIEh1YmJsZSBFeHBhbnNpb24gQ2hhcnQuIFZpc2l0IGFsbCA1IGdhbGF4eSBzZWF0cyBhbmQgdGFrZSBhdCBsZWFzdCAzIExhc2VyIFJ1bGVyIHJlYWRpbmdzIHRvIGVhcm4geW91ciBNYXN0ZXIgT2JzZXJ2ZXIgYmFkZ2UgYW5kIHVubG9jayBTYW5kYm94IE1vZGUhJyxcbiAgICBnb2FsOiAnR29hbDogVmlzaXQgYWxsIDUgc2VhdHMgJiB0YWtlIDMgcmVhZGluZ3MnLFxuICAgIGV4cHJlc3Npb246ICdwcm91ZCcsXG4gICAgdGVybXM6IFsnY29zbW9sb2dpY2FsX3ByaW5jaXBsZScsICdodWJibGVzX2xhdyddLFxuICAgIGFjdGlvbkxhYmVsOiAnTGV0XHUyMDE5cyBQcm92ZSBJdCEnLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBNUENfVE9fTUxZIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB0eXBlIHsgTWVhc3VyZW1lbnRSZWNvcmQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEh1YmJsZUNoYXJ0IHtcbiAgcHJpdmF0ZSBjb250YWluZXI6IEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQpIHtcbiAgICB0aGlzLmNvbnRhaW5lciA9IGNvbnRhaW5lcjtcbiAgICB0aGlzLnJlbmRlcihbXSwgNzApO1xuICB9XG5cbiAgcmVuZGVyKG1lYXN1cmVtZW50czogTWVhc3VyZW1lbnRSZWNvcmRbXSwgaHViYmxlUmF0ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IDI1NjtcbiAgICBjb25zdCBoID0gMTUyO1xuICAgIGNvbnN0IHBhZEwgPSAzODtcbiAgICBjb25zdCBwYWRSID0gMTI7XG4gICAgY29uc3QgcGFkVCA9IDEyO1xuICAgIGNvbnN0IHBhZEIgPSAyNjtcbiAgICBjb25zdCBwbG90VyA9IHcgLSBwYWRMIC0gcGFkUjtcbiAgICBjb25zdCBwbG90SCA9IGggLSBwYWRUIC0gcGFkQjtcblxuICAgIGNvbnN0IG1heEQgPSBNYXRoLm1heChcbiAgICAgIDI2MCxcbiAgICAgIC4uLm1lYXN1cmVtZW50cy5tYXAoKG0pID0+IE1hdGguY2VpbChtLmRpc3RhbmNlTWx5IC8gNTApICogNTAgKyAzMClcbiAgICApO1xuICAgIGNvbnN0IG1heFRoZW9yeVYgPSAobWF4RCAvIE1QQ19UT19NTFkpICogaHViYmxlUmF0ZTtcbiAgICBjb25zdCBtYXhWID0gTWF0aC5tYXgoXG4gICAgICA1NTAwLFxuICAgICAgTWF0aC5jZWlsKG1heFRoZW9yeVYgLyAxMDAwKSAqIDEwMDAsXG4gICAgICAuLi5tZWFzdXJlbWVudHMubWFwKChtKSA9PiBNYXRoLmNlaWwobS5zcGVlZEttUyAvIDEwMDApICogMTAwMCArIDUwMClcbiAgICApO1xuXG4gICAgY29uc3QgdG9YID0gKGQ6IG51bWJlcikgPT4gcGFkTCArIChkIC8gbWF4RCkgKiBwbG90VztcbiAgICBjb25zdCB0b1kgPSAodjogbnVtYmVyKSA9PiBwYWRUICsgcGxvdEggLSAodiAvIG1heFYpICogcGxvdEg7XG5cbiAgICAvLyBHcmlkbGluZXNcbiAgICBjb25zdCBncmlkTGluZXM6IHN0cmluZ1tdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gMzsgaSsrKSB7XG4gICAgICBjb25zdCBneSA9IHBhZFQgKyAocGxvdEggKiBpKSAvIDQ7XG4gICAgICBncmlkTGluZXMucHVzaChcbiAgICAgICAgYDxsaW5lIHgxPVwiJHtwYWRMfVwiIHkxPVwiJHtneS50b0ZpeGVkKDEpfVwiIHgyPVwiJHt3IC0gcGFkUn1cIiB5Mj1cIiR7Z3kudG9GaXhlZCgxKX1cIiBzdHJva2U9XCJyZ2JhKDE0OCwxNzksMjU1LDAuMTQpXCIgc3Ryb2tlLWRhc2hhcnJheT1cIjMgM1wiIC8+YFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGd4ID0gcGFkTCArIChwbG90VyAqIGkpIC8gNDtcbiAgICAgIGdyaWRMaW5lcy5wdXNoKFxuICAgICAgICBgPGxpbmUgeDE9XCIke2d4LnRvRml4ZWQoMSl9XCIgeTE9XCIke3BhZFR9XCIgeDI9XCIke2d4LnRvRml4ZWQoMSl9XCIgeTI9XCIke3BhZFQgKyBwbG90SH1cIiBzdHJva2U9XCJyZ2JhKDE0OCwxNzksMjU1LDAuMTQpXCIgc3Ryb2tlLWRhc2hhcnJheT1cIjMgM1wiIC8+YFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBIdWJibGUgdGhlb3JldGljYWwgbGluZSB2ID0gSCAqIGRfTXBjXG4gICAgY29uc3QgZW5kRCA9IE1hdGgubWluKG1heEQsIChtYXhWIC8gaHViYmxlUmF0ZSkgKiBNUENfVE9fTUxZKTtcbiAgICBjb25zdCBlbmRWID0gKGVuZEQgLyBNUENfVE9fTUxZKSAqIGh1YmJsZVJhdGU7XG4gICAgY29uc3QgbGluZVgyID0gdG9YKGVuZEQpO1xuICAgIGNvbnN0IGxpbmVZMiA9IHRvWShlbmRWKTtcblxuICAgIC8vIERhdGEgcG9pbnRzXG4gICAgY29uc3QgcG9pbnRzID0gbWVhc3VyZW1lbnRzXG4gICAgICAubWFwKChtLCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgY3ggPSB0b1gobS5kaXN0YW5jZU1seSk7XG4gICAgICAgIGNvbnN0IGN5ID0gdG9ZKG0uc3BlZWRLbVMpO1xuICAgICAgICBjb25zdCBpc0xhdGVzdCA9IGlkeCA9PT0gbWVhc3VyZW1lbnRzLmxlbmd0aCAtIDE7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGc+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBpc0xhdGVzdFxuICAgICAgICAgICAgICAgID8gYDxjaXJjbGUgY3g9XCIke2N4LnRvRml4ZWQoMSl9XCIgY3k9XCIke2N5LnRvRml4ZWQoMSl9XCIgcj1cIjhcIiBmaWxsPVwiJHttLm9ic2VydmVyQ29sb3JIZXh9XCIgb3BhY2l0eT1cIjAuMjhcIiAvPmBcbiAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICA8Y2lyY2xlIGN4PVwiJHtjeC50b0ZpeGVkKDEpfVwiIGN5PVwiJHtjeS50b0ZpeGVkKDEpfVwiIHI9XCIke2lzTGF0ZXN0ID8gNC44IDogMy44fVwiIGZpbGw9XCIke20ub2JzZXJ2ZXJDb2xvckhleH1cIiBzdHJva2U9XCIjZmZmZmZmXCIgc3Ryb2tlLXdpZHRoPVwiMS4yXCI+XG4gICAgICAgICAgICAgIDx0aXRsZT4ke20uZnJvbU5hbWV9IFx1MjE5NCAke20udG9OYW1lfTogJHttLmRpc3RhbmNlTWx5LnRvRml4ZWQoMCl9IE1seSwgJHttLnNwZWVkS21TLnRvRml4ZWQoMCl9IGttL3M8L3RpdGxlPlxuICAgICAgICAgICAgPC9jaXJjbGU+XG4gICAgICAgICAgPC9nPlxuICAgICAgICBgO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IG1pZERMYWJlbCA9IE1hdGgucm91bmQobWF4RCAvIDIpO1xuICAgIGNvbnN0IG1pZFZMYWJlbCA9IE1hdGgucm91bmQobWF4ViAvIDIgLyAxMDApICogMTAwO1xuXG4gICAgdGhpcy5jb250YWluZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwICR7d30gJHtofVwiIHJvbGU9XCJpbWdcIiBhcmlhLWxhYmVsPVwiSHViYmxlIEV4cGFuc2lvbiBDaGFydCBwbG90dGluZyByZWNlc3Npb24gc3BlZWQgYWdhaW5zdCBkaXN0YW5jZVwiPlxuICAgICAgICAke2dyaWRMaW5lcy5qb2luKCcnKX1cbiAgICAgICAgPCEtLSBBeGVzIC0tPlxuICAgICAgICA8bGluZSB4MT1cIiR7cGFkTH1cIiB5MT1cIiR7cGFkVH1cIiB4Mj1cIiR7cGFkTH1cIiB5Mj1cIiR7cGFkVCArIHBsb3RIfVwiIHN0cm9rZT1cIiM3Yjk2Y2ZcIiBzdHJva2Utd2lkdGg9XCIxLjRcIiAvPlxuICAgICAgICA8bGluZSB4MT1cIiR7cGFkTH1cIiB5MT1cIiR7cGFkVCArIHBsb3RIfVwiIHgyPVwiJHt3IC0gcGFkUn1cIiB5Mj1cIiR7cGFkVCArIHBsb3RIfVwiIHN0cm9rZT1cIiM3Yjk2Y2ZcIiBzdHJva2Utd2lkdGg9XCIxLjRcIiAvPlxuXG4gICAgICAgIDwhLS0gVGhlb3JldGljYWwgSHViYmxlIExhdyBMaW5lIC0tPlxuICAgICAgICA8bGluZSB4MT1cIiR7dG9YKDApLnRvRml4ZWQoMSl9XCIgeTE9XCIke3RvWSgwKS50b0ZpeGVkKDEpfVwiIHgyPVwiJHtsaW5lWDIudG9GaXhlZCgxKX1cIiB5Mj1cIiR7bGluZVkyLnRvRml4ZWQoMSl9XCJcbiAgICAgICAgICAgICAgc3Ryb2tlPVwiIzVjZTFmZlwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtZGFzaGFycmF5PVwiNSAzXCIgb3BhY2l0eT1cIjAuODJcIiAvPlxuICAgICAgICA8dGV4dCB4PVwiJHtNYXRoLm1pbihsaW5lWDIgLSA0LCB3IC0gcGFkUiAtIDQpLnRvRml4ZWQoMSl9XCIgeT1cIiR7TWF0aC5tYXgocGFkVCArIDExLCBsaW5lWTIgLSA1KS50b0ZpeGVkKDEpfVwiXG4gICAgICAgICAgICAgIHRleHQtYW5jaG9yPVwiZW5kXCIgZmlsbD1cIiM1Y2UxZmZcIiBmb250LXNpemU9XCI5XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIj52ID0gSFx1MDBCN2Q8L3RleHQ+XG5cbiAgICAgICAgPCEtLSBQbG90dGVkIE1lYXN1cmVtZW50cyAtLT5cbiAgICAgICAgJHtwb2ludHN9XG5cbiAgICAgICAgPCEtLSBBeGlzIFRpY2sgTGFiZWxzIC0tPlxuICAgICAgICA8dGV4dCB4PVwiJHtwYWRMIC0gNH1cIiB5PVwiJHtwYWRUICsgNH1cIiB0ZXh0LWFuY2hvcj1cImVuZFwiIGZpbGw9XCIjYTZiOWRjXCIgZm9udC1zaXplPVwiOC41XCIgZm9udC1mYW1pbHk9XCJTcGFjZSBNb25vLCBtb25vc3BhY2VcIj4ke21heFZ9PC90ZXh0PlxuICAgICAgICA8dGV4dCB4PVwiJHtwYWRMIC0gNH1cIiB5PVwiJHsocGFkVCArIHBsb3RIIC8gMiArIDMpLnRvRml4ZWQoMSl9XCIgdGV4dC1hbmNob3I9XCJlbmRcIiBmaWxsPVwiI2E2YjlkY1wiIGZvbnQtc2l6ZT1cIjguNVwiIGZvbnQtZmFtaWx5PVwiU3BhY2UgTW9ubywgbW9ub3NwYWNlXCI+JHttaWRWTGFiZWx9PC90ZXh0PlxuICAgICAgICA8dGV4dCB4PVwiJHtwYWRMIC0gNH1cIiB5PVwiJHtwYWRUICsgcGxvdEggKyAzfVwiIHRleHQtYW5jaG9yPVwiZW5kXCIgZmlsbD1cIiNhNmI5ZGNcIiBmb250LXNpemU9XCI4LjVcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiPjA8L3RleHQ+XG5cbiAgICAgICAgPHRleHQgeD1cIiR7KHBhZEwgKyBwbG90VyAvIDIpLnRvRml4ZWQoMSl9XCIgeT1cIiR7aCAtIDEwfVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZmlsbD1cIiNhNmI5ZGNcIiBmb250LXNpemU9XCI4LjVcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiPiR7bWlkRExhYmVsfTwvdGV4dD5cbiAgICAgICAgPHRleHQgeD1cIiR7dyAtIHBhZFJ9XCIgeT1cIiR7aCAtIDEwfVwiIHRleHQtYW5jaG9yPVwiZW5kXCIgZmlsbD1cIiNhNmI5ZGNcIiBmb250LXNpemU9XCI4LjVcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiPiR7bWF4RH08L3RleHQ+XG5cbiAgICAgICAgPCEtLSBBeGlzIFRpdGxlcyAtLT5cbiAgICAgICAgPHRleHQgeD1cIiR7cGFkTCArIHBsb3RXIC8gMn1cIiB5PVwiJHtoIC0gMX1cIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiIGZpbGw9XCIjZWVmNWZmXCIgZm9udC1zaXplPVwiOVwiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIj5EaXN0YW5jZSBkIChNbHkpPC90ZXh0PlxuICAgICAgICA8dGV4dCB4PVwiMTBcIiB5PVwiJHtwYWRUICsgcGxvdEggLyAyfVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZmlsbD1cIiNlZWY1ZmZcIiBmb250LXNpemU9XCI5XCIgZm9udC13ZWlnaHQ9XCI3MDBcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIHRyYW5zZm9ybT1cInJvdGF0ZSgtOTAgMTAgJHtwYWRUICsgcGxvdEggLyAyfSlcIj5TcGVlZCAoa20vcyk8L3RleHQ+XG4gICAgICA8L3N2Zz5cbiAgICBgO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IEdMT1NTQVJZX1RFUk1TLCBUVVRPUklBTF9DQVJEUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBIdWJibGVDaGFydCB9IGZyb20gJy4vSHViYmxlQ2hhcnQnO1xuaW1wb3J0IHR5cGUgeyBDb3NtaWNBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBDb3NtaWNTY2VuZSB9IGZyb20gJy4vQ29zbWljU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU25hcHNob3QsIE1hc2NvdEV4cHJlc3Npb24gfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNjZW5lOiBDb3NtaWNTY2VuZTtcbiAgcHJpdmF0ZSBhdWRpbzogQ29zbWljQXVkaW87XG4gIHByaXZhdGUgYnVzOiBFdmVudEVtaXR0ZXI7XG4gIHByaXZhdGUgY2hhcnQ6IEh1YmJsZUNoYXJ0O1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnRTYW5kYm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1zYW5kYm94JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZ2FtZXBsYXlIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZXBsYXktaHVkJykhO1xuXG4gIHByaXZhdGUgaHVkU2VhdE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNlYXQtbmFtZScpITtcbiAgcHJpdmF0ZSBzZWF0UGlsbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VhdC1waWxscycpITtcbiAgcHJpdmF0ZSBodWRNZWFzdXJlUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbWVhc3VyZS1waWxsJykhO1xuICBwcml2YXRlIGh1ZE1lYXN1cmVDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbWVhc3VyZS1jb3VudCcpITtcblxuICBwcml2YXRlIGJ0blRvb2xTZWF0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b29sLXNlYXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Ub29sUnVsZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRvb2wtcnVsZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Ub2dnbGVBcnJvd3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRvZ2dsZS1hcnJvd3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DaGFydFRvZ2dsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2hhcnQtdG9nZ2xlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ2hhcnRDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2hhcnQtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBydWxlckJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdydWxlci1iYW5uZXInKSE7XG4gIHByaXZhdGUgcnVsZXJQcm9tcHRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3J1bGVyLXByb21wdC10ZXh0JykhO1xuICBwcml2YXRlIGJ0blJ1bGVyQ2FuY2VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ydWxlci1jYW5jZWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1YmJsZVBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1YmJsZS1wYW5lbCcpITtcbiAgcHJpdmF0ZSBsYXRlc3RSZWFkb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhdGVzdC1yZWFkb3V0JykhO1xuXG4gIHByaXZhdGUgbWFzY290Q2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXNjb3QtY2FyZCcpITtcbiAgcHJpdmF0ZSBtYXNjb3RJbWdzOiBSZWNvcmQ8TWFzY290RXhwcmVzc2lvbiwgSFRNTEltYWdlRWxlbWVudD4gPSB7XG4gICAgd2VsY29tZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc2NvdC1pbWctd2VsY29tZScpIGFzIEhUTUxJbWFnZUVsZW1lbnQsXG4gICAgZXVyZWthOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFzY290LWltZy1ldXJla2EnKSBhcyBIVE1MSW1hZ2VFbGVtZW50LFxuICAgIHByb3VkOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFzY290LWltZy1wcm91ZCcpIGFzIEhUTUxJbWFnZUVsZW1lbnQsXG4gIH07XG4gIHByaXZhdGUgbWFzY290U3RlcEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc2NvdC1zdGVwLWJhZGdlJykhO1xuICBwcml2YXRlIG1hc2NvdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc2NvdC10aXRsZScpITtcbiAgcHJpdmF0ZSBtYXNjb3RUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc2NvdC10ZXh0JykhO1xuICBwcml2YXRlIG1hc2NvdENoaXBzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc2NvdC1jaGlwcycpITtcbiAgcHJpdmF0ZSBtYXNjb3RHb2FsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc2NvdC1nb2FsJykhO1xuICBwcml2YXRlIGJ0bk1hc2NvdENsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tYXNjb3QtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NYXNjb3RBY3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1hc2NvdC1hY3Rpb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NYXNjb3RSZW9wZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1hc2NvdC1yZW9wZW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJ0blBsYXlQYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blN0ZXBFeHBhbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0ZXAtZXhwYW5kJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzZXRTY2FsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQtc2NhbGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJTY2FsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItc2NhbGUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjYWxlVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY2FsZS12YWwnKSE7XG5cbiAgcHJpdmF0ZSBzYW5kYm94QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhbmRib3gtYmFyJykhO1xuICBwcml2YXRlIHNsaWRlckh1YmJsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItaHViYmxlJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBodWRIVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1oLXZhbCcpITtcbiAgcHJpdmF0ZSBidG5Ub29sQWRkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b29sLWFkZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNhbmRib3hSZXNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2FuZGJveC1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blZpZXdDZXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12aWV3LWNlcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRlcm1Qb3BvdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rlcm0tcG9wb3ZlcicpITtcbiAgcHJpdmF0ZSBwb3BvdmVyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wb3Zlci10aXRsZScpITtcbiAgcHJpdmF0ZSBwb3BvdmVyUGxhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wb3Zlci1wbGFpbicpITtcbiAgcHJpdmF0ZSBwb3BvdmVyQW5hbG9neSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwb3BvdmVyLWFuYWxvZ3knKSE7XG4gIHByaXZhdGUgYnRuUG9wb3ZlckNsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wb3BvdmVyLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjZXJ0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2VydC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjZXJ0U3RhdFNlYXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NlcnQtc3RhdC1zZWF0cycpITtcbiAgcHJpdmF0ZSBjZXJ0U3RhdE1lYXN1cmVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NlcnQtc3RhdC1tZWFzdXJlcycpITtcbiAgcHJpdmF0ZSBidG5FbnRlclNhbmRib3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVudGVyLXNhbmRib3gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXBsYXlNaXNzaW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBsYXktbWlzc2lvbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbWFzY290RGlzbWlzc2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlQ2FyZEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBsYXN0U25hcHNob3Q6IEdhbWVTbmFwc2hvdCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdTY2FsZSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBDb3NtaWNTY2VuZSwgYXVkaW86IENvc21pY0F1ZGlvLCBidXM6IEV2ZW50RW1pdHRlcikge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5idXMgPSBidXM7XG4gICAgdGhpcy5jaGFydCA9IG5ldyBIdWJibGVDaGFydChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHViYmxlLWNoYXJ0LXdyYXAnKSEpO1xuXG4gICAgdGhpcy5wb3B1bGF0ZUdsb3NzYXJ5KCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gT2JqZWN0LnZhbHVlcyhHTE9TU0FSWV9URVJNUylcbiAgICAgIC5tYXAoXG4gICAgICAgICh0KSA9PiBgXG4gICAgICAgIDxhcnRpY2xlIGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgIDxoND4ke3QudGVybX08L2g0PlxuICAgICAgICAgIDxwPiR7dC5wbGFpbn08L3A+XG4gICAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1leFwiPiR7dC5hbmFsb2d5fTwvcD5cbiAgICAgICAgPC9hcnRpY2xlPlxuICAgICAgYFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIC8vIFN0YXJ0IE1pc3Npb25cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2FyZENoaW1lKCk7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TWlzc2lvbihmYWxzZSk7XG4gICAgICB0aGlzLnNob3dUdXRvcmlhbENhcmQoMCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0U2FuZGJveC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNhcmRDaGltZSgpO1xuICAgICAgdGhpcy5zY2VuZS5zdGFydE1pc3Npb24odHJ1ZSk7XG4gICAgICB0aGlzLm1hc2NvdERpc21pc3NlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hc2NvdENhcmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0bk1hc2NvdFJlb3Blbi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIFRvcCB0b29sc1xuICAgIHRoaXMuYnRuVG9vbFNlYXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLnNjZW5lLnNldFRvb2xNb2RlKCdzZWF0Jyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blRvb2xSdWxlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0VG9vbE1vZGUodGhpcy5sYXN0U25hcHNob3Q/LnRvb2xNb2RlID09PSAncnVsZXInID8gJ3NlYXQnIDogJ3J1bGVyJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJ1bGVyQ2FuY2VsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRUb29sTW9kZSgnc2VhdCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ub2dnbGVBcnJvd3MuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLnNjZW5lLnRvZ2dsZUFycm93cygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnlDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ2hhcnRUb2dnbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmh1YmJsZVBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ21vYmlsZS1vcGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNoYXJ0Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmh1YmJsZVBhbmVsLmNsYXNzTGlzdC5yZW1vdmUoJ21vYmlsZS1vcGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gQm90dG9tIGV4cGFuc2lvbiBjb250cm9sc1xuICAgIHRoaXMuYnRuUGxheVBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRFeHBhbmRpbmcoISh0aGlzLmxhc3RTbmFwc2hvdD8uaXNFeHBhbmRpbmcgPz8gZmFsc2UpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3RlcEV4cGFuZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2NlbmUuc3RlcEV4cGFuc2lvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXNldFNjYWxlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRFeHBhbmRpbmcoZmFsc2UpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRTY2FsZUZhY3RvcigxLjAsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2xpZGVyU2NhbGUuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdTY2FsZSA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfSk7XG4gICAgdGhpcy5zbGlkZXJTY2FsZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdTY2FsZSA9IGZhbHNlO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyU2NhbGUuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnNldEV4cGFuZGluZyhmYWxzZSk7XG4gICAgICB0aGlzLnNjZW5lLnNldFNjYWxlRmFjdG9yKHBhcnNlRmxvYXQodGhpcy5zbGlkZXJTY2FsZS52YWx1ZSksIHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gU2FuZGJveCBjb250cm9sc1xuICAgIHRoaXMuc2xpZGVySHViYmxlLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zZXRIdWJibGVSYXRlKHBhcnNlRmxvYXQodGhpcy5zbGlkZXJIdWJibGUudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVG9vbEFkZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0VG9vbE1vZGUodGhpcy5sYXN0U25hcHNob3Q/LnRvb2xNb2RlID09PSAnYWRkX2dhbGF4eScgPyAnc2VhdCcgOiAnYWRkX2dhbGF4eScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TYW5kYm94UmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLnNjZW5lLnJlc2V0U2FuZGJveEdyaWQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVmlld0NlcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDYXJkQ2hpbWUoKTtcbiAgICAgIHRoaXMub3BlbkNlcnRpZmljYXRlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBNYXNjb3QgY29taWMgY2FyZFxuICAgIHRoaXMuYnRuTWFzY290Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLm1hc2NvdERpc21pc3NlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hc2NvdENhcmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0bk1hc2NvdFJlb3Blbi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTWFzY290QWN0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlQ2FyZEluZGV4ID09PSAyKSB7XG4gICAgICAgIC8vIEhlbHBmdWwgc2hvcnRjdXQ6IGFjdGl2YXRlcyBMYXNlciBSdWxlciByaWdodCBhd2F5IVxuICAgICAgICB0aGlzLnNjZW5lLnNldFRvb2xNb2RlKCdydWxlcicpO1xuICAgICAgfVxuICAgICAgdGhpcy5tYXNjb3REaXNtaXNzZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYXNjb3RDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5idG5NYXNjb3RSZW9wZW4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk1hc2NvdFJlb3Blbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNhcmRDaGltZSgpO1xuICAgICAgdGhpcy5tYXNjb3REaXNtaXNzZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuc2hvd1R1dG9yaWFsQ2FyZCh0aGlzLmFjdGl2ZUNhcmRJbmRleCk7XG4gICAgfSk7XG5cbiAgICAvLyBDZXJ0aWZpY2F0ZSBtb2RhbFxuICAgIHRoaXMuYnRuRW50ZXJTYW5kYm94LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5jZXJ0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLmVudGVyU2FuZGJveE1vZGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVwbGF5TWlzc2lvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2VydE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2VuZS5yZXNldE1pc3Npb24oKTtcbiAgICAgIHRoaXMuc2hvd1R1dG9yaWFsQ2FyZCgwKTtcbiAgICB9KTtcblxuICAgIC8vIEdsb3NzYXJ5IHRlcm0gdG9vbHRpcCBjaGlwcyAoZXZlbnQgZGVsZWdhdGlvbilcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChldikgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gZXYudGFyZ2V0IGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgIGNvbnN0IGNoaXAgPSB0YXJnZXQ/LmNsb3Nlc3Q8SFRNTEVsZW1lbnQ+KCdbZGF0YS10ZXJtXScpO1xuICAgICAgaWYgKGNoaXApIHtcbiAgICAgICAgY29uc3QgdGVybUlkID0gY2hpcC5kYXRhc2V0LnRlcm07XG4gICAgICAgIGlmICh0ZXJtSWQgJiYgR0xPU1NBUllfVEVSTVNbdGVybUlkXSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgICAgICB0aGlzLm9wZW5UZXJtUG9wb3Zlcih0ZXJtSWQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBvcG92ZXJDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMudGVybVBvcG92ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRlcm1Qb3BvdmVyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGV2KSA9PiB7XG4gICAgICBpZiAoZXYudGFyZ2V0ID09PSB0aGlzLnRlcm1Qb3BvdmVyKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy50ZXJtUG9wb3Zlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEJ1cyBzdWJzY3JpcHRpb25zXG4gICAgdGhpcy5idXMub24oJ3N0YXRlOnVwZGF0ZScsIChzbmFwOiBHYW1lU25hcHNob3QpID0+IHRoaXMucmVuZGVyU3RhdGUoc25hcCkpO1xuICAgIHRoaXMuYnVzLm9uKCd0dXRvcmlhbDphZHZhbmNlJywgKHN0ZXBJZHg6IG51bWJlcikgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2FyZENoaW1lKCk7XG4gICAgICB0aGlzLnNob3dUdXRvcmlhbENhcmQoc3RlcElkeCk7XG4gICAgfSk7XG4gICAgdGhpcy5idXMub24oJ21hc3Rlcjp1bmxvY2tlZCcsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJhZGdlRmFuZmFyZSgpO1xuICAgICAgdGhpcy5vcGVuQ2VydGlmaWNhdGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ1cy5vbignc2Z4OnNlYXRTaGlmdCcsICgpID0+IHRoaXMuYXVkaW8ucGxheVNlYXRTaGlmdCgpKTtcbiAgICB0aGlzLmJ1cy5vbignc2Z4Omxhc2VyUGluZycsICgpID0+IHRoaXMuYXVkaW8ucGxheUxhc2VyUGluZygpKTtcbiAgICB0aGlzLmJ1cy5vbignc2Z4OmV4cGFuZFRpY2snLCAoKSA9PiB0aGlzLmF1ZGlvLnBsYXlFeHBhbmRUaWNrKCkpO1xuICAgIHRoaXMuYnVzLm9uKCdzZng6Y2FyZENoaW1lJywgKCkgPT4gdGhpcy5hdWRpby5wbGF5Q2FyZENoaW1lKCkpO1xuICAgIHRoaXMuYnVzLm9uKCdzZng6Y2xpY2snLCAoKSA9PiB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuVGVybVBvcG92ZXIodGVybUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0ID0gR0xPU1NBUllfVEVSTVNbdGVybUlkXTtcbiAgICBpZiAoIXQpIHJldHVybjtcbiAgICB0aGlzLnBvcG92ZXJUaXRsZS50ZXh0Q29udGVudCA9IHQudGVybTtcbiAgICB0aGlzLnBvcG92ZXJQbGFpbi50ZXh0Q29udGVudCA9IHQucGxhaW47XG4gICAgdGhpcy5wb3BvdmVyQW5hbG9neS50ZXh0Q29udGVudCA9IHQuYW5hbG9neTtcbiAgICB0aGlzLnRlcm1Qb3BvdmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VHV0b3JpYWxDYXJkKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oVFVUT1JJQUxfQ0FSRFMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmFjdGl2ZUNhcmRJbmRleCA9IGNsYW1wZWQ7XG4gICAgY29uc3QgY2FyZCA9IFRVVE9SSUFMX0NBUkRTW2NsYW1wZWRdO1xuXG4gICAgKE9iamVjdC5rZXlzKHRoaXMubWFzY290SW1ncykgYXMgTWFzY290RXhwcmVzc2lvbltdKS5mb3JFYWNoKChrZXkpID0+IHtcbiAgICAgIHRoaXMubWFzY290SW1nc1trZXldLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGtleSAhPT0gY2FyZC5leHByZXNzaW9uKTtcbiAgICB9KTtcbiAgICB0aGlzLm1hc2NvdFN0ZXBCYWRnZS50ZXh0Q29udGVudCA9IGNhcmQuc3RlcEJhZGdlO1xuICAgIHRoaXMubWFzY290VGl0bGUudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIHRoaXMubWFzY290VGV4dC50ZXh0Q29udGVudCA9IGNhcmQudGV4dDtcbiAgICB0aGlzLm1hc2NvdEdvYWwudGV4dENvbnRlbnQgPSBjYXJkLmdvYWw7XG4gICAgdGhpcy5idG5NYXNjb3RBY3Rpb24udGV4dENvbnRlbnQgPSBjYXJkLmFjdGlvbkxhYmVsO1xuXG4gICAgdGhpcy5tYXNjb3RDaGlwcy5pbm5lckhUTUwgPSBjYXJkLnRlcm1zXG4gICAgICAubWFwKChpZCkgPT4ge1xuICAgICAgICBjb25zdCB0ID0gR0xPU1NBUllfVEVSTVNbaWRdO1xuICAgICAgICByZXR1cm4gdCA/IGA8YnV0dG9uIGNsYXNzPVwiY2hpcC10ZXJtXCIgZGF0YS10ZXJtPVwiJHtpZH1cIiB0eXBlPVwiYnV0dG9uXCI+XHVEODNEXHVEQ0ExICR7dC50ZXJtfTwvYnV0dG9uPmAgOiAnJztcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLm1hc2NvdERpc21pc3NlZCA9IGZhbHNlO1xuICAgIHRoaXMubWFzY290Q2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0bk1hc2NvdFJlb3Blbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkNlcnRpZmljYXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLmxhc3RTbmFwc2hvdDtcbiAgICBpZiAoc25hcCkge1xuICAgICAgdGhpcy5jZXJ0U3RhdFNlYXRzLnRleHRDb250ZW50ID0gYCR7c25hcC52aXNpdGVkQ29yZUNvdW50fSAvICR7c25hcC50b3RhbENvcmVDb3VudH1gO1xuICAgICAgdGhpcy5jZXJ0U3RhdE1lYXN1cmVzLnRleHRDb250ZW50ID0gYCR7c25hcC5tZWFzdXJlbWVudHMubGVuZ3RofWA7XG4gICAgfVxuICAgIHRoaXMuY2VydE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLmlubmVySFRNTCA9IG11dGVkXG4gICAgICA/IGA8c3ZnIGNsYXNzPVwidG9vbC1zdmdcIiB2aWV3Qm94PVwiMCAwIDIwIDIwXCIgd2lkdGg9XCIxNlwiIGhlaWdodD1cIjE2XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIxLjhcIiBhcmlhLWhpZGRlbj1cInRydWVcIj48cGF0aCBkPVwiTTMgOHY0aDMuNUwxMSAxNlY0TDYuNSA4SDN6XCIvPjxwYXRoIGQ9XCJNMTQgOGw0IDRNMTggOGwtNCA0XCIvPjwvc3ZnPmBcbiAgICAgIDogYDxzdmcgY2xhc3M9XCJ0b29sLXN2Z1wiIHZpZXdCb3g9XCIwIDAgMjAgMjBcIiB3aWR0aD1cIjE2XCIgaGVpZ2h0PVwiMTZcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cImN1cnJlbnRDb2xvclwiIHN0cm9rZS13aWR0aD1cIjEuOFwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPjxwYXRoIGQ9XCJNMyA4djRoMy41TDExIDE2VjRMNi41IDhIM3pcIi8+PHBhdGggZD1cIk0xNCA3LjVhNCA0IDAgMCAxIDAgNU0xNi4yIDUuM2E3IDcgMCAwIDEgMCA5LjRcIi8+PC9zdmc+YDtcbiAgICB0aGlzLmJ0bk11dGUuc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgbXV0ZWQgPyAnVW5tdXRlIFNvdW5kJyA6ICdNdXRlIFNvdW5kJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN0YXRlKHNuYXA6IEdhbWVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMubGFzdFNuYXBzaG90ID0gc25hcDtcblxuICAgIC8vIFRpdGxlIHZzIEdhbWVwbGF5IHZpc2liaWxpdHlcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5nYW1lcGxheUh1ZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuU3RhcnRTYW5kYm94LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzbmFwLm1hc3RlclVubG9ja2VkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdhbWVwbGF5SHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgLy8gQ3VycmVudCBPYnNlcnZlciBTZWF0IG5hbWVcbiAgICBjb25zdCBzZWF0ID0gc25hcC5nYWxheGllcy5maW5kKChnKSA9PiBnLmlkID09PSBzbmFwLm9ic2VydmVyU2VhdElkKSA/PyBzbmFwLmdhbGF4aWVzWzBdO1xuICAgIHRoaXMuaHVkU2VhdE5hbWUudGV4dENvbnRlbnQgPSBzZWF0Lm5hbWU7XG4gICAgdGhpcy5odWRTZWF0TmFtZS5zdHlsZS5jb2xvciA9IHNlYXQuY29sb3JIZXg7XG5cbiAgICAvLyA1IENvcmUgR2FsYXh5IFNlYXQgUGlsbHMgKGNsaWNrYWJsZSB0byBqdW1wIGRpcmVjdGx5IHRvbyEpXG4gICAgY29uc3QgY29yZUdhbGF4aWVzID0gc25hcC5nYWxheGllcy5maWx0ZXIoKGcpID0+IGcuaXNDb3JlKTtcbiAgICB0aGlzLnNlYXRQaWxscy5pbm5lckhUTUwgPSBjb3JlR2FsYXhpZXNcbiAgICAgIC5tYXAoKGcpID0+IHtcbiAgICAgICAgY29uc3QgY2xzID0gW1xuICAgICAgICAgICdzZWF0LXBpbGwnLFxuICAgICAgICAgIGcudmlzaXRlZCA/ICd2aXNpdGVkJyA6ICcnLFxuICAgICAgICAgIGcuaWQgPT09IHNuYXAub2JzZXJ2ZXJTZWF0SWQgPyAnY3VycmVudCcgOiAnJyxcbiAgICAgICAgXVxuICAgICAgICAgIC5maWx0ZXIoQm9vbGVhbilcbiAgICAgICAgICAuam9pbignICcpO1xuICAgICAgICByZXR1cm4gYDxidXR0b24gY2xhc3M9XCIke2Nsc31cIiBkYXRhLXNlYXQtaWQ9XCIke2cuaWR9XCIgdHlwZT1cImJ1dHRvblwiIHRpdGxlPVwiSnVtcCB0byAke2cubmFtZX1cIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke2cuY29sb3JIZXh9XCI+PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbC1uYW1lXCI+JHtnLnNob3J0TmFtZX08L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPmA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5zZWF0UGlsbHMucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXNlYXQtaWRdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQuc2VhdElkO1xuICAgICAgICBpZiAoaWQpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5zY2VuZS5zZWxlY3RTZWF0KGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBNZWFzdXJlbWVudCBjb3VudGVyIHBpbGxcbiAgICBjb25zdCBtQ291bnQgPSBzbmFwLm1lYXN1cmVtZW50cy5sZW5ndGg7XG4gICAgdGhpcy5odWRNZWFzdXJlQ291bnQudGV4dENvbnRlbnQgPSBtQ291bnQgPj0gMyA/IGAke21Db3VudH0gXHUyNzEzYCA6IGAke21Db3VudH0vM2A7XG4gICAgdGhpcy5odWRNZWFzdXJlUGlsbC5jbGFzc0xpc3QudG9nZ2xlKCdjb21wbGV0ZScsIG1Db3VudCA+PSAzKTtcblxuICAgIC8vIFRvb2wgYnV0dG9uc1xuICAgIHRoaXMuYnRuVG9vbFNlYXQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC50b29sTW9kZSA9PT0gJ3NlYXQnKTtcbiAgICB0aGlzLmJ0blRvb2xSdWxlci5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnRvb2xNb2RlID09PSAncnVsZXInKTtcbiAgICB0aGlzLmJ0blRvb2xBZGQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC50b29sTW9kZSA9PT0gJ2FkZF9nYWxheHknKTtcbiAgICB0aGlzLmJ0blRvZ2dsZUFycm93cy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnNob3dBcnJvd3MpO1xuXG4gICAgLy8gUnVsZXIgLyBBZGQgR2FsYXh5IGhlbHBlciBiYW5uZXJcbiAgICBpZiAoc25hcC50b29sTW9kZSA9PT0gJ3J1bGVyJykge1xuICAgICAgdGhpcy5ydWxlckJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIGlmIChzbmFwLnJ1bGVyRmlyc3RJZCkge1xuICAgICAgICBjb25zdCBmaXJzdEcgPSBzbmFwLmdhbGF4aWVzLmZpbmQoKGcpID0+IGcuaWQgPT09IHNuYXAucnVsZXJGaXJzdElkKTtcbiAgICAgICAgdGhpcy5ydWxlclByb21wdFRleHQudGV4dENvbnRlbnQgPSBgTGFzZXIgUnVsZXI6IExvY2tlZCBvbiAke2ZpcnN0Rz8uc2hvcnROYW1lID8/ICdHYWxheHkgMSd9IFx1MjAxNCBjbGljayBhIDJuZCBnYWxheHkgdG8gbWVhc3VyZSFgO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5ydWxlclByb21wdFRleHQudGV4dENvbnRlbnQgPSAnTGFzZXIgUnVsZXIgQWN0aXZlOiBDbGljayBhbnkgMiBnYWxheGllcyB0byBtZWFzdXJlIGRpc3RhbmNlICYgcmVjZXNzaW9uIHNwZWVkJztcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHNuYXAudG9vbE1vZGUgPT09ICdhZGRfZ2FsYXh5Jykge1xuICAgICAgdGhpcy5ydWxlckJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucnVsZXJQcm9tcHRUZXh0LnRleHRDb250ZW50ID0gYFNhbmRib3g6IENsaWNrIGVtcHR5IGdyaWQgc3BhY2UgdG8gcGxhY2UgYSBuZXcgZ2FsYXh5ICgke3NuYXAuZ2FsYXhpZXMubGVuZ3RofS8xMilgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJ1bGVyQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIEJvdHRvbSBzY2FsZSBjb250cm9sc1xuICAgIHRoaXMuYnRuUGxheVBhdXNlLnRleHRDb250ZW50ID0gc25hcC5pc0V4cGFuZGluZyA/ICdcdTIzRjggUGF1c2UnIDogJ1x1MjVCNiBFeHBhbmQnO1xuICAgIHRoaXMuaHVkU2NhbGVWYWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNjYWxlRmFjdG9yLnRvRml4ZWQoMil9XHUwMEQ3YDtcbiAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZ1NjYWxlKSB7XG4gICAgICB0aGlzLnNsaWRlclNjYWxlLnZhbHVlID0gc25hcC5zY2FsZUZhY3Rvci50b0ZpeGVkKDIpO1xuICAgIH1cblxuICAgIC8vIFNhbmRib3ggYmFyXG4gICAgdGhpcy5zYW5kYm94QmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzbmFwLnNhbmRib3hBY3RpdmUpO1xuICAgIHRoaXMuaHVkSFZhbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc25hcC5odWJibGVSYXRlKX1gO1xuICAgIHRoaXMuc2xpZGVySHViYmxlLnZhbHVlID0gYCR7TWF0aC5yb3VuZChzbmFwLmh1YmJsZVJhdGUpfWA7XG5cbiAgICAvLyBMaXZlIEh1YmJsZSBDaGFydCAmIExhdGVzdCBNZWFzdXJlbWVudCBSZWFkb3V0XG4gICAgdGhpcy5jaGFydC5yZW5kZXIoc25hcC5tZWFzdXJlbWVudHMsIHNuYXAuaHViYmxlUmF0ZSk7XG4gICAgY29uc3QgbGF0ZXN0ID0gc25hcC5tZWFzdXJlbWVudHNbc25hcC5tZWFzdXJlbWVudHMubGVuZ3RoIC0gMV07XG4gICAgaWYgKGxhdGVzdCkge1xuICAgICAgdGhpcy5sYXRlc3RSZWFkb3V0LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtcGFpclwiPiR7bGF0ZXN0LmZyb21OYW1lfSBcdTIxOTQgJHtsYXRlc3QudG9OYW1lfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1tZXRyaWNzIG1vbm9cIj5cbiAgICAgICAgICA8c3Bhbj5kID0gJHtsYXRlc3QuZGlzdGFuY2VNbHkudG9GaXhlZCgwKX0gTWx5PC9zcGFuPlxuICAgICAgICAgIDxzcGFuPnYgPSAke2xhdGVzdC5zcGVlZEttUy50b0ZpeGVkKDApfSBrbS9zPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtcGxhaW5cIj5cbiAgICAgICAgICBBdCBzY2FsZSA8c3Ryb25nPiR7bGF0ZXN0LnNjYWxlQXRNZWFzdXJlLnRvRml4ZWQoMil9XHUwMEQ3PC9zdHJvbmc+LCBzcGFjZSBzdHJldGNoaW5nIHB1c2hlcyB0aGVtIGFwYXJ0IGF0IDxzdHJvbmc+JHtsYXRlc3Quc3BlZWRLbVMudG9GaXhlZCgwKX0ga20vczwvc3Ryb25nPlx1MjAxNHNhbWUgc3BlZWQgZnJvbSBldmVyeSBzZWF0IVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubGF0ZXN0UmVhZG91dC5pbm5lckhUTUwgPVxuICAgICAgICAnPGRpdiBjbGFzcz1cInJlYWRvdXQtZW1wdHlcIj5Vc2UgdGhlIDxzdHJvbmc+TGFzZXIgUnVsZXI8L3N0cm9uZz4gb24gYW55IHR3byBnYWxheGllcyB0byBwbG90IGEgcG9pbnQgb24gdGhlIEh1YmJsZSBsaW5lITwvZGl2Pic7XG4gICAgfVxuXG4gICAgLy8gS2VlcCBtYXNjb3QgcmVvcGVuIHZpc2libGUgaWYgY2FyZCBkaXNtaXNzZWRcbiAgICBpZiAodGhpcy5tYXNjb3REaXNtaXNzZWQpIHtcbiAgICAgIHRoaXMubWFzY290Q2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuTWFzY290UmVvcGVuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZQUFJLEVBQUUsUUFBUSxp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QU0sRUFBRSxVQUFVLEVBQUUsT0FBTyxFQUFFLElBQUksQ0FBQyxNQUFNLEVBQUUsRUFBRTtBQUFBLFFBQ2xGLE9BQU8sTUFBTSxRQUFRO0FBQUEsTUFDdkI7QUFDQSxXQUFLLFVBQVUsVUFBVSxRQUFRO0FBQUEsSUFDbkMsQ0FBQztBQUVEO0FBQUEsTUFDRSxNQUFNO0FBQ0osWUFBSSxDQUFDLFdBQVksUUFBTztBQUN4QixlQUFPO0FBQUEsVUFDTCxDQUFDLFFBQVEsR0FBRztBQUFBLFlBQ1YsZUFBZTtBQUFBLFlBQ2YsZ0JBQWdCLFdBQVc7QUFBQSxZQUMzQixrQkFBa0IsS0FBSyxJQUFJLFNBQVMsa0JBQWtCLFdBQVcsYUFBYSxNQUFNO0FBQUEsWUFDcEYsZ0JBQWdCLFdBQVcsU0FBUyxPQUFPLENBQUMsTUFBTSxFQUFFLFVBQVUsRUFBRSxPQUFPLEVBQUUsSUFBSSxDQUFDLE1BQU0sRUFBRSxFQUFFO0FBQUEsWUFDeEYsT0FBTyxNQUFNLFFBQVE7QUFBQSxVQUN2QjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxFQUFFLFlBQVksS0FBTTtBQUFBLElBQ3RCO0FBR0EsU0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxTQUFLO0FBQUEsRUFDUDtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
