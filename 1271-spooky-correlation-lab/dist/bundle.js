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

  // ../tmp/pf-build-phaser-shim-UnGjmS/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-UnGjmS/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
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
    audio;
    loaded = false;
    unlocked = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.62,
        muteStorageKey: "spooky_correlation_lab_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/lab_ambient.mp3",
        emit: "assets/audio/sfx_emit.wav",
        pass: "assets/audio/sfx_pass.wav",
        block: "assets/audio/sfx_block.wav",
        batch: "assets/audio/sfx_batch.wav",
        bell: "assets/audio/sfx_bell.wav",
        click: "assets/audio/sfx_click.wav",
        dial: "assets/audio/sfx_dial.wav"
      });
    }
    unlockAndStartBgm() {
      if (!this.unlocked) {
        this.unlocked = true;
        void this.audio.unlock();
        void this.preload().then(() => {
          if (!this.audio.isMuted()) {
            this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 900 });
          }
        });
      }
    }
    playSfx(key, opts) {
      if (!this.unlocked) {
        this.unlockAndStartBgm();
      }
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.65,
        rate: opts?.rate ?? 1,
        jitter: key === "dial" || key === "emit" ? 0.05 : 0.02
      });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && this.unlocked) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    bg;
    emitterSprite;
    detASprite;
    detBSprite;
    polASprite;
    polBSprite;
    beamGfx;
    overlayGfx;
    particleGfx;
    labelDistance;
    labelA;
    labelB;
    labelEmitter;
    thetaA = 0;
    thetaB = 22.5;
    targetThetaA = 0;
    targetThetaB = 22.5;
    bellGlow = false;
    elapsed = 0;
    pulses = [];
    sparks = [];
    tags = [];
    // Layout anchors updated by layoutScene()
    benchY = 300;
    centerX = 640;
    detAX = 180;
    detBX = 1100;
    polAX = 310;
    polBX = 970;
    unitScale = 0.5;
    detAFlash = 0;
    detAFlashColor = 2282478;
    detBFlash = 0;
    detBFlashColor = 11032055;
    emitterFlash = 0;
    onReadyCb;
    constructor() {
      super({ key: "LabScene" });
    }
    setOnReady(cb) {
      this.onReadyCb = cb;
    }
    preload() {
      this.load.image("lab_bench", "assets/backgrounds/lab_bench.png");
      this.load.image("photon_emitter", "assets/sprites/photon_emitter.png");
      this.load.image("detector_prism", "assets/sprites/detector_prism.png");
      this.load.image("polarizer_ring", "assets/sprites/polarizer_ring.png");
    }
    create() {
      this.pulses = [];
      this.sparks = [];
      this.tags = [];
      this.elapsed = 0;
      this.detAFlash = 0;
      this.detAFlashColor = 2282478;
      this.detBFlash = 0;
      this.detBFlashColor = 11032055;
      this.emitterFlash = 0;
      this.bellGlow = false;
      this.bg = this.add.image(0, 0, "lab_bench").setOrigin(0.5, 0.5).setDepth(0);
      this.beamGfx = this.add.graphics().setDepth(2);
      this.emitterSprite = this.add.image(0, 0, "photon_emitter").setOrigin(0.5, 0.56).setDepth(5);
      this.detASprite = this.add.image(0, 0, "detector_prism").setOrigin(0.5, 0.56).setFlipX(true).setDepth(5);
      this.detBSprite = this.add.image(0, 0, "detector_prism").setOrigin(0.5, 0.56).setDepth(5);
      this.polASprite = this.add.image(0, 0, "polarizer_ring").setOrigin(0.5, 0.5).setDepth(6);
      this.polBSprite = this.add.image(0, 0, "polarizer_ring").setOrigin(0.5, 0.5).setDepth(6);
      this.overlayGfx = this.add.graphics().setDepth(7);
      this.particleGfx = this.add.graphics().setDepth(8);
      const labelStyle = {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        color: "#bae6fd",
        backgroundColor: "rgba(8, 15, 30, 0.78)",
        padding: { x: 8, y: 3 }
      };
      this.labelDistance = this.add.text(0, 0, "\u25C4  4.2 LIGHT-YEARS SEPARATION  \u25BA", {
        ...labelStyle,
        color: "#e0f2fe",
        fontSize: "12px"
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.labelEmitter = this.add.text(0, 0, "ENTANGLED SOURCE", {
        ...labelStyle,
        color: "#67e8f9",
        fontSize: "11px"
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.labelA = this.add.text(0, 0, "\u03B8A = 0.0\xB0", {
        ...labelStyle,
        color: "#22d3ee",
        fontSize: "12px"
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.labelB = this.add.text(0, 0, "\u03B8B = 22.5\xB0", {
        ...labelStyle,
        color: "#d8b4fe",
        fontSize: "12px"
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.layoutScene(this.scale.width, this.scale.height);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      if (this.onReadyCb) {
        this.onReadyCb();
      }
    }
    handleResize(gameSize) {
      this.layoutScene(gameSize.width, gameSize.height);
    }
    layoutScene(w, h) {
      const safeW = Math.max(320, w);
      const safeH = Math.max(300, h);
      const bgScale = Math.max(safeW / 2048, safeH / 1024);
      this.bg.setPosition(safeW * 0.5, safeH * 0.5).setScale(bgScale);
      const isPortrait = safeH > safeW * 1.05;
      const isCompactLandscape = safeH < 460;
      this.benchY = isPortrait ? safeH * 0.44 : isCompactLandscape ? safeH * 0.4 : safeH * 0.47;
      this.centerX = safeW * 0.5;
      const span = Math.min(safeW * 0.42, 500);
      this.detAX = this.centerX - span;
      this.detBX = this.centerX + span;
      this.polAX = this.centerX - span * 0.56;
      this.polBX = this.centerX + span * 0.56;
      const scaleByW = span / 560;
      const scaleByH = safeH / 1150;
      this.unitScale = import_phaser.default.Math.Clamp(Math.min(scaleByW, scaleByH), 0.25, 0.62);
      this.emitterSprite.setPosition(this.centerX, this.benchY).setScale(this.unitScale * 1.12);
      this.detASprite.setPosition(this.detAX, this.benchY).setScale(this.unitScale * 0.96);
      this.detBSprite.setPosition(this.detBX, this.benchY).setScale(this.unitScale * 0.96);
      const polScale = this.unitScale * 0.68;
      this.polASprite.setPosition(this.polAX, this.benchY - 8 * this.unitScale).setScale(polScale);
      this.polBSprite.setPosition(this.polBX, this.benchY - 8 * this.unitScale).setScale(polScale);
      const fontSize = safeW < 520 ? "10px" : "12px";
      this.labelDistance.setFontSize(fontSize).setPosition(this.centerX, this.benchY - 118 * this.unitScale - 18);
      this.labelEmitter.setVisible(safeW >= 480).setFontSize("11px").setPosition(this.centerX, this.benchY + 86 * this.unitScale + 12);
      this.labelA.setFontSize(fontSize).setPosition(this.polAX, this.benchY + 76 * this.unitScale + 10);
      this.labelB.setFontSize(fontSize).setPosition(this.polBX, this.benchY + 76 * this.unitScale + 10);
    }
    setAngles(thetaA, thetaB) {
      this.targetThetaA = thetaA;
      this.targetThetaB = thetaB;
      if (this.labelA) this.labelA.setText(`\u03B8A = ${thetaA.toFixed(1)}\xB0`);
      if (this.labelB) this.labelB.setText(`\u03B8B = ${thetaB.toFixed(1)}\xB0`);
    }
    setBellGlow(active) {
      this.bellGlow = active;
    }
    fireVisualPair(result, onArrive) {
      this.emitterFlash = 1;
      this.pulses.push({
        progress: 0,
        speed: 1.55,
        result,
        completed: false,
        isBatch: false,
        onArrive
      });
    }
    fireVisualBatch(samples, onBatchDone) {
      this.emitterFlash = 1;
      const count = Math.min(samples.length, 10);
      for (let i = 0; i < count; i++) {
        const sample = samples[i];
        const delayOffset = -i * 0.14;
        this.pulses.push({
          progress: delayOffset,
          speed: 2.6,
          result: sample,
          completed: false,
          isBatch: true,
          onArrive: i === count - 1 ? onBatchDone : void 0
        });
      }
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 115;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.24,
          color,
          size: 2 + Math.random() * 2.5
        });
      }
    }
    spawnFloatingTag(x, y, label, color) {
      if (this.tags.length > 10) {
        const old = this.tags.shift();
        old?.text.destroy();
      }
      const text = this.add.text(x, y, label, {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        color,
        backgroundColor: "rgba(6, 12, 26, 0.85)",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 0.5).setDepth(12);
      this.tags.push({ text, age: 0, duration: 1.15, startY: y });
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      this.thetaA += (this.targetThetaA - this.thetaA) * Math.min(1, dt * 14);
      this.thetaB += (this.targetThetaB - this.thetaB) * Math.min(1, dt * 14);
      if (this.polASprite) {
        this.polASprite.setRotation(import_phaser.default.Math.DegToRad(this.thetaA));
      }
      if (this.polBSprite) {
        this.polBSprite.setRotation(import_phaser.default.Math.DegToRad(this.thetaB));
      }
      this.emitterFlash = Math.max(0, this.emitterFlash - dt * 2.8);
      this.detAFlash = Math.max(0, this.detAFlash - dt * 2.4);
      this.detBFlash = Math.max(0, this.detBFlash - dt * 2.4);
      const beamY = this.benchY - 8 * this.unitScale;
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.progress += dt * p.speed;
        if (p.progress >= 1 && !p.completed) {
          p.completed = true;
          const colA = p.result.a === 1 ? 2282478 : 16478597;
          const colB = p.result.b === 1 ? 2282478 : 16478597;
          this.detAFlash = 1;
          this.detAFlashColor = colA;
          this.detBFlash = 1;
          this.detBFlashColor = colB;
          this.spawnSparks(this.detAX, beamY, colA, p.isBatch ? 5 : 12);
          this.spawnSparks(this.detBX, beamY, colB, p.isBatch ? 5 : 12);
          if (!p.isBatch) {
            this.spawnFloatingTag(
              this.detAX,
              beamY - 56 * this.unitScale,
              p.result.a === 1 ? "+1 PASS" : "-1 BLOCK",
              p.result.a === 1 ? "#67e8f9" : "#fda4af"
            );
            this.spawnFloatingTag(
              this.detBX,
              beamY - 56 * this.unitScale,
              p.result.b === 1 ? "+1 PASS" : "-1 BLOCK",
              p.result.b === 1 ? "#67e8f9" : "#fda4af"
            );
            this.spawnFloatingTag(
              this.centerX,
              beamY - 76 * this.unitScale,
              p.result.matched ? "\u2605 MATCH!" : "\xD7 MISMATCH",
              p.result.matched ? "#34d399" : "#fbbf24"
            );
          }
          if (p.onArrive) {
            p.onArrive();
          }
          this.pulses.splice(i, 1);
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
        }
      }
      for (let i = this.tags.length - 1; i >= 0; i--) {
        const tag = this.tags[i];
        tag.age += dt;
        const t = tag.age / tag.duration;
        if (t >= 1) {
          tag.text.destroy();
          this.tags.splice(i, 1);
        } else {
          tag.text.setY(tag.startY - t * 28);
          tag.text.setAlpha(1 - t * t);
        }
      }
      this.drawOpticalBench(beamY);
    }
    drawOpticalBench(beamY) {
      if (!this.beamGfx || !this.overlayGfx || !this.particleGfx) return;
      this.beamGfx.clear();
      this.overlayGfx.clear();
      this.particleGfx.clear();
      const pulseWave = 0.5 + 0.5 * Math.sin(this.elapsed * 3.1);
      const haloColor = this.bellGlow ? 3462041 : 2282478;
      const haloAlpha = (this.bellGlow ? 0.16 : 0.1) + pulseWave * 0.06 + this.emitterFlash * 0.18;
      const haloR = (88 + pulseWave * 14 + this.emitterFlash * 22) * this.unitScale;
      this.beamGfx.fillStyle(haloColor, haloAlpha);
      this.beamGfx.fillCircle(this.centerX, beamY, haloR);
      this.beamGfx.fillStyle(11032055, 0.08 + pulseWave * 0.04);
      this.beamGfx.fillCircle(this.centerX, beamY, haloR * 1.45);
      this.beamGfx.lineStyle(4, 2282478, 0.14);
      this.beamGfx.beginPath();
      this.beamGfx.moveTo(this.detAX, beamY);
      this.beamGfx.lineTo(this.detBX, beamY);
      this.beamGfx.strokePath();
      this.beamGfx.lineStyle(1.5, 6809849, 0.42);
      this.beamGfx.beginPath();
      this.beamGfx.moveTo(this.detAX, beamY);
      this.beamGfx.lineTo(this.detBX, beamY);
      this.beamGfx.strokePath();
      this.beamGfx.lineStyle(1.2, 11032055, 0.3);
      this.beamGfx.beginPath();
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const x = import_phaser.default.Math.Linear(this.detAX, this.detBX, frac);
        const distFromCenter = Math.abs(frac - 0.5) * 2;
        const amp = Math.sin(distFromCenter * Math.PI) * 7 * this.unitScale;
        const y = beamY + Math.sin(frac * 22 - this.elapsed * 5) * amp;
        if (i === 0) this.beamGfx.moveTo(x, y);
        else this.beamGfx.lineTo(x, y);
      }
      this.beamGfx.strokePath();
      this.drawPolarizerAxis(this.polAX, beamY, this.thetaA, 2282478);
      this.drawPolarizerAxis(this.polBX, beamY, this.thetaB, 12616956);
      if (this.detAFlash > 0.01) {
        this.overlayGfx.lineStyle(3, this.detAFlashColor, this.detAFlash * 0.9);
        this.overlayGfx.strokeCircle(this.detAX, beamY, (52 + (1 - this.detAFlash) * 28) * this.unitScale);
        this.overlayGfx.fillStyle(this.detAFlashColor, this.detAFlash * 0.25);
        this.overlayGfx.fillCircle(this.detAX, beamY, 44 * this.unitScale);
      }
      if (this.detBFlash > 0.01) {
        this.overlayGfx.lineStyle(3, this.detBFlashColor, this.detBFlash * 0.9);
        this.overlayGfx.strokeCircle(this.detBX, beamY, (52 + (1 - this.detBFlash) * 28) * this.unitScale);
        this.overlayGfx.fillStyle(this.detBFlashColor, this.detBFlash * 0.25);
        this.overlayGfx.fillCircle(this.detBX, beamY, 44 * this.unitScale);
      }
      for (const p of this.pulses) {
        if (p.progress < 0) continue;
        const t = import_phaser.default.Math.Clamp(p.progress, 0, 1);
        const xLeft = import_phaser.default.Math.Linear(this.centerX, this.detAX, t);
        const xRight = import_phaser.default.Math.Linear(this.centerX, this.detBX, t);
        const waveY = Math.sin(t * 18) * 3.5;
        this.overlayGfx.fillStyle(2282478, 0.32);
        this.overlayGfx.fillCircle(xLeft, beamY + waveY, 13 * this.unitScale + 4);
        this.overlayGfx.fillStyle(16777215, 0.95);
        this.overlayGfx.fillCircle(xLeft, beamY + waveY, 5.5 * this.unitScale + 2);
        this.overlayGfx.fillStyle(11032055, 0.34);
        this.overlayGfx.fillCircle(xRight, beamY - waveY, 13 * this.unitScale + 4);
        this.overlayGfx.fillStyle(16777215, 0.95);
        this.overlayGfx.fillCircle(xRight, beamY - waveY, 5.5 * this.unitScale + 2);
      }
      for (const s of this.sparks) {
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        this.particleGfx.fillStyle(s.color, alpha);
        this.particleGfx.fillCircle(s.x, s.y, s.size * alpha);
      }
    }
    drawPolarizerAxis(x, y, angleDeg, color) {
      const rad = import_phaser.default.Math.DegToRad(angleDeg - 90);
      const len = 54 * this.unitScale;
      const dx = Math.cos(rad) * len;
      const dy = Math.sin(rad) * len;
      this.overlayGfx.lineStyle(4, color, 0.3);
      this.overlayGfx.beginPath();
      this.overlayGfx.moveTo(x - dx, y - dy);
      this.overlayGfx.lineTo(x + dx, y + dy);
      this.overlayGfx.strokePath();
      this.overlayGfx.lineStyle(2, 16777215, 0.92);
      this.overlayGfx.beginPath();
      this.overlayGfx.moveTo(x - dx * 0.85, y - dy * 0.85);
      this.overlayGfx.lineTo(x + dx * 0.85, y + dy * 0.85);
      this.overlayGfx.strokePath();
    }
  };

  // src/content.ts
  var TUTORIAL_STEPS = [
    {
      title: "Step 1: Meet the Entangled Twins",
      body: 'The glowing crystal in the center creates entangled photons \u2014 twin particles of light that stay linked even light-years apart. Click "Fire 1 Pair" to watch a pair travel to Detectors A and B!',
      hint: "Click Fire 1 Pair below."
    },
    {
      title: "Step 2: Tilt the Polarizers to 22.5\xB0",
      body: "Each detector has a polarizer (like microscopic slotted sunglasses). Set Detector A to 0\xB0 and Detector B to 22.5\xB0 \u2014 the famous Clauser\u2013Aspect\u2013Zeilinger test angle!",
      hint: "Set \u03B8A = 0\xB0 and \u03B8B = 22.5\xB0."
    },
    {
      title: "Step 3: Beat the 75% Classical Limit!",
      body: 'If photons carried secret pre-agreed instructions, they could match at most 75% of the time at \u0394\u03B8 = 22.5\xB0. Click "Fire 100 Pairs" and watch Quantum cos\xB2(22.5\xB0) surge past 75% to ~85%!',
      hint: "Click Fire 100 Pairs to violate Bell\u2019s Inequality."
    },
    {
      title: "Step 4: Can We Text Faster Than Light?",
      body: 'Amazing \u2014 you beat the classical limit! Now click "Causality Check" in the top bar to see why Alice still cannot send a faster-than-light message to Bob.',
      hint: "Open Causality Check at the top."
    }
  ];
  var BRIEFINGS = {
    bell_violation: {
      id: "bell_violation",
      kicker: "Milestone Unlocked \u2022 Bell\u2019s Inequality Violated",
      title: "You Just Proved Reality Isn\u2019t Running on Secret Scripts!",
      paragraphs: [
        "At a 22.5\xB0 angle gap, any \u201Clocal hidden-variable\u201D theory \u2014 where twin photons carry secret pre-agreed instructions from the emitter \u2014 hits a strict 75% ceiling.",
        "Your lab just measured ~85% matches, matching the quantum cos\xB2(22.5\xB0) curve! In 2022, physicists John Clauser, Alain Aspect, and Anton Zeilinger won the Nobel Prize in Physics for proving this in real labs."
      ],
      realWorldTitle: "Real-World Tech Link: Quantum Randomness",
      realWorldBody: "Because the outcomes are not secretly decided in advance, Bell-test experiments are used today as certified quantum random number generators (QRNGs) to protect banking keys and scientific simulations."
    },
    causality_intact: {
      id: "causality_intact",
      kicker: "Milestone Unlocked \u2022 Causality Intact",
      title: "Spooky Correlations \u2014 Zero Faster-Than-Light Texting",
      paragraphs: [
        "Even when Alice changes her polarizer angle light-years away, Bob\u2019s own detector stream always looks like a 50/50 coin flip. There is no hidden pattern Bob can read by himself!",
        "The 85% spooky correlation only shows up later when Alice and Bob meet up (or text at normal light speed) to compare their notebooks side by side. Einstein\u2019s cosmic speed limit stays 100% safe!"
      ],
      realWorldTitle: "Real-World Tech Link: Quantum Cryptography (QKD)",
      realWorldBody: "Quantum Key Distribution (like the E91 protocol) uses entangled photons sent through fiber optics and satellites. If a hacker tries to peek at the photons, they break the Bell violation (>75%), instantly alerting Alice and Bob that the line is tapped!"
    },
    lab_mastery: {
      id: "lab_mastery",
      kicker: "Lab Mastery \u2022 Full Angle Sweep Complete",
      title: "Quantum Foundations Experimentalist",
      paragraphs: [
        "You have tested multiple polarizer angle gaps across the full cos\xB2(\u0394\u03B8) curve \u2014 seeing 100% agreement at 0\xB0, Bell-breaking 85.4% at 22.5\xB0, 50% randomness at 45\xB0, and opposite outcomes at 90\xB0.",
        "Keep experimenting with any angle combination or replay the Causality Check to explore how quantum mechanics powers tomorrow\u2019s technology."
      ],
      realWorldTitle: "Real-World Tech Link: The Quantum Internet",
      realWorldBody: "Engineers around the world are building quantum repeaters and orbiting entanglement satellites so cities can share entangled photons over thousands of kilometers for ultra-secure networks and linked quantum computers."
    }
  };
  var GLOSSARY_ITEMS = [
    {
      term: "Entangled Photons",
      definition: "Two particles of light created together in a single quantum state. Even when separated by light-years, measuring one immediately correlates with the measurement of its twin."
    },
    {
      term: "Polarizer (Angle \u03B8)",
      definition: "An optical filter with a directional axis \u2014 like microscopic slotted sunglasses. Each photon either passes straight through (+1 PASS) or gets deflected/blocked (-1 BLOCK)."
    },
    {
      term: "Hidden Variables (Classical 75% Ceiling)",
      definition: "The everyday common-sense guess that twin photons carry secret pre-agreed instructions from birth. Physicist John Bell proved secret instructions can never beat 75% at the 22.5\xB0 test angle."
    },
    {
      term: "Bell\u2019s Inequality Violation",
      definition: "When real quantum measurements follow cos\xB2(\u0394\u03B8) (hitting 85.4% at 22.5\xB0), beating the 75% classical limit and proving nature is genuinely quantum."
    },
    {
      term: "Causality (No-FTL Messaging)",
      definition: "Because each detector\u2019s individual output is always 50/50 random, neither side can control what the other sees \u2014 so information never travels faster than light."
    },
    {
      term: "Quantum Cryptography (QKD)",
      definition: "Real-world secure communication using entangled photons. Any eavesdropper disturbs the quantum correlation below the Bell threshold, exposing the spy immediately."
    }
  ];

  // src/physics.ts
  function relativeAngle(thetaA, thetaB) {
    let diff = Math.abs(thetaA - thetaB) % 180;
    if (diff > 90) diff = 180 - diff;
    return Math.round(diff * 10) / 10;
  }
  function quantumMatchProb(deltaDeg) {
    const rad = deltaDeg * Math.PI / 180;
    const c = Math.cos(rad);
    return c * c;
  }
  function classicalCeilingProb(deltaDeg) {
    const clamped = Math.max(0, Math.min(90, deltaDeg));
    return 1 - clamped / 90;
  }
  function sampleEntangledPair(thetaA, thetaB, rng = Math.random) {
    const deltaDeg = relativeAngle(thetaA, thetaB);
    const pMatch = quantumMatchProb(deltaDeg);
    const a = rng() < 0.5 ? 1 : -1;
    const matched = rng() < pMatch;
    const b = matched ? a : a === 1 ? -1 : 1;
    return { a, b, matched, thetaA, thetaB, deltaDeg };
  }
  function isBellViolationMeasured(trials, matches, deltaDeg) {
    if (trials < 20) return false;
    const measured = matches / trials;
    const classical = classicalCeilingProb(deltaDeg);
    if (deltaDeg > 5 && deltaDeg < 42 && measured > classical + 0.025) {
      return true;
    }
    if (deltaDeg > 48 && deltaDeg < 85 && measured < classical - 0.025) {
      return true;
    }
    return false;
  }

  // src/ui.ts
  var LabUI = class {
    cb;
    thetaA = 0;
    thetaB = 22.5;
    stats = this.emptyStats();
    screen = "title";
    tutorialActive = true;
    tutorialStep = 0;
    activeModal = "none";
    unlockedBriefings = /* @__PURE__ */ new Set();
    testedAngles = /* @__PURE__ */ new Set();
    bellMilestone = false;
    causalityMilestone = false;
    causalitySentCount = 0;
    // Cached DOM references
    titleOverlay = document.getElementById("title-overlay");
    uiRoot = document.getElementById("ui-root");
    btnStart = document.getElementById("btn-start-lab");
    pillBell = document.getElementById("pill-bell");
    pillCausality = document.getElementById("pill-causality");
    pillSweep = document.getElementById("pill-sweep");
    btnCausality = document.getElementById("btn-causality");
    btnTutorial = document.getElementById("btn-tutorial");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutStepTag = document.getElementById("tut-step-tag");
    tutTitle = document.getElementById("tut-title");
    tutBody = document.getElementById("tut-body");
    btnTutSkip = document.getElementById("btn-tut-skip");
    btnTutNext = document.getElementById("btn-tut-next");
    sliderA = document.getElementById("slider-a");
    sliderB = document.getElementById("slider-b");
    readoutA = document.getElementById("readout-a");
    readoutB = document.getElementById("readout-b");
    streamA = document.getElementById("stream-a");
    streamB = document.getElementById("stream-b");
    statA = document.getElementById("stat-a");
    statB = document.getElementById("stat-b");
    btnFire1 = document.getElementById("btn-fire-1");
    btnFire100 = document.getElementById("btn-fire-100");
    btnReset = document.getElementById("btn-reset");
    deltaReadout = document.getElementById("delta-readout");
    bellStatus = document.getElementById("bell-status");
    barMeasured = document.getElementById("bar-measured");
    barQuantum = document.getElementById("bar-quantum");
    barClassical = document.getElementById("bar-classical");
    valMeasured = document.getElementById("val-measured");
    valQuantum = document.getElementById("val-quantum");
    valClassical = document.getElementById("val-classical");
    lastPairText = document.getElementById("last-pair-text");
    causalityModal = document.getElementById("causality-modal");
    btnSend0 = document.getElementById("btn-send-0");
    btnSend1 = document.getElementById("btn-send-1");
    aliceStatus = document.getElementById("alice-status");
    bobStream = document.getElementById("bob-stream");
    bobStats = document.getElementById("bob-stats");
    causalityVerdict = document.getElementById("causality-verdict");
    btnCloseCausality = document.getElementById("btn-close-causality");
    briefingModal = document.getElementById("briefing-modal");
    briefingKicker = document.getElementById("briefing-kicker");
    briefingTitle = document.getElementById("briefing-title");
    briefingBody = document.getElementById("briefing-body");
    btnCloseBriefing = document.getElementById("btn-close-briefing");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnCloseGlossary = document.getElementById("btn-close-glossary");
    constructor(callbacks) {
      this.cb = callbacks;
      this.populateGlossary();
      this.bindEvents();
      this.renderAll();
    }
    emptyStats() {
      return {
        trials: 0,
        matches: 0,
        aPass: 0,
        bPass: 0,
        recentA: [],
        recentB: [],
        lastPair: null
      };
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const item of GLOSSARY_ITEMS) {
        const div = document.createElement("div");
        div.className = "glossary-item";
        div.innerHTML = `<strong>${item.term}</strong><p>${item.definition}</p>`;
        this.glossaryList.appendChild(div);
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.startLab());
      this.sliderA.addEventListener("input", () => {
        this.setAngles(parseFloat(this.sliderA.value), this.thetaB, true);
      });
      this.sliderB.addEventListener("input", () => {
        this.setAngles(this.thetaA, parseFloat(this.sliderB.value), true);
      });
      document.querySelectorAll(".preset-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const parent = btn.closest(".preset-row");
          const det = parent?.dataset.detector;
          const angle = parseFloat(btn.dataset.angle ?? "0");
          if (det === "A") {
            this.setAngles(angle, this.thetaB, true);
          } else if (det === "B") {
            this.setAngles(this.thetaA, angle, true);
          }
        });
      });
      this.btnFire1.addEventListener("click", () => this.fireSingle());
      this.btnFire100.addEventListener("click", () => this.fireBatch(100));
      this.btnReset.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.resetStats();
      });
      this.btnCausality.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.openCausalityModal();
      });
      this.btnCloseCausality.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.closeModals();
        if (this.causalityMilestone && !this.unlockedBriefings.has("causality_intact")) {
          this.showBriefing("causality_intact");
        }
      });
      this.btnSend0.addEventListener("click", () => this.runCausalityBurst(0));
      this.btnSend1.addEventListener("click", () => this.runCausalityBurst(1));
      this.btnTutorial.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.tutorialActive = !this.tutorialActive;
        this.renderTutorial();
      });
      this.btnTutSkip.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.tutorialActive = false;
        this.renderTutorial();
      });
      this.btnTutNext.addEventListener("click", () => {
        this.cb.onPlayClick();
        if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
          this.tutorialStep++;
        } else {
          this.tutorialActive = false;
        }
        this.renderTutorial();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.openGlossaryModal();
      });
      this.btnCloseGlossary.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.closeModals();
      });
      this.btnCloseBriefing.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.closeModals();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          this.startLab();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.code === "Escape" && this.activeModal !== "none") {
          this.closeModals();
        } else if (this.activeModal === "none" && e.code === "Space") {
          e.preventDefault();
          this.fireSingle();
        } else if (this.activeModal === "none" && e.code === "Enter") {
          e.preventDefault();
          this.fireBatch(100);
        }
      });
    }
    startLab() {
      if (this.screen === "playing") return;
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.uiRoot.classList.remove("hidden");
      this.cb.onStartLab();
      this.cb.onAnglesChanged(this.thetaA, this.thetaB);
      this.renderAll();
    }
    setAngles(thetaA, thetaB, fromUser = false) {
      const changed = thetaA !== this.thetaA || thetaB !== this.thetaB;
      this.thetaA = Math.max(0, Math.min(90, thetaA));
      this.thetaB = Math.max(0, Math.min(90, thetaB));
      if (changed) {
        if (fromUser) this.cb.onPlayDial();
        this.stats = this.emptyStats();
        this.cb.onBellViolationVisual(false);
      }
      this.cb.onAnglesChanged(this.thetaA, this.thetaB);
      const delta = relativeAngle(this.thetaA, this.thetaB);
      if (this.tutorialActive && this.tutorialStep === 1 && Math.abs(delta - 22.5) < 0.5) {
        this.tutorialStep = 2;
      }
      this.renderAll();
    }
    resetStats() {
      this.stats = this.emptyStats();
      this.cb.onBellViolationVisual(false);
      this.renderAll();
    }
    fireSingle() {
      if (this.screen !== "playing") return;
      const result = sampleEntangledPair(this.thetaA, this.thetaB);
      this.recordResults([result]);
      this.cb.onFireSingle(result);
      if (this.tutorialActive && this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.renderTutorial();
      }
    }
    fireBatch(count = 100) {
      if (this.screen !== "playing") return;
      const results = [];
      for (let i = 0; i < count; i++) {
        results.push(sampleEntangledPair(this.thetaA, this.thetaB));
      }
      this.recordResults(results);
      this.cb.onFireBatch(results);
      if (this.tutorialActive && this.tutorialStep <= 2) {
        const delta = relativeAngle(this.thetaA, this.thetaB);
        if (isBellViolationMeasured(this.stats.trials, this.stats.matches, delta)) {
          this.tutorialStep = 3;
        } else if (this.tutorialStep === 0) {
          this.tutorialStep = 1;
        }
        this.renderTutorial();
      }
    }
    recordResults(results) {
      for (const r of results) {
        this.stats.trials++;
        if (r.matched) this.stats.matches++;
        if (r.a === 1) this.stats.aPass++;
        if (r.b === 1) this.stats.bPass++;
        this.stats.recentA.push(r.a);
        this.stats.recentB.push(r.b);
        if (this.stats.recentA.length > 10) this.stats.recentA.shift();
        if (this.stats.recentB.length > 10) this.stats.recentB.shift();
        this.stats.lastPair = r;
      }
      const delta = relativeAngle(this.thetaA, this.thetaB);
      if (this.stats.trials >= 20) {
        this.testedAngles.add(delta.toFixed(1));
      }
      const violated = isBellViolationMeasured(this.stats.trials, this.stats.matches, delta);
      this.cb.onBellViolationVisual(violated);
      if (violated && !this.bellMilestone) {
        this.bellMilestone = true;
        this.cb.onPlayBell();
        if (!this.unlockedBriefings.has("bell_violation")) {
          this.showBriefing("bell_violation");
        }
      } else if (this.testedAngles.size >= 3 && this.bellMilestone && this.causalityMilestone && !this.unlockedBriefings.has("lab_mastery")) {
        this.cb.onPlayBell();
        this.showBriefing("lab_mastery");
      }
      this.renderAll();
    }
    openCausalityModal() {
      this.closeModals();
      this.activeModal = "causality";
      this.uiRoot.classList.add("hidden");
      this.causalityModal.classList.remove("hidden");
      this.btnCausality.classList.add("active-mode");
      if (this.tutorialActive && this.tutorialStep === 3) {
        this.tutorialActive = false;
        this.renderTutorial();
      }
    }
    runCausalityBurst(bit) {
      this.cb.onPlayClick();
      const aliceAngle = bit === 0 ? 0 : 90;
      const bobAngle = 22.5;
      let bobPasses = 0;
      let streamChars = "";
      const burstResults = [];
      for (let i = 0; i < 100; i++) {
        const r = sampleEntangledPair(aliceAngle, bobAngle);
        burstResults.push(r);
        if (r.b === 1) bobPasses++;
        if (i < 48) {
          streamChars += r.b === 1 ? "+" : "-";
        }
      }
      this.cb.onFireBatch(burstResults);
      this.causalitySentCount++;
      this.causalityMilestone = true;
      this.aliceStatus.innerHTML = `Alice set <strong>\u03B8A = ${aliceAngle}\xB0</strong> to send secret bit <strong>"${bit}"</strong> across 4.2 light-years!`;
      this.bobStream.textContent = streamChars + " \u2026 (100 photons)";
      this.bobStats.textContent = `Bob's PASS (+1) rate: ${bobPasses}%  |  BLOCK (-1): ${100 - bobPasses}%`;
      this.causalityVerdict.classList.remove("hidden");
      if (this.causalitySentCount === 1) {
        this.causalityVerdict.innerHTML = `<strong>Notice anything?</strong> Bob received ${bobPasses}% +1s \u2014 totally random 50/50 noise! Try clicking the <em>other</em> secret bit ("${bit === 0 ? 1 : 0}") to see if Bob can tell the difference.`;
      } else {
        this.causalityVerdict.innerHTML = `<strong>Causality Confirmed!</strong> Whether Alice picks 0\xB0 or 90\xB0, Bob ALWAYS sees ~50% +1 and ~50% -1 random noise. Entanglement creates spooky correlations when notebooks are compared later, but <strong>cannot send faster-than-light messages</strong>!`;
      }
      this.renderMilestones();
    }
    openGlossaryModal() {
      this.closeModals();
      this.activeModal = "glossary";
      this.uiRoot.classList.add("hidden");
      this.glossaryModal.classList.remove("hidden");
    }
    showBriefing(id) {
      this.unlockedBriefings.add(id);
      const data = BRIEFINGS[id];
      this.closeModals();
      this.activeModal = "briefing";
      this.uiRoot.classList.add("hidden");
      this.briefingKicker.textContent = data.kicker;
      this.briefingTitle.textContent = data.title;
      this.briefingBody.innerHTML = `
      ${data.paragraphs.map((p) => `<p>${p}</p>`).join("")}
      <div class="callout-box violet">
        <strong>${data.realWorldTitle}:</strong> ${data.realWorldBody}
      </div>
    `;
      this.briefingModal.classList.remove("hidden");
    }
    closeModals() {
      this.activeModal = "none";
      this.causalityModal.classList.add("hidden");
      this.briefingModal.classList.add("hidden");
      this.glossaryModal.classList.add("hidden");
      this.btnCausality.classList.remove("active-mode");
      if (this.screen === "playing") {
        this.uiRoot.classList.remove("hidden");
      }
    }
    renderAll() {
      this.sliderA.value = String(this.thetaA);
      this.sliderB.value = String(this.thetaB);
      this.readoutA.textContent = `${this.thetaA.toFixed(1)}\xB0`;
      this.readoutB.textContent = `${this.thetaB.toFixed(1)}\xB0`;
      document.querySelectorAll('.preset-row[data-detector="A"] .preset-btn').forEach((btn) => {
        btn.classList.toggle("selected", Math.abs(parseFloat(btn.dataset.angle ?? "-1") - this.thetaA) < 0.1);
      });
      document.querySelectorAll('.preset-row[data-detector="B"] .preset-btn').forEach((btn) => {
        btn.classList.toggle("selected", Math.abs(parseFloat(btn.dataset.angle ?? "-1") - this.thetaB) < 0.1);
      });
      this.renderStream(this.streamA, this.stats.recentA);
      this.renderStream(this.streamB, this.stats.recentB);
      if (this.stats.trials > 0) {
        const aPct = Math.round(this.stats.aPass / this.stats.trials * 100);
        const bPct = Math.round(this.stats.bPass / this.stats.trials * 100);
        this.statA.textContent = `PASS: ${aPct}%`;
        this.statB.textContent = `PASS: ${bPct}%`;
      } else {
        this.statA.textContent = "PASS: --%";
        this.statB.textContent = "PASS: --%";
      }
      const delta = relativeAngle(this.thetaA, this.thetaB);
      const qPct = quantumMatchProb(delta) * 100;
      const cPct = classicalCeilingProb(delta) * 100;
      const hasTrials = this.stats.trials > 0;
      const mPct = hasTrials ? this.stats.matches / this.stats.trials * 100 : 0;
      const violated = isBellViolationMeasured(this.stats.trials, this.stats.matches, delta);
      this.deltaReadout.textContent = `Angle Gap \u0394\u03B8 = ${delta.toFixed(1)}\xB0 \u2022 Trials: ${this.stats.trials}`;
      this.barMeasured.style.width = `${hasTrials ? mPct.toFixed(1) : 0}%`;
      this.valMeasured.textContent = hasTrials ? `${mPct.toFixed(1)}%` : "--%";
      this.barQuantum.style.width = `${qPct.toFixed(1)}%`;
      this.valQuantum.textContent = `${qPct.toFixed(1)}%`;
      this.barClassical.style.width = `${cPct.toFixed(1)}%`;
      this.valClassical.textContent = `${cPct.toFixed(1)}%`;
      if (violated) {
        this.bellStatus.textContent = "\u2605 BELL VIOLATION!";
        this.bellStatus.classList.add("violated");
      } else if (!hasTrials) {
        this.bellStatus.textContent = "Ready to Measure";
        this.bellStatus.classList.remove("violated");
      } else if (this.stats.trials < 20) {
        this.bellStatus.textContent = "Fire 100 for Proof";
        this.bellStatus.classList.remove("violated");
      } else {
        this.bellStatus.textContent = "Classical-Compatible Angle";
        this.bellStatus.classList.remove("violated");
      }
      if (this.stats.lastPair) {
        const lp = this.stats.lastPair;
        this.lastPairText.textContent = `Last: A=${lp.a > 0 ? "+1" : "-1"} B=${lp.b > 0 ? "+1" : "-1"} (${lp.matched ? "MATCH" : "DIFF"})`;
      } else {
        this.lastPairText.textContent = "Last Pair: \u2014";
      }
      this.renderMilestones();
      this.renderTutorial();
    }
    renderStream(container, outcomes) {
      container.innerHTML = "";
      if (outcomes.length === 0) {
        container.innerHTML = '<span style="color:#64748b;font-size:11px;">No hits yet</span>';
        return;
      }
      for (const o of outcomes) {
        const span = document.createElement("span");
        span.className = `hit-dot ${o === 1 ? "pass" : "block"}`;
        span.textContent = o === 1 ? "+" : "-";
        container.appendChild(span);
      }
    }
    renderMilestones() {
      this.pillBell.classList.toggle("done", this.bellMilestone);
      this.pillBell.textContent = this.bellMilestone ? "\u2713 Bell Test" : "Bell Test";
      this.pillCausality.classList.toggle("done", this.causalityMilestone);
      this.pillCausality.textContent = this.causalityMilestone ? "\u2713 Causality" : "Causality";
      const count = Math.min(3, this.testedAngles.size);
      this.pillSweep.classList.toggle("done", count >= 3);
      this.pillSweep.textContent = count >= 3 ? "\u2713 3 Angles" : `${count}/3 Angles`;
    }
    renderTutorial() {
      if (this.screen !== "playing" || !this.tutorialActive) {
        this.tutorialBanner.classList.add("hidden");
        this.btnTutorial.classList.remove("active-mode");
        return;
      }
      this.tutorialBanner.classList.remove("hidden");
      this.btnTutorial.classList.add("active-mode");
      const step = TUTORIAL_STEPS[this.tutorialStep] ?? TUTORIAL_STEPS[0];
      this.tutStepTag.textContent = `Interactive Guide \u2022 Step ${this.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = step.body;
      this.btnTutNext.textContent = this.tutorialStep === TUTORIAL_STEPS.length - 1 ? "Done" : "Next";
    }
    getState() {
      const delta = relativeAngle(this.thetaA, this.thetaB);
      const measuredPct = this.stats.trials > 0 ? Math.round(this.stats.matches / this.stats.trials * 1e3) / 10 : 0;
      const quantumPct = Math.round(quantumMatchProb(delta) * 1e3) / 10;
      const classicalPct = Math.round(classicalCeilingProb(delta) * 1e3) / 10;
      const bellViolated = isBellViolationMeasured(this.stats.trials, this.stats.matches, delta);
      const score = (this.bellMilestone ? 500 : 0) + (this.causalityMilestone ? 500 : 0) + this.testedAngles.size * 150 + Math.min(this.stats.trials, 500);
      return {
        screen: this.screen,
        score,
        lives: 3,
        player: {
          thetaA: this.thetaA,
          thetaB: this.thetaB,
          deltaDeg: delta
        },
        trials: this.stats.trials,
        matches: this.stats.matches,
        measuredPct,
        quantumPct,
        classicalPct,
        bellViolated,
        milestones: {
          bellViolation: this.bellMilestone,
          causalityChecked: this.causalityMilestone,
          anglesTestedCount: this.testedAngles.size
        },
        tutorialStep: this.tutorialStep,
        tutorialActive: this.tutorialActive,
        activeModal: this.activeModal
      };
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new LabAudio();
    const labScene = new LabScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070b14",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [labScene]
    });
    const ui = new LabUI({
      onStartLab: () => {
        audio.unlockAndStartBgm();
        audio.playSfx("click");
      },
      onAnglesChanged: (thetaA, thetaB) => {
        if (labScene.scene.isActive()) {
          labScene.setAngles(thetaA, thetaB);
        }
      },
      onFireSingle: (result) => {
        audio.playSfx("emit");
        if (labScene.scene.isActive()) {
          labScene.fireVisualPair(result, () => {
            audio.playSfx(result.matched ? "pass" : "block");
          });
        }
      },
      onFireBatch: (results) => {
        audio.playSfx("batch");
        if (labScene.scene.isActive()) {
          labScene.fireVisualBatch(results, () => {
            audio.playSfx("pass", { volume: 0.45 });
          });
        }
      },
      onBellViolationVisual: (active) => {
        if (labScene.scene.isActive()) {
          labScene.setBellGlow(active);
        }
      },
      onPlayClick: () => audio.playSfx("click"),
      onPlayDial: () => audio.playSfx("dial"),
      onPlayBell: () => audio.playSfx("bell", { volume: 0.75 }),
      onToggleMute: () => audio.toggleMute()
    });
    labScene.setOnReady(() => {
      const st = ui.getState();
      labScene.setAngles(st.player.thetaA, st.player.thetaB);
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return ui.getState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (labScene.scene.isActive()) {
            labScene.stepSimulation(dt);
          }
        }
      },
      pause() {
        game.scene.pause("LabScene");
      },
      resume() {
        game.scene.resume("LabScene");
      },
      setAngles(thetaA, thetaB) {
        ui.setAngles(thetaA, thetaB, false);
      },
      fireSingle() {
        ui.fireSingle();
      },
      fireBatch(count = 100) {
        ui.fireBatch(count);
      },
      openCausality() {
        ui.openCausalityModal();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVVuR2ptUy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJTY2VuZS50cyIsICIuLi9zcmMvY29udGVudC50cyIsICIuLi9zcmMvcGh5c2ljcy50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHsgTGFiVUkgfSBmcm9tICcuL3VpJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIGNvbnN0IGxhYlNjZW5lID0gbmV3IExhYlNjZW5lKCk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBiMTQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHRcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInXG4gICAgfSxcbiAgICBzY2VuZTogW2xhYlNjZW5lXVxuICB9KTtcblxuICBjb25zdCB1aSA9IG5ldyBMYWJVSSh7XG4gICAgb25TdGFydExhYjogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgfSxcbiAgICBvbkFuZ2xlc0NoYW5nZWQ6ICh0aGV0YUEsIHRoZXRhQikgPT4ge1xuICAgICAgaWYgKGxhYlNjZW5lLnNjZW5lLmlzQWN0aXZlKCkpIHtcbiAgICAgICAgbGFiU2NlbmUuc2V0QW5nbGVzKHRoZXRhQSwgdGhldGFCKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uRmlyZVNpbmdsZTogKHJlc3VsdCkgPT4ge1xuICAgICAgYXVkaW8ucGxheVNmeCgnZW1pdCcpO1xuICAgICAgaWYgKGxhYlNjZW5lLnNjZW5lLmlzQWN0aXZlKCkpIHtcbiAgICAgICAgbGFiU2NlbmUuZmlyZVZpc3VhbFBhaXIocmVzdWx0LCAoKSA9PiB7XG4gICAgICAgICAgYXVkaW8ucGxheVNmeChyZXN1bHQubWF0Y2hlZCA/ICdwYXNzJyA6ICdibG9jaycpO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uRmlyZUJhdGNoOiAocmVzdWx0cykgPT4ge1xuICAgICAgYXVkaW8ucGxheVNmeCgnYmF0Y2gnKTtcbiAgICAgIGlmIChsYWJTY2VuZS5zY2VuZS5pc0FjdGl2ZSgpKSB7XG4gICAgICAgIGxhYlNjZW5lLmZpcmVWaXN1YWxCYXRjaChyZXN1bHRzLCAoKSA9PiB7XG4gICAgICAgICAgYXVkaW8ucGxheVNmeCgncGFzcycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uQmVsbFZpb2xhdGlvblZpc3VhbDogKGFjdGl2ZSkgPT4ge1xuICAgICAgaWYgKGxhYlNjZW5lLnNjZW5lLmlzQWN0aXZlKCkpIHtcbiAgICAgICAgbGFiU2NlbmUuc2V0QmVsbEdsb3coYWN0aXZlKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uUGxheUNsaWNrOiAoKSA9PiBhdWRpby5wbGF5U2Z4KCdjbGljaycpLFxuICAgIG9uUGxheURpYWw6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ2RpYWwnKSxcbiAgICBvblBsYXlCZWxsOiAoKSA9PiBhdWRpby5wbGF5U2Z4KCdiZWxsJywgeyB2b2x1bWU6IDAuNzUgfSksXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBhdWRpby50b2dnbGVNdXRlKClcbiAgfSk7XG5cbiAgbGFiU2NlbmUuc2V0T25SZWFkeSgoKSA9PiB7XG4gICAgY29uc3Qgc3QgPSB1aS5nZXRTdGF0ZSgpO1xuICAgIGxhYlNjZW5lLnNldEFuZ2xlcyhzdC5wbGF5ZXIudGhldGFBLCBzdC5wbGF5ZXIudGhldGFCKTtcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgYW5kIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHVpLmdldFN0YXRlKCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBpZiAobGFiU2NlbmUuc2NlbmUuaXNBY3RpdmUoKSkge1xuICAgICAgICAgIGxhYlNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdMYWJTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0xhYlNjZW5lJyk7XG4gICAgfSxcbiAgICBzZXRBbmdsZXModGhldGFBOiBudW1iZXIsIHRoZXRhQjogbnVtYmVyKSB7XG4gICAgICB1aS5zZXRBbmdsZXModGhldGFBLCB0aGV0YUIsIGZhbHNlKTtcbiAgICB9LFxuICAgIGZpcmVTaW5nbGUoKSB7XG4gICAgICB1aS5maXJlU2luZ2xlKCk7XG4gICAgfSxcbiAgICBmaXJlQmF0Y2goY291bnQgPSAxMDApIHtcbiAgICAgIHVpLmZpcmVCYXRjaChjb3VudCk7XG4gICAgfSxcbiAgICBvcGVuQ2F1c2FsaXR5KCkge1xuICAgICAgdWkub3BlbkNhdXNhbGl0eU1vZGFsKCk7XG4gICAgfVxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID0gJ2VtaXQnIHwgJ3Bhc3MnIHwgJ2Jsb2NrJyB8ICdiYXRjaCcgfCAnYmVsbCcgfCAnY2xpY2snIHwgJ2RpYWwnO1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgdW5sb2NrZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjYyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzcG9va3lfY29ycmVsYXRpb25fbGFiX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzVcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl9hbWJpZW50Lm1wMycsXG4gICAgICBlbWl0OiAnYXNzZXRzL2F1ZGlvL3NmeF9lbWl0LndhdicsXG4gICAgICBwYXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXNzLndhdicsXG4gICAgICBibG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfYmxvY2sud2F2JyxcbiAgICAgIGJhdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9iYXRjaC53YXYnLFxuICAgICAgYmVsbDogJ2Fzc2V0cy9hdWRpby9zZnhfYmVsbC53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBkaWFsOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaWFsLndhdidcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdm9pZCB0aGlzLnByZWxvYWQoKS50aGVuKCgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogOTAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgcmF0ZT86IG51bWJlcjsgdm9sdW1lPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC42NSxcbiAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgIGppdHRlcjoga2V5ID09PSAnZGlhbCcgfHwga2V5ID09PSAnZW1pdCcgPyAwLjA1IDogMC4wMlxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMudW5sb2NrZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNDAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBQYWlyUmVzdWx0IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUGhvdG9uUHVsc2Uge1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICByZXN1bHQ6IFBhaXJSZXN1bHQ7XG4gIGNvbXBsZXRlZDogYm9vbGVhbjtcbiAgaXNCYXRjaDogYm9vbGVhbjtcbiAgb25BcnJpdmU/OiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgSW1wYWN0U3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nVGFnIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGFnZTogbnVtYmVyO1xuICBkdXJhdGlvbjogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBlbWl0dGVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGRldEFTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZGV0QlNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwb2xBU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHBvbEJTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBiZWFtR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG92ZXJsYXlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGFydGljbGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBsYWJlbERpc3RhbmNlITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxBITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxCITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxFbWl0dGVyITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSB0aGV0YUEgPSAwO1xuICBwcml2YXRlIHRoZXRhQiA9IDIyLjU7XG4gIHByaXZhdGUgdGFyZ2V0VGhldGFBID0gMDtcbiAgcHJpdmF0ZSB0YXJnZXRUaGV0YUIgPSAyMi41O1xuICBwcml2YXRlIGJlbGxHbG93ID0gZmFsc2U7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgcHJpdmF0ZSBwdWxzZXM6IFBob3RvblB1bHNlW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IEltcGFjdFNwYXJrW10gPSBbXTtcbiAgcHJpdmF0ZSB0YWdzOiBGbG9hdGluZ1RhZ1tdID0gW107XG5cbiAgLy8gTGF5b3V0IGFuY2hvcnMgdXBkYXRlZCBieSBsYXlvdXRTY2VuZSgpXG4gIHByaXZhdGUgYmVuY2hZID0gMzAwO1xuICBwcml2YXRlIGNlbnRlclggPSA2NDA7XG4gIHByaXZhdGUgZGV0QVggPSAxODA7XG4gIHByaXZhdGUgZGV0QlggPSAxMTAwO1xuICBwcml2YXRlIHBvbEFYID0gMzEwO1xuICBwcml2YXRlIHBvbEJYID0gOTcwO1xuICBwcml2YXRlIHVuaXRTY2FsZSA9IDAuNTtcblxuICBwcml2YXRlIGRldEFGbGFzaCA9IDA7XG4gIHByaXZhdGUgZGV0QUZsYXNoQ29sb3IgPSAweDIyZDNlZTtcbiAgcHJpdmF0ZSBkZXRCRmxhc2ggPSAwO1xuICBwcml2YXRlIGRldEJGbGFzaENvbG9yID0gMHhhODU1Zjc7XG4gIHByaXZhdGUgZW1pdHRlckZsYXNoID0gMDtcblxuICBwcml2YXRlIG9uUmVhZHlDYj86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0T25SZWFkeShjYjogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMub25SZWFkeUNiID0gY2I7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9iZW5jaCcsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2JlbmNoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGhvdG9uX2VtaXR0ZXInLCAnYXNzZXRzL3Nwcml0ZXMvcGhvdG9uX2VtaXR0ZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkZXRlY3Rvcl9wcmlzbScsICdhc3NldHMvc3ByaXRlcy9kZXRlY3Rvcl9wcmlzbS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BvbGFyaXplcl9yaW5nJywgJ2Fzc2V0cy9zcHJpdGVzL3BvbGFyaXplcl9yaW5nLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy50YWdzID0gW107XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLmRldEFGbGFzaCA9IDA7XG4gICAgdGhpcy5kZXRBRmxhc2hDb2xvciA9IDB4MjJkM2VlO1xuICAgIHRoaXMuZGV0QkZsYXNoID0gMDtcbiAgICB0aGlzLmRldEJGbGFzaENvbG9yID0gMHhhODU1Zjc7XG4gICAgdGhpcy5lbWl0dGVyRmxhc2ggPSAwO1xuICAgIHRoaXMuYmVsbEdsb3cgPSBmYWxzZTtcblxuICAgIC8vIEJhY2tncm91bmQgaW1hZ2VcbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2xhYl9iZW5jaCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBCZWFtIHJhaWxzICYgYW1iaWVudCBnbG93IGxheWVyIChiZWhpbmQgaW5zdHJ1bWVudHMpXG4gICAgdGhpcy5iZWFtR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIEluc3RydW1lbnRzXG4gICAgdGhpcy5lbWl0dGVyU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3Bob3Rvbl9lbWl0dGVyJykuc2V0T3JpZ2luKDAuNSwgMC41Nikuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5kZXRBU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2RldGVjdG9yX3ByaXNtJykuc2V0T3JpZ2luKDAuNSwgMC41Nikuc2V0RmxpcFgodHJ1ZSkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5kZXRCU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2RldGVjdG9yX3ByaXNtJykuc2V0T3JpZ2luKDAuNSwgMC41Nikuc2V0RGVwdGgoNSk7XG5cbiAgICB0aGlzLnBvbEFTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAncG9sYXJpemVyX3JpbmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDYpO1xuICAgIHRoaXMucG9sQlNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdwb2xhcml6ZXJfcmluZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBEeW5hbWljIHBvbGFyaXphdGlvbiBheGlzIGxpbmVzLCBwdWxzZXMsIGFuZCBmbGFzaGVzXG4gICAgdGhpcy5vdmVybGF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcbiAgICB0aGlzLnBhcnRpY2xlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg4KTtcblxuICAgIC8vIERpZWdldGljIGluLXdvcmxkIGxhYmVsc1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICBjb2xvcjogJyNiYWU2ZmQnLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg4LCAxNSwgMzAsIDAuNzgpJyxcbiAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogMyB9XG4gICAgfTtcblxuICAgIHRoaXMubGFiZWxEaXN0YW5jZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnXHUyNUM0ICA0LjIgTElHSFQtWUVBUlMgU0VQQVJBVElPTiAgXHUyNUJBJywge1xuICAgICAgICAuLi5sYWJlbFN0eWxlLFxuICAgICAgICBjb2xvcjogJyNlMGYyZmUnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIHRoaXMubGFiZWxFbWl0dGVyID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdFTlRBTkdMRUQgU09VUkNFJywge1xuICAgICAgICAuLi5sYWJlbFN0eWxlLFxuICAgICAgICBjb2xvcjogJyM2N2U4ZjknLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIHRoaXMubGFiZWxBID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdcdTAzQjhBID0gMC4wXHUwMEIwJywge1xuICAgICAgICAuLi5sYWJlbFN0eWxlLFxuICAgICAgICBjb2xvcjogJyMyMmQzZWUnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIHRoaXMubGFiZWxCID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdcdTAzQjhCID0gMjIuNVx1MDBCMCcsIHtcbiAgICAgICAgLi4ubGFiZWxTdHlsZSxcbiAgICAgICAgY29sb3I6ICcjZDhiNGZlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4J1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoOSk7XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5vblJlYWR5Q2IpIHtcbiAgICAgIHRoaXMub25SZWFkeUNiKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVXID0gTWF0aC5tYXgoMzIwLCB3KTtcbiAgICBjb25zdCBzYWZlSCA9IE1hdGgubWF4KDMwMCwgaCk7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgoc2FmZVcgLyAyMDQ4LCBzYWZlSCAvIDEwMjQpO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24oc2FmZVcgKiAwLjUsIHNhZmVIICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIFBvc2l0aW9uIHRoZSBvcHRpY2FsIGJlbmNoIGFib3ZlIHRoZSBib3R0b20gY29uc29sZSBhbmQgYmVsb3cgdGhlIHRvcCBIVURcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gc2FmZUggPiBzYWZlVyAqIDEuMDU7XG4gICAgY29uc3QgaXNDb21wYWN0TGFuZHNjYXBlID0gc2FmZUggPCA0NjA7XG4gICAgdGhpcy5iZW5jaFkgPSBpc1BvcnRyYWl0ID8gc2FmZUggKiAwLjQ0IDogaXNDb21wYWN0TGFuZHNjYXBlID8gc2FmZUggKiAwLjQwIDogc2FmZUggKiAwLjQ3O1xuICAgIHRoaXMuY2VudGVyWCA9IHNhZmVXICogMC41O1xuXG4gICAgY29uc3Qgc3BhbiA9IE1hdGgubWluKHNhZmVXICogMC40MiwgNTAwKTtcbiAgICB0aGlzLmRldEFYID0gdGhpcy5jZW50ZXJYIC0gc3BhbjtcbiAgICB0aGlzLmRldEJYID0gdGhpcy5jZW50ZXJYICsgc3BhbjtcbiAgICB0aGlzLnBvbEFYID0gdGhpcy5jZW50ZXJYIC0gc3BhbiAqIDAuNTY7XG4gICAgdGhpcy5wb2xCWCA9IHRoaXMuY2VudGVyWCArIHNwYW4gKiAwLjU2O1xuXG4gICAgLy8gUmVzcG9uc2l2ZSB1bmlmb3JtIHNjYWxlIHNvIHNwcml0ZXMgbmV2ZXIgY2xpcCBvciBjcm93ZFxuICAgIGNvbnN0IHNjYWxlQnlXID0gc3BhbiAvIDU2MDtcbiAgICBjb25zdCBzY2FsZUJ5SCA9IHNhZmVIIC8gMTE1MDtcbiAgICB0aGlzLnVuaXRTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHNjYWxlQnlXLCBzY2FsZUJ5SCksIDAuMjUsIDAuNjIpO1xuXG4gICAgdGhpcy5lbWl0dGVyU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuY2VudGVyWCwgdGhpcy5iZW5jaFkpLnNldFNjYWxlKHRoaXMudW5pdFNjYWxlICogMS4xMik7XG4gICAgdGhpcy5kZXRBU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuZGV0QVgsIHRoaXMuYmVuY2hZKS5zZXRTY2FsZSh0aGlzLnVuaXRTY2FsZSAqIDAuOTYpO1xuICAgIHRoaXMuZGV0QlNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmRldEJYLCB0aGlzLmJlbmNoWSkuc2V0U2NhbGUodGhpcy51bml0U2NhbGUgKiAwLjk2KTtcblxuICAgIGNvbnN0IHBvbFNjYWxlID0gdGhpcy51bml0U2NhbGUgKiAwLjY4O1xuICAgIHRoaXMucG9sQVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnBvbEFYLCB0aGlzLmJlbmNoWSAtIDggKiB0aGlzLnVuaXRTY2FsZSkuc2V0U2NhbGUocG9sU2NhbGUpO1xuICAgIHRoaXMucG9sQlNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnBvbEJYLCB0aGlzLmJlbmNoWSAtIDggKiB0aGlzLnVuaXRTY2FsZSkuc2V0U2NhbGUocG9sU2NhbGUpO1xuXG4gICAgY29uc3QgZm9udFNpemUgPSBzYWZlVyA8IDUyMCA/ICcxMHB4JyA6ICcxMnB4JztcbiAgICB0aGlzLmxhYmVsRGlzdGFuY2Uuc2V0Rm9udFNpemUoZm9udFNpemUpLnNldFBvc2l0aW9uKHRoaXMuY2VudGVyWCwgdGhpcy5iZW5jaFkgLSAxMTggKiB0aGlzLnVuaXRTY2FsZSAtIDE4KTtcbiAgICB0aGlzLmxhYmVsRW1pdHRlclxuICAgICAgLnNldFZpc2libGUoc2FmZVcgPj0gNDgwKVxuICAgICAgLnNldEZvbnRTaXplKCcxMXB4JylcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclgsIHRoaXMuYmVuY2hZICsgODYgKiB0aGlzLnVuaXRTY2FsZSArIDEyKTtcbiAgICB0aGlzLmxhYmVsQS5zZXRGb250U2l6ZShmb250U2l6ZSkuc2V0UG9zaXRpb24odGhpcy5wb2xBWCwgdGhpcy5iZW5jaFkgKyA3NiAqIHRoaXMudW5pdFNjYWxlICsgMTApO1xuICAgIHRoaXMubGFiZWxCLnNldEZvbnRTaXplKGZvbnRTaXplKS5zZXRQb3NpdGlvbih0aGlzLnBvbEJYLCB0aGlzLmJlbmNoWSArIDc2ICogdGhpcy51bml0U2NhbGUgKyAxMCk7XG4gIH1cblxuICBwdWJsaWMgc2V0QW5nbGVzKHRoZXRhQTogbnVtYmVyLCB0aGV0YUI6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0VGhldGFBID0gdGhldGFBO1xuICAgIHRoaXMudGFyZ2V0VGhldGFCID0gdGhldGFCO1xuICAgIGlmICh0aGlzLmxhYmVsQSkgdGhpcy5sYWJlbEEuc2V0VGV4dChgXHUwM0I4QSA9ICR7dGhldGFBLnRvRml4ZWQoMSl9XHUwMEIwYCk7XG4gICAgaWYgKHRoaXMubGFiZWxCKSB0aGlzLmxhYmVsQi5zZXRUZXh0KGBcdTAzQjhCID0gJHt0aGV0YUIudG9GaXhlZCgxKX1cdTAwQjBgKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRCZWxsR2xvdyhhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJlbGxHbG93ID0gYWN0aXZlO1xuICB9XG5cbiAgcHVibGljIGZpcmVWaXN1YWxQYWlyKHJlc3VsdDogUGFpclJlc3VsdCwgb25BcnJpdmU/OiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5lbWl0dGVyRmxhc2ggPSAxLjA7XG4gICAgdGhpcy5wdWxzZXMucHVzaCh7XG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIHNwZWVkOiAxLjU1LFxuICAgICAgcmVzdWx0LFxuICAgICAgY29tcGxldGVkOiBmYWxzZSxcbiAgICAgIGlzQmF0Y2g6IGZhbHNlLFxuICAgICAgb25BcnJpdmVcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBmaXJlVmlzdWFsQmF0Y2goc2FtcGxlczogUGFpclJlc3VsdFtdLCBvbkJhdGNoRG9uZT86ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLmVtaXR0ZXJGbGFzaCA9IDEuMDtcbiAgICBjb25zdCBjb3VudCA9IE1hdGgubWluKHNhbXBsZXMubGVuZ3RoLCAxMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBzYW1wbGUgPSBzYW1wbGVzW2ldO1xuICAgICAgY29uc3QgZGVsYXlPZmZzZXQgPSAtaSAqIDAuMTQ7XG4gICAgICB0aGlzLnB1bHNlcy5wdXNoKHtcbiAgICAgICAgcHJvZ3Jlc3M6IGRlbGF5T2Zmc2V0LFxuICAgICAgICBzcGVlZDogMi42LFxuICAgICAgICByZXN1bHQ6IHNhbXBsZSxcbiAgICAgICAgY29tcGxldGVkOiBmYWxzZSxcbiAgICAgICAgaXNCYXRjaDogdHJ1ZSxcbiAgICAgICAgb25BcnJpdmU6IGkgPT09IGNvdW50IC0gMSA/IG9uQmF0Y2hEb25lIDogdW5kZWZpbmVkXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiAxMTU7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjI4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjQsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDIuNVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGFnKHg6IG51bWJlciwgeTogbnVtYmVyLCBsYWJlbDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudGFncy5sZW5ndGggPiAxMCkge1xuICAgICAgY29uc3Qgb2xkID0gdGhpcy50YWdzLnNoaWZ0KCk7XG4gICAgICBvbGQ/LnRleHQuZGVzdHJveSgpO1xuICAgIH1cbiAgICBjb25zdCB0ZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIGxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNiwgMTIsIDI2LCAwLjg1KScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9XG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMik7XG4gICAgdGhpcy50YWdzLnB1c2goeyB0ZXh0LCBhZ2U6IDAsIGR1cmF0aW9uOiAxLjE1LCBzdGFydFk6IHkgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIFNtb290aGx5IHJvdGF0ZSBwb2xhcml6ZXIgZGlhbHNcbiAgICB0aGlzLnRoZXRhQSArPSAodGhpcy50YXJnZXRUaGV0YUEgLSB0aGlzLnRoZXRhQSkgKiBNYXRoLm1pbigxLCBkdCAqIDE0KTtcbiAgICB0aGlzLnRoZXRhQiArPSAodGhpcy50YXJnZXRUaGV0YUIgLSB0aGlzLnRoZXRhQikgKiBNYXRoLm1pbigxLCBkdCAqIDE0KTtcblxuICAgIGlmICh0aGlzLnBvbEFTcHJpdGUpIHtcbiAgICAgIHRoaXMucG9sQVNwcml0ZS5zZXRSb3RhdGlvbihQaGFzZXIuTWF0aC5EZWdUb1JhZCh0aGlzLnRoZXRhQSkpO1xuICAgIH1cbiAgICBpZiAodGhpcy5wb2xCU3ByaXRlKSB7XG4gICAgICB0aGlzLnBvbEJTcHJpdGUuc2V0Um90YXRpb24oUGhhc2VyLk1hdGguRGVnVG9SYWQodGhpcy50aGV0YUIpKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXR0ZXJGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMuZW1pdHRlckZsYXNoIC0gZHQgKiAyLjgpO1xuICAgIHRoaXMuZGV0QUZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5kZXRBRmxhc2ggLSBkdCAqIDIuNCk7XG4gICAgdGhpcy5kZXRCRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmRldEJGbGFzaCAtIGR0ICogMi40KTtcblxuICAgIC8vIFVwZGF0ZSBwaG90b24gcHVsc2VzXG4gICAgY29uc3QgYmVhbVkgPSB0aGlzLmJlbmNoWSAtIDggKiB0aGlzLnVuaXRTY2FsZTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wdWxzZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnB1bHNlc1tpXTtcbiAgICAgIHAucHJvZ3Jlc3MgKz0gZHQgKiBwLnNwZWVkO1xuICAgICAgaWYgKHAucHJvZ3Jlc3MgPj0gMSAmJiAhcC5jb21wbGV0ZWQpIHtcbiAgICAgICAgcC5jb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgICBjb25zdCBjb2xBID0gcC5yZXN1bHQuYSA9PT0gMSA/IDB4MjJkM2VlIDogMHhmYjcxODU7XG4gICAgICAgIGNvbnN0IGNvbEIgPSBwLnJlc3VsdC5iID09PSAxID8gMHgyMmQzZWUgOiAweGZiNzE4NTtcbiAgICAgICAgdGhpcy5kZXRBRmxhc2ggPSAxLjA7XG4gICAgICAgIHRoaXMuZGV0QUZsYXNoQ29sb3IgPSBjb2xBO1xuICAgICAgICB0aGlzLmRldEJGbGFzaCA9IDEuMDtcbiAgICAgICAgdGhpcy5kZXRCRmxhc2hDb2xvciA9IGNvbEI7XG5cbiAgICAgICAgdGhpcy5zcGF3blNwYXJrcyh0aGlzLmRldEFYLCBiZWFtWSwgY29sQSwgcC5pc0JhdGNoID8gNSA6IDEyKTtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrcyh0aGlzLmRldEJYLCBiZWFtWSwgY29sQiwgcC5pc0JhdGNoID8gNSA6IDEyKTtcblxuICAgICAgICBpZiAoIXAuaXNCYXRjaCkge1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RhZyhcbiAgICAgICAgICAgIHRoaXMuZGV0QVgsXG4gICAgICAgICAgICBiZWFtWSAtIDU2ICogdGhpcy51bml0U2NhbGUsXG4gICAgICAgICAgICBwLnJlc3VsdC5hID09PSAxID8gJysxIFBBU1MnIDogJy0xIEJMT0NLJyxcbiAgICAgICAgICAgIHAucmVzdWx0LmEgPT09IDEgPyAnIzY3ZThmOScgOiAnI2ZkYTRhZidcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RhZyhcbiAgICAgICAgICAgIHRoaXMuZGV0QlgsXG4gICAgICAgICAgICBiZWFtWSAtIDU2ICogdGhpcy51bml0U2NhbGUsXG4gICAgICAgICAgICBwLnJlc3VsdC5iID09PSAxID8gJysxIFBBU1MnIDogJy0xIEJMT0NLJyxcbiAgICAgICAgICAgIHAucmVzdWx0LmIgPT09IDEgPyAnIzY3ZThmOScgOiAnI2ZkYTRhZidcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RhZyhcbiAgICAgICAgICAgIHRoaXMuY2VudGVyWCxcbiAgICAgICAgICAgIGJlYW1ZIC0gNzYgKiB0aGlzLnVuaXRTY2FsZSxcbiAgICAgICAgICAgIHAucmVzdWx0Lm1hdGNoZWQgPyAnXHUyNjA1IE1BVENIIScgOiAnXHUwMEQ3IE1JU01BVENIJyxcbiAgICAgICAgICAgIHAucmVzdWx0Lm1hdGNoZWQgPyAnIzM0ZDM5OScgOiAnI2ZiYmYyNCdcbiAgICAgICAgICApO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHAub25BcnJpdmUpIHtcbiAgICAgICAgICBwLm9uQXJyaXZlKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5wdWxzZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzcGFya3NcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSArPSBkdDtcbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuICAgICAgcy52eCAqPSAwLjk0O1xuICAgICAgcy52eSAqPSAwLjk0O1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyB0YWdzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMudGFncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdGFnID0gdGhpcy50YWdzW2ldO1xuICAgICAgdGFnLmFnZSArPSBkdDtcbiAgICAgIGNvbnN0IHQgPSB0YWcuYWdlIC8gdGFnLmR1cmF0aW9uO1xuICAgICAgaWYgKHQgPj0gMSkge1xuICAgICAgICB0YWcudGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMudGFncy5zcGxpY2UoaSwgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0YWcudGV4dC5zZXRZKHRhZy5zdGFydFkgLSB0ICogMjgpO1xuICAgICAgICB0YWcudGV4dC5zZXRBbHBoYSgxIC0gdCAqIHQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZHJhd09wdGljYWxCZW5jaChiZWFtWSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdPcHRpY2FsQmVuY2goYmVhbVk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZWFtR2Z4IHx8ICF0aGlzLm92ZXJsYXlHZnggfHwgIXRoaXMucGFydGljbGVHZngpIHJldHVybjtcblxuICAgIHRoaXMuYmVhbUdmeC5jbGVhcigpO1xuICAgIHRoaXMub3ZlcmxheUdmeC5jbGVhcigpO1xuICAgIHRoaXMucGFydGljbGVHZnguY2xlYXIoKTtcblxuICAgIC8vIDEuIEFtYmllbnQgZW1pdHRlciBoYWxvIChzaGlmdHMgYnJpZ2h0ZXIgZW1lcmFsZC1jeWFuIHdoZW4gQmVsbCBWaW9sYXRpb24gaXMgYWN0aXZlISlcbiAgICBjb25zdCBwdWxzZVdhdmUgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjEpO1xuICAgIGNvbnN0IGhhbG9Db2xvciA9IHRoaXMuYmVsbEdsb3cgPyAweDM0ZDM5OSA6IDB4MjJkM2VlO1xuICAgIGNvbnN0IGhhbG9BbHBoYSA9ICh0aGlzLmJlbGxHbG93ID8gMC4xNiA6IDAuMSkgKyBwdWxzZVdhdmUgKiAwLjA2ICsgdGhpcy5lbWl0dGVyRmxhc2ggKiAwLjE4O1xuICAgIGNvbnN0IGhhbG9SID0gKDg4ICsgcHVsc2VXYXZlICogMTQgKyB0aGlzLmVtaXR0ZXJGbGFzaCAqIDIyKSAqIHRoaXMudW5pdFNjYWxlO1xuICAgIHRoaXMuYmVhbUdmeC5maWxsU3R5bGUoaGFsb0NvbG9yLCBoYWxvQWxwaGEpO1xuICAgIHRoaXMuYmVhbUdmeC5maWxsQ2lyY2xlKHRoaXMuY2VudGVyWCwgYmVhbVksIGhhbG9SKTtcbiAgICB0aGlzLmJlYW1HZnguZmlsbFN0eWxlKDB4YTg1NWY3LCAwLjA4ICsgcHVsc2VXYXZlICogMC4wNCk7XG4gICAgdGhpcy5iZWFtR2Z4LmZpbGxDaXJjbGUodGhpcy5jZW50ZXJYLCBiZWFtWSwgaGFsb1IgKiAxLjQ1KTtcblxuICAgIC8vIDIuIE9wdGljYWwgdmFjdXVtIGJlYW0gdHJhY2tzIGxlZnQgJiByaWdodFxuICAgIHRoaXMuYmVhbUdmeC5saW5lU3R5bGUoNCwgMHgyMmQzZWUsIDAuMTQpO1xuICAgIHRoaXMuYmVhbUdmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmJlYW1HZngubW92ZVRvKHRoaXMuZGV0QVgsIGJlYW1ZKTtcbiAgICB0aGlzLmJlYW1HZngubGluZVRvKHRoaXMuZGV0QlgsIGJlYW1ZKTtcbiAgICB0aGlzLmJlYW1HZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgdGhpcy5iZWFtR2Z4LmxpbmVTdHlsZSgxLjUsIDB4NjdlOGY5LCAwLjQyKTtcbiAgICB0aGlzLmJlYW1HZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5iZWFtR2Z4Lm1vdmVUbyh0aGlzLmRldEFYLCBiZWFtWSk7XG4gICAgdGhpcy5iZWFtR2Z4LmxpbmVUbyh0aGlzLmRldEJYLCBiZWFtWSk7XG4gICAgdGhpcy5iZWFtR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFN1YnRsZSBhbmltYXRlZCBxdWFudHVtIGVudGFuZ2xlbWVudCB3YXZlIHJpcHBsZXMgYWxvbmcgdGhlIGJlYW1cbiAgICB0aGlzLmJlYW1HZngubGluZVN0eWxlKDEuMiwgMHhhODU1ZjcsIDAuMyk7XG4gICAgdGhpcy5iZWFtR2Z4LmJlZ2luUGF0aCgpO1xuICAgIGNvbnN0IHN0ZXBzID0gNDg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgZnJhYyA9IGkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5kZXRBWCwgdGhpcy5kZXRCWCwgZnJhYyk7XG4gICAgICBjb25zdCBkaXN0RnJvbUNlbnRlciA9IE1hdGguYWJzKGZyYWMgLSAwLjUpICogMjtcbiAgICAgIGNvbnN0IGFtcCA9IE1hdGguc2luKGRpc3RGcm9tQ2VudGVyICogTWF0aC5QSSkgKiA3ICogdGhpcy51bml0U2NhbGU7XG4gICAgICBjb25zdCB5ID0gYmVhbVkgKyBNYXRoLnNpbihmcmFjICogMjIgLSB0aGlzLmVsYXBzZWQgKiA1KSAqIGFtcDtcbiAgICAgIGlmIChpID09PSAwKSB0aGlzLmJlYW1HZngubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSB0aGlzLmJlYW1HZngubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICB0aGlzLmJlYW1HZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gMy4gUG9sYXJpemVyIG9yaWVudGF0aW9uIGluZGljYXRvciBiYXJzIG9uIGJvdGggcmluZ3NcbiAgICB0aGlzLmRyYXdQb2xhcml6ZXJBeGlzKHRoaXMucG9sQVgsIGJlYW1ZLCB0aGlzLnRoZXRhQSwgMHgyMmQzZWUpO1xuICAgIHRoaXMuZHJhd1BvbGFyaXplckF4aXModGhpcy5wb2xCWCwgYmVhbVksIHRoaXMudGhldGFCLCAweGMwODRmYyk7XG5cbiAgICAvLyA0LiBEZXRlY3RvciBoaXQgZmxhc2ggcmluZ3NcbiAgICBpZiAodGhpcy5kZXRBRmxhc2ggPiAwLjAxKSB7XG4gICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDMsIHRoaXMuZGV0QUZsYXNoQ29sb3IsIHRoaXMuZGV0QUZsYXNoICogMC45KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUodGhpcy5kZXRBWCwgYmVhbVksICg1MiArICgxIC0gdGhpcy5kZXRBRmxhc2gpICogMjgpICogdGhpcy51bml0U2NhbGUpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZSh0aGlzLmRldEFGbGFzaENvbG9yLCB0aGlzLmRldEFGbGFzaCAqIDAuMjUpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxDaXJjbGUodGhpcy5kZXRBWCwgYmVhbVksIDQ0ICogdGhpcy51bml0U2NhbGUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5kZXRCRmxhc2ggPiAwLjAxKSB7XG4gICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDMsIHRoaXMuZGV0QkZsYXNoQ29sb3IsIHRoaXMuZGV0QkZsYXNoICogMC45KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUodGhpcy5kZXRCWCwgYmVhbVksICg1MiArICgxIC0gdGhpcy5kZXRCRmxhc2gpICogMjgpICogdGhpcy51bml0U2NhbGUpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZSh0aGlzLmRldEJGbGFzaENvbG9yLCB0aGlzLmRldEJGbGFzaCAqIDAuMjUpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxDaXJjbGUodGhpcy5kZXRCWCwgYmVhbVksIDQ0ICogdGhpcy51bml0U2NhbGUpO1xuICAgIH1cblxuICAgIC8vIDUuIEZseWluZyBlbnRhbmdsZWQgdHdpbiBwaG90b24gcHVsc2VzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHVsc2VzKSB7XG4gICAgICBpZiAocC5wcm9ncmVzcyA8IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3QgdCA9IFBoYXNlci5NYXRoLkNsYW1wKHAucHJvZ3Jlc3MsIDAsIDEpO1xuICAgICAgY29uc3QgeExlZnQgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5jZW50ZXJYLCB0aGlzLmRldEFYLCB0KTtcbiAgICAgIGNvbnN0IHhSaWdodCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmNlbnRlclgsIHRoaXMuZGV0QlgsIHQpO1xuICAgICAgY29uc3Qgd2F2ZVkgPSBNYXRoLnNpbih0ICogMTgpICogMy41O1xuXG4gICAgICAvLyBHbG93aW5nIHBob3RvbiBjb3JlICsgdHJhaWwgKGxlZnQpXG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKDB4MjJkM2VlLCAwLjMyKTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsQ2lyY2xlKHhMZWZ0LCBiZWFtWSArIHdhdmVZLCAxMyAqIHRoaXMudW5pdFNjYWxlICsgNCk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjk1KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsQ2lyY2xlKHhMZWZ0LCBiZWFtWSArIHdhdmVZLCA1LjUgKiB0aGlzLnVuaXRTY2FsZSArIDIpO1xuXG4gICAgICAvLyBHbG93aW5nIHBob3RvbiBjb3JlICsgdHJhaWwgKHJpZ2h0KVxuICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZSgweGE4NTVmNywgMC4zNCk7XG4gICAgICB0aGlzLm92ZXJsYXlHZnguZmlsbENpcmNsZSh4UmlnaHQsIGJlYW1ZIC0gd2F2ZVksIDEzICogdGhpcy51bml0U2NhbGUgKyA0KTtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsU3R5bGUoMHhmZmZmZmYsIDAuOTUpO1xuICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxDaXJjbGUoeFJpZ2h0LCBiZWFtWSAtIHdhdmVZLCA1LjUgKiB0aGlzLnVuaXRTY2FsZSArIDIpO1xuICAgIH1cblxuICAgIC8vIDYuIEltcGFjdCBzcGFya3NcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHMubGlmZSAvIHMubWF4TGlmZSk7XG4gICAgICB0aGlzLnBhcnRpY2xlR2Z4LmZpbGxTdHlsZShzLmNvbG9yLCBhbHBoYSk7XG4gICAgICB0aGlzLnBhcnRpY2xlR2Z4LmZpbGxDaXJjbGUocy54LCBzLnksIHMuc2l6ZSAqIGFscGhhKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQb2xhcml6ZXJBeGlzKHg6IG51bWJlciwgeTogbnVtYmVyLCBhbmdsZURlZzogbnVtYmVyLCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmFkID0gUGhhc2VyLk1hdGguRGVnVG9SYWQoYW5nbGVEZWcgLSA5MCk7XG4gICAgY29uc3QgbGVuID0gNTQgKiB0aGlzLnVuaXRTY2FsZTtcbiAgICBjb25zdCBkeCA9IE1hdGguY29zKHJhZCkgKiBsZW47XG4gICAgY29uc3QgZHkgPSBNYXRoLnNpbihyYWQpICogbGVuO1xuXG4gICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSg0LCBjb2xvciwgMC4zKTtcbiAgICB0aGlzLm92ZXJsYXlHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4Lm1vdmVUbyh4IC0gZHgsIHkgLSBkeSk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVUbyh4ICsgZHgsIHkgKyBkeSk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuOTIpO1xuICAgIHRoaXMub3ZlcmxheUdmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLm92ZXJsYXlHZngubW92ZVRvKHggLSBkeCAqIDAuODUsIHkgLSBkeSAqIDAuODUpO1xuICAgIHRoaXMub3ZlcmxheUdmeC5saW5lVG8oeCArIGR4ICogMC44NSwgeSArIGR5ICogMC44NSk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEJyaWVmaW5nQ29udGVudCwgQnJpZWZpbmdJZCwgR2xvc3NhcnlJdGVtLCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHRpdGxlOiAnU3RlcCAxOiBNZWV0IHRoZSBFbnRhbmdsZWQgVHdpbnMnLFxuICAgIGJvZHk6ICdUaGUgZ2xvd2luZyBjcnlzdGFsIGluIHRoZSBjZW50ZXIgY3JlYXRlcyBlbnRhbmdsZWQgcGhvdG9ucyBcdTIwMTQgdHdpbiBwYXJ0aWNsZXMgb2YgbGlnaHQgdGhhdCBzdGF5IGxpbmtlZCBldmVuIGxpZ2h0LXllYXJzIGFwYXJ0LiBDbGljayBcIkZpcmUgMSBQYWlyXCIgdG8gd2F0Y2ggYSBwYWlyIHRyYXZlbCB0byBEZXRlY3RvcnMgQSBhbmQgQiEnLFxuICAgIGhpbnQ6ICdDbGljayBGaXJlIDEgUGFpciBiZWxvdy4nXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1N0ZXAgMjogVGlsdCB0aGUgUG9sYXJpemVycyB0byAyMi41XHUwMEIwJyxcbiAgICBib2R5OiAnRWFjaCBkZXRlY3RvciBoYXMgYSBwb2xhcml6ZXIgKGxpa2UgbWljcm9zY29waWMgc2xvdHRlZCBzdW5nbGFzc2VzKS4gU2V0IERldGVjdG9yIEEgdG8gMFx1MDBCMCBhbmQgRGV0ZWN0b3IgQiB0byAyMi41XHUwMEIwIFx1MjAxNCB0aGUgZmFtb3VzIENsYXVzZXJcdTIwMTNBc3BlY3RcdTIwMTNaZWlsaW5nZXIgdGVzdCBhbmdsZSEnLFxuICAgIGhpbnQ6ICdTZXQgXHUwM0I4QSA9IDBcdTAwQjAgYW5kIFx1MDNCOEIgPSAyMi41XHUwMEIwLidcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnU3RlcCAzOiBCZWF0IHRoZSA3NSUgQ2xhc3NpY2FsIExpbWl0IScsXG4gICAgYm9keTogJ0lmIHBob3RvbnMgY2FycmllZCBzZWNyZXQgcHJlLWFncmVlZCBpbnN0cnVjdGlvbnMsIHRoZXkgY291bGQgbWF0Y2ggYXQgbW9zdCA3NSUgb2YgdGhlIHRpbWUgYXQgXHUwMzk0XHUwM0I4ID0gMjIuNVx1MDBCMC4gQ2xpY2sgXCJGaXJlIDEwMCBQYWlyc1wiIGFuZCB3YXRjaCBRdWFudHVtIGNvc1x1MDBCMigyMi41XHUwMEIwKSBzdXJnZSBwYXN0IDc1JSB0byB+ODUlIScsXG4gICAgaGludDogJ0NsaWNrIEZpcmUgMTAwIFBhaXJzIHRvIHZpb2xhdGUgQmVsbFx1MjAxOXMgSW5lcXVhbGl0eS4nXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1N0ZXAgNDogQ2FuIFdlIFRleHQgRmFzdGVyIFRoYW4gTGlnaHQ/JyxcbiAgICBib2R5OiAnQW1hemluZyBcdTIwMTQgeW91IGJlYXQgdGhlIGNsYXNzaWNhbCBsaW1pdCEgTm93IGNsaWNrIFwiQ2F1c2FsaXR5IENoZWNrXCIgaW4gdGhlIHRvcCBiYXIgdG8gc2VlIHdoeSBBbGljZSBzdGlsbCBjYW5ub3Qgc2VuZCBhIGZhc3Rlci10aGFuLWxpZ2h0IG1lc3NhZ2UgdG8gQm9iLicsXG4gICAgaGludDogJ09wZW4gQ2F1c2FsaXR5IENoZWNrIGF0IHRoZSB0b3AuJ1xuICB9XG5dO1xuXG5leHBvcnQgY29uc3QgQlJJRUZJTkdTOiBSZWNvcmQ8QnJpZWZpbmdJZCwgQnJpZWZpbmdDb250ZW50PiA9IHtcbiAgYmVsbF92aW9sYXRpb246IHtcbiAgICBpZDogJ2JlbGxfdmlvbGF0aW9uJyxcbiAgICBraWNrZXI6ICdNaWxlc3RvbmUgVW5sb2NrZWQgXHUyMDIyIEJlbGxcdTIwMTlzIEluZXF1YWxpdHkgVmlvbGF0ZWQnLFxuICAgIHRpdGxlOiAnWW91IEp1c3QgUHJvdmVkIFJlYWxpdHkgSXNuXHUyMDE5dCBSdW5uaW5nIG9uIFNlY3JldCBTY3JpcHRzIScsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ0F0IGEgMjIuNVx1MDBCMCBhbmdsZSBnYXAsIGFueSBcdTIwMUNsb2NhbCBoaWRkZW4tdmFyaWFibGVcdTIwMUQgdGhlb3J5IFx1MjAxNCB3aGVyZSB0d2luIHBob3RvbnMgY2Fycnkgc2VjcmV0IHByZS1hZ3JlZWQgaW5zdHJ1Y3Rpb25zIGZyb20gdGhlIGVtaXR0ZXIgXHUyMDE0IGhpdHMgYSBzdHJpY3QgNzUlIGNlaWxpbmcuJyxcbiAgICAgICdZb3VyIGxhYiBqdXN0IG1lYXN1cmVkIH44NSUgbWF0Y2hlcywgbWF0Y2hpbmcgdGhlIHF1YW50dW0gY29zXHUwMEIyKDIyLjVcdTAwQjApIGN1cnZlISBJbiAyMDIyLCBwaHlzaWNpc3RzIEpvaG4gQ2xhdXNlciwgQWxhaW4gQXNwZWN0LCBhbmQgQW50b24gWmVpbGluZ2VyIHdvbiB0aGUgTm9iZWwgUHJpemUgaW4gUGh5c2ljcyBmb3IgcHJvdmluZyB0aGlzIGluIHJlYWwgbGFicy4nXG4gICAgXSxcbiAgICByZWFsV29ybGRUaXRsZTogJ1JlYWwtV29ybGQgVGVjaCBMaW5rOiBRdWFudHVtIFJhbmRvbW5lc3MnLFxuICAgIHJlYWxXb3JsZEJvZHk6XG4gICAgICAnQmVjYXVzZSB0aGUgb3V0Y29tZXMgYXJlIG5vdCBzZWNyZXRseSBkZWNpZGVkIGluIGFkdmFuY2UsIEJlbGwtdGVzdCBleHBlcmltZW50cyBhcmUgdXNlZCB0b2RheSBhcyBjZXJ0aWZpZWQgcXVhbnR1bSByYW5kb20gbnVtYmVyIGdlbmVyYXRvcnMgKFFSTkdzKSB0byBwcm90ZWN0IGJhbmtpbmcga2V5cyBhbmQgc2NpZW50aWZpYyBzaW11bGF0aW9ucy4nXG4gIH0sXG4gIGNhdXNhbGl0eV9pbnRhY3Q6IHtcbiAgICBpZDogJ2NhdXNhbGl0eV9pbnRhY3QnLFxuICAgIGtpY2tlcjogJ01pbGVzdG9uZSBVbmxvY2tlZCBcdTIwMjIgQ2F1c2FsaXR5IEludGFjdCcsXG4gICAgdGl0bGU6ICdTcG9va3kgQ29ycmVsYXRpb25zIFx1MjAxNCBaZXJvIEZhc3Rlci1UaGFuLUxpZ2h0IFRleHRpbmcnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdFdmVuIHdoZW4gQWxpY2UgY2hhbmdlcyBoZXIgcG9sYXJpemVyIGFuZ2xlIGxpZ2h0LXllYXJzIGF3YXksIEJvYlx1MjAxOXMgb3duIGRldGVjdG9yIHN0cmVhbSBhbHdheXMgbG9va3MgbGlrZSBhIDUwLzUwIGNvaW4gZmxpcC4gVGhlcmUgaXMgbm8gaGlkZGVuIHBhdHRlcm4gQm9iIGNhbiByZWFkIGJ5IGhpbXNlbGYhJyxcbiAgICAgICdUaGUgODUlIHNwb29reSBjb3JyZWxhdGlvbiBvbmx5IHNob3dzIHVwIGxhdGVyIHdoZW4gQWxpY2UgYW5kIEJvYiBtZWV0IHVwIChvciB0ZXh0IGF0IG5vcm1hbCBsaWdodCBzcGVlZCkgdG8gY29tcGFyZSB0aGVpciBub3RlYm9va3Mgc2lkZSBieSBzaWRlLiBFaW5zdGVpblx1MjAxOXMgY29zbWljIHNwZWVkIGxpbWl0IHN0YXlzIDEwMCUgc2FmZSEnXG4gICAgXSxcbiAgICByZWFsV29ybGRUaXRsZTogJ1JlYWwtV29ybGQgVGVjaCBMaW5rOiBRdWFudHVtIENyeXB0b2dyYXBoeSAoUUtEKScsXG4gICAgcmVhbFdvcmxkQm9keTpcbiAgICAgICdRdWFudHVtIEtleSBEaXN0cmlidXRpb24gKGxpa2UgdGhlIEU5MSBwcm90b2NvbCkgdXNlcyBlbnRhbmdsZWQgcGhvdG9ucyBzZW50IHRocm91Z2ggZmliZXIgb3B0aWNzIGFuZCBzYXRlbGxpdGVzLiBJZiBhIGhhY2tlciB0cmllcyB0byBwZWVrIGF0IHRoZSBwaG90b25zLCB0aGV5IGJyZWFrIHRoZSBCZWxsIHZpb2xhdGlvbiAoPjc1JSksIGluc3RhbnRseSBhbGVydGluZyBBbGljZSBhbmQgQm9iIHRoYXQgdGhlIGxpbmUgaXMgdGFwcGVkISdcbiAgfSxcbiAgbGFiX21hc3Rlcnk6IHtcbiAgICBpZDogJ2xhYl9tYXN0ZXJ5JyxcbiAgICBraWNrZXI6ICdMYWIgTWFzdGVyeSBcdTIwMjIgRnVsbCBBbmdsZSBTd2VlcCBDb21wbGV0ZScsXG4gICAgdGl0bGU6ICdRdWFudHVtIEZvdW5kYXRpb25zIEV4cGVyaW1lbnRhbGlzdCcsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ1lvdSBoYXZlIHRlc3RlZCBtdWx0aXBsZSBwb2xhcml6ZXIgYW5nbGUgZ2FwcyBhY3Jvc3MgdGhlIGZ1bGwgY29zXHUwMEIyKFx1MDM5NFx1MDNCOCkgY3VydmUgXHUyMDE0IHNlZWluZyAxMDAlIGFncmVlbWVudCBhdCAwXHUwMEIwLCBCZWxsLWJyZWFraW5nIDg1LjQlIGF0IDIyLjVcdTAwQjAsIDUwJSByYW5kb21uZXNzIGF0IDQ1XHUwMEIwLCBhbmQgb3Bwb3NpdGUgb3V0Y29tZXMgYXQgOTBcdTAwQjAuJyxcbiAgICAgICdLZWVwIGV4cGVyaW1lbnRpbmcgd2l0aCBhbnkgYW5nbGUgY29tYmluYXRpb24gb3IgcmVwbGF5IHRoZSBDYXVzYWxpdHkgQ2hlY2sgdG8gZXhwbG9yZSBob3cgcXVhbnR1bSBtZWNoYW5pY3MgcG93ZXJzIHRvbW9ycm93XHUyMDE5cyB0ZWNobm9sb2d5LidcbiAgICBdLFxuICAgIHJlYWxXb3JsZFRpdGxlOiAnUmVhbC1Xb3JsZCBUZWNoIExpbms6IFRoZSBRdWFudHVtIEludGVybmV0JyxcbiAgICByZWFsV29ybGRCb2R5OlxuICAgICAgJ0VuZ2luZWVycyBhcm91bmQgdGhlIHdvcmxkIGFyZSBidWlsZGluZyBxdWFudHVtIHJlcGVhdGVycyBhbmQgb3JiaXRpbmcgZW50YW5nbGVtZW50IHNhdGVsbGl0ZXMgc28gY2l0aWVzIGNhbiBzaGFyZSBlbnRhbmdsZWQgcGhvdG9ucyBvdmVyIHRob3VzYW5kcyBvZiBraWxvbWV0ZXJzIGZvciB1bHRyYS1zZWN1cmUgbmV0d29ya3MgYW5kIGxpbmtlZCBxdWFudHVtIGNvbXB1dGVycy4nXG4gIH1cbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9JVEVNUzogR2xvc3NhcnlJdGVtW10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnRW50YW5nbGVkIFBob3RvbnMnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVHdvIHBhcnRpY2xlcyBvZiBsaWdodCBjcmVhdGVkIHRvZ2V0aGVyIGluIGEgc2luZ2xlIHF1YW50dW0gc3RhdGUuIEV2ZW4gd2hlbiBzZXBhcmF0ZWQgYnkgbGlnaHQteWVhcnMsIG1lYXN1cmluZyBvbmUgaW1tZWRpYXRlbHkgY29ycmVsYXRlcyB3aXRoIHRoZSBtZWFzdXJlbWVudCBvZiBpdHMgdHdpbi4nXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUG9sYXJpemVyIChBbmdsZSBcdTAzQjgpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0FuIG9wdGljYWwgZmlsdGVyIHdpdGggYSBkaXJlY3Rpb25hbCBheGlzIFx1MjAxNCBsaWtlIG1pY3Jvc2NvcGljIHNsb3R0ZWQgc3VuZ2xhc3Nlcy4gRWFjaCBwaG90b24gZWl0aGVyIHBhc3NlcyBzdHJhaWdodCB0aHJvdWdoICgrMSBQQVNTKSBvciBnZXRzIGRlZmxlY3RlZC9ibG9ja2VkICgtMSBCTE9DSykuJ1xuICB9LFxuICB7XG4gICAgdGVybTogJ0hpZGRlbiBWYXJpYWJsZXMgKENsYXNzaWNhbCA3NSUgQ2VpbGluZyknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVGhlIGV2ZXJ5ZGF5IGNvbW1vbi1zZW5zZSBndWVzcyB0aGF0IHR3aW4gcGhvdG9ucyBjYXJyeSBzZWNyZXQgcHJlLWFncmVlZCBpbnN0cnVjdGlvbnMgZnJvbSBiaXJ0aC4gUGh5c2ljaXN0IEpvaG4gQmVsbCBwcm92ZWQgc2VjcmV0IGluc3RydWN0aW9ucyBjYW4gbmV2ZXIgYmVhdCA3NSUgYXQgdGhlIDIyLjVcdTAwQjAgdGVzdCBhbmdsZS4nXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQmVsbFx1MjAxOXMgSW5lcXVhbGl0eSBWaW9sYXRpb24nLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnV2hlbiByZWFsIHF1YW50dW0gbWVhc3VyZW1lbnRzIGZvbGxvdyBjb3NcdTAwQjIoXHUwMzk0XHUwM0I4KSAoaGl0dGluZyA4NS40JSBhdCAyMi41XHUwMEIwKSwgYmVhdGluZyB0aGUgNzUlIGNsYXNzaWNhbCBsaW1pdCBhbmQgcHJvdmluZyBuYXR1cmUgaXMgZ2VudWluZWx5IHF1YW50dW0uJ1xuICB9LFxuICB7XG4gICAgdGVybTogJ0NhdXNhbGl0eSAoTm8tRlRMIE1lc3NhZ2luZyknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQmVjYXVzZSBlYWNoIGRldGVjdG9yXHUyMDE5cyBpbmRpdmlkdWFsIG91dHB1dCBpcyBhbHdheXMgNTAvNTAgcmFuZG9tLCBuZWl0aGVyIHNpZGUgY2FuIGNvbnRyb2wgd2hhdCB0aGUgb3RoZXIgc2VlcyBcdTIwMTQgc28gaW5mb3JtYXRpb24gbmV2ZXIgdHJhdmVscyBmYXN0ZXIgdGhhbiBsaWdodC4nXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUXVhbnR1bSBDcnlwdG9ncmFwaHkgKFFLRCknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnUmVhbC13b3JsZCBzZWN1cmUgY29tbXVuaWNhdGlvbiB1c2luZyBlbnRhbmdsZWQgcGhvdG9ucy4gQW55IGVhdmVzZHJvcHBlciBkaXN0dXJicyB0aGUgcXVhbnR1bSBjb3JyZWxhdGlvbiBiZWxvdyB0aGUgQmVsbCB0aHJlc2hvbGQsIGV4cG9zaW5nIHRoZSBzcHkgaW1tZWRpYXRlbHkuJ1xuICB9XG5dO1xuIiwgImltcG9ydCB7IFBhaXJSZXN1bHQsIFBob3Rvbk91dGNvbWUgfSBmcm9tICcuL3R5cGVzJztcblxuLyoqXG4gKiBSZXR1cm5zIHRoZSBhY3V0ZSByZWxhdGl2ZSBhbmdsZSBcdTAzOTRcdTAzQjggaW4gWzAsIDkwXSBkZWdyZWVzIGJldHdlZW4gdHdvIHBvbGFyaXplcnMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWxhdGl2ZUFuZ2xlKHRoZXRhQTogbnVtYmVyLCB0aGV0YUI6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCBkaWZmID0gTWF0aC5hYnModGhldGFBIC0gdGhldGFCKSAlIDE4MDtcbiAgaWYgKGRpZmYgPiA5MCkgZGlmZiA9IDE4MCAtIGRpZmY7XG4gIHJldHVybiBNYXRoLnJvdW5kKGRpZmYgKiAxMCkgLyAxMDtcbn1cblxuLyoqXG4gKiBUcnVlIHF1YW50dW0gbWVjaGFuaWNhbCBwcm9iYWJpbGl0eSB0aGF0IHR3byBwb2xhcml6YXRpb24tZW50YW5nbGVkIHBob3RvbnNcbiAqIHByb2R1Y2UgbWF0Y2hpbmcgb3V0Y29tZXMgKCsrIG9yIC0tKSBhdCByZWxhdGl2ZSBwb2xhcml6ZXIgYW5nbGUgXHUwMzk0XHUwM0I4OlxuICogICBQX21hdGNoKFx1MDM5NFx1MDNCOCkgPSBjb3NcdTAwQjIoXHUwMzk0XHUwM0I4KVxuICovXG5leHBvcnQgZnVuY3Rpb24gcXVhbnR1bU1hdGNoUHJvYihkZWx0YURlZzogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgcmFkID0gKGRlbHRhRGVnICogTWF0aC5QSSkgLyAxODA7XG4gIGNvbnN0IGMgPSBNYXRoLmNvcyhyYWQpO1xuICByZXR1cm4gYyAqIGM7XG59XG5cbi8qKlxuICogQ2xhc3NpY2FsIGxvY2FsIGhpZGRlbi12YXJpYWJsZSAoTEhWKSBjZWlsaW5nIGZvciBpc290cm9waWMgcHJlLWFncmVlZCBwb2xhcml6YXRpb25cbiAqIGluc3RydWN0aW9ucyBhY3Jvc3MgcmVsYXRpdmUgcG9sYXJpemVyIGFuZ2xlIFx1MDM5NFx1MDNCOCBpbiBbMCwgOTBdOlxuICogICBQX2NsYXNzaWNhbChcdTAzOTRcdTAzQjgpID0gMSAtIFx1MDM5NFx1MDNCOCAvIDkwXHUwMEIwXG4gKlxuICogS2V5IEJlbGwgdGVzdCB2YWx1ZXM6XG4gKiAgIFx1MDM5NFx1MDNCOCA9IDBcdTAwQjAgICAgLT4gQ2xhc3NpY2FsIDEwMC4wJSwgUXVhbnR1bSAxMDAuMCVcbiAqICAgXHUwMzk0XHUwM0I4ID0gMjIuNVx1MDBCMCAtPiBDbGFzc2ljYWwgIDc1LjAlLCBRdWFudHVtICA4NS40JSAgKCsxMC40JSBCZWxsIFZpb2xhdGlvbiEpXG4gKiAgIFx1MDM5NFx1MDNCOCA9IDQ1XHUwMEIwICAgLT4gQ2xhc3NpY2FsICA1MC4wJSwgUXVhbnR1bSAgNTAuMCVcbiAqICAgXHUwMzk0XHUwM0I4ID0gNjcuNVx1MDBCMCAtPiBDbGFzc2ljYWwgIDI1LjAlLCBRdWFudHVtICAxNC42JSAgKDEwLjQlIHN0cm9uZ2VyIGFudGktY29ycmVsYXRpb24hKVxuICogICBcdTAzOTRcdTAzQjggPSA5MFx1MDBCMCAgIC0+IENsYXNzaWNhbCAgIDAuMCUsIFF1YW50dW0gICAwLjAlXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjbGFzc2ljYWxDZWlsaW5nUHJvYihkZWx0YURlZzogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDkwLCBkZWx0YURlZykpO1xuICByZXR1cm4gMSAtIGNsYW1wZWQgLyA5MDtcbn1cblxuLyoqXG4gKiBTYW1wbGVzIGEgc2luZ2xlIGVudGFuZ2xlZCBwaG90b24gcGFpci5cbiAqIC0gRGV0ZWN0b3IgQSBvdXRjb21lIGlzIHN0cmljdGx5IDUwLzUwIHJhbmRvbSAoKzEgb3IgLTEpLlxuICogLSBEZXRlY3RvciBCIG1hdGNoZXMgQSB3aXRoIHByb2JhYmlsaXR5IGNvc1x1MDBCMihcdTAzOTRcdTAzQjgpLlxuICogLSBNYXJnaW5hbGx5LCBEZXRlY3RvciBCIGlzIGFsc28gc3RyaWN0bHkgNTAvNTAgcmFuZG9tIHJlZ2FyZGxlc3Mgb2YgXHUwM0I4QSFcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNhbXBsZUVudGFuZ2xlZFBhaXIoXG4gIHRoZXRhQTogbnVtYmVyLFxuICB0aGV0YUI6IG51bWJlcixcbiAgcm5nOiAoKSA9PiBudW1iZXIgPSBNYXRoLnJhbmRvbVxuKTogUGFpclJlc3VsdCB7XG4gIGNvbnN0IGRlbHRhRGVnID0gcmVsYXRpdmVBbmdsZSh0aGV0YUEsIHRoZXRhQik7XG4gIGNvbnN0IHBNYXRjaCA9IHF1YW50dW1NYXRjaFByb2IoZGVsdGFEZWcpO1xuICBjb25zdCBhOiBQaG90b25PdXRjb21lID0gcm5nKCkgPCAwLjUgPyAxIDogLTE7XG4gIGNvbnN0IG1hdGNoZWQgPSBybmcoKSA8IHBNYXRjaDtcbiAgY29uc3QgYjogUGhvdG9uT3V0Y29tZSA9IG1hdGNoZWQgPyBhIDogKGEgPT09IDEgPyAtMSA6IDEpO1xuICByZXR1cm4geyBhLCBiLCBtYXRjaGVkLCB0aGV0YUEsIHRoZXRhQiwgZGVsdGFEZWcgfTtcbn1cblxuLyoqXG4gKiBDaGVja3Mgd2hldGhlciB0aGUgY3VycmVudCB0cmlhbCBzdGF0aXN0aWNzIGRlbW9uc3RyYXRlIGEgQmVsbCdzIEluZXF1YWxpdHkgdmlvbGF0aW9uXG4gKiBiZXlvbmQgdGhlIGNsYXNzaWNhbCBsb2NhbCBoaWRkZW4tdmFyaWFibGUgY2VpbGluZy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGlzQmVsbFZpb2xhdGlvbk1lYXN1cmVkKFxuICB0cmlhbHM6IG51bWJlcixcbiAgbWF0Y2hlczogbnVtYmVyLFxuICBkZWx0YURlZzogbnVtYmVyXG4pOiBib29sZWFuIHtcbiAgaWYgKHRyaWFscyA8IDIwKSByZXR1cm4gZmFsc2U7XG4gIGNvbnN0IG1lYXN1cmVkID0gbWF0Y2hlcyAvIHRyaWFscztcbiAgY29uc3QgY2xhc3NpY2FsID0gY2xhc3NpY2FsQ2VpbGluZ1Byb2IoZGVsdGFEZWcpO1xuICAvLyBIaWdoLWNvcnJlbGF0aW9uIEJlbGwgem9uZSAoMCA8IFx1MDM5NFx1MDNCOCA8IDQ1XHUwMEIwLCBlLmcuLCAyMi41XHUwMEIwIHdoZXJlIGNsYXNzaWNhbCBjZWlsaW5nIGlzIDc1JSBhbmQgcXVhbnR1bSBpcyA4NS40JSlcbiAgaWYgKGRlbHRhRGVnID4gNSAmJiBkZWx0YURlZyA8IDQyICYmIG1lYXN1cmVkID4gY2xhc3NpY2FsICsgMC4wMjUpIHtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuICAvLyBIaWdoLWFudGktY29ycmVsYXRpb24gQmVsbCB6b25lICg0NVx1MDBCMCA8IFx1MDM5NFx1MDNCOCA8IDkwXHUwMEIwLCBlLmcuLCA2Ny41XHUwMEIwIHdoZXJlIGNsYXNzaWNhbCBmbG9vciBpcyAyNSUgYW5kIHF1YW50dW0gaXMgMTQuNiUpXG4gIGlmIChkZWx0YURlZyA+IDQ4ICYmIGRlbHRhRGVnIDwgODUgJiYgbWVhc3VyZWQgPCBjbGFzc2ljYWwgLSAwLjAyNSkge1xuICAgIHJldHVybiB0cnVlO1xuICB9XG4gIHJldHVybiBmYWxzZTtcbn1cbiIsICJpbXBvcnQgeyBCUklFRklOR1MsIEdMT1NTQVJZX0lURU1TLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vY29udGVudCc7XG5pbXBvcnQge1xuICBjbGFzc2ljYWxDZWlsaW5nUHJvYixcbiAgaXNCZWxsVmlvbGF0aW9uTWVhc3VyZWQsXG4gIHF1YW50dW1NYXRjaFByb2IsXG4gIHJlbGF0aXZlQW5nbGUsXG4gIHNhbXBsZUVudGFuZ2xlZFBhaXJcbn0gZnJvbSAnLi9waHlzaWNzJztcbmltcG9ydCB7IEJyaWVmaW5nSWQsIExhYlN0YXRlLCBQYWlyUmVzdWx0LCBUcmlhbFN0YXRzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGFiVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0TGFiOiAoKSA9PiB2b2lkO1xuICBvbkFuZ2xlc0NoYW5nZWQ6ICh0aGV0YUE6IG51bWJlciwgdGhldGFCOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uRmlyZVNpbmdsZTogKHJlc3VsdDogUGFpclJlc3VsdCkgPT4gdm9pZDtcbiAgb25GaXJlQmF0Y2g6IChyZXN1bHRzOiBQYWlyUmVzdWx0W10pID0+IHZvaWQ7XG4gIG9uQmVsbFZpb2xhdGlvblZpc3VhbDogKGFjdGl2ZTogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25QbGF5Q2xpY2s6ICgpID0+IHZvaWQ7XG4gIG9uUGxheURpYWw6ICgpID0+IHZvaWQ7XG4gIG9uUGxheUJlbGw6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlVJIHtcbiAgcHJpdmF0ZSBjYjogTGFiVUlDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSB0aGV0YUEgPSAwO1xuICBwcml2YXRlIHRoZXRhQiA9IDIyLjU7XG4gIHByaXZhdGUgc3RhdHM6IFRyaWFsU3RhdHMgPSB0aGlzLmVtcHR5U3RhdHMoKTtcblxuICBwcml2YXRlIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgdHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgYWN0aXZlTW9kYWw6ICdub25lJyB8ICdjYXVzYWxpdHknIHwgJ2JyaWVmaW5nJyB8ICdnbG9zc2FyeScgPSAnbm9uZSc7XG5cbiAgcHJpdmF0ZSB1bmxvY2tlZEJyaWVmaW5ncyA9IG5ldyBTZXQ8QnJpZWZpbmdJZD4oKTtcbiAgcHJpdmF0ZSB0ZXN0ZWRBbmdsZXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBiZWxsTWlsZXN0b25lID0gZmFsc2U7XG4gIHByaXZhdGUgY2F1c2FsaXR5TWlsZXN0b25lID0gZmFsc2U7XG4gIHByaXZhdGUgY2F1c2FsaXR5U2VudENvdW50ID0gMDtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtbGFiJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBwaWxsQmVsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsLWJlbGwnKSE7XG4gIHByaXZhdGUgcGlsbENhdXNhbGl0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsLWNhdXNhbGl0eScpITtcbiAgcHJpdmF0ZSBwaWxsU3dlZXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC1zd2VlcCcpITtcblxuICBwcml2YXRlIGJ0bkNhdXNhbGl0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2F1c2FsaXR5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0b3JpYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIHR1dFN0ZXBUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGFnJykhO1xuICBwcml2YXRlIHR1dFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10aXRsZScpITtcbiAgcHJpdmF0ZSB0dXRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1ib2R5JykhO1xuICBwcml2YXRlIGJ0blR1dFNraXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0TmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHNsaWRlckEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWEnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlckIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvdXRBID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYWRvdXQtYScpITtcbiAgcHJpdmF0ZSByZWFkb3V0QiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWFkb3V0LWInKSE7XG4gIHByaXZhdGUgc3RyZWFtQSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdHJlYW0tYScpITtcbiAgcHJpdmF0ZSBzdHJlYW1CID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0cmVhbS1iJykhO1xuICBwcml2YXRlIHN0YXRBID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtYScpITtcbiAgcHJpdmF0ZSBzdGF0QiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWInKSE7XG5cbiAgcHJpdmF0ZSBidG5GaXJlMSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmlyZS0xJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuRmlyZTEwMCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmlyZS0xMDAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGRlbHRhUmVhZG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZWx0YS1yZWFkb3V0JykhO1xuICBwcml2YXRlIGJlbGxTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmVsbC1zdGF0dXMnKSE7XG4gIHByaXZhdGUgYmFyTWVhc3VyZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLW1lYXN1cmVkJykhO1xuICBwcml2YXRlIGJhclF1YW50dW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLXF1YW50dW0nKSE7XG4gIHByaXZhdGUgYmFyQ2xhc3NpY2FsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1jbGFzc2ljYWwnKSE7XG4gIHByaXZhdGUgdmFsTWVhc3VyZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW1lYXN1cmVkJykhO1xuICBwcml2YXRlIHZhbFF1YW50dW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXF1YW50dW0nKSE7XG4gIHByaXZhdGUgdmFsQ2xhc3NpY2FsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1jbGFzc2ljYWwnKSE7XG4gIHByaXZhdGUgbGFzdFBhaXJUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhc3QtcGFpci10ZXh0JykhO1xuXG4gIHByaXZhdGUgY2F1c2FsaXR5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2F1c2FsaXR5LW1vZGFsJykhO1xuICBwcml2YXRlIGJ0blNlbmQwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zZW5kLTAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TZW5kMSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2VuZC0xJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYWxpY2VTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWxpY2Utc3RhdHVzJykhO1xuICBwcml2YXRlIGJvYlN0cmVhbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib2Itc3RyZWFtJykhO1xuICBwcml2YXRlIGJvYlN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvYi1zdGF0cycpITtcbiAgcHJpdmF0ZSBjYXVzYWxpdHlWZXJkaWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhdXNhbGl0eS12ZXJkaWN0JykhO1xuICBwcml2YXRlIGJ0bkNsb3NlQ2F1c2FsaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1jYXVzYWxpdHknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJyaWVmaW5nTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWZpbmctbW9kYWwnKSE7XG4gIHByaXZhdGUgYnJpZWZpbmdLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWZpbmcta2lja2VyJykhO1xuICBwcml2YXRlIGJyaWVmaW5nVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWZpbmctdGl0bGUnKSE7XG4gIHByaXZhdGUgYnJpZWZpbmdCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyaWVmaW5nLWJvZHknKSE7XG4gIHByaXZhdGUgYnRuQ2xvc2VCcmllZmluZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtYnJpZWZpbmcnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbW9kYWwnKSE7XG4gIHByaXZhdGUgZ2xvc3NhcnlMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKSE7XG4gIHByaXZhdGUgYnRuQ2xvc2VHbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IExhYlVJQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYiA9IGNhbGxiYWNrcztcbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbXB0eVN0YXRzKCk6IFRyaWFsU3RhdHMge1xuICAgIHJldHVybiB7XG4gICAgICB0cmlhbHM6IDAsXG4gICAgICBtYXRjaGVzOiAwLFxuICAgICAgYVBhc3M6IDAsXG4gICAgICBiUGFzczogMCxcbiAgICAgIHJlY2VudEE6IFtdLFxuICAgICAgcmVjZW50QjogW10sXG4gICAgICBsYXN0UGFpcjogbnVsbFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIEdMT1NTQVJZX0lURU1TKSB7XG4gICAgICBjb25zdCBkaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRpdi5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBkaXYuaW5uZXJIVE1MID0gYDxzdHJvbmc+JHtpdGVtLnRlcm19PC9zdHJvbmc+PHA+JHtpdGVtLmRlZmluaXRpb259PC9wPmA7XG4gICAgICB0aGlzLmdsb3NzYXJ5TGlzdC5hcHBlbmRDaGlsZChkaXYpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdGFydExhYigpKTtcblxuICAgIHRoaXMuc2xpZGVyQS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2V0QW5nbGVzKHBhcnNlRmxvYXQodGhpcy5zbGlkZXJBLnZhbHVlKSwgdGhpcy50aGV0YUIsIHRydWUpO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyQi5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2V0QW5nbGVzKHRoaXMudGhldGFBLCBwYXJzZUZsb2F0KHRoaXMuc2xpZGVyQi52YWx1ZSksIHRydWUpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5wcmVzZXQtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHBhcmVudCA9IGJ0bi5jbG9zZXN0KCcucHJlc2V0LXJvdycpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgICAgY29uc3QgZGV0ID0gcGFyZW50Py5kYXRhc2V0LmRldGVjdG9yO1xuICAgICAgICBjb25zdCBhbmdsZSA9IHBhcnNlRmxvYXQoYnRuLmRhdGFzZXQuYW5nbGUgPz8gJzAnKTtcbiAgICAgICAgaWYgKGRldCA9PT0gJ0EnKSB7XG4gICAgICAgICAgdGhpcy5zZXRBbmdsZXMoYW5nbGUsIHRoaXMudGhldGFCLCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIGlmIChkZXQgPT09ICdCJykge1xuICAgICAgICAgIHRoaXMuc2V0QW5nbGVzKHRoaXMudGhldGFBLCBhbmdsZSwgdHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5GaXJlMS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZmlyZVNpbmdsZSgpKTtcbiAgICB0aGlzLmJ0bkZpcmUxMDAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmZpcmVCYXRjaCgxMDApKTtcbiAgICB0aGlzLmJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy5yZXNldFN0YXRzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNhdXNhbGl0eS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlbkNhdXNhbGl0eU1vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5DbG9zZUNhdXNhbGl0eS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgIGlmICh0aGlzLmNhdXNhbGl0eU1pbGVzdG9uZSAmJiAhdGhpcy51bmxvY2tlZEJyaWVmaW5ncy5oYXMoJ2NhdXNhbGl0eV9pbnRhY3QnKSkge1xuICAgICAgICB0aGlzLnNob3dCcmllZmluZygnY2F1c2FsaXR5X2ludGFjdCcpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TZW5kMC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMucnVuQ2F1c2FsaXR5QnVyc3QoMCkpO1xuICAgIHRoaXMuYnRuU2VuZDEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnJ1bkNhdXNhbGl0eUJ1cnN0KDEpKTtcblxuICAgIHRoaXMuYnRuVHV0b3JpYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uUGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gIXRoaXMudHV0b3JpYWxBY3RpdmU7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5UdXRTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuVHV0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXArKztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uUGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5DbG9zZUdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFscygpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuQ2xvc2VCcmllZmluZy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYi5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPRkYnIDogJ1NvdW5kOiBPTic7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKFNwYWNlID0gRmlyZSAxLCBFbnRlciA9IEZpcmUgMTAwLCBFc2NhcGUgPSBjbG9zZSBtb2RhbClcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydExhYigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScgJiYgdGhpcy5hY3RpdmVNb2RhbCAhPT0gJ25vbmUnKSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ25vbmUnICYmIGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuZmlyZVNpbmdsZSgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAnbm9uZScgJiYgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5maXJlQmF0Y2goMTAwKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydExhYigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2Iub25TdGFydExhYigpO1xuICAgIHRoaXMuY2Iub25BbmdsZXNDaGFuZ2VkKHRoaXMudGhldGFBLCB0aGlzLnRoZXRhQik7XG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBbmdsZXModGhldGFBOiBudW1iZXIsIHRoZXRhQjogbnVtYmVyLCBmcm9tVXNlciA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgY2hhbmdlZCA9IHRoZXRhQSAhPT0gdGhpcy50aGV0YUEgfHwgdGhldGFCICE9PSB0aGlzLnRoZXRhQjtcbiAgICB0aGlzLnRoZXRhQSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDkwLCB0aGV0YUEpKTtcbiAgICB0aGlzLnRoZXRhQiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDkwLCB0aGV0YUIpKTtcblxuICAgIGlmIChjaGFuZ2VkKSB7XG4gICAgICBpZiAoZnJvbVVzZXIpIHRoaXMuY2Iub25QbGF5RGlhbCgpO1xuICAgICAgdGhpcy5zdGF0cyA9IHRoaXMuZW1wdHlTdGF0cygpO1xuICAgICAgdGhpcy5jYi5vbkJlbGxWaW9sYXRpb25WaXN1YWwoZmFsc2UpO1xuICAgIH1cblxuICAgIHRoaXMuY2Iub25BbmdsZXNDaGFuZ2VkKHRoaXMudGhldGFBLCB0aGlzLnRoZXRhQik7XG5cbiAgICAvLyBBdXRvLWFkdmFuY2UgdHV0b3JpYWwgc3RlcCAyIHdoZW4gcGxheWVyIHNldHMgXHUwMzk0XHUwM0I4ID0gMjIuNVx1MDBCMFxuICAgIGNvbnN0IGRlbHRhID0gcmVsYXRpdmVBbmdsZSh0aGlzLnRoZXRhQSwgdGhpcy50aGV0YUIpO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIE1hdGguYWJzKGRlbHRhIC0gMjIuNSkgPCAwLjUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0U3RhdHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0cyA9IHRoaXMuZW1wdHlTdGF0cygpO1xuICAgIHRoaXMuY2Iub25CZWxsVmlvbGF0aW9uVmlzdWFsKGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHVibGljIGZpcmVTaW5nbGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCByZXN1bHQgPSBzYW1wbGVFbnRhbmdsZWRQYWlyKHRoaXMudGhldGFBLCB0aGlzLnRoZXRhQik7XG4gICAgdGhpcy5yZWNvcmRSZXN1bHRzKFtyZXN1bHRdKTtcbiAgICB0aGlzLmNiLm9uRmlyZVNpbmdsZShyZXN1bHQpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZmlyZUJhdGNoKGNvdW50ID0gMTAwKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCByZXN1bHRzOiBQYWlyUmVzdWx0W10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIHJlc3VsdHMucHVzaChzYW1wbGVFbnRhbmdsZWRQYWlyKHRoaXMudGhldGFBLCB0aGlzLnRoZXRhQikpO1xuICAgIH1cbiAgICB0aGlzLnJlY29yZFJlc3VsdHMocmVzdWx0cyk7XG4gICAgdGhpcy5jYi5vbkZpcmVCYXRjaChyZXN1bHRzKTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwIDw9IDIpIHtcbiAgICAgIGNvbnN0IGRlbHRhID0gcmVsYXRpdmVBbmdsZSh0aGlzLnRoZXRhQSwgdGhpcy50aGV0YUIpO1xuICAgICAgaWYgKGlzQmVsbFZpb2xhdGlvbk1lYXN1cmVkKHRoaXMuc3RhdHMudHJpYWxzLCB0aGlzLnN0YXRzLm1hdGNoZXMsIGRlbHRhKSkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlY29yZFJlc3VsdHMocmVzdWx0czogUGFpclJlc3VsdFtdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCByIG9mIHJlc3VsdHMpIHtcbiAgICAgIHRoaXMuc3RhdHMudHJpYWxzKys7XG4gICAgICBpZiAoci5tYXRjaGVkKSB0aGlzLnN0YXRzLm1hdGNoZXMrKztcbiAgICAgIGlmIChyLmEgPT09IDEpIHRoaXMuc3RhdHMuYVBhc3MrKztcbiAgICAgIGlmIChyLmIgPT09IDEpIHRoaXMuc3RhdHMuYlBhc3MrKztcbiAgICAgIHRoaXMuc3RhdHMucmVjZW50QS5wdXNoKHIuYSk7XG4gICAgICB0aGlzLnN0YXRzLnJlY2VudEIucHVzaChyLmIpO1xuICAgICAgaWYgKHRoaXMuc3RhdHMucmVjZW50QS5sZW5ndGggPiAxMCkgdGhpcy5zdGF0cy5yZWNlbnRBLnNoaWZ0KCk7XG4gICAgICBpZiAodGhpcy5zdGF0cy5yZWNlbnRCLmxlbmd0aCA+IDEwKSB0aGlzLnN0YXRzLnJlY2VudEIuc2hpZnQoKTtcbiAgICAgIHRoaXMuc3RhdHMubGFzdFBhaXIgPSByO1xuICAgIH1cblxuICAgIGNvbnN0IGRlbHRhID0gcmVsYXRpdmVBbmdsZSh0aGlzLnRoZXRhQSwgdGhpcy50aGV0YUIpO1xuICAgIGlmICh0aGlzLnN0YXRzLnRyaWFscyA+PSAyMCkge1xuICAgICAgdGhpcy50ZXN0ZWRBbmdsZXMuYWRkKGRlbHRhLnRvRml4ZWQoMSkpO1xuICAgIH1cblxuICAgIGNvbnN0IHZpb2xhdGVkID0gaXNCZWxsVmlvbGF0aW9uTWVhc3VyZWQodGhpcy5zdGF0cy50cmlhbHMsIHRoaXMuc3RhdHMubWF0Y2hlcywgZGVsdGEpO1xuICAgIHRoaXMuY2Iub25CZWxsVmlvbGF0aW9uVmlzdWFsKHZpb2xhdGVkKTtcblxuICAgIGlmICh2aW9sYXRlZCAmJiAhdGhpcy5iZWxsTWlsZXN0b25lKSB7XG4gICAgICB0aGlzLmJlbGxNaWxlc3RvbmUgPSB0cnVlO1xuICAgICAgdGhpcy5jYi5vblBsYXlCZWxsKCk7XG4gICAgICBpZiAoIXRoaXMudW5sb2NrZWRCcmllZmluZ3MuaGFzKCdiZWxsX3Zpb2xhdGlvbicpKSB7XG4gICAgICAgIHRoaXMuc2hvd0JyaWVmaW5nKCdiZWxsX3Zpb2xhdGlvbicpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoXG4gICAgICB0aGlzLnRlc3RlZEFuZ2xlcy5zaXplID49IDMgJiZcbiAgICAgIHRoaXMuYmVsbE1pbGVzdG9uZSAmJlxuICAgICAgdGhpcy5jYXVzYWxpdHlNaWxlc3RvbmUgJiZcbiAgICAgICF0aGlzLnVubG9ja2VkQnJpZWZpbmdzLmhhcygnbGFiX21hc3RlcnknKVxuICAgICkge1xuICAgICAgdGhpcy5jYi5vblBsYXlCZWxsKCk7XG4gICAgICB0aGlzLnNob3dCcmllZmluZygnbGFiX21hc3RlcnknKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHVibGljIG9wZW5DYXVzYWxpdHlNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlTW9kYWxzKCk7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdjYXVzYWxpdHknO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2F1c2FsaXR5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5idG5DYXVzYWxpdHkuY2xhc3NMaXN0LmFkZCgnYWN0aXZlLW1vZGUnKTtcbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMykge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcnVuQ2F1c2FsaXR5QnVyc3QoYml0OiAwIHwgMSk6IHZvaWQge1xuICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICBjb25zdCBhbGljZUFuZ2xlID0gYml0ID09PSAwID8gMCA6IDkwO1xuICAgIGNvbnN0IGJvYkFuZ2xlID0gMjIuNTtcbiAgICBsZXQgYm9iUGFzc2VzID0gMDtcbiAgICBsZXQgc3RyZWFtQ2hhcnMgPSAnJztcbiAgICBjb25zdCBidXJzdFJlc3VsdHM6IFBhaXJSZXN1bHRbXSA9IFtdO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMDA7IGkrKykge1xuICAgICAgY29uc3QgciA9IHNhbXBsZUVudGFuZ2xlZFBhaXIoYWxpY2VBbmdsZSwgYm9iQW5nbGUpO1xuICAgICAgYnVyc3RSZXN1bHRzLnB1c2gocik7XG4gICAgICBpZiAoci5iID09PSAxKSBib2JQYXNzZXMrKztcbiAgICAgIGlmIChpIDwgNDgpIHtcbiAgICAgICAgc3RyZWFtQ2hhcnMgKz0gci5iID09PSAxID8gJysnIDogJy0nO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuY2Iub25GaXJlQmF0Y2goYnVyc3RSZXN1bHRzKTtcbiAgICB0aGlzLmNhdXNhbGl0eVNlbnRDb3VudCsrO1xuICAgIHRoaXMuY2F1c2FsaXR5TWlsZXN0b25lID0gdHJ1ZTtcblxuICAgIHRoaXMuYWxpY2VTdGF0dXMuaW5uZXJIVE1MID0gYEFsaWNlIHNldCA8c3Ryb25nPlx1MDNCOEEgPSAke2FsaWNlQW5nbGV9XHUwMEIwPC9zdHJvbmc+IHRvIHNlbmQgc2VjcmV0IGJpdCA8c3Ryb25nPlwiJHtiaXR9XCI8L3N0cm9uZz4gYWNyb3NzIDQuMiBsaWdodC15ZWFycyFgO1xuICAgIHRoaXMuYm9iU3RyZWFtLnRleHRDb250ZW50ID0gc3RyZWFtQ2hhcnMgKyAnIFx1MjAyNiAoMTAwIHBob3RvbnMpJztcbiAgICB0aGlzLmJvYlN0YXRzLnRleHRDb250ZW50ID0gYEJvYidzIFBBU1MgKCsxKSByYXRlOiAke2JvYlBhc3Nlc30lICB8ICBCTE9DSyAoLTEpOiAkezEwMCAtIGJvYlBhc3Nlc30lYDtcblxuICAgIHRoaXMuY2F1c2FsaXR5VmVyZGljdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy5jYXVzYWxpdHlTZW50Q291bnQgPT09IDEpIHtcbiAgICAgIHRoaXMuY2F1c2FsaXR5VmVyZGljdC5pbm5lckhUTUwgPVxuICAgICAgICBgPHN0cm9uZz5Ob3RpY2UgYW55dGhpbmc/PC9zdHJvbmc+IEJvYiByZWNlaXZlZCAke2JvYlBhc3Nlc30lICsxcyBcdTIwMTQgdG90YWxseSByYW5kb20gNTAvNTAgbm9pc2UhIFRyeSBjbGlja2luZyB0aGUgPGVtPm90aGVyPC9lbT4gc2VjcmV0IGJpdCAoXCIke2JpdCA9PT0gMCA/IDEgOiAwfVwiKSB0byBzZWUgaWYgQm9iIGNhbiB0ZWxsIHRoZSBkaWZmZXJlbmNlLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2F1c2FsaXR5VmVyZGljdC5pbm5lckhUTUwgPVxuICAgICAgICBgPHN0cm9uZz5DYXVzYWxpdHkgQ29uZmlybWVkITwvc3Ryb25nPiBXaGV0aGVyIEFsaWNlIHBpY2tzIDBcdTAwQjAgb3IgOTBcdTAwQjAsIEJvYiBBTFdBWVMgc2VlcyB+NTAlICsxIGFuZCB+NTAlIC0xIHJhbmRvbSBub2lzZS4gRW50YW5nbGVtZW50IGNyZWF0ZXMgc3Bvb2t5IGNvcnJlbGF0aW9ucyB3aGVuIG5vdGVib29rcyBhcmUgY29tcGFyZWQgbGF0ZXIsIGJ1dCA8c3Ryb25nPmNhbm5vdCBzZW5kIGZhc3Rlci10aGFuLWxpZ2h0IG1lc3NhZ2VzPC9zdHJvbmc+IWA7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJNaWxlc3RvbmVzKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2dsb3NzYXJ5JztcbiAgICB0aGlzLnVpUm9vdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHNob3dCcmllZmluZyhpZDogQnJpZWZpbmdJZCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrZWRCcmllZmluZ3MuYWRkKGlkKTtcbiAgICBjb25zdCBkYXRhID0gQlJJRUZJTkdTW2lkXTtcbiAgICB0aGlzLmNsb3NlTW9kYWxzKCk7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdicmllZmluZyc7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5icmllZmluZ0tpY2tlci50ZXh0Q29udGVudCA9IGRhdGEua2lja2VyO1xuICAgIHRoaXMuYnJpZWZpbmdUaXRsZS50ZXh0Q29udGVudCA9IGRhdGEudGl0bGU7XG4gICAgdGhpcy5icmllZmluZ0JvZHkuaW5uZXJIVE1MID0gYFxuICAgICAgJHtkYXRhLnBhcmFncmFwaHMubWFwKChwKSA9PiBgPHA+JHtwfTwvcD5gKS5qb2luKCcnKX1cbiAgICAgIDxkaXYgY2xhc3M9XCJjYWxsb3V0LWJveCB2aW9sZXRcIj5cbiAgICAgICAgPHN0cm9uZz4ke2RhdGEucmVhbFdvcmxkVGl0bGV9Ojwvc3Ryb25nPiAke2RhdGEucmVhbFdvcmxkQm9keX1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5icmllZmluZ01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlTW9kYWxzKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnbm9uZSc7XG4gICAgdGhpcy5jYXVzYWxpdHlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJyaWVmaW5nTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYnRuQ2F1c2FsaXR5LmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZS1tb2RlJyk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQWxsKCk6IHZvaWQge1xuICAgIHRoaXMuc2xpZGVyQS52YWx1ZSA9IFN0cmluZyh0aGlzLnRoZXRhQSk7XG4gICAgdGhpcy5zbGlkZXJCLnZhbHVlID0gU3RyaW5nKHRoaXMudGhldGFCKTtcbiAgICB0aGlzLnJlYWRvdXRBLnRleHRDb250ZW50ID0gYCR7dGhpcy50aGV0YUEudG9GaXhlZCgxKX1cdTAwQjBgO1xuICAgIHRoaXMucmVhZG91dEIudGV4dENvbnRlbnQgPSBgJHt0aGlzLnRoZXRhQi50b0ZpeGVkKDEpfVx1MDBCMGA7XG5cbiAgICAvLyBTeW5jIHByZXNldCBoaWdobGlnaHRzXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5wcmVzZXQtcm93W2RhdGEtZGV0ZWN0b3I9XCJBXCJdIC5wcmVzZXQtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBNYXRoLmFicyhwYXJzZUZsb2F0KGJ0bi5kYXRhc2V0LmFuZ2xlID8/ICctMScpIC0gdGhpcy50aGV0YUEpIDwgMC4xKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnByZXNldC1yb3dbZGF0YS1kZXRlY3Rvcj1cIkJcIl0gLnByZXNldC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIE1hdGguYWJzKHBhcnNlRmxvYXQoYnRuLmRhdGFzZXQuYW5nbGUgPz8gJy0xJykgLSB0aGlzLnRoZXRhQikgPCAwLjEpO1xuICAgIH0pO1xuXG4gICAgLy8gU3RyZWFtc1xuICAgIHRoaXMucmVuZGVyU3RyZWFtKHRoaXMuc3RyZWFtQSwgdGhpcy5zdGF0cy5yZWNlbnRBKTtcbiAgICB0aGlzLnJlbmRlclN0cmVhbSh0aGlzLnN0cmVhbUIsIHRoaXMuc3RhdHMucmVjZW50Qik7XG4gICAgaWYgKHRoaXMuc3RhdHMudHJpYWxzID4gMCkge1xuICAgICAgY29uc3QgYVBjdCA9IE1hdGgucm91bmQoKHRoaXMuc3RhdHMuYVBhc3MgLyB0aGlzLnN0YXRzLnRyaWFscykgKiAxMDApO1xuICAgICAgY29uc3QgYlBjdCA9IE1hdGgucm91bmQoKHRoaXMuc3RhdHMuYlBhc3MgLyB0aGlzLnN0YXRzLnRyaWFscykgKiAxMDApO1xuICAgICAgdGhpcy5zdGF0QS50ZXh0Q29udGVudCA9IGBQQVNTOiAke2FQY3R9JWA7XG4gICAgICB0aGlzLnN0YXRCLnRleHRDb250ZW50ID0gYFBBU1M6ICR7YlBjdH0lYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0QS50ZXh0Q29udGVudCA9ICdQQVNTOiAtLSUnO1xuICAgICAgdGhpcy5zdGF0Qi50ZXh0Q29udGVudCA9ICdQQVNTOiAtLSUnO1xuICAgIH1cblxuICAgIC8vIENvcnJlbGF0aW9uIE1ldGVyICYgQ29tcGFyaXNvbiBCYXIgQ2hhcnRcbiAgICBjb25zdCBkZWx0YSA9IHJlbGF0aXZlQW5nbGUodGhpcy50aGV0YUEsIHRoaXMudGhldGFCKTtcbiAgICBjb25zdCBxUGN0ID0gcXVhbnR1bU1hdGNoUHJvYihkZWx0YSkgKiAxMDA7XG4gICAgY29uc3QgY1BjdCA9IGNsYXNzaWNhbENlaWxpbmdQcm9iKGRlbHRhKSAqIDEwMDtcbiAgICBjb25zdCBoYXNUcmlhbHMgPSB0aGlzLnN0YXRzLnRyaWFscyA+IDA7XG4gICAgY29uc3QgbVBjdCA9IGhhc1RyaWFscyA/ICh0aGlzLnN0YXRzLm1hdGNoZXMgLyB0aGlzLnN0YXRzLnRyaWFscykgKiAxMDAgOiAwO1xuICAgIGNvbnN0IHZpb2xhdGVkID0gaXNCZWxsVmlvbGF0aW9uTWVhc3VyZWQodGhpcy5zdGF0cy50cmlhbHMsIHRoaXMuc3RhdHMubWF0Y2hlcywgZGVsdGEpO1xuXG4gICAgdGhpcy5kZWx0YVJlYWRvdXQudGV4dENvbnRlbnQgPSBgQW5nbGUgR2FwIFx1MDM5NFx1MDNCOCA9ICR7ZGVsdGEudG9GaXhlZCgxKX1cdTAwQjAgXHUyMDIyIFRyaWFsczogJHt0aGlzLnN0YXRzLnRyaWFsc31gO1xuXG4gICAgdGhpcy5iYXJNZWFzdXJlZC5zdHlsZS53aWR0aCA9IGAke2hhc1RyaWFscyA/IG1QY3QudG9GaXhlZCgxKSA6IDB9JWA7XG4gICAgdGhpcy52YWxNZWFzdXJlZC50ZXh0Q29udGVudCA9IGhhc1RyaWFscyA/IGAke21QY3QudG9GaXhlZCgxKX0lYCA6ICctLSUnO1xuXG4gICAgdGhpcy5iYXJRdWFudHVtLnN0eWxlLndpZHRoID0gYCR7cVBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMudmFsUXVhbnR1bS50ZXh0Q29udGVudCA9IGAke3FQY3QudG9GaXhlZCgxKX0lYDtcblxuICAgIHRoaXMuYmFyQ2xhc3NpY2FsLnN0eWxlLndpZHRoID0gYCR7Y1BjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMudmFsQ2xhc3NpY2FsLnRleHRDb250ZW50ID0gYCR7Y1BjdC50b0ZpeGVkKDEpfSVgO1xuXG4gICAgaWYgKHZpb2xhdGVkKSB7XG4gICAgICB0aGlzLmJlbGxTdGF0dXMudGV4dENvbnRlbnQgPSAnXHUyNjA1IEJFTEwgVklPTEFUSU9OISc7XG4gICAgICB0aGlzLmJlbGxTdGF0dXMuY2xhc3NMaXN0LmFkZCgndmlvbGF0ZWQnKTtcbiAgICB9IGVsc2UgaWYgKCFoYXNUcmlhbHMpIHtcbiAgICAgIHRoaXMuYmVsbFN0YXR1cy50ZXh0Q29udGVudCA9ICdSZWFkeSB0byBNZWFzdXJlJztcbiAgICAgIHRoaXMuYmVsbFN0YXR1cy5jbGFzc0xpc3QucmVtb3ZlKCd2aW9sYXRlZCcpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0cy50cmlhbHMgPCAyMCkge1xuICAgICAgdGhpcy5iZWxsU3RhdHVzLnRleHRDb250ZW50ID0gJ0ZpcmUgMTAwIGZvciBQcm9vZic7XG4gICAgICB0aGlzLmJlbGxTdGF0dXMuY2xhc3NMaXN0LnJlbW92ZSgndmlvbGF0ZWQnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5iZWxsU3RhdHVzLnRleHRDb250ZW50ID0gJ0NsYXNzaWNhbC1Db21wYXRpYmxlIEFuZ2xlJztcbiAgICAgIHRoaXMuYmVsbFN0YXR1cy5jbGFzc0xpc3QucmVtb3ZlKCd2aW9sYXRlZCcpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRzLmxhc3RQYWlyKSB7XG4gICAgICBjb25zdCBscCA9IHRoaXMuc3RhdHMubGFzdFBhaXI7XG4gICAgICB0aGlzLmxhc3RQYWlyVGV4dC50ZXh0Q29udGVudCA9IGBMYXN0OiBBPSR7bHAuYSA+IDAgPyAnKzEnIDogJy0xJ30gQj0ke2xwLmIgPiAwID8gJysxJyA6ICctMSd9ICgke2xwLm1hdGNoZWQgPyAnTUFUQ0gnIDogJ0RJRkYnfSlgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxhc3RQYWlyVGV4dC50ZXh0Q29udGVudCA9ICdMYXN0IFBhaXI6IFx1MjAxNCc7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJNaWxlc3RvbmVzKCk7XG4gICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdHJlYW0oY29udGFpbmVyOiBIVE1MRWxlbWVudCwgb3V0Y29tZXM6ICgxIHwgLTEpW10pOiB2b2lkIHtcbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgaWYgKG91dGNvbWVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29udGFpbmVyLmlubmVySFRNTCA9ICc8c3BhbiBzdHlsZT1cImNvbG9yOiM2NDc0OGI7Zm9udC1zaXplOjExcHg7XCI+Tm8gaGl0cyB5ZXQ8L3NwYW4+JztcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgZm9yIChjb25zdCBvIG9mIG91dGNvbWVzKSB7XG4gICAgICBjb25zdCBzcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgc3Bhbi5jbGFzc05hbWUgPSBgaGl0LWRvdCAke28gPT09IDEgPyAncGFzcycgOiAnYmxvY2snfWA7XG4gICAgICBzcGFuLnRleHRDb250ZW50ID0gbyA9PT0gMSA/ICcrJyA6ICctJztcbiAgICAgIGNvbnRhaW5lci5hcHBlbmRDaGlsZChzcGFuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1pbGVzdG9uZXMoKTogdm9pZCB7XG4gICAgdGhpcy5waWxsQmVsbC5jbGFzc0xpc3QudG9nZ2xlKCdkb25lJywgdGhpcy5iZWxsTWlsZXN0b25lKTtcbiAgICB0aGlzLnBpbGxCZWxsLnRleHRDb250ZW50ID0gdGhpcy5iZWxsTWlsZXN0b25lID8gJ1x1MjcxMyBCZWxsIFRlc3QnIDogJ0JlbGwgVGVzdCc7XG5cbiAgICB0aGlzLnBpbGxDYXVzYWxpdHkuY2xhc3NMaXN0LnRvZ2dsZSgnZG9uZScsIHRoaXMuY2F1c2FsaXR5TWlsZXN0b25lKTtcbiAgICB0aGlzLnBpbGxDYXVzYWxpdHkudGV4dENvbnRlbnQgPSB0aGlzLmNhdXNhbGl0eU1pbGVzdG9uZSA/ICdcdTI3MTMgQ2F1c2FsaXR5JyA6ICdDYXVzYWxpdHknO1xuXG4gICAgY29uc3QgY291bnQgPSBNYXRoLm1pbigzLCB0aGlzLnRlc3RlZEFuZ2xlcy5zaXplKTtcbiAgICB0aGlzLnBpbGxTd2VlcC5jbGFzc0xpc3QudG9nZ2xlKCdkb25lJywgY291bnQgPj0gMyk7XG4gICAgdGhpcy5waWxsU3dlZXAudGV4dENvbnRlbnQgPSBjb3VudCA+PSAzID8gJ1x1MjcxMyAzIEFuZ2xlcycgOiBgJHtjb3VudH0vMyBBbmdsZXNgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuVHV0b3JpYWwuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlLW1vZGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0blR1dG9yaWFsLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZS1tb2RlJyk7XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXSA/PyBUVVRPUklBTF9TVEVQU1swXTtcbiAgICB0aGlzLnR1dFN0ZXBUYWcudGV4dENvbnRlbnQgPSBgSW50ZXJhY3RpdmUgR3VpZGUgXHUyMDIyIFN0ZXAgJHt0aGlzLnR1dG9yaWFsU3RlcCArIDF9IG9mICR7VFVUT1JJQUxfU1RFUFMubGVuZ3RofWA7XG4gICAgdGhpcy50dXRUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgdGhpcy50dXRCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgIHRoaXMuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9IHRoaXMudHV0b3JpYWxTdGVwID09PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxID8gJ0RvbmUnIDogJ05leHQnO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXRlKCk6IExhYlN0YXRlIHtcbiAgICBjb25zdCBkZWx0YSA9IHJlbGF0aXZlQW5nbGUodGhpcy50aGV0YUEsIHRoaXMudGhldGFCKTtcbiAgICBjb25zdCBtZWFzdXJlZFBjdCA9IHRoaXMuc3RhdHMudHJpYWxzID4gMCA/IE1hdGgucm91bmQoKHRoaXMuc3RhdHMubWF0Y2hlcyAvIHRoaXMuc3RhdHMudHJpYWxzKSAqIDEwMDApIC8gMTAgOiAwO1xuICAgIGNvbnN0IHF1YW50dW1QY3QgPSBNYXRoLnJvdW5kKHF1YW50dW1NYXRjaFByb2IoZGVsdGEpICogMTAwMCkgLyAxMDtcbiAgICBjb25zdCBjbGFzc2ljYWxQY3QgPSBNYXRoLnJvdW5kKGNsYXNzaWNhbENlaWxpbmdQcm9iKGRlbHRhKSAqIDEwMDApIC8gMTA7XG4gICAgY29uc3QgYmVsbFZpb2xhdGVkID0gaXNCZWxsVmlvbGF0aW9uTWVhc3VyZWQodGhpcy5zdGF0cy50cmlhbHMsIHRoaXMuc3RhdHMubWF0Y2hlcywgZGVsdGEpO1xuXG4gICAgY29uc3Qgc2NvcmUgPVxuICAgICAgKHRoaXMuYmVsbE1pbGVzdG9uZSA/IDUwMCA6IDApICtcbiAgICAgICh0aGlzLmNhdXNhbGl0eU1pbGVzdG9uZSA/IDUwMCA6IDApICtcbiAgICAgIHRoaXMudGVzdGVkQW5nbGVzLnNpemUgKiAxNTAgK1xuICAgICAgTWF0aC5taW4odGhpcy5zdGF0cy50cmlhbHMsIDUwMCk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgdGhldGFBOiB0aGlzLnRoZXRhQSxcbiAgICAgICAgdGhldGFCOiB0aGlzLnRoZXRhQixcbiAgICAgICAgZGVsdGFEZWc6IGRlbHRhXG4gICAgICB9LFxuICAgICAgdHJpYWxzOiB0aGlzLnN0YXRzLnRyaWFscyxcbiAgICAgIG1hdGNoZXM6IHRoaXMuc3RhdHMubWF0Y2hlcyxcbiAgICAgIG1lYXN1cmVkUGN0LFxuICAgICAgcXVhbnR1bVBjdCxcbiAgICAgIGNsYXNzaWNhbFBjdCxcbiAgICAgIGJlbGxWaW9sYXRlZCxcbiAgICAgIG1pbGVzdG9uZXM6IHtcbiAgICAgICAgYmVsbFZpb2xhdGlvbjogdGhpcy5iZWxsTWlsZXN0b25lLFxuICAgICAgICBjYXVzYWxpdHlDaGVja2VkOiB0aGlzLmNhdXNhbGl0eU1pbGVzdG9uZSxcbiAgICAgICAgYW5nbGVzVGVzdGVkQ291bnQ6IHRoaXMudGVzdGVkQW5nbGVzLnNpemVcbiAgICAgIH0sXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgdHV0b3JpYWxBY3RpdmU6IHRoaXMudHV0b3JpYWxBY3RpdmUsXG4gICAgICBhY3RpdmVNb2RhbDogdGhpcy5hY3RpdmVNb2RhbFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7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
