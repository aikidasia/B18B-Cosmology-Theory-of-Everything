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
  async function deleteState(key) {
    const storage = getPillowfort()?.storage;
    if (storage?.delete) {
      try {
        await callHostStorage(storage, () => storage.delete(key));
        return;
      } catch {
      }
    }
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
    }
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
  var SFX_TRACKS = {
    bgm: "assets/audio/cosmic_theme.mp3",
    click: "assets/audio/sfx_click.wav",
    allocate: "assets/audio/sfx_allocate.wav",
    deallocate: "assets/audio/sfx_deallocate.wav",
    cycle: "assets/audio/sfx_cycle.wav",
    synergy: "assets/audio/sfx_synergy.wav",
    breakthrough: "assets/audio/sfx_breakthrough.wav",
    shortfall: "assets/audio/sfx_shortfall.wav",
    victory: "assets/audio/sfx_victory.wav",
    gameover: "assets/audio/sfx_gameover.wav"
  };
  var CouncilAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.68,
        muteStorageKey: "cosmic_council_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart() {
      this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load(SFX_TRACKS);
      }
      if (!this.bgmStarted && !this.mgr.isMuted()) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 800 });
      }
    }
    play(key) {
      if (this.mgr.isMuted()) return;
      this.mgr.unlock();
      this.mgr.playSfx(key);
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 500 });
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/data.ts
  var MYSTERIES = [
    {
      id: "dark_matter",
      name: "Dark Matter",
      shortName: "Dark Matter",
      color: "#a78bfa",
      tagline: "Invisible cosmic scaffolding holding galaxies together",
      plainExplanation: "Galaxies spin so fast they should fly apart\u2014yet they stay intact! Scientists infer an invisible substance called dark matter adds extra gravity, making up about 85% of all matter in the universe.",
      realWorldNote: "Deep underground labs shield detectors from cosmic rays so they can listen for tiny bumps from dark matter particles.",
      glossaryTerms: ["dark matter", "xenon detector"],
      synergies: [
        { target: "dark_energy", reason: "Mapping dark matter webs clarifies how dark energy stretches space." },
        { target: "quantum_gravity", reason: "Unknown particles beyond the Standard Model point to deeper quantum laws." }
      ],
      angleRad: -Math.PI / 2
      // Top
    },
    {
      id: "dark_energy",
      name: "Dark Energy",
      shortName: "Dark Energy",
      color: "#38bdf8",
      tagline: "Mysterious push accelerating the expansion of space",
      plainExplanation: "Instead of slowing down under gravity, distant galaxies are speeding away from us faster and faster. Dark energy is our name for whatever drives this cosmic acceleration.",
      realWorldNote: "Giant telescopes measure the redshift of exploding stars billions of light-years away to track cosmic expansion history.",
      glossaryTerms: ["dark energy", "redshift"],
      synergies: [
        { target: "hubble_tension", reason: "Understanding dark energy evolution helps reconcile expansion measurements." },
        { target: "quantum_gravity", reason: "Vacuum energy connects empty space directly to quantum gravity." }
      ],
      angleRad: -Math.PI / 2 + 2 * Math.PI / 5
      // Upper right
    },
    {
      id: "hubble_tension",
      name: "Hubble Tension",
      shortName: "Hubble Tension",
      color: "#fbbf24",
      tagline: "Mismatch between cosmic expansion rate measurements",
      plainExplanation: "Two super-accurate ways of measuring how fast the universe expands\u2014looking at the baby universe versus nearby galaxies\u2014give slightly different answers! That disagreement is the Hubble Tension.",
      realWorldNote: "Resolving a 9% measurement mismatch could reveal brand-new physics in the early universe.",
      glossaryTerms: ["Hubble constant", "adaptive optics", "gravitational waves"],
      synergies: [
        { target: "dark_energy", reason: "A precise expansion rate pins down how dark energy behaves over cosmic time." },
        { target: "dark_matter", reason: "Early-universe matter density affects how fast space expanded after the Big Bang." }
      ],
      angleRad: -Math.PI / 2 + 4 * Math.PI / 5
      // Lower right
    },
    {
      id: "quantum_gravity",
      name: "Quantum Gravity",
      shortName: "Quantum Gravity",
      color: "#34d399",
      tagline: "Uniting tiny quantum rules with Einstein\u2019s gravity",
      plainExplanation: "Quantum physics explains atoms; general relativity explains stars and black holes. Inside a black hole or at the Big Bang, both rules apply at once\u2014and right now their equations clash!",
      realWorldNote: "Colliders and space gravitational-wave observatories test spacetime at extreme energies near the Planck scale.",
      glossaryTerms: ["Planck scale", "gravitational waves"],
      synergies: [
        { target: "consciousness", reason: "Fundamental information & quantum coherence theories inspire new tests of physical awareness." },
        { target: "dark_matter", reason: "Unified theories predict new partner particles that could explain dark matter." }
      ],
      angleRad: -Math.PI / 2 + 6 * Math.PI / 5
      // Lower left
    },
    {
      id: "consciousness",
      name: "Consciousness & Physics",
      shortName: "Consciousness",
      color: "#f472b6",
      tagline: "How physical brains and laws give rise to awareness",
      plainExplanation: "Atoms follow mathematical laws of physics, yet trillions of atoms arranged in a human brain experience thoughts, colors, and wonder. How does physical matter produce inner experience?",
      realWorldNote: "Ultra-sensitive quantum sensors and adaptive optical imaging let physicists and neuroscientists test how information flows in living brains.",
      glossaryTerms: ["quantum coherence", "peer review"],
      synergies: [
        { target: "quantum_gravity", reason: "Exploring how observers and information work deepens our view of quantum reality." },
        { target: "hubble_tension", reason: "Information-theoretic statistical tools sharpen how scientists analyze noisy cosmic data." }
      ],
      angleRad: -Math.PI / 2 + 8 * Math.PI / 5
      // Upper left
    }
  ];
  var FACILITIES = [
    {
      id: "collider",
      name: "Future Circular Collider",
      shortName: "Next-Gen Collider",
      spritePath: "assets/sprites/facility_collider.png",
      tierCosts: [0, 3, 6, 9],
      baseRiskPct: 22,
      breakthroughPct: 22,
      targets: [
        { mystery: "quantum_gravity", baseGain: 14 },
        { mystery: "dark_matter", baseGain: 10 },
        { mystery: "consciousness", baseGain: 4 }
      ],
      plainDescription: "A 90-kilometer underground magnetic ring that smashes subatomic particles near light speed to recreate early-universe energies.",
      peerReviewNote: "High discovery ceiling for Quantum Gravity & Dark Matter; magnet cooling requires careful engineering.",
      glossaryTerms: ["Planck scale", "dark matter", "peer review"]
    },
    {
      id: "xenon",
      name: "Deep-Earth Xenon Tank",
      shortName: "Dark-Matter Tank",
      spritePath: "assets/sprites/facility_xenon.png",
      tierCosts: [0, 2, 4, 6],
      baseRiskPct: 14,
      breakthroughPct: 18,
      targets: [
        { mystery: "dark_matter", baseGain: 14 },
        { mystery: "consciousness", baseGain: 11 }
      ],
      plainDescription: "A super-cold tank of liquid xenon buried a mile underground, shielded from interference to catch faint dark-matter flashes and test ultra-quiet quantum coherence.",
      peerReviewNote: "Low risk and cost-effective. Also hosts ultra-shielded quantum bio-coherence experiments for Consciousness.",
      glossaryTerms: ["xenon detector", "dark matter", "quantum coherence"]
    },
    {
      id: "lisa",
      name: "Orbital Laser Array (LISA)",
      shortName: "Space Interferometer",
      spritePath: "assets/sprites/facility_lisa.png",
      tierCosts: [0, 3, 6, 9],
      baseRiskPct: 26,
      breakthroughPct: 26,
      targets: [
        { mystery: "quantum_gravity", baseGain: 12 },
        { mystery: "dark_energy", baseGain: 11 },
        { mystery: "hubble_tension", baseGain: 9 }
      ],
      plainDescription: "Three spacecraft flying in a giant triangle millions of kilometers wide, firing lasers to sense tiny ripples in spacetime called gravitational waves.",
      peerReviewNote: "Highest breakthrough potential across 3 mysteries, with higher orbital alignment uncertainty.",
      glossaryTerms: ["gravitational waves", "Hubble constant", "dark energy"]
    },
    {
      id: "telescope",
      name: "30-Meter Optical Telescope",
      shortName: "30m Telescope",
      spritePath: "assets/sprites/facility_telescope.png",
      tierCosts: [0, 2, 4, 6],
      baseRiskPct: 12,
      breakthroughPct: 16,
      targets: [
        { mystery: "hubble_tension", baseGain: 14 },
        { mystery: "dark_energy", baseGain: 11 },
        { mystery: "consciousness", baseGain: 7 }
      ],
      plainDescription: "A mountain-top giant mirror using laser-guided adaptive optics to cancel atmospheric blur, charting distant galaxies and advancing high-speed neural imaging.",
      peerReviewNote: "Most reliable facility on the board. Steady progress on Hubble Tension, Dark Energy, and optical bio-imaging.",
      glossaryTerms: ["adaptive optics", "redshift", "Hubble constant"]
    }
  ];
  var POLICIES = [
    {
      id: "peer_audit",
      name: "Peer-Review Audit",
      shortName: "Peer Audit ($1B)",
      cost: 1,
      unlockCycle: 1,
      summary: "Independent scientists check facility plans, cutting delay risk by 10% across all projects this cycle.",
      realWorldWorkflow: "Real grant agencies use peer-review panels to spot technical risks before spending billions."
    },
    {
      id: "public_showcase",
      name: "Public Science Showcase",
      shortName: "Outreach ($1B)",
      cost: 1,
      unlockCycle: 1,
      summary: "Host open observatory nights & school livestreams, boosting Public Trust by +10%.",
      realWorldWorkflow: "Publicly funded science thrives when families and students understand what discoveries mean."
    },
    {
      id: "symposium",
      name: "Interdisciplinary Symposium",
      shortName: "Symposium ($2B)",
      cost: 2,
      unlockCycle: 1,
      summary: "Unite physicists & neuroscientists: +8% to Consciousness & +6% to your lowest-progress mystery.",
      realWorldWorkflow: "Cross-field conferences spark unexpected breakthroughs between physics, astronomy, and brain science."
    }
  ];
  var GLOSSARY = [
    {
      key: "dark matter",
      term: "Dark Matter",
      plainDef: "Invisible matter that does not shine or reflect light, but pulls on stars and galaxies with gravity.",
      example: "Like wind you cannot see, we know dark matter is there by watching how galaxies spin."
    },
    {
      key: "dark energy",
      term: "Dark Energy",
      plainDef: "A mysterious energy spread through empty space that pushes the universe to expand faster over time.",
      example: "Imagine tossing a ball up and watching it speed upward instead of slowing down!"
    },
    {
      key: "Hubble constant",
      term: "Hubble Constant",
      plainDef: "The number that tells us how fast space is stretching today. Different methods currently disagree by about 9%.",
      example: "Like two accurate speedometers in the same car showing 67 mph and 73 mph\u2014scientists want to know why!"
    },
    {
      key: "gravitational waves",
      term: "Gravitational Waves",
      plainDef: "Tiny ripples in the fabric of space and time caused by massive cosmic events like colliding black holes.",
      example: "Just like dropping pebbles in a pond makes water ripples, orbiting black holes send ripples across space."
    },
    {
      key: "redshift",
      term: "Redshift",
      plainDef: "When light from a distant galaxy stretches toward redder colors because space expanded while the light traveled to us.",
      example: "Similar to how a siren sounds lower as an ambulance drives away, light shifts redder as galaxies move away."
    },
    {
      key: "xenon detector",
      term: "Xenon Detector",
      plainDef: "A super-clean tank of liquid xenon gas kept deep underground to catch tiny flashes of light if a dark matter particle bumps an atom.",
      example: "Putting it under a mile of rock acts like noise-canceling headphones blocking everyday cosmic radiation."
    },
    {
      key: "Planck scale",
      term: "Planck Scale",
      plainDef: "The unimaginably tiny distance where both quantum mechanics and gravity become equally strong.",
      example: "If an atom were blown up to the size of the entire Milky Way, the Planck scale would still be smaller than a grain of sand."
    },
    {
      key: "adaptive optics",
      term: "Adaptive Optics",
      plainDef: "Smart deformable telescope mirrors that flex hundreds of times per second to undo the twinkle caused by Earth\u2019s atmosphere.",
      example: "Like noise-canceling for starlight\u2014turning blurry twinkling stars into razor-sharp images."
    },
    {
      key: "quantum coherence",
      term: "Quantum Coherence",
      plainDef: "A delicate state where tiny particles stay synchronized like waves marching in step.",
      example: "Scientists test whether warm, noisy environments like brains can protect coherence or rely on classical physics."
    },
    {
      key: "peer review",
      term: "Peer Review",
      plainDef: "When independent experts carefully check an experiment\u2019s math, budget, and safety before funding or publishing results.",
      example: "Think of it as a friendly team of coaches reviewing a game plan to catch mistakes early."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      title: "1. Your 50-Year Discovery Mission",
      text: "Welcome, Chair! The glowing ring on the observatory board shows the 5 biggest unsolved mysteries of modern physics. Your goal is to push all 5 gauges to 100% within 10 five-year cycles (2025\u20132075)."
    },
    {
      title: "2. Allocate Grants Across Mega-Experiments",
      text: "Use the \u2212 and + buttons on the 4 frontier facilities below to assign your $14B cycle budget. Check each card\u2019s Peer-Review Risk badge\u2014higher-risk labs can score huge breakthroughs, while low-risk labs give steady gains."
    },
    {
      title: "3. Unlock Discovery Synergies",
      text: "Physics mysteries are connected! When any mystery reaches 50% (Major Clue) or 100% (Solved!), glowing constellation beams light up and boost research speed on linked mysteries by +20% to +35%."
    },
    {
      title: "4. Protect Public Trust & Start!",
      text: "Leaving labs unfunded for 2 cycles, hoarding unspent grants, or hitting big delays causes a Funding Shortfall that lowers Public Trust. If Trust hits 0%, the Council loses its charter. Tap \u201CRun 5-Year Cycle\u201D when ready!"
    }
  ];
  var CONCEPT_BRIEFINGS = {
    first_synergy: {
      id: "first_synergy",
      kicker: "New System Unlocked: Discovery Synergy",
      title: "A Clue Lights Up the Cosmic Web!",
      paragraphs: [
        "One of your mysteries crossed 50% progress, unlocking a Major Clue! Notice the glowing energy beam now linking it to neighboring mysteries on the observatory board.",
        "Connected mysteries now gain +20% bonus research speed (+35% once a linked mystery reaches 100%). Real physics works the same way: a breakthrough in one lab often gives another team the missing piece!"
      ],
      realWorldTip: "Real-World Link: Measuring gravitational waves from colliding neutron stars helped astronomers independently check the Hubble constant!"
    },
    first_shortfall: {
      id: "first_shortfall",
      kicker: "Council Alert: Funding Shortfall",
      title: "Managing Public Trust & Risk",
      paragraphs: [
        "A funding shortfall or calibration delay lowered Public Trust this cycle. Taxpayers and international partners expect steady stewardship of multibillion-dollar labs.",
        "To rebuild Trust, solve mysteries (each 100% breakthrough restores +12% Trust!), avoid leaving facilities idle for 2 cycles in a row, or run a Public Science Showcase ($1B) or Peer-Review Audit ($1B)."
      ],
      realWorldTip: "Real-World Link: Major science councils publish open progress reports and hold public outreach events so communities see how frontier research benefits everyone."
    },
    first_breakthrough: {
      id: "first_breakthrough",
      kicker: "Historic Breakthrough!",
      title: "A Cosmic Mystery Solved (100%)",
      paragraphs: [
        "Congratulations, Chair! You reached 100% on a fundamental mystery of the universe! Public Trust surged by +12%, and its synergy links are now at full power (+35% boost to connected mysteries).",
        "Shift your future grant budgets toward the remaining unsolved mysteries to complete all five before the year 2075!"
      ],
      realWorldTip: "Real-World Link: Historic breakthroughs\u2014like detecting the Higgs boson or first gravitational waves\u2014took decades of patient international teamwork."
    },
    council_workflow: {
      id: "council_workflow",
      kicker: "Council Workflow Tip",
      title: "Using Peer Review & Science Policy",
      paragraphs: [
        "As Chair, you don\u2019t just sign checks\u2014you guide how science is practiced! Each cycle you can activate one Council Policy at the bottom bar:",
        "\u2022 Peer-Review Audit ($1B): Cuts calibration delay risk by 10% across all facilities.\n\u2022 Public Science Showcase ($1B): Boosts Public Trust by +10%.\n\u2022 Interdisciplinary Symposium ($2B): Accelerates Consciousness & your lowest mystery."
      ],
      realWorldTip: "Real-World Link: Balancing hardware budgets with peer review, outreach, and cross-disciplinary conferences is a core skill of real science leadership."
    }
  };
  var REAL_WORLD_REFLECTIONS = [
    "Did you know? The real Large Hadron Collider circulates protons 11,245 times every second through superconducting magnets colder than deep space.",
    "Did you know? Underground xenon detectors sit under more than a kilometer of mountain rock to block stray cosmic rays.",
    "Did you know? Space gravitational-wave lasers must measure distance changes smaller than a single atom across millions of kilometers!",
    "Did you know? Adaptive optics mirrors on 30-meter-class telescopes flex up to 1,000 times per second to erase atmospheric twinkle.",
    "Did you know? Over 10,000 scientists and engineers from 100+ countries collaborate on modern particle physics experiments.",
    "Did you know? Solving the Hubble Tension could uncover brand-new physics from the first 380,000 years after the Big Bang.",
    "Did you know? Technologies invented for observatories and colliders helped create medical MRI scanners, touchscreens, and the World Wide Web!",
    "Did you know? Peer review is how scientists double-check each other\u2019s work so discoveries are trustworthy and repeatable.",
    "Did you know? Studying consciousness bridges physics, biology, computer science, and philosophy in one of science\u2019s greatest open quests.",
    "Did you know? Celebrating what we do NOT know yet is the starting point of every great scientific career!"
  ];
  function getMysteryById(id) {
    return MYSTERIES.find((m) => m.id === id) ?? MYSTERIES[0];
  }
  function getFacilityById(id) {
    return FACILITIES.find((f) => f.id === id) ?? FACILITIES[0];
  }

  // src/boardCanvas.ts
  var ObservatoryBoardCanvas = class {
    canvas;
    ctx;
    bgImage;
    bgLoaded = false;
    stars = [];
    particles = [];
    shockwaves = [];
    time = 0;
    width = 1280;
    height = 720;
    dpr = 1;
    nodePositions = [];
    hoveredNode = null;
    displayProgress = {
      dark_matter: 0,
      dark_energy: 0,
      hubble_tension: 0,
      quantum_gravity: 0,
      consciousness: 0
    };
    onMysteryClick;
    getSafeBounds;
    constructor(canvas, onMysteryClick, getSafeBounds) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable");
      this.ctx = ctx;
      this.onMysteryClick = onMysteryClick;
      this.getSafeBounds = getSafeBounds;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/backgrounds/observatory_board.png";
      for (let i = 0; i < 65; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.7 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.4
        });
      }
      this.resize();
      this.bindPointerEvents();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    bindPointerEvents() {
      const pickNode = (clientX, clientY) => {
        for (const n of this.nodePositions) {
          const dx = clientX - n.x;
          const dy = clientY - n.y;
          if (dx * dx + dy * dy <= (n.radius + 14) * (n.radius + 14)) {
            return n.id;
          }
        }
        return null;
      };
      this.canvas.addEventListener("pointermove", (e) => {
        const hit = pickNode(e.clientX, e.clientY);
        this.hoveredNode = hit;
        this.canvas.style.cursor = hit ? "pointer" : "default";
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        const hit = pickNode(e.clientX, e.clientY);
        if (hit) {
          this.onMysteryClick(hit);
        }
      });
    }
    triggerCelebration(mysteryId, color) {
      const pos = this.nodePositions.find((n) => n.id === mysteryId);
      const cx = pos ? pos.x : this.width / 2;
      const cy = pos ? pos.y : this.height * 0.4;
      this.shockwaves.push({
        x: cx,
        y: cy,
        radius: 16,
        maxRadius: Math.min(this.width, this.height) * 0.34,
        color,
        alpha: 0.95
      });
      this.shockwaves.push({
        x: cx,
        y: cy,
        radius: 8,
        maxRadius: Math.min(this.width, this.height) * 0.22,
        color: "#fbbf24",
        alpha: 0.9
      });
      for (let i = 0; i < 48; i++) {
        const angle = Math.PI * 2 * i / 48 + (Math.random() - 0.5) * 0.25;
        const speed = 70 + Math.random() * 190;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.7,
          color: i % 3 === 0 ? "#fbbf24" : color,
          size: 2.2 + Math.random() * 3.5
        });
      }
    }
    triggerCyclePulse() {
      const bounds = this.getSafeBounds();
      const cy = (bounds.top + bounds.bottom) / 2;
      this.shockwaves.push({
        x: this.width / 2,
        y: cy,
        radius: 20,
        maxRadius: Math.min(this.width, bounds.bottom - bounds.top) * 0.55,
        color: "#38bdf8",
        alpha: 0.55
      });
    }
    update(dt, state) {
      this.time += dt;
      for (const m of MYSTERIES) {
        const target = state.progress[m.id];
        const cur = this.displayProgress[m.id];
        this.displayProgress[m.id] = cur + (target - cur) * Math.min(1, dt * 6);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.28, dt);
        p.vy *= Math.pow(0.28, dt);
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const s = this.shockwaves[i];
        s.radius += (s.maxRadius - s.radius) * Math.min(1, dt * 3.8);
        s.alpha -= dt * 0.9;
        if (s.alpha <= 0.02) {
          this.shockwaves.splice(i, 1);
        }
      }
    }
    render(state) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);
      if (this.bgLoaded) {
        const imgRatio = this.bgImage.width / this.bgImage.height;
        const viewRatio = w / h;
        let drawW = w;
        let drawH = h;
        let ox = 0;
        let oy = 0;
        if (viewRatio > imgRatio) {
          drawH = w / imgRatio;
          oy = (h - drawH) / 2;
        } else {
          drawW = h * imgRatio;
          ox = (w - drawW) / 2;
        }
        ctx.drawImage(this.bgImage, ox, oy, drawW, drawH);
        ctx.fillStyle = "rgba(6, 12, 24, 0.34)";
        ctx.fillRect(0, 0, w, h);
      } else {
        const grad = ctx.createRadialGradient(w / 2, h * 0.4, 20, w / 2, h * 0.5, Math.max(w, h) * 0.7);
        grad.addColorStop(0, "#132544");
        grad.addColorStop(1, "#060c18");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      for (const s of this.stars) {
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
        ctx.fillStyle = `rgba(226, 240, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      const bounds = this.getSafeBounds();
      const availH = Math.max(120, bounds.bottom - bounds.top);
      const cx = w / 2;
      const cy = bounds.top + availH / 2;
      const isTight = availH < 170 || w < 520;
      const ringRx = Math.min(w * 0.36, availH * (w > h ? 0.85 : 0.44), 310);
      const ringRy = Math.min(availH * 0.34, ringRx * 0.78, 138);
      const nodeRadius = isTight ? 24 : Math.max(28, Math.min(38, availH * 0.14));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.16)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx * 1.05, ringRy * 1.05, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.15)";
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx * 0.72, ringRy * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      if (state.screen === "title") {
        this.nodePositions = [];
        return;
      }
      const useHorizontalRow = availH < 175 && w > 520;
      if (useHorizontalRow) {
        const span = Math.min(w - 110, 680);
        const startX = cx - span / 2;
        const stepX = span / (MYSTERIES.length - 1);
        this.nodePositions = MYSTERIES.map((m, i) => ({
          id: m.id,
          x: startX + i * stepX,
          y: cy - 6 + (i % 2 === 0 ? -8 : 8),
          radius: Math.max(20, Math.min(24, availH * 0.24))
        }));
      } else {
        this.nodePositions = MYSTERIES.map((m) => ({
          id: m.id,
          x: cx + Math.cos(m.angleRad) * ringRx,
          y: cy + Math.sin(m.angleRad) * ringRy,
          radius: nodeRadius
        }));
      }
      const posMap = /* @__PURE__ */ new Map();
      for (const np of this.nodePositions) posMap.set(np.id, np);
      for (const m of MYSTERIES) {
        const fromPos = posMap.get(m.id);
        const fromProg = state.progress[m.id];
        const active = fromProg >= 50;
        const superActive = fromProg >= 100;
        for (const syn of m.synergies) {
          const toPos = posMap.get(syn.target);
          if (!toPos) continue;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(fromPos.x, fromPos.y);
          ctx.lineTo(toPos.x, toPos.y);
          if (active) {
            ctx.strokeStyle = superActive ? "#fbbf24" : m.color;
            ctx.lineWidth = superActive ? 2.6 : 1.8;
            ctx.globalAlpha = superActive ? 0.85 : 0.6;
            ctx.shadowColor = m.color;
            ctx.shadowBlur = 10;
            ctx.stroke();
            const t = (this.time * (superActive ? 0.55 : 0.35) + m.angleRad) % 1;
            const px = fromPos.x + (toPos.x - fromPos.x) * t;
            const py = fromPos.y + (toPos.y - fromPos.y) * t;
            ctx.fillStyle = "#ffffff";
            ctx.globalAlpha = 0.95;
            ctx.beginPath();
            ctx.arc(px, py, superActive ? 3.5 : 2.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 6]);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      const totalSolved = MYSTERIES.filter((m) => state.progress[m.id] >= 100).length;
      ctx.save();
      const corePulse = 0.85 + 0.15 * Math.sin(this.time * 2.2);
      const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34 * corePulse);
      coreGrad.addColorStop(0, totalSolved >= 5 ? "rgba(251, 191, 36, 0.55)" : "rgba(56, 189, 248, 0.32)");
      coreGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 34 * corePulse, 0, Math.PI * 2);
      ctx.fill();
      if (!isTight) {
        ctx.fillStyle = "rgba(226, 232, 240, 0.78)";
        ctx.font = '700 11px "Chakra Petch", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("SYNERGY WEB", cx, cy - 6);
        ctx.fillStyle = "#fbbf24";
        ctx.font = '700 12px "Space Mono", monospace';
        ctx.fillText(`${totalSolved}/5 SOLVED`, cx, cy + 9);
      }
      ctx.restore();
      for (const m of MYSTERIES) {
        const np = posMap.get(m.id);
        const pct = Math.round(this.displayProgress[m.id]);
        const frac = Math.max(0, Math.min(1, this.displayProgress[m.id] / 100));
        const isHovered = this.hoveredNode === m.id;
        const isSolved = state.progress[m.id] >= 100;
        ctx.save();
        if (isSolved || isHovered) {
          const auraR = np.radius + (isSolved ? 12 + 3 * Math.sin(this.time * 4) : 9);
          const aura = ctx.createRadialGradient(np.x, np.y, np.radius * 0.5, np.x, np.y, auraR);
          aura.addColorStop(0, isSolved ? "rgba(251, 191, 36, 0.45)" : "rgba(56, 189, 248, 0.35)");
          aura.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(np.x, np.y, auraR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(9, 17, 34, 0.92)";
        ctx.beginPath();
        ctx.arc(np.x, np.y, np.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(np.x, np.y, np.radius - 3, 0, Math.PI * 2);
        ctx.stroke();
        if (frac > 5e-3) {
          ctx.strokeStyle = isSolved ? "#fbbf24" : m.color;
          ctx.lineWidth = 5;
          ctx.lineCap = "round";
          ctx.shadowColor = isSolved ? "#fbbf24" : m.color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(np.x, np.y, np.radius - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        ctx.fillStyle = isSolved ? "#fde68a" : "#ffffff";
        ctx.font = `700 ${isTight ? 12 : 14}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isSolved ? "100%" : `${pct}%`, np.x, np.y);
        const labelY = np.y + np.radius + (isTight ? 12 : 15);
        ctx.font = `700 ${isTight ? 11 : 12.5}px "Chakra Petch", sans-serif`;
        const labelText = m.shortName;
        const textW = ctx.measureText(labelText).width;
        const padX = 7;
        const boxH = isTight ? 18 : 20;
        ctx.fillStyle = "rgba(8, 15, 30, 0.88)";
        ctx.strokeStyle = isSolved ? "rgba(251, 191, 36, 0.7)" : "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 1;
        this.roundRect(ctx, np.x - textW / 2 - padX, labelY - boxH / 2, textW + padX * 2, boxH, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isSolved ? "#fde68a" : "#f1f5f9";
        ctx.fillText(labelText, np.x, labelY + 0.5);
        ctx.restore();
      }
      for (const s of this.shockwaves) {
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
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

  // src/simulation.ts
  var TIER_LABELS = ["Idle", "Standard", "Priority", "Mega-Push"];
  var TIER_MULTIPLIERS = [0, 1, 1.75, 2.45];
  function createInitialState() {
    return {
      schemaVersion: 1,
      screen: "title",
      cycle: 1,
      maxCycles: 10,
      startYear: 2025,
      publicTrust: 75,
      budgetTotal: 14,
      allocations: {
        collider: 1,
        xenon: 1,
        lisa: 1,
        telescope: 1
      },
      unfundedStreak: {
        collider: 0,
        xenon: 0,
        lisa: 0,
        telescope: 0
      },
      selectedPolicy: "none",
      progress: {
        dark_matter: 0,
        dark_energy: 0,
        hubble_tension: 0,
        quantum_gravity: 0,
        consciousness: 0
      },
      seenBriefings: [],
      tutorialActive: true,
      tutorialStep: 0,
      score: 0,
      breakthroughCount: 0,
      shortfallCount: 0
    };
  }
  function hydrateState(raw) {
    const base = createInitialState();
    if (!raw || typeof raw !== "object") return base;
    const r = raw;
    const progress = { ...base.progress };
    if (r.progress && typeof r.progress === "object") {
      for (const m of MYSTERIES) {
        const val = r.progress[m.id];
        if (typeof val === "number" && Number.isFinite(val)) {
          progress[m.id] = Math.max(0, Math.min(100, val));
        }
      }
    }
    const allocations = { ...base.allocations };
    const unfundedStreak = { ...base.unfundedStreak };
    for (const f of FACILITIES) {
      const aVal = r.allocations ? r.allocations[f.id] : void 0;
      if (typeof aVal === "number" && Number.isFinite(aVal)) {
        allocations[f.id] = Math.max(0, Math.min(3, Math.round(aVal)));
      }
      const uVal = r.unfundedStreak ? r.unfundedStreak[f.id] : void 0;
      if (typeof uVal === "number" && Number.isFinite(uVal)) {
        unfundedStreak[f.id] = Math.max(0, Math.round(uVal));
      }
    }
    const validPolicy = r.selectedPolicy === "peer_audit" || r.selectedPolicy === "public_showcase" || r.selectedPolicy === "symposium" ? r.selectedPolicy : "none";
    return {
      ...base,
      cycle: Number.isFinite(r.cycle) ? Math.max(1, Math.min(10, Math.round(r.cycle))) : base.cycle,
      publicTrust: Number.isFinite(r.publicTrust) ? Math.max(0, Math.min(100, Math.round(r.publicTrust))) : base.publicTrust,
      budgetTotal: Number.isFinite(r.budgetTotal) ? Math.max(8, Math.round(r.budgetTotal)) : base.budgetTotal,
      allocations,
      unfundedStreak,
      selectedPolicy: validPolicy,
      progress,
      seenBriefings: Array.isArray(r.seenBriefings) ? r.seenBriefings.filter((x) => typeof x === "string") : [],
      tutorialActive: typeof r.tutorialActive === "boolean" ? r.tutorialActive : false,
      tutorialStep: Number.isFinite(r.tutorialStep) ? Math.max(0, Math.round(r.tutorialStep)) : 0,
      score: Number.isFinite(r.score) ? Math.max(0, Math.round(r.score)) : 0,
      breakthroughCount: Number.isFinite(r.breakthroughCount) ? Math.max(0, Math.round(r.breakthroughCount)) : 0,
      shortfallCount: Number.isFinite(r.shortfallCount) ? Math.max(0, Math.round(r.shortfallCount)) : 0,
      screen: "title"
      // Always open cleanly on title with Continue option
    };
  }
  function computeCycleBudget(publicTrust) {
    let budget = 14;
    if (publicTrust >= 80) budget += 2;
    else if (publicTrust < 40) budget -= 2;
    return budget;
  }
  function getPolicyCost(policyId) {
    const p = POLICIES.find((x) => x.id === policyId);
    return p ? p.cost : 0;
  }
  function getAllocatedCost(state) {
    let sum = getPolicyCost(state.selectedPolicy);
    for (const f of FACILITIES) {
      const tier = state.allocations[f.id] ?? 0;
      sum += f.tierCosts[tier] ?? 0;
    }
    return sum;
  }
  function getRemainingBudget(state) {
    return state.budgetTotal - getAllocatedCost(state);
  }
  function getSolvedCount(state) {
    return MYSTERIES.filter((m) => state.progress[m.id] >= 100).length;
  }
  function getSynergyBonusFor(progress, targetMystery) {
    let bonusFraction = 0;
    const activeSources = [];
    for (const source of MYSTERIES) {
      if (source.id === targetMystery) continue;
      const linksToTarget = source.synergies.some((s) => s.target === targetMystery);
      if (!linksToTarget) continue;
      const p = progress[source.id];
      if (p >= 100) {
        bonusFraction += 0.35;
        activeSources.push({ from: source.id, pct: 35 });
      } else if (p >= 50) {
        bonusFraction += 0.2;
        activeSources.push({ from: source.id, pct: 20 });
      }
    }
    return { bonusFraction, activeSources };
  }
  function executeGrantCycle(state, rng = Math.random) {
    const cycleCompleted = state.cycle;
    const yearStart = state.startYear + (cycleCompleted - 1) * 5;
    const yearEnd = yearStart + 5;
    const entries = [];
    const prevProgress = { ...state.progress };
    let trustDelta = 0;
    let hadShortfall = false;
    const spent = getAllocatedCost(state);
    const unspent = Math.max(0, state.budgetTotal - spent);
    const unspentRatio = state.budgetTotal > 0 ? unspent / state.budgetTotal : 0;
    const prevSynergyCounts = {
      dark_matter: prevProgress.dark_matter >= 50 ? 1 : 0,
      dark_energy: prevProgress.dark_energy >= 50 ? 1 : 0,
      hubble_tension: prevProgress.hubble_tension >= 50 ? 1 : 0,
      quantum_gravity: prevProgress.quantum_gravity >= 50 ? 1 : 0,
      consciousness: prevProgress.consciousness >= 50 ? 1 : 0
    };
    const riskReduction = state.selectedPolicy === "peer_audit" ? 10 : 0;
    if (state.selectedPolicy === "peer_audit") {
      entries.push({
        kind: "good",
        text: "Peer-Review Audit: Independent panels reviewed blueprints, cutting calibration delay risk by 10%."
      });
    } else if (state.selectedPolicy === "public_showcase") {
      trustDelta += 10;
      entries.push({
        kind: "good",
        text: "Public Science Showcase: Global observatory livestreams inspired families & schools (+10% Public Trust)."
      });
    } else if (state.selectedPolicy === "symposium") {
      state.progress.consciousness = Math.min(100, state.progress.consciousness + 8);
      const unsolved = MYSTERIES.filter((m) => state.progress[m.id] < 100).sort(
        (a, b) => state.progress[a.id] - state.progress[b.id]
      );
      const lowest = unsolved[0];
      if (lowest) {
        state.progress[lowest.id] = Math.min(100, state.progress[lowest.id] + 6);
        entries.push({
          kind: "synergy",
          text: `Interdisciplinary Symposium: Physicists & neuroscientists shared insights (+8% Consciousness, +6% ${lowest.shortName}).`
        });
      } else {
        entries.push({
          kind: "synergy",
          text: "Interdisciplinary Symposium: Cross-field teams accelerated Consciousness research (+8%)."
        });
      }
    }
    for (const facility of FACILITIES) {
      const tier = state.allocations[facility.id] ?? 0;
      if (tier === 0) {
        state.unfundedStreak[facility.id] = (state.unfundedStreak[facility.id] ?? 0) + 1;
        if (state.unfundedStreak[facility.id] >= 2) {
          hadShortfall = true;
          trustDelta -= 7;
          state.shortfallCount += 1;
          entries.push({
            kind: "warn",
            text: `Funding Shortfall \u2014 ${facility.shortName}: Idle for ${state.unfundedStreak[facility.id]} straight cycles. Partner nations questioned the delay (-7% Trust).`
          });
        } else {
          entries.push({
            kind: "neutral",
            text: `${facility.shortName}: Standby mode ($0B). Fund it next cycle to avoid a staffing shortfall.`
          });
        }
        continue;
      }
      state.unfundedStreak[facility.id] = 0;
      const effectiveRisk = Math.max(4, facility.baseRiskPct - riskReduction + (tier === 3 ? 4 : 0));
      const roll = rng() * 100;
      let outcomeMult = 1;
      let outcomeLabel = "Nominal Run";
      let entryKind = "neutral";
      if (roll < effectiveRisk) {
        outcomeMult = 0.55;
        outcomeLabel = "Calibration Delay";
        entryKind = "warn";
        hadShortfall = true;
        state.shortfallCount += 1;
        const penalty = tier >= 3 ? 6 : 4;
        trustDelta -= penalty;
      } else if (roll > 100 - facility.breakthroughPct) {
        outcomeMult = 1.45;
        outcomeLabel = "Breakthrough Surge!";
        entryKind = "good";
        trustDelta += 4;
      }
      const tierMult = TIER_MULTIPLIERS[tier];
      const gainsText = [];
      for (const target of facility.targets) {
        if (state.progress[target.mystery] >= 100) continue;
        const { bonusFraction } = getSynergyBonusFor(prevProgress, target.mystery);
        const rawGain = target.baseGain * tierMult * outcomeMult * (1 + bonusFraction);
        const gain = Math.max(2, Math.round(rawGain));
        state.progress[target.mystery] = Math.min(100, state.progress[target.mystery] + gain);
        const mDef = getMysteryById(target.mystery);
        const synTag = bonusFraction > 0 ? ` (+${Math.round(bonusFraction * 100)}% syn)` : "";
        gainsText.push(`${mDef.shortName} +${gain}%${synTag}`);
      }
      if (gainsText.length === 0) {
        entries.push({
          kind: "good",
          text: `${facility.shortName} (${TIER_LABELS[tier]}): Published open verification data for already-solved mysteries (+2% Trust).`
        });
        trustDelta += 2;
      } else {
        const trustTag = outcomeLabel === "Calibration Delay" ? ` (-${tier >= 3 ? 6 : 4}% Trust)` : outcomeLabel === "Breakthrough Surge!" ? " (+4% Trust)" : "";
        entries.push({
          kind: entryKind,
          text: `${facility.shortName} (${outcomeLabel}${trustTag}): ${gainsText.join(", ")}.`
        });
      }
    }
    if (unspentRatio > 0.4 && getSolvedCount(state) < 5) {
      hadShortfall = true;
      state.shortfallCount += 1;
      trustDelta -= 6;
      entries.push({
        kind: "warn",
        text: `Unspent Grant Shortfall: $${unspent}B went unused this cycle. Lawmakers trimmed enthusiasm (-6% Trust).`
      });
    }
    const newlySolved = [];
    const newSynergies = [];
    for (const m of MYSTERIES) {
      const before = prevProgress[m.id];
      const after = state.progress[m.id];
      if (before < 50 && after >= 50 && after < 100 && prevSynergyCounts[m.id] === 0) {
        const targets = m.synergies.map((s) => getMysteryById(s.target).shortName).join(" & ");
        newSynergies.push(`${m.shortName} hit 50% Major Clue! Synergy beam unlocked (+20% speed to ${targets}).`);
        entries.push({
          kind: "synergy",
          text: `Synergy Unlocked: ${m.shortName} Major Clue now boosts ${targets} by +20%!`
        });
      }
      if (before < 100 && after >= 100) {
        newlySolved.push(m.id);
        state.breakthroughCount += 1;
        trustDelta += 12;
        const targets = m.synergies.map((s) => getMysteryById(s.target).shortName).join(" & ");
        newSynergies.push(`${m.shortName} SOLVED (100%)! Full synergy power (+35% to ${targets}).`);
        entries.push({
          kind: "good",
          text: `HISTORIC BREAKTHROUGH: ${m.name} solved (100%)! Public Trust +12% & +35% synergy to ${targets}!`
        });
      }
    }
    state.publicTrust = Math.max(0, Math.min(100, state.publicTrust + trustDelta));
    const totalPct = MYSTERIES.reduce((acc, m) => acc + state.progress[m.id], 0);
    const solvedCount = getSolvedCount(state);
    state.score = Math.round(
      totalPct * 10 + solvedCount * 500 + state.publicTrust * 15 + (state.maxCycles - cycleCompleted) * 120
    );
    if (solvedCount >= 5) {
      state.screen = "victory";
    } else if (state.publicTrust <= 0 || cycleCompleted >= state.maxCycles) {
      state.screen = "gameover";
    } else {
      state.cycle += 1;
      state.budgetTotal = computeCycleBudget(state.publicTrust);
      state.selectedPolicy = "none";
      while (getAllocatedCost(state) > state.budgetTotal) {
        const highestFacility = [...FACILITIES].sort(
          (a, b) => state.allocations[b.id] - state.allocations[a.id]
        )[0];
        if (state.allocations[highestFacility.id] > 0) {
          state.allocations[highestFacility.id] -= 1;
        } else {
          break;
        }
      }
    }
    const reflection = REAL_WORLD_REFLECTIONS[(cycleCompleted - 1) % REAL_WORLD_REFLECTIONS.length];
    return {
      cycleCompleted,
      yearStart,
      yearEnd,
      entries,
      trustDelta,
      newlySolved,
      newSynergies,
      hadShortfall,
      realWorldReflection: reflection
    };
  }

  // src/main.ts
  var SAVE_KEY = "cosmic_council_run_v1";
  var RECORD_KEY = "cosmic_council_records_v1";
  var CosmicDiscoveryApp = class {
    state = createInitialState();
    records = { bestScore: 0, victories: 0, fastestCycles: null };
    audio = new CouncilAudio();
    board;
    paused = false;
    lastTs = 0;
    pendingBriefings = [];
    modalOpen = false;
    hasSavedRun = false;
    // DOM Elements
    elTopHud = document.getElementById("top-hud");
    elBottomDeck = document.getElementById("bottom-deck");
    elBoardHint = document.getElementById("board-hint-chip");
    elTitleOverlay = document.getElementById("title-overlay");
    elBtnStart = document.getElementById("btn-start-game");
    elBtnContinue = document.getElementById("btn-continue-game");
    elHudYear = document.getElementById("hud-year");
    elHudCycle = document.getElementById("hud-cycle");
    elHudBudget = document.getElementById("hud-budget");
    elHudTrust = document.getElementById("hud-trust");
    elHudTrustBar = document.getElementById("hud-trust-bar");
    elHudSolved = document.getElementById("hud-solved");
    elBtnGlossary = document.getElementById("btn-glossary");
    elBtnMute = document.getElementById("btn-mute");
    elFacilitiesGrid = document.getElementById("facilities-grid");
    elDirectivesContainer = document.getElementById("directives-container");
    elBtnAdvance = document.getElementById("btn-advance-cycle");
    elTutorialCard = document.getElementById("tutorial-card");
    elTutorialStepTag = document.getElementById("tutorial-step-tag");
    elTutorialTitle = document.getElementById("tutorial-title");
    elTutorialText = document.getElementById("tutorial-text");
    elBtnTutorialNext = document.getElementById("btn-tutorial-next");
    elBtnTutorialSkip = document.getElementById("btn-tutorial-skip");
    elModalBackdrop = document.getElementById("modal-backdrop");
    elModalCard = document.getElementById("modal-card");
    elModalKicker = document.getElementById("modal-kicker");
    elModalTitle = document.getElementById("modal-title");
    elModalBody = document.getElementById("modal-body");
    elModalFooter = document.getElementById("modal-footer");
    elBtnModalClose = document.getElementById("btn-modal-close");
    constructor() {
      const canvas = document.getElementById("board-canvas");
      this.board = new ObservatoryBoardCanvas(
        canvas,
        (mysteryId) => this.handleMysteryNodeClick(mysteryId),
        () => this.computeSafeBoardBounds()
      );
      this.bindUIEvents();
      this.registerWindowHandle();
      void this.initAsync();
      this.startLoop();
    }
    async initAsync() {
      try {
        await document.fonts.ready;
      } catch {
      }
      const [savedRun, savedRec] = await Promise.all([
        loadState(SAVE_KEY, null),
        loadState(RECORD_KEY, { bestScore: 0, victories: 0, fastestCycles: null })
      ]);
      if (savedRec && typeof savedRec === "object") {
        this.records = {
          bestScore: Number.isFinite(savedRec.bestScore) ? savedRec.bestScore : 0,
          victories: Number.isFinite(savedRec.victories) ? savedRec.victories : 0,
          fastestCycles: typeof savedRec.fastestCycles === "number" ? savedRec.fastestCycles : null
        };
      }
      if (savedRun && typeof savedRun === "object" && savedRun.cycle >= 1 && savedRun.cycle <= 10) {
        this.hasSavedRun = true;
        this.state = hydrateState(savedRun);
        this.elBtnContinue.classList.remove("hidden");
      }
      registerAutoSave(
        () => ({
          [SAVE_KEY]: this.state.screen === "playing" ? this.state : null,
          [RECORD_KEY]: this.records
        }),
        { intervalMs: 1e4 }
      );
      this.updateMuteButton();
      this.renderAllUI();
    }
    computeSafeBoardBounds() {
      const h = window.innerHeight;
      if (this.state.screen === "title") {
        return { top: 40, bottom: h - 40 };
      }
      const spacer = document.getElementById("board-spacer");
      if (spacer) {
        const r = spacer.getBoundingClientRect();
        if (r.height > 40) {
          return { top: r.top + 8, bottom: r.bottom - 8 };
        }
      }
      const topRect = this.elTopHud.getBoundingClientRect();
      const botRect = this.elBottomDeck.getBoundingClientRect();
      const top = Math.max(60, (topRect.height > 0 ? topRect.bottom : 64) + 12);
      const bottom = Math.min(h - 140, (botRect.height > 0 ? botRect.top : h - 220) - 10);
      return { top, bottom: Math.max(top + 80, bottom) };
    }
    bindUIEvents() {
      window.addEventListener("resize", () => {
        this.board.resize();
      });
      this.elBtnStart.addEventListener("click", () => {
        void this.startNewRun();
      });
      this.elBtnContinue.addEventListener("click", () => {
        void this.continueSavedRun();
      });
      this.elBtnGlossary.addEventListener("click", () => {
        this.audio.play("click");
        this.openGlossaryModal();
      });
      this.elBtnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.elBtnAdvance.addEventListener("click", () => {
        this.handleAdvanceCycle();
      });
      this.elBtnTutorialNext.addEventListener("click", () => {
        this.audio.play("click");
        if (this.state.tutorialStep + 1 < TUTORIAL_STEPS.length) {
          this.state.tutorialStep += 1;
        } else {
          this.state.tutorialActive = false;
        }
        this.renderTutorial();
        this.syncHandle();
      });
      this.elBtnTutorialSkip.addEventListener("click", () => {
        this.audio.play("click");
        this.state.tutorialActive = false;
        this.renderTutorial();
        this.syncHandle();
      });
      this.elBtnModalClose.addEventListener("click", () => {
        this.audio.play("click");
        this.closeModal();
      });
      this.elModalBackdrop.addEventListener("click", (e) => {
        if (e.target === this.elModalBackdrop) {
          this.audio.play("click");
          this.closeModal();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && this.modalOpen) {
          this.closeModal();
        }
      });
    }
    startNewRun() {
      void this.audio.unlockAndStart().then(() => this.audio.play("allocate"));
      this.state = createInitialState();
      this.state.screen = "playing";
      this.state.tutorialActive = true;
      this.state.tutorialStep = 0;
      this.hasSavedRun = false;
      void deleteState(SAVE_KEY);
      this.showGameplayChrome();
      this.renderAllUI();
      this.syncHandle();
    }
    continueSavedRun() {
      void this.audio.unlockAndStart().then(() => this.audio.play("click"));
      this.state.screen = "playing";
      this.showGameplayChrome();
      this.renderAllUI();
      this.syncHandle();
    }
    showGameplayChrome() {
      this.elTitleOverlay.classList.add("hidden");
      this.elTopHud.classList.remove("hidden");
      this.elBottomDeck.classList.remove("hidden");
      this.elBoardHint.classList.remove("hidden");
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.elBtnMute.textContent = muted ? "Sound: Off" : "Sound: On";
    }
    adjustFacilityTier(facilityId, delta) {
      const f = getFacilityById(facilityId);
      const curTier = this.state.allocations[facilityId];
      const nextTier = Math.max(0, Math.min(3, curTier + delta));
      if (nextTier === curTier) return;
      const costDiff = f.tierCosts[nextTier] - f.tierCosts[curTier];
      if (costDiff > getRemainingBudget(this.state)) return;
      this.state.allocations[facilityId] = nextTier;
      this.audio.play(delta > 0 ? "allocate" : "deallocate");
      navigator.vibrate?.(10);
      this.renderAllUI();
      this.syncHandle();
    }
    togglePolicy(policyId) {
      const next = this.state.selectedPolicy === policyId ? "none" : policyId;
      const prevCost = POLICIES.find((p) => p.id === this.state.selectedPolicy)?.cost ?? 0;
      const nextCost = POLICIES.find((p) => p.id === next)?.cost ?? 0;
      if (nextCost - prevCost > getRemainingBudget(this.state)) return;
      this.state.selectedPolicy = next;
      this.audio.play(next === "none" ? "deallocate" : "allocate");
      this.renderAllUI();
      this.syncHandle();
    }
    handleAdvanceCycle() {
      if (this.state.screen !== "playing") return;
      if (this.state.tutorialActive) {
        this.state.tutorialActive = false;
        this.renderTutorial();
      }
      this.audio.play("cycle");
      this.board.triggerCyclePulse();
      const summary = executeGrantCycle(this.state);
      if (summary.newlySolved.length > 0) {
        this.audio.play("breakthrough");
        for (const mId of summary.newlySolved) {
          const m = getMysteryById(mId);
          this.board.triggerCelebration(mId, m.color);
        }
        navigator.vibrate?.([20, 40, 30]);
      } else if (summary.newSynergies.length > 0) {
        this.audio.play("synergy");
      } else if (summary.hadShortfall) {
        this.audio.play("shortfall");
      }
      this.enqueueBriefingIfNew("first_breakthrough", summary.newlySolved.length > 0);
      this.enqueueBriefingIfNew("first_synergy", summary.newSynergies.length > 0);
      this.enqueueBriefingIfNew("first_shortfall", summary.hadShortfall);
      this.enqueueBriefingIfNew("council_workflow", this.state.cycle === 2 && this.state.screen === "playing");
      const postScreen = this.state.screen;
      if (postScreen === "victory" || postScreen === "gameover") {
        if (this.state.score > this.records.bestScore) {
          this.records.bestScore = this.state.score;
        }
        if (postScreen === "victory") {
          this.records.victories += 1;
          if (this.records.fastestCycles === null || summary.cycleCompleted < this.records.fastestCycles) {
            this.records.fastestCycles = summary.cycleCompleted;
          }
          this.audio.play("victory");
        } else {
          this.audio.play("gameover");
        }
        void saveState(RECORD_KEY, this.records);
        void deleteState(SAVE_KEY);
      } else {
        void saveState(SAVE_KEY, this.state);
      }
      this.renderAllUI();
      this.syncHandle();
      this.openCycleSummaryModal(summary);
    }
    enqueueBriefingIfNew(id, condition) {
      if (!condition) return;
      if (this.state.seenBriefings.includes(id)) return;
      const b = CONCEPT_BRIEFINGS[id];
      if (!b) return;
      this.state.seenBriefings.push(id);
      this.pendingBriefings.push(b);
    }
    renderAllUI() {
      const currentYear = this.state.startYear + (this.state.cycle - 1) * 5;
      const remBudget = getRemainingBudget(this.state);
      const solved = getSolvedCount(this.state);
      this.elHudYear.textContent = `${currentYear}`;
      this.elHudCycle.textContent = `(${this.state.cycle}/${this.state.maxCycles})`;
      this.elHudBudget.textContent = `$${remBudget}B / $${this.state.budgetTotal}B`;
      this.elHudTrust.textContent = `${this.state.publicTrust}%`;
      this.elHudTrust.className = `stat-value ${this.state.publicTrust >= 60 ? "emerald" : this.state.publicTrust >= 35 ? "gold" : "danger"}`;
      this.elHudTrustBar.style.width = `${this.state.publicTrust}%`;
      this.elHudTrustBar.style.background = this.state.publicTrust >= 60 ? "linear-gradient(90deg, #34d399, #38bdf8)" : this.state.publicTrust >= 35 ? "linear-gradient(90deg, #f59e0b, #fbbf24)" : "linear-gradient(90deg, #ef4444, #f87171)";
      this.elHudSolved.textContent = `${solved}/5`;
      this.renderFacilities();
      this.renderPolicies();
      this.renderTutorial();
    }
    renderFacilities() {
      const rem = getRemainingBudget(this.state);
      const auditBonus = this.state.selectedPolicy === "peer_audit" ? 10 : 0;
      this.elFacilitiesGrid.innerHTML = "";
      for (const f of FACILITIES) {
        const tier = this.state.allocations[f.id];
        const cost = f.tierCosts[tier];
        const nextCostDiff = tier < 3 ? f.tierCosts[tier + 1] - cost : 999;
        const canInc = tier < 3 && nextCostDiff <= rem;
        const canDec = tier > 0;
        const effRisk = Math.max(4, f.baseRiskPct - auditBonus + (tier === 3 ? 4 : 0));
        const riskClass = effRisk <= 15 ? "low" : effRisk >= 24 ? "high" : "";
        const idleWarning = this.state.unfundedStreak[f.id] >= 1 && tier === 0;
        const card = document.createElement("div");
        card.className = `facility-card ${tier > 0 ? "funded" : ""} ${idleWarning ? "shortfall-risk" : ""}`;
        const targetsHtml = f.targets.map((t) => {
          const m = getMysteryById(t.mystery);
          return `<span class="target-chip" style="border-color:${m.color}66;color:${m.color}">${m.shortName}</span>`;
        }).join("");
        card.innerHTML = `
        <div class="facility-head">
          <img class="facility-thumb" src="${f.spritePath}" alt="${f.shortName}" />
          <div class="facility-meta">
            <div class="facility-name">${f.shortName}</div>
            <div class="facility-risk">
              <span class="risk-badge ${riskClass}">Risk ${effRisk}%</span>
              ${idleWarning ? '<span style="color:#fca5a5;font-weight:700">Idle Risk!</span>' : ""}
            </div>
          </div>
          <button class="info-mini-btn" type="button" data-info="${f.id}" title="Peer-Review Report & Details">?</button>
        </div>
        <div class="facility-targets">${targetsHtml}</div>
        <div class="facility-controls">
          <div class="stepper">
            <button class="step-btn" type="button" data-dec="${f.id}" ${canDec ? "" : "disabled"} aria-label="Decrease ${f.shortName} funding">&minus;</button>
            <div class="tier-readout">
              <span class="tier-label">${TIER_LABELS[tier]}</span>
              <span class="tier-cost">$${cost}B</span>
            </div>
            <button class="step-btn" type="button" data-inc="${f.id}" ${canInc ? "" : "disabled"} aria-label="Increase ${f.shortName} funding">+</button>
          </div>
        </div>
      `;
        card.querySelector(`[data-dec="${f.id}"]`)?.addEventListener("click", () => this.adjustFacilityTier(f.id, -1));
        card.querySelector(`[data-inc="${f.id}"]`)?.addEventListener("click", () => this.adjustFacilityTier(f.id, 1));
        card.querySelector(`[data-info="${f.id}"]`)?.addEventListener("click", () => {
          this.audio.play("click");
          this.openFacilityModal(f.id);
        });
        this.elFacilitiesGrid.appendChild(card);
      }
    }
    renderPolicies() {
      const rem = getRemainingBudget(this.state);
      const activePolicyCost = POLICIES.find((p) => p.id === this.state.selectedPolicy)?.cost ?? 0;
      this.elDirectivesContainer.innerHTML = '<span class="directive-title">Council Policy:</span>';
      for (const p of POLICIES) {
        const active = this.state.selectedPolicy === p.id;
        const affordable = active || p.cost - activePolicyCost <= rem;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `directive-btn ${active ? "active" : ""}`;
        btn.textContent = p.shortName;
        btn.title = p.summary;
        btn.disabled = !affordable;
        if (!affordable) btn.style.opacity = "0.45";
        btn.addEventListener("click", () => this.togglePolicy(p.id));
        this.elDirectivesContainer.appendChild(btn);
      }
    }
    renderTutorial() {
      if (this.state.screen !== "playing" || !this.state.tutorialActive) {
        this.elTutorialCard.classList.add("hidden");
        if (this.state.screen === "playing") {
          this.elBoardHint.classList.remove("hidden");
        }
        return;
      }
      const step = TUTORIAL_STEPS[this.state.tutorialStep];
      if (!step) {
        this.elTutorialCard.classList.add("hidden");
        this.elBoardHint.classList.remove("hidden");
        return;
      }
      this.elBoardHint.classList.add("hidden");
      this.elTutorialCard.classList.remove("hidden");
      this.elTutorialStepTag.textContent = `Interactive Tour \u2022 Step ${this.state.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
      this.elTutorialTitle.textContent = step.title;
      this.elTutorialText.textContent = step.text;
      this.elBtnTutorialNext.textContent = this.state.tutorialStep + 1 === TUTORIAL_STEPS.length ? "Begin Grant Term!" : "Next \u2192";
    }
    handleMysteryNodeClick(mysteryId) {
      if (this.state.screen !== "playing" || this.modalOpen) return;
      this.audio.play("click");
      const m = getMysteryById(mysteryId);
      const pct = this.state.progress[mysteryId];
      const { bonusFraction, activeSources } = getSynergyBonusFor(this.state.progress, mysteryId);
      const outgoingHtml = m.synergies.map((s) => {
        const target = getMysteryById(s.target);
        return `<div class="report-row synergy"><strong>Boosts ${target.name}:</strong> ${s.reason}</div>`;
      }).join("");
      const activeInHtml = activeSources.length > 0 ? `<div class="report-row good"><strong>Active Incoming Synergy (+${Math.round(bonusFraction * 100)}% speed):</strong> ${activeSources.map((a) => `${getMysteryById(a.from).shortName} (+${a.pct}%)`).join(", ")}</div>` : `<div class="report-row"><strong>Incoming Synergy:</strong> None yet. Push connected mysteries to 50% (Major Clue) to unlock speed bonuses!</div>`;
      const glossaryHtml = this.buildGlossaryButtonsHtml(m.glossaryTerms);
      this.openModal({
        kicker: `Mystery Progress: ${pct}% ${pct >= 100 ? "\u2022 SOLVED!" : pct >= 50 ? "\u2022 Major Clue Active" : ""}`,
        title: m.name,
        borderClass: pct >= 100 ? "gold-border" : "",
        bodyHtml: `
        <p><strong>${m.tagline}</strong></p>
        <p>${m.plainExplanation}</p>
        ${activeInHtml}
        <div class="report-list">${outgoingHtml}</div>
        <div class="realworld-box"><strong>Real-World Physics:</strong> ${m.realWorldNote}</div>
        ${glossaryHtml}
      `,
        footerButtons: [{ label: "Back to Board", primary: true, onClick: () => this.closeModal() }]
      });
    }
    openFacilityModal(facilityId) {
      const f = getFacilityById(facilityId);
      const glossaryHtml = this.buildGlossaryButtonsHtml(f.glossaryTerms);
      const targetsList = f.targets.map((t) => `${getMysteryById(t.mystery).name} (Base +${t.baseGain}% / cycle)`).join("<br/>");
      this.openModal({
        kicker: "Peer-Review Facility Dossier",
        title: f.name,
        bodyHtml: `
        <p>${f.plainDescription}</p>
        <div class="report-row"><strong>Target Mysteries:</strong><br/>${targetsList}</div>
        <div class="report-row"><strong>Peer-Review Risk Report:</strong> ${f.baseRiskPct}% delay chance &bull; ${f.breakthroughPct}% breakthrough surge chance.<br/><em>${f.peerReviewNote}</em></div>
        <div class="report-row"><strong>Funding Tiers:</strong> Idle ($0B) &bull; Standard ($${f.tierCosts[1]}B) &bull; Priority ($${f.tierCosts[2]}B) &bull; Mega-Push ($${f.tierCosts[3]}B)</div>
        ${glossaryHtml}
      `,
        footerButtons: [{ label: "Got It", primary: true, onClick: () => this.closeModal() }]
      });
    }
    openCycleSummaryModal(summary) {
      const rowsHtml = summary.entries.map((e) => `<div class="report-row ${e.kind}">${e.text}</div>`).join("");
      const trustSign = summary.trustDelta >= 0 ? `+${summary.trustDelta}%` : `${summary.trustDelta}%`;
      const isEnd = this.state.screen === "victory" || this.state.screen === "gameover";
      const nextAction = () => {
        this.closeModal();
        if (this.state.screen === "victory" || this.state.screen === "gameover") {
          this.openEndGameModal();
        } else {
          this.flushNextBriefing();
        }
      };
      this.openModal({
        kicker: `Cycle ${summary.cycleCompleted} Complete (${summary.yearStart}\u2013${summary.yearEnd})`,
        title: summary.newlySolved.length > 0 ? "Breakthrough Achieved!" : summary.hadShortfall ? "Progress & Shortfall Report" : "5-Year Discovery Report",
        borderClass: summary.newlySolved.length > 0 ? "gold-border" : summary.hadShortfall ? "danger-border" : "",
        bodyHtml: `
        <p><strong>Public Trust Change:</strong> ${trustSign} (Now ${this.state.publicTrust}%)</p>
        <div class="report-list">${rowsHtml}</div>
        <div class="realworld-box">${summary.realWorldReflection}</div>
      `,
        footerButtons: [
          {
            label: isEnd ? "View Final Legacy \u2192" : "Continue to Next Cycle \u2192",
            primary: true,
            onClick: nextAction
          }
        ]
      });
    }
    flushNextBriefing() {
      if (this.pendingBriefings.length === 0) return;
      const b = this.pendingBriefings.shift();
      this.openModal({
        kicker: b.kicker,
        title: b.title,
        borderClass: "gold-border",
        bodyHtml: `
        ${b.paragraphs.map((p) => `<p>${p.replace(/\n/g, "<br/>")}</p>`).join("")}
        <div class="realworld-box">${b.realWorldTip}</div>
      `,
        footerButtons: [
          {
            label: "Understood!",
            primary: true,
            onClick: () => {
              this.closeModal();
              this.flushNextBriefing();
            }
          }
        ]
      });
    }
    openEndGameModal() {
      const won = this.state.screen === "victory";
      const solved = getSolvedCount(this.state);
      const reason = won ? `Remarkable leadership, Chair! Your 50-year council cracked all 5 fundamental mysteries of modern physics with ${this.state.publicTrust}% Public Trust remaining!` : this.state.publicTrust <= 0 ? `Public Trust dropped to 0%, and international partners suspended the Council charter after solving ${solved}/5 mysteries.` : `The 50-year grant era (2025\u20132075) concluded with ${solved}/5 cosmic mysteries fully solved. Future generations will build on your clues!`;
      this.openModal({
        kicker: won ? "Historic Scientific Triumph" : "50-Year Grant Term Concluded",
        title: won ? "Theory of Everything Unlocked!" : "Council Charter Complete",
        borderClass: won ? "gold-border" : "danger-border",
        bodyHtml: `
        <p>${reason}</p>
        <div class="report-list">
          <div class="report-row good"><strong>Final Council Score:</strong> ${this.state.score} (Best: ${this.records.bestScore})</div>
          <div class="report-row"><strong>Mysteries Solved:</strong> ${solved} / 5 &bull; <strong>Final Public Trust:</strong> ${this.state.publicTrust}%</div>
          <div class="report-row"><strong>Breakthroughs:</strong> ${this.state.breakthroughCount} &bull; <strong>Shortfalls Survived:</strong> ${this.state.shortfallCount}</div>
        </div>
        <div class="realworld-box">Thank you for exploring what science doesn\u2019t know yet! Try balancing low-risk observatories with bold high-synergy colliders on your next 50-year term.</div>
      `,
        footerButtons: [
          {
            label: "Start New 50-Year Term",
            primary: true,
            onClick: () => {
              this.closeModal();
              void this.startNewRun();
            }
          }
        ]
      });
    }
    openGlossaryModal(highlightKey) {
      const items = GLOSSARY.map((g) => {
        const hl = highlightKey && g.key.toLowerCase() === highlightKey.toLowerCase();
        return `
        <div class="glossary-item" style="${hl ? "border-color:#fbbf24;box-shadow:0 0 12px rgba(251,191,36,0.28);" : ""}">
          <div class="glossary-item-title">${g.term}</div>
          <div class="glossary-item-def">${g.plainDef}<br/><em style="color:#93c5fd">Example: ${g.example}</em></div>
        </div>
      `;
      }).join("");
      this.openModal({
        kicker: "Plain-Language Guide (K\u201312 & Parents)",
        title: "Physics Discovery Glossary",
        bodyHtml: `<div class="glossary-list">${items}</div>`,
        footerButtons: [{ label: "Close Glossary", primary: true, onClick: () => this.closeModal() }]
      });
    }
    buildGlossaryButtonsHtml(terms) {
      if (terms.length === 0) return "";
      const chips = terms.map((t) => `<button type="button" class="glossary-term-btn" data-glossary="${t}">${t}</button>`).join(" ");
      return `<p style="margin-top:10px;font-size:13px;color:#94a3b8">Tap to define: ${chips}</p>`;
    }
    openModal(opts) {
      this.modalOpen = true;
      this.elModalCard.className = `modal-card ${opts.borderClass ?? ""}`;
      this.elModalKicker.textContent = opts.kicker;
      this.elModalTitle.textContent = opts.title;
      this.elModalBody.innerHTML = opts.bodyHtml;
      this.elModalFooter.innerHTML = "";
      this.elModalBody.querySelectorAll("[data-glossary]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.play("click");
          this.openGlossaryModal(btn.dataset.glossary);
        });
      });
      for (const b of opts.footerButtons) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = b.primary ? "primary-cta gold-cta" : "icon-btn";
        btn.textContent = b.label;
        btn.addEventListener("click", () => {
          this.audio.play("click");
          b.onClick();
        });
        this.elModalFooter.appendChild(btn);
      }
      this.elModalBackdrop.classList.remove("hidden");
    }
    closeModal() {
      this.modalOpen = false;
      this.elModalBackdrop.classList.add("hidden");
    }
    startLoop() {
      const tick = (ts) => {
        if (!this.lastTs) this.lastTs = ts;
        const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastTs) / 1e3));
        this.lastTs = ts;
        if (!this.paused) {
          this.board.update(dt, this.state);
          this.board.render(this.state);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.state.screen,
          score: this.state.score,
          lives: this.state.publicTrust,
          cycle: this.state.cycle,
          publicTrust: this.state.publicTrust,
          solvedCount: getSolvedCount(this.state),
          budgetRemaining: getRemainingBudget(this.state),
          tutorialActive: this.state.tutorialActive,
          player: { role: "Council Chair", trust: this.state.publicTrust }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            this.board.update(1 / 60, this.state);
          }
          this.board.render(this.state);
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        advanceCycleForTest: () => {
          this.handleAdvanceCycle();
        }
      };
    }
    syncHandle() {
      if (!window.game) return;
      window.game.state.screen = this.state.screen;
      window.game.state.score = this.state.score;
      window.game.state.lives = this.state.publicTrust;
      window.game.state.cycle = this.state.cycle;
      window.game.state.publicTrust = this.state.publicTrust;
      window.game.state.solvedCount = getSolvedCount(this.state);
      window.game.state.budgetRemaining = getRemainingBudget(this.state);
      window.game.state.tutorialActive = this.state.tutorialActive;
      window.game.state.player.trust = this.state.publicTrust;
    }
  };
  new CosmicDiscoveryApp();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvYm9hcmRDYW52YXMudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2xpY2snXG4gIHwgJ2FsbG9jYXRlJ1xuICB8ICdkZWFsbG9jYXRlJ1xuICB8ICdjeWNsZSdcbiAgfCAnc3luZXJneSdcbiAgfCAnYnJlYWt0aHJvdWdoJ1xuICB8ICdzaG9ydGZhbGwnXG4gIHwgJ3ZpY3RvcnknXG4gIHwgJ2dhbWVvdmVyJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPFNmeEtleSB8ICdiZ20nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vY29zbWljX3RoZW1lLm1wMycsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICBhbGxvY2F0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfYWxsb2NhdGUud2F2JyxcbiAgZGVhbGxvY2F0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfZGVhbGxvY2F0ZS53YXYnLFxuICBjeWNsZTogJ2Fzc2V0cy9hdWRpby9zZnhfY3ljbGUud2F2JyxcbiAgc3luZXJneTogJ2Fzc2V0cy9hdWRpby9zZnhfc3luZXJneS53YXYnLFxuICBicmVha3Rocm91Z2g6ICdhc3NldHMvYXVkaW8vc2Z4X2JyZWFrdGhyb3VnaC53YXYnLFxuICBzaG9ydGZhbGw6ICdhc3NldHMvYXVkaW8vc2Z4X3Nob3J0ZmFsbC53YXYnLFxuICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG4gIGdhbWVvdmVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9nYW1lb3Zlci53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIENvdW5jaWxBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb3NtaWNfY291bmNpbF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgdW5sb2NrQW5kU3RhcnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZChTRlhfVFJBQ0tTKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQgJiYgIXRoaXMubWdyLmlzTXV0ZWQoKSkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDgwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5KTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWdyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiB0aGlzLmxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNTAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIENvbmNlcHRCcmllZmluZyxcbiAgRmFjaWxpdHlEZWYsXG4gIEdsb3NzYXJ5RW50cnksXG4gIE15c3RlcnlEZWYsXG4gIFBvbGljeURlZixcbiAgVHV0b3JpYWxTdGVwLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE1ZU1RFUklFUzogTXlzdGVyeURlZltdID0gW1xuICB7XG4gICAgaWQ6ICdkYXJrX21hdHRlcicsXG4gICAgbmFtZTogJ0RhcmsgTWF0dGVyJyxcbiAgICBzaG9ydE5hbWU6ICdEYXJrIE1hdHRlcicsXG4gICAgY29sb3I6ICcjYTc4YmZhJyxcbiAgICB0YWdsaW5lOiAnSW52aXNpYmxlIGNvc21pYyBzY2FmZm9sZGluZyBob2xkaW5nIGdhbGF4aWVzIHRvZ2V0aGVyJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0dhbGF4aWVzIHNwaW4gc28gZmFzdCB0aGV5IHNob3VsZCBmbHkgYXBhcnRcdTIwMTR5ZXQgdGhleSBzdGF5IGludGFjdCEgU2NpZW50aXN0cyBpbmZlciBhbiBpbnZpc2libGUgc3Vic3RhbmNlIGNhbGxlZCBkYXJrIG1hdHRlciBhZGRzIGV4dHJhIGdyYXZpdHksIG1ha2luZyB1cCBhYm91dCA4NSUgb2YgYWxsIG1hdHRlciBpbiB0aGUgdW5pdmVyc2UuJyxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ0RlZXAgdW5kZXJncm91bmQgbGFicyBzaGllbGQgZGV0ZWN0b3JzIGZyb20gY29zbWljIHJheXMgc28gdGhleSBjYW4gbGlzdGVuIGZvciB0aW55IGJ1bXBzIGZyb20gZGFyayBtYXR0ZXIgcGFydGljbGVzLicsXG4gICAgZ2xvc3NhcnlUZXJtczogWydkYXJrIG1hdHRlcicsICd4ZW5vbiBkZXRlY3RvciddLFxuICAgIHN5bmVyZ2llczogW1xuICAgICAgeyB0YXJnZXQ6ICdkYXJrX2VuZXJneScsIHJlYXNvbjogJ01hcHBpbmcgZGFyayBtYXR0ZXIgd2VicyBjbGFyaWZpZXMgaG93IGRhcmsgZW5lcmd5IHN0cmV0Y2hlcyBzcGFjZS4nIH0sXG4gICAgICB7IHRhcmdldDogJ3F1YW50dW1fZ3Jhdml0eScsIHJlYXNvbjogJ1Vua25vd24gcGFydGljbGVzIGJleW9uZCB0aGUgU3RhbmRhcmQgTW9kZWwgcG9pbnQgdG8gZGVlcGVyIHF1YW50dW0gbGF3cy4nIH0sXG4gICAgXSxcbiAgICBhbmdsZVJhZDogLU1hdGguUEkgLyAyLCAvLyBUb3BcbiAgfSxcbiAge1xuICAgIGlkOiAnZGFya19lbmVyZ3knLFxuICAgIG5hbWU6ICdEYXJrIEVuZXJneScsXG4gICAgc2hvcnROYW1lOiAnRGFyayBFbmVyZ3knLFxuICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgdGFnbGluZTogJ015c3RlcmlvdXMgcHVzaCBhY2NlbGVyYXRpbmcgdGhlIGV4cGFuc2lvbiBvZiBzcGFjZScsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdJbnN0ZWFkIG9mIHNsb3dpbmcgZG93biB1bmRlciBncmF2aXR5LCBkaXN0YW50IGdhbGF4aWVzIGFyZSBzcGVlZGluZyBhd2F5IGZyb20gdXMgZmFzdGVyIGFuZCBmYXN0ZXIuIERhcmsgZW5lcmd5IGlzIG91ciBuYW1lIGZvciB3aGF0ZXZlciBkcml2ZXMgdGhpcyBjb3NtaWMgYWNjZWxlcmF0aW9uLicsXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdHaWFudCB0ZWxlc2NvcGVzIG1lYXN1cmUgdGhlIHJlZHNoaWZ0IG9mIGV4cGxvZGluZyBzdGFycyBiaWxsaW9ucyBvZiBsaWdodC15ZWFycyBhd2F5IHRvIHRyYWNrIGNvc21pYyBleHBhbnNpb24gaGlzdG9yeS4nLFxuICAgIGdsb3NzYXJ5VGVybXM6IFsnZGFyayBlbmVyZ3knLCAncmVkc2hpZnQnXSxcbiAgICBzeW5lcmdpZXM6IFtcbiAgICAgIHsgdGFyZ2V0OiAnaHViYmxlX3RlbnNpb24nLCByZWFzb246ICdVbmRlcnN0YW5kaW5nIGRhcmsgZW5lcmd5IGV2b2x1dGlvbiBoZWxwcyByZWNvbmNpbGUgZXhwYW5zaW9uIG1lYXN1cmVtZW50cy4nIH0sXG4gICAgICB7IHRhcmdldDogJ3F1YW50dW1fZ3Jhdml0eScsIHJlYXNvbjogJ1ZhY3V1bSBlbmVyZ3kgY29ubmVjdHMgZW1wdHkgc3BhY2UgZGlyZWN0bHkgdG8gcXVhbnR1bSBncmF2aXR5LicgfSxcbiAgICBdLFxuICAgIGFuZ2xlUmFkOiAtTWF0aC5QSSAvIDIgKyAoMiAqIE1hdGguUEkpIC8gNSwgLy8gVXBwZXIgcmlnaHRcbiAgfSxcbiAge1xuICAgIGlkOiAnaHViYmxlX3RlbnNpb24nLFxuICAgIG5hbWU6ICdIdWJibGUgVGVuc2lvbicsXG4gICAgc2hvcnROYW1lOiAnSHViYmxlIFRlbnNpb24nLFxuICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgdGFnbGluZTogJ01pc21hdGNoIGJldHdlZW4gY29zbWljIGV4cGFuc2lvbiByYXRlIG1lYXN1cmVtZW50cycsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdUd28gc3VwZXItYWNjdXJhdGUgd2F5cyBvZiBtZWFzdXJpbmcgaG93IGZhc3QgdGhlIHVuaXZlcnNlIGV4cGFuZHNcdTIwMTRsb29raW5nIGF0IHRoZSBiYWJ5IHVuaXZlcnNlIHZlcnN1cyBuZWFyYnkgZ2FsYXhpZXNcdTIwMTRnaXZlIHNsaWdodGx5IGRpZmZlcmVudCBhbnN3ZXJzISBUaGF0IGRpc2FncmVlbWVudCBpcyB0aGUgSHViYmxlIFRlbnNpb24uJyxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ1Jlc29sdmluZyBhIDklIG1lYXN1cmVtZW50IG1pc21hdGNoIGNvdWxkIHJldmVhbCBicmFuZC1uZXcgcGh5c2ljcyBpbiB0aGUgZWFybHkgdW5pdmVyc2UuJyxcbiAgICBnbG9zc2FyeVRlcm1zOiBbJ0h1YmJsZSBjb25zdGFudCcsICdhZGFwdGl2ZSBvcHRpY3MnLCAnZ3Jhdml0YXRpb25hbCB3YXZlcyddLFxuICAgIHN5bmVyZ2llczogW1xuICAgICAgeyB0YXJnZXQ6ICdkYXJrX2VuZXJneScsIHJlYXNvbjogJ0EgcHJlY2lzZSBleHBhbnNpb24gcmF0ZSBwaW5zIGRvd24gaG93IGRhcmsgZW5lcmd5IGJlaGF2ZXMgb3ZlciBjb3NtaWMgdGltZS4nIH0sXG4gICAgICB7IHRhcmdldDogJ2RhcmtfbWF0dGVyJywgcmVhc29uOiAnRWFybHktdW5pdmVyc2UgbWF0dGVyIGRlbnNpdHkgYWZmZWN0cyBob3cgZmFzdCBzcGFjZSBleHBhbmRlZCBhZnRlciB0aGUgQmlnIEJhbmcuJyB9LFxuICAgIF0sXG4gICAgYW5nbGVSYWQ6IC1NYXRoLlBJIC8gMiArICg0ICogTWF0aC5QSSkgLyA1LCAvLyBMb3dlciByaWdodFxuICB9LFxuICB7XG4gICAgaWQ6ICdxdWFudHVtX2dyYXZpdHknLFxuICAgIG5hbWU6ICdRdWFudHVtIEdyYXZpdHknLFxuICAgIHNob3J0TmFtZTogJ1F1YW50dW0gR3Jhdml0eScsXG4gICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICB0YWdsaW5lOiAnVW5pdGluZyB0aW55IHF1YW50dW0gcnVsZXMgd2l0aCBFaW5zdGVpblx1MjAxOXMgZ3Jhdml0eScsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdRdWFudHVtIHBoeXNpY3MgZXhwbGFpbnMgYXRvbXM7IGdlbmVyYWwgcmVsYXRpdml0eSBleHBsYWlucyBzdGFycyBhbmQgYmxhY2sgaG9sZXMuIEluc2lkZSBhIGJsYWNrIGhvbGUgb3IgYXQgdGhlIEJpZyBCYW5nLCBib3RoIHJ1bGVzIGFwcGx5IGF0IG9uY2VcdTIwMTRhbmQgcmlnaHQgbm93IHRoZWlyIGVxdWF0aW9ucyBjbGFzaCEnLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnQ29sbGlkZXJzIGFuZCBzcGFjZSBncmF2aXRhdGlvbmFsLXdhdmUgb2JzZXJ2YXRvcmllcyB0ZXN0IHNwYWNldGltZSBhdCBleHRyZW1lIGVuZXJnaWVzIG5lYXIgdGhlIFBsYW5jayBzY2FsZS4nLFxuICAgIGdsb3NzYXJ5VGVybXM6IFsnUGxhbmNrIHNjYWxlJywgJ2dyYXZpdGF0aW9uYWwgd2F2ZXMnXSxcbiAgICBzeW5lcmdpZXM6IFtcbiAgICAgIHsgdGFyZ2V0OiAnY29uc2Npb3VzbmVzcycsIHJlYXNvbjogJ0Z1bmRhbWVudGFsIGluZm9ybWF0aW9uICYgcXVhbnR1bSBjb2hlcmVuY2UgdGhlb3JpZXMgaW5zcGlyZSBuZXcgdGVzdHMgb2YgcGh5c2ljYWwgYXdhcmVuZXNzLicgfSxcbiAgICAgIHsgdGFyZ2V0OiAnZGFya19tYXR0ZXInLCByZWFzb246ICdVbmlmaWVkIHRoZW9yaWVzIHByZWRpY3QgbmV3IHBhcnRuZXIgcGFydGljbGVzIHRoYXQgY291bGQgZXhwbGFpbiBkYXJrIG1hdHRlci4nIH0sXG4gICAgXSxcbiAgICBhbmdsZVJhZDogLU1hdGguUEkgLyAyICsgKDYgKiBNYXRoLlBJKSAvIDUsIC8vIExvd2VyIGxlZnRcbiAgfSxcbiAge1xuICAgIGlkOiAnY29uc2Npb3VzbmVzcycsXG4gICAgbmFtZTogJ0NvbnNjaW91c25lc3MgJiBQaHlzaWNzJyxcbiAgICBzaG9ydE5hbWU6ICdDb25zY2lvdXNuZXNzJyxcbiAgICBjb2xvcjogJyNmNDcyYjYnLFxuICAgIHRhZ2xpbmU6ICdIb3cgcGh5c2ljYWwgYnJhaW5zIGFuZCBsYXdzIGdpdmUgcmlzZSB0byBhd2FyZW5lc3MnLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnQXRvbXMgZm9sbG93IG1hdGhlbWF0aWNhbCBsYXdzIG9mIHBoeXNpY3MsIHlldCB0cmlsbGlvbnMgb2YgYXRvbXMgYXJyYW5nZWQgaW4gYSBodW1hbiBicmFpbiBleHBlcmllbmNlIHRob3VnaHRzLCBjb2xvcnMsIGFuZCB3b25kZXIuIEhvdyBkb2VzIHBoeXNpY2FsIG1hdHRlciBwcm9kdWNlIGlubmVyIGV4cGVyaWVuY2U/JyxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ1VsdHJhLXNlbnNpdGl2ZSBxdWFudHVtIHNlbnNvcnMgYW5kIGFkYXB0aXZlIG9wdGljYWwgaW1hZ2luZyBsZXQgcGh5c2ljaXN0cyBhbmQgbmV1cm9zY2llbnRpc3RzIHRlc3QgaG93IGluZm9ybWF0aW9uIGZsb3dzIGluIGxpdmluZyBicmFpbnMuJyxcbiAgICBnbG9zc2FyeVRlcm1zOiBbJ3F1YW50dW0gY29oZXJlbmNlJywgJ3BlZXIgcmV2aWV3J10sXG4gICAgc3luZXJnaWVzOiBbXG4gICAgICB7IHRhcmdldDogJ3F1YW50dW1fZ3Jhdml0eScsIHJlYXNvbjogJ0V4cGxvcmluZyBob3cgb2JzZXJ2ZXJzIGFuZCBpbmZvcm1hdGlvbiB3b3JrIGRlZXBlbnMgb3VyIHZpZXcgb2YgcXVhbnR1bSByZWFsaXR5LicgfSxcbiAgICAgIHsgdGFyZ2V0OiAnaHViYmxlX3RlbnNpb24nLCByZWFzb246ICdJbmZvcm1hdGlvbi10aGVvcmV0aWMgc3RhdGlzdGljYWwgdG9vbHMgc2hhcnBlbiBob3cgc2NpZW50aXN0cyBhbmFseXplIG5vaXN5IGNvc21pYyBkYXRhLicgfSxcbiAgICBdLFxuICAgIGFuZ2xlUmFkOiAtTWF0aC5QSSAvIDIgKyAoOCAqIE1hdGguUEkpIC8gNSwgLy8gVXBwZXIgbGVmdFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEZBQ0lMSVRJRVM6IEZhY2lsaXR5RGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ2NvbGxpZGVyJyxcbiAgICBuYW1lOiAnRnV0dXJlIENpcmN1bGFyIENvbGxpZGVyJyxcbiAgICBzaG9ydE5hbWU6ICdOZXh0LUdlbiBDb2xsaWRlcicsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2ZhY2lsaXR5X2NvbGxpZGVyLnBuZycsXG4gICAgdGllckNvc3RzOiBbMCwgMywgNiwgOV0sXG4gICAgYmFzZVJpc2tQY3Q6IDIyLFxuICAgIGJyZWFrdGhyb3VnaFBjdDogMjIsXG4gICAgdGFyZ2V0czogW1xuICAgICAgeyBteXN0ZXJ5OiAncXVhbnR1bV9ncmF2aXR5JywgYmFzZUdhaW46IDE0IH0sXG4gICAgICB7IG15c3Rlcnk6ICdkYXJrX21hdHRlcicsIGJhc2VHYWluOiAxMCB9LFxuICAgICAgeyBteXN0ZXJ5OiAnY29uc2Npb3VzbmVzcycsIGJhc2VHYWluOiA0IH0sXG4gICAgXSxcbiAgICBwbGFpbkRlc2NyaXB0aW9uOlxuICAgICAgJ0EgOTAta2lsb21ldGVyIHVuZGVyZ3JvdW5kIG1hZ25ldGljIHJpbmcgdGhhdCBzbWFzaGVzIHN1YmF0b21pYyBwYXJ0aWNsZXMgbmVhciBsaWdodCBzcGVlZCB0byByZWNyZWF0ZSBlYXJseS11bml2ZXJzZSBlbmVyZ2llcy4nLFxuICAgIHBlZXJSZXZpZXdOb3RlOlxuICAgICAgJ0hpZ2ggZGlzY292ZXJ5IGNlaWxpbmcgZm9yIFF1YW50dW0gR3Jhdml0eSAmIERhcmsgTWF0dGVyOyBtYWduZXQgY29vbGluZyByZXF1aXJlcyBjYXJlZnVsIGVuZ2luZWVyaW5nLicsXG4gICAgZ2xvc3NhcnlUZXJtczogWydQbGFuY2sgc2NhbGUnLCAnZGFyayBtYXR0ZXInLCAncGVlciByZXZpZXcnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAneGVub24nLFxuICAgIG5hbWU6ICdEZWVwLUVhcnRoIFhlbm9uIFRhbmsnLFxuICAgIHNob3J0TmFtZTogJ0RhcmstTWF0dGVyIFRhbmsnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9mYWNpbGl0eV94ZW5vbi5wbmcnLFxuICAgIHRpZXJDb3N0czogWzAsIDIsIDQsIDZdLFxuICAgIGJhc2VSaXNrUGN0OiAxNCxcbiAgICBicmVha3Rocm91Z2hQY3Q6IDE4LFxuICAgIHRhcmdldHM6IFtcbiAgICAgIHsgbXlzdGVyeTogJ2RhcmtfbWF0dGVyJywgYmFzZUdhaW46IDE0IH0sXG4gICAgICB7IG15c3Rlcnk6ICdjb25zY2lvdXNuZXNzJywgYmFzZUdhaW46IDExIH0sXG4gICAgXSxcbiAgICBwbGFpbkRlc2NyaXB0aW9uOlxuICAgICAgJ0Egc3VwZXItY29sZCB0YW5rIG9mIGxpcXVpZCB4ZW5vbiBidXJpZWQgYSBtaWxlIHVuZGVyZ3JvdW5kLCBzaGllbGRlZCBmcm9tIGludGVyZmVyZW5jZSB0byBjYXRjaCBmYWludCBkYXJrLW1hdHRlciBmbGFzaGVzIGFuZCB0ZXN0IHVsdHJhLXF1aWV0IHF1YW50dW0gY29oZXJlbmNlLicsXG4gICAgcGVlclJldmlld05vdGU6XG4gICAgICAnTG93IHJpc2sgYW5kIGNvc3QtZWZmZWN0aXZlLiBBbHNvIGhvc3RzIHVsdHJhLXNoaWVsZGVkIHF1YW50dW0gYmlvLWNvaGVyZW5jZSBleHBlcmltZW50cyBmb3IgQ29uc2Npb3VzbmVzcy4nLFxuICAgIGdsb3NzYXJ5VGVybXM6IFsneGVub24gZGV0ZWN0b3InLCAnZGFyayBtYXR0ZXInLCAncXVhbnR1bSBjb2hlcmVuY2UnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGlzYScsXG4gICAgbmFtZTogJ09yYml0YWwgTGFzZXIgQXJyYXkgKExJU0EpJyxcbiAgICBzaG9ydE5hbWU6ICdTcGFjZSBJbnRlcmZlcm9tZXRlcicsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2ZhY2lsaXR5X2xpc2EucG5nJyxcbiAgICB0aWVyQ29zdHM6IFswLCAzLCA2LCA5XSxcbiAgICBiYXNlUmlza1BjdDogMjYsXG4gICAgYnJlYWt0aHJvdWdoUGN0OiAyNixcbiAgICB0YXJnZXRzOiBbXG4gICAgICB7IG15c3Rlcnk6ICdxdWFudHVtX2dyYXZpdHknLCBiYXNlR2FpbjogMTIgfSxcbiAgICAgIHsgbXlzdGVyeTogJ2RhcmtfZW5lcmd5JywgYmFzZUdhaW46IDExIH0sXG4gICAgICB7IG15c3Rlcnk6ICdodWJibGVfdGVuc2lvbicsIGJhc2VHYWluOiA5IH0sXG4gICAgXSxcbiAgICBwbGFpbkRlc2NyaXB0aW9uOlxuICAgICAgJ1RocmVlIHNwYWNlY3JhZnQgZmx5aW5nIGluIGEgZ2lhbnQgdHJpYW5nbGUgbWlsbGlvbnMgb2Yga2lsb21ldGVycyB3aWRlLCBmaXJpbmcgbGFzZXJzIHRvIHNlbnNlIHRpbnkgcmlwcGxlcyBpbiBzcGFjZXRpbWUgY2FsbGVkIGdyYXZpdGF0aW9uYWwgd2F2ZXMuJyxcbiAgICBwZWVyUmV2aWV3Tm90ZTpcbiAgICAgICdIaWdoZXN0IGJyZWFrdGhyb3VnaCBwb3RlbnRpYWwgYWNyb3NzIDMgbXlzdGVyaWVzLCB3aXRoIGhpZ2hlciBvcmJpdGFsIGFsaWdubWVudCB1bmNlcnRhaW50eS4nLFxuICAgIGdsb3NzYXJ5VGVybXM6IFsnZ3Jhdml0YXRpb25hbCB3YXZlcycsICdIdWJibGUgY29uc3RhbnQnLCAnZGFyayBlbmVyZ3knXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndGVsZXNjb3BlJyxcbiAgICBuYW1lOiAnMzAtTWV0ZXIgT3B0aWNhbCBUZWxlc2NvcGUnLFxuICAgIHNob3J0TmFtZTogJzMwbSBUZWxlc2NvcGUnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9mYWNpbGl0eV90ZWxlc2NvcGUucG5nJyxcbiAgICB0aWVyQ29zdHM6IFswLCAyLCA0LCA2XSxcbiAgICBiYXNlUmlza1BjdDogMTIsXG4gICAgYnJlYWt0aHJvdWdoUGN0OiAxNixcbiAgICB0YXJnZXRzOiBbXG4gICAgICB7IG15c3Rlcnk6ICdodWJibGVfdGVuc2lvbicsIGJhc2VHYWluOiAxNCB9LFxuICAgICAgeyBteXN0ZXJ5OiAnZGFya19lbmVyZ3knLCBiYXNlR2FpbjogMTEgfSxcbiAgICAgIHsgbXlzdGVyeTogJ2NvbnNjaW91c25lc3MnLCBiYXNlR2FpbjogNyB9LFxuICAgIF0sXG4gICAgcGxhaW5EZXNjcmlwdGlvbjpcbiAgICAgICdBIG1vdW50YWluLXRvcCBnaWFudCBtaXJyb3IgdXNpbmcgbGFzZXItZ3VpZGVkIGFkYXB0aXZlIG9wdGljcyB0byBjYW5jZWwgYXRtb3NwaGVyaWMgYmx1ciwgY2hhcnRpbmcgZGlzdGFudCBnYWxheGllcyBhbmQgYWR2YW5jaW5nIGhpZ2gtc3BlZWQgbmV1cmFsIGltYWdpbmcuJyxcbiAgICBwZWVyUmV2aWV3Tm90ZTpcbiAgICAgICdNb3N0IHJlbGlhYmxlIGZhY2lsaXR5IG9uIHRoZSBib2FyZC4gU3RlYWR5IHByb2dyZXNzIG9uIEh1YmJsZSBUZW5zaW9uLCBEYXJrIEVuZXJneSwgYW5kIG9wdGljYWwgYmlvLWltYWdpbmcuJyxcbiAgICBnbG9zc2FyeVRlcm1zOiBbJ2FkYXB0aXZlIG9wdGljcycsICdyZWRzaGlmdCcsICdIdWJibGUgY29uc3RhbnQnXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBQT0xJQ0lFUzogUG9saWN5RGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ3BlZXJfYXVkaXQnLFxuICAgIG5hbWU6ICdQZWVyLVJldmlldyBBdWRpdCcsXG4gICAgc2hvcnROYW1lOiAnUGVlciBBdWRpdCAoJDFCKScsXG4gICAgY29zdDogMSxcbiAgICB1bmxvY2tDeWNsZTogMSxcbiAgICBzdW1tYXJ5OiAnSW5kZXBlbmRlbnQgc2NpZW50aXN0cyBjaGVjayBmYWNpbGl0eSBwbGFucywgY3V0dGluZyBkZWxheSByaXNrIGJ5IDEwJSBhY3Jvc3MgYWxsIHByb2plY3RzIHRoaXMgY3ljbGUuJyxcbiAgICByZWFsV29ybGRXb3JrZmxvdzogJ1JlYWwgZ3JhbnQgYWdlbmNpZXMgdXNlIHBlZXItcmV2aWV3IHBhbmVscyB0byBzcG90IHRlY2huaWNhbCByaXNrcyBiZWZvcmUgc3BlbmRpbmcgYmlsbGlvbnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncHVibGljX3Nob3djYXNlJyxcbiAgICBuYW1lOiAnUHVibGljIFNjaWVuY2UgU2hvd2Nhc2UnLFxuICAgIHNob3J0TmFtZTogJ091dHJlYWNoICgkMUIpJyxcbiAgICBjb3N0OiAxLFxuICAgIHVubG9ja0N5Y2xlOiAxLFxuICAgIHN1bW1hcnk6ICdIb3N0IG9wZW4gb2JzZXJ2YXRvcnkgbmlnaHRzICYgc2Nob29sIGxpdmVzdHJlYW1zLCBib29zdGluZyBQdWJsaWMgVHJ1c3QgYnkgKzEwJS4nLFxuICAgIHJlYWxXb3JsZFdvcmtmbG93OiAnUHVibGljbHkgZnVuZGVkIHNjaWVuY2UgdGhyaXZlcyB3aGVuIGZhbWlsaWVzIGFuZCBzdHVkZW50cyB1bmRlcnN0YW5kIHdoYXQgZGlzY292ZXJpZXMgbWVhbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzeW1wb3NpdW0nLFxuICAgIG5hbWU6ICdJbnRlcmRpc2NpcGxpbmFyeSBTeW1wb3NpdW0nLFxuICAgIHNob3J0TmFtZTogJ1N5bXBvc2l1bSAoJDJCKScsXG4gICAgY29zdDogMixcbiAgICB1bmxvY2tDeWNsZTogMSxcbiAgICBzdW1tYXJ5OiAnVW5pdGUgcGh5c2ljaXN0cyAmIG5ldXJvc2NpZW50aXN0czogKzglIHRvIENvbnNjaW91c25lc3MgJiArNiUgdG8geW91ciBsb3dlc3QtcHJvZ3Jlc3MgbXlzdGVyeS4nLFxuICAgIHJlYWxXb3JsZFdvcmtmbG93OiAnQ3Jvc3MtZmllbGQgY29uZmVyZW5jZXMgc3BhcmsgdW5leHBlY3RlZCBicmVha3Rocm91Z2hzIGJldHdlZW4gcGh5c2ljcywgYXN0cm9ub215LCBhbmQgYnJhaW4gc2NpZW5jZS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICBrZXk6ICdkYXJrIG1hdHRlcicsXG4gICAgdGVybTogJ0RhcmsgTWF0dGVyJyxcbiAgICBwbGFpbkRlZjogJ0ludmlzaWJsZSBtYXR0ZXIgdGhhdCBkb2VzIG5vdCBzaGluZSBvciByZWZsZWN0IGxpZ2h0LCBidXQgcHVsbHMgb24gc3RhcnMgYW5kIGdhbGF4aWVzIHdpdGggZ3Jhdml0eS4nLFxuICAgIGV4YW1wbGU6ICdMaWtlIHdpbmQgeW91IGNhbm5vdCBzZWUsIHdlIGtub3cgZGFyayBtYXR0ZXIgaXMgdGhlcmUgYnkgd2F0Y2hpbmcgaG93IGdhbGF4aWVzIHNwaW4uJyxcbiAgfSxcbiAge1xuICAgIGtleTogJ2RhcmsgZW5lcmd5JyxcbiAgICB0ZXJtOiAnRGFyayBFbmVyZ3knLFxuICAgIHBsYWluRGVmOiAnQSBteXN0ZXJpb3VzIGVuZXJneSBzcHJlYWQgdGhyb3VnaCBlbXB0eSBzcGFjZSB0aGF0IHB1c2hlcyB0aGUgdW5pdmVyc2UgdG8gZXhwYW5kIGZhc3RlciBvdmVyIHRpbWUuJyxcbiAgICBleGFtcGxlOiAnSW1hZ2luZSB0b3NzaW5nIGEgYmFsbCB1cCBhbmQgd2F0Y2hpbmcgaXQgc3BlZWQgdXB3YXJkIGluc3RlYWQgb2Ygc2xvd2luZyBkb3duIScsXG4gIH0sXG4gIHtcbiAgICBrZXk6ICdIdWJibGUgY29uc3RhbnQnLFxuICAgIHRlcm06ICdIdWJibGUgQ29uc3RhbnQnLFxuICAgIHBsYWluRGVmOiAnVGhlIG51bWJlciB0aGF0IHRlbGxzIHVzIGhvdyBmYXN0IHNwYWNlIGlzIHN0cmV0Y2hpbmcgdG9kYXkuIERpZmZlcmVudCBtZXRob2RzIGN1cnJlbnRseSBkaXNhZ3JlZSBieSBhYm91dCA5JS4nLFxuICAgIGV4YW1wbGU6ICdMaWtlIHR3byBhY2N1cmF0ZSBzcGVlZG9tZXRlcnMgaW4gdGhlIHNhbWUgY2FyIHNob3dpbmcgNjcgbXBoIGFuZCA3MyBtcGhcdTIwMTRzY2llbnRpc3RzIHdhbnQgdG8ga25vdyB3aHkhJyxcbiAgfSxcbiAge1xuICAgIGtleTogJ2dyYXZpdGF0aW9uYWwgd2F2ZXMnLFxuICAgIHRlcm06ICdHcmF2aXRhdGlvbmFsIFdhdmVzJyxcbiAgICBwbGFpbkRlZjogJ1RpbnkgcmlwcGxlcyBpbiB0aGUgZmFicmljIG9mIHNwYWNlIGFuZCB0aW1lIGNhdXNlZCBieSBtYXNzaXZlIGNvc21pYyBldmVudHMgbGlrZSBjb2xsaWRpbmcgYmxhY2sgaG9sZXMuJyxcbiAgICBleGFtcGxlOiAnSnVzdCBsaWtlIGRyb3BwaW5nIHBlYmJsZXMgaW4gYSBwb25kIG1ha2VzIHdhdGVyIHJpcHBsZXMsIG9yYml0aW5nIGJsYWNrIGhvbGVzIHNlbmQgcmlwcGxlcyBhY3Jvc3Mgc3BhY2UuJyxcbiAgfSxcbiAge1xuICAgIGtleTogJ3JlZHNoaWZ0JyxcbiAgICB0ZXJtOiAnUmVkc2hpZnQnLFxuICAgIHBsYWluRGVmOiAnV2hlbiBsaWdodCBmcm9tIGEgZGlzdGFudCBnYWxheHkgc3RyZXRjaGVzIHRvd2FyZCByZWRkZXIgY29sb3JzIGJlY2F1c2Ugc3BhY2UgZXhwYW5kZWQgd2hpbGUgdGhlIGxpZ2h0IHRyYXZlbGVkIHRvIHVzLicsXG4gICAgZXhhbXBsZTogJ1NpbWlsYXIgdG8gaG93IGEgc2lyZW4gc291bmRzIGxvd2VyIGFzIGFuIGFtYnVsYW5jZSBkcml2ZXMgYXdheSwgbGlnaHQgc2hpZnRzIHJlZGRlciBhcyBnYWxheGllcyBtb3ZlIGF3YXkuJyxcbiAgfSxcbiAge1xuICAgIGtleTogJ3hlbm9uIGRldGVjdG9yJyxcbiAgICB0ZXJtOiAnWGVub24gRGV0ZWN0b3InLFxuICAgIHBsYWluRGVmOiAnQSBzdXBlci1jbGVhbiB0YW5rIG9mIGxpcXVpZCB4ZW5vbiBnYXMga2VwdCBkZWVwIHVuZGVyZ3JvdW5kIHRvIGNhdGNoIHRpbnkgZmxhc2hlcyBvZiBsaWdodCBpZiBhIGRhcmsgbWF0dGVyIHBhcnRpY2xlIGJ1bXBzIGFuIGF0b20uJyxcbiAgICBleGFtcGxlOiAnUHV0dGluZyBpdCB1bmRlciBhIG1pbGUgb2Ygcm9jayBhY3RzIGxpa2Ugbm9pc2UtY2FuY2VsaW5nIGhlYWRwaG9uZXMgYmxvY2tpbmcgZXZlcnlkYXkgY29zbWljIHJhZGlhdGlvbi4nLFxuICB9LFxuICB7XG4gICAga2V5OiAnUGxhbmNrIHNjYWxlJyxcbiAgICB0ZXJtOiAnUGxhbmNrIFNjYWxlJyxcbiAgICBwbGFpbkRlZjogJ1RoZSB1bmltYWdpbmFibHkgdGlueSBkaXN0YW5jZSB3aGVyZSBib3RoIHF1YW50dW0gbWVjaGFuaWNzIGFuZCBncmF2aXR5IGJlY29tZSBlcXVhbGx5IHN0cm9uZy4nLFxuICAgIGV4YW1wbGU6ICdJZiBhbiBhdG9tIHdlcmUgYmxvd24gdXAgdG8gdGhlIHNpemUgb2YgdGhlIGVudGlyZSBNaWxreSBXYXksIHRoZSBQbGFuY2sgc2NhbGUgd291bGQgc3RpbGwgYmUgc21hbGxlciB0aGFuIGEgZ3JhaW4gb2Ygc2FuZC4nLFxuICB9LFxuICB7XG4gICAga2V5OiAnYWRhcHRpdmUgb3B0aWNzJyxcbiAgICB0ZXJtOiAnQWRhcHRpdmUgT3B0aWNzJyxcbiAgICBwbGFpbkRlZjogJ1NtYXJ0IGRlZm9ybWFibGUgdGVsZXNjb3BlIG1pcnJvcnMgdGhhdCBmbGV4IGh1bmRyZWRzIG9mIHRpbWVzIHBlciBzZWNvbmQgdG8gdW5kbyB0aGUgdHdpbmtsZSBjYXVzZWQgYnkgRWFydGhcdTIwMTlzIGF0bW9zcGhlcmUuJyxcbiAgICBleGFtcGxlOiAnTGlrZSBub2lzZS1jYW5jZWxpbmcgZm9yIHN0YXJsaWdodFx1MjAxNHR1cm5pbmcgYmx1cnJ5IHR3aW5rbGluZyBzdGFycyBpbnRvIHJhem9yLXNoYXJwIGltYWdlcy4nLFxuICB9LFxuICB7XG4gICAga2V5OiAncXVhbnR1bSBjb2hlcmVuY2UnLFxuICAgIHRlcm06ICdRdWFudHVtIENvaGVyZW5jZScsXG4gICAgcGxhaW5EZWY6ICdBIGRlbGljYXRlIHN0YXRlIHdoZXJlIHRpbnkgcGFydGljbGVzIHN0YXkgc3luY2hyb25pemVkIGxpa2Ugd2F2ZXMgbWFyY2hpbmcgaW4gc3RlcC4nLFxuICAgIGV4YW1wbGU6ICdTY2llbnRpc3RzIHRlc3Qgd2hldGhlciB3YXJtLCBub2lzeSBlbnZpcm9ubWVudHMgbGlrZSBicmFpbnMgY2FuIHByb3RlY3QgY29oZXJlbmNlIG9yIHJlbHkgb24gY2xhc3NpY2FsIHBoeXNpY3MuJyxcbiAgfSxcbiAge1xuICAgIGtleTogJ3BlZXIgcmV2aWV3JyxcbiAgICB0ZXJtOiAnUGVlciBSZXZpZXcnLFxuICAgIHBsYWluRGVmOiAnV2hlbiBpbmRlcGVuZGVudCBleHBlcnRzIGNhcmVmdWxseSBjaGVjayBhbiBleHBlcmltZW50XHUyMDE5cyBtYXRoLCBidWRnZXQsIGFuZCBzYWZldHkgYmVmb3JlIGZ1bmRpbmcgb3IgcHVibGlzaGluZyByZXN1bHRzLicsXG4gICAgZXhhbXBsZTogJ1RoaW5rIG9mIGl0IGFzIGEgZnJpZW5kbHkgdGVhbSBvZiBjb2FjaGVzIHJldmlld2luZyBhIGdhbWUgcGxhbiB0byBjYXRjaCBtaXN0YWtlcyBlYXJseS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHRpdGxlOiAnMS4gWW91ciA1MC1ZZWFyIERpc2NvdmVyeSBNaXNzaW9uJyxcbiAgICB0ZXh0OiAnV2VsY29tZSwgQ2hhaXIhIFRoZSBnbG93aW5nIHJpbmcgb24gdGhlIG9ic2VydmF0b3J5IGJvYXJkIHNob3dzIHRoZSA1IGJpZ2dlc3QgdW5zb2x2ZWQgbXlzdGVyaWVzIG9mIG1vZGVybiBwaHlzaWNzLiBZb3VyIGdvYWwgaXMgdG8gcHVzaCBhbGwgNSBnYXVnZXMgdG8gMTAwJSB3aXRoaW4gMTAgZml2ZS15ZWFyIGN5Y2xlcyAoMjAyNVx1MjAxMzIwNzUpLicsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJzIuIEFsbG9jYXRlIEdyYW50cyBBY3Jvc3MgTWVnYS1FeHBlcmltZW50cycsXG4gICAgdGV4dDogJ1VzZSB0aGUgXHUyMjEyIGFuZCArIGJ1dHRvbnMgb24gdGhlIDQgZnJvbnRpZXIgZmFjaWxpdGllcyBiZWxvdyB0byBhc3NpZ24geW91ciAkMTRCIGN5Y2xlIGJ1ZGdldC4gQ2hlY2sgZWFjaCBjYXJkXHUyMDE5cyBQZWVyLVJldmlldyBSaXNrIGJhZGdlXHUyMDE0aGlnaGVyLXJpc2sgbGFicyBjYW4gc2NvcmUgaHVnZSBicmVha3Rocm91Z2hzLCB3aGlsZSBsb3ctcmlzayBsYWJzIGdpdmUgc3RlYWR5IGdhaW5zLicsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJzMuIFVubG9jayBEaXNjb3ZlcnkgU3luZXJnaWVzJyxcbiAgICB0ZXh0OiAnUGh5c2ljcyBteXN0ZXJpZXMgYXJlIGNvbm5lY3RlZCEgV2hlbiBhbnkgbXlzdGVyeSByZWFjaGVzIDUwJSAoTWFqb3IgQ2x1ZSkgb3IgMTAwJSAoU29sdmVkISksIGdsb3dpbmcgY29uc3RlbGxhdGlvbiBiZWFtcyBsaWdodCB1cCBhbmQgYm9vc3QgcmVzZWFyY2ggc3BlZWQgb24gbGlua2VkIG15c3RlcmllcyBieSArMjAlIHRvICszNSUuJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnNC4gUHJvdGVjdCBQdWJsaWMgVHJ1c3QgJiBTdGFydCEnLFxuICAgIHRleHQ6ICdMZWF2aW5nIGxhYnMgdW5mdW5kZWQgZm9yIDIgY3ljbGVzLCBob2FyZGluZyB1bnNwZW50IGdyYW50cywgb3IgaGl0dGluZyBiaWcgZGVsYXlzIGNhdXNlcyBhIEZ1bmRpbmcgU2hvcnRmYWxsIHRoYXQgbG93ZXJzIFB1YmxpYyBUcnVzdC4gSWYgVHJ1c3QgaGl0cyAwJSwgdGhlIENvdW5jaWwgbG9zZXMgaXRzIGNoYXJ0ZXIuIFRhcCBcdTIwMUNSdW4gNS1ZZWFyIEN5Y2xlXHUyMDFEIHdoZW4gcmVhZHkhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX0JSSUVGSU5HUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdEJyaWVmaW5nPiA9IHtcbiAgZmlyc3Rfc3luZXJneToge1xuICAgIGlkOiAnZmlyc3Rfc3luZXJneScsXG4gICAga2lja2VyOiAnTmV3IFN5c3RlbSBVbmxvY2tlZDogRGlzY292ZXJ5IFN5bmVyZ3knLFxuICAgIHRpdGxlOiAnQSBDbHVlIExpZ2h0cyBVcCB0aGUgQ29zbWljIFdlYiEnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdPbmUgb2YgeW91ciBteXN0ZXJpZXMgY3Jvc3NlZCA1MCUgcHJvZ3Jlc3MsIHVubG9ja2luZyBhIE1ham9yIENsdWUhIE5vdGljZSB0aGUgZ2xvd2luZyBlbmVyZ3kgYmVhbSBub3cgbGlua2luZyBpdCB0byBuZWlnaGJvcmluZyBteXN0ZXJpZXMgb24gdGhlIG9ic2VydmF0b3J5IGJvYXJkLicsXG4gICAgICAnQ29ubmVjdGVkIG15c3RlcmllcyBub3cgZ2FpbiArMjAlIGJvbnVzIHJlc2VhcmNoIHNwZWVkICgrMzUlIG9uY2UgYSBsaW5rZWQgbXlzdGVyeSByZWFjaGVzIDEwMCUpLiBSZWFsIHBoeXNpY3Mgd29ya3MgdGhlIHNhbWUgd2F5OiBhIGJyZWFrdGhyb3VnaCBpbiBvbmUgbGFiIG9mdGVuIGdpdmVzIGFub3RoZXIgdGVhbSB0aGUgbWlzc2luZyBwaWVjZSEnLFxuICAgIF0sXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogTWVhc3VyaW5nIGdyYXZpdGF0aW9uYWwgd2F2ZXMgZnJvbSBjb2xsaWRpbmcgbmV1dHJvbiBzdGFycyBoZWxwZWQgYXN0cm9ub21lcnMgaW5kZXBlbmRlbnRseSBjaGVjayB0aGUgSHViYmxlIGNvbnN0YW50IScsXG4gIH0sXG4gIGZpcnN0X3Nob3J0ZmFsbDoge1xuICAgIGlkOiAnZmlyc3Rfc2hvcnRmYWxsJyxcbiAgICBraWNrZXI6ICdDb3VuY2lsIEFsZXJ0OiBGdW5kaW5nIFNob3J0ZmFsbCcsXG4gICAgdGl0bGU6ICdNYW5hZ2luZyBQdWJsaWMgVHJ1c3QgJiBSaXNrJyxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICAnQSBmdW5kaW5nIHNob3J0ZmFsbCBvciBjYWxpYnJhdGlvbiBkZWxheSBsb3dlcmVkIFB1YmxpYyBUcnVzdCB0aGlzIGN5Y2xlLiBUYXhwYXllcnMgYW5kIGludGVybmF0aW9uYWwgcGFydG5lcnMgZXhwZWN0IHN0ZWFkeSBzdGV3YXJkc2hpcCBvZiBtdWx0aWJpbGxpb24tZG9sbGFyIGxhYnMuJyxcbiAgICAgICdUbyByZWJ1aWxkIFRydXN0LCBzb2x2ZSBteXN0ZXJpZXMgKGVhY2ggMTAwJSBicmVha3Rocm91Z2ggcmVzdG9yZXMgKzEyJSBUcnVzdCEpLCBhdm9pZCBsZWF2aW5nIGZhY2lsaXRpZXMgaWRsZSBmb3IgMiBjeWNsZXMgaW4gYSByb3csIG9yIHJ1biBhIFB1YmxpYyBTY2llbmNlIFNob3djYXNlICgkMUIpIG9yIFBlZXItUmV2aWV3IEF1ZGl0ICgkMUIpLicsXG4gICAgXSxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBNYWpvciBzY2llbmNlIGNvdW5jaWxzIHB1Ymxpc2ggb3BlbiBwcm9ncmVzcyByZXBvcnRzIGFuZCBob2xkIHB1YmxpYyBvdXRyZWFjaCBldmVudHMgc28gY29tbXVuaXRpZXMgc2VlIGhvdyBmcm9udGllciByZXNlYXJjaCBiZW5lZml0cyBldmVyeW9uZS4nLFxuICB9LFxuICBmaXJzdF9icmVha3Rocm91Z2g6IHtcbiAgICBpZDogJ2ZpcnN0X2JyZWFrdGhyb3VnaCcsXG4gICAga2lja2VyOiAnSGlzdG9yaWMgQnJlYWt0aHJvdWdoIScsXG4gICAgdGl0bGU6ICdBIENvc21pYyBNeXN0ZXJ5IFNvbHZlZCAoMTAwJSknLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdDb25ncmF0dWxhdGlvbnMsIENoYWlyISBZb3UgcmVhY2hlZCAxMDAlIG9uIGEgZnVuZGFtZW50YWwgbXlzdGVyeSBvZiB0aGUgdW5pdmVyc2UhIFB1YmxpYyBUcnVzdCBzdXJnZWQgYnkgKzEyJSwgYW5kIGl0cyBzeW5lcmd5IGxpbmtzIGFyZSBub3cgYXQgZnVsbCBwb3dlciAoKzM1JSBib29zdCB0byBjb25uZWN0ZWQgbXlzdGVyaWVzKS4nLFxuICAgICAgJ1NoaWZ0IHlvdXIgZnV0dXJlIGdyYW50IGJ1ZGdldHMgdG93YXJkIHRoZSByZW1haW5pbmcgdW5zb2x2ZWQgbXlzdGVyaWVzIHRvIGNvbXBsZXRlIGFsbCBmaXZlIGJlZm9yZSB0aGUgeWVhciAyMDc1IScsXG4gICAgXSxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBIaXN0b3JpYyBicmVha3Rocm91Z2hzXHUyMDE0bGlrZSBkZXRlY3RpbmcgdGhlIEhpZ2dzIGJvc29uIG9yIGZpcnN0IGdyYXZpdGF0aW9uYWwgd2F2ZXNcdTIwMTR0b29rIGRlY2FkZXMgb2YgcGF0aWVudCBpbnRlcm5hdGlvbmFsIHRlYW13b3JrLicsXG4gIH0sXG4gIGNvdW5jaWxfd29ya2Zsb3c6IHtcbiAgICBpZDogJ2NvdW5jaWxfd29ya2Zsb3cnLFxuICAgIGtpY2tlcjogJ0NvdW5jaWwgV29ya2Zsb3cgVGlwJyxcbiAgICB0aXRsZTogJ1VzaW5nIFBlZXIgUmV2aWV3ICYgU2NpZW5jZSBQb2xpY3knLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdBcyBDaGFpciwgeW91IGRvblx1MjAxOXQganVzdCBzaWduIGNoZWNrc1x1MjAxNHlvdSBndWlkZSBob3cgc2NpZW5jZSBpcyBwcmFjdGljZWQhIEVhY2ggY3ljbGUgeW91IGNhbiBhY3RpdmF0ZSBvbmUgQ291bmNpbCBQb2xpY3kgYXQgdGhlIGJvdHRvbSBiYXI6JyxcbiAgICAgICdcdTIwMjIgUGVlci1SZXZpZXcgQXVkaXQgKCQxQik6IEN1dHMgY2FsaWJyYXRpb24gZGVsYXkgcmlzayBieSAxMCUgYWNyb3NzIGFsbCBmYWNpbGl0aWVzLlxcblx1MjAyMiBQdWJsaWMgU2NpZW5jZSBTaG93Y2FzZSAoJDFCKTogQm9vc3RzIFB1YmxpYyBUcnVzdCBieSArMTAlLlxcblx1MjAyMiBJbnRlcmRpc2NpcGxpbmFyeSBTeW1wb3NpdW0gKCQyQik6IEFjY2VsZXJhdGVzIENvbnNjaW91c25lc3MgJiB5b3VyIGxvd2VzdCBteXN0ZXJ5LicsXG4gICAgXSxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBCYWxhbmNpbmcgaGFyZHdhcmUgYnVkZ2V0cyB3aXRoIHBlZXIgcmV2aWV3LCBvdXRyZWFjaCwgYW5kIGNyb3NzLWRpc2NpcGxpbmFyeSBjb25mZXJlbmNlcyBpcyBhIGNvcmUgc2tpbGwgb2YgcmVhbCBzY2llbmNlIGxlYWRlcnNoaXAuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBSRUFMX1dPUkxEX1JFRkxFQ1RJT05TOiBzdHJpbmdbXSA9IFtcbiAgJ0RpZCB5b3Uga25vdz8gVGhlIHJlYWwgTGFyZ2UgSGFkcm9uIENvbGxpZGVyIGNpcmN1bGF0ZXMgcHJvdG9ucyAxMSwyNDUgdGltZXMgZXZlcnkgc2Vjb25kIHRocm91Z2ggc3VwZXJjb25kdWN0aW5nIG1hZ25ldHMgY29sZGVyIHRoYW4gZGVlcCBzcGFjZS4nLFxuICAnRGlkIHlvdSBrbm93PyBVbmRlcmdyb3VuZCB4ZW5vbiBkZXRlY3RvcnMgc2l0IHVuZGVyIG1vcmUgdGhhbiBhIGtpbG9tZXRlciBvZiBtb3VudGFpbiByb2NrIHRvIGJsb2NrIHN0cmF5IGNvc21pYyByYXlzLicsXG4gICdEaWQgeW91IGtub3c/IFNwYWNlIGdyYXZpdGF0aW9uYWwtd2F2ZSBsYXNlcnMgbXVzdCBtZWFzdXJlIGRpc3RhbmNlIGNoYW5nZXMgc21hbGxlciB0aGFuIGEgc2luZ2xlIGF0b20gYWNyb3NzIG1pbGxpb25zIG9mIGtpbG9tZXRlcnMhJyxcbiAgJ0RpZCB5b3Uga25vdz8gQWRhcHRpdmUgb3B0aWNzIG1pcnJvcnMgb24gMzAtbWV0ZXItY2xhc3MgdGVsZXNjb3BlcyBmbGV4IHVwIHRvIDEsMDAwIHRpbWVzIHBlciBzZWNvbmQgdG8gZXJhc2UgYXRtb3NwaGVyaWMgdHdpbmtsZS4nLFxuICAnRGlkIHlvdSBrbm93PyBPdmVyIDEwLDAwMCBzY2llbnRpc3RzIGFuZCBlbmdpbmVlcnMgZnJvbSAxMDArIGNvdW50cmllcyBjb2xsYWJvcmF0ZSBvbiBtb2Rlcm4gcGFydGljbGUgcGh5c2ljcyBleHBlcmltZW50cy4nLFxuICAnRGlkIHlvdSBrbm93PyBTb2x2aW5nIHRoZSBIdWJibGUgVGVuc2lvbiBjb3VsZCB1bmNvdmVyIGJyYW5kLW5ldyBwaHlzaWNzIGZyb20gdGhlIGZpcnN0IDM4MCwwMDAgeWVhcnMgYWZ0ZXIgdGhlIEJpZyBCYW5nLicsXG4gICdEaWQgeW91IGtub3c/IFRlY2hub2xvZ2llcyBpbnZlbnRlZCBmb3Igb2JzZXJ2YXRvcmllcyBhbmQgY29sbGlkZXJzIGhlbHBlZCBjcmVhdGUgbWVkaWNhbCBNUkkgc2Nhbm5lcnMsIHRvdWNoc2NyZWVucywgYW5kIHRoZSBXb3JsZCBXaWRlIFdlYiEnLFxuICAnRGlkIHlvdSBrbm93PyBQZWVyIHJldmlldyBpcyBob3cgc2NpZW50aXN0cyBkb3VibGUtY2hlY2sgZWFjaCBvdGhlclx1MjAxOXMgd29yayBzbyBkaXNjb3ZlcmllcyBhcmUgdHJ1c3R3b3J0aHkgYW5kIHJlcGVhdGFibGUuJyxcbiAgJ0RpZCB5b3Uga25vdz8gU3R1ZHlpbmcgY29uc2Npb3VzbmVzcyBicmlkZ2VzIHBoeXNpY3MsIGJpb2xvZ3ksIGNvbXB1dGVyIHNjaWVuY2UsIGFuZCBwaGlsb3NvcGh5IGluIG9uZSBvZiBzY2llbmNlXHUyMDE5cyBncmVhdGVzdCBvcGVuIHF1ZXN0cy4nLFxuICAnRGlkIHlvdSBrbm93PyBDZWxlYnJhdGluZyB3aGF0IHdlIGRvIE5PVCBrbm93IHlldCBpcyB0aGUgc3RhcnRpbmcgcG9pbnQgb2YgZXZlcnkgZ3JlYXQgc2NpZW50aWZpYyBjYXJlZXIhJyxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRNeXN0ZXJ5QnlJZChpZDogc3RyaW5nKTogTXlzdGVyeURlZiB7XG4gIHJldHVybiBNWVNURVJJRVMuZmluZCgobSkgPT4gbS5pZCA9PT0gaWQpID8/IE1ZU1RFUklFU1swXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldEZhY2lsaXR5QnlJZChpZDogc3RyaW5nKTogRmFjaWxpdHlEZWYge1xuICByZXR1cm4gRkFDSUxJVElFUy5maW5kKChmKSA9PiBmLmlkID09PSBpZCkgPz8gRkFDSUxJVElFU1swXTtcbn1cbiIsICJpbXBvcnQgeyBNWVNURVJJRVMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVEYXRhLCBNeXN0ZXJ5SWQgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFN0YXIge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNob2Nrd2F2ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTm9kZVNjcmVlblBvcyB7XG4gIGlkOiBNeXN0ZXJ5SWQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5Qm9hcmRDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWFnZTogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHN0YXJzOiBTdGFyW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVzOiBTaG9ja3dhdmVbXSA9IFtdO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBub2RlUG9zaXRpb25zOiBOb2RlU2NyZWVuUG9zW10gPSBbXTtcbiAgcHJpdmF0ZSBob3ZlcmVkTm9kZTogTXlzdGVyeUlkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZGlzcGxheVByb2dyZXNzOiBSZWNvcmQ8TXlzdGVyeUlkLCBudW1iZXI+ID0ge1xuICAgIGRhcmtfbWF0dGVyOiAwLFxuICAgIGRhcmtfZW5lcmd5OiAwLFxuICAgIGh1YmJsZV90ZW5zaW9uOiAwLFxuICAgIHF1YW50dW1fZ3Jhdml0eTogMCxcbiAgICBjb25zY2lvdXNuZXNzOiAwLFxuICB9O1xuXG4gIHByaXZhdGUgb25NeXN0ZXJ5Q2xpY2s6IChpZDogTXlzdGVyeUlkKSA9PiB2b2lkO1xuICBwcml2YXRlIGdldFNhZmVCb3VuZHM6ICgpID0+IHsgdG9wOiBudW1iZXI7IGJvdHRvbTogbnVtYmVyIH07XG5cbiAgY29uc3RydWN0b3IoXG4gICAgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCxcbiAgICBvbk15c3RlcnlDbGljazogKGlkOiBNeXN0ZXJ5SWQpID0+IHZvaWQsXG4gICAgZ2V0U2FmZUJvdW5kczogKCkgPT4geyB0b3A6IG51bWJlcjsgYm90dG9tOiBudW1iZXIgfVxuICApIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjYW52YXMgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMub25NeXN0ZXJ5Q2xpY2sgPSBvbk15c3RlcnlDbGljaztcbiAgICB0aGlzLmdldFNhZmVCb3VuZHMgPSBnZXRTYWZlQm91bmRzO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltYWdlLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltYWdlLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvb2JzZXJ2YXRvcnlfYm9hcmQucG5nJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjU7IGkrKykge1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgcjogMC43ICsgTWF0aC5yYW5kb20oKSAqIDEuNixcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3BlZWQ6IDAuNiArIE1hdGgucmFuZG9tKCkgKiAxLjQsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICAgIHRoaXMuYmluZFBvaW50ZXJFdmVudHMoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRQb2ludGVyRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHBpY2tOb2RlID0gKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogTXlzdGVyeUlkIHwgbnVsbCA9PiB7XG4gICAgICBmb3IgKGNvbnN0IG4gb2YgdGhpcy5ub2RlUG9zaXRpb25zKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gY2xpZW50WCAtIG4ueDtcbiAgICAgICAgY29uc3QgZHkgPSBjbGllbnRZIC0gbi55O1xuICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPD0gKG4ucmFkaXVzICsgMTQpICogKG4ucmFkaXVzICsgMTQpKSB7XG4gICAgICAgICAgcmV0dXJuIG4uaWQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiBudWxsO1xuICAgIH07XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBjb25zdCBoaXQgPSBwaWNrTm9kZShlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICB0aGlzLmhvdmVyZWROb2RlID0gaGl0O1xuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gaGl0ID8gJ3BvaW50ZXInIDogJ2RlZmF1bHQnO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgY29uc3QgaGl0ID0gcGlja05vZGUoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKGhpdCkge1xuICAgICAgICB0aGlzLm9uTXlzdGVyeUNsaWNrKGhpdCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICB0cmlnZ2VyQ2VsZWJyYXRpb24obXlzdGVyeUlkOiBNeXN0ZXJ5SWQsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBwb3MgPSB0aGlzLm5vZGVQb3NpdGlvbnMuZmluZCgobikgPT4gbi5pZCA9PT0gbXlzdGVyeUlkKTtcbiAgICBjb25zdCBjeCA9IHBvcyA/IHBvcy54IDogdGhpcy53aWR0aCAvIDI7XG4gICAgY29uc3QgY3kgPSBwb3MgPyBwb3MueSA6IHRoaXMuaGVpZ2h0ICogMC40O1xuXG4gICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIHJhZGl1czogMTYsXG4gICAgICBtYXhSYWRpdXM6IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMzQsXG4gICAgICBjb2xvcixcbiAgICAgIGFscGhhOiAwLjk1LFxuICAgIH0pO1xuICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByYWRpdXM6IDgsXG4gICAgICBtYXhSYWRpdXM6IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMjIsXG4gICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgYWxwaGE6IDAuOSxcbiAgICB9KTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDg7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDQ4ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMTkwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuOSArIE1hdGgucmFuZG9tKCkgKiAwLjcsXG4gICAgICAgIGNvbG9yOiBpICUgMyA9PT0gMCA/ICcjZmJiZjI0JyA6IGNvbG9yLFxuICAgICAgICBzaXplOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlckN5Y2xlUHVsc2UoKTogdm9pZCB7XG4gICAgY29uc3QgYm91bmRzID0gdGhpcy5nZXRTYWZlQm91bmRzKCk7XG4gICAgY29uc3QgY3kgPSAoYm91bmRzLnRvcCArIGJvdW5kcy5ib3R0b20pIC8gMjtcbiAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7XG4gICAgICB4OiB0aGlzLndpZHRoIC8gMixcbiAgICAgIHk6IGN5LFxuICAgICAgcmFkaXVzOiAyMCxcbiAgICAgIG1heFJhZGl1czogTWF0aC5taW4odGhpcy53aWR0aCwgYm91bmRzLmJvdHRvbSAtIGJvdW5kcy50b3ApICogMC41NSxcbiAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICBhbHBoYTogMC41NSxcbiAgICB9KTtcbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyLCBzdGF0ZTogR2FtZVN0YXRlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcblxuICAgIC8vIFNtb290aGx5IGFuaW1hdGUgZGlzcGxheWVkIG15c3RlcnkgcGVyY2VudGFnZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgTVlTVEVSSUVTKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSBzdGF0ZS5wcm9ncmVzc1ttLmlkXTtcbiAgICAgIGNvbnN0IGN1ciA9IHRoaXMuZGlzcGxheVByb2dyZXNzW20uaWRdO1xuICAgICAgdGhpcy5kaXNwbGF5UHJvZ3Jlc3NbbS5pZF0gPSBjdXIgKyAodGFyZ2V0IC0gY3VyKSAqIE1hdGgubWluKDEsIGR0ICogNik7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSBNYXRoLnBvdygwLjI4LCBkdCk7XG4gICAgICBwLnZ5ICo9IE1hdGgucG93KDAuMjgsIGR0KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc2hvY2t3YXZlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNob2Nrd2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNob2Nrd2F2ZXNbaV07XG4gICAgICBzLnJhZGl1cyArPSAocy5tYXhSYWRpdXMgLSBzLnJhZGl1cykgKiBNYXRoLm1pbigxLCBkdCAqIDMuOCk7XG4gICAgICBzLmFscGhhIC09IGR0ICogMC45O1xuICAgICAgaWYgKHMuYWxwaGEgPD0gMC4wMikge1xuICAgICAgICB0aGlzLnNob2Nrd2F2ZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogR2FtZVN0YXRlRGF0YSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGltYWdlIChjb3ZlcilcbiAgICBpZiAodGhpcy5iZ0xvYWRlZCkge1xuICAgICAgY29uc3QgaW1nUmF0aW8gPSB0aGlzLmJnSW1hZ2Uud2lkdGggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld1JhdGlvID0gdyAvIGg7XG4gICAgICBsZXQgZHJhd1cgPSB3O1xuICAgICAgbGV0IGRyYXdIID0gaDtcbiAgICAgIGxldCBveCA9IDA7XG4gICAgICBsZXQgb3kgPSAwO1xuICAgICAgaWYgKHZpZXdSYXRpbyA+IGltZ1JhdGlvKSB7XG4gICAgICAgIGRyYXdIID0gdyAvIGltZ1JhdGlvO1xuICAgICAgICBveSA9IChoIC0gZHJhd0gpIC8gMjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ1JhdGlvO1xuICAgICAgICBveCA9ICh3IC0gZHJhd1cpIC8gMjtcbiAgICAgIH1cbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltYWdlLCBveCwgb3ksIGRyYXdXLCBkcmF3SCk7XG4gICAgICAvLyBTdWJ0bGUgZGFyayB2aWduZXR0ZSBmb3IgY3Jpc3AgY29udHJhc3RcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg2LCAxMiwgMjQsIDAuMzQpJztcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3IC8gMiwgaCAqIDAuNCwgMjAsIHcgLyAyLCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnIzEzMjU0NCcpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNjBjMTgnKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIDIuIFR3aW5rbGluZyBzdGFyZmllbGRcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdGFycykge1xuICAgICAgY29uc3QgYWxwaGEgPSAwLjI1ICsgMC41NSAqICgwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiBzLnNwZWVkICsgcy5waGFzZSkpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIyNiwgMjQwLCAyNTUsICR7YWxwaGEudG9GaXhlZCgyKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocy54ICogdywgcy55ICogaCwgcy5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIDMuIENvbXB1dGUgc2FmZSBjZW50ZXIgcmluZyBiZXR3ZWVuIFRvcCBIVUQgYW5kIEJvdHRvbSBDb21tYW5kIERlY2tcbiAgICBjb25zdCBib3VuZHMgPSB0aGlzLmdldFNhZmVCb3VuZHMoKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxMjAsIGJvdW5kcy5ib3R0b20gLSBib3VuZHMudG9wKTtcbiAgICBjb25zdCBjeCA9IHcgLyAyO1xuICAgIGNvbnN0IGN5ID0gYm91bmRzLnRvcCArIGF2YWlsSCAvIDI7XG4gICAgY29uc3QgaXNUaWdodCA9IGF2YWlsSCA8IDE3MCB8fCB3IDwgNTIwO1xuICAgIGNvbnN0IHJpbmdSeCA9IE1hdGgubWluKHcgKiAwLjM2LCBhdmFpbEggKiAodyA+IGggPyAwLjg1IDogMC40NCksIDMxMCk7XG4gICAgY29uc3QgcmluZ1J5ID0gTWF0aC5taW4oYXZhaWxIICogMC4zNCwgcmluZ1J4ICogMC43OCwgMTM4KTtcbiAgICBjb25zdCBub2RlUmFkaXVzID0gaXNUaWdodCA/IDI0IDogTWF0aC5tYXgoMjgsIE1hdGgubWluKDM4LCBhdmFpbEggKiAwLjE0KSk7XG5cbiAgICAvLyBSb3RhdGluZyBzdWJ0bGUgYXN0cm9sYWJlIHJpbmdzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjE2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKDAsIDAsIHJpbmdSeCAqIDEuMDUsIHJpbmdSeSAqIDEuMDUsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTUpJztcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDhdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmVsbGlwc2UoMCwgMCwgcmluZ1J4ICogMC43MiwgcmluZ1J5ICogMC43MiwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLm5vZGVQb3NpdGlvbnMgPSBbXTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDb21wdXRlIDUgbXlzdGVyeSBub2RlIHBvc2l0aW9uc1xuICAgIGNvbnN0IHVzZUhvcml6b250YWxSb3cgPSBhdmFpbEggPCAxNzUgJiYgdyA+IDUyMDtcbiAgICBpZiAodXNlSG9yaXpvbnRhbFJvdykge1xuICAgICAgY29uc3Qgc3BhbiA9IE1hdGgubWluKHcgLSAxMTAsIDY4MCk7XG4gICAgICBjb25zdCBzdGFydFggPSBjeCAtIHNwYW4gLyAyO1xuICAgICAgY29uc3Qgc3RlcFggPSBzcGFuIC8gKE1ZU1RFUklFUy5sZW5ndGggLSAxKTtcbiAgICAgIHRoaXMubm9kZVBvc2l0aW9ucyA9IE1ZU1RFUklFUy5tYXAoKG0sIGkpID0+ICh7XG4gICAgICAgIGlkOiBtLmlkLFxuICAgICAgICB4OiBzdGFydFggKyBpICogc3RlcFgsXG4gICAgICAgIHk6IGN5IC0gNiArIChpICUgMiA9PT0gMCA/IC04IDogOCksXG4gICAgICAgIHJhZGl1czogTWF0aC5tYXgoMjAsIE1hdGgubWluKDI0LCBhdmFpbEggKiAwLjI0KSksXG4gICAgICB9KSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubm9kZVBvc2l0aW9ucyA9IE1ZU1RFUklFUy5tYXAoKG0pID0+ICh7XG4gICAgICAgIGlkOiBtLmlkLFxuICAgICAgICB4OiBjeCArIE1hdGguY29zKG0uYW5nbGVSYWQpICogcmluZ1J4LFxuICAgICAgICB5OiBjeSArIE1hdGguc2luKG0uYW5nbGVSYWQpICogcmluZ1J5LFxuICAgICAgICByYWRpdXM6IG5vZGVSYWRpdXMsXG4gICAgICB9KSk7XG4gICAgfVxuXG4gICAgY29uc3QgcG9zTWFwID0gbmV3IE1hcDxNeXN0ZXJ5SWQsIE5vZGVTY3JlZW5Qb3M+KCk7XG4gICAgZm9yIChjb25zdCBucCBvZiB0aGlzLm5vZGVQb3NpdGlvbnMpIHBvc01hcC5zZXQobnAuaWQsIG5wKTtcblxuICAgIC8vIDQuIERyYXcgRGlzY292ZXJ5IFN5bmVyZ3kgV2ViIGxpbmtzIGJldHdlZW4gbXlzdGVyaWVzXG4gICAgZm9yIChjb25zdCBtIG9mIE1ZU1RFUklFUykge1xuICAgICAgY29uc3QgZnJvbVBvcyA9IHBvc01hcC5nZXQobS5pZCkhO1xuICAgICAgY29uc3QgZnJvbVByb2cgPSBzdGF0ZS5wcm9ncmVzc1ttLmlkXTtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IGZyb21Qcm9nID49IDUwO1xuICAgICAgY29uc3Qgc3VwZXJBY3RpdmUgPSBmcm9tUHJvZyA+PSAxMDA7XG5cbiAgICAgIGZvciAoY29uc3Qgc3luIG9mIG0uc3luZXJnaWVzKSB7XG4gICAgICAgIGNvbnN0IHRvUG9zID0gcG9zTWFwLmdldChzeW4udGFyZ2V0KTtcbiAgICAgICAgaWYgKCF0b1BvcykgY29udGludWU7XG5cbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGZyb21Qb3MueCwgZnJvbVBvcy55KTtcbiAgICAgICAgY3R4LmxpbmVUbyh0b1Bvcy54LCB0b1Bvcy55KTtcblxuICAgICAgICBpZiAoYWN0aXZlKSB7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc3VwZXJBY3RpdmUgPyAnI2ZiYmYyNCcgOiBtLmNvbG9yO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSBzdXBlckFjdGl2ZSA/IDIuNiA6IDEuODtcbiAgICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSBzdXBlckFjdGl2ZSA/IDAuODUgOiAwLjY7XG4gICAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gbS5jb2xvcjtcbiAgICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAgIC8vIFRyYXZlbGluZyBlbmVyZ3kgcHVsc2UgZG90IGFsb25nIGFjdGl2ZSBzeW5lcmd5IGxpbmtcbiAgICAgICAgICBjb25zdCB0ID0gKHRoaXMudGltZSAqIChzdXBlckFjdGl2ZSA/IDAuNTUgOiAwLjM1KSArIG0uYW5nbGVSYWQpICUgMTtcbiAgICAgICAgICBjb25zdCBweCA9IGZyb21Qb3MueCArICh0b1Bvcy54IC0gZnJvbVBvcy54KSAqIHQ7XG4gICAgICAgICAgY29uc3QgcHkgPSBmcm9tUG9zLnkgKyAodG9Qb3MueSAtIGZyb21Qb3MueSkgKiB0O1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC45NTtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyhweCwgcHksIHN1cGVyQWN0aXZlID8gMy41IDogMi41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjIpJztcbiAgICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIH1cbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBDZW50ZXIgT2JzZXJ2YXRvcnkgQ29yZSBJbmRpY2F0b3JcbiAgICBjb25zdCB0b3RhbFNvbHZlZCA9IE1ZU1RFUklFUy5maWx0ZXIoKG0pID0+IHN0YXRlLnByb2dyZXNzW20uaWRdID49IDEwMCkubGVuZ3RoO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgY29yZVB1bHNlID0gMC44NSArIDAuMTUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAyLjIpO1xuICAgIGNvbnN0IGNvcmVHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgMiwgY3gsIGN5LCAzNCAqIGNvcmVQdWxzZSk7XG4gICAgY29yZUdyYWQuYWRkQ29sb3JTdG9wKDAsIHRvdGFsU29sdmVkID49IDUgPyAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNTUpJyA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4zMiknKTtcbiAgICBjb3JlR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb3JlR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIDM0ICogY29yZVB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGlmICghaXNUaWdodCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuNzgpJztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KCdTWU5FUkdZIFdFQicsIGN4LCBjeSAtIDYpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxUZXh0KGAke3RvdGFsU29sdmVkfS81IFNPTFZFRGAsIGN4LCBjeSArIDkpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNi4gRHJhdyB0aGUgNSBHbG93aW5nIE15c3RlcnkgUHJvZ3Jlc3MgTm9kZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgTVlTVEVSSUVTKSB7XG4gICAgICBjb25zdCBucCA9IHBvc01hcC5nZXQobS5pZCkhO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZCh0aGlzLmRpc3BsYXlQcm9ncmVzc1ttLmlkXSk7XG4gICAgICBjb25zdCBmcmFjID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdGhpcy5kaXNwbGF5UHJvZ3Jlc3NbbS5pZF0gLyAxMDApKTtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHRoaXMuaG92ZXJlZE5vZGUgPT09IG0uaWQ7XG4gICAgICBjb25zdCBpc1NvbHZlZCA9IHN0YXRlLnByb2dyZXNzW20uaWRdID49IDEwMDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIC8vIE91dGVyIGF1cmEgd2hlbiBzb2x2ZWQgb3IgaG92ZXJlZFxuICAgICAgaWYgKGlzU29sdmVkIHx8IGlzSG92ZXJlZCkge1xuICAgICAgICBjb25zdCBhdXJhUiA9IG5wLnJhZGl1cyArIChpc1NvbHZlZCA/IDEyICsgMyAqIE1hdGguc2luKHRoaXMudGltZSAqIDQpIDogOSk7XG4gICAgICAgIGNvbnN0IGF1cmEgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQobnAueCwgbnAueSwgbnAucmFkaXVzICogMC41LCBucC54LCBucC55LCBhdXJhUik7XG4gICAgICAgIGF1cmEuYWRkQ29sb3JTdG9wKDAsIGlzU29sdmVkID8gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjQ1KScgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzUpJyk7XG4gICAgICAgIGF1cmEuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDAsMCwwLDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBhdXJhO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMobnAueCwgbnAueSwgYXVyYVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGFyayBiYWNraW5nIGRpc2NcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5LCAxNywgMzQsIDAuOTIpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobnAueCwgbnAueSwgbnAucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBUcmFjayByaW5nXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjI4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gNC41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhucC54LCBucC55LCBucC5yYWRpdXMgLSAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEdsb3dpbmcgcHJvZ3Jlc3MgYXJjXG4gICAgICBpZiAoZnJhYyA+IDAuMDA1KSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzU29sdmVkID8gJyNmYmJmMjQnIDogbS5jb2xvcjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDU7XG4gICAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gaXNTb2x2ZWQgPyAnI2ZiYmYyNCcgOiBtLmNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMobnAueCwgbnAueSwgbnAucmFkaXVzIC0gMywgLU1hdGguUEkgLyAyLCAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIGZyYWMpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgIH1cblxuICAgICAgLy8gUGVyY2VudGFnZSB0ZXh0IGluc2lkZSBjaXJjbGVcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc1NvbHZlZCA/ICcjZmRlNjhhJyA6ICcjZmZmZmZmJztcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke2lzVGlnaHQgPyAxMiA6IDE0fXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGlzU29sdmVkID8gJzEwMCUnIDogYCR7cGN0fSVgLCBucC54LCBucC55KTtcblxuICAgICAgLy8gTGFiZWwgcGxhdGUgYmVuZWF0aCBub2RlXG4gICAgICBjb25zdCBsYWJlbFkgPSBucC55ICsgbnAucmFkaXVzICsgKGlzVGlnaHQgPyAxMiA6IDE1KTtcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke2lzVGlnaHQgPyAxMSA6IDEyLjV9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgICBjb25zdCBsYWJlbFRleHQgPSBtLnNob3J0TmFtZTtcbiAgICAgIGNvbnN0IHRleHRXID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsVGV4dCkud2lkdGg7XG4gICAgICBjb25zdCBwYWRYID0gNztcbiAgICAgIGNvbnN0IGJveEggPSBpc1RpZ2h0ID8gMTggOiAyMDtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDgsIDE1LCAzMCwgMC44OCknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTb2x2ZWQgPyAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNyknIDogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4zNSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIG5wLnggLSB0ZXh0VyAvIDIgLSBwYWRYLCBsYWJlbFkgLSBib3hIIC8gMiwgdGV4dFcgKyBwYWRYICogMiwgYm94SCwgNik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNTb2x2ZWQgPyAnI2ZkZTY4YScgOiAnI2YxZjVmOSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWxUZXh0LCBucC54LCBsYWJlbFkgKyAwLjUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA3LiBTaG9ja3dhdmVzICYgQ2VsZWJyYXRpb24gRmlyZXdvcmtzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2hvY2t3YXZlcykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHMuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBzLmFscGhhKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzLngsIHMueSwgcy5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBwLmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSA4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5zaXplICogYWxwaGEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEZBQ0lMSVRJRVMsXG4gIE1ZU1RFUklFUyxcbiAgUE9MSUNJRVMsXG4gIFJFQUxfV09STERfUkVGTEVDVElPTlMsXG4gIGdldE15c3RlcnlCeUlkLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHR5cGUge1xuICBDeWNsZVJlcG9ydEVudHJ5LFxuICBDeWNsZVN1bW1hcnksXG4gIEZhY2lsaXR5SWQsXG4gIEdhbWVTdGF0ZURhdGEsXG4gIE15c3RlcnlJZCxcbiAgUG9saWN5SWQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVElFUl9MQUJFTFMgPSBbJ0lkbGUnLCAnU3RhbmRhcmQnLCAnUHJpb3JpdHknLCAnTWVnYS1QdXNoJ10gYXMgY29uc3Q7XG5jb25zdCBUSUVSX01VTFRJUExJRVJTID0gWzAsIDEuMCwgMS43NSwgMi40NV07XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsU3RhdGUoKTogR2FtZVN0YXRlRGF0YSB7XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgY3ljbGU6IDEsXG4gICAgbWF4Q3ljbGVzOiAxMCxcbiAgICBzdGFydFllYXI6IDIwMjUsXG4gICAgcHVibGljVHJ1c3Q6IDc1LFxuICAgIGJ1ZGdldFRvdGFsOiAxNCxcbiAgICBhbGxvY2F0aW9uczoge1xuICAgICAgY29sbGlkZXI6IDEsXG4gICAgICB4ZW5vbjogMSxcbiAgICAgIGxpc2E6IDEsXG4gICAgICB0ZWxlc2NvcGU6IDEsXG4gICAgfSxcbiAgICB1bmZ1bmRlZFN0cmVhazoge1xuICAgICAgY29sbGlkZXI6IDAsXG4gICAgICB4ZW5vbjogMCxcbiAgICAgIGxpc2E6IDAsXG4gICAgICB0ZWxlc2NvcGU6IDAsXG4gICAgfSxcbiAgICBzZWxlY3RlZFBvbGljeTogJ25vbmUnLFxuICAgIHByb2dyZXNzOiB7XG4gICAgICBkYXJrX21hdHRlcjogMCxcbiAgICAgIGRhcmtfZW5lcmd5OiAwLFxuICAgICAgaHViYmxlX3RlbnNpb246IDAsXG4gICAgICBxdWFudHVtX2dyYXZpdHk6IDAsXG4gICAgICBjb25zY2lvdXNuZXNzOiAwLFxuICAgIH0sXG4gICAgc2VlbkJyaWVmaW5nczogW10sXG4gICAgdHV0b3JpYWxBY3RpdmU6IHRydWUsXG4gICAgdHV0b3JpYWxTdGVwOiAwLFxuICAgIHNjb3JlOiAwLFxuICAgIGJyZWFrdGhyb3VnaENvdW50OiAwLFxuICAgIHNob3J0ZmFsbENvdW50OiAwLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaHlkcmF0ZVN0YXRlKHJhdzogdW5rbm93bik6IEdhbWVTdGF0ZURhdGEge1xuICBjb25zdCBiYXNlID0gY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm4gYmFzZTtcbiAgY29uc3QgciA9IHJhdyBhcyBQYXJ0aWFsPEdhbWVTdGF0ZURhdGE+O1xuXG4gIGNvbnN0IHByb2dyZXNzID0geyAuLi5iYXNlLnByb2dyZXNzIH07XG4gIGlmIChyLnByb2dyZXNzICYmIHR5cGVvZiByLnByb2dyZXNzID09PSAnb2JqZWN0Jykge1xuICAgIGZvciAoY29uc3QgbSBvZiBNWVNURVJJRVMpIHtcbiAgICAgIGNvbnN0IHZhbCA9IChyLnByb2dyZXNzIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVttLmlkXTtcbiAgICAgIGlmICh0eXBlb2YgdmFsID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUodmFsKSkge1xuICAgICAgICBwcm9ncmVzc1ttLmlkXSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdmFsKSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWxsb2NhdGlvbnMgPSB7IC4uLmJhc2UuYWxsb2NhdGlvbnMgfTtcbiAgY29uc3QgdW5mdW5kZWRTdHJlYWsgPSB7IC4uLmJhc2UudW5mdW5kZWRTdHJlYWsgfTtcbiAgZm9yIChjb25zdCBmIG9mIEZBQ0lMSVRJRVMpIHtcbiAgICBjb25zdCBhVmFsID0gci5hbGxvY2F0aW9ucyA/IChyLmFsbG9jYXRpb25zIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVtmLmlkXSA6IHVuZGVmaW5lZDtcbiAgICBpZiAodHlwZW9mIGFWYWwgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShhVmFsKSkge1xuICAgICAgYWxsb2NhdGlvbnNbZi5pZF0gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigzLCBNYXRoLnJvdW5kKGFWYWwpKSk7XG4gICAgfVxuICAgIGNvbnN0IHVWYWwgPSByLnVuZnVuZGVkU3RyZWFrID8gKHIudW5mdW5kZWRTdHJlYWsgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pW2YuaWRdIDogdW5kZWZpbmVkO1xuICAgIGlmICh0eXBlb2YgdVZhbCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHVWYWwpKSB7XG4gICAgICB1bmZ1bmRlZFN0cmVha1tmLmlkXSA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQodVZhbCkpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHZhbGlkUG9saWN5OiBQb2xpY3lJZCA9XG4gICAgci5zZWxlY3RlZFBvbGljeSA9PT0gJ3BlZXJfYXVkaXQnIHx8XG4gICAgci5zZWxlY3RlZFBvbGljeSA9PT0gJ3B1YmxpY19zaG93Y2FzZScgfHxcbiAgICByLnNlbGVjdGVkUG9saWN5ID09PSAnc3ltcG9zaXVtJ1xuICAgICAgPyByLnNlbGVjdGVkUG9saWN5XG4gICAgICA6ICdub25lJztcblxuICByZXR1cm4ge1xuICAgIC4uLmJhc2UsXG4gICAgY3ljbGU6IE51bWJlci5pc0Zpbml0ZShyLmN5Y2xlKSA/IE1hdGgubWF4KDEsIE1hdGgubWluKDEwLCBNYXRoLnJvdW5kKHIuY3ljbGUhKSkpIDogYmFzZS5jeWNsZSxcbiAgICBwdWJsaWNUcnVzdDogTnVtYmVyLmlzRmluaXRlKHIucHVibGljVHJ1c3QpXG4gICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChyLnB1YmxpY1RydXN0ISkpKVxuICAgICAgOiBiYXNlLnB1YmxpY1RydXN0LFxuICAgIGJ1ZGdldFRvdGFsOiBOdW1iZXIuaXNGaW5pdGUoci5idWRnZXRUb3RhbCkgPyBNYXRoLm1heCg4LCBNYXRoLnJvdW5kKHIuYnVkZ2V0VG90YWwhKSkgOiBiYXNlLmJ1ZGdldFRvdGFsLFxuICAgIGFsbG9jYXRpb25zLFxuICAgIHVuZnVuZGVkU3RyZWFrLFxuICAgIHNlbGVjdGVkUG9saWN5OiB2YWxpZFBvbGljeSxcbiAgICBwcm9ncmVzcyxcbiAgICBzZWVuQnJpZWZpbmdzOiBBcnJheS5pc0FycmF5KHIuc2VlbkJyaWVmaW5ncykgPyByLnNlZW5CcmllZmluZ3MuZmlsdGVyKCh4KSA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpIDogW10sXG4gICAgdHV0b3JpYWxBY3RpdmU6IHR5cGVvZiByLnR1dG9yaWFsQWN0aXZlID09PSAnYm9vbGVhbicgPyByLnR1dG9yaWFsQWN0aXZlIDogZmFsc2UsXG4gICAgdHV0b3JpYWxTdGVwOiBOdW1iZXIuaXNGaW5pdGUoci50dXRvcmlhbFN0ZXApID8gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChyLnR1dG9yaWFsU3RlcCEpKSA6IDAsXG4gICAgc2NvcmU6IE51bWJlci5pc0Zpbml0ZShyLnNjb3JlKSA/IE1hdGgubWF4KDAsIE1hdGgucm91bmQoci5zY29yZSEpKSA6IDAsXG4gICAgYnJlYWt0aHJvdWdoQ291bnQ6IE51bWJlci5pc0Zpbml0ZShyLmJyZWFrdGhyb3VnaENvdW50KSA/IE1hdGgubWF4KDAsIE1hdGgucm91bmQoci5icmVha3Rocm91Z2hDb3VudCEpKSA6IDAsXG4gICAgc2hvcnRmYWxsQ291bnQ6IE51bWJlci5pc0Zpbml0ZShyLnNob3J0ZmFsbENvdW50KSA/IE1hdGgubWF4KDAsIE1hdGgucm91bmQoci5zaG9ydGZhbGxDb3VudCEpKSA6IDAsXG4gICAgc2NyZWVuOiAndGl0bGUnLCAvLyBBbHdheXMgb3BlbiBjbGVhbmx5IG9uIHRpdGxlIHdpdGggQ29udGludWUgb3B0aW9uXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQ3ljbGVCdWRnZXQocHVibGljVHJ1c3Q6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCBidWRnZXQgPSAxNDtcbiAgaWYgKHB1YmxpY1RydXN0ID49IDgwKSBidWRnZXQgKz0gMjsgLy8gSGlnaCBwdWJsaWMgZW50aHVzaWFzbSBib251c1xuICBlbHNlIGlmIChwdWJsaWNUcnVzdCA8IDQwKSBidWRnZXQgLT0gMjsgLy8gQXVzdGVyaXR5IGN1dFxuICByZXR1cm4gYnVkZ2V0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UG9saWN5Q29zdChwb2xpY3lJZDogUG9saWN5SWQpOiBudW1iZXIge1xuICBjb25zdCBwID0gUE9MSUNJRVMuZmluZCgoeCkgPT4geC5pZCA9PT0gcG9saWN5SWQpO1xuICByZXR1cm4gcCA/IHAuY29zdCA6IDA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRBbGxvY2F0ZWRDb3N0KHN0YXRlOiBHYW1lU3RhdGVEYXRhKTogbnVtYmVyIHtcbiAgbGV0IHN1bSA9IGdldFBvbGljeUNvc3Qoc3RhdGUuc2VsZWN0ZWRQb2xpY3kpO1xuICBmb3IgKGNvbnN0IGYgb2YgRkFDSUxJVElFUykge1xuICAgIGNvbnN0IHRpZXIgPSBzdGF0ZS5hbGxvY2F0aW9uc1tmLmlkXSA/PyAwO1xuICAgIHN1bSArPSBmLnRpZXJDb3N0c1t0aWVyXSA/PyAwO1xuICB9XG4gIHJldHVybiBzdW07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRSZW1haW5pbmdCdWRnZXQoc3RhdGU6IEdhbWVTdGF0ZURhdGEpOiBudW1iZXIge1xuICByZXR1cm4gc3RhdGUuYnVkZ2V0VG90YWwgLSBnZXRBbGxvY2F0ZWRDb3N0KHN0YXRlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNvbHZlZENvdW50KHN0YXRlOiBHYW1lU3RhdGVEYXRhKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1ZU1RFUklFUy5maWx0ZXIoKG0pID0+IHN0YXRlLnByb2dyZXNzW20uaWRdID49IDEwMCkubGVuZ3RoO1xufVxuXG4vKipcbiAqIFJldHVybnMgdG90YWwgc3luZXJneSBtdWx0aXBsaWVyIGJvbnVzIChlLmcuIDAuMjAgPSArMjAlKSBmZWVkaW5nIElOVE8gdGFyZ2V0TXlzdGVyeVxuICogZnJvbSBhbGwgb3RoZXIgbXlzdGVyaWVzIHRoYXQgaGF2ZSByZWFjaGVkIDUwJSAoTWFqb3IgQ2x1ZTogKzIwJSkgb3IgMTAwJSAoU29sdmVkOiArMzUlKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldFN5bmVyZ3lCb251c0ZvcihcbiAgcHJvZ3Jlc3M6IFJlY29yZDxNeXN0ZXJ5SWQsIG51bWJlcj4sXG4gIHRhcmdldE15c3Rlcnk6IE15c3RlcnlJZFxuKTogeyBib251c0ZyYWN0aW9uOiBudW1iZXI7IGFjdGl2ZVNvdXJjZXM6IHsgZnJvbTogTXlzdGVyeUlkOyBwY3Q6IG51bWJlciB9W10gfSB7XG4gIGxldCBib251c0ZyYWN0aW9uID0gMDtcbiAgY29uc3QgYWN0aXZlU291cmNlczogeyBmcm9tOiBNeXN0ZXJ5SWQ7IHBjdDogbnVtYmVyIH1bXSA9IFtdO1xuXG4gIGZvciAoY29uc3Qgc291cmNlIG9mIE1ZU1RFUklFUykge1xuICAgIGlmIChzb3VyY2UuaWQgPT09IHRhcmdldE15c3RlcnkpIGNvbnRpbnVlO1xuICAgIGNvbnN0IGxpbmtzVG9UYXJnZXQgPSBzb3VyY2Uuc3luZXJnaWVzLnNvbWUoKHMpID0+IHMudGFyZ2V0ID09PSB0YXJnZXRNeXN0ZXJ5KTtcbiAgICBpZiAoIWxpbmtzVG9UYXJnZXQpIGNvbnRpbnVlO1xuXG4gICAgY29uc3QgcCA9IHByb2dyZXNzW3NvdXJjZS5pZF07XG4gICAgaWYgKHAgPj0gMTAwKSB7XG4gICAgICBib251c0ZyYWN0aW9uICs9IDAuMzU7XG4gICAgICBhY3RpdmVTb3VyY2VzLnB1c2goeyBmcm9tOiBzb3VyY2UuaWQsIHBjdDogMzUgfSk7XG4gICAgfSBlbHNlIGlmIChwID49IDUwKSB7XG4gICAgICBib251c0ZyYWN0aW9uICs9IDAuMjtcbiAgICAgIGFjdGl2ZVNvdXJjZXMucHVzaCh7IGZyb206IHNvdXJjZS5pZCwgcGN0OiAyMCB9KTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHsgYm9udXNGcmFjdGlvbiwgYWN0aXZlU291cmNlcyB9O1xufVxuXG4vKipcbiAqIEV4ZWN1dGUgb25lIDUteWVhciBncmFudCBjeWNsZSwgbXV0YXRpbmcgYHN0YXRlYCBhbmQgcmV0dXJuaW5nIGEgZGV0YWlsZWQgQ3ljbGVTdW1tYXJ5LlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXhlY3V0ZUdyYW50Q3ljbGUoXG4gIHN0YXRlOiBHYW1lU3RhdGVEYXRhLFxuICBybmc6ICgpID0+IG51bWJlciA9IE1hdGgucmFuZG9tXG4pOiBDeWNsZVN1bW1hcnkge1xuICBjb25zdCBjeWNsZUNvbXBsZXRlZCA9IHN0YXRlLmN5Y2xlO1xuICBjb25zdCB5ZWFyU3RhcnQgPSBzdGF0ZS5zdGFydFllYXIgKyAoY3ljbGVDb21wbGV0ZWQgLSAxKSAqIDU7XG4gIGNvbnN0IHllYXJFbmQgPSB5ZWFyU3RhcnQgKyA1O1xuXG4gIGNvbnN0IGVudHJpZXM6IEN5Y2xlUmVwb3J0RW50cnlbXSA9IFtdO1xuICBjb25zdCBwcmV2UHJvZ3Jlc3MgPSB7IC4uLnN0YXRlLnByb2dyZXNzIH07XG4gIGxldCB0cnVzdERlbHRhID0gMDtcbiAgbGV0IGhhZFNob3J0ZmFsbCA9IGZhbHNlO1xuXG4gIGNvbnN0IHNwZW50ID0gZ2V0QWxsb2NhdGVkQ29zdChzdGF0ZSk7XG4gIGNvbnN0IHVuc3BlbnQgPSBNYXRoLm1heCgwLCBzdGF0ZS5idWRnZXRUb3RhbCAtIHNwZW50KTtcbiAgY29uc3QgdW5zcGVudFJhdGlvID0gc3RhdGUuYnVkZ2V0VG90YWwgPiAwID8gdW5zcGVudCAvIHN0YXRlLmJ1ZGdldFRvdGFsIDogMDtcblxuICAvLyBTbmFwc2hvdCBhY3RpdmUgc3luZXJnaWVzIGJlZm9yZSBjeWNsZSBnYWluc1xuICBjb25zdCBwcmV2U3luZXJneUNvdW50czogUmVjb3JkPE15c3RlcnlJZCwgbnVtYmVyPiA9IHtcbiAgICBkYXJrX21hdHRlcjogcHJldlByb2dyZXNzLmRhcmtfbWF0dGVyID49IDUwID8gMSA6IDAsXG4gICAgZGFya19lbmVyZ3k6IHByZXZQcm9ncmVzcy5kYXJrX2VuZXJneSA+PSA1MCA/IDEgOiAwLFxuICAgIGh1YmJsZV90ZW5zaW9uOiBwcmV2UHJvZ3Jlc3MuaHViYmxlX3RlbnNpb24gPj0gNTAgPyAxIDogMCxcbiAgICBxdWFudHVtX2dyYXZpdHk6IHByZXZQcm9ncmVzcy5xdWFudHVtX2dyYXZpdHkgPj0gNTAgPyAxIDogMCxcbiAgICBjb25zY2lvdXNuZXNzOiBwcmV2UHJvZ3Jlc3MuY29uc2Npb3VzbmVzcyA+PSA1MCA/IDEgOiAwLFxuICB9O1xuXG4gIC8vIENvdW5jaWwgUG9saWN5IGVmZmVjdHNcbiAgY29uc3Qgcmlza1JlZHVjdGlvbiA9IHN0YXRlLnNlbGVjdGVkUG9saWN5ID09PSAncGVlcl9hdWRpdCcgPyAxMCA6IDA7XG4gIGlmIChzdGF0ZS5zZWxlY3RlZFBvbGljeSA9PT0gJ3BlZXJfYXVkaXQnKSB7XG4gICAgZW50cmllcy5wdXNoKHtcbiAgICAgIGtpbmQ6ICdnb29kJyxcbiAgICAgIHRleHQ6ICdQZWVyLVJldmlldyBBdWRpdDogSW5kZXBlbmRlbnQgcGFuZWxzIHJldmlld2VkIGJsdWVwcmludHMsIGN1dHRpbmcgY2FsaWJyYXRpb24gZGVsYXkgcmlzayBieSAxMCUuJyxcbiAgICB9KTtcbiAgfSBlbHNlIGlmIChzdGF0ZS5zZWxlY3RlZFBvbGljeSA9PT0gJ3B1YmxpY19zaG93Y2FzZScpIHtcbiAgICB0cnVzdERlbHRhICs9IDEwO1xuICAgIGVudHJpZXMucHVzaCh7XG4gICAgICBraW5kOiAnZ29vZCcsXG4gICAgICB0ZXh0OiAnUHVibGljIFNjaWVuY2UgU2hvd2Nhc2U6IEdsb2JhbCBvYnNlcnZhdG9yeSBsaXZlc3RyZWFtcyBpbnNwaXJlZCBmYW1pbGllcyAmIHNjaG9vbHMgKCsxMCUgUHVibGljIFRydXN0KS4nLFxuICAgIH0pO1xuICB9IGVsc2UgaWYgKHN0YXRlLnNlbGVjdGVkUG9saWN5ID09PSAnc3ltcG9zaXVtJykge1xuICAgIC8vIEJvb3N0IENvbnNjaW91c25lc3MgKyBsb3dlc3QgdW5zb2x2ZWQgbXlzdGVyeVxuICAgIHN0YXRlLnByb2dyZXNzLmNvbnNjaW91c25lc3MgPSBNYXRoLm1pbigxMDAsIHN0YXRlLnByb2dyZXNzLmNvbnNjaW91c25lc3MgKyA4KTtcbiAgICBjb25zdCB1bnNvbHZlZCA9IE1ZU1RFUklFUy5maWx0ZXIoKG0pID0+IHN0YXRlLnByb2dyZXNzW20uaWRdIDwgMTAwKS5zb3J0KFxuICAgICAgKGEsIGIpID0+IHN0YXRlLnByb2dyZXNzW2EuaWRdIC0gc3RhdGUucHJvZ3Jlc3NbYi5pZF1cbiAgICApO1xuICAgIGNvbnN0IGxvd2VzdCA9IHVuc29sdmVkWzBdO1xuICAgIGlmIChsb3dlc3QpIHtcbiAgICAgIHN0YXRlLnByb2dyZXNzW2xvd2VzdC5pZF0gPSBNYXRoLm1pbigxMDAsIHN0YXRlLnByb2dyZXNzW2xvd2VzdC5pZF0gKyA2KTtcbiAgICAgIGVudHJpZXMucHVzaCh7XG4gICAgICAgIGtpbmQ6ICdzeW5lcmd5JyxcbiAgICAgICAgdGV4dDogYEludGVyZGlzY2lwbGluYXJ5IFN5bXBvc2l1bTogUGh5c2ljaXN0cyAmIG5ldXJvc2NpZW50aXN0cyBzaGFyZWQgaW5zaWdodHMgKCs4JSBDb25zY2lvdXNuZXNzLCArNiUgJHtsb3dlc3Quc2hvcnROYW1lfSkuYCxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBlbnRyaWVzLnB1c2goe1xuICAgICAgICBraW5kOiAnc3luZXJneScsXG4gICAgICAgIHRleHQ6ICdJbnRlcmRpc2NpcGxpbmFyeSBTeW1wb3NpdW06IENyb3NzLWZpZWxkIHRlYW1zIGFjY2VsZXJhdGVkIENvbnNjaW91c25lc3MgcmVzZWFyY2ggKCs4JSkuJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIC8vIEV2YWx1YXRlIGVhY2ggZmFjaWxpdHlcbiAgZm9yIChjb25zdCBmYWNpbGl0eSBvZiBGQUNJTElUSUVTKSB7XG4gICAgY29uc3QgdGllciA9IHN0YXRlLmFsbG9jYXRpb25zW2ZhY2lsaXR5LmlkXSA/PyAwO1xuICAgIGlmICh0aWVyID09PSAwKSB7XG4gICAgICBzdGF0ZS51bmZ1bmRlZFN0cmVha1tmYWNpbGl0eS5pZF0gPSAoc3RhdGUudW5mdW5kZWRTdHJlYWtbZmFjaWxpdHkuaWRdID8/IDApICsgMTtcbiAgICAgIGlmIChzdGF0ZS51bmZ1bmRlZFN0cmVha1tmYWNpbGl0eS5pZF0gPj0gMikge1xuICAgICAgICBoYWRTaG9ydGZhbGwgPSB0cnVlO1xuICAgICAgICB0cnVzdERlbHRhIC09IDc7XG4gICAgICAgIHN0YXRlLnNob3J0ZmFsbENvdW50ICs9IDE7XG4gICAgICAgIGVudHJpZXMucHVzaCh7XG4gICAgICAgICAga2luZDogJ3dhcm4nLFxuICAgICAgICAgIHRleHQ6IGBGdW5kaW5nIFNob3J0ZmFsbCBcdTIwMTQgJHtmYWNpbGl0eS5zaG9ydE5hbWV9OiBJZGxlIGZvciAke3N0YXRlLnVuZnVuZGVkU3RyZWFrW2ZhY2lsaXR5LmlkXX0gc3RyYWlnaHQgY3ljbGVzLiBQYXJ0bmVyIG5hdGlvbnMgcXVlc3Rpb25lZCB0aGUgZGVsYXkgKC03JSBUcnVzdCkuYCxcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBlbnRyaWVzLnB1c2goe1xuICAgICAgICAgIGtpbmQ6ICduZXV0cmFsJyxcbiAgICAgICAgICB0ZXh0OiBgJHtmYWNpbGl0eS5zaG9ydE5hbWV9OiBTdGFuZGJ5IG1vZGUgKCQwQikuIEZ1bmQgaXQgbmV4dCBjeWNsZSB0byBhdm9pZCBhIHN0YWZmaW5nIHNob3J0ZmFsbC5gLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGNvbnRpbnVlO1xuICAgIH1cblxuICAgIC8vIEZ1bmRlZCEgUmVzZXQgdW5mdW5kZWQgc3RyZWFrXG4gICAgc3RhdGUudW5mdW5kZWRTdHJlYWtbZmFjaWxpdHkuaWRdID0gMDtcbiAgICBjb25zdCBlZmZlY3RpdmVSaXNrID0gTWF0aC5tYXgoNCwgZmFjaWxpdHkuYmFzZVJpc2tQY3QgLSByaXNrUmVkdWN0aW9uICsgKHRpZXIgPT09IDMgPyA0IDogMCkpO1xuICAgIGNvbnN0IHJvbGwgPSBybmcoKSAqIDEwMDtcblxuICAgIGxldCBvdXRjb21lTXVsdCA9IDEuMDtcbiAgICBsZXQgb3V0Y29tZUxhYmVsID0gJ05vbWluYWwgUnVuJztcbiAgICBsZXQgZW50cnlLaW5kOiBDeWNsZVJlcG9ydEVudHJ5WydraW5kJ10gPSAnbmV1dHJhbCc7XG5cbiAgICBpZiAocm9sbCA8IGVmZmVjdGl2ZVJpc2spIHtcbiAgICAgIC8vIENhbGlicmF0aW9uIGRlbGF5IC8gc2hvcnRmYWxsXG4gICAgICBvdXRjb21lTXVsdCA9IDAuNTU7XG4gICAgICBvdXRjb21lTGFiZWwgPSAnQ2FsaWJyYXRpb24gRGVsYXknO1xuICAgICAgZW50cnlLaW5kID0gJ3dhcm4nO1xuICAgICAgaGFkU2hvcnRmYWxsID0gdHJ1ZTtcbiAgICAgIHN0YXRlLnNob3J0ZmFsbENvdW50ICs9IDE7XG4gICAgICBjb25zdCBwZW5hbHR5ID0gdGllciA+PSAzID8gNiA6IDQ7XG4gICAgICB0cnVzdERlbHRhIC09IHBlbmFsdHk7XG4gICAgfSBlbHNlIGlmIChyb2xsID4gMTAwIC0gZmFjaWxpdHkuYnJlYWt0aHJvdWdoUGN0KSB7XG4gICAgICAvLyBCcmVha3Rocm91Z2ggc3VyZ2UhXG4gICAgICBvdXRjb21lTXVsdCA9IDEuNDU7XG4gICAgICBvdXRjb21lTGFiZWwgPSAnQnJlYWt0aHJvdWdoIFN1cmdlISc7XG4gICAgICBlbnRyeUtpbmQgPSAnZ29vZCc7XG4gICAgICB0cnVzdERlbHRhICs9IDQ7XG4gICAgfVxuXG4gICAgY29uc3QgdGllck11bHQgPSBUSUVSX01VTFRJUExJRVJTW3RpZXJdO1xuICAgIGNvbnN0IGdhaW5zVGV4dDogc3RyaW5nW10gPSBbXTtcblxuICAgIGZvciAoY29uc3QgdGFyZ2V0IG9mIGZhY2lsaXR5LnRhcmdldHMpIHtcbiAgICAgIGlmIChzdGF0ZS5wcm9ncmVzc1t0YXJnZXQubXlzdGVyeV0gPj0gMTAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHsgYm9udXNGcmFjdGlvbiB9ID0gZ2V0U3luZXJneUJvbnVzRm9yKHByZXZQcm9ncmVzcywgdGFyZ2V0Lm15c3RlcnkpO1xuICAgICAgY29uc3QgcmF3R2FpbiA9IHRhcmdldC5iYXNlR2FpbiAqIHRpZXJNdWx0ICogb3V0Y29tZU11bHQgKiAoMSArIGJvbnVzRnJhY3Rpb24pO1xuICAgICAgY29uc3QgZ2FpbiA9IE1hdGgubWF4KDIsIE1hdGgucm91bmQocmF3R2FpbikpO1xuICAgICAgc3RhdGUucHJvZ3Jlc3NbdGFyZ2V0Lm15c3RlcnldID0gTWF0aC5taW4oMTAwLCBzdGF0ZS5wcm9ncmVzc1t0YXJnZXQubXlzdGVyeV0gKyBnYWluKTtcbiAgICAgIGNvbnN0IG1EZWYgPSBnZXRNeXN0ZXJ5QnlJZCh0YXJnZXQubXlzdGVyeSk7XG4gICAgICBjb25zdCBzeW5UYWcgPSBib251c0ZyYWN0aW9uID4gMCA/IGAgKCske01hdGgucm91bmQoYm9udXNGcmFjdGlvbiAqIDEwMCl9JSBzeW4pYCA6ICcnO1xuICAgICAgZ2FpbnNUZXh0LnB1c2goYCR7bURlZi5zaG9ydE5hbWV9ICske2dhaW59JSR7c3luVGFnfWApO1xuICAgIH1cblxuICAgIGlmIChnYWluc1RleHQubGVuZ3RoID09PSAwKSB7XG4gICAgICBlbnRyaWVzLnB1c2goe1xuICAgICAgICBraW5kOiAnZ29vZCcsXG4gICAgICAgIHRleHQ6IGAke2ZhY2lsaXR5LnNob3J0TmFtZX0gKCR7VElFUl9MQUJFTFNbdGllcl19KTogUHVibGlzaGVkIG9wZW4gdmVyaWZpY2F0aW9uIGRhdGEgZm9yIGFscmVhZHktc29sdmVkIG15c3RlcmllcyAoKzIlIFRydXN0KS5gLFxuICAgICAgfSk7XG4gICAgICB0cnVzdERlbHRhICs9IDI7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHRydXN0VGFnID1cbiAgICAgICAgb3V0Y29tZUxhYmVsID09PSAnQ2FsaWJyYXRpb24gRGVsYXknXG4gICAgICAgICAgPyBgICgtJHt0aWVyID49IDMgPyA2IDogNH0lIFRydXN0KWBcbiAgICAgICAgICA6IG91dGNvbWVMYWJlbCA9PT0gJ0JyZWFrdGhyb3VnaCBTdXJnZSEnXG4gICAgICAgICAgICA/ICcgKCs0JSBUcnVzdCknXG4gICAgICAgICAgICA6ICcnO1xuICAgICAgZW50cmllcy5wdXNoKHtcbiAgICAgICAga2luZDogZW50cnlLaW5kLFxuICAgICAgICB0ZXh0OiBgJHtmYWNpbGl0eS5zaG9ydE5hbWV9ICgke291dGNvbWVMYWJlbH0ke3RydXN0VGFnfSk6ICR7Z2FpbnNUZXh0LmpvaW4oJywgJyl9LmAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICAvLyBVbnNwZW50IGJ1ZGdldCBzaG9ydGZhbGwgY2hlY2tcbiAgaWYgKHVuc3BlbnRSYXRpbyA+IDAuNCAmJiBnZXRTb2x2ZWRDb3VudChzdGF0ZSkgPCA1KSB7XG4gICAgaGFkU2hvcnRmYWxsID0gdHJ1ZTtcbiAgICBzdGF0ZS5zaG9ydGZhbGxDb3VudCArPSAxO1xuICAgIHRydXN0RGVsdGEgLT0gNjtcbiAgICBlbnRyaWVzLnB1c2goe1xuICAgICAga2luZDogJ3dhcm4nLFxuICAgICAgdGV4dDogYFVuc3BlbnQgR3JhbnQgU2hvcnRmYWxsOiAkJHt1bnNwZW50fUIgd2VudCB1bnVzZWQgdGhpcyBjeWNsZS4gTGF3bWFrZXJzIHRyaW1tZWQgZW50aHVzaWFzbSAoLTYlIFRydXN0KS5gLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gRGV0ZWN0IG5ld2x5IHVubG9ja2VkIGNsdWVzICg1MCUpIGFuZCBzb2x2ZWQgbXlzdGVyaWVzICgxMDAlKVxuICBjb25zdCBuZXdseVNvbHZlZDogTXlzdGVyeUlkW10gPSBbXTtcbiAgY29uc3QgbmV3U3luZXJnaWVzOiBzdHJpbmdbXSA9IFtdO1xuXG4gIGZvciAoY29uc3QgbSBvZiBNWVNURVJJRVMpIHtcbiAgICBjb25zdCBiZWZvcmUgPSBwcmV2UHJvZ3Jlc3NbbS5pZF07XG4gICAgY29uc3QgYWZ0ZXIgPSBzdGF0ZS5wcm9ncmVzc1ttLmlkXTtcblxuICAgIGlmIChiZWZvcmUgPCA1MCAmJiBhZnRlciA+PSA1MCAmJiBhZnRlciA8IDEwMCAmJiBwcmV2U3luZXJneUNvdW50c1ttLmlkXSA9PT0gMCkge1xuICAgICAgY29uc3QgdGFyZ2V0cyA9IG0uc3luZXJnaWVzLm1hcCgocykgPT4gZ2V0TXlzdGVyeUJ5SWQocy50YXJnZXQpLnNob3J0TmFtZSkuam9pbignICYgJyk7XG4gICAgICBuZXdTeW5lcmdpZXMucHVzaChgJHttLnNob3J0TmFtZX0gaGl0IDUwJSBNYWpvciBDbHVlISBTeW5lcmd5IGJlYW0gdW5sb2NrZWQgKCsyMCUgc3BlZWQgdG8gJHt0YXJnZXRzfSkuYCk7XG4gICAgICBlbnRyaWVzLnB1c2goe1xuICAgICAgICBraW5kOiAnc3luZXJneScsXG4gICAgICAgIHRleHQ6IGBTeW5lcmd5IFVubG9ja2VkOiAke20uc2hvcnROYW1lfSBNYWpvciBDbHVlIG5vdyBib29zdHMgJHt0YXJnZXRzfSBieSArMjAlIWAsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAoYmVmb3JlIDwgMTAwICYmIGFmdGVyID49IDEwMCkge1xuICAgICAgbmV3bHlTb2x2ZWQucHVzaChtLmlkKTtcbiAgICAgIHN0YXRlLmJyZWFrdGhyb3VnaENvdW50ICs9IDE7XG4gICAgICB0cnVzdERlbHRhICs9IDEyO1xuICAgICAgY29uc3QgdGFyZ2V0cyA9IG0uc3luZXJnaWVzLm1hcCgocykgPT4gZ2V0TXlzdGVyeUJ5SWQocy50YXJnZXQpLnNob3J0TmFtZSkuam9pbignICYgJyk7XG4gICAgICBuZXdTeW5lcmdpZXMucHVzaChgJHttLnNob3J0TmFtZX0gU09MVkVEICgxMDAlKSEgRnVsbCBzeW5lcmd5IHBvd2VyICgrMzUlIHRvICR7dGFyZ2V0c30pLmApO1xuICAgICAgZW50cmllcy5wdXNoKHtcbiAgICAgICAga2luZDogJ2dvb2QnLFxuICAgICAgICB0ZXh0OiBgSElTVE9SSUMgQlJFQUtUSFJPVUdIOiAke20ubmFtZX0gc29sdmVkICgxMDAlKSEgUHVibGljIFRydXN0ICsxMiUgJiArMzUlIHN5bmVyZ3kgdG8gJHt0YXJnZXRzfSFgLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLy8gQXBwbHkgUHVibGljIFRydXN0IGRlbHRhXG4gIHN0YXRlLnB1YmxpY1RydXN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdGF0ZS5wdWJsaWNUcnVzdCArIHRydXN0RGVsdGEpKTtcblxuICAvLyBVcGRhdGUgc2NvcmVcbiAgY29uc3QgdG90YWxQY3QgPSBNWVNURVJJRVMucmVkdWNlKChhY2MsIG0pID0+IGFjYyArIHN0YXRlLnByb2dyZXNzW20uaWRdLCAwKTtcbiAgY29uc3Qgc29sdmVkQ291bnQgPSBnZXRTb2x2ZWRDb3VudChzdGF0ZSk7XG4gIHN0YXRlLnNjb3JlID0gTWF0aC5yb3VuZChcbiAgICB0b3RhbFBjdCAqIDEwICsgc29sdmVkQ291bnQgKiA1MDAgKyBzdGF0ZS5wdWJsaWNUcnVzdCAqIDE1ICsgKHN0YXRlLm1heEN5Y2xlcyAtIGN5Y2xlQ29tcGxldGVkKSAqIDEyMFxuICApO1xuXG4gIC8vIENoZWNrIGVuZC1nYW1lIGNvbmRpdGlvbnNcbiAgaWYgKHNvbHZlZENvdW50ID49IDUpIHtcbiAgICBzdGF0ZS5zY3JlZW4gPSAndmljdG9yeSc7XG4gIH0gZWxzZSBpZiAoc3RhdGUucHVibGljVHJ1c3QgPD0gMCB8fCBjeWNsZUNvbXBsZXRlZCA+PSBzdGF0ZS5tYXhDeWNsZXMpIHtcbiAgICBzdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICB9IGVsc2Uge1xuICAgIC8vIEFkdmFuY2UgdG8gbmV4dCA1LXllYXIgY3ljbGVcbiAgICBzdGF0ZS5jeWNsZSArPSAxO1xuICAgIHN0YXRlLmJ1ZGdldFRvdGFsID0gY29tcHV0ZUN5Y2xlQnVkZ2V0KHN0YXRlLnB1YmxpY1RydXN0KTtcbiAgICBzdGF0ZS5zZWxlY3RlZFBvbGljeSA9ICdub25lJztcbiAgICAvLyBDbGFtcCBhbGxvY2F0aW9ucyBpZiBhdXN0ZXJpdHkgcmVkdWNlZCBidWRnZXRcbiAgICB3aGlsZSAoZ2V0QWxsb2NhdGVkQ29zdChzdGF0ZSkgPiBzdGF0ZS5idWRnZXRUb3RhbCkge1xuICAgICAgY29uc3QgaGlnaGVzdEZhY2lsaXR5ID0gWy4uLkZBQ0lMSVRJRVNdLnNvcnQoXG4gICAgICAgIChhLCBiKSA9PiBzdGF0ZS5hbGxvY2F0aW9uc1tiLmlkXSAtIHN0YXRlLmFsbG9jYXRpb25zW2EuaWRdXG4gICAgICApWzBdO1xuICAgICAgaWYgKHN0YXRlLmFsbG9jYXRpb25zW2hpZ2hlc3RGYWNpbGl0eS5pZF0gPiAwKSB7XG4gICAgICAgIHN0YXRlLmFsbG9jYXRpb25zW2hpZ2hlc3RGYWNpbGl0eS5pZF0gLT0gMTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHJlZmxlY3Rpb24gPVxuICAgIFJFQUxfV09STERfUkVGTEVDVElPTlNbKGN5Y2xlQ29tcGxldGVkIC0gMSkgJSBSRUFMX1dPUkxEX1JFRkxFQ1RJT05TLmxlbmd0aF07XG5cbiAgcmV0dXJuIHtcbiAgICBjeWNsZUNvbXBsZXRlZCxcbiAgICB5ZWFyU3RhcnQsXG4gICAgeWVhckVuZCxcbiAgICBlbnRyaWVzLFxuICAgIHRydXN0RGVsdGEsXG4gICAgbmV3bHlTb2x2ZWQsXG4gICAgbmV3U3luZXJnaWVzLFxuICAgIGhhZFNob3J0ZmFsbCxcbiAgICByZWFsV29ybGRSZWZsZWN0aW9uOiByZWZsZWN0aW9uLFxuICB9O1xufVxuIiwgImltcG9ydCB7XG4gIGRlbGV0ZVN0YXRlLFxuICBsb2FkU3RhdGUsXG4gIHJlZ2lzdGVyQXV0b1NhdmUsXG4gIHNhdmVTdGF0ZSxcbn0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDb3VuY2lsQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IE9ic2VydmF0b3J5Qm9hcmRDYW52YXMgfSBmcm9tICcuL2JvYXJkQ2FudmFzJztcbmltcG9ydCB7XG4gIENPTkNFUFRfQlJJRUZJTkdTLFxuICBGQUNJTElUSUVTLFxuICBHTE9TU0FSWSxcbiAgTVlTVEVSSUVTLFxuICBQT0xJQ0lFUyxcbiAgVFVUT1JJQUxfU1RFUFMsXG4gIGdldEZhY2lsaXR5QnlJZCxcbiAgZ2V0TXlzdGVyeUJ5SWQsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQge1xuICBUSUVSX0xBQkVMUyxcbiAgY3JlYXRlSW5pdGlhbFN0YXRlLFxuICBleGVjdXRlR3JhbnRDeWNsZSxcbiAgZ2V0UmVtYWluaW5nQnVkZ2V0LFxuICBnZXRTb2x2ZWRDb3VudCxcbiAgZ2V0U3luZXJneUJvbnVzRm9yLFxuICBoeWRyYXRlU3RhdGUsXG59IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7XG4gIENvbmNlcHRCcmllZmluZyxcbiAgQ3ljbGVTdW1tYXJ5LFxuICBGYWNpbGl0eUlkLFxuICBHYW1lU3RhdGVEYXRhLFxuICBMaWZldGltZVJlY29yZCxcbiAgTXlzdGVyeUlkLFxuICBQb2xpY3lJZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2Nvc21pY19jb3VuY2lsX3J1bl92MSc7XG5jb25zdCBSRUNPUkRfS0VZID0gJ2Nvc21pY19jb3VuY2lsX3JlY29yZHNfdjEnO1xuXG5jbGFzcyBDb3NtaWNEaXNjb3ZlcnlBcHAge1xuICBwcml2YXRlIHN0YXRlOiBHYW1lU3RhdGVEYXRhID0gY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gIHByaXZhdGUgcmVjb3JkczogTGlmZXRpbWVSZWNvcmQgPSB7IGJlc3RTY29yZTogMCwgdmljdG9yaWVzOiAwLCBmYXN0ZXN0Q3ljbGVzOiBudWxsIH07XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgQ291bmNpbEF1ZGlvKCk7XG4gIHByaXZhdGUgYm9hcmQ6IE9ic2VydmF0b3J5Qm9hcmRDYW52YXM7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRzID0gMDtcbiAgcHJpdmF0ZSBwZW5kaW5nQnJpZWZpbmdzOiBDb25jZXB0QnJpZWZpbmdbXSA9IFtdO1xuICBwcml2YXRlIG1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGhhc1NhdmVkUnVuID0gZmFsc2U7XG5cbiAgLy8gRE9NIEVsZW1lbnRzXG4gIHByaXZhdGUgZWxUb3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBlbEJvdHRvbURlY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm90dG9tLWRlY2snKSE7XG4gIHByaXZhdGUgZWxCb2FyZEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm9hcmQtaGludC1jaGlwJykhO1xuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZWxCdG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtZ2FtZScpITtcbiAgcHJpdmF0ZSBlbEJ0bkNvbnRpbnVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb250aW51ZS1nYW1lJykhO1xuICBwcml2YXRlIGVsSHVkWWVhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQteWVhcicpITtcbiAgcHJpdmF0ZSBlbEh1ZEN5Y2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jeWNsZScpITtcbiAgcHJpdmF0ZSBlbEh1ZEJ1ZGdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYnVkZ2V0JykhO1xuICBwcml2YXRlIGVsSHVkVHJ1c3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRydXN0JykhO1xuICBwcml2YXRlIGVsSHVkVHJ1c3RCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRydXN0LWJhcicpITtcbiAgcHJpdmF0ZSBlbEh1ZFNvbHZlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc29sdmVkJykhO1xuICBwcml2YXRlIGVsQnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykhO1xuICBwcml2YXRlIGVsQnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSBlbEZhY2lsaXRpZXNHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZhY2lsaXRpZXMtZ3JpZCcpITtcbiAgcHJpdmF0ZSBlbERpcmVjdGl2ZXNDb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlyZWN0aXZlcy1jb250YWluZXInKSE7XG4gIHByaXZhdGUgZWxCdG5BZHZhbmNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hZHZhbmNlLWN5Y2xlJykhO1xuICBwcml2YXRlIGVsVHV0b3JpYWxDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWNhcmQnKSE7XG4gIHByaXZhdGUgZWxUdXRvcmlhbFN0ZXBUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtc3RlcC10YWcnKSE7XG4gIHByaXZhdGUgZWxUdXRvcmlhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLXRpdGxlJykhO1xuICBwcml2YXRlIGVsVHV0b3JpYWxUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLXRleHQnKSE7XG4gIHByaXZhdGUgZWxCdG5UdXRvcmlhbE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsLW5leHQnKSE7XG4gIHByaXZhdGUgZWxCdG5UdXRvcmlhbFNraXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsLXNraXAnKSE7XG4gIHByaXZhdGUgZWxNb2RhbEJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykhO1xuICBwcml2YXRlIGVsTW9kYWxDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNhcmQnKSE7XG4gIHByaXZhdGUgZWxNb2RhbEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1raWNrZXInKSE7XG4gIHByaXZhdGUgZWxNb2RhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJykhO1xuICBwcml2YXRlIGVsTW9kYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJvZHknKSE7XG4gIHByaXZhdGUgZWxNb2RhbEZvb3RlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1mb290ZXInKSE7XG4gIHByaXZhdGUgZWxCdG5Nb2RhbENsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RhbC1jbG9zZScpITtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm9hcmQtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5ib2FyZCA9IG5ldyBPYnNlcnZhdG9yeUJvYXJkQ2FudmFzKFxuICAgICAgY2FudmFzLFxuICAgICAgKG15c3RlcnlJZCkgPT4gdGhpcy5oYW5kbGVNeXN0ZXJ5Tm9kZUNsaWNrKG15c3RlcnlJZCksXG4gICAgICAoKSA9PiB0aGlzLmNvbXB1dGVTYWZlQm9hcmRCb3VuZHMoKVxuICAgICk7XG5cbiAgICB0aGlzLmJpbmRVSUV2ZW50cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB2b2lkIHRoaXMuaW5pdEFzeW5jKCk7XG4gICAgdGhpcy5zdGFydExvb3AoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaW5pdEFzeW5jKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBmb250IHJlYWRpbmVzcyBlcnJvcnMgaW4gcmVzdHJpY3RlZCBlbnZpcm9ubWVudHNcbiAgICB9XG5cbiAgICBjb25zdCBbc2F2ZWRSdW4sIHNhdmVkUmVjXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRTdGF0ZTxHYW1lU3RhdGVEYXRhIHwgbnVsbD4oU0FWRV9LRVksIG51bGwpLFxuICAgICAgbG9hZFN0YXRlPExpZmV0aW1lUmVjb3JkPihSRUNPUkRfS0VZLCB7IGJlc3RTY29yZTogMCwgdmljdG9yaWVzOiAwLCBmYXN0ZXN0Q3ljbGVzOiBudWxsIH0pLFxuICAgIF0pO1xuXG4gICAgaWYgKHNhdmVkUmVjICYmIHR5cGVvZiBzYXZlZFJlYyA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHRoaXMucmVjb3JkcyA9IHtcbiAgICAgICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWRSZWMuYmVzdFNjb3JlKSA/IHNhdmVkUmVjLmJlc3RTY29yZSA6IDAsXG4gICAgICAgIHZpY3RvcmllczogTnVtYmVyLmlzRmluaXRlKHNhdmVkUmVjLnZpY3RvcmllcykgPyBzYXZlZFJlYy52aWN0b3JpZXMgOiAwLFxuICAgICAgICBmYXN0ZXN0Q3ljbGVzOiB0eXBlb2Ygc2F2ZWRSZWMuZmFzdGVzdEN5Y2xlcyA9PT0gJ251bWJlcicgPyBzYXZlZFJlYy5mYXN0ZXN0Q3ljbGVzIDogbnVsbCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgaWYgKHNhdmVkUnVuICYmIHR5cGVvZiBzYXZlZFJ1biA9PT0gJ29iamVjdCcgJiYgc2F2ZWRSdW4uY3ljbGUgPj0gMSAmJiBzYXZlZFJ1bi5jeWNsZSA8PSAxMCkge1xuICAgICAgdGhpcy5oYXNTYXZlZFJ1biA9IHRydWU7XG4gICAgICB0aGlzLnN0YXRlID0gaHlkcmF0ZVN0YXRlKHNhdmVkUnVuKTtcbiAgICAgIHRoaXMuZWxCdG5Db250aW51ZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgW1NBVkVfS0VZXTogdGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyA/IHRoaXMuc3RhdGUgOiBudWxsLFxuICAgICAgICBbUkVDT1JEX0tFWV06IHRoaXMucmVjb3JkcyxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMDAwMCB9XG4gICAgKTtcblxuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMucmVuZGVyQWxsVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVNhZmVCb2FyZEJvdW5kcygpOiB7IHRvcDogbnVtYmVyOyBib3R0b206IG51bWJlciB9IHtcbiAgICBjb25zdCBoID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgcmV0dXJuIHsgdG9wOiA0MCwgYm90dG9tOiBoIC0gNDAgfTtcbiAgICB9XG4gICAgY29uc3Qgc3BhY2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvYXJkLXNwYWNlcicpO1xuICAgIGlmIChzcGFjZXIpIHtcbiAgICAgIGNvbnN0IHIgPSBzcGFjZXIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoci5oZWlnaHQgPiA0MCkge1xuICAgICAgICByZXR1cm4geyB0b3A6IHIudG9wICsgOCwgYm90dG9tOiByLmJvdHRvbSAtIDggfTtcbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3QgdG9wUmVjdCA9IHRoaXMuZWxUb3BIdWQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgYm90UmVjdCA9IHRoaXMuZWxCb3R0b21EZWNrLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHRvcCA9IE1hdGgubWF4KDYwLCAodG9wUmVjdC5oZWlnaHQgPiAwID8gdG9wUmVjdC5ib3R0b20gOiA2NCkgKyAxMik7XG4gICAgY29uc3QgYm90dG9tID0gTWF0aC5taW4oaCAtIDE0MCwgKGJvdFJlY3QuaGVpZ2h0ID4gMCA/IGJvdFJlY3QudG9wIDogaCAtIDIyMCkgLSAxMCk7XG4gICAgcmV0dXJuIHsgdG9wLCBib3R0b206IE1hdGgubWF4KHRvcCArIDgwLCBib3R0b20pIH07XG4gIH1cblxuICBwcml2YXRlIGJpbmRVSUV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgICAgdGhpcy5ib2FyZC5yZXNpemUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkNvbnRpbnVlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmNvbnRpbnVlU2F2ZWRSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5BZHZhbmNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVBZHZhbmNlQ3ljbGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5UdXRvcmlhbE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBpZiAodGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgKyAxIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gICAgICB0aGlzLnN5bmNIYW5kbGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5UdXRvcmlhbFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gICAgICB0aGlzLnN5bmNIYW5kbGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5Nb2RhbENsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsTW9kYWxCYWNrZHJvcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMuZWxNb2RhbEJhY2tkcm9wKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmIHRoaXMubW9kYWxPcGVuKSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKS50aGVuKCgpID0+IHRoaXMuYXVkaW8ucGxheSgnYWxsb2NhdGUnKSk7XG4gICAgdGhpcy5zdGF0ZSA9IGNyZWF0ZUluaXRpYWxTdGF0ZSgpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUudHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLmhhc1NhdmVkUnVuID0gZmFsc2U7XG4gICAgdm9pZCBkZWxldGVTdGF0ZShTQVZFX0tFWSk7XG4gICAgdGhpcy5zaG93R2FtZXBsYXlDaHJvbWUoKTtcbiAgICB0aGlzLnJlbmRlckFsbFVJKCk7XG4gICAgdGhpcy5zeW5jSGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbnRpbnVlU2F2ZWRSdW4oKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCkudGhlbigoKSA9PiB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJykpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2hvd0dhbWVwbGF5Q2hyb21lKCk7XG4gICAgdGhpcy5yZW5kZXJBbGxVSSgpO1xuICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93R2FtZXBsYXlDaHJvbWUoKTogdm9pZCB7XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVG9wSHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxCb3R0b21EZWNrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxCb2FyZEhpbnQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmVsQnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbic7XG4gIH1cblxuICBwcml2YXRlIGFkanVzdEZhY2lsaXR5VGllcihmYWNpbGl0eUlkOiBGYWNpbGl0eUlkLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZiA9IGdldEZhY2lsaXR5QnlJZChmYWNpbGl0eUlkKTtcbiAgICBjb25zdCBjdXJUaWVyID0gdGhpcy5zdGF0ZS5hbGxvY2F0aW9uc1tmYWNpbGl0eUlkXTtcbiAgICBjb25zdCBuZXh0VGllciA9IE1hdGgubWF4KDAsIE1hdGgubWluKDMsIGN1clRpZXIgKyBkZWx0YSkpO1xuICAgIGlmIChuZXh0VGllciA9PT0gY3VyVGllcikgcmV0dXJuO1xuXG4gICAgY29uc3QgY29zdERpZmYgPSBmLnRpZXJDb3N0c1tuZXh0VGllcl0gLSBmLnRpZXJDb3N0c1tjdXJUaWVyXTtcbiAgICBpZiAoY29zdERpZmYgPiBnZXRSZW1haW5pbmdCdWRnZXQodGhpcy5zdGF0ZSkpIHJldHVybjtcblxuICAgIHRoaXMuc3RhdGUuYWxsb2NhdGlvbnNbZmFjaWxpdHlJZF0gPSBuZXh0VGllcjtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoZGVsdGEgPiAwID8gJ2FsbG9jYXRlJyA6ICdkZWFsbG9jYXRlJyk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMCk7XG4gICAgdGhpcy5yZW5kZXJBbGxVSSgpO1xuICAgIHRoaXMuc3luY0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVQb2xpY3kocG9saWN5SWQ6IFBvbGljeUlkKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dDogUG9saWN5SWQgPSB0aGlzLnN0YXRlLnNlbGVjdGVkUG9saWN5ID09PSBwb2xpY3lJZCA/ICdub25lJyA6IHBvbGljeUlkO1xuICAgIGNvbnN0IHByZXZDb3N0ID0gUE9MSUNJRVMuZmluZCgocCkgPT4gcC5pZCA9PT0gdGhpcy5zdGF0ZS5zZWxlY3RlZFBvbGljeSk/LmNvc3QgPz8gMDtcbiAgICBjb25zdCBuZXh0Q29zdCA9IFBPTElDSUVTLmZpbmQoKHApID0+IHAuaWQgPT09IG5leHQpPy5jb3N0ID8/IDA7XG4gICAgaWYgKG5leHRDb3N0IC0gcHJldkNvc3QgPiBnZXRSZW1haW5pbmdCdWRnZXQodGhpcy5zdGF0ZSkpIHJldHVybjtcblxuICAgIHRoaXMuc3RhdGUuc2VsZWN0ZWRQb2xpY3kgPSBuZXh0O1xuICAgIHRoaXMuYXVkaW8ucGxheShuZXh0ID09PSAnbm9uZScgPyAnZGVhbGxvY2F0ZScgOiAnYWxsb2NhdGUnKTtcbiAgICB0aGlzLnJlbmRlckFsbFVJKCk7XG4gICAgdGhpcy5zeW5jSGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUFkdmFuY2VDeWNsZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby5wbGF5KCdjeWNsZScpO1xuICAgIHRoaXMuYm9hcmQudHJpZ2dlckN5Y2xlUHVsc2UoKTtcblxuICAgIGNvbnN0IHN1bW1hcnkgPSBleGVjdXRlR3JhbnRDeWNsZSh0aGlzLnN0YXRlKTtcblxuICAgIC8vIFRyaWdnZXIgdmlzdWFsIGNlbGVicmF0aW9ucyAmIGF1ZGlvIGZvciBicmVha3Rocm91Z2hzIC8gc3luZXJnaWVzIC8gc2hvcnRmYWxsc1xuICAgIGlmIChzdW1tYXJ5Lm5ld2x5U29sdmVkLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnYnJlYWt0aHJvdWdoJyk7XG4gICAgICBmb3IgKGNvbnN0IG1JZCBvZiBzdW1tYXJ5Lm5ld2x5U29sdmVkKSB7XG4gICAgICAgIGNvbnN0IG0gPSBnZXRNeXN0ZXJ5QnlJZChtSWQpO1xuICAgICAgICB0aGlzLmJvYXJkLnRyaWdnZXJDZWxlYnJhdGlvbihtSWQsIG0uY29sb3IpO1xuICAgICAgfVxuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMjAsIDQwLCAzMF0pO1xuICAgIH0gZWxzZSBpZiAoc3VtbWFyeS5uZXdTeW5lcmdpZXMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzeW5lcmd5Jyk7XG4gICAgfSBlbHNlIGlmIChzdW1tYXJ5LmhhZFNob3J0ZmFsbCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzaG9ydGZhbGwnKTtcbiAgICB9XG5cbiAgICAvLyBRdWV1ZSBhdXRvbWF0aWMgaW4tZ2FtZSBlZHVjYXRpb25hbCBicmllZmluZ3MgKG9uY2UgcGVyIGNvbmNlcHQpXG4gICAgdGhpcy5lbnF1ZXVlQnJpZWZpbmdJZk5ldygnZmlyc3RfYnJlYWt0aHJvdWdoJywgc3VtbWFyeS5uZXdseVNvbHZlZC5sZW5ndGggPiAwKTtcbiAgICB0aGlzLmVucXVldWVCcmllZmluZ0lmTmV3KCdmaXJzdF9zeW5lcmd5Jywgc3VtbWFyeS5uZXdTeW5lcmdpZXMubGVuZ3RoID4gMCk7XG4gICAgdGhpcy5lbnF1ZXVlQnJpZWZpbmdJZk5ldygnZmlyc3Rfc2hvcnRmYWxsJywgc3VtbWFyeS5oYWRTaG9ydGZhbGwpO1xuICAgIHRoaXMuZW5xdWV1ZUJyaWVmaW5nSWZOZXcoJ2NvdW5jaWxfd29ya2Zsb3cnLCB0aGlzLnN0YXRlLmN5Y2xlID09PSAyICYmIHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpO1xuXG4gICAgLy8gUGVyc2lzdCBwcm9ncmVzcyAvIHJlY29yZHNcbiAgICBjb25zdCBwb3N0U2NyZWVuID0gdGhpcy5zdGF0ZS5zY3JlZW4gYXMgc3RyaW5nO1xuICAgIGlmIChwb3N0U2NyZWVuID09PSAndmljdG9yeScgfHwgcG9zdFNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NvcmUgPiB0aGlzLnJlY29yZHMuYmVzdFNjb3JlKSB7XG4gICAgICAgIHRoaXMucmVjb3Jkcy5iZXN0U2NvcmUgPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgICAgfVxuICAgICAgaWYgKHBvc3RTY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgICB0aGlzLnJlY29yZHMudmljdG9yaWVzICs9IDE7XG4gICAgICAgIGlmICh0aGlzLnJlY29yZHMuZmFzdGVzdEN5Y2xlcyA9PT0gbnVsbCB8fCBzdW1tYXJ5LmN5Y2xlQ29tcGxldGVkIDwgdGhpcy5yZWNvcmRzLmZhc3Rlc3RDeWNsZXMpIHtcbiAgICAgICAgICB0aGlzLnJlY29yZHMuZmFzdGVzdEN5Y2xlcyA9IHN1bW1hcnkuY3ljbGVDb21wbGV0ZWQ7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd2aWN0b3J5Jyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2dhbWVvdmVyJyk7XG4gICAgICB9XG4gICAgICB2b2lkIHNhdmVTdGF0ZShSRUNPUkRfS0VZLCB0aGlzLnJlY29yZHMpO1xuICAgICAgdm9pZCBkZWxldGVTdGF0ZShTQVZFX0tFWSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnN0YXRlKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckFsbFVJKCk7XG4gICAgdGhpcy5zeW5jSGFuZGxlKCk7XG4gICAgdGhpcy5vcGVuQ3ljbGVTdW1tYXJ5TW9kYWwoc3VtbWFyeSk7XG4gIH1cblxuICBwcml2YXRlIGVucXVldWVCcmllZmluZ0lmTmV3KGlkOiBzdHJpbmcsIGNvbmRpdGlvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghY29uZGl0aW9uKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3RhdGUuc2VlbkJyaWVmaW5ncy5pbmNsdWRlcyhpZCkpIHJldHVybjtcbiAgICBjb25zdCBiID0gQ09OQ0VQVF9CUklFRklOR1NbaWRdO1xuICAgIGlmICghYikgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuc2VlbkJyaWVmaW5ncy5wdXNoKGlkKTtcbiAgICB0aGlzLnBlbmRpbmdCcmllZmluZ3MucHVzaChiKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQWxsVUkoKTogdm9pZCB7XG4gICAgLy8gVG9wIEhVRFxuICAgIGNvbnN0IGN1cnJlbnRZZWFyID0gdGhpcy5zdGF0ZS5zdGFydFllYXIgKyAodGhpcy5zdGF0ZS5jeWNsZSAtIDEpICogNTtcbiAgICBjb25zdCByZW1CdWRnZXQgPSBnZXRSZW1haW5pbmdCdWRnZXQodGhpcy5zdGF0ZSk7XG4gICAgY29uc3Qgc29sdmVkID0gZ2V0U29sdmVkQ291bnQodGhpcy5zdGF0ZSk7XG5cbiAgICB0aGlzLmVsSHVkWWVhci50ZXh0Q29udGVudCA9IGAke2N1cnJlbnRZZWFyfWA7XG4gICAgdGhpcy5lbEh1ZEN5Y2xlLnRleHRDb250ZW50ID0gYCgke3RoaXMuc3RhdGUuY3ljbGV9LyR7dGhpcy5zdGF0ZS5tYXhDeWNsZXN9KWA7XG4gICAgdGhpcy5lbEh1ZEJ1ZGdldC50ZXh0Q29udGVudCA9IGAkJHtyZW1CdWRnZXR9QiAvICQke3RoaXMuc3RhdGUuYnVkZ2V0VG90YWx9QmA7XG4gICAgdGhpcy5lbEh1ZFRydXN0LnRleHRDb250ZW50ID0gYCR7dGhpcy5zdGF0ZS5wdWJsaWNUcnVzdH0lYDtcbiAgICB0aGlzLmVsSHVkVHJ1c3QuY2xhc3NOYW1lID0gYHN0YXQtdmFsdWUgJHtcbiAgICAgIHRoaXMuc3RhdGUucHVibGljVHJ1c3QgPj0gNjAgPyAnZW1lcmFsZCcgOiB0aGlzLnN0YXRlLnB1YmxpY1RydXN0ID49IDM1ID8gJ2dvbGQnIDogJ2RhbmdlcidcbiAgICB9YDtcbiAgICB0aGlzLmVsSHVkVHJ1c3RCYXIuc3R5bGUud2lkdGggPSBgJHt0aGlzLnN0YXRlLnB1YmxpY1RydXN0fSVgO1xuICAgIHRoaXMuZWxIdWRUcnVzdEJhci5zdHlsZS5iYWNrZ3JvdW5kID1cbiAgICAgIHRoaXMuc3RhdGUucHVibGljVHJ1c3QgPj0gNjBcbiAgICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjMzRkMzk5LCAjMzhiZGY4KSdcbiAgICAgICAgOiB0aGlzLnN0YXRlLnB1YmxpY1RydXN0ID49IDM1XG4gICAgICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZjU5ZTBiLCAjZmJiZjI0KSdcbiAgICAgICAgICA6ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICNlZjQ0NDQsICNmODcxNzEpJztcbiAgICB0aGlzLmVsSHVkU29sdmVkLnRleHRDb250ZW50ID0gYCR7c29sdmVkfS81YDtcblxuICAgIHRoaXMucmVuZGVyRmFjaWxpdGllcygpO1xuICAgIHRoaXMucmVuZGVyUG9saWNpZXMoKTtcbiAgICB0aGlzLnJlbmRlclR1dG9yaWFsKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZhY2lsaXRpZXMoKTogdm9pZCB7XG4gICAgY29uc3QgcmVtID0gZ2V0UmVtYWluaW5nQnVkZ2V0KHRoaXMuc3RhdGUpO1xuICAgIGNvbnN0IGF1ZGl0Qm9udXMgPSB0aGlzLnN0YXRlLnNlbGVjdGVkUG9saWN5ID09PSAncGVlcl9hdWRpdCcgPyAxMCA6IDA7XG4gICAgdGhpcy5lbEZhY2lsaXRpZXNHcmlkLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBmIG9mIEZBQ0lMSVRJRVMpIHtcbiAgICAgIGNvbnN0IHRpZXIgPSB0aGlzLnN0YXRlLmFsbG9jYXRpb25zW2YuaWRdO1xuICAgICAgY29uc3QgY29zdCA9IGYudGllckNvc3RzW3RpZXJdO1xuICAgICAgY29uc3QgbmV4dENvc3REaWZmID0gdGllciA8IDMgPyBmLnRpZXJDb3N0c1t0aWVyICsgMV0gLSBjb3N0IDogOTk5O1xuICAgICAgY29uc3QgY2FuSW5jID0gdGllciA8IDMgJiYgbmV4dENvc3REaWZmIDw9IHJlbTtcbiAgICAgIGNvbnN0IGNhbkRlYyA9IHRpZXIgPiAwO1xuICAgICAgY29uc3QgZWZmUmlzayA9IE1hdGgubWF4KDQsIGYuYmFzZVJpc2tQY3QgLSBhdWRpdEJvbnVzICsgKHRpZXIgPT09IDMgPyA0IDogMCkpO1xuICAgICAgY29uc3Qgcmlza0NsYXNzID0gZWZmUmlzayA8PSAxNSA/ICdsb3cnIDogZWZmUmlzayA+PSAyNCA/ICdoaWdoJyA6ICcnO1xuICAgICAgY29uc3QgaWRsZVdhcm5pbmcgPSB0aGlzLnN0YXRlLnVuZnVuZGVkU3RyZWFrW2YuaWRdID49IDEgJiYgdGllciA9PT0gMDtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgZmFjaWxpdHktY2FyZCAke3RpZXIgPiAwID8gJ2Z1bmRlZCcgOiAnJ30gJHtpZGxlV2FybmluZyA/ICdzaG9ydGZhbGwtcmlzaycgOiAnJ31gO1xuXG4gICAgICBjb25zdCB0YXJnZXRzSHRtbCA9IGYudGFyZ2V0c1xuICAgICAgICAubWFwKCh0KSA9PiB7XG4gICAgICAgICAgY29uc3QgbSA9IGdldE15c3RlcnlCeUlkKHQubXlzdGVyeSk7XG4gICAgICAgICAgcmV0dXJuIGA8c3BhbiBjbGFzcz1cInRhcmdldC1jaGlwXCIgc3R5bGU9XCJib3JkZXItY29sb3I6JHttLmNvbG9yfTY2O2NvbG9yOiR7bS5jb2xvcn1cIj4ke20uc2hvcnROYW1lfTwvc3Bhbj5gO1xuICAgICAgICB9KVxuICAgICAgICAuam9pbignJyk7XG5cbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZmFjaWxpdHktaGVhZFwiPlxuICAgICAgICAgIDxpbWcgY2xhc3M9XCJmYWNpbGl0eS10aHVtYlwiIHNyYz1cIiR7Zi5zcHJpdGVQYXRofVwiIGFsdD1cIiR7Zi5zaG9ydE5hbWV9XCIgLz5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmFjaWxpdHktbWV0YVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZhY2lsaXR5LW5hbWVcIj4ke2Yuc2hvcnROYW1lfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZhY2lsaXR5LXJpc2tcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyaXNrLWJhZGdlICR7cmlza0NsYXNzfVwiPlJpc2sgJHtlZmZSaXNrfSU8L3NwYW4+XG4gICAgICAgICAgICAgICR7aWRsZVdhcm5pbmcgPyAnPHNwYW4gc3R5bGU9XCJjb2xvcjojZmNhNWE1O2ZvbnQtd2VpZ2h0OjcwMFwiPklkbGUgUmlzayE8L3NwYW4+JyA6ICcnfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImluZm8tbWluaS1idG5cIiB0eXBlPVwiYnV0dG9uXCIgZGF0YS1pbmZvPVwiJHtmLmlkfVwiIHRpdGxlPVwiUGVlci1SZXZpZXcgUmVwb3J0ICYgRGV0YWlsc1wiPj88L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJmYWNpbGl0eS10YXJnZXRzXCI+JHt0YXJnZXRzSHRtbH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZhY2lsaXR5LWNvbnRyb2xzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0ZXBwZXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzdGVwLWJ0blwiIHR5cGU9XCJidXR0b25cIiBkYXRhLWRlYz1cIiR7Zi5pZH1cIiAke2NhbkRlYyA/ICcnIDogJ2Rpc2FibGVkJ30gYXJpYS1sYWJlbD1cIkRlY3JlYXNlICR7Zi5zaG9ydE5hbWV9IGZ1bmRpbmdcIj4mbWludXM7PC9idXR0b24+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGllci1yZWFkb3V0XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGllci1sYWJlbFwiPiR7VElFUl9MQUJFTFNbdGllcl19PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpZXItY29zdFwiPiQke2Nvc3R9Qjwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN0ZXAtYnRuXCIgdHlwZT1cImJ1dHRvblwiIGRhdGEtaW5jPVwiJHtmLmlkfVwiICR7Y2FuSW5jID8gJycgOiAnZGlzYWJsZWQnfSBhcmlhLWxhYmVsPVwiSW5jcmVhc2UgJHtmLnNob3J0TmFtZX0gZnVuZGluZ1wiPis8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBjYXJkLnF1ZXJ5U2VsZWN0b3IoYFtkYXRhLWRlYz1cIiR7Zi5pZH1cIl1gKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFkanVzdEZhY2lsaXR5VGllcihmLmlkLCAtMSkpO1xuICAgICAgY2FyZC5xdWVyeVNlbGVjdG9yKGBbZGF0YS1pbmM9XCIke2YuaWR9XCJdYCk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hZGp1c3RGYWNpbGl0eVRpZXIoZi5pZCwgMSkpO1xuICAgICAgY2FyZC5xdWVyeVNlbGVjdG9yKGBbZGF0YS1pbmZvPVwiJHtmLmlkfVwiXWApPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLm9wZW5GYWNpbGl0eU1vZGFsKGYuaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZWxGYWNpbGl0aWVzR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBvbGljaWVzKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlbSA9IGdldFJlbWFpbmluZ0J1ZGdldCh0aGlzLnN0YXRlKTtcbiAgICBjb25zdCBhY3RpdmVQb2xpY3lDb3N0ID0gUE9MSUNJRVMuZmluZCgocCkgPT4gcC5pZCA9PT0gdGhpcy5zdGF0ZS5zZWxlY3RlZFBvbGljeSk/LmNvc3QgPz8gMDtcblxuICAgIHRoaXMuZWxEaXJlY3RpdmVzQ29udGFpbmVyLmlubmVySFRNTCA9ICc8c3BhbiBjbGFzcz1cImRpcmVjdGl2ZS10aXRsZVwiPkNvdW5jaWwgUG9saWN5Ojwvc3Bhbj4nO1xuICAgIGZvciAoY29uc3QgcCBvZiBQT0xJQ0lFUykge1xuICAgICAgY29uc3QgYWN0aXZlID0gdGhpcy5zdGF0ZS5zZWxlY3RlZFBvbGljeSA9PT0gcC5pZDtcbiAgICAgIGNvbnN0IGFmZm9yZGFibGUgPSBhY3RpdmUgfHwgcC5jb3N0IC0gYWN0aXZlUG9saWN5Q29zdCA8PSByZW07XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGRpcmVjdGl2ZS1idG4gJHthY3RpdmUgPyAnYWN0aXZlJyA6ICcnfWA7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBwLnNob3J0TmFtZTtcbiAgICAgIGJ0bi50aXRsZSA9IHAuc3VtbWFyeTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICFhZmZvcmRhYmxlO1xuICAgICAgaWYgKCFhZmZvcmRhYmxlKSBidG4uc3R5bGUub3BhY2l0eSA9ICcwLjQ1JztcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMudG9nZ2xlUG9saWN5KHAuaWQpKTtcbiAgICAgIHRoaXMuZWxEaXJlY3RpdmVzQ29udGFpbmVyLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5zdGF0ZS50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy5lbFR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuZWxCb2FyZEhpbnQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcF07XG4gICAgaWYgKCFzdGVwKSB7XG4gICAgICB0aGlzLmVsVHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbEJvYXJkSGludC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5lbEJvYXJkSGludC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxUdXRvcmlhbFN0ZXBUYWcudGV4dENvbnRlbnQgPSBgSW50ZXJhY3RpdmUgVG91ciBcdTIwMjIgU3RlcCAke3RoaXMuc3RhdGUudHV0b3JpYWxTdGVwICsgMX0gb2YgJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICB0aGlzLmVsVHV0b3JpYWxUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgdGhpcy5lbFR1dG9yaWFsVGV4dC50ZXh0Q29udGVudCA9IHN0ZXAudGV4dDtcbiAgICB0aGlzLmVsQnRuVHV0b3JpYWxOZXh0LnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwICsgMSA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoID8gJ0JlZ2luIEdyYW50IFRlcm0hJyA6ICdOZXh0IFx1MjE5Mic7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZU15c3RlcnlOb2RlQ2xpY2sobXlzdGVyeUlkOiBNeXN0ZXJ5SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICBjb25zdCBtID0gZ2V0TXlzdGVyeUJ5SWQobXlzdGVyeUlkKTtcbiAgICBjb25zdCBwY3QgPSB0aGlzLnN0YXRlLnByb2dyZXNzW215c3RlcnlJZF07XG4gICAgY29uc3QgeyBib251c0ZyYWN0aW9uLCBhY3RpdmVTb3VyY2VzIH0gPSBnZXRTeW5lcmd5Qm9udXNGb3IodGhpcy5zdGF0ZS5wcm9ncmVzcywgbXlzdGVyeUlkKTtcblxuICAgIGNvbnN0IG91dGdvaW5nSHRtbCA9IG0uc3luZXJnaWVzXG4gICAgICAubWFwKChzKSA9PiB7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IGdldE15c3RlcnlCeUlkKHMudGFyZ2V0KTtcbiAgICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwicmVwb3J0LXJvdyBzeW5lcmd5XCI+PHN0cm9uZz5Cb29zdHMgJHt0YXJnZXQubmFtZX06PC9zdHJvbmc+ICR7cy5yZWFzb259PC9kaXY+YDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBhY3RpdmVJbkh0bWwgPVxuICAgICAgYWN0aXZlU291cmNlcy5sZW5ndGggPiAwXG4gICAgICAgID8gYDxkaXYgY2xhc3M9XCJyZXBvcnQtcm93IGdvb2RcIj48c3Ryb25nPkFjdGl2ZSBJbmNvbWluZyBTeW5lcmd5ICgrJHtNYXRoLnJvdW5kKGJvbnVzRnJhY3Rpb24gKiAxMDApfSUgc3BlZWQpOjwvc3Ryb25nPiAke2FjdGl2ZVNvdXJjZXNcbiAgICAgICAgICAgIC5tYXAoKGEpID0+IGAke2dldE15c3RlcnlCeUlkKGEuZnJvbSkuc2hvcnROYW1lfSAoKyR7YS5wY3R9JSlgKVxuICAgICAgICAgICAgLmpvaW4oJywgJyl9PC9kaXY+YFxuICAgICAgICA6IGA8ZGl2IGNsYXNzPVwicmVwb3J0LXJvd1wiPjxzdHJvbmc+SW5jb21pbmcgU3luZXJneTo8L3N0cm9uZz4gTm9uZSB5ZXQuIFB1c2ggY29ubmVjdGVkIG15c3RlcmllcyB0byA1MCUgKE1ham9yIENsdWUpIHRvIHVubG9jayBzcGVlZCBib251c2VzITwvZGl2PmA7XG5cbiAgICBjb25zdCBnbG9zc2FyeUh0bWwgPSB0aGlzLmJ1aWxkR2xvc3NhcnlCdXR0b25zSHRtbChtLmdsb3NzYXJ5VGVybXMpO1xuXG4gICAgdGhpcy5vcGVuTW9kYWwoe1xuICAgICAga2lja2VyOiBgTXlzdGVyeSBQcm9ncmVzczogJHtwY3R9JSAke3BjdCA+PSAxMDAgPyAnXHUyMDIyIFNPTFZFRCEnIDogcGN0ID49IDUwID8gJ1x1MjAyMiBNYWpvciBDbHVlIEFjdGl2ZScgOiAnJ31gLFxuICAgICAgdGl0bGU6IG0ubmFtZSxcbiAgICAgIGJvcmRlckNsYXNzOiBwY3QgPj0gMTAwID8gJ2dvbGQtYm9yZGVyJyA6ICcnLFxuICAgICAgYm9keUh0bWw6IGBcbiAgICAgICAgPHA+PHN0cm9uZz4ke20udGFnbGluZX08L3N0cm9uZz48L3A+XG4gICAgICAgIDxwPiR7bS5wbGFpbkV4cGxhbmF0aW9ufTwvcD5cbiAgICAgICAgJHthY3RpdmVJbkh0bWx9XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXBvcnQtbGlzdFwiPiR7b3V0Z29pbmdIdG1sfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVhbHdvcmxkLWJveFwiPjxzdHJvbmc+UmVhbC1Xb3JsZCBQaHlzaWNzOjwvc3Ryb25nPiAke20ucmVhbFdvcmxkTm90ZX08L2Rpdj5cbiAgICAgICAgJHtnbG9zc2FyeUh0bWx9XG4gICAgICBgLFxuICAgICAgZm9vdGVyQnV0dG9uczogW3sgbGFiZWw6ICdCYWNrIHRvIEJvYXJkJywgcHJpbWFyeTogdHJ1ZSwgb25DbGljazogKCkgPT4gdGhpcy5jbG9zZU1vZGFsKCkgfV0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5GYWNpbGl0eU1vZGFsKGZhY2lsaXR5SWQ6IEZhY2lsaXR5SWQpOiB2b2lkIHtcbiAgICBjb25zdCBmID0gZ2V0RmFjaWxpdHlCeUlkKGZhY2lsaXR5SWQpO1xuICAgIGNvbnN0IGdsb3NzYXJ5SHRtbCA9IHRoaXMuYnVpbGRHbG9zc2FyeUJ1dHRvbnNIdG1sKGYuZ2xvc3NhcnlUZXJtcyk7XG4gICAgY29uc3QgdGFyZ2V0c0xpc3QgPSBmLnRhcmdldHNcbiAgICAgIC5tYXAoKHQpID0+IGAke2dldE15c3RlcnlCeUlkKHQubXlzdGVyeSkubmFtZX0gKEJhc2UgKyR7dC5iYXNlR2Fpbn0lIC8gY3ljbGUpYClcbiAgICAgIC5qb2luKCc8YnIvPicpO1xuXG4gICAgdGhpcy5vcGVuTW9kYWwoe1xuICAgICAga2lja2VyOiAnUGVlci1SZXZpZXcgRmFjaWxpdHkgRG9zc2llcicsXG4gICAgICB0aXRsZTogZi5uYW1lLFxuICAgICAgYm9keUh0bWw6IGBcbiAgICAgICAgPHA+JHtmLnBsYWluRGVzY3JpcHRpb259PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVwb3J0LXJvd1wiPjxzdHJvbmc+VGFyZ2V0IE15c3Rlcmllczo8L3N0cm9uZz48YnIvPiR7dGFyZ2V0c0xpc3R9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXBvcnQtcm93XCI+PHN0cm9uZz5QZWVyLVJldmlldyBSaXNrIFJlcG9ydDo8L3N0cm9uZz4gJHtmLmJhc2VSaXNrUGN0fSUgZGVsYXkgY2hhbmNlICZidWxsOyAke2YuYnJlYWt0aHJvdWdoUGN0fSUgYnJlYWt0aHJvdWdoIHN1cmdlIGNoYW5jZS48YnIvPjxlbT4ke2YucGVlclJldmlld05vdGV9PC9lbT48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlcG9ydC1yb3dcIj48c3Ryb25nPkZ1bmRpbmcgVGllcnM6PC9zdHJvbmc+IElkbGUgKCQwQikgJmJ1bGw7IFN0YW5kYXJkICgkJHtmLnRpZXJDb3N0c1sxXX1CKSAmYnVsbDsgUHJpb3JpdHkgKCQke2YudGllckNvc3RzWzJdfUIpICZidWxsOyBNZWdhLVB1c2ggKCQke2YudGllckNvc3RzWzNdfUIpPC9kaXY+XG4gICAgICAgICR7Z2xvc3NhcnlIdG1sfVxuICAgICAgYCxcbiAgICAgIGZvb3RlckJ1dHRvbnM6IFt7IGxhYmVsOiAnR290IEl0JywgcHJpbWFyeTogdHJ1ZSwgb25DbGljazogKCkgPT4gdGhpcy5jbG9zZU1vZGFsKCkgfV0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5DeWNsZVN1bW1hcnlNb2RhbChzdW1tYXJ5OiBDeWNsZVN1bW1hcnkpOiB2b2lkIHtcbiAgICBjb25zdCByb3dzSHRtbCA9IHN1bW1hcnkuZW50cmllc1xuICAgICAgLm1hcCgoZSkgPT4gYDxkaXYgY2xhc3M9XCJyZXBvcnQtcm93ICR7ZS5raW5kfVwiPiR7ZS50ZXh0fTwvZGl2PmApXG4gICAgICAuam9pbignJyk7XG4gICAgY29uc3QgdHJ1c3RTaWduID0gc3VtbWFyeS50cnVzdERlbHRhID49IDAgPyBgKyR7c3VtbWFyeS50cnVzdERlbHRhfSVgIDogYCR7c3VtbWFyeS50cnVzdERlbHRhfSVgO1xuXG4gICAgY29uc3QgaXNFbmQgPSB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknIHx8IHRoaXMuc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuICAgIGNvbnN0IG5leHRBY3Rpb24gPSAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknIHx8IHRoaXMuc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIHRoaXMub3BlbkVuZEdhbWVNb2RhbCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5mbHVzaE5leHRCcmllZmluZygpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICB0aGlzLm9wZW5Nb2RhbCh7XG4gICAgICBraWNrZXI6IGBDeWNsZSAke3N1bW1hcnkuY3ljbGVDb21wbGV0ZWR9IENvbXBsZXRlICgke3N1bW1hcnkueWVhclN0YXJ0fVx1MjAxMyR7c3VtbWFyeS55ZWFyRW5kfSlgLFxuICAgICAgdGl0bGU6XG4gICAgICAgIHN1bW1hcnkubmV3bHlTb2x2ZWQubGVuZ3RoID4gMFxuICAgICAgICAgID8gJ0JyZWFrdGhyb3VnaCBBY2hpZXZlZCEnXG4gICAgICAgICAgOiBzdW1tYXJ5LmhhZFNob3J0ZmFsbFxuICAgICAgICAgICAgPyAnUHJvZ3Jlc3MgJiBTaG9ydGZhbGwgUmVwb3J0J1xuICAgICAgICAgICAgOiAnNS1ZZWFyIERpc2NvdmVyeSBSZXBvcnQnLFxuICAgICAgYm9yZGVyQ2xhc3M6IHN1bW1hcnkubmV3bHlTb2x2ZWQubGVuZ3RoID4gMCA/ICdnb2xkLWJvcmRlcicgOiBzdW1tYXJ5LmhhZFNob3J0ZmFsbCA/ICdkYW5nZXItYm9yZGVyJyA6ICcnLFxuICAgICAgYm9keUh0bWw6IGBcbiAgICAgICAgPHA+PHN0cm9uZz5QdWJsaWMgVHJ1c3QgQ2hhbmdlOjwvc3Ryb25nPiAke3RydXN0U2lnbn0gKE5vdyAke3RoaXMuc3RhdGUucHVibGljVHJ1c3R9JSk8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXBvcnQtbGlzdFwiPiR7cm93c0h0bWx9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZWFsd29ybGQtYm94XCI+JHtzdW1tYXJ5LnJlYWxXb3JsZFJlZmxlY3Rpb259PC9kaXY+XG4gICAgICBgLFxuICAgICAgZm9vdGVyQnV0dG9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6IGlzRW5kID8gJ1ZpZXcgRmluYWwgTGVnYWN5IFx1MjE5MicgOiAnQ29udGludWUgdG8gTmV4dCBDeWNsZSBcdTIxOTInLFxuICAgICAgICAgIHByaW1hcnk6IHRydWUsXG4gICAgICAgICAgb25DbGljazogbmV4dEFjdGlvbixcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGZsdXNoTmV4dEJyaWVmaW5nKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBlbmRpbmdCcmllZmluZ3MubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY29uc3QgYiA9IHRoaXMucGVuZGluZ0JyaWVmaW5ncy5zaGlmdCgpITtcbiAgICB0aGlzLm9wZW5Nb2RhbCh7XG4gICAgICBraWNrZXI6IGIua2lja2VyLFxuICAgICAgdGl0bGU6IGIudGl0bGUsXG4gICAgICBib3JkZXJDbGFzczogJ2dvbGQtYm9yZGVyJyxcbiAgICAgIGJvZHlIdG1sOiBgXG4gICAgICAgICR7Yi5wYXJhZ3JhcGhzLm1hcCgocCkgPT4gYDxwPiR7cC5yZXBsYWNlKC9cXG4vZywgJzxici8+Jyl9PC9wPmApLmpvaW4oJycpfVxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVhbHdvcmxkLWJveFwiPiR7Yi5yZWFsV29ybGRUaXB9PC9kaXY+XG4gICAgICBgLFxuICAgICAgZm9vdGVyQnV0dG9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdVbmRlcnN0b29kIScsXG4gICAgICAgICAgcHJpbWFyeTogdHJ1ZSxcbiAgICAgICAgICBvbkNsaWNrOiAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgICAgIHRoaXMuZmx1c2hOZXh0QnJpZWZpbmcoKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkVuZEdhbWVNb2RhbCgpOiB2b2lkIHtcbiAgICBjb25zdCB3b24gPSB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgIGNvbnN0IHNvbHZlZCA9IGdldFNvbHZlZENvdW50KHRoaXMuc3RhdGUpO1xuICAgIGNvbnN0IHJlYXNvbiA9XG4gICAgICB3b25cbiAgICAgICAgPyBgUmVtYXJrYWJsZSBsZWFkZXJzaGlwLCBDaGFpciEgWW91ciA1MC15ZWFyIGNvdW5jaWwgY3JhY2tlZCBhbGwgNSBmdW5kYW1lbnRhbCBteXN0ZXJpZXMgb2YgbW9kZXJuIHBoeXNpY3Mgd2l0aCAke3RoaXMuc3RhdGUucHVibGljVHJ1c3R9JSBQdWJsaWMgVHJ1c3QgcmVtYWluaW5nIWBcbiAgICAgICAgOiB0aGlzLnN0YXRlLnB1YmxpY1RydXN0IDw9IDBcbiAgICAgICAgICA/IGBQdWJsaWMgVHJ1c3QgZHJvcHBlZCB0byAwJSwgYW5kIGludGVybmF0aW9uYWwgcGFydG5lcnMgc3VzcGVuZGVkIHRoZSBDb3VuY2lsIGNoYXJ0ZXIgYWZ0ZXIgc29sdmluZyAke3NvbHZlZH0vNSBteXN0ZXJpZXMuYFxuICAgICAgICAgIDogYFRoZSA1MC15ZWFyIGdyYW50IGVyYSAoMjAyNVx1MjAxMzIwNzUpIGNvbmNsdWRlZCB3aXRoICR7c29sdmVkfS81IGNvc21pYyBteXN0ZXJpZXMgZnVsbHkgc29sdmVkLiBGdXR1cmUgZ2VuZXJhdGlvbnMgd2lsbCBidWlsZCBvbiB5b3VyIGNsdWVzIWA7XG5cbiAgICB0aGlzLm9wZW5Nb2RhbCh7XG4gICAgICBraWNrZXI6IHdvbiA/ICdIaXN0b3JpYyBTY2llbnRpZmljIFRyaXVtcGgnIDogJzUwLVllYXIgR3JhbnQgVGVybSBDb25jbHVkZWQnLFxuICAgICAgdGl0bGU6IHdvbiA/ICdUaGVvcnkgb2YgRXZlcnl0aGluZyBVbmxvY2tlZCEnIDogJ0NvdW5jaWwgQ2hhcnRlciBDb21wbGV0ZScsXG4gICAgICBib3JkZXJDbGFzczogd29uID8gJ2dvbGQtYm9yZGVyJyA6ICdkYW5nZXItYm9yZGVyJyxcbiAgICAgIGJvZHlIdG1sOiBgXG4gICAgICAgIDxwPiR7cmVhc29ufTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlcG9ydC1saXN0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlcG9ydC1yb3cgZ29vZFwiPjxzdHJvbmc+RmluYWwgQ291bmNpbCBTY29yZTo8L3N0cm9uZz4gJHt0aGlzLnN0YXRlLnNjb3JlfSAoQmVzdDogJHt0aGlzLnJlY29yZHMuYmVzdFNjb3JlfSk8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVwb3J0LXJvd1wiPjxzdHJvbmc+TXlzdGVyaWVzIFNvbHZlZDo8L3N0cm9uZz4gJHtzb2x2ZWR9IC8gNSAmYnVsbDsgPHN0cm9uZz5GaW5hbCBQdWJsaWMgVHJ1c3Q6PC9zdHJvbmc+ICR7dGhpcy5zdGF0ZS5wdWJsaWNUcnVzdH0lPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlcG9ydC1yb3dcIj48c3Ryb25nPkJyZWFrdGhyb3VnaHM6PC9zdHJvbmc+ICR7dGhpcy5zdGF0ZS5icmVha3Rocm91Z2hDb3VudH0gJmJ1bGw7IDxzdHJvbmc+U2hvcnRmYWxscyBTdXJ2aXZlZDo8L3N0cm9uZz4gJHt0aGlzLnN0YXRlLnNob3J0ZmFsbENvdW50fTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWx3b3JsZC1ib3hcIj5UaGFuayB5b3UgZm9yIGV4cGxvcmluZyB3aGF0IHNjaWVuY2UgZG9lc25cdTIwMTl0IGtub3cgeWV0ISBUcnkgYmFsYW5jaW5nIGxvdy1yaXNrIG9ic2VydmF0b3JpZXMgd2l0aCBib2xkIGhpZ2gtc3luZXJneSBjb2xsaWRlcnMgb24geW91ciBuZXh0IDUwLXllYXIgdGVybS48L2Rpdj5cbiAgICAgIGAsXG4gICAgICBmb290ZXJCdXR0b25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1N0YXJ0IE5ldyA1MC1ZZWFyIFRlcm0nLFxuICAgICAgICAgIHByaW1hcnk6IHRydWUsXG4gICAgICAgICAgb25DbGljazogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgICAgICB2b2lkIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgb3Blbkdsb3NzYXJ5TW9kYWwoaGlnaGxpZ2h0S2V5Pzogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgaXRlbXMgPSBHTE9TU0FSWS5tYXAoKGcpID0+IHtcbiAgICAgIGNvbnN0IGhsID0gaGlnaGxpZ2h0S2V5ICYmIGcua2V5LnRvTG93ZXJDYXNlKCkgPT09IGhpZ2hsaWdodEtleS50b0xvd2VyQ2FzZSgpO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIiBzdHlsZT1cIiR7aGwgPyAnYm9yZGVyLWNvbG9yOiNmYmJmMjQ7Ym94LXNoYWRvdzowIDAgMTJweCByZ2JhKDI1MSwxOTEsMzYsMC4yOCk7JyA6ICcnfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtLXRpdGxlXCI+JHtnLnRlcm19PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0tZGVmXCI+JHtnLnBsYWluRGVmfTxici8+PGVtIHN0eWxlPVwiY29sb3I6IzkzYzVmZFwiPkV4YW1wbGU6ICR7Zy5leGFtcGxlfTwvZW0+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHRoaXMub3Blbk1vZGFsKHtcbiAgICAgIGtpY2tlcjogJ1BsYWluLUxhbmd1YWdlIEd1aWRlIChLXHUyMDEzMTIgJiBQYXJlbnRzKScsXG4gICAgICB0aXRsZTogJ1BoeXNpY3MgRGlzY292ZXJ5IEdsb3NzYXJ5JyxcbiAgICAgIGJvZHlIdG1sOiBgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWxpc3RcIj4ke2l0ZW1zfTwvZGl2PmAsXG4gICAgICBmb290ZXJCdXR0b25zOiBbeyBsYWJlbDogJ0Nsb3NlIEdsb3NzYXJ5JywgcHJpbWFyeTogdHJ1ZSwgb25DbGljazogKCkgPT4gdGhpcy5jbG9zZU1vZGFsKCkgfV0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkR2xvc3NhcnlCdXR0b25zSHRtbCh0ZXJtczogc3RyaW5nW10pOiBzdHJpbmcge1xuICAgIGlmICh0ZXJtcy5sZW5ndGggPT09IDApIHJldHVybiAnJztcbiAgICBjb25zdCBjaGlwcyA9IHRlcm1zXG4gICAgICAubWFwKCh0KSA9PiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJnbG9zc2FyeS10ZXJtLWJ0blwiIGRhdGEtZ2xvc3Nhcnk9XCIke3R9XCI+JHt0fTwvYnV0dG9uPmApXG4gICAgICAuam9pbignICcpO1xuICAgIHJldHVybiBgPHAgc3R5bGU9XCJtYXJnaW4tdG9wOjEwcHg7Zm9udC1zaXplOjEzcHg7Y29sb3I6Izk0YTNiOFwiPlRhcCB0byBkZWZpbmU6ICR7Y2hpcHN9PC9wPmA7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbChvcHRzOiB7XG4gICAga2lja2VyOiBzdHJpbmc7XG4gICAgdGl0bGU6IHN0cmluZztcbiAgICBib2R5SHRtbDogc3RyaW5nO1xuICAgIGJvcmRlckNsYXNzPzogc3RyaW5nO1xuICAgIGZvb3RlckJ1dHRvbnM6IHsgbGFiZWw6IHN0cmluZzsgcHJpbWFyeT86IGJvb2xlYW47IG9uQ2xpY2s6ICgpID0+IHZvaWQgfVtdO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMuZWxNb2RhbENhcmQuY2xhc3NOYW1lID0gYG1vZGFsLWNhcmQgJHtvcHRzLmJvcmRlckNsYXNzID8/ICcnfWA7XG4gICAgdGhpcy5lbE1vZGFsS2lja2VyLnRleHRDb250ZW50ID0gb3B0cy5raWNrZXI7XG4gICAgdGhpcy5lbE1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBvcHRzLnRpdGxlO1xuICAgIHRoaXMuZWxNb2RhbEJvZHkuaW5uZXJIVE1MID0gb3B0cy5ib2R5SHRtbDtcbiAgICB0aGlzLmVsTW9kYWxGb290ZXIuaW5uZXJIVE1MID0gJyc7XG5cbiAgICB0aGlzLmVsTW9kYWxCb2R5LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1nbG9zc2FyeV0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLm9wZW5HbG9zc2FyeU1vZGFsKGJ0bi5kYXRhc2V0Lmdsb3NzYXJ5KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBiIG9mIG9wdHMuZm9vdGVyQnV0dG9ucykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGIucHJpbWFyeSA/ICdwcmltYXJ5LWN0YSBnb2xkLWN0YScgOiAnaWNvbi1idG4nO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYi5sYWJlbDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICBiLm9uQ2xpY2soKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5lbE1vZGFsRm9vdGVyLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgdGhpcy5lbE1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmVsTW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpY2sgPSAodHM6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmxhc3RUcykgdGhpcy5sYXN0VHMgPSB0cztcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsICh0cyAtIHRoaXMubGFzdFRzKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdFRzID0gdHM7XG4gICAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMuYm9hcmQudXBkYXRlKGR0LCB0aGlzLnN0YXRlKTtcbiAgICAgICAgdGhpcy5ib2FyZC5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gICAgICB9XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiB0aGlzLnN0YXRlLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHRoaXMuc3RhdGUuc2NvcmUsXG4gICAgICAgIGxpdmVzOiB0aGlzLnN0YXRlLnB1YmxpY1RydXN0LFxuICAgICAgICBjeWNsZTogdGhpcy5zdGF0ZS5jeWNsZSxcbiAgICAgICAgcHVibGljVHJ1c3Q6IHRoaXMuc3RhdGUucHVibGljVHJ1c3QsXG4gICAgICAgIHNvbHZlZENvdW50OiBnZXRTb2x2ZWRDb3VudCh0aGlzLnN0YXRlKSxcbiAgICAgICAgYnVkZ2V0UmVtYWluaW5nOiBnZXRSZW1haW5pbmdCdWRnZXQodGhpcy5zdGF0ZSksXG4gICAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnN0YXRlLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgICBwbGF5ZXI6IHsgcm9sZTogJ0NvdW5jaWwgQ2hhaXInLCB0cnVzdDogdGhpcy5zdGF0ZS5wdWJsaWNUcnVzdCB9LFxuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuYm9hcmQudXBkYXRlKDEgLyA2MCwgdGhpcy5zdGF0ZSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5ib2FyZC5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIGFkdmFuY2VDeWNsZUZvclRlc3Q6ICgpID0+IHtcbiAgICAgICAgdGhpcy5oYW5kbGVBZHZhbmNlQ3ljbGUoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0hhbmRsZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2NyZWVuID0gdGhpcy5zdGF0ZS5zY3JlZW47XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2NvcmUgPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmxpdmVzID0gdGhpcy5zdGF0ZS5wdWJsaWNUcnVzdDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5jeWNsZSA9IHRoaXMuc3RhdGUuY3ljbGU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucHVibGljVHJ1c3QgPSB0aGlzLnN0YXRlLnB1YmxpY1RydXN0O1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNvbHZlZENvdW50ID0gZ2V0U29sdmVkQ291bnQodGhpcy5zdGF0ZSk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuYnVkZ2V0UmVtYWluaW5nID0gZ2V0UmVtYWluaW5nQnVkZ2V0KHRoaXMuc3RhdGUpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnR1dG9yaWFsQWN0aXZlID0gdGhpcy5zdGF0ZS50dXRvcmlhbEFjdGl2ZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5wbGF5ZXIudHJ1c3QgPSB0aGlzLnN0YXRlLnB1YmxpY1RydXN0O1xuICB9XG59XG5cbm5ldyBDb3NtaWNEaXNjb3ZlcnlBcHAoKTtcbiJdLAogICJtYXBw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
