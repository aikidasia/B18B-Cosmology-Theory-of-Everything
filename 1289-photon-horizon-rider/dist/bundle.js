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
  var TRACKS = {
    bgm: "assets/audio/cosmic_bgm.mp3",
    chime_1: "assets/audio/chime_1.wav",
    chime_2: "assets/audio/chime_2.wav",
    chime_3: "assets/audio/chime_3.wav",
    chime_4: "assets/audio/chime_4.wav",
    chime_5: "assets/audio/chime_5.wav",
    whoosh: "assets/audio/whoosh.wav",
    drag: "assets/audio/drag.wav",
    popup: "assets/audio/popup.wav",
    victory: "assets/audio/victory.wav"
  };
  var CosmicAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "photon_horizon_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.loaded) {
        void this.preload().then(() => this.startBgmIfNeeded());
      } else {
        this.startBgmIfNeeded();
      }
    }
    startBgmIfNeeded() {
      if (this.bgmStarted) return;
      this.bgmStarted = true;
      this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 900 });
    }
    playBoostChime(streak) {
      const idx = Math.min(5, Math.max(1, (streak - 1) % 5 + 1));
      const rate = streak > 5 ? 1.06 : 1;
      this.mgr.playSfx(`chime_${idx}`, { volume: 0.78, rate, jitter: 0.015 });
      this.mgr.playSfx("whoosh", { volume: 0.42, rate: 1.08 });
    }
    playWhoosh() {
      this.mgr.playSfx("whoosh", { volume: 0.4, rate: 0.96, jitter: 0.04 });
    }
    playDrag() {
      this.mgr.playSfx("drag", { volume: 0.52, rate: 0.98 });
    }
    playPopup() {
      this.mgr.playSfx("popup", { volume: 0.55 });
    }
    playVictory() {
      this.mgr.playSfx("victory", { volume: 0.75 });
    }
    toggleMute() {
      this.mgr.unlock();
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/cosmology.ts
  var TOTAL_LIGHT_TRAVEL_GYR = 13.8;
  var TOTAL_COMOVING_GLY = 46.5;
  var CMB_EMISSION_GYR = 38e-5;
  function computeCosmology(progress) {
    const p = Math.max(0, Math.min(1, progress));
    const lightTravelGyr = CMB_EMISSION_GYR + p * (TOTAL_LIGHT_TRAVEL_GYR - CMB_EMISSION_GYR);
    const targetFinalRatio = TOTAL_COMOVING_GLY / TOTAL_LIGHT_TRAVEL_GYR;
    const stretchRatio = 1 + (targetFinalRatio - 1) * Math.pow(p, 0.78);
    const comovingGly = p <= 1e-4 ? 0 : lightTravelGyr * stretchRatio;
    const scaleFactor = 9e-4 + 0.9991 * Math.pow(p, 1.25);
    return {
      progress: p,
      lightTravelGyr,
      comovingGly,
      stretchRatio,
      scaleFactor,
      epochName: getEpochName(lightTravelGyr)
    };
  }
  function getEpochName(gyr) {
    if (gyr < 0.35) return "CMB Emission (380k yr)";
    if (gyr < 1.2) return "First Stars Ignite";
    if (gyr < 3.4) return "Early Galaxies Form";
    if (gyr < 6.2) return "Cosmic Noon";
    if (gyr < 9.1) return "Milky Way Disk Grows";
    if (gyr < 12) return "Solar System Forms";
    if (gyr < 13.75) return "Approaching Earth";
    return "Today \u2014 Earth Telescopes";
  }
  function segmentStretchFactor(p0, pNow) {
    if (pNow <= p0) return 1;
    const elapsed = pNow - p0;
    const earlyWeight = 1 + (1 - p0) * 1.9;
    return 1 + elapsed * 2.15 * earlyWeight;
  }
  var MILESTONES = [
    {
      id: "light_vs_comoving",
      triggerProgress: 0.16,
      badge: "COSMIC INSIGHT 1 / 4",
      title: "Light-Travel Time vs. Comoving Distance",
      body: "Imagine a stopwatch strapped to your photon\u2014that is Light-Travel Time. Now imagine a rubber tape measure stretched across space behind you\u2014that is Comoving Distance. Because space expands while you fly, the tape measure grows much longer than your stopwatch distance!",
      realWorld: "Astronomer Tool: Cosmologists use redshift (how much light waves get stretched) to calculate both how long light traveled and how far away the source is today."
    },
    {
      id: "rubber_sheet_stretch",
      triggerProgress: 0.42,
      badge: "COSMIC INSIGHT 2 / 4",
      title: "Space Is Stretching Behind You!",
      body: "Look at the vertical gridlines and distance markers behind your photon. They are drifting farther apart! Nothing is pushing galaxies through space faster than light\u2014instead, the fabric of space itself is stretching like a giant rubber sheet.",
      realWorld: "Real-World Model: Draw two dots on a deflated balloon and blow it up. The dots move farther apart even though neither dot walked across the rubber!"
    },
    {
      id: "density_waves",
      triggerProgress: 0.68,
      badge: "COSMIC INSIGHT 3 / 4",
      title: "Cosmic Density Waves: A Giant Ruler",
      body: "Those glowing ripples you are boosting through represent Cosmic Density Waves\u2014sound-like gravity ripples from the early universe. They left a repeating pattern in where galaxies formed, giving scientists a cosmic standard ruler to measure how fast space stretches.",
      realWorld: "Real-World Connection: Sky surveys like DESI and Planck map millions of galaxies and the Cosmic Microwave Background to track these ripples across billions of light-years."
    },
    {
      id: "horizon_46_5",
      triggerProgress: 0.89,
      badge: "COSMIC INSIGHT 4 / 4",
      title: "Approaching the 46.5 Gly Horizon",
      body: "You are almost at Earth! Even though your photon only traveled for 13.8 billion years, the glowing plasma that released you has been carried by expanding space to 46.5 billion light-years away. Looking in every direction gives a 93-billion-light-year observable universe!",
      realWorld: "Observatory Fact: Beyond 46.5 Gly lies even more of the whole universe\u2014its light simply has not had enough time to reach our telescopes yet."
    }
  ];

  // src/renderer.ts
  var CosmicRenderer = class {
    bgImage = null;
    bgReady = false;
    stars = [];
    constructor() {
      this.initStars();
      const img = new Image();
      img.src = "assets/bg_cosmos.png";
      img.onload = () => {
        this.bgImage = img;
        this.bgReady = true;
      };
    }
    initStars() {
      let seed = 138465;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      const hues = ["#dbe7ff", "#9be9ff", "#ffe29a", "#bfa9ff"];
      for (let i = 0; i < 85; i++) {
        this.stars.push({
          x: rand(),
          y: rand(),
          r: 0.7 + rand() * 1.6,
          alpha: 0.25 + rand() * 0.65,
          speed: 8e-3 + rand() * 0.025,
          hue: hues[Math.floor(rand() * hues.length)]
        });
      }
    }
    render(ctx, s) {
      const { width: w, height: h, time, progress } = s;
      const cosmo = computeCosmology(progress);
      this.drawBackdrop(ctx, s);
      this.drawHorizonSphere(ctx, s, cosmo.comovingGly, cosmo.stretchRatio);
      this.drawRubberSheetMetric(ctx, s, cosmo.lightTravelGyr, cosmo.comovingGly);
      this.drawDensityWaves(ctx, s);
      this.drawShockwaves(ctx, s.shockwaves);
      this.drawParticles(ctx, s.particles);
      this.drawPhoton(ctx, s);
      this.drawFloatingCues(ctx, s.cues);
      if (s.slowMoFactor < 0.85 && !s.isTitle) {
        const intensity = (1 - s.slowMoFactor) * 0.35;
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
        grad.addColorStop(0, "rgba(20, 26, 74, 0)");
        grad.addColorStop(1, `rgba(62, 52, 180, ${intensity.toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      if (s.boostTimer > 0.02) {
        this.drawBoostLines(ctx, w, h, s.boostTimer, time);
      }
    }
    drawBackdrop(ctx, s) {
      const { width: w, height: h, scrollDistance, time } = s;
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, "#050817");
      bgGrad.addColorStop(0.5, "#0b1030");
      bgGrad.addColorStop(1, "#060a1e");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady && this.bgImage) {
        const img = this.bgImage;
        const scale = Math.max(h / img.height, 1);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const offset = -(scrollDistance * 0.12 % drawW);
        ctx.save();
        ctx.globalAlpha = 0.55;
        for (let x = offset - drawW; x < w + drawW; x += drawW) {
          ctx.drawImage(img, x, (h - drawH) * 0.5, drawW, drawH);
        }
        ctx.restore();
      }
      for (const st of this.stars) {
        const sx = ((st.x * w - scrollDistance * st.speed * 1.4) % w + w) % w;
        const sy = st.y * h;
        const twinkle = 0.72 + 0.28 * Math.sin(time * 2.4 + st.x * 40);
        ctx.fillStyle = st.hue;
        ctx.globalAlpha = st.alpha * twinkle;
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    drawHorizonSphere(ctx, s, comovingGly, stretchRatio) {
      const { width: w, height: h, photonX, photonY, time } = s;
      const minDim = Math.min(w, h);
      ctx.save();
      const centerX = photonX;
      const centerY = photonY;
      const maxRadius = Math.hypot(w, h) * 0.88;
      const ringCount = 6;
      for (let i = 1; i <= ringCount; i++) {
        const frac = Math.pow(i / ringCount, 1.38);
        const pulse = Math.sin(time * 0.8 - i * 0.7) * 4;
        const r = minDim * 0.14 + frac * maxRadius * 0.68 + pulse;
        ctx.strokeStyle = i % 2 === 0 ? "rgba(116, 138, 255, 0.13)" : "rgba(87, 232, 255, 0.09)";
        ctx.lineWidth = i === ringCount - 1 ? 1.5 : 1;
        ctx.setLineDash(i % 2 === 0 ? [] : [5, 8]);
        ctx.beginPath();
        ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const domeR = Math.max(w * 0.62, h * 0.72);
      const domeCx = photonX - domeR * 0.18;
      ctx.strokeStyle = "rgba(140, 124, 255, 0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(domeCx, photonY, domeR, -0.58, 0.58);
      ctx.stroke();
      ctx.strokeStyle = "rgba(130, 224, 255, 0.28)";
      ctx.lineWidth = 1.2;
      for (let a = -0.52; a <= 0.52; a += 0.065) {
        const len = Math.abs(a) < 0.03 ? 14 : 7;
        const x1 = domeCx + Math.cos(a) * (domeR - len);
        const y1 = photonY + Math.sin(a) * (domeR - len);
        const x2 = domeCx + Math.cos(a) * (domeR + 2);
        const y2 = photonY + Math.sin(a) * (domeR + 2);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(104, 128, 255, 0.06)";
      ctx.lineWidth = 1;
      const spokes = 12;
      for (let i = 0; i < spokes; i++) {
        const ang = i / spokes * Math.PI * 2 + time * 0.015;
        ctx.beginPath();
        ctx.moveTo(centerX + Math.cos(ang) * 42, centerY + Math.sin(ang) * 42);
        ctx.lineTo(centerX + Math.cos(ang) * maxRadius, centerY + Math.sin(ang) * maxRadius);
        ctx.stroke();
      }
      if (!s.isTitle && w > 520) {
        ctx.fillStyle = "rgba(155, 178, 255, 0.36)";
        ctx.font = '700 11px "Space Mono", monospace';
        ctx.textAlign = "right";
        ctx.fillText(
          `HORIZON SPHERE \u2022 R = ${comovingGly.toFixed(1)} Gly (${stretchRatio.toFixed(2)}\xD7)`,
          w - 22,
          photonY - Math.min(130, h * 0.25)
        );
      }
      ctx.restore();
    }
    drawRubberSheetMetric(ctx, s, lightTravelGyr, comovingGly) {
      const { width: w, height: h, photonX, photonY, progress, waves, markers } = s;
      const bandHalf = Math.min(108, h * 0.2);
      ctx.save();
      const waveWarpAtX = (screenX) => {
        let warp = 0;
        for (const wave of waves) {
          const wx = photonX + wave.relX;
          const dist = screenX - wx;
          if (Math.abs(dist) < 140) {
            const norm = dist / 140;
            const envelope = Math.exp(-norm * norm * 4.5);
            warp += Math.sin(norm * Math.PI * 2.2) * wave.amplitude * envelope;
          }
        }
        return warp;
      };
      const railOffsets = [-1, -0.5, 0, 0.5, 1];
      for (const frac of railOffsets) {
        const baseY = photonY + frac * bandHalf;
        const isCenter = frac === 0;
        ctx.beginPath();
        const stepX = 16;
        for (let x = 0; x <= w + stepX; x += stepX) {
          const warp = waveWarpAtX(x) * (isCenter ? 0.35 : 0.9);
          const y = baseY + warp * (frac === 0 ? 1 : Math.sign(frac));
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        if (isCenter) {
          const railGrad = ctx.createLinearGradient(0, baseY, w, baseY);
          railGrad.addColorStop(0, "rgba(130, 114, 255, 0.28)");
          railGrad.addColorStop(Math.max(0.05, Math.min(0.95, photonX / w)), "rgba(87, 232, 255, 0.85)");
          railGrad.addColorStop(1, "rgba(110, 140, 255, 0.25)");
          ctx.strokeStyle = railGrad;
          ctx.lineWidth = 2.2;
        } else {
          ctx.strokeStyle = Math.abs(frac) === 1 ? "rgba(124, 146, 255, 0.26)" : "rgba(98, 122, 240, 0.14)";
          ctx.lineWidth = 1.1;
        }
        ctx.stroke();
      }
      const basePxPerUnit = Math.min(w * 0.42, 420);
      for (const m of markers) {
        if (m.p > progress + 2e-3) continue;
        const dp = progress - m.p;
        const stretch = segmentStretchFactor(m.p, progress);
        const stretchedDistPx = dp * basePxPerUnit * stretch;
        const x = photonX - stretchedDistPx;
        if (x < -80 || x > w + 40) continue;
        const isMajor = m.gyr % 2 === 0 || m.gyr === 0;
        const topY = photonY - bandHalf - (isMajor ? 10 : 0);
        const botY = photonY + bandHalf + (isMajor ? 10 : 0);
        const stretchNorm = Math.min(1, (stretch - 1) / 3.2);
        ctx.strokeStyle = isMajor ? `rgba(${Math.round(110 + 145 * stretchNorm)}, ${Math.round(180 + 32 * stretchNorm)}, 255, 0.5)` : `rgba(116, 142, 255, 0.24)`;
        ctx.lineWidth = isMajor ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x, botY);
        ctx.stroke();
        ctx.fillStyle = isMajor ? "#ffd470" : "#7ea4ff";
        ctx.beginPath();
        ctx.arc(x, photonY, isMajor ? 3.5 : 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (isMajor && x > 18 && x < photonX - 24) {
          ctx.fillStyle = "rgba(206, 220, 255, 0.8)";
          ctx.font = '700 11px "Space Mono", monospace';
          ctx.textAlign = "center";
          ctx.fillText(m.gyr === 0 ? "CMB" : `${m.gyr} Gyr`, x, botY + 15);
          if (m.label && w > 540) {
            ctx.fillStyle = "rgba(155, 178, 245, 0.62)";
            ctx.font = '400 10px "Chakra Petch", sans-serif';
            ctx.fillText(m.label, x, topY - 7);
          }
        }
      }
      const aheadSpacing = 62;
      const aheadOffset = s.scrollDistance * 0.9 % aheadSpacing;
      for (let x = photonX + aheadSpacing - aheadOffset; x < w + 20; x += aheadSpacing) {
        if (x < photonX + 12) continue;
        const warp = waveWarpAtX(x);
        ctx.strokeStyle = "rgba(110, 140, 255, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, photonY - bandHalf + warp * 0.6);
        ctx.lineTo(x, photonY + bandHalf - warp * 0.6);
        ctx.stroke();
      }
      if (!s.isTitle && progress > 8e-3) {
        const rulerY = photonY + bandHalf + 56;
        const maxSpan = Math.min(photonX - 22, w * 0.44);
        if (maxSpan > 80 && rulerY + 26 < h - 98) {
          const comovingPx = maxSpan * Math.min(1, 0.2 + progress * 0.8);
          const lightPx = comovingPx * Math.min(1, lightTravelGyr / Math.max(0.1, comovingGly));
          const cLeft = photonX - comovingPx;
          ctx.strokeStyle = "rgba(255, 212, 112, 0.85)";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cLeft, rulerY + 10);
          ctx.lineTo(photonX, rulerY + 10);
          ctx.moveTo(cLeft, rulerY + 5);
          ctx.lineTo(cLeft, rulerY + 15);
          ctx.moveTo(photonX, rulerY + 5);
          ctx.lineTo(photonX, rulerY + 15);
          ctx.stroke();
          const lLeft = photonX - lightPx;
          ctx.strokeStyle = "rgba(87, 232, 255, 0.9)";
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(lLeft, rulerY - 4);
          ctx.lineTo(photonX, rulerY - 4);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '700 11px "Space Mono", monospace';
          ctx.textAlign = "right";
          ctx.fillStyle = "#57e8ff";
          ctx.fillText(`LIGHT: ${lightTravelGyr.toFixed(1)} Gly`, photonX, rulerY - 10);
          ctx.fillStyle = "#ffd470";
          ctx.fillText(`STRETCHED: ${comovingGly.toFixed(1)} Gly`, photonX, rulerY + 25);
        }
      }
      ctx.restore();
    }
    drawDensityWaves(ctx, s) {
      const { photonX, photonY, height: h, waves, resonanceWindow, time } = s;
      const waveHalfH = Math.min(138, h * 0.25);
      ctx.save();
      for (const wave of waves) {
        const wx = photonX + wave.relX;
        if (wx < -120 || wx > s.width + 140) continue;
        const dist = Math.abs(wave.relX);
        const inSweetSpot = wave.state === "approaching" && dist <= resonanceWindow;
        const isBoosted = wave.state === "boosted";
        const isMissed = wave.state === "missed";
        const auraR = inSweetSpot ? 68 : 48;
        const auraGrad = ctx.createRadialGradient(wx, photonY, 4, wx, photonY, auraR);
        if (isBoosted) {
          auraGrad.addColorStop(0, "rgba(87, 232, 255, 0.55)");
          auraGrad.addColorStop(1, "rgba(87, 232, 255, 0)");
        } else if (isMissed) {
          auraGrad.addColorStop(0, "rgba(255, 166, 92, 0.32)");
          auraGrad.addColorStop(1, "rgba(255, 166, 92, 0)");
        } else if (inSweetSpot) {
          auraGrad.addColorStop(0, "rgba(255, 222, 118, 0.55)");
          auraGrad.addColorStop(0.55, "rgba(116, 96, 255, 0.28)");
          auraGrad.addColorStop(1, "rgba(92, 72, 255, 0)");
        } else {
          auraGrad.addColorStop(0, "rgba(140, 108, 255, 0.36)");
          auraGrad.addColorStop(1, "rgba(92, 72, 255, 0)");
        }
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(wx, photonY, auraR, 0, Math.PI * 2);
        ctx.fill();
        const layers = [-10, 0, 10];
        for (let i = 0; i < layers.length; i++) {
          const offset = layers[i];
          const isMain = i === 1;
          ctx.beginPath();
          for (let dy = -waveHalfH; dy <= waveHalfH; dy += 8) {
            const norm = dy / waveHalfH;
            const curve = -Math.cos(norm * Math.PI * 0.5) * 24;
            const ripple = Math.sin(norm * 7 + time * 6) * 3.5;
            const px = wx + offset + curve + ripple;
            const py = photonY + dy;
            if (dy === -waveHalfH) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          if (isBoosted) {
            ctx.strokeStyle = isMain ? "rgba(120, 245, 255, 0.85)" : "rgba(140, 130, 255, 0.3)";
          } else if (isMissed) {
            ctx.strokeStyle = isMain ? "rgba(255, 162, 92, 0.5)" : "rgba(255, 162, 92, 0.18)";
          } else if (inSweetSpot) {
            ctx.strokeStyle = isMain ? "#ffd873" : "rgba(87, 232, 255, 0.6)";
          } else {
            ctx.strokeStyle = isMain ? "rgba(176, 152, 255, 0.88)" : "rgba(116, 148, 255, 0.34)";
          }
          ctx.lineWidth = isMain ? inSweetSpot ? 3.4 : 2.6 : 1.2;
          ctx.stroke();
        }
        if (wave.state === "approaching") {
          const ringR = inSweetSpot ? 24 + Math.sin(time * 22) * 3 : 18;
          ctx.strokeStyle = inSweetSpot ? "#ffd873" : "rgba(87, 232, 255, 0.72)";
          ctx.lineWidth = inSweetSpot ? 2.8 : 1.8;
          ctx.beginPath();
          ctx.arc(wx, photonY, ringR, 0, Math.PI * 2);
          ctx.stroke();
          if (inSweetSpot) {
            ctx.fillStyle = "#ffd873";
            ctx.font = '700 12px "Chakra Petch", sans-serif';
            ctx.textAlign = "center";
            ctx.fillText("BOOST!", wx, photonY - 34);
          }
        }
      }
      ctx.restore();
    }
    drawPhoton(ctx, s) {
      const { photonX, photonY, time, progress, boostTimer, dragTimer } = s;
      ctx.save();
      const trailLen = Math.min(photonX - 10, 260 + boostTimer * 120);
      const baseWavelength = 22 + progress * 34;
      ctx.beginPath();
      for (let dx = 0; dx <= trailLen; dx += 4) {
        const t = dx / trailLen;
        const amp = (1 - t) * (12 + boostTimer * 9);
        const localWl = baseWavelength * (1 + t * 0.55);
        const y = photonY + Math.sin(dx / localWl * Math.PI * 2 - time * 14) * amp;
        const x = photonX - dx;
        if (dx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const waveGrad = ctx.createLinearGradient(photonX, photonY, photonX - trailLen, photonY);
      waveGrad.addColorStop(0, boostTimer > 0.05 ? "#ffffff" : "#6cf0ff");
      waveGrad.addColorStop(0.35, "#ffd470");
      waveGrad.addColorStop(0.75, "rgba(146, 118, 255, 0.45)");
      waveGrad.addColorStop(1, "rgba(92, 74, 255, 0)");
      ctx.strokeStyle = waveGrad;
      ctx.lineWidth = 2.6 + boostTimer * 1.6;
      ctx.stroke();
      const tailGrad = ctx.createLinearGradient(photonX, photonY, photonX - trailLen * 0.85, photonY);
      tailGrad.addColorStop(0, "rgba(87, 232, 255, 0.55)");
      tailGrad.addColorStop(0.4, "rgba(255, 212, 112, 0.25)");
      tailGrad.addColorStop(1, "rgba(87, 232, 255, 0)");
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(photonX, photonY - 11 - boostTimer * 6);
      ctx.lineTo(photonX - trailLen * 0.85, photonY);
      ctx.lineTo(photonX, photonY + 11 + boostTimer * 6);
      ctx.closePath();
      ctx.fill();
      const haloR = 36 + boostTimer * 24 + Math.sin(time * 7) * 3;
      const haloGrad = ctx.createRadialGradient(photonX, photonY, 2, photonX, photonY, haloR);
      if (dragTimer > 0.05) {
        haloGrad.addColorStop(0, "rgba(255, 224, 150, 0.95)");
        haloGrad.addColorStop(0.4, "rgba(255, 156, 86, 0.45)");
        haloGrad.addColorStop(1, "rgba(255, 120, 60, 0)");
      } else {
        haloGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        haloGrad.addColorStop(0.28, "rgba(104, 240, 255, 0.72)");
        haloGrad.addColorStop(0.6, "rgba(255, 212, 112, 0.28)");
        haloGrad.addColorStop(1, "rgba(88, 76, 255, 0)");
      }
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(photonX, photonY, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(photonX, photonY);
      ctx.rotate(time * 1.4);
      ctx.strokeStyle = "rgba(130, 236, 255, 0.65)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 17 + boostTimer * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(photonX, photonY, 7.5 + boostTimer * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffd470";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(photonX, photonY, 10.5 + boostTimer * 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawShockwaves(ctx, rings) {
      ctx.save();
      for (const r of rings) {
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawParticles(ctx, particles) {
      ctx.save();
      for (const p of particles) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawFloatingCues(ctx, cues) {
      ctx.save();
      ctx.textAlign = "center";
      for (const c of cues) {
        const a = Math.min(1, c.life / c.maxLife * 1.6);
        ctx.globalAlpha = Math.max(0, a);
        ctx.font = '700 18px "Chakra Petch", sans-serif';
        ctx.fillStyle = "#060a1e";
        ctx.fillText(c.text, c.x + 1.5, c.y + 1.5);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        if (c.subtext) {
          ctx.font = '700 12px "Space Mono", monospace';
          ctx.fillStyle = "#d9e6ff";
          ctx.fillText(c.subtext, c.x, c.y + 17);
        }
      }
      ctx.restore();
    }
    drawBoostLines(ctx, w, h, boostTimer, time) {
      ctx.save();
      ctx.strokeStyle = `rgba(116, 224, 255, ${(boostTimer * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const y = (i * 137 + time * 20) % h;
        const x = w - (time * 900 + i * 240) % (w + 220);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 95, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  // src/game.ts
  var DEFAULT_SAVE = {
    bestScore: 0,
    completedRuns: 0
  };
  var BASE_PROGRESS_PER_SEC = 1 / 58;
  var RESONANCE_WINDOW_PX = 66;
  var PERFECT_WINDOW_PX = 28;
  var BOOST_COOLDOWN_SEC = 0.28;
  var PhotonHorizonGame = class {
    canvas;
    ctx;
    renderer;
    audio;
    ui;
    screen = "title";
    tutorialStep = 0;
    // 1 = intro, 2 = practice boost
    progress = 0;
    // 0 -> 1 (380k yr -> 13.8 Gyr / 46.5 Gly)
    score = 0;
    streak = 0;
    bestStreak = 0;
    wavesBoosted = 0;
    wavesTotal = 0;
    paused = false;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    scrollDistance = 0;
    boostTimer = 0;
    dragTimer = 0;
    boostCooldown = 0;
    slowMoFactor = 1;
    pendingMilestone = null;
    activeMilestone = null;
    shownMilestones = /* @__PURE__ */ new Set();
    modalGuardTimer = 0;
    waves = [];
    nextWaveId = 1;
    waveSpawnTimer = 2;
    shockwaves = [];
    particles = [];
    cues = [];
    markers = [];
    saveData = { ...DEFAULT_SAVE };
    isCoarsePointer = false;
    lastGamepadPressed = false;
    constructor(canvas, ui) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.ui = ui;
      this.renderer = new CosmicRenderer();
      this.audio = new CosmicAudio();
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.buildMarkers();
      this.buildProgressMilestoneDots();
      this.updateControlCopy();
      this.resize();
      void this.hydrateSave();
      void this.audio.preload();
      this.syncOverlays();
    }
    async hydrateSave() {
      try {
        const loaded = await loadState("photon_horizon_save", DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.saveData = {
            bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
            completedRuns: Number.isFinite(loaded.completedRuns) ? loaded.completedRuns : 0
          };
        }
      } catch {
        this.saveData = { ...DEFAULT_SAVE };
      }
      this.updateTitleBestScore();
      this.syncMuteIcon();
    }
    updateTitleBestScore() {
      if (this.saveData.bestScore > 0) {
        this.ui.titleBestScore.textContent = `Best Score: ${this.saveData.bestScore.toLocaleString()}`;
        this.ui.titleBestScore.classList.remove("hidden");
      } else {
        this.ui.titleBestScore.classList.add("hidden");
      }
    }
    buildMarkers() {
      const epochLabels = {
        0: "Big Bang Afterglow",
        2: "Early Galaxies",
        4: "Cosmic Noon",
        6: "Galaxy Clusters",
        8: "Milky Way Disk",
        10: "Solar System",
        12: "Dark Energy Era"
      };
      this.markers = [];
      for (let gyr = 0; gyr <= 13; gyr += 1) {
        this.markers.push({
          p: gyr / TOTAL_LIGHT_TRAVEL_GYR,
          gyr,
          label: epochLabels[gyr]
        });
      }
    }
    buildProgressMilestoneDots() {
      this.ui.hudProgressMarkers.innerHTML = "";
      for (const ms of MILESTONES) {
        const dot = document.createElement("div");
        dot.className = "progress-dot";
        dot.dataset.msId = ms.id;
        dot.style.left = `${(ms.triggerProgress * 100).toFixed(1)}%`;
        this.ui.hudProgressMarkers.appendChild(dot);
      }
    }
    updateControlCopy() {
      if (this.isCoarsePointer) {
        this.ui.boostHintText.textContent = "TAP anywhere to Boost on Wave";
        this.ui.titleControlNote.textContent = "Tap START JOURNEY to begin";
      } else {
        this.ui.boostHintText.textContent = "SPACE / CLICK \u2014 Boost on Wave";
        this.ui.titleControlNote.textContent = "Press SPACE, Click, or Tap to begin";
      }
    }
    get photonX() {
      const ratio = this.width < 520 ? 0.36 : 0.42;
      return Math.round(this.width * ratio);
    }
    get photonY() {
      return Math.round(this.height * 0.49);
    }
    resize() {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      this.width = Math.max(320, Math.round(rect?.width ?? window.innerWidth));
      this.height = Math.max(240, Math.round(rect?.height ?? window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    startNewRun() {
      this.audio.unlockAndStartBgm();
      this.progress = 0;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.wavesBoosted = 0;
      this.wavesTotal = 0;
      this.boostTimer = 0;
      this.dragTimer = 0;
      this.boostCooldown = 0;
      this.slowMoFactor = 1;
      this.pendingMilestone = null;
      this.activeMilestone = null;
      this.shownMilestones.clear();
      this.waves = [];
      this.shockwaves = [];
      this.particles = [];
      this.cues = [];
      this.waveSpawnTimer = 1.6;
      this.paused = false;
      this.screen = "tutorial";
      this.tutorialStep = 1;
      this.modalGuardTimer = 0.25;
      this.updateTutorialUI();
      this.syncOverlays();
      this.updateHud();
      this.audio.playPopup();
    }
    advanceTutorial() {
      if (this.screen !== "tutorial") return;
      this.audio.unlockAndStartBgm();
      if (this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.waves = [];
        this.spawnTutorialWave();
        this.updateTutorialUI();
        this.audio.playPopup();
      } else {
        this.finishTutorial();
      }
    }
    skipTutorial() {
      if (this.screen !== "tutorial") return;
      this.audio.unlockAndStartBgm();
      this.finishTutorial();
    }
    finishTutorial() {
      this.screen = "playing";
      this.tutorialStep = 0;
      this.waves = [];
      this.waveSpawnTimer = 1.5;
      this.syncOverlays();
      this.updateHud();
    }
    spawnTutorialWave() {
      this.waves.push({
        id: this.nextWaveId++,
        relX: Math.min(this.width * 0.48, 360),
        speed: 135,
        amplitude: 16,
        intensity: 1,
        state: "approaching",
        isTutorial: true
      });
    }
    updateTutorialUI() {
      if (this.tutorialStep === 1) {
        this.ui.tutorialStepBadge.textContent = "TUTORIAL 1 / 2";
        this.ui.tutorialTitle.textContent = "Ride the Ancient CMB Photon";
        this.ui.tutorialBody.textContent = "You are riding a beam of light emitted 380,000 years after the Big Bang. As you fly forward, watch the vertical gridlines behind you stretch apart\u2014that is space expanding!";
        this.ui.tutorialPrompt.textContent = "Goal: Reach Earth today at 13.8 Gyr (46.5 Gly)";
        this.ui.btnTutorialNext.textContent = "NEXT: TRY A BOOST";
        this.ui.btnTutorialNext.classList.remove("hidden");
      } else {
        this.ui.tutorialStepBadge.textContent = "TUTORIAL 2 / 2";
        this.ui.tutorialTitle.textContent = "Boost Through Cosmic Density Waves";
        this.ui.tutorialBody.textContent = "A glowing Cosmic Density Wave is approaching! Wait until its ring turns gold near your photon, then trigger a boost to surf through with an indigo shockwave.";
        this.ui.tutorialPrompt.textContent = this.isCoarsePointer ? "TAP anywhere when the ring glows GOLD!" : "Press SPACE or CLICK when the ring glows GOLD!";
        this.ui.btnTutorialNext.classList.add("hidden");
      }
    }
    triggerBoost() {
      this.audio.unlockAndStartBgm();
      if (this.screen === "title") {
        this.startNewRun();
        return;
      }
      if (this.screen === "milestone") {
        if (this.modalGuardTimer <= 0) {
          this.dismissMilestone();
        }
        return;
      }
      if (this.screen === "summary") {
        if (this.modalGuardTimer <= 0) {
          this.startNewRun();
        }
        return;
      }
      if (this.screen === "tutorial" && this.tutorialStep === 1) {
        if (this.modalGuardTimer <= 0) {
          this.advanceTutorial();
        }
        return;
      }
      if (this.boostCooldown > 0) return;
      this.boostCooldown = BOOST_COOLDOWN_SEC;
      this.ui.btnBoost.classList.add("active-pulse");
      window.setTimeout(() => this.ui.btnBoost.classList.remove("active-pulse"), 140);
      let bestWave = null;
      let bestDist = Infinity;
      for (const wave of this.waves) {
        if (wave.state !== "approaching") continue;
        const dist = Math.abs(wave.relX);
        if (dist <= RESONANCE_WINDOW_PX && dist < bestDist) {
          bestDist = dist;
          bestWave = wave;
        }
      }
      if (bestWave) {
        bestWave.state = "boosted";
        const isPerfect = bestDist <= PERFECT_WINDOW_PX;
        this.boostTimer = isPerfect ? 0.72 : 0.52;
        this.dragTimer = 0;
        if (bestWave.isTutorial) {
          this.spawnIndigoShockwave(true);
          this.spawnBurstParticles(22, "#57e8ff", "#ffd470");
          this.audio.playBoostChime(2);
          this.addCue(this.photonX, this.photonY - 46, "RESONANCE BOOST!", "Journey Starting...", "#57e8ff");
          this.finishTutorial();
          return;
        }
        this.wavesBoosted += 1;
        this.wavesTotal += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const mult = Math.min(4, 1 + Math.floor(this.streak / 3));
        const pts = (isPerfect ? 250 : 150) * mult;
        this.score += pts;
        this.spawnIndigoShockwave(isPerfect);
        this.spawnBurstParticles(isPerfect ? 24 : 16, "#7a6dff", "#57e8ff");
        this.audio.playBoostChime(this.streak);
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          try {
            navigator.vibrate(isPerfect ? 18 : 10);
          } catch {
          }
        }
        this.addCue(
          this.photonX,
          this.photonY - 44,
          isPerfect ? `PERFECT! +${pts}` : `GREAT! +${pts}`,
          this.streak >= 2 ? `RESONANCE \xD7${this.streak}` : void 0,
          isPerfect ? "#ffd470" : "#57e8ff"
        );
        this.updateHud();
      } else {
        this.boostTimer = Math.max(this.boostTimer, 0.22);
        this.audio.playWhoosh();
        this.shockwaves.push({
          x: this.photonX,
          y: this.photonY,
          radius: 14,
          maxRadius: 56,
          alpha: 0.45,
          color: "rgba(130, 152, 255, 0.75)",
          lineWidth: 2
        });
      }
    }
    spawnIndigoShockwave(isPerfect) {
      this.shockwaves.push({
        x: this.photonX,
        y: this.photonY,
        radius: 16,
        maxRadius: isPerfect ? 185 : 140,
        alpha: 0.95,
        color: "#6b5cff",
        lineWidth: isPerfect ? 5.5 : 4
      });
      this.shockwaves.push({
        x: this.photonX,
        y: this.photonY,
        radius: 10,
        maxRadius: isPerfect ? 135 : 98,
        alpha: 0.9,
        color: isPerfect ? "#ffd470" : "#57e8ff",
        lineWidth: 2.5
      });
    }
    spawnBurstParticles(count, c1, c2) {
      for (let i = 0; i < count; i++) {
        const ang = i / count * Math.PI * 2 + Math.random() * 0.4;
        const spd = 70 + Math.random() * 190;
        this.particles.push({
          x: this.photonX,
          y: this.photonY,
          vx: Math.cos(ang) * spd - 35,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 2 + Math.random() * 2.8,
          color: i % 2 === 0 ? c1 : c2
        });
      }
    }
    addCue(x, y, text, subtext, color) {
      this.cues.push({
        x,
        y,
        vy: -42,
        text,
        subtext,
        color,
        life: 1.05,
        maxLife: 1.05
      });
    }
    openMilestone(ms) {
      this.activeMilestone = ms;
      this.pendingMilestone = null;
      this.shownMilestones.add(ms.id);
      this.screen = "milestone";
      this.modalGuardTimer = 0.4;
      const cosmo = computeCosmology(this.progress);
      this.ui.milestoneBadge.textContent = ms.badge;
      this.ui.milestoneTimeTag.textContent = `${cosmo.lightTravelGyr.toFixed(1)} Gyr \u2022 ${cosmo.comovingGly.toFixed(1)} Gly`;
      this.ui.milestoneTitle.textContent = ms.title;
      this.ui.milestoneBody.textContent = ms.body;
      this.ui.milestoneRealworld.textContent = ms.realWorld;
      const maxBar = Math.max(12, cosmo.comovingGly * 1.05);
      this.ui.msBarLight.style.width = `${Math.max(6, cosmo.lightTravelGyr / maxBar * 100).toFixed(1)}%`;
      this.ui.msBarComoving.style.width = `${Math.max(12, cosmo.comovingGly / maxBar * 100).toFixed(1)}%`;
      this.ui.msValLight.textContent = `${cosmo.lightTravelGyr.toFixed(1)} Gly`;
      this.ui.msValComoving.textContent = `${cosmo.comovingGly.toFixed(1)} Gly`;
      this.audio.playPopup();
      this.syncOverlays();
    }
    dismissMilestone() {
      if (this.screen !== "milestone") return;
      this.activeMilestone = null;
      this.slowMoFactor = 1;
      this.screen = "playing";
      for (const w of this.waves) {
        if (w.state === "approaching" && w.relX > -40 && w.relX < 180) {
          w.relX = 220;
        }
      }
      this.syncOverlays();
    }
    completeJourney() {
      this.progress = 1;
      this.screen = "summary";
      this.modalGuardTimer = 0.45;
      this.slowMoFactor = 1;
      this.score += 500;
      const isNewBest = this.score > this.saveData.bestScore;
      if (isNewBest) {
        this.saveData.bestScore = this.score;
      }
      this.saveData.completedRuns += 1;
      void saveState("photon_horizon_save", this.saveData).catch(() => {
      });
      this.ui.sumScore.textContent = this.score.toLocaleString();
      this.ui.sumWaves.textContent = `${this.wavesBoosted} / ${Math.max(this.wavesTotal, this.wavesBoosted)}`;
      this.ui.sumStreak.textContent = `${this.bestStreak}`;
      this.ui.sumBest.textContent = this.saveData.bestScore.toLocaleString();
      this.spawnIndigoShockwave(true);
      this.spawnBurstParticles(32, "#ffd470", "#57e8ff");
      this.audio.playVictory();
      this.updateHud();
      this.updateTitleBestScore();
      this.syncOverlays();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      this.syncMuteIcon();
      return muted;
    }
    syncMuteIcon() {
      this.ui.muteIcon.textContent = this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
    }
    isMuted() {
      return this.audio.isMuted();
    }
    syncOverlays() {
      this.ui.titleOverlay.classList.toggle("hidden", this.screen !== "title");
      this.ui.hud.classList.toggle("hidden", this.screen === "title");
      this.ui.tutorialOverlay.classList.toggle("hidden", this.screen !== "tutorial");
      this.ui.milestoneOverlay.classList.toggle("hidden", this.screen !== "milestone");
      this.ui.summaryOverlay.classList.toggle("hidden", this.screen !== "summary");
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      this.pollGamepad();
      if (this.modalGuardTimer > 0) {
        this.modalGuardTimer = Math.max(0, this.modalGuardTimer - clampedDt);
      }
      if (this.boostCooldown > 0) {
        this.boostCooldown = Math.max(0, this.boostCooldown - clampedDt);
      }
      this.time += clampedDt;
      this.updateVisualEffects(clampedDt);
      if (this.screen === "title") {
        this.scrollDistance += 70 * clampedDt;
        this.progress = (Math.sin(this.time * 0.16) * 0.5 + 0.5) * 0.65;
        return;
      }
      if (this.screen === "milestone" || this.screen === "summary") {
        return;
      }
      if (this.screen === "tutorial") {
        this.scrollDistance += 110 * clampedDt;
        if (this.tutorialStep === 1) {
          this.progress = Math.min(0.055, this.progress + 8e-3 * clampedDt);
        } else if (this.tutorialStep === 2) {
          this.progress = Math.min(0.08, this.progress + 4e-3 * clampedDt);
          this.updateWaves(clampedDt, true);
          if (this.waves.length === 0) {
            this.spawnTutorialWave();
          }
        }
        this.updateHud();
        return;
      }
      if (this.pendingMilestone) {
        this.slowMoFactor = Math.max(0.08, this.slowMoFactor - clampedDt * 2.2);
        if (this.slowMoFactor <= 0.1) {
          this.openMilestone(this.pendingMilestone);
          return;
        }
      } else {
        this.slowMoFactor = Math.min(1, this.slowMoFactor + clampedDt * 3);
      }
      const simDt = clampedDt * this.slowMoFactor;
      if (this.boostTimer > 0) {
        this.boostTimer = Math.max(0, this.boostTimer - simDt);
      }
      if (this.dragTimer > 0) {
        this.dragTimer = Math.max(0, this.dragTimer - simDt);
      }
      const speedMult = 1 + (this.boostTimer > 0 ? 0.55 : 0) - (this.dragTimer > 0 ? 0.35 : 0);
      this.scrollDistance += 210 * speedMult * simDt;
      this.progress = Math.min(1, this.progress + BASE_PROGRESS_PER_SEC * speedMult * simDt);
      if (!this.pendingMilestone) {
        for (const ms of MILESTONES) {
          if (!this.shownMilestones.has(ms.id) && this.progress >= ms.triggerProgress) {
            this.pendingMilestone = ms;
            break;
          }
        }
      }
      if (!this.pendingMilestone && this.progress < 0.96) {
        this.waveSpawnTimer -= simDt;
        if (this.waveSpawnTimer <= 0) {
          this.spawnDensityWave();
          this.waveSpawnTimer = 2.35 + Math.random() * 0.75;
        }
      }
      this.updateWaves(simDt, false);
      if (this.progress >= 1) {
        this.completeJourney();
        return;
      }
      this.updateHud();
    }
    spawnDensityWave() {
      const speed = 215 + this.progress * 75 + Math.random() * 25;
      this.waves.push({
        id: this.nextWaveId++,
        relX: this.width - this.photonX + 90,
        speed,
        amplitude: 16 + Math.random() * 8,
        intensity: 0.85 + Math.random() * 0.3,
        state: "approaching"
      });
    }
    updateWaves(dt, isTutorial) {
      const speedBoost = this.boostTimer > 0 ? 1.25 : 1;
      for (const wave of this.waves) {
        wave.relX -= wave.speed * speedBoost * dt;
        if (wave.state === "approaching" && wave.relX < -RESONANCE_WINDOW_PX) {
          wave.state = "missed";
          if (isTutorial) {
            this.addCue(this.photonX, this.photonY - 40, "Try Again!", "Boost when the ring glows gold", "#ffd470");
          } else {
            this.wavesTotal += 1;
            this.streak = 0;
            this.dragTimer = 0.75;
            this.audio.playDrag();
            this.addCue(this.photonX, this.photonY - 40, "GRAVITY DRAG", "Boost on the gold ring", "#ffab70");
          }
        }
      }
      this.waves = this.waves.filter((w) => w.relX > -this.photonX - 120);
    }
    updateVisualEffects(dt) {
      for (const r of this.shockwaves) {
        const grow = (r.maxRadius - r.radius) * Math.min(1, dt * 6.5) + 120 * dt;
        r.radius += grow;
        r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
      }
      this.shockwaves = this.shockwaves.filter((r) => r.alpha > 0.02);
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
      }
      this.particles = this.particles.filter((p) => p.life > 0);
      for (const c of this.cues) {
        c.y += c.vy * dt;
        c.life -= dt;
      }
      this.cues = this.cues.filter((c) => c.life > 0);
    }
    updateHud() {
      const cosmo = computeCosmology(this.progress);
      this.ui.hudLightTime.textContent = `${cosmo.lightTravelGyr.toFixed(2)} Gyr`;
      this.ui.hudLightDist.textContent = `${cosmo.lightTravelGyr.toFixed(1)} Gly flown`;
      this.ui.hudComoving.textContent = `${cosmo.comovingGly.toFixed(1)} Gly`;
      this.ui.hudStretch.textContent = `${cosmo.stretchRatio.toFixed(2)}\xD7`;
      this.ui.hudEpoch.textContent = cosmo.epochName;
      this.ui.hudScore.textContent = this.score.toLocaleString();
      if (this.streak >= 2) {
        this.ui.hudStreak.textContent = `\xD7${this.streak}`;
        this.ui.hudStreak.classList.remove("hidden");
      } else {
        this.ui.hudStreak.classList.add("hidden");
      }
      const pct = Math.round(this.progress * 100);
      this.ui.hudProgressPct.textContent = `${pct}%`;
      this.ui.hudProgressFill.style.width = `${(this.progress * 100).toFixed(1)}%`;
      const dots = this.ui.hudProgressMarkers.querySelectorAll(".progress-dot");
      dots.forEach((dot) => {
        const id = dot.dataset.msId;
        if (id && this.shownMilestones.has(id)) {
          dot.classList.add("passed");
        } else {
          dot.classList.remove("passed");
        }
      });
    }
    pollGamepad() {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      let pressed = false;
      for (const pad of pads) {
        if (!pad) continue;
        if (pad.buttons[0]?.pressed || pad.buttons[1]?.pressed || pad.buttons[7]?.pressed) {
          pressed = true;
          break;
        }
      }
      if (pressed && !this.lastGamepadPressed) {
        this.triggerBoost();
      }
      this.lastGamepadPressed = pressed;
    }
    render() {
      this.renderer.render(this.ctx, {
        width: this.width,
        height: this.height,
        time: this.time,
        progress: this.progress,
        photonX: this.photonX,
        photonY: this.photonY,
        boostTimer: this.boostTimer,
        dragTimer: this.dragTimer,
        slowMoFactor: this.slowMoFactor,
        scrollDistance: this.scrollDistance,
        resonanceWindow: RESONANCE_WINDOW_PX,
        waves: this.waves,
        shockwaves: this.shockwaves,
        particles: this.particles,
        cues: this.cues,
        markers: this.markers,
        isTitle: this.screen === "title"
      });
    }
    sim(seconds) {
      const dt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / dt));
      for (let i = 0; i < steps; i++) {
        this.step(dt);
      }
      this.render();
    }
    setProgressForTest(p) {
      this.progress = Math.max(0, Math.min(1, p));
      if (this.progress >= 1) {
        this.completeJourney();
      } else {
        this.updateHud();
      }
      this.render();
    }
    getPublicState() {
      const cosmo = computeCosmology(this.progress);
      const contractScreen = this.screen === "title" ? "title" : this.screen === "summary" ? "gameover" : "playing";
      return {
        screen: contractScreen,
        phase: this.screen,
        score: this.score,
        lives: 1,
        player: {
          x: this.photonX,
          y: this.photonY,
          progress: Number(this.progress.toFixed(4)),
          speed: this.boostTimer > 0 ? 1.55 : this.dragTimer > 0 ? 0.65 : 1,
          boostTimer: Number(this.boostTimer.toFixed(3))
        },
        lightTravelGyr: Number(cosmo.lightTravelGyr.toFixed(2)),
        comovingGly: Number(cosmo.comovingGly.toFixed(2)),
        stretchRatio: Number(cosmo.stretchRatio.toFixed(2)),
        streak: this.streak,
        wavesBoosted: this.wavesBoosted,
        wavesTotal: this.wavesTotal,
        tutorialStep: this.tutorialStep,
        activeMilestoneId: this.activeMilestone?.id ?? null,
        muted: this.audio.isMuted()
      };
    }
  };

  // src/main.ts
  function getEl(id) {
    const el = document.getElementById(id);
    if (!el) {
      throw new Error(`Missing required DOM element #${id}`);
    }
    return el;
  }
  function collectUI() {
    return {
      hud: getEl("hud"),
      titleOverlay: getEl("title-overlay"),
      tutorialOverlay: getEl("tutorial-overlay"),
      milestoneOverlay: getEl("milestone-overlay"),
      summaryOverlay: getEl("summary-overlay"),
      hudLightTime: getEl("hud-light-time"),
      hudLightDist: getEl("hud-light-dist"),
      hudComoving: getEl("hud-comoving"),
      hudStretch: getEl("hud-stretch"),
      hudEpoch: getEl("hud-epoch"),
      hudScore: getEl("hud-score"),
      hudStreak: getEl("hud-streak"),
      hudProgressPct: getEl("hud-progress-pct"),
      hudProgressFill: getEl("hud-progress-fill"),
      hudProgressMarkers: getEl("hud-progress-markers"),
      boostHintText: getEl("boost-hint-text"),
      btnBoost: getEl("btn-boost"),
      muteIcon: getEl("mute-icon"),
      titleControlNote: getEl("title-control-note"),
      titleBestScore: getEl("title-best-score"),
      tutorialStepBadge: getEl("tutorial-step-badge"),
      tutorialTitle: getEl("tutorial-title"),
      tutorialBody: getEl("tutorial-body"),
      tutorialPrompt: getEl("tutorial-prompt"),
      btnTutorialNext: getEl("btn-tutorial-next"),
      milestoneBadge: getEl("milestone-badge"),
      milestoneTimeTag: getEl("milestone-time-tag"),
      milestoneTitle: getEl("milestone-title"),
      milestoneBody: getEl("milestone-body"),
      msBarLight: getEl("ms-bar-light"),
      msValLight: getEl("ms-val-light"),
      msBarComoving: getEl("ms-bar-comoving"),
      msValComoving: getEl("ms-val-comoving"),
      milestoneRealworld: getEl("milestone-realworld"),
      sumScore: getEl("sum-score"),
      sumWaves: getEl("sum-waves"),
      sumStreak: getEl("sum-streak"),
      sumBest: getEl("sum-best")
    };
  }
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const canvas = getEl("game-canvas");
    const ui = collectUI();
    const game = new PhotonHorizonGame(canvas, ui);
    getEl("btn-start").addEventListener("click", (e) => {
      e.stopPropagation();
      game.startNewRun();
    });
    getEl("btn-tutorial-next").addEventListener("click", (e) => {
      e.stopPropagation();
      game.advanceTutorial();
    });
    getEl("btn-skip-tutorial").addEventListener("click", (e) => {
      e.stopPropagation();
      game.skipTutorial();
    });
    getEl("btn-milestone-continue").addEventListener("click", (e) => {
      e.stopPropagation();
      game.dismissMilestone();
    });
    getEl("btn-play-again").addEventListener("click", (e) => {
      e.stopPropagation();
      game.startNewRun();
    });
    getEl("btn-mute").addEventListener("click", (e) => {
      e.stopPropagation();
      game.toggleMute();
    });
    ui.btnBoost.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      game.triggerBoost();
    });
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (game.screen === "playing" || game.screen === "tutorial" && game.tutorialStep === 2) {
        game.triggerBoost();
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Enter") {
        e.preventDefault();
        game.triggerBoost();
      } else if (e.code === "KeyM") {
        e.preventDefault();
        game.toggleMute();
      }
    });
    window.addEventListener("resize", () => {
      game.resize();
    });
    window.game = {
      get state() {
        return game.getPublicState();
      },
      sim(seconds) {
        game.sim(seconds);
      },
      pause() {
        game.paused = true;
      },
      resume() {
        game.paused = false;
      },
      triggerBoost() {
        game.triggerBoost();
      },
      skipTutorial() {
        game.skipTutorial();
      },
      dismissMilestone() {
        game.dismissMilestone();
      },
      setProgressForTest(p) {
        game.setProgressForTest(p);
      }
    };
    let lastTs = performance.now();
    const loop = (ts) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1e3));
      lastTs = ts;
      game.step(dt);
      game.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void boot());
  } else {
    void boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29zbW9sb2d5LnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvZ2FtZS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9jb3NtaWNfYmdtLm1wMycsXG4gIGNoaW1lXzE6ICdhc3NldHMvYXVkaW8vY2hpbWVfMS53YXYnLFxuICBjaGltZV8yOiAnYXNzZXRzL2F1ZGlvL2NoaW1lXzIud2F2JyxcbiAgY2hpbWVfMzogJ2Fzc2V0cy9hdWRpby9jaGltZV8zLndhdicsXG4gIGNoaW1lXzQ6ICdhc3NldHMvYXVkaW8vY2hpbWVfNC53YXYnLFxuICBjaGltZV81OiAnYXNzZXRzL2F1ZGlvL2NoaW1lXzUud2F2JyxcbiAgd2hvb3NoOiAnYXNzZXRzL2F1ZGlvL3dob29zaC53YXYnLFxuICBkcmFnOiAnYXNzZXRzL2F1ZGlvL2RyYWcud2F2JyxcbiAgcG9wdXA6ICdhc3NldHMvYXVkaW8vcG9wdXAud2F2JyxcbiAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby92aWN0b3J5LndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgQ29zbWljQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncGhvdG9uX2hvcml6b25fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZChUUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHByZWxvYWQgZmFpbHVyZXMgaW4gaGVhZGxlc3Mvb2ZmbGluZSBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdm9pZCB0aGlzLnByZWxvYWQoKS50aGVuKCgpID0+IHRoaXMuc3RhcnRCZ21JZk5lZWRlZCgpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGFydEJnbUlmTmVlZGVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGFydEJnbUlmTmVlZGVkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmJnbVN0YXJ0ZWQpIHJldHVybjtcbiAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDkwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Qm9vc3RDaGltZShzdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IE1hdGgubWluKDUsIE1hdGgubWF4KDEsICgoc3RyZWFrIC0gMSkgJSA1KSArIDEpKTtcbiAgICBjb25zdCByYXRlID0gc3RyZWFrID4gNSA/IDEuMDYgOiAxLjA7XG4gICAgdGhpcy5tZ3IucGxheVNmeChgY2hpbWVfJHtpZHh9YCwgeyB2b2x1bWU6IDAuNzgsIHJhdGUsIGppdHRlcjogMC4wMTUgfSk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnd2hvb3NoJywgeyB2b2x1bWU6IDAuNDIsIHJhdGU6IDEuMDggfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVdob29zaCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd3aG9vc2gnLCB7IHZvbHVtZTogMC40LCByYXRlOiAwLjk2LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURyYWcoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnZHJhZycsIHsgdm9sdW1lOiAwLjUyLCByYXRlOiAwLjk4IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdwb3B1cCcsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlWaWN0b3J5KCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3ZpY3RvcnknLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29zbW9sb2d5TWV0cmljcywgTWlsZXN0b25lRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUT1RBTF9MSUdIVF9UUkFWRUxfR1lSID0gMTMuODtcbmV4cG9ydCBjb25zdCBUT1RBTF9DT01PVklOR19HTFkgPSA0Ni41O1xuZXhwb3J0IGNvbnN0IE9CU0VSVkFCTEVfRElBTUVURVJfR0xZID0gOTMuMDtcbmV4cG9ydCBjb25zdCBDTUJfRU1JU1NJT05fR1lSID0gMC4wMDAzODsgLy8gMzgwLDAwMCB5ZWFycyBhZnRlciBCaWcgQmFuZ1xuXG4vKipcbiAqIENvbXB1dGVzIGFjY2Vzc2libGUsIHBoeXNpY2FsbHkgZ3JvdW5kZWQgY29zbW9sb2dpY2FsIG1ldHJpY3MgZm9yIGpvdXJuZXkgcHJvZ3Jlc3MgcCBpbiBbMCwgMV0uXG4gKiAtIExpZ2h0LVRyYXZlbCBUaW1lIGdyb3dzIGxpbmVhcmx5IGZyb20gMC4wMDAzOCBHeXIgKDM4MGsgeXIpIHRvIDEzLjgwIEd5ci5cbiAqIC0gQ29tb3ZpbmcgRGlzdGFuY2UgZ3Jvd3Mgc21vb3RobHkgZnJvbSAwLjAgR2x5IHRvIDQ2LjUgR2x5LCByZWZsZWN0aW5nIHJhcGlkIGVhcmx5XG4gKiAgIGV4cGFuc2lvbiBhbmQgbGF0ZS10aW1lIGRhcmstZW5lcmd5IGFjY2VsZXJhdGlvbiBzbyB0aGUgc3RyZXRjaCByYXRpbyByZWFjaGVzIDMuMzd4LlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUNvc21vbG9neShwcm9ncmVzczogbnVtYmVyKTogQ29zbW9sb2d5TWV0cmljcyB7XG4gIGNvbnN0IHAgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBwcm9ncmVzcykpO1xuICBjb25zdCBsaWdodFRyYXZlbEd5ciA9IENNQl9FTUlTU0lPTl9HWVIgKyBwICogKFRPVEFMX0xJR0hUX1RSQVZFTF9HWVIgLSBDTUJfRU1JU1NJT05fR1lSKTtcblxuICAvLyBTbW9vdGggbW9ub3RvbmljYWxseSBpbmNyZWFzaW5nIHN0cmV0Y2ggcmF0aW86IDEuMDB4IGF0IGVtaXNzaW9uIC0+IDMuMzd4IGF0IFRvZGF5ICg0Ni41IC8gMTMuOClcbiAgY29uc3QgdGFyZ2V0RmluYWxSYXRpbyA9IFRPVEFMX0NPTU9WSU5HX0dMWSAvIFRPVEFMX0xJR0hUX1RSQVZFTF9HWVI7IC8vIH4zLjM2OTZcbiAgY29uc3Qgc3RyZXRjaFJhdGlvID0gMS4wICsgKHRhcmdldEZpbmFsUmF0aW8gLSAxLjApICogTWF0aC5wb3cocCwgMC43OCk7XG4gIGNvbnN0IGNvbW92aW5nR2x5ID0gcCA8PSAwLjAwMDEgPyAwIDogbGlnaHRUcmF2ZWxHeXIgKiBzdHJldGNoUmF0aW87XG5cbiAgLy8gQ29zbWljIHNjYWxlIGZhY3RvciBhKHQpIGZyb20gfjAuMDAwOSAoej0xMDkwKSB0byAxLjAwIChUb2RheSlcbiAgY29uc3Qgc2NhbGVGYWN0b3IgPSAwLjAwMDkgKyAwLjk5OTEgKiBNYXRoLnBvdyhwLCAxLjI1KTtcblxuICByZXR1cm4ge1xuICAgIHByb2dyZXNzOiBwLFxuICAgIGxpZ2h0VHJhdmVsR3lyLFxuICAgIGNvbW92aW5nR2x5LFxuICAgIHN0cmV0Y2hSYXRpbyxcbiAgICBzY2FsZUZhY3RvcixcbiAgICBlcG9jaE5hbWU6IGdldEVwb2NoTmFtZShsaWdodFRyYXZlbEd5ciksXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRFcG9jaE5hbWUoZ3lyOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoZ3lyIDwgMC4zNSkgcmV0dXJuICdDTUIgRW1pc3Npb24gKDM4MGsgeXIpJztcbiAgaWYgKGd5ciA8IDEuMikgcmV0dXJuICdGaXJzdCBTdGFycyBJZ25pdGUnO1xuICBpZiAoZ3lyIDwgMy40KSByZXR1cm4gJ0Vhcmx5IEdhbGF4aWVzIEZvcm0nO1xuICBpZiAoZ3lyIDwgNi4yKSByZXR1cm4gJ0Nvc21pYyBOb29uJztcbiAgaWYgKGd5ciA8IDkuMSkgcmV0dXJuICdNaWxreSBXYXkgRGlzayBHcm93cyc7XG4gIGlmIChneXIgPCAxMi4wKSByZXR1cm4gJ1NvbGFyIFN5c3RlbSBGb3Jtcyc7XG4gIGlmIChneXIgPCAxMy43NSkgcmV0dXJuICdBcHByb2FjaGluZyBFYXJ0aCc7XG4gIHJldHVybiAnVG9kYXkgXHUyMDE0IEVhcnRoIFRlbGVzY29wZXMnO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIHRoZSBzdHJldGNoZWQgdmlzdWFsIHNwYWNpbmcgbXVsdGlwbGllciBmb3IgYSBncmlkIHNlZ21lbnQgbGFpZCBkb3duIGF0IHByb2dyZXNzIHAwXG4gKiB3aGVuIHRoZSB1bml2ZXJzZSBoYXMgbm93IHJlYWNoZWQgY3VycmVudCBwcm9ncmVzcyBwTm93LlxuICogRWFybGllciBzZWdtZW50cyBzdHJldGNoIGRyYW1hdGljYWxseSBtb3JlIHRoYW4gZnJlc2hseSBwYXNzZWQgc2VnbWVudHMhXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZWdtZW50U3RyZXRjaEZhY3RvcihwMDogbnVtYmVyLCBwTm93OiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAocE5vdyA8PSBwMCkgcmV0dXJuIDEuMDtcbiAgY29uc3QgZWxhcHNlZCA9IHBOb3cgLSBwMDtcbiAgLy8gRWFybGllciBlcG9jaHMgKHNtYWxsZXIgcDApIGV4cGVyaWVuY2UgbW9yZSBjdW11bGF0aXZlIGNvc21pYyBleHBhbnNpb25cbiAgY29uc3QgZWFybHlXZWlnaHQgPSAxLjAgKyAoMS4wIC0gcDApICogMS45O1xuICByZXR1cm4gMS4wICsgZWxhcHNlZCAqIDIuMTUgKiBlYXJseVdlaWdodDtcbn1cblxuZXhwb3J0IGNvbnN0IE1JTEVTVE9ORVM6IE1pbGVzdG9uZURlZltdID0gW1xuICB7XG4gICAgaWQ6ICdsaWdodF92c19jb21vdmluZycsXG4gICAgdHJpZ2dlclByb2dyZXNzOiAwLjE2LFxuICAgIGJhZGdlOiAnQ09TTUlDIElOU0lHSFQgMSAvIDQnLFxuICAgIHRpdGxlOiAnTGlnaHQtVHJhdmVsIFRpbWUgdnMuIENvbW92aW5nIERpc3RhbmNlJyxcbiAgICBib2R5OiAnSW1hZ2luZSBhIHN0b3B3YXRjaCBzdHJhcHBlZCB0byB5b3VyIHBob3Rvblx1MjAxNHRoYXQgaXMgTGlnaHQtVHJhdmVsIFRpbWUuIE5vdyBpbWFnaW5lIGEgcnViYmVyIHRhcGUgbWVhc3VyZSBzdHJldGNoZWQgYWNyb3NzIHNwYWNlIGJlaGluZCB5b3VcdTIwMTR0aGF0IGlzIENvbW92aW5nIERpc3RhbmNlLiBCZWNhdXNlIHNwYWNlIGV4cGFuZHMgd2hpbGUgeW91IGZseSwgdGhlIHRhcGUgbWVhc3VyZSBncm93cyBtdWNoIGxvbmdlciB0aGFuIHlvdXIgc3RvcHdhdGNoIGRpc3RhbmNlIScsXG4gICAgcmVhbFdvcmxkOiAnQXN0cm9ub21lciBUb29sOiBDb3Ntb2xvZ2lzdHMgdXNlIHJlZHNoaWZ0IChob3cgbXVjaCBsaWdodCB3YXZlcyBnZXQgc3RyZXRjaGVkKSB0byBjYWxjdWxhdGUgYm90aCBob3cgbG9uZyBsaWdodCB0cmF2ZWxlZCBhbmQgaG93IGZhciBhd2F5IHRoZSBzb3VyY2UgaXMgdG9kYXkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncnViYmVyX3NoZWV0X3N0cmV0Y2gnLFxuICAgIHRyaWdnZXJQcm9ncmVzczogMC40MixcbiAgICBiYWRnZTogJ0NPU01JQyBJTlNJR0hUIDIgLyA0JyxcbiAgICB0aXRsZTogJ1NwYWNlIElzIFN0cmV0Y2hpbmcgQmVoaW5kIFlvdSEnLFxuICAgIGJvZHk6ICdMb29rIGF0IHRoZSB2ZXJ0aWNhbCBncmlkbGluZXMgYW5kIGRpc3RhbmNlIG1hcmtlcnMgYmVoaW5kIHlvdXIgcGhvdG9uLiBUaGV5IGFyZSBkcmlmdGluZyBmYXJ0aGVyIGFwYXJ0ISBOb3RoaW5nIGlzIHB1c2hpbmcgZ2FsYXhpZXMgdGhyb3VnaCBzcGFjZSBmYXN0ZXIgdGhhbiBsaWdodFx1MjAxNGluc3RlYWQsIHRoZSBmYWJyaWMgb2Ygc3BhY2UgaXRzZWxmIGlzIHN0cmV0Y2hpbmcgbGlrZSBhIGdpYW50IHJ1YmJlciBzaGVldC4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgTW9kZWw6IERyYXcgdHdvIGRvdHMgb24gYSBkZWZsYXRlZCBiYWxsb29uIGFuZCBibG93IGl0IHVwLiBUaGUgZG90cyBtb3ZlIGZhcnRoZXIgYXBhcnQgZXZlbiB0aG91Z2ggbmVpdGhlciBkb3Qgd2Fsa2VkIGFjcm9zcyB0aGUgcnViYmVyIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlbnNpdHlfd2F2ZXMnLFxuICAgIHRyaWdnZXJQcm9ncmVzczogMC42OCxcbiAgICBiYWRnZTogJ0NPU01JQyBJTlNJR0hUIDMgLyA0JyxcbiAgICB0aXRsZTogJ0Nvc21pYyBEZW5zaXR5IFdhdmVzOiBBIEdpYW50IFJ1bGVyJyxcbiAgICBib2R5OiAnVGhvc2UgZ2xvd2luZyByaXBwbGVzIHlvdSBhcmUgYm9vc3RpbmcgdGhyb3VnaCByZXByZXNlbnQgQ29zbWljIERlbnNpdHkgV2F2ZXNcdTIwMTRzb3VuZC1saWtlIGdyYXZpdHkgcmlwcGxlcyBmcm9tIHRoZSBlYXJseSB1bml2ZXJzZS4gVGhleSBsZWZ0IGEgcmVwZWF0aW5nIHBhdHRlcm4gaW4gd2hlcmUgZ2FsYXhpZXMgZm9ybWVkLCBnaXZpbmcgc2NpZW50aXN0cyBhIGNvc21pYyBzdGFuZGFyZCBydWxlciB0byBtZWFzdXJlIGhvdyBmYXN0IHNwYWNlIHN0cmV0Y2hlcy4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgQ29ubmVjdGlvbjogU2t5IHN1cnZleXMgbGlrZSBERVNJIGFuZCBQbGFuY2sgbWFwIG1pbGxpb25zIG9mIGdhbGF4aWVzIGFuZCB0aGUgQ29zbWljIE1pY3Jvd2F2ZSBCYWNrZ3JvdW5kIHRvIHRyYWNrIHRoZXNlIHJpcHBsZXMgYWNyb3NzIGJpbGxpb25zIG9mIGxpZ2h0LXllYXJzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hvcml6b25fNDZfNScsXG4gICAgdHJpZ2dlclByb2dyZXNzOiAwLjg5LFxuICAgIGJhZGdlOiAnQ09TTUlDIElOU0lHSFQgNCAvIDQnLFxuICAgIHRpdGxlOiAnQXBwcm9hY2hpbmcgdGhlIDQ2LjUgR2x5IEhvcml6b24nLFxuICAgIGJvZHk6ICdZb3UgYXJlIGFsbW9zdCBhdCBFYXJ0aCEgRXZlbiB0aG91Z2ggeW91ciBwaG90b24gb25seSB0cmF2ZWxlZCBmb3IgMTMuOCBiaWxsaW9uIHllYXJzLCB0aGUgZ2xvd2luZyBwbGFzbWEgdGhhdCByZWxlYXNlZCB5b3UgaGFzIGJlZW4gY2FycmllZCBieSBleHBhbmRpbmcgc3BhY2UgdG8gNDYuNSBiaWxsaW9uIGxpZ2h0LXllYXJzIGF3YXkuIExvb2tpbmcgaW4gZXZlcnkgZGlyZWN0aW9uIGdpdmVzIGEgOTMtYmlsbGlvbi1saWdodC15ZWFyIG9ic2VydmFibGUgdW5pdmVyc2UhJyxcbiAgICByZWFsV29ybGQ6ICdPYnNlcnZhdG9yeSBGYWN0OiBCZXlvbmQgNDYuNSBHbHkgbGllcyBldmVuIG1vcmUgb2YgdGhlIHdob2xlIHVuaXZlcnNlXHUyMDE0aXRzIGxpZ2h0IHNpbXBseSBoYXMgbm90IGhhZCBlbm91Z2ggdGltZSB0byByZWFjaCBvdXIgdGVsZXNjb3BlcyB5ZXQuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgY29tcHV0ZUNvc21vbG9neSwgc2VnbWVudFN0cmV0Y2hGYWN0b3IgfSBmcm9tICcuL2Nvc21vbG9neSc7XG5pbXBvcnQgdHlwZSB7XG4gIERlbnNpdHlXYXZlLFxuICBGbG9hdGluZ0N1ZSxcbiAgTWV0cmljTWFya2VyLFxuICBQYXJ0aWNsZSxcbiAgU2hvY2t3YXZlUmluZyxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmVuZGVyU3RhdGUge1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbiAgdGltZTogbnVtYmVyO1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBwaG90b25YOiBudW1iZXI7XG4gIHBob3Rvblk6IG51bWJlcjtcbiAgYm9vc3RUaW1lcjogbnVtYmVyO1xuICBkcmFnVGltZXI6IG51bWJlcjtcbiAgc2xvd01vRmFjdG9yOiBudW1iZXI7XG4gIHNjcm9sbERpc3RhbmNlOiBudW1iZXI7XG4gIHJlc29uYW5jZVdpbmRvdzogbnVtYmVyO1xuICB3YXZlczogRGVuc2l0eVdhdmVbXTtcbiAgc2hvY2t3YXZlczogU2hvY2t3YXZlUmluZ1tdO1xuICBwYXJ0aWNsZXM6IFBhcnRpY2xlW107XG4gIGN1ZXM6IEZsb2F0aW5nQ3VlW107XG4gIG1hcmtlcnM6IE1ldHJpY01hcmtlcltdO1xuICBpc1RpdGxlOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgU3RhciB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGh1ZTogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgQ29zbWljUmVuZGVyZXIge1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhcnM6IFN0YXJbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuaW5pdFN0YXJzKCk7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLnNyYyA9ICdhc3NldHMvYmdfY29zbW9zLnBuZyc7XG4gICAgaW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdJbWFnZSA9IGltZztcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFN0YXJzKCk6IHZvaWQge1xuICAgIC8vIERldGVybWluaXN0aWMgc3RhcmZpZWxkIGZvciBjcmlzcCBkZXB0aFxuICAgIGxldCBzZWVkID0gMTM4NDY1O1xuICAgIGNvbnN0IHJhbmQgPSAoKSA9PiB7XG4gICAgICBzZWVkID0gKHNlZWQgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgICByZXR1cm4gc2VlZCAvIDQyOTQ5NjcyOTY7XG4gICAgfTtcbiAgICBjb25zdCBodWVzID0gWycjZGJlN2ZmJywgJyM5YmU5ZmYnLCAnI2ZmZTI5YScsICcjYmZhOWZmJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4NTsgaSsrKSB7XG4gICAgICB0aGlzLnN0YXJzLnB1c2goe1xuICAgICAgICB4OiByYW5kKCksXG4gICAgICAgIHk6IHJhbmQoKSxcbiAgICAgICAgcjogMC43ICsgcmFuZCgpICogMS42LFxuICAgICAgICBhbHBoYTogMC4yNSArIHJhbmQoKSAqIDAuNjUsXG4gICAgICAgIHNwZWVkOiAwLjAwOCArIHJhbmQoKSAqIDAuMDI1LFxuICAgICAgICBodWU6IGh1ZXNbTWF0aC5mbG9vcihyYW5kKCkgKiBodWVzLmxlbmd0aCldLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgczogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IHdpZHRoOiB3LCBoZWlnaHQ6IGgsIHRpbWUsIHByb2dyZXNzIH0gPSBzO1xuICAgIGNvbnN0IGNvc21vID0gY29tcHV0ZUNvc21vbG9neShwcm9ncmVzcyk7XG5cbiAgICAvLyAxLiBEZWVwLWluZGlnbyBjb3NtaWMgYmFja2dyb3VuZCArIHBhcmFsbGF4IG5lYnVsYSBwbGF0ZVxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKGN0eCwgcyk7XG5cbiAgICAvLyAyLiBMb2dhcml0aG1pYyBIb3Jpem9uLVNwaGVyZSB2ZWN0b3IgYXJjc1xuICAgIHRoaXMuZHJhd0hvcml6b25TcGhlcmUoY3R4LCBzLCBjb3Ntby5jb21vdmluZ0dseSwgY29zbW8uc3RyZXRjaFJhdGlvKTtcblxuICAgIC8vIDMuIFN0cmV0Y2hpbmcgUnViYmVyLVNoZWV0IE1ldHJpYyAmIENvc21pYyBOdW1iZXIgTGluZVxuICAgIHRoaXMuZHJhd1J1YmJlclNoZWV0TWV0cmljKGN0eCwgcywgY29zbW8ubGlnaHRUcmF2ZWxHeXIsIGNvc21vLmNvbW92aW5nR2x5KTtcblxuICAgIC8vIDQuIEFwcHJvYWNoaW5nIENvc21pYyBEZW5zaXR5IFdhdmVzXG4gICAgdGhpcy5kcmF3RGVuc2l0eVdhdmVzKGN0eCwgcyk7XG5cbiAgICAvLyA1LiBWaWJyYW50IEluZGlnbyBTaG9ja3dhdmUgUmluZ3NcbiAgICB0aGlzLmRyYXdTaG9ja3dhdmVzKGN0eCwgcy5zaG9ja3dhdmVzKTtcblxuICAgIC8vIDYuIEx1bWlub3VzIFBhcnRpY2xlc1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgsIHMucGFydGljbGVzKTtcblxuICAgIC8vIDcuIEFuY2llbnQgQ01CIFBob3RvbiArIFJlZHNoaWZ0aW5nIEVsZWN0cm9tYWduZXRpYyBXYXZlIFRyYWlsXG4gICAgdGhpcy5kcmF3UGhvdG9uKGN0eCwgcyk7XG5cbiAgICAvLyA4LiBGbG9hdGluZyBUaW1pbmcvU2NvcmUgQ3Vlc1xuICAgIHRoaXMuZHJhd0Zsb2F0aW5nQ3VlcyhjdHgsIHMuY3Vlcyk7XG5cbiAgICAvLyA5LiBTdWJ0bGUgc2xvdy1tb3Rpb24gaW5kaWdvIHZpZ25ldHRlIHdoZW4gZWFzaW5nIGludG8gYSBtaWxlc3RvbmVcbiAgICBpZiAocy5zbG93TW9GYWN0b3IgPCAwLjg1ICYmICFzLmlzVGl0bGUpIHtcbiAgICAgIGNvbnN0IGludGVuc2l0eSA9ICgxIC0gcy5zbG93TW9GYWN0b3IpICogMC4zNTtcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuNSwgTWF0aC5taW4odywgaCkgKiAwLjI1LCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzUpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjAsIDI2LCA3NCwgMCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKDYyLCA1MiwgMTgwLCAke2ludGVuc2l0eS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBib29zdCBzcGVlZCBsaW5lcyBhdCBzY3JlZW4gZWRnZXNcbiAgICBpZiAocy5ib29zdFRpbWVyID4gMC4wMikge1xuICAgICAgdGhpcy5kcmF3Qm9vc3RMaW5lcyhjdHgsIHcsIGgsIHMuYm9vc3RUaW1lciwgdGltZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2Ryb3AoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHM6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aDogdywgaGVpZ2h0OiBoLCBzY3JvbGxEaXN0YW5jZSwgdGltZSB9ID0gcztcblxuICAgIC8vIFJpY2ggZGVlcC1pbmRpZ28gYmFzZSBncmFkaWVudFxuICAgIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCAwLCBoKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMDUwODE3Jyk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLjUsICcjMGIxMDMwJyk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzA2MGExZScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gUGFyYWxsYXggc2VhbWxlc3MgY29zbWljIG5lYnVsYSBwbGF0ZVxuICAgIGlmICh0aGlzLmJnUmVhZHkgJiYgdGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCBpbWcgPSB0aGlzLmJnSW1hZ2U7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KGggLyBpbWcuaGVpZ2h0LCAxKTtcbiAgICAgIGNvbnN0IGRyYXdXID0gaW1nLndpZHRoICogc2NhbGU7XG4gICAgICBjb25zdCBkcmF3SCA9IGltZy5oZWlnaHQgKiBzY2FsZTtcbiAgICAgIGNvbnN0IG9mZnNldCA9IC0oKHNjcm9sbERpc3RhbmNlICogMC4xMikgJSBkcmF3Vyk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC41NTtcbiAgICAgIGZvciAobGV0IHggPSBvZmZzZXQgLSBkcmF3VzsgeCA8IHcgKyBkcmF3VzsgeCArPSBkcmF3Vykge1xuICAgICAgICBjdHguZHJhd0ltYWdlKGltZywgeCwgKGggLSBkcmF3SCkgKiAwLjUsIGRyYXdXLCBkcmF3SCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIENyaXNwIGRyaWZ0aW5nIHN0YXJsaWdodFxuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGFycykge1xuICAgICAgY29uc3Qgc3ggPSAoKHN0LnggKiB3IC0gc2Nyb2xsRGlzdGFuY2UgKiBzdC5zcGVlZCAqIDEuNCkgJSB3ICsgdykgJSB3O1xuICAgICAgY29uc3Qgc3kgPSBzdC55ICogaDtcbiAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjcyICsgMC4yOCAqIE1hdGguc2luKHRpbWUgKiAyLjQgKyBzdC54ICogNDApO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHN0Lmh1ZTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHN0LmFscGhhICogdHdpbmtsZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3gsIHN5LCBzdC5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SG9yaXpvblNwaGVyZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzOiBSZW5kZXJTdGF0ZSxcbiAgICBjb21vdmluZ0dseTogbnVtYmVyLFxuICAgIHN0cmV0Y2hSYXRpbzogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IHdpZHRoOiB3LCBoZWlnaHQ6IGgsIHBob3RvblgsIHBob3RvblksIHRpbWUgfSA9IHM7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odywgaCk7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gTG9nYXJpdGhtaWMgY29uY2VudHJpYyBob3Jpem9uIGFyY3MgcmFkaWF0aW5nIGFyb3VuZCB0aGUgb2JzZXJ2ZXIvcGhvdG9uIHNwaGVyZVxuICAgIGNvbnN0IGNlbnRlclggPSBwaG90b25YO1xuICAgIGNvbnN0IGNlbnRlclkgPSBwaG90b25ZO1xuICAgIGNvbnN0IG1heFJhZGl1cyA9IE1hdGguaHlwb3QodywgaCkgKiAwLjg4O1xuICAgIGNvbnN0IHJpbmdDb3VudCA9IDY7XG5cbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSByaW5nQ291bnQ7IGkrKykge1xuICAgICAgLy8gTG9nYXJpdGhtaWMgc3BhY2luZyBvZiBob3Jpem9uLXNwaGVyZSBzaGVsbHNcbiAgICAgIGNvbnN0IGZyYWMgPSBNYXRoLnBvdyhpIC8gcmluZ0NvdW50LCAxLjM4KTtcbiAgICAgIGNvbnN0IHB1bHNlID0gTWF0aC5zaW4odGltZSAqIDAuOCAtIGkgKiAwLjcpICogNDtcbiAgICAgIGNvbnN0IHIgPSBtaW5EaW0gKiAwLjE0ICsgZnJhYyAqIG1heFJhZGl1cyAqIDAuNjggKyBwdWxzZTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaSAlIDIgPT09IDBcbiAgICAgICAgPyAncmdiYSgxMTYsIDEzOCwgMjU1LCAwLjEzKSdcbiAgICAgICAgOiAncmdiYSg4NywgMjMyLCAyNTUsIDAuMDkpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpID09PSByaW5nQ291bnQgLSAxID8gMS41IDogMTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChpICUgMiA9PT0gMCA/IFtdIDogWzUsIDhdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY2VudGVyWCwgY2VudGVyWSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gT3V0ZXIgY29zbW9sb2dpY2FsIGhvcml6b24gZG9tZSBhcmMgb24gdGhlIHJpZ2h0IChyZXByZXNlbnRpbmcgdGhlIDQ2LjUgR2x5IHNwaGVyZSlcbiAgICBjb25zdCBkb21lUiA9IE1hdGgubWF4KHcgKiAwLjYyLCBoICogMC43Mik7XG4gICAgY29uc3QgZG9tZUN4ID0gcGhvdG9uWCAtIGRvbWVSICogMC4xODtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDAsIDEyNCwgMjU1LCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoZG9tZUN4LCBwaG90b25ZLCBkb21lUiwgLTAuNTgsIDAuNTgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN1YnRsZSBhbmd1bGFyIHRpY2sgbWFya3Mgb24gdGhlIGhvcml6b24gc3BoZXJlIGFyY1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMjI0LCAyNTUsIDAuMjgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGZvciAobGV0IGEgPSAtMC41MjsgYSA8PSAwLjUyOyBhICs9IDAuMDY1KSB7XG4gICAgICBjb25zdCBsZW4gPSBNYXRoLmFicyhhKSA8IDAuMDMgPyAxNCA6IDc7XG4gICAgICBjb25zdCB4MSA9IGRvbWVDeCArIE1hdGguY29zKGEpICogKGRvbWVSIC0gbGVuKTtcbiAgICAgIGNvbnN0IHkxID0gcGhvdG9uWSArIE1hdGguc2luKGEpICogKGRvbWVSIC0gbGVuKTtcbiAgICAgIGNvbnN0IHgyID0gZG9tZUN4ICsgTWF0aC5jb3MoYSkgKiAoZG9tZVIgKyAyKTtcbiAgICAgIGNvbnN0IHkyID0gcGhvdG9uWSArIE1hdGguc2luKGEpICogKGRvbWVSICsgMik7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgICBjdHgubGluZVRvKHgyLCB5Mik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHJhZGlhbCBjb29yZGluYXRlIGxpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTA0LCAxMjgsIDI1NSwgMC4wNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHNwb2tlcyA9IDEyO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3Bva2VzOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChpIC8gc3Bva2VzKSAqIE1hdGguUEkgKiAyICsgdGltZSAqIDAuMDE1O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjZW50ZXJYICsgTWF0aC5jb3MoYW5nKSAqIDQyLCBjZW50ZXJZICsgTWF0aC5zaW4oYW5nKSAqIDQyKTtcbiAgICAgIGN0eC5saW5lVG8oY2VudGVyWCArIE1hdGguY29zKGFuZykgKiBtYXhSYWRpdXMsIGNlbnRlclkgKyBNYXRoLnNpbihhbmcpICogbWF4UmFkaXVzKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgaG9yaXpvbiBzcGhlcmUgbGFiZWwgaW4gYmFja2dyb3VuZCByaWdodFxuICAgIGlmICghcy5pc1RpdGxlICYmIHcgPiA1MjApIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNTUsIDE3OCwgMjU1LCAwLjM2KSc7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgY3R4LmZpbGxUZXh0KFxuICAgICAgICBgSE9SSVpPTiBTUEhFUkUgXHUyMDIyIFIgPSAke2NvbW92aW5nR2x5LnRvRml4ZWQoMSl9IEdseSAoJHtzdHJldGNoUmF0aW8udG9GaXhlZCgyKX1cdTAwRDcpYCxcbiAgICAgICAgdyAtIDIyLFxuICAgICAgICBwaG90b25ZIC0gTWF0aC5taW4oMTMwLCBoICogMC4yNSksXG4gICAgICApO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdSdWJiZXJTaGVldE1ldHJpYyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzOiBSZW5kZXJTdGF0ZSxcbiAgICBsaWdodFRyYXZlbEd5cjogbnVtYmVyLFxuICAgIGNvbW92aW5nR2x5OiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgd2lkdGg6IHcsIGhlaWdodDogaCwgcGhvdG9uWCwgcGhvdG9uWSwgcHJvZ3Jlc3MsIHdhdmVzLCBtYXJrZXJzIH0gPSBzO1xuICAgIGNvbnN0IGJhbmRIYWxmID0gTWF0aC5taW4oMTA4LCBoICogMC4yKTtcblxuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBIZWxwZXI6IGNvbXB1dGUgdmVydGljYWwgcnViYmVyLXNoZWV0IHdhcnAgY2F1c2VkIGJ5IG5lYXJieSBkZW5zaXR5IHdhdmVzXG4gICAgY29uc3Qgd2F2ZVdhcnBBdFggPSAoc2NyZWVuWDogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICAgIGxldCB3YXJwID0gMDtcbiAgICAgIGZvciAoY29uc3Qgd2F2ZSBvZiB3YXZlcykge1xuICAgICAgICBjb25zdCB3eCA9IHBob3RvblggKyB3YXZlLnJlbFg7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBzY3JlZW5YIC0gd3g7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaXN0KSA8IDE0MCkge1xuICAgICAgICAgIGNvbnN0IG5vcm0gPSBkaXN0IC8gMTQwO1xuICAgICAgICAgIGNvbnN0IGVudmVsb3BlID0gTWF0aC5leHAoLW5vcm0gKiBub3JtICogNC41KTtcbiAgICAgICAgICB3YXJwICs9IE1hdGguc2luKG5vcm0gKiBNYXRoLlBJICogMi4yKSAqIHdhdmUuYW1wbGl0dWRlICogZW52ZWxvcGU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiB3YXJwO1xuICAgIH07XG5cbiAgICAvLyBEcmF3IGhvcml6b250YWwgcnViYmVyLXNoZWV0IHNwYWNldGltZSByYWlscyAoY3VydmVkIGFyb3VuZCBkZW5zaXR5IHdhdmVzKVxuICAgIGNvbnN0IHJhaWxPZmZzZXRzID0gWy0xLCAtMC41LCAwLCAwLjUsIDFdO1xuICAgIGZvciAoY29uc3QgZnJhYyBvZiByYWlsT2Zmc2V0cykge1xuICAgICAgY29uc3QgYmFzZVkgPSBwaG90b25ZICsgZnJhYyAqIGJhbmRIYWxmO1xuICAgICAgY29uc3QgaXNDZW50ZXIgPSBmcmFjID09PSAwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY29uc3Qgc3RlcFggPSAxNjtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHcgKyBzdGVwWDsgeCArPSBzdGVwWCkge1xuICAgICAgICBjb25zdCB3YXJwID0gd2F2ZVdhcnBBdFgoeCkgKiAoaXNDZW50ZXIgPyAwLjM1IDogMC45KTtcbiAgICAgICAgY29uc3QgeSA9IGJhc2VZICsgd2FycCAqIChmcmFjID09PSAwID8gMSA6IE1hdGguc2lnbihmcmFjKSk7XG4gICAgICAgIGlmICh4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBpZiAoaXNDZW50ZXIpIHtcbiAgICAgICAgY29uc3QgcmFpbEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgYmFzZVksIHcsIGJhc2VZKTtcbiAgICAgICAgcmFpbEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDEzMCwgMTE0LCAyNTUsIDAuMjgpJyk7XG4gICAgICAgIHJhaWxHcmFkLmFkZENvbG9yU3RvcChNYXRoLm1heCgwLjA1LCBNYXRoLm1pbigwLjk1LCBwaG90b25YIC8gdykpLCAncmdiYSg4NywgMjMyLCAyNTUsIDAuODUpJyk7XG4gICAgICAgIHJhaWxHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMTAsIDE0MCwgMjU1LCAwLjI1KScpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSByYWlsR3JhZDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IE1hdGguYWJzKGZyYWMpID09PSAxXG4gICAgICAgICAgPyAncmdiYSgxMjQsIDE0NiwgMjU1LCAwLjI2KSdcbiAgICAgICAgICA6ICdyZ2JhKDk4LCAxMjIsIDI0MCwgMC4xNCknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4xO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgc3RyZXRjaGluZyB2ZXJ0aWNhbCBncmlkbGluZXMgQkVISU5EIHRoZSBwaG90b24hXG4gICAgLy8gRWFjaCBtYXJrZXIncyBkaXN0YW5jZSBiZWhpbmQgcGhvdG9uWCBleHBhbmRzIGJ5IHNlZ21lbnRTdHJldGNoRmFjdG9yKG1hcmtlci5wLCBwcm9ncmVzcylcbiAgICBjb25zdCBiYXNlUHhQZXJVbml0ID0gTWF0aC5taW4odyAqIDAuNDIsIDQyMCk7XG4gICAgZm9yIChjb25zdCBtIG9mIG1hcmtlcnMpIHtcbiAgICAgIGlmIChtLnAgPiBwcm9ncmVzcyArIDAuMDAyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGRwID0gcHJvZ3Jlc3MgLSBtLnA7XG4gICAgICBjb25zdCBzdHJldGNoID0gc2VnbWVudFN0cmV0Y2hGYWN0b3IobS5wLCBwcm9ncmVzcyk7XG4gICAgICBjb25zdCBzdHJldGNoZWREaXN0UHggPSBkcCAqIGJhc2VQeFBlclVuaXQgKiBzdHJldGNoO1xuICAgICAgY29uc3QgeCA9IHBob3RvblggLSBzdHJldGNoZWREaXN0UHg7XG4gICAgICBpZiAoeCA8IC04MCB8fCB4ID4gdyArIDQwKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgaXNNYWpvciA9IG0uZ3lyICUgMiA9PT0gMCB8fCBtLmd5ciA9PT0gMDtcbiAgICAgIGNvbnN0IHRvcFkgPSBwaG90b25ZIC0gYmFuZEhhbGYgLSAoaXNNYWpvciA/IDEwIDogMCk7XG4gICAgICBjb25zdCBib3RZID0gcGhvdG9uWSArIGJhbmRIYWxmICsgKGlzTWFqb3IgPyAxMCA6IDApO1xuXG4gICAgICAvLyBTdHJldGNoaW5nIGdsb3cgaW50ZW5zaWZpZXMgYXMgc2VnbWVudCBzdHJldGNoZXMgd2lkZXJcbiAgICAgIGNvbnN0IHN0cmV0Y2hOb3JtID0gTWF0aC5taW4oMSwgKHN0cmV0Y2ggLSAxKSAvIDMuMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc01ham9yXG4gICAgICAgID8gYHJnYmEoJHtNYXRoLnJvdW5kKDExMCArIDE0NSAqIHN0cmV0Y2hOb3JtKX0sICR7TWF0aC5yb3VuZCgxODAgKyAzMiAqIHN0cmV0Y2hOb3JtKX0sIDI1NSwgMC41KWBcbiAgICAgICAgOiBgcmdiYSgxMTYsIDE0MiwgMjU1LCAwLjI0KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNNYWpvciA/IDEuNiA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHRvcFkpO1xuICAgICAgY3R4LmxpbmVUbyh4LCBib3RZKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gUGluIGRvdCBvbiBjZW50ZXIgcmFpbFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzTWFqb3IgPyAnI2ZmZDQ3MCcgOiAnIzdlYTRmZic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHBob3RvblksIGlzTWFqb3IgPyAzLjUgOiAyLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIENyaXNwIG51bWJlci1saW5lIGxhYmVsIG9uIG1ham9yIG1hcmtlcnNcbiAgICAgIGlmIChpc01ham9yICYmIHggPiAxOCAmJiB4IDwgcGhvdG9uWCAtIDI0KSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMDYsIDIyMCwgMjU1LCAwLjgpJztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KG0uZ3lyID09PSAwID8gJ0NNQicgOiBgJHttLmd5cn0gR3lyYCwgeCwgYm90WSArIDE1KTtcbiAgICAgICAgaWYgKG0ubGFiZWwgJiYgdyA+IDU0MCkge1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNTUsIDE3OCwgMjQ1LCAwLjYyKSc7XG4gICAgICAgICAgY3R4LmZvbnQgPSAnNDAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICAgICAgY3R4LmZpbGxUZXh0KG0ubGFiZWwsIHgsIHRvcFkgLSA3KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgdW5zdHJldGNoZWQgdXBjb21pbmcgZ3JpZGxpbmVzIEFIRUFEIG9mIHRoZSBwaG90b24gKHVuaWZvcm0gc3BhY2luZyBiZWZvcmUgc3BhY2Ugc3RyZXRjaGVzKVxuICAgIGNvbnN0IGFoZWFkU3BhY2luZyA9IDYyO1xuICAgIGNvbnN0IGFoZWFkT2Zmc2V0ID0gKHMuc2Nyb2xsRGlzdGFuY2UgKiAwLjkpICUgYWhlYWRTcGFjaW5nO1xuICAgIGZvciAobGV0IHggPSBwaG90b25YICsgYWhlYWRTcGFjaW5nIC0gYWhlYWRPZmZzZXQ7IHggPCB3ICsgMjA7IHggKz0gYWhlYWRTcGFjaW5nKSB7XG4gICAgICBpZiAoeCA8IHBob3RvblggKyAxMikgY29udGludWU7XG4gICAgICBjb25zdCB3YXJwID0gd2F2ZVdhcnBBdFgoeCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMTAsIDE0MCwgMjU1LCAwLjE0KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgcGhvdG9uWSAtIGJhbmRIYWxmICsgd2FycCAqIDAuNik7XG4gICAgICBjdHgubGluZVRvKHgsIHBob3RvblkgKyBiYW5kSGFsZiAtIHdhcnAgKiAwLjYpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgRHVhbC1SdWxlciBWaXN1YWwgQnJhY2tldCBjbGVhbmx5IGJlbG93IHRoZSBzdHJldGNoaW5nIGdyaWQgJiB0aWNrIGxhYmVsc1xuICAgIGlmICghcy5pc1RpdGxlICYmIHByb2dyZXNzID4gMC4wMDgpIHtcbiAgICAgIGNvbnN0IHJ1bGVyWSA9IHBob3RvblkgKyBiYW5kSGFsZiArIDU2O1xuICAgICAgY29uc3QgbWF4U3BhbiA9IE1hdGgubWluKHBob3RvblggLSAyMiwgdyAqIDAuNDQpO1xuICAgICAgaWYgKG1heFNwYW4gPiA4MCAmJiBydWxlclkgKyAyNiA8IGggLSA5OCkge1xuICAgICAgICBjb25zdCBjb21vdmluZ1B4ID0gbWF4U3BhbiAqIE1hdGgubWluKDEsIDAuMiArIHByb2dyZXNzICogMC44KTtcbiAgICAgICAgY29uc3QgbGlnaHRQeCA9IGNvbW92aW5nUHggKiBNYXRoLm1pbigxLCBsaWdodFRyYXZlbEd5ciAvIE1hdGgubWF4KDAuMSwgY29tb3ZpbmdHbHkpKTtcblxuICAgICAgICAvLyBDb21vdmluZyBzdHJldGNoZWQgc3BhY2UgYmFyIChnb2xkL2luZGlnbylcbiAgICAgICAgY29uc3QgY0xlZnQgPSBwaG90b25YIC0gY29tb3ZpbmdQeDtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyMTIsIDExMiwgMC44NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oY0xlZnQsIHJ1bGVyWSArIDEwKTtcbiAgICAgICAgY3R4LmxpbmVUbyhwaG90b25YLCBydWxlclkgKyAxMCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oY0xlZnQsIHJ1bGVyWSArIDUpO1xuICAgICAgICBjdHgubGluZVRvKGNMZWZ0LCBydWxlclkgKyAxNSk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocGhvdG9uWCwgcnVsZXJZICsgNSk7XG4gICAgICAgIGN0eC5saW5lVG8ocGhvdG9uWCwgcnVsZXJZICsgMTUpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgLy8gTGlnaHQtdHJhdmVsIGJhciAoY3lhbilcbiAgICAgICAgY29uc3QgbExlZnQgPSBwaG90b25YIC0gbGlnaHRQeDtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoODcsIDIzMiwgMjU1LCAwLjkpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhsTGVmdCwgcnVsZXJZIC0gNCk7XG4gICAgICAgIGN0eC5saW5lVG8ocGhvdG9uWCwgcnVsZXJZIC0gNCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzU3ZThmZic7XG4gICAgICAgIGN0eC5maWxsVGV4dChgTElHSFQ6ICR7bGlnaHRUcmF2ZWxHeXIudG9GaXhlZCgxKX0gR2x5YCwgcGhvdG9uWCwgcnVsZXJZIC0gMTApO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmQ0NzAnO1xuICAgICAgICBjdHguZmlsbFRleHQoYFNUUkVUQ0hFRDogJHtjb21vdmluZ0dseS50b0ZpeGVkKDEpfSBHbHlgLCBwaG90b25YLCBydWxlclkgKyAyNSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RlbnNpdHlXYXZlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgczogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IHBob3RvblgsIHBob3RvblksIGhlaWdodDogaCwgd2F2ZXMsIHJlc29uYW5jZVdpbmRvdywgdGltZSB9ID0gcztcbiAgICBjb25zdCB3YXZlSGFsZkggPSBNYXRoLm1pbigxMzgsIGggKiAwLjI1KTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCB3YXZlIG9mIHdhdmVzKSB7XG4gICAgICBjb25zdCB3eCA9IHBob3RvblggKyB3YXZlLnJlbFg7XG4gICAgICBpZiAod3ggPCAtMTIwIHx8IHd4ID4gcy53aWR0aCArIDE0MCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmFicyh3YXZlLnJlbFgpO1xuICAgICAgY29uc3QgaW5Td2VldFNwb3QgPSB3YXZlLnN0YXRlID09PSAnYXBwcm9hY2hpbmcnICYmIGRpc3QgPD0gcmVzb25hbmNlV2luZG93O1xuICAgICAgY29uc3QgaXNCb29zdGVkID0gd2F2ZS5zdGF0ZSA9PT0gJ2Jvb3N0ZWQnO1xuICAgICAgY29uc3QgaXNNaXNzZWQgPSB3YXZlLnN0YXRlID09PSAnbWlzc2VkJztcblxuICAgICAgLy8gR2xvdyBhdXJhIGJlaGluZCB0aGUgZ3Jhdml0YXRpb25hbCByaXBwbGVcbiAgICAgIGNvbnN0IGF1cmFSID0gaW5Td2VldFNwb3QgPyA2OCA6IDQ4O1xuICAgICAgY29uc3QgYXVyYUdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQod3gsIHBob3RvblksIDQsIHd4LCBwaG90b25ZLCBhdXJhUik7XG4gICAgICBpZiAoaXNCb29zdGVkKSB7XG4gICAgICAgIGF1cmFHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg4NywgMjMyLCAyNTUsIDAuNTUpJyk7XG4gICAgICAgIGF1cmFHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg4NywgMjMyLCAyNTUsIDApJyk7XG4gICAgICB9IGVsc2UgaWYgKGlzTWlzc2VkKSB7XG4gICAgICAgIGF1cmFHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDE2NiwgOTIsIDAuMzIpJyk7XG4gICAgICAgIGF1cmFHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTUsIDE2NiwgOTIsIDApJyk7XG4gICAgICB9IGVsc2UgaWYgKGluU3dlZXRTcG90KSB7XG4gICAgICAgIGF1cmFHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDIyMiwgMTE4LCAwLjU1KScpO1xuICAgICAgICBhdXJhR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMTE2LCA5NiwgMjU1LCAwLjI4KScpO1xuICAgICAgICBhdXJhR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoOTIsIDcyLCAyNTUsIDApJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhdXJhR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTQwLCAxMDgsIDI1NSwgMC4zNiknKTtcbiAgICAgICAgYXVyYUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDkyLCA3MiwgMjU1LCAwKScpO1xuICAgICAgfVxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGF1cmFHcmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh3eCwgcGhvdG9uWSwgYXVyYVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFRyaXBsZSBjdXJ2ZWQgZ3Jhdml0YXRpb25hbCB3YXZlZnJvbnQgYXJjc1xuICAgICAgY29uc3QgbGF5ZXJzID0gWy0xMCwgMCwgMTBdO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsYXllcnMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3Qgb2Zmc2V0ID0gbGF5ZXJzW2ldO1xuICAgICAgICBjb25zdCBpc01haW4gPSBpID09PSAxO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGZvciAobGV0IGR5ID0gLXdhdmVIYWxmSDsgZHkgPD0gd2F2ZUhhbGZIOyBkeSArPSA4KSB7XG4gICAgICAgICAgY29uc3Qgbm9ybSA9IGR5IC8gd2F2ZUhhbGZIO1xuICAgICAgICAgIGNvbnN0IGN1cnZlID0gLU1hdGguY29zKG5vcm0gKiBNYXRoLlBJICogMC41KSAqIDI0O1xuICAgICAgICAgIGNvbnN0IHJpcHBsZSA9IE1hdGguc2luKG5vcm0gKiA3ICsgdGltZSAqIDYpICogMy41O1xuICAgICAgICAgIGNvbnN0IHB4ID0gd3ggKyBvZmZzZXQgKyBjdXJ2ZSArIHJpcHBsZTtcbiAgICAgICAgICBjb25zdCBweSA9IHBob3RvblkgKyBkeTtcbiAgICAgICAgICBpZiAoZHkgPT09IC13YXZlSGFsZkgpIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChpc0Jvb3N0ZWQpIHtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc01haW4gPyAncmdiYSgxMjAsIDI0NSwgMjU1LCAwLjg1KScgOiAncmdiYSgxNDAsIDEzMCwgMjU1LCAwLjMpJztcbiAgICAgICAgfSBlbHNlIGlmIChpc01pc3NlZCkge1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzTWFpbiA/ICdyZ2JhKDI1NSwgMTYyLCA5MiwgMC41KScgOiAncmdiYSgyNTUsIDE2MiwgOTIsIDAuMTgpJztcbiAgICAgICAgfSBlbHNlIGlmIChpblN3ZWV0U3BvdCkge1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzTWFpbiA/ICcjZmZkODczJyA6ICdyZ2JhKDg3LCAyMzIsIDI1NSwgMC42KSc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNNYWluID8gJ3JnYmEoMTc2LCAxNTIsIDI1NSwgMC44OCknIDogJ3JnYmEoMTE2LCAxNDgsIDI1NSwgMC4zNCknO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBpc01haW4gPyAoaW5Td2VldFNwb3QgPyAzLjQgOiAyLjYpIDogMS4yO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlc29uYW5jZSB0YXJnZXQgcmluZyBvbiB0aGUgcGhvdG9uIHJhaWxcbiAgICAgIGlmICh3YXZlLnN0YXRlID09PSAnYXBwcm9hY2hpbmcnKSB7XG4gICAgICAgIGNvbnN0IHJpbmdSID0gaW5Td2VldFNwb3QgPyAyNCArIE1hdGguc2luKHRpbWUgKiAyMikgKiAzIDogMTg7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGluU3dlZXRTcG90ID8gJyNmZmQ4NzMnIDogJ3JnYmEoODcsIDIzMiwgMjU1LCAwLjcyKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBpblN3ZWV0U3BvdCA/IDIuOCA6IDEuODtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHd4LCBwaG90b25ZLCByaW5nUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgaWYgKGluU3dlZXRTcG90KSB7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZkODczJztcbiAgICAgICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgICAgY3R4LmZpbGxUZXh0KCdCT09TVCEnLCB3eCwgcGhvdG9uWSAtIDM0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGhvdG9uKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHsgcGhvdG9uWCwgcGhvdG9uWSwgdGltZSwgcHJvZ3Jlc3MsIGJvb3N0VGltZXIsIGRyYWdUaW1lciB9ID0gcztcblxuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyAxLiBPc2NpbGxhdGluZyBlbGVjdHJvbWFnbmV0aWMgd2F2ZSB0cmFpbCBiZWhpbmQgdGhlIHBob3RvblxuICAgIC8vIFdhdmVsZW5ndGggdmlzdWFsbHkgc3RyZXRjaGVzIGFzIGNvc21pYyBwcm9ncmVzcyBpbmNyZWFzZXMgKGNvc21vbG9naWNhbCByZWRzaGlmdCEpXG4gICAgY29uc3QgdHJhaWxMZW4gPSBNYXRoLm1pbihwaG90b25YIC0gMTAsIDI2MCArIGJvb3N0VGltZXIgKiAxMjApO1xuICAgIGNvbnN0IGJhc2VXYXZlbGVuZ3RoID0gMjIgKyBwcm9ncmVzcyAqIDM0OyAvLyBzdHJldGNoZXMgZnJvbSBjb21wYWN0IGN5YW4gd2F2ZSB0byBlbG9uZ2F0ZWQgZ29sZGVuIHdhdmUhXG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgZHggPSAwOyBkeCA8PSB0cmFpbExlbjsgZHggKz0gNCkge1xuICAgICAgY29uc3QgdCA9IGR4IC8gdHJhaWxMZW47XG4gICAgICBjb25zdCBhbXAgPSAoMSAtIHQpICogKDEyICsgYm9vc3RUaW1lciAqIDkpO1xuICAgICAgY29uc3QgbG9jYWxXbCA9IGJhc2VXYXZlbGVuZ3RoICogKDEgKyB0ICogMC41NSk7XG4gICAgICBjb25zdCB5ID0gcGhvdG9uWSArIE1hdGguc2luKChkeCAvIGxvY2FsV2wpICogTWF0aC5QSSAqIDIgLSB0aW1lICogMTQpICogYW1wO1xuICAgICAgY29uc3QgeCA9IHBob3RvblggLSBkeDtcbiAgICAgIGlmIChkeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY29uc3Qgd2F2ZUdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQocGhvdG9uWCwgcGhvdG9uWSwgcGhvdG9uWCAtIHRyYWlsTGVuLCBwaG90b25ZKTtcbiAgICB3YXZlR3JhZC5hZGRDb2xvclN0b3AoMCwgYm9vc3RUaW1lciA+IDAuMDUgPyAnI2ZmZmZmZicgOiAnIzZjZjBmZicpO1xuICAgIHdhdmVHcmFkLmFkZENvbG9yU3RvcCgwLjM1LCAnI2ZmZDQ3MCcpO1xuICAgIHdhdmVHcmFkLmFkZENvbG9yU3RvcCgwLjc1LCAncmdiYSgxNDYsIDExOCwgMjU1LCAwLjQ1KScpO1xuICAgIHdhdmVHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg5MiwgNzQsIDI1NSwgMCknKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB3YXZlR3JhZDtcbiAgICBjdHgubGluZVdpZHRoID0gMi42ICsgYm9vc3RUaW1lciAqIDEuNjtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTZWNvbmRhcnkgc29mdCBwbGFzbWEgdGFpbFxuICAgIGNvbnN0IHRhaWxHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHBob3RvblgsIHBob3RvblksIHBob3RvblggLSB0cmFpbExlbiAqIDAuODUsIHBob3RvblkpO1xuICAgIHRhaWxHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg4NywgMjMyLCAyNTUsIDAuNTUpJyk7XG4gICAgdGFpbEdyYWQuYWRkQ29sb3JTdG9wKDAuNCwgJ3JnYmEoMjU1LCAyMTIsIDExMiwgMC4yNSknKTtcbiAgICB0YWlsR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoODcsIDIzMiwgMjU1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB0YWlsR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwaG90b25YLCBwaG90b25ZIC0gMTEgLSBib29zdFRpbWVyICogNik7XG4gICAgY3R4LmxpbmVUbyhwaG90b25YIC0gdHJhaWxMZW4gKiAwLjg1LCBwaG90b25ZKTtcbiAgICBjdHgubGluZVRvKHBob3RvblgsIHBob3RvblkgKyAxMSArIGJvb3N0VGltZXIgKiA2KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIDIuIE91dGVyIHJhZGlhbnQgcGhvdG9uIGhhbG9cbiAgICBjb25zdCBoYWxvUiA9IDM2ICsgYm9vc3RUaW1lciAqIDI0ICsgTWF0aC5zaW4odGltZSAqIDcpICogMztcbiAgICBjb25zdCBoYWxvR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChwaG90b25YLCBwaG90b25ZLCAyLCBwaG90b25YLCBwaG90b25ZLCBoYWxvUik7XG4gICAgaWYgKGRyYWdUaW1lciA+IDAuMDUpIHtcbiAgICAgIGhhbG9HcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDIyNCwgMTUwLCAwLjk1KScpO1xuICAgICAgaGFsb0dyYWQuYWRkQ29sb3JTdG9wKDAuNCwgJ3JnYmEoMjU1LCAxNTYsIDg2LCAwLjQ1KScpO1xuICAgICAgaGFsb0dyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgMTIwLCA2MCwgMCknKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaGFsb0dyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuOTUpJyk7XG4gICAgICBoYWxvR3JhZC5hZGRDb2xvclN0b3AoMC4yOCwgJ3JnYmEoMTA0LCAyNDAsIDI1NSwgMC43MiknKTtcbiAgICAgIGhhbG9HcmFkLmFkZENvbG9yU3RvcCgwLjYsICdyZ2JhKDI1NSwgMjEyLCAxMTIsIDAuMjgpJyk7XG4gICAgICBoYWxvR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoODgsIDc2LCAyNTUsIDApJyk7XG4gICAgfVxuICAgIGN0eC5maWxsU3R5bGUgPSBoYWxvR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwaG90b25YLCBwaG90b25ZLCBoYWxvUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyAzLiBTbGVlayB2ZWN0b3IgbmF2aWdhdG9yIHJpbmcgYXJvdW5kIHBob3RvblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShwaG90b25YLCBwaG90b25ZKTtcbiAgICBjdHgucm90YXRlKHRpbWUgKiAxLjQpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMjM2LCAyNTUsIDAuNjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIDE3ICsgYm9vc3RUaW1lciAqIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNC4gQ3Jpc3AgZ2xvd2luZyBjeWFuLWdvbGQgY29yZVxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocGhvdG9uWCwgcGhvdG9uWSwgNy41ICsgYm9vc3RUaW1lciAqIDIuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZDQ3MCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocGhvdG9uWCwgcGhvdG9uWSwgMTAuNSArIGJvb3N0VGltZXIgKiAyLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2hvY2t3YXZlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcmluZ3M6IFNob2Nrd2F2ZVJpbmdbXSk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCByIG9mIHJpbmdzKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSByLmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMCwgci5hbHBoYSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gci5saW5lV2lkdGg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHIueCwgci55LCByLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBwYXJ0aWNsZXM6IFBhcnRpY2xlW10pOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcCBvZiBwYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5zaXplICogKDAuNCArIDAuNiAqIGEpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RmxvYXRpbmdDdWVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBjdWVzOiBGbG9hdGluZ0N1ZVtdKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgZm9yIChjb25zdCBjIG9mIGN1ZXMpIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLm1pbigxLCAoYy5saWZlIC8gYy5tYXhMaWZlKSAqIDEuNik7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBhKTtcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxOHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMDYwYTFlJztcbiAgICAgIGN0eC5maWxsVGV4dChjLnRleHQsIGMueCArIDEuNSwgYy55ICsgMS41KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjLmNvbG9yO1xuICAgICAgY3R4LmZpbGxUZXh0KGMudGV4dCwgYy54LCBjLnkpO1xuXG4gICAgICBpZiAoYy5zdWJ0ZXh0KSB7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNkOWU2ZmYnO1xuICAgICAgICBjdHguZmlsbFRleHQoYy5zdWJ0ZXh0LCBjLngsIGMueSArIDE3KTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Jvb3N0TGluZXMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBib29zdFRpbWVyOiBudW1iZXIsXG4gICAgdGltZTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDExNiwgMjI0LCAyNTUsICR7KGJvb3N0VGltZXIgKiAwLjM1KS50b0ZpeGVkKDMpfSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgIGNvbnN0IHkgPSAoKGkgKiAxMzcgKyB0aW1lICogMjApICUgaCk7XG4gICAgICBjb25zdCB4ID0gdyAtICgodGltZSAqIDkwMCArIGkgKiAyNDApICUgKHcgKyAyMjApKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBjdHgubGluZVRvKHggKyA5NSwgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ29zbWljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIGNvbXB1dGVDb3Ntb2xvZ3ksXG4gIE1JTEVTVE9ORVMsXG4gIFRPVEFMX0NPTU9WSU5HX0dMWSxcbiAgVE9UQUxfTElHSFRfVFJBVkVMX0dZUixcbn0gZnJvbSAnLi9jb3Ntb2xvZ3knO1xuaW1wb3J0IHsgQ29zbWljUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB0eXBlIHtcbiAgRGVuc2l0eVdhdmUsXG4gIEZsb2F0aW5nQ3VlLFxuICBHYW1lU2NyZWVuLFxuICBNZXRyaWNNYXJrZXIsXG4gIE1pbGVzdG9uZURlZixcbiAgUGFydGljbGUsXG4gIFNhdmVEYXRhLFxuICBTaG9ja3dhdmVSaW5nLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgYmVzdFNjb3JlOiAwLFxuICBjb21wbGV0ZWRSdW5zOiAwLFxufTtcblxuLy8gSm91cm5leSB0YWtlcyB+NTZzIG9mIHNtb290aCBmbGlnaHQgKGV4Y2x1ZGluZyByZWFkaW5nIHBhdXNlcylcbmNvbnN0IEJBU0VfUFJPR1JFU1NfUEVSX1NFQyA9IDEgLyA1ODtcbmNvbnN0IFJFU09OQU5DRV9XSU5ET1dfUFggPSA2NjtcbmNvbnN0IFBFUkZFQ1RfV0lORE9XX1BYID0gMjg7XG5jb25zdCBCT09TVF9DT09MRE9XTl9TRUMgPSAwLjI4O1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQmluZGluZ3Mge1xuICBodWQ6IEhUTUxFbGVtZW50O1xuICB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICB0dXRvcmlhbE92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBtaWxlc3RvbmVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgc3VtbWFyeU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBodWRMaWdodFRpbWU6IEhUTUxFbGVtZW50O1xuICBodWRMaWdodERpc3Q6IEhUTUxFbGVtZW50O1xuICBodWRDb21vdmluZzogSFRNTEVsZW1lbnQ7XG4gIGh1ZFN0cmV0Y2g6IEhUTUxFbGVtZW50O1xuICBodWRFcG9jaDogSFRNTEVsZW1lbnQ7XG4gIGh1ZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgaHVkU3RyZWFrOiBIVE1MRWxlbWVudDtcbiAgaHVkUHJvZ3Jlc3NQY3Q6IEhUTUxFbGVtZW50O1xuICBodWRQcm9ncmVzc0ZpbGw6IEhUTUxFbGVtZW50O1xuICBodWRQcm9ncmVzc01hcmtlcnM6IEhUTUxFbGVtZW50O1xuICBib29zdEhpbnRUZXh0OiBIVE1MRWxlbWVudDtcbiAgYnRuQm9vc3Q6IEhUTUxCdXR0b25FbGVtZW50O1xuICBtdXRlSWNvbjogSFRNTEVsZW1lbnQ7XG4gIHRpdGxlQ29udHJvbE5vdGU6IEhUTUxFbGVtZW50O1xuICB0aXRsZUJlc3RTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHR1dG9yaWFsU3RlcEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgdHV0b3JpYWxUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHR1dG9yaWFsQm9keTogSFRNTEVsZW1lbnQ7XG4gIHR1dG9yaWFsUHJvbXB0OiBIVE1MRWxlbWVudDtcbiAgYnRuVHV0b3JpYWxOZXh0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgbWlsZXN0b25lQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBtaWxlc3RvbmVUaW1lVGFnOiBIVE1MRWxlbWVudDtcbiAgbWlsZXN0b25lVGl0bGU6IEhUTUxFbGVtZW50O1xuICBtaWxlc3RvbmVCb2R5OiBIVE1MRWxlbWVudDtcbiAgbXNCYXJMaWdodDogSFRNTEVsZW1lbnQ7XG4gIG1zVmFsTGlnaHQ6IEhUTUxFbGVtZW50O1xuICBtc0JhckNvbW92aW5nOiBIVE1MRWxlbWVudDtcbiAgbXNWYWxDb21vdmluZzogSFRNTEVsZW1lbnQ7XG4gIG1pbGVzdG9uZVJlYWx3b3JsZDogSFRNTEVsZW1lbnQ7XG4gIHN1bVNjb3JlOiBIVE1MRWxlbWVudDtcbiAgc3VtV2F2ZXM6IEhUTUxFbGVtZW50O1xuICBzdW1TdHJlYWs6IEhUTUxFbGVtZW50O1xuICBzdW1CZXN0OiBIVE1MRWxlbWVudDtcbn1cblxuZXhwb3J0IGNsYXNzIFBob3Rvbkhvcml6b25HYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHJlbmRlcmVyOiBDb3NtaWNSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogQ29zbWljQXVkaW87XG4gIHByaXZhdGUgdWk6IFVJQmluZGluZ3M7XG5cbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyB0dXRvcmlhbFN0ZXAgPSAwOyAvLyAxID0gaW50cm8sIDIgPSBwcmFjdGljZSBib29zdFxuICBwdWJsaWMgcHJvZ3Jlc3MgPSAwOyAvLyAwIC0+IDEgKDM4MGsgeXIgLT4gMTMuOCBHeXIgLyA0Ni41IEdseSlcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIHN0cmVhayA9IDA7XG4gIHB1YmxpYyBiZXN0U3RyZWFrID0gMDtcbiAgcHVibGljIHdhdmVzQm9vc3RlZCA9IDA7XG4gIHB1YmxpYyB3YXZlc1RvdGFsID0gMDtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIHNjcm9sbERpc3RhbmNlID0gMDtcbiAgcHJpdmF0ZSBib29zdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBkcmFnVGltZXIgPSAwO1xuICBwcml2YXRlIGJvb3N0Q29vbGRvd24gPSAwO1xuICBwcml2YXRlIHNsb3dNb0ZhY3RvciA9IDE7XG4gIHByaXZhdGUgcGVuZGluZ01pbGVzdG9uZTogTWlsZXN0b25lRGVmIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlTWlsZXN0b25lOiBNaWxlc3RvbmVEZWYgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzaG93bk1pbGVzdG9uZXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBtb2RhbEd1YXJkVGltZXIgPSAwO1xuXG4gIHByaXZhdGUgd2F2ZXM6IERlbnNpdHlXYXZlW10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0V2F2ZUlkID0gMTtcbiAgcHJpdmF0ZSB3YXZlU3Bhd25UaW1lciA9IDIuMDtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVzOiBTaG9ja3dhdmVSaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBjdWVzOiBGbG9hdGluZ0N1ZVtdID0gW107XG4gIHByaXZhdGUgbWFya2VyczogTWV0cmljTWFya2VyW10gPSBbXTtcblxuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdEdhbWVwYWRQcmVzc2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgdWk6IFVJQmluZGluZ3MpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLnVpID0gdWk7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBDb3NtaWNSZW5kZXJlcigpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgQ29zbWljQXVkaW8oKTtcblxuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID1cbiAgICAgIHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmXG4gICAgICB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgICB0aGlzLmJ1aWxkTWFya2VycygpO1xuICAgIHRoaXMuYnVpbGRQcm9ncmVzc01pbGVzdG9uZURvdHMoKTtcbiAgICB0aGlzLnVwZGF0ZUNvbnRyb2xDb3B5KCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVNhdmUoKTtcbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuICAgIHRoaXMuc3luY092ZXJsYXlzKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KCdwaG90b25faG9yaXpvbl9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YSA9IHtcbiAgICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdFNjb3JlKSA/IGxvYWRlZC5iZXN0U2NvcmUgOiAwLFxuICAgICAgICAgIGNvbXBsZXRlZFJ1bnM6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuY29tcGxldGVkUnVucykgPyBsb2FkZWQuY29tcGxldGVkUnVucyA6IDAsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVUaXRsZUJlc3RTY29yZSgpO1xuICAgIHRoaXMuc3luY011dGVJY29uKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpdGxlQmVzdFNjb3JlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNhdmVEYXRhLmJlc3RTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudWkudGl0bGVCZXN0U2NvcmUudGV4dENvbnRlbnQgPSBgQmVzdCBTY29yZTogJHt0aGlzLnNhdmVEYXRhLmJlc3RTY29yZS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgICB0aGlzLnVpLnRpdGxlQmVzdFNjb3JlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVpLnRpdGxlQmVzdFNjb3JlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRNYXJrZXJzKCk6IHZvaWQge1xuICAgIGNvbnN0IGVwb2NoTGFiZWxzOiBSZWNvcmQ8bnVtYmVyLCBzdHJpbmc+ID0ge1xuICAgICAgMDogJ0JpZyBCYW5nIEFmdGVyZ2xvdycsXG4gICAgICAyOiAnRWFybHkgR2FsYXhpZXMnLFxuICAgICAgNDogJ0Nvc21pYyBOb29uJyxcbiAgICAgIDY6ICdHYWxheHkgQ2x1c3RlcnMnLFxuICAgICAgODogJ01pbGt5IFdheSBEaXNrJyxcbiAgICAgIDEwOiAnU29sYXIgU3lzdGVtJyxcbiAgICAgIDEyOiAnRGFyayBFbmVyZ3kgRXJhJyxcbiAgICB9O1xuICAgIHRoaXMubWFya2VycyA9IFtdO1xuICAgIGZvciAobGV0IGd5ciA9IDA7IGd5ciA8PSAxMzsgZ3lyICs9IDEpIHtcbiAgICAgIHRoaXMubWFya2Vycy5wdXNoKHtcbiAgICAgICAgcDogZ3lyIC8gVE9UQUxfTElHSFRfVFJBVkVMX0dZUixcbiAgICAgICAgZ3lyLFxuICAgICAgICBsYWJlbDogZXBvY2hMYWJlbHNbZ3lyXSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRQcm9ncmVzc01pbGVzdG9uZURvdHMoKTogdm9pZCB7XG4gICAgdGhpcy51aS5odWRQcm9ncmVzc01hcmtlcnMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBtcyBvZiBNSUxFU1RPTkVTKSB7XG4gICAgICBjb25zdCBkb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRvdC5jbGFzc05hbWUgPSAncHJvZ3Jlc3MtZG90JztcbiAgICAgIGRvdC5kYXRhc2V0Lm1zSWQgPSBtcy5pZDtcbiAgICAgIGRvdC5zdHlsZS5sZWZ0ID0gYCR7KG1zLnRyaWdnZXJQcm9ncmVzcyAqIDEwMCkudG9GaXhlZCgxKX0lYDtcbiAgICAgIHRoaXMudWkuaHVkUHJvZ3Jlc3NNYXJrZXJzLmFwcGVuZENoaWxkKGRvdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDb250cm9sQ29weSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pc0NvYXJzZVBvaW50ZXIpIHtcbiAgICAgIHRoaXMudWkuYm9vc3RIaW50VGV4dC50ZXh0Q29udGVudCA9ICdUQVAgYW55d2hlcmUgdG8gQm9vc3Qgb24gV2F2ZSc7XG4gICAgICB0aGlzLnVpLnRpdGxlQ29udHJvbE5vdGUudGV4dENvbnRlbnQgPSAnVGFwIFNUQVJUIEpPVVJORVkgdG8gYmVnaW4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVpLmJvb3N0SGludFRleHQudGV4dENvbnRlbnQgPSAnU1BBQ0UgLyBDTElDSyBcdTIwMTQgQm9vc3Qgb24gV2F2ZSc7XG4gICAgICB0aGlzLnVpLnRpdGxlQ29udHJvbE5vdGUudGV4dENvbnRlbnQgPSAnUHJlc3MgU1BBQ0UsIENsaWNrLCBvciBUYXAgdG8gYmVnaW4nO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXQgcGhvdG9uWCgpOiBudW1iZXIge1xuICAgIC8vIEtlZXAgcGhvdG9uIGNvbWZvcnRhYmx5IGxlZnQtb2YtY2VudGVyIHNvIHN0cmV0Y2hpbmcgc3BhY2UgYmVoaW5kIGlzIGNsZWFybHkgdmlzaWJsZSxcbiAgICAvLyBhbmQgaW5jb21pbmcgd2F2ZXMgaGF2ZSBwbGVudHkgb2YgdGVsZWdyYXBoIGRpc3RhbmNlIG9uIHRoZSByaWdodC5cbiAgICBjb25zdCByYXRpbyA9IHRoaXMud2lkdGggPCA1MjAgPyAwLjM2IDogMC40MjtcbiAgICByZXR1cm4gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogcmF0aW8pO1xuICB9XG5cbiAgcHVibGljIGdldCBwaG90b25ZKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiAwLjQ5KTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLnBhcmVudEVsZW1lbnQ/LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIE1hdGgucm91bmQocmVjdD8ud2lkdGggPz8gd2luZG93LmlubmVyV2lkdGgpKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDI0MCwgTWF0aC5yb3VuZChyZWN0Py5oZWlnaHQgPz8gd2luZG93LmlubmVySGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnByb2dyZXNzID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLndhdmVzQm9vc3RlZCA9IDA7XG4gICAgdGhpcy53YXZlc1RvdGFsID0gMDtcbiAgICB0aGlzLmJvb3N0VGltZXIgPSAwO1xuICAgIHRoaXMuZHJhZ1RpbWVyID0gMDtcbiAgICB0aGlzLmJvb3N0Q29vbGRvd24gPSAwO1xuICAgIHRoaXMuc2xvd01vRmFjdG9yID0gMTtcbiAgICB0aGlzLnBlbmRpbmdNaWxlc3RvbmUgPSBudWxsO1xuICAgIHRoaXMuYWN0aXZlTWlsZXN0b25lID0gbnVsbDtcbiAgICB0aGlzLnNob3duTWlsZXN0b25lcy5jbGVhcigpO1xuICAgIHRoaXMud2F2ZXMgPSBbXTtcbiAgICB0aGlzLnNob2Nrd2F2ZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuY3VlcyA9IFtdO1xuICAgIHRoaXMud2F2ZVNwYXduVGltZXIgPSAxLjY7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcblxuICAgIC8vIEVudGVyIGludGVyYWN0aXZlIHR1dG9yaWFsIHN0ZXAgMVxuICAgIHRoaXMuc2NyZWVuID0gJ3R1dG9yaWFsJztcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgdGhpcy5tb2RhbEd1YXJkVGltZXIgPSAwLjI1O1xuICAgIHRoaXMudXBkYXRlVHV0b3JpYWxVSSgpO1xuICAgIHRoaXMuc3luY092ZXJsYXlzKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICB9XG5cbiAgcHVibGljIGFkdmFuY2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICd0dXRvcmlhbCcpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB0aGlzLndhdmVzID0gW107XG4gICAgICB0aGlzLnNwYXduVHV0b3JpYWxXYXZlKCk7XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVUkoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3R1dG9yaWFsJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLndhdmVzID0gW107XG4gICAgdGhpcy53YXZlU3Bhd25UaW1lciA9IDEuNTtcbiAgICB0aGlzLnN5bmNPdmVybGF5cygpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduVHV0b3JpYWxXYXZlKCk6IHZvaWQge1xuICAgIHRoaXMud2F2ZXMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0V2F2ZUlkKyssXG4gICAgICByZWxYOiBNYXRoLm1pbih0aGlzLndpZHRoICogMC40OCwgMzYwKSxcbiAgICAgIHNwZWVkOiAxMzUsXG4gICAgICBhbXBsaXR1ZGU6IDE2LFxuICAgICAgaW50ZW5zaXR5OiAxLFxuICAgICAgc3RhdGU6ICdhcHByb2FjaGluZycsXG4gICAgICBpc1R1dG9yaWFsOiB0cnVlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUdXRvcmlhbFVJKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgdGhpcy51aS50dXRvcmlhbFN0ZXBCYWRnZS50ZXh0Q29udGVudCA9ICdUVVRPUklBTCAxIC8gMic7XG4gICAgICB0aGlzLnVpLnR1dG9yaWFsVGl0bGUudGV4dENvbnRlbnQgPSAnUmlkZSB0aGUgQW5jaWVudCBDTUIgUGhvdG9uJztcbiAgICAgIHRoaXMudWkudHV0b3JpYWxCb2R5LnRleHRDb250ZW50ID1cbiAgICAgICAgJ1lvdSBhcmUgcmlkaW5nIGEgYmVhbSBvZiBsaWdodCBlbWl0dGVkIDM4MCwwMDAgeWVhcnMgYWZ0ZXIgdGhlIEJpZyBCYW5nLiBBcyB5b3UgZmx5IGZvcndhcmQsIHdhdGNoIHRoZSB2ZXJ0aWNhbCBncmlkbGluZXMgYmVoaW5kIHlvdSBzdHJldGNoIGFwYXJ0XHUyMDE0dGhhdCBpcyBzcGFjZSBleHBhbmRpbmchJztcbiAgICAgIHRoaXMudWkudHV0b3JpYWxQcm9tcHQudGV4dENvbnRlbnQgPSAnR29hbDogUmVhY2ggRWFydGggdG9kYXkgYXQgMTMuOCBHeXIgKDQ2LjUgR2x5KSc7XG4gICAgICB0aGlzLnVpLmJ0blR1dG9yaWFsTmV4dC50ZXh0Q29udGVudCA9ICdORVhUOiBUUlkgQSBCT09TVCc7XG4gICAgICB0aGlzLnVpLmJ0blR1dG9yaWFsTmV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS50dXRvcmlhbFN0ZXBCYWRnZS50ZXh0Q29udGVudCA9ICdUVVRPUklBTCAyIC8gMic7XG4gICAgICB0aGlzLnVpLnR1dG9yaWFsVGl0bGUudGV4dENvbnRlbnQgPSAnQm9vc3QgVGhyb3VnaCBDb3NtaWMgRGVuc2l0eSBXYXZlcyc7XG4gICAgICB0aGlzLnVpLnR1dG9yaWFsQm9keS50ZXh0Q29udGVudCA9XG4gICAgICAgICdBIGdsb3dpbmcgQ29zbWljIERlbnNpdHkgV2F2ZSBpcyBhcHByb2FjaGluZyEgV2FpdCB1bnRpbCBpdHMgcmluZyB0dXJucyBnb2xkIG5lYXIgeW91ciBwaG90b24sIHRoZW4gdHJpZ2dlciBhIGJvb3N0IHRvIHN1cmYgdGhyb3VnaCB3aXRoIGFuIGluZGlnbyBzaG9ja3dhdmUuJztcbiAgICAgIHRoaXMudWkudHV0b3JpYWxQcm9tcHQudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICA/ICdUQVAgYW55d2hlcmUgd2hlbiB0aGUgcmluZyBnbG93cyBHT0xEISdcbiAgICAgICAgOiAnUHJlc3MgU1BBQ0Ugb3IgQ0xJQ0sgd2hlbiB0aGUgcmluZyBnbG93cyBHT0xEISc7XG4gICAgICB0aGlzLnVpLmJ0blR1dG9yaWFsTmV4dC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckJvb3N0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ21pbGVzdG9uZScpIHtcbiAgICAgIGlmICh0aGlzLm1vZGFsR3VhcmRUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuZGlzbWlzc01pbGVzdG9uZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3N1bW1hcnknKSB7XG4gICAgICBpZiAodGhpcy5tb2RhbEd1YXJkVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICBpZiAodGhpcy5tb2RhbEd1YXJkVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmFkdmFuY2VUdXRvcmlhbCgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmJvb3N0Q29vbGRvd24gPiAwKSByZXR1cm47XG4gICAgdGhpcy5ib29zdENvb2xkb3duID0gQk9PU1RfQ09PTERPV05fU0VDO1xuXG4gICAgLy8gUHVsc2UgdGhlIGJvb3N0IHBpbGwgYnV0dG9uIHZpc3VhbGx5XG4gICAgdGhpcy51aS5idG5Cb29zdC5jbGFzc0xpc3QuYWRkKCdhY3RpdmUtcHVsc2UnKTtcbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB0aGlzLnVpLmJ0bkJvb3N0LmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZS1wdWxzZScpLCAxNDApO1xuXG4gICAgLy8gRmluZCBjbG9zZXN0IGFwcHJvYWNoaW5nIHdhdmUgd2l0aGluIHJlc29uYW5jZSB3aW5kb3dcbiAgICBsZXQgYmVzdFdhdmU6IERlbnNpdHlXYXZlIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCB3YXZlIG9mIHRoaXMud2F2ZXMpIHtcbiAgICAgIGlmICh3YXZlLnN0YXRlICE9PSAnYXBwcm9hY2hpbmcnKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmFicyh3YXZlLnJlbFgpO1xuICAgICAgaWYgKGRpc3QgPD0gUkVTT05BTkNFX1dJTkRPV19QWCAmJiBkaXN0IDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkaXN0O1xuICAgICAgICBiZXN0V2F2ZSA9IHdhdmU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGJlc3RXYXZlKSB7XG4gICAgICBiZXN0V2F2ZS5zdGF0ZSA9ICdib29zdGVkJztcbiAgICAgIGNvbnN0IGlzUGVyZmVjdCA9IGJlc3REaXN0IDw9IFBFUkZFQ1RfV0lORE9XX1BYO1xuICAgICAgdGhpcy5ib29zdFRpbWVyID0gaXNQZXJmZWN0ID8gMC43MiA6IDAuNTI7XG4gICAgICB0aGlzLmRyYWdUaW1lciA9IDA7XG5cbiAgICAgIGlmIChiZXN0V2F2ZS5pc1R1dG9yaWFsKSB7XG4gICAgICAgIHRoaXMuc3Bhd25JbmRpZ29TaG9ja3dhdmUodHJ1ZSk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcygyMiwgJyM1N2U4ZmYnLCAnI2ZmZDQ3MCcpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCb29zdENoaW1lKDIpO1xuICAgICAgICB0aGlzLmFkZEN1ZSh0aGlzLnBob3RvblgsIHRoaXMucGhvdG9uWSAtIDQ2LCAnUkVTT05BTkNFIEJPT1NUIScsICdKb3VybmV5IFN0YXJ0aW5nLi4uJywgJyM1N2U4ZmYnKTtcbiAgICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHRoaXMud2F2ZXNCb29zdGVkICs9IDE7XG4gICAgICB0aGlzLndhdmVzVG90YWwgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcblxuICAgICAgY29uc3QgbXVsdCA9IE1hdGgubWluKDQsIDEgKyBNYXRoLmZsb29yKHRoaXMuc3RyZWFrIC8gMykpO1xuICAgICAgY29uc3QgcHRzID0gKGlzUGVyZmVjdCA/IDI1MCA6IDE1MCkgKiBtdWx0O1xuICAgICAgdGhpcy5zY29yZSArPSBwdHM7XG5cbiAgICAgIHRoaXMuc3Bhd25JbmRpZ29TaG9ja3dhdmUoaXNQZXJmZWN0KTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyhpc1BlcmZlY3QgPyAyNCA6IDE2LCAnIzdhNmRmZicsICcjNTdlOGZmJyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCb29zdENoaW1lKHRoaXMuc3RyZWFrKTtcblxuICAgICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09ICd1bmRlZmluZWQnICYmIG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoaXNQZXJmZWN0ID8gMTggOiAxMCk7XG4gICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgIC8vIElnbm9yZSB1bnN1cHBvcnRlZCBoYXB0aWNzXG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5hZGRDdWUoXG4gICAgICAgIHRoaXMucGhvdG9uWCxcbiAgICAgICAgdGhpcy5waG90b25ZIC0gNDQsXG4gICAgICAgIGlzUGVyZmVjdCA/IGBQRVJGRUNUISArJHtwdHN9YCA6IGBHUkVBVCEgKyR7cHRzfWAsXG4gICAgICAgIHRoaXMuc3RyZWFrID49IDIgPyBgUkVTT05BTkNFIFx1MDBENyR7dGhpcy5zdHJlYWt9YCA6IHVuZGVmaW5lZCxcbiAgICAgICAgaXNQZXJmZWN0ID8gJyNmZmQ0NzAnIDogJyM1N2U4ZmYnLFxuICAgICAgKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIE9mZi1iZWF0IGdlbnRsZSBzdXJnZSAoZG9lc24ndCBwdW5pc2ggaGVhdmlseSwgZW5jb3VyYWdlcyB0aW1pbmcpXG4gICAgICB0aGlzLmJvb3N0VGltZXIgPSBNYXRoLm1heCh0aGlzLmJvb3N0VGltZXIsIDAuMjIpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5V2hvb3NoKCk7XG4gICAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMucGhvdG9uWCxcbiAgICAgICAgeTogdGhpcy5waG90b25ZLFxuICAgICAgICByYWRpdXM6IDE0LFxuICAgICAgICBtYXhSYWRpdXM6IDU2LFxuICAgICAgICBhbHBoYTogMC40NSxcbiAgICAgICAgY29sb3I6ICdyZ2JhKDEzMCwgMTUyLCAyNTUsIDAuNzUpJyxcbiAgICAgICAgbGluZVdpZHRoOiAyLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkluZGlnb1Nob2Nrd2F2ZShpc1BlcmZlY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICAvLyBWaWJyYW50IGluZGlnbyBzaG9ja3dhdmUgcmluZyArIGNyaXNwIGlubmVyIGN5YW4gaGFybW9uaWMgcmluZ1xuICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHtcbiAgICAgIHg6IHRoaXMucGhvdG9uWCxcbiAgICAgIHk6IHRoaXMucGhvdG9uWSxcbiAgICAgIHJhZGl1czogMTYsXG4gICAgICBtYXhSYWRpdXM6IGlzUGVyZmVjdCA/IDE4NSA6IDE0MCxcbiAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgY29sb3I6ICcjNmI1Y2ZmJyxcbiAgICAgIGxpbmVXaWR0aDogaXNQZXJmZWN0ID8gNS41IDogNCxcbiAgICB9KTtcbiAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7XG4gICAgICB4OiB0aGlzLnBob3RvblgsXG4gICAgICB5OiB0aGlzLnBob3RvblksXG4gICAgICByYWRpdXM6IDEwLFxuICAgICAgbWF4UmFkaXVzOiBpc1BlcmZlY3QgPyAxMzUgOiA5OCxcbiAgICAgIGFscGhhOiAwLjksXG4gICAgICBjb2xvcjogaXNQZXJmZWN0ID8gJyNmZmQ0NzAnIDogJyM1N2U4ZmYnLFxuICAgICAgbGluZVdpZHRoOiAyLjUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3RQYXJ0aWNsZXMoY291bnQ6IG51bWJlciwgYzE6IHN0cmluZywgYzI6IHN0cmluZyk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKGkgLyBjb3VudCkgKiBNYXRoLlBJICogMiArIE1hdGgucmFuZG9tKCkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxOTA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy5waG90b25YLFxuICAgICAgICB5OiB0aGlzLnBob3RvblksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkIC0gMzUsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIG1heExpZmU6IDAuOCxcbiAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAyLjgsXG4gICAgICAgIGNvbG9yOiBpICUgMiA9PT0gMCA/IGMxIDogYzIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkZEN1ZSh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBzdWJ0ZXh0OiBzdHJpbmcgfCB1bmRlZmluZWQsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmN1ZXMucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ5OiAtNDIsXG4gICAgICB0ZXh0LFxuICAgICAgc3VidGV4dCxcbiAgICAgIGNvbG9yLFxuICAgICAgbGlmZTogMS4wNSxcbiAgICAgIG1heExpZmU6IDEuMDUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5NaWxlc3RvbmUobXM6IE1pbGVzdG9uZURlZik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTWlsZXN0b25lID0gbXM7XG4gICAgdGhpcy5wZW5kaW5nTWlsZXN0b25lID0gbnVsbDtcbiAgICB0aGlzLnNob3duTWlsZXN0b25lcy5hZGQobXMuaWQpO1xuICAgIHRoaXMuc2NyZWVuID0gJ21pbGVzdG9uZSc7XG4gICAgdGhpcy5tb2RhbEd1YXJkVGltZXIgPSAwLjQ7XG5cbiAgICBjb25zdCBjb3NtbyA9IGNvbXB1dGVDb3Ntb2xvZ3kodGhpcy5wcm9ncmVzcyk7XG4gICAgdGhpcy51aS5taWxlc3RvbmVCYWRnZS50ZXh0Q29udGVudCA9IG1zLmJhZGdlO1xuICAgIHRoaXMudWkubWlsZXN0b25lVGltZVRhZy50ZXh0Q29udGVudCA9IGAke2Nvc21vLmxpZ2h0VHJhdmVsR3lyLnRvRml4ZWQoMSl9IEd5ciBcdTIwMjIgJHtjb3Ntby5jb21vdmluZ0dseS50b0ZpeGVkKDEpfSBHbHlgO1xuICAgIHRoaXMudWkubWlsZXN0b25lVGl0bGUudGV4dENvbnRlbnQgPSBtcy50aXRsZTtcbiAgICB0aGlzLnVpLm1pbGVzdG9uZUJvZHkudGV4dENvbnRlbnQgPSBtcy5ib2R5O1xuICAgIHRoaXMudWkubWlsZXN0b25lUmVhbHdvcmxkLnRleHRDb250ZW50ID0gbXMucmVhbFdvcmxkO1xuXG4gICAgY29uc3QgbWF4QmFyID0gTWF0aC5tYXgoMTIsIGNvc21vLmNvbW92aW5nR2x5ICogMS4wNSk7XG4gICAgdGhpcy51aS5tc0JhckxpZ2h0LnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoNiwgKGNvc21vLmxpZ2h0VHJhdmVsR3lyIC8gbWF4QmFyKSAqIDEwMCkudG9GaXhlZCgxKX0lYDtcbiAgICB0aGlzLnVpLm1zQmFyQ29tb3Zpbmcuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCgxMiwgKGNvc21vLmNvbW92aW5nR2x5IC8gbWF4QmFyKSAqIDEwMCkudG9GaXhlZCgxKX0lYDtcbiAgICB0aGlzLnVpLm1zVmFsTGlnaHQudGV4dENvbnRlbnQgPSBgJHtjb3Ntby5saWdodFRyYXZlbEd5ci50b0ZpeGVkKDEpfSBHbHlgO1xuICAgIHRoaXMudWkubXNWYWxDb21vdmluZy50ZXh0Q29udGVudCA9IGAke2Nvc21vLmNvbW92aW5nR2x5LnRvRml4ZWQoMSl9IEdseWA7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICAgIHRoaXMuc3luY092ZXJsYXlzKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc01pbGVzdG9uZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdtaWxlc3RvbmUnKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVNaWxlc3RvbmUgPSBudWxsO1xuICAgIHRoaXMuc2xvd01vRmFjdG9yID0gMTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAvLyBQdXNoIGFueSB3YXZlIHJpZ2h0IG9uIHRvcCBvZiB0aGUgcGhvdG9uIHNsaWdodGx5IGZvcndhcmQgc28gdGhlIHBsYXllciBnZXRzIGEgZmFpciBicmVhdGhcbiAgICBmb3IgKGNvbnN0IHcgb2YgdGhpcy53YXZlcykge1xuICAgICAgaWYgKHcuc3RhdGUgPT09ICdhcHByb2FjaGluZycgJiYgdy5yZWxYID4gLTQwICYmIHcucmVsWCA8IDE4MCkge1xuICAgICAgICB3LnJlbFggPSAyMjA7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuc3luY092ZXJsYXlzKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlSm91cm5leSgpOiB2b2lkIHtcbiAgICB0aGlzLnByb2dyZXNzID0gMTtcbiAgICB0aGlzLnNjcmVlbiA9ICdzdW1tYXJ5JztcbiAgICB0aGlzLm1vZGFsR3VhcmRUaW1lciA9IDAuNDU7XG4gICAgdGhpcy5zbG93TW9GYWN0b3IgPSAxO1xuXG4gICAgLy8gQm9udXMgZm9yIGNvbXBsZXRpbmcgdGhlIDQ2LjUgR2x5IGhvcml6b25cbiAgICB0aGlzLnNjb3JlICs9IDUwMDtcbiAgICBjb25zdCBpc05ld0Jlc3QgPSB0aGlzLnNjb3JlID4gdGhpcy5zYXZlRGF0YS5iZXN0U2NvcmU7XG4gICAgaWYgKGlzTmV3QmVzdCkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIH1cbiAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZFJ1bnMgKz0gMTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgncGhvdG9uX2hvcml6b25fc2F2ZScsIHRoaXMuc2F2ZURhdGEpLmNhdGNoKCgpID0+IHt9KTtcblxuICAgIHRoaXMudWkuc3VtU2NvcmUudGV4dENvbnRlbnQgPSB0aGlzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgdGhpcy51aS5zdW1XYXZlcy50ZXh0Q29udGVudCA9IGAke3RoaXMud2F2ZXNCb29zdGVkfSAvICR7TWF0aC5tYXgodGhpcy53YXZlc1RvdGFsLCB0aGlzLndhdmVzQm9vc3RlZCl9YDtcbiAgICB0aGlzLnVpLnN1bVN0cmVhay50ZXh0Q29udGVudCA9IGAke3RoaXMuYmVzdFN0cmVha31gO1xuICAgIHRoaXMudWkuc3VtQmVzdC50ZXh0Q29udGVudCA9IHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG5cbiAgICB0aGlzLnNwYXduSW5kaWdvU2hvY2t3YXZlKHRydWUpO1xuICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcygzMiwgJyNmZmQ0NzAnLCAnIzU3ZThmZicpO1xuICAgIHRoaXMuYXVkaW8ucGxheVZpY3RvcnkoKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMudXBkYXRlVGl0bGVCZXN0U2NvcmUoKTtcbiAgICB0aGlzLnN5bmNPdmVybGF5cygpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLnN5bmNNdXRlSWNvbigpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVJY29uKCk6IHZvaWQge1xuICAgIHRoaXMudWkubXV0ZUljb24udGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNPdmVybGF5cygpOiB2b2lkIHtcbiAgICB0aGlzLnVpLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy51aS5odWQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScpO1xuICAgIHRoaXMudWkudHV0b3JpYWxPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuc2NyZWVuICE9PSAndHV0b3JpYWwnKTtcbiAgICB0aGlzLnVpLm1pbGVzdG9uZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5zY3JlZW4gIT09ICdtaWxlc3RvbmUnKTtcbiAgICB0aGlzLnVpLnN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRoaXMuc2NyZWVuICE9PSAnc3VtbWFyeScpO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIGR0KSk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuXG4gICAgaWYgKHRoaXMubW9kYWxHdWFyZFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5tb2RhbEd1YXJkVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLm1vZGFsR3VhcmRUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmJvb3N0Q29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmJvb3N0Q29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmJvb3N0Q29vbGRvd24gLSBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIC8vIFZpc3VhbCBlZmZlY3RzIGFsd2F5cyBhbmltYXRlIHNtb290aGx5XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcbiAgICB0aGlzLnVwZGF0ZVZpc3VhbEVmZmVjdHMoY2xhbXBlZER0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIGxpdmluZyBjb3Ntb2xvZ3kgcHJldmlldyBvbiB0aXRsZSBzY3JlZW5cbiAgICAgIHRoaXMuc2Nyb2xsRGlzdGFuY2UgKz0gNzAgKiBjbGFtcGVkRHQ7XG4gICAgICB0aGlzLnByb2dyZXNzID0gKE1hdGguc2luKHRoaXMudGltZSAqIDAuMTYpICogMC41ICsgMC41KSAqIDAuNjU7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnbWlsZXN0b25lJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ3N1bW1hcnknKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnKSB7XG4gICAgICB0aGlzLnNjcm9sbERpc3RhbmNlICs9IDExMCAqIGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgICAvLyBTbG93bHkgZ2xpZGUgZm9yd2FyZCB0byBzaG93IGdyaWRsaW5lcyBzdHJldGNoaW5nIGJlaGluZCBwaG90b25cbiAgICAgICAgdGhpcy5wcm9ncmVzcyA9IE1hdGgubWluKDAuMDU1LCB0aGlzLnByb2dyZXNzICsgMC4wMDggKiBjbGFtcGVkRHQpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgICB0aGlzLnByb2dyZXNzID0gTWF0aC5taW4oMC4wOCwgdGhpcy5wcm9ncmVzcyArIDAuMDA0ICogY2xhbXBlZER0KTtcbiAgICAgICAgdGhpcy51cGRhdGVXYXZlcyhjbGFtcGVkRHQsIHRydWUpO1xuICAgICAgICBpZiAodGhpcy53YXZlcy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICB0aGlzLnNwYXduVHV0b3JpYWxXYXZlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIGdhbWVwbGF5ICgncGxheWluZycpXG4gICAgLy8gSGFuZGxlIHNtb290aCBzbG93LW1vdGlvbiBlYXNlLWluIGJlZm9yZSBvcGVuaW5nIGFuIGVkdWNhdGlvbmFsIG1pbGVzdG9uZSBwb3AtdXBcbiAgICBpZiAodGhpcy5wZW5kaW5nTWlsZXN0b25lKSB7XG4gICAgICB0aGlzLnNsb3dNb0ZhY3RvciA9IE1hdGgubWF4KDAuMDgsIHRoaXMuc2xvd01vRmFjdG9yIC0gY2xhbXBlZER0ICogMi4yKTtcbiAgICAgIGlmICh0aGlzLnNsb3dNb0ZhY3RvciA8PSAwLjEpIHtcbiAgICAgICAgdGhpcy5vcGVuTWlsZXN0b25lKHRoaXMucGVuZGluZ01pbGVzdG9uZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zbG93TW9GYWN0b3IgPSBNYXRoLm1pbigxLCB0aGlzLnNsb3dNb0ZhY3RvciArIGNsYW1wZWREdCAqIDMuMCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc2ltRHQgPSBjbGFtcGVkRHQgKiB0aGlzLnNsb3dNb0ZhY3RvcjtcblxuICAgIGlmICh0aGlzLmJvb3N0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmJvb3N0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmJvb3N0VGltZXIgLSBzaW1EdCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmRyYWdUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuZHJhZ1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5kcmFnVGltZXIgLSBzaW1EdCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc3BlZWRNdWx0ID1cbiAgICAgIDEuMCArXG4gICAgICAodGhpcy5ib29zdFRpbWVyID4gMCA/IDAuNTUgOiAwKSAtXG4gICAgICAodGhpcy5kcmFnVGltZXIgPiAwID8gMC4zNSA6IDApO1xuXG4gICAgdGhpcy5zY3JvbGxEaXN0YW5jZSArPSAyMTAgKiBzcGVlZE11bHQgKiBzaW1EdDtcbiAgICB0aGlzLnByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5wcm9ncmVzcyArIEJBU0VfUFJPR1JFU1NfUEVSX1NFQyAqIHNwZWVkTXVsdCAqIHNpbUR0KTtcblxuICAgIC8vIENoZWNrIGVkdWNhdGlvbmFsIG1pbGVzdG9uZXNcbiAgICBpZiAoIXRoaXMucGVuZGluZ01pbGVzdG9uZSkge1xuICAgICAgZm9yIChjb25zdCBtcyBvZiBNSUxFU1RPTkVTKSB7XG4gICAgICAgIGlmICghdGhpcy5zaG93bk1pbGVzdG9uZXMuaGFzKG1zLmlkKSAmJiB0aGlzLnByb2dyZXNzID49IG1zLnRyaWdnZXJQcm9ncmVzcykge1xuICAgICAgICAgIHRoaXMucGVuZGluZ01pbGVzdG9uZSA9IG1zO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gJiBhZHZhbmNlIENvc21pYyBEZW5zaXR5IFdhdmVzXG4gICAgaWYgKCF0aGlzLnBlbmRpbmdNaWxlc3RvbmUgJiYgdGhpcy5wcm9ncmVzcyA8IDAuOTYpIHtcbiAgICAgIHRoaXMud2F2ZVNwYXduVGltZXIgLT0gc2ltRHQ7XG4gICAgICBpZiAodGhpcy53YXZlU3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25EZW5zaXR5V2F2ZSgpO1xuICAgICAgICAvLyBDb21mb3J0YWJsZSwgcmh5dGhtaWMgc3BhY2luZyAofjIuNHMgdG8gMy4xcykgc28gc3R1ZGVudHMgY2FuIHJlYWQgJiBlbmpveVxuICAgICAgICB0aGlzLndhdmVTcGF3blRpbWVyID0gMi4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjc1O1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVdhdmVzKHNpbUR0LCBmYWxzZSk7XG5cbiAgICBpZiAodGhpcy5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlSm91cm5leSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRGVuc2l0eVdhdmUoKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlZWQgPSAyMTUgKyB0aGlzLnByb2dyZXNzICogNzUgKyBNYXRoLnJhbmRvbSgpICogMjU7XG4gICAgdGhpcy53YXZlcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRXYXZlSWQrKyxcbiAgICAgIHJlbFg6IHRoaXMud2lkdGggLSB0aGlzLnBob3RvblggKyA5MCxcbiAgICAgIHNwZWVkLFxuICAgICAgYW1wbGl0dWRlOiAxNiArIE1hdGgucmFuZG9tKCkgKiA4LFxuICAgICAgaW50ZW5zaXR5OiAwLjg1ICsgTWF0aC5yYW5kb20oKSAqIDAuMyxcbiAgICAgIHN0YXRlOiAnYXBwcm9hY2hpbmcnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXYXZlcyhkdDogbnVtYmVyLCBpc1R1dG9yaWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlZWRCb29zdCA9IHRoaXMuYm9vc3RUaW1lciA+IDAgPyAxLjI1IDogMS4wO1xuICAgIGZvciAoY29uc3Qgd2F2ZSBvZiB0aGlzLndhdmVzKSB7XG4gICAgICB3YXZlLnJlbFggLT0gd2F2ZS5zcGVlZCAqIHNwZWVkQm9vc3QgKiBkdDtcblxuICAgICAgaWYgKHdhdmUuc3RhdGUgPT09ICdhcHByb2FjaGluZycgJiYgd2F2ZS5yZWxYIDwgLVJFU09OQU5DRV9XSU5ET1dfUFgpIHtcbiAgICAgICAgd2F2ZS5zdGF0ZSA9ICdtaXNzZWQnO1xuICAgICAgICBpZiAoaXNUdXRvcmlhbCkge1xuICAgICAgICAgIHRoaXMuYWRkQ3VlKHRoaXMucGhvdG9uWCwgdGhpcy5waG90b25ZIC0gNDAsICdUcnkgQWdhaW4hJywgJ0Jvb3N0IHdoZW4gdGhlIHJpbmcgZ2xvd3MgZ29sZCcsICcjZmZkNDcwJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy53YXZlc1RvdGFsICs9IDE7XG4gICAgICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgICAgIHRoaXMuZHJhZ1RpbWVyID0gMC43NTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlEcmFnKCk7XG4gICAgICAgICAgdGhpcy5hZGRDdWUodGhpcy5waG90b25YLCB0aGlzLnBob3RvblkgLSA0MCwgJ0dSQVZJVFkgRFJBRycsICdCb29zdCBvbiB0aGUgZ29sZCByaW5nJywgJyNmZmFiNzAnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMud2F2ZXMgPSB0aGlzLndhdmVzLmZpbHRlcigodykgPT4gdy5yZWxYID4gLXRoaXMucGhvdG9uWCAtIDEyMCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVZpc3VhbEVmZmVjdHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnNob2Nrd2F2ZXMpIHtcbiAgICAgIGNvbnN0IGdyb3cgPSAoci5tYXhSYWRpdXMgLSByLnJhZGl1cykgKiBNYXRoLm1pbigxLCBkdCAqIDYuNSkgKyAxMjAgKiBkdDtcbiAgICAgIHIucmFkaXVzICs9IGdyb3c7XG4gICAgICByLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHIucmFkaXVzIC8gci5tYXhSYWRpdXMpO1xuICAgIH1cbiAgICB0aGlzLnNob2Nrd2F2ZXMgPSB0aGlzLnNob2Nrd2F2ZXMuZmlsdGVyKChyKSA9PiByLmFscGhhID4gMC4wMik7XG5cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSAwLjk2O1xuICAgICAgcC52eSAqPSAwLjk2O1xuICAgICAgcC5saWZlIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLnBhcnRpY2xlcyA9IHRoaXMucGFydGljbGVzLmZpbHRlcigocCkgPT4gcC5saWZlID4gMCk7XG5cbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jdWVzKSB7XG4gICAgICBjLnkgKz0gYy52eSAqIGR0O1xuICAgICAgYy5saWZlIC09IGR0O1xuICAgIH1cbiAgICB0aGlzLmN1ZXMgPSB0aGlzLmN1ZXMuZmlsdGVyKChjKSA9PiBjLmxpZmUgPiAwKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvc21vID0gY29tcHV0ZUNvc21vbG9neSh0aGlzLnByb2dyZXNzKTtcbiAgICB0aGlzLnVpLmh1ZExpZ2h0VGltZS50ZXh0Q29udGVudCA9IGAke2Nvc21vLmxpZ2h0VHJhdmVsR3lyLnRvRml4ZWQoMil9IEd5cmA7XG4gICAgdGhpcy51aS5odWRMaWdodERpc3QudGV4dENvbnRlbnQgPSBgJHtjb3Ntby5saWdodFRyYXZlbEd5ci50b0ZpeGVkKDEpfSBHbHkgZmxvd25gO1xuICAgIHRoaXMudWkuaHVkQ29tb3ZpbmcudGV4dENvbnRlbnQgPSBgJHtjb3Ntby5jb21vdmluZ0dseS50b0ZpeGVkKDEpfSBHbHlgO1xuICAgIHRoaXMudWkuaHVkU3RyZXRjaC50ZXh0Q29udGVudCA9IGAke2Nvc21vLnN0cmV0Y2hSYXRpby50b0ZpeGVkKDIpfVx1MDBEN2A7XG4gICAgdGhpcy51aS5odWRFcG9jaC50ZXh0Q29udGVudCA9IGNvc21vLmVwb2NoTmFtZTtcblxuICAgIHRoaXMudWkuaHVkU2NvcmUudGV4dENvbnRlbnQgPSB0aGlzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgaWYgKHRoaXMuc3RyZWFrID49IDIpIHtcbiAgICAgIHRoaXMudWkuaHVkU3RyZWFrLnRleHRDb250ZW50ID0gYFx1MDBENyR7dGhpcy5zdHJlYWt9YDtcbiAgICAgIHRoaXMudWkuaHVkU3RyZWFrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVpLmh1ZFN0cmVhay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHRoaXMucHJvZ3Jlc3MgKiAxMDApO1xuICAgIHRoaXMudWkuaHVkUHJvZ3Jlc3NQY3QudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG4gICAgdGhpcy51aS5odWRQcm9ncmVzc0ZpbGwuc3R5bGUud2lkdGggPSBgJHsodGhpcy5wcm9ncmVzcyAqIDEwMCkudG9GaXhlZCgxKX0lYDtcblxuICAgIGNvbnN0IGRvdHMgPSB0aGlzLnVpLmh1ZFByb2dyZXNzTWFya2Vycy5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnByb2dyZXNzLWRvdCcpO1xuICAgIGRvdHMuZm9yRWFjaCgoZG90KSA9PiB7XG4gICAgICBjb25zdCBpZCA9IGRvdC5kYXRhc2V0Lm1zSWQ7XG4gICAgICBpZiAoaWQgJiYgdGhpcy5zaG93bk1pbGVzdG9uZXMuaGFzKGlkKSkge1xuICAgICAgICBkb3QuY2xhc3NMaXN0LmFkZCgncGFzc2VkJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkb3QuY2xhc3NMaXN0LnJlbW92ZSgncGFzc2VkJyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yID09PSAndW5kZWZpbmVkJyB8fCAhbmF2aWdhdG9yLmdldEdhbWVwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgIGxldCBwcmVzc2VkID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzFdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzddPy5wcmVzc2VkKSB7XG4gICAgICAgIHByZXNzZWQgPSB0cnVlO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHByZXNzZWQgJiYgIXRoaXMubGFzdEdhbWVwYWRQcmVzc2VkKSB7XG4gICAgICB0aGlzLnRyaWdnZXJCb29zdCgpO1xuICAgIH1cbiAgICB0aGlzLmxhc3RHYW1lcGFkUHJlc3NlZCA9IHByZXNzZWQ7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuY3R4LCB7XG4gICAgICB3aWR0aDogdGhpcy53aWR0aCxcbiAgICAgIGhlaWdodDogdGhpcy5oZWlnaHQsXG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgICBwcm9ncmVzczogdGhpcy5wcm9ncmVzcyxcbiAgICAgIHBob3Rvblg6IHRoaXMucGhvdG9uWCxcbiAgICAgIHBob3Rvblk6IHRoaXMucGhvdG9uWSxcbiAgICAgIGJvb3N0VGltZXI6IHRoaXMuYm9vc3RUaW1lcixcbiAgICAgIGRyYWdUaW1lcjogdGhpcy5kcmFnVGltZXIsXG4gICAgICBzbG93TW9GYWN0b3I6IHRoaXMuc2xvd01vRmFjdG9yLFxuICAgICAgc2Nyb2xsRGlzdGFuY2U6IHRoaXMuc2Nyb2xsRGlzdGFuY2UsXG4gICAgICByZXNvbmFuY2VXaW5kb3c6IFJFU09OQU5DRV9XSU5ET1dfUFgsXG4gICAgICB3YXZlczogdGhpcy53YXZlcyxcbiAgICAgIHNob2Nrd2F2ZXM6IHRoaXMuc2hvY2t3YXZlcyxcbiAgICAgIHBhcnRpY2xlczogdGhpcy5wYXJ0aWNsZXMsXG4gICAgICBjdWVzOiB0aGlzLmN1ZXMsXG4gICAgICBtYXJrZXJzOiB0aGlzLm1hcmtlcnMsXG4gICAgICBpc1RpdGxlOiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSAxIC8gNjA7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyBkdCkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQcm9ncmVzc0ZvclRlc3QocDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wcm9ncmVzcyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHApKTtcbiAgICBpZiAodGhpcy5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlSm91cm5leSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIGdldFB1YmxpY1N0YXRlKCkge1xuICAgIGNvbnN0IGNvc21vID0gY29tcHV0ZUNvc21vbG9neSh0aGlzLnByb2dyZXNzKTtcbiAgICBjb25zdCBjb250cmFjdFNjcmVlbiA9XG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJ1xuICAgICAgICA/ICd0aXRsZSdcbiAgICAgICAgOiB0aGlzLnNjcmVlbiA9PT0gJ3N1bW1hcnknXG4gICAgICAgICAgPyAnZ2FtZW92ZXInXG4gICAgICAgICAgOiAncGxheWluZyc7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiBjb250cmFjdFNjcmVlbixcbiAgICAgIHBoYXNlOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IDEsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogdGhpcy5waG90b25YLFxuICAgICAgICB5OiB0aGlzLnBob3RvblksXG4gICAgICAgIHByb2dyZXNzOiBOdW1iZXIodGhpcy5wcm9ncmVzcy50b0ZpeGVkKDQpKSxcbiAgICAgICAgc3BlZWQ6IHRoaXMuYm9vc3RUaW1lciA+IDAgPyAxLjU1IDogdGhpcy5kcmFnVGltZXIgPiAwID8gMC42NSA6IDEuMCxcbiAgICAgICAgYm9vc3RUaW1lcjogTnVtYmVyKHRoaXMuYm9vc3RUaW1lci50b0ZpeGVkKDMpKSxcbiAgICAgIH0sXG4gICAgICBsaWdodFRyYXZlbEd5cjogTnVtYmVyKGNvc21vLmxpZ2h0VHJhdmVsR3lyLnRvRml4ZWQoMikpLFxuICAgICAgY29tb3ZpbmdHbHk6IE51bWJlcihjb3Ntby5jb21vdmluZ0dseS50b0ZpeGVkKDIpKSxcbiAgICAgIHN0cmV0Y2hSYXRpbzogTnVtYmVyKGNvc21vLnN0cmV0Y2hSYXRpby50b0ZpeGVkKDIpKSxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICB3YXZlc0Jvb3N0ZWQ6IHRoaXMud2F2ZXNCb29zdGVkLFxuICAgICAgd2F2ZXNUb3RhbDogdGhpcy53YXZlc1RvdGFsLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIGFjdGl2ZU1pbGVzdG9uZUlkOiB0aGlzLmFjdGl2ZU1pbGVzdG9uZT8uaWQgPz8gbnVsbCxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICB9O1xuICB9XG59XG5cbmV4cG9ydCB7IFRPVEFMX0NPTU9WSU5HX0dMWSwgVE9UQUxfTElHSFRfVFJBVkVMX0dZUiB9O1xuIiwgImltcG9ydCB7IFBob3Rvbkhvcml6b25HYW1lLCB0eXBlIFVJQmluZGluZ3MgfSBmcm9tICcuL2dhbWUnO1xuXG5mdW5jdGlvbiBnZXRFbDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gIGlmICghZWwpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcmVxdWlyZWQgRE9NIGVsZW1lbnQgIyR7aWR9YCk7XG4gIH1cbiAgcmV0dXJuIGVsIGFzIFQ7XG59XG5cbmZ1bmN0aW9uIGNvbGxlY3RVSSgpOiBVSUJpbmRpbmdzIHtcbiAgcmV0dXJuIHtcbiAgICBodWQ6IGdldEVsKCdodWQnKSxcbiAgICB0aXRsZU92ZXJsYXk6IGdldEVsKCd0aXRsZS1vdmVybGF5JyksXG4gICAgdHV0b3JpYWxPdmVybGF5OiBnZXRFbCgndHV0b3JpYWwtb3ZlcmxheScpLFxuICAgIG1pbGVzdG9uZU92ZXJsYXk6IGdldEVsKCdtaWxlc3RvbmUtb3ZlcmxheScpLFxuICAgIHN1bW1hcnlPdmVybGF5OiBnZXRFbCgnc3VtbWFyeS1vdmVybGF5JyksXG4gICAgaHVkTGlnaHRUaW1lOiBnZXRFbCgnaHVkLWxpZ2h0LXRpbWUnKSxcbiAgICBodWRMaWdodERpc3Q6IGdldEVsKCdodWQtbGlnaHQtZGlzdCcpLFxuICAgIGh1ZENvbW92aW5nOiBnZXRFbCgnaHVkLWNvbW92aW5nJyksXG4gICAgaHVkU3RyZXRjaDogZ2V0RWwoJ2h1ZC1zdHJldGNoJyksXG4gICAgaHVkRXBvY2g6IGdldEVsKCdodWQtZXBvY2gnKSxcbiAgICBodWRTY29yZTogZ2V0RWwoJ2h1ZC1zY29yZScpLFxuICAgIGh1ZFN0cmVhazogZ2V0RWwoJ2h1ZC1zdHJlYWsnKSxcbiAgICBodWRQcm9ncmVzc1BjdDogZ2V0RWwoJ2h1ZC1wcm9ncmVzcy1wY3QnKSxcbiAgICBodWRQcm9ncmVzc0ZpbGw6IGdldEVsKCdodWQtcHJvZ3Jlc3MtZmlsbCcpLFxuICAgIGh1ZFByb2dyZXNzTWFya2VyczogZ2V0RWwoJ2h1ZC1wcm9ncmVzcy1tYXJrZXJzJyksXG4gICAgYm9vc3RIaW50VGV4dDogZ2V0RWwoJ2Jvb3N0LWhpbnQtdGV4dCcpLFxuICAgIGJ0bkJvb3N0OiBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1ib29zdCcpLFxuICAgIG11dGVJY29uOiBnZXRFbCgnbXV0ZS1pY29uJyksXG4gICAgdGl0bGVDb250cm9sTm90ZTogZ2V0RWwoJ3RpdGxlLWNvbnRyb2wtbm90ZScpLFxuICAgIHRpdGxlQmVzdFNjb3JlOiBnZXRFbCgndGl0bGUtYmVzdC1zY29yZScpLFxuICAgIHR1dG9yaWFsU3RlcEJhZGdlOiBnZXRFbCgndHV0b3JpYWwtc3RlcC1iYWRnZScpLFxuICAgIHR1dG9yaWFsVGl0bGU6IGdldEVsKCd0dXRvcmlhbC10aXRsZScpLFxuICAgIHR1dG9yaWFsQm9keTogZ2V0RWwoJ3R1dG9yaWFsLWJvZHknKSxcbiAgICB0dXRvcmlhbFByb21wdDogZ2V0RWwoJ3R1dG9yaWFsLXByb21wdCcpLFxuICAgIGJ0blR1dG9yaWFsTmV4dDogZ2V0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tdHV0b3JpYWwtbmV4dCcpLFxuICAgIG1pbGVzdG9uZUJhZGdlOiBnZXRFbCgnbWlsZXN0b25lLWJhZGdlJyksXG4gICAgbWlsZXN0b25lVGltZVRhZzogZ2V0RWwoJ21pbGVzdG9uZS10aW1lLXRhZycpLFxuICAgIG1pbGVzdG9uZVRpdGxlOiBnZXRFbCgnbWlsZXN0b25lLXRpdGxlJyksXG4gICAgbWlsZXN0b25lQm9keTogZ2V0RWwoJ21pbGVzdG9uZS1ib2R5JyksXG4gICAgbXNCYXJMaWdodDogZ2V0RWwoJ21zLWJhci1saWdodCcpLFxuICAgIG1zVmFsTGlnaHQ6IGdldEVsKCdtcy12YWwtbGlnaHQnKSxcbiAgICBtc0JhckNvbW92aW5nOiBnZXRFbCgnbXMtYmFyLWNvbW92aW5nJyksXG4gICAgbXNWYWxDb21vdmluZzogZ2V0RWwoJ21zLXZhbC1jb21vdmluZycpLFxuICAgIG1pbGVzdG9uZVJlYWx3b3JsZDogZ2V0RWwoJ21pbGVzdG9uZS1yZWFsd29ybGQnKSxcbiAgICBzdW1TY29yZTogZ2V0RWwoJ3N1bS1zY29yZScpLFxuICAgIHN1bVdhdmVzOiBnZXRFbCgnc3VtLXdhdmVzJyksXG4gICAgc3VtU3RyZWFrOiBnZXRFbCgnc3VtLXN0cmVhaycpLFxuICAgIHN1bUJlc3Q6IGdldEVsKCdzdW0tYmVzdCcpLFxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIHdpdGggZmFsbGJhY2sgZm9udHMgaWYgbmVlZGVkXG4gICAgfVxuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZ2V0RWw8SFRNTENhbnZhc0VsZW1lbnQ+KCdnYW1lLWNhbnZhcycpO1xuICBjb25zdCB1aSA9IGNvbGxlY3RVSSgpO1xuICBjb25zdCBnYW1lID0gbmV3IFBob3Rvbkhvcml6b25HYW1lKGNhbnZhcywgdWkpO1xuXG4gIC8vIEJ1dHRvbiBiaW5kaW5nc1xuICBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGdhbWUuc3RhcnROZXdSdW4oKTtcbiAgfSk7XG5cbiAgZ2V0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tdHV0b3JpYWwtbmV4dCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGdhbWUuYWR2YW5jZVR1dG9yaWFsKCk7XG4gIH0pO1xuXG4gIGdldEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXNraXAtdHV0b3JpYWwnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICBnYW1lLnNraXBUdXRvcmlhbCgpO1xuICB9KTtcblxuICBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1taWxlc3RvbmUtY29udGludWUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICBnYW1lLmRpc21pc3NNaWxlc3RvbmUoKTtcbiAgfSk7XG5cbiAgZ2V0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcGxheS1hZ2FpbicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGdhbWUuc3RhcnROZXdSdW4oKTtcbiAgfSk7XG5cbiAgZ2V0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGdhbWUudG9nZ2xlTXV0ZSgpO1xuICB9KTtcblxuICB1aS5idG5Cb29zdC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgZ2FtZS50cmlnZ2VyQm9vc3QoKTtcbiAgfSk7XG5cbiAgLy8gRGlyZWN0IGNhbnZhcyBjbGljayAvIHRvdWNoIGFueXdoZXJlIHRvIGJvb3N0IGR1cmluZyBnYW1lcGxheS90dXRvcmlhbFxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBpZiAoZ2FtZS5zY3JlZW4gPT09ICdwbGF5aW5nJyB8fCAoZ2FtZS5zY3JlZW4gPT09ICd0dXRvcmlhbCcgJiYgZ2FtZS50dXRvcmlhbFN0ZXAgPT09IDIpKSB7XG4gICAgICBnYW1lLnRyaWdnZXJCb29zdCgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgYmluZGluZ3NcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnQXJyb3dVcCcgfHwgZS5jb2RlID09PSAnS2V5VycgfHwgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBnYW1lLnRyaWdnZXJCb29zdCgpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGdhbWUudG9nZ2xlTXV0ZSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gUmVzcG9uc2l2ZSByZXNpemVcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICBnYW1lLnJlc2l6ZSgpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyBoYW5kbGUgZm9yIGF1dG9tYXRlZCB2ZXJpZmljYXRpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGdhbWUuZ2V0UHVibGljU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGdhbWUuc2ltKHNlY29uZHMpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgdHJpZ2dlckJvb3N0KCkge1xuICAgICAgZ2FtZS50cmlnZ2VyQm9vc3QoKTtcbiAgICB9LFxuICAgIHNraXBUdXRvcmlhbCgpIHtcbiAgICAgIGdhbWUuc2tpcFR1dG9yaWFsKCk7XG4gICAgfSxcbiAgICBkaXNtaXNzTWlsZXN0b25lKCkge1xuICAgICAgZ2FtZS5kaXNtaXNzTWlsZXN0b25lKCk7XG4gICAgfSxcbiAgICBzZXRQcm9ncmVzc0ZvclRlc3QocDogbnVtYmVyKSB7XG4gICAgICBnYW1lLnNldFByb2dyZXNzRm9yVGVzdChwKTtcbiAgICB9LFxuICB9O1xuXG4gIC8vIE1haW4gYW5pbWF0aW9uIGxvb3BcbiAgbGV0IGxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICBjb25zdCBsb29wID0gKHRzOiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsICh0cyAtIGxhc3RUcykgLyAxMDAwKSk7XG4gICAgbGFzdFRzID0gdHM7XG4gICAgZ2FtZS5zdGVwKGR0KTtcbiAgICBnYW1lLnJlbmRlcigpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB2b2lkIGJvb3QoKSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3QoKTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFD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
