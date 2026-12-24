(() => {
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
  var TRACKS = {
    bgm: "assets/audio/nebula_ambient.mp3",
    sweep: "assets/audio/sweep.wav",
    collect: "assets/audio/collect.wav",
    resonance: "assets/audio/resonance_chime.wav",
    flare: "assets/audio/flare_warn.wav",
    storm: "assets/audio/storm_surge.wav",
    clear: "assets/audio/stage_clear.wav",
    click: "assets/audio/ui_click.wav",
    upgrade: "assets/audio/upgrade.wav"
  };
  var NebulaAudio = class {
    mgr;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.65,
        muteStorageKey: "nebula_sculptor_muted",
        defaultSfxMinGapMs: 70
      });
    }
    unlockAndStart() {
      this.mgr.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.mgr.load(TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 1200 });
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 900 });
      }
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    suspend() {
      if (this.mgr.context && this.mgr.context.state === "running") {
        void this.mgr.context.suspend().catch(() => {
        });
      }
    }
    resume() {
      if (this.mgr.context && this.mgr.context.state === "suspended" && !this.mgr.isMuted()) {
        void this.mgr.context.resume().catch(() => {
        });
      }
    }
    playSweep(inverted = false) {
      if (!this.loaded) return;
      this.mgr.playSfx("sweep", {
        volume: 0.28,
        rate: inverted ? 0.78 : 1.02,
        jitter: 0.08,
        minGapMs: 220
      });
    }
    playCollect(pitch = 1) {
      if (!this.loaded) return;
      this.mgr.playSfx("collect", { volume: 0.58, rate: pitch, jitter: 0.04, minGapMs: 80 });
    }
    playResonance() {
      if (!this.loaded) return;
      this.mgr.playSfx("resonance", { volume: 0.5, rate: 1, minGapMs: 1200 });
    }
    playFlareWarn() {
      if (!this.loaded) return;
      this.mgr.playSfx("flare", { volume: 0.55, minGapMs: 900 });
    }
    playStorm() {
      if (!this.loaded) return;
      this.mgr.playSfx("storm", { volume: 0.62, minGapMs: 1500 });
    }
    playStageClear() {
      if (!this.loaded) return;
      this.mgr.playSfx("clear", { volume: 0.72, minGapMs: 1e3 });
    }
    playClick() {
      if (!this.loaded) return;
      this.mgr.playSfx("click", { volume: 0.45, jitter: 0.03, minGapMs: 50 });
    }
    playUpgrade() {
      if (!this.loaded) return;
      this.mgr.playSfx("upgrade", { volume: 0.65, minGapMs: 200 });
    }
  };

  // src/data.ts
  var STAGES = [
    {
      id: "ring",
      index: 0,
      name: "Ring Nebula",
      catalogName: "M57",
      morphology: "Spherical Shell",
      targetResonance: 74,
      holdDuration: 2.2,
      hasCompanionHint: false,
      hasFlares: false,
      hasEddies: false,
      hasStorms: false,
      summary: "Gently sweep the expanding stellar winds into a balanced, luminous ring around the White Dwarf core.",
      realWorldFact: "Located 2,500 light-years away in Lyra, the Ring Nebula is actually a barrel-shaped cloud of glowing gas seen almost straight down its center\u2014giving us a preview of our own Sun 5 billion years from now!",
      rewardEnergy: 50,
      targetRadiusAtAngle: (theta, baseScale, layerOffset = 0) => {
        const slightOval = 1 + 0.08 * Math.cos(2 * theta);
        return baseScale * (0.76 + layerOffset * 0.12) * slightOval;
      }
    },
    {
      id: "hourglass",
      index: 1,
      name: "Hourglass Nebula",
      catalogName: "MyCn 18",
      morphology: "Bipolar Hourglass",
      targetResonance: 72,
      holdDuration: 2.5,
      hasCompanionHint: true,
      hasFlares: true,
      hasEddies: false,
      hasStorms: false,
      summary: "Pinch the horizontal equator inward and expand the top and bottom lobes! Try toggling the Companion Star to help funnel the gas.",
      realWorldFact: "Astronomers believe the Engraved Hourglass Nebula gets its pinched waist because a dense ring of dust around the star\u2019s equator\u2014often shaped by an orbiting companion star\u2014forces fast stellar winds out the north and south poles.",
      rewardEnergy: 75,
      targetRadiusAtAngle: (theta, baseScale, layerOffset = 0) => {
        const sin2 = Math.sin(theta) * Math.sin(theta);
        const shape = 0.34 + 0.68 * Math.pow(sin2, 0.85);
        return baseScale * (shape + layerOffset * 0.09);
      }
    },
    {
      id: "helix",
      index: 2,
      name: "Helix Nebula",
      catalogName: "NGC 7293",
      morphology: "Double-Shell Eye",
      targetResonance: 74,
      holdDuration: 2.8,
      hasCompanionHint: false,
      hasFlares: true,
      hasEddies: true,
      hasStorms: false,
      summary: "Sculpt a wide, layered cosmic eye with glowing teal Oxygen inside and crimson Hydrogen outside while dodging Rogue Gravity Eddies.",
      realWorldFact: 'Only 655 light-years away, the Helix Nebula is one of the closest planetary nebulae to Earth. Its famous "Cosmic Eye" look comes from layered shells of gas expanding at over 30 kilometers per second.',
      rewardEnergy: 95,
      targetRadiusAtAngle: (theta, baseScale, layerOffset = 0) => {
        const eyeOval = 1 + 0.14 * Math.cos(2 * theta - 0.35);
        const innerOuter = layerOffset < 0 ? 0.56 : layerOffset > 0 ? 0.96 : 0.78;
        return baseScale * innerOuter * eyeOval;
      }
    },
    {
      id: "butterfly",
      index: 3,
      name: "Butterfly Nebula",
      catalogName: "NGC 6302",
      morphology: "Bipolar Butterfly Wings",
      targetResonance: 72,
      holdDuration: 3,
      hasCompanionHint: true,
      hasFlares: true,
      hasEddies: true,
      hasStorms: true,
      summary: "Master the ultimate bipolar butterfly shroud! Stay sharp during Magnetic Storms\u2014Flux Surges will temporarily invert your sweep direction.",
      realWorldFact: "The Butterfly Nebula\u2019s wings span more than 3 light-years across! Its hidden central White Dwarf is one of the hottest known stars in our galaxy, scorching above 250,000 \xB0C and making the surrounding gas glow brilliantly.",
      rewardEnergy: 140,
      targetRadiusAtAngle: (theta, baseScale, layerOffset = 0) => {
        const cos2 = Math.cos(theta) * Math.cos(theta);
        const wingNotch = 1 + 0.16 * Math.sin(4 * theta) * Math.sin(4 * theta);
        const shape = (0.28 + 0.8 * Math.pow(cos2, 0.75)) * wingNotch;
        return baseScale * (shape + layerOffset * 0.08);
      }
    }
  ];
  var UPGRADES = [
    {
      id: "dipole",
      kind: "brush",
      name: "Dipole Pinch Brush",
      description: "Mirrors your magnetic sweep across both sides of the star\u2014perfect for pinching hourglass waists and sculpting symmetrical wings.",
      energyCost: 45,
      oiiiCost: 2,
      halphaCost: 0,
      nsiiCost: 0
    },
    {
      id: "emission_filter",
      kind: "tool",
      name: "Emission-Line Filter",
      description: "Switch between Full Spectrum, [O III] Teal Oxygen (500.7 nm), H\u03B1 Crimson Hydrogen (656.3 nm), and [N II] Outer Shell views.",
      energyCost: 35,
      oiiiCost: 1,
      halphaCost: 1,
      nsiiCost: 0
    },
    {
      id: "vector_mapper",
      kind: "tool",
      name: "Magnetic Vector Mapper",
      description: "Displays live astronomical force vectors showing where gas needs to move to match the target nebula blueprint.",
      energyCost: 40,
      oiiiCost: 1,
      halphaCost: 1,
      nsiiCost: 0
    },
    {
      id: "toroidal",
      kind: "brush",
      name: "Toroidal Twist Brush",
      description: "Swirls ionized gas into smooth circular currents and concentric rings\u2014great for Ring and Helix nebulae.",
      energyCost: 70,
      oiiiCost: 1,
      halphaCost: 2,
      nsiiCost: 0
    },
    {
      id: "stabilizer",
      kind: "brush",
      name: "Harmonic Stabilizer",
      description: "Gently guides nearby gas straight toward the target shell, calms Rogue Gravity Eddies, and deflects Solar Flares.",
      energyCost: 95,
      oiiiCost: 2,
      halphaCost: 2,
      nsiiCost: 1
    }
  ];
  var CONCEPTS = {
    white_dwarf: {
      id: "white_dwarf",
      kicker: "STELLAR EVOLUTION",
      title: "White Dwarf & Planetary Nebula",
      body: "Stars like our Sun are too gentle to explode as supernovae. Instead, after swelling into a Red Giant, they softly puff away their outer gas layers. The exposed center is a White Dwarf\u2014an Earth-sized, diamond-dense core whose intense ultraviolet light makes the surrounding gas glow.",
      realWorld: 'Despite the name "planetary nebula," these clouds have nothing to do with planets! Early astronomers using small telescopes in the 1700s thought their round, greenish disks looked like gas giant planets.'
    },
    companion_star: {
      id: "companion_star",
      kicker: "ORBITAL DYNAMICS",
      title: "Companion-Star Orbital Winds",
      body: "When a dying star has a smaller companion star orbiting nearby, the companion\u2019s gravity pulls gas into a dense ring around the equator. That ring acts like a nozzle, channeling fast stellar winds out the poles to create an Hourglass or Butterfly shape!",
      realWorld: 'Toggle "Companion: ON" in the bottom dock whenever you want natural bipolar pinching forces to help sculpt Hourglass or Butterfly nebulae.'
    },
    solar_flare: {
      id: "solar_flare",
      kicker: "SPACE WEATHER HAZARD",
      title: "Solar Flare Plasma Surge",
      body: "Watch for glowing crimson warning cones radiating from the central star! A Solar Flare is a sudden burst of hot plasma that can blow your carefully sculpted gas out of position.",
      realWorld: "Drag your magnetic sweep across a charging warning cone to deflect the plasma surge before it disrupts your nebula shell!"
    },
    gravity_eddy: {
      id: "gravity_eddy",
      kicker: "GRAVITATIONAL ANOMALY",
      title: "Rogue Gravity Eddy",
      body: "Swirling purple-gold vortices are Rogue Gravity Eddies\u2014drifting pockets of dense matter or passing clumps that tug nearby ionized gas into crooked knots.",
      realWorld: "Sweep directly across a Gravity Eddy (or use the Harmonic Stabilizer brush) to break up its pull and smooth out your gas shell."
    },
    magnetic_storm: {
      id: "magnetic_storm",
      kicker: "FLUX SURGE ALERT",
      title: "Magnetic Storm (Inverted Controls)",
      body: "When twisted magnetic field lines snap and reconnect, they trigger a Flux Surge! For a few seconds, your magnetic sweep direction temporarily INVERTS\u2014dragging right pushes gas left.",
      realWorld: "Real stars experience magnetic reconnection storms too! Watch the purple-crimson alert banner and electric sweep trail to know when Flux Surge inversion is active."
    },
    emission_filter: {
      id: "emission_filter",
      kicker: "OBSERVATORY INSTRUMENT",
      title: "Emission-Line Narrowband Filters",
      body: "Different glowing gases emit very specific colors (wavelengths) of light. Doubly ionized Oxygen [O III] glows vibrant teal-emerald (500.7 nm), while Hydrogen-alpha (H\u03B1) glows deep crimson-magenta (656.3 nm).",
      realWorld: "Real space telescopes like Hubble and James Webb use narrowband emission-line filters to photograph one chemical element at a time, then combine them into breathtaking false-color images!"
    }
  };
  var TUTORIAL_STEPS = [
    {
      step: 0,
      title: "1. Our Sun\u2019s Gentle Future",
      body: "Five billion years from now, our Sun will become a white-hot White Dwarf surrounded by glowing shells of Oxygen (teal) and Hydrogen (magenta). Drag across the glowing gas to wake the magnetic stellar winds!",
      goalText: "Goal: Drag anywhere on the nebula"
    },
    {
      step: 1,
      title: "2. Sculpt the Target Ring",
      body: "Notice the dashed blueprint ring around the star. Use Magnetic Field Sweeps to push and guide the ionized gas onto that glowing guide curve to raise Resonance Mastery!",
      goalText: "Goal: Reach 55% Resonance Mastery"
    },
    {
      step: 2,
      title: "3. Collect Wavelength Spectra",
      body: "Glowing spectral orbs ([O III] Teal & H\u03B1 Crimson) drift through the nebula. Sweep through or tap a spectral orb to gather Stellar Energy and unlock real astronomy tools!",
      goalText: "Goal: Collect 1 Wavelength Spectrum orb"
    }
  ];

  // src/renderer.ts
  var NebulaRenderer = class {
    canvas;
    ctx;
    dpr = 1;
    stars = [];
    bgImage = null;
    bgLoaded = false;
    // Pre-baked offscreen radial glow stamps (no expensive per-frame shadowBlur!)
    glowStamps;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = context;
      this.glowStamps = {
        oiii: this.createGlowStamp("#00f5d4", "#10b981", "rgba(0, 245, 212, 0)"),
        halpha: this.createGlowStamp("#ff2a85", "#e11d48", "rgba(225, 29, 72, 0)"),
        nsii: this.createGlowStamp("#c084fc", "#f59e0b", "rgba(168, 85, 247, 0)"),
        core: this.createGlowStamp("#ffffff", "#bae6fd", "rgba(0, 245, 212, 0)"),
        companion: this.createGlowStamp("#fef08a", "#fb923c", "rgba(251, 146, 60, 0)"),
        eddy: this.createGlowStamp("#a855f7", "#6366f1", "rgba(99, 102, 241, 0)")
      };
      this.initStarfield();
      this.loadBackground();
    }
    createGlowStamp(inner, mid, outer) {
      const size = 64;
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const g = c.getContext("2d");
      const grad = g.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
      grad.addColorStop(0, inner);
      grad.addColorStop(0.28, mid);
      grad.addColorStop(1, outer);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }
    initStarfield() {
      const tints = ["#ffffff", "#ccfbf1", "#fbcfe8", "#bae6fd", "#fef3c7"];
      for (let i = 0; i < 115; i++) {
        this.stars.push({
          nx: Math.random(),
          ny: Math.random(),
          size: 0.7 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          tint: tints[i % tints.length]
        });
      }
    }
    loadBackground() {
      const img = new Image();
      img.onload = () => {
        this.bgImage = img;
        this.bgLoaded = true;
      };
      img.src = "assets/bg_deep_space.png";
    }
    resize(width, height) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(width * this.dpr);
      this.canvas.height = Math.floor(height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    render(sim) {
      const ctx = this.ctx;
      const w = sim.width;
      const h = sim.height;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = "#050712";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImage) {
        const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
        const dw = this.bgImage.width * scale;
        const dh = this.bgImage.height * scale;
        ctx.globalAlpha = 0.78;
        ctx.drawImage(this.bgImage, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
        ctx.globalAlpha = 1;
      }
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(sim.time * 1.7 + s.phase));
        ctx.globalAlpha = twinkle * 0.8;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.nx * w, s.ny * h, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (sim.storm.state !== "calm") {
        const pulse = 0.14 + 0.1 * Math.sin(sim.time * 10);
        const grad = ctx.createRadialGradient(
          sim.cx,
          sim.cy,
          sim.baseScale * 0.4,
          sim.cx,
          sim.cy,
          Math.max(w, h) * 0.65
        );
        grad.addColorStop(0, "rgba(168, 85, 247, 0)");
        grad.addColorStop(
          1,
          sim.storm.state === "active" ? `rgba(255, 42, 133, ${pulse + 0.12})` : `rgba(168, 85, 247, ${pulse})`
        );
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      this.drawAstronomyReticle(ctx, sim);
      if (sim.screen === "playing") {
        this.drawTargetBlueprint(ctx, sim);
      }
      if (sim.screen === "playing" && sim.showVectors) {
        this.drawMagneticVectors(ctx, sim);
      }
      this.drawGasParticles(ctx, sim);
      this.drawNebulaShellContours(ctx, sim);
      this.drawSolarFlares(ctx, sim);
      this.drawGravityEddies(ctx, sim);
      if (sim.screen === "playing") {
        this.drawSpectrumOrbs(ctx, sim);
      }
      if (sim.companion.enabled || sim.screen === "title") {
        this.drawCompanionStar(ctx, sim);
      }
      this.drawWhiteDwarf(ctx, sim);
      this.drawSweepTrail(ctx, sim);
      this.drawFloatingTexts(ctx, sim);
      ctx.restore();
    }
    drawAstronomyReticle(ctx, sim) {
      ctx.save();
      ctx.strokeStyle = "rgba(0, 245, 212, 0.08)";
      ctx.lineWidth = 1;
      const rings = [0.45, 0.85, 1.22];
      for (const f of rings) {
        ctx.beginPath();
        ctx.arc(sim.cx, sim.cy, sim.baseScale * f, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(sim.cx - sim.baseScale * 1.32, sim.cy);
      ctx.lineTo(sim.cx + sim.baseScale * 1.32, sim.cy);
      ctx.moveTo(sim.cx, sim.cy - sim.baseScale * 1.32);
      ctx.lineTo(sim.cx, sim.cy + sim.baseScale * 1.32);
      ctx.stroke();
      ctx.restore();
    }
    drawTargetBlueprint(ctx, sim) {
      const st = sim.stage;
      const sectors = sim.sectorScores.length;
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.2;
      for (let s = 0; s < sectors; s++) {
        const t0 = s / sectors * Math.PI * 2;
        const t1 = (s + 1) / sectors * Math.PI * 2;
        const score = sim.sectorScores[s];
        ctx.strokeStyle = score > 0.68 ? `rgba(0, 245, 212, ${0.42 + score * 0.48})` : `rgba(255, 42, 133, ${0.35 + (1 - score) * 0.35})`;
        ctx.beginPath();
        const steps = 4;
        for (let k = 0; k <= steps; k++) {
          const theta = t0 + (t1 - t0) * k / steps;
          const r = st.targetRadiusAtAngle(theta, sim.baseScale, 0);
          const x = sim.cx + Math.cos(theta) * r;
          const y = sim.cy + Math.sin(theta) * r;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(0, 245, 212, 0.12)";
      ctx.lineWidth = 1;
      for (const offset of [-0.45, 0.45]) {
        ctx.beginPath();
        for (let k = 0; k <= 72; k++) {
          const theta = k / 72 * Math.PI * 2;
          const r = st.targetRadiusAtAngle(theta, sim.baseScale, offset);
          const x = sim.cx + Math.cos(theta) * r;
          const y = sim.cy + Math.sin(theta) * r;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      if (sim.resonanceHoldTimer > 0 && !sim.stageCleared) {
        const pct = Math.min(1, sim.resonanceHoldTimer / st.holdDuration);
        ctx.strokeStyle = "#00f5d4";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(sim.cx, sim.cy, 36, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawMagneticVectors(ctx, sim) {
      const st = sim.stage;
      const count = 16;
      ctx.save();
      ctx.strokeStyle = "rgba(0, 245, 212, 0.55)";
      ctx.fillStyle = "rgba(0, 245, 212, 0.7)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < count; i++) {
        const theta = i / count * Math.PI * 2;
        const sectorIdx = Math.floor(i / count * sim.sectorMeanRadii.length);
        const meanR = sim.sectorMeanRadii[sectorIdx] || sim.baseScale * 0.7;
        const targetR = st.targetRadiusAtAngle(theta, sim.baseScale, 0);
        const diff = targetR - meanR;
        if (Math.abs(diff) < 10) continue;
        const sx = sim.cx + Math.cos(theta) * meanR;
        const sy = sim.cy + Math.sin(theta) * meanR;
        const arrowLen = Math.max(-34, Math.min(34, diff * 0.65));
        const ex = sx + Math.cos(theta) * arrowLen;
        const ey = sy + Math.sin(theta) * arrowLen;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        const headAngle = Math.atan2(ey - sy, ex - sx);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - Math.cos(headAngle - 0.5) * 6, ey - Math.sin(headAngle - 0.5) * 6);
        ctx.lineTo(ex - Math.cos(headAngle + 0.5) * 6, ey - Math.sin(headAngle + 0.5) * 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    drawGasParticles(ctx, sim) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const filter = sim.filterMode;
      for (let i = 0; i < sim.particles.length; i++) {
        const p = sim.particles[i];
        let alpha = p.alpha;
        if (filter !== "all" && p.element !== filter) {
          alpha *= 0.06;
        }
        const stamp = this.glowStamps[p.element];
        const s = p.size * 0.85;
        ctx.globalAlpha = alpha * 0.2;
        ctx.drawImage(stamp, p.x - s, p.y - s, s * 2, s * 2);
        if (alpha > 0.2) {
          ctx.globalAlpha = alpha * 0.65;
          ctx.fillStyle = p.element === "oiii" ? "#00f5d4" : p.element === "halpha" ? "#ff2a85" : "#c084fc";
          ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        }
      }
      ctx.restore();
    }
    drawNebulaShellContours(ctx, sim) {
      const radii = sim.sectorMeanRadii;
      const n = radii.length;
      if (n < 3) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const drawShell = (scaleOffset, stroke, lineWidth) => {
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const idx = i % n;
          const prevIdx = (idx - 1 + n) % n;
          const nextIdx = (idx + 1) % n;
          const smoothR = (radii[prevIdx] + radii[idx] * 2 + radii[nextIdx]) * 0.25 + scaleOffset;
          const theta = (idx + 0.5) / n * Math.PI * 2;
          const x = sim.cx + Math.cos(theta) * smoothR;
          const y = sim.cy + Math.sin(theta) * smoothR;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };
      if (sim.filterMode === "all" || sim.filterMode === "oiii") {
        drawShell(-10, "rgba(0, 245, 212, 0.34)", 2.4);
        drawShell(-22, "rgba(16, 185, 129, 0.20)", 1.5);
      }
      if (sim.filterMode === "all" || sim.filterMode === "halpha") {
        drawShell(14, "rgba(255, 42, 133, 0.34)", 2.4);
        drawShell(26, "rgba(225, 29, 72, 0.18)", 1.5);
      }
      ctx.restore();
    }
    drawSolarFlares(ctx, sim) {
      if (sim.flares.length === 0) return;
      ctx.save();
      for (const f of sim.flares) {
        if (f.deflected) continue;
        const maxDist = sim.baseScale * 1.45;
        const a0 = f.angle - f.width * 0.5;
        const a1 = f.angle + f.width * 0.5;
        if (f.state === "warning") {
          const prog = f.timer / f.warningDuration;
          const flash = 0.2 + 0.22 * Math.sin(sim.time * 18);
          ctx.fillStyle = `rgba(255, 42, 133, ${flash * (0.4 + prog * 0.6)})`;
          ctx.beginPath();
          ctx.moveTo(sim.cx, sim.cy);
          ctx.arc(sim.cx, sim.cy, maxDist * (0.45 + prog * 0.55), a0, a1);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
          ctx.lineWidth = 1.8;
          ctx.setLineDash([6, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.globalCompositeOperation = "lighter";
          const grad = ctx.createRadialGradient(sim.cx, sim.cy, 12, sim.cx, sim.cy, maxDist);
          grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
          grad.addColorStop(0.35, "rgba(255, 42, 133, 0.65)");
          grad.addColorStop(1, "rgba(225, 29, 72, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(sim.cx, sim.cy);
          ctx.arc(sim.cx, sim.cy, maxDist, a0, a1);
          ctx.closePath();
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
        }
      }
      ctx.restore();
    }
    drawGravityEddies(ctx, sim) {
      if (sim.eddies.length === 0) return;
      ctx.save();
      for (const e of sim.eddies) {
        const fade = Math.min(1, e.life * 2, (e.maxLife - e.life) * 1.5);
        ctx.globalAlpha = Math.max(0, fade);
        ctx.drawImage(
          this.glowStamps.eddy,
          e.x - e.radius,
          e.y - e.radius,
          e.radius * 2,
          e.radius * 2
        );
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 2;
        for (let arm = 0; arm < 3; arm++) {
          const baseA = sim.time * 3.4 * e.spin + arm * Math.PI * 2 / 3;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.radius * 0.58, baseA, baseA + 1.25);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    drawSpectrumOrbs(ctx, sim) {
      ctx.save();
      for (const orb of sim.orbs) {
        const pulseR = orb.radius + Math.sin(orb.pulse) * 3;
        const color = orb.element === "oiii" ? "#00f5d4" : orb.element === "halpha" ? "#ff2a85" : "#c084fc";
        ctx.globalCompositeOperation = "lighter";
        ctx.drawImage(
          this.glowStamps[orb.element],
          orb.x - pulseR * 1.9,
          orb.y - pulseR * 1.9,
          pulseR * 3.8,
          pulseR * 3.8
        );
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, pulseR * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 11px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(orb.label, orb.x, orb.y - pulseR - 4);
      }
      ctx.restore();
    }
    drawCompanionStar(ctx, sim) {
      ctx.save();
      const orbitR = sim.baseScale * sim.companion.orbitRadius;
      ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(sim.cx, sim.cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(
        this.glowStamps.companion,
        sim.companion.x - 24,
        sim.companion.y - 24,
        48,
        48
      );
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.arc(sim.companion.x, sim.companion.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawWhiteDwarf(ctx, sim) {
      const pulse = 1 + 0.08 * Math.sin(sim.time * 3.4);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(this.glowStamps.core, sim.cx - 48 * pulse, sim.cy - 48 * pulse, 96 * pulse, 96 * pulse);
      ctx.strokeStyle = "rgba(224, 242, 254, 0.72)";
      ctx.lineWidth = 1.5;
      const spike = 28 * pulse;
      ctx.beginPath();
      ctx.moveTo(sim.cx - spike, sim.cy);
      ctx.lineTo(sim.cx + spike, sim.cy);
      ctx.moveTo(sim.cx, sim.cy - spike);
      ctx.lineTo(sim.cx, sim.cy + spike);
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(sim.cx, sim.cy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawSweepTrail(ctx, sim) {
      const trail = sim.sweepTrail;
      if (trail.length < 2) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist > 140) continue;
        const life = Math.max(0, 1 - b.age / 0.55);
        ctx.strokeStyle = b.inverted ? `rgba(255, 42, 133, ${life * 0.9})` : b.brush === "stabilizer" ? `rgba(251, 191, 36, ${life * 0.85})` : `rgba(0, 245, 212, ${life * 0.88})`;
        ctx.lineWidth = 2 + life * 7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (b.brush === "dipole") {
          ctx.strokeStyle = `rgba(255, 42, 133, ${life * 0.65})`;
          ctx.beginPath();
          ctx.moveTo(2 * sim.cx - a.x, 2 * sim.cy - a.y);
          ctx.lineTo(2 * sim.cx - b.x, 2 * sim.cy - b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    drawFloatingTexts(ctx, sim) {
      if (sim.floatingTexts.length === 0) return;
      ctx.save();
      ctx.font = '700 14px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      for (const ft of sim.floatingTexts) {
        const alpha = Math.max(0, 1 - ft.age / ft.maxAge);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#050712";
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.restore();
    }
  };

  // src/simulation.ts
  var SECTOR_COUNT = 24;
  var PARTICLE_COUNT = 420;
  var NebulaSimulation = class {
    screen = "title";
    paused = false;
    time = 0;
    width = 1280;
    height = 720;
    cx = 640;
    cy = 360;
    baseScale = 210;
    stageIndex = 0;
    score = 0;
    energy = 20;
    spectra = { oiii: 0, halpha: 0, nsii: 0 };
    activeBrush = "sweep";
    unlockedBrushes = /* @__PURE__ */ new Set(["sweep"]);
    unlockedTools = /* @__PURE__ */ new Set();
    filterMode = "all";
    showVectors = false;
    resonance = 0;
    resonanceHoldTimer = 0;
    stageCleared = false;
    freeSculptMode = false;
    sectorScores = new Array(SECTOR_COUNT).fill(0);
    sectorMeanRadii = new Array(SECTOR_COUNT).fill(0);
    particles = [];
    orbs = [];
    flares = [];
    eddies = [];
    sweepTrail = [];
    floatingTexts = [];
    companion = {
      enabled: false,
      angle: 0,
      orbitRadius: 0.34,
      angularSpeed: 1.05,
      x: 0,
      y: 0
    };
    storm = {
      state: "calm",
      timer: 0,
      cooldown: 11,
      warningDuration: 2.6,
      activeDuration: 5.5
    };
    // Interactive tutorial state (-1 = completed/skipped)
    tutorialStep = 0;
    tutorialHasSwept = false;
    tutorialCollectedOrb = false;
    pointer = { x: 0, y: 0, active: false };
    nextEntityId = 1;
    orbSpawnTimer = 2.5;
    flareSpawnTimer = 6;
    eddySpawnTimer = 8;
    energyTickAccum = 0;
    lastResonanceChimeAt = 0;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.initParticles(0);
    }
    get stage() {
      return STAGES[Math.min(this.stageIndex, STAGES.length - 1)];
    }
    resize(width, height) {
      const prevCx = this.cx;
      const prevCy = this.cy;
      const prevScale = this.baseScale || 200;
      this.width = Math.max(320, width);
      this.height = Math.max(320, height);
      this.cx = this.width * 0.5;
      this.cy = this.height * 0.5;
      const minDim = Math.min(this.width, this.height);
      this.baseScale = Math.max(105, Math.min(255, minDim * 0.34));
      const ratio = this.baseScale / prevScale;
      for (const p of this.particles) {
        p.x = this.cx + (p.x - prevCx) * ratio;
        p.y = this.cy + (p.y - prevCy) * ratio;
        p.prevX = p.x;
        p.prevY = p.y;
      }
      for (const o of this.orbs) {
        o.x = this.cx + (o.x - prevCx) * ratio;
        o.y = this.cy + (o.y - prevCy) * ratio;
      }
      for (const e of this.eddies) {
        e.x = this.cx + (e.x - prevCx) * ratio;
        e.y = this.cy + (e.y - prevCy) * ratio;
      }
      this.updateCompanionPos();
    }
    loadStage(index, resetParticles = true) {
      this.stageIndex = Math.max(0, Math.min(index, STAGES.length - 1));
      this.stageCleared = false;
      this.freeSculptMode = false;
      this.resonanceHoldTimer = 0;
      this.flares = [];
      this.eddies = [];
      this.orbs = [];
      this.orbSpawnTimer = 1.6;
      this.flareSpawnTimer = 5.5;
      this.eddySpawnTimer = 7;
      this.storm.state = "calm";
      this.storm.cooldown = 9.5;
      this.storm.timer = 0;
      if (resetParticles) {
        this.initParticles(this.stageIndex);
      }
      this.spawnSpectrumOrb();
      this.spawnSpectrumOrb();
      if (this.screen === "playing") {
        const st = this.stage;
        if (st.hasCompanionHint) {
          this.callbacks.onConceptTrigger("companion_star");
        } else if (st.hasEddies && !st.hasStorms) {
          this.callbacks.onConceptTrigger("gravity_eddy");
        } else if (st.hasStorms) {
          this.callbacks.onConceptTrigger("magnetic_storm");
        }
      }
    }
    initParticles(stageIdx) {
      this.particles = [];
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const t = i / PARTICLE_COUNT;
        const theta = t * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        let element;
        let layerOffset;
        if (i % 10 < 5) {
          element = "oiii";
          layerOffset = -0.8 + (Math.random() - 0.5) * 0.4;
        } else if (i % 10 < 9) {
          element = "halpha";
          layerOffset = 0.75 + (Math.random() - 0.5) * 0.45;
        } else {
          element = "nsii";
          layerOffset = 0.1 + (Math.random() - 0.5) * 0.6;
        }
        const lump = stageIdx === 0 ? 0.44 + 0.38 * Math.sin(2 * theta + 0.6) + 0.22 * Math.cos(3 * theta) : stageIdx === 1 ? 0.78 + 0.28 * Math.cos(2 * theta) : 0.48 + 0.42 * Math.sin(3 * theta - 0.5);
        const r = this.baseScale * Math.max(0.26, Math.min(1.24, lump + layerOffset * 0.14 + (Math.random() - 0.5) * 0.18));
        const x = this.cx + Math.cos(theta) * r;
        const y = this.cy + Math.sin(theta) * r;
        this.particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: -Math.sin(theta) * (4 + Math.random() * 8),
          vy: Math.cos(theta) * (4 + Math.random() * 8),
          element,
          size: element === "nsii" ? 12 + Math.random() * 10 : 15 + Math.random() * 16,
          alpha: 0.48 + Math.random() * 0.42,
          phase: Math.random() * Math.PI * 2,
          layerOffset
        });
      }
      this.updateCompanionPos();
      this.evaluateResonance();
    }
    applySweep(x, y, dx, dy) {
      if (this.paused || this.screen !== "playing") return;
      this.pointer.x = x;
      this.pointer.y = y;
      this.pointer.active = true;
      const speed = Math.hypot(dx, dy);
      if (speed < 0.5) return;
      this.tutorialHasSwept = true;
      const inverted = this.storm.state === "active";
      const sign = inverted ? -1 : 1;
      const effDx = dx * sign;
      const effDy = dy * sign;
      this.sweepTrail.push({
        x,
        y,
        age: 0,
        inverted,
        brush: this.activeBrush
      });
      if (this.sweepTrail.length > 42) {
        this.sweepTrail.shift();
      }
      if (speed > 4) {
        this.callbacks.onPlaySfx("sweep");
      }
      const brushRadius = this.activeBrush === "stabilizer" ? this.baseScale * 0.56 : this.activeBrush === "toroidal" ? this.baseScale * 0.52 : this.baseScale * 0.44;
      const r2 = brushRadius * brushRadius;
      const strength = this.activeBrush === "dipole" ? 1.55 : 1.35;
      const mx = 2 * this.cx - x;
      const my = 2 * this.cy - y;
      const st = this.stage;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const px = p.x - x;
        const py = p.y - y;
        const dist2 = px * px + py * py;
        if (dist2 < r2) {
          const falloff = 1 - Math.sqrt(dist2) / brushRadius;
          const w = falloff * falloff;
          if (this.activeBrush === "toroidal") {
            const rx = p.x - this.cx;
            const ry = p.y - this.cy;
            const rLen = Math.hypot(rx, ry) || 1;
            const cross = rx * effDy - ry * effDx >= 0 ? 1 : -1;
            const tx = -ry / rLen * cross;
            const ty = rx / rLen * cross;
            p.vx += (tx * speed * 1.15 + effDx * 0.45) * w * 2.2;
            p.vy += (ty * speed * 1.15 + effDy * 0.45) * w * 2.2;
          } else if (this.activeBrush === "stabilizer") {
            const theta = Math.atan2(p.y - this.cy, p.x - this.cx);
            const targetR = st.targetRadiusAtAngle(theta, this.baseScale, p.layerOffset * 0.4);
            const curR = Math.hypot(p.x - this.cx, p.y - this.cy) || 1;
            const diffR = targetR - curR;
            p.vx += (p.x - this.cx) / curR * diffR * w * 0.55 + effDx * w * 0.4;
            p.vy += (p.y - this.cy) / curR * diffR * w * 0.55 + effDy * w * 0.4;
            p.vx *= 1 - 0.15 * w;
            p.vy *= 1 - 0.15 * w;
          } else {
            p.vx += effDx * w * strength * 2.1;
            p.vy += effDy * w * strength * 2.1;
          }
        }
        if (this.activeBrush === "dipole") {
          const mpx = p.x - mx;
          const mpy = p.y - my;
          const mdist2 = mpx * mpx + mpy * mpy;
          if (mdist2 < r2) {
            const mfalloff = 1 - Math.sqrt(mdist2) / brushRadius;
            const mw = mfalloff * mfalloff;
            p.vx -= effDx * mw * strength * 2.1;
            p.vy -= effDy * mw * strength * 2.1;
          }
        }
      }
      this.checkOrbCollection(x, y, 42);
      for (const flare of this.flares) {
        if (flare.deflected) continue;
        const distFromCore = Math.hypot(x - this.cx, y - this.cy);
        if (distFromCore > 24 && distFromCore < this.baseScale * 1.25) {
          const pAngle = Math.atan2(y - this.cy, x - this.cx);
          const angleDiff = Math.abs(normalizeAngle(pAngle - flare.angle));
          if (angleDiff < flare.width * 0.75) {
            flare.deflected = true;
            this.energy += 8;
            this.score += 35;
            this.addFloatingText(x, y, "Flare Deflected! +8", "#00f5d4");
            this.callbacks.onPlaySfx("collect");
          }
        }
      }
      for (let i = this.eddies.length - 1; i >= 0; i--) {
        const eddy = this.eddies[i];
        const d = Math.hypot(x - eddy.x, y - eddy.y);
        if (d < eddy.radius + 26) {
          eddy.life += this.activeBrush === "stabilizer" ? 2.4 : 0.75;
          if (eddy.life >= eddy.maxLife) {
            this.energy += 10;
            this.score += 45;
            this.addFloatingText(eddy.x, eddy.y, "Eddy Cleared! +10", "#a855f7");
            this.callbacks.onPlaySfx("collect");
            this.eddies.splice(i, 1);
          }
        }
      }
    }
    tapAt(x, y) {
      if (this.paused || this.screen !== "playing") return;
      this.pointer.x = x;
      this.pointer.y = y;
      this.checkOrbCollection(x, y, 52);
    }
    checkOrbCollection(x, y, radiusPad) {
      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const orb = this.orbs[i];
        const d = Math.hypot(x - orb.x, y - orb.y);
        if (d <= orb.radius + radiusPad) {
          this.orbs.splice(i, 1);
          this.spectra[orb.element] += 1;
          this.energy += 12;
          this.score += 50;
          this.tutorialCollectedOrb = true;
          const color = orb.element === "oiii" ? "#00f5d4" : orb.element === "halpha" ? "#ff2a85" : "#c084fc";
          this.addFloatingText(orb.x, orb.y, `${orb.label} +1`, color);
          this.callbacks.onPlaySfx("collect");
        }
      }
    }
    addFloatingText(x, y, text, color) {
      this.floatingTexts.push({
        x,
        y,
        vy: -28,
        text,
        color,
        age: 0,
        maxAge: 1.35
      });
      if (this.floatingTexts.length > 18) {
        this.floatingTexts.shift();
      }
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(dt, 0.05);
      this.time += clampedDt;
      for (let i = this.sweepTrail.length - 1; i >= 0; i--) {
        this.sweepTrail[i].age += clampedDt;
        if (this.sweepTrail[i].age > 0.55) {
          this.sweepTrail.splice(i, 1);
        }
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.age += clampedDt;
        ft.y += ft.vy * clampedDt;
        if (ft.age >= ft.maxAge) {
          this.floatingTexts.splice(i, 1);
        }
      }
      if (this.companion.enabled || this.screen === "title") {
        this.companion.angle += this.companion.angularSpeed * clampedDt;
        this.updateCompanionPos();
      }
      if (this.screen === "title") {
        this.stepTitleAmbient(clampedDt);
        return;
      }
      const st = this.stage;
      if (st.hasStorms && !this.freeSculptMode) {
        this.updateMagneticStorm(clampedDt);
      } else {
        this.storm.state = "calm";
      }
      this.orbSpawnTimer -= clampedDt;
      if (this.orbSpawnTimer <= 0 && this.orbs.length < 4) {
        this.spawnSpectrumOrb();
        this.orbSpawnTimer = 4.2 + Math.random() * 2.4;
      }
      this.updateOrbs(clampedDt);
      if (st.hasFlares && this.tutorialStep < 0) {
        this.flareSpawnTimer -= clampedDt;
        if (this.flareSpawnTimer <= 0 && this.flares.length < 1) {
          this.spawnSolarFlare();
          this.flareSpawnTimer = 8.5 + Math.random() * 3.5;
        }
      }
      this.updateFlares(clampedDt);
      if (st.hasEddies && this.tutorialStep < 0) {
        this.eddySpawnTimer -= clampedDt;
        if (this.eddySpawnTimer <= 0 && this.eddies.length < 2) {
          this.spawnGravityEddy();
          this.eddySpawnTimer = 9 + Math.random() * 3;
        }
      }
      this.updateEddies(clampedDt);
      this.stepParticles(clampedDt);
      this.evaluateResonance();
      this.energyTickAccum += clampedDt;
      if (this.energyTickAccum >= 1) {
        this.energyTickAccum -= 1;
        if (this.resonance >= 55) {
          const gain = this.resonance >= st.targetResonance ? 4 : 2;
          this.energy += gain;
          this.score += gain * 5;
        }
      }
      if (!this.stageCleared && this.tutorialStep < 0) {
        if (this.resonance >= st.targetResonance) {
          if (this.resonanceHoldTimer === 0 && this.time - this.lastResonanceChimeAt > 3) {
            this.lastResonanceChimeAt = this.time;
            this.callbacks.onPlaySfx("resonance");
          }
          this.resonanceHoldTimer += clampedDt;
          if (this.resonanceHoldTimer >= st.holdDuration) {
            this.stageCleared = true;
            this.energy += st.rewardEnergy;
            this.score += 250 + Math.round(this.resonance * 4);
            this.callbacks.onPlaySfx("clear");
            this.callbacks.onStageClear(st, Math.round(this.resonance));
          }
        } else {
          this.resonanceHoldTimer = Math.max(0, this.resonanceHoldTimer - clampedDt * 0.7);
        }
      }
    }
    stepTitleAmbient(dt) {
      const targetStage = STAGES[3];
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        const dx = p.x - this.cx;
        const dy = p.y - this.cy;
        const r = Math.hypot(dx, dy) || 1;
        const theta = Math.atan2(dy, dx);
        const targetR = targetStage.targetRadiusAtAngle(theta, this.baseScale * 1.08, p.layerOffset * 0.5);
        const radialPull = (targetR - r) * 0.9;
        const swirl = 18;
        p.vx += (dx / r * radialPull - dy / r * swirl) * dt;
        p.vy += (dy / r * radialPull + dx / r * swirl) * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    stepParticles(dt) {
      const maxR = this.baseScale * 1.48;
      const minR = this.baseScale * 0.16;
      const isButterfly = this.stage.id === "butterfly";
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        const dx = p.x - this.cx;
        const dy = p.y - this.cy;
        const r = Math.hypot(dx, dy) || 1;
        const nx = dx / r;
        const ny = dy / r;
        if (r < minR) {
          const push = (minR - r) * 5.2;
          p.vx += nx * push * dt;
          p.vy += ny * push * dt;
        } else if (r > maxR) {
          const pull = (r - maxR) * 3.8;
          p.vx -= nx * pull * dt;
          p.vy -= ny * pull * dt;
        } else {
          const shimmer = Math.sin(this.time * 1.6 + p.phase) * 7;
          p.vx += (-ny * 6.5 + nx * shimmer) * dt;
          p.vy += (nx * 6.5 + ny * shimmer) * dt;
        }
        if (this.companion.enabled) {
          const theta = Math.atan2(dy, dx);
          const waistFactor = isButterfly ? Math.sin(theta) * Math.sin(theta) : Math.cos(theta) * Math.cos(theta);
          const poleFactor = 1 - waistFactor;
          const desiredPinchR = this.baseScale * 0.34;
          const desiredLobeR = this.baseScale * 0.98;
          const compTargetR = desiredPinchR * waistFactor + desiredLobeR * poleFactor;
          const force = (compTargetR - r) * 0.72;
          p.vx += nx * force * dt;
          p.vy += ny * force * dt;
          const cdx = p.x - this.companion.x;
          const cdy = p.y - this.companion.y;
          const cd = Math.hypot(cdx, cdy);
          if (cd < this.baseScale * 0.38 && cd > 4) {
            const wake = (1 - cd / (this.baseScale * 0.38)) * 45;
            p.vx += -cdy / cd * wake * dt;
            p.vy += cdx / cd * wake * dt;
          }
        }
        for (let f = 0; f < this.flares.length; f++) {
          const flare = this.flares[f];
          if (flare.state !== "active" || flare.deflected) continue;
          const theta = Math.atan2(dy, dx);
          const diff = Math.abs(normalizeAngle(theta - flare.angle));
          if (diff < flare.width * 0.55) {
            const blast = (1 - diff / (flare.width * 0.55)) * 290;
            p.vx += nx * blast * dt;
            p.vy += ny * blast * dt;
          }
        }
        for (let e = 0; e < this.eddies.length; e++) {
          const eddy = this.eddies[e];
          const edx = eddy.x - p.x;
          const edy = eddy.y - p.y;
          const ed = Math.hypot(edx, edy);
          if (ed < eddy.radius * 1.7 && ed > 6) {
            const factor = (1 - ed / (eddy.radius * 1.7)) * eddy.strength;
            p.vx += (edx / ed * factor - edy / ed * factor * 0.9 * eddy.spin) * dt;
            p.vy += (edy / ed * factor + edx / ed * factor * 0.9 * eddy.spin) * dt;
          }
        }
        const drag = Math.pow(0.28, dt);
        p.vx *= drag;
        p.vy *= drag;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > 320) {
          p.vx = p.vx / spd * 320;
          p.vy = p.vy / spd * 320;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    evaluateResonance() {
      const sums = new Array(SECTOR_COUNT).fill(0);
      const counts = new Array(SECTOR_COUNT).fill(0);
      const st = this.stage;
      let totalAlignment = 0;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const dx = p.x - this.cx;
        const dy = p.y - this.cy;
        const r = Math.hypot(dx, dy);
        let theta = Math.atan2(dy, dx);
        if (theta < 0) theta += Math.PI * 2;
        const sector = Math.min(SECTOR_COUNT - 1, Math.floor(theta / (Math.PI * 2) * SECTOR_COUNT));
        sums[sector] += r;
        counts[sector] += 1;
        const targetR = st.targetRadiusAtAngle(theta, this.baseScale, p.layerOffset * 0.35);
        const err = Math.abs(r - targetR) / (this.baseScale * 0.34);
        const score = Math.max(0, 1 - err * err);
        totalAlignment += score;
      }
      let coveredSectors = 0;
      for (let s = 0; s < SECTOR_COUNT; s++) {
        const theta = (s + 0.5) / SECTOR_COUNT * Math.PI * 2;
        const targetR = st.targetRadiusAtAngle(theta, this.baseScale, 0);
        if (counts[s] > 0) {
          const meanR = sums[s] / counts[s];
          this.sectorMeanRadii[s] = meanR;
          const err = Math.abs(meanR - targetR) / (this.baseScale * 0.32);
          this.sectorScores[s] = Math.max(0, 1 - err);
          if (counts[s] >= 4) coveredSectors++;
        } else {
          this.sectorMeanRadii[s] = targetR * 0.5;
          this.sectorScores[s] = 0;
        }
      }
      const avgParticleFit = totalAlignment / this.particles.length;
      const coverageRatio = coveredSectors / SECTOR_COUNT;
      const rawRes = (avgParticleFit * 0.78 + coverageRatio * 0.22) * 100;
      this.resonance = this.resonance * 0.86 + Math.min(100, rawRes * 1.12) * 0.14;
    }
    spawnSpectrumOrb() {
      const theta = Math.random() * Math.PI * 2;
      const r = this.baseScale * (0.48 + Math.random() * 0.45);
      const roll = Math.random();
      const element = roll < 0.46 ? "oiii" : roll < 0.86 ? "halpha" : "nsii";
      const meta = element === "oiii" ? { wavelength: "500.7 nm", label: "[O III]" } : element === "halpha" ? { wavelength: "656.3 nm", label: "H\u03B1" } : { wavelength: "658.4 nm", label: "[N II]" };
      this.orbs.push({
        id: this.nextEntityId++,
        x: this.cx + Math.cos(theta) * r,
        y: this.cy + Math.sin(theta) * r,
        vx: -Math.sin(theta) * 14,
        vy: Math.cos(theta) * 14,
        element,
        wavelength: meta.wavelength,
        label: meta.label,
        radius: 17,
        pulse: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 16
      });
    }
    updateOrbs(dt) {
      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const orb = this.orbs[i];
        orb.life += dt;
        orb.pulse += dt * 3.2;
        const dx = orb.x - this.cx;
        const dy = orb.y - this.cy;
        const r = Math.hypot(dx, dy) || 1;
        orb.vx += -dy / r * 4 * dt;
        orb.vy += dx / r * 4 * dt;
        orb.vx *= 0.985;
        orb.vy *= 0.985;
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        if (orb.life >= orb.maxLife) {
          this.orbs.splice(i, 1);
        }
      }
    }
    spawnSolarFlare() {
      this.callbacks.onConceptTrigger("solar_flare");
      this.callbacks.onPlaySfx("flare");
      this.flares.push({
        id: this.nextEntityId++,
        angle: Math.random() * Math.PI * 2,
        width: 0.52,
        timer: 0,
        warningDuration: 2.3,
        activeDuration: 1.4,
        state: "warning",
        deflected: false
      });
    }
    updateFlares(dt) {
      for (let i = this.flares.length - 1; i >= 0; i--) {
        const f = this.flares[i];
        f.timer += dt;
        if (f.deflected) {
          if (f.timer > 0.35) this.flares.splice(i, 1);
          continue;
        }
        if (f.state === "warning" && f.timer >= f.warningDuration) {
          f.state = "active";
          f.timer = 0;
        } else if (f.state === "active" && f.timer >= f.activeDuration) {
          this.flares.splice(i, 1);
        }
      }
    }
    spawnGravityEddy() {
      this.callbacks.onConceptTrigger("gravity_eddy");
      const theta = Math.random() * Math.PI * 2;
      const dist = this.baseScale * 1.15;
      const tx = this.cx + Math.cos(theta + 1.8) * this.baseScale * 0.5;
      const ty = this.cy + Math.sin(theta + 1.8) * this.baseScale * 0.5;
      const sx = this.cx + Math.cos(theta) * dist;
      const sy = this.cy + Math.sin(theta) * dist;
      const len = Math.hypot(tx - sx, ty - sy) || 1;
      this.eddies.push({
        id: this.nextEntityId++,
        x: sx,
        y: sy,
        vx: (tx - sx) / len * 24,
        vy: (ty - sy) / len * 24,
        radius: 44,
        strength: 120,
        spin: Math.random() < 0.5 ? 1 : -1,
        life: 0,
        maxLife: 11
      });
    }
    updateEddies(dt) {
      for (let i = this.eddies.length - 1; i >= 0; i--) {
        const e = this.eddies[i];
        e.life += dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.life >= e.maxLife) {
          this.eddies.splice(i, 1);
        }
      }
    }
    updateMagneticStorm(dt) {
      if (this.storm.state === "calm") {
        this.storm.cooldown -= dt;
        if (this.storm.cooldown <= 0) {
          this.storm.state = "warning";
          this.storm.timer = 0;
          this.callbacks.onConceptTrigger("magnetic_storm");
          this.callbacks.onPlaySfx("storm");
        }
      } else if (this.storm.state === "warning") {
        this.storm.timer += dt;
        if (this.storm.timer >= this.storm.warningDuration) {
          this.storm.state = "active";
          this.storm.timer = 0;
        }
      } else if (this.storm.state === "active") {
        this.storm.timer += dt;
        if (this.storm.timer >= this.storm.activeDuration) {
          this.storm.state = "calm";
          this.storm.cooldown = 12.5;
          this.storm.timer = 0;
        }
      }
    }
    updateCompanionPos() {
      const r = this.baseScale * this.companion.orbitRadius;
      this.companion.x = this.cx + Math.cos(this.companion.angle) * r;
      this.companion.y = this.cy + Math.sin(this.companion.angle) * r;
    }
  };
  function normalizeAngle(a) {
    let res = a;
    while (res > Math.PI) res -= Math.PI * 2;
    while (res < -Math.PI) res += Math.PI * 2;
    return res;
  }

  // src/ui.ts
  var FILTER_LABELS = {
    all: "Filter: ALL",
    oiii: "Filter: O III (Teal)",
    halpha: "Filter: H\u03B1 (Red)",
    nsii: "Filter: N II (Violet)"
  };
  var NebulaUI = class {
    sim;
    cb;
    seenConcepts = /* @__PURE__ */ new Set();
    conceptQueue = [];
    activeModal = "none";
    // Cached DOM refs
    titleOverlay = document.getElementById("title-overlay");
    uiLayer = document.getElementById("ui-layer");
    titleControlHint = document.getElementById("title-control-hint");
    stageBadge = document.getElementById("hud-stage-badge");
    stageTitle = document.getElementById("hud-stage-title");
    scoreEl = document.getElementById("hud-score");
    resVal = document.getElementById("hud-resonance-val");
    resFill = document.getElementById("hud-resonance-fill");
    resTarget = document.getElementById("hud-resonance-target");
    energyEl = document.getElementById("hud-energy");
    oiiiEl = document.getElementById("hud-oiii");
    halphaEl = document.getElementById("hud-halpha");
    nsiiEl = document.getElementById("hud-nsii");
    alertBanner = document.getElementById("alert-banner");
    btnMute = document.getElementById("btn-mute");
    upgradeBadge = document.getElementById("upgrade-badge");
    btnCompanion = document.getElementById("btn-companion");
    btnFilter = document.getElementById("btn-filter");
    btnVectors = document.getElementById("btn-vectors");
    brushButtons = Array.from(
      document.querySelectorAll("#brush-dock .tool-btn")
    );
    // Tutorial
    tutorialCard = document.getElementById("tutorial-card");
    tutStepLabel = document.getElementById("tut-step-label");
    tutTitle = document.getElementById("tut-title");
    tutBody = document.getElementById("tut-body");
    tutProgress = document.getElementById("tut-progress");
    btnTutNext = document.getElementById("btn-tut-next");
    // Concept Modal
    conceptModal = document.getElementById("concept-modal");
    conceptKicker = document.getElementById("concept-kicker");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptRealWorld = document.getElementById("concept-realworld");
    // Upgrade Modal
    upgradeModal = document.getElementById("upgrade-modal");
    upgradeList = document.getElementById("upgrade-list");
    // Stage Clear Modal
    stageModal = document.getElementById("stage-modal");
    stageModalKicker = document.getElementById("stage-modal-kicker");
    stageModalTitle = document.getElementById("stage-modal-title");
    stageModalBody = document.getElementById("stage-modal-body");
    stageModalFact = document.getElementById("stage-modal-fact");
    btnStageNext = document.getElementById("btn-stage-next");
    constructor(sim, cb) {
      this.sim = sim;
      this.cb = cb;
      this.bindEvents();
      this.updatePointerCopy();
    }
    updatePointerCopy() {
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
      this.titleControlHint.textContent = isTouch ? "Swipe & drag to sculpt stellar winds \u2022 Tap glowing spectra \u2022 Deflect flares" : "Click & drag to sweep magnetic winds \u2022 Collect spectra \u2022 Deflect solar flares";
    }
    bindEvents() {
      document.getElementById("btn-start").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.cb.onStartGame(false);
      });
      document.getElementById("btn-quick-play").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.cb.onStartGame(true);
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.btnMute.textContent = muted ? "MUTED" : "SFX";
      });
      document.getElementById("btn-upgrades").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.openUpgradeModal();
      });
      document.getElementById("btn-upgrade-close").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.closeModals();
      });
      document.getElementById("btn-codex").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.showConcept("white_dwarf", true);
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.dismissConceptModal();
      });
      for (const btn of this.brushButtons) {
        btn.addEventListener("click", () => {
          const brush = btn.dataset.brush;
          if (!this.sim.unlockedBrushes.has(brush)) {
            this.cb.onPlayClick();
            this.openUpgradeModal();
            return;
          }
          this.cb.onPlayClick();
          this.cb.onSelectBrush(brush);
          this.syncHUD();
        });
      }
      this.btnCompanion.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.cb.onToggleCompanion();
        this.syncHUD();
      });
      this.btnFilter.addEventListener("click", () => {
        this.cb.onPlayClick();
        if (!this.sim.unlockedTools.has("emission_filter")) {
          this.openUpgradeModal();
          return;
        }
        this.cb.onCycleFilter();
        this.syncHUD();
      });
      this.btnVectors.addEventListener("click", () => {
        this.cb.onPlayClick();
        if (!this.sim.unlockedTools.has("vector_mapper")) {
          this.openUpgradeModal();
          return;
        }
        this.cb.onToggleVectors();
        this.syncHUD();
      });
      this.btnTutNext.addEventListener("click", () => {
        this.cb.onPlayClick();
        this.advanceTutorial();
      });
      document.getElementById("btn-tut-skip").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.sim.tutorialStep = -1;
        this.tutorialCard.classList.add("hidden");
      });
      document.getElementById("btn-stage-next").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.closeModals();
        this.cb.onNextStage();
      });
      document.getElementById("btn-stage-replay").addEventListener("click", () => {
        this.cb.onPlayClick();
        this.closeModals();
        this.cb.onFreeSculpt();
      });
    }
    showGameplay(startTutorial) {
      this.titleOverlay.classList.add("hidden");
      this.uiLayer.classList.remove("hidden");
      if (startTutorial) {
        this.sim.tutorialStep = 0;
        this.renderTutorialCard();
        this.tutorialCard.classList.remove("hidden");
      } else {
        this.sim.tutorialStep = -1;
        this.tutorialCard.classList.add("hidden");
      }
      this.syncHUD();
    }
    setMutedLabel(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX";
    }
    renderTutorialCard() {
      const step = this.sim.tutorialStep;
      if (step < 0 || step >= TUTORIAL_STEPS.length) {
        this.tutorialCard.classList.add("hidden");
        return;
      }
      const data = TUTORIAL_STEPS[step];
      this.tutStepLabel.textContent = `INTERACTIVE TUTORIAL ${step + 1} / ${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = data.title;
      this.tutBody.textContent = data.body;
      this.tutProgress.textContent = data.goalText;
      this.btnTutNext.textContent = step === TUTORIAL_STEPS.length - 1 ? "Finish Guide" : "Next";
    }
    advanceTutorial() {
      if (this.sim.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.sim.tutorialStep += 1;
        this.renderTutorialCard();
      } else {
        this.sim.tutorialStep = -1;
        this.tutorialCard.classList.add("hidden");
        this.showConcept("white_dwarf", false);
      }
    }
    updateTutorialProgress() {
      const step = this.sim.tutorialStep;
      if (step < 0) return;
      if (step === 0 && this.sim.tutorialHasSwept) {
        this.tutProgress.textContent = "Nice sweep! Click Next to continue.";
        this.tutProgress.style.color = "#00f5d4";
      } else if (step === 1 && this.sim.resonance >= 55) {
        this.tutProgress.textContent = "Resonance climbing! Click Next.";
        this.tutProgress.style.color = "#00f5d4";
      } else if (step === 2 && this.sim.tutorialCollectedOrb) {
        this.tutProgress.textContent = "Spectrum collected! Ready to sculpt.";
        this.tutProgress.style.color = "#00f5d4";
      }
    }
    showConcept(conceptId, force = false) {
      const def = CONCEPTS[conceptId];
      if (!def) return;
      if (!force && this.seenConcepts.has(conceptId)) return;
      this.seenConcepts.add(conceptId);
      if (this.activeModal !== "none") {
        if (!this.conceptQueue.includes(conceptId)) {
          this.conceptQueue.push(conceptId);
        }
        return;
      }
      this.activeModal = "concept";
      this.conceptKicker.textContent = def.kicker;
      this.conceptTitle.textContent = def.title;
      this.conceptBody.textContent = def.body;
      this.conceptRealWorld.textContent = def.realWorld;
      this.conceptModal.classList.remove("hidden");
      this.cb.onModalPauseChange(true);
    }
    dismissConceptModal() {
      this.conceptModal.classList.add("hidden");
      this.activeModal = "none";
      if (this.conceptQueue.length > 0) {
        const nextId = this.conceptQueue.shift();
        this.showConcept(nextId, true);
      } else {
        this.cb.onModalPauseChange(false);
      }
    }
    openUpgradeModal() {
      this.activeModal = "upgrade";
      this.renderUpgradeList();
      this.upgradeModal.classList.remove("hidden");
      this.cb.onModalPauseChange(true);
    }
    renderUpgradeList() {
      this.upgradeList.innerHTML = "";
      for (const up of UPGRADES) {
        const unlocked = up.kind === "brush" ? this.sim.unlockedBrushes.has(up.id) : this.sim.unlockedTools.has(up.id);
        const canAfford = this.canAffordUpgrade(up);
        const row = document.createElement("div");
        row.className = `upgrade-item${unlocked ? " unlocked" : ""}`;
        const info = document.createElement("div");
        info.className = "upgrade-info";
        const costParts = [`${up.energyCost} Energy`];
        if (up.oiiiCost > 0) costParts.push(`${up.oiiiCost} O III`);
        if (up.halphaCost > 0) costParts.push(`${up.halphaCost} H\u03B1`);
        if (up.nsiiCost > 0) costParts.push(`${up.nsiiCost} N II`);
        info.innerHTML = `
        <h4>${up.name}</h4>
        <p>${up.description}</p>
        <div class="upgrade-cost">${unlocked ? "UNLOCKED" : `Cost: ${costParts.join(" \u2022 ")}`}</div>
      `;
        const actionBtn = document.createElement("button");
        actionBtn.className = unlocked ? "btn-secondary" : canAfford ? "btn-primary" : "btn-secondary";
        actionBtn.style.minHeight = "40px";
        actionBtn.style.padding = "8px 14px";
        actionBtn.style.fontSize = "12px";
        actionBtn.textContent = unlocked ? "Ready" : canAfford ? "Unlock" : "Need More";
        actionBtn.disabled = unlocked || !canAfford;
        if (!unlocked && canAfford) {
          actionBtn.addEventListener("click", () => {
            if (this.cb.onPurchaseUpgrade(up)) {
              this.renderUpgradeList();
              this.syncHUD();
            }
          });
        }
        row.appendChild(info);
        row.appendChild(actionBtn);
        this.upgradeList.appendChild(row);
      }
    }
    showStageComplete(stage, resonancePct) {
      this.activeModal = "stage";
      const isLast = stage.index >= STAGES.length - 1;
      this.stageModalKicker.textContent = isLast ? "COSMIC MASTERPIECE" : "NEBULA MASTERED";
      this.stageModalTitle.textContent = `${stage.name} (${stage.catalogName}) Sculpted!`;
      this.stageModalBody.textContent = isLast ? `Incredible! You achieved ${resonancePct}% Resonance Mastery across all four Planetary Nebula morphologies and earned +${stage.rewardEnergy} Stellar Energy.` : `You reached ${resonancePct}% Resonance Mastery and earned +${stage.rewardEnergy} Stellar Energy! Ready to sculpt the next cosmic shroud?`;
      this.stageModalFact.textContent = stage.realWorldFact;
      this.btnStageNext.textContent = isLast ? "Restart Tour" : "Next Nebula";
      this.stageModal.classList.remove("hidden");
      this.cb.onModalPauseChange(true);
    }
    closeModals() {
      this.conceptModal.classList.add("hidden");
      this.upgradeModal.classList.add("hidden");
      this.stageModal.classList.add("hidden");
      this.activeModal = "none";
      this.cb.onModalPauseChange(false);
    }
    canAffordUpgrade(up) {
      return this.sim.energy >= up.energyCost && this.sim.spectra.oiii >= up.oiiiCost && this.sim.spectra.halpha >= up.halphaCost && this.sim.spectra.nsii >= up.nsiiCost;
    }
    syncHUD() {
      const st = this.sim.stage;
      const res = Math.round(this.sim.resonance);
      this.stageBadge.textContent = `STAGE ${st.index + 1} / ${STAGES.length}`;
      this.stageTitle.textContent = `${st.name} (${st.catalogName})`;
      this.scoreEl.textContent = `${this.sim.score} PTS`;
      this.resVal.textContent = `${res}% / ${st.targetResonance}%`;
      this.resFill.style.width = `${Math.max(0, Math.min(100, res))}%`;
      this.resTarget.style.left = `${st.targetResonance}%`;
      this.energyEl.textContent = String(Math.floor(this.sim.energy));
      this.oiiiEl.textContent = String(this.sim.spectra.oiii);
      this.halphaEl.textContent = String(this.sim.spectra.halpha);
      this.nsiiEl.textContent = String(this.sim.spectra.nsii);
      const anyAffordable = UPGRADES.some((u) => {
        const unlocked = u.kind === "brush" ? this.sim.unlockedBrushes.has(u.id) : this.sim.unlockedTools.has(u.id);
        return !unlocked && this.canAffordUpgrade(u);
      });
      this.upgradeBadge.classList.toggle("hidden", !anyAffordable);
      for (const btn of this.brushButtons) {
        const brush = btn.dataset.brush;
        const unlocked = this.sim.unlockedBrushes.has(brush);
        btn.classList.toggle("locked", !unlocked);
        btn.classList.toggle("active", unlocked && this.sim.activeBrush === brush);
      }
      this.btnCompanion.textContent = this.sim.companion.enabled ? "Companion: ON" : "Companion: OFF";
      this.btnCompanion.classList.toggle("active-magenta", this.sim.companion.enabled);
      const filterUnlocked = this.sim.unlockedTools.has("emission_filter");
      this.btnFilter.classList.toggle("locked", !filterUnlocked);
      this.btnFilter.classList.toggle("active", filterUnlocked && this.sim.filterMode !== "all");
      this.btnFilter.textContent = filterUnlocked ? FILTER_LABELS[this.sim.filterMode] : "Filter (Lock)";
      const vecUnlocked = this.sim.unlockedTools.has("vector_mapper");
      this.btnVectors.classList.toggle("locked", !vecUnlocked);
      this.btnVectors.classList.toggle("active", vecUnlocked && this.sim.showVectors);
      this.btnVectors.textContent = vecUnlocked ? this.sim.showVectors ? "Vectors: ON" : "Vectors: OFF" : "Vectors (Lock)";
      if (this.sim.storm.state === "active") {
        this.alertBanner.textContent = "FLUX SURGE ACTIVE \u2014 SWEEP CONTROLS INVERTED!";
        this.alertBanner.classList.remove("hidden");
      } else if (this.sim.storm.state === "warning") {
        this.alertBanner.textContent = "MAGNETIC STORM INCOMING \u2014 BRACE FOR FLUX SURGE";
        this.alertBanner.classList.remove("hidden");
      } else if (this.sim.flares.some((f) => !f.deflected)) {
        this.alertBanner.textContent = "SOLAR FLARE CHARGING \u2014 SWEEP CONE TO DEFLECT!";
        this.alertBanner.classList.remove("hidden");
      } else {
        this.alertBanner.classList.add("hidden");
      }
      this.updateTutorialProgress();
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    unlockedBrushes: ["sweep"],
    unlockedTools: [],
    completedStages: [],
    seenConcepts: []
  };
  var FILTER_ORDER = ["all", "oiii", "halpha", "nsii"];
  var NebulaSculptorApp = class {
    canvas;
    sim;
    renderer;
    audio;
    ui;
    rafId = 0;
    lastTimestamp = 0;
    hudSyncTimer = 0;
    dragging = false;
    lastPointerX = 0;
    lastPointerY = 0;
    highScore = 0;
    completedStages = /* @__PURE__ */ new Set();
    gamepadCursor = { x: 0, y: 0, initialized: false };
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.audio = new NebulaAudio();
      this.renderer = new NebulaRenderer(this.canvas);
      this.sim = new NebulaSimulation({
        onConceptTrigger: (id) => this.ui.showConcept(id, false),
        onStageClear: (stage, res) => {
          this.completedStages.add(stage.id);
          this.highScore = Math.max(this.highScore, this.sim.score);
          void this.persistSave();
          this.ui.showStageComplete(stage, res);
        },
        onPlaySfx: (kind) => {
          if (kind === "sweep") this.audio.playSweep(this.sim.storm.state === "active");
          else if (kind === "collect") this.audio.playCollect(1 + Math.random() * 0.12);
          else if (kind === "resonance") this.audio.playResonance();
          else if (kind === "flare") this.audio.playFlareWarn();
          else if (kind === "storm") this.audio.playStorm();
          else if (kind === "clear") this.audio.playStageClear();
        }
      });
      this.ui = new NebulaUI(this.sim, {
        onStartGame: (skipTutorial) => this.startGame(skipTutorial),
        onSelectBrush: (brush) => {
          this.sim.activeBrush = brush;
        },
        onToggleCompanion: () => {
          this.sim.companion.enabled = !this.sim.companion.enabled;
          if (this.sim.companion.enabled) {
            this.ui.showConcept("companion_star", false);
          }
        },
        onCycleFilter: () => {
          const idx = FILTER_ORDER.indexOf(this.sim.filterMode);
          this.sim.filterMode = FILTER_ORDER[(idx + 1) % FILTER_ORDER.length];
          this.ui.showConcept("emission_filter", false);
        },
        onToggleVectors: () => {
          this.sim.showVectors = !this.sim.showVectors;
        },
        onToggleMute: () => this.audio.toggleMute(),
        onPurchaseUpgrade: (up) => this.purchaseUpgrade(up),
        onNextStage: () => {
          const nextIdx = (this.sim.stageIndex + 1) % STAGES.length;
          this.sim.loadStage(nextIdx, true);
          this.ui.syncHUD();
        },
        onFreeSculpt: () => {
          this.sim.freeSculptMode = true;
        },
        onModalPauseChange: (paused) => {
          this.sim.paused = paused;
        },
        onPlayClick: () => {
          this.audio.unlockAndStart();
          this.audio.playClick();
        }
      });
      this.handleResize();
      this.bindInputs();
      this.registerWindowHandle();
      void this.hydrateSave();
      this.ui.setMutedLabel(this.audio.isMuted());
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    async hydrateSave() {
      try {
        const saved = await loadState("nebula_sculptor_save", DEFAULT_SAVE);
        if (saved && typeof saved === "object") {
          this.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
          if (Array.isArray(saved.unlockedBrushes)) {
            for (const b of saved.unlockedBrushes) this.sim.unlockedBrushes.add(b);
          }
          if (Array.isArray(saved.unlockedTools)) {
            for (const t of saved.unlockedTools) this.sim.unlockedTools.add(t);
          }
          if (Array.isArray(saved.completedStages)) {
            for (const s of saved.completedStages) this.completedStages.add(s);
          }
          if (Array.isArray(saved.seenConcepts)) {
            for (const c of saved.seenConcepts) this.ui.seenConcepts.add(c);
          }
        }
      } catch {
      }
      registerAutoSave(() => this.buildSaveSnapshot(), {
        intervalMs: 12e3,
        key: "nebula_sculptor_save"
      });
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        highScore: Math.max(this.highScore, this.sim.score),
        unlockedBrushes: Array.from(this.sim.unlockedBrushes),
        unlockedTools: Array.from(this.sim.unlockedTools),
        completedStages: Array.from(this.completedStages),
        seenConcepts: Array.from(this.ui.seenConcepts)
      };
    }
    async persistSave() {
      try {
        await saveState("nebula_sculptor_save", this.buildSaveSnapshot());
      } catch {
      }
    }
    startGame(skipTutorial) {
      this.audio.unlockAndStart();
      this.sim.screen = "playing";
      this.sim.paused = false;
      this.sim.loadStage(0, true);
      this.ui.showGameplay(!skipTutorial);
    }
    purchaseUpgrade(up) {
      if (this.sim.energy < up.energyCost || this.sim.spectra.oiii < up.oiiiCost || this.sim.spectra.halpha < up.halphaCost || this.sim.spectra.nsii < up.nsiiCost) {
        return false;
      }
      this.sim.energy -= up.energyCost;
      this.sim.spectra.oiii -= up.oiiiCost;
      this.sim.spectra.halpha -= up.halphaCost;
      this.sim.spectra.nsii -= up.nsiiCost;
      if (up.kind === "brush") {
        this.sim.unlockedBrushes.add(up.id);
        this.sim.activeBrush = up.id;
      } else {
        const toolId = up.id;
        this.sim.unlockedTools.add(toolId);
        if (toolId === "vector_mapper") {
          this.sim.showVectors = true;
        } else if (toolId === "emission_filter") {
          this.sim.filterMode = "oiii";
          this.ui.showConcept("emission_filter", false);
        }
      }
      this.audio.playUpgrade();
      void this.persistSave();
      return true;
    }
    handleResize = () => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      this.renderer.resize(w, h);
      this.sim.resize(w, h);
    };
    bindInputs() {
      window.addEventListener("resize", this.handleResize);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.audio.suspend();
        } else {
          this.audio.resume();
          this.lastTimestamp = performance.now();
        }
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        this.audio.unlockAndStart();
        if (this.sim.screen !== "playing" || this.sim.paused) return;
        this.dragging = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.canvas.setPointerCapture?.(e.pointerId);
        this.sim.tapAt(e.clientX, e.clientY);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.dragging || this.sim.screen !== "playing" || this.sim.paused) return;
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.sim.applySweep(e.clientX, e.clientY, dx, dy);
      });
      const endDrag = () => {
        this.dragging = false;
        this.sim.pointer.active = false;
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
      this.canvas.addEventListener("pointerleave", endDrag);
      window.addEventListener("keydown", (e) => {
        if (this.sim.screen !== "playing") return;
        const key = e.key.toLowerCase();
        if (key === "1" && this.sim.unlockedBrushes.has("sweep")) {
          this.sim.activeBrush = "sweep";
          this.ui.syncHUD();
        } else if (key === "2" && this.sim.unlockedBrushes.has("dipole")) {
          this.sim.activeBrush = "dipole";
          this.ui.syncHUD();
        } else if (key === "3" && this.sim.unlockedBrushes.has("toroidal")) {
          this.sim.activeBrush = "toroidal";
          this.ui.syncHUD();
        } else if (key === "4" && this.sim.unlockedBrushes.has("stabilizer")) {
          this.sim.activeBrush = "stabilizer";
          this.ui.syncHUD();
        } else if (key === "c") {
          this.sim.companion.enabled = !this.sim.companion.enabled;
          this.ui.syncHUD();
        } else if (key === "f" && this.sim.unlockedTools.has("emission_filter")) {
          const idx = FILTER_ORDER.indexOf(this.sim.filterMode);
          this.sim.filterMode = FILTER_ORDER[(idx + 1) % FILTER_ORDER.length];
          this.ui.syncHUD();
        } else if (key === "v" && this.sim.unlockedTools.has("vector_mapper")) {
          this.sim.showVectors = !this.sim.showVectors;
          this.ui.syncHUD();
        } else if (key === "m") {
          const muted = this.audio.toggleMute();
          this.ui.setMutedLabel(muted);
        } else if (key === "escape") {
          this.ui.closeModals();
        }
      });
    }
    pollGamepad(dt) {
      if (this.sim.screen !== "playing" || this.sim.paused) return;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      if (!this.gamepadCursor.initialized) {
        this.gamepadCursor.x = this.sim.cx;
        this.gamepadCursor.y = this.sim.cy;
        this.gamepadCursor.initialized = true;
      }
      const ax = Math.abs(pad.axes[0] || 0) > 0.16 ? pad.axes[0] : 0;
      const ay = Math.abs(pad.axes[1] || 0) > 0.16 ? pad.axes[1] : 0;
      if (ax !== 0 || ay !== 0) {
        const dx = ax * 360 * dt;
        const dy = ay * 360 * dt;
        this.gamepadCursor.x = Math.max(40, Math.min(this.sim.width - 40, this.gamepadCursor.x + dx));
        this.gamepadCursor.y = Math.max(40, Math.min(this.sim.height - 40, this.gamepadCursor.y + dy));
        this.sim.applySweep(this.gamepadCursor.x, this.gamepadCursor.y, dx, dy);
      }
    }
    loop = (now) => {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTimestamp) / 1e3));
      this.lastTimestamp = now;
      this.pollGamepad(dt);
      this.sim.step(dt);
      this.renderer.render(this.sim);
      this.hudSyncTimer += dt;
      if (this.sim.screen === "playing" && this.hudSyncTimer >= 0.12) {
        this.hudSyncTimer = 0;
        this.ui.syncHUD();
      }
      this.syncWindowHandle();
      this.rafId = requestAnimationFrame(this.loop);
    };
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.sim.screen,
          score: this.sim.score,
          lives: 3,
          stageIndex: this.sim.stageIndex,
          stageName: this.sim.stage.name,
          resonance: Math.round(this.sim.resonance),
          energy: Math.floor(this.sim.energy),
          spectra: { ...this.sim.spectra },
          activeBrush: this.sim.activeBrush,
          companionEnabled: this.sim.companion.enabled,
          filterMode: this.sim.filterMode,
          stormActive: this.sim.storm.state === "active",
          tutorialStep: this.sim.tutorialStep,
          paused: this.sim.paused,
          player: { x: Math.round(this.sim.cx), y: Math.round(this.sim.cy) }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            this.sim.step(1 / 60);
          }
          this.renderer.render(this.sim);
          this.ui.syncHUD();
          this.syncWindowHandle();
        },
        pause: () => {
          this.sim.paused = true;
          this.syncWindowHandle();
        },
        resume: () => {
          this.sim.paused = false;
          this.syncWindowHandle();
        },
        startStage: (index) => {
          this.sim.screen = "playing";
          this.sim.paused = false;
          this.sim.tutorialStep = -1;
          this.ui.showGameplay(false);
          this.sim.loadStage(index, true);
          this.ui.syncHUD();
          this.syncWindowHandle();
        }
      };
    }
    syncWindowHandle() {
      if (!window.game) return;
      const s = window.game.state;
      s.screen = this.sim.screen;
      s.score = this.sim.score;
      s.stageIndex = this.sim.stageIndex;
      s.stageName = this.sim.stage.name;
      s.resonance = Math.round(this.sim.resonance);
      s.energy = Math.floor(this.sim.energy);
      s.spectra = { ...this.sim.spectra };
      s.activeBrush = this.sim.activeBrush;
      s.companionEnabled = this.sim.companion.enabled;
      s.filterMode = this.sim.filterMode;
      s.stormActive = this.sim.storm.state === "active";
      s.tutorialStep = this.sim.tutorialStep;
      s.paused = this.sim.paused;
      s.player = { x: Math.round(this.sim.pointer.x || this.sim.cx), y: Math.round(this.sim.pointer.y || this.sim.cy) };
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
    }
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    new NebulaSculptorApp();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUyA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL25lYnVsYV9hbWJpZW50Lm1wMycsXG4gIHN3ZWVwOiAnYXNzZXRzL2F1ZGlvL3N3ZWVwLndhdicsXG4gIGNvbGxlY3Q6ICdhc3NldHMvYXVkaW8vY29sbGVjdC53YXYnLFxuICByZXNvbmFuY2U6ICdhc3NldHMvYXVkaW8vcmVzb25hbmNlX2NoaW1lLndhdicsXG4gIGZsYXJlOiAnYXNzZXRzL2F1ZGlvL2ZsYXJlX3dhcm4ud2F2JyxcbiAgc3Rvcm06ICdhc3NldHMvYXVkaW8vc3Rvcm1fc3VyZ2Uud2F2JyxcbiAgY2xlYXI6ICdhc3NldHMvYXVkaW8vc3RhZ2VfY2xlYXIud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2JyxcbiAgdXBncmFkZTogJ2Fzc2V0cy9hdWRpby91cGdyYWRlLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgTmVidWxhQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRpbmdQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjQyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICduZWJ1bGFfc2N1bHB0b3JfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA3MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGluZ1Byb21pc2UpIHtcbiAgICAgIHRoaXMubG9hZGluZ1Byb21pc2UgPSB0aGlzLm1nclxuICAgICAgICAubG9hZChUUkFDS1MpXG4gICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC40MiwgZmFkZU1zOiAxMjAwIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfSlcbiAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAvLyBHcmFjZWZ1bCBmYWxsYmFjayBpZiBhdWRpbyBkZWNvZGUgZmFpbHMgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5sb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjQyLCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHN1c3BlbmQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWdyLmNvbnRleHQgJiYgdGhpcy5tZ3IuY29udGV4dC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICB2b2lkIHRoaXMubWdyLmNvbnRleHQuc3VzcGVuZCgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzdW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1nci5jb250ZXh0ICYmIHRoaXMubWdyLmNvbnRleHQuc3RhdGUgPT09ICdzdXNwZW5kZWQnICYmICF0aGlzLm1nci5pc011dGVkKCkpIHtcbiAgICAgIHZvaWQgdGhpcy5tZ3IuY29udGV4dC5yZXN1bWUoKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTd2VlcChpbnZlcnRlZCA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3N3ZWVwJywge1xuICAgICAgdm9sdW1lOiAwLjI4LFxuICAgICAgcmF0ZTogaW52ZXJ0ZWQgPyAwLjc4IDogMS4wMixcbiAgICAgIGppdHRlcjogMC4wOCxcbiAgICAgIG1pbkdhcE1zOiAyMjAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNvbGxlY3QocGl0Y2ggPSAxLjApOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY29sbGVjdCcsIHsgdm9sdW1lOiAwLjU4LCByYXRlOiBwaXRjaCwgaml0dGVyOiAwLjA0LCBtaW5HYXBNczogODAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVJlc29uYW5jZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeCgncmVzb25hbmNlJywgeyB2b2x1bWU6IDAuNSwgcmF0ZTogMS4wLCBtaW5HYXBNczogMTIwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RmxhcmVXYXJuKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdmbGFyZScsIHsgdm9sdW1lOiAwLjU1LCBtaW5HYXBNczogOTAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdG9ybSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc3Rvcm0nLCB7IHZvbHVtZTogMC42MiwgbWluR2FwTXM6IDE1MDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN0YWdlQ2xlYXIoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2NsZWFyJywgeyB2b2x1bWU6IDAuNzIsIG1pbkdhcE1zOiAxMDAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjAzLCBtaW5HYXBNczogNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVwZ3JhZGUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3VwZ3JhZGUnLCB7IHZvbHVtZTogMC42NSwgbWluR2FwTXM6IDIwMCB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENvbmNlcHREZWZpbml0aW9uLCBTdGFnZUNvbmZpZywgVXBncmFkZURlZmluaXRpb24gfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNUQUdFUzogU3RhZ2VDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAncmluZycsXG4gICAgaW5kZXg6IDAsXG4gICAgbmFtZTogJ1JpbmcgTmVidWxhJyxcbiAgICBjYXRhbG9nTmFtZTogJ001NycsXG4gICAgbW9ycGhvbG9neTogJ1NwaGVyaWNhbCBTaGVsbCcsXG4gICAgdGFyZ2V0UmVzb25hbmNlOiA3NCxcbiAgICBob2xkRHVyYXRpb246IDIuMixcbiAgICBoYXNDb21wYW5pb25IaW50OiBmYWxzZSxcbiAgICBoYXNGbGFyZXM6IGZhbHNlLFxuICAgIGhhc0VkZGllczogZmFsc2UsXG4gICAgaGFzU3Rvcm1zOiBmYWxzZSxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0dlbnRseSBzd2VlcCB0aGUgZXhwYW5kaW5nIHN0ZWxsYXIgd2luZHMgaW50byBhIGJhbGFuY2VkLCBsdW1pbm91cyByaW5nIGFyb3VuZCB0aGUgV2hpdGUgRHdhcmYgY29yZS4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnTG9jYXRlZCAyLDUwMCBsaWdodC15ZWFycyBhd2F5IGluIEx5cmEsIHRoZSBSaW5nIE5lYnVsYSBpcyBhY3R1YWxseSBhIGJhcnJlbC1zaGFwZWQgY2xvdWQgb2YgZ2xvd2luZyBnYXMgc2VlbiBhbG1vc3Qgc3RyYWlnaHQgZG93biBpdHMgY2VudGVyXHUyMDE0Z2l2aW5nIHVzIGEgcHJldmlldyBvZiBvdXIgb3duIFN1biA1IGJpbGxpb24geWVhcnMgZnJvbSBub3chJyxcbiAgICByZXdhcmRFbmVyZ3k6IDUwLFxuICAgIHRhcmdldFJhZGl1c0F0QW5nbGU6ICh0aGV0YTogbnVtYmVyLCBiYXNlU2NhbGU6IG51bWJlciwgbGF5ZXJPZmZzZXQgPSAwKSA9PiB7XG4gICAgICBjb25zdCBzbGlnaHRPdmFsID0gMSArIDAuMDggKiBNYXRoLmNvcygyICogdGhldGEpO1xuICAgICAgcmV0dXJuIGJhc2VTY2FsZSAqICgwLjc2ICsgbGF5ZXJPZmZzZXQgKiAwLjEyKSAqIHNsaWdodE92YWw7XG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaG91cmdsYXNzJyxcbiAgICBpbmRleDogMSxcbiAgICBuYW1lOiAnSG91cmdsYXNzIE5lYnVsYScsXG4gICAgY2F0YWxvZ05hbWU6ICdNeUNuIDE4JyxcbiAgICBtb3JwaG9sb2d5OiAnQmlwb2xhciBIb3VyZ2xhc3MnLFxuICAgIHRhcmdldFJlc29uYW5jZTogNzIsXG4gICAgaG9sZER1cmF0aW9uOiAyLjUsXG4gICAgaGFzQ29tcGFuaW9uSGludDogdHJ1ZSxcbiAgICBoYXNGbGFyZXM6IHRydWUsXG4gICAgaGFzRWRkaWVzOiBmYWxzZSxcbiAgICBoYXNTdG9ybXM6IGZhbHNlLFxuICAgIHN1bW1hcnk6XG4gICAgICAnUGluY2ggdGhlIGhvcml6b250YWwgZXF1YXRvciBpbndhcmQgYW5kIGV4cGFuZCB0aGUgdG9wIGFuZCBib3R0b20gbG9iZXMhIFRyeSB0b2dnbGluZyB0aGUgQ29tcGFuaW9uIFN0YXIgdG8gaGVscCBmdW5uZWwgdGhlIGdhcy4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnQXN0cm9ub21lcnMgYmVsaWV2ZSB0aGUgRW5ncmF2ZWQgSG91cmdsYXNzIE5lYnVsYSBnZXRzIGl0cyBwaW5jaGVkIHdhaXN0IGJlY2F1c2UgYSBkZW5zZSByaW5nIG9mIGR1c3QgYXJvdW5kIHRoZSBzdGFyXHUyMDE5cyBlcXVhdG9yXHUyMDE0b2Z0ZW4gc2hhcGVkIGJ5IGFuIG9yYml0aW5nIGNvbXBhbmlvbiBzdGFyXHUyMDE0Zm9yY2VzIGZhc3Qgc3RlbGxhciB3aW5kcyBvdXQgdGhlIG5vcnRoIGFuZCBzb3V0aCBwb2xlcy4nLFxuICAgIHJld2FyZEVuZXJneTogNzUsXG4gICAgdGFyZ2V0UmFkaXVzQXRBbmdsZTogKHRoZXRhOiBudW1iZXIsIGJhc2VTY2FsZTogbnVtYmVyLCBsYXllck9mZnNldCA9IDApID0+IHtcbiAgICAgIC8vIFBvbGFyIGF4aXMgdmVydGljYWwgKHNpbl4yIGxhcmdlIGF0IHRvcC9ib3R0b20sIHNtYWxsIGF0IGxlZnQvcmlnaHQgd2Fpc3QpXG4gICAgICBjb25zdCBzaW4yID0gTWF0aC5zaW4odGhldGEpICogTWF0aC5zaW4odGhldGEpO1xuICAgICAgY29uc3Qgc2hhcGUgPSAwLjM0ICsgMC42OCAqIE1hdGgucG93KHNpbjIsIDAuODUpO1xuICAgICAgcmV0dXJuIGJhc2VTY2FsZSAqIChzaGFwZSArIGxheWVyT2Zmc2V0ICogMC4wOSk7XG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGVsaXgnLFxuICAgIGluZGV4OiAyLFxuICAgIG5hbWU6ICdIZWxpeCBOZWJ1bGEnLFxuICAgIGNhdGFsb2dOYW1lOiAnTkdDIDcyOTMnLFxuICAgIG1vcnBob2xvZ3k6ICdEb3VibGUtU2hlbGwgRXllJyxcbiAgICB0YXJnZXRSZXNvbmFuY2U6IDc0LFxuICAgIGhvbGREdXJhdGlvbjogMi44LFxuICAgIGhhc0NvbXBhbmlvbkhpbnQ6IGZhbHNlLFxuICAgIGhhc0ZsYXJlczogdHJ1ZSxcbiAgICBoYXNFZGRpZXM6IHRydWUsXG4gICAgaGFzU3Rvcm1zOiBmYWxzZSxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1NjdWxwdCBhIHdpZGUsIGxheWVyZWQgY29zbWljIGV5ZSB3aXRoIGdsb3dpbmcgdGVhbCBPeHlnZW4gaW5zaWRlIGFuZCBjcmltc29uIEh5ZHJvZ2VuIG91dHNpZGUgd2hpbGUgZG9kZ2luZyBSb2d1ZSBHcmF2aXR5IEVkZGllcy4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnT25seSA2NTUgbGlnaHQteWVhcnMgYXdheSwgdGhlIEhlbGl4IE5lYnVsYSBpcyBvbmUgb2YgdGhlIGNsb3Nlc3QgcGxhbmV0YXJ5IG5lYnVsYWUgdG8gRWFydGguIEl0cyBmYW1vdXMgXCJDb3NtaWMgRXllXCIgbG9vayBjb21lcyBmcm9tIGxheWVyZWQgc2hlbGxzIG9mIGdhcyBleHBhbmRpbmcgYXQgb3ZlciAzMCBraWxvbWV0ZXJzIHBlciBzZWNvbmQuJyxcbiAgICByZXdhcmRFbmVyZ3k6IDk1LFxuICAgIHRhcmdldFJhZGl1c0F0QW5nbGU6ICh0aGV0YTogbnVtYmVyLCBiYXNlU2NhbGU6IG51bWJlciwgbGF5ZXJPZmZzZXQgPSAwKSA9PiB7XG4gICAgICBjb25zdCBleWVPdmFsID0gMSArIDAuMTQgKiBNYXRoLmNvcygyICogdGhldGEgLSAwLjM1KTtcbiAgICAgIGNvbnN0IGlubmVyT3V0ZXIgPSBsYXllck9mZnNldCA8IDAgPyAwLjU2IDogbGF5ZXJPZmZzZXQgPiAwID8gMC45NiA6IDAuNzg7XG4gICAgICByZXR1cm4gYmFzZVNjYWxlICogaW5uZXJPdXRlciAqIGV5ZU92YWw7XG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnV0dGVyZmx5JyxcbiAgICBpbmRleDogMyxcbiAgICBuYW1lOiAnQnV0dGVyZmx5IE5lYnVsYScsXG4gICAgY2F0YWxvZ05hbWU6ICdOR0MgNjMwMicsXG4gICAgbW9ycGhvbG9neTogJ0JpcG9sYXIgQnV0dGVyZmx5IFdpbmdzJyxcbiAgICB0YXJnZXRSZXNvbmFuY2U6IDcyLFxuICAgIGhvbGREdXJhdGlvbjogMy4wLFxuICAgIGhhc0NvbXBhbmlvbkhpbnQ6IHRydWUsXG4gICAgaGFzRmxhcmVzOiB0cnVlLFxuICAgIGhhc0VkZGllczogdHJ1ZSxcbiAgICBoYXNTdG9ybXM6IHRydWUsXG4gICAgc3VtbWFyeTpcbiAgICAgICdNYXN0ZXIgdGhlIHVsdGltYXRlIGJpcG9sYXIgYnV0dGVyZmx5IHNocm91ZCEgU3RheSBzaGFycCBkdXJpbmcgTWFnbmV0aWMgU3Rvcm1zXHUyMDE0Rmx1eCBTdXJnZXMgd2lsbCB0ZW1wb3JhcmlseSBpbnZlcnQgeW91ciBzd2VlcCBkaXJlY3Rpb24uJyxcbiAgICByZWFsV29ybGRGYWN0OlxuICAgICAgJ1RoZSBCdXR0ZXJmbHkgTmVidWxhXHUyMDE5cyB3aW5ncyBzcGFuIG1vcmUgdGhhbiAzIGxpZ2h0LXllYXJzIGFjcm9zcyEgSXRzIGhpZGRlbiBjZW50cmFsIFdoaXRlIER3YXJmIGlzIG9uZSBvZiB0aGUgaG90dGVzdCBrbm93biBzdGFycyBpbiBvdXIgZ2FsYXh5LCBzY29yY2hpbmcgYWJvdmUgMjUwLDAwMCBcdTAwQjBDIGFuZCBtYWtpbmcgdGhlIHN1cnJvdW5kaW5nIGdhcyBnbG93IGJyaWxsaWFudGx5LicsXG4gICAgcmV3YXJkRW5lcmd5OiAxNDAsXG4gICAgdGFyZ2V0UmFkaXVzQXRBbmdsZTogKHRoZXRhOiBudW1iZXIsIGJhc2VTY2FsZTogbnVtYmVyLCBsYXllck9mZnNldCA9IDApID0+IHtcbiAgICAgIC8vIFdpZGUgaG9yaXpvbnRhbCBidXR0ZXJmbHkgd2luZ3MgKGNvc14yIGxhcmdlIG9uIGxlZnQvcmlnaHQsIHBpbmNoZWQgdG9wL2JvdHRvbSlcbiAgICAgIGNvbnN0IGNvczIgPSBNYXRoLmNvcyh0aGV0YSkgKiBNYXRoLmNvcyh0aGV0YSk7XG4gICAgICBjb25zdCB3aW5nTm90Y2ggPSAxICsgMC4xNiAqIE1hdGguc2luKDQgKiB0aGV0YSkgKiBNYXRoLnNpbig0ICogdGhldGEpO1xuICAgICAgY29uc3Qgc2hhcGUgPSAoMC4yOCArIDAuODAgKiBNYXRoLnBvdyhjb3MyLCAwLjc1KSkgKiB3aW5nTm90Y2g7XG4gICAgICByZXR1cm4gYmFzZVNjYWxlICogKHNoYXBlICsgbGF5ZXJPZmZzZXQgKiAwLjA4KTtcbiAgICB9LFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFVQR1JBREVTOiBVcGdyYWRlRGVmaW5pdGlvbltdID0gW1xuICB7XG4gICAgaWQ6ICdkaXBvbGUnLFxuICAgIGtpbmQ6ICdicnVzaCcsXG4gICAgbmFtZTogJ0RpcG9sZSBQaW5jaCBCcnVzaCcsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnTWlycm9ycyB5b3VyIG1hZ25ldGljIHN3ZWVwIGFjcm9zcyBib3RoIHNpZGVzIG9mIHRoZSBzdGFyXHUyMDE0cGVyZmVjdCBmb3IgcGluY2hpbmcgaG91cmdsYXNzIHdhaXN0cyBhbmQgc2N1bHB0aW5nIHN5bW1ldHJpY2FsIHdpbmdzLicsXG4gICAgZW5lcmd5Q29zdDogNDUsXG4gICAgb2lpaUNvc3Q6IDIsXG4gICAgaGFscGhhQ29zdDogMCxcbiAgICBuc2lpQ29zdDogMCxcbiAgfSxcbiAge1xuICAgIGlkOiAnZW1pc3Npb25fZmlsdGVyJyxcbiAgICBraW5kOiAndG9vbCcsXG4gICAgbmFtZTogJ0VtaXNzaW9uLUxpbmUgRmlsdGVyJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdTd2l0Y2ggYmV0d2VlbiBGdWxsIFNwZWN0cnVtLCBbTyBJSUldIFRlYWwgT3h5Z2VuICg1MDAuNyBubSksIEhcdTAzQjEgQ3JpbXNvbiBIeWRyb2dlbiAoNjU2LjMgbm0pLCBhbmQgW04gSUldIE91dGVyIFNoZWxsIHZpZXdzLicsXG4gICAgZW5lcmd5Q29zdDogMzUsXG4gICAgb2lpaUNvc3Q6IDEsXG4gICAgaGFscGhhQ29zdDogMSxcbiAgICBuc2lpQ29zdDogMCxcbiAgfSxcbiAge1xuICAgIGlkOiAndmVjdG9yX21hcHBlcicsXG4gICAga2luZDogJ3Rvb2wnLFxuICAgIG5hbWU6ICdNYWduZXRpYyBWZWN0b3IgTWFwcGVyJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdEaXNwbGF5cyBsaXZlIGFzdHJvbm9taWNhbCBmb3JjZSB2ZWN0b3JzIHNob3dpbmcgd2hlcmUgZ2FzIG5lZWRzIHRvIG1vdmUgdG8gbWF0Y2ggdGhlIHRhcmdldCBuZWJ1bGEgYmx1ZXByaW50LicsXG4gICAgZW5lcmd5Q29zdDogNDAsXG4gICAgb2lpaUNvc3Q6IDEsXG4gICAgaGFscGhhQ29zdDogMSxcbiAgICBuc2lpQ29zdDogMCxcbiAgfSxcbiAge1xuICAgIGlkOiAndG9yb2lkYWwnLFxuICAgIGtpbmQ6ICdicnVzaCcsXG4gICAgbmFtZTogJ1Rvcm9pZGFsIFR3aXN0IEJydXNoJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdTd2lybHMgaW9uaXplZCBnYXMgaW50byBzbW9vdGggY2lyY3VsYXIgY3VycmVudHMgYW5kIGNvbmNlbnRyaWMgcmluZ3NcdTIwMTRncmVhdCBmb3IgUmluZyBhbmQgSGVsaXggbmVidWxhZS4nLFxuICAgIGVuZXJneUNvc3Q6IDcwLFxuICAgIG9paWlDb3N0OiAxLFxuICAgIGhhbHBoYUNvc3Q6IDIsXG4gICAgbnNpaUNvc3Q6IDAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0YWJpbGl6ZXInLFxuICAgIGtpbmQ6ICdicnVzaCcsXG4gICAgbmFtZTogJ0hhcm1vbmljIFN0YWJpbGl6ZXInLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0dlbnRseSBndWlkZXMgbmVhcmJ5IGdhcyBzdHJhaWdodCB0b3dhcmQgdGhlIHRhcmdldCBzaGVsbCwgY2FsbXMgUm9ndWUgR3Jhdml0eSBFZGRpZXMsIGFuZCBkZWZsZWN0cyBTb2xhciBGbGFyZXMuJyxcbiAgICBlbmVyZ3lDb3N0OiA5NSxcbiAgICBvaWlpQ29zdDogMixcbiAgICBoYWxwaGFDb3N0OiAyLFxuICAgIG5zaWlDb3N0OiAxLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0RGVmaW5pdGlvbj4gPSB7XG4gIHdoaXRlX2R3YXJmOiB7XG4gICAgaWQ6ICd3aGl0ZV9kd2FyZicsXG4gICAga2lja2VyOiAnU1RFTExBUiBFVk9MVVRJT04nLFxuICAgIHRpdGxlOiAnV2hpdGUgRHdhcmYgJiBQbGFuZXRhcnkgTmVidWxhJyxcbiAgICBib2R5OiAnU3RhcnMgbGlrZSBvdXIgU3VuIGFyZSB0b28gZ2VudGxlIHRvIGV4cGxvZGUgYXMgc3VwZXJub3ZhZS4gSW5zdGVhZCwgYWZ0ZXIgc3dlbGxpbmcgaW50byBhIFJlZCBHaWFudCwgdGhleSBzb2Z0bHkgcHVmZiBhd2F5IHRoZWlyIG91dGVyIGdhcyBsYXllcnMuIFRoZSBleHBvc2VkIGNlbnRlciBpcyBhIFdoaXRlIER3YXJmXHUyMDE0YW4gRWFydGgtc2l6ZWQsIGRpYW1vbmQtZGVuc2UgY29yZSB3aG9zZSBpbnRlbnNlIHVsdHJhdmlvbGV0IGxpZ2h0IG1ha2VzIHRoZSBzdXJyb3VuZGluZyBnYXMgZ2xvdy4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdEZXNwaXRlIHRoZSBuYW1lIFwicGxhbmV0YXJ5IG5lYnVsYSxcIiB0aGVzZSBjbG91ZHMgaGF2ZSBub3RoaW5nIHRvIGRvIHdpdGggcGxhbmV0cyEgRWFybHkgYXN0cm9ub21lcnMgdXNpbmcgc21hbGwgdGVsZXNjb3BlcyBpbiB0aGUgMTcwMHMgdGhvdWdodCB0aGVpciByb3VuZCwgZ3JlZW5pc2ggZGlza3MgbG9va2VkIGxpa2UgZ2FzIGdpYW50IHBsYW5ldHMuJyxcbiAgfSxcbiAgY29tcGFuaW9uX3N0YXI6IHtcbiAgICBpZDogJ2NvbXBhbmlvbl9zdGFyJyxcbiAgICBraWNrZXI6ICdPUkJJVEFMIERZTkFNSUNTJyxcbiAgICB0aXRsZTogJ0NvbXBhbmlvbi1TdGFyIE9yYml0YWwgV2luZHMnLFxuICAgIGJvZHk6ICdXaGVuIGEgZHlpbmcgc3RhciBoYXMgYSBzbWFsbGVyIGNvbXBhbmlvbiBzdGFyIG9yYml0aW5nIG5lYXJieSwgdGhlIGNvbXBhbmlvblx1MjAxOXMgZ3Jhdml0eSBwdWxscyBnYXMgaW50byBhIGRlbnNlIHJpbmcgYXJvdW5kIHRoZSBlcXVhdG9yLiBUaGF0IHJpbmcgYWN0cyBsaWtlIGEgbm96emxlLCBjaGFubmVsaW5nIGZhc3Qgc3RlbGxhciB3aW5kcyBvdXQgdGhlIHBvbGVzIHRvIGNyZWF0ZSBhbiBIb3VyZ2xhc3Mgb3IgQnV0dGVyZmx5IHNoYXBlIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1RvZ2dsZSBcIkNvbXBhbmlvbjogT05cIiBpbiB0aGUgYm90dG9tIGRvY2sgd2hlbmV2ZXIgeW91IHdhbnQgbmF0dXJhbCBiaXBvbGFyIHBpbmNoaW5nIGZvcmNlcyB0byBoZWxwIHNjdWxwdCBIb3VyZ2xhc3Mgb3IgQnV0dGVyZmx5IG5lYnVsYWUuJyxcbiAgfSxcbiAgc29sYXJfZmxhcmU6IHtcbiAgICBpZDogJ3NvbGFyX2ZsYXJlJyxcbiAgICBraWNrZXI6ICdTUEFDRSBXRUFUSEVSIEhBWkFSRCcsXG4gICAgdGl0bGU6ICdTb2xhciBGbGFyZSBQbGFzbWEgU3VyZ2UnLFxuICAgIGJvZHk6ICdXYXRjaCBmb3IgZ2xvd2luZyBjcmltc29uIHdhcm5pbmcgY29uZXMgcmFkaWF0aW5nIGZyb20gdGhlIGNlbnRyYWwgc3RhciEgQSBTb2xhciBGbGFyZSBpcyBhIHN1ZGRlbiBidXJzdCBvZiBob3QgcGxhc21hIHRoYXQgY2FuIGJsb3cgeW91ciBjYXJlZnVsbHkgc2N1bHB0ZWQgZ2FzIG91dCBvZiBwb3NpdGlvbi4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdEcmFnIHlvdXIgbWFnbmV0aWMgc3dlZXAgYWNyb3NzIGEgY2hhcmdpbmcgd2FybmluZyBjb25lIHRvIGRlZmxlY3QgdGhlIHBsYXNtYSBzdXJnZSBiZWZvcmUgaXQgZGlzcnVwdHMgeW91ciBuZWJ1bGEgc2hlbGwhJyxcbiAgfSxcbiAgZ3Jhdml0eV9lZGR5OiB7XG4gICAgaWQ6ICdncmF2aXR5X2VkZHknLFxuICAgIGtpY2tlcjogJ0dSQVZJVEFUSU9OQUwgQU5PTUFMWScsXG4gICAgdGl0bGU6ICdSb2d1ZSBHcmF2aXR5IEVkZHknLFxuICAgIGJvZHk6ICdTd2lybGluZyBwdXJwbGUtZ29sZCB2b3J0aWNlcyBhcmUgUm9ndWUgR3Jhdml0eSBFZGRpZXNcdTIwMTRkcmlmdGluZyBwb2NrZXRzIG9mIGRlbnNlIG1hdHRlciBvciBwYXNzaW5nIGNsdW1wcyB0aGF0IHR1ZyBuZWFyYnkgaW9uaXplZCBnYXMgaW50byBjcm9va2VkIGtub3RzLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1N3ZWVwIGRpcmVjdGx5IGFjcm9zcyBhIEdyYXZpdHkgRWRkeSAob3IgdXNlIHRoZSBIYXJtb25pYyBTdGFiaWxpemVyIGJydXNoKSB0byBicmVhayB1cCBpdHMgcHVsbCBhbmQgc21vb3RoIG91dCB5b3VyIGdhcyBzaGVsbC4nLFxuICB9LFxuICBtYWduZXRpY19zdG9ybToge1xuICAgIGlkOiAnbWFnbmV0aWNfc3Rvcm0nLFxuICAgIGtpY2tlcjogJ0ZMVVggU1VSR0UgQUxFUlQnLFxuICAgIHRpdGxlOiAnTWFnbmV0aWMgU3Rvcm0gKEludmVydGVkIENvbnRyb2xzKScsXG4gICAgYm9keTogJ1doZW4gdHdpc3RlZCBtYWduZXRpYyBmaWVsZCBsaW5lcyBzbmFwIGFuZCByZWNvbm5lY3QsIHRoZXkgdHJpZ2dlciBhIEZsdXggU3VyZ2UhIEZvciBhIGZldyBzZWNvbmRzLCB5b3VyIG1hZ25ldGljIHN3ZWVwIGRpcmVjdGlvbiB0ZW1wb3JhcmlseSBJTlZFUlRTXHUyMDE0ZHJhZ2dpbmcgcmlnaHQgcHVzaGVzIGdhcyBsZWZ0LicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwgc3RhcnMgZXhwZXJpZW5jZSBtYWduZXRpYyByZWNvbm5lY3Rpb24gc3Rvcm1zIHRvbyEgV2F0Y2ggdGhlIHB1cnBsZS1jcmltc29uIGFsZXJ0IGJhbm5lciBhbmQgZWxlY3RyaWMgc3dlZXAgdHJhaWwgdG8ga25vdyB3aGVuIEZsdXggU3VyZ2UgaW52ZXJzaW9uIGlzIGFjdGl2ZS4nLFxuICB9LFxuICBlbWlzc2lvbl9maWx0ZXI6IHtcbiAgICBpZDogJ2VtaXNzaW9uX2ZpbHRlcicsXG4gICAga2lja2VyOiAnT0JTRVJWQVRPUlkgSU5TVFJVTUVOVCcsXG4gICAgdGl0bGU6ICdFbWlzc2lvbi1MaW5lIE5hcnJvd2JhbmQgRmlsdGVycycsXG4gICAgYm9keTogJ0RpZmZlcmVudCBnbG93aW5nIGdhc2VzIGVtaXQgdmVyeSBzcGVjaWZpYyBjb2xvcnMgKHdhdmVsZW5ndGhzKSBvZiBsaWdodC4gRG91Ymx5IGlvbml6ZWQgT3h5Z2VuIFtPIElJSV0gZ2xvd3MgdmlicmFudCB0ZWFsLWVtZXJhbGQgKDUwMC43IG5tKSwgd2hpbGUgSHlkcm9nZW4tYWxwaGEgKEhcdTAzQjEpIGdsb3dzIGRlZXAgY3JpbXNvbi1tYWdlbnRhICg2NTYuMyBubSkuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbCBzcGFjZSB0ZWxlc2NvcGVzIGxpa2UgSHViYmxlIGFuZCBKYW1lcyBXZWJiIHVzZSBuYXJyb3diYW5kIGVtaXNzaW9uLWxpbmUgZmlsdGVycyB0byBwaG90b2dyYXBoIG9uZSBjaGVtaWNhbCBlbGVtZW50IGF0IGEgdGltZSwgdGhlbiBjb21iaW5lIHRoZW0gaW50byBicmVhdGh0YWtpbmcgZmFsc2UtY29sb3IgaW1hZ2VzIScsXG4gIH0sXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIFR1dG9yaWFsU3RlcERhdGEge1xuICBzdGVwOiBudW1iZXI7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGJvZHk6IHN0cmluZztcbiAgZ29hbFRleHQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBEYXRhW10gPSBbXG4gIHtcbiAgICBzdGVwOiAwLFxuICAgIHRpdGxlOiAnMS4gT3VyIFN1blx1MjAxOXMgR2VudGxlIEZ1dHVyZScsXG4gICAgYm9keTogJ0ZpdmUgYmlsbGlvbiB5ZWFycyBmcm9tIG5vdywgb3VyIFN1biB3aWxsIGJlY29tZSBhIHdoaXRlLWhvdCBXaGl0ZSBEd2FyZiBzdXJyb3VuZGVkIGJ5IGdsb3dpbmcgc2hlbGxzIG9mIE94eWdlbiAodGVhbCkgYW5kIEh5ZHJvZ2VuIChtYWdlbnRhKS4gRHJhZyBhY3Jvc3MgdGhlIGdsb3dpbmcgZ2FzIHRvIHdha2UgdGhlIG1hZ25ldGljIHN0ZWxsYXIgd2luZHMhJyxcbiAgICBnb2FsVGV4dDogJ0dvYWw6IERyYWcgYW55d2hlcmUgb24gdGhlIG5lYnVsYScsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAxLFxuICAgIHRpdGxlOiAnMi4gU2N1bHB0IHRoZSBUYXJnZXQgUmluZycsXG4gICAgYm9keTogJ05vdGljZSB0aGUgZGFzaGVkIGJsdWVwcmludCByaW5nIGFyb3VuZCB0aGUgc3Rhci4gVXNlIE1hZ25ldGljIEZpZWxkIFN3ZWVwcyB0byBwdXNoIGFuZCBndWlkZSB0aGUgaW9uaXplZCBnYXMgb250byB0aGF0IGdsb3dpbmcgZ3VpZGUgY3VydmUgdG8gcmFpc2UgUmVzb25hbmNlIE1hc3RlcnkhJyxcbiAgICBnb2FsVGV4dDogJ0dvYWw6IFJlYWNoIDU1JSBSZXNvbmFuY2UgTWFzdGVyeScsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAyLFxuICAgIHRpdGxlOiAnMy4gQ29sbGVjdCBXYXZlbGVuZ3RoIFNwZWN0cmEnLFxuICAgIGJvZHk6ICdHbG93aW5nIHNwZWN0cmFsIG9yYnMgKFtPIElJSV0gVGVhbCAmIEhcdTAzQjEgQ3JpbXNvbikgZHJpZnQgdGhyb3VnaCB0aGUgbmVidWxhLiBTd2VlcCB0aHJvdWdoIG9yIHRhcCBhIHNwZWN0cmFsIG9yYiB0byBnYXRoZXIgU3RlbGxhciBFbmVyZ3kgYW5kIHVubG9jayByZWFsIGFzdHJvbm9teSB0b29scyEnLFxuICAgIGdvYWxUZXh0OiAnR29hbDogQ29sbGVjdCAxIFdhdmVsZW5ndGggU3BlY3RydW0gb3JiJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgTmVidWxhU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBFbGVtZW50VHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU3RhclBvaW50IHtcbiAgbng6IG51bWJlcjtcbiAgbnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICB0aW50OiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjbGFzcyBOZWJ1bGFSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHN0YXJzOiBTdGFyUG9pbnRbXSA9IFtdO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuXG4gIC8vIFByZS1iYWtlZCBvZmZzY3JlZW4gcmFkaWFsIGdsb3cgc3RhbXBzIChubyBleHBlbnNpdmUgcGVyLWZyYW1lIHNoYWRvd0JsdXIhKVxuICBwcml2YXRlIGdsb3dTdGFtcHM6IFJlY29yZDxFbGVtZW50VHlwZSB8ICdjb3JlJyB8ICdjb21wYW5pb24nIHwgJ2VkZHknLCBIVE1MQ2FudmFzRWxlbWVudD47XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGNvbnRleHQgPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWNvbnRleHQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjb250ZXh0O1xuXG4gICAgdGhpcy5nbG93U3RhbXBzID0ge1xuICAgICAgb2lpaTogdGhpcy5jcmVhdGVHbG93U3RhbXAoJyMwMGY1ZDQnLCAnIzEwYjk4MScsICdyZ2JhKDAsIDI0NSwgMjEyLCAwKScpLFxuICAgICAgaGFscGhhOiB0aGlzLmNyZWF0ZUdsb3dTdGFtcCgnI2ZmMmE4NScsICcjZTExZDQ4JywgJ3JnYmEoMjI1LCAyOSwgNzIsIDApJyksXG4gICAgICBuc2lpOiB0aGlzLmNyZWF0ZUdsb3dTdGFtcCgnI2MwODRmYycsICcjZjU5ZTBiJywgJ3JnYmEoMTY4LCA4NSwgMjQ3LCAwKScpLFxuICAgICAgY29yZTogdGhpcy5jcmVhdGVHbG93U3RhbXAoJyNmZmZmZmYnLCAnI2JhZTZmZCcsICdyZ2JhKDAsIDI0NSwgMjEyLCAwKScpLFxuICAgICAgY29tcGFuaW9uOiB0aGlzLmNyZWF0ZUdsb3dTdGFtcCgnI2ZlZjA4YScsICcjZmI5MjNjJywgJ3JnYmEoMjUxLCAxNDYsIDYwLCAwKScpLFxuICAgICAgZWRkeTogdGhpcy5jcmVhdGVHbG93U3RhbXAoJyNhODU1ZjcnLCAnIzYzNjZmMScsICdyZ2JhKDk5LCAxMDIsIDI0MSwgMCknKSxcbiAgICB9O1xuXG4gICAgdGhpcy5pbml0U3RhcmZpZWxkKCk7XG4gICAgdGhpcy5sb2FkQmFja2dyb3VuZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVHbG93U3RhbXAoaW5uZXI6IHN0cmluZywgbWlkOiBzdHJpbmcsIG91dGVyOiBzdHJpbmcpOiBIVE1MQ2FudmFzRWxlbWVudCB7XG4gICAgY29uc3Qgc2l6ZSA9IDY0O1xuICAgIGNvbnN0IGMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICBjLndpZHRoID0gc2l6ZTtcbiAgICBjLmhlaWdodCA9IHNpemU7XG4gICAgY29uc3QgZyA9IGMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgY29uc3QgZ3JhZCA9IGcuY3JlYXRlUmFkaWFsR3JhZGllbnQoc2l6ZSAvIDIsIHNpemUgLyAyLCAxLCBzaXplIC8gMiwgc2l6ZSAvIDIsIHNpemUgLyAyKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBpbm5lcik7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC4yOCwgbWlkKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCBvdXRlcik7XG4gICAgZy5maWxsU3R5bGUgPSBncmFkO1xuICAgIGcuZmlsbFJlY3QoMCwgMCwgc2l6ZSwgc2l6ZSk7XG4gICAgcmV0dXJuIGM7XG4gIH1cblxuICBwcml2YXRlIGluaXRTdGFyZmllbGQoKTogdm9pZCB7XG4gICAgY29uc3QgdGludHMgPSBbJyNmZmZmZmYnLCAnI2NjZmJmMScsICcjZmJjZmU4JywgJyNiYWU2ZmQnLCAnI2ZlZjNjNyddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTE1OyBpKyspIHtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIG54OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICBueTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgc2l6ZTogMC43ICsgTWF0aC5yYW5kb20oKSAqIDEuNixcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdGludDogdGludHNbaSAlIHRpbnRzLmxlbmd0aF0sXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvYWRCYWNrZ3JvdW5kKCk6IHZvaWQge1xuICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnSW1hZ2UgPSBpbWc7XG4gICAgICB0aGlzLmJnTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICAgIGltZy5zcmMgPSAnYXNzZXRzL2JnX2RlZXBfc3BhY2UucG5nJztcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih3aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKGhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc2ltOiBOZWJ1bGFTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHNpbS53aWR0aDtcbiAgICBjb25zdCBoID0gc2ltLmhlaWdodDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuXG4gICAgLy8gMS4gRGVlcC1zcGFjZSB2b2lkICsgcHJlLWdlbmVyYXRlZCBjb3NtaWMgYmFja2Ryb3BcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwNTA3MTInO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICh0aGlzLmJnTG9hZGVkICYmIHRoaXMuYmdJbWFnZSkge1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gdGhpcy5iZ0ltYWdlLndpZHRoLCBoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodCk7XG4gICAgICBjb25zdCBkdyA9IHRoaXMuYmdJbWFnZS53aWR0aCAqIHNjYWxlO1xuICAgICAgY29uc3QgZGggPSB0aGlzLmJnSW1hZ2UuaGVpZ2h0ICogc2NhbGU7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjc4O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1hZ2UsICh3IC0gZHcpICogMC41LCAoaCAtIGRoKSAqIDAuNSwgZHcsIGRoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgfVxuXG4gICAgLy8gMi4gU3VidGxlIHR3aW5rbGluZyBzdGFyZmllbGRcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3RhcnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnN0YXJzW2ldO1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuMzUgKyAwLjY1ICogKDAuNSArIDAuNSAqIE1hdGguc2luKHNpbS50aW1lICogMS43ICsgcy5waGFzZSkpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gdHdpbmtsZSAqIDAuODtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzLnRpbnQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMubnggKiB3LCBzLm55ICogaCwgcy5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgLy8gMy4gTWFnbmV0aWMgU3Rvcm0gYW1iaWVudCBwdWxzZSBib3JkZXJcbiAgICBpZiAoc2ltLnN0b3JtLnN0YXRlICE9PSAnY2FsbScpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC4xNCArIDAuMSAqIE1hdGguc2luKHNpbS50aW1lICogMTApO1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgc2ltLmN4LFxuICAgICAgICBzaW0uY3ksXG4gICAgICAgIHNpbS5iYXNlU2NhbGUgKiAwLjQsXG4gICAgICAgIHNpbS5jeCxcbiAgICAgICAgc2ltLmN5LFxuICAgICAgICBNYXRoLm1heCh3LCBoKSAqIDAuNjUsXG4gICAgICApO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTY4LCA4NSwgMjQ3LCAwKScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoXG4gICAgICAgIDEsXG4gICAgICAgIHNpbS5zdG9ybS5zdGF0ZSA9PT0gJ2FjdGl2ZSdcbiAgICAgICAgICA/IGByZ2JhKDI1NSwgNDIsIDEzMywgJHtwdWxzZSArIDAuMTJ9KWBcbiAgICAgICAgICA6IGByZ2JhKDE2OCwgODUsIDI0NywgJHtwdWxzZX0pYCxcbiAgICAgICk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBPYnNlcnZhdG9yeSBwb2xhciBjb29yZGluYXRlIHJldGljbGUgKHN1YnRsZSB2ZWN0b3IgYXN0cm9ub215IGdyaWQpXG4gICAgdGhpcy5kcmF3QXN0cm9ub215UmV0aWNsZShjdHgsIHNpbSk7XG5cbiAgICAvLyA1LiBUYXJnZXQgTW9ycGhvbG9neSBWZWN0b3IgQmx1ZXByaW50ICh3aGVuIHBsYXlpbmcpXG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5kcmF3VGFyZ2V0Qmx1ZXByaW50KGN0eCwgc2ltKTtcbiAgICB9XG5cbiAgICAvLyA2LiBPcHRpb25hbCBNYWduZXRpYyBWZWN0b3IgTWFwcGVyXG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzaW0uc2hvd1ZlY3RvcnMpIHtcbiAgICAgIHRoaXMuZHJhd01hZ25ldGljVmVjdG9ycyhjdHgsIHNpbSk7XG4gICAgfVxuXG4gICAgLy8gNy4gTHVtaW5vdXMgSW9uaXplZCBHYXMgUGx1bWVzIChhZGRpdGl2ZSBnbG93IHNwcml0ZXMpXG4gICAgdGhpcy5kcmF3R2FzUGFydGljbGVzKGN0eCwgc2ltKTtcblxuICAgIC8vIDguIFZlY3RvciBOZWJ1bGEtU2hlbGwgUmliYm9ucyAoc21vb3RoZWQgZW1lcmFsZCAmIG1hZ2VudGEgc2hlbGwgY29udG91cnMpXG4gICAgdGhpcy5kcmF3TmVidWxhU2hlbGxDb250b3VycyhjdHgsIHNpbSk7XG5cbiAgICAvLyA5LiBTb2xhciBGbGFyZXMgKHdhcm5pbmcgY29uZXMgJiBwbGFzbWEgYnVyc3RzKVxuICAgIHRoaXMuZHJhd1NvbGFyRmxhcmVzKGN0eCwgc2ltKTtcblxuICAgIC8vIDEwLiBSb2d1ZSBHcmF2aXR5IEVkZGllc1xuICAgIHRoaXMuZHJhd0dyYXZpdHlFZGRpZXMoY3R4LCBzaW0pO1xuXG4gICAgLy8gMTEuIENvbGxlY3RpYmxlIFdhdmVsZW5ndGggU3BlY3RyYSBPcmJzXG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5kcmF3U3BlY3RydW1PcmJzKGN0eCwgc2ltKTtcbiAgICB9XG5cbiAgICAvLyAxMi4gQ29tcGFuaW9uIFN0YXIgJiBPcmJpdGFsIFBhdGhcbiAgICBpZiAoc2ltLmNvbXBhbmlvbi5lbmFibGVkIHx8IHNpbS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuZHJhd0NvbXBhbmlvblN0YXIoY3R4LCBzaW0pO1xuICAgIH1cblxuICAgIC8vIDEzLiBDZW50cmFsIERpYW1vbmQtRGVuc2UgV2hpdGUgRHdhcmYgQ29yZVxuICAgIHRoaXMuZHJhd1doaXRlRHdhcmYoY3R4LCBzaW0pO1xuXG4gICAgLy8gMTQuIEFjdGl2ZSBNYWduZXRpYyBTd2VlcCBSaWJib25cbiAgICB0aGlzLmRyYXdTd2VlcFRyYWlsKGN0eCwgc2ltKTtcblxuICAgIC8vIDE1LiBGbG9hdGluZyBGZWVkYmFjayBUZXh0c1xuICAgIHRoaXMuZHJhd0Zsb2F0aW5nVGV4dHMoY3R4LCBzaW0pO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FzdHJvbm9teVJldGljbGUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogTmVidWxhU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMjQ1LCAyMTIsIDAuMDgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCByaW5ncyA9IFswLjQ1LCAwLjg1LCAxLjIyXTtcbiAgICBmb3IgKGNvbnN0IGYgb2YgcmluZ3MpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc2ltLmN4LCBzaW0uY3ksIHNpbS5iYXNlU2NhbGUgKiBmLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIC8vIENyb3NzaGFpciBheGVzXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oc2ltLmN4IC0gc2ltLmJhc2VTY2FsZSAqIDEuMzIsIHNpbS5jeSk7XG4gICAgY3R4LmxpbmVUbyhzaW0uY3ggKyBzaW0uYmFzZVNjYWxlICogMS4zMiwgc2ltLmN5KTtcbiAgICBjdHgubW92ZVRvKHNpbS5jeCwgc2ltLmN5IC0gc2ltLmJhc2VTY2FsZSAqIDEuMzIpO1xuICAgIGN0eC5saW5lVG8oc2ltLmN4LCBzaW0uY3kgKyBzaW0uYmFzZVNjYWxlICogMS4zMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUYXJnZXRCbHVlcHJpbnQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogTmVidWxhU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IHN0ID0gc2ltLnN0YWdlO1xuICAgIGNvbnN0IHNlY3RvcnMgPSBzaW0uc2VjdG9yU2NvcmVzLmxlbmd0aDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNl0pO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG5cbiAgICBmb3IgKGxldCBzID0gMDsgcyA8IHNlY3RvcnM7IHMrKykge1xuICAgICAgY29uc3QgdDAgPSAocyAvIHNlY3RvcnMpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCB0MSA9ICgocyArIDEpIC8gc2VjdG9ycykgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNjb3JlID0gc2ltLnNlY3RvclNjb3Jlc1tzXTtcbiAgICAgIC8vIEJsZW5kIGZyb20gc29mdCBtYWdlbnRhIChuZWVkcyBzY3VscHRpbmcpIHRvIGJyaWdodCBlbWVyYWxkLXRlYWwgKGFsaWduZWQpXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgICBzY29yZSA+IDAuNjhcbiAgICAgICAgICA/IGByZ2JhKDAsIDI0NSwgMjEyLCAkezAuNDIgKyBzY29yZSAqIDAuNDh9KWBcbiAgICAgICAgICA6IGByZ2JhKDI1NSwgNDIsIDEzMywgJHswLjM1ICsgKDEgLSBzY29yZSkgKiAwLjM1fSlgO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzdGVwcyA9IDQ7XG4gICAgICBmb3IgKGxldCBrID0gMDsgayA8PSBzdGVwczsgaysrKSB7XG4gICAgICAgIGNvbnN0IHRoZXRhID0gdDAgKyAoKHQxIC0gdDApICogaykgLyBzdGVwcztcbiAgICAgICAgY29uc3QgciA9IHN0LnRhcmdldFJhZGl1c0F0QW5nbGUodGhldGEsIHNpbS5iYXNlU2NhbGUsIDApO1xuICAgICAgICBjb25zdCB4ID0gc2ltLmN4ICsgTWF0aC5jb3ModGhldGEpICogcjtcbiAgICAgICAgY29uc3QgeSA9IHNpbS5jeSArIE1hdGguc2luKHRoZXRhKSAqIHI7XG4gICAgICAgIGlmIChrID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGlubmVyICYgb3V0ZXIgdG9sZXJhbmNlIHNoZWxsIGd1aWRlc1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMjQ1LCAyMTIsIDAuMTIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGNvbnN0IG9mZnNldCBvZiBbLTAuNDUsIDAuNDVdKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBrID0gMDsgayA8PSA3MjsgaysrKSB7XG4gICAgICAgIGNvbnN0IHRoZXRhID0gKGsgLyA3MikgKiBNYXRoLlBJICogMjtcbiAgICAgICAgY29uc3QgciA9IHN0LnRhcmdldFJhZGl1c0F0QW5nbGUodGhldGEsIHNpbS5iYXNlU2NhbGUsIG9mZnNldCk7XG4gICAgICAgIGNvbnN0IHggPSBzaW0uY3ggKyBNYXRoLmNvcyh0aGV0YSkgKiByO1xuICAgICAgICBjb25zdCB5ID0gc2ltLmN5ICsgTWF0aC5zaW4odGhldGEpICogcjtcbiAgICAgICAgaWYgKGsgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBSZXNvbmFuY2UgbG9jayByaW5nIGFyb3VuZCBjZW50ZXIgd2hlbiBob2xkaW5nIGFib3ZlIHRhcmdldFxuICAgIGlmIChzaW0ucmVzb25hbmNlSG9sZFRpbWVyID4gMCAmJiAhc2ltLnN0YWdlQ2xlYXJlZCkge1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5taW4oMSwgc2ltLnJlc29uYW5jZUhvbGRUaW1lciAvIHN0LmhvbGREdXJhdGlvbik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzAwZjVkNCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzaW0uY3gsIHNpbS5jeSwgMzYsIC1NYXRoLlBJIC8gMiwgLU1hdGguUEkgLyAyICsgcGN0ICogTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdNYWduZXRpY1ZlY3RvcnMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogTmVidWxhU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IHN0ID0gc2ltLnN0YWdlO1xuICAgIGNvbnN0IGNvdW50ID0gMTY7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgwLCAyNDUsIDIxMiwgMC41NSknO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgwLCAyNDUsIDIxMiwgMC43KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdGhldGEgPSAoaSAvIGNvdW50KSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc2VjdG9ySWR4ID0gTWF0aC5mbG9vcigoaSAvIGNvdW50KSAqIHNpbS5zZWN0b3JNZWFuUmFkaWkubGVuZ3RoKTtcbiAgICAgIGNvbnN0IG1lYW5SID0gc2ltLnNlY3Rvck1lYW5SYWRpaVtzZWN0b3JJZHhdIHx8IHNpbS5iYXNlU2NhbGUgKiAwLjc7XG4gICAgICBjb25zdCB0YXJnZXRSID0gc3QudGFyZ2V0UmFkaXVzQXRBbmdsZSh0aGV0YSwgc2ltLmJhc2VTY2FsZSwgMCk7XG4gICAgICBjb25zdCBkaWZmID0gdGFyZ2V0UiAtIG1lYW5SO1xuICAgICAgaWYgKE1hdGguYWJzKGRpZmYpIDwgMTApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBzeCA9IHNpbS5jeCArIE1hdGguY29zKHRoZXRhKSAqIG1lYW5SO1xuICAgICAgY29uc3Qgc3kgPSBzaW0uY3kgKyBNYXRoLnNpbih0aGV0YSkgKiBtZWFuUjtcbiAgICAgIGNvbnN0IGFycm93TGVuID0gTWF0aC5tYXgoLTM0LCBNYXRoLm1pbigzNCwgZGlmZiAqIDAuNjUpKTtcbiAgICAgIGNvbnN0IGV4ID0gc3ggKyBNYXRoLmNvcyh0aGV0YSkgKiBhcnJvd0xlbjtcbiAgICAgIGNvbnN0IGV5ID0gc3kgKyBNYXRoLnNpbih0aGV0YSkgKiBhcnJvd0xlbjtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhzeCwgc3kpO1xuICAgICAgY3R4LmxpbmVUbyhleCwgZXkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBBcnJvd2hlYWRcbiAgICAgIGNvbnN0IGhlYWRBbmdsZSA9IE1hdGguYXRhbjIoZXkgLSBzeSwgZXggLSBzeCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGV4LCBleSk7XG4gICAgICBjdHgubGluZVRvKGV4IC0gTWF0aC5jb3MoaGVhZEFuZ2xlIC0gMC41KSAqIDYsIGV5IC0gTWF0aC5zaW4oaGVhZEFuZ2xlIC0gMC41KSAqIDYpO1xuICAgICAgY3R4LmxpbmVUbyhleCAtIE1hdGguY29zKGhlYWRBbmdsZSArIDAuNSkgKiA2LCBleSAtIE1hdGguc2luKGhlYWRBbmdsZSArIDAuNSkgKiA2KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdHYXNQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogTmVidWxhU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcblxuICAgIGNvbnN0IGZpbHRlciA9IHNpbS5maWx0ZXJNb2RlO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2ltLnBhcnRpY2xlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHNpbS5wYXJ0aWNsZXNbaV07XG4gICAgICBsZXQgYWxwaGEgPSBwLmFscGhhO1xuICAgICAgaWYgKGZpbHRlciAhPT0gJ2FsbCcgJiYgcC5lbGVtZW50ICE9PSBmaWx0ZXIpIHtcbiAgICAgICAgYWxwaGEgKj0gMC4wNjtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgc3RhbXAgPSB0aGlzLmdsb3dTdGFtcHNbcC5lbGVtZW50XTtcbiAgICAgIGNvbnN0IHMgPSBwLnNpemUgKiAwLjg1O1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGEgKiAwLjIwO1xuICAgICAgY3R4LmRyYXdJbWFnZShzdGFtcCwgcC54IC0gcywgcC55IC0gcywgcyAqIDIsIHMgKiAyKTtcblxuICAgICAgLy8gQ3Jpc3AgbHVtaW5vdXMgZmlsYW1lbnQgY29yZVxuICAgICAgaWYgKGFscGhhID4gMC4yKSB7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhICogMC42NTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgICAgcC5lbGVtZW50ID09PSAnb2lpaScgPyAnIzAwZjVkNCcgOiBwLmVsZW1lbnQgPT09ICdoYWxwaGEnID8gJyNmZjJhODUnIDogJyNjMDg0ZmMnO1xuICAgICAgICBjdHguZmlsbFJlY3QocC54IC0gMS4wLCBwLnkgLSAxLjAsIDIuMCwgMi4wKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TmVidWxhU2hlbGxDb250b3VycyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBOZWJ1bGFTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgcmFkaWkgPSBzaW0uc2VjdG9yTWVhblJhZGlpO1xuICAgIGNvbnN0IG4gPSByYWRpaS5sZW5ndGg7XG4gICAgaWYgKG4gPCAzKSByZXR1cm47XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG5cbiAgICBjb25zdCBkcmF3U2hlbGwgPSAoc2NhbGVPZmZzZXQ6IG51bWJlciwgc3Ryb2tlOiBzdHJpbmcsIGxpbmVXaWR0aDogbnVtYmVyKSA9PiB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBuOyBpKyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0gaSAlIG47XG4gICAgICAgIGNvbnN0IHByZXZJZHggPSAoaWR4IC0gMSArIG4pICUgbjtcbiAgICAgICAgY29uc3QgbmV4dElkeCA9IChpZHggKyAxKSAlIG47XG4gICAgICAgIGNvbnN0IHNtb290aFIgPSAocmFkaWlbcHJldklkeF0gKyByYWRpaVtpZHhdICogMiArIHJhZGlpW25leHRJZHhdKSAqIDAuMjUgKyBzY2FsZU9mZnNldDtcbiAgICAgICAgY29uc3QgdGhldGEgPSAoKGlkeCArIDAuNSkgLyBuKSAqIE1hdGguUEkgKiAyO1xuICAgICAgICBjb25zdCB4ID0gc2ltLmN4ICsgTWF0aC5jb3ModGhldGEpICogc21vb3RoUjtcbiAgICAgICAgY29uc3QgeSA9IHNpbS5jeSArIE1hdGguc2luKHRoZXRhKSAqIHNtb290aFI7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2U7XG4gICAgICBjdHgubGluZVdpZHRoID0gbGluZVdpZHRoO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH07XG5cbiAgICBpZiAoc2ltLmZpbHRlck1vZGUgPT09ICdhbGwnIHx8IHNpbS5maWx0ZXJNb2RlID09PSAnb2lpaScpIHtcbiAgICAgIGRyYXdTaGVsbCgtMTAsICdyZ2JhKDAsIDI0NSwgMjEyLCAwLjM0KScsIDIuNCk7XG4gICAgICBkcmF3U2hlbGwoLTIyLCAncmdiYSgxNiwgMTg1LCAxMjksIDAuMjApJywgMS41KTtcbiAgICB9XG4gICAgaWYgKHNpbS5maWx0ZXJNb2RlID09PSAnYWxsJyB8fCBzaW0uZmlsdGVyTW9kZSA9PT0gJ2hhbHBoYScpIHtcbiAgICAgIGRyYXdTaGVsbCgxNCwgJ3JnYmEoMjU1LCA0MiwgMTMzLCAwLjM0KScsIDIuNCk7XG4gICAgICBkcmF3U2hlbGwoMjYsICdyZ2JhKDIyNSwgMjksIDcyLCAwLjE4KScsIDEuNSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NvbGFyRmxhcmVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IE5lYnVsYVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBpZiAoc2ltLmZsYXJlcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgZm9yIChjb25zdCBmIG9mIHNpbS5mbGFyZXMpIHtcbiAgICAgIGlmIChmLmRlZmxlY3RlZCkgY29udGludWU7XG4gICAgICBjb25zdCBtYXhEaXN0ID0gc2ltLmJhc2VTY2FsZSAqIDEuNDU7XG4gICAgICBjb25zdCBhMCA9IGYuYW5nbGUgLSBmLndpZHRoICogMC41O1xuICAgICAgY29uc3QgYTEgPSBmLmFuZ2xlICsgZi53aWR0aCAqIDAuNTtcblxuICAgICAgaWYgKGYuc3RhdGUgPT09ICd3YXJuaW5nJykge1xuICAgICAgICBjb25zdCBwcm9nID0gZi50aW1lciAvIGYud2FybmluZ0R1cmF0aW9uO1xuICAgICAgICBjb25zdCBmbGFzaCA9IDAuMiArIDAuMjIgKiBNYXRoLnNpbihzaW0udGltZSAqIDE4KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgNDIsIDEzMywgJHtmbGFzaCAqICgwLjQgKyBwcm9nICogMC42KX0pYDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHNpbS5jeCwgc2ltLmN5KTtcbiAgICAgICAgY3R4LmFyYyhzaW0uY3gsIHNpbS5jeSwgbWF4RGlzdCAqICgwLjQ1ICsgcHJvZyAqIDAuNTUpLCBhMCwgYTEpO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjg1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuICAgICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHNpbS5jeCwgc2ltLmN5LCAxMiwgc2ltLmN4LCBzaW0uY3ksIG1heERpc3QpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjg1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjM1LCAncmdiYSgyNTUsIDQyLCAxMzMsIDAuNjUpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDIyNSwgMjksIDcyLCAwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHNpbS5jeCwgc2ltLmN5KTtcbiAgICAgICAgY3R4LmFyYyhzaW0uY3gsIHNpbS5jeSwgbWF4RGlzdCwgYTAsIGExKTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NvdXJjZS1vdmVyJztcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dyYXZpdHlFZGRpZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogTmVidWxhU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGlmIChzaW0uZWRkaWVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBlIG9mIHNpbS5lZGRpZXMpIHtcbiAgICAgIGNvbnN0IGZhZGUgPSBNYXRoLm1pbigxLCBlLmxpZmUgKiAyLCAoZS5tYXhMaWZlIC0gZS5saWZlKSAqIDEuNSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBmYWRlKTtcblxuICAgICAgY3R4LmRyYXdJbWFnZShcbiAgICAgICAgdGhpcy5nbG93U3RhbXBzLmVkZHksXG4gICAgICAgIGUueCAtIGUucmFkaXVzLFxuICAgICAgICBlLnkgLSBlLnJhZGl1cyxcbiAgICAgICAgZS5yYWRpdXMgKiAyLFxuICAgICAgICBlLnJhZGl1cyAqIDIsXG4gICAgICApO1xuXG4gICAgICAvLyBTd2lybGluZyBzcGlyYWwgYXJjc1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNjMDg0ZmMnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBmb3IgKGxldCBhcm0gPSAwOyBhcm0gPCAzOyBhcm0rKykge1xuICAgICAgICBjb25zdCBiYXNlQSA9IHNpbS50aW1lICogMy40ICogZS5zcGluICsgKGFybSAqIE1hdGguUEkgKiAyKSAvIDM7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhlLngsIGUueSwgZS5yYWRpdXMgKiAwLjU4LCBiYXNlQSwgYmFzZUEgKyAxLjI1KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BlY3RydW1PcmJzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IE5lYnVsYVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3Qgb3JiIG9mIHNpbS5vcmJzKSB7XG4gICAgICBjb25zdCBwdWxzZVIgPSBvcmIucmFkaXVzICsgTWF0aC5zaW4ob3JiLnB1bHNlKSAqIDM7XG4gICAgICBjb25zdCBjb2xvciA9XG4gICAgICAgIG9yYi5lbGVtZW50ID09PSAnb2lpaScgPyAnIzAwZjVkNCcgOiBvcmIuZWxlbWVudCA9PT0gJ2hhbHBoYScgPyAnI2ZmMmE4NScgOiAnI2MwODRmYyc7XG5cbiAgICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgICBjdHguZHJhd0ltYWdlKFxuICAgICAgICB0aGlzLmdsb3dTdGFtcHNbb3JiLmVsZW1lbnRdLFxuICAgICAgICBvcmIueCAtIHB1bHNlUiAqIDEuOSxcbiAgICAgICAgb3JiLnkgLSBwdWxzZVIgKiAxLjksXG4gICAgICAgIHB1bHNlUiAqIDMuOCxcbiAgICAgICAgcHVsc2VSICogMy44LFxuICAgICAgKTtcbiAgICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnc291cmNlLW92ZXInO1xuXG4gICAgICAvLyBDcmlzcCB2ZWN0b3IgcmluZyBhcm91bmQgb3JiXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhvcmIueCwgb3JiLnksIHB1bHNlUiAqIDAuNzIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMob3JiLngsIG9yYi55LCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBMYWJlbFxuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LmZpbGxUZXh0KG9yYi5sYWJlbCwgb3JiLngsIG9yYi55IC0gcHVsc2VSIC0gNCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb21wYW5pb25TdGFyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IE5lYnVsYVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IG9yYml0UiA9IHNpbS5iYXNlU2NhbGUgKiBzaW0uY29tcGFuaW9uLm9yYml0UmFkaXVzO1xuXG4gICAgLy8gRGFzaGVkIG9yYml0YWwgcGF0aFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA2XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoc2ltLmN4LCBzaW0uY3ksIG9yYml0UiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gQ29tcGFuaW9uIGdsb3dcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuICAgIGN0eC5kcmF3SW1hZ2UoXG4gICAgICB0aGlzLmdsb3dTdGFtcHMuY29tcGFuaW9uLFxuICAgICAgc2ltLmNvbXBhbmlvbi54IC0gMjQsXG4gICAgICBzaW0uY29tcGFuaW9uLnkgLSAyNCxcbiAgICAgIDQ4LFxuICAgICAgNDgsXG4gICAgKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NvdXJjZS1vdmVyJztcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZlZjljMyc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoc2ltLmNvbXBhbmlvbi54LCBzaW0uY29tcGFuaW9uLnksIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2hpdGVEd2FyZihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBOZWJ1bGFTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgcHVsc2UgPSAxICsgMC4wOCAqIE1hdGguc2luKHNpbS50aW1lICogMy40KTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG5cbiAgICAvLyBPdXRlciBVViBpb25pemF0aW9uIGhhbG9cbiAgICBjdHguZHJhd0ltYWdlKHRoaXMuZ2xvd1N0YW1wcy5jb3JlLCBzaW0uY3ggLSA0OCAqIHB1bHNlLCBzaW0uY3kgLSA0OCAqIHB1bHNlLCA5NiAqIHB1bHNlLCA5NiAqIHB1bHNlKTtcblxuICAgIC8vIDQtcG9pbnQgb2JzZXJ2YXRvcnkgZGlmZnJhY3Rpb24gc3Bpa2VzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjI0LCAyNDIsIDI1NCwgMC43MiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY29uc3Qgc3Bpa2UgPSAyOCAqIHB1bHNlO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHNpbS5jeCAtIHNwaWtlLCBzaW0uY3kpO1xuICAgIGN0eC5saW5lVG8oc2ltLmN4ICsgc3Bpa2UsIHNpbS5jeSk7XG4gICAgY3R4Lm1vdmVUbyhzaW0uY3gsIHNpbS5jeSAtIHNwaWtlKTtcbiAgICBjdHgubGluZVRvKHNpbS5jeCwgc2ltLmN5ICsgc3Bpa2UpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIERpYW1vbmQtZGVuc2Ugc29saWQgd2hpdGUtaG90IGNvcmVcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NvdXJjZS1vdmVyJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHNpbS5jeCwgc2ltLmN5LCA3LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N3ZWVwVHJhaWwoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogTmVidWxhU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IHRyYWlsID0gc2ltLnN3ZWVwVHJhaWw7XG4gICAgaWYgKHRyYWlsLmxlbmd0aCA8IDIpIHJldHVybjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcblxuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgdHJhaWwubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB0cmFpbFtpIC0gMV07XG4gICAgICBjb25zdCBiID0gdHJhaWxbaV07XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChiLnggLSBhLngsIGIueSAtIGEueSk7XG4gICAgICBpZiAoZGlzdCA+IDE0MCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGxpZmUgPSBNYXRoLm1heCgwLCAxIC0gYi5hZ2UgLyAwLjU1KTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGIuaW52ZXJ0ZWRcbiAgICAgICAgPyBgcmdiYSgyNTUsIDQyLCAxMzMsICR7bGlmZSAqIDAuOX0pYFxuICAgICAgICA6IGIuYnJ1c2ggPT09ICdzdGFiaWxpemVyJ1xuICAgICAgICAgID8gYHJnYmEoMjUxLCAxOTEsIDM2LCAke2xpZmUgKiAwLjg1fSlgXG4gICAgICAgICAgOiBgcmdiYSgwLCAyNDUsIDIxMiwgJHtsaWZlICogMC44OH0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyICsgbGlmZSAqIDc7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIE1pcnJvciByaWJib24gZm9yIERpcG9sZSBQaW5jaFxuICAgICAgaWYgKGIuYnJ1c2ggPT09ICdkaXBvbGUnKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgNDIsIDEzMywgJHtsaWZlICogMC42NX0pYDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKDIgKiBzaW0uY3ggLSBhLngsIDIgKiBzaW0uY3kgLSBhLnkpO1xuICAgICAgICBjdHgubGluZVRvKDIgKiBzaW0uY3ggLSBiLngsIDIgKiBzaW0uY3kgLSBiLnkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Zsb2F0aW5nVGV4dHMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogTmVidWxhU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGlmIChzaW0uZmxvYXRpbmdUZXh0cy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxNHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBmb3IgKGNvbnN0IGZ0IG9mIHNpbS5mbG9hdGluZ1RleHRzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBmdC5hZ2UgLyBmdC5tYXhBZ2UpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwNTA3MTInO1xuICAgICAgY3R4LmZpbGxUZXh0KGZ0LnRleHQsIGZ0LnggKyAxLCBmdC55ICsgMSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZnQuY29sb3I7XG4gICAgICBjdHguZmlsbFRleHQoZnQudGV4dCwgZnQueCwgZnQueSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBTVEFHRVMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHtcbiAgQnJ1c2hJZCxcbiAgQ29tcGFuaW9uU3RhcixcbiAgRWxlbWVudFR5cGUsXG4gIEZpbHRlck1vZGUsXG4gIEZsb2F0aW5nVGV4dCxcbiAgR2FzUGFydGljbGUsXG4gIEdyYXZpdHlFZGR5LFxuICBNYWduZXRpY1N0b3JtLFxuICBTY3JlZW5TdGF0ZSxcbiAgU29sYXJGbGFyZSxcbiAgU3BlY3RyYUNvdW50cyxcbiAgU3BlY3RydW1PcmIsXG4gIFN0YWdlQ29uZmlnLFxuICBTd2VlcFRyYWlsUG9pbnQsXG4gIFRvb2xJZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltQ2FsbGJhY2tzIHtcbiAgb25Db25jZXB0VHJpZ2dlcjogKGNvbmNlcHRJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvblN0YWdlQ2xlYXI6IChzdGFnZTogU3RhZ2VDb25maWcsIHJlc29uYW5jZTogbnVtYmVyKSA9PiB2b2lkO1xuICBvblBsYXlTZng6IChraW5kOiAnc3dlZXAnIHwgJ2NvbGxlY3QnIHwgJ3Jlc29uYW5jZScgfCAnZmxhcmUnIHwgJ3N0b3JtJyB8ICdjbGVhcicpID0+IHZvaWQ7XG59XG5cbmNvbnN0IFNFQ1RPUl9DT1VOVCA9IDI0O1xuY29uc3QgUEFSVElDTEVfQ09VTlQgPSA0MjA7XG5cbmV4cG9ydCBjbGFzcyBOZWJ1bGFTaW11bGF0aW9uIHtcbiAgcHVibGljIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG4gIHB1YmxpYyB0aW1lID0gMDtcblxuICBwdWJsaWMgd2lkdGggPSAxMjgwO1xuICBwdWJsaWMgaGVpZ2h0ID0gNzIwO1xuICBwdWJsaWMgY3ggPSA2NDA7XG4gIHB1YmxpYyBjeSA9IDM2MDtcbiAgcHVibGljIGJhc2VTY2FsZSA9IDIxMDtcblxuICBwdWJsaWMgc3RhZ2VJbmRleCA9IDA7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBlbmVyZ3kgPSAyMDtcbiAgcHVibGljIHNwZWN0cmE6IFNwZWN0cmFDb3VudHMgPSB7IG9paWk6IDAsIGhhbHBoYTogMCwgbnNpaTogMCB9O1xuXG4gIHB1YmxpYyBhY3RpdmVCcnVzaDogQnJ1c2hJZCA9ICdzd2VlcCc7XG4gIHB1YmxpYyB1bmxvY2tlZEJydXNoZXMgPSBuZXcgU2V0PEJydXNoSWQ+KFsnc3dlZXAnXSk7XG4gIHB1YmxpYyB1bmxvY2tlZFRvb2xzID0gbmV3IFNldDxUb29sSWQ+KCk7XG4gIHB1YmxpYyBmaWx0ZXJNb2RlOiBGaWx0ZXJNb2RlID0gJ2FsbCc7XG4gIHB1YmxpYyBzaG93VmVjdG9ycyA9IGZhbHNlO1xuXG4gIHB1YmxpYyByZXNvbmFuY2UgPSAwO1xuICBwdWJsaWMgcmVzb25hbmNlSG9sZFRpbWVyID0gMDtcbiAgcHVibGljIHN0YWdlQ2xlYXJlZCA9IGZhbHNlO1xuICBwdWJsaWMgZnJlZVNjdWxwdE1vZGUgPSBmYWxzZTtcbiAgcHVibGljIHNlY3RvclNjb3JlczogbnVtYmVyW10gPSBuZXcgQXJyYXkoU0VDVE9SX0NPVU5UKS5maWxsKDApO1xuICBwdWJsaWMgc2VjdG9yTWVhblJhZGlpOiBudW1iZXJbXSA9IG5ldyBBcnJheShTRUNUT1JfQ09VTlQpLmZpbGwoMCk7XG5cbiAgcHVibGljIHBhcnRpY2xlczogR2FzUGFydGljbGVbXSA9IFtdO1xuICBwdWJsaWMgb3JiczogU3BlY3RydW1PcmJbXSA9IFtdO1xuICBwdWJsaWMgZmxhcmVzOiBTb2xhckZsYXJlW10gPSBbXTtcbiAgcHVibGljIGVkZGllczogR3Jhdml0eUVkZHlbXSA9IFtdO1xuICBwdWJsaWMgc3dlZXBUcmFpbDogU3dlZXBUcmFpbFBvaW50W10gPSBbXTtcbiAgcHVibGljIGZsb2F0aW5nVGV4dHM6IEZsb2F0aW5nVGV4dFtdID0gW107XG5cbiAgcHVibGljIGNvbXBhbmlvbjogQ29tcGFuaW9uU3RhciA9IHtcbiAgICBlbmFibGVkOiBmYWxzZSxcbiAgICBhbmdsZTogMCxcbiAgICBvcmJpdFJhZGl1czogMC4zNCxcbiAgICBhbmd1bGFyU3BlZWQ6IDEuMDUsXG4gICAgeDogMCxcbiAgICB5OiAwLFxuICB9O1xuXG4gIHB1YmxpYyBzdG9ybTogTWFnbmV0aWNTdG9ybSA9IHtcbiAgICBzdGF0ZTogJ2NhbG0nLFxuICAgIHRpbWVyOiAwLFxuICAgIGNvb2xkb3duOiAxMSxcbiAgICB3YXJuaW5nRHVyYXRpb246IDIuNixcbiAgICBhY3RpdmVEdXJhdGlvbjogNS41LFxuICB9O1xuXG4gIC8vIEludGVyYWN0aXZlIHR1dG9yaWFsIHN0YXRlICgtMSA9IGNvbXBsZXRlZC9za2lwcGVkKVxuICBwdWJsaWMgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHVibGljIHR1dG9yaWFsSGFzU3dlcHQgPSBmYWxzZTtcbiAgcHVibGljIHR1dG9yaWFsQ29sbGVjdGVkT3JiID0gZmFsc2U7XG5cbiAgcHVibGljIHBvaW50ZXIgPSB7IHg6IDAsIHk6IDAsIGFjdGl2ZTogZmFsc2UgfTtcbiAgcHJpdmF0ZSBuZXh0RW50aXR5SWQgPSAxO1xuICBwcml2YXRlIG9yYlNwYXduVGltZXIgPSAyLjU7XG4gIHByaXZhdGUgZmxhcmVTcGF3blRpbWVyID0gNi4wO1xuICBwcml2YXRlIGVkZHlTcGF3blRpbWVyID0gOC4wO1xuICBwcml2YXRlIGVuZXJneVRpY2tBY2N1bSA9IDA7XG4gIHByaXZhdGUgbGFzdFJlc29uYW5jZUNoaW1lQXQgPSAwO1xuICBwcml2YXRlIGNhbGxiYWNrczogU2ltQ2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogU2ltQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5pbml0UGFydGljbGVzKDApO1xuICB9XG5cbiAgcHVibGljIGdldCBzdGFnZSgpOiBTdGFnZUNvbmZpZyB7XG4gICAgcmV0dXJuIFNUQUdFU1tNYXRoLm1pbih0aGlzLnN0YWdlSW5kZXgsIFNUQUdFUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcHJldkN4ID0gdGhpcy5jeDtcbiAgICBjb25zdCBwcmV2Q3kgPSB0aGlzLmN5O1xuICAgIGNvbnN0IHByZXZTY2FsZSA9IHRoaXMuYmFzZVNjYWxlIHx8IDIwMDtcblxuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIHdpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDMyMCwgaGVpZ2h0KTtcbiAgICB0aGlzLmN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICB0aGlzLmN5ID0gdGhpcy5oZWlnaHQgKiAwLjU7XG5cbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgLy8gTGVhdmUgY29tZm9ydGFibGUgcm9vbSBmb3IgSFVEIHRvcC9ib3R0b20gYmFycyBvbiBib3RoIGxhbmRzY2FwZSBhbmQgcG9ydHJhaXRcbiAgICB0aGlzLmJhc2VTY2FsZSA9IE1hdGgubWF4KDEwNSwgTWF0aC5taW4oMjU1LCBtaW5EaW0gKiAwLjM0KSk7XG5cbiAgICBjb25zdCByYXRpbyA9IHRoaXMuYmFzZVNjYWxlIC8gcHJldlNjYWxlO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgcC54ID0gdGhpcy5jeCArIChwLnggLSBwcmV2Q3gpICogcmF0aW87XG4gICAgICBwLnkgPSB0aGlzLmN5ICsgKHAueSAtIHByZXZDeSkgKiByYXRpbztcbiAgICAgIHAucHJldlggPSBwLng7XG4gICAgICBwLnByZXZZID0gcC55O1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IG8gb2YgdGhpcy5vcmJzKSB7XG4gICAgICBvLnggPSB0aGlzLmN4ICsgKG8ueCAtIHByZXZDeCkgKiByYXRpbztcbiAgICAgIG8ueSA9IHRoaXMuY3kgKyAoby55IC0gcHJldkN5KSAqIHJhdGlvO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGUgb2YgdGhpcy5lZGRpZXMpIHtcbiAgICAgIGUueCA9IHRoaXMuY3ggKyAoZS54IC0gcHJldkN4KSAqIHJhdGlvO1xuICAgICAgZS55ID0gdGhpcy5jeSArIChlLnkgLSBwcmV2Q3kpICogcmF0aW87XG4gICAgfVxuICAgIHRoaXMudXBkYXRlQ29tcGFuaW9uUG9zKCk7XG4gIH1cblxuICBwdWJsaWMgbG9hZFN0YWdlKGluZGV4OiBudW1iZXIsIHJlc2V0UGFydGljbGVzID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKGluZGV4LCBTVEFHRVMubGVuZ3RoIC0gMSkpO1xuICAgIHRoaXMuc3RhZ2VDbGVhcmVkID0gZmFsc2U7XG4gICAgdGhpcy5mcmVlU2N1bHB0TW9kZSA9IGZhbHNlO1xuICAgIHRoaXMucmVzb25hbmNlSG9sZFRpbWVyID0gMDtcbiAgICB0aGlzLmZsYXJlcyA9IFtdO1xuICAgIHRoaXMuZWRkaWVzID0gW107XG4gICAgdGhpcy5vcmJzID0gW107XG4gICAgdGhpcy5vcmJTcGF3blRpbWVyID0gMS42O1xuICAgIHRoaXMuZmxhcmVTcGF3blRpbWVyID0gNS41O1xuICAgIHRoaXMuZWRkeVNwYXduVGltZXIgPSA3LjA7XG4gICAgdGhpcy5zdG9ybS5zdGF0ZSA9ICdjYWxtJztcbiAgICB0aGlzLnN0b3JtLmNvb2xkb3duID0gOS41O1xuICAgIHRoaXMuc3Rvcm0udGltZXIgPSAwO1xuXG4gICAgaWYgKHJlc2V0UGFydGljbGVzKSB7XG4gICAgICB0aGlzLmluaXRQYXJ0aWNsZXModGhpcy5zdGFnZUluZGV4KTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biAyIGluaXRpYWwgd2F2ZWxlbmd0aCBvcmJzIHNvIHRoZSBuZWJ1bGEgaW1tZWRpYXRlbHkgaGFzIHJld2FyZGluZyB0YXJnZXRzXG4gICAgdGhpcy5zcGF3blNwZWN0cnVtT3JiKCk7XG4gICAgdGhpcy5zcGF3blNwZWN0cnVtT3JiKCk7XG5cbiAgICAvLyBUcmlnZ2VyIHN0YWdlLWFwcHJvcHJpYXRlIEstMTIgY29uY2VwdCBleHBsYW5hdGlvbnMgd2hlbiBwbGF5aW5nXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHN0ID0gdGhpcy5zdGFnZTtcbiAgICAgIGlmIChzdC5oYXNDb21wYW5pb25IaW50KSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFRyaWdnZXIoJ2NvbXBhbmlvbl9zdGFyJyk7XG4gICAgICB9IGVsc2UgaWYgKHN0Lmhhc0VkZGllcyAmJiAhc3QuaGFzU3Rvcm1zKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFRyaWdnZXIoJ2dyYXZpdHlfZWRkeScpO1xuICAgICAgfSBlbHNlIGlmIChzdC5oYXNTdG9ybXMpIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Db25jZXB0VHJpZ2dlcignbWFnbmV0aWNfc3Rvcm0nKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGluaXRQYXJ0aWNsZXMoc3RhZ2VJZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBQQVJUSUNMRV9DT1VOVDsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIFBBUlRJQ0xFX0NPVU5UO1xuICAgICAgY29uc3QgdGhldGEgPSB0ICogTWF0aC5QSSAqIDIgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjE4O1xuXG4gICAgICAvLyBEaXN0cmlidXRlIGFjcm9zcyBPIElJSSAoaW5uZXIgZW1lcmFsZC90ZWFsKSwgSC1hbHBoYSAob3V0ZXIgY3JpbXNvbi9tYWdlbnRhKSwgYW5kIE4gSUkvUyBJSSBhY2NlbnRzXG4gICAgICBsZXQgZWxlbWVudDogRWxlbWVudFR5cGU7XG4gICAgICBsZXQgbGF5ZXJPZmZzZXQ6IG51bWJlcjtcbiAgICAgIGlmIChpICUgMTAgPCA1KSB7XG4gICAgICAgIGVsZW1lbnQgPSAnb2lpaSc7XG4gICAgICAgIGxheWVyT2Zmc2V0ID0gLTAuOCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIH0gZWxzZSBpZiAoaSAlIDEwIDwgOSkge1xuICAgICAgICBlbGVtZW50ID0gJ2hhbHBoYSc7XG4gICAgICAgIGxheWVyT2Zmc2V0ID0gMC43NSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBlbGVtZW50ID0gJ25zaWknO1xuICAgICAgICBsYXllck9mZnNldCA9IDAuMSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNjtcbiAgICAgIH1cblxuICAgICAgLy8gU3RhcnQgYXMgYW4gdW5ldmVuLCB1bi1zY3VscHRlZCBSZWQgR2lhbnQgcHVmZiBzbyB0aGUgcGxheWVyIHZpc2libHkgc2N1bHB0cyBpdCBvbnRvIHRoZSB0YXJnZXQgc2hlbGxcbiAgICAgIGNvbnN0IGx1bXAgPVxuICAgICAgICBzdGFnZUlkeCA9PT0gMFxuICAgICAgICAgID8gMC40NCArIDAuMzggKiBNYXRoLnNpbigyICogdGhldGEgKyAwLjYpICsgMC4yMiAqIE1hdGguY29zKDMgKiB0aGV0YSlcbiAgICAgICAgICA6IHN0YWdlSWR4ID09PSAxXG4gICAgICAgICAgICA/IDAuNzggKyAwLjI4ICogTWF0aC5jb3MoMiAqIHRoZXRhKVxuICAgICAgICAgICAgOiAwLjQ4ICsgMC40MiAqIE1hdGguc2luKDMgKiB0aGV0YSAtIDAuNSk7XG5cbiAgICAgIGNvbnN0IHIgPSB0aGlzLmJhc2VTY2FsZSAqIE1hdGgubWF4KDAuMjYsIE1hdGgubWluKDEuMjQsIGx1bXAgKyBsYXllck9mZnNldCAqIDAuMTQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjE4KSk7XG4gICAgICBjb25zdCB4ID0gdGhpcy5jeCArIE1hdGguY29zKHRoZXRhKSAqIHI7XG4gICAgICBjb25zdCB5ID0gdGhpcy5jeSArIE1hdGguc2luKHRoZXRhKSAqIHI7XG5cbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICBwcmV2WDogeCxcbiAgICAgICAgcHJldlk6IHksXG4gICAgICAgIHZ4OiAtTWF0aC5zaW4odGhldGEpICogKDQgKyBNYXRoLnJhbmRvbSgpICogOCksXG4gICAgICAgIHZ5OiBNYXRoLmNvcyh0aGV0YSkgKiAoNCArIE1hdGgucmFuZG9tKCkgKiA4KSxcbiAgICAgICAgZWxlbWVudCxcbiAgICAgICAgc2l6ZTogZWxlbWVudCA9PT0gJ25zaWknID8gMTIgKyBNYXRoLnJhbmRvbSgpICogMTAgOiAxNSArIE1hdGgucmFuZG9tKCkgKiAxNixcbiAgICAgICAgYWxwaGE6IDAuNDggKyBNYXRoLnJhbmRvbSgpICogMC40MixcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgbGF5ZXJPZmZzZXQsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVDb21wYW5pb25Qb3MoKTtcbiAgICB0aGlzLmV2YWx1YXRlUmVzb25hbmNlKCk7XG4gIH1cblxuICBwdWJsaWMgYXBwbHlTd2VlcCh4OiBudW1iZXIsIHk6IG51bWJlciwgZHg6IG51bWJlciwgZHk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICB0aGlzLnBvaW50ZXIueCA9IHg7XG4gICAgdGhpcy5wb2ludGVyLnkgPSB5O1xuICAgIHRoaXMucG9pbnRlci5hY3RpdmUgPSB0cnVlO1xuXG4gICAgY29uc3Qgc3BlZWQgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgaWYgKHNwZWVkIDwgMC41KSByZXR1cm47XG5cbiAgICB0aGlzLnR1dG9yaWFsSGFzU3dlcHQgPSB0cnVlO1xuXG4gICAgY29uc3QgaW52ZXJ0ZWQgPSB0aGlzLnN0b3JtLnN0YXRlID09PSAnYWN0aXZlJztcbiAgICBjb25zdCBzaWduID0gaW52ZXJ0ZWQgPyAtMSA6IDE7XG4gICAgY29uc3QgZWZmRHggPSBkeCAqIHNpZ247XG4gICAgY29uc3QgZWZmRHkgPSBkeSAqIHNpZ247XG5cbiAgICB0aGlzLnN3ZWVwVHJhaWwucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIGFnZTogMCxcbiAgICAgIGludmVydGVkLFxuICAgICAgYnJ1c2g6IHRoaXMuYWN0aXZlQnJ1c2gsXG4gICAgfSk7XG4gICAgaWYgKHRoaXMuc3dlZXBUcmFpbC5sZW5ndGggPiA0Mikge1xuICAgICAgdGhpcy5zd2VlcFRyYWlsLnNoaWZ0KCk7XG4gICAgfVxuXG4gICAgaWYgKHNwZWVkID4gNCkge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25QbGF5U2Z4KCdzd2VlcCcpO1xuICAgIH1cblxuICAgIGNvbnN0IGJydXNoUmFkaXVzID1cbiAgICAgIHRoaXMuYWN0aXZlQnJ1c2ggPT09ICdzdGFiaWxpemVyJ1xuICAgICAgICA/IHRoaXMuYmFzZVNjYWxlICogMC41NlxuICAgICAgICA6IHRoaXMuYWN0aXZlQnJ1c2ggPT09ICd0b3JvaWRhbCdcbiAgICAgICAgICA/IHRoaXMuYmFzZVNjYWxlICogMC41MlxuICAgICAgICAgIDogdGhpcy5iYXNlU2NhbGUgKiAwLjQ0O1xuICAgIGNvbnN0IHIyID0gYnJ1c2hSYWRpdXMgKiBicnVzaFJhZGl1cztcbiAgICBjb25zdCBzdHJlbmd0aCA9IHRoaXMuYWN0aXZlQnJ1c2ggPT09ICdkaXBvbGUnID8gMS41NSA6IDEuMzU7XG5cbiAgICAvLyBNaXJyb3IgcG9pbnQgZm9yIERpcG9sZSBQaW5jaCBicnVzaFxuICAgIGNvbnN0IG14ID0gMiAqIHRoaXMuY3ggLSB4O1xuICAgIGNvbnN0IG15ID0gMiAqIHRoaXMuY3kgLSB5O1xuXG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0YWdlO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnBhcnRpY2xlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgY29uc3QgcHggPSBwLnggLSB4O1xuICAgICAgY29uc3QgcHkgPSBwLnkgLSB5O1xuICAgICAgY29uc3QgZGlzdDIgPSBweCAqIHB4ICsgcHkgKiBweTtcblxuICAgICAgaWYgKGRpc3QyIDwgcjIpIHtcbiAgICAgICAgY29uc3QgZmFsbG9mZiA9IDEgLSBNYXRoLnNxcnQoZGlzdDIpIC8gYnJ1c2hSYWRpdXM7XG4gICAgICAgIGNvbnN0IHcgPSBmYWxsb2ZmICogZmFsbG9mZjtcblxuICAgICAgICBpZiAodGhpcy5hY3RpdmVCcnVzaCA9PT0gJ3Rvcm9pZGFsJykge1xuICAgICAgICAgIC8vIFRhbmdlbnRpYWwgc3dpcmwgYXJvdW5kIGNlbnRlciArIGRyYWcgZGlyZWN0aW9uXG4gICAgICAgICAgY29uc3QgcnggPSBwLnggLSB0aGlzLmN4O1xuICAgICAgICAgIGNvbnN0IHJ5ID0gcC55IC0gdGhpcy5jeTtcbiAgICAgICAgICBjb25zdCByTGVuID0gTWF0aC5oeXBvdChyeCwgcnkpIHx8IDE7XG4gICAgICAgICAgLy8gQ3Jvc3MgcHJvZHVjdCB0byBkZXRlcm1pbmUgQ1cgdnMgQ0NXIHN3aXJsIGZyb20gZHJhZ1xuICAgICAgICAgIGNvbnN0IGNyb3NzID0gKHJ4ICogZWZmRHkgLSByeSAqIGVmZkR4KSA+PSAwID8gMSA6IC0xO1xuICAgICAgICAgIGNvbnN0IHR4ID0gKC1yeSAvIHJMZW4pICogY3Jvc3M7XG4gICAgICAgICAgY29uc3QgdHkgPSAocnggLyByTGVuKSAqIGNyb3NzO1xuICAgICAgICAgIHAudnggKz0gKHR4ICogc3BlZWQgKiAxLjE1ICsgZWZmRHggKiAwLjQ1KSAqIHcgKiAyLjI7XG4gICAgICAgICAgcC52eSArPSAodHkgKiBzcGVlZCAqIDEuMTUgKyBlZmZEeSAqIDAuNDUpICogdyAqIDIuMjtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZUJydXNoID09PSAnc3RhYmlsaXplcicpIHtcbiAgICAgICAgICAvLyBTbW9vdGhseSBndWlkZSBwYXJ0aWNsZXMgdG93YXJkIHRoZSBleGFjdCB0YXJnZXQgbW9ycGhvbG9neSBjdXJ2ZSFcbiAgICAgICAgICBjb25zdCB0aGV0YSA9IE1hdGguYXRhbjIocC55IC0gdGhpcy5jeSwgcC54IC0gdGhpcy5jeCk7XG4gICAgICAgICAgY29uc3QgdGFyZ2V0UiA9IHN0LnRhcmdldFJhZGl1c0F0QW5nbGUodGhldGEsIHRoaXMuYmFzZVNjYWxlLCBwLmxheWVyT2Zmc2V0ICogMC40KTtcbiAgICAgICAgICBjb25zdCBjdXJSID0gTWF0aC5oeXBvdChwLnggLSB0aGlzLmN4LCBwLnkgLSB0aGlzLmN5KSB8fCAxO1xuICAgICAgICAgIGNvbnN0IGRpZmZSID0gdGFyZ2V0UiAtIGN1clI7XG4gICAgICAgICAgcC52eCArPSAoKHAueCAtIHRoaXMuY3gpIC8gY3VyUikgKiBkaWZmUiAqIHcgKiAwLjU1ICsgZWZmRHggKiB3ICogMC40O1xuICAgICAgICAgIHAudnkgKz0gKChwLnkgLSB0aGlzLmN5KSAvIGN1clIpICogZGlmZlIgKiB3ICogMC41NSArIGVmZkR5ICogdyAqIDAuNDtcbiAgICAgICAgICBwLnZ4ICo9IDEgLSAwLjE1ICogdztcbiAgICAgICAgICBwLnZ5ICo9IDEgLSAwLjE1ICogdztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBTdGFuZGFyZCBTd2VlcCBvciBEaXBvbGUgUGluY2ggcHJpbWFyeSBzaWRlXG4gICAgICAgICAgcC52eCArPSBlZmZEeCAqIHcgKiBzdHJlbmd0aCAqIDIuMTtcbiAgICAgICAgICBwLnZ5ICs9IGVmZkR5ICogdyAqIHN0cmVuZ3RoICogMi4xO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIERpcG9sZSBQaW5jaCBtaXJyb3JzIGZvcmNlIHN5bW1ldHJpY2FsbHkgb24gdGhlIG9wcG9zaXRlIHNpZGUgb2YgdGhlIHN0YXJcbiAgICAgIGlmICh0aGlzLmFjdGl2ZUJydXNoID09PSAnZGlwb2xlJykge1xuICAgICAgICBjb25zdCBtcHggPSBwLnggLSBteDtcbiAgICAgICAgY29uc3QgbXB5ID0gcC55IC0gbXk7XG4gICAgICAgIGNvbnN0IG1kaXN0MiA9IG1weCAqIG1weCArIG1weSAqIG1weTtcbiAgICAgICAgaWYgKG1kaXN0MiA8IHIyKSB7XG4gICAgICAgICAgY29uc3QgbWZhbGxvZmYgPSAxIC0gTWF0aC5zcXJ0KG1kaXN0MikgLyBicnVzaFJhZGl1cztcbiAgICAgICAgICBjb25zdCBtdyA9IG1mYWxsb2ZmICogbWZhbGxvZmY7XG4gICAgICAgICAgcC52eCAtPSBlZmZEeCAqIG13ICogc3RyZW5ndGggKiAyLjE7XG4gICAgICAgICAgcC52eSAtPSBlZmZEeSAqIG13ICogc3RyZW5ndGggKiAyLjE7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDb2xsZWN0IGFueSB3YXZlbGVuZ3RoIG9yYnMgdG91Y2hlZCBieSB0aGUgc3dlZXBcbiAgICB0aGlzLmNoZWNrT3JiQ29sbGVjdGlvbih4LCB5LCA0Mik7XG5cbiAgICAvLyBEZWZsZWN0IGNoYXJnaW5nIFNvbGFyIEZsYXJlcyBpZiBzd2VwdCBhY3Jvc3NcbiAgICBmb3IgKGNvbnN0IGZsYXJlIG9mIHRoaXMuZmxhcmVzKSB7XG4gICAgICBpZiAoZmxhcmUuZGVmbGVjdGVkKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGRpc3RGcm9tQ29yZSA9IE1hdGguaHlwb3QoeCAtIHRoaXMuY3gsIHkgLSB0aGlzLmN5KTtcbiAgICAgIGlmIChkaXN0RnJvbUNvcmUgPiAyNCAmJiBkaXN0RnJvbUNvcmUgPCB0aGlzLmJhc2VTY2FsZSAqIDEuMjUpIHtcbiAgICAgICAgY29uc3QgcEFuZ2xlID0gTWF0aC5hdGFuMih5IC0gdGhpcy5jeSwgeCAtIHRoaXMuY3gpO1xuICAgICAgICBjb25zdCBhbmdsZURpZmYgPSBNYXRoLmFicyhub3JtYWxpemVBbmdsZShwQW5nbGUgLSBmbGFyZS5hbmdsZSkpO1xuICAgICAgICBpZiAoYW5nbGVEaWZmIDwgZmxhcmUud2lkdGggKiAwLjc1KSB7XG4gICAgICAgICAgZmxhcmUuZGVmbGVjdGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmVuZXJneSArPSA4O1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMzU7XG4gICAgICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoeCwgeSwgJ0ZsYXJlIERlZmxlY3RlZCEgKzgnLCAnIzAwZjVkNCcpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheVNmeCgnY29sbGVjdCcpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRGlzc2lwYXRlIFJvZ3VlIEdyYXZpdHkgRWRkaWVzIGlmIHN3ZXB0IGFjcm9zc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmVkZGllcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZWRkeSA9IHRoaXMuZWRkaWVzW2ldO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QoeCAtIGVkZHkueCwgeSAtIGVkZHkueSk7XG4gICAgICBpZiAoZCA8IGVkZHkucmFkaXVzICsgMjYpIHtcbiAgICAgICAgZWRkeS5saWZlICs9IHRoaXMuYWN0aXZlQnJ1c2ggPT09ICdzdGFiaWxpemVyJyA/IDIuNCA6IDAuNzU7XG4gICAgICAgIGlmIChlZGR5LmxpZmUgPj0gZWRkeS5tYXhMaWZlKSB7XG4gICAgICAgICAgdGhpcy5lbmVyZ3kgKz0gMTA7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSA0NTtcbiAgICAgICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChlZGR5LngsIGVkZHkueSwgJ0VkZHkgQ2xlYXJlZCEgKzEwJywgJyNhODU1ZjcnKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlTZngoJ2NvbGxlY3QnKTtcbiAgICAgICAgICB0aGlzLmVkZGllcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdGFwQXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMucG9pbnRlci54ID0geDtcbiAgICB0aGlzLnBvaW50ZXIueSA9IHk7XG4gICAgdGhpcy5jaGVja09yYkNvbGxlY3Rpb24oeCwgeSwgNTIpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja09yYkNvbGxlY3Rpb24oeDogbnVtYmVyLCB5OiBudW1iZXIsIHJhZGl1c1BhZDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMub3Jicy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgb3JiID0gdGhpcy5vcmJzW2ldO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QoeCAtIG9yYi54LCB5IC0gb3JiLnkpO1xuICAgICAgaWYgKGQgPD0gb3JiLnJhZGl1cyArIHJhZGl1c1BhZCkge1xuICAgICAgICB0aGlzLm9yYnMuc3BsaWNlKGksIDEpO1xuICAgICAgICB0aGlzLnNwZWN0cmFbb3JiLmVsZW1lbnRdICs9IDE7XG4gICAgICAgIHRoaXMuZW5lcmd5ICs9IDEyO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDUwO1xuICAgICAgICB0aGlzLnR1dG9yaWFsQ29sbGVjdGVkT3JiID0gdHJ1ZTtcbiAgICAgICAgY29uc3QgY29sb3IgPVxuICAgICAgICAgIG9yYi5lbGVtZW50ID09PSAnb2lpaScgPyAnIzAwZjVkNCcgOiBvcmIuZWxlbWVudCA9PT0gJ2hhbHBoYScgPyAnI2ZmMmE4NScgOiAnI2MwODRmYyc7XG4gICAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KG9yYi54LCBvcmIueSwgYCR7b3JiLmxhYmVsfSArMWAsIGNvbG9yKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QbGF5U2Z4KCdjb2xsZWN0Jyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGFkZEZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5mbG9hdGluZ1RleHRzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB2eTogLTI4LFxuICAgICAgdGV4dCxcbiAgICAgIGNvbG9yLFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiAxLjM1LFxuICAgIH0pO1xuICAgIGlmICh0aGlzLmZsb2F0aW5nVGV4dHMubGVuZ3RoID4gMTgpIHtcbiAgICAgIHRoaXMuZmxvYXRpbmdUZXh0cy5zaGlmdCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihkdCwgMC4wNSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcblxuICAgIC8vIEZhZGUgc3dlZXAgdHJhaWxcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zd2VlcFRyYWlsLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLnN3ZWVwVHJhaWxbaV0uYWdlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnN3ZWVwVHJhaWxbaV0uYWdlID4gMC41NSkge1xuICAgICAgICB0aGlzLnN3ZWVwVHJhaWwuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyB0ZXh0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsb2F0aW5nVGV4dHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGZ0ID0gdGhpcy5mbG9hdGluZ1RleHRzW2ldO1xuICAgICAgZnQuYWdlICs9IGNsYW1wZWREdDtcbiAgICAgIGZ0LnkgKz0gZnQudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAoZnQuYWdlID49IGZ0Lm1heEFnZSkge1xuICAgICAgICB0aGlzLmZsb2F0aW5nVGV4dHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENvbXBhbmlvbiBTdGFyIG9yYml0XG4gICAgaWYgKHRoaXMuY29tcGFuaW9uLmVuYWJsZWQgfHwgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuY29tcGFuaW9uLmFuZ2xlICs9IHRoaXMuY29tcGFuaW9uLmFuZ3VsYXJTcGVlZCAqIGNsYW1wZWREdDtcbiAgICAgIHRoaXMudXBkYXRlQ29tcGFuaW9uUG9zKCk7XG4gICAgfVxuXG4gICAgLy8gVGl0bGUgc2NyZWVuIGdlbnRsZSBhbWJpZW50IG5lYnVsYSBzd2lybFxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdGVwVGl0bGVBbWJpZW50KGNsYW1wZWREdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0YWdlO1xuXG4gICAgLy8gVXBkYXRlIE1hZ25ldGljIFN0b3JtIChGbHV4IFN1cmdlKSBjeWNsZSBvbiBzdGFnZXMgdGhhdCBlbmFibGUgaXRcbiAgICBpZiAoc3QuaGFzU3Rvcm1zICYmICF0aGlzLmZyZWVTY3VscHRNb2RlKSB7XG4gICAgICB0aGlzLnVwZGF0ZU1hZ25ldGljU3Rvcm0oY2xhbXBlZER0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdG9ybS5zdGF0ZSA9ICdjYWxtJztcbiAgICB9XG5cbiAgICAvLyBTcGF3biAmIHVwZGF0ZSBXYXZlbGVuZ3RoIFNwZWN0cmEgb3Jic1xuICAgIHRoaXMub3JiU3Bhd25UaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgaWYgKHRoaXMub3JiU3Bhd25UaW1lciA8PSAwICYmIHRoaXMub3Jicy5sZW5ndGggPCA0KSB7XG4gICAgICB0aGlzLnNwYXduU3BlY3RydW1PcmIoKTtcbiAgICAgIHRoaXMub3JiU3Bhd25UaW1lciA9IDQuMiArIE1hdGgucmFuZG9tKCkgKiAyLjQ7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlT3JicyhjbGFtcGVkRHQpO1xuXG4gICAgLy8gU3Bhd24gJiB1cGRhdGUgU29sYXIgRmxhcmVzXG4gICAgaWYgKHN0Lmhhc0ZsYXJlcyAmJiB0aGlzLnR1dG9yaWFsU3RlcCA8IDApIHtcbiAgICAgIHRoaXMuZmxhcmVTcGF3blRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmZsYXJlU3Bhd25UaW1lciA8PSAwICYmIHRoaXMuZmxhcmVzLmxlbmd0aCA8IDEpIHtcbiAgICAgICAgdGhpcy5zcGF3blNvbGFyRmxhcmUoKTtcbiAgICAgICAgdGhpcy5mbGFyZVNwYXduVGltZXIgPSA4LjUgKyBNYXRoLnJhbmRvbSgpICogMy41O1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnVwZGF0ZUZsYXJlcyhjbGFtcGVkRHQpO1xuXG4gICAgLy8gU3Bhd24gJiB1cGRhdGUgUm9ndWUgR3Jhdml0eSBFZGRpZXNcbiAgICBpZiAoc3QuaGFzRWRkaWVzICYmIHRoaXMudHV0b3JpYWxTdGVwIDwgMCkge1xuICAgICAgdGhpcy5lZGR5U3Bhd25UaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5lZGR5U3Bhd25UaW1lciA8PSAwICYmIHRoaXMuZWRkaWVzLmxlbmd0aCA8IDIpIHtcbiAgICAgICAgdGhpcy5zcGF3bkdyYXZpdHlFZGR5KCk7XG4gICAgICAgIHRoaXMuZWRkeVNwYXduVGltZXIgPSA5LjAgKyBNYXRoLnJhbmRvbSgpICogMy4wO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnVwZGF0ZUVkZGllcyhjbGFtcGVkRHQpO1xuXG4gICAgLy8gSW50ZWdyYXRlIGlvbml6ZWQgZ2FzIHBhcnRpY2xlc1xuICAgIHRoaXMuc3RlcFBhcnRpY2xlcyhjbGFtcGVkRHQpO1xuXG4gICAgLy8gRXZhbHVhdGUgUmVzb25hbmNlIE1hc3RlcnlcbiAgICB0aGlzLmV2YWx1YXRlUmVzb25hbmNlKCk7XG5cbiAgICAvLyBQYXNzaXZlIFN0ZWxsYXIgRW5lcmd5ICYgU2NvcmUgZnJvbSBoaWdoIHJlc29uYW5jZVxuICAgIHRoaXMuZW5lcmd5VGlja0FjY3VtICs9IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy5lbmVyZ3lUaWNrQWNjdW0gPj0gMS4wKSB7XG4gICAgICB0aGlzLmVuZXJneVRpY2tBY2N1bSAtPSAxLjA7XG4gICAgICBpZiAodGhpcy5yZXNvbmFuY2UgPj0gNTUpIHtcbiAgICAgICAgY29uc3QgZ2FpbiA9IHRoaXMucmVzb25hbmNlID49IHN0LnRhcmdldFJlc29uYW5jZSA/IDQgOiAyO1xuICAgICAgICB0aGlzLmVuZXJneSArPSBnYWluO1xuICAgICAgICB0aGlzLnNjb3JlICs9IGdhaW4gKiA1O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN0YWdlIFJlc29uYW5jZSBMb2NrIGNoZWNrXG4gICAgaWYgKCF0aGlzLnN0YWdlQ2xlYXJlZCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA8IDApIHtcbiAgICAgIGlmICh0aGlzLnJlc29uYW5jZSA+PSBzdC50YXJnZXRSZXNvbmFuY2UpIHtcbiAgICAgICAgaWYgKHRoaXMucmVzb25hbmNlSG9sZFRpbWVyID09PSAwICYmIHRoaXMudGltZSAtIHRoaXMubGFzdFJlc29uYW5jZUNoaW1lQXQgPiAzKSB7XG4gICAgICAgICAgdGhpcy5sYXN0UmVzb25hbmNlQ2hpbWVBdCA9IHRoaXMudGltZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblBsYXlTZngoJ3Jlc29uYW5jZScpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMucmVzb25hbmNlSG9sZFRpbWVyICs9IGNsYW1wZWREdDtcbiAgICAgICAgaWYgKHRoaXMucmVzb25hbmNlSG9sZFRpbWVyID49IHN0LmhvbGREdXJhdGlvbikge1xuICAgICAgICAgIHRoaXMuc3RhZ2VDbGVhcmVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmVuZXJneSArPSBzdC5yZXdhcmRFbmVyZ3k7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSAyNTAgKyBNYXRoLnJvdW5kKHRoaXMucmVzb25hbmNlICogNCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QbGF5U2Z4KCdjbGVhcicpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhZ2VDbGVhcihzdCwgTWF0aC5yb3VuZCh0aGlzLnJlc29uYW5jZSkpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJlc29uYW5jZUhvbGRUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMucmVzb25hbmNlSG9sZFRpbWVyIC0gY2xhbXBlZER0ICogMC43KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBUaXRsZUFtYmllbnQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldFN0YWdlID0gU1RBR0VTWzNdOyAvLyBMdXNoIEJ1dHRlcmZseS9Ib3VyZ2xhc3MgcHJldmlldyBvbiB0aXRsZSBzY3JlZW5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucGFydGljbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLnByZXZYID0gcC54O1xuICAgICAgcC5wcmV2WSA9IHAueTtcbiAgICAgIGNvbnN0IGR4ID0gcC54IC0gdGhpcy5jeDtcbiAgICAgIGNvbnN0IGR5ID0gcC55IC0gdGhpcy5jeTtcbiAgICAgIGNvbnN0IHIgPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICAgIGNvbnN0IHRoZXRhID0gTWF0aC5hdGFuMihkeSwgZHgpO1xuICAgICAgY29uc3QgdGFyZ2V0UiA9IHRhcmdldFN0YWdlLnRhcmdldFJhZGl1c0F0QW5nbGUodGhldGEsIHRoaXMuYmFzZVNjYWxlICogMS4wOCwgcC5sYXllck9mZnNldCAqIDAuNSk7XG4gICAgICBjb25zdCByYWRpYWxQdWxsID0gKHRhcmdldFIgLSByKSAqIDAuOTtcbiAgICAgIGNvbnN0IHN3aXJsID0gMTg7XG4gICAgICBwLnZ4ICs9ICgoZHggLyByKSAqIHJhZGlhbFB1bGwgLSAoZHkgLyByKSAqIHN3aXJsKSAqIGR0O1xuICAgICAgcC52eSArPSAoKGR5IC8gcikgKiByYWRpYWxQdWxsICsgKGR4IC8gcikgKiBzd2lybCkgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NjtcbiAgICAgIHAudnkgKj0gMC45NjtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbWF4UiA9IHRoaXMuYmFzZVNjYWxlICogMS40ODtcbiAgICBjb25zdCBtaW5SID0gdGhpcy5iYXNlU2NhbGUgKiAwLjE2O1xuICAgIGNvbnN0IGlzQnV0dGVyZmx5ID0gdGhpcy5zdGFnZS5pZCA9PT0gJ2J1dHRlcmZseSc7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucGFydGljbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLnByZXZYID0gcC54O1xuICAgICAgcC5wcmV2WSA9IHAueTtcblxuICAgICAgY29uc3QgZHggPSBwLnggLSB0aGlzLmN4O1xuICAgICAgY29uc3QgZHkgPSBwLnkgLSB0aGlzLmN5O1xuICAgICAgY29uc3QgciA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICAgICAgY29uc3QgbnggPSBkeCAvIHI7XG4gICAgICBjb25zdCBueSA9IGR5IC8gcjtcblxuICAgICAgLy8gR2VudGxlIFdoaXRlIER3YXJmIFVWIHJhZGlhdGlvbiBwcmVzc3VyZSAob3V0d2FyZCBuZWFyIGNvcmUsIHNvZnQgZ3Jhdml0eSBjb250YWlubWVudCBmYXIgb3V0KVxuICAgICAgaWYgKHIgPCBtaW5SKSB7XG4gICAgICAgIGNvbnN0IHB1c2ggPSAobWluUiAtIHIpICogNS4yO1xuICAgICAgICBwLnZ4ICs9IG54ICogcHVzaCAqIGR0O1xuICAgICAgICBwLnZ5ICs9IG55ICogcHVzaCAqIGR0O1xuICAgICAgfSBlbHNlIGlmIChyID4gbWF4Uikge1xuICAgICAgICBjb25zdCBwdWxsID0gKHIgLSBtYXhSKSAqIDMuODtcbiAgICAgICAgcC52eCAtPSBueCAqIHB1bGwgKiBkdDtcbiAgICAgICAgcC52eSAtPSBueSAqIHB1bGwgKiBkdDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFN1YnRsZSBvcmdhbmljIHRoZXJtYWwgc2hpbW1lciAmIGdlbnRsZSBvcmJpdGFsIGRyaWZ0XG4gICAgICAgIGNvbnN0IHNoaW1tZXIgPSBNYXRoLnNpbih0aGlzLnRpbWUgKiAxLjYgKyBwLnBoYXNlKSAqIDc7XG4gICAgICAgIHAudnggKz0gKC1ueSAqIDYuNSArIG54ICogc2hpbW1lcikgKiBkdDtcbiAgICAgICAgcC52eSArPSAobnggKiA2LjUgKyBueSAqIHNoaW1tZXIpICogZHQ7XG4gICAgICB9XG5cbiAgICAgIC8vIENvbXBhbmlvbi1TdGFyIE9yYml0YWwgV2luZCBXYWtlOlxuICAgICAgLy8gTmF0dXJhbGx5IHBpbmNoZXMgdGhlIGVxdWF0b3JpYWwgd2Fpc3QgYW5kIGNoYW5uZWxzIGdhcyBpbnRvIGJpcG9sYXIgbG9iZXMhXG4gICAgICBpZiAodGhpcy5jb21wYW5pb24uZW5hYmxlZCkge1xuICAgICAgICBjb25zdCB0aGV0YSA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICAgICAgLy8gRm9yIEhvdXJnbGFzcyAodmVydGljYWwgcG9sZXMpLCBwaW5jaCBob3Jpem9udGFsIGF4aXM7IGZvciBCdXR0ZXJmbHkgKGhvcml6b250YWwgd2luZ3MpLCBwaW5jaCB2ZXJ0aWNhbCBheGlzXG4gICAgICAgIGNvbnN0IHdhaXN0RmFjdG9yID0gaXNCdXR0ZXJmbHkgPyBNYXRoLnNpbih0aGV0YSkgKiBNYXRoLnNpbih0aGV0YSkgOiBNYXRoLmNvcyh0aGV0YSkgKiBNYXRoLmNvcyh0aGV0YSk7XG4gICAgICAgIGNvbnN0IHBvbGVGYWN0b3IgPSAxIC0gd2Fpc3RGYWN0b3I7XG5cbiAgICAgICAgY29uc3QgZGVzaXJlZFBpbmNoUiA9IHRoaXMuYmFzZVNjYWxlICogMC4zNDtcbiAgICAgICAgY29uc3QgZGVzaXJlZExvYmVSID0gdGhpcy5iYXNlU2NhbGUgKiAwLjk4O1xuICAgICAgICBjb25zdCBjb21wVGFyZ2V0UiA9IGRlc2lyZWRQaW5jaFIgKiB3YWlzdEZhY3RvciArIGRlc2lyZWRMb2JlUiAqIHBvbGVGYWN0b3I7XG5cbiAgICAgICAgY29uc3QgZm9yY2UgPSAoY29tcFRhcmdldFIgLSByKSAqIDAuNzI7XG4gICAgICAgIHAudnggKz0gbnggKiBmb3JjZSAqIGR0O1xuICAgICAgICBwLnZ5ICs9IG55ICogZm9yY2UgKiBkdDtcblxuICAgICAgICAvLyBTdWJ0bGUgbG9jYWwgb3JiaXRhbCB3YWtlIHN3aXJsIG5lYXIgdGhlIGNvbXBhbmlvbiBzdGFyIGl0c2VsZlxuICAgICAgICBjb25zdCBjZHggPSBwLnggLSB0aGlzLmNvbXBhbmlvbi54O1xuICAgICAgICBjb25zdCBjZHkgPSBwLnkgLSB0aGlzLmNvbXBhbmlvbi55O1xuICAgICAgICBjb25zdCBjZCA9IE1hdGguaHlwb3QoY2R4LCBjZHkpO1xuICAgICAgICBpZiAoY2QgPCB0aGlzLmJhc2VTY2FsZSAqIDAuMzggJiYgY2QgPiA0KSB7XG4gICAgICAgICAgY29uc3Qgd2FrZSA9ICgxIC0gY2QgLyAodGhpcy5iYXNlU2NhbGUgKiAwLjM4KSkgKiA0NTtcbiAgICAgICAgICBwLnZ4ICs9ICgtY2R5IC8gY2QpICogd2FrZSAqIGR0O1xuICAgICAgICAgIHAudnkgKz0gKGNkeCAvIGNkKSAqIHdha2UgKiBkdDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBBY3RpdmUgU29sYXIgRmxhcmUgcmFkaWFsIHBsYXNtYSBwdXNoXG4gICAgICBmb3IgKGxldCBmID0gMDsgZiA8IHRoaXMuZmxhcmVzLmxlbmd0aDsgZisrKSB7XG4gICAgICAgIGNvbnN0IGZsYXJlID0gdGhpcy5mbGFyZXNbZl07XG4gICAgICAgIGlmIChmbGFyZS5zdGF0ZSAhPT0gJ2FjdGl2ZScgfHwgZmxhcmUuZGVmbGVjdGVkKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgdGhldGEgPSBNYXRoLmF0YW4yKGR5LCBkeCk7XG4gICAgICAgIGNvbnN0IGRpZmYgPSBNYXRoLmFicyhub3JtYWxpemVBbmdsZSh0aGV0YSAtIGZsYXJlLmFuZ2xlKSk7XG4gICAgICAgIGlmIChkaWZmIDwgZmxhcmUud2lkdGggKiAwLjU1KSB7XG4gICAgICAgICAgY29uc3QgYmxhc3QgPSAoMSAtIGRpZmYgLyAoZmxhcmUud2lkdGggKiAwLjU1KSkgKiAyOTA7XG4gICAgICAgICAgcC52eCArPSBueCAqIGJsYXN0ICogZHQ7XG4gICAgICAgICAgcC52eSArPSBueSAqIGJsYXN0ICogZHQ7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUm9ndWUgR3Jhdml0eSBFZGRpZXMgcHVsbCAmIHN3aXJsIG5lYXJieSBpb25pemVkIGdhc1xuICAgICAgZm9yIChsZXQgZSA9IDA7IGUgPCB0aGlzLmVkZGllcy5sZW5ndGg7IGUrKykge1xuICAgICAgICBjb25zdCBlZGR5ID0gdGhpcy5lZGRpZXNbZV07XG4gICAgICAgIGNvbnN0IGVkeCA9IGVkZHkueCAtIHAueDtcbiAgICAgICAgY29uc3QgZWR5ID0gZWRkeS55IC0gcC55O1xuICAgICAgICBjb25zdCBlZCA9IE1hdGguaHlwb3QoZWR4LCBlZHkpO1xuICAgICAgICBpZiAoZWQgPCBlZGR5LnJhZGl1cyAqIDEuNyAmJiBlZCA+IDYpIHtcbiAgICAgICAgICBjb25zdCBmYWN0b3IgPSAoMSAtIGVkIC8gKGVkZHkucmFkaXVzICogMS43KSkgKiBlZGR5LnN0cmVuZ3RoO1xuICAgICAgICAgIHAudnggKz0gKChlZHggLyBlZCkgKiBmYWN0b3IgLSAoZWR5IC8gZWQpICogZmFjdG9yICogMC45ICogZWRkeS5zcGluKSAqIGR0O1xuICAgICAgICAgIHAudnkgKz0gKChlZHkgLyBlZCkgKiBmYWN0b3IgKyAoZWR4IC8gZWQpICogZmFjdG9yICogMC45ICogZWRkeS5zcGluKSAqIGR0O1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFNtb290aCB2aXNjb3VzIGRhbXBpbmcgc28gc2N1bHB0ZWQgc2hhcGVzIGhvbGQgY2xlYW5seVxuICAgICAgY29uc3QgZHJhZyA9IE1hdGgucG93KDAuMjgsIGR0KTtcbiAgICAgIHAudnggKj0gZHJhZztcbiAgICAgIHAudnkgKj0gZHJhZztcblxuICAgICAgLy8gU3BlZWQgY2FwXG4gICAgICBjb25zdCBzcGQgPSBNYXRoLmh5cG90KHAudngsIHAudnkpO1xuICAgICAgaWYgKHNwZCA+IDMyMCkge1xuICAgICAgICBwLnZ4ID0gKHAudnggLyBzcGQpICogMzIwO1xuICAgICAgICBwLnZ5ID0gKHAudnkgLyBzcGQpICogMzIwO1xuICAgICAgfVxuXG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGV2YWx1YXRlUmVzb25hbmNlKCk6IHZvaWQge1xuICAgIGNvbnN0IHN1bXMgPSBuZXcgQXJyYXkoU0VDVE9SX0NPVU5UKS5maWxsKDApO1xuICAgIGNvbnN0IGNvdW50cyA9IG5ldyBBcnJheShTRUNUT1JfQ09VTlQpLmZpbGwoMCk7XG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0YWdlO1xuXG4gICAgbGV0IHRvdGFsQWxpZ25tZW50ID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucGFydGljbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBjb25zdCBkeCA9IHAueCAtIHRoaXMuY3g7XG4gICAgICBjb25zdCBkeSA9IHAueSAtIHRoaXMuY3k7XG4gICAgICBjb25zdCByID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgbGV0IHRoZXRhID0gTWF0aC5hdGFuMihkeSwgZHgpO1xuICAgICAgaWYgKHRoZXRhIDwgMCkgdGhldGEgKz0gTWF0aC5QSSAqIDI7XG5cbiAgICAgIGNvbnN0IHNlY3RvciA9IE1hdGgubWluKFNFQ1RPUl9DT1VOVCAtIDEsIE1hdGguZmxvb3IoKHRoZXRhIC8gKE1hdGguUEkgKiAyKSkgKiBTRUNUT1JfQ09VTlQpKTtcbiAgICAgIHN1bXNbc2VjdG9yXSArPSByO1xuICAgICAgY291bnRzW3NlY3Rvcl0gKz0gMTtcblxuICAgICAgY29uc3QgdGFyZ2V0UiA9IHN0LnRhcmdldFJhZGl1c0F0QW5nbGUodGhldGEsIHRoaXMuYmFzZVNjYWxlLCBwLmxheWVyT2Zmc2V0ICogMC4zNSk7XG4gICAgICBjb25zdCBlcnIgPSBNYXRoLmFicyhyIC0gdGFyZ2V0UikgLyAodGhpcy5iYXNlU2NhbGUgKiAwLjM0KTtcbiAgICAgIGNvbnN0IHNjb3JlID0gTWF0aC5tYXgoMCwgMSAtIGVyciAqIGVycik7XG4gICAgICB0b3RhbEFsaWdubWVudCArPSBzY29yZTtcbiAgICB9XG5cbiAgICBsZXQgY292ZXJlZFNlY3RvcnMgPSAwO1xuICAgIGZvciAobGV0IHMgPSAwOyBzIDwgU0VDVE9SX0NPVU5UOyBzKyspIHtcbiAgICAgIGNvbnN0IHRoZXRhID0gKChzICsgMC41KSAvIFNFQ1RPUl9DT1VOVCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHRhcmdldFIgPSBzdC50YXJnZXRSYWRpdXNBdEFuZ2xlKHRoZXRhLCB0aGlzLmJhc2VTY2FsZSwgMCk7XG4gICAgICBpZiAoY291bnRzW3NdID4gMCkge1xuICAgICAgICBjb25zdCBtZWFuUiA9IHN1bXNbc10gLyBjb3VudHNbc107XG4gICAgICAgIHRoaXMuc2VjdG9yTWVhblJhZGlpW3NdID0gbWVhblI7XG4gICAgICAgIGNvbnN0IGVyciA9IE1hdGguYWJzKG1lYW5SIC0gdGFyZ2V0UikgLyAodGhpcy5iYXNlU2NhbGUgKiAwLjMyKTtcbiAgICAgICAgdGhpcy5zZWN0b3JTY29yZXNbc10gPSBNYXRoLm1heCgwLCAxIC0gZXJyKTtcbiAgICAgICAgaWYgKGNvdW50c1tzXSA+PSA0KSBjb3ZlcmVkU2VjdG9ycysrO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZWN0b3JNZWFuUmFkaWlbc10gPSB0YXJnZXRSICogMC41O1xuICAgICAgICB0aGlzLnNlY3RvclNjb3Jlc1tzXSA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgYXZnUGFydGljbGVGaXQgPSB0b3RhbEFsaWdubWVudCAvIHRoaXMucGFydGljbGVzLmxlbmd0aDtcbiAgICBjb25zdCBjb3ZlcmFnZVJhdGlvID0gY292ZXJlZFNlY3RvcnMgLyBTRUNUT1JfQ09VTlQ7XG4gICAgY29uc3QgcmF3UmVzID0gKGF2Z1BhcnRpY2xlRml0ICogMC43OCArIGNvdmVyYWdlUmF0aW8gKiAwLjIyKSAqIDEwMDtcbiAgICAvLyBTbW9vdGggSFVEIHJlc29uYW5jZSByZWFkb3V0XG4gICAgdGhpcy5yZXNvbmFuY2UgPSB0aGlzLnJlc29uYW5jZSAqIDAuODYgKyBNYXRoLm1pbigxMDAsIHJhd1JlcyAqIDEuMTIpICogMC4xNDtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGVjdHJ1bU9yYigpOiB2b2lkIHtcbiAgICBjb25zdCB0aGV0YSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICBjb25zdCByID0gdGhpcy5iYXNlU2NhbGUgKiAoMC40OCArIE1hdGgucmFuZG9tKCkgKiAwLjQ1KTtcbiAgICBjb25zdCByb2xsID0gTWF0aC5yYW5kb20oKTtcbiAgICBjb25zdCBlbGVtZW50OiBFbGVtZW50VHlwZSA9IHJvbGwgPCAwLjQ2ID8gJ29paWknIDogcm9sbCA8IDAuODYgPyAnaGFscGhhJyA6ICduc2lpJztcbiAgICBjb25zdCBtZXRhID1cbiAgICAgIGVsZW1lbnQgPT09ICdvaWlpJ1xuICAgICAgICA/IHsgd2F2ZWxlbmd0aDogJzUwMC43IG5tJywgbGFiZWw6ICdbTyBJSUldJyB9XG4gICAgICAgIDogZWxlbWVudCA9PT0gJ2hhbHBoYSdcbiAgICAgICAgICA/IHsgd2F2ZWxlbmd0aDogJzY1Ni4zIG5tJywgbGFiZWw6ICdIXHUwM0IxJyB9XG4gICAgICAgICAgOiB7IHdhdmVsZW5ndGg6ICc2NTguNCBubScsIGxhYmVsOiAnW04gSUldJyB9O1xuXG4gICAgdGhpcy5vcmJzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dEVudGl0eUlkKyssXG4gICAgICB4OiB0aGlzLmN4ICsgTWF0aC5jb3ModGhldGEpICogcixcbiAgICAgIHk6IHRoaXMuY3kgKyBNYXRoLnNpbih0aGV0YSkgKiByLFxuICAgICAgdng6IC1NYXRoLnNpbih0aGV0YSkgKiAxNCxcbiAgICAgIHZ5OiBNYXRoLmNvcyh0aGV0YSkgKiAxNCxcbiAgICAgIGVsZW1lbnQsXG4gICAgICB3YXZlbGVuZ3RoOiBtZXRhLndhdmVsZW5ndGgsXG4gICAgICBsYWJlbDogbWV0YS5sYWJlbCxcbiAgICAgIHJhZGl1czogMTcsXG4gICAgICBwdWxzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgbGlmZTogMCxcbiAgICAgIG1heExpZmU6IDE2LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVPcmJzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5vcmJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBvcmIgPSB0aGlzLm9yYnNbaV07XG4gICAgICBvcmIubGlmZSArPSBkdDtcbiAgICAgIG9yYi5wdWxzZSArPSBkdCAqIDMuMjtcblxuICAgICAgLy8gR2VudGxlIG9yYml0YWwgZHJpZnQgYXJvdW5kIHRoZSBXaGl0ZSBEd2FyZlxuICAgICAgY29uc3QgZHggPSBvcmIueCAtIHRoaXMuY3g7XG4gICAgICBjb25zdCBkeSA9IG9yYi55IC0gdGhpcy5jeTtcbiAgICAgIGNvbnN0IHIgPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICAgIG9yYi52eCArPSAoLWR5IC8gcikgKiA0ICogZHQ7XG4gICAgICBvcmIudnkgKz0gKGR4IC8gcikgKiA0ICogZHQ7XG4gICAgICBvcmIudnggKj0gMC45ODU7XG4gICAgICBvcmIudnkgKj0gMC45ODU7XG4gICAgICBvcmIueCArPSBvcmIudnggKiBkdDtcbiAgICAgIG9yYi55ICs9IG9yYi52eSAqIGR0O1xuXG4gICAgICBpZiAob3JiLmxpZmUgPj0gb3JiLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5vcmJzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU29sYXJGbGFyZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbmNlcHRUcmlnZ2VyKCdzb2xhcl9mbGFyZScpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheVNmeCgnZmxhcmUnKTtcbiAgICB0aGlzLmZsYXJlcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRFbnRpdHlJZCsrLFxuICAgICAgYW5nbGU6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIHdpZHRoOiAwLjUyLFxuICAgICAgdGltZXI6IDAsXG4gICAgICB3YXJuaW5nRHVyYXRpb246IDIuMyxcbiAgICAgIGFjdGl2ZUR1cmF0aW9uOiAxLjQsXG4gICAgICBzdGF0ZTogJ3dhcm5pbmcnLFxuICAgICAgZGVmbGVjdGVkOiBmYWxzZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRmxhcmVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbGFyZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGYgPSB0aGlzLmZsYXJlc1tpXTtcbiAgICAgIGYudGltZXIgKz0gZHQ7XG4gICAgICBpZiAoZi5kZWZsZWN0ZWQpIHtcbiAgICAgICAgaWYgKGYudGltZXIgPiAwLjM1KSB0aGlzLmZsYXJlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgaWYgKGYuc3RhdGUgPT09ICd3YXJuaW5nJyAmJiBmLnRpbWVyID49IGYud2FybmluZ0R1cmF0aW9uKSB7XG4gICAgICAgIGYuc3RhdGUgPSAnYWN0aXZlJztcbiAgICAgICAgZi50aW1lciA9IDA7XG4gICAgICB9IGVsc2UgaWYgKGYuc3RhdGUgPT09ICdhY3RpdmUnICYmIGYudGltZXIgPj0gZi5hY3RpdmVEdXJhdGlvbikge1xuICAgICAgICB0aGlzLmZsYXJlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkdyYXZpdHlFZGR5KCk6IHZvaWQge1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFRyaWdnZXIoJ2dyYXZpdHlfZWRkeScpO1xuICAgIGNvbnN0IHRoZXRhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgIGNvbnN0IGRpc3QgPSB0aGlzLmJhc2VTY2FsZSAqIDEuMTU7XG4gICAgY29uc3QgdHggPSB0aGlzLmN4ICsgTWF0aC5jb3ModGhldGEgKyAxLjgpICogdGhpcy5iYXNlU2NhbGUgKiAwLjU7XG4gICAgY29uc3QgdHkgPSB0aGlzLmN5ICsgTWF0aC5zaW4odGhldGEgKyAxLjgpICogdGhpcy5iYXNlU2NhbGUgKiAwLjU7XG4gICAgY29uc3Qgc3ggPSB0aGlzLmN4ICsgTWF0aC5jb3ModGhldGEpICogZGlzdDtcbiAgICBjb25zdCBzeSA9IHRoaXMuY3kgKyBNYXRoLnNpbih0aGV0YSkgKiBkaXN0O1xuICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QodHggLSBzeCwgdHkgLSBzeSkgfHwgMTtcblxuICAgIHRoaXMuZWRkaWVzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dEVudGl0eUlkKyssXG4gICAgICB4OiBzeCxcbiAgICAgIHk6IHN5LFxuICAgICAgdng6ICgodHggLSBzeCkgLyBsZW4pICogMjQsXG4gICAgICB2eTogKCh0eSAtIHN5KSAvIGxlbikgKiAyNCxcbiAgICAgIHJhZGl1czogNDQsXG4gICAgICBzdHJlbmd0aDogMTIwLFxuICAgICAgc3BpbjogTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEgOiAtMSxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAxMSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRWRkaWVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5lZGRpZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGUgPSB0aGlzLmVkZGllc1tpXTtcbiAgICAgIGUubGlmZSArPSBkdDtcbiAgICAgIGUueCArPSBlLnZ4ICogZHQ7XG4gICAgICBlLnkgKz0gZS52eSAqIGR0O1xuICAgICAgaWYgKGUubGlmZSA+PSBlLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5lZGRpZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTWFnbmV0aWNTdG9ybShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3Rvcm0uc3RhdGUgPT09ICdjYWxtJykge1xuICAgICAgdGhpcy5zdG9ybS5jb29sZG93biAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0b3JtLmNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5zdG9ybS5zdGF0ZSA9ICd3YXJuaW5nJztcbiAgICAgICAgdGhpcy5zdG9ybS50aW1lciA9IDA7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFRyaWdnZXIoJ21hZ25ldGljX3N0b3JtJyk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUGxheVNmeCgnc3Rvcm0nKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuc3Rvcm0uc3RhdGUgPT09ICd3YXJuaW5nJykge1xuICAgICAgdGhpcy5zdG9ybS50aW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0b3JtLnRpbWVyID49IHRoaXMuc3Rvcm0ud2FybmluZ0R1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMuc3Rvcm0uc3RhdGUgPSAnYWN0aXZlJztcbiAgICAgICAgdGhpcy5zdG9ybS50aW1lciA9IDA7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0b3JtLnN0YXRlID09PSAnYWN0aXZlJykge1xuICAgICAgdGhpcy5zdG9ybS50aW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0b3JtLnRpbWVyID49IHRoaXMuc3Rvcm0uYWN0aXZlRHVyYXRpb24pIHtcbiAgICAgICAgdGhpcy5zdG9ybS5zdGF0ZSA9ICdjYWxtJztcbiAgICAgICAgdGhpcy5zdG9ybS5jb29sZG93biA9IDEyLjU7XG4gICAgICAgIHRoaXMuc3Rvcm0udGltZXIgPSAwO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ29tcGFuaW9uUG9zKCk6IHZvaWQge1xuICAgIGNvbnN0IHIgPSB0aGlzLmJhc2VTY2FsZSAqIHRoaXMuY29tcGFuaW9uLm9yYml0UmFkaXVzO1xuICAgIHRoaXMuY29tcGFuaW9uLnggPSB0aGlzLmN4ICsgTWF0aC5jb3ModGhpcy5jb21wYW5pb24uYW5nbGUpICogcjtcbiAgICB0aGlzLmNvbXBhbmlvbi55ID0gdGhpcy5jeSArIE1hdGguc2luKHRoaXMuY29tcGFuaW9uLmFuZ2xlKSAqIHI7XG4gIH1cbn1cblxuZnVuY3Rpb24gbm9ybWFsaXplQW5nbGUoYTogbnVtYmVyKTogbnVtYmVyIHtcbiAgbGV0IHJlcyA9IGE7XG4gIHdoaWxlIChyZXMgPiBNYXRoLlBJKSByZXMgLT0gTWF0aC5QSSAqIDI7XG4gIHdoaWxlIChyZXMgPCAtTWF0aC5QSSkgcmVzICs9IE1hdGguUEkgKiAyO1xuICByZXR1cm4gcmVzO1xufVxuIiwgImltcG9ydCB7IENPTkNFUFRTLCBTVEFHRVMsIFRVVE9SSUFMX1NURVBTLCBVUEdSQURFUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBOZWJ1bGFTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEJydXNoSWQsIEZpbHRlck1vZGUsIFN0YWdlQ29uZmlnLCBUb29sSWQsIFVwZ3JhZGVEZWZpbml0aW9uIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKHNraXBUdXRvcmlhbDogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25TZWxlY3RCcnVzaDogKGJydXNoOiBCcnVzaElkKSA9PiB2b2lkO1xuICBvblRvZ2dsZUNvbXBhbmlvbjogKCkgPT4gdm9pZDtcbiAgb25DeWNsZUZpbHRlcjogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVWZWN0b3JzOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uUHVyY2hhc2VVcGdyYWRlOiAodXBncmFkZTogVXBncmFkZURlZmluaXRpb24pID0+IGJvb2xlYW47XG4gIG9uTmV4dFN0YWdlOiAoKSA9PiB2b2lkO1xuICBvbkZyZWVTY3VscHQ6ICgpID0+IHZvaWQ7XG4gIG9uTW9kYWxQYXVzZUNoYW5nZTogKHBhdXNlZDogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25QbGF5Q2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmNvbnN0IEZJTFRFUl9MQUJFTFM6IFJlY29yZDxGaWx0ZXJNb2RlLCBzdHJpbmc+ID0ge1xuICBhbGw6ICdGaWx0ZXI6IEFMTCcsXG4gIG9paWk6ICdGaWx0ZXI6IE8gSUlJIChUZWFsKScsXG4gIGhhbHBoYTogJ0ZpbHRlcjogSFx1MDNCMSAoUmVkKScsXG4gIG5zaWk6ICdGaWx0ZXI6IE4gSUkgKFZpb2xldCknLFxufTtcblxuZXhwb3J0IGNsYXNzIE5lYnVsYVVJIHtcbiAgcHJpdmF0ZSBzaW06IE5lYnVsYVNpbXVsYXRpb247XG4gIHByaXZhdGUgY2I6IFVJQ2FsbGJhY2tzO1xuICBwdWJsaWMgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgY29uY2VwdFF1ZXVlOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZU1vZGFsOiAnbm9uZScgfCAnY29uY2VwdCcgfCAndXBncmFkZScgfCAnc3RhZ2UnID0gJ25vbmUnO1xuXG4gIC8vIENhY2hlZCBET00gcmVmc1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSE7XG4gIHByaXZhdGUgdGl0bGVDb250cm9sSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1jb250cm9sLWhpbnQnKSE7XG5cbiAgcHJpdmF0ZSBzdGFnZUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS1iYWRnZScpITtcbiAgcHJpdmF0ZSBzdGFnZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS10aXRsZScpITtcbiAgcHJpdmF0ZSBzY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSByZXNWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJlc29uYW5jZS12YWwnKSE7XG4gIHByaXZhdGUgcmVzRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmVzb25hbmNlLWZpbGwnKSE7XG4gIHByaXZhdGUgcmVzVGFyZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZXNvbmFuY2UtdGFyZ2V0JykhO1xuXG4gIHByaXZhdGUgZW5lcmd5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWVuZXJneScpITtcbiAgcHJpdmF0ZSBvaWlpRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW9paWknKSE7XG4gIHByaXZhdGUgaGFscGhhRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhhbHBoYScpITtcbiAgcHJpdmF0ZSBuc2lpRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW5zaWknKSE7XG4gIHByaXZhdGUgYWxlcnRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWxlcnQtYmFubmVyJykhO1xuXG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSB1cGdyYWRlQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBncmFkZS1iYWRnZScpITtcbiAgcHJpdmF0ZSBidG5Db21wYW5pb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbXBhbmlvbicpITtcbiAgcHJpdmF0ZSBidG5GaWx0ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWZpbHRlcicpITtcbiAgcHJpdmF0ZSBidG5WZWN0b3JzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12ZWN0b3JzJykhO1xuICBwcml2YXRlIGJydXNoQnV0dG9uczogSFRNTEJ1dHRvbkVsZW1lbnRbXSA9IEFycmF5LmZyb20oXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJyNicnVzaC1kb2NrIC50b29sLWJ0bicpLFxuICApO1xuXG4gIC8vIFR1dG9yaWFsXG4gIHByaXZhdGUgdHV0b3JpYWxDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWNhcmQnKSE7XG4gIHByaXZhdGUgdHV0U3RlcExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1zdGVwLWxhYmVsJykhO1xuICBwcml2YXRlIHR1dFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10aXRsZScpITtcbiAgcHJpdmF0ZSB0dXRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1ib2R5JykhO1xuICBwcml2YXRlIHR1dFByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1wcm9ncmVzcycpITtcbiAgcHJpdmF0ZSBidG5UdXROZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtbmV4dCcpITtcblxuICAvLyBDb25jZXB0IE1vZGFsXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgY29uY2VwdEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWtpY2tlcicpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdFJlYWxXb3JsZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXJlYWx3b3JsZCcpITtcblxuICAvLyBVcGdyYWRlIE1vZGFsXG4gIHByaXZhdGUgdXBncmFkZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZ3JhZGUtbW9kYWwnKSE7XG4gIHByaXZhdGUgdXBncmFkZUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBncmFkZS1saXN0JykhO1xuXG4gIC8vIFN0YWdlIENsZWFyIE1vZGFsXG4gIHByaXZhdGUgc3RhZ2VNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBzdGFnZU1vZGFsS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLW1vZGFsLWtpY2tlcicpITtcbiAgcHJpdmF0ZSBzdGFnZU1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UtbW9kYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgc3RhZ2VNb2RhbEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UtbW9kYWwtYm9keScpITtcbiAgcHJpdmF0ZSBzdGFnZU1vZGFsRmFjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS1tb2RhbC1mYWN0JykhO1xuICBwcml2YXRlIGJ0blN0YWdlTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhZ2UtbmV4dCcpITtcblxuICBjb25zdHJ1Y3RvcihzaW06IE5lYnVsYVNpbXVsYXRpb24sIGNiOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuY2IgPSBjYjtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZVBvaW50ZXJDb3B5KCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBvaW50ZXJDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy50aXRsZUNvbnRyb2xIaW50LnRleHRDb250ZW50ID0gaXNUb3VjaFxuICAgICAgPyAnU3dpcGUgJiBkcmFnIHRvIHNjdWxwdCBzdGVsbGFyIHdpbmRzIFx1MjAyMiBUYXAgZ2xvd2luZyBzcGVjdHJhIFx1MjAyMiBEZWZsZWN0IGZsYXJlcydcbiAgICAgIDogJ0NsaWNrICYgZHJhZyB0byBzd2VlcCBtYWduZXRpYyB3aW5kcyBcdTIwMjIgQ29sbGVjdCBzcGVjdHJhIFx1MjAyMiBEZWZsZWN0IHNvbGFyIGZsYXJlcyc7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2Iub25TdGFydEdhbWUoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1xdWljay1wbGF5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblN0YXJ0R2FtZSh0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYi5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlgnO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11cGdyYWRlcycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlblVwZ3JhZGVNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11cGdyYWRlLWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFscygpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb2RleCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHQoJ3doaXRlX2R3YXJmJywgdHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uUGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmRpc21pc3NDb25jZXB0TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuYnJ1c2hCdXR0b25zKSB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGJydXNoID0gYnRuLmRhdGFzZXQuYnJ1c2ggYXMgQnJ1c2hJZDtcbiAgICAgICAgaWYgKCF0aGlzLnNpbS51bmxvY2tlZEJydXNoZXMuaGFzKGJydXNoKSkge1xuICAgICAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLm9wZW5VcGdyYWRlTW9kYWwoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0QnJ1c2goYnJ1c2gpO1xuICAgICAgICB0aGlzLnN5bmNIVUQoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYnRuQ29tcGFuaW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblRvZ2dsZUNvbXBhbmlvbigpO1xuICAgICAgdGhpcy5zeW5jSFVEKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkZpbHRlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIGlmICghdGhpcy5zaW0udW5sb2NrZWRUb29scy5oYXMoJ2VtaXNzaW9uX2ZpbHRlcicpKSB7XG4gICAgICAgIHRoaXMub3BlblVwZ3JhZGVNb2RhbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmNiLm9uQ3ljbGVGaWx0ZXIoKTtcbiAgICAgIHRoaXMuc3luY0hVRCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5WZWN0b3JzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgaWYgKCF0aGlzLnNpbS51bmxvY2tlZFRvb2xzLmhhcygndmVjdG9yX21hcHBlcicpKSB7XG4gICAgICAgIHRoaXMub3BlblVwZ3JhZGVNb2RhbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmNiLm9uVG9nZ2xlVmVjdG9ycygpO1xuICAgICAgdGhpcy5zeW5jSFVEKCk7XG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCBidXR0b25zXG4gICAgdGhpcy5idG5UdXROZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy5hZHZhbmNlVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LXNraXAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uUGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNpbS50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgIHRoaXMudHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgLy8gU3RhZ2UgbW9kYWwgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhZ2UtbmV4dCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgIHRoaXMuY2Iub25OZXh0U3RhZ2UoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhZ2UtcmVwbGF5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFscygpO1xuICAgICAgdGhpcy5jYi5vbkZyZWVTY3VscHQoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZXBsYXkoc3RhcnRUdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAoc3RhcnRUdXRvcmlhbCkge1xuICAgICAgdGhpcy5zaW0udHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxDYXJkKCk7XG4gICAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaW0udHV0b3JpYWxTdGVwID0gLTE7XG4gICAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jSFVEKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWRMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlgnO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbENhcmQoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMuc2ltLnR1dG9yaWFsU3RlcDtcbiAgICBpZiAoc3RlcCA8IDAgfHwgc3RlcCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBkYXRhID0gVFVUT1JJQUxfU1RFUFNbc3RlcF07XG4gICAgdGhpcy50dXRTdGVwTGFiZWwudGV4dENvbnRlbnQgPSBgSU5URVJBQ1RJVkUgVFVUT1JJQUwgJHtzdGVwICsgMX0gLyAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgIHRoaXMudHV0VGl0bGUudGV4dENvbnRlbnQgPSBkYXRhLnRpdGxlO1xuICAgIHRoaXMudHV0Qm9keS50ZXh0Q29udGVudCA9IGRhdGEuYm9keTtcbiAgICB0aGlzLnR1dFByb2dyZXNzLnRleHRDb250ZW50ID0gZGF0YS5nb2FsVGV4dDtcbiAgICB0aGlzLmJ0blR1dE5leHQudGV4dENvbnRlbnQgPSBzdGVwID09PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxID8gJ0ZpbmlzaCBHdWlkZScgOiAnTmV4dCc7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0udHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy5zaW0udHV0b3JpYWxTdGVwICs9IDE7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsQ2FyZCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNpbS50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgIHRoaXMudHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zaG93Q29uY2VwdCgnd2hpdGVfZHdhcmYnLCBmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZVR1dG9yaWFsUHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMuc2ltLnR1dG9yaWFsU3RlcDtcbiAgICBpZiAoc3RlcCA8IDApIHJldHVybjtcblxuICAgIGlmIChzdGVwID09PSAwICYmIHRoaXMuc2ltLnR1dG9yaWFsSGFzU3dlcHQpIHtcbiAgICAgIHRoaXMudHV0UHJvZ3Jlc3MudGV4dENvbnRlbnQgPSAnTmljZSBzd2VlcCEgQ2xpY2sgTmV4dCB0byBjb250aW51ZS4nO1xuICAgICAgdGhpcy50dXRQcm9ncmVzcy5zdHlsZS5jb2xvciA9ICcjMDBmNWQ0JztcbiAgICB9IGVsc2UgaWYgKHN0ZXAgPT09IDEgJiYgdGhpcy5zaW0ucmVzb25hbmNlID49IDU1KSB7XG4gICAgICB0aGlzLnR1dFByb2dyZXNzLnRleHRDb250ZW50ID0gJ1Jlc29uYW5jZSBjbGltYmluZyEgQ2xpY2sgTmV4dC4nO1xuICAgICAgdGhpcy50dXRQcm9ncmVzcy5zdHlsZS5jb2xvciA9ICcjMDBmNWQ0JztcbiAgICB9IGVsc2UgaWYgKHN0ZXAgPT09IDIgJiYgdGhpcy5zaW0udHV0b3JpYWxDb2xsZWN0ZWRPcmIpIHtcbiAgICAgIHRoaXMudHV0UHJvZ3Jlc3MudGV4dENvbnRlbnQgPSAnU3BlY3RydW0gY29sbGVjdGVkISBSZWFkeSB0byBzY3VscHQuJztcbiAgICAgIHRoaXMudHV0UHJvZ3Jlc3Muc3R5bGUuY29sb3IgPSAnIzAwZjVkNCc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNob3dDb25jZXB0KGNvbmNlcHRJZDogc3RyaW5nLCBmb3JjZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgZGVmID0gQ09OQ0VQVFNbY29uY2VwdElkXTtcbiAgICBpZiAoIWRlZikgcmV0dXJuO1xuICAgIGlmICghZm9yY2UgJiYgdGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNvbmNlcHRJZCkpIHJldHVybjtcblxuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChjb25jZXB0SWQpO1xuXG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgIT09ICdub25lJykge1xuICAgICAgaWYgKCF0aGlzLmNvbmNlcHRRdWV1ZS5pbmNsdWRlcyhjb25jZXB0SWQpKSB7XG4gICAgICAgIHRoaXMuY29uY2VwdFF1ZXVlLnB1c2goY29uY2VwdElkKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2NvbmNlcHQnO1xuICAgIHRoaXMuY29uY2VwdEtpY2tlci50ZXh0Q29udGVudCA9IGRlZi5raWNrZXI7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBkZWYudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGRlZi5ib2R5O1xuICAgIHRoaXMuY29uY2VwdFJlYWxXb3JsZC50ZXh0Q29udGVudCA9IGRlZi5yZWFsV29ybGQ7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jYi5vbk1vZGFsUGF1c2VDaGFuZ2UodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGRpc21pc3NDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdub25lJztcbiAgICBpZiAodGhpcy5jb25jZXB0UXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgbmV4dElkID0gdGhpcy5jb25jZXB0UXVldWUuc2hpZnQoKSE7XG4gICAgICB0aGlzLnNob3dDb25jZXB0KG5leHRJZCwgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2Iub25Nb2RhbFBhdXNlQ2hhbmdlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgb3BlblVwZ3JhZGVNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ3VwZ3JhZGUnO1xuICAgIHRoaXMucmVuZGVyVXBncmFkZUxpc3QoKTtcbiAgICB0aGlzLnVwZ3JhZGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNiLm9uTW9kYWxQYXVzZUNoYW5nZSh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVXBncmFkZUxpc3QoKTogdm9pZCB7XG4gICAgdGhpcy51cGdyYWRlTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHVwIG9mIFVQR1JBREVTKSB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9XG4gICAgICAgIHVwLmtpbmQgPT09ICdicnVzaCdcbiAgICAgICAgICA/IHRoaXMuc2ltLnVubG9ja2VkQnJ1c2hlcy5oYXModXAuaWQgYXMgQnJ1c2hJZClcbiAgICAgICAgICA6IHRoaXMuc2ltLnVubG9ja2VkVG9vbHMuaGFzKHVwLmlkIGFzIFRvb2xJZCk7XG5cbiAgICAgIGNvbnN0IGNhbkFmZm9yZCA9IHRoaXMuY2FuQWZmb3JkVXBncmFkZSh1cCk7XG5cbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9IGB1cGdyYWRlLWl0ZW0ke3VubG9ja2VkID8gJyB1bmxvY2tlZCcgOiAnJ31gO1xuXG4gICAgICBjb25zdCBpbmZvID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpbmZvLmNsYXNzTmFtZSA9ICd1cGdyYWRlLWluZm8nO1xuICAgICAgY29uc3QgY29zdFBhcnRzID0gW2Ake3VwLmVuZXJneUNvc3R9IEVuZXJneWBdO1xuICAgICAgaWYgKHVwLm9paWlDb3N0ID4gMCkgY29zdFBhcnRzLnB1c2goYCR7dXAub2lpaUNvc3R9IE8gSUlJYCk7XG4gICAgICBpZiAodXAuaGFscGhhQ29zdCA+IDApIGNvc3RQYXJ0cy5wdXNoKGAke3VwLmhhbHBoYUNvc3R9IEhcdTAzQjFgKTtcbiAgICAgIGlmICh1cC5uc2lpQ29zdCA+IDApIGNvc3RQYXJ0cy5wdXNoKGAke3VwLm5zaWlDb3N0fSBOIElJYCk7XG5cbiAgICAgIGluZm8uaW5uZXJIVE1MID0gYFxuICAgICAgICA8aDQ+JHt1cC5uYW1lfTwvaDQ+XG4gICAgICAgIDxwPiR7dXAuZGVzY3JpcHRpb259PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1jb3N0XCI+JHt1bmxvY2tlZCA/ICdVTkxPQ0tFRCcgOiBgQ29zdDogJHtjb3N0UGFydHMuam9pbignIFx1MjAyMiAnKX1gfTwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3QgYWN0aW9uQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBhY3Rpb25CdG4uY2xhc3NOYW1lID0gdW5sb2NrZWQgPyAnYnRuLXNlY29uZGFyeScgOiBjYW5BZmZvcmQgPyAnYnRuLXByaW1hcnknIDogJ2J0bi1zZWNvbmRhcnknO1xuICAgICAgYWN0aW9uQnRuLnN0eWxlLm1pbkhlaWdodCA9ICc0MHB4JztcbiAgICAgIGFjdGlvbkJ0bi5zdHlsZS5wYWRkaW5nID0gJzhweCAxNHB4JztcbiAgICAgIGFjdGlvbkJ0bi5zdHlsZS5mb250U2l6ZSA9ICcxMnB4JztcbiAgICAgIGFjdGlvbkJ0bi50ZXh0Q29udGVudCA9IHVubG9ja2VkID8gJ1JlYWR5JyA6IGNhbkFmZm9yZCA/ICdVbmxvY2snIDogJ05lZWQgTW9yZSc7XG4gICAgICBhY3Rpb25CdG4uZGlzYWJsZWQgPSB1bmxvY2tlZCB8fCAhY2FuQWZmb3JkO1xuXG4gICAgICBpZiAoIXVubG9ja2VkICYmIGNhbkFmZm9yZCkge1xuICAgICAgICBhY3Rpb25CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKHRoaXMuY2Iub25QdXJjaGFzZVVwZ3JhZGUodXApKSB7XG4gICAgICAgICAgICB0aGlzLnJlbmRlclVwZ3JhZGVMaXN0KCk7XG4gICAgICAgICAgICB0aGlzLnN5bmNIVUQoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICByb3cuYXBwZW5kQ2hpbGQoaW5mbyk7XG4gICAgICByb3cuYXBwZW5kQ2hpbGQoYWN0aW9uQnRuKTtcbiAgICAgIHRoaXMudXBncmFkZUxpc3QuYXBwZW5kQ2hpbGQocm93KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd1N0YWdlQ29tcGxldGUoc3RhZ2U6IFN0YWdlQ29uZmlnLCByZXNvbmFuY2VQY3Q6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnc3RhZ2UnO1xuICAgIGNvbnN0IGlzTGFzdCA9IHN0YWdlLmluZGV4ID49IFNUQUdFUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuc3RhZ2VNb2RhbEtpY2tlci50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdDT1NNSUMgTUFTVEVSUElFQ0UnIDogJ05FQlVMQSBNQVNURVJFRCc7XG4gICAgdGhpcy5zdGFnZU1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBgJHtzdGFnZS5uYW1lfSAoJHtzdGFnZS5jYXRhbG9nTmFtZX0pIFNjdWxwdGVkIWA7XG4gICAgdGhpcy5zdGFnZU1vZGFsQm9keS50ZXh0Q29udGVudCA9IGlzTGFzdFxuICAgICAgPyBgSW5jcmVkaWJsZSEgWW91IGFjaGlldmVkICR7cmVzb25hbmNlUGN0fSUgUmVzb25hbmNlIE1hc3RlcnkgYWNyb3NzIGFsbCBmb3VyIFBsYW5ldGFyeSBOZWJ1bGEgbW9ycGhvbG9naWVzIGFuZCBlYXJuZWQgKyR7c3RhZ2UucmV3YXJkRW5lcmd5fSBTdGVsbGFyIEVuZXJneS5gXG4gICAgICA6IGBZb3UgcmVhY2hlZCAke3Jlc29uYW5jZVBjdH0lIFJlc29uYW5jZSBNYXN0ZXJ5IGFuZCBlYXJuZWQgKyR7c3RhZ2UucmV3YXJkRW5lcmd5fSBTdGVsbGFyIEVuZXJneSEgUmVhZHkgdG8gc2N1bHB0IHRoZSBuZXh0IGNvc21pYyBzaHJvdWQ/YDtcbiAgICB0aGlzLnN0YWdlTW9kYWxGYWN0LnRleHRDb250ZW50ID0gc3RhZ2UucmVhbFdvcmxkRmFjdDtcbiAgICB0aGlzLmJ0blN0YWdlTmV4dC50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdSZXN0YXJ0IFRvdXInIDogJ05leHQgTmVidWxhJztcbiAgICB0aGlzLnN0YWdlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jYi5vbk1vZGFsUGF1c2VDaGFuZ2UodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VNb2RhbHMoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51cGdyYWRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdGFnZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnbm9uZSc7XG4gICAgdGhpcy5jYi5vbk1vZGFsUGF1c2VDaGFuZ2UoZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBjYW5BZmZvcmRVcGdyYWRlKHVwOiBVcGdyYWRlRGVmaW5pdGlvbik6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICB0aGlzLnNpbS5lbmVyZ3kgPj0gdXAuZW5lcmd5Q29zdCAmJlxuICAgICAgdGhpcy5zaW0uc3BlY3RyYS5vaWlpID49IHVwLm9paWlDb3N0ICYmXG4gICAgICB0aGlzLnNpbS5zcGVjdHJhLmhhbHBoYSA+PSB1cC5oYWxwaGFDb3N0ICYmXG4gICAgICB0aGlzLnNpbS5zcGVjdHJhLm5zaWkgPj0gdXAubnNpaUNvc3RcbiAgICApO1xuICB9XG5cbiAgcHVibGljIHN5bmNIVUQoKTogdm9pZCB7XG4gICAgY29uc3Qgc3QgPSB0aGlzLnNpbS5zdGFnZTtcbiAgICBjb25zdCByZXMgPSBNYXRoLnJvdW5kKHRoaXMuc2ltLnJlc29uYW5jZSk7XG5cbiAgICB0aGlzLnN0YWdlQmFkZ2UudGV4dENvbnRlbnQgPSBgU1RBR0UgJHtzdC5pbmRleCArIDF9IC8gJHtTVEFHRVMubGVuZ3RofWA7XG4gICAgdGhpcy5zdGFnZVRpdGxlLnRleHRDb250ZW50ID0gYCR7c3QubmFtZX0gKCR7c3QuY2F0YWxvZ05hbWV9KWA7XG4gICAgdGhpcy5zY29yZUVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0uc2NvcmV9IFBUU2A7XG4gICAgdGhpcy5yZXNWYWwudGV4dENvbnRlbnQgPSBgJHtyZXN9JSAvICR7c3QudGFyZ2V0UmVzb25hbmNlfSVgO1xuICAgIHRoaXMucmVzRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgcmVzKSl9JWA7XG4gICAgdGhpcy5yZXNUYXJnZXQuc3R5bGUubGVmdCA9IGAke3N0LnRhcmdldFJlc29uYW5jZX0lYDtcblxuICAgIHRoaXMuZW5lcmd5RWwudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5mbG9vcih0aGlzLnNpbS5lbmVyZ3kpKTtcbiAgICB0aGlzLm9paWlFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNpbS5zcGVjdHJhLm9paWkpO1xuICAgIHRoaXMuaGFscGhhRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zaW0uc3BlY3RyYS5oYWxwaGEpO1xuICAgIHRoaXMubnNpaUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2ltLnNwZWN0cmEubnNpaSk7XG5cbiAgICAvLyBVcGdyYWRlIG5vdGlmaWNhdGlvbiBiYWRnZVxuICAgIGNvbnN0IGFueUFmZm9yZGFibGUgPSBVUEdSQURFUy5zb21lKCh1KSA9PiB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9XG4gICAgICAgIHUua2luZCA9PT0gJ2JydXNoJ1xuICAgICAgICAgID8gdGhpcy5zaW0udW5sb2NrZWRCcnVzaGVzLmhhcyh1LmlkIGFzIEJydXNoSWQpXG4gICAgICAgICAgOiB0aGlzLnNpbS51bmxvY2tlZFRvb2xzLmhhcyh1LmlkIGFzIFRvb2xJZCk7XG4gICAgICByZXR1cm4gIXVubG9ja2VkICYmIHRoaXMuY2FuQWZmb3JkVXBncmFkZSh1KTtcbiAgICB9KTtcbiAgICB0aGlzLnVwZ3JhZGVCYWRnZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhYW55QWZmb3JkYWJsZSk7XG5cbiAgICAvLyBCcnVzaCBkb2NrIHN0YXRlc1xuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuYnJ1c2hCdXR0b25zKSB7XG4gICAgICBjb25zdCBicnVzaCA9IGJ0bi5kYXRhc2V0LmJydXNoIGFzIEJydXNoSWQ7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHRoaXMuc2ltLnVubG9ja2VkQnJ1c2hlcy5oYXMoYnJ1c2gpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsICF1bmxvY2tlZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdW5sb2NrZWQgJiYgdGhpcy5zaW0uYWN0aXZlQnJ1c2ggPT09IGJydXNoKTtcbiAgICB9XG5cbiAgICAvLyBDb21wYW5pb24gc3RhciBidXR0b25cbiAgICB0aGlzLmJ0bkNvbXBhbmlvbi50ZXh0Q29udGVudCA9IHRoaXMuc2ltLmNvbXBhbmlvbi5lbmFibGVkXG4gICAgICA/ICdDb21wYW5pb246IE9OJ1xuICAgICAgOiAnQ29tcGFuaW9uOiBPRkYnO1xuICAgIHRoaXMuYnRuQ29tcGFuaW9uLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1tYWdlbnRhJywgdGhpcy5zaW0uY29tcGFuaW9uLmVuYWJsZWQpO1xuXG4gICAgLy8gRW1pc3Npb24tTGluZSBGaWx0ZXIgYnV0dG9uXG4gICAgY29uc3QgZmlsdGVyVW5sb2NrZWQgPSB0aGlzLnNpbS51bmxvY2tlZFRvb2xzLmhhcygnZW1pc3Npb25fZmlsdGVyJyk7XG4gICAgdGhpcy5idG5GaWx0ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgIWZpbHRlclVubG9ja2VkKTtcbiAgICB0aGlzLmJ0bkZpbHRlci5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBmaWx0ZXJVbmxvY2tlZCAmJiB0aGlzLnNpbS5maWx0ZXJNb2RlICE9PSAnYWxsJyk7XG4gICAgdGhpcy5idG5GaWx0ZXIudGV4dENvbnRlbnQgPSBmaWx0ZXJVbmxvY2tlZCA/IEZJTFRFUl9MQUJFTFNbdGhpcy5zaW0uZmlsdGVyTW9kZV0gOiAnRmlsdGVyIChMb2NrKSc7XG5cbiAgICAvLyBNYWduZXRpYyBWZWN0b3IgTWFwcGVyIGJ1dHRvblxuICAgIGNvbnN0IHZlY1VubG9ja2VkID0gdGhpcy5zaW0udW5sb2NrZWRUb29scy5oYXMoJ3ZlY3Rvcl9tYXBwZXInKTtcbiAgICB0aGlzLmJ0blZlY3RvcnMuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgIXZlY1VubG9ja2VkKTtcbiAgICB0aGlzLmJ0blZlY3RvcnMuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdmVjVW5sb2NrZWQgJiYgdGhpcy5zaW0uc2hvd1ZlY3RvcnMpO1xuICAgIHRoaXMuYnRuVmVjdG9ycy50ZXh0Q29udGVudCA9IHZlY1VubG9ja2VkXG4gICAgICA/IHRoaXMuc2ltLnNob3dWZWN0b3JzXG4gICAgICAgID8gJ1ZlY3RvcnM6IE9OJ1xuICAgICAgICA6ICdWZWN0b3JzOiBPRkYnXG4gICAgICA6ICdWZWN0b3JzIChMb2NrKSc7XG5cbiAgICAvLyBDb250ZXh0dWFsIEhhemFyZCBBbGVydCBCYW5uZXJcbiAgICBpZiAodGhpcy5zaW0uc3Rvcm0uc3RhdGUgPT09ICdhY3RpdmUnKSB7XG4gICAgICB0aGlzLmFsZXJ0QmFubmVyLnRleHRDb250ZW50ID0gJ0ZMVVggU1VSR0UgQUNUSVZFIFx1MjAxNCBTV0VFUCBDT05UUk9MUyBJTlZFUlRFRCEnO1xuICAgICAgdGhpcy5hbGVydEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnN0b3JtLnN0YXRlID09PSAnd2FybmluZycpIHtcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIudGV4dENvbnRlbnQgPSAnTUFHTkVUSUMgU1RPUk0gSU5DT01JTkcgXHUyMDE0IEJSQUNFIEZPUiBGTFVYIFNVUkdFJztcbiAgICAgIHRoaXMuYWxlcnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNpbS5mbGFyZXMuc29tZSgoZikgPT4gIWYuZGVmbGVjdGVkKSkge1xuICAgICAgdGhpcy5hbGVydEJhbm5lci50ZXh0Q29udGVudCA9ICdTT0xBUiBGTEFSRSBDSEFSR0lORyBcdTIwMTQgU1dFRVAgQ09ORSBUTyBERUZMRUNUISc7XG4gICAgICB0aGlzLmFsZXJ0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFsZXJ0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlVHV0b3JpYWxQcm9ncmVzcygpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IE5lYnVsYUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBTVEFHRVMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgTmVidWxhUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IE5lYnVsYVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQnJ1c2hJZCwgRmlsdGVyTW9kZSwgU2F2ZURhdGEsIFRvb2xJZCwgVXBncmFkZURlZmluaXRpb24gfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IE5lYnVsYVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgdW5sb2NrZWRCcnVzaGVzOiBbJ3N3ZWVwJ10sXG4gIHVubG9ja2VkVG9vbHM6IFtdLFxuICBjb21wbGV0ZWRTdGFnZXM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxufTtcblxuY29uc3QgRklMVEVSX09SREVSOiBGaWx0ZXJNb2RlW10gPSBbJ2FsbCcsICdvaWlpJywgJ2hhbHBoYScsICduc2lpJ107XG5cbmNsYXNzIE5lYnVsYVNjdWxwdG9yQXBwIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHNpbTogTmVidWxhU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSByZW5kZXJlcjogTmVidWxhUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IE5lYnVsYUF1ZGlvO1xuICBwcml2YXRlIHVpOiBOZWJ1bGFVSTtcblxuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VGltZXN0YW1wID0gMDtcbiAgcHJpdmF0ZSBodWRTeW5jVGltZXIgPSAwO1xuICBwcml2YXRlIGRyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFBvaW50ZXJYID0gMDtcbiAgcHJpdmF0ZSBsYXN0UG9pbnRlclkgPSAwO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG4gIHByaXZhdGUgY29tcGxldGVkU3RhZ2VzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgZ2FtZXBhZEN1cnNvciA9IHsgeDogMCwgeTogMCwgaW5pdGlhbGl6ZWQ6IGZhbHNlIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IE5lYnVsYUF1ZGlvKCk7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBOZWJ1bGFSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG5cbiAgICB0aGlzLnNpbSA9IG5ldyBOZWJ1bGFTaW11bGF0aW9uKHtcbiAgICAgIG9uQ29uY2VwdFRyaWdnZXI6IChpZCkgPT4gdGhpcy51aS5zaG93Q29uY2VwdChpZCwgZmFsc2UpLFxuICAgICAgb25TdGFnZUNsZWFyOiAoc3RhZ2UsIHJlcykgPT4ge1xuICAgICAgICB0aGlzLmNvbXBsZXRlZFN0YWdlcy5hZGQoc3RhZ2UuaWQpO1xuICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNpbS5zY29yZSk7XG4gICAgICAgIHZvaWQgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgICB0aGlzLnVpLnNob3dTdGFnZUNvbXBsZXRlKHN0YWdlLCByZXMpO1xuICAgICAgfSxcbiAgICAgIG9uUGxheVNmeDogKGtpbmQpID0+IHtcbiAgICAgICAgaWYgKGtpbmQgPT09ICdzd2VlcCcpIHRoaXMuYXVkaW8ucGxheVN3ZWVwKHRoaXMuc2ltLnN0b3JtLnN0YXRlID09PSAnYWN0aXZlJyk7XG4gICAgICAgIGVsc2UgaWYgKGtpbmQgPT09ICdjb2xsZWN0JykgdGhpcy5hdWRpby5wbGF5Q29sbGVjdCgxICsgTWF0aC5yYW5kb20oKSAqIDAuMTIpO1xuICAgICAgICBlbHNlIGlmIChraW5kID09PSAncmVzb25hbmNlJykgdGhpcy5hdWRpby5wbGF5UmVzb25hbmNlKCk7XG4gICAgICAgIGVsc2UgaWYgKGtpbmQgPT09ICdmbGFyZScpIHRoaXMuYXVkaW8ucGxheUZsYXJlV2FybigpO1xuICAgICAgICBlbHNlIGlmIChraW5kID09PSAnc3Rvcm0nKSB0aGlzLmF1ZGlvLnBsYXlTdG9ybSgpO1xuICAgICAgICBlbHNlIGlmIChraW5kID09PSAnY2xlYXInKSB0aGlzLmF1ZGlvLnBsYXlTdGFnZUNsZWFyKCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy51aSA9IG5ldyBOZWJ1bGFVSSh0aGlzLnNpbSwge1xuICAgICAgb25TdGFydEdhbWU6IChza2lwVHV0b3JpYWwpID0+IHRoaXMuc3RhcnRHYW1lKHNraXBUdXRvcmlhbCksXG4gICAgICBvblNlbGVjdEJydXNoOiAoYnJ1c2gpID0+IHtcbiAgICAgICAgdGhpcy5zaW0uYWN0aXZlQnJ1c2ggPSBicnVzaDtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZUNvbXBhbmlvbjogKCkgPT4ge1xuICAgICAgICB0aGlzLnNpbS5jb21wYW5pb24uZW5hYmxlZCA9ICF0aGlzLnNpbS5jb21wYW5pb24uZW5hYmxlZDtcbiAgICAgICAgaWYgKHRoaXMuc2ltLmNvbXBhbmlvbi5lbmFibGVkKSB7XG4gICAgICAgICAgdGhpcy51aS5zaG93Q29uY2VwdCgnY29tcGFuaW9uX3N0YXInLCBmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBvbkN5Y2xlRmlsdGVyOiAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkeCA9IEZJTFRFUl9PUkRFUi5pbmRleE9mKHRoaXMuc2ltLmZpbHRlck1vZGUpO1xuICAgICAgICB0aGlzLnNpbS5maWx0ZXJNb2RlID0gRklMVEVSX09SREVSWyhpZHggKyAxKSAlIEZJTFRFUl9PUkRFUi5sZW5ndGhdO1xuICAgICAgICB0aGlzLnVpLnNob3dDb25jZXB0KCdlbWlzc2lvbl9maWx0ZXInLCBmYWxzZSk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVWZWN0b3JzOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltLnNob3dWZWN0b3JzID0gIXRoaXMuc2ltLnNob3dWZWN0b3JzO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCksXG4gICAgICBvblB1cmNoYXNlVXBncmFkZTogKHVwKSA9PiB0aGlzLnB1cmNoYXNlVXBncmFkZSh1cCksXG4gICAgICBvbk5leHRTdGFnZTogKCkgPT4ge1xuICAgICAgICBjb25zdCBuZXh0SWR4ID0gKHRoaXMuc2ltLnN0YWdlSW5kZXggKyAxKSAlIFNUQUdFUy5sZW5ndGg7XG4gICAgICAgIHRoaXMuc2ltLmxvYWRTdGFnZShuZXh0SWR4LCB0cnVlKTtcbiAgICAgICAgdGhpcy51aS5zeW5jSFVEKCk7XG4gICAgICB9LFxuICAgICAgb25GcmVlU2N1bHB0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltLmZyZWVTY3VscHRNb2RlID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICBvbk1vZGFsUGF1c2VDaGFuZ2U6IChwYXVzZWQpID0+IHtcbiAgICAgICAgdGhpcy5zaW0ucGF1c2VkID0gcGF1c2VkO1xuICAgICAgfSxcbiAgICAgIG9uUGxheUNsaWNrOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHRoaXMuYmluZElucHV0cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVNhdmUoKTtcblxuICAgIHRoaXMudWkuc2V0TXV0ZWRMYWJlbCh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgICAvLyBTdGFydCBsaXZlIGFuaW1hdGlvbiBsb29wIGltbWVkaWF0ZWx5IHNvIHRpdGxlIHNjcmVlbiByZW5kZXJzIG92ZXIgYSBsdW1pbm91cyBhbmltYXRlZCBuZWJ1bGFcbiAgICB0aGlzLmxhc3RUaW1lc3RhbXAgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ25lYnVsYV9zY3VscHRvcl9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChzYXZlZCAmJiB0eXBlb2Ygc2F2ZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkLmhpZ2hTY29yZSkgPyBzYXZlZC5oaWdoU2NvcmUgOiAwO1xuICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShzYXZlZC51bmxvY2tlZEJydXNoZXMpKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBiIG9mIHNhdmVkLnVubG9ja2VkQnJ1c2hlcykgdGhpcy5zaW0udW5sb2NrZWRCcnVzaGVzLmFkZChiKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShzYXZlZC51bmxvY2tlZFRvb2xzKSkge1xuICAgICAgICAgIGZvciAoY29uc3QgdCBvZiBzYXZlZC51bmxvY2tlZFRvb2xzKSB0aGlzLnNpbS51bmxvY2tlZFRvb2xzLmFkZCh0KTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoQXJyYXkuaXNBcnJheShzYXZlZC5jb21wbGV0ZWRTdGFnZXMpKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBzIG9mIHNhdmVkLmNvbXBsZXRlZFN0YWdlcykgdGhpcy5jb21wbGV0ZWRTdGFnZXMuYWRkKHMpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChBcnJheS5pc0FycmF5KHNhdmVkLnNlZW5Db25jZXB0cykpIHtcbiAgICAgICAgICBmb3IgKGNvbnN0IGMgb2Ygc2F2ZWQuc2VlbkNvbmNlcHRzKSB0aGlzLnVpLnNlZW5Db25jZXB0cy5hZGQoYyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgYmFjayBjbGVhbmx5IHRvIGRlZmF1bHRzXG4gICAgfVxuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgICAga2V5OiAnbmVidWxhX3NjdWxwdG9yX3NhdmUnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNpbS5zY29yZSksXG4gICAgICB1bmxvY2tlZEJydXNoZXM6IEFycmF5LmZyb20odGhpcy5zaW0udW5sb2NrZWRCcnVzaGVzKSxcbiAgICAgIHVubG9ja2VkVG9vbHM6IEFycmF5LmZyb20odGhpcy5zaW0udW5sb2NrZWRUb29scyksXG4gICAgICBjb21wbGV0ZWRTdGFnZXM6IEFycmF5LmZyb20odGhpcy5jb21wbGV0ZWRTdGFnZXMpIGFzIFNhdmVEYXRhWydjb21wbGV0ZWRTdGFnZXMnXSxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuZnJvbSh0aGlzLnVpLnNlZW5Db25jZXB0cyksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgcGVyc2lzdFNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHNhdmVTdGF0ZSgnbmVidWxhX3NjdWxwdG9yX3NhdmUnLCB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHN0b3JhZ2UgZmFpbHVyZXMgaW4gcmVzdHJpY3RlZCBjb250ZXh0c1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRHYW1lKHNraXBUdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICB0aGlzLnNpbS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zaW0ubG9hZFN0YWdlKDAsIHRydWUpO1xuICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5KCFza2lwVHV0b3JpYWwpO1xuICB9XG5cbiAgcHJpdmF0ZSBwdXJjaGFzZVVwZ3JhZGUodXA6IFVwZ3JhZGVEZWZpbml0aW9uKTogYm9vbGVhbiB7XG4gICAgaWYgKFxuICAgICAgdGhpcy5zaW0uZW5lcmd5IDwgdXAuZW5lcmd5Q29zdCB8fFxuICAgICAgdGhpcy5zaW0uc3BlY3RyYS5vaWlpIDwgdXAub2lpaUNvc3QgfHxcbiAgICAgIHRoaXMuc2ltLnNwZWN0cmEuaGFscGhhIDwgdXAuaGFscGhhQ29zdCB8fFxuICAgICAgdGhpcy5zaW0uc3BlY3RyYS5uc2lpIDwgdXAubnNpaUNvc3RcbiAgICApIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLnNpbS5lbmVyZ3kgLT0gdXAuZW5lcmd5Q29zdDtcbiAgICB0aGlzLnNpbS5zcGVjdHJhLm9paWkgLT0gdXAub2lpaUNvc3Q7XG4gICAgdGhpcy5zaW0uc3BlY3RyYS5oYWxwaGEgLT0gdXAuaGFscGhhQ29zdDtcbiAgICB0aGlzLnNpbS5zcGVjdHJhLm5zaWkgLT0gdXAubnNpaUNvc3Q7XG5cbiAgICBpZiAodXAua2luZCA9PT0gJ2JydXNoJykge1xuICAgICAgdGhpcy5zaW0udW5sb2NrZWRCcnVzaGVzLmFkZCh1cC5pZCBhcyBCcnVzaElkKTtcbiAgICAgIHRoaXMuc2ltLmFjdGl2ZUJydXNoID0gdXAuaWQgYXMgQnJ1c2hJZDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgdG9vbElkID0gdXAuaWQgYXMgVG9vbElkO1xuICAgICAgdGhpcy5zaW0udW5sb2NrZWRUb29scy5hZGQodG9vbElkKTtcbiAgICAgIGlmICh0b29sSWQgPT09ICd2ZWN0b3JfbWFwcGVyJykge1xuICAgICAgICB0aGlzLnNpbS5zaG93VmVjdG9ycyA9IHRydWU7XG4gICAgICB9IGVsc2UgaWYgKHRvb2xJZCA9PT0gJ2VtaXNzaW9uX2ZpbHRlcicpIHtcbiAgICAgICAgdGhpcy5zaW0uZmlsdGVyTW9kZSA9ICdvaWlpJztcbiAgICAgICAgdGhpcy51aS5zaG93Q29uY2VwdCgnZW1pc3Npb25fZmlsdGVyJywgZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuYXVkaW8ucGxheVVwZ3JhZGUoKTtcbiAgICB2b2lkIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplID0gKCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwO1xuICAgIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwO1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKHcsIGgpO1xuICAgIHRoaXMuc2ltLnJlc2l6ZSh3LCBoKTtcbiAgfTtcblxuICBwcml2YXRlIGJpbmRJbnB1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcblxuICAgIC8vIFBhdXNlIGxvb3AgJiBhdWRpbyBvbiBiYWNrZ3JvdW5kIHRhYlxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Zpc2liaWxpdHljaGFuZ2UnLCAoKSA9PiB7XG4gICAgICBpZiAoZG9jdW1lbnQuaGlkZGVuKSB7XG4gICAgICAgIHRoaXMuYXVkaW8uc3VzcGVuZCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5yZXN1bWUoKTtcbiAgICAgICAgdGhpcy5sYXN0VGltZXN0YW1wID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBQb2ludGVyIC8gVG91Y2ggZHJhZyBzY3VscHRpbmcgb24gY2FudmFzXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltLnBhdXNlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IHRydWU7XG4gICAgICB0aGlzLmxhc3RQb2ludGVyWCA9IGUuY2xpZW50WDtcbiAgICAgIHRoaXMubGFzdFBvaW50ZXJZID0gZS5jbGllbnRZO1xuICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmU/LihlLnBvaW50ZXJJZCk7XG4gICAgICB0aGlzLnNpbS50YXBBdChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuZHJhZ2dpbmcgfHwgdGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zaW0ucGF1c2VkKSByZXR1cm47XG4gICAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIHRoaXMubGFzdFBvaW50ZXJYO1xuICAgICAgY29uc3QgZHkgPSBlLmNsaWVudFkgLSB0aGlzLmxhc3RQb2ludGVyWTtcbiAgICAgIHRoaXMubGFzdFBvaW50ZXJYID0gZS5jbGllbnRYO1xuICAgICAgdGhpcy5sYXN0UG9pbnRlclkgPSBlLmNsaWVudFk7XG4gICAgICB0aGlzLnNpbS5hcHBseVN3ZWVwKGUuY2xpZW50WCwgZS5jbGllbnRZLCBkeCwgZHkpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kRHJhZyA9ICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuc2ltLnBvaW50ZXIuYWN0aXZlID0gZmFsc2U7XG4gICAgfTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmREcmFnKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgZW5kRHJhZyk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG4gICAgICBpZiAoa2V5ID09PSAnMScgJiYgdGhpcy5zaW0udW5sb2NrZWRCcnVzaGVzLmhhcygnc3dlZXAnKSkge1xuICAgICAgICB0aGlzLnNpbS5hY3RpdmVCcnVzaCA9ICdzd2VlcCc7XG4gICAgICAgIHRoaXMudWkuc3luY0hVRCgpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICcyJyAmJiB0aGlzLnNpbS51bmxvY2tlZEJydXNoZXMuaGFzKCdkaXBvbGUnKSkge1xuICAgICAgICB0aGlzLnNpbS5hY3RpdmVCcnVzaCA9ICdkaXBvbGUnO1xuICAgICAgICB0aGlzLnVpLnN5bmNIVUQoKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnMycgJiYgdGhpcy5zaW0udW5sb2NrZWRCcnVzaGVzLmhhcygndG9yb2lkYWwnKSkge1xuICAgICAgICB0aGlzLnNpbS5hY3RpdmVCcnVzaCA9ICd0b3JvaWRhbCc7XG4gICAgICAgIHRoaXMudWkuc3luY0hVRCgpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICc0JyAmJiB0aGlzLnNpbS51bmxvY2tlZEJydXNoZXMuaGFzKCdzdGFiaWxpemVyJykpIHtcbiAgICAgICAgdGhpcy5zaW0uYWN0aXZlQnJ1c2ggPSAnc3RhYmlsaXplcic7XG4gICAgICAgIHRoaXMudWkuc3luY0hVRCgpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdjJykge1xuICAgICAgICB0aGlzLnNpbS5jb21wYW5pb24uZW5hYmxlZCA9ICF0aGlzLnNpbS5jb21wYW5pb24uZW5hYmxlZDtcbiAgICAgICAgdGhpcy51aS5zeW5jSFVEKCk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2YnICYmIHRoaXMuc2ltLnVubG9ja2VkVG9vbHMuaGFzKCdlbWlzc2lvbl9maWx0ZXInKSkge1xuICAgICAgICBjb25zdCBpZHggPSBGSUxURVJfT1JERVIuaW5kZXhPZih0aGlzLnNpbS5maWx0ZXJNb2RlKTtcbiAgICAgICAgdGhpcy5zaW0uZmlsdGVyTW9kZSA9IEZJTFRFUl9PUkRFUlsoaWR4ICsgMSkgJSBGSUxURVJfT1JERVIubGVuZ3RoXTtcbiAgICAgICAgdGhpcy51aS5zeW5jSFVEKCk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ3YnICYmIHRoaXMuc2ltLnVubG9ja2VkVG9vbHMuaGFzKCd2ZWN0b3JfbWFwcGVyJykpIHtcbiAgICAgICAgdGhpcy5zaW0uc2hvd1ZlY3RvcnMgPSAhdGhpcy5zaW0uc2hvd1ZlY3RvcnM7XG4gICAgICAgIHRoaXMudWkuc3luY0hVRCgpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdtJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkTGFiZWwobXV0ZWQpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdlc2NhcGUnKSB7XG4gICAgICAgIHRoaXMudWkuY2xvc2VNb2RhbHMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNpbS5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBpZiAoIXRoaXMuZ2FtZXBhZEN1cnNvci5pbml0aWFsaXplZCkge1xuICAgICAgdGhpcy5nYW1lcGFkQ3Vyc29yLnggPSB0aGlzLnNpbS5jeDtcbiAgICAgIHRoaXMuZ2FtZXBhZEN1cnNvci55ID0gdGhpcy5zaW0uY3k7XG4gICAgICB0aGlzLmdhbWVwYWRDdXJzb3IuaW5pdGlhbGl6ZWQgPSB0cnVlO1xuICAgIH1cblxuICAgIGNvbnN0IGF4ID0gTWF0aC5hYnMocGFkLmF4ZXNbMF0gfHwgMCkgPiAwLjE2ID8gcGFkLmF4ZXNbMF0gOiAwO1xuICAgIGNvbnN0IGF5ID0gTWF0aC5hYnMocGFkLmF4ZXNbMV0gfHwgMCkgPiAwLjE2ID8gcGFkLmF4ZXNbMV0gOiAwO1xuICAgIGlmIChheCAhPT0gMCB8fCBheSAhPT0gMCkge1xuICAgICAgY29uc3QgZHggPSBheCAqIDM2MCAqIGR0O1xuICAgICAgY29uc3QgZHkgPSBheSAqIDM2MCAqIGR0O1xuICAgICAgdGhpcy5nYW1lcGFkQ3Vyc29yLnggPSBNYXRoLm1heCg0MCwgTWF0aC5taW4odGhpcy5zaW0ud2lkdGggLSA0MCwgdGhpcy5nYW1lcGFkQ3Vyc29yLnggKyBkeCkpO1xuICAgICAgdGhpcy5nYW1lcGFkQ3Vyc29yLnkgPSBNYXRoLm1heCg0MCwgTWF0aC5taW4odGhpcy5zaW0uaGVpZ2h0IC0gNDAsIHRoaXMuZ2FtZXBhZEN1cnNvci55ICsgZHkpKTtcbiAgICAgIHRoaXMuc2ltLmFwcGx5U3dlZXAodGhpcy5nYW1lcGFkQ3Vyc29yLngsIHRoaXMuZ2FtZXBhZEN1cnNvci55LCBkeCwgZHkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3cgLSB0aGlzLmxhc3RUaW1lc3RhbXApIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IG5vdztcblxuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2ltKTtcblxuICAgIHRoaXMuaHVkU3luY1RpbWVyICs9IGR0O1xuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmh1ZFN5bmNUaW1lciA+PSAwLjEyKSB7XG4gICAgICB0aGlzLmh1ZFN5bmNUaW1lciA9IDA7XG4gICAgICB0aGlzLnVpLnN5bmNIVUQoKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zaW0uc2NyZWVuLFxuICAgICAgICBzY29yZTogdGhpcy5zaW0uc2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBzdGFnZUluZGV4OiB0aGlzLnNpbS5zdGFnZUluZGV4LFxuICAgICAgICBzdGFnZU5hbWU6IHRoaXMuc2ltLnN0YWdlLm5hbWUsXG4gICAgICAgIHJlc29uYW5jZTogTWF0aC5yb3VuZCh0aGlzLnNpbS5yZXNvbmFuY2UpLFxuICAgICAgICBlbmVyZ3k6IE1hdGguZmxvb3IodGhpcy5zaW0uZW5lcmd5KSxcbiAgICAgICAgc3BlY3RyYTogeyAuLi50aGlzLnNpbS5zcGVjdHJhIH0sXG4gICAgICAgIGFjdGl2ZUJydXNoOiB0aGlzLnNpbS5hY3RpdmVCcnVzaCxcbiAgICAgICAgY29tcGFuaW9uRW5hYmxlZDogdGhpcy5zaW0uY29tcGFuaW9uLmVuYWJsZWQsXG4gICAgICAgIGZpbHRlck1vZGU6IHRoaXMuc2ltLmZpbHRlck1vZGUsXG4gICAgICAgIHN0b3JtQWN0aXZlOiB0aGlzLnNpbS5zdG9ybS5zdGF0ZSA9PT0gJ2FjdGl2ZScsXG4gICAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy5zaW0udHV0b3JpYWxTdGVwLFxuICAgICAgICBwYXVzZWQ6IHRoaXMuc2ltLnBhdXNlZCxcbiAgICAgICAgcGxheWVyOiB7IHg6IE1hdGgucm91bmQodGhpcy5zaW0uY3gpLCB5OiBNYXRoLnJvdW5kKHRoaXMuc2ltLmN5KSB9LFxuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc2ltLnN0ZXAoMSAvIDYwKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnNpbSk7XG4gICAgICAgIHRoaXMudWkuc3luY0hVRCgpO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnNpbS5wYXVzZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0U3RhZ2U6IChpbmRleDogbnVtYmVyKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgdGhpcy5zaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc2ltLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgICAgICB0aGlzLnVpLnNob3dHYW1lcGxheShmYWxzZSk7XG4gICAgICAgIHRoaXMuc2ltLmxvYWRTdGFnZShpbmRleCwgdHJ1ZSk7XG4gICAgICAgIHRoaXMudWkuc3luY0hVRCgpO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgY29uc3QgcyA9IHdpbmRvdy5nYW1lLnN0YXRlO1xuICAgIHMuc2NyZWVuID0gdGhpcy5zaW0uc2NyZWVuO1xuICAgIHMuc2NvcmUgPSB0aGlzLnNpbS5zY29yZTtcbiAgICBzLnN0YWdlSW5kZXggPSB0aGlzLnNpbS5zdGFnZUluZGV4O1xuICAgIHMuc3RhZ2VOYW1lID0gdGhpcy5zaW0uc3RhZ2UubmFtZTtcbiAgICBzLnJlc29uYW5jZSA9IE1hdGgucm91bmQodGhpcy5zaW0ucmVzb25hbmNlKTtcbiAgICBzLmVuZXJneSA9IE1hdGguZmxvb3IodGhpcy5zaW0uZW5lcmd5KTtcbiAgICBzLnNwZWN0cmEgPSB7IC4uLnRoaXMuc2ltLnNwZWN0cmEgfTtcbiAgICBzLmFjdGl2ZUJydXNoID0gdGhpcy5zaW0uYWN0aXZlQnJ1c2g7XG4gICAgcy5jb21wYW5pb25FbmFibGVkID0gdGhpcy5zaW0uY29tcGFuaW9uLmVuYWJsZWQ7XG4gICAgcy5maWx0ZXJNb2RlID0gdGhpcy5zaW0uZmlsdGVyTW9kZTtcbiAgICBzLnN0b3JtQWN0aXZlID0gdGhpcy5zaW0uc3Rvcm0uc3RhdGUgPT09ICdhY3RpdmUnO1xuICAgIHMudHV0b3JpYWxTdGVwID0gdGhpcy5zaW0udHV0b3JpYWxTdGVwO1xuICAgIHMucGF1c2VkID0gdGhpcy5zaW0ucGF1c2VkO1xuICAgIHMucGxheWVyID0geyB4OiBNYXRoLnJvdW5kKHRoaXMuc2ltLnBvaW50ZXIueCB8fCB0aGlzLnNpbS5jeCksIHk6IE1hdGgucm91bmQodGhpcy5zaW0ucG9pbnRlci55IHx8IHRoaXMuc2ltLmN5KSB9O1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgQVBJIGlzIHVuYXZhaWxhYmxlXG4gIH1cbiAgbmV3IE5lYnVsYVNjdWxwdG9yQXBwKCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FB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QUNsQixlQUFLLGlCQUFpQjtBQUFBLFFBQ3hCO0FBQUEsUUFDQSxRQUFRLE1BQU07QUFDWixlQUFLLElBQUksU0FBUztBQUNsQixlQUFLLGlCQUFpQjtBQUFBLFFBQ3hCO0FBQUEsUUFDQSxZQUFZLENBQUMsVUFBa0I7QUFDN0IsZUFBSyxJQUFJLFNBQVM7QUFDbEIsZUFBSyxJQUFJLFNBQVM7QUFDbEIsZUFBSyxJQUFJLGVBQWU7QUFDeEIsZUFBSyxHQUFHLGFBQWEsS0FBSztBQUMxQixlQUFLLElBQUksVUFBVSxPQUFPLElBQUk7QUFDOUIsZUFBSyxHQUFHLFFBQVE7QUFDaEIsZUFBSyxpQkFBaUI7QUFBQSxRQUN4QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsVUFBSSxDQUFDLE9BQU8sS0FBTTtBQUNsQixZQUFNLElBQUksT0FBTyxLQUFLO0FBQ3RCLFFBQUUsU0FBUyxLQUFLLElBQUk7QUFDcEIsUUFBRSxRQUFRLEtBQUssSUFBSTtBQUNuQixRQUFFLGFBQWEsS0FBSyxJQUFJO0FBQ3hCLFFBQUUsWUFBWSxLQUFLLElBQUksTUFBTTtBQUM3QixRQUFFLFlBQVksS0FBSyxNQUFNLEtBQUssSUFBSSxTQUFTO0FBQzNDLFFBQUUsU0FBUyxLQUFLLE1BQU0sS0FBSyxJQUFJLE1BQU07QUFDckMsUUFBRSxVQUFVLEVBQUUsR0FBRyxLQUFLLElBQUksUUFBUTtBQUNsQyxRQUFFLGNBQWMsS0FBSyxJQUFJO0FBQ3pCLFFBQUUsbUJBQW1CLEtBQUssSUFBSSxVQUFVO0FBQ3hDLFFBQUUsYUFBYSxLQUFLLElBQUk7QUFDeEIsUUFBRSxjQUFjLEtBQUssSUFBSSxNQUFNLFVBQVU7QUFDekMsUUFBRSxlQUFlLEtBQUssSUFBSTtBQUMxQixRQUFFLFNBQVMsS0FBSyxJQUFJO0FBQ3BCLFFBQUUsU0FBUyxFQUFFLEdBQUcsS0FBSyxNQUFNLEtBQUssSUFBSSxRQUFRLEtBQUssS0FBSyxJQUFJLEVBQUUsR0FBRyxHQUFHLEtBQUssTUFBTSxLQUFLLElBQUksUUFBUSxLQUFLLEtBQUssSUFBSSxFQUFFLEVBQUU7QUFBQSxJQUNsSDtBQUFBLElBRU8sVUFBZ0I7QUFDckIsMkJBQXFCLEtBQUssS0FBSztBQUFBLElBQ2pDO0FBQUEsRUFDRjtBQUVBLGlCQUFlLE9BQXNCO0FBQ25DLFFBQUk7QUFDRixZQUFNLFNBQVMsTUFBTTtBQUFBLElBQ3ZCLFFBQVE7QUFBQSxJQUVSO0FBQ0EsUUFBSSxrQkFBa0I7QUFBQSxFQUN4QjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFtdCn0K
