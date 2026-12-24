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
  var CosmographyAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    lastDrawTick = 0;
    lastProbeTick = 0;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.5,
        muteStorageKey: "galactic_watershed_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      try {
        const res = await this.manager.load({
          cosmic_ambient: "assets/audio/cosmic_ambient.mp3"
        });
        this.bgmLoaded = res.loaded.includes("cosmic_ambient");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("cosmic_ambient", { loop: true, volume: 0.34, fadeMs: 1200 });
      }
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("cosmic_ambient", { loop: true, volume: 0.34, fadeMs: 600 });
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    synthTone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playClick() {
      this.unlockAndStartBgm();
      this.synthTone(520, 680, 0.065, "sine", 0.14);
    }
    playDrawTick(yNorm) {
      const now = performance.now();
      if (now - this.lastDrawTick < 75) return;
      this.lastDrawTick = now;
      const pitch = 380 + (1 - Math.max(-1, Math.min(1, yNorm))) * 140;
      this.synthTone(pitch, pitch * 1.06, 0.07, "sine", 0.075);
    }
    playErase() {
      this.unlockAndStartBgm();
      this.synthTone(340, 170, 0.09, "triangle", 0.13);
    }
    playHubbleToggle(subtracted) {
      this.unlockAndStartBgm();
      if (subtracted) {
        this.synthTone(260, 520, 0.24, "sine", 0.18, 0);
        this.synthTone(390, 780, 0.28, "triangle", 0.12, 0.05);
      } else {
        this.synthTone(520, 240, 0.24, "sine", 0.16, 0);
      }
    }
    playProbe(speedKmS) {
      const now = performance.now();
      if (now - this.lastProbeTick < 140) return;
      this.lastProbeTick = now;
      const freq = 320 + Math.min(800, speedKmS * 0.55);
      this.synthTone(freq, freq * 1.02, 0.08, "sine", 0.08);
    }
    playPopup() {
      this.unlockAndStartBgm();
      this.synthTone(440, 554.37, 0.12, "sine", 0.12, 0);
      this.synthTone(659.25, 659.25, 0.18, "sine", 0.1, 0.07);
    }
    playValidateSuccess() {
      this.unlockAndStartBgm();
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, idx) => {
        this.synthTone(n, n * 1.005, 0.34, "sine", 0.16, idx * 0.08);
        this.synthTone(n * 0.5, n * 0.5, 0.38, "triangle", 0.07, idx * 0.08);
      });
    }
    playValidateRetry() {
      this.unlockAndStartBgm();
      this.synthTone(330, 293.66, 0.16, "triangle", 0.14, 0);
      this.synthTone(293.66, 246.94, 0.22, "sine", 0.12, 0.11);
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/glossary.ts
  var GLOSSARY_ENTRIES = [
    {
      id: "watershed",
      term: "Gravitational Watershed",
      shortTag: "Cosmic Basin Divide",
      accent: "gold",
      summary: "A region of space where all galaxies are pulled by gravity toward the same central supercluster basin, separated from neighboring basins by an invisible ridge.",
      analogy: "Think of a mountain ridge on Earth: raindrops falling on one side flow into the Pacific Ocean, while drops on the other side flow into the Atlantic. Galaxies follow gravity divides the exact same way!",
      realWorld: "Astronomers mapped our home watershed\u2014Laniakea\u2014in 2014 by measuring the motions of over 8,000 galaxies across 520 million light-years.",
      unlockSector: 1
    },
    {
      id: "great-attractor",
      term: "The Great Attractor",
      shortTag: "Laniakea Gravity Valley",
      accent: "gold",
      summary: "A massive gravitational valley deep inside the Laniakea Supercluster that draws our Milky Way and 100,000 neighboring galaxies toward it at roughly 600 km/s.",
      analogy: "Like the lowest lake at the bottom of a giant river valley, every golden galaxy stream in Laniakea bends inward toward this dense region.",
      realWorld: 'Because the Great Attractor sits behind the dusty plane of our own Milky Way (the "Zone of Avoidance"), astronomers use radio and infrared telescopes to see through the dust.',
      unlockSector: 1
    },
    {
      id: "hubble-expansion",
      term: "Hubble Expansion",
      shortTag: "Uniform Cosmic Stretching",
      accent: "cyan",
      summary: "The steady stretching of space itself, which makes distant galaxies appear to move away from us in every direction\u2014the farther away they are, the faster they recede.",
      analogy: "Imagine raisins baked inside rising bread dough: as the dough expands, every raisin moves farther from every other raisin, even if the raisins are not moving through the dough.",
      realWorld: "Cosmographers use Hubble's Law (v = H\u2080 \xD7 distance) to predict smooth expansion and subtract it from telescope data so gravity's hidden pull becomes visible.",
      unlockSector: 2
    },
    {
      id: "peculiar-velocity",
      term: "Peculiar Velocity",
      shortTag: "True Gravity-Driven Motion",
      accent: "gold",
      summary: "A galaxy's real motion through space caused by nearby gravity\u2014what remains after you subtract smooth Hubble expansion from its total observed speed.",
      analogy: 'If you walk forward on a moving airport walkway, your "peculiar" speed is just your walking pace after subtracting the speed of the moving floor.',
      realWorld: "Our Milky Way's peculiar velocity is about 600 km/s (over 1.3 million miles per hour!) as we surf the Laniakea galaxy river.",
      unlockSector: 2
    },
    {
      id: "dipole-repeller",
      term: "The Dipole Repeller",
      shortTag: "Cosmic Underdense Void",
      accent: "violet",
      summary: "A vast, nearly empty cosmic void with far fewer galaxies than average. Because surrounding regions have stronger gravity, galaxies stream away from this void as if being pushed.",
      analogy: "In a tug-of-war where one team suddenly lets go, the rope shoots away from the empty side. A cosmic void acts like an empty side in gravity's tug-of-war!",
      realWorld: "Discovered in 2017, the Dipole Repeller works opposite the Shapley Supercluster, contributing nearly half of the Milky Way's 600 km/s cosmic push-pull speed.",
      unlockSector: 3
    },
    {
      id: "shapley-supercluster",
      term: "Shapley Supercluster",
      shortTag: "Deep Gravity Anchor",
      accent: "gold",
      summary: "One of the largest concentrations of mass in the nearby universe, lying beyond the Great Attractor and pulling the entire Laniakea basin gently in its direction.",
      analogy: "If the Great Attractor is a big valley lake, the Shapley Supercluster is the massive ocean trench just beyond the hills, tugging the whole river system downstream.",
      realWorld: "Using velocity probes and 3D cosmic flow maps (like the Cosmicflows catalog), astrophysicists trace how Laniakea's feather-like streams converge toward both the Great Attractor and Shapley.",
      unlockSector: 4
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: 0,
      badge: "STEP 1 OF 3 \u2022 COSMIC WATERSHEDS",
      title: "Galaxies Flow Like Rivers",
      body: "Just as rainwater flows down opposite sides of a mountain ridge into different river basins, galaxies ride gravitational streams. Gold streams flow into our home basin, Laniakea, while cyan streams flow into neighboring Perseus-Pisces.",
      actionHint: "Observe where the gold and cyan streams split apart."
    },
    {
      id: 1,
      badge: "STEP 2 OF 3 \u2022 DRAW THE DIVIDE",
      title: "Sketch the Watershed Boundary",
      body: "Click and drag (or touch and drag) across the star map to draw a glowing dividing line right between the golden Laniakea streams and the cyan Perseus-Pisces streams.",
      actionHint: "Draw a boundary line between the gold and cyan flows now!",
      requiresStroke: true
    },
    {
      id: 2,
      badge: "STEP 3 OF 3 \u2022 VERIFY YOUR MAP",
      title: "Test & Validate Your Boundary",
      body: 'Ready to check your cosmography? Press "Validate Map" below to run a gravity scan. Reach the target accuracy to isolate Laniakea and unlock the next cosmic sector!',
      actionHint: 'Click "Validate Map" to score your watershed divide.',
      highlightElement: "btn-validate"
    }
  ];
  function getGlossaryById(id) {
    return GLOSSARY_ENTRIES.find((entry) => entry.id === id);
  }

  // src/levels.ts
  var LEVELS = [
    {
      id: 1,
      code: "SECTOR 01",
      name: "Milky Way & Great Attractor",
      subtitle: "Two-Basin Watershed Divide",
      objective: "Draw the watershed boundary separating golden Laniakea streams from cool cyan Perseus-Pisces streams.",
      targetAccuracy: 70,
      hubbleUnlocked: false,
      initialHubbleSubtracted: true,
      hubbleStrength: 0,
      probeUnlocked: false,
      milkyWay: { x: -0.14, y: 0.14 },
      ambientFlow: { x: -0.05, y: 0 },
      nodes: [
        {
          id: "great-attractor",
          label: "Great Attractor",
          sublabel: "Laniakea Core",
          x: -0.52,
          y: -0.04,
          strength: 1.15,
          softening: 0.18,
          falloff: 1.22,
          basin: "laniakea",
          radiusVis: 24
        },
        {
          id: "virgo-filaments",
          label: "Virgo Spur",
          sublabel: "Laniakea Feather",
          x: -0.34,
          y: 0.25,
          strength: 0.34,
          softening: 0.24,
          falloff: 1.25,
          basin: "laniakea",
          radiusVis: 12
        },
        {
          id: "perseus-pisces",
          label: "Perseus-Pisces",
          sublabel: "Neighboring Basin",
          x: 0.58,
          y: 0.04,
          strength: 1.05,
          softening: 0.19,
          falloff: 1.22,
          basin: "perseus",
          radiusVis: 22
        }
      ],
      unlocksConcepts: ["watershed", "great-attractor"],
      completionFact: "You isolated our home watershed! The Milky Way rides a golden Laniakea river of 100,000 galaxies streaming at ~600 km/s toward the Great Attractor."
    },
    {
      id: 2,
      code: "SECTOR 02",
      name: "Hubble Expansion Subtraction",
      subtitle: "Revealing Peculiar Velocities",
      objective: 'Toggle "Subtract Hubble Flow" to remove uniform cosmic expansion, then trace the revealed Laniakea watershed divide.',
      targetAccuracy: 73,
      hubbleUnlocked: true,
      initialHubbleSubtracted: false,
      hubbleStrength: 2.35,
      probeUnlocked: false,
      milkyWay: { x: -0.08, y: -0.06 },
      ambientFlow: { x: -0.04, y: -0.02 },
      nodes: [
        {
          id: "great-attractor-2",
          label: "Great Attractor",
          sublabel: "Laniakea Core",
          x: -0.54,
          y: 0.1,
          strength: 1.18,
          softening: 0.18,
          falloff: 1.22,
          basin: "laniakea",
          radiusVis: 24
        },
        {
          id: "centaurus-stream",
          label: "Centaurus Stream",
          sublabel: "Laniakea Plume",
          x: -0.28,
          y: -0.22,
          strength: 0.42,
          softening: 0.22,
          falloff: 1.25,
          basin: "laniakea",
          radiusVis: 13
        },
        {
          id: "perseus-pisces-2",
          label: "Perseus-Pisces",
          sublabel: "Neighboring Basin",
          x: 0.56,
          y: -0.1,
          strength: 1.08,
          softening: 0.18,
          falloff: 1.22,
          basin: "perseus",
          radiusVis: 22
        },
        {
          id: "pisces-ridge",
          label: "Pisces Filament",
          sublabel: "Outer Basin",
          x: 0.46,
          y: 0.24,
          strength: 0.35,
          softening: 0.23,
          falloff: 1.24,
          basin: "perseus",
          radiusVis: 12
        }
      ],
      unlocksConcepts: ["hubble-expansion", "peculiar-velocity"],
      introConceptId: "hubble-expansion",
      completionFact: "Brilliant cosmography! Subtracting smooth Hubble expansion strips away the illusion that everything flies straight away from us, unveiling each galaxy's true peculiar velocity."
    },
    {
      id: 3,
      code: "SECTOR 03",
      name: "The Dipole Repeller",
      subtitle: "Cosmic Void & 3-Way Flow Divide",
      objective: "Map the curved watershed boundary shaped by the Dipole Repeller void pushing galaxies into both Laniakea and Perseus-Pisces.",
      targetAccuracy: 75,
      hubbleUnlocked: true,
      initialHubbleSubtracted: true,
      hubbleStrength: 2.1,
      probeUnlocked: false,
      milkyWay: { x: -0.18, y: 0.16 },
      ambientFlow: { x: -0.04, y: 0.01 },
      nodes: [
        {
          id: "great-attractor-3",
          label: "Great Attractor",
          sublabel: "Laniakea Core",
          x: -0.58,
          y: -0.06,
          strength: 1.22,
          softening: 0.18,
          falloff: 1.22,
          basin: "laniakea",
          radiusVis: 24
        },
        {
          id: "pavo-indus",
          label: "Pavo-Indus Stream",
          sublabel: "Laniakea Wing",
          x: -0.26,
          y: 0.26,
          strength: 0.44,
          softening: 0.22,
          falloff: 1.25,
          basin: "laniakea",
          radiusVis: 13
        },
        {
          id: "dipole-repeller",
          label: "Dipole Repeller",
          sublabel: "Cosmic Void (Push)",
          x: 0.12,
          y: -0.14,
          strength: -0.62,
          softening: 0.2,
          falloff: 1.28,
          basin: "void",
          radiusVis: 22
        },
        {
          id: "perseus-pisces-3",
          label: "Perseus-Pisces",
          sublabel: "Neighboring Basin",
          x: 0.64,
          y: 0.08,
          strength: 1.15,
          softening: 0.18,
          falloff: 1.22,
          basin: "perseus",
          radiusVis: 22
        }
      ],
      unlocksConcepts: ["dipole-repeller"],
      introConceptId: "dipole-repeller",
      completionFact: "Gravity doesn't only pull\u2014empty voids matter too! The Dipole Repeller's lack of mass sends galaxies streaming outward in both directions, carving a sweeping curve in the watershed divide."
    },
    {
      id: 4,
      code: "SECTOR 04",
      name: "Shapley Supercluster Convergence",
      subtitle: "Full Laniakea Feather & Velocity Probe",
      objective: "Use the Velocity Probe to inspect km/s speeds along the saddle ridge, then draw the full Laniakea\u2013Shapley watershed boundary.",
      targetAccuracy: 78,
      hubbleUnlocked: true,
      initialHubbleSubtracted: true,
      hubbleStrength: 2.2,
      probeUnlocked: true,
      milkyWay: { x: -0.06, y: 0.12 },
      ambientFlow: { x: -0.07, y: -0.01 },
      nodes: [
        {
          id: "shapley-core",
          label: "Shapley Supercluster",
          sublabel: "Deep Gravity Anchor",
          x: -0.78,
          y: -0.14,
          strength: 1.15,
          softening: 0.22,
          falloff: 1.18,
          basin: "laniakea",
          radiusVis: 26
        },
        {
          id: "great-attractor-4",
          label: "Great Attractor",
          sublabel: "Laniakea Heart",
          x: -0.4,
          y: -0.02,
          strength: 0.88,
          softening: 0.19,
          falloff: 1.24,
          basin: "laniakea",
          radiusVis: 20
        },
        {
          id: "hydra-feather",
          label: "Hydra-Centaurus",
          sublabel: "Golden Plume",
          x: -0.22,
          y: 0.26,
          strength: 0.34,
          softening: 0.22,
          falloff: 1.26,
          basin: "laniakea",
          radiusVis: 12
        },
        {
          id: "dipole-repeller-4",
          label: "Dipole Repeller",
          sublabel: "Cosmic Void",
          x: 0.22,
          y: 0.18,
          strength: -0.52,
          softening: 0.2,
          falloff: 1.28,
          basin: "void",
          radiusVis: 20
        },
        {
          id: "perseus-pisces-4",
          label: "Perseus-Pisces",
          sublabel: "Neighboring Basin",
          x: 0.68,
          y: -0.12,
          strength: 1.24,
          softening: 0.19,
          falloff: 1.2,
          basin: "perseus",
          radiusVis: 23
        },
        {
          id: "cetus-spur",
          label: "Cetus Wall",
          sublabel: "Outer Basin",
          x: 0.62,
          y: 0.26,
          strength: 0.42,
          softening: 0.22,
          falloff: 1.24,
          basin: "perseus",
          radiusVis: 13
        }
      ],
      unlocksConcepts: ["shapley-supercluster"],
      introConceptId: "shapley-supercluster",
      completionFact: "Mission complete, Chief Cosmography Hydrologist! You mapped the full 520-million-light-year Laniakea watershed\u2014showing how our Milky Way flows past the Great Attractor toward the mighty Shapley Supercluster."
    }
  ];

  // src/simulation.ts
  var WORLD_HALF_X = 1;
  var WORLD_HALF_Y = 0.56;
  var GRID_COLS = 96;
  var GRID_ROWS = 56;
  var SPEED_TO_KMS = 385;
  function computePeculiarVelocity(level, x, y) {
    let vx = level.ambientFlow ? level.ambientFlow.x : 0;
    let vy = level.ambientFlow ? level.ambientFlow.y : 0;
    for (let i = 0; i < level.nodes.length; i++) {
      const n = level.nodes[i];
      const dx = n.x - x;
      const dy = n.y - y;
      const distSq = dx * dx + dy * dy;
      const softSq = n.softening * n.softening;
      const denom = Math.pow(distSq + softSq, n.falloff);
      const factor = n.strength / denom;
      vx += dx * factor;
      vy += dy * factor;
    }
    return { x: vx, y: vy };
  }
  function computeDisplayVelocity(level, x, y, hubbleFactor) {
    const pec = computePeculiarVelocity(level, x, y);
    if (hubbleFactor <= 1e-3 || level.hubbleStrength <= 0) {
      return pec;
    }
    const hx = (x - level.milkyWay.x) * level.hubbleStrength * hubbleFactor;
    const hy = (y - level.milkyWay.y) * level.hubbleStrength * hubbleFactor;
    return { x: pec.x + hx, y: pec.y + hy };
  }
  function velocityToKmS(vx, vy) {
    const mag = Math.hypot(vx, vy);
    const compressed = mag / (1 + mag * 0.22);
    return Math.round(Math.min(1450, Math.max(45, compressed * SPEED_TO_KMS)));
  }
  function classifyPointBasin(level, startX, startY) {
    let x = startX;
    let y = startY;
    const stepSize = 0.024;
    const maxSteps = 110;
    for (let s = 0; s < maxSteps; s++) {
      for (let i = 0; i < level.nodes.length; i++) {
        const n = level.nodes[i];
        if (n.strength > 0) {
          const dx = n.x - x;
          const dy = n.y - y;
          if (dx * dx + dy * dy < 45e-4) {
            return n.basin;
          }
        }
      }
      const v = computePeculiarVelocity(level, x, y);
      const mag = Math.hypot(v.x, v.y);
      if (mag < 1e-4) break;
      x += v.x / mag * stepSize;
      y += v.y / mag * stepSize;
      if (Math.abs(x) > 1.45 || Math.abs(y) > 0.95) {
        return x < 0 ? "laniakea" : "perseus";
      }
    }
    let bestScore = -Infinity;
    let bestBasin = "laniakea";
    for (let i = 0; i < level.nodes.length; i++) {
      const n = level.nodes[i];
      if (n.strength <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y) + 0.05;
      const score = n.strength / d;
      if (score > bestScore) {
        bestScore = score;
        bestBasin = n.basin;
      }
    }
    return bestBasin;
  }
  function gridToWorld(gx, gy) {
    const x = -WORLD_HALF_X + gx / (GRID_COLS - 1) * (WORLD_HALF_X * 2);
    const y = -WORLD_HALF_Y + gy / (GRID_ROWS - 1) * (WORLD_HALF_Y * 2);
    return { x, y };
  }
  function lookupBasinFast(field, x, y) {
    const u = (x + WORLD_HALF_X) / (WORLD_HALF_X * 2);
    const v = (y + WORLD_HALF_Y) / (WORLD_HALF_Y * 2);
    const gx = Math.max(0, Math.min(field.gridCols - 1, Math.round(u * (field.gridCols - 1))));
    const gy = Math.max(0, Math.min(field.gridRows - 1, Math.round(v * (field.gridRows - 1))));
    return field.basinGrid[gy * field.gridCols + gx] === 0 ? "laniakea" : "perseus";
  }
  function traceStreamline(level, seedX, seedY, hubbleFactor, basin, prominence, phase) {
    const step = 0.018;
    const maxForward = 72;
    const maxBackward = 56;
    const forward = [];
    const backward = [];
    let speedSum = 0;
    let speedCount = 0;
    const isNearNode = (px, py, stopAtPositive) => {
      for (let i = 0; i < level.nodes.length; i++) {
        const n = level.nodes[i];
        if (stopAtPositive && n.strength > 0) {
          const d2 = (n.x - px) * (n.x - px) + (n.y - py) * (n.y - py);
          if (d2 < 22e-4) return true;
        } else if (!stopAtPositive && n.strength < 0) {
          const d2 = (n.x - px) * (n.x - px) + (n.y - py) * (n.y - py);
          if (d2 < 3e-3) return true;
        }
      }
      return false;
    };
    let x = seedX;
    let y = seedY;
    for (let i = 0; i < maxForward; i++) {
      if (Math.abs(x) > WORLD_HALF_X * 1.03 || Math.abs(y) > WORLD_HALF_Y * 1.04) break;
      const v = computeDisplayVelocity(level, x, y, hubbleFactor);
      const mag = Math.hypot(v.x, v.y);
      if (mag < 1e-4) break;
      speedSum += velocityToKmS(v.x, v.y);
      speedCount++;
      x += v.x / mag * step;
      y += v.y / mag * step;
      forward.push({ x, y });
      if (hubbleFactor < 0.5 && isNearNode(x, y, true)) break;
    }
    x = seedX;
    y = seedY;
    for (let i = 0; i < maxBackward; i++) {
      if (Math.abs(x) > WORLD_HALF_X * 1.03 || Math.abs(y) > WORLD_HALF_Y * 1.04) break;
      const v = computeDisplayVelocity(level, x, y, hubbleFactor);
      const mag = Math.hypot(v.x, v.y);
      if (mag < 1e-4) break;
      x -= v.x / mag * step;
      y -= v.y / mag * step;
      backward.push({ x, y });
      if (hubbleFactor < 0.5 && isNearNode(x, y, false)) break;
      if (hubbleFactor >= 0.5 && Math.hypot(x - level.milkyWay.x, y - level.milkyWay.y) < 0.035) {
        break;
      }
    }
    backward.reverse();
    const points = [...backward, { x: seedX, y: seedY }, ...forward];
    if (points.length < 7) return null;
    return {
      points,
      basin,
      avgSpeed: speedCount > 0 ? speedSum / speedCount : 450,
      prominence,
      phase
    };
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function buildSectorField(level) {
    const basinGrid = new Uint8Array(GRID_COLS * GRID_ROWS);
    for (let gy = 0; gy < GRID_ROWS; gy++) {
      for (let gx = 0; gx < GRID_COLS; gx++) {
        const p = gridToWorld(gx, gy);
        const b = classifyPointBasin(level, p.x, p.y);
        basinGrid[gy * GRID_COLS + gx] = b === "laniakea" ? 0 : 1;
      }
    }
    const dividePoints = [];
    for (let gy = 2; gy < GRID_ROWS - 3; gy++) {
      for (let gx = 2; gx < GRID_COLS - 3; gx++) {
        const idx = gy * GRID_COLS + gx;
        const cur = basinGrid[idx];
        const right = basinGrid[idx + 1];
        const down = basinGrid[idx + GRID_COLS];
        if (cur !== right || cur !== down) {
          const p = gridToWorld(gx + 0.5, gy + 0.5);
          if (Math.abs(p.x) <= 0.92 && Math.abs(p.y) <= 0.5) {
            dividePoints.push(p);
          }
        }
      }
    }
    const rand = mulberry32(1263 + level.id * 97);
    const peculiarStreamlines = [];
    const seedCols = 14;
    const seedRows = 9;
    for (let r = 0; r < seedRows; r++) {
      for (let c = 0; c < seedCols; c++) {
        const jx = (rand() - 0.5) * 0.08;
        const jy = (rand() - 0.5) * 0.07;
        const sx = -0.94 + c / (seedCols - 1) * 1.88 + jx;
        const sy = -0.5 + r / (seedRows - 1) * 1 + jy;
        const basin = classifyPointBasin(level, sx, sy);
        const prominence = basin === "laniakea" ? 0.62 + rand() * 0.38 : 0.48 + rand() * 0.36;
        const sl = traceStreamline(level, sx, sy, 0, basin, prominence, rand() * Math.PI * 2);
        if (sl) peculiarStreamlines.push(sl);
      }
    }
    const coreNode = level.nodes.find((n) => n.basin === "laniakea");
    if (coreNode) {
      for (let k = 0; k < 18; k++) {
        const ang = k / 18 * Math.PI * 2 + (rand() - 0.5) * 0.12;
        const dist = 0.2 + rand() * 0.24;
        const sx = Math.max(-0.92, Math.min(0.92, coreNode.x + Math.cos(ang) * dist));
        const sy = Math.max(-0.5, Math.min(0.5, coreNode.y + Math.sin(ang) * dist));
        const basin = classifyPointBasin(level, sx, sy);
        const sl = traceStreamline(level, sx, sy, 0, basin, 0.92, rand() * Math.PI * 2);
        if (sl) peculiarStreamlines.push(sl);
      }
    }
    const hubbleStreamlines = [];
    if (level.hubbleStrength > 0) {
      const rays = 44;
      for (let i = 0; i < rays; i++) {
        const ang = i / rays * Math.PI * 2 + (rand() - 0.5) * 0.04;
        const dist = 0.14 + i % 3 * 0.12;
        const sx = level.milkyWay.x + Math.cos(ang) * dist;
        const sy = level.milkyWay.y + Math.sin(ang) * dist;
        const sl = traceStreamline(level, sx, sy, 1, "perseus", 0.65, rand() * Math.PI * 2);
        if (sl) hubbleStreamlines.push(sl);
      }
    }
    return {
      level,
      gridCols: GRID_COLS,
      gridRows: GRID_ROWS,
      basinGrid,
      dividePoints,
      peculiarStreamlines,
      hubbleStreamlines
    };
  }
  function createGalaxyParticles(field, count) {
    const particles = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() * 2 - 1) * WORLD_HALF_X * 0.98;
      const y = (Math.random() * 2 - 1) * WORLD_HALF_Y * 0.98;
      const basin = lookupBasinFast(field, x, y);
      particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        basin,
        age: Math.random() * 5,
        maxAge: 3.2 + Math.random() * 3.8,
        size: 1.2 + Math.random() * 1.9,
        brightness: 0.55 + Math.random() * 0.45
      });
    }
    return particles;
  }
  function stepGalaxyParticles(field, particles, dt, hubbleFactor) {
    const level = field.level;
    const clampedDt = Math.min(dt, 0.05);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      p.age += clampedDt;
      const v = computeDisplayVelocity(level, p.x, p.y, hubbleFactor);
      const speed = Math.hypot(v.x, v.y);
      const visSpeed = Math.min(0.42, Math.max(0.045, speed * 0.11));
      if (speed > 1e-4) {
        p.x += v.x / speed * visSpeed * clampedDt;
        p.y += v.y / speed * visSpeed * clampedDt;
      }
      let respawn = p.age >= p.maxAge || Math.abs(p.x) > WORLD_HALF_X * 1.04 || Math.abs(p.y) > WORLD_HALF_Y * 1.05;
      if (!respawn && hubbleFactor < 0.5) {
        for (let j = 0; j < level.nodes.length; j++) {
          const n = level.nodes[j];
          if (n.strength > 0) {
            const dx = n.x - p.x;
            const dy = n.y - p.y;
            if (dx * dx + dy * dy < 2e-3) {
              respawn = true;
              break;
            }
          }
        }
      }
      if (respawn) {
        p.x = (Math.random() * 2 - 1) * WORLD_HALF_X * 0.96;
        p.y = (Math.random() * 2 - 1) * WORLD_HALF_Y * 0.96;
        p.prevX = p.x;
        p.prevY = p.y;
        p.age = 0;
        p.maxAge = 3.2 + Math.random() * 3.8;
        p.basin = lookupBasinFast(field, p.x, p.y);
      }
    }
  }
  function sampleProbe(field, worldPos, hubbleFactor) {
    const v = computeDisplayVelocity(field.level, worldPos.x, worldPos.y, hubbleFactor);
    const speedKmS = velocityToKmS(v.x, v.y);
    const angleDeg = Math.round((Math.atan2(v.y, v.x) * 180 / Math.PI + 360) % 360);
    const basin = lookupBasinFast(field, worldPos.x, worldPos.y);
    return {
      worldPos: { x: worldPos.x, y: worldPos.y },
      vx: v.x,
      vy: v.y,
      speedKmS,
      angleDeg,
      basin,
      hubbleActive: hubbleFactor > 0.3
    };
  }

  // src/renderer.ts
  var CosmographyRenderer = class {
    canvas;
    ctx;
    stars = [];
    width = 1280;
    height = 720;
    dpr = 1;
    // Viewport transform (world -> CSS px)
    scale = 400;
    offsetX = 640;
    offsetY = 360;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      this.initStars();
      this.resize();
    }
    initStars() {
      let s = 4242;
      const rand = () => {
        s = s * 1664525 + 1013904223 >>> 0;
        return s / 4294967296;
      };
      const tints = ["#dbeafe", "#fef3c7", "#e0e7ff", "#ffffff", "#bae6fd"];
      this.stars = [];
      for (let i = 0; i < 165; i++) {
        this.stars.push({
          u: rand(),
          v: rand(),
          r: 0.55 + rand() * 1.35,
          alpha: 0.18 + rand() * 0.55,
          twinklePhase: rand() * Math.PI * 2,
          tint: tints[Math.floor(rand() * tints.length)]
        });
      }
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, Math.round(rect.width || window.innerWidth));
      this.height = Math.max(240, Math.round(rect.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      const isShort = this.height < 460;
      const topMargin = isShort ? 56 : 74;
      const bottomMargin = isShort ? 66 : 86;
      const sideMargin = this.width < 520 ? 18 : 36;
      const availW = Math.max(200, this.width - sideMargin * 2);
      const availH = Math.max(160, this.height - topMargin - bottomMargin);
      const scaleX = availW / (WORLD_HALF_X * 2);
      const scaleY = availH / (WORLD_HALF_Y * 2);
      this.scale = Math.min(scaleX, scaleY);
      this.offsetX = this.width * 0.5;
      this.offsetY = topMargin + availH * 0.5;
    }
    worldToScreen(p) {
      return {
        x: this.offsetX + p.x * this.scale,
        y: this.offsetY + p.y * this.scale
      };
    }
    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.offsetX) / this.scale,
        y: (sy - this.offsetY) / this.scale
      };
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.drawBackdrop(ctx, state);
      this.drawStarsAndGrid(ctx, state);
      this.drawStreamlines(ctx, state);
      this.drawParticles(ctx, state);
      this.drawNodesAndMilkyWay(ctx, state);
      if (state.showMissedHints && state.validation && state.validation.missedPoints.length > 0) {
        this.drawMissedHints(ctx, state.validation.missedPoints, state.time);
      }
      this.drawPlayerStrokes(ctx, state);
      if (state.validationFlash > 0.01) {
        this.drawValidationPulse(ctx, state);
      }
      if (!state.isTitleScreen) {
        this.drawToolOverlay(ctx, state);
      }
      ctx.restore();
    }
    drawBackdrop(ctx, state) {
      const grad = ctx.createRadialGradient(
        this.offsetX - this.scale * 0.25,
        this.offsetY,
        this.scale * 0.1,
        this.offsetX,
        this.offsetY,
        Math.max(this.width, this.height) * 0.85
      );
      grad.addColorStop(0, "#0c1224");
      grad.addColorStop(0.55, "#070a17");
      grad.addColorStop(1, "#04060d");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      const peculiarVis = Math.max(0.15, 1 - state.hubbleFactor * 0.85);
      for (const node of state.field.level.nodes) {
        const sp = this.worldToScreen(node);
        const rad = this.scale * (node.basin === "void" ? 0.42 : 0.56);
        const ng = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, rad);
        if (node.basin === "laniakea") {
          ng.addColorStop(0, `rgba(255, 209, 102, ${0.14 * peculiarVis})`);
          ng.addColorStop(0.45, `rgba(244, 162, 97, ${0.055 * peculiarVis})`);
          ng.addColorStop(1, "rgba(6, 8, 18, 0)");
        } else if (node.basin === "perseus") {
          ng.addColorStop(0, `rgba(76, 201, 240, ${0.12 * peculiarVis})`);
          ng.addColorStop(0.45, `rgba(67, 97, 238, ${0.05 * peculiarVis})`);
          ng.addColorStop(1, "rgba(6, 8, 18, 0)");
        } else {
          ng.addColorStop(0, `rgba(157, 78, 221, ${0.14 * peculiarVis})`);
          ng.addColorStop(0.5, `rgba(90, 24, 154, ${0.045 * peculiarVis})`);
          ng.addColorStop(1, "rgba(6, 8, 18, 0)");
        }
        ctx.fillStyle = ng;
        ctx.fillRect(sp.x - rad, sp.y - rad, rad * 2, rad * 2);
      }
    }
    drawStarsAndGrid(ctx, state) {
      for (let i = 0; i < this.stars.length; i++) {
        const st = this.stars[i];
        const twinkle = 0.72 + 0.28 * Math.sin(state.time * 1.4 + st.twinklePhase);
        ctx.globalAlpha = st.alpha * twinkle;
        ctx.fillStyle = st.tint;
        ctx.beginPath();
        ctx.arc(st.u * this.width, st.v * this.height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const mw = this.worldToScreen(state.field.level.milkyWay);
      ctx.save();
      ctx.strokeStyle = "rgba(148, 185, 255, 0.055)";
      ctx.lineWidth = 1;
      const rings = [0.28, 0.56, 0.84, 1.12];
      for (const r of rings) {
        ctx.beginPath();
        ctx.arc(mw.x, mw.y, r * this.scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      const tl = this.worldToScreen({ x: -WORLD_HALF_X, y: -WORLD_HALF_Y });
      const br = this.worldToScreen({ x: WORLD_HALF_X, y: WORLD_HALF_Y });
      ctx.strokeStyle = "rgba(148, 185, 255, 0.08)";
      ctx.setLineDash([6, 8]);
      ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawStreamlines(ctx, state) {
      const peculiarAlpha = Math.max(0, 1 - state.hubbleFactor);
      const hubbleAlpha = Math.max(0, state.hubbleFactor);
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalCompositeOperation = "lighter";
      if (peculiarAlpha > 0.02) {
        this.renderStreamlineSet(
          ctx,
          state.field.peculiarStreamlines,
          peculiarAlpha,
          state.time,
          false
        );
      }
      if (hubbleAlpha > 0.02 && state.field.hubbleStreamlines.length > 0) {
        this.renderStreamlineSet(
          ctx,
          state.field.hubbleStreamlines,
          hubbleAlpha * 0.85,
          state.time,
          true
        );
      }
      ctx.restore();
    }
    renderStreamlineSet(ctx, streamlines, masterAlpha, time, isHubble) {
      for (let i = 0; i < streamlines.length; i++) {
        const sl = streamlines[i];
        const pts = sl.points;
        if (pts.length < 2) continue;
        const pulse = 0.82 + 0.18 * Math.sin(time * 1.8 + sl.phase);
        const baseAlpha = masterAlpha * sl.prominence * pulse;
        ctx.beginPath();
        const p0 = this.worldToScreen(pts[0]);
        ctx.moveTo(p0.x, p0.y);
        for (let k = 1; k < pts.length; k++) {
          const pk = this.worldToScreen(pts[k]);
          ctx.lineTo(pk.x, pk.y);
        }
        if (isHubble) {
          ctx.strokeStyle = `rgba(148, 197, 255, ${0.14 * baseAlpha})`;
          ctx.lineWidth = 3.2;
          ctx.stroke();
          ctx.strokeStyle = `rgba(203, 226, 255, ${0.32 * baseAlpha})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        } else if (sl.basin === "laniakea") {
          ctx.strokeStyle = `rgba(244, 162, 97, ${0.14 * baseAlpha})`;
          ctx.lineWidth = 4.6 * sl.prominence;
          ctx.stroke();
          ctx.strokeStyle = `rgba(255, 209, 102, ${0.42 * baseAlpha})`;
          ctx.lineWidth = 1.35 * (0.7 + sl.prominence * 0.45);
          ctx.stroke();
        } else {
          ctx.strokeStyle = `rgba(67, 97, 238, ${0.16 * baseAlpha})`;
          ctx.lineWidth = 4.2 * sl.prominence;
          ctx.stroke();
          ctx.strokeStyle = `rgba(76, 201, 240, ${0.38 * baseAlpha})`;
          ctx.lineWidth = 1.25 * (0.7 + sl.prominence * 0.4);
          ctx.stroke();
        }
        if (sl.prominence > 0.72 && pts.length > 10 && i % 2 === 0) {
          const idx = Math.floor(pts.length * 0.65);
          const a = this.worldToScreen(pts[idx - 1]);
          const b = this.worldToScreen(pts[idx]);
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          const sz = 4.5;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - Math.cos(ang - 0.5) * sz, b.y - Math.sin(ang - 0.5) * sz);
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - Math.cos(ang + 0.5) * sz, b.y - Math.sin(ang + 0.5) * sz);
          ctx.strokeStyle = isHubble ? `rgba(203, 226, 255, ${0.45 * baseAlpha})` : sl.basin === "laniakea" ? `rgba(255, 228, 148, ${0.58 * baseAlpha})` : `rgba(122, 225, 255, ${0.52 * baseAlpha})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }
    drawParticles(ctx, state) {
      const isHubbleDominant = state.hubbleFactor > 0.55;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (let i = 0; i < state.particles.length; i++) {
        const p = state.particles[i];
        const lifeRatio = p.age / p.maxAge;
        const fade = lifeRatio < 0.15 ? lifeRatio / 0.15 : lifeRatio > 0.8 ? (1 - lifeRatio) / 0.2 : 1;
        const alpha = Math.max(0, fade * p.brightness);
        if (alpha <= 0.02) continue;
        const sp = this.worldToScreen(p);
        const prev = this.worldToScreen({ x: p.prevX, y: p.prevY });
        const tx = sp.x - (sp.x - prev.x) * 3.8;
        const ty = sp.y - (sp.y - prev.y) * 3.8;
        if (isHubbleDominant) {
          ctx.strokeStyle = `rgba(191, 219, 254, ${alpha * 0.55})`;
          ctx.fillStyle = `rgba(224, 242, 254, ${alpha * 0.85})`;
        } else if (p.basin === "laniakea") {
          ctx.strokeStyle = `rgba(244, 162, 97, ${alpha * 0.65})`;
          ctx.fillStyle = `rgba(255, 232, 163, ${alpha * 0.95})`;
        } else {
          ctx.strokeStyle = `rgba(76, 201, 240, ${alpha * 0.6})`;
          ctx.fillStyle = `rgba(165, 243, 252, ${alpha * 0.92})`;
        }
        ctx.lineWidth = Math.max(1, p.size * 0.85);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, p.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawNodesAndMilkyWay(ctx, state) {
      const level = state.field.level;
      const compact = this.width < 600;
      for (const node of level.nodes) {
        const sp = this.worldToScreen(node);
        const pulse = 1 + 0.09 * Math.sin(state.time * 2.2 + node.x * 4);
        if (node.basin === "void") {
          ctx.save();
          for (let r = 0; r < 3; r++) {
            const phase = (state.time * 0.45 + r / 3) % 1;
            const rad = 10 + phase * (node.radiusVis * 1.9);
            ctx.strokeStyle = `rgba(192, 132, 252, ${(1 - phase) * 0.65})`;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.fillStyle = "rgba(20, 10, 38, 0.85)";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#c084fc";
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        } else {
          const isGold = node.basin === "laniakea";
          const coreColor = isGold ? "#FFF4CC" : "#E0F7FF";
          const midColor = isGold ? "rgba(255, 209, 102, 0.55)" : "rgba(76, 201, 240, 0.5)";
          const outerColor = isGold ? "rgba(244, 162, 97, 0)" : "rgba(67, 97, 238, 0)";
          const glowR = node.radiusVis * 1.65 * pulse;
          const g = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, glowR);
          g.addColorStop(0, coreColor);
          g.addColorStop(0.32, midColor);
          g.addColorStop(1, outerColor);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, glowR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, Math.max(2.6, node.radiusVis * 0.18), 0, Math.PI * 2);
          ctx.fill();
        }
        if (!state.isTitleScreen && node.radiusVis >= 18) {
          const accent = node.basin === "laniakea" ? "#FFD166" : node.basin === "perseus" ? "#4CC9F0" : "#C084FC";
          this.drawLabelPill(
            ctx,
            sp.x,
            sp.y + node.radiusVis + (compact ? 14 : 18),
            node.label,
            compact ? void 0 : node.sublabel,
            accent
          );
        }
      }
      const mw = this.worldToScreen(level.milkyWay);
      const mwVel = computeDisplayVelocity(
        level,
        level.milkyWay.x,
        level.milkyWay.y,
        state.hubbleFactor
      );
      const mwSpeed = velocityToKmS(mwVel.x, mwVel.y);
      const mag = Math.hypot(mwVel.x, mwVel.y);
      if (mag > 1e-4 && !state.isTitleScreen) {
        const arrowLen = 28;
        const ax = mw.x + mwVel.x / mag * arrowLen;
        const ay = mw.y + mwVel.y / mag * arrowLen;
        const ang = Math.atan2(ay - mw.y, ax - mw.x);
        ctx.save();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mw.x, mw.y);
        ctx.lineTo(ax, ay);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - Math.cos(ang - 0.45) * 7, ay - Math.sin(ang - 0.45) * 7);
        ctx.lineTo(ax - Math.cos(ang + 0.45) * 7, ay - Math.sin(ang + 0.45) * 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      const mwPulse = 1 + 0.14 * Math.sin(state.time * 3.1);
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(mw.x, mw.y, 7.5 * mwPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#FFFBEB";
      ctx.beginPath();
      ctx.arc(mw.x, mw.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (!state.isTitleScreen) {
        const speedLabel = state.hubbleFactor > 0.5 ? "Hubble Flow Active" : `~${mwSpeed} km/s`;
        this.drawLabelPill(
          ctx,
          mw.x,
          mw.y - 22,
          "Milky Way",
          compact ? void 0 : speedLabel,
          "#FFFFFF"
        );
      }
    }
    drawLabelPill(ctx, x, y, title, subtitle, accentColor) {
      ctx.save();
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      const titleW = ctx.measureText(title).width;
      let subW = 0;
      if (subtitle) {
        ctx.font = '400 10.5px "Chakra Petch", sans-serif';
        subW = ctx.measureText(subtitle).width;
      }
      const padX = 9;
      const boxW = Math.max(titleW, subW) + padX * 2;
      const boxH = subtitle ? 31 : 20;
      const clampedX = Math.max(boxW / 2 + 10, Math.min(this.width - boxW / 2 - 10, x));
      const bx = clampedX - boxW / 2;
      const by = y - boxH / 2;
      ctx.fillStyle = "rgba(6, 9, 20, 0.82)";
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 6);
      ctx.fill();
      ctx.globalAlpha = 0.45;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = accentColor;
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.fillText(title, clampedX, subtitle ? by + 10.5 : by + boxH * 0.5 + 0.5);
      if (subtitle) {
        ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
        ctx.font = '400 10.5px "Chakra Petch", sans-serif';
        ctx.fillText(subtitle, clampedX, by + 22.5);
      }
      ctx.restore();
    }
    drawMissedHints(ctx, missedPoints, time) {
      const pulse = 0.45 + 0.45 * Math.sin(time * 4.2);
      ctx.save();
      for (let i = 0; i < missedPoints.length; i++) {
        const sp = this.worldToScreen(missedPoints[i]);
        ctx.fillStyle = `rgba(114, 239, 221, ${0.55 * pulse})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawPlayerStrokes(ctx, state) {
      const allStrokes = state.activeStroke ? [...state.strokes, state.activeStroke] : state.strokes;
      if (allStrokes.length === 0) return;
      const mask = state.validation?.matchedStrokeMask;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let sIdx = 0; sIdx < allStrokes.length; sIdx++) {
        const stroke = allStrokes[sIdx];
        const pts = stroke.points;
        if (pts.length < 2) continue;
        const strokeMask = mask && sIdx < mask.length ? mask[sIdx] : null;
        ctx.beginPath();
        const p0 = this.worldToScreen(pts[0]);
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < pts.length; i++) {
          const pi = this.worldToScreen(pts[i]);
          ctx.lineTo(pi.x, pi.y);
        }
        ctx.strokeStyle = "rgba(114, 239, 221, 0.24)";
        ctx.lineWidth = 10;
        ctx.stroke();
        if (strokeMask) {
          for (let i = 1; i < pts.length; i++) {
            const a = this.worldToScreen(pts[i - 1]);
            const b = this.worldToScreen(pts[i]);
            const ok = strokeMask[i] || strokeMask[i - 1];
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = ok ? "#4ADE80" : "#FB7185";
            ctx.lineWidth = 3.6;
            ctx.stroke();
          }
        } else {
          ctx.strokeStyle = "#72EFDD";
          ctx.lineWidth = 3.8;
          ctx.stroke();
        }
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
    drawValidationPulse(ctx, state) {
      const progress = 1 - state.validationFlash;
      const sweepX = progress * this.width;
      const grad = ctx.createLinearGradient(sweepX - 80, 0, sweepX + 20, 0);
      const passed = state.validation?.passed;
      const rgb = passed ? "74, 222, 128" : "255, 209, 102";
      grad.addColorStop(0, `rgba(${rgb}, 0)`);
      grad.addColorStop(0.75, `rgba(${rgb}, ${0.28 * state.validationFlash})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawToolOverlay(ctx, state) {
      if (state.tool === "erase" && state.pointerWorld) {
        const sp = this.worldToScreen(state.pointerWorld);
        ctx.save();
        ctx.strokeStyle = "rgba(251, 113, 133, 0.85)";
        ctx.fillStyle = "rgba(251, 113, 133, 0.12)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (state.tool === "probe" && state.probeReading) {
        const pr = state.probeReading;
        const sp = this.worldToScreen(pr.worldPos);
        const mag = Math.hypot(pr.vx, pr.vy);
        ctx.save();
        ctx.strokeStyle = "#72EFDD";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sp.x - 19, sp.y);
        ctx.lineTo(sp.x - 9, sp.y);
        ctx.moveTo(sp.x + 9, sp.y);
        ctx.lineTo(sp.x + 19, sp.y);
        ctx.moveTo(sp.x, sp.y - 19);
        ctx.lineTo(sp.x, sp.y - 9);
        ctx.moveTo(sp.x, sp.y + 9);
        ctx.lineTo(sp.x, sp.y + 19);
        ctx.stroke();
        if (mag > 1e-4) {
          const len = Math.min(54, Math.max(20, pr.speedKmS * 0.055));
          const ax = sp.x + pr.vx / mag * len;
          const ay = sp.y + pr.vy / mag * len;
          const ang = Math.atan2(ay - sp.y, ax - sp.x);
          const vecColor = pr.hubbleActive ? "#BAE6FD" : pr.basin === "laniakea" ? "#FFD166" : "#4CC9F0";
          ctx.strokeStyle = vecColor;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(ax, ay);
          ctx.stroke();
          ctx.fillStyle = vecColor;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - Math.cos(ang - 0.45) * 8, ay - Math.sin(ang - 0.45) * 8);
          ctx.lineTo(ax - Math.cos(ang + 0.45) * 8, ay - Math.sin(ang + 0.45) * 8);
          ctx.closePath();
          ctx.fill();
        }
        const boxW = 164;
        const boxH = 54;
        const bx = Math.max(12, Math.min(this.width - boxW - 12, sp.x + 22));
        const by = Math.max(70, Math.min(this.height - boxH - 86, sp.y - boxH / 2));
        ctx.fillStyle = "rgba(6, 10, 22, 0.92)";
        ctx.strokeStyle = "rgba(114, 239, 221, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 8);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = '700 14px "Chakra Petch", sans-serif';
        ctx.fillText(`${pr.speedKmS} km/s  \u2022  ${pr.angleDeg}\xB0`, bx + 10, by + 9);
        const basinText = pr.hubbleActive ? "HUBBLE FLOW ACTIVE" : pr.basin === "laniakea" ? "LANIAKEA BASIN (GOLD)" : "PERSEUS-PISCES (CYAN)";
        ctx.fillStyle = pr.hubbleActive ? "#BAE6FD" : pr.basin === "laniakea" ? "#FFD166" : "#4CC9F0";
        ctx.font = '600 11px "Chakra Petch", sans-serif';
        ctx.fillText(basinText, bx + 10, by + 31);
        ctx.restore();
      }
    }
  };

  // src/ui.ts
  var CosmographyUI = class {
    titleOverlay;
    uiRoot;
    hudSectorCode;
    hudSectorName;
    hudSectorSub;
    hudAccValue;
    hudAccFill;
    hudAccTarget;
    btnStart;
    btnGlossary;
    btnMute;
    btnToolDraw;
    btnToolErase;
    btnToolProbe;
    btnHubble;
    dockSepHubble;
    btnClear;
    btnValidate;
    tutorialBanner;
    tutBadge;
    tutTitle;
    tutBody;
    tutHint;
    btnTutNext;
    btnTutSkip;
    feedbackToast;
    toastTimer = null;
    conceptModal;
    conceptTag;
    conceptTitle;
    conceptSummary;
    conceptAnalogy;
    conceptReal;
    btnConceptClose;
    glossaryModal;
    glossaryList;
    btnGlossaryClose;
    completeModal;
    completeTag;
    completeTitle;
    completeScore;
    completeFact;
    btnCompleteNext;
    btnCompleteStay;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.titleOverlay = this.el("title-overlay");
      this.uiRoot = this.el("ui-root");
      this.hudSectorCode = this.el("hud-sector-code");
      this.hudSectorName = this.el("hud-sector-name");
      this.hudSectorSub = this.el("hud-sector-sub");
      this.hudAccValue = this.el("hud-acc-value");
      this.hudAccFill = this.el("hud-acc-fill");
      this.hudAccTarget = this.el("hud-acc-target");
      this.btnStart = this.el("btn-start");
      this.btnGlossary = this.el("btn-glossary");
      this.btnMute = this.el("btn-mute");
      this.btnToolDraw = this.el("btn-tool-draw");
      this.btnToolErase = this.el("btn-tool-erase");
      this.btnToolProbe = this.el("btn-tool-probe");
      this.btnHubble = this.el("btn-hubble");
      this.dockSepHubble = this.el("dock-sep-hubble");
      this.btnClear = this.el("btn-clear");
      this.btnValidate = this.el("btn-validate");
      this.tutorialBanner = this.el("tutorial-banner");
      this.tutBadge = this.el("tut-badge");
      this.tutTitle = this.el("tut-title");
      this.tutBody = this.el("tut-body");
      this.tutHint = this.el("tut-hint");
      this.btnTutNext = this.el("btn-tut-next");
      this.btnTutSkip = this.el("btn-tut-skip");
      this.feedbackToast = this.el("feedback-toast");
      this.conceptModal = this.el("concept-modal");
      this.conceptTag = this.el("concept-tag");
      this.conceptTitle = this.el("concept-title");
      this.conceptSummary = this.el("concept-summary");
      this.conceptAnalogy = this.el("concept-analogy");
      this.conceptReal = this.el("concept-real");
      this.btnConceptClose = this.el("btn-concept-close");
      this.glossaryModal = this.el("glossary-modal");
      this.glossaryList = this.el("glossary-list");
      this.btnGlossaryClose = this.el("btn-glossary-close");
      this.completeModal = this.el("complete-modal");
      this.completeTag = this.el("complete-tag");
      this.completeTitle = this.el("complete-title");
      this.completeScore = this.el("complete-score");
      this.completeFact = this.el("complete-fact");
      this.btnCompleteNext = this.el("btn-complete-next");
      this.btnCompleteStay = this.el("btn-complete-stay");
      this.bindEvents();
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing required UI element #${id}`);
      return node;
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.callbacks.onStart());
      this.btnToolDraw.addEventListener("click", () => this.callbacks.onSelectTool("draw"));
      this.btnToolErase.addEventListener("click", () => this.callbacks.onSelectTool("erase"));
      this.btnToolProbe.addEventListener("click", () => this.callbacks.onSelectTool("probe"));
      this.btnHubble.addEventListener("click", () => this.callbacks.onToggleHubble());
      this.btnClear.addEventListener("click", () => this.callbacks.onClear());
      this.btnValidate.addEventListener("click", () => this.callbacks.onValidate());
      this.btnMute.addEventListener("click", () => this.callbacks.onToggleMute());
      this.btnTutNext.addEventListener("click", () => this.callbacks.onNextTutorial());
      this.btnTutSkip.addEventListener("click", () => this.callbacks.onSkipTutorial());
      this.btnConceptClose.addEventListener("click", () => this.hideConceptPopup());
      this.btnGlossaryClose.addEventListener("click", () => this.hideGlossary());
      this.btnCompleteNext.addEventListener("click", () => {
        this.hideCompleteModal();
        this.callbacks.onNextSector();
      });
      this.btnCompleteStay.addEventListener("click", () => {
        this.hideCompleteModal();
        this.callbacks.onStayInSector();
      });
      this.glossaryModal.addEventListener("click", (e) => {
        if (e.target === this.glossaryModal) this.hideGlossary();
      });
      this.conceptModal.addEventListener("click", (e) => {
        if (e.target === this.conceptModal) this.hideConceptPopup();
      });
    }
    bindGlossaryButton(onOpen) {
      this.btnGlossary.addEventListener("click", onOpen);
    }
    showTitleScreen(show) {
      this.titleOverlay.classList.toggle("hidden", !show);
      this.uiRoot.classList.toggle("hidden", show);
    }
    updateLevelHeader(level) {
      this.hudSectorCode.textContent = level.code;
      this.hudSectorName.textContent = level.name;
      this.hudSectorSub.textContent = level.subtitle;
      this.hudAccTarget.style.left = `${level.targetAccuracy}%`;
      this.btnToolProbe.classList.toggle("hidden", !level.probeUnlocked);
      this.btnHubble.classList.toggle("hidden", !level.hubbleUnlocked);
      this.dockSepHubble.classList.toggle("hidden", !level.hubbleUnlocked);
    }
    updateAccuracy(accuracy, target) {
      this.hudAccValue.textContent = `${accuracy}% / ${target}%`;
      this.hudAccFill.style.width = `${Math.max(0, Math.min(100, accuracy))}%`;
      this.hudAccValue.style.color = accuracy >= target ? "#4ADE80" : "#72EFDD";
    }
    updateToolSelection(tool) {
      this.btnToolDraw.classList.toggle("active", tool === "draw");
      this.btnToolErase.classList.toggle("active", tool === "erase");
      this.btnToolProbe.classList.toggle("active", tool === "probe");
    }
    updateHubbleButton(subtracted, unlocked) {
      if (!unlocked) return;
      this.btnHubble.textContent = subtracted ? "Hubble Subtracted: ON" : "Subtract Hubble Flow";
      this.btnHubble.classList.toggle("hubble-on", subtracted);
      this.btnHubble.classList.toggle("hubble-warn", !subtracted);
    }
    updateMuteButton(muted) {
      this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
    }
    updateTutorial(active, stepIndex) {
      if (!active || stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
        this.tutorialBanner.classList.add("hidden");
        this.btnValidate.classList.remove("hubble-warn");
        return;
      }
      const step = TUTORIAL_STEPS[stepIndex];
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      this.tutorialBanner.classList.remove("hidden");
      this.tutBadge.textContent = step.badge;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = isTouch ? step.body.replace("Click and drag (or touch and drag)", "Touch and drag") : step.body;
      this.tutHint.textContent = step.actionHint;
      this.btnTutNext.textContent = stepIndex === TUTORIAL_STEPS.length - 1 ? "Got It" : "Next Step";
      this.btnValidate.classList.toggle("hubble-warn", step.highlightElement === "btn-validate");
    }
    showToast(message, durationMs = 4400) {
      this.feedbackToast.textContent = message;
      this.feedbackToast.classList.remove("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.feedbackToast.classList.add("hidden");
        this.toastTimer = null;
      }, durationMs);
    }
    hideToast() {
      this.feedbackToast.classList.add("hidden");
    }
    showConceptPopup(entry) {
      this.conceptTag.textContent = `NEW CONCEPT \u2022 ${entry.shortTag}`;
      this.conceptTag.className = `modal-tag ${entry.accent}`;
      this.conceptTitle.textContent = entry.term;
      this.conceptSummary.textContent = entry.summary;
      this.conceptAnalogy.textContent = entry.analogy;
      this.conceptReal.textContent = entry.realWorld;
      this.conceptModal.classList.remove("hidden");
      this.callbacks.onPopupOpened?.();
    }
    hideConceptPopup() {
      this.conceptModal.classList.add("hidden");
    }
    showGlossary(unlockedIds) {
      this.glossaryList.innerHTML = "";
      for (const entry of GLOSSARY_ENTRIES) {
        const unlocked = unlockedIds.has(entry.id);
        const item = document.createElement("div");
        item.className = `glossary-item${unlocked ? "" : " locked"}`;
        const head = document.createElement("div");
        head.className = "glossary-item-head";
        const termEl = document.createElement("span");
        termEl.className = "glossary-term";
        termEl.textContent = entry.term;
        const chipEl = document.createElement("span");
        chipEl.className = `glossary-chip ${entry.accent}`;
        chipEl.textContent = unlocked ? entry.shortTag : `Unlocks in Sector 0${entry.unlockSector}`;
        head.appendChild(termEl);
        head.appendChild(chipEl);
        item.appendChild(head);
        if (unlocked) {
          const desc = document.createElement("p");
          desc.className = "glossary-desc";
          desc.textContent = entry.summary;
          const ana = document.createElement("p");
          ana.className = "glossary-analogy";
          ana.textContent = `Analogy: ${entry.analogy}`;
          item.appendChild(desc);
          item.appendChild(ana);
        } else {
          const lockedP = document.createElement("p");
          lockedP.className = "glossary-desc";
          lockedP.textContent = "Continue mapping cosmic sectors to unlock this cosmography field entry.";
          item.appendChild(lockedP);
        }
        this.glossaryList.appendChild(item);
      }
      this.glossaryModal.classList.remove("hidden");
    }
    hideGlossary() {
      this.glossaryModal.classList.add("hidden");
    }
    showCompleteModal(level, accuracy, isFinalLevel) {
      this.completeTag.textContent = `${level.code} VERIFIED`;
      this.completeTitle.textContent = isFinalLevel ? "Full Laniakea Supercluster Mapped!" : `${level.name} Cleared!`;
      this.completeScore.textContent = `${accuracy}%`;
      this.completeFact.textContent = level.completionFact;
      this.btnCompleteNext.textContent = isFinalLevel ? "Replay From Sector 01" : "Next Sector";
      this.completeModal.classList.remove("hidden");
    }
    hideCompleteModal() {
      this.completeModal.classList.add("hidden");
    }
    isAnyModalOpen() {
      return !this.conceptModal.classList.contains("hidden") || !this.glossaryModal.classList.contains("hidden") || !this.completeModal.classList.contains("hidden");
    }
  };

  // src/validation.ts
  function pointToSegmentDistSq(p, a, b) {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const apx = p.x - a.x;
    const apy = p.y - a.y;
    const abLenSq = abx * abx + aby * aby;
    if (abLenSq < 1e-8) {
      return apx * apx + apy * apy;
    }
    const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / abLenSq));
    const cx = a.x + abx * t;
    const cy = a.y + aby * t;
    const dx = p.x - cx;
    const dy = p.y - cy;
    return dx * dx + dy * dy;
  }
  function sampleStrokes(strokes, spacing = 0.022) {
    const out = [];
    for (const stroke of strokes) {
      if (stroke.points.length === 0) continue;
      out.push(stroke.points[0]);
      for (let i = 1; i < stroke.points.length; i++) {
        const prev = stroke.points[i - 1];
        const curr = stroke.points[i];
        const segLen = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        const steps = Math.max(1, Math.ceil(segLen / spacing));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          out.push({
            x: prev.x + (curr.x - prev.x) * t,
            y: prev.y + (curr.y - prev.y) * t
          });
        }
      }
    }
    return out;
  }
  function evaluateBoundary(field, strokes, hubbleSubtracted) {
    const divide = field.dividePoints;
    const target = field.level.targetAccuracy;
    if (strokes.length === 0 || divide.length === 0) {
      return {
        accuracy: 0,
        coverage: 0,
        precision: 0,
        passed: false,
        strokeLength: 0,
        missedPoints: divide.filter((_, idx) => idx % 3 === 0),
        matchedStrokeMask: [],
        hintMessage: !hubbleSubtracted && field.level.hubbleUnlocked ? 'Toggle "Subtract Hubble Flow" first to reveal the hidden watershed divide, then sketch the boundary!' : "Draw a dividing line between the golden Laniakea streams and cyan Perseus-Pisces streams."
      };
    }
    let totalLength = 0;
    for (const s of strokes) {
      for (let i = 1; i < s.points.length; i++) {
        totalLength += Math.hypot(
          s.points[i].x - s.points[i - 1].x,
          s.points[i].y - s.points[i - 1].y
        );
      }
    }
    const coverTol = 0.095;
    const coverTolSq = coverTol * coverTol;
    const precisionTol = 0.115;
    const precisionTolSq = precisionTol * precisionTol;
    let coveredWeight = 0;
    const missedPoints = [];
    for (let i = 0; i < divide.length; i++) {
      const dp = divide[i];
      let minDistSq = Infinity;
      for (let s = 0; s < strokes.length; s++) {
        const pts = strokes[s].points;
        if (pts.length === 1) {
          const dx = dp.x - pts[0].x;
          const dy = dp.y - pts[0].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < minDistSq) minDistSq = d2;
        } else {
          for (let k = 1; k < pts.length; k++) {
            const d2 = pointToSegmentDistSq(dp, pts[k - 1], pts[k]);
            if (d2 < minDistSq) minDistSq = d2;
          }
        }
      }
      if (minDistSq <= coverTolSq) {
        const dist = Math.sqrt(minDistSq);
        const w = dist < coverTol * 0.55 ? 1 : 1 - (dist - coverTol * 0.55) / (coverTol * 0.45) * 0.35;
        coveredWeight += w;
      } else if (i % 2 === 0) {
        missedPoints.push(dp);
      }
    }
    const coverage = Math.min(1, coveredWeight / divide.length);
    const sampled = sampleStrokes(strokes, 0.024);
    let preciseCount = 0;
    for (let i = 0; i < sampled.length; i++) {
      const sp = sampled[i];
      let minDistSq = Infinity;
      for (let j = 0; j < divide.length; j++) {
        const dx = sp.x - divide[j].x;
        const dy = sp.y - divide[j].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < minDistSq) minDistSq = d2;
      }
      if (minDistSq <= precisionTolSq) {
        preciseCount++;
      }
    }
    const precision = sampled.length > 0 ? preciseCount / sampled.length : 0;
    const matchedStrokeMask = strokes.map(
      (stroke) => stroke.points.map((pt) => {
        for (let j = 0; j < divide.length; j++) {
          const dx = pt.x - divide[j].x;
          const dy = pt.y - divide[j].y;
          if (dx * dx + dy * dy <= precisionTolSq) return true;
        }
        return false;
      })
    );
    const rawScore = 0.64 * coverage + 0.36 * precision;
    const accuracy = Math.min(100, Math.round(rawScore * 100));
    const passed = accuracy >= target;
    let hintMessage = "";
    if (passed) {
      hintMessage = `Watershed verified at ${accuracy}% accuracy! Laniakea basin isolated.`;
    } else if (!hubbleSubtracted && field.level.hubbleUnlocked) {
      hintMessage = 'Hubble expansion is still active! Toggle "Subtract Hubble Flow" to reveal the true peculiar velocity divide.';
    } else if (coverage < 0.62) {
      hintMessage = "Good start! Extend your boundary along the glowing dotted guide segments where gold and cyan streams split.";
    } else if (precision < 0.65) {
      hintMessage = "Some segments drift into a basin. Use Erase to trim off-ridge lines and trace right down the divide!";
    } else {
      hintMessage = `Close! You reached ${accuracy}% \u2014 aim for ${target}% by refining the highlighted ridge segments.`;
    }
    return {
      accuracy,
      coverage,
      precision,
      passed,
      strokeLength: totalLength,
      missedPoints,
      matchedStrokeMask,
      hintMessage
    };
  }

  // src/main.ts
  var GalacticWatershedGame = class {
    canvas;
    renderer;
    audio;
    ui;
    screen = "title";
    levelIndex = 0;
    field;
    particles = [];
    strokes = [];
    activeStroke = null;
    nextStrokeId = 1;
    tool = "draw";
    hubbleSubtracted = true;
    hubbleFactor = 0;
    // animated 0..1 (1 = Hubble expansion visible)
    pointerDown = false;
    pointerWorld = null;
    probeReading = null;
    validation = null;
    validationFlash = 0;
    showMissedHints = false;
    liveAccuracy = 0;
    tutorialActive = false;
    tutorialStep = 0;
    tutorialCompleted = false;
    completedLevels = /* @__PURE__ */ new Set();
    unlockedConcepts = /* @__PURE__ */ new Set(["watershed", "great-attractor"]);
    shownPopups = /* @__PURE__ */ new Set();
    time = 0;
    paused = false;
    lastFrameMs = 0;
    rafId = null;
    constructor() {
      const canvas = document.getElementById("game-canvas");
      if (!canvas) throw new Error("Missing #game-canvas");
      this.canvas = canvas;
      this.renderer = new CosmographyRenderer(this.canvas);
      this.audio = new CosmographyAudio();
      this.field = buildSectorField(LEVELS[0]);
      this.particles = createGalaxyParticles(this.field, 300);
      this.ui = new CosmographyUI({
        onStart: () => this.startGame(),
        onSelectTool: (t) => this.setTool(t),
        onToggleHubble: () => this.toggleHubble(),
        onClear: () => this.clearStrokes(),
        onValidate: () => this.validateMap(),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.updateMuteButton(muted);
        },
        onNextTutorial: () => this.advanceTutorial(),
        onSkipTutorial: () => this.skipTutorial(),
        onNextSector: () => this.goToNextSector(),
        onStayInSector: () => {
          this.screen = "playing";
        },
        onPopupOpened: () => this.audio.playPopup()
      });
      this.ui.bindGlossaryButton(() => {
        this.audio.playClick();
        this.ui.showGlossary(this.unlockedConcepts);
      });
      this.bindInput();
      this.registerWindowHandle();
      this.bootstrap();
    }
    async bootstrap() {
      await this.audio.init();
      this.ui.updateMuteButton(this.audio.isMuted());
      const saved = await loadState("galactic_watershed_v1", {
        completedLevels: [],
        unlockedConcepts: ["watershed", "great-attractor"],
        tutorialCompleted: false
      });
      if (saved) {
        saved.completedLevels?.forEach((id) => this.completedLevels.add(id));
        saved.unlockedConcepts?.forEach((c) => this.unlockedConcepts.add(c));
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.catch(() => {
        });
      }
      this.lastFrameMs = performance.now();
      this.loop(this.lastFrameMs);
    }
    persistProgress() {
      const payload = {
        completedLevels: Array.from(this.completedLevels),
        unlockedConcepts: Array.from(this.unlockedConcepts),
        tutorialCompleted: this.tutorialCompleted
      };
      saveState("galactic_watershed_v1", payload).catch(() => {
      });
    }
    bindInput() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.ui.isAnyModalOpen()) return;
        this.audio.unlockAndStartBgm();
        this.canvas.setPointerCapture(e.pointerId);
        this.pointerDown = true;
        const world = this.renderer.screenToWorld(e.clientX, e.clientY);
        this.pointerWorld = world;
        if (this.tool === "draw") {
          this.activeStroke = { id: this.nextStrokeId++, points: [world] };
          this.validation = null;
          this.showMissedHints = false;
          this.audio.playDrawTick(world.y);
        } else if (this.tool === "erase") {
          this.eraseAt(world);
        } else if (this.tool === "probe") {
          this.probeReading = sampleProbe(this.field, world, this.hubbleFactor);
          this.audio.playProbe(this.probeReading.speedKmS);
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.screen !== "playing") return;
        const world = this.renderer.screenToWorld(e.clientX, e.clientY);
        this.pointerWorld = world;
        if (this.tool === "probe") {
          this.probeReading = sampleProbe(this.field, world, this.hubbleFactor);
          if (this.pointerDown) {
            this.audio.playProbe(this.probeReading.speedKmS);
          }
          return;
        }
        if (!this.pointerDown) return;
        if (this.tool === "draw" && this.activeStroke) {
          const pts = this.activeStroke.points;
          const last = pts[pts.length - 1];
          if (Math.hypot(world.x - last.x, world.y - last.y) >= 0.015) {
            pts.push(world);
            this.audio.playDrawTick(world.y);
            this.updateLiveAccuracy();
          }
        } else if (this.tool === "erase") {
          this.eraseAt(world);
        }
      });
      const finishPointer = () => {
        if (!this.pointerDown) return;
        this.pointerDown = false;
        if (this.activeStroke) {
          if (this.activeStroke.points.length >= 2) {
            this.strokes.push(this.activeStroke);
            this.updateLiveAccuracy();
            if (this.tutorialActive && this.tutorialStep === 1) {
              this.tutorialStep = 2;
              this.ui.updateTutorial(true, this.tutorialStep);
            }
          }
          this.activeStroke = null;
        }
      };
      this.canvas.addEventListener("pointerup", finishPointer);
      this.canvas.addEventListener("pointercancel", finishPointer);
      this.canvas.addEventListener("pointerleave", () => {
        if (!this.pointerDown) {
          this.pointerWorld = null;
          if (this.tool === "probe") this.probeReading = null;
        }
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "1" || e.key === "d" || e.key === "D") this.setTool("draw");
        else if (e.key === "2" || e.key === "e" || e.key === "E") this.setTool("erase");
        else if (e.key === "3" || e.key === "p" || e.key === "P") {
          if (this.field.level.probeUnlocked) this.setTool("probe");
        } else if (e.key === "h" || e.key === "H") {
          if (this.field.level.hubbleUnlocked) this.toggleHubble();
        } else if (e.key === "Enter") {
          if (!this.ui.isAnyModalOpen()) this.validateMap();
        } else if (e.key === "Escape") {
          this.ui.hideConceptPopup();
          this.ui.hideGlossary();
        }
      });
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.ui.showTitleScreen(false);
      this.screen = "playing";
      this.loadLevel(0, !this.tutorialCompleted);
    }
    loadLevel(index, runTutorial = false) {
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.levelIndex = safeIdx;
      const level = LEVELS[safeIdx];
      this.field = buildSectorField(level);
      this.particles = createGalaxyParticles(this.field, 310);
      this.strokes = [];
      this.activeStroke = null;
      this.validation = null;
      this.validationFlash = 0;
      this.showMissedHints = false;
      this.liveAccuracy = 0;
      this.probeReading = null;
      this.hubbleSubtracted = level.initialHubbleSubtracted;
      this.hubbleFactor = this.hubbleSubtracted ? 0 : 1;
      this.tool = "draw";
      this.screen = "playing";
      level.unlocksConcepts.forEach((c) => this.unlockedConcepts.add(c));
      this.ui.hideToast();
      this.ui.hideCompleteModal();
      this.ui.updateLevelHeader(level);
      this.ui.updateToolSelection(this.tool);
      this.ui.updateHubbleButton(this.hubbleSubtracted, level.hubbleUnlocked);
      this.ui.updateAccuracy(0, level.targetAccuracy);
      if (runTutorial && safeIdx === 0) {
        this.tutorialActive = true;
        this.tutorialStep = 0;
        this.ui.updateTutorial(true, 0);
      } else {
        this.tutorialActive = false;
        this.ui.updateTutorial(false, -1);
        if (level.introConceptId && !this.shownPopups.has(level.introConceptId)) {
          const entry = getGlossaryById(level.introConceptId);
          if (entry) {
            this.shownPopups.add(level.introConceptId);
            this.ui.showConceptPopup(entry);
          }
        }
      }
      this.persistProgress();
    }
    setTool(tool) {
      if (tool === "probe" && !this.field.level.probeUnlocked) return;
      this.audio.playClick();
      this.tool = tool;
      this.ui.updateToolSelection(tool);
      this.canvas.style.cursor = tool === "draw" ? "crosshair" : tool === "erase" ? "cell" : "help";
      if (tool !== "probe") {
        this.probeReading = null;
      }
    }
    toggleHubble() {
      if (!this.field.level.hubbleUnlocked) return;
      this.hubbleSubtracted = !this.hubbleSubtracted;
      this.audio.playHubbleToggle(this.hubbleSubtracted);
      this.ui.updateHubbleButton(this.hubbleSubtracted, true);
      if (this.hubbleSubtracted) {
        this.ui.showToast(
          "Hubble expansion subtracted! Peculiar velocity streamlines revealed \u2014 trace the watershed divide."
        );
        if (!this.shownPopups.has("peculiar-velocity")) {
          const entry = getGlossaryById("peculiar-velocity");
          if (entry) {
            this.shownPopups.add("peculiar-velocity");
            this.ui.showConceptPopup(entry);
          }
        }
      } else {
        this.ui.showToast(
          "Hubble expansion active: smooth outward stretching hides the gravitational divide."
        );
      }
    }
    clearStrokes() {
      this.audio.playErase();
      this.strokes = [];
      this.activeStroke = null;
      this.validation = null;
      this.showMissedHints = false;
      this.liveAccuracy = 0;
      this.ui.updateAccuracy(0, this.field.level.targetAccuracy);
      this.ui.hideToast();
    }
    eraseAt(worldPos) {
      const eraseRadiusSq = 0.068 * 0.068;
      const beforeCount = this.strokes.length;
      const kept = [];
      for (const stroke of this.strokes) {
        let hit = false;
        for (const pt of stroke.points) {
          const dx = pt.x - worldPos.x;
          const dy = pt.y - worldPos.y;
          if (dx * dx + dy * dy <= eraseRadiusSq) {
            hit = true;
            break;
          }
        }
        if (!hit) kept.push(stroke);
      }
      if (kept.length !== beforeCount) {
        this.strokes = kept;
        this.validation = null;
        this.audio.playErase();
        this.updateLiveAccuracy();
      }
    }
    updateLiveAccuracy() {
      const combined = this.activeStroke ? [...this.strokes, this.activeStroke] : this.strokes;
      const res = evaluateBoundary(this.field, combined, this.hubbleSubtracted);
      this.liveAccuracy = res.accuracy;
      this.ui.updateAccuracy(res.accuracy, this.field.level.targetAccuracy);
    }
    validateMap() {
      const res = evaluateBoundary(this.field, this.strokes, this.hubbleSubtracted);
      this.validation = res;
      this.liveAccuracy = res.accuracy;
      this.validationFlash = 1;
      this.ui.updateAccuracy(res.accuracy, this.field.level.targetAccuracy);
      if (this.tutorialActive) {
        this.tutorialActive = false;
        this.tutorialCompleted = true;
        this.ui.updateTutorial(false, -1);
      }
      if (res.passed) {
        this.showMissedHints = false;
        this.completedLevels.add(this.field.level.id);
        this.screen = "sector_complete";
        this.audio.playValidateSuccess();
        this.ui.hideToast();
        this.persistProgress();
        this.ui.showCompleteModal(
          this.field.level,
          res.accuracy,
          this.levelIndex >= LEVELS.length - 1
        );
      } else {
        this.showMissedHints = this.hubbleSubtracted;
        this.audio.playValidateRetry();
        this.ui.showToast(res.hintMessage, 5200);
      }
      return res;
    }
    advanceTutorial() {
      this.audio.playClick();
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep++;
        this.ui.updateTutorial(true, this.tutorialStep);
      } else {
        this.tutorialActive = false;
        this.tutorialCompleted = true;
        this.ui.updateTutorial(false, -1);
        this.persistProgress();
      }
    }
    skipTutorial() {
      this.audio.playClick();
      this.tutorialActive = false;
      this.tutorialCompleted = true;
      this.ui.updateTutorial(false, -1);
      this.persistProgress();
    }
    goToNextSector() {
      this.audio.playClick();
      const nextIdx = (this.levelIndex + 1) % LEVELS.length;
      this.loadLevel(nextIdx, false);
    }
    stepSimulation(dt) {
      this.time += dt;
      const targetHubble = this.hubbleSubtracted ? 0 : 1;
      const lerpRate = Math.min(1, dt * 4.5);
      this.hubbleFactor += (targetHubble - this.hubbleFactor) * lerpRate;
      if (Math.abs(this.hubbleFactor - targetHubble) < 5e-3) {
        this.hubbleFactor = targetHubble;
      }
      if (this.validationFlash > 0) {
        this.validationFlash = Math.max(0, this.validationFlash - dt * 1.45);
      }
      stepGalaxyParticles(this.field, this.particles, dt, this.hubbleFactor);
    }
    renderFrame() {
      this.renderer.render({
        field: this.field,
        particles: this.particles,
        strokes: this.strokes,
        activeStroke: this.activeStroke,
        hubbleFactor: this.hubbleFactor,
        time: this.time,
        tool: this.tool,
        pointerWorld: this.pointerWorld,
        probeReading: this.probeReading,
        validation: this.validation,
        validationFlash: this.validationFlash,
        showMissedHints: this.showMissedHints,
        isTitleScreen: this.screen === "title"
      });
    }
    loop = (nowMs) => {
      const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
      this.rafId = window.requestAnimationFrame(this.loop);
    };
    getStateSnapshot() {
      return {
        screen: this.screen === "sector_complete" ? "playing" : this.screen,
        score: this.liveAccuracy,
        lives: LEVELS.length - this.completedLevels.size,
        levelIndex: this.levelIndex,
        levelName: this.field.level.name,
        accuracy: this.liveAccuracy,
        targetAccuracy: this.field.level.targetAccuracy,
        tool: this.tool,
        hubbleSubtracted: this.hubbleSubtracted,
        hubbleUnlocked: this.field.level.hubbleUnlocked,
        probeUnlocked: this.field.level.probeUnlocked,
        strokeCount: this.strokes.length,
        tutorialStep: this.tutorialStep,
        tutorialActive: this.tutorialActive,
        completedLevels: Array.from(this.completedLevels),
        muted: this.audio.isMuted(),
        player: {
          x: this.pointerWorld?.x ?? this.field.level.milkyWay.x,
          y: this.pointerWorld?.y ?? this.field.level.milkyWay.y,
          tool: this.tool
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
          self.lastFrameMs = performance.now();
        },
        startGame() {
          self.startGame();
        },
        loadLevel(index) {
          self.loadLevel(index, false);
        },
        setTool(tool) {
          self.setTool(tool);
        },
        toggleHubble() {
          self.toggleHubble();
        },
        validateMap() {
          return self.validateMap();
        },
        clearStrokes() {
          self.clearStrokes();
        },
        skipTutorial() {
          self.skipTutorial();
        },
        getDividePoints() {
          return self.field.dividePoints.map((p) => ({ x: p.x, y: p.y }));
        },
        addStroke(points) {
          if (points.length >= 2) {
            self.strokes.push({ id: self.nextStrokeId++, points });
            self.updateLiveAccuracy();
            if (self.tutorialActive && self.tutorialStep === 1) {
              self.tutorialStep = 2;
              self.ui.updateTutorial(true, 2);
            }
          }
        }
      };
      window.game = handle;
    }
  };
  new GalacticWatershedGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZ2xvc3NhcnkudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy92YWxpZGF0aW9uLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBDb3Ntb2dyYXBoeUF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3REcmF3VGljayA9IDA7XG4gIHByaXZhdGUgbGFzdFByb2JlVGljayA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2dhbGFjdGljX3dhdGVyc2hlZF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBjb3NtaWNfYW1iaWVudDogJ2Fzc2V0cy9hdWRpby9jb3NtaWNfYW1iaWVudC5tcDMnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2Nvc21pY19hbWJpZW50Jyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAodGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdjb3NtaWNfYW1iaWVudCcsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDEyMDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdjb3NtaWNfYW1iaWVudCcsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3ludGhUb25lKFxuICAgIGZyZXFTdGFydDogbnVtYmVyLFxuICAgIGZyZXFFbmQ6IG51bWJlcixcbiAgICBkdXJhdGlvbjogbnVtYmVyLFxuICAgIHR5cGU6IE9zY2lsbGF0b3JUeXBlLFxuICAgIGdhaW5QZWFrOiBudW1iZXIsXG4gICAgZGVsYXkgPSAwXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxU3RhcnQsIG5vdyk7XG4gICAgaWYgKGZyZXFFbmQgIT09IGZyZXFTdGFydCkge1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKE1hdGgubWF4KDIwLCBmcmVxRW5kKSwgbm93ICsgZHVyYXRpb24pO1xuICAgIH1cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShnYWluUGVhaywgbm93ICsgMC4wMTIpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgZHVyYXRpb24gKyAwLjAyKTtcbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zeW50aFRvbmUoNTIwLCA2ODAsIDAuMDY1LCAnc2luZScsIDAuMTQpO1xuICB9XG5cbiAgcGxheURyYXdUaWNrKHlOb3JtOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBub3cgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93IC0gdGhpcy5sYXN0RHJhd1RpY2sgPCA3NSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdERyYXdUaWNrID0gbm93O1xuICAgIGNvbnN0IHBpdGNoID0gMzgwICsgKDEgLSBNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgeU5vcm0pKSkgKiAxNDA7XG4gICAgdGhpcy5zeW50aFRvbmUocGl0Y2gsIHBpdGNoICogMS4wNiwgMC4wNywgJ3NpbmUnLCAwLjA3NSk7XG4gIH1cblxuICBwbGF5RXJhc2UoKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc3ludGhUb25lKDM0MCwgMTcwLCAwLjA5LCAndHJpYW5nbGUnLCAwLjEzKTtcbiAgfVxuXG4gIHBsYXlIdWJibGVUb2dnbGUoc3VidHJhY3RlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAoc3VidHJhY3RlZCkge1xuICAgICAgLy8gQ3Jpc3AgY3J5c3RhbGxpbmUgc3dlZXAgcmV2ZWFsaW5nIHBlY3VsaWFyIHZlbG9jaXRpZXNcbiAgICAgIHRoaXMuc3ludGhUb25lKDI2MCwgNTIwLCAwLjI0LCAnc2luZScsIDAuMTgsIDApO1xuICAgICAgdGhpcy5zeW50aFRvbmUoMzkwLCA3ODAsIDAuMjgsICd0cmlhbmdsZScsIDAuMTIsIDAuMDUpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBPdXR3YXJkIHJhZGlhbCBleHBhbnNpb24gaHVtXG4gICAgICB0aGlzLnN5bnRoVG9uZSg1MjAsIDI0MCwgMC4yNCwgJ3NpbmUnLCAwLjE2LCAwKTtcbiAgICB9XG4gIH1cblxuICBwbGF5UHJvYmUoc3BlZWRLbVM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGlmIChub3cgLSB0aGlzLmxhc3RQcm9iZVRpY2sgPCAxNDApIHJldHVybjtcbiAgICB0aGlzLmxhc3RQcm9iZVRpY2sgPSBub3c7XG4gICAgY29uc3QgZnJlcSA9IDMyMCArIE1hdGgubWluKDgwMCwgc3BlZWRLbVMgKiAwLjU1KTtcbiAgICB0aGlzLnN5bnRoVG9uZShmcmVxLCBmcmVxICogMS4wMiwgMC4wOCwgJ3NpbmUnLCAwLjA4KTtcbiAgfVxuXG4gIHBsYXlQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zeW50aFRvbmUoNDQwLCA1NTQuMzcsIDAuMTIsICdzaW5lJywgMC4xMiwgMCk7XG4gICAgdGhpcy5zeW50aFRvbmUoNjU5LjI1LCA2NTkuMjUsIDAuMTgsICdzaW5lJywgMC4xLCAwLjA3KTtcbiAgfVxuXG4gIHBsYXlWYWxpZGF0ZVN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNTU0LjM3LCA2NTkuMjUsIDg4MF07XG4gICAgbm90ZXMuZm9yRWFjaCgobiwgaWR4KSA9PiB7XG4gICAgICB0aGlzLnN5bnRoVG9uZShuLCBuICogMS4wMDUsIDAuMzQsICdzaW5lJywgMC4xNiwgaWR4ICogMC4wOCk7XG4gICAgICB0aGlzLnN5bnRoVG9uZShuICogMC41LCBuICogMC41LCAwLjM4LCAndHJpYW5nbGUnLCAwLjA3LCBpZHggKiAwLjA4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlWYWxpZGF0ZVJldHJ5KCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnN5bnRoVG9uZSgzMzAsIDI5My42NiwgMC4xNiwgJ3RyaWFuZ2xlJywgMC4xNCwgMCk7XG4gICAgdGhpcy5zeW50aFRvbmUoMjkzLjY2LCAyNDYuOTQsIDAuMjIsICdzaW5lJywgMC4xMiwgMC4xMSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHbG9zc2FyeUVudHJ5LCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEdsb3NzYXJ5RW50cnlbXSA9IFtcbiAge1xuICAgIGlkOiAnd2F0ZXJzaGVkJyxcbiAgICB0ZXJtOiAnR3Jhdml0YXRpb25hbCBXYXRlcnNoZWQnLFxuICAgIHNob3J0VGFnOiAnQ29zbWljIEJhc2luIERpdmlkZScsXG4gICAgYWNjZW50OiAnZ29sZCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBIHJlZ2lvbiBvZiBzcGFjZSB3aGVyZSBhbGwgZ2FsYXhpZXMgYXJlIHB1bGxlZCBieSBncmF2aXR5IHRvd2FyZCB0aGUgc2FtZSBjZW50cmFsIHN1cGVyY2x1c3RlciBiYXNpbiwgc2VwYXJhdGVkIGZyb20gbmVpZ2hib3JpbmcgYmFzaW5zIGJ5IGFuIGludmlzaWJsZSByaWRnZS4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnVGhpbmsgb2YgYSBtb3VudGFpbiByaWRnZSBvbiBFYXJ0aDogcmFpbmRyb3BzIGZhbGxpbmcgb24gb25lIHNpZGUgZmxvdyBpbnRvIHRoZSBQYWNpZmljIE9jZWFuLCB3aGlsZSBkcm9wcyBvbiB0aGUgb3RoZXIgc2lkZSBmbG93IGludG8gdGhlIEF0bGFudGljLiBHYWxheGllcyBmb2xsb3cgZ3Jhdml0eSBkaXZpZGVzIHRoZSBleGFjdCBzYW1lIHdheSEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdBc3Ryb25vbWVycyBtYXBwZWQgb3VyIGhvbWUgd2F0ZXJzaGVkXHUyMDE0TGFuaWFrZWFcdTIwMTRpbiAyMDE0IGJ5IG1lYXN1cmluZyB0aGUgbW90aW9ucyBvZiBvdmVyIDgsMDAwIGdhbGF4aWVzIGFjcm9zcyA1MjAgbWlsbGlvbiBsaWdodC15ZWFycy4nLFxuICAgIHVubG9ja1NlY3RvcjogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ3JlYXQtYXR0cmFjdG9yJyxcbiAgICB0ZXJtOiAnVGhlIEdyZWF0IEF0dHJhY3RvcicsXG4gICAgc2hvcnRUYWc6ICdMYW5pYWtlYSBHcmF2aXR5IFZhbGxleScsXG4gICAgYWNjZW50OiAnZ29sZCcsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBIG1hc3NpdmUgZ3Jhdml0YXRpb25hbCB2YWxsZXkgZGVlcCBpbnNpZGUgdGhlIExhbmlha2VhIFN1cGVyY2x1c3RlciB0aGF0IGRyYXdzIG91ciBNaWxreSBXYXkgYW5kIDEwMCwwMDAgbmVpZ2hib3JpbmcgZ2FsYXhpZXMgdG93YXJkIGl0IGF0IHJvdWdobHkgNjAwIGttL3MuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgdGhlIGxvd2VzdCBsYWtlIGF0IHRoZSBib3R0b20gb2YgYSBnaWFudCByaXZlciB2YWxsZXksIGV2ZXJ5IGdvbGRlbiBnYWxheHkgc3RyZWFtIGluIExhbmlha2VhIGJlbmRzIGlud2FyZCB0b3dhcmQgdGhpcyBkZW5zZSByZWdpb24uJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQmVjYXVzZSB0aGUgR3JlYXQgQXR0cmFjdG9yIHNpdHMgYmVoaW5kIHRoZSBkdXN0eSBwbGFuZSBvZiBvdXIgb3duIE1pbGt5IFdheSAodGhlIFwiWm9uZSBvZiBBdm9pZGFuY2VcIiksIGFzdHJvbm9tZXJzIHVzZSByYWRpbyBhbmQgaW5mcmFyZWQgdGVsZXNjb3BlcyB0byBzZWUgdGhyb3VnaCB0aGUgZHVzdC4nLFxuICAgIHVubG9ja1NlY3RvcjogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaHViYmxlLWV4cGFuc2lvbicsXG4gICAgdGVybTogJ0h1YmJsZSBFeHBhbnNpb24nLFxuICAgIHNob3J0VGFnOiAnVW5pZm9ybSBDb3NtaWMgU3RyZXRjaGluZycsXG4gICAgYWNjZW50OiAnY3lhbicsXG4gICAgc3VtbWFyeTpcbiAgICAgICdUaGUgc3RlYWR5IHN0cmV0Y2hpbmcgb2Ygc3BhY2UgaXRzZWxmLCB3aGljaCBtYWtlcyBkaXN0YW50IGdhbGF4aWVzIGFwcGVhciB0byBtb3ZlIGF3YXkgZnJvbSB1cyBpbiBldmVyeSBkaXJlY3Rpb25cdTIwMTR0aGUgZmFydGhlciBhd2F5IHRoZXkgYXJlLCB0aGUgZmFzdGVyIHRoZXkgcmVjZWRlLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdJbWFnaW5lIHJhaXNpbnMgYmFrZWQgaW5zaWRlIHJpc2luZyBicmVhZCBkb3VnaDogYXMgdGhlIGRvdWdoIGV4cGFuZHMsIGV2ZXJ5IHJhaXNpbiBtb3ZlcyBmYXJ0aGVyIGZyb20gZXZlcnkgb3RoZXIgcmFpc2luLCBldmVuIGlmIHRoZSByYWlzaW5zIGFyZSBub3QgbW92aW5nIHRocm91Z2ggdGhlIGRvdWdoLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0Nvc21vZ3JhcGhlcnMgdXNlIEh1YmJsZVxcJ3MgTGF3ICh2ID0gSFx1MjA4MCBcdTAwRDcgZGlzdGFuY2UpIHRvIHByZWRpY3Qgc21vb3RoIGV4cGFuc2lvbiBhbmQgc3VidHJhY3QgaXQgZnJvbSB0ZWxlc2NvcGUgZGF0YSBzbyBncmF2aXR5XFwncyBoaWRkZW4gcHVsbCBiZWNvbWVzIHZpc2libGUuJyxcbiAgICB1bmxvY2tTZWN0b3I6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BlY3VsaWFyLXZlbG9jaXR5JyxcbiAgICB0ZXJtOiAnUGVjdWxpYXIgVmVsb2NpdHknLFxuICAgIHNob3J0VGFnOiAnVHJ1ZSBHcmF2aXR5LURyaXZlbiBNb3Rpb24nLFxuICAgIGFjY2VudDogJ2dvbGQnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQSBnYWxheHlcXCdzIHJlYWwgbW90aW9uIHRocm91Z2ggc3BhY2UgY2F1c2VkIGJ5IG5lYXJieSBncmF2aXR5XHUyMDE0d2hhdCByZW1haW5zIGFmdGVyIHlvdSBzdWJ0cmFjdCBzbW9vdGggSHViYmxlIGV4cGFuc2lvbiBmcm9tIGl0cyB0b3RhbCBvYnNlcnZlZCBzcGVlZC4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSWYgeW91IHdhbGsgZm9yd2FyZCBvbiBhIG1vdmluZyBhaXJwb3J0IHdhbGt3YXksIHlvdXIgXCJwZWN1bGlhclwiIHNwZWVkIGlzIGp1c3QgeW91ciB3YWxraW5nIHBhY2UgYWZ0ZXIgc3VidHJhY3RpbmcgdGhlIHNwZWVkIG9mIHRoZSBtb3ZpbmcgZmxvb3IuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnT3VyIE1pbGt5IFdheVxcJ3MgcGVjdWxpYXIgdmVsb2NpdHkgaXMgYWJvdXQgNjAwIGttL3MgKG92ZXIgMS4zIG1pbGxpb24gbWlsZXMgcGVyIGhvdXIhKSBhcyB3ZSBzdXJmIHRoZSBMYW5pYWtlYSBnYWxheHkgcml2ZXIuJyxcbiAgICB1bmxvY2tTZWN0b3I6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RpcG9sZS1yZXBlbGxlcicsXG4gICAgdGVybTogJ1RoZSBEaXBvbGUgUmVwZWxsZXInLFxuICAgIHNob3J0VGFnOiAnQ29zbWljIFVuZGVyZGVuc2UgVm9pZCcsXG4gICAgYWNjZW50OiAndmlvbGV0JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0EgdmFzdCwgbmVhcmx5IGVtcHR5IGNvc21pYyB2b2lkIHdpdGggZmFyIGZld2VyIGdhbGF4aWVzIHRoYW4gYXZlcmFnZS4gQmVjYXVzZSBzdXJyb3VuZGluZyByZWdpb25zIGhhdmUgc3Ryb25nZXIgZ3Jhdml0eSwgZ2FsYXhpZXMgc3RyZWFtIGF3YXkgZnJvbSB0aGlzIHZvaWQgYXMgaWYgYmVpbmcgcHVzaGVkLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdJbiBhIHR1Zy1vZi13YXIgd2hlcmUgb25lIHRlYW0gc3VkZGVubHkgbGV0cyBnbywgdGhlIHJvcGUgc2hvb3RzIGF3YXkgZnJvbSB0aGUgZW1wdHkgc2lkZS4gQSBjb3NtaWMgdm9pZCBhY3RzIGxpa2UgYW4gZW1wdHkgc2lkZSBpbiBncmF2aXR5XFwncyB0dWctb2Ytd2FyIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0Rpc2NvdmVyZWQgaW4gMjAxNywgdGhlIERpcG9sZSBSZXBlbGxlciB3b3JrcyBvcHBvc2l0ZSB0aGUgU2hhcGxleSBTdXBlcmNsdXN0ZXIsIGNvbnRyaWJ1dGluZyBuZWFybHkgaGFsZiBvZiB0aGUgTWlsa3kgV2F5XFwncyA2MDAga20vcyBjb3NtaWMgcHVzaC1wdWxsIHNwZWVkLicsXG4gICAgdW5sb2NrU2VjdG9yOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaGFwbGV5LXN1cGVyY2x1c3RlcicsXG4gICAgdGVybTogJ1NoYXBsZXkgU3VwZXJjbHVzdGVyJyxcbiAgICBzaG9ydFRhZzogJ0RlZXAgR3Jhdml0eSBBbmNob3InLFxuICAgIGFjY2VudDogJ2dvbGQnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnT25lIG9mIHRoZSBsYXJnZXN0IGNvbmNlbnRyYXRpb25zIG9mIG1hc3MgaW4gdGhlIG5lYXJieSB1bml2ZXJzZSwgbHlpbmcgYmV5b25kIHRoZSBHcmVhdCBBdHRyYWN0b3IgYW5kIHB1bGxpbmcgdGhlIGVudGlyZSBMYW5pYWtlYSBiYXNpbiBnZW50bHkgaW4gaXRzIGRpcmVjdGlvbi4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSWYgdGhlIEdyZWF0IEF0dHJhY3RvciBpcyBhIGJpZyB2YWxsZXkgbGFrZSwgdGhlIFNoYXBsZXkgU3VwZXJjbHVzdGVyIGlzIHRoZSBtYXNzaXZlIG9jZWFuIHRyZW5jaCBqdXN0IGJleW9uZCB0aGUgaGlsbHMsIHR1Z2dpbmcgdGhlIHdob2xlIHJpdmVyIHN5c3RlbSBkb3duc3RyZWFtLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1VzaW5nIHZlbG9jaXR5IHByb2JlcyBhbmQgM0QgY29zbWljIGZsb3cgbWFwcyAobGlrZSB0aGUgQ29zbWljZmxvd3MgY2F0YWxvZyksIGFzdHJvcGh5c2ljaXN0cyB0cmFjZSBob3cgTGFuaWFrZWFcXCdzIGZlYXRoZXItbGlrZSBzdHJlYW1zIGNvbnZlcmdlIHRvd2FyZCBib3RoIHRoZSBHcmVhdCBBdHRyYWN0b3IgYW5kIFNoYXBsZXkuJyxcbiAgICB1bmxvY2tTZWN0b3I6IDQsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgYmFkZ2U6ICdTVEVQIDEgT0YgMyBcdTIwMjIgQ09TTUlDIFdBVEVSU0hFRFMnLFxuICAgIHRpdGxlOiAnR2FsYXhpZXMgRmxvdyBMaWtlIFJpdmVycycsXG4gICAgYm9keTogJ0p1c3QgYXMgcmFpbndhdGVyIGZsb3dzIGRvd24gb3Bwb3NpdGUgc2lkZXMgb2YgYSBtb3VudGFpbiByaWRnZSBpbnRvIGRpZmZlcmVudCByaXZlciBiYXNpbnMsIGdhbGF4aWVzIHJpZGUgZ3Jhdml0YXRpb25hbCBzdHJlYW1zLiBHb2xkIHN0cmVhbXMgZmxvdyBpbnRvIG91ciBob21lIGJhc2luLCBMYW5pYWtlYSwgd2hpbGUgY3lhbiBzdHJlYW1zIGZsb3cgaW50byBuZWlnaGJvcmluZyBQZXJzZXVzLVBpc2Nlcy4nLFxuICAgIGFjdGlvbkhpbnQ6ICdPYnNlcnZlIHdoZXJlIHRoZSBnb2xkIGFuZCBjeWFuIHN0cmVhbXMgc3BsaXQgYXBhcnQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAxLFxuICAgIGJhZGdlOiAnU1RFUCAyIE9GIDMgXHUyMDIyIERSQVcgVEhFIERJVklERScsXG4gICAgdGl0bGU6ICdTa2V0Y2ggdGhlIFdhdGVyc2hlZCBCb3VuZGFyeScsXG4gICAgYm9keTogJ0NsaWNrIGFuZCBkcmFnIChvciB0b3VjaCBhbmQgZHJhZykgYWNyb3NzIHRoZSBzdGFyIG1hcCB0byBkcmF3IGEgZ2xvd2luZyBkaXZpZGluZyBsaW5lIHJpZ2h0IGJldHdlZW4gdGhlIGdvbGRlbiBMYW5pYWtlYSBzdHJlYW1zIGFuZCB0aGUgY3lhbiBQZXJzZXVzLVBpc2NlcyBzdHJlYW1zLicsXG4gICAgYWN0aW9uSGludDogJ0RyYXcgYSBib3VuZGFyeSBsaW5lIGJldHdlZW4gdGhlIGdvbGQgYW5kIGN5YW4gZmxvd3Mgbm93IScsXG4gICAgcmVxdWlyZXNTdHJva2U6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBiYWRnZTogJ1NURVAgMyBPRiAzIFx1MjAyMiBWRVJJRlkgWU9VUiBNQVAnLFxuICAgIHRpdGxlOiAnVGVzdCAmIFZhbGlkYXRlIFlvdXIgQm91bmRhcnknLFxuICAgIGJvZHk6ICdSZWFkeSB0byBjaGVjayB5b3VyIGNvc21vZ3JhcGh5PyBQcmVzcyBcIlZhbGlkYXRlIE1hcFwiIGJlbG93IHRvIHJ1biBhIGdyYXZpdHkgc2Nhbi4gUmVhY2ggdGhlIHRhcmdldCBhY2N1cmFjeSB0byBpc29sYXRlIExhbmlha2VhIGFuZCB1bmxvY2sgdGhlIG5leHQgY29zbWljIHNlY3RvciEnLFxuICAgIGFjdGlvbkhpbnQ6ICdDbGljayBcIlZhbGlkYXRlIE1hcFwiIHRvIHNjb3JlIHlvdXIgd2F0ZXJzaGVkIGRpdmlkZS4nLFxuICAgIGhpZ2hsaWdodEVsZW1lbnQ6ICdidG4tdmFsaWRhdGUnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldEdsb3NzYXJ5QnlJZChpZDogc3RyaW5nKTogR2xvc3NhcnlFbnRyeSB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiBHTE9TU0FSWV9FTlRSSUVTLmZpbmQoKGVudHJ5KSA9PiBlbnRyeS5pZCA9PT0gaWQpO1xufVxuIiwgImltcG9ydCB7IExldmVsQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBjb2RlOiAnU0VDVE9SIDAxJyxcbiAgICBuYW1lOiAnTWlsa3kgV2F5ICYgR3JlYXQgQXR0cmFjdG9yJyxcbiAgICBzdWJ0aXRsZTogJ1R3by1CYXNpbiBXYXRlcnNoZWQgRGl2aWRlJyxcbiAgICBvYmplY3RpdmU6XG4gICAgICAnRHJhdyB0aGUgd2F0ZXJzaGVkIGJvdW5kYXJ5IHNlcGFyYXRpbmcgZ29sZGVuIExhbmlha2VhIHN0cmVhbXMgZnJvbSBjb29sIGN5YW4gUGVyc2V1cy1QaXNjZXMgc3RyZWFtcy4nLFxuICAgIHRhcmdldEFjY3VyYWN5OiA3MCxcbiAgICBodWJibGVVbmxvY2tlZDogZmFsc2UsXG4gICAgaW5pdGlhbEh1YmJsZVN1YnRyYWN0ZWQ6IHRydWUsXG4gICAgaHViYmxlU3RyZW5ndGg6IDAsXG4gICAgcHJvYmVVbmxvY2tlZDogZmFsc2UsXG4gICAgbWlsa3lXYXk6IHsgeDogLTAuMTQsIHk6IDAuMTQgfSxcbiAgICBhbWJpZW50RmxvdzogeyB4OiAtMC4wNSwgeTogMC4wIH0sXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdncmVhdC1hdHRyYWN0b3InLFxuICAgICAgICBsYWJlbDogJ0dyZWF0IEF0dHJhY3RvcicsXG4gICAgICAgIHN1YmxhYmVsOiAnTGFuaWFrZWEgQ29yZScsXG4gICAgICAgIHg6IC0wLjUyLFxuICAgICAgICB5OiAtMC4wNCxcbiAgICAgICAgc3RyZW5ndGg6IDEuMTUsXG4gICAgICAgIHNvZnRlbmluZzogMC4xOCxcbiAgICAgICAgZmFsbG9mZjogMS4yMixcbiAgICAgICAgYmFzaW46ICdsYW5pYWtlYScsXG4gICAgICAgIHJhZGl1c1ZpczogMjQsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ZpcmdvLWZpbGFtZW50cycsXG4gICAgICAgIGxhYmVsOiAnVmlyZ28gU3B1cicsXG4gICAgICAgIHN1YmxhYmVsOiAnTGFuaWFrZWEgRmVhdGhlcicsXG4gICAgICAgIHg6IC0wLjM0LFxuICAgICAgICB5OiAwLjI1LFxuICAgICAgICBzdHJlbmd0aDogMC4zNCxcbiAgICAgICAgc29mdGVuaW5nOiAwLjI0LFxuICAgICAgICBmYWxsb2ZmOiAxLjI1LFxuICAgICAgICBiYXNpbjogJ2xhbmlha2VhJyxcbiAgICAgICAgcmFkaXVzVmlzOiAxMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGVyc2V1cy1waXNjZXMnLFxuICAgICAgICBsYWJlbDogJ1BlcnNldXMtUGlzY2VzJyxcbiAgICAgICAgc3VibGFiZWw6ICdOZWlnaGJvcmluZyBCYXNpbicsXG4gICAgICAgIHg6IDAuNTgsXG4gICAgICAgIHk6IDAuMDQsXG4gICAgICAgIHN0cmVuZ3RoOiAxLjA1LFxuICAgICAgICBzb2Z0ZW5pbmc6IDAuMTksXG4gICAgICAgIGZhbGxvZmY6IDEuMjIsXG4gICAgICAgIGJhc2luOiAncGVyc2V1cycsXG4gICAgICAgIHJhZGl1c1ZpczogMjIsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdW5sb2Nrc0NvbmNlcHRzOiBbJ3dhdGVyc2hlZCcsICdncmVhdC1hdHRyYWN0b3InXSxcbiAgICBjb21wbGV0aW9uRmFjdDpcbiAgICAgICdZb3UgaXNvbGF0ZWQgb3VyIGhvbWUgd2F0ZXJzaGVkISBUaGUgTWlsa3kgV2F5IHJpZGVzIGEgZ29sZGVuIExhbmlha2VhIHJpdmVyIG9mIDEwMCwwMDAgZ2FsYXhpZXMgc3RyZWFtaW5nIGF0IH42MDAga20vcyB0b3dhcmQgdGhlIEdyZWF0IEF0dHJhY3Rvci4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgY29kZTogJ1NFQ1RPUiAwMicsXG4gICAgbmFtZTogJ0h1YmJsZSBFeHBhbnNpb24gU3VidHJhY3Rpb24nLFxuICAgIHN1YnRpdGxlOiAnUmV2ZWFsaW5nIFBlY3VsaWFyIFZlbG9jaXRpZXMnLFxuICAgIG9iamVjdGl2ZTpcbiAgICAgICdUb2dnbGUgXCJTdWJ0cmFjdCBIdWJibGUgRmxvd1wiIHRvIHJlbW92ZSB1bmlmb3JtIGNvc21pYyBleHBhbnNpb24sIHRoZW4gdHJhY2UgdGhlIHJldmVhbGVkIExhbmlha2VhIHdhdGVyc2hlZCBkaXZpZGUuJyxcbiAgICB0YXJnZXRBY2N1cmFjeTogNzMsXG4gICAgaHViYmxlVW5sb2NrZWQ6IHRydWUsXG4gICAgaW5pdGlhbEh1YmJsZVN1YnRyYWN0ZWQ6IGZhbHNlLFxuICAgIGh1YmJsZVN0cmVuZ3RoOiAyLjM1LFxuICAgIHByb2JlVW5sb2NrZWQ6IGZhbHNlLFxuICAgIG1pbGt5V2F5OiB7IHg6IC0wLjA4LCB5OiAtMC4wNiB9LFxuICAgIGFtYmllbnRGbG93OiB7IHg6IC0wLjA0LCB5OiAtMC4wMiB9LFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZ3JlYXQtYXR0cmFjdG9yLTInLFxuICAgICAgICBsYWJlbDogJ0dyZWF0IEF0dHJhY3RvcicsXG4gICAgICAgIHN1YmxhYmVsOiAnTGFuaWFrZWEgQ29yZScsXG4gICAgICAgIHg6IC0wLjU0LFxuICAgICAgICB5OiAwLjEsXG4gICAgICAgIHN0cmVuZ3RoOiAxLjE4LFxuICAgICAgICBzb2Z0ZW5pbmc6IDAuMTgsXG4gICAgICAgIGZhbGxvZmY6IDEuMjIsXG4gICAgICAgIGJhc2luOiAnbGFuaWFrZWEnLFxuICAgICAgICByYWRpdXNWaXM6IDI0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjZW50YXVydXMtc3RyZWFtJyxcbiAgICAgICAgbGFiZWw6ICdDZW50YXVydXMgU3RyZWFtJyxcbiAgICAgICAgc3VibGFiZWw6ICdMYW5pYWtlYSBQbHVtZScsXG4gICAgICAgIHg6IC0wLjI4LFxuICAgICAgICB5OiAtMC4yMixcbiAgICAgICAgc3RyZW5ndGg6IDAuNDIsXG4gICAgICAgIHNvZnRlbmluZzogMC4yMixcbiAgICAgICAgZmFsbG9mZjogMS4yNSxcbiAgICAgICAgYmFzaW46ICdsYW5pYWtlYScsXG4gICAgICAgIHJhZGl1c1ZpczogMTMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3BlcnNldXMtcGlzY2VzLTInLFxuICAgICAgICBsYWJlbDogJ1BlcnNldXMtUGlzY2VzJyxcbiAgICAgICAgc3VibGFiZWw6ICdOZWlnaGJvcmluZyBCYXNpbicsXG4gICAgICAgIHg6IDAuNTYsXG4gICAgICAgIHk6IC0wLjEsXG4gICAgICAgIHN0cmVuZ3RoOiAxLjA4LFxuICAgICAgICBzb2Z0ZW5pbmc6IDAuMTgsXG4gICAgICAgIGZhbGxvZmY6IDEuMjIsXG4gICAgICAgIGJhc2luOiAncGVyc2V1cycsXG4gICAgICAgIHJhZGl1c1ZpczogMjIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Bpc2Nlcy1yaWRnZScsXG4gICAgICAgIGxhYmVsOiAnUGlzY2VzIEZpbGFtZW50JyxcbiAgICAgICAgc3VibGFiZWw6ICdPdXRlciBCYXNpbicsXG4gICAgICAgIHg6IDAuNDYsXG4gICAgICAgIHk6IDAuMjQsXG4gICAgICAgIHN0cmVuZ3RoOiAwLjM1LFxuICAgICAgICBzb2Z0ZW5pbmc6IDAuMjMsXG4gICAgICAgIGZhbGxvZmY6IDEuMjQsXG4gICAgICAgIGJhc2luOiAncGVyc2V1cycsXG4gICAgICAgIHJhZGl1c1ZpczogMTIsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdW5sb2Nrc0NvbmNlcHRzOiBbJ2h1YmJsZS1leHBhbnNpb24nLCAncGVjdWxpYXItdmVsb2NpdHknXSxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ2h1YmJsZS1leHBhbnNpb24nLFxuICAgIGNvbXBsZXRpb25GYWN0OlxuICAgICAgJ0JyaWxsaWFudCBjb3Ntb2dyYXBoeSEgU3VidHJhY3Rpbmcgc21vb3RoIEh1YmJsZSBleHBhbnNpb24gc3RyaXBzIGF3YXkgdGhlIGlsbHVzaW9uIHRoYXQgZXZlcnl0aGluZyBmbGllcyBzdHJhaWdodCBhd2F5IGZyb20gdXMsIHVudmVpbGluZyBlYWNoIGdhbGF4eVxcJ3MgdHJ1ZSBwZWN1bGlhciB2ZWxvY2l0eS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgY29kZTogJ1NFQ1RPUiAwMycsXG4gICAgbmFtZTogJ1RoZSBEaXBvbGUgUmVwZWxsZXInLFxuICAgIHN1YnRpdGxlOiAnQ29zbWljIFZvaWQgJiAzLVdheSBGbG93IERpdmlkZScsXG4gICAgb2JqZWN0aXZlOlxuICAgICAgJ01hcCB0aGUgY3VydmVkIHdhdGVyc2hlZCBib3VuZGFyeSBzaGFwZWQgYnkgdGhlIERpcG9sZSBSZXBlbGxlciB2b2lkIHB1c2hpbmcgZ2FsYXhpZXMgaW50byBib3RoIExhbmlha2VhIGFuZCBQZXJzZXVzLVBpc2Nlcy4nLFxuICAgIHRhcmdldEFjY3VyYWN5OiA3NSxcbiAgICBodWJibGVVbmxvY2tlZDogdHJ1ZSxcbiAgICBpbml0aWFsSHViYmxlU3VidHJhY3RlZDogdHJ1ZSxcbiAgICBodWJibGVTdHJlbmd0aDogMi4xLFxuICAgIHByb2JlVW5sb2NrZWQ6IGZhbHNlLFxuICAgIG1pbGt5V2F5OiB7IHg6IC0wLjE4LCB5OiAwLjE2IH0sXG4gICAgYW1iaWVudEZsb3c6IHsgeDogLTAuMDQsIHk6IDAuMDEgfSxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2dyZWF0LWF0dHJhY3Rvci0zJyxcbiAgICAgICAgbGFiZWw6ICdHcmVhdCBBdHRyYWN0b3InLFxuICAgICAgICBzdWJsYWJlbDogJ0xhbmlha2VhIENvcmUnLFxuICAgICAgICB4OiAtMC41OCxcbiAgICAgICAgeTogLTAuMDYsXG4gICAgICAgIHN0cmVuZ3RoOiAxLjIyLFxuICAgICAgICBzb2Z0ZW5pbmc6IDAuMTgsXG4gICAgICAgIGZhbGxvZmY6IDEuMjIsXG4gICAgICAgIGJhc2luOiAnbGFuaWFrZWEnLFxuICAgICAgICByYWRpdXNWaXM6IDI0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwYXZvLWluZHVzJyxcbiAgICAgICAgbGFiZWw6ICdQYXZvLUluZHVzIFN0cmVhbScsXG4gICAgICAgIHN1YmxhYmVsOiAnTGFuaWFrZWEgV2luZycsXG4gICAgICAgIHg6IC0wLjI2LFxuICAgICAgICB5OiAwLjI2LFxuICAgICAgICBzdHJlbmd0aDogMC40NCxcbiAgICAgICAgc29mdGVuaW5nOiAwLjIyLFxuICAgICAgICBmYWxsb2ZmOiAxLjI1LFxuICAgICAgICBiYXNpbjogJ2xhbmlha2VhJyxcbiAgICAgICAgcmFkaXVzVmlzOiAxMyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZGlwb2xlLXJlcGVsbGVyJyxcbiAgICAgICAgbGFiZWw6ICdEaXBvbGUgUmVwZWxsZXInLFxuICAgICAgICBzdWJsYWJlbDogJ0Nvc21pYyBWb2lkIChQdXNoKScsXG4gICAgICAgIHg6IDAuMTIsXG4gICAgICAgIHk6IC0wLjE0LFxuICAgICAgICBzdHJlbmd0aDogLTAuNjIsXG4gICAgICAgIHNvZnRlbmluZzogMC4yLFxuICAgICAgICBmYWxsb2ZmOiAxLjI4LFxuICAgICAgICBiYXNpbjogJ3ZvaWQnLFxuICAgICAgICByYWRpdXNWaXM6IDIyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwZXJzZXVzLXBpc2Nlcy0zJyxcbiAgICAgICAgbGFiZWw6ICdQZXJzZXVzLVBpc2NlcycsXG4gICAgICAgIHN1YmxhYmVsOiAnTmVpZ2hib3JpbmcgQmFzaW4nLFxuICAgICAgICB4OiAwLjY0LFxuICAgICAgICB5OiAwLjA4LFxuICAgICAgICBzdHJlbmd0aDogMS4xNSxcbiAgICAgICAgc29mdGVuaW5nOiAwLjE4LFxuICAgICAgICBmYWxsb2ZmOiAxLjIyLFxuICAgICAgICBiYXNpbjogJ3BlcnNldXMnLFxuICAgICAgICByYWRpdXNWaXM6IDIyLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHVubG9ja3NDb25jZXB0czogWydkaXBvbGUtcmVwZWxsZXInXSxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ2RpcG9sZS1yZXBlbGxlcicsXG4gICAgY29tcGxldGlvbkZhY3Q6XG4gICAgICAnR3Jhdml0eSBkb2VzblxcJ3Qgb25seSBwdWxsXHUyMDE0ZW1wdHkgdm9pZHMgbWF0dGVyIHRvbyEgVGhlIERpcG9sZSBSZXBlbGxlclxcJ3MgbGFjayBvZiBtYXNzIHNlbmRzIGdhbGF4aWVzIHN0cmVhbWluZyBvdXR3YXJkIGluIGJvdGggZGlyZWN0aW9ucywgY2FydmluZyBhIHN3ZWVwaW5nIGN1cnZlIGluIHRoZSB3YXRlcnNoZWQgZGl2aWRlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBjb2RlOiAnU0VDVE9SIDA0JyxcbiAgICBuYW1lOiAnU2hhcGxleSBTdXBlcmNsdXN0ZXIgQ29udmVyZ2VuY2UnLFxuICAgIHN1YnRpdGxlOiAnRnVsbCBMYW5pYWtlYSBGZWF0aGVyICYgVmVsb2NpdHkgUHJvYmUnLFxuICAgIG9iamVjdGl2ZTpcbiAgICAgICdVc2UgdGhlIFZlbG9jaXR5IFByb2JlIHRvIGluc3BlY3Qga20vcyBzcGVlZHMgYWxvbmcgdGhlIHNhZGRsZSByaWRnZSwgdGhlbiBkcmF3IHRoZSBmdWxsIExhbmlha2VhXHUyMDEzU2hhcGxleSB3YXRlcnNoZWQgYm91bmRhcnkuJyxcbiAgICB0YXJnZXRBY2N1cmFjeTogNzgsXG4gICAgaHViYmxlVW5sb2NrZWQ6IHRydWUsXG4gICAgaW5pdGlhbEh1YmJsZVN1YnRyYWN0ZWQ6IHRydWUsXG4gICAgaHViYmxlU3RyZW5ndGg6IDIuMixcbiAgICBwcm9iZVVubG9ja2VkOiB0cnVlLFxuICAgIG1pbGt5V2F5OiB7IHg6IC0wLjA2LCB5OiAwLjEyIH0sXG4gICAgYW1iaWVudEZsb3c6IHsgeDogLTAuMDcsIHk6IC0wLjAxIH0sXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzaGFwbGV5LWNvcmUnLFxuICAgICAgICBsYWJlbDogJ1NoYXBsZXkgU3VwZXJjbHVzdGVyJyxcbiAgICAgICAgc3VibGFiZWw6ICdEZWVwIEdyYXZpdHkgQW5jaG9yJyxcbiAgICAgICAgeDogLTAuNzgsXG4gICAgICAgIHk6IC0wLjE0LFxuICAgICAgICBzdHJlbmd0aDogMS4xNSxcbiAgICAgICAgc29mdGVuaW5nOiAwLjIyLFxuICAgICAgICBmYWxsb2ZmOiAxLjE4LFxuICAgICAgICBiYXNpbjogJ2xhbmlha2VhJyxcbiAgICAgICAgcmFkaXVzVmlzOiAyNixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZ3JlYXQtYXR0cmFjdG9yLTQnLFxuICAgICAgICBsYWJlbDogJ0dyZWF0IEF0dHJhY3RvcicsXG4gICAgICAgIHN1YmxhYmVsOiAnTGFuaWFrZWEgSGVhcnQnLFxuICAgICAgICB4OiAtMC40LFxuICAgICAgICB5OiAtMC4wMixcbiAgICAgICAgc3RyZW5ndGg6IDAuODgsXG4gICAgICAgIHNvZnRlbmluZzogMC4xOSxcbiAgICAgICAgZmFsbG9mZjogMS4yNCxcbiAgICAgICAgYmFzaW46ICdsYW5pYWtlYScsXG4gICAgICAgIHJhZGl1c1ZpczogMjAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2h5ZHJhLWZlYXRoZXInLFxuICAgICAgICBsYWJlbDogJ0h5ZHJhLUNlbnRhdXJ1cycsXG4gICAgICAgIHN1YmxhYmVsOiAnR29sZGVuIFBsdW1lJyxcbiAgICAgICAgeDogLTAuMjIsXG4gICAgICAgIHk6IDAuMjYsXG4gICAgICAgIHN0cmVuZ3RoOiAwLjM0LFxuICAgICAgICBzb2Z0ZW5pbmc6IDAuMjIsXG4gICAgICAgIGZhbGxvZmY6IDEuMjYsXG4gICAgICAgIGJhc2luOiAnbGFuaWFrZWEnLFxuICAgICAgICByYWRpdXNWaXM6IDEyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkaXBvbGUtcmVwZWxsZXItNCcsXG4gICAgICAgIGxhYmVsOiAnRGlwb2xlIFJlcGVsbGVyJyxcbiAgICAgICAgc3VibGFiZWw6ICdDb3NtaWMgVm9pZCcsXG4gICAgICAgIHg6IDAuMjIsXG4gICAgICAgIHk6IDAuMTgsXG4gICAgICAgIHN0cmVuZ3RoOiAtMC41MixcbiAgICAgICAgc29mdGVuaW5nOiAwLjIsXG4gICAgICAgIGZhbGxvZmY6IDEuMjgsXG4gICAgICAgIGJhc2luOiAndm9pZCcsXG4gICAgICAgIHJhZGl1c1ZpczogMjAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3BlcnNldXMtcGlzY2VzLTQnLFxuICAgICAgICBsYWJlbDogJ1BlcnNldXMtUGlzY2VzJyxcbiAgICAgICAgc3VibGFiZWw6ICdOZWlnaGJvcmluZyBCYXNpbicsXG4gICAgICAgIHg6IDAuNjgsXG4gICAgICAgIHk6IC0wLjEyLFxuICAgICAgICBzdHJlbmd0aDogMS4yNCxcbiAgICAgICAgc29mdGVuaW5nOiAwLjE5LFxuICAgICAgICBmYWxsb2ZmOiAxLjIsXG4gICAgICAgIGJhc2luOiAncGVyc2V1cycsXG4gICAgICAgIHJhZGl1c1ZpczogMjMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NldHVzLXNwdXInLFxuICAgICAgICBsYWJlbDogJ0NldHVzIFdhbGwnLFxuICAgICAgICBzdWJsYWJlbDogJ091dGVyIEJhc2luJyxcbiAgICAgICAgeDogMC42MixcbiAgICAgICAgeTogMC4yNixcbiAgICAgICAgc3RyZW5ndGg6IDAuNDIsXG4gICAgICAgIHNvZnRlbmluZzogMC4yMixcbiAgICAgICAgZmFsbG9mZjogMS4yNCxcbiAgICAgICAgYmFzaW46ICdwZXJzZXVzJyxcbiAgICAgICAgcmFkaXVzVmlzOiAxMyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB1bmxvY2tzQ29uY2VwdHM6IFsnc2hhcGxleS1zdXBlcmNsdXN0ZXInXSxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ3NoYXBsZXktc3VwZXJjbHVzdGVyJyxcbiAgICBjb21wbGV0aW9uRmFjdDpcbiAgICAgICdNaXNzaW9uIGNvbXBsZXRlLCBDaGllZiBDb3Ntb2dyYXBoeSBIeWRyb2xvZ2lzdCEgWW91IG1hcHBlZCB0aGUgZnVsbCA1MjAtbWlsbGlvbi1saWdodC15ZWFyIExhbmlha2VhIHdhdGVyc2hlZFx1MjAxNHNob3dpbmcgaG93IG91ciBNaWxreSBXYXkgZmxvd3MgcGFzdCB0aGUgR3JlYXQgQXR0cmFjdG9yIHRvd2FyZCB0aGUgbWlnaHR5IFNoYXBsZXkgU3VwZXJjbHVzdGVyLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7XG4gIEJhc2luSWQsXG4gIEdhbGF4eVBhcnRpY2xlLFxuICBMZXZlbENvbmZpZyxcbiAgUHJvYmVSZWFkaW5nLFxuICBTdHJlYW1saW5lLFxuICBWZWMyLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFdPUkxEX0hBTEZfWCA9IDEuMDtcbmV4cG9ydCBjb25zdCBXT1JMRF9IQUxGX1kgPSAwLjU2O1xuXG5jb25zdCBHUklEX0NPTFMgPSA5NjtcbmNvbnN0IEdSSURfUk9XUyA9IDU2O1xuXG4vKiogQ2FsaWJyYXRpb24gZmFjdG9yIGNvbnZlcnRpbmcgbm9ybWFsaXplZCBmaWVsZCBzcGVlZCB0byByZWFsaXN0aWMgY29zbW9ncmFwaHkga20vcyAofjYwMCBrbS9zIG5lYXIgTWlsa3kgV2F5KS4gKi9cbmNvbnN0IFNQRUVEX1RPX0tNUyA9IDM4NTtcblxuZXhwb3J0IGludGVyZmFjZSBTZWN0b3JGaWVsZERhdGEge1xuICBsZXZlbDogTGV2ZWxDb25maWc7XG4gIGdyaWRDb2xzOiBudW1iZXI7XG4gIGdyaWRSb3dzOiBudW1iZXI7XG4gIGJhc2luR3JpZDogVWludDhBcnJheTsgLy8gMCA9IGxhbmlha2VhLCAxID0gcGVyc2V1c1xuICBkaXZpZGVQb2ludHM6IFZlYzJbXTtcbiAgcGVjdWxpYXJTdHJlYW1saW5lczogU3RyZWFtbGluZVtdO1xuICBodWJibGVTdHJlYW1saW5lczogU3RyZWFtbGluZVtdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVBlY3VsaWFyVmVsb2NpdHkoXG4gIGxldmVsOiBMZXZlbENvbmZpZyxcbiAgeDogbnVtYmVyLFxuICB5OiBudW1iZXJcbik6IFZlYzIge1xuICBsZXQgdnggPSBsZXZlbC5hbWJpZW50RmxvdyA/IGxldmVsLmFtYmllbnRGbG93LnggOiAwO1xuICBsZXQgdnkgPSBsZXZlbC5hbWJpZW50RmxvdyA/IGxldmVsLmFtYmllbnRGbG93LnkgOiAwO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbGV2ZWwubm9kZXMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBuID0gbGV2ZWwubm9kZXNbaV07XG4gICAgY29uc3QgZHggPSBuLnggLSB4O1xuICAgIGNvbnN0IGR5ID0gbi55IC0geTtcbiAgICBjb25zdCBkaXN0U3EgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICBjb25zdCBzb2Z0U3EgPSBuLnNvZnRlbmluZyAqIG4uc29mdGVuaW5nO1xuICAgIGNvbnN0IGRlbm9tID0gTWF0aC5wb3coZGlzdFNxICsgc29mdFNxLCBuLmZhbGxvZmYpO1xuICAgIGNvbnN0IGZhY3RvciA9IG4uc3RyZW5ndGggLyBkZW5vbTtcbiAgICB2eCArPSBkeCAqIGZhY3RvcjtcbiAgICB2eSArPSBkeSAqIGZhY3RvcjtcbiAgfVxuXG4gIHJldHVybiB7IHg6IHZ4LCB5OiB2eSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZURpc3BsYXlWZWxvY2l0eShcbiAgbGV2ZWw6IExldmVsQ29uZmlnLFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgaHViYmxlRmFjdG9yOiBudW1iZXJcbik6IFZlYzIge1xuICBjb25zdCBwZWMgPSBjb21wdXRlUGVjdWxpYXJWZWxvY2l0eShsZXZlbCwgeCwgeSk7XG4gIGlmIChodWJibGVGYWN0b3IgPD0gMC4wMDEgfHwgbGV2ZWwuaHViYmxlU3RyZW5ndGggPD0gMCkge1xuICAgIHJldHVybiBwZWM7XG4gIH1cbiAgY29uc3QgaHggPSAoeCAtIGxldmVsLm1pbGt5V2F5LngpICogbGV2ZWwuaHViYmxlU3RyZW5ndGggKiBodWJibGVGYWN0b3I7XG4gIGNvbnN0IGh5ID0gKHkgLSBsZXZlbC5taWxreVdheS55KSAqIGxldmVsLmh1YmJsZVN0cmVuZ3RoICogaHViYmxlRmFjdG9yO1xuICByZXR1cm4geyB4OiBwZWMueCArIGh4LCB5OiBwZWMueSArIGh5IH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB2ZWxvY2l0eVRvS21TKHZ4OiBudW1iZXIsIHZ5OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBtYWcgPSBNYXRoLmh5cG90KHZ4LCB2eSk7XG4gIC8vIFNvZnRseSBjb21wcmVzcyBleHRyZW1lIGNvcmUgc2luZ3VsYXJpdGllcyB3aGlsZSBrZWVwaW5nIH42MDAga20vcyBhdCBNaWxreSBXYXlcbiAgY29uc3QgY29tcHJlc3NlZCA9IG1hZyAvICgxICsgbWFnICogMC4yMik7XG4gIHJldHVybiBNYXRoLnJvdW5kKE1hdGgubWluKDE0NTAsIE1hdGgubWF4KDQ1LCBjb21wcmVzc2VkICogU1BFRURfVE9fS01TKSkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2xhc3NpZnlQb2ludEJhc2luKFxuICBsZXZlbDogTGV2ZWxDb25maWcsXG4gIHN0YXJ0WDogbnVtYmVyLFxuICBzdGFydFk6IG51bWJlclxuKTogQmFzaW5JZCB7XG4gIGxldCB4ID0gc3RhcnRYO1xuICBsZXQgeSA9IHN0YXJ0WTtcbiAgY29uc3Qgc3RlcFNpemUgPSAwLjAyNDtcbiAgY29uc3QgbWF4U3RlcHMgPSAxMTA7XG5cbiAgZm9yIChsZXQgcyA9IDA7IHMgPCBtYXhTdGVwczsgcysrKSB7XG4gICAgLy8gQ2hlY2sgaWYgd2UndmUgZmFsbGVuIGludG8gYW4gYXR0cmFjdG9yIGNvcmVcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxldmVsLm5vZGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBuID0gbGV2ZWwubm9kZXNbaV07XG4gICAgICBpZiAobi5zdHJlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgZHggPSBuLnggLSB4O1xuICAgICAgICBjb25zdCBkeSA9IG4ueSAtIHk7XG4gICAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8IDAuMDA0NSkge1xuICAgICAgICAgIHJldHVybiBuLmJhc2luO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdiA9IGNvbXB1dGVQZWN1bGlhclZlbG9jaXR5KGxldmVsLCB4LCB5KTtcbiAgICBjb25zdCBtYWcgPSBNYXRoLmh5cG90KHYueCwgdi55KTtcbiAgICBpZiAobWFnIDwgMWUtNCkgYnJlYWs7XG4gICAgeCArPSAodi54IC8gbWFnKSAqIHN0ZXBTaXplO1xuICAgIHkgKz0gKHYueSAvIG1hZykgKiBzdGVwU2l6ZTtcblxuICAgIGlmIChNYXRoLmFicyh4KSA+IDEuNDUgfHwgTWF0aC5hYnMoeSkgPiAwLjk1KSB7XG4gICAgICByZXR1cm4geCA8IDAgPyAnbGFuaWFrZWEnIDogJ3BlcnNldXMnO1xuICAgIH1cbiAgfVxuXG4gIC8vIEZhbGxiYWNrOiBuZWFyZXN0IHBvc2l0aXZlIGF0dHJhY3RvciB3ZWlnaHRlZCBieSBzdHJlbmd0aFxuICBsZXQgYmVzdFNjb3JlID0gLUluZmluaXR5O1xuICBsZXQgYmVzdEJhc2luOiBCYXNpbklkID0gJ2xhbmlha2VhJztcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBsZXZlbC5ub2Rlcy5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IG4gPSBsZXZlbC5ub2Rlc1tpXTtcbiAgICBpZiAobi5zdHJlbmd0aCA8PSAwKSBjb250aW51ZTtcbiAgICBjb25zdCBkID0gTWF0aC5oeXBvdChuLnggLSB4LCBuLnkgLSB5KSArIDAuMDU7XG4gICAgY29uc3Qgc2NvcmUgPSBuLnN0cmVuZ3RoIC8gZDtcbiAgICBpZiAoc2NvcmUgPiBiZXN0U2NvcmUpIHtcbiAgICAgIGJlc3RTY29yZSA9IHNjb3JlO1xuICAgICAgYmVzdEJhc2luID0gbi5iYXNpbjtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGJlc3RCYXNpbjtcbn1cblxuZnVuY3Rpb24gZ3JpZFRvV29ybGQoZ3g6IG51bWJlciwgZ3k6IG51bWJlcik6IFZlYzIge1xuICBjb25zdCB4ID0gLVdPUkxEX0hBTEZfWCArIChneCAvIChHUklEX0NPTFMgLSAxKSkgKiAoV09STERfSEFMRl9YICogMik7XG4gIGNvbnN0IHkgPSAtV09STERfSEFMRl9ZICsgKGd5IC8gKEdSSURfUk9XUyAtIDEpKSAqIChXT1JMRF9IQUxGX1kgKiAyKTtcbiAgcmV0dXJuIHsgeCwgeSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gbG9va3VwQmFzaW5GYXN0KGZpZWxkOiBTZWN0b3JGaWVsZERhdGEsIHg6IG51bWJlciwgeTogbnVtYmVyKTogQmFzaW5JZCB7XG4gIGNvbnN0IHUgPSAoeCArIFdPUkxEX0hBTEZfWCkgLyAoV09STERfSEFMRl9YICogMik7XG4gIGNvbnN0IHYgPSAoeSArIFdPUkxEX0hBTEZfWSkgLyAoV09STERfSEFMRl9ZICogMik7XG4gIGNvbnN0IGd4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oZmllbGQuZ3JpZENvbHMgLSAxLCBNYXRoLnJvdW5kKHUgKiAoZmllbGQuZ3JpZENvbHMgLSAxKSkpKTtcbiAgY29uc3QgZ3kgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihmaWVsZC5ncmlkUm93cyAtIDEsIE1hdGgucm91bmQodiAqIChmaWVsZC5ncmlkUm93cyAtIDEpKSkpO1xuICByZXR1cm4gZmllbGQuYmFzaW5HcmlkW2d5ICogZmllbGQuZ3JpZENvbHMgKyBneF0gPT09IDAgPyAnbGFuaWFrZWEnIDogJ3BlcnNldXMnO1xufVxuXG5mdW5jdGlvbiB0cmFjZVN0cmVhbWxpbmUoXG4gIGxldmVsOiBMZXZlbENvbmZpZyxcbiAgc2VlZFg6IG51bWJlcixcbiAgc2VlZFk6IG51bWJlcixcbiAgaHViYmxlRmFjdG9yOiBudW1iZXIsXG4gIGJhc2luOiBCYXNpbklkLFxuICBwcm9taW5lbmNlOiBudW1iZXIsXG4gIHBoYXNlOiBudW1iZXJcbik6IFN0cmVhbWxpbmUgfCBudWxsIHtcbiAgY29uc3Qgc3RlcCA9IDAuMDE4O1xuICBjb25zdCBtYXhGb3J3YXJkID0gNzI7XG4gIGNvbnN0IG1heEJhY2t3YXJkID0gNTY7XG4gIGNvbnN0IGZvcndhcmQ6IFZlYzJbXSA9IFtdO1xuICBjb25zdCBiYWNrd2FyZDogVmVjMltdID0gW107XG5cbiAgbGV0IHNwZWVkU3VtID0gMDtcbiAgbGV0IHNwZWVkQ291bnQgPSAwO1xuXG4gIGNvbnN0IGlzTmVhck5vZGUgPSAocHg6IG51bWJlciwgcHk6IG51bWJlciwgc3RvcEF0UG9zaXRpdmU6IGJvb2xlYW4pOiBib29sZWFuID0+IHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxldmVsLm5vZGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBuID0gbGV2ZWwubm9kZXNbaV07XG4gICAgICBpZiAoc3RvcEF0UG9zaXRpdmUgJiYgbi5zdHJlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgZDIgPSAobi54IC0gcHgpICogKG4ueCAtIHB4KSArIChuLnkgLSBweSkgKiAobi55IC0gcHkpO1xuICAgICAgICBpZiAoZDIgPCAwLjAwMjIpIHJldHVybiB0cnVlO1xuICAgICAgfSBlbHNlIGlmICghc3RvcEF0UG9zaXRpdmUgJiYgbi5zdHJlbmd0aCA8IDApIHtcbiAgICAgICAgY29uc3QgZDIgPSAobi54IC0gcHgpICogKG4ueCAtIHB4KSArIChuLnkgLSBweSkgKiAobi55IC0gcHkpO1xuICAgICAgICBpZiAoZDIgPCAwLjAwMykgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfTtcblxuICAvLyBGb3J3YXJkIHRyYWNlXG4gIGxldCB4ID0gc2VlZFg7XG4gIGxldCB5ID0gc2VlZFk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbWF4Rm9yd2FyZDsgaSsrKSB7XG4gICAgaWYgKE1hdGguYWJzKHgpID4gV09STERfSEFMRl9YICogMS4wMyB8fCBNYXRoLmFicyh5KSA+IFdPUkxEX0hBTEZfWSAqIDEuMDQpIGJyZWFrO1xuICAgIGNvbnN0IHYgPSBjb21wdXRlRGlzcGxheVZlbG9jaXR5KGxldmVsLCB4LCB5LCBodWJibGVGYWN0b3IpO1xuICAgIGNvbnN0IG1hZyA9IE1hdGguaHlwb3Qodi54LCB2LnkpO1xuICAgIGlmIChtYWcgPCAxZS00KSBicmVhaztcbiAgICBzcGVlZFN1bSArPSB2ZWxvY2l0eVRvS21TKHYueCwgdi55KTtcbiAgICBzcGVlZENvdW50Kys7XG4gICAgeCArPSAodi54IC8gbWFnKSAqIHN0ZXA7XG4gICAgeSArPSAodi55IC8gbWFnKSAqIHN0ZXA7XG4gICAgZm9yd2FyZC5wdXNoKHsgeCwgeSB9KTtcbiAgICBpZiAoaHViYmxlRmFjdG9yIDwgMC41ICYmIGlzTmVhck5vZGUoeCwgeSwgdHJ1ZSkpIGJyZWFrO1xuICB9XG5cbiAgLy8gQmFja3dhcmQgdHJhY2VcbiAgeCA9IHNlZWRYO1xuICB5ID0gc2VlZFk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbWF4QmFja3dhcmQ7IGkrKykge1xuICAgIGlmIChNYXRoLmFicyh4KSA+IFdPUkxEX0hBTEZfWCAqIDEuMDMgfHwgTWF0aC5hYnMoeSkgPiBXT1JMRF9IQUxGX1kgKiAxLjA0KSBicmVhaztcbiAgICBjb25zdCB2ID0gY29tcHV0ZURpc3BsYXlWZWxvY2l0eShsZXZlbCwgeCwgeSwgaHViYmxlRmFjdG9yKTtcbiAgICBjb25zdCBtYWcgPSBNYXRoLmh5cG90KHYueCwgdi55KTtcbiAgICBpZiAobWFnIDwgMWUtNCkgYnJlYWs7XG4gICAgeCAtPSAodi54IC8gbWFnKSAqIHN0ZXA7XG4gICAgeSAtPSAodi55IC8gbWFnKSAqIHN0ZXA7XG4gICAgYmFja3dhcmQucHVzaCh7IHgsIHkgfSk7XG4gICAgaWYgKGh1YmJsZUZhY3RvciA8IDAuNSAmJiBpc05lYXJOb2RlKHgsIHksIGZhbHNlKSkgYnJlYWs7XG4gICAgaWYgKFxuICAgICAgaHViYmxlRmFjdG9yID49IDAuNSAmJlxuICAgICAgTWF0aC5oeXBvdCh4IC0gbGV2ZWwubWlsa3lXYXkueCwgeSAtIGxldmVsLm1pbGt5V2F5LnkpIDwgMC4wMzVcbiAgICApIHtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIGJhY2t3YXJkLnJldmVyc2UoKTtcbiAgY29uc3QgcG9pbnRzOiBWZWMyW10gPSBbLi4uYmFja3dhcmQsIHsgeDogc2VlZFgsIHk6IHNlZWRZIH0sIC4uLmZvcndhcmRdO1xuICBpZiAocG9pbnRzLmxlbmd0aCA8IDcpIHJldHVybiBudWxsO1xuXG4gIHJldHVybiB7XG4gICAgcG9pbnRzLFxuICAgIGJhc2luLFxuICAgIGF2Z1NwZWVkOiBzcGVlZENvdW50ID4gMCA/IHNwZWVkU3VtIC8gc3BlZWRDb3VudCA6IDQ1MCxcbiAgICBwcm9taW5lbmNlLFxuICAgIHBoYXNlLFxuICB9O1xufVxuXG4vKiogRGV0ZXJtaW5pc3RpYyBQUk5HIGZvciBjb25zaXN0ZW50LCBjbGVhbiBzdHJlYW1saW5lIGxheW91dHMgYWNyb3NzIHJlbG9hZHMuICovXG5mdW5jdGlvbiBtdWxiZXJyeTMyKHNlZWQ6IG51bWJlcik6ICgpID0+IG51bWJlciB7XG4gIGxldCBhID0gc2VlZCA+Pj4gMDtcbiAgcmV0dXJuICgpID0+IHtcbiAgICBhIHw9IDA7XG4gICAgYSA9IChhICsgMHg2ZDJiNzlmNSkgfCAwO1xuICAgIGxldCB0ID0gTWF0aC5pbXVsKGEgXiAoYSA+Pj4gMTUpLCAxIHwgYSk7XG4gICAgdCA9ICh0ICsgTWF0aC5pbXVsKHQgXiAodCA+Pj4gNyksIDYxIHwgdCkpIF4gdDtcbiAgICByZXR1cm4gKCh0IF4gKHQgPj4+IDE0KSkgPj4+IDApIC8gNDI5NDk2NzI5NjtcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkU2VjdG9yRmllbGQobGV2ZWw6IExldmVsQ29uZmlnKTogU2VjdG9yRmllbGREYXRhIHtcbiAgY29uc3QgYmFzaW5HcmlkID0gbmV3IFVpbnQ4QXJyYXkoR1JJRF9DT0xTICogR1JJRF9ST1dTKTtcblxuICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9ST1dTOyBneSsrKSB7XG4gICAgZm9yIChsZXQgZ3ggPSAwOyBneCA8IEdSSURfQ09MUzsgZ3grKykge1xuICAgICAgY29uc3QgcCA9IGdyaWRUb1dvcmxkKGd4LCBneSk7XG4gICAgICBjb25zdCBiID0gY2xhc3NpZnlQb2ludEJhc2luKGxldmVsLCBwLngsIHAueSk7XG4gICAgICBiYXNpbkdyaWRbZ3kgKiBHUklEX0NPTFMgKyBneF0gPSBiID09PSAnbGFuaWFrZWEnID8gMCA6IDE7XG4gICAgfVxuICB9XG5cbiAgLy8gRXh0cmFjdCB0cnVlIHdhdGVyc2hlZCBkaXZpZGUgY29udG91ciBwb2ludHMgKHN0YXkgc2xpZ2h0bHkgaW5zaWRlIG91dGVyIGJvcmRlciBmb3IgcGxheWFiaWxpdHkpXG4gIGNvbnN0IGRpdmlkZVBvaW50czogVmVjMltdID0gW107XG4gIGZvciAobGV0IGd5ID0gMjsgZ3kgPCBHUklEX1JPV1MgLSAzOyBneSsrKSB7XG4gICAgZm9yIChsZXQgZ3ggPSAyOyBneCA8IEdSSURfQ09MUyAtIDM7IGd4KyspIHtcbiAgICAgIGNvbnN0IGlkeCA9IGd5ICogR1JJRF9DT0xTICsgZ3g7XG4gICAgICBjb25zdCBjdXIgPSBiYXNpbkdyaWRbaWR4XTtcbiAgICAgIGNvbnN0IHJpZ2h0ID0gYmFzaW5HcmlkW2lkeCArIDFdO1xuICAgICAgY29uc3QgZG93biA9IGJhc2luR3JpZFtpZHggKyBHUklEX0NPTFNdO1xuICAgICAgaWYgKGN1ciAhPT0gcmlnaHQgfHwgY3VyICE9PSBkb3duKSB7XG4gICAgICAgIGNvbnN0IHAgPSBncmlkVG9Xb3JsZChneCArIDAuNSwgZ3kgKyAwLjUpO1xuICAgICAgICBpZiAoTWF0aC5hYnMocC54KSA8PSAwLjkyICYmIE1hdGguYWJzKHAueSkgPD0gMC41MCkge1xuICAgICAgICAgIGRpdmlkZVBvaW50cy5wdXNoKHApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgcmFuZCA9IG11bGJlcnJ5MzIoMTI2MyArIGxldmVsLmlkICogOTcpO1xuXG4gIC8vIEJ1aWxkIGx1c2ggZmVhdGhlci1saWtlIHBlY3VsaWFyIHZlbG9jaXR5IHN0cmVhbWxpbmVzXG4gIGNvbnN0IHBlY3VsaWFyU3RyZWFtbGluZXM6IFN0cmVhbWxpbmVbXSA9IFtdO1xuICBjb25zdCBzZWVkQ29scyA9IDE0O1xuICBjb25zdCBzZWVkUm93cyA9IDk7XG4gIGZvciAobGV0IHIgPSAwOyByIDwgc2VlZFJvd3M7IHIrKykge1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDwgc2VlZENvbHM7IGMrKykge1xuICAgICAgY29uc3QganggPSAocmFuZCgpIC0gMC41KSAqIDAuMDg7XG4gICAgICBjb25zdCBqeSA9IChyYW5kKCkgLSAwLjUpICogMC4wNztcbiAgICAgIGNvbnN0IHN4ID0gLTAuOTQgKyAoYyAvIChzZWVkQ29scyAtIDEpKSAqIDEuODggKyBqeDtcbiAgICAgIGNvbnN0IHN5ID0gLTAuNSArIChyIC8gKHNlZWRSb3dzIC0gMSkpICogMS4wICsgank7XG4gICAgICBjb25zdCBiYXNpbiA9IGNsYXNzaWZ5UG9pbnRCYXNpbihsZXZlbCwgc3gsIHN5KTtcbiAgICAgIGNvbnN0IHByb21pbmVuY2UgPSBiYXNpbiA9PT0gJ2xhbmlha2VhJyA/IDAuNjIgKyByYW5kKCkgKiAwLjM4IDogMC40OCArIHJhbmQoKSAqIDAuMzY7XG4gICAgICBjb25zdCBzbCA9IHRyYWNlU3RyZWFtbGluZShsZXZlbCwgc3gsIHN5LCAwLCBiYXNpbiwgcHJvbWluZW5jZSwgcmFuZCgpICogTWF0aC5QSSAqIDIpO1xuICAgICAgaWYgKHNsKSBwZWN1bGlhclN0cmVhbWxpbmVzLnB1c2goc2wpO1xuICAgIH1cbiAgfVxuXG4gIC8vIEFkZCBleHRyYSByYWRpYWwgZmVhdGhlciBwbHVtZXMgYXJvdW5kIHRoZSBHcmVhdCBBdHRyYWN0b3IgJiBNaWxreSBXYXkgZm9yIHRoZSBpY29uaWMgZ29sZGVuIExhbmlha2VhIGxvb2tcbiAgY29uc3QgY29yZU5vZGUgPSBsZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLmJhc2luID09PSAnbGFuaWFrZWEnKTtcbiAgaWYgKGNvcmVOb2RlKSB7XG4gICAgZm9yIChsZXQgayA9IDA7IGsgPCAxODsgaysrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoayAvIDE4KSAqIE1hdGguUEkgKiAyICsgKHJhbmQoKSAtIDAuNSkgKiAwLjEyO1xuICAgICAgY29uc3QgZGlzdCA9IDAuMiArIHJhbmQoKSAqIDAuMjQ7XG4gICAgICBjb25zdCBzeCA9IE1hdGgubWF4KC0wLjkyLCBNYXRoLm1pbigwLjkyLCBjb3JlTm9kZS54ICsgTWF0aC5jb3MoYW5nKSAqIGRpc3QpKTtcbiAgICAgIGNvbnN0IHN5ID0gTWF0aC5tYXgoLTAuNSwgTWF0aC5taW4oMC41LCBjb3JlTm9kZS55ICsgTWF0aC5zaW4oYW5nKSAqIGRpc3QpKTtcbiAgICAgIGNvbnN0IGJhc2luID0gY2xhc3NpZnlQb2ludEJhc2luKGxldmVsLCBzeCwgc3kpO1xuICAgICAgY29uc3Qgc2wgPSB0cmFjZVN0cmVhbWxpbmUobGV2ZWwsIHN4LCBzeSwgMCwgYmFzaW4sIDAuOTIsIHJhbmQoKSAqIE1hdGguUEkgKiAyKTtcbiAgICAgIGlmIChzbCkgcGVjdWxpYXJTdHJlYW1saW5lcy5wdXNoKHNsKTtcbiAgICB9XG4gIH1cblxuICAvLyBCdWlsZCBIdWJibGUgZXhwYW5zaW9uIHN0cmVhbWxpbmVzIChyYWRpYWwgb3V0d2FyZCBmcm9tIE1pbGt5IFdheSkgaWYgbGV2ZWwgdXNlcyBIdWJibGUgZmxvd1xuICBjb25zdCBodWJibGVTdHJlYW1saW5lczogU3RyZWFtbGluZVtdID0gW107XG4gIGlmIChsZXZlbC5odWJibGVTdHJlbmd0aCA+IDApIHtcbiAgICBjb25zdCByYXlzID0gNDQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCByYXlzOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChpIC8gcmF5cykgKiBNYXRoLlBJICogMiArIChyYW5kKCkgLSAwLjUpICogMC4wNDtcbiAgICAgIGNvbnN0IGRpc3QgPSAwLjE0ICsgKGkgJSAzKSAqIDAuMTI7XG4gICAgICBjb25zdCBzeCA9IGxldmVsLm1pbGt5V2F5LnggKyBNYXRoLmNvcyhhbmcpICogZGlzdDtcbiAgICAgIGNvbnN0IHN5ID0gbGV2ZWwubWlsa3lXYXkueSArIE1hdGguc2luKGFuZykgKiBkaXN0O1xuICAgICAgY29uc3Qgc2wgPSB0cmFjZVN0cmVhbWxpbmUobGV2ZWwsIHN4LCBzeSwgMSwgJ3BlcnNldXMnLCAwLjY1LCByYW5kKCkgKiBNYXRoLlBJICogMik7XG4gICAgICBpZiAoc2wpIGh1YmJsZVN0cmVhbWxpbmVzLnB1c2goc2wpO1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiB7XG4gICAgbGV2ZWwsXG4gICAgZ3JpZENvbHM6IEdSSURfQ09MUyxcbiAgICBncmlkUm93czogR1JJRF9ST1dTLFxuICAgIGJhc2luR3JpZCxcbiAgICBkaXZpZGVQb2ludHMsXG4gICAgcGVjdWxpYXJTdHJlYW1saW5lcyxcbiAgICBodWJibGVTdHJlYW1saW5lcyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUdhbGF4eVBhcnRpY2xlcyhcbiAgZmllbGQ6IFNlY3RvckZpZWxkRGF0YSxcbiAgY291bnQ6IG51bWJlclxuKTogR2FsYXh5UGFydGljbGVbXSB7XG4gIGNvbnN0IHBhcnRpY2xlczogR2FsYXh5UGFydGljbGVbXSA9IFtdO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICBjb25zdCB4ID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBXT1JMRF9IQUxGX1ggKiAwLjk4O1xuICAgIGNvbnN0IHkgPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIFdPUkxEX0hBTEZfWSAqIDAuOTg7XG4gICAgY29uc3QgYmFzaW4gPSBsb29rdXBCYXNpbkZhc3QoZmllbGQsIHgsIHkpO1xuICAgIHBhcnRpY2xlcy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcHJldlg6IHgsXG4gICAgICBwcmV2WTogeSxcbiAgICAgIGJhc2luLFxuICAgICAgYWdlOiBNYXRoLnJhbmRvbSgpICogNS4wLFxuICAgICAgbWF4QWdlOiAzLjIgKyBNYXRoLnJhbmRvbSgpICogMy44LFxuICAgICAgc2l6ZTogMS4yICsgTWF0aC5yYW5kb20oKSAqIDEuOSxcbiAgICAgIGJyaWdodG5lc3M6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICB9KTtcbiAgfVxuICByZXR1cm4gcGFydGljbGVzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc3RlcEdhbGF4eVBhcnRpY2xlcyhcbiAgZmllbGQ6IFNlY3RvckZpZWxkRGF0YSxcbiAgcGFydGljbGVzOiBHYWxheHlQYXJ0aWNsZVtdLFxuICBkdDogbnVtYmVyLFxuICBodWJibGVGYWN0b3I6IG51bWJlclxuKTogdm9pZCB7XG4gIGNvbnN0IGxldmVsID0gZmllbGQubGV2ZWw7XG4gIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0LCAwLjA1KTtcblxuICBmb3IgKGxldCBpID0gMDsgaSA8IHBhcnRpY2xlcy5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IHAgPSBwYXJ0aWNsZXNbaV07XG4gICAgcC5wcmV2WCA9IHAueDtcbiAgICBwLnByZXZZID0gcC55O1xuICAgIHAuYWdlICs9IGNsYW1wZWREdDtcblxuICAgIGNvbnN0IHYgPSBjb21wdXRlRGlzcGxheVZlbG9jaXR5KGxldmVsLCBwLngsIHAueSwgaHViYmxlRmFjdG9yKTtcbiAgICBjb25zdCBzcGVlZCA9IE1hdGguaHlwb3Qodi54LCB2LnkpO1xuICAgIC8vIFZpc3VhbCBzcGVlZCBwcm9wb3J0aW9uYWwgdG8gcGVjdWxpYXIgdmVsb2NpdHkgKGNhcHBlZCBzbyBjb3JlcyBkb24ndCBzbGluZ3Nob3QpXG4gICAgY29uc3QgdmlzU3BlZWQgPSBNYXRoLm1pbigwLjQyLCBNYXRoLm1heCgwLjA0NSwgc3BlZWQgKiAwLjExKSk7XG4gICAgaWYgKHNwZWVkID4gMWUtNCkge1xuICAgICAgcC54ICs9ICh2LnggLyBzcGVlZCkgKiB2aXNTcGVlZCAqIGNsYW1wZWREdDtcbiAgICAgIHAueSArPSAodi55IC8gc3BlZWQpICogdmlzU3BlZWQgKiBjbGFtcGVkRHQ7XG4gICAgfVxuXG4gICAgbGV0IHJlc3Bhd24gPVxuICAgICAgcC5hZ2UgPj0gcC5tYXhBZ2UgfHxcbiAgICAgIE1hdGguYWJzKHAueCkgPiBXT1JMRF9IQUxGX1ggKiAxLjA0IHx8XG4gICAgICBNYXRoLmFicyhwLnkpID4gV09STERfSEFMRl9ZICogMS4wNTtcblxuICAgIGlmICghcmVzcGF3biAmJiBodWJibGVGYWN0b3IgPCAwLjUpIHtcbiAgICAgIGZvciAobGV0IGogPSAwOyBqIDwgbGV2ZWwubm9kZXMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgY29uc3QgbiA9IGxldmVsLm5vZGVzW2pdO1xuICAgICAgICBpZiAobi5zdHJlbmd0aCA+IDApIHtcbiAgICAgICAgICBjb25zdCBkeCA9IG4ueCAtIHAueDtcbiAgICAgICAgICBjb25zdCBkeSA9IG4ueSAtIHAueTtcbiAgICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPCAwLjAwMikge1xuICAgICAgICAgICAgcmVzcGF3biA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAocmVzcGF3bikge1xuICAgICAgcC54ID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBXT1JMRF9IQUxGX1ggKiAwLjk2O1xuICAgICAgcC55ID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBXT1JMRF9IQUxGX1kgKiAwLjk2O1xuICAgICAgcC5wcmV2WCA9IHAueDtcbiAgICAgIHAucHJldlkgPSBwLnk7XG4gICAgICBwLmFnZSA9IDA7XG4gICAgICBwLm1heEFnZSA9IDMuMiArIE1hdGgucmFuZG9tKCkgKiAzLjg7XG4gICAgICBwLmJhc2luID0gbG9va3VwQmFzaW5GYXN0KGZpZWxkLCBwLngsIHAueSk7XG4gICAgfVxuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzYW1wbGVQcm9iZShcbiAgZmllbGQ6IFNlY3RvckZpZWxkRGF0YSxcbiAgd29ybGRQb3M6IFZlYzIsXG4gIGh1YmJsZUZhY3RvcjogbnVtYmVyXG4pOiBQcm9iZVJlYWRpbmcge1xuICBjb25zdCB2ID0gY29tcHV0ZURpc3BsYXlWZWxvY2l0eShmaWVsZC5sZXZlbCwgd29ybGRQb3MueCwgd29ybGRQb3MueSwgaHViYmxlRmFjdG9yKTtcbiAgY29uc3Qgc3BlZWRLbVMgPSB2ZWxvY2l0eVRvS21TKHYueCwgdi55KTtcbiAgY29uc3QgYW5nbGVEZWcgPSBNYXRoLnJvdW5kKCgoTWF0aC5hdGFuMih2LnksIHYueCkgKiAxODApIC8gTWF0aC5QSSArIDM2MCkgJSAzNjApO1xuICBjb25zdCBiYXNpbiA9IGxvb2t1cEJhc2luRmFzdChmaWVsZCwgd29ybGRQb3MueCwgd29ybGRQb3MueSk7XG4gIHJldHVybiB7XG4gICAgd29ybGRQb3M6IHsgeDogd29ybGRQb3MueCwgeTogd29ybGRQb3MueSB9LFxuICAgIHZ4OiB2LngsXG4gICAgdnk6IHYueSxcbiAgICBzcGVlZEttUyxcbiAgICBhbmdsZURlZyxcbiAgICBiYXNpbixcbiAgICBodWJibGVBY3RpdmU6IGh1YmJsZUZhY3RvciA+IDAuMyxcbiAgfTtcbn1cbiIsICJpbXBvcnQge1xuICBTZWN0b3JGaWVsZERhdGEsXG4gIFdPUkxEX0hBTEZfWCxcbiAgV09STERfSEFMRl9ZLFxuICBjb21wdXRlRGlzcGxheVZlbG9jaXR5LFxuICB2ZWxvY2l0eVRvS21TLFxufSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHtcbiAgR2FsYXh5UGFydGljbGUsXG4gIFByb2JlUmVhZGluZyxcbiAgU3RyZWFtbGluZSxcbiAgU3Ryb2tlLFxuICBUb29sTW9kZSxcbiAgVmFsaWRhdGlvblJlc3VsdCxcbiAgVmVjMixcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTdGFyIHtcbiAgdTogbnVtYmVyO1xuICB2OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgdHdpbmtsZVBoYXNlOiBudW1iZXI7XG4gIHRpbnQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJTdGF0ZSB7XG4gIGZpZWxkOiBTZWN0b3JGaWVsZERhdGE7XG4gIHBhcnRpY2xlczogR2FsYXh5UGFydGljbGVbXTtcbiAgc3Ryb2tlczogU3Ryb2tlW107XG4gIGFjdGl2ZVN0cm9rZTogU3Ryb2tlIHwgbnVsbDtcbiAgaHViYmxlRmFjdG9yOiBudW1iZXI7IC8vIDAgPSBwZWN1bGlhciByZXZlYWxlZCwgMSA9IEh1YmJsZSBleHBhbnNpb24gYWN0aXZlXG4gIHRpbWU6IG51bWJlcjtcbiAgdG9vbDogVG9vbE1vZGU7XG4gIHBvaW50ZXJXb3JsZDogVmVjMiB8IG51bGw7XG4gIHByb2JlUmVhZGluZzogUHJvYmVSZWFkaW5nIHwgbnVsbDtcbiAgdmFsaWRhdGlvbjogVmFsaWRhdGlvblJlc3VsdCB8IG51bGw7XG4gIHZhbGlkYXRpb25GbGFzaDogbnVtYmVyOyAvLyAwLi4xIGNvdW50ZG93biBhZnRlciB2YWxpZGF0ZSBjbGlja1xuICBzaG93TWlzc2VkSGludHM6IGJvb2xlYW47XG4gIGlzVGl0bGVTY3JlZW46IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBDb3Ntb2dyYXBoeVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHN0YXJzOiBTdGFyW10gPSBbXTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgLy8gVmlld3BvcnQgdHJhbnNmb3JtICh3b3JsZCAtPiBDU1MgcHgpXG4gIHByaXZhdGUgc2NhbGUgPSA0MDA7XG4gIHByaXZhdGUgb2Zmc2V0WCA9IDY0MDtcbiAgcHJpdmF0ZSBvZmZzZXRZID0gMzYwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnLCB7IGFscGhhOiBmYWxzZSB9KTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuaW5pdFN0YXJzKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFN0YXJzKCk6IHZvaWQge1xuICAgIC8vIERldGVybWluaXN0aWMgc3VidGxlIGJhY2tncm91bmQgc3RhcmZpZWxkXG4gICAgbGV0IHMgPSA0MjQyO1xuICAgIGNvbnN0IHJhbmQgPSAoKSA9PiB7XG4gICAgICBzID0gKHMgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgICByZXR1cm4gcyAvIDQyOTQ5NjcyOTY7XG4gICAgfTtcbiAgICBjb25zdCB0aW50cyA9IFsnI2RiZWFmZScsICcjZmVmM2M3JywgJyNlMGU3ZmYnLCAnI2ZmZmZmZicsICcjYmFlNmZkJ107XG4gICAgdGhpcy5zdGFycyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTY1OyBpKyspIHtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIHU6IHJhbmQoKSxcbiAgICAgICAgdjogcmFuZCgpLFxuICAgICAgICByOiAwLjU1ICsgcmFuZCgpICogMS4zNSxcbiAgICAgICAgYWxwaGE6IDAuMTggKyByYW5kKCkgKiAwLjU1LFxuICAgICAgICB0d2lua2xlUGhhc2U6IHJhbmQoKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB0aW50OiB0aW50c1tNYXRoLmZsb29yKHJhbmQoKSAqIHRpbnRzLmxlbmd0aCldLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCBNYXRoLnJvdW5kKHJlY3Qud2lkdGggfHwgd2luZG93LmlubmVyV2lkdGgpKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDI0MCwgTWF0aC5yb3VuZChyZWN0LmhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQpKTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuXG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcblxuICAgIC8vIFJlc2VydmUgc2FmZSBtYXJnaW5zIGZvciB0b3AgSFVEIGFuZCBib3R0b20gZG9jayBzbyB0aGUgc2VjdG9yIG5ldmVyIGNsaXBzXG4gICAgY29uc3QgaXNTaG9ydCA9IHRoaXMuaGVpZ2h0IDwgNDYwO1xuICAgIGNvbnN0IHRvcE1hcmdpbiA9IGlzU2hvcnQgPyA1NiA6IDc0O1xuICAgIGNvbnN0IGJvdHRvbU1hcmdpbiA9IGlzU2hvcnQgPyA2NiA6IDg2O1xuICAgIGNvbnN0IHNpZGVNYXJnaW4gPSB0aGlzLndpZHRoIDwgNTIwID8gMTggOiAzNjtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDIwMCwgdGhpcy53aWR0aCAtIHNpZGVNYXJnaW4gKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNjAsIHRoaXMuaGVpZ2h0IC0gdG9wTWFyZ2luIC0gYm90dG9tTWFyZ2luKTtcblxuICAgIGNvbnN0IHNjYWxlWCA9IGF2YWlsVyAvIChXT1JMRF9IQUxGX1ggKiAyKTtcbiAgICBjb25zdCBzY2FsZVkgPSBhdmFpbEggLyAoV09STERfSEFMRl9ZICogMik7XG4gICAgdGhpcy5zY2FsZSA9IE1hdGgubWluKHNjYWxlWCwgc2NhbGVZKTtcbiAgICB0aGlzLm9mZnNldFggPSB0aGlzLndpZHRoICogMC41O1xuICAgIHRoaXMub2Zmc2V0WSA9IHRvcE1hcmdpbiArIGF2YWlsSCAqIDAuNTtcbiAgfVxuXG4gIHdvcmxkVG9TY3JlZW4ocDogVmVjMik6IFZlYzIge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLm9mZnNldFggKyBwLnggKiB0aGlzLnNjYWxlLFxuICAgICAgeTogdGhpcy5vZmZzZXRZICsgcC55ICogdGhpcy5zY2FsZSxcbiAgICB9O1xuICB9XG5cbiAgc2NyZWVuVG9Xb3JsZChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IFZlYzIge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBzeCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3Qgc3kgPSBjbGllbnRZIC0gcmVjdC50b3A7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IChzeCAtIHRoaXMub2Zmc2V0WCkgLyB0aGlzLnNjYWxlLFxuICAgICAgeTogKHN5IC0gdGhpcy5vZmZzZXRZKSAvIHRoaXMuc2NhbGUsXG4gICAgfTtcbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcblxuICAgIC8vIDEuIERlZXAgY29zbWljIG9ic2lkaWFuL25hdnkgYmFja2Ryb3BcbiAgICB0aGlzLmRyYXdCYWNrZHJvcChjdHgsIHN0YXRlKTtcblxuICAgIC8vIDIuIERpc3RhbnQgc3RhcnMgKyBmYWludCBjb3Ntb2dyYXBoeSByaW5nc1xuICAgIHRoaXMuZHJhd1N0YXJzQW5kR3JpZChjdHgsIHN0YXRlKTtcblxuICAgIC8vIDMuIEljb25pYyBnb2xkZW4tZmVhdGhlciBMYW5pYWtlYSAmIGN5YW4gUGVyc2V1cy1QaXNjZXMgc3RyZWFtbGluZXNcbiAgICB0aGlzLmRyYXdTdHJlYW1saW5lcyhjdHgsIHN0YXRlKTtcblxuICAgIC8vIDQuIEFuaW1hdGVkIGdhbGF4eSBwYXJ0aWNsZXMgcmlkaW5nIHRoZSBzdHJlYW1saW5lc1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgsIHN0YXRlKTtcblxuICAgIC8vIDUuIEdyYXZpdHkgd2VsbHMsIERpcG9sZSBSZXBlbGxlciB2b2lkcywgYW5kIE1pbGt5IFdheSBtYXJrZXJcbiAgICB0aGlzLmRyYXdOb2Rlc0FuZE1pbGt5V2F5KGN0eCwgc3RhdGUpO1xuXG4gICAgLy8gNi4gTWlzc2VkIHdhdGVyc2hlZCBoaW50cyAoaWYgdmFsaWRhdGlvbiBmZWxsIHNob3J0KVxuICAgIGlmIChzdGF0ZS5zaG93TWlzc2VkSGludHMgJiYgc3RhdGUudmFsaWRhdGlvbiAmJiBzdGF0ZS52YWxpZGF0aW9uLm1pc3NlZFBvaW50cy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLmRyYXdNaXNzZWRIaW50cyhjdHgsIHN0YXRlLnZhbGlkYXRpb24ubWlzc2VkUG9pbnRzLCBzdGF0ZS50aW1lKTtcbiAgICB9XG5cbiAgICAvLyA3LiBQbGF5ZXItZHJhd24gd2F0ZXJzaGVkIGJvdW5kYXJ5IHN0cm9rZXNcbiAgICB0aGlzLmRyYXdQbGF5ZXJTdHJva2VzKGN0eCwgc3RhdGUpO1xuXG4gICAgLy8gOC4gVmFsaWRhdGlvbiBzY2FuIHB1bHNlXG4gICAgaWYgKHN0YXRlLnZhbGlkYXRpb25GbGFzaCA+IDAuMDEpIHtcbiAgICAgIHRoaXMuZHJhd1ZhbGlkYXRpb25QdWxzZShjdHgsIHN0YXRlKTtcbiAgICB9XG5cbiAgICAvLyA5LiBUb29sIGN1cnNvciAvIFZlbG9jaXR5IFByb2JlIHJlYWRvdXRcbiAgICBpZiAoIXN0YXRlLmlzVGl0bGVTY3JlZW4pIHtcbiAgICAgIHRoaXMuZHJhd1Rvb2xPdmVybGF5KGN0eCwgc3RhdGUpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZHJvcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHRoaXMub2Zmc2V0WCAtIHRoaXMuc2NhbGUgKiAwLjI1LFxuICAgICAgdGhpcy5vZmZzZXRZLFxuICAgICAgdGhpcy5zY2FsZSAqIDAuMSxcbiAgICAgIHRoaXMub2Zmc2V0WCxcbiAgICAgIHRoaXMub2Zmc2V0WSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuODVcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGMxMjI0Jyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJyMwNzBhMTcnKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzA0MDYwZCcpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgYmFzaW4gbmVidWxhIGdsb3dzIGFyb3VuZCBub2RlcyAobXV0ZWQgd2hlbiBIdWJibGUgZmxvdyBkb21pbmF0ZXMpXG4gICAgY29uc3QgcGVjdWxpYXJWaXMgPSBNYXRoLm1heCgwLjE1LCAxIC0gc3RhdGUuaHViYmxlRmFjdG9yICogMC44NSk7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHN0YXRlLmZpZWxkLmxldmVsLm5vZGVzKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMud29ybGRUb1NjcmVlbihub2RlKTtcbiAgICAgIGNvbnN0IHJhZCA9IHRoaXMuc2NhbGUgKiAobm9kZS5iYXNpbiA9PT0gJ3ZvaWQnID8gMC40MiA6IDAuNTYpO1xuICAgICAgY29uc3QgbmcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoc3AueCwgc3AueSwgNCwgc3AueCwgc3AueSwgcmFkKTtcbiAgICAgIGlmIChub2RlLmJhc2luID09PSAnbGFuaWFrZWEnKSB7XG4gICAgICAgIG5nLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNTUsIDIwOSwgMTAyLCAkezAuMTQgKiBwZWN1bGlhclZpc30pYCk7XG4gICAgICAgIG5nLmFkZENvbG9yU3RvcCgwLjQ1LCBgcmdiYSgyNDQsIDE2MiwgOTcsICR7MC4wNTUgKiBwZWN1bGlhclZpc30pYCk7XG4gICAgICAgIG5nLmFkZENvbG9yU3RvcCgxLCAncmdiYSg2LCA4LCAxOCwgMCknKTtcbiAgICAgIH0gZWxzZSBpZiAobm9kZS5iYXNpbiA9PT0gJ3BlcnNldXMnKSB7XG4gICAgICAgIG5nLmFkZENvbG9yU3RvcCgwLCBgcmdiYSg3NiwgMjAxLCAyNDAsICR7MC4xMiAqIHBlY3VsaWFyVmlzfSlgKTtcbiAgICAgICAgbmcuYWRkQ29sb3JTdG9wKDAuNDUsIGByZ2JhKDY3LCA5NywgMjM4LCAkezAuMDUgKiBwZWN1bGlhclZpc30pYCk7XG4gICAgICAgIG5nLmFkZENvbG9yU3RvcCgxLCAncmdiYSg2LCA4LCAxOCwgMCknKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG5nLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgxNTcsIDc4LCAyMjEsICR7MC4xNCAqIHBlY3VsaWFyVmlzfSlgKTtcbiAgICAgICAgbmcuYWRkQ29sb3JTdG9wKDAuNSwgYHJnYmEoOTAsIDI0LCAxNTQsICR7MC4wNDUgKiBwZWN1bGlhclZpc30pYCk7XG4gICAgICAgIG5nLmFkZENvbG9yU3RvcCgxLCAncmdiYSg2LCA4LCAxOCwgMCknKTtcbiAgICAgIH1cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBuZztcbiAgICAgIGN0eC5maWxsUmVjdChzcC54IC0gcmFkLCBzcC55IC0gcmFkLCByYWQgKiAyLCByYWQgKiAyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdGFyc0FuZEdyaWQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIC8vIFR3aW5rbGluZyBzdGFyc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zdGFycy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLnN0YXJzW2ldO1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNzIgKyAwLjI4ICogTWF0aC5zaW4oc3RhdGUudGltZSAqIDEuNCArIHN0LnR3aW5rbGVQaGFzZSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBzdC5hbHBoYSAqIHR3aW5rbGU7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3QudGludDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3QudSAqIHRoaXMud2lkdGgsIHN0LnYgKiB0aGlzLmhlaWdodCwgc3QuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIFN1YnRsZSBjZWxlc3RpYWwgY29vcmRpbmF0ZSByaW5ncyBjZW50ZXJlZCBvbiBNaWxreSBXYXlcbiAgICBjb25zdCBtdyA9IHRoaXMud29ybGRUb1NjcmVlbihzdGF0ZS5maWVsZC5sZXZlbC5taWxreVdheSk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE4NSwgMjU1LCAwLjA1NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHJpbmdzID0gWzAuMjgsIDAuNTYsIDAuODQsIDEuMTJdO1xuICAgIGZvciAoY29uc3QgciBvZiByaW5ncykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhtdy54LCBtdy55LCByICogdGhpcy5zY2FsZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBzZWN0b3IgYm91bmRpbmcgZnJhbWVcbiAgICBjb25zdCB0bCA9IHRoaXMud29ybGRUb1NjcmVlbih7IHg6IC1XT1JMRF9IQUxGX1gsIHk6IC1XT1JMRF9IQUxGX1kgfSk7XG4gICAgY29uc3QgYnIgPSB0aGlzLndvcmxkVG9TY3JlZW4oeyB4OiBXT1JMRF9IQUxGX1gsIHk6IFdPUkxEX0hBTEZfWSB9KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE4NSwgMjU1LCAwLjA4KSc7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2LCA4XSk7XG4gICAgY3R4LnN0cm9rZVJlY3QodGwueCwgdGwueSwgYnIueCAtIHRsLngsIGJyLnkgLSB0bC55KTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdHJlYW1saW5lcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgcGVjdWxpYXJBbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBzdGF0ZS5odWJibGVGYWN0b3IpO1xuICAgIGNvbnN0IGh1YmJsZUFscGhhID0gTWF0aC5tYXgoMCwgc3RhdGUuaHViYmxlRmFjdG9yKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcblxuICAgIGlmIChwZWN1bGlhckFscGhhID4gMC4wMikge1xuICAgICAgdGhpcy5yZW5kZXJTdHJlYW1saW5lU2V0KFxuICAgICAgICBjdHgsXG4gICAgICAgIHN0YXRlLmZpZWxkLnBlY3VsaWFyU3RyZWFtbGluZXMsXG4gICAgICAgIHBlY3VsaWFyQWxwaGEsXG4gICAgICAgIHN0YXRlLnRpbWUsXG4gICAgICAgIGZhbHNlXG4gICAgICApO1xuICAgIH1cblxuICAgIGlmIChodWJibGVBbHBoYSA+IDAuMDIgJiYgc3RhdGUuZmllbGQuaHViYmxlU3RyZWFtbGluZXMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5yZW5kZXJTdHJlYW1saW5lU2V0KFxuICAgICAgICBjdHgsXG4gICAgICAgIHN0YXRlLmZpZWxkLmh1YmJsZVN0cmVhbWxpbmVzLFxuICAgICAgICBodWJibGVBbHBoYSAqIDAuODUsXG4gICAgICAgIHN0YXRlLnRpbWUsXG4gICAgICAgIHRydWVcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3RyZWFtbGluZVNldChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdHJlYW1saW5lczogU3RyZWFtbGluZVtdLFxuICAgIG1hc3RlckFscGhhOiBudW1iZXIsXG4gICAgdGltZTogbnVtYmVyLFxuICAgIGlzSHViYmxlOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RyZWFtbGluZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNsID0gc3RyZWFtbGluZXNbaV07XG4gICAgICBjb25zdCBwdHMgPSBzbC5wb2ludHM7XG4gICAgICBpZiAocHRzLmxlbmd0aCA8IDIpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBwdWxzZSA9IDAuODIgKyAwLjE4ICogTWF0aC5zaW4odGltZSAqIDEuOCArIHNsLnBoYXNlKTtcbiAgICAgIGNvbnN0IGJhc2VBbHBoYSA9IG1hc3RlckFscGhhICogc2wucHJvbWluZW5jZSAqIHB1bHNlO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBwMCA9IHRoaXMud29ybGRUb1NjcmVlbihwdHNbMF0pO1xuICAgICAgY3R4Lm1vdmVUbyhwMC54LCBwMC55KTtcbiAgICAgIGZvciAobGV0IGsgPSAxOyBrIDwgcHRzLmxlbmd0aDsgaysrKSB7XG4gICAgICAgIGNvbnN0IHBrID0gdGhpcy53b3JsZFRvU2NyZWVuKHB0c1trXSk7XG4gICAgICAgIGN0eC5saW5lVG8ocGsueCwgcGsueSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChpc0h1YmJsZSkge1xuICAgICAgICAvLyBVbmlmb3JtIHBhbGUgc2lsdmVyLWJsdWUgcmFkaWFsIGV4cGFuc2lvbiByYXlzXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDE0OCwgMTk3LCAyNTUsICR7MC4xNCAqIGJhc2VBbHBoYX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuMjtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDIwMywgMjI2LCAyNTUsICR7MC4zMiAqIGJhc2VBbHBoYX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIGlmIChzbC5iYXNpbiA9PT0gJ2xhbmlha2VhJykge1xuICAgICAgICAvLyBJY29uaWMgbHVtaW5vdXMgZ29sZGVuLWFtYmVyIExhbmlha2VhIGZlYXRoZXIgZ2xvd1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNDQsIDE2MiwgOTcsICR7MC4xNCAqIGJhc2VBbHBoYX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDQuNiAqIHNsLnByb21pbmVuY2U7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNTUsIDIwOSwgMTAyLCAkezAuNDIgKiBiYXNlQWxwaGF9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjM1ICogKDAuNyArIHNsLnByb21pbmVuY2UgKiAwLjQ1KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ29vbCBjeWFuLWluZGlnbyBQZXJzZXVzLVBpc2NlcyBzdHJlYW1zXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDY3LCA5NywgMjM4LCAkezAuMTYgKiBiYXNlQWxwaGF9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSA0LjIgKiBzbC5wcm9taW5lbmNlO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoNzYsIDIwMSwgMjQwLCAkezAuMzggKiBiYXNlQWxwaGF9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI1ICogKDAuNyArIHNsLnByb21pbmVuY2UgKiAwLjQpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFN1YnRsZSBkaXJlY3Rpb25hbCBjaGV2cm9uIGF0IH42NSUgYWxvbmcgcHJvbWluZW50IHN0cmVhbWxpbmVzIHNvIGZsb3cgZGlyZWN0aW9uIGlzIHVubWlzdGFrYWJsZVxuICAgICAgaWYgKHNsLnByb21pbmVuY2UgPiAwLjcyICYmIHB0cy5sZW5ndGggPiAxMCAmJiBpICUgMiA9PT0gMCkge1xuICAgICAgICBjb25zdCBpZHggPSBNYXRoLmZsb29yKHB0cy5sZW5ndGggKiAwLjY1KTtcbiAgICAgICAgY29uc3QgYSA9IHRoaXMud29ybGRUb1NjcmVlbihwdHNbaWR4IC0gMV0pO1xuICAgICAgICBjb25zdCBiID0gdGhpcy53b3JsZFRvU2NyZWVuKHB0c1tpZHhdKTtcbiAgICAgICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMihiLnkgLSBhLnksIGIueCAtIGEueCk7XG4gICAgICAgIGNvbnN0IHN6ID0gNC41O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oYi54LCBiLnkpO1xuICAgICAgICBjdHgubGluZVRvKGIueCAtIE1hdGguY29zKGFuZyAtIDAuNSkgKiBzeiwgYi55IC0gTWF0aC5zaW4oYW5nIC0gMC41KSAqIHN6KTtcbiAgICAgICAgY3R4Lm1vdmVUbyhiLngsIGIueSk7XG4gICAgICAgIGN0eC5saW5lVG8oYi54IC0gTWF0aC5jb3MoYW5nICsgMC41KSAqIHN6LCBiLnkgLSBNYXRoLnNpbihhbmcgKyAwLjUpICogc3opO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0h1YmJsZVxuICAgICAgICAgID8gYHJnYmEoMjAzLCAyMjYsIDI1NSwgJHswLjQ1ICogYmFzZUFscGhhfSlgXG4gICAgICAgICAgOiBzbC5iYXNpbiA9PT0gJ2xhbmlha2VhJ1xuICAgICAgICAgID8gYHJnYmEoMjU1LCAyMjgsIDE0OCwgJHswLjU4ICogYmFzZUFscGhhfSlgXG4gICAgICAgICAgOiBgcmdiYSgxMjIsIDIyNSwgMjU1LCAkezAuNTIgKiBiYXNlQWxwaGF9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGlzSHViYmxlRG9taW5hbnQgPSBzdGF0ZS5odWJibGVGYWN0b3IgPiAwLjU1O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0YXRlLnBhcnRpY2xlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHN0YXRlLnBhcnRpY2xlc1tpXTtcbiAgICAgIGNvbnN0IGxpZmVSYXRpbyA9IHAuYWdlIC8gcC5tYXhBZ2U7XG4gICAgICBjb25zdCBmYWRlID1cbiAgICAgICAgbGlmZVJhdGlvIDwgMC4xNVxuICAgICAgICAgID8gbGlmZVJhdGlvIC8gMC4xNVxuICAgICAgICAgIDogbGlmZVJhdGlvID4gMC44XG4gICAgICAgICAgPyAoMSAtIGxpZmVSYXRpbykgLyAwLjJcbiAgICAgICAgICA6IDE7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIGZhZGUgKiBwLmJyaWdodG5lc3MpO1xuICAgICAgaWYgKGFscGhhIDw9IDAuMDIpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBzcCA9IHRoaXMud29ybGRUb1NjcmVlbihwKTtcbiAgICAgIGNvbnN0IHByZXYgPSB0aGlzLndvcmxkVG9TY3JlZW4oeyB4OiBwLnByZXZYLCB5OiBwLnByZXZZIH0pO1xuXG4gICAgICAvLyBTdHJldGNoIHRhaWwgc2xpZ2h0bHkgYWxvbmcgdmVsb2NpdHkgZGlyZWN0aW9uIGZvciBjb21ldC1saWtlIGdhbGF4eSBtb3Rpb25cbiAgICAgIGNvbnN0IHR4ID0gc3AueCAtIChzcC54IC0gcHJldi54KSAqIDMuODtcbiAgICAgIGNvbnN0IHR5ID0gc3AueSAtIChzcC55IC0gcHJldi55KSAqIDMuODtcblxuICAgICAgaWYgKGlzSHViYmxlRG9taW5hbnQpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTkxLCAyMTksIDI1NCwgJHthbHBoYSAqIDAuNTV9KWA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMjQsIDI0MiwgMjU0LCAke2FscGhhICogMC44NX0pYDtcbiAgICAgIH0gZWxzZSBpZiAocC5iYXNpbiA9PT0gJ2xhbmlha2VhJykge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNDQsIDE2MiwgOTcsICR7YWxwaGEgKiAwLjY1fSlgO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCAyMzIsIDE2MywgJHthbHBoYSAqIDAuOTV9KWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg3NiwgMjAxLCAyNDAsICR7YWxwaGEgKiAwLjZ9KWA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxNjUsIDI0MywgMjUyLCAke2FscGhhICogMC45Mn0pYDtcbiAgICAgIH1cblxuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDEsIHAuc2l6ZSAqIDAuODUpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh0eCwgdHkpO1xuICAgICAgY3R4LmxpbmVUbyhzcC54LCBzcC55KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzcC54LCBzcC55LCBwLnNpemUgKiAwLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdOb2Rlc0FuZE1pbGt5V2F5KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBsZXZlbCA9IHN0YXRlLmZpZWxkLmxldmVsO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNjAwO1xuXG4gICAgZm9yIChjb25zdCBub2RlIG9mIGxldmVsLm5vZGVzKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMud29ybGRUb1NjcmVlbihub2RlKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMDkgKiBNYXRoLnNpbihzdGF0ZS50aW1lICogMi4yICsgbm9kZS54ICogNCk7XG5cbiAgICAgIGlmIChub2RlLmJhc2luID09PSAndm9pZCcpIHtcbiAgICAgICAgLy8gRGlwb2xlIFJlcGVsbGVyOiB2aW9sZXQgZGFzaGVkIGV4cGFuZGluZyB2b2lkIHJpbmdzXG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGZvciAobGV0IHIgPSAwOyByIDwgMzsgcisrKSB7XG4gICAgICAgICAgY29uc3QgcGhhc2UgPSAoc3RhdGUudGltZSAqIDAuNDUgKyByIC8gMykgJSAxO1xuICAgICAgICAgIGNvbnN0IHJhZCA9IDEwICsgcGhhc2UgKiAobm9kZS5yYWRpdXNWaXMgKiAxLjkpO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDE5MiwgMTMyLCAyNTIsICR7KDEgLSBwaGFzZSkgKiAwLjY1fSlgO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA1XSk7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMoc3AueCwgc3AueSwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMCwgMTAsIDM4LCAwLjg1KSc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhzcC54LCBzcC55LCAxMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2MwODRmYyc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGlzR29sZCA9IG5vZGUuYmFzaW4gPT09ICdsYW5pYWtlYSc7XG4gICAgICAgIGNvbnN0IGNvcmVDb2xvciA9IGlzR29sZCA/ICcjRkZGNENDJyA6ICcjRTBGN0ZGJztcbiAgICAgICAgY29uc3QgbWlkQ29sb3IgPSBpc0dvbGQgPyAncmdiYSgyNTUsIDIwOSwgMTAyLCAwLjU1KScgOiAncmdiYSg3NiwgMjAxLCAyNDAsIDAuNSknO1xuICAgICAgICBjb25zdCBvdXRlckNvbG9yID0gaXNHb2xkID8gJ3JnYmEoMjQ0LCAxNjIsIDk3LCAwKScgOiAncmdiYSg2NywgOTcsIDIzOCwgMCknO1xuXG4gICAgICAgIGNvbnN0IGdsb3dSID0gbm9kZS5yYWRpdXNWaXMgKiAxLjY1ICogcHVsc2U7XG4gICAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoc3AueCwgc3AueSwgMSwgc3AueCwgc3AueSwgZ2xvd1IpO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgwLCBjb3JlQ29sb3IpO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgwLjMyLCBtaWRDb2xvcik7XG4gICAgICAgIGcuYWRkQ29sb3JTdG9wKDEsIG91dGVyQ29sb3IpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHNwLngsIHNwLnksIGdsb3dSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgLy8gQ3Jpc3AgY2VudGVyIHN0YXIgZG90XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhzcC54LCBzcC55LCBNYXRoLm1heCgyLjYsIG5vZGUucmFkaXVzVmlzICogMC4xOCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cblxuICAgICAgLy8gT25seSBsYWJlbCBwcmltYXJ5IGxhbmRtYXJrcyAocmFkaXVzVmlzID49IDE4KSB0byBwcmV2ZW50IGNsdXR0ZXIgb24gc21hbGwgc2NyZWVuc1xuICAgICAgaWYgKCFzdGF0ZS5pc1RpdGxlU2NyZWVuICYmIG5vZGUucmFkaXVzVmlzID49IDE4KSB7XG4gICAgICAgIGNvbnN0IGFjY2VudCA9XG4gICAgICAgICAgbm9kZS5iYXNpbiA9PT0gJ2xhbmlha2VhJ1xuICAgICAgICAgICAgPyAnI0ZGRDE2NidcbiAgICAgICAgICAgIDogbm9kZS5iYXNpbiA9PT0gJ3BlcnNldXMnXG4gICAgICAgICAgICA/ICcjNENDOUYwJ1xuICAgICAgICAgICAgOiAnI0MwODRGQyc7XG4gICAgICAgIHRoaXMuZHJhd0xhYmVsUGlsbChcbiAgICAgICAgICBjdHgsXG4gICAgICAgICAgc3AueCxcbiAgICAgICAgICBzcC55ICsgbm9kZS5yYWRpdXNWaXMgKyAoY29tcGFjdCA/IDE0IDogMTgpLFxuICAgICAgICAgIG5vZGUubGFiZWwsXG4gICAgICAgICAgY29tcGFjdCA/IHVuZGVmaW5lZCA6IG5vZGUuc3VibGFiZWwsXG4gICAgICAgICAgYWNjZW50XG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTWlsa3kgV2F5IG1hcmtlciArIGxpdmUgdmVsb2NpdHkgdmVjdG9yIGFycm93XG4gICAgY29uc3QgbXcgPSB0aGlzLndvcmxkVG9TY3JlZW4obGV2ZWwubWlsa3lXYXkpO1xuICAgIGNvbnN0IG13VmVsID0gY29tcHV0ZURpc3BsYXlWZWxvY2l0eShcbiAgICAgIGxldmVsLFxuICAgICAgbGV2ZWwubWlsa3lXYXkueCxcbiAgICAgIGxldmVsLm1pbGt5V2F5LnksXG4gICAgICBzdGF0ZS5odWJibGVGYWN0b3JcbiAgICApO1xuICAgIGNvbnN0IG13U3BlZWQgPSB2ZWxvY2l0eVRvS21TKG13VmVsLngsIG13VmVsLnkpO1xuICAgIGNvbnN0IG1hZyA9IE1hdGguaHlwb3QobXdWZWwueCwgbXdWZWwueSk7XG5cbiAgICBpZiAobWFnID4gMWUtNCAmJiAhc3RhdGUuaXNUaXRsZVNjcmVlbikge1xuICAgICAgY29uc3QgYXJyb3dMZW4gPSAyODtcbiAgICAgIGNvbnN0IGF4ID0gbXcueCArIChtd1ZlbC54IC8gbWFnKSAqIGFycm93TGVuO1xuICAgICAgY29uc3QgYXkgPSBtdy55ICsgKG13VmVsLnkgLyBtYWcpICogYXJyb3dMZW47XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLmF0YW4yKGF5IC0gbXcueSwgYXggLSBtdy54KTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhtdy54LCBtdy55KTtcbiAgICAgIGN0eC5saW5lVG8oYXgsIGF5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYXgsIGF5KTtcbiAgICAgIGN0eC5saW5lVG8oYXggLSBNYXRoLmNvcyhhbmcgLSAwLjQ1KSAqIDcsIGF5IC0gTWF0aC5zaW4oYW5nIC0gMC40NSkgKiA3KTtcbiAgICAgIGN0eC5saW5lVG8oYXggLSBNYXRoLmNvcyhhbmcgKyAwLjQ1KSAqIDcsIGF5IC0gTWF0aC5zaW4oYW5nICsgMC40NSkgKiA3KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIE1pbGt5IFdheSBiZWFjb24gcmluZ1xuICAgIGNvbnN0IG13UHVsc2UgPSAxICsgMC4xNCAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiAzLjEpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC44NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMobXcueCwgbXcueSwgNy41ICogbXdQdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkJFQic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMobXcueCwgbXcueSwgMy42LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgaWYgKCFzdGF0ZS5pc1RpdGxlU2NyZWVuKSB7XG4gICAgICBjb25zdCBzcGVlZExhYmVsID1cbiAgICAgICAgc3RhdGUuaHViYmxlRmFjdG9yID4gMC41ID8gJ0h1YmJsZSBGbG93IEFjdGl2ZScgOiBgfiR7bXdTcGVlZH0ga20vc2A7XG4gICAgICB0aGlzLmRyYXdMYWJlbFBpbGwoXG4gICAgICAgIGN0eCxcbiAgICAgICAgbXcueCxcbiAgICAgICAgbXcueSAtIDIyLFxuICAgICAgICAnTWlsa3kgV2F5JyxcbiAgICAgICAgY29tcGFjdCA/IHVuZGVmaW5lZCA6IHNwZWVkTGFiZWwsXG4gICAgICAgICcjRkZGRkZGJ1xuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdMYWJlbFBpbGwoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB0aXRsZTogc3RyaW5nLFxuICAgIHN1YnRpdGxlOiBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgYWNjZW50Q29sb3I6IHN0cmluZ1xuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGNvbnN0IHRpdGxlVyA9IGN0eC5tZWFzdXJlVGV4dCh0aXRsZSkud2lkdGg7XG4gICAgbGV0IHN1YlcgPSAwO1xuICAgIGlmIChzdWJ0aXRsZSkge1xuICAgICAgY3R4LmZvbnQgPSAnNDAwIDEwLjVweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIHN1YlcgPSBjdHgubWVhc3VyZVRleHQoc3VidGl0bGUpLndpZHRoO1xuICAgIH1cblxuICAgIGNvbnN0IHBhZFggPSA5O1xuICAgIGNvbnN0IGJveFcgPSBNYXRoLm1heCh0aXRsZVcsIHN1YlcpICsgcGFkWCAqIDI7XG4gICAgY29uc3QgYm94SCA9IHN1YnRpdGxlID8gMzEgOiAyMDtcblxuICAgIC8vIENsYW1wIGluc2lkZSB2aWV3cG9ydCBob3Jpem9udGFsbHlcbiAgICBjb25zdCBjbGFtcGVkWCA9IE1hdGgubWF4KGJveFcgLyAyICsgMTAsIE1hdGgubWluKHRoaXMud2lkdGggLSBib3hXIC8gMiAtIDEwLCB4KSk7XG4gICAgY29uc3QgYnggPSBjbGFtcGVkWCAtIGJveFcgLyAyO1xuICAgIGNvbnN0IGJ5ID0geSAtIGJveEggLyAyO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDYsIDksIDIwLCAwLjgyKSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYWNjZW50Q29sb3I7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMC45MjtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KGJ4LCBieSwgYm94VywgYm94SCwgNik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjQ1O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFN0eWxlID0gYWNjZW50Q29sb3I7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxUZXh0KHRpdGxlLCBjbGFtcGVkWCwgc3VidGl0bGUgPyBieSArIDEwLjUgOiBieSArIGJveEggKiAwLjUgKyAwLjUpO1xuXG4gICAgaWYgKHN1YnRpdGxlKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjI2LCAyMzIsIDI0MCwgMC44NSknO1xuICAgICAgY3R4LmZvbnQgPSAnNDAwIDEwLjVweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsVGV4dChzdWJ0aXRsZSwgY2xhbXBlZFgsIGJ5ICsgMjIuNSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdNaXNzZWRIaW50cyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBtaXNzZWRQb2ludHM6IFZlYzJbXSxcbiAgICB0aW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcHVsc2UgPSAwLjQ1ICsgMC40NSAqIE1hdGguc2luKHRpbWUgKiA0LjIpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtaXNzZWRQb2ludHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy53b3JsZFRvU2NyZWVuKG1pc3NlZFBvaW50c1tpXSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMTE0LCAyMzksIDIyMSwgJHswLjU1ICogcHVsc2V9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHNwLngsIHNwLnksIDQuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BsYXllclN0cm9rZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGFsbFN0cm9rZXMgPSBzdGF0ZS5hY3RpdmVTdHJva2VcbiAgICAgID8gWy4uLnN0YXRlLnN0cm9rZXMsIHN0YXRlLmFjdGl2ZVN0cm9rZV1cbiAgICAgIDogc3RhdGUuc3Ryb2tlcztcbiAgICBpZiAoYWxsU3Ryb2tlcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGNvbnN0IG1hc2sgPSBzdGF0ZS52YWxpZGF0aW9uPy5tYXRjaGVkU3Ryb2tlTWFzaztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG5cbiAgICBmb3IgKGxldCBzSWR4ID0gMDsgc0lkeCA8IGFsbFN0cm9rZXMubGVuZ3RoOyBzSWR4KyspIHtcbiAgICAgIGNvbnN0IHN0cm9rZSA9IGFsbFN0cm9rZXNbc0lkeF07XG4gICAgICBjb25zdCBwdHMgPSBzdHJva2UucG9pbnRzO1xuICAgICAgaWYgKHB0cy5sZW5ndGggPCAyKSBjb250aW51ZTtcblxuICAgICAgY29uc3Qgc3Ryb2tlTWFzayA9IG1hc2sgJiYgc0lkeCA8IG1hc2subGVuZ3RoID8gbWFza1tzSWR4XSA6IG51bGw7XG5cbiAgICAgIC8vIE91dGVyIGx1bWlub3VzIGF1cmFcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IHAwID0gdGhpcy53b3JsZFRvU2NyZWVuKHB0c1swXSk7XG4gICAgICBjdHgubW92ZVRvKHAwLngsIHAwLnkpO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgcGkgPSB0aGlzLndvcmxkVG9TY3JlZW4ocHRzW2ldKTtcbiAgICAgICAgY3R4LmxpbmVUbyhwaS54LCBwaS55KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDExNCwgMjM5LCAyMjEsIDAuMjQpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxMDtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gU2VnbWVudC1jb2xvcmVkIGZlZWRiYWNrIHdoZW4gdmFsaWRhdGVkLCBvciBsdW1pbm91cyBnb2xkLWVtZXJhbGQgZHVyaW5nIGRyYXdpbmdcbiAgICAgIGlmIChzdHJva2VNYXNrKSB7XG4gICAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgYSA9IHRoaXMud29ybGRUb1NjcmVlbihwdHNbaSAtIDFdKTtcbiAgICAgICAgICBjb25zdCBiID0gdGhpcy53b3JsZFRvU2NyZWVuKHB0c1tpXSk7XG4gICAgICAgICAgY29uc3Qgb2sgPSBzdHJva2VNYXNrW2ldIHx8IHN0cm9rZU1hc2tbaSAtIDFdO1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICAgICAgICBjdHgubGluZVRvKGIueCwgYi55KTtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBvayA/ICcjNEFERTgwJyA6ICcjRkI3MTg1JztcbiAgICAgICAgICBjdHgubGluZVdpZHRoID0gMy42O1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM3MkVGREQnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMy44O1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENyaXNwIGx1bWlub3VzIGRhc2hlZCByaWRnZSBjb3JlXG4gICAgICBjdHguc2V0TGluZURhc2goWzgsIDZdKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRkZGRkZGJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdWYWxpZGF0aW9uUHVsc2UoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHByb2dyZXNzID0gMSAtIHN0YXRlLnZhbGlkYXRpb25GbGFzaDtcbiAgICBjb25zdCBzd2VlcFggPSBwcm9ncmVzcyAqIHRoaXMud2lkdGg7XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChzd2VlcFggLSA4MCwgMCwgc3dlZXBYICsgMjAsIDApO1xuICAgIGNvbnN0IHBhc3NlZCA9IHN0YXRlLnZhbGlkYXRpb24/LnBhc3NlZDtcbiAgICBjb25zdCByZ2IgPSBwYXNzZWQgPyAnNzQsIDIyMiwgMTI4JyA6ICcyNTUsIDIwOSwgMTAyJztcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgke3JnYn0sIDApYCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC43NSwgYHJnYmEoJHtyZ2J9LCAkezAuMjggKiBzdGF0ZS52YWxpZGF0aW9uRmxhc2h9KWApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKCR7cmdifSwgMClgKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VG9vbE92ZXJsYXkoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGlmIChzdGF0ZS50b29sID09PSAnZXJhc2UnICYmIHN0YXRlLnBvaW50ZXJXb3JsZCkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLndvcmxkVG9TY3JlZW4oc3RhdGUucG9pbnRlcldvcmxkKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDExMywgMTMzLCAwLjg1KSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC4xMiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3AueCwgc3AueSwgMjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS50b29sID09PSAncHJvYmUnICYmIHN0YXRlLnByb2JlUmVhZGluZykge1xuICAgICAgY29uc3QgcHIgPSBzdGF0ZS5wcm9iZVJlYWRpbmc7XG4gICAgICBjb25zdCBzcCA9IHRoaXMud29ybGRUb1NjcmVlbihwci53b3JsZFBvcyk7XG4gICAgICBjb25zdCBtYWcgPSBNYXRoLmh5cG90KHByLnZ4LCBwci52eSk7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAvLyBSZXRpY2xlIHJpbmdzXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzcyRUZERCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzcC54LCBzcC55LCAxMywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHNwLnggLSAxOSwgc3AueSk7XG4gICAgICBjdHgubGluZVRvKHNwLnggLSA5LCBzcC55KTtcbiAgICAgIGN0eC5tb3ZlVG8oc3AueCArIDksIHNwLnkpO1xuICAgICAgY3R4LmxpbmVUbyhzcC54ICsgMTksIHNwLnkpO1xuICAgICAgY3R4Lm1vdmVUbyhzcC54LCBzcC55IC0gMTkpO1xuICAgICAgY3R4LmxpbmVUbyhzcC54LCBzcC55IC0gOSk7XG4gICAgICBjdHgubW92ZVRvKHNwLngsIHNwLnkgKyA5KTtcbiAgICAgIGN0eC5saW5lVG8oc3AueCwgc3AueSArIDE5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gTG9jYWwgdmVsb2NpdHkgdmVjdG9yIGFycm93XG4gICAgICBpZiAobWFnID4gMWUtNCkge1xuICAgICAgICBjb25zdCBsZW4gPSBNYXRoLm1pbig1NCwgTWF0aC5tYXgoMjAsIHByLnNwZWVkS21TICogMC4wNTUpKTtcbiAgICAgICAgY29uc3QgYXggPSBzcC54ICsgKHByLnZ4IC8gbWFnKSAqIGxlbjtcbiAgICAgICAgY29uc3QgYXkgPSBzcC55ICsgKHByLnZ5IC8gbWFnKSAqIGxlbjtcbiAgICAgICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMihheSAtIHNwLnksIGF4IC0gc3AueCk7XG4gICAgICAgIGNvbnN0IHZlY0NvbG9yID0gcHIuaHViYmxlQWN0aXZlXG4gICAgICAgICAgPyAnI0JBRTZGRCdcbiAgICAgICAgICA6IHByLmJhc2luID09PSAnbGFuaWFrZWEnXG4gICAgICAgICAgPyAnI0ZGRDE2NidcbiAgICAgICAgICA6ICcjNENDOUYwJztcblxuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSB2ZWNDb2xvcjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHNwLngsIHNwLnkpO1xuICAgICAgICBjdHgubGluZVRvKGF4LCBheSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID0gdmVjQ29sb3I7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhheCwgYXkpO1xuICAgICAgICBjdHgubGluZVRvKGF4IC0gTWF0aC5jb3MoYW5nIC0gMC40NSkgKiA4LCBheSAtIE1hdGguc2luKGFuZyAtIDAuNDUpICogOCk7XG4gICAgICAgIGN0eC5saW5lVG8oYXggLSBNYXRoLmNvcyhhbmcgKyAwLjQ1KSAqIDgsIGF5IC0gTWF0aC5zaW4oYW5nICsgMC40NSkgKiA4KTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBUZWxlbWV0cnkgcmVhZG91dCBib3hcbiAgICAgIGNvbnN0IGJveFcgPSAxNjQ7XG4gICAgICBjb25zdCBib3hIID0gNTQ7XG4gICAgICBjb25zdCBieCA9IE1hdGgubWF4KDEyLCBNYXRoLm1pbih0aGlzLndpZHRoIC0gYm94VyAtIDEyLCBzcC54ICsgMjIpKTtcbiAgICAgIGNvbnN0IGJ5ID0gTWF0aC5tYXgoNzAsIE1hdGgubWluKHRoaXMuaGVpZ2h0IC0gYm94SCAtIDg2LCBzcC55IC0gYm94SCAvIDIpKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDYsIDEwLCAyMiwgMC45MiknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTE0LCAyMzksIDIyMSwgMC41NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QoYngsIGJ5LCBib3hXLCBib3hILCA4KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDE0cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFRleHQoYCR7cHIuc3BlZWRLbVN9IGttL3MgIFx1MjAyMiAgJHtwci5hbmdsZURlZ31cdTAwQjBgLCBieCArIDEwLCBieSArIDkpO1xuXG4gICAgICBjb25zdCBiYXNpblRleHQgPSBwci5odWJibGVBY3RpdmVcbiAgICAgICAgPyAnSFVCQkxFIEZMT1cgQUNUSVZFJ1xuICAgICAgICA6IHByLmJhc2luID09PSAnbGFuaWFrZWEnXG4gICAgICAgID8gJ0xBTklBS0VBIEJBU0lOIChHT0xEKSdcbiAgICAgICAgOiAnUEVSU0VVUy1QSVNDRVMgKENZQU4pJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwci5odWJibGVBY3RpdmVcbiAgICAgICAgPyAnI0JBRTZGRCdcbiAgICAgICAgOiBwci5iYXNpbiA9PT0gJ2xhbmlha2VhJ1xuICAgICAgICA/ICcjRkZEMTY2J1xuICAgICAgICA6ICcjNENDOUYwJztcbiAgICAgIGN0eC5mb250ID0gJzYwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxUZXh0KGJhc2luVGV4dCwgYnggKyAxMCwgYnkgKyAzMSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEdMT1NTQVJZX0VOVFJJRVMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9nbG9zc2FyeSc7XG5pbXBvcnQgeyBHbG9zc2FyeUVudHJ5LCBMZXZlbENvbmZpZywgVG9vbE1vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0VG9vbDogKHRvb2w6IFRvb2xNb2RlKSA9PiB2b2lkO1xuICBvblRvZ2dsZUh1YmJsZTogKCkgPT4gdm9pZDtcbiAgb25DbGVhcjogKCkgPT4gdm9pZDtcbiAgb25WYWxpZGF0ZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvbk5leHRUdXRvcmlhbDogKCkgPT4gdm9pZDtcbiAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uTmV4dFNlY3RvcjogKCkgPT4gdm9pZDtcbiAgb25TdGF5SW5TZWN0b3I6ICgpID0+IHZvaWQ7XG4gIG9uUG9wdXBPcGVuZWQ/OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgQ29zbW9ncmFwaHlVSSB7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB1aVJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNlY3RvckNvZGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNlY3Rvck5hbWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNlY3RvclN1YjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQWNjVmFsdWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEFjY0ZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEFjY1RhcmdldDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3Nhcnk6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blRvb2xEcmF3OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Ub29sRXJhc2U6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blRvb2xQcm9iZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuSHViYmxlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBkb2NrU2VwSHViYmxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbGVhcjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVmFsaWRhdGU6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0Qm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0SGludDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0TmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0U2tpcDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGNvbmNlcHRNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdFRhZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0U3VtbWFyeTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdEFuYWxvZ3k6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRSZWFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db25jZXB0Q2xvc2U6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2xvc3NhcnlMaXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeUNsb3NlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNvbXBsZXRlTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbXBsZXRlVGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21wbGV0ZVRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21wbGV0ZVNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21wbGV0ZUZhY3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkNvbXBsZXRlTmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29tcGxldGVTdGF5OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNhbGxiYWNrczogVUlDYWxsYmFja3M7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLmVsKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy51aVJvb3QgPSB0aGlzLmVsKCd1aS1yb290Jyk7XG4gICAgdGhpcy5odWRTZWN0b3JDb2RlID0gdGhpcy5lbCgnaHVkLXNlY3Rvci1jb2RlJyk7XG4gICAgdGhpcy5odWRTZWN0b3JOYW1lID0gdGhpcy5lbCgnaHVkLXNlY3Rvci1uYW1lJyk7XG4gICAgdGhpcy5odWRTZWN0b3JTdWIgPSB0aGlzLmVsKCdodWQtc2VjdG9yLXN1YicpO1xuICAgIHRoaXMuaHVkQWNjVmFsdWUgPSB0aGlzLmVsKCdodWQtYWNjLXZhbHVlJyk7XG4gICAgdGhpcy5odWRBY2NGaWxsID0gdGhpcy5lbCgnaHVkLWFjYy1maWxsJyk7XG4gICAgdGhpcy5odWRBY2NUYXJnZXQgPSB0aGlzLmVsKCdodWQtYWNjLXRhcmdldCcpO1xuXG4gICAgdGhpcy5idG5TdGFydCA9IHRoaXMuZWwoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuR2xvc3NhcnkgPSB0aGlzLmVsKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSB0aGlzLmVsKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuVG9vbERyYXcgPSB0aGlzLmVsKCdidG4tdG9vbC1kcmF3JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5Ub29sRXJhc2UgPSB0aGlzLmVsKCdidG4tdG9vbC1lcmFzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuVG9vbFByb2JlID0gdGhpcy5lbCgnYnRuLXRvb2wtcHJvYmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkh1YmJsZSA9IHRoaXMuZWwoJ2J0bi1odWJibGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmRvY2tTZXBIdWJibGUgPSB0aGlzLmVsKCdkb2NrLXNlcC1odWJibGUnKTtcbiAgICB0aGlzLmJ0bkNsZWFyID0gdGhpcy5lbCgnYnRuLWNsZWFyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5WYWxpZGF0ZSA9IHRoaXMuZWwoJ2J0bi12YWxpZGF0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy50dXRvcmlhbEJhbm5lciA9IHRoaXMuZWwoJ3R1dG9yaWFsLWJhbm5lcicpO1xuICAgIHRoaXMudHV0QmFkZ2UgPSB0aGlzLmVsKCd0dXQtYmFkZ2UnKTtcbiAgICB0aGlzLnR1dFRpdGxlID0gdGhpcy5lbCgndHV0LXRpdGxlJyk7XG4gICAgdGhpcy50dXRCb2R5ID0gdGhpcy5lbCgndHV0LWJvZHknKTtcbiAgICB0aGlzLnR1dEhpbnQgPSB0aGlzLmVsKCd0dXQtaGludCcpO1xuICAgIHRoaXMuYnRuVHV0TmV4dCA9IHRoaXMuZWwoJ2J0bi10dXQtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuVHV0U2tpcCA9IHRoaXMuZWwoJ2J0bi10dXQtc2tpcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5mZWVkYmFja1RvYXN0ID0gdGhpcy5lbCgnZmVlZGJhY2stdG9hc3QnKTtcblxuICAgIHRoaXMuY29uY2VwdE1vZGFsID0gdGhpcy5lbCgnY29uY2VwdC1tb2RhbCcpO1xuICAgIHRoaXMuY29uY2VwdFRhZyA9IHRoaXMuZWwoJ2NvbmNlcHQtdGFnJyk7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUgPSB0aGlzLmVsKCdjb25jZXB0LXRpdGxlJyk7XG4gICAgdGhpcy5jb25jZXB0U3VtbWFyeSA9IHRoaXMuZWwoJ2NvbmNlcHQtc3VtbWFyeScpO1xuICAgIHRoaXMuY29uY2VwdEFuYWxvZ3kgPSB0aGlzLmVsKCdjb25jZXB0LWFuYWxvZ3knKTtcbiAgICB0aGlzLmNvbmNlcHRSZWFsID0gdGhpcy5lbCgnY29uY2VwdC1yZWFsJyk7XG4gICAgdGhpcy5idG5Db25jZXB0Q2xvc2UgPSB0aGlzLmVsKCdidG4tY29uY2VwdC1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsID0gdGhpcy5lbCgnZ2xvc3NhcnktbW9kYWwnKTtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdCA9IHRoaXMuZWwoJ2dsb3NzYXJ5LWxpc3QnKTtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5Q2xvc2UgPSB0aGlzLmVsKCdidG4tZ2xvc3NhcnktY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuY29tcGxldGVNb2RhbCA9IHRoaXMuZWwoJ2NvbXBsZXRlLW1vZGFsJyk7XG4gICAgdGhpcy5jb21wbGV0ZVRhZyA9IHRoaXMuZWwoJ2NvbXBsZXRlLXRhZycpO1xuICAgIHRoaXMuY29tcGxldGVUaXRsZSA9IHRoaXMuZWwoJ2NvbXBsZXRlLXRpdGxlJyk7XG4gICAgdGhpcy5jb21wbGV0ZVNjb3JlID0gdGhpcy5lbCgnY29tcGxldGUtc2NvcmUnKTtcbiAgICB0aGlzLmNvbXBsZXRlRmFjdCA9IHRoaXMuZWwoJ2NvbXBsZXRlLWZhY3QnKTtcbiAgICB0aGlzLmJ0bkNvbXBsZXRlTmV4dCA9IHRoaXMuZWwoJ2J0bi1jb21wbGV0ZS1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5Db21wbGV0ZVN0YXkgPSB0aGlzLmVsKCdidG4tY29tcGxldGUtc3RheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGVsKGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIW5vZGUpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyByZXF1aXJlZCBVSSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBub2RlO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuVG9vbERyYXcuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdFRvb2woJ2RyYXcnKSk7XG4gICAgdGhpcy5idG5Ub29sRXJhc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdFRvb2woJ2VyYXNlJykpO1xuICAgIHRoaXMuYnRuVG9vbFByb2JlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25TZWxlY3RUb29sKCdwcm9iZScpKTtcbiAgICB0aGlzLmJ0bkh1YmJsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlSHViYmxlKCkpO1xuICAgIHRoaXMuYnRuQ2xlYXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vbkNsZWFyKCkpO1xuICAgIHRoaXMuYnRuVmFsaWRhdGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblZhbGlkYXRlKCkpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpKTtcblxuICAgIHRoaXMuYnRuVHV0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uTmV4dFR1dG9yaWFsKCkpO1xuICAgIHRoaXMuYnRuVHV0U2tpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU2tpcFR1dG9yaWFsKCkpO1xuXG4gICAgdGhpcy5idG5Db25jZXB0Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhpZGVDb25jZXB0UG9wdXAoKSk7XG4gICAgdGhpcy5idG5HbG9zc2FyeUNsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oaWRlR2xvc3NhcnkoKSk7XG4gICAgdGhpcy5idG5Db21wbGV0ZU5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVDb21wbGV0ZU1vZGFsKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbk5leHRTZWN0b3IoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bkNvbXBsZXRlU3RheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGlkZUNvbXBsZXRlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RheUluU2VjdG9yKCk7XG4gICAgfSk7XG5cbiAgICAvLyBDbG9zZSBnbG9zc2FyeS9jb25jZXB0IG9uIGJhY2tkcm9wIGNsaWNrXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5nbG9zc2FyeU1vZGFsKSB0aGlzLmhpZGVHbG9zc2FyeSgpO1xuICAgIH0pO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5jb25jZXB0TW9kYWwpIHRoaXMuaGlkZUNvbmNlcHRQb3B1cCgpO1xuICAgIH0pO1xuICB9XG5cbiAgYmluZEdsb3NzYXJ5QnV0dG9uKG9uT3BlbjogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBvbk9wZW4pO1xuICB9XG5cbiAgc2hvd1RpdGxlU2NyZWVuKHNob3c6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvdyk7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2hvdyk7XG4gIH1cblxuICB1cGRhdGVMZXZlbEhlYWRlcihsZXZlbDogTGV2ZWxDb25maWcpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFNlY3RvckNvZGUudGV4dENvbnRlbnQgPSBsZXZlbC5jb2RlO1xuICAgIHRoaXMuaHVkU2VjdG9yTmFtZS50ZXh0Q29udGVudCA9IGxldmVsLm5hbWU7XG4gICAgdGhpcy5odWRTZWN0b3JTdWIudGV4dENvbnRlbnQgPSBsZXZlbC5zdWJ0aXRsZTtcbiAgICB0aGlzLmh1ZEFjY1RhcmdldC5zdHlsZS5sZWZ0ID0gYCR7bGV2ZWwudGFyZ2V0QWNjdXJhY3l9JWA7XG5cbiAgICB0aGlzLmJ0blRvb2xQcm9iZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhbGV2ZWwucHJvYmVVbmxvY2tlZCk7XG4gICAgdGhpcy5idG5IdWJibGUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWxldmVsLmh1YmJsZVVubG9ja2VkKTtcbiAgICB0aGlzLmRvY2tTZXBIdWJibGUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWxldmVsLmh1YmJsZVVubG9ja2VkKTtcbiAgfVxuXG4gIHVwZGF0ZUFjY3VyYWN5KGFjY3VyYWN5OiBudW1iZXIsIHRhcmdldDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5odWRBY2NWYWx1ZS50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5fSUgLyAke3RhcmdldH0lYDtcbiAgICB0aGlzLmh1ZEFjY0ZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIGFjY3VyYWN5KSl9JWA7XG4gICAgdGhpcy5odWRBY2NWYWx1ZS5zdHlsZS5jb2xvciA9IGFjY3VyYWN5ID49IHRhcmdldCA/ICcjNEFERTgwJyA6ICcjNzJFRkREJztcbiAgfVxuXG4gIHVwZGF0ZVRvb2xTZWxlY3Rpb24odG9vbDogVG9vbE1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blRvb2xEcmF3LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRvb2wgPT09ICdkcmF3Jyk7XG4gICAgdGhpcy5idG5Ub29sRXJhc2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdG9vbCA9PT0gJ2VyYXNlJyk7XG4gICAgdGhpcy5idG5Ub29sUHJvYmUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdG9vbCA9PT0gJ3Byb2JlJyk7XG4gIH1cblxuICB1cGRhdGVIdWJibGVCdXR0b24oc3VidHJhY3RlZDogYm9vbGVhbiwgdW5sb2NrZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5idG5IdWJibGUudGV4dENvbnRlbnQgPSBzdWJ0cmFjdGVkXG4gICAgICA/ICdIdWJibGUgU3VidHJhY3RlZDogT04nXG4gICAgICA6ICdTdWJ0cmFjdCBIdWJibGUgRmxvdyc7XG4gICAgdGhpcy5idG5IdWJibGUuY2xhc3NMaXN0LnRvZ2dsZSgnaHViYmxlLW9uJywgc3VidHJhY3RlZCk7XG4gICAgdGhpcy5idG5IdWJibGUuY2xhc3NMaXN0LnRvZ2dsZSgnaHViYmxlLXdhcm4nLCAhc3VidHJhY3RlZCk7XG4gIH1cblxuICB1cGRhdGVNdXRlQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU291bmQ6IE9mZicgOiAnU291bmQ6IE9uJztcbiAgfVxuXG4gIHVwZGF0ZVR1dG9yaWFsKGFjdGl2ZTogYm9vbGVhbiwgc3RlcEluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIWFjdGl2ZSB8fCBzdGVwSW5kZXggPCAwIHx8IHN0ZXBJbmRleCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0blZhbGlkYXRlLmNsYXNzTGlzdC5yZW1vdmUoJ2h1YmJsZS13YXJuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3N0ZXBJbmRleF07XG4gICAgY29uc3QgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dEJhZGdlLnRleHRDb250ZW50ID0gc3RlcC5iYWRnZTtcbiAgICB0aGlzLnR1dFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLnR1dEJvZHkudGV4dENvbnRlbnQgPSBpc1RvdWNoXG4gICAgICA/IHN0ZXAuYm9keS5yZXBsYWNlKCdDbGljayBhbmQgZHJhZyAob3IgdG91Y2ggYW5kIGRyYWcpJywgJ1RvdWNoIGFuZCBkcmFnJylcbiAgICAgIDogc3RlcC5ib2R5O1xuICAgIHRoaXMudHV0SGludC50ZXh0Q29udGVudCA9IHN0ZXAuYWN0aW9uSGludDtcblxuICAgIHRoaXMuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9XG4gICAgICBzdGVwSW5kZXggPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEgPyAnR290IEl0JyA6ICdOZXh0IFN0ZXAnO1xuICAgIHRoaXMuYnRuVmFsaWRhdGUuY2xhc3NMaXN0LnRvZ2dsZSgnaHViYmxlLXdhcm4nLCBzdGVwLmhpZ2hsaWdodEVsZW1lbnQgPT09ICdidG4tdmFsaWRhdGUnKTtcbiAgfVxuXG4gIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcsIGR1cmF0aW9uTXMgPSA0NDAwKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBudWxsO1xuICAgIH0sIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgaGlkZVRvYXN0KCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dDb25jZXB0UG9wdXAoZW50cnk6IEdsb3NzYXJ5RW50cnkpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRUYWcudGV4dENvbnRlbnQgPSBgTkVXIENPTkNFUFQgXHUyMDIyICR7ZW50cnkuc2hvcnRUYWd9YDtcbiAgICB0aGlzLmNvbmNlcHRUYWcuY2xhc3NOYW1lID0gYG1vZGFsLXRhZyAke2VudHJ5LmFjY2VudH1gO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gZW50cnkudGVybTtcbiAgICB0aGlzLmNvbmNlcHRTdW1tYXJ5LnRleHRDb250ZW50ID0gZW50cnkuc3VtbWFyeTtcbiAgICB0aGlzLmNvbmNlcHRBbmFsb2d5LnRleHRDb250ZW50ID0gZW50cnkuYW5hbG9neTtcbiAgICB0aGlzLmNvbmNlcHRSZWFsLnRleHRDb250ZW50ID0gZW50cnkucmVhbFdvcmxkO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uUG9wdXBPcGVuZWQ/LigpO1xuICB9XG5cbiAgaGlkZUNvbmNlcHRQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dHbG9zc2FyeSh1bmxvY2tlZElkczogU2V0PHN0cmluZz4pOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIEdMT1NTQVJZX0VOVFJJRVMpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gdW5sb2NrZWRJZHMuaGFzKGVudHJ5LmlkKTtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gYGdsb3NzYXJ5LWl0ZW0ke3VubG9ja2VkID8gJycgOiAnIGxvY2tlZCd9YDtcblxuICAgICAgY29uc3QgaGVhZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaGVhZC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbS1oZWFkJztcblxuICAgICAgY29uc3QgdGVybUVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgdGVybUVsLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS10ZXJtJztcbiAgICAgIHRlcm1FbC50ZXh0Q29udGVudCA9IGVudHJ5LnRlcm07XG5cbiAgICAgIGNvbnN0IGNoaXBFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGNoaXBFbC5jbGFzc05hbWUgPSBgZ2xvc3NhcnktY2hpcCAke2VudHJ5LmFjY2VudH1gO1xuICAgICAgY2hpcEVsLnRleHRDb250ZW50ID0gdW5sb2NrZWRcbiAgICAgICAgPyBlbnRyeS5zaG9ydFRhZ1xuICAgICAgICA6IGBVbmxvY2tzIGluIFNlY3RvciAwJHtlbnRyeS51bmxvY2tTZWN0b3J9YDtcblxuICAgICAgaGVhZC5hcHBlbmRDaGlsZCh0ZXJtRWwpO1xuICAgICAgaGVhZC5hcHBlbmRDaGlsZChjaGlwRWwpO1xuICAgICAgaXRlbS5hcHBlbmRDaGlsZChoZWFkKTtcblxuICAgICAgaWYgKHVubG9ja2VkKSB7XG4gICAgICAgIGNvbnN0IGRlc2MgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICAgIGRlc2MuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWRlc2MnO1xuICAgICAgICBkZXNjLnRleHRDb250ZW50ID0gZW50cnkuc3VtbWFyeTtcbiAgICAgICAgY29uc3QgYW5hID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xuICAgICAgICBhbmEuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWFuYWxvZ3knO1xuICAgICAgICBhbmEudGV4dENvbnRlbnQgPSBgQW5hbG9neTogJHtlbnRyeS5hbmFsb2d5fWA7XG4gICAgICAgIGl0ZW0uYXBwZW5kQ2hpbGQoZGVzYyk7XG4gICAgICAgIGl0ZW0uYXBwZW5kQ2hpbGQoYW5hKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGxvY2tlZFAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICAgIGxvY2tlZFAuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWRlc2MnO1xuICAgICAgICBsb2NrZWRQLnRleHRDb250ZW50ID0gJ0NvbnRpbnVlIG1hcHBpbmcgY29zbWljIHNlY3RvcnMgdG8gdW5sb2NrIHRoaXMgY29zbW9ncmFwaHkgZmllbGQgZW50cnkuJztcbiAgICAgICAgaXRlbS5hcHBlbmRDaGlsZChsb2NrZWRQKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dDb21wbGV0ZU1vZGFsKGxldmVsOiBMZXZlbENvbmZpZywgYWNjdXJhY3k6IG51bWJlciwgaXNGaW5hbExldmVsOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jb21wbGV0ZVRhZy50ZXh0Q29udGVudCA9IGAke2xldmVsLmNvZGV9IFZFUklGSUVEYDtcbiAgICB0aGlzLmNvbXBsZXRlVGl0bGUudGV4dENvbnRlbnQgPSBpc0ZpbmFsTGV2ZWxcbiAgICAgID8gJ0Z1bGwgTGFuaWFrZWEgU3VwZXJjbHVzdGVyIE1hcHBlZCEnXG4gICAgICA6IGAke2xldmVsLm5hbWV9IENsZWFyZWQhYDtcbiAgICB0aGlzLmNvbXBsZXRlU2NvcmUudGV4dENvbnRlbnQgPSBgJHthY2N1cmFjeX0lYDtcbiAgICB0aGlzLmNvbXBsZXRlRmFjdC50ZXh0Q29udGVudCA9IGxldmVsLmNvbXBsZXRpb25GYWN0O1xuICAgIHRoaXMuYnRuQ29tcGxldGVOZXh0LnRleHRDb250ZW50ID0gaXNGaW5hbExldmVsID8gJ1JlcGxheSBGcm9tIFNlY3RvciAwMScgOiAnTmV4dCBTZWN0b3InO1xuICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGhpZGVDb21wbGV0ZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGlzQW55TW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICAhdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8XG4gICAgICAhdGhpcy5jb21wbGV0ZU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJylcbiAgICApO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgU2VjdG9yRmllbGREYXRhIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IFN0cm9rZSwgVmFsaWRhdGlvblJlc3VsdCwgVmVjMiB9IGZyb20gJy4vdHlwZXMnO1xuXG4vKiogRGlzdGFuY2UgZnJvbSBwb2ludCBQIHRvIGxpbmUgc2VnbWVudCBBQi4gKi9cbmZ1bmN0aW9uIHBvaW50VG9TZWdtZW50RGlzdFNxKHA6IFZlYzIsIGE6IFZlYzIsIGI6IFZlYzIpOiBudW1iZXIge1xuICBjb25zdCBhYnggPSBiLnggLSBhLng7XG4gIGNvbnN0IGFieSA9IGIueSAtIGEueTtcbiAgY29uc3QgYXB4ID0gcC54IC0gYS54O1xuICBjb25zdCBhcHkgPSBwLnkgLSBhLnk7XG4gIGNvbnN0IGFiTGVuU3EgPSBhYnggKiBhYnggKyBhYnkgKiBhYnk7XG4gIGlmIChhYkxlblNxIDwgMWUtOCkge1xuICAgIHJldHVybiBhcHggKiBhcHggKyBhcHkgKiBhcHk7XG4gIH1cbiAgY29uc3QgdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChhcHggKiBhYnggKyBhcHkgKiBhYnkpIC8gYWJMZW5TcSkpO1xuICBjb25zdCBjeCA9IGEueCArIGFieCAqIHQ7XG4gIGNvbnN0IGN5ID0gYS55ICsgYWJ5ICogdDtcbiAgY29uc3QgZHggPSBwLnggLSBjeDtcbiAgY29uc3QgZHkgPSBwLnkgLSBjeTtcbiAgcmV0dXJuIGR4ICogZHggKyBkeSAqIGR5O1xufVxuXG4vKiogUmVzYW1wbGUgYSBwb2x5bGluZSB0byByb3VnaGx5IHVuaWZvcm0gc3BhY2luZyBzbyBjb3ZlcmFnZSAmIHByZWNpc2lvbiBhcmUgZmFpciByZWdhcmRsZXNzIG9mIGRyYXdpbmcgc3BlZWQuICovXG5mdW5jdGlvbiBzYW1wbGVTdHJva2VzKHN0cm9rZXM6IFN0cm9rZVtdLCBzcGFjaW5nID0gMC4wMjIpOiBWZWMyW10ge1xuICBjb25zdCBvdXQ6IFZlYzJbXSA9IFtdO1xuICBmb3IgKGNvbnN0IHN0cm9rZSBvZiBzdHJva2VzKSB7XG4gICAgaWYgKHN0cm9rZS5wb2ludHMubGVuZ3RoID09PSAwKSBjb250aW51ZTtcbiAgICBvdXQucHVzaChzdHJva2UucG9pbnRzWzBdKTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHN0cm9rZS5wb2ludHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHByZXYgPSBzdHJva2UucG9pbnRzW2kgLSAxXTtcbiAgICAgIGNvbnN0IGN1cnIgPSBzdHJva2UucG9pbnRzW2ldO1xuICAgICAgY29uc3Qgc2VnTGVuID0gTWF0aC5oeXBvdChjdXJyLnggLSBwcmV2LngsIGN1cnIueSAtIHByZXYueSk7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWdMZW4gLyBzcGFjaW5nKSk7XG4gICAgICBmb3IgKGxldCBzID0gMTsgcyA8PSBzdGVwczsgcysrKSB7XG4gICAgICAgIGNvbnN0IHQgPSBzIC8gc3RlcHM7XG4gICAgICAgIG91dC5wdXNoKHtcbiAgICAgICAgICB4OiBwcmV2LnggKyAoY3Vyci54IC0gcHJldi54KSAqIHQsXG4gICAgICAgICAgeTogcHJldi55ICsgKGN1cnIueSAtIHByZXYueSkgKiB0LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIG91dDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQm91bmRhcnkoXG4gIGZpZWxkOiBTZWN0b3JGaWVsZERhdGEsXG4gIHN0cm9rZXM6IFN0cm9rZVtdLFxuICBodWJibGVTdWJ0cmFjdGVkOiBib29sZWFuXG4pOiBWYWxpZGF0aW9uUmVzdWx0IHtcbiAgY29uc3QgZGl2aWRlID0gZmllbGQuZGl2aWRlUG9pbnRzO1xuICBjb25zdCB0YXJnZXQgPSBmaWVsZC5sZXZlbC50YXJnZXRBY2N1cmFjeTtcblxuICBpZiAoc3Ryb2tlcy5sZW5ndGggPT09IDAgfHwgZGl2aWRlLmxlbmd0aCA9PT0gMCkge1xuICAgIHJldHVybiB7XG4gICAgICBhY2N1cmFjeTogMCxcbiAgICAgIGNvdmVyYWdlOiAwLFxuICAgICAgcHJlY2lzaW9uOiAwLFxuICAgICAgcGFzc2VkOiBmYWxzZSxcbiAgICAgIHN0cm9rZUxlbmd0aDogMCxcbiAgICAgIG1pc3NlZFBvaW50czogZGl2aWRlLmZpbHRlcigoXywgaWR4KSA9PiBpZHggJSAzID09PSAwKSxcbiAgICAgIG1hdGNoZWRTdHJva2VNYXNrOiBbXSxcbiAgICAgIGhpbnRNZXNzYWdlOiAhaHViYmxlU3VidHJhY3RlZCAmJiBmaWVsZC5sZXZlbC5odWJibGVVbmxvY2tlZFxuICAgICAgICA/ICdUb2dnbGUgXCJTdWJ0cmFjdCBIdWJibGUgRmxvd1wiIGZpcnN0IHRvIHJldmVhbCB0aGUgaGlkZGVuIHdhdGVyc2hlZCBkaXZpZGUsIHRoZW4gc2tldGNoIHRoZSBib3VuZGFyeSEnXG4gICAgICAgIDogJ0RyYXcgYSBkaXZpZGluZyBsaW5lIGJldHdlZW4gdGhlIGdvbGRlbiBMYW5pYWtlYSBzdHJlYW1zIGFuZCBjeWFuIFBlcnNldXMtUGlzY2VzIHN0cmVhbXMuJyxcbiAgICB9O1xuICB9XG5cbiAgbGV0IHRvdGFsTGVuZ3RoID0gMDtcbiAgZm9yIChjb25zdCBzIG9mIHN0cm9rZXMpIHtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHMucG9pbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0b3RhbExlbmd0aCArPSBNYXRoLmh5cG90KFxuICAgICAgICBzLnBvaW50c1tpXS54IC0gcy5wb2ludHNbaSAtIDFdLngsXG4gICAgICAgIHMucG9pbnRzW2ldLnkgLSBzLnBvaW50c1tpIC0gMV0ueVxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICAvLyBHZW5lcm91cyB0b2xlcmFuY2UgY29ycmlkb3IgaW4gd29ybGQgdW5pdHMgKH41JSBvZiBzY3JlZW4gd2lkdGgpXG4gIGNvbnN0IGNvdmVyVG9sID0gMC4wOTU7XG4gIGNvbnN0IGNvdmVyVG9sU3EgPSBjb3ZlclRvbCAqIGNvdmVyVG9sO1xuICBjb25zdCBwcmVjaXNpb25Ub2wgPSAwLjExNTtcbiAgY29uc3QgcHJlY2lzaW9uVG9sU3EgPSBwcmVjaXNpb25Ub2wgKiBwcmVjaXNpb25Ub2w7XG5cbiAgLy8gMS4gQ292ZXJhZ2U6IHdoYXQgZnJhY3Rpb24gb2YgdHJ1ZSB3YXRlcnNoZWQgZGl2aWRlIHBvaW50cyBhcmUgbmVhciBhbnkgZHJhd24gc2VnbWVudD9cbiAgbGV0IGNvdmVyZWRXZWlnaHQgPSAwO1xuICBjb25zdCBtaXNzZWRQb2ludHM6IFZlYzJbXSA9IFtdO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgZGl2aWRlLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgZHAgPSBkaXZpZGVbaV07XG4gICAgbGV0IG1pbkRpc3RTcSA9IEluZmluaXR5O1xuICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc3Ryb2tlcy5sZW5ndGg7IHMrKykge1xuICAgICAgY29uc3QgcHRzID0gc3Ryb2tlc1tzXS5wb2ludHM7XG4gICAgICBpZiAocHRzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICBjb25zdCBkeCA9IGRwLnggLSBwdHNbMF0ueDtcbiAgICAgICAgY29uc3QgZHkgPSBkcC55IC0gcHRzWzBdLnk7XG4gICAgICAgIGNvbnN0IGQyID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICAgIGlmIChkMiA8IG1pbkRpc3RTcSkgbWluRGlzdFNxID0gZDI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBmb3IgKGxldCBrID0gMTsgayA8IHB0cy5sZW5ndGg7IGsrKykge1xuICAgICAgICAgIGNvbnN0IGQyID0gcG9pbnRUb1NlZ21lbnREaXN0U3EoZHAsIHB0c1trIC0gMV0sIHB0c1trXSk7XG4gICAgICAgICAgaWYgKGQyIDwgbWluRGlzdFNxKSBtaW5EaXN0U3EgPSBkMjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChtaW5EaXN0U3EgPD0gY292ZXJUb2xTcSkge1xuICAgICAgLy8gU21vb3RoIGZhbGxvZmYgc28gY2xvc2UgbGluZXMgc2NvcmUgbmVhciAxLjBcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLnNxcnQobWluRGlzdFNxKTtcbiAgICAgIGNvbnN0IHcgPSBkaXN0IDwgY292ZXJUb2wgKiAwLjU1ID8gMS4wIDogMS4wIC0gKChkaXN0IC0gY292ZXJUb2wgKiAwLjU1KSAvIChjb3ZlclRvbCAqIDAuNDUpKSAqIDAuMzU7XG4gICAgICBjb3ZlcmVkV2VpZ2h0ICs9IHc7XG4gICAgfSBlbHNlIGlmIChpICUgMiA9PT0gMCkge1xuICAgICAgbWlzc2VkUG9pbnRzLnB1c2goZHApO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNvdmVyYWdlID0gTWF0aC5taW4oMSwgY292ZXJlZFdlaWdodCAvIGRpdmlkZS5sZW5ndGgpO1xuXG4gIC8vIDIuIFByZWNpc2lvbjogd2hhdCBmcmFjdGlvbiBvZiB0aGUgcGxheWVyJ3MgZHJhd24gbGVuZ3RoIGxpZXMgbmVhciB0aGUgdHJ1ZSBkaXZpZGU/XG4gIGNvbnN0IHNhbXBsZWQgPSBzYW1wbGVTdHJva2VzKHN0cm9rZXMsIDAuMDI0KTtcbiAgbGV0IHByZWNpc2VDb3VudCA9IDA7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgc2FtcGxlZC5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IHNwID0gc2FtcGxlZFtpXTtcbiAgICBsZXQgbWluRGlzdFNxID0gSW5maW5pdHk7XG4gICAgZm9yIChsZXQgaiA9IDA7IGogPCBkaXZpZGUubGVuZ3RoOyBqKyspIHtcbiAgICAgIGNvbnN0IGR4ID0gc3AueCAtIGRpdmlkZVtqXS54O1xuICAgICAgY29uc3QgZHkgPSBzcC55IC0gZGl2aWRlW2pdLnk7XG4gICAgICBjb25zdCBkMiA9IGR4ICogZHggKyBkeSAqIGR5O1xuICAgICAgaWYgKGQyIDwgbWluRGlzdFNxKSBtaW5EaXN0U3EgPSBkMjtcbiAgICB9XG4gICAgaWYgKG1pbkRpc3RTcSA8PSBwcmVjaXNpb25Ub2xTcSkge1xuICAgICAgcHJlY2lzZUNvdW50Kys7XG4gICAgfVxuICB9XG4gIGNvbnN0IHByZWNpc2lvbiA9IHNhbXBsZWQubGVuZ3RoID4gMCA/IHByZWNpc2VDb3VudCAvIHNhbXBsZWQubGVuZ3RoIDogMDtcblxuICAvLyBCdWlsZCBwZXItc3Ryb2tlLXBvaW50IG1hdGNoIG1hc2sgZm9yIHZpc3VhbCBoaWdobGlnaHRpbmdcbiAgY29uc3QgbWF0Y2hlZFN0cm9rZU1hc2s6IGJvb2xlYW5bXVtdID0gc3Ryb2tlcy5tYXAoKHN0cm9rZSkgPT5cbiAgICBzdHJva2UucG9pbnRzLm1hcCgocHQpID0+IHtcbiAgICAgIGZvciAobGV0IGogPSAwOyBqIDwgZGl2aWRlLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gcHQueCAtIGRpdmlkZVtqXS54O1xuICAgICAgICBjb25zdCBkeSA9IHB0LnkgLSBkaXZpZGVbal0ueTtcbiAgICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5IDw9IHByZWNpc2lvblRvbFNxKSByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9KVxuICApO1xuXG4gIC8vIENvbWJpbmUgaW50byBhbiBlbmNvdXJhZ2luZywgZmFpciBhY2N1cmFjeSBzY29yZVxuICBjb25zdCByYXdTY29yZSA9IDAuNjQgKiBjb3ZlcmFnZSArIDAuMzYgKiBwcmVjaXNpb247XG4gIGNvbnN0IGFjY3VyYWN5ID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHJhd1Njb3JlICogMTAwKSk7XG4gIGNvbnN0IHBhc3NlZCA9IGFjY3VyYWN5ID49IHRhcmdldDtcblxuICBsZXQgaGludE1lc3NhZ2UgPSAnJztcbiAgaWYgKHBhc3NlZCkge1xuICAgIGhpbnRNZXNzYWdlID0gYFdhdGVyc2hlZCB2ZXJpZmllZCBhdCAke2FjY3VyYWN5fSUgYWNjdXJhY3khIExhbmlha2VhIGJhc2luIGlzb2xhdGVkLmA7XG4gIH0gZWxzZSBpZiAoIWh1YmJsZVN1YnRyYWN0ZWQgJiYgZmllbGQubGV2ZWwuaHViYmxlVW5sb2NrZWQpIHtcbiAgICBoaW50TWVzc2FnZSA9XG4gICAgICAnSHViYmxlIGV4cGFuc2lvbiBpcyBzdGlsbCBhY3RpdmUhIFRvZ2dsZSBcIlN1YnRyYWN0IEh1YmJsZSBGbG93XCIgdG8gcmV2ZWFsIHRoZSB0cnVlIHBlY3VsaWFyIHZlbG9jaXR5IGRpdmlkZS4nO1xuICB9IGVsc2UgaWYgKGNvdmVyYWdlIDwgMC42Mikge1xuICAgIGhpbnRNZXNzYWdlID1cbiAgICAgICdHb29kIHN0YXJ0ISBFeHRlbmQgeW91ciBib3VuZGFyeSBhbG9uZyB0aGUgZ2xvd2luZyBkb3R0ZWQgZ3VpZGUgc2VnbWVudHMgd2hlcmUgZ29sZCBhbmQgY3lhbiBzdHJlYW1zIHNwbGl0Lic7XG4gIH0gZWxzZSBpZiAocHJlY2lzaW9uIDwgMC42NSkge1xuICAgIGhpbnRNZXNzYWdlID1cbiAgICAgICdTb21lIHNlZ21lbnRzIGRyaWZ0IGludG8gYSBiYXNpbi4gVXNlIEVyYXNlIHRvIHRyaW0gb2ZmLXJpZGdlIGxpbmVzIGFuZCB0cmFjZSByaWdodCBkb3duIHRoZSBkaXZpZGUhJztcbiAgfSBlbHNlIHtcbiAgICBoaW50TWVzc2FnZSA9IGBDbG9zZSEgWW91IHJlYWNoZWQgJHthY2N1cmFjeX0lIFx1MjAxNCBhaW0gZm9yICR7dGFyZ2V0fSUgYnkgcmVmaW5pbmcgdGhlIGhpZ2hsaWdodGVkIHJpZGdlIHNlZ21lbnRzLmA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGFjY3VyYWN5LFxuICAgIGNvdmVyYWdlLFxuICAgIHByZWNpc2lvbixcbiAgICBwYXNzZWQsXG4gICAgc3Ryb2tlTGVuZ3RoOiB0b3RhbExlbmd0aCxcbiAgICBtaXNzZWRQb2ludHMsXG4gICAgbWF0Y2hlZFN0cm9rZU1hc2ssXG4gICAgaGludE1lc3NhZ2UsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENvc21vZ3JhcGh5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGdldEdsb3NzYXJ5QnlJZCwgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuL2dsb3NzYXJ5JztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7IENvc21vZ3JhcGh5UmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7XG4gIGJ1aWxkU2VjdG9yRmllbGQsXG4gIGNyZWF0ZUdhbGF4eVBhcnRpY2xlcyxcbiAgc2FtcGxlUHJvYmUsXG4gIFNlY3RvckZpZWxkRGF0YSxcbiAgc3RlcEdhbGF4eVBhcnRpY2xlcyxcbn0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7XG4gIEdhbGF4eVBhcnRpY2xlLFxuICBHYW1lSGFuZGxlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUHJvYmVSZWFkaW5nLFxuICBTY3JlZW5TdGF0ZSxcbiAgU3Ryb2tlLFxuICBUb29sTW9kZSxcbiAgVmFsaWRhdGlvblJlc3VsdCxcbiAgVmVjMixcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBDb3Ntb2dyYXBoeVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgeyBldmFsdWF0ZUJvdW5kYXJ5IH0gZnJvbSAnLi92YWxpZGF0aW9uJztcblxuaW50ZXJmYWNlIFNhdmVkUHJvZ3Jlc3Mge1xuICBjb21wbGV0ZWRMZXZlbHM6IG51bWJlcltdO1xuICB1bmxvY2tlZENvbmNlcHRzOiBzdHJpbmdbXTtcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGJvb2xlYW47XG59XG5cbmNsYXNzIEdhbGFjdGljV2F0ZXJzaGVkR2FtZSB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlcjogQ29zbW9ncmFwaHlSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogQ29zbW9ncmFwaHlBdWRpbztcbiAgcHJpdmF0ZSB1aTogQ29zbW9ncmFwaHlVSTtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIGxldmVsSW5kZXggPSAwO1xuICBwcml2YXRlIGZpZWxkOiBTZWN0b3JGaWVsZERhdGE7XG4gIHByaXZhdGUgcGFydGljbGVzOiBHYWxheHlQYXJ0aWNsZVtdID0gW107XG5cbiAgcHJpdmF0ZSBzdHJva2VzOiBTdHJva2VbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZVN0cm9rZTogU3Ryb2tlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbmV4dFN0cm9rZUlkID0gMTtcblxuICBwcml2YXRlIHRvb2w6IFRvb2xNb2RlID0gJ2RyYXcnO1xuICBwcml2YXRlIGh1YmJsZVN1YnRyYWN0ZWQgPSB0cnVlO1xuICBwcml2YXRlIGh1YmJsZUZhY3RvciA9IDA7IC8vIGFuaW1hdGVkIDAuLjEgKDEgPSBIdWJibGUgZXhwYW5zaW9uIHZpc2libGUpXG5cbiAgcHJpdmF0ZSBwb2ludGVyRG93biA9IGZhbHNlO1xuICBwcml2YXRlIHBvaW50ZXJXb3JsZDogVmVjMiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHByb2JlUmVhZGluZzogUHJvYmVSZWFkaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSB2YWxpZGF0aW9uOiBWYWxpZGF0aW9uUmVzdWx0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdmFsaWRhdGlvbkZsYXNoID0gMDtcbiAgcHJpdmF0ZSBzaG93TWlzc2VkSGludHMgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsaXZlQWNjdXJhY3kgPSAwO1xuXG4gIHByaXZhdGUgdHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIHR1dG9yaWFsQ29tcGxldGVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZWRMZXZlbHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgcHJpdmF0ZSB1bmxvY2tlZENvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KFsnd2F0ZXJzaGVkJywgJ2dyZWF0LWF0dHJhY3RvciddKTtcbiAgcHJpdmF0ZSBzaG93blBvcHVwcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuICBwcml2YXRlIHJhZklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gICAgaWYgKCFjYW52YXMpIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjZ2FtZS1jYW52YXMnKTtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcblxuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgQ29zbW9ncmFwaHlSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBDb3Ntb2dyYXBoeUF1ZGlvKCk7XG5cbiAgICB0aGlzLmZpZWxkID0gYnVpbGRTZWN0b3JGaWVsZChMRVZFTFNbMF0pO1xuICAgIHRoaXMucGFydGljbGVzID0gY3JlYXRlR2FsYXh5UGFydGljbGVzKHRoaXMuZmllbGQsIDMwMCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IENvc21vZ3JhcGh5VUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uU2VsZWN0VG9vbDogKHQpID0+IHRoaXMuc2V0VG9vbCh0KSxcbiAgICAgIG9uVG9nZ2xlSHViYmxlOiAoKSA9PiB0aGlzLnRvZ2dsZUh1YmJsZSgpLFxuICAgICAgb25DbGVhcjogKCkgPT4gdGhpcy5jbGVhclN0cm9rZXMoKSxcbiAgICAgIG9uVmFsaWRhdGU6ICgpID0+IHRoaXMudmFsaWRhdGVNYXAoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24obXV0ZWQpO1xuICAgICAgfSxcbiAgICAgIG9uTmV4dFR1dG9yaWFsOiAoKSA9PiB0aGlzLmFkdmFuY2VUdXRvcmlhbCgpLFxuICAgICAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHRoaXMuc2tpcFR1dG9yaWFsKCksXG4gICAgICBvbk5leHRTZWN0b3I6ICgpID0+IHRoaXMuZ29Ub05leHRTZWN0b3IoKSxcbiAgICAgIG9uU3RheUluU2VjdG9yOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgfSxcbiAgICAgIG9uUG9wdXBPcGVuZWQ6ICgpID0+IHRoaXMuYXVkaW8ucGxheVBvcHVwKCksXG4gICAgfSk7XG5cbiAgICB0aGlzLnVpLmJpbmRHbG9zc2FyeUJ1dHRvbigoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy51aS5zaG93R2xvc3NhcnkodGhpcy51bmxvY2tlZENvbmNlcHRzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZElucHV0KCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuYm9vdHN0cmFwKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmluaXQoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgLy8gSHlkcmF0ZSBzYXZlZCBwcm9ncmVzcyBncmFjZWZ1bGx5XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRQcm9ncmVzcz4oJ2dhbGFjdGljX3dhdGVyc2hlZF92MScsIHtcbiAgICAgIGNvbXBsZXRlZExldmVsczogW10sXG4gICAgICB1bmxvY2tlZENvbmNlcHRzOiBbJ3dhdGVyc2hlZCcsICdncmVhdC1hdHRyYWN0b3InXSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiBmYWxzZSxcbiAgICB9KTtcbiAgICBpZiAoc2F2ZWQpIHtcbiAgICAgIHNhdmVkLmNvbXBsZXRlZExldmVscz8uZm9yRWFjaCgoaWQpID0+IHRoaXMuY29tcGxldGVkTGV2ZWxzLmFkZChpZCkpO1xuICAgICAgc2F2ZWQudW5sb2NrZWRDb25jZXB0cz8uZm9yRWFjaCgoYykgPT4gdGhpcy51bmxvY2tlZENvbmNlcHRzLmFkZChjKSk7XG4gICAgfVxuXG4gICAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIGZvbnRzIHNvIGNhbnZhcyBsYWJlbHMgcmVuZGVyIGluIENoYWtyYSBQZXRjaFxuICAgIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH1cblxuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLmxvb3AodGhpcy5sYXN0RnJhbWVNcyk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RQcm9ncmVzcygpOiB2b2lkIHtcbiAgICBjb25zdCBwYXlsb2FkOiBTYXZlZFByb2dyZXNzID0ge1xuICAgICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkTGV2ZWxzKSxcbiAgICAgIHVubG9ja2VkQ29uY2VwdHM6IEFycmF5LmZyb20odGhpcy51bmxvY2tlZENvbmNlcHRzKSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiB0aGlzLnR1dG9yaWFsQ29tcGxldGVkLFxuICAgIH07XG4gICAgc2F2ZVN0YXRlKCdnYWxhY3RpY193YXRlcnNoZWRfdjEnLCBwYXlsb2FkKS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRJbnB1dCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5yZW5kZXJlci5yZXNpemUoKSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnVpLmlzQW55TW9kYWxPcGVuKCkpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgIHRoaXMucG9pbnRlckRvd24gPSB0cnVlO1xuXG4gICAgICBjb25zdCB3b3JsZCA9IHRoaXMucmVuZGVyZXIuc2NyZWVuVG9Xb3JsZChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZCA9IHdvcmxkO1xuXG4gICAgICBpZiAodGhpcy50b29sID09PSAnZHJhdycpIHtcbiAgICAgICAgdGhpcy5hY3RpdmVTdHJva2UgPSB7IGlkOiB0aGlzLm5leHRTdHJva2VJZCsrLCBwb2ludHM6IFt3b3JsZF0gfTtcbiAgICAgICAgdGhpcy52YWxpZGF0aW9uID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaG93TWlzc2VkSGludHMgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5RHJhd1RpY2sod29ybGQueSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudG9vbCA9PT0gJ2VyYXNlJykge1xuICAgICAgICB0aGlzLmVyYXNlQXQod29ybGQpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnRvb2wgPT09ICdwcm9iZScpIHtcbiAgICAgICAgdGhpcy5wcm9iZVJlYWRpbmcgPSBzYW1wbGVQcm9iZSh0aGlzLmZpZWxkLCB3b3JsZCwgdGhpcy5odWJibGVGYWN0b3IpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQcm9iZSh0aGlzLnByb2JlUmVhZGluZy5zcGVlZEttUyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3Qgd29ybGQgPSB0aGlzLnJlbmRlcmVyLnNjcmVlblRvV29ybGQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQgPSB3b3JsZDtcblxuICAgICAgaWYgKHRoaXMudG9vbCA9PT0gJ3Byb2JlJykge1xuICAgICAgICB0aGlzLnByb2JlUmVhZGluZyA9IHNhbXBsZVByb2JlKHRoaXMuZmllbGQsIHdvcmxkLCB0aGlzLmh1YmJsZUZhY3Rvcik7XG4gICAgICAgIGlmICh0aGlzLnBvaW50ZXJEb3duKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5UHJvYmUodGhpcy5wcm9iZVJlYWRpbmcuc3BlZWRLbVMpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKCF0aGlzLnBvaW50ZXJEb3duKSByZXR1cm47XG5cbiAgICAgIGlmICh0aGlzLnRvb2wgPT09ICdkcmF3JyAmJiB0aGlzLmFjdGl2ZVN0cm9rZSkge1xuICAgICAgICBjb25zdCBwdHMgPSB0aGlzLmFjdGl2ZVN0cm9rZS5wb2ludHM7XG4gICAgICAgIGNvbnN0IGxhc3QgPSBwdHNbcHRzLmxlbmd0aCAtIDFdO1xuICAgICAgICBpZiAoTWF0aC5oeXBvdCh3b3JsZC54IC0gbGFzdC54LCB3b3JsZC55IC0gbGFzdC55KSA+PSAwLjAxNSkge1xuICAgICAgICAgIHB0cy5wdXNoKHdvcmxkKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlEcmF3VGljayh3b3JsZC55KTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZUxpdmVBY2N1cmFjeSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudG9vbCA9PT0gJ2VyYXNlJykge1xuICAgICAgICB0aGlzLmVyYXNlQXQod29ybGQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgZmluaXNoUG9pbnRlciA9ICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5wb2ludGVyRG93bikgcmV0dXJuO1xuICAgICAgdGhpcy5wb2ludGVyRG93biA9IGZhbHNlO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlU3Ryb2tlKSB7XG4gICAgICAgIGlmICh0aGlzLmFjdGl2ZVN0cm9rZS5wb2ludHMubGVuZ3RoID49IDIpIHtcbiAgICAgICAgICB0aGlzLnN0cm9rZXMucHVzaCh0aGlzLmFjdGl2ZVN0cm9rZSk7XG4gICAgICAgICAgdGhpcy51cGRhdGVMaXZlQWNjdXJhY3koKTtcbiAgICAgICAgICAvLyBBdXRvLWFkdmFuY2UgaW50ZXJhY3RpdmUgdHV0b3JpYWwgc3RlcCAyIG9uY2UgcGxheWVyIGRyYXdzIHRoZWlyIGZpcnN0IHN0cm9rZSFcbiAgICAgICAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgICAgICAgdGhpcy51aS51cGRhdGVUdXRvcmlhbCh0cnVlLCB0aGlzLnR1dG9yaWFsU3RlcCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMuYWN0aXZlU3Ryb2tlID0gbnVsbDtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZmluaXNoUG9pbnRlcik7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGZpbmlzaFBvaW50ZXIpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5wb2ludGVyRG93bikge1xuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZCA9IG51bGw7XG4gICAgICAgIGlmICh0aGlzLnRvb2wgPT09ICdwcm9iZScpIHRoaXMucHJvYmVSZWFkaW5nID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZGVza3RvcCBjb3Ntb2dyYXBoZXJzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICcxJyB8fCBlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAnRCcpIHRoaXMuc2V0VG9vbCgnZHJhdycpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICcyJyB8fCBlLmtleSA9PT0gJ2UnIHx8IGUua2V5ID09PSAnRScpIHRoaXMuc2V0VG9vbCgnZXJhc2UnKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMycgfHwgZS5rZXkgPT09ICdwJyB8fCBlLmtleSA9PT0gJ1AnKSB7XG4gICAgICAgIGlmICh0aGlzLmZpZWxkLmxldmVsLnByb2JlVW5sb2NrZWQpIHRoaXMuc2V0VG9vbCgncHJvYmUnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdoJyB8fCBlLmtleSA9PT0gJ0gnKSB7XG4gICAgICAgIGlmICh0aGlzLmZpZWxkLmxldmVsLmh1YmJsZVVubG9ja2VkKSB0aGlzLnRvZ2dsZUh1YmJsZSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBpZiAoIXRoaXMudWkuaXNBbnlNb2RhbE9wZW4oKSkgdGhpcy52YWxpZGF0ZU1hcCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy51aS5oaWRlQ29uY2VwdFBvcHVwKCk7XG4gICAgICAgIHRoaXMudWkuaGlkZUdsb3NzYXJ5KCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy51aS5zaG93VGl0bGVTY3JlZW4oZmFsc2UpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubG9hZExldmVsKDAsICF0aGlzLnR1dG9yaWFsQ29tcGxldGVkKTtcbiAgfVxuXG4gIGxvYWRMZXZlbChpbmRleDogbnVtYmVyLCBydW5UdXRvcmlhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IHNhZmVJZHg7XG4gICAgY29uc3QgbGV2ZWwgPSBMRVZFTFNbc2FmZUlkeF07XG5cbiAgICB0aGlzLmZpZWxkID0gYnVpbGRTZWN0b3JGaWVsZChsZXZlbCk7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBjcmVhdGVHYWxheHlQYXJ0aWNsZXModGhpcy5maWVsZCwgMzEwKTtcbiAgICB0aGlzLnN0cm9rZXMgPSBbXTtcbiAgICB0aGlzLmFjdGl2ZVN0cm9rZSA9IG51bGw7XG4gICAgdGhpcy52YWxpZGF0aW9uID0gbnVsbDtcbiAgICB0aGlzLnZhbGlkYXRpb25GbGFzaCA9IDA7XG4gICAgdGhpcy5zaG93TWlzc2VkSGludHMgPSBmYWxzZTtcbiAgICB0aGlzLmxpdmVBY2N1cmFjeSA9IDA7XG4gICAgdGhpcy5wcm9iZVJlYWRpbmcgPSBudWxsO1xuXG4gICAgdGhpcy5odWJibGVTdWJ0cmFjdGVkID0gbGV2ZWwuaW5pdGlhbEh1YmJsZVN1YnRyYWN0ZWQ7XG4gICAgdGhpcy5odWJibGVGYWN0b3IgPSB0aGlzLmh1YmJsZVN1YnRyYWN0ZWQgPyAwIDogMTtcbiAgICB0aGlzLnRvb2wgPSAnZHJhdyc7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICBsZXZlbC51bmxvY2tzQ29uY2VwdHMuZm9yRWFjaCgoYykgPT4gdGhpcy51bmxvY2tlZENvbmNlcHRzLmFkZChjKSk7XG5cbiAgICB0aGlzLnVpLmhpZGVUb2FzdCgpO1xuICAgIHRoaXMudWkuaGlkZUNvbXBsZXRlTW9kYWwoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZUxldmVsSGVhZGVyKGxldmVsKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVRvb2xTZWxlY3Rpb24odGhpcy50b29sKTtcbiAgICB0aGlzLnVpLnVwZGF0ZUh1YmJsZUJ1dHRvbih0aGlzLmh1YmJsZVN1YnRyYWN0ZWQsIGxldmVsLmh1YmJsZVVubG9ja2VkKTtcbiAgICB0aGlzLnVpLnVwZGF0ZUFjY3VyYWN5KDAsIGxldmVsLnRhcmdldEFjY3VyYWN5KTtcblxuICAgIGlmIChydW5UdXRvcmlhbCAmJiBzYWZlSWR4ID09PSAwKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwodHJ1ZSwgMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwoZmFsc2UsIC0xKTtcblxuICAgICAgaWYgKGxldmVsLmludHJvQ29uY2VwdElkICYmICF0aGlzLnNob3duUG9wdXBzLmhhcyhsZXZlbC5pbnRyb0NvbmNlcHRJZCkpIHtcbiAgICAgICAgY29uc3QgZW50cnkgPSBnZXRHbG9zc2FyeUJ5SWQobGV2ZWwuaW50cm9Db25jZXB0SWQpO1xuICAgICAgICBpZiAoZW50cnkpIHtcbiAgICAgICAgICB0aGlzLnNob3duUG9wdXBzLmFkZChsZXZlbC5pbnRyb0NvbmNlcHRJZCk7XG4gICAgICAgICAgdGhpcy51aS5zaG93Q29uY2VwdFBvcHVwKGVudHJ5KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gIH1cblxuICBzZXRUb29sKHRvb2w6IFRvb2xNb2RlKTogdm9pZCB7XG4gICAgaWYgKHRvb2wgPT09ICdwcm9iZScgJiYgIXRoaXMuZmllbGQubGV2ZWwucHJvYmVVbmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy50b29sID0gdG9vbDtcbiAgICB0aGlzLnVpLnVwZGF0ZVRvb2xTZWxlY3Rpb24odG9vbCk7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID1cbiAgICAgIHRvb2wgPT09ICdkcmF3JyA/ICdjcm9zc2hhaXInIDogdG9vbCA9PT0gJ2VyYXNlJyA/ICdjZWxsJyA6ICdoZWxwJztcbiAgICBpZiAodG9vbCAhPT0gJ3Byb2JlJykge1xuICAgICAgdGhpcy5wcm9iZVJlYWRpbmcgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZUh1YmJsZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZmllbGQubGV2ZWwuaHViYmxlVW5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmh1YmJsZVN1YnRyYWN0ZWQgPSAhdGhpcy5odWJibGVTdWJ0cmFjdGVkO1xuICAgIHRoaXMuYXVkaW8ucGxheUh1YmJsZVRvZ2dsZSh0aGlzLmh1YmJsZVN1YnRyYWN0ZWQpO1xuICAgIHRoaXMudWkudXBkYXRlSHViYmxlQnV0dG9uKHRoaXMuaHViYmxlU3VidHJhY3RlZCwgdHJ1ZSk7XG5cbiAgICBpZiAodGhpcy5odWJibGVTdWJ0cmFjdGVkKSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgJ0h1YmJsZSBleHBhbnNpb24gc3VidHJhY3RlZCEgUGVjdWxpYXIgdmVsb2NpdHkgc3RyZWFtbGluZXMgcmV2ZWFsZWQgXHUyMDE0IHRyYWNlIHRoZSB3YXRlcnNoZWQgZGl2aWRlLidcbiAgICAgICk7XG4gICAgICBpZiAoIXRoaXMuc2hvd25Qb3B1cHMuaGFzKCdwZWN1bGlhci12ZWxvY2l0eScpKSB7XG4gICAgICAgIGNvbnN0IGVudHJ5ID0gZ2V0R2xvc3NhcnlCeUlkKCdwZWN1bGlhci12ZWxvY2l0eScpO1xuICAgICAgICBpZiAoZW50cnkpIHtcbiAgICAgICAgICB0aGlzLnNob3duUG9wdXBzLmFkZCgncGVjdWxpYXItdmVsb2NpdHknKTtcbiAgICAgICAgICB0aGlzLnVpLnNob3dDb25jZXB0UG9wdXAoZW50cnkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICAnSHViYmxlIGV4cGFuc2lvbiBhY3RpdmU6IHNtb290aCBvdXR3YXJkIHN0cmV0Y2hpbmcgaGlkZXMgdGhlIGdyYXZpdGF0aW9uYWwgZGl2aWRlLidcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgY2xlYXJTdHJva2VzKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUVyYXNlKCk7XG4gICAgdGhpcy5zdHJva2VzID0gW107XG4gICAgdGhpcy5hY3RpdmVTdHJva2UgPSBudWxsO1xuICAgIHRoaXMudmFsaWRhdGlvbiA9IG51bGw7XG4gICAgdGhpcy5zaG93TWlzc2VkSGludHMgPSBmYWxzZTtcbiAgICB0aGlzLmxpdmVBY2N1cmFjeSA9IDA7XG4gICAgdGhpcy51aS51cGRhdGVBY2N1cmFjeSgwLCB0aGlzLmZpZWxkLmxldmVsLnRhcmdldEFjY3VyYWN5KTtcbiAgICB0aGlzLnVpLmhpZGVUb2FzdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBlcmFzZUF0KHdvcmxkUG9zOiBWZWMyKTogdm9pZCB7XG4gICAgY29uc3QgZXJhc2VSYWRpdXNTcSA9IDAuMDY4ICogMC4wNjg7XG4gICAgY29uc3QgYmVmb3JlQ291bnQgPSB0aGlzLnN0cm9rZXMubGVuZ3RoO1xuICAgIGNvbnN0IGtlcHQ6IFN0cm9rZVtdID0gW107XG5cbiAgICBmb3IgKGNvbnN0IHN0cm9rZSBvZiB0aGlzLnN0cm9rZXMpIHtcbiAgICAgIGxldCBoaXQgPSBmYWxzZTtcbiAgICAgIGZvciAoY29uc3QgcHQgb2Ygc3Ryb2tlLnBvaW50cykge1xuICAgICAgICBjb25zdCBkeCA9IHB0LnggLSB3b3JsZFBvcy54O1xuICAgICAgICBjb25zdCBkeSA9IHB0LnkgLSB3b3JsZFBvcy55O1xuICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPD0gZXJhc2VSYWRpdXNTcSkge1xuICAgICAgICAgIGhpdCA9IHRydWU7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICghaGl0KSBrZXB0LnB1c2goc3Ryb2tlKTtcbiAgICB9XG5cbiAgICBpZiAoa2VwdC5sZW5ndGggIT09IGJlZm9yZUNvdW50KSB7XG4gICAgICB0aGlzLnN0cm9rZXMgPSBrZXB0O1xuICAgICAgdGhpcy52YWxpZGF0aW9uID0gbnVsbDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVyYXNlKCk7XG4gICAgICB0aGlzLnVwZGF0ZUxpdmVBY2N1cmFjeSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGl2ZUFjY3VyYWN5KCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbWJpbmVkID0gdGhpcy5hY3RpdmVTdHJva2VcbiAgICAgID8gWy4uLnRoaXMuc3Ryb2tlcywgdGhpcy5hY3RpdmVTdHJva2VdXG4gICAgICA6IHRoaXMuc3Ryb2tlcztcbiAgICBjb25zdCByZXMgPSBldmFsdWF0ZUJvdW5kYXJ5KHRoaXMuZmllbGQsIGNvbWJpbmVkLCB0aGlzLmh1YmJsZVN1YnRyYWN0ZWQpO1xuICAgIHRoaXMubGl2ZUFjY3VyYWN5ID0gcmVzLmFjY3VyYWN5O1xuICAgIHRoaXMudWkudXBkYXRlQWNjdXJhY3kocmVzLmFjY3VyYWN5LCB0aGlzLmZpZWxkLmxldmVsLnRhcmdldEFjY3VyYWN5KTtcbiAgfVxuXG4gIHZhbGlkYXRlTWFwKCk6IFZhbGlkYXRpb25SZXN1bHQge1xuICAgIGNvbnN0IHJlcyA9IGV2YWx1YXRlQm91bmRhcnkodGhpcy5maWVsZCwgdGhpcy5zdHJva2VzLCB0aGlzLmh1YmJsZVN1YnRyYWN0ZWQpO1xuICAgIHRoaXMudmFsaWRhdGlvbiA9IHJlcztcbiAgICB0aGlzLmxpdmVBY2N1cmFjeSA9IHJlcy5hY2N1cmFjeTtcbiAgICB0aGlzLnZhbGlkYXRpb25GbGFzaCA9IDEuMDtcbiAgICB0aGlzLnVpLnVwZGF0ZUFjY3VyYWN5KHJlcy5hY2N1cmFjeSwgdGhpcy5maWVsZC5sZXZlbC50YXJnZXRBY2N1cmFjeSk7XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICB0aGlzLnVpLnVwZGF0ZVR1dG9yaWFsKGZhbHNlLCAtMSk7XG4gICAgfVxuXG4gICAgaWYgKHJlcy5wYXNzZWQpIHtcbiAgICAgIHRoaXMuc2hvd01pc3NlZEhpbnRzID0gZmFsc2U7XG4gICAgICB0aGlzLmNvbXBsZXRlZExldmVscy5hZGQodGhpcy5maWVsZC5sZXZlbC5pZCk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdzZWN0b3JfY29tcGxldGUnO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VmFsaWRhdGVTdWNjZXNzKCk7XG4gICAgICB0aGlzLnVpLmhpZGVUb2FzdCgpO1xuICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIHRoaXMudWkuc2hvd0NvbXBsZXRlTW9kYWwoXG4gICAgICAgIHRoaXMuZmllbGQubGV2ZWwsXG4gICAgICAgIHJlcy5hY2N1cmFjeSxcbiAgICAgICAgdGhpcy5sZXZlbEluZGV4ID49IExFVkVMUy5sZW5ndGggLSAxXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNob3dNaXNzZWRIaW50cyA9IHRoaXMuaHViYmxlU3VidHJhY3RlZDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVZhbGlkYXRlUmV0cnkoKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KHJlcy5oaW50TWVzc2FnZSwgNTIwMCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIHJlcztcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXArKztcbiAgICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwodHJ1ZSwgdGhpcy50dXRvcmlhbFN0ZXApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwoZmFsc2UsIC0xKTtcbiAgICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgfVxuICB9XG5cbiAgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgIHRoaXMudWkudXBkYXRlVHV0b3JpYWwoZmFsc2UsIC0xKTtcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBnb1RvTmV4dFNlY3RvcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIGNvbnN0IG5leHRJZHggPSAodGhpcy5sZXZlbEluZGV4ICsgMSkgJSBMRVZFTFMubGVuZ3RoO1xuICAgIHRoaXMubG9hZExldmVsKG5leHRJZHgsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcblxuICAgIC8vIFNtb290aGx5IGJsZW5kIEh1YmJsZSBleHBhbnNpb24gZmFjdG9yIHdoZW4gdG9nZ2xlZFxuICAgIGNvbnN0IHRhcmdldEh1YmJsZSA9IHRoaXMuaHViYmxlU3VidHJhY3RlZCA/IDAgOiAxO1xuICAgIGNvbnN0IGxlcnBSYXRlID0gTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuICAgIHRoaXMuaHViYmxlRmFjdG9yICs9ICh0YXJnZXRIdWJibGUgLSB0aGlzLmh1YmJsZUZhY3RvcikgKiBsZXJwUmF0ZTtcbiAgICBpZiAoTWF0aC5hYnModGhpcy5odWJibGVGYWN0b3IgLSB0YXJnZXRIdWJibGUpIDwgMC4wMDUpIHtcbiAgICAgIHRoaXMuaHViYmxlRmFjdG9yID0gdGFyZ2V0SHViYmxlO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnZhbGlkYXRpb25GbGFzaCA+IDApIHtcbiAgICAgIHRoaXMudmFsaWRhdGlvbkZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy52YWxpZGF0aW9uRmxhc2ggLSBkdCAqIDEuNDUpO1xuICAgIH1cblxuICAgIHN0ZXBHYWxheHlQYXJ0aWNsZXModGhpcy5maWVsZCwgdGhpcy5wYXJ0aWNsZXMsIGR0LCB0aGlzLmh1YmJsZUZhY3Rvcik7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZyYW1lKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIGZpZWxkOiB0aGlzLmZpZWxkLFxuICAgICAgcGFydGljbGVzOiB0aGlzLnBhcnRpY2xlcyxcbiAgICAgIHN0cm9rZXM6IHRoaXMuc3Ryb2tlcyxcbiAgICAgIGFjdGl2ZVN0cm9rZTogdGhpcy5hY3RpdmVTdHJva2UsXG4gICAgICBodWJibGVGYWN0b3I6IHRoaXMuaHViYmxlRmFjdG9yLFxuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgdG9vbDogdGhpcy50b29sLFxuICAgICAgcG9pbnRlcldvcmxkOiB0aGlzLnBvaW50ZXJXb3JsZCxcbiAgICAgIHByb2JlUmVhZGluZzogdGhpcy5wcm9iZVJlYWRpbmcsXG4gICAgICB2YWxpZGF0aW9uOiB0aGlzLnZhbGlkYXRpb24sXG4gICAgICB2YWxpZGF0aW9uRmxhc2g6IHRoaXMudmFsaWRhdGlvbkZsYXNoLFxuICAgICAgc2hvd01pc3NlZEhpbnRzOiB0aGlzLnNob3dNaXNzZWRIaW50cyxcbiAgICAgIGlzVGl0bGVTY3JlZW46IHRoaXMuc2NyZWVuID09PSAndGl0bGUnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKG5vd01zOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93TXMgLSB0aGlzLmxhc3RGcmFtZU1zKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gbm93TXM7XG5cbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbiA9PT0gJ3NlY3Rvcl9jb21wbGV0ZScgPyAncGxheWluZycgOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLmxpdmVBY2N1cmFjeSxcbiAgICAgIGxpdmVzOiBMRVZFTFMubGVuZ3RoIC0gdGhpcy5jb21wbGV0ZWRMZXZlbHMuc2l6ZSxcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsTmFtZTogdGhpcy5maWVsZC5sZXZlbC5uYW1lLFxuICAgICAgYWNjdXJhY3k6IHRoaXMubGl2ZUFjY3VyYWN5LFxuICAgICAgdGFyZ2V0QWNjdXJhY3k6IHRoaXMuZmllbGQubGV2ZWwudGFyZ2V0QWNjdXJhY3ksXG4gICAgICB0b29sOiB0aGlzLnRvb2wsXG4gICAgICBodWJibGVTdWJ0cmFjdGVkOiB0aGlzLmh1YmJsZVN1YnRyYWN0ZWQsXG4gICAgICBodWJibGVVbmxvY2tlZDogdGhpcy5maWVsZC5sZXZlbC5odWJibGVVbmxvY2tlZCxcbiAgICAgIHByb2JlVW5sb2NrZWQ6IHRoaXMuZmllbGQubGV2ZWwucHJvYmVVbmxvY2tlZCxcbiAgICAgIHN0cm9rZUNvdW50OiB0aGlzLnN0cm9rZXMubGVuZ3RoLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkTGV2ZWxzKSxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiB0aGlzLnBvaW50ZXJXb3JsZD8ueCA/PyB0aGlzLmZpZWxkLmxldmVsLm1pbGt5V2F5LngsXG4gICAgICAgIHk6IHRoaXMucG9pbnRlcldvcmxkPy55ID8/IHRoaXMuZmllbGQubGV2ZWwubWlsa3lXYXkueSxcbiAgICAgICAgdG9vbDogdGhpcy50b29sLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHNlbGYubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYuc3RhcnRHYW1lKCk7XG4gICAgICB9LFxuICAgICAgbG9hZExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5sb2FkTGV2ZWwoaW5kZXgsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICBzZXRUb29sKHRvb2w6IFRvb2xNb2RlKTogdm9pZCB7XG4gICAgICAgIHNlbGYuc2V0VG9vbCh0b29sKTtcbiAgICAgIH0sXG4gICAgICB0b2dnbGVIdWJibGUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYudG9nZ2xlSHViYmxlKCk7XG4gICAgICB9LFxuICAgICAgdmFsaWRhdGVNYXAoKTogVmFsaWRhdGlvblJlc3VsdCB7XG4gICAgICAgIHJldHVybiBzZWxmLnZhbGlkYXRlTWFwKCk7XG4gICAgICB9LFxuICAgICAgY2xlYXJTdHJva2VzKCk6IHZvaWQge1xuICAgICAgICBzZWxmLmNsZWFyU3Ryb2tlcygpO1xuICAgICAgfSxcbiAgICAgIHNraXBUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5za2lwVHV0b3JpYWwoKTtcbiAgICAgIH0sXG4gICAgICBnZXREaXZpZGVQb2ludHMoKTogVmVjMltdIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZmllbGQuZGl2aWRlUG9pbnRzLm1hcCgocCkgPT4gKHsgeDogcC54LCB5OiBwLnkgfSkpO1xuICAgICAgfSxcbiAgICAgIGFkZFN0cm9rZShwb2ludHM6IFZlYzJbXSk6IHZvaWQge1xuICAgICAgICBpZiAocG9pbnRzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgICAgc2VsZi5zdHJva2VzLnB1c2goeyBpZDogc2VsZi5uZXh0U3Ryb2tlSWQrKywgcG9pbnRzIH0pO1xuICAgICAgICAgIHNlbGYudXBkYXRlTGl2ZUFjY3VyYWN5KCk7XG4gICAgICAgICAgaWYgKHNlbGYudHV0b3JpYWxBY3RpdmUgJiYgc2VsZi50dXRvcmlhbFN0ZXAgPT09IDEpIHtcbiAgICAgICAgICAgIHNlbGYudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgICAgICAgIHNlbGYudWkudXBkYXRlVHV0b3JpYWwodHJ1ZSwgMik7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxubmV3IEdhbGFjdGljV2F0ZXJzaGVkR2FtZSgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JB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
