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
  var AUDIO_TRACKS = {
    bgm: "assets/audio/space_ambient.mp3",
    ping: "assets/audio/radar_ping.wav",
    sample: "assets/audio/cluster_sample.wav",
    anomaly: "assets/audio/anomaly_detect.wav",
    collision: "assets/audio/collision_impact.wav",
    exposure: "assets/audio/exposure_boost.wav",
    click: "assets/audio/ui_click.wav"
  };
  var ObservatoryAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "ghost_galaxy_radar_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load(AUDIO_TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 1200 });
      }
    }
    playPing() {
      this.audio.playSfx("ping", { volume: 0.45, rate: 1, jitter: 0.04 });
    }
    playClusterSample(radialVelocityKmS) {
      const clamped = Math.max(-80, Math.min(80, radialVelocityKmS));
      const rate = 1 + clamped / 80 * 0.28;
      this.audio.playSfx("sample", { volume: 0.62, rate, minGapMs: 50 });
    }
    playAnomalyDetect() {
      this.audio.playSfx("anomaly", { volume: 0.78, rate: 1, minGapMs: 250 });
    }
    playCollisionImpact() {
      this.audio.playSfx("collision", { volume: 0.82, rate: 1, minGapMs: 300 });
    }
    playExposureBoost() {
      this.audio.playSfx("exposure", { volume: 0.58, rate: 1, minGapMs: 200 });
    }
    playUiClick() {
      this.audio.playSfx("click", { volume: 0.38, rate: 1, minGapMs: 35 });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/data/galaxies.ts
  function seededRandom(seed) {
    let s = seed >>> 0;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function buildClusters(galaxyId, count, effectiveRadiusKpc, trueSigmaKmS, seed) {
    const rand = seededRandom(seed);
    const zPattern = [-1.45, 1.38, -0.92, 0.88, -0.42, 0.48, -1.18, 1.15, -0.22, 0.3];
    const clusters = [];
    for (let i = 0; i < count; i++) {
      const baseAngle = i / count * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const radius = effectiveRadiusKpc * (0.55 + rand() * 1.35);
      const z = zPattern[i % zPattern.length] + (rand() - 0.5) * 0.16;
      const radialVelocityKmS = Math.round(z * trueSigmaKmS * 10) / 10;
      const orbitSpeed = (0.04 + rand() * 0.05) * (i % 2 === 0 ? 1 : -1) * (trueSigmaKmS / 25);
      clusters.push({
        id: `${galaxyId}_gc_${i + 1}`,
        xKpc: Math.cos(baseAngle) * radius,
        yKpc: Math.sin(baseAngle) * radius,
        orbitAngle: baseAngle,
        orbitRadiusKpc: radius,
        orbitSpeed: Math.max(-0.18, Math.min(0.18, orbitSpeed)),
        radialVelocityKmS,
        brightness: 0.72 + rand() * 0.28,
        sampled: false,
        sampleAnim: 0
      });
    }
    return clusters;
  }
  function createInitialCatalog() {
    return [
      {
        id: "dragonfly-44",
        name: "Dragonfly 44",
        catalogTag: "DF 44 \xB7 Coma Cluster",
        constellation: "Coma Berenices",
        raDisplay: "13h 00m 58s",
        decDisplay: `+26\xB0 58' 35"`,
        distanceMpc: 101,
        effectiveRadiusKpc: 4.6,
        stellarMassSolar: 3e8,
        trueSigmaKmS: 47,
        trueDarkMatterFraction: 0.999,
        anomalyType: "dark-matter-giant",
        summary: "As wide as the Milky Way, with only 1% as many stars\u2014held together by an enormous invisible dark-matter halo.",
        k12Fact: "Dragonfly 44 is 99.9% dark matter! Without that invisible gravity, its fast-moving star clusters would fly apart into deep space.",
        ellipticity: 0.28,
        positionAngleRad: -0.42,
        exposureBoosted: false,
        exposureLevel: 0.18,
        weighed: false,
        clusters: buildClusters("dragonfly-44", 10, 4.6, 47, 4401)
      },
      {
        id: "ngc1052-df2",
        name: "NGC 1052-DF2",
        catalogTag: "DF2 \xB7 Cetus Group",
        constellation: "Cetus",
        raDisplay: "02h 41m 46s",
        decDisplay: `-08\xB0 24' 09"`,
        distanceMpc: 22.1,
        effectiveRadiusKpc: 2.2,
        stellarMassSolar: 2e8,
        trueSigmaKmS: 8.5,
        trueDarkMatterFraction: 0.02,
        anomalyType: "dark-matter-free",
        summary: "A ghostly galaxy with surprisingly slow-moving star clusters\u2014meaning almost ZERO dark matter!",
        k12Fact: "Astronomers thought every galaxy needed dark matter to form. Finding NGC 1052-DF2 with almost none sparked a cosmic detective story!",
        ellipticity: 0.16,
        positionAngleRad: 0.65,
        exposureBoosted: false,
        exposureLevel: 0.18,
        weighed: false,
        clusters: buildClusters("ngc1052-df2", 10, 2.2, 8.5, 1052)
      },
      {
        id: "ngc1052-df4",
        name: "NGC 1052-DF4",
        catalogTag: "DF4 \xB7 Cetus Group",
        constellation: "Cetus",
        raDisplay: "02h 39m 15s",
        decDisplay: `-08\xB0 06' 57"`,
        distanceMpc: 20,
        effectiveRadiusKpc: 1.6,
        stellarMassSolar: 15e7,
        trueSigmaKmS: 6.8,
        trueDarkMatterFraction: 0.01,
        anomalyType: "dark-matter-free",
        summary: "A second dark-matter-free ghost sitting along the exact same line of galaxies as DF2.",
        k12Fact: 'DF2 and DF4 sit on a straight trail of dwarf galaxies\u2014a key clue that a high-speed "bullet-dwarf" collision stripped their dark matter!',
        ellipticity: 0.12,
        positionAngleRad: 0.24,
        exposureBoosted: false,
        exposureLevel: 0.18,
        weighed: false,
        clusters: buildClusters("ngc1052-df4", 10, 1.6, 6.8, 1054)
      },
      {
        id: "vcc-1287",
        name: "VCC 1287",
        catalogTag: "VCC 1287 \xB7 Virgo Cluster",
        constellation: "Virgo",
        raDisplay: "12h 30m 23s",
        decDisplay: `+13\xB0 58' 56"`,
        distanceMpc: 16.5,
        effectiveRadiusKpc: 3.3,
        stellarMassSolar: 28e6,
        trueSigmaKmS: 33,
        trueDarkMatterFraction: 0.996,
        anomalyType: "dark-matter-giant",
        summary: "A feather-light cloud of stars orbiting inside a giant Virgo Cluster dark-matter halo.",
        k12Fact: "Even with very few visible stars, VCC 1287's globular clusters zip around at over 30 km/s\u2014revealing hundreds of times more hidden mass.",
        ellipticity: 0.22,
        positionAngleRad: -0.88,
        exposureBoosted: false,
        exposureLevel: 0.18,
        weighed: false,
        clusters: buildClusters("vcc-1287", 10, 3.3, 33, 1287)
      }
    ];
  }
  var proceduralCounter = 1;
  function generateProceduralGalaxy() {
    const seed = Date.now() ^ proceduralCounter * 7919;
    const rand = seededRandom(seed);
    const isDarkMatterFree = rand() < 0.45;
    const num = 100 + proceduralCounter * 7 + Math.floor(rand() * 5);
    proceduralCounter += 1;
    const effectiveRadiusKpc = Math.round((1.8 + rand() * 3) * 10) / 10;
    const stellarMassSolar = Math.round((1.2 + rand() * 2.8) * 10) * 1e7;
    const trueSigmaKmS = isDarkMatterFree ? Math.round((6.5 + rand() * 4.5) * 10) / 10 : Math.round((31 + rand() * 22) * 10) / 10;
    const raH = String(Math.floor(rand() * 24)).padStart(2, "0");
    const raM = String(Math.floor(rand() * 60)).padStart(2, "0");
    const raS = String(Math.floor(rand() * 60)).padStart(2, "0");
    const decSign = rand() > 0.5 ? "+" : "-";
    const decD = String(Math.floor(rand() * 45)).padStart(2, "0");
    const decM = String(Math.floor(rand() * 60)).padStart(2, "0");
    const id = `udg-scan-${num}`;
    return {
      id,
      name: `UDG-${num}`,
      catalogTag: `Deep Field Sector ${proceduralCounter - 1}`,
      constellation: isDarkMatterFree ? "Sculptor" : "Fornax",
      raDisplay: `${raH}h ${raM}m ${raS}s`,
      decDisplay: `${decSign}${decD}\xB0 ${decM}' 12"`,
      distanceMpc: Math.round(18 + rand() * 85),
      effectiveRadiusKpc,
      stellarMassSolar,
      trueSigmaKmS,
      trueDarkMatterFraction: isDarkMatterFree ? 0.04 : 0.995,
      anomalyType: isDarkMatterFree ? "dark-matter-free" : "dark-matter-giant",
      summary: isDarkMatterFree ? "A newly discovered ghostly dwarf with suspiciously slow cluster speeds\u2014possibly stripped in an ancient collision." : "A newly discovered faint giant whose fast star clusters point to a massive invisible dark-matter halo.",
      k12Fact: isDarkMatterFree ? "Slow cluster speeds mean visible stars alone can explain the gravity\u2014another dark-matter-free relic!" : "Fast cluster speeds show that invisible dark matter dominates this faint galaxy's gravity.",
      ellipticity: 0.1 + rand() * 0.26,
      positionAngleRad: (rand() - 0.5) * Math.PI,
      exposureBoosted: false,
      exposureLevel: 0.18,
      weighed: false,
      clusters: buildClusters(id, 10, effectiveRadiusKpc, trueSigmaKmS, seed + 17)
    };
  }
  function computeDispersionMetrics(galaxy) {
    const sampled = galaxy.clusters.filter((c) => c.sampled);
    if (sampled.length < 2) {
      return {
        sampledCount: sampled.length,
        sigmaKmS: null,
        totalMassSolar: null,
        darkMatterPct: null
      };
    }
    const mean = sampled.reduce((acc, c) => acc + c.radialVelocityKmS, 0) / sampled.length;
    const variance = sampled.reduce((acc, c) => acc + (c.radialVelocityKmS - mean) ** 2, 0) / (sampled.length - 1);
    const sigmaKmS = Math.sqrt(Math.max(1, variance));
    const enclosedMass = 93e4 * sigmaKmS * sigmaKmS * galaxy.effectiveRadiusKpc;
    const haloBoost = sigmaKmS > 20 ? 18 : 1.15;
    const totalMassSolar = Math.max(galaxy.stellarMassSolar, enclosedMass * haloBoost);
    const dmFraction = Math.max(0, Math.min(0.999, 1 - galaxy.stellarMassSolar / totalMassSolar));
    return {
      sampledCount: sampled.length,
      sigmaKmS,
      totalMassSolar,
      darkMatterPct: dmFraction * 100
    };
  }
  function formatSolarMass(mass) {
    const exp = Math.floor(Math.log10(mass));
    const mantissa = mass / 10 ** exp;
    return `${mantissa.toFixed(1)}\xD710^${exp} M\u2609`;
  }
  var CONCEPT_CARDS = {
    udg_intro: {
      id: "udg_intro",
      eyebrow: "NEW CONCEPT \xB7 ULTRA-DIFFUSE GALAXIES",
      title: 'What is a "Ghost" Ultra-Diffuse Galaxy?',
      body: "Normal galaxies like our Milky Way pack hundreds of billions of stars into a bright spiral. Ultra-Diffuse Galaxies (UDGs) are just as wide, yet contain only about 1% as many stars\u2014making them so faint they look like pale ghosts on ordinary telescope photos.",
      analogy: "Think of a bright city versus a quiet countryside town spread over the exact same land area: same width, far fewer lights!"
    },
    velocity_dispersion: {
      id: "velocity_dispersion",
      eyebrow: "NEW CONCEPT \xB7 VELOCITY DISPERSION (\u03C3)",
      title: "Weighing Invisible Matter With Star Speeds",
      body: "We cannot see dark matter directly, so astronomers measure the speeds of glowing Globular Clusters orbiting a galaxy. Velocity Dispersion (\u03C3) measures how widely those speeds spread out. High \u03C3 means clusters are whipping around fast\u2014so enormous hidden gravity must be holding them in!",
      analogy: "Imagine spinning a ball on a string: the faster the ball whips around, the stronger the pull needed to keep it from flying away. Gravity is the string!"
    },
    dm_free_mystery: {
      id: "dm_free_mystery",
      eyebrow: "COSMIC MYSTERY \xB7 DARK-MATTER-FREE RELICS",
      title: "How Can a Galaxy Have Almost NO Dark Matter?",
      body: 'You just weighed a dark-matter-free galaxy! Its star clusters move so slowly that visible stars alone explain all of its gravity. Astronomers think these rare ghosts formed during a high-speed "Bullet-Dwarf" collision\u2014where two dwarf galaxies smashed together and left their invisible dark-matter halos behind!',
      analogy: "Switch to the COLLISION LAB tab to test this theory yourself: smash two dwarf galaxies at high speed and watch the dark-matter halos detach!"
    },
    collision_lab: {
      id: "collision_lab",
      eyebrow: "ASTROPHYSICS LAB \xB7 BULLET-DWARF COLLISION",
      title: "How Collisions Separate Dark Matter from Stars",
      body: "Dark matter only feels gravity\u2014so when two dwarf galaxies collide at ~300 km/s, their invisible dark-matter halos pass straight through each other like ghosts. Ordinary gas clouds, however, crash together, shock-compress, and slow down in the middle\u2014forming brand-new stars with almost zero dark matter left inside!",
      analogy: "Like two misty clouds of water droplets crashing together: the mist sticks and forms raindrops in the center, while invisible wind gusts keep blowing straight past!"
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Ultra-Diffuse Galaxy (UDG)",
      definition: "A ghostly galaxy that can be as wide as the Milky Way, but has around 100 times fewer stars\u2014requiring special low-surface-brightness telescopes to spot."
    },
    {
      term: "Dark Matter Halo",
      definition: "An invisible cloud of unseen matter surrounding most galaxies. It does not emit or reflect light, but its gravity holds fast-orbiting stars and clusters together."
    },
    {
      term: "Globular Cluster",
      definition: "A tightly packed spherical swarm of hundreds of thousands of ancient stars orbiting a galaxy like tiny luminous satellites."
    },
    {
      term: "Velocity Dispersion (\u03C3)",
      definition: "A measure (in km/s) of how spread out the speeds of orbiting star clusters are. Higher \u03C3 means stronger gravity and a heavier galaxy."
    },
    {
      term: "Kiloparsec (kpc)",
      definition: "An astronomical unit of distance equal to about 3,260 light-years. The Milky Way is roughly 30 kpc wide."
    },
    {
      term: "Bullet-Dwarf Collision",
      definition: "A high-speed head-on crash (~250\u2013350 km/s) between two gas-rich dwarf galaxies. The dark-matter halos pass right through each other while the shocked gas stays behind to form dark-matter-free relic galaxies."
    },
    {
      term: "Low-Surface-Brightness Imaging",
      definition: "A special telescope technique (pioneered by multi-lens arrays like Dragonfly) that cuts down stray glare so ultra-faint clouds of starlight become visible."
    }
  ];

  // src/render/radarRenderer.ts
  var RadarRenderer = class {
    bgStars = [];
    dustOffsets = [];
    constructor() {
      let s = 918273;
      const rand = () => {
        s = s * 1664525 + 1013904223 >>> 0;
        return s / 4294967296;
      };
      for (let i = 0; i < 160; i++) {
        this.bgStars.push({
          nx: rand(),
          ny: rand(),
          size: 0.6 + rand() * 1.4,
          alpha: 0.14 + rand() * 0.42,
          twinklePhase: rand() * Math.PI * 2
        });
      }
      for (let i = 0; i < 140; i++) {
        this.dustOffsets.push({
          angle: rand() * Math.PI * 2,
          r: Math.pow(rand(), 0.78) * 1.9,
          size: 0.8 + rand() * 2.1,
          alpha: 0.08 + rand() * 0.25
        });
      }
    }
    getCamera(width, height, panKpcX, panKpcY, zoom, mode) {
      const rightOffset = width > 900 ? -135 : 0;
      const bottomOffset = width <= 900 ? -42 : 12;
      const minDim = Math.min(width, height);
      const baseSpanKpc = mode === "collision" ? 56 : 24;
      const pxPerKpc = minDim * 0.84 / baseSpanKpc * zoom;
      return {
        centerX: width * 0.5 + rightOffset,
        centerY: height * 0.5 + bottomOffset,
        pxPerKpc,
        panKpcX,
        panKpcY,
        zoom
      };
    }
    kpcToScreen(cam, xKpc, yKpc) {
      return {
        x: cam.centerX + (xKpc - cam.panKpcX) * cam.pxPerKpc,
        y: cam.centerY + (yKpc - cam.panKpcY) * cam.pxPerKpc
      };
    }
    screenToKpc(cam, sx, sy) {
      return {
        xKpc: (sx - cam.centerX) / cam.pxPerKpc + cam.panKpcX,
        yKpc: (sy - cam.centerY) / cam.pxPerKpc + cam.panKpcY
      };
    }
    render(ctx, width, height, timeSec, mode, cam, galaxy, collision, pings, anomalyGlow, pointerScreen, hoveredCluster, isTitleScreen) {
      const bgGrad = ctx.createRadialGradient(
        cam.centerX,
        cam.centerY,
        20,
        cam.centerX,
        cam.centerY,
        Math.max(width, height) * 0.85
      );
      bgGrad.addColorStop(0, "#181d26");
      bgGrad.addColorStop(0.55, "#12161d");
      bgGrad.addColorStop(1, "#0c0f14");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
      this.drawBackgroundStars(ctx, width, height, timeSec);
      this.drawCoordinateRadar(ctx, width, height, cam, timeSec, mode);
      if (mode === "survey") {
        this.drawSurveyGalaxy(ctx, cam, galaxy, timeSec, anomalyGlow, hoveredCluster);
      } else {
        this.drawCollisionSim(ctx, cam, collision, timeSec);
      }
      this.drawPings(ctx, cam, pings);
      if (!isTitleScreen && pointerScreen.active) {
        this.drawCrosshair(ctx, width, height, pointerScreen.x, pointerScreen.y, hoveredCluster !== null);
      }
    }
    drawBackgroundStars(ctx, width, height, timeSec) {
      ctx.save();
      for (const star of this.bgStars) {
        const twinkle = 0.72 + 0.28 * Math.sin(timeSec * 1.4 + star.twinklePhase);
        ctx.fillStyle = `rgba(218, 228, 245, ${(star.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.nx * width, star.ny * height, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawCoordinateRadar(ctx, width, height, cam, timeSec, mode) {
      ctx.save();
      const gridStepKpc = mode === "collision" ? 10 : 5;
      const origin = this.kpcToScreen(cam, 0, 0);
      ctx.strokeStyle = "rgba(160, 178, 206, 0.08)";
      ctx.lineWidth = 1;
      const maxKpcSpan = Math.ceil(Math.max(width, height) / cam.pxPerKpc) + gridStepKpc;
      const startKpc = -Math.ceil(maxKpcSpan / gridStepKpc) * gridStepKpc;
      const endKpc = Math.ceil(maxKpcSpan / gridStepKpc) * gridStepKpc;
      ctx.beginPath();
      for (let k = startKpc; k <= endKpc; k += gridStepKpc) {
        const pX = this.kpcToScreen(cam, k, 0).x;
        if (pX >= 0 && pX <= width) {
          ctx.moveTo(pX, 0);
          ctx.lineTo(pX, height);
        }
        const pY = this.kpcToScreen(cam, 0, k).y;
        if (pY >= 0 && pY <= height) {
          ctx.moveTo(0, pY);
          ctx.lineTo(width, pY);
        }
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(186, 202, 228, 0.17)";
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(origin.x, 0);
      ctx.lineTo(origin.x, height);
      ctx.moveTo(0, origin.y);
      ctx.lineTo(width, origin.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const ringStep = mode === "collision" ? 10 : 4;
      const ringCount = 4;
      ctx.font = '10px "Space Mono", monospace';
      ctx.fillStyle = "rgba(168, 184, 210, 0.42)";
      for (let i = 1; i <= ringCount; i++) {
        const rKpc = i * ringStep;
        const rPx = rKpc * cam.pxPerKpc;
        ctx.strokeStyle = i === ringCount ? "rgba(195, 210, 236, 0.22)" : "rgba(170, 188, 216, 0.13)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(origin.x, origin.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(`${rKpc} kpc`, origin.x + rPx * 0.707 + 5, origin.y - rPx * 0.707 - 4);
      }
      const sweepAngle = timeSec * 0.35 % (Math.PI * 2);
      const maxRingPx = ringCount * ringStep * cam.pxPerKpc;
      const sweepGrad = ctx.createRadialGradient(
        origin.x,
        origin.y,
        0,
        origin.x,
        origin.y,
        maxRingPx
      );
      sweepGrad.addColorStop(0, "rgba(210, 226, 250, 0.09)");
      sweepGrad.addColorStop(1, "rgba(210, 226, 250, 0.0)");
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.arc(origin.x, origin.y, maxRingPx, sweepAngle - 0.32, sweepAngle);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(220, 232, 252, 0.24)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(
        origin.x + Math.cos(sweepAngle) * maxRingPx,
        origin.y + Math.sin(sweepAngle) * maxRingPx
      );
      ctx.stroke();
      ctx.restore();
    }
    drawSurveyGalaxy(ctx, cam, galaxy, timeSec, anomalyGlow, hoveredCluster) {
      const origin = this.kpcToScreen(cam, 0, 0);
      const rePx = galaxy.effectiveRadiusKpc * cam.pxPerKpc;
      const exp = galaxy.exposureLevel;
      ctx.save();
      ctx.translate(origin.x, origin.y);
      ctx.rotate(galaxy.positionAngleRad);
      if (galaxy.weighed || anomalyGlow > 0.01) {
        const auraStrength = Math.max(anomalyGlow, galaxy.weighed ? 0.55 : 0);
        const haloRadius = galaxy.anomalyType === "dark-matter-giant" ? rePx * 3.1 : rePx * 1.9;
        const pulse = 0.92 + 0.08 * Math.sin(timeSec * 2.4);
        const auraGrad = ctx.createRadialGradient(0, 0, rePx * 0.2, 0, 0, haloRadius * pulse);
        if (galaxy.anomalyType === "dark-matter-giant") {
          auraGrad.addColorStop(0, `rgba(175, 208, 245, ${(0.22 * auraStrength).toFixed(3)})`);
          auraGrad.addColorStop(0.55, `rgba(140, 182, 230, ${(0.14 * auraStrength).toFixed(3)})`);
          auraGrad.addColorStop(1, "rgba(140, 182, 230, 0)");
        } else {
          auraGrad.addColorStop(0, `rgba(244, 240, 230, ${(0.24 * auraStrength).toFixed(3)})`);
          auraGrad.addColorStop(0.6, `rgba(220, 228, 242, ${(0.1 * auraStrength).toFixed(3)})`);
          auraGrad.addColorStop(1, "rgba(220, 228, 242, 0)");
        }
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, haloRadius * pulse, 0, Math.PI * 2);
        ctx.fill();
        if (galaxy.anomalyType === "dark-matter-giant") {
          ctx.strokeStyle = `rgba(182, 212, 248, ${(0.45 * auraStrength).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, rePx * 2.55, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.save();
      ctx.scale(1, 1 - galaxy.ellipticity);
      const cloudRadius = rePx * 2.15;
      const cloudGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, cloudRadius);
      cloudGrad.addColorStop(0, `rgba(236, 242, 252, ${(0.46 * exp).toFixed(3)})`);
      cloudGrad.addColorStop(0.32, `rgba(202, 214, 234, ${(0.28 * exp).toFixed(3)})`);
      cloudGrad.addColorStop(0.7, `rgba(155, 172, 198, ${(0.11 * exp).toFixed(3)})`);
      cloudGrad.addColorStop(1, "rgba(130, 148, 176, 0)");
      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.arc(0, 0, cloudRadius, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 1; i <= 3; i++) {
        ctx.strokeStyle = `rgba(220, 232, 250, ${((0.22 - i * 0.05) * exp).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, rePx * (0.55 * i), 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const d of this.dustOffsets) {
        const a = d.angle + timeSec * 0.015;
        const px = Math.cos(a) * d.r * rePx;
        const py = Math.sin(a) * d.r * rePx;
        ctx.fillStyle = `rgba(235, 242, 255, ${(d.alpha * exp).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
      for (const c of galaxy.clusters) {
        const pos = this.kpcToScreen(cam, c.xKpc, c.yKpc);
        const isHovered = hoveredCluster?.id === c.id;
        const glowRadius = isHovered ? 16 : c.sampled ? 13 : 10;
        const isBlueShift = c.radialVelocityKmS < 0;
        const coreColor = c.sampled ? isBlueShift ? "#a9d4f5" : "#f0c4ae" : "#eef4ff";
        const gcGrad = ctx.createRadialGradient(pos.x, pos.y, 0.5, pos.x, pos.y, glowRadius);
        gcGrad.addColorStop(0, coreColor);
        gcGrad.addColorStop(
          0.38,
          c.sampled ? isBlueShift ? "rgba(138, 194, 238, 0.45)" : "rgba(232, 178, 150, 0.45)" : `rgba(218, 230, 250, ${(0.32 + 0.25 * exp).toFixed(3)})`
        );
        gcGrad.addColorStop(1, "rgba(218, 230, 250, 0)");
        ctx.fillStyle = gcGrad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, c.sampled ? 3.2 : 2.6, 0, Math.PI * 2);
        ctx.fill();
        if (c.sampled) {
          ctx.strokeStyle = isBlueShift ? "rgba(162, 212, 248, 0.85)" : "rgba(240, 196, 174, 0.85)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 9, 0, Math.PI * 2);
          ctx.stroke();
          const sign = c.radialVelocityKmS >= 0 ? "+" : "";
          ctx.font = '10px "Space Mono", monospace';
          ctx.fillStyle = coreColor;
          ctx.fillText(
            `${sign}${c.radialVelocityKmS.toFixed(0)} km/s`,
            pos.x + 12,
            pos.y + 3
          );
        } else {
          const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3 + c.orbitAngle * 2);
          ctx.strokeStyle = isHovered ? "rgba(255, 255, 255, 0.95)" : `rgba(215, 228, 250, ${(0.28 + 0.3 * pulse * exp).toFixed(3)})`;
          ctx.lineWidth = isHovered ? 1.8 : 1;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, isHovered ? 13 : 8.5 + pulse * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.font = '11px "Space Mono", monospace';
      ctx.fillStyle = "rgba(224, 234, 250, 0.72)";
      ctx.fillText(galaxy.name.toUpperCase(), origin.x + 10, origin.y - rePx - 10);
    }
    drawCollisionSim(ctx, cam, sim, timeSec) {
      ctx.save();
      if (!sim.running && !sim.completed) {
        const aStart = this.kpcToScreen(cam, sim.haloA.x, sim.haloA.y);
        const bStart = this.kpcToScreen(cam, sim.haloB.x, sim.haloB.y);
        const aEnd = this.kpcToScreen(cam, 6, sim.haloA.y);
        const bEnd = this.kpcToScreen(cam, -6, sim.haloB.y);
        ctx.strokeStyle = "rgba(212, 226, 248, 0.32)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(aStart.x, aStart.y);
        ctx.lineTo(aEnd.x, aEnd.y);
        ctx.moveTo(bStart.x, bStart.y);
        ctx.lineTo(bEnd.x, bEnd.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (sim.shockFlash > 0.01) {
        const cPos = this.kpcToScreen(cam, 0, 0);
        const maxR = (1.15 - sim.shockFlash) * 18 * cam.pxPerKpc;
        const shockGrad = ctx.createRadialGradient(cPos.x, cPos.y, 0, cPos.x, cPos.y, Math.max(10, maxR));
        shockGrad.addColorStop(0, `rgba(245, 250, 255, ${(0.55 * sim.shockFlash).toFixed(3)})`);
        shockGrad.addColorStop(0.55, `rgba(195, 220, 250, ${(0.28 * sim.shockFlash).toFixed(3)})`);
        shockGrad.addColorStop(1, "rgba(180, 208, 245, 0)");
        ctx.fillStyle = shockGrad;
        ctx.beginPath();
        ctx.arc(cPos.x, cPos.y, Math.max(10, maxR), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(240, 247, 255, ${(0.8 * sim.shockFlash).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cPos.x, cPos.y, Math.max(8, maxR * 0.85), 0, Math.PI * 2);
        ctx.stroke();
      }
      if (sim.impactTriggered && sim.haloSeparationKpc > 1.5) {
        const drawTether = (halo, core) => {
          const hp = this.kpcToScreen(cam, halo.x, halo.y);
          const cp = this.kpcToScreen(cam, core.x, core.y);
          ctx.strokeStyle = "rgba(166, 204, 244, 0.38)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(cp.x, cp.y);
          ctx.lineTo(hp.x, hp.y);
          ctx.stroke();
          ctx.setLineDash([]);
        };
        drawTether(sim.haloA, sim.coreA);
        drawTether(sim.haloB, sim.coreB);
      }
      const drawHaloRing = (halo, label) => {
        const p = this.kpcToScreen(cam, halo.x, halo.y);
        const rPx = 8.4 * cam.pxPerKpc;
        const grad = ctx.createRadialGradient(p.x, p.y, rPx * 0.1, p.x, p.y, rPx);
        grad.addColorStop(0, "rgba(154, 192, 236, 0.16)");
        grad.addColorStop(0.6, "rgba(132, 174, 224, 0.10)");
        grad.addColorStop(1, "rgba(132, 174, 224, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(162, 202, 244, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, rPx * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '10px "Space Mono", monospace';
        ctx.fillStyle = "rgba(176, 210, 248, 0.88)";
        ctx.fillText(label, p.x - 28, p.y - rPx * 0.85 - 7);
      };
      drawHaloRing(sim.haloA, "DM HALO A");
      drawHaloRing(sim.haloB, "DM HALO B");
      for (const pt of sim.particles) {
        const sp = this.kpcToScreen(cam, pt.x, pt.y);
        ctx.fillStyle = pt.kind === "dm" ? `rgba(155, 196, 238, ${pt.alpha.toFixed(2)})` : `rgba(246, 240, 226, ${pt.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const relic of sim.relics) {
        const rp = this.kpcToScreen(cam, relic.x, relic.y);
        const rPx = relic.radius * cam.pxPerKpc;
        const shimmer = 0.88 + 0.12 * Math.sin(timeSec * 4 + relic.x);
        const rg = ctx.createRadialGradient(rp.x, rp.y, 1, rp.x, rp.y, rPx * 1.9 * shimmer);
        rg.addColorStop(0, "rgba(255, 253, 245, 0.92)");
        rg.addColorStop(0.42, "rgba(235, 240, 250, 0.45)");
        rg.addColorStop(1, "rgba(220, 232, 252, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rPx * 1.9 * shimmer, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rPx * 0.95, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '10px "Space Mono", monospace';
        ctx.fillStyle = "#ffffff";
        ctx.fillText(relic.label, rp.x - 36, rp.y + rPx + 14);
      }
      const lx = 20;
      const ly = 86;
      ctx.fillStyle = "rgba(16, 20, 28, 0.78)";
      ctx.strokeStyle = "rgba(186, 202, 228, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(lx, ly, 210, 56, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = '11px "Space Mono", monospace';
      ctx.strokeStyle = "rgba(162, 202, 244, 0.85)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(lx + 18, ly + 20, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#b9d7f5";
      ctx.fillText("Dark Matter Halo", lx + 32, ly + 24);
      ctx.fillStyle = "#f6f0e2";
      ctx.beginPath();
      ctx.arc(lx + 18, ly + 40, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#eef3fb";
      ctx.fillText("Visible Stars & Gas", lx + 32, ly + 44);
      ctx.restore();
    }
    drawPings(ctx, cam, pings) {
      ctx.save();
      for (const ping of pings) {
        const t = ping.age / ping.maxAge;
        const p = this.kpcToScreen(cam, ping.xKpc, ping.yKpc);
        const rPx = ping.maxRadiusKpc * cam.pxPerKpc * t;
        const alpha = Math.max(0, 1 - t);
        ctx.strokeStyle = ping.color.replace("ALPHA", (alpha * 0.85).toFixed(3));
        ctx.lineWidth = 1.6 * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(2, rPx), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawCrosshair(ctx, width, height, x, y, lockedOn) {
      ctx.save();
      ctx.strokeStyle = lockedOn ? "rgba(244, 249, 255, 0.55)" : "rgba(186, 202, 228, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, y - 16);
      ctx.moveTo(x, y + 16);
      ctx.lineTo(x, height);
      ctx.moveTo(0, y);
      ctx.lineTo(x - 16, y);
      ctx.moveTo(x + 16, y);
      ctx.lineTo(width, y);
      ctx.stroke();
      ctx.strokeStyle = lockedOn ? "rgba(255, 255, 255, 0.9)" : "rgba(216, 228, 248, 0.55)";
      ctx.lineWidth = lockedOn ? 1.5 : 1.1;
      ctx.beginPath();
      ctx.arc(x, y, lockedOn ? 15 : 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };

  // src/sim/collisionSim.ts
  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function createCollisionState(impactVelocityKmS = 320, impactOffsetKpc = 2) {
    const rand = seeded(2026);
    const startX = 24;
    const halfOffset = impactOffsetKpc * 0.5;
    const vKpcPerSec = impactVelocityKmS / 300 * 7.2;
    const particles = [];
    const spawnGalaxyParticles = (parentIndex, cx, cy, vx) => {
      for (let i = 0; i < 80; i++) {
        const a = rand() * Math.PI * 2;
        const r = 1.6 + Math.pow(rand(), 0.72) * 8.2;
        particles.push({
          x: cx + Math.cos(a) * r,
          y: cy + Math.sin(a) * r,
          vx: vx + (rand() - 0.5) * 0.6,
          vy: (rand() - 0.5) * 0.6,
          kind: "dm",
          parentIndex,
          size: 1.4 + rand() * 1.8,
          alpha: 0.28 + rand() * 0.32
        });
      }
      for (let i = 0; i < 65; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 1.1) * 4.4;
        particles.push({
          x: cx + Math.cos(a) * r,
          y: cy + Math.sin(a) * r,
          vx: vx + (rand() - 0.5) * 0.45,
          vy: (rand() - 0.5) * 0.45,
          kind: "gas",
          parentIndex,
          size: 1.5 + rand() * 2,
          alpha: 0.55 + rand() * 0.4
        });
      }
    };
    spawnGalaxyParticles(0, -startX, -halfOffset, vKpcPerSec);
    spawnGalaxyParticles(1, startX, halfOffset, -vKpcPerSec);
    return {
      running: false,
      completed: false,
      impactVelocityKmS,
      impactOffsetKpc,
      elapsedMyr: 0,
      impactTriggered: false,
      shockFlash: 0,
      haloA: { x: -startX, y: -halfOffset, vx: vKpcPerSec, vy: 0 },
      haloB: { x: startX, y: halfOffset, vx: -vKpcPerSec, vy: 0 },
      coreA: { x: -startX, y: -halfOffset, vx: vKpcPerSec, vy: 0 },
      coreB: { x: startX, y: halfOffset, vx: -vKpcPerSec, vy: 0 },
      relics: [],
      particles,
      haloSeparationKpc: 0,
      relicDarkMatterPct: 85,
      outcomeType: "idle",
      outcomeText: "Ready to launch. Adjust velocity and offset, then press LAUNCH."
    };
  }
  function stepCollisionState(state, dt) {
    let impactJustHappened = false;
    let completedJustNow = false;
    if (state.shockFlash > 0) {
      state.shockFlash = Math.max(0, state.shockFlash - dt * 0.9);
    }
    if (!state.running || state.completed) {
      return { impactJustHappened, completedJustNow };
    }
    const clampedDt = Math.min(dt, 0.05);
    state.elapsedMyr += clampedDt * 22;
    const isHighSpeed = state.impactVelocityKmS >= 230;
    const isDirectHit = state.impactOffsetKpc <= 6.5;
    const isSlowMerger = state.impactVelocityKmS < 195 && state.impactOffsetKpc <= 7.5;
    const coreDist = Math.hypot(
      state.coreB.x - state.coreA.x,
      state.coreB.y - state.coreA.y
    );
    if (!state.impactTriggered && coreDist < Math.max(4.8, state.impactOffsetKpc + 2.2)) {
      state.impactTriggered = true;
      state.shockFlash = 1;
      impactJustHappened = true;
      if (isHighSpeed && isDirectHit) {
        state.coreA.vx *= 0.14;
        state.coreB.vx *= 0.14;
        state.coreA.vy = -0.35;
        state.coreB.vy = 0.35;
        state.haloA.vx *= 0.92;
        state.haloB.vx *= 0.92;
        state.relics = [
          { x: -3.2, y: -0.6, radius: 2.3, label: "DF2-like Relic", glow: 1 },
          { x: 3.4, y: 0.7, radius: 1.9, label: "DF4-like Relic", glow: 1 }
        ];
        state.outcomeType = "bullet-relic";
        state.outcomeText = "SEPARATION ACTIVE! Dark-matter halos passed right through, leaving shocked gas to condense into dark-matter-free relics!";
      } else if (isSlowMerger) {
        state.haloA.vx *= 0.22;
        state.haloB.vx *= 0.22;
        state.coreA.vx *= 0.18;
        state.coreB.vx *= 0.18;
        state.outcomeType = "slow-merger";
        state.outcomeText = "SLOW MERGER: Impact speed was too low\u2014gravity pulled both dark-matter halos and stars into one merged galaxy.";
      } else {
        state.haloA.vx *= 0.94;
        state.haloB.vx *= 0.94;
        state.coreA.vx *= 0.82;
        state.coreB.vx *= 0.82;
        state.haloA.vy = 0.55;
        state.haloB.vy = -0.55;
        state.coreA.vy = 0.45;
        state.coreB.vy = -0.45;
        state.outcomeType = "grazing-flyby";
        state.outcomeText = "GRAZING FLYBY: Impact offset was too wide for a strong shock. Both galaxies kept most of their dark matter.";
      }
    }
    const drag = state.outcomeType === "slow-merger" ? Math.exp(-clampedDt * 1.15) : 1;
    state.haloA.vx *= drag;
    state.haloB.vx *= drag;
    state.haloA.x += state.haloA.vx * clampedDt;
    state.haloA.y += state.haloA.vy * clampedDt;
    state.haloB.x += state.haloB.vx * clampedDt;
    state.haloB.y += state.haloB.vy * clampedDt;
    const coreDrag = state.impactTriggered && state.outcomeType !== "grazing-flyby" ? Math.exp(-clampedDt * 0.9) : 1;
    state.coreA.vx *= coreDrag;
    state.coreB.vx *= coreDrag;
    state.coreA.x += state.coreA.vx * clampedDt;
    state.coreA.y += state.coreA.vy * clampedDt;
    state.coreB.x += state.coreB.vx * clampedDt;
    state.coreB.y += state.coreB.vy * clampedDt;
    if (state.relics.length >= 2) {
      state.relics[0].x -= 0.42 * clampedDt;
      state.relics[0].y -= 0.08 * clampedDt;
      state.relics[1].x += 0.44 * clampedDt;
      state.relics[1].y += 0.09 * clampedDt;
    }
    for (const p of state.particles) {
      if (p.kind === "dm") {
        const target = p.parentIndex === 0 ? state.haloA : state.haloB;
        const dx = target.x - p.x;
        const dy = target.y - p.y;
        p.vx += dx * 0.55 * clampedDt;
        p.vy += dy * 0.55 * clampedDt;
        p.vx += (target.vx - p.vx) * 2.2 * clampedDt;
        p.vy += (target.vy - p.vy) * 2.2 * clampedDt;
      } else {
        let targetX = p.parentIndex === 0 ? state.coreA.x : state.coreB.x;
        let targetY = p.parentIndex === 0 ? state.coreA.y : state.coreB.y;
        let targetVx = p.parentIndex === 0 ? state.coreA.vx : state.coreB.vx;
        let targetVy = p.parentIndex === 0 ? state.coreA.vy : state.coreB.vy;
        if (state.outcomeType === "bullet-relic" && state.relics.length >= 2) {
          const relic = state.relics[p.parentIndex];
          targetX = relic.x;
          targetY = relic.y;
          targetVx = 0;
          targetVy = 0;
        }
        const dx = targetX - p.x;
        const dy = targetY - p.y;
        p.vx += dx * 1.45 * clampedDt;
        p.vy += dy * 1.45 * clampedDt;
        p.vx += (targetVx - p.vx) * 2.8 * clampedDt;
        p.vy += (targetVy - p.vy) * 2.8 * clampedDt;
      }
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
    }
    if (state.impactTriggered) {
      const sepA = Math.hypot(state.haloA.x - state.coreA.x, state.haloA.y - state.coreA.y);
      const sepB = Math.hypot(state.haloB.x - state.coreB.x, state.haloB.y - state.coreB.y);
      state.haloSeparationKpc = Math.round((sepA + sepB) * 0.5 * 10) / 10;
      if (state.outcomeType === "bullet-relic") {
        const stripRatio = Math.min(1, state.haloSeparationKpc / 14);
        state.relicDarkMatterPct = Math.max(2, Math.round(85 - stripRatio * 83));
      } else if (state.outcomeType === "slow-merger") {
        state.relicDarkMatterPct = 86;
      } else {
        state.relicDarkMatterPct = Math.max(58, Math.round(85 - state.haloSeparationKpc * 1.8));
      }
    }
    if (state.elapsedMyr >= 175 || Math.abs(state.haloA.x) > 34) {
      state.running = false;
      state.completed = true;
      completedJustNow = true;
      if (state.outcomeType === "bullet-relic") {
        state.outcomeText = "SUCCESS! Dark-matter halos detached cleanly, leaving dark-matter-free relics (like DF2 & DF4) behind!";
      }
    }
    return { impactJustHappened, completedJustNow };
  }

  // src/ui/hud.ts
  var ObservatoryHud = class {
    constructor(cb) {
      this.cb = cb;
      this.populateGlossary();
      this.bindEvents();
      if (window.innerWidth <= 900) {
        this.panelCollapsed = true;
        this.instrumentPanel.classList.add("collapsed");
        this.panelToggleBtn.setAttribute("aria-expanded", "false");
        this.panelToggleBtn.textContent = "INSTRUMENTS \u25B4";
      }
    }
    cb;
    titleOverlay = document.getElementById("title-overlay");
    hudRoot = document.getElementById("hud-root");
    tabSurvey = document.getElementById("tab-survey");
    tabCollision = document.getElementById("tab-collision");
    collisionBadge = document.getElementById("collision-badge");
    hudDiscoveries = document.getElementById("hud-discoveries");
    hudRank = document.getElementById("hud-rank");
    btnMute = document.getElementById("btn-mute");
    btnGlossary = document.getElementById("btn-glossary");
    guideBanner = document.getElementById("guide-banner");
    guideStepBadge = document.getElementById("guide-step-badge");
    guideText = document.getElementById("guide-text");
    anomalyBanner = document.getElementById("anomaly-banner");
    anomalyKicker = document.getElementById("anomaly-kicker");
    anomalyTitle = document.getElementById("anomaly-title");
    anomalySub = document.getElementById("anomaly-sub");
    coordRadec = document.getElementById("coord-radec");
    coordOffset = document.getElementById("coord-offset");
    panelToggleBtn = document.getElementById("btn-panel-toggle");
    instrumentPanel = document.getElementById("instrument-panel");
    panelSurvey = document.getElementById("panel-survey");
    panelCollision = document.getElementById("panel-collision");
    targetName = document.getElementById("target-name");
    targetStatus = document.getElementById("target-status");
    targetSelector = document.getElementById("target-selector");
    btnExposure = document.getElementById("btn-exposure");
    btnWeigh = document.getElementById("btn-weigh");
    clusterCount = document.getElementById("cluster-count");
    metricSigma = document.getElementById("metric-sigma");
    metricDm = document.getElementById("metric-dm");
    metricTotalMass = document.getElementById("metric-total-mass");
    metricStarMass = document.getElementById("metric-star-mass");
    dispersionCanvas = document.getElementById("dispersion-canvas");
    collisionClock = document.getElementById("collision-clock");
    sliderVelocity = document.getElementById("slider-velocity");
    sliderOffset = document.getElementById("slider-offset");
    valVelocity = document.getElementById("val-velocity");
    valOffset = document.getElementById("val-offset");
    metricSep = document.getElementById("metric-sep");
    metricRelicDm = document.getElementById("metric-relic-dm");
    collisionOutcome = document.getElementById("collision-outcome");
    btnLaunch = document.getElementById("btn-launch");
    conceptModal = document.getElementById("concept-modal");
    conceptEyebrow = document.getElementById("concept-eyebrow");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptAnalogy = document.getElementById("concept-analogy");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    anomalyHideTimer = null;
    panelCollapsed = false;
    bindEvents() {
      document.getElementById("btn-start").addEventListener("click", () => this.cb.onStart());
      this.tabSurvey.addEventListener("click", () => this.cb.onModeChange("survey"));
      this.tabCollision.addEventListener("click", () => this.cb.onModeChange("collision"));
      this.btnExposure.addEventListener("click", () => this.cb.onEnhanceExposure());
      document.getElementById("btn-scan-new").addEventListener("click", () => this.cb.onScanNew());
      this.btnWeigh.addEventListener("click", () => this.cb.onWeighGalaxy());
      document.getElementById("btn-zoom-in").addEventListener("click", () => this.cb.onZoom(0.25));
      document.getElementById("btn-zoom-out").addEventListener("click", () => this.cb.onZoom(-0.25));
      document.getElementById("btn-center").addEventListener("click", () => this.cb.onCenter());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      document.getElementById("btn-guide-skip").addEventListener("click", () => this.cb.onSkipGuide());
      this.sliderVelocity.addEventListener("input", () => {
        const v = Number(this.sliderVelocity.value);
        this.valVelocity.textContent = `${v} km/s`;
        this.cb.onVelocityChange(v);
      });
      this.sliderOffset.addEventListener("input", () => {
        const o = Number(this.sliderOffset.value);
        this.valOffset.textContent = `${o.toFixed(1)} kpc`;
        this.cb.onOffsetChange(o);
      });
      document.querySelectorAll(".preset-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const vel = Number(btn.dataset.vel || 320);
          const off = Number(btn.dataset.off || 2);
          this.sliderVelocity.value = String(vel);
          this.sliderOffset.value = String(off);
          this.valVelocity.textContent = `${vel} km/s`;
          this.valOffset.textContent = `${off.toFixed(1)} kpc`;
          this.cb.onVelocityChange(vel);
          this.cb.onOffsetChange(off);
        });
      });
      this.btnLaunch.addEventListener("click", () => this.cb.onLaunchCollision());
      document.getElementById("btn-reset-sim").addEventListener("click", () => this.cb.onResetCollision());
      document.getElementById("btn-concept-close").addEventListener("click", () => {
        this.conceptModal.classList.add("hidden");
        this.hudRoot.classList.remove("hidden");
        this.cb.onConceptClosed();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.hudRoot.classList.add("hidden");
        this.glossaryModal.classList.remove("hidden");
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.glossaryModal.classList.add("hidden");
        this.hudRoot.classList.remove("hidden");
      });
      this.panelToggleBtn.addEventListener("click", () => {
        this.panelCollapsed = !this.panelCollapsed;
        this.instrumentPanel.classList.toggle("collapsed", this.panelCollapsed);
        this.panelToggleBtn.setAttribute("aria-expanded", String(!this.panelCollapsed));
        this.panelToggleBtn.textContent = this.panelCollapsed ? "INSTRUMENTS \u25B4" : "INSTRUMENTS \u25BE";
      });
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const item of GLOSSARY_ENTRIES) {
        const el = document.createElement("div");
        el.className = "glossary-item";
        el.innerHTML = `<div class="glossary-term">${item.term}</div><div class="glossary-def">${item.definition}</div>`;
        this.glossaryList.appendChild(el);
      }
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
    }
    setMode(mode) {
      const isSurvey = mode === "survey";
      this.tabSurvey.classList.toggle("active", isSurvey);
      this.tabSurvey.setAttribute("aria-selected", String(isSurvey));
      this.tabCollision.classList.toggle("active", !isSurvey);
      this.tabCollision.setAttribute("aria-selected", String(!isSurvey));
      this.panelSurvey.classList.toggle("hidden", !isSurvey);
      this.panelCollision.classList.toggle("hidden", isSurvey);
      if (!isSurvey) {
        this.collisionBadge.classList.add("hidden");
      }
    }
    showCollisionNewBadge(show) {
      this.collisionBadge.classList.toggle("hidden", !show);
    }
    updateMuteButton(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    updateRankAndScore(weighedCount, totalCatalog, collisionSuccess) {
      this.hudDiscoveries.textContent = `${weighedCount} / ${totalCatalog}`;
      let rank = "OBSERVER";
      if (weighedCount >= 1) rank = "ANALYST";
      if (weighedCount >= 2) rank = "CARTOGRAPHER";
      if (weighedCount >= 4 && collisionSuccess) rank = "ASTROPHYSICIST";
      this.hudRank.textContent = rank;
    }
    updateCoordinates(galaxy, xKpc, yKpc, mode) {
      if (mode === "survey") {
        this.coordRadec.textContent = `${galaxy.raDisplay} \xB7 ${galaxy.decDisplay}`;
      } else {
        this.coordRadec.textContent = "COLLISION FRAME \xB7 2D LAB";
      }
      const sx = xKpc >= 0 ? "+" : "";
      const sy = yKpc >= 0 ? "+" : "";
      this.coordOffset.textContent = `${sx}${xKpc.toFixed(1)}, ${sy}${yKpc.toFixed(1)} kpc`;
    }
    updateGuide(step, visible) {
      this.guideBanner.classList.toggle("hidden", !visible);
      this.btnExposure.classList.toggle("pulse-highlight", visible && step === 0);
      if (!visible) return;
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      const tapWord = isCoarse ? "Tap" : "Click";
      if (step === 0) {
        this.guideStepBadge.textContent = "STEP 1/4";
        this.guideText.textContent = `${tapWord} ENHANCE EXPOSURE to reveal the ghostly halo of Dragonfly 44.`;
      } else if (step === 1) {
        this.guideStepBadge.textContent = "STEP 2/4";
        this.guideText.textContent = `${tapWord} at least 5 glowing silver star clusters orbiting the galaxy to measure their speeds.`;
      } else if (step === 2) {
        this.guideStepBadge.textContent = "STEP 3/4";
        this.guideText.textContent = `Great data! Now ${tapWord} WEIGH GALAXY to calculate its invisible dark-matter mass.`;
      } else if (step === 3) {
        this.guideStepBadge.textContent = "STEP 4/4";
        this.guideText.textContent = `Next mystery: select NGC 1052-DF2 in the catalog, weigh it, or try the COLLISION LAB!`;
      }
    }
    renderCatalogAndTelemetry(catalog, active) {
      this.targetName.textContent = active.name;
      this.targetStatus.textContent = active.weighed ? active.anomalyType === "dark-matter-free" ? "DM-FREE RELIC" : "99%+ DARK MATTER" : active.exposureBoosted ? "EXPOSED" : "FAINT";
      this.targetStatus.classList.toggle("weighed", active.weighed);
      this.btnExposure.textContent = active.exposureBoosted ? "EXPOSURE BOOSTED \u2713" : "ENHANCE EXPOSURE";
      this.btnExposure.disabled = active.exposureBoosted;
      this.targetSelector.innerHTML = "";
      for (const g of catalog) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `target-chip${g.id === active.id ? " active" : ""}`;
        const check = g.weighed ? '<span class="chip-check">\u2713</span>' : "";
        btn.innerHTML = `<span>${g.name}</span>${check}`;
        btn.addEventListener("click", () => this.cb.onSelectTarget(g.id));
        this.targetSelector.appendChild(btn);
      }
      const m = computeDispersionMetrics(active);
      this.clusterCount.textContent = `${m.sampledCount} / ${active.clusters.length} SAMPLED`;
      this.metricSigma.textContent = m.sigmaKmS !== null ? `${m.sigmaKmS.toFixed(1)} km/s` : "-- km/s";
      this.metricDm.textContent = m.darkMatterPct !== null ? `${m.darkMatterPct.toFixed(1)} %` : "-- %";
      this.metricTotalMass.textContent = m.totalMassSolar !== null ? formatSolarMass(m.totalMassSolar) : "-- M\u2609";
      this.metricStarMass.textContent = formatSolarMass(active.stellarMassSolar);
      if (active.weighed) {
        this.btnWeigh.disabled = true;
        this.btnWeigh.textContent = active.anomalyType === "dark-matter-free" ? "VERIFIED: DARK-MATTER-FREE RELIC" : "VERIFIED: DARK MATTER GIANT";
      } else if (m.sampledCount >= 5) {
        this.btnWeigh.disabled = false;
        this.btnWeigh.textContent = "WEIGH GALAXY NOW";
      } else {
        this.btnWeigh.disabled = true;
        const remaining = 5 - m.sampledCount;
        this.btnWeigh.textContent = `SAMPLE ${remaining} MORE CLUSTER${remaining > 1 ? "S" : ""}`;
      }
      this.drawDispersionPlot(active, m.sigmaKmS);
    }
    drawDispersionPlot(galaxy, sigmaKmS) {
      const ctx = this.dispersionCanvas.getContext("2d");
      if (!ctx) return;
      const w = this.dispersionCanvas.width;
      const h = this.dispersionCanvas.height;
      ctx.clearRect(0, 0, w, h);
      const midX = w * 0.5;
      const baseY = h - 18;
      ctx.strokeStyle = "rgba(176, 194, 222, 0.2)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(12, baseY);
      ctx.lineTo(w - 12, baseY);
      ctx.moveTo(midX, 8);
      ctx.lineTo(midX, baseY);
      ctx.stroke();
      ctx.font = '9px "Space Mono", monospace';
      ctx.fillStyle = "rgba(156, 174, 202, 0.65)";
      ctx.fillText("-80", 10, h - 5);
      ctx.fillText("0 km/s", midX - 18, h - 5);
      ctx.fillText("+80", w - 30, h - 5);
      const maxVel = 85;
      const toX = (v) => midX + Math.max(-maxVel, Math.min(maxVel, v)) / maxVel * (w * 0.44);
      if (sigmaKmS !== null) {
        ctx.strokeStyle = "rgba(220, 234, 255, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let px = 12; px <= w - 12; px += 3) {
          const v = (px - midX) / (w * 0.44) * maxVel;
          const g = Math.exp(-0.5 * (v / Math.max(4, sigmaKmS)) ** 2);
          const py = baseY - g * (baseY - 14);
          if (px === 12) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.lineTo(w - 12, baseY);
        ctx.lineTo(12, baseY);
        ctx.closePath();
        ctx.fillStyle = "rgba(195, 216, 245, 0.12)";
        ctx.fill();
      }
      for (const c of galaxy.clusters) {
        if (!c.sampled) continue;
        const x = toX(c.radialVelocityKmS);
        const isBlue = c.radialVelocityKmS < 0;
        const color = isBlue ? "#9bcdf2" : "#efc2ab";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, baseY);
        ctx.lineTo(x, baseY - 26);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, baseY - 26, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    updateCollisionReadout(sim) {
      this.collisionClock.textContent = `${Math.round(sim.elapsedMyr)} Myr`;
      this.metricSep.textContent = `${sim.haloSeparationKpc.toFixed(1)} kpc`;
      this.metricRelicDm.textContent = `${sim.relicDarkMatterPct} %`;
      this.collisionOutcome.textContent = sim.outcomeText;
      this.btnLaunch.disabled = sim.running;
      this.btnLaunch.textContent = sim.running ? "SIMULATING..." : sim.completed ? "RE-LAUNCH" : "LAUNCH COLLISION";
    }
    showAnomalyBanner(kicker, title, subtitle) {
      this.anomalyKicker.textContent = kicker;
      this.anomalyTitle.textContent = title;
      this.anomalySub.textContent = subtitle;
      this.anomalyBanner.classList.remove("hidden");
      if (this.anomalyHideTimer !== null) {
        window.clearTimeout(this.anomalyHideTimer);
      }
      this.anomalyHideTimer = window.setTimeout(() => {
        this.anomalyBanner.classList.add("hidden");
      }, 5200);
    }
    showConceptCard(card) {
      this.conceptEyebrow.textContent = card.eyebrow;
      this.conceptTitle.textContent = card.title;
      this.conceptBody.textContent = card.body;
      this.conceptAnalogy.textContent = card.analogy;
      this.hudRoot.classList.add("hidden");
      this.conceptModal.classList.remove("hidden");
    }
  };

  // src/main.ts
  var SAVE_KEY = "ghost_galaxy_radar_v1";
  var GhostGalaxyApp = class {
    canvas = document.getElementById("radar-canvas");
    ctx = this.canvas.getContext("2d");
    renderer = new RadarRenderer();
    audio = new ObservatoryAudio();
    hud;
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    screen = "title";
    mode = "survey";
    paused = false;
    timeSec = 0;
    lastRafMs = 0;
    catalog = createInitialCatalog();
    activeGalaxyIndex = 0;
    collision = createCollisionState(320, 2);
    pings = [];
    anomalyGlow = 0;
    panKpcX = 0;
    panKpcY = 0;
    zoom = 1;
    pointerScreen = { x: 0, y: 0, active: false };
    hoveredCluster = null;
    dragging = false;
    dragMoved = false;
    dragStartX = 0;
    dragStartY = 0;
    dragStartPanX = 0;
    dragStartPanY = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    tutorialStep = 0;
    tutorialActive = true;
    collisionSuccess = false;
    score = 0;
    constructor() {
      this.hud = new ObservatoryHud({
        onStart: () => this.startGame(),
        onModeChange: (m) => this.setMode(m),
        onSelectTarget: (id) => this.selectTarget(id),
        onEnhanceExposure: () => this.enhanceExposure(),
        onScanNew: () => this.scanNewSector(),
        onWeighGalaxy: () => this.weighActiveGalaxy(),
        onZoom: (delta) => this.adjustZoom(delta),
        onCenter: () => this.centerCamera(),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.hud.updateMuteButton(muted);
        },
        onSkipGuide: () => {
          this.audio.playUiClick();
          this.tutorialActive = false;
          this.hud.updateGuide(this.tutorialStep, false);
          this.persist();
        },
        onVelocityChange: (v) => {
          if (!this.collision.running) {
            this.collision = createCollisionState(v, this.collision.impactOffsetKpc);
            this.hud.updateCollisionReadout(this.collision);
          }
        },
        onOffsetChange: (o) => {
          if (!this.collision.running) {
            this.collision = createCollisionState(this.collision.impactVelocityKmS, o);
            this.hud.updateCollisionReadout(this.collision);
          }
        },
        onLaunchCollision: () => this.launchCollision(),
        onResetCollision: () => this.resetCollision(),
        onConceptClosed: () => {
          this.audio.playUiClick();
        }
      });
      this.resize();
      this.bindInputEvents();
      this.registerWindowHandle();
      void this.hydrateProgress();
      this.hud.updateMuteButton(this.audio.isMuted());
      this.hud.renderCatalogAndTelemetry(this.catalog, this.activeGalaxy);
      this.hud.updateCollisionReadout(this.collision);
      this.lastRafMs = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }
    get activeGalaxy() {
      return this.catalog[this.activeGalaxyIndex];
    }
    async hydrateProgress() {
      const saved = await loadState(SAVE_KEY, null);
      if (!saved) return;
      this.score = saved.score || 0;
      this.collisionSuccess = Boolean(saved.collisionSuccess);
      for (const c of saved.seenConcepts || []) {
        this.seenConcepts.add(c);
      }
      for (const g of this.catalog) {
        if (saved.weighedIds?.includes(g.id)) {
          g.weighed = true;
          g.exposureBoosted = true;
          g.exposureLevel = 1;
          for (let i = 0; i < 6 && i < g.clusters.length; i++) {
            g.clusters[i].sampled = true;
          }
        }
      }
      if (saved.tutorialComplete) {
        this.tutorialActive = false;
      }
      this.syncHudProgress();
      this.hud.renderCatalogAndTelemetry(this.catalog, this.activeGalaxy);
    }
    persist() {
      const data = {
        weighedIds: this.catalog.filter((g) => g.weighed).map((g) => g.id),
        collisionSuccess: this.collisionSuccess,
        seenConcepts: Array.from(this.seenConcepts),
        tutorialComplete: !this.tutorialActive,
        score: this.score
      };
      void saveState(SAVE_KEY, data);
    }
    startGame() {
      void this.audio.unlockAndStart();
      this.audio.playUiClick();
      this.screen = "playing";
      this.hud.showGameplay();
      this.syncHudProgress();
      this.hud.updateGuide(this.tutorialStep, this.tutorialActive);
    }
    maybeShowConcept(id) {
      if (this.seenConcepts.has(id)) return;
      const card = CONCEPT_CARDS[id];
      if (!card) return;
      this.seenConcepts.add(id);
      this.hud.showConceptCard(card);
      this.persist();
    }
    setMode(mode) {
      this.audio.playUiClick();
      this.mode = mode;
      this.panKpcX = 0;
      this.panKpcY = 0;
      this.zoom = 1;
      this.hud.setMode(mode);
      this.hud.updateCoordinates(this.activeGalaxy, 0, 0, this.mode);
      if (mode === "collision") {
        this.hud.updateCollisionReadout(this.collision);
        this.hud.updateGuide(this.tutorialStep, false);
        this.maybeShowConcept("collision_lab");
        if (this.tutorialActive && this.tutorialStep >= 3) {
          this.tutorialActive = false;
          this.persist();
        }
      } else {
        this.hud.renderCatalogAndTelemetry(this.catalog, this.activeGalaxy);
        this.hud.updateGuide(this.tutorialStep, this.tutorialActive);
      }
    }
    selectTarget(id) {
      const idx = this.catalog.findIndex((g) => g.id === id);
      if (idx === -1) return;
      this.audio.playUiClick();
      this.activeGalaxyIndex = idx;
      this.panKpcX = 0;
      this.panKpcY = 0;
      this.zoom = 1;
      this.anomalyGlow = 0;
      this.pings.push({
        xKpc: 0,
        yKpc: 0,
        age: 0,
        maxAge: 0.9,
        color: "rgba(216, 228, 248, ALPHA)",
        maxRadiusKpc: 11
      });
      this.hud.updateCoordinates(this.activeGalaxy, 0, 0, this.mode);
      this.hud.renderCatalogAndTelemetry(this.catalog, this.activeGalaxy);
    }
    enhanceExposure() {
      const g = this.activeGalaxy;
      if (g.exposureBoosted) return;
      g.exposureBoosted = true;
      this.audio.playExposureBoost();
      this.pings.push({
        xKpc: 0,
        yKpc: 0,
        age: 0,
        maxAge: 1.1,
        color: "rgba(232, 240, 255, ALPHA)",
        maxRadiusKpc: g.effectiveRadiusKpc * 2.6
      });
      this.maybeShowConcept("udg_intro");
      if (this.tutorialActive && this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.hud.updateGuide(this.tutorialStep, true);
      }
      this.hud.renderCatalogAndTelemetry(this.catalog, g);
    }
    scanNewSector() {
      this.audio.playPing();
      const fresh = generateProceduralGalaxy();
      this.catalog.push(fresh);
      this.activeGalaxyIndex = this.catalog.length - 1;
      this.panKpcX = 0;
      this.panKpcY = 0;
      this.zoom = 1;
      this.pings.push({
        xKpc: 0,
        yKpc: 0,
        age: 0,
        maxAge: 1,
        color: "rgba(182, 214, 248, ALPHA)",
        maxRadiusKpc: 14
      });
      this.hud.renderCatalogAndTelemetry(this.catalog, fresh);
      this.syncHudProgress();
    }
    sampleCluster(cluster) {
      const g = this.activeGalaxy;
      if (!g.exposureBoosted) {
        g.exposureBoosted = true;
      }
      if (!cluster.sampled) {
        cluster.sampled = true;
        cluster.sampleAnim = 1;
        this.score += 15;
      }
      this.audio.playClusterSample(cluster.radialVelocityKmS);
      const isBlue = cluster.radialVelocityKmS < 0;
      this.pings.push({
        xKpc: cluster.xKpc,
        yKpc: cluster.yKpc,
        age: 0,
        maxAge: 0.75,
        color: isBlue ? "rgba(154, 208, 248, ALPHA)" : "rgba(240, 196, 174, ALPHA)",
        maxRadiusKpc: 3.4
      });
      this.maybeShowConcept("velocity_dispersion");
      const sampledCount = g.clusters.filter((c) => c.sampled).length;
      if (this.tutorialActive && this.tutorialStep <= 1 && sampledCount >= 5) {
        this.tutorialStep = 2;
        this.hud.updateGuide(this.tutorialStep, true);
      }
      this.hud.renderCatalogAndTelemetry(this.catalog, g);
      this.syncHudProgress();
    }
    weighActiveGalaxy() {
      const g = this.activeGalaxy;
      const metrics = computeDispersionMetrics(g);
      if (metrics.sampledCount < 5 || g.weighed) return;
      g.weighed = true;
      this.anomalyGlow = 1;
      this.score += 100;
      this.audio.playAnomalyDetect();
      this.pings.push(
        {
          xKpc: 0,
          yKpc: 0,
          age: 0,
          maxAge: 1.6,
          color: "rgba(242, 248, 255, ALPHA)",
          maxRadiusKpc: g.effectiveRadiusKpc * 3.8
        },
        {
          xKpc: 0,
          yKpc: 0,
          age: 0.25,
          maxAge: 1.6,
          color: "rgba(168, 206, 248, ALPHA)",
          maxRadiusKpc: g.effectiveRadiusKpc * 3.2
        }
      );
      if (g.anomalyType === "dark-matter-free") {
        this.hud.showAnomalyBanner(
          "ANOMALY DETECTED \xB7 DARK-MATTER-FREE RELIC",
          "ALMOST ZERO DARK MATTER!",
          g.k12Fact
        );
        this.hud.showCollisionNewBadge(true);
        this.maybeShowConcept("dm_free_mystery");
      } else {
        const pct = metrics.darkMatterPct ? metrics.darkMatterPct.toFixed(1) : "99.9";
        this.hud.showAnomalyBanner(
          "ANOMALY DETECTED \xB7 INVISIBLE HALO GIANT",
          `${pct}% DARK MATTER!`,
          g.k12Fact
        );
      }
      if (this.tutorialActive && this.tutorialStep <= 2) {
        this.tutorialStep = 3;
        this.hud.updateGuide(this.tutorialStep, true);
      }
      this.hud.renderCatalogAndTelemetry(this.catalog, g);
      this.syncHudProgress();
      this.persist();
    }
    launchCollision() {
      void this.audio.unlockAndStart();
      if (this.collision.completed) {
        this.collision = createCollisionState(
          this.collision.impactVelocityKmS,
          this.collision.impactOffsetKpc
        );
      }
      this.collision.running = true;
      this.audio.playPing();
      this.hud.updateCollisionReadout(this.collision);
    }
    resetCollision() {
      this.audio.playUiClick();
      this.collision = createCollisionState(
        this.collision.impactVelocityKmS,
        this.collision.impactOffsetKpc
      );
      this.hud.updateCollisionReadout(this.collision);
    }
    adjustZoom(delta) {
      this.audio.playUiClick();
      this.zoom = Math.max(0.65, Math.min(2.6, this.zoom + delta));
    }
    centerCamera() {
      this.audio.playUiClick();
      this.panKpcX = 0;
      this.panKpcY = 0;
      this.zoom = 1;
    }
    syncHudProgress() {
      const weighedCount = this.catalog.filter((g) => g.weighed).length;
      this.hud.updateRankAndScore(weighedCount, this.catalog.length, this.collisionSuccess);
    }
    getCurrentCamera() {
      return this.renderer.getCamera(
        this.width,
        this.height,
        this.panKpcX,
        this.panKpcY,
        this.zoom,
        this.mode
      );
    }
    findNearestCluster(sx, sy, maxPx = 28) {
      if (this.mode !== "survey") return null;
      const cam = this.getCurrentCamera();
      let best = null;
      let bestDist = maxPx;
      for (const c of this.activeGalaxy.clusters) {
        const p = this.renderer.kpcToScreen(cam, c.xKpc, c.yKpc);
        const d = Math.hypot(p.x - sx, p.y - sy);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      return best;
    }
    bindInputEvents() {
      window.addEventListener("resize", () => this.resize());
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        void this.audio.unlockAndStart();
        this.dragging = true;
        this.dragMoved = false;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragStartPanX = this.panKpcX;
        this.dragStartPanY = this.panKpcY;
        this.pointerScreen = { x: e.clientX, y: e.clientY, active: true };
        this.canvas.setPointerCapture(e.pointerId);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        this.pointerScreen = { x: e.clientX, y: e.clientY, active: true };
        const cam = this.getCurrentCamera();
        const kpc = this.renderer.screenToKpc(cam, e.clientX, e.clientY);
        this.hud.updateCoordinates(this.activeGalaxy, kpc.xKpc, kpc.yKpc, this.mode);
        if (this.dragging) {
          const dx = e.clientX - this.dragStartX;
          const dy = e.clientY - this.dragStartY;
          if (Math.hypot(dx, dy) > 6) {
            this.dragMoved = true;
            this.panKpcX = Math.max(-25, Math.min(25, this.dragStartPanX - dx / cam.pxPerKpc));
            this.panKpcY = Math.max(-25, Math.min(25, this.dragStartPanY - dy / cam.pxPerKpc));
          }
        } else if (this.screen === "playing") {
          this.hoveredCluster = this.findNearestCluster(e.clientX, e.clientY, 26);
        }
      });
      this.canvas.addEventListener("pointerup", (e) => {
        if (!this.dragging) return;
        this.dragging = false;
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
        if (!this.dragMoved && this.screen === "playing" && this.mode === "survey") {
          const hit = this.findNearestCluster(e.clientX, e.clientY, 32);
          if (hit) {
            this.sampleCluster(hit);
          } else {
            const cam = this.getCurrentCamera();
            const kpc = this.renderer.screenToKpc(cam, e.clientX, e.clientY);
            const distToCenter = Math.hypot(kpc.xKpc, kpc.yKpc);
            if (!this.activeGalaxy.exposureBoosted && distToCenter < this.activeGalaxy.effectiveRadiusKpc * 1.6) {
              this.enhanceExposure();
            } else {
              this.audio.playPing();
              this.pings.push({
                xKpc: kpc.xKpc,
                yKpc: kpc.yKpc,
                age: 0,
                maxAge: 0.7,
                color: "rgba(200, 216, 240, ALPHA)",
                maxRadiusKpc: 4.5
              });
            }
          }
        }
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.pointerScreen.active = false;
        this.hoveredCluster = null;
      });
      this.canvas.addEventListener(
        "wheel",
        (e) => {
          if (this.screen !== "playing") return;
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.14 : -0.14;
          this.zoom = Math.max(0.65, Math.min(2.6, this.zoom + delta));
        },
        { passive: false }
      );
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") return;
        const panStep = 2.4 / this.zoom;
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          this.panKpcX = Math.max(-25, this.panKpcX - panStep);
          this.hud.updateCoordinates(this.activeGalaxy, this.panKpcX, this.panKpcY, this.mode);
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          this.panKpcX = Math.min(25, this.panKpcX + panStep);
          this.hud.updateCoordinates(this.activeGalaxy, this.panKpcX, this.panKpcY, this.mode);
        } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          this.panKpcY = Math.max(-25, this.panKpcY - panStep);
          this.hud.updateCoordinates(this.activeGalaxy, this.panKpcX, this.panKpcY, this.mode);
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          this.panKpcY = Math.min(25, this.panKpcY + panStep);
          this.hud.updateCoordinates(this.activeGalaxy, this.panKpcX, this.panKpcY, this.mode);
        } else if (e.key === "+" || e.key === "=") this.adjustZoom(0.2);
        else if (e.key === "-") this.adjustZoom(-0.2);
        else if (e.key === "c" || e.key === "C") this.centerCamera();
        else if (e.key === "e" || e.key === "E") {
          if (this.mode === "survey") this.enhanceExposure();
        } else if (e.key === " " && this.mode === "collision") {
          e.preventDefault();
          if (!this.collision.running) this.launchCollision();
        } else if (e.key === "1") {
          this.setMode("survey");
        } else if (e.key === "2") {
          this.setMode("collision");
        }
      });
    }
    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    step(dt) {
      const safeDt = Math.max(0, Math.min(dt, 0.1));
      this.timeSec += safeDt;
      const g = this.activeGalaxy;
      const targetExp = this.screen === "title" ? 0.85 : g.exposureBoosted ? 1 : 0.22;
      g.exposureLevel += (targetExp - g.exposureLevel) * Math.min(1, safeDt * 3.5);
      for (const c of g.clusters) {
        c.orbitAngle += c.orbitSpeed * safeDt;
        c.xKpc = Math.cos(c.orbitAngle) * c.orbitRadiusKpc;
        c.yKpc = Math.sin(c.orbitAngle) * c.orbitRadiusKpc;
        if (c.sampleAnim > 0) {
          c.sampleAnim = Math.max(0, c.sampleAnim - safeDt * 1.8);
        }
      }
      if (this.anomalyGlow > 0) {
        this.anomalyGlow = Math.max(0, this.anomalyGlow - safeDt * 0.22);
      }
      for (let i = this.pings.length - 1; i >= 0; i--) {
        this.pings[i].age += safeDt;
        if (this.pings[i].age >= this.pings[i].maxAge) {
          this.pings.splice(i, 1);
        }
      }
      if (this.mode === "collision") {
        const res = stepCollisionState(this.collision, safeDt);
        if (res.impactJustHappened) {
          this.audio.playCollisionImpact();
          this.pings.push({
            xKpc: 0,
            yKpc: 0,
            age: 0,
            maxAge: 1.4,
            color: "rgba(240, 246, 255, ALPHA)",
            maxRadiusKpc: 24
          });
        }
        if (res.completedJustNow && this.collision.outcomeType === "bullet-relic") {
          this.audio.playAnomalyDetect();
          if (!this.collisionSuccess) {
            this.collisionSuccess = true;
            this.score += 150;
            this.syncHudProgress();
            this.persist();
          }
          this.hud.showAnomalyBanner(
            "BULLET-DWARF SEPARATION VERIFIED",
            "DARK-MATTER-FREE RELICS FORMED!",
            "The dark-matter halos flew straight through while shocked gas condensed into DF2- and DF4-like relic galaxies."
          );
        }
        if (this.collision.running || res.completedJustNow) {
          this.hud.updateCollisionReadout(this.collision);
        }
      }
      this.syncWindowState();
    }
    render() {
      const cam = this.getCurrentCamera();
      this.renderer.render(
        this.ctx,
        this.width,
        this.height,
        this.timeSec,
        this.mode,
        cam,
        this.activeGalaxy,
        this.collision,
        this.pings,
        this.anomalyGlow,
        this.pointerScreen,
        this.hoveredCluster,
        this.screen === "title"
      );
    }
    loop(nowMs) {
      const dt = (nowMs - this.lastRafMs) / 1e3;
      this.lastRafMs = nowMs;
      if (!this.paused) {
        this.step(dt);
      }
      this.render();
      requestAnimationFrame((t) => this.loop(t));
    }
    syncWindowState() {
      if (!window.game) return;
      const m = computeDispersionMetrics(this.activeGalaxy);
      window.game.state.screen = this.screen;
      window.game.state.mode = this.mode;
      window.game.state.score = this.score;
      window.game.state.targetId = this.activeGalaxy.id;
      window.game.state.sampledCount = m.sampledCount;
      window.game.state.measuredSigma = m.sigmaKmS;
      window.game.state.weighedCount = this.catalog.filter((g) => g.weighed).length;
      window.game.state.tutorialStep = this.tutorialStep;
      window.game.state.collisionOutcome = this.collision.outcomeType;
      window.game.state.player = { x: this.panKpcX, y: this.panKpcY };
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.screen,
          mode: this.mode,
          score: this.score,
          lives: 3,
          targetId: this.activeGalaxy.id,
          sampledCount: 0,
          measuredSigma: null,
          weighedCount: 0,
          tutorialStep: this.tutorialStep,
          collisionOutcome: this.collision.outcomeType,
          player: { x: 0, y: 0 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(dt);
          }
          this.render();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastRafMs = performance.now();
        },
        setMode: (m) => this.setMode(m),
        launchCollision: () => this.launchCollision()
      };
    }
  };
  void document.fonts.ready.finally(() => {
    new GhostGalaxyApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9nYWxheGllcy50cyIsICIuLi9zcmMvcmVuZGVyL3JhZGFyUmVuZGVyZXIudHMiLCAiLi4vc3JjL3NpbS9jb2xsaXNpb25TaW0udHMiLCAiLi4vc3JjL3VpL2h1ZC50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBBVURJT19UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9zcGFjZV9hbWJpZW50Lm1wMycsXG4gIHBpbmc6ICdhc3NldHMvYXVkaW8vcmFkYXJfcGluZy53YXYnLFxuICBzYW1wbGU6ICdhc3NldHMvYXVkaW8vY2x1c3Rlcl9zYW1wbGUud2F2JyxcbiAgYW5vbWFseTogJ2Fzc2V0cy9hdWRpby9hbm9tYWx5X2RldGVjdC53YXYnLFxuICBjb2xsaXNpb246ICdhc3NldHMvYXVkaW8vY29sbGlzaW9uX2ltcGFjdC53YXYnLFxuICBleHBvc3VyZTogJ2Fzc2V0cy9hdWRpby9leHBvc3VyZV9ib29zdC53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5QXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2dob3N0X2dhbGF4eV9yYWRhcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKEFVRElPX1RSQUNLUyk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiAxMjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5UGluZygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpbmcnLCB7IHZvbHVtZTogMC40NSwgcmF0ZTogMS4wLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNsdXN0ZXJTYW1wbGUocmFkaWFsVmVsb2NpdHlLbVM6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFBpdGNoLW1hcCByYWRpYWwgdmVsb2NpdHkgKC04MCB0byArODAga20vcykgdG8gYSBwbGVhc2luZyBoYXJtb25pYyBjaGltZSByYW5nZSAoMC43OCAtIDEuMzIpXG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KC04MCwgTWF0aC5taW4oODAsIHJhZGlhbFZlbG9jaXR5S21TKSk7XG4gICAgY29uc3QgcmF0ZSA9IDEuMCArIChjbGFtcGVkIC8gODApICogMC4yODtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NhbXBsZScsIHsgdm9sdW1lOiAwLjYyLCByYXRlLCBtaW5HYXBNczogNTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUFub21hbHlEZXRlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbm9tYWx5JywgeyB2b2x1bWU6IDAuNzgsIHJhdGU6IDEuMCwgbWluR2FwTXM6IDI1MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29sbGlzaW9uSW1wYWN0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY29sbGlzaW9uJywgeyB2b2x1bWU6IDAuODIsIHJhdGU6IDEuMCwgbWluR2FwTXM6IDMwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RXhwb3N1cmVCb29zdCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2V4cG9zdXJlJywgeyB2b2x1bWU6IDAuNTgsIHJhdGU6IDEuMCwgbWluR2FwTXM6IDIwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuMzgsIHJhdGU6IDEuMCwgbWluR2FwTXM6IDM1IH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMubG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0Q2FyZCwgR2FsYXh5VGFyZ2V0LCBHbG9idWxhckNsdXN0ZXIsIEdsb3NzYXJ5RW50cnkgfSBmcm9tICcuLi90eXBlcyc7XG5cbmZ1bmN0aW9uIHNlZWRlZFJhbmRvbShzZWVkOiBudW1iZXIpOiAoKSA9PiBudW1iZXIge1xuICBsZXQgcyA9IHNlZWQgPj4+IDA7XG4gIHJldHVybiAoKSA9PiB7XG4gICAgcyA9IChzICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIHJldHVybiBzIC8gNDI5NDk2NzI5NjtcbiAgfTtcbn1cblxuZnVuY3Rpb24gYnVpbGRDbHVzdGVycyhcbiAgZ2FsYXh5SWQ6IHN0cmluZyxcbiAgY291bnQ6IG51bWJlcixcbiAgZWZmZWN0aXZlUmFkaXVzS3BjOiBudW1iZXIsXG4gIHRydWVTaWdtYUttUzogbnVtYmVyLFxuICBzZWVkOiBudW1iZXIsXG4pOiBHbG9idWxhckNsdXN0ZXJbXSB7XG4gIGNvbnN0IHJhbmQgPSBzZWVkZWRSYW5kb20oc2VlZCk7XG4gIC8vIFByZS1iYWxhbmNlZCB6LXNjb3JlcyBzbyBhbnkgc3Vic2V0IG9mID49NSBjbHVzdGVycyB5aWVsZHMgYSBjbGVhbiwgcmVhbGlzdGljIGRpc3BlcnNpb25cbiAgY29uc3QgelBhdHRlcm4gPSBbLTEuNDUsIDEuMzgsIC0wLjkyLCAwLjg4LCAtMC40MiwgMC40OCwgLTEuMTgsIDEuMTUsIC0wLjIyLCAwLjMwXTtcbiAgY29uc3QgY2x1c3RlcnM6IEdsb2J1bGFyQ2x1c3RlcltdID0gW107XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgY29uc3QgYmFzZUFuZ2xlID0gKGkgLyBjb3VudCkgKiBNYXRoLlBJICogMiArIChyYW5kKCkgLSAwLjUpICogMC40NTtcbiAgICBjb25zdCByYWRpdXMgPSBlZmZlY3RpdmVSYWRpdXNLcGMgKiAoMC41NSArIHJhbmQoKSAqIDEuMzUpO1xuICAgIGNvbnN0IHogPSB6UGF0dGVybltpICUgelBhdHRlcm4ubGVuZ3RoXSArIChyYW5kKCkgLSAwLjUpICogMC4xNjtcbiAgICBjb25zdCByYWRpYWxWZWxvY2l0eUttUyA9IE1hdGgucm91bmQoeiAqIHRydWVTaWdtYUttUyAqIDEwKSAvIDEwO1xuICAgIGNvbnN0IG9yYml0U3BlZWQgPSAoMC4wNCArIHJhbmQoKSAqIDAuMDUpICogKGkgJSAyID09PSAwID8gMSA6IC0xKSAqICh0cnVlU2lnbWFLbVMgLyAyNSk7XG5cbiAgICBjbHVzdGVycy5wdXNoKHtcbiAgICAgIGlkOiBgJHtnYWxheHlJZH1fZ2NfJHtpICsgMX1gLFxuICAgICAgeEtwYzogTWF0aC5jb3MoYmFzZUFuZ2xlKSAqIHJhZGl1cyxcbiAgICAgIHlLcGM6IE1hdGguc2luKGJhc2VBbmdsZSkgKiByYWRpdXMsXG4gICAgICBvcmJpdEFuZ2xlOiBiYXNlQW5nbGUsXG4gICAgICBvcmJpdFJhZGl1c0twYzogcmFkaXVzLFxuICAgICAgb3JiaXRTcGVlZDogTWF0aC5tYXgoLTAuMTgsIE1hdGgubWluKDAuMTgsIG9yYml0U3BlZWQpKSxcbiAgICAgIHJhZGlhbFZlbG9jaXR5S21TLFxuICAgICAgYnJpZ2h0bmVzczogMC43MiArIHJhbmQoKSAqIDAuMjgsXG4gICAgICBzYW1wbGVkOiBmYWxzZSxcbiAgICAgIHNhbXBsZUFuaW06IDAsXG4gICAgfSk7XG4gIH1cbiAgcmV0dXJuIGNsdXN0ZXJzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlSW5pdGlhbENhdGFsb2coKTogR2FsYXh5VGFyZ2V0W10ge1xuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIGlkOiAnZHJhZ29uZmx5LTQ0JyxcbiAgICAgIG5hbWU6ICdEcmFnb25mbHkgNDQnLFxuICAgICAgY2F0YWxvZ1RhZzogJ0RGIDQ0IFx1MDBCNyBDb21hIENsdXN0ZXInLFxuICAgICAgY29uc3RlbGxhdGlvbjogJ0NvbWEgQmVyZW5pY2VzJyxcbiAgICAgIHJhRGlzcGxheTogJzEzaCAwMG0gNThzJyxcbiAgICAgIGRlY0Rpc3BsYXk6ICcrMjZcdTAwQjAgNThcXCcgMzVcIicsXG4gICAgICBkaXN0YW5jZU1wYzogMTAxLFxuICAgICAgZWZmZWN0aXZlUmFkaXVzS3BjOiA0LjYsXG4gICAgICBzdGVsbGFyTWFzc1NvbGFyOiAzLjBlOCxcbiAgICAgIHRydWVTaWdtYUttUzogNDcuMCxcbiAgICAgIHRydWVEYXJrTWF0dGVyRnJhY3Rpb246IDAuOTk5LFxuICAgICAgYW5vbWFseVR5cGU6ICdkYXJrLW1hdHRlci1naWFudCcsXG4gICAgICBzdW1tYXJ5OiAnQXMgd2lkZSBhcyB0aGUgTWlsa3kgV2F5LCB3aXRoIG9ubHkgMSUgYXMgbWFueSBzdGFyc1x1MjAxNGhlbGQgdG9nZXRoZXIgYnkgYW4gZW5vcm1vdXMgaW52aXNpYmxlIGRhcmstbWF0dGVyIGhhbG8uJyxcbiAgICAgIGsxMkZhY3Q6ICdEcmFnb25mbHkgNDQgaXMgOTkuOSUgZGFyayBtYXR0ZXIhIFdpdGhvdXQgdGhhdCBpbnZpc2libGUgZ3Jhdml0eSwgaXRzIGZhc3QtbW92aW5nIHN0YXIgY2x1c3RlcnMgd291bGQgZmx5IGFwYXJ0IGludG8gZGVlcCBzcGFjZS4nLFxuICAgICAgZWxsaXB0aWNpdHk6IDAuMjgsXG4gICAgICBwb3NpdGlvbkFuZ2xlUmFkOiAtMC40MixcbiAgICAgIGV4cG9zdXJlQm9vc3RlZDogZmFsc2UsXG4gICAgICBleHBvc3VyZUxldmVsOiAwLjE4LFxuICAgICAgd2VpZ2hlZDogZmFsc2UsXG4gICAgICBjbHVzdGVyczogYnVpbGRDbHVzdGVycygnZHJhZ29uZmx5LTQ0JywgMTAsIDQuNiwgNDcuMCwgNDQwMSksXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ25nYzEwNTItZGYyJyxcbiAgICAgIG5hbWU6ICdOR0MgMTA1Mi1ERjInLFxuICAgICAgY2F0YWxvZ1RhZzogJ0RGMiBcdTAwQjcgQ2V0dXMgR3JvdXAnLFxuICAgICAgY29uc3RlbGxhdGlvbjogJ0NldHVzJyxcbiAgICAgIHJhRGlzcGxheTogJzAyaCA0MW0gNDZzJyxcbiAgICAgIGRlY0Rpc3BsYXk6ICctMDhcdTAwQjAgMjRcXCcgMDlcIicsXG4gICAgICBkaXN0YW5jZU1wYzogMjIuMSxcbiAgICAgIGVmZmVjdGl2ZVJhZGl1c0twYzogMi4yLFxuICAgICAgc3RlbGxhck1hc3NTb2xhcjogMi4wZTgsXG4gICAgICB0cnVlU2lnbWFLbVM6IDguNSxcbiAgICAgIHRydWVEYXJrTWF0dGVyRnJhY3Rpb246IDAuMDIsXG4gICAgICBhbm9tYWx5VHlwZTogJ2RhcmstbWF0dGVyLWZyZWUnLFxuICAgICAgc3VtbWFyeTogJ0EgZ2hvc3RseSBnYWxheHkgd2l0aCBzdXJwcmlzaW5nbHkgc2xvdy1tb3Zpbmcgc3RhciBjbHVzdGVyc1x1MjAxNG1lYW5pbmcgYWxtb3N0IFpFUk8gZGFyayBtYXR0ZXIhJyxcbiAgICAgIGsxMkZhY3Q6ICdBc3Ryb25vbWVycyB0aG91Z2h0IGV2ZXJ5IGdhbGF4eSBuZWVkZWQgZGFyayBtYXR0ZXIgdG8gZm9ybS4gRmluZGluZyBOR0MgMTA1Mi1ERjIgd2l0aCBhbG1vc3Qgbm9uZSBzcGFya2VkIGEgY29zbWljIGRldGVjdGl2ZSBzdG9yeSEnLFxuICAgICAgZWxsaXB0aWNpdHk6IDAuMTYsXG4gICAgICBwb3NpdGlvbkFuZ2xlUmFkOiAwLjY1LFxuICAgICAgZXhwb3N1cmVCb29zdGVkOiBmYWxzZSxcbiAgICAgIGV4cG9zdXJlTGV2ZWw6IDAuMTgsXG4gICAgICB3ZWlnaGVkOiBmYWxzZSxcbiAgICAgIGNsdXN0ZXJzOiBidWlsZENsdXN0ZXJzKCduZ2MxMDUyLWRmMicsIDEwLCAyLjIsIDguNSwgMTA1MiksXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ25nYzEwNTItZGY0JyxcbiAgICAgIG5hbWU6ICdOR0MgMTA1Mi1ERjQnLFxuICAgICAgY2F0YWxvZ1RhZzogJ0RGNCBcdTAwQjcgQ2V0dXMgR3JvdXAnLFxuICAgICAgY29uc3RlbGxhdGlvbjogJ0NldHVzJyxcbiAgICAgIHJhRGlzcGxheTogJzAyaCAzOW0gMTVzJyxcbiAgICAgIGRlY0Rpc3BsYXk6ICctMDhcdTAwQjAgMDZcXCcgNTdcIicsXG4gICAgICBkaXN0YW5jZU1wYzogMjAuMCxcbiAgICAgIGVmZmVjdGl2ZVJhZGl1c0twYzogMS42LFxuICAgICAgc3RlbGxhck1hc3NTb2xhcjogMS41ZTgsXG4gICAgICB0cnVlU2lnbWFLbVM6IDYuOCxcbiAgICAgIHRydWVEYXJrTWF0dGVyRnJhY3Rpb246IDAuMDEsXG4gICAgICBhbm9tYWx5VHlwZTogJ2RhcmstbWF0dGVyLWZyZWUnLFxuICAgICAgc3VtbWFyeTogJ0Egc2Vjb25kIGRhcmstbWF0dGVyLWZyZWUgZ2hvc3Qgc2l0dGluZyBhbG9uZyB0aGUgZXhhY3Qgc2FtZSBsaW5lIG9mIGdhbGF4aWVzIGFzIERGMi4nLFxuICAgICAgazEyRmFjdDogJ0RGMiBhbmQgREY0IHNpdCBvbiBhIHN0cmFpZ2h0IHRyYWlsIG9mIGR3YXJmIGdhbGF4aWVzXHUyMDE0YSBrZXkgY2x1ZSB0aGF0IGEgaGlnaC1zcGVlZCBcImJ1bGxldC1kd2FyZlwiIGNvbGxpc2lvbiBzdHJpcHBlZCB0aGVpciBkYXJrIG1hdHRlciEnLFxuICAgICAgZWxsaXB0aWNpdHk6IDAuMTIsXG4gICAgICBwb3NpdGlvbkFuZ2xlUmFkOiAwLjI0LFxuICAgICAgZXhwb3N1cmVCb29zdGVkOiBmYWxzZSxcbiAgICAgIGV4cG9zdXJlTGV2ZWw6IDAuMTgsXG4gICAgICB3ZWlnaGVkOiBmYWxzZSxcbiAgICAgIGNsdXN0ZXJzOiBidWlsZENsdXN0ZXJzKCduZ2MxMDUyLWRmNCcsIDEwLCAxLjYsIDYuOCwgMTA1NCksXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ3ZjYy0xMjg3JyxcbiAgICAgIG5hbWU6ICdWQ0MgMTI4NycsXG4gICAgICBjYXRhbG9nVGFnOiAnVkNDIDEyODcgXHUwMEI3IFZpcmdvIENsdXN0ZXInLFxuICAgICAgY29uc3RlbGxhdGlvbjogJ1ZpcmdvJyxcbiAgICAgIHJhRGlzcGxheTogJzEyaCAzMG0gMjNzJyxcbiAgICAgIGRlY0Rpc3BsYXk6ICcrMTNcdTAwQjAgNThcXCcgNTZcIicsXG4gICAgICBkaXN0YW5jZU1wYzogMTYuNSxcbiAgICAgIGVmZmVjdGl2ZVJhZGl1c0twYzogMy4zLFxuICAgICAgc3RlbGxhck1hc3NTb2xhcjogMi44ZTcsXG4gICAgICB0cnVlU2lnbWFLbVM6IDMzLjAsXG4gICAgICB0cnVlRGFya01hdHRlckZyYWN0aW9uOiAwLjk5NixcbiAgICAgIGFub21hbHlUeXBlOiAnZGFyay1tYXR0ZXItZ2lhbnQnLFxuICAgICAgc3VtbWFyeTogJ0EgZmVhdGhlci1saWdodCBjbG91ZCBvZiBzdGFycyBvcmJpdGluZyBpbnNpZGUgYSBnaWFudCBWaXJnbyBDbHVzdGVyIGRhcmstbWF0dGVyIGhhbG8uJyxcbiAgICAgIGsxMkZhY3Q6ICdFdmVuIHdpdGggdmVyeSBmZXcgdmlzaWJsZSBzdGFycywgVkNDIDEyODdcXCdzIGdsb2J1bGFyIGNsdXN0ZXJzIHppcCBhcm91bmQgYXQgb3ZlciAzMCBrbS9zXHUyMDE0cmV2ZWFsaW5nIGh1bmRyZWRzIG9mIHRpbWVzIG1vcmUgaGlkZGVuIG1hc3MuJyxcbiAgICAgIGVsbGlwdGljaXR5OiAwLjIyLFxuICAgICAgcG9zaXRpb25BbmdsZVJhZDogLTAuODgsXG4gICAgICBleHBvc3VyZUJvb3N0ZWQ6IGZhbHNlLFxuICAgICAgZXhwb3N1cmVMZXZlbDogMC4xOCxcbiAgICAgIHdlaWdoZWQ6IGZhbHNlLFxuICAgICAgY2x1c3RlcnM6IGJ1aWxkQ2x1c3RlcnMoJ3ZjYy0xMjg3JywgMTAsIDMuMywgMzMuMCwgMTI4NyksXG4gICAgfSxcbiAgXTtcbn1cblxubGV0IHByb2NlZHVyYWxDb3VudGVyID0gMTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlUHJvY2VkdXJhbEdhbGF4eSgpOiBHYWxheHlUYXJnZXQge1xuICBjb25zdCBzZWVkID0gRGF0ZS5ub3coKSBeIChwcm9jZWR1cmFsQ291bnRlciAqIDc5MTkpO1xuICBjb25zdCByYW5kID0gc2VlZGVkUmFuZG9tKHNlZWQpO1xuICBjb25zdCBpc0RhcmtNYXR0ZXJGcmVlID0gcmFuZCgpIDwgMC40NTtcbiAgY29uc3QgbnVtID0gMTAwICsgcHJvY2VkdXJhbENvdW50ZXIgKiA3ICsgTWF0aC5mbG9vcihyYW5kKCkgKiA1KTtcbiAgcHJvY2VkdXJhbENvdW50ZXIgKz0gMTtcblxuICBjb25zdCBlZmZlY3RpdmVSYWRpdXNLcGMgPSBNYXRoLnJvdW5kKCgxLjggKyByYW5kKCkgKiAzLjApICogMTApIC8gMTA7XG4gIGNvbnN0IHN0ZWxsYXJNYXNzU29sYXIgPSBNYXRoLnJvdW5kKCgxLjIgKyByYW5kKCkgKiAyLjgpICogMTApICogMWU3O1xuICBjb25zdCB0cnVlU2lnbWFLbVMgPSBpc0RhcmtNYXR0ZXJGcmVlXG4gICAgPyBNYXRoLnJvdW5kKCg2LjUgKyByYW5kKCkgKiA0LjUpICogMTApIC8gMTBcbiAgICA6IE1hdGgucm91bmQoKDMxICsgcmFuZCgpICogMjIpICogMTApIC8gMTA7XG5cbiAgY29uc3QgcmFIID0gU3RyaW5nKE1hdGguZmxvb3IocmFuZCgpICogMjQpKS5wYWRTdGFydCgyLCAnMCcpO1xuICBjb25zdCByYU0gPSBTdHJpbmcoTWF0aC5mbG9vcihyYW5kKCkgKiA2MCkpLnBhZFN0YXJ0KDIsICcwJyk7XG4gIGNvbnN0IHJhUyA9IFN0cmluZyhNYXRoLmZsb29yKHJhbmQoKSAqIDYwKSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgY29uc3QgZGVjU2lnbiA9IHJhbmQoKSA+IDAuNSA/ICcrJyA6ICctJztcbiAgY29uc3QgZGVjRCA9IFN0cmluZyhNYXRoLmZsb29yKHJhbmQoKSAqIDQ1KSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgY29uc3QgZGVjTSA9IFN0cmluZyhNYXRoLmZsb29yKHJhbmQoKSAqIDYwKSkucGFkU3RhcnQoMiwgJzAnKTtcblxuICBjb25zdCBpZCA9IGB1ZGctc2Nhbi0ke251bX1gO1xuICByZXR1cm4ge1xuICAgIGlkLFxuICAgIG5hbWU6IGBVREctJHtudW19YCxcbiAgICBjYXRhbG9nVGFnOiBgRGVlcCBGaWVsZCBTZWN0b3IgJHtwcm9jZWR1cmFsQ291bnRlciAtIDF9YCxcbiAgICBjb25zdGVsbGF0aW9uOiBpc0RhcmtNYXR0ZXJGcmVlID8gJ1NjdWxwdG9yJyA6ICdGb3JuYXgnLFxuICAgIHJhRGlzcGxheTogYCR7cmFIfWggJHtyYU19bSAke3JhU31zYCxcbiAgICBkZWNEaXNwbGF5OiBgJHtkZWNTaWdufSR7ZGVjRH1cdTAwQjAgJHtkZWNNfScgMTJcImAsXG4gICAgZGlzdGFuY2VNcGM6IE1hdGgucm91bmQoMTggKyByYW5kKCkgKiA4NSksXG4gICAgZWZmZWN0aXZlUmFkaXVzS3BjLFxuICAgIHN0ZWxsYXJNYXNzU29sYXIsXG4gICAgdHJ1ZVNpZ21hS21TLFxuICAgIHRydWVEYXJrTWF0dGVyRnJhY3Rpb246IGlzRGFya01hdHRlckZyZWUgPyAwLjA0IDogMC45OTUsXG4gICAgYW5vbWFseVR5cGU6IGlzRGFya01hdHRlckZyZWUgPyAnZGFyay1tYXR0ZXItZnJlZScgOiAnZGFyay1tYXR0ZXItZ2lhbnQnLFxuICAgIHN1bW1hcnk6IGlzRGFya01hdHRlckZyZWVcbiAgICAgID8gJ0EgbmV3bHkgZGlzY292ZXJlZCBnaG9zdGx5IGR3YXJmIHdpdGggc3VzcGljaW91c2x5IHNsb3cgY2x1c3RlciBzcGVlZHNcdTIwMTRwb3NzaWJseSBzdHJpcHBlZCBpbiBhbiBhbmNpZW50IGNvbGxpc2lvbi4nXG4gICAgICA6ICdBIG5ld2x5IGRpc2NvdmVyZWQgZmFpbnQgZ2lhbnQgd2hvc2UgZmFzdCBzdGFyIGNsdXN0ZXJzIHBvaW50IHRvIGEgbWFzc2l2ZSBpbnZpc2libGUgZGFyay1tYXR0ZXIgaGFsby4nLFxuICAgIGsxMkZhY3Q6IGlzRGFya01hdHRlckZyZWVcbiAgICAgID8gJ1Nsb3cgY2x1c3RlciBzcGVlZHMgbWVhbiB2aXNpYmxlIHN0YXJzIGFsb25lIGNhbiBleHBsYWluIHRoZSBncmF2aXR5XHUyMDE0YW5vdGhlciBkYXJrLW1hdHRlci1mcmVlIHJlbGljISdcbiAgICAgIDogJ0Zhc3QgY2x1c3RlciBzcGVlZHMgc2hvdyB0aGF0IGludmlzaWJsZSBkYXJrIG1hdHRlciBkb21pbmF0ZXMgdGhpcyBmYWludCBnYWxheHlcXCdzIGdyYXZpdHkuJyxcbiAgICBlbGxpcHRpY2l0eTogMC4xICsgcmFuZCgpICogMC4yNixcbiAgICBwb3NpdGlvbkFuZ2xlUmFkOiAocmFuZCgpIC0gMC41KSAqIE1hdGguUEksXG4gICAgZXhwb3N1cmVCb29zdGVkOiBmYWxzZSxcbiAgICBleHBvc3VyZUxldmVsOiAwLjE4LFxuICAgIHdlaWdoZWQ6IGZhbHNlLFxuICAgIGNsdXN0ZXJzOiBidWlsZENsdXN0ZXJzKGlkLCAxMCwgZWZmZWN0aXZlUmFkaXVzS3BjLCB0cnVlU2lnbWFLbVMsIHNlZWQgKyAxNyksXG4gIH07XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgc2FtcGxlIHZlbG9jaXR5IGRpc3BlcnNpb24gKHNpZ21hIGluIGttL3MpLCBpbmZlcnJlZCBkeW5hbWljYWwgaGFsbyBtYXNzLFxuICogYW5kIGRhcmsgbWF0dGVyIHBlcmNlbnRhZ2UgZnJvbSB0aGUgcGxheWVyJ3Mgc2FtcGxlZCBnbG9idWxhciBjbHVzdGVycy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVEaXNwZXJzaW9uTWV0cmljcyhnYWxheHk6IEdhbGF4eVRhcmdldCk6IHtcbiAgc2FtcGxlZENvdW50OiBudW1iZXI7XG4gIHNpZ21hS21TOiBudW1iZXIgfCBudWxsO1xuICB0b3RhbE1hc3NTb2xhcjogbnVtYmVyIHwgbnVsbDtcbiAgZGFya01hdHRlclBjdDogbnVtYmVyIHwgbnVsbDtcbn0ge1xuICBjb25zdCBzYW1wbGVkID0gZ2FsYXh5LmNsdXN0ZXJzLmZpbHRlcigoYykgPT4gYy5zYW1wbGVkKTtcbiAgaWYgKHNhbXBsZWQubGVuZ3RoIDwgMikge1xuICAgIHJldHVybiB7XG4gICAgICBzYW1wbGVkQ291bnQ6IHNhbXBsZWQubGVuZ3RoLFxuICAgICAgc2lnbWFLbVM6IG51bGwsXG4gICAgICB0b3RhbE1hc3NTb2xhcjogbnVsbCxcbiAgICAgIGRhcmtNYXR0ZXJQY3Q6IG51bGwsXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IG1lYW4gPSBzYW1wbGVkLnJlZHVjZSgoYWNjLCBjKSA9PiBhY2MgKyBjLnJhZGlhbFZlbG9jaXR5S21TLCAwKSAvIHNhbXBsZWQubGVuZ3RoO1xuICBjb25zdCB2YXJpYW5jZSA9XG4gICAgc2FtcGxlZC5yZWR1Y2UoKGFjYywgYykgPT4gYWNjICsgKGMucmFkaWFsVmVsb2NpdHlLbVMgLSBtZWFuKSAqKiAyLCAwKSAvXG4gICAgKHNhbXBsZWQubGVuZ3RoIC0gMSk7XG4gIGNvbnN0IHNpZ21hS21TID0gTWF0aC5zcXJ0KE1hdGgubWF4KDEsIHZhcmlhbmNlKSk7XG5cbiAgLy8gVmlyaWFsIG1hc3MgZXN0aW1hdG9yIHNjYWxlZCB0byBmdWxsIGhhbG8gZXh0ZW50IChNX2hhbG8gfiAzLjJlNiAqIHNpZ21hXjIgKiBSX2UgKiBoYWxvRmFjdG9yKVxuICBjb25zdCBlbmNsb3NlZE1hc3MgPSA5LjNlNSAqIHNpZ21hS21TICogc2lnbWFLbVMgKiBnYWxheHkuZWZmZWN0aXZlUmFkaXVzS3BjO1xuICAvLyBGb3IgbWFzc2l2ZSBkYXJrLW1hdHRlciBoYWxvcywgdG90YWwgdmlyaWFsIGhhbG8gZXh0ZW5kcyB3ZWxsIGJleW9uZCBSZVxuICBjb25zdCBoYWxvQm9vc3QgPSBzaWdtYUttUyA+IDIwID8gMTguMCA6IDEuMTU7XG4gIGNvbnN0IHRvdGFsTWFzc1NvbGFyID0gTWF0aC5tYXgoZ2FsYXh5LnN0ZWxsYXJNYXNzU29sYXIsIGVuY2xvc2VkTWFzcyAqIGhhbG9Cb29zdCk7XG5cbiAgY29uc3QgZG1GcmFjdGlvbiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDAuOTk5LCAxIC0gZ2FsYXh5LnN0ZWxsYXJNYXNzU29sYXIgLyB0b3RhbE1hc3NTb2xhcikpO1xuICByZXR1cm4ge1xuICAgIHNhbXBsZWRDb3VudDogc2FtcGxlZC5sZW5ndGgsXG4gICAgc2lnbWFLbVMsXG4gICAgdG90YWxNYXNzU29sYXIsXG4gICAgZGFya01hdHRlclBjdDogZG1GcmFjdGlvbiAqIDEwMCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFNvbGFyTWFzcyhtYXNzOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBleHAgPSBNYXRoLmZsb29yKE1hdGgubG9nMTAobWFzcykpO1xuICBjb25zdCBtYW50aXNzYSA9IG1hc3MgLyAxMCAqKiBleHA7XG4gIHJldHVybiBgJHttYW50aXNzYS50b0ZpeGVkKDEpfVx1MDBENzEwXiR7ZXhwfSBNXHUyNjA5YDtcbn1cblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQ0FSRFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgdWRnX2ludHJvOiB7XG4gICAgaWQ6ICd1ZGdfaW50cm8nLFxuICAgIGV5ZWJyb3c6ICdORVcgQ09OQ0VQVCBcdTAwQjcgVUxUUkEtRElGRlVTRSBHQUxBWElFUycsXG4gICAgdGl0bGU6ICdXaGF0IGlzIGEgXCJHaG9zdFwiIFVsdHJhLURpZmZ1c2UgR2FsYXh5PycsXG4gICAgYm9keTpcbiAgICAgICdOb3JtYWwgZ2FsYXhpZXMgbGlrZSBvdXIgTWlsa3kgV2F5IHBhY2sgaHVuZHJlZHMgb2YgYmlsbGlvbnMgb2Ygc3RhcnMgaW50byBhIGJyaWdodCBzcGlyYWwuICcgK1xuICAgICAgJ1VsdHJhLURpZmZ1c2UgR2FsYXhpZXMgKFVER3MpIGFyZSBqdXN0IGFzIHdpZGUsIHlldCBjb250YWluIG9ubHkgYWJvdXQgMSUgYXMgbWFueSBzdGFyc1x1MjAxNG1ha2luZyB0aGVtIHNvIGZhaW50IHRoZXkgbG9vayBsaWtlIHBhbGUgZ2hvc3RzIG9uIG9yZGluYXJ5IHRlbGVzY29wZSBwaG90b3MuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1RoaW5rIG9mIGEgYnJpZ2h0IGNpdHkgdmVyc3VzIGEgcXVpZXQgY291bnRyeXNpZGUgdG93biBzcHJlYWQgb3ZlciB0aGUgZXhhY3Qgc2FtZSBsYW5kIGFyZWE6IHNhbWUgd2lkdGgsIGZhciBmZXdlciBsaWdodHMhJyxcbiAgfSxcbiAgdmVsb2NpdHlfZGlzcGVyc2lvbjoge1xuICAgIGlkOiAndmVsb2NpdHlfZGlzcGVyc2lvbicsXG4gICAgZXllYnJvdzogJ05FVyBDT05DRVBUIFx1MDBCNyBWRUxPQ0lUWSBESVNQRVJTSU9OIChcdTAzQzMpJyxcbiAgICB0aXRsZTogJ1dlaWdoaW5nIEludmlzaWJsZSBNYXR0ZXIgV2l0aCBTdGFyIFNwZWVkcycsXG4gICAgYm9keTpcbiAgICAgICdXZSBjYW5ub3Qgc2VlIGRhcmsgbWF0dGVyIGRpcmVjdGx5LCBzbyBhc3Ryb25vbWVycyBtZWFzdXJlIHRoZSBzcGVlZHMgb2YgZ2xvd2luZyBHbG9idWxhciBDbHVzdGVycyBvcmJpdGluZyBhIGdhbGF4eS4gJyArXG4gICAgICAnVmVsb2NpdHkgRGlzcGVyc2lvbiAoXHUwM0MzKSBtZWFzdXJlcyBob3cgd2lkZWx5IHRob3NlIHNwZWVkcyBzcHJlYWQgb3V0LiBIaWdoIFx1MDNDMyBtZWFucyBjbHVzdGVycyBhcmUgd2hpcHBpbmcgYXJvdW5kIGZhc3RcdTIwMTRzbyBlbm9ybW91cyBoaWRkZW4gZ3Jhdml0eSBtdXN0IGJlIGhvbGRpbmcgdGhlbSBpbiEnLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSW1hZ2luZSBzcGlubmluZyBhIGJhbGwgb24gYSBzdHJpbmc6IHRoZSBmYXN0ZXIgdGhlIGJhbGwgd2hpcHMgYXJvdW5kLCB0aGUgc3Ryb25nZXIgdGhlIHB1bGwgbmVlZGVkIHRvIGtlZXAgaXQgZnJvbSBmbHlpbmcgYXdheS4gR3Jhdml0eSBpcyB0aGUgc3RyaW5nIScsXG4gIH0sXG4gIGRtX2ZyZWVfbXlzdGVyeToge1xuICAgIGlkOiAnZG1fZnJlZV9teXN0ZXJ5JyxcbiAgICBleWVicm93OiAnQ09TTUlDIE1ZU1RFUlkgXHUwMEI3IERBUkstTUFUVEVSLUZSRUUgUkVMSUNTJyxcbiAgICB0aXRsZTogJ0hvdyBDYW4gYSBHYWxheHkgSGF2ZSBBbG1vc3QgTk8gRGFyayBNYXR0ZXI/JyxcbiAgICBib2R5OlxuICAgICAgJ1lvdSBqdXN0IHdlaWdoZWQgYSBkYXJrLW1hdHRlci1mcmVlIGdhbGF4eSEgSXRzIHN0YXIgY2x1c3RlcnMgbW92ZSBzbyBzbG93bHkgdGhhdCB2aXNpYmxlIHN0YXJzIGFsb25lIGV4cGxhaW4gYWxsIG9mIGl0cyBncmF2aXR5LiAnICtcbiAgICAgICdBc3Ryb25vbWVycyB0aGluayB0aGVzZSByYXJlIGdob3N0cyBmb3JtZWQgZHVyaW5nIGEgaGlnaC1zcGVlZCBcIkJ1bGxldC1Ed2FyZlwiIGNvbGxpc2lvblx1MjAxNHdoZXJlIHR3byBkd2FyZiBnYWxheGllcyBzbWFzaGVkIHRvZ2V0aGVyIGFuZCBsZWZ0IHRoZWlyIGludmlzaWJsZSBkYXJrLW1hdHRlciBoYWxvcyBiZWhpbmQhJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1N3aXRjaCB0byB0aGUgQ09MTElTSU9OIExBQiB0YWIgdG8gdGVzdCB0aGlzIHRoZW9yeSB5b3Vyc2VsZjogc21hc2ggdHdvIGR3YXJmIGdhbGF4aWVzIGF0IGhpZ2ggc3BlZWQgYW5kIHdhdGNoIHRoZSBkYXJrLW1hdHRlciBoYWxvcyBkZXRhY2ghJyxcbiAgfSxcbiAgY29sbGlzaW9uX2xhYjoge1xuICAgIGlkOiAnY29sbGlzaW9uX2xhYicsXG4gICAgZXllYnJvdzogJ0FTVFJPUEhZU0lDUyBMQUIgXHUwMEI3IEJVTExFVC1EV0FSRiBDT0xMSVNJT04nLFxuICAgIHRpdGxlOiAnSG93IENvbGxpc2lvbnMgU2VwYXJhdGUgRGFyayBNYXR0ZXIgZnJvbSBTdGFycycsXG4gICAgYm9keTpcbiAgICAgICdEYXJrIG1hdHRlciBvbmx5IGZlZWxzIGdyYXZpdHlcdTIwMTRzbyB3aGVuIHR3byBkd2FyZiBnYWxheGllcyBjb2xsaWRlIGF0IH4zMDAga20vcywgdGhlaXIgaW52aXNpYmxlIGRhcmstbWF0dGVyIGhhbG9zIHBhc3Mgc3RyYWlnaHQgdGhyb3VnaCBlYWNoIG90aGVyIGxpa2UgZ2hvc3RzLiAnICtcbiAgICAgICdPcmRpbmFyeSBnYXMgY2xvdWRzLCBob3dldmVyLCBjcmFzaCB0b2dldGhlciwgc2hvY2stY29tcHJlc3MsIGFuZCBzbG93IGRvd24gaW4gdGhlIG1pZGRsZVx1MjAxNGZvcm1pbmcgYnJhbmQtbmV3IHN0YXJzIHdpdGggYWxtb3N0IHplcm8gZGFyayBtYXR0ZXIgbGVmdCBpbnNpZGUhJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgdHdvIG1pc3R5IGNsb3VkcyBvZiB3YXRlciBkcm9wbGV0cyBjcmFzaGluZyB0b2dldGhlcjogdGhlIG1pc3Qgc3RpY2tzIGFuZCBmb3JtcyByYWluZHJvcHMgaW4gdGhlIGNlbnRlciwgd2hpbGUgaW52aXNpYmxlIHdpbmQgZ3VzdHMga2VlcCBibG93aW5nIHN0cmFpZ2h0IHBhc3QhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnVWx0cmEtRGlmZnVzZSBHYWxheHkgKFVERyknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBnaG9zdGx5IGdhbGF4eSB0aGF0IGNhbiBiZSBhcyB3aWRlIGFzIHRoZSBNaWxreSBXYXksIGJ1dCBoYXMgYXJvdW5kIDEwMCB0aW1lcyBmZXdlciBzdGFyc1x1MjAxNHJlcXVpcmluZyBzcGVjaWFsIGxvdy1zdXJmYWNlLWJyaWdodG5lc3MgdGVsZXNjb3BlcyB0byBzcG90LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRGFyayBNYXR0ZXIgSGFsbycsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBbiBpbnZpc2libGUgY2xvdWQgb2YgdW5zZWVuIG1hdHRlciBzdXJyb3VuZGluZyBtb3N0IGdhbGF4aWVzLiBJdCBkb2VzIG5vdCBlbWl0IG9yIHJlZmxlY3QgbGlnaHQsIGJ1dCBpdHMgZ3Jhdml0eSBob2xkcyBmYXN0LW9yYml0aW5nIHN0YXJzIGFuZCBjbHVzdGVycyB0b2dldGhlci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0dsb2J1bGFyIENsdXN0ZXInLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSB0aWdodGx5IHBhY2tlZCBzcGhlcmljYWwgc3dhcm0gb2YgaHVuZHJlZHMgb2YgdGhvdXNhbmRzIG9mIGFuY2llbnQgc3RhcnMgb3JiaXRpbmcgYSBnYWxheHkgbGlrZSB0aW55IGx1bWlub3VzIHNhdGVsbGl0ZXMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdWZWxvY2l0eSBEaXNwZXJzaW9uIChcdTAzQzMpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgbWVhc3VyZSAoaW4ga20vcykgb2YgaG93IHNwcmVhZCBvdXQgdGhlIHNwZWVkcyBvZiBvcmJpdGluZyBzdGFyIGNsdXN0ZXJzIGFyZS4gSGlnaGVyIFx1MDNDMyBtZWFucyBzdHJvbmdlciBncmF2aXR5IGFuZCBhIGhlYXZpZXIgZ2FsYXh5LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnS2lsb3BhcnNlYyAoa3BjKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBbiBhc3Ryb25vbWljYWwgdW5pdCBvZiBkaXN0YW5jZSBlcXVhbCB0byBhYm91dCAzLDI2MCBsaWdodC15ZWFycy4gVGhlIE1pbGt5IFdheSBpcyByb3VnaGx5IDMwIGtwYyB3aWRlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQnVsbGV0LUR3YXJmIENvbGxpc2lvbicsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIGhpZ2gtc3BlZWQgaGVhZC1vbiBjcmFzaCAofjI1MFx1MjAxMzM1MCBrbS9zKSBiZXR3ZWVuIHR3byBnYXMtcmljaCBkd2FyZiBnYWxheGllcy4gVGhlIGRhcmstbWF0dGVyIGhhbG9zIHBhc3MgcmlnaHQgdGhyb3VnaCBlYWNoIG90aGVyIHdoaWxlIHRoZSBzaG9ja2VkIGdhcyBzdGF5cyBiZWhpbmQgdG8gZm9ybSBkYXJrLW1hdHRlci1mcmVlIHJlbGljIGdhbGF4aWVzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTG93LVN1cmZhY2UtQnJpZ2h0bmVzcyBJbWFnaW5nJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0Egc3BlY2lhbCB0ZWxlc2NvcGUgdGVjaG5pcXVlIChwaW9uZWVyZWQgYnkgbXVsdGktbGVucyBhcnJheXMgbGlrZSBEcmFnb25mbHkpIHRoYXQgY3V0cyBkb3duIHN0cmF5IGdsYXJlIHNvIHVsdHJhLWZhaW50IGNsb3VkcyBvZiBzdGFybGlnaHQgYmVjb21lIHZpc2libGUuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUge1xuICBDb2xsaXNpb25TdGF0ZSxcbiAgR2FsYXh5VGFyZ2V0LFxuICBHbG9idWxhckNsdXN0ZXIsXG4gIExhYk1vZGUsXG4gIFJhZGFyUGluZyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIENhbWVyYVZpZXcge1xuICBjZW50ZXJYOiBudW1iZXI7XG4gIGNlbnRlclk6IG51bWJlcjtcbiAgLyoqIFBpeGVscyBwZXIga3BjICovXG4gIHB4UGVyS3BjOiBudW1iZXI7XG4gIHBhbktwY1g6IG51bWJlcjtcbiAgcGFuS3BjWTogbnVtYmVyO1xuICB6b29tOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCZ1N0YXIge1xuICBueDogbnVtYmVyO1xuICBueTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIHR3aW5rbGVQaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgUmFkYXJSZW5kZXJlciB7XG4gIHByaXZhdGUgYmdTdGFyczogQmdTdGFyW10gPSBbXTtcbiAgcHJpdmF0ZSBkdXN0T2Zmc2V0czogQXJyYXk8eyBhbmdsZTogbnVtYmVyOyByOiBudW1iZXI7IHNpemU6IG51bWJlcjsgYWxwaGE6IG51bWJlciB9PiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGxldCBzID0gOTE4MjczO1xuICAgIGNvbnN0IHJhbmQgPSAoKSA9PiB7XG4gICAgICBzID0gKHMgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgICByZXR1cm4gcyAvIDQyOTQ5NjcyOTY7XG4gICAgfTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTYwOyBpKyspIHtcbiAgICAgIHRoaXMuYmdTdGFycy5wdXNoKHtcbiAgICAgICAgbng6IHJhbmQoKSxcbiAgICAgICAgbnk6IHJhbmQoKSxcbiAgICAgICAgc2l6ZTogMC42ICsgcmFuZCgpICogMS40LFxuICAgICAgICBhbHBoYTogMC4xNCArIHJhbmQoKSAqIDAuNDIsXG4gICAgICAgIHR3aW5rbGVQaGFzZTogcmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE0MDsgaSsrKSB7XG4gICAgICB0aGlzLmR1c3RPZmZzZXRzLnB1c2goe1xuICAgICAgICBhbmdsZTogcmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHI6IE1hdGgucG93KHJhbmQoKSwgMC43OCkgKiAxLjksXG4gICAgICAgIHNpemU6IDAuOCArIHJhbmQoKSAqIDIuMSxcbiAgICAgICAgYWxwaGE6IDAuMDggKyByYW5kKCkgKiAwLjI1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldENhbWVyYShcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIGhlaWdodDogbnVtYmVyLFxuICAgIHBhbktwY1g6IG51bWJlcixcbiAgICBwYW5LcGNZOiBudW1iZXIsXG4gICAgem9vbTogbnVtYmVyLFxuICAgIG1vZGU6IExhYk1vZGUsXG4gICk6IENhbWVyYVZpZXcge1xuICAgIC8vIFNoaWZ0IHJhZGFyIGNlbnRlciBzbGlnaHRseSBsZWZ0IG9uIHdpZGUgZGVza3RvcCBzY3JlZW5zIHNvIHRoZSByaWdodCBpbnN0cnVtZW50IHBhbmVsIGRvZXNuJ3Qgb2JzY3VyZSB0aGUgZ2FsYXh5XG4gICAgY29uc3QgcmlnaHRPZmZzZXQgPSB3aWR0aCA+IDkwMCA/IC0xMzUgOiAwO1xuICAgIGNvbnN0IGJvdHRvbU9mZnNldCA9IHdpZHRoIDw9IDkwMCA/IC00MiA6IDEyO1xuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHdpZHRoLCBoZWlnaHQpO1xuICAgIGNvbnN0IGJhc2VTcGFuS3BjID0gbW9kZSA9PT0gJ2NvbGxpc2lvbicgPyA1NiA6IDI0O1xuICAgIGNvbnN0IHB4UGVyS3BjID0gKChtaW5EaW0gKiAwLjg0KSAvIGJhc2VTcGFuS3BjKSAqIHpvb207XG5cbiAgICByZXR1cm4ge1xuICAgICAgY2VudGVyWDogd2lkdGggKiAwLjUgKyByaWdodE9mZnNldCxcbiAgICAgIGNlbnRlclk6IGhlaWdodCAqIDAuNSArIGJvdHRvbU9mZnNldCxcbiAgICAgIHB4UGVyS3BjLFxuICAgICAgcGFuS3BjWCxcbiAgICAgIHBhbktwY1ksXG4gICAgICB6b29tLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMga3BjVG9TY3JlZW4oY2FtOiBDYW1lcmFWaWV3LCB4S3BjOiBudW1iZXIsIHlLcGM6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IGNhbS5jZW50ZXJYICsgKHhLcGMgLSBjYW0ucGFuS3BjWCkgKiBjYW0ucHhQZXJLcGMsXG4gICAgICB5OiBjYW0uY2VudGVyWSArICh5S3BjIC0gY2FtLnBhbktwY1kpICogY2FtLnB4UGVyS3BjLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc2NyZWVuVG9LcGMoY2FtOiBDYW1lcmFWaWV3LCBzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogeyB4S3BjOiBudW1iZXI7IHlLcGM6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeEtwYzogKHN4IC0gY2FtLmNlbnRlclgpIC8gY2FtLnB4UGVyS3BjICsgY2FtLnBhbktwY1gsXG4gICAgICB5S3BjOiAoc3kgLSBjYW0uY2VudGVyWSkgLyBjYW0ucHhQZXJLcGMgKyBjYW0ucGFuS3BjWSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIGhlaWdodDogbnVtYmVyLFxuICAgIHRpbWVTZWM6IG51bWJlcixcbiAgICBtb2RlOiBMYWJNb2RlLFxuICAgIGNhbTogQ2FtZXJhVmlldyxcbiAgICBnYWxheHk6IEdhbGF4eVRhcmdldCxcbiAgICBjb2xsaXNpb246IENvbGxpc2lvblN0YXRlLFxuICAgIHBpbmdzOiBSYWRhclBpbmdbXSxcbiAgICBhbm9tYWx5R2xvdzogbnVtYmVyLFxuICAgIHBvaW50ZXJTY3JlZW46IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IGFjdGl2ZTogYm9vbGVhbiB9LFxuICAgIGhvdmVyZWRDbHVzdGVyOiBHbG9idWxhckNsdXN0ZXIgfCBudWxsLFxuICAgIGlzVGl0bGVTY3JlZW46IGJvb2xlYW4sXG4gICk6IHZvaWQge1xuICAgIC8vIDEuIERlZXAgY2hhcmNvYWwgb2JzZXJ2YXRvcnkgYmFja2Ryb3BcbiAgICBjb25zdCBiZ0dyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICBjYW0uY2VudGVyWCxcbiAgICAgIGNhbS5jZW50ZXJZLFxuICAgICAgMjAsXG4gICAgICBjYW0uY2VudGVyWCxcbiAgICAgIGNhbS5jZW50ZXJZLFxuICAgICAgTWF0aC5tYXgod2lkdGgsIGhlaWdodCkgKiAwLjg1LFxuICAgICk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzE4MWQyNicpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJyMxMjE2MWQnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMGMwZjE0Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgd2lkdGgsIGhlaWdodCk7XG5cbiAgICAvLyAyLiBTdWJ0bGUgZGVlcC1maWVsZCBnb3NzYW1lciBzdGFyZmllbGRcbiAgICB0aGlzLmRyYXdCYWNrZ3JvdW5kU3RhcnMoY3R4LCB3aWR0aCwgaGVpZ2h0LCB0aW1lU2VjKTtcblxuICAgIC8vIDMuIENvb3JkaW5hdGUgcmFkYXIgZ3JpZCAmIHJhZGlhbCByaW5nc1xuICAgIHRoaXMuZHJhd0Nvb3JkaW5hdGVSYWRhcihjdHgsIHdpZHRoLCBoZWlnaHQsIGNhbSwgdGltZVNlYywgbW9kZSk7XG5cbiAgICAvLyA0LiBNb2RlLXNwZWNpZmljIGFzdHJvbm9taWNhbCBzdWJqZWN0XG4gICAgaWYgKG1vZGUgPT09ICdzdXJ2ZXknKSB7XG4gICAgICB0aGlzLmRyYXdTdXJ2ZXlHYWxheHkoY3R4LCBjYW0sIGdhbGF4eSwgdGltZVNlYywgYW5vbWFseUdsb3csIGhvdmVyZWRDbHVzdGVyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kcmF3Q29sbGlzaW9uU2ltKGN0eCwgY2FtLCBjb2xsaXNpb24sIHRpbWVTZWMpO1xuICAgIH1cblxuICAgIC8vIDUuIEV4cGFuZGluZyBzaWx2ZXIgc29uYXIgcGluZyByaW5nc1xuICAgIHRoaXMuZHJhd1BpbmdzKGN0eCwgY2FtLCBwaW5ncyk7XG5cbiAgICAvLyA2LiBJbnRlcmFjdGl2ZSB2ZWN0b3IgY3Jvc3NoYWlyIGN1cnNvciAoZHVyaW5nIGdhbWVwbGF5KVxuICAgIGlmICghaXNUaXRsZVNjcmVlbiAmJiBwb2ludGVyU2NyZWVuLmFjdGl2ZSkge1xuICAgICAgdGhpcy5kcmF3Q3Jvc3NoYWlyKGN0eCwgd2lkdGgsIGhlaWdodCwgcG9pbnRlclNjcmVlbi54LCBwb2ludGVyU2NyZWVuLnksIGhvdmVyZWRDbHVzdGVyICE9PSBudWxsKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZ3JvdW5kU3RhcnMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICB0aW1lU2VjOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBzdGFyIG9mIHRoaXMuYmdTdGFycykge1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNzIgKyAwLjI4ICogTWF0aC5zaW4odGltZVNlYyAqIDEuNCArIHN0YXIudHdpbmtsZVBoYXNlKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMTgsIDIyOCwgMjQ1LCAkeyhzdGFyLmFscGhhICogdHdpbmtsZSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3Rhci5ueCAqIHdpZHRoLCBzdGFyLm55ICogaGVpZ2h0LCBzdGFyLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb29yZGluYXRlUmFkYXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICBjYW06IENhbWVyYVZpZXcsXG4gICAgdGltZVNlYzogbnVtYmVyLFxuICAgIG1vZGU6IExhYk1vZGUsXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgZ3JpZFN0ZXBLcGMgPSBtb2RlID09PSAnY29sbGlzaW9uJyA/IDEwIDogNTtcbiAgICBjb25zdCBvcmlnaW4gPSB0aGlzLmtwY1RvU2NyZWVuKGNhbSwgMCwgMCk7XG5cbiAgICAvLyBDYXJ0ZXNpYW4gY29vcmRpbmF0ZSBncmlkIGxpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTYwLCAxNzgsIDIwNiwgMC4wOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IG1heEtwY1NwYW4gPSBNYXRoLmNlaWwoTWF0aC5tYXgod2lkdGgsIGhlaWdodCkgLyBjYW0ucHhQZXJLcGMpICsgZ3JpZFN0ZXBLcGM7XG4gICAgY29uc3Qgc3RhcnRLcGMgPSAtTWF0aC5jZWlsKG1heEtwY1NwYW4gLyBncmlkU3RlcEtwYykgKiBncmlkU3RlcEtwYztcbiAgICBjb25zdCBlbmRLcGMgPSBNYXRoLmNlaWwobWF4S3BjU3BhbiAvIGdyaWRTdGVwS3BjKSAqIGdyaWRTdGVwS3BjO1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGsgPSBzdGFydEtwYzsgayA8PSBlbmRLcGM7IGsgKz0gZ3JpZFN0ZXBLcGMpIHtcbiAgICAgIGNvbnN0IHBYID0gdGhpcy5rcGNUb1NjcmVlbihjYW0sIGssIDApLng7XG4gICAgICBpZiAocFggPj0gMCAmJiBwWCA8PSB3aWR0aCkge1xuICAgICAgICBjdHgubW92ZVRvKHBYLCAwKTtcbiAgICAgICAgY3R4LmxpbmVUbyhwWCwgaGVpZ2h0KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHBZID0gdGhpcy5rcGNUb1NjcmVlbihjYW0sIDAsIGspLnk7XG4gICAgICBpZiAocFkgPj0gMCAmJiBwWSA8PSBoZWlnaHQpIHtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCBwWSk7XG4gICAgICAgIGN0eC5saW5lVG8od2lkdGgsIHBZKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUHJpbmNpcGFsIGNyb3NzaGFpciBheGVzIHRocm91Z2ggb3JpZ2luXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTg2LCAyMDIsIDIyOCwgMC4xNyknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNl0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKG9yaWdpbi54LCAwKTtcbiAgICBjdHgubGluZVRvKG9yaWdpbi54LCBoZWlnaHQpO1xuICAgIGN0eC5tb3ZlVG8oMCwgb3JpZ2luLnkpO1xuICAgIGN0eC5saW5lVG8od2lkdGgsIG9yaWdpbi55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIENvbmNlbnRyaWMgcmFkYXIgcmFuZ2UgcmluZ3NcbiAgICBjb25zdCByaW5nU3RlcCA9IG1vZGUgPT09ICdjb2xsaXNpb24nID8gMTAgOiA0O1xuICAgIGNvbnN0IHJpbmdDb3VudCA9IDQ7XG4gICAgY3R4LmZvbnQgPSAnMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTY4LCAxODQsIDIxMCwgMC40MiknO1xuXG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gcmluZ0NvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHJLcGMgPSBpICogcmluZ1N0ZXA7XG4gICAgICBjb25zdCByUHggPSByS3BjICogY2FtLnB4UGVyS3BjO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgICAgaSA9PT0gcmluZ0NvdW50XG4gICAgICAgICAgPyAncmdiYSgxOTUsIDIxMCwgMjM2LCAwLjIyKSdcbiAgICAgICAgICA6ICdyZ2JhKDE3MCwgMTg4LCAyMTYsIDAuMTMpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhvcmlnaW4ueCwgb3JpZ2luLnksIHJQeCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBSYW5nZSByaW5nIGxhYmVsXG4gICAgICBjdHguZmlsbFRleHQoYCR7cktwY30ga3BjYCwgb3JpZ2luLnggKyByUHggKiAwLjcwNyArIDUsIG9yaWdpbi55IC0gclB4ICogMC43MDcgLSA0KTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgcm90YXRpbmcgcmFkYXIgc3dlZXAgYmVhbVxuICAgIGNvbnN0IHN3ZWVwQW5nbGUgPSAodGltZVNlYyAqIDAuMzUpICUgKE1hdGguUEkgKiAyKTtcbiAgICBjb25zdCBtYXhSaW5nUHggPSByaW5nQ291bnQgKiByaW5nU3RlcCAqIGNhbS5weFBlcktwYztcbiAgICBjb25zdCBzd2VlcEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICBvcmlnaW4ueCxcbiAgICAgIG9yaWdpbi55LFxuICAgICAgMCxcbiAgICAgIG9yaWdpbi54LFxuICAgICAgb3JpZ2luLnksXG4gICAgICBtYXhSaW5nUHgsXG4gICAgKTtcbiAgICBzd2VlcEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDIxMCwgMjI2LCAyNTAsIDAuMDkpJyk7XG4gICAgc3dlZXBHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMTAsIDIyNiwgMjUwLCAwLjApJyk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gc3dlZXBHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKG9yaWdpbi54LCBvcmlnaW4ueSk7XG4gICAgY3R4LmFyYyhvcmlnaW4ueCwgb3JpZ2luLnksIG1heFJpbmdQeCwgc3dlZXBBbmdsZSAtIDAuMzIsIHN3ZWVwQW5nbGUpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gTGVhZGluZyByYWRhciBuZWVkbGVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMjAsIDIzMiwgMjUyLCAwLjI0KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhvcmlnaW4ueCwgb3JpZ2luLnkpO1xuICAgIGN0eC5saW5lVG8oXG4gICAgICBvcmlnaW4ueCArIE1hdGguY29zKHN3ZWVwQW5nbGUpICogbWF4UmluZ1B4LFxuICAgICAgb3JpZ2luLnkgKyBNYXRoLnNpbihzd2VlcEFuZ2xlKSAqIG1heFJpbmdQeCxcbiAgICApO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdXJ2ZXlHYWxheHkoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY2FtOiBDYW1lcmFWaWV3LFxuICAgIGdhbGF4eTogR2FsYXh5VGFyZ2V0LFxuICAgIHRpbWVTZWM6IG51bWJlcixcbiAgICBhbm9tYWx5R2xvdzogbnVtYmVyLFxuICAgIGhvdmVyZWRDbHVzdGVyOiBHbG9idWxhckNsdXN0ZXIgfCBudWxsLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBvcmlnaW4gPSB0aGlzLmtwY1RvU2NyZWVuKGNhbSwgMCwgMCk7XG4gICAgY29uc3QgcmVQeCA9IGdhbGF4eS5lZmZlY3RpdmVSYWRpdXNLcGMgKiBjYW0ucHhQZXJLcGM7XG4gICAgY29uc3QgZXhwID0gZ2FsYXh5LmV4cG9zdXJlTGV2ZWw7IC8vIDAuMTggLT4gMS4wIHdoZW4gZXhwb3N1cmUgYm9vc3RlZFxuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKG9yaWdpbi54LCBvcmlnaW4ueSk7XG4gICAgY3R4LnJvdGF0ZShnYWxheHkucG9zaXRpb25BbmdsZVJhZCk7XG5cbiAgICAvLyBEYXJrLW1hdHRlciBoYWxvIHJldmVhbCBnbG93IHdoZW4gd2VpZ2hlZCBhcyBhIGRhcmstbWF0dGVyIGdpYW50IChvciBicmlnaHQgc2lsdmVyIGF1cmEgb24gYW55IGFub21hbHkpXG4gICAgaWYgKGdhbGF4eS53ZWlnaGVkIHx8IGFub21hbHlHbG93ID4gMC4wMSkge1xuICAgICAgY29uc3QgYXVyYVN0cmVuZ3RoID0gTWF0aC5tYXgoYW5vbWFseUdsb3csIGdhbGF4eS53ZWlnaGVkID8gMC41NSA6IDApO1xuICAgICAgY29uc3QgaGFsb1JhZGl1cyA9XG4gICAgICAgIGdhbGF4eS5hbm9tYWx5VHlwZSA9PT0gJ2RhcmstbWF0dGVyLWdpYW50JyA/IHJlUHggKiAzLjEgOiByZVB4ICogMS45O1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjkyICsgMC4wOCAqIE1hdGguc2luKHRpbWVTZWMgKiAyLjQpO1xuXG4gICAgICBjb25zdCBhdXJhR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCByZVB4ICogMC4yLCAwLCAwLCBoYWxvUmFkaXVzICogcHVsc2UpO1xuICAgICAgaWYgKGdhbGF4eS5hbm9tYWx5VHlwZSA9PT0gJ2RhcmstbWF0dGVyLWdpYW50Jykge1xuICAgICAgICBhdXJhR3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMTc1LCAyMDgsIDI0NSwgJHsoMC4yMiAqIGF1cmFTdHJlbmd0aCkudG9GaXhlZCgzKX0pYCk7XG4gICAgICAgIGF1cmFHcmFkLmFkZENvbG9yU3RvcCgwLjU1LCBgcmdiYSgxNDAsIDE4MiwgMjMwLCAkeygwLjE0ICogYXVyYVN0cmVuZ3RoKS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgICAgYXVyYUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE0MCwgMTgyLCAyMzAsIDApJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhdXJhR3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjQ0LCAyNDAsIDIzMCwgJHsoMC4yNCAqIGF1cmFTdHJlbmd0aCkudG9GaXhlZCgzKX0pYCk7XG4gICAgICAgIGF1cmFHcmFkLmFkZENvbG9yU3RvcCgwLjYsIGByZ2JhKDIyMCwgMjI4LCAyNDIsICR7KDAuMTAgKiBhdXJhU3RyZW5ndGgpLnRvRml4ZWQoMyl9KWApO1xuICAgICAgICBhdXJhR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjIwLCAyMjgsIDI0MiwgMCknKTtcbiAgICAgIH1cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBhdXJhR3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgaGFsb1JhZGl1cyAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBPdXRlciBkYXNoZWQgZGFyay1tYXR0ZXIgYm91bmRhcnkgY29udG91ciBmb3IgZGFyay1tYXR0ZXIgZ2lhbnRzXG4gICAgICBpZiAoZ2FsYXh5LmFub21hbHlUeXBlID09PSAnZGFyay1tYXR0ZXItZ2lhbnQnKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDE4MiwgMjEyLCAyNDgsICR7KDAuNDUgKiBhdXJhU3RyZW5ndGgpLnRvRml4ZWQoMyl9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNl0pO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoMCwgMCwgcmVQeCAqIDIuNTUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEdvc3NhbWVyIGRpZmZ1c2Ugc3RlbGxhciBjbG91ZCAoc2NhbGVzIGhvcml6b250YWxseS92ZXJ0aWNhbGx5IGJ5IGVsbGlwdGljaXR5KVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKDEsIDEgLSBnYWxheHkuZWxsaXB0aWNpdHkpO1xuXG4gICAgY29uc3QgY2xvdWRSYWRpdXMgPSByZVB4ICogMi4xNTtcbiAgICBjb25zdCBjbG91ZEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMCwgMCwgMCwgMCwgMCwgY2xvdWRSYWRpdXMpO1xuICAgIGNsb3VkR3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjM2LCAyNDIsIDI1MiwgJHsoMC40NiAqIGV4cCkudG9GaXhlZCgzKX0pYCk7XG4gICAgY2xvdWRHcmFkLmFkZENvbG9yU3RvcCgwLjMyLCBgcmdiYSgyMDIsIDIxNCwgMjM0LCAkeygwLjI4ICogZXhwKS50b0ZpeGVkKDMpfSlgKTtcbiAgICBjbG91ZEdyYWQuYWRkQ29sb3JTdG9wKDAuNywgYHJnYmEoMTU1LCAxNzIsIDE5OCwgJHsoMC4xMSAqIGV4cCkudG9GaXhlZCgzKX0pYCk7XG4gICAgY2xvdWRHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMzAsIDE0OCwgMTc2LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjbG91ZEdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgY2xvdWRSYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gVmVjdG9yIHN1cmZhY2UtYnJpZ2h0bmVzcyBpc29waG90ZSBjb250b3Vyc1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDw9IDM7IGkrKykge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjIwLCAyMzIsIDI1MCwgJHsoKDAuMjIgLSBpICogMC4wNSkgKiBleHApLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgcmVQeCAqICgwLjU1ICogaSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBHb3NzYW1lciBzaWx2ZXIgZHVzdCBmbGVja3NcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kdXN0T2Zmc2V0cykge1xuICAgICAgY29uc3QgYSA9IGQuYW5nbGUgKyB0aW1lU2VjICogMC4wMTU7XG4gICAgICBjb25zdCBweCA9IE1hdGguY29zKGEpICogZC5yICogcmVQeDtcbiAgICAgIGNvbnN0IHB5ID0gTWF0aC5zaW4oYSkgKiBkLnIgKiByZVB4O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIzNSwgMjQyLCAyNTUsICR7KGQuYWxwaGEgKiBleHApLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgZC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIERyYXcgb3JiaXRpbmcgR2xvYnVsYXIgQ2x1c3RlcnMgaW4gd29ybGQgc3BhY2VcbiAgICBmb3IgKGNvbnN0IGMgb2YgZ2FsYXh5LmNsdXN0ZXJzKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmtwY1RvU2NyZWVuKGNhbSwgYy54S3BjLCBjLnlLcGMpO1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gaG92ZXJlZENsdXN0ZXI/LmlkID09PSBjLmlkO1xuICAgICAgY29uc3QgZ2xvd1JhZGl1cyA9IGlzSG92ZXJlZCA/IDE2IDogYy5zYW1wbGVkID8gMTMgOiAxMDtcblxuICAgICAgLy8gU3VidGxlIHNwZWN0cmFsIHRpbnQgb25jZSBzYW1wbGVkIChibHVlLXNpbHZlciBhcHByb2FjaGluZywgd2FybS1zaWx2ZXIgcmVjZWRpbmcpXG4gICAgICBjb25zdCBpc0JsdWVTaGlmdCA9IGMucmFkaWFsVmVsb2NpdHlLbVMgPCAwO1xuICAgICAgY29uc3QgY29yZUNvbG9yID0gYy5zYW1wbGVkXG4gICAgICAgID8gaXNCbHVlU2hpZnRcbiAgICAgICAgICA/ICcjYTlkNGY1J1xuICAgICAgICAgIDogJyNmMGM0YWUnXG4gICAgICAgIDogJyNlZWY0ZmYnO1xuXG4gICAgICBjb25zdCBnY0dyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQocG9zLngsIHBvcy55LCAwLjUsIHBvcy54LCBwb3MueSwgZ2xvd1JhZGl1cyk7XG4gICAgICBnY0dyYWQuYWRkQ29sb3JTdG9wKDAsIGNvcmVDb2xvcik7XG4gICAgICBnY0dyYWQuYWRkQ29sb3JTdG9wKFxuICAgICAgICAwLjM4LFxuICAgICAgICBjLnNhbXBsZWRcbiAgICAgICAgICA/IGlzQmx1ZVNoaWZ0XG4gICAgICAgICAgICA/ICdyZ2JhKDEzOCwgMTk0LCAyMzgsIDAuNDUpJ1xuICAgICAgICAgICAgOiAncmdiYSgyMzIsIDE3OCwgMTUwLCAwLjQ1KSdcbiAgICAgICAgICA6IGByZ2JhKDIxOCwgMjMwLCAyNTAsICR7KDAuMzIgKyAwLjI1ICogZXhwKS50b0ZpeGVkKDMpfSlgLFxuICAgICAgKTtcbiAgICAgIGdjR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjE4LCAyMzAsIDI1MCwgMCknKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdjR3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCBnbG93UmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBCcmlnaHQgY3Jpc3Agc3Rhci1jbHVzdGVyIGNvcmVcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHBvcy54LCBwb3MueSwgYy5zYW1wbGVkID8gMy4yIDogMi42LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBUYXJnZXQgcmV0aWNsZSByaW5nIGZvciB1bnNhbXBsZWQgLyBob3ZlcmVkIC8gc2FtcGxlZCBjbHVzdGVyc1xuICAgICAgaWYgKGMuc2FtcGxlZCkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0JsdWVTaGlmdFxuICAgICAgICAgID8gJ3JnYmEoMTYyLCAyMTIsIDI0OCwgMC44NSknXG4gICAgICAgICAgOiAncmdiYSgyNDAsIDE5NiwgMTc0LCAwLjg1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIDksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIC8vIFJhZGlhbCB2ZWxvY2l0eSBsYWJlbFxuICAgICAgICBjb25zdCBzaWduID0gYy5yYWRpYWxWZWxvY2l0eUttUyA+PSAwID8gJysnIDogJyc7XG4gICAgICAgIGN0eC5mb250ID0gJzEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBjb3JlQ29sb3I7XG4gICAgICAgIGN0eC5maWxsVGV4dChcbiAgICAgICAgICBgJHtzaWdufSR7Yy5yYWRpYWxWZWxvY2l0eUttUy50b0ZpeGVkKDApfSBrbS9zYCxcbiAgICAgICAgICBwb3MueCArIDEyLFxuICAgICAgICAgIHBvcy55ICsgMyxcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGltZVNlYyAqIDMuMCArIGMub3JiaXRBbmdsZSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0hvdmVyZWRcbiAgICAgICAgICA/ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuOTUpJ1xuICAgICAgICAgIDogYHJnYmEoMjE1LCAyMjgsIDI1MCwgJHsoMC4yOCArIDAuMyAqIHB1bHNlICogZXhwKS50b0ZpeGVkKDMpfSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gaXNIb3ZlcmVkID8gMS44IDogMS4wO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCBpc0hvdmVyZWQgPyAxMyA6IDguNSArIHB1bHNlICogMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGdhbGF4eSBjZW50ZXIgdGFnXG4gICAgY3R4LmZvbnQgPSAnMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjI0LCAyMzQsIDI1MCwgMC43MiknO1xuICAgIGN0eC5maWxsVGV4dChnYWxheHkubmFtZS50b1VwcGVyQ2FzZSgpLCBvcmlnaW4ueCArIDEwLCBvcmlnaW4ueSAtIHJlUHggLSAxMCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb2xsaXNpb25TaW0oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY2FtOiBDYW1lcmFWaWV3LFxuICAgIHNpbTogQ29sbGlzaW9uU3RhdGUsXG4gICAgdGltZVNlYzogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gUHJlLWxhdW5jaCB2ZWN0b3IgdHJhamVjdG9yeSBwcmV2aWV3XG4gICAgaWYgKCFzaW0ucnVubmluZyAmJiAhc2ltLmNvbXBsZXRlZCkge1xuICAgICAgY29uc3QgYVN0YXJ0ID0gdGhpcy5rcGNUb1NjcmVlbihjYW0sIHNpbS5oYWxvQS54LCBzaW0uaGFsb0EueSk7XG4gICAgICBjb25zdCBiU3RhcnQgPSB0aGlzLmtwY1RvU2NyZWVuKGNhbSwgc2ltLmhhbG9CLngsIHNpbS5oYWxvQi55KTtcbiAgICAgIGNvbnN0IGFFbmQgPSB0aGlzLmtwY1RvU2NyZWVuKGNhbSwgNiwgc2ltLmhhbG9BLnkpO1xuICAgICAgY29uc3QgYkVuZCA9IHRoaXMua3BjVG9TY3JlZW4oY2FtLCAtNiwgc2ltLmhhbG9CLnkpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMTIsIDIyNiwgMjQ4LCAwLjMyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs2LCA2XSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGFTdGFydC54LCBhU3RhcnQueSk7XG4gICAgICBjdHgubGluZVRvKGFFbmQueCwgYUVuZC55KTtcbiAgICAgIGN0eC5tb3ZlVG8oYlN0YXJ0LngsIGJTdGFydC55KTtcbiAgICAgIGN0eC5saW5lVG8oYkVuZC54LCBiRW5kLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICB9XG5cbiAgICAvLyBMdW1pbm91cyBzaWx2ZXIgc2hvY2t3YXZlIGZsYXNoIG9uIGltcGFjdFxuICAgIGlmIChzaW0uc2hvY2tGbGFzaCA+IDAuMDEpIHtcbiAgICAgIGNvbnN0IGNQb3MgPSB0aGlzLmtwY1RvU2NyZWVuKGNhbSwgMCwgMCk7XG4gICAgICBjb25zdCBtYXhSID0gKDEuMTUgLSBzaW0uc2hvY2tGbGFzaCkgKiAxOCAqIGNhbS5weFBlcktwYztcbiAgICAgIGNvbnN0IHNob2NrR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjUG9zLngsIGNQb3MueSwgMCwgY1Bvcy54LCBjUG9zLnksIE1hdGgubWF4KDEwLCBtYXhSKSk7XG4gICAgICBzaG9ja0dyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI0NSwgMjUwLCAyNTUsICR7KDAuNTUgKiBzaW0uc2hvY2tGbGFzaCkudG9GaXhlZCgzKX0pYCk7XG4gICAgICBzaG9ja0dyYWQuYWRkQ29sb3JTdG9wKDAuNTUsIGByZ2JhKDE5NSwgMjIwLCAyNTAsICR7KDAuMjggKiBzaW0uc2hvY2tGbGFzaCkudG9GaXhlZCgzKX0pYCk7XG4gICAgICBzaG9ja0dyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE4MCwgMjA4LCAyNDUsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc2hvY2tHcmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjUG9zLngsIGNQb3MueSwgTWF0aC5tYXgoMTAsIG1heFIpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNDAsIDI0NywgMjU1LCAkeygwLjggKiBzaW0uc2hvY2tGbGFzaCkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGNQb3MueCwgY1Bvcy55LCBNYXRoLm1heCg4LCBtYXhSICogMC44NSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBTZXBhcmF0aW9uIHRldGhlciBsaW5lcyBiZXR3ZWVuIGRldGFjaGVkIGRhcmstbWF0dGVyIGhhbG9zIGFuZCBiYXJ5b25pYyBjb3Jlc1xuICAgIGlmIChzaW0uaW1wYWN0VHJpZ2dlcmVkICYmIHNpbS5oYWxvU2VwYXJhdGlvbktwYyA+IDEuNSkge1xuICAgICAgY29uc3QgZHJhd1RldGhlciA9IChcbiAgICAgICAgaGFsbzogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9LFxuICAgICAgICBjb3JlOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sXG4gICAgICApID0+IHtcbiAgICAgICAgY29uc3QgaHAgPSB0aGlzLmtwY1RvU2NyZWVuKGNhbSwgaGFsby54LCBoYWxvLnkpO1xuICAgICAgICBjb25zdCBjcCA9IHRoaXMua3BjVG9TY3JlZW4oY2FtLCBjb3JlLngsIGNvcmUueSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE2NiwgMjA0LCAyNDQsIDAuMzgpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs0LCA1XSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhjcC54LCBjcC55KTtcbiAgICAgICAgY3R4LmxpbmVUbyhocC54LCBocC55KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgfTtcbiAgICAgIGRyYXdUZXRoZXIoc2ltLmhhbG9BLCBzaW0uY29yZUEpO1xuICAgICAgZHJhd1RldGhlcihzaW0uaGFsb0IsIHNpbS5jb3JlQik7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBEYXJrIE1hdHRlciBIYWxvcyAoZ2hvc3RseSBzaWx2ZXItYmx1ZSBvdXRlciByaW5ncyAmIGRpZmZ1c2UgY2xvdWRzKVxuICAgIGNvbnN0IGRyYXdIYWxvUmluZyA9IChoYWxvOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sIGxhYmVsOiBzdHJpbmcpID0+IHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmtwY1RvU2NyZWVuKGNhbSwgaGFsby54LCBoYWxvLnkpO1xuICAgICAgY29uc3QgclB4ID0gOC40ICogY2FtLnB4UGVyS3BjO1xuXG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHAueCwgcC55LCByUHggKiAwLjEsIHAueCwgcC55LCByUHgpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTU0LCAxOTIsIDIzNiwgMC4xNiknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNiwgJ3JnYmEoMTMyLCAxNzQsIDIyNCwgMC4xMCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEzMiwgMTc0LCAyMjQsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHJQeCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTYyLCAyMDIsIDI0NCwgMC41NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgclB4ICogMC44NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgY3R4LmZvbnQgPSAnMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNzYsIDIxMCwgMjQ4LCAwLjg4KSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWwsIHAueCAtIDI4LCBwLnkgLSByUHggKiAwLjg1IC0gNyk7XG4gICAgfTtcblxuICAgIGRyYXdIYWxvUmluZyhzaW0uaGFsb0EsICdETSBIQUxPIEEnKTtcbiAgICBkcmF3SGFsb1Jpbmcoc2ltLmhhbG9CLCAnRE0gSEFMTyBCJyk7XG5cbiAgICAvLyBEcmF3IHNpbXVsYXRpb24gcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwdCBvZiBzaW0ucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMua3BjVG9TY3JlZW4oY2FtLCBwdC54LCBwdC55KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgICBwdC5raW5kID09PSAnZG0nXG4gICAgICAgICAgPyBgcmdiYSgxNTUsIDE5NiwgMjM4LCAke3B0LmFscGhhLnRvRml4ZWQoMil9KWBcbiAgICAgICAgICA6IGByZ2JhKDI0NiwgMjQwLCAyMjYsICR7cHQuYWxwaGEudG9GaXhlZCgyKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3AueCwgc3AueSwgcHQuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGNvbmRlbnNlZCBEYXJrLU1hdHRlci1GcmVlIFJlbGljcyAod2hlbiBidWxsZXQtZHdhcmYgc2VwYXJhdGlvbiBzdWNjZWVkcylcbiAgICBmb3IgKGNvbnN0IHJlbGljIG9mIHNpbS5yZWxpY3MpIHtcbiAgICAgIGNvbnN0IHJwID0gdGhpcy5rcGNUb1NjcmVlbihjYW0sIHJlbGljLngsIHJlbGljLnkpO1xuICAgICAgY29uc3QgclB4ID0gcmVsaWMucmFkaXVzICogY2FtLnB4UGVyS3BjO1xuICAgICAgY29uc3Qgc2hpbW1lciA9IDAuODggKyAwLjEyICogTWF0aC5zaW4odGltZVNlYyAqIDQuMCArIHJlbGljLngpO1xuXG4gICAgICBjb25zdCByZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChycC54LCBycC55LCAxLCBycC54LCBycC55LCByUHggKiAxLjkgKiBzaGltbWVyKTtcbiAgICAgIHJnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1MywgMjQ1LCAwLjkyKScpO1xuICAgICAgcmcuYWRkQ29sb3JTdG9wKDAuNDIsICdyZ2JhKDIzNSwgMjQwLCAyNTAsIDAuNDUpJyk7XG4gICAgICByZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjIwLCAyMzIsIDI1MiwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSByZztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocnAueCwgcnAueSwgclB4ICogMS45ICogc2hpbW1lciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC44OCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocnAueCwgcnAueSwgclB4ICogMC45NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZm9udCA9ICcxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5maWxsVGV4dChyZWxpYy5sYWJlbCwgcnAueCAtIDM2LCBycC55ICsgclB4ICsgMTQpO1xuICAgIH1cblxuICAgIC8vIE9uLWNhbnZhcyBMZWdlbmQgKHRvcC1sZWZ0IGJlbG93IHRvcGJhcilcbiAgICBjb25zdCBseCA9IDIwO1xuICAgIGNvbnN0IGx5ID0gODY7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE2LCAyMCwgMjgsIDAuNzgpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxODYsIDIwMiwgMjI4LCAwLjI1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QobHgsIGx5LCAyMTAsIDU2LCA2KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5mb250ID0gJzExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTYyLCAyMDIsIDI0NCwgMC44NSknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbMywgM10pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGx4ICsgMTgsIGx5ICsgMjAsIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNiOWQ3ZjUnO1xuICAgIGN0eC5maWxsVGV4dCgnRGFyayBNYXR0ZXIgSGFsbycsIGx4ICsgMzIsIGx5ICsgMjQpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjZmMGUyJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhseCArIDE4LCBseSArIDQwLCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2VlZjNmYic7XG4gICAgY3R4LmZpbGxUZXh0KCdWaXNpYmxlIFN0YXJzICYgR2FzJywgbHggKyAzMiwgbHkgKyA0NCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGluZ3MoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY2FtOiBDYW1lcmFWaWV3LFxuICAgIHBpbmdzOiBSYWRhclBpbmdbXSxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IHBpbmcgb2YgcGluZ3MpIHtcbiAgICAgIGNvbnN0IHQgPSBwaW5nLmFnZSAvIHBpbmcubWF4QWdlO1xuICAgICAgY29uc3QgcCA9IHRoaXMua3BjVG9TY3JlZW4oY2FtLCBwaW5nLnhLcGMsIHBpbmcueUtwYyk7XG4gICAgICBjb25zdCByUHggPSBwaW5nLm1heFJhZGl1c0twYyAqIGNhbS5weFBlcktwYyAqIHQ7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSB0KTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcGluZy5jb2xvci5yZXBsYWNlKCdBTFBIQScsIChhbHBoYSAqIDAuODUpLnRvRml4ZWQoMykpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNiAqICgxIC0gdCAqIDAuNSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBNYXRoLm1heCgyLCByUHgpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDcm9zc2hhaXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIGxvY2tlZE9uOiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGxvY2tlZE9uXG4gICAgICA/ICdyZ2JhKDI0NCwgMjQ5LCAyNTUsIDAuNTUpJ1xuICAgICAgOiAncmdiYSgxODYsIDIwMiwgMjI4LCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICBjdHgubGluZVRvKHgsIHkgLSAxNik7XG4gICAgY3R4Lm1vdmVUbyh4LCB5ICsgMTYpO1xuICAgIGN0eC5saW5lVG8oeCwgaGVpZ2h0KTtcbiAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgIGN0eC5saW5lVG8oeCAtIDE2LCB5KTtcbiAgICBjdHgubW92ZVRvKHggKyAxNiwgeSk7XG4gICAgY3R4LmxpbmVUbyh3aWR0aCwgeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gbG9ja2VkT25cbiAgICAgID8gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC45KSdcbiAgICAgIDogJ3JnYmEoMjE2LCAyMjgsIDI0OCwgMC41NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSBsb2NrZWRPbiA/IDEuNSA6IDEuMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCBsb2NrZWRPbiA/IDE1IDogMTEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29sbGlzaW9uU3RhdGUsIFNpbVBhcnRpY2xlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5mdW5jdGlvbiBzZWVkZWQoc2VlZDogbnVtYmVyKTogKCkgPT4gbnVtYmVyIHtcbiAgbGV0IHMgPSBzZWVkID4+PiAwO1xuICByZXR1cm4gKCkgPT4ge1xuICAgIHMgPSAocyAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gcyAvIDQyOTQ5NjcyOTY7XG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVDb2xsaXNpb25TdGF0ZShcbiAgaW1wYWN0VmVsb2NpdHlLbVMgPSAzMjAsXG4gIGltcGFjdE9mZnNldEtwYyA9IDIuMCxcbik6IENvbGxpc2lvblN0YXRlIHtcbiAgY29uc3QgcmFuZCA9IHNlZWRlZCgyMDI2KTtcbiAgY29uc3Qgc3RhcnRYID0gMjQ7XG4gIGNvbnN0IGhhbGZPZmZzZXQgPSBpbXBhY3RPZmZzZXRLcGMgKiAwLjU7XG4gIC8vIENvbnZlcnQga20vcyB0byB2aXN1YWwga3BjL3NlYyAoMSBzaW0gc2Vjb25kID0gMTggTXlyOyAzMDAga20vcyB+IDUuNSBrcGMvc2VjKVxuICBjb25zdCB2S3BjUGVyU2VjID0gKGltcGFjdFZlbG9jaXR5S21TIC8gMzAwKSAqIDcuMjtcblxuICBjb25zdCBwYXJ0aWNsZXM6IFNpbVBhcnRpY2xlW10gPSBbXTtcblxuICBjb25zdCBzcGF3bkdhbGF4eVBhcnRpY2xlcyA9IChcbiAgICBwYXJlbnRJbmRleDogMCB8IDEsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHZ4OiBudW1iZXIsXG4gICkgPT4ge1xuICAgIC8vIDgwIGNvbGxpc2lvbmxlc3MgZGFyayBtYXR0ZXIgaGFsbyBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDgwOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSByYW5kKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHIgPSAxLjYgKyBNYXRoLnBvdyhyYW5kKCksIDAuNzIpICogOC4yO1xuICAgICAgcGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBjeCArIE1hdGguY29zKGEpICogcixcbiAgICAgICAgeTogY3kgKyBNYXRoLnNpbihhKSAqIHIsXG4gICAgICAgIHZ4OiB2eCArIChyYW5kKCkgLSAwLjUpICogMC42LFxuICAgICAgICB2eTogKHJhbmQoKSAtIDAuNSkgKiAwLjYsXG4gICAgICAgIGtpbmQ6ICdkbScsXG4gICAgICAgIHBhcmVudEluZGV4LFxuICAgICAgICBzaXplOiAxLjQgKyByYW5kKCkgKiAxLjgsXG4gICAgICAgIGFscGhhOiAwLjI4ICsgcmFuZCgpICogMC4zMixcbiAgICAgIH0pO1xuICAgIH1cbiAgICAvLyA2NSBjb2xsaXNpb25hbCBiYXJ5b25pYyBnYXMvc3RhciBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY1OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSByYW5kKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHIgPSBNYXRoLnBvdyhyYW5kKCksIDEuMSkgKiA0LjQ7XG4gICAgICBwYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4ICsgTWF0aC5jb3MoYSkgKiByLFxuICAgICAgICB5OiBjeSArIE1hdGguc2luKGEpICogcixcbiAgICAgICAgdng6IHZ4ICsgKHJhbmQoKSAtIDAuNSkgKiAwLjQ1LFxuICAgICAgICB2eTogKHJhbmQoKSAtIDAuNSkgKiAwLjQ1LFxuICAgICAgICBraW5kOiAnZ2FzJyxcbiAgICAgICAgcGFyZW50SW5kZXgsXG4gICAgICAgIHNpemU6IDEuNSArIHJhbmQoKSAqIDIuMCxcbiAgICAgICAgYWxwaGE6IDAuNTUgKyByYW5kKCkgKiAwLjQsXG4gICAgICB9KTtcbiAgICB9XG4gIH07XG5cbiAgc3Bhd25HYWxheHlQYXJ0aWNsZXMoMCwgLXN0YXJ0WCwgLWhhbGZPZmZzZXQsIHZLcGNQZXJTZWMpO1xuICBzcGF3bkdhbGF4eVBhcnRpY2xlcygxLCBzdGFydFgsIGhhbGZPZmZzZXQsIC12S3BjUGVyU2VjKTtcblxuICByZXR1cm4ge1xuICAgIHJ1bm5pbmc6IGZhbHNlLFxuICAgIGNvbXBsZXRlZDogZmFsc2UsXG4gICAgaW1wYWN0VmVsb2NpdHlLbVMsXG4gICAgaW1wYWN0T2Zmc2V0S3BjLFxuICAgIGVsYXBzZWRNeXI6IDAsXG4gICAgaW1wYWN0VHJpZ2dlcmVkOiBmYWxzZSxcbiAgICBzaG9ja0ZsYXNoOiAwLFxuICAgIGhhbG9BOiB7IHg6IC1zdGFydFgsIHk6IC1oYWxmT2Zmc2V0LCB2eDogdktwY1BlclNlYywgdnk6IDAgfSxcbiAgICBoYWxvQjogeyB4OiBzdGFydFgsIHk6IGhhbGZPZmZzZXQsIHZ4OiAtdktwY1BlclNlYywgdnk6IDAgfSxcbiAgICBjb3JlQTogeyB4OiAtc3RhcnRYLCB5OiAtaGFsZk9mZnNldCwgdng6IHZLcGNQZXJTZWMsIHZ5OiAwIH0sXG4gICAgY29yZUI6IHsgeDogc3RhcnRYLCB5OiBoYWxmT2Zmc2V0LCB2eDogLXZLcGNQZXJTZWMsIHZ5OiAwIH0sXG4gICAgcmVsaWNzOiBbXSxcbiAgICBwYXJ0aWNsZXMsXG4gICAgaGFsb1NlcGFyYXRpb25LcGM6IDAsXG4gICAgcmVsaWNEYXJrTWF0dGVyUGN0OiA4NSxcbiAgICBvdXRjb21lVHlwZTogJ2lkbGUnLFxuICAgIG91dGNvbWVUZXh0OiAnUmVhZHkgdG8gbGF1bmNoLiBBZGp1c3QgdmVsb2NpdHkgYW5kIG9mZnNldCwgdGhlbiBwcmVzcyBMQVVOQ0guJyxcbiAgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBDb2xsaXNpb25TdGVwUmVzdWx0IHtcbiAgaW1wYWN0SnVzdEhhcHBlbmVkOiBib29sZWFuO1xuICBjb21wbGV0ZWRKdXN0Tm93OiBib29sZWFuO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc3RlcENvbGxpc2lvblN0YXRlKFxuICBzdGF0ZTogQ29sbGlzaW9uU3RhdGUsXG4gIGR0OiBudW1iZXIsXG4pOiBDb2xsaXNpb25TdGVwUmVzdWx0IHtcbiAgbGV0IGltcGFjdEp1c3RIYXBwZW5lZCA9IGZhbHNlO1xuICBsZXQgY29tcGxldGVkSnVzdE5vdyA9IGZhbHNlO1xuXG4gIGlmIChzdGF0ZS5zaG9ja0ZsYXNoID4gMCkge1xuICAgIHN0YXRlLnNob2NrRmxhc2ggPSBNYXRoLm1heCgwLCBzdGF0ZS5zaG9ja0ZsYXNoIC0gZHQgKiAwLjkpO1xuICB9XG5cbiAgaWYgKCFzdGF0ZS5ydW5uaW5nIHx8IHN0YXRlLmNvbXBsZXRlZCkge1xuICAgIHJldHVybiB7IGltcGFjdEp1c3RIYXBwZW5lZCwgY29tcGxldGVkSnVzdE5vdyB9O1xuICB9XG5cbiAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICBzdGF0ZS5lbGFwc2VkTXlyICs9IGNsYW1wZWREdCAqIDIyO1xuXG4gIGNvbnN0IGlzSGlnaFNwZWVkID0gc3RhdGUuaW1wYWN0VmVsb2NpdHlLbVMgPj0gMjMwO1xuICBjb25zdCBpc0RpcmVjdEhpdCA9IHN0YXRlLmltcGFjdE9mZnNldEtwYyA8PSA2LjU7XG4gIGNvbnN0IGlzU2xvd01lcmdlciA9IHN0YXRlLmltcGFjdFZlbG9jaXR5S21TIDwgMTk1ICYmIHN0YXRlLmltcGFjdE9mZnNldEtwYyA8PSA3LjU7XG5cbiAgLy8gQ2hlY2sgZm9yIGNlbnRyYWwgb3ZlcmxhcCAoaW1wYWN0IG1vbWVudClcbiAgY29uc3QgY29yZURpc3QgPSBNYXRoLmh5cG90KFxuICAgIHN0YXRlLmNvcmVCLnggLSBzdGF0ZS5jb3JlQS54LFxuICAgIHN0YXRlLmNvcmVCLnkgLSBzdGF0ZS5jb3JlQS55LFxuICApO1xuXG4gIGlmICghc3RhdGUuaW1wYWN0VHJpZ2dlcmVkICYmIGNvcmVEaXN0IDwgTWF0aC5tYXgoNC44LCBzdGF0ZS5pbXBhY3RPZmZzZXRLcGMgKyAyLjIpKSB7XG4gICAgc3RhdGUuaW1wYWN0VHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICBzdGF0ZS5zaG9ja0ZsYXNoID0gMS4wO1xuICAgIGltcGFjdEp1c3RIYXBwZW5lZCA9IHRydWU7XG5cbiAgICBpZiAoaXNIaWdoU3BlZWQgJiYgaXNEaXJlY3RIaXQpIHtcbiAgICAgIC8vIEJ1bGxldC1Ed2FyZiBzZXBhcmF0aW9uOiBnYXMgc2hvY2tzIGFuZCBzdGFsbHMgaW4gdGhlIG1pZGRsZSB3aGlsZSBETSBoYWxvcyBmbHkgdGhyb3VnaCFcbiAgICAgIHN0YXRlLmNvcmVBLnZ4ICo9IDAuMTQ7XG4gICAgICBzdGF0ZS5jb3JlQi52eCAqPSAwLjE0O1xuICAgICAgc3RhdGUuY29yZUEudnkgPSAtMC4zNTtcbiAgICAgIHN0YXRlLmNvcmVCLnZ5ID0gMC4zNTtcblxuICAgICAgLy8gRGFyayBtYXR0ZXIgaGFsb3MgYmFyZWx5IHNsb3cgZG93biAoY29sbGlzaW9ubGVzcylcbiAgICAgIHN0YXRlLmhhbG9BLnZ4ICo9IDAuOTI7XG4gICAgICBzdGF0ZS5oYWxvQi52eCAqPSAwLjkyO1xuXG4gICAgICAvLyBTcGF3biB0d28gY29uZGVuc2VkIERhcmstTWF0dGVyLUZyZWUgUmVsaWNzIChsaWtlIERGMiAmIERGNCkgYWxvbmcgdGhlIHRyYWlsXG4gICAgICBzdGF0ZS5yZWxpY3MgPSBbXG4gICAgICAgIHsgeDogLTMuMiwgeTogLTAuNiwgcmFkaXVzOiAyLjMsIGxhYmVsOiAnREYyLWxpa2UgUmVsaWMnLCBnbG93OiAxLjAgfSxcbiAgICAgICAgeyB4OiAzLjQsIHk6IDAuNywgcmFkaXVzOiAxLjksIGxhYmVsOiAnREY0LWxpa2UgUmVsaWMnLCBnbG93OiAxLjAgfSxcbiAgICAgIF07XG4gICAgICBzdGF0ZS5vdXRjb21lVHlwZSA9ICdidWxsZXQtcmVsaWMnO1xuICAgICAgc3RhdGUub3V0Y29tZVRleHQgPVxuICAgICAgICAnU0VQQVJBVElPTiBBQ1RJVkUhIERhcmstbWF0dGVyIGhhbG9zIHBhc3NlZCByaWdodCB0aHJvdWdoLCBsZWF2aW5nIHNob2NrZWQgZ2FzIHRvIGNvbmRlbnNlIGludG8gZGFyay1tYXR0ZXItZnJlZSByZWxpY3MhJztcbiAgICB9IGVsc2UgaWYgKGlzU2xvd01lcmdlcikge1xuICAgICAgLy8gU2xvdyBtZXJnZXI6IGJvdGggaGFsb3MgYW5kIGNvcmVzIGJpbmQgZ3Jhdml0YXRpb25hbGx5IGluIHRoZSBjZW50ZXJcbiAgICAgIHN0YXRlLmhhbG9BLnZ4ICo9IDAuMjI7XG4gICAgICBzdGF0ZS5oYWxvQi52eCAqPSAwLjIyO1xuICAgICAgc3RhdGUuY29yZUEudnggKj0gMC4xODtcbiAgICAgIHN0YXRlLmNvcmVCLnZ4ICo9IDAuMTg7XG4gICAgICBzdGF0ZS5vdXRjb21lVHlwZSA9ICdzbG93LW1lcmdlcic7XG4gICAgICBzdGF0ZS5vdXRjb21lVGV4dCA9XG4gICAgICAgICdTTE9XIE1FUkdFUjogSW1wYWN0IHNwZWVkIHdhcyB0b28gbG93XHUyMDE0Z3Jhdml0eSBwdWxsZWQgYm90aCBkYXJrLW1hdHRlciBoYWxvcyBhbmQgc3RhcnMgaW50byBvbmUgbWVyZ2VkIGdhbGF4eS4nO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBHcmF6aW5nIGZseWJ5OiB3aWRlIG9mZnNldCwgd2VhayBzdHJpcHBpbmdcbiAgICAgIHN0YXRlLmhhbG9BLnZ4ICo9IDAuOTQ7XG4gICAgICBzdGF0ZS5oYWxvQi52eCAqPSAwLjk0O1xuICAgICAgc3RhdGUuY29yZUEudnggKj0gMC44MjtcbiAgICAgIHN0YXRlLmNvcmVCLnZ4ICo9IDAuODI7XG4gICAgICBzdGF0ZS5oYWxvQS52eSA9IDAuNTU7XG4gICAgICBzdGF0ZS5oYWxvQi52eSA9IC0wLjU1O1xuICAgICAgc3RhdGUuY29yZUEudnkgPSAwLjQ1O1xuICAgICAgc3RhdGUuY29yZUIudnkgPSAtMC40NTtcbiAgICAgIHN0YXRlLm91dGNvbWVUeXBlID0gJ2dyYXppbmctZmx5YnknO1xuICAgICAgc3RhdGUub3V0Y29tZVRleHQgPVxuICAgICAgICAnR1JBWklORyBGTFlCWTogSW1wYWN0IG9mZnNldCB3YXMgdG9vIHdpZGUgZm9yIGEgc3Ryb25nIHNob2NrLiBCb3RoIGdhbGF4aWVzIGtlcHQgbW9zdCBvZiB0aGVpciBkYXJrIG1hdHRlci4nO1xuICAgIH1cbiAgfVxuXG4gIC8vIEFkdmFuY2UgbWFjcm8gY2VudGVyc1xuICBjb25zdCBkcmFnID0gc3RhdGUub3V0Y29tZVR5cGUgPT09ICdzbG93LW1lcmdlcicgPyBNYXRoLmV4cCgtY2xhbXBlZER0ICogMS4xNSkgOiAxLjA7XG4gIHN0YXRlLmhhbG9BLnZ4ICo9IGRyYWc7XG4gIHN0YXRlLmhhbG9CLnZ4ICo9IGRyYWc7XG4gIHN0YXRlLmhhbG9BLnggKz0gc3RhdGUuaGFsb0EudnggKiBjbGFtcGVkRHQ7XG4gIHN0YXRlLmhhbG9BLnkgKz0gc3RhdGUuaGFsb0EudnkgKiBjbGFtcGVkRHQ7XG4gIHN0YXRlLmhhbG9CLnggKz0gc3RhdGUuaGFsb0IudnggKiBjbGFtcGVkRHQ7XG4gIHN0YXRlLmhhbG9CLnkgKz0gc3RhdGUuaGFsb0IudnkgKiBjbGFtcGVkRHQ7XG5cbiAgY29uc3QgY29yZURyYWcgPSBzdGF0ZS5pbXBhY3RUcmlnZ2VyZWQgJiYgc3RhdGUub3V0Y29tZVR5cGUgIT09ICdncmF6aW5nLWZseWJ5J1xuICAgID8gTWF0aC5leHAoLWNsYW1wZWREdCAqIDAuOSlcbiAgICA6IDEuMDtcbiAgc3RhdGUuY29yZUEudnggKj0gY29yZURyYWc7XG4gIHN0YXRlLmNvcmVCLnZ4ICo9IGNvcmVEcmFnO1xuICBzdGF0ZS5jb3JlQS54ICs9IHN0YXRlLmNvcmVBLnZ4ICogY2xhbXBlZER0O1xuICBzdGF0ZS5jb3JlQS55ICs9IHN0YXRlLmNvcmVBLnZ5ICogY2xhbXBlZER0O1xuICBzdGF0ZS5jb3JlQi54ICs9IHN0YXRlLmNvcmVCLnZ4ICogY2xhbXBlZER0O1xuICBzdGF0ZS5jb3JlQi55ICs9IHN0YXRlLmNvcmVCLnZ5ICogY2xhbXBlZER0O1xuXG4gIC8vIERyaWZ0IHJlbGljcyBnZW50bHkgb3V0d2FyZCBhbG9uZyB0aGUgY29sbGlzaW9uIHRyYWlsXG4gIGlmIChzdGF0ZS5yZWxpY3MubGVuZ3RoID49IDIpIHtcbiAgICBzdGF0ZS5yZWxpY3NbMF0ueCAtPSAwLjQyICogY2xhbXBlZER0O1xuICAgIHN0YXRlLnJlbGljc1swXS55IC09IDAuMDggKiBjbGFtcGVkRHQ7XG4gICAgc3RhdGUucmVsaWNzWzFdLnggKz0gMC40NCAqIGNsYW1wZWREdDtcbiAgICBzdGF0ZS5yZWxpY3NbMV0ueSArPSAwLjA5ICogY2xhbXBlZER0O1xuICB9XG5cbiAgLy8gQWR2YW5jZSBwYXJ0aWNsZXMgY291cGxlZCBzb2Z0bHkgdG8gdGhlaXIgcGFyZW50IGhhbG8gb3Igc2hvY2tlZCBnYXMgY29yZVxuICBmb3IgKGNvbnN0IHAgb2Ygc3RhdGUucGFydGljbGVzKSB7XG4gICAgaWYgKHAua2luZCA9PT0gJ2RtJykge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gcC5wYXJlbnRJbmRleCA9PT0gMCA/IHN0YXRlLmhhbG9BIDogc3RhdGUuaGFsb0I7XG4gICAgICBjb25zdCBkeCA9IHRhcmdldC54IC0gcC54O1xuICAgICAgY29uc3QgZHkgPSB0YXJnZXQueSAtIHAueTtcbiAgICAgIHAudnggKz0gZHggKiAwLjU1ICogY2xhbXBlZER0O1xuICAgICAgcC52eSArPSBkeSAqIDAuNTUgKiBjbGFtcGVkRHQ7XG4gICAgICBwLnZ4ICs9ICh0YXJnZXQudnggLSBwLnZ4KSAqIDIuMiAqIGNsYW1wZWREdDtcbiAgICAgIHAudnkgKz0gKHRhcmdldC52eSAtIHAudnkpICogMi4yICogY2xhbXBlZER0O1xuICAgIH0gZWxzZSB7XG4gICAgICBsZXQgdGFyZ2V0WCA9IHAucGFyZW50SW5kZXggPT09IDAgPyBzdGF0ZS5jb3JlQS54IDogc3RhdGUuY29yZUIueDtcbiAgICAgIGxldCB0YXJnZXRZID0gcC5wYXJlbnRJbmRleCA9PT0gMCA/IHN0YXRlLmNvcmVBLnkgOiBzdGF0ZS5jb3JlQi55O1xuICAgICAgbGV0IHRhcmdldFZ4ID0gcC5wYXJlbnRJbmRleCA9PT0gMCA/IHN0YXRlLmNvcmVBLnZ4IDogc3RhdGUuY29yZUIudng7XG4gICAgICBsZXQgdGFyZ2V0VnkgPSBwLnBhcmVudEluZGV4ID09PSAwID8gc3RhdGUuY29yZUEudnkgOiBzdGF0ZS5jb3JlQi52eTtcblxuICAgICAgaWYgKHN0YXRlLm91dGNvbWVUeXBlID09PSAnYnVsbGV0LXJlbGljJyAmJiBzdGF0ZS5yZWxpY3MubGVuZ3RoID49IDIpIHtcbiAgICAgICAgY29uc3QgcmVsaWMgPSBzdGF0ZS5yZWxpY3NbcC5wYXJlbnRJbmRleF07XG4gICAgICAgIHRhcmdldFggPSByZWxpYy54O1xuICAgICAgICB0YXJnZXRZID0gcmVsaWMueTtcbiAgICAgICAgdGFyZ2V0VnggPSAwO1xuICAgICAgICB0YXJnZXRWeSA9IDA7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGR4ID0gdGFyZ2V0WCAtIHAueDtcbiAgICAgIGNvbnN0IGR5ID0gdGFyZ2V0WSAtIHAueTtcbiAgICAgIHAudnggKz0gZHggKiAxLjQ1ICogY2xhbXBlZER0O1xuICAgICAgcC52eSArPSBkeSAqIDEuNDUgKiBjbGFtcGVkRHQ7XG4gICAgICBwLnZ4ICs9ICh0YXJnZXRWeCAtIHAudngpICogMi44ICogY2xhbXBlZER0O1xuICAgICAgcC52eSArPSAodGFyZ2V0VnkgLSBwLnZ5KSAqIDIuOCAqIGNsYW1wZWREdDtcbiAgICB9XG5cbiAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgfVxuXG4gIC8vIFVwZGF0ZSBzZXBhcmF0aW9uICYgZGFyay1tYXR0ZXIgZnJhY3Rpb24gbWV0cmljc1xuICBpZiAoc3RhdGUuaW1wYWN0VHJpZ2dlcmVkKSB7XG4gICAgY29uc3Qgc2VwQSA9IE1hdGguaHlwb3Qoc3RhdGUuaGFsb0EueCAtIHN0YXRlLmNvcmVBLngsIHN0YXRlLmhhbG9BLnkgLSBzdGF0ZS5jb3JlQS55KTtcbiAgICBjb25zdCBzZXBCID0gTWF0aC5oeXBvdChzdGF0ZS5oYWxvQi54IC0gc3RhdGUuY29yZUIueCwgc3RhdGUuaGFsb0IueSAtIHN0YXRlLmNvcmVCLnkpO1xuICAgIHN0YXRlLmhhbG9TZXBhcmF0aW9uS3BjID0gTWF0aC5yb3VuZCgoKHNlcEEgKyBzZXBCKSAqIDAuNSkgKiAxMCkgLyAxMDtcblxuICAgIGlmIChzdGF0ZS5vdXRjb21lVHlwZSA9PT0gJ2J1bGxldC1yZWxpYycpIHtcbiAgICAgIGNvbnN0IHN0cmlwUmF0aW8gPSBNYXRoLm1pbigxLCBzdGF0ZS5oYWxvU2VwYXJhdGlvbktwYyAvIDE0KTtcbiAgICAgIHN0YXRlLnJlbGljRGFya01hdHRlclBjdCA9IE1hdGgubWF4KDIsIE1hdGgucm91bmQoODUgLSBzdHJpcFJhdGlvICogODMpKTtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLm91dGNvbWVUeXBlID09PSAnc2xvdy1tZXJnZXInKSB7XG4gICAgICBzdGF0ZS5yZWxpY0RhcmtNYXR0ZXJQY3QgPSA4NjtcbiAgICB9IGVsc2Uge1xuICAgICAgc3RhdGUucmVsaWNEYXJrTWF0dGVyUGN0ID0gTWF0aC5tYXgoNTgsIE1hdGgucm91bmQoODUgLSBzdGF0ZS5oYWxvU2VwYXJhdGlvbktwYyAqIDEuOCkpO1xuICAgIH1cbiAgfVxuXG4gIC8vIEZpbmlzaCBhZnRlciB+MTc1IE15ciBvciB3aGVuIGhhbG9zIGV4aXQgZnJhbWVcbiAgaWYgKHN0YXRlLmVsYXBzZWRNeXIgPj0gMTc1IHx8IE1hdGguYWJzKHN0YXRlLmhhbG9BLngpID4gMzQpIHtcbiAgICBzdGF0ZS5ydW5uaW5nID0gZmFsc2U7XG4gICAgc3RhdGUuY29tcGxldGVkID0gdHJ1ZTtcbiAgICBjb21wbGV0ZWRKdXN0Tm93ID0gdHJ1ZTtcbiAgICBpZiAoc3RhdGUub3V0Y29tZVR5cGUgPT09ICdidWxsZXQtcmVsaWMnKSB7XG4gICAgICBzdGF0ZS5vdXRjb21lVGV4dCA9XG4gICAgICAgICdTVUNDRVNTISBEYXJrLW1hdHRlciBoYWxvcyBkZXRhY2hlZCBjbGVhbmx5LCBsZWF2aW5nIGRhcmstbWF0dGVyLWZyZWUgcmVsaWNzIChsaWtlIERGMiAmIERGNCkgYmVoaW5kISc7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHsgaW1wYWN0SnVzdEhhcHBlbmVkLCBjb21wbGV0ZWRKdXN0Tm93IH07XG59XG4iLCAiaW1wb3J0IHtcbiAgY29tcHV0ZURpc3BlcnNpb25NZXRyaWNzLFxuICBmb3JtYXRTb2xhck1hc3MsXG4gIEdMT1NTQVJZX0VOVFJJRVMsXG59IGZyb20gJy4uL2RhdGEvZ2FsYXhpZXMnO1xuaW1wb3J0IHR5cGUge1xuICBDb2xsaXNpb25TdGF0ZSxcbiAgQ29uY2VwdENhcmQsXG4gIEdhbGF4eVRhcmdldCxcbiAgTGFiTW9kZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uTW9kZUNoYW5nZTogKG1vZGU6IExhYk1vZGUpID0+IHZvaWQ7XG4gIG9uU2VsZWN0VGFyZ2V0OiAoaWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25FbmhhbmNlRXhwb3N1cmU6ICgpID0+IHZvaWQ7XG4gIG9uU2Nhbk5ldzogKCkgPT4gdm9pZDtcbiAgb25XZWlnaEdhbGF4eTogKCkgPT4gdm9pZDtcbiAgb25ab29tOiAoZGVsdGE6IG51bWJlcikgPT4gdm9pZDtcbiAgb25DZW50ZXI6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25Ta2lwR3VpZGU6ICgpID0+IHZvaWQ7XG4gIG9uVmVsb2NpdHlDaGFuZ2U6ICh2ZWw6IG51bWJlcikgPT4gdm9pZDtcbiAgb25PZmZzZXRDaGFuZ2U6IChvZmY6IG51bWJlcikgPT4gdm9pZDtcbiAgb25MYXVuY2hDb2xsaXNpb246ICgpID0+IHZvaWQ7XG4gIG9uUmVzZXRDb2xsaXNpb246ICgpID0+IHZvaWQ7XG4gIG9uQ29uY2VwdENsb3NlZDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5SHVkIHtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBodWRSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb290JykhO1xuICBwcml2YXRlIHRhYlN1cnZleSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWItc3VydmV5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGFiQ29sbGlzaW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhYi1jb2xsaXNpb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjb2xsaXNpb25CYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb2xsaXNpb24tYmFkZ2UnKSE7XG4gIHByaXZhdGUgaHVkRGlzY292ZXJpZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRpc2NvdmVyaWVzJykhO1xuICBwcml2YXRlIGh1ZFJhbmsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJhbmsnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ3VpZGVCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VpZGUtYmFubmVyJykhO1xuICBwcml2YXRlIGd1aWRlU3RlcEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLXN0ZXAtYmFkZ2UnKSE7XG4gIHByaXZhdGUgZ3VpZGVUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLXRleHQnKSE7XG5cbiAgcHJpdmF0ZSBhbm9tYWx5QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Fub21hbHktYmFubmVyJykhO1xuICBwcml2YXRlIGFub21hbHlLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYW5vbWFseS1raWNrZXInKSE7XG4gIHByaXZhdGUgYW5vbWFseVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Fub21hbHktdGl0bGUnKSE7XG4gIHByaXZhdGUgYW5vbWFseVN1YiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbm9tYWx5LXN1YicpITtcblxuICBwcml2YXRlIGNvb3JkUmFkZWMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29vcmQtcmFkZWMnKSE7XG4gIHByaXZhdGUgY29vcmRPZmZzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29vcmQtb2Zmc2V0JykhO1xuXG4gIHByaXZhdGUgcGFuZWxUb2dnbGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhbmVsLXRvZ2dsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGluc3RydW1lbnRQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnN0cnVtZW50LXBhbmVsJykhO1xuICBwcml2YXRlIHBhbmVsU3VydmV5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhbmVsLXN1cnZleScpITtcbiAgcHJpdmF0ZSBwYW5lbENvbGxpc2lvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lbC1jb2xsaXNpb24nKSE7XG5cbiAgcHJpdmF0ZSB0YXJnZXROYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhcmdldC1uYW1lJykhO1xuICBwcml2YXRlIHRhcmdldFN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YXJnZXQtc3RhdHVzJykhO1xuICBwcml2YXRlIHRhcmdldFNlbGVjdG9yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhcmdldC1zZWxlY3RvcicpITtcbiAgcHJpdmF0ZSBidG5FeHBvc3VyZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZXhwb3N1cmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5XZWlnaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2VpZ2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjbHVzdGVyQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2x1c3Rlci1jb3VudCcpITtcbiAgcHJpdmF0ZSBtZXRyaWNTaWdtYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRyaWMtc2lnbWEnKSE7XG4gIHByaXZhdGUgbWV0cmljRG0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0cmljLWRtJykhO1xuICBwcml2YXRlIG1ldHJpY1RvdGFsTWFzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRyaWMtdG90YWwtbWFzcycpITtcbiAgcHJpdmF0ZSBtZXRyaWNTdGFyTWFzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRyaWMtc3Rhci1tYXNzJykhO1xuICBwcml2YXRlIGRpc3BlcnNpb25DYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzcGVyc2lvbi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcblxuICBwcml2YXRlIGNvbGxpc2lvbkNsb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbGxpc2lvbi1jbG9jaycpITtcbiAgcHJpdmF0ZSBzbGlkZXJWZWxvY2l0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItdmVsb2NpdHknKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlck9mZnNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItb2Zmc2V0JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxWZWxvY2l0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdmVsb2NpdHknKSE7XG4gIHByaXZhdGUgdmFsT2Zmc2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1vZmZzZXQnKSE7XG4gIHByaXZhdGUgbWV0cmljU2VwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldHJpYy1zZXAnKSE7XG4gIHByaXZhdGUgbWV0cmljUmVsaWNEbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRyaWMtcmVsaWMtZG0nKSE7XG4gIHByaXZhdGUgY29sbGlzaW9uT3V0Y29tZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb2xsaXNpb24tb3V0Y29tZScpITtcbiAgcHJpdmF0ZSBidG5MYXVuY2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxhdW5jaCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgY29uY2VwdEV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1leWVicm93JykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICBwcml2YXRlIGNvbmNlcHRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpITtcbiAgcHJpdmF0ZSBjb25jZXB0QW5hbG9neSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWFuYWxvZ3knKSE7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuXG4gIHByaXZhdGUgYW5vbWFseUhpZGVUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGFuZWxDb2xsYXBzZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3Rvcihwcml2YXRlIGNiOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICBpZiAod2luZG93LmlubmVyV2lkdGggPD0gOTAwKSB7XG4gICAgICB0aGlzLnBhbmVsQ29sbGFwc2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuaW5zdHJ1bWVudFBhbmVsLmNsYXNzTGlzdC5hZGQoJ2NvbGxhcHNlZCcpO1xuICAgICAgdGhpcy5wYW5lbFRvZ2dsZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtZXhwYW5kZWQnLCAnZmFsc2UnKTtcbiAgICAgIHRoaXMucGFuZWxUb2dnbGVCdG4udGV4dENvbnRlbnQgPSAnSU5TVFJVTUVOVFMgXHUyNUI0JztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydCgpKTtcbiAgICB0aGlzLnRhYlN1cnZleS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Nb2RlQ2hhbmdlKCdzdXJ2ZXknKSk7XG4gICAgdGhpcy50YWJDb2xsaXNpb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uTW9kZUNoYW5nZSgnY29sbGlzaW9uJykpO1xuICAgIHRoaXMuYnRuRXhwb3N1cmUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uRW5oYW5jZUV4cG9zdXJlKCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2Nhbi1uZXcnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2Nhbk5ldygpKTtcbiAgICB0aGlzLmJ0bldlaWdoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbldlaWdoR2FsYXh5KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tem9vbS1pbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25ab29tKDAuMjUpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXpvb20tb3V0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblpvb20oLTAuMjUpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNlbnRlcicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DZW50ZXIoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ndWlkZS1za2lwJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblNraXBHdWlkZSgpKTtcblxuICAgIHRoaXMuc2xpZGVyVmVsb2NpdHkuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2ID0gTnVtYmVyKHRoaXMuc2xpZGVyVmVsb2NpdHkudmFsdWUpO1xuICAgICAgdGhpcy52YWxWZWxvY2l0eS50ZXh0Q29udGVudCA9IGAke3Z9IGttL3NgO1xuICAgICAgdGhpcy5jYi5vblZlbG9jaXR5Q2hhbmdlKHYpO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyT2Zmc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgbyA9IE51bWJlcih0aGlzLnNsaWRlck9mZnNldC52YWx1ZSk7XG4gICAgICB0aGlzLnZhbE9mZnNldC50ZXh0Q29udGVudCA9IGAke28udG9GaXhlZCgxKX0ga3BjYDtcbiAgICAgIHRoaXMuY2Iub25PZmZzZXRDaGFuZ2Uobyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnByZXNldC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdmVsID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnZlbCB8fCAzMjApO1xuICAgICAgICBjb25zdCBvZmYgPSBOdW1iZXIoYnRuLmRhdGFzZXQub2ZmIHx8IDIuMCk7XG4gICAgICAgIHRoaXMuc2xpZGVyVmVsb2NpdHkudmFsdWUgPSBTdHJpbmcodmVsKTtcbiAgICAgICAgdGhpcy5zbGlkZXJPZmZzZXQudmFsdWUgPSBTdHJpbmcob2ZmKTtcbiAgICAgICAgdGhpcy52YWxWZWxvY2l0eS50ZXh0Q29udGVudCA9IGAke3ZlbH0ga20vc2A7XG4gICAgICAgIHRoaXMudmFsT2Zmc2V0LnRleHRDb250ZW50ID0gYCR7b2ZmLnRvRml4ZWQoMSl9IGtwY2A7XG4gICAgICAgIHRoaXMuY2Iub25WZWxvY2l0eUNoYW5nZSh2ZWwpO1xuICAgICAgICB0aGlzLmNiLm9uT2Zmc2V0Q2hhbmdlKG9mZik7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTGF1bmNoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkxhdW5jaENvbGxpc2lvbigpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0LXNpbScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25SZXNldENvbGxpc2lvbigpKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vbkNvbmNlcHRDbG9zZWQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMucGFuZWxUb2dnbGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnBhbmVsQ29sbGFwc2VkID0gIXRoaXMucGFuZWxDb2xsYXBzZWQ7XG4gICAgICB0aGlzLmluc3RydW1lbnRQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdjb2xsYXBzZWQnLCB0aGlzLnBhbmVsQ29sbGFwc2VkKTtcbiAgICAgIHRoaXMucGFuZWxUb2dnbGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLWV4cGFuZGVkJywgU3RyaW5nKCF0aGlzLnBhbmVsQ29sbGFwc2VkKSk7XG4gICAgICB0aGlzLnBhbmVsVG9nZ2xlQnRuLnRleHRDb250ZW50ID0gdGhpcy5wYW5lbENvbGxhcHNlZCA/ICdJTlNUUlVNRU5UUyBcdTI1QjQnIDogJ0lOU1RSVU1FTlRTIFx1MjVCRSc7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIEdMT1NTQVJZX0VOVFJJRVMpIHtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBlbC5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2l0ZW0udGVybX08L2Rpdj48ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtpdGVtLmRlZmluaXRpb259PC9kaXY+YDtcbiAgICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGVsKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVwbGF5KCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNb2RlKG1vZGU6IExhYk1vZGUpOiB2b2lkIHtcbiAgICBjb25zdCBpc1N1cnZleSA9IG1vZGUgPT09ICdzdXJ2ZXknO1xuICAgIHRoaXMudGFiU3VydmV5LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlzU3VydmV5KTtcbiAgICB0aGlzLnRhYlN1cnZleS5zZXRBdHRyaWJ1dGUoJ2FyaWEtc2VsZWN0ZWQnLCBTdHJpbmcoaXNTdXJ2ZXkpKTtcbiAgICB0aGlzLnRhYkNvbGxpc2lvbi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhaXNTdXJ2ZXkpO1xuICAgIHRoaXMudGFiQ29sbGlzaW9uLnNldEF0dHJpYnV0ZSgnYXJpYS1zZWxlY3RlZCcsIFN0cmluZyghaXNTdXJ2ZXkpKTtcblxuICAgIHRoaXMucGFuZWxTdXJ2ZXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzU3VydmV5KTtcbiAgICB0aGlzLnBhbmVsQ29sbGlzaW9uLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzU3VydmV5KTtcblxuICAgIGlmICghaXNTdXJ2ZXkpIHtcbiAgICAgIHRoaXMuY29sbGlzaW9uQmFkZ2UuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNob3dDb2xsaXNpb25OZXdCYWRnZShzaG93OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jb2xsaXNpb25CYWRnZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvdyk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlTXV0ZUJ1dHRvbihtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVJhbmtBbmRTY29yZSh3ZWlnaGVkQ291bnQ6IG51bWJlciwgdG90YWxDYXRhbG9nOiBudW1iZXIsIGNvbGxpc2lvblN1Y2Nlc3M6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmh1ZERpc2NvdmVyaWVzLnRleHRDb250ZW50ID0gYCR7d2VpZ2hlZENvdW50fSAvICR7dG90YWxDYXRhbG9nfWA7XG4gICAgbGV0IHJhbmsgPSAnT0JTRVJWRVInO1xuICAgIGlmICh3ZWlnaGVkQ291bnQgPj0gMSkgcmFuayA9ICdBTkFMWVNUJztcbiAgICBpZiAod2VpZ2hlZENvdW50ID49IDIpIHJhbmsgPSAnQ0FSVE9HUkFQSEVSJztcbiAgICBpZiAod2VpZ2hlZENvdW50ID49IDQgJiYgY29sbGlzaW9uU3VjY2VzcykgcmFuayA9ICdBU1RST1BIWVNJQ0lTVCc7XG4gICAgdGhpcy5odWRSYW5rLnRleHRDb250ZW50ID0gcmFuaztcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVDb29yZGluYXRlcyhnYWxheHk6IEdhbGF4eVRhcmdldCwgeEtwYzogbnVtYmVyLCB5S3BjOiBudW1iZXIsIG1vZGU6IExhYk1vZGUpOiB2b2lkIHtcbiAgICBpZiAobW9kZSA9PT0gJ3N1cnZleScpIHtcbiAgICAgIHRoaXMuY29vcmRSYWRlYy50ZXh0Q29udGVudCA9IGAke2dhbGF4eS5yYURpc3BsYXl9IFx1MDBCNyAke2dhbGF4eS5kZWNEaXNwbGF5fWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29vcmRSYWRlYy50ZXh0Q29udGVudCA9ICdDT0xMSVNJT04gRlJBTUUgXHUwMEI3IDJEIExBQic7XG4gICAgfVxuICAgIGNvbnN0IHN4ID0geEtwYyA+PSAwID8gJysnIDogJyc7XG4gICAgY29uc3Qgc3kgPSB5S3BjID49IDAgPyAnKycgOiAnJztcbiAgICB0aGlzLmNvb3JkT2Zmc2V0LnRleHRDb250ZW50ID0gYCR7c3h9JHt4S3BjLnRvRml4ZWQoMSl9LCAke3N5fSR7eUtwYy50b0ZpeGVkKDEpfSBrcGNgO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUd1aWRlKHN0ZXA6IG51bWJlciwgdmlzaWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuZ3VpZGVCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXZpc2libGUpO1xuICAgIHRoaXMuYnRuRXhwb3N1cmUuY2xhc3NMaXN0LnRvZ2dsZSgncHVsc2UtaGlnaGxpZ2h0JywgdmlzaWJsZSAmJiBzdGVwID09PSAwKTtcblxuICAgIGlmICghdmlzaWJsZSkgcmV0dXJuO1xuXG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IHRhcFdvcmQgPSBpc0NvYXJzZSA/ICdUYXAnIDogJ0NsaWNrJztcblxuICAgIGlmIChzdGVwID09PSAwKSB7XG4gICAgICB0aGlzLmd1aWRlU3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ1NURVAgMS80JztcbiAgICAgIHRoaXMuZ3VpZGVUZXh0LnRleHRDb250ZW50ID0gYCR7dGFwV29yZH0gRU5IQU5DRSBFWFBPU1VSRSB0byByZXZlYWwgdGhlIGdob3N0bHkgaGFsbyBvZiBEcmFnb25mbHkgNDQuYDtcbiAgICB9IGVsc2UgaWYgKHN0ZXAgPT09IDEpIHtcbiAgICAgIHRoaXMuZ3VpZGVTdGVwQmFkZ2UudGV4dENvbnRlbnQgPSAnU1RFUCAyLzQnO1xuICAgICAgdGhpcy5ndWlkZVRleHQudGV4dENvbnRlbnQgPSBgJHt0YXBXb3JkfSBhdCBsZWFzdCA1IGdsb3dpbmcgc2lsdmVyIHN0YXIgY2x1c3RlcnMgb3JiaXRpbmcgdGhlIGdhbGF4eSB0byBtZWFzdXJlIHRoZWlyIHNwZWVkcy5gO1xuICAgIH0gZWxzZSBpZiAoc3RlcCA9PT0gMikge1xuICAgICAgdGhpcy5ndWlkZVN0ZXBCYWRnZS50ZXh0Q29udGVudCA9ICdTVEVQIDMvNCc7XG4gICAgICB0aGlzLmd1aWRlVGV4dC50ZXh0Q29udGVudCA9IGBHcmVhdCBkYXRhISBOb3cgJHt0YXBXb3JkfSBXRUlHSCBHQUxBWFkgdG8gY2FsY3VsYXRlIGl0cyBpbnZpc2libGUgZGFyay1tYXR0ZXIgbWFzcy5gO1xuICAgIH0gZWxzZSBpZiAoc3RlcCA9PT0gMykge1xuICAgICAgdGhpcy5ndWlkZVN0ZXBCYWRnZS50ZXh0Q29udGVudCA9ICdTVEVQIDQvNCc7XG4gICAgICB0aGlzLmd1aWRlVGV4dC50ZXh0Q29udGVudCA9IGBOZXh0IG15c3Rlcnk6IHNlbGVjdCBOR0MgMTA1Mi1ERjIgaW4gdGhlIGNhdGFsb2csIHdlaWdoIGl0LCBvciB0cnkgdGhlIENPTExJU0lPTiBMQUIhYDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyQ2F0YWxvZ0FuZFRlbGVtZXRyeShjYXRhbG9nOiBHYWxheHlUYXJnZXRbXSwgYWN0aXZlOiBHYWxheHlUYXJnZXQpOiB2b2lkIHtcbiAgICB0aGlzLnRhcmdldE5hbWUudGV4dENvbnRlbnQgPSBhY3RpdmUubmFtZTtcbiAgICB0aGlzLnRhcmdldFN0YXR1cy50ZXh0Q29udGVudCA9IGFjdGl2ZS53ZWlnaGVkXG4gICAgICA/IGFjdGl2ZS5hbm9tYWx5VHlwZSA9PT0gJ2RhcmstbWF0dGVyLWZyZWUnXG4gICAgICAgID8gJ0RNLUZSRUUgUkVMSUMnXG4gICAgICAgIDogJzk5JSsgREFSSyBNQVRURVInXG4gICAgICA6IGFjdGl2ZS5leHBvc3VyZUJvb3N0ZWRcbiAgICAgICAgPyAnRVhQT1NFRCdcbiAgICAgICAgOiAnRkFJTlQnO1xuICAgIHRoaXMudGFyZ2V0U3RhdHVzLmNsYXNzTGlzdC50b2dnbGUoJ3dlaWdoZWQnLCBhY3RpdmUud2VpZ2hlZCk7XG5cbiAgICB0aGlzLmJ0bkV4cG9zdXJlLnRleHRDb250ZW50ID0gYWN0aXZlLmV4cG9zdXJlQm9vc3RlZFxuICAgICAgPyAnRVhQT1NVUkUgQk9PU1RFRCBcdTI3MTMnXG4gICAgICA6ICdFTkhBTkNFIEVYUE9TVVJFJztcbiAgICB0aGlzLmJ0bkV4cG9zdXJlLmRpc2FibGVkID0gYWN0aXZlLmV4cG9zdXJlQm9vc3RlZDtcblxuICAgIC8vIENhdGFsb2cgY2hpcHNcbiAgICB0aGlzLnRhcmdldFNlbGVjdG9yLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZyBvZiBjYXRhbG9nKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYHRhcmdldC1jaGlwJHtnLmlkID09PSBhY3RpdmUuaWQgPyAnIGFjdGl2ZScgOiAnJ31gO1xuICAgICAgY29uc3QgY2hlY2sgPSBnLndlaWdoZWQgPyAnPHNwYW4gY2xhc3M9XCJjaGlwLWNoZWNrXCI+XHUyNzEzPC9zcGFuPicgOiAnJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4+JHtnLm5hbWV9PC9zcGFuPiR7Y2hlY2t9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TZWxlY3RUYXJnZXQoZy5pZCkpO1xuICAgICAgdGhpcy50YXJnZXRTZWxlY3Rvci5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIC8vIFRlbGVtZXRyeSBtZXRyaWNzXG4gICAgY29uc3QgbSA9IGNvbXB1dGVEaXNwZXJzaW9uTWV0cmljcyhhY3RpdmUpO1xuICAgIHRoaXMuY2x1c3RlckNvdW50LnRleHRDb250ZW50ID0gYCR7bS5zYW1wbGVkQ291bnR9IC8gJHthY3RpdmUuY2x1c3RlcnMubGVuZ3RofSBTQU1QTEVEYDtcbiAgICB0aGlzLm1ldHJpY1NpZ21hLnRleHRDb250ZW50ID0gbS5zaWdtYUttUyAhPT0gbnVsbCA/IGAke20uc2lnbWFLbVMudG9GaXhlZCgxKX0ga20vc2AgOiAnLS0ga20vcyc7XG4gICAgdGhpcy5tZXRyaWNEbS50ZXh0Q29udGVudCA9XG4gICAgICBtLmRhcmtNYXR0ZXJQY3QgIT09IG51bGwgPyBgJHttLmRhcmtNYXR0ZXJQY3QudG9GaXhlZCgxKX0gJWAgOiAnLS0gJSc7XG4gICAgdGhpcy5tZXRyaWNUb3RhbE1hc3MudGV4dENvbnRlbnQgPVxuICAgICAgbS50b3RhbE1hc3NTb2xhciAhPT0gbnVsbCA/IGZvcm1hdFNvbGFyTWFzcyhtLnRvdGFsTWFzc1NvbGFyKSA6ICctLSBNXHUyNjA5JztcbiAgICB0aGlzLm1ldHJpY1N0YXJNYXNzLnRleHRDb250ZW50ID0gZm9ybWF0U29sYXJNYXNzKGFjdGl2ZS5zdGVsbGFyTWFzc1NvbGFyKTtcblxuICAgIGlmIChhY3RpdmUud2VpZ2hlZCkge1xuICAgICAgdGhpcy5idG5XZWlnaC5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB0aGlzLmJ0bldlaWdoLnRleHRDb250ZW50ID1cbiAgICAgICAgYWN0aXZlLmFub21hbHlUeXBlID09PSAnZGFyay1tYXR0ZXItZnJlZSdcbiAgICAgICAgICA/ICdWRVJJRklFRDogREFSSy1NQVRURVItRlJFRSBSRUxJQydcbiAgICAgICAgICA6ICdWRVJJRklFRDogREFSSyBNQVRURVIgR0lBTlQnO1xuICAgIH0gZWxzZSBpZiAobS5zYW1wbGVkQ291bnQgPj0gNSkge1xuICAgICAgdGhpcy5idG5XZWlnaC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5idG5XZWlnaC50ZXh0Q29udGVudCA9ICdXRUlHSCBHQUxBWFkgTk9XJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5XZWlnaC5kaXNhYmxlZCA9IHRydWU7XG4gICAgICBjb25zdCByZW1haW5pbmcgPSA1IC0gbS5zYW1wbGVkQ291bnQ7XG4gICAgICB0aGlzLmJ0bldlaWdoLnRleHRDb250ZW50ID0gYFNBTVBMRSAke3JlbWFpbmluZ30gTU9SRSBDTFVTVEVSJHtyZW1haW5pbmcgPiAxID8gJ1MnIDogJyd9YDtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdEaXNwZXJzaW9uUGxvdChhY3RpdmUsIG0uc2lnbWFLbVMpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGlzcGVyc2lvblBsb3QoZ2FsYXh5OiBHYWxheHlUYXJnZXQsIHNpZ21hS21TOiBudW1iZXIgfCBudWxsKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5kaXNwZXJzaW9uQ2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcblxuICAgIGNvbnN0IHcgPSB0aGlzLmRpc3BlcnNpb25DYW52YXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuZGlzcGVyc2lvbkNhbnZhcy5oZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIEF4aXMgJiBjZW50ZXIgemVybyBsaW5lXG4gICAgY29uc3QgbWlkWCA9IHcgKiAwLjU7XG4gICAgY29uc3QgYmFzZVkgPSBoIC0gMTg7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTc2LCAxOTQsIDIyMiwgMC4yKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMTIsIGJhc2VZKTtcbiAgICBjdHgubGluZVRvKHcgLSAxMiwgYmFzZVkpO1xuICAgIGN0eC5tb3ZlVG8obWlkWCwgOCk7XG4gICAgY3R4LmxpbmVUbyhtaWRYLCBiYXNlWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU2NhbGUgbGFiZWxzICgtODAgdG8gKzgwIGttL3MpXG4gICAgY3R4LmZvbnQgPSAnOXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNTYsIDE3NCwgMjAyLCAwLjY1KSc7XG4gICAgY3R4LmZpbGxUZXh0KCctODAnLCAxMCwgaCAtIDUpO1xuICAgIGN0eC5maWxsVGV4dCgnMCBrbS9zJywgbWlkWCAtIDE4LCBoIC0gNSk7XG4gICAgY3R4LmZpbGxUZXh0KCcrODAnLCB3IC0gMzAsIGggLSA1KTtcblxuICAgIGNvbnN0IG1heFZlbCA9IDg1O1xuICAgIGNvbnN0IHRvWCA9ICh2OiBudW1iZXIpID0+IG1pZFggKyAoTWF0aC5tYXgoLW1heFZlbCwgTWF0aC5taW4obWF4VmVsLCB2KSkgLyBtYXhWZWwpICogKHcgKiAwLjQ0KTtcblxuICAgIC8vIERyYXcgZml0dGVkIEdhdXNzaWFuIGJlbGwgY3VydmUgaWYgc2lnbWEgaXMgYXZhaWxhYmxlXG4gICAgaWYgKHNpZ21hS21TICE9PSBudWxsKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMjAsIDIzNCwgMjU1LCAwLjcyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgcHggPSAxMjsgcHggPD0gdyAtIDEyOyBweCArPSAzKSB7XG4gICAgICAgIGNvbnN0IHYgPSAoKHB4IC0gbWlkWCkgLyAodyAqIDAuNDQpKSAqIG1heFZlbDtcbiAgICAgICAgY29uc3QgZyA9IE1hdGguZXhwKC0wLjUgKiAodiAvIE1hdGgubWF4KDQsIHNpZ21hS21TKSkgKiogMik7XG4gICAgICAgIGNvbnN0IHB5ID0gYmFzZVkgLSBnICogKGJhc2VZIC0gMTQpO1xuICAgICAgICBpZiAocHggPT09IDEyKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBTdWJ0bGUgZmlsbCB1bmRlciBiZWxsIGN1cnZlXG4gICAgICBjdHgubGluZVRvKHcgLSAxMiwgYmFzZVkpO1xuICAgICAgY3R4LmxpbmVUbygxMiwgYmFzZVkpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE5NSwgMjE2LCAyNDUsIDAuMTIpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gUGxvdCBzYW1wbGVkIGdsb2J1bGFyIGNsdXN0ZXJzIGFzIHNwZWN0cmFsIHN0ZW1zICsgc2lsdmVyIGRvdHNcbiAgICBmb3IgKGNvbnN0IGMgb2YgZ2FsYXh5LmNsdXN0ZXJzKSB7XG4gICAgICBpZiAoIWMuc2FtcGxlZCkgY29udGludWU7XG4gICAgICBjb25zdCB4ID0gdG9YKGMucmFkaWFsVmVsb2NpdHlLbVMpO1xuICAgICAgY29uc3QgaXNCbHVlID0gYy5yYWRpYWxWZWxvY2l0eUttUyA8IDA7XG4gICAgICBjb25zdCBjb2xvciA9IGlzQmx1ZSA/ICcjOWJjZGYyJyA6ICcjZWZjMmFiJztcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCBiYXNlWSk7XG4gICAgICBjdHgubGluZVRvKHgsIGJhc2VZIC0gMjYpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCBiYXNlWSAtIDI2LCAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVDb2xsaXNpb25SZWFkb3V0KHNpbTogQ29sbGlzaW9uU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLmNvbGxpc2lvbkNsb2NrLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzaW0uZWxhcHNlZE15cil9IE15cmA7XG4gICAgdGhpcy5tZXRyaWNTZXAudGV4dENvbnRlbnQgPSBgJHtzaW0uaGFsb1NlcGFyYXRpb25LcGMudG9GaXhlZCgxKX0ga3BjYDtcbiAgICB0aGlzLm1ldHJpY1JlbGljRG0udGV4dENvbnRlbnQgPSBgJHtzaW0ucmVsaWNEYXJrTWF0dGVyUGN0fSAlYDtcbiAgICB0aGlzLmNvbGxpc2lvbk91dGNvbWUudGV4dENvbnRlbnQgPSBzaW0ub3V0Y29tZVRleHQ7XG4gICAgdGhpcy5idG5MYXVuY2guZGlzYWJsZWQgPSBzaW0ucnVubmluZztcbiAgICB0aGlzLmJ0bkxhdW5jaC50ZXh0Q29udGVudCA9IHNpbS5ydW5uaW5nXG4gICAgICA/ICdTSU1VTEFUSU5HLi4uJ1xuICAgICAgOiBzaW0uY29tcGxldGVkXG4gICAgICAgID8gJ1JFLUxBVU5DSCdcbiAgICAgICAgOiAnTEFVTkNIIENPTExJU0lPTic7XG4gIH1cblxuICBwdWJsaWMgc2hvd0Fub21hbHlCYW5uZXIoa2lja2VyOiBzdHJpbmcsIHRpdGxlOiBzdHJpbmcsIHN1YnRpdGxlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmFub21hbHlLaWNrZXIudGV4dENvbnRlbnQgPSBraWNrZXI7XG4gICAgdGhpcy5hbm9tYWx5VGl0bGUudGV4dENvbnRlbnQgPSB0aXRsZTtcbiAgICB0aGlzLmFub21hbHlTdWIudGV4dENvbnRlbnQgPSBzdWJ0aXRsZTtcbiAgICB0aGlzLmFub21hbHlCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBpZiAodGhpcy5hbm9tYWx5SGlkZVRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuYW5vbWFseUhpZGVUaW1lcik7XG4gICAgfVxuICAgIHRoaXMuYW5vbWFseUhpZGVUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuYW5vbWFseUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9LCA1MjAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29uY2VwdENhcmQoY2FyZDogQ29uY2VwdENhcmQpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRFeWVicm93LnRleHRDb250ZW50ID0gY2FyZC5leWVicm93O1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gY2FyZC50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gY2FyZC5ib2R5O1xuICAgIHRoaXMuY29uY2VwdEFuYWxvZ3kudGV4dENvbnRlbnQgPSBjYXJkLmFuYWxvZ3k7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IE9ic2VydmF0b3J5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIGNvbXB1dGVEaXNwZXJzaW9uTWV0cmljcyxcbiAgQ09OQ0VQVF9DQVJEUyxcbiAgY3JlYXRlSW5pdGlhbENhdGFsb2csXG4gIGdlbmVyYXRlUHJvY2VkdXJhbEdhbGF4eSxcbn0gZnJvbSAnLi9kYXRhL2dhbGF4aWVzJztcbmltcG9ydCB7IFJhZGFyUmVuZGVyZXIsIHR5cGUgQ2FtZXJhVmlldyB9IGZyb20gJy4vcmVuZGVyL3JhZGFyUmVuZGVyZXInO1xuaW1wb3J0IHsgY3JlYXRlQ29sbGlzaW9uU3RhdGUsIHN0ZXBDb2xsaXNpb25TdGF0ZSB9IGZyb20gJy4vc2ltL2NvbGxpc2lvblNpbSc7XG5pbXBvcnQgdHlwZSB7XG4gIENvbGxpc2lvblN0YXRlLFxuICBHYWxheHlUYXJnZXQsXG4gIEdsb2J1bGFyQ2x1c3RlcixcbiAgTGFiTW9kZSxcbiAgUmFkYXJQaW5nLFxuICBTYXZlZFByb2dyZXNzLFxuICBTY3JlZW5Nb2RlLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IE9ic2VydmF0b3J5SHVkIH0gZnJvbSAnLi91aS9odWQnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdnaG9zdF9nYWxheHlfcmFkYXJfdjEnO1xuXG5jbGFzcyBHaG9zdEdhbGF4eUFwcCB7XG4gIHByaXZhdGUgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JhZGFyLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eCA9IHRoaXMuY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICBwcml2YXRlIHJlbmRlcmVyID0gbmV3IFJhZGFyUmVuZGVyZXIoKTtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBPYnNlcnZhdG9yeUF1ZGlvKCk7XG4gIHByaXZhdGUgaHVkOiBPYnNlcnZhdG9yeUh1ZDtcblxuICBwcml2YXRlIHdpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gIHByaXZhdGUgaGVpZ2h0ID0gd2luZG93LmlubmVySGVpZ2h0O1xuICBwcml2YXRlIGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiBMYWJNb2RlID0gJ3N1cnZleSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZVNlYyA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZk1zID0gMDtcblxuICBwcml2YXRlIGNhdGFsb2c6IEdhbGF4eVRhcmdldFtdID0gY3JlYXRlSW5pdGlhbENhdGFsb2coKTtcbiAgcHJpdmF0ZSBhY3RpdmVHYWxheHlJbmRleCA9IDA7XG4gIHByaXZhdGUgY29sbGlzaW9uOiBDb2xsaXNpb25TdGF0ZSA9IGNyZWF0ZUNvbGxpc2lvblN0YXRlKDMyMCwgMi4wKTtcbiAgcHJpdmF0ZSBwaW5nczogUmFkYXJQaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBhbm9tYWx5R2xvdyA9IDA7XG5cbiAgcHJpdmF0ZSBwYW5LcGNYID0gMDtcbiAgcHJpdmF0ZSBwYW5LcGNZID0gMDtcbiAgcHJpdmF0ZSB6b29tID0gMS4wO1xuXG4gIHByaXZhdGUgcG9pbnRlclNjcmVlbiA9IHsgeDogMCwgeTogMCwgYWN0aXZlOiBmYWxzZSB9O1xuICBwcml2YXRlIGhvdmVyZWRDbHVzdGVyOiBHbG9idWxhckNsdXN0ZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnZ2luZyA9IGZhbHNlO1xuICBwcml2YXRlIGRyYWdNb3ZlZCA9IGZhbHNlO1xuICBwcml2YXRlIGRyYWdTdGFydFggPSAwO1xuICBwcml2YXRlIGRyYWdTdGFydFkgPSAwO1xuICBwcml2YXRlIGRyYWdTdGFydFBhblggPSAwO1xuICBwcml2YXRlIGRyYWdTdGFydFBhblkgPSAwO1xuXG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gIHByaXZhdGUgY29sbGlzaW9uU3VjY2VzcyA9IGZhbHNlO1xuICBwcml2YXRlIHNjb3JlID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmh1ZCA9IG5ldyBPYnNlcnZhdG9yeUh1ZCh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25Nb2RlQ2hhbmdlOiAobSkgPT4gdGhpcy5zZXRNb2RlKG0pLFxuICAgICAgb25TZWxlY3RUYXJnZXQ6IChpZCkgPT4gdGhpcy5zZWxlY3RUYXJnZXQoaWQpLFxuICAgICAgb25FbmhhbmNlRXhwb3N1cmU6ICgpID0+IHRoaXMuZW5oYW5jZUV4cG9zdXJlKCksXG4gICAgICBvblNjYW5OZXc6ICgpID0+IHRoaXMuc2Nhbk5ld1NlY3RvcigpLFxuICAgICAgb25XZWlnaEdhbGF4eTogKCkgPT4gdGhpcy53ZWlnaEFjdGl2ZUdhbGF4eSgpLFxuICAgICAgb25ab29tOiAoZGVsdGEpID0+IHRoaXMuYWRqdXN0Wm9vbShkZWx0YSksXG4gICAgICBvbkNlbnRlcjogKCkgPT4gdGhpcy5jZW50ZXJDYW1lcmEoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVNdXRlQnV0dG9uKG11dGVkKTtcbiAgICAgIH0sXG4gICAgICBvblNraXBHdWlkZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5odWQudXBkYXRlR3VpZGUodGhpcy50dXRvcmlhbFN0ZXAsIGZhbHNlKTtcbiAgICAgICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgICB9LFxuICAgICAgb25WZWxvY2l0eUNoYW5nZTogKHYpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmNvbGxpc2lvbi5ydW5uaW5nKSB7XG4gICAgICAgICAgdGhpcy5jb2xsaXNpb24gPSBjcmVhdGVDb2xsaXNpb25TdGF0ZSh2LCB0aGlzLmNvbGxpc2lvbi5pbXBhY3RPZmZzZXRLcGMpO1xuICAgICAgICAgIHRoaXMuaHVkLnVwZGF0ZUNvbGxpc2lvblJlYWRvdXQodGhpcy5jb2xsaXNpb24pO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25PZmZzZXRDaGFuZ2U6IChvKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5jb2xsaXNpb24ucnVubmluZykge1xuICAgICAgICAgIHRoaXMuY29sbGlzaW9uID0gY3JlYXRlQ29sbGlzaW9uU3RhdGUodGhpcy5jb2xsaXNpb24uaW1wYWN0VmVsb2NpdHlLbVMsIG8pO1xuICAgICAgICAgIHRoaXMuaHVkLnVwZGF0ZUNvbGxpc2lvblJlYWRvdXQodGhpcy5jb2xsaXNpb24pO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25MYXVuY2hDb2xsaXNpb246ICgpID0+IHRoaXMubGF1bmNoQ29sbGlzaW9uKCksXG4gICAgICBvblJlc2V0Q29sbGlzaW9uOiAoKSA9PiB0aGlzLnJlc2V0Q29sbGlzaW9uKCksXG4gICAgICBvbkNvbmNlcHRDbG9zZWQ6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5iaW5kSW5wdXRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVQcm9ncmVzcygpO1xuXG4gICAgLy8gSW5pdGlhbCBIVUQgc3RhdGUgc3luY1xuICAgIHRoaXMuaHVkLnVwZGF0ZU11dGVCdXR0b24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgIHRoaXMuaHVkLnJlbmRlckNhdGFsb2dBbmRUZWxlbWV0cnkodGhpcy5jYXRhbG9nLCB0aGlzLmFjdGl2ZUdhbGF4eSk7XG4gICAgdGhpcy5odWQudXBkYXRlQ29sbGlzaW9uUmVhZG91dCh0aGlzLmNvbGxpc2lvbik7XG5cbiAgICB0aGlzLmxhc3RSYWZNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0IGFjdGl2ZUdhbGF4eSgpOiBHYWxheHlUYXJnZXQge1xuICAgIHJldHVybiB0aGlzLmNhdGFsb2dbdGhpcy5hY3RpdmVHYWxheHlJbmRleF07XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVQcm9ncmVzcygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzIHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICAgIGlmICghc2F2ZWQpIHJldHVybjtcblxuICAgIHRoaXMuc2NvcmUgPSBzYXZlZC5zY29yZSB8fCAwO1xuICAgIHRoaXMuY29sbGlzaW9uU3VjY2VzcyA9IEJvb2xlYW4oc2F2ZWQuY29sbGlzaW9uU3VjY2Vzcyk7XG4gICAgZm9yIChjb25zdCBjIG9mIHNhdmVkLnNlZW5Db25jZXB0cyB8fCBbXSkge1xuICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGMpO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGcgb2YgdGhpcy5jYXRhbG9nKSB7XG4gICAgICBpZiAoc2F2ZWQud2VpZ2hlZElkcz8uaW5jbHVkZXMoZy5pZCkpIHtcbiAgICAgICAgZy53ZWlnaGVkID0gdHJ1ZTtcbiAgICAgICAgZy5leHBvc3VyZUJvb3N0ZWQgPSB0cnVlO1xuICAgICAgICBnLmV4cG9zdXJlTGV2ZWwgPSAxLjA7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNiAmJiBpIDwgZy5jbHVzdGVycy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGcuY2x1c3RlcnNbaV0uc2FtcGxlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHNhdmVkLnR1dG9yaWFsQ29tcGxldGUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB9XG4gICAgdGhpcy5zeW5jSHVkUHJvZ3Jlc3MoKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXJDYXRhbG9nQW5kVGVsZW1ldHJ5KHRoaXMuY2F0YWxvZywgdGhpcy5hY3RpdmVHYWxheHkpO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0KCk6IHZvaWQge1xuICAgIGNvbnN0IGRhdGE6IFNhdmVkUHJvZ3Jlc3MgPSB7XG4gICAgICB3ZWlnaGVkSWRzOiB0aGlzLmNhdGFsb2cuZmlsdGVyKChnKSA9PiBnLndlaWdoZWQpLm1hcCgoZykgPT4gZy5pZCksXG4gICAgICBjb2xsaXNpb25TdWNjZXNzOiB0aGlzLmNvbGxpc2lvblN1Y2Nlc3MsXG4gICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmZyb20odGhpcy5zZWVuQ29uY2VwdHMpLFxuICAgICAgdHV0b3JpYWxDb21wbGV0ZTogIXRoaXMudHV0b3JpYWxBY3RpdmUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICB9O1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBkYXRhKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmh1ZC5zaG93R2FtZXBsYXkoKTtcbiAgICB0aGlzLnN5bmNIdWRQcm9ncmVzcygpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZUd1aWRlKHRoaXMudHV0b3JpYWxTdGVwLCB0aGlzLnR1dG9yaWFsQWN0aXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVTaG93Q29uY2VwdChpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2VlbkNvbmNlcHRzLmhhcyhpZCkpIHJldHVybjtcbiAgICBjb25zdCBjYXJkID0gQ09OQ0VQVF9DQVJEU1tpZF07XG4gICAgaWYgKCFjYXJkKSByZXR1cm47XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGlkKTtcbiAgICB0aGlzLmh1ZC5zaG93Q29uY2VwdENhcmQoY2FyZCk7XG4gICAgdGhpcy5wZXJzaXN0KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kZShtb2RlOiBMYWJNb2RlKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5wYW5LcGNYID0gMDtcbiAgICB0aGlzLnBhbktwY1kgPSAwO1xuICAgIHRoaXMuem9vbSA9IDEuMDtcbiAgICB0aGlzLmh1ZC5zZXRNb2RlKG1vZGUpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZUNvb3JkaW5hdGVzKHRoaXMuYWN0aXZlR2FsYXh5LCAwLCAwLCB0aGlzLm1vZGUpO1xuICAgIGlmIChtb2RlID09PSAnY29sbGlzaW9uJykge1xuICAgICAgdGhpcy5odWQudXBkYXRlQ29sbGlzaW9uUmVhZG91dCh0aGlzLmNvbGxpc2lvbik7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVHdWlkZSh0aGlzLnR1dG9yaWFsU3RlcCwgZmFsc2UpO1xuICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCdjb2xsaXNpb25fbGFiJyk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA+PSAzKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkLnJlbmRlckNhdGFsb2dBbmRUZWxlbWV0cnkodGhpcy5jYXRhbG9nLCB0aGlzLmFjdGl2ZUdhbGF4eSk7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVHdWlkZSh0aGlzLnR1dG9yaWFsU3RlcCwgdGhpcy50dXRvcmlhbEFjdGl2ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RUYXJnZXQoaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuY2F0YWxvZy5maW5kSW5kZXgoKGcpID0+IGcuaWQgPT09IGlkKTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLmFjdGl2ZUdhbGF4eUluZGV4ID0gaWR4O1xuICAgIHRoaXMucGFuS3BjWCA9IDA7XG4gICAgdGhpcy5wYW5LcGNZID0gMDtcbiAgICB0aGlzLnpvb20gPSAxLjA7XG4gICAgdGhpcy5hbm9tYWx5R2xvdyA9IDA7XG4gICAgdGhpcy5waW5ncy5wdXNoKHtcbiAgICAgIHhLcGM6IDAsXG4gICAgICB5S3BjOiAwLFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiAwLjksXG4gICAgICBjb2xvcjogJ3JnYmEoMjE2LCAyMjgsIDI0OCwgQUxQSEEpJyxcbiAgICAgIG1heFJhZGl1c0twYzogMTEsXG4gICAgfSk7XG4gICAgdGhpcy5odWQudXBkYXRlQ29vcmRpbmF0ZXModGhpcy5hY3RpdmVHYWxheHksIDAsIDAsIHRoaXMubW9kZSk7XG4gICAgdGhpcy5odWQucmVuZGVyQ2F0YWxvZ0FuZFRlbGVtZXRyeSh0aGlzLmNhdGFsb2csIHRoaXMuYWN0aXZlR2FsYXh5KTtcbiAgfVxuXG4gIHByaXZhdGUgZW5oYW5jZUV4cG9zdXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmFjdGl2ZUdhbGF4eTtcbiAgICBpZiAoZy5leHBvc3VyZUJvb3N0ZWQpIHJldHVybjtcbiAgICBnLmV4cG9zdXJlQm9vc3RlZCA9IHRydWU7XG4gICAgdGhpcy5hdWRpby5wbGF5RXhwb3N1cmVCb29zdCgpO1xuICAgIHRoaXMucGluZ3MucHVzaCh7XG4gICAgICB4S3BjOiAwLFxuICAgICAgeUtwYzogMCxcbiAgICAgIGFnZTogMCxcbiAgICAgIG1heEFnZTogMS4xLFxuICAgICAgY29sb3I6ICdyZ2JhKDIzMiwgMjQwLCAyNTUsIEFMUEhBKScsXG4gICAgICBtYXhSYWRpdXNLcGM6IGcuZWZmZWN0aXZlUmFkaXVzS3BjICogMi42LFxuICAgIH0pO1xuXG4gICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCd1ZGdfaW50cm8nKTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVHdWlkZSh0aGlzLnR1dG9yaWFsU3RlcCwgdHJ1ZSk7XG4gICAgfVxuICAgIHRoaXMuaHVkLnJlbmRlckNhdGFsb2dBbmRUZWxlbWV0cnkodGhpcy5jYXRhbG9nLCBnKTtcbiAgfVxuXG4gIHByaXZhdGUgc2Nhbk5ld1NlY3RvcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQaW5nKCk7XG4gICAgY29uc3QgZnJlc2ggPSBnZW5lcmF0ZVByb2NlZHVyYWxHYWxheHkoKTtcbiAgICB0aGlzLmNhdGFsb2cucHVzaChmcmVzaCk7XG4gICAgdGhpcy5hY3RpdmVHYWxheHlJbmRleCA9IHRoaXMuY2F0YWxvZy5sZW5ndGggLSAxO1xuICAgIHRoaXMucGFuS3BjWCA9IDA7XG4gICAgdGhpcy5wYW5LcGNZID0gMDtcbiAgICB0aGlzLnpvb20gPSAxLjA7XG4gICAgdGhpcy5waW5ncy5wdXNoKHtcbiAgICAgIHhLcGM6IDAsXG4gICAgICB5S3BjOiAwLFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiAxLjAsXG4gICAgICBjb2xvcjogJ3JnYmEoMTgyLCAyMTQsIDI0OCwgQUxQSEEpJyxcbiAgICAgIG1heFJhZGl1c0twYzogMTQsXG4gICAgfSk7XG4gICAgdGhpcy5odWQucmVuZGVyQ2F0YWxvZ0FuZFRlbGVtZXRyeSh0aGlzLmNhdGFsb2csIGZyZXNoKTtcbiAgICB0aGlzLnN5bmNIdWRQcm9ncmVzcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVDbHVzdGVyKGNsdXN0ZXI6IEdsb2J1bGFyQ2x1c3Rlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmFjdGl2ZUdhbGF4eTtcbiAgICBpZiAoIWcuZXhwb3N1cmVCb29zdGVkKSB7XG4gICAgICBnLmV4cG9zdXJlQm9vc3RlZCA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKCFjbHVzdGVyLnNhbXBsZWQpIHtcbiAgICAgIGNsdXN0ZXIuc2FtcGxlZCA9IHRydWU7XG4gICAgICBjbHVzdGVyLnNhbXBsZUFuaW0gPSAxLjA7XG4gICAgICB0aGlzLnNjb3JlICs9IDE1O1xuICAgIH1cblxuICAgIHRoaXMuYXVkaW8ucGxheUNsdXN0ZXJTYW1wbGUoY2x1c3Rlci5yYWRpYWxWZWxvY2l0eUttUyk7XG4gICAgY29uc3QgaXNCbHVlID0gY2x1c3Rlci5yYWRpYWxWZWxvY2l0eUttUyA8IDA7XG4gICAgdGhpcy5waW5ncy5wdXNoKHtcbiAgICAgIHhLcGM6IGNsdXN0ZXIueEtwYyxcbiAgICAgIHlLcGM6IGNsdXN0ZXIueUtwYyxcbiAgICAgIGFnZTogMCxcbiAgICAgIG1heEFnZTogMC43NSxcbiAgICAgIGNvbG9yOiBpc0JsdWUgPyAncmdiYSgxNTQsIDIwOCwgMjQ4LCBBTFBIQSknIDogJ3JnYmEoMjQwLCAxOTYsIDE3NCwgQUxQSEEpJyxcbiAgICAgIG1heFJhZGl1c0twYzogMy40LFxuICAgIH0pO1xuXG4gICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCd2ZWxvY2l0eV9kaXNwZXJzaW9uJyk7XG5cbiAgICBjb25zdCBzYW1wbGVkQ291bnQgPSBnLmNsdXN0ZXJzLmZpbHRlcigoYykgPT4gYy5zYW1wbGVkKS5sZW5ndGg7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPD0gMSAmJiBzYW1wbGVkQ291bnQgPj0gNSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgdGhpcy5odWQudXBkYXRlR3VpZGUodGhpcy50dXRvcmlhbFN0ZXAsIHRydWUpO1xuICAgIH1cblxuICAgIHRoaXMuaHVkLnJlbmRlckNhdGFsb2dBbmRUZWxlbWV0cnkodGhpcy5jYXRhbG9nLCBnKTtcbiAgICB0aGlzLnN5bmNIdWRQcm9ncmVzcygpO1xuICB9XG5cbiAgcHJpdmF0ZSB3ZWlnaEFjdGl2ZUdhbGF4eSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5hY3RpdmVHYWxheHk7XG4gICAgY29uc3QgbWV0cmljcyA9IGNvbXB1dGVEaXNwZXJzaW9uTWV0cmljcyhnKTtcbiAgICBpZiAobWV0cmljcy5zYW1wbGVkQ291bnQgPCA1IHx8IGcud2VpZ2hlZCkgcmV0dXJuO1xuXG4gICAgZy53ZWlnaGVkID0gdHJ1ZTtcbiAgICB0aGlzLmFub21hbHlHbG93ID0gMS4wO1xuICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgIHRoaXMuYXVkaW8ucGxheUFub21hbHlEZXRlY3QoKTtcblxuICAgIC8vIEV4cGFuZGluZyBicmlnaHQgc2lsdmVyIGRpc2NvdmVyeSB3YXZlc1xuICAgIHRoaXMucGluZ3MucHVzaChcbiAgICAgIHtcbiAgICAgICAgeEtwYzogMCxcbiAgICAgICAgeUtwYzogMCxcbiAgICAgICAgYWdlOiAwLFxuICAgICAgICBtYXhBZ2U6IDEuNixcbiAgICAgICAgY29sb3I6ICdyZ2JhKDI0MiwgMjQ4LCAyNTUsIEFMUEhBKScsXG4gICAgICAgIG1heFJhZGl1c0twYzogZy5lZmZlY3RpdmVSYWRpdXNLcGMgKiAzLjgsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB4S3BjOiAwLFxuICAgICAgICB5S3BjOiAwLFxuICAgICAgICBhZ2U6IDAuMjUsXG4gICAgICAgIG1heEFnZTogMS42LFxuICAgICAgICBjb2xvcjogJ3JnYmEoMTY4LCAyMDYsIDI0OCwgQUxQSEEpJyxcbiAgICAgICAgbWF4UmFkaXVzS3BjOiBnLmVmZmVjdGl2ZVJhZGl1c0twYyAqIDMuMixcbiAgICAgIH0sXG4gICAgKTtcblxuICAgIGlmIChnLmFub21hbHlUeXBlID09PSAnZGFyay1tYXR0ZXItZnJlZScpIHtcbiAgICAgIHRoaXMuaHVkLnNob3dBbm9tYWx5QmFubmVyKFxuICAgICAgICAnQU5PTUFMWSBERVRFQ1RFRCBcdTAwQjcgREFSSy1NQVRURVItRlJFRSBSRUxJQycsXG4gICAgICAgICdBTE1PU1QgWkVSTyBEQVJLIE1BVFRFUiEnLFxuICAgICAgICBnLmsxMkZhY3QsXG4gICAgICApO1xuICAgICAgdGhpcy5odWQuc2hvd0NvbGxpc2lvbk5ld0JhZGdlKHRydWUpO1xuICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KCdkbV9mcmVlX215c3RlcnknKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcGN0ID0gbWV0cmljcy5kYXJrTWF0dGVyUGN0ID8gbWV0cmljcy5kYXJrTWF0dGVyUGN0LnRvRml4ZWQoMSkgOiAnOTkuOSc7XG4gICAgICB0aGlzLmh1ZC5zaG93QW5vbWFseUJhbm5lcihcbiAgICAgICAgJ0FOT01BTFkgREVURUNURUQgXHUwMEI3IElOVklTSUJMRSBIQUxPIEdJQU5UJyxcbiAgICAgICAgYCR7cGN0fSUgREFSSyBNQVRURVIhYCxcbiAgICAgICAgZy5rMTJGYWN0LFxuICAgICAgKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA8PSAyKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVHdWlkZSh0aGlzLnR1dG9yaWFsU3RlcCwgdHJ1ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5odWQucmVuZGVyQ2F0YWxvZ0FuZFRlbGVtZXRyeSh0aGlzLmNhdGFsb2csIGcpO1xuICAgIHRoaXMuc3luY0h1ZFByb2dyZXNzKCk7XG4gICAgdGhpcy5wZXJzaXN0KCk7XG4gIH1cblxuICBwdWJsaWMgbGF1bmNoQ29sbGlzaW9uKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIGlmICh0aGlzLmNvbGxpc2lvbi5jb21wbGV0ZWQpIHtcbiAgICAgIHRoaXMuY29sbGlzaW9uID0gY3JlYXRlQ29sbGlzaW9uU3RhdGUoXG4gICAgICAgIHRoaXMuY29sbGlzaW9uLmltcGFjdFZlbG9jaXR5S21TLFxuICAgICAgICB0aGlzLmNvbGxpc2lvbi5pbXBhY3RPZmZzZXRLcGMsXG4gICAgICApO1xuICAgIH1cbiAgICB0aGlzLmNvbGxpc2lvbi5ydW5uaW5nID0gdHJ1ZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQaW5nKCk7XG4gICAgdGhpcy5odWQudXBkYXRlQ29sbGlzaW9uUmVhZG91dCh0aGlzLmNvbGxpc2lvbik7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0Q29sbGlzaW9uKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLmNvbGxpc2lvbiA9IGNyZWF0ZUNvbGxpc2lvblN0YXRlKFxuICAgICAgdGhpcy5jb2xsaXNpb24uaW1wYWN0VmVsb2NpdHlLbVMsXG4gICAgICB0aGlzLmNvbGxpc2lvbi5pbXBhY3RPZmZzZXRLcGMsXG4gICAgKTtcbiAgICB0aGlzLmh1ZC51cGRhdGVDb2xsaXNpb25SZWFkb3V0KHRoaXMuY29sbGlzaW9uKTtcbiAgfVxuXG4gIHByaXZhdGUgYWRqdXN0Wm9vbShkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgIHRoaXMuem9vbSA9IE1hdGgubWF4KDAuNjUsIE1hdGgubWluKDIuNiwgdGhpcy56b29tICsgZGVsdGEpKTtcbiAgfVxuXG4gIHByaXZhdGUgY2VudGVyQ2FtZXJhKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLnBhbktwY1ggPSAwO1xuICAgIHRoaXMucGFuS3BjWSA9IDA7XG4gICAgdGhpcy56b29tID0gMS4wO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkUHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgY29uc3Qgd2VpZ2hlZENvdW50ID0gdGhpcy5jYXRhbG9nLmZpbHRlcigoZykgPT4gZy53ZWlnaGVkKS5sZW5ndGg7XG4gICAgdGhpcy5odWQudXBkYXRlUmFua0FuZFNjb3JlKHdlaWdoZWRDb3VudCwgdGhpcy5jYXRhbG9nLmxlbmd0aCwgdGhpcy5jb2xsaXNpb25TdWNjZXNzKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudENhbWVyYSgpOiBDYW1lcmFWaWV3IHtcbiAgICByZXR1cm4gdGhpcy5yZW5kZXJlci5nZXRDYW1lcmEoXG4gICAgICB0aGlzLndpZHRoLFxuICAgICAgdGhpcy5oZWlnaHQsXG4gICAgICB0aGlzLnBhbktwY1gsXG4gICAgICB0aGlzLnBhbktwY1ksXG4gICAgICB0aGlzLnpvb20sXG4gICAgICB0aGlzLm1vZGUsXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZE5lYXJlc3RDbHVzdGVyKHN4OiBudW1iZXIsIHN5OiBudW1iZXIsIG1heFB4ID0gMjgpOiBHbG9idWxhckNsdXN0ZXIgfCBudWxsIHtcbiAgICBpZiAodGhpcy5tb2RlICE9PSAnc3VydmV5JykgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FtID0gdGhpcy5nZXRDdXJyZW50Q2FtZXJhKCk7XG4gICAgbGV0IGJlc3Q6IEdsb2J1bGFyQ2x1c3RlciB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IG1heFB4O1xuXG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuYWN0aXZlR2FsYXh5LmNsdXN0ZXJzKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5yZW5kZXJlci5rcGNUb1NjcmVlbihjYW0sIGMueEtwYywgYy55S3BjKTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHAueCAtIHN4LCBwLnkgLSBzeSk7XG4gICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgYmVzdCA9IGM7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVzaXplKCkpO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IHRydWU7XG4gICAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5kcmFnU3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgdGhpcy5kcmFnU3RhcnRZID0gZS5jbGllbnRZO1xuICAgICAgdGhpcy5kcmFnU3RhcnRQYW5YID0gdGhpcy5wYW5LcGNYO1xuICAgICAgdGhpcy5kcmFnU3RhcnRQYW5ZID0gdGhpcy5wYW5LcGNZO1xuICAgICAgdGhpcy5wb2ludGVyU2NyZWVuID0geyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSwgYWN0aXZlOiB0cnVlIH07XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJTY3JlZW4gPSB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZLCBhY3RpdmU6IHRydWUgfTtcbiAgICAgIGNvbnN0IGNhbSA9IHRoaXMuZ2V0Q3VycmVudENhbWVyYSgpO1xuICAgICAgY29uc3Qga3BjID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub0twYyhjYW0sIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIHRoaXMuaHVkLnVwZGF0ZUNvb3JkaW5hdGVzKHRoaXMuYWN0aXZlR2FsYXh5LCBrcGMueEtwYywga3BjLnlLcGMsIHRoaXMubW9kZSk7XG5cbiAgICAgIGlmICh0aGlzLmRyYWdnaW5nKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gZS5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRYO1xuICAgICAgICBjb25zdCBkeSA9IGUuY2xpZW50WSAtIHRoaXMuZHJhZ1N0YXJ0WTtcbiAgICAgICAgaWYgKE1hdGguaHlwb3QoZHgsIGR5KSA+IDYpIHtcbiAgICAgICAgICB0aGlzLmRyYWdNb3ZlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5wYW5LcGNYID0gTWF0aC5tYXgoLTI1LCBNYXRoLm1pbigyNSwgdGhpcy5kcmFnU3RhcnRQYW5YIC0gZHggLyBjYW0ucHhQZXJLcGMpKTtcbiAgICAgICAgICB0aGlzLnBhbktwY1kgPSBNYXRoLm1heCgtMjUsIE1hdGgubWluKDI1LCB0aGlzLmRyYWdTdGFydFBhblkgLSBkeSAvIGNhbS5weFBlcktwYykpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5ob3ZlcmVkQ2x1c3RlciA9IHRoaXMuZmluZE5lYXJlc3RDbHVzdGVyKGUuY2xpZW50WCwgZS5jbGllbnRZLCAyNik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgICBpZiAodGhpcy5jYW52YXMuaGFzUG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpKSB7XG4gICAgICAgIHRoaXMuY2FudmFzLnJlbGVhc2VQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5kcmFnTW92ZWQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLm1vZGUgPT09ICdzdXJ2ZXknKSB7XG4gICAgICAgIGNvbnN0IGhpdCA9IHRoaXMuZmluZE5lYXJlc3RDbHVzdGVyKGUuY2xpZW50WCwgZS5jbGllbnRZLCAzMik7XG4gICAgICAgIGlmIChoaXQpIHtcbiAgICAgICAgICB0aGlzLnNhbXBsZUNsdXN0ZXIoaGl0KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBDbGlja2luZyB0aGUgcmFkYXIgYmFja2dyb3VuZCBzZW5kcyBhIHN1YnRsZSBzb25hciBwaW5nOyBjbGlja2luZyBuZWFyIGdhbGF4eSBjZW50ZXIgZW5oYW5jZXMgZXhwb3N1cmVcbiAgICAgICAgICBjb25zdCBjYW0gPSB0aGlzLmdldEN1cnJlbnRDYW1lcmEoKTtcbiAgICAgICAgICBjb25zdCBrcGMgPSB0aGlzLnJlbmRlcmVyLnNjcmVlblRvS3BjKGNhbSwgZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgICAgIGNvbnN0IGRpc3RUb0NlbnRlciA9IE1hdGguaHlwb3Qoa3BjLnhLcGMsIGtwYy55S3BjKTtcbiAgICAgICAgICBpZiAoIXRoaXMuYWN0aXZlR2FsYXh5LmV4cG9zdXJlQm9vc3RlZCAmJiBkaXN0VG9DZW50ZXIgPCB0aGlzLmFjdGl2ZUdhbGF4eS5lZmZlY3RpdmVSYWRpdXNLcGMgKiAxLjYpIHtcbiAgICAgICAgICAgIHRoaXMuZW5oYW5jZUV4cG9zdXJlKCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVBpbmcoKTtcbiAgICAgICAgICAgIHRoaXMucGluZ3MucHVzaCh7XG4gICAgICAgICAgICAgIHhLcGM6IGtwYy54S3BjLFxuICAgICAgICAgICAgICB5S3BjOiBrcGMueUtwYyxcbiAgICAgICAgICAgICAgYWdlOiAwLFxuICAgICAgICAgICAgICBtYXhBZ2U6IDAuNyxcbiAgICAgICAgICAgICAgY29sb3I6ICdyZ2JhKDIwMCwgMjE2LCAyNDAsIEFMUEhBKScsXG4gICAgICAgICAgICAgIG1heFJhZGl1c0twYzogNC41LFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJTY3JlZW4uYWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLmhvdmVyZWRDbHVzdGVyID0gbnVsbDtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAnd2hlZWwnLFxuICAgICAgKGUpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBkZWx0YSA9IGUuZGVsdGFZIDwgMCA/IDAuMTQgOiAtMC4xNDtcbiAgICAgICAgdGhpcy56b29tID0gTWF0aC5tYXgoMC42NSwgTWF0aC5taW4oMi42LCB0aGlzLnpvb20gKyBkZWx0YSkpO1xuICAgICAgfSxcbiAgICAgIHsgcGFzc2l2ZTogZmFsc2UgfSxcbiAgICApO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHBhblN0ZXAgPSAyLjQgLyB0aGlzLnpvb207XG4gICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICB0aGlzLnBhbktwY1ggPSBNYXRoLm1heCgtMjUsIHRoaXMucGFuS3BjWCAtIHBhblN0ZXApO1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVDb29yZGluYXRlcyh0aGlzLmFjdGl2ZUdhbGF4eSwgdGhpcy5wYW5LcGNYLCB0aGlzLnBhbktwY1ksIHRoaXMubW9kZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIHRoaXMucGFuS3BjWCA9IE1hdGgubWluKDI1LCB0aGlzLnBhbktwY1ggKyBwYW5TdGVwKTtcbiAgICAgICAgdGhpcy5odWQudXBkYXRlQ29vcmRpbmF0ZXModGhpcy5hY3RpdmVHYWxheHksIHRoaXMucGFuS3BjWCwgdGhpcy5wYW5LcGNZLCB0aGlzLm1vZGUpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICB0aGlzLnBhbktwY1kgPSBNYXRoLm1heCgtMjUsIHRoaXMucGFuS3BjWSAtIHBhblN0ZXApO1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVDb29yZGluYXRlcyh0aGlzLmFjdGl2ZUdhbGF4eSwgdGhpcy5wYW5LcGNYLCB0aGlzLnBhbktwY1ksIHRoaXMubW9kZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHtcbiAgICAgICAgdGhpcy5wYW5LcGNZID0gTWF0aC5taW4oMjUsIHRoaXMucGFuS3BjWSArIHBhblN0ZXApO1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVDb29yZGluYXRlcyh0aGlzLmFjdGl2ZUdhbGF4eSwgdGhpcy5wYW5LcGNYLCB0aGlzLnBhbktwY1ksIHRoaXMubW9kZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnKycgfHwgZS5rZXkgPT09ICc9JykgdGhpcy5hZGp1c3Rab29tKDAuMik7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJy0nKSB0aGlzLmFkanVzdFpvb20oLTAuMik7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ2MnIHx8IGUua2V5ID09PSAnQycpIHRoaXMuY2VudGVyQ2FtZXJhKCk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ2UnIHx8IGUua2V5ID09PSAnRScpIHtcbiAgICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ3N1cnZleScpIHRoaXMuZW5oYW5jZUV4cG9zdXJlKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnICcgJiYgdGhpcy5tb2RlID09PSAnY29sbGlzaW9uJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmICghdGhpcy5jb2xsaXNpb24ucnVubmluZykgdGhpcy5sYXVuY2hDb2xsaXNpb24oKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcxJykge1xuICAgICAgICB0aGlzLnNldE1vZGUoJ3N1cnZleScpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB7XG4gICAgICAgIHRoaXMuc2V0TW9kZSgnY29sbGlzaW9uJyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUR0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oZHQsIDAuMSkpO1xuICAgIHRoaXMudGltZVNlYyArPSBzYWZlRHQ7XG5cbiAgICAvLyBBbmltYXRlIGV4cG9zdXJlIGxldmVsIHNtb290aGx5XG4gICAgY29uc3QgZyA9IHRoaXMuYWN0aXZlR2FsYXh5O1xuICAgIGNvbnN0IHRhcmdldEV4cCA9IHRoaXMuc2NyZWVuID09PSAndGl0bGUnID8gMC44NSA6IGcuZXhwb3N1cmVCb29zdGVkID8gMS4wIDogMC4yMjtcbiAgICBnLmV4cG9zdXJlTGV2ZWwgKz0gKHRhcmdldEV4cCAtIGcuZXhwb3N1cmVMZXZlbCkgKiBNYXRoLm1pbigxLCBzYWZlRHQgKiAzLjUpO1xuXG4gICAgLy8gR2VudGxlIG9yYml0YWwgbW90aW9uIG9mIGdsb2J1bGFyIGNsdXN0ZXJzXG4gICAgZm9yIChjb25zdCBjIG9mIGcuY2x1c3RlcnMpIHtcbiAgICAgIGMub3JiaXRBbmdsZSArPSBjLm9yYml0U3BlZWQgKiBzYWZlRHQ7XG4gICAgICBjLnhLcGMgPSBNYXRoLmNvcyhjLm9yYml0QW5nbGUpICogYy5vcmJpdFJhZGl1c0twYztcbiAgICAgIGMueUtwYyA9IE1hdGguc2luKGMub3JiaXRBbmdsZSkgKiBjLm9yYml0UmFkaXVzS3BjO1xuICAgICAgaWYgKGMuc2FtcGxlQW5pbSA+IDApIHtcbiAgICAgICAgYy5zYW1wbGVBbmltID0gTWF0aC5tYXgoMCwgYy5zYW1wbGVBbmltIC0gc2FmZUR0ICogMS44KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEZWNheSBhbm9tYWx5IGRpc2NvdmVyeSBnbG93IHNsb3dseVxuICAgIGlmICh0aGlzLmFub21hbHlHbG93ID4gMCkge1xuICAgICAgdGhpcy5hbm9tYWx5R2xvdyA9IE1hdGgubWF4KDAsIHRoaXMuYW5vbWFseUdsb3cgLSBzYWZlRHQgKiAwLjIyKTtcbiAgICB9XG5cbiAgICAvLyBTdGVwIHNvbmFyIHBpbmdzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMucGluZ3NbaV0uYWdlICs9IHNhZmVEdDtcbiAgICAgIGlmICh0aGlzLnBpbmdzW2ldLmFnZSA+PSB0aGlzLnBpbmdzW2ldLm1heEFnZSkge1xuICAgICAgICB0aGlzLnBpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdGVwIGNvbGxpc2lvbiBzaW11bGF0aW9uIGlmIGluIGNvbGxpc2lvbiBtb2RlXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2NvbGxpc2lvbicpIHtcbiAgICAgIGNvbnN0IHJlcyA9IHN0ZXBDb2xsaXNpb25TdGF0ZSh0aGlzLmNvbGxpc2lvbiwgc2FmZUR0KTtcbiAgICAgIGlmIChyZXMuaW1wYWN0SnVzdEhhcHBlbmVkKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNvbGxpc2lvbkltcGFjdCgpO1xuICAgICAgICB0aGlzLnBpbmdzLnB1c2goe1xuICAgICAgICAgIHhLcGM6IDAsXG4gICAgICAgICAgeUtwYzogMCxcbiAgICAgICAgICBhZ2U6IDAsXG4gICAgICAgICAgbWF4QWdlOiAxLjQsXG4gICAgICAgICAgY29sb3I6ICdyZ2JhKDI0MCwgMjQ2LCAyNTUsIEFMUEhBKScsXG4gICAgICAgICAgbWF4UmFkaXVzS3BjOiAyNCxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICBpZiAocmVzLmNvbXBsZXRlZEp1c3ROb3cgJiYgdGhpcy5jb2xsaXNpb24ub3V0Y29tZVR5cGUgPT09ICdidWxsZXQtcmVsaWMnKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUFub21hbHlEZXRlY3QoKTtcbiAgICAgICAgaWYgKCF0aGlzLmNvbGxpc2lvblN1Y2Nlc3MpIHtcbiAgICAgICAgICB0aGlzLmNvbGxpc2lvblN1Y2Nlc3MgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMTUwO1xuICAgICAgICAgIHRoaXMuc3luY0h1ZFByb2dyZXNzKCk7XG4gICAgICAgICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5odWQuc2hvd0Fub21hbHlCYW5uZXIoXG4gICAgICAgICAgJ0JVTExFVC1EV0FSRiBTRVBBUkFUSU9OIFZFUklGSUVEJyxcbiAgICAgICAgICAnREFSSy1NQVRURVItRlJFRSBSRUxJQ1MgRk9STUVEIScsXG4gICAgICAgICAgJ1RoZSBkYXJrLW1hdHRlciBoYWxvcyBmbGV3IHN0cmFpZ2h0IHRocm91Z2ggd2hpbGUgc2hvY2tlZCBnYXMgY29uZGVuc2VkIGludG8gREYyLSBhbmQgREY0LWxpa2UgcmVsaWMgZ2FsYXhpZXMuJyxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmNvbGxpc2lvbi5ydW5uaW5nIHx8IHJlcy5jb21wbGV0ZWRKdXN0Tm93KSB7XG4gICAgICAgIHRoaXMuaHVkLnVwZGF0ZUNvbGxpc2lvblJlYWRvdXQodGhpcy5jb2xsaXNpb24pO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjYW0gPSB0aGlzLmdldEN1cnJlbnRDYW1lcmEoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcihcbiAgICAgIHRoaXMuY3R4LFxuICAgICAgdGhpcy53aWR0aCxcbiAgICAgIHRoaXMuaGVpZ2h0LFxuICAgICAgdGhpcy50aW1lU2VjLFxuICAgICAgdGhpcy5tb2RlLFxuICAgICAgY2FtLFxuICAgICAgdGhpcy5hY3RpdmVHYWxheHksXG4gICAgICB0aGlzLmNvbGxpc2lvbixcbiAgICAgIHRoaXMucGluZ3MsXG4gICAgICB0aGlzLmFub21hbHlHbG93LFxuICAgICAgdGhpcy5wb2ludGVyU2NyZWVuLFxuICAgICAgdGhpcy5ob3ZlcmVkQ2x1c3RlcixcbiAgICAgIHRoaXMuc2NyZWVuID09PSAndGl0bGUnLFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gKG5vd01zIC0gdGhpcy5sYXN0UmFmTXMpIC8gMTAwMDtcbiAgICB0aGlzLmxhc3RSYWZNcyA9IG5vd01zO1xuXG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgY29uc3QgbSA9IGNvbXB1dGVEaXNwZXJzaW9uTWV0cmljcyh0aGlzLmFjdGl2ZUdhbGF4eSk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2NyZWVuID0gdGhpcy5zY3JlZW47XG4gICAgd2luZG93LmdhbWUuc3RhdGUubW9kZSA9IHRoaXMubW9kZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUudGFyZ2V0SWQgPSB0aGlzLmFjdGl2ZUdhbGF4eS5pZDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zYW1wbGVkQ291bnQgPSBtLnNhbXBsZWRDb3VudDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5tZWFzdXJlZFNpZ21hID0gbS5zaWdtYUttUztcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS53ZWlnaGVkQ291bnQgPSB0aGlzLmNhdGFsb2cuZmlsdGVyKChnKSA9PiBnLndlaWdoZWQpLmxlbmd0aDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS50dXRvcmlhbFN0ZXAgPSB0aGlzLnR1dG9yaWFsU3RlcDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5jb2xsaXNpb25PdXRjb21lID0gdGhpcy5jb2xsaXNpb24ub3V0Y29tZVR5cGU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucGxheWVyID0geyB4OiB0aGlzLnBhbktwY1gsIHk6IHRoaXMucGFuS3BjWSB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICB0YXJnZXRJZDogdGhpcy5hY3RpdmVHYWxheHkuaWQsXG4gICAgICAgIHNhbXBsZWRDb3VudDogMCxcbiAgICAgICAgbWVhc3VyZWRTaWdtYTogbnVsbCxcbiAgICAgICAgd2VpZ2hlZENvdW50OiAwLFxuICAgICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgICBjb2xsaXNpb25PdXRjb21lOiB0aGlzLmNvbGxpc2lvbi5vdXRjb21lVHlwZSxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmxhc3RSYWZNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgfSxcbiAgICAgIHNldE1vZGU6IChtOiBMYWJNb2RlKSA9PiB0aGlzLnNldE1vZGUobSksXG4gICAgICBsYXVuY2hDb2xsaXNpb246ICgpID0+IHRoaXMubGF1bmNoQ29sbGlzaW9uKCksXG4gICAgfTtcbiAgfVxufVxuXG52b2lkIGRvY3VtZW50LmZvbnRzLnJlYWR5LmZpbmFsbHkoKCkgPT4ge1xuICBuZXcgR2hvc3RHYWxheHlBcHAoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVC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
