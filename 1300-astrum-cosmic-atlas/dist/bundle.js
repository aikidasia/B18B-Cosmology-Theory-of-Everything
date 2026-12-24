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
  var ObservatoryAudio = class {
    mgr;
    bgmLoaded = false;
    bgmStarted = false;
    lastTickTime = 0;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "astrum_cosmic_atlas_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        const res = await this.mgr.load({
          cosmos_bgm: "assets/audio/cosmos_bgm.mp3"
        });
        if (res.loaded.includes("cosmos_bgm") && !this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("cosmos_bgm", { loop: true, volume: 0.34, fadeMs: 1200 });
        }
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("cosmos_bgm", { loop: true, volume: 0.34, fadeMs: 800 });
      }
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      this.mgr.unlock();
      return this.mgr.toggleMute();
    }
    setMuted(muted) {
      this.mgr.setMuted(muted);
    }
    getSynthNodes() {
      if (this.mgr.isMuted()) return null;
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out || ctx.state !== "running") return null;
      return { ctx, out };
    }
    playUiClick() {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.045);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.07);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.075);
    }
    playAlert(pillarIndex) {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const baseFreqs = [440, 392, 493.88, 523.25];
      const base = baseFreqs[pillarIndex % baseFreqs.length];
      [0, 0.16].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const freq = i === 0 ? base : base * 0.78;
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(1e-3, now + offset);
        gain.gain.linearRampToValueAtTime(0.22, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + offset + 0.14);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
      });
    }
    playTick(matchNorm) {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      if (now - this.lastTickTime < 0.045) return;
      this.lastTickTime = now;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const freq = 320 + Math.max(0, Math.min(1, matchNorm)) * 560;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 6e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.035);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.04);
    }
    playLockIn() {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 987.77, 1174.66];
      freqs.forEach((f, idx) => {
        const t = now + idx * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx < 3 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.45);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }
    playDiscovery() {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const freqs = [587.33, 880, 1174.66];
      freqs.forEach((f, idx) => {
        const t = now + idx * 0.07;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.35);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }
    playVictory() {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const chord = [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, idx) => {
        const t = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx < 2 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 1.35);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 1.4);
      });
    }
    playTimeout() {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const now = ctx.currentTime;
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.32);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.35);
      });
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/data.ts
  var PILLAR_ORDER = ["exoplanet", "blackhole", "sirens", "quantum"];
  var PILLARS = {
    exoplanet: {
      id: "exoplanet",
      index: 0,
      name: "Exoplanet Biosignatures",
      shortName: "Exoplanet",
      subtitle: "Earth-2.0 Atmosphere Spectroscopy",
      accentHex: "#10b981",
      accentRgb: "16, 185, 129",
      imagePath: "assets/sprites/panel_exoplanet.png",
      metricLabel: "SPECTRAL BANDS",
      metricUnit: "O\u2082 / H\u2082O / CH\u2084",
      realWorldTool: "James Webb Space Telescope (JWST) Transmission Spectrograph",
      conceptTitle: "What Are Exoplanet Biosignatures?",
      conceptSummary: "A biosignature is a chemical clue in a distant planet\u2019s air\u2014like oxygen, water vapor, and methane appearing together\u2014that hints living things might be present.",
      conceptAnalogy: "Think of starlight passing through a planet\u2019s atmosphere like sunlight shining through stained glass: each gas leaves its own unique dark barcode in the rainbow of light.",
      conceptHowItWorks: "When an exoplanet crosses in front of its star, our spectrograph splits the starlight into wavelengths and checks for dips matching Oxygen (O\u2082), Water (H\u2082O), and Methane (CH\u2084).",
      calibrationHint: "Align the spectrograph wave spacing and phase to sharpen the atmospheric barcode!",
      entries: [
        {
          tier: 1,
          threshold: 25,
          title: "Water Vapor Absorption Detected",
          finding: "Confirmed liquid-compatible H\u2082O vapor bands at 1.4 and 1.9 microns.",
          evidence: "Transit depth shows a temperate cloud deck around 288 K (15 \xB0C)."
        },
        {
          tier: 2,
          threshold: 60,
          title: "Oxygen + Methane Disequilibrium",
          finding: "Both O\u2082 and CH\u2084 coexist in the upper atmosphere\u2014normally they destroy each other.",
          evidence: "Continuous biological replenishment is the leading scientific hypothesis."
        },
        {
          tier: 3,
          threshold: 100,
          title: "Earth-2.0 Biosignature Confirmed",
          finding: "Full multi-band atmospheric profile compiled for Kepler-Astrum-4d.",
          evidence: "Ozone shield, liquid water cycle, and active biosphere markers logged."
        }
      ]
    },
    blackhole: {
      id: "blackhole",
      index: 1,
      name: "VLBI Black Hole Imaging",
      shortName: "Black Hole",
      subtitle: "Supermassive Interferometry Array",
      accentHex: "#f59e0b",
      accentRgb: "245, 158, 11",
      imagePath: "assets/sprites/panel_blackhole.png",
      metricLabel: "ARRAY BASELINE",
      metricUnit: "1.3 mm VLBI",
      realWorldTool: "Event Horizon Telescope (EHT) Global Radio Array",
      conceptTitle: "What Is VLBI Black Hole Imaging?",
      conceptSummary: "VLBI (Very Long Baseline Interferometry) links radio telescopes all across Earth\u2014and in orbit\u2014so they act together like one giant planet-sized camera.",
      conceptAnalogy: "Imagine trying to spot an orange on the Moon from your backyard. A single telescope is too small, so astronomers combine dishes worldwide using atomic clocks to zoom in.",
      conceptHowItWorks: "Superheated gas whips around a spinning black hole at near light speed. By matching the exact radio wave timing between dishes, we reconstruct the glowing photon ring.",
      calibrationHint: "Synchronize the radio dish phase and frequency so all array baselines focus into one crisp image!",
      entries: [
        {
          tier: 1,
          threshold: 25,
          title: "Atomic Clock Fringe Lock",
          finding: "Eight global radio observatories locked to picosecond timing accuracy.",
          evidence: "First interferometric fringes detected from the galactic core."
        },
        {
          tier: 2,
          threshold: 60,
          title: "Relativistic Photon Ring Mapped",
          finding: "Bright asymmetric crescent reveals plasma orbiting close to light speed.",
          evidence: "Doppler beaming confirms clockwise spin at 82% of maximum Kerr spin."
        },
        {
          tier: 3,
          threshold: 100,
          title: "Event Horizon Shadow Synthesized",
          finding: "Direct shadow diameter matches General Relativity to within 1.8%.",
          evidence: "6.5-billion-solar-mass supermassive black hole charted in the Atlas."
        }
      ]
    },
    sirens: {
      id: "sirens",
      index: 2,
      name: "Standard Sirens",
      shortName: "Std. Sirens",
      subtitle: "Neutron-Star Merger Expansion Sync",
      accentHex: "#06b6d4",
      accentRgb: "6, 182, 212",
      imagePath: "assets/sprites/panel_sirens.png",
      metricLabel: "HUBBLE DRIFT",
      metricUnit: "km/s/Mpc",
      realWorldTool: "LIGO / Virgo / KAGRA Gravitational-Wave Observatories",
      conceptTitle: "What Are Cosmic Standard Sirens?",
      conceptSummary: "When two ultra-dense neutron stars spiral together and collide, they send out ripples in spacetime called gravitational waves\u2014like a cosmic siren whose volume tells us how far away it is.",
      conceptAnalogy: "Just like you can tell how far away an ambulance is by how loud its siren sounds, astronomers measure the loudness of gravitational waves to find exact cosmic distances.",
      conceptHowItWorks: "We pair the gravitational-wave distance with the galaxy\u2019s light redshift (how stretched its light is) to measure how fast our entire universe is expanding!",
      calibrationHint: "Match the gravitational-wave chirp frequency and phase to lock onto the neutron-star merger!",
      entries: [
        {
          tier: 1,
          threshold: 25,
          title: "Inspiral Chirp Waveform Captured",
          finding: "Rising spacetime ripple frequency tracked across 1,400 final orbits.",
          evidence: "Combined binary mass calculated at 2.74 solar masses."
        },
        {
          tier: 2,
          threshold: 60,
          title: "Kilonova Optical Counterpart Linked",
          finding: "Telescopes pinpointed the glowing gold-forging explosion in NGC-4993.",
          evidence: "Host galaxy redshift measured cleanly alongside gravitational distance."
        },
        {
          tier: 3,
          threshold: 100,
          title: "Cosmic Expansion Rate Calibrated",
          finding: "Multi-messenger Hubble Constant narrowed with independent siren data.",
          evidence: "Expansion timeline of the Observable Universe verified in the Atlas."
        }
      ]
    },
    quantum: {
      id: "quantum",
      index: 3,
      name: "Quantum-Gravity Frontiers",
      shortName: "Quantum",
      subtitle: "Planck-Scale Spacetime Interference",
      accentHex: "#8b5cf6",
      accentRgb: "139, 92, 246",
      imagePath: "assets/sprites/panel_quantum.png",
      metricLabel: "PLANCK COHERENCE",
      metricUnit: "10\u207B\xB3\u2075 m",
      realWorldTool: "Gamma-Ray Space Telescopes & Quantum Laser Interferometers",
      conceptTitle: "What Is Quantum Gravity?",
      conceptSummary: "Today, physics has two great rulebooks: General Relativity (for giant stars and gravity) and Quantum Mechanics (for tiny atoms). Quantum Gravity seeks one unified Theory of Everything.",
      conceptAnalogy: "From an airplane, the ocean looks completely smooth. Zoom in close, and it\u2019s choppy foam. Scientists test whether empty space itself looks foamy at the tiniest Planck scale!",
      conceptHowItWorks: "By timing ultra-high-energy gamma rays from billions of light-years away and watching laser interference patterns, we look for tiny delays caused by quantum spacetime foam.",
      calibrationHint: "Stabilize the quantum wave interference pattern to isolate Planck-scale signals!",
      entries: [
        {
          tier: 1,
          threshold: 25,
          title: "Gamma-Ray Burst Arrival Timed",
          finding: "Photons from 8 billion light-years away compared across energy bands.",
          evidence: "Speed of light holds steady down to trillionths of a second."
        },
        {
          tier: 2,
          threshold: 60,
          title: "Spacetime Foam Bounds Tightened",
          finding: "Laser cavity interference filters out thermal and seismic noise.",
          evidence: "New precision limits placed on microscopic spacetime granularity."
        },
        {
          tier: 3,
          threshold: 100,
          title: "Unified Horizon Model Compiled",
          finding: "Quantum information & black-hole entropy datasets bridged into one framework.",
          evidence: "Grand Capstone milestone complete: Frontier physics mapped in the Atlas."
        }
      ]
    }
  };
  var GLOSSARY_TERMS = [
    {
      term: "Multi-Messenger Astronomy",
      pillarId: "general",
      simpleDef: 'Studying the universe using multiple cosmic "senses" at once\u2014visible light, radio waves, gamma rays, and gravitational waves.',
      realWorldExample: "Combining LIGO ripples with space telescopes to watch two neutron stars collide."
    },
    {
      term: "Spectroscopy",
      pillarId: "exoplanet",
      simpleDef: 'Splitting light into a detailed rainbow so scientists can read the chemical "barcodes" of distant planets and stars.',
      realWorldExample: "JWST analyzing starlight passing through an exoplanet\u2019s atmosphere."
    },
    {
      term: "Biosignature",
      pillarId: "exoplanet",
      simpleDef: "A scientific clue\u2014such as oxygen paired with methane\u2014that strongly points to living organisms.",
      realWorldExample: "Earth\u2019s own atmosphere has abundant oxygen and methane because of plants and microbes."
    },
    {
      term: "Interferometry (VLBI)",
      pillarId: "blackhole",
      simpleDef: "Linking telescopes far apart around the globe so they combine signals and act like one super-sharp giant telescope.",
      realWorldExample: "The Event Horizon Telescope capturing the first direct image of a black hole."
    },
    {
      term: "Event Horizon",
      pillarId: "blackhole",
      simpleDef: "The invisible boundary around a black hole where gravity is so strong that not even light can escape.",
      realWorldExample: "The dark central shadow inside the glowing orange ring of M87*."
    },
    {
      term: "Gravitational Waves",
      pillarId: "sirens",
      simpleDef: "Invisible ripples in the fabric of space and time created when massive objects like neutron stars or black holes accelerate.",
      realWorldExample: "First directly detected by LIGO in 2015, stretching lasers by less than a proton\u2019s width."
    },
    {
      term: "Redshift",
      pillarId: "sirens",
      simpleDef: "The stretching of light toward redder wavelengths as distant galaxies move away from us in an expanding universe.",
      realWorldExample: "Astronomers use redshift to measure how fast galaxies are receding."
    },
    {
      term: "Standard Siren",
      pillarId: "sirens",
      simpleDef: 'A colliding pair of neutron stars whose gravitational-wave "volume" reveals its exact distance across space.',
      realWorldExample: "Event GW170817 gave scientists a brand-new ruler for cosmic expansion."
    },
    {
      term: "Planck Scale",
      pillarId: "quantum",
      simpleDef: "The unimaginably tiny distance (~10\u207B\xB3\u2075 meters) where gravity and quantum physics collide\u2014far smaller than an atom.",
      realWorldExample: "If an atom were enlarged to the size of the whole universe, the Planck length would be like a tree."
    },
    {
      term: "Spacetime Foam",
      pillarId: "quantum",
      simpleDef: "The hypothesis that empty space is not perfectly smooth at the smallest scales, but bubbles with tiny quantum fluctuations.",
      realWorldExample: "Tested by watching whether high-energy gamma rays from distant galaxies arrive slightly delayed."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: "welcome",
      title: "Welcome, Chief Cosmologist!",
      body: "You command the Astrum Multi-Messenger Observatory. Your mission: keep all four deep-space consoles in sync to synthesize the Atlas of the Observable Universe (100%) before the Mission Timer runs out.",
      highlightSelector: ".hud-bar",
      actionLabel: "Next: Meet the 4 Consoles"
    },
    {
      id: "consoles",
      title: "Four Synchronized Cosmic Consoles",
      body: "Each screen tracks a real frontier of astronomy: Exoplanet Biosignatures, VLBI Black Hole Imaging, Standard Sirens, and Quantum Gravity. While In Sync, they automatically gather discovery data and fill your Atlas!",
      highlightSelector: ".console-grid",
      actionLabel: "Next: Handle a Signal Drift"
    },
    {
      id: "drift",
      title: "Alert! A Console Has Drifted",
      body: "Periodically, cosmic interference knocks a console out of sync\u2014turning its border pulsing red and playing a warning chime. Click the flashing Exoplanet console (or its Calibrate button) to bring it back online!",
      highlightSelector: '[data-pillar="exoplanet"]',
      actionLabel: "Calibrate Exoplanet Now",
      requireCalibration: true
    }
  ];

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/game.ts
  var DEFAULT_MISSION_TIME = 180;
  var BASE_SYNC_RATE = 1.65;
  var CALIBRATION_BONUS = 18;
  var LOCK_MATCH_THRESHOLD = 91;
  var LOCK_HOLD_REQUIRED = 0.28;
  var ObservatoryGame = class extends eventemitter3_default {
    audio;
    screen = "title";
    timeRemaining = DEFAULT_MISSION_TIME;
    totalMissionTime = DEFAULT_MISSION_TIME;
    won = false;
    score = 0;
    calibrationsCompleted = 0;
    pillars;
    activeCalibration = null;
    tutorialActive = false;
    tutorialStepIndex = 0;
    conceptModalPillar = null;
    atlasOpen = false;
    manualPaused = false;
    savedStats = {
      missionsCompleted: 0,
      bestTimeRemaining: 0,
      totalCalibrations: 0
    };
    driftCooldown = 7;
    alertChimeTimer = 0;
    elapsedReal = 0;
    pendingOpenAfterConcept = null;
    constructor(audio) {
      super();
      this.audio = audio;
      this.pillars = this.createInitialPillars();
      void this.hydrateStats();
    }
    async hydrateStats() {
      const loaded = await loadState("astrum_cosmic_atlas_stats", this.savedStats);
      if (loaded && typeof loaded.missionsCompleted === "number") {
        this.savedStats = loaded;
        this.emit("stateChanged");
      }
    }
    createInitialPillars() {
      return {
        exoplanet: this.makePillar("exoplanet"),
        blackhole: this.makePillar("blackhole"),
        sirens: this.makePillar("sirens"),
        quantum: this.makePillar("quantum")
      };
    }
    makePillar(id) {
      return {
        id,
        progress: 0,
        status: "sync",
        driftTime: 0,
        calibrationsCompleted: 0,
        unlockedTier: 0,
        conceptSeen: false,
        lastLockFlash: 0
      };
    }
    get synthesis() {
      const sum = PILLAR_ORDER.reduce((acc, id) => acc + this.pillars[id].progress, 0);
      return Math.min(100, sum / PILLAR_ORDER.length);
    }
    get driftingCount() {
      return PILLAR_ORDER.filter((id) => this.pillars[id].status === "drifting").length;
    }
    get pauseReason() {
      if (this.screen !== "playing") return null;
      if (this.tutorialActive) return "Tutorial";
      if (this.conceptModalPillar) return "Science Brief";
      if (this.atlasOpen) return "Cosmic Atlas";
      if (this.manualPaused) return "Paused";
      return null;
    }
    get isTimerPaused() {
      return this.pauseReason !== null;
    }
    startMission(skipTutorial = false) {
      this.screen = "playing";
      this.timeRemaining = DEFAULT_MISSION_TIME;
      this.totalMissionTime = DEFAULT_MISSION_TIME;
      this.won = false;
      this.score = 0;
      this.calibrationsCompleted = 0;
      this.pillars = this.createInitialPillars();
      this.activeCalibration = null;
      this.conceptModalPillar = null;
      this.atlasOpen = false;
      this.manualPaused = false;
      this.pendingOpenAfterConcept = null;
      this.driftCooldown = 6.5;
      this.alertChimeTimer = 0;
      if (!skipTutorial) {
        this.tutorialActive = true;
        this.tutorialStepIndex = 0;
      } else {
        this.tutorialActive = false;
        this.tutorialStepIndex = 0;
      }
      this.emit("stateChanged");
    }
    advanceTutorial() {
      if (!this.tutorialActive) return;
      this.audio.playUiClick();
      const currentStep = TUTORIAL_STEPS[this.tutorialStepIndex];
      if (currentStep?.requireCalibration) {
        this.openCalibration("exoplanet", true);
        return;
      }
      if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
        this.tutorialStepIndex += 1;
        if (TUTORIAL_STEPS[this.tutorialStepIndex]?.requireCalibration) {
          this.triggerDrift("exoplanet");
        }
        this.emit("stateChanged");
      } else {
        this.tutorialActive = false;
        this.emit("stateChanged");
      }
    }
    skipTutorial() {
      this.audio.playUiClick();
      this.tutorialActive = false;
      if (this.pillars.exoplanet.status === "drifting" && this.pillars.exoplanet.progress === 0) {
        this.pillars.exoplanet.status = "sync";
      }
      this.emit("stateChanged");
    }
    openTutorial() {
      if (this.screen !== "playing") return;
      this.audio.playUiClick();
      this.atlasOpen = false;
      this.conceptModalPillar = null;
      this.activeCalibration = null;
      this.tutorialActive = true;
      this.tutorialStepIndex = 0;
      this.emit("stateChanged");
    }
    openAtlas(open) {
      this.audio.playUiClick();
      this.atlasOpen = open;
      if (open) {
        this.conceptModalPillar = null;
      }
      this.emit("stateChanged");
    }
    openConcept(pillarId, thenCalibrate = false) {
      this.audio.playUiClick();
      this.pillars[pillarId].conceptSeen = true;
      this.conceptModalPillar = pillarId;
      this.pendingOpenAfterConcept = thenCalibrate ? pillarId : null;
      this.emit("stateChanged");
    }
    closeConcept() {
      this.audio.playUiClick();
      const nextCalibrate = this.pendingOpenAfterConcept;
      this.conceptModalPillar = null;
      this.pendingOpenAfterConcept = null;
      if (nextCalibrate && this.screen === "playing") {
        this.openCalibration(nextCalibrate, false);
      } else {
        this.emit("stateChanged");
      }
    }
    handlePanelInteract(pillarId) {
      if (this.screen !== "playing") return;
      const pillar = this.pillars[pillarId];
      if (this.tutorialActive && TUTORIAL_STEPS[this.tutorialStepIndex]?.requireCalibration && pillarId === "exoplanet") {
        this.openCalibration("exoplanet", true);
        return;
      }
      if (!pillar.conceptSeen && !this.tutorialActive) {
        this.openConcept(pillarId, pillar.status === "drifting");
        return;
      }
      if (pillar.status === "drifting") {
        this.openCalibration(pillarId, false);
      } else {
        this.openConcept(pillarId, false);
      }
    }
    triggerDrift(pillarId) {
      const p = this.pillars[pillarId];
      if (p.status === "complete" || p.status === "drifting") return;
      p.status = "drifting";
      p.driftTime = 0;
      this.audio.playAlert(PILLARS[pillarId].index);
      this.emit("stateChanged");
    }
    openCalibration(pillarId, isTutorial = false) {
      if (this.screen !== "playing") return;
      const p = this.pillars[pillarId];
      if (p.status === "complete") return;
      this.audio.playUiClick();
      this.atlasOpen = false;
      this.conceptModalPillar = null;
      const targetFreq = isTutorial ? 2.4 : Number((1.5 + Math.random() * 2.2).toFixed(2));
      const targetPhase = isTutorial ? 60 : Math.floor(15 + Math.random() * 70);
      const playerFreq = isTutorial ? 1.4 : Number(
        (targetFreq > 2.5 ? targetFreq - 0.95 : targetFreq + 0.95).toFixed(2)
      );
      const playerPhase = isTutorial ? targetPhase : (targetPhase + 42) % 100;
      const session = {
        pillarId,
        targetFreq,
        targetPhase,
        playerFreq,
        playerPhase,
        matchPercent: 0,
        lockHoldTime: 0,
        locked: false,
        lockAnimTimer: 0,
        isTutorial,
        singleAxis: isTutorial
      };
      session.matchPercent = this.computeMatchPercent(session);
      this.activeCalibration = session;
      this.emit("stateChanged");
    }
    closeCalibration() {
      if (!this.activeCalibration) return;
      this.audio.playUiClick();
      this.activeCalibration = null;
      this.emit("stateChanged");
    }
    updateCalibrationControls(freq, phase) {
      const s = this.activeCalibration;
      if (!s || s.locked) return;
      const clampedFreq = Math.max(1, Math.min(4.2, freq));
      const clampedPhase = (phase % 100 + 100) % 100;
      const changed = Math.abs(clampedFreq - s.playerFreq) > 5e-3 || Math.abs(clampedPhase - s.playerPhase) > 0.3;
      s.playerFreq = clampedFreq;
      s.playerPhase = s.singleAxis ? s.targetPhase : clampedPhase;
      s.matchPercent = this.computeMatchPercent(s);
      if (changed) {
        this.audio.playTick(s.matchPercent / 100);
      }
      if (s.matchPercent >= 96) {
        this.completeCalibrationLock();
      }
    }
    autoLockCalibration() {
      const s = this.activeCalibration;
      if (!s || s.locked) return;
      s.playerFreq = s.targetFreq;
      s.playerPhase = s.targetPhase;
      s.matchPercent = 100;
      this.completeCalibrationLock();
    }
    computeMatchPercent(s) {
      const freqDiff = Math.abs(s.playerFreq - s.targetFreq) / 1.8;
      let phaseRaw = Math.abs(s.playerPhase - s.targetPhase);
      if (phaseRaw > 50) phaseRaw = 100 - phaseRaw;
      const phaseDiff = phaseRaw / 50;
      const combinedErr = s.singleAxis ? freqDiff : freqDiff * 0.6 + phaseDiff * 0.4;
      const raw = Math.max(0, 1 - combinedErr);
      return Math.round(Math.pow(raw, 0.85) * 100);
    }
    completeCalibrationLock() {
      const s = this.activeCalibration;
      if (!s || s.locked) return;
      s.locked = true;
      s.playerFreq = s.targetFreq;
      s.playerPhase = s.targetPhase;
      s.matchPercent = 100;
      s.lockAnimTimer = 0.72;
      const p = this.pillars[s.pillarId];
      p.status = "sync";
      p.driftTime = 0;
      p.calibrationsCompleted += 1;
      p.lastLockFlash = 1;
      p.conceptSeen = true;
      this.calibrationsCompleted += 1;
      this.score += 250;
      const bonus = s.isTutorial ? 12 : CALIBRATION_BONUS;
      this.addPillarProgress(s.pillarId, bonus);
      this.audio.playLockIn();
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate?.(18);
      }
      if (s.isTutorial) {
        this.tutorialActive = false;
      }
      this.emit("calibrationLocked", s.pillarId, bonus);
      this.emit("stateChanged");
    }
    addPillarProgress(pillarId, amount) {
      const p = this.pillars[pillarId];
      if (p.status === "complete") return;
      p.progress = Math.min(100, p.progress + amount);
      const cfg = PILLARS[pillarId];
      for (const entry of cfg.entries) {
        if (p.progress >= entry.threshold && p.unlockedTier < entry.tier) {
          p.unlockedTier = entry.tier;
          this.score += entry.tier * 150;
          this.audio.playDiscovery();
          this.emit("discoveryUnlocked", pillarId, entry.tier);
        }
      }
      if (p.progress >= 100) {
        p.progress = 100;
        p.status = "complete";
        this.score += 500;
      }
    }
    step(dt) {
      const safeDt = Math.max(0, Math.min(0.1, dt));
      this.elapsedReal += safeDt;
      for (const id of PILLAR_ORDER) {
        if (this.pillars[id].lastLockFlash > 0) {
          this.pillars[id].lastLockFlash = Math.max(0, this.pillars[id].lastLockFlash - safeDt * 1.5);
        }
      }
      if (this.activeCalibration) {
        const s = this.activeCalibration;
        if (s.locked) {
          s.lockAnimTimer -= safeDt;
          if (s.lockAnimTimer <= 0) {
            this.activeCalibration = null;
            this.emit("stateChanged");
          }
        } else if (s.matchPercent >= LOCK_MATCH_THRESHOLD) {
          s.lockHoldTime += safeDt;
          if (s.lockHoldTime >= LOCK_HOLD_REQUIRED) {
            this.completeCalibrationLock();
          }
        } else {
          s.lockHoldTime = Math.max(0, s.lockHoldTime - safeDt * 2);
        }
      }
      if (this.screen !== "playing" || this.isTimerPaused) {
        return;
      }
      this.timeRemaining = Math.max(0, this.timeRemaining - safeDt);
      let allComplete = true;
      for (const id of PILLAR_ORDER) {
        const p = this.pillars[id];
        if (p.status === "sync") {
          this.addPillarProgress(id, BASE_SYNC_RATE * safeDt);
        } else if (p.status === "drifting") {
          p.driftTime += safeDt;
        }
        if (p.status !== "complete") {
          allComplete = false;
        }
      }
      if (allComplete || this.synthesis >= 100) {
        this.finishMission(true);
        return;
      }
      if (this.timeRemaining <= 0) {
        this.finishMission(false);
        return;
      }
      const driftingList = PILLAR_ORDER.filter((id) => this.pillars[id].status === "drifting");
      if (driftingList.length > 0) {
        this.alertChimeTimer -= safeDt;
        if (this.alertChimeTimer <= 0) {
          this.alertChimeTimer = 3.2;
          const firstDrifting = driftingList[0];
          if (!this.activeCalibration || this.activeCalibration.pillarId !== firstDrifting) {
            this.audio.playAlert(PILLARS[firstDrifting].index);
          }
        }
      } else {
        this.alertChimeTimer = 1.8;
      }
      const activeIncomplete = PILLAR_ORDER.filter((id) => this.pillars[id].status === "sync");
      const maxSimultaneousDrifts = this.synthesis > 55 ? 2 : 1;
      if (activeIncomplete.length > 0 && driftingList.length < maxSimultaneousDrifts) {
        this.driftCooldown -= safeDt;
        if (this.driftCooldown <= 0) {
          activeIncomplete.sort(
            (a, b) => this.pillars[a].calibrationsCompleted - this.pillars[b].calibrationsCompleted
          );
          const pool = activeIncomplete.slice(0, Math.min(2, activeIncomplete.length));
          const chosen = pool[Math.floor(Math.random() * pool.length)];
          this.triggerDrift(chosen);
          this.driftCooldown = Math.max(5.5, 9.5 - this.synthesis / 100 * 3.2);
        }
      }
    }
    finishMission(won) {
      this.screen = "gameover";
      this.won = won;
      this.activeCalibration = null;
      this.conceptModalPillar = null;
      this.tutorialActive = false;
      this.atlasOpen = false;
      if (won) {
        this.score += Math.round(this.timeRemaining * 15);
        this.audio.playVictory();
        this.savedStats.missionsCompleted += 1;
        this.savedStats.bestTimeRemaining = Math.max(
          this.savedStats.bestTimeRemaining,
          Math.round(this.timeRemaining)
        );
      } else {
        this.audio.playTimeout();
      }
      this.savedStats.totalCalibrations += this.calibrationsCompleted;
      void saveState("astrum_cosmic_atlas_stats", this.savedStats);
      this.emit("missionEnded", won);
      this.emit("stateChanged");
    }
    getElapsedReal() {
      return this.elapsedReal;
    }
    getSnapshot() {
      const pillarsSnap = {};
      for (const id of PILLAR_ORDER) {
        const p = this.pillars[id];
        pillarsSnap[id] = {
          progress: Math.round(p.progress * 10) / 10,
          status: p.status,
          unlockedTier: p.unlockedTier,
          calibrationsCompleted: p.calibrationsCompleted
        };
      }
      return {
        screen: this.screen,
        score: this.score,
        synthesis: Math.round(this.synthesis * 10) / 10,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        totalMissionTime: this.totalMissionTime,
        paused: this.isTimerPaused,
        pauseReason: this.pauseReason,
        won: this.won,
        calibrationsCompleted: this.calibrationsCompleted,
        driftingCount: this.driftingCount,
        activeCalibration: this.activeCalibration?.pillarId ?? null,
        tutorialActive: this.tutorialActive,
        tutorialStepIndex: this.tutorialStepIndex,
        conceptModalPillar: this.conceptModalPillar,
        atlasOpen: this.atlasOpen,
        muted: this.audio.isMuted(),
        pillars: pillarsSnap,
        player: {
          x: 0,
          y: 0,
          role: "Chief Cosmologist"
        },
        lives: 4 - this.driftingCount
      };
    }
  };

  // src/visuals.ts
  var StarfieldRenderer = class {
    canvas;
    ctx;
    stars = [];
    width = 1;
    height = 1;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable for starfield");
      this.ctx = ctx;
      this.initStars();
      this.resize();
    }
    initStars() {
      this.stars = [];
      for (let i = 0; i < 120; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.6 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 1.6,
          alpha: 0.25 + Math.random() * 0.65
        });
      }
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    render(timeSec) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(timeSec * s.speed + s.phase);
        const a = s.alpha * twinkle;
        const sx = s.x * this.width;
        const sy = s.y * this.height;
        ctx.fillStyle = `rgba(214, 234, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  var ConsoleCanvasRenderer = class {
    canvas;
    ctx;
    pillarId;
    width = 1;
    height = 1;
    constructor(canvas, pillarId) {
      this.canvas = canvas;
      this.pillarId = pillarId;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error(`2D context unavailable for ${pillarId}`);
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      if (this.canvas.width !== Math.floor(this.width * dpr) || this.canvas.height !== Math.floor(this.height * dpr)) {
        this.canvas.width = Math.floor(this.width * dpr);
        this.canvas.height = Math.floor(this.height * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    render(timeSec, state) {
      this.resize();
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const cfg = PILLARS[this.pillarId];
      const isDrifting = state.status === "drifting";
      const isComplete = state.status === "complete";
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = isDrifting ? "rgba(248, 113, 113, 0.22)" : `rgba(${cfg.accentRgb}, 0.16)`;
      ctx.lineWidth = 1;
      const cols = 6;
      for (let i = 1; i < cols; i++) {
        const gx = w / cols * i;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      const cx = w * 0.5;
      const cy = h * 0.46;
      const minDim = Math.min(w, h);
      if (this.pillarId === "exoplanet") {
        const barY = h * 0.72;
        const barH = h * 0.22;
        ctx.fillStyle = "rgba(4, 12, 22, 0.55)";
        ctx.fillRect(10, barY, w - 20, barH);
        const bands = [
          { label: "O\u2082", x: 0.24, depth: 0.65 },
          { label: "H\u2082O", x: 0.52, depth: 0.8 },
          { label: "CH\u2084", x: 0.78, depth: 0.58 }
        ];
        ctx.beginPath();
        ctx.strokeStyle = isDrifting ? "#f87171" : cfg.accentHex;
        ctx.lineWidth = 2;
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const px = 12 + u * (w - 24);
          let val = 0.22;
          for (const b of bands) {
            const dist = Math.abs(u - b.x);
            if (dist < 0.08) {
              val += Math.cos(dist / 0.08 * Math.PI * 0.5) * b.depth * (isDrifting ? 0.4 : 0.7);
            }
          }
          const noise = isDrifting ? Math.sin(u * 40 + timeSec * 16) * 0.25 : Math.sin(u * 20 + timeSec * 3) * 0.04;
          const py = barY + Math.max(0.08, Math.min(0.92, val + noise)) * barH;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.font = 'bold 10px "Space Mono", monospace';
        ctx.fillStyle = isDrifting ? "#fca5a5" : "#a7f3d0";
        ctx.textAlign = "center";
        for (const b of bands) {
          ctx.fillText(b.label, 12 + b.x * (w - 24), barY + 11);
        }
      } else if (this.pillarId === "blackhole") {
        const r = minDim * 0.32;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(timeSec * (isDrifting ? 1.8 : 0.35));
        ctx.strokeStyle = isDrifting ? "rgba(248, 113, 113, 0.7)" : "rgba(251, 191, 36, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < 4; i++) {
          const ang = i * Math.PI / 2 + Math.sin(timeSec * 0.8) * 0.2;
          const dx = Math.cos(ang) * r;
          const dy = Math.sin(ang) * r;
          ctx.fillStyle = isDrifting ? "#f87171" : "#fde68a";
          ctx.beginPath();
          ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (this.pillarId === "sirens") {
        const waveY = h * 0.78;
        const amp = h * 0.13;
        ctx.beginPath();
        ctx.strokeStyle = isDrifting ? "#f87171" : "#22d3ee";
        ctx.lineWidth = 2;
        const steps = 60;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const px = 12 + u * (w - 24);
          const chirpFreq = 8 + u * u * 26;
          const env = Math.sin(u * Math.PI) * (0.4 + 0.6 * u);
          const jitter = isDrifting ? Math.sin(u * 55 + timeSec * 19) * 0.5 : 0;
          const py = waveY + Math.sin(u * chirpFreq - timeSec * 5.5) * amp * env + jitter * amp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (this.pillarId === "quantum") {
        const waveY = h * 0.78;
        const amp = h * 0.12;
        ctx.beginPath();
        ctx.strokeStyle = isDrifting ? "#f87171" : "#c4b5fd";
        ctx.lineWidth = 2;
        const steps = 54;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const px = 12 + u * (w - 24);
          const beat = Math.cos((u - 0.5) * Math.PI * 2 + timeSec * 1.6);
          const carrier = Math.sin(u * 30 - timeSec * (isDrifting ? 14 : 5));
          const py = waveY + beat * carrier * amp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      if (state.lastLockFlash > 0) {
        const a = Math.min(0.45, state.lastLockFlash * 0.6);
        ctx.fillStyle = `rgba(${cfg.accentRgb}, ${a.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
      if (isDrifting) {
        const pulse = 0.08 + 0.1 * Math.sin(timeSec * 8);
        ctx.fillStyle = `rgba(239, 68, 68, ${pulse.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      } else if (isComplete) {
        ctx.strokeStyle = cfg.accentHex;
        ctx.lineWidth = 2.5;
        const m = 8;
        const len = 14;
        ctx.beginPath();
        ctx.moveTo(m, m + len);
        ctx.lineTo(m, m);
        ctx.lineTo(m + len, m);
        ctx.moveTo(w - m - len, m);
        ctx.lineTo(w - m, m);
        ctx.lineTo(w - m, m + len);
        ctx.moveTo(m, h - m - len);
        ctx.lineTo(m, h - m);
        ctx.lineTo(m + len, h - m);
        ctx.moveTo(w - m - len, h - m);
        ctx.lineTo(w - m, h - m);
        ctx.lineTo(w - m, h - m - len);
        ctx.stroke();
      }
    }
  };
  var CalibrationCanvasRenderer = class {
    canvas;
    ctx;
    width = 1;
    height = 1;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable for calibration oscilloscope");
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      if (this.canvas.width !== Math.floor(this.width * dpr) || this.canvas.height !== Math.floor(this.height * dpr)) {
        this.canvas.width = Math.floor(this.width * dpr);
        this.canvas.height = Math.floor(this.height * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    render(timeSec, session) {
      this.resize();
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const cfg = PILLARS[session.pillarId];
      ctx.fillStyle = "#050b18";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      const cols = 8;
      const rows = 4;
      for (let i = 1; i < cols; i++) {
        const gx = w / cols * i;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        const gy = h / rows * j;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();
      const midY = h * 0.5;
      const amp = h * 0.34;
      const scroll = timeSec * 2.4;
      const targetPhaseRad = session.targetPhase / 100 * Math.PI * 2;
      const playerPhaseRad = session.playerPhase / 100 * Math.PI * 2;
      const evalWave = (u, freq, phaseRad) => {
        const theta = u * Math.PI * 2 * freq + phaseRad - scroll;
        return Math.sin(theta) * 0.78 + Math.sin(theta * 2) * 0.22;
      };
      ctx.save();
      ctx.strokeStyle = session.locked ? "#34d399" : "rgba(226, 232, 240, 0.72)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash(session.locked ? [] : [8, 6]);
      ctx.beginPath();
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const y = midY + evalWave(u, session.targetFreq, targetPhaseRad) * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      const isClose = session.matchPercent >= 88;
      const strokeColor = session.locked ? "#34d399" : isClose ? "#fde047" : cfg.accentHex;
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = session.locked ? 18 : isClose ? 12 : 8;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const y = midY + evalWave(u, session.playerFreq, playerPhaseRad) * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      if (session.locked) {
        ctx.save();
        ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
        ctx.fillRect(0, 0, w, h);
        ctx.font = 'bold 20px "Chakra Petch", sans-serif';
        ctx.fillStyle = "#6ee7b7";
        ctx.textAlign = "center";
        ctx.fillText("PHASE LOCKED \u2014 SIGNAL SYNCHRONIZED", w * 0.5, 30);
        ctx.restore();
      }
    }
  };

  // src/main.ts
  function byId(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }
  function formatClock(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  var ObservatoryApp = class {
    audio;
    game;
    starfield;
    consoleRenderers = /* @__PURE__ */ new Map();
    calibRenderer;
    activeAtlasTab = "discoveries";
    toastTimeout = null;
    lastRafTime = 0;
    rafId = 0;
    // Cached DOM refs
    consoleGrid = byId("console-grid");
    timerPill = byId("timer-pill");
    timerValue = byId("timer-value");
    pauseTag = byId("pause-tag");
    synthesisPct = byId("synthesis-pct");
    synthesisFill = byId("synthesis-fill");
    synthesisAria = byId("synthesis-bar-aria");
    btnMute = byId("btn-mute");
    titleOverlay = byId("title-overlay");
    calibOverlay = byId("calibration-overlay");
    conceptOverlay = byId("concept-overlay");
    atlasOverlay = byId("atlas-overlay");
    gameoverOverlay = byId("gameover-overlay");
    tutorialDock = byId("tutorial-dock");
    toastBanner = byId("toast-banner");
    sliderFreq = byId("slider-freq");
    sliderPhase = byId("slider-phase");
    valFreq = byId("val-freq");
    valPhase = byId("val-phase");
    calibMatchFill = byId("calib-match-fill");
    calibMatchPct = byId("calib-match-pct");
    calibPhaseGroup = byId("calib-phase-group");
    constructor() {
      this.audio = new ObservatoryAudio();
      this.game = new ObservatoryGame(this.audio);
      this.starfield = new StarfieldRenderer(byId("starfield-canvas"));
      this.calibRenderer = new CalibrationCanvasRenderer(byId("calibration-canvas"));
      this.buildConsoleCards();
      this.bindEvents();
      this.registerWindowHandle();
      this.syncUI();
      this.lastRafTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    buildConsoleCards() {
      this.consoleGrid.innerHTML = "";
      for (const id of PILLAR_ORDER) {
        const cfg = PILLARS[id];
        const card = document.createElement("article");
        card.className = "console-card";
        card.dataset.pillar = id;
        card.style.setProperty("--panel-accent", cfg.accentHex);
        card.style.setProperty("--panel-accent-border", `rgba(${cfg.accentRgb}, 0.55)`);
        card.style.setProperty("--panel-accent-glow", `rgba(${cfg.accentRgb}, 0.45)`);
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", `${cfg.name} console`);
        card.innerHTML = `
        <div class="console-header">
          <div class="console-title-group">
            <h2 class="console-name">${cfg.name}</h2>
            <div class="console-subtitle">${cfg.subtitle}</div>
          </div>
          <div class="console-header-right">
            <span class="status-badge sync" data-role="status">IN SYNC</span>
            <button class="info-btn" type="button" data-role="info" aria-label="Explain ${cfg.name}" title="Science Brief">?</button>
          </div>
        </div>
        <div class="console-viewport">
          <img class="console-art" src="${cfg.imagePath}" alt="${cfg.name} visualization" draggable="false" />
          <canvas class="console-canvas" data-role="canvas"></canvas>
          <button class="console-alert-cta" type="button" data-role="calibrate">
            \u26A1 Calibrate Signal
          </button>
        </div>
        <div class="console-footer">
          <div class="console-progress-wrap">
            <div class="console-progress-meta">
              <span>${cfg.metricLabel} \u2022 ${cfg.metricUnit}</span>
              <span class="console-progress-pct" data-role="pct">0%</span>
            </div>
            <div class="console-bar-track">
              <div class="console-bar-fill" data-role="fill" style="background:${cfg.accentHex};"></div>
            </div>
          </div>
          <div class="tier-dots" data-role="tiers" title="Atlas Entries Unlocked">
            <span class="tier-pip" data-tier="1"></span>
            <span class="tier-pip" data-tier="2"></span>
            <span class="tier-pip" data-tier="3"></span>
          </div>
        </div>
      `;
        const infoBtn = card.querySelector('[data-role="info"]');
        infoBtn?.addEventListener("click", (e) => {
          e.stopPropagation();
          void this.audio.unlockAndStartBgm();
          this.game.openConcept(id, false);
        });
        const calibBtn = card.querySelector('[data-role="calibrate"]');
        calibBtn?.addEventListener("click", (e) => {
          e.stopPropagation();
          void this.audio.unlockAndStartBgm();
          this.game.handlePanelInteract(id);
        });
        card.addEventListener("click", () => {
          void this.audio.unlockAndStartBgm();
          this.game.handlePanelInteract(id);
        });
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            void this.audio.unlockAndStartBgm();
            this.game.handlePanelInteract(id);
          }
        });
        this.consoleGrid.appendChild(card);
        const canvas = card.querySelector('[data-role="canvas"]');
        if (canvas) {
          this.consoleRenderers.set(id, new ConsoleCanvasRenderer(canvas, id));
        }
      }
    }
    bindEvents() {
      byId("btn-start-mission").addEventListener("click", () => {
        void this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.game.startMission(false);
      });
      byId("btn-start-quick").addEventListener("click", () => {
        void this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.game.startMission(true);
      });
      byId("btn-atlas").addEventListener("click", () => {
        void this.audio.unlockAndStartBgm();
        this.game.openAtlas(!this.game.atlasOpen);
      });
      byId("btn-help").addEventListener("click", () => {
        void this.audio.unlockAndStartBgm();
        this.game.openTutorial();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
        this.btnMute.setAttribute("aria-pressed", String(muted));
      });
      byId("btn-tutorial-next").addEventListener("click", () => {
        void this.audio.unlockAndStartBgm();
        this.game.advanceTutorial();
      });
      byId("btn-tutorial-skip").addEventListener("click", () => {
        void this.audio.unlockAndStartBgm();
        this.game.skipTutorial();
      });
      byId("btn-calib-close").addEventListener("click", () => {
        this.game.closeCalibration();
      });
      const onSliderInput = () => {
        const freq = parseFloat(this.sliderFreq.value);
        const phase = parseFloat(this.sliderPhase.value);
        this.game.updateCalibrationControls(freq, phase);
        this.syncCalibrationNumbers();
      };
      this.sliderFreq.addEventListener("input", onSliderInput);
      this.sliderPhase.addEventListener("input", onSliderInput);
      byId("btn-concept-close").addEventListener("click", () => {
        this.game.closeConcept();
      });
      byId("btn-concept-continue").addEventListener("click", () => {
        this.game.closeConcept();
      });
      byId("btn-atlas-close").addEventListener("click", () => {
        this.game.openAtlas(false);
      });
      byId("tab-discoveries").addEventListener("click", () => {
        this.audio.playUiClick();
        this.activeAtlasTab = "discoveries";
        this.renderAtlasContent();
      });
      byId("tab-glossary").addEventListener("click", () => {
        this.audio.playUiClick();
        this.activeAtlasTab = "glossary";
        this.renderAtlasContent();
      });
      byId("btn-play-again").addEventListener("click", () => {
        void this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.game.startMission(true);
      });
      byId("btn-view-atlas-end").addEventListener("click", () => {
        this.activeAtlasTab = "discoveries";
        this.game.openAtlas(true);
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
          return;
        }
        if (e.key === "Escape") {
          if (this.game.activeCalibration) this.game.closeCalibration();
          else if (this.game.conceptModalPillar) this.game.closeConcept();
          else if (this.game.atlasOpen) this.game.openAtlas(false);
          return;
        }
        if (this.game.activeCalibration && !this.game.activeCalibration.locked) {
          const s = this.game.activeCalibration;
          if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            e.preventDefault();
            this.game.updateCalibrationControls(s.playerFreq - 0.08, s.playerPhase);
            this.syncCalibrationControlsFromSession();
          } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            e.preventDefault();
            this.game.updateCalibrationControls(s.playerFreq + 0.08, s.playerPhase);
            this.syncCalibrationControlsFromSession();
          } else if (!s.singleAxis && (e.key === "ArrowUp" || e.key === "w" || e.key === "W")) {
            e.preventDefault();
            this.game.updateCalibrationControls(s.playerFreq, s.playerPhase + 3);
            this.syncCalibrationControlsFromSession();
          } else if (!s.singleAxis && (e.key === "ArrowDown" || e.key === "s" || e.key === "S")) {
            e.preventDefault();
            this.game.updateCalibrationControls(s.playerFreq, s.playerPhase - 3);
            this.syncCalibrationControlsFromSession();
          }
          return;
        }
        if (this.game.screen === "playing" && !this.game.conceptModalPillar && !this.game.atlasOpen) {
          const idx = parseInt(e.key, 10) - 1;
          if (idx >= 0 && idx < PILLAR_ORDER.length) {
            void this.audio.unlockAndStartBgm();
            this.game.handlePanelInteract(PILLAR_ORDER[idx]);
          }
        }
      });
      window.addEventListener("resize", () => {
        this.starfield.resize();
        this.calibRenderer.resize();
        for (const r of this.consoleRenderers.values()) {
          r.resize();
        }
      });
      this.game.on("stateChanged", () => this.syncUI());
      this.game.on("calibrationLocked", (pillarId, bonus) => {
        const cfg = PILLARS[pillarId];
        this.showToast(`\u2713 ${cfg.name} Synchronized! +${bonus}% Atlas Data`);
      });
      this.game.on("discoveryUnlocked", (pillarId, tier) => {
        const cfg = PILLARS[pillarId];
        const entry = cfg.entries[tier - 1];
        if (entry) {
          this.showToast(`\u2605 New Atlas Entry: ${entry.title}`);
        }
      });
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
      }, 3200);
    }
    syncCalibrationControlsFromSession() {
      const s = this.game.activeCalibration;
      if (!s) return;
      this.sliderFreq.value = s.playerFreq.toFixed(2);
      this.sliderPhase.value = String(Math.round(s.playerPhase));
      this.syncCalibrationNumbers();
    }
    syncCalibrationNumbers() {
      const s = this.game.activeCalibration;
      if (!s) return;
      this.valFreq.textContent = `${s.playerFreq.toFixed(2)} Hz`;
      this.valPhase.textContent = `${Math.round(s.playerPhase / 100 * 360)}\xB0`;
      this.calibMatchFill.style.width = `${s.matchPercent}%`;
      this.calibMatchPct.textContent = `${s.matchPercent}%`;
      this.calibMatchPct.style.color = s.matchPercent >= 91 ? "#34d399" : s.matchPercent >= 70 ? "#fde047" : "#f8fafc";
    }
    syncUI() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
      this.btnMute.setAttribute("aria-pressed", String(muted));
      const anyModalOpen = this.game.screen !== "playing" || Boolean(this.game.activeCalibration) || Boolean(this.game.conceptModalPillar) || this.game.atlasOpen;
      const appShell = document.querySelector(".app-shell");
      appShell?.classList.toggle("hidden-on-title", anyModalOpen);
      this.titleOverlay.classList.toggle("hidden", this.game.screen !== "title");
      this.gameoverOverlay.classList.toggle("hidden", this.game.screen !== "gameover" || this.game.atlasOpen);
      document.querySelectorAll(".tutorial-highlight").forEach((el) => el.classList.remove("tutorial-highlight"));
      const showTutorial = this.game.screen === "playing" && this.game.tutorialActive && !this.game.activeCalibration;
      this.tutorialDock.classList.toggle("hidden", !showTutorial);
      if (showTutorial) {
        const step = TUTORIAL_STEPS[this.game.tutorialStepIndex];
        if (step) {
          byId("tutorial-step-badge").textContent = `TUTORIAL \u2022 STEP ${this.game.tutorialStepIndex + 1} OF ${TUTORIAL_STEPS.length}`;
          byId("tutorial-title").textContent = step.title;
          byId("tutorial-body").textContent = step.body;
          byId("btn-tutorial-next").textContent = step.actionLabel;
          if (step.highlightSelector) {
            document.querySelector(step.highlightSelector)?.classList.add("tutorial-highlight");
          }
        }
      }
      const calib = this.game.activeCalibration;
      this.calibOverlay.classList.toggle("hidden", !calib);
      if (calib) {
        const cfg = PILLARS[calib.pillarId];
        byId("calib-kicker").textContent = `${cfg.name.toUpperCase()} \u2022 CALIBRATION`;
        byId("calib-title").textContent = calib.isTutorial ? "Tutorial: Align the Waveforms" : `Restore ${cfg.shortName} Signal Lock`;
        byId("calib-hint").textContent = calib.isTutorial ? "Drag the Frequency slider (or use Left/Right arrows) until your glowing wave matches the dashed cosmic wave!" : cfg.calibrationHint;
        byId("calib-wave-legend").style.color = cfg.accentHex;
        this.calibPhaseGroup.classList.toggle("hidden", calib.singleAxis);
        this.syncCalibrationControlsFromSession();
        this.calibRenderer.resize();
      }
      const conceptId = this.game.conceptModalPillar;
      this.conceptOverlay.classList.toggle("hidden", !conceptId);
      if (conceptId) {
        const cfg = PILLARS[conceptId];
        byId("concept-kicker").textContent = `${cfg.name.toUpperCase()} \u2022 SCIENCE BRIEF`;
        byId("concept-title").textContent = cfg.conceptTitle;
        byId("concept-summary").textContent = cfg.conceptSummary;
        byId("concept-analogy").textContent = cfg.conceptAnalogy;
        byId("concept-how").textContent = cfg.conceptHowItWorks;
        byId("concept-tool").textContent = cfg.realWorldTool;
      }
      this.atlasOverlay.classList.toggle("hidden", !this.game.atlasOpen);
      if (this.game.atlasOpen) {
        this.renderAtlasContent();
      }
      if (this.game.screen === "gameover") {
        this.renderGameOverSummary();
      }
      this.updateLiveHudAndCards();
    }
    updateLiveHudAndCards() {
      this.timerValue.textContent = formatClock(this.game.timeRemaining);
      this.timerPill.classList.toggle("low-time", this.game.screen === "playing" && this.game.timeRemaining <= 30);
      this.timerPill.classList.toggle("paused", this.game.isTimerPaused);
      if (this.game.pauseReason) {
        this.pauseTag.style.display = "inline-block";
        this.pauseTag.textContent = `PAUSED \u2022 ${this.game.pauseReason.toUpperCase()}`;
      } else {
        this.pauseTag.style.display = "none";
      }
      const synth = Math.round(this.game.synthesis);
      this.synthesisPct.textContent = `${synth}%`;
      this.synthesisFill.style.width = `${synth}%`;
      this.synthesisAria.setAttribute("aria-valuenow", String(synth));
      for (const id of PILLAR_ORDER) {
        const state = this.game.pillars[id];
        const card = this.consoleGrid.querySelector(`[data-pillar="${id}"]`);
        if (!card) continue;
        card.classList.toggle("drifting", state.status === "drifting");
        card.classList.toggle("complete", state.status === "complete");
        const badge = card.querySelector('[data-role="status"]');
        if (badge) {
          badge.className = `status-badge ${state.status}`;
          badge.textContent = state.status === "complete" ? "SYNTHESIZED" : state.status === "drifting" ? "DRIFT ALERT" : "IN SYNC";
        }
        const pct = Math.round(state.progress);
        const pctEl = card.querySelector('[data-role="pct"]');
        if (pctEl) pctEl.textContent = `${pct}%`;
        const fillEl = card.querySelector('[data-role="fill"]');
        if (fillEl) fillEl.style.width = `${pct}%`;
        const pips = card.querySelectorAll(".tier-pip");
        pips.forEach((pip) => {
          const tierNum = parseInt(pip.dataset.tier || "0", 10);
          pip.classList.toggle("unlocked", state.unlockedTier >= tierNum);
        });
      }
    }
    renderAtlasContent() {
      const tabDisc = byId("tab-discoveries");
      const tabGlos = byId("tab-glossary");
      tabDisc.classList.toggle("active", this.activeAtlasTab === "discoveries");
      tabGlos.classList.toggle("active", this.activeAtlasTab === "glossary");
      tabDisc.setAttribute("aria-selected", String(this.activeAtlasTab === "discoveries"));
      tabGlos.setAttribute("aria-selected", String(this.activeAtlasTab === "glossary"));
      const container = byId("atlas-content");
      container.innerHTML = "";
      if (this.activeAtlasTab === "discoveries") {
        for (const id of PILLAR_ORDER) {
          const cfg = PILLARS[id];
          const st = this.game.pillars[id];
          const sec = document.createElement("div");
          sec.className = "atlas-pillar-section";
          sec.style.borderLeft = `3px solid ${cfg.accentHex}`;
          const entriesHtml = cfg.entries.map((e) => {
            const unlocked = st.unlockedTier >= e.tier;
            return `
              <div class="atlas-entry-item ${unlocked ? "unlocked" : "locked"}" style="${unlocked ? `border-left-color:${cfg.accentHex};` : ""}">
                <strong>${unlocked ? "\u2605" : "\u{1F512}"} Tier ${e.tier}: ${unlocked ? e.title : `Locked (Reach ${e.threshold}% on ${cfg.shortName})`}</strong>
                ${unlocked ? `<div>${e.finding}</div><div style="color:#94a3b8; font-size:12px; margin-top:2px;">Evidence: ${e.evidence}</div>` : ""}
              </div>
            `;
          }).join("");
          sec.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="color:${cfg.accentHex}; font-size:15px;">${cfg.name}</strong>
            <span style="font-family:var(--font-mono); font-size:12px; color:#cbd5e1;">${Math.round(st.progress)}% \u2022 ${st.unlockedTier}/3 Entries</span>
          </div>
          ${entriesHtml}
        `;
          container.appendChild(sec);
        }
      } else {
        for (const item of GLOSSARY_TERMS) {
          const accent = item.pillarId === "general" ? "#38bdf8" : PILLARS[item.pillarId].accentHex;
          const row = document.createElement("div");
          row.className = "atlas-entry-item unlocked";
          row.style.borderLeftColor = accent;
          row.innerHTML = `
          <strong style="color:${accent}; font-size:14px;">${item.term}</strong>
          <div style="margin-top:3px;">${item.simpleDef}</div>
          <div style="color:#94a3b8; font-size:12px; margin-top:3px;">Real-world astronomy: ${item.realWorldExample}</div>
        `;
          container.appendChild(row);
        }
      }
    }
    renderGameOverSummary() {
      const won = this.game.won;
      byId("gameover-kicker").textContent = won ? "GRAND CAPSTONE COMPLETE" : "OBSERVATION WINDOW CLOSED";
      byId("gameover-title").textContent = won ? "Atlas of the Observable Universe Compiled!" : "Mission Timer Expired";
      byId("gameover-subtitle").textContent = won ? "Outstanding work, Chief Cosmologist! You synchronized all four multi-messenger pillars and unified our cosmic archive." : `Your observatory reached ${Math.round(this.game.synthesis)}% Atlas Synthesis. Calibrate drifting consoles quickly to lock in bonus data bursts and complete the Atlas!`;
      const unlockedTotal = PILLAR_ORDER.reduce((acc, id) => acc + this.game.pillars[id].unlockedTier, 0);
      byId("gameover-stats").innerHTML = `
      <div class="title-pillar-chip">
        <strong style="color:#38bdf8;">Atlas Synthesis</strong>
        ${Math.round(this.game.synthesis)}% Complete
      </div>
      <div class="title-pillar-chip">
        <strong style="color:#6ee7b7;">Calibrations Locked</strong>
        ${this.game.calibrationsCompleted} Signal Locks
      </div>
      <div class="title-pillar-chip">
        <strong style="color:#fde68a;">Time Remaining</strong>
        ${formatClock(this.game.timeRemaining)}
      </div>
      <div class="title-pillar-chip">
        <strong style="color:#ddd6fe;">Atlas Entries Logged</strong>
        ${unlockedTotal} / 12 Discoveries
      </div>
    `;
      const summaryList = byId("gameover-atlas-summary");
      summaryList.innerHTML = PILLAR_ORDER.map((id) => {
        const cfg = PILLARS[id];
        const st = this.game.pillars[id];
        const latest = st.unlockedTier > 0 ? cfg.entries[st.unlockedTier - 1].title : "No entries logged yet";
        return `
        <div class="atlas-entry-item unlocked" style="border-left-color:${cfg.accentHex};">
          <strong style="color:${cfg.accentHex};">${cfg.name} (${Math.round(st.progress)}%)</strong>
          <div>Latest Discovery: ${latest}</div>
        </div>
      `;
      }).join("");
    }
    registerWindowHandle() {
      const app = this;
      window.game = {
        get state() {
          return app.game.getSnapshot();
        },
        sim(seconds) {
          const stepSize = 1 / 60;
          let rem = Math.max(0, seconds);
          while (rem > 0) {
            const dt = Math.min(stepSize, rem);
            app.game.step(dt);
            rem -= dt;
          }
          app.syncUI();
        },
        pause() {
          app.game.manualPaused = true;
          app.syncUI();
        },
        resume() {
          app.game.manualPaused = false;
          app.syncUI();
        },
        startMission(skipTutorial = false) {
          app.game.startMission(skipTutorial);
        },
        triggerDrift(pillarId) {
          app.game.triggerDrift(pillarId);
        },
        openCalibration(pillarId) {
          app.game.openCalibration(pillarId, false);
        },
        autoLockCalibration() {
          app.game.autoLockCalibration();
        }
      };
    }
    loop = (now) => {
      const dt = Math.min(0.1, (now - this.lastRafTime) / 1e3);
      this.lastRafTime = now;
      this.game.step(dt);
      this.updateLiveHudAndCards();
      const t = this.game.getElapsedReal();
      this.starfield.render(t);
      for (const id of PILLAR_ORDER) {
        this.consoleRenderers.get(id)?.render(t, this.game.pillars[id]);
      }
      if (this.game.activeCalibration) {
        this.calibRenderer.render(t, this.game.activeCalibration);
        this.syncCalibrationNumbers();
      }
      this.rafId = requestAnimationFrame(this.loop);
    };
    destroy() {
      cancelAnimationFrame(this.rafId);
      this.audio.dispose();
    }
  };
  document.addEventListener("DOMContentLoaded", () => {
    void document.fonts?.ready.catch(() => {
    });
    new ObservatoryApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZ2FtZS50cyIsICIuLi9zcmMvdmlzdWFscy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5QXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0VGlja1RpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdhc3RydW1fY29zbWljX2F0bGFzX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgdW5sb2NrQW5kU3RhcnRCZ20oKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSB0cnVlO1xuICAgICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICAgIGNvc21vc19iZ206ICdhc3NldHMvYXVkaW8vY29zbW9zX2JnbS5tcDMnLFxuICAgICAgfSk7XG4gICAgICBpZiAocmVzLmxvYWRlZC5pbmNsdWRlcygnY29zbW9zX2JnbScpICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5tZ3IucGxheUJnbSgnY29zbW9zX2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDEyMDAgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnY29zbW9zX2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDgwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgcmV0dXJuIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubWdyLnNldE11dGVkKG11dGVkKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3ludGhOb2RlcygpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBvdXQ6IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5tZ3IuaXNNdXRlZCgpKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjdHggPSB0aGlzLm1nci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBvdXQgfTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0U3ludGhOb2RlcygpO1xuICAgIGlmICghbm9kZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBub2RlcztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjYwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg5OTAsIG5vdyArIDAuMDQ1KTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiwgbm93ICsgMC4wMDgpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA3KTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDc1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QWxlcnQocGlsbGFySW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRTeW50aE5vZGVzKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IGJhc2VGcmVxcyA9IFs0NDAsIDM5MiwgNDkzLjg4LCA1MjMuMjVdO1xuICAgIGNvbnN0IGJhc2UgPSBiYXNlRnJlcXNbcGlsbGFySW5kZXggJSBiYXNlRnJlcXMubGVuZ3RoXTtcblxuICAgIC8vIFJoeXRobWljIGR1YWwtcHVsc2Ugd2FybmluZyBjaGltZVxuICAgIFswLCAwLjE2XS5mb3JFYWNoKChvZmZzZXQsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIGNvbnN0IGZyZXEgPSBpID09PSAwID8gYmFzZSA6IGJhc2UgKiAwLjc4O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cgKyBvZmZzZXQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIG9mZnNldCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yMiwgbm93ICsgb2Zmc2V0ICsgMC4wMTUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIG9mZnNldCArIDAuMTQpO1xuXG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyArIG9mZnNldCk7XG4gICAgICBvc2Muc3RvcChub3cgKyBvZmZzZXQgKyAwLjE1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VGljayhtYXRjaE5vcm06IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRTeW50aE5vZGVzKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBpZiAobm93IC0gdGhpcy5sYXN0VGlja1RpbWUgPCAwLjA0NSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFRpY2tUaW1lID0gbm93O1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBjb25zdCBmcmVxID0gMzIwICsgTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgbWF0Y2hOb3JtKSkgKiA1NjA7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjA5LCBub3cgKyAwLjAwNik7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDM1KTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDQpO1xuICB9XG5cbiAgcHVibGljIHBsYXlMb2NrSW4oKTogdm9pZCB7XG4gICAgY29uc3Qgbm9kZXMgPSB0aGlzLmdldFN5bnRoTm9kZXMoKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gbm9kZXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gSGFybW9uaWMgY29zbWljIGxvY2staW4gYXJwZWdnaW8gKEM1IC0gRTUgLSBHNSAtIEI1IC0gRDYpXG4gICAgY29uc3QgZnJlcXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgOTg3Ljc3LCAxMTc0LjY2XTtcbiAgICBmcmVxcy5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA0NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gaWR4IDwgMyA/ICdzaW5lJyA6ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIHQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTgsIHQgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC40NSk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC40OCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURpc2NvdmVyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0U3ludGhOb2RlcygpO1xuICAgIGlmICghbm9kZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBub2RlcztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBmcmVxcyA9IFs1ODcuMzMsIDg4MCwgMTE3NC42Nl07XG4gICAgZnJlcXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNztcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcblxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE0LCB0ICsgMC4wMik7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMzUpO1xuXG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMzgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlWaWN0b3J5KCk6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRTeW50aE5vZGVzKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IGNob3JkID0gWzI2MS42MywgMzI5LjYzLCAzOTIuMCwgNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICBjaG9yZC5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA2NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gaWR4IDwgMiA/ICd0cmlhbmdsZScgOiAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIHQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTYsIHQgKyAwLjA1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMS4zNSk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMS40KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VGltZW91dCgpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0U3ludGhOb2RlcygpO1xuICAgIGlmICghbm9kZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBub2RlcztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBub3RlcyA9IFszOTIuMCwgMzQ5LjIzLCAzMTEuMTMsIDI2MS42M107XG4gICAgbm90ZXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4xNDtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdCk7XG5cbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xOCwgdCArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjMyKTtcblxuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjM1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgR2xvc3NhcnlUZXJtLCBQaWxsYXJDb25maWcsIFBpbGxhcklkLCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBJTExBUl9PUkRFUjogUGlsbGFySWRbXSA9IFsnZXhvcGxhbmV0JywgJ2JsYWNraG9sZScsICdzaXJlbnMnLCAncXVhbnR1bSddO1xuXG5leHBvcnQgY29uc3QgUElMTEFSUzogUmVjb3JkPFBpbGxhcklkLCBQaWxsYXJDb25maWc+ID0ge1xuICBleG9wbGFuZXQ6IHtcbiAgICBpZDogJ2V4b3BsYW5ldCcsXG4gICAgaW5kZXg6IDAsXG4gICAgbmFtZTogJ0V4b3BsYW5ldCBCaW9zaWduYXR1cmVzJyxcbiAgICBzaG9ydE5hbWU6ICdFeG9wbGFuZXQnLFxuICAgIHN1YnRpdGxlOiAnRWFydGgtMi4wIEF0bW9zcGhlcmUgU3BlY3Ryb3Njb3B5JyxcbiAgICBhY2NlbnRIZXg6ICcjMTBiOTgxJyxcbiAgICBhY2NlbnRSZ2I6ICcxNiwgMTg1LCAxMjknLFxuICAgIGltYWdlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3BhbmVsX2V4b3BsYW5ldC5wbmcnLFxuICAgIG1ldHJpY0xhYmVsOiAnU1BFQ1RSQUwgQkFORFMnLFxuICAgIG1ldHJpY1VuaXQ6ICdPXHUyMDgyIC8gSFx1MjA4Mk8gLyBDSFx1MjA4NCcsXG4gICAgcmVhbFdvcmxkVG9vbDogJ0phbWVzIFdlYmIgU3BhY2UgVGVsZXNjb3BlIChKV1NUKSBUcmFuc21pc3Npb24gU3BlY3Ryb2dyYXBoJyxcbiAgICBjb25jZXB0VGl0bGU6ICdXaGF0IEFyZSBFeG9wbGFuZXQgQmlvc2lnbmF0dXJlcz8nLFxuICAgIGNvbmNlcHRTdW1tYXJ5OlxuICAgICAgJ0EgYmlvc2lnbmF0dXJlIGlzIGEgY2hlbWljYWwgY2x1ZSBpbiBhIGRpc3RhbnQgcGxhbmV0XHUyMDE5cyBhaXJcdTIwMTRsaWtlIG94eWdlbiwgd2F0ZXIgdmFwb3IsIGFuZCBtZXRoYW5lIGFwcGVhcmluZyB0b2dldGhlclx1MjAxNHRoYXQgaGludHMgbGl2aW5nIHRoaW5ncyBtaWdodCBiZSBwcmVzZW50LicsXG4gICAgY29uY2VwdEFuYWxvZ3k6XG4gICAgICAnVGhpbmsgb2Ygc3RhcmxpZ2h0IHBhc3NpbmcgdGhyb3VnaCBhIHBsYW5ldFx1MjAxOXMgYXRtb3NwaGVyZSBsaWtlIHN1bmxpZ2h0IHNoaW5pbmcgdGhyb3VnaCBzdGFpbmVkIGdsYXNzOiBlYWNoIGdhcyBsZWF2ZXMgaXRzIG93biB1bmlxdWUgZGFyayBiYXJjb2RlIGluIHRoZSByYWluYm93IG9mIGxpZ2h0LicsXG4gICAgY29uY2VwdEhvd0l0V29ya3M6XG4gICAgICAnV2hlbiBhbiBleG9wbGFuZXQgY3Jvc3NlcyBpbiBmcm9udCBvZiBpdHMgc3Rhciwgb3VyIHNwZWN0cm9ncmFwaCBzcGxpdHMgdGhlIHN0YXJsaWdodCBpbnRvIHdhdmVsZW5ndGhzIGFuZCBjaGVja3MgZm9yIGRpcHMgbWF0Y2hpbmcgT3h5Z2VuIChPXHUyMDgyKSwgV2F0ZXIgKEhcdTIwODJPKSwgYW5kIE1ldGhhbmUgKENIXHUyMDg0KS4nLFxuICAgIGNhbGlicmF0aW9uSGludDpcbiAgICAgICdBbGlnbiB0aGUgc3BlY3Ryb2dyYXBoIHdhdmUgc3BhY2luZyBhbmQgcGhhc2UgdG8gc2hhcnBlbiB0aGUgYXRtb3NwaGVyaWMgYmFyY29kZSEnLFxuICAgIGVudHJpZXM6IFtcbiAgICAgIHtcbiAgICAgICAgdGllcjogMSxcbiAgICAgICAgdGhyZXNob2xkOiAyNSxcbiAgICAgICAgdGl0bGU6ICdXYXRlciBWYXBvciBBYnNvcnB0aW9uIERldGVjdGVkJyxcbiAgICAgICAgZmluZGluZzogJ0NvbmZpcm1lZCBsaXF1aWQtY29tcGF0aWJsZSBIXHUyMDgyTyB2YXBvciBiYW5kcyBhdCAxLjQgYW5kIDEuOSBtaWNyb25zLicsXG4gICAgICAgIGV2aWRlbmNlOiAnVHJhbnNpdCBkZXB0aCBzaG93cyBhIHRlbXBlcmF0ZSBjbG91ZCBkZWNrIGFyb3VuZCAyODggSyAoMTUgXHUwMEIwQykuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRpZXI6IDIsXG4gICAgICAgIHRocmVzaG9sZDogNjAsXG4gICAgICAgIHRpdGxlOiAnT3h5Z2VuICsgTWV0aGFuZSBEaXNlcXVpbGlicml1bScsXG4gICAgICAgIGZpbmRpbmc6ICdCb3RoIE9cdTIwODIgYW5kIENIXHUyMDg0IGNvZXhpc3QgaW4gdGhlIHVwcGVyIGF0bW9zcGhlcmVcdTIwMTRub3JtYWxseSB0aGV5IGRlc3Ryb3kgZWFjaCBvdGhlci4nLFxuICAgICAgICBldmlkZW5jZTogJ0NvbnRpbnVvdXMgYmlvbG9naWNhbCByZXBsZW5pc2htZW50IGlzIHRoZSBsZWFkaW5nIHNjaWVudGlmaWMgaHlwb3RoZXNpcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGllcjogMyxcbiAgICAgICAgdGhyZXNob2xkOiAxMDAsXG4gICAgICAgIHRpdGxlOiAnRWFydGgtMi4wIEJpb3NpZ25hdHVyZSBDb25maXJtZWQnLFxuICAgICAgICBmaW5kaW5nOiAnRnVsbCBtdWx0aS1iYW5kIGF0bW9zcGhlcmljIHByb2ZpbGUgY29tcGlsZWQgZm9yIEtlcGxlci1Bc3RydW0tNGQuJyxcbiAgICAgICAgZXZpZGVuY2U6ICdPem9uZSBzaGllbGQsIGxpcXVpZCB3YXRlciBjeWNsZSwgYW5kIGFjdGl2ZSBiaW9zcGhlcmUgbWFya2VycyBsb2dnZWQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAgYmxhY2tob2xlOiB7XG4gICAgaWQ6ICdibGFja2hvbGUnLFxuICAgIGluZGV4OiAxLFxuICAgIG5hbWU6ICdWTEJJIEJsYWNrIEhvbGUgSW1hZ2luZycsXG4gICAgc2hvcnROYW1lOiAnQmxhY2sgSG9sZScsXG4gICAgc3VidGl0bGU6ICdTdXBlcm1hc3NpdmUgSW50ZXJmZXJvbWV0cnkgQXJyYXknLFxuICAgIGFjY2VudEhleDogJyNmNTllMGInLFxuICAgIGFjY2VudFJnYjogJzI0NSwgMTU4LCAxMScsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcGFuZWxfYmxhY2tob2xlLnBuZycsXG4gICAgbWV0cmljTGFiZWw6ICdBUlJBWSBCQVNFTElORScsXG4gICAgbWV0cmljVW5pdDogJzEuMyBtbSBWTEJJJyxcbiAgICByZWFsV29ybGRUb29sOiAnRXZlbnQgSG9yaXpvbiBUZWxlc2NvcGUgKEVIVCkgR2xvYmFsIFJhZGlvIEFycmF5JyxcbiAgICBjb25jZXB0VGl0bGU6ICdXaGF0IElzIFZMQkkgQmxhY2sgSG9sZSBJbWFnaW5nPycsXG4gICAgY29uY2VwdFN1bW1hcnk6XG4gICAgICAnVkxCSSAoVmVyeSBMb25nIEJhc2VsaW5lIEludGVyZmVyb21ldHJ5KSBsaW5rcyByYWRpbyB0ZWxlc2NvcGVzIGFsbCBhY3Jvc3MgRWFydGhcdTIwMTRhbmQgaW4gb3JiaXRcdTIwMTRzbyB0aGV5IGFjdCB0b2dldGhlciBsaWtlIG9uZSBnaWFudCBwbGFuZXQtc2l6ZWQgY2FtZXJhLicsXG4gICAgY29uY2VwdEFuYWxvZ3k6XG4gICAgICAnSW1hZ2luZSB0cnlpbmcgdG8gc3BvdCBhbiBvcmFuZ2Ugb24gdGhlIE1vb24gZnJvbSB5b3VyIGJhY2t5YXJkLiBBIHNpbmdsZSB0ZWxlc2NvcGUgaXMgdG9vIHNtYWxsLCBzbyBhc3Ryb25vbWVycyBjb21iaW5lIGRpc2hlcyB3b3JsZHdpZGUgdXNpbmcgYXRvbWljIGNsb2NrcyB0byB6b29tIGluLicsXG4gICAgY29uY2VwdEhvd0l0V29ya3M6XG4gICAgICAnU3VwZXJoZWF0ZWQgZ2FzIHdoaXBzIGFyb3VuZCBhIHNwaW5uaW5nIGJsYWNrIGhvbGUgYXQgbmVhciBsaWdodCBzcGVlZC4gQnkgbWF0Y2hpbmcgdGhlIGV4YWN0IHJhZGlvIHdhdmUgdGltaW5nIGJldHdlZW4gZGlzaGVzLCB3ZSByZWNvbnN0cnVjdCB0aGUgZ2xvd2luZyBwaG90b24gcmluZy4nLFxuICAgIGNhbGlicmF0aW9uSGludDpcbiAgICAgICdTeW5jaHJvbml6ZSB0aGUgcmFkaW8gZGlzaCBwaGFzZSBhbmQgZnJlcXVlbmN5IHNvIGFsbCBhcnJheSBiYXNlbGluZXMgZm9jdXMgaW50byBvbmUgY3Jpc3AgaW1hZ2UhJyxcbiAgICBlbnRyaWVzOiBbXG4gICAgICB7XG4gICAgICAgIHRpZXI6IDEsXG4gICAgICAgIHRocmVzaG9sZDogMjUsXG4gICAgICAgIHRpdGxlOiAnQXRvbWljIENsb2NrIEZyaW5nZSBMb2NrJyxcbiAgICAgICAgZmluZGluZzogJ0VpZ2h0IGdsb2JhbCByYWRpbyBvYnNlcnZhdG9yaWVzIGxvY2tlZCB0byBwaWNvc2Vjb25kIHRpbWluZyBhY2N1cmFjeS4nLFxuICAgICAgICBldmlkZW5jZTogJ0ZpcnN0IGludGVyZmVyb21ldHJpYyBmcmluZ2VzIGRldGVjdGVkIGZyb20gdGhlIGdhbGFjdGljIGNvcmUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRpZXI6IDIsXG4gICAgICAgIHRocmVzaG9sZDogNjAsXG4gICAgICAgIHRpdGxlOiAnUmVsYXRpdmlzdGljIFBob3RvbiBSaW5nIE1hcHBlZCcsXG4gICAgICAgIGZpbmRpbmc6ICdCcmlnaHQgYXN5bW1ldHJpYyBjcmVzY2VudCByZXZlYWxzIHBsYXNtYSBvcmJpdGluZyBjbG9zZSB0byBsaWdodCBzcGVlZC4nLFxuICAgICAgICBldmlkZW5jZTogJ0RvcHBsZXIgYmVhbWluZyBjb25maXJtcyBjbG9ja3dpc2Ugc3BpbiBhdCA4MiUgb2YgbWF4aW11bSBLZXJyIHNwaW4uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRpZXI6IDMsXG4gICAgICAgIHRocmVzaG9sZDogMTAwLFxuICAgICAgICB0aXRsZTogJ0V2ZW50IEhvcml6b24gU2hhZG93IFN5bnRoZXNpemVkJyxcbiAgICAgICAgZmluZGluZzogJ0RpcmVjdCBzaGFkb3cgZGlhbWV0ZXIgbWF0Y2hlcyBHZW5lcmFsIFJlbGF0aXZpdHkgdG8gd2l0aGluIDEuOCUuJyxcbiAgICAgICAgZXZpZGVuY2U6ICc2LjUtYmlsbGlvbi1zb2xhci1tYXNzIHN1cGVybWFzc2l2ZSBibGFjayBob2xlIGNoYXJ0ZWQgaW4gdGhlIEF0bGFzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHNpcmVuczoge1xuICAgIGlkOiAnc2lyZW5zJyxcbiAgICBpbmRleDogMixcbiAgICBuYW1lOiAnU3RhbmRhcmQgU2lyZW5zJyxcbiAgICBzaG9ydE5hbWU6ICdTdGQuIFNpcmVucycsXG4gICAgc3VidGl0bGU6ICdOZXV0cm9uLVN0YXIgTWVyZ2VyIEV4cGFuc2lvbiBTeW5jJyxcbiAgICBhY2NlbnRIZXg6ICcjMDZiNmQ0JyxcbiAgICBhY2NlbnRSZ2I6ICc2LCAxODIsIDIxMicsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcGFuZWxfc2lyZW5zLnBuZycsXG4gICAgbWV0cmljTGFiZWw6ICdIVUJCTEUgRFJJRlQnLFxuICAgIG1ldHJpY1VuaXQ6ICdrbS9zL01wYycsXG4gICAgcmVhbFdvcmxkVG9vbDogJ0xJR08gLyBWaXJnbyAvIEtBR1JBIEdyYXZpdGF0aW9uYWwtV2F2ZSBPYnNlcnZhdG9yaWVzJyxcbiAgICBjb25jZXB0VGl0bGU6ICdXaGF0IEFyZSBDb3NtaWMgU3RhbmRhcmQgU2lyZW5zPycsXG4gICAgY29uY2VwdFN1bW1hcnk6XG4gICAgICAnV2hlbiB0d28gdWx0cmEtZGVuc2UgbmV1dHJvbiBzdGFycyBzcGlyYWwgdG9nZXRoZXIgYW5kIGNvbGxpZGUsIHRoZXkgc2VuZCBvdXQgcmlwcGxlcyBpbiBzcGFjZXRpbWUgY2FsbGVkIGdyYXZpdGF0aW9uYWwgd2F2ZXNcdTIwMTRsaWtlIGEgY29zbWljIHNpcmVuIHdob3NlIHZvbHVtZSB0ZWxscyB1cyBob3cgZmFyIGF3YXkgaXQgaXMuJyxcbiAgICBjb25jZXB0QW5hbG9neTpcbiAgICAgICdKdXN0IGxpa2UgeW91IGNhbiB0ZWxsIGhvdyBmYXIgYXdheSBhbiBhbWJ1bGFuY2UgaXMgYnkgaG93IGxvdWQgaXRzIHNpcmVuIHNvdW5kcywgYXN0cm9ub21lcnMgbWVhc3VyZSB0aGUgbG91ZG5lc3Mgb2YgZ3Jhdml0YXRpb25hbCB3YXZlcyB0byBmaW5kIGV4YWN0IGNvc21pYyBkaXN0YW5jZXMuJyxcbiAgICBjb25jZXB0SG93SXRXb3JrczpcbiAgICAgICdXZSBwYWlyIHRoZSBncmF2aXRhdGlvbmFsLXdhdmUgZGlzdGFuY2Ugd2l0aCB0aGUgZ2FsYXh5XHUyMDE5cyBsaWdodCByZWRzaGlmdCAoaG93IHN0cmV0Y2hlZCBpdHMgbGlnaHQgaXMpIHRvIG1lYXN1cmUgaG93IGZhc3Qgb3VyIGVudGlyZSB1bml2ZXJzZSBpcyBleHBhbmRpbmchJyxcbiAgICBjYWxpYnJhdGlvbkhpbnQ6XG4gICAgICAnTWF0Y2ggdGhlIGdyYXZpdGF0aW9uYWwtd2F2ZSBjaGlycCBmcmVxdWVuY3kgYW5kIHBoYXNlIHRvIGxvY2sgb250byB0aGUgbmV1dHJvbi1zdGFyIG1lcmdlciEnLFxuICAgIGVudHJpZXM6IFtcbiAgICAgIHtcbiAgICAgICAgdGllcjogMSxcbiAgICAgICAgdGhyZXNob2xkOiAyNSxcbiAgICAgICAgdGl0bGU6ICdJbnNwaXJhbCBDaGlycCBXYXZlZm9ybSBDYXB0dXJlZCcsXG4gICAgICAgIGZpbmRpbmc6ICdSaXNpbmcgc3BhY2V0aW1lIHJpcHBsZSBmcmVxdWVuY3kgdHJhY2tlZCBhY3Jvc3MgMSw0MDAgZmluYWwgb3JiaXRzLicsXG4gICAgICAgIGV2aWRlbmNlOiAnQ29tYmluZWQgYmluYXJ5IG1hc3MgY2FsY3VsYXRlZCBhdCAyLjc0IHNvbGFyIG1hc3Nlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGllcjogMixcbiAgICAgICAgdGhyZXNob2xkOiA2MCxcbiAgICAgICAgdGl0bGU6ICdLaWxvbm92YSBPcHRpY2FsIENvdW50ZXJwYXJ0IExpbmtlZCcsXG4gICAgICAgIGZpbmRpbmc6ICdUZWxlc2NvcGVzIHBpbnBvaW50ZWQgdGhlIGdsb3dpbmcgZ29sZC1mb3JnaW5nIGV4cGxvc2lvbiBpbiBOR0MtNDk5My4nLFxuICAgICAgICBldmlkZW5jZTogJ0hvc3QgZ2FsYXh5IHJlZHNoaWZ0IG1lYXN1cmVkIGNsZWFubHkgYWxvbmdzaWRlIGdyYXZpdGF0aW9uYWwgZGlzdGFuY2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRpZXI6IDMsXG4gICAgICAgIHRocmVzaG9sZDogMTAwLFxuICAgICAgICB0aXRsZTogJ0Nvc21pYyBFeHBhbnNpb24gUmF0ZSBDYWxpYnJhdGVkJyxcbiAgICAgICAgZmluZGluZzogJ011bHRpLW1lc3NlbmdlciBIdWJibGUgQ29uc3RhbnQgbmFycm93ZWQgd2l0aCBpbmRlcGVuZGVudCBzaXJlbiBkYXRhLicsXG4gICAgICAgIGV2aWRlbmNlOiAnRXhwYW5zaW9uIHRpbWVsaW5lIG9mIHRoZSBPYnNlcnZhYmxlIFVuaXZlcnNlIHZlcmlmaWVkIGluIHRoZSBBdGxhcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICBxdWFudHVtOiB7XG4gICAgaWQ6ICdxdWFudHVtJyxcbiAgICBpbmRleDogMyxcbiAgICBuYW1lOiAnUXVhbnR1bS1HcmF2aXR5IEZyb250aWVycycsXG4gICAgc2hvcnROYW1lOiAnUXVhbnR1bScsXG4gICAgc3VidGl0bGU6ICdQbGFuY2stU2NhbGUgU3BhY2V0aW1lIEludGVyZmVyZW5jZScsXG4gICAgYWNjZW50SGV4OiAnIzhiNWNmNicsXG4gICAgYWNjZW50UmdiOiAnMTM5LCA5MiwgMjQ2JyxcbiAgICBpbWFnZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9wYW5lbF9xdWFudHVtLnBuZycsXG4gICAgbWV0cmljTGFiZWw6ICdQTEFOQ0sgQ09IRVJFTkNFJyxcbiAgICBtZXRyaWNVbml0OiAnMTBcdTIwN0JcdTAwQjNcdTIwNzUgbScsXG4gICAgcmVhbFdvcmxkVG9vbDogJ0dhbW1hLVJheSBTcGFjZSBUZWxlc2NvcGVzICYgUXVhbnR1bSBMYXNlciBJbnRlcmZlcm9tZXRlcnMnLFxuICAgIGNvbmNlcHRUaXRsZTogJ1doYXQgSXMgUXVhbnR1bSBHcmF2aXR5PycsXG4gICAgY29uY2VwdFN1bW1hcnk6XG4gICAgICAnVG9kYXksIHBoeXNpY3MgaGFzIHR3byBncmVhdCBydWxlYm9va3M6IEdlbmVyYWwgUmVsYXRpdml0eSAoZm9yIGdpYW50IHN0YXJzIGFuZCBncmF2aXR5KSBhbmQgUXVhbnR1bSBNZWNoYW5pY3MgKGZvciB0aW55IGF0b21zKS4gUXVhbnR1bSBHcmF2aXR5IHNlZWtzIG9uZSB1bmlmaWVkIFRoZW9yeSBvZiBFdmVyeXRoaW5nLicsXG4gICAgY29uY2VwdEFuYWxvZ3k6XG4gICAgICAnRnJvbSBhbiBhaXJwbGFuZSwgdGhlIG9jZWFuIGxvb2tzIGNvbXBsZXRlbHkgc21vb3RoLiBab29tIGluIGNsb3NlLCBhbmQgaXRcdTIwMTlzIGNob3BweSBmb2FtLiBTY2llbnRpc3RzIHRlc3Qgd2hldGhlciBlbXB0eSBzcGFjZSBpdHNlbGYgbG9va3MgZm9hbXkgYXQgdGhlIHRpbmllc3QgUGxhbmNrIHNjYWxlIScsXG4gICAgY29uY2VwdEhvd0l0V29ya3M6XG4gICAgICAnQnkgdGltaW5nIHVsdHJhLWhpZ2gtZW5lcmd5IGdhbW1hIHJheXMgZnJvbSBiaWxsaW9ucyBvZiBsaWdodC15ZWFycyBhd2F5IGFuZCB3YXRjaGluZyBsYXNlciBpbnRlcmZlcmVuY2UgcGF0dGVybnMsIHdlIGxvb2sgZm9yIHRpbnkgZGVsYXlzIGNhdXNlZCBieSBxdWFudHVtIHNwYWNldGltZSBmb2FtLicsXG4gICAgY2FsaWJyYXRpb25IaW50OlxuICAgICAgJ1N0YWJpbGl6ZSB0aGUgcXVhbnR1bSB3YXZlIGludGVyZmVyZW5jZSBwYXR0ZXJuIHRvIGlzb2xhdGUgUGxhbmNrLXNjYWxlIHNpZ25hbHMhJyxcbiAgICBlbnRyaWVzOiBbXG4gICAgICB7XG4gICAgICAgIHRpZXI6IDEsXG4gICAgICAgIHRocmVzaG9sZDogMjUsXG4gICAgICAgIHRpdGxlOiAnR2FtbWEtUmF5IEJ1cnN0IEFycml2YWwgVGltZWQnLFxuICAgICAgICBmaW5kaW5nOiAnUGhvdG9ucyBmcm9tIDggYmlsbGlvbiBsaWdodC15ZWFycyBhd2F5IGNvbXBhcmVkIGFjcm9zcyBlbmVyZ3kgYmFuZHMuJyxcbiAgICAgICAgZXZpZGVuY2U6ICdTcGVlZCBvZiBsaWdodCBob2xkcyBzdGVhZHkgZG93biB0byB0cmlsbGlvbnRocyBvZiBhIHNlY29uZC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGllcjogMixcbiAgICAgICAgdGhyZXNob2xkOiA2MCxcbiAgICAgICAgdGl0bGU6ICdTcGFjZXRpbWUgRm9hbSBCb3VuZHMgVGlnaHRlbmVkJyxcbiAgICAgICAgZmluZGluZzogJ0xhc2VyIGNhdml0eSBpbnRlcmZlcmVuY2UgZmlsdGVycyBvdXQgdGhlcm1hbCBhbmQgc2Vpc21pYyBub2lzZS4nLFxuICAgICAgICBldmlkZW5jZTogJ05ldyBwcmVjaXNpb24gbGltaXRzIHBsYWNlZCBvbiBtaWNyb3Njb3BpYyBzcGFjZXRpbWUgZ3JhbnVsYXJpdHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRpZXI6IDMsXG4gICAgICAgIHRocmVzaG9sZDogMTAwLFxuICAgICAgICB0aXRsZTogJ1VuaWZpZWQgSG9yaXpvbiBNb2RlbCBDb21waWxlZCcsXG4gICAgICAgIGZpbmRpbmc6ICdRdWFudHVtIGluZm9ybWF0aW9uICYgYmxhY2staG9sZSBlbnRyb3B5IGRhdGFzZXRzIGJyaWRnZWQgaW50byBvbmUgZnJhbWV3b3JrLicsXG4gICAgICAgIGV2aWRlbmNlOiAnR3JhbmQgQ2Fwc3RvbmUgbWlsZXN0b25lIGNvbXBsZXRlOiBGcm9udGllciBwaHlzaWNzIG1hcHBlZCBpbiB0aGUgQXRsYXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9URVJNUzogR2xvc3NhcnlUZXJtW10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnTXVsdGktTWVzc2VuZ2VyIEFzdHJvbm9teScsXG4gICAgcGlsbGFySWQ6ICdnZW5lcmFsJyxcbiAgICBzaW1wbGVEZWY6XG4gICAgICAnU3R1ZHlpbmcgdGhlIHVuaXZlcnNlIHVzaW5nIG11bHRpcGxlIGNvc21pYyBcInNlbnNlc1wiIGF0IG9uY2VcdTIwMTR2aXNpYmxlIGxpZ2h0LCByYWRpbyB3YXZlcywgZ2FtbWEgcmF5cywgYW5kIGdyYXZpdGF0aW9uYWwgd2F2ZXMuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnQ29tYmluaW5nIExJR08gcmlwcGxlcyB3aXRoIHNwYWNlIHRlbGVzY29wZXMgdG8gd2F0Y2ggdHdvIG5ldXRyb24gc3RhcnMgY29sbGlkZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1NwZWN0cm9zY29weScsXG4gICAgcGlsbGFySWQ6ICdleG9wbGFuZXQnLFxuICAgIHNpbXBsZURlZjpcbiAgICAgICdTcGxpdHRpbmcgbGlnaHQgaW50byBhIGRldGFpbGVkIHJhaW5ib3cgc28gc2NpZW50aXN0cyBjYW4gcmVhZCB0aGUgY2hlbWljYWwgXCJiYXJjb2Rlc1wiIG9mIGRpc3RhbnQgcGxhbmV0cyBhbmQgc3RhcnMuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnSldTVCBhbmFseXppbmcgc3RhcmxpZ2h0IHBhc3NpbmcgdGhyb3VnaCBhbiBleG9wbGFuZXRcdTIwMTlzIGF0bW9zcGhlcmUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdCaW9zaWduYXR1cmUnLFxuICAgIHBpbGxhcklkOiAnZXhvcGxhbmV0JyxcbiAgICBzaW1wbGVEZWY6XG4gICAgICAnQSBzY2llbnRpZmljIGNsdWVcdTIwMTRzdWNoIGFzIG94eWdlbiBwYWlyZWQgd2l0aCBtZXRoYW5lXHUyMDE0dGhhdCBzdHJvbmdseSBwb2ludHMgdG8gbGl2aW5nIG9yZ2FuaXNtcy4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6ICdFYXJ0aFx1MjAxOXMgb3duIGF0bW9zcGhlcmUgaGFzIGFidW5kYW50IG94eWdlbiBhbmQgbWV0aGFuZSBiZWNhdXNlIG9mIHBsYW50cyBhbmQgbWljcm9iZXMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdJbnRlcmZlcm9tZXRyeSAoVkxCSSknLFxuICAgIHBpbGxhcklkOiAnYmxhY2tob2xlJyxcbiAgICBzaW1wbGVEZWY6XG4gICAgICAnTGlua2luZyB0ZWxlc2NvcGVzIGZhciBhcGFydCBhcm91bmQgdGhlIGdsb2JlIHNvIHRoZXkgY29tYmluZSBzaWduYWxzIGFuZCBhY3QgbGlrZSBvbmUgc3VwZXItc2hhcnAgZ2lhbnQgdGVsZXNjb3BlLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTogJ1RoZSBFdmVudCBIb3Jpem9uIFRlbGVzY29wZSBjYXB0dXJpbmcgdGhlIGZpcnN0IGRpcmVjdCBpbWFnZSBvZiBhIGJsYWNrIGhvbGUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdFdmVudCBIb3Jpem9uJyxcbiAgICBwaWxsYXJJZDogJ2JsYWNraG9sZScsXG4gICAgc2ltcGxlRGVmOlxuICAgICAgJ1RoZSBpbnZpc2libGUgYm91bmRhcnkgYXJvdW5kIGEgYmxhY2sgaG9sZSB3aGVyZSBncmF2aXR5IGlzIHNvIHN0cm9uZyB0aGF0IG5vdCBldmVuIGxpZ2h0IGNhbiBlc2NhcGUuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnVGhlIGRhcmsgY2VudHJhbCBzaGFkb3cgaW5zaWRlIHRoZSBnbG93aW5nIG9yYW5nZSByaW5nIG9mIE04NyouJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdHcmF2aXRhdGlvbmFsIFdhdmVzJyxcbiAgICBwaWxsYXJJZDogJ3NpcmVucycsXG4gICAgc2ltcGxlRGVmOlxuICAgICAgJ0ludmlzaWJsZSByaXBwbGVzIGluIHRoZSBmYWJyaWMgb2Ygc3BhY2UgYW5kIHRpbWUgY3JlYXRlZCB3aGVuIG1hc3NpdmUgb2JqZWN0cyBsaWtlIG5ldXRyb24gc3RhcnMgb3IgYmxhY2sgaG9sZXMgYWNjZWxlcmF0ZS4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6ICdGaXJzdCBkaXJlY3RseSBkZXRlY3RlZCBieSBMSUdPIGluIDIwMTUsIHN0cmV0Y2hpbmcgbGFzZXJzIGJ5IGxlc3MgdGhhbiBhIHByb3Rvblx1MjAxOXMgd2lkdGguJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSZWRzaGlmdCcsXG4gICAgcGlsbGFySWQ6ICdzaXJlbnMnLFxuICAgIHNpbXBsZURlZjpcbiAgICAgICdUaGUgc3RyZXRjaGluZyBvZiBsaWdodCB0b3dhcmQgcmVkZGVyIHdhdmVsZW5ndGhzIGFzIGRpc3RhbnQgZ2FsYXhpZXMgbW92ZSBhd2F5IGZyb20gdXMgaW4gYW4gZXhwYW5kaW5nIHVuaXZlcnNlLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTogJ0FzdHJvbm9tZXJzIHVzZSByZWRzaGlmdCB0byBtZWFzdXJlIGhvdyBmYXN0IGdhbGF4aWVzIGFyZSByZWNlZGluZy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1N0YW5kYXJkIFNpcmVuJyxcbiAgICBwaWxsYXJJZDogJ3NpcmVucycsXG4gICAgc2ltcGxlRGVmOlxuICAgICAgJ0EgY29sbGlkaW5nIHBhaXIgb2YgbmV1dHJvbiBzdGFycyB3aG9zZSBncmF2aXRhdGlvbmFsLXdhdmUgXCJ2b2x1bWVcIiByZXZlYWxzIGl0cyBleGFjdCBkaXN0YW5jZSBhY3Jvc3Mgc3BhY2UuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnRXZlbnQgR1cxNzA4MTcgZ2F2ZSBzY2llbnRpc3RzIGEgYnJhbmQtbmV3IHJ1bGVyIGZvciBjb3NtaWMgZXhwYW5zaW9uLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUGxhbmNrIFNjYWxlJyxcbiAgICBwaWxsYXJJZDogJ3F1YW50dW0nLFxuICAgIHNpbXBsZURlZjpcbiAgICAgICdUaGUgdW5pbWFnaW5hYmx5IHRpbnkgZGlzdGFuY2UgKH4xMFx1MjA3Qlx1MDBCM1x1MjA3NSBtZXRlcnMpIHdoZXJlIGdyYXZpdHkgYW5kIHF1YW50dW0gcGh5c2ljcyBjb2xsaWRlXHUyMDE0ZmFyIHNtYWxsZXIgdGhhbiBhbiBhdG9tLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTogJ0lmIGFuIGF0b20gd2VyZSBlbmxhcmdlZCB0byB0aGUgc2l6ZSBvZiB0aGUgd2hvbGUgdW5pdmVyc2UsIHRoZSBQbGFuY2sgbGVuZ3RoIHdvdWxkIGJlIGxpa2UgYSB0cmVlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU3BhY2V0aW1lIEZvYW0nLFxuICAgIHBpbGxhcklkOiAncXVhbnR1bScsXG4gICAgc2ltcGxlRGVmOlxuICAgICAgJ1RoZSBoeXBvdGhlc2lzIHRoYXQgZW1wdHkgc3BhY2UgaXMgbm90IHBlcmZlY3RseSBzbW9vdGggYXQgdGhlIHNtYWxsZXN0IHNjYWxlcywgYnV0IGJ1YmJsZXMgd2l0aCB0aW55IHF1YW50dW0gZmx1Y3R1YXRpb25zLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTogJ1Rlc3RlZCBieSB3YXRjaGluZyB3aGV0aGVyIGhpZ2gtZW5lcmd5IGdhbW1hIHJheXMgZnJvbSBkaXN0YW50IGdhbGF4aWVzIGFycml2ZSBzbGlnaHRseSBkZWxheWVkLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6ICd3ZWxjb21lJyxcbiAgICB0aXRsZTogJ1dlbGNvbWUsIENoaWVmIENvc21vbG9naXN0IScsXG4gICAgYm9keTogJ1lvdSBjb21tYW5kIHRoZSBBc3RydW0gTXVsdGktTWVzc2VuZ2VyIE9ic2VydmF0b3J5LiBZb3VyIG1pc3Npb246IGtlZXAgYWxsIGZvdXIgZGVlcC1zcGFjZSBjb25zb2xlcyBpbiBzeW5jIHRvIHN5bnRoZXNpemUgdGhlIEF0bGFzIG9mIHRoZSBPYnNlcnZhYmxlIFVuaXZlcnNlICgxMDAlKSBiZWZvcmUgdGhlIE1pc3Npb24gVGltZXIgcnVucyBvdXQuJyxcbiAgICBoaWdobGlnaHRTZWxlY3RvcjogJy5odWQtYmFyJyxcbiAgICBhY3Rpb25MYWJlbDogJ05leHQ6IE1lZXQgdGhlIDQgQ29uc29sZXMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb25zb2xlcycsXG4gICAgdGl0bGU6ICdGb3VyIFN5bmNocm9uaXplZCBDb3NtaWMgQ29uc29sZXMnLFxuICAgIGJvZHk6ICdFYWNoIHNjcmVlbiB0cmFja3MgYSByZWFsIGZyb250aWVyIG9mIGFzdHJvbm9teTogRXhvcGxhbmV0IEJpb3NpZ25hdHVyZXMsIFZMQkkgQmxhY2sgSG9sZSBJbWFnaW5nLCBTdGFuZGFyZCBTaXJlbnMsIGFuZCBRdWFudHVtIEdyYXZpdHkuIFdoaWxlIEluIFN5bmMsIHRoZXkgYXV0b21hdGljYWxseSBnYXRoZXIgZGlzY292ZXJ5IGRhdGEgYW5kIGZpbGwgeW91ciBBdGxhcyEnLFxuICAgIGhpZ2hsaWdodFNlbGVjdG9yOiAnLmNvbnNvbGUtZ3JpZCcsXG4gICAgYWN0aW9uTGFiZWw6ICdOZXh0OiBIYW5kbGUgYSBTaWduYWwgRHJpZnQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkcmlmdCcsXG4gICAgdGl0bGU6ICdBbGVydCEgQSBDb25zb2xlIEhhcyBEcmlmdGVkJyxcbiAgICBib2R5OiAnUGVyaW9kaWNhbGx5LCBjb3NtaWMgaW50ZXJmZXJlbmNlIGtub2NrcyBhIGNvbnNvbGUgb3V0IG9mIHN5bmNcdTIwMTR0dXJuaW5nIGl0cyBib3JkZXIgcHVsc2luZyByZWQgYW5kIHBsYXlpbmcgYSB3YXJuaW5nIGNoaW1lLiBDbGljayB0aGUgZmxhc2hpbmcgRXhvcGxhbmV0IGNvbnNvbGUgKG9yIGl0cyBDYWxpYnJhdGUgYnV0dG9uKSB0byBicmluZyBpdCBiYWNrIG9ubGluZSEnLFxuICAgIGhpZ2hsaWdodFNlbGVjdG9yOiAnW2RhdGEtcGlsbGFyPVwiZXhvcGxhbmV0XCJdJyxcbiAgICBhY3Rpb25MYWJlbDogJ0NhbGlicmF0ZSBFeG9wbGFuZXQgTm93JyxcbiAgICByZXF1aXJlQ2FsaWJyYXRpb246IHRydWUsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgT2JzZXJ2YXRvcnlBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgUElMTEFSUywgUElMTEFSX09SREVSLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgdHlwZSB7XG4gIENhbGlicmF0aW9uU2Vzc2lvbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBpbGxhcklkLFxuICBQaWxsYXJTdGF0ZSxcbiAgU2F2ZWRTdGF0cyxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVFdmVudHMge1xuICBzdGF0ZUNoYW5nZWQ6ICgpID0+IHZvaWQ7XG4gIGRpc2NvdmVyeVVubG9ja2VkOiAocGlsbGFySWQ6IFBpbGxhcklkLCB0aWVyOiBudW1iZXIpID0+IHZvaWQ7XG4gIGNhbGlicmF0aW9uTG9ja2VkOiAocGlsbGFySWQ6IFBpbGxhcklkLCBib251czogbnVtYmVyKSA9PiB2b2lkO1xuICBtaXNzaW9uRW5kZWQ6ICh3b246IGJvb2xlYW4pID0+IHZvaWQ7XG59XG5cbmNvbnN0IERFRkFVTFRfTUlTU0lPTl9USU1FID0gMTgwOyAvLyAzOjAwIG1pc3Npb24gY2xvY2tcbmNvbnN0IEJBU0VfU1lOQ19SQVRFID0gMS42NTsgLy8gJSBwZXIgc2Vjb25kIHBlciBpbi1zeW5jIGNvbnNvbGVcbmNvbnN0IENBTElCUkFUSU9OX0JPTlVTID0gMTg7IC8vICUgYm9vc3Qgb24gdGhhdCBjb25zb2xlIHdoZW4gbG9ja2VkIGJhY2sgaW4gc3luY1xuY29uc3QgTE9DS19NQVRDSF9USFJFU0hPTEQgPSA5MTsgLy8gJSB3YXZlZm9ybSBhbGlnbm1lbnQgbmVlZGVkIHRvIGxvY2tcbmNvbnN0IExPQ0tfSE9MRF9SRVFVSVJFRCA9IDAuMjg7IC8vIHNlY29uZHMgaGVsZCBhdCA+PTkxJSAob3IgaW5zdGFudCBhdCA+PTk2JSlcblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5R2FtZSBleHRlbmRzIEV2ZW50RW1pdHRlcjxHYW1lRXZlbnRzPiB7XG4gIHB1YmxpYyByZWFkb25seSBhdWRpbzogT2JzZXJ2YXRvcnlBdWRpbztcbiAgcHVibGljIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwdWJsaWMgdGltZVJlbWFpbmluZyA9IERFRkFVTFRfTUlTU0lPTl9USU1FO1xuICBwdWJsaWMgdG90YWxNaXNzaW9uVGltZSA9IERFRkFVTFRfTUlTU0lPTl9USU1FO1xuICBwdWJsaWMgd29uID0gZmFsc2U7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBjYWxpYnJhdGlvbnNDb21wbGV0ZWQgPSAwO1xuXG4gIHB1YmxpYyBwaWxsYXJzOiBSZWNvcmQ8UGlsbGFySWQsIFBpbGxhclN0YXRlPjtcbiAgcHVibGljIGFjdGl2ZUNhbGlicmF0aW9uOiBDYWxpYnJhdGlvblNlc3Npb24gfCBudWxsID0gbnVsbDtcbiAgcHVibGljIHR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gIHB1YmxpYyB0dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gIHB1YmxpYyBjb25jZXB0TW9kYWxQaWxsYXI6IFBpbGxhcklkIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBhdGxhc09wZW4gPSBmYWxzZTtcbiAgcHVibGljIG1hbnVhbFBhdXNlZCA9IGZhbHNlO1xuXG4gIHB1YmxpYyBzYXZlZFN0YXRzOiBTYXZlZFN0YXRzID0ge1xuICAgIG1pc3Npb25zQ29tcGxldGVkOiAwLFxuICAgIGJlc3RUaW1lUmVtYWluaW5nOiAwLFxuICAgIHRvdGFsQ2FsaWJyYXRpb25zOiAwLFxuICB9O1xuXG4gIHByaXZhdGUgZHJpZnRDb29sZG93biA9IDcuMDtcbiAgcHJpdmF0ZSBhbGVydENoaW1lVGltZXIgPSAwO1xuICBwcml2YXRlIGVsYXBzZWRSZWFsID0gMDtcbiAgcHJpdmF0ZSBwZW5kaW5nT3BlbkFmdGVyQ29uY2VwdDogUGlsbGFySWQgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihhdWRpbzogT2JzZXJ2YXRvcnlBdWRpbykge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMucGlsbGFycyA9IHRoaXMuY3JlYXRlSW5pdGlhbFBpbGxhcnMoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVN0YXRzKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTdGF0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRTdGF0cz4oJ2FzdHJ1bV9jb3NtaWNfYXRsYXNfc3RhdHMnLCB0aGlzLnNhdmVkU3RhdHMpO1xuICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZC5taXNzaW9uc0NvbXBsZXRlZCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHRoaXMuc2F2ZWRTdGF0cyA9IGxvYWRlZDtcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsUGlsbGFycygpOiBSZWNvcmQ8UGlsbGFySWQsIFBpbGxhclN0YXRlPiB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGV4b3BsYW5ldDogdGhpcy5tYWtlUGlsbGFyKCdleG9wbGFuZXQnKSxcbiAgICAgIGJsYWNraG9sZTogdGhpcy5tYWtlUGlsbGFyKCdibGFja2hvbGUnKSxcbiAgICAgIHNpcmVuczogdGhpcy5tYWtlUGlsbGFyKCdzaXJlbnMnKSxcbiAgICAgIHF1YW50dW06IHRoaXMubWFrZVBpbGxhcigncXVhbnR1bScpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIG1ha2VQaWxsYXIoaWQ6IFBpbGxhcklkKTogUGlsbGFyU3RhdGUge1xuICAgIHJldHVybiB7XG4gICAgICBpZCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgc3RhdHVzOiAnc3luYycsXG4gICAgICBkcmlmdFRpbWU6IDAsXG4gICAgICBjYWxpYnJhdGlvbnNDb21wbGV0ZWQ6IDAsXG4gICAgICB1bmxvY2tlZFRpZXI6IDAsXG4gICAgICBjb25jZXB0U2VlbjogZmFsc2UsXG4gICAgICBsYXN0TG9ja0ZsYXNoOiAwLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0IHN5bnRoZXNpcygpOiBudW1iZXIge1xuICAgIGNvbnN0IHN1bSA9IFBJTExBUl9PUkRFUi5yZWR1Y2UoKGFjYywgaWQpID0+IGFjYyArIHRoaXMucGlsbGFyc1tpZF0ucHJvZ3Jlc3MsIDApO1xuICAgIHJldHVybiBNYXRoLm1pbigxMDAsIHN1bSAvIFBJTExBUl9PUkRFUi5sZW5ndGgpO1xuICB9XG5cbiAgcHVibGljIGdldCBkcmlmdGluZ0NvdW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIFBJTExBUl9PUkRFUi5maWx0ZXIoKGlkKSA9PiB0aGlzLnBpbGxhcnNbaWRdLnN0YXR1cyA9PT0gJ2RyaWZ0aW5nJykubGVuZ3RoO1xuICB9XG5cbiAgcHVibGljIGdldCBwYXVzZVJlYXNvbigpOiBzdHJpbmcgfCBudWxsIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIG51bGw7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHJldHVybiAnVHV0b3JpYWwnO1xuICAgIGlmICh0aGlzLmNvbmNlcHRNb2RhbFBpbGxhcikgcmV0dXJuICdTY2llbmNlIEJyaWVmJztcbiAgICBpZiAodGhpcy5hdGxhc09wZW4pIHJldHVybiAnQ29zbWljIEF0bGFzJztcbiAgICBpZiAodGhpcy5tYW51YWxQYXVzZWQpIHJldHVybiAnUGF1c2VkJztcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyBnZXQgaXNUaW1lclBhdXNlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5wYXVzZVJlYXNvbiAhPT0gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE1pc3Npb24oc2tpcFR1dG9yaWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBERUZBVUxUX01JU1NJT05fVElNRTtcbiAgICB0aGlzLnRvdGFsTWlzc2lvblRpbWUgPSBERUZBVUxUX01JU1NJT05fVElNRTtcbiAgICB0aGlzLndvbiA9IGZhbHNlO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuY2FsaWJyYXRpb25zQ29tcGxldGVkID0gMDtcbiAgICB0aGlzLnBpbGxhcnMgPSB0aGlzLmNyZWF0ZUluaXRpYWxQaWxsYXJzKCk7XG4gICAgdGhpcy5hY3RpdmVDYWxpYnJhdGlvbiA9IG51bGw7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxQaWxsYXIgPSBudWxsO1xuICAgIHRoaXMuYXRsYXNPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5tYW51YWxQYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBlbmRpbmdPcGVuQWZ0ZXJDb25jZXB0ID0gbnVsbDtcbiAgICB0aGlzLmRyaWZ0Q29vbGRvd24gPSA2LjU7XG4gICAgdGhpcy5hbGVydENoaW1lVGltZXIgPSAwO1xuXG4gICAgaWYgKCFza2lwVHV0b3JpYWwpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAwO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcblxuICAgIGNvbnN0IGN1cnJlbnRTdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBJbmRleF07XG4gICAgaWYgKGN1cnJlbnRTdGVwPy5yZXF1aXJlQ2FsaWJyYXRpb24pIHtcbiAgICAgIC8vIFRyaWdnZXIgZ3VpZGVkIGNhbGlicmF0aW9uIG9uIGV4b3BsYW5ldFxuICAgICAgdGhpcy5vcGVuQ2FsaWJyYXRpb24oJ2V4b3BsYW5ldCcsIHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcEluZGV4IDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCArPSAxO1xuICAgICAgLy8gT24gdGhlIGRyaWZ0IHR1dG9yaWFsIHN0ZXAsIGtub2NrIGV4b3BsYW5ldCBvdXQgb2Ygc3luYyBzbyBwbGF5ZXIgc2VlcyB0aGUgcmVkIGFsZXJ0XG4gICAgICBpZiAoVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBJbmRleF0/LnJlcXVpcmVDYWxpYnJhdGlvbikge1xuICAgICAgICB0aGlzLnRyaWdnZXJEcmlmdCgnZXhvcGxhbmV0Jyk7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICBpZiAodGhpcy5waWxsYXJzLmV4b3BsYW5ldC5zdGF0dXMgPT09ICdkcmlmdGluZycgJiYgdGhpcy5waWxsYXJzLmV4b3BsYW5ldC5wcm9ncmVzcyA9PT0gMCkge1xuICAgICAgdGhpcy5waWxsYXJzLmV4b3BsYW5ldC5zdGF0dXMgPSAnc3luYyc7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgb3BlblR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMuYXRsYXNPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxQaWxsYXIgPSBudWxsO1xuICAgIHRoaXMuYWN0aXZlQ2FsaWJyYXRpb24gPSBudWxsO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAwO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgb3BlbkF0bGFzKG9wZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy5hdGxhc09wZW4gPSBvcGVuO1xuICAgIGlmIChvcGVuKSB7XG4gICAgICB0aGlzLmNvbmNlcHRNb2RhbFBpbGxhciA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgb3BlbkNvbmNlcHQocGlsbGFySWQ6IFBpbGxhcklkLCB0aGVuQ2FsaWJyYXRlID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy5waWxsYXJzW3BpbGxhcklkXS5jb25jZXB0U2VlbiA9IHRydWU7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxQaWxsYXIgPSBwaWxsYXJJZDtcbiAgICB0aGlzLnBlbmRpbmdPcGVuQWZ0ZXJDb25jZXB0ID0gdGhlbkNhbGlicmF0ZSA/IHBpbGxhcklkIDogbnVsbDtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlQ29uY2VwdCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgY29uc3QgbmV4dENhbGlicmF0ZSA9IHRoaXMucGVuZGluZ09wZW5BZnRlckNvbmNlcHQ7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxQaWxsYXIgPSBudWxsO1xuICAgIHRoaXMucGVuZGluZ09wZW5BZnRlckNvbmNlcHQgPSBudWxsO1xuICAgIGlmIChuZXh0Q2FsaWJyYXRlICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMub3BlbkNhbGlicmF0aW9uKG5leHRDYWxpYnJhdGUsIGZhbHNlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlUGFuZWxJbnRlcmFjdChwaWxsYXJJZDogUGlsbGFySWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHBpbGxhciA9IHRoaXMucGlsbGFyc1twaWxsYXJJZF07XG5cbiAgICAvLyBEdXJpbmcgdHV0b3JpYWwgc3RlcCAzLCBjbGlja2luZyBleG9wbGFuZXQgc3RhcnRzIGd1aWRlZCBjYWxpYnJhdGlvbiBkaXJlY3RseVxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdPy5yZXF1aXJlQ2FsaWJyYXRpb24gJiYgcGlsbGFySWQgPT09ICdleG9wbGFuZXQnKSB7XG4gICAgICB0aGlzLm9wZW5DYWxpYnJhdGlvbignZXhvcGxhbmV0JywgdHJ1ZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gRmlyc3QtdGltZSBpbnRlcmFjdGlvbiB3aXRoIGEgY29uc29sZSBzaG93cyBpdHMgSy0xMiBzY2llbmNlIGNvbmNlcHQgY2FyZCAodGltZXIgcGF1c2VkISlcbiAgICBpZiAoIXBpbGxhci5jb25jZXB0U2VlbiAmJiAhdGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy5vcGVuQ29uY2VwdChwaWxsYXJJZCwgcGlsbGFyLnN0YXR1cyA9PT0gJ2RyaWZ0aW5nJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHBpbGxhci5zdGF0dXMgPT09ICdkcmlmdGluZycpIHtcbiAgICAgIHRoaXMub3BlbkNhbGlicmF0aW9uKHBpbGxhcklkLCBmYWxzZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENsaWNraW5nIGFuIGluLXN5bmMgY29uc29sZSBsZXRzIHRoZSBwbGF5ZXIgaW5zcGVjdCBpdHMgc2NpZW5jZSBicmllZlxuICAgICAgdGhpcy5vcGVuQ29uY2VwdChwaWxsYXJJZCwgZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRHJpZnQocGlsbGFySWQ6IFBpbGxhcklkKTogdm9pZCB7XG4gICAgY29uc3QgcCA9IHRoaXMucGlsbGFyc1twaWxsYXJJZF07XG4gICAgaWYgKHAuc3RhdHVzID09PSAnY29tcGxldGUnIHx8IHAuc3RhdHVzID09PSAnZHJpZnRpbmcnKSByZXR1cm47XG4gICAgcC5zdGF0dXMgPSAnZHJpZnRpbmcnO1xuICAgIHAuZHJpZnRUaW1lID0gMDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlBbGVydChQSUxMQVJTW3BpbGxhcklkXS5pbmRleCk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuQ2FsaWJyYXRpb24ocGlsbGFySWQ6IFBpbGxhcklkLCBpc1R1dG9yaWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHAgPSB0aGlzLnBpbGxhcnNbcGlsbGFySWRdO1xuICAgIGlmIChwLnN0YXR1cyA9PT0gJ2NvbXBsZXRlJykgcmV0dXJuO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMuYXRsYXNPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxQaWxsYXIgPSBudWxsO1xuXG4gICAgLy8gR2VuZXJhdGUgY2xlYXIsIGRpc3RpbmN0IHRhcmdldCB3YXZlZm9ybVxuICAgIGNvbnN0IHRhcmdldEZyZXEgPSBpc1R1dG9yaWFsID8gMi40IDogTnVtYmVyKCgxLjUgKyBNYXRoLnJhbmRvbSgpICogMi4yKS50b0ZpeGVkKDIpKTtcbiAgICBjb25zdCB0YXJnZXRQaGFzZSA9IGlzVHV0b3JpYWwgPyA2MCA6IE1hdGguZmxvb3IoMTUgKyBNYXRoLnJhbmRvbSgpICogNzApO1xuXG4gICAgLy8gU3RhcnQgcGxheWVyIG5vdGljZWFibHkgb2Zmc2V0IHNvIGRyYWdnaW5nIGZlZWxzIHB1cnBvc2VmdWxcbiAgICBjb25zdCBwbGF5ZXJGcmVxID0gaXNUdXRvcmlhbCA/IDEuNCA6IE51bWJlcihcbiAgICAgICh0YXJnZXRGcmVxID4gMi41ID8gdGFyZ2V0RnJlcSAtIDAuOTUgOiB0YXJnZXRGcmVxICsgMC45NSkudG9GaXhlZCgyKSxcbiAgICApO1xuICAgIGNvbnN0IHBsYXllclBoYXNlID0gaXNUdXRvcmlhbCA/IHRhcmdldFBoYXNlIDogKHRhcmdldFBoYXNlICsgNDIpICUgMTAwO1xuXG4gICAgY29uc3Qgc2Vzc2lvbjogQ2FsaWJyYXRpb25TZXNzaW9uID0ge1xuICAgICAgcGlsbGFySWQsXG4gICAgICB0YXJnZXRGcmVxLFxuICAgICAgdGFyZ2V0UGhhc2UsXG4gICAgICBwbGF5ZXJGcmVxLFxuICAgICAgcGxheWVyUGhhc2UsXG4gICAgICBtYXRjaFBlcmNlbnQ6IDAsXG4gICAgICBsb2NrSG9sZFRpbWU6IDAsXG4gICAgICBsb2NrZWQ6IGZhbHNlLFxuICAgICAgbG9ja0FuaW1UaW1lcjogMCxcbiAgICAgIGlzVHV0b3JpYWwsXG4gICAgICBzaW5nbGVBeGlzOiBpc1R1dG9yaWFsLFxuICAgIH07XG4gICAgc2Vzc2lvbi5tYXRjaFBlcmNlbnQgPSB0aGlzLmNvbXB1dGVNYXRjaFBlcmNlbnQoc2Vzc2lvbik7XG4gICAgdGhpcy5hY3RpdmVDYWxpYnJhdGlvbiA9IHNlc3Npb247XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUNhbGlicmF0aW9uKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVDYWxpYnJhdGlvbikgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLmFjdGl2ZUNhbGlicmF0aW9uID0gbnVsbDtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUNhbGlicmF0aW9uQ29udHJvbHMoZnJlcTogbnVtYmVyLCBwaGFzZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuYWN0aXZlQ2FsaWJyYXRpb247XG4gICAgaWYgKCFzIHx8IHMubG9ja2VkKSByZXR1cm47XG5cbiAgICBjb25zdCBjbGFtcGVkRnJlcSA9IE1hdGgubWF4KDEuMCwgTWF0aC5taW4oNC4yLCBmcmVxKSk7XG4gICAgY29uc3QgY2xhbXBlZFBoYXNlID0gKChwaGFzZSAlIDEwMCkgKyAxMDApICUgMTAwO1xuXG4gICAgY29uc3QgY2hhbmdlZCA9IE1hdGguYWJzKGNsYW1wZWRGcmVxIC0gcy5wbGF5ZXJGcmVxKSA+IDAuMDA1IHx8IE1hdGguYWJzKGNsYW1wZWRQaGFzZSAtIHMucGxheWVyUGhhc2UpID4gMC4zO1xuICAgIHMucGxheWVyRnJlcSA9IGNsYW1wZWRGcmVxO1xuICAgIHMucGxheWVyUGhhc2UgPSBzLnNpbmdsZUF4aXMgPyBzLnRhcmdldFBoYXNlIDogY2xhbXBlZFBoYXNlO1xuICAgIHMubWF0Y2hQZXJjZW50ID0gdGhpcy5jb21wdXRlTWF0Y2hQZXJjZW50KHMpO1xuXG4gICAgaWYgKGNoYW5nZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2socy5tYXRjaFBlcmNlbnQgLyAxMDApO1xuICAgIH1cblxuICAgIC8vIEltbWVkaWF0ZSBjcmlzcCBsb2NrLWluIHdoZW4gbmFpbGVkIGFib3ZlIDk2JVxuICAgIGlmIChzLm1hdGNoUGVyY2VudCA+PSA5Nikge1xuICAgICAgdGhpcy5jb21wbGV0ZUNhbGlicmF0aW9uTG9jaygpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhdXRvTG9ja0NhbGlicmF0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLmFjdGl2ZUNhbGlicmF0aW9uO1xuICAgIGlmICghcyB8fCBzLmxvY2tlZCkgcmV0dXJuO1xuICAgIHMucGxheWVyRnJlcSA9IHMudGFyZ2V0RnJlcTtcbiAgICBzLnBsYXllclBoYXNlID0gcy50YXJnZXRQaGFzZTtcbiAgICBzLm1hdGNoUGVyY2VudCA9IDEwMDtcbiAgICB0aGlzLmNvbXBsZXRlQ2FsaWJyYXRpb25Mb2NrKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVNYXRjaFBlcmNlbnQoczogQ2FsaWJyYXRpb25TZXNzaW9uKTogbnVtYmVyIHtcbiAgICAvLyBGcmVxdWVuY3kgZXJyb3Igbm9ybWFsaXplZCB0byBbMC4uMV1cbiAgICBjb25zdCBmcmVxRGlmZiA9IE1hdGguYWJzKHMucGxheWVyRnJlcSAtIHMudGFyZ2V0RnJlcSkgLyAxLjg7XG4gICAgLy8gQ2lyY3VsYXIgcGhhc2UgZGlzdGFuY2Ugb24gWzAuLjEwMClcbiAgICBsZXQgcGhhc2VSYXcgPSBNYXRoLmFicyhzLnBsYXllclBoYXNlIC0gcy50YXJnZXRQaGFzZSk7XG4gICAgaWYgKHBoYXNlUmF3ID4gNTApIHBoYXNlUmF3ID0gMTAwIC0gcGhhc2VSYXc7XG4gICAgY29uc3QgcGhhc2VEaWZmID0gcGhhc2VSYXcgLyA1MDtcblxuICAgIGNvbnN0IGNvbWJpbmVkRXJyID0gcy5zaW5nbGVBeGlzID8gZnJlcURpZmYgOiBmcmVxRGlmZiAqIDAuNiArIHBoYXNlRGlmZiAqIDAuNDtcbiAgICBjb25zdCByYXcgPSBNYXRoLm1heCgwLCAxIC0gY29tYmluZWRFcnIpO1xuICAgIC8vIEdlbnRsZSBlYXNlIGN1cnZlIHNvIG5lYXItYWxpZ25tZW50IGZlZWxzIHJlc3BvbnNpdmVcbiAgICByZXR1cm4gTWF0aC5yb3VuZChNYXRoLnBvdyhyYXcsIDAuODUpICogMTAwKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVDYWxpYnJhdGlvbkxvY2soKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuYWN0aXZlQ2FsaWJyYXRpb247XG4gICAgaWYgKCFzIHx8IHMubG9ja2VkKSByZXR1cm47XG5cbiAgICBzLmxvY2tlZCA9IHRydWU7XG4gICAgcy5wbGF5ZXJGcmVxID0gcy50YXJnZXRGcmVxO1xuICAgIHMucGxheWVyUGhhc2UgPSBzLnRhcmdldFBoYXNlO1xuICAgIHMubWF0Y2hQZXJjZW50ID0gMTAwO1xuICAgIHMubG9ja0FuaW1UaW1lciA9IDAuNzI7XG5cbiAgICBjb25zdCBwID0gdGhpcy5waWxsYXJzW3MucGlsbGFySWRdO1xuICAgIHAuc3RhdHVzID0gJ3N5bmMnO1xuICAgIHAuZHJpZnRUaW1lID0gMDtcbiAgICBwLmNhbGlicmF0aW9uc0NvbXBsZXRlZCArPSAxO1xuICAgIHAubGFzdExvY2tGbGFzaCA9IDEuMDtcbiAgICBwLmNvbmNlcHRTZWVuID0gdHJ1ZTtcblxuICAgIHRoaXMuY2FsaWJyYXRpb25zQ29tcGxldGVkICs9IDE7XG4gICAgdGhpcy5zY29yZSArPSAyNTA7XG5cbiAgICBjb25zdCBib251cyA9IHMuaXNUdXRvcmlhbCA/IDEyIDogQ0FMSUJSQVRJT05fQk9OVVM7XG4gICAgdGhpcy5hZGRQaWxsYXJQcm9ncmVzcyhzLnBpbGxhcklkLCBib251cyk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlMb2NrSW4oKTtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgJ3ZpYnJhdGUnIGluIG5hdmlnYXRvcikge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG4gICAgfVxuXG4gICAgaWYgKHMuaXNUdXRvcmlhbCkge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnY2FsaWJyYXRpb25Mb2NrZWQnLCBzLnBpbGxhcklkLCBib251cyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkUGlsbGFyUHJvZ3Jlc3MocGlsbGFySWQ6IFBpbGxhcklkLCBhbW91bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHAgPSB0aGlzLnBpbGxhcnNbcGlsbGFySWRdO1xuICAgIGlmIChwLnN0YXR1cyA9PT0gJ2NvbXBsZXRlJykgcmV0dXJuO1xuXG4gICAgcC5wcm9ncmVzcyA9IE1hdGgubWluKDEwMCwgcC5wcm9ncmVzcyArIGFtb3VudCk7XG4gICAgY29uc3QgY2ZnID0gUElMTEFSU1twaWxsYXJJZF07XG5cbiAgICAvLyBDaGVjayBBdGxhcyBFbnRyeSB0aWVyIHVubG9ja3NcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIGNmZy5lbnRyaWVzKSB7XG4gICAgICBpZiAocC5wcm9ncmVzcyA+PSBlbnRyeS50aHJlc2hvbGQgJiYgcC51bmxvY2tlZFRpZXIgPCBlbnRyeS50aWVyKSB7XG4gICAgICAgIHAudW5sb2NrZWRUaWVyID0gZW50cnkudGllcjtcbiAgICAgICAgdGhpcy5zY29yZSArPSBlbnRyeS50aWVyICogMTUwO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlEaXNjb3ZlcnkoKTtcbiAgICAgICAgdGhpcy5lbWl0KCdkaXNjb3ZlcnlVbmxvY2tlZCcsIHBpbGxhcklkLCBlbnRyeS50aWVyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAocC5wcm9ncmVzcyA+PSAxMDApIHtcbiAgICAgIHAucHJvZ3Jlc3MgPSAxMDA7XG4gICAgICBwLnN0YXR1cyA9ICdjb21wbGV0ZSc7XG4gICAgICB0aGlzLnNjb3JlICs9IDUwMDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUR0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMC4xLCBkdCkpO1xuICAgIHRoaXMuZWxhcHNlZFJlYWwgKz0gc2FmZUR0O1xuXG4gICAgLy8gRGVjYXkgdmlzdWFsIGxvY2sgZmxhc2hlcyByZWdhcmRsZXNzIG9mIHBhdXNlXG4gICAgZm9yIChjb25zdCBpZCBvZiBQSUxMQVJfT1JERVIpIHtcbiAgICAgIGlmICh0aGlzLnBpbGxhcnNbaWRdLmxhc3RMb2NrRmxhc2ggPiAwKSB7XG4gICAgICAgIHRoaXMucGlsbGFyc1tpZF0ubGFzdExvY2tGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMucGlsbGFyc1tpZF0ubGFzdExvY2tGbGFzaCAtIHNhZmVEdCAqIDEuNSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSGFuZGxlIGNhbGlicmF0aW9uIGxvY2staG9sZCAmIGNlbGVicmF0aW9uIHRpbWVyXG4gICAgaWYgKHRoaXMuYWN0aXZlQ2FsaWJyYXRpb24pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLmFjdGl2ZUNhbGlicmF0aW9uO1xuICAgICAgaWYgKHMubG9ja2VkKSB7XG4gICAgICAgIHMubG9ja0FuaW1UaW1lciAtPSBzYWZlRHQ7XG4gICAgICAgIGlmIChzLmxvY2tBbmltVGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMuYWN0aXZlQ2FsaWJyYXRpb24gPSBudWxsO1xuICAgICAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAocy5tYXRjaFBlcmNlbnQgPj0gTE9DS19NQVRDSF9USFJFU0hPTEQpIHtcbiAgICAgICAgcy5sb2NrSG9sZFRpbWUgKz0gc2FmZUR0O1xuICAgICAgICBpZiAocy5sb2NrSG9sZFRpbWUgPj0gTE9DS19IT0xEX1JFUVVJUkVEKSB7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZUNhbGlicmF0aW9uTG9jaygpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzLmxvY2tIb2xkVGltZSA9IE1hdGgubWF4KDAsIHMubG9ja0hvbGRUaW1lIC0gc2FmZUR0ICogMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc1RpbWVyUGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSBtaXNzaW9uIHRpbWVyXG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nIC0gc2FmZUR0KTtcblxuICAgIC8vIEFkdmFuY2UgaW4tc3luYyBjb25zb2xlc1xuICAgIGxldCBhbGxDb21wbGV0ZSA9IHRydWU7XG4gICAgZm9yIChjb25zdCBpZCBvZiBQSUxMQVJfT1JERVIpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBpbGxhcnNbaWRdO1xuICAgICAgaWYgKHAuc3RhdHVzID09PSAnc3luYycpIHtcbiAgICAgICAgdGhpcy5hZGRQaWxsYXJQcm9ncmVzcyhpZCwgQkFTRV9TWU5DX1JBVEUgKiBzYWZlRHQpO1xuICAgICAgfSBlbHNlIGlmIChwLnN0YXR1cyA9PT0gJ2RyaWZ0aW5nJykge1xuICAgICAgICBwLmRyaWZ0VGltZSArPSBzYWZlRHQ7XG4gICAgICB9XG4gICAgICBpZiAocC5zdGF0dXMgIT09ICdjb21wbGV0ZScpIHtcbiAgICAgICAgYWxsQ29tcGxldGUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGVjayBWaWN0b3J5XG4gICAgaWYgKGFsbENvbXBsZXRlIHx8IHRoaXMuc3ludGhlc2lzID49IDEwMCkge1xuICAgICAgdGhpcy5maW5pc2hNaXNzaW9uKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIFRpbWVvdXRcbiAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgIHRoaXMuZmluaXNoTWlzc2lvbihmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGVyaW9kaWMgcmh5dGhtaWMgd2FybmluZyBjaGltZSB3aGVuIGFueSBjb25zb2xlIGlzIGRyaWZ0aW5nIChhbmQgbm90IGN1cnJlbnRseSBjYWxpYnJhdGluZyBpdClcbiAgICBjb25zdCBkcmlmdGluZ0xpc3QgPSBQSUxMQVJfT1JERVIuZmlsdGVyKChpZCkgPT4gdGhpcy5waWxsYXJzW2lkXS5zdGF0dXMgPT09ICdkcmlmdGluZycpO1xuICAgIGlmIChkcmlmdGluZ0xpc3QubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hbGVydENoaW1lVGltZXIgLT0gc2FmZUR0O1xuICAgICAgaWYgKHRoaXMuYWxlcnRDaGltZVRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5hbGVydENoaW1lVGltZXIgPSAzLjI7XG4gICAgICAgIGNvbnN0IGZpcnN0RHJpZnRpbmcgPSBkcmlmdGluZ0xpc3RbMF07XG4gICAgICAgIGlmICghdGhpcy5hY3RpdmVDYWxpYnJhdGlvbiB8fCB0aGlzLmFjdGl2ZUNhbGlicmF0aW9uLnBpbGxhcklkICE9PSBmaXJzdERyaWZ0aW5nKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5QWxlcnQoUElMTEFSU1tmaXJzdERyaWZ0aW5nXS5pbmRleCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hbGVydENoaW1lVGltZXIgPSAxLjg7XG4gICAgfVxuXG4gICAgLy8gU2NoZWR1bGUgc2Vuc29yIGRyaWZ0cyBhdCBhIGZhaXIsIGVuZ2FnaW5nIGNhZGVuY2VcbiAgICBjb25zdCBhY3RpdmVJbmNvbXBsZXRlID0gUElMTEFSX09SREVSLmZpbHRlcigoaWQpID0+IHRoaXMucGlsbGFyc1tpZF0uc3RhdHVzID09PSAnc3luYycpO1xuICAgIGNvbnN0IG1heFNpbXVsdGFuZW91c0RyaWZ0cyA9IHRoaXMuc3ludGhlc2lzID4gNTUgPyAyIDogMTtcblxuICAgIGlmIChhY3RpdmVJbmNvbXBsZXRlLmxlbmd0aCA+IDAgJiYgZHJpZnRpbmdMaXN0Lmxlbmd0aCA8IG1heFNpbXVsdGFuZW91c0RyaWZ0cykge1xuICAgICAgdGhpcy5kcmlmdENvb2xkb3duIC09IHNhZmVEdDtcbiAgICAgIGlmICh0aGlzLmRyaWZ0Q29vbGRvd24gPD0gMCkge1xuICAgICAgICAvLyBQaWNrIGEgcmFuZG9tIGluLXN5bmMgY29uc29sZSAocHJlZmVycmluZyBvbmVzIHdpdGggZmV3ZXIgY2FsaWJyYXRpb25zIHNvIGFsbCA0IHNoaW5lKVxuICAgICAgICBhY3RpdmVJbmNvbXBsZXRlLnNvcnQoXG4gICAgICAgICAgKGEsIGIpID0+IHRoaXMucGlsbGFyc1thXS5jYWxpYnJhdGlvbnNDb21wbGV0ZWQgLSB0aGlzLnBpbGxhcnNbYl0uY2FsaWJyYXRpb25zQ29tcGxldGVkLFxuICAgICAgICApO1xuICAgICAgICBjb25zdCBwb29sID0gYWN0aXZlSW5jb21wbGV0ZS5zbGljZSgwLCBNYXRoLm1pbigyLCBhY3RpdmVJbmNvbXBsZXRlLmxlbmd0aCkpO1xuICAgICAgICBjb25zdCBjaG9zZW4gPSBwb29sW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHBvb2wubGVuZ3RoKV07XG4gICAgICAgIHRoaXMudHJpZ2dlckRyaWZ0KGNob3Nlbik7XG5cbiAgICAgICAgLy8gTmV4dCBkcmlmdCBjYWRlbmNlIHNjYWxlcyBnZW50bHkgd2l0aCBwcm9ncmVzc1xuICAgICAgICB0aGlzLmRyaWZ0Q29vbGRvd24gPSBNYXRoLm1heCg1LjUsIDkuNSAtICh0aGlzLnN5bnRoZXNpcyAvIDEwMCkgKiAzLjIpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoTWlzc2lvbih3b246IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy53b24gPSB3b247XG4gICAgdGhpcy5hY3RpdmVDYWxpYnJhdGlvbiA9IG51bGw7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxQaWxsYXIgPSBudWxsO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmF0bGFzT3BlbiA9IGZhbHNlO1xuXG4gICAgaWYgKHdvbikge1xuICAgICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZyAqIDE1KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVZpY3RvcnkoKTtcbiAgICAgIHRoaXMuc2F2ZWRTdGF0cy5taXNzaW9uc0NvbXBsZXRlZCArPSAxO1xuICAgICAgdGhpcy5zYXZlZFN0YXRzLmJlc3RUaW1lUmVtYWluaW5nID0gTWF0aC5tYXgoXG4gICAgICAgIHRoaXMuc2F2ZWRTdGF0cy5iZXN0VGltZVJlbWFpbmluZyxcbiAgICAgICAgTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcpLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGltZW91dCgpO1xuICAgIH1cbiAgICB0aGlzLnNhdmVkU3RhdHMudG90YWxDYWxpYnJhdGlvbnMgKz0gdGhpcy5jYWxpYnJhdGlvbnNDb21wbGV0ZWQ7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2FzdHJ1bV9jb3NtaWNfYXRsYXNfc3RhdHMnLCB0aGlzLnNhdmVkU3RhdHMpO1xuXG4gICAgdGhpcy5lbWl0KCdtaXNzaW9uRW5kZWQnLCB3b24pO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0RWxhcHNlZFJlYWwoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5lbGFwc2VkUmVhbDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgcGlsbGFyc1NuYXAgPSB7fSBhcyBHYW1lU3RhdGVTbmFwc2hvdFsncGlsbGFycyddO1xuICAgIGZvciAoY29uc3QgaWQgb2YgUElMTEFSX09SREVSKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5waWxsYXJzW2lkXTtcbiAgICAgIHBpbGxhcnNTbmFwW2lkXSA9IHtcbiAgICAgICAgcHJvZ3Jlc3M6IE1hdGgucm91bmQocC5wcm9ncmVzcyAqIDEwKSAvIDEwLFxuICAgICAgICBzdGF0dXM6IHAuc3RhdHVzLFxuICAgICAgICB1bmxvY2tlZFRpZXI6IHAudW5sb2NrZWRUaWVyLFxuICAgICAgICBjYWxpYnJhdGlvbnNDb21wbGV0ZWQ6IHAuY2FsaWJyYXRpb25zQ29tcGxldGVkLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgc3ludGhlc2lzOiBNYXRoLnJvdW5kKHRoaXMuc3ludGhlc2lzICogMTApIC8gMTAsXG4gICAgICB0aW1lUmVtYWluaW5nOiBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZyAqIDEwKSAvIDEwLFxuICAgICAgdG90YWxNaXNzaW9uVGltZTogdGhpcy50b3RhbE1pc3Npb25UaW1lLFxuICAgICAgcGF1c2VkOiB0aGlzLmlzVGltZXJQYXVzZWQsXG4gICAgICBwYXVzZVJlYXNvbjogdGhpcy5wYXVzZVJlYXNvbixcbiAgICAgIHdvbjogdGhpcy53b24sXG4gICAgICBjYWxpYnJhdGlvbnNDb21wbGV0ZWQ6IHRoaXMuY2FsaWJyYXRpb25zQ29tcGxldGVkLFxuICAgICAgZHJpZnRpbmdDb3VudDogdGhpcy5kcmlmdGluZ0NvdW50LFxuICAgICAgYWN0aXZlQ2FsaWJyYXRpb246IHRoaXMuYWN0aXZlQ2FsaWJyYXRpb24/LnBpbGxhcklkID8/IG51bGwsXG4gICAgICB0dXRvcmlhbEFjdGl2ZTogdGhpcy50dXRvcmlhbEFjdGl2ZSxcbiAgICAgIHR1dG9yaWFsU3RlcEluZGV4OiB0aGlzLnR1dG9yaWFsU3RlcEluZGV4LFxuICAgICAgY29uY2VwdE1vZGFsUGlsbGFyOiB0aGlzLmNvbmNlcHRNb2RhbFBpbGxhcixcbiAgICAgIGF0bGFzT3BlbjogdGhpcy5hdGxhc09wZW4sXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBwaWxsYXJzOiBwaWxsYXJzU25hcCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgICAgICByb2xlOiAnQ2hpZWYgQ29zbW9sb2dpc3QnLFxuICAgICAgfSxcbiAgICAgIGxpdmVzOiA0IC0gdGhpcy5kcmlmdGluZ0NvdW50LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBQSUxMQVJTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB0eXBlIHsgQ2FsaWJyYXRpb25TZXNzaW9uLCBQaWxsYXJJZCwgUGlsbGFyU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFN0YXIge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgU3RhcmZpZWxkUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgc3RhcnM6IFN0YXJbXSA9IFtdO1xuICBwcml2YXRlIHdpZHRoID0gMTtcbiAgcHJpdmF0ZSBoZWlnaHQgPSAxO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlIGZvciBzdGFyZmllbGQnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLmluaXRTdGFycygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRTdGFycygpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjA7IGkrKykge1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgcjogMC42ICsgTWF0aC5yYW5kb20oKSAqIDEuNixcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3BlZWQ6IDAuNCArIE1hdGgucmFuZG9tKCkgKiAxLjYsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuNjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihyZWN0LndpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0KSk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiBkcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHRpbWVTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RhcnMpIHtcbiAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjQ1ICsgMC41NSAqIE1hdGguc2luKHRpbWVTZWMgKiBzLnNwZWVkICsgcy5waGFzZSk7XG4gICAgICBjb25zdCBhID0gcy5hbHBoYSAqIHR3aW5rbGU7XG4gICAgICBjb25zdCBzeCA9IHMueCAqIHRoaXMud2lkdGg7XG4gICAgICBjb25zdCBzeSA9IHMueSAqIHRoaXMuaGVpZ2h0O1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjE0LCAyMzQsIDI1NSwgJHthLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHN4LCBzeSwgcy5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgY2xhc3MgQ29uc29sZUNhbnZhc1JlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHBpbGxhcklkOiBQaWxsYXJJZDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDE7XG4gIHByaXZhdGUgaGVpZ2h0ID0gMTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBwaWxsYXJJZDogUGlsbGFySWQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICB0aGlzLnBpbGxhcklkID0gcGlsbGFySWQ7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcihgMkQgY29udGV4dCB1bmF2YWlsYWJsZSBmb3IgJHtwaWxsYXJJZH1gKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IocmVjdC53aWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihyZWN0LmhlaWdodCkpO1xuICAgIGlmICh0aGlzLmNhbnZhcy53aWR0aCAhPT0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogZHByKSB8fCB0aGlzLmNhbnZhcy5oZWlnaHQgIT09IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiBkcHIpKSB7XG4gICAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIGRwcik7XG4gICAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcih0aW1lU2VjOiBudW1iZXIsIHN0YXRlOiBQaWxsYXJTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuICAgIGNvbnN0IGNmZyA9IFBJTExBUlNbdGhpcy5waWxsYXJJZF07XG4gICAgY29uc3QgaXNEcmlmdGluZyA9IHN0YXRlLnN0YXR1cyA9PT0gJ2RyaWZ0aW5nJztcbiAgICBjb25zdCBpc0NvbXBsZXRlID0gc3RhdGUuc3RhdHVzID09PSAnY29tcGxldGUnO1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBzY2llbnRpZmljIHJldGljbGUgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzRHJpZnRpbmdcbiAgICAgID8gJ3JnYmEoMjQ4LCAxMTMsIDExMywgMC4yMiknXG4gICAgICA6IGByZ2JhKCR7Y2ZnLmFjY2VudFJnYn0sIDAuMTYpYDtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBjb2xzID0gNjtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IGNvbHM7IGkrKykge1xuICAgICAgY29uc3QgZ3ggPSAodyAvIGNvbHMpICogaTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZ3gsIDApO1xuICAgICAgY3R4LmxpbmVUbyhneCwgaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIHRlbGVtZXRyeSBIVUQgcmV0aWNsZSBwZXIgcGlsbGFyXG4gICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNDY7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odywgaCk7XG5cbiAgICBpZiAodGhpcy5waWxsYXJJZCA9PT0gJ2V4b3BsYW5ldCcpIHtcbiAgICAgIC8vIFNwZWN0cm9zY29weSBhYnNvcnB0aW9uIGJhciBvdmVybGF5IGF0IGJvdHRvbSB0aGlyZFxuICAgICAgY29uc3QgYmFyWSA9IGggKiAwLjcyO1xuICAgICAgY29uc3QgYmFySCA9IGggKiAwLjIyO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQsIDEyLCAyMiwgMC41NSknO1xuICAgICAgY3R4LmZpbGxSZWN0KDEwLCBiYXJZLCB3IC0gMjAsIGJhckgpO1xuXG4gICAgICBjb25zdCBiYW5kcyA9IFtcbiAgICAgICAgeyBsYWJlbDogJ09cdTIwODInLCB4OiAwLjI0LCBkZXB0aDogMC42NSB9LFxuICAgICAgICB7IGxhYmVsOiAnSFx1MjA4Mk8nLCB4OiAwLjUyLCBkZXB0aDogMC44IH0sXG4gICAgICAgIHsgbGFiZWw6ICdDSFx1MjA4NCcsIHg6IDAuNzgsIGRlcHRoOiAwLjU4IH0sXG4gICAgICBdO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0RyaWZ0aW5nID8gJyNmODcxNzEnIDogY2ZnLmFjY2VudEhleDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY29uc3Qgc3RlcHMgPSA0ODtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgdSA9IGkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgcHggPSAxMiArIHUgKiAodyAtIDI0KTtcbiAgICAgICAgbGV0IHZhbCA9IDAuMjI7XG4gICAgICAgIGZvciAoY29uc3QgYiBvZiBiYW5kcykge1xuICAgICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmFicyh1IC0gYi54KTtcbiAgICAgICAgICBpZiAoZGlzdCA8IDAuMDgpIHtcbiAgICAgICAgICAgIHZhbCArPSBNYXRoLmNvcygoZGlzdCAvIDAuMDgpICogTWF0aC5QSSAqIDAuNSkgKiBiLmRlcHRoICogKGlzRHJpZnRpbmcgPyAwLjQgOiAwLjcpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjb25zdCBub2lzZSA9IGlzRHJpZnRpbmdcbiAgICAgICAgICA/IE1hdGguc2luKHUgKiA0MCArIHRpbWVTZWMgKiAxNikgKiAwLjI1XG4gICAgICAgICAgOiBNYXRoLnNpbih1ICogMjAgKyB0aW1lU2VjICogMykgKiAwLjA0O1xuICAgICAgICBjb25zdCBweSA9IGJhclkgKyBNYXRoLm1heCgwLjA4LCBNYXRoLm1pbigwLjkyLCB2YWwgKyBub2lzZSkpICogYmFySDtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEJhbmQgbGFiZWxzXG4gICAgICBjdHguZm9udCA9ICdib2xkIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNEcmlmdGluZyA/ICcjZmNhNWE1JyA6ICcjYTdmM2QwJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGZvciAoY29uc3QgYiBvZiBiYW5kcykge1xuICAgICAgICBjdHguZmlsbFRleHQoYi5sYWJlbCwgMTIgKyBiLnggKiAodyAtIDI0KSwgYmFyWSArIDExKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMucGlsbGFySWQgPT09ICdibGFja2hvbGUnKSB7XG4gICAgICAvLyBSb3RhdGluZyBWTEJJIGludGVyZmVyb21ldGVyIGJhc2VsaW5lIHJpbmdzXG4gICAgICBjb25zdCByID0gbWluRGltICogMC4zMjtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgICBjdHgucm90YXRlKHRpbWVTZWMgKiAoaXNEcmlmdGluZyA/IDEuOCA6IDAuMzUpKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzRHJpZnRpbmcgPyAncmdiYSgyNDgsIDExMywgMTEzLCAwLjcpJyA6ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC42NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICAvLyA0IHJhZGlvIGRpc2ggbm9kZXMgYXJvdW5kIHJpbmdcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9IChpICogTWF0aC5QSSkgLyAyICsgTWF0aC5zaW4odGltZVNlYyAqIDAuOCkgKiAwLjI7XG4gICAgICAgIGNvbnN0IGR4ID0gTWF0aC5jb3MoYW5nKSAqIHI7XG4gICAgICAgIGNvbnN0IGR5ID0gTWF0aC5zaW4oYW5nKSAqIHI7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0RyaWZ0aW5nID8gJyNmODcxNzEnIDogJyNmZGU2OGEnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoZHgsIGR5LCAzLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBpbGxhcklkID09PSAnc2lyZW5zJykge1xuICAgICAgLy8gR3Jhdml0YXRpb25hbCB3YXZlIGNoaXJwIHdhdmVmb3JtIGFsb25nIGJvdHRvbVxuICAgICAgY29uc3Qgd2F2ZVkgPSBoICogMC43ODtcbiAgICAgIGNvbnN0IGFtcCA9IGggKiAwLjEzO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNEcmlmdGluZyA/ICcjZjg3MTcxJyA6ICcjMjJkM2VlJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY29uc3Qgc3RlcHMgPSA2MDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgdSA9IGkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgcHggPSAxMiArIHUgKiAodyAtIDI0KTtcbiAgICAgICAgY29uc3QgY2hpcnBGcmVxID0gOCArIHUgKiB1ICogMjY7XG4gICAgICAgIGNvbnN0IGVudiA9IE1hdGguc2luKHUgKiBNYXRoLlBJKSAqICgwLjQgKyAwLjYgKiB1KTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gaXNEcmlmdGluZyA/IE1hdGguc2luKHUgKiA1NSArIHRpbWVTZWMgKiAxOSkgKiAwLjUgOiAwO1xuICAgICAgICBjb25zdCBweSA9IHdhdmVZICsgTWF0aC5zaW4odSAqIGNoaXJwRnJlcSAtIHRpbWVTZWMgKiA1LjUpICogYW1wICogZW52ICsgaml0dGVyICogYW1wO1xuICAgICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGlsbGFySWQgPT09ICdxdWFudHVtJykge1xuICAgICAgLy8gUXVhbnR1bSBpbnRlcmZlcmVuY2UgcGhhc2UgZGlhbW9uZCAmIGxpdmUgd2F2ZVxuICAgICAgY29uc3Qgd2F2ZVkgPSBoICogMC43ODtcbiAgICAgIGNvbnN0IGFtcCA9IGggKiAwLjEyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNEcmlmdGluZyA/ICcjZjg3MTcxJyA6ICcjYzRiNWZkJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY29uc3Qgc3RlcHMgPSA1NDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgdSA9IGkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgcHggPSAxMiArIHUgKiAodyAtIDI0KTtcbiAgICAgICAgY29uc3QgYmVhdCA9IE1hdGguY29zKCh1IC0gMC41KSAqIE1hdGguUEkgKiAyICsgdGltZVNlYyAqIDEuNik7XG4gICAgICAgIGNvbnN0IGNhcnJpZXIgPSBNYXRoLnNpbih1ICogMzAgLSB0aW1lU2VjICogKGlzRHJpZnRpbmcgPyAxNCA6IDUpKTtcbiAgICAgICAgY29uc3QgcHkgPSB3YXZlWSArIGJlYXQgKiBjYXJyaWVyICogYW1wO1xuICAgICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBMb2NrLWluIGZsYXNoIG92ZXJsYXlcbiAgICBpZiAoc3RhdGUubGFzdExvY2tGbGFzaCA+IDApIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLm1pbigwLjQ1LCBzdGF0ZS5sYXN0TG9ja0ZsYXNoICogMC42KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgke2NmZy5hY2NlbnRSZ2J9LCAke2EudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG5cbiAgICAvLyBEcmlmdGluZyBzY2FubGluZSB3YXJuaW5nIHRpbnRcbiAgICBpZiAoaXNEcmlmdGluZykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjA4ICsgMC4xICogTWF0aC5zaW4odGltZVNlYyAqIDgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIzOSwgNjgsIDY4LCAke3B1bHNlLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgfSBlbHNlIGlmIChpc0NvbXBsZXRlKSB7XG4gICAgICAvLyBDcmlzcCB2ZXJpZmllZCBjb3JuZXIgYnJhY2tldHNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNmZy5hY2NlbnRIZXg7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY29uc3QgbSA9IDg7XG4gICAgICBjb25zdCBsZW4gPSAxNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8obSwgbSArIGxlbik7IGN0eC5saW5lVG8obSwgbSk7IGN0eC5saW5lVG8obSArIGxlbiwgbSk7XG4gICAgICBjdHgubW92ZVRvKHcgLSBtIC0gbGVuLCBtKTsgY3R4LmxpbmVUbyh3IC0gbSwgbSk7IGN0eC5saW5lVG8odyAtIG0sIG0gKyBsZW4pO1xuICAgICAgY3R4Lm1vdmVUbyhtLCBoIC0gbSAtIGxlbik7IGN0eC5saW5lVG8obSwgaCAtIG0pOyBjdHgubGluZVRvKG0gKyBsZW4sIGggLSBtKTtcbiAgICAgIGN0eC5tb3ZlVG8odyAtIG0gLSBsZW4sIGggLSBtKTsgY3R4LmxpbmVUbyh3IC0gbSwgaCAtIG0pOyBjdHgubGluZVRvKHcgLSBtLCBoIC0gbSAtIGxlbik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICB9XG59XG5cbmV4cG9ydCBjbGFzcyBDYWxpYnJhdGlvbkNhbnZhc1JlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gMTtcbiAgcHJpdmF0ZSBoZWlnaHQgPSAxO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlIGZvciBjYWxpYnJhdGlvbiBvc2NpbGxvc2NvcGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKHJlY3Qud2lkdGggPD0gMCB8fCByZWN0LmhlaWdodCA8PSAwKSByZXR1cm47XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IocmVjdC53aWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihyZWN0LmhlaWdodCkpO1xuICAgIGlmICh0aGlzLmNhbnZhcy53aWR0aCAhPT0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogZHByKSB8fCB0aGlzLmNhbnZhcy5oZWlnaHQgIT09IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiBkcHIpKSB7XG4gICAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIGRwcik7XG4gICAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcih0aW1lU2VjOiBudW1iZXIsIHNlc3Npb246IENhbGlicmF0aW9uU2Vzc2lvbik6IHZvaWQge1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuICAgIGNvbnN0IGNmZyA9IFBJTExBUlNbc2Vzc2lvbi5waWxsYXJJZF07XG5cbiAgICAvLyBEZWVwIG9zY2lsbG9zY29wZSBiYWNrZHJvcFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA1MGIxOCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIGNvb3JkaW5hdGUgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBjb2xzID0gODtcbiAgICBjb25zdCByb3dzID0gNDtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IGNvbHM7IGkrKykge1xuICAgICAgY29uc3QgZ3ggPSAodyAvIGNvbHMpICogaTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZ3gsIDApO1xuICAgICAgY3R4LmxpbmVUbyhneCwgaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IGogPSAxOyBqIDwgcm93czsgaisrKSB7XG4gICAgICBjb25zdCBneSA9IChoIC8gcm93cykgKiBqO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCBneSk7XG4gICAgICBjdHgubGluZVRvKHcsIGd5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBDZW50ZXIgemVyby1heGlzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4zKSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgaCAqIDAuNSk7XG4gICAgY3R4LmxpbmVUbyh3LCBoICogMC41KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCBtaWRZID0gaCAqIDAuNTtcbiAgICBjb25zdCBhbXAgPSBoICogMC4zNDtcbiAgICBjb25zdCBzY3JvbGwgPSB0aW1lU2VjICogMi40O1xuICAgIGNvbnN0IHRhcmdldFBoYXNlUmFkID0gKHNlc3Npb24udGFyZ2V0UGhhc2UgLyAxMDApICogTWF0aC5QSSAqIDI7XG4gICAgY29uc3QgcGxheWVyUGhhc2VSYWQgPSAoc2Vzc2lvbi5wbGF5ZXJQaGFzZSAvIDEwMCkgKiBNYXRoLlBJICogMjtcblxuICAgIGNvbnN0IGV2YWxXYXZlID0gKHU6IG51bWJlciwgZnJlcTogbnVtYmVyLCBwaGFzZVJhZDogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICAgIC8vIFNtb290aCBjb21wb3NpdGUgaGFybW9uaWMgd2F2ZSBzbyBmcmVxdWVuY3kgJiBwaGFzZSBhcmUgdW5taXN0YWthYmx5IGNsZWFyXG4gICAgICBjb25zdCB0aGV0YSA9IHUgKiBNYXRoLlBJICogMiAqIGZyZXEgKyBwaGFzZVJhZCAtIHNjcm9sbDtcbiAgICAgIHJldHVybiBNYXRoLnNpbih0aGV0YSkgKiAwLjc4ICsgTWF0aC5zaW4odGhldGEgKiAyKSAqIDAuMjI7XG4gICAgfTtcblxuICAgIC8vIDEuIFRhcmdldCB3YXZlZm9ybSAoZ2xvd2luZyBkYXNoZWQgZ3VpZGUpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzZXNzaW9uLmxvY2tlZCA/ICcjMzRkMzk5JyA6ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuNzIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zZXRMaW5lRGFzaChzZXNzaW9uLmxvY2tlZCA/IFtdIDogWzgsIDZdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3Qgc3RlcHMgPSAxMjA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgdSA9IGkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHggPSB1ICogdztcbiAgICAgIGNvbnN0IHkgPSBtaWRZICsgZXZhbFdhdmUodSwgc2Vzc2lvbi50YXJnZXRGcmVxLCB0YXJnZXRQaGFzZVJhZCkgKiBhbXA7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAyLiBQbGF5ZXIgd2F2ZWZvcm0gKGx1bWlub3VzIGFjY2VudCBvciBlbWVyYWxkIHdoZW4gbG9ja2VkKVxuICAgIGNvbnN0IGlzQ2xvc2UgPSBzZXNzaW9uLm1hdGNoUGVyY2VudCA+PSA4ODtcbiAgICBjb25zdCBzdHJva2VDb2xvciA9IHNlc3Npb24ubG9ja2VkXG4gICAgICA/ICcjMzRkMzk5J1xuICAgICAgOiBpc0Nsb3NlXG4gICAgICAgID8gJyNmZGUwNDcnXG4gICAgICAgIDogY2ZnLmFjY2VudEhleDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3Ryb2tlQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBzdHJva2VDb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IHNlc3Npb24ubG9ja2VkID8gMTggOiBpc0Nsb3NlID8gMTIgOiA4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgeCA9IHUgKiB3O1xuICAgICAgY29uc3QgeSA9IG1pZFkgKyBldmFsV2F2ZSh1LCBzZXNzaW9uLnBsYXllckZyZXEsIHBsYXllclBoYXNlUmFkKSAqIGFtcDtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDMuIExvY2staW4gcHVsc2UgcmluZ1xuICAgIGlmIChzZXNzaW9uLmxvY2tlZCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNiwgMTg1LCAxMjksIDAuMTYpJztcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICAgIGN0eC5mb250ID0gJ2JvbGQgMjBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzZlZTdiNyc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoJ1BIQVNFIExPQ0tFRCBcdTIwMTQgU0lHTkFMIFNZTkNIUk9OSVpFRCcsIHcgKiAwLjUsIDMwKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgT2JzZXJ2YXRvcnlBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgR0xPU1NBUllfVEVSTVMsIFBJTExBUlMsIFBJTExBUl9PUkRFUiwgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgT2JzZXJ2YXRvcnlHYW1lIH0gZnJvbSAnLi9nYW1lJztcbmltcG9ydCB0eXBlIHsgUGlsbGFySWQgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IENhbGlicmF0aW9uQ2FudmFzUmVuZGVyZXIsIENvbnNvbGVDYW52YXNSZW5kZXJlciwgU3RhcmZpZWxkUmVuZGVyZXIgfSBmcm9tICcuL3Zpc3VhbHMnO1xuXG5mdW5jdGlvbiBieUlkPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oaWQ6IHN0cmluZyk6IFQge1xuICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICByZXR1cm4gZWwgYXMgVDtcbn1cblxuZnVuY3Rpb24gZm9ybWF0Q2xvY2soc2Vjb25kczogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzZWNvbmRzKSk7XG4gIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHMgLyA2MCk7XG4gIGNvbnN0IHNlY3MgPSBzICUgNjA7XG4gIHJldHVybiBgJHtTdHJpbmcobWlucykucGFkU3RhcnQoMiwgJzAnKX06JHtTdHJpbmcoc2VjcykucGFkU3RhcnQoMiwgJzAnKX1gO1xufVxuXG5jbGFzcyBPYnNlcnZhdG9yeUFwcCB7XG4gIHByaXZhdGUgYXVkaW86IE9ic2VydmF0b3J5QXVkaW87XG4gIHByaXZhdGUgZ2FtZTogT2JzZXJ2YXRvcnlHYW1lO1xuICBwcml2YXRlIHN0YXJmaWVsZDogU3RhcmZpZWxkUmVuZGVyZXI7XG4gIHByaXZhdGUgY29uc29sZVJlbmRlcmVycyA9IG5ldyBNYXA8UGlsbGFySWQsIENvbnNvbGVDYW52YXNSZW5kZXJlcj4oKTtcbiAgcHJpdmF0ZSBjYWxpYlJlbmRlcmVyOiBDYWxpYnJhdGlvbkNhbnZhc1JlbmRlcmVyO1xuXG4gIHByaXZhdGUgYWN0aXZlQXRsYXNUYWI6ICdkaXNjb3ZlcmllcycgfCAnZ2xvc3NhcnknID0gJ2Rpc2NvdmVyaWVzJztcbiAgcHJpdmF0ZSB0b2FzdFRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RSYWZUaW1lID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZzXG4gIHByaXZhdGUgY29uc29sZUdyaWQgPSBieUlkPEhUTUxFbGVtZW50PignY29uc29sZS1ncmlkJyk7XG4gIHByaXZhdGUgdGltZXJQaWxsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3RpbWVyLXBpbGwnKTtcbiAgcHJpdmF0ZSB0aW1lclZhbHVlID0gYnlJZDxIVE1MRWxlbWVudD4oJ3RpbWVyLXZhbHVlJyk7XG4gIHByaXZhdGUgcGF1c2VUYWcgPSBieUlkPEhUTUxFbGVtZW50PigncGF1c2UtdGFnJyk7XG4gIHByaXZhdGUgc3ludGhlc2lzUGN0ID0gYnlJZDxIVE1MRWxlbWVudD4oJ3N5bnRoZXNpcy1wY3QnKTtcbiAgcHJpdmF0ZSBzeW50aGVzaXNGaWxsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3N5bnRoZXNpcy1maWxsJyk7XG4gIHByaXZhdGUgc3ludGhlc2lzQXJpYSA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdzeW50aGVzaXMtYmFyLWFyaWEnKTtcbiAgcHJpdmF0ZSBidG5NdXRlID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1tdXRlJyk7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBieUlkPEhUTUxFbGVtZW50PigndGl0bGUtb3ZlcmxheScpO1xuICBwcml2YXRlIGNhbGliT3ZlcmxheSA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjYWxpYnJhdGlvbi1vdmVybGF5Jyk7XG4gIHByaXZhdGUgY29uY2VwdE92ZXJsYXkgPSBieUlkPEhUTUxFbGVtZW50PignY29uY2VwdC1vdmVybGF5Jyk7XG4gIHByaXZhdGUgYXRsYXNPdmVybGF5ID0gYnlJZDxIVE1MRWxlbWVudD4oJ2F0bGFzLW92ZXJsYXknKTtcbiAgcHJpdmF0ZSBnYW1lb3Zlck92ZXJsYXkgPSBieUlkPEhUTUxFbGVtZW50PignZ2FtZW92ZXItb3ZlcmxheScpO1xuICBwcml2YXRlIHR1dG9yaWFsRG9jayA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCd0dXRvcmlhbC1kb2NrJyk7XG4gIHByaXZhdGUgdG9hc3RCYW5uZXIgPSBieUlkPEhUTUxFbGVtZW50PigndG9hc3QtYmFubmVyJyk7XG5cbiAgcHJpdmF0ZSBzbGlkZXJGcmVxID0gYnlJZDxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLWZyZXEnKTtcbiAgcHJpdmF0ZSBzbGlkZXJQaGFzZSA9IGJ5SWQ8SFRNTElucHV0RWxlbWVudD4oJ3NsaWRlci1waGFzZScpO1xuICBwcml2YXRlIHZhbEZyZXEgPSBieUlkPEhUTUxFbGVtZW50PigndmFsLWZyZXEnKTtcbiAgcHJpdmF0ZSB2YWxQaGFzZSA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCd2YWwtcGhhc2UnKTtcbiAgcHJpdmF0ZSBjYWxpYk1hdGNoRmlsbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjYWxpYi1tYXRjaC1maWxsJyk7XG4gIHByaXZhdGUgY2FsaWJNYXRjaFBjdCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjYWxpYi1tYXRjaC1wY3QnKTtcbiAgcHJpdmF0ZSBjYWxpYlBoYXNlR3JvdXAgPSBieUlkPEhUTUxFbGVtZW50PignY2FsaWItcGhhc2UtZ3JvdXAnKTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IE9ic2VydmF0b3J5QXVkaW8oKTtcbiAgICB0aGlzLmdhbWUgPSBuZXcgT2JzZXJ2YXRvcnlHYW1lKHRoaXMuYXVkaW8pO1xuICAgIHRoaXMuc3RhcmZpZWxkID0gbmV3IFN0YXJmaWVsZFJlbmRlcmVyKGJ5SWQ8SFRNTENhbnZhc0VsZW1lbnQ+KCdzdGFyZmllbGQtY2FudmFzJykpO1xuICAgIHRoaXMuY2FsaWJSZW5kZXJlciA9IG5ldyBDYWxpYnJhdGlvbkNhbnZhc1JlbmRlcmVyKGJ5SWQ8SFRNTENhbnZhc0VsZW1lbnQ+KCdjYWxpYnJhdGlvbi1jYW52YXMnKSk7XG5cbiAgICB0aGlzLmJ1aWxkQ29uc29sZUNhcmRzKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3luY1VJKCk7XG5cbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZENvbnNvbGVDYXJkcygpOiB2b2lkIHtcbiAgICB0aGlzLmNvbnNvbGVHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaWQgb2YgUElMTEFSX09SREVSKSB7XG4gICAgICBjb25zdCBjZmcgPSBQSUxMQVJTW2lkXTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdhcnRpY2xlJyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdjb25zb2xlLWNhcmQnO1xuICAgICAgY2FyZC5kYXRhc2V0LnBpbGxhciA9IGlkO1xuICAgICAgY2FyZC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1wYW5lbC1hY2NlbnQnLCBjZmcuYWNjZW50SGV4KTtcbiAgICAgIGNhcmQuc3R5bGUuc2V0UHJvcGVydHkoJy0tcGFuZWwtYWNjZW50LWJvcmRlcicsIGByZ2JhKCR7Y2ZnLmFjY2VudFJnYn0sIDAuNTUpYCk7XG4gICAgICBjYXJkLnN0eWxlLnNldFByb3BlcnR5KCctLXBhbmVsLWFjY2VudC1nbG93JywgYHJnYmEoJHtjZmcuYWNjZW50UmdifSwgMC40NSlgKTtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCd0YWJpbmRleCcsICcwJyk7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgncm9sZScsICdidXR0b24nKTtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYCR7Y2ZnLm5hbWV9IGNvbnNvbGVgKTtcblxuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb25zb2xlLWhlYWRlclwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25zb2xlLXRpdGxlLWdyb3VwXCI+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJjb25zb2xlLW5hbWVcIj4ke2NmZy5uYW1lfTwvaDI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uc29sZS1zdWJ0aXRsZVwiPiR7Y2ZnLnN1YnRpdGxlfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25zb2xlLWhlYWRlci1yaWdodFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0dXMtYmFkZ2Ugc3luY1wiIGRhdGEtcm9sZT1cInN0YXR1c1wiPklOIFNZTkM8L3NwYW4+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaW5mby1idG5cIiB0eXBlPVwiYnV0dG9uXCIgZGF0YS1yb2xlPVwiaW5mb1wiIGFyaWEtbGFiZWw9XCJFeHBsYWluICR7Y2ZnLm5hbWV9XCIgdGl0bGU9XCJTY2llbmNlIEJyaWVmXCI+PzwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbnNvbGUtdmlld3BvcnRcIj5cbiAgICAgICAgICA8aW1nIGNsYXNzPVwiY29uc29sZS1hcnRcIiBzcmM9XCIke2NmZy5pbWFnZVBhdGh9XCIgYWx0PVwiJHtjZmcubmFtZX0gdmlzdWFsaXphdGlvblwiIGRyYWdnYWJsZT1cImZhbHNlXCIgLz5cbiAgICAgICAgICA8Y2FudmFzIGNsYXNzPVwiY29uc29sZS1jYW52YXNcIiBkYXRhLXJvbGU9XCJjYW52YXNcIj48L2NhbnZhcz5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY29uc29sZS1hbGVydC1jdGFcIiB0eXBlPVwiYnV0dG9uXCIgZGF0YS1yb2xlPVwiY2FsaWJyYXRlXCI+XG4gICAgICAgICAgICBcdTI2QTEgQ2FsaWJyYXRlIFNpZ25hbFxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbnNvbGUtZm9vdGVyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnNvbGUtcHJvZ3Jlc3Mtd3JhcFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnNvbGUtcHJvZ3Jlc3MtbWV0YVwiPlxuICAgICAgICAgICAgICA8c3Bhbj4ke2NmZy5tZXRyaWNMYWJlbH0gXHUyMDIyICR7Y2ZnLm1ldHJpY1VuaXR9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnNvbGUtcHJvZ3Jlc3MtcGN0XCIgZGF0YS1yb2xlPVwicGN0XCI+MCU8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25zb2xlLWJhci10cmFja1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uc29sZS1iYXItZmlsbFwiIGRhdGEtcm9sZT1cImZpbGxcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtjZmcuYWNjZW50SGV4fTtcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aWVyLWRvdHNcIiBkYXRhLXJvbGU9XCJ0aWVyc1wiIHRpdGxlPVwiQXRsYXMgRW50cmllcyBVbmxvY2tlZFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0aWVyLXBpcFwiIGRhdGEtdGllcj1cIjFcIj48L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpZXItcGlwXCIgZGF0YS10aWVyPVwiMlwiPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGllci1waXBcIiBkYXRhLXRpZXI9XCIzXCI+PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGluZm9CdG4gPSBjYXJkLnF1ZXJ5U2VsZWN0b3I8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1yb2xlPVwiaW5mb1wiXScpO1xuICAgICAgaW5mb0J0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5nYW1lLm9wZW5Db25jZXB0KGlkLCBmYWxzZSk7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgY2FsaWJCdG4gPSBjYXJkLnF1ZXJ5U2VsZWN0b3I8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1yb2xlPVwiY2FsaWJyYXRlXCJdJyk7XG4gICAgICBjYWxpYkJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5nYW1lLmhhbmRsZVBhbmVsSW50ZXJhY3QoaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmdhbWUuaGFuZGxlUGFuZWxJbnRlcmFjdChpZCk7XG4gICAgICB9KTtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5nYW1lLmhhbmRsZVBhbmVsSW50ZXJhY3QoaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5jb25zb2xlR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcblxuICAgICAgY29uc3QgY2FudmFzID0gY2FyZC5xdWVyeVNlbGVjdG9yPEhUTUxDYW52YXNFbGVtZW50PignW2RhdGEtcm9sZT1cImNhbnZhc1wiXScpO1xuICAgICAgaWYgKGNhbnZhcykge1xuICAgICAgICB0aGlzLmNvbnNvbGVSZW5kZXJlcnMuc2V0KGlkLCBuZXcgQ29uc29sZUNhbnZhc1JlbmRlcmVyKGNhbnZhcywgaWQpKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gVGl0bGUgc2NyZWVuIGxhdW5jaCBidXR0b25zXG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydC1taXNzaW9uJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZ2FtZS5zdGFydE1pc3Npb24oZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydC1xdWljaycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmdhbWUuc3RhcnRNaXNzaW9uKHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIEhVRCBjb250cm9sc1xuICAgIGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tYXRsYXMnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5nYW1lLm9wZW5BdGxhcyghdGhpcy5nYW1lLmF0bGFzT3Blbik7XG4gICAgfSk7XG5cbiAgICBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWhlbHAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5nYW1lLm9wZW5UdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPRkYnIDogJ1NvdW5kOiBPTic7XG4gICAgICB0aGlzLmJ0bk11dGUuc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgICB9KTtcblxuICAgIC8vIFR1dG9yaWFsIGRvY2tcbiAgICBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXR1dG9yaWFsLW5leHQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5nYW1lLmFkdmFuY2VUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10dXRvcmlhbC1za2lwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuZ2FtZS5za2lwVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIENhbGlicmF0aW9uIGNvbnRyb2xzXG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jYWxpYi1jbG9zZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5nYW1lLmNsb3NlQ2FsaWJyYXRpb24oKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IG9uU2xpZGVySW5wdXQgPSAoKSA9PiB7XG4gICAgICBjb25zdCBmcmVxID0gcGFyc2VGbG9hdCh0aGlzLnNsaWRlckZyZXEudmFsdWUpO1xuICAgICAgY29uc3QgcGhhc2UgPSBwYXJzZUZsb2F0KHRoaXMuc2xpZGVyUGhhc2UudmFsdWUpO1xuICAgICAgdGhpcy5nYW1lLnVwZGF0ZUNhbGlicmF0aW9uQ29udHJvbHMoZnJlcSwgcGhhc2UpO1xuICAgICAgdGhpcy5zeW5jQ2FsaWJyYXRpb25OdW1iZXJzKCk7XG4gICAgfTtcbiAgICB0aGlzLnNsaWRlckZyZXEuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCBvblNsaWRlcklucHV0KTtcbiAgICB0aGlzLnNsaWRlclBoYXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0Jywgb25TbGlkZXJJbnB1dCk7XG5cbiAgICAvLyBDb25jZXB0IG1vZGFsXG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jb25jZXB0LWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmdhbWUuY2xvc2VDb25jZXB0KCk7XG4gICAgfSk7XG4gICAgYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jb25jZXB0LWNvbnRpbnVlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmdhbWUuY2xvc2VDb25jZXB0KCk7XG4gICAgfSk7XG5cbiAgICAvLyBBdGxhcyBtb2RhbFxuICAgIGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tYXRsYXMtY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2FtZS5vcGVuQXRsYXMoZmFsc2UpO1xuICAgIH0pO1xuICAgIGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCd0YWItZGlzY292ZXJpZXMnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuYWN0aXZlQXRsYXNUYWIgPSAnZGlzY292ZXJpZXMnO1xuICAgICAgdGhpcy5yZW5kZXJBdGxhc0NvbnRlbnQoKTtcbiAgICB9KTtcbiAgICBieUlkPEhUTUxCdXR0b25FbGVtZW50PigndGFiLWdsb3NzYXJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmFjdGl2ZUF0bGFzVGFiID0gJ2dsb3NzYXJ5JztcbiAgICAgIHRoaXMucmVuZGVyQXRsYXNDb250ZW50KCk7XG4gICAgfSk7XG5cbiAgICAvLyBHYW1lIG92ZXIgYnV0dG9uc1xuICAgIGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcGxheS1hZ2FpbicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmdhbWUuc3RhcnRNaXNzaW9uKHRydWUpO1xuICAgIH0pO1xuICAgIGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tdmlldy1hdGxhcy1lbmQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aXZlQXRsYXNUYWIgPSAnZGlzY292ZXJpZXMnO1xuICAgICAgdGhpcy5nYW1lLm9wZW5BdGxhcyh0cnVlKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU291bmQ6IE9GRicgOiAnU291bmQ6IE9OJztcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLmdhbWUuYWN0aXZlQ2FsaWJyYXRpb24pIHRoaXMuZ2FtZS5jbG9zZUNhbGlicmF0aW9uKCk7XG4gICAgICAgIGVsc2UgaWYgKHRoaXMuZ2FtZS5jb25jZXB0TW9kYWxQaWxsYXIpIHRoaXMuZ2FtZS5jbG9zZUNvbmNlcHQoKTtcbiAgICAgICAgZWxzZSBpZiAodGhpcy5nYW1lLmF0bGFzT3BlbikgdGhpcy5nYW1lLm9wZW5BdGxhcyhmYWxzZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQXJyb3cga2V5cyBudWRnZSBjYWxpYnJhdGlvbiBzbGlkZXJzIHNtb290aGx5XG4gICAgICBpZiAodGhpcy5nYW1lLmFjdGl2ZUNhbGlicmF0aW9uICYmICF0aGlzLmdhbWUuYWN0aXZlQ2FsaWJyYXRpb24ubG9ja2VkKSB7XG4gICAgICAgIGNvbnN0IHMgPSB0aGlzLmdhbWUuYWN0aXZlQ2FsaWJyYXRpb247XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdhJyB8fCBlLmtleSA9PT0gJ0EnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZ2FtZS51cGRhdGVDYWxpYnJhdGlvbkNvbnRyb2xzKHMucGxheWVyRnJlcSAtIDAuMDgsIHMucGxheWVyUGhhc2UpO1xuICAgICAgICAgIHRoaXMuc3luY0NhbGlicmF0aW9uQ29udHJvbHNGcm9tU2Vzc2lvbigpO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZ2FtZS51cGRhdGVDYWxpYnJhdGlvbkNvbnRyb2xzKHMucGxheWVyRnJlcSArIDAuMDgsIHMucGxheWVyUGhhc2UpO1xuICAgICAgICAgIHRoaXMuc3luY0NhbGlicmF0aW9uQ29udHJvbHNGcm9tU2Vzc2lvbigpO1xuICAgICAgICB9IGVsc2UgaWYgKCFzLnNpbmdsZUF4aXMgJiYgKGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkgPT09ICd3JyB8fCBlLmtleSA9PT0gJ1cnKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmdhbWUudXBkYXRlQ2FsaWJyYXRpb25Db250cm9scyhzLnBsYXllckZyZXEsIHMucGxheWVyUGhhc2UgKyAzKTtcbiAgICAgICAgICB0aGlzLnN5bmNDYWxpYnJhdGlvbkNvbnRyb2xzRnJvbVNlc3Npb24oKTtcbiAgICAgICAgfSBlbHNlIGlmICghcy5zaW5nbGVBeGlzICYmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdzJyB8fCBlLmtleSA9PT0gJ1MnKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmdhbWUudXBkYXRlQ2FsaWJyYXRpb25Db250cm9scyhzLnBsYXllckZyZXEsIHMucGxheWVyUGhhc2UgLSAzKTtcbiAgICAgICAgICB0aGlzLnN5bmNDYWxpYnJhdGlvbkNvbnRyb2xzRnJvbVNlc3Npb24oKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIE51bWJlciBrZXlzIDEtNCBpbnRlcmFjdCB3aXRoIGNvbnNvbGVzIGRpcmVjdGx5XG4gICAgICBpZiAodGhpcy5nYW1lLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmdhbWUuY29uY2VwdE1vZGFsUGlsbGFyICYmICF0aGlzLmdhbWUuYXRsYXNPcGVuKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IHBhcnNlSW50KGUua2V5LCAxMCkgLSAxO1xuICAgICAgICBpZiAoaWR4ID49IDAgJiYgaWR4IDwgUElMTEFSX09SREVSLmxlbmd0aCkge1xuICAgICAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuZ2FtZS5oYW5kbGVQYW5lbEludGVyYWN0KFBJTExBUl9PUkRFUltpZHhdKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gV2luZG93IHJlc2l6ZVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJmaWVsZC5yZXNpemUoKTtcbiAgICAgIHRoaXMuY2FsaWJSZW5kZXJlci5yZXNpemUoKTtcbiAgICAgIGZvciAoY29uc3QgciBvZiB0aGlzLmNvbnNvbGVSZW5kZXJlcnMudmFsdWVzKCkpIHtcbiAgICAgICAgci5yZXNpemUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEdhbWUgZXZlbnRzXG4gICAgdGhpcy5nYW1lLm9uKCdzdGF0ZUNoYW5nZWQnLCAoKSA9PiB0aGlzLnN5bmNVSSgpKTtcbiAgICB0aGlzLmdhbWUub24oJ2NhbGlicmF0aW9uTG9ja2VkJywgKHBpbGxhcklkLCBib251cykgPT4ge1xuICAgICAgY29uc3QgY2ZnID0gUElMTEFSU1twaWxsYXJJZF07XG4gICAgICB0aGlzLnNob3dUb2FzdChgXHUyNzEzICR7Y2ZnLm5hbWV9IFN5bmNocm9uaXplZCEgKyR7Ym9udXN9JSBBdGxhcyBEYXRhYCk7XG4gICAgfSk7XG4gICAgdGhpcy5nYW1lLm9uKCdkaXNjb3ZlcnlVbmxvY2tlZCcsIChwaWxsYXJJZCwgdGllcikgPT4ge1xuICAgICAgY29uc3QgY2ZnID0gUElMTEFSU1twaWxsYXJJZF07XG4gICAgICBjb25zdCBlbnRyeSA9IGNmZy5lbnRyaWVzW3RpZXIgLSAxXTtcbiAgICAgIGlmIChlbnRyeSkge1xuICAgICAgICB0aGlzLnNob3dUb2FzdChgXHUyNjA1IE5ldyBBdGxhcyBFbnRyeTogJHtlbnRyeS50aXRsZX1gKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RCYW5uZXIudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZW91dCk7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB0aGlzLnRvYXN0VGltZW91dCA9IG51bGw7XG4gICAgfSwgMzIwMCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNDYWxpYnJhdGlvbkNvbnRyb2xzRnJvbVNlc3Npb24oKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuZ2FtZS5hY3RpdmVDYWxpYnJhdGlvbjtcbiAgICBpZiAoIXMpIHJldHVybjtcbiAgICB0aGlzLnNsaWRlckZyZXEudmFsdWUgPSBzLnBsYXllckZyZXEudG9GaXhlZCgyKTtcbiAgICB0aGlzLnNsaWRlclBoYXNlLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQocy5wbGF5ZXJQaGFzZSkpO1xuICAgIHRoaXMuc3luY0NhbGlicmF0aW9uTnVtYmVycygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQ2FsaWJyYXRpb25OdW1iZXJzKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLmdhbWUuYWN0aXZlQ2FsaWJyYXRpb247XG4gICAgaWYgKCFzKSByZXR1cm47XG4gICAgdGhpcy52YWxGcmVxLnRleHRDb250ZW50ID0gYCR7cy5wbGF5ZXJGcmVxLnRvRml4ZWQoMil9IEh6YDtcbiAgICB0aGlzLnZhbFBoYXNlLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCgocy5wbGF5ZXJQaGFzZSAvIDEwMCkgKiAzNjApfVx1MDBCMGA7XG4gICAgdGhpcy5jYWxpYk1hdGNoRmlsbC5zdHlsZS53aWR0aCA9IGAke3MubWF0Y2hQZXJjZW50fSVgO1xuICAgIHRoaXMuY2FsaWJNYXRjaFBjdC50ZXh0Q29udGVudCA9IGAke3MubWF0Y2hQZXJjZW50fSVgO1xuICAgIHRoaXMuY2FsaWJNYXRjaFBjdC5zdHlsZS5jb2xvciA9XG4gICAgICBzLm1hdGNoUGVyY2VudCA+PSA5MSA/ICcjMzRkMzk5JyA6IHMubWF0Y2hQZXJjZW50ID49IDcwID8gJyNmZGUwNDcnIDogJyNmOGZhZmMnO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVUkoKTogdm9pZCB7XG4gICAgLy8gTXV0ZSBidXR0b25cbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPRkYnIDogJ1NvdW5kOiBPTic7XG4gICAgdGhpcy5idG5NdXRlLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKG11dGVkKSk7XG5cbiAgICAvLyBPdmVybGF5cyB2aXNpYmlsaXR5XG4gICAgY29uc3QgYW55TW9kYWxPcGVuID1cbiAgICAgIHRoaXMuZ2FtZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fFxuICAgICAgQm9vbGVhbih0aGlzLmdhbWUuYWN0aXZlQ2FsaWJyYXRpb24pIHx8XG4gICAgICBCb29sZWFuKHRoaXMuZ2FtZS5jb25jZXB0TW9kYWxQaWxsYXIpIHx8XG4gICAgICB0aGlzLmdhbWUuYXRsYXNPcGVuO1xuICAgIGNvbnN0IGFwcFNoZWxsID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLmFwcC1zaGVsbCcpO1xuICAgIGFwcFNoZWxsPy5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4tb24tdGl0bGUnLCBhbnlNb2RhbE9wZW4pO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuZ2FtZS5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuZ2FtZS5zY3JlZW4gIT09ICdnYW1lb3ZlcicgfHwgdGhpcy5nYW1lLmF0bGFzT3Blbik7XG5cbiAgICAvLyBUdXRvcmlhbCBkb2NrICYgaGlnaGxpZ2h0XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLnR1dG9yaWFsLWhpZ2hsaWdodCcpLmZvckVhY2goKGVsKSA9PiBlbC5jbGFzc0xpc3QucmVtb3ZlKCd0dXRvcmlhbC1oaWdobGlnaHQnKSk7XG4gICAgY29uc3Qgc2hvd1R1dG9yaWFsID0gdGhpcy5nYW1lLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuZ2FtZS50dXRvcmlhbEFjdGl2ZSAmJiAhdGhpcy5nYW1lLmFjdGl2ZUNhbGlicmF0aW9uO1xuICAgIHRoaXMudHV0b3JpYWxEb2NrLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93VHV0b3JpYWwpO1xuICAgIGlmIChzaG93VHV0b3JpYWwpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLmdhbWUudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgICAgaWYgKHN0ZXApIHtcbiAgICAgICAgYnlJZDxIVE1MRWxlbWVudD4oJ3R1dG9yaWFsLXN0ZXAtYmFkZ2UnKS50ZXh0Q29udGVudCA9XG4gICAgICAgICAgYFRVVE9SSUFMIFx1MjAyMiBTVEVQICR7dGhpcy5nYW1lLnR1dG9yaWFsU3RlcEluZGV4ICsgMX0gT0YgJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICAgICAgYnlJZDxIVE1MRWxlbWVudD4oJ3R1dG9yaWFsLXRpdGxlJykudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgICAgICBieUlkPEhUTUxFbGVtZW50PigndHV0b3JpYWwtYm9keScpLnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgICAgICBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXR1dG9yaWFsLW5leHQnKS50ZXh0Q29udGVudCA9IHN0ZXAuYWN0aW9uTGFiZWw7XG4gICAgICAgIGlmIChzdGVwLmhpZ2hsaWdodFNlbGVjdG9yKSB7XG4gICAgICAgICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvcihzdGVwLmhpZ2hsaWdodFNlbGVjdG9yKT8uY2xhc3NMaXN0LmFkZCgndHV0b3JpYWwtaGlnaGxpZ2h0Jyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDYWxpYnJhdGlvbiBtb2RhbFxuICAgIGNvbnN0IGNhbGliID0gdGhpcy5nYW1lLmFjdGl2ZUNhbGlicmF0aW9uO1xuICAgIHRoaXMuY2FsaWJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFjYWxpYik7XG4gICAgaWYgKGNhbGliKSB7XG4gICAgICBjb25zdCBjZmcgPSBQSUxMQVJTW2NhbGliLnBpbGxhcklkXTtcbiAgICAgIGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjYWxpYi1raWNrZXInKS50ZXh0Q29udGVudCA9IGAke2NmZy5uYW1lLnRvVXBwZXJDYXNlKCl9IFx1MjAyMiBDQUxJQlJBVElPTmA7XG4gICAgICBieUlkPEhUTUxFbGVtZW50PignY2FsaWItdGl0bGUnKS50ZXh0Q29udGVudCA9IGNhbGliLmlzVHV0b3JpYWxcbiAgICAgICAgPyAnVHV0b3JpYWw6IEFsaWduIHRoZSBXYXZlZm9ybXMnXG4gICAgICAgIDogYFJlc3RvcmUgJHtjZmcuc2hvcnROYW1lfSBTaWduYWwgTG9ja2A7XG4gICAgICBieUlkPEhUTUxFbGVtZW50PignY2FsaWItaGludCcpLnRleHRDb250ZW50ID0gY2FsaWIuaXNUdXRvcmlhbFxuICAgICAgICA/ICdEcmFnIHRoZSBGcmVxdWVuY3kgc2xpZGVyIChvciB1c2UgTGVmdC9SaWdodCBhcnJvd3MpIHVudGlsIHlvdXIgZ2xvd2luZyB3YXZlIG1hdGNoZXMgdGhlIGRhc2hlZCBjb3NtaWMgd2F2ZSEnXG4gICAgICAgIDogY2ZnLmNhbGlicmF0aW9uSGludDtcbiAgICAgIGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjYWxpYi13YXZlLWxlZ2VuZCcpLnN0eWxlLmNvbG9yID0gY2ZnLmFjY2VudEhleDtcbiAgICAgIHRoaXMuY2FsaWJQaGFzZUdyb3VwLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGNhbGliLnNpbmdsZUF4aXMpO1xuICAgICAgdGhpcy5zeW5jQ2FsaWJyYXRpb25Db250cm9sc0Zyb21TZXNzaW9uKCk7XG4gICAgICB0aGlzLmNhbGliUmVuZGVyZXIucmVzaXplKCk7XG4gICAgfVxuXG4gICAgLy8gQ29uY2VwdCBtb2RhbFxuICAgIGNvbnN0IGNvbmNlcHRJZCA9IHRoaXMuZ2FtZS5jb25jZXB0TW9kYWxQaWxsYXI7XG4gICAgdGhpcy5jb25jZXB0T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhY29uY2VwdElkKTtcbiAgICBpZiAoY29uY2VwdElkKSB7XG4gICAgICBjb25zdCBjZmcgPSBQSUxMQVJTW2NvbmNlcHRJZF07XG4gICAgICBieUlkPEhUTUxFbGVtZW50PignY29uY2VwdC1raWNrZXInKS50ZXh0Q29udGVudCA9IGAke2NmZy5uYW1lLnRvVXBwZXJDYXNlKCl9IFx1MjAyMiBTQ0lFTkNFIEJSSUVGYDtcbiAgICAgIGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjb25jZXB0LXRpdGxlJykudGV4dENvbnRlbnQgPSBjZmcuY29uY2VwdFRpdGxlO1xuICAgICAgYnlJZDxIVE1MRWxlbWVudD4oJ2NvbmNlcHQtc3VtbWFyeScpLnRleHRDb250ZW50ID0gY2ZnLmNvbmNlcHRTdW1tYXJ5O1xuICAgICAgYnlJZDxIVE1MRWxlbWVudD4oJ2NvbmNlcHQtYW5hbG9neScpLnRleHRDb250ZW50ID0gY2ZnLmNvbmNlcHRBbmFsb2d5O1xuICAgICAgYnlJZDxIVE1MRWxlbWVudD4oJ2NvbmNlcHQtaG93JykudGV4dENvbnRlbnQgPSBjZmcuY29uY2VwdEhvd0l0V29ya3M7XG4gICAgICBieUlkPEhUTUxFbGVtZW50PignY29uY2VwdC10b29sJykudGV4dENvbnRlbnQgPSBjZmcucmVhbFdvcmxkVG9vbDtcbiAgICB9XG5cbiAgICAvLyBBdGxhcyBtb2RhbFxuICAgIHRoaXMuYXRsYXNPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF0aGlzLmdhbWUuYXRsYXNPcGVuKTtcbiAgICBpZiAodGhpcy5nYW1lLmF0bGFzT3Blbikge1xuICAgICAgdGhpcy5yZW5kZXJBdGxhc0NvbnRlbnQoKTtcbiAgICB9XG5cbiAgICAvLyBHYW1lb3ZlciBtb2RhbFxuICAgIGlmICh0aGlzLmdhbWUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnJlbmRlckdhbWVPdmVyU3VtbWFyeSgpO1xuICAgIH1cblxuICAgIC8vIER5bmFtaWMgSFVEICYgQ29uc29sZSBjYXJkc1xuICAgIHRoaXMudXBkYXRlTGl2ZUh1ZEFuZENhcmRzKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUxpdmVIdWRBbmRDYXJkcygpOiB2b2lkIHtcbiAgICAvLyBUaW1lclxuICAgIHRoaXMudGltZXJWYWx1ZS50ZXh0Q29udGVudCA9IGZvcm1hdENsb2NrKHRoaXMuZ2FtZS50aW1lUmVtYWluaW5nKTtcbiAgICB0aGlzLnRpbWVyUGlsbC5jbGFzc0xpc3QudG9nZ2xlKCdsb3ctdGltZScsIHRoaXMuZ2FtZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmdhbWUudGltZVJlbWFpbmluZyA8PSAzMCk7XG4gICAgdGhpcy50aW1lclBpbGwuY2xhc3NMaXN0LnRvZ2dsZSgncGF1c2VkJywgdGhpcy5nYW1lLmlzVGltZXJQYXVzZWQpO1xuICAgIGlmICh0aGlzLmdhbWUucGF1c2VSZWFzb24pIHtcbiAgICAgIHRoaXMucGF1c2VUYWcuc3R5bGUuZGlzcGxheSA9ICdpbmxpbmUtYmxvY2snO1xuICAgICAgdGhpcy5wYXVzZVRhZy50ZXh0Q29udGVudCA9IGBQQVVTRUQgXHUyMDIyICR7dGhpcy5nYW1lLnBhdXNlUmVhc29uLnRvVXBwZXJDYXNlKCl9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wYXVzZVRhZy5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIH1cblxuICAgIC8vIE92ZXJhbGwgQXRsYXMgU3ludGhlc2lzXG4gICAgY29uc3Qgc3ludGggPSBNYXRoLnJvdW5kKHRoaXMuZ2FtZS5zeW50aGVzaXMpO1xuICAgIHRoaXMuc3ludGhlc2lzUGN0LnRleHRDb250ZW50ID0gYCR7c3ludGh9JWA7XG4gICAgdGhpcy5zeW50aGVzaXNGaWxsLnN0eWxlLndpZHRoID0gYCR7c3ludGh9JWA7XG4gICAgdGhpcy5zeW50aGVzaXNBcmlhLnNldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW5vdycsIFN0cmluZyhzeW50aCkpO1xuXG4gICAgLy8gQ29uc29sZSBjYXJkc1xuICAgIGZvciAoY29uc3QgaWQgb2YgUElMTEFSX09SREVSKSB7XG4gICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2FtZS5waWxsYXJzW2lkXTtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLmNvbnNvbGVHcmlkLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS1waWxsYXI9XCIke2lkfVwiXWApO1xuICAgICAgaWYgKCFjYXJkKSBjb250aW51ZTtcblxuICAgICAgY2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdkcmlmdGluZycsIHN0YXRlLnN0YXR1cyA9PT0gJ2RyaWZ0aW5nJyk7XG4gICAgICBjYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2NvbXBsZXRlJywgc3RhdGUuc3RhdHVzID09PSAnY29tcGxldGUnKTtcblxuICAgICAgY29uc3QgYmFkZ2UgPSBjYXJkLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCdbZGF0YS1yb2xlPVwic3RhdHVzXCJdJyk7XG4gICAgICBpZiAoYmFkZ2UpIHtcbiAgICAgICAgYmFkZ2UuY2xhc3NOYW1lID0gYHN0YXR1cy1iYWRnZSAke3N0YXRlLnN0YXR1c31gO1xuICAgICAgICBiYWRnZS50ZXh0Q29udGVudCA9XG4gICAgICAgICAgc3RhdGUuc3RhdHVzID09PSAnY29tcGxldGUnXG4gICAgICAgICAgICA/ICdTWU5USEVTSVpFRCdcbiAgICAgICAgICAgIDogc3RhdGUuc3RhdHVzID09PSAnZHJpZnRpbmcnXG4gICAgICAgICAgICAgID8gJ0RSSUZUIEFMRVJUJ1xuICAgICAgICAgICAgICA6ICdJTiBTWU5DJztcbiAgICAgIH1cblxuICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChzdGF0ZS5wcm9ncmVzcyk7XG4gICAgICBjb25zdCBwY3RFbCA9IGNhcmQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLXJvbGU9XCJwY3RcIl0nKTtcbiAgICAgIGlmIChwY3RFbCkgcGN0RWwudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG5cbiAgICAgIGNvbnN0IGZpbGxFbCA9IGNhcmQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLXJvbGU9XCJmaWxsXCJdJyk7XG4gICAgICBpZiAoZmlsbEVsKSBmaWxsRWwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG5cbiAgICAgIGNvbnN0IHBpcHMgPSBjYXJkLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcudGllci1waXAnKTtcbiAgICAgIHBpcHMuZm9yRWFjaCgocGlwKSA9PiB7XG4gICAgICAgIGNvbnN0IHRpZXJOdW0gPSBwYXJzZUludChwaXAuZGF0YXNldC50aWVyIHx8ICcwJywgMTApO1xuICAgICAgICBwaXAuY2xhc3NMaXN0LnRvZ2dsZSgndW5sb2NrZWQnLCBzdGF0ZS51bmxvY2tlZFRpZXIgPj0gdGllck51bSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckF0bGFzQ29udGVudCgpOiB2b2lkIHtcbiAgICBjb25zdCB0YWJEaXNjID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ3RhYi1kaXNjb3ZlcmllcycpO1xuICAgIGNvbnN0IHRhYkdsb3MgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PigndGFiLWdsb3NzYXJ5Jyk7XG4gICAgdGFiRGlzYy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLmFjdGl2ZUF0bGFzVGFiID09PSAnZGlzY292ZXJpZXMnKTtcbiAgICB0YWJHbG9zLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuYWN0aXZlQXRsYXNUYWIgPT09ICdnbG9zc2FyeScpO1xuICAgIHRhYkRpc2Muc2V0QXR0cmlidXRlKCdhcmlhLXNlbGVjdGVkJywgU3RyaW5nKHRoaXMuYWN0aXZlQXRsYXNUYWIgPT09ICdkaXNjb3ZlcmllcycpKTtcbiAgICB0YWJHbG9zLnNldEF0dHJpYnV0ZSgnYXJpYS1zZWxlY3RlZCcsIFN0cmluZyh0aGlzLmFjdGl2ZUF0bGFzVGFiID09PSAnZ2xvc3NhcnknKSk7XG5cbiAgICBjb25zdCBjb250YWluZXIgPSBieUlkPEhUTUxFbGVtZW50PignYXRsYXMtY29udGVudCcpO1xuICAgIGNvbnRhaW5lci5pbm5lckhUTUwgPSAnJztcblxuICAgIGlmICh0aGlzLmFjdGl2ZUF0bGFzVGFiID09PSAnZGlzY292ZXJpZXMnKSB7XG4gICAgICBmb3IgKGNvbnN0IGlkIG9mIFBJTExBUl9PUkRFUikge1xuICAgICAgICBjb25zdCBjZmcgPSBQSUxMQVJTW2lkXTtcbiAgICAgICAgY29uc3Qgc3QgPSB0aGlzLmdhbWUucGlsbGFyc1tpZF07XG4gICAgICAgIGNvbnN0IHNlYyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBzZWMuY2xhc3NOYW1lID0gJ2F0bGFzLXBpbGxhci1zZWN0aW9uJztcbiAgICAgICAgc2VjLnN0eWxlLmJvcmRlckxlZnQgPSBgM3B4IHNvbGlkICR7Y2ZnLmFjY2VudEhleH1gO1xuXG4gICAgICAgIGNvbnN0IGVudHJpZXNIdG1sID0gY2ZnLmVudHJpZXNcbiAgICAgICAgICAubWFwKChlKSA9PiB7XG4gICAgICAgICAgICBjb25zdCB1bmxvY2tlZCA9IHN0LnVubG9ja2VkVGllciA+PSBlLnRpZXI7XG4gICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXRsYXMtZW50cnktaXRlbSAke3VubG9ja2VkID8gJ3VubG9ja2VkJyA6ICdsb2NrZWQnfVwiIHN0eWxlPVwiJHt1bmxvY2tlZCA/IGBib3JkZXItbGVmdC1jb2xvcjoke2NmZy5hY2NlbnRIZXh9O2AgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICA8c3Ryb25nPiR7dW5sb2NrZWQgPyAnXHUyNjA1JyA6ICdcdUQ4M0RcdUREMTInfSBUaWVyICR7ZS50aWVyfTogJHt1bmxvY2tlZCA/IGUudGl0bGUgOiBgTG9ja2VkIChSZWFjaCAke2UudGhyZXNob2xkfSUgb24gJHtjZmcuc2hvcnROYW1lfSlgfTwvc3Ryb25nPlxuICAgICAgICAgICAgICAgICR7dW5sb2NrZWQgPyBgPGRpdj4ke2UuZmluZGluZ308L2Rpdj48ZGl2IHN0eWxlPVwiY29sb3I6Izk0YTNiODsgZm9udC1zaXplOjEycHg7IG1hcmdpbi10b3A6MnB4O1wiPkV2aWRlbmNlOiAke2UuZXZpZGVuY2V9PC9kaXY+YCA6ICcnfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIGA7XG4gICAgICAgICAgfSlcbiAgICAgICAgICAuam9pbignJyk7XG5cbiAgICAgICAgc2VjLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4OyBqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjsgYWxpZ24taXRlbXM6Y2VudGVyO1wiPlxuICAgICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOiR7Y2ZnLmFjY2VudEhleH07IGZvbnQtc2l6ZToxNXB4O1wiPiR7Y2ZnLm5hbWV9PC9zdHJvbmc+XG4gICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7IGZvbnQtc2l6ZToxMnB4OyBjb2xvcjojY2JkNWUxO1wiPiR7TWF0aC5yb3VuZChzdC5wcm9ncmVzcyl9JSBcdTIwMjIgJHtzdC51bmxvY2tlZFRpZXJ9LzMgRW50cmllczwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke2VudHJpZXNIdG1sfVxuICAgICAgICBgO1xuICAgICAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQoc2VjKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgZm9yIChjb25zdCBpdGVtIG9mIEdMT1NTQVJZX1RFUk1TKSB7XG4gICAgICAgIGNvbnN0IGFjY2VudCA9IGl0ZW0ucGlsbGFySWQgPT09ICdnZW5lcmFsJyA/ICcjMzhiZGY4JyA6IFBJTExBUlNbaXRlbS5waWxsYXJJZF0uYWNjZW50SGV4O1xuICAgICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgcm93LmNsYXNzTmFtZSA9ICdhdGxhcy1lbnRyeS1pdGVtIHVubG9ja2VkJztcbiAgICAgICAgcm93LnN0eWxlLmJvcmRlckxlZnRDb2xvciA9IGFjY2VudDtcbiAgICAgICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiY29sb3I6JHthY2NlbnR9OyBmb250LXNpemU6MTRweDtcIj4ke2l0ZW0udGVybX08L3N0cm9uZz5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDozcHg7XCI+JHtpdGVtLnNpbXBsZURlZn08L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiY29sb3I6Izk0YTNiODsgZm9udC1zaXplOjEycHg7IG1hcmdpbi10b3A6M3B4O1wiPlJlYWwtd29ybGQgYXN0cm9ub215OiAke2l0ZW0ucmVhbFdvcmxkRXhhbXBsZX08L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgICAgY29udGFpbmVyLmFwcGVuZENoaWxkKHJvdyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lT3ZlclN1bW1hcnkoKTogdm9pZCB7XG4gICAgY29uc3Qgd29uID0gdGhpcy5nYW1lLndvbjtcbiAgICBieUlkPEhUTUxFbGVtZW50PignZ2FtZW92ZXIta2lja2VyJykudGV4dENvbnRlbnQgPSB3b25cbiAgICAgID8gJ0dSQU5EIENBUFNUT05FIENPTVBMRVRFJ1xuICAgICAgOiAnT0JTRVJWQVRJT04gV0lORE9XIENMT1NFRCc7XG4gICAgYnlJZDxIVE1MRWxlbWVudD4oJ2dhbWVvdmVyLXRpdGxlJykudGV4dENvbnRlbnQgPSB3b25cbiAgICAgID8gJ0F0bGFzIG9mIHRoZSBPYnNlcnZhYmxlIFVuaXZlcnNlIENvbXBpbGVkISdcbiAgICAgIDogJ01pc3Npb24gVGltZXIgRXhwaXJlZCc7XG4gICAgYnlJZDxIVE1MRWxlbWVudD4oJ2dhbWVvdmVyLXN1YnRpdGxlJykudGV4dENvbnRlbnQgPSB3b25cbiAgICAgID8gJ091dHN0YW5kaW5nIHdvcmssIENoaWVmIENvc21vbG9naXN0ISBZb3Ugc3luY2hyb25pemVkIGFsbCBmb3VyIG11bHRpLW1lc3NlbmdlciBwaWxsYXJzIGFuZCB1bmlmaWVkIG91ciBjb3NtaWMgYXJjaGl2ZS4nXG4gICAgICA6IGBZb3VyIG9ic2VydmF0b3J5IHJlYWNoZWQgJHtNYXRoLnJvdW5kKHRoaXMuZ2FtZS5zeW50aGVzaXMpfSUgQXRsYXMgU3ludGhlc2lzLiBDYWxpYnJhdGUgZHJpZnRpbmcgY29uc29sZXMgcXVpY2tseSB0byBsb2NrIGluIGJvbnVzIGRhdGEgYnVyc3RzIGFuZCBjb21wbGV0ZSB0aGUgQXRsYXMhYDtcblxuICAgIGNvbnN0IHVubG9ja2VkVG90YWwgPSBQSUxMQVJfT1JERVIucmVkdWNlKChhY2MsIGlkKSA9PiBhY2MgKyB0aGlzLmdhbWUucGlsbGFyc1tpZF0udW5sb2NrZWRUaWVyLCAwKTtcbiAgICBieUlkPEhUTUxFbGVtZW50PignZ2FtZW92ZXItc3RhdHMnKS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbGFyLWNoaXBcIj5cbiAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOiMzOGJkZjg7XCI+QXRsYXMgU3ludGhlc2lzPC9zdHJvbmc+XG4gICAgICAgICR7TWF0aC5yb3VuZCh0aGlzLmdhbWUuc3ludGhlc2lzKX0lIENvbXBsZXRlXG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1waWxsYXItY2hpcFwiPlxuICAgICAgICA8c3Ryb25nIHN0eWxlPVwiY29sb3I6IzZlZTdiNztcIj5DYWxpYnJhdGlvbnMgTG9ja2VkPC9zdHJvbmc+XG4gICAgICAgICR7dGhpcy5nYW1lLmNhbGlicmF0aW9uc0NvbXBsZXRlZH0gU2lnbmFsIExvY2tzXG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1waWxsYXItY2hpcFwiPlxuICAgICAgICA8c3Ryb25nIHN0eWxlPVwiY29sb3I6I2ZkZTY4YTtcIj5UaW1lIFJlbWFpbmluZzwvc3Ryb25nPlxuICAgICAgICAke2Zvcm1hdENsb2NrKHRoaXMuZ2FtZS50aW1lUmVtYWluaW5nKX1cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXBpbGxhci1jaGlwXCI+XG4gICAgICAgIDxzdHJvbmcgc3R5bGU9XCJjb2xvcjojZGRkNmZlO1wiPkF0bGFzIEVudHJpZXMgTG9nZ2VkPC9zdHJvbmc+XG4gICAgICAgICR7dW5sb2NrZWRUb3RhbH0gLyAxMiBEaXNjb3Zlcmllc1xuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IHN1bW1hcnlMaXN0ID0gYnlJZDxIVE1MRWxlbWVudD4oJ2dhbWVvdmVyLWF0bGFzLXN1bW1hcnknKTtcbiAgICBzdW1tYXJ5TGlzdC5pbm5lckhUTUwgPSBQSUxMQVJfT1JERVIubWFwKChpZCkgPT4ge1xuICAgICAgY29uc3QgY2ZnID0gUElMTEFSU1tpZF07XG4gICAgICBjb25zdCBzdCA9IHRoaXMuZ2FtZS5waWxsYXJzW2lkXTtcbiAgICAgIGNvbnN0IGxhdGVzdCA9IHN0LnVubG9ja2VkVGllciA+IDAgPyBjZmcuZW50cmllc1tzdC51bmxvY2tlZFRpZXIgLSAxXS50aXRsZSA6ICdObyBlbnRyaWVzIGxvZ2dlZCB5ZXQnO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImF0bGFzLWVudHJ5LWl0ZW0gdW5sb2NrZWRcIiBzdHlsZT1cImJvcmRlci1sZWZ0LWNvbG9yOiR7Y2ZnLmFjY2VudEhleH07XCI+XG4gICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOiR7Y2ZnLmFjY2VudEhleH07XCI+JHtjZmcubmFtZX0gKCR7TWF0aC5yb3VuZChzdC5wcm9ncmVzcyl9JSk8L3N0cm9uZz5cbiAgICAgICAgICA8ZGl2PkxhdGVzdCBEaXNjb3Zlcnk6ICR7bGF0ZXN0fTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFwcCA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBhcHAuZ2FtZS5nZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcFNpemUgPSAxIC8gNjA7XG4gICAgICAgIGxldCByZW0gPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICAgICAgd2hpbGUgKHJlbSA+IDApIHtcbiAgICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXBTaXplLCByZW0pO1xuICAgICAgICAgIGFwcC5nYW1lLnN0ZXAoZHQpO1xuICAgICAgICAgIHJlbSAtPSBkdDtcbiAgICAgICAgfVxuICAgICAgICBhcHAuc3luY1VJKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIGFwcC5nYW1lLm1hbnVhbFBhdXNlZCA9IHRydWU7XG4gICAgICAgIGFwcC5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIGFwcC5nYW1lLm1hbnVhbFBhdXNlZCA9IGZhbHNlO1xuICAgICAgICBhcHAuc3luY1VJKCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRNaXNzaW9uKHNraXBUdXRvcmlhbCA9IGZhbHNlKSB7XG4gICAgICAgIGFwcC5nYW1lLnN0YXJ0TWlzc2lvbihza2lwVHV0b3JpYWwpO1xuICAgICAgfSxcbiAgICAgIHRyaWdnZXJEcmlmdChwaWxsYXJJZDogUGlsbGFySWQpIHtcbiAgICAgICAgYXBwLmdhbWUudHJpZ2dlckRyaWZ0KHBpbGxhcklkKTtcbiAgICAgIH0sXG4gICAgICBvcGVuQ2FsaWJyYXRpb24ocGlsbGFySWQ6IFBpbGxhcklkKSB7XG4gICAgICAgIGFwcC5nYW1lLm9wZW5DYWxpYnJhdGlvbihwaWxsYXJJZCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIGF1dG9Mb2NrQ2FsaWJyYXRpb24oKSB7XG4gICAgICAgIGFwcC5nYW1lLmF1dG9Mb2NrQ2FsaWJyYXRpb24oKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwKTtcbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gbm93O1xuXG4gICAgdGhpcy5nYW1lLnN0ZXAoZHQpO1xuICAgIHRoaXMudXBkYXRlTGl2ZUh1ZEFuZENhcmRzKCk7XG5cbiAgICBjb25zdCB0ID0gdGhpcy5nYW1lLmdldEVsYXBzZWRSZWFsKCk7XG4gICAgdGhpcy5zdGFyZmllbGQucmVuZGVyKHQpO1xuXG4gICAgZm9yIChjb25zdCBpZCBvZiBQSUxMQVJfT1JERVIpIHtcbiAgICAgIHRoaXMuY29uc29sZVJlbmRlcmVycy5nZXQoaWQpPy5yZW5kZXIodCwgdGhpcy5nYW1lLnBpbGxhcnNbaWRdKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5nYW1lLmFjdGl2ZUNhbGlicmF0aW9uKSB7XG4gICAgICB0aGlzLmNhbGliUmVuZGVyZXIucmVuZGVyKHQsIHRoaXMuZ2FtZS5hY3RpdmVDYWxpYnJhdGlvbik7XG4gICAgICB0aGlzLnN5bmNDYWxpYnJhdGlvbk51bWJlcnMoKTtcbiAgICB9XG5cbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHVibGljIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cblxuZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgdm9pZCBkb2N1bWVudC5mb250cz8ucmVhZHkuY2F0Y2goKCkgPT4ge30pO1xuICBuZXcgT2JzZXJ2YXRvcnlBcHAoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFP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
