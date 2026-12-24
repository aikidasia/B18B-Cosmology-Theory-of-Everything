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

  // src/data/events.ts
  var SPEED_OF_LIGHT_KMS = 299792.458;
  var COSMIC_EVENTS = [
    {
      id: "gw170817",
      code: "GW170817",
      title: "The Golden Kilonova",
      hostGalaxy: "NGC 4993",
      constellation: "Hydra",
      dateLabel: "Aug 17, 2017",
      distanceMpc: 40,
      redshiftZ: 94e-4,
      chirpAmplitude: 0.92,
      gammaDelaySec: 1.7,
      targetTimeNorm: 0.64,
      targetAmpNorm: 0.5,
      requiresAmplitudeMatch: false,
      noiseLevel: 0.03,
      scienceNote: "On August 17, 2017, LIGO felt two neutron stars collide, Fermi caught a gamma-ray burst 1.7 seconds later, and 70 optical telescopes spotted the gold-forging kilonova in galaxy NGC 4993!",
      skyPos: { x: 0.52, y: 0.52 }
    },
    {
      id: "siren_centaurus",
      code: "GW-2025C",
      title: "Distant Standard Siren",
      hostGalaxy: "ESO 325-G004",
      constellation: "Centaurus",
      dateLabel: "Sim Event #2",
      distanceMpc: 82,
      redshiftZ: 0.0191,
      chirpAmplitude: 0.56,
      gammaDelaySec: 1.7,
      targetTimeNorm: 0.68,
      targetAmpNorm: 0.34,
      requiresAmplitudeMatch: true,
      noiseLevel: 0.06,
      introConceptId: "standard_siren_amplitude",
      scienceNote: "Because this merger is twice as far away as GW170817, its gravitational-wave chirp arrived half as loud\u2014letting LIGO measure 82 Mpc directly without needing Cepheid stars or supernovae!",
      skyPos: { x: 0.64, y: 0.44 }
    },
    {
      id: "siren_virgo",
      code: "GW-2026V",
      title: "Through Seismic Noise",
      hostGalaxy: "IC 4296 Rim",
      constellation: "Virgo Outskirts",
      dateLabel: "Sim Event #3",
      distanceMpc: 62,
      redshiftZ: 0.0145,
      chirpAmplitude: 0.68,
      gammaDelaySec: 1.8,
      targetTimeNorm: 0.6,
      targetAmpNorm: 0.42,
      requiresAmplitudeMatch: true,
      noiseLevel: 0.16,
      introConceptId: "seismic_noise",
      scienceNote: "Real LIGO mirrors feel tiny vibrations from ocean waves and trucks miles away. Matching the exact rising chirp shape pulls the cosmic siren cleanly out of Earth noise!",
      skyPos: { x: 0.38, y: 0.48 }
    },
    {
      id: "siren_coma",
      code: "GW-2027F",
      title: "Deep Filament Merger",
      hostGalaxy: "NGC 4889 Field",
      constellation: "Coma Filament",
      dateLabel: "Sim Event #4",
      distanceMpc: 112,
      redshiftZ: 0.0262,
      chirpAmplitude: 0.44,
      gammaDelaySec: 1.6,
      targetTimeNorm: 0.71,
      targetAmpNorm: 0.28,
      requiresAmplitudeMatch: true,
      noiseLevel: 0.2,
      introConceptId: "distance_ladder_bypass",
      scienceNote: "Every new Standard Siren adds another independent anchor point to our Hubble Diagram, tightening our measurement of the universe\u2019s expansion rate H\u2080!",
      skyPos: { x: 0.72, y: 0.56 }
    },
    {
      id: "siren_hydra_deep",
      code: "GW-2028H",
      title: "Cosmic Horizon Siren",
      hostGalaxy: "Abell 1060 Deep",
      constellation: "Hydra Deep Field",
      dateLabel: "Sim Event #5",
      distanceMpc: 144,
      redshiftZ: 0.0336,
      chirpAmplitude: 0.34,
      gammaDelaySec: 1.7,
      targetTimeNorm: 0.65,
      targetAmpNorm: 0.24,
      requiresAmplitudeMatch: true,
      noiseLevel: 0.24,
      scienceNote: "With 5 multi-messenger neutron star mergers correlated across 470 million light-years, your observatory independently measured cosmic expansion across the local universe!",
      skyPos: { x: 0.46, y: 0.42 }
    }
  ];
  function computeVelocityKmS(redshiftZ) {
    return redshiftZ * SPEED_OF_LIGHT_KMS;
  }
  function computeHubbleH0(velocityKmS, distanceMpc) {
    if (distanceMpc <= 0) return 70;
    return velocityKmS / distanceMpc;
  }
  function mpcToMillionLightYears(mpc) {
    return mpc * 3.26156;
  }

  // src/data/concepts.ts
  var CONCEPT_CARDS = {
    multi_messenger: {
      id: "multi_messenger",
      tag: "Core Concept",
      title: "Multi-Messenger Astronomy",
      body: 'For centuries, astronomers could only study space using light. Today, we combine two cosmic "messengers": ripples in spacetime (gravitational waves caught by LIGO) and flashes of light (gamma rays caught by Fermi and visible light caught by optical telescopes).',
      analogy: "Think of it like watching fireworks: you both SEE the golden flash and HEAR the booming shockwave. Combining both tells you far more than either one alone!"
    },
    gw_chirp_grb: {
      id: "gw_chirp_grb",
      tag: "Signal Lab",
      title: "Gravitational-Wave Chirp & Gamma-Ray Burst",
      body: 'As two super-dense neutron stars spiral closer, they orbit faster and faster, creating a rising-pitch ripple called a "chirp." About 1.7 seconds after they collide, a focused jet of high-energy gamma rays flashes across space.',
      analogy: "Spin a coin on a table and listen: as it spirals down, the hum rises in pitch right before it lands\u2014just like a neutron star chirp!"
    },
    kilonova_redshift: {
      id: "kilonova_redshift",
      tag: "Optical Telescopes",
      title: "Golden Kilonova & Host-Galaxy Redshift",
      body: "The collision blasts out radioactive heavy elements\u2014forging real gold and platinum\u2014in a glowing explosion called a Kilonova. When optical telescopes split the host galaxy\u2019s light into a rainbow spectrum, cosmic expansion stretches the colors toward red (Redshift, z).",
      analogy: "Redshift is the light version of a racecar\u2019s pitch dropping as it zooms away: the faster a galaxy moves away from us, the further its spectral lines shift to the right (red)!"
    },
    standard_siren_amplitude: {
      id: "standard_siren_amplitude",
      tag: "Standard Sirens",
      title: "Chirp Amplitude Reveals True Distance",
      body: "General Relativity tells us exactly how strong a neutron star merger\u2019s gravitational wave is at its source. By measuring how tall (loud) the wave is when it reaches Earth, LIGO calculates the exact distance in Megaparsecs (Mpc).",
      analogy: 'Just like you can tell how far away an ambulance is by how quiet its siren sounds, a shorter chirp wave means a farther merger\u2014that is why astronomers call them "Standard Sirens"!'
    },
    seismic_noise: {
      id: "seismic_noise",
      tag: "Observatory Tech",
      title: "Filtering Earth\u2019s Seismic Noise",
      body: "LIGO\u2019s laser mirrors are so sensitive they can detect a shift smaller than 1/10,000th the width of a proton! That means ocean waves, wind, and distant traffic create background fuzz on the oscilloscope.",
      analogy: "Finding a faint chirp in seismic noise is like recognizing your favorite melody in a busy cafeteria\u2014focus on the rising rhythm!"
    },
    distance_ladder_bypass: {
      id: "distance_ladder_bypass",
      tag: "Cosmic Expansion",
      title: "Measuring H\u2080 Without the Distance Ladder",
      body: "Traditional astronomy stacks tricky step-by-step distance estimates (the Cosmic Distance Ladder). Standard Sirens skip the entire ladder: divide the galaxy\u2019s recession speed (from Redshift) by LIGO\u2019s direct distance to get the Hubble Constant (H\u2080)!",
      analogy: "Instead of measuring a football field by laying down 100 rulers end-to-end, a Standard Siren gives you a direct laser rangefinder reading in one step."
    }
  };
  var CONCEPT_ORDER = [
    "multi_messenger",
    "gw_chirp_grb",
    "kilonova_redshift",
    "standard_siren_amplitude",
    "seismic_noise",
    "distance_ladder_bypass"
  ];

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

  // src/audio/soundEngine.ts
  var SoundEngine = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    lastDragToneAt = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "cosmic_siren_muted",
        defaultSfxMinGapMs: 50
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/cosmic_observatory_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 500 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    getSfxBus() {
      if (this.audio.isMuted()) return null;
      const ctx = this.audio.context;
      const bus = this.audio.sfxGain;
      if (!ctx || !bus || ctx.state !== "running") return null;
      return { ctx, bus };
    }
    playUiClick() {
      const out = this.getSfxBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.055);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.075);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.08);
    }
    /**
     * Subtle gravitational-wave chirp tone that rises in pitch as alignment
     * coherence increases while the player drags.
     */
    playDragResonance(coherence) {
      const nowMs = performance.now();
      if (nowMs - this.lastDragToneAt < 110) return;
      this.lastDragToneAt = nowMs;
      const out = this.getSfxBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const baseFreq = 180 + coherence * 520;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = coherence > 0.8 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(baseFreq * 0.92, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.14, now + 0.09);
      const vol = 0.04 + coherence * 0.09;
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.11);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.12);
    }
    /**
     * Authentic short rising LIGO chirp + harmonic chime on signal lock.
     */
    playLockChime() {
      const out = this.getSfxBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const chirp = ctx.createOscillator();
      const chirpGain = ctx.createGain();
      chirp.type = "sine";
      chirp.frequency.setValueAtTime(160, now);
      chirp.frequency.exponentialRampToValueAtTime(760, now + 0.24);
      chirpGain.gain.setValueAtTime(1e-3, now);
      chirpGain.gain.linearRampToValueAtTime(0.18, now + 0.08);
      chirpGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
      chirp.connect(chirpGain);
      chirpGain.connect(bus);
      chirp.start(now);
      chirp.stop(now + 0.3);
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + 0.12 + i * 0.055;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.45);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }
    /**
     * Gentle cosmic rewind whoosh when misaligned.
     */
    playRewindWhoosh() {
      const out = this.getSfxBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.42);
      osc2.frequency.setValueAtTime(720, now);
      osc2.frequency.exponentialRampToValueAtTime(260, now + 0.42);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.46);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.48);
      osc2.stop(now + 0.48);
    }
    /**
     * Brilliant golden kilonova burst: shimmering harmonic swell + cosmic warmth.
     */
    playKilonovaBurst() {
      const out = this.getSfxBus();
      if (!out) return;
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(55, now + 0.85);
      subGain.gain.setValueAtTime(1e-3, now);
      subGain.gain.linearRampToValueAtTime(0.24, now + 0.05);
      subGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.95);
      sub.connect(subGain);
      subGain.connect(bus);
      sub.start(now);
      sub.stop(now + 1);
      const chord = [261.63, 392, 493.88, 587.33, 783.99, 1174.66];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.045;
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.linearRampToValueAtTime(freq * 1.008, start + 1.1);
        gain.gain.setValueAtTime(1e-3, start);
        gain.gain.linearRampToValueAtTime(0.11, start + 0.08);
        gain.gain.exponentialRampToValueAtTime(1e-3, start + 1.25);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(start);
        osc.stop(start + 1.3);
      });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/render/observatoryRenderer.ts
  var ObservatoryRenderer = class {
    canvas;
    ctx;
    assets = {
      bgSpace: null,
      kilonova: null,
      neutronStars: null,
      hostGalaxy: null
    };
    layout;
    dpr = 1;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D rendering context");
      }
      this.ctx = ctx;
      this.layout = this.computeLayout(window.innerWidth, window.innerHeight);
      this.resize();
    }
    async loadAssets() {
      const loadImg = (src) => new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
      const [bgSpace, kilonova, neutronStars, hostGalaxy] = await Promise.all([
        loadImg("assets/backgrounds/space_observatory_bg.png"),
        loadImg("assets/sprites/kilonova_burst.png"),
        loadImg("assets/sprites/neutron_stars_pair.png"),
        loadImg("assets/sprites/host_galaxy.png")
      ]);
      this.assets = { bgSpace, kilonova, neutronStars, hostGalaxy };
    }
    resize() {
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(300, window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.layout = this.computeLayout(w, h);
    }
    getLayout() {
      return this.layout;
    }
    computeLayout(width, height) {
      const isCompact = width < 720 || height < 480;
      const padX = isCompact ? 10 : 18;
      let topSafe = isCompact ? 106 : 124;
      let bottomSafe = isCompact ? 82 : 88;
      const guideEl = document.getElementById("guide-banner");
      const topEl = document.getElementById("hud-top");
      const bottomEl = document.getElementById("hud-bottom");
      if (guideEl && !guideEl.classList.contains("hidden")) {
        const r = guideEl.getBoundingClientRect();
        if (r.bottom > 0) topSafe = Math.max(topSafe, Math.ceil(r.bottom + 8));
      } else if (topEl && !topEl.classList.contains("hidden")) {
        const r = topEl.getBoundingClientRect();
        if (r.bottom > 0) topSafe = Math.max(topSafe, Math.ceil(r.bottom + 8));
      }
      if (bottomEl && !bottomEl.classList.contains("hidden")) {
        const r = bottomEl.getBoundingClientRect();
        if (r.top > 0) bottomSafe = Math.max(bottomSafe, Math.ceil(height - r.top + 8));
      }
      const availH = Math.max(150, height - topSafe - bottomSafe);
      const availW = width - padX * 2;
      const gap = isCompact ? 8 : 14;
      const topRowH = Math.max(66, Math.min(availH * 0.4, isCompact ? 145 : 245));
      const scopeH = Math.max(104, availH - topRowH - gap);
      const showHubbleSide = width >= 760 && height >= 460;
      const skyW = showHubbleSide ? Math.floor(availW * 0.61) : availW;
      const hubbleW = showHubbleSide ? availW - skyW - gap : 0;
      return {
        width,
        height,
        isCompact,
        skyRect: { x: padX, y: topSafe, w: skyW, h: topRowH },
        hubbleRect: showHubbleSide ? { x: padX + skyW + gap, y: topSafe, w: hubbleW, h: topRowH } : null,
        scopeRect: { x: padX, y: topSafe + topRowH + gap, w: availW, h: scopeH }
      };
    }
    render(state) {
      const ctx = this.ctx;
      const { width, height } = this.layout;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackdrop(ctx, width, height, state.time);
      if (state.screen === "title") {
        this.drawTitleLiveBackdrop(ctx, width, height, state.time);
        ctx.restore();
        return;
      }
      this.drawSkyAlertPanel(ctx, this.layout.skyRect, state);
      if (this.layout.hubbleRect) {
        this.drawHubblePanel(ctx, this.layout.hubbleRect, state);
      }
      if (state.phase === "align_wave") {
        this.drawOscilloscopePanel(ctx, this.layout.scopeRect, state);
      } else if (state.phase === "calibrate_redshift") {
        this.drawSpectrometerPanel(ctx, this.layout.scopeRect, state);
      } else {
        this.drawOscilloscopePanel(ctx, this.layout.scopeRect, state);
      }
      if (state.isRewinding) {
        this.drawRewindSweep(ctx, this.layout.scopeRect, state.rewindProgress);
      }
      if (state.kilonovaBurstProgress > 0) {
        this.drawKilonovaCelebration(ctx, width, height, state.kilonovaBurstProgress, state.time);
      }
      this.drawParticles(ctx, state.particles);
      ctx.restore();
    }
    drawBackdrop(ctx, w, h, time) {
      ctx.fillStyle = "#060916";
      ctx.fillRect(0, 0, w, h);
      if (this.assets.bgSpace) {
        const img = this.assets.bgSpace;
        const scale = Math.max(w / img.width, h / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = (w - dw) * 0.5;
        const dy = (h - dh) * 0.5;
        ctx.globalAlpha = 0.88;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.globalAlpha = 1;
      }
      ctx.save();
      for (let i = 0; i < 28; i++) {
        const sx = i * 197.3 % 1 * w;
        const sy = i * 311.7 % 1 * h;
        const pulse = 0.35 + 0.65 * Math.sin(time * 1.4 + i * 2.1);
        ctx.fillStyle = i % 3 === 0 ? `rgba(72,229,255,${pulse * 0.6})` : `rgba(255,220,150,${pulse * 0.5})`;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawTitleLiveBackdrop(ctx, w, h, time) {
      const cx = w * 0.5;
      const cy = h * 0.45;
      const minDim = Math.min(w, h);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      if (this.assets.neutronStars) {
        const size = minDim * 0.62;
        ctx.save();
        ctx.translate(cx - minDim * 0.22, cy);
        ctx.rotate(time * 0.35);
        ctx.globalAlpha = 0.55;
        ctx.drawImage(this.assets.neutronStars, -size * 0.5, -size * 0.5, size, size);
        ctx.restore();
      }
      if (this.assets.kilonova) {
        const size = minDim * 0.56 * (0.96 + 0.05 * Math.sin(time * 2));
        ctx.save();
        ctx.translate(cx + minDim * 0.24, cy);
        ctx.rotate(-time * 0.12);
        ctx.globalAlpha = 0.48;
        ctx.drawImage(this.assets.kilonova, -size * 0.5, -size * 0.5, size, size);
        ctx.restore();
      }
      ctx.restore();
      const waveY = h * 0.82;
      ctx.save();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(72, 229, 255, 0.55)";
      ctx.shadowColor = "#48e5ff";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const u = x / w;
        const env = Math.exp(-Math.pow((u - 0.52) / 0.25, 2));
        const freq = 14 + u * 45;
        const y = waveY + Math.sin(u * freq - time * 3.2) * 34 * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 190, 59, 0.55)";
      ctx.shadowColor = "#ffbe3b";
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const u = x / w;
        const env = Math.exp(-Math.pow((u - 0.58) / 0.14, 2));
        const y = waveY + Math.cos(u * 38 - time * 2.4) * 28 * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    drawPanelFrame(ctx, r, title, accent = "#48e5ff") {
      ctx.save();
      ctx.fillStyle = "rgba(8, 14, 34, 0.68)";
      this.roundRectPath(ctx, r.x, r.y, r.w, r.h, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(72, 229, 255, 0.28)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = accent;
      ctx.fillText(title, r.x + 12, r.y + 18);
      ctx.restore();
    }
    drawSkyAlertPanel(ctx, r, state) {
      const ev = state.event;
      const skyHeader = r.w < 460 ? `SKY ALERT \u2022 ${ev.hostGalaxy}` : `SKY ALERT \u2022 ${ev.hostGalaxy} (${ev.constellation}) \u2022 ${ev.dateLabel}`;
      this.drawPanelFrame(ctx, r, skyHeader, "#ffbe3b");
      ctx.save();
      this.roundRectPath(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 13);
      ctx.clip();
      ctx.strokeStyle = "rgba(72, 229, 255, 0.09)";
      ctx.lineWidth = 1;
      const cols = 6;
      const rows = 3;
      for (let i = 1; i < cols; i++) {
        const gx = r.x + r.w * i / cols;
        ctx.beginPath();
        ctx.moveTo(gx, r.y + 24);
        ctx.lineTo(gx, r.y + r.h);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        const gy = r.y + 24 + (r.h - 24) * j / rows;
        ctx.beginPath();
        ctx.moveTo(r.x, gy);
        ctx.lineTo(r.x + r.w, gy);
        ctx.stroke();
      }
      const cx = r.x + r.w * ev.skyPos.x;
      const cy = r.y + 22 + (r.h - 24) * ev.skyPos.y;
      const minSky = Math.min(r.w, r.h - 24);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      if (this.assets.hostGalaxy) {
        const gSize = minSky * (state.phase === "calibrate_redshift" ? 0.92 : 0.68);
        ctx.globalAlpha = state.phase === "calibrate_redshift" ? 0.96 : 0.45 + state.coherence * 0.5;
        ctx.drawImage(this.assets.hostGalaxy, cx - gSize * 0.5, cy - gSize * 0.5, gSize, gSize);
      }
      if (this.assets.neutronStars && state.phase === "align_wave") {
        const nSize = minSky * 0.54;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(state.time * (0.9 + state.coherence * 4.5));
        ctx.globalAlpha = 0.5 + state.coherence * 0.45;
        ctx.drawImage(this.assets.neutronStars, -nSize * 0.5, -nSize * 0.5, nSize, nSize);
        ctx.restore();
      }
      ctx.restore();
      const spread = 1.35 - state.coherence * 0.72;
      const rx = minSky * 0.48 * spread;
      const ry = minSky * 0.24 * spread;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.32);
      ctx.strokeStyle = state.coherence > 0.78 ? "#ffbe3b" : "#48e5ff";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(168, 107, 255, 0.55)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.35, ry * 1.35, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      const pulse = state.time * 1.2 % 1;
      ctx.strokeStyle = `rgba(255, 190, 59, ${(1 - pulse) * 0.85})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 10 + pulse * minSky * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      const statusText = state.phase === "align_wave" ? state.coherence > 0.78 ? "SKY LOCK READY" : "LIGO + FERMI ALERT" : "70 TELESCOPES LOCKED";
      ctx.font = '700 11px "Space Mono", monospace';
      const tw = ctx.measureText(statusText).width;
      ctx.fillStyle = state.phase === "calibrate_redshift" || state.coherence > 0.78 ? "#ffbe3b" : "#48e5ff";
      ctx.fillText(statusText, r.x + r.w - tw - 12, r.y + 18);
      ctx.restore();
    }
    drawHubblePanel(ctx, r, state) {
      this.drawPanelFrame(ctx, r, "COSMIC EXPANSION (HUBBLE PLOT)", "#48e5ff");
      const padL = 44;
      const padR = 16;
      const padT = 32;
      const padB = 28;
      const gx = r.x + padL;
      const gy = r.y + padT;
      const gw = Math.max(40, r.w - padL - padR);
      const gh = Math.max(40, r.h - padT - padB);
      const maxD = 165;
      const maxV = 12e3;
      ctx.save();
      ctx.strokeStyle = "rgba(157, 183, 216, 0.4)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();
      ctx.strokeStyle = "rgba(72, 229, 255, 0.45)";
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh);
      const endX = gx + maxD / maxD * gw;
      const endY = gy + gh - 70 * maxD / maxV * gh;
      ctx.lineTo(endX, Math.max(gy, endY));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = "#9db7d8";
      ctx.fillText("v (km/s)", r.x + 8, gy + 10);
      ctx.fillText("Distance (Mpc)", gx + gw - 84, gy + gh + 18);
      ctx.fillStyle = "rgba(72, 229, 255, 0.8)";
      ctx.fillText("H\u2080 \u2248 70", gx + gw - 52, Math.max(gy + 12, endY + 12));
      for (const m of state.measurements) {
        const px = gx + Math.min(1, m.distanceMpc / maxD) * gw;
        const py = gy + gh - Math.min(1, m.velocityKmS / maxV) * gh;
        ctx.fillStyle = "#ffbe3b";
        ctx.shadowColor = "#ffbe3b";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#edf6ff";
        ctx.font = '700 9px "Space Mono", monospace';
        ctx.fillText(m.code, px + 7, py + 3);
      }
      if (state.phase === "calibrate_redshift") {
        const currentZ = 4e-3 + state.redshiftSlider * 0.036;
        const currentV = computeVelocityKmS(currentZ);
        const px = gx + Math.min(1, state.event.distanceMpc / maxD) * gw;
        const py = gy + gh - Math.min(1, currentV / maxV) * gh;
        ctx.strokeStyle = "#48e5ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 6 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawOscilloscopePanel(ctx, r, state) {
      const ev = state.event;
      const modeLabel = r.w < 520 ? ev.requiresAmplitudeMatch ? "OSCILLOSCOPE \u2022 DRAG TIME & HEIGHT" : "OSCILLOSCOPE \u2022 DRAG GOLDEN SIGNAL" : ev.requiresAmplitudeMatch ? "OPTICS WAVE OSCILLOSCOPE \u2022 DRAG HORIZONTALLY (TIME) & VERTICALLY (AMPLITUDE)" : "OPTICS WAVE OSCILLOSCOPE \u2022 DRAG GOLDEN FERMI SIGNAL TO LIGO CHIRP PEAK";
      this.drawPanelFrame(ctx, r, modeLabel, "#48e5ff");
      const padX = 16;
      const padTop = 30;
      const padBot = 24;
      const inner = {
        x: r.x + padX,
        y: r.y + padTop,
        w: r.w - padX * 2,
        h: Math.max(60, r.h - padTop - padBot)
      };
      const midY = inner.y + inner.h * 0.5;
      const maxWaveH = inner.h * 0.42;
      ctx.save();
      ctx.strokeStyle = "rgba(72, 229, 255, 0.11)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 8; i++) {
        const gx = inner.x + inner.w * i / 8;
        ctx.beginPath();
        ctx.moveTo(gx, inner.y);
        ctx.lineTo(gx, inner.y + inner.h);
        ctx.stroke();
      }
      for (let j = 0; j <= 4; j++) {
        const gy = inner.y + inner.h * j / 4;
        ctx.beginPath();
        ctx.moveTo(inner.x, gy);
        ctx.lineTo(inner.x + inner.w, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(157, 183, 216, 0.25)";
      ctx.beginPath();
      ctx.moveTo(inner.x, midY);
      ctx.lineTo(inner.x + inner.w, midY);
      ctx.stroke();
      const targetX = inner.x + inner.w * ev.targetTimeNorm;
      const targetY = ev.requiresAmplitudeMatch ? inner.y + inner.h * (0.5 - (ev.targetAmpNorm - 0.5) * 0.65) : midY;
      ctx.fillStyle = state.coherence > 0.78 ? "rgba(255, 190, 59, 0.16)" : "rgba(72, 229, 255, 0.08)";
      ctx.fillRect(targetX - 24, inner.y, 48, inner.h);
      ctx.strokeStyle = state.coherence > 0.78 ? "rgba(255, 190, 59, 0.85)" : "rgba(72, 229, 255, 0.45)";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(targetX, inner.y);
      ctx.lineTo(targetX, inner.y + inner.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = "#8af1ff";
      ctx.textAlign = "center";
      ctx.fillText(`+${ev.gammaDelaySec.toFixed(1)}s TARGET`, targetX, inner.y + 13);
      ctx.textAlign = "left";
      const ligoPeakX = ev.targetTimeNorm - 0.06;
      ctx.save();
      ctx.beginPath();
      const steps = Math.max(120, Math.floor(inner.w / 2.5));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = inner.x + u * inner.w;
        const val = this.evalLigoChirp(u, ligoPeakX, ev.chirpAmplitude, ev.noiseLevel, state.time);
        const py = midY - val * maxWaveH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "#a86bff";
      ctx.lineWidth = 4.5;
      ctx.globalAlpha = 0.35;
      ctx.stroke();
      ctx.strokeStyle = "#48e5ff";
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.96;
      ctx.shadowColor = "#48e5ff";
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();
      const handleX = inner.x + state.dragX * inner.w;
      const userAmpScale = ev.requiresAmplitudeMatch ? Math.max(0.22, Math.min(1, 0.5 + (0.5 - state.dragY) * 1.15)) : ev.chirpAmplitude;
      const handleY = ev.requiresAmplitudeMatch ? inner.y + state.dragY * inner.h : midY;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = inner.x + u * inner.w;
        const val = this.evalFermiSignal(u, state.dragX, userAmpScale, state.time);
        const py = midY - val * maxWaveH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = state.coherence > 0.78 ? "#ffe27a" : "#ff8c2e";
      ctx.lineWidth = 5.5;
      ctx.globalAlpha = 0.3 + state.coherence * 0.25;
      ctx.stroke();
      ctx.strokeStyle = state.coherence > 0.78 ? "#fff0a6" : "#ffbe3b";
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 1;
      ctx.shadowColor = "#ffbe3b";
      ctx.shadowBlur = 12 + state.coherence * 10;
      ctx.stroke();
      ctx.restore();
      if (ev.requiresAmplitudeMatch) {
        ctx.save();
        ctx.strokeStyle = "rgba(72, 229, 255, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(targetX, targetY, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      const radius = state.isDragging ? 22 : 19;
      const pulseR = radius + 5 + Math.sin(state.time * 5) * 3;
      ctx.strokeStyle = state.coherence > 0.78 ? "rgba(255, 240, 150, 0.9)" : "rgba(255, 190, 59, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(handleX, handleY, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      const grad = ctx.createRadialGradient(handleX, handleY, 2, handleX, handleY, radius);
      grad.addColorStop(0, "#fff7cc");
      grad.addColorStop(0.55, "#ffbe3b");
      grad.addColorStop(1, "rgba(255, 140, 46, 0.85)");
      ctx.fillStyle = grad;
      ctx.shadowColor = "#ffbe3b";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(handleX, handleY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#091022";
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ev.requiresAmplitudeMatch ? "\u271B" : "\u2194", handleX, handleY + 0.5);
      ctx.fillStyle = "#ffd778";
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillText("FERMI GRB", handleX, Math.max(inner.y + 12, handleY - radius - 10));
      ctx.restore();
      if (state.showTutorialHint && state.coherence < 0.78 && !state.isDragging) {
        this.drawTutorialArrow(ctx, handleX + 28, handleY, targetX - 18, targetY, state.time);
      }
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = "#48e5ff";
      ctx.fillText("\u2014 LIGO CHIRP (GRAVITY)", inner.x, inner.y + inner.h + 15);
      ctx.fillStyle = "#ffbe3b";
      const legR = "\u2014 FERMI + OPTICAL";
      ctx.fillText(legR, inner.x + inner.w - ctx.measureText(legR).width, inner.y + inner.h + 15);
      ctx.restore();
    }
    drawSpectrometerPanel(ctx, r, state) {
      const ev = state.event;
      const specTitle = r.w < 540 ? "SPECTROMETER \u2022 MATCH REDSHIFT BANDS" : "OPTICAL SPECTROMETER \u2022 DRAG CYAN REFERENCE LINES ONTO REDSHIFTED GALAXY BANDS";
      this.drawPanelFrame(ctx, r, specTitle, "#ffbe3b");
      const padX = 20;
      const padTop = 34;
      const padBot = 28;
      const inner = {
        x: r.x + padX,
        y: r.y + padTop,
        w: r.w - padX * 2,
        h: Math.max(66, r.h - padTop - padBot)
      };
      const bandH = Math.min(62, inner.h * 0.48);
      const bandY = inner.y + (inner.h - bandH) * 0.45;
      ctx.save();
      const specGrad = ctx.createLinearGradient(inner.x, 0, inner.x + inner.w, 0);
      specGrad.addColorStop(0, "#4322a8");
      specGrad.addColorStop(0.18, "#2868f0");
      specGrad.addColorStop(0.36, "#1fd4e8");
      specGrad.addColorStop(0.54, "#39dc7c");
      specGrad.addColorStop(0.7, "#f0d838");
      specGrad.addColorStop(0.84, "#f57e25");
      specGrad.addColorStop(1, "#c82032");
      this.roundRectPath(ctx, inner.x, bandY, inner.w, bandH, 10);
      ctx.fillStyle = specGrad;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const restLines = [0.22, 0.44, 0.61, 0.74];
      const lineNames = ["H-\u03B2", "O-III", "Na-D", "H-\u03B1 (Au)"];
      const targetNorm = Math.max(0.06, Math.min(0.94, (ev.redshiftZ - 4e-3) / 0.036));
      const maxShift = 0.21;
      const targetShift = targetNorm * maxShift;
      const userShift = state.redshiftSlider * maxShift;
      for (let i = 0; i < restLines.length; i++) {
        const ox = inner.x + (restLines[i] + targetShift) * inner.w;
        ctx.fillStyle = "rgba(6, 9, 22, 0.88)";
        ctx.fillRect(ox - 3.5, bandY, 7, bandH);
        ctx.fillStyle = "#ffbe3b";
        ctx.beginPath();
        ctx.moveTo(ox, bandY - 4);
        ctx.lineTo(ox - 5, bandY - 12);
        ctx.lineTo(ox + 5, bandY - 12);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < restLines.length; i++) {
        const ux = inner.x + (restLines[i] + userShift) * inner.w;
        ctx.strokeStyle = state.coherence > 0.8 ? "#fff0a6" : "#48e5ff";
        ctx.lineWidth = 3;
        ctx.shadowColor = state.coherence > 0.8 ? "#ffbe3b" : "#48e5ff";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(ux, bandY - 8);
        ctx.lineTo(ux, bandY + bandH + 10);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.fillStyle = "#edf6ff";
        ctx.textAlign = "center";
        ctx.fillText(lineNames[i], ux, bandY + bandH + 22);
      }
      const handleX = inner.x + (restLines[1] + userShift) * inner.w;
      const handleY = bandY + bandH * 0.5;
      ctx.fillStyle = state.coherence > 0.8 ? "#ffbe3b" : "#48e5ff";
      ctx.shadowColor = "#48e5ff";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(handleX, handleY, state.isDragging ? 20 : 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#071022";
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("\u2194", handleX, handleY);
      if (state.showTutorialHint && state.coherence < 0.8 && !state.isDragging) {
        const targetHandleX = inner.x + (restLines[1] + targetShift) * inner.w;
        this.drawTutorialArrow(ctx, handleX + 24, handleY, targetHandleX - 10, handleY, state.time);
      }
      ctx.textAlign = "left";
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = "#8af1ff";
      ctx.fillText("BLUE (SHORTER \u03BB)", inner.x, inner.y + 8);
      ctx.fillStyle = "#ff9868";
      const redLbl = "RED (STRETCHED BY EXPANSION \u2192)";
      ctx.fillText(redLbl, inner.x + inner.w - ctx.measureText(redLbl).width, inner.y + 8);
      ctx.restore();
    }
    drawTutorialArrow(ctx, x1, y1, x2, y2, time) {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      if (dist < 24) return;
      const t = time * 1.15 % 1;
      const cx = x1 + (x2 - x1) * t;
      const cy = y1 + (y2 - y1) * t;
      ctx.save();
      ctx.strokeStyle = "rgba(255, 215, 110, 0.72)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fff0a6";
      ctx.shadowColor = "#ffbe3b";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawRewindSweep(ctx, r, progress) {
      ctx.save();
      this.roundRectPath(ctx, r.x, r.y, r.w, r.h, 14);
      ctx.clip();
      const alpha = Math.sin(progress * Math.PI) * 0.28;
      ctx.fillStyle = `rgba(168, 107, 255, ${alpha})`;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      const beamX = r.x + r.w * (1 - progress);
      const grad = ctx.createLinearGradient(beamX - 40, 0, beamX + 40, 0);
      grad.addColorStop(0, "rgba(168, 107, 255, 0)");
      grad.addColorStop(0.5, "rgba(210, 170, 255, 0.75)");
      grad.addColorStop(1, "rgba(168, 107, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(beamX - 40, r.y, 80, r.h);
      ctx.restore();
    }
    drawKilonovaCelebration(ctx, w, h, progress, time) {
      const cx = w * 0.5;
      const cy = h * 0.46;
      const maxR = Math.max(w, h) * 0.72;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const flashAlpha = Math.sin(Math.min(1, progress * 1.4) * Math.PI) * 0.48;
      const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxR * (0.4 + progress * 0.6));
      bgGrad.addColorStop(0, `rgba(255, 245, 190, ${flashAlpha + 0.25})`);
      bgGrad.addColorStop(0.4, `rgba(255, 190, 59, ${flashAlpha})`);
      bgGrad.addColorStop(1, "rgba(255, 140, 46, 0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      if (this.assets.kilonova) {
        const scale = 0.25 + Math.pow(progress, 0.6) * 1.15;
        const size = Math.min(w, h) * 0.78 * scale;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(time * 0.22);
        ctx.globalAlpha = Math.min(1, progress * 2.2) * (1 - Math.max(0, progress - 0.75) * 1.6);
        ctx.drawImage(this.assets.kilonova, -size * 0.5, -size * 0.5, size, size);
        ctx.restore();
      }
      const ringR = progress * maxR * 0.85;
      ctx.strokeStyle = `rgba(255, 224, 120, ${Math.max(0, 1 - progress) * 0.85})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(72, 229, 255, ${Math.max(0, 1 - progress) * 0.6})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR * 0.75, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawParticles(ctx, particles) {
      if (particles.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    evalLigoChirp(u, peakU, amplitude, noiseLevel, time) {
      const dt = u - peakU;
      let signal = 0;
      if (dt <= 0.035) {
        const dist = Math.max(0, -dt);
        const env = Math.exp(-dist * 5.2) * (dt > 0 ? Math.exp(-dt * 75) : 1);
        const phase = 65 * Math.pow(Math.max(0.01, 0.55 - dist), 2.15) - time * 2.2;
        signal = Math.sin(phase) * env * amplitude;
      } else {
        signal = Math.sin((u - peakU) * 180) * Math.exp(-(u - peakU) * 42) * amplitude * 0.4;
      }
      if (noiseLevel > 0) {
        const n = Math.sin(u * 193 + time * 7) * 0.45 + Math.cos(u * 317 - time * 11) * 0.35 + Math.sin(u * 503 + time * 5) * 0.2;
        signal += n * noiseLevel * 0.42;
      }
      return Math.max(-1, Math.min(1, signal));
    }
    evalFermiSignal(u, centerU, amplitude, time) {
      const d = u - centerU;
      const grbSpike = Math.exp(-Math.pow(d / 0.026, 2)) * Math.cos(d * 105 - time * 3.2) * 0.82;
      const kilonovaGlow = d > -0.02 ? Math.exp(-Math.max(0, d) * 10.5) * 0.44 * Math.sin(d * 48 - time * 2) : 0;
      return Math.max(-0.92, Math.min(0.92, (grbSpike + kilonovaGlow) * amplitude));
    }
    roundRectPath(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  };

  // src/ui/hud.ts
  var HudManager = class {
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    guideBanner = document.getElementById("guide-banner");
    guideBadge = document.getElementById("guide-badge");
    guideText = document.getElementById("guide-text");
    eventNameEl = document.getElementById("hud-event-name");
    scoreEl = document.getElementById("hud-score");
    h0El = document.getElementById("hud-h0");
    muteBtn = document.getElementById("btn-mute");
    tele1Label = document.getElementById("tele-1-label");
    tele1Val = document.getElementById("tele-1-val");
    tele2Label = document.getElementById("tele-2-label");
    tele2Val = document.getElementById("tele-2-val");
    coherenceLabel = document.getElementById("coherence-label");
    coherencePct = document.getElementById("coherence-pct");
    coherenceFill = document.getElementById("coherence-fill");
    lockBtn = document.getElementById("btn-lock");
    titleOverlay = document.getElementById("title-overlay");
    conceptModal = document.getElementById("concept-modal");
    conceptTitle = document.getElementById("concept-title");
    conceptTag = document.getElementById("concept-tag");
    conceptBody = document.getElementById("concept-body");
    conceptAnalogy = document.getElementById("concept-analogy");
    resultModal = document.getElementById("result-modal");
    resultTitle = document.getElementById("result-title");
    resultEventTag = document.getElementById("result-event-tag");
    resultSummary = document.getElementById("result-summary");
    resAccuracy = document.getElementById("res-accuracy");
    resPoints = document.getElementById("res-points");
    resDistance = document.getElementById("res-distance");
    resLy = document.getElementById("res-ly");
    resRedshift = document.getElementById("res-redshift");
    resVelocity = document.getElementById("res-velocity");
    resH0 = document.getElementById("res-h0");
    resH0Avg = document.getElementById("res-h0-avg");
    resScienceNote = document.getElementById("result-science-note");
    nextEventBtn = document.getElementById("btn-next-event");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    completeModal = document.getElementById("complete-modal");
    completeSummary = document.getElementById("complete-summary");
    compScore = document.getElementById("comp-score");
    compBest = document.getElementById("comp-best");
    compH0 = document.getElementById("comp-h0");
    constructor(callbacks) {
      document.getElementById("btn-start").addEventListener("click", () => callbacks.onStart());
      this.lockBtn.addEventListener("click", () => callbacks.onLockAction());
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.hideConcept();
        callbacks.onConceptDismiss();
      });
      this.nextEventBtn.addEventListener("click", () => {
        this.hideResult();
        callbacks.onNextEvent();
      });
      document.getElementById("btn-play-again").addEventListener("click", () => {
        this.hideComplete();
        callbacks.onPlayAgain();
      });
      this.muteBtn.addEventListener("click", () => callbacks.onToggleMute());
      const openGlossary = () => this.showGlossary();
      document.getElementById("btn-guide").addEventListener("click", openGlossary);
      document.getElementById("btn-title-guide").addEventListener("click", openGlossary);
      document.getElementById("btn-glossary-close").addEventListener("click", () => this.hideGlossary());
      this.populateGlossary();
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const id of CONCEPT_ORDER) {
        const c = CONCEPT_CARDS[id];
        if (!c) continue;
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p><p style="margin-top:6px; color:#8af1ff;"><em>Analogy:</em> ${c.analogy}</p>`;
        this.glossaryList.appendChild(item);
      }
    }
    setMuteLabel(muted) {
      this.muteBtn.textContent = muted ? "Muted" : "Sound On";
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.hudTop.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.guideBanner.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.completeModal.classList.add("hidden");
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.hudBottom.classList.remove("hidden");
      this.guideBanner.classList.remove("hidden");
      this.completeModal.classList.add("hidden");
    }
    updateTopHud(event, levelIndex, totalLevels, score, avgH0) {
      this.eventNameEl.textContent = `${event.code} (${levelIndex + 1}/${totalLevels})`;
      this.scoreEl.textContent = score.toLocaleString();
      this.h0El.textContent = avgH0 !== null ? `${avgH0.toFixed(1)}` : "--";
    }
    setGuideBanner(badge, text, isRewind = false) {
      this.guideBanner.classList.remove("hidden");
      this.guideBanner.classList.toggle("rewind-mode", isRewind);
      this.guideBadge.textContent = badge;
      this.guideText.textContent = text;
    }
    updateBottomTelemetry(phase, event, coherence, timeOffsetSec, currentZ, currentVelKmS) {
      const pct = Math.round(coherence * 100);
      this.coherencePct.textContent = `${pct}%`;
      this.coherenceFill.style.width = `${pct}%`;
      if (phase === "align_wave") {
        this.tele1Label.textContent = "LIGO Distance";
        this.tele1Val.textContent = `${event.distanceMpc.toFixed(0)} Mpc`;
        this.tele2Label.textContent = "Fermi Delay";
        const sign = timeOffsetSec >= 0 ? "+" : "";
        this.tele2Val.textContent = `${sign}${timeOffsetSec.toFixed(1)}s`;
        this.coherenceLabel.textContent = "Wave Alignment";
        this.lockBtn.textContent = "Lock Signal";
        this.lockBtn.classList.toggle("ready-pulse", coherence >= 0.78);
      } else if (phase === "calibrate_redshift") {
        this.tele1Label.textContent = "Redshift (z)";
        this.tele1Val.textContent = currentZ.toFixed(4);
        this.tele2Label.textContent = "Galaxy Speed";
        this.tele2Val.textContent = `${Math.round(currentVelKmS).toLocaleString()} km/s`;
        this.coherenceLabel.textContent = "Spectrum Match";
        this.lockBtn.textContent = "Measure Expansion";
        this.lockBtn.classList.toggle("ready-pulse", coherence >= 0.78);
      } else {
        this.lockBtn.classList.remove("ready-pulse");
      }
    }
    showConcept(card) {
      this.conceptTitle.textContent = card.title;
      this.conceptTag.textContent = card.tag;
      this.conceptBody.textContent = card.body;
      this.conceptAnalogy.innerHTML = `<strong>Everyday Analogy:</strong> ${card.analogy}`;
      this.conceptModal.classList.remove("hidden");
    }
    hideConcept() {
      this.conceptModal.classList.add("hidden");
    }
    isModalOpen() {
      return !this.conceptModal.classList.contains("hidden") || !this.resultModal.classList.contains("hidden") || !this.glossaryModal.classList.contains("hidden") || !this.completeModal.classList.contains("hidden") || !this.titleOverlay.classList.contains("hidden");
    }
    showResult(event, measurement, avgH0, isFinalEvent) {
      this.resultTitle.textContent = "Golden Kilonova Confirmed!";
      this.resultEventTag.textContent = `${event.code} \u2022 ${event.hostGalaxy}`;
      this.resultSummary.textContent = `You united LIGO\u2019s gravitational-wave chirp with Fermi\u2019s gamma-ray burst and 70 optical telescopes to measure cosmic expansion directly!`;
      this.resAccuracy.textContent = `${Math.round(measurement.combinedAccuracy * 100)}%`;
      this.resPoints.textContent = `+${measurement.pointsEarned.toLocaleString()} pts`;
      this.resDistance.textContent = `${measurement.distanceMpc.toFixed(0)} Mpc`;
      this.resLy.textContent = `~${Math.round(mpcToMillionLightYears(measurement.distanceMpc))}M light-years`;
      this.resRedshift.textContent = `z = ${measurement.redshiftZ.toFixed(4)}`;
      this.resVelocity.textContent = `${Math.round(measurement.velocityKmS).toLocaleString()} km/s`;
      this.resH0.textContent = `${measurement.h0Measured.toFixed(1)} km/s/Mpc`;
      this.resH0Avg.textContent = `Observatory Avg: ${avgH0.toFixed(1)} km/s/Mpc`;
      this.resScienceNote.innerHTML = `<strong>Discovery Log:</strong> ${event.scienceNote}`;
      this.nextEventBtn.textContent = isFinalEvent ? "View Hubble Report" : "Next Cosmic Event";
      this.resultModal.classList.remove("hidden");
    }
    hideResult() {
      this.resultModal.classList.add("hidden");
    }
    showGlossary() {
      this.glossaryModal.classList.remove("hidden");
    }
    hideGlossary() {
      this.glossaryModal.classList.add("hidden");
    }
    showComplete(totalScore, highScore, avgH0, eventsCount) {
      this.completeSummary.textContent = `Outstanding work, Coordinator! You correlated all ${eventsCount} neutron star Standard Sirens across 470 million light-years to build an independent Cosmic Expansion measurement.`;
      this.compScore.textContent = totalScore.toLocaleString();
      this.compBest.textContent = `Best: ${highScore.toLocaleString()}`;
      this.compH0.textContent = `${avgH0.toFixed(1)} km/s/Mpc`;
      this.completeModal.classList.remove("hidden");
    }
    hideComplete() {
      this.completeModal.classList.add("hidden");
    }
  };

  // src/game/controller.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    completedEvents: [],
    seenConcepts: []
  };
  var ALIGN_THRESHOLD = 0.78;
  var GameController = class {
    canvas;
    renderer;
    sound;
    hud;
    screen = "title";
    phase = "align_wave";
    levelIndex = 0;
    score = 0;
    lives = 3;
    // Kept for standard GamePublicState contract (rewinds never punish!)
    paused = false;
    time = 0;
    // Interactive alignment state
    dragX = 0.24;
    dragY = 0.5;
    redshiftSlider = 0.08;
    waveAccuracyLocked = 0;
    isDragging = false;
    activePointerId = null;
    isTouchDevice = false;
    // Gentle cosmic rewind animation
    isRewinding = false;
    rewindProgress = 0;
    rewindFromX = 0.24;
    rewindFromY = 0.5;
    rewindToX = 0.24;
    rewindToY = 0.5;
    rewindFromZ = 0.08;
    rewindToZ = 0.08;
    customHintText = null;
    // Kilonova celebration state
    kilonovaBurstProgress = 0;
    kilonovaResultShown = false;
    pendingMeasurement = null;
    measurements = [];
    particles = [];
    // Save data & concept tracking
    saveData = { ...DEFAULT_SAVE };
    seenConcepts = /* @__PURE__ */ new Set();
    rafId = null;
    lastFrameMs = 0;
    unsubscribeAutoSave = null;
    constructor(canvas) {
      this.canvas = canvas;
      this.isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.renderer = new ObservatoryRenderer(canvas);
      this.sound = new SoundEngine();
      this.hud = new HudManager({
        onStart: () => this.startNewRun(),
        onLockAction: () => this.handleLockAction(),
        onConceptDismiss: () => {
          this.sound.playUiClick();
        },
        onNextEvent: () => this.advanceEvent(),
        onPlayAgain: () => this.startNewRun(),
        onToggleMute: () => {
          const muted = this.sound.toggleMute();
          this.hud.setMuteLabel(muted);
        }
      });
    }
    async init() {
      await Promise.all([this.renderer.loadAssets(), this.sound.preload(), this.hydrateSave()]);
      this.hud.setMuteLabel(this.sound.isMuted());
      this.bindInputListeners();
      this.registerWindowHandle();
      this.hud.showTitle();
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          high_score: Math.max(this.saveData.highScore, this.score),
          save_slot_1: this.buildSaveSnapshot()
        }),
        { intervalMs: 12e3 }
      );
      this.lastFrameMs = performance.now();
      this.loop(this.lastFrameMs);
    }
    async hydrateSave() {
      const raw = await loadState("save_slot_1", DEFAULT_SAVE);
      const highScore = await loadState("high_score", 0);
      const merged = {
        schemaVersion: 1,
        highScore: Math.max(
          Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
          Number.isFinite(highScore) ? Number(highScore) : 0
        ),
        completedEvents: Array.isArray(raw?.completedEvents) ? raw.completedEvents : [],
        seenConcepts: Array.isArray(raw?.seenConcepts) ? raw.seenConcepts : []
      };
      this.saveData = merged;
      this.seenConcepts = new Set(merged.seenConcepts);
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        highScore: Math.max(this.saveData.highScore, this.score),
        completedEvents: Array.from(
          /* @__PURE__ */ new Set([...this.saveData.completedEvents, ...this.measurements.map((m) => m.eventId)])
        ),
        seenConcepts: Array.from(this.seenConcepts)
      };
    }
    persistProgress() {
      const snap = this.buildSaveSnapshot();
      this.saveData = snap;
      void saveState("high_score", snap.highScore);
      void saveState("save_slot_1", snap);
    }
    getCurrentEvent() {
      return COSMIC_EVENTS[Math.min(this.levelIndex, COSMIC_EVENTS.length - 1)];
    }
    getAverageH0() {
      if (this.measurements.length === 0) return null;
      const sum = this.measurements.reduce((acc, m) => acc + m.h0Measured, 0);
      return sum / this.measurements.length;
    }
    startNewRun() {
      this.sound.unlockAndStartBgm();
      this.sound.playUiClick();
      this.screen = "playing";
      this.levelIndex = 0;
      this.score = 0;
      this.measurements = [];
      this.particles = [];
      this.hud.showGameplay();
      this.loadEvent(0);
      this.renderer.resize();
    }
    loadEvent(index) {
      this.levelIndex = index;
      const ev = this.getCurrentEvent();
      this.phase = "align_wave";
      this.isDragging = false;
      this.isRewinding = false;
      this.kilonovaBurstProgress = 0;
      this.kilonovaResultShown = false;
      this.pendingMeasurement = null;
      this.customHintText = null;
      this.dragX = ev.targetTimeNorm > 0.5 ? 0.24 : 0.78;
      this.dragY = ev.requiresAmplitudeMatch ? 0.78 : 0.5;
      this.redshiftSlider = 0.04;
      this.hud.updateTopHud(ev, this.levelIndex, COSMIC_EVENTS.length, this.score, this.getAverageH0());
      this.updateGuideAndTelemetry();
      if (ev.introConceptId && !this.seenConcepts.has(ev.introConceptId)) {
        this.triggerConcept(ev.introConceptId);
      }
    }
    triggerConcept(conceptId) {
      const card = CONCEPT_CARDS[conceptId];
      if (!card) return;
      this.seenConcepts.add(conceptId);
      this.hud.showConcept(card);
      this.persistProgress();
    }
    computeCoherence() {
      const ev = this.getCurrentEvent();
      if (this.phase === "align_wave") {
        const dx = Math.abs(this.dragX - ev.targetTimeNorm);
        const timeScore = Math.max(0, 1 - dx / 0.28);
        if (!ev.requiresAmplitudeMatch) {
          return Math.pow(timeScore, 1.15);
        }
        const targetY = 0.5 - (ev.targetAmpNorm - 0.5) * 0.65;
        const dy = Math.abs(this.dragY - targetY);
        const ampScore = Math.max(0, 1 - dy / 0.36);
        return Math.pow(timeScore * 0.65 + ampScore * 0.35, 1.1);
      }
      if (this.phase === "calibrate_redshift") {
        const targetNorm = Math.max(0.06, Math.min(0.94, (ev.redshiftZ - 4e-3) / 0.036));
        const dz = Math.abs(this.redshiftSlider - targetNorm);
        return Math.max(0, 1 - dz / 0.26);
      }
      return 1;
    }
    computeDisplayedDelaySec() {
      const ev = this.getCurrentEvent();
      const diffNorm = this.dragX - ev.targetTimeNorm;
      return ev.gammaDelaySec + diffNorm * 12;
    }
    computeCurrentRedshiftZ() {
      return 4e-3 + this.redshiftSlider * 0.036;
    }
    updateGuideAndTelemetry() {
      const ev = this.getCurrentEvent();
      const coherence = this.computeCoherence();
      const currentZ = this.computeCurrentRedshiftZ();
      const currentVel = computeVelocityKmS(currentZ);
      const delaySec = this.computeDisplayedDelaySec();
      this.hud.updateBottomTelemetry(this.phase, ev, coherence, delaySec, currentZ, currentVel);
      if (this.isRewinding && this.customHintText) {
        this.hud.setGuideBanner("Cosmic Rewind", this.customHintText, true);
        return;
      }
      const verb = this.isTouchDevice ? "Drag" : "Drag";
      const tapWord = this.isTouchDevice ? "Tap" : "Click";
      if (this.phase === "align_wave") {
        if (this.levelIndex === 0) {
          if (coherence < ALIGN_THRESHOLD) {
            this.hud.setGuideBanner(
              "Tutorial 1/4",
              `${verb} the glowing golden Fermi burst right onto the +1.7s target after LIGO\u2019s cyan chirp peak.`
            );
          } else {
            this.hud.setGuideBanner(
              "Tutorial 2/4",
              `Aligned! ${tapWord} "Lock Signal" to alert 70 optical telescopes toward galaxy ${ev.hostGalaxy}.`
            );
          }
        } else if (ev.requiresAmplitudeMatch) {
          if (coherence < ALIGN_THRESHOLD) {
            this.hud.setGuideBanner(
              "Signal Alignment",
              `${verb} the golden Fermi wave horizontally (time) & vertically (height) to match LIGO\u2019s chirp.`
            );
          } else {
            this.hud.setGuideBanner(
              "Signal Locked In",
              `Great match! ${tapWord} "Lock Signal" to pinpoint the host galaxy.`
            );
          }
        }
      } else if (this.phase === "calibrate_redshift") {
        if (this.levelIndex === 0) {
          if (coherence < ALIGN_THRESHOLD) {
            this.hud.setGuideBanner(
              "Tutorial 3/4",
              `${verb} the cyan spectral lines right onto the dark redshifted galaxy bands to measure speed.`
            );
          } else {
            this.hud.setGuideBanner(
              "Tutorial 4/4",
              `Spectrum matched! ${tapWord} "Measure Expansion" to trigger the Golden Kilonova!`
            );
          }
        } else {
          this.hud.setGuideBanner(
            "Redshift Lab",
            coherence < ALIGN_THRESHOLD ? `${verb} the cyan reference spectrum onto ${ev.hostGalaxy}\u2019s dark absorption bands.` : `Spectrum locked! ${tapWord} "Measure Expansion" to plot this Standard Siren.`
          );
        }
      }
    }
    handleLockAction() {
      if (this.screen !== "playing" || this.isRewinding || this.phase === "kilonova_burst") return;
      this.sound.unlockAndStartBgm();
      const ev = this.getCurrentEvent();
      const coherence = this.computeCoherence();
      if (coherence < ALIGN_THRESHOLD) {
        this.startCosmicRewind(ev);
        return;
      }
      if (this.phase === "align_wave") {
        this.waveAccuracyLocked = coherence;
        this.sound.playLockChime();
        this.spawnSparks(
          this.renderer.getLayout().scopeRect.x + this.renderer.getLayout().scopeRect.w * this.dragX,
          this.renderer.getLayout().scopeRect.y + this.renderer.getLayout().scopeRect.h * 0.5,
          24,
          "#48e5ff"
        );
        this.phase = "calibrate_redshift";
        this.redshiftSlider = 0.04;
        this.customHintText = null;
        this.updateGuideAndTelemetry();
        if (!this.seenConcepts.has("kilonova_redshift")) {
          this.triggerConcept("kilonova_redshift");
        }
      } else if (this.phase === "calibrate_redshift") {
        this.triggerKilonovaSuccess(ev, coherence);
      }
    }
    startCosmicRewind(ev) {
      this.isRewinding = true;
      this.rewindProgress = 0;
      this.sound.playRewindWhoosh();
      if (this.phase === "align_wave") {
        this.rewindFromX = this.dragX;
        this.rewindFromY = this.dragY;
        const dx = ev.targetTimeNorm - this.dragX;
        this.rewindToX = Math.max(0.12, Math.min(0.88, this.dragX - Math.sign(dx || 1) * 0.05));
        this.rewindToY = this.dragY;
        if (Math.abs(dx) > 0.06) {
          const dir = dx > 0 ? "RIGHT" : "LEFT";
          this.customHintText = `Gentle rewind! Slide the golden Fermi wave slightly ${dir} to align with the +${ev.gammaDelaySec.toFixed(1)}s target.`;
        } else if (ev.requiresAmplitudeMatch) {
          const targetY = 0.5 - (ev.targetAmpNorm - 0.5) * 0.65;
          const vDir = targetY < this.dragY ? "UP" : "DOWN";
          this.customHintText = `Time looks close! Now drag the golden wave slightly ${vDir} to match the chirp amplitude.`;
        } else {
          this.customHintText = `Almost there! Fine-tune the golden wave right onto the dashed target line.`;
        }
      } else {
        const targetNorm = Math.max(0.06, Math.min(0.94, (ev.redshiftZ - 4e-3) / 0.036));
        this.rewindFromZ = this.redshiftSlider;
        const dz = targetNorm - this.redshiftSlider;
        this.rewindToZ = Math.max(0.02, Math.min(0.95, this.redshiftSlider - Math.sign(dz || 1) * 0.05));
        const dir = dz > 0 ? "RIGHT (redder)" : "LEFT (bluer)";
        this.customHintText = `Gentle rewind! Slide the cyan spectral lines slightly ${dir} until they sit directly on the dark bands.`;
      }
      this.updateGuideAndTelemetry();
    }
    triggerKilonovaSuccess(ev, redshiftAccuracy) {
      this.phase = "kilonova_burst";
      this.kilonovaBurstProgress = 1e-3;
      this.kilonovaResultShown = false;
      this.sound.playKilonovaBurst();
      const combinedAccuracy = this.waveAccuracyLocked * 0.55 + redshiftAccuracy * 0.45;
      const measuredZ = this.computeCurrentRedshiftZ();
      const effectiveZ = ev.redshiftZ * 0.75 + measuredZ * 0.25;
      const velocityKmS = computeVelocityKmS(effectiveZ);
      const h0Measured = computeHubbleH0(velocityKmS, ev.distanceMpc);
      const pointsEarned = Math.round(600 + combinedAccuracy * 900);
      this.score += pointsEarned;
      if (this.score > this.saveData.highScore) {
        this.saveData.highScore = this.score;
      }
      const measurement = {
        eventId: ev.id,
        code: ev.code,
        distanceMpc: ev.distanceMpc,
        redshiftZ: effectiveZ,
        velocityKmS,
        h0Measured,
        waveAccuracy: this.waveAccuracyLocked,
        redshiftAccuracy,
        combinedAccuracy,
        pointsEarned
      };
      this.pendingMeasurement = measurement;
      this.measurements.push(measurement);
      this.hud.updateTopHud(ev, this.levelIndex, COSMIC_EVENTS.length, this.score, this.getAverageH0());
      this.hud.setGuideBanner("Kilonova Burst!", `Golden heavy elements forged in ${ev.hostGalaxy}! Calculating H\u2080...`);
      const { width, height } = this.renderer.getLayout();
      this.spawnSparks(width * 0.5, height * 0.46, 85, "#ffbe3b");
      this.spawnSparks(width * 0.5, height * 0.46, 35, "#48e5ff");
      this.persistProgress();
    }
    advanceEvent() {
      this.sound.playUiClick();
      if (this.levelIndex + 1 < COSMIC_EVENTS.length) {
        this.loadEvent(this.levelIndex + 1);
      } else {
        this.screen = "gameover";
        const avgH0 = this.getAverageH0() ?? 70;
        this.persistProgress();
        this.hud.showComplete(this.score, this.saveData.highScore, avgH0, this.measurements.length);
      }
    }
    spawnSparks(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 260;
        const maxLife = 0.65 + Math.random() * 0.95;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.8 + Math.random() * 3.4,
          alpha: 1,
          life: 0,
          maxLife,
          color
        });
      }
    }
    bindInputListeners() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("pointerdown", (e) => {
        this.sound.unlockAndStartBgm();
        if (e.pointerType === "touch") this.isTouchDevice = true;
        if (this.screen !== "playing" || this.hud.isModalOpen() || this.isRewinding || this.phase === "kilonova_burst") {
          return;
        }
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const scope = this.renderer.getLayout().scopeRect;
        if (px >= scope.x - 16 && px <= scope.x + scope.w + 16 && py >= scope.y - 16 && py <= scope.y + scope.h + 16) {
          this.isDragging = true;
          this.activePointerId = e.pointerId;
          this.canvas.classList.add("dragging");
          this.canvas.setPointerCapture?.(e.pointerId);
          this.updateDragFromPoint(px, py);
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.isDragging || this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
        const rect = this.canvas.getBoundingClientRect();
        this.updateDragFromPoint(e.clientX - rect.left, e.clientY - rect.top);
      });
      const endDrag = (e) => {
        if (!this.isDragging || this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
        this.isDragging = false;
        this.activePointerId = null;
        this.canvas.classList.remove("dragging");
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
      window.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (this.screen === "title") {
            e.preventDefault();
            this.startNewRun();
            return;
          }
          if (this.screen === "playing" && !this.hud.isModalOpen()) {
            e.preventDefault();
            this.handleLockAction();
            return;
          }
        }
        if (this.screen !== "playing" || this.hud.isModalOpen() || this.isRewinding || this.phase === "kilonova_burst") {
          return;
        }
        const step = e.shiftKey ? 8e-3 : 0.025;
        let moved = false;
        if (this.phase === "align_wave") {
          if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            this.dragX = Math.min(0.92, this.dragX + step);
            moved = true;
          } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            this.dragX = Math.max(0.08, this.dragX - step);
            moved = true;
          } else if ((e.key === "ArrowUp" || e.key === "w" || e.key === "W") && this.getCurrentEvent().requiresAmplitudeMatch) {
            this.dragY = Math.max(0.14, this.dragY - step);
            moved = true;
          } else if ((e.key === "ArrowDown" || e.key === "s" || e.key === "S") && this.getCurrentEvent().requiresAmplitudeMatch) {
            this.dragY = Math.min(0.86, this.dragY + step);
            moved = true;
          }
        } else if (this.phase === "calibrate_redshift") {
          if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            this.redshiftSlider = Math.min(0.98, this.redshiftSlider + step);
            moved = true;
          } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            this.redshiftSlider = Math.max(0, this.redshiftSlider - step);
            moved = true;
          }
        }
        if (moved) {
          e.preventDefault();
          this.sound.unlockAndStartBgm();
          const c = this.computeCoherence();
          this.sound.playDragResonance(c);
          this.updateGuideAndTelemetry();
        }
      });
    }
    updateDragFromPoint(px, py) {
      const scope = this.renderer.getLayout().scopeRect;
      const normX = Math.max(0.06, Math.min(0.94, (px - (scope.x + 16)) / Math.max(40, scope.w - 32)));
      const normY = Math.max(0.12, Math.min(0.88, (py - (scope.y + 30)) / Math.max(40, scope.h - 54)));
      if (this.phase === "align_wave") {
        this.dragX = normX;
        if (this.getCurrentEvent().requiresAmplitudeMatch) {
          this.dragY = normY;
        }
      } else if (this.phase === "calibrate_redshift") {
        const shift = (normX - 0.44) / 0.21;
        this.redshiftSlider = Math.max(0, Math.min(1, shift));
      }
      const coherence = this.computeCoherence();
      this.sound.playDragResonance(coherence);
      this.updateGuideAndTelemetry();
    }
    stepSimulation(dt) {
      if (this.paused) return;
      this.time += dt;
      if (this.isRewinding) {
        this.rewindProgress = Math.min(1, this.rewindProgress + dt / 0.72);
        const ease = 1 - Math.pow(1 - this.rewindProgress, 3);
        if (this.phase === "align_wave") {
          this.dragX = this.rewindFromX + (this.rewindToX - this.rewindFromX) * ease;
          this.dragY = this.rewindFromY + (this.rewindToY - this.rewindFromY) * ease;
        } else if (this.phase === "calibrate_redshift") {
          this.redshiftSlider = this.rewindFromZ + (this.rewindToZ - this.rewindFromZ) * ease;
        }
        if (this.rewindProgress >= 1) {
          this.isRewinding = false;
          this.rewindProgress = 0;
        }
        this.updateGuideAndTelemetry();
      }
      if (this.phase === "kilonova_burst" && this.kilonovaBurstProgress > 0) {
        this.kilonovaBurstProgress = Math.min(1, this.kilonovaBurstProgress + dt / 1.35);
        if (this.kilonovaBurstProgress >= 0.82 && !this.kilonovaResultShown && this.pendingMeasurement) {
          this.kilonovaResultShown = true;
          const ev = this.getCurrentEvent();
          const avgH0 = this.getAverageH0() ?? this.pendingMeasurement.h0Measured;
          const isFinal = this.levelIndex === COSMIC_EVENTS.length - 1;
          this.hud.showResult(ev, this.pendingMeasurement, avgH0, isFinal);
        }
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
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.alpha = 1 - p.life / p.maxLife;
      }
    }
    renderFrame() {
      const ev = this.getCurrentEvent();
      this.renderer.render({
        screen: this.screen,
        time: this.time,
        event: ev,
        phase: this.phase,
        dragX: this.dragX,
        dragY: this.dragY,
        redshiftSlider: this.redshiftSlider,
        coherence: this.computeCoherence(),
        isDragging: this.isDragging,
        isRewinding: this.isRewinding,
        rewindProgress: this.rewindProgress,
        kilonovaBurstProgress: this.kilonovaBurstProgress,
        showTutorialHint: this.levelIndex === 0,
        measurements: this.measurements,
        particles: this.particles
      });
    }
    loop = (nowMs) => {
      const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      this.stepSimulation(dt);
      this.renderFrame();
      this.rafId = requestAnimationFrame(this.loop);
    };
    getPublicState() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.saveData.highScore,
        lives: this.lives,
        level: this.levelIndex + 1,
        totalLevels: COSMIC_EVENTS.length,
        eventCode: this.getCurrentEvent().code,
        phase: this.phase,
        coherence: Math.round(this.computeCoherence() * 100) / 100,
        h0Estimate: this.getAverageH0() !== null ? Math.round(this.getAverageH0() * 10) / 10 : null,
        eventsCompleted: this.measurements.length,
        isRewinding: this.isRewinding,
        player: {
          dragX: Math.round(this.dragX * 1e3) / 1e3,
          dragY: Math.round(this.dragY * 1e3) / 1e3,
          redshiftSlider: Math.round(this.redshiftSlider * 1e3) / 1e3
        }
      };
    }
    registerWindowHandle() {
      const controller = this;
      const handle = {
        get state() {
          return controller.getPublicState();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            controller.stepSimulation(dt);
          }
          controller.renderFrame();
        },
        pause() {
          controller.paused = true;
        },
        resume() {
          controller.paused = false;
        },
        startNewRun() {
          controller.startNewRun();
        }
      };
      window.game = handle;
    }
    dispose() {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      if (this.unsubscribeAutoSave) this.unsubscribeAutoSave();
      this.sound.dispose();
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
    const canvas = document.getElementById("game-canvas");
    if (!canvas) {
      throw new Error("Missing #game-canvas element");
    }
    const controller = new GameController(canvas);
    await controller.init();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS9ldmVudHMudHMiLCAiLi4vc3JjL2RhdGEvY29uY2VwdHMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc291bmRFbmdpbmUudHMiLCAiLi4vc3JjL3JlbmRlci9vYnNlcnZhdG9yeVJlbmRlcmVyLnRzIiwgIi4uL3NyYy91aS9odWQudHMiLCAiLi4vc3JjL2dhbWUvY29udHJvbGxlci50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHsgQ29zbWljRXZlbnQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTUEVFRF9PRl9MSUdIVF9LTVMgPSAyOTk3OTIuNDU4O1xuXG4vKipcbiAqIEZpdmUgcHJvZ3Jlc3NpdmUgU3RhbmRhcmQgU2lyZW4gZXZlbnRzIHN0YXJ0aW5nIHdpdGggdGhlIHJlYWwgQXVndXN0IDE3LCAyMDE3XG4gKiBHVzE3MDgxNyBuZXV0cm9uIHN0YXIgbWVyZ2VyIGluIE5HQyA0OTkzIGFuZCBhZHZhbmNpbmcgaW50byBkZWVwZXIgc3BhY2UuXG4gKi9cbmV4cG9ydCBjb25zdCBDT1NNSUNfRVZFTlRTOiBDb3NtaWNFdmVudFtdID0gW1xuICB7XG4gICAgaWQ6ICdndzE3MDgxNycsXG4gICAgY29kZTogJ0dXMTcwODE3JyxcbiAgICB0aXRsZTogJ1RoZSBHb2xkZW4gS2lsb25vdmEnLFxuICAgIGhvc3RHYWxheHk6ICdOR0MgNDk5MycsXG4gICAgY29uc3RlbGxhdGlvbjogJ0h5ZHJhJyxcbiAgICBkYXRlTGFiZWw6ICdBdWcgMTcsIDIwMTcnLFxuICAgIGRpc3RhbmNlTXBjOiA0MC4wLFxuICAgIHJlZHNoaWZ0WjogMC4wMDk0LFxuICAgIGNoaXJwQW1wbGl0dWRlOiAwLjkyLFxuICAgIGdhbW1hRGVsYXlTZWM6IDEuNyxcbiAgICB0YXJnZXRUaW1lTm9ybTogMC42NCxcbiAgICB0YXJnZXRBbXBOb3JtOiAwLjUwLFxuICAgIHJlcXVpcmVzQW1wbGl0dWRlTWF0Y2g6IGZhbHNlLFxuICAgIG5vaXNlTGV2ZWw6IDAuMDMsXG4gICAgc2NpZW5jZU5vdGU6XG4gICAgICAnT24gQXVndXN0IDE3LCAyMDE3LCBMSUdPIGZlbHQgdHdvIG5ldXRyb24gc3RhcnMgY29sbGlkZSwgRmVybWkgY2F1Z2h0IGEgZ2FtbWEtcmF5IGJ1cnN0IDEuNyBzZWNvbmRzIGxhdGVyLCBhbmQgNzAgb3B0aWNhbCB0ZWxlc2NvcGVzIHNwb3R0ZWQgdGhlIGdvbGQtZm9yZ2luZyBraWxvbm92YSBpbiBnYWxheHkgTkdDIDQ5OTMhJyxcbiAgICBza3lQb3M6IHsgeDogMC41MiwgeTogMC41MiB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaXJlbl9jZW50YXVydXMnLFxuICAgIGNvZGU6ICdHVy0yMDI1QycsXG4gICAgdGl0bGU6ICdEaXN0YW50IFN0YW5kYXJkIFNpcmVuJyxcbiAgICBob3N0R2FsYXh5OiAnRVNPIDMyNS1HMDA0JyxcbiAgICBjb25zdGVsbGF0aW9uOiAnQ2VudGF1cnVzJyxcbiAgICBkYXRlTGFiZWw6ICdTaW0gRXZlbnQgIzInLFxuICAgIGRpc3RhbmNlTXBjOiA4Mi4wLFxuICAgIHJlZHNoaWZ0WjogMC4wMTkxLFxuICAgIGNoaXJwQW1wbGl0dWRlOiAwLjU2LFxuICAgIGdhbW1hRGVsYXlTZWM6IDEuNyxcbiAgICB0YXJnZXRUaW1lTm9ybTogMC42OCxcbiAgICB0YXJnZXRBbXBOb3JtOiAwLjM0LFxuICAgIHJlcXVpcmVzQW1wbGl0dWRlTWF0Y2g6IHRydWUsXG4gICAgbm9pc2VMZXZlbDogMC4wNixcbiAgICBpbnRyb0NvbmNlcHRJZDogJ3N0YW5kYXJkX3NpcmVuX2FtcGxpdHVkZScsXG4gICAgc2NpZW5jZU5vdGU6XG4gICAgICAnQmVjYXVzZSB0aGlzIG1lcmdlciBpcyB0d2ljZSBhcyBmYXIgYXdheSBhcyBHVzE3MDgxNywgaXRzIGdyYXZpdGF0aW9uYWwtd2F2ZSBjaGlycCBhcnJpdmVkIGhhbGYgYXMgbG91ZFx1MjAxNGxldHRpbmcgTElHTyBtZWFzdXJlIDgyIE1wYyBkaXJlY3RseSB3aXRob3V0IG5lZWRpbmcgQ2VwaGVpZCBzdGFycyBvciBzdXBlcm5vdmFlIScsXG4gICAgc2t5UG9zOiB7IHg6IDAuNjQsIHk6IDAuNDQgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2lyZW5fdmlyZ28nLFxuICAgIGNvZGU6ICdHVy0yMDI2VicsXG4gICAgdGl0bGU6ICdUaHJvdWdoIFNlaXNtaWMgTm9pc2UnLFxuICAgIGhvc3RHYWxheHk6ICdJQyA0Mjk2IFJpbScsXG4gICAgY29uc3RlbGxhdGlvbjogJ1ZpcmdvIE91dHNraXJ0cycsXG4gICAgZGF0ZUxhYmVsOiAnU2ltIEV2ZW50ICMzJyxcbiAgICBkaXN0YW5jZU1wYzogNjIuMCxcbiAgICByZWRzaGlmdFo6IDAuMDE0NSxcbiAgICBjaGlycEFtcGxpdHVkZTogMC42OCxcbiAgICBnYW1tYURlbGF5U2VjOiAxLjgsXG4gICAgdGFyZ2V0VGltZU5vcm06IDAuNjAsXG4gICAgdGFyZ2V0QW1wTm9ybTogMC40MixcbiAgICByZXF1aXJlc0FtcGxpdHVkZU1hdGNoOiB0cnVlLFxuICAgIG5vaXNlTGV2ZWw6IDAuMTYsXG4gICAgaW50cm9Db25jZXB0SWQ6ICdzZWlzbWljX25vaXNlJyxcbiAgICBzY2llbmNlTm90ZTpcbiAgICAgICdSZWFsIExJR08gbWlycm9ycyBmZWVsIHRpbnkgdmlicmF0aW9ucyBmcm9tIG9jZWFuIHdhdmVzIGFuZCB0cnVja3MgbWlsZXMgYXdheS4gTWF0Y2hpbmcgdGhlIGV4YWN0IHJpc2luZyBjaGlycCBzaGFwZSBwdWxscyB0aGUgY29zbWljIHNpcmVuIGNsZWFubHkgb3V0IG9mIEVhcnRoIG5vaXNlIScsXG4gICAgc2t5UG9zOiB7IHg6IDAuMzgsIHk6IDAuNDggfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2lyZW5fY29tYScsXG4gICAgY29kZTogJ0dXLTIwMjdGJyxcbiAgICB0aXRsZTogJ0RlZXAgRmlsYW1lbnQgTWVyZ2VyJyxcbiAgICBob3N0R2FsYXh5OiAnTkdDIDQ4ODkgRmllbGQnLFxuICAgIGNvbnN0ZWxsYXRpb246ICdDb21hIEZpbGFtZW50JyxcbiAgICBkYXRlTGFiZWw6ICdTaW0gRXZlbnQgIzQnLFxuICAgIGRpc3RhbmNlTXBjOiAxMTIuMCxcbiAgICByZWRzaGlmdFo6IDAuMDI2MixcbiAgICBjaGlycEFtcGxpdHVkZTogMC40NCxcbiAgICBnYW1tYURlbGF5U2VjOiAxLjYsXG4gICAgdGFyZ2V0VGltZU5vcm06IDAuNzEsXG4gICAgdGFyZ2V0QW1wTm9ybTogMC4yOCxcbiAgICByZXF1aXJlc0FtcGxpdHVkZU1hdGNoOiB0cnVlLFxuICAgIG5vaXNlTGV2ZWw6IDAuMjAsXG4gICAgaW50cm9Db25jZXB0SWQ6ICdkaXN0YW5jZV9sYWRkZXJfYnlwYXNzJyxcbiAgICBzY2llbmNlTm90ZTpcbiAgICAgICdFdmVyeSBuZXcgU3RhbmRhcmQgU2lyZW4gYWRkcyBhbm90aGVyIGluZGVwZW5kZW50IGFuY2hvciBwb2ludCB0byBvdXIgSHViYmxlIERpYWdyYW0sIHRpZ2h0ZW5pbmcgb3VyIG1lYXN1cmVtZW50IG9mIHRoZSB1bml2ZXJzZVx1MjAxOXMgZXhwYW5zaW9uIHJhdGUgSFx1MjA4MCEnLFxuICAgIHNreVBvczogeyB4OiAwLjcyLCB5OiAwLjU2IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NpcmVuX2h5ZHJhX2RlZXAnLFxuICAgIGNvZGU6ICdHVy0yMDI4SCcsXG4gICAgdGl0bGU6ICdDb3NtaWMgSG9yaXpvbiBTaXJlbicsXG4gICAgaG9zdEdhbGF4eTogJ0FiZWxsIDEwNjAgRGVlcCcsXG4gICAgY29uc3RlbGxhdGlvbjogJ0h5ZHJhIERlZXAgRmllbGQnLFxuICAgIGRhdGVMYWJlbDogJ1NpbSBFdmVudCAjNScsXG4gICAgZGlzdGFuY2VNcGM6IDE0NC4wLFxuICAgIHJlZHNoaWZ0WjogMC4wMzM2LFxuICAgIGNoaXJwQW1wbGl0dWRlOiAwLjM0LFxuICAgIGdhbW1hRGVsYXlTZWM6IDEuNyxcbiAgICB0YXJnZXRUaW1lTm9ybTogMC42NSxcbiAgICB0YXJnZXRBbXBOb3JtOiAwLjI0LFxuICAgIHJlcXVpcmVzQW1wbGl0dWRlTWF0Y2g6IHRydWUsXG4gICAgbm9pc2VMZXZlbDogMC4yNCxcbiAgICBzY2llbmNlTm90ZTpcbiAgICAgICdXaXRoIDUgbXVsdGktbWVzc2VuZ2VyIG5ldXRyb24gc3RhciBtZXJnZXJzIGNvcnJlbGF0ZWQgYWNyb3NzIDQ3MCBtaWxsaW9uIGxpZ2h0LXllYXJzLCB5b3VyIG9ic2VydmF0b3J5IGluZGVwZW5kZW50bHkgbWVhc3VyZWQgY29zbWljIGV4cGFuc2lvbiBhY3Jvc3MgdGhlIGxvY2FsIHVuaXZlcnNlIScsXG4gICAgc2t5UG9zOiB7IHg6IDAuNDYsIHk6IDAuNDIgfSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlVmVsb2NpdHlLbVMocmVkc2hpZnRaOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gcmVkc2hpZnRaICogU1BFRURfT0ZfTElHSFRfS01TO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUh1YmJsZUgwKHZlbG9jaXR5S21TOiBudW1iZXIsIGRpc3RhbmNlTXBjOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAoZGlzdGFuY2VNcGMgPD0gMCkgcmV0dXJuIDcwO1xuICByZXR1cm4gdmVsb2NpdHlLbVMgLyBkaXN0YW5jZU1wYztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG1wY1RvTWlsbGlvbkxpZ2h0WWVhcnMobXBjOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gbXBjICogMy4yNjE1Njtcbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0Q2FyZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQ0FSRFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgbXVsdGlfbWVzc2VuZ2VyOiB7XG4gICAgaWQ6ICdtdWx0aV9tZXNzZW5nZXInLFxuICAgIHRhZzogJ0NvcmUgQ29uY2VwdCcsXG4gICAgdGl0bGU6ICdNdWx0aS1NZXNzZW5nZXIgQXN0cm9ub215JyxcbiAgICBib2R5OlxuICAgICAgJ0ZvciBjZW50dXJpZXMsIGFzdHJvbm9tZXJzIGNvdWxkIG9ubHkgc3R1ZHkgc3BhY2UgdXNpbmcgbGlnaHQuIFRvZGF5LCB3ZSBjb21iaW5lIHR3byBjb3NtaWMgXCJtZXNzZW5nZXJzXCI6IHJpcHBsZXMgaW4gc3BhY2V0aW1lIChncmF2aXRhdGlvbmFsIHdhdmVzIGNhdWdodCBieSBMSUdPKSBhbmQgZmxhc2hlcyBvZiBsaWdodCAoZ2FtbWEgcmF5cyBjYXVnaHQgYnkgRmVybWkgYW5kIHZpc2libGUgbGlnaHQgY2F1Z2h0IGJ5IG9wdGljYWwgdGVsZXNjb3BlcykuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1RoaW5rIG9mIGl0IGxpa2Ugd2F0Y2hpbmcgZmlyZXdvcmtzOiB5b3UgYm90aCBTRUUgdGhlIGdvbGRlbiBmbGFzaCBhbmQgSEVBUiB0aGUgYm9vbWluZyBzaG9ja3dhdmUuIENvbWJpbmluZyBib3RoIHRlbGxzIHlvdSBmYXIgbW9yZSB0aGFuIGVpdGhlciBvbmUgYWxvbmUhJyxcbiAgfSxcbiAgZ3dfY2hpcnBfZ3JiOiB7XG4gICAgaWQ6ICdnd19jaGlycF9ncmInLFxuICAgIHRhZzogJ1NpZ25hbCBMYWInLFxuICAgIHRpdGxlOiAnR3Jhdml0YXRpb25hbC1XYXZlIENoaXJwICYgR2FtbWEtUmF5IEJ1cnN0JyxcbiAgICBib2R5OlxuICAgICAgJ0FzIHR3byBzdXBlci1kZW5zZSBuZXV0cm9uIHN0YXJzIHNwaXJhbCBjbG9zZXIsIHRoZXkgb3JiaXQgZmFzdGVyIGFuZCBmYXN0ZXIsIGNyZWF0aW5nIGEgcmlzaW5nLXBpdGNoIHJpcHBsZSBjYWxsZWQgYSBcImNoaXJwLlwiIEFib3V0IDEuNyBzZWNvbmRzIGFmdGVyIHRoZXkgY29sbGlkZSwgYSBmb2N1c2VkIGpldCBvZiBoaWdoLWVuZXJneSBnYW1tYSByYXlzIGZsYXNoZXMgYWNyb3NzIHNwYWNlLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdTcGluIGEgY29pbiBvbiBhIHRhYmxlIGFuZCBsaXN0ZW46IGFzIGl0IHNwaXJhbHMgZG93biwgdGhlIGh1bSByaXNlcyBpbiBwaXRjaCByaWdodCBiZWZvcmUgaXQgbGFuZHNcdTIwMTRqdXN0IGxpa2UgYSBuZXV0cm9uIHN0YXIgY2hpcnAhJyxcbiAgfSxcbiAga2lsb25vdmFfcmVkc2hpZnQ6IHtcbiAgICBpZDogJ2tpbG9ub3ZhX3JlZHNoaWZ0JyxcbiAgICB0YWc6ICdPcHRpY2FsIFRlbGVzY29wZXMnLFxuICAgIHRpdGxlOiAnR29sZGVuIEtpbG9ub3ZhICYgSG9zdC1HYWxheHkgUmVkc2hpZnQnLFxuICAgIGJvZHk6XG4gICAgICAnVGhlIGNvbGxpc2lvbiBibGFzdHMgb3V0IHJhZGlvYWN0aXZlIGhlYXZ5IGVsZW1lbnRzXHUyMDE0Zm9yZ2luZyByZWFsIGdvbGQgYW5kIHBsYXRpbnVtXHUyMDE0aW4gYSBnbG93aW5nIGV4cGxvc2lvbiBjYWxsZWQgYSBLaWxvbm92YS4gV2hlbiBvcHRpY2FsIHRlbGVzY29wZXMgc3BsaXQgdGhlIGhvc3QgZ2FsYXh5XHUyMDE5cyBsaWdodCBpbnRvIGEgcmFpbmJvdyBzcGVjdHJ1bSwgY29zbWljIGV4cGFuc2lvbiBzdHJldGNoZXMgdGhlIGNvbG9ycyB0b3dhcmQgcmVkIChSZWRzaGlmdCwgeikuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1JlZHNoaWZ0IGlzIHRoZSBsaWdodCB2ZXJzaW9uIG9mIGEgcmFjZWNhclx1MjAxOXMgcGl0Y2ggZHJvcHBpbmcgYXMgaXQgem9vbXMgYXdheTogdGhlIGZhc3RlciBhIGdhbGF4eSBtb3ZlcyBhd2F5IGZyb20gdXMsIHRoZSBmdXJ0aGVyIGl0cyBzcGVjdHJhbCBsaW5lcyBzaGlmdCB0byB0aGUgcmlnaHQgKHJlZCkhJyxcbiAgfSxcbiAgc3RhbmRhcmRfc2lyZW5fYW1wbGl0dWRlOiB7XG4gICAgaWQ6ICdzdGFuZGFyZF9zaXJlbl9hbXBsaXR1ZGUnLFxuICAgIHRhZzogJ1N0YW5kYXJkIFNpcmVucycsXG4gICAgdGl0bGU6ICdDaGlycCBBbXBsaXR1ZGUgUmV2ZWFscyBUcnVlIERpc3RhbmNlJyxcbiAgICBib2R5OlxuICAgICAgJ0dlbmVyYWwgUmVsYXRpdml0eSB0ZWxscyB1cyBleGFjdGx5IGhvdyBzdHJvbmcgYSBuZXV0cm9uIHN0YXIgbWVyZ2VyXHUyMDE5cyBncmF2aXRhdGlvbmFsIHdhdmUgaXMgYXQgaXRzIHNvdXJjZS4gQnkgbWVhc3VyaW5nIGhvdyB0YWxsIChsb3VkKSB0aGUgd2F2ZSBpcyB3aGVuIGl0IHJlYWNoZXMgRWFydGgsIExJR08gY2FsY3VsYXRlcyB0aGUgZXhhY3QgZGlzdGFuY2UgaW4gTWVnYXBhcnNlY3MgKE1wYykuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0p1c3QgbGlrZSB5b3UgY2FuIHRlbGwgaG93IGZhciBhd2F5IGFuIGFtYnVsYW5jZSBpcyBieSBob3cgcXVpZXQgaXRzIHNpcmVuIHNvdW5kcywgYSBzaG9ydGVyIGNoaXJwIHdhdmUgbWVhbnMgYSBmYXJ0aGVyIG1lcmdlclx1MjAxNHRoYXQgaXMgd2h5IGFzdHJvbm9tZXJzIGNhbGwgdGhlbSBcIlN0YW5kYXJkIFNpcmVuc1wiIScsXG4gIH0sXG4gIHNlaXNtaWNfbm9pc2U6IHtcbiAgICBpZDogJ3NlaXNtaWNfbm9pc2UnLFxuICAgIHRhZzogJ09ic2VydmF0b3J5IFRlY2gnLFxuICAgIHRpdGxlOiAnRmlsdGVyaW5nIEVhcnRoXHUyMDE5cyBTZWlzbWljIE5vaXNlJyxcbiAgICBib2R5OlxuICAgICAgJ0xJR09cdTIwMTlzIGxhc2VyIG1pcnJvcnMgYXJlIHNvIHNlbnNpdGl2ZSB0aGV5IGNhbiBkZXRlY3QgYSBzaGlmdCBzbWFsbGVyIHRoYW4gMS8xMCwwMDB0aCB0aGUgd2lkdGggb2YgYSBwcm90b24hIFRoYXQgbWVhbnMgb2NlYW4gd2F2ZXMsIHdpbmQsIGFuZCBkaXN0YW50IHRyYWZmaWMgY3JlYXRlIGJhY2tncm91bmQgZnV6eiBvbiB0aGUgb3NjaWxsb3Njb3BlLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdGaW5kaW5nIGEgZmFpbnQgY2hpcnAgaW4gc2Vpc21pYyBub2lzZSBpcyBsaWtlIHJlY29nbml6aW5nIHlvdXIgZmF2b3JpdGUgbWVsb2R5IGluIGEgYnVzeSBjYWZldGVyaWFcdTIwMTRmb2N1cyBvbiB0aGUgcmlzaW5nIHJoeXRobSEnLFxuICB9LFxuICBkaXN0YW5jZV9sYWRkZXJfYnlwYXNzOiB7XG4gICAgaWQ6ICdkaXN0YW5jZV9sYWRkZXJfYnlwYXNzJyxcbiAgICB0YWc6ICdDb3NtaWMgRXhwYW5zaW9uJyxcbiAgICB0aXRsZTogJ01lYXN1cmluZyBIXHUyMDgwIFdpdGhvdXQgdGhlIERpc3RhbmNlIExhZGRlcicsXG4gICAgYm9keTpcbiAgICAgICdUcmFkaXRpb25hbCBhc3Ryb25vbXkgc3RhY2tzIHRyaWNreSBzdGVwLWJ5LXN0ZXAgZGlzdGFuY2UgZXN0aW1hdGVzICh0aGUgQ29zbWljIERpc3RhbmNlIExhZGRlcikuIFN0YW5kYXJkIFNpcmVucyBza2lwIHRoZSBlbnRpcmUgbGFkZGVyOiBkaXZpZGUgdGhlIGdhbGF4eVx1MjAxOXMgcmVjZXNzaW9uIHNwZWVkIChmcm9tIFJlZHNoaWZ0KSBieSBMSUdPXHUyMDE5cyBkaXJlY3QgZGlzdGFuY2UgdG8gZ2V0IHRoZSBIdWJibGUgQ29uc3RhbnQgKEhcdTIwODApIScsXG4gICAgYW5hbG9neTpcbiAgICAgICdJbnN0ZWFkIG9mIG1lYXN1cmluZyBhIGZvb3RiYWxsIGZpZWxkIGJ5IGxheWluZyBkb3duIDEwMCBydWxlcnMgZW5kLXRvLWVuZCwgYSBTdGFuZGFyZCBTaXJlbiBnaXZlcyB5b3UgYSBkaXJlY3QgbGFzZXIgcmFuZ2VmaW5kZXIgcmVhZGluZyBpbiBvbmUgc3RlcC4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfT1JERVI6IHN0cmluZ1tdID0gW1xuICAnbXVsdGlfbWVzc2VuZ2VyJyxcbiAgJ2d3X2NoaXJwX2dyYicsXG4gICdraWxvbm92YV9yZWRzaGlmdCcsXG4gICdzdGFuZGFyZF9zaXJlbl9hbXBsaXR1ZGUnLFxuICAnc2Vpc21pY19ub2lzZScsXG4gICdkaXN0YW5jZV9sYWRkZXJfYnlwYXNzJyxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgU291bmRFbmdpbmUge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3REcmFnVG9uZUF0ID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb3NtaWNfc2lyZW5fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9jb3NtaWNfb2JzZXJ2YXRvcnlfYmdtLm1wMycsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gcmVzLmxvYWRlZC5pbmNsdWRlcygnYmdtJyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDUwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwcml2YXRlIGdldFNmeEJ1cygpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBidXM6IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBidXMgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJ1cyB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBidXMgfTtcbiAgfVxuXG4gIHBsYXlVaUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZ2V0U2Z4QnVzKCk7XG4gICAgaWYgKCFvdXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgYnVzIH0gPSBvdXQ7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDkyMCwgbm93ICsgMC4wNTUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgbm93ICsgMC4wMDgpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA3NSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wOCk7XG4gIH1cblxuICAvKipcbiAgICogU3VidGxlIGdyYXZpdGF0aW9uYWwtd2F2ZSBjaGlycCB0b25lIHRoYXQgcmlzZXMgaW4gcGl0Y2ggYXMgYWxpZ25tZW50XG4gICAqIGNvaGVyZW5jZSBpbmNyZWFzZXMgd2hpbGUgdGhlIHBsYXllciBkcmFncy5cbiAgICovXG4gIHBsYXlEcmFnUmVzb25hbmNlKGNvaGVyZW5jZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgbm93TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3REcmFnVG9uZUF0IDwgMTEwKSByZXR1cm47XG4gICAgdGhpcy5sYXN0RHJhZ1RvbmVBdCA9IG5vd01zO1xuXG4gICAgY29uc3Qgb3V0ID0gdGhpcy5nZXRTZnhCdXMoKTtcbiAgICBpZiAoIW91dCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBidXMgfSA9IG91dDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBiYXNlRnJlcSA9IDE4MCArIGNvaGVyZW5jZSAqIDUyMDtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gY29oZXJlbmNlID4gMC44ID8gJ3RyaWFuZ2xlJyA6ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGJhc2VGcmVxICogMC45Miwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoYmFzZUZyZXEgKiAxLjE0LCBub3cgKyAwLjA5KTtcblxuICAgIGNvbnN0IHZvbCA9IDAuMDQgKyBjb2hlcmVuY2UgKiAwLjA5O1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodm9sLCBub3cgKyAwLjAxNSk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTEpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4xMik7XG4gIH1cblxuICAvKipcbiAgICogQXV0aGVudGljIHNob3J0IHJpc2luZyBMSUdPIGNoaXJwICsgaGFybW9uaWMgY2hpbWUgb24gc2lnbmFsIGxvY2suXG4gICAqL1xuICBwbGF5TG9ja0NoaW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZ2V0U2Z4QnVzKCk7XG4gICAgaWYgKCFvdXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgYnVzIH0gPSBvdXQ7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gUmlzaW5nIGNoaXJwIHN3ZWVwXG4gICAgY29uc3QgY2hpcnAgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGNoaXJwR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgY2hpcnAudHlwZSA9ICdzaW5lJztcbiAgICBjaGlycC5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTYwLCBub3cpO1xuICAgIGNoaXJwLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDc2MCwgbm93ICsgMC4yNCk7XG4gICAgY2hpcnBHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgY2hpcnBHYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xOCwgbm93ICsgMC4wOCk7XG4gICAgY2hpcnBHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yOCk7XG4gICAgY2hpcnAuY29ubmVjdChjaGlycEdhaW4pO1xuICAgIGNoaXJwR2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgY2hpcnAuc3RhcnQobm93KTtcbiAgICBjaGlycC5zdG9wKG5vdyArIDAuMyk7XG5cbiAgICAvLyBCcmlnaHQgY29uZmlybWF0aW9uIHRyaWFkXG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0ID0gbm93ICsgMC4xMiArIGkgKiAwLjA1NTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTMsIHQgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC40NSk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNDgpO1xuICAgIH0pO1xuICB9XG5cbiAgLyoqXG4gICAqIEdlbnRsZSBjb3NtaWMgcmV3aW5kIHdob29zaCB3aGVuIG1pc2FsaWduZWQuXG4gICAqL1xuICBwbGF5UmV3aW5kV2hvb3NoKCk6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRoaXMuZ2V0U2Z4QnVzKCk7XG4gICAgaWYgKCFvdXQpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgYnVzIH0gPSBvdXQ7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBvc2MyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcblxuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0ODAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE3NSwgbm93ICsgMC40Mik7XG4gICAgb3NjMi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNzIwLCBub3cpO1xuICAgIG9zYzIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjYwLCBub3cgKyAwLjQyKTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNSwgbm93ICsgMC4wNyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuNDYpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgb3NjMi5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYzIuc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjQ4KTtcbiAgICBvc2MyLnN0b3Aobm93ICsgMC40OCk7XG4gIH1cblxuICAvKipcbiAgICogQnJpbGxpYW50IGdvbGRlbiBraWxvbm92YSBidXJzdDogc2hpbW1lcmluZyBoYXJtb25pYyBzd2VsbCArIGNvc21pYyB3YXJtdGguXG4gICAqL1xuICBwbGF5S2lsb25vdmFCdXJzdCgpOiB2b2lkIHtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmdldFNmeEJ1cygpO1xuICAgIGlmICghb3V0KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGJ1cyB9ID0gb3V0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFdhcm0gc3ViLWJhc3MgYmxvb21cbiAgICBjb25zdCBzdWIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IHN1YkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHN1Yi50eXBlID0gJ3NpbmUnO1xuICAgIHN1Yi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTEwLCBub3cpO1xuICAgIHN1Yi5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg1NSwgbm93ICsgMC44NSk7XG4gICAgc3ViR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIHN1YkdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjI0LCBub3cgKyAwLjA1KTtcbiAgICBzdWJHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC45NSk7XG4gICAgc3ViLmNvbm5lY3Qoc3ViR2Fpbik7XG4gICAgc3ViR2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgc3ViLnN0YXJ0KG5vdyk7XG4gICAgc3ViLnN0b3Aobm93ICsgMS4wKTtcblxuICAgIC8vIFJhZGlhbnQgZ29sZGVuIG1ham9yLTl0aCBzaGltbWVyXG4gICAgY29uc3QgY2hvcmQgPSBbMjYxLjYzLCAzOTIuMCwgNDkzLjg4LCA1ODcuMzMsIDc4My45OSwgMTE3NC42Nl07XG4gICAgY2hvcmQuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCBzdGFydCA9IG5vdyArIGlkeCAqIDAuMDQ1O1xuICAgICAgb3NjLnR5cGUgPSBpZHggJSAyID09PSAwID8gJ3RyaWFuZ2xlJyA6ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3RhcnQpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShmcmVxICogMS4wMDgsIHN0YXJ0ICsgMS4xKTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTEsIHN0YXJ0ICsgMC4wOCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQgKyAxLjI1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgICAgb3NjLnN0b3Aoc3RhcnQgKyAxLjMpO1xuICAgIH0pO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENvc21pY0V2ZW50LCBFdmVudE1lYXN1cmVtZW50LCBNaXNzaW9uUGhhc2UsIFNjcmVlblN0YXRlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgY29tcHV0ZVZlbG9jaXR5S21TIH0gZnJvbSAnLi4vZGF0YS9ldmVudHMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgT2JzZXJ2YXRvcnlMYXlvdXQge1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbiAgaXNDb21wYWN0OiBib29sZWFuO1xuICBza3lSZWN0OiBSZWN0O1xuICBodWJibGVSZWN0OiBSZWN0IHwgbnVsbDtcbiAgc2NvcGVSZWN0OiBSZWN0O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEtpbG9ub3ZhUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJBc3NldHMge1xuICBiZ1NwYWNlOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbiAga2lsb25vdmE6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsO1xuICBuZXV0cm9uU3RhcnM6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsO1xuICBob3N0R2FsYXh5OiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJTdGF0ZSB7XG4gIHNjcmVlbjogU2NyZWVuU3RhdGU7XG4gIHRpbWU6IG51bWJlcjtcbiAgZXZlbnQ6IENvc21pY0V2ZW50O1xuICBwaGFzZTogTWlzc2lvblBoYXNlO1xuICBkcmFnWDogbnVtYmVyOyAvLyAwLi4xIGluc2lkZSBzY29wZVJlY3RcbiAgZHJhZ1k6IG51bWJlcjsgLy8gMC4uMSBpbnNpZGUgc2NvcGVSZWN0ICgwLjUgPSBjZW50ZXIpXG4gIHJlZHNoaWZ0U2xpZGVyOiBudW1iZXI7IC8vIDAuLjEgbm9ybWFsaXplZCByZWRzaGlmdCBvZmZzZXRcbiAgY29oZXJlbmNlOiBudW1iZXI7IC8vIDAuLjFcbiAgaXNEcmFnZ2luZzogYm9vbGVhbjtcbiAgaXNSZXdpbmRpbmc6IGJvb2xlYW47XG4gIHJld2luZFByb2dyZXNzOiBudW1iZXI7IC8vIDAuLjFcbiAga2lsb25vdmFCdXJzdFByb2dyZXNzOiBudW1iZXI7IC8vIDAuLjFcbiAgc2hvd1R1dG9yaWFsSGludDogYm9vbGVhbjtcbiAgbWVhc3VyZW1lbnRzOiBFdmVudE1lYXN1cmVtZW50W107XG4gIHBhcnRpY2xlczogS2lsb25vdmFQYXJ0aWNsZVtdO1xufVxuXG5leHBvcnQgY2xhc3MgT2JzZXJ2YXRvcnlSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBhc3NldHM6IFJlbmRlckFzc2V0cyA9IHtcbiAgICBiZ1NwYWNlOiBudWxsLFxuICAgIGtpbG9ub3ZhOiBudWxsLFxuICAgIG5ldXRyb25TdGFyczogbnVsbCxcbiAgICBob3N0R2FsYXh5OiBudWxsLFxuICB9O1xuICBwcml2YXRlIGxheW91dDogT2JzZXJ2YXRvcnlMYXlvdXQ7XG4gIHByaXZhdGUgZHByID0gMTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgcmVuZGVyaW5nIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5sYXlvdXQgPSB0aGlzLmNvbXB1dGVMYXlvdXQod2luZG93LmlubmVyV2lkdGgsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIGFzeW5jIGxvYWRBc3NldHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgbG9hZEltZyA9IChzcmM6IHN0cmluZyk6IFByb21pc2U8SFRNTEltYWdlRWxlbWVudCB8IG51bGw+ID0+XG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgICAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICAgICAgaW1nLm9ubG9hZCA9ICgpID0+IHJlc29sdmUoaW1nKTtcbiAgICAgICAgaW1nLm9uZXJyb3IgPSAoKSA9PiByZXNvbHZlKG51bGwpO1xuICAgICAgICBpbWcuc3JjID0gc3JjO1xuICAgICAgfSk7XG5cbiAgICBjb25zdCBbYmdTcGFjZSwga2lsb25vdmEsIG5ldXRyb25TdGFycywgaG9zdEdhbGF4eV0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBsb2FkSW1nKCdhc3NldHMvYmFja2dyb3VuZHMvc3BhY2Vfb2JzZXJ2YXRvcnlfYmcucG5nJyksXG4gICAgICBsb2FkSW1nKCdhc3NldHMvc3ByaXRlcy9raWxvbm92YV9idXJzdC5wbmcnKSxcbiAgICAgIGxvYWRJbWcoJ2Fzc2V0cy9zcHJpdGVzL25ldXRyb25fc3RhcnNfcGFpci5wbmcnKSxcbiAgICAgIGxvYWRJbWcoJ2Fzc2V0cy9zcHJpdGVzL2hvc3RfZ2FsYXh5LnBuZycpLFxuICAgIF0pO1xuXG4gICAgdGhpcy5hc3NldHMgPSB7IGJnU3BhY2UsIGtpbG9ub3ZhLCBuZXV0cm9uU3RhcnMsIGhvc3RHYWxheHkgfTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDMwMCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQoaCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmxheW91dCA9IHRoaXMuY29tcHV0ZUxheW91dCh3LCBoKTtcbiAgfVxuXG4gIGdldExheW91dCgpOiBPYnNlcnZhdG9yeUxheW91dCB7XG4gICAgcmV0dXJuIHRoaXMubGF5b3V0O1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogT2JzZXJ2YXRvcnlMYXlvdXQge1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IHdpZHRoIDwgNzIwIHx8IGhlaWdodCA8IDQ4MDtcbiAgICBjb25zdCBwYWRYID0gaXNDb21wYWN0ID8gMTAgOiAxODtcblxuICAgIGxldCB0b3BTYWZlID0gaXNDb21wYWN0ID8gMTA2IDogMTI0O1xuICAgIGxldCBib3R0b21TYWZlID0gaXNDb21wYWN0ID8gODIgOiA4ODtcblxuICAgIGNvbnN0IGd1aWRlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VpZGUtYmFubmVyJyk7XG4gICAgY29uc3QgdG9wRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpO1xuICAgIGNvbnN0IGJvdHRvbUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ib3R0b20nKTtcblxuICAgIGlmIChndWlkZUVsICYmICFndWlkZUVsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIGNvbnN0IHIgPSBndWlkZUVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHIuYm90dG9tID4gMCkgdG9wU2FmZSA9IE1hdGgubWF4KHRvcFNhZmUsIE1hdGguY2VpbChyLmJvdHRvbSArIDgpKTtcbiAgICB9IGVsc2UgaWYgKHRvcEVsICYmICF0b3BFbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICBjb25zdCByID0gdG9wRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoci5ib3R0b20gPiAwKSB0b3BTYWZlID0gTWF0aC5tYXgodG9wU2FmZSwgTWF0aC5jZWlsKHIuYm90dG9tICsgOCkpO1xuICAgIH1cblxuICAgIGlmIChib3R0b21FbCAmJiAhYm90dG9tRWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgY29uc3QgciA9IGJvdHRvbUVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHIudG9wID4gMCkgYm90dG9tU2FmZSA9IE1hdGgubWF4KGJvdHRvbVNhZmUsIE1hdGguY2VpbChoZWlnaHQgLSByLnRvcCArIDgpKTtcbiAgICB9XG5cbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNTAsIGhlaWdodCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICBjb25zdCBhdmFpbFcgPSB3aWR0aCAtIHBhZFggKiAyO1xuICAgIGNvbnN0IGdhcCA9IGlzQ29tcGFjdCA/IDggOiAxNDtcblxuICAgIGNvbnN0IHRvcFJvd0ggPSBNYXRoLm1heCg2NiwgTWF0aC5taW4oYXZhaWxIICogMC40MCwgaXNDb21wYWN0ID8gMTQ1IDogMjQ1KSk7XG4gICAgY29uc3Qgc2NvcGVIID0gTWF0aC5tYXgoMTA0LCBhdmFpbEggLSB0b3BSb3dIIC0gZ2FwKTtcblxuICAgIGNvbnN0IHNob3dIdWJibGVTaWRlID0gd2lkdGggPj0gNzYwICYmIGhlaWdodCA+PSA0NjA7XG4gICAgY29uc3Qgc2t5VyA9IHNob3dIdWJibGVTaWRlID8gTWF0aC5mbG9vcihhdmFpbFcgKiAwLjYxKSA6IGF2YWlsVztcbiAgICBjb25zdCBodWJibGVXID0gc2hvd0h1YmJsZVNpZGUgPyBhdmFpbFcgLSBza3lXIC0gZ2FwIDogMDtcblxuICAgIHJldHVybiB7XG4gICAgICB3aWR0aCxcbiAgICAgIGhlaWdodCxcbiAgICAgIGlzQ29tcGFjdCxcbiAgICAgIHNreVJlY3Q6IHsgeDogcGFkWCwgeTogdG9wU2FmZSwgdzogc2t5VywgaDogdG9wUm93SCB9LFxuICAgICAgaHViYmxlUmVjdDogc2hvd0h1YmJsZVNpZGVcbiAgICAgICAgPyB7IHg6IHBhZFggKyBza3lXICsgZ2FwLCB5OiB0b3BTYWZlLCB3OiBodWJibGVXLCBoOiB0b3BSb3dIIH1cbiAgICAgICAgOiBudWxsLFxuICAgICAgc2NvcGVSZWN0OiB7IHg6IHBhZFgsIHk6IHRvcFNhZmUgKyB0b3BSb3dIICsgZ2FwLCB3OiBhdmFpbFcsIGg6IHNjb3BlSCB9LFxuICAgIH07XG4gIH1cblxuICByZW5kZXIoc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSB0aGlzLmxheW91dDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gMS4gRGVlcCBzcGFjZSBvYnNlcnZhdG9yeSBiYWNrZHJvcFxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKGN0eCwgd2lkdGgsIGhlaWdodCwgc3RhdGUudGltZSk7XG5cbiAgICAvLyBJZiBvbiB0aXRsZSBzY3JlZW4sIGRyYXcgYSBsdW1pbm91cyBsaXZlIHByZXZpZXcgb2YgbmV1dHJvbiBzdGFycyArIHdhdmVzXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kcmF3VGl0bGVMaXZlQmFja2Ryb3AoY3R4LCB3aWR0aCwgaGVpZ2h0LCBzdGF0ZS50aW1lKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gU2t5IEFsZXJ0IFZpZXdwb3J0IChMSUdPIHNreSBsb2NhbGl6YXRpb24gKyBuZXV0cm9uIHN0YXJzICsgaG9zdCBnYWxheHkpXG4gICAgdGhpcy5kcmF3U2t5QWxlcnRQYW5lbChjdHgsIHRoaXMubGF5b3V0LnNreVJlY3QsIHN0YXRlKTtcblxuICAgIC8vIDMuIExpdmUgSHViYmxlIEV4cGFuc2lvbiBHcmFwaCAob24gd2lkZSBzY3JlZW5zKVxuICAgIGlmICh0aGlzLmxheW91dC5odWJibGVSZWN0KSB7XG4gICAgICB0aGlzLmRyYXdIdWJibGVQYW5lbChjdHgsIHRoaXMubGF5b3V0Lmh1YmJsZVJlY3QsIHN0YXRlKTtcbiAgICB9XG5cbiAgICAvLyA0LiBNYWluIE9wdGljcyBPc2NpbGxvc2NvcGUgb3IgT3B0aWNhbCBTcGVjdHJvbWV0ZXJcbiAgICBpZiAoc3RhdGUucGhhc2UgPT09ICdhbGlnbl93YXZlJykge1xuICAgICAgdGhpcy5kcmF3T3NjaWxsb3Njb3BlUGFuZWwoY3R4LCB0aGlzLmxheW91dC5zY29wZVJlY3QsIHN0YXRlKTtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnBoYXNlID09PSAnY2FsaWJyYXRlX3JlZHNoaWZ0Jykge1xuICAgICAgdGhpcy5kcmF3U3BlY3Ryb21ldGVyUGFuZWwoY3R4LCB0aGlzLmxheW91dC5zY29wZVJlY3QsIHN0YXRlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRHVyaW5nIGtpbG9ub3ZhIGJ1cnN0LCBrZWVwIG9zY2lsbG9zY29wZSBnbG93aW5nIGdvbGRlbiBiZW5lYXRoXG4gICAgICB0aGlzLmRyYXdPc2NpbGxvc2NvcGVQYW5lbChjdHgsIHRoaXMubGF5b3V0LnNjb3BlUmVjdCwgc3RhdGUpO1xuICAgIH1cblxuICAgIC8vIDUuIEdlbnRsZSBDb3NtaWMgUmV3aW5kIFN3ZWVwIFZGWFxuICAgIGlmIChzdGF0ZS5pc1Jld2luZGluZykge1xuICAgICAgdGhpcy5kcmF3UmV3aW5kU3dlZXAoY3R4LCB0aGlzLmxheW91dC5zY29wZVJlY3QsIHN0YXRlLnJld2luZFByb2dyZXNzKTtcbiAgICB9XG5cbiAgICAvLyA2LiBHb2xkZW4gS2lsb25vdmEgQnVyc3QgQ2VsZWJyYXRpb25cbiAgICBpZiAoc3RhdGUua2lsb25vdmFCdXJzdFByb2dyZXNzID4gMCkge1xuICAgICAgdGhpcy5kcmF3S2lsb25vdmFDZWxlYnJhdGlvbihjdHgsIHdpZHRoLCBoZWlnaHQsIHN0YXRlLmtpbG9ub3ZhQnVyc3RQcm9ncmVzcywgc3RhdGUudGltZSk7XG4gICAgfVxuXG4gICAgLy8gNy4gUGFydGljbGVzIChzcGFya3MsIGdvbGRlbiBlamVjdGEsIGFsaWdubWVudCBnbGludHMpXG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCwgc3RhdGUucGFydGljbGVzKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZHJvcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA2MDkxNic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgaWYgKHRoaXMuYXNzZXRzLmJnU3BhY2UpIHtcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuYXNzZXRzLmJnU3BhY2U7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHcgLyBpbWcud2lkdGgsIGggLyBpbWcuaGVpZ2h0KTtcbiAgICAgIGNvbnN0IGR3ID0gaW1nLndpZHRoICogc2NhbGU7XG4gICAgICBjb25zdCBkaCA9IGltZy5oZWlnaHQgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGR4ID0gKHcgLSBkdykgKiAwLjU7XG4gICAgICBjb25zdCBkeSA9IChoIC0gZGgpICogMC41O1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC44ODtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCBkeCwgZHksIGR3LCBkaCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBhbmltYXRlZCBzdGFybGlnaHQgdHdpbmtsZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICBjb25zdCBzeCA9ICgoaSAqIDE5Ny4zKSAlIDEpICogdztcbiAgICAgIGNvbnN0IHN5ID0gKChpICogMzExLjcpICUgMSkgKiBoO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjM1ICsgMC42NSAqIE1hdGguc2luKHRpbWUgKiAxLjQgKyBpICogMi4xKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpICUgMyA9PT0gMCA/IGByZ2JhKDcyLDIyOSwyNTUsJHtwdWxzZSAqIDAuNn0pYCA6IGByZ2JhKDI1NSwyMjAsMTUwLCR7cHVsc2UgKiAwLjV9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHN4LCBzeSwgaSAlIDUgPT09IDAgPyAxLjggOiAxLjEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaXRsZUxpdmVCYWNrZHJvcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIEdsb3dpbmcgYW5pbWF0ZWQgbmV1dHJvbiBzdGFyIHBhaXIgJiBnb2xkZW4ga2lsb25vdmEgYXVyYSBiZWhpbmQgdGl0bGUgY2FyZFxuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGggKiAwLjQ1O1xuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHcsIGgpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NjcmVlbic7XG5cbiAgICBpZiAodGhpcy5hc3NldHMubmV1dHJvblN0YXJzKSB7XG4gICAgICBjb25zdCBzaXplID0gbWluRGltICogMC42MjtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKGN4IC0gbWluRGltICogMC4yMiwgY3kpO1xuICAgICAgY3R4LnJvdGF0ZSh0aW1lICogMC4zNSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjU1O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmFzc2V0cy5uZXV0cm9uU3RhcnMsIC1zaXplICogMC41LCAtc2l6ZSAqIDAuNSwgc2l6ZSwgc2l6ZSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFzc2V0cy5raWxvbm92YSkge1xuICAgICAgY29uc3Qgc2l6ZSA9IG1pbkRpbSAqIDAuNTYgKiAoMC45NiArIDAuMDUgKiBNYXRoLnNpbih0aW1lICogMikpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUoY3ggKyBtaW5EaW0gKiAwLjI0LCBjeSk7XG4gICAgICBjdHgucm90YXRlKC10aW1lICogMC4xMik7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjQ4O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmFzc2V0cy5raWxvbm92YSwgLXNpemUgKiAwLjUsIC1zaXplICogMC41LCBzaXplLCBzaXplKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBBbmltYXRlZCBkdWFsIGNoaXJwIHByZXZpZXcgd2F2ZSBhY3Jvc3MgYm90dG9tIHRoaXJkXG4gICAgY29uc3Qgd2F2ZVkgPSBoICogMC44MjtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzIsIDIyOSwgMjU1LCAwLjU1KSc7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyM0OGU1ZmYnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHc7IHggKz0gNCkge1xuICAgICAgY29uc3QgdSA9IHggLyB3O1xuICAgICAgY29uc3QgZW52ID0gTWF0aC5leHAoLU1hdGgucG93KCh1IC0gMC41MikgLyAwLjI1LCAyKSk7XG4gICAgICBjb25zdCBmcmVxID0gMTQgKyB1ICogNDU7XG4gICAgICBjb25zdCB5ID0gd2F2ZVkgKyBNYXRoLnNpbih1ICogZnJlcSAtIHRpbWUgKiAzLjIpICogMzQgKiBlbnY7XG4gICAgICBpZiAoeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAxOTAsIDU5LCAwLjU1KSc7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmZmJlM2InO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IDQpIHtcbiAgICAgIGNvbnN0IHUgPSB4IC8gdztcbiAgICAgIGNvbnN0IGVudiA9IE1hdGguZXhwKC1NYXRoLnBvdygodSAtIDAuNTgpIC8gMC4xNCwgMikpO1xuICAgICAgY29uc3QgeSA9IHdhdmVZICsgTWF0aC5jb3ModSAqIDM4IC0gdGltZSAqIDIuNCkgKiAyOCAqIGVudjtcbiAgICAgIGlmICh4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbmVsRnJhbWUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHI6IFJlY3QsIHRpdGxlOiBzdHJpbmcsIGFjY2VudCA9ICcjNDhlNWZmJyk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDgsIDE0LCAzNCwgMC42OCknO1xuICAgIHRoaXMucm91bmRSZWN0UGF0aChjdHgsIHIueCwgci55LCByLncsIHIuaCwgMTQpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg3MiwgMjI5LCAyNTUsIDAuMjgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBIZWFkZXIgbGFiZWwgcGlsbFxuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBhY2NlbnQ7XG4gICAgY3R4LmZpbGxUZXh0KHRpdGxlLCByLnggKyAxMiwgci55ICsgMTgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTa3lBbGVydFBhbmVsKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByOiBSZWN0LCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBldiA9IHN0YXRlLmV2ZW50O1xuICAgIGNvbnN0IHNreUhlYWRlciA9XG4gICAgICByLncgPCA0NjBcbiAgICAgICAgPyBgU0tZIEFMRVJUIFx1MjAyMiAke2V2Lmhvc3RHYWxheHl9YFxuICAgICAgICA6IGBTS1kgQUxFUlQgXHUyMDIyICR7ZXYuaG9zdEdhbGF4eX0gKCR7ZXYuY29uc3RlbGxhdGlvbn0pIFx1MjAyMiAke2V2LmRhdGVMYWJlbH1gO1xuICAgIHRoaXMuZHJhd1BhbmVsRnJhbWUoY3R4LCByLCBza3lIZWFkZXIsICcjZmZiZTNiJyk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0UGF0aChjdHgsIHIueCArIDEsIHIueSArIDEsIHIudyAtIDIsIHIuaCAtIDIsIDEzKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gU3VidGxlIGNlbGVzdGlhbCBSQS9EZWMgY29vcmRpbmF0ZSBncmlkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzIsIDIyOSwgMjU1LCAwLjA5KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgY29scyA9IDY7XG4gICAgY29uc3Qgcm93cyA9IDM7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBjb2xzOyBpKyspIHtcbiAgICAgIGNvbnN0IGd4ID0gci54ICsgKHIudyAqIGkpIC8gY29scztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZ3gsIHIueSArIDI0KTtcbiAgICAgIGN0eC5saW5lVG8oZ3gsIHIueSArIHIuaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IGogPSAxOyBqIDwgcm93czsgaisrKSB7XG4gICAgICBjb25zdCBneSA9IHIueSArIDI0ICsgKChyLmggLSAyNCkgKiBqKSAvIHJvd3M7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHIueCwgZ3kpO1xuICAgICAgY3R4LmxpbmVUbyhyLnggKyByLncsIGd5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjb25zdCBjeCA9IHIueCArIHIudyAqIGV2LnNreVBvcy54O1xuICAgIGNvbnN0IGN5ID0gci55ICsgMjIgKyAoci5oIC0gMjQpICogZXYuc2t5UG9zLnk7XG4gICAgY29uc3QgbWluU2t5ID0gTWF0aC5taW4oci53LCByLmggLSAyNCk7XG5cbiAgICAvLyBIb3N0IGdhbGF4eSBzcHJpdGUgKHNjcmVlbiBibGVuZCBlbGltaW5hdGVzIGFueSBkYXJrIG91dGVyIGZlYXRoZXJpbmcpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NjcmVlbic7XG4gICAgaWYgKHRoaXMuYXNzZXRzLmhvc3RHYWxheHkpIHtcbiAgICAgIGNvbnN0IGdTaXplID0gbWluU2t5ICogKHN0YXRlLnBoYXNlID09PSAnY2FsaWJyYXRlX3JlZHNoaWZ0JyA/IDAuOTIgOiAwLjY4KTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHN0YXRlLnBoYXNlID09PSAnY2FsaWJyYXRlX3JlZHNoaWZ0JyA/IDAuOTYgOiAwLjQ1ICsgc3RhdGUuY29oZXJlbmNlICogMC41O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmFzc2V0cy5ob3N0R2FsYXh5LCBjeCAtIGdTaXplICogMC41LCBjeSAtIGdTaXplICogMC41LCBnU2l6ZSwgZ1NpemUpO1xuICAgIH1cblxuICAgIC8vIE9yYml0aW5nIG5ldXRyb24gc3RhciBiaW5hcnkgaW5kaWNhdG9yXG4gICAgaWYgKHRoaXMuYXNzZXRzLm5ldXRyb25TdGFycyAmJiBzdGF0ZS5waGFzZSA9PT0gJ2FsaWduX3dhdmUnKSB7XG4gICAgICBjb25zdCBuU2l6ZSA9IG1pblNreSAqIDAuNTQ7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgICAgY3R4LnJvdGF0ZShzdGF0ZS50aW1lICogKDAuOSArIHN0YXRlLmNvaGVyZW5jZSAqIDQuNSkpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC41ICsgc3RhdGUuY29oZXJlbmNlICogMC40NTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5hc3NldHMubmV1dHJvblN0YXJzLCAtblNpemUgKiAwLjUsIC1uU2l6ZSAqIDAuNSwgblNpemUsIG5TaXplKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBMSUdPIHNreSBsb2NhbGl6YXRpb24gY29udG91ciBlbGxpcHNlICh0aWdodGVucyBhcyBhbGlnbm1lbnQgaW1wcm92ZXMhKVxuICAgIGNvbnN0IHNwcmVhZCA9IDEuMzUgLSBzdGF0ZS5jb2hlcmVuY2UgKiAwLjcyO1xuICAgIGNvbnN0IHJ4ID0gbWluU2t5ICogMC40OCAqIHNwcmVhZDtcbiAgICBjb25zdCByeSA9IG1pblNreSAqIDAuMjQgKiBzcHJlYWQ7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgY3R4LnJvdGF0ZSgtMC4zMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuY29oZXJlbmNlID4gMC43OCA/ICcjZmZiZTNiJyA6ICcjNDhlNWZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmVsbGlwc2UoMCwgMCwgcngsIHJ5LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBPdXRlciB2aW9sZXQgOTAlIGNvbmZpZGVuY2UgY29udG91clxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE2OCwgMTA3LCAyNTUsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4zO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZSgwLCAwLCByeCAqIDEuMzUsIHJ5ICogMS4zNSwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gUHVsc2luZyBnb2xkZW4gRmVybWkgZ2FtbWEtcmF5IC8gb3B0aWNhbCBhbGVydCByZXRpY2xlXG4gICAgY29uc3QgcHVsc2UgPSAoc3RhdGUudGltZSAqIDEuMikgJSAxO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMTkwLCA1OSwgJHsoMSAtIHB1bHNlKSAqIDAuODV9KWA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCAxMCArIHB1bHNlICogbWluU2t5ICogMC4zMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN0YXR1cyB0YWcgaW4gdG9wLXJpZ2h0IG9mIHNreSBwYW5lbFxuICAgIGNvbnN0IHN0YXR1c1RleHQgPVxuICAgICAgc3RhdGUucGhhc2UgPT09ICdhbGlnbl93YXZlJ1xuICAgICAgICA/IHN0YXRlLmNvaGVyZW5jZSA+IDAuNzhcbiAgICAgICAgICA/ICdTS1kgTE9DSyBSRUFEWSdcbiAgICAgICAgICA6ICdMSUdPICsgRkVSTUkgQUxFUlQnXG4gICAgICAgIDogJzcwIFRFTEVTQ09QRVMgTE9DS0VEJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChzdGF0dXNUZXh0KS53aWR0aDtcbiAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUucGhhc2UgPT09ICdjYWxpYnJhdGVfcmVkc2hpZnQnIHx8IHN0YXRlLmNvaGVyZW5jZSA+IDAuNzggPyAnI2ZmYmUzYicgOiAnIzQ4ZTVmZic7XG4gICAgY3R4LmZpbGxUZXh0KHN0YXR1c1RleHQsIHIueCArIHIudyAtIHR3IC0gMTIsIHIueSArIDE4KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIdWJibGVQYW5lbChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcjogUmVjdCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5kcmF3UGFuZWxGcmFtZShjdHgsIHIsICdDT1NNSUMgRVhQQU5TSU9OIChIVUJCTEUgUExPVCknLCAnIzQ4ZTVmZicpO1xuXG4gICAgY29uc3QgcGFkTCA9IDQ0O1xuICAgIGNvbnN0IHBhZFIgPSAxNjtcbiAgICBjb25zdCBwYWRUID0gMzI7XG4gICAgY29uc3QgcGFkQiA9IDI4O1xuICAgIGNvbnN0IGd4ID0gci54ICsgcGFkTDtcbiAgICBjb25zdCBneSA9IHIueSArIHBhZFQ7XG4gICAgY29uc3QgZ3cgPSBNYXRoLm1heCg0MCwgci53IC0gcGFkTCAtIHBhZFIpO1xuICAgIGNvbnN0IGdoID0gTWF0aC5tYXgoNDAsIHIuaCAtIHBhZFQgLSBwYWRCKTtcblxuICAgIGNvbnN0IG1heEQgPSAxNjU7IC8vIE1wY1xuICAgIGNvbnN0IG1heFYgPSAxMjAwMDsgLy8ga20vc1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBBeGVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTU3LCAxODMsIDIxNiwgMC40KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhneCwgZ3kpO1xuICAgIGN0eC5saW5lVG8oZ3gsIGd5ICsgZ2gpO1xuICAgIGN0eC5saW5lVG8oZ3ggKyBndywgZ3kgKyBnaCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUmVmZXJlbmNlIEgwID0gNzAga20vcy9NcGMgbGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcyLCAyMjksIDI1NSwgMC40NSknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGd4LCBneSArIGdoKTtcbiAgICBjb25zdCBlbmRYID0gZ3ggKyAobWF4RCAvIG1heEQpICogZ3c7XG4gICAgY29uc3QgZW5kWSA9IGd5ICsgZ2ggLSAoKDcwICogbWF4RCkgLyBtYXhWKSAqIGdoO1xuICAgIGN0eC5saW5lVG8oZW5kWCwgTWF0aC5tYXgoZ3ksIGVuZFkpKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIEF4aXMgbGFiZWxzXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOWRiN2Q4JztcbiAgICBjdHguZmlsbFRleHQoJ3YgKGttL3MpJywgci54ICsgOCwgZ3kgKyAxMCk7XG4gICAgY3R4LmZpbGxUZXh0KCdEaXN0YW5jZSAoTXBjKScsIGd4ICsgZ3cgLSA4NCwgZ3kgKyBnaCArIDE4KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNzIsIDIyOSwgMjU1LCAwLjgpJztcbiAgICBjdHguZmlsbFRleHQoJ0hcdTIwODAgXHUyMjQ4IDcwJywgZ3ggKyBndyAtIDUyLCBNYXRoLm1heChneSArIDEyLCBlbmRZICsgMTIpKTtcblxuICAgIC8vIFBsb3QgY29tcGxldGVkIHN0YW5kYXJkIHNpcmVuIG1lYXN1cmVtZW50c1xuICAgIGZvciAoY29uc3QgbSBvZiBzdGF0ZS5tZWFzdXJlbWVudHMpIHtcbiAgICAgIGNvbnN0IHB4ID0gZ3ggKyBNYXRoLm1pbigxLCBtLmRpc3RhbmNlTXBjIC8gbWF4RCkgKiBndztcbiAgICAgIGNvbnN0IHB5ID0gZ3kgKyBnaCAtIE1hdGgubWluKDEsIG0udmVsb2NpdHlLbVMgLyBtYXhWKSAqIGdoO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZiZTNiJztcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZmZiZTNiJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZWRmNmZmJztcbiAgICAgIGN0eC5mb250ID0gJzcwMCA5cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFRleHQobS5jb2RlLCBweCArIDcsIHB5ICsgMyk7XG4gICAgfVxuXG4gICAgLy8gTGl2ZSBwcmV2aWV3IHBvaW50IGR1cmluZyByZWRzaGlmdCBjYWxpYnJhdGlvblxuICAgIGlmIChzdGF0ZS5waGFzZSA9PT0gJ2NhbGlicmF0ZV9yZWRzaGlmdCcpIHtcbiAgICAgIGNvbnN0IGN1cnJlbnRaID0gMC4wMDQgKyBzdGF0ZS5yZWRzaGlmdFNsaWRlciAqIDAuMDM2O1xuICAgICAgY29uc3QgY3VycmVudFYgPSBjb21wdXRlVmVsb2NpdHlLbVMoY3VycmVudFopO1xuICAgICAgY29uc3QgcHggPSBneCArIE1hdGgubWluKDEsIHN0YXRlLmV2ZW50LmRpc3RhbmNlTXBjIC8gbWF4RCkgKiBndztcbiAgICAgIGNvbnN0IHB5ID0gZ3kgKyBnaCAtIE1hdGgubWluKDEsIGN1cnJlbnRWIC8gbWF4VikgKiBnaDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNDhlNWZmJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIDYgKyBNYXRoLnNpbihzdGF0ZS50aW1lICogNikgKiAxLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3T3NjaWxsb3Njb3BlUGFuZWwoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHI6IFJlY3QsIHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGV2ID0gc3RhdGUuZXZlbnQ7XG4gICAgY29uc3QgbW9kZUxhYmVsID1cbiAgICAgIHIudyA8IDUyMFxuICAgICAgICA/IGV2LnJlcXVpcmVzQW1wbGl0dWRlTWF0Y2hcbiAgICAgICAgICA/ICdPU0NJTExPU0NPUEUgXHUyMDIyIERSQUcgVElNRSAmIEhFSUdIVCdcbiAgICAgICAgICA6ICdPU0NJTExPU0NPUEUgXHUyMDIyIERSQUcgR09MREVOIFNJR05BTCdcbiAgICAgICAgOiBldi5yZXF1aXJlc0FtcGxpdHVkZU1hdGNoXG4gICAgICAgICAgPyAnT1BUSUNTIFdBVkUgT1NDSUxMT1NDT1BFIFx1MjAyMiBEUkFHIEhPUklaT05UQUxMWSAoVElNRSkgJiBWRVJUSUNBTExZIChBTVBMSVRVREUpJ1xuICAgICAgICAgIDogJ09QVElDUyBXQVZFIE9TQ0lMTE9TQ09QRSBcdTIwMjIgRFJBRyBHT0xERU4gRkVSTUkgU0lHTkFMIFRPIExJR08gQ0hJUlAgUEVBSyc7XG4gICAgdGhpcy5kcmF3UGFuZWxGcmFtZShjdHgsIHIsIG1vZGVMYWJlbCwgJyM0OGU1ZmYnKTtcblxuICAgIGNvbnN0IHBhZFggPSAxNjtcbiAgICBjb25zdCBwYWRUb3AgPSAzMDtcbiAgICBjb25zdCBwYWRCb3QgPSAyNDtcbiAgICBjb25zdCBpbm5lcjogUmVjdCA9IHtcbiAgICAgIHg6IHIueCArIHBhZFgsXG4gICAgICB5OiByLnkgKyBwYWRUb3AsXG4gICAgICB3OiByLncgLSBwYWRYICogMixcbiAgICAgIGg6IE1hdGgubWF4KDYwLCByLmggLSBwYWRUb3AgLSBwYWRCb3QpLFxuICAgIH07XG4gICAgY29uc3QgbWlkWSA9IGlubmVyLnkgKyBpbm5lci5oICogMC41O1xuICAgIGNvbnN0IG1heFdhdmVIID0gaW5uZXIuaCAqIDAuNDI7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIEdyYXRpY3VsZSBncmlkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzIsIDIyOSwgMjU1LCAwLjExKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gODsgaSsrKSB7XG4gICAgICBjb25zdCBneCA9IGlubmVyLnggKyAoaW5uZXIudyAqIGkpIC8gODtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZ3gsIGlubmVyLnkpO1xuICAgICAgY3R4LmxpbmVUbyhneCwgaW5uZXIueSArIGlubmVyLmgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCBqID0gMDsgaiA8PSA0OyBqKyspIHtcbiAgICAgIGNvbnN0IGd5ID0gaW5uZXIueSArIChpbm5lci5oICogaikgLyA0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhpbm5lci54LCBneSk7XG4gICAgICBjdHgubGluZVRvKGlubmVyLnggKyBpbm5lci53LCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIGF4aXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNTcsIDE4MywgMjE2LCAwLjI1KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oaW5uZXIueCwgbWlkWSk7XG4gICAgY3R4LmxpbmVUbyhpbm5lci54ICsgaW5uZXIudywgbWlkWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gVGFyZ2V0IExJR08gTWVyZ2VyIFBlYWsgKyAxLjdzIHdpbmRvdyBtYXJrZXJcbiAgICBjb25zdCB0YXJnZXRYID0gaW5uZXIueCArIGlubmVyLncgKiBldi50YXJnZXRUaW1lTm9ybTtcbiAgICBjb25zdCB0YXJnZXRZID0gZXYucmVxdWlyZXNBbXBsaXR1ZGVNYXRjaFxuICAgICAgPyBpbm5lci55ICsgaW5uZXIuaCAqICgwLjUgLSAoZXYudGFyZ2V0QW1wTm9ybSAtIDAuNSkgKiAwLjY1KVxuICAgICAgOiBtaWRZO1xuXG4gICAgLy8gU3VidGxlIHRhcmdldCBjb3JyZWxhdGlvbiB6b25lIGJhbmRcbiAgICBjdHguZmlsbFN0eWxlID1cbiAgICAgIHN0YXRlLmNvaGVyZW5jZSA+IDAuNzggPyAncmdiYSgyNTUsIDE5MCwgNTksIDAuMTYpJyA6ICdyZ2JhKDcyLCAyMjksIDI1NSwgMC4wOCknO1xuICAgIGN0eC5maWxsUmVjdCh0YXJnZXRYIC0gMjQsIGlubmVyLnksIDQ4LCBpbm5lci5oKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICBzdGF0ZS5jb2hlcmVuY2UgPiAwLjc4ID8gJ3JnYmEoMjU1LCAxOTAsIDU5LCAwLjg1KScgOiAncmdiYSg3MiwgMjI5LCAyNTUsIDAuNDUpJztcbiAgICBjdHguc2V0TGluZURhc2goWzUsIDVdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh0YXJnZXRYLCBpbm5lci55KTtcbiAgICBjdHgubGluZVRvKHRhcmdldFgsIGlubmVyLnkgKyBpbm5lci5oKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzhhZjFmZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dChgKyR7ZXYuZ2FtbWFEZWxheVNlYy50b0ZpeGVkKDEpfXMgVEFSR0VUYCwgdGFyZ2V0WCwgaW5uZXIueSArIDEzKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuXG4gICAgLy8gMSkgTElHTyBHcmF2aXRhdGlvbmFsLVdhdmUgQ2hpcnAgKEN5YW4gLyBWaW9sZXQpXG4gICAgY29uc3QgbGlnb1BlYWtYID0gZXYudGFyZ2V0VGltZU5vcm0gLSAwLjA2OyAvLyBDaGlycCBwZWFrcyBqdXN0IGJlZm9yZSB0aGUgKzEuN3MgZ2FtbWEtcmF5IGZsYXNoXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxMjAsIE1hdGguZmxvb3IoaW5uZXIudyAvIDIuNSkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHUgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCBweCA9IGlubmVyLnggKyB1ICogaW5uZXIudztcbiAgICAgIGNvbnN0IHZhbCA9IHRoaXMuZXZhbExpZ29DaGlycCh1LCBsaWdvUGVha1gsIGV2LmNoaXJwQW1wbGl0dWRlLCBldi5ub2lzZUxldmVsLCBzdGF0ZS50aW1lKTtcbiAgICAgIGNvbnN0IHB5ID0gbWlkWSAtIHZhbCAqIG1heFdhdmVIO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2E4NmJmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQuNTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjM1O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNDhlNWZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuOTY7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyM0OGU1ZmYnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAyKSBEcmFnZ2FibGUgRmVybWkgR2FtbWEtUmF5ICsgT3B0aWNhbCBLaWxvbm92YSBTaWduYWwgKEFtYmVyIC8gR29sZClcbiAgICBjb25zdCBoYW5kbGVYID0gaW5uZXIueCArIHN0YXRlLmRyYWdYICogaW5uZXIudztcbiAgICBjb25zdCB1c2VyQW1wU2NhbGUgPSBldi5yZXF1aXJlc0FtcGxpdHVkZU1hdGNoXG4gICAgICA/IE1hdGgubWF4KDAuMjIsIE1hdGgubWluKDEuMCwgMC41ICsgKDAuNSAtIHN0YXRlLmRyYWdZKSAqIDEuMTUpKVxuICAgICAgOiBldi5jaGlycEFtcGxpdHVkZTtcbiAgICBjb25zdCBoYW5kbGVZID0gZXYucmVxdWlyZXNBbXBsaXR1ZGVNYXRjaCA/IGlubmVyLnkgKyBzdGF0ZS5kcmFnWSAqIGlubmVyLmggOiBtaWRZO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgdSA9IGkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHB4ID0gaW5uZXIueCArIHUgKiBpbm5lci53O1xuICAgICAgY29uc3QgdmFsID0gdGhpcy5ldmFsRmVybWlTaWduYWwodSwgc3RhdGUuZHJhZ1gsIHVzZXJBbXBTY2FsZSwgc3RhdGUudGltZSk7XG4gICAgICBjb25zdCBweSA9IG1pZFkgLSB2YWwgKiBtYXhXYXZlSDtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG5cbiAgICAvLyBPdXRlciBnb2xkZW4gZ2xvd1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmNvaGVyZW5jZSA+IDAuNzggPyAnI2ZmZTI3YScgOiAnI2ZmOGMyZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDUuNTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjMgKyBzdGF0ZS5jb2hlcmVuY2UgKiAwLjI1O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIGNvcmUgZ29sZGVuIHRyYWNlXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuY29oZXJlbmNlID4gMC43OCA/ICcjZmZmMGE2JyA6ICcjZmZiZTNiJztcbiAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmZmJlM2InO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTIgKyBzdGF0ZS5jb2hlcmVuY2UgKiAxMDtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIElmIGFtcGxpdHVkZSBtYXRjaGluZyBpcyBhY3RpdmUsIHNob3cgc3VidGxlIHRhcmdldCBhbXBsaXR1ZGUgcmV0aWNsZVxuICAgIGlmIChldi5yZXF1aXJlc0FtcGxpdHVkZU1hdGNoKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzIsIDIyOSwgMjU1LCAwLjY1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0YXJnZXRYLCB0YXJnZXRZLCAxNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBUYWN0aWxlIERyYWcgSGFuZGxlIG9uIHRoZSBHb2xkZW4gU2lnbmFsXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCByYWRpdXMgPSBzdGF0ZS5pc0RyYWdnaW5nID8gMjIgOiAxOTtcbiAgICBjb25zdCBwdWxzZVIgPSByYWRpdXMgKyA1ICsgTWF0aC5zaW4oc3RhdGUudGltZSAqIDUpICogMztcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmNvaGVyZW5jZSA+IDAuNzggPyAncmdiYSgyNTUsIDI0MCwgMTUwLCAwLjkpJyA6ICdyZ2JhKDI1NSwgMTkwLCA1OSwgMC42NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGhhbmRsZVgsIGhhbmRsZVksIHB1bHNlUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoaGFuZGxlWCwgaGFuZGxlWSwgMiwgaGFuZGxlWCwgaGFuZGxlWSwgcmFkaXVzKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnI2ZmZjdjYycpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICcjZmZiZTNiJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LCAxNDAsIDQ2LCAwLjg1KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZmZiZTNiJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGhhbmRsZVgsIGhhbmRsZVksIHJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBMZWZ0L1JpZ2h0IGFycm93cyBpbnNpZGUgaGFuZGxlXG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA5MTAyMic7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoZXYucmVxdWlyZXNBbXBsaXR1ZGVNYXRjaCA/ICdcdTI3MUInIDogJ1x1MjE5NCcsIGhhbmRsZVgsIGhhbmRsZVkgKyAwLjUpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZkNzc4JztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFRleHQoJ0ZFUk1JIEdSQicsIGhhbmRsZVgsIE1hdGgubWF4KGlubmVyLnkgKyAxMiwgaGFuZGxlWSAtIHJhZGl1cyAtIDEwKSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEFuaW1hdGVkIFR1dG9yaWFsIEdob3N0IEFycm93IG9uIEV2ZW50IDEgYmVmb3JlIGFsaWduZWRcbiAgICBpZiAoc3RhdGUuc2hvd1R1dG9yaWFsSGludCAmJiBzdGF0ZS5jb2hlcmVuY2UgPCAwLjc4ICYmICFzdGF0ZS5pc0RyYWdnaW5nKSB7XG4gICAgICB0aGlzLmRyYXdUdXRvcmlhbEFycm93KGN0eCwgaGFuZGxlWCArIDI4LCBoYW5kbGVZLCB0YXJnZXRYIC0gMTgsIHRhcmdldFksIHN0YXRlLnRpbWUpO1xuICAgIH1cblxuICAgIC8vIExlZ2VuZCB0YWdzXG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNDhlNWZmJztcbiAgICBjdHguZmlsbFRleHQoJ1x1MjAxNCBMSUdPIENISVJQIChHUkFWSVRZKScsIGlubmVyLngsIGlubmVyLnkgKyBpbm5lci5oICsgMTUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmYmUzYic7XG4gICAgY29uc3QgbGVnUiA9ICdcdTIwMTQgRkVSTUkgKyBPUFRJQ0FMJztcbiAgICBjdHguZmlsbFRleHQobGVnUiwgaW5uZXIueCArIGlubmVyLncgLSBjdHgubWVhc3VyZVRleHQobGVnUikud2lkdGgsIGlubmVyLnkgKyBpbm5lci5oICsgMTUpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NwZWN0cm9tZXRlclBhbmVsKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByOiBSZWN0LCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBldiA9IHN0YXRlLmV2ZW50O1xuICAgIGNvbnN0IHNwZWNUaXRsZSA9XG4gICAgICByLncgPCA1NDBcbiAgICAgICAgPyAnU1BFQ1RST01FVEVSIFx1MjAyMiBNQVRDSCBSRURTSElGVCBCQU5EUydcbiAgICAgICAgOiAnT1BUSUNBTCBTUEVDVFJPTUVURVIgXHUyMDIyIERSQUcgQ1lBTiBSRUZFUkVOQ0UgTElORVMgT05UTyBSRURTSElGVEVEIEdBTEFYWSBCQU5EUyc7XG4gICAgdGhpcy5kcmF3UGFuZWxGcmFtZShjdHgsIHIsIHNwZWNUaXRsZSwgJyNmZmJlM2InKTtcblxuICAgIGNvbnN0IHBhZFggPSAyMDtcbiAgICBjb25zdCBwYWRUb3AgPSAzNDtcbiAgICBjb25zdCBwYWRCb3QgPSAyODtcbiAgICBjb25zdCBpbm5lcjogUmVjdCA9IHtcbiAgICAgIHg6IHIueCArIHBhZFgsXG4gICAgICB5OiByLnkgKyBwYWRUb3AsXG4gICAgICB3OiByLncgLSBwYWRYICogMixcbiAgICAgIGg6IE1hdGgubWF4KDY2LCByLmggLSBwYWRUb3AgLSBwYWRCb3QpLFxuICAgIH07XG5cbiAgICBjb25zdCBiYW5kSCA9IE1hdGgubWluKDYyLCBpbm5lci5oICogMC40OCk7XG4gICAgY29uc3QgYmFuZFkgPSBpbm5lci55ICsgKGlubmVyLmggLSBiYW5kSCkgKiAwLjQ1O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBMdW1pbm91cyB2aXNpYmxlIGxpZ2h0IHJhaW5ib3cgc3BlY3RydW1cbiAgICBjb25zdCBzcGVjR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChpbm5lci54LCAwLCBpbm5lci54ICsgaW5uZXIudywgMCk7XG4gICAgc3BlY0dyYWQuYWRkQ29sb3JTdG9wKDAuMCwgJyM0MzIyYTgnKTtcbiAgICBzcGVjR3JhZC5hZGRDb2xvclN0b3AoMC4xOCwgJyMyODY4ZjAnKTtcbiAgICBzcGVjR3JhZC5hZGRDb2xvclN0b3AoMC4zNiwgJyMxZmQ0ZTgnKTtcbiAgICBzcGVjR3JhZC5hZGRDb2xvclN0b3AoMC41NCwgJyMzOWRjN2MnKTtcbiAgICBzcGVjR3JhZC5hZGRDb2xvclN0b3AoMC43MCwgJyNmMGQ4MzgnKTtcbiAgICBzcGVjR3JhZC5hZGRDb2xvclN0b3AoMC44NCwgJyNmNTdlMjUnKTtcbiAgICBzcGVjR3JhZC5hZGRDb2xvclN0b3AoMS4wLCAnI2M4MjAzMicpO1xuXG4gICAgdGhpcy5yb3VuZFJlY3RQYXRoKGN0eCwgaW5uZXIueCwgYmFuZFksIGlubmVyLncsIGJhbmRILCAxMCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNwZWNHcmFkO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuODU7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMzUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEJhc2UgcmVzdC1mcmFtZSBsaW5lIHBvc2l0aW9ucyAobm9ybWFsaXplZCAwLi4xKVxuICAgIGNvbnN0IHJlc3RMaW5lcyA9IFswLjIyLCAwLjQ0LCAwLjYxLCAwLjc0XTtcbiAgICBjb25zdCBsaW5lTmFtZXMgPSBbJ0gtXHUwM0IyJywgJ08tSUlJJywgJ05hLUQnLCAnSC1cdTAzQjEgKEF1KSddO1xuXG4gICAgLy8gVGFyZ2V0IHJlZHNoaWZ0IG9mZnNldCBiYXNlZCBvbiBldi5yZWRzaGlmdFogKDAuMDA0Li4wLjA0MCAtPiAwLi4wLjIwIHNjcmVlbiBzaGlmdClcbiAgICBjb25zdCB0YXJnZXROb3JtID0gTWF0aC5tYXgoMC4wNiwgTWF0aC5taW4oMC45NCwgKGV2LnJlZHNoaWZ0WiAtIDAuMDA0KSAvIDAuMDM2KSk7XG4gICAgY29uc3QgbWF4U2hpZnQgPSAwLjIxO1xuICAgIGNvbnN0IHRhcmdldFNoaWZ0ID0gdGFyZ2V0Tm9ybSAqIG1heFNoaWZ0O1xuICAgIGNvbnN0IHVzZXJTaGlmdCA9IHN0YXRlLnJlZHNoaWZ0U2xpZGVyICogbWF4U2hpZnQ7XG5cbiAgICAvLyBEcmF3IE9ic2VydmVkIFJlZHNoaWZ0ZWQgR2FsYXh5IEFic29ycHRpb24gQmFuZHMgKGRhcmsgZGlwcyArIGdvbGQgbWFya2VycylcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHJlc3RMaW5lcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgb3ggPSBpbm5lci54ICsgKHJlc3RMaW5lc1tpXSArIHRhcmdldFNoaWZ0KSAqIGlubmVyLnc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNiwgOSwgMjIsIDAuODgpJztcbiAgICAgIGN0eC5maWxsUmVjdChveCAtIDMuNSwgYmFuZFksIDcsIGJhbmRIKTtcblxuICAgICAgLy8gR29sZCB0YXJnZXQgZGlhbW9uZCBhYm92ZSBiYW5kXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmJlM2InO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhveCwgYmFuZFkgLSA0KTtcbiAgICAgIGN0eC5saW5lVG8ob3ggLSA1LCBiYW5kWSAtIDEyKTtcbiAgICAgIGN0eC5saW5lVG8ob3ggKyA1LCBiYW5kWSAtIDEyKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBEcmFnZ2FibGUgUmVmZXJlbmNlIFRlbXBsYXRlIExpbmVzIChnbG93aW5nIGN5YW4pXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCByZXN0TGluZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHV4ID0gaW5uZXIueCArIChyZXN0TGluZXNbaV0gKyB1c2VyU2hpZnQpICogaW5uZXIudztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmNvaGVyZW5jZSA+IDAuOCA/ICcjZmZmMGE2JyA6ICcjNDhlNWZmJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gc3RhdGUuY29oZXJlbmNlID4gMC44ID8gJyNmZmJlM2InIDogJyM0OGU1ZmYnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odXgsIGJhbmRZIC0gOCk7XG4gICAgICBjdHgubGluZVRvKHV4LCBiYW5kWSArIGJhbmRIICsgMTApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2VkZjZmZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQobGluZU5hbWVzW2ldLCB1eCwgYmFuZFkgKyBiYW5kSCArIDIyKTtcbiAgICB9XG5cbiAgICAvLyBUYWN0aWxlIGRyYWcgaGFuZGxlIGJlbG93IHNwZWN0cnVtIGJhclxuICAgIGNvbnN0IGhhbmRsZVggPSBpbm5lci54ICsgKHJlc3RMaW5lc1sxXSArIHVzZXJTaGlmdCkgKiBpbm5lci53O1xuICAgIGNvbnN0IGhhbmRsZVkgPSBiYW5kWSArIGJhbmRIICogMC41O1xuICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5jb2hlcmVuY2UgPiAwLjggPyAnI2ZmYmUzYicgOiAnIzQ4ZTVmZic7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyM0OGU1ZmYnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoaGFuZGxlWCwgaGFuZGxlWSwgc3RhdGUuaXNEcmFnZ2luZyA/IDIwIDogMTcsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA3MTAyMic7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoJ1x1MjE5NCcsIGhhbmRsZVgsIGhhbmRsZVkpO1xuXG4gICAgaWYgKHN0YXRlLnNob3dUdXRvcmlhbEhpbnQgJiYgc3RhdGUuY29oZXJlbmNlIDwgMC44ICYmICFzdGF0ZS5pc0RyYWdnaW5nKSB7XG4gICAgICBjb25zdCB0YXJnZXRIYW5kbGVYID0gaW5uZXIueCArIChyZXN0TGluZXNbMV0gKyB0YXJnZXRTaGlmdCkgKiBpbm5lci53O1xuICAgICAgdGhpcy5kcmF3VHV0b3JpYWxBcnJvdyhjdHgsIGhhbmRsZVggKyAyNCwgaGFuZGxlWSwgdGFyZ2V0SGFuZGxlWCAtIDEwLCBoYW5kbGVZLCBzdGF0ZS50aW1lKTtcbiAgICB9XG5cbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzhhZjFmZic7XG4gICAgY3R4LmZpbGxUZXh0KCdCTFVFIChTSE9SVEVSIFx1MDNCQiknLCBpbm5lci54LCBpbm5lci55ICsgOCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmY5ODY4JztcbiAgICBjb25zdCByZWRMYmwgPSAnUkVEIChTVFJFVENIRUQgQlkgRVhQQU5TSU9OIFx1MjE5MiknO1xuICAgIGN0eC5maWxsVGV4dChyZWRMYmwsIGlubmVyLnggKyBpbm5lci53IC0gY3R4Lm1lYXN1cmVUZXh0KHJlZExibCkud2lkdGgsIGlubmVyLnkgKyA4KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUdXRvcmlhbEFycm93KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHkyOiBudW1iZXIsXG4gICAgdGltZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHgyIC0geDEsIHkyIC0geTEpO1xuICAgIGlmIChkaXN0IDwgMjQpIHJldHVybjtcbiAgICBjb25zdCB0ID0gKHRpbWUgKiAxLjE1KSAlIDE7XG4gICAgY29uc3QgY3ggPSB4MSArICh4MiAtIHgxKSAqIHQ7XG4gICAgY29uc3QgY3kgPSB5MSArICh5MiAtIHkxKSAqIHQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjE1LCAxMTAsIDAuNzIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNl0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgY3R4LmxpbmVUbyh4MiwgeTIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gTW92aW5nIGdsb3dpbmcgZG90IGluZGljYXRpbmcgZHJhZyBkaXJlY3Rpb25cbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmYwYTYnO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZmZiZTNiJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Jld2luZFN3ZWVwKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByOiBSZWN0LCBwcm9ncmVzczogbnVtYmVyKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoY3R4LCByLngsIHIueSwgci53LCByLmgsIDE0KTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gVmlvbGV0IHJld2luZCB0aW50XG4gICAgY29uc3QgYWxwaGEgPSBNYXRoLnNpbihwcm9ncmVzcyAqIE1hdGguUEkpICogMC4yODtcbiAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMTY4LCAxMDcsIDI1NSwgJHthbHBoYX0pYDtcbiAgICBjdHguZmlsbFJlY3Qoci54LCByLnksIHIudywgci5oKTtcblxuICAgIC8vIFN3ZWVwaW5nIHZlcnRpY2FsIHJld2luZCBiZWFtIHJpZ2h0IC0+IGxlZnRcbiAgICBjb25zdCBiZWFtWCA9IHIueCArIHIudyAqICgxIC0gcHJvZ3Jlc3MpO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoYmVhbVggLSA0MCwgMCwgYmVhbVggKyA0MCwgMCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTY4LCAxMDcsIDI1NSwgMCknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDIxMCwgMTcwLCAyNTUsIDAuNzUpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTY4LCAxMDcsIDI1NSwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoYmVhbVggLSA0MCwgci55LCA4MCwgci5oKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdLaWxvbm92YUNlbGVicmF0aW9uKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcHJvZ3Jlc3M6IG51bWJlcixcbiAgICB0aW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNDY7XG4gICAgY29uc3QgbWF4UiA9IE1hdGgubWF4KHcsIGgpICogMC43MjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdzY3JlZW4nO1xuXG4gICAgLy8gR29sZGVuIHNjcmVlbiBmbGFzaCBnbG93XG4gICAgY29uc3QgZmxhc2hBbHBoYSA9IE1hdGguc2luKE1hdGgubWluKDEsIHByb2dyZXNzICogMS40KSAqIE1hdGguUEkpICogMC40ODtcbiAgICBjb25zdCBiZ0dyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCAxMCwgY3gsIGN5LCBtYXhSICogKDAuNCArIHByb2dyZXNzICogMC42KSk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNTUsIDI0NSwgMTkwLCAke2ZsYXNoQWxwaGEgKyAwLjI1fSlgKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAuNCwgYHJnYmEoMjU1LCAxOTAsIDU5LCAke2ZsYXNoQWxwaGF9KWApO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LCAxNDAsIDQ2LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gUmFkaWFudCBraWxvbm92YSBidXJzdCBzcHJpdGUgZXhwYW5kaW5nXG4gICAgaWYgKHRoaXMuYXNzZXRzLmtpbG9ub3ZhKSB7XG4gICAgICBjb25zdCBzY2FsZSA9IDAuMjUgKyBNYXRoLnBvdyhwcm9ncmVzcywgMC42KSAqIDEuMTU7XG4gICAgICBjb25zdCBzaXplID0gTWF0aC5taW4odywgaCkgKiAwLjc4ICogc2NhbGU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgICAgY3R4LnJvdGF0ZSh0aW1lICogMC4yMik7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1pbigxLCBwcm9ncmVzcyAqIDIuMikgKiAoMSAtIE1hdGgubWF4KDAsIHByb2dyZXNzIC0gMC43NSkgKiAxLjYpO1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmFzc2V0cy5raWxvbm92YSwgLXNpemUgKiAwLjUsIC1zaXplICogMC41LCBzaXplLCBzaXplKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gRXhwYW5kaW5nIHNob2Nrd2F2ZSByaW5nc1xuICAgIGNvbnN0IHJpbmdSID0gcHJvZ3Jlc3MgKiBtYXhSICogMC44NTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNTUsIDIyNCwgMTIwLCAke01hdGgubWF4KDAsIDEgLSBwcm9ncmVzcykgKiAwLjg1fSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSA0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgcmluZ1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg3MiwgMjI5LCAyNTUsICR7TWF0aC5tYXgoMCwgMSAtIHByb2dyZXNzKSAqIDAuNn0pYDtcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHJpbmdSICogMC43NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHBhcnRpY2xlczogS2lsb25vdmFQYXJ0aWNsZVtdKTogdm9pZCB7XG4gICAgaWYgKHBhcnRpY2xlcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgZm9yIChjb25zdCBwIG9mIHBhcnRpY2xlcykge1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMCwgcC5hbHBoYSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZXZhbExpZ29DaGlycChcbiAgICB1OiBudW1iZXIsXG4gICAgcGVha1U6IG51bWJlcixcbiAgICBhbXBsaXR1ZGU6IG51bWJlcixcbiAgICBub2lzZUxldmVsOiBudW1iZXIsXG4gICAgdGltZTogbnVtYmVyXG4gICk6IG51bWJlciB7XG4gICAgY29uc3QgZHQgPSB1IC0gcGVha1U7XG4gICAgbGV0IHNpZ25hbCA9IDA7XG4gICAgaWYgKGR0IDw9IDAuMDM1KSB7XG4gICAgICAvLyBJbnNwaXJhbCBjaGlycDogYW1wbGl0dWRlIGdyb3dzIGFuZCBmcmVxdWVuY3kgYWNjZWxlcmF0ZXMgdG93YXJkIG1lcmdlclxuICAgICAgY29uc3QgZGlzdCA9IE1hdGgubWF4KDAsIC1kdCk7XG4gICAgICBjb25zdCBlbnYgPSBNYXRoLmV4cCgtZGlzdCAqIDUuMikgKiAoZHQgPiAwID8gTWF0aC5leHAoLWR0ICogNzUpIDogMSk7XG4gICAgICBjb25zdCBwaGFzZSA9IDY1ICogTWF0aC5wb3coTWF0aC5tYXgoMC4wMSwgMC41NSAtIGRpc3QpLCAyLjE1KSAtIHRpbWUgKiAyLjI7XG4gICAgICBzaWduYWwgPSBNYXRoLnNpbihwaGFzZSkgKiBlbnYgKiBhbXBsaXR1ZGU7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJpbmdkb3duIGRlY2F5XG4gICAgICBzaWduYWwgPSBNYXRoLnNpbigodSAtIHBlYWtVKSAqIDE4MCkgKiBNYXRoLmV4cCgtKHUgLSBwZWFrVSkgKiA0MikgKiBhbXBsaXR1ZGUgKiAwLjQ7XG4gICAgfVxuICAgIGlmIChub2lzZUxldmVsID4gMCkge1xuICAgICAgY29uc3QgbiA9XG4gICAgICAgIE1hdGguc2luKHUgKiAxOTMgKyB0aW1lICogNykgKiAwLjQ1ICtcbiAgICAgICAgTWF0aC5jb3ModSAqIDMxNyAtIHRpbWUgKiAxMSkgKiAwLjM1ICtcbiAgICAgICAgTWF0aC5zaW4odSAqIDUwMyArIHRpbWUgKiA1KSAqIDAuMjtcbiAgICAgIHNpZ25hbCArPSBuICogbm9pc2VMZXZlbCAqIDAuNDI7XG4gICAgfVxuICAgIHJldHVybiBNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgc2lnbmFsKSk7XG4gIH1cblxuICBwcml2YXRlIGV2YWxGZXJtaVNpZ25hbCh1OiBudW1iZXIsIGNlbnRlclU6IG51bWJlciwgYW1wbGl0dWRlOiBudW1iZXIsIHRpbWU6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgZCA9IHUgLSBjZW50ZXJVO1xuICAgIC8vIFNoYXJwIGdhbW1hLXJheSBidXJzdCBzcGlrZSArIHRyYWlsaW5nIGdvbGRlbiBraWxvbm92YSBsaWdodCBjdXJ2ZVxuICAgIGNvbnN0IGdyYlNwaWtlID0gTWF0aC5leHAoLU1hdGgucG93KGQgLyAwLjAyNiwgMikpICogTWF0aC5jb3MoZCAqIDEwNSAtIHRpbWUgKiAzLjIpICogMC44MjtcbiAgICBjb25zdCBraWxvbm92YUdsb3cgPVxuICAgICAgZCA+IC0wLjAyID8gTWF0aC5leHAoLU1hdGgubWF4KDAsIGQpICogMTAuNSkgKiAwLjQ0ICogTWF0aC5zaW4oZCAqIDQ4IC0gdGltZSAqIDIuMCkgOiAwO1xuICAgIHJldHVybiBNYXRoLm1heCgtMC45MiwgTWF0aC5taW4oMC45MiwgKGdyYlNwaWtlICsga2lsb25vdmFHbG93KSAqIGFtcGxpdHVkZSkpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3RQYXRoKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcgLSByLCB5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSwgeCArIHcsIHkgKyByKTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgciwgeSArIGgpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHkgKyBoLCB4LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHksIHggKyByLCB5KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0Q2FyZCwgQ29zbWljRXZlbnQsIEV2ZW50TWVhc3VyZW1lbnQsIE1pc3Npb25QaGFzZSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IENPTkNFUFRfQ0FSRFMsIENPTkNFUFRfT1JERVIgfSBmcm9tICcuLi9kYXRhL2NvbmNlcHRzJztcbmltcG9ydCB7IG1wY1RvTWlsbGlvbkxpZ2h0WWVhcnMgfSBmcm9tICcuLi9kYXRhL2V2ZW50cyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25Mb2NrQWN0aW9uOiAoKSA9PiB2b2lkO1xuICBvbkNvbmNlcHREaXNtaXNzOiAoKSA9PiB2b2lkO1xuICBvbk5leHRFdmVudDogKCkgPT4gdm9pZDtcbiAgb25QbGF5QWdhaW46ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZE1hbmFnZXIge1xuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIGd1aWRlQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBndWlkZUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWJhZGdlJykhO1xuICBwcml2YXRlIGd1aWRlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdndWlkZS10ZXh0JykhO1xuXG4gIHByaXZhdGUgZXZlbnROYW1lRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWV2ZW50LW5hbWUnKSE7XG4gIHByaXZhdGUgc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaDBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaDAnKSE7XG4gIHByaXZhdGUgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcblxuICBwcml2YXRlIHRlbGUxTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVsZS0xLWxhYmVsJykhO1xuICBwcml2YXRlIHRlbGUxVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtMS12YWwnKSE7XG4gIHByaXZhdGUgdGVsZTJMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLTItbGFiZWwnKSE7XG4gIHByaXZhdGUgdGVsZTJWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVsZS0yLXZhbCcpITtcbiAgcHJpdmF0ZSBjb2hlcmVuY2VMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb2hlcmVuY2UtbGFiZWwnKSE7XG4gIHByaXZhdGUgY29oZXJlbmNlUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvaGVyZW5jZS1wY3QnKSE7XG4gIHByaXZhdGUgY29oZXJlbmNlRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb2hlcmVuY2UtZmlsbCcpITtcbiAgcHJpdmF0ZSBsb2NrQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sb2NrJykhO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29uY2VwdFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRhZycpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdEFuYWxvZ3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1hbmFsb2d5JykhO1xuXG4gIHByaXZhdGUgcmVzdWx0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LW1vZGFsJykhO1xuICBwcml2YXRlIHJlc3VsdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC10aXRsZScpITtcbiAgcHJpdmF0ZSByZXN1bHRFdmVudFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtZXZlbnQtdGFnJykhO1xuICBwcml2YXRlIHJlc3VsdFN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXN1bW1hcnknKSE7XG4gIHByaXZhdGUgcmVzQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWFjY3VyYWN5JykhO1xuICBwcml2YXRlIHJlc1BvaW50cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtcG9pbnRzJykhO1xuICBwcml2YXRlIHJlc0Rpc3RhbmNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1kaXN0YW5jZScpITtcbiAgcHJpdmF0ZSByZXNMeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtbHknKSE7XG4gIHByaXZhdGUgcmVzUmVkc2hpZnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXJlZHNoaWZ0JykhO1xuICBwcml2YXRlIHJlc1ZlbG9jaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy12ZWxvY2l0eScpITtcbiAgcHJpdmF0ZSByZXNIMCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtaDAnKSE7XG4gIHByaXZhdGUgcmVzSDBBdmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWgwLWF2ZycpITtcbiAgcHJpdmF0ZSByZXNTY2llbmNlTm90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtc2NpZW5jZS1ub3RlJykhO1xuICBwcml2YXRlIG5leHRFdmVudEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1ldmVudCcpITtcblxuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbW9kYWwnKSE7XG4gIHByaXZhdGUgZ2xvc3NhcnlMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKSE7XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLW1vZGFsJykhO1xuICBwcml2YXRlIGNvbXBsZXRlU3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1zdW1tYXJ5JykhO1xuICBwcml2YXRlIGNvbXBTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wLXNjb3JlJykhO1xuICBwcml2YXRlIGNvbXBCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXAtYmVzdCcpITtcbiAgcHJpdmF0ZSBjb21wSDAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcC1oMCcpITtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25TdGFydCgpKTtcbiAgICB0aGlzLmxvY2tCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25Mb2NrQWN0aW9uKCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGlkZUNvbmNlcHQoKTtcbiAgICAgIGNhbGxiYWNrcy5vbkNvbmNlcHREaXNtaXNzKCk7XG4gICAgfSk7XG4gICAgdGhpcy5uZXh0RXZlbnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVSZXN1bHQoKTtcbiAgICAgIGNhbGxiYWNrcy5vbk5leHRFdmVudCgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGlkZUNvbXBsZXRlKCk7XG4gICAgICBjYWxsYmFja3Mub25QbGF5QWdhaW4oKTtcbiAgICB9KTtcbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25Ub2dnbGVNdXRlKCkpO1xuXG4gICAgY29uc3Qgb3Blbkdsb3NzYXJ5ID0gKCkgPT4gdGhpcy5zaG93R2xvc3NhcnkoKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb3Blbkdsb3NzYXJ5KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRpdGxlLWd1aWRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb3Blbkdsb3NzYXJ5KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oaWRlR2xvc3NhcnkoKSk7XG5cbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIENPTkNFUFRfT1JERVIpIHtcbiAgICAgIGNvbnN0IGMgPSBDT05DRVBUX0NBUkRTW2lkXTtcbiAgICAgIGlmICghYykgY29udGludWU7XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYDxoND4ke2MudGl0bGV9PC9oND48cD4ke2MuYm9keX08L3A+PHAgc3R5bGU9XCJtYXJnaW4tdG9wOjZweDsgY29sb3I6IzhhZjFmZjtcIj48ZW0+QW5hbG9neTo8L2VtPiAke2MuYW5hbG9neX08L3A+YDtcbiAgICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgIH1cbiAgfVxuXG4gIHNldE11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG4gIH1cblxuICBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5ndWlkZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dHYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmd1aWRlQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHVwZGF0ZVRvcEh1ZChldmVudDogQ29zbWljRXZlbnQsIGxldmVsSW5kZXg6IG51bWJlciwgdG90YWxMZXZlbHM6IG51bWJlciwgc2NvcmU6IG51bWJlciwgYXZnSDA6IG51bWJlciB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmV2ZW50TmFtZUVsLnRleHRDb250ZW50ID0gYCR7ZXZlbnQuY29kZX0gKCR7bGV2ZWxJbmRleCArIDF9LyR7dG90YWxMZXZlbHN9KWA7XG4gICAgdGhpcy5zY29yZUVsLnRleHRDb250ZW50ID0gc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLmgwRWwudGV4dENvbnRlbnQgPSBhdmdIMCAhPT0gbnVsbCA/IGAke2F2Z0gwLnRvRml4ZWQoMSl9YCA6ICctLSc7XG4gIH1cblxuICBzZXRHdWlkZUJhbm5lcihiYWRnZTogc3RyaW5nLCB0ZXh0OiBzdHJpbmcsIGlzUmV3aW5kID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmd1aWRlQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ3VpZGVCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgncmV3aW5kLW1vZGUnLCBpc1Jld2luZCk7XG4gICAgdGhpcy5ndWlkZUJhZGdlLnRleHRDb250ZW50ID0gYmFkZ2U7XG4gICAgdGhpcy5ndWlkZVRleHQudGV4dENvbnRlbnQgPSB0ZXh0O1xuICB9XG5cbiAgdXBkYXRlQm90dG9tVGVsZW1ldHJ5KFxuICAgIHBoYXNlOiBNaXNzaW9uUGhhc2UsXG4gICAgZXZlbnQ6IENvc21pY0V2ZW50LFxuICAgIGNvaGVyZW5jZTogbnVtYmVyLFxuICAgIHRpbWVPZmZzZXRTZWM6IG51bWJlcixcbiAgICBjdXJyZW50WjogbnVtYmVyLFxuICAgIGN1cnJlbnRWZWxLbVM6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKGNvaGVyZW5jZSAqIDEwMCk7XG4gICAgdGhpcy5jb2hlcmVuY2VQY3QudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG4gICAgdGhpcy5jb2hlcmVuY2VGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuXG4gICAgaWYgKHBoYXNlID09PSAnYWxpZ25fd2F2ZScpIHtcbiAgICAgIHRoaXMudGVsZTFMYWJlbC50ZXh0Q29udGVudCA9ICdMSUdPIERpc3RhbmNlJztcbiAgICAgIHRoaXMudGVsZTFWYWwudGV4dENvbnRlbnQgPSBgJHtldmVudC5kaXN0YW5jZU1wYy50b0ZpeGVkKDApfSBNcGNgO1xuICAgICAgdGhpcy50ZWxlMkxhYmVsLnRleHRDb250ZW50ID0gJ0Zlcm1pIERlbGF5JztcbiAgICAgIGNvbnN0IHNpZ24gPSB0aW1lT2Zmc2V0U2VjID49IDAgPyAnKycgOiAnJztcbiAgICAgIHRoaXMudGVsZTJWYWwudGV4dENvbnRlbnQgPSBgJHtzaWdufSR7dGltZU9mZnNldFNlYy50b0ZpeGVkKDEpfXNgO1xuICAgICAgdGhpcy5jb2hlcmVuY2VMYWJlbC50ZXh0Q29udGVudCA9ICdXYXZlIEFsaWdubWVudCc7XG4gICAgICB0aGlzLmxvY2tCdG4udGV4dENvbnRlbnQgPSAnTG9jayBTaWduYWwnO1xuICAgICAgdGhpcy5sb2NrQnRuLmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5LXB1bHNlJywgY29oZXJlbmNlID49IDAuNzgpO1xuICAgIH0gZWxzZSBpZiAocGhhc2UgPT09ICdjYWxpYnJhdGVfcmVkc2hpZnQnKSB7XG4gICAgICB0aGlzLnRlbGUxTGFiZWwudGV4dENvbnRlbnQgPSAnUmVkc2hpZnQgKHopJztcbiAgICAgIHRoaXMudGVsZTFWYWwudGV4dENvbnRlbnQgPSBjdXJyZW50Wi50b0ZpeGVkKDQpO1xuICAgICAgdGhpcy50ZWxlMkxhYmVsLnRleHRDb250ZW50ID0gJ0dhbGF4eSBTcGVlZCc7XG4gICAgICB0aGlzLnRlbGUyVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChjdXJyZW50VmVsS21TKS50b0xvY2FsZVN0cmluZygpfSBrbS9zYDtcbiAgICAgIHRoaXMuY29oZXJlbmNlTGFiZWwudGV4dENvbnRlbnQgPSAnU3BlY3RydW0gTWF0Y2gnO1xuICAgICAgdGhpcy5sb2NrQnRuLnRleHRDb250ZW50ID0gJ01lYXN1cmUgRXhwYW5zaW9uJztcbiAgICAgIHRoaXMubG9ja0J0bi5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeS1wdWxzZScsIGNvaGVyZW5jZSA+PSAwLjc4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb2NrQnRuLmNsYXNzTGlzdC5yZW1vdmUoJ3JlYWR5LXB1bHNlJyk7XG4gICAgfVxuICB9XG5cbiAgc2hvd0NvbmNlcHQoY2FyZDogQ29uY2VwdENhcmQpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGNhcmQudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0VGFnLnRleHRDb250ZW50ID0gY2FyZC50YWc7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGNhcmQuYm9keTtcbiAgICB0aGlzLmNvbmNlcHRBbmFsb2d5LmlubmVySFRNTCA9IGA8c3Ryb25nPkV2ZXJ5ZGF5IEFuYWxvZ3k6PC9zdHJvbmc+ICR7Y2FyZC5hbmFsb2d5fWA7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlQ29uY2VwdCgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGlzTW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICAhdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8XG4gICAgICAhdGhpcy5jb21wbGV0ZU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpXG4gICAgKTtcbiAgfVxuXG4gIHNob3dSZXN1bHQoXG4gICAgZXZlbnQ6IENvc21pY0V2ZW50LFxuICAgIG1lYXN1cmVtZW50OiBFdmVudE1lYXN1cmVtZW50LFxuICAgIGF2Z0gwOiBudW1iZXIsXG4gICAgaXNGaW5hbEV2ZW50OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIHRoaXMucmVzdWx0VGl0bGUudGV4dENvbnRlbnQgPSAnR29sZGVuIEtpbG9ub3ZhIENvbmZpcm1lZCEnO1xuICAgIHRoaXMucmVzdWx0RXZlbnRUYWcudGV4dENvbnRlbnQgPSBgJHtldmVudC5jb2RlfSBcdTIwMjIgJHtldmVudC5ob3N0R2FsYXh5fWA7XG4gICAgdGhpcy5yZXN1bHRTdW1tYXJ5LnRleHRDb250ZW50ID0gYFlvdSB1bml0ZWQgTElHT1x1MjAxOXMgZ3Jhdml0YXRpb25hbC13YXZlIGNoaXJwIHdpdGggRmVybWlcdTIwMTlzIGdhbW1hLXJheSBidXJzdCBhbmQgNzAgb3B0aWNhbCB0ZWxlc2NvcGVzIHRvIG1lYXN1cmUgY29zbWljIGV4cGFuc2lvbiBkaXJlY3RseSFgO1xuXG4gICAgdGhpcy5yZXNBY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQobWVhc3VyZW1lbnQuY29tYmluZWRBY2N1cmFjeSAqIDEwMCl9JWA7XG4gICAgdGhpcy5yZXNQb2ludHMudGV4dENvbnRlbnQgPSBgKyR7bWVhc3VyZW1lbnQucG9pbnRzRWFybmVkLnRvTG9jYWxlU3RyaW5nKCl9IHB0c2A7XG5cbiAgICB0aGlzLnJlc0Rpc3RhbmNlLnRleHRDb250ZW50ID0gYCR7bWVhc3VyZW1lbnQuZGlzdGFuY2VNcGMudG9GaXhlZCgwKX0gTXBjYDtcbiAgICB0aGlzLnJlc0x5LnRleHRDb250ZW50ID0gYH4ke01hdGgucm91bmQobXBjVG9NaWxsaW9uTGlnaHRZZWFycyhtZWFzdXJlbWVudC5kaXN0YW5jZU1wYykpfU0gbGlnaHQteWVhcnNgO1xuXG4gICAgdGhpcy5yZXNSZWRzaGlmdC50ZXh0Q29udGVudCA9IGB6ID0gJHttZWFzdXJlbWVudC5yZWRzaGlmdFoudG9GaXhlZCg0KX1gO1xuICAgIHRoaXMucmVzVmVsb2NpdHkudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKG1lYXN1cmVtZW50LnZlbG9jaXR5S21TKS50b0xvY2FsZVN0cmluZygpfSBrbS9zYDtcblxuICAgIHRoaXMucmVzSDAudGV4dENvbnRlbnQgPSBgJHttZWFzdXJlbWVudC5oME1lYXN1cmVkLnRvRml4ZWQoMSl9IGttL3MvTXBjYDtcbiAgICB0aGlzLnJlc0gwQXZnLnRleHRDb250ZW50ID0gYE9ic2VydmF0b3J5IEF2ZzogJHthdmdIMC50b0ZpeGVkKDEpfSBrbS9zL01wY2A7XG5cbiAgICB0aGlzLnJlc1NjaWVuY2VOb3RlLmlubmVySFRNTCA9IGA8c3Ryb25nPkRpc2NvdmVyeSBMb2c6PC9zdHJvbmc+ICR7ZXZlbnQuc2NpZW5jZU5vdGV9YDtcbiAgICB0aGlzLm5leHRFdmVudEJ0bi50ZXh0Q29udGVudCA9IGlzRmluYWxFdmVudCA/ICdWaWV3IEh1YmJsZSBSZXBvcnQnIDogJ05leHQgQ29zbWljIEV2ZW50JztcbiAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZVJlc3VsdCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0dsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGhpZGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93Q29tcGxldGUodG90YWxTY29yZTogbnVtYmVyLCBoaWdoU2NvcmU6IG51bWJlciwgYXZnSDA6IG51bWJlciwgZXZlbnRzQ291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY29tcGxldGVTdW1tYXJ5LnRleHRDb250ZW50ID0gYE91dHN0YW5kaW5nIHdvcmssIENvb3JkaW5hdG9yISBZb3UgY29ycmVsYXRlZCBhbGwgJHtldmVudHNDb3VudH0gbmV1dHJvbiBzdGFyIFN0YW5kYXJkIFNpcmVucyBhY3Jvc3MgNDcwIG1pbGxpb24gbGlnaHQteWVhcnMgdG8gYnVpbGQgYW4gaW5kZXBlbmRlbnQgQ29zbWljIEV4cGFuc2lvbiBtZWFzdXJlbWVudC5gO1xuICAgIHRoaXMuY29tcFNjb3JlLnRleHRDb250ZW50ID0gdG90YWxTY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuY29tcEJlc3QudGV4dENvbnRlbnQgPSBgQmVzdDogJHtoaWdoU2NvcmUudG9Mb2NhbGVTdHJpbmcoKX1gO1xuICAgIHRoaXMuY29tcEgwLnRleHRDb250ZW50ID0gYCR7YXZnSDAudG9GaXhlZCgxKX0ga20vcy9NcGNgO1xuICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGhpZGVDb21wbGV0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgQ29zbWljRXZlbnQsXG4gIEV2ZW50TWVhc3VyZW1lbnQsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVQdWJsaWNTdGF0ZSxcbiAgTWlzc2lvblBoYXNlLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IENPU01JQ19FVkVOVFMsIGNvbXB1dGVIdWJibGVIMCwgY29tcHV0ZVZlbG9jaXR5S21TIH0gZnJvbSAnLi4vZGF0YS9ldmVudHMnO1xuaW1wb3J0IHsgQ09OQ0VQVF9DQVJEUyB9IGZyb20gJy4uL2RhdGEvY29uY2VwdHMnO1xuaW1wb3J0IHsgU291bmRFbmdpbmUgfSBmcm9tICcuLi9hdWRpby9zb3VuZEVuZ2luZSc7XG5pbXBvcnQgeyBLaWxvbm92YVBhcnRpY2xlLCBPYnNlcnZhdG9yeVJlbmRlcmVyIH0gZnJvbSAnLi4vcmVuZGVyL29ic2VydmF0b3J5UmVuZGVyZXInO1xuaW1wb3J0IHsgSHVkTWFuYWdlciB9IGZyb20gJy4uL3VpL2h1ZCc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgY29tcGxldGVkRXZlbnRzOiBbXSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbn07XG5cbmNvbnN0IEFMSUdOX1RIUkVTSE9MRCA9IDAuNzg7XG5cbmV4cG9ydCBjbGFzcyBHYW1lQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlcjogT2JzZXJ2YXRvcnlSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzb3VuZDogU291bmRFbmdpbmU7XG4gIHByaXZhdGUgaHVkOiBIdWRNYW5hZ2VyO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IE1pc3Npb25QaGFzZSA9ICdhbGlnbl93YXZlJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzOyAvLyBLZXB0IGZvciBzdGFuZGFyZCBHYW1lUHVibGljU3RhdGUgY29udHJhY3QgKHJld2luZHMgbmV2ZXIgcHVuaXNoISlcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICAvLyBJbnRlcmFjdGl2ZSBhbGlnbm1lbnQgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnWCA9IDAuMjQ7XG4gIHByaXZhdGUgZHJhZ1kgPSAwLjU7XG4gIHByaXZhdGUgcmVkc2hpZnRTbGlkZXIgPSAwLjA4O1xuICBwcml2YXRlIHdhdmVBY2N1cmFjeUxvY2tlZCA9IDA7XG4gIHByaXZhdGUgaXNEcmFnZ2luZyA9IGZhbHNlO1xuICBwcml2YXRlIGFjdGl2ZVBvaW50ZXJJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaXNUb3VjaERldmljZSA9IGZhbHNlO1xuXG4gIC8vIEdlbnRsZSBjb3NtaWMgcmV3aW5kIGFuaW1hdGlvblxuICBwcml2YXRlIGlzUmV3aW5kaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgcmV3aW5kUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIHJld2luZEZyb21YID0gMC4yNDtcbiAgcHJpdmF0ZSByZXdpbmRGcm9tWSA9IDAuNTtcbiAgcHJpdmF0ZSByZXdpbmRUb1ggPSAwLjI0O1xuICBwcml2YXRlIHJld2luZFRvWSA9IDAuNTtcbiAgcHJpdmF0ZSByZXdpbmRGcm9tWiA9IDAuMDg7XG4gIHByaXZhdGUgcmV3aW5kVG9aID0gMC4wODtcbiAgcHJpdmF0ZSBjdXN0b21IaW50VGV4dDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gS2lsb25vdmEgY2VsZWJyYXRpb24gc3RhdGVcbiAgcHJpdmF0ZSBraWxvbm92YUJ1cnN0UHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIGtpbG9ub3ZhUmVzdWx0U2hvd24gPSBmYWxzZTtcbiAgcHJpdmF0ZSBwZW5kaW5nTWVhc3VyZW1lbnQ6IEV2ZW50TWVhc3VyZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtZWFzdXJlbWVudHM6IEV2ZW50TWVhc3VyZW1lbnRbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogS2lsb25vdmFQYXJ0aWNsZVtdID0gW107XG5cbiAgLy8gU2F2ZSBkYXRhICYgY29uY2VwdCB0cmFja2luZ1xuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgcmFmSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RGcmFtZU1zID0gMDtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5pc1RvdWNoRGV2aWNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgT2JzZXJ2YXRvcnlSZW5kZXJlcihjYW52YXMpO1xuICAgIHRoaXMuc291bmQgPSBuZXcgU291bmRFbmdpbmUoKTtcbiAgICB0aGlzLmh1ZCA9IG5ldyBIdWRNYW5hZ2VyKHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnROZXdSdW4oKSxcbiAgICAgIG9uTG9ja0FjdGlvbjogKCkgPT4gdGhpcy5oYW5kbGVMb2NrQWN0aW9uKCksXG4gICAgICBvbkNvbmNlcHREaXNtaXNzOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIH0sXG4gICAgICBvbk5leHRFdmVudDogKCkgPT4gdGhpcy5hZHZhbmNlRXZlbnQoKSxcbiAgICAgIG9uUGxheUFnYWluOiAoKSA9PiB0aGlzLnN0YXJ0TmV3UnVuKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5odWQuc2V0TXV0ZUxhYmVsKG11dGVkKTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFt0aGlzLnJlbmRlcmVyLmxvYWRBc3NldHMoKSwgdGhpcy5zb3VuZC5wcmVsb2FkKCksIHRoaXMuaHlkcmF0ZVNhdmUoKV0pO1xuICAgIHRoaXMuaHVkLnNldE11dGVMYWJlbCh0aGlzLnNvdW5kLmlzTXV0ZWQoKSk7XG4gICAgdGhpcy5iaW5kSW5wdXRMaXN0ZW5lcnMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5odWQuc2hvd1RpdGxlKCk7XG5cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgaGlnaF9zY29yZTogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgICBzYXZlX3Nsb3RfMTogdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpLFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICApO1xuXG4gICAgdGhpcy5sYXN0RnJhbWVNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMubG9vcCh0aGlzLmxhc3RGcmFtZU1zKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+Pignc2F2ZV9zbG90XzEnLCBERUZBVUxUX1NBVkUpO1xuICAgIGNvbnN0IGhpZ2hTY29yZSA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KCdoaWdoX3Njb3JlJywgMCk7XG4gICAgY29uc3QgbWVyZ2VkOiBTYXZlRGF0YSA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KFxuICAgICAgICBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICAgICAgTnVtYmVyLmlzRmluaXRlKGhpZ2hTY29yZSkgPyBOdW1iZXIoaGlnaFNjb3JlKSA6IDBcbiAgICAgICksXG4gICAgICBjb21wbGV0ZWRFdmVudHM6IEFycmF5LmlzQXJyYXkocmF3Py5jb21wbGV0ZWRFdmVudHMpID8gcmF3LmNvbXBsZXRlZEV2ZW50cyA6IFtdLFxuICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdz8uc2VlbkNvbmNlcHRzKSA/IHJhdy5zZWVuQ29uY2VwdHMgOiBbXSxcbiAgICB9O1xuICAgIHRoaXMuc2F2ZURhdGEgPSBtZXJnZWQ7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMgPSBuZXcgU2V0KG1lcmdlZC5zZWVuQ29uY2VwdHMpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIGNvbXBsZXRlZEV2ZW50czogQXJyYXkuZnJvbShcbiAgICAgICAgbmV3IFNldChbLi4udGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRFdmVudHMsIC4uLnRoaXMubWVhc3VyZW1lbnRzLm1hcCgobSkgPT4gbS5ldmVudElkKV0pXG4gICAgICApLFxuICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5mcm9tKHRoaXMuc2VlbkNvbmNlcHRzKSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKTtcbiAgICB0aGlzLnNhdmVEYXRhID0gc25hcDtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnaGlnaF9zY29yZScsIHNuYXAuaGlnaFNjb3JlKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnc2F2ZV9zbG90XzEnLCBzbmFwKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudEV2ZW50KCk6IENvc21pY0V2ZW50IHtcbiAgICByZXR1cm4gQ09TTUlDX0VWRU5UU1tNYXRoLm1pbih0aGlzLmxldmVsSW5kZXgsIENPU01JQ19FVkVOVFMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBdmVyYWdlSDAoKTogbnVtYmVyIHwgbnVsbCB7XG4gICAgaWYgKHRoaXMubWVhc3VyZW1lbnRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3Qgc3VtID0gdGhpcy5tZWFzdXJlbWVudHMucmVkdWNlKChhY2MsIG0pID0+IGFjYyArIG0uaDBNZWFzdXJlZCwgMCk7XG4gICAgcmV0dXJuIHN1bSAvIHRoaXMubWVhc3VyZW1lbnRzLmxlbmd0aDtcbiAgfVxuXG4gIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxldmVsSW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubWVhc3VyZW1lbnRzID0gW107XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmh1ZC5zaG93R2FtZXBsYXkoKTtcbiAgICB0aGlzLmxvYWRFdmVudCgwKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkRXZlbnQoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGV2ID0gdGhpcy5nZXRDdXJyZW50RXZlbnQoKTtcbiAgICB0aGlzLnBoYXNlID0gJ2FsaWduX3dhdmUnO1xuICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgIHRoaXMuaXNSZXdpbmRpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmtpbG9ub3ZhQnVyc3RQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5raWxvbm92YVJlc3VsdFNob3duID0gZmFsc2U7XG4gICAgdGhpcy5wZW5kaW5nTWVhc3VyZW1lbnQgPSBudWxsO1xuICAgIHRoaXMuY3VzdG9tSGludFRleHQgPSBudWxsO1xuXG4gICAgLy8gU3RhcnQgdGhlIGRyYWdnYWJsZSBnb2xkZW4gc2lnbmFsIG5vdGljZWFibHkgb2Zmc2V0IGZyb20gdGFyZ2V0XG4gICAgdGhpcy5kcmFnWCA9IGV2LnRhcmdldFRpbWVOb3JtID4gMC41ID8gMC4yNCA6IDAuNzg7XG4gICAgdGhpcy5kcmFnWSA9IGV2LnJlcXVpcmVzQW1wbGl0dWRlTWF0Y2ggPyAwLjc4IDogMC41O1xuICAgIHRoaXMucmVkc2hpZnRTbGlkZXIgPSAwLjA0O1xuXG4gICAgdGhpcy5odWQudXBkYXRlVG9wSHVkKGV2LCB0aGlzLmxldmVsSW5kZXgsIENPU01JQ19FVkVOVFMubGVuZ3RoLCB0aGlzLnNjb3JlLCB0aGlzLmdldEF2ZXJhZ2VIMCgpKTtcbiAgICB0aGlzLnVwZGF0ZUd1aWRlQW5kVGVsZW1ldHJ5KCk7XG5cbiAgICAvLyBBdXRvbWF0aWNhbGx5IHRyaWdnZXIgZWR1Y2F0aW9uYWwgY29uY2VwdCBkaWFsb2cgd2hlbiBhIG5ldyBzeXN0ZW0gYXBwZWFyc1xuICAgIGlmIChldi5pbnRyb0NvbmNlcHRJZCAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKGV2LmludHJvQ29uY2VwdElkKSkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdChldi5pbnRyb0NvbmNlcHRJZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQ29uY2VwdChjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGNhcmQgPSBDT05DRVBUX0NBUkRTW2NvbmNlcHRJZF07XG4gICAgaWYgKCFjYXJkKSByZXR1cm47XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGNvbmNlcHRJZCk7XG4gICAgdGhpcy5odWQuc2hvd0NvbmNlcHQoY2FyZCk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUNvaGVyZW5jZSgpOiBudW1iZXIge1xuICAgIGNvbnN0IGV2ID0gdGhpcy5nZXRDdXJyZW50RXZlbnQoKTtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2FsaWduX3dhdmUnKSB7XG4gICAgICBjb25zdCBkeCA9IE1hdGguYWJzKHRoaXMuZHJhZ1ggLSBldi50YXJnZXRUaW1lTm9ybSk7XG4gICAgICBjb25zdCB0aW1lU2NvcmUgPSBNYXRoLm1heCgwLCAxIC0gZHggLyAwLjI4KTtcbiAgICAgIGlmICghZXYucmVxdWlyZXNBbXBsaXR1ZGVNYXRjaCkge1xuICAgICAgICByZXR1cm4gTWF0aC5wb3codGltZVNjb3JlLCAxLjE1KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHRhcmdldFkgPSAwLjUgLSAoZXYudGFyZ2V0QW1wTm9ybSAtIDAuNSkgKiAwLjY1O1xuICAgICAgY29uc3QgZHkgPSBNYXRoLmFicyh0aGlzLmRyYWdZIC0gdGFyZ2V0WSk7XG4gICAgICBjb25zdCBhbXBTY29yZSA9IE1hdGgubWF4KDAsIDEgLSBkeSAvIDAuMzYpO1xuICAgICAgcmV0dXJuIE1hdGgucG93KHRpbWVTY29yZSAqIDAuNjUgKyBhbXBTY29yZSAqIDAuMzUsIDEuMSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdjYWxpYnJhdGVfcmVkc2hpZnQnKSB7XG4gICAgICBjb25zdCB0YXJnZXROb3JtID0gTWF0aC5tYXgoMC4wNiwgTWF0aC5taW4oMC45NCwgKGV2LnJlZHNoaWZ0WiAtIDAuMDA0KSAvIDAuMDM2KSk7XG4gICAgICBjb25zdCBkeiA9IE1hdGguYWJzKHRoaXMucmVkc2hpZnRTbGlkZXIgLSB0YXJnZXROb3JtKTtcbiAgICAgIHJldHVybiBNYXRoLm1heCgwLCAxIC0gZHogLyAwLjI2KTtcbiAgICB9XG5cbiAgICByZXR1cm4gMTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZURpc3BsYXllZERlbGF5U2VjKCk6IG51bWJlciB7XG4gICAgY29uc3QgZXYgPSB0aGlzLmdldEN1cnJlbnRFdmVudCgpO1xuICAgIGNvbnN0IGRpZmZOb3JtID0gdGhpcy5kcmFnWCAtIGV2LnRhcmdldFRpbWVOb3JtO1xuICAgIHJldHVybiBldi5nYW1tYURlbGF5U2VjICsgZGlmZk5vcm0gKiAxMi4wO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlQ3VycmVudFJlZHNoaWZ0WigpOiBudW1iZXIge1xuICAgIHJldHVybiAwLjAwNCArIHRoaXMucmVkc2hpZnRTbGlkZXIgKiAwLjAzNjtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlR3VpZGVBbmRUZWxlbWV0cnkoKTogdm9pZCB7XG4gICAgY29uc3QgZXYgPSB0aGlzLmdldEN1cnJlbnRFdmVudCgpO1xuICAgIGNvbnN0IGNvaGVyZW5jZSA9IHRoaXMuY29tcHV0ZUNvaGVyZW5jZSgpO1xuICAgIGNvbnN0IGN1cnJlbnRaID0gdGhpcy5jb21wdXRlQ3VycmVudFJlZHNoaWZ0WigpO1xuICAgIGNvbnN0IGN1cnJlbnRWZWwgPSBjb21wdXRlVmVsb2NpdHlLbVMoY3VycmVudFopO1xuICAgIGNvbnN0IGRlbGF5U2VjID0gdGhpcy5jb21wdXRlRGlzcGxheWVkRGVsYXlTZWMoKTtcblxuICAgIHRoaXMuaHVkLnVwZGF0ZUJvdHRvbVRlbGVtZXRyeSh0aGlzLnBoYXNlLCBldiwgY29oZXJlbmNlLCBkZWxheVNlYywgY3VycmVudFosIGN1cnJlbnRWZWwpO1xuXG4gICAgaWYgKHRoaXMuaXNSZXdpbmRpbmcgJiYgdGhpcy5jdXN0b21IaW50VGV4dCkge1xuICAgICAgdGhpcy5odWQuc2V0R3VpZGVCYW5uZXIoJ0Nvc21pYyBSZXdpbmQnLCB0aGlzLmN1c3RvbUhpbnRUZXh0LCB0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB2ZXJiID0gdGhpcy5pc1RvdWNoRGV2aWNlID8gJ0RyYWcnIDogJ0RyYWcnO1xuICAgIGNvbnN0IHRhcFdvcmQgPSB0aGlzLmlzVG91Y2hEZXZpY2UgPyAnVGFwJyA6ICdDbGljayc7XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2FsaWduX3dhdmUnKSB7XG4gICAgICBpZiAodGhpcy5sZXZlbEluZGV4ID09PSAwKSB7XG4gICAgICAgIGlmIChjb2hlcmVuY2UgPCBBTElHTl9USFJFU0hPTEQpIHtcbiAgICAgICAgICB0aGlzLmh1ZC5zZXRHdWlkZUJhbm5lcihcbiAgICAgICAgICAgICdUdXRvcmlhbCAxLzQnLFxuICAgICAgICAgICAgYCR7dmVyYn0gdGhlIGdsb3dpbmcgZ29sZGVuIEZlcm1pIGJ1cnN0IHJpZ2h0IG9udG8gdGhlICsxLjdzIHRhcmdldCBhZnRlciBMSUdPXHUyMDE5cyBjeWFuIGNoaXJwIHBlYWsuYFxuICAgICAgICAgICk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5odWQuc2V0R3VpZGVCYW5uZXIoXG4gICAgICAgICAgICAnVHV0b3JpYWwgMi80JyxcbiAgICAgICAgICAgIGBBbGlnbmVkISAke3RhcFdvcmR9IFwiTG9jayBTaWduYWxcIiB0byBhbGVydCA3MCBvcHRpY2FsIHRlbGVzY29wZXMgdG93YXJkIGdhbGF4eSAke2V2Lmhvc3RHYWxheHl9LmBcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2LnJlcXVpcmVzQW1wbGl0dWRlTWF0Y2gpIHtcbiAgICAgICAgaWYgKGNvaGVyZW5jZSA8IEFMSUdOX1RIUkVTSE9MRCkge1xuICAgICAgICAgIHRoaXMuaHVkLnNldEd1aWRlQmFubmVyKFxuICAgICAgICAgICAgJ1NpZ25hbCBBbGlnbm1lbnQnLFxuICAgICAgICAgICAgYCR7dmVyYn0gdGhlIGdvbGRlbiBGZXJtaSB3YXZlIGhvcml6b250YWxseSAodGltZSkgJiB2ZXJ0aWNhbGx5IChoZWlnaHQpIHRvIG1hdGNoIExJR09cdTIwMTlzIGNoaXJwLmBcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuaHVkLnNldEd1aWRlQmFubmVyKFxuICAgICAgICAgICAgJ1NpZ25hbCBMb2NrZWQgSW4nLFxuICAgICAgICAgICAgYEdyZWF0IG1hdGNoISAke3RhcFdvcmR9IFwiTG9jayBTaWduYWxcIiB0byBwaW5wb2ludCB0aGUgaG9zdCBnYWxheHkuYFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdjYWxpYnJhdGVfcmVkc2hpZnQnKSB7XG4gICAgICBpZiAodGhpcy5sZXZlbEluZGV4ID09PSAwKSB7XG4gICAgICAgIGlmIChjb2hlcmVuY2UgPCBBTElHTl9USFJFU0hPTEQpIHtcbiAgICAgICAgICB0aGlzLmh1ZC5zZXRHdWlkZUJhbm5lcihcbiAgICAgICAgICAgICdUdXRvcmlhbCAzLzQnLFxuICAgICAgICAgICAgYCR7dmVyYn0gdGhlIGN5YW4gc3BlY3RyYWwgbGluZXMgcmlnaHQgb250byB0aGUgZGFyayByZWRzaGlmdGVkIGdhbGF4eSBiYW5kcyB0byBtZWFzdXJlIHNwZWVkLmBcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuaHVkLnNldEd1aWRlQmFubmVyKFxuICAgICAgICAgICAgJ1R1dG9yaWFsIDQvNCcsXG4gICAgICAgICAgICBgU3BlY3RydW0gbWF0Y2hlZCEgJHt0YXBXb3JkfSBcIk1lYXN1cmUgRXhwYW5zaW9uXCIgdG8gdHJpZ2dlciB0aGUgR29sZGVuIEtpbG9ub3ZhIWBcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmh1ZC5zZXRHdWlkZUJhbm5lcihcbiAgICAgICAgICAnUmVkc2hpZnQgTGFiJyxcbiAgICAgICAgICBjb2hlcmVuY2UgPCBBTElHTl9USFJFU0hPTERcbiAgICAgICAgICAgID8gYCR7dmVyYn0gdGhlIGN5YW4gcmVmZXJlbmNlIHNwZWN0cnVtIG9udG8gJHtldi5ob3N0R2FsYXh5fVx1MjAxOXMgZGFyayBhYnNvcnB0aW9uIGJhbmRzLmBcbiAgICAgICAgICAgIDogYFNwZWN0cnVtIGxvY2tlZCEgJHt0YXBXb3JkfSBcIk1lYXN1cmUgRXhwYW5zaW9uXCIgdG8gcGxvdCB0aGlzIFN0YW5kYXJkIFNpcmVuLmBcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUxvY2tBY3Rpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc1Jld2luZGluZyB8fCB0aGlzLnBoYXNlID09PSAna2lsb25vdmFfYnVyc3QnKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3QgZXYgPSB0aGlzLmdldEN1cnJlbnRFdmVudCgpO1xuICAgIGNvbnN0IGNvaGVyZW5jZSA9IHRoaXMuY29tcHV0ZUNvaGVyZW5jZSgpO1xuXG4gICAgaWYgKGNvaGVyZW5jZSA8IEFMSUdOX1RIUkVTSE9MRCkge1xuICAgICAgLy8gR2VudGxlIENvc21pYyBSZXdpbmQgd2l0aCBhIGZyaWVuZGx5LCBhY3Rpb25hYmxlIGhpbnQhXG4gICAgICB0aGlzLnN0YXJ0Q29zbWljUmV3aW5kKGV2KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2FsaWduX3dhdmUnKSB7XG4gICAgICB0aGlzLndhdmVBY2N1cmFjeUxvY2tlZCA9IGNvaGVyZW5jZTtcbiAgICAgIHRoaXMuc291bmQucGxheUxvY2tDaGltZSgpO1xuICAgICAgdGhpcy5zcGF3blNwYXJrcyh0aGlzLnJlbmRlcmVyLmdldExheW91dCgpLnNjb3BlUmVjdC54ICsgdGhpcy5yZW5kZXJlci5nZXRMYXlvdXQoKS5zY29wZVJlY3QudyAqIHRoaXMuZHJhZ1gsXG4gICAgICAgIHRoaXMucmVuZGVyZXIuZ2V0TGF5b3V0KCkuc2NvcGVSZWN0LnkgKyB0aGlzLnJlbmRlcmVyLmdldExheW91dCgpLnNjb3BlUmVjdC5oICogMC41LCAyNCwgJyM0OGU1ZmYnKTtcbiAgICAgIHRoaXMucGhhc2UgPSAnY2FsaWJyYXRlX3JlZHNoaWZ0JztcbiAgICAgIHRoaXMucmVkc2hpZnRTbGlkZXIgPSAwLjA0O1xuICAgICAgdGhpcy5jdXN0b21IaW50VGV4dCA9IG51bGw7XG4gICAgICB0aGlzLnVwZGF0ZUd1aWRlQW5kVGVsZW1ldHJ5KCk7XG5cbiAgICAgIC8vIEludHJvZHVjZSBLaWxvbm92YSAmIFJlZHNoaWZ0IGNvbmNlcHQgb24gZmlyc3QgYXJyaXZhbCBpbiBQaGFzZSAyXG4gICAgICBpZiAoIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygna2lsb25vdmFfcmVkc2hpZnQnKSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCdraWxvbm92YV9yZWRzaGlmdCcpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2NhbGlicmF0ZV9yZWRzaGlmdCcpIHtcbiAgICAgIHRoaXMudHJpZ2dlcktpbG9ub3ZhU3VjY2VzcyhldiwgY29oZXJlbmNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0Q29zbWljUmV3aW5kKGV2OiBDb3NtaWNFdmVudCk6IHZvaWQge1xuICAgIHRoaXMuaXNSZXdpbmRpbmcgPSB0cnVlO1xuICAgIHRoaXMucmV3aW5kUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuc291bmQucGxheVJld2luZFdob29zaCgpO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdhbGlnbl93YXZlJykge1xuICAgICAgdGhpcy5yZXdpbmRGcm9tWCA9IHRoaXMuZHJhZ1g7XG4gICAgICB0aGlzLnJld2luZEZyb21ZID0gdGhpcy5kcmFnWTtcbiAgICAgIC8vIE51ZGdlIGdlbnRseSBzbGlnaHRseSBiYWNrIHRvd2FyZCBhIGNsZWFuIHN0YXJ0aW5nIGFwcHJvYWNoXG4gICAgICBjb25zdCBkeCA9IGV2LnRhcmdldFRpbWVOb3JtIC0gdGhpcy5kcmFnWDtcbiAgICAgIHRoaXMucmV3aW5kVG9YID0gTWF0aC5tYXgoMC4xMiwgTWF0aC5taW4oMC44OCwgdGhpcy5kcmFnWCAtIE1hdGguc2lnbihkeCB8fCAxKSAqIDAuMDUpKTtcbiAgICAgIHRoaXMucmV3aW5kVG9ZID0gdGhpcy5kcmFnWTtcblxuICAgICAgaWYgKE1hdGguYWJzKGR4KSA+IDAuMDYpIHtcbiAgICAgICAgY29uc3QgZGlyID0gZHggPiAwID8gJ1JJR0hUJyA6ICdMRUZUJztcbiAgICAgICAgdGhpcy5jdXN0b21IaW50VGV4dCA9IGBHZW50bGUgcmV3aW5kISBTbGlkZSB0aGUgZ29sZGVuIEZlcm1pIHdhdmUgc2xpZ2h0bHkgJHtkaXJ9IHRvIGFsaWduIHdpdGggdGhlICske2V2LmdhbW1hRGVsYXlTZWMudG9GaXhlZCgxKX1zIHRhcmdldC5gO1xuICAgICAgfSBlbHNlIGlmIChldi5yZXF1aXJlc0FtcGxpdHVkZU1hdGNoKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldFkgPSAwLjUgLSAoZXYudGFyZ2V0QW1wTm9ybSAtIDAuNSkgKiAwLjY1O1xuICAgICAgICBjb25zdCB2RGlyID0gdGFyZ2V0WSA8IHRoaXMuZHJhZ1kgPyAnVVAnIDogJ0RPV04nO1xuICAgICAgICB0aGlzLmN1c3RvbUhpbnRUZXh0ID0gYFRpbWUgbG9va3MgY2xvc2UhIE5vdyBkcmFnIHRoZSBnb2xkZW4gd2F2ZSBzbGlnaHRseSAke3ZEaXJ9IHRvIG1hdGNoIHRoZSBjaGlycCBhbXBsaXR1ZGUuYDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY3VzdG9tSGludFRleHQgPSBgQWxtb3N0IHRoZXJlISBGaW5lLXR1bmUgdGhlIGdvbGRlbiB3YXZlIHJpZ2h0IG9udG8gdGhlIGRhc2hlZCB0YXJnZXQgbGluZS5gO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB0YXJnZXROb3JtID0gTWF0aC5tYXgoMC4wNiwgTWF0aC5taW4oMC45NCwgKGV2LnJlZHNoaWZ0WiAtIDAuMDA0KSAvIDAuMDM2KSk7XG4gICAgICB0aGlzLnJld2luZEZyb21aID0gdGhpcy5yZWRzaGlmdFNsaWRlcjtcbiAgICAgIGNvbnN0IGR6ID0gdGFyZ2V0Tm9ybSAtIHRoaXMucmVkc2hpZnRTbGlkZXI7XG4gICAgICB0aGlzLnJld2luZFRvWiA9IE1hdGgubWF4KDAuMDIsIE1hdGgubWluKDAuOTUsIHRoaXMucmVkc2hpZnRTbGlkZXIgLSBNYXRoLnNpZ24oZHogfHwgMSkgKiAwLjA1KSk7XG4gICAgICBjb25zdCBkaXIgPSBkeiA+IDAgPyAnUklHSFQgKHJlZGRlciknIDogJ0xFRlQgKGJsdWVyKSc7XG4gICAgICB0aGlzLmN1c3RvbUhpbnRUZXh0ID0gYEdlbnRsZSByZXdpbmQhIFNsaWRlIHRoZSBjeWFuIHNwZWN0cmFsIGxpbmVzIHNsaWdodGx5ICR7ZGlyfSB1bnRpbCB0aGV5IHNpdCBkaXJlY3RseSBvbiB0aGUgZGFyayBiYW5kcy5gO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlR3VpZGVBbmRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlcktpbG9ub3ZhU3VjY2VzcyhldjogQ29zbWljRXZlbnQsIHJlZHNoaWZ0QWNjdXJhY3k6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAna2lsb25vdmFfYnVyc3QnO1xuICAgIHRoaXMua2lsb25vdmFCdXJzdFByb2dyZXNzID0gMC4wMDE7XG4gICAgdGhpcy5raWxvbm92YVJlc3VsdFNob3duID0gZmFsc2U7XG4gICAgdGhpcy5zb3VuZC5wbGF5S2lsb25vdmFCdXJzdCgpO1xuXG4gICAgY29uc3QgY29tYmluZWRBY2N1cmFjeSA9IHRoaXMud2F2ZUFjY3VyYWN5TG9ja2VkICogMC41NSArIHJlZHNoaWZ0QWNjdXJhY3kgKiAwLjQ1O1xuICAgIGNvbnN0IG1lYXN1cmVkWiA9IHRoaXMuY29tcHV0ZUN1cnJlbnRSZWRzaGlmdFooKTtcbiAgICAvLyBTbGlnaHQgcmVhbGlzdGljIHNjYXR0ZXIgd2VpZ2h0ZWQgYnkgYWNjdXJhY3ksIGNlbnRlcmVkIG9uIHRydWUgY29zbW9sb2d5XG4gICAgY29uc3QgZWZmZWN0aXZlWiA9IGV2LnJlZHNoaWZ0WiAqIDAuNzUgKyBtZWFzdXJlZFogKiAwLjI1O1xuICAgIGNvbnN0IHZlbG9jaXR5S21TID0gY29tcHV0ZVZlbG9jaXR5S21TKGVmZmVjdGl2ZVopO1xuICAgIGNvbnN0IGgwTWVhc3VyZWQgPSBjb21wdXRlSHViYmxlSDAodmVsb2NpdHlLbVMsIGV2LmRpc3RhbmNlTXBjKTtcbiAgICBjb25zdCBwb2ludHNFYXJuZWQgPSBNYXRoLnJvdW5kKDYwMCArIGNvbWJpbmVkQWNjdXJhY3kgKiA5MDApO1xuXG4gICAgdGhpcy5zY29yZSArPSBwb2ludHNFYXJuZWQ7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIH1cblxuICAgIGNvbnN0IG1lYXN1cmVtZW50OiBFdmVudE1lYXN1cmVtZW50ID0ge1xuICAgICAgZXZlbnRJZDogZXYuaWQsXG4gICAgICBjb2RlOiBldi5jb2RlLFxuICAgICAgZGlzdGFuY2VNcGM6IGV2LmRpc3RhbmNlTXBjLFxuICAgICAgcmVkc2hpZnRaOiBlZmZlY3RpdmVaLFxuICAgICAgdmVsb2NpdHlLbVMsXG4gICAgICBoME1lYXN1cmVkLFxuICAgICAgd2F2ZUFjY3VyYWN5OiB0aGlzLndhdmVBY2N1cmFjeUxvY2tlZCxcbiAgICAgIHJlZHNoaWZ0QWNjdXJhY3ksXG4gICAgICBjb21iaW5lZEFjY3VyYWN5LFxuICAgICAgcG9pbnRzRWFybmVkLFxuICAgIH07XG5cbiAgICB0aGlzLnBlbmRpbmdNZWFzdXJlbWVudCA9IG1lYXN1cmVtZW50O1xuICAgIHRoaXMubWVhc3VyZW1lbnRzLnB1c2gobWVhc3VyZW1lbnQpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZVRvcEh1ZChldiwgdGhpcy5sZXZlbEluZGV4LCBDT1NNSUNfRVZFTlRTLmxlbmd0aCwgdGhpcy5zY29yZSwgdGhpcy5nZXRBdmVyYWdlSDAoKSk7XG4gICAgdGhpcy5odWQuc2V0R3VpZGVCYW5uZXIoJ0tpbG9ub3ZhIEJ1cnN0IScsIGBHb2xkZW4gaGVhdnkgZWxlbWVudHMgZm9yZ2VkIGluICR7ZXYuaG9zdEdhbGF4eX0hIENhbGN1bGF0aW5nIEhcdTIwODAuLi5gKTtcblxuICAgIC8vIEJ1cnN0IGdvbGRlbiAmIGN5YW4gcGFydGljbGVzIGFjcm9zcyB0aGUgdmlld3BvcnRcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQgfSA9IHRoaXMucmVuZGVyZXIuZ2V0TGF5b3V0KCk7XG4gICAgdGhpcy5zcGF3blNwYXJrcyh3aWR0aCAqIDAuNSwgaGVpZ2h0ICogMC40NiwgODUsICcjZmZiZTNiJyk7XG4gICAgdGhpcy5zcGF3blNwYXJrcyh3aWR0aCAqIDAuNSwgaGVpZ2h0ICogMC40NiwgMzUsICcjNDhlNWZmJyk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZUV2ZW50KCk6IHZvaWQge1xuICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICBpZiAodGhpcy5sZXZlbEluZGV4ICsgMSA8IENPU01JQ19FVkVOVFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRFdmVudCh0aGlzLmxldmVsSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgY29uc3QgYXZnSDAgPSB0aGlzLmdldEF2ZXJhZ2VIMCgpID8/IDcwLjA7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgdGhpcy5odWQuc2hvd0NvbXBsZXRlKHRoaXMuc2NvcmUsIHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlLCBhdmdIMCwgdGhpcy5tZWFzdXJlbWVudHMubGVuZ3RoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb3VudDogbnVtYmVyLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogMjYwO1xuICAgICAgY29uc3QgbWF4TGlmZSA9IDAuNjUgKyBNYXRoLnJhbmRvbSgpICogMC45NTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgc2l6ZTogMS44ICsgTWF0aC5yYW5kb20oKSAqIDMuNCxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRMaXN0ZW5lcnMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKGUucG9pbnRlclR5cGUgPT09ICd0b3VjaCcpIHRoaXMuaXNUb3VjaERldmljZSA9IHRydWU7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmh1ZC5pc01vZGFsT3BlbigpIHx8IHRoaXMuaXNSZXdpbmRpbmcgfHwgdGhpcy5waGFzZSA9PT0gJ2tpbG9ub3ZhX2J1cnN0Jykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHB4ID0gZS5jbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgICAgY29uc3QgcHkgPSBlLmNsaWVudFkgLSByZWN0LnRvcDtcbiAgICAgIGNvbnN0IHNjb3BlID0gdGhpcy5yZW5kZXJlci5nZXRMYXlvdXQoKS5zY29wZVJlY3Q7XG5cbiAgICAgIGlmIChweCA+PSBzY29wZS54IC0gMTYgJiYgcHggPD0gc2NvcGUueCArIHNjb3BlLncgKyAxNiAmJiBweSA+PSBzY29wZS55IC0gMTYgJiYgcHkgPD0gc2NvcGUueSArIHNjb3BlLmggKyAxNikge1xuICAgICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IGUucG9pbnRlcklkO1xuICAgICAgICB0aGlzLmNhbnZhcy5jbGFzc0xpc3QuYWRkKCdkcmFnZ2luZycpO1xuICAgICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZT8uKGUucG9pbnRlcklkKTtcbiAgICAgICAgdGhpcy51cGRhdGVEcmFnRnJvbVBvaW50KHB4LCBweSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZyB8fCAodGhpcy5hY3RpdmVQb2ludGVySWQgIT09IG51bGwgJiYgZS5wb2ludGVySWQgIT09IHRoaXMuYWN0aXZlUG9pbnRlcklkKSkgcmV0dXJuO1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgdGhpcy51cGRhdGVEcmFnRnJvbVBvaW50KGUuY2xpZW50WCAtIHJlY3QubGVmdCwgZS5jbGllbnRZIC0gcmVjdC50b3ApO1xuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kRHJhZyA9IChlOiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nIHx8ICh0aGlzLmFjdGl2ZVBvaW50ZXJJZCAhPT0gbnVsbCAmJiBlLnBvaW50ZXJJZCAhPT0gdGhpcy5hY3RpdmVQb2ludGVySWQpKSByZXR1cm47XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuYWN0aXZlUG9pbnRlcklkID0gbnVsbDtcbiAgICAgIHRoaXMuY2FudmFzLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWdnaW5nJyk7XG4gICAgfTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmREcmFnKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kRHJhZyk7XG5cbiAgICAvLyBLZXlib2FyZCBhY2Nlc3NpYmlsaXR5OiBBcnJvdyBrZXlzIC8gV0FTRCBmaW5lLXR1bmUgc2lnbmFsLCBFbnRlci9TcGFjZSBsb2NrcyBvciBzdGFydHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5odWQuaXNNb2RhbE9wZW4oKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmhhbmRsZUxvY2tBY3Rpb24oKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5odWQuaXNNb2RhbE9wZW4oKSB8fCB0aGlzLmlzUmV3aW5kaW5nIHx8IHRoaXMucGhhc2UgPT09ICdraWxvbm92YV9idXJzdCcpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzdGVwID0gZS5zaGlmdEtleSA/IDAuMDA4IDogMC4wMjU7XG4gICAgICBsZXQgbW92ZWQgPSBmYWxzZTtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnYWxpZ25fd2F2ZScpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgICAgdGhpcy5kcmFnWCA9IE1hdGgubWluKDAuOTIsIHRoaXMuZHJhZ1ggKyBzdGVwKTtcbiAgICAgICAgICBtb3ZlZCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICAgIHRoaXMuZHJhZ1ggPSBNYXRoLm1heCgwLjA4LCB0aGlzLmRyYWdYIC0gc3RlcCk7XG4gICAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgICB9IGVsc2UgaWYgKChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykgJiYgdGhpcy5nZXRDdXJyZW50RXZlbnQoKS5yZXF1aXJlc0FtcGxpdHVkZU1hdGNoKSB7XG4gICAgICAgICAgdGhpcy5kcmFnWSA9IE1hdGgubWF4KDAuMTQsIHRoaXMuZHJhZ1kgLSBzdGVwKTtcbiAgICAgICAgICBtb3ZlZCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSBpZiAoKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpICYmIHRoaXMuZ2V0Q3VycmVudEV2ZW50KCkucmVxdWlyZXNBbXBsaXR1ZGVNYXRjaCkge1xuICAgICAgICAgIHRoaXMuZHJhZ1kgPSBNYXRoLm1pbigwLjg2LCB0aGlzLmRyYWdZICsgc3RlcCk7XG4gICAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdjYWxpYnJhdGVfcmVkc2hpZnQnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICAgIHRoaXMucmVkc2hpZnRTbGlkZXIgPSBNYXRoLm1pbigwLjk4LCB0aGlzLnJlZHNoaWZ0U2xpZGVyICsgc3RlcCk7XG4gICAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgICB0aGlzLnJlZHNoaWZ0U2xpZGVyID0gTWF0aC5tYXgoMC4wLCB0aGlzLnJlZHNoaWZ0U2xpZGVyIC0gc3RlcCk7XG4gICAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChtb3ZlZCkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgY29uc3QgYyA9IHRoaXMuY29tcHV0ZUNvaGVyZW5jZSgpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlEcmFnUmVzb25hbmNlKGMpO1xuICAgICAgICB0aGlzLnVwZGF0ZUd1aWRlQW5kVGVsZW1ldHJ5KCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZURyYWdGcm9tUG9pbnQocHg6IG51bWJlciwgcHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNjb3BlID0gdGhpcy5yZW5kZXJlci5nZXRMYXlvdXQoKS5zY29wZVJlY3Q7XG4gICAgY29uc3Qgbm9ybVggPSBNYXRoLm1heCgwLjA2LCBNYXRoLm1pbigwLjk0LCAocHggLSAoc2NvcGUueCArIDE2KSkgLyBNYXRoLm1heCg0MCwgc2NvcGUudyAtIDMyKSkpO1xuICAgIGNvbnN0IG5vcm1ZID0gTWF0aC5tYXgoMC4xMiwgTWF0aC5taW4oMC44OCwgKHB5IC0gKHNjb3BlLnkgKyAzMCkpIC8gTWF0aC5tYXgoNDAsIHNjb3BlLmggLSA1NCkpKTtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnYWxpZ25fd2F2ZScpIHtcbiAgICAgIHRoaXMuZHJhZ1ggPSBub3JtWDtcbiAgICAgIGlmICh0aGlzLmdldEN1cnJlbnRFdmVudCgpLnJlcXVpcmVzQW1wbGl0dWRlTWF0Y2gpIHtcbiAgICAgICAgdGhpcy5kcmFnWSA9IG5vcm1ZO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2NhbGlicmF0ZV9yZWRzaGlmdCcpIHtcbiAgICAgIC8vIE1hcCBob3Jpem9udGFsIGRyYWcgc21vb3RobHkgb250byByZWRzaGlmdCBzbGlkZXIgKG9mZnNldCBieSBiYXNlIGxpbmUgMC40NClcbiAgICAgIGNvbnN0IHNoaWZ0ID0gKG5vcm1YIC0gMC40NCkgLyAwLjIxO1xuICAgICAgdGhpcy5yZWRzaGlmdFNsaWRlciA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHNoaWZ0KSk7XG4gICAgfVxuXG4gICAgY29uc3QgY29oZXJlbmNlID0gdGhpcy5jb21wdXRlQ29oZXJlbmNlKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5RHJhZ1Jlc29uYW5jZShjb2hlcmVuY2UpO1xuICAgIHRoaXMudXBkYXRlR3VpZGVBbmRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIHRoaXMudGltZSArPSBkdDtcblxuICAgIC8vIFVwZGF0ZSBnZW50bGUgY29zbWljIHJld2luZFxuICAgIGlmICh0aGlzLmlzUmV3aW5kaW5nKSB7XG4gICAgICB0aGlzLnJld2luZFByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5yZXdpbmRQcm9ncmVzcyArIGR0IC8gMC43Mik7XG4gICAgICBjb25zdCBlYXNlID0gMSAtIE1hdGgucG93KDEgLSB0aGlzLnJld2luZFByb2dyZXNzLCAzKTtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnYWxpZ25fd2F2ZScpIHtcbiAgICAgICAgdGhpcy5kcmFnWCA9IHRoaXMucmV3aW5kRnJvbVggKyAodGhpcy5yZXdpbmRUb1ggLSB0aGlzLnJld2luZEZyb21YKSAqIGVhc2U7XG4gICAgICAgIHRoaXMuZHJhZ1kgPSB0aGlzLnJld2luZEZyb21ZICsgKHRoaXMucmV3aW5kVG9ZIC0gdGhpcy5yZXdpbmRGcm9tWSkgKiBlYXNlO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnY2FsaWJyYXRlX3JlZHNoaWZ0Jykge1xuICAgICAgICB0aGlzLnJlZHNoaWZ0U2xpZGVyID0gdGhpcy5yZXdpbmRGcm9tWiArICh0aGlzLnJld2luZFRvWiAtIHRoaXMucmV3aW5kRnJvbVopICogZWFzZTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnJld2luZFByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5pc1Jld2luZGluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLnJld2luZFByb2dyZXNzID0gMDtcbiAgICAgIH1cbiAgICAgIHRoaXMudXBkYXRlR3VpZGVBbmRUZWxlbWV0cnkoKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZ29sZGVuIGtpbG9ub3ZhIGJ1cnN0IGNlbGVicmF0aW9uXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdraWxvbm92YV9idXJzdCcgJiYgdGhpcy5raWxvbm92YUJ1cnN0UHJvZ3Jlc3MgPiAwKSB7XG4gICAgICB0aGlzLmtpbG9ub3ZhQnVyc3RQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMua2lsb25vdmFCdXJzdFByb2dyZXNzICsgZHQgLyAxLjM1KTtcbiAgICAgIGlmICh0aGlzLmtpbG9ub3ZhQnVyc3RQcm9ncmVzcyA+PSAwLjgyICYmICF0aGlzLmtpbG9ub3ZhUmVzdWx0U2hvd24gJiYgdGhpcy5wZW5kaW5nTWVhc3VyZW1lbnQpIHtcbiAgICAgICAgdGhpcy5raWxvbm92YVJlc3VsdFNob3duID0gdHJ1ZTtcbiAgICAgICAgY29uc3QgZXYgPSB0aGlzLmdldEN1cnJlbnRFdmVudCgpO1xuICAgICAgICBjb25zdCBhdmdIMCA9IHRoaXMuZ2V0QXZlcmFnZUgwKCkgPz8gdGhpcy5wZW5kaW5nTWVhc3VyZW1lbnQuaDBNZWFzdXJlZDtcbiAgICAgICAgY29uc3QgaXNGaW5hbCA9IHRoaXMubGV2ZWxJbmRleCA9PT0gQ09TTUlDX0VWRU5UUy5sZW5ndGggLSAxO1xuICAgICAgICB0aGlzLmh1ZC5zaG93UmVzdWx0KGV2LCB0aGlzLnBlbmRpbmdNZWFzdXJlbWVudCwgYXZnSDAsIGlzRmluYWwpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NztcbiAgICAgIHAudnkgKj0gMC45NztcbiAgICAgIHAuYWxwaGEgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgY29uc3QgZXYgPSB0aGlzLmdldEN1cnJlbnRFdmVudCgpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgICBldmVudDogZXYsXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIGRyYWdYOiB0aGlzLmRyYWdYLFxuICAgICAgZHJhZ1k6IHRoaXMuZHJhZ1ksXG4gICAgICByZWRzaGlmdFNsaWRlcjogdGhpcy5yZWRzaGlmdFNsaWRlcixcbiAgICAgIGNvaGVyZW5jZTogdGhpcy5jb21wdXRlQ29oZXJlbmNlKCksXG4gICAgICBpc0RyYWdnaW5nOiB0aGlzLmlzRHJhZ2dpbmcsXG4gICAgICBpc1Jld2luZGluZzogdGhpcy5pc1Jld2luZGluZyxcbiAgICAgIHJld2luZFByb2dyZXNzOiB0aGlzLnJld2luZFByb2dyZXNzLFxuICAgICAga2lsb25vdmFCdXJzdFByb2dyZXNzOiB0aGlzLmtpbG9ub3ZhQnVyc3RQcm9ncmVzcyxcbiAgICAgIHNob3dUdXRvcmlhbEhpbnQ6IHRoaXMubGV2ZWxJbmRleCA9PT0gMCxcbiAgICAgIG1lYXN1cmVtZW50czogdGhpcy5tZWFzdXJlbWVudHMsXG4gICAgICBwYXJ0aWNsZXM6IHRoaXMucGFydGljbGVzLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKG5vd01zOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93TXMgLSB0aGlzLmxhc3RGcmFtZU1zKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gbm93TXM7XG5cbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgZ2V0UHVibGljU3RhdGUoKTogR2FtZVB1YmxpY1N0YXRlIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgbGV2ZWw6IHRoaXMubGV2ZWxJbmRleCArIDEsXG4gICAgICB0b3RhbExldmVsczogQ09TTUlDX0VWRU5UUy5sZW5ndGgsXG4gICAgICBldmVudENvZGU6IHRoaXMuZ2V0Q3VycmVudEV2ZW50KCkuY29kZSxcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgY29oZXJlbmNlOiBNYXRoLnJvdW5kKHRoaXMuY29tcHV0ZUNvaGVyZW5jZSgpICogMTAwKSAvIDEwMCxcbiAgICAgIGgwRXN0aW1hdGU6IHRoaXMuZ2V0QXZlcmFnZUgwKCkgIT09IG51bGwgPyBNYXRoLnJvdW5kKCh0aGlzLmdldEF2ZXJhZ2VIMCgpIGFzIG51bWJlcikgKiAxMCkgLyAxMCA6IG51bGwsXG4gICAgICBldmVudHNDb21wbGV0ZWQ6IHRoaXMubWVhc3VyZW1lbnRzLmxlbmd0aCxcbiAgICAgIGlzUmV3aW5kaW5nOiB0aGlzLmlzUmV3aW5kaW5nLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGRyYWdYOiBNYXRoLnJvdW5kKHRoaXMuZHJhZ1ggKiAxMDAwKSAvIDEwMDAsXG4gICAgICAgIGRyYWdZOiBNYXRoLnJvdW5kKHRoaXMuZHJhZ1kgKiAxMDAwKSAvIDEwMDAsXG4gICAgICAgIHJlZHNoaWZ0U2xpZGVyOiBNYXRoLnJvdW5kKHRoaXMucmVkc2hpZnRTbGlkZXIgKiAxMDAwKSAvIDEwMDAsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbnRyb2xsZXIgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lUHVibGljU3RhdGUge1xuICAgICAgICByZXR1cm4gY29udHJvbGxlci5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBjb250cm9sbGVyLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBjb250cm9sbGVyLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIGNvbnRyb2xsZXIucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIGNvbnRyb2xsZXIucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnROZXdSdW4oKTogdm9pZCB7XG4gICAgICAgIGNvbnRyb2xsZXIuc3RhcnROZXdSdW4oKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucmFmSWQgIT09IG51bGwpIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIGlmICh0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUpIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSgpO1xuICAgIHRoaXMuc291bmQuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgR2FtZUNvbnRyb2xsZXIgfSBmcm9tICcuL2dhbWUvY29udHJvbGxlcic7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgb2ZmbGluZSBmb250cyBiZWZvcmUgZmlyc3QgY2FudmFzIHJlbmRlclxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIHdpdGggZmFsbGJhY2sgZm9udHMgaWYgYnJvd3NlciByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBpZiAoIWNhbnZhcykge1xuICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjZ2FtZS1jYW52YXMgZWxlbWVudCcpO1xuICB9XG5cbiAgY29uc3QgY29udHJvbGxlciA9IG5ldyBHYW1lQ29udHJvbGxlcihjYW52YXMpO1xuICBhd2FpdCBjb250cm9sbGVyLmluaXQoKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztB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
