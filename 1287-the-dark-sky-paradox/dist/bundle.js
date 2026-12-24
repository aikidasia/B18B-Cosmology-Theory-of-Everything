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

  // ../tmp/pf-build-phaser-shim-b4lTyi/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-b4lTyi/phaser-global-shim.cjs"(exports, module) {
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

  // src/audioManager.ts
  var ObservatoryAudio = class {
    kit;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.kit = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.72,
        muteStorageKey: "dark_sky_paradox_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.kit.load({
          bgm: "assets/audio/cosmic_ambient.mp3",
          click: "assets/audio/toggle_click.wav",
          ripple: "assets/audio/expansion_ripple.wav",
          solved: "assets/audio/paradox_solved.wav",
          discovery: "assets/audio/discovery_chime.wav",
          tour: "assets/audio/tour_step.wav",
          ping: "assets/audio/sky_ping.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.kit.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.kit.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 1100 });
      }
    }
    isMuted() {
      return this.kit.isMuted();
    }
    toggleMute() {
      this.kit.unlock();
      return this.kit.toggleMute();
    }
    playToggleClick() {
      this.kit.unlock();
      this.kit.playSfx("click", { volume: 0.72, jitter: 0.04 });
    }
    playExpansionRipple() {
      this.kit.unlock();
      this.kit.playSfx("ripple", { volume: 0.85, minGapMs: 120 });
    }
    playParadoxSolved() {
      this.kit.unlock();
      this.kit.playSfx("solved", { volume: 0.9, minGapMs: 250 });
    }
    playDiscovery() {
      this.kit.unlock();
      this.kit.playSfx("discovery", { volume: 0.72, minGapMs: 150 });
    }
    playTourStep() {
      this.kit.unlock();
      this.kit.playSfx("tour", { volume: 0.65 });
    }
    playSkyPing() {
      this.kit.unlock();
      this.kit.playSfx("ping", { volume: 0.55, jitter: 0.08 });
    }
    dispose() {
      this.kit.dispose();
    }
  };

  // src/cosmology.ts
  function getSkyStateId(age, expansion) {
    return `${age}_${expansion}`;
  }
  var SKY_STATES = {
    infinite_static: {
      id: "infinite_static",
      age: "infinite",
      expansion: "static",
      badgeName: "Blinding Infinite Sky",
      badgeDotColor: "#fff0a8",
      solved: false,
      lightPercent: 100,
      lightLabel: "100% \u2014 Blinding!",
      lightFillGradient: "linear-gradient(90deg, #ffcf63, #fff9dc)",
      lightDesc: "Every line of sight hits a star \u2014 the whole sky blazes like the Sun!",
      redshiftLabel: "0% \u2014 Unstretched",
      redshiftDesc: "Visible starlight arrives at full blazing brightness.",
      waveFrequency: 11.5,
      waveColor: "#fff2b2",
      ageCaption: "Infinite age: starlight from every distance has already arrived.",
      expansionCaption: "Static space: light waves travel without stretching.",
      sightlineMessage: "Sightline hits a blazing star! In an infinite, static sky, stars fill every gap.",
      modalEyebrow: "The Cosmic Mystery",
      modalTitle: "Olbers' Paradox: Why Isn't Night Blinding?",
      modalBody: "If the universe were infinitely old and never changed, every single direction you look would eventually land on the surface of a star. Even at midnight, the entire sky would glow as bright as the Sun!",
      vocabTerm: "What Is Olbers' Paradox?",
      vocabDef: "A famous astronomy puzzle named after Heinrich Olbers: if space is filled with stars in every direction, why is the night sky dark instead of blindingly bright?",
      visual: {
        zenithColor: 16770713,
        midColor: 16774604,
        horizonColor: 16765557,
        blindingShellAlpha: 1,
        milkyWayAlpha: 0,
        afterglowAlpha: 0.92,
        afterglowColor: 16774084,
        starBrightness: 1,
        starWarmth: 0.48,
        starCountFactor: 1,
        horizonRimAlpha: 0.95,
        horizonRimColor: 16769162,
        windowGlowAlpha: 0.15,
        shootingStarsActive: false
      }
    },
    finite_static: {
      id: "finite_static",
      age: "finite",
      expansion: "static",
      badgeName: "Finite Horizon Sky",
      badgeDotColor: "#7ca3ff",
      solved: false,
      lightPercent: 38,
      lightLabel: "38% \u2014 Dimmed Twilight",
      lightFillGradient: "linear-gradient(90deg, #4b6fd1, #9eb8ff)",
      lightDesc: "Light from stars beyond 13.8 billion light-years hasn't reached Earth yet!",
      redshiftLabel: "0% \u2014 Unstretched",
      redshiftDesc: "Early cosmic light stays visible, leaving a faint twilight glow.",
      waveFrequency: 10.5,
      waveColor: "#99c4ff",
      ageCaption: "13.8 billion years old: distant starlight is still on its way!",
      expansionCaption: "Static space: early light is not stretched, leaving a faint sky glow.",
      sightlineMessage: "Light from farther than 13.8 billion light-years hasn't arrived yet \u2014 only a faint glow remains.",
      modalEyebrow: "Clue #1 Discovered",
      modalTitle: "Finite Age: The Universe Has a Birthday!",
      modalBody: "Light travels super fast\u2014300,000 kilometers every second\u2014but it's not instant! Because our universe is 13.8 billion years old, starlight from super-distant galaxies simply hasn't had time to reach Earth yet. That dims the sky hugely, though early unstretched light still leaves a soft glow.",
      vocabTerm: "What Is a Light-Year?",
      vocabDef: "A light-year is the distance light travels in one whole year (nearly 10 trillion km). Looking far into space is like looking back in time!",
      visual: {
        zenithColor: 1582418,
        midColor: 2834040,
        horizonColor: 5203100,
        blindingShellAlpha: 0.08,
        milkyWayAlpha: 0.25,
        afterglowAlpha: 0.36,
        afterglowColor: 8296153,
        starBrightness: 0.85,
        starWarmth: 0.18,
        starCountFactor: 0.72,
        horizonRimAlpha: 0.32,
        horizonRimColor: 8168447,
        windowGlowAlpha: 0.72,
        shootingStarsActive: false
      }
    },
    infinite_expanding: {
      id: "infinite_expanding",
      age: "infinite",
      expansion: "expanding",
      badgeName: "Redshifted Endless Glow",
      badgeDotColor: "#ff8b4a",
      solved: false,
      lightPercent: 52,
      lightLabel: "52% \u2014 Warm & Dimmed",
      lightFillGradient: "linear-gradient(90deg, #b84222, #ff994f)",
      lightDesc: "Expanding space weakens ancient starlight, leaving a warm amber glow.",
      redshiftLabel: "82% \u2014 Stretched Red",
      redshiftDesc: "Space stretches light waves toward dim red and infrared!",
      waveFrequency: 4.2,
      waveColor: "#ff8247",
      ageCaption: "Infinite age: endless stars still keep a warm redshifted sky glow.",
      expansionCaption: "Expanding space: light waves stretch out and lose energy!",
      sightlineMessage: "Space stretched this starlight into dimmer red and infrared waves \u2014 cooler, but still glowing!",
      modalEyebrow: "Clue #2 Discovered",
      modalTitle: "Cosmic Expansion Stretches Starlight!",
      modalBody: "Our universe is expanding\u2014space itself is gently stretching! As starlight travels across stretching space, its waves stretch out too, shifting from bright visible colors into dimmer red light and invisible microwaves. Still, if the universe were infinitely old, a warm glow would linger.",
      vocabTerm: "What Is Redshift?",
      vocabDef: "Imagine drawing a squiggly wave on a rubber band and pulling it wider. When space expands, light waves stretch longer and shift toward the red end of the rainbow\u2014a phenomenon called redshift!",
      visual: {
        zenithColor: 4331540,
        midColor: 8204828,
        horizonColor: 13200432,
        blindingShellAlpha: 0.22,
        milkyWayAlpha: 0.12,
        afterglowAlpha: 0.52,
        afterglowColor: 15102773,
        starBrightness: 0.78,
        starWarmth: 0.96,
        starCountFactor: 0.86,
        horizonRimAlpha: 0.52,
        horizonRimColor: 16747847,
        windowGlowAlpha: 0.55,
        shootingStarsActive: false
      }
    },
    finite_expanding: {
      id: "finite_expanding",
      age: "finite",
      expansion: "expanding",
      badgeName: "\u2605 Paradox Solved! Real Midnight Sky",
      badgeDotColor: "#7ef0b5",
      solved: true,
      lightPercent: 4,
      lightLabel: "4% \u2014 Real Night Sky!",
      lightFillGradient: "linear-gradient(90deg, #2b5ce0, #7ef0b5)",
      lightDesc: "Distant starlight is still traveling, and ancient glow is invisible!",
      redshiftLabel: "96% \u2014 Invisible Microwaves",
      redshiftDesc: "Ancient cosmic light is stretched far beyond what human eyes see!",
      waveFrequency: 2.3,
      waveColor: "#ff6659",
      ageCaption: "13.8 billion years old: farthest starlight has not arrived yet.",
      expansionCaption: "Expanding space: ancient light is stretched into invisible microwaves!",
      sightlineMessage: "Real midnight sky! Between the stars, ancient cosmic light is stretched into invisible microwaves.",
      modalEyebrow: "\u2726 Paradox Solved! \u2726",
      modalTitle: "Now You Know Why the Night Sky Is Dark!",
      modalBody: "You solved Olbers' Paradox! Our night sky is dark because TWO cosmic truths work together: (1) our universe is 13.8 billion years old, so starlight from the farthest reaches hasn't arrived yet, AND (2) cosmic expansion stretches the oldest light into invisible microwaves our eyes can't see!",
      vocabTerm: "Real-World Astronomy Connection",
      vocabDef: "Astronomers detect that stretched ancient light today with radio telescopes\u2014it is called the Cosmic Microwave Background, the faint echo of our young universe!",
      visual: {
        zenithColor: 263957,
        midColor: 594219,
        horizonColor: 1253962,
        blindingShellAlpha: 0,
        milkyWayAlpha: 0.92,
        afterglowAlpha: 0.04,
        afterglowColor: 1914219,
        starBrightness: 0.95,
        starWarmth: 0.06,
        starCountFactor: 0.62,
        horizonRimAlpha: 0.14,
        horizonRimColor: 6131711,
        windowGlowAlpha: 1,
        shootingStarsActive: true
      }
    }
  };
  var SKY_STATE_ORDER = [
    "infinite_static",
    "finite_static",
    "infinite_expanding",
    "finite_expanding"
  ];
  var TOUR_STEPS = [
    {
      id: "welcome",
      targetSelector: null,
      title: "Look Up at This Blinding Sky!",
      body: "Right now, our simulator is set to an Infinite, Static universe. Because every line of sight hits a star, the whole night sky blazes like the Sun! Let's discover why real nights are dark.",
      nextLabel: "Start Tour \u2192"
    },
    {
      id: "age",
      targetSelector: "#card-age",
      title: "Step 1: Set the Universe Age",
      body: "Try switching Universe Age from Infinite to 13.8 Billion Years! Watch what happens when distant starlight has not had enough time to reach Earth yet.",
      nextLabel: "Next \u2192",
      advanceOnEvent: "age-changed"
    },
    {
      id: "expansion",
      targetSelector: "#card-expansion",
      title: "Step 2: Turn On Cosmic Expansion",
      body: "Now switch Cosmic Expansion to On (Expanding)! Watch the warm golden ripple stretch space itself\u2014shifting ancient light into waves too long for human eyes to see.",
      nextLabel: "Next \u2192",
      advanceOnEvent: "expansion-changed"
    },
    {
      id: "meter",
      targetSelector: "#meter-panel",
      title: "Watch the Starlight & Redshift Meter",
      body: "These live gauges show how much starlight reaches Earth and how stretched (redshifted) light waves become. Tap anywhere in the sky to inspect a line of sight, and try all 4 combinations!",
      nextLabel: "Explore the Sky!"
    }
  ];

  // src/scenes/SkyDomeScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function lerpColor(c1, c2, t) {
    const r1 = c1 >> 16 & 255;
    const g1 = c1 >> 8 & 255;
    const b1 = c1 & 255;
    const r2 = c2 >> 16 & 255;
    const g2 = c2 >> 8 & 255;
    const b2 = c2 & 255;
    const r = Math.round(lerp(r1, r2, t));
    const g = Math.round(lerp(g1, g2, t));
    const b = Math.round(lerp(b1, b2, t));
    return r << 16 | g << 8 | b;
  }
  var SkyDomeScene = class extends import_phaser.default.Scene {
    bus;
    skyGraphics;
    effectsGraphics;
    milkyWayImage;
    horizonImage;
    horizonRimGraphics;
    stars = [];
    blindingDiscs = [];
    ripples = [];
    sparkles = [];
    shootingStars = [];
    sightlinePulses = [];
    currentVisual;
    targetVisual;
    currentStateId = "infinite_static";
    elapsed = 0;
    nextMeteorTime = 3.2;
    titleDemoMode = true;
    paused = false;
    constructor() {
      super({ key: "SkyDomeScene" });
    }
    init(data) {
      this.bus = data?.bus ?? new eventemitter3_default();
      this.currentStateId = data?.initialState ?? "infinite_static";
      this.currentVisual = { ...SKY_STATES[this.currentStateId].visual };
      this.targetVisual = { ...SKY_STATES[this.currentStateId].visual };
      this.elapsed = 0;
      this.nextMeteorTime = 3;
      this.titleDemoMode = true;
      this.paused = false;
      this.ripples = [];
      this.sparkles = [];
      this.shootingStars = [];
      this.sightlinePulses = [];
    }
    preload() {
      if (!this.textures.exists("sky_midnight_nebula")) {
        this.load.image("sky_midnight_nebula", "assets/backgrounds/sky_midnight_nebula.png");
      }
      if (!this.textures.exists("horizon_silhouette")) {
        this.load.image("horizon_silhouette", "assets/backgrounds/horizon_silhouette.png");
      }
    }
    create() {
      this.initStarfield();
      this.skyGraphics = this.add.graphics().setDepth(0);
      this.milkyWayImage = this.add.image(this.scale.width * 0.5, this.scale.height * 0.45, "sky_midnight_nebula").setDepth(1).setAlpha(this.currentVisual.milkyWayAlpha);
      this.effectsGraphics = this.add.graphics().setDepth(2);
      this.horizonRimGraphics = this.add.graphics().setDepth(3);
      this.horizonImage = this.add.image(this.scale.width * 0.5, this.scale.height, "horizon_silhouette").setOrigin(0.5, 1).setDepth(4);
      this.handleResize(this.scale.gameSize);
      this.scale.on("resize", this.handleResize, this);
      this.input.on("pointerdown", (pointer) => {
        if (this.titleDemoMode) return;
        const h = this.scale.height;
        if (pointer.y > h * 0.8) return;
        this.spawnSightlinePulse(pointer.x, pointer.y);
        this.bus.emit("sky-tap", { x: pointer.x, y: pointer.y });
      });
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.renderSkyFrame();
      this.bus.emit("scene-ready", this);
    }
    setTitleDemoMode(active) {
      this.titleDemoMode = active;
    }
    setPaused(p) {
      this.paused = p;
    }
    applySkyState(stateId, immediate = false) {
      this.currentStateId = stateId;
      this.targetVisual = { ...SKY_STATES[stateId].visual };
      if (immediate) {
        this.currentVisual = { ...this.targetVisual };
      }
    }
    triggerGoldenExpansionRipple() {
      const w = this.scale.width;
      const h = this.scale.height;
      const originX = w * 0.5;
      const originY = h * 0.42;
      const maxRadius = Math.hypot(w, h) * 0.78;
      for (let i = 0; i < 3; i++) {
        this.ripples.push({
          age: 0,
          duration: 1.55 + i * 0.22,
          delay: i * 0.17,
          maxRadius,
          originX,
          originY
        });
      }
    }
    triggerParadoxSolvedSparkles() {
      const w = this.scale.width;
      const h = this.scale.height;
      const palette = [16774860, 16769154, 11067647, 8319157, 16777215];
      for (let i = 0; i < 52; i++) {
        const angle = i / 52 * Math.PI * 2 + Math.random() * 0.4;
        const dist = 0.08 + Math.random() * 0.44;
        const x = w * (0.5 + Math.cos(angle) * dist * 1.15);
        const y = h * (0.36 + Math.sin(angle) * dist * 0.65);
        this.sparkles.push({
          x: import_phaser.default.Math.Clamp(x, 24, w - 24),
          y: import_phaser.default.Math.Clamp(y, 32, h * 0.76),
          vx: (Math.random() - 0.5) * 18,
          vy: -10 - Math.random() * 24,
          age: -Math.random() * 0.45,
          duration: 1.5 + Math.random() * 1.1,
          size: 5 + Math.random() * 9,
          color: palette[i % palette.length],
          rotation: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 2.4
        });
      }
      this.spawnShootingStar();
    }
    spawnSightlinePulse(x, y) {
      const color = this.currentStateId === "infinite_static" ? 16774064 : this.currentStateId === "infinite_expanding" ? 16749645 : this.currentStateId === "finite_expanding" ? 8319157 : 10077439;
      this.sightlinePulses.push({
        x,
        y,
        age: 0,
        duration: 0.95,
        color
      });
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      if (this.titleDemoMode) {
        const wave = 0.5 - 0.5 * Math.cos(this.elapsed * 0.45);
        const vA = SKY_STATES.infinite_static.visual;
        const vB = SKY_STATES.finite_expanding.visual;
        this.currentVisual = {
          zenithColor: lerpColor(vA.zenithColor, vB.zenithColor, wave),
          midColor: lerpColor(vA.midColor, vB.midColor, wave),
          horizonColor: lerpColor(vA.horizonColor, vB.horizonColor, wave),
          blindingShellAlpha: lerp(vA.blindingShellAlpha, vB.blindingShellAlpha, wave),
          milkyWayAlpha: lerp(vA.milkyWayAlpha, vB.milkyWayAlpha, wave),
          afterglowAlpha: lerp(vA.afterglowAlpha, vB.afterglowAlpha, wave),
          afterglowColor: lerpColor(vA.afterglowColor, vB.afterglowColor, wave),
          starBrightness: lerp(vA.starBrightness, vB.starBrightness, wave),
          starWarmth: lerp(vA.starWarmth, vB.starWarmth, wave),
          starCountFactor: lerp(vA.starCountFactor, vB.starCountFactor, wave),
          horizonRimAlpha: lerp(vA.horizonRimAlpha, vB.horizonRimAlpha, wave),
          horizonRimColor: lerpColor(vA.horizonRimColor, vB.horizonRimColor, wave),
          windowGlowAlpha: lerp(vA.windowGlowAlpha, vB.windowGlowAlpha, wave),
          shootingStarsActive: wave > 0.72
        };
      } else {
        const smooth = 1 - Math.exp(-dt * 4.8);
        const cur = this.currentVisual;
        const tgt = this.targetVisual;
        cur.zenithColor = lerpColor(cur.zenithColor, tgt.zenithColor, smooth);
        cur.midColor = lerpColor(cur.midColor, tgt.midColor, smooth);
        cur.horizonColor = lerpColor(cur.horizonColor, tgt.horizonColor, smooth);
        cur.blindingShellAlpha = lerp(cur.blindingShellAlpha, tgt.blindingShellAlpha, smooth);
        cur.milkyWayAlpha = lerp(cur.milkyWayAlpha, tgt.milkyWayAlpha, smooth);
        cur.afterglowAlpha = lerp(cur.afterglowAlpha, tgt.afterglowAlpha, smooth);
        cur.afterglowColor = lerpColor(cur.afterglowColor, tgt.afterglowColor, smooth);
        cur.starBrightness = lerp(cur.starBrightness, tgt.starBrightness, smooth);
        cur.starWarmth = lerp(cur.starWarmth, tgt.starWarmth, smooth);
        cur.starCountFactor = lerp(cur.starCountFactor, tgt.starCountFactor, smooth);
        cur.horizonRimAlpha = lerp(cur.horizonRimAlpha, tgt.horizonRimAlpha, smooth);
        cur.horizonRimColor = lerpColor(cur.horizonRimColor, tgt.horizonRimColor, smooth);
        cur.windowGlowAlpha = lerp(cur.windowGlowAlpha, tgt.windowGlowAlpha, smooth);
        cur.shootingStarsActive = tgt.shootingStarsActive;
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        if (r.delay > 0) {
          r.delay -= dt;
        } else {
          r.age += dt;
          if (r.age >= r.duration) {
            this.ripples.splice(i, 1);
          }
        }
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.age += dt;
        if (s.age > 0) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rotation += s.spin * dt;
        }
        if (s.age >= s.duration) {
          this.sparkles.splice(i, 1);
        }
      }
      for (let i = this.sightlinePulses.length - 1; i >= 0; i--) {
        const p = this.sightlinePulses[i];
        p.age += dt;
        if (p.age >= p.duration) {
          this.sightlinePulses.splice(i, 1);
        }
      }
      if (this.currentVisual.shootingStarsActive) {
        this.nextMeteorTime -= dt;
        if (this.nextMeteorTime <= 0) {
          this.spawnShootingStar();
          this.nextMeteorTime = 4.2 + Math.random() * 4.5;
        }
      }
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const m = this.shootingStars[i];
        m.age += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.age >= m.duration) {
          this.shootingStars.splice(i, 1);
        }
      }
      this.renderSkyFrame();
    }
    spawnShootingStar() {
      const w = this.scale.width;
      const h = this.scale.height;
      const fromLeft = Math.random() > 0.35;
      const startX = fromLeft ? w * (0.1 + Math.random() * 0.45) : w * (0.45 + Math.random() * 0.45);
      const startY = h * (0.08 + Math.random() * 0.24);
      const speed = Math.max(w, h) * 0.55;
      const dirX = fromLeft ? 0.88 : -0.88;
      const dirY = 0.44;
      this.shootingStars.push({
        x: startX,
        y: startY,
        vx: dirX * speed,
        vy: dirY * speed,
        age: 0,
        duration: 0.72,
        length: Math.min(130, w * 0.14)
      });
    }
    initStarfield() {
      if (this.stars.length > 0) return;
      let seed = 13801;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967295;
      };
      const totalStars = 420;
      for (let i = 0; i < totalStars; i++) {
        const tier = i < 70 ? 0 : i < 210 ? 1 : 2;
        this.stars.push({
          nx: rand(),
          ny: Math.pow(rand(), 0.92) * 0.82,
          size: tier === 0 ? 1.9 + rand() * 1.6 : tier === 1 ? 1.1 + rand() * 1.1 : 0.7 + rand() * 0.8,
          baseAlpha: tier === 0 ? 0.82 + rand() * 0.18 : tier === 1 ? 0.52 + rand() * 0.36 : 0.28 + rand() * 0.35,
          twinkleSpeed: 1.4 + rand() * 2.8,
          twinklePhase: rand() * Math.PI * 2,
          tempTint: rand(),
          tier
        });
      }
      for (let i = 0; i < 64; i++) {
        this.blindingDiscs.push({
          nx: rand(),
          ny: rand() * 0.82,
          r: 0.055 + rand() * 0.11,
          phase: rand() * Math.PI * 2,
          speed: 0.8 + rand() * 1.4
        });
      }
    }
    handleResize(gameSize) {
      const w = Math.max(1, gameSize.width);
      const h = Math.max(1, gameSize.height);
      if (this.milkyWayImage) {
        const tex = this.milkyWayImage.texture.getSourceImage();
        const tw = tex ? tex.width : 2048;
        const th = tex ? tex.height : 1024;
        const scale = Math.max(w / tw, h / th) * 1.06;
        this.milkyWayImage.setPosition(w * 0.5, h * 0.46).setScale(scale);
      }
      if (this.horizonImage) {
        const tex = this.horizonImage.texture.getSourceImage();
        const tw = tex ? tex.width : 2048;
        const th = tex ? tex.height : 1024;
        const scaleW = w / tw;
        const minScaleH = h * 0.46 / th;
        const scale = Math.max(scaleW, minScaleH);
        this.horizonImage.setPosition(w * 0.5, h + 4).setScale(scale);
      }
      this.renderSkyFrame();
    }
    renderSkyFrame() {
      if (!this.skyGraphics || !this.effectsGraphics || !this.horizonRimGraphics) return;
      const w = this.scale.width;
      const h = this.scale.height;
      const v = this.currentVisual;
      this.skyGraphics.clear();
      const midY = h * 0.54;
      this.skyGraphics.fillGradientStyle(v.zenithColor, v.zenithColor, v.midColor, v.midColor, 1, 1, 1, 1);
      this.skyGraphics.fillRect(0, 0, w, midY + 2);
      this.skyGraphics.fillGradientStyle(v.midColor, v.midColor, v.horizonColor, v.horizonColor, 1, 1, 1, 1);
      this.skyGraphics.fillRect(0, midY, w, h - midY + 2);
      if (v.afterglowAlpha > 0.01) {
        this.skyGraphics.fillStyle(v.afterglowColor, v.afterglowAlpha * 0.28);
        this.skyGraphics.fillEllipse(w * 0.5, h * 0.42, w * 1.15, h * 0.85);
      }
      if (v.blindingShellAlpha > 0.01) {
        const a = v.blindingShellAlpha;
        const baseDim = Math.max(w, h);
        this.skyGraphics.fillStyle(16776166, a * 0.65);
        this.skyGraphics.fillEllipse(w * 0.5, h * 0.38, w * 1.12, h * 0.92);
        for (let i = 0; i < this.blindingDiscs.length; i++) {
          const d = this.blindingDiscs[i];
          const pulse = 0.72 + 0.28 * Math.sin(this.elapsed * d.speed + d.phase);
          const radius = d.r * baseDim * (0.9 + 0.1 * pulse);
          const discColor = i % 3 === 0 ? 16777215 : i % 3 === 1 ? 16773818 : 16769162;
          this.skyGraphics.fillStyle(discColor, a * 0.22 * pulse);
          this.skyGraphics.fillCircle(d.nx * w, d.ny * h, radius);
        }
        const rayCount = 12;
        const cx = w * 0.5;
        const cy = h * 0.36;
        const rayLen = baseDim * 0.85;
        for (let i = 0; i < rayCount; i++) {
          const ang = i / rayCount * Math.PI * 2 + this.elapsed * 0.05;
          const spread = 0.065;
          this.skyGraphics.fillStyle(16777215, a * 0.09);
          this.skyGraphics.fillTriangle(
            cx,
            cy,
            cx + Math.cos(ang - spread) * rayLen,
            cy + Math.sin(ang - spread) * rayLen,
            cx + Math.cos(ang + spread) * rayLen,
            cy + Math.sin(ang + spread) * rayLen
          );
        }
      }
      if (this.milkyWayImage) {
        this.milkyWayImage.setAlpha(v.milkyWayAlpha);
        this.milkyWayImage.x = w * 0.5 + Math.sin(this.elapsed * 0.06) * 14;
      }
      this.effectsGraphics.clear();
      let activeRipple = null;
      for (let i = 0; i < this.ripples.length; i++) {
        if (this.ripples[i].delay <= 0) {
          activeRipple = this.ripples[i];
          break;
        }
      }
      const visibleStars = Math.floor(this.stars.length * v.starCountFactor);
      for (let i = 0; i < visibleStars; i++) {
        const s = this.stars[i];
        let sx = s.nx * w;
        let sy = s.ny * h;
        const twinkle = 0.58 + 0.42 * Math.sin(this.elapsed * s.twinkleSpeed + s.twinklePhase);
        let rippleBoost = 0;
        if (activeRipple) {
          const prog = activeRipple.age / activeRipple.duration;
          const ringR = prog * activeRipple.maxRadius;
          const dx = sx - activeRipple.originX;
          const dy = sy - activeRipple.originY;
          const dist = Math.hypot(dx, dy);
          const band = Math.abs(dist - ringR);
          if (band < 48) {
            const factor = 1 - band / 48;
            rippleBoost = factor * (1 - prog);
            if (dist > 1) {
              sx += dx / dist * rippleBoost * 8;
              sy += dy / dist * rippleBoost * 8;
            }
          }
        }
        let starColor = 16777215;
        if (v.starWarmth < 0.35) {
          starColor = s.tempTint < 0.35 ? 13428479 : s.tempTint < 0.72 ? 16777215 : 16770739;
        } else if (v.starWarmth < 0.7) {
          starColor = s.tempTint < 0.5 ? 16777215 : 16773286;
        } else {
          starColor = lerpColor(16757872, 16735802, s.tempTint);
        }
        if (rippleBoost > 0.15) {
          starColor = lerpColor(starColor, 16770708, rippleBoost * 0.85);
        }
        const alpha = Math.min(1, s.baseAlpha * twinkle * v.starBrightness + rippleBoost * 0.45);
        const radius = s.size * (1 + v.blindingShellAlpha * 0.75 + rippleBoost * 0.6);
        if (s.tier === 0 || v.blindingShellAlpha > 0.5) {
          this.effectsGraphics.fillStyle(starColor, alpha * 0.22);
          this.effectsGraphics.fillCircle(sx, sy, radius * 2.5);
        }
        this.effectsGraphics.fillStyle(starColor, alpha);
        this.effectsGraphics.fillCircle(sx, sy, radius);
      }
      for (let i = 0; i < this.shootingStars.length; i++) {
        const m = this.shootingStars[i];
        const prog = m.age / m.duration;
        const alpha = Math.sin(prog * Math.PI);
        const norm = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - m.vx / norm * m.length;
        const tailY = m.y - m.vy / norm * m.length;
        this.effectsGraphics.lineStyle(2.4, 16777215, alpha * 0.9);
        this.effectsGraphics.beginPath();
        this.effectsGraphics.moveTo(m.x, m.y);
        this.effectsGraphics.lineTo(tailX, tailY);
        this.effectsGraphics.strokePath();
        this.effectsGraphics.fillStyle(16774348, alpha);
        this.effectsGraphics.fillCircle(m.x, m.y, 2.8);
      }
      for (let i = 0; i < this.ripples.length; i++) {
        const r = this.ripples[i];
        if (r.delay > 0) continue;
        const prog = r.age / r.duration;
        const eased = 1 - Math.pow(1 - prog, 2.2);
        const radius = eased * r.maxRadius;
        const alpha = (1 - prog) * (1 - prog);
        this.effectsGraphics.lineStyle(18 * (1 - prog * 0.5), 16762967, alpha * 0.16);
        this.effectsGraphics.strokeCircle(r.originX, r.originY, radius);
        this.effectsGraphics.lineStyle(3.2, 16771481, alpha * 0.85);
        this.effectsGraphics.strokeCircle(r.originX, r.originY, radius);
        if (radius > 20) {
          this.effectsGraphics.lineStyle(1.6, 16752196, alpha * 0.5);
          this.effectsGraphics.strokeCircle(r.originX, r.originY, radius - 14);
        }
      }
      for (let i = 0; i < this.sparkles.length; i++) {
        const sp = this.sparkles[i];
        if (sp.age < 0) continue;
        const prog = sp.age / sp.duration;
        const alpha = Math.sin(prog * Math.PI);
        const sz = sp.size * (0.45 + 0.65 * alpha);
        this.effectsGraphics.fillStyle(sp.color, alpha * 0.24);
        this.effectsGraphics.fillCircle(sp.x, sp.y, sz * 1.45);
        this.drawFourPointStar(this.effectsGraphics, sp.x, sp.y, sz, sp.rotation, sp.color, alpha * 0.95);
      }
      for (let i = 0; i < this.sightlinePulses.length; i++) {
        const p = this.sightlinePulses[i];
        const prog = p.age / p.duration;
        const alpha = 1 - prog;
        const r = 10 + prog * 42;
        this.effectsGraphics.lineStyle(2.2, p.color, alpha * 0.9);
        this.effectsGraphics.strokeCircle(p.x, p.y, r);
        this.effectsGraphics.lineStyle(1.2, 16777215, alpha * 0.65);
        this.effectsGraphics.beginPath();
        this.effectsGraphics.moveTo(p.x - 10, p.y);
        this.effectsGraphics.lineTo(p.x + 10, p.y);
        this.effectsGraphics.moveTo(p.x, p.y - 10);
        this.effectsGraphics.lineTo(p.x, p.y + 10);
        this.effectsGraphics.strokePath();
      }
      this.horizonRimGraphics.clear();
      if (v.horizonRimAlpha > 0.02) {
        this.horizonRimGraphics.fillStyle(v.horizonRimColor, v.horizonRimAlpha * 0.24);
        this.horizonRimGraphics.fillEllipse(w * 0.5, h * 0.88, w * 1.2, h * 0.32);
      }
    }
    drawFourPointStar(g, cx, cy, outerR, rot, color, alpha) {
      const innerR = outerR * 0.26;
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const ang = rot + i * Math.PI / 4;
        const r = i % 2 === 0 ? outerR : innerR;
        pts.push(new import_phaser.default.Math.Vector2(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r));
      }
      g.fillStyle(color, alpha);
      g.fillPoints(pts, true);
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    callbacks;
    bus;
    // DOM elements
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    uiLayer = document.getElementById("ui-layer");
    skyBadge = document.getElementById("sky-badge");
    skyDot = document.getElementById("sky-dot");
    skyBadgeName = document.getElementById("sky-badge-name");
    btnDiscoveries = document.getElementById("btn-discoveries");
    discoveryCount = document.getElementById("discovery-count");
    btnTour = document.getElementById("btn-tour");
    btnMute = document.getElementById("btn-mute");
    muteIcon = document.getElementById("mute-icon");
    muteLabel = document.getElementById("mute-label");
    meterLightVal = document.getElementById("meter-light-val");
    meterLightFill = document.getElementById("meter-light-fill");
    meterLightDesc = document.getElementById("meter-light-desc");
    meterRedshiftVal = document.getElementById("meter-redshift-val");
    meterRedshiftDesc = document.getElementById("meter-redshift-desc");
    redshiftWavePath = document.getElementById("redshift-wave-path");
    cardAge = document.getElementById("card-age");
    cardExpansion = document.getElementById("card-expansion");
    btnAgeInfinite = document.getElementById("btn-age-infinite");
    btnAgeFinite = document.getElementById("btn-age-finite");
    captionAge = document.getElementById("caption-age");
    btnExpStatic = document.getElementById("btn-exp-static");
    btnExpExpanding = document.getElementById("btn-exp-expanding");
    captionExpansion = document.getElementById("caption-expansion");
    sightlineToast = document.getElementById("sightline-toast");
    solvedBanner = document.getElementById("solved-banner");
    tourSpotlight = document.getElementById("tour-spotlight");
    tourCoach = document.getElementById("tour-coach");
    tourStepTag = document.getElementById("tour-step-tag");
    tourTitle = document.getElementById("tour-title");
    tourBody = document.getElementById("tour-body");
    btnTourSkip = document.getElementById("btn-tour-skip");
    btnTourNext = document.getElementById("btn-tour-next");
    explanationModal = document.getElementById("explanation-modal");
    explanationCard = document.getElementById("explanation-card");
    expEyebrow = document.getElementById("exp-eyebrow");
    expTitle = document.getElementById("exp-title");
    expBody = document.getElementById("exp-body");
    expVocabTerm = document.getElementById("exp-vocab-term");
    expVocabDef = document.getElementById("exp-vocab-def");
    btnExpClose = document.getElementById("btn-exp-close");
    notesModal = document.getElementById("notes-modal");
    notesList = document.getElementById("notes-list");
    btnNotesTour = document.getElementById("btn-notes-tour");
    btnNotesClose = document.getElementById("btn-notes-close");
    tourActive = false;
    tourStepIndex = 0;
    wavePhase = 0;
    currentWaveFreq = 11.5;
    targetWaveFreq = 11.5;
    currentWaveColor = "#fff2b2";
    sightlineTimeout = null;
    solvedBannerTimeout = null;
    resizeListener;
    constructor(bus, callbacks) {
      this.bus = bus;
      this.callbacks = callbacks;
      this.bindEvents();
      this.resizeListener = () => {
        if (this.tourActive) {
          this.positionTourCoach();
        }
      };
      window.addEventListener("resize", this.resizeListener);
      this.updateWaveSvg(0);
    }
    setSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Enter Observatory";
    }
    showGameplayHud() {
      this.titleOverlay.classList.add("fade-out");
      window.setTimeout(() => {
        this.titleOverlay.classList.add("hidden");
      }, 420);
      this.uiLayer.classList.remove("hidden");
    }
    isTourActive() {
      return this.tourActive;
    }
    getTourStepIndex() {
      return this.tourStepIndex;
    }
    updateCosmologyUI(age, expansion, discovered) {
      const id = getSkyStateId(age, expansion);
      const info = SKY_STATES[id];
      this.skyBadgeName.textContent = info.badgeName;
      this.skyDot.style.background = info.badgeDotColor;
      this.skyDot.style.color = info.badgeDotColor;
      this.skyBadge.classList.toggle("solved", info.solved);
      this.discoveryCount.textContent = `${discovered.size} / 4 Skies`;
      this.meterLightVal.textContent = info.lightLabel;
      this.meterLightFill.style.width = `${info.lightPercent}%`;
      this.meterLightFill.style.background = info.lightFillGradient;
      this.meterLightDesc.textContent = info.lightDesc;
      this.meterRedshiftVal.textContent = info.redshiftLabel;
      this.meterRedshiftDesc.textContent = info.redshiftDesc;
      this.targetWaveFreq = info.waveFrequency;
      this.currentWaveColor = info.waveColor;
      this.btnAgeInfinite.classList.toggle("active", age === "infinite");
      this.btnAgeFinite.classList.toggle("active", age === "finite");
      this.btnAgeFinite.classList.toggle("cosmic-on", age === "finite");
      this.captionAge.textContent = info.ageCaption;
      this.btnExpStatic.classList.toggle("active", expansion === "static");
      this.btnExpExpanding.classList.toggle("active", expansion === "expanding");
      this.btnExpExpanding.classList.toggle("cosmic-on", expansion === "expanding");
      this.captionExpansion.textContent = info.expansionCaption;
    }
    updateMuteUI(muted) {
      this.muteIcon.textContent = muted ? "\u2715" : "\u266A";
      this.muteLabel.textContent = muted ? "Muted" : "Sound On";
    }
    updateWaveSvg(dt) {
      this.wavePhase += dt * 3.8;
      const smooth = Math.min(1, dt * 6);
      this.currentWaveFreq += (this.targetWaveFreq - this.currentWaveFreq) * smooth;
      const width = 240;
      const midY = 11;
      const amp = 7.2;
      let d = "";
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const x = i / steps * width;
        const t = i / steps * Math.PI * 2 * this.currentWaveFreq - this.wavePhase;
        const y = midY + Math.sin(t) * amp;
        d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      this.redshiftWavePath.setAttribute("d", d);
      this.redshiftWavePath.setAttribute("stroke", this.currentWaveColor);
    }
    showSightlineToast(message, x, y) {
      if (this.tourActive) return;
      this.sightlineToast.textContent = message;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const meterRect = document.getElementById("meter-panel")?.getBoundingClientRect();
      const dockRect = document.getElementById("controls-dock")?.getBoundingClientRect();
      const maxRightX = meterRect && meterRect.left > 240 ? meterRect.left - 165 : vw - 155;
      const clampedX = Math.max(155, Math.min(maxRightX, x));
      const maxBottomY = dockRect ? dockRect.top - 26 : vh - 180;
      const clampedY = Math.max(105, Math.min(maxBottomY, y));
      this.sightlineToast.style.left = `${clampedX}px`;
      this.sightlineToast.style.top = `${clampedY}px`;
      this.sightlineToast.classList.add("visible");
      if (this.sightlineTimeout !== null) {
        window.clearTimeout(this.sightlineTimeout);
      }
      this.sightlineTimeout = window.setTimeout(() => {
        this.sightlineToast.classList.remove("visible");
      }, 3e3);
    }
    showSolvedBanner() {
      this.solvedBanner.classList.add("visible");
      if (this.solvedBannerTimeout !== null) {
        window.clearTimeout(this.solvedBannerTimeout);
      }
      this.solvedBannerTimeout = window.setTimeout(() => {
        this.solvedBanner.classList.remove("visible");
      }, 4200);
    }
    showExplanationModal(stateId) {
      const info = SKY_STATES[stateId];
      this.expEyebrow.textContent = info.modalEyebrow;
      this.expTitle.textContent = info.modalTitle;
      this.expBody.textContent = info.modalBody;
      this.expVocabTerm.textContent = info.vocabTerm;
      this.expVocabDef.textContent = info.vocabDef;
      this.explanationCard.classList.toggle("solved-card", info.solved);
      this.btnExpClose.textContent = info.solved ? "Marvel at the Night Sky" : "Keep Exploring";
      this.explanationModal.classList.remove("hidden");
    }
    closeModals() {
      this.explanationModal.classList.add("hidden");
      this.notesModal.classList.add("hidden");
    }
    openNotesModal(discovered) {
      this.notesList.innerHTML = "";
      for (const id of SKY_STATE_ORDER) {
        const info = SKY_STATES[id];
        const unlocked = discovered.has(id);
        const item = document.createElement("div");
        item.className = `note-item${unlocked ? "" : " locked"}`;
        const head = document.createElement("div");
        head.className = "note-item-head";
        const title = document.createElement("span");
        title.className = "note-item-title";
        title.textContent = unlocked ? info.badgeName : "Undiscovered Sky";
        const tag = document.createElement("span");
        tag.className = "note-item-tag";
        tag.textContent = `${info.age === "infinite" ? "Infinite" : "13.8 Gyr"} \xB7 ${info.expansion === "static" ? "Static" : "Expanding"}`;
        head.appendChild(title);
        head.appendChild(tag);
        const desc = document.createElement("div");
        desc.className = "note-item-desc";
        desc.textContent = unlocked ? `${info.vocabTerm}: ${info.vocabDef}` : "Toggle Universe Age and Cosmic Expansion to discover this universe!";
        item.appendChild(head);
        item.appendChild(desc);
        this.notesList.appendChild(item);
      }
      this.notesModal.classList.remove("hidden");
    }
    // ==================== INTERACTIVE STEP-BY-STEP TUTORIAL TOUR ====================
    startTour() {
      this.closeModals();
      this.sightlineToast.classList.remove("visible");
      if (this.sightlineTimeout !== null) {
        window.clearTimeout(this.sightlineTimeout);
        this.sightlineTimeout = null;
      }
      this.tourActive = true;
      this.tourStepIndex = 0;
      this.renderTourStep();
    }
    notifyTourEvent(eventName) {
      if (!this.tourActive) return;
      const step = TOUR_STEPS[this.tourStepIndex];
      if (!step) return;
      if (step.advanceOnEvent === eventName) {
        this.nextTourStep();
      } else if (step.id === "welcome") {
        this.tourStepIndex = eventName === "age-changed" ? 2 : 1;
        this.renderTourStep();
      }
    }
    nextTourStep() {
      if (!this.tourActive) return;
      this.callbacks.onTourStepSound();
      this.tourStepIndex += 1;
      if (this.tourStepIndex >= TOUR_STEPS.length) {
        this.endTour();
      } else {
        this.renderTourStep();
      }
    }
    endTour() {
      this.tourActive = false;
      this.tourSpotlight.classList.add("hidden");
      this.tourCoach.classList.add("hidden");
      this.cardAge.classList.remove("tour-highlight");
      this.cardExpansion.classList.remove("tour-highlight");
      this.callbacks.onTourComplete();
    }
    renderTourStep() {
      const step = TOUR_STEPS[this.tourStepIndex];
      if (!step) {
        this.endTour();
        return;
      }
      this.tourStepTag.textContent = `Step ${this.tourStepIndex + 1} of ${TOUR_STEPS.length}`;
      this.tourTitle.textContent = step.title;
      this.tourBody.textContent = step.body;
      this.btnTourNext.textContent = step.nextLabel;
      this.cardAge.classList.toggle("tour-highlight", step.targetSelector === "#card-age");
      this.cardExpansion.classList.toggle("tour-highlight", step.targetSelector === "#card-expansion");
      this.tourSpotlight.classList.remove("hidden");
      this.tourCoach.classList.remove("hidden");
      this.positionTourCoach();
    }
    positionTourCoach() {
      const step = TOUR_STEPS[this.tourStepIndex];
      if (!step) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const coachW = Math.min(390, vw * 0.9);
      const coachH = this.tourCoach.offsetHeight || 190;
      let spotRect;
      if (step.targetSelector) {
        const el = document.querySelector(step.targetSelector);
        if (el) {
          const r = el.getBoundingClientRect();
          const pad = 6;
          spotRect = {
            left: Math.max(4, r.left - pad),
            top: Math.max(4, r.top - pad),
            width: r.width + pad * 2,
            height: r.height + pad * 2
          };
        } else {
          spotRect = { left: vw * 0.15, top: vh * 0.14, width: vw * 0.7, height: vh * 0.36 };
        }
      } else {
        const meterEl = document.getElementById("meter-panel");
        const dockEl = document.getElementById("controls-dock");
        const meterRect = meterEl?.getBoundingClientRect();
        const dockRect2 = dockEl?.getBoundingClientRect();
        const isWide = vw >= 720;
        const topY = Math.max(76, vh * 0.13);
        const maxBottom = dockRect2 ? dockRect2.top - coachH - 28 : vh * 0.5;
        const availH = Math.max(110, Math.min(220, maxBottom - topY));
        if (isWide && meterRect && meterRect.left > 320) {
          const leftX = Math.max(24, vw * 0.08);
          const rightX = meterRect.left - 24;
          spotRect = {
            left: leftX,
            top: topY,
            width: Math.max(240, rightX - leftX),
            height: availH
          };
        } else {
          const belowMeterTop = meterRect ? Math.min(vh * 0.42, meterRect.bottom + 14) : topY;
          spotRect = {
            left: Math.max(16, vw * 0.08),
            top: belowMeterTop,
            width: vw * 0.84,
            height: Math.max(90, Math.min(150, dockRect2 ? dockRect2.top - belowMeterTop - coachH - 20 : 120))
          };
        }
      }
      this.tourSpotlight.style.left = `${spotRect.left}px`;
      this.tourSpotlight.style.top = `${spotRect.top}px`;
      this.tourSpotlight.style.width = `${spotRect.width}px`;
      this.tourSpotlight.style.height = `${spotRect.height}px`;
      const dockRect = document.getElementById("controls-dock")?.getBoundingClientRect();
      const margin = 14;
      let coachLeft = spotRect.left + spotRect.width * 0.5 - coachW * 0.5;
      coachLeft = Math.max(12, Math.min(vw - coachW - 12, coachLeft));
      let coachTop;
      if (step.targetSelector === "#card-age" || step.targetSelector === "#card-expansion") {
        coachTop = Math.max(66, spotRect.top - coachH - margin);
      } else if (step.targetSelector === "#meter-panel") {
        if (spotRect.left > coachW + 24) {
          coachLeft = spotRect.left - coachW - margin;
          coachTop = Math.max(72, Math.min(vh - coachH - 16, spotRect.top));
        } else {
          coachTop = Math.min(vh - coachH - 16, spotRect.top + spotRect.height + margin);
        }
      } else {
        const maxCoachTop = dockRect ? dockRect.top - coachH - 14 : vh - coachH - 16;
        coachTop = Math.max(66, Math.min(maxCoachTop, spotRect.top + spotRect.height + margin));
      }
      this.tourCoach.style.left = `${coachLeft}px`;
      this.tourCoach.style.top = `${coachTop}px`;
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        if (this.btnStart.disabled) return;
        this.callbacks.onStartExperience();
      });
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay && !this.btnStart.disabled) {
          this.callbacks.onStartExperience();
        }
      });
      this.btnAgeInfinite.addEventListener("click", () => this.callbacks.onSetAge("infinite"));
      this.btnAgeFinite.addEventListener("click", () => this.callbacks.onSetAge("finite"));
      this.btnExpStatic.addEventListener("click", () => this.callbacks.onSetExpansion("static"));
      this.btnExpExpanding.addEventListener("click", () => this.callbacks.onSetExpansion("expanding"));
      this.btnTour.addEventListener("click", () => {
        this.callbacks.onTourStepSound();
        this.startTour();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.updateMuteUI(muted);
      });
      this.btnDiscoveries.addEventListener("click", () => {
        this.callbacks.onTourStepSound();
        this.bus.emit("open-notes");
      });
      this.btnTourNext.addEventListener("click", () => this.nextTourStep());
      this.btnTourSkip.addEventListener("click", () => {
        this.callbacks.onTourStepSound();
        this.endTour();
      });
      this.btnExpClose.addEventListener("click", () => {
        this.callbacks.onTourStepSound();
        this.closeModals();
      });
      this.btnNotesClose.addEventListener("click", () => {
        this.callbacks.onTourStepSound();
        this.closeModals();
      });
      this.btnNotesTour.addEventListener("click", () => {
        this.callbacks.onTourStepSound();
        this.startTour();
      });
      this.explanationModal.addEventListener("click", (e) => {
        if (e.target === this.explanationModal) this.closeModals();
      });
      this.notesModal.addEventListener("click", (e) => {
        if (e.target === this.notesModal) this.closeModals();
      });
    }
    dispose() {
      window.removeEventListener("resize", this.resizeListener);
    }
  };

  // src/main.ts
  var STORAGE_KEY = "dark_sky_paradox_progress_v1";
  var DarkSkyParadoxApp = class {
    bus = new eventemitter3_default();
    audio = new ObservatoryAudio();
    hud;
    game;
    scene = null;
    screen = "title";
    age = "infinite";
    expansion = "static";
    discovered = /* @__PURE__ */ new Set(["infinite_static"]);
    tourCompleted = false;
    hasCelebratedSolvedThisSession = false;
    pendingSolvedPopup = false;
    modalDelayTimer = null;
    paused = false;
    lastGamepadButtons = [];
    constructor() {
      this.hud = new HudController(this.bus, {
        onStartExperience: () => this.startExperience(),
        onSetAge: (age) => this.setAge(age),
        onSetExpansion: (exp) => this.setExpansion(exp),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.syncPublicState();
          return muted;
        },
        onTourStepSound: () => this.audio.playTourStep(),
        onTourComplete: () => {
          this.tourCompleted = true;
          this.persistProgress();
          if (this.pendingSolvedPopup && getSkyStateId(this.age, this.expansion) === "finite_expanding") {
            this.pendingSolvedPopup = false;
            window.setTimeout(() => {
              this.hud.showExplanationModal("finite_expanding");
            }, 260);
          }
          this.syncPublicState();
        }
      });
      this.bus.on("scene-ready", (scene) => {
        this.scene = scene;
        this.hud.setSceneReady();
        this.syncPublicState();
      });
      this.bus.on("sky-tap", (pos) => {
        this.audio.playSkyPing();
        const info = SKY_STATES[getSkyStateId(this.age, this.expansion)];
        this.hud.showSightlineToast(info.sightlineMessage, pos.x, pos.y);
      });
      this.bus.on("open-notes", () => {
        this.hud.openNotesModal(this.discovered);
      });
      this.bindKeyboardAndGamepad();
      this.registerWindowHandle();
    }
    async boot() {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => window.setTimeout(resolve, 1200))
        ]);
      } catch {
      }
      void this.audio.preload();
      const saved = await loadState(STORAGE_KEY, {
        discovered: ["infinite_static"],
        tourCompleted: false
      });
      if (Array.isArray(saved.discovered)) {
        for (const id of saved.discovered) {
          if (id in SKY_STATES) this.discovered.add(id);
        }
      }
      this.tourCompleted = Boolean(saved.tourCompleted);
      this.hud.updateMuteUI(this.audio.isMuted());
      this.hud.updateCosmologyUI(this.age, this.expansion, this.discovered);
      const config = {
        type: import_phaser2.default.AUTO,
        parent: "game-root",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#050816",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          width: "100%",
          height: "100%"
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [SkyDomeScene]
      };
      this.game = new import_phaser2.default.Game(config);
      this.game.scene.start("SkyDomeScene", {
        bus: this.bus,
        initialState: getSkyStateId(this.age, this.expansion)
      });
      this.game.events.once("ready", () => {
        const canvas = this.game.canvas;
        if (canvas) {
          canvas.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }
      });
      let lastTime = performance.now();
      const tickUi = (now) => {
        const dt = Math.min((now - lastTime) / 1e3, 0.05);
        lastTime = now;
        if (!this.paused) {
          this.hud.updateWaveSvg(dt);
          this.pollGamepad();
        }
        requestAnimationFrame(tickUi);
      };
      requestAnimationFrame(tickUi);
    }
    startExperience() {
      if (this.screen === "playing") return;
      this.screen = "playing";
      this.audio.unlockAndStartBgm();
      this.audio.playTourStep();
      this.age = "infinite";
      this.expansion = "static";
      this.scene?.setTitleDemoMode(false);
      this.scene?.applySkyState("infinite_static", true);
      this.hud.showGameplayHud();
      this.hud.updateCosmologyUI(this.age, this.expansion, this.discovered);
      this.hud.startTour();
      this.syncPublicState();
    }
    setAge(nextAge) {
      if (this.screen !== "playing") this.startExperience();
      if (this.age === nextAge) return;
      this.age = nextAge;
      this.audio.playToggleClick();
      navigator.vibrate?.(12);
      this.onCosmologyChanged("age-changed");
    }
    setExpansion(nextExpansion) {
      if (this.screen !== "playing") this.startExperience();
      if (this.expansion === nextExpansion) return;
      const turningOn = nextExpansion === "expanding";
      this.expansion = nextExpansion;
      this.audio.playToggleClick();
      navigator.vibrate?.(turningOn ? 18 : 12);
      if (turningOn) {
        this.scene?.triggerGoldenExpansionRipple();
        this.audio.playExpansionRipple();
      }
      this.onCosmologyChanged("expansion-changed");
    }
    onCosmologyChanged(eventName) {
      const stateId = getSkyStateId(this.age, this.expansion);
      const isNewDiscovery = !this.discovered.has(stateId);
      const isSolved = stateId === "finite_expanding";
      this.discovered.add(stateId);
      this.scene?.applySkyState(stateId, false);
      this.hud.updateCosmologyUI(this.age, this.expansion, this.discovered);
      this.hud.notifyTourEvent(eventName);
      if (isSolved) {
        this.scene?.triggerParadoxSolvedSparkles();
        this.audio.playParadoxSolved();
        this.hud.showSolvedBanner();
      } else if (isNewDiscovery) {
        this.audio.playDiscovery();
      }
      if (this.modalDelayTimer !== null) {
        window.clearTimeout(this.modalDelayTimer);
        this.modalDelayTimer = null;
      }
      const shouldShowPopup = (isNewDiscovery || isSolved && !this.hasCelebratedSolvedThisSession) && !this.hud.isTourActive();
      if (shouldShowPopup) {
        if (isSolved) this.hasCelebratedSolvedThisSession = true;
        this.modalDelayTimer = window.setTimeout(() => {
          if (!this.hud.isTourActive()) {
            this.hud.showExplanationModal(stateId);
          }
        }, 950);
      } else if (isSolved && this.hud.isTourActive()) {
        this.hasCelebratedSolvedThisSession = true;
        this.pendingSolvedPopup = true;
      }
      this.persistProgress();
      this.syncPublicState();
    }
    persistProgress() {
      void saveState(STORAGE_KEY, {
        discovered: Array.from(this.discovered),
        tourCompleted: this.tourCompleted
      });
    }
    bindKeyboardAndGamepad() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startExperience();
          return;
        }
        if (this.screen !== "playing") return;
        const key = e.key.toLowerCase();
        if (key === "1" || key === "a") {
          this.setAge(this.age === "infinite" ? "finite" : "infinite");
        } else if (key === "2" || key === "e") {
          this.setExpansion(this.expansion === "static" ? "expanding" : "static");
        } else if (key === "t" || key === "?") {
          this.hud.startTour();
        } else if (key === "m") {
          const muted = this.audio.toggleMute();
          this.hud.updateMuteUI(muted);
        } else if (key === "escape") {
          this.hud.closeModals();
          if (this.hud.isTourActive()) this.hud.endTour();
        }
      });
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => Boolean(pressed[idx] && !this.lastGamepadButtons[idx]);
      if (this.screen === "title") {
        if (justPressed(0) || justPressed(9)) {
          this.startExperience();
        }
      } else if (this.screen === "playing") {
        if (justPressed(0)) {
          this.setAge(this.age === "infinite" ? "finite" : "infinite");
        } else if (justPressed(1)) {
          this.setExpansion(this.expansion === "static" ? "expanding" : "static");
        } else if (justPressed(3)) {
          this.hud.startTour();
        }
      }
      this.lastGamepadButtons = pressed;
    }
    getPublicState() {
      const skyState = getSkyStateId(this.age, this.expansion);
      const paradoxSolved = skyState === "finite_expanding";
      return {
        screen: this.screen,
        score: this.discovered.size * 25 + (paradoxSolved ? 100 : 0),
        lives: 1,
        player: { x: 0.5, y: 0.5 },
        age: this.age,
        expansion: this.expansion,
        skyState,
        paradoxSolved,
        discoveredCount: this.discovered.size,
        tourActive: this.hud.isTourActive(),
        tourStep: this.hud.getTourStepIndex(),
        muted: this.audio.isMuted()
      };
    }
    syncPublicState() {
      if (window.game) {
        window.game.state = this.getPublicState();
      }
    }
    registerWindowHandle() {
      window.game = {
        state: this.getPublicState(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.scene?.stepSimulation(dt);
            this.hud.updateWaveSvg(dt);
          }
          this.syncPublicState();
        },
        pause: () => {
          this.paused = true;
          this.scene?.setPaused(true);
        },
        resume: () => {
          this.paused = false;
          this.scene?.setPaused(false);
        },
        setAge: (age) => this.setAge(age),
        setExpansion: (exp) => this.setExpansion(exp),
        startExperience: () => this.startExperience(),
        startTour: () => this.hud.startTour()
      };
    }
  };
  var app = new DarkSkyParadoxApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWI0bFR5aS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW9NYW5hZ2VyLnRzIiwgIi4uL3NyYy9jb3Ntb2xvZ3kudHMiLCAiLi4vc3JjL3NjZW5lcy9Ta3lEb21lU2NlbmUudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgT2JzZXJ2YXRvcnlBdWRpbyB9IGZyb20gJy4vYXVkaW9NYW5hZ2VyJztcbmltcG9ydCB7IGdldFNreVN0YXRlSWQsIFNLWV9TVEFURVMgfSBmcm9tICcuL2Nvc21vbG9neSc7XG5pbXBvcnQgeyBTa3lEb21lU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Ta3lEb21lU2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5pbXBvcnQgdHlwZSB7IENvc21pY0V4cGFuc2lvbiwgR2FtZVB1YmxpY1N0YXRlLCBQZXJzaXN0ZWRQcm9ncmVzcywgU2t5U3RhdGVJZCwgVW5pdmVyc2VBZ2UgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnZGFya19za3lfcGFyYWRveF9wcm9ncmVzc192MSc7XG5cbmNsYXNzIERhcmtTa3lQYXJhZG94QXBwIHtcbiAgcHJpdmF0ZSByZWFkb25seSBidXMgPSBuZXcgRXZlbnRFbWl0dGVyKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW8gPSBuZXcgT2JzZXJ2YXRvcnlBdWRpbygpO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZDogSHVkQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBnYW1lITogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgc2NlbmU6IFNreURvbWVTY2VuZSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgYWdlOiBVbml2ZXJzZUFnZSA9ICdpbmZpbml0ZSc7XG4gIHByaXZhdGUgZXhwYW5zaW9uOiBDb3NtaWNFeHBhbnNpb24gPSAnc3RhdGljJztcbiAgcHJpdmF0ZSBkaXNjb3ZlcmVkID0gbmV3IFNldDxTa3lTdGF0ZUlkPihbJ2luZmluaXRlX3N0YXRpYyddKTtcbiAgcHJpdmF0ZSB0b3VyQ29tcGxldGVkID0gZmFsc2U7XG4gIHByaXZhdGUgaGFzQ2VsZWJyYXRlZFNvbHZlZFRoaXNTZXNzaW9uID0gZmFsc2U7XG4gIHByaXZhdGUgcGVuZGluZ1NvbHZlZFBvcHVwID0gZmFsc2U7XG4gIHByaXZhdGUgbW9kYWxEZWxheVRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIodGhpcy5idXMsIHtcbiAgICAgIG9uU3RhcnRFeHBlcmllbmNlOiAoKSA9PiB0aGlzLnN0YXJ0RXhwZXJpZW5jZSgpLFxuICAgICAgb25TZXRBZ2U6IChhZ2UpID0+IHRoaXMuc2V0QWdlKGFnZSksXG4gICAgICBvblNldEV4cGFuc2lvbjogKGV4cCkgPT4gdGhpcy5zZXRFeHBhbnNpb24oZXhwKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnN5bmNQdWJsaWNTdGF0ZSgpO1xuICAgICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgICB9LFxuICAgICAgb25Ub3VyU3RlcFNvdW5kOiAoKSA9PiB0aGlzLmF1ZGlvLnBsYXlUb3VyU3RlcCgpLFxuICAgICAgb25Ub3VyQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy50b3VyQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgICAgaWYgKHRoaXMucGVuZGluZ1NvbHZlZFBvcHVwICYmIGdldFNreVN0YXRlSWQodGhpcy5hZ2UsIHRoaXMuZXhwYW5zaW9uKSA9PT0gJ2Zpbml0ZV9leHBhbmRpbmcnKSB7XG4gICAgICAgICAgdGhpcy5wZW5kaW5nU29sdmVkUG9wdXAgPSBmYWxzZTtcbiAgICAgICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmh1ZC5zaG93RXhwbGFuYXRpb25Nb2RhbCgnZmluaXRlX2V4cGFuZGluZycpO1xuICAgICAgICAgIH0sIDI2MCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jUHVibGljU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1cy5vbignc2NlbmUtcmVhZHknLCAoc2NlbmU6IFNreURvbWVTY2VuZSkgPT4ge1xuICAgICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgICAgdGhpcy5odWQuc2V0U2NlbmVSZWFkeSgpO1xuICAgICAgdGhpcy5zeW5jUHVibGljU3RhdGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnVzLm9uKCdza3ktdGFwJywgKHBvczogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9KSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTa3lQaW5nKCk7XG4gICAgICBjb25zdCBpbmZvID0gU0tZX1NUQVRFU1tnZXRTa3lTdGF0ZUlkKHRoaXMuYWdlLCB0aGlzLmV4cGFuc2lvbildO1xuICAgICAgdGhpcy5odWQuc2hvd1NpZ2h0bGluZVRvYXN0KGluZm8uc2lnaHRsaW5lTWVzc2FnZSwgcG9zLngsIHBvcy55KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnVzLm9uKCdvcGVuLW5vdGVzJywgKCkgPT4ge1xuICAgICAgdGhpcy5odWQub3Blbk5vdGVzTW9kYWwodGhpcy5kaXNjb3ZlcmVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkQW5kR2FtZXBhZCgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIC8vIExvYWQgZm9udHMgJiBwZXJzaXN0ZWQgcHJvZ3Jlc3MgaW4gcGFyYWxsZWwgd2l0aG91dCBibG9ja2luZyBib290XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LFxuICAgICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gd2luZG93LnNldFRpbWVvdXQocmVzb2x2ZSwgMTIwMCkpLFxuICAgICAgXSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG5cbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuXG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGVyc2lzdGVkUHJvZ3Jlc3M+KFNUT1JBR0VfS0VZLCB7XG4gICAgICBkaXNjb3ZlcmVkOiBbJ2luZmluaXRlX3N0YXRpYyddLFxuICAgICAgdG91ckNvbXBsZXRlZDogZmFsc2UsXG4gICAgfSk7XG4gICAgaWYgKEFycmF5LmlzQXJyYXkoc2F2ZWQuZGlzY292ZXJlZCkpIHtcbiAgICAgIGZvciAoY29uc3QgaWQgb2Ygc2F2ZWQuZGlzY292ZXJlZCkge1xuICAgICAgICBpZiAoaWQgaW4gU0tZX1NUQVRFUykgdGhpcy5kaXNjb3ZlcmVkLmFkZChpZCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMudG91ckNvbXBsZXRlZCA9IEJvb2xlYW4oc2F2ZWQudG91ckNvbXBsZXRlZCk7XG4gICAgdGhpcy5odWQudXBkYXRlTXV0ZVVJKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB0aGlzLmh1ZC51cGRhdGVDb3Ntb2xvZ3lVSSh0aGlzLmFnZSwgdGhpcy5leHBhbnNpb24sIHRoaXMuZGlzY292ZXJlZCk7XG5cbiAgICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwNTA4MTYnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgd2lkdGg6ICcxMDAlJyxcbiAgICAgICAgaGVpZ2h0OiAnMTAwJScsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbU2t5RG9tZVNjZW5lXSxcbiAgICB9O1xuXG4gICAgdGhpcy5nYW1lID0gbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG4gICAgdGhpcy5nYW1lLnNjZW5lLnN0YXJ0KCdTa3lEb21lU2NlbmUnLCB7XG4gICAgICBidXM6IHRoaXMuYnVzLFxuICAgICAgaW5pdGlhbFN0YXRlOiBnZXRTa3lTdGF0ZUlkKHRoaXMuYWdlLCB0aGlzLmV4cGFuc2lvbiksXG4gICAgfSk7XG5cbiAgICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgICB0aGlzLmdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgICAgY29uc3QgY2FudmFzID0gdGhpcy5nYW1lLmNhbnZhcztcbiAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBTbW9vdGggU1ZHIHJlZHNoaWZ0IHdhdmUgYW5pbWF0aW9uIGxvb3Agc3luY2hyb25pemVkIHdpdGggckFGXG4gICAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGlja1VpID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKChub3cgLSBsYXN0VGltZSkgLyAxMDAwLCAwLjA1KTtcbiAgICAgIGxhc3RUaW1lID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVXYXZlU3ZnKGR0KTtcbiAgICAgICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuICAgICAgfVxuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2tVaSk7XG4gICAgfTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGlja1VpKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEV4cGVyaWVuY2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5VG91clN0ZXAoKTtcblxuICAgIHRoaXMuYWdlID0gJ2luZmluaXRlJztcbiAgICB0aGlzLmV4cGFuc2lvbiA9ICdzdGF0aWMnO1xuICAgIHRoaXMuc2NlbmU/LnNldFRpdGxlRGVtb01vZGUoZmFsc2UpO1xuICAgIHRoaXMuc2NlbmU/LmFwcGx5U2t5U3RhdGUoJ2luZmluaXRlX3N0YXRpYycsIHRydWUpO1xuXG4gICAgdGhpcy5odWQuc2hvd0dhbWVwbGF5SHVkKCk7XG4gICAgdGhpcy5odWQudXBkYXRlQ29zbW9sb2d5VUkodGhpcy5hZ2UsIHRoaXMuZXhwYW5zaW9uLCB0aGlzLmRpc2NvdmVyZWQpO1xuXG4gICAgLy8gQWx3YXlzIGJlZ2luIHdpdGggdGhlIHdlbGNvbWluZyBpbnRlcmFjdGl2ZSBzdGVwLWJ5LXN0ZXAgdHV0b3JpYWwgdG91clxuICAgIHRoaXMuaHVkLnN0YXJ0VG91cigpO1xuICAgIHRoaXMuc3luY1B1YmxpY1N0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0QWdlKG5leHRBZ2U6IFVuaXZlcnNlQWdlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHRoaXMuc3RhcnRFeHBlcmllbmNlKCk7XG4gICAgaWYgKHRoaXMuYWdlID09PSBuZXh0QWdlKSByZXR1cm47XG5cbiAgICB0aGlzLmFnZSA9IG5leHRBZ2U7XG4gICAgdGhpcy5hdWRpby5wbGF5VG9nZ2xlQ2xpY2soKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEyKTtcbiAgICB0aGlzLm9uQ29zbW9sb2d5Q2hhbmdlZCgnYWdlLWNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRFeHBhbnNpb24obmV4dEV4cGFuc2lvbjogQ29zbWljRXhwYW5zaW9uKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHRoaXMuc3RhcnRFeHBlcmllbmNlKCk7XG4gICAgaWYgKHRoaXMuZXhwYW5zaW9uID09PSBuZXh0RXhwYW5zaW9uKSByZXR1cm47XG5cbiAgICBjb25zdCB0dXJuaW5nT24gPSBuZXh0RXhwYW5zaW9uID09PSAnZXhwYW5kaW5nJztcbiAgICB0aGlzLmV4cGFuc2lvbiA9IG5leHRFeHBhbnNpb247XG4gICAgdGhpcy5hdWRpby5wbGF5VG9nZ2xlQ2xpY2soKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKHR1cm5pbmdPbiA/IDE4IDogMTIpO1xuXG4gICAgaWYgKHR1cm5pbmdPbikge1xuICAgICAgLy8gV2FybSBnb2xkZW4gcmlwcGxlIGZlZWRiYWNrIGVmZmVjdCByYWRpYXRpbmcgYWNyb3NzIHRoZSBza3ktZG9tZSFcbiAgICAgIHRoaXMuc2NlbmU/LnRyaWdnZXJHb2xkZW5FeHBhbnNpb25SaXBwbGUoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUV4cGFuc2lvblJpcHBsZSgpO1xuICAgIH1cblxuICAgIHRoaXMub25Db3Ntb2xvZ3lDaGFuZ2VkKCdleHBhbnNpb24tY2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBvbkNvc21vbG9neUNoYW5nZWQoZXZlbnROYW1lOiAnYWdlLWNoYW5nZWQnIHwgJ2V4cGFuc2lvbi1jaGFuZ2VkJyk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXRlSWQgPSBnZXRTa3lTdGF0ZUlkKHRoaXMuYWdlLCB0aGlzLmV4cGFuc2lvbik7XG4gICAgY29uc3QgaXNOZXdEaXNjb3ZlcnkgPSAhdGhpcy5kaXNjb3ZlcmVkLmhhcyhzdGF0ZUlkKTtcbiAgICBjb25zdCBpc1NvbHZlZCA9IHN0YXRlSWQgPT09ICdmaW5pdGVfZXhwYW5kaW5nJztcblxuICAgIHRoaXMuZGlzY292ZXJlZC5hZGQoc3RhdGVJZCk7XG4gICAgdGhpcy5zY2VuZT8uYXBwbHlTa3lTdGF0ZShzdGF0ZUlkLCBmYWxzZSk7XG4gICAgdGhpcy5odWQudXBkYXRlQ29zbW9sb2d5VUkodGhpcy5hZ2UsIHRoaXMuZXhwYW5zaW9uLCB0aGlzLmRpc2NvdmVyZWQpO1xuICAgIHRoaXMuaHVkLm5vdGlmeVRvdXJFdmVudChldmVudE5hbWUpO1xuXG4gICAgaWYgKGlzU29sdmVkKSB7XG4gICAgICAvLyBTdGFycnkgbWlkbmlnaHQgc3BhcmtsZSBjb25ncmF0dWxhdG9yeSBjdWUgJiBqb3lmdWwgUGFyYWRveCBTb2x2ZWQgYmFubmVyIVxuICAgICAgdGhpcy5zY2VuZT8udHJpZ2dlclBhcmFkb3hTb2x2ZWRTcGFya2xlcygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGFyYWRveFNvbHZlZCgpO1xuICAgICAgdGhpcy5odWQuc2hvd1NvbHZlZEJhbm5lcigpO1xuICAgIH0gZWxzZSBpZiAoaXNOZXdEaXNjb3ZlcnkpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheURpc2NvdmVyeSgpO1xuICAgIH1cblxuICAgIC8vIEF1dG9tYXRpY2FsbHkgc2hvdyBicmllZiBmcmllbmRseSBwb3AtdXAgZXhwbGFuYXRpb24gY2FyZCB3aGVuIGRpc2NvdmVyaW5nIGEgbmV3IHN0YXRlIG9yIHNvbHZpbmcgdGhlIHBhcmFkb3hcbiAgICBpZiAodGhpcy5tb2RhbERlbGF5VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5tb2RhbERlbGF5VGltZXIpO1xuICAgICAgdGhpcy5tb2RhbERlbGF5VGltZXIgPSBudWxsO1xuICAgIH1cblxuICAgIGNvbnN0IHNob3VsZFNob3dQb3B1cCA9XG4gICAgICAoaXNOZXdEaXNjb3ZlcnkgfHwgKGlzU29sdmVkICYmICF0aGlzLmhhc0NlbGVicmF0ZWRTb2x2ZWRUaGlzU2Vzc2lvbikpICYmICF0aGlzLmh1ZC5pc1RvdXJBY3RpdmUoKTtcblxuICAgIGlmIChzaG91bGRTaG93UG9wdXApIHtcbiAgICAgIGlmIChpc1NvbHZlZCkgdGhpcy5oYXNDZWxlYnJhdGVkU29sdmVkVGhpc1Nlc3Npb24gPSB0cnVlO1xuICAgICAgdGhpcy5tb2RhbERlbGF5VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5odWQuaXNUb3VyQWN0aXZlKCkpIHtcbiAgICAgICAgICB0aGlzLmh1ZC5zaG93RXhwbGFuYXRpb25Nb2RhbChzdGF0ZUlkKTtcbiAgICAgICAgfVxuICAgICAgfSwgOTUwKTtcbiAgICB9IGVsc2UgaWYgKGlzU29sdmVkICYmIHRoaXMuaHVkLmlzVG91ckFjdGl2ZSgpKSB7XG4gICAgICAvLyBRdWV1ZSBzb2x2ZWQgY2VsZWJyYXRpb24gY2FyZCByaWdodCBhZnRlciB0b3VyIGZpbmlzaGVzIGlmIHNvbHZlZCBkdXJpbmcgdG91clxuICAgICAgdGhpcy5oYXNDZWxlYnJhdGVkU29sdmVkVGhpc1Nlc3Npb24gPSB0cnVlO1xuICAgICAgdGhpcy5wZW5kaW5nU29sdmVkUG9wdXAgPSB0cnVlO1xuICAgIH1cblxuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgdGhpcy5zeW5jUHVibGljU3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFByb2dyZXNzKCk6IHZvaWQge1xuICAgIHZvaWQgc2F2ZVN0YXRlPFBlcnNpc3RlZFByb2dyZXNzPihTVE9SQUdFX0tFWSwge1xuICAgICAgZGlzY292ZXJlZDogQXJyYXkuZnJvbSh0aGlzLmRpc2NvdmVyZWQpLFxuICAgICAgdG91ckNvbXBsZXRlZDogdGhpcy50b3VyQ29tcGxldGVkLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmRBbmRHYW1lcGFkKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0RXhwZXJpZW5jZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICBjb25zdCBrZXkgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuICAgICAgaWYgKGtleSA9PT0gJzEnIHx8IGtleSA9PT0gJ2EnKSB7XG4gICAgICAgIHRoaXMuc2V0QWdlKHRoaXMuYWdlID09PSAnaW5maW5pdGUnID8gJ2Zpbml0ZScgOiAnaW5maW5pdGUnKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnMicgfHwga2V5ID09PSAnZScpIHtcbiAgICAgICAgdGhpcy5zZXRFeHBhbnNpb24odGhpcy5leHBhbnNpb24gPT09ICdzdGF0aWMnID8gJ2V4cGFuZGluZycgOiAnc3RhdGljJyk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ3QnIHx8IGtleSA9PT0gJz8nKSB7XG4gICAgICAgIHRoaXMuaHVkLnN0YXJ0VG91cigpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdtJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVNdXRlVUkobXV0ZWQpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdlc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuaHVkLmNsb3NlTW9kYWxzKCk7XG4gICAgICAgIGlmICh0aGlzLmh1ZC5pc1RvdXJBY3RpdmUoKSkgdGhpcy5odWQuZW5kVG91cigpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICAgIGNvbnN0IGp1c3RQcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBCb29sZWFuKHByZXNzZWRbaWR4XSAmJiAhdGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnNbaWR4XSk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgwKSB8fCBqdXN0UHJlc3NlZCg5KSkge1xuICAgICAgICB0aGlzLnN0YXJ0RXhwZXJpZW5jZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDApKSB7XG4gICAgICAgIHRoaXMuc2V0QWdlKHRoaXMuYWdlID09PSAnaW5maW5pdGUnID8gJ2Zpbml0ZScgOiAnaW5maW5pdGUnKTtcbiAgICAgIH0gZWxzZSBpZiAoanVzdFByZXNzZWQoMSkpIHtcbiAgICAgICAgdGhpcy5zZXRFeHBhbnNpb24odGhpcy5leHBhbnNpb24gPT09ICdzdGF0aWMnID8gJ2V4cGFuZGluZycgOiAnc3RhdGljJyk7XG4gICAgICB9IGVsc2UgaWYgKGp1c3RQcmVzc2VkKDMpKSB7XG4gICAgICAgIHRoaXMuaHVkLnN0YXJ0VG91cigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMubGFzdEdhbWVwYWRCdXR0b25zID0gcHJlc3NlZDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0UHVibGljU3RhdGUoKTogR2FtZVB1YmxpY1N0YXRlIHtcbiAgICBjb25zdCBza3lTdGF0ZSA9IGdldFNreVN0YXRlSWQodGhpcy5hZ2UsIHRoaXMuZXhwYW5zaW9uKTtcbiAgICBjb25zdCBwYXJhZG94U29sdmVkID0gc2t5U3RhdGUgPT09ICdmaW5pdGVfZXhwYW5kaW5nJztcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLmRpc2NvdmVyZWQuc2l6ZSAqIDI1ICsgKHBhcmFkb3hTb2x2ZWQgPyAxMDAgOiAwKSxcbiAgICAgIGxpdmVzOiAxLFxuICAgICAgcGxheWVyOiB7IHg6IDAuNSwgeTogMC41IH0sXG4gICAgICBhZ2U6IHRoaXMuYWdlLFxuICAgICAgZXhwYW5zaW9uOiB0aGlzLmV4cGFuc2lvbixcbiAgICAgIHNreVN0YXRlLFxuICAgICAgcGFyYWRveFNvbHZlZCxcbiAgICAgIGRpc2NvdmVyZWRDb3VudDogdGhpcy5kaXNjb3ZlcmVkLnNpemUsXG4gICAgICB0b3VyQWN0aXZlOiB0aGlzLmh1ZC5pc1RvdXJBY3RpdmUoKSxcbiAgICAgIHRvdXJTdGVwOiB0aGlzLmh1ZC5nZXRUb3VyU3RlcEluZGV4KCksXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1B1YmxpY1N0YXRlKCk6IHZvaWQge1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSB0aGlzLmdldFB1YmxpY1N0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLmdldFB1YmxpY1N0YXRlKCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnNjZW5lPy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgICAgdGhpcy5odWQudXBkYXRlV2F2ZVN2ZyhkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jUHVibGljU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuc2NlbmU/LnNldFBhdXNlZCh0cnVlKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zY2VuZT8uc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICBzZXRBZ2U6IChhZ2U6IFVuaXZlcnNlQWdlKSA9PiB0aGlzLnNldEFnZShhZ2UpLFxuICAgICAgc2V0RXhwYW5zaW9uOiAoZXhwOiBDb3NtaWNFeHBhbnNpb24pID0+IHRoaXMuc2V0RXhwYW5zaW9uKGV4cCksXG4gICAgICBzdGFydEV4cGVyaWVuY2U6ICgpID0+IHRoaXMuc3RhcnRFeHBlcmllbmNlKCksXG4gICAgICBzdGFydFRvdXI6ICgpID0+IHRoaXMuaHVkLnN0YXJ0VG91cigpLFxuICAgIH07XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IERhcmtTa3lQYXJhZG94QXBwKCk7XG52b2lkIGFwcC5ib290KCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciBhcyBLaXRBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5QXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IGtpdDogS2l0QXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmtpdCA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC40MixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZGFya19za3lfcGFyYWRveF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLmtpdC5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2Nvc21pY19hbWJpZW50Lm1wMycsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3RvZ2dsZV9jbGljay53YXYnLFxuICAgICAgICByaXBwbGU6ICdhc3NldHMvYXVkaW8vZXhwYW5zaW9uX3JpcHBsZS53YXYnLFxuICAgICAgICBzb2x2ZWQ6ICdhc3NldHMvYXVkaW8vcGFyYWRveF9zb2x2ZWQud2F2JyxcbiAgICAgICAgZGlzY292ZXJ5OiAnYXNzZXRzL2F1ZGlvL2Rpc2NvdmVyeV9jaGltZS53YXYnLFxuICAgICAgICB0b3VyOiAnYXNzZXRzL2F1ZGlvL3RvdXJfc3RlcC53YXYnLFxuICAgICAgICBwaW5nOiAnYXNzZXRzL2F1ZGlvL3NreV9waW5nLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpZiBicm93c2VyIGJsb2NrcyBkZWNvZGUgYmVmb3JlIHVubG9ja1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmtpdC51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMua2l0LnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjQyLCBmYWRlTXM6IDExMDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMua2l0LmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMua2l0LnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmtpdC50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRvZ2dsZUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMua2l0LnVubG9jaygpO1xuICAgIHRoaXMua2l0LnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNzIsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RXhwYW5zaW9uUmlwcGxlKCk6IHZvaWQge1xuICAgIHRoaXMua2l0LnVubG9jaygpO1xuICAgIHRoaXMua2l0LnBsYXlTZngoJ3JpcHBsZScsIHsgdm9sdW1lOiAwLjg1LCBtaW5HYXBNczogMTIwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQYXJhZG94U29sdmVkKCk6IHZvaWQge1xuICAgIHRoaXMua2l0LnVubG9jaygpO1xuICAgIHRoaXMua2l0LnBsYXlTZngoJ3NvbHZlZCcsIHsgdm9sdW1lOiAwLjksIG1pbkdhcE1zOiAyNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURpc2NvdmVyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmtpdC51bmxvY2soKTtcbiAgICB0aGlzLmtpdC5wbGF5U2Z4KCdkaXNjb3ZlcnknLCB7IHZvbHVtZTogMC43MiwgbWluR2FwTXM6IDE1MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VG91clN0ZXAoKTogdm9pZCB7XG4gICAgdGhpcy5raXQudW5sb2NrKCk7XG4gICAgdGhpcy5raXQucGxheVNmeCgndG91cicsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTa3lQaW5nKCk6IHZvaWQge1xuICAgIHRoaXMua2l0LnVubG9jaygpO1xuICAgIHRoaXMua2l0LnBsYXlTZngoJ3BpbmcnLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA4IH0pO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5raXQuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb3NtaWNFeHBhbnNpb24sIFNreVN0YXRlSWQsIFNreVN0YXRlSW5mbywgVG91clN0ZXAsIFVuaXZlcnNlQWdlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTa3lTdGF0ZUlkKGFnZTogVW5pdmVyc2VBZ2UsIGV4cGFuc2lvbjogQ29zbWljRXhwYW5zaW9uKTogU2t5U3RhdGVJZCB7XG4gIHJldHVybiBgJHthZ2V9XyR7ZXhwYW5zaW9ufWAgYXMgU2t5U3RhdGVJZDtcbn1cblxuZXhwb3J0IGNvbnN0IFNLWV9TVEFURVM6IFJlY29yZDxTa3lTdGF0ZUlkLCBTa3lTdGF0ZUluZm8+ID0ge1xuICBpbmZpbml0ZV9zdGF0aWM6IHtcbiAgICBpZDogJ2luZmluaXRlX3N0YXRpYycsXG4gICAgYWdlOiAnaW5maW5pdGUnLFxuICAgIGV4cGFuc2lvbjogJ3N0YXRpYycsXG4gICAgYmFkZ2VOYW1lOiAnQmxpbmRpbmcgSW5maW5pdGUgU2t5JyxcbiAgICBiYWRnZURvdENvbG9yOiAnI2ZmZjBhOCcsXG4gICAgc29sdmVkOiBmYWxzZSxcbiAgICBsaWdodFBlcmNlbnQ6IDEwMCxcbiAgICBsaWdodExhYmVsOiAnMTAwJSBcdTIwMTQgQmxpbmRpbmchJyxcbiAgICBsaWdodEZpbGxHcmFkaWVudDogJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgI2ZmY2Y2MywgI2ZmZjlkYyknLFxuICAgIGxpZ2h0RGVzYzogJ0V2ZXJ5IGxpbmUgb2Ygc2lnaHQgaGl0cyBhIHN0YXIgXHUyMDE0IHRoZSB3aG9sZSBza3kgYmxhemVzIGxpa2UgdGhlIFN1biEnLFxuICAgIHJlZHNoaWZ0TGFiZWw6ICcwJSBcdTIwMTQgVW5zdHJldGNoZWQnLFxuICAgIHJlZHNoaWZ0RGVzYzogJ1Zpc2libGUgc3RhcmxpZ2h0IGFycml2ZXMgYXQgZnVsbCBibGF6aW5nIGJyaWdodG5lc3MuJyxcbiAgICB3YXZlRnJlcXVlbmN5OiAxMS41LFxuICAgIHdhdmVDb2xvcjogJyNmZmYyYjInLFxuICAgIGFnZUNhcHRpb246ICdJbmZpbml0ZSBhZ2U6IHN0YXJsaWdodCBmcm9tIGV2ZXJ5IGRpc3RhbmNlIGhhcyBhbHJlYWR5IGFycml2ZWQuJyxcbiAgICBleHBhbnNpb25DYXB0aW9uOiAnU3RhdGljIHNwYWNlOiBsaWdodCB3YXZlcyB0cmF2ZWwgd2l0aG91dCBzdHJldGNoaW5nLicsXG4gICAgc2lnaHRsaW5lTWVzc2FnZTogJ1NpZ2h0bGluZSBoaXRzIGEgYmxhemluZyBzdGFyISBJbiBhbiBpbmZpbml0ZSwgc3RhdGljIHNreSwgc3RhcnMgZmlsbCBldmVyeSBnYXAuJyxcbiAgICBtb2RhbEV5ZWJyb3c6ICdUaGUgQ29zbWljIE15c3RlcnknLFxuICAgIG1vZGFsVGl0bGU6IFwiT2xiZXJzJyBQYXJhZG94OiBXaHkgSXNuJ3QgTmlnaHQgQmxpbmRpbmc/XCIsXG4gICAgbW9kYWxCb2R5OlxuICAgICAgJ0lmIHRoZSB1bml2ZXJzZSB3ZXJlIGluZmluaXRlbHkgb2xkIGFuZCBuZXZlciBjaGFuZ2VkLCBldmVyeSBzaW5nbGUgZGlyZWN0aW9uIHlvdSBsb29rIHdvdWxkIGV2ZW50dWFsbHkgbGFuZCBvbiB0aGUgc3VyZmFjZSBvZiBhIHN0YXIuIEV2ZW4gYXQgbWlkbmlnaHQsIHRoZSBlbnRpcmUgc2t5IHdvdWxkIGdsb3cgYXMgYnJpZ2h0IGFzIHRoZSBTdW4hJyxcbiAgICB2b2NhYlRlcm06IFwiV2hhdCBJcyBPbGJlcnMnIFBhcmFkb3g/XCIsXG4gICAgdm9jYWJEZWY6XG4gICAgICAnQSBmYW1vdXMgYXN0cm9ub215IHB1enpsZSBuYW1lZCBhZnRlciBIZWlucmljaCBPbGJlcnM6IGlmIHNwYWNlIGlzIGZpbGxlZCB3aXRoIHN0YXJzIGluIGV2ZXJ5IGRpcmVjdGlvbiwgd2h5IGlzIHRoZSBuaWdodCBza3kgZGFyayBpbnN0ZWFkIG9mIGJsaW5kaW5nbHkgYnJpZ2h0PycsXG4gICAgdmlzdWFsOiB7XG4gICAgICB6ZW5pdGhDb2xvcjogMHhmZmU2OTksXG4gICAgICBtaWRDb2xvcjogMHhmZmY1Y2MsXG4gICAgICBob3Jpem9uQ29sb3I6IDB4ZmZkMjc1LFxuICAgICAgYmxpbmRpbmdTaGVsbEFscGhhOiAxLjAsXG4gICAgICBtaWxreVdheUFscGhhOiAwLjAsXG4gICAgICBhZnRlcmdsb3dBbHBoYTogMC45MixcbiAgICAgIGFmdGVyZ2xvd0NvbG9yOiAweGZmZjNjNCxcbiAgICAgIHN0YXJCcmlnaHRuZXNzOiAxLjAsXG4gICAgICBzdGFyV2FybXRoOiAwLjQ4LFxuICAgICAgc3RhckNvdW50RmFjdG9yOiAxLjAsXG4gICAgICBob3Jpem9uUmltQWxwaGE6IDAuOTUsXG4gICAgICBob3Jpem9uUmltQ29sb3I6IDB4ZmZlMDhhLFxuICAgICAgd2luZG93R2xvd0FscGhhOiAwLjE1LFxuICAgICAgc2hvb3RpbmdTdGFyc0FjdGl2ZTogZmFsc2UsXG4gICAgfSxcbiAgfSxcblxuICBmaW5pdGVfc3RhdGljOiB7XG4gICAgaWQ6ICdmaW5pdGVfc3RhdGljJyxcbiAgICBhZ2U6ICdmaW5pdGUnLFxuICAgIGV4cGFuc2lvbjogJ3N0YXRpYycsXG4gICAgYmFkZ2VOYW1lOiAnRmluaXRlIEhvcml6b24gU2t5JyxcbiAgICBiYWRnZURvdENvbG9yOiAnIzdjYTNmZicsXG4gICAgc29sdmVkOiBmYWxzZSxcbiAgICBsaWdodFBlcmNlbnQ6IDM4LFxuICAgIGxpZ2h0TGFiZWw6ICczOCUgXHUyMDE0IERpbW1lZCBUd2lsaWdodCcsXG4gICAgbGlnaHRGaWxsR3JhZGllbnQ6ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICM0YjZmZDEsICM5ZWI4ZmYpJyxcbiAgICBsaWdodERlc2M6IFwiTGlnaHQgZnJvbSBzdGFycyBiZXlvbmQgMTMuOCBiaWxsaW9uIGxpZ2h0LXllYXJzIGhhc24ndCByZWFjaGVkIEVhcnRoIHlldCFcIixcbiAgICByZWRzaGlmdExhYmVsOiAnMCUgXHUyMDE0IFVuc3RyZXRjaGVkJyxcbiAgICByZWRzaGlmdERlc2M6ICdFYXJseSBjb3NtaWMgbGlnaHQgc3RheXMgdmlzaWJsZSwgbGVhdmluZyBhIGZhaW50IHR3aWxpZ2h0IGdsb3cuJyxcbiAgICB3YXZlRnJlcXVlbmN5OiAxMC41LFxuICAgIHdhdmVDb2xvcjogJyM5OWM0ZmYnLFxuICAgIGFnZUNhcHRpb246ICcxMy44IGJpbGxpb24geWVhcnMgb2xkOiBkaXN0YW50IHN0YXJsaWdodCBpcyBzdGlsbCBvbiBpdHMgd2F5IScsXG4gICAgZXhwYW5zaW9uQ2FwdGlvbjogJ1N0YXRpYyBzcGFjZTogZWFybHkgbGlnaHQgaXMgbm90IHN0cmV0Y2hlZCwgbGVhdmluZyBhIGZhaW50IHNreSBnbG93LicsXG4gICAgc2lnaHRsaW5lTWVzc2FnZTogXCJMaWdodCBmcm9tIGZhcnRoZXIgdGhhbiAxMy44IGJpbGxpb24gbGlnaHQteWVhcnMgaGFzbid0IGFycml2ZWQgeWV0IFx1MjAxNCBvbmx5IGEgZmFpbnQgZ2xvdyByZW1haW5zLlwiLFxuICAgIG1vZGFsRXllYnJvdzogJ0NsdWUgIzEgRGlzY292ZXJlZCcsXG4gICAgbW9kYWxUaXRsZTogJ0Zpbml0ZSBBZ2U6IFRoZSBVbml2ZXJzZSBIYXMgYSBCaXJ0aGRheSEnLFxuICAgIG1vZGFsQm9keTpcbiAgICAgIFwiTGlnaHQgdHJhdmVscyBzdXBlciBmYXN0XHUyMDE0MzAwLDAwMCBraWxvbWV0ZXJzIGV2ZXJ5IHNlY29uZFx1MjAxNGJ1dCBpdCdzIG5vdCBpbnN0YW50ISBCZWNhdXNlIG91ciB1bml2ZXJzZSBpcyAxMy44IGJpbGxpb24geWVhcnMgb2xkLCBzdGFybGlnaHQgZnJvbSBzdXBlci1kaXN0YW50IGdhbGF4aWVzIHNpbXBseSBoYXNuJ3QgaGFkIHRpbWUgdG8gcmVhY2ggRWFydGggeWV0LiBUaGF0IGRpbXMgdGhlIHNreSBodWdlbHksIHRob3VnaCBlYXJseSB1bnN0cmV0Y2hlZCBsaWdodCBzdGlsbCBsZWF2ZXMgYSBzb2Z0IGdsb3cuXCIsXG4gICAgdm9jYWJUZXJtOiAnV2hhdCBJcyBhIExpZ2h0LVllYXI/JyxcbiAgICB2b2NhYkRlZjpcbiAgICAgICdBIGxpZ2h0LXllYXIgaXMgdGhlIGRpc3RhbmNlIGxpZ2h0IHRyYXZlbHMgaW4gb25lIHdob2xlIHllYXIgKG5lYXJseSAxMCB0cmlsbGlvbiBrbSkuIExvb2tpbmcgZmFyIGludG8gc3BhY2UgaXMgbGlrZSBsb29raW5nIGJhY2sgaW4gdGltZSEnLFxuICAgIHZpc3VhbDoge1xuICAgICAgemVuaXRoQ29sb3I6IDB4MTgyNTUyLFxuICAgICAgbWlkQ29sb3I6IDB4MmIzZTc4LFxuICAgICAgaG9yaXpvbkNvbG9yOiAweDRmNjQ5YyxcbiAgICAgIGJsaW5kaW5nU2hlbGxBbHBoYTogMC4wOCxcbiAgICAgIG1pbGt5V2F5QWxwaGE6IDAuMjUsXG4gICAgICBhZnRlcmdsb3dBbHBoYTogMC4zNixcbiAgICAgIGFmdGVyZ2xvd0NvbG9yOiAweDdlOTZkOSxcbiAgICAgIHN0YXJCcmlnaHRuZXNzOiAwLjg1LFxuICAgICAgc3Rhcldhcm10aDogMC4xOCxcbiAgICAgIHN0YXJDb3VudEZhY3RvcjogMC43MixcbiAgICAgIGhvcml6b25SaW1BbHBoYTogMC4zMixcbiAgICAgIGhvcml6b25SaW1Db2xvcjogMHg3Y2EzZmYsXG4gICAgICB3aW5kb3dHbG93QWxwaGE6IDAuNzIsXG4gICAgICBzaG9vdGluZ1N0YXJzQWN0aXZlOiBmYWxzZSxcbiAgICB9LFxuICB9LFxuXG4gIGluZmluaXRlX2V4cGFuZGluZzoge1xuICAgIGlkOiAnaW5maW5pdGVfZXhwYW5kaW5nJyxcbiAgICBhZ2U6ICdpbmZpbml0ZScsXG4gICAgZXhwYW5zaW9uOiAnZXhwYW5kaW5nJyxcbiAgICBiYWRnZU5hbWU6ICdSZWRzaGlmdGVkIEVuZGxlc3MgR2xvdycsXG4gICAgYmFkZ2VEb3RDb2xvcjogJyNmZjhiNGEnLFxuICAgIHNvbHZlZDogZmFsc2UsXG4gICAgbGlnaHRQZXJjZW50OiA1MixcbiAgICBsaWdodExhYmVsOiAnNTIlIFx1MjAxNCBXYXJtICYgRGltbWVkJyxcbiAgICBsaWdodEZpbGxHcmFkaWVudDogJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgI2I4NDIyMiwgI2ZmOTk0ZiknLFxuICAgIGxpZ2h0RGVzYzogJ0V4cGFuZGluZyBzcGFjZSB3ZWFrZW5zIGFuY2llbnQgc3RhcmxpZ2h0LCBsZWF2aW5nIGEgd2FybSBhbWJlciBnbG93LicsXG4gICAgcmVkc2hpZnRMYWJlbDogJzgyJSBcdTIwMTQgU3RyZXRjaGVkIFJlZCcsXG4gICAgcmVkc2hpZnREZXNjOiAnU3BhY2Ugc3RyZXRjaGVzIGxpZ2h0IHdhdmVzIHRvd2FyZCBkaW0gcmVkIGFuZCBpbmZyYXJlZCEnLFxuICAgIHdhdmVGcmVxdWVuY3k6IDQuMixcbiAgICB3YXZlQ29sb3I6ICcjZmY4MjQ3JyxcbiAgICBhZ2VDYXB0aW9uOiAnSW5maW5pdGUgYWdlOiBlbmRsZXNzIHN0YXJzIHN0aWxsIGtlZXAgYSB3YXJtIHJlZHNoaWZ0ZWQgc2t5IGdsb3cuJyxcbiAgICBleHBhbnNpb25DYXB0aW9uOiAnRXhwYW5kaW5nIHNwYWNlOiBsaWdodCB3YXZlcyBzdHJldGNoIG91dCBhbmQgbG9zZSBlbmVyZ3khJyxcbiAgICBzaWdodGxpbmVNZXNzYWdlOiAnU3BhY2Ugc3RyZXRjaGVkIHRoaXMgc3RhcmxpZ2h0IGludG8gZGltbWVyIHJlZCBhbmQgaW5mcmFyZWQgd2F2ZXMgXHUyMDE0IGNvb2xlciwgYnV0IHN0aWxsIGdsb3dpbmchJyxcbiAgICBtb2RhbEV5ZWJyb3c6ICdDbHVlICMyIERpc2NvdmVyZWQnLFxuICAgIG1vZGFsVGl0bGU6ICdDb3NtaWMgRXhwYW5zaW9uIFN0cmV0Y2hlcyBTdGFybGlnaHQhJyxcbiAgICBtb2RhbEJvZHk6XG4gICAgICAnT3VyIHVuaXZlcnNlIGlzIGV4cGFuZGluZ1x1MjAxNHNwYWNlIGl0c2VsZiBpcyBnZW50bHkgc3RyZXRjaGluZyEgQXMgc3RhcmxpZ2h0IHRyYXZlbHMgYWNyb3NzIHN0cmV0Y2hpbmcgc3BhY2UsIGl0cyB3YXZlcyBzdHJldGNoIG91dCB0b28sIHNoaWZ0aW5nIGZyb20gYnJpZ2h0IHZpc2libGUgY29sb3JzIGludG8gZGltbWVyIHJlZCBsaWdodCBhbmQgaW52aXNpYmxlIG1pY3Jvd2F2ZXMuIFN0aWxsLCBpZiB0aGUgdW5pdmVyc2Ugd2VyZSBpbmZpbml0ZWx5IG9sZCwgYSB3YXJtIGdsb3cgd291bGQgbGluZ2VyLicsXG4gICAgdm9jYWJUZXJtOiAnV2hhdCBJcyBSZWRzaGlmdD8nLFxuICAgIHZvY2FiRGVmOlxuICAgICAgJ0ltYWdpbmUgZHJhd2luZyBhIHNxdWlnZ2x5IHdhdmUgb24gYSBydWJiZXIgYmFuZCBhbmQgcHVsbGluZyBpdCB3aWRlci4gV2hlbiBzcGFjZSBleHBhbmRzLCBsaWdodCB3YXZlcyBzdHJldGNoIGxvbmdlciBhbmQgc2hpZnQgdG93YXJkIHRoZSByZWQgZW5kIG9mIHRoZSByYWluYm93XHUyMDE0YSBwaGVub21lbm9uIGNhbGxlZCByZWRzaGlmdCEnLFxuICAgIHZpc3VhbDoge1xuICAgICAgemVuaXRoQ29sb3I6IDB4NDIxODE0LFxuICAgICAgbWlkQ29sb3I6IDB4N2QzMjFjLFxuICAgICAgaG9yaXpvbkNvbG9yOiAweGM5NmMzMCxcbiAgICAgIGJsaW5kaW5nU2hlbGxBbHBoYTogMC4yMixcbiAgICAgIG1pbGt5V2F5QWxwaGE6IDAuMTIsXG4gICAgICBhZnRlcmdsb3dBbHBoYTogMC41MixcbiAgICAgIGFmdGVyZ2xvd0NvbG9yOiAweGU2NzMzNSxcbiAgICAgIHN0YXJCcmlnaHRuZXNzOiAwLjc4LFxuICAgICAgc3Rhcldhcm10aDogMC45NixcbiAgICAgIHN0YXJDb3VudEZhY3RvcjogMC44NixcbiAgICAgIGhvcml6b25SaW1BbHBoYTogMC41MixcbiAgICAgIGhvcml6b25SaW1Db2xvcjogMHhmZjhkNDcsXG4gICAgICB3aW5kb3dHbG93QWxwaGE6IDAuNTUsXG4gICAgICBzaG9vdGluZ1N0YXJzQWN0aXZlOiBmYWxzZSxcbiAgICB9LFxuICB9LFxuXG4gIGZpbml0ZV9leHBhbmRpbmc6IHtcbiAgICBpZDogJ2Zpbml0ZV9leHBhbmRpbmcnLFxuICAgIGFnZTogJ2Zpbml0ZScsXG4gICAgZXhwYW5zaW9uOiAnZXhwYW5kaW5nJyxcbiAgICBiYWRnZU5hbWU6ICdcdTI2MDUgUGFyYWRveCBTb2x2ZWQhIFJlYWwgTWlkbmlnaHQgU2t5JyxcbiAgICBiYWRnZURvdENvbG9yOiAnIzdlZjBiNScsXG4gICAgc29sdmVkOiB0cnVlLFxuICAgIGxpZ2h0UGVyY2VudDogNCxcbiAgICBsaWdodExhYmVsOiAnNCUgXHUyMDE0IFJlYWwgTmlnaHQgU2t5IScsXG4gICAgbGlnaHRGaWxsR3JhZGllbnQ6ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICMyYjVjZTAsICM3ZWYwYjUpJyxcbiAgICBsaWdodERlc2M6ICdEaXN0YW50IHN0YXJsaWdodCBpcyBzdGlsbCB0cmF2ZWxpbmcsIGFuZCBhbmNpZW50IGdsb3cgaXMgaW52aXNpYmxlIScsXG4gICAgcmVkc2hpZnRMYWJlbDogJzk2JSBcdTIwMTQgSW52aXNpYmxlIE1pY3Jvd2F2ZXMnLFxuICAgIHJlZHNoaWZ0RGVzYzogJ0FuY2llbnQgY29zbWljIGxpZ2h0IGlzIHN0cmV0Y2hlZCBmYXIgYmV5b25kIHdoYXQgaHVtYW4gZXllcyBzZWUhJyxcbiAgICB3YXZlRnJlcXVlbmN5OiAyLjMsXG4gICAgd2F2ZUNvbG9yOiAnI2ZmNjY1OScsXG4gICAgYWdlQ2FwdGlvbjogJzEzLjggYmlsbGlvbiB5ZWFycyBvbGQ6IGZhcnRoZXN0IHN0YXJsaWdodCBoYXMgbm90IGFycml2ZWQgeWV0LicsXG4gICAgZXhwYW5zaW9uQ2FwdGlvbjogJ0V4cGFuZGluZyBzcGFjZTogYW5jaWVudCBsaWdodCBpcyBzdHJldGNoZWQgaW50byBpbnZpc2libGUgbWljcm93YXZlcyEnLFxuICAgIHNpZ2h0bGluZU1lc3NhZ2U6ICdSZWFsIG1pZG5pZ2h0IHNreSEgQmV0d2VlbiB0aGUgc3RhcnMsIGFuY2llbnQgY29zbWljIGxpZ2h0IGlzIHN0cmV0Y2hlZCBpbnRvIGludmlzaWJsZSBtaWNyb3dhdmVzLicsXG4gICAgbW9kYWxFeWVicm93OiAnXHUyNzI2IFBhcmFkb3ggU29sdmVkISBcdTI3MjYnLFxuICAgIG1vZGFsVGl0bGU6ICdOb3cgWW91IEtub3cgV2h5IHRoZSBOaWdodCBTa3kgSXMgRGFyayEnLFxuICAgIG1vZGFsQm9keTpcbiAgICAgIFwiWW91IHNvbHZlZCBPbGJlcnMnIFBhcmFkb3ghIE91ciBuaWdodCBza3kgaXMgZGFyayBiZWNhdXNlIFRXTyBjb3NtaWMgdHJ1dGhzIHdvcmsgdG9nZXRoZXI6ICgxKSBvdXIgdW5pdmVyc2UgaXMgMTMuOCBiaWxsaW9uIHllYXJzIG9sZCwgc28gc3RhcmxpZ2h0IGZyb20gdGhlIGZhcnRoZXN0IHJlYWNoZXMgaGFzbid0IGFycml2ZWQgeWV0LCBBTkQgKDIpIGNvc21pYyBleHBhbnNpb24gc3RyZXRjaGVzIHRoZSBvbGRlc3QgbGlnaHQgaW50byBpbnZpc2libGUgbWljcm93YXZlcyBvdXIgZXllcyBjYW4ndCBzZWUhXCIsXG4gICAgdm9jYWJUZXJtOiAnUmVhbC1Xb3JsZCBBc3Ryb25vbXkgQ29ubmVjdGlvbicsXG4gICAgdm9jYWJEZWY6XG4gICAgICAnQXN0cm9ub21lcnMgZGV0ZWN0IHRoYXQgc3RyZXRjaGVkIGFuY2llbnQgbGlnaHQgdG9kYXkgd2l0aCByYWRpbyB0ZWxlc2NvcGVzXHUyMDE0aXQgaXMgY2FsbGVkIHRoZSBDb3NtaWMgTWljcm93YXZlIEJhY2tncm91bmQsIHRoZSBmYWludCBlY2hvIG9mIG91ciB5b3VuZyB1bml2ZXJzZSEnLFxuICAgIHZpc3VhbDoge1xuICAgICAgemVuaXRoQ29sb3I6IDB4MDQwNzE1LFxuICAgICAgbWlkQ29sb3I6IDB4MDkxMTJiLFxuICAgICAgaG9yaXpvbkNvbG9yOiAweDEzMjI0YSxcbiAgICAgIGJsaW5kaW5nU2hlbGxBbHBoYTogMC4wLFxuICAgICAgbWlsa3lXYXlBbHBoYTogMC45MixcbiAgICAgIGFmdGVyZ2xvd0FscGhhOiAwLjA0LFxuICAgICAgYWZ0ZXJnbG93Q29sb3I6IDB4MWQzNTZiLFxuICAgICAgc3RhckJyaWdodG5lc3M6IDAuOTUsXG4gICAgICBzdGFyV2FybXRoOiAwLjA2LFxuICAgICAgc3RhckNvdW50RmFjdG9yOiAwLjYyLFxuICAgICAgaG9yaXpvblJpbUFscGhhOiAwLjE0LFxuICAgICAgaG9yaXpvblJpbUNvbG9yOiAweDVkOGZmZixcbiAgICAgIHdpbmRvd0dsb3dBbHBoYTogMS4wLFxuICAgICAgc2hvb3RpbmdTdGFyc0FjdGl2ZTogdHJ1ZSxcbiAgICB9LFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFNLWV9TVEFURV9PUkRFUjogU2t5U3RhdGVJZFtdID0gW1xuICAnaW5maW5pdGVfc3RhdGljJyxcbiAgJ2Zpbml0ZV9zdGF0aWMnLFxuICAnaW5maW5pdGVfZXhwYW5kaW5nJyxcbiAgJ2Zpbml0ZV9leHBhbmRpbmcnLFxuXTtcblxuZXhwb3J0IGNvbnN0IFRPVVJfU1RFUFM6IFRvdXJTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogJ3dlbGNvbWUnLFxuICAgIHRhcmdldFNlbGVjdG9yOiBudWxsLFxuICAgIHRpdGxlOiAnTG9vayBVcCBhdCBUaGlzIEJsaW5kaW5nIFNreSEnLFxuICAgIGJvZHk6IFwiUmlnaHQgbm93LCBvdXIgc2ltdWxhdG9yIGlzIHNldCB0byBhbiBJbmZpbml0ZSwgU3RhdGljIHVuaXZlcnNlLiBCZWNhdXNlIGV2ZXJ5IGxpbmUgb2Ygc2lnaHQgaGl0cyBhIHN0YXIsIHRoZSB3aG9sZSBuaWdodCBza3kgYmxhemVzIGxpa2UgdGhlIFN1biEgTGV0J3MgZGlzY292ZXIgd2h5IHJlYWwgbmlnaHRzIGFyZSBkYXJrLlwiLFxuICAgIG5leHRMYWJlbDogJ1N0YXJ0IFRvdXIgXHUyMTkyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWdlJyxcbiAgICB0YXJnZXRTZWxlY3RvcjogJyNjYXJkLWFnZScsXG4gICAgdGl0bGU6ICdTdGVwIDE6IFNldCB0aGUgVW5pdmVyc2UgQWdlJyxcbiAgICBib2R5OiAnVHJ5IHN3aXRjaGluZyBVbml2ZXJzZSBBZ2UgZnJvbSBJbmZpbml0ZSB0byAxMy44IEJpbGxpb24gWWVhcnMhIFdhdGNoIHdoYXQgaGFwcGVucyB3aGVuIGRpc3RhbnQgc3RhcmxpZ2h0IGhhcyBub3QgaGFkIGVub3VnaCB0aW1lIHRvIHJlYWNoIEVhcnRoIHlldC4nLFxuICAgIG5leHRMYWJlbDogJ05leHQgXHUyMTkyJyxcbiAgICBhZHZhbmNlT25FdmVudDogJ2FnZS1jaGFuZ2VkJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZXhwYW5zaW9uJyxcbiAgICB0YXJnZXRTZWxlY3RvcjogJyNjYXJkLWV4cGFuc2lvbicsXG4gICAgdGl0bGU6ICdTdGVwIDI6IFR1cm4gT24gQ29zbWljIEV4cGFuc2lvbicsXG4gICAgYm9keTogJ05vdyBzd2l0Y2ggQ29zbWljIEV4cGFuc2lvbiB0byBPbiAoRXhwYW5kaW5nKSEgV2F0Y2ggdGhlIHdhcm0gZ29sZGVuIHJpcHBsZSBzdHJldGNoIHNwYWNlIGl0c2VsZlx1MjAxNHNoaWZ0aW5nIGFuY2llbnQgbGlnaHQgaW50byB3YXZlcyB0b28gbG9uZyBmb3IgaHVtYW4gZXllcyB0byBzZWUuJyxcbiAgICBuZXh0TGFiZWw6ICdOZXh0IFx1MjE5MicsXG4gICAgYWR2YW5jZU9uRXZlbnQ6ICdleHBhbnNpb24tY2hhbmdlZCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21ldGVyJyxcbiAgICB0YXJnZXRTZWxlY3RvcjogJyNtZXRlci1wYW5lbCcsXG4gICAgdGl0bGU6ICdXYXRjaCB0aGUgU3RhcmxpZ2h0ICYgUmVkc2hpZnQgTWV0ZXInLFxuICAgIGJvZHk6ICdUaGVzZSBsaXZlIGdhdWdlcyBzaG93IGhvdyBtdWNoIHN0YXJsaWdodCByZWFjaGVzIEVhcnRoIGFuZCBob3cgc3RyZXRjaGVkIChyZWRzaGlmdGVkKSBsaWdodCB3YXZlcyBiZWNvbWUuIFRhcCBhbnl3aGVyZSBpbiB0aGUgc2t5IHRvIGluc3BlY3QgYSBsaW5lIG9mIHNpZ2h0LCBhbmQgdHJ5IGFsbCA0IGNvbWJpbmF0aW9ucyEnLFxuICAgIG5leHRMYWJlbDogJ0V4cGxvcmUgdGhlIFNreSEnLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgU0tZX1NUQVRFUyB9IGZyb20gJy4uL2Nvc21vbG9neSc7XG5pbXBvcnQgdHlwZSB7IFNreVN0YXRlSWQsIFNreVZpc3VhbFBhcmFtcyB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFN0YXJEYXRhIHtcbiAgbng6IG51bWJlcjsgLy8gbm9ybWFsaXplZCAwLi4xXG4gIG55OiBudW1iZXI7IC8vIG5vcm1hbGl6ZWQgMC4uMC44NCAoYWJvdmUgaG9yaXpvbilcbiAgc2l6ZTogbnVtYmVyO1xuICBiYXNlQWxwaGE6IG51bWJlcjtcbiAgdHdpbmtsZVNwZWVkOiBudW1iZXI7XG4gIHR3aW5rbGVQaGFzZTogbnVtYmVyO1xuICB0ZW1wVGludDogbnVtYmVyOyAvLyAwID0gYmx1ZS13aGl0ZSwgMC41ID0gd2hpdGUtZ29sZCwgMSA9IHdhcm0gb3JhbmdlXG4gIHRpZXI6IG51bWJlcjsgLy8gMCA9IHByaW1hcnkgYnJpZ2h0LCAxID0gbWlkLCAyID0gZGVlcCBkZW5zZSBzaGVsbFxufVxuXG5pbnRlcmZhY2UgR29sZGVuUmlwcGxlIHtcbiAgYWdlOiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIGRlbGF5OiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBvcmlnaW5YOiBudW1iZXI7XG4gIG9yaWdpblk6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIE1pZG5pZ2h0U3BhcmtsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhZ2U6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICByb3RhdGlvbjogbnVtYmVyO1xuICBzcGluOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTaG9vdGluZ1N0YXIge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYWdlOiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIGxlbmd0aDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU2lnaHRsaW5lUHVsc2Uge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgYWdlOiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmZ1bmN0aW9uIGxlcnAoYTogbnVtYmVyLCBiOiBudW1iZXIsIHQ6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBhICsgKGIgLSBhKSAqIHQ7XG59XG5cbmZ1bmN0aW9uIGxlcnBDb2xvcihjMTogbnVtYmVyLCBjMjogbnVtYmVyLCB0OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCByMSA9IChjMSA+PiAxNikgJiAweGZmO1xuICBjb25zdCBnMSA9IChjMSA+PiA4KSAmIDB4ZmY7XG4gIGNvbnN0IGIxID0gYzEgJiAweGZmO1xuICBjb25zdCByMiA9IChjMiA+PiAxNikgJiAweGZmO1xuICBjb25zdCBnMiA9IChjMiA+PiA4KSAmIDB4ZmY7XG4gIGNvbnN0IGIyID0gYzIgJiAweGZmO1xuICBjb25zdCByID0gTWF0aC5yb3VuZChsZXJwKHIxLCByMiwgdCkpO1xuICBjb25zdCBnID0gTWF0aC5yb3VuZChsZXJwKGcxLCBnMiwgdCkpO1xuICBjb25zdCBiID0gTWF0aC5yb3VuZChsZXJwKGIxLCBiMiwgdCkpO1xuICByZXR1cm4gKHIgPDwgMTYpIHwgKGcgPDwgOCkgfCBiO1xufVxuXG5leHBvcnQgY2xhc3MgU2t5RG9tZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBidXMhOiBFdmVudEVtaXR0ZXI7XG4gIHByaXZhdGUgc2t5R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZWZmZWN0c0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG1pbGt5V2F5SW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgaG9yaXpvbkltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGhvcml6b25SaW1HcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHN0YXJzOiBTdGFyRGF0YVtdID0gW107XG4gIHByaXZhdGUgYmxpbmRpbmdEaXNjczogQXJyYXk8eyBueDogbnVtYmVyOyBueTogbnVtYmVyOyByOiBudW1iZXI7IHBoYXNlOiBudW1iZXI7IHNwZWVkOiBudW1iZXIgfT4gPSBbXTtcbiAgcHJpdmF0ZSByaXBwbGVzOiBHb2xkZW5SaXBwbGVbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrbGVzOiBNaWRuaWdodFNwYXJrbGVbXSA9IFtdO1xuICBwcml2YXRlIHNob290aW5nU3RhcnM6IFNob290aW5nU3RhcltdID0gW107XG4gIHByaXZhdGUgc2lnaHRsaW5lUHVsc2VzOiBTaWdodGxpbmVQdWxzZVtdID0gW107XG5cbiAgcHJpdmF0ZSBjdXJyZW50VmlzdWFsITogU2t5VmlzdWFsUGFyYW1zO1xuICBwcml2YXRlIHRhcmdldFZpc3VhbCE6IFNreVZpc3VhbFBhcmFtcztcbiAgcHJpdmF0ZSBjdXJyZW50U3RhdGVJZDogU2t5U3RhdGVJZCA9ICdpbmZpbml0ZV9zdGF0aWMnO1xuXG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgbmV4dE1ldGVvclRpbWUgPSAzLjI7XG4gIHByaXZhdGUgdGl0bGVEZW1vTW9kZSA9IHRydWU7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdTa3lEb21lU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGluaXQoZGF0YT86IHsgYnVzPzogRXZlbnRFbWl0dGVyOyBpbml0aWFsU3RhdGU/OiBTa3lTdGF0ZUlkIH0pOiB2b2lkIHtcbiAgICB0aGlzLmJ1cyA9IGRhdGE/LmJ1cyA/PyBuZXcgRXZlbnRFbWl0dGVyKCk7XG4gICAgdGhpcy5jdXJyZW50U3RhdGVJZCA9IGRhdGE/LmluaXRpYWxTdGF0ZSA/PyAnaW5maW5pdGVfc3RhdGljJztcbiAgICB0aGlzLmN1cnJlbnRWaXN1YWwgPSB7IC4uLlNLWV9TVEFURVNbdGhpcy5jdXJyZW50U3RhdGVJZF0udmlzdWFsIH07XG4gICAgdGhpcy50YXJnZXRWaXN1YWwgPSB7IC4uLlNLWV9TVEFURVNbdGhpcy5jdXJyZW50U3RhdGVJZF0udmlzdWFsIH07XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLm5leHRNZXRlb3JUaW1lID0gMy4wO1xuICAgIHRoaXMudGl0bGVEZW1vTW9kZSA9IHRydWU7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnJpcHBsZXMgPSBbXTtcbiAgICB0aGlzLnNwYXJrbGVzID0gW107XG4gICAgdGhpcy5zaG9vdGluZ1N0YXJzID0gW107XG4gICAgdGhpcy5zaWdodGxpbmVQdWxzZXMgPSBbXTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3NreV9taWRuaWdodF9uZWJ1bGEnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdza3lfbWlkbmlnaHRfbmVidWxhJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9za3lfbWlkbmlnaHRfbmVidWxhLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdob3Jpem9uX3NpbGhvdWV0dGUnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdob3Jpem9uX3NpbGhvdWV0dGUnLCAnYXNzZXRzL2JhY2tncm91bmRzL2hvcml6b25fc2lsaG91ZXR0ZS5wbmcnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuaW5pdFN0YXJmaWVsZCgpO1xuXG4gICAgLy8gMS4gRHluYW1pYyBza3ktZG9tZSBncmFkaWVudCAmIGJsYXppbmcgc3Rhci1zaGVsbHNcbiAgICB0aGlzLnNreUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIEx1bWlub3VzIE1pbGt5IFdheSBiYWNrZHJvcCAoZmFkZWQgaW4gZHVyaW5nIHJlYWwgbWlkbmlnaHQgLyB0d2lsaWdodCBza2llcylcbiAgICB0aGlzLm1pbGt5V2F5SW1hZ2UgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHRoaXMuc2NhbGUud2lkdGggKiAwLjUsIHRoaXMuc2NhbGUuaGVpZ2h0ICogMC40NSwgJ3NreV9taWRuaWdodF9uZWJ1bGEnKVxuICAgICAgLnNldERlcHRoKDEpXG4gICAgICAuc2V0QWxwaGEodGhpcy5jdXJyZW50VmlzdWFsLm1pbGt5V2F5QWxwaGEpO1xuXG4gICAgLy8gMy4gU3RhcnMsIGdvbGRlbiBleHBhbnNpb24gcmlwcGxlcywgc3RhcnJ5IHNwYXJrbGVzLCBzaG9vdGluZyBzdGFycywgc2lnaHRsaW5lIHJldGljbGVzXG4gICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuXG4gICAgLy8gNC4gQmFja2xpdCBob3Jpem9uIHJpbSBnbG93XG4gICAgdGhpcy5ob3Jpem9uUmltR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuXG4gICAgLy8gNS4gT2JzZXJ2YXRvcnkgJiBwaW5lIGhpbGxzIGZvcmVncm91bmQgc2lsaG91ZXR0ZVxuICAgIHRoaXMuaG9yaXpvbkltYWdlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh0aGlzLnNjYWxlLndpZHRoICogMC41LCB0aGlzLnNjYWxlLmhlaWdodCwgJ2hvcml6b25fc2lsaG91ZXR0ZScpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCg0KTtcblxuICAgIHRoaXMuaGFuZGxlUmVzaXplKHRoaXMuc2NhbGUuZ2FtZVNpemUpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcblxuICAgIC8vIEludGVyYWN0aXZlIHNreSB0YXAgZm9yIHNpZ2h0bGluZSBwcm9iZVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy50aXRsZURlbW9Nb2RlKSByZXR1cm47XG4gICAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgICAvLyBPbmx5IHByb2JlIHRoZSBza3kgYXJlYSBhYm92ZSB0aGUgaG9yaXpvbiBzaWxob3VldHRlXG4gICAgICBpZiAocG9pbnRlci55ID4gaCAqIDAuODApIHJldHVybjtcbiAgICAgIHRoaXMuc3Bhd25TaWdodGxpbmVQdWxzZShwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdza3ktdGFwJywgeyB4OiBwb2ludGVyLngsIHk6IHBvaW50ZXIueSB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVuZGVyU2t5RnJhbWUoKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzY2VuZS1yZWFkeScsIHRoaXMpO1xuICB9XG5cbiAgcHVibGljIHNldFRpdGxlRGVtb01vZGUoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZURlbW9Nb2RlID0gYWN0aXZlO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIGFwcGx5U2t5U3RhdGUoc3RhdGVJZDogU2t5U3RhdGVJZCwgaW1tZWRpYXRlID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRTdGF0ZUlkID0gc3RhdGVJZDtcbiAgICB0aGlzLnRhcmdldFZpc3VhbCA9IHsgLi4uU0tZX1NUQVRFU1tzdGF0ZUlkXS52aXN1YWwgfTtcbiAgICBpZiAoaW1tZWRpYXRlKSB7XG4gICAgICB0aGlzLmN1cnJlbnRWaXN1YWwgPSB7IC4uLnRoaXMudGFyZ2V0VmlzdWFsIH07XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJHb2xkZW5FeHBhbnNpb25SaXBwbGUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IG9yaWdpblggPSB3ICogMC41O1xuICAgIGNvbnN0IG9yaWdpblkgPSBoICogMC40MjtcbiAgICBjb25zdCBtYXhSYWRpdXMgPSBNYXRoLmh5cG90KHcsIGgpICogMC43ODtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICB0aGlzLnJpcHBsZXMucHVzaCh7XG4gICAgICAgIGFnZTogMCxcbiAgICAgICAgZHVyYXRpb246IDEuNTUgKyBpICogMC4yMixcbiAgICAgICAgZGVsYXk6IGkgKiAwLjE3LFxuICAgICAgICBtYXhSYWRpdXMsXG4gICAgICAgIG9yaWdpblgsXG4gICAgICAgIG9yaWdpblksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclBhcmFkb3hTb2x2ZWRTcGFya2xlcygpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgcGFsZXR0ZSA9IFsweGZmZjZjYywgMHhmZmUwODIsIDB4YThlMGZmLCAweDdlZjBiNSwgMHhmZmZmZmZdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTI7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoaSAvIDUyKSAqIE1hdGguUEkgKiAyICsgTWF0aC5yYW5kb20oKSAqIDAuNDtcbiAgICAgIGNvbnN0IGRpc3QgPSAwLjA4ICsgTWF0aC5yYW5kb20oKSAqIDAuNDQ7XG4gICAgICBjb25zdCB4ID0gdyAqICgwLjUgKyBNYXRoLmNvcyhhbmdsZSkgKiBkaXN0ICogMS4xNSk7XG4gICAgICBjb25zdCB5ID0gaCAqICgwLjM2ICsgTWF0aC5zaW4oYW5nbGUpICogZGlzdCAqIDAuNjUpO1xuICAgICAgdGhpcy5zcGFya2xlcy5wdXNoKHtcbiAgICAgICAgeDogUGhhc2VyLk1hdGguQ2xhbXAoeCwgMjQsIHcgLSAyNCksXG4gICAgICAgIHk6IFBoYXNlci5NYXRoLkNsYW1wKHksIDMyLCBoICogMC43NiksXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOCxcbiAgICAgICAgdnk6IC0xMCAtIE1hdGgucmFuZG9tKCkgKiAyNCxcbiAgICAgICAgYWdlOiAtTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIGR1cmF0aW9uOiAxLjUgKyBNYXRoLnJhbmRvbSgpICogMS4xLFxuICAgICAgICBzaXplOiA1ICsgTWF0aC5yYW5kb20oKSAqIDksXG4gICAgICAgIGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0sXG4gICAgICAgIHJvdGF0aW9uOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSxcbiAgICAgICAgc3BpbjogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMi40LFxuICAgICAgfSk7XG4gICAgfVxuICAgIC8vIEFsc28gc2VuZCBhIGdyYWNlZnVsIHNob290aW5nIHN0YXIgYWNyb3NzIHRoZSBuZXdseSByZXZlYWxlZCBtaWRuaWdodCBza3lcbiAgICB0aGlzLnNwYXduU2hvb3RpbmdTdGFyKCk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25TaWdodGxpbmVQdWxzZSh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9yID1cbiAgICAgIHRoaXMuY3VycmVudFN0YXRlSWQgPT09ICdpbmZpbml0ZV9zdGF0aWMnXG4gICAgICAgID8gMHhmZmYzYjBcbiAgICAgICAgOiB0aGlzLmN1cnJlbnRTdGF0ZUlkID09PSAnaW5maW5pdGVfZXhwYW5kaW5nJ1xuICAgICAgICAgID8gMHhmZjk0NGRcbiAgICAgICAgICA6IHRoaXMuY3VycmVudFN0YXRlSWQgPT09ICdmaW5pdGVfZXhwYW5kaW5nJ1xuICAgICAgICAgICAgPyAweDdlZjBiNVxuICAgICAgICAgICAgOiAweDk5YzRmZjtcbiAgICB0aGlzLnNpZ2h0bGluZVB1bHNlcy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgYWdlOiAwLFxuICAgICAgZHVyYXRpb246IDAuOTUsXG4gICAgICBjb2xvcixcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgLy8gT24gdGhlIHRpdGxlIHNjcmVlbiwgZ2VudGx5IGJyZWF0aGUgYmV0d2VlbiB3YXJtIGJsYXppbmcgZ29sZCBhbmQgc3RhcnJ5IG1pZG5pZ2h0IHByZXZpZXdcbiAgICBpZiAodGhpcy50aXRsZURlbW9Nb2RlKSB7XG4gICAgICBjb25zdCB3YXZlID0gMC41IC0gMC41ICogTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMC40NSk7XG4gICAgICBjb25zdCB2QSA9IFNLWV9TVEFURVMuaW5maW5pdGVfc3RhdGljLnZpc3VhbDtcbiAgICAgIGNvbnN0IHZCID0gU0tZX1NUQVRFUy5maW5pdGVfZXhwYW5kaW5nLnZpc3VhbDtcbiAgICAgIHRoaXMuY3VycmVudFZpc3VhbCA9IHtcbiAgICAgICAgemVuaXRoQ29sb3I6IGxlcnBDb2xvcih2QS56ZW5pdGhDb2xvciwgdkIuemVuaXRoQ29sb3IsIHdhdmUpLFxuICAgICAgICBtaWRDb2xvcjogbGVycENvbG9yKHZBLm1pZENvbG9yLCB2Qi5taWRDb2xvciwgd2F2ZSksXG4gICAgICAgIGhvcml6b25Db2xvcjogbGVycENvbG9yKHZBLmhvcml6b25Db2xvciwgdkIuaG9yaXpvbkNvbG9yLCB3YXZlKSxcbiAgICAgICAgYmxpbmRpbmdTaGVsbEFscGhhOiBsZXJwKHZBLmJsaW5kaW5nU2hlbGxBbHBoYSwgdkIuYmxpbmRpbmdTaGVsbEFscGhhLCB3YXZlKSxcbiAgICAgICAgbWlsa3lXYXlBbHBoYTogbGVycCh2QS5taWxreVdheUFscGhhLCB2Qi5taWxreVdheUFscGhhLCB3YXZlKSxcbiAgICAgICAgYWZ0ZXJnbG93QWxwaGE6IGxlcnAodkEuYWZ0ZXJnbG93QWxwaGEsIHZCLmFmdGVyZ2xvd0FscGhhLCB3YXZlKSxcbiAgICAgICAgYWZ0ZXJnbG93Q29sb3I6IGxlcnBDb2xvcih2QS5hZnRlcmdsb3dDb2xvciwgdkIuYWZ0ZXJnbG93Q29sb3IsIHdhdmUpLFxuICAgICAgICBzdGFyQnJpZ2h0bmVzczogbGVycCh2QS5zdGFyQnJpZ2h0bmVzcywgdkIuc3RhckJyaWdodG5lc3MsIHdhdmUpLFxuICAgICAgICBzdGFyV2FybXRoOiBsZXJwKHZBLnN0YXJXYXJtdGgsIHZCLnN0YXJXYXJtdGgsIHdhdmUpLFxuICAgICAgICBzdGFyQ291bnRGYWN0b3I6IGxlcnAodkEuc3RhckNvdW50RmFjdG9yLCB2Qi5zdGFyQ291bnRGYWN0b3IsIHdhdmUpLFxuICAgICAgICBob3Jpem9uUmltQWxwaGE6IGxlcnAodkEuaG9yaXpvblJpbUFscGhhLCB2Qi5ob3Jpem9uUmltQWxwaGEsIHdhdmUpLFxuICAgICAgICBob3Jpem9uUmltQ29sb3I6IGxlcnBDb2xvcih2QS5ob3Jpem9uUmltQ29sb3IsIHZCLmhvcml6b25SaW1Db2xvciwgd2F2ZSksXG4gICAgICAgIHdpbmRvd0dsb3dBbHBoYTogbGVycCh2QS53aW5kb3dHbG93QWxwaGEsIHZCLndpbmRvd0dsb3dBbHBoYSwgd2F2ZSksXG4gICAgICAgIHNob290aW5nU3RhcnNBY3RpdmU6IHdhdmUgPiAwLjcyLFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3Qgc21vb3RoID0gMSAtIE1hdGguZXhwKC1kdCAqIDQuOCk7XG4gICAgICBjb25zdCBjdXIgPSB0aGlzLmN1cnJlbnRWaXN1YWw7XG4gICAgICBjb25zdCB0Z3QgPSB0aGlzLnRhcmdldFZpc3VhbDtcbiAgICAgIGN1ci56ZW5pdGhDb2xvciA9IGxlcnBDb2xvcihjdXIuemVuaXRoQ29sb3IsIHRndC56ZW5pdGhDb2xvciwgc21vb3RoKTtcbiAgICAgIGN1ci5taWRDb2xvciA9IGxlcnBDb2xvcihjdXIubWlkQ29sb3IsIHRndC5taWRDb2xvciwgc21vb3RoKTtcbiAgICAgIGN1ci5ob3Jpem9uQ29sb3IgPSBsZXJwQ29sb3IoY3VyLmhvcml6b25Db2xvciwgdGd0Lmhvcml6b25Db2xvciwgc21vb3RoKTtcbiAgICAgIGN1ci5ibGluZGluZ1NoZWxsQWxwaGEgPSBsZXJwKGN1ci5ibGluZGluZ1NoZWxsQWxwaGEsIHRndC5ibGluZGluZ1NoZWxsQWxwaGEsIHNtb290aCk7XG4gICAgICBjdXIubWlsa3lXYXlBbHBoYSA9IGxlcnAoY3VyLm1pbGt5V2F5QWxwaGEsIHRndC5taWxreVdheUFscGhhLCBzbW9vdGgpO1xuICAgICAgY3VyLmFmdGVyZ2xvd0FscGhhID0gbGVycChjdXIuYWZ0ZXJnbG93QWxwaGEsIHRndC5hZnRlcmdsb3dBbHBoYSwgc21vb3RoKTtcbiAgICAgIGN1ci5hZnRlcmdsb3dDb2xvciA9IGxlcnBDb2xvcihjdXIuYWZ0ZXJnbG93Q29sb3IsIHRndC5hZnRlcmdsb3dDb2xvciwgc21vb3RoKTtcbiAgICAgIGN1ci5zdGFyQnJpZ2h0bmVzcyA9IGxlcnAoY3VyLnN0YXJCcmlnaHRuZXNzLCB0Z3Quc3RhckJyaWdodG5lc3MsIHNtb290aCk7XG4gICAgICBjdXIuc3Rhcldhcm10aCA9IGxlcnAoY3VyLnN0YXJXYXJtdGgsIHRndC5zdGFyV2FybXRoLCBzbW9vdGgpO1xuICAgICAgY3VyLnN0YXJDb3VudEZhY3RvciA9IGxlcnAoY3VyLnN0YXJDb3VudEZhY3RvciwgdGd0LnN0YXJDb3VudEZhY3Rvciwgc21vb3RoKTtcbiAgICAgIGN1ci5ob3Jpem9uUmltQWxwaGEgPSBsZXJwKGN1ci5ob3Jpem9uUmltQWxwaGEsIHRndC5ob3Jpem9uUmltQWxwaGEsIHNtb290aCk7XG4gICAgICBjdXIuaG9yaXpvblJpbUNvbG9yID0gbGVycENvbG9yKGN1ci5ob3Jpem9uUmltQ29sb3IsIHRndC5ob3Jpem9uUmltQ29sb3IsIHNtb290aCk7XG4gICAgICBjdXIud2luZG93R2xvd0FscGhhID0gbGVycChjdXIud2luZG93R2xvd0FscGhhLCB0Z3Qud2luZG93R2xvd0FscGhhLCBzbW9vdGgpO1xuICAgICAgY3VyLnNob290aW5nU3RhcnNBY3RpdmUgPSB0Z3Quc2hvb3RpbmdTdGFyc0FjdGl2ZTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZ29sZGVuIHJpcHBsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaXBwbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaXBwbGVzW2ldO1xuICAgICAgaWYgKHIuZGVsYXkgPiAwKSB7XG4gICAgICAgIHIuZGVsYXkgLT0gZHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByLmFnZSArPSBkdDtcbiAgICAgICAgaWYgKHIuYWdlID49IHIuZHVyYXRpb24pIHtcbiAgICAgICAgICB0aGlzLnJpcHBsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGNlbGVicmF0b3J5IG1pZG5pZ2h0IHNwYXJrbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrbGVzW2ldO1xuICAgICAgcy5hZ2UgKz0gZHQ7XG4gICAgICBpZiAocy5hZ2UgPiAwKSB7XG4gICAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICAgIHMueSArPSBzLnZ5ICogZHQ7XG4gICAgICAgIHMucm90YXRpb24gKz0gcy5zcGluICogZHQ7XG4gICAgICB9XG4gICAgICBpZiAocy5hZ2UgPj0gcy5kdXJhdGlvbikge1xuICAgICAgICB0aGlzLnNwYXJrbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc2lnaHRsaW5lIHB1bHNlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNpZ2h0bGluZVB1bHNlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc2lnaHRsaW5lUHVsc2VzW2ldO1xuICAgICAgcC5hZ2UgKz0gZHQ7XG4gICAgICBpZiAocC5hZ2UgPj0gcC5kdXJhdGlvbikge1xuICAgICAgICB0aGlzLnNpZ2h0bGluZVB1bHNlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gT2NjYXNpb25hbCBzaG9vdGluZyBzdGFycyBpbiByZWFsIG1pZG5pZ2h0IHNreVxuICAgIGlmICh0aGlzLmN1cnJlbnRWaXN1YWwuc2hvb3RpbmdTdGFyc0FjdGl2ZSkge1xuICAgICAgdGhpcy5uZXh0TWV0ZW9yVGltZSAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm5leHRNZXRlb3JUaW1lIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGF3blNob290aW5nU3RhcigpO1xuICAgICAgICB0aGlzLm5leHRNZXRlb3JUaW1lID0gNC4yICsgTWF0aC5yYW5kb20oKSAqIDQuNTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvb3RpbmdTdGFycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgbSA9IHRoaXMuc2hvb3RpbmdTdGFyc1tpXTtcbiAgICAgIG0uYWdlICs9IGR0O1xuICAgICAgbS54ICs9IG0udnggKiBkdDtcbiAgICAgIG0ueSArPSBtLnZ5ICogZHQ7XG4gICAgICBpZiAobS5hZ2UgPj0gbS5kdXJhdGlvbikge1xuICAgICAgICB0aGlzLnNob290aW5nU3RhcnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmVuZGVyU2t5RnJhbWUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TaG9vdGluZ1N0YXIoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IGZyb21MZWZ0ID0gTWF0aC5yYW5kb20oKSA+IDAuMzU7XG4gICAgY29uc3Qgc3RhcnRYID0gZnJvbUxlZnQgPyB3ICogKDAuMSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1KSA6IHcgKiAoMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1KTtcbiAgICBjb25zdCBzdGFydFkgPSBoICogKDAuMDggKyBNYXRoLnJhbmRvbSgpICogMC4yNCk7XG4gICAgY29uc3Qgc3BlZWQgPSBNYXRoLm1heCh3LCBoKSAqIDAuNTU7XG4gICAgY29uc3QgZGlyWCA9IGZyb21MZWZ0ID8gMC44OCA6IC0wLjg4O1xuICAgIGNvbnN0IGRpclkgPSAwLjQ0O1xuICAgIHRoaXMuc2hvb3RpbmdTdGFycy5wdXNoKHtcbiAgICAgIHg6IHN0YXJ0WCxcbiAgICAgIHk6IHN0YXJ0WSxcbiAgICAgIHZ4OiBkaXJYICogc3BlZWQsXG4gICAgICB2eTogZGlyWSAqIHNwZWVkLFxuICAgICAgYWdlOiAwLFxuICAgICAgZHVyYXRpb246IDAuNzIsXG4gICAgICBsZW5ndGg6IE1hdGgubWluKDEzMCwgdyAqIDAuMTQpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0U3RhcmZpZWxkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXJzLmxlbmd0aCA+IDApIHJldHVybjtcblxuICAgIC8vIERldGVybWluaXN0aWMgTENHIGZvciBjb25zaXN0ZW50IHBvZXRpYyBzdGFyIGNvbnN0ZWxsYXRpb25zXG4gICAgbGV0IHNlZWQgPSAxMzgwMTtcbiAgICBjb25zdCByYW5kID0gKCk6IG51bWJlciA9PiB7XG4gICAgICBzZWVkID0gKHNlZWQgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgICByZXR1cm4gc2VlZCAvIDB4ZmZmZmZmZmY7XG4gICAgfTtcblxuICAgIGNvbnN0IHRvdGFsU3RhcnMgPSA0MjA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0b3RhbFN0YXJzOyBpKyspIHtcbiAgICAgIGNvbnN0IHRpZXIgPSBpIDwgNzAgPyAwIDogaSA8IDIxMCA/IDEgOiAyO1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgbng6IHJhbmQoKSxcbiAgICAgICAgbnk6IE1hdGgucG93KHJhbmQoKSwgMC45MikgKiAwLjgyLFxuICAgICAgICBzaXplOiB0aWVyID09PSAwID8gMS45ICsgcmFuZCgpICogMS42IDogdGllciA9PT0gMSA/IDEuMSArIHJhbmQoKSAqIDEuMSA6IDAuNyArIHJhbmQoKSAqIDAuOCxcbiAgICAgICAgYmFzZUFscGhhOiB0aWVyID09PSAwID8gMC44MiArIHJhbmQoKSAqIDAuMTggOiB0aWVyID09PSAxID8gMC41MiArIHJhbmQoKSAqIDAuMzYgOiAwLjI4ICsgcmFuZCgpICogMC4zNSxcbiAgICAgICAgdHdpbmtsZVNwZWVkOiAxLjQgKyByYW5kKCkgKiAyLjgsXG4gICAgICAgIHR3aW5rbGVQaGFzZTogcmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHRlbXBUaW50OiByYW5kKCksXG4gICAgICAgIHRpZXIsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBCbGluZGluZyBpbmZpbml0ZSBzdGFyLXNoZWxsIG92ZXJsYXBwaW5nIGRpc2NzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NDsgaSsrKSB7XG4gICAgICB0aGlzLmJsaW5kaW5nRGlzY3MucHVzaCh7XG4gICAgICAgIG54OiByYW5kKCksXG4gICAgICAgIG55OiByYW5kKCkgKiAwLjgyLFxuICAgICAgICByOiAwLjA1NSArIHJhbmQoKSAqIDAuMTEsXG4gICAgICAgIHBoYXNlOiByYW5kKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3BlZWQ6IDAuOCArIHJhbmQoKSAqIDEuNCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDEsIGdhbWVTaXplLndpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMSwgZ2FtZVNpemUuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLm1pbGt5V2F5SW1hZ2UpIHtcbiAgICAgIGNvbnN0IHRleCA9IHRoaXMubWlsa3lXYXlJbWFnZS50ZXh0dXJlLmdldFNvdXJjZUltYWdlKCk7XG4gICAgICBjb25zdCB0dyA9IHRleCA/IHRleC53aWR0aCA6IDIwNDg7XG4gICAgICBjb25zdCB0aCA9IHRleCA/IHRleC5oZWlnaHQgOiAxMDI0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gdHcsIGggLyB0aCkgKiAxLjA2O1xuICAgICAgdGhpcy5taWxreVdheUltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjQ2KS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaG9yaXpvbkltYWdlKSB7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLmhvcml6b25JbWFnZS50ZXh0dXJlLmdldFNvdXJjZUltYWdlKCk7XG4gICAgICBjb25zdCB0dyA9IHRleCA/IHRleC53aWR0aCA6IDIwNDg7XG4gICAgICBjb25zdCB0aCA9IHRleCA/IHRleC5oZWlnaHQgOiAxMDI0O1xuICAgICAgLy8gQ292ZXIgZnVsbCB3aWR0aCBhbmQga2VlcCBoaWxscytvYnNlcnZhdG9yeSBuaWNlbHkgZnJhbWVkIG5lYXIgYm90dG9tXG4gICAgICBjb25zdCBzY2FsZVcgPSB3IC8gdHc7XG4gICAgICBjb25zdCBtaW5TY2FsZUggPSAoaCAqIDAuNDYpIC8gdGg7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHNjYWxlVywgbWluU2NhbGVIKTtcbiAgICAgIHRoaXMuaG9yaXpvbkltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKyA0KS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJTa3lGcmFtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTa3lGcmFtZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2t5R3JhcGhpY3MgfHwgIXRoaXMuZWZmZWN0c0dyYXBoaWNzIHx8ICF0aGlzLmhvcml6b25SaW1HcmFwaGljcykgcmV0dXJuO1xuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IHYgPSB0aGlzLmN1cnJlbnRWaXN1YWw7XG5cbiAgICAvLyAxLiBTa3kgRG9tZSBWZXJ0aWNhbCBHcmFkaWVudCAoc3BsaXQgaW50byB0d28gc21vb3RoIHF1YWRzKVxuICAgIHRoaXMuc2t5R3JhcGhpY3MuY2xlYXIoKTtcbiAgICBjb25zdCBtaWRZID0gaCAqIDAuNTQ7XG4gICAgdGhpcy5za3lHcmFwaGljcy5maWxsR3JhZGllbnRTdHlsZSh2Lnplbml0aENvbG9yLCB2Lnplbml0aENvbG9yLCB2Lm1pZENvbG9yLCB2Lm1pZENvbG9yLCAxLCAxLCAxLCAxKTtcbiAgICB0aGlzLnNreUdyYXBoaWNzLmZpbGxSZWN0KDAsIDAsIHcsIG1pZFkgKyAyKTtcbiAgICB0aGlzLnNreUdyYXBoaWNzLmZpbGxHcmFkaWVudFN0eWxlKHYubWlkQ29sb3IsIHYubWlkQ29sb3IsIHYuaG9yaXpvbkNvbG9yLCB2Lmhvcml6b25Db2xvciwgMSwgMSwgMSwgMSk7XG4gICAgdGhpcy5za3lHcmFwaGljcy5maWxsUmVjdCgwLCBtaWRZLCB3LCBoIC0gbWlkWSArIDIpO1xuXG4gICAgLy8gU3VidGxlIGNvc21pYyBhZnRlcmdsb3cgZG9tZSBoYXplXG4gICAgaWYgKHYuYWZ0ZXJnbG93QWxwaGEgPiAwLjAxKSB7XG4gICAgICB0aGlzLnNreUdyYXBoaWNzLmZpbGxTdHlsZSh2LmFmdGVyZ2xvd0NvbG9yLCB2LmFmdGVyZ2xvd0FscGhhICogMC4yOCk7XG4gICAgICB0aGlzLnNreUdyYXBoaWNzLmZpbGxFbGxpcHNlKHcgKiAwLjUsIGggKiAwLjQyLCB3ICogMS4xNSwgaCAqIDAuODUpO1xuICAgIH1cblxuICAgIC8vIEJsaW5kaW5nIGluZmluaXRlIHN0YXItc2hlbGwgbGF5ZXIgKHBhY2tlZCB3aGl0ZS1nb2xkIHNvbGFyIHJhZGlhbmNlISlcbiAgICBpZiAodi5ibGluZGluZ1NoZWxsQWxwaGEgPiAwLjAxKSB7XG4gICAgICBjb25zdCBhID0gdi5ibGluZGluZ1NoZWxsQWxwaGE7XG4gICAgICBjb25zdCBiYXNlRGltID0gTWF0aC5tYXgodywgaCk7XG4gICAgICAvLyBSYWRpYW50IGJsaW5kaW5nIGNvcmUgYmxvb21cbiAgICAgIHRoaXMuc2t5R3JhcGhpY3MuZmlsbFN0eWxlKDB4ZmZmYmU2LCBhICogMC42NSk7XG4gICAgICB0aGlzLnNreUdyYXBoaWNzLmZpbGxFbGxpcHNlKHcgKiAwLjUsIGggKiAwLjM4LCB3ICogMS4xMiwgaCAqIDAuOTIpO1xuXG4gICAgICAvLyBPdmVybGFwcGluZyBwYWNrZWQgYmxhemluZyBzdGFyLXNoZWxscyBmaWxsaW5nIGV2ZXJ5IGxpbmUgb2Ygc2lnaHRcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5ibGluZGluZ0Rpc2NzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGQgPSB0aGlzLmJsaW5kaW5nRGlzY3NbaV07XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC43MiArIDAuMjggKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiBkLnNwZWVkICsgZC5waGFzZSk7XG4gICAgICAgIGNvbnN0IHJhZGl1cyA9IGQuciAqIGJhc2VEaW0gKiAoMC45ICsgMC4xICogcHVsc2UpO1xuICAgICAgICBjb25zdCBkaXNjQ29sb3IgPSBpICUgMyA9PT0gMCA/IDB4ZmZmZmZmIDogaSAlIDMgPT09IDEgPyAweGZmZjJiYSA6IDB4ZmZlMDhhO1xuICAgICAgICB0aGlzLnNreUdyYXBoaWNzLmZpbGxTdHlsZShkaXNjQ29sb3IsIGEgKiAwLjIyICogcHVsc2UpO1xuICAgICAgICB0aGlzLnNreUdyYXBoaWNzLmZpbGxDaXJjbGUoZC5ueCAqIHcsIGQubnkgKiBoLCByYWRpdXMpO1xuICAgICAgfVxuXG4gICAgICAvLyBTdWJ0bGUgc29sYXIgc2hpbW1lciByYXlzXG4gICAgICBjb25zdCByYXlDb3VudCA9IDEyO1xuICAgICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgICAgY29uc3QgY3kgPSBoICogMC4zNjtcbiAgICAgIGNvbnN0IHJheUxlbiA9IGJhc2VEaW0gKiAwLjg1O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCByYXlDb3VudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9IChpIC8gcmF5Q291bnQpICogTWF0aC5QSSAqIDIgKyB0aGlzLmVsYXBzZWQgKiAwLjA1O1xuICAgICAgICBjb25zdCBzcHJlYWQgPSAwLjA2NTtcbiAgICAgICAgdGhpcy5za3lHcmFwaGljcy5maWxsU3R5bGUoMHhmZmZmZmYsIGEgKiAwLjA5KTtcbiAgICAgICAgdGhpcy5za3lHcmFwaGljcy5maWxsVHJpYW5nbGUoXG4gICAgICAgICAgY3gsXG4gICAgICAgICAgY3ksXG4gICAgICAgICAgY3ggKyBNYXRoLmNvcyhhbmcgLSBzcHJlYWQpICogcmF5TGVuLFxuICAgICAgICAgIGN5ICsgTWF0aC5zaW4oYW5nIC0gc3ByZWFkKSAqIHJheUxlbixcbiAgICAgICAgICBjeCArIE1hdGguY29zKGFuZyArIHNwcmVhZCkgKiByYXlMZW4sXG4gICAgICAgICAgY3kgKyBNYXRoLnNpbihhbmcgKyBzcHJlYWQpICogcmF5TGVuXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gTWlsa3kgV2F5IE5lYnVsYSBsYXllciAoZ2VudGxlIHNsb3cgZHJpZnQpXG4gICAgaWYgKHRoaXMubWlsa3lXYXlJbWFnZSkge1xuICAgICAgdGhpcy5taWxreVdheUltYWdlLnNldEFscGhhKHYubWlsa3lXYXlBbHBoYSk7XG4gICAgICB0aGlzLm1pbGt5V2F5SW1hZ2UueCA9IHcgKiAwLjUgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjA2KSAqIDE0O1xuICAgIH1cblxuICAgIC8vIDMuIE11bHRpLWRlcHRoIHR3aW5rbGluZyBzdGFyZmllbGQgKyBkeW5hbWljIFZGWFxuICAgIHRoaXMuZWZmZWN0c0dyYXBoaWNzLmNsZWFyKCk7XG5cbiAgICAvLyBDaGVjayBhY3RpdmUgcmlwcGxlIHdhdmUgZm9yIHN1YnRsZSBzdGFybGlnaHQgcHVsc2VcbiAgICBsZXQgYWN0aXZlUmlwcGxlOiBHb2xkZW5SaXBwbGUgfCBudWxsID0gbnVsbDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucmlwcGxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHRoaXMucmlwcGxlc1tpXS5kZWxheSA8PSAwKSB7XG4gICAgICAgIGFjdGl2ZVJpcHBsZSA9IHRoaXMucmlwcGxlc1tpXTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdmlzaWJsZVN0YXJzID0gTWF0aC5mbG9vcih0aGlzLnN0YXJzLmxlbmd0aCAqIHYuc3RhckNvdW50RmFjdG9yKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHZpc2libGVTdGFyczsgaSsrKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zdGFyc1tpXTtcbiAgICAgIGxldCBzeCA9IHMubnggKiB3O1xuICAgICAgbGV0IHN5ID0gcy5ueSAqIGg7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC41OCArIDAuNDIgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiBzLnR3aW5rbGVTcGVlZCArIHMudHdpbmtsZVBoYXNlKTtcblxuICAgICAgLy8gU3VidGxlIHJpcHBsZSBzaGltbWVyIHdoZW4gQ29zbWljIEV4cGFuc2lvbiB3YXZlIHBhc3NlcyBvdmVyIGEgc3RhclxuICAgICAgbGV0IHJpcHBsZUJvb3N0ID0gMDtcbiAgICAgIGlmIChhY3RpdmVSaXBwbGUpIHtcbiAgICAgICAgY29uc3QgcHJvZyA9IGFjdGl2ZVJpcHBsZS5hZ2UgLyBhY3RpdmVSaXBwbGUuZHVyYXRpb247XG4gICAgICAgIGNvbnN0IHJpbmdSID0gcHJvZyAqIGFjdGl2ZVJpcHBsZS5tYXhSYWRpdXM7XG4gICAgICAgIGNvbnN0IGR4ID0gc3ggLSBhY3RpdmVSaXBwbGUub3JpZ2luWDtcbiAgICAgICAgY29uc3QgZHkgPSBzeSAtIGFjdGl2ZVJpcHBsZS5vcmlnaW5ZO1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgICBjb25zdCBiYW5kID0gTWF0aC5hYnMoZGlzdCAtIHJpbmdSKTtcbiAgICAgICAgaWYgKGJhbmQgPCA0OCkge1xuICAgICAgICAgIGNvbnN0IGZhY3RvciA9IDEgLSBiYW5kIC8gNDg7XG4gICAgICAgICAgcmlwcGxlQm9vc3QgPSBmYWN0b3IgKiAoMSAtIHByb2cpO1xuICAgICAgICAgIGlmIChkaXN0ID4gMSkge1xuICAgICAgICAgICAgc3ggKz0gKGR4IC8gZGlzdCkgKiByaXBwbGVCb29zdCAqIDg7XG4gICAgICAgICAgICBzeSArPSAoZHkgLyBkaXN0KSAqIHJpcHBsZUJvb3N0ICogODtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQ29tcHV0ZSBzdGFyIGNvbG9yIGZyb20gc3Rhcldhcm10aCAoY3Jpc3AgbWlkbmlnaHQgc2FwcGhpcmUvd2hpdGUgLT4gYmxhemluZyBnb2xkIC0+IHJlZHNoaWZ0ZWQgYW1iZXItcmVkKVxuICAgICAgbGV0IHN0YXJDb2xvciA9IDB4ZmZmZmZmO1xuICAgICAgaWYgKHYuc3Rhcldhcm10aCA8IDAuMzUpIHtcbiAgICAgICAgLy8gUmVhbCBtaWRuaWdodCAvIHR3aWxpZ2h0IGNyaXNwIHN0YXIgcGFsZXR0ZVxuICAgICAgICBzdGFyQ29sb3IgPSBzLnRlbXBUaW50IDwgMC4zNSA/IDB4Y2NlNmZmIDogcy50ZW1wVGludCA8IDAuNzIgPyAweGZmZmZmZiA6IDB4ZmZlNmIzO1xuICAgICAgfSBlbHNlIGlmICh2LnN0YXJXYXJtdGggPCAwLjcpIHtcbiAgICAgICAgLy8gQmxhemluZyBpbmZpbml0ZSBzb2xhciBnb2xkLXdoaXRlXG4gICAgICAgIHN0YXJDb2xvciA9IHMudGVtcFRpbnQgPCAwLjUgPyAweGZmZmZmZiA6IDB4ZmZmMGE2O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUmVkc2hpZnRlZCB3YXJtIGFtYmVyIC8gY3JpbXNvbi1vcmFuZ2VcbiAgICAgICAgc3RhckNvbG9yID0gbGVycENvbG9yKDB4ZmZiNDcwLCAweGZmNWUzYSwgcy50ZW1wVGludCk7XG4gICAgICB9XG5cbiAgICAgIGlmIChyaXBwbGVCb29zdCA+IDAuMTUpIHtcbiAgICAgICAgc3RhckNvbG9yID0gbGVycENvbG9yKHN0YXJDb2xvciwgMHhmZmU2OTQsIHJpcHBsZUJvb3N0ICogMC44NSk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMSwgcy5iYXNlQWxwaGEgKiB0d2lua2xlICogdi5zdGFyQnJpZ2h0bmVzcyArIHJpcHBsZUJvb3N0ICogMC40NSk7XG4gICAgICBjb25zdCByYWRpdXMgPSBzLnNpemUgKiAoMSArIHYuYmxpbmRpbmdTaGVsbEFscGhhICogMC43NSArIHJpcHBsZUJvb3N0ICogMC42KTtcblxuICAgICAgLy8gU29mdCBoYWxvIGZvciBicmlnaHRlciBzdGFyc1xuICAgICAgaWYgKHMudGllciA9PT0gMCB8fCB2LmJsaW5kaW5nU2hlbGxBbHBoYSA+IDAuNSkge1xuICAgICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5maWxsU3R5bGUoc3RhckNvbG9yLCBhbHBoYSAqIDAuMjIpO1xuICAgICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5maWxsQ2lyY2xlKHN4LCBzeSwgcmFkaXVzICogMi41KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZWZmZWN0c0dyYXBoaWNzLmZpbGxTdHlsZShzdGFyQ29sb3IsIGFscGhhKTtcbiAgICAgIHRoaXMuZWZmZWN0c0dyYXBoaWNzLmZpbGxDaXJjbGUoc3gsIHN5LCByYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIFNob290aW5nIHN0YXJzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNob290aW5nU3RhcnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IG0gPSB0aGlzLnNob290aW5nU3RhcnNbaV07XG4gICAgICBjb25zdCBwcm9nID0gbS5hZ2UgLyBtLmR1cmF0aW9uO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLnNpbihwcm9nICogTWF0aC5QSSk7XG4gICAgICBjb25zdCBub3JtID0gTWF0aC5oeXBvdChtLnZ4LCBtLnZ5KSB8fCAxO1xuICAgICAgY29uc3QgdGFpbFggPSBtLnggLSAobS52eCAvIG5vcm0pICogbS5sZW5ndGg7XG4gICAgICBjb25zdCB0YWlsWSA9IG0ueSAtIChtLnZ5IC8gbm9ybSkgKiBtLmxlbmd0aDtcblxuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MubGluZVN0eWxlKDIuNCwgMHhmZmZmZmYsIGFscGhhICogMC45KTtcbiAgICAgIHRoaXMuZWZmZWN0c0dyYXBoaWNzLmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MubW92ZVRvKG0ueCwgbS55KTtcbiAgICAgIHRoaXMuZWZmZWN0c0dyYXBoaWNzLmxpbmVUbyh0YWlsWCwgdGFpbFkpO1xuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3Muc3Ryb2tlUGF0aCgpO1xuXG4gICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5maWxsU3R5bGUoMHhmZmY0Y2MsIGFscGhhKTtcbiAgICAgIHRoaXMuZWZmZWN0c0dyYXBoaWNzLmZpbGxDaXJjbGUobS54LCBtLnksIDIuOCk7XG4gICAgfVxuXG4gICAgLy8gV2FybSBHb2xkZW4gRXhwYW5zaW9uIFJpcHBsZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucmlwcGxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgciA9IHRoaXMucmlwcGxlc1tpXTtcbiAgICAgIGlmIChyLmRlbGF5ID4gMCkgY29udGludWU7XG4gICAgICBjb25zdCBwcm9nID0gci5hZ2UgLyByLmR1cmF0aW9uO1xuICAgICAgY29uc3QgZWFzZWQgPSAxIC0gTWF0aC5wb3coMSAtIHByb2csIDIuMik7XG4gICAgICBjb25zdCByYWRpdXMgPSBlYXNlZCAqIHIubWF4UmFkaXVzO1xuICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIHByb2cpICogKDEgLSBwcm9nKTtcblxuICAgICAgLy8gT3V0ZXIgd2FybSBnb2xkZW4gc2hpbW1lciBiYW5kXG4gICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5saW5lU3R5bGUoMTggKiAoMSAtIHByb2cgKiAwLjUpLCAweGZmYzg1NywgYWxwaGEgKiAwLjE2KTtcbiAgICAgIHRoaXMuZWZmZWN0c0dyYXBoaWNzLnN0cm9rZUNpcmNsZShyLm9yaWdpblgsIHIub3JpZ2luWSwgcmFkaXVzKTtcblxuICAgICAgLy8gQ3Jpc3AgZ29sZGVuIHdhdmUgcmluZ1xuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MubGluZVN0eWxlKDMuMiwgMHhmZmU5OTksIGFscGhhICogMC44NSk7XG4gICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5zdHJva2VDaXJjbGUoci5vcmlnaW5YLCByLm9yaWdpblksIHJhZGl1cyk7XG5cbiAgICAgIC8vIElubmVyIHdhcm0gYW1iZXIgZWNobyByaW5nXG4gICAgICBpZiAocmFkaXVzID4gMjApIHtcbiAgICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MubGluZVN0eWxlKDEuNiwgMHhmZjllNDQsIGFscGhhICogMC41KTtcbiAgICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3Muc3Ryb2tlQ2lyY2xlKHIub3JpZ2luWCwgci5vcmlnaW5ZLCByYWRpdXMgLSAxNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RhcnJ5IE1pZG5pZ2h0IFNwYXJrbGUgQ29uZ3JhdHVsYXRvcnkgQ3VlXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNwYXJrbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuc3BhcmtsZXNbaV07XG4gICAgICBpZiAoc3AuYWdlIDwgMCkgY29udGludWU7XG4gICAgICBjb25zdCBwcm9nID0gc3AuYWdlIC8gc3AuZHVyYXRpb247XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGguc2luKHByb2cgKiBNYXRoLlBJKTtcbiAgICAgIGNvbnN0IHN6ID0gc3Auc2l6ZSAqICgwLjQ1ICsgMC42NSAqIGFscGhhKTtcblxuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MuZmlsbFN0eWxlKHNwLmNvbG9yLCBhbHBoYSAqIDAuMjQpO1xuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MuZmlsbENpcmNsZShzcC54LCBzcC55LCBzeiAqIDEuNDUpO1xuXG4gICAgICAvLyA0LXBvaW50IGNlbGVzdGlhbCBzdGFyIHNwYXJrbGVcbiAgICAgIHRoaXMuZHJhd0ZvdXJQb2ludFN0YXIodGhpcy5lZmZlY3RzR3JhcGhpY3MsIHNwLngsIHNwLnksIHN6LCBzcC5yb3RhdGlvbiwgc3AuY29sb3IsIGFscGhhICogMC45NSk7XG4gICAgfVxuXG4gICAgLy8gU2lnaHRsaW5lIFRlbGVzY29wZSBSZXRpY2xlIFB1bHNlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zaWdodGxpbmVQdWxzZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnNpZ2h0bGluZVB1bHNlc1tpXTtcbiAgICAgIGNvbnN0IHByb2cgPSBwLmFnZSAvIHAuZHVyYXRpb247XG4gICAgICBjb25zdCBhbHBoYSA9IDEgLSBwcm9nO1xuICAgICAgY29uc3QgciA9IDEwICsgcHJvZyAqIDQyO1xuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MubGluZVN0eWxlKDIuMiwgcC5jb2xvciwgYWxwaGEgKiAwLjkpO1xuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3Muc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCByKTtcbiAgICAgIHRoaXMuZWZmZWN0c0dyYXBoaWNzLmxpbmVTdHlsZSgxLjIsIDB4ZmZmZmZmLCBhbHBoYSAqIDAuNjUpO1xuICAgICAgdGhpcy5lZmZlY3RzR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5tb3ZlVG8ocC54IC0gMTAsIHAueSk7XG4gICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5saW5lVG8ocC54ICsgMTAsIHAueSk7XG4gICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5tb3ZlVG8ocC54LCBwLnkgLSAxMCk7XG4gICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5saW5lVG8ocC54LCBwLnkgKyAxMCk7XG4gICAgICB0aGlzLmVmZmVjdHNHcmFwaGljcy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gNC4gQmFja2xpdCBob3Jpem9uIHJpbSBnbG93IGJlaGluZCB0aGUgb2JzZXJ2YXRvcnkgJiBoaWxsc1xuICAgIHRoaXMuaG9yaXpvblJpbUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgaWYgKHYuaG9yaXpvblJpbUFscGhhID4gMC4wMikge1xuICAgICAgdGhpcy5ob3Jpem9uUmltR3JhcGhpY3MuZmlsbFN0eWxlKHYuaG9yaXpvblJpbUNvbG9yLCB2Lmhvcml6b25SaW1BbHBoYSAqIDAuMjQpO1xuICAgICAgdGhpcy5ob3Jpem9uUmltR3JhcGhpY3MuZmlsbEVsbGlwc2UodyAqIDAuNSwgaCAqIDAuODgsIHcgKiAxLjIsIGggKiAwLjMyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdGb3VyUG9pbnRTdGFyKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgb3V0ZXJSOiBudW1iZXIsXG4gICAgcm90OiBudW1iZXIsXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBhbHBoYTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGlubmVyUiA9IG91dGVyUiAqIDAuMjY7XG4gICAgY29uc3QgcHRzOiBQaGFzZXIuTWF0aC5WZWN0b3IyW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gcm90ICsgKGkgKiBNYXRoLlBJKSAvIDQ7XG4gICAgICBjb25zdCByID0gaSAlIDIgPT09IDAgPyBvdXRlclIgOiBpbm5lclI7XG4gICAgICBwdHMucHVzaChuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeCArIE1hdGguY29zKGFuZykgKiByLCBjeSArIE1hdGguc2luKGFuZykgKiByKSk7XG4gICAgfVxuICAgIGcuZmlsbFN0eWxlKGNvbG9yLCBhbHBoYSk7XG4gICAgZy5maWxsUG9pbnRzKHB0cywgdHJ1ZSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgZ2V0U2t5U3RhdGVJZCwgU0tZX1NUQVRFX09SREVSLCBTS1lfU1RBVEVTLCBUT1VSX1NURVBTIH0gZnJvbSAnLi4vY29zbW9sb2d5JztcbmltcG9ydCB0eXBlIHsgQ29zbWljRXhwYW5zaW9uLCBTa3lTdGF0ZUlkLCBVbml2ZXJzZUFnZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0RXhwZXJpZW5jZTogKCkgPT4gdm9pZDtcbiAgb25TZXRBZ2U6IChhZ2U6IFVuaXZlcnNlQWdlKSA9PiB2b2lkO1xuICBvblNldEV4cGFuc2lvbjogKGV4cGFuc2lvbjogQ29zbWljRXhwYW5zaW9uKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uVG91clN0ZXBTb3VuZDogKCkgPT4gdm9pZDtcbiAgb25Ub3VyQ29tcGxldGU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSByZWFkb25seSBjYWxsYmFja3M6IEh1ZENhbGxiYWNrcztcbiAgcHJpdmF0ZSByZWFkb25seSBidXM6IEV2ZW50RW1pdHRlcjtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IHNreUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NreS1iYWRnZScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNreURvdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdza3ktZG90JykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNreUJhZGdlTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdza3ktYmFkZ2UtbmFtZScpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5EaXNjb3ZlcmllcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZGlzY292ZXJpZXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBkaXNjb3ZlcnlDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNjb3ZlcnktY291bnQnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuVG91ciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG91cicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBtdXRlSWNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWljb24nKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbXV0ZUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtbGFiZWwnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBtZXRlckxpZ2h0VmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLWxpZ2h0LXZhbCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBtZXRlckxpZ2h0RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRlci1saWdodC1maWxsJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWV0ZXJMaWdodERlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItbGlnaHQtZGVzYycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG1ldGVyUmVkc2hpZnRWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItcmVkc2hpZnQtdmFsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG1ldGVyUmVkc2hpZnREZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLXJlZHNoaWZ0LWRlc2MnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSByZWRzaGlmdFdhdmVQYXRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlZHNoaWZ0LXdhdmUtcGF0aCcpIGFzIHVua25vd24gYXMgU1ZHUGF0aEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBjYXJkQWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtYWdlJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2FyZEV4cGFuc2lvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWV4cGFuc2lvbicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkFnZUluZmluaXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hZ2UtaW5maW5pdGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5BZ2VGaW5pdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFnZS1maW5pdGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjYXB0aW9uQWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcHRpb24tYWdlJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuRXhwU3RhdGljID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1leHAtc3RhdGljJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuRXhwRXhwYW5kaW5nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1leHAtZXhwYW5kaW5nJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2FwdGlvbkV4cGFuc2lvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXB0aW9uLWV4cGFuc2lvbicpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgc2lnaHRsaW5lVG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2lnaHRsaW5lLXRvYXN0JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc29sdmVkQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvbHZlZC1iYW5uZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IHRvdXJTcG90bGlnaHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG91ci1zcG90bGlnaHQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0b3VyQ29hY2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG91ci1jb2FjaCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHRvdXJTdGVwVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvdXItc3RlcC10YWcnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0b3VyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG91ci10aXRsZScpIGFzIEhUTUxIZWFkaW5nRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0b3VyQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3VyLWJvZHknKSBhcyBIVE1MUGFyYWdyYXBoRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5Ub3VyU2tpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG91ci1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuVG91ck5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRvdXItbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZXhwbGFuYXRpb25Nb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHBsYW5hdGlvbi1tb2RhbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGV4cGxhbmF0aW9uQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHBsYW5hdGlvbi1jYXJkJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZXhwRXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHAtZXllYnJvdycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGV4cFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V4cC10aXRsZScpIGFzIEhUTUxIZWFkaW5nRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBleHBCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V4cC1ib2R5JykgYXMgSFRNTFBhcmFncmFwaEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZXhwVm9jYWJUZXJtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V4cC12b2NhYi10ZXJtJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZXhwVm9jYWJEZWYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhwLXZvY2FiLWRlZicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkV4cENsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1leHAtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IG5vdGVzTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbm90ZXMtbW9kYWwnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBub3Rlc0xpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbm90ZXMtbGlzdCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk5vdGVzVG91ciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbm90ZXMtdG91cicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk5vdGVzQ2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5vdGVzLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0b3VyQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgdG91clN0ZXBJbmRleCA9IDA7XG4gIHByaXZhdGUgd2F2ZVBoYXNlID0gMDtcbiAgcHJpdmF0ZSBjdXJyZW50V2F2ZUZyZXEgPSAxMS41O1xuICBwcml2YXRlIHRhcmdldFdhdmVGcmVxID0gMTEuNTtcbiAgcHJpdmF0ZSBjdXJyZW50V2F2ZUNvbG9yID0gJyNmZmYyYjInO1xuICBwcml2YXRlIHNpZ2h0bGluZVRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNvbHZlZEJhbm5lclRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlc2l6ZUxpc3RlbmVyOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGJ1czogRXZlbnRFbWl0dGVyLCBjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuYnVzID0gYnVzO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZXNpemVMaXN0ZW5lciA9ICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnRvdXJBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5wb3NpdGlvblRvdXJDb2FjaCgpO1xuICAgICAgfVxuICAgIH07XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplTGlzdGVuZXIpO1xuICAgIHRoaXMudXBkYXRlV2F2ZVN2ZygwKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTY2VuZVJlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJ0blN0YXJ0LnRleHRDb250ZW50ID0gJ0VudGVyIE9ic2VydmF0b3J5JztcbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZXBsYXlIdWQoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnZmFkZS1vdXQnKTtcbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9LCA0MjApO1xuICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBpc1RvdXJBY3RpdmUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMudG91ckFjdGl2ZTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRUb3VyU3RlcEluZGV4KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMudG91clN0ZXBJbmRleDtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVDb3Ntb2xvZ3lVSShcbiAgICBhZ2U6IFVuaXZlcnNlQWdlLFxuICAgIGV4cGFuc2lvbjogQ29zbWljRXhwYW5zaW9uLFxuICAgIGRpc2NvdmVyZWQ6IFNldDxTa3lTdGF0ZUlkPlxuICApOiB2b2lkIHtcbiAgICBjb25zdCBpZCA9IGdldFNreVN0YXRlSWQoYWdlLCBleHBhbnNpb24pO1xuICAgIGNvbnN0IGluZm8gPSBTS1lfU1RBVEVTW2lkXTtcblxuICAgIC8vIEJhZGdlXG4gICAgdGhpcy5za3lCYWRnZU5hbWUudGV4dENvbnRlbnQgPSBpbmZvLmJhZGdlTmFtZTtcbiAgICB0aGlzLnNreURvdC5zdHlsZS5iYWNrZ3JvdW5kID0gaW5mby5iYWRnZURvdENvbG9yO1xuICAgIHRoaXMuc2t5RG90LnN0eWxlLmNvbG9yID0gaW5mby5iYWRnZURvdENvbG9yO1xuICAgIHRoaXMuc2t5QmFkZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnc29sdmVkJywgaW5mby5zb2x2ZWQpO1xuXG4gICAgLy8gRGlzY292ZXJ5IGNvdW50ZXJcbiAgICB0aGlzLmRpc2NvdmVyeUNvdW50LnRleHRDb250ZW50ID0gYCR7ZGlzY292ZXJlZC5zaXplfSAvIDQgU2tpZXNgO1xuXG4gICAgLy8gTGlnaHQtdHJhdmVsICYgcmVkc2hpZnQgbWV0ZXJcbiAgICB0aGlzLm1ldGVyTGlnaHRWYWwudGV4dENvbnRlbnQgPSBpbmZvLmxpZ2h0TGFiZWw7XG4gICAgdGhpcy5tZXRlckxpZ2h0RmlsbC5zdHlsZS53aWR0aCA9IGAke2luZm8ubGlnaHRQZXJjZW50fSVgO1xuICAgIHRoaXMubWV0ZXJMaWdodEZpbGwuc3R5bGUuYmFja2dyb3VuZCA9IGluZm8ubGlnaHRGaWxsR3JhZGllbnQ7XG4gICAgdGhpcy5tZXRlckxpZ2h0RGVzYy50ZXh0Q29udGVudCA9IGluZm8ubGlnaHREZXNjO1xuXG4gICAgdGhpcy5tZXRlclJlZHNoaWZ0VmFsLnRleHRDb250ZW50ID0gaW5mby5yZWRzaGlmdExhYmVsO1xuICAgIHRoaXMubWV0ZXJSZWRzaGlmdERlc2MudGV4dENvbnRlbnQgPSBpbmZvLnJlZHNoaWZ0RGVzYztcbiAgICB0aGlzLnRhcmdldFdhdmVGcmVxID0gaW5mby53YXZlRnJlcXVlbmN5O1xuICAgIHRoaXMuY3VycmVudFdhdmVDb2xvciA9IGluZm8ud2F2ZUNvbG9yO1xuXG4gICAgLy8gVGFjdGlsZSB0b2dnbGUgc3RhdGVzXG4gICAgdGhpcy5idG5BZ2VJbmZpbml0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBhZ2UgPT09ICdpbmZpbml0ZScpO1xuICAgIHRoaXMuYnRuQWdlRmluaXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGFnZSA9PT0gJ2Zpbml0ZScpO1xuICAgIHRoaXMuYnRuQWdlRmluaXRlLmNsYXNzTGlzdC50b2dnbGUoJ2Nvc21pYy1vbicsIGFnZSA9PT0gJ2Zpbml0ZScpO1xuICAgIHRoaXMuY2FwdGlvbkFnZS50ZXh0Q29udGVudCA9IGluZm8uYWdlQ2FwdGlvbjtcblxuICAgIHRoaXMuYnRuRXhwU3RhdGljLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGV4cGFuc2lvbiA9PT0gJ3N0YXRpYycpO1xuICAgIHRoaXMuYnRuRXhwRXhwYW5kaW5nLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGV4cGFuc2lvbiA9PT0gJ2V4cGFuZGluZycpO1xuICAgIHRoaXMuYnRuRXhwRXhwYW5kaW5nLmNsYXNzTGlzdC50b2dnbGUoJ2Nvc21pYy1vbicsIGV4cGFuc2lvbiA9PT0gJ2V4cGFuZGluZycpO1xuICAgIHRoaXMuY2FwdGlvbkV4cGFuc2lvbi50ZXh0Q29udGVudCA9IGluZm8uZXhwYW5zaW9uQ2FwdGlvbjtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVNdXRlVUkobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVJY29uLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHUyNzE1JyA6ICdcdTI2NkEnO1xuICAgIHRoaXMubXV0ZUxhYmVsLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NvdW5kIE9uJztcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVXYXZlU3ZnKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLndhdmVQaGFzZSArPSBkdCAqIDMuODtcbiAgICBjb25zdCBzbW9vdGggPSBNYXRoLm1pbigxLCBkdCAqIDYpO1xuICAgIHRoaXMuY3VycmVudFdhdmVGcmVxICs9ICh0aGlzLnRhcmdldFdhdmVGcmVxIC0gdGhpcy5jdXJyZW50V2F2ZUZyZXEpICogc21vb3RoO1xuXG4gICAgY29uc3Qgd2lkdGggPSAyNDA7XG4gICAgY29uc3QgbWlkWSA9IDExO1xuICAgIGNvbnN0IGFtcCA9IDcuMjtcbiAgICBsZXQgZCA9ICcnO1xuICAgIGNvbnN0IHN0ZXBzID0gNDg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgeCA9IChpIC8gc3RlcHMpICogd2lkdGg7XG4gICAgICBjb25zdCB0ID0gKGkgLyBzdGVwcykgKiBNYXRoLlBJICogMiAqIHRoaXMuY3VycmVudFdhdmVGcmVxIC0gdGhpcy53YXZlUGhhc2U7XG4gICAgICBjb25zdCB5ID0gbWlkWSArIE1hdGguc2luKHQpICogYW1wO1xuICAgICAgZCArPSBpID09PSAwID8gYE0gJHt4LnRvRml4ZWQoMSl9ICR7eS50b0ZpeGVkKDEpfWAgOiBgIEwgJHt4LnRvRml4ZWQoMSl9ICR7eS50b0ZpeGVkKDEpfWA7XG4gICAgfVxuICAgIHRoaXMucmVkc2hpZnRXYXZlUGF0aC5zZXRBdHRyaWJ1dGUoJ2QnLCBkKTtcbiAgICB0aGlzLnJlZHNoaWZ0V2F2ZVBhdGguc2V0QXR0cmlidXRlKCdzdHJva2UnLCB0aGlzLmN1cnJlbnRXYXZlQ29sb3IpO1xuICB9XG5cbiAgcHVibGljIHNob3dTaWdodGxpbmVUb2FzdChtZXNzYWdlOiBzdHJpbmcsIHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudG91ckFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuc2lnaHRsaW5lVG9hc3QudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIGNvbnN0IHZ3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgdmggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgY29uc3QgbWV0ZXJSZWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLXBhbmVsJyk/LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGRvY2tSZWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2xzLWRvY2snKT8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgbWF4UmlnaHRYID1cbiAgICAgIG1ldGVyUmVjdCAmJiBtZXRlclJlY3QubGVmdCA+IDI0MCA/IG1ldGVyUmVjdC5sZWZ0IC0gMTY1IDogdncgLSAxNTU7XG4gICAgY29uc3QgY2xhbXBlZFggPSBNYXRoLm1heCgxNTUsIE1hdGgubWluKG1heFJpZ2h0WCwgeCkpO1xuICAgIGNvbnN0IG1heEJvdHRvbVkgPSBkb2NrUmVjdCA/IGRvY2tSZWN0LnRvcCAtIDI2IDogdmggLSAxODA7XG4gICAgY29uc3QgY2xhbXBlZFkgPSBNYXRoLm1heCgxMDUsIE1hdGgubWluKG1heEJvdHRvbVksIHkpKTtcbiAgICB0aGlzLnNpZ2h0bGluZVRvYXN0LnN0eWxlLmxlZnQgPSBgJHtjbGFtcGVkWH1weGA7XG4gICAgdGhpcy5zaWdodGxpbmVUb2FzdC5zdHlsZS50b3AgPSBgJHtjbGFtcGVkWX1weGA7XG4gICAgdGhpcy5zaWdodGxpbmVUb2FzdC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG5cbiAgICBpZiAodGhpcy5zaWdodGxpbmVUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuc2lnaHRsaW5lVGltZW91dCk7XG4gICAgfVxuICAgIHRoaXMuc2lnaHRsaW5lVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuc2lnaHRsaW5lVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0sIDMwMDApO1xuICB9XG5cbiAgcHVibGljIHNob3dTb2x2ZWRCYW5uZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zb2x2ZWRCYW5uZXIuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIGlmICh0aGlzLnNvbHZlZEJhbm5lclRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5zb2x2ZWRCYW5uZXJUaW1lb3V0KTtcbiAgICB9XG4gICAgdGhpcy5zb2x2ZWRCYW5uZXJUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5zb2x2ZWRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0sIDQyMDApO1xuICB9XG5cbiAgcHVibGljIHNob3dFeHBsYW5hdGlvbk1vZGFsKHN0YXRlSWQ6IFNreVN0YXRlSWQpOiB2b2lkIHtcbiAgICBjb25zdCBpbmZvID0gU0tZX1NUQVRFU1tzdGF0ZUlkXTtcbiAgICB0aGlzLmV4cEV5ZWJyb3cudGV4dENvbnRlbnQgPSBpbmZvLm1vZGFsRXllYnJvdztcbiAgICB0aGlzLmV4cFRpdGxlLnRleHRDb250ZW50ID0gaW5mby5tb2RhbFRpdGxlO1xuICAgIHRoaXMuZXhwQm9keS50ZXh0Q29udGVudCA9IGluZm8ubW9kYWxCb2R5O1xuICAgIHRoaXMuZXhwVm9jYWJUZXJtLnRleHRDb250ZW50ID0gaW5mby52b2NhYlRlcm07XG4gICAgdGhpcy5leHBWb2NhYkRlZi50ZXh0Q29udGVudCA9IGluZm8udm9jYWJEZWY7XG4gICAgdGhpcy5leHBsYW5hdGlvbkNhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnc29sdmVkLWNhcmQnLCBpbmZvLnNvbHZlZCk7XG4gICAgdGhpcy5idG5FeHBDbG9zZS50ZXh0Q29udGVudCA9IGluZm8uc29sdmVkID8gJ01hcnZlbCBhdCB0aGUgTmlnaHQgU2t5JyA6ICdLZWVwIEV4cGxvcmluZyc7XG4gICAgdGhpcy5leHBsYW5hdGlvbk1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlTW9kYWxzKCk6IHZvaWQge1xuICAgIHRoaXMuZXhwbGFuYXRpb25Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm5vdGVzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgb3Blbk5vdGVzTW9kYWwoZGlzY292ZXJlZDogU2V0PFNreVN0YXRlSWQ+KTogdm9pZCB7XG4gICAgdGhpcy5ub3Rlc0xpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpZCBvZiBTS1lfU1RBVEVfT1JERVIpIHtcbiAgICAgIGNvbnN0IGluZm8gPSBTS1lfU1RBVEVTW2lkXTtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gZGlzY292ZXJlZC5oYXMoaWQpO1xuICAgICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaXRlbS5jbGFzc05hbWUgPSBgbm90ZS1pdGVtJHt1bmxvY2tlZCA/ICcnIDogJyBsb2NrZWQnfWA7XG5cbiAgICAgIGNvbnN0IGhlYWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGhlYWQuY2xhc3NOYW1lID0gJ25vdGUtaXRlbS1oZWFkJztcblxuICAgICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB0aXRsZS5jbGFzc05hbWUgPSAnbm90ZS1pdGVtLXRpdGxlJztcbiAgICAgIHRpdGxlLnRleHRDb250ZW50ID0gdW5sb2NrZWQgPyBpbmZvLmJhZGdlTmFtZSA6ICdVbmRpc2NvdmVyZWQgU2t5JztcblxuICAgICAgY29uc3QgdGFnID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgdGFnLmNsYXNzTmFtZSA9ICdub3RlLWl0ZW0tdGFnJztcbiAgICAgIHRhZy50ZXh0Q29udGVudCA9IGAke2luZm8uYWdlID09PSAnaW5maW5pdGUnID8gJ0luZmluaXRlJyA6ICcxMy44IEd5cid9IFx1MDBCNyAke1xuICAgICAgICBpbmZvLmV4cGFuc2lvbiA9PT0gJ3N0YXRpYycgPyAnU3RhdGljJyA6ICdFeHBhbmRpbmcnXG4gICAgICB9YDtcblxuICAgICAgaGVhZC5hcHBlbmRDaGlsZCh0aXRsZSk7XG4gICAgICBoZWFkLmFwcGVuZENoaWxkKHRhZyk7XG5cbiAgICAgIGNvbnN0IGRlc2MgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRlc2MuY2xhc3NOYW1lID0gJ25vdGUtaXRlbS1kZXNjJztcbiAgICAgIGRlc2MudGV4dENvbnRlbnQgPSB1bmxvY2tlZFxuICAgICAgICA/IGAke2luZm8udm9jYWJUZXJtfTogJHtpbmZvLnZvY2FiRGVmfWBcbiAgICAgICAgOiAnVG9nZ2xlIFVuaXZlcnNlIEFnZSBhbmQgQ29zbWljIEV4cGFuc2lvbiB0byBkaXNjb3ZlciB0aGlzIHVuaXZlcnNlISc7XG5cbiAgICAgIGl0ZW0uYXBwZW5kQ2hpbGQoaGVhZCk7XG4gICAgICBpdGVtLmFwcGVuZENoaWxkKGRlc2MpO1xuICAgICAgdGhpcy5ub3Rlc0xpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuICAgIHRoaXMubm90ZXNNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IElOVEVSQUNUSVZFIFNURVAtQlktU1RFUCBUVVRPUklBTCBUT1VSID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHVibGljIHN0YXJ0VG91cigpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlTW9kYWxzKCk7XG4gICAgdGhpcy5zaWdodGxpbmVUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgaWYgKHRoaXMuc2lnaHRsaW5lVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnNpZ2h0bGluZVRpbWVvdXQpO1xuICAgICAgdGhpcy5zaWdodGxpbmVUaW1lb3V0ID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy50b3VyQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnRvdXJTdGVwSW5kZXggPSAwO1xuICAgIHRoaXMucmVuZGVyVG91clN0ZXAoKTtcbiAgfVxuXG4gIHB1YmxpYyBub3RpZnlUb3VyRXZlbnQoZXZlbnROYW1lOiAnYWdlLWNoYW5nZWQnIHwgJ2V4cGFuc2lvbi1jaGFuZ2VkJyk6IHZvaWQge1xuICAgIGlmICghdGhpcy50b3VyQWN0aXZlKSByZXR1cm47XG4gICAgY29uc3Qgc3RlcCA9IFRPVVJfU1RFUFNbdGhpcy50b3VyU3RlcEluZGV4XTtcbiAgICBpZiAoIXN0ZXApIHJldHVybjtcbiAgICBpZiAoc3RlcC5hZHZhbmNlT25FdmVudCA9PT0gZXZlbnROYW1lKSB7XG4gICAgICB0aGlzLm5leHRUb3VyU3RlcCgpO1xuICAgIH0gZWxzZSBpZiAoc3RlcC5pZCA9PT0gJ3dlbGNvbWUnKSB7XG4gICAgICAvLyBJZiB1c2VyIHRvZ2dsZXMgYSBjb250cm9sIGltbWVkaWF0ZWx5IG9uIFN0ZXAgMSwganVtcCBwYXN0IHRoYXQgY29udHJvbCdzIHN0ZXBcbiAgICAgIHRoaXMudG91clN0ZXBJbmRleCA9IGV2ZW50TmFtZSA9PT0gJ2FnZS1jaGFuZ2VkJyA/IDIgOiAxO1xuICAgICAgdGhpcy5yZW5kZXJUb3VyU3RlcCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBuZXh0VG91clN0ZXAoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRvdXJBY3RpdmUpIHJldHVybjtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblRvdXJTdGVwU291bmQoKTtcbiAgICB0aGlzLnRvdXJTdGVwSW5kZXggKz0gMTtcbiAgICBpZiAodGhpcy50b3VyU3RlcEluZGV4ID49IFRPVVJfU1RFUFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmVuZFRvdXIoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJUb3VyU3RlcCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBlbmRUb3VyKCk6IHZvaWQge1xuICAgIHRoaXMudG91ckFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMudG91clNwb3RsaWdodC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRvdXJDb2FjaC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNhcmRBZ2UuY2xhc3NMaXN0LnJlbW92ZSgndG91ci1oaWdobGlnaHQnKTtcbiAgICB0aGlzLmNhcmRFeHBhbnNpb24uY2xhc3NMaXN0LnJlbW92ZSgndG91ci1oaWdobGlnaHQnKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblRvdXJDb21wbGV0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUb3VyU3RlcCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVE9VUl9TVEVQU1t0aGlzLnRvdXJTdGVwSW5kZXhdO1xuICAgIGlmICghc3RlcCkge1xuICAgICAgdGhpcy5lbmRUb3VyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy50b3VyU3RlcFRhZy50ZXh0Q29udGVudCA9IGBTdGVwICR7dGhpcy50b3VyU3RlcEluZGV4ICsgMX0gb2YgJHtUT1VSX1NURVBTLmxlbmd0aH1gO1xuICAgIHRoaXMudG91clRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLnRvdXJCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgIHRoaXMuYnRuVG91ck5leHQudGV4dENvbnRlbnQgPSBzdGVwLm5leHRMYWJlbDtcblxuICAgIHRoaXMuY2FyZEFnZS5jbGFzc0xpc3QudG9nZ2xlKCd0b3VyLWhpZ2hsaWdodCcsIHN0ZXAudGFyZ2V0U2VsZWN0b3IgPT09ICcjY2FyZC1hZ2UnKTtcbiAgICB0aGlzLmNhcmRFeHBhbnNpb24uY2xhc3NMaXN0LnRvZ2dsZSgndG91ci1oaWdobGlnaHQnLCBzdGVwLnRhcmdldFNlbGVjdG9yID09PSAnI2NhcmQtZXhwYW5zaW9uJyk7XG5cbiAgICB0aGlzLnRvdXJTcG90bGlnaHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50b3VyQ29hY2guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5wb3NpdGlvblRvdXJDb2FjaCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3NpdGlvblRvdXJDb2FjaCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVE9VUl9TVEVQU1t0aGlzLnRvdXJTdGVwSW5kZXhdO1xuICAgIGlmICghc3RlcCkgcmV0dXJuO1xuXG4gICAgY29uc3QgdncgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCB2aCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICBjb25zdCBjb2FjaFcgPSBNYXRoLm1pbigzOTAsIHZ3ICogMC45KTtcbiAgICBjb25zdCBjb2FjaEggPSB0aGlzLnRvdXJDb2FjaC5vZmZzZXRIZWlnaHQgfHwgMTkwO1xuXG4gICAgbGV0IHNwb3RSZWN0OiB7IGxlZnQ6IG51bWJlcjsgdG9wOiBudW1iZXI7IHdpZHRoOiBudW1iZXI7IGhlaWdodDogbnVtYmVyIH07XG5cbiAgICBpZiAoc3RlcC50YXJnZXRTZWxlY3Rvcikge1xuICAgICAgY29uc3QgZWwgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKHN0ZXAudGFyZ2V0U2VsZWN0b3IpO1xuICAgICAgaWYgKGVsKSB7XG4gICAgICAgIGNvbnN0IHIgPSBlbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgY29uc3QgcGFkID0gNjtcbiAgICAgICAgc3BvdFJlY3QgPSB7XG4gICAgICAgICAgbGVmdDogTWF0aC5tYXgoNCwgci5sZWZ0IC0gcGFkKSxcbiAgICAgICAgICB0b3A6IE1hdGgubWF4KDQsIHIudG9wIC0gcGFkKSxcbiAgICAgICAgICB3aWR0aDogci53aWR0aCArIHBhZCAqIDIsXG4gICAgICAgICAgaGVpZ2h0OiByLmhlaWdodCArIHBhZCAqIDIsXG4gICAgICAgIH07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcG90UmVjdCA9IHsgbGVmdDogdncgKiAwLjE1LCB0b3A6IHZoICogMC4xNCwgd2lkdGg6IHZ3ICogMC43LCBoZWlnaHQ6IHZoICogMC4zNiB9O1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTcG90bGlnaHQgdGhlIG9wZW4gdXBwZXIgc2t5LWRvbWUgYXJlYSB3aXRob3V0IGNvbGxpZGluZyB3aXRoIHRvcC1odWQgb3IgbWV0ZXItcGFuZWxcbiAgICAgIGNvbnN0IG1ldGVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItcGFuZWwnKTtcbiAgICAgIGNvbnN0IGRvY2tFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9scy1kb2NrJyk7XG4gICAgICBjb25zdCBtZXRlclJlY3QgPSBtZXRlckVsPy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IGRvY2tSZWN0ID0gZG9ja0VsPy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcblxuICAgICAgY29uc3QgaXNXaWRlID0gdncgPj0gNzIwO1xuICAgICAgY29uc3QgdG9wWSA9IE1hdGgubWF4KDc2LCB2aCAqIDAuMTMpO1xuICAgICAgY29uc3QgbWF4Qm90dG9tID0gZG9ja1JlY3QgPyBkb2NrUmVjdC50b3AgLSBjb2FjaEggLSAyOCA6IHZoICogMC41MDtcbiAgICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDExMCwgTWF0aC5taW4oMjIwLCBtYXhCb3R0b20gLSB0b3BZKSk7XG5cbiAgICAgIGlmIChpc1dpZGUgJiYgbWV0ZXJSZWN0ICYmIG1ldGVyUmVjdC5sZWZ0ID4gMzIwKSB7XG4gICAgICAgIGNvbnN0IGxlZnRYID0gTWF0aC5tYXgoMjQsIHZ3ICogMC4wOCk7XG4gICAgICAgIGNvbnN0IHJpZ2h0WCA9IG1ldGVyUmVjdC5sZWZ0IC0gMjQ7XG4gICAgICAgIHNwb3RSZWN0ID0ge1xuICAgICAgICAgIGxlZnQ6IGxlZnRYLFxuICAgICAgICAgIHRvcDogdG9wWSxcbiAgICAgICAgICB3aWR0aDogTWF0aC5tYXgoMjQwLCByaWdodFggLSBsZWZ0WCksXG4gICAgICAgICAgaGVpZ2h0OiBhdmFpbEgsXG4gICAgICAgIH07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBiZWxvd01ldGVyVG9wID0gbWV0ZXJSZWN0ID8gTWF0aC5taW4odmggKiAwLjQyLCBtZXRlclJlY3QuYm90dG9tICsgMTQpIDogdG9wWTtcbiAgICAgICAgc3BvdFJlY3QgPSB7XG4gICAgICAgICAgbGVmdDogTWF0aC5tYXgoMTYsIHZ3ICogMC4wOCksXG4gICAgICAgICAgdG9wOiBiZWxvd01ldGVyVG9wLFxuICAgICAgICAgIHdpZHRoOiB2dyAqIDAuODQsXG4gICAgICAgICAgaGVpZ2h0OiBNYXRoLm1heCg5MCwgTWF0aC5taW4oMTUwLCAoZG9ja1JlY3QgPyBkb2NrUmVjdC50b3AgLSBiZWxvd01ldGVyVG9wIC0gY29hY2hIIC0gMjAgOiAxMjApKSksXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy50b3VyU3BvdGxpZ2h0LnN0eWxlLmxlZnQgPSBgJHtzcG90UmVjdC5sZWZ0fXB4YDtcbiAgICB0aGlzLnRvdXJTcG90bGlnaHQuc3R5bGUudG9wID0gYCR7c3BvdFJlY3QudG9wfXB4YDtcbiAgICB0aGlzLnRvdXJTcG90bGlnaHQuc3R5bGUud2lkdGggPSBgJHtzcG90UmVjdC53aWR0aH1weGA7XG4gICAgdGhpcy50b3VyU3BvdGxpZ2h0LnN0eWxlLmhlaWdodCA9IGAke3Nwb3RSZWN0LmhlaWdodH1weGA7XG5cbiAgICAvLyBQb3NpdGlvbiBjb2FjaCBjYXJkIGNsZWFubHkgd2l0aG91dCBvdmVybGFwcGluZyB0aGUgc3BvdGxpZ2h0ZWQgZWxlbWVudCBvciBib3R0b20gZG9ja1xuICAgIGNvbnN0IGRvY2tSZWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2xzLWRvY2snKT8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgbWFyZ2luID0gMTQ7XG4gICAgbGV0IGNvYWNoTGVmdCA9IHNwb3RSZWN0LmxlZnQgKyBzcG90UmVjdC53aWR0aCAqIDAuNSAtIGNvYWNoVyAqIDAuNTtcbiAgICBjb2FjaExlZnQgPSBNYXRoLm1heCgxMiwgTWF0aC5taW4odncgLSBjb2FjaFcgLSAxMiwgY29hY2hMZWZ0KSk7XG5cbiAgICBsZXQgY29hY2hUb3A6IG51bWJlcjtcbiAgICBpZiAoc3RlcC50YXJnZXRTZWxlY3RvciA9PT0gJyNjYXJkLWFnZScgfHwgc3RlcC50YXJnZXRTZWxlY3RvciA9PT0gJyNjYXJkLWV4cGFuc2lvbicpIHtcbiAgICAgIC8vIFBsYWNlIGNsZWFubHkgYWJvdmUgdGhlIHNwb3RsaWdodGVkIGJvdHRvbSB0b2dnbGUgY2FyZFxuICAgICAgY29hY2hUb3AgPSBNYXRoLm1heCg2Niwgc3BvdFJlY3QudG9wIC0gY29hY2hIIC0gbWFyZ2luKTtcbiAgICB9IGVsc2UgaWYgKHN0ZXAudGFyZ2V0U2VsZWN0b3IgPT09ICcjbWV0ZXItcGFuZWwnKSB7XG4gICAgICAvLyBQbGFjZSB0byB0aGUgbGVmdCBvZiBtZXRlciBwYW5lbCBvbiB3aWRlIHNjcmVlbnMsIG9yIGJlbG93IGl0IG9uIG5hcnJvdyBzY3JlZW5zXG4gICAgICBpZiAoc3BvdFJlY3QubGVmdCA+IGNvYWNoVyArIDI0KSB7XG4gICAgICAgIGNvYWNoTGVmdCA9IHNwb3RSZWN0LmxlZnQgLSBjb2FjaFcgLSBtYXJnaW47XG4gICAgICAgIGNvYWNoVG9wID0gTWF0aC5tYXgoNzIsIE1hdGgubWluKHZoIC0gY29hY2hIIC0gMTYsIHNwb3RSZWN0LnRvcCkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29hY2hUb3AgPSBNYXRoLm1pbih2aCAtIGNvYWNoSCAtIDE2LCBzcG90UmVjdC50b3AgKyBzcG90UmVjdC5oZWlnaHQgKyBtYXJnaW4pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTdGVwIDEgKHNreSBkb21lKTogcGxhY2UgYmVsb3cgc3BvdGxpZ2h0LCBjbGFtcGVkIGFib3ZlIGJvdHRvbSBjb250cm9scyBkb2NrXG4gICAgICBjb25zdCBtYXhDb2FjaFRvcCA9IGRvY2tSZWN0ID8gZG9ja1JlY3QudG9wIC0gY29hY2hIIC0gMTQgOiB2aCAtIGNvYWNoSCAtIDE2O1xuICAgICAgY29hY2hUb3AgPSBNYXRoLm1heCg2NiwgTWF0aC5taW4obWF4Q29hY2hUb3AsIHNwb3RSZWN0LnRvcCArIHNwb3RSZWN0LmhlaWdodCArIG1hcmdpbikpO1xuICAgIH1cblxuICAgIHRoaXMudG91ckNvYWNoLnN0eWxlLmxlZnQgPSBgJHtjb2FjaExlZnR9cHhgO1xuICAgIHRoaXMudG91ckNvYWNoLnN0eWxlLnRvcCA9IGAke2NvYWNoVG9wfXB4YDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRFeHBlcmllbmNlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBBbHNvIGFsbG93IHRhcHBpbmcgYW55d2hlcmUgb24gdGhlIHRpdGxlIG92ZXJsYXkgY2FyZCBiYWNrZ3JvdW5kIHRvIHN0YXJ0IG9uY2UgcmVhZHlcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMudGl0bGVPdmVybGF5ICYmICF0aGlzLmJ0blN0YXJ0LmRpc2FibGVkKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRFeHBlcmllbmNlKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkFnZUluZmluaXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25TZXRBZ2UoJ2luZmluaXRlJykpO1xuICAgIHRoaXMuYnRuQWdlRmluaXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25TZXRBZ2UoJ2Zpbml0ZScpKTtcbiAgICB0aGlzLmJ0bkV4cFN0YXRpYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU2V0RXhwYW5zaW9uKCdzdGF0aWMnKSk7XG4gICAgdGhpcy5idG5FeHBFeHBhbmRpbmcuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblNldEV4cGFuc2lvbignZXhwYW5kaW5nJykpO1xuXG4gICAgdGhpcy5idG5Ub3VyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub3VyU3RlcFNvdW5kKCk7XG4gICAgICB0aGlzLnN0YXJ0VG91cigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZVVJKG11dGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRGlzY292ZXJpZXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvdXJTdGVwU291bmQoKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ29wZW4tbm90ZXMnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVG91ck5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm5leHRUb3VyU3RlcCgpKTtcbiAgICB0aGlzLmJ0blRvdXJTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub3VyU3RlcFNvdW5kKCk7XG4gICAgICB0aGlzLmVuZFRvdXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRXhwQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvdXJTdGVwU291bmQoKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTm90ZXNDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG91clN0ZXBTb3VuZCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFscygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ob3Rlc1RvdXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvdXJTdGVwU291bmQoKTtcbiAgICAgIHRoaXMuc3RhcnRUb3VyKCk7XG4gICAgfSk7XG5cbiAgICAvLyBDbG9zZSBtb2RhbHMgYnkgY2xpY2tpbmcgYmFja2Ryb3BcbiAgICB0aGlzLmV4cGxhbmF0aW9uTW9kYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLmV4cGxhbmF0aW9uTW9kYWwpIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICB9KTtcbiAgICB0aGlzLm5vdGVzTW9kYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLm5vdGVzTW9kYWwpIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUxpc3RlbmVyKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZQUFJLEVBQUUsUUFBUSxpQkFBaUIsRUFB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O0FBQzlCLFVBQUksT0FBTyxNQUFNO0FBQ2YsZUFBTyxLQUFLLFFBQVEsS0FBSyxlQUFlO0FBQUEsTUFDMUM7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsYUFBTyxPQUFPO0FBQUEsUUFDWixPQUFPLEtBQUssZUFBZTtBQUFBLFFBQzNCLEtBQUssQ0FBQyxZQUFvQjtBQUN4QixnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLEVBQUUsQ0FBQztBQUNqRCxnQkFBTSxLQUFLLFVBQVU7QUFDckIsbUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGlCQUFLLE9BQU8sZUFBZSxFQUFFO0FBQzdCLGlCQUFLLElBQUksY0FBYyxFQUFFO0FBQUEsVUFDM0I7QUFDQSxlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBQUEsUUFDQSxPQUFPLE1BQU07QUFDWCxlQUFLLFNBQVM7QUFDZCxlQUFLLE9BQU8sVUFBVSxJQUFJO0FBQUEsUUFDNUI7QUFBQSxRQUNBLFFBQVEsTUFBTTtBQUNaLGVBQUssU0FBUztBQUNkLGVBQUssT0FBTyxVQUFVLEtBQUs7QUFBQSxRQUM3QjtBQUFBLFFBQ0EsUUFBUSxDQUFDLFFBQXFCLEtBQUssT0FBTyxHQUFHO0FBQUEsUUFDN0MsY0FBYyxDQUFDLFFBQXlCLEtBQUssYUFBYSxHQUFHO0FBQUEsUUFDN0QsaUJBQWlCLE1BQU0sS0FBSyxnQkFBZ0I7QUFBQSxRQUM1QyxXQUFXLE1BQU0sS0FBSyxJQUFJLFVBQVU7QUFBQSxNQUN0QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsTUFBTSxNQUFNLElBQUksa0JBQWtCO0FBQ2xDLE9BQUssSUFBSSxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgImRvY2tSZWN0IiwgIlBoYXNlciJdCn0K
